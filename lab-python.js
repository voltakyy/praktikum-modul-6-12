/* =====================================================================
 * Lab Python (#python) + Embedded Meja Kode (Praktikum M6-M10)
 * + Quick Search Dialog (Ctrl+K / Cmd+K)
 * Menggunakan window.PyRunner (lazy-load saat Jalankan ditekan).
 * ===================================================================== */
(function () {
  'use strict';

  var DEFAULT_PRESETS = [
    {
      id: 'koleksi-17-19',
      label: 'Koleksi: list, tuple, dictionary',
      code: [
        '# Program 17-19: baca dan ubah koleksi',
        'N = [4, "yes", -21, 44, "aduh"]',
        'B = (4, "yes", -21, 44, "aduh")',
        'H = {1: "Sun", 2: "Mon", 3: "Tue", 4: "Wed", 5: "Thu", 6: "Fri"}',
        '',
        'N[1] = "no"',
        'print("List :", N)',
        'print("Tuple:", B)',
        'print("H[3] :", H[3])'
      ].join('\n'),
      stdin: '',
      socketInputs: ''
    },
    {
      id: 'kosong',
      label: 'Kosong (mulai dari nol)',
      code: '# Tulis kode Python kamu di sini\nprint("Halo, Praktikum Python!")\n',
      stdin: '',
      socketInputs: ''
    }
  ];

  var INLINE_DESKS = [
    {
      articleId: 'm6-5',
      module: 6,
      eyebrow: 'Praktikum · Modul 06',
      subtitle: 'Coba ubah NIM atau nama fiktif, lalu bandingkan hasilnya dengan contoh operasi di bawah.',
      label: 'Aktivitas 3 · Operator',
      code: [
        '# Aktivitas 3: gunakan data latihan',
        'Nama = "Rani Contoh"',
        'StudentID = "A001234251"',
        '',
        'x = "1" + StudentID[7:]',
        'a = int(x)',
        'b = len(Nama)',
        'c = 12.5',
        '',
        'print("a =", a, "| b =", b, "| c =", c)',
        'print("a / b  =", a / b)',
        'print("a // b =", a // b)',
        'print("a % b  =", a % b)',
        'print("c > b  =", c > b, type(c > b))'
      ].join('\n'),
      stdin: '',
      socketInputs: ''
    },
    {
      articleId: 'm7-4',
      module: 7,
      eyebrow: 'Praktikum · Modul 07',
      subtitle: 'Uji batas 3 kesempatan kata sandi dengan mengubah masukan di panel Masukan program input().',
      label: 'Aktivitas 2 · Batas 3 kesempatan',
      code: [
        '# Aktivitas 2: batas 3 kesempatan',
        'nama = "Rizky"',
        'percobaan = 0',
        'berhasil = False',
        '',
        'while percobaan < 3 and not berhasil:',
        '    sandi = input("Kata sandi: ")',
        '    percobaan = percobaan + 1',
        '    if sandi == nama:',
        '        print("Anda telah berhasil masuk")',
        '        berhasil = True',
        '    elif percobaan < 3:',
        '        print("Maaf, Anda memasukkan kata sandi yang salah.")',
        '    else:',
        '        print("Anda telah mencoba 3 kali. Akses Anda ditolak.")'
      ].join('\n'),
      stdin: 'salah1\nRizky',
      socketInputs: ''
    },
    {
      articleId: 'm8-4',
      module: 8,
      eyebrow: 'Praktikum · Modul 08',
      subtitle: 'Uji keempat cara pemanggilan fungsi konversiSuhu() dan perhatikan nilai bawaan parameter.',
      label: 'Aktivitas 2 · konversiSuhu()',
      code: [
        '# Aktivitas 2: fungsi konversi suhu',
        'def konversiSuhu(C=0, F=None):',
        '    if F is None:',
        '        hasil = (C * 9 / 5) + 32',
        '        print(C, "C =", hasil, "F")',
        '    else:',
        '        hasil = (F - 32) * 5 / 9',
        '        print(F, "F =", hasil, "C")',
        '',
        'konversiSuhu(C=40)',
        'konversiSuhu(F=95)',
        'konversiSuhu(30)',
        'konversiSuhu()'
      ].join('\n'),
      stdin: '',
      socketInputs: ''
    },
    {
      articleId: 'm9-3',
      module: 9,
      eyebrow: 'Praktikum · Modul 09',
      subtitle: 'Jalankan kode untuk membuat berkas virtual, membacanya ulang, dan memeriksa isinya di Terminal.',
      label: 'Aktivitas 1-2 · Berkas teks',
      code: [
        '# Aktivitas 1 & 2: tulis lalu baca kembali berkas teks',
        'NIM = "L200260089"',
        'TanggalLahir = "24-11-2008"',
        'Nama = "Muhammad Rizky Prasetya"',
        'Kota = "Boyolali"',
        '',
        'with open(NIM, "w") as f:',
        '    f.write(NIM + "\\n")',
        '    f.write(TanggalLahir + "\\n")',
        '    f.write(Nama + "\\n")',
        '',
        'with open(NIM, "r") as f:',
        '    baris = [b.strip() for b in f.readlines()]',
        '',
        'dd, mm, yyyy = baris[1].split("-")',
        'print(baris[2])',
        'print(Kota + ", " + mm + "/" + dd + "/" + yyyy)',
        'print(baris[0])'
      ].join('\n'),
      stdin: '',
      socketInputs: ''
    },
    {
      articleId: 'm10-3',
      module: 10,
      eyebrow: 'Praktikum · Modul 10',
      subtitle: 'Uji logika Server TCP di simulasi lokal. Buka panel Masukan program input() untuk mengubah perintah klien.',
      label: 'Aktivitas 1 · Server TCP',
      code: [
        '# Aktivitas 1: Server TCP data pribadi (simulasi di browser)',
        'import socket',
        '',
        'info = {',
        '    "nama": "Muhammad Rizky Prasetya",',
        '    "NIM": "L200260089",',
        '    "kelas": "B"',
        '}',
        '',
        's = socket.socket(socket.AF_INET, socket.SOCK_STREAM)',
        's.bind(("", 50003))',
        's.listen(5)',
        'comm, addr = s.accept()',
        '',
        'while True:',
        '    data = comm.recv(1024).decode().strip()',
        '    if data == "exit":',
        '        comm.send("Siap!!".encode())',
        '        break',
        '    elif data in info:',
        '        comm.send(info[data].encode())',
        '    else:',
        '        comm.send("Maaf, perintah tidak dipahami.".encode())',
        '',
        'comm.close()',
        's.close()'
      ].join('\n'),
      stdin: '',
      socketInputs: 'nama\nNIM\nexit'
    }
  ];

  var uidCounter = 0;

  function esc(v) {
    return String(v == null ? '' : v)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function readStorage(k, fallback) {
    try {
      var val = localStorage.getItem(k);
      return val === null ? fallback : val;
    } catch {
      return fallback;
    }
  }

  function writeStorage(k, v) {
    try {
      localStorage.setItem(k, String(v));
    } catch {
      // Ignore storage errors
    }
  }

  function showNotice(msg) {
    var note = document.querySelector('.notice');
    if (!note) return;
    note.hidden = false;
    note.textContent = msg;
    clearTimeout(showNotice._t);
    showNotice._t = setTimeout(function () { note.hidden = true; }, 2200);
  }

  function countLines(str) {
    return str ? str.split('\n').length : 1;
  }

  function updateGutter(ta, gutter, lineMeta) {
    if (!ta || !gutter) return;
    var n = countLines(ta.value);
    var arr = [];
    for (var i = 1; i <= n; i++) arr.push(i);
    gutter.textContent = arr.join('\n');
    if (lineMeta) lineMeta.textContent = n + ' baris';
  }

  function renderHints(hintBox, code) {
    if (!hintBox || !window.PyRunner || typeof window.PyRunner.checkSyntaxHint !== 'function') return;
    var hints = window.PyRunner.checkSyntaxHint(code);
    if (!hints || !hints.length) {
      hintBox.hidden = true;
      hintBox.innerHTML = '';
      return;
    }
    hintBox.hidden = false;
    hintBox.innerHTML = hints.slice(0, 5).map(function (h) {
      return '<div class="lp-hint-item' + (h.level === 'error' ? ' is-error' : '') + '">' +
        '<strong>Baris ' + esc(h.line) + ':</strong> ' + esc(h.msg) +
      '</div>';
    }).join('');
  }

  function renderStatus(el, mode, title, detail) {
    if (!el) return;
    el.className = 'lp-status' + (mode ? ' is-' + mode : '');
    el.innerHTML =
      '<span class="lp-status-dot" aria-hidden="true"></span>' +
      '<div><strong>' + esc(title) + '</strong><span>' + esc(detail) + '</span></div>';
  }

  function renderTerminal(termEl, res) {
    if (!termEl) return '';
    if (!res) {
      termEl.innerHTML = '<span class="lp-term-placeholder">&gt; Keluaran program akan muncul di sini.</span>';
      return '';
    }

    var parts = [];
    var plainParts = [];

    if (res.stdout) {
      parts.push(esc(res.stdout));
      plainParts.push(res.stdout);
    }

    if (res.stderr) {
      parts.push('<span class="lp-term-err">' + esc(res.stderr) + '</span>');
      plainParts.push(res.stderr);
    } else if (!res.ok && (res.errorType || res.errorMsg)) {
      var errLine = (res.errorLine ? 'Baris ' + res.errorLine + ' · ' : '') +
        (res.errorType || 'Error') + ': ' + (res.errorMsg || '');
      parts.push('<span class="lp-term-err">' + esc(errLine) + '</span>');
      plainParts.push(errLine);
    }

    if (res.errorHint) {
      parts.push('<span class="lp-term-warn">Petunjuk: ' + esc(res.errorHint) + '</span>');
      plainParts.push('Petunjuk: ' + res.errorHint);
    }

    if (Array.isArray(res.socketLog) && res.socketLog.length) {
      var sockTxt = '--- Log Soket (Simulasi Modul 10) ---\n' + res.socketLog.join('\n');
      parts.push('<span class="lp-term-meta">' + esc(sockTxt) + '</span>');
      plainParts.push(sockTxt);
    }

    if (Array.isArray(res.socketIssues) && res.socketIssues.length) {
      var issTxt = 'Peringatan Soket:\n- ' + res.socketIssues.join('\n- ');
      parts.push('<span class="lp-term-warn">' + esc(issTxt) + '</span>');
      plainParts.push(issTxt);
    }

    if (Array.isArray(res.files) && res.files.length) {
      var fileLines = res.files.map(function (f) {
        if (f.kind === 'shelve' && f.shelveData) {
          return f.name + ' (shelve): ' + JSON.stringify(f.shelveData);
        }
        return f.name + ' (' + f.size + ' byte):\n' + (f.content || f.preview || '');
      });
      var fTxt = '--- Berkas Virtual (Modul 9) ---\n' + fileLines.join('\n\n');
      parts.push('<span class="lp-term-meta">' + esc(fTxt) + '</span>');
      plainParts.push(fTxt);
    }

    if (!parts.length) {
      parts.push('<span class="lp-term-ok">(Program selesai tanpa keluaran teks.)</span>');
      plainParts.push('(Program selesai tanpa keluaran teks.)');
    }

    termEl.innerHTML = parts.join('\n');
    return plainParts.join('\n\n');
  }

  function getFullPresets() {
    var list = DEFAULT_PRESETS.slice();
    var h1 = window.H1_DATA;
    if (h1 && Array.isArray(h1.PATTERNS)) {
      h1.PATTERNS.forEach(function (p) {
        list.push({
          id: p.id,
          label: 'M' + p.module + ': ' + p.title,
          code: p.code || '',
          stdin: p.stdin ? String(p.stdin) : '',
          socketInputs: Array.isArray(p.socketInputs) ? p.socketInputs.join('\n') : (p.socketInputs || '')
        });
      });
    }
    return list;
  }

  /* ---------- Reusable Meja kode Factory ---------- */
  function createDesk(mountEl, opts) {
    if (!mountEl) return null;
    var uid = 'lp-' + (++uidCounter);
    var presets = opts.presets || null;
    var initialLabel = opts.label || (presets ? presets[0].label : 'Latihan');
    var defaultCode = opts.code != null ? opts.code : (presets ? presets[0].code : '');
    var defaultStdin = opts.stdin != null ? opts.stdin : (presets ? presets[0].stdin : '');
    var defaultSock = opts.socketInputs != null ? opts.socketInputs : (presets ? presets[0].socketInputs : '');
    var keyBase = opts.storageKey || ('pp-desk-' + uid);
    var draftKey = keyBase + '-code';
    var stdinKey = keyBase + '-stdin';
    var sockKey = keyBase + '-sock';
    var presetKey = keyBase + '-preset';

    var activePreset = presets
      ? (presets.find(function (p) { return p.id === readStorage(presetKey, presets[0].id); }) || presets[0])
      : null;

    var startCode = readStorage(draftKey, activePreset ? activePreset.code : defaultCode);
    var startStdin = readStorage(stdinKey, activePreset ? activePreset.stdin : defaultStdin);
    var startSock = readStorage(sockKey, activePreset ? activePreset.socketInputs : defaultSock);
    var startLabel = activePreset ? activePreset.label : initialLabel;

    var headRightHtml = presets
      ? '<div class="lp-preset-bar">' +
          '<select class="lp-select" data-lp="preset" aria-label="Pilih contoh program">' +
          presets.map(function (p) {
            return '<option value="' + esc(p.id) + '"' + (p.id === activePreset.id ? ' selected' : '') + '>' + esc(p.label) + '</option>';
          }).join('') +
          '</select>' +
          '<button type="button" class="lp-btn" data-lp="load">Muat contoh</button>' +
        '</div>'
      : '<button type="button" class="lp-btn" data-lp="restore">Pulihkan contoh</button>';

    var footnoteHtml = opts.showFootnote
      ? '<div class="lp-footnote"><strong>Eksekusi lokal.</strong> Kode tetap di perangkat. Draf bertahan saat pindah materi. Berkas bersifat sementara; simulasi soket berjalan di memori browser.</div>'
      : '';

    mountEl.innerHTML =
      '<div class="lp-desk">' +
        '<div class="lp-desk-head">' +
          '<div class="lp-desk-title">' +
            '<span class="lp-desk-icon" aria-hidden="true">&lt;/&gt;</span>' +
            '<div><strong>Meja kode</strong><small data-lp="meta">' +
              (window.PyRunner && window.PyRunner.isReady() ? 'Python 3 (Pyodide) · siap di browser' : 'Python 3 (Pyodide) · lokal') +
            '</small></div>' +
          '</div>' +
          headRightHtml +
        '</div>' +

        '<div class="lp-grid">' +
          '<div class="lp-pane">' +
            '<div class="lp-pane-head">' +
              '<span class="lp-pane-label">Editor <span class="lp-file-pill">main.py</span></span>' +
              '<span class="lp-indent-meta">4 spasi</span>' +
            '</div>' +

            '<div class="lp-editor-box">' +
              '<div class="lp-editor-scroll">' +
                '<pre class="lp-gutter" data-lp="gutter" aria-hidden="true">1</pre>' +
                '<textarea class="lp-textarea" data-lp="code" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Editor kode Python"></textarea>' +
              '</div>' +
              '<div class="lp-editor-foot">' +
                '<span data-lp="label">' + esc(startLabel) + '</span>' +
                '<span data-lp="lines">1 baris</span>' +
              '</div>' +
            '</div>' +

            '<details class="lp-stdin-details"' + (startStdin || startSock ? ' open' : '') + '>' +
              '<summary><span>Masukan program <code>input()</code></span><small>Opsional · stdin &amp; soket</small></summary>' +
              '<div class="lp-stdin-body">' +
                '<label>Stdin (1 baris per pemanggilan input())' +
                  '<textarea data-lp="stdin" placeholder="Contoh:\nMuhammad Rizky\nL200260089"></textarea>' +
                '</label>' +
                '<label>Perintah klien soket (khusus Modul 10, 1 perintah per baris)' +
                  '<textarea data-lp="sock" placeholder="Contoh:\nnama\nNIM\nexit"></textarea>' +
                '</label>' +
              '</div>' +
            '</details>' +

            '<div class="lp-actions">' +
              '<button type="button" class="lp-btn lp-btn-primary" data-lp="run">Jalankan</button>' +
              '<button type="button" class="lp-btn lp-btn-soft" data-lp="stop" disabled>Hentikan</button>' +
              '<span class="lp-shortcut"><kbd class="lp-kbd">Ctrl</kbd> / <kbd class="lp-kbd">Cmd</kbd> + <kbd class="lp-kbd">Enter</kbd></span>' +
            '</div>' +
            footnoteHtml +
          '</div>' +

          '<div class="lp-pane">' +
            '<div class="lp-pane-head">' +
              '<span class="lp-pane-label"><svg class="ic" aria-hidden="true"><use href="#i-terminal"/></svg>Terminal</span>' +
              '<button type="button" class="lp-btn lp-btn-soft" data-lp="copy">Salin</button>' +
            '</div>' +
            '<div class="lp-terminal" data-lp="term" role="log" aria-live="polite"><span class="lp-term-placeholder">&gt; Keluaran program akan muncul di sini.</span></div>' +
            '<div class="lp-status" data-lp="status"><span class="lp-status-dot" aria-hidden="true"></span><div><strong>Belum dijalankan</strong><span>Tekan Jalankan untuk memulai.</span></div></div>' +
          '</div>' +
        '</div>' +

        '<div class="lp-hints" data-lp="hints" hidden></div>' +
      '</div>';

    var q = function (name) { return mountEl.querySelector('[data-lp="' + name + '"]'); };
    var ta = q('code');
    var gutter = q('gutter');
    var lineMeta = q('lines');
    var labelEl = q('label');
    var stdinEl = q('stdin');
    var sockEl = q('sock');
    var runBtn = q('run');
    var stopBtn = q('stop');
    var copyBtn = q('copy');
    var termEl = q('term');
    var statusEl = q('status');
    var metaEl = q('meta');
    var hintBox = q('hints');
    var presetSel = q('preset');
    var loadBtn = q('load');
    var restoreBtn = q('restore');

    var runToken = 0;
    var lastOutputText = '';
    var editorCtrl = null;
    var hintTimer = null;

    ta.value = startCode;
    stdinEl.value = startStdin;
    sockEl.value = startSock;
    updateGutter(ta, gutter, lineMeta);
    renderHints(hintBox, ta.value);

    ta.addEventListener('scroll', function () { gutter.scrollTop = ta.scrollTop; });
    ta.addEventListener('input', function () {
      updateGutter(ta, gutter, lineMeta);
      writeStorage(draftKey, ta.value);
      clearTimeout(hintTimer);
      hintTimer = setTimeout(function () { renderHints(hintBox, ta.value); }, 350);
    });
    stdinEl.addEventListener('input', function () { writeStorage(stdinKey, stdinEl.value); });
    sockEl.addEventListener('input', function () { writeStorage(sockKey, sockEl.value); });

    async function executeCode() {
      var runner = window.PyRunner;
      if (!runner) {
        renderStatus(statusEl, 'err', 'Mesin Python belum termuat', 'Coba muat ulang halaman.');
        return;
      }
      var myToken = ++runToken;
      var code = ta.value;
      var sockArr = sockEl.value.split(/\r?\n/).map(function (s) { return s.trimEnd(); }).filter(Boolean);

      runBtn.disabled = true;
      stopBtn.disabled = false;
      renderStatus(statusEl, 'loading', runner.isReady() ? 'Menjalankan kode...' : 'Memuat Python 3...', runner.isReady() ? 'Menunggu keluaran program.' : 'Unduhan pertama kali per sesi (Pyodide).');
      if (metaEl && !runner.isReady()) metaEl.textContent = 'Python 3 (Pyodide) · mengunduh...';

      try {
        var res = await runner.run(code, {
          stdin: stdinEl.value,
          socketInputs: sockArr,
          timeoutMs: 8000,
          onStatus: function (msg) {
            if (myToken !== runToken) return;
            renderStatus(statusEl, 'loading', 'Menyiapkan Python...', msg);
          }
        });
        if (myToken !== runToken) return;
        if (metaEl && runner.isReady()) metaEl.textContent = 'Python 3 (Pyodide) · siap di browser';
        lastOutputText = renderTerminal(termEl, res);
        renderHints(hintBox, code);

        if (res.offlineOnly) {
          renderStatus(statusEl, 'err', 'Gagal memuat Pyodide', 'Periksa koneksi internet untuk menjalankan kode.');
        } else if (res.ok) {
          renderStatus(statusEl, 'ok', 'Selesai tanpa error', 'Waktu eksekusi: ' + Math.round(res.durationMs || 0) + ' ms.');
        } else {
          renderStatus(statusEl, 'err', res.errorType || 'Terjadi error', res.errorHint || res.errorMsg || 'Periksa keluaran di Terminal.');
        }
      } catch (err) {
        if (myToken !== runToken) return;
        lastOutputText = renderTerminal(termEl, { ok: false, errorType: 'Error', errorMsg: err && err.message ? err.message : String(err) });
        renderStatus(statusEl, 'err', 'Gagal menjalankan', err && err.message ? err.message : 'Kesalahan tidak diketahui.');
      } finally {
        if (myToken === runToken) {
          runBtn.disabled = false;
          stopBtn.disabled = true;
        }
      }
    }

    if (window.PyRunner && typeof window.PyRunner.enhanceEditor === 'function') {
      editorCtrl = window.PyRunner.enhanceEditor(ta, { draftKey: draftKey, onRun: executeCode });
    }

    runBtn.addEventListener('click', executeCode);
    stopBtn.addEventListener('click', function () {
      runToken++;
      runBtn.disabled = false;
      stopBtn.disabled = true;
      renderStatus(statusEl, '', 'Dihentikan', 'Hasil proses yang sedang berjalan diabaikan.');
    });

    function applyValues(code, stdin, sock, lbl) {
      if (editorCtrl && typeof editorCtrl.setValue === 'function') editorCtrl.setValue(code);
      else ta.value = code;
      stdinEl.value = stdin || '';
      sockEl.value = sock || '';
      labelEl.textContent = lbl;
      writeStorage(draftKey, ta.value);
      writeStorage(stdinKey, stdinEl.value);
      writeStorage(sockKey, sockEl.value);
      updateGutter(ta, gutter, lineMeta);
      renderHints(hintBox, ta.value);
      lastOutputText = renderTerminal(termEl, null);
      renderStatus(statusEl, '', 'Contoh dimuat', 'Tekan Jalankan untuk memulai.');
    }

    if (loadBtn && presetSel) {
      loadBtn.addEventListener('click', function () {
        var chosen = presets.find(function (p) { return p.id === presetSel.value; });
        if (!chosen) return;
        writeStorage(presetKey, chosen.id);
        applyValues(chosen.code, chosen.stdin, chosen.socketInputs, chosen.label);
        showNotice('Contoh "' + chosen.label + '" dimuat.');
      });
    }

    if (restoreBtn) {
      restoreBtn.addEventListener('click', function () {
        applyValues(defaultCode, defaultStdin, defaultSock, initialLabel);
        showNotice('Contoh "' + initialLabel + '" dipulihkan.');
      });
    }

    copyBtn.addEventListener('click', function () {
      if (!lastOutputText) {
        showNotice('Belum ada keluaran terminal untuk disalin.');
        return;
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(lastOutputText).then(
          function () { showNotice('Keluaran terminal disalin.'); },
          function () { showNotice('Gagal menyalin keluaran.'); }
        );
      } else {
        showNotice('Clipboard tidak didukung di browser ini.');
      }
    });

    return { applyValues: applyValues, run: executeCode };
  }

  /* ---------- Standalone #python page ---------- */
  var pythonBuilt = false;
  function buildPythonPage() {
    var root = document.getElementById('python');
    if (!root || pythonBuilt) return;
    pythonBuilt = true;

    root.innerHTML =
      '<div class="lp-hero">' +
        '<div class="lp-hero-copy">' +
          '<div class="lp-eyebrow"><span class="lp-eyebrow-dot" aria-hidden="true"></span><span>Ruang Praktikum · Modul 06-10</span></div>' +
          '<h1>Lab Python</h1>' +
          '<p>Tulis kode, jalankan, dan baca hasilnya di satu meja kerja. Mulai dari contoh, atau pakai programmu sendiri.</p>' +
        '</div>' +
        '<div class="lp-hero-badge">' +
          '<svg class="ic" aria-hidden="true"><use href="#i-terminal"/></svg>' +
          '<span>Python<br>di browser</span>' +
        '</div>' +
      '</div>' +
      '<div id="lp-main-mount"></div>';

    createDesk(document.getElementById('lp-main-mount'), {
      presets: getFullPresets(),
      storageKey: 'pp-lab-python',
      showFootnote: false
    });
  }

  /* ---------- Embedded Meja kode on all 5 Praktikum pages ---------- */
  function injectInlineDesks() {
    INLINE_DESKS.forEach(function (cfg) {
      var art = document.getElementById(cfg.articleId);
      if (!art || art.querySelector('.lp-inline-desk')) return;
      var titleEl = art.querySelector('.title');
      if (!titleEl) return;

      var wrap = document.createElement('section');
      wrap.className = 'lp-inline-desk';
      wrap.innerHTML =
        '<div class="lp-inline-head">' +
          '<div class="lp-inline-eyebrow"><span class="lp-inline-dot" aria-hidden="true"></span>' + esc(cfg.eyebrow) + '</div>' +
          '<h2>Coba kode di sini</h2>' +
          '<p>' + esc(cfg.subtitle) + '</p>' +
        '</div>' +
        '<div class="lp-inline-mount"></div>';

      titleEl.insertAdjacentElement('afterend', wrap);
      createDesk(wrap.querySelector('.lp-inline-mount'), {
        label: cfg.label,
        code: cfg.code,
        stdin: cfg.stdin,
        socketInputs: cfg.socketInputs,
        storageKey: 'pp-desk-' + cfg.articleId,
        showFootnote: true
      });
    });
  }

  /* ---------- Global Search Dialog (Cari · Ctrl+K / Cmd+K) ---------- */
  var searchDialog = null;
  var searchItems = null;

  function collectSearchItems() {
    if (searchItems) return searchItems;
    var items = [];
    document.querySelectorAll('main > article').forEach(function (art) {
      var id = art.id;
      var h1 = art.querySelector('h1');
      var m = id.match(/^m(\d+)-/);
      var mod = m ? 'Modul ' + m[1].padStart(2, '0') : 'Materi';
      var kind = art.classList.contains('reading') ? 'Materi' : 'Latihan';
      var title = h1 ? h1.textContent.trim() : id;
      items.push({
        href: '#' + id,
        badge: mod + ' · ' + kind,
        title: title,
        q: (mod + ' ' + kind + ' ' + title + ' ' + art.textContent.slice(0, 600)).toLowerCase()
      });
    });

    items.push({ href: '#python', badge: 'Compiler', title: 'Lab Python (Meja kode di browser)', q: 'lab python compiler sandbox editor terminal jalankan' });
    items.push({ href: '#h1', badge: 'Siap H-1', title: 'Peta H-1 & Roadmap 24 Jam', q: 'siap h-1 roadmap ujian tertutup checklist' });
    items.push({ href: '#h1/ujian', badge: 'Siap H-1', title: 'Mode Ujian Tertutup (Timer)', q: 'ujian tertutup simulasi timer closed book' });

    var h1 = window.H1_DATA;
    if (h1) {
      (h1.PATTERNS || []).forEach(function (p) {
        items.push({
          href: '#h1/pola',
          badge: 'M' + p.module + ' · Pola Wajib',
          title: p.title,
          q: ('m' + p.module + ' pola ' + p.title + ' ' + (p.summary || '')).toLowerCase()
        });
      });
      (h1.CODING_BANK || []).forEach(function (c) {
        items.push({
          href: '#h1/coding/' + c.id,
          badge: 'M' + c.module + ' · Live Coding',
          title: c.title,
          q: ('m' + c.module + ' coding ' + c.title + ' ' + (c.prompt || '')).toLowerCase()
        });
      });
      (h1.DEBUG_DRILLS || []).forEach(function (d) {
        items.push({
          href: '#h1/debug',
          badge: 'M' + d.module + ' · Cari Bug',
          title: d.title,
          q: ('m' + d.module + ' debug bug ' + d.title + ' ' + (d.symptom || '')).toLowerCase()
        });
      });
    }

    searchItems = items;
    return items;
  }

  function ensureSearchDialog() {
    if (searchDialog) return searchDialog;
    searchDialog = document.createElement('dialog');
    searchDialog.className = 'lp-search-dialog';
    searchDialog.setAttribute('aria-label', 'Cari materi dan latihan');
    searchDialog.innerHTML =
      '<div class="lp-search-head">' +
        '<svg class="ic" aria-hidden="true"><use href="#i-search"/></svg>' +
        '<input type="search" id="lp-search-input" placeholder="Cari materi, modul, pola, bug, atau Lab Python..." autocomplete="off">' +
        '<button type="button" class="lp-btn lp-btn-soft" id="lp-search-close">Tutup</button>' +
      '</div>' +
      '<div class="lp-search-results" id="lp-search-results"></div>';
    document.body.appendChild(searchDialog);

    var input = searchDialog.querySelector('#lp-search-input');
    var resultsEl = searchDialog.querySelector('#lp-search-results');
    var closeBtn = searchDialog.querySelector('#lp-search-close');

    function render(query) {
      var q = String(query || '').trim().toLowerCase();
      var all = collectSearchItems();
      var matched = q ? all.filter(function (it) { return it.q.indexOf(q) !== -1; }) : all.slice(0, 12);
      if (!matched.length) {
        resultsEl.innerHTML = '<p class="lp-search-empty">Tidak ditemukan hasil untuk "' + esc(query) + '".</p>';
        return;
      }
      resultsEl.innerHTML = matched.slice(0, 18).map(function (it) {
        return '<a href="' + esc(it.href) + '">' +
          '<small>' + esc(it.badge) + '</small>' +
          '<strong>' + esc(it.title) + '</strong>' +
        '</a>';
      }).join('');
    }

    input.addEventListener('input', function () { render(input.value); });
    closeBtn.addEventListener('click', function () { searchDialog.close(); });
    searchDialog.addEventListener('click', function (e) {
      if (e.target === searchDialog || e.target.closest('a')) searchDialog.close();
    });

    searchDialog._render = render;
    searchDialog._input = input;
    return searchDialog;
  }

  function openSearch() {
    var dlg = ensureSearchDialog();
    dlg._render('');
    dlg._input.value = '';
    if (!dlg.open) dlg.showModal();
    setTimeout(function () { dlg._input.focus(); }, 20);
  }

  function bindGlobalSearch() {
    var btn = document.getElementById('open-search');
    if (btn) btn.addEventListener('click', openSearch);
    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openSearch();
      }
    });
  }

  function onRoute(ev) {
    var id = ev && ev.detail && ev.detail.id;
    if (id === 'python' || location.hash === '#python' || location.hash.startsWith('#python/')) {
      buildPythonPage();
    }
  }

  window.LabPython = { createDesk: createDesk, openSearch: openSearch };
  window.addEventListener('pp:route', onRoute);

  function boot() {
    injectInlineDesks();
    bindGlobalSearch();
    if (location.hash === '#python' || location.hash.startsWith('#python/')) {
      buildPythonPage();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
