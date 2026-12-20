(function (global) {
  'use strict';

  var PYODIDE_VERSION = '0.27.3';
  var PYODIDE_INDEX_URL = 'https://cdn.jsdelivr.net/pyodide/v' + PYODIDE_VERSION + '/full/';
  var PYODIDE_SCRIPT_URL = PYODIDE_INDEX_URL + 'pyodide.js';
  var SCRIPT_LOAD_TIMEOUT_MS = 45000;
  var DEFAULT_TIMEOUT_MS = 8000;
  var DRAFT_DEBOUNCE_MS = 250;
  var HINT_DEBOUNCE_MS = 450;

  var pyodideInstance = null;
  var loadPromise = null;
  var statusListeners = [];
  var runCounter = 0;
  var runChain = Promise.resolve();

  function nowMs() {
    if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
      return performance.now();
    }
    return Date.now();
  }

  function emitStatus(msg) {
    for (var i = 0; i < statusListeners.length; i++) {
      try {
        statusListeners[i](msg);
      } catch (_err) {
        // Ignore listener errors so loader keeps progressing.
      }
    }
  }

  function removeLoaderScript() {
    if (typeof document === 'undefined') {
      return;
    }
    var existing = document.querySelectorAll('script[data-pyodide-loader="true"]');
    for (var i = 0; i < existing.length; i++) {
      if (existing[i].parentNode) {
        existing[i].parentNode.removeChild(existing[i]);
      }
    }
  }

  function injectPyodideScript() {
    return new Promise(function (resolve, reject) {
      if (typeof global.loadPyodide === 'function') {
        resolve();
        return;
      }
      if (typeof document === 'undefined') {
        reject(new Error('Lingkungan browser tidak tersedia untuk memuat Pyodide.'));
        return;
      }

      removeLoaderScript();

      var script = document.createElement('script');
      script.src = PYODIDE_SCRIPT_URL;
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.setAttribute('data-pyodide-loader', 'true');

      var settled = false;
      var timer = setTimeout(function () {
        if (settled) {
          return;
        }
        settled = true;
        removeLoaderScript();
        reject(new Error(
          'Waktu habis saat mengunduh mesin Python 3 (Pyodide) dari CDN. ' +
          'Periksa koneksi internet Anda lalu coba klik Jalankan kembali.'
        ));
      }, SCRIPT_LOAD_TIMEOUT_MS);

      script.onload = function () {
        if (settled) {
          return;
        }
        settled = true;
        clearTimeout(timer);
        if (typeof global.loadPyodide !== 'function') {
          removeLoaderScript();
          reject(new Error(
            'Skrip Pyodide termuat tetapi fungsi loadPyodide tidak ditemukan. ' +
            'Coba muat ulang halaman atau periksa pemblokir skrip/jaringan.'
          ));
          return;
        }
        resolve();
      };

      script.onerror = function () {
        if (settled) {
          return;
        }
        settled = true;
        clearTimeout(timer);
        removeLoaderScript();
        reject(new Error(
          'Gagal mengunduh mesin Python 3 dari CDN (' + PYODIDE_SCRIPT_URL + '). ' +
          'Periksa koneksi internet, firewall, atau ekstensi pemblokir, ' +
          'atau gunakan pemeriksaan sintaks offline.'
        ));
      };

      (document.head || document.body || document.documentElement).appendChild(script);
    });
  }

  function isReady() {
    return pyodideInstance !== null;
  }

  function isLoading() {
    return loadPromise !== null && pyodideInstance === null;
  }

  function load(onStatus) {
    if (typeof onStatus === 'function') {
      if (pyodideInstance) {
        try {
          onStatus('Mesin Python siap.');
        } catch (_err) {
          // Ignore callback error.
        }
        return Promise.resolve(pyodideInstance);
      }
      statusListeners.push(onStatus);
    } else if (pyodideInstance) {
      return Promise.resolve(pyodideInstance);
    }

    if (loadPromise) {
      return loadPromise;
    }

    loadPromise = Promise.resolve().then(function () {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        var offlineErr = new Error(
          'Perangkat sedang offline. Mesin Python 3 (Pyodide v' + PYODIDE_VERSION + ') ' +
          'membutuhkan koneksi internet saat pertama kali dimuat dalam sesi ini. ' +
          'Gunakan fitur cek sintaks offline terlebih dahulu, lalu coba lagi saat online.'
        );
        offlineErr.offlineOnly = true;
        throw offlineErr;
      }

      emitStatus('Mengunduh mesin Python 3 (sekali per sesi)...');
      return injectPyodideScript();
    }).then(function () {
      emitStatus('Menyiapkan lingkungan virtual...');
      return global.loadPyodide({ indexURL: PYODIDE_INDEX_URL });
    }).then(function (py) {
      pyodideInstance = py;
      loadPromise = null;
      emitStatus('Mesin Python siap.');
      statusListeners = [];
      return py;
    }).catch(function (err) {
      loadPromise = null;
      var message = (err && err.message) ? err.message : 'Gagal memuat mesin Python 3 (Pyodide).';
      if (!err || !err.offlineOnly) {
        message = (
          'Gagal menyiapkan mesin Python 3 (Pyodide): ' + message +
          ' Pastikan koneksi internet aktif lalu coba lagi.'
        );
      }
      var wrapped = new Error(message);
      wrapped.offlineOnly = true;
      emitStatus(message);
      statusListeners = [];
      throw wrapped;
    });

    return loadPromise;
  }

  // Pure-Python execution harness injected only during a run inside Pyodide.
  // Receives JSON via global __h1_run_payload__ and returns a JSON string.
  var PYTHON_HARNESS = String.raw`
import builtins
import io
import json
import os
import shutil
import sys
import time
import traceback
import types

_cfg = json.loads(__h1_run_payload__)
_run_dir = _cfg["runDir"]
_user_code = _cfg["code"]
_stdin_raw = _cfg.get("stdin", "") or ""
_initial_files = _cfg.get("initialFiles") or {}
_socket_inputs_raw = _cfg.get("socketInputs") or []
_timeout_sec = max(0.5, float(_cfg.get("timeoutMs", 8000)) / 1000.0)
_mode = _cfg.get("mode", "auto")

_MAX_OUTPUT_CHARS = 200000
_MAX_FILE_PREVIEW_CHARS = 50000
_MAX_SOCKET_LOG = 200
_MAX_RECV_PER_SOCKET = 20
_MAX_RECV_TOTAL = 40
_QUIT_WORDS = ("keluar", "exit", "quit", "q", "bye", "selesai", "stop")

_ERROR_HINTS = {
    "SyntaxError": "Periksa tanda titik dua (:), kurung, tanda kutip, atau ejaan kata kunci.",
    "IndentationError": "Indentasi tidak sejajar. Gunakan 4 spasi per tingkat dan jangan campur Tab dengan spasi.",
    "TabError": "Campuran Tab dan spasi terdeteksi. Ganti semua Tab menjadi 4 spasi.",
    "NameError": "Variabel atau fungsi belum didefinisikan. Cek ejaan huruf besar/kecil atau apakah modul sudah di-import.",
    "TypeError": "Tipe data tidak cocok (misalnya str vs int, lupa .encode() saat send(), atau lupa tuple di bind/connect).",
    "ValueError": "Format nilai tidak valid (misalnya int('abc') atau jumlah unpack tidak sesuai).",
    "IndexError": "Indeks list/tuple/string di luar jangkauan (ingat indeks Python mulai dari 0).",
    "KeyError": "Kunci tidak ditemukan di dalam dictionary atau database shelve.",
    "FileNotFoundError": "File tidak ditemukan di direktori kerja sementara. Pastikan file dibuat dulu atau namanya tepat.",
    "ZeroDivisionError": "Pembagian dengan nol tidak diperbolehkan.",
    "EOFError": "Input habis sebelum semua pemanggilan input() terpenuhi. Tambahkan baris di kolom Input (stdin).",
    "AttributeError": "Objek tidak memiliki atribut atau method tersebut. Cek ejaan dan tipe objek.",
    "ModuleNotFoundError": "Modul tidak ditemukan atau tidak tersedia di lingkungan browser.",
    "ImportError": "Gagal mengimpor modul atau nama fungsi dari modul."
}

class _RunTimeoutError(BaseException):
    pass

class _SocketSimDone(BaseException):
    pass

class _BoundedStringIO(io.StringIO):
    def __init__(self, limit):
        super().__init__()
        self._limit = limit
        self._len = 0
        self._truncated = False

    def write(self, s):
        if s is None:
            return 0
        text = str(s)
        if self._truncated:
            return len(text)
        remaining = self._limit - self._len
        if len(text) > remaining:
            if remaining > 0:
                super().write(text[:remaining])
            super().write("\n... [output dipotong karena melebihi batas aman]\n")
            self._len = self._limit
            self._truncated = True
            return len(text)
        self._len += len(text)
        return super().write(text)

_start_mono = time.monotonic()
_trace_ticks = 0
_timed_out = False

def _check_timeout():
    global _timed_out
    if (time.monotonic() - _start_mono) > _timeout_sec:
        _timed_out = True
        raise _RunTimeoutError(
            f"Eksekusi melebihi batas waktu {_timeout_sec:.1f} detik (kemungkinan ada infinite loop)."
        )

def _trace_fn(frame, event, arg):
    global _trace_ticks
    if event == "line":
        _trace_ticks += 1
        if (_trace_ticks & 127) == 0:
            _check_timeout()
    return _trace_fn

_stdout_buf = _BoundedStringIO(_MAX_OUTPUT_CHARS)
_stderr_buf = _BoundedStringIO(_MAX_OUTPUT_CHARS)

_orig_stdout = sys.stdout
_orig_stderr = sys.stderr
_orig_input = builtins.input
_orig_cwd = os.getcwd()
_orig_trace = sys.gettrace()
_had_socket_mod = "socket" in sys.modules
_orig_socket_mod = sys.modules.get("socket")
_orig_shelve_open = None
_shelve_mod = sys.modules.get("shelve")

_opened_shelve_bases = []
_opened_shelve_refs = []

def _track_shelve_open_install():
    global _orig_shelve_open, _shelve_mod
    if "shelve" not in sys.modules and "shelve" not in _user_code:
        return
    try:
        import shelve as _sh_mod
        _shelve_mod = _sh_mod
        _orig_shelve_open = _sh_mod.open
        def _wrapped_shelve_open(filename, flag="c", protocol=None, writeback=False):
            full_path = os.path.abspath(os.fspath(filename))
            if full_path not in _opened_shelve_bases:
                _opened_shelve_bases.append(full_path)
            handle = _orig_shelve_open(filename, flag=flag, protocol=protocol, writeback=writeback)
            _opened_shelve_refs.append(handle)
            return handle
        _sh_mod.open = _wrapped_shelve_open
    except Exception:
        pass

# Prepare stdin lines
_stdin_norm = _stdin_raw.replace("\r\n", "\n").replace("\r", "\n")
if _stdin_norm == "":
    _stdin_lines = []
else:
    if _stdin_norm.endswith("\n"):
        _stdin_norm = _stdin_norm[:-1]
    _stdin_lines = _stdin_norm.split("\n")
_stdin_idx = 0

def _mock_input(prompt=""):
    global _stdin_idx
    _check_timeout()
    prompt_str = "" if prompt is None else str(prompt)
    if _stdin_idx >= len(_stdin_lines):
        if prompt_str:
            _stdout_buf.write(prompt_str)
        raise EOFError(
            "Input habis: tambahkan baris jawaban di kolom Input (stdin) sebelum menjalankan ulang."
        )
    value = _stdin_lines[_stdin_idx].rstrip("\r")
    _stdin_idx += 1
    _stdout_buf.write(f"{prompt_str}{value}\n")
    return value

# Build pure-Python mock socket module for Modul 10
_socket_log = []
_socket_issues = []
_socket_issue_seen = set()
_all_sockets = []
_total_recv_count = 0
_accepted_count = 0
_last_cmd_by_sock = {}
_ended_by_sim_done = False

_socket_inputs = [str(item) for item in _socket_inputs_raw]

def _add_sock_log(msg):
    if len(_socket_log) < _MAX_SOCKET_LOG:
        _socket_log.append(str(msg))

def _add_sock_issue(msg):
    text = str(msg)
    if text not in _socket_issue_seen:
        _socket_issue_seen.add(text)
        _socket_issues.append(text)

def _build_mock_socket_module():
    mod = types.ModuleType("socket")
    mod.AF_INET = 2
    mod.AF_INET6 = 10
    mod.SOCK_STREAM = 1
    mod.SOCK_DGRAM = 2
    mod.SOL_SOCKET = 1
    mod.SO_REUSEADDR = 2
    mod.SHUT_RD = 0
    mod.SHUT_WR = 1
    mod.SHUT_RDWR = 2
    mod.error = OSError
    mod.timeout = TimeoutError
    mod.herror = OSError
    mod.gaierror = OSError
    mod._GLOBAL_DEFAULT_TIMEOUT = object()
    mod.has_ipv6 = False
    mod.IPPROTO_TCP = 6
    mod.IPPROTO_UDP = 17
    mod.AI_PASSIVE = 1
    _default_timeout = [None]

    def _getdefaulttimeout():
        return _default_timeout[0]

    def _setdefaulttimeout(val):
        _default_timeout[0] = val

    def _gethostname():
        return "localhost-simulasi"

    def _gethostbyname(name):
        return "127.0.0.1"

    def _getfqdn(name=""):
        return "localhost-simulasi"

    def _check_addr_tuple(addr, method_name):
        if not isinstance(addr, tuple) or len(addr) != 2:
            _add_sock_issue(
                f"{method_name}() harus diberi satu argumen tuple (host, port), "
                f"misalnya s.{method_name}(('', 50003))."
            )
            raise TypeError(f"{method_name}() argument must be a 2-tuple (host, port)")
        host, port = addr
        if not isinstance(host, str):
            _add_sock_issue(
                f"Elemen host pada {method_name}((host, port)) harus berupa str, bukan {type(host).__name__}."
            )
            raise TypeError(f"{method_name}(): host must be str, not {type(host).__name__}")
        if not isinstance(port, int) or isinstance(port, bool):
            _add_sock_issue(
                f"Elemen port pada {method_name}((host, port)) harus berupa int, bukan {type(port).__name__}."
            )
            raise TypeError(f"{method_name}(): port must be int, not {type(port).__name__}")
        return (host, port)

    class _MockSocket:
        def __init__(self, family=2, type=1, proto=0, fileno=None):
            self.family = family
            self.type = type
            self.proto = proto
            self.bound = False
            self.bind_addr = None
            self.listening = False
            self.backlog = None
            self.accepted = False
            self.connected = False
            self.peer_addr = None
            self.closed = False
            self.role = None
            self._timeout = None
            self._id = len(_all_sockets) + 1
            self._recv_count = 0
            self._queue = []
            self._sent_auto_exit = False
            self._udp_seeded = False
            self._is_udp = (type == 2)
            _all_sockets.append(self)

        def __enter__(self):
            return self

        def __exit__(self, exc_type, exc, tb):
            self.close()
            return False

        def _ensure_open(self, action):
            if self.closed:
                _add_sock_issue(f"Memanggil {action}() pada socket yang sudah ditutup dengan close().")
                raise OSError(f"Bad file descriptor: socket sudah ditutup sebelum {action}().")

        def _role_tag(self):
            if self.role == "server":
                return "[SERVER]"
            if self.role == "conn":
                return "[SERVER]"
            if self.role == "client":
                return "[KLIEN]"
            return "[SOCKET]"

        def setsockopt(self, level, optname, value):
            self._ensure_open("setsockopt")
            return None

        def getsockopt(self, level, optname, buflen=None):
            self._ensure_open("getsockopt")
            return 0

        def settimeout(self, value):
            self._ensure_open("settimeout")
            self._timeout = value

        def gettimeout(self):
            return self._timeout

        def setblocking(self, flag):
            self._timeout = None if flag else 0.0

        def getsockname(self):
            return self.bind_addr if self.bind_addr is not None else ("0.0.0.0", 0)

        def getpeername(self):
            return self.peer_addr if self.peer_addr is not None else ("127.0.0.1", 54321)

        def bind(self, *args):
            self._ensure_open("bind")
            if len(args) != 1:
                _add_sock_issue(
                    f"bind() dipanggil dengan {len(args)} argumen. Gunakan tanda kurung ganda untuk tuple: s.bind(('', 50003))."
                )
                raise TypeError(f"socket.bind() takes exactly one argument ({len(args)} given)")
            addr = _check_addr_tuple(args[0], "bind")
            self.bound = True
            self.bind_addr = addr
            self.role = "server"
            _add_sock_log(f"[SERVER] bind {addr!r}")

        def listen(self, *args):
            self._ensure_open("listen")
            if self._is_udp:
                _add_sock_issue("Socket UDP (SOCK_DGRAM) tidak memakai listen().")
            if not self.bound:
                _add_sock_issue("listen() dipanggil sebelum bind((host, port)). Panggil bind() terlebih dahulu.")
            backlog = args[0] if len(args) > 0 else 5
            self.listening = True
            self.backlog = backlog
            self.role = "server"
            _add_sock_log(f"[SERVER] listen({backlog})")

        def accept(self):
            global _accepted_count, _ended_by_sim_done
            _check_timeout()
            self._ensure_open("accept")
            if self._is_udp:
                _add_sock_issue("Socket UDP (SOCK_DGRAM) tidak memakai accept(). Gunakan recvfrom()/sendto().")
            if not self.bound:
                _add_sock_issue("accept() dipanggil sebelum bind((host, port)). Urutan server: bind(), listen(), lalu accept().")
            if not self.listening:
                _add_sock_issue("accept() dipanggil sebelum listen(). Urutan server: bind(), listen(), lalu accept().")

            if _accepted_count >= 1:
                for prev in _all_sockets:
                    if prev.role == "conn" and not prev.closed:
                        _add_sock_issue("Koneksi comm dari accept() belum ditutup dengan comm.close() sebelum menerima koneksi berikutnya.")
                _add_sock_log("[SIMULASI] Semua perintah klien simulasi selesai (1 koneksi disimulasikan).")
                _ended_by_sim_done = True
                raise _SocketSimDone()

            _accepted_count += 1
            self.accepted = True
            comm = _MockSocket(self.family, self.type, self.proto)
            comm.role = "conn"
            comm.connected = True
            comm.peer_addr = ("127.0.0.1", 54321)
            comm.bind_addr = self.bind_addr
            comm._queue = [item.encode("utf-8") for item in _socket_inputs]
            _add_sock_log(f"[SERVER] accept() menerima klien simulasi {comm.peer_addr!r}")
            return (comm, comm.peer_addr)

        def connect(self, *args):
            _check_timeout()
            self._ensure_open("connect")
            if len(args) != 1:
                _add_sock_issue(
                    f"connect() dipanggil dengan {len(args)} argumen. Gunakan tanda kurung ganda untuk tuple: s.connect(('localhost', 50003))."
                )
                raise TypeError(f"socket.connect() takes exactly one argument ({len(args)} given)")
            addr = _check_addr_tuple(args[0], "connect")
            self.connected = True
            self.peer_addr = addr
            self.role = "client"
            self._queue = [item.encode("utf-8") for item in _socket_inputs]
            _add_sock_log(f"[KLIEN] connect {addr!r}")

        def send(self, data, flags=0):
            _check_timeout()
            self._ensure_open("send")
            if self.role == "server" and self.listening:
                _add_sock_issue("Di server, recv()/send() harus memakai comm dari accept(), bukan s.")
                raise OSError("Socket listening tidak dapat dipakai untuk send(); gunakan objek comm dari accept().")
            if not isinstance(data, (bytes, bytearray)):
                _add_sock_issue(
                    f"Lupa .encode() sebelum send(): data harus berupa bytes, bukan {type(data).__name__}."
                )
                raise TypeError(f"a bytes-like object is required, not '{type(data).__name__}'")
            text = bytes(data).decode("utf-8", errors="replace")
            if self.role == "conn":
                _add_sock_log(f"[SERVER] membalas: {text}")
            elif self.role == "client":
                _add_sock_log(f"[KLIEN] mengirim: {text}")
            else:
                _add_sock_issue("send() dipanggil sebelum socket terhubung (connect() atau dari accept()).")
                _add_sock_log(f"[SOCKET] send: {text}")
            return len(data)

        def sendall(self, data, flags=0):
            self.send(data, flags)
            return None

        def sendto(self, data, *args):
            _check_timeout()
            self._ensure_open("sendto")
            if not isinstance(data, (bytes, bytearray)):
                _add_sock_issue(
                    f"Lupa .encode() sebelum sendto(): data harus berupa bytes, bukan {type(data).__name__}."
                )
                raise TypeError(f"a bytes-like object is required, not '{type(data).__name__}'")
            if len(args) == 0:
                raise TypeError("sendto() membutuhkan argumen alamat tuple (host, port)")
            addr = _check_addr_tuple(args[-1], "sendto")
            text = bytes(data).decode("utf-8", errors="replace")
            if self.role == "server":
                _add_sock_log(f"[SERVER UDP] membalas ke {addr!r}: {text}")
            else:
                if self.role is None:
                    self.role = "client"
                _add_sock_log(f"[KLIEN UDP] mengirim ke {addr!r}: {text}")
            return len(data)

        def _next_simulated_chunk(self, bufsize, is_server_side):
            global _total_recv_count, _ended_by_sim_done
            self._recv_count += 1
            _total_recv_count += 1
            if self._recv_count > _MAX_RECV_PER_SOCKET or _total_recv_count > _MAX_RECV_TOTAL:
                _add_sock_log(
                    f"[SIMULASI] Batas aman {_MAX_RECV_PER_SOCKET} recv() tercapai; simulasi dihentikan."
                )
                _ended_by_sim_done = True
                raise _SocketSimDone()

            if is_server_side:
                if len(self._queue) > 0:
                    chunk = self._queue.pop(0)
                    text = chunk.decode("utf-8", errors="replace")
                    _last_cmd_by_sock[self._id] = text.strip().lower()
                    _add_sock_log(f"[KLIEN SIMULASI] mengirim: {text}")
                    return chunk[:bufsize] if bufsize and bufsize > 0 else chunk
                last = _last_cmd_by_sock.get(self._id, "")
                if not self._sent_auto_exit and last not in _QUIT_WORDS:
                    self._sent_auto_exit = True
                    _last_cmd_by_sock[self._id] = "exit"
                    _add_sock_log("[KLIEN SIMULASI] antrean habis, mengirim otomatis: exit")
                    out = b"exit"
                    return out[:bufsize] if bufsize and bufsize > 0 else out
                _add_sock_log("[SIMULASI] Antrean perintah klien simulasi habis; simulasi selesai.")
                _ended_by_sim_done = True
                raise _SocketSimDone()

            if len(self._queue) > 0:
                chunk = self._queue.pop(0)
                text = chunk.decode("utf-8", errors="replace")
                _add_sock_log(f"[SERVER SIMULASI] membalas: {text}")
                return chunk[:bufsize] if bufsize and bufsize > 0 else chunk
            default_reply = "OK (balasan server simulasi)"
            _add_sock_log(f"[SERVER SIMULASI] membalas: {default_reply}")
            out = default_reply.encode("utf-8")
            return out[:bufsize] if bufsize and bufsize > 0 else out

        def recv(self, bufsize=1024, flags=0):
            _check_timeout()
            self._ensure_open("recv")
            if self.role == "server" and self.listening:
                _add_sock_issue("Di server, recv()/send() harus memakai comm dari accept(), bukan s.")
                raise OSError("Socket listening tidak dapat dipakai untuk recv(); gunakan objek comm dari accept().")
            if self.role == "conn":
                return self._next_simulated_chunk(bufsize, True)
            if self.role == "client":
                return self._next_simulated_chunk(bufsize, False)
            _add_sock_issue("recv() dipanggil pada socket yang belum terhubung (belum connect() atau bukan comm dari accept()).")
            raise OSError("Socket belum terhubung.")

        def recvfrom(self, bufsize=1024, flags=0):
            _check_timeout()
            self._ensure_open("recvfrom")
            if self.role == "server" and self.bound:
                if not self._udp_seeded:
                    self._udp_seeded = True
                    self._queue = [item.encode("utf-8") for item in _socket_inputs]
                data = self._next_simulated_chunk(bufsize, True)
                return (data, ("127.0.0.1", 54321))
            if self.role is None:
                self.role = "client"
            data = self._next_simulated_chunk(bufsize, False)
            return (data, self.peer_addr if self.peer_addr is not None else ("127.0.0.1", 50000))

        def shutdown(self, how):
            self._ensure_open("shutdown")
            _add_sock_log(f"{self._role_tag()} shutdown({how})")

        def close(self):
            if not self.closed:
                self.closed = True
                if self.role == "conn":
                    _add_sock_log("[KONEKSI] close()")
                elif self.role == "server":
                    _add_sock_log("[SERVER] close()")
                elif self.role == "client":
                    _add_sock_log("[KLIEN] close()")
                else:
                    _add_sock_log("[SOCKET] close()")

    def _create_connection(address, timeout=None, source_address=None):
        sock = _MockSocket(2, 1)
        if timeout is not None:
            sock.settimeout(timeout)
        sock.connect(address)
        return sock

    mod.socket = _MockSocket
    mod.SocketType = _MockSocket
    mod.gethostname = _gethostname
    mod.gethostbyname = _gethostbyname
    mod.getfqdn = _getfqdn
    mod.getdefaulttimeout = _getdefaulttimeout
    mod.setdefaulttimeout = _setdefaulttimeout
    mod.create_connection = _create_connection
    return mod

def _safe_join(base, rel):
    rel_clean = str(rel).replace("\\", "/").lstrip("/")
    target = os.path.normpath(os.path.join(base, rel_clean))
    base_norm = os.path.normpath(base)
    if target != base_norm and not target.startswith(base_norm + os.sep):
        raise ValueError(f"Nama file tidak valid: {rel}")
    return target

def _read_file_snapshot(base):
    snap = {}
    for root, dirs, files in os.walk(base):
        dirs[:] = [d for d in dirs if d != "__pycache__"]
        for fname in files:
            fpath = os.path.join(root, fname)
            rel = os.path.relpath(fpath, base).replace("\\", "/")
            try:
                with open(fpath, "rb") as f:
                    snap[rel] = f.read()
            except Exception:
                snap[rel] = None
    return snap

def _inspect_shelve_base(base_path):
    try:
        sh_open = _orig_shelve_open
        if sh_open is None:
            import shelve as _sh_tmp
            sh_open = _sh_tmp.open
        with sh_open(base_path, flag="r") as db:
            entries = {}
            for key in list(db.keys()):
                try:
                    entries[str(key)] = repr(db[key])
                except Exception as val_err:
                    entries[str(key)] = f"<tidak dapat dibaca: {type(val_err).__name__}>"
            return entries
    except Exception:
        return None

def _collect_output_files(base, before_snap):
    after_snap = _read_file_snapshot(base)
    out = []
    shelve_candidates = []

    for bp in _opened_shelve_bases:
        if bp not in shelve_candidates:
            shelve_candidates.append(bp)

    for rel in sorted(after_snap.keys()):
        if rel.endswith(".dir"):
            stem_rel = rel[:-4]
            if (stem_rel + ".dat") in after_snap:
                cand = os.path.join(base, stem_rel)
                if cand not in shelve_candidates:
                    shelve_candidates.append(cand)
        elif rel.endswith(".db"):
            cand = os.path.join(base, rel[:-3])
            if cand not in shelve_candidates:
                shelve_candidates.append(cand)

    for rel in sorted(after_snap.keys()):
        raw = after_snap[rel]
        if raw is None:
            continue
        changed = (rel not in before_snap) or (before_snap[rel] != raw)
        if not changed:
            continue
        is_binary = b"\x00" in raw
        text_content = ""
        if not is_binary:
            try:
                text_content = raw.decode("utf-8")
            except UnicodeDecodeError:
                is_binary = True
        if is_binary:
            hex_head = raw[:24].hex(" ")
            out.append({
                "name": rel,
                "size": len(raw),
                "isBinary": True,
                "kind": "binary",
                "content": f"<file biner, {len(raw)} byte>",
                "preview": hex_head + (" ..." if len(raw) > 24 else ""),
                "modified": rel in before_snap
            })
        else:
            truncated = len(text_content) > _MAX_FILE_PREVIEW_CHARS
            display = text_content[:_MAX_FILE_PREVIEW_CHARS] if truncated else text_content
            if truncated:
                display += "\n... [isi file dipotong]"
            out.append({
                "name": rel,
                "size": len(raw),
                "isBinary": False,
                "kind": "text",
                "content": display,
                "preview": display[:240],
                "modified": rel in before_snap
            })

    # Inspect shelve databases safely without crashing on binary .dat files
    inspected_bases = set()
    for cand in shelve_candidates:
        if cand in inspected_bases:
            continue
        inspected_bases.add(cand)
        rel_base = os.path.relpath(cand, base).replace("\\", "/")
        related_changed = any(
            (rel == rel_base or rel.startswith(rel_base + "."))
            and ((rel not in before_snap) or (before_snap[rel] != after_snap[rel]))
            for rel in after_snap.keys()
        )
        if not related_changed:
            continue
        entries = _inspect_shelve_base(cand)
        if entries is not None:
            lines = [f"[Shelve database: {rel_base}]"]
            if len(entries) == 0:
                lines.append("(kosong)")
            else:
                for k in sorted(entries.keys()):
                    lines.append(f"{k} = {entries[k]}")
            summary = "\n".join(lines)
            out.append({
                "name": rel_base + " (isi shelve)",
                "size": len(summary.encode("utf-8")),
                "isBinary": False,
                "kind": "shelve",
                "content": summary,
                "preview": summary[:240],
                "shelveData": entries,
                "modified": False
            })

    return out

def _format_user_traceback(exc):
    tb_list = traceback.extract_tb(exc.__traceback__)
    user_frames = [f for f in tb_list if f.filename == "<user>"]
    if not user_frames:
        return f"{type(exc).__name__}: {exc}", None
    last_line = user_frames[-1].lineno
    lines = ["Traceback (most recent call last):"]
    for fr in user_frames:
        lines.append(f'  File "<user>", line {fr.lineno}, in {fr.name}')
        if fr.line:
            lines.append(f"    {fr.line}")
    lines.append(f"{type(exc).__name__}: {exc}")
    return "\n".join(lines), last_line

_ok = True
_error_type = None
_error_line = None
_error_msg = ""
_error_hint = ""
_files_out = []
_before_snap = {}

try:
    if os.path.exists(_run_dir):
        shutil.rmtree(_run_dir, ignore_errors=True)
    os.makedirs(_run_dir, exist_ok=True)
    os.chdir(_run_dir)

    for _rel, _content in _initial_files.items():
        _target = _safe_join(_run_dir, _rel)
        os.makedirs(os.path.dirname(_target), exist_ok=True)
        with open(_target, "w", encoding="utf-8", newline="") as _f:
            _f.write(str(_content))

    _before_snap = _read_file_snapshot(_run_dir)

    sys.stdout = _stdout_buf
    sys.stderr = _stderr_buf
    builtins.input = _mock_input
    sys.modules["socket"] = _build_mock_socket_module()
    _track_shelve_open_install()

    _user_globals = {
        "__name__": "__main__",
        "__file__": "<user>",
        "__doc__": None
    }

    _compiled = compile(_user_code, "<user>", "exec")
    sys.settrace(_trace_fn)
    exec(_compiled, _user_globals)

except _SocketSimDone:
    _ok = True
except _RunTimeoutError as _texc:
    _ok = False
    _error_type = "TimeoutError"
    _error_line = None
    _error_msg = str(_texc)
    _error_hint = "Periksa kondisi berhenti pada loop while/for (misalnya lupa memperbarui variabel loop)."
    _stderr_buf.write(_error_msg + "\n")
except SyntaxError as _sexc:
    _ok = False
    _error_type = type(_sexc).__name__
    _error_line = _sexc.lineno
    _base_msg = _sexc.msg or str(_sexc)
    _error_hint = _ERROR_HINTS.get(_error_type, _ERROR_HINTS["SyntaxError"])
    _error_msg = f"{_base_msg} ({_error_hint})"
    _stderr_buf.write(f'  File "<user>", line {_sexc.lineno}\n')
    if _sexc.text:
        _stderr_buf.write("    " + _sexc.text.rstrip("\n") + "\n")
    _stderr_buf.write(f"{_error_type}: {_base_msg}\n")
except BaseException as _exc:
    if isinstance(_exc, SystemExit) and _exc.code in (None, 0):
        _ok = True
    elif _timed_out:
        _ok = False
        _error_type = "TimeoutError"
        _error_line = None
        _error_msg = f"Eksekusi melebihi batas waktu {_timeout_sec:.1f} detik (kemungkinan ada infinite loop)."
        _error_hint = "Periksa kondisi berhenti pada loop while/for."
        _stderr_buf.write(_error_msg + "\n")
    else:
        _ok = False
        _error_type = type(_exc).__name__
        _tb_text, _error_line = _format_user_traceback(_exc)
        _raw_msg = str(_exc)
        _error_hint = _ERROR_HINTS.get(_error_type, "")
        if _error_hint and _error_hint not in _raw_msg:
            _error_msg = f"{_raw_msg} ({_error_hint})" if _raw_msg else _error_hint
        else:
            _error_msg = _raw_msg or _error_type
        _stderr_buf.write(_tb_text + "\n")
finally:
    sys.settrace(_orig_trace)
    sys.stdout = _orig_stdout
    sys.stderr = _orig_stderr
    builtins.input = _orig_input

    # Sync/flush any shelves still left open before inspecting files
    for _sh_ref in _opened_shelve_refs:
        try:
            _sh_ref.sync()
        except Exception:
            pass
        try:
            _sh_ref.close()
        except Exception:
            pass

    # Check sockets that were never closed
    if not _ended_by_sim_done:
        for _sock in _all_sockets:
            if not _sock.closed:
                if _sock.role == "server":
                    _lbl = "socket server (s)"
                elif _sock.role == "conn":
                    _lbl = "socket koneksi (comm)"
                elif _sock.role == "client":
                    _lbl = "socket klien"
                else:
                    _lbl = "socket"
                _add_sock_issue(f"Peringatan: {_lbl} belum ditutup dengan .close() di akhir program.")

    # Restore shelve.open and socket module
    if _shelve_mod is not None and _orig_shelve_open is not None:
        _shelve_mod.open = _orig_shelve_open
    if _had_socket_mod:
        sys.modules["socket"] = _orig_socket_mod
    else:
        sys.modules.pop("socket", None)

    try:
        _files_out = _collect_output_files(_run_dir, _before_snap)
    except Exception:
        _files_out = []

    try:
        os.chdir(_orig_cwd)
    except Exception:
        pass
    try:
        if os.path.exists(_run_dir):
            shutil.rmtree(_run_dir, ignore_errors=True)
    except Exception:
        pass

_result_json = json.dumps({
    "ok": _ok,
    "stdout": _stdout_buf.getvalue(),
    "stderr": _stderr_buf.getvalue(),
    "errorType": _error_type,
    "errorLine": _error_line,
    "errorMsg": _error_msg,
    "errorHint": _error_hint,
    "files": _files_out,
    "socketLog": _socket_log,
    "socketIssues": _socket_issues
}, ensure_ascii=False)
_result_json
`;

  function normalizeSocketInputs(raw) {
    if (Array.isArray(raw)) {
      return raw.map(function (v) {
        return v === null || v === undefined ? '' : String(v);
      });
    }
    if (typeof raw === 'string') {
      var trimmed = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
      if (trimmed === '') {
        return [];
      }
      if (trimmed.charAt(trimmed.length - 1) === '\n') {
        trimmed = trimmed.slice(0, -1);
      }
      return trimmed.split('\n');
    }
    return [];
  }

  function runSingle(code, opts) {
    var t0 = nowMs();
    var options = opts || {};
    var pyPromise = load(options.onStatus);

    return pyPromise.then(function (py) {
      runCounter += 1;
      var payload = {
        runDir: '/tmp/h1_run_' + runCounter,
        code: typeof code === 'string' ? code : String(code || ''),
        stdin: typeof options.stdin === 'string' ? options.stdin : String(options.stdin || ''),
        initialFiles: (options.initialFiles && typeof options.initialFiles === 'object')
          ? options.initialFiles
          : {},
        socketInputs: normalizeSocketInputs(options.socketInputs),
        timeoutMs: typeof options.timeoutMs === 'number' && options.timeoutMs > 0
          ? options.timeoutMs
          : DEFAULT_TIMEOUT_MS,
        mode: options.mode || 'auto'
      };

      py.globals.set('__h1_run_payload__', JSON.stringify(payload));
      return Promise.resolve()
        .then(function () {
          return py.runPythonAsync(PYTHON_HARNESS);
        })
        .then(function (rawJson) {
          var parsed = JSON.parse(rawJson);
          parsed.durationMs = Math.round(nowMs() - t0);
          parsed.offlineOnly = false;
          return parsed;
        })
        .finally(function () {
          try {
            py.globals.delete('__h1_run_payload__');
          } catch (_err) {
            // Ignore cleanup error.
          }
        });
    }).catch(function (err) {
      var isOffline = Boolean(err && err.offlineOnly);
      return {
        ok: false,
        stdout: '',
        stderr: '',
        errorType: isOffline ? 'OfflineError' : 'RuntimeError',
        errorLine: null,
        errorMsg: (err && err.message) ? err.message : 'Terjadi kesalahan saat menjalankan Python.',
        errorHint: isOffline
          ? 'Periksa koneksi internet Anda atau gunakan pemeriksaan sintaks offline.'
          : '',
        files: [],
        socketLog: [],
        socketIssues: [],
        durationMs: Math.round(nowMs() - t0),
        offlineOnly: isOffline
      };
    });
  }

  function run(code, opts) {
    var job = runChain.then(function () {
      return runSingle(code, opts);
    });
    runChain = job.catch(function () {
      return null;
    });
    return job;
  }

  // ---- Offline static syntax & exam-trap checker ----

  function scanLineMask(line, state) {
    // Replaces string literal contents with spaces and drops # comments.
    // Preserves quote delimiters ("" / '') and tracks triple-quoted state across lines.
    var out = '';
    var i = 0;
    var len = line.length;

    while (i < len) {
      if (state.tripleQuote) {
        var q = state.tripleQuote;
        if (line.charAt(i) === '\\' && i + 1 < len) {
          out += '  ';
          i += 2;
          continue;
        }
        if (line.slice(i, i + 3) === q) {
          out += q;
          i += 3;
          state.tripleQuote = null;
          continue;
        }
        out += ' ';
        i += 1;
        continue;
      }

      var ch = line.charAt(i);
      if (ch === '#') {
        break;
      }

      if (ch === '"' || ch === "'") {
        var triple = line.slice(i, i + 3);
        if (triple === '"""' || triple === "'''") {
          out += triple;
          i += 3;
          state.tripleQuote = triple;
          continue;
        }
        var delim = ch;
        out += delim;
        i += 1;
        while (i < len) {
          var sc = line.charAt(i);
          if (sc === '\\' && i + 1 < len) {
            out += '  ';
            i += 2;
            continue;
          }
          if (sc === delim) {
            out += delim;
            i += 1;
            break;
          }
          out += ' ';
          i += 1;
        }
        continue;
      }

      out += ch;
      i += 1;
    }

    return out;
  }

  function findMatchingParen(text, openIndex) {
    var depth = 0;
    var i = openIndex;
    while (i < text.length) {
      var c = text.charAt(i);
      if (c === '(' || c === '[' || c === '{') {
        depth += 1;
      } else if (c === ')' || c === ']' || c === '}') {
        depth -= 1;
        if (depth === 0) {
          return i;
        }
      }
      i += 1;
    }
    return -1;
  }

  function splitTopLevelArgs(argStr) {
    var trimmed = argStr.trim();
    if (!trimmed) {
      return [];
    }
    var args = [];
    var depth = 0;
    var start = 0;
    for (var i = 0; i < argStr.length; i++) {
      var c = argStr.charAt(i);
      if (c === '(' || c === '[' || c === '{') {
        depth += 1;
      } else if (c === ')' || c === ']' || c === '}') {
        if (depth > 0) {
          depth -= 1;
        }
      } else if (c === ',' && depth === 0) {
        args.push(argStr.slice(start, i));
        start = i + 1;
      }
    }
    var tail = argStr.slice(start);
    if (tail.trim() !== '') {
      args.push(tail);
    }
    return args;
  }

  function hasTopLevelSingleEquals(cond) {
    var depth = 0;
    for (var i = 0; i < cond.length; i++) {
      var c = cond.charAt(i);
      if (c === '(' || c === '[' || c === '{') {
        depth += 1;
      } else if (c === ')' || c === ']' || c === '}') {
        if (depth > 0) {
          depth -= 1;
        }
      } else if (c === '=' && depth === 0) {
        var prev = i > 0 ? cond.charAt(i - 1) : '';
        var next = i + 1 < cond.length ? cond.charAt(i + 1) : '';
        if (prev !== '=' && prev !== '!' && prev !== '<' && prev !== '>' && prev !== ':' && next !== '=') {
          return true;
        }
      }
    }
    return false;
  }

  function countBracketDelta(maskedLine) {
    var delta = 0;
    for (var i = 0; i < maskedLine.length; i++) {
      var c = maskedLine.charAt(i);
      if (c === '(' || c === '[' || c === '{') {
        delta += 1;
      } else if (c === ')' || c === ']' || c === '}') {
        delta -= 1;
      }
    }
    return delta;
  }

  function checkSyntaxHint(code) {
    var src = typeof code === 'string' ? code.replace(/\r\n/g, '\n').replace(/\r/g, '\n') : '';
    if (!src.trim()) {
      return [];
    }

    var lines = src.split('\n');
    var hints = [];
    var state = { tripleQuote: null };
    var maskedLines = [];

    var imports = {
      socket: false,
      socketFrom: false,
      platform: false,
      shelve: false
    };

    var firstSocketUseLine = 0;
    var firstPlatformUseLine = 0;
    var firstShelveUseLine = 0;

    var tabIndentLines = [];
    var spaceIndentLines = [];
    var bytesVars = {};
    var openCalls = []; // { line, varName, withBlock }
    var closedVars = {};
    var anyCloseCall = false;
    var listeningVars = {};
    var acceptedConnVars = {};

    var bracketDepth = 0;
    var prevEndedWithBackslash = false;

    for (var i = 0; i < lines.length; i++) {
      var lineNo = i + 1;
      var raw = lines[i];
      var inTripleBefore = state.tripleQuote !== null;
      var masked = scanLineMask(raw, state);
      maskedLines.push(masked);

      // Skip lines that are wholly inside multiline strings
      if (inTripleBefore && masked.trim() === '') {
        continue;
      }

      // Indentation checks (ignore blank lines or pure comment lines)
      if (masked.trim() !== '') {
        var indentMatch = raw.match(/^([ \t]+)/);
        if (indentMatch) {
          var indent = indentMatch[1];
          var hasTab = indent.indexOf('\t') !== -1;
          var hasSpace = indent.indexOf(' ') !== -1;
          if (hasTab && hasSpace) {
            hints.push({
              level: 'error',
              line: lineNo,
              msg: 'Baris ini mencampur Tab dan spasi pada indentasi. Gunakan 4 spasi secara konsisten.'
            });
          } else if (hasTab) {
            tabIndentLines.push(lineNo);
          } else if (hasSpace) {
            spaceIndentLines.push(lineNo);
          }
        }
      }

      var trimmedMasked = masked.trim();
      if (!trimmedMasked) {
        continue;
      }

      // Detect imports
      if (/^\s*import\s+socket\b/.test(masked) || /^\s*import\s+[\w\s,]*\bsocket\b/.test(masked)) {
        imports.socket = true;
      }
      if (/^\s*from\s+socket\s+import\b/.test(masked)) {
        imports.socketFrom = true;
      }
      if (/^\s*import\s+platform\b/.test(masked) || /^\s*import\s+[\w\s,]*\bplatform\b/.test(masked) || /^\s*from\s+platform\s+import\b/.test(masked)) {
        imports.platform = true;
      }
      if (/^\s*import\s+shelve\b/.test(masked) || /^\s*import\s+[\w\s,]*\bshelve\b/.test(masked) || /^\s*from\s+shelve\s+import\b/.test(masked)) {
        imports.shelve = true;
      }

      // Record module usages
      if (!firstSocketUseLine && /\bsocket\.(?:socket|AF_INET|AF_INET6|SOCK_STREAM|SOCK_DGRAM|gethostname|create_connection)\b/.test(masked)) {
        firstSocketUseLine = lineNo;
      }
      if (!firstPlatformUseLine && /\bplatform\.\w+/.test(masked)) {
        firstPlatformUseLine = lineNo;
      }
      if (!firstShelveUseLine && /\bshelve\.open\s*\(/.test(masked)) {
        firstShelveUseLine = lineNo;
      }

      // Track bytes variables (encoded or bytes literals) to cut false positives on .send()
      var assignMatch = masked.match(/^\s*([A-Za-z_]\w*)\s*=\s*(.+)$/);
      if (assignMatch) {
        var lhs = assignMatch[1];
        var rhs = assignMatch[2].trim();
        if (
          /\.encode\s*\(/.test(rhs) ||
          /^[bB]['"]/.test(rhs) ||
          /^bytes\s*\(/.test(rhs) ||
          /^bytearray\s*\(/.test(rhs) ||
          /\.recv\s*\(/.test(rhs)
        ) {
          bytesVars[lhs] = true;
        }
      }

      // Track listening server socket variables and accept() connection variables
      var listenMatch = masked.match(/\b([A-Za-z_]\w*)\.listen\s*\(/);
      if (listenMatch) {
        listeningVars[listenMatch[1]] = true;
      }
      var acceptMatch = masked.match(/^\s*([A-Za-z_]\w*)\s*,\s*[A-Za-z_]\w*\s*=\s*([A-Za-z_]\w*)\.accept\s*\(/);
      if (acceptMatch) {
        acceptedConnVars[acceptMatch[1]] = acceptMatch[2];
      }

      // Track open() and .close()
      var openCallRe = /(^|[^.\w])open\s*\(/;
      if (openCallRe.test(masked)) {
        var openVarMatch = masked.match(/^\s*([A-Za-z_]\w*)\s*=\s*open\s*\(/);
        openCalls.push({
          line: lineNo,
          varName: openVarMatch ? openVarMatch[1] : null,
          withBlock: /^\s*with\s+/.test(masked)
        });
      }
      var closeMatchRe = /\b([A-Za-z_]\w*)\.close\s*\(/g;
      var cm;
      while ((cm = closeMatchRe.exec(masked)) !== null) {
        anyCloseCall = true;
        closedVars[cm[1]] = true;
      }

      // 1. Missing colon at end of compound statements (when not multiline header continuation)
      var depthBefore = bracketDepth;
      var delta = countBracketDelta(masked);
      var depthAfter = depthBefore + delta;
      var endsWithBackslash = /\\\s*$/.test(trimmedMasked);

      if (depthBefore === 0 && !prevEndedWithBackslash && depthAfter === 0 && !endsWithBackslash) {
        var kwMatch = trimmedMasked.match(/^(if|elif|else|for|while|def|try|except|finally|with|class)\b(.*)$/);
        if (kwMatch) {
          var kw = kwMatch[1];
          var rest = kwMatch[2].trim();
          var isHeader = false;
          if (kw === 'else' || kw === 'try' || kw === 'finally') {
            isHeader = rest === '' || !/^:/.test(rest);
          } else if (kw === 'except') {
            isHeader = trimmedMasked.indexOf(':') === -1;
          } else {
            // Require whitespace or paren after keyword so variable names don't falsely match
            isHeader = /^(\s|\(|$)/.test(kwMatch[2]) && trimmedMasked.indexOf(':') === -1;
            // Ignore Python inline ternary? Wait: line starts with kw, so it's a block statement.
            // Ignore "with" only if valid syntax? No, "with open(...) as f" always needs colon.
          }
          if (isHeader && !/:/.test(trimmedMasked)) {
            hints.push({
              level: 'error',
              line: lineNo,
              msg: 'Kemungkinan lupa tanda titik dua (:) di akhir pernyataan "' + kw + '".'
            });
          }
        }
      }

      // 2. Single '=' instead of '==' inside if / elif / while condition
      if (depthBefore === 0 && !prevEndedWithBackslash) {
        var condMatch = trimmedMasked.match(/^(if|elif|while)\b\s*(.+?)(?::.*)?$/);
        if (condMatch) {
          var condKw = condMatch[1];
          var condBody = condMatch[2].trim();
          if (hasTopLevelSingleEquals(condBody)) {
            hints.push({
              level: 'error',
              line: lineNo,
              msg: 'Di kondisi "' + condKw + '", gunakan "==" untuk membandingkan, bukan "=".'
            });
          }
        }
      }

      // 3. s.bind("...", port) or s.connect("...", port) missing tuple parens
      var addrCallRe = /\.\s*(bind|connect)\s*\(/g;
      var am;
      while ((am = addrCallRe.exec(masked)) !== null) {
        var methodName = am[1];
        var openIdx = am.index + am[0].length - 1;
        var closeIdx = findMatchingParen(masked, openIdx);
        if (openIdx !== -1 && closeIdx !== -1) {
          var innerMasked = masked.slice(openIdx + 1, closeIdx);
          var topArgs = splitTopLevelArgs(innerMasked);
          if (topArgs.length >= 2) {
            hints.push({
              level: 'error',
              line: lineNo,
              msg: methodName + '() harus menerima 1 tuple (host, port). Gunakan kurung ganda, misalnya s.' + methodName + "(('', 50003))."
            });
          }
        }
      }

      // 4. .send(...) / .sendall(...) without .encode()
      var sendCallRe = /\.\s*(sendall|send)\s*\(/g;
      var sm;
      while ((sm = sendCallRe.exec(masked)) !== null) {
        var sendMethod = sm[1];
        var sOpenIdx = sm.index + sm[0].length - 1;
        var sCloseIdx = findMatchingParen(masked, sOpenIdx);
        if (sOpenIdx !== -1 && sCloseIdx !== -1) {
          var rawArg = raw.slice(sOpenIdx + 1, sCloseIdx).trim();
          var maskedArg = masked.slice(sOpenIdx + 1, sCloseIdx).trim();
          if (rawArg) {
            var hasEncode = /\.encode\s*\(/.test(maskedArg);
            var isBytesLit = /^[bB](?:"""|'''|"|')/.test(rawArg);
            var isBytesCall = /^(?:bytes|bytearray)\s*\(/.test(maskedArg);
            var isStrCall = /^str\s*\(/.test(maskedArg);
            var isStrLit = /^(?:[rRfF]{0,2})(?:"""|'''|"|')/.test(rawArg) && !isBytesLit;
            if (!hasEncode && !isBytesLit && !isBytesCall) {
              if (isStrLit || isStrCall || /\+/.test(maskedArg)) {
                hints.push({
                  level: 'error',
                  line: lineNo,
                  msg: sendMethod + '() membutuhkan bytes, bukan str. Tambahkan .encode() sebelum mengirim.'
                });
              } else if (/^[A-Za-z_]\w*$/.test(maskedArg) && !bytesVars[maskedArg]) {
                hints.push({
                  level: 'warn',
                  line: lineNo,
                  msg: 'Pastikan "' + maskedArg + '" sudah di-.encode() menjadi bytes sebelum memanggil ' + sendMethod + '().'
                });
              }
            }
          }
        }
      }

      // 5. Server listening socket used for recv()/send() instead of comm
      var servUseMatch = masked.match(/\b([A-Za-z_]\w*)\.(recv|send|sendall)\s*\(/);
      if (servUseMatch && listeningVars[servUseMatch[1]]) {
        var connNames = Object.keys(acceptedConnVars);
        var exampleConn = connNames.length > 0 ? connNames[0] : 'comm';
        hints.push({
          level: 'error',
          line: lineNo,
          msg: 'Di server, ' + servUseMatch[2] + '() harus memakai ' + exampleConn + ' dari accept(), bukan ' + servUseMatch[1] + '.'
        });
      }

      // 6. Python 2 print "..." or .has_key()
      if (/^print\s+(?:["']|[fFrRbBuU]["']|[A-Za-z0-9_])/.test(trimmedMasked) &&
          !/^print\s*\(/.test(trimmedMasked) &&
          !/^print\s*[=+\-*/%]/.test(trimmedMasked)) {
        hints.push({
          level: 'error',
          line: lineNo,
          msg: 'Sintaks Python 2 terdeteksi: gunakan tanda kurung pada print(...).'
        });
      }
      if (/\.has_key\s*\(/.test(masked)) {
        hints.push({
          level: 'error',
          line: lineNo,
          msg: 'Method .has_key() adalah sintaks Python 2. Di Python 3 gunakan "kunci in dict".'
        });
      }

      bracketDepth = Math.max(0, depthAfter);
      prevEndedWithBackslash = endsWithBackslash;
    }

    // Whole-file checks
    if (tabIndentLines.length > 0 && spaceIndentLines.length > 0) {
      hints.push({
        level: 'warn',
        line: tabIndentLines[0],
        msg: 'File mencampur baris ber-Tab dan baris ber-spasi. Seragamkan seluruh indentasi ke 4 spasi.'
      });
    }

    if (firstSocketUseLine && !imports.socket) {
      hints.push({
        level: 'error',
        line: firstSocketUseLine,
        msg: imports.socketFrom
          ? 'Anda memakai "from socket import ...", bukan "import socket". Tambahkan "import socket" atau panggil tanpa awalan "socket.".'
          : 'Memakai modul socket tanpa "import socket".'
      });
    }

    if (firstPlatformUseLine && !imports.platform) {
      hints.push({
        level: 'error',
        line: firstPlatformUseLine,
        msg: 'Memakai platform.* tanpa "import platform".'
      });
    }

    if (firstShelveUseLine && !imports.shelve) {
      hints.push({
        level: 'error',
        line: firstShelveUseLine,
        msg: 'Memakai shelve.open() tanpa "import shelve".'
      });
    }

    for (var oc = 0; oc < openCalls.length; oc++) {
      var call = openCalls[oc];
      if (call.withBlock) {
        continue;
      }
      var closed = call.varName ? Boolean(closedVars[call.varName]) : anyCloseCall;
      if (!closed) {
        hints.push({
          level: 'warn',
          line: call.line,
          msg: 'open() dipanggil tanpa "with open(...)" atau .close(). Tutup file agar data tertulis sempurna.'
        });
      }
    }

    if (bracketDepth > 0) {
      hints.push({
        level: 'error',
        line: lines.length,
        msg: 'Ada tanda kurung (, [, atau { yang belum ditutup sampai akhir program.'
      });
    }

    var severityOrder = { error: 0, warn: 1, info: 2 };
    hints.sort(function (a, b) {
      if (a.line !== b.line) {
        return a.line - b.line;
      }
      return (severityOrder[a.level] || 9) - (severityOrder[b.level] || 9);
    });

    return hints;
  }

  // ---- Smart textarea editor helper ----

  function renderHintsInto(el, hints) {
    if (!el) {
      return;
    }
    while (el.firstChild) {
      el.removeChild(el.firstChild);
    }
    if (!hints || hints.length === 0) {
      el.setAttribute('data-state', 'ok');
      var okMsg = document.createElement('div');
      okMsg.className = 'py-hint-ok';
      okMsg.textContent = 'Tidak ada peringatan sintaks offline.';
      el.appendChild(okMsg);
      return;
    }
    var hasErr = hints.some(function (h) { return h.level === 'error'; });
    el.setAttribute('data-state', hasErr ? 'error' : 'warn');
    for (var i = 0; i < hints.length; i++) {
      var h = hints[i];
      var row = document.createElement('div');
      row.className = 'py-hint-item py-hint-' + h.level;
      var badge = document.createElement('span');
      badge.className = 'py-hint-line';
      badge.textContent = 'Baris ' + h.line;
      var text = document.createElement('span');
      text.className = 'py-hint-msg';
      text.textContent = h.msg;
      row.appendChild(badge);
      row.appendChild(document.createTextNode(': '));
      row.appendChild(text);
      el.appendChild(row);
    }
  }

  function enhanceEditor(textarea, opts) {
    if (!textarea) {
      throw new Error('enhanceEditor membutuhkan elemen textarea.');
    }
    var options = opts || {};
    var draftKey = options.draftKey || '';
    var metaEl = options.metaEl || null;
    var hintEl = options.hintEl || null;
    var onRun = typeof options.onRun === 'function' ? options.onRun : null;
    var draftDelay = typeof options.draftDelay === 'number' ? options.draftDelay : DRAFT_DEBOUNCE_MS;
    var hintDelay = typeof options.hintDelay === 'number' ? options.hintDelay : HINT_DEBOUNCE_MS;

    var draftTimer = null;
    var hintTimer = null;

    function safeReadDraft() {
      if (!draftKey) {
        return null;
      }
      try {
        return global.localStorage ? global.localStorage.getItem(draftKey) : null;
      } catch (_err) {
        return null;
      }
    }

    function safeSaveDraft(val) {
      if (!draftKey) {
        return;
      }
      try {
        if (global.localStorage) {
          global.localStorage.setItem(draftKey, val);
        }
      } catch (_err) {
        // Ignore storage quota or private mode failures.
      }
    }

    function clearDraft() {
      if (draftTimer) {
        clearTimeout(draftTimer);
        draftTimer = null;
      }
      if (!draftKey) {
        return;
      }
      try {
        if (global.localStorage) {
          global.localStorage.removeItem(draftKey);
        }
      } catch (_err) {
        // Ignore storage failures.
      }
    }

    function scheduleDraftSave() {
      if (!draftKey) {
        return;
      }
      if (draftTimer) {
        clearTimeout(draftTimer);
      }
      draftTimer = setTimeout(function () {
        draftTimer = null;
        safeSaveDraft(textarea.value);
      }, draftDelay);
    }

    function runHintCheck() {
      if (!hintEl) {
        return;
      }
      var hints = checkSyntaxHint(textarea.value, options);
      renderHintsInto(hintEl, hints);
    }

    function scheduleHintCheck() {
      if (!hintEl) {
        return;
      }
      if (hintTimer) {
        clearTimeout(hintTimer);
      }
      hintTimer = setTimeout(function () {
        hintTimer = null;
        runHintCheck();
      }, hintDelay);
    }

    function updateMeta() {
      if (!metaEl) {
        return;
      }
      var val = textarea.value || '';
      var pos = typeof textarea.selectionStart === 'number' ? textarea.selectionStart : 0;
      var before = val.slice(0, pos);
      var line = before.split('\n').length;
      var lastNl = before.lastIndexOf('\n');
      var col = (lastNl === -1 ? pos : pos - lastNl - 1) + 1;
      var totalLines = val.split('\n').length;
      metaEl.textContent = 'Baris ' + line + ' \u00b7 Kolom ' + col + ' \u00b7 ' + totalLines + ' baris';
    }

    function notifyInput() {
      updateMeta();
      scheduleDraftSave();
      scheduleHintCheck();
      try {
        if (typeof Event === 'function') {
          textarea.dispatchEvent(new Event('input', { bubbles: true }));
        }
      } catch (_err) {
        // Ignore synthetic event failure.
      }
    }

    function indentSelection(outdent) {
      var val = textarea.value;
      var start = textarea.selectionStart;
      var end = textarea.selectionEnd;

      if (!outdent && start === end) {
        textarea.value = val.slice(0, start) + '    ' + val.slice(end);
        textarea.selectionStart = start + 4;
        textarea.selectionEnd = start + 4;
        notifyInput();
        return;
      }

      var lineStart = val.lastIndexOf('\n', start > 0 ? start - 1 : 0);
      lineStart = (start === 0) ? 0 : (lineStart === -1 ? 0 : lineStart + 1);
      // Adjust end so trailing selection at column 0 of the next line does not shift that extra line
      var effectiveEnd = (end > start && val.charAt(end - 1) === '\n') ? end - 1 : end;
      var lineEnd = val.indexOf('\n', effectiveEnd);
      if (lineEnd === -1) {
        lineEnd = val.length;
      }

      var block = val.slice(lineStart, lineEnd);
      var blockLines = block.split('\n');
      var firstDelta = 0;
      var totalDelta = 0;

      for (var i = 0; i < blockLines.length; i++) {
        var ln = blockLines[i];
        if (!outdent) {
          blockLines[i] = '    ' + ln;
          if (i === 0) {
            firstDelta = 4;
          }
          totalDelta += 4;
        } else {
          var removeCount = 0;
          if (ln.charAt(0) === '\t') {
            removeCount = 1;
          } else {
            while (removeCount < 4 && ln.charAt(removeCount) === ' ') {
              removeCount += 1;
            }
          }
          blockLines[i] = ln.slice(removeCount);
          if (i === 0) {
            firstDelta = -removeCount;
          }
          totalDelta -= removeCount;
        }
      }

      var replaced = blockLines.join('\n');
      textarea.value = val.slice(0, lineStart) + replaced + val.slice(lineEnd);
      var newStart = Math.max(lineStart, start + firstDelta);
      var newEnd = Math.max(newStart, end + totalDelta);
      textarea.selectionStart = newStart;
      textarea.selectionEnd = newEnd;
      notifyInput();
    }

    function handleKeyDown(e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        if (onRun) {
          e.preventDefault();
          onRun();
        }
        return;
      }

      if (e.key === 'Tab') {
        e.preventDefault();
        indentSelection(Boolean(e.shiftKey));
        return;
      }

      if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
        var val = textarea.value;
        var start = textarea.selectionStart;
        var end = textarea.selectionEnd;
        var lineStart = val.lastIndexOf('\n', start > 0 ? start - 1 : 0);
        lineStart = (start === 0) ? 0 : (lineStart === -1 ? 0 : lineStart + 1);
        var beforeCursor = val.slice(lineStart, start);
        var indentMatch = beforeCursor.match(/^[ \t]*/);
        var indent = indentMatch ? indentMatch[0] : '';
        var codeBeforeCursor = beforeCursor.replace(/#.*$/, '').trim();
        if (codeBeforeCursor.length > 0 && codeBeforeCursor.charAt(codeBeforeCursor.length - 1) === ':') {
          indent += '    ';
        }
        e.preventDefault();
        var insertion = '\n' + indent;
        textarea.value = val.slice(0, start) + insertion + val.slice(end);
        var caret = start + insertion.length;
        textarea.selectionStart = caret;
        textarea.selectionEnd = caret;
        notifyInput();
      }
    }

    function handleInput() {
      updateMeta();
      scheduleDraftSave();
      scheduleHintCheck();
    }

    function getValue() {
      return textarea.value;
    }

    function setValue(nextVal, skipSave) {
      textarea.value = typeof nextVal === 'string' ? nextVal : String(nextVal || '');
      updateMeta();
      if (!skipSave) {
        safeSaveDraft(textarea.value);
      }
      runHintCheck();
    }

    if (options.restoreDraft !== false) {
      var saved = safeReadDraft();
      if (saved !== null) {
        textarea.value = saved;
      }
    }

    textarea.addEventListener('keydown', handleKeyDown);
    textarea.addEventListener('input', handleInput);
    textarea.addEventListener('keyup', updateMeta);
    textarea.addEventListener('click', updateMeta);
    textarea.addEventListener('focus', updateMeta);
    textarea.addEventListener('select', updateMeta);

    updateMeta();
    runHintCheck();

    return {
      getValue: getValue,
      setValue: setValue,
      indentSelection: indentSelection,
      updateMeta: updateMeta,
      clearDraft: clearDraft
    };
  }

  // ---- Line-by-line trimmed diff for "Bandingkan Kunci" ----

  function diffLines(userCode, modelCode) {
    var uNorm = typeof userCode === 'string' ? userCode.replace(/\r\n/g, '\n').replace(/\r/g, '\n') : '';
    var mNorm = typeof modelCode === 'string' ? modelCode.replace(/\r\n/g, '\n').replace(/\r/g, '\n') : '';

    if (uNorm === '' && mNorm === '') {
      return [];
    }

    var uLines = uNorm === '' ? [] : uNorm.split('\n');
    var mLines = mNorm === '' ? [] : mNorm.split('\n');
    var maxLen = Math.max(uLines.length, mLines.length);
    var rows = [];

    for (var i = 0; i < maxLen; i++) {
      var userLine = i < uLines.length ? uLines[i] : '';
      var modelLine = i < mLines.length ? mLines[i] : '';
      var uTrim = userLine.trim();
      var mTrim = modelLine.trim();
      var type;

      if (uTrim === mTrim) {
        type = 'ok';
      } else if (i >= mLines.length || (uTrim !== '' && mTrim === '')) {
        type = 'extra';
      } else {
        type = 'miss';
      }

      rows.push({
        lineNo: i + 1,
        type: type,
        userLine: userLine,
        modelLine: modelLine
      });
    }

    return rows;
  }

  global.PyRunner = {
    isReady: isReady,
    isLoading: isLoading,
    load: load,
    preload: load,
    run: run,
    checkSyntaxHint: checkSyntaxHint,
    enhanceEditor: enhanceEditor,
    diffLines: diffLines
  };
})(typeof window !== 'undefined' ? window : this);
