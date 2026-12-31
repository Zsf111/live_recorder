/*! moody, made by nicorvn (x.com/nicorvn). MIT license: https://moody-ball.pages.dev/license.txt */
(()=>{const CSS_TEXT=`:host{display:inline-block;position:relative;width:320px;max-width:100%;aspect-ratio:1;vertical-align:top;-webkit-user-select:none;user-select:none}
:host([hidden]){display:none}
:host([disabled]){filter:grayscale(1);opacity:.55;cursor:not-allowed}
*{margin:0;box-sizing:border-box}
#fit{position:absolute;inset:0}
.sq{position:absolute;left:0;top:0;width:480px;height:480px;border-radius:104px;display:grid;place-content:center;justify-items:center;background:#fff;font:500 15px/1.3 -apple-system,system-ui,"Segoe UI",Roboto,sans-serif;color:#17171a;-webkit-font-smoothing:antialiased}
.t{display:block;overflow:hidden}.t>svg{position:absolute;inset:0;display:block}.t svg text{pointer-events:none}
.sq text{font-family:-apple-system,system-ui,"Segoe UI",Roboto,sans-serif;font-weight:600;letter-spacing:-.025em;text-anchor:middle}
.bare .sq{pointer-events:none;color:inherit;background:none!important;overflow:visible;border-radius:0}.bare .bg{display:none}.bare .h,.bare .b,.bare .t input{pointer-events:auto}.bare .t>svg{overflow:visible}.bare .out{fill:currentColor}.bare .outs{stroke:currentColor}
.b{all:unset;display:block;width:372px;height:140px;border-radius:70px;cursor:pointer;touch-action:manipulation;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
.b:focus-visible{outline:6px solid #3d7bff;outline-offset:8px}.b svg{display:block;overflow:visible;pointer-events:none}
.sw{width:296px;height:164px;border-radius:82px}
.h{all:unset;position:absolute;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}.h[hidden]{display:none}
.h:focus-visible{outline:6px solid #3d7bff;outline-offset:5px}.h.grab{cursor:grab;touch-action:none}.h.grab:active{cursor:grabbing}.h.plain{cursor:default}.h.plain:focus-visible{outline-offset:-10px}
.t input{all:unset;position:absolute;box-sizing:border-box;font-family:-apple-system,system-ui,"Segoe UI",Roboto,sans-serif;font-weight:600;letter-spacing:-.02em;color:#17171a;cursor:text;caret-color:#3d7bff;user-select:text;-webkit-user-select:text}.t input::placeholder{color:#6f6f6a;opacity:1}
.live{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
@media(forced-colors:active){.h:focus-visible,.b:focus-visible{outline-color:Highlight}}
`;
// ---- core: springs, eyes, drawing helpers
const mix=(a,b,k)=>a+(b-a)*k,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},f1=x=>x.toFixed(2)
const MQ=matchMedia('(prefers-reduced-motion:reduce)'),G=window.moody||={calm:null},calm=()=>G.calm??MQ.matches,H=1/240,W=372,HOME=70,WALL=366,INK='#17171a'
const mk=v=>({v,t:v,d:0}),spr=(s,k,c)=>{s.d+=((s.t-s.v)*k-s.d*c)*H;s.v+=s.d*H},rnd=n=>{const x=Math.sin(n*127.1+3.7)*43758.5453;return x-Math.floor(x)}
const NS='http://www.w3.org/2000/svg',el=(p,t,a={})=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);p.append(e);return e},set=(e,a)=>{for(const k in a)e.setAttribute(k,a[k])}
const rgb=(a,b,k)=>`rgb(${a.map((x,i)=>Math.round(mix(x,b[i],cl(k)))).join()})`
// text is measured on a canvas, so it also works while the element is hidden
const FF='-apple-system,system-ui,"Segoe UI",Roboto,sans-serif',CX=document.createElement('canvas').getContext('2d'),meas=(t,fs)=>{CX.font=`600 ${fs}px ${FF}`;return CX.measureText(t).width-.025*fs*t.length}
const fit=(t,fs,max)=>Math.min(fs,fs*max/Math.max(1,meas(t,fs))),chars=(t,fs,cx)=>{const w=meas(t,fs);return[...t].map((ch,i,A)=>{const a=meas(A.slice(0,i).join(''),fs),b=meas(A.slice(0,i+1).join(''),fs);return{ch,c:ch,x:cx-w/2+(a+b)/2,h:(b-a)/2}}).filter(l=>l.ch.trim())}
const wrap=(t,fs,max)=>{const L=[''];for(const w of t.split(/\s+/)){const n=(L.at(-1)+' '+w).trim();meas(n,fs)<=max||!L.at(-1)?L[L.length-1]=n:L.push(w)}return L}
// one outline for every kind of eye: open, scared, half shut, asleep, squeezed
const N=26,smax=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.max(a,b)+h*h*k/4}
function eye(cx,cy,o,w,q,dir,z,sl,cv=1){const hw=mix(8.5,9.6,w)-2,hh=mix(17,22.5,w)-2,st=hh-hw,lid=-hh+2*hh*(1-cl(o))-9*sm(.84,1,o)*(1-cl(Math.abs(sl)*5)),k=sm(.02,.34,o),P=[],add=(c,n,side,y0)=>{const X=hw*c,Y=Math.min(st+hw*Math.sqrt(Math.max(0,1-c*c)),smax(lid-1.2+sl*X*dir+Math.abs(sl)*hw*.9,y0,5*cl(1.6-o+Math.abs(sl)*2))),m=2+cv*(3.5-7*c*c),d=-14*cv*c/12.5
  let x=mix(12.5*c,X,k),y=mix(m,Y,k);const v=cl(y0/hh,-1,1);x=mix(x,dir*(7-14*Math.abs(v)),q);y=mix(y,10.5*v,q);P.push(f1(cx+x*z)+' '+f1(cy+y*z))}
 for(let i=0;i<=N;i++){const a=Math.PI*(1-i/N);add(Math.cos(a),0,-1,-st-hw*Math.sin(a))}for(const u of[-.5,0,.5])add(1,0,1,st*u)
 for(let i=0;i<=N;i++){const a=Math.PI*i/N;add(Math.cos(a),0,1,st+hw*Math.sin(a))}for(const u of[.5,0,-.5])add(-1,0,1,st*u);return'M'+P.join('L')+'Z'}
const SPIRAL=(()=>{let d='';for(let i=0;i<=44;i++){const a=i/44*Math.PI*4.1,r=.8+a*.93;d+=(i?'L':'M')+f1(Math.cos(a)*r)+' '+f1(Math.sin(a)*r)}return d})()

const SH={drop:'M0 -15C6 -6 10 0 10 6A10 10 0 0 1 -10 6C-10 0 -6 -6 0 -15Z',dot:'M-1 0A1 1 0 1 1 1 0A1 1 0 1 1 -1 0Z',heart:'M0 11C-15 1 -14 -11 -6.5 -11C-3 -11 -1 -9 0 -6.5C1 -9 3 -11 6.5 -11C14 -11 15 1 0 11Z',star:'M0 -12L3.5 -4.2L12 -3.4L5.6 2.2L7.5 10.5L0 6.2L-7.5 10.5L-5.6 2.2L-12 -3.4L-3.5 -4.2Z',zed:'M-7 -8H7L-7 8H7'}
const COL={gray:'#dededa',yellow:'#ffc53d',orange:'#ff9d4d',pink:'#ff9dbb',red:'#ff5a4d',green:'#7bdc92',sky:'#7cc6ff',lilac:'#b9a9ff',ink:INK}
const HEX=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),tr=(e,x,y,r=0,sx=1,sy=1)=>e.setAttribute('transform',`translate(${f1(x)} ${f1(y)}) rotate(${f1(r)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)})`)
const TI={white:'#ffffff',green:'#d6f5dd',red:'#ffd9d3',orange:'#ffe6d0',yellow:'#ffefc4',lime:'#eaf4cd',pink:'#ffdfe8',sky:'#d9edff',lilac:'#e6e0ff'}
// happy eye: the pill widens and the lower lid pushes it up
function joy(cx,cy,z,h,w){const hw=mix(8.5+w*1.1,13,h)-2,hh=mix(17+w*5.5,12.5,h)-2,rr=Math.min(hw,hh),st=hh-rr,P=[];for(let i=0;i<=24;i++){const a=Math.PI*(1-i/24);P.push([hw*Math.cos(a),-st-rr*Math.sin(a)])}for(let i=0;i<=24;i++){const a=Math.PI*i/24,X=Math.cos(a);P.push([hw*X,mix(st+rr*Math.sin(a),3.4-7*(1-X*X),h)])}return'M'+P.map(p=>f1(cx+p[0]*z)+' '+f1(cy+p[1]*z)).join('L')+'Z'}
class Face{
 constructor(c,g,o={}){Object.assign(this,{c,x:0,y:0,gap:20,es:1,ax:8,ay:7,ink:INK,at:[240,240],mouth:0,my:26,mw:13,ph:rnd(c.faces.length+c.id.length*7)*3.6},o)
  const S=(k,v,a,b)=>this[k]=c.sp(v,a,b);S('o',1,560,43);S('w',0,520,36);S('ch',0,620,44);S('sl',0,300,30);S('cv',1,900,60);S('lx',0,190,23);S('ly',0,190,23);S('dz',0,1000,58);S('hp',0,460,20);S('tg',0,260,20);S('mo',0,420,30);S('sm',.5,300,26)
  this.g=el(g,'g');this.G=el(this.g,'g',{fill:this.ink,stroke:this.ink,'stroke-linejoin':'round'});this.E=[0,1].map(()=>el(this.G,'path'))
  this.D=[0,1].map(()=>el(this.g,'path',{d:SPIRAL,fill:'none',stroke:this.ink,'stroke-width':3.9,'stroke-linecap':'round'}));if(this.mouth){this.M=el(this.g,'path',{fill:this.ink,stroke:this.ink,'stroke-width':6.5,'stroke-linejoin':'round'});this.L=el(this.g,'path',{fill:'#ff7d98'})};c.faces.push(this)}
 idle(){const c=this.c;this.o.t=(c.t+this.ph)%3.9>3.77?0:1;this.w.t=this.ch.t=this.sl.t=this.dz.t=this.hp.t=this.tg.t=this.mo.t=0;this.sm.t=.5;this.cv.t=1;if(c.mx!=null)this.look(c.mx,c.my);else{const k=Math.floor((c.t+this.ph)/1.7),q=calm()?1:rnd(k*7+this.ph*31);this.lx.t=q<.42?(rnd(k*3+this.ph*17)*2-1)*.95:0;this.ly.t=q<.42?(rnd(k*5+this.ph*13)-.5)*.7:0}}
 look(x,y,k=170){const dx=x-this.at[0],dy=y-this.at[1],d=Math.hypot(dx,dy)||1,m=Math.min(1,d/k);this.lx.t=dx/d*m;this.ly.t=dy/d*m}
 happy(){this.o.t=1;this.w.t=this.ch.t=this.sl.t=0;this.hp.t=1}
 draw(){const dz=cl(this.dz.v),k=this.es*(1-sm(0,.5,dz)),dk=sm(.5,1,dz),ex=this.x+this.lx.v*this.ax,ey=this.y+this.ly.v*this.ay,t=this.c.t,gp=this.gap
  set(this.G,{'stroke-width':f1(mix(4,6.8,Math.max(cl(this.ch.v),1-sm(.02,.34,this.o.v)))*k),visibility:k<.05?'hidden':'visible'})
  for(const i of[0,1]){const X=ex+(i?gp:-gp);const hp=cl(this.hp.v,0,1.2);this.E[i].setAttribute('d',hp>.02?joy(X,ey-hp*2+(calm()?0:Math.sin(t*15)*1.3*hp),Math.max(0,k),hp,cl(this.w.v)*(1-cl(hp))):eye(X,ey,cl(this.o.v,0,1.05),cl(this.w.v,0,1.2),cl(this.ch.v),i?-1:1,Math.max(0,k),this.sl.v,cl(this.cv.v,-1,1)))
   set(this.D[i],{transform:`translate(${f1(X)} ${f1(ey)}) rotate(${f1((i?-1:1)*t*330)}) scale(${(dk*this.es*1.16).toFixed(3)})`,visibility:dk<.05?'hidden':'visible'});}
  if(this.M){const m=cl(this.mo.v,0,1.25),s=this.sm.v,w=this.mw*mix(1,1.12,cl(m)),y=ey+this.my-s*3,a=mix(s*13,3,cl(m)),D=mix(a,this.mw*2.5,cl(m,0,1.2)),V=this.mouth===2&&m<.07?'hidden':'visible';set(this.M,{visibility:V,d:`M${f1(ex-w)} ${f1(y)}Q${f1(ex)} ${f1(y+a)} ${f1(ex+w)} ${f1(y)}C${f1(ex+w*.96)} ${f1(y+D*.86)} ${f1(ex-w*.96)} ${f1(y+D*.86)} ${f1(ex-w)} ${f1(y)}Z`})
   const dp=D*.645,tg=cl(this.tg.v,0,1.2),tw=this.mw*.52,ty=y+dp,th=dp*.40;set(this.L,{visibility:m<.3?'hidden':V,d:tg>.02?`M${f1(ex-tw)} ${f1(ty-th)}V${f1(ty+tg*20)}A${f1(tw)} ${f1(tw)} 0 0 0 ${f1(ex+tw)} ${f1(ty+tg*20)}V${f1(ty-th)}Z`:`M${f1(ex-tw)} ${f1(ty-th*.35)}Q${f1(ex)} ${f1(ty-th*1.7)} ${f1(ex+tw)} ${f1(ty-th*.35)}Q${f1(ex)} ${f1(ty+th*.55)} ${f1(ex-tw)} ${f1(ty-th*.35)}Z`})}}}
// ---- what every component gets: options, events and cleanup
class Base{
 constructor(host,root,o,id){Object.assign(this,{host,root,o,id,api:{},ac:new AbortController,off:false,mute:false,busy:false})}
 on(t,k,f){t.addEventListener(k,f,{signal:this.ac.signal})}
 emit(k='change',d){if(this.mute)return;this.host._sync();this.host.dispatchEvent(new CustomEvent(k,{detail:d||{value:this.val?.()},bubbles:true,composed:true}))}
 pad(k,n){const d=DEF[this.id].o[k],v=this.o[k];return Array.from({length:n},(_,i)=>v[i]||d[i])}
 role(r,l){this.sq.setAttribute('role',r);if(l)this.sq.setAttribute('aria-label',l)}
}
// ---- a 480x480 tile: faces, springs, hit areas and particles
class Tile extends Base{
 constructor(host,root,o,id){super(host,root,o,id);this.t=rnd(id.length*3+id.charCodeAt(0)+id.charCodeAt(1))*3;this.s=9;this.m='idle';this.faces=[];this.S=[];this.fx=[];this.H=[];this.cnt=0;this.step=()=>{};this.paint=()=>{}
  root.innerHTML='<div class="sq t"><svg width=480 height=480 viewBox="0 0 480 480" aria-hidden=true></svg></div>';this.sq=root.firstChild;this.v=this.sq.firstChild;this.bR=el(this.v,'rect',{class:'bg',width:480,height:480,fill:'#ffffff'});this.bC=el(this.v,'circle',{class:'bg',r:0});this.fc=this.bF='#ffffff';this.fu=1;this.gk=el(this.v,'g');this.r=el(this.v,'g');this.gf=el(this.v,'g');this.fe=[];this.n=this.sp(0,430,17)}
 sp(v,k=300,c=20){const s=mk(v);s.k=k;s.c=c;this.S.push(s);return s}
 go(m){this.m=m;this.s=0}
 g(p=this.r){return el(p,'g')}
 face(g,o){return new Face(this,g,o)}
 body(g,tag,a,fill,sh=6){const s=sh?el(g,tag,{...a,fill:'#000',opacity:.13,transform:`translate(0 ${sh})`}):null,b=el(g,tag,{...a,fill});return{b,s,set(a){set(b,a);if(s)set(s,a)},fill(f){b.setAttribute('fill',f)}}}
 box(g,w,h,r,fill,sh){return this.body(g,'rect',{x:-w/2,y:-h/2,width:w,height:h,rx:r},fill,sh)}
 tx(g,t,x,y,fs=36,o={}){const e=el(g,'text',{x,y:y+fs*.355,'font-size':fs,fill:INK,...o});e.textContent=t;return e}
 hit(label,x,y,w,h,r,fn,o={}){const b=document.createElement(o.tag||'button');if(!o.tag)b.type='button';b.className='h '+(o.cls||'');b.setAttribute('aria-label',label);for(const k in o.attr||{})b.setAttribute(k,o.attr[k]);const q={el:b,h:false,d:false,f:false,get on(){return q.h||q.f},move(x,y,w,h){b.style.left=x-w/2+'px';b.style.top=y-h/2+'px';b.style.width=w+'px';b.style.height=h+'px'},show(v){if(b.hidden===v){b.hidden=!v;if(!v)q.h=q.d=q.f=false}}};b.style.borderRadius=r+'px';q.move(x,y,w,h)
  b.onclick=e=>fn&&fn(e);b.onpointerenter=e=>{if(e.pointerType!=='touch')q.h=true};b.onpointerleave=()=>{q.h=q.d=false};b.onpointerdown=()=>q.d=true;b.onpointerup=b.onpointercancel=()=>{q.d=false};b.onfocus=()=>q.f=b.matches(':focus-visible');b.onblur=()=>{q.f=q.d=false};b.onkeydown=e=>{if(e.key===' '||e.key==='Enter')q.d=true;o.key&&o.key(e)};b.onkeyup=()=>{q.d=false};this.sq.append(b);this.H.push(q);return q}
 input(o,x,y,w,h){const i=document.createElement('input');for(const k in o)i.setAttribute(k,o[k]);for(const k of['autocomplete','autocorrect','autocapitalize'])if(!o[k])i.setAttribute(k,'off');i.spellcheck=false;i.style.cssText+=`;left:${x-w/2}px;top:${y-h/2}px;width:${w}px;height:${h}px`;this.sq.append(i);return i}
 over(){const s=document.createElementNS(NS,'svg');set(s,{width:480,height:480,viewBox:'0 0 480 480','aria-hidden':true});s.style.pointerEvents='none';this.sq.append(s);return el(s,'g')}
 say(t){if(this.mute)return;(this.live||=(()=>{const d=document.createElement('div');d.className='live';d.setAttribute('role','status');this.sq.append(d);return d})()).textContent=t}
 flood(k,x=240,y=240){if(k===this.fc)return;this.bR.setAttribute('fill',this.bF=this.fc);this.fc=k;this.fu=0;set(this.bC,{cx:x,cy:y,fill:k,r:0})}
 fit(e,fs,max){const n=fit(e.textContent,fs,max);e.y0??=+e.getAttribute('y')-fs*.355;set(e,{'font-size':f1(n),y:f1(e.y0+n*.355)});return e}
 kick(d){if(!calm())this.n.d+=d}
 add(f){if(!calm()&&this.fx.length<46)this.fx.push({k:'drop',t:0,l:.6,g:1150,r:1,dr:0,vx:0,vy:0,...f})}
 burst(x,y,n,cs,o={}){const{ra=0,rb=ra,r,l,pw=1,...q}=o;for(let i=0;i<n;i++){const R=k=>rnd(++this.cnt+k),a=(i/n+R(0)*.8/n)*Math.PI*2,v=mix(240,820,R(5))*pw;this.add({k:'dot',x:x+Math.cos(a)*ra,y:y+Math.sin(a)*rb,vx:Math.cos(a)*v,vy:Math.sin(a)*v-(q.k?90:0),c:cs[i%cs.length],r:r?r*mix(.6,1.3,R(9)):mix(5,11,R(9)),dr:q.k?3.2:5,g:q.k?620:200,l:l?l*mix(.7,1.35,R(2)):mix(.35,.6,R(2)),a0:R(3)*72,sp:(R(4)-.5)*520,...q})}}
 look(x,y){const r=this.sq.getBoundingClientRect(),u=r.width/480;this.mx=(x-r.x)/u;this.my=(y-r.y)/u}
 away(){this.mx=null}
 adv(){this.t+=H;this.s+=H;if(this.fu<1)this.fu=calm()?1:Math.min(1,this.fu+H/.62);for(const f of this.faces)f.idle();this.step();if(this.off)for(const f of this.faces){for(const k of['o','w','ch','sl','hp','mo','tg','dz'])f[k].t=0;f.cv.t=1;f.lx.t=0;f.ly.t=.4}for(const s of this.S)spr(s,s.k,s.c);this.n.t=0
  for(const f of this.fx){f.t+=H;f.vy+=f.g*H;f.vx*=1-f.dr*H;f.vy*=1-f.dr*H;f.x+=f.vx*H;f.y+=f.vy*H}this.fx=this.fx.filter(f=>f.t<f.l)}
 draw(){if(this.bF!==this.fc){const u=this.fu;this.bC.setAttribute('r',f1(690*(1-(1-u)**2.4)));if(u===1){this.bR.setAttribute('fill',this.bF=this.fc);this.bC.setAttribute('r',0)}}this.paint();for(const f of this.faces)f.draw();this.r.setAttribute('transform',`translate(${f1(this.n.v)} 0)`)
  while(this.fe.length<this.fx.length)this.fe.push(el(this.gf,'path'));this.fe.forEach((e,i)=>{const f=this.fx[i];if(!f)return e.setAttribute('visibility','hidden');const P=f.bk?this.gk:this.gf;if(e.parentNode!==P)P.append(e);const u=f.t/f.l,s=Math.max(0,sm(0,.16,u)*(1-sm(.62,1,u))*f.r),z=f.k==='zed',dt=f.k==='dot',h=f.k==='heart'||f.k==='star',a=Math.atan2(f.vy,f.vx)*57.3,x=dt?1+Math.min(1.6,Math.hypot(f.vx,f.vy)/480):1
   set(e,{visibility:'visible',d:SH[f.k],fill:z?'none':f.c||'#4aa8ff',stroke:z?INK:'none','stroke-width':4.4,'stroke-linejoin':'round','stroke-linecap':'round',transform:`translate(${f1(f.x)} ${f1(f.y)}) rotate(${f1(h||z?(f.sp?f.a0+f.sp*f.t:Math.sin(f.t*4+f.r*7)*16):dt?a:a-90)}) scale(${(s*x).toFixed(3)} ${(s/Math.sqrt(x)).toFixed(3)})`})})}}
const AM=()=>calm()?0:1,DEF={}
// text fields always match :focus-visible, so remember if the visitor is moving with the keyboard
let KB=false
addEventListener('keydown',e=>{if(e.key==='Tab')KB=true},true);addEventListener('pointerdown',()=>KB=false,true)
const ring=(c,I,x,y,w,h)=>{const e=el(c.over(),'rect',{x,y,width:w,height:h,rx:h/2,fill:'none',stroke:'#3d7bff','stroke-width':6,visibility:'hidden'});c.on(I,'focus',()=>e.setAttribute('visibility',KB?'visible':'hidden'));for(const k of['blur','pointerdown'])c.on(I,k,()=>e.setAttribute('visibility','hidden'))}
// T(tag, defaults, options, build): options.v names the value attribute, options.box is the crop used by "bare"
const T=(id,o,x,fn)=>DEF[id]={id,o,v:'value',m:[],...x,fn}

// ---- sleepy dark mode: goes to bed when you turn off the light
T('dark',{checked:false,label:'Dark mode'},{raw:1,v:'checked',box:[92,158,296,164]},c=>{const o=c.o,TRACK=c.bare?[196,196,191]:[222,222,218];c.root.innerHTML=`<div class=sq data-i=row><button type=button class="b sw" data-i=sw role=switch aria-checked=false >
<svg width=296 height=164 viewBox="0 0 296 164" aria-hidden=true><defs><clipPath id=dark-tr><rect width=296 height=164 rx=82 /></clipPath></defs><rect data-i=bg width=296 height=164 rx=82 /><g clip-path="url(#dark-tr)">
<ellipse data-i=sd rx=68 ry=66 fill="#000" opacity=.13 /><g data-i=kn><circle data-i=kc r=70 /><path data-i=e0 fill="#17171a" stroke="#17171a" stroke-width=4 stroke-linejoin=round /><path data-i=e1 fill="#17171a" stroke="#17171a" stroke-width=4 stroke-linejoin=round /></g>
<path data-i=bs fill="#0b1f63" opacity=.2 /><path data-i=bl fill="#2f6bff"/><path data-i=fo fill="#a9c4ff"/></g></svg></button></div>`;const $=i=>c.root.querySelector(`[data-i=${i}]`);const row=$('row'),K0='x r b c n q w p'.split(' ');const st0=()=>({t:0,on:false,since:9,press:false,hover:false,hs:0,hit:false,m:0,...Object.fromEntries(K0.map(k=>[k,mk(0)])),eye:[mk(1),mk(1)],lx:mk(0),ly:mk(0),px:0,py:0})
let S=st0()
function flip(v=!S.on){S.on=v;S.since=0;S.hit=false;S.hover=false;$('sw').setAttribute('aria-checked',v);c.emit()
 if(calm()){S.m=+v;for(const k of['x','r','b','n']){S[k].v=+v;S[k].d=0}}}
function step(){S.t+=H;S.since+=H;S.hs=S.hover?S.hs+H:0;const o=S.on,s=S.since
 S.x.t=S.r.t=S.n.t=+o;S.b.t=o?(s>.07?1:0):0;S.q.t=S.press?1:0
 // the tile changes theme in .16s, once the ball is already rolling
 if(s>(o?.07:.12))S.m=cl(S.m+(o?1:-1)*H/.16)
 const ph=S.t%3.7,bl=c.off||!o&&s>1.6&&ph>3.56?0:1,peek=o&&s>.9&&S.hs>.10
 S.eye[0].t=o?(s<.20?.62:0):(s<.80?.52:bl)
 S.eye[1].t=o?(s<.32?.62:peek?.56:0):(s<.24?.56:s<1.0?.40:bl)
 const a=-S.r.v*82*Math.PI/180,lx=o&&!peek?0:S.px,ly=o&&!peek?0:S.py;S.lx.t=lx*Math.cos(a)-ly*Math.sin(a);S.ly.t=lx*Math.sin(a)+ly*Math.cos(a)
 spr(S.x,270,23);spr(S.r,210,17);spr(S.b,o?210:360,o?25:34);S.c.t=cl(S.b.d*4,-34,15);spr(S.c,240,17);spr(S.n,60,16);spr(S.q,700,38);S.eye.forEach(e=>spr(e,520,42));spr(S.lx,170,22);spr(S.ly,170,22)
 if(!S.hit&&(o?S.x.v>1:S.x.v<0)&&s<1){S.hit=true;S.w.d+=(o?1:-1)*Math.min(1,Math.abs(S.x.d)/5)*330}
 spr(S.w,420,17);S.p.t=S.press?1:0;spr(S.p,520,26)}
function draw(){const br=Math.sin(S.t*2.3),z=cl(S.b.v)*(S.on?1:0),v=cl(Math.abs(S.x.d)/8)
 // the ball never goes through the wall: the overshoot squashes it
 const raw=S.x.v,ov=raw>1?raw-1:raw<0?raw:0,sq=cl(Math.abs(ov)*1.5,0,.16),pr=S.q.v*.085*(1-v),sx=(1+.11*v)*(1-sq)+pr,sy=(1-.07*v)*(1+sq*.45)-pr*.35
 let x=mix(82,214,cl(raw));x=cl(x,12+70*sx,284-70*sx)
 const cy=82,g=1+.010*br*z;$('kn').setAttribute('transform',`translate(${f1(x)} ${cy}) scale(${(sx*g).toFixed(4)} ${(sy*g).toFixed(4)}) rotate(${(S.r.v*82+br*1.4*z).toFixed(2)})`)
 const m=(a,b)=>Math.round(mix(a,b,cl(S.n.v)));$('kc').setAttribute('fill',`rgb(${m(255,232)},${m(255,236)},${m(255,250)})`)
 $('sd').setAttribute('cx',f1(x));$('sd').setAttribute('cy',89)
 S.eye.forEach((e,i)=>{$('e'+i).setAttribute('d',eye((i?24:-24)+S.lx.v*10,-6-12*cl(S.r.v)+S.ly.v*8,cl(e.v,0,1.05),0,0,1,1.06,0));$('e'+i).setAttribute('stroke-width',f1(mix(4,6.8,1-sm(.02,.34,e.v))))})
 const e=mix(-84,146,S.b.v)+br*3.5*z,c=20+S.c.v+br*3*z,P=(o,k=0)=>`${f1(e+o)} -12Q${f1(e+o+c*2-k)} 82 ${f1(e+o)} 176`,fw=20
 $('bl').setAttribute('d','M'+P(0)+'H-140V-12Z');$('bs').setAttribute('d','M'+P(fw+9)+'H-140V-12Z')
 $('fo').setAttribute('d','M'+P(fw)+`L${f1(e)} 176Q${f1(e+c*2)} 82 ${f1(e)} -12Z`)
 row.style.transform=`translate3d(${f1(S.w.v)}px,0,0) rotate(${(S.w.v*.09).toFixed(3)}deg) scale(${(1-.012*S.p.v).toFixed(4)})`
 const q=sm(0,1,S.m),C=(a,b)=>`rgb(${a.map((x,i)=>Math.round(mix(x,b[i],q))).join()})`
 row.style.background=C([255,255,255],[18,18,21]);$('bg').setAttribute('fill',C(TRACK,[46,46,53]))}

const b=$('sw');b.setAttribute('aria-label',o.label);b.onclick=()=>flip();b.onpointerenter=()=>S.hover=true;b.onpointerleave=()=>S.hover=false;b.onpointerdown=()=>S.press=true;for(const k of['pointerup','pointercancel'])c.on(window,k,()=>S.press=false)
Object.assign(c,{sq:row,adv:step,draw,act:()=>flip(),val:()=>S.on,set:v=>{if(v!==S.on)flip(v)},look(x,y){const r=b.getBoundingClientRect(),u=r.width/296;S.px=cl(((x-r.x)/u-mix(82,214,cl(S.x.v)))/330,-1,1);S.py=cl(((y-r.y)/u-82)/330,-1,1)},away(){S.px=S.py=0}})})

// ---- scared delete button: hold it down and watch it panic
T('delete',{label:'Delete',undoLabel:'Undo',hold:1.75},{raw:1,box:[54,170,372,140]},c=>{const o=c.o;c.root.innerHTML=`<div class=sq data-i=sq><button type=button class="b" data-i=bt >
<svg width=372 height=140 viewBox="0 0 372 140" aria-hidden=true><defs><clipPath id=delete-ct><rect width=372 height=140 rx=70 /></clipPath><clipPath id=delete-ci><rect x=8 y=8 width=356 height=124 rx=62 /></clipPath></defs>
<g data-i=pl><rect width=372 height=140 rx=70 fill="#dededa"/><g data-i=td fill="#17171a"></g>
<g clip-path="url(#delete-ct)" opacity=.13><g transform="translate(0 6)"><g clip-path="url(#delete-ci)"><ellipse data-i=sh fill="#000"/></g></g></g>
<g clip-path="url(#delete-ci)"><ellipse data-i=bo fill="#fff"/><g data-i=ey fill="#17171a" stroke="#17171a" stroke-linejoin=round><path data-i=e0 /><path data-i=e1 /></g></g>
<g clip-path="url(#delete-ct)"><path data-i=r2 fill="#7a0d08" opacity=.18 /><path data-i=r1 fill="#ffb4ae"/><path data-i=r0 fill="#ff3b30"/></g>
<g data-i=tu fill="#fff"></g></g><g data-i=fx></g></svg></button></div>`;const $=i=>c.root.querySelector(`[data-i=${i}]`);const HOLD=Math.max(.4,o.hold),HL='Hold: '+o.label,E0=-64,E1=296;const st0=()=>({t:0,press:false,armed:false,gone:false,p:0,since:9,mood:'idle',E:mk(E0),x:mk(HOME),z:mk(1),o:mk(1),w:mk(0),ch:mk(0),lx:mk(0),ly:mk(0),br:mk(0),q:mk(0),n:mk(0),pop:mk(0),sl:mk(0),cr:0,home:true,L:Array.from({length:24},()=>mk(1)),U:Array.from({length:24},()=>mk(0)),px:0,py:0,fx:[],nd:0,cnt:0,fight:0,rx:59,ry:59,bul:24})
let S=st0()
const say=(l,e)=>{$('bt').setAttribute('aria-label',l);if(e)c.emit(e,{})}
const mood=m=>{S.mood=m;S.since=0}
function down(){if(S.press||c.off)return;S.press=S.armed=true;if(!S.gone){mood('fear');S.nd=S.t+.16;S.home=false;if(!calm())S.br.d+=1.5}}
function up(){if(!S.press)return;S.press=false;if(!S.armed)return;S.armed=false
 if(S.gone){S.gone=false;S.p=0;S.z.v=.05;S.z.d=0;S.x.v=330;S.x.d=0;S.o.v=.45;S.o.d=0;S.ch.v=S.w.v=0;S.ch.d=S.w.d=0;S.n.d-=150;S.home=false;mood('angry');say(HL,'undo')}
 else{S.cr=0;mood(S.p>.22?'relief':'idle')}}
function burst(){S.gone=true;S.cr=0;S.armed=false;S.since=0;S.pop.d+=calm()?0:3.4;S.n.d+=calm()?0:420;S.fx=[];say(o.undoLabel,'delete')
 if(!calm()){for(let i=0;i<10;i++){const a=mix(-2.3,1.35,i/9)+(rnd(i)-.5)*.35,v=mix(500,1250,rnd(i+20));S.fx.push({k:'dot',x:340,y:70+(i-4.5)*9,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:mix(5,15,rnd(i+40)**1.5),c:['#ff3b30','#ffb4ae','#ff3b30'][i%3],g:120,dr:9,t:0,l:mix(.30,.52,rnd(i+60))})}
  for(const i of[0,1])S.fx.push({k:'eye',x:328+i*22,y:58,vx:i?250:95,vy:i?-520:-610,r:1,c:'#17171a',g:1750,dr:0,t:0,l:.80,w:i?9:-7})}}
function step(){S.t+=H;S.since+=H;const s=S.since,F=S.mood==='fear'&&!S.gone
 if(S.press&&S.armed&&!S.gone){S.p=Math.min(1,S.p+H/HOLD);S.cr=S.p>=1?S.cr+H:0;if(S.cr>.085)burst()}else if(!S.gone)S.p=Math.max(0,S.p-H/.34)
 // the red rushes in and slows down when he fights back
 const p=S.p,fight=F&&!calm()?sm(.26,.40,p)*(1-sm(.74,.92,p)):0;S.fight=fight;S.E.t=S.gone?W+60:mix(E0,E1,p*(1.32-.32*p))+(S.cr>0?11:0)-9*Math.sin(p*Math.PI*9)*fight;spr(S.E,S.gone?900:S.mood==='angry'?150:620,S.gone?52:S.mood==='angry'?21:46)
 const sqz=S.gone?1:sm(120,E1,S.E.v),bul=mix(24,9,sqz),edge=S.E.v+15+bul-5
 // body: runs from the red until there is no room left
 const free=WALL-edge,want=Math.max(HOME,edge+Math.min(59,free/2)+(F?mix(9,0,sm(.1,.5,p)):0));S.x.t=Math.min(want,WALL-Math.min(59,free/2));spr(S.x,F?520:190,F?40:20)
 const rx=Math.max(4,Math.min(59,free/2));if(S.x.v-rx<edge&&!S.gone){S.x.v=edge+rx;S.x.d=Math.max(S.x.d,0)}if(S.x.v+rx>WALL)S.x.v=WALL-rx
 if(!F&&!S.gone&&!S.home&&S.x.v<HOME){S.home=true;const v=Math.abs(S.x.d);if(!calm()){S.br.d-=Math.min(2.4,v*.0042);S.n.d-=Math.min(150,v*.22)}}
 S.rx=rx;S.ry=S.mood==='angry'?Math.min(59,rx*1.25):Math.min(82,59*Math.pow(59/rx,.62));S.bul=bul
 S.z.t=S.gone?0:1;S.gone?spr(S.z,2600,100):spr(S.z,330,20)
 // face
 const bl=S.t%3.9>3.77&&S.mood==='idle'?0:1,m=S.mood
 S.o.t=m==='fear'?1:m==='relief'?(s<.26?1:s<1.02?0:1):m==='angry'?(s<.75?.56:s<1.55?.40:s<1.64?0:1):c.off?0:bl
 S.sl.t=m==='angry'&&s<1.6?.5:F?-.62*sm(.10,.22,p):0;spr(S.sl,300,30);S.w.t=F?1-.35*S.fight:m==='relief'&&s<.2?.6:0;S.ch.t=F?sm(.60,.72,p):0
 S.br.t=m==='relief'?(s<.24?.05:s<.8?-.13:0):0
 const back=F||(m==='relief'&&s<.22);S.lx.t=back?-1:m==='relief'&&s<1?0:S.px;S.ly.t=back?-.1:m==='relief'&&s<1?.5:S.py
 spr(S.o,560,43);spr(S.w,520,36);spr(S.ch,620,44);spr(S.lx,back?420:170,back?36:22);spr(S.ly,170,22);spr(S.br,150,15)
 if((m==='relief'&&s>1.35)||(m==='angry'&&s>1.9))mood('idle')
 S.q.t=S.press?1:0;spr(S.q,620,34);S.n.t=0;spr(S.n,430,17);S.pop.t=0;spr(S.pop,520,15);DL.forEach((l,i)=>{const a=S.L[i];a.t=!S.gone&&S.x.v+S.rx*Math.max(0,S.z.v)+3<l.x-l.h?1:0;spr(a,a.t?430:900,a.t?24:52);if(a.v<0)a.v=a.d=0})
 S.U.forEach((a,i)=>{a.t=S.gone&&s>.07+i*.035?1:0;spr(a,a.t?520:1500,a.t?23:76);if(a.v<0)a.v=a.d=0})
 // sweat
 if(F&&p>.16&&S.t>S.nd&&!calm()){const i=++S.cnt,L=i%3===2&&p>.4,U=i%3===1;S.nd=S.t+mix(.23,.125,p);const a=L?-2.35+rnd(i)*.35:(U?-1.25:-.62)+rnd(i)*.28,v=mix(230,360,p)*mix(.85,1.15,rnd(i+9));S.fx.push({k:'drop',side:!L,x:S.x.v+(L?-.62:U?.62:.92)*rx,y:L?14:U?16:38,vx:Math.cos(a)*v+S.x.d*.8,vy:Math.sin(a)*v,r:mix(.75,1.2,rnd(i+5)),t:0,l:.52})}
 if(m==='relief'&&s>=.42&&s<.42+H)S.fx.push({k:'drop',x:S.x.v+44,y:24,vx:14,vy:-18,r:1,t:0,l:.85,g:190})
 for(const f of S.fx){f.t+=H;f.vy+=(f.g??1150)*H;if(f.dr){f.vx*=1-f.dr*H;f.vy*=1-f.dr*H}f.x+=f.vx*H;f.y+=f.vy*H
  if(f.side&&F){const u=(f.y-70)/(S.ry+8);if(Math.abs(u)<1)f.x=Math.max(f.x,S.x.v+(S.rx+11)*Math.sqrt(1-u*u))}}S.fx=S.fx.filter(f=>f.t<f.l)}
const letters=(id,word,cx)=>{const g=$(id),fs=fit(word,47,200);g.setAttribute('font-size',f1(fs))
 return chars(word,fs,cx).map(l=>{const e=document.createElementNS(NS,'text');e.textContent=l.c;e.setAttribute('y',f1(fs*.36));g.append(e);return{...l,e}})}
const DL=letters('td',o.label,242),UL=letters('tu',o.undoLabel,184.8)
const FX=Array.from({length:26},()=>{const e=document.createElementNS(NS,'path');$('fx').append(e);return e})
function draw(){const p=S.p,F=S.mood==='fear'&&!S.gone,A=calm()?0:1,j=F?A*sm(.3,1,p):0,jx=(Math.sin(S.t*83)+.5*Math.sin(S.t*131))*j,br=Math.sin(S.t*2.2)*.008
 const v=cl(Math.abs(S.x.d)/700),z=Math.max(0,S.z.v),rx=S.rx*z*(1+.10*v)*(1-S.br.v*.55),ry=(S.rx>50?Math.min(62,S.ry*z*(1-.07*v)*(1+S.br.v+br)):S.ry*z*(1+br)),y=70+(59-Math.min(59,ry))*(S.mood==='relief'?.9:.35),x=cl(S.x.v+jx*1.5,8+rx+Math.max(0,y-70)*.62,WALL-rx*mix(1,.9,sm(59,45,S.rx)))
 for(const[k,a]of[['bo',0],['sh',0]]){$(k).setAttribute('cx',f1(x));$(k).setAttribute('cy',f1(y+a));$(k).setAttribute('rx',f1(Math.max(0,rx)));$(k).setAttribute('ry',f1(Math.max(0,ry)))}
 const es=Math.min(1,.18+.82*S.rx/46)*cl(z,0,1.1),gap=Math.min(mix(20,16,sm(59,36,S.rx)),S.rx*.37)*z,tilt=cl(S.x.d/80,-9,9)-9*S.fight-(F?3*Math.sin(p*Math.PI*9)*S.fight:0),ex=x+S.lx.v*mix(8,3,sm(.02,.3,p))+(F?3+2.4*sm(48,28,S.rx):0),ey=y-5+S.ly.v*7
 $('ey').setAttribute('transform',`rotate(${f1(tilt)} ${f1(x)} ${f1(y)})`);$('ey').setAttribute('stroke-width',f1(mix(4,6.8,Math.max(cl(S.ch.v),1-sm(.02,.34,S.o.v)))*es));$('ey').setAttribute('visibility',z<.06?'hidden':'visible')
 for(const i of[0,1])$('e'+i).setAttribute('d',eye(ex+(i?gap:-gap),ey,cl(S.o.v,0,1.05),cl(S.w.v,0,1.2),cl(S.ch.v),i?-1:1,es,S.sl.v))
 const E=S.E.v+jx*.8,b=S.bul+(F?0:cl(-S.E.d*.012,-10,16)),q=o=>`M${f1(E+o)} -30Q${f1(E+o+b*2)} 70 ${f1(E+o)} 170H-160V-30Z`;$('r0').setAttribute('d',q(0));$('r1').setAttribute('d',q(15));$('r2').setAttribute('d',q(23))
 DL.forEach((l,i)=>{const k=cl(S.L[i].v,0,1.3),h=1-cl(k);l.e.setAttribute('visibility',k<.12?'hidden':'visible');l.e.setAttribute('transform',`translate(${f1(l.x+h*20)} ${f1(70-h*20)}) rotate(${f1(h*38)}) scale(${k.toFixed(3)})`)})
 UL.forEach((l,i)=>{const k=cl(S.U[i].v,0,1.3);l.e.setAttribute('visibility',k<.12?'hidden':'visible');l.e.setAttribute('transform',`translate(${f1(l.x)} ${f1(70+(1-cl(k))*16)}) scale(${k.toFixed(3)})`)})
 const g=1+S.pop.v*.8-.022*S.q.v;$('pl').setAttribute('transform',`translate(186 70) scale(${g.toFixed(4)}) translate(-186 -70)`)
 $('sq').style.transform=`translate3d(${f1(S.n.v+jx*1.3)}px,0,0) rotate(${(S.n.v*.10+jx*.12).toFixed(3)}deg) scale(${(1-.010*S.q.v).toFixed(4)})`
 FX.forEach((e,i)=>{const f=S.fx[i];if(!f)return e.setAttribute('visibility','hidden');const k=f.t/f.l,s=sm(0,.16,k)*(1-sm(.62,1,k))*f.r;e.setAttribute('visibility','visible');e.setAttribute('fill',f.c||'#4aa8ff')
  const sp=Math.hypot(f.vx,f.vy),an=Math.atan2(f.vy,f.vx)*57.3,dt=f.k==='dot',ey=f.k==='eye',str=dt?1+Math.min(1.6,sp/480):1
  e.setAttribute('d',dt?'M-1 0A1 1 0 1 1 1 0A1 1 0 1 1 -1 0Z':ey?'M-8.5 -9A8.5 8.5 0 0 1 8.5 -9V9A8.5 8.5 0 0 1 -8.5 9Z':'M0 -15C6 -6 10 0 10 6A10 10 0 0 1 -10 6C-10 0 -6 -6 0 -15Z')
  e.setAttribute('transform',`translate(${f1(f.x)} ${f1(f.y)}) rotate(${f1(ey?f.t*f.w*57.3:dt?an:an-90)}) scale(${(Math.max(0,s)*str).toFixed(3)} ${(Math.max(0,s)/Math.sqrt(str)).toFixed(3)})`)})}

const b=$('bt');b.setAttribute('aria-label',HL);b.style.touchAction='none';b.onpointerdown=e=>{if(e.button)return;b.setPointerCapture(e.pointerId);down()};b.onpointerup=up;b.onpointercancel=up;b.oncontextmenu=e=>e.preventDefault()
b.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)down()}};b.onkeyup=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();up()}};b.onblur=()=>{if(!S.gone)up()}
Object.assign(c,{sq:$('sq'),adv:step,draw,press:down,release:up,look(x,y){const r=b.getBoundingClientRect(),u=r.width/W;S.px=cl(((x-r.x)/u-S.x.v)/200,-1,1);S.py=cl(((y-r.y)/u-70)/200,-1,1)},away(){S.px=S.py=0}})})

// ---- the ball and the bouncing letters, shared by the newer pieces
const Ball=(c,g,at,o={})=>{const bg=c.g(g),sh=el(bg,'ellipse',{fill:'#000',opacity:.13}),bo=el(bg,'ellipse',{fill:'#fff'}),f=c.face(bg,{y:-5,gap:20,es:1,ax:8,ay:7,at,...o});return{g:bg,f,put(x,y,rot,rx,ry,z=1){for(const e of[bo,sh])set(e,{rx:f1(Math.max(2,rx)),ry:f1(Math.max(2,ry))});set(sh,{cx:f1(6*Math.sin(rot/57.3)),cy:f1(6*Math.cos(rot/57.3))});tr(bg,x,y,rot,z,z);f.at=[x,y]}}}
const Word=(c,g,t,fs,max,cx,cy,fill=INK)=>{const F=fit(t,fs,max),L=chars(t,F,cx).map(l=>({...l,e:c.tx(g,l.ch,0,0,F,{fill}),k:c.sp(0,520,22)}));return{L,F,show(on,s=9){L.forEach((l,i)=>{const v=on&&s>i*.04;l.k.t=v?1:0;l.k.k=v?520:1100;l.k.c=v?22:64})},draw(fx=x=>x,sx=1,dy=0){L.forEach(l=>{const k=cl(l.k.v,0,1.3);l.e.setAttribute('visibility',k<.08||sx<.05?'hidden':'visible');l.e.setAttribute('transform',`translate(${f1(fx(l.x))} ${f1(cy+dy+(1-cl(k))*18)}) scale(${(k*sx).toFixed(3)} ${k.toFixed(3)})`)})},fill(v){L.forEach(l=>l.e.setAttribute('fill',v))}}}
const pill=(c,g,id)=>{el(el(c.r,'clipPath',{id}),'rect',{x:54,y:170,width:372,height:140,rx:70});const r=el(g,'rect',{x:54,y:170,width:372,height:140,rx:70,fill:COL.gray}),i=c.g(g);i.setAttribute('clip-path',`url(#${id})`);return[r,i]}
const flip=(c,h,o={})=>{let V=false;const a=o.attr||'aria-pressed';h.el.setAttribute(a,false);const put=v=>{V=!!v;h.el.setAttribute(a,V);o.name&&h.el.setAttribute('aria-label',o.name(V))};c.val=()=>V;c.set=v=>{put(v);o.snap?.(V)};return v=>{put(v??!V);o.go(V);c.emit()}}
// focus ring that follows the silhouette instead of the hit box
const halo=(c,h,g,d,w=0)=>{const G=el(g,'g',{visibility:'hidden'}),mk=(k,s)=>el(G,'path',{d,fill:w?'none':k,stroke:k,'stroke-width':w+s,'stroke-linejoin':'round','stroke-linecap':'round'});mk('#3d7bff',28);mk('#ffffff',16);g.prepend(G);h.el.style.outline='none';const f=()=>G.setAttribute('visibility',h.el.matches(':focus-visible')?'visible':'hidden');for(const k of['focus','keydown','keyup'])c.on(h.el,k,f);c.on(h.el,'blur',f)}

// ---- a pill the ball runs along. Things wait on its right and stay done on its left
const Track=(c,g,n,id)=>{const X0=48,WD=384,R=59,S=(WD-140)/n,at=v=>X0+70+v*S,rc=el(g,'rect',{x:X0,y:170,width:WD,height:140,rx:70,fill:COL.gray});el(el(c.r,'clipPath',{id}),'rect',{x:X0,y:170,width:WD,height:140,rx:70});const gi=c.g(g);gi.setAttribute('clip-path',`url(#${id})`);return{X0,WD,R,S,at,rc,gi,left:i=>X0+11+S*(i+.5),right:i=>X0+127+S*(i+.5),past:(x,i)=>x>at(i+.5)}}

// ---- floating download: the water is the progress, and the ball is in the tank
T('download',{label:'Download',done:'Open',demo:false},{m:['progress','reset'],box:[54,160,372,140]},c=>{const o=c.o,BLUE='#2f8bff',X0=124,TOP=188,YB=250,SIT=123
 el(el(c.r,'clipPath',{id:'tk'}),'rect',{x:54,y:180,width:372,height:140,rx:70});el(el(c.r,'clipPath',{id:'ti'}),'rect',{x:62,y:188,width:356,height:124,rx:62})
 c.v.setAttribute('viewBox','0 10 480 480');c.bR.setAttribute('height',500);const pg=c.g();el(pg,'rect',{x:54,y:180,width:372,height:140,rx:70,fill:'#dededa'});const lg=c.g(pg),LF=fit(o.label,45,186),LT=chars(o.label,LF,298).map(l=>({...l,e:c.tx(lg,l.ch,0,0,LF),k:c.sp(1,430,24),y:c.sp(250,120,11),r:c.sp(0,90,9)}))
 const gi=c.g(pg);gi.setAttribute('clip-path','url(#ti)');const wt=c.g(pg);wt.setAttribute('clip-path','url(#tk)');const w2=el(wt,'path',{fill:'#0b3f8f',opacity:.16}),w1=el(wt,'path',{fill:'#a9d2ff'}),w0=el(wt,'path',{fill:BLUE}),pc=c.tx(wt,'',240,0,40,{fill:'#fff'}),DF=fit(o.done,48,230),DT=chars(o.done,DF,240).map(l=>({...l,e:c.tx(pg,l.ch,0,0,DF,{fill:'#fff'}),k:c.sp(0,520,23)})),go=c.g()
 const bg=c.g(gi),sh=el(bg,'ellipse',{cy:6,fill:'#000',opacity:.13}),bo=el(bg,'ellipse',{fill:'#fff'}),f=c.face(bg,{y:-9,gap:20,es:1,ax:8,ay:7,at:[X0,YB]})
 const L=c.sp(345,90,19),x=c.sp(X0,90,15),y=c.sp(YB,300,20),ry=c.sp(59,420,30),r=c.sp(0,70,8),sl=c.sp(0,38,2.6),pp=c.sp(0,520,15),dn=c.sp(0,420,14),q=c.sp(0,620,34);let P=0,PT=0,air=null,out=false,wet=false
 const place=v=>{if(v===out)return;out=v;(v?go:gi).append(bg)},drops=(X,Y,n,pw)=>{for(let i=0;i<n;i++){const k=++c.cnt,a=-1.57+(i/(n-1)-.5)*2.3+(rnd(k)-.5)*.2,v=mix(260,620,rnd(k+3))*pw;c.add({c:BLUE,x:X+(i/(n-1)-.5)*90,y:Y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:mix(.7,1.5,rnd(k+5)),l:mix(.5,.85,rnd(k+7)),g:1500})}}
 const name=t=>h.el.setAttribute('aria-label',t),h=c.hit(o.label,240,240,372,140,70,()=>{if(c.m==='idle'){if(o.demo)c.dm=0;c.api.progress(0);c.emit('start',{})}else if(c.m==='sat'){c.emit('open',{});c.api.reset()}});c.act=()=>h.el.click()
 c.api.progress=v=>{if(c.m==='idle'){c.go('fill');P=0;r.d+=40*AM();sl.d+=30*AM();c.say('Downloading')}if(c.m!=='fill')return;PT=Math.max(PT,cl(+v||0));name(o.label+', '+Math.round(PT*100)+'%')}
 c.api.reset=()=>{if(c.m==='idle'||c.m==='drain')return;PT=0;c.dm=null;if(out)air={v:-430,w:-250};c.go('drain');name(o.label)}
 c.step=()=>{const m=c.m,s=c.s;q.t=h.d?1:0;pp.t=dn.t=0;sl.t=0;r.t=0
  if(m==='fill'){if(c.dm!=null){c.dm+=H;const u=cl(c.dm/2.4);PT=u<.35?u*1.05:u<.55?.3675+(u-.35)*.45:u<.62?.4575:mix(.4575,1,(u-.62)/.38);name(o.label+', '+Math.round(PT*100)+'%')}P+=(PT-P)*H*9;if(PT>=1&&P>.985){c.go('pop');P=1;name(o.done);c.say('Downloaded');c.emit('done',{})}}
  L.t=m==='idle'||m==='drain'?345:m==='fill'?mix(326,197,P):158;L.k=m==='pop'?420:m==='drain'?34:110;L.c=m==='pop'?34:m==='drain'?11:20
  const S=L.v,fl=S-44<YB,sq=Math.max(7,Math.min(59,(S-TOP)/1.746)),tight=1-sm(12,56,sq)
  if(!out){if(m==='pop'){ry.t=9;y.t=TOP+20}else{ry.t=sq;y.t=fl?Math.max(TOP+sq,S-44*sq/59+(calm()?0:Math.sin(c.t*3.1)*3.2*(1-tight))):YB}
   if(fl&&!wet&&m==='fill'){wet=true;y.d-=170*AM();r.d-=70*AM();sl.d+=60*AM()}if(!fl)wet=false
   x.t=m==='pop'?240:mix(X0,240,tight)+(fl&&!calm()?Math.sin(c.t*1.35)*7*(1-tight):0);r.t=fl&&!calm()?Math.sin(c.t*2.05)*7*(1-tight):0}
  // out through the top, one somersault, and it sits on the lid
  if(m==='pop'&&s>=.15&&!out&&!air){place(true);pp.d+=3.2*AM();x.v=240;x.d=0;y.v=202;ry.v=46;ry.t=59;drops(240,182,11,1);c.kick(120);c.flood('#b9dcff',240,170);if(calm()){y.v=y.t=SIT;y.d=0;ry.v=59;c.go('sat')}else{air={v:-790,w:-1};r.v=0;c.a0=c.t}}
  if(air){ry.t=59;air.v+=2700*H;y.v+=air.v*H;y.d=0;y.t=y.v;x.t=240;if(m==='pop'){const T=.45;r.v=-360*sm(0,1,(c.t-c.a0)/T);r.d=0;r.t=r.v;if(air.v>0&&y.v>=SIT){y.v=y.t=SIT;ry.d=-air.v*.95;dn.d+=2.6*AM();r.v=0;air=null;c.go('sat')}}else if(m==='drain'){x.t=mix(240,X0,.5);r.t=-14;const wl=Math.min(YB,L.v-44);if(air.v>0&&y.v>=Math.max(185,Math.min(wl,243))){place(false);c.flood('#ffffff',x.v,250);y.d=air.v*.55;air=null;sl.d+=150*AM();drops(x.v,Math.max(186,L.v),8,.7);dn.d+=2*AM()}}}
  if(m==='sat'){y.t=SIT;x.t=240;ry.t=h.on?55:59;if(out===false)place(true)}
  if(m==='drain'&&!air&&L.v>326&&s>.8){c.go('idle');x.d+=0}
  f.at=[x.v,y.v]
  if(m==='fill'){if(!fl){f.lx.t=.25;f.ly.t=1;f.w.t=cl(P*4);}else if(tight>.72)f.ch.t=1;else if(tight>.08){f.w.t=1;f.sl.t=-.62;f.ly.t=-.5;f.lx.t=Math.sin(c.t*5)*.6}else if(c.mx==null){f.ly.t=.1;f.w.t=s<1.4?.5:0}}
  else if(m==='pop'){out?(f.w.t=1):(f.ch.t=1)}else if(m==='sat'){if(s<.12)f.o.t=0;else if(s<1.5)f.happy();else if(h.on){f.ly.t=1;f.lx.t=0}}else if(m==='drain'){if(air)f.w.t=1;else if(s<1.9){f.ly.t=.8;f.o.t=Math.min(f.o.t,.62)}}
  if(m==='fill'&&tight>.3&&c.t>(c.nx||0)){c.nx=c.t+mix(.3,.13,tight);const i=++c.cnt,d=i%2?1:-1;c.add({x:x.v+d*62,y:188,vx:d*mix(90,240,rnd(i)),vy:-mix(130,260,rnd(i+3)),r:mix(.7,1.15,rnd(i+5)),l:.6})}
  if(m==='sat'&&s<1.3&&c.t>(c.nx||0)){c.nx=c.t+.24;const i=++c.cnt,d=i%2?1:-1;c.add({c:BLUE,x:240+d*mix(30,54,rnd(i)),y:142,vx:d*20,vy:10,r:.8,l:.42,g:700})}
  LT.forEach((l,i)=>{const ly=S-15-LF*.36,w=ly<250;l.k.t=m==='idle'||(m==='drain'&&L.v>250+LF*.5&&s>.5+i*.045)?1:m==='fill'&&S>238-i%3*6&&!(P>.2&&x.v+(c.rx||59)>l.x-l.h+3)?1:0;l.k.k=l.k.t?430:700;l.k.c=l.k.t?22:46;l.y.t=w&&m==='fill'?Math.max(207,ly+(calm()?0:Math.sin(c.t*3.4+i*.9)*4)):250;l.r.t=w&&m==='fill'&&!calm()?Math.sin(c.t*2.6+i*1.7)*13:0})
  DT.forEach((l,i)=>{l.k.t=(m==='pop'||m==='sat')&&L.v<176&&(m==='sat'||s>.3+i*.045)?1:0;l.k.k=l.k.t?520:1500;l.k.c=l.k.t?21:74})}
 const wave=(d,a)=>{let p='';for(let X=40;X<=440;X+=16){const u=(X-240)/190;p+=(X===40?'M':'L')+X+' '+f1(L.v+d+sl.v*.35*u+a*Math.sin(X*.026+c.t*3.3)+a*.5*Math.sin(X*.047-c.t*4.4))}return p+'V380H40Z'}
 c.paint=()=>{const g=1+pp.v*.5-.016*q.v,a=calm()?0:mix(2.2,5.2,cl(Math.abs(L.d)/70+Math.abs(sl.v)/60))*sm(168,200,L.v);tr(pg,240,320,0,g+dn.v*.10,g-dn.v*.35);pg.setAttribute('transform',pg.getAttribute('transform')+' translate(-240 -320)');w2.setAttribute('d',wave(-21,a));w1.setAttribute('d',wave(-13,a));w0.setAttribute('d',wave(0,a))
  const R=Math.max(3,ry.v),rx=59*Math.pow(59/Math.min(R,72),R<59?.46:.8),v=cl(Math.abs(air?air.v:0)/1500,0,.12),X=cl(x.v,(c.rx=rx,62)+Math.min(rx,150),418-Math.min(rx,150)),Y=out?y.v+(59-R)*(air?0:1)+dn.v*22:Math.max(TOP+R-1,Math.min(312-R,y.v));set(sh,{cx:f1(6*Math.sin((r.v)/57.3)),cy:f1(6*Math.cos((r.v)/57.3))});tr(bg,X,Y,r.v,1-v,1+v);for(const e of[bo,sh])set(e,{rx:f1(rx),ry:f1(R)});sh.setAttribute('opacity',.13);bo.setAttribute('stroke',out&&c.bare?'#b9dcff':'none');bo.setAttribute('stroke-width',9);const z=Math.min(1,.22+.78*R/50);f.es=z;f.gap=mix(24,20,sm(20,55,R));f.y=-9*z;f.ay=7*z
  const n=c.m==='fill'?Math.round(P*100)+'%':'';if(pc.textContent!==n)pc.textContent=n;const po=c.m==='fill'?sm(268,250,L.v):0;pc.setAttribute('opacity',f1(po));pc.setAttribute('y',f1(mix(L.v,320,.5)+14+16*(1-po)))
  LT.forEach(l=>{const k=cl(l.k.v,0,1.3);l.e.setAttribute('visibility',k<.1?'hidden':'visible');l.e.setAttribute('transform',`translate(${f1(l.x)} ${f1(l.y.v)}) rotate(${f1(l.r.v)}) scale(${k.toFixed(3)})`)});DT.forEach(l=>{const k=cl(l.k.v,0,1.3);l.e.setAttribute('visibility',k<.1?'hidden':'visible');l.e.setAttribute('transform',`translate(${f1(l.x)} ${f1(250+(1-cl(k))*20)}) scale(${k.toFixed(3)})`)})}})

// ---- blindfold password: it wears a sleep mask, and it does peek
T('password',{placeholder:'Password',value:'',maxlength:32},{box:[30,150,420,180]},c=>{const o=c.o,VI='#7657ff',FS=38,PI=22,TX=70,TW=222,BX=360,BY=240,R=56
 el(el(c.r,'clipPath',{id:'pt'}),'rect',{x:TX-8,y:180,width:TW+8,height:120});el(el(c.r,'clipPath',{id:'pm'}),'circle',{r:R+1.5})
 const g=c.g();c.box(g,408,136,68,COL.gray,0);g.setAttribute('transform','translate(240 240)');const tg=c.g();tg.setAttribute('clip-path','url(#pt)');const ti=c.g(tg),bg=c.g(),sh=el(bg,'circle',{r:R,cy:6,fill:'#000',opacity:.13}),bo=el(bg,'circle',{r:R,fill:'#fff'}),f=c.face(bg,{y:-4,gap:19,es:.96,ax:8,ay:7,at:[BX,BY]}),mc=c.g(bg),ms=c.g(mc),mk0=c.g(mc);ms.setAttribute('clip-path','url(#pm)');const st=c.g(ms);el(st,'path',{d:'M-80 -10Q0 -20 80 -10V2Q0 -8 -80 2Z',fill:'#5a3de0'});el(mk0,'path',{d:'M-44 -21Q0 -31 44 -21Q52 -18 51 -4C50 17 34 25 20 24C9 23 5 13 0 13S-9 23 -20 24C-34 25 -50 17 -51 -4Q-52 -18 -44 -21Z',fill:'#000',opacity:.12,transform:'translate(0 5)'});el(mk0,'path',{d:'M-44 -21Q0 -31 44 -21Q52 -18 51 -4C50 17 34 25 20 24C9 23 5 13 0 13S-9 23 -20 24C-34 25 -50 17 -51 -4Q-52 -18 -44 -21Z',fill:VI});for(const s of[-1,1])el(mk0,'path',{d:`M${s*20-10} -3Q${s*20} 6 ${s*20+10} -3`,fill:'none',stroke:'#cfc4ff','stroke-width':4.6,'stroke-linecap':'round'})
 const I=c.input({type:'password',placeholder:o.placeholder,'aria-label':o.placeholder,maxlength:o.maxlength,autocomplete:'current-password'},TX+TW/2,240,TW,120);I.style.fontSize=FS+'px';I.style.color='transparent';I.style.caretColor=INK;ring(c,I,28,164,424,152)
 const my=c.sp(0,300,19),mr=c.sp(0,260,15),x=c.sp(0,190,17),r=c.sp(0,170,14),s=c.sp(0,420,14),q=c.sp(0,620,34);let show=false,key=-9,A=[],peek=0,tm=-9,rd=-9,caught=-9;const bw=meas('•',FS)+.025*FS
 const ls=()=>I.style.letterSpacing=show||!I.value?'-.025em':PI-bw+'px'
 const sync=()=>{const V=[...I.value];while(A.length<V.length){const i=A.length;A.push({t:c.tx(ti,'',0,0,FS),d:el(ti,'circle',{r:6.2,fill:INK}),k:c.sp(show?1:0,420,27),z:c.sp(0,520,20),x:c.sp(i*PI+PI/2,420,34),ch:''})}V.forEach((ch,i)=>{const a=A[i];if(a.ch!==ch){a.ch=ch;a.t.textContent=ch}});A.forEach((a,i)=>a.on=i<V.length);let w=0;V.forEach((ch,i)=>{const e=meas(V.slice(0,i+1).join(''),FS);A[i].gx=(w+e)/2;w=e})}
 c.on(I,'input',()=>{ls();const n=I.value.length;if(n>(c.ln||0))key=c.t;c.ln=n;sync();c.host._sync()});c.on(I,'change',()=>c.emit());c.on(I,'focus',()=>c.fo=true);c.on(I,'blur',()=>c.fo=false)
 const h=c.hit('Show password',BX,BY,R*2,R*2,R,()=>{show=!show;const a=I.selectionStart,b=I.selectionEnd;I.type=show?'text':'password';try{I.setSelectionRange(a,b)}catch{}ls();sync();h.el.setAttribute('aria-pressed',show);tm=c.t;s.d+=(show?3.6:-3)*AM();if(show){my.d-=260*AM();mr.d-=190*AM();rd=c.t+.35}else my.d+=120*AM();c.emit('toggle',{value:show})},{attr:{'aria-pressed':false}});ls()
 c.act=()=>h.el.click();c.type=t=>{I.value=t;I.dispatchEvent(new Event('input'))};c.val=()=>I.value;c.set=v=>{I.value=v;c.ln=v.length;ls();sync()}
 c.step=()=>{const d=c.t-tm,ty=c.t-key,n=I.value.length;q.t=h.d?1:0;s.t=0
  // it peeks when you have been typing for a moment, and hides if you go near
  const near=h.on;if(near&&peek>.5&&caught<c.t-1.5&&!show){caught=c.t;s.d-=2.6*AM();r.d+=60*AM()}const wp=!show&&n>=3&&ty<1.5&&ty>.16&&c.t-caught>1.4&&!near;peek+=((wp?1:0)-peek)*H*(wp?7:16)
  my.t=show?-47:-18*peek;mr.t=show?-11:9*peek;x.t=show?-3*sm(0,.4,d)*(n?1:0):n&&ty<1.6?-9:0;r.t=show?0:n&&ty<1.6?-8:h.on&&!calm()?Math.sin(c.t*9)*2.5:0
  if(!show){f.w.t=peek>.3?.3:0;f.o.t=peek>.2?1:.8;f.lx.t=peek>.2?-1:0;f.ly.t=peek>.2?.9:.2}
  else if(d<.3)f.w.t=1;else if(n&&d<.35+n*.085+.5){const u=cl((c.t-rd)/(n*.085+.15));f.lx.t=mix(-1.15,-.55,u);f.ly.t=0;f.w.t=.35}else if(n&&d<n*.085+1.75)f.happy();else if(ty<1){f.lx.t=-1;f.ly.t=0}
  A.forEach((a,i)=>{const L=d>(n-1-i)*.032;if(L)a.k.t=show?1:0;a.z.t=a.on?1:0;a.z.k=a.on?620:1400;a.z.c=a.on?24:70;a.x.t=show?a.gx||0:i*PI+PI/2})}
 c.paint=()=>{const v=s.v,k=1-.045*q.v;tr(bg,BX+x.v,BY,r.v,k*(1-v*.35),k*(1+v));const m=cl(-my.v/43,0,1.2);tr(mk0,0,my.v-2,mr.v,mix(.94,.78,m),mix(1,.76,m));tr(st,0,my.v*.8-2,mr.v,1,mix(1,.8,m));ti.setAttribute('transform',`translate(${f1(TX-I.scrollLeft)} 240)`);A.forEach((a,i)=>{const z=Math.max(0,a.z.v),K=cl(a.k.v,0,1.15),X=a.x.v;a.t.setAttribute('visibility',z*K<.08?'hidden':'visible');a.t.setAttribute('transform',`translate(${f1(X)} ${f1((1-K)*14)}) rotate(${f1((1-K)*-24)}) scale(${(z*K).toFixed(3)})`);const D=z*(1-cl(K*1.5));a.d.setAttribute('visibility',D<.05?'hidden':'visible');a.d.setAttribute('transform',`translate(${f1(X)} ${f1(-(1-Math.min(1,z))*16)}) scale(${D.toFixed(3)})`)})}})

// ---- crowded guests: every one is a ball, and they have to fit
T('guests',{value:2,min:1,max:5,label:'Guests',one:'guest',many:'guests'},{box:[46,114,388,306]},c=>{const o=c.o,MX=cl(Math.round(o.max),1,7),MN=cl(Math.round(o.min),0,MX),CY=190
 const pg=c.g(),rc=el(pg,'rect',{y:-70,height:140,rx:70,fill:'#dededa'}),bk=c.g(),cp=el(el(c.r,'clipPath',{id:'gp'}),'rect',{x:62,y:CY-62,width:356,height:124,rx:62}),gi=c.g();gi.setAttribute('clip-path','url(#gp)');const fr=c.g()
 const B=Array.from({length:MX+2},(_,i)=>{const g=el(gi,'g'),sh=el(g,'path',{fill:'#000',opacity:.15,transform:'translate(0 5)'}),b=el(g,'path',{fill:'#fff'}),f=c.face(g,{y:-5,ph:i*1.3+.4});return{g,sh,b,f,in:false,air:null,x:c.sp(240,230,21),y:c.sp(CY,320,20),rx:c.sp(59,260,18),s:c.sp(0,420,14),el:c.sp(0,150,13),tl:c.sp(0,120,10),r:0,t0:-9,vis:false}})
 let Q=[],last=-9,dir=1,full=-9;const w=c.sp(0,420,14),ht=c.sp(0,120,18),nm=c.sp(0,430,16),q=[c.sp(0,620,34),c.sp(0,620,34)],nt=c.g(),nb=c.tx(nt,'',0,0,54,{class:'out'}),lb=c.tx(c.r,'',240,396,27,{opacity:.6,class:'out'})
 const bt=[-1,1].map(s=>{const g=c.g();c.body(g,'circle',{r:44},s>0?INK:'#dededa',0);el(g,'path',{d:s>0?'M-16 0H16M0 -16V16':'M-16 0H16',stroke:s>0?'#fff':INK,'stroke-width':9,'stroke-linecap':'round'});return g}),wd=c.sp(372,170,13),pack=n=>{const I=wd.v-16,w=Array.from({length:n},(_,i)=>1+.42*cl(Q[i]?.el?.v||0,-.3,1.2)),S=w.reduce((a,b)=>a+b,0),fr=n*118<=I,rr=w.map(k=>fr?59:I*k/S/2),L=2*rr.reduce((a,b)=>a+b,0);let x=240-L/2;return{rr,r:rr[n-1],p:rr.map(r=>{const q=[x+r,0];x+=2*r;return q})}},SK=[4,-3,3,-4,3,-3],SB=[6,-6,5,-6,6,-5],shape=(rx,ry,k,A,B)=>{const w=rx-1.4*k,hh=62,rc=Math.min(mix(30,11,k),w*.6),P=[],side=(x,y)=>{const s=x>0?B:A,u=y/hh;return x+s[0]*u+s[1]*(1-u*u)},pt=(ex,ey,x,y)=>P.push(f1(mix(ex,side(x,y),k))+' '+f1(mix(ey,y,k)));for(const[sx,sy,a0]of[[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]]){for(let i=0;i<=9;i++){const a=(a0+i/9)*1.570796,C=Math.cos(a),S=Math.sin(a);pt(rx*C,ry*S,sx*(w-rc)+rc*C,sy*(hh-rc)+rc*S)}const a=(a0+1)*1.570796,ex=rx*Math.cos(a),ey=ry*Math.sin(a);if(a0%2)for(let i=1;i<8;i++)pt(ex,ey,sx*w,sy*(hh-rc)*(1-i/4))}return'M'+P.join('L')+'Z'}
 const free=()=>B.find(b=>!b.vis)||B.find(b=>!b.in),show=(b,p)=>{b.vis=true;p.append(b.g)}
 const aria=()=>{const n=Q.length;hs[0].el.setAttribute('aria-disabled',n<=MN);hs[1].el.setAttribute('aria-disabled',n>=MX);nb.textContent=n;lb.textContent=n===1?o.one:o.many;c.fit(lb,27,150)}
 const add=now=>{const n=Q.length+1,P=pack(n),m=Q.at(-1),b=free();Object.assign(b,{in:true,t0:c.t});Q.push(b);b.vis=true;gi.insertBefore(b.g,m?m.g:null);if(now||!m){b.x.v=P.p[n-1][0];b.y.v=CY+P.p[n-1][1];b.rx.v=now?P.r:4}else{b.x.v=m.x.v+4;b.y.v=m.y.v;b.rx.v=m.rx.v*.86;b.x.d=520;m.x.d-=260;m.s.d-=3.2}b.s.v=0;b.s.d=m?-3.2:3;b.el.v=b.el.d=0;Q.forEach((p,k)=>{if(k<n-1&&n>3){p.x.d-=60*AM();p.el.d-=mix(1.2,3.4,k/(n-1))*AM()}});last=c.t;dir=1},drop=now=>{const b=Q.pop(),m=Q.at(-1);b.in=false;b.t0=c.t;b.to=m;last=c.t;dir=-1;if(now)b.vis=false;else if(m)gi.insertBefore(b.g,m.g)}
 const ch=d=>{const n=Q.length;if(d>0&&n>=MX){if(c.t-full<.35)return;full=c.t;c.say('Full');c.emit('full',{value:n});w.d+=2.2*AM();c.kick(190);Q.forEach((b,i)=>{b.x.d+=(i%2?1:-1)*50*AM();b.el.d+=(i%2?7:-7)*AM()});return}if(d<0&&n<=MN){Q.forEach(b=>b.s.d-=2.4*AM());c.kick(-120);c.no=c.t;return}d>0?add(calm()):drop(calm());nm.d+=d*170*AM();aria();c.say(Q.length+' '+lb.textContent);c.emit()}
 const hs=[-1,1].map((s,i)=>c.hit((s>0?'More ':'Fewer ')+o.many,240+s*116,372,88,88,44,()=>ch(s)));c.role('group',o.label);c.act=ch;c.val=()=>Q.length;c.set=v=>{v=cl(Math.round(v),MN,MX);while(Q.length<v)add(true);while(Q.length>v)drop(true);aria()};c.set(o.value)
 c.step=()=>{const n=Q.length,P=pack(Math.max(1,n)),T=sm(3,MX,n);w.t=0;ht.t=T;nm.t=0;if(n>4&&c.t>(c.eb||0)&&!calm()){c.eb=c.t+mix(1.1,1.9,rnd(++c.cnt));c.who=(c.who+1+Math.floor(rnd(c.cnt+3)*(n-1)))%n||0;c.wt=c.t}const eb=n>4&&c.t-(c.wt||-9)<.75?c.who:-1;hs.forEach((h,i)=>q[i].t=h.d?1:0)
  B.forEach(b=>{b.s.t=0;b.f.at=[b.x.v,b.y.v];if(!b.vis)return
   // leaving: it goes back into its neighbour, who swallows
   if(!b.in){const m=b.to;b.f.o.t=0;b.rx.k=420;b.x.k=420;b.x.c=30;if(m){b.x.t=m.x.v;b.y.t=m.y.v;b.rx.t=m.rx.v*.5}else b.rx.t=0;if(!m&&b.rx.v<5||m&&Math.hypot(b.x.v-m.x.v,b.y.v-m.y.v)<b.rx.v*.55){b.vis=false;if(m){m.s.d+=5.5*AM();m.gu=c.t}}return}
   const i=Q.indexOf(b),age=c.t-b.t0,s=c.t-last;b.rx.k=260;b.x.k=age<.5?300:230;b.x.c=21;b.el.t=eb<0?0:i===eb?1:0;b.rx.t=P.rr[i];b.x.t=P.p[i][0];b.y.t=CY;b.tl.t=[-5,5,-4,6,-6,5,-4][i]*T*(eb===i?-1.6:1)
   if(age<.24&&n>1&&dir>0)b.f.o.t=0;else if(age<.95&&dir>0&&n>1){b.f.w.t=1;b.f.lx.t=age<.6?-1:1}
   else if(c.t-full<.65)b.f.ch.t=1
   else if(c.t-(b.gu||-9)<.35)b.f.ch.t=1;else if(c.t-(b.gu||-9)<1.3)b.f.happy()
   else if(dir>0&&n===MX&&MX>3&&s<1.7&&s>.3)b.f.ch.t=1
   else if(s<.8&&dir>0){b.f.lx.t=1;b.f.w.t=.7;b.f.ly.t=0}
   else if(n===1&&dir<0&&s<3.6&&s>1.4){b.f.lx.t=Math.sin(c.t*2.6);b.f.ly.t=.1}
   else if(c.t-(c.no||-9)<.9){b.f.sl.t=.5;b.f.o.t=.7}
   else if(eb===i){b.f.sl.t=.45;b.f.o.t=.75;b.f.lx.t=Math.sin((c.t-c.wt)*17)>0?1:-1}
   else if(eb>=0&&Math.abs(eb-i)===1)b.f.ch.t=1
   else if(eb>=0){b.f.lx.t=Math.sign(eb-i);b.f.ly.t=0}
   else if(T>.6)b.f.sl.t=-.5})
  if(n===MX&&MX>3&&c.t>(c.nx||0)&&c.t-last>.4){c.nx=c.t+.42;const i=++c.cnt,b=Q[Math.floor(rnd(i+2)*n)],d=rnd(i)>.5?1:-1;c.add({x:b.x.v+d*8,y:CY-64,vx:d*mix(50,140,rnd(i+4)),vy:-mix(120,230,rnd(i+6)),r:mix(.65,1.05,rnd(i+8)),l:.6})}}
 c.paint=()=>{const T=cl(ht.v),j=calm()?0:sm(.75,1,T)*Math.sin(c.t*47)*.9,v=w.v;tr(pg,240+j,CY+70,0,1+.012*T+v*-.10,1+v*.4);rc.setAttribute('y',-140);{const W=wd.v;rc.setAttribute('x',f1(-W/2));rc.setAttribute('width',f1(W));set(cp,{x:f1(240-W/2+8),width:f1(W-16)})}rc.setAttribute('fill',rgb([222,222,218],[255,197,61],T))
  for(const b of B){b.g.setAttribute('visibility',b.vis?'visible':'hidden');b.g.setAttribute('display',b.vis?'inline':'none');if(!b.vis)continue;const R=Math.max(3,b.rx.v),q=b.in?T:0,k=cl(b.s.v,-.3,.3)*(1-q*.8),v=cl(Math.abs(b.x.d)/2600,0,.14)*(1-q),bi=Q.indexOf(b),ed=e=>e<0||e>=Q.length-1||bi<0?[0,0]:[SK[e]*(e===bi-1||e===bi?1:0),SB[e]*(1+(calm()?0:.35*Math.sin(c.t*2.6+e*2)))+(Q[e].el.v-Q[e+1].el.v)*9+cl((Q[e].x.d-Q[e+1].x.d)/40,-6,6)],D=shape(R*(1-k*.4)*(1+v),mix(R,Math.min(62,59*(59/R)**.1),b.in?1:0)*(1+k*.4)*(1-v*.6),q,ed(bi-1),ed(bi));tr(b.g,b.x.v+j,b.y.v,0);b.f.g.setAttribute('transform',`rotate(${f1(b.tl.v+j*1.2)})`);b.b.setAttribute('d',D);b.sh.setAttribute('d',D);b.sh.setAttribute('opacity',f1(.15*(1-q*.6)));const z=Math.min(1,.24+.76*R/54);b.f.es=z;b.f.gap=Math.min(20,R*.4);b.f.ax=mix(2,8,sm(28,56,R));b.f.y=-5}
  tr(nt,240,346+nm.v*.12,0,1,1);bt.forEach((g,i)=>{const k=1-.07*q[i].v+(hs[i].h?.03:0);tr(g,240+(i?116:-116),372,0,k,k);g.setAttribute('opacity',(i?Q.length>=MX:Q.length<=MN)?.35:1)})}})

// ---- picky stars: the ball rolls over them and they hop back up behind it. How far it gets is how much it liked it
T('stars',{value:0,label:'Rating'},{box:[12,162,456,156]},c=>{const o=c.o,CY=240,X0=16,WD=448,HH=74,R=64,S=(WD-2*HH)/5,at=v=>X0+HH+v*S,LX=i=>X0+13+S*(i+.5),RX=i=>X0+135+S*(i+.5),g=c.g();el(g,'rect',{x:X0,y:CY-HH,width:WD,height:2*HH,rx:HH,fill:COL.gray});el(el(c.r,'clipPath',{id:'st'}),'rect',{x:X0,y:CY-HH,width:WD,height:2*HH,rx:HH});const gi=c.g(g);gi.setAttribute('clip-path','url(#st)');const fl=el(gi,'path',{fill:'#ffb81f'}),SR='M0 -12.2L3.7 -4.6L12 -3.7L5.8 2L7.6 10.3L0 6.1L-7.6 10.3L-5.8 2L-12 -3.7L-3.7 -4.6Z',mk=i=>({e:el(g,'path',{d:SR,'stroke-linejoin':'round','stroke-width':4}),z:c.sp(0,460,20),y:c.sp(0,300,13),r:c.sp(0,240,13)}),ST=[0,1,2,3,4].map(i=>({l:mk(i),r:mk(i),lit:false})),B=Ball(c,g,[at(0),CY],{es:1.08,gap:21.5}),f=B.f,x=c.sp(at(0),170,18),s=c.sp(0,420,14),q=c.sp(0,620,34);ST.forEach(p=>p.r.z.v=1);let V=0,win=-9,mv=false,pid=null
 const pick=v=>{v=cl(Math.round(v),0,5);if(v===V){s.d-=2.4*AM();return}V=v;mv=true;s.d-=2*AM();hs.forEach((h,i)=>{h.el.setAttribute('aria-checked',i===V-1);h.el.tabIndex=i===Math.max(0,V-1)?0:-1});c.say(V+' of 5');c.emit()},hs=[0,1,2,3,4].map(i=>c.hit((i+1)+(i?' stars':' star'),X0+WD*(i+.5)/5,CY,WD/5,2*HH,8,()=>pick(i+1),{attr:{role:'radio','aria-checked':false,tabindex:i?-1:0},key:e=>{const d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];if(d){e.preventDefault();const n=cl(V+d,1,5);pick(n);hs[n-1].el.focus()}}}));hs.forEach(h=>{h.el.style.touchAction='pan-y';h.el.style.outline='none'})
 const fo=el(c.over(),'rect',{x:X0-8,y:CY-HH-8,width:WD+16,height:2*HH+16,rx:HH+8,fill:'none',stroke:'#3d7bff','stroke-width':6,visibility:'hidden'});c.role('radiogroup',o.label);c.on(c.sq,'pointerdown',()=>pid=1);c.on(window,'pointerup',()=>pid=null);c.on(window,'pointercancel',()=>pid=null);c.on(c.sq,'pointermove',e=>{if(!pid||!e.buttons)return;const r=c.sq.getBoundingClientRect(),v=cl(Math.ceil(((e.clientX-r.x)/r.width*480-X0)/WD*5),1,5);if(v!==V)pick(v)});c.act=pick;c.lit=()=>ST.filter(q=>q.lit).length;c.val=()=>V;c.set=v=>pick(+v||0)
 const hop=(k,d)=>{p=ST[k];if(!p||calm())return;p.l.y.d-=d;p.l.r.d+=d*.5};let p,wv=-9
 c.step=()=>{const hv=hs.findIndex(h=>h.h||h.f);s.t=0;x.t=at(V);q.t=hs.some(h=>h.d)?1:0;if(calm()){x.v=x.t;x.d=0}
  ST.forEach((p,i)=>{const l=x.v>at(i+.75);if(l!==p.lit){p.lit=l;s.d-=1.1*AM();if(l&&!calm()){p.l.y.v=0;p.l.y.d=-520;p.l.r.v=-80;p.l.r.d=0}}p.l.z.t=l?1:0;p.r.z.t=l?0:x.v+R>RX(i)-24?.55:1;p.l.z.k=l?460:900;p.l.z.c=l?20:58;p.r.z.k=l?900:460;p.r.z.c=l?58:20;p.l.y.t=p.r.y.t=p.l.r.t=0;p.r.r.t=!calm()&&hv>=V&&i>=V&&i<=hv?18:0})
  if(mv&&Math.abs(x.v-x.t)<3){mv=false;s.d-=(V===5?5.5:2+Math.min(1,Math.abs(x.d)/500)*2)*AM();win=c.t;if(V===5&&!calm()){c.kick(110);wv=c.t;c.wi=4;c.burst(at(5),CY,9,['#ffb81f'],{ra:74,l:.7,k:'star',r:1.3,bk:1,pw:.9})}}
  if(V===5&&c.wi>=0&&c.t-wv>.05*(5-c.wi)){hop(c.wi,430);c.wi--}
  const a=c.t-win;if(mv){f.lx.t=Math.sign(x.t-x.v);f.ly.t=0;f.w.t=1}else if(V===5){if(a<.16)f.ch.t=1;else if(a<3||hv>=0)f.happy()}else if(V===4){if(a<2)f.happy()}else if(V===1){f.sl.t=.62;f.o.t=.7;f.lx.t=0;f.ly.t=.2}else if(V===2)f.o.t=.55;else if(hv>=0)f.w.t=.4}
 c.paint=()=>{const k=cl(s.v,-.25,.04),v=cl(Math.abs(x.d)/5200,0,.14),X=cl(x.v,at(0),at(5)),L=cl((X-at(0))/40);fl.setAttribute('d',`M${X0} ${CY-HH}H${f1(X)}A${HH} ${HH} 0 0 1 ${f1(X)} ${CY+HH}H${X0}Z`);fl.setAttribute('opacity',f1(L));ST.forEach((p,i)=>{for(const[a,X1,C1]of[[p.l,LX(i),'#fff'],[p.r,RX(i),'#b3b3ac']]){const z=cl(a.z.v,0,1.2)*2;set(a.e,{fill:C1,stroke:C1,visibility:z<.08?'hidden':'visible',transform:`translate(${f1(X1)} ${f1(CY+Math.min(8,a.y.v))}) rotate(${f1(a.r.v)}) scale(${z.toFixed(3)})`})}});B.put(X,CY,cl(x.d/60,-14,14),R*(1-k*.4+v),R*(1+k-v*.5)*(1-.02*q.v));fo.setAttribute('visibility',hs.some(h=>h.f)?'visible':'hidden')}})

// ---- growing sizes: three holes, and the ball becomes the size of the one it lands in
T('size',{options:['Small','Medium','Large'],value:'',label:'Size'},{box:[40,110,400,260]},c=>{const o=c.o,O=o.options.slice(0,5),n=O.length,TE='#10b3a3',BY=278,raw=O.map((_,i)=>n<2?60:mix(38,73,i/(n-1))),K=Math.min(1,(372-20*(n-1))/(2*raw.reduce((a,b)=>a+b,0))),RR=raw.map(r=>r*K);let px=240-(RR.reduce((a,b)=>a+2*b,0)+20*(n-1))/2;const X=RR.map(r=>{const v=px+r;px+=2*r+20;return v}),Y=RR.map(r=>BY-r),g=c.g()
 const HO=X.map((x,i)=>{const e=c.g(g);el(e,'circle',{r:RR[i],fill:COL.gray});const t=c.tx(e,[...O[i]][0].toUpperCase(),0,0,RR[i]*.72,{fill:'#8b8b85'});return{e,t,z:c.sp(1,380,16),k:c.sp(1,420,24)}}),td=el(g,'circle',{fill:TE}),B=Ball(c,g,[X[0],Y[0]]),f=B.f,lb=c.tx(g,'',0,0,42,{class:'out'}),lk=c.sp(1,460,20)
 let V=Math.max(0,O.indexOf(o.value)),from=V,ju=1,ar=0;const rr=c.sp(RR[V],300,17),s=c.sp(0,420,13),q=c.sp(0,620,34);lb.textContent=O[V]
 const name=()=>HS.forEach((h,i)=>{h.el.setAttribute('aria-checked',i===V);h.el.tabIndex=i===V?0:-1}),pick=i=>{if(i===V&&ju>=1){s.d-=2.4*AM();return}if(i===V)return;from=ju<1?{x:cx,y:cy}:V;V=i;ju=0;s.d+=2.6*AM();name();c.say(O[V]);c.emit()}
 let cx=X[V],cy=Y[V],spin=0;const HS=X.map((x,i)=>c.hit(O[i],x,Y[i],2*RR[i],2*RR[i],RR[i],()=>pick(i),{attr:{role:'radio'},key:e=>{const d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];if(d){e.preventDefault();const j=cl(V+d,0,n-1);pick(j);HS[j].el.focus({preventScroll:true})}}}));name();c.role('radiogroup',o.label);c.act=pick;c.val=()=>O[V];c.set=v=>{const i=O.indexOf(v);if(i>=0){V=from=i;ju=1;cx=X[i];cy=Y[i];name();lb.textContent=O[i]}}
 c.step=()=>{const A=typeof from==='object'?from:{x:X[from],y:Y[from]},D=mix(.26,.34,cl(Math.abs(X[V]-A.x)/250));s.t=0;q.t=HS[V].d?1:0;lk.t=1
  if(ju<1){ju=calm()?1:Math.min(1,ju+H/D);const e=ju;cx=mix(A.x,X[V],e);cy=mix(A.y,Y[V],e)-Math.sin(Math.PI*e)*92;spin=(X[V]>A.x?360:-360)*sm(0,.95,e);f.w.t=1;if(ju>=1){from=V;spin=0;ar=c.t;s.d-=5*AM();HO[V].z.d-=3*AM();lb.textContent=O[V];lk.v=.5;lk.d=5*AM()}}else{cx=X[V];cy=Y[V]}
  rr.t=RR[V];const a=c.t-ar,hv=HS.findIndex(h=>h.on),sz=n<2?.5:V/(n-1);HO.forEach((h,i)=>{h.z.t=i===hv&&i!==V?1.06:1;h.k.t=i===V?0:1})
  if(ju>=1){if(hv>=0&&hv!==V){f.look(X[hv],Y[hv]);f.w.t=.4}else if(ar&&a<1.5){if(sz>.9)f.happy();else if(sz<.1){f.w.t=1;f.ly.t=-.5;f.lx.t=.3}}}}
 c.paint=()=>{const k=cl(s.v,-.17,.1),R=Math.max(18,rr.v),z=HO[V].z.v,kb=k*Math.cos(spin/28.65),b=R-Math.max(8,R*.15),dy=(1-(1+Math.min(0,k)))*R*.6;HO.forEach((h,i)=>{tr(h.e,X[i],Y[i],0,h.z.v,h.z.v);const v=cl(h.k.v);h.t.setAttribute('opacity',f1(v))});set(td,{cx:f1(cx),cy:f1(cy),r:f1(R*(ju<1?1:z))});const e=b/59;f.es=e;f.gap=20*e;f.y=-5*e;f.ax=8*e;f.ay=7*e;B.put(cx,cy+dy,spin,Math.min(R-3,b*(1-kb*.5)),Math.min(R-3,b*(1+kb)),1-.04*q.v);lb.setAttribute('transform',`translate(240 336) scale(${cl(lk.v,0,1.2).toFixed(3)})`)}})

// ---- sleepy lap timer: time pushes the ball around the ring while it sleeps, until the orange reaches it again
T('timer',{seconds:10,done:'Time!',label:'Timer'},{v:'seconds',m:['start','pause','reset'],set:0,box:[84,84,312,312]},c=>{const o=c.o,OR='#ff7a1a',C=240,Q=106,TW=106,R=46,HA=28,N=Math.max(1,o.seconds),g=c.g();el(g,'circle',{cx:C,cy:C,r:Q,fill:'none',stroke:COL.gray,'stroke-width':TW});el(g,'circle',{cx:C,cy:C,r:54,fill:'#fff'});const b2=el(g,'path',{fill:'none',stroke:'#ffb27a','stroke-width':TW}),b1=el(g,'path',{fill:'none',stroke:OR,'stroke-width':TW}),fmt=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0'),dg=c.tx(g,'',0,0,36),W=Word(c,g,o.done,33,92,C,C),B=Ball(c,g,[C,C-Q],{es:.8,gap:16.5,y:-4,ax:6,ay:5}),f=B.f
 const E=c.sp(0,150,24),ph=c.sp(0,120,13),s=c.sp(0,420,14),r=c.sp(0,170,9),q=c.sp(0,620,34),tk=c.sp(0,420,16),pt=(a,rr=Q)=>[C+rr*Math.sin(a/57.2958),C-rr*Math.cos(a/57.2958)],arc=e=>{if(e>=359)return`M${C} ${C-Q}A${Q} ${Q} 0 1 1 ${C} ${C+Q}A${Q} ${Q} 0 1 1 ${C} ${C-Q}Z`;e=cl(e,0,359);if(e<.3)return'M0 0';const a=pt(-HA),b=pt(-HA+e);return`M${f1(a[0])} ${f1(a[1])}A${Q} ${Q} 0 ${e>180?1:0} 1 ${f1(b[0])} ${f1(b[1])}`}
 let u=0,sec=N,half=HA
 const name=t=>h.el.setAttribute('aria-label',o.label+', '+t),start=()=>{if(c.m==='ring')reset();if(c.m==='run')return;c.go('run');c.busy=true;s.d-=2*AM();name('running');c.emit('start',{left:sec})},pause=()=>{if(c.m!=='run')return;c.go('pause');c.busy=false;s.d-=1.5*AM();name('paused, '+sec+' seconds left');c.emit('pause',{left:sec})},reset=()=>{if(ph.v>180)ph.v-=360;u=0;sec=N;half=HA;c.busy=false;c.go('idle');name(N+' seconds')}
 const h=c.hit('',C,C,318,318,159,()=>c.m==='run'?pause():c.m==='ring'?reset():start());name(N+' seconds');Object.assign(c.api,{start,pause,reset});c.act=()=>h.el.click()
 c.step=()=>{const m=c.m,t=c.s,p=cl(u/N),go=m==='run'||m==='pause';q.t=h.d?1:0;s.t=r.t=tk.t=0
  if(m==='run'){u+=H;const n=Math.max(0,Math.ceil(N-u-1e-6));if(n!==sec){sec=n;tk.d+=2.4*AM();if(sec&&sec<=3){c.kick(sec%2?120:-120);s.d+=1.2*AM()}}if(u>=N){c.go('ring');s.d+=3*AM();ph.d=0;name('done');c.say(o.done);c.emit('done',{})}}
  E.t=m==='ring'?304:m==='idle'?0:p*304;E.k=m==='idle'?60:150;E.c=m==='idle'?15:24
  if(go){ph.v=cl(E.v,0,304);ph.d=0;ph.t=ph.v}else{ph.t=m==='ring'?304:0}
  const _=0
  if(m==='ring'){if(t<.22)f.w.t=1;else if(t<1.9)f.ch.t=1;if(!calm()&&t>.2&&t<1.9){r.v=Math.sin(t*46)*15*(1-t/1.9);r.d=0;const b=Math.floor(t/.22);if(b!==c.rb){c.rb=b;c.kick(b%2?110:-110)}}if(t>2)c.busy=false}
  else if(m==='run'){if(N-u>Math.min(3,N*.3)){f.o.t=0;f.lx.t=f.ly.t=0;if(!calm()&&t>.5&&c.t>(c.nz||0)){c.nz=c.t+1.3;const a=pt(ph.v+14,Q+64);c.add({k:'zed',x:a[0],y:a[1],vx:(a[0]-C)*.16,vy:-46,g:0,r:.8,l:1.1})}}else{f.w.t=1;f.lx.t=-.8;f.ly.t=0}}
  else if(m==='pause'){f.o.t=.5;f.lx.t=0}
  W.show(m==='ring',t-.15)}
 c.paint=()=>{const e=E.v,go=c.m==='run'||c.m==='pause',k=cl(s.v,-.25,.06),z=half/HA,A=pt(ph.v),br=c.m==='run'&&!calm()?Math.sin(c.t*3.2)*.02:0,es=.8*mix(.4,1,z);b2.setAttribute('d',arc(e));b1.setAttribute('d',arc(e>=359?e:Math.max(0,e-3.2)));f.es=es;f.gap=16.5*mix(.42,1,z);f.ax=5*z
  B.put(A[0],A[1],r.v+ph.v+(c.m==='idle'?0:360*cl(ph.v/285)),R*mix(.3,1,z)*(1-k*.45),Math.min(50,mix(50,R,z)*(1+k+br)),1-.03*q.v)
  const T=fmt(sec),zz=1+cl(tk.v,-.1,.14);if(dg.textContent!==T)dg.textContent=T;dg.setAttribute('visibility',c.m==='ring'?'hidden':'visible');dg.setAttribute('transform',`translate(${C} ${C}) scale(${(zz*Math.min(1,96/Math.max(1,meas(T,36)))).toFixed(3)})`);W.draw()}})

// ---- balloon hold: it swells while you hold until it fills the button; let go too soon and it flies off
T('hold',{label:'Hold to pay',done:'Paid',time:1.1},{m:['reset'],set:0,box:[92,92,296,296]},c=>{const o=c.o,PK=[255,79,139],GY=[222,222,218],PL=[255,190,212],C=240,D=146,HY=200,TY=314,R=57,g=c.g(),bk=el(g,'circle',{cx:0,cy:0,r:D});el(el(c.r,'clipPath',{id:'hc'}),'circle',{cx:C,cy:C,r:D});const gi=c.g(g);gi.setAttribute('clip-path','url(#hc)');const lt=c.g(gi),F=fit(o.label,34,196),TWD=meas(o.label,F),W=Word(c,lt,o.label,34,196,0,0),Q=Word(c,gi,o.done,46,190,C,TY,'#fff'),B=Ball(c,gi,[C,HY]),f=B.f
 const pv=c.sp(0,420,30),s=c.sp(0,420,14),r=c.sp(0,190,14),co=c.sp(0,90,19),x=c.sp(C,260,20),y=c.sp(HY,260,20),bz=c.sp(0,420,14);let p=0,auto=false,ku=-9,p0=0
 const h=c.hit(o.label,C,C,2*D,2*D,D,e=>{if(e.detail===0&&!h.d&&c.t-ku>.25&&c.m==='idle')auto=true});c.on(h.el,'keyup',()=>ku=c.t);c.on(h.el,'contextmenu',e=>e.preventDefault());c.act=v=>{auto=!!v};c.api.reset=()=>{p=0;c.busy=false;c.go('idle')}
 c.step=()=>{const m=c.m,t=c.s,on=h.d||auto;s.t=r.t=bz.t=0;x.t=C;y.t=HY;pv.t=p;pv.k=420;pv.c=30;co.t=m==='hold'?.35+.65*p:m==='done'?1:0;co.k=m==='done'?300:90;co.c=m==='done'?30:19
  if(m==='idle'){p=0;x.k=y.k=260;x.c=y.c=20;if(on&&!c.lock){c.go('hold');c.fd=false;c.busy=true;s.d-=2.4*AM();c.emit('start',{})}else if(!on)c.lock=false;if(h.on)f.w.t=.35}
  else if(m==='hold'){if(!on){p0=p;p=0;if(p0<.12||calm()){c.go('idle');c.busy=false}else{c.go('fly');s.d-=2*AM()}c.emit('cancel',{});return}
   p=Math.min(1,p+H/o.time);y.t=mix(HY,C,p);if(p<.6){f.w.t=cl(p*2.2);f.lx.t=f.ly.t=0}else f.ch.t=1;if(!calm())r.t=Math.sin(c.t*52)*2.6*sm(.45,1,p);if(p>=1){auto=false;c.lock=true;c.go('done');p=0;pv.d=-9;s.d-=3*AM();bz.d+=3.4*AM();c.burst(C,C,14,['#ff4f8b','#ffa6c6'],{ra:140,l:.6,bk:1,pw:.7});c.say(o.done);c.emit('confirm',{})}}
  else if(m==='fly'){const L=.32+p0*.5,u=t/L;pv.k=700;pv.c=48;if(u<1){x.k=y.k=900;x.c=y.c=60;const a=u*(p0>.5?4:2)*Math.PI,q=(1-u)*78*sm(0,.16,u);x.t=C+Math.sin(a)*q;y.t=mix(C,HY,u)-Math.cos(a)*q;r.v=(p0>.5?1080:720)*(1-(1-u)**2);r.d=0;f.w.t=1}else{if(!c.ld){c.ld=true;r.v=0;r.d=130;s.d-=2.4;x.k=y.k=260;x.c=y.c=20}f.dz.t=t-L>.65?0:1;if(t-L>.85){c.ld=false;c.busy=false;c.lock=on;c.go('idle')}}}
  else if(m==='done'){c.fd=true;pv.k=260;pv.c=20;if(t<.12)f.w.t=1;else if(t<1.4)f.happy();if(t>1.6){c.busy=false;c.go('idle')}}
  W.show(m==='idle'||m==='fly'&&t>.4+p0*.4,m==='fly'?t-.4-p0*.4:c.fd?t-.1:9);Q.show(m==='done',t-.16)}
 c.paint=()=>{const P=cl(pv.v,-.12,1),k=cl(s.v,-.25,.05),b=mix(R,D-8,Math.max(0,P))+Math.min(0,P)*70,e=b/59,sz=mix(1,e,.55),Y=y.v,av=1,ty=TY,cw=2*Math.sqrt(Math.max(0,D*D-(ty+8-C)**2))-26,z=1+cl(bz.v,-.05,.08);f.es=sz;f.gap=20*sz;f.y=-5*sz;f.ax=8*sz;tr(bk,C,C,0,z,z);bk.setAttribute('fill',co.v<.35?rgb(GY,PL,cl(co.v/.35)):rgb(PL,PK,cl((co.v-.35)/.65)));W.draw();lt.setAttribute('transform',`translate(${C} ${f1(ty)}) scale(${cl(cw/TWD).toFixed(3)} ${Math.max(.001,av).toFixed(3)})`);lt.setAttribute('visibility',av<.06?'hidden':'visible');lt.style.display=av<.06?'none':'';Q.draw();B.put(x.v,Y,r.v,b*(1-k*.45),b*(1+k))}})

// ---- real copy: a second ball comes out of the first, and it leaves Copied written between the two
T('copy',{text:'',label:'Copy link',done:'Copied'},{m:['copy'],v:'text',box:[32,166,416,148]},c=>{const o=c.o,CY=240,R=59,XR=376,XL=104,g=c.g();el(g,'rect',{x:32,y:168,width:416,height:144,rx:50,fill:COL.gray});el(el(c.r,'clipPath',{id:'cp'}),'rect',{x:32,y:168,width:416,height:144,rx:50});const gi=c.g(g);gi.setAttribute('clip-path','url(#cp)');const fl=el(gi,'circle',{cx:XR,cy:CY,fill:'#1ea7f2'}),A=Word(c,g,o.label,46,232,182,CY),D=Word(c,g,o.done,42,140,240,CY,'#fff'),B2=Ball(c,g,[XR,CY]),B1=Ball(c,g,[XR,CY]),x=c.sp(XR,150,19),k=c.sp(0,120,21),s=c.sp(0,420,14),s2=c.sp(0,420,14),q=c.sp(0,620,34);let t0=-9,ok=true,hit=true
 const val=()=>o.text||location.href,go=async()=>{const t=c.t;if(t-t0<.2)return;t0=t;hit=false;s.d-=4*AM();ok=true;const v=val();c.say(o.done);try{await navigator.clipboard.writeText(v)}catch{const a=document.createElement('textarea');a.value=v;a.style.cssText='position:fixed;opacity:0';document.body.append(a);a.select();ok=document.execCommand('copy');a.remove();h.el.focus({preventScroll:true})}if(!ok){c.say('Copy failed');c.kick(-200)}c.emit('copy',{value:v,ok})},h=c.hit(o.label,240,CY,416,144,50,()=>go());c.act=c.api.copy=go;c.val=()=>o.text
 c.step=()=>{const t=c.t-t0,on=t<1.9&&ok;x.t=on&&(t>.07||calm())?XL:XR;if(calm()){x.v=x.t;x.d=0}k.t=on?1:0;s.t=s2.t=0;q.t=h.d?1:0;if(on&&!hit&&x.v<XL+5){hit=true;s2.d-=4*AM()}A.L.forEach(l=>{const v=l.x<x.v-R+4;l.k.t=v?1:0;l.k.k=v?520:1100;l.k.c=v?22:64});D.show(on&&t>.32,t-.32)
  for(const[f,d]of[[B1.f,-1],[B2.f,1]]){if(!ok&&t<1.4){f.sl.t=-.6;f.o.t=.7}else if(on){if(t<.42){f.w.t=1;f.lx.t=d}else if(t<1.7)f.happy()}else if(h.on)f.w.t=.4}}
 c.paint=()=>{const a=cl(s.v,-.25,.06),b=cl(s2.v,-.25,.06),v=cl(Math.abs(x.d)/5200,0,.15),X=cl(x.v,XL-3,XR),n=(XR-X)/(XR-XL),z=1-.03*q.v;fl.setAttribute('r',f1(Math.max(0,k.v)*380));B2.g.setAttribute('visibility',n<.01?'hidden':'visible');B2.f.g.setAttribute('display',n<.01?'none':'inline');B2.put(X,CY,-360*cl(n),R*(1-b*.45+v),R*(1+b-v*.5));B1.put(XR,CY,0,R*(1-a*.45),R*(1+a),z);A.draw();D.draw()}})

// ---- code: the ball rolls on with each digit. If it is wrong, it rolls back and wipes them
T('code',{label:'Verification code',code:''},{m:['accept','reject','clear'],v:'value',box:[48,164,384,152]},c=>{const o=c.o,N=4,CY=240,g=c.g(),K=Track(c,g,N,'cd'),fl=el(K.gi,'circle',{cy:CY}),DT=[0,1,2,3].map(i=>({dot:el(g,'circle',{cx:K.right(i),cy:CY,fill:'#b9b9b2'}),tx:c.tx(g,'',0,0,58),k:c.sp(0,480,23)})),B=Ball(c,g,[K.at(0),CY]),f=B.f,x=c.sp(K.at(0),300,24),s=c.sp(0,420,14),fg=c.sp(0,95,19);let V='',st='',t0=-9,wait=false,back=false,col='#1fb562'
 const I=c.input({type:'text',inputmode:'numeric',pattern:'[0-9]*',autocomplete:'one-time-code','aria-label':o.label,maxlength:12},240,CY,K.WD,140);I.style.cssText+=';color:transparent;caret-color:transparent;font-size:30px;letter-spacing:0;cursor:pointer';ring(c,I,K.X0-8,162,K.WD+16,156);let foc=false;c.on(I,'focus',()=>foc=true);c.on(I,'blur',()=>foc=false)
 const clear=()=>{back=V.length>0&&st==='no';I.value=V='';st='';wait=false;t0=c.t;c.host._sync()},end=(k,t)=>{if(V.length<N)return;st=k;wait=false;t0=c.t;col=k==='ok'?'#1fb562':'#ff4a42';c.say(t);if(k==='ok')s.d-=5*AM();else{c.kick(-300);s.d-=6*AM()}c.emit(k==='ok'?'accept':'reject',{value:V})},accept=()=>end('ok','Accepted'),reject=()=>end('no','Wrong code'),put=v=>{V=v;[...V].forEach((d,i)=>DT[i].tx.textContent=d)},upd=()=>{const old=V,raw=I.value.replace(/\D/g,''),n=raw.length-old.length;let i=0;while(i<old.length&&raw[i]===old[i])i++;if(st){V='';st=''}const v=(n>0&&(old.length===N||n>=N)?raw.slice(i,i+n):raw).slice(0,N);if(I.value!==v)I.value=v;if(v===V)return;back=false;put(v);s.d-=1.8*AM();t0=c.t;c.emit('input');if(V.length===N){wait=true;c.emit('complete')}else wait=false}
 c.on(I,'input',upd);c.on(I,'pointerdown',()=>{if(st)clear()});c.on(I,'keydown',e=>{if(st&&e.key==='Backspace'){clear();e.preventDefault()}});c.on(I,'select',()=>I.setSelectionRange(9,9));Object.assign(c.api,{accept,reject,clear});c.act=v=>{I.value=v;upd()};c.val=()=>V;c.set=v=>{put(String(v).replace(/\D/g,'').slice(0,N));I.value=V}
 c.step=()=>{const n=V.length,t=c.t-t0;x.t=K.at(n);x.k=back?120:300;x.c=back?17:24;if(calm()){x.v=x.t;x.d=0}if(back&&Math.abs(x.v-x.t)<4){back=false;s.d-=3*AM()}s.t=0;fg.t=st?1:0;DT.forEach((d,i)=>{d.k.t=K.past(x.v,i)?1:0});if(wait&&o.code&&t>.3)V===o.code?accept():reject()
  if(st==='no'){if(t<.4)f.ch.t=1;else{f.sl.t=-.6;f.o.t=.75}if(t>.62)clear()}else if(back){f.dz.t=1}else if(st==='ok'){if(t<.14)f.ch.t=1;else if(t<2.6)f.happy()}else if(wait){f.lx.t=-1;f.w.t=.8}else if(Math.abs(x.d)>60){f.lx.t=Math.sign(x.d);f.ly.t=0;f.w.t=.8}else if(t<.7&&n){f.lx.t=-1;f.ly.t=0}else if(foc)f.w.t=.3}
 c.paint=()=>{const k=cl(s.v,-.3,.04),v=cl(Math.abs(x.d)/5200,0,.16),X=cl(x.v,K.at(0),K.at(N)),m=cl(fg.v);set(fl,{cx:f1(X),r:f1(Math.max(0,fg.v)*410),fill:col});DT.forEach((d,i)=>{const u=cl(d.k.v,-.1,1.12),a=Math.max(0,1-2*u),b=Math.max(0,2*u-1);const on=foc&&!st&&i===V.length;d.dot.setAttribute('fill',on?INK:'#b9b9b2');d.dot.setAttribute('r',f1(a*(on&&!calm()?10+2*Math.sin(c.t*5):on?11:9)));d.tx.setAttribute('visibility',b<.05?'hidden':'visible');d.tx.setAttribute('fill',rgb([23,23,26],[255,255,255],m));d.tx.setAttribute('transform',`translate(${f1(K.left(i))} ${CY}) scale(${b.toFixed(3)})`)});B.put(X,CY,cl(x.d/(back?12:60),back?-60:-14,14),59*(1-k*.45+v),59*(1+k-v*.5))}})

// ---- hamster wheel: it runs while you wait, and now and then it trips and goes all the way round
T('loader',{finished:false,label:'Loading',done:'Done'},{v:'finished',m:['finish','start'],box:[74,34,332,412]},c=>{const o=c.o,C=240,CY=200,Q=152,R=64,RO=Q-10-R,D=57.2958,g=c.g(),dk=el(g,'circle',{r:Q,fill:'#ff4f8b'}),gd=el(g,'circle',{fill:'#1fb562',r:0}),mg=c.g(g),MK=Array.from({length:14},(_,i)=>el(mg,'path',{d:'M0 -139V-121',stroke:'#fff','stroke-width':9,'stroke-linecap':'round',opacity:.42,transform:`rotate(${f1(i*360/14)})`})),B=Ball(c,g,[C,CY+RO]),f=B.f,A=Word(c,g,o.label,44,300,C,408),E=Word(c,g,o.done,44,300,C,408)
 let an=0,ph=0,st=0,t0=-9,tl=-9,nx=3.2,mode='run',a0=0;const w=c.sp(300,60,13),s=c.sp(0,420,14),z=c.sp(1,420,14),k=c.sp(0,120,21),q=c.sp(0,620,34),b=c.sp(0,120,11),y=c.sp(0,150,14),lab=F=>F?o.done:o.label,h=c.hit(o.label,C,232,310,400,120,()=>go()),go=flip(c,h,{name:lab,go:F=>{t0=tl=c.t;c.say(lab(F));c.host.setAttribute('aria-busy',!F);if(F){mode='over';a0=b.v;s.d-=3*AM()}else{mode='run';nx=c.t+2.6;s.d-=2.6*AM()}},snap:F=>{k.v=k.t=F?1:0;w.v=F?0:300;mode=F?'rest':'run';y.v=y.t=F?1:0;b.v=0}});h.el.removeAttribute('aria-pressed');c.act=go;c.api.finish=()=>{if(!c.val())go(true)};c.api.start=()=>{if(c.val())go(false)};h.el.setAttribute('aria-label',lab(false));halo(c,h,g,`M0 -${Q}A${Q} ${Q} 0 1 1 0 ${Q}A${Q} ${Q} 0 1 1 0 -${Q}Z`)
 c.step=()=>{const F=c.val(),t=c.t-t0;s.t=0;z.t=1;q.t=h.d?1:0;k.t=F?1:0;A.show(!F&&c.t-tl>.1);E.show(F&&c.t-tl>.3,c.t-tl-.3);w.t=F?0:calm()?70:h.on?420:300;w.k=F?160:60;w.c=F?26:13;an+=w.v*H;y.t=mode==='rest'?1:0
  if(mode==='run'){ph+=H*w.v/300*4.6;b.t=calm()?0:Math.sin(c.t*1.9)*13;if(Math.floor(ph)!==st){st=Math.floor(ph);s.d-=2.3*AM()}f.lx.t=1;f.ly.t=.1;f.w.t=nx-c.t<.5?1:.3;if(c.t>nx&&!calm()){mode='trip';t0=c.t;a0=b.v}}
  else if(mode==='trip'){const u=cl(t/.95),e=u*u*(3-2*u);b.v=mix(a0,360,e);b.d=0;b.t=b.v;f.dz.t=1;if(u>=1){b.v=0;b.t=0;mode='woke';t0=c.t;s.d-=4*AM()}}
  else if(mode==='woke'){ph+=H*4.6;b.t=0;if(t<.7)f.dz.t=1;else f.w.t=.6;if(t>.95){mode='run';nx=c.t+mix(3.4,5.6,rnd(++c.cnt))}}
  else if(mode==='over'){const u=calm()?1:cl(t/.62),e=1-(1-u)**2.2;b.v=mix(a0>180?a0-360:a0,-360,e);b.d=0;b.t=b.v;f.w.t=1;if(u>=1){b.v=b.t=0;mode='rest';t0=c.t-.62;s.d-=5*AM();z.d+=1.2*AM();c.burst(C,CY,9,['#1fb562','#8fe0b0'],{ra:150,bk:1,pw:.6})}}
  else if(t<3||h.on)f.happy()}
 c.paint=()=>{const v=z.v-.025*q.v,kk=cl(s.v,-.25,.06),r=b.v/D,ro=mix(RO,0,cl(y.v,0,1.05)),hop=mode==='run'||mode==='woke'?Math.abs(Math.sin(ph*Math.PI))*9*AM():0,rr=R*mix(1,1.3,cl(y.v,0,1.1)),n=rr/59;tr(g,C,CY,0,v,v);gd.setAttribute('r',f1(cl(k.v)*Q));mg.setAttribute('transform',`rotate(${f1(an%360)})`);for(const m of MK)m.setAttribute('opacity',f1(.42*(1-cl(k.v))));f.es=n;f.gap=20*n;f.y=-5*n;const X=-Math.sin(r)*(ro-hop),Y=Math.cos(r)*(ro-hop);B.put(X,Y,b.v+(mode==='run'?9:0),rr*(1-kk*.45),rr*(1+kk));f.at=[C+X,CY+Y]}
 const od=A.draw,oe=E.draw;for(const l of[...A.L,...E.L]){l.e.setAttribute('class','out');c.r.append(l.e)};const pt=c.paint;c.paint=()=>{pt();od();oe()}})

// ---- the elements: one shared clock, attributes in, events out
const LIVE=new Set,kebab=k=>k.replace(/[A-Z]/g,c=>'-'+c.toLowerCase()),parse=(s,d)=>typeof d==='boolean'?s!==null&&s!=='false':s===null?d:typeof d==='number'?(s.trim()===''||isNaN(+s)?d:+s):Array.isArray(d)?s.split(',').map(x=>x.trim()).filter(Boolean):s
const plain=(v,d)=>Array.isArray(d)?(Array.isArray(v)?v:String(v??'').split(',').map(x=>x.trim()).filter(Boolean)):typeof d==='boolean'?!!v&&v!=='false':typeof d==='number'?(isNaN(+v)?d:+v):String(v??'')
let mouse=null,fine=false,acc=0,last=0,raf=0
const away=()=>{mouse=null;for(const h of LIVE)h.c.away()}
addEventListener('pointermove',e=>{mouse=[e.clientX,e.clientY];fine=e.pointerType==='mouse'},{passive:true});document.documentElement.addEventListener('pointerleave',away);addEventListener('pointerup',e=>{if(e.pointerType==='touch')away()})
const tick=n=>{raf=LIVE.size?requestAnimationFrame(tick):0;acc+=Math.min(.05,Math.max(0,n-last)/1000);last=n;const k=Math.floor(acc/H);acc-=k*H;const A=[...LIVE].filter(h=>h.seen||h.c.busy);if(mouse)for(const h of A)if(h.seen){h.c.fine=fine;if(!h.c.off&&h.clientWidth)h.c.look(...mouse)}if(G.still)return;for(const h of A){for(let i=0;i<k;i++)h.c.adv();if(h.seen)h.c.draw()}}
const IO=new IntersectionObserver(E=>E.forEach(e=>e.target.seen=e.isIntersecting),{rootMargin:'60px'}),RO=new ResizeObserver(E=>E.forEach(e=>e.target._fit()))
const make=d=>{const V=d.v,KEYS=Object.fromEntries(Object.keys(d.o).map(k=>[kebab(k),k]))
 class Moody extends HTMLElement{
  static formAssociated=true
  static observedAttributes=[...Object.keys(KEYS),'tile','disabled']
  constructor(){super();this.attachShadow({mode:'open',delegatesFocus:true}).innerHTML=`<style>${CSS_TEXT}:host(:not([tile])){width:${Math.round((typeof d.box==='function'?d.box(d.o):d.box)[2]*.7)}px}</style><div id=fit></div>`;this._in=this.attachInternals?.();this.seen=true}
  connectedCallback(){for(const k of new Set(['value',V,'disabled','tile']))if(Object.hasOwn(this,k)){const v=this[k];delete this[k];this[k]=v}this._build();LIVE.add(this);IO.observe(this);RO.observe(this);if(!raf){last=performance.now();raf=requestAnimationFrame(tick)}}
  disconnectedCallback(){this._keep=this.c.val?.();this.c.ac.abort();LIVE.delete(this);IO.unobserve(this);RO.unobserve(this)}
  attributeChangedCallback(k,a,b){if(!this.c||a===b||!this.isConnected)return;if(k==='disabled')return this._off();if(KEYS[k]===V&&this.c.set)return void(this.value=parse(b,d.o[V]));this._keep=this.c.val?.();if(!this._q){this._q=true;queueMicrotask(()=>{this._q=false;if(this.isConnected){this.c.ac.abort();this._build()}})}}
  _build(){const o={};for(const k in KEYS)o[KEYS[k]]=parse(this.getAttribute(k),d.o[KEYS[k]]);const box=this.shadowRoot.getElementById('fit'),D=d.o[V];if(this._first===undefined)this._first=o[V];if(this._keep!==undefined&&d.set!==0)o[V]=this._keep
   const c=this.c=new(d.raw?Base:Tile)(this,box,o,d.id);c.mute=true;c.bare=!this.hasAttribute('tile');box.className=(this._bare=c.bare)?'bare':'';d.fn(c)
   if(c.set&&o[V]!==undefined&&JSON.stringify(c.val())!==JSON.stringify(plain(o[V],D))){c.set(plain(o[V],D));for(let i=0;i<900;i++)c.adv();if(c.fx)c.fx=[]}
   c.mute=false;this._off();this._fit();c.draw();this._sync()}
  _off(){const c=this.c,v=this.hasAttribute('disabled');c.off=v;c.sq.inert=v;if(v)c.away()}
  _fit(){const b=this._bare?(typeof d.box==="function"?d.box(this.c.o):d.box):[0,0,480,480],w=this.clientWidth;if(this._bare){this.style.aspectRatio=b[2]+'/'+b[3]}else if(this.style.aspectRatio)this.style.aspectRatio='';if(!w)return;const s=this.c.sq.style;s.zoom=w/b[2];s.left=-b[0]+'px';s.top=-b[1]+'px'}
  _sync(){const v=this.value;this._in?.setFormValue?.(v===undefined||v===null||v===false?null:v===true?'on':String(v))}
  formResetCallback(){if(this._first!==undefined)this.value=this._first}
  get value(){return this.c?.val?.()}
  set value(v){const c=this.c;if(!c){this._keep=plain(v,d.o[V]);return}if(!c.set)return;c.mute=true;try{c.set(plain(v,d.o[V]))}finally{c.mute=false}this._sync()}
  get form(){return this._in?.form??null}get name(){return this.getAttribute('name')||''}set name(v){this.setAttribute('name',v)}
 }
 if(V!=='value'&&V)Object.defineProperty(Moody.prototype,V,{get(){return this.value},set(v){this.value=v},configurable:true})
 for(const k of['disabled','tile'])Object.defineProperty(Moody.prototype,k,{get(){return this.hasAttribute(k)},set(v){this.toggleAttribute(k,!!v)},configurable:true})
 for(const m of d.m)Moody.prototype[m]=function(...a){return this.c?.api[m]?.(...a)}
 return Moody}
for(const k in DEF)if(!customElements.get('moody-'+k))customElements.define('moody-'+k,make(DEF[k]))
G.components={...G.components,...Object.fromEntries(Object.values(DEF).map(d=>[d.id,{defaults:d.o,value:d.v,methods:d.m}]))}

})()