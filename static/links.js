(() => {
  const $ = selector => document.querySelector(selector);
  const form = $('#link-form'), input = $('#share-text'), feedback = $('#link-feedback');
  const menu = $('#task-menu'), confirmDelete = $('#delete-dialog');
  const nodes = new Map();
  let selected, finished = [], version = 0, submitting = false;
  const narrow = window.matchMedia('(max-width: 380px)');
  function placeholder() {
    input.placeholder = narrow.matches ? '粘贴 Bilibili 链接' : '粘贴 Bilibili 链接或分享内容';
  }
  placeholder();
  narrow.addEventListener('change', placeholder);
  const supports = name => window.customElements && customElements.get('moody-' + name);

  async function api(path, body) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch('/api/links' + path, {
        method: body ? 'POST' : 'GET', cache: 'no-store', signal: controller.signal,
        headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || '请求失败');
      return result;
    } finally { clearTimeout(timeout); }
  }
  function report(error) {
    feedback.textContent = error.name === 'AbortError' ? '请求超时，请重试' : error.message;
  }
  function element(tag, label = '', cls = '') {
    const el = document.createElement(tag);
    el.className = cls;
    el.textContent = label;
    return el;
  }
  function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const use = document.createElementNS(svg.namespaceURI, 'use');
    use.setAttribute('href', '#' + name);
    svg.setAttribute('aria-hidden', 'true');
    svg.append(use);
    return svg;
  }
  function button(label, cls, action) {
    const el = element('button', label, cls);
    el.type = 'button';
    el.addEventListener('click', action);
    return el;
  }
  function duration(seconds) {
    const n = Math.floor(seconds);
    return [Math.floor(n / 3600) || null, Math.floor(n / 60) % 60, n % 60]
      .filter(x => x !== null).map(x => String(x).padStart(2, '0')).join(':');
  }
  function resize() {
    input.style.height = '24px';
    if (input.value) input.style.height = input.scrollHeight + 'px';
  }
  input.addEventListener('input', resize);
  window.addEventListener('resize', resize);
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  $('#clipboard').onclick = async () => {
    try {
      const value = await navigator.clipboard.readText();
      if (!value.trim()) throw new Error();
      input.value = value.slice(0, input.maxLength);
      resize();
      feedback.textContent = '';
    } catch {
      input.focus();
      feedback.textContent = '无法读取剪贴板，请手动粘贴';
    }
  };
  async function submit(text) {
    if (submitting) return;
    submitting = true;
    const send = form.querySelector('[type=submit]');
    send.disabled = true;
    feedback.textContent = '';
    try {
      await api('', {text});
      if (input.value === text) { input.value = ''; input.blur(); resize(); }
      await refresh();
    } catch (error) { report(error); }
    finally { send.disabled = submitting = false; }
  }
  form.onsubmit = event => { event.preventDefault(); submit(input.value); };

  function formatButtons(task, actions) {
    const group = element('div', '', 'formats');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', '下载格式');
    let type = task.media_type || 'audio';
    function choose(value) {
      type = value;
      for (const option of group.children) option.setAttribute('aria-pressed', String(option.value === value));
    }
    for (const [kind, label] of [['audio', '音频'], ['video', '视频']]) {
      const option = button(label, '', () => choose(kind));
      option.value = kind;
      option.title = kind === 'audio' ? 'M4A' : 'MP4';
      group.append(option);
    }
    choose(type);
    const start = button(task.status === 'FAILED' ? '重试' : '下载', 'primary', async () => {
      start.disabled = true;
      try {
        await api('/' + task.id + '/start', {type});
        await refresh();
      } catch (error) { report(error); }
      finally { start.disabled = false; }
    });
    actions.append(group, start);
  }

  function render(task) {
    const row = element('article', '', 'task');
    row.dataset.status = task.status;
    const info = element('div'), actions = element('div', '', 'actions');
    const title = element('h3', task.title || task.url);
    title.title = title.textContent;
    const meta = element('p', '', 'task-meta');
    const badge = element('div', '', 'task-icon');
    const kind = task.media_type === 'video' ? 'MP4' : 'M4A';
    const ready = task.status === 'READY', failed = task.status === 'FAILED';
    const loading = ['NEW', 'PARSING'].includes(task.status);
    const running = task.status === 'RUNNING';
    badge.append(icon(ready || loading || !task.title ? 'chain' : task.media_type));
    info.append(title, meta);
    row.append(badge, info);
    if (loading || task.status === 'QUEUED') {
      const label = loading ? '解析中' : '排队中';
      if (supports('loader')) {
        const loader = element('moody-loader');
        loader.setAttribute('label', label);
        badge.replaceWith(loader);
      } else meta.textContent = label;
    } else if (ready || failed) {
      meta.textContent = ['Bilibili', task.duration && duration(task.duration)].filter(Boolean).join(' · ');
      if (failed) {
        const details = element('details');
        const error = task.error || '请重试';
        details.append(element('summary', error.includes('412') ? 'Bilibili 拒绝访问' : '任务失败'),
                       element('p', error));
        info.append(details);
      }
      formatButtons(task, actions);
    } else if (running) {
      meta.textContent = kind;
      if (supports('download')) {
        const progress = element('moody-download');
        progress.setAttribute('label', '下载');
        progress.inert = true;
        progress.setAttribute('done', '完成');
        actions.append(progress);
      }
    } else if (task.status === 'SUCCESS') {
      meta.textContent = [kind, task.size && (task.size / 1048576).toFixed(1) + ' MB',
        task.duration && duration(task.duration)].filter(Boolean).join(' · ');
      const save = element('a', '', 'save');
      save.href = '/download/links/' + task.filename.split('/').map(encodeURIComponent).join('/');
      save.setAttribute('aria-label', '下载到本机');
      save.title = '下载到本机';
      save.append(icon('save'));
      actions.append(save);
    }
    if (ready || failed || task.status === 'SUCCESS') {
      const more = button('', 'more', () => {
        selected = task;
        $('#task-name').textContent = title.textContent;
        $('#retry-link').hidden = task.status !== 'SUCCESS';
        menu.showModal();
      });
      more.setAttribute('aria-label', '更多操作');
      more.append(icon('more'));
      actions.append(more);
    }
    if (actions.childElementCount) row.append(actions);
    return row;
  }

  async function refresh() {
    const request = ++version;
    const rows = await api('');
    if (request !== version) return;
    const ids = new Set(rows.map(row => row.id));
    for (const [id, node] of nodes) {
      if (!ids.has(id)) { node.remove(); nodes.delete(id); }
    }
    const pending = $('#pending'), history = $('#history');
    const positions = new Map([[pending, 0], [history, 0]]);
    for (const task of rows) {
      const parent = ['SUCCESS', 'FAILED'].includes(task.status) ? history : pending;
      let node = nodes.get(task.id);
      if (!node || node.dataset.status !== task.status) {
        node?.remove();
        node = render(task);
        nodes.set(task.id, node);
      }
      const index = positions.get(parent);
      if (parent.children[index] !== node) parent.insertBefore(node, parent.children[index] || null);
      positions.set(parent, index + 1);
      if (task.status === 'RUNNING') {
        const progress = node.querySelector('moody-download');
        if (progress) {
          progress.progress(task.progress / 100);
          node.setAttribute('aria-label', (task.title || task.url) + ' 下载中 ' + task.progress + '%');
        }
        else node.querySelector('.task-meta').textContent = '下载中 · ' + task.progress + '%';
      }
    }
    finished = rows.filter(t => t.status === 'SUCCESS').map(t => t.id);
    $('#count').textContent = history.childElementCount || '';
    $('#clear-done').hidden = finished.length < 3;
    $('#empty').hidden = rows.length > 0;
    $('.links header').hidden = rows.length > 0 && !history.childElementCount;
  }

  $('#copy-link').onclick = async () => {
    try {
      await navigator.clipboard.writeText(selected.url);
      $('#copy-link').textContent = '已复制';
      setTimeout(() => { menu.close(); $('#copy-link').textContent = '复制原链接'; }, 700);
    } catch {
      menu.close();
      input.value = selected.url;
      resize();
      input.select();
      feedback.textContent = '请手动复制已选中的链接';
    }
  };
  $('#retry-link').onclick = async () => {
    menu.close();
    try {
      await api('/' + selected.id + '/repeat', {});
      await refresh();
    } catch (error) { report(error); }
  };
  $('#remove-link').onclick = () => {
    menu.close();
    askDelete([selected.id], selected.title || selected.url);
  };
  $('#clear-done').onclick = () => askDelete(finished.slice(), '清空 ' + finished.length + ' 个已完成任务');

  function askDelete(ids, title) {
    const info = $('#delete-info'), host = $('#delete-control');
    const cancel = confirmDelete.querySelector('form button');
    $('#delete-name').textContent = title;
    info.textContent = '将同时删除服务器上的任务文件';
    const animated = supports('delete');
    const control = animated ? element('moody-delete') : element('button', '确认删除');
    control.setAttribute('label', '长按删除');
    control.setAttribute('undo-label', '撤销');
    control.setAttribute('hold', '1.2');
    host.replaceChildren(control);
    cancel.disabled = false;
    cancel.textContent = '取消';
    let timer, deleting = false;
    confirmDelete.oncancel = event => { if (deleting) event.preventDefault(); };
    confirmDelete.onclose = () => { clearInterval(timer); host.replaceChildren(); };
    control.addEventListener('undo', () => { if (!deleting) confirmDelete.close(); });
    control.addEventListener(animated ? 'delete' : 'click', () => {
      if (timer) return;
      let seconds = 5;
      if (!animated) control.disabled = true;
      cancel.textContent = '取消删除';
      info.textContent = '5 秒后删除任务及服务器文件';
      timer = setInterval(async () => {
        if (--seconds > 0) {
          info.textContent = seconds + ' 秒后删除任务及服务器文件';
          return;
        }
        clearInterval(timer);
        if (!confirmDelete.open) return;
        deleting = true;
        cancel.disabled = control.disabled = true;
        info.textContent = '删除中…';
        try {
          const result = await api('/delete', {ids});
          if (result.removed.length !== ids.length) feedback.textContent = '部分任务未删除，请刷新后重试';
        } catch (error) { report(error); }
        finally { confirmDelete.close(); refresh().catch(report); }
      }, 1000);
    });
    confirmDelete.showModal();
  }

  async function poll() {
    try { if (!document.hidden) await refresh(); }
    catch (error) { report(error); }
    finally { setTimeout(poll, 5000); }
  }
  poll();
})();
