/* ============================================================
   Mesin gerak · Praktikum Python Modul 06–10
   Intro logo, transisi halaman, reveal saat digulir, bilah
   progres baca, pil tab latihan, dan hitungan statistik.
   Semua efek menghormati prefers-reduced-motion.
   ============================================================ */
(() => {
  'use strict';

  const body = document.body;
  const reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduce = reduceMQ.matches;
  const raf = cb => requestAnimationFrame(cb);
  const pageNow = () => document.querySelector('main > :not([hidden])');

  /* ================= 1. Intro pembuka ================= */
  let introDone = false;
  const timers = new Set();
  const later = (fn, ms) => {
    const id = setTimeout(() => { timers.delete(id); fn(); }, ms);
    timers.add(id);
    return id;
  };
  let skipHandler = null;

  function finishIntro() {
    if (introDone) return;
    introDone = true;
    timers.forEach(clearTimeout);
    timers.clear();
    if (skipHandler) { window.removeEventListener('keydown', skipHandler); skipHandler = null; }
    const el = document.getElementById('intro');
    if (el) el.remove();
    body.classList.remove('intro-open');
    body.classList.add('page-ready');
    scan();
    const page = pageNow();
    if (page && page.id !== 'isi') {
      animatePage(page);
      if (page.id === 'latihan') countUp();
    }
    raf(() => { movePill(); updateProgress(); });
  }

  function startIntro() {
    const intro = document.getElementById('intro');
    let forced = false;
    let seen = false;
    try { forced = new URLSearchParams(location.search).has('intro'); } catch (err) {}
    try { seen = sessionStorage.getItem('pp-intro-seen') === '1'; } catch (err) {}
    if (!intro || reduce || (seen && !forced) || typeof intro.animate !== 'function') {
      finishIntro();
      return;
    }
    try { sessionStorage.setItem('pp-intro-seen', '1'); } catch (err) {}
    body.classList.add('intro-open');
    later(finishIntro, 5200);

    const q = s => intro.querySelector(s);
    const base = q('.intro-piece--base');
    const path = q('.intro-piece--path');
    const dot = q('.intro-piece--dot');
    const ring = q('.intro-ring');
    const halo = q('.intro-halo');
    const logo = q('.intro-logo');
    const word = q('.intro-word');
    const bar = q('.intro-bar i');
    const dots = q('.intro-dots');
    const core = q('.intro-core');
    if (!base || !path || !dot || !logo || !core) { finishIntro(); return; }

    const SPRING = 'cubic-bezier(.34,1.56,.64,1)';
    const OUT = 'cubic-bezier(.22,.75,.25,1)';
    const anims = [];

    // Pecahan logo: muncul terpisah, mengambang sebentar, lalu menyatu ke tengah.
    const fly = (el, x, y, r, s, dur, delay) => el.animate([
      { opacity: 0, transform: `translate(${x}px,${y}px) rotate(${r}deg) scale(${s})`, easing: 'ease-out' },
      { opacity: 1, transform: `translate(${x * 1.1}px,${y * 1.1}px) rotate(${r * 1.07}deg) scale(${s})`, offset: .26, easing: 'ease-in-out' },
      { opacity: 1, transform: `translate(${x * 1.04}px,${y * 1.04}px) rotate(${r * 1.03}deg) scale(${s * 1.03})`, offset: .46, easing: SPRING },
      { opacity: 1, transform: 'translate(0,0) rotate(0deg) scale(1)' }
    ], { duration: dur, delay, fill: 'both', easing: 'linear' });

    try {
      anims.push(fly(base, -132, -78, -30, .78, 1180, 60));
      anims.push(fly(path, 128, 70, 26, .86, 1140, 150));
      anims.push(fly(dot, 104, -96, -22, .62, 1100, 220));
      // Saat mendarat, garis perintah berubah putih dan titik kuning menyatu dengan isinya.
      anims.push(path.animate([{ stroke: '#142037' }, { stroke: '#ffffff' }], { duration: 220, delay: 1180, fill: 'both', easing: 'ease-out' }));
      anims.push(dot.animate([{ stroke: '#142037' }, { stroke: '#ffda55' }], { duration: 220, delay: 1200, fill: 'both', easing: 'ease-out' }));
      if (dots) anims.push(dots.animate([
        { opacity: 0, transform: 'scale(1.18) rotate(0deg)' },
        { opacity: .6, transform: 'scale(1) rotate(2deg)', offset: .55 },
        { opacity: .42, transform: 'scale(1.03) rotate(0deg)' }
      ], { duration: 2400, fill: 'both', easing: 'ease-out' }));
      if (halo) anims.push(halo.animate([
        { opacity: 0, transform: 'scale(.6)' },
        { opacity: 1, transform: 'scale(1)', offset: .55 },
        { opacity: .85, transform: 'scale(1.06)' }
      ], { duration: 1500, fill: 'both', easing: 'ease-out' }));
      // Hentakan lembut + cincin meluas ketika logo utuh.
      anims.push(logo.animate([
        { transform: 'scale(1)' },
        { transform: 'scale(1.075)', offset: .45 },
        { transform: 'scale(1)' }
      ], { duration: 540, delay: 1320, easing: 'cubic-bezier(.3,1.4,.5,1)' }));
      if (ring) anims.push(ring.animate([
        { opacity: 0, transform: 'scale(.6)' },
        { opacity: .8, transform: 'scale(.92)', offset: .35 },
        { opacity: 0, transform: 'scale(2.6)' }
      ], { duration: 900, delay: 1320, fill: 'both', easing: 'cubic-bezier(.2,.7,.2,1)' }));
      if (word) anims.push(word.animate([
        { opacity: 0, transform: 'translateY(12px)' },
        { opacity: 1, transform: 'none' }
      ], { duration: 420, delay: 1540, fill: 'both', easing: OUT }));
      if (bar) anims.push(bar.animate([
        { transform: 'scaleX(0)' },
        { transform: 'scaleX(1)' }
      ], { duration: 1900, delay: 80, fill: 'both', easing: 'cubic-bezier(.3,.6,.2,1)' }));
    } catch (err) {
      finishIntro();
      return;
    }

    const skip = () => {
      anims.forEach(a => { try { a.cancel(); } catch (err) {} });
      intro.remove();
      finishIntro();
    };
    intro.addEventListener('pointerdown', skip, { once: true });
    intro.addEventListener('wheel', skip, { passive: true, once: true });
    skipHandler = skip;
    window.addEventListener('keydown', skip, { once: true });

    later(() => {
      try {
        core.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.09)' }], { duration: 400, fill: 'both', easing: OUT });
        intro.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, delay: 160, fill: 'both', easing: 'ease-in' });
      } catch (err) {}
    }, 2050);
    later(finishIntro, 2640);
  }

  /* ================= 2. Reveal saat digulir ================= */
  const REVEAL_SEL = [
    '.lesson-step',
    '.reading > .ref',
    '.reading > .pager',
    '.task',
    '.outline > section',
    '.catalog',
    '.library > h1',
    '#latihan > h1 + p',
    '.counts > div',
    '.labtabs',
    '#activity > a',
    '#suggest .results > a',
    '#saved .results > a',
    '#listing > .blank',
    '#saved > .blank'
  ].join(',');

  let revealObserver = null;

  function setupReveal() {
    if (!('IntersectionObserver' in window)) return;
    revealObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('in');
        revealObserver.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.01 });
  }

  function scan() {
    if (!revealObserver || reduce) return;
    document.querySelectorAll(REVEAL_SEL).forEach(el => {
      if (el.dataset.reveal) return;
      el.dataset.reveal = '1';
      const parent = el.parentElement;
      const i = parent ? Math.min([...parent.children].indexOf(el), 6) : 0;
      el.style.setProperty('--rd', (i * 55) + 'ms');
      revealObserver.observe(el);
    });
  }

  function resetReveal() {
    if (revealObserver) revealObserver.disconnect();
    document.querySelectorAll('[data-reveal]').forEach(el => {
      el.classList.remove('in');
      el.removeAttribute('data-reveal');
      el.style.removeProperty('--rd');
    });
  }

  /* ================= 3. Transisi halaman ================= */
  let lastPage = null;

  function animatePage(page) {
    if (!page || reduce || typeof page.animate !== 'function') return;
    page.animate(
      [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
      { duration: 360, easing: 'cubic-bezier(.22,.8,.24,1)' }
    );
  }

  /* ================= 4. Bilah progres baca ================= */
  let progressBar = null;
  let progressQueued = false;

  function updateProgress() {
    progressQueued = false;
    if (!progressBar) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const r = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    progressBar.style.transform = 'scaleX(' + r + ')';
    progressBar.classList.toggle('on', r > 0.004 && !body.classList.contains('intro-open'));
  }

  function initScrollProgress() {
    progressBar = document.createElement('div');
    progressBar.className = 'scroll-progress';
    progressBar.setAttribute('aria-hidden', 'true');
    body.appendChild(progressBar);
    const queue = () => {
      if (progressQueued) return;
      progressQueued = true;
      raf(updateProgress);
    };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    document.addEventListener('intro:done', queue);
    new MutationObserver(queue).observe(document.querySelector('main'), {
      attributes: true, subtree: true, attributeFilter: ['hidden']
    });
    window.addEventListener('hashchange', () => raf(updateProgress));
    updateProgress();
  }

  /* ================= 5. Pil tab pusat latihan ================= */
  let labPill = null;

  function setupPill() {
    const nav = document.querySelector('.labtabs');
    if (!nav) return;
    labPill = document.createElement('span');
    labPill.className = 'lab-pill';
    labPill.setAttribute('aria-hidden', 'true');
    nav.appendChild(labPill);
  }

  function movePill() {
    if (!labPill) return;
    const nav = labPill.parentElement;
    const active = nav.querySelector('a[aria-current]');
    if (!active || nav.offsetWidth === 0) { labPill.style.opacity = '0'; return; }
    labPill.style.opacity = '1';
    labPill.style.width = active.offsetWidth + 'px';
    labPill.style.transform = 'translateX(' + active.offsetLeft + 'px)';
  }

  /* ================= 6. Hitungan statistik latihan ================= */
  const countTargets = [];
  let countRun = 0;

  function initCounts() {
    document.querySelectorAll('.counts strong').forEach(el => {
      const n = parseInt(el.textContent, 10);
      if (Number.isFinite(n)) countTargets.push({ el, n });
    });
  }

  function countUp() {
    if (reduce || !countTargets.length) return;
    const run = ++countRun;
    const start = performance.now();
    const dur = 760;
    const gap = 90;
    const tick = now => {
      if (run !== countRun) return;
      let done = true;
      countTargets.forEach(({ el, n }, i) => {
        const t = Math.min(1, Math.max(0, (now - start - i * gap) / dur));
        el.textContent = String(Math.round(n * (1 - Math.pow(1 - t, 3))));
        if (t < 1) done = false;
      });
      if (!done) raf(tick);
      else countTargets.forEach(({ el, n }) => { el.textContent = String(n); });
    };
    countTargets.forEach(({ el }) => { el.textContent = '0'; });
    raf(tick);
  }

  /* ================= 7. Kilat status simulasi ================= */
  function initStatusFlash() {
    document.querySelectorAll('.lab .status').forEach(el => {
      new MutationObserver(() => {
        if (reduce) return;
        el.classList.remove('flash');
        void el.offsetWidth;
        el.classList.add('flash');
      }).observe(el, { childList: true, characterData: true, subtree: true });
    });
  }

  /* ================= 8. Pengamat konten dinamis ================= */
  function initWatchers() {
    let queued = false;
    const mo = new MutationObserver(() => {
      if (queued) return;
      queued = true;
      raf(() => { queued = false; scan(); });
    });
    for (const sel of ['#suggest', '#activity', '#saved', '#listing', '.chapters', '.outline']) {
      const el = document.querySelector(sel);
      if (el) mo.observe(el, { childList: true, subtree: true });
    }
  }

  /* ================= 9. Navigasi & boot ================= */
  window.addEventListener('hashchange', () => {
    raf(() => {
      scan();
      const page = pageNow();
      if (!page) return;
      if (lastPage !== page.id) {
        animatePage(page);
        if (page.id === 'latihan') countUp();
        lastPage = page.id;
      }
      movePill();
    });
  });
  window.addEventListener('resize', () => raf(movePill));

  const onReduceChange = e => {
    reduce = e.matches;
    if (reduce) {
      resetReveal();
      document.querySelectorAll('.counts strong').forEach((el, i) => {
        const t = countTargets[i];
        if (t) el.textContent = String(t.n);
      });
    } else {
      scan();
    }
  };
  if (reduceMQ.addEventListener) reduceMQ.addEventListener('change', onReduceChange);

  setupReveal();
  initScrollProgress();
  initStatusFlash();
  setupPill();
  initCounts();
  initWatchers();
  startIntro();
  lastPage = (pageNow() && pageNow().id) || null;
  raf(movePill);
})();
