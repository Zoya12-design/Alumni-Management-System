// Small front-end helpers: dark mode, mobile menu, hero slider, animated counters, stories arrows
document.addEventListener('DOMContentLoaded', () => {
  // --- Dark mode (remembered in the browser) ---
  const themeBtn = document.getElementById('themeToggle');
  const paint = () => { if (themeBtn) themeBtn.textContent = document.documentElement.dataset.theme === 'dark' ? '☀' : '☾'; };
  paint();
  themeBtn?.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? '' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) {}
    paint();
  });

  // --- Mobile menu ---
  document.getElementById('navToggle')?.addEventListener('click', () => document.getElementById('navLinks')?.classList.toggle('open'));

  // --- Hero slider (auto-play, arrows, dots, pause on hover) ---
  document.querySelectorAll('[data-slider]').forEach((el) => {
    const slides = [...el.querySelectorAll('.slide')];
    const dots = [...el.querySelectorAll('.dot')];
    let i = 0, timer;
    const show = (n) => {
      i = (n + slides.length) % slides.length;
      slides.forEach((s, k) => s.classList.toggle('active', k === i));
      dots.forEach((d, k) => d.classList.toggle('active', k === i));
    };
    const start = () => { stop(); if (slides.length > 1) timer = setInterval(() => show(i + 1), 6000); };
    const stop = () => clearInterval(timer);
    el.querySelector('.prev')?.addEventListener('click', () => show(i - 1));
    el.querySelector('.next')?.addEventListener('click', () => show(i + 1));
    dots.forEach((d, k) => d.addEventListener('click', () => show(k)));
    el.addEventListener('mouseenter', stop);
    el.addEventListener('mouseleave', start);
    show(0); start();
  });

  // --- Animated counters (count up when scrolled into view) ---
  const counters = document.querySelectorAll('[data-count]');
  const run = (el) => {
    const target = Number(el.dataset.count) || 0;
    const t0 = performance.now(), dur = 1200;
    const step = (t) => {
      const p = Math.min((t - t0) / dur, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } }), { threshold: 0.4 });
    counters.forEach((c) => io.observe(c));
  } else counters.forEach(run);

  // --- Success stories arrows ---
  document.querySelectorAll('[data-scroll]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const box = document.querySelector('.stories');
      box?.scrollBy({ left: Number(btn.dataset.scroll) * 360, behavior: 'smooth' });
    })
  );
});
