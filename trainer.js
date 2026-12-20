(function () {
  'use strict';

  const STATE_KEY = 'pp-h1-state';
  const DRAFTS_KEY = 'pp-h1-drafts';
  const SUBGOALS_KEY = 'pp-h1-subgoals';

  const MODULE_NUMS = [6, 7, 8, 9, 10, 11, 12];
  const MODULE_NAMES = {
    6: 'Data dan operator',
    7: 'Pengulangan dan keputusan',
    8: 'Fungsi dan modul',
    9: 'Berkas dan shelve',
    10: 'Soket TCP',
    11: 'Program GUI (Tkinter)',
    12: 'Layanan Web (HTTP & CGI)'
  };
  const EVAL_PAGES = {
    'm6-6': 6,
    'm7-5': 7,
    'm8-5': 8,
    'm9-4': 9,
    'm10-4': 10
  };
  const EVAL_SAMPLE_PRELUDES = {
    'm6-6': "Nama = 'David John Bohlam Putra'\nStudentID = 'L200240089'\n",
    'm7-5': "nama = 'Budi'\n",
    'm9-4': "NIM = 'L200240089'\nTanggalLahir = '15-09-2004'\nNama = 'Budi Santoso'\n",
    'm10-4': "info = {'nama': 'Budi', 'NIM': 'L200240089', 'kelas': 'A'}\ndata = 'nama'\nclass _MockComm:\n    def send(self, b):\n        print('Kirim:', b.decode())\ncomm = _MockComm()\n"
  };
  const PRACTICE_INJECT_PAGES = {
    'm7-4': 7,
    'm8-4': 8,
    'm9-3': 9,
    'm10-3': 10
  };
  const NAV_ITEMS = [
    { key: 'peta', label: 'Peta H-1', hash: '#h1' },
    { key: 'pola', label: 'Pola Wajib', hash: '#h1/pola' },
    { key: 'susun', label: 'Susun Kode', hash: '#h1/susun' },
    { key: 'hafalan', label: 'Hafalan Sintaks', hash: '#h1/hafalan' },
    { key: 'debug', label: 'Cari Bug', hash: '#h1/debug' },
    { key: 'coding', label: 'Live Coding', hash: '#h1/coding' },
    { key: 'ujian', label: 'Ujian Tertutup', hash: '#h1/ujian' },
    { key: 'log', label: 'Log Kesalahan', hash: '#h1/log' }
  ];

  const EMPTY_STATE = () => ({
    patternsRead: [],
    parsonsDone: [],
    recallDone: [],
    recallWrong: [],
    debugDone: [],
    codingDone: [],
    roadmapDone: [],
    errorLog: [],
    examHistory: []
  });

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  function loadState() {
    const raw = readJson(STATE_KEY, {});
    const base = EMPTY_STATE();
    if (!raw || typeof raw !== 'object') return base;
    for (const k of Object.keys(base)) {
      if (Array.isArray(raw[k])) base[k] = raw[k];
    }
    return base;
  }

  let state = loadState();
  let drafts = readJson(DRAFTS_KEY, {});
  if (!drafts || typeof drafts !== 'object') drafts = {};
  let subgoalChecks = readJson(SUBGOALS_KEY, {});
  if (!subgoalChecks || typeof subgoalChecks !== 'object') subgoalChecks = {};

  function saveState() {
    return writeJson(STATE_KEY, state);
  }

  function saveDraft(key, code) {
    drafts[key] = code;
    writeJson(DRAFTS_KEY, drafts);
  }

  function getDraft(key, fallback) {
    return Object.prototype.hasOwnProperty.call(drafts, key) ? String(drafts[key]) : String(fallback || '');
  }

  function setSubgoalChecked(problemId, idx, checked) {
    if (!subgoalChecks[problemId] || typeof subgoalChecks[problemId] !== 'object') {
      subgoalChecks[problemId] = {};
    }
    subgoalChecks[problemId][idx] = !!checked;
    writeJson(SUBGOALS_KEY, subgoalChecks);
  }

  function isSubgoalChecked(problemId, idx) {
    return !!(subgoalChecks[problemId] && subgoalChecks[problemId][idx]);
  }

  function getData() {
    const d = window.H1_DATA || {};
    return {
      PATTERNS: Array.isArray(d.PATTERNS) ? d.PATTERNS : [],
      RECALL_DRILLS: Array.isArray(d.RECALL_DRILLS) ? d.RECALL_DRILLS : [],
      PARSONS_DRILLS: Array.isArray(d.PARSONS_DRILLS) ? d.PARSONS_DRILLS : [],
      DEBUG_DRILLS: Array.isArray(d.DEBUG_DRILLS) ? d.DEBUG_DRILLS : [],
      CODING_BANK: Array.isArray(d.CODING_BANK) ? d.CODING_BANK : [],
      ROADMAP_H1: Array.isArray(d.ROADMAP_H1) ? d.ROADMAP_H1 : [],
      TRAP_CHECKLIST: Array.isArray(d.TRAP_CHECKLIST) ? d.TRAP_CHECKLIST : []
    };
  }

  function getRunner() {
    return window.PyRunner || null;
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function parseModuleNum(mod) {
    if (typeof mod === 'number' && Number.isFinite(mod)) return mod;
    const m = String(mod || '').match(/\d+/);
    return m ? Number(m[0]) : 0;
  }

  function modLabel(mod) {
    const n = parseModuleNum(mod);
    return n ? 'M' + n : 'Umum';
  }

  function matchesModFilter(itemMod, filterVal) {
    if (!filterVal || filterVal === 'ALL') return true;
    return parseModuleNum(itemMod) === parseModuleNum(filterVal);
  }

  let toastTimer = null;
  function showToast(msg) {
    let note = document.querySelector('.notice');
    if (!note) {
      note = document.createElement('div');
      note.className = 'notice';
      note.setAttribute('role', 'status');
      document.body.appendChild(note);
    }
    note.hidden = false;
    note.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      note.hidden = true;
    }, 2600);
  }

  function uniquePush(arr, id) {
    if (!arr.includes(id)) arr.push(id);
  }

  function removeVal(arr, id) {
    const i = arr.indexOf(id);
    if (i >= 0) arr.splice(i, 1);
  }

  function addErrorLog(entry) {
    const symptom = String(entry.symptom || '').trim();
    const source = String(entry.source || 'Manual').trim();
    if (!symptom) return false;
    const symKey = symptom.toLowerCase();
    const srcKey = source.toLowerCase();
    const existing = state.errorLog.find(
      item => !item.resolved &&
        String(item.symptom || '').trim().toLowerCase() === symKey &&
        String(item.source || '').trim().toLowerCase() === srcKey
    );
    if (existing) {
      existing.ts = Date.now();
      if (!existing.cause && entry.cause) existing.cause = String(entry.cause).trim();
      if (!existing.rule && entry.rule) existing.rule = String(entry.rule).trim();
      saveState();
      return false;
    }
    state.errorLog.unshift({
      id: 'err-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
      module: modLabel(entry.module),
      source,
      symptom,
      cause: String(entry.cause || '').trim(),
      rule: String(entry.rule || '').trim(),
      resolved: false,
      ts: Date.now()
    });
    saveState();
    return true;
  }

  function copyText(text, okMsg) {
    const str = String(text == null ? '' : text);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(str).then(
        () => showToast(okMsg || 'Tersalin ke papan klip.'),
        () => fallbackCopy(str, okMsg)
      );
      return;
    }
    fallbackCopy(str, okMsg);
  }

  function fallbackCopy(str, okMsg) {
    const ta = document.createElement('textarea');
    ta.value = str;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(okMsg || 'Tersalin ke papan klip.');
    } catch {
      showToast('Gagal menyalin otomatis. Salin manual.');
    }
    ta.remove();
  }

  function formatDuration(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return pad2(m) + ':' + pad2(r);
  }

  function formatDate(ts) {
    try {
      return new Date(ts).toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return '';
    }
  }

  function normalizeSocketInputs(val) {
    if (Array.isArray(val)) {
      return val.map(v => String(v).replace(/\r/g, '')).filter(v => v.length > 0);
    }
    if (typeof val === 'string') {
      return val.split(/\r?\n/).map(v => v.trimEnd()).filter(v => v.length > 0);
    }
    return [];
  }

  function socketInputsToText(val) {
    return normalizeSocketInputs(val).join('\n');
  }

  function normalizeSubgoals(list) {
    if (!Array.isArray(list)) return [];
    return list.map(item => {
      if (typeof item === 'string') return item;
      return item && (item.label || item.title || item.text || item.desc || '');
    }).filter(Boolean);
  }

  function normalizeHints(hints, singleHint) {
    if (Array.isArray(hints)) return hints.map(String).filter(Boolean);
    if (typeof hints === 'string' && hints.trim()) return [hints.trim()];
    if (Array.isArray(singleHint)) return singleHint.map(String).filter(Boolean);
    if (typeof singleHint === 'string' && singleHint.trim()) return [singleHint.trim()];
    return [];
  }

  // Normalizes whitespace around Python punctuation/operators outside quoted strings
  // while preserving case, colons, parentheses, and internal string content.
  function normalizePyExpr(raw) {
    const s = String(raw == null ? '' : raw).trim();
    let out = '';
    let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (ch === "'" || ch === '"') {
        const q = ch;
        let inner = '';
        i++;
        while (i < s.length) {
          if (s[i] === '\\' && i + 1 < s.length) {
            inner += s[i] + s[i + 1];
            i += 2;
            continue;
          }
          if (s[i] === q) {
            i++;
            break;
          }
          inner += s[i];
          i++;
        }
        out += '\x01' + inner + '\x02';
        continue;
      }
      if (/\s/.test(ch)) {
        while (i < s.length && /\s/.test(s[i])) i++;
        const prev = out[out.length - 1] || '';
        const next = s[i] || '';
        const punct = '()[]{},:+-*/%<>=!.@';
        if (prev && next && !punct.includes(prev) && !punct.includes(next)) {
          out += ' ';
        }
        continue;
      }
      out += ch;
      i++;
    }
    return out;
  }

  function comparePyAnswer(userVal, expected) {
    const uRaw = String(userVal == null ? '' : userVal).trim();
    if (!uRaw) return false;
    const candidates = Array.isArray(expected) ? expected : [expected];
    const uNorm = normalizePyExpr(uRaw);
    for (const c of candidates) {
      const cRaw = String(c == null ? '' : c).trim();
      if (!cRaw) continue;
      if (uRaw === cRaw) return true;
      if (uNorm === normalizePyExpr(cRaw)) return true;
    }
    return false;
  }

  function stripPyComments(code) {
    const src = String(code || '');
    let out = '';
    let i = 0;
    while (i < src.length) {
      const ch = src[i];
      if (ch === "'" || ch === '"') {
        const triple = src.slice(i, i + 3) === ch.repeat(3);
        const delim = triple ? ch.repeat(3) : ch;
        out += delim;
        i += delim.length;
        while (i < src.length) {
          if (!triple && src[i] === '\\' && i + 1 < src.length) {
            out += src.slice(i, i + 2);
            i += 2;
            continue;
          }
          if (src.slice(i, i + delim.length) === delim) {
            out += delim;
            i += delim.length;
            break;
          }
          out += src[i];
          i++;
        }
        continue;
      }
      if (ch === '#') {
        while (i < src.length && src[i] !== '\n') i++;
        continue;
      }
      out += ch;
      i++;
    }
    return out;
  }

  function codeContainsToken(code, token) {
    const stripped = stripPyComments(code);
    const t = String(token == null ? '' : token);
    if (!t) return true;
    if (stripped.includes(t)) return true;
    if (normalizePyExpr(stripped).includes(normalizePyExpr(t))) return true;
    return false;
  }

  function safeEnhanceEditor(textarea, opts) {
    if (!textarea || textarea.dataset.h1Enhanced === '1') return;
    textarea.dataset.h1Enhanced = '1';
    const runner = getRunner();
    if (runner && typeof runner.enhanceEditor === 'function') {
      try {
        runner.enhanceEditor(textarea, opts || {});
      } catch {
        attachBasicTabHandler(textarea);
      }
      return;
    }
    attachBasicTabHandler(textarea);
  }

  function attachBasicTabHandler(textarea) {
    textarea.addEventListener('keydown', e => {
      if (e.key !== 'Tab') return;
      e.preventDefault();
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const val = textarea.value;
      if (e.shiftKey) {
        const lineStart = val.lastIndexOf('\n', start - 1) + 1;
        if (val.slice(lineStart, lineStart + 4) === '    ') {
          textarea.value = val.slice(0, lineStart) + val.slice(lineStart + 4);
          textarea.selectionStart = Math.max(lineStart, start - 4);
          textarea.selectionEnd = Math.max(lineStart, end - 4);
          textarea.dispatchEvent(new Event('input', { bubbles: true }));
        }
      } else {
        textarea.value = val.slice(0, start) + '    ' + val.slice(end);
        textarea.selectionStart = textarea.selectionEnd = start + 4;
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
  }

  function extractErrorText(res) {
    if (!res) return '';
    const parts = [];
    if (res.stderr && String(res.stderr).trim()) parts.push(String(res.stderr).trim());
    if (res.error && String(res.error).trim()) parts.push(String(res.error).trim());
    if (res.errorType || res.errorMsg) {
      const head = [
        res.errorType || 'Error',
        res.errorLine ? 'baris ' + res.errorLine : ''
      ].filter(Boolean).join(' (') + (res.errorLine ? ')' : '');
      parts.push(head + (res.errorMsg ? ': ' + res.errorMsg : ''));
    }
    if (res.errorHint) parts.push('Petunjuk: ' + res.errorHint);
    return parts.join('\n').trim();
  }

  function hasRunError(res) {
    if (!res) return false;
    return res.ok === false || !!extractErrorText(res);
  }

  function getStaticHints(code) {
    const runner = getRunner();
    if (!runner || typeof runner.checkSyntaxHint !== 'function') return [];
    try {
      const res = runner.checkSyntaxHint(String(code || ''));
      if (!Array.isArray(res)) return res ? [String(res)] : [];
      return res.map(item => {
        if (typeof item === 'string') return item;
        const prefix = item.line ? 'Baris ' + item.line + ': ' : '';
        return prefix + (item.msg || item.message || item.text || '');
      }).filter(Boolean);
    } catch {
      return [];
    }
  }

  function renderStaticHintsHtml(hints) {
    if (!hints || !hints.length) return '';
    return '<div class="h1-static-hints"><strong>Pemeriksaan Cepat Sintaks</strong><ul>' +
      hints.map(h => '<li>' + escapeHtml(h) + '</li>').join('') +
      '</ul></div>';
  }

  function normalizeFilesMap(files) {
    if (!files) return [];
    if (Array.isArray(files)) {
      return files.map(f => ({
        name: f.name || f.filename || f.path || 'berkas',
        content: f.content != null ? String(f.content) : ''
      }));
    }
    if (typeof files === 'object') {
      return Object.entries(files).map(([name, content]) => ({
        name,
        content: content != null ? String(content) : ''
      }));
    }
    return [];
  }

  function normalizeSocketLog(log) {
    if (!log) return [];
    if (typeof log === 'string') return log.split(/\r?\n/).filter(Boolean);
    if (Array.isArray(log)) {
      return log.map(entry => {
        if (typeof entry === 'string') return entry;
        const who = entry.side || entry.role || entry.from || entry.dir || '';
        const text = entry.message || entry.msg || entry.text || entry.data || JSON.stringify(entry);
        return (who ? who + ': ' : '') + text;
      });
    }
    return [];
  }

  function renderConsoleContent(el, result, statusText, statusTone) {
    if (!el) return;
    const toneClass = statusTone === 'ok' ? 'is-ok' : statusTone === 'bad' ? 'is-bad' : statusTone === 'warn' ? 'is-warn' : '';
    const head = '<div class="h1-console-head"><span>Keluaran Python</span>' +
      '<span class="h1-badge ' + toneClass + '">' + escapeHtml(statusText || 'Siap') + '</span></div>';
    if (!result) {
      el.innerHTML = head + '<div class="h1-console-out">Klik "Jalankan Python" untuk mengeksekusi kode di browser.</div>';
      return;
    }
    const outText = result.stdout != null ? String(result.stdout) : '';
    const errText = extractErrorText(result);
    const files = normalizeFilesMap(result.files);
    const sockLog = normalizeSocketLog(result.socketLog);
    const sockIssues = Array.isArray(result.socketIssues) ? result.socketIssues : [];

    let html = head;
    html += '<pre class="h1-console-out">' + (outText ? escapeHtml(outText) : '(tidak ada keluaran teks)') + '</pre>';
    if (errText) {
      html += '<pre class="h1-console-err">' + escapeHtml(errText) + '</pre>';
    }
    if (sockIssues.length) {
      html += '<pre class="h1-console-err">Catatan Soket:\n' + sockIssues.map(s => '- ' + escapeHtml(s)).join('\n') + '</pre>';
    }
    if (files.length) {
      html += '<div class="h1-vfiles"><strong>Berkas Virtual (' + files.length + ')</strong>' +
        files.map(f => '<div><small>' + escapeHtml(f.name) + '</small><pre>' + escapeHtml(f.content) + '</pre></div>').join('') +
        '</div>';
    }
    if (sockLog.length) {
      const serverAlive = sockLog.some(l => l.includes('bind') || l.includes('listen') || l.includes('accept'));
      const sockLines = sockLog.map(line => {
        const cls = line.includes('[SERVER]') ? 'is-server'
          : line.includes('[KLIEN') ? 'is-client'
          : line.includes('[SIMULASI]') ? 'is-sim'
          : '';
        return '<div class="h1-sock-line ' + cls + '">' + escapeHtml(line) + '</div>';
      }).join('');
      html += '<div class="h1-socket-log">' +
        '<div class="h1-sock-head">' +
          '<strong class="h1-socket-title">Simulasi Server Hidup &amp; Klien TCP</strong>' +
          (serverAlive ? '<span class="h1-sock-live">Server aktif &amp; klien terhubung</span>' : '') +
        '</div>' +
        sockLines +
        '</div>';
    }
    el.innerHTML = html;
  }

  async function ensurePyodide(consoleEl) {
    const runner = getRunner();
    if (!runner || typeof runner.load !== 'function') {
      renderConsoleContent(consoleEl, {
        error: 'Modul PyRunner belum tersedia di halaman ini.'
      }, 'Tidak tersedia', 'bad');
      return false;
    }
    if (typeof runner.isReady === 'function' && runner.isReady()) return true;
    renderConsoleContent(consoleEl, { stdout: 'Memuat runtime Python 3 (Pyodide)...' }, 'Memuat', 'warn');
    try {
      await runner.load(msg => {
        if (consoleEl) {
          const out = consoleEl.querySelector('.h1-console-out');
          if (out) out.textContent = String(msg || 'Memuat Python...');
        }
      });
      return typeof runner.isReady === 'function' ? runner.isReady() : true;
    } catch (err) {
      renderConsoleContent(consoleEl, {
        error: 'Gagal memuat Pyodide: ' + (err && err.message ? err.message : String(err))
      }, 'Gagal muat', 'bad');
      return false;
    }
  }

  async function executePython(code, opts, consoleEl, hintsEl) {
    const hints = getStaticHints(code);
    if (hintsEl) hintsEl.innerHTML = renderStaticHintsHtml(hints);
    const ok = await ensurePyodide(consoleEl);
    if (!ok) return null;
    const runner = getRunner();
    renderConsoleContent(consoleEl, { stdout: 'Menjalankan program...' }, 'Proses', 'warn');
    try {
      const res = await runner.run(code, {
        stdin: opts && opts.stdin != null ? String(opts.stdin) : '',
        socketInputs: normalizeSocketInputs(opts && opts.socketInputs),
        initialFiles: opts && (opts.initialFiles || opts.files) ? (opts.initialFiles || opts.files) : undefined
      });
      const hasErr = hasRunError(res);
      const ms = res && res.durationMs != null ? ' · ' + Math.round(res.durationMs) + ' md' : '';
      renderConsoleContent(consoleEl, res || {}, (hasErr ? 'Error' : 'Selesai') + ms, hasErr ? 'bad' : 'ok');
      return res || {};
    } catch (err) {
      const res = { ok: false, errorMsg: err && err.message ? err.message : String(err) };
      renderConsoleContent(consoleEl, res, 'Error', 'bad');
      return res;
    }
  }

  function evaluateCodingChecks(problem, code, runResult) {
    const rows = [];
    const src = String(code || '');

    if (!src.trim()) {
      rows.push({ pass: false, label: 'Kode belum diisi' });
      return rows;
    }

    if (runResult) {
      const errText = extractErrorText(runResult);
      rows.push({
        pass: runResult.ok !== false && !errText,
        label: errText ? 'Runtime bebas error (gagal: ' + errText.split('\n')[0] + ')' : 'Runtime berjalan tanpa error'
      });

      const out = String(runResult.stdout || '');
      const sockText = normalizeSocketLog(runResult.socketLog).join('\n');
      const combinedOut = sockText ? out + '\n' + sockText : out;
      const expOut = Array.isArray(problem.expectedOutputContains) ? problem.expectedOutputContains : [];
      for (const item of expOut) {
        const expected = typeof item === 'string' ? item : (item && (item.value || item.text || item.pattern || ''));
        const label = typeof item === 'object' && item && item.label ? item.label : 'Keluaran memuat "' + expected + '"';
        if (!expected) continue;
        const pass = combinedOut.includes(expected);
        rows.push({ pass, label });
      }

      const vFiles = normalizeFilesMap(runResult.files);
      const expFiles = problem.expectedFiles;
      if (Array.isArray(expFiles)) {
        for (const f of expFiles) {
          if (typeof f === 'string') {
            const found = vFiles.some(vf => vf.name === f || vf.name.endsWith('/' + f));
            rows.push({ pass: found, label: 'Berkas "' + f + '" terbentuk' });
          } else if (f && typeof f === 'object') {
            const name = f.name || f.filename;
            const vf = vFiles.find(x => x.name === name || x.name.endsWith('/' + name));
            let pass = !!vf;
            let label = 'Berkas "' + name + '" terbentuk';
            if (pass && f.contains) {
              const checks = Array.isArray(f.contains) ? f.contains : [f.contains];
              pass = checks.every(sub => vf.content.includes(String(sub)));
              label = 'Isi berkas "' + name + '" memuat: ' + checks.join(', ');
            }
            rows.push({ pass, label });
          }
        }
      } else if (expFiles && typeof expFiles === 'object') {
        for (const [name, expectedContent] of Object.entries(expFiles)) {
          const vf = vFiles.find(x => x.name === name || x.name.endsWith('/' + name));
          if (!vf) {
            rows.push({ pass: false, label: 'Berkas "' + name + '" terbentuk' });
          } else if (Array.isArray(expectedContent)) {
            const missing = expectedContent.filter(sub => !vf.content.includes(String(sub)));
            rows.push({
              pass: missing.length === 0,
              label: missing.length === 0
                ? 'Isi berkas "' + name + '" memuat semua data wajib'
                : 'Berkas "' + name + '" kurang: ' + missing.join(', ')
            });
          } else if (typeof expectedContent === 'string' && expectedContent) {
            const pass = vf.content.includes(expectedContent);
            rows.push({ pass, label: 'Isi berkas "' + name + '" memuat "' + expectedContent + '"' });
          } else {
            rows.push({ pass: true, label: 'Berkas "' + name + '" terbentuk' });
          }
        }
      }

      const sockIssues = Array.isArray(runResult.socketIssues) ? runResult.socketIssues : [];
      if (parseModuleNum(problem.module) === 10 || problem.socketInputs || sockIssues.length) {
        rows.push({
          pass: sockIssues.length === 0,
          label: sockIssues.length === 0
            ? 'Pemeriksaan soket TCP bersih'
            : 'Isu soket: ' + sockIssues.join('; ')
        });
      }
    }

    const reqTokens = Array.isArray(problem.requiredTokens)
      ? problem.requiredTokens
      : (Array.isArray(problem.mustContain) ? problem.mustContain : []);
    for (const tok of reqTokens) {
      const tokenStr = typeof tok === 'string' ? tok : (tok && (tok.token || tok.value || ''));
      const label = typeof tok === 'object' && tok && tok.label
        ? tok.label
        : 'Kode menggunakan "' + tokenStr + '"';
      if (!tokenStr) continue;
      rows.push({ pass: codeContainsToken(src, tokenStr), label });
    }

    const forbTokens = Array.isArray(problem.forbiddenTokens)
      ? problem.forbiddenTokens
      : (Array.isArray(problem.mustNotContain) ? problem.mustNotContain : []);
    for (const tok of forbTokens) {
      const tokenStr = typeof tok === 'string' ? tok : (tok && (tok.token || tok.value || ''));
      const label = typeof tok === 'object' && tok && tok.label
        ? tok.label
        : 'Kode tidak memakai "' + tokenStr + '"';
      if (!tokenStr) continue;
      rows.push({ pass: !codeContainsToken(src, tokenStr), label });
    }

    if (!rows.length) {
      rows.push({ pass: true, label: 'Tidak ada aturan uji otomatis tambahan pada soal ini' });
    }
    return rows;
  }

  function renderTestRows(rows) {
    if (!rows || !rows.length) return '';
    const passed = rows.filter(r => r.pass).length;
    const allOk = passed === rows.length;
    return '<div class="h1-tests">' +
      '<div class="h1-console-head"><span>Hasil Uji Otomatis</span>' +
      '<span class="h1-badge ' + (allOk ? 'is-ok' : 'is-bad') + '">' + passed + '/' + rows.length + ' lulus</span></div>' +
      rows.map(r =>
        '<div class="h1-test-row ' + (r.pass ? 'is-pass' : 'is-fail') + '">' +
        '<span>' + (r.pass ? 'Lulus' : 'Gagal') + '</span>' +
        '<span>' + escapeHtml(r.label) + '</span></div>'
      ).join('') +
      '</div>';
  }

  function fallbackDiffLines(userCode, modelCode) {
    const uLines = String(userCode || '').split(/\r?\n/);
    const mLines = String(modelCode || '').split(/\r?\n/);
    const maxLen = Math.max(uLines.length, mLines.length);
    const res = [];
    for (let i = 0; i < maxLen; i++) {
      const u = i < uLines.length ? uLines[i] : null;
      const m = i < mLines.length ? mLines[i] : null;
      if (u === m) {
        res.push({ type: 'ok', text: u || '' });
      } else {
        if (m !== null) res.push({ type: 'miss', text: m });
        if (u !== null) res.push({ type: 'extra', text: u });
      }
    }
    return res;
  }

  function renderDiffHtml(userCode, modelCode) {
    const runner = getRunner();
    let diff = null;
    if (runner && typeof runner.diffLines === 'function') {
      try {
        diff = runner.diffLines(String(userCode || ''), String(modelCode || ''));
      } catch {
        diff = null;
      }
    }
    if (!diff) diff = fallbackDiffLines(userCode, modelCode);
    if (typeof diff === 'string') {
      return '<div class="h1-diff"><pre class="h1-code-pre">' + escapeHtml(diff) + '</pre></div>';
    }
    if (!Array.isArray(diff)) {
      diff = fallbackDiffLines(userCode, modelCode);
    }
    const rows = [];
    diff.forEach(entry => {
      const rawType = String(entry.type || entry.status || entry.kind || 'ok').toLowerCase();
      const ln = entry.lineNo != null ? pad2(entry.lineNo) + ' ' : '';
      const hasPyRunnerShape = Object.prototype.hasOwnProperty.call(entry, 'modelLine') ||
        Object.prototype.hasOwnProperty.call(entry, 'userLine');
      if (hasPyRunnerShape) {
        if (rawType === 'ok' || rawType === 'same' || rawType === 'equal') {
          rows.push('<div class="diff-ok">' + escapeHtml('  ' + ln + (entry.userLine || entry.modelLine || '')) + '</div>');
        } else if (rawType === 'extra' || rawType === 'add') {
          rows.push('<div class="diff-extra">' + escapeHtml('+ ' + ln + (entry.userLine || '')) + '</div>');
        } else {
          if (entry.modelLine != null && entry.modelLine !== '') {
            rows.push('<div class="diff-miss">' + escapeHtml('- ' + ln + entry.modelLine) + '</div>');
          }
          if (entry.userLine != null && entry.userLine !== '') {
            rows.push('<div class="diff-extra">' + escapeHtml('+ ' + ln + entry.userLine) + '</div>');
          }
        }
        return;
      }
      let cls = 'diff-ok';
      let prefix = '  ';
      if (rawType.includes('miss') || rawType.includes('rem') || rawType.includes('del') || rawType === '-') {
        cls = 'diff-miss';
        prefix = '- ';
      } else if (rawType.includes('extra') || rawType.includes('add') || rawType.includes('ins') || rawType === '+') {
        cls = 'diff-extra';
        prefix = '+ ';
      }
      const lineText = entry.text != null ? entry.text
        : entry.content != null ? entry.content
        : entry.line != null ? entry.line
        : entry.model != null ? entry.model
        : entry.user != null ? entry.user
        : '';
      rows.push('<div class="' + cls + '">' + escapeHtml(prefix + lineText) + '</div>');
    });
    return '<div class="h1-diff">' +
      '<div class="h1-console-head"><span>Perbandingan Kunci (- kunci, + kodemu)</span></div>' +
      '<div class="h1-diff-body">' + rows.join('') + '</div>' +
      '</div>';
  }

  function computeReadiness(data) {
    const buckets = [
      { done: countMatches(state.patternsRead, data.PATTERNS), total: data.PATTERNS.length, weight: 15 },
      { done: countMatches(state.parsonsDone, data.PARSONS_DRILLS), total: data.PARSONS_DRILLS.length, weight: 15 },
      { done: countMatches(state.recallDone, data.RECALL_DRILLS), total: data.RECALL_DRILLS.length, weight: 20 },
      { done: countMatches(state.debugDone, data.DEBUG_DRILLS), total: data.DEBUG_DRILLS.length, weight: 15 },
      { done: countMatches(state.codingDone, data.CODING_BANK), total: data.CODING_BANK.length, weight: 25 },
      { done: countMatches(state.roadmapDone, data.ROADMAP_H1), total: data.ROADMAP_H1.length, weight: 10 }
    ];
    let usedWeight = 0;
    let score = 0;
    for (const b of buckets) {
      if (b.total > 0) {
        usedWeight += b.weight;
        score += (Math.min(b.done, b.total) / b.total) * b.weight;
      }
    }
    return usedWeight > 0 ? Math.round((score / usedWeight) * 100) : 0;
  }

  function countMatches(doneIds, list) {
    if (!Array.isArray(doneIds) || !Array.isArray(list)) return 0;
    const set = new Set(doneIds);
    return list.filter(item => item && set.has(item.id)).length;
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  // UI session state (in-memory)
  const ui = {
    route: 'peta',
    param: '',
    patternFilter: 'ALL',
    recallFilter: 'ALL',
    recallWrongOnly: false,
    recallFeedback: {},
    recallInputs: {},
    recallRevealed: {},
    recallHintOpen: {},
    parsonsSelectedId: '',
    parsonsSessions: {},
    debugFilter: 'ALL',
    debugSelectedId: '',
    debugHintOpen: {},
    debugSolutionOpen: {},
    debugLastResult: {},
    codingFilter: 'ALL',
    codingSelectedId: '',
    codingHintStep: {},
    codingDiffOpen: {},
    codingModelOpen: {},
    codingLastResult: {},
    codingLastTests: {},
    sandboxPreload: null,
    sandboxCode: null,
    sandboxStdin: '',
    sandboxSocket: '',
    sandboxLastResult: null,
    logFilter: 'ALL',
    logShowResolved: false,
    exam: null,
    examConfig: { modeKey: 'kilat', allowCompiler: true },
    examResult: null,
    examTimer: null
  };

  function getExamPresets() {
    return {
      kilat: { key: 'kilat', label: 'Kilat 5 soal · 30 menit', count: 5, minutes: 30 },
      penuh: { key: 'penuh', label: 'Penuh 10 soal · 60 menit', count: 10, minutes: 60 },
      santai: { key: 'santai', label: 'Santai 10 soal · 90 menit', count: 10, minutes: 90 }
    };
  }

  function stopExamTimer() {
    if (ui.examTimer) {
      clearInterval(ui.examTimer);
      ui.examTimer = null;
    }
  }

  function unlockExamBody() {
    stopExamTimer();
    document.body.classList.remove('exam-locked');
  }

  function parseHashRoute() {
    const raw = (location.hash || '').replace(/^#/, '');
    if (!raw) return null;
    const parts = raw.split('/').filter(Boolean);
    if (parts[0] !== 'h1') return null;
    const sub = (parts[1] || 'peta').toLowerCase();
    const param = parts.slice(2).join('/');
    const valid = ['peta', 'pola', 'susun', 'hafalan', 'debug', 'coding', 'ujian', 'log'];
    return { route: valid.includes(sub) ? sub : 'peta', param };
  }

  function h1Icon(k) {
    return '<svg class="ic i-' + k + '" aria-hidden="true"><use href="#i-' + k + '"/></svg>';
  }

  function ensureShell(root) {
    if (root.querySelector('#h1-view')) return;
    root.innerHTML =
      '<div class="h1-hero banner">' +
        '<img class="laptop h1-hero-art" src="art/cover.webp" alt="" width="940" height="730">' +
        '<div class="h1-hero-copy">' +
          '<div class="tagline h1-hero-tag">' + h1Icon('bolt') + '<span>Siap H-1 · 100% Live Coding · Closed-Book</span></div>' +
          '<h1>Trainer Praktikum<br>Python Modul 06-12</h1>' +
          '<p>Fokus praktik menulis kode dari nol: pola wajib, susun baris, hafalan sintaks, cari bug, dan simulasi ujian tertutup.</p>' +
          '<div id="h1-hero-actions" class="h1-hero-actions">' +
            '<a class="h1-cta-primary" href="#h1/ujian">Mulai Ujian Tertutup</a>' +
            '<a class="h1-cta-ghost" href="#h1/coding/sandbox">Buka Sandbox</a>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<nav class="h1-nav" aria-label="Menu Trainer H-1">' +
        NAV_ITEMS.map(item =>
          '<a class="h1-tab" data-h1-tab="' + item.key + '" href="' + item.hash + '">' + escapeHtml(item.label) + '</a>'
        ).join('') +
      '</nav>' +
      '<div id="h1-view"></div>';
  }

  function updateNavHighlight(root) {
    const examActive = !!(ui.exam && ui.exam.active && ui.route === 'ujian');
    const hero = root.querySelector('.h1-hero');
    const nav = root.querySelector('.h1-nav');
    if (hero) hero.hidden = examActive;
    if (nav) nav.hidden = examActive;
    root.querySelectorAll('.h1-tab').forEach(a => {
      if (a.dataset.h1Tab === ui.route) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }

  function renderCurrentView() {
    const root = document.getElementById('h1');
    if (!root) return;
    ensureShell(root);
    const view = root.querySelector('#h1-view');
    if (!view) return;

    if (ui.route !== 'ujian') {
      unlockExamBody();
    } else if (ui.exam && ui.exam.active) {
      document.body.classList.add('exam-locked');
      if (!ui.examTimer) startExamTicker();
    } else {
      unlockExamBody();
    }

    updateNavHighlight(root);
    const data = getData();

    switch (ui.route) {
      case 'pola': renderPola(view, data); break;
      case 'susun': renderSusun(view, data); break;
      case 'hafalan': renderHafalan(view, data); break;
      case 'debug': renderDebug(view, data); break;
      case 'coding': renderCoding(view, data); break;
      case 'ujian': renderUjian(view, data); break;
      case 'log': renderLog(view); break;
      default: renderPeta(view, data); break;
    }
  }

  function renderFilterPills(current, includeUmum) {
    const opts = [{ v: 'ALL', label: 'Semua' }]
      .concat(MODULE_NUMS.map(n => ({ v: String(n), label: 'M' + n })));
    if (includeUmum) opts.push({ v: 'Umum', label: 'Umum' });
    return opts.map(o =>
      '<button type="button" class="h1-pill' + (String(current) === o.v ? ' is-active' : '') +
      '" aria-pressed="' + (String(current) === o.v ? 'true' : 'false') +
      '" data-mod-filter="' + o.v + '">' + o.label + '</button>'
    ).join('');
  }

  // ==================== 1. PETA H-1 ====================
  function renderPeta(view, data) {
    const pct = computeReadiness(data);
    const activeErrors = state.errorLog.filter(e => !e.resolved).length;
    const wrongCount = state.recallWrong.length;
    const lastExam = state.examHistory.length ? state.examHistory[0] : null;

    const kpis = [
      { label: 'Pola Wajib', val: countMatches(state.patternsRead, data.PATTERNS) + '/' + data.PATTERNS.length, href: '#h1/pola', icon: 'book', toneCls: 'is-blue' },
      { label: 'Susun Kode', val: countMatches(state.parsonsDone, data.PARSONS_DRILLS) + '/' + data.PARSONS_DRILLS.length, href: '#h1/susun', icon: 'layers', toneCls: 'is-purple' },
      { label: 'Hafalan Sintaks', val: countMatches(state.recallDone, data.RECALL_DRILLS) + '/' + data.RECALL_DRILLS.length, href: '#h1/hafalan', icon: 'bolt', toneCls: 'is-amber', note: wrongCount ? wrongCount + ' perlu ulang' : '' },
      { label: 'Cari Bug', val: countMatches(state.debugDone, data.DEBUG_DRILLS) + '/' + data.DEBUG_DRILLS.length, href: '#h1/debug', icon: 'terminal', toneCls: 'is-rose' },
      { label: 'Live Coding', val: countMatches(state.codingDone, data.CODING_BANK) + '/' + data.CODING_BANK.length, href: '#h1/coding', icon: 'play', toneCls: 'is-green' },
      { label: 'Log Aktif', val: String(activeErrors), href: '#h1/log', icon: 'quiz', toneCls: activeErrors > 0 ? 'is-amber' : 'is-green', tone: activeErrors > 0 ? 'is-warn' : 'is-ok' }
    ];

    const roadmapHtml = data.ROADMAP_H1.length
      ? data.ROADMAP_H1.map((item, idx) => {
          const id = item.id || ('road-' + idx);
          const done = state.roadmapDone.includes(id);
          const slot = item.time || item.slot || item.block || item.hour || ('Blok ' + (idx + 1));
          const title = item.title || item.label || '';
          const desc = item.focus || item.task || item.description || item.desc || item.detail || '';
          const target = item.targetHash || item.actionHash || item.route || item.link || item.target || '';
          const actionLabel = item.actionLabel || 'Buka';
          return '<label class="h1-road-item' + (done ? ' is-done' : '') + '">' +
            '<input type="checkbox" data-road-id="' + escapeHtml(id) + '"' + (done ? ' checked' : '') + '>' +
            '<div>' +
              '<div><span class="h1-badge is-mod">' + escapeHtml(slot) + '</span> ' +
              (item.module ? '<span class="h1-badge">' + escapeHtml(modLabel(item.module)) + '</span> ' : '') +
              '<strong>' + escapeHtml(title) + '</strong></div>' +
              (desc ? '<p>' + escapeHtml(desc) + '</p>' : '') +
            '</div>' +
            (target ? '<a class="btn btn-ghost" href="' + escapeHtml(target) + '">' + escapeHtml(actionLabel) + '</a>' : '') +
          '</label>';
        }).join('')
      : '<p>Data roadmap H-1 belum tersedia.</p>';

    const trapsHtml = data.TRAP_CHECKLIST.length
      ? '<div class="tablebox" tabindex="0"><table class="h1-trap-table"><thead><tr>' +
          '<th>#</th><th>Modul</th><th>Jebakan Fatal</th><th>Salah vs Benar</th><th>Alasan / Aturan</th>' +
        '</tr></thead><tbody>' +
        data.TRAP_CHECKLIST.map((t, i) => {
          const trap = t.title || t.trap || t.mistake || t.symptom || '';
          const wrong = t.wrong || t.example || '';
          const right = t.right || '';
          const fix = t.why || t.fix || t.rule || t.prevent || t.solution || '';
          return '<tr>' +
            '<td>' + (i + 1) + '</td>' +
            '<td><span class="h1-badge is-mod">' + escapeHtml(modLabel(t.module)) + '</span></td>' +
            '<td><strong>' + escapeHtml(trap) + '</strong></td>' +
            '<td>' +
              (wrong ? '<div><span class="h1-badge is-bad">Salah</span> <code>' + escapeHtml(wrong) + '</code></div>' : '') +
              (right ? '<div style="margin-top:4px"><span class="h1-badge is-ok">Benar</span> <code>' + escapeHtml(right) + '</code></div>' : '') +
            '</td>' +
            '<td>' + escapeHtml(fix) + '</td>' +
          '</tr>';
        }).join('') +
        '</tbody></table></div>'
      : '<p>Checklist jebakan belum tersedia.</p>';

    view.innerHTML =
      '<div class="h1-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">' +
          '<div><strong>Kesiapan Ujian H-1</strong><p>Gabungan progres pola, susun kode, hafalan, debug, live coding, dan roadmap.</p></div>' +
          '<span class="h1-badge ' + (pct >= 80 ? 'is-ok' : pct >= 40 ? 'is-warn' : 'is-bad') + '">' + pct + '% siap</span>' +
        '</div>' +
        '<div class="h1-progress-track" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100">' +
          '<div class="h1-progress-fill" style="width:' + pct + '%"></div>' +
        '</div>' +
        '<div class="h1-filters" style="margin-top:14px">' +
          '<a class="btn btn-primary" href="#h1/ujian">Mulai Ujian Tertutup</a>' +
          '<button type="button" class="btn btn-ghost" id="h1-cta-retry-wrong">Ulangi Hafalan Salah' + (wrongCount ? ' (' + wrongCount + ')' : '') + '</button>' +
          '<a class="btn btn-ghost" href="#h1/coding/sandbox">Buka Sandbox Python</a>' +
        '</div>' +
        (lastExam
          ? '<p style="margin-top:10px">Ujian terakhir: <strong>' + escapeHtml(lastExam.mode) + '</strong> · Skor <strong>' +
            lastExam.score + '/' + lastExam.total + '</strong> · Durasi ' + formatDuration(lastExam.durationSec) +
            ' (' + escapeHtml(formatDate(lastExam.ts)) + ')</p>'
          : '') +
      '</div>' +
      '<div class="h1-stats">' +
        kpis.map(k =>
          '<a class="h1-card h1-kpi-card" href="' + k.href + '">' +
            '<div class="h1-kpi-top">' +
              '<span class="h1-tile ' + k.toneCls + '">' + h1Icon(k.icon) + '</span>' +
              '<span class="h1-stat-label">' + escapeHtml(k.label) + '</span>' +
            '</div>' +
            '<strong class="h1-stat-value">' + escapeHtml(k.val) + '</strong>' +
            (k.note ? '<span class="h1-badge is-bad">' + escapeHtml(k.note) + '</span>' : '') +
            (k.tone ? '<span class="h1-badge ' + k.tone + '">' + (activeErrors > 0 ? 'Perlu cek' : 'Bersih') + '</span>' : '') +
          '</a>'
        ).join('') +
      '</div>' +
      '<div class="h1-peta-mods">' +
        '<div class="h1-section-head"><h2>Fokus Per Modul</h2><p>Pilih modul untuk langsung membuka pola wajib atau latihan</p></div>' +
        '<div class="h1-mod-strip">' +
          MODULE_NUMS.map(n => {
            const pCount = data.PATTERNS.filter(p => parseModuleNum(p.module) === n).length;
            const cCount = data.CODING_BANK.filter(c => parseModuleNum(c.module) === n).length;
            const artNum = n <= 10 ? n : (n === 11 ? 8 : 10);
            const href = n <= 10 ? '#m' + n + '-1' : '#h1/pola';
            return '<a class="h1-mini-mod c' + n + '" href="' + href + '">' +
              '<div class="h1-mini-art art"><img src="art/' + artNum + '.webp" alt="" width="600" height="340"></div>' +
              '<div class="h1-mini-info"><small>Modul ' + pad2(n) + '</small><strong>' + escapeHtml(MODULE_NAMES[n]) + '</strong><span>' + pCount + ' pola · ' + cCount + ' coding</span></div>' +
            '</a>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<section class="h1-card"><h2>Roadmap Belajar 24 Jam (H-1)</h2><div class="h1-roadmap">' + roadmapHtml + '</div></section>' +
      '<section class="h1-card"><h2>14 Jebakan Fatal Closed-Book (Modul 6–12)</h2>' + trapsHtml + '</section>';

    const retryBtn = view.querySelector('#h1-cta-retry-wrong');
    if (retryBtn) {
      retryBtn.onclick = () => {
        ui.recallFilter = 'ALL';
        ui.recallWrongOnly = true;
        location.hash = '#h1/hafalan';
      };
    }

    view.querySelectorAll('[data-road-id]').forEach(cb => {
      cb.onchange = () => {
        const id = cb.dataset.roadId;
        if (cb.checked) uniquePush(state.roadmapDone, id);
        else removeVal(state.roadmapDone, id);
        saveState();
        renderPeta(view, data);
      };
    });
  }

  // ==================== 2. POLA WAJIB ====================
  function renderPola(view, data) {
    const list = data.PATTERNS.filter(p => matchesModFilter(p.module, ui.patternFilter));
    view.innerHTML =
      '<div class="h1-filters">' + renderFilterPills(ui.patternFilter, false) + '</div>' +
      (list.length
        ? '<div class="h1-grid">' + list.map(p => {
            const done = state.patternsRead.includes(p.id);
            const modNum = parseModuleNum(p.module);
            const code = p.code || p.script || '';
            const subgoals = normalizeSubgoals(p.subgoals);
            const sock = normalizeSocketInputs(p.socketInputs);
            return '<article class="h1-card h1-mod-card c' + modNum + '">' +
              '<div class="h1-mod-head">' +
                '<div class="h1-mod-thumb art"><img src="art/' + (modNum <= 10 ? modNum : (modNum === 11 ? 8 : 10)) + '.webp" alt="" width="600" height="340"></div>' +
                '<div class="h1-mod-head-info">' +
                  '<small>Modul ' + pad2(modNum) + ' · ' + escapeHtml(MODULE_NAMES[modNum] || '') + '</small>' +
                  '<h3>' + escapeHtml(p.title || p.id) + '</h3>' +
                '</div>' +
                '<span class="h1-badge ' + (done ? 'is-ok' : '') + '">' + (done ? 'Paham' : 'Belum') + '</span>' +
              '</div>' +
              '<div class="h1-mod-body">' +
                (p.summary || p.subtitle ? '<p>' + escapeHtml(p.summary || p.subtitle) + '</p>' : '') +
                (subgoals.length
                  ? '<ol class="h1-subgoals">' + subgoals.map(sg => '<li>' + escapeHtml(sg) + '</li>').join('') + '</ol>'
                  : '') +
                '<pre class="h1-code-pre"><code>' + escapeHtml(code) + '</code></pre>' +
                (p.stdin ? '<p><small><strong>Stdin contoh:</strong> <code>' + escapeHtml(String(p.stdin).replace(/\n/g, ' | ')) + '</code></small></p>' : '') +
                (sock.length ? '<p><small><strong>Perintah soket:</strong> <code>' + escapeHtml(sock.join(' | ')) + '</code></small></p>' : '') +
                '<div class="h1-filters">' +
                  '<button type="button" class="btn ' + (done ? 'btn-ghost' : 'btn-primary') + '" data-pat-toggle="' + escapeHtml(p.id) + '">' +
                    (done ? 'Batal Tandai Paham' : 'Tandai Paham') + '</button>' +
                  '<button type="button" class="btn btn-ghost" data-pat-copy="' + escapeHtml(p.id) + '">Salin Kode</button>' +
                  '<button type="button" class="btn btn-ghost" data-pat-sandbox="' + escapeHtml(p.id) + '">Muat ke Sandbox</button>' +
                '</div>' +
              '</div>' +
            '</article>';
          }).join('') + '</div>'
        : '<div class="h1-card"><p>Tidak ada pola wajib untuk filter ini.</p></div>');

    view.querySelectorAll('[data-mod-filter]').forEach(btn => {
      btn.onclick = () => {
        ui.patternFilter = btn.dataset.modFilter;
        renderPola(view, data);
      };
    });
    view.querySelectorAll('[data-pat-toggle]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.patToggle;
        if (state.patternsRead.includes(id)) {
          removeVal(state.patternsRead, id);
          showToast('Tanda paham dihapus.');
        } else {
          uniquePush(state.patternsRead, id);
          showToast('Pola ditandai paham.');
        }
        saveState();
        renderPola(view, data);
      };
    });
    view.querySelectorAll('[data-pat-copy]').forEach(btn => {
      btn.onclick = () => {
        const p = data.PATTERNS.find(x => x.id === btn.dataset.patCopy);
        if (p) copyText(p.code || p.script || '', 'Kode pola disalin.');
      };
    });
    view.querySelectorAll('[data-pat-sandbox]').forEach(btn => {
      btn.onclick = () => {
        const p = data.PATTERNS.find(x => x.id === btn.dataset.patSandbox);
        if (p) openInSandbox(p);
      };
    });
  }

  function openInSandbox(item) {
    ui.sandboxPreload = {
      title: item.title || 'Preset',
      module: item.module,
      code: item.code || item.script || '',
      stdin: item.stdin != null ? String(item.stdin) : '',
      socketInputs: socketInputsToText(item.socketInputs)
    };
    ui.sandboxCode = ui.sandboxPreload.code;
    ui.sandboxStdin = ui.sandboxPreload.stdin;
    ui.sandboxSocket = ui.sandboxPreload.socketInputs;
    saveDraft('sandbox', ui.sandboxCode);
    ui.sandboxLastResult = null;
    if (location.hash === '#h1/coding/sandbox') {
      ui.route = 'coding';
      ui.param = 'sandbox';
      renderCurrentView();
    } else {
      location.hash = '#h1/coding/sandbox';
    }
    showToast('Kode dimuat ke Sandbox Bebas.');
  }

  // ==================== 3. SUSUN KODE (PARSONS) ====================
  function normalizeParsonsDrill(raw) {
    const correctLines = [];
    const distractorLines = [];
    const lines = Array.isArray(raw.lines) ? raw.lines : [];
    lines.forEach((ln, idx) => {
      if (typeof ln === 'string') {
        const lead = (ln.match(/^ */) || [''])[0].length;
        correctLines.push({
          uid: raw.id + '-c-' + idx,
          text: ln.trimStart(),
          indent: Math.min(2, Math.floor(lead / 4)),
          blank: null,
          isDistractor: false
        });
        return;
      }
      const isDist = !!(ln.isDistractor || ln.distractor);
      const rawText = ln.text != null ? String(ln.text) : String(ln.code || '');
      const lead = (rawText.match(/^ */) || [''])[0].length;
      const indent = ln.indent != null ? Math.max(0, Math.min(2, Number(ln.indent))) : Math.min(2, Math.floor(lead / 4));
      const entry = {
        uid: ln.id || (raw.id + (isDist ? '-d-' : '-c-') + idx),
        text: rawText.trimStart(),
        indent,
        blank: ln.blank || null,
        isDistractor: isDist,
        order: ln.order != null ? Number(ln.order) : idx
      };
      if (isDist) distractorLines.push(entry);
      else correctLines.push(entry);
    });
    if (Array.isArray(raw.distractors)) {
      raw.distractors.forEach((d, idx) => {
        if (typeof d === 'string') {
          distractorLines.push({
            uid: raw.id + '-x-' + idx,
            text: d.trim(),
            indent: 0,
            blank: null,
            isDistractor: true
          });
        } else if (d) {
          distractorLines.push({
            uid: d.id || (raw.id + '-x-' + idx),
            text: String(d.text || d.code || '').trim(),
            indent: 0,
            blank: null,
            isDistractor: true
          });
        }
      });
    }
    const hasSolOrder = Array.isArray(raw.solutionOrder) && raw.solutionOrder.length > 0;
    if (hasSolOrder) {
      const rank = new Map();
      raw.solutionOrder.forEach((id, i) => rank.set(id, i));
      correctLines.sort((a, b) => {
        const ra = rank.has(a.uid) ? rank.get(a.uid) : 9999;
        const rb = rank.has(b.uid) ? rank.get(b.uid) : 9999;
        return ra - rb;
      });
    } else if (correctLines.some(l => l.order != null)) {
      correctLines.sort((a, b) => (a.order || 0) - (b.order || 0));
    }
    return {
      correctLines,
      distractorLines,
      hasDistractors: distractorLines.length > 0
    };
  }

  function createParsonsSession(raw) {
    const norm = normalizeParsonsDrill(raw);
    const allItems = shuffleArray(norm.correctLines.concat(norm.distractorLines)).map(item => ({
      uid: item.uid,
      indent: 0,
      blankVal: '',
      status: ''
    }));
    return {
      items: allItems,
      discarded: [],
      hintOpen: false,
      solutionOpen: false,
      feedback: null
    };
  }

  function findParsonsMeta(norm, uid) {
    return norm.correctLines.find(x => x.uid === uid) || norm.distractorLines.find(x => x.uid === uid) || null;
  }

  function renderParsonLineWithBlank(meta, item) {
    const text = meta.text;
    const blank = meta.blank;
    if (!blank) return '<code>' + escapeHtml(text) + '</code>';
    const placeholder = blank.placeholder || 'isi...';
    const markers = [blank.marker, blank.token, '{{blank}}', '____', '___'].filter(Boolean);
    let hit = '';
    for (const m of markers) {
      if (text.includes(m)) {
        hit = m;
        break;
      }
    }
    const inputHtml = '<input type="text" class="h1-inline-blank" data-blank-uid="' + escapeHtml(item.uid) +
      '" value="' + escapeHtml(item.blankVal || '') +
      '" placeholder="' + escapeHtml(placeholder) +
      '" spellcheck="false" autocomplete="off" autocapitalize="off">';
    if (!hit) {
      return '<code>' + escapeHtml(text) + ' </code>' + inputHtml;
    }
    const idx = text.indexOf(hit);
    return '<code>' + escapeHtml(text.slice(0, idx)) + '</code>' +
      inputHtml +
      '<code>' + escapeHtml(text.slice(idx + hit.length)) + '</code>';
  }

  function renderSusun(view, data) {
    if (!data.PARSONS_DRILLS.length) {
      view.innerHTML = '<div class="h1-card"><p>Belum ada latihan Susun Kode.</p></div>';
      return;
    }
    if (ui.param && data.PARSONS_DRILLS.some(d => d.id === ui.param)) {
      ui.parsonsSelectedId = ui.param;
      ui.param = '';
    }
    if (!ui.parsonsSelectedId || !data.PARSONS_DRILLS.some(d => d.id === ui.parsonsSelectedId)) {
      ui.parsonsSelectedId = data.PARSONS_DRILLS[0].id;
    }
    const drill = data.PARSONS_DRILLS.find(d => d.id === ui.parsonsSelectedId);
    const norm = normalizeParsonsDrill(drill);
    if (!ui.parsonsSessions[drill.id]) {
      ui.parsonsSessions[drill.id] = createParsonsSession(drill);
    }
    const sess = ui.parsonsSessions[drill.id];
    const done = state.parsonsDone.includes(drill.id);

    const picker = data.PARSONS_DRILLS.map((d, i) => {
      const active = d.id === drill.id;
      const isDone = state.parsonsDone.includes(d.id);
      return '<button type="button" class="h1-pill' + (active ? ' is-active' : '') +
        '" aria-pressed="' + (active ? 'true' : 'false') +
        '" data-parson-pick="' + escapeHtml(d.id) + '">' +
        escapeHtml(modLabel(d.module)) + ' · ' + escapeHtml(d.title || ('Latihan ' + (i + 1))) +
        (isDone ? ' (Selesai)' : '') + '</button>';
    }).join('');

    const listHtml = sess.items.map((item, idx) => {
      const meta = findParsonsMeta(norm, item.uid);
      if (!meta) return '';
      const indentCls = item.indent === 1 ? ' is-indent-1' : item.indent === 2 ? ' is-indent-2' : '';
      const statusCls = item.status === 'ok' ? ' is-correct' : item.status === 'wrong' ? ' is-wrong' : '';
      return '<div class="h1-parson-item' + indentCls + statusCls + '" data-pidx="' + idx + '">' +
        '<div class="h1-parson-code">' + renderParsonLineWithBlank(meta, item) + '</div>' +
        '<div class="h1-parson-actions">' +
          '<button type="button" class="btn btn-ghost" data-p-act="up" data-pidx="' + idx + '"' + (idx === 0 ? ' disabled' : '') + '>Naik</button>' +
          '<button type="button" class="btn btn-ghost" data-p-act="down" data-pidx="' + idx + '"' + (idx === sess.items.length - 1 ? ' disabled' : '') + '>Turun</button>' +
          '<button type="button" class="btn btn-ghost" data-p-act="left" data-pidx="' + idx + '"' + (item.indent <= 0 ? ' disabled' : '') + '>Kiri</button>' +
          '<button type="button" class="btn btn-ghost" data-p-act="right" data-pidx="' + idx + '"' + (item.indent >= 2 ? ' disabled' : '') + '>Kanan</button>' +
          (norm.hasDistractors
            ? '<button type="button" class="btn btn-ghost" data-p-act="discard" data-pidx="' + idx + '">Singkirkan</button>'
            : '') +
        '</div>' +
      '</div>';
    }).join('');

    const discardedHtml = norm.hasDistractors && sess.discarded.length
      ? '<div class="h1-card" style="margin-top:12px"><strong>Baris disingkirkan (' + sess.discarded.length + ')</strong>' +
        '<div class="h1-parsons-list">' +
        sess.discarded.map((item, idx) => {
          const meta = findParsonsMeta(norm, item.uid);
          if (!meta) return '';
          return '<div class="h1-parson-item"><code>' + escapeHtml(meta.text) + '</code>' +
            '<div class="h1-parson-actions"><button type="button" class="btn btn-ghost" data-p-restore="' + idx + '">Kembalikan</button></div></div>';
        }).join('') +
        '</div></div>'
      : '';

    const solutionText = norm.correctLines.map(ln => {
      let t = ln.text;
      if (ln.blank) {
        const ans = Array.isArray(ln.blank.answers)
          ? ln.blank.answers[0]
          : (Array.isArray(ln.blank.answer) ? ln.blank.answer[0] : (ln.blank.answer || ''));
        const markers = [ln.blank.marker, ln.blank.token, '{{blank}}', '____', '___'].filter(Boolean);
        for (const m of markers) {
          if (t.includes(m)) {
            t = t.replace(m, ans);
            break;
          }
        }
      }
      return '    '.repeat(ln.indent) + t;
    }).join('\n');

    view.innerHTML =
      '<div class="h1-filters">' + picker + '</div>' +
      '<div class="h1-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
          '<span class="h1-badge is-mod">' + escapeHtml(modLabel(drill.module)) + '</span>' +
          '<span class="h1-badge ' + (done ? 'is-ok' : '') + '">' + (done ? 'Selesai' : 'Belum lulus') + '</span>' +
        '</div>' +
        '<h2>' + escapeHtml(drill.title || drill.id) + '</h2>' +
        '<p>' + escapeHtml(drill.prompt || drill.goal || 'Susun baris ke urutan yang tepat, atur indentasi (Kiri/Kanan), dan isi bagian kosong.') + '</p>' +
        (norm.hasDistractors ? '<p><small>Perhatian: ada baris pengecoh. Gunakan tombol <strong>Singkirkan</strong> untuk memisahkannya.</small></p>' : '') +
        '<div class="h1-parsons-list">' + listHtml + '</div>' +
        discardedHtml +
        '<div class="h1-filters" style="margin-top:14px">' +
          '<button type="button" class="btn btn-primary" id="h1-p-check">Periksa Susunan</button>' +
          '<button type="button" class="btn btn-ghost" id="h1-p-hint">Petunjuk</button>' +
          '<button type="button" class="btn btn-ghost" id="h1-p-sol">' + (sess.solutionOpen ? 'Sembunyikan Susunan Benar' : 'Lihat Susunan Benar') + '</button>' +
          '<button type="button" class="btn btn-ghost" id="h1-p-shuffle">Acak Ulang</button>' +
        '</div>' +
        (sess.hintOpen && drill.hint
          ? '<div class="h1-feedback is-warn"><strong>Petunjuk:</strong> ' + escapeHtml(Array.isArray(drill.hint) ? drill.hint.join(' ') : drill.hint) + '</div>'
          : '') +
        (sess.feedback
          ? '<div class="h1-feedback ' + (sess.feedback.ok ? 'is-ok' : 'is-bad') + '">' +
              '<strong>' + escapeHtml(sess.feedback.title) + '</strong>' +
              (sess.feedback.detail ? '<p>' + escapeHtml(sess.feedback.detail) + '</p>' : '') +
            '</div>'
          : '') +
        (sess.solutionOpen
          ? '<pre class="h1-code-pre" style="margin-top:12px"><code>' + escapeHtml(solutionText) + '</code></pre>'
          : '') +
      '</div>';

    view.querySelectorAll('[data-parson-pick]').forEach(btn => {
      btn.onclick = () => {
        ui.parsonsSelectedId = btn.dataset.parsonPick;
        renderSusun(view, data);
      };
    });

    view.querySelectorAll('[data-blank-uid]').forEach(inp => {
      inp.oninput = () => {
        const target = sess.items.find(x => x.uid === inp.dataset.blankUid);
        if (target) {
          target.blankVal = inp.value;
          target.status = '';
        }
      };
    });

    view.querySelectorAll('[data-p-act]').forEach(btn => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.pidx);
        const act = btn.dataset.pAct;
        sess.items.forEach(x => { x.status = ''; });
        sess.feedback = null;
        if (act === 'up' && idx > 0) {
          const tmp = sess.items[idx - 1];
          sess.items[idx - 1] = sess.items[idx];
          sess.items[idx] = tmp;
        } else if (act === 'down' && idx < sess.items.length - 1) {
          const tmp = sess.items[idx + 1];
          sess.items[idx + 1] = sess.items[idx];
          sess.items[idx] = tmp;
        } else if (act === 'left') {
          sess.items[idx].indent = Math.max(0, sess.items[idx].indent - 1);
        } else if (act === 'right') {
          sess.items[idx].indent = Math.min(2, sess.items[idx].indent + 1);
        } else if (act === 'discard') {
          const removed = sess.items.splice(idx, 1)[0];
          if (removed) sess.discarded.push(removed);
        }
        renderSusun(view, data);
      };
    });

    view.querySelectorAll('[data-p-restore]').forEach(btn => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.pRestore);
        const item = sess.discarded.splice(idx, 1)[0];
        if (item) {
          item.status = '';
          sess.items.push(item);
          sess.feedback = null;
        }
        renderSusun(view, data);
      };
    });

    view.querySelector('#h1-p-hint').onclick = () => {
      sess.hintOpen = !sess.hintOpen;
      if (sess.hintOpen && !drill.hint) showToast('Tidak ada petunjuk tambahan untuk soal ini.');
      renderSusun(view, data);
    };
    view.querySelector('#h1-p-sol').onclick = () => {
      sess.solutionOpen = !sess.solutionOpen;
      renderSusun(view, data);
    };
    view.querySelector('#h1-p-shuffle').onclick = () => {
      ui.parsonsSessions[drill.id] = createParsonsSession(drill);
      renderSusun(view, data);
    };
    view.querySelector('#h1-p-check').onclick = () => {
      const issues = [];
      let distractorActive = 0;
      let orderErr = 0;
      let indentErr = 0;
      let blankErr = 0;
      const missingRequired = norm.correctLines.filter(cl => sess.discarded.some(d => d.uid === cl.uid));

      let expectedPtr = 0;
      sess.items.forEach(item => {
        const meta = findParsonsMeta(norm, item.uid);
        if (!meta) return;
        if (meta.isDistractor) {
          distractorActive++;
          item.status = 'wrong';
          return;
        }
        const expected = norm.correctLines[expectedPtr];
        const posOk = !!(expected && expected.uid === item.uid);
        const targetMeta = posOk ? expected : meta;
        const indentOk = item.indent === targetMeta.indent;
        let blankOk = true;
        if (targetMeta.blank) {
          const accepted = [];
          if (targetMeta.blank.answer != null) {
            if (Array.isArray(targetMeta.blank.answer)) accepted.push(...targetMeta.blank.answer);
            else accepted.push(targetMeta.blank.answer);
          }
          if (Array.isArray(targetMeta.blank.answers)) accepted.push(...targetMeta.blank.answers);
          if (Array.isArray(targetMeta.blank.accept)) accepted.push(...targetMeta.blank.accept);
          if (Array.isArray(targetMeta.blank.alternatives)) accepted.push(...targetMeta.blank.alternatives);
          blankOk = comparePyAnswer(item.blankVal, accepted);
        }
        if (!posOk) orderErr++;
        if (!indentOk) indentErr++;
        if (!blankOk) blankErr++;
        item.status = posOk && indentOk && blankOk ? 'ok' : 'wrong';
        expectedPtr++;
      });

      if (distractorActive) issues.push(distractorActive + ' baris pengecoh masih ada di susunan aktif.');
      if (missingRequired.length) issues.push(missingRequired.length + ' baris wajib masih berada di daftar disingkirkan.');
      if (orderErr) issues.push(orderErr + ' baris belum berada di urutan tepat.');
      if (indentErr) issues.push(indentErr + ' baris indentasinya belum sesuai.');
      if (blankErr) issues.push(blankErr + ' isian kosong belum tepat.');

      if (!issues.length) {
        uniquePush(state.parsonsDone, drill.id);
        saveState();
        sess.feedback = {
          ok: true,
          title: 'Tepat! Urutan, indentasi, dan isian sudah benar.',
          detail: drill.explanation || ''
        };
        showToast('Latihan Susun Kode selesai!');
      } else {
        sess.feedback = {
          ok: false,
          title: 'Masih ada bagian yang perlu diperbaiki.',
          detail: issues.join(' ')
        };
        addErrorLog({
          module: drill.module,
          source: 'Susun Kode',
          symptom: 'Salah susun pada: ' + (drill.title || drill.id),
          cause: issues.join(' '),
          rule: 'Cek urutan alur (header -> blok indentasi -> return/close) dan buang baris pengecoh.'
        });
      }
      renderSusun(view, data);
    };
  }

  // ==================== 4. HAFALAN SINTAKS ====================
  function renderHafalan(view, data) {
    const keyTotal = data.RECALL_DRILLS.filter(d => d.isKey).length;
    const filtered = data.RECALL_DRILLS.filter(d => {
      if (!matchesModFilter(d.module, ui.recallFilter)) return false;
      if (ui.recallWrongOnly && !state.recallWrong.includes(d.id)) return false;
      if (ui.recallKeyOnly && !d.isKey) return false;
      return true;
    });

    view.innerHTML =
      '<div class="h1-filters">' +
        renderFilterPills(ui.recallFilter, false) +
        '<button type="button" class="h1-pill' + (ui.recallKeyOnly ? ' is-active' : '') +
        '" aria-pressed="' + (ui.recallKeyOnly ? 'true' : 'false') +
        '" id="h1-rec-key-toggle">Sintaks Kunci (' + keyTotal + ')</button>' +
        '<button type="button" class="h1-pill' + (ui.recallWrongOnly ? ' is-active' : '') +
        '" aria-pressed="' + (ui.recallWrongOnly ? 'true' : 'false') +
        '" id="h1-rec-wrong-toggle">Ulangi yang Salah (' + state.recallWrong.length + ')</button>' +
      '</div>' +
      (filtered.length
        ? '<div class="h1-grid">' + filtered.map(d => {
            const isDone = state.recallDone.includes(d.id);
            const isWrong = state.recallWrong.includes(d.id);
            const statusBadge = isDone
              ? '<span class="h1-badge is-ok">Hafal</span>'
              : isWrong
                ? '<span class="h1-badge is-bad">Perlu ulang</span>'
                : '<span class="h1-badge">Belum diuji</span>';
            const fb = ui.recallFeedback[d.id];
            const val = ui.recallInputs[d.id] || '';
            const snippet = d.codeTemplate || d.template || d.code || d.snippet || '';
            const cardTitle = d.title || d.topic || '';
            const primaryAns = Array.isArray(d.answer)
              ? d.answer[0]
              : (d.answer != null ? String(d.answer) : (Array.isArray(d.answers) ? String(d.answers[0] || '') : ''));
            return '<article class="h1-recall-card h1-card' + (d.isKey ? ' is-key-drill' : '') + '" data-rec-card="' + escapeHtml(d.id) + '">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
                '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">' +
                  '<span class="h1-badge is-mod">' + escapeHtml(modLabel(d.module)) + '</span>' +
                  (d.isKey ? '<span class="h1-badge is-key">Sintaks Kunci</span>' : '') +
                '</div>' +
                statusBadge +
              '</div>' +
              (cardTitle ? '<h3>' + escapeHtml(cardTitle) + '</h3>' : '') +
              '<p>' + escapeHtml(d.prompt || '') + '</p>' +
              (snippet ? '<pre class="h1-code-pre"><code>' + escapeHtml(snippet) + '</code></pre>' : '') +
              '<input type="text" class="h1-recall-input" data-rec-input="' + escapeHtml(d.id) +
                '" value="' + escapeHtml(val) +
                '" placeholder="' + escapeHtml(d.placeholder || 'Ketik sintaks Python tepat di sini...') +
                '" spellcheck="false" autocomplete="off" autocapitalize="off">' +
              '<div class="h1-filters">' +
                '<button type="button" class="btn btn-primary" data-rec-check="' + escapeHtml(d.id) + '">Periksa</button>' +
                (d.hint ? '<button type="button" class="btn btn-ghost" data-rec-hint="' + escapeHtml(d.id) + '">Petunjuk</button>' : '') +
                '<button type="button" class="btn btn-ghost" data-rec-reveal="' + escapeHtml(d.id) + '">' +
                  (ui.recallRevealed[d.id] ? 'Tutup Jawaban' : 'Buka Jawaban') + '</button>' +
              '</div>' +
              (ui.recallHintOpen[d.id] && d.hint
                ? '<div class="h1-feedback is-warn"><strong>Petunjuk:</strong> ' + escapeHtml(d.hint) + '</div>'
                : '') +
              (d.explanation
                ? '<div class="h1-recall-note"><strong>Fungsi &amp; kegunaan:</strong> ' + escapeHtml(d.explanation) + '</div>'
                : '') +
              (ui.recallRevealed[d.id]
                ? '<div class="h1-feedback"><strong>Kunci:</strong> <code>' + escapeHtml(primaryAns) + '</code></div>'
                : '') +
              (fb
                ? '<div class="h1-feedback ' + (fb.ok ? 'is-ok' : 'is-bad') + '">' +
                    '<strong>' + escapeHtml(fb.ok ? 'Benar!' : 'Belum tepat.') + '</strong> ' +
                    (!fb.ok ? 'Kunci: <code>' + escapeHtml(primaryAns) + '</code>' : '') +
                  '</div>'
                : '') +
            '</article>';
          }).join('') + '</div>'
        : '<div class="h1-card"><p>' + (ui.recallWrongOnly
            ? 'Bagus! Tidak ada item hafalan yang perlu diulang pada filter ini.'
            : 'Tidak ada kartu hafalan untuk filter ini.') + '</p></div>');

    view.querySelectorAll('[data-mod-filter]').forEach(btn => {
      btn.onclick = () => {
        ui.recallFilter = btn.dataset.modFilter;
        renderHafalan(view, data);
      };
    });
    view.querySelector('#h1-rec-key-toggle').onclick = () => {
      ui.recallKeyOnly = !ui.recallKeyOnly;
      renderHafalan(view, data);
    };
    view.querySelector('#h1-rec-wrong-toggle').onclick = () => {
      ui.recallWrongOnly = !ui.recallWrongOnly;
      renderHafalan(view, data);
    };

    const checkRecall = id => {
      const drill = data.RECALL_DRILLS.find(x => x.id === id);
      if (!drill) return;
      const userVal = ui.recallInputs[id] || '';
      if (!userVal.trim()) {
        showToast('Ketik jawaban terlebih dahulu.');
        return;
      }
      const accepted = [];
      if (drill.answer != null) {
        if (Array.isArray(drill.answer)) accepted.push(...drill.answer);
        else accepted.push(drill.answer);
      }
      if (Array.isArray(drill.answers)) accepted.push(...drill.answers);
      if (Array.isArray(drill.accept)) accepted.push(...drill.accept);
      if (Array.isArray(drill.acceptableAnswers)) accepted.push(...drill.acceptableAnswers);
      if (Array.isArray(drill.alternatives)) accepted.push(...drill.alternatives);

      const ok = comparePyAnswer(userVal, accepted);
      ui.recallFeedback[id] = { ok };
      if (ok) {
        uniquePush(state.recallDone, id);
        removeVal(state.recallWrong, id);
        showToast('Jawaban tepat!');
      } else {
        uniquePush(state.recallWrong, id);
        removeVal(state.recallDone, id);
        addErrorLog({
          module: drill.module,
          source: 'Hafalan Sintaks',
          symptom: 'Salah sintaks: ' + (drill.title || drill.prompt || id).slice(0, 70),
          cause: 'Jawaban tertulis: ' + userVal.trim(),
          rule: 'Gunakan pola: ' + String(accepted[0] || '').trim()
        });
      }
      saveState();
      renderHafalan(view, data);
    };

    view.querySelectorAll('[data-rec-input]').forEach(inp => {
      inp.oninput = () => {
        ui.recallInputs[inp.dataset.recInput] = inp.value;
      };
      inp.onkeydown = e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          checkRecall(inp.dataset.recInput);
        }
      };
    });
    view.querySelectorAll('[data-rec-check]').forEach(btn => {
      btn.onclick = () => checkRecall(btn.dataset.recCheck);
    });
    view.querySelectorAll('[data-rec-hint]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.recHint;
        ui.recallHintOpen[id] = !ui.recallHintOpen[id];
        renderHafalan(view, data);
      };
    });
    view.querySelectorAll('[data-rec-reveal]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.recReveal;
        ui.recallRevealed[id] = !ui.recallRevealed[id];
        renderHafalan(view, data);
      };
    });
  }

  // ==================== 5. CARI BUG ====================
  function renderDebug(view, data) {
    const filtered = data.DEBUG_DRILLS.filter(d => matchesModFilter(d.module, ui.debugFilter));
    if (ui.param && data.DEBUG_DRILLS.some(d => d.id === ui.param)) {
      ui.debugSelectedId = ui.param;
      ui.debugFilter = 'ALL';
      ui.param = '';
    }
    const list = data.DEBUG_DRILLS.filter(d => matchesModFilter(d.module, ui.debugFilter));
    if (!list.length) {
      view.innerHTML =
        '<div class="h1-filters">' + renderFilterPills(ui.debugFilter, false) + '</div>' +
        '<div class="h1-card"><p>Tidak ada latihan Cari Bug untuk modul ini.</p></div>';
      view.querySelectorAll('[data-mod-filter]').forEach(btn => {
        btn.onclick = () => {
          ui.debugFilter = btn.dataset.modFilter;
          renderDebug(view, data);
        };
      });
      return;
    }
    if (!ui.debugSelectedId || !list.some(d => d.id === ui.debugSelectedId)) {
      ui.debugSelectedId = list[0].id;
    }
    const drill = list.find(d => d.id === ui.debugSelectedId) || filtered[0];
    const done = state.debugDone.includes(drill.id);
    const draftKey = 'debug:' + drill.id;
    const buggyCode = drill.buggyCode || drill.code || '';
    const fixedCode = drill.fixedCode || drill.solution || drill.modelCode || '';
    const currentCode = getDraft(draftKey, buggyCode);
    const showSocket = parseModuleNum(drill.module) === 10 || !!drill.socketInputs;
    const stdinVal = getDraft(draftKey + ':stdin', drill.stdin != null ? String(drill.stdin) : '');
    const sockVal = getDraft(draftKey + ':sock', socketInputsToText(drill.socketInputs));
    const hints = normalizeHints(drill.hints, drill.bugHint || drill.hint);
    const rootCause = drill.rootCause || drill.cause || '';
    const fixRule = drill.fixRule || drill.rule || drill.explanation || '';
    const runnerReady = !!(getRunner() && typeof getRunner().isReady === 'function' && getRunner().isReady());
    const last = ui.debugLastResult[drill.id];

    const pills = list.map(d =>
      '<button type="button" class="h1-pill' + (d.id === drill.id ? ' is-active' : '') +
      '" aria-pressed="' + (d.id === drill.id ? 'true' : 'false') +
      '" data-dbg-pick="' + escapeHtml(d.id) + '">' +
      escapeHtml(modLabel(d.module)) + ' · ' + escapeHtml(d.title || d.id) +
      (state.debugDone.includes(d.id) ? ' (Selesai)' : '') + '</button>'
    ).join('');

    view.innerHTML =
      '<div class="h1-filters">' + renderFilterPills(ui.debugFilter, false) + '</div>' +
      '<div class="h1-filters">' + pills + '</div>' +
      '<div class="h1-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
          '<span class="h1-badge is-mod">' + escapeHtml(modLabel(drill.module)) + '</span>' +
          '<span class="h1-badge ' + (done ? 'is-ok' : 'is-bad') + '">' + (done ? 'Berhasil diperbaiki' : 'Ada bug') + '</span>' +
        '</div>' +
        '<h2>' + escapeHtml(drill.title || drill.id) + '</h2>' +
        '<p><strong>Tujuan:</strong> ' + escapeHtml(drill.goal || drill.prompt || '') + '</p>' +
        '<p><strong>Gejala / Error:</strong> <span class="h1-badge is-bad">' + escapeHtml(drill.symptom || drill.error || 'Perilaku tidak sesuai') + '</span></p>' +
        '<div class="h1-editor-wrap">' +
          '<div class="h1-editor-bar"><span>Editor Python (Buggy Starter)</span><span id="h1-dbg-py-status">' + (runnerReady ? 'Python siap' : 'Python belum dimuat') + '</span></div>' +
          '<textarea id="h1-dbg-code" class="h1-code-area py" spellcheck="false" autocomplete="off" autocapitalize="off">' + escapeHtml(currentCode) + '</textarea>' +
        '</div>' +
        '<div class="h1-io-grid">' +
          '<label>Stdin (1 baris per input())<textarea id="h1-dbg-stdin" rows="3" spellcheck="false">' + escapeHtml(stdinVal) + '</textarea></label>' +
          (showSocket
            ? '<label>Perintah Klien Soket (1 per baris)<textarea id="h1-dbg-sock" rows="3" spellcheck="false">' + escapeHtml(sockVal) + '</textarea></label>'
            : '') +
        '</div>' +
        '<div class="h1-filters" style="margin-top:12px">' +
          '<button type="button" class="btn btn-primary" id="h1-dbg-run">Jalankan Python</button>' +
          '<button type="button" class="btn btn-primary" id="h1-dbg-check">Periksa Perbaikan</button>' +
          (hints.length ? '<button type="button" class="btn btn-ghost" id="h1-dbg-hint">Petunjuk Bug</button>' : '') +
          '<button type="button" class="btn btn-ghost" id="h1-dbg-sol">' + (ui.debugSolutionOpen[drill.id] ? 'Tutup Kode Benar' : 'Lihat Kode Benar') + '</button>' +
          '<button type="button" class="btn btn-ghost" id="h1-dbg-reset">Reset</button>' +
          '<button type="button" class="btn btn-ghost" id="h1-dbg-log">Catat ke Log</button>' +
        '</div>' +
        '<div id="h1-dbg-hints">' + renderStaticHintsHtml(getStaticHints(currentCode)) + '</div>' +
        (ui.debugHintOpen[drill.id] && hints.length
          ? '<div class="h1-feedback is-warn"><strong>Petunjuk:</strong> ' + escapeHtml(hints.join(' · ')) + '</div>'
          : '') +
        '<div id="h1-dbg-tests">' + (last && last.tests ? renderTestRows(last.tests) : '') + '</div>' +
        '<div id="h1-dbg-offer-py">' +
          (last && last.offerLoadPy
            ? '<div class="h1-feedback is-warn">Pemeriksaan offline selesai. Muat runtime Python untuk memverifikasi hasil eksekusi penuh. ' +
              '<button type="button" class="btn btn-ghost" id="h1-dbg-load-run">Muat Python & Uji Runtime</button></div>'
            : '') +
        '</div>' +
        '<div class="h1-console" id="h1-dbg-console"></div>' +
        (ui.debugSolutionOpen[drill.id] && fixedCode
          ? '<div style="margin-top:12px"><strong>Kode Benar</strong><pre class="h1-code-pre"><code>' + escapeHtml(fixedCode) + '</code></pre>' +
            (rootCause ? '<p><strong>Penyebab:</strong> ' + escapeHtml(rootCause) + '</p>' : '') +
            (fixRule ? '<p><strong>Aturan cegah:</strong> ' + escapeHtml(fixRule) + '</p>' : '') + '</div>'
          : '') +
      '</div>';

    const ta = view.querySelector('#h1-dbg-code');
    const stdinEl = view.querySelector('#h1-dbg-stdin');
    const sockEl = view.querySelector('#h1-dbg-sock');
    const conEl = view.querySelector('#h1-dbg-console');
    const hintsEl = view.querySelector('#h1-dbg-hints');
    const testsEl = view.querySelector('#h1-dbg-tests');
    const offerEl = view.querySelector('#h1-dbg-offer-py');

    safeEnhanceEditor(ta, { onRun: () => view.querySelector('#h1-dbg-run')?.click() });
    renderConsoleContent(conEl, last ? last.run : null, last && last.run ? (hasRunError(last.run) ? 'Error' : 'Selesai') : 'Siap', last && last.run ? (hasRunError(last.run) ? 'bad' : 'ok') : '');

    ta.oninput = () => saveDraft(draftKey, ta.value);
    stdinEl.oninput = () => saveDraft(draftKey + ':stdin', stdinEl.value);
    if (sockEl) sockEl.oninput = () => saveDraft(draftKey + ':sock', sockEl.value);

    const runCheck = async forceLoad => {
      const code = ta.value;
      hintsEl.innerHTML = renderStaticHintsHtml(getStaticHints(code));
      let runRes = null;
      const canRunNow = !!(getRunner() && typeof getRunner().isReady === 'function' && getRunner().isReady());
      if (forceLoad || canRunNow) {
        runRes = await executePython(code, {
          stdin: stdinEl.value,
          socketInputs: sockEl ? sockEl.value : ''
        }, conEl, hintsEl);
        const st = view.querySelector('#h1-dbg-py-status');
        if (st && runRes) st.textContent = 'Python siap';
      }
      const rows = evaluateCodingChecks(drill, code, runRes);
      const allPass = rows.every(r => r.pass);
      const offerLoad = !runRes && !forceLoad;
      ui.debugLastResult[drill.id] = { run: runRes, tests: rows, offerLoadPy: offerLoad };
      testsEl.innerHTML = renderTestRows(rows);
      offerEl.innerHTML = offerLoad
        ? '<div class="h1-feedback is-warn">Pemeriksaan token offline selesai. ' +
          '<button type="button" class="btn btn-ghost" id="h1-dbg-load-run">Muat Python & Uji Runtime</button></div>'
        : '';
      const loadBtn = view.querySelector('#h1-dbg-load-run');
      if (loadBtn) loadBtn.onclick = () => runCheck(true);

      if (allPass && runRes) {
        uniquePush(state.debugDone, drill.id);
        saveState();
        showToast('Perbaikan lulus semua pemeriksaan runtime!');
      } else if (allPass && !runRes) {
        showToast('Token wajib lolos. Uji dengan runtime Python untuk memastikan.');
      } else {
        addErrorLog({
          module: drill.module,
          source: 'Cari Bug',
          symptom: drill.symptom || drill.title || drill.id,
          cause: rootCause || rows.filter(r => !r.pass).map(r => r.label).join('; '),
          rule: fixRule || 'Periksa kembali baris penyebab bug.'
        });
      }
    };

    view.querySelectorAll('[data-mod-filter]').forEach(btn => {
      btn.onclick = () => {
        ui.debugFilter = btn.dataset.modFilter;
        renderDebug(view, data);
      };
    });
    view.querySelectorAll('[data-dbg-pick]').forEach(btn => {
      btn.onclick = () => {
        ui.debugSelectedId = btn.dataset.dbgPick;
        renderDebug(view, data);
      };
    });
    view.querySelector('#h1-dbg-run').onclick = async () => {
      const res = await executePython(ta.value, {
        stdin: stdinEl.value,
        socketInputs: sockEl ? sockEl.value : ''
      }, conEl, hintsEl);
      ui.debugLastResult[drill.id] = { ...(ui.debugLastResult[drill.id] || {}), run: res };
      const st = view.querySelector('#h1-dbg-py-status');
      if (st && res) st.textContent = 'Python siap';
    };
    view.querySelector('#h1-dbg-check').onclick = () => runCheck(false);
    const loadRunBtn = view.querySelector('#h1-dbg-load-run');
    if (loadRunBtn) loadRunBtn.onclick = () => runCheck(true);

    const hintBtn = view.querySelector('#h1-dbg-hint');
    if (hintBtn) {
      hintBtn.onclick = () => {
        ui.debugHintOpen[drill.id] = !ui.debugHintOpen[drill.id];
        renderDebug(view, data);
      };
    }
    view.querySelector('#h1-dbg-sol').onclick = () => {
      ui.debugSolutionOpen[drill.id] = !ui.debugSolutionOpen[drill.id];
      renderDebug(view, data);
    };
    view.querySelector('#h1-dbg-reset').onclick = () => {
      saveDraft(draftKey, buggyCode);
      saveDraft(draftKey + ':stdin', drill.stdin != null ? String(drill.stdin) : '');
      if (sockEl) saveDraft(draftKey + ':sock', socketInputsToText(drill.socketInputs));
      ui.debugLastResult[drill.id] = null;
      renderDebug(view, data);
    };
    view.querySelector('#h1-dbg-log').onclick = () => {
      const added = addErrorLog({
        module: drill.module,
        source: 'Cari Bug',
        symptom: drill.symptom || drill.title || drill.id,
        cause: rootCause || drill.goal || 'Bug dari latihan Cari Bug.',
        rule: fixRule || 'Uji ulang kode setelah memperbaiki.'
      });
      showToast(added ? 'Dicatat ke Log Kesalahan.' : 'Sudah ada di Log Kesalahan aktif.');
    };
  }

  // ==================== 6. LIVE CODING & SANDBOX BEBAS ====================
  function renderCoding(view, data) {
    const isSandbox = ui.param === 'sandbox';
    if (!isSandbox && ui.param && data.CODING_BANK.some(p => p.id === ui.param)) {
      ui.codingSelectedId = ui.param;
      ui.codingFilter = 'ALL';
    }
    const filtered = data.CODING_BANK.filter(p => matchesModFilter(p.module, ui.codingFilter));
    if (!isSandbox && (!ui.codingSelectedId || !data.CODING_BANK.some(p => p.id === ui.codingSelectedId))) {
      ui.codingSelectedId = data.CODING_BANK[0] ? data.CODING_BANK[0].id : '';
    }

    const problemPills =
      '<a class="h1-pill' + (isSandbox ? ' is-active' : '') + '" href="#h1/coding/sandbox">Sandbox Bebas</a>' +
      filtered.map(p => {
        const active = !isSandbox && p.id === ui.codingSelectedId;
        const done = state.codingDone.includes(p.id);
        return '<a class="h1-pill' + (active ? ' is-active' : '') +
          '" href="#h1/coding/' + encodeURIComponent(p.id) + '">' +
          escapeHtml(modLabel(p.module)) + ' · ' + escapeHtml(p.title || p.id) +
          (done ? ' (Selesai)' : '') + '</a>';
      }).join('');

    const topNav =
      '<div class="h1-filters">' + renderFilterPills(ui.codingFilter, false) + '</div>' +
      '<div class="h1-filters">' + problemPills + '</div>';

    if (isSandbox || !ui.codingSelectedId) {
      renderSandboxBody(view, data, topNav);
      return;
    }

    const problem = data.CODING_BANK.find(p => p.id === ui.codingSelectedId);
    if (!problem) {
      renderSandboxBody(view, data, topNav);
      return;
    }
    renderProblemBody(view, data, topNav, problem);
  }

  function renderSandboxBody(view, data, topNav) {
    if (ui.sandboxCode === null) {
      ui.sandboxCode = getDraft('sandbox', '# Tulis kode Python 3 bebas di sini\nprint("Halo, Python!")\n');
    }
    const runnerReady = !!(getRunner() && typeof getRunner().isReady === 'function' && getRunner().isReady());
    const presetOpts = data.PATTERNS.map(p =>
      '<option value="' + escapeHtml(p.id) + '">' + escapeHtml(modLabel(p.module)) + ' - ' + escapeHtml(p.title || p.id) + '</option>'
    ).join('');

    view.innerHTML =
      topNav +
      '<div class="h1-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">' +
          '<div><span class="h1-badge is-mod">Sandbox Bebas</span><h2>Editor Python 3</h2></div>' +
          '<label>Muat Preset Pola ' +
            '<select id="h1-sb-preset"><option value="">Pilih preset M6-M10...</option>' + presetOpts + '</select>' +
          '</label>' +
        '</div>' +
        '<div class="h1-editor-wrap">' +
          '<div class="h1-editor-bar"><span>sandbox.py</span><span id="h1-sb-py-status">' + (runnerReady ? 'Python siap' : 'Python belum dimuat') + '</span></div>' +
          '<textarea id="h1-sb-code" class="h1-code-area py" spellcheck="false" autocomplete="off" autocapitalize="off">' + escapeHtml(ui.sandboxCode) + '</textarea>' +
        '</div>' +
        '<div class="h1-io-grid">' +
          '<label>Stdin (1 baris per input())<textarea id="h1-sb-stdin" rows="3" spellcheck="false">' + escapeHtml(ui.sandboxStdin) + '</textarea></label>' +
          '<label>Perintah Klien Soket M10 (opsional, 1 per baris)<textarea id="h1-sb-sock" rows="3" spellcheck="false" placeholder="nama\nNIM\nexit">' + escapeHtml(ui.sandboxSocket) + '</textarea></label>' +
        '</div>' +
        '<div class="h1-filters" style="margin-top:12px">' +
          '<button type="button" class="btn btn-primary" id="h1-sb-run">Jalankan Python</button>' +
          '<button type="button" class="btn btn-ghost" id="h1-sb-copy">Salin Kode</button>' +
          '<button type="button" class="btn btn-ghost" id="h1-sb-clear">Bersihkan</button>' +
        '</div>' +
        '<div id="h1-sb-hints">' + renderStaticHintsHtml(getStaticHints(ui.sandboxCode)) + '</div>' +
        '<div class="h1-console" id="h1-sb-console"></div>' +
      '</div>';

    bindModFilterReload(view, data, () => renderCoding(view, data));
    const ta = view.querySelector('#h1-sb-code');
    const stdinEl = view.querySelector('#h1-sb-stdin');
    const sockEl = view.querySelector('#h1-sb-sock');
    const conEl = view.querySelector('#h1-sb-console');
    const hintsEl = view.querySelector('#h1-sb-hints');
    const presetSel = view.querySelector('#h1-sb-preset');

    safeEnhanceEditor(ta, { onRun: () => view.querySelector('#h1-sb-run')?.click() });
    renderConsoleContent(conEl, ui.sandboxLastResult, ui.sandboxLastResult ? (hasRunError(ui.sandboxLastResult) ? 'Error' : 'Selesai') : 'Siap', ui.sandboxLastResult ? (hasRunError(ui.sandboxLastResult) ? 'bad' : 'ok') : '');

    ta.oninput = () => {
      ui.sandboxCode = ta.value;
      saveDraft('sandbox', ta.value);
    };
    stdinEl.oninput = () => { ui.sandboxStdin = stdinEl.value; };
    sockEl.oninput = () => { ui.sandboxSocket = sockEl.value; };

    presetSel.onchange = () => {
      const p = data.PATTERNS.find(x => x.id === presetSel.value);
      if (!p) return;
      ui.sandboxCode = p.code || p.script || '';
      ui.sandboxStdin = p.stdin != null ? String(p.stdin) : '';
      ui.sandboxSocket = socketInputsToText(p.socketInputs);
      saveDraft('sandbox', ui.sandboxCode);
      ui.sandboxLastResult = null;
      renderSandboxBody(view, data, topNav);
      showToast('Preset ' + (p.title || p.id) + ' dimuat.');
    };

    view.querySelector('#h1-sb-run').onclick = async () => {
      const res = await executePython(ta.value, {
        stdin: stdinEl.value,
        socketInputs: sockEl.value
      }, conEl, hintsEl);
      ui.sandboxLastResult = res;
      const st = view.querySelector('#h1-sb-py-status');
      if (st && res) st.textContent = 'Python siap';
    };
    view.querySelector('#h1-sb-copy').onclick = () => copyText(ta.value, 'Kode sandbox disalin.');
    view.querySelector('#h1-sb-clear').onclick = () => {
      ui.sandboxCode = '';
      ui.sandboxStdin = '';
      ui.sandboxSocket = '';
      ui.sandboxLastResult = null;
      saveDraft('sandbox', '');
      renderSandboxBody(view, data, topNav);
    };
  }

  function renderProblemBody(view, data, topNav, problem) {
    const draftKey = 'coding:' + problem.id;
    const starter = problem.starterCode || problem.starter || '';
    const modelCode = problem.modelSolution || problem.modelCode || problem.solution || '';
    const currentCode = getDraft(draftKey, starter);
    const stdinVal = getDraft(draftKey + ':stdin', problem.stdin != null ? String(problem.stdin) : '');
    const sockVal = getDraft(draftKey + ':sock', socketInputsToText(problem.socketInputs));
    const showSocket = parseModuleNum(problem.module) === 10 || !!problem.socketInputs;
    const subgoals = normalizeSubgoals(problem.subgoals);
    const hints = normalizeHints(problem.hints, problem.hint);
    const hintStep = ui.codingHintStep[problem.id] || 0;
    const done = state.codingDone.includes(problem.id);
    const runnerReady = !!(getRunner() && typeof getRunner().isReady === 'function' && getRunner().isReady());
    const lastRes = ui.codingLastResult[problem.id] || null;
    const lastTests = ui.codingLastTests[problem.id] || null;
    const diffOpen = !!ui.codingDiffOpen[problem.id];
    const modelOpen = !!ui.codingModelOpen[problem.id];

    view.innerHTML =
      topNav +
      '<div class="h1-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
            '<span class="h1-badge is-mod">' + escapeHtml(modLabel(problem.module)) + '</span>' +
            (problem.difficulty ? '<span class="h1-badge">' + escapeHtml(problem.difficulty) + '</span>' : '') +
            (problem.isExamReplacementFor ? '<span class="h1-badge is-warn">Pengganti Esai ' + escapeHtml(String(problem.isExamReplacementFor).toUpperCase()) + '</span>' : '') +
          '</div>' +
          '<span class="h1-badge ' + (done ? 'is-ok' : '') + '">' + (done ? 'Selesai' : 'Belum selesai') + '</span>' +
        '</div>' +
        '<h2>' + escapeHtml(problem.title || problem.id) + '</h2>' +
        '<p>' + escapeHtml(problem.prompt || problem.description || '') + '</p>' +
        (Array.isArray(problem.learningSteps) && problem.learningSteps.length
          ? '<div class="h1-tcp-flow" aria-label="Alur belajar berurutan">' +
            problem.learningSteps.map(step =>
              '<div class="h1-tcp-step"><strong>' + escapeHtml(step.title) + '</strong><span>' + escapeHtml(step.detail) + '</span></div>'
            ).join('') +
            '</div>'
          : '') +
        (subgoals.length
          ? '<div class="h1-subgoals"><strong>Subgoal (centang bertahap):</strong>' +
            subgoals.map((sg, idx) =>
              '<label><input type="checkbox" data-sg-idx="' + idx + '"' + (isSubgoalChecked(problem.id, idx) ? ' checked' : '') + '> ' +
              escapeHtml((idx + 1) + '. ' + sg) + '</label>'
            ).join('') + '</div>'
          : '') +
        (hints.length
          ? '<div class="h1-filters" style="margin-top:8px">' +
              '<button type="button" class="btn btn-ghost" id="h1-cd-hint-btn">' +
                (hintStep === 0 ? 'Tampilkan Petunjuk (1/' + hints.length + ')'
                  : hintStep < hints.length ? 'Petunjuk Berikutnya (' + (hintStep + 1) + '/' + hints.length + ')'
                  : 'Sembunyikan Petunjuk') +
              '</button>' +
            '</div>' +
            (hintStep > 0
              ? '<div class="h1-feedback is-warn">' +
                  hints.slice(0, hintStep).map((h, i) => '<p><strong>Petunjuk ' + (i + 1) + ':</strong> ' + escapeHtml(h) + '</p>').join('') +
                '</div>'
              : '')
          : '') +
        '<div class="h1-editor-wrap">' +
          '<div class="h1-editor-bar"><span>' + escapeHtml(problem.id) + '.py</span><span id="h1-cd-py-status">' + (runnerReady ? 'Python siap' : 'Python belum dimuat') + '</span></div>' +
          '<textarea id="h1-cd-code" class="h1-code-area py" spellcheck="false" autocomplete="off" autocapitalize="off">' + escapeHtml(currentCode) + '</textarea>' +
        '</div>' +
        '<div class="h1-io-grid' + (showSocket ? '' : ' is-single') + '">' +
          '<div class="h1-io-field">' +
            '<label for="h1-cd-stdin">Stdin (1 baris per input())</label>' +
            '<textarea id="h1-cd-stdin" rows="3" spellcheck="false">' + escapeHtml(stdinVal) + '</textarea>' +
          '</div>' +
          (showSocket
            ? '<div class="h1-io-field">' +
                '<label for="h1-cd-sock">Perintah Klien Soket (1 per baris, dikirim ke server)</label>' +
                '<textarea id="h1-cd-sock" rows="3" spellcheck="false">' + escapeHtml(sockVal) + '</textarea>' +
              '</div>'
            : '') +
        '</div>' +
        '<div class="h1-filters" style="margin-top:12px">' +
          '<button type="button" class="btn btn-primary" id="h1-cd-run">Jalankan Python</button>' +
          '<button type="button" class="btn btn-primary" id="h1-cd-test">Uji Otomatis</button>' +
          (modelCode ? '<button type="button" class="btn btn-ghost" id="h1-cd-model-toggle">' + (modelOpen ? 'Sembunyikan Kunci' : 'Tampilkan Kunci') + '</button>' : '') +
          (modelCode ? '<button type="button" class="btn btn-ghost" id="h1-cd-diff">' + (diffOpen ? 'Tutup Bandingkan' : 'Bandingkan Kunci') + '</button>' : '') +
          '<button type="button" class="btn btn-ghost" id="h1-cd-reset">Reset</button>' +
          '<button type="button" class="btn btn-ghost" id="h1-cd-done">' + (done ? 'Batal Tandai Selesai' : 'Tandai Selesai') + '</button>' +
        '</div>' +
        '<div id="h1-cd-hints">' + renderStaticHintsHtml(getStaticHints(currentCode)) + '</div>' +
        '<div id="h1-cd-tests">' + (lastTests ? renderTestRows(lastTests) : '') + '</div>' +
        '<div id="h1-cd-fail-log"></div>' +
        '<div class="h1-console" id="h1-cd-console"></div>' +
        (modelOpen && modelCode
          ? '<div class="h1-key-panel">' +
              '<div class="h1-key-head">' +
                '<strong>' + (problem.clientCode ? 'Kunci Jawaban Utuh (Server &amp; Klien TCP)' : 'Kunci Jawaban Utuh') + '</strong>' +
                '<div class="h1-filters">' +
                  '<button type="button" class="btn btn-primary" id="h1-cd-load-key">Muat Kunci ke Editor &amp; Jalankan</button>' +
                  '<button type="button" class="btn btn-ghost" id="h1-cd-copy-server">Salin Server</button>' +
                  (problem.clientCode ? '<button type="button" class="btn btn-ghost" id="h1-cd-copy-client">Salin Klien</button>' : '') +
                '</div>' +
              '</div>' +
              '<div class="h1-key-grid' + (problem.clientCode ? ' has-client' : '') + '">' +
                '<div class="h1-code-wrap">' +
                  '<div class="h1-code-head"><span>' + (problem.clientCode ? 'server.py (Terminal 1)' : escapeHtml(problem.id) + '.py') + '</span></div>' +
                  '<pre class="h1-code-pre"><code>' + escapeHtml(modelCode) + '</code></pre>' +
                '</div>' +
                (problem.clientCode
                  ? '<div class="h1-code-wrap">' +
                      '<div class="h1-code-head"><span>client.py (Terminal 2)</span></div>' +
                      '<pre class="h1-code-pre"><code>' + escapeHtml(problem.clientCode) + '</code></pre>' +
                    '</div>'
                  : '') +
              '</div>' +
              (problem.explanation ? '<p>' + escapeHtml(problem.explanation) + '</p>' : '') +
              (problem.clientCode ? '<p><strong>Catatan uji di browser:</strong> Tombol <em>Jalankan Python</em> menjalankan kode server di editor secara hidup lalu mengirim semua baris dari <em>Perintah Klien Soket</em> satu per satu sehingga kamu bisa melihat alur server-klien tanpa membuka dua terminal.</p>' : '') +
            '</div>'
          : '') +
        (diffOpen && modelCode
          ? '<div style="margin-top:12px">' + renderDiffHtml(currentCode, modelCode) + '</div>'
          : '') +
      '</div>';

    bindModFilterReload(view, data, () => renderCoding(view, data));
    const ta = view.querySelector('#h1-cd-code');
    const stdinEl = view.querySelector('#h1-cd-stdin');
    const sockEl = view.querySelector('#h1-cd-sock');
    const conEl = view.querySelector('#h1-cd-console');
    const hintsEl = view.querySelector('#h1-cd-hints');
    const testsEl = view.querySelector('#h1-cd-tests');
    const failLogEl = view.querySelector('#h1-cd-fail-log');

    safeEnhanceEditor(ta, { onRun: () => view.querySelector('#h1-cd-run')?.click() });
    renderConsoleContent(conEl, lastRes, lastRes ? (hasRunError(lastRes) ? 'Error' : 'Selesai') : 'Siap', lastRes ? (hasRunError(lastRes) ? 'bad' : 'ok') : '');

    ta.oninput = () => saveDraft(draftKey, ta.value);
    stdinEl.oninput = () => saveDraft(draftKey + ':stdin', stdinEl.value);
    if (sockEl) sockEl.oninput = () => saveDraft(draftKey + ':sock', sockEl.value);

    view.querySelectorAll('[data-sg-idx]').forEach(cb => {
      cb.onchange = () => setSubgoalChecked(problem.id, Number(cb.dataset.sgIdx), cb.checked);
    });

    const hintBtn = view.querySelector('#h1-cd-hint-btn');
    if (hintBtn) {
      hintBtn.onclick = () => {
        ui.codingHintStep[problem.id] = hintStep < hints.length ? hintStep + 1 : 0;
        renderProblemBody(view, data, topNav, problem);
      };
    }

    view.querySelector('#h1-cd-run').onclick = async () => {
      const res = await executePython(ta.value, {
        stdin: stdinEl.value,
        socketInputs: sockEl ? sockEl.value : '',
        files: problem.initialFiles || problem.files
      }, conEl, hintsEl);
      ui.codingLastResult[problem.id] = res;
      const st = view.querySelector('#h1-cd-py-status');
      if (st && res) st.textContent = 'Python siap';
    };

    view.querySelector('#h1-cd-test').onclick = async () => {
      const res = await executePython(ta.value, {
        stdin: stdinEl.value,
        socketInputs: sockEl ? sockEl.value : '',
        files: problem.initialFiles || problem.files
      }, conEl, hintsEl);
      ui.codingLastResult[problem.id] = res;
      const st = view.querySelector('#h1-cd-py-status');
      if (st && res) st.textContent = 'Python siap';
      if (!res) return;
      const rows = evaluateCodingChecks(problem, ta.value, res);
      ui.codingLastTests[problem.id] = rows;
      testsEl.innerHTML = renderTestRows(rows);
      const failed = rows.filter(r => !r.pass);
      if (!failed.length) {
        uniquePush(state.codingDone, problem.id);
        saveState();
        failLogEl.innerHTML = '';
        showToast('Semua uji otomatis lulus! Soal ditandai selesai.');
      } else {
        failLogEl.innerHTML = '<div class="h1-filters" style="margin-top:8px"><button type="button" class="btn btn-ghost" id="h1-cd-send-log">Catat Kegagalan ke Log</button></div>';
        view.querySelector('#h1-cd-send-log').onclick = () => {
          addErrorLog({
            module: problem.module,
            source: 'Live Coding',
            symptom: 'Gagal uji pada: ' + (problem.title || problem.id),
            cause: failed.map(f => f.label).join('; '),
            rule: 'Perbaiki bagian gagal lalu jalankan Uji Otomatis ulang.'
          });
          showToast('Kegagalan dicatat ke Log Kesalahan.');
        };
      }
    };

    const diffBtn = view.querySelector('#h1-cd-diff');
    if (diffBtn) {
      diffBtn.onclick = () => {
        ui.codingDiffOpen[problem.id] = !diffOpen;
        renderProblemBody(view, data, topNav, problem);
      };
    }
    const modelBtn = view.querySelector('#h1-cd-model-toggle');
    if (modelBtn) {
      modelBtn.onclick = () => {
        ui.codingModelOpen[problem.id] = !modelOpen;
        renderProblemBody(view, data, topNav, problem);
      };
    }
    const loadKeyBtn = view.querySelector('#h1-cd-load-key');
    if (loadKeyBtn && modelCode) {
      loadKeyBtn.onclick = async () => {
        ta.value = modelCode;
        saveDraft(draftKey, modelCode);
        showToast('Kunci dimuat ke editor. Menjalankan simulasi...');
        const res = await executePython(ta.value, {
          stdin: stdinEl.value,
          socketInputs: sockEl ? sockEl.value : '',
          files: problem.initialFiles || problem.files
        }, conEl, hintsEl);
        ui.codingLastResult[problem.id] = res;
        const st = view.querySelector('#h1-cd-py-status');
        if (st && res) st.textContent = 'Python siap';
        if (conEl && typeof conEl.scrollIntoView === 'function') {
          conEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      };
    }
    const copyServerBtn = view.querySelector('#h1-cd-copy-server');
    if (copyServerBtn && modelCode) {
      copyServerBtn.onclick = () => {
        navigator.clipboard?.writeText(modelCode).then(
          () => showToast('Kode server disalin.'),
          () => showToast('Gagal menyalin otomatis.')
        );
      };
    }
    const copyClientBtn = view.querySelector('#h1-cd-copy-client');
    if (copyClientBtn && problem.clientCode) {
      copyClientBtn.onclick = () => {
        navigator.clipboard?.writeText(problem.clientCode).then(
          () => showToast('Kode klien disalin.'),
          () => showToast('Gagal menyalin otomatis.')
        );
      };
    }
    view.querySelector('#h1-cd-reset').onclick = () => {
      saveDraft(draftKey, starter);
      saveDraft(draftKey + ':stdin', problem.stdin != null ? String(problem.stdin) : '');
      if (sockEl) saveDraft(draftKey + ':sock', socketInputsToText(problem.socketInputs));
      ui.codingLastResult[problem.id] = null;
      ui.codingLastTests[problem.id] = null;
      renderProblemBody(view, data, topNav, problem);
    };
    view.querySelector('#h1-cd-done').onclick = () => {
      if (state.codingDone.includes(problem.id)) {
        removeVal(state.codingDone, problem.id);
        showToast('Tanda selesai dihapus.');
      } else {
        uniquePush(state.codingDone, problem.id);
        showToast('Soal ditandai selesai.');
      }
      saveState();
      renderProblemBody(view, data, topNav, problem);
    };
  }

  function bindModFilterReload(view, data, cb) {
    view.querySelectorAll('[data-mod-filter]').forEach(btn => {
      btn.onclick = () => {
        ui.codingFilter = btn.dataset.modFilter;
        if (ui.param === 'sandbox') ui.param = '';
        cb();
      };
    });
  }

  // ==================== 7. UJIAN TERTUTUP ====================
  function pickExamQuestions(bank, count) {
    const byMod = {};
    MODULE_NUMS.forEach(m => { byMod[m] = []; });
    const extras = [];
    bank.forEach(p => {
      const m = parseModuleNum(p.module);
      if (byMod[m]) byMod[m].push(p);
      else extras.push(p);
    });
    MODULE_NUMS.forEach(m => { byMod[m] = shuffleArray(byMod[m]); });
    const picked = [];
    const used = new Set();
    let round = 0;
    while (picked.length < count && round < 10) {
      for (const m of MODULE_NUMS) {
        if (picked.length >= count) break;
        const candidate = byMod[m][round];
        if (candidate && !used.has(candidate.id)) {
          picked.push(candidate);
          used.add(candidate.id);
        }
      }
      round++;
    }
    if (picked.length < count) {
      const leftovers = shuffleArray(bank.concat(extras).filter(p => !used.has(p.id)));
      for (const p of leftovers) {
        if (picked.length >= count) break;
        picked.push(p);
      }
    }
    return picked;
  }

  function startExam(data) {
    const presets = getExamPresets();
    const preset = presets[ui.examConfig.modeKey] || presets.kilat;
    const questions = pickExamQuestions(data.CODING_BANK, preset.count);
    if (!questions.length) {
      showToast('Bank soal Live Coding belum tersedia.');
      return;
    }
    const answers = {};
    const stdins = {};
    const socks = {};
    questions.forEach(q => {
      answers[q.id] = q.starterCode || q.starter || '';
      stdins[q.id] = q.stdin != null ? String(q.stdin) : '';
      socks[q.id] = socketInputsToText(q.socketInputs);
    });
    ui.examResult = null;
    ui.exam = {
      active: true,
      modeKey: preset.key,
      modeLabel: preset.label,
      allowCompiler: !!ui.examConfig.allowCompiler,
      totalSec: preset.minutes * 60,
      remainingSec: preset.minutes * 60,
      startedAt: Date.now(),
      currentIdx: 0,
      questions,
      answers,
      stdins,
      socks,
      lastRuns: {},
      lastTests: {}
    };
    document.body.classList.add('exam-locked');
    startExamTicker();
    renderCurrentView();
  }

  function startExamTicker() {
    stopExamTimer();
    ui.examTimer = setInterval(() => {
      if (!ui.exam || !ui.exam.active || ui.route !== 'ujian') {
        stopExamTimer();
        return;
      }
      ui.exam.remainingSec = Math.max(0, ui.exam.remainingSec - 1);
      const timerEl = document.querySelector('#h1-exam-timer');
      if (timerEl) {
        timerEl.textContent = formatDuration(ui.exam.remainingSec);
        timerEl.classList.toggle('is-urgent', ui.exam.remainingSec < 300);
      }
      if (ui.exam.remainingSec <= 0) {
        stopExamTimer();
        showToast('Waktu ujian habis. Mengumpulkan jawaban...');
        submitExam(false);
      }
    }, 1000);
  }

  async function submitExam(forceRuntimeGrade) {
    if (!ui.exam) return;
    const exam = ui.exam;
    stopExamTimer();
    exam.active = false;
    document.body.classList.remove('exam-locked');

    const durationSec = Math.max(1, Math.min(exam.totalSec, Math.round((Date.now() - exam.startedAt) / 1000)));
    const runner = getRunner();
    const runnerReady = !!(runner && typeof runner.isReady === 'function' && runner.isReady());
    const useRuntime = forceRuntimeGrade || (exam.allowCompiler && runnerReady);

    if (forceRuntimeGrade && !runnerReady) {
      const dummy = document.createElement('div');
      await ensurePyodide(dummy);
    }
    const canRun = !!(getRunner() && typeof getRunner().isReady === 'function' && getRunner().isReady()) && useRuntime;

    const details = [];
    const byModule = {};
    MODULE_NUMS.forEach(m => { byModule[m] = { pass: 0, total: 0 }; });

    for (const q of exam.questions) {
      const code = exam.answers[q.id] || '';
      let runRes = exam.lastRuns[q.id] || null;
      if (canRun && code.trim()) {
        try {
          runRes = await getRunner().run(code, {
            stdin: exam.stdins[q.id] || '',
            socketInputs: normalizeSocketInputs(exam.socks[q.id]),
            initialFiles: q.initialFiles || q.files
          });
        } catch (err) {
          runRes = { ok: false, errorMsg: String(err && err.message ? err.message : err) };
        }
      }
      const rows = evaluateCodingChecks(q, code, canRun ? runRes : null);
      const passed = rows.length > 0 && rows.every(r => r.pass) && !!code.trim();
      const m = parseModuleNum(q.module);
      if (byModule[m]) {
        byModule[m].total++;
        if (passed) byModule[m].pass++;
      }
      details.push({
        id: q.id,
        module: q.module,
        title: q.title || q.id,
        passed,
        rows,
        codeEmpty: !code.trim(),
        usedRuntime: canRun
      });
    }

    const score = details.filter(d => d.passed).length;
    const total = details.length;
    const result = {
      ts: Date.now(),
      mode: exam.modeLabel,
      score,
      total,
      durationSec,
      gradedWithRuntime: canRun,
      byModule,
      details,
      examSnapshot: exam
    };
    ui.examResult = result;
    ui.exam = null;

    if (!forceRuntimeGrade) {
      state.examHistory.unshift({
        ts: result.ts,
        mode: result.mode,
        score: result.score,
        total: result.total,
        durationSec: result.durationSec
      });
      if (state.examHistory.length > 20) state.examHistory = state.examHistory.slice(0, 20);
      saveState();
    } else if (state.examHistory.length) {
      state.examHistory[0].score = result.score;
      saveState();
    }

    renderCurrentView();
  }

  function renderUjian(view, data) {
    if (ui.exam && ui.exam.active) {
      renderExamActive(view);
      return;
    }
    if (ui.examResult) {
      renderExamResult(view, data);
      return;
    }
    renderExamConfig(view, data);
  }

  function renderExamConfig(view, data) {
    const presets = getExamPresets();
    const pausedNote = ui.exam && !ui.exam.active
      ? '<div class="h1-feedback is-warn"><strong>Sesi ujian sebelumnya dijeda.</strong> Anda dapat melanjutkan atau mulai sesi baru.' +
        '<div class="h1-filters" style="margin-top:8px"><button type="button" class="btn btn-primary" id="h1-ex-resume">Lanjutkan Sesi</button>' +
        '<button type="button" class="btn btn-ghost" id="h1-ex-discard">Buang Sesi</button></div></div>'
      : '';

    const historyHtml = state.examHistory.length
      ? '<section class="h1-card"><h3>Riwayat Simulasi Ujian</h3>' +
        '<div class="tablebox" tabindex="0"><table class="h1-trap-table"><thead><tr><th>Waktu</th><th>Mode</th><th>Skor</th><th>Durasi</th></tr></thead><tbody>' +
        state.examHistory.slice(0, 8).map(h =>
          '<tr><td>' + escapeHtml(formatDate(h.ts)) + '</td><td>' + escapeHtml(h.mode) + '</td>' +
          '<td><strong>' + h.score + '/' + h.total + '</strong></td><td>' + formatDuration(h.durationSec) + '</td></tr>'
        ).join('') +
        '</tbody></table></div></section>'
      : '';

    view.innerHTML =
      pausedNote +
      '<section class="h1-card">' +
        '<span class="h1-badge is-bad">Mode Closed-Book</span>' +
        '<h2>Simulasi Ujian Tertutup</h2>' +
        '<p>Soal dipilih acak merata dari Modul 06-12. Kamu dapat membuka tombol Lihat Kunci berdampingan bila ingin berlatih sambil melihat referensi.</p>' +
        '<div class="h1-grid" style="margin-top:12px">' +
          Object.values(presets).map(p =>
            '<label class="h1-card" style="cursor:pointer">' +
              '<input type="radio" name="h1-exam-mode" value="' + p.key + '"' + (ui.examConfig.modeKey === p.key ? ' checked' : '') + '> ' +
              '<strong>' + escapeHtml(p.label) + '</strong>' +
              '<p>' + (p.count === 5 ? '1 soal per modul (M6-M10).' : '2 soal acak per modul (M6-M10).') + '</p>' +
            '</label>'
          ).join('') +
        '</div>' +
        '<div style="margin-top:14px">' +
          '<label style="display:flex;gap:8px;align-items:center;cursor:pointer">' +
            '<input type="checkbox" id="h1-ex-compiler"' + (ui.examConfig.allowCompiler ? ' checked' : '') + '>' +
            '<span><strong>' + (ui.examConfig.allowCompiler ? 'Izinkan compiler Python saat simulasi' : 'Murni tanpa compiler (persis kertas/closed-book)') + '</strong></span>' +
          '</label>' +
          '<p><small>Hilangkan centang untuk simulasi murni tanpa compiler (persis kertas/closed-book).</small></p>' +
        '</div>' +
        '<div class="h1-filters" style="margin-top:14px">' +
          '<button type="button" class="btn btn-primary" id="h1-ex-start">Mulai Ujian Tertutup</button>' +
        '</div>' +
      '</section>' +
      historyHtml;

    const resumeBtn = view.querySelector('#h1-ex-resume');
    if (resumeBtn) {
      resumeBtn.onclick = () => {
        ui.exam.active = true;
        document.body.classList.add('exam-locked');
        startExamTicker();
        renderCurrentView();
      };
    }
    const discardBtn = view.querySelector('#h1-ex-discard');
    if (discardBtn) {
      discardBtn.onclick = () => {
        ui.exam = null;
        renderExamConfig(view, data);
      };
    }

    view.querySelectorAll('input[name="h1-exam-mode"]').forEach(r => {
      r.onchange = () => { ui.examConfig.modeKey = r.value; };
    });
    const compCb = view.querySelector('#h1-ex-compiler');
    compCb.onchange = () => {
      ui.examConfig.allowCompiler = compCb.checked;
      renderExamConfig(view, data);
    };
    view.querySelector('#h1-ex-start').onclick = () => startExam(data);
  }

  function renderExamActive(view) {
    const exam = ui.exam;
    const q = exam.questions[exam.currentIdx];
    const code = exam.answers[q.id] || '';
    const stdinVal = exam.stdins[q.id] || '';
    const sockVal = exam.socks[q.id] || '';
    const showSocket = parseModuleNum(q.module) === 10 || !!q.socketInputs;
    const subgoals = normalizeSubgoals(q.subgoals);
    const lastRun = exam.lastRuns[q.id] || null;
    const lastTests = exam.lastTests[q.id] || null;
    const modelCode = q.modelSolution || '';
    if (!exam.showKey) exam.showKey = {};
    const keyOpen = !!exam.showKey[q.id];

    const switchers = exam.questions.map((item, i) => {
      const answered = (exam.answers[item.id] || '').trim().length > 0 &&
        (exam.answers[item.id] || '').trim() !== (item.starterCode || item.starter || '').trim();
      return '<button type="button" class="h1-pill' + (i === exam.currentIdx ? ' is-active' : '') +
        '" data-ex-q="' + i + '">Soal ' + (i + 1) + (answered ? ' *' : '') + '</button>';
    }).join('');

    view.innerHTML =
      '<div class="h1-exam-bar">' +
        '<div id="h1-exam-timer" class="h1-timer' + (exam.remainingSec < 300 ? ' is-urgent' : '') + '">' + formatDuration(exam.remainingSec) + '</div>' +
        '<div class="h1-filters">' + switchers + '</div>' +
        '<div class="h1-filters">' +
          (modelCode ? '<button type="button" class="btn btn-ghost" id="h1-ex-key-top">' + (keyOpen ? 'Sembunyikan Kunci' : 'Lihat Kunci') + '</button>' : '') +
          '<button type="button" class="btn btn-primary" id="h1-ex-submit">Selesai & Nilai</button>' +
          '<button type="button" class="btn btn-ghost" id="h1-ex-exit">Keluar</button>' +
        '</div>' +
      '</div>' +
      '<div class="h1-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
          '<span class="h1-badge is-mod">Soal ' + (exam.currentIdx + 1) + '/' + exam.questions.length + ' · ' + escapeHtml(modLabel(q.module)) + '</span>' +
          '<span class="h1-badge is-warn">' + (exam.allowCompiler ? 'Compiler diizinkan' : 'Murni tanpa compiler') + '</span>' +
        '</div>' +
        '<h2>' + escapeHtml(q.title || q.id) + '</h2>' +
        '<p>' + escapeHtml(q.prompt || q.description || '') + '</p>' +
        (subgoals.length
          ? '<ol class="h1-subgoals">' + subgoals.map(sg => '<li>' + escapeHtml(sg) + '</li>').join('') + '</ol>'
          : '') +
        '<div class="h1-exam-split' + (keyOpen && modelCode ? ' has-key' : '') + '">' +
          '<div class="h1-exam-work-col">' +
            '<div class="h1-editor-wrap">' +
              '<div class="h1-editor-bar"><span>Jawaban Soal ' + (exam.currentIdx + 1) + '</span><span>' + (keyOpen ? 'Mode Latihan + Kunci' : 'Closed-Book') + '</span></div>' +
              '<textarea id="h1-ex-code" class="h1-code-area py" spellcheck="false" autocomplete="off" autocapitalize="off">' + escapeHtml(code) + '</textarea>' +
            '</div>' +
            (exam.allowCompiler
              ? '<div class="h1-io-grid' + (showSocket ? '' : ' is-single') + '" style="margin-top:10px">' +
                  '<div class="h1-io-field">' +
                    '<label for="h1-ex-stdin">Stdin (1 baris per input())</label>' +
                    '<textarea id="h1-ex-stdin" rows="3" spellcheck="false">' + escapeHtml(stdinVal) + '</textarea>' +
                  '</div>' +
                  (showSocket
                    ? '<div class="h1-io-field">' +
                        '<label for="h1-ex-sock">Perintah Klien Soket (1 per baris)</label>' +
                        '<textarea id="h1-ex-sock" rows="3" spellcheck="false">' + escapeHtml(sockVal) + '</textarea>' +
                      '</div>'
                    : '') +
                '</div>' +
                '<div class="h1-filters" style="margin-top:12px">' +
                  '<button type="button" class="btn btn-primary" id="h1-ex-run">Jalankan Python</button>' +
                  '<button type="button" class="btn btn-ghost" id="h1-ex-test">Uji Otomatis</button>' +
                  (modelCode ? '<button type="button" class="btn btn-ghost" id="h1-ex-key-btn">' + (keyOpen ? 'Sembunyikan Kunci' : 'Tampilkan Kunci') + '</button>' : '') +
                '</div>' +
                '<div id="h1-ex-tests">' + (lastTests ? renderTestRows(lastTests) : '') + '</div>' +
                '<div class="h1-console" id="h1-ex-console"></div>'
              : '<div class="h1-filters" style="margin-top:12px">' +
                  (modelCode ? '<button type="button" class="btn btn-ghost" id="h1-ex-key-btn">' + (keyOpen ? 'Sembunyikan Kunci' : 'Tampilkan Kunci') + '</button>' : '') +
                '</div>' +
                '<div class="h1-feedback is-warn" style="margin-top:12px">Mode murni tanpa compiler aktif. Tulis kode sebersih mungkin lalu tekan <strong>Selesai & Nilai</strong>.</div>') +
          '</div>' +
          (keyOpen && modelCode
            ? '<aside class="h1-exam-key-col" aria-label="Kunci jawaban sambil mengerjakan">' +
                '<div class="h1-key-head">' +
                  '<strong>Kunci Jawaban (Soal ' + (exam.currentIdx + 1) + ')</strong>' +
                  '<div class="h1-filters">' +
                    '<button type="button" class="btn btn-primary" id="h1-ex-load-key">Muat ke Editor</button>' +
                    '<button type="button" class="btn btn-ghost" id="h1-ex-copy-key">Salin</button>' +
                  '</div>' +
                '</div>' +
                '<div class="h1-code-wrap">' +
                  '<div class="h1-code-head"><span>' + (q.clientCode ? 'server.py' : escapeHtml(q.id) + '.py') + '</span></div>' +
                  '<pre class="h1-code-pre"><code>' + escapeHtml(modelCode) + '</code></pre>' +
                '</div>' +
                (q.clientCode
                  ? '<div class="h1-code-wrap">' +
                      '<div class="h1-code-head"><span>client.py</span></div>' +
                      '<pre class="h1-code-pre"><code>' + escapeHtml(q.clientCode) + '</code></pre>' +
                    '</div>'
                  : '') +
                (q.explanation ? '<p style="font-size:13px;color:#293951;margin:0">' + escapeHtml(q.explanation) + '</p>' : '') +
              '</aside>'
            : '') +
        '</div>' +
      '</div>';

    const ta = view.querySelector('#h1-ex-code');
    safeEnhanceEditor(ta);
    ta.oninput = () => { exam.answers[q.id] = ta.value; };

    const stdinEl = view.querySelector('#h1-ex-stdin');
    const sockEl = view.querySelector('#h1-ex-sock');
    const conEl = view.querySelector('#h1-ex-console');
    const testsEl = view.querySelector('#h1-ex-tests');

    if (stdinEl) stdinEl.oninput = () => { exam.stdins[q.id] = stdinEl.value; };
    if (sockEl) sockEl.oninput = () => { exam.socks[q.id] = sockEl.value; };
    if (conEl) {
      renderConsoleContent(conEl, lastRun, lastRun ? (hasRunError(lastRun) ? 'Error' : 'Selesai') : 'Siap', lastRun ? (hasRunError(lastRun) ? 'bad' : 'ok') : '');
    }

    const runBtn = view.querySelector('#h1-ex-run');
    if (runBtn) {
      runBtn.onclick = async () => {
        const res = await executePython(ta.value, {
          stdin: stdinEl ? stdinEl.value : '',
          socketInputs: sockEl ? sockEl.value : '',
          files: q.initialFiles || q.files
        }, conEl, null);
        exam.lastRuns[q.id] = res;
      };
    }
    const testBtn = view.querySelector('#h1-ex-test');
    if (testBtn) {
      testBtn.onclick = async () => {
        const res = await executePython(ta.value, {
          stdin: stdinEl ? stdinEl.value : '',
          socketInputs: sockEl ? sockEl.value : '',
          files: q.initialFiles || q.files
        }, conEl, null);
        exam.lastRuns[q.id] = res;
        if (!res) return;
        const rows = evaluateCodingChecks(q, ta.value, res);
        exam.lastTests[q.id] = rows;
        testsEl.innerHTML = renderTestRows(rows);
      };
    }

    const toggleKey = () => {
      exam.showKey[q.id] = !keyOpen;
      renderExamActive(view);
    };
    const keyTopBtn = view.querySelector('#h1-ex-key-top');
    const keyBtn = view.querySelector('#h1-ex-key-btn');
    if (keyTopBtn) keyTopBtn.onclick = toggleKey;
    if (keyBtn) keyBtn.onclick = toggleKey;

    const loadKeyBtn = view.querySelector('#h1-ex-load-key');
    if (loadKeyBtn && modelCode) {
      loadKeyBtn.onclick = () => {
        ta.value = modelCode;
        exam.answers[q.id] = modelCode;
        showToast('Kunci dimuat ke editor soal.');
      };
    }
    const copyKeyBtn = view.querySelector('#h1-ex-copy-key');
    if (copyKeyBtn && modelCode) {
      copyKeyBtn.onclick = () => {
        navigator.clipboard?.writeText(modelCode).then(
          () => showToast('Kunci disalin.'),
          () => showToast('Gagal menyalin otomatis.')
        );
      };
    }

    view.querySelectorAll('[data-ex-q]').forEach(btn => {
      btn.onclick = () => {
        exam.currentIdx = Number(btn.dataset.exQ);
        renderExamActive(view);
      };
    });
    view.querySelector('#h1-ex-submit').onclick = () => submitExam(false);
    view.querySelector('#h1-ex-exit').onclick = () => {
      if (!confirm('Keluar dari Ujian Tertutup? Timer akan dihentikan.')) return;
      unlockExamBody();
      ui.exam = null;
      renderCurrentView();
    };
  }

  function renderExamResult(view, data) {
    const res = ui.examResult;
    const pct = res.total ? Math.round((res.score / res.total) * 100) : 0;
    const failed = res.details.filter(d => !d.passed);

    view.innerHTML =
      '<section class="h1-card">' +
        '<span class="h1-badge ' + (pct >= 80 ? 'is-ok' : pct >= 50 ? 'is-warn' : 'is-bad') + '">Hasil Ujian Tertutup</span>' +
        '<h2>Skor: ' + res.score + '/' + res.total + ' (' + pct + '%)</h2>' +
        '<p>Mode: <strong>' + escapeHtml(res.mode) + '</strong> · Durasi: <strong>' + formatDuration(res.durationSec) + '</strong> · ' +
          (res.gradedWithRuntime ? 'Dinilai penuh dengan runtime Python' : 'Dinilai dengan pemeriksaan statis offline') + '</p>' +
        '<div class="h1-stats" style="margin-top:12px">' +
          MODULE_NUMS.map(m => {
            const bm = res.byModule[m] || { pass: 0, total: 0 };
            if (!bm.total) return '';
            return '<div class="h1-card"><span>Modul ' + m + '</span><strong>' + bm.pass + '/' + bm.total + '</strong></div>';
          }).join('') +
        '</div>' +
        '<div class="h1-filters" style="margin-top:12px">' +
          (!res.gradedWithRuntime
            ? '<button type="button" class="btn btn-primary" id="h1-ex-regrade">Muat Python & Nilai Ulang Otomatis</button>'
            : '') +
          (failed.length
            ? '<button type="button" class="btn btn-primary" id="h1-ex-log-all">Kirim Semua Soal Belum Lulus ke Log Kesalahan (' + failed.length + ')</button>'
            : '') +
          '<button type="button" class="btn btn-ghost" id="h1-ex-again">Ujian Baru</button>' +
        '</div>' +
      '</section>' +
      '<div class="h1-grid">' +
        res.details.map(d =>
          '<article class="h1-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
              '<span class="h1-badge is-mod">' + escapeHtml(modLabel(d.module)) + '</span>' +
              '<span class="h1-badge ' + (d.passed ? 'is-ok' : 'is-bad') + '">' + (d.passed ? 'Lulus' : d.codeEmpty ? 'Kosong' : 'Belum lulus') + '</span>' +
            '</div>' +
            '<h3>' + escapeHtml(d.title) + '</h3>' +
            renderTestRows(d.rows) +
            '<div class="h1-filters" style="margin-top:10px">' +
              '<a class="btn btn-ghost" href="#h1/coding/' + encodeURIComponent(d.id) + '">Latih di Live Coding</a>' +
            '</div>' +
          '</article>'
        ).join('') +
      '</div>';

    const regradeBtn = view.querySelector('#h1-ex-regrade');
    if (regradeBtn) {
      regradeBtn.onclick = () => {
        ui.exam = res.examSnapshot;
        submitExam(true);
      };
    }
    const logAllBtn = view.querySelector('#h1-ex-log-all');
    if (logAllBtn) {
      logAllBtn.onclick = () => {
        let count = 0;
        failed.forEach(d => {
          const added = addErrorLog({
            module: d.module,
            source: 'Ujian Tertutup',
            symptom: 'Belum lulus: ' + d.title,
            cause: d.rows.filter(r => !r.pass).map(r => r.label).join('; '),
            rule: 'Ulangi soal di Live Coding lalu tulis ulang tanpa melihat kunci.'
          });
          if (added) count++;
        });
        showToast(count + ' soal gagal ditambahkan ke Log Kesalahan.');
      };
    }
    view.querySelector('#h1-ex-again').onclick = () => {
      ui.examResult = null;
      renderExamConfig(view, data);
    };
  }

  // ==================== 8. LOG KESALAHAN ====================
  function renderLog(view) {
    const filtered = state.errorLog.filter(item => {
      if (!ui.logShowResolved && item.resolved) return false;
      if (ui.logFilter === 'ALL') return true;
      if (ui.logFilter === 'Umum') return item.module === 'Umum';
      return parseModuleNum(item.module) === parseModuleNum(ui.logFilter);
    });

    const listHtml = filtered.length
      ? filtered.map(item =>
          '<article class="h1-log-item' + (item.resolved ? ' is-resolved' : '') + '">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
              '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
                '<span class="h1-badge is-mod">' + escapeHtml(item.module || 'Umum') + '</span>' +
                '<span class="h1-badge">' + escapeHtml(item.source || 'Manual') + '</span>' +
                '<span class="h1-badge ' + (item.resolved ? 'is-ok' : 'is-bad') + '">' + (item.resolved ? 'Sudah paham' : 'Aktif') + '</span>' +
              '</div>' +
              '<small>' + escapeHtml(formatDate(item.ts)) + '</small>' +
            '</div>' +
            '<h3>' + escapeHtml(item.symptom) + '</h3>' +
            (item.cause ? '<p><strong>Penyebab:</strong> ' + escapeHtml(item.cause) + '</p>' : '') +
            (item.rule ? '<p><strong>Aturan cegah:</strong> ' + escapeHtml(item.rule) + '</p>' : '') +
            '<div class="h1-filters">' +
              '<button type="button" class="btn btn-ghost" data-log-toggle="' + escapeHtml(item.id) + '">' +
                (item.resolved ? 'Buka Lagi' : 'Sudah Paham') + '</button>' +
              '<button type="button" class="btn btn-ghost" data-log-del="' + escapeHtml(item.id) + '">Hapus</button>' +
            '</div>' +
          '</article>'
        ).join('')
      : '<div class="h1-card"><p>Tidak ada catatan pada filter ini.</p></div>';

    view.innerHTML =
      '<form class="h1-log-form h1-card" id="h1-log-form">' +
        '<h2>Catat Kesalahan Baru</h2>' +
        '<div class="h1-io-grid">' +
          '<label>Modul<select name="module">' +
            MODULE_NUMS.map(n => '<option value="M' + n + '">M' + n + ' - ' + MODULE_NAMES[n] + '</option>').join('') +
            '<option value="Umum">Umum</option>' +
          '</select></label>' +
          '<label>Gejala / Error<input type="text" name="symptom" required placeholder="Contoh: TypeError saat mengubah tuple"></label>' +
        '</div>' +
        '<div class="h1-io-grid">' +
          '<label>Penyebab<input type="text" name="cause" placeholder="Contoh: Mengira (...) bisa diubah seperti [...]"></label>' +
          '<label>Aturan Cegah<input type="text" name="rule" placeholder="Contoh: Pakai list [] jika elemen perlu diganti"></label>' +
        '</div>' +
        '<div class="h1-filters">' +
          '<button type="submit" class="btn btn-primary">Simpan ke Log</button>' +
          '<button type="button" class="btn btn-ghost" id="h1-log-copy">Salin Ringkasan Log</button>' +
        '</div>' +
      '</form>' +
      '<div class="h1-filters" style="margin-top:12px">' +
        renderFilterPills(ui.logFilter, true) +
        '<button type="button" class="h1-pill' + (ui.logShowResolved ? ' is-active' : '') +
        '" aria-pressed="' + (ui.logShowResolved ? 'true' : 'false') +
        '" id="h1-log-show-res">Tampilkan yang sudah paham</button>' +
      '</div>' +
      '<div class="h1-log-list">' + listHtml + '</div>';

    view.querySelector('#h1-log-form').onsubmit = e => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      const added = addErrorLog({
        module: fd.get('module'),
        source: 'Manual',
        symptom: fd.get('symptom'),
        cause: fd.get('cause'),
        rule: fd.get('rule')
      });
      showToast(added ? 'Catatan disimpan ke Log Kesalahan.' : 'Gejala serupa masih aktif di Log.');
      renderLog(view);
    };

    view.querySelector('#h1-log-copy').onclick = () => {
      const items = state.errorLog.filter(x => !x.resolved);
      if (!items.length) {
        showToast('Tidak ada log aktif untuk disalin.');
        return;
      }
      const text = 'RINGKASAN LOG KESALAHAN (REVIEW H-1)\n' +
        '====================================\n' +
        items.map((x, i) =>
          (i + 1) + '. [' + x.module + ' - ' + x.source + '] ' + x.symptom +
          (x.cause ? '\n   Penyebab: ' + x.cause : '') +
          (x.rule ? '\n   Aturan cegah: ' + x.rule : '')
        ).join('\n\n');
      copyText(text, 'Ringkasan log aktif disalin.');
    };

    view.querySelectorAll('[data-mod-filter]').forEach(btn => {
      btn.onclick = () => {
        ui.logFilter = btn.dataset.modFilter;
        renderLog(view);
      };
    });
    view.querySelector('#h1-log-show-res').onclick = () => {
      ui.logShowResolved = !ui.logShowResolved;
      renderLog(view);
    };
    view.querySelectorAll('[data-log-toggle]').forEach(btn => {
      btn.onclick = () => {
        const entry = state.errorLog.find(x => x.id === btn.dataset.logToggle);
        if (entry) {
          entry.resolved = !entry.resolved;
          saveState();
          renderLog(view);
        }
      };
    });
    view.querySelectorAll('[data-log-del]').forEach(btn => {
      btn.onclick = () => {
        state.errorLog = state.errorLog.filter(x => x.id !== btn.dataset.logDel);
        saveState();
        renderLog(view);
      };
    });
  }

  // ==================== 9. IN-PLACE ENHANCEMENTS ====================
  function findReplacementCodingId(data, pageId, modNum) {
    const exact = data.CODING_BANK.find(p =>
      String(p.isExamReplacementFor || '').toLowerCase() === pageId
    );
    if (exact) return exact.id;
    const prefix = data.CODING_BANK.find(p =>
      String(p.isExamReplacementFor || '').toLowerCase().startsWith('m' + modNum + '-')
    );
    if (prefix) return prefix.id;
    const byMod = data.CODING_BANK.find(p => parseModuleNum(p.module) === modNum);
    return byMod ? byMod.id : '';
  }

  function enhanceExistingPages() {
    const data = getData();

    // Evaluasi pages: inline Python runner + essay replacement notice
    for (const [pageId, modNum] of Object.entries(EVAL_PAGES)) {
      const article = document.getElementById(pageId);
      if (!article || article.dataset.h1Enhanced === '1') continue;
      article.dataset.h1Enhanced = '1';

      const replacementId = findReplacementCodingId(data, pageId, modNum);
      const targetHash = replacementId ? '#h1/coding/' + encodeURIComponent(replacementId) : '#h1/coding';

      article.querySelectorAll('.task').forEach(task => {
        const h2 = task.querySelector('h2');
        if (h2 && /esai/i.test(h2.textContent || '')) {
          if (!task.querySelector('.h1-essay-notice')) {
            const box = document.createElement('div');
            box.className = 'h1-essay-notice h1-feedback is-warn';
            box.style.margin = '10px 0 12px';
            box.innerHTML =
              '<span class="h1-badge is-bad">Format Ujian Berubah: 0% Esai, 100% Live Coding</span> ' +
              '<a class="btn btn-primary" style="margin-left:8px" href="' + targetHash + '">' +
                'Latih Versi Live Coding Modul ' + pad2(modNum) +
              '</a>';
            h2.insertAdjacentElement('afterend', box);
          }
        }
      });

      article.querySelectorAll('textarea.py').forEach(ta => {
        safeEnhanceEditor(ta);
        if (ta.closest('.task')?.querySelector('.h1-inline-runner')) return;
        const wrapLabel = ta.closest('label') || ta;
        const runnerEl = document.createElement('div');
        runnerEl.className = 'h1-inline-runner';
        const hasSample = !!EVAL_SAMPLE_PRELUDES[pageId];
        runnerEl.innerHTML =
          '<div class="h1-filters">' +
            '<button type="button" class="btn btn-primary" data-ir-run>Jalankan Python</button>' +
            '<button type="button" class="btn btn-ghost" data-ir-copy>Salin Kode</button>' +
            (hasSample
              ? '<label style="display:flex;align-items:center;gap:6px;font-size:13px">' +
                  '<input type="checkbox" data-ir-sample checked> Sertakan variabel contoh' +
                '</label>'
              : '') +
          '</div>' +
          '<div data-ir-hints></div>' +
          '<div class="h1-console" data-ir-console hidden></div>';
        wrapLabel.insertAdjacentElement('afterend', runnerEl);

        const conEl = runnerEl.querySelector('[data-ir-console]');
        const hintsEl = runnerEl.querySelector('[data-ir-hints]');
        const sampleCb = runnerEl.querySelector('[data-ir-sample]');
        runnerEl.querySelector('[data-ir-run]').onclick = () => {
          conEl.hidden = false;
          const prelude = sampleCb && sampleCb.checked ? EVAL_SAMPLE_PRELUDES[pageId] : '';
          executePython(prelude + ta.value, {}, conEl, hintsEl);
        };
        runnerEl.querySelector('[data-ir-copy]').onclick = () => copyText(ta.value, 'Kode disalin.');
      });
    }

    // Praktikum pages with 0 code blocks: inject collapsible complete patterns
    for (const [pageId, modNum] of Object.entries(PRACTICE_INJECT_PAGES)) {
      const article = document.getElementById(pageId);
      if (!article || article.dataset.h1PatternInjected === '1') continue;
      article.dataset.h1PatternInjected = '1';

      const patterns = data.PATTERNS.filter(p => parseModuleNum(p.module) === modNum);
      if (!patterns.length) continue;

      const details = document.createElement('details');
      details.className = 'h1-pattern-inject';
      details.innerHTML =
        '<summary>Pola Kode Lengkap Modul ' + pad2(modNum) + ' (Buka setelah mencoba)</summary>' +
        patterns.map(p =>
          '<div class="h1-card" style="margin-top:10px">' +
            '<strong>' + escapeHtml(p.title || p.id) + '</strong>' +
            (p.summary ? '<p>' + escapeHtml(p.summary) + '</p>' : '') +
            '<pre class="h1-code-pre"><code>' + escapeHtml(p.code || p.script || '') + '</code></pre>' +
            '<button type="button" class="btn btn-primary" data-inj-sb="' + escapeHtml(p.id) + '">Buka & Jalankan di Sandbox</button>' +
          '</div>'
        ).join('');

      const anchor = article.querySelector('.ref') || article.querySelector('nav.pager');
      if (anchor) anchor.insertAdjacentElement('beforebegin', details);
      else article.appendChild(details);

      details.querySelectorAll('[data-inj-sb]').forEach(btn => {
        btn.onclick = () => {
          const p = patterns.find(x => x.id === btn.dataset.injSb);
          if (p) openInSandbox(p);
        };
      });
    }
  }

  function handleRouteEvent() {
    const parsed = parseHashRoute();
    if (!parsed) {
      if (ui.exam && ui.exam.active) {
        ui.exam.active = false;
      }
      unlockExamBody();
      return;
    }
    ui.route = parsed.route;
    ui.param = parsed.param;
    renderCurrentView();
  }

  function boot() {
    enhanceExistingPages();
    window.addEventListener('hashchange', handleRouteEvent);
    window.addEventListener('pp:route', handleRouteEvent);
    if (parseHashRoute()) {
      handleRouteEvent();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
