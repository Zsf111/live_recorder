import signal
import tempfile
import unittest
from datetime import datetime
from pathlib import Path
from unittest.mock import Mock, patch

import monitor


class LifecycleTests(unittest.TestCase):
    def test_stop_escalation_is_scoped_and_bounded(self):
        info = {'process': Mock(pid=123), 'log_id': 4}
        with patch('monitor.os.killpg') as send, patch('monitor.time.monotonic', side_effect=[0, 1, 15, 20]):
            for _ in range(4):
                monitor.stop_group(info)
        self.assertEqual([call.args for call in send.call_args_list],
                         [(123, signal.SIGINT), (123, signal.SIGTERM), (123, signal.SIGKILL)])

    def test_pause_during_live_probe_prevents_launch(self):
        with patch('monitor.transaction') as tx, patch('monitor.subprocess.Popen') as spawn:
            tx.return_value.__enter__.return_value.fetchone.return_value = ('name', 'bilibili', False)
            monitor.start_recording('1', 'name', 'bilibili')
            spawn.assert_not_called()

    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.source = self.root / 'test.mp4.part'
        self.source.write_bytes(b'original')
        self.target = self.root / 'completed' / 'test.mp4'
        self.target.parent.mkdir()
        self.row = (5, 'room', datetime.now(), datetime.now(), str(self.root / 'test.mp4'))
        directory = patch.object(monitor, 'DOWNLOAD_DIR', folder.name)
        directory.start()
        self.addCleanup(directory.stop)

    def test_no_overwrite(self):
        self.target.write_bytes(b'unrelated')
        with patch('monitor.transaction') as tx:
            monitor.finalize(self.row)
            calls = tx.return_value.__enter__.return_value.execute.call_args_list
            self.assertEqual(calls[1].args[1][0], 'FAILED')
        self.assertEqual(self.target.read_bytes(), b'unrelated')
        self.assertTrue(self.source.exists())

    def test_database_retry_after_publication(self):
        def remux(cmd, **kwargs):
            Path(cmd[-1]).write_bytes(b'mp4')
            return Mock(returncode=0)

        with patch('monitor.subprocess.run', side_effect=remux) as ffmpeg:
            with patch('monitor.transaction', side_effect=RuntimeError('offline')):
                with self.assertRaises(RuntimeError):
                    monitor.finalize(self.row)
            self.assertTrue(self.source.exists())
            with patch('monitor.transaction'):
                monitor.finalize(self.row)
            ffmpeg.assert_called_once()
        self.assertFalse(self.source.exists())
        self.assertEqual(self.target.read_bytes(), b'mp4')
