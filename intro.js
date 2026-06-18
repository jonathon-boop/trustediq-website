/* ===========================================================================
   TrustedIQ intro loader — calm space drift, clean logo reveal, progress bar.
   Plays once per browser session (sessionStorage). Click "skip" or anywhere
   to skip; auto-finishes after the progress bar completes.
   =========================================================================== */
(function () {
  if (sessionStorage.getItem('tiq_intro_seen')) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    sessionStorage.setItem('tiq_intro_seen', '1');
    return;
  }

  const overlay = document.createElement('div');
  overlay.id = 'tiq-intro';
  overlay.innerHTML = `
    <canvas id="tiq-stars"></canvas>
    <div class="tiq-stage">
      <img class="tiq-intro-logo" src="assets/trustediq-logo-white.svg" alt="TrustedIQ" />
      <div class="tiq-loader">
        <div class="tiq-bar"><i></i></div>
        <p class="tiq-caption">Contract-to-cash intelligence</p>
      </div>
    </div>
    <button class="tiq-skip" type="button">skip</button>`;
  document.body.appendChild(overlay);
  document.body.style.overflow = 'hidden';

  /* ---------- Calm starfield (gentle forward drift, no warp streaks) ---------- */
  const canvas = overlay.querySelector('#tiq-stars');
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let w = 0, h = 0, cx = 0, cy = 0;
  const N = 320;
  const stars = [];
  let raf = null, done = false;

  function resize() {
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx = w / 2; cy = h / 2;
  }
  function spawn() {
    return { x: (Math.random() * 2 - 1) * w, y: (Math.random() * 2 - 1) * h, z: Math.random() * w };
  }
  for (let i = 0; i < N; i++) stars.push(spawn());

  function frame() {
    ctx.clearRect(0, 0, w, h);
    for (const s of stars) {
      s.z -= 1.6;                              // gentle, constant drift toward viewer
      if (s.z < 1) Object.assign(s, spawn(), { z: w });
      const k = 128 / s.z;
      const sx = cx + s.x * k, sy = cy + s.y * k;
      if (sx < 0 || sx > w || sy < 0 || sy > h) continue;
      const depth = 1 - s.z / w;
      const blue = depth > 0.75;
      ctx.fillStyle = blue
        ? `rgba(140, 160, 255, ${0.25 + depth * 0.6})`
        : `rgba(255, 255, 255, ${0.18 + depth * 0.55})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 0.4 + depth * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!done) raf = requestAnimationFrame(frame);
  }
  resize();
  window.addEventListener('resize', resize);
  raf = requestAnimationFrame(frame);

  /* ---------- Finish ---------- */
  function finish() {
    if (done) return;
    done = true;
    sessionStorage.setItem('tiq_intro_seen', '1');
    overlay.classList.add('tiq-done');
    setTimeout(() => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      overlay.remove();
      document.body.style.overflow = '';
    }, 850);
  }

  overlay.querySelector('.tiq-skip').addEventListener('click', finish);
  overlay.addEventListener('click', (e) => { if (!e.target.classList.contains('tiq-skip')) finish(); });
  setTimeout(finish, 2750);   // progress bar finishes ~2.45s, brief hold, then fade
})();
