/* =========================================================
   AstraVault — Global UI + Modal System
   Loaded on every page. Handles:
   - Loader fade-out
   - Theme toggle (persisted via localStorage)
   - Custom cursor
   - Ambient particles
   - Navbar scroll state + mobile toggle
   - Reveal-on-scroll
   - Stat counter
   - Card cursor-tilt
   - Soft UI click sound
   - Modal open/close (data-modal triggers)
   - Toast notifications
   ========================================================= */

(function () {
  'use strict';

  /* ---------- Loader ---------- */
  window.addEventListener('load', () => {
    const loader = document.getElementById('loader');
    if (loader) setTimeout(() => loader.classList.add('hide'), 700);
  });

  /* ---------- Theme ---------- */
  const root = document.documentElement;
  const savedTheme = localStorage.getItem('astra-theme') || 'dark';
  root.setAttribute('data-theme', savedTheme);

  const themeToggle = document.getElementById('themeToggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      localStorage.setItem('astra-theme', next);
      playClick(520);
    });
  }

  /* ---------- Custom Cursor ---------- */
  const dot = document.getElementById('cursorDot');
  const ring = document.getElementById('cursorRing');
  if (dot && ring && window.matchMedia('(pointer: fine)').matches) {
    let mx = 0, my = 0, rx = 0, ry = 0;
    document.addEventListener('mousemove', (e) => {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = `translate(${mx}px, ${my}px) translate(-50%, -50%)`;
    });
    (function animate() {
      rx += (mx - rx) * 0.18;
      ry += (my - ry) * 0.18;
      ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;
      requestAnimationFrame(animate);
    })();
    document.querySelectorAll('a, button, .card, .demo-card, input, select, [data-modal]')
      .forEach(el => {
        el.addEventListener('mouseenter', () => ring.classList.add('hover'));
        el.addEventListener('mouseleave', () => ring.classList.remove('hover'));
      });
  }

  /* ---------- Particles ---------- */
  const particlesEl = document.getElementById('particles');
  if (particlesEl) {
    const count = window.innerWidth < 720 ? 18 : 40;
    for (let i = 0; i < count; i++) {
      const p = document.createElement('span');
      p.className = 'particle';
      p.style.left = Math.random() * 100 + '%';
      p.style.animationDuration = (12 + Math.random() * 20) + 's';
      p.style.animationDelay = (Math.random() * 20) + 's';
      p.style.setProperty('--dx', (Math.random() * 80 - 40) + 'px');
      p.style.width = p.style.height = (1 + Math.random() * 2) + 'px';
      p.style.background = Math.random() > 0.5 ? 'var(--silver-blue-soft)' : 'var(--amber-soft)';
      particlesEl.appendChild(p);
    }
  }

  /* ---------- Navbar ---------- */
  const nav = document.getElementById('nav');
  if (nav) {
    window.addEventListener('scroll', () => {
      nav.classList.toggle('scrolled', window.scrollY > 30);
    });
  }
  const mobileToggle = document.getElementById('mobileToggle');
  const navLinks = document.getElementById('navLinks');
  if (mobileToggle && navLinks) {
    mobileToggle.addEventListener('click', () => {
      mobileToggle.classList.toggle('open');
      navLinks.classList.toggle('open');
    });
  }

  /* ---------- Reveal on scroll ---------- */
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('in'));
  }

  /* ---------- Stat counter ---------- */
  document.querySelectorAll('[data-count]').forEach(el => {
    const target = parseInt(el.dataset.count, 10);
    const suffix = el.dataset.suffix || '';
    let current = 0;
    const step = Math.max(1, Math.floor(target / 60));
    const tick = () => {
      current = Math.min(current + step, target);
      el.textContent = current + suffix;
      if (current < target) requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) { tick(); io.disconnect(); } });
    });
    io.observe(el);
  });

  /* ---------- Card tilt (cursor-follow glow) ---------- */
  document.querySelectorAll('.card').forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%');
      card.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%');
    });
  });

  /* ---------- Soft UI sound ---------- */
  let audioCtx;
  function playClick(freq = 440) {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = 'sine'; o.frequency.value = freq;
      g.gain.value = 0.04;
      g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.18);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(); o.stop(audioCtx.currentTime + 0.2);
    } catch (_) {}
  }
  window.AstraSound = playClick;

  document.addEventListener('click', (e) => {
    if (e.target.closest('.btn, .icon-btn, .filter-btn, .theme-toggle, [data-modal], [data-close]')) {
      playClick(380 + Math.random() * 80);
    }
  });

  /* ---------- Modal System ---------- */
  function openModal(id) {
    const overlay = document.getElementById('modal-' + id) || document.getElementById(id);
    if (!overlay) return;
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeModal(overlay) {
    overlay.classList.remove('open');
    document.body.style.overflow = '';
  }
  window.AstraModal = { open: openModal, close: (id) => {
    const o = document.getElementById('modal-' + id) || document.getElementById(id);
    if (o) closeModal(o);
  }};

  document.querySelectorAll('[data-modal]').forEach(btn => {
    btn.addEventListener('click', () => openModal(btn.dataset.modal));
  });
  document.querySelectorAll('[data-overlay]').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal(overlay);
    });
    overlay.querySelectorAll('[data-close]').forEach(btn => {
      btn.addEventListener('click', () => closeModal(overlay));
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-overlay.open').forEach(closeModal);
    }
  });

  // Confirm button in confirm modal
  const confirmBtn = document.querySelector('#modal-confirm [data-confirm]');
  if (confirmBtn) {
    confirmBtn.addEventListener('click', () => {
      closeModal(document.getElementById('modal-confirm'));
      showToast('Action confirmed');
    });
  }

  /* ---------- Toast ---------- */
  function showToast(msg) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    document.getElementById('toastText').textContent = msg;
    toast.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => toast.classList.remove('show'), 2400);
  }
  window.AstraToast = showToast;
})();
