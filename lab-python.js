/* =====================================================================
 * Lab Python (#python) - Meja Kerja Interaktif Pyodide v0.27.3
 * Menggunakan window.PyRunner (lazy-load saat Jalankan ditekan).
 * ===================================================================== */
(function () {
  'use strict';

  var DRAFT_KEY = 'pp-lab-python-code';
  var STDIN_KEY = 'pp-lab-python-stdin';
  var SOCK_KEY = 'pp-lab-python-sock';
  var PRESET_KEY = 'pp-lab-python-preset';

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

  var rendered = false;
  var runToken = 0;
  var editorCtrl = null;
  var lastOutputText = '';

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
      // Ignore storage failures
    }
  }

  function getPresets() {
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

  function showNotice(msg) {
    var note = document.querySelector('.notice');
    if (!note) return;
    note.hidden = false;
    note.textContent = msg;
    clearTimeout(showNotice._t);
    showNotice._t = setTimeout(function () { note.hidden = true; }, 2200);
  }

  function countLines(str) {
    if (!str) return 1;
    return str.split('\n').length;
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
    if (!termEl) return;
    if (!res) {
      lastOutputText = '';
      termEl.innerHTML = '<span class="lp-term-placeholder">&gt; Keluaran program akan muncul di sini.</span>';
      return;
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

    lastOutputText = plainParts.join('\n\n');
    termEl.innerHTML = parts.join('\n');
  }

  function buildUI() {
    var root = document.getElementById('python');
    if (!root || rendered) return;
    rendered = true;

    var presets = getPresets();
    var savedPresetId = readStorage(PRESET_KEY, presets[0].id);
    var activePreset = presets.find(function (p) { return p.id === savedPresetId; }) || presets[0];
    var initialCode = readStorage(DRAFT_KEY, activePreset.code);
    var initialStdin = readStorage(STDIN_KEY, activePreset.stdin);
    var initialSock = readStorage(SOCK_KEY, activePreset.socketInputs);

    var optionsHtml = presets.map(function (p) {
      return '<option value="' + esc(p.id) + '"' + (p.id === activePreset.id ? ' selected' : '') + '>' + esc(p.label) + '</option>';
    }).join('');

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

      '<div class="lp-desk">' +
        '<div class="lp-desk-head">' +
          '<div class="lp-desk-title">' +
            '<span class="lp-desk-icon" aria-hidden="true">&lt;/&gt;</span>' +
            '<div><strong>Meja kode</strong><small id="lp-runtime-meta">Python 3 (Pyodide) · lazy-load</small></div>' +
          '</div>' +
          '<div class="lp-preset-bar">' +
            '<select id="lp-preset" class="lp-select" aria-label="Pilih contoh program">' + optionsHtml + '</select>' +
            '<button type="button" id="lp-load-preset" class="lp-btn">Muat contoh</button>' +
          '</div>' +
        '</div>' +

        '<div class="lp-grid">' +
          '<div class="lp-pane">' +
            '<div class="lp-pane-head">' +
              '<span class="lp-pane-label">Editor <span class="lp-file-pill">main.py</span></span>' +
              '<span class="lp-indent-meta">4 spasi</span>' +
            '</div>' +

            '<div class="lp-editor-box">' +
              '<div class="lp-editor-scroll">' +
                '<pre id="lp-gutter" class="lp-gutter" aria-hidden="true">1</pre>' +
                '<textarea id="lp-code" class="lp-textarea" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Editor kode Python"></textarea>' +
              '</div>' +
              '<div class="lp-editor-foot">' +
                '<span id="lp-preset-label">' + esc(activePreset.label) + '</span>' +
                '<span id="lp-line-count">1 baris</span>' +
              '</div>' +
            '</div>' +

            '<details class="lp-stdin-details" id="lp-stdin-wrap">' +
              '<summary><span>Masukan program <code>input()</code></span><small>Opsional · stdin &amp; soket</small></summary>' +
              '<div class="lp-stdin-body">' +
                '<label>Stdin (1 baris per pemanggilan input())' +
                  '<textarea id="lp-stdin" placeholder="Contoh:\nMuhammad Rizky\nL200260089"></textarea>' +
                '</label>' +
                '<label>Perintah klien soket (khusus Modul 10, 1 perintah per baris)' +
                  '<textarea id="lp-sock" placeholder="Contoh:\nnama\nNIM\nexit"></textarea>' +
                '</label>' +
              '</div>' +
            '</details>' +

            '<div class="lp-actions">' +
              '<button type="button" id="lp-run" class="lp-btn lp-btn-primary">Jalankan</button>' +
              '<button type="button" id="lp-stop" class="lp-btn lp-btn-soft" disabled>Hentikan</button>' +
              '<span class="lp-shortcut"><kbd class="lp-kbd">Ctrl</kbd> / <kbd class="lp-kbd">Cmd</kbd> + <kbd class="lp-kbd">Enter</kbd></span>' +
            '</div>' +
          '</div>' +

          '<div class="lp-pane">' +
            '<div class="lp-pane-head">' +
              '<span class="lp-pane-label"><svg class="ic" aria-hidden="true"><use href="#i-terminal"/></svg>Terminal</span>' +
              '<button type="button" id="lp-copy" class="lp-btn lp-btn-soft">Salin</button>' +
            '</div>' +
            '<div id="lp-term" class="lp-terminal" role="log" aria-live="polite"><span class="lp-term-placeholder">&gt; Keluaran program akan muncul di sini.</span></div>' +
            '<div id="lp-status" class="lp-status"><span class="lp-status-dot" aria-hidden="true"></span><div><strong>Belum dijalankan</strong><span>Tekan Jalankan untuk memulai.</span></div></div>' +
          '</div>' +
        '</div>' +

        '<div id="lp-hints" class="lp-hints" hidden></div>' +
      '</div>';

    var ta = document.getElementById('lp-code');
    var gutter = document.getElementById('lp-gutter');
    var lineCountEl = document.getElementById('lp-line-count');
    var presetSel = document.getElementById('lp-preset');
    var presetLabelEl = document.getElementById('lp-preset-label');
    var loadBtn = document.getElementById('lp-load-preset');
    var stdinEl = document.getElementById('lp-stdin');
    var sockEl = document.getElementById('lp-sock');
    var runBtn = document.getElementById('lp-run');
    var stopBtn = document.getElementById('lp-stop');
    var copyBtn = document.getElementById('lp-copy');
    var termEl = document.getElementById('lp-term');
    var statusEl = document.getElementById('lp-status');
    var metaEl = document.getElementById('lp-runtime-meta');
    var hintBox = document.getElementById('lp-hints');

    ta.value = initialCode;
    stdinEl.value = initialStdin;
    sockEl.value = initialSock;
    updateGutter(ta, gutter, lineCountEl);
    renderHints(hintBox, ta.value);

    ta.addEventListener('scroll', function () {
      gutter.scrollTop = ta.scrollTop;
    });

    var hintTimer = null;
    ta.addEventListener('input', function () {
      updateGutter(ta, gutter, lineCountEl);
      writeStorage(DRAFT_KEY, ta.value);
      clearTimeout(hintTimer);
      hintTimer = setTimeout(function () { renderHints(hintBox, ta.value); }, 350);
    });

    stdinEl.addEventListener('input', function () { writeStorage(STDIN_KEY, stdinEl.value); });
    sockEl.addEventListener('input', function () { writeStorage(SOCK_KEY, sockEl.value); });

    async function executeCode() {
      var runner = window.PyRunner;
      if (!runner) {
        renderStatus(statusEl, 'err', 'Mesin Python belum termuat', 'Coba muat ulang halaman.');
        return;
      }

      var myToken = ++runToken;
      var code = ta.value;
      var stdinVal = stdinEl.value;
      var sockArr = sockEl.value.split(/\r?\n/).map(function (s) { return s.trimEnd(); }).filter(Boolean);

      runBtn.disabled = true;
      stopBtn.disabled = false;
      renderStatus(statusEl, 'loading', runner.isReady() ? 'Menjalankan kode...' : 'Memuat Python 3...', runner.isReady() ? 'Menunggu keluaran program.' : 'Unduhan pertama kali per sesi (Pyodide).');
      if (metaEl && !runner.isReady()) metaEl.textContent = 'Python 3 (Pyodide) · mengunduh...';

      try {
        var res = await runner.run(code, {
          stdin: stdinVal,
          socketInputs: sockArr,
          timeoutMs: 8000,
          onStatus: function (msg) {
            if (myToken !== runToken) return;
            renderStatus(statusEl, 'loading', 'Menyiapkan Python...', msg);
          }
        });
        if (myToken !== runToken) return;

        if (metaEl && runner.isReady()) metaEl.textContent = 'Python 3 (Pyodide) · siap di browser';
        renderTerminal(termEl, res);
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
        renderTerminal(termEl, { ok: false, errorType: 'Error', errorMsg: err && err.message ? err.message : String(err) });
        renderStatus(statusEl, 'err', 'Gagal menjalankan', err && err.message ? err.message : 'Kesalahan tidak diketahui.');
      } finally {
        if (myToken === runToken) {
          runBtn.disabled = false;
          stopBtn.disabled = true;
        }
      }
    }

    if (window.PyRunner && typeof window.PyRunner.enhanceEditor === 'function') {
      editorCtrl = window.PyRunner.enhanceEditor(ta, {
        draftKey: DRAFT_KEY,
        onRun: executeCode
      });
    }

    runBtn.addEventListener('click', executeCode);

    stopBtn.addEventListener('click', function () {
      runToken++;
      runBtn.disabled = false;
      stopBtn.disabled = true;
      renderStatus(statusEl, '', 'Dihentikan', 'Hasil proses yang sedang berjalan diabaikan.');
    });

    loadBtn.addEventListener('click', function () {
      var id = presetSel.value;
      var chosen = presets.find(function (p) { return p.id === id; });
      if (!chosen) return;
      if (editorCtrl && typeof editorCtrl.setValue === 'function') {
        editorCtrl.setValue(chosen.code);
      } else {
        ta.value = chosen.code;
      }
      stdinEl.value = chosen.stdin || '';
      sockEl.value = chosen.socketInputs || '';
      presetLabelEl.textContent = chosen.label;
      writeStorage(PRESET_KEY, chosen.id);
      writeStorage(DRAFT_KEY, ta.value);
      writeStorage(STDIN_KEY, stdinEl.value);
      writeStorage(SOCK_KEY, sockEl.value);
      updateGutter(ta, gutter, lineCountEl);
      renderHints(hintBox, ta.value);
      renderTerminal(termEl, null);
      renderStatus(statusEl, '', 'Contoh dimuat', 'Tekan Jalankan untuk memulai.');
      showNotice('Contoh "' + chosen.label + '" dimuat.');
    });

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
  }

  function onRoute(ev) {
    var detail = ev && ev.detail;
    if ((detail && detail.id === 'python') || location.hash === '#python' || location.hash.startsWith('#python/')) {
      buildUI();
    }
  }

  window.addEventListener('pp:route', onRoute);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      if (location.hash === '#python' || location.hash.startsWith('#python/')) buildUI();
    });
  } else if (location.hash === '#python' || location.hash.startsWith('#python/')) {
    buildUI();
  }
})();
