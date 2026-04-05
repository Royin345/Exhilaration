/* ============================================================
   EXHILARATION – script.js
   Theme selection, navigation, animations, particles,
   SoundCloud Widget API, sticky audio player
   ============================================================ */

'use strict';

/* ---- Determine which page we're on ---- */
const isThemeSelectPage = document.body.classList.contains('theme-select-page');
const isMainSite        = document.body.classList.contains('main-site');

/* ---- Storage keys ---- */
const THEME_KEY    = 'exhilaration-theme';
const AUTOPLAY_KEY = 'exhilaration-autoplay';

/* ============================================================
   THEME SELECT PAGE
   ============================================================ */
if (isThemeSelectPage) {

  /* Apply saved theme to background if returning */
  const savedTheme = localStorage.getItem(THEME_KEY);
  if (savedTheme) {
    document.body.classList.add('theme-' + savedTheme);
  }

  const cards   = document.querySelectorAll('.theme-card');
  const flashOl = document.getElementById('flashOverlay');

  cards.forEach(card => {
    const enterFn = () => {
      const theme = card.dataset.theme;
      localStorage.setItem(THEME_KEY, theme);
      localStorage.setItem(AUTOPLAY_KEY, '1'); /* Signal main site to autoplay */

      flashOl.classList.add('flash-active');
      setTimeout(() => { window.location.href = 'main.html'; }, 200);
    };

    card.addEventListener('click', enterFn);
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); enterFn(); }
    });
  });
}

/* ============================================================
   MAIN SITE
   ============================================================ */
if (isMainSite) {

  /* ---------- Apply theme ---------- */
  const savedTheme = localStorage.getItem(THEME_KEY) || 'rainbow';
  applyTheme(savedTheme);

  /* ---------- Change Theme button ---------- */
  const changeBtns = document.querySelectorAll('#changeThemeBtn, #changeThemeBtnMobile');
  const flashOl    = document.getElementById('flashOverlay');

  changeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      flashOl.classList.add('flash-active');
      setTimeout(() => { window.location.href = 'index.html'; }, 180);
    });
  });

  /* ---------- Mobile nav ---------- */
  const hamburger  = document.getElementById('navHamburger');
  const mobileMenu = document.getElementById('mobileMenu');
  if (hamburger && mobileMenu) {
    hamburger.addEventListener('click', () => mobileMenu.classList.toggle('open'));
    document.querySelectorAll('.mobile-link').forEach(link => {
      link.addEventListener('click', () => mobileMenu.classList.remove('open'));
    });
  }

  /* ---------- Nav active link on scroll ---------- */
  const sections = document.querySelectorAll('.page-section');
  const navLinks = document.querySelectorAll('.nav-link');
  const siteNav  = document.getElementById('siteNav');

  window.addEventListener('scroll', () => {
    siteNav.style.boxShadow = window.scrollY > 20 ? '0 2px 20px rgba(0,0,0,0.5)' : 'none';
    let current = '';
    sections.forEach(sec => {
      if (window.scrollY >= sec.offsetTop - 100) current = sec.id;
    });
    navLinks.forEach(link => {
      link.classList.toggle('active', link.getAttribute('href') === '#' + current);
    });
  });

  /* ---------- Smooth scroll ---------- */
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', e => {
      const target = document.querySelector(link.getAttribute('href'));
      if (target) { e.preventDefault(); target.scrollIntoView({ behavior: 'smooth' }); }
    });
  });

  /* ---------- Particles, equalizer, scroll reveal ---------- */
  spawnParticles();
  setEqBarHeights();
  initScrollReveal();

  /* ---------- Booking form ---------- */
  const bookingForm = document.getElementById('bookingForm');
  const formSuccess = document.getElementById('formSuccess');
  if (bookingForm && formSuccess) {
    bookingForm.addEventListener('submit', e => {
      e.preventDefault();
      const name  = document.getElementById('bookName').value.trim();
      const email = document.getElementById('bookEmail').value.trim();
      if (!name || !email) { shakeForm(bookingForm); return; }
      bookingForm.style.display = 'none';
      formSuccess.classList.add('show');
    });
  }

  /* ============================================================
     SOUNDCLOUD WIDGET + STICKY PLAYER
     ============================================================ */

  const scIframe      = document.getElementById('scPlayer');
  const stickyPlayer  = document.getElementById('stickyPlayer');
  const spPlayBtn     = document.getElementById('spPlayBtn');
  const spPlayIcon    = document.getElementById('spPlayIcon');
  const spProgressFill = document.getElementById('spProgressFill');
  const spTime        = document.getElementById('spTime');
  const spCloseBtn    = document.getElementById('spCloseBtn');
  const featPlayBtn   = document.getElementById('featuredPlayBtn');
  const featPlayMain  = document.getElementById('featPlayMainBtn');
  const featWaveform  = document.getElementById('featuredWaveform');

  let widget       = null;
  let isPlaying    = false;
  let playerClosed = false;  /* User dismissed — don't re-show on autoplay events */

  /* --- Init Widget once SC API is available --- */
  function initSCWidget() {
    if (typeof SC === 'undefined' || !scIframe) return;
    widget = SC.Widget(scIframe);

    widget.bind(SC.Widget.Events.READY, () => {
      /* Autoplay if user just picked a theme */
      if (localStorage.getItem(AUTOPLAY_KEY) === '1') {
        localStorage.removeItem(AUTOPLAY_KEY);
        setTimeout(() => widget.play(), 900);
      }
    });

    widget.bind(SC.Widget.Events.PLAY, () => {
      isPlaying = true;
      playerClosed = false;
      setPlayState(true);
      showStickyPlayer();
    });

    widget.bind(SC.Widget.Events.PAUSE, () => {
      isPlaying = false;
      setPlayState(false);
    });

    widget.bind(SC.Widget.Events.FINISH, () => {
      isPlaying = false;
      setPlayState(false);
      spProgressFill.style.width = '100%';
    });

    widget.bind(SC.Widget.Events.PLAY_PROGRESS, data => {
      const pct = (data.relativePosition * 100).toFixed(1);
      spProgressFill.style.width = pct + '%';
      spTime.textContent = formatTime(data.currentPosition);
    });
  }

  /* Try immediately, then poll until SC API loads */
  initSCWidget();
  if (!widget) {
    const waitForSC = setInterval(() => {
      if (typeof SC !== 'undefined') {
        clearInterval(waitForSC);
        initSCWidget();
      }
    }, 100);
  }

  /* --- Toggle play/pause --- */
  function togglePlayPause() {
    if (!widget) return;
    widget.isPaused(paused => {
      if (paused) { widget.play(); } else { widget.pause(); }
    });
  }

  /* --- Visual state sync --- */
  function setPlayState(playing) {
    spPlayIcon.innerHTML  = playing ? '&#9646;&#9646;' : '&#9654;';
    stickyPlayer.classList.toggle('playing', playing);
    if (featWaveform) featWaveform.classList.toggle('playing', playing);
    if (featPlayBtn) {
      featPlayBtn.querySelector('.feat-icon').innerHTML = playing ? '&#9646;&#9646;' : '&#9654;';
      featPlayBtn.classList.toggle('playing', playing);
    }
    if (featPlayMain) {
      featPlayMain.innerHTML = playing ? '&#9646;&#9646; Pause' : '&#9654; Play';
    }
  }

  /* --- Show / hide sticky player --- */
  function showStickyPlayer() {
    if (!playerClosed) {
      stickyPlayer.classList.add('visible');
      document.body.classList.add('player-visible');
    }
  }
  function hideStickyPlayer() {
    stickyPlayer.classList.remove('visible');
    document.body.classList.remove('player-visible');
    playerClosed = true;
    if (widget && isPlaying) widget.pause();
  }

  /* --- Player button events --- */
  if (spPlayBtn)  spPlayBtn.addEventListener('click', togglePlayPause);
  if (spCloseBtn) spCloseBtn.addEventListener('click', hideStickyPlayer);

  /* Featured track play buttons */
  [featPlayBtn, featPlayMain].forEach(btn => {
    if (btn) btn.addEventListener('click', () => {
      playerClosed = false;
      togglePlayPause();
    });
  });

  /* --- Spacebar play/pause ---
       Skips if user is typing in a form field                  */
  document.addEventListener('keydown', e => {
    if (e.code !== 'Space') return;
    const tag = document.activeElement.tagName;
    if (['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(tag)) return;
    if (!widget) return;
    e.preventDefault();
    playerClosed = false;
    togglePlayPause();
  });

  /* ============================================================
     HELPERS (main site only)
     ============================================================ */

  function formatTime(ms) {
    const totalSec = Math.floor(ms / 1000);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
}

/* ============================================================
   SHARED HELPERS
   ============================================================ */

function applyTheme(theme) {
  document.body.classList.remove('theme-rainbow', 'theme-byp', 'theme-holo');
  document.body.classList.add('theme-' + theme);
  document.title = 'Exhilaration – ' + themeLabel(theme);
}

function themeLabel(t) {
  const map = { rainbow: 'Rave Rainbow', byp: 'Euphoria', holo: 'Holographic' };
  return map[t] || 'Exhilaration';
}

function setEqBarHeights() {
  document.querySelectorAll('.eq-bar').forEach(bar => {
    bar.style.animationDuration = (0.5 + Math.random() * 0.6) + 's';
  });
}

function spawnParticles() {
  const container = document.getElementById('heroParticles');
  if (!container) return;
  const colors = getThemeParticleColors();
  const count  = 30;
  for (let i = 0; i < count; i++) createParticle(container, colors);
  setInterval(() => {
    if (container.children.length < count * 1.5) createParticle(container, colors);
  }, 400);
}

function createParticle(container, colors) {
  const p        = document.createElement('div');
  p.classList.add('particle');
  const size     = 2 + Math.random() * 6;
  const duration = 4 + Math.random() * 8;
  const delay    = Math.random() * 4;
  p.style.cssText = `
    width:${size}px; height:${size}px;
    left:${Math.random() * 100}%;
    bottom:-10%;
    background:${colors[Math.floor(Math.random() * colors.length)]};
    box-shadow:0 0 ${size * 2}px ${colors[0]};
    --drift:${(Math.random() - 0.5) * 80}px;
    animation-duration:${duration}s;
    animation-delay:${delay}s;
  `;
  container.appendChild(p);
  setTimeout(() => p.remove(), (duration + delay) * 1000);
}

function getThemeParticleColors() {
  const palettes = {
    rainbow: ['#ff0080', '#ff7700', '#ffff00', '#00ff88', '#00cfff', '#8800ff'],
    byp:     ['#00aaff', '#0066ff', '#ffee00', '#ffcc00', '#ff44cc', '#ff0099'],
    holo:    ['#c0f0ff', '#d0aaff', '#aaffee', '#ffe8ff', '#ffd0f0', '#c8ffcc'],
  };
  const theme = localStorage.getItem(THEME_KEY) || 'rainbow';
  return palettes[theme] || palettes.rainbow;
}

function initScrollReveal() {
  const targets = document.querySelectorAll(
    '.dj-card, .featured-track, .event-item, .booking-form-wrap, .section-heading'
  );
  targets.forEach(el => el.classList.add('reveal'));
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });
  targets.forEach(el => observer.observe(el));
}

function shakeForm(form) {
  const steps = [-8, 8, -5, 5, 0];
  steps.forEach((x, i) => {
    setTimeout(() => { form.style.transform = `translateX(${x}px)`; }, i * 80);
  });
}