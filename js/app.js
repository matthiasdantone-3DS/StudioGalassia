(() => {
  'use strict';

  const STORAGE_KEY = 'studioGalassia.v1';
  const SUBJECTS = [
    'Matematica', 'Italiano', 'Storia', 'Scienze', 'Inglese', 'Fisica',
    'Chimica', 'Informatica', 'Filosofia', 'Arte', 'Diritto', 'Tecnologia',
  ];
  const DURATIONS = [15, 25, 45, 60];
  const GALAXY_W = 800;
  const GALAXY_H = 520;

  const PLANETS = [
    {
      id: 'ambra', name: 'Ambra', c1: '#ffe7b0', c2: '#f59e0b', c3: '#8a3b0a',
      glow: '#fbbf24', tilt: -18, pattern: 'bands',
      rings: [{ rx: 63, ry: 16, w: 5, color: '#fde68a', opacity: 0.9 }],
    },
    {
      id: 'rubino', name: 'Rubino', c1: '#ffb3be', c2: '#e11d48', c3: '#5c0d24',
      glow: '#fb7185', tilt: 16, pattern: 'spots',
      rings: [
        { rx: 57, ry: 13, w: 4, color: '#fda4af', opacity: 0.85 },
        { rx: 66, ry: 17, w: 2, color: '#fb7185', opacity: 0.6 },
      ],
    },
    {
      id: 'smeraldo', name: 'Smeraldo', c1: '#b9f7d9', c2: '#10b981', c3: '#064e3b',
      glow: '#34d399', tilt: -26, pattern: 'bands',
      rings: [{ rx: 60, ry: 21, w: 8, color: '#6ee7b7', opacity: 0.75 }],
    },
    {
      id: 'zaffiro', name: 'Zaffiro', c1: '#c3dcff', c2: '#2563eb', c3: '#172554',
      glow: '#60a5fa', tilt: 20, pattern: 'bands',
      rings: [
        { rx: 64, ry: 15, w: 3, color: '#93c5fd', opacity: 0.9 },
        { rx: 55, ry: 11, w: 3, color: '#60a5fa', opacity: 0.65 },
      ],
    },
    {
      id: 'ametista', name: 'Ametista', c1: '#ecdcff', c2: '#7c3aed', c3: '#2e1065',
      glow: '#a78bfa', tilt: -34, pattern: 'swirl',
      rings: [{ rx: 62, ry: 19, w: 6, color: '#c4b5fd', opacity: 0.8 }],
    },
    {
      id: 'corallo', name: 'Corallo', c1: '#ffe0e4', c2: '#fb7185', c3: '#9f1239',
      glow: '#fb7185', tilt: -10, pattern: 'craters',
      rings: [
        { rx: 58, ry: 14, w: 4, color: '#fda4af', opacity: 0.85 },
        { rx: 67, ry: 16, w: 2, color: '#fecdd3', opacity: 0.55 },
      ],
    },
    {
      id: 'ghiaccio', name: 'Ghiaccio', c1: '#f0fbff', c2: '#7dd3fc', c3: '#0c4a6e',
      glow: '#bae6fd', tilt: 24, pattern: 'cracks',
      rings: [{ rx: 65, ry: 12, w: 3, color: '#e0f2fe', opacity: 0.95 }],
    },
    {
      id: 'ossidiana', name: 'Ossidiana', c1: '#a5b4fc', c2: '#3730a3', c3: '#0b0726',
      glow: '#6366f1', tilt: -8, pattern: 'swirl',
      rings: [
        { rx: 68, ry: 23, w: 2.5, color: '#818cf8', opacity: 0.75 },
        { rx: 60, ry: 17, w: 6, color: '#4f46e5', opacity: 0.55 },
      ],
    },
  ];

  /* ---------- Strumenti ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const pad2 = n => String(n).padStart(2, '0');
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

  function planetById(id) {
    return PLANETS.find(p => p.id === id) || PLANETS[0];
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[ch]));
  }

  function fmtClock(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    return pad2(Math.floor(total / 60)) + ':' + pad2(total % 60);
  }

  function fmtDuration(minutes) {
    const m = Math.max(0, Math.round(minutes));
    const h = Math.floor(m / 60);
    const r = m % 60;
    if (h && r) return h + ' h ' + pad2(r) + ' min';
    if (h) return h + ' h';
    return r + ' min';
  }

  function fmtHoursDecimal(minutes) {
    return (minutes / 60).toLocaleString('it-IT', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }) + ' h';
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashStr(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function prefersReduced() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /* ---------- Dati salvati sul dispositivo ---------- */
  function loadState() {
    const base = {
      version: 1,
      sessions: [],
      active: null,
      prefs: { subject: SUBJECTS[0], planet: PLANETS[0].id, minutes: 25 },
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const data = JSON.parse(raw);
      if (!data || typeof data !== 'object') return base;

      const prefs = data.prefs && typeof data.prefs === 'object' ? data.prefs : {};
      base.prefs.subject = SUBJECTS.includes(prefs.subject) ? prefs.subject : base.prefs.subject;
      base.prefs.planet = PLANETS.some(p => p.id === prefs.planet) ? prefs.planet : base.prefs.planet;
      base.prefs.minutes = DURATIONS.includes(Number(prefs.minutes)) ? Number(prefs.minutes) : 25;

      if (Array.isArray(data.sessions)) {
        base.sessions = data.sessions
          .filter(s => s && typeof s.id === 'string' && typeof s.subject === 'string' &&
            typeof s.planet === 'string' && Number.isFinite(s.minutes) &&
            Number.isFinite(s.x) && Number.isFinite(s.y) && Number.isFinite(s.scale))
          .map(s => ({
            id: s.id,
            subject: s.subject,
            planet: planetById(s.planet).id,
            minutes: s.minutes,
            completedAt: Number(s.completedAt) || Date.now(),
            x: s.x,
            y: s.y,
            scale: s.scale,
          }));
      }

      const a = data.active;
      if (a && typeof a.subject === 'string' && PLANETS.some(p => p.id === a.planet) &&
        DURATIONS.includes(Number(a.minutes))) {
        base.active = {
          subject: a.subject,
          planet: a.planet,
          minutes: Number(a.minutes),
          startedAt: Number(a.startedAt) || Date.now(),
          endsAt: Number(a.endsAt) || Date.now(),
          remainingMs: Number.isFinite(a.remainingMs) ? a.remainingMs : Number(a.minutes) * 60000,
          paused: !!a.paused,
        };
      }
      return base;
    } catch (err) {
      return base;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      /* Memoria del browser piena o bloccata: l'app continua a funzionare. */
    }
  }

  let state = loadState();
  let pendingPlanetId = null;
  let tickHandle = null;
  let toastTimer = null;

  /* ---------- Pianeti disegnati in SVG ---------- */
  let artUid = 0;

  function patternMarkup(p, clipUrl) {
    const c1 = p.c1;
    const c3 = p.c3;
    switch (p.pattern) {
      case 'bands':
        return '<g clip-path="' + clipUrl + '">' +
          '<ellipse cx="0" cy="-24" rx="60" ry="9" fill="' + c3 + '" opacity=".45"/>' +
          '<ellipse cx="0" cy="-8" rx="64" ry="13" fill="' + c3 + '" opacity=".22"/>' +
          '<ellipse cx="0" cy="9" rx="60" ry="7" fill="' + c1 + '" opacity=".35"/>' +
          '<ellipse cx="0" cy="24" rx="58" ry="11" fill="' + c3 + '" opacity=".5"/>' +
          '</g>';
      case 'spots':
        return '<g clip-path="' + clipUrl + '">' +
          '<ellipse cx="-18" cy="10" rx="13" ry="10" fill="' + c3 + '" opacity=".45" transform="rotate(-20 -18 10)"/>' +
          '<circle cx="16" cy="-14" r="9" fill="' + c3 + '" opacity=".35"/>' +
          '<circle cx="20" cy="18" r="6" fill="' + c1 + '" opacity=".4"/>' +
          '<circle cx="-6" cy="-24" r="5" fill="' + c3 + '" opacity=".3"/>' +
          '</g>';
      case 'craters':
        return '<g clip-path="' + clipUrl + '">' +
          '<circle cx="-16" cy="-10" r="11" fill="' + c3 + '" opacity=".3"/>' +
          '<circle cx="-16" cy="-10" r="11" fill="none" stroke="' + c1 + '" stroke-width="1.5" opacity=".35"/>' +
          '<circle cx="18" cy="12" r="8" fill="' + c3 + '" opacity=".32"/>' +
          '<circle cx="18" cy="12" r="8" fill="none" stroke="' + c1 + '" stroke-width="1.5" opacity=".3"/>' +
          '<circle cx="6" cy="-24" r="5" fill="' + c3 + '" opacity=".3"/>' +
          '<circle cx="-22" cy="22" r="4" fill="' + c3 + '" opacity=".3"/>' +
          '</g>';
      case 'swirl':
        return '<g clip-path="' + clipUrl + '">' +
          '<ellipse cx="-6" cy="-12" rx="46" ry="9" fill="' + c1 + '" opacity=".3" transform="rotate(-16 -6 -12)"/>' +
          '<ellipse cx="8" cy="8" rx="44" ry="10" fill="' + c3 + '" opacity=".38" transform="rotate(-16 8 8)"/>' +
          '<ellipse cx="-4" cy="26" rx="40" ry="7" fill="' + c1 + '" opacity=".22" transform="rotate(-16 -4 26)"/>' +
          '</g>';
      case 'cracks':
        return '<g clip-path="' + clipUrl + '" fill="none" stroke="' + c1 + '" stroke-width="1.8" stroke-linecap="round" opacity=".55">' +
          '<path d="M-30 -18 L-14 -6 L-20 8 L-4 18"/>' +
          '<path d="M-14 -6 L4 -16 L18 -8"/>' +
          '<path d="M4 30 L12 16 L28 12"/>' +
          '<path d="M26 -24 L18 -12 L30 -2"/>' +
          '</g>';
      default:
        return '';
    }
  }

  function planetArt(planetId) {
    const p = planetById(planetId);
    const u = 'pa' + (++artUid);
    const id = name => name + '-' + u;

    const ringEllipses = p.rings.map(r =>
      '<ellipse cx="0" cy="0" rx="' + r.rx + '" ry="' + r.ry + '" fill="none" stroke="' + r.color +
      '" stroke-width="' + r.w + '" opacity="' + r.opacity + '" transform="rotate(' + p.tilt + ')"/>'
    ).join('');

    const defs =
      '<radialGradient id="' + id('body') + '" cx="32%" cy="28%" r="80%">' +
        '<stop offset="0%" stop-color="' + p.c1 + '"/>' +
        '<stop offset="52%" stop-color="' + p.c2 + '"/>' +
        '<stop offset="100%" stop-color="' + p.c3 + '"/>' +
      '</radialGradient>' +
      '<radialGradient id="' + id('shade') + '" cx="74%" cy="80%" r="72%">' +
        '<stop offset="0%" stop-color="#020617" stop-opacity=".58"/>' +
        '<stop offset="55%" stop-color="#020617" stop-opacity=".08"/>' +
        '<stop offset="100%" stop-color="#020617" stop-opacity="0"/>' +
      '</radialGradient>' +
      '<clipPath id="' + id('ringclip') + '"><rect x="-92" y="0" width="184" height="92" transform="rotate(' + p.tilt + ')"/></clipPath>' +
      '<clipPath id="' + id('bodyclip') + '"><circle cx="0" cy="0" r="44"/></clipPath>';

    const art =
      '<g opacity=".92">' + ringEllipses + '</g>' +
      '<circle cx="0" cy="0" r="50" fill="' + p.glow + '" opacity=".28"/>' +
      '<circle cx="0" cy="0" r="44" fill="url(#' + id('body') + ')"/>' +
      patternMarkup(p, 'url(#' + id('bodyclip') + ')') +
      '<ellipse cx="-15" cy="-18" rx="16" ry="10" fill="#fff" opacity=".36" transform="rotate(-28 -15 -18)"/>' +
      '<circle cx="0" cy="0" r="44" fill="url(#' + id('shade') + ')"/>' +
      '<g clip-path="url(#' + id('ringclip') + ')">' + ringEllipses + '</g>';

    return { defs, art };
  }

  function planetSVG(planetId) {
    const { defs, art } = planetArt(planetId);
    return '<svg class="planet-svg" viewBox="-72 -72 144 144" aria-hidden="true" focusable="false">' +
      '<defs>' + defs + '</defs>' + art + '</svg>';
  }

  /* ---------- Elementi della pagina ---------- */
  const els = {
    sky: $('#sky'),
    setup: $('.setup'),
    subjects: $('#subjects'),
    planets: $('#planets'),
    picked: $('#planet-picked'),
    timerCard: $('.timer'),
    durations: $('#durations'),
    timerPlanet: $('#timer-planet'),
    time: $('#time-display'),
    meta: $('#timer-meta'),
    ringProgress: $('#ring-progress'),
    btnStart: $('#btn-start'),
    btnPause: $('#btn-pause'),
    btnCancel: $('#btn-cancel'),
    hint: $('#timer-hint'),
    galaxySvg: $('#galaxy-svg'),
    galaxyFrame: $('.galaxy-frame'),
    galaxyPlanets: $('#galaxy-planets'),
    galaxyStars: $('#galaxy-stars'),
    galaxyEmpty: $('#galaxy-empty'),
    galaxyCount: $('#galaxy-count'),
    totalHours: $('#total-hours'),
    totalSub: $('#total-sub'),
    subjectStats: $('#subject-stats'),
    toast: $('#toast'),
  };
  const DEFAULT_TITLE = document.title;

  /* ---------- Sfondo stellato ---------- */
  function buildSky() {
    const rnd = mulberry32(424242);
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 80; i++) {
      const star = document.createElement('i');
      const size = 1 + rnd() * 2.2;
      star.style.left = (rnd() * 100).toFixed(2) + '%';
      star.style.top = (rnd() * 100).toFixed(2) + '%';
      star.style.width = size.toFixed(1) + 'px';
      star.style.height = size.toFixed(1) + 'px';
      star.style.opacity = (0.25 + rnd() * 0.6).toFixed(2);
      star.style.setProperty('--d', (2.6 + rnd() * 4).toFixed(2) + 's');
      star.style.setProperty('--dl', (rnd() * 5).toFixed(2) + 's');
      frag.appendChild(star);
    }
    els.sky.appendChild(frag);
  }

  function buildGalaxyStars() {
    const rnd = mulberry32(20261225);
    let html = '';
    for (let i = 0; i < 140; i++) {
      const x = rnd() * GALAXY_W;
      const y = rnd() * GALAXY_H;
      const r = 0.5 + rnd() * 1.6;
      const o = 0.3 + rnd() * 0.7;
      const twinkle = rnd() < 0.25
        ? ' class="tw" style="animation-delay:' + (rnd() * 4).toFixed(2) + 's"'
        : '';
      html += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r.toFixed(2) +
        '" fill="#fff" opacity="' + o.toFixed(2) + '"' + twinkle + '/>';
    }
    els.galaxyStars.innerHTML = html;
  }

  /* ---------- Scelta materia e pianeta ---------- */
  function renderSubjects() {
    els.subjects.innerHTML = SUBJECTS.map(s => {
      const on = s === state.prefs.subject;
      return '<button type="button" class="chip' + (on ? ' selected' : '') + '" data-subject="' + s +
        '" role="radio" aria-checked="' + on + '"' + (state.active ? ' disabled' : '') + '>' + s + '</button>';
    }).join('');
  }

  function renderPlanets() {
    els.planets.innerHTML = PLANETS.map(p => {
      const on = p.id === state.prefs.planet;
      return '<button type="button" class="planet-card' + (on ? ' selected' : '') + '" data-planet="' + p.id +
        '" role="radio" aria-checked="' + on + '" title="' + p.name + '"' + (state.active ? ' disabled' : '') + '>' +
        planetSVG(p.id) + '<span class="planet-card-name">' + p.name + '</span></button>';
    }).join('');
    els.picked.textContent = planetById(state.prefs.planet).name;
  }

  function selectSubject(subject) {
    if (state.active || !SUBJECTS.includes(subject) || subject === state.prefs.subject) return;
    state.prefs.subject = subject;
    saveState();
    renderSubjects();
    renderTimer();
  }

  function selectPlanet(planetId) {
    if (state.active || !PLANETS.some(p => p.id === planetId) || planetId === state.prefs.planet) return;
    state.prefs.planet = planetId;
    saveState();
    renderPlanets();
    renderTimer();
  }

  /* ---------- Timer basato sull'ora reale ---------- */
  let shownPlanet = null;

  function paintClock(remainingMs, totalMs) {
    els.time.textContent = fmtClock(remainingMs);
    const progress = totalMs > 0 ? clamp(remainingMs / totalMs, 0, 1) : 0;
    els.ringProgress.style.strokeDashoffset = String(100 - progress * 100);
    const a = state.active;
    document.title = a && !a.paused ? fmtClock(remainingMs) + ' · Studio Galassia' : DEFAULT_TITLE;
  }

  function renderTimer() {
    const a = state.active;
    const minutes = a ? a.minutes : state.prefs.minutes;
    const totalMs = minutes * 60000;
    const remaining = a ? (a.paused ? a.remainingMs : Math.max(0, a.endsAt - Date.now())) : totalMs;
    const planetId = a ? a.planet : state.prefs.planet;
    const subject = a ? a.subject : state.prefs.subject;
    const planet = planetById(planetId);

    els.timerCard.style.setProperty('--planet', planet.c1);
    els.timerCard.classList.toggle('paused', !!(a && a.paused));

    if (shownPlanet !== planetId) {
      shownPlanet = planetId;
      els.timerPlanet.innerHTML = planetSVG(planetId);
    }
    els.meta.textContent = subject + ' · ' + planet.name;
    paintClock(remaining, totalMs);

    $$('.dur', els.durations).forEach(btn => {
      const on = Number(btn.dataset.minutes) === minutes;
      btn.classList.toggle('selected', on);
      btn.setAttribute('aria-pressed', String(on));
      btn.disabled = !!a;
    });

    els.btnStart.hidden = !!a;
    els.btnPause.hidden = !a;
    els.btnCancel.hidden = !a;
    els.btnPause.textContent = a && a.paused ? 'Riprendi' : 'Pausa';
    els.btnPause.classList.toggle('pulse', !!(a && a.paused));

    els.setup.classList.toggle('locked', !!a);
    $$('button', els.subjects).forEach(b => { b.disabled = !!a; });
    $$('button', els.planets).forEach(b => { b.disabled = !!a; });

    if (!a) {
      els.hint.textContent = 'Il timer usa l\'ora reale: resta preciso anche se cambi scheda.';
    } else if (a.paused) {
      els.hint.textContent = 'Sessione in pausa. Riprendi quando vuoi: i minuti già studiati sono salvati.';
    } else {
      els.hint.textContent = 'Sessione in corso: puoi cambiare scheda, il timer resta preciso.';
    }
  }

  function ensureTicker() {
    const running = !!(state.active && !state.active.paused);
    if (running && !tickHandle) {
      tickHandle = window.setInterval(tick, 200);
    } else if (!running && tickHandle) {
      window.clearInterval(tickHandle);
      tickHandle = null;
    }
  }

  function stopTicker() {
    if (tickHandle) {
      window.clearInterval(tickHandle);
      tickHandle = null;
    }
  }

  function tick() {
    const a = state.active;
    if (!a || a.paused) {
      ensureTicker();
      return;
    }
    const remaining = a.endsAt - Date.now();
    if (remaining <= 0) {
      completeActive();
      return;
    }
    paintClock(remaining, a.minutes * 60000);
  }

  function startSession() {
    if (state.active) return;
    const now = Date.now();
    const minutes = state.prefs.minutes;
    state.active = {
      subject: state.prefs.subject,
      planet: state.prefs.planet,
      minutes,
      startedAt: now,
      endsAt: now + minutes * 60000,
      remainingMs: minutes * 60000,
      paused: false,
    };
    saveState();
    ensureTicker();
    renderTimer();
  }

  function togglePause() {
    const a = state.active;
    if (!a) return;
    if (a.paused) {
      a.endsAt = Date.now() + a.remainingMs;
      a.paused = false;
    } else {
      a.remainingMs = Math.max(0, a.endsAt - Date.now());
      if (a.remainingMs <= 0) {
        completeActive();
        return;
      }
      a.paused = true;
    }
    saveState();
    ensureTicker();
    renderTimer();
  }

  function cancelSession() {
    if (!state.active) return;
    if (!window.confirm('Annullare questa sessione? I minuti studiati non saranno aggiunti.')) return;
    state.active = null;
    saveState();
    stopTicker();
    renderTimer();
    toast('Sessione annullata.');
  }

  /* ---------- Galassia ---------- */
  function placeSession(session, index) {
    const golden = Math.PI * (3 - Math.sqrt(5));
    const h = hashStr(session.id);
    const angleJitter = ((h % 1000) / 1000 - 0.5) * 0.45;
    const radiusJitter = (h >>> 10) % 12;
    const angle = index * golden + 0.6 + angleJitter;
    const radius = 28 + 34 * Math.sqrt(index) + radiusJitter;
    const rx = Math.min(radius * 1.34, 290);
    const ry = Math.min(radius * 0.8, 178);
    session.x = clamp(400 + Math.cos(angle) * rx, 50, 750);
    session.y = clamp(260 + Math.sin(angle) * ry, 42, 478);
    /* Una sessione più lunga accende un pianeta un po' più grande. */
    session.scale = 0.3 + session.minutes * 0.002;
  }

  function renderGalaxy() {
    els.galaxyPlanets.innerHTML = state.sessions.map(s => {
      const { defs, art } = planetArt(s.planet);
      const pending = s.id === pendingPlanetId;
      return '<g class="g-planet' + (pending ? ' pending' : '') + '" data-id="' + escapeHtml(s.id) +
        '" transform="translate(' + s.x.toFixed(1) + ' ' + s.y.toFixed(1) + ')"><defs>' + defs +
        '</defs><g class="pop"><g transform="rotate(-10) scale(' + s.scale.toFixed(3) + ')">' + art + '</g></g></g>';
    }).join('');

    const n = state.sessions.length;
    const word = n === 1 ? 'pianeta' : 'pianeti';
    els.galaxyEmpty.classList.toggle('hidden', n > 0);
    els.galaxyCount.textContent = n + ' ' + word;
    els.galaxySvg.setAttribute('aria-label', n === 0
      ? 'La tua galassia è ancora vuota'
      : 'La tua galassia: ' + n + ' ' + word);
  }

  /* ---------- Statistiche ---------- */
  function renderStats() {
    const totals = new Map();
    let totalMin = 0;
    for (const s of state.sessions) {
      totals.set(s.subject, (totals.get(s.subject) || 0) + s.minutes);
      totalMin += s.minutes;
    }
    const n = state.sessions.length;
    const sessionWord = n === 1 ? 'sessione' : 'sessioni';
    const planetWord = n === 1 ? 'pianeta' : 'pianeti';

    els.totalHours.textContent = fmtDuration(totalMin);
    els.totalSub.textContent = n + ' ' + sessionWord + ' · ' + n + ' ' + planetWord + ' · ' + fmtHoursDecimal(totalMin);

    const rows = Array.from(totals.entries()).sort((a, b) => b[1] - a[1]);
    if (!rows.length) {
      els.subjectStats.innerHTML = '<p class="stats-empty">Ancora nessuna sessione completata. Scegli materia e pianeta, avvia il timer e torna qui a fine studio.</p>';
      return;
    }
    const max = rows[0][1];
    els.subjectStats.innerHTML = rows.map(([subject, minutes]) => {
      const pct = Math.max(4, Math.round((minutes / max) * 100));
      return '<div class="stat-row"><span class="stat-name">' + escapeHtml(subject) +
        '</span><span class="stat-val">' + fmtDuration(minutes) +
        '</span><div class="stat-bar"><span style="width:' + pct + '%"></span></div></div>';
    }).join('');
  }

  /* ---------- Messaggio in basso ---------- */
  function toast(message) {
    els.toast.textContent = message;
    els.toast.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => els.toast.classList.remove('show'), 4600);
  }

  /* ---------- Fine sessione: il pianeta vola nella galassia ---------- */
  function celebrate(session) {
    const planet = planetById(session.planet);
    const reveal = () => {
      pendingPlanetId = null;
      const el = els.galaxyPlanets.querySelector('.g-planet[data-id="' + session.id + '"]');
      if (el) {
        el.classList.remove('pending');
        el.classList.add('landed');
      }
      toast('Sessione completata! +' + session.minutes + ' min di ' + session.subject +
        '. ' + planet.name + ' è nella tua galassia.');
    };

    if (prefersReduced()) {
      reveal();
      return;
    }

    const frameRect = els.galaxyFrame.getBoundingClientRect();
    const inView = frameRect.top < window.innerHeight - 80 && frameRect.bottom > 80;
    if (!inView) {
      els.galaxyFrame.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    window.setTimeout(() => {
      const src = els.timerPlanet.getBoundingClientRect();
      const svgRect = els.galaxySvg.getBoundingClientRect();
      if (!src.width || !svgRect.width) {
        reveal();
        return;
      }
      const startX = src.left + src.width / 2;
      const startY = src.top + src.height / 2;
      const endX = svgRect.left + (session.x / GALAXY_W) * svgRect.width;
      const endY = svgRect.top + (session.y / GALAXY_H) * svgRect.height;
      const size = 104;

      const flyer = document.createElement('div');
      flyer.className = 'flyer';
      flyer.setAttribute('aria-hidden', 'true');
      flyer.innerHTML = planetSVG(session.planet);
      flyer.style.left = (startX - size / 2) + 'px';
      flyer.style.top = (startY - size / 2) + 'px';
      flyer.style.width = size + 'px';
      flyer.style.height = size + 'px';
      document.body.appendChild(flyer);

      const dx = endX - startX;
      const dy = endY - startY;
      const targetPx = 140 * session.scale * (svgRect.width / GALAXY_W);
      const endScale = Math.max(0.1, targetPx / size);
      const midScale = (1 + endScale) * 0.55;

      const anim = flyer.animate([
        { transform: 'translate(0px, 0px) scale(1) rotate(0deg)' },
        {
          transform: 'translate(' + (dx * 0.5).toFixed(1) + 'px, ' + (dy * 0.5 - 90).toFixed(1) +
            'px) scale(' + midScale.toFixed(3) + ') rotate(160deg)',
          offset: 0.55,
        },
        {
          transform: 'translate(' + dx.toFixed(1) + 'px, ' + dy.toFixed(1) + 'px) scale(' +
            endScale.toFixed(3) + ') rotate(360deg)',
        },
      ], { duration: 1500, easing: 'cubic-bezier(.45,.05,.35,1)' });

      const finish = () => {
        flyer.remove();
        reveal();
      };
      anim.onfinish = finish;
      anim.oncancel = finish;
    }, inView ? 120 : 650);
  }

  function completeActive() {
    const a = state.active;
    if (!a) return;
    stopTicker();

    const session = {
      id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      subject: a.subject,
      planet: a.planet,
      minutes: a.minutes,
      completedAt: Date.now(),
    };
    placeSession(session, state.sessions.length);
    state.sessions.push(session);
    state.active = null;
    pendingPlanetId = session.id;
    saveState();

    renderTimer();
    renderStats();
    renderGalaxy();
    celebrate(session);
  }

  /* ---------- Eventi ---------- */
  function bindEvents() {
    els.subjects.addEventListener('click', e => {
      const btn = e.target.closest('[data-subject]');
      if (!btn) return;
      selectSubject(btn.dataset.subject);
    });

    els.planets.addEventListener('click', e => {
      const btn = e.target.closest('[data-planet]');
      if (!btn) return;
      selectPlanet(btn.dataset.planet);
    });

    els.durations.addEventListener('click', e => {
      const btn = e.target.closest('[data-minutes]');
      if (!btn || state.active) return;
      const minutes = Number(btn.dataset.minutes);
      if (!DURATIONS.includes(minutes)) return;
      state.prefs.minutes = minutes;
      saveState();
      renderTimer();
    });

    els.btnStart.addEventListener('click', startSession);
    els.btnPause.addEventListener('click', togglePause);
    els.btnCancel.addEventListener('click', cancelSession);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return;
      if (state.active && !state.active.paused) tick();
      else renderTimer();
    });
    window.addEventListener('focus', () => {
      if (state.active && !state.active.paused) tick();
    });
    window.addEventListener('pageshow', () => {
      if (state.active && !state.active.paused) tick();
    });
  }

  /* ---------- Avvio ---------- */
  function init() {
    buildSky();
    buildGalaxyStars();
    bindEvents();

    if (state.active && !state.active.paused && state.active.endsAt <= Date.now()) {
      /* La sessione è finita mentre la pagina era chiusa: la registro ora. */
      renderSubjects();
      renderPlanets();
      completeActive();
    } else {
      renderSubjects();
      renderPlanets();
      renderTimer();
      renderStats();
      renderGalaxy();
      ensureTicker();
    }
  }

  init();
})();
