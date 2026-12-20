(function () {
  'use strict';

  function extractHtmlFromPythonStdout(stdout) {
    const raw = String(stdout || '');
    if (!raw.trim()) return '';
    // Strip CGI header line (Content-Type / <!DOCTYPE html>) + blank line if present
    const lines = raw.replace(/\r\n/g, '\n').split('\n');
    let start = 0;
    for (let i = 0; i < Math.min(lines.length, 4); i++) {
      const low = lines[i].trim().toLowerCase();
      if (low.startsWith('content-type:') || low === '<!doctype html>') {
        start = i + 1;
        while (start < lines.length && !lines[start].trim()) start++;
        break;
      }
    }
    return lines.slice(start).join('\n');
  }

  function initHtmlViewers() {
    document.querySelectorAll('.wp-viewer').forEach(box => {
      if (box.dataset.wpReady) return;
      box.dataset.wpReady = '1';
      const mode = box.dataset.mode || 'html';
      const url = box.dataset.url || 'http://localhost:8123/';
      const ta = box.querySelector('.wp-code');
      const frame = box.querySelector('.wp-frame');
      const runBtn = box.querySelector('.wp-run');
      const resetBtn = box.querySelector('.wp-reset');
      const status = box.querySelector('.wp-status');
      const initial = ta ? ta.value : '';

      const setFrame = html => {
        if (!frame) return;
        const doc = html && html.trim()
          ? html
          : '<!DOCTYPE html><html><body style="font-family:sans-serif;padding:16px;color:#475873">Belum ada output HTML.</body></html>';
        frame.srcdoc = doc;
      };

      const run = async () => {
        if (!ta) return;
        if (mode === 'html') {
          setFrame(ta.value);
          if (status) status.textContent = 'Live HTML · dirender di browser';
          return;
        }
        // Python CGI mode: try real Pyodide execution if available
        const runner = window.PyRunner;
        if (runner && typeof runner.run === 'function') {
          if (status) status.textContent = 'Menjalankan Python CGI...';
          try {
            if (typeof runner.isReady === 'function' && !runner.isReady() && typeof runner.load === 'function') {
              await runner.load(msg => { if (status) status.textContent = String(msg || 'Memuat Python...'); });
            }
            const res = await runner.run(ta.value, { stdin: '' });
            if (res && res.error) {
              setFrame('<!DOCTYPE html><html><body style="font-family:monospace;padding:14px;color:#8f2a1b;background:#fdf0ee"><b>Error Python CGI:</b><pre>' +
                String(res.error).replace(/</g, '&lt;') + '</pre></body></html>');
              if (status) status.textContent = 'Error saat menjalankan skrip CGI';
              return;
            }
            const htmlOut = extractHtmlFromPythonStdout(res && res.stdout);
            setFrame(htmlOut);
            if (status) status.textContent = 'CGI sukses · output Python dirender di ' + url;
            return;
          } catch (err) {
            if (status) status.textContent = 'Mode pratinjau cepat (Pyodide gagal dimuat)';
          }
        }
        // Graceful fallback: show embedded HTML block inside print("""...""")
        const m = ta.value.match(/print\s*\(\s*f?"""([\s\S]*?)"""\s*\)/);
        setFrame(m ? m[1] : ta.value);
        if (status) status.textContent = 'Pratinjau cepat · ' + url;
      };

      if (runBtn) runBtn.addEventListener('click', run);
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          if (ta) ta.value = initial;
          run();
        });
      }
      // Initial preview (instant for HTML, quick fallback for CGI so no heavy download on load)
      if (mode === 'html') {
        setFrame(initial);
      } else {
        const m = initial.match(/print\s*\(\s*f?"""([\s\S]*?)"""\s*\)/);
        let previewHtml = m ? m[1] : '';
        if (previewHtml.includes('{luas_alas}')) {
          previewHtml = previewHtml
            .replace(/\{luas_alas\}/g, '12')
            .replace(/\{keliling_alas\}/g, '16')
            .replace(/\{tinggi\}/g, '10')
            .replace(/\{luas\}/g, '184');
        }
        setFrame(previewHtml);
      }
    });
  }

  function initTkSimulators() {
    // Kalkulator Tkinter simulator (#m11-2)
    document.querySelectorAll('.tk-calc').forEach(box => {
      if (box.dataset.tkReady) return;
      box.dataset.tkReady = '1';
      const e1 = box.querySelector('[data-tk="e1"]');
      const e2 = box.querySelector('[data-tk="e2"]');
      const out = box.querySelector('[data-tk="out"]');
      box.querySelectorAll('[data-op]').forEach(btn => {
        btn.addEventListener('click', () => {
          const a = parseFloat(e1.value);
          const b = parseFloat(e2.value);
          if (Number.isNaN(a) || Number.isNaN(b)) {
            out.textContent = 'Isi kedua angka';
            return;
          }
          const op = btn.dataset.op;
          if (op === '+') out.textContent = String(a + b);
          else if (op === '-') out.textContent = String(a - b);
          else if (op === 'x') out.textContent = String(a * b);
          else if (op === ':') out.textContent = b === 0 ? 'Tidak bisa dibagi 0' : String(a / b);
        });
      });
    });

    // Balok Tkinter simulator (#m11-3)
    document.querySelectorAll('.tk-balok').forEach(box => {
      if (box.dataset.tkReady) return;
      box.dataset.tkReady = '1';
      const pEl = box.querySelector('[data-tk="p"]');
      const lEl = box.querySelector('[data-tk="l"]');
      const tEl = box.querySelector('[data-tk="t"]');
      const out = box.querySelector('[data-tk="out"]');
      const btn = box.querySelector('[data-tk="calc"]');
      if (btn) {
        btn.addEventListener('click', () => {
          const p = parseFloat(pEl.value);
          const l = parseFloat(lEl.value);
          const t = parseFloat(tEl.value);
          if (Number.isNaN(p) || Number.isNaN(l) || Number.isNaN(t)) {
            out.textContent = 'Luas = isi ketiga angka';
            return;
          }
          const luas = 2 * (p * l + p * t + l * t);
          out.textContent = 'Luas = ' + luas;
        });
      }
    });
  }

  function initAll() {
    initHtmlViewers();
    initTkSimulators();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
  window.addEventListener('hashchange', initAll);
})();
