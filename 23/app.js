// Адвент «Щелкунчик» — окно 23 декабря «Па-де-де» (08.12). Сценарий: «Окно 23 — сценарий до сборки (08.12).md».
// Занавес → зал в полумраке, Принц и Мари друг напротив друга → бальная книжка с местами для фразы, под ней карточки собранных слов →
// перетащи слово на место (или коснись слова, потом места): верно — слово вписывается, Принц кланяется / Мари делает реверанс, звучит нота →
// пропущенные дни — пустые места с козочкой того дня и ссылкой на окно: прошёл окно, вернулся — карточка уже здесь →
// все карточки на местах: фраза полная — свет, па-де-де, поддержка; неполная — Принц подаёт Мари руку → «новогоднюю» влетает в книжку → подарок.
(() => {
  'use strict';

  // ── Окно загорается в свой день в 9:00 по Москве. Посмотреть заранее: ?preview. Проверка дат: ?today=2026-12-23T10:00
  const DAY_OPEN = new Date('2026-12-23T09:00:00+03:00');
  const qs = new URLSearchParams(location.search);
  const nowT = qs.get('today') ? new Date(qs.get('today') + '+03:00') : new Date();
  if (nowT < DAY_OPEN && !qs.has('preview')) {
    const wrap = document.querySelector('.stage-wrap');
    document.getElementById('reward')?.remove();
    const left = () => { const s = Math.max(0, (DAY_OPEN - (qs.get('today') ? nowT : new Date())) / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return d ? `${d} д ${h} ч` : `${h} ч ${m} мин`; };
    wrap.innerHTML = `<div class="locked-card">
      <img class="lc-goat" src="../assets/goat_23.webp" alt="">
      <p class="lc-riddle">Танец двоих в&nbsp;главный вечер бала</p>
      <h2>Окно загорится 23&nbsp;декабря в&nbsp;9:00</h2>
      <p class="lc-timer">Осталось <b id="lcLeft">${left()}</b></p>
      <a class="btn" href="../">Ко всем окнам</a>
    </div>`;
    setInterval(() => { const el = document.getElementById('lcLeft'); if (el) el.textContent = left(); }, 30000);
    return;
  }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const $ = id => document.getElementById(id);
  const stage = $('stage'), world = $('world'), cv = $('scene'), ctx = cv.getContext('2d');
  const flash = $('flash'), gift = $('gift'), giftImg = $('giftImg'), giftHit = $('giftHit');
  const hint = $('hint'), showMe = $('showMe'), reward = $('reward'), replayBtn = $('replay'), soundBtn = $('sound');
  const desk = $('desk'), linesEl = $('lines'), deck = $('deck'), deckNote = $('deckNote'), deckText = $('deckText'), takeBtn = $('takeGift');
  ['ajar', 'open'].forEach(k => { const i = new Image(); i.src = `assets/gift_${k}.webp`; });

  // ── Рисунки. h / ref = доля роста стоящей фигуры; ax — опорное копыто (доля ширины); face — куда смотрит рисунок (1 — вправо)
  const META = {
    pr_invite: { w: 469, h: 903, ax: .3724, ref: 903, face: 1 }, pr_bow: { w: 528, h: 815, ax: .3845, ref: 903, face: -1 }, pr_dance: { w: 619, h: 849, ax: .5258, ref: 903, face: 1 },
    mari_look: { w: 438, h: 891, ax: .5172, ref: 891, face: 1 }, mari_spin: { w: 624, h: 866, ax: .4975, ref: 891, face: 1 }, mari_curtsy: { w: 554, h: 794, ax: .4747, ref: 930, face: 1 },
    pair_lift: { w: 664, h: 837, ax: .2445, ref: 617, face: 1 }, pair_bow: { w: 645, h: 704, ax: .4665, ref: 704, face: 1 },
  };
  const MARI_K = .9; // Мари чуть ниже Принца (по общему рисунку пары)
  const loadImg = src => { const im = new Image(); im.decoding = 'async'; im.src = src; return im; };
  const IM = { hall: loadImg('assets/hall.webp'), dark: loadImg('assets/hall_dark.webp') };
  for (const k of Object.keys(META)) IM[k] = loadImg(`assets/${k}.webp`);
  const okImg = im => im && im.complete && im.naturalWidth > 0;

  // ── Размеры. Зал 1672 × 941: круг для танца — (0,5; 0,835), люстра — (0,5; 0,2). Танцуют в свободной от книжки части сцены
  const IMG_W = 1672, IMG_H = 941;
  let W = 0, H = 0, dpr = 1, gw = 0, gh = 0, giftAt = null;
  const L = { bx: 0, by: 0, bw: 0, bh: 0, cx: 0, cy: 0, hm: 0, gap: 0, chx: 0, chy: 0, top: 0, lift: 1 };
  const portrait = () => H > W;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function measure() {
    const r = stage.getBoundingClientRect(), d = desk.getBoundingClientRect();
    W = r.width; H = r.height;
    const P = portrait();
    const A = P ? { x: 0, y: 0, w: W, h: d.top - r.top } : { x: 0, y: 0, w: d.left - r.left, h: H };
    // на телефоне зал подгоняется под часть над книжкой (под книжкой — тёмная подложка), чтобы пол зала был под копытами
    const sc = P ? Math.max(W / IMG_W, (A.h + 40) / IMG_H) * 1.08 : Math.max(W / IMG_W, H / IMG_H) * 1.12;
    L.bw = IMG_W * sc; L.bh = IMG_H * sc;
    L.cx = A.x + A.w / 2; L.cy = A.y + A.h * (P ? .9 : .86); L.top = A.y;
    L.bx = clamp(L.cx - L.bw / 2, W - L.bw, 0); L.by = P ? Math.min(0, L.cy - L.bh * .835) : clamp(L.cy - L.bh * .835, H - L.bh, 0);
    L.hm = P ? Math.min(A.h * .8, A.w * .62) : Math.min(A.h * .64, A.w * .5);
    L.gap = L.hm * (P ? .34 : .38);
    // поддержка выше пары: на телефоне ужимаем, чтобы Мари не упиралась в край сцены
    L.lift = Math.min(1, (L.cy - L.top - 10) / (L.hm * META.pair_lift.h / META.pair_lift.ref));
    L.chx = L.bx + L.bw / 2; L.chy = L.by + L.bh * .2;
    gw = L.hm * .26; gh = gw * 311 / 332;
    Object.assign(gift.style, { width: gw + 'px', height: gh + 'px' });
    dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    if (giftAt) placeGift();
  }
  function placeGift() { giftAt = { x: L.cx + L.hm * .52, y: L.cy + 2 }; gift.style.left = giftAt.x - gw / 2 + 'px'; gift.style.top = giftAt.y - gh + 'px'; }

  // ── Время ──
  let run = 0;
  const alive = t => t === run;
  const wait = (ms, t) => new Promise((res, rej) => setTimeout(() => alive(t) ? res() : rej('stop'), reduce ? Math.min(ms, 300) : ms));
  const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const smooth = (a, b, x) => { const q = Math.max(0, Math.min(1, (x - a) / (b - a))); return q * q * (3 - 2 * q); };
  function tween(dur, fn, t, e = ease) {
    if (reduce) dur = Math.min(dur, 300);
    return new Promise((res, rej) => {
      const start = performance.now();
      (function step(now) {
        if (!alive(t)) return rej('stop');
        const p = Math.min(1, (now - start) / dur); fn(e(p));
        p < 1 ? requestAnimationFrame(step) : res();
      })(start);
    });
  }

  // ── Подсказка ──
  function showHint(text, xPx, yPx) {
    hint.textContent = text;
    const half = hint.offsetWidth / 2 + 12;
    hint.style.left = Math.max(half, Math.min(W - half, xPx)) + 'px';
    hint.style.top = Math.max(48, yPx) + 'px';
    hint.classList.remove('off');
  }
  const hideHint = () => hint.classList.add('off');
  // 11.12: на телефоне подсказки — строкой на свитке: наверху сцены они ложились на головы Принца и Мари
  const hintTop = text => { if (portrait()) { hideHint(); $('bookHint').textContent = text; } else showHint(text, L.cx, L.top + 12); };

  // ── Звук (синтез в браузере) ──
  let ac = null, muted = false;
  // Звук на айфоне (08.12): 1) просим режим «воспроизведение», как у музыки, — иначе iOS глушит звук при включённом переключателе «Бесшумно»;
  // 2) после сворачивания, звонка или перехода в ВК iOS ставит звук на паузу — будим его при следующем касании и при возвращении на страницу.
  function silentWav() {
    const n = 800, b = new ArrayBuffer(44 + n), v = new DataView(b), s = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVE'); s(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); s(36, 'data'); v.setUint32(40, n, true);
    for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
    return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
  }
  function wakeAudio() { if (ac && ac.state !== 'running') { try { const p = ac.resume(); if (p && p.catch) p.catch(() => {}); } catch {} } }
  function audio() {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
      try { const el = new Audio(silentWav()); el.setAttribute('playsinline', ''); el.setAttribute('x-webkit-airplay', 'deny'); const p = el.play(); if (p && p.catch) p.catch(() => {}); } catch {}
      ['touchend', 'click', 'keydown'].forEach(e => addEventListener(e, wakeAudio, { passive: true }));
      document.addEventListener('visibilitychange', () => { if (!document.hidden) wakeAudio(); });
      addEventListener('pageshow', wakeAudio);
    }
    wakeAudio();
    return ac;
  }
  function tone(freq, dur, vol, type = 'sine', when = 0) {
    if (muted || !ac) return; const a = ac; const t = a.currentTime + when;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  const bell = (f, when = 0, vol = 0.05) => { tone(f, 1.6, vol, 'sine', when); tone(f * 2.01, 0.7, vol * .3, 'sine', when); tone(f * 3, .35, vol * .12, 'triangle', when); };
  const celesta = (f, when = 0, vol = .03) => { tone(f, 1.2, vol, 'sine', when); tone(f * 4.01, .22, vol * .25, 'sine', when); tone(f * 2, .45, vol * .2, 'triangle', when); };
  const harp = (fs, when = 0, vol = .016) => fs.forEach((f, i) => { tone(f, 1.6, vol, 'triangle', when + i * .07); tone(f * 2, .5, vol * .3, 'sine', when + i * .07); });
  soundBtn.addEventListener('click', () => {
    muted = !muted; soundBtn.setAttribute('aria-pressed', String(!muted));
    soundBtn.textContent = muted ? 'Звук выкл.' : 'Звук вкл.';
  });
  // Каждое верное слово — следующая нота нисходящей гаммы соль мажор: так звучит тема па-де-де Чайковского (общественное достояние)
  const SCALE = [987.77, 880, 783.99, 739.99, 659.25, 587.33, 523.25, 493.88, 440, 392];
  // Тема в финале: та же гамма от соль, под ней арфа
  const THEME = [783.99, 739.99, 659.25, 587.33, 523.25, 493.88, 440, 392];
  const HARP = [[196, 246.94, 293.66], [246.94, 293.66, 392], [261.63, 329.63, 392], [220, 261.63, 329.63], [261.63, 329.63, 440], [196, 246.94, 293.66], [146.83, 220, 293.66], [196, 246.94, 392]];
  function playTheme(step = .62) {
    THEME.forEach((f, i) => { celesta(f, i * step, .034); tone(f / 2, step * 1.4, .012, 'sine', i * step); harp(HARP[i], i * step, .012); });
    return THEME.length * step;
  }

  // ── Актёры: Принц, Мари и общий рисунок пары. Смена позы — мягкая подмена за 0,35 с ──
  const act = {
    pr: { key: 'pr_invite', prev: null, t0: 0, a: 1 },
    mari: { key: 'mari_look', prev: null, t0: 0, a: 1 },
    pair: { key: 'pair_bow', prev: null, t0: 0, a: 0 },
  };
  const live = { lit: 0, sep: 1, enter: 0, sparkle: 0, orbit: 0, twirl: 0, rise: 0 };   // orbit — круг вальса (0…2π), twirl — оборот Мари, rise — покачивание поддержки
  let clock = 0;
  function pose(o, key) { if (o.key === key) return; o.prev = o.key; o.key = key; o.t0 = clock; }
  function drawFig(c, key, x, y, hd, sxv, alpha, center = false, rot = 0) {
    if (alpha <= .01) return; const im = IM[key]; if (!okImg(im)) return;
    const m = META[key], h = hd * m.h / m.ref, w = h * m.w / m.h;
    if (center) x -= (.5 - m.ax) * w * sxv;
    c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(sxv * m.face, 1);
    c.globalAlpha = alpha; c.drawImage(im, -m.ax * w, -h, w, h); c.restore();
  }
  // 11.12: тень без жёсткого края — рассеянная светлая и короткая плотная у копыт, обе тают к краю (было тёмное пятно-овал)
  function shadow(c, x, y, hd, a, wide = 1) {
    const blob = (rx, ry, al) => {
      c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(rx, ry);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, `rgba(50, 18, 8, ${al})`); g.addColorStop(.55, `rgba(50, 18, 8, ${al * .4})`); g.addColorStop(1, 'rgba(50, 18, 8, 0)');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 6.283); c.fill(); c.restore();
    };
    blob(hd * .2 * wide, hd * .035, .16);
    blob(hd * .075 * wide, hd * .014, .38);
  }
  // o — актёр, dir — куда он должен смотреть (1 — вправо), hd — рост
  function drawActor(c, o, x, y, hd, dir, alpha, center = false, rot0 = 0) {
    const mix = o.prev ? smooth(0, .18, clock - o.t0) : 1;   // 09.12: быстрая смена за искрами, без долгого наплыва двух поз
    const sway = Math.sin(clock * 1.6 + x) * .012 * (1 - live.sparkle) + rot0;
    const k = key => key === 'pair_lift' ? L.lift : 1;
    if (o.prev && mix < 1) drawFig(c, o.prev, x, y, hd * k(o.prev), dir, alpha * (1 - smooth(.5, 1, mix)), center, sway);
    drawFig(c, o.key, x, y, hd * k(o.key), dir, alpha * (o.prev ? smooth(0, .5, mix) : 1), center, sway);
  }

  function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function chandelier(c, t, amount) {
    const R = L.bw * .13;
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let j = 0; j < 18; j++) {
      const a = hash(j + 7) * 6.283, d = hash(j + 13) * R, x = L.chx + Math.cos(a) * d, y = L.chy + Math.sin(a) * d * .45;
      const v = Math.pow(Math.max(0, Math.sin(t * 2.6 + j * 1.7)), 6) * amount;
      if (v < .02) continue;
      const g = c.createRadialGradient(x, y, 0, x, y, 9); g.addColorStop(0, `rgba(255, 246, 214, ${v})`); g.addColorStop(1, 'rgba(255, 220, 150, 0)');
      c.fillStyle = g; c.fillRect(x - 9, y - 9, 18, 18);
    }
    c.restore();
  }
  // золотая пыльца в финале
  function dust(c, t, amount) {
    const n = Math.round(36 * amount);
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let j = 0; j < n; j++) {
      const h1 = hash(j), h2 = hash(j + 50), h3 = hash(j + 99);
      const y = (((t * (.03 + h2 * .04) + h3) % 1.1) - .05) * H;
      const x = L.cx + (h1 - .5) * L.hm * 2.2 + Math.sin(t * .7 + j) * 18;
      const s = 1.5 + h2 * 2.5, v = (.5 + .5 * Math.sin(t * 3 + j * 2.1)) * amount;
      const g = c.createRadialGradient(x, y, 0, x, y, s * 3); g.addColorStop(0, `rgba(255, 236, 180, ${v})`); g.addColorStop(1, 'rgba(255, 220, 150, 0)');
      c.fillStyle = g; c.fillRect(x - s * 3, y - s * 3, s * 6, s * 6);
    }
    c.restore();
  }
  function drawScene(t) {
    const c = ctx;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = '#140b0c'; c.fillRect(0, 0, W, H);
    if (okImg(IM.dark)) c.drawImage(IM.dark, L.bx, L.by, L.bw, L.bh);
    if (live.lit > 0 && okImg(IM.hall)) { c.globalAlpha = live.lit; c.drawImage(IM.hall, L.bx, L.by, L.bw, L.bh); c.globalAlpha = 1; }
    const vg = c.createRadialGradient(L.cx, L.cy - L.hm * .45, L.hm * .5, L.cx, L.cy - L.hm * .45, Math.max(W, H) * .8);
    vg.addColorStop(0, 'rgba(34, 12, 8, 0)'); vg.addColorStop(1, `rgba(34, 12, 8, ${.55 - live.lit * .2})`);
    c.fillStyle = vg; c.fillRect(0, 0, W, H);
    if (live.lit > 0) chandelier(c, t, live.lit);
    // луч прожектора на паре
    const g = c.createRadialGradient(L.cx, L.cy - L.hm * .2, 0, L.cx, L.cy - L.hm * .2, L.hm * 1.1);
    g.addColorStop(0, `rgba(255, 226, 170, ${.16 + .08 * (1 - live.lit)})`); g.addColorStop(1, 'rgba(255, 226, 170, 0)');
    c.fillStyle = g; c.fillRect(L.cx - L.hm * 1.2, L.cy - L.hm * 1.4, L.hm * 2.4, L.hm * 2.4);
    const en = live.enter, single = 1 - act.pair.a;
    const off = L.gap * live.sep * (1 + (1 - en) * .9);
    // круг вальса: пара обходит центр по эллипсу, ближний чуть крупнее и ниже, на середине круга меняются местами и разворачиваются
    const th = live.orbit, cs = Math.cos(th), sn = Math.sin(th);
    const xP = L.cx - off * cs, xM = L.cx + off * cs;
    const dirP = Math.max(-1, Math.min(1, cs * 3)), dirM = -dirP;
    const kP = 1 + .05 * sn, kM = 1 - .05 * sn, yP = L.cy + L.hm * .03 * sn, yM = L.cy - L.hm * .03 * sn;
    // оборот Мари: зеркалится через ребро, как настоящий поворот
    const tw = Math.cos(live.twirl * Math.PI * 2);
    if (single > .01) {
      const drawP = () => { shadow(c, xP, yP, L.hm * kP, single * en); drawActor(c, act.pr, xP, yP, L.hm * kP, dirP || .01, single * smooth(0, .7, en)); };
      const drawM = () => { shadow(c, xM, yM, L.hm * MARI_K * kM, single * en); drawActor(c, act.mari, xM, yM, L.hm * MARI_K * kM, (dirM || .01) * tw, single * smooth(0, .7, en)); };
      if (sn > 0) { drawM(); drawP(); } else { drawP(); drawM(); }
    }
    if (act.pair.a > .01) {
      const r = live.rise, lift = Math.sin(r * Math.PI);
      shadow(c, L.cx, L.cy, L.hm, act.pair.a * (1 - lift * .25), 2.2 * (1 - lift * .1));
      drawActor(c, act.pair, L.cx, L.cy - L.hm * .035 * lift, L.hm, 1, act.pair.a, true, Math.sin(r * Math.PI * 2) * .025);
    }
    if (live.sparkle > 0) dust(c, t, live.sparkle);
  }
  function frame(now) { clock = now / 1000; drawScene(clock); requestAnimationFrame(frame); }

  // ── Искры ──
  function burst(x, y, n = 18, spread = 80, cls = '') {
    for (let i = 0; i < n; i++) {
      const sp = document.createElement('span'); sp.className = 'spark' + (cls ? ' ' + cls : ''); world.appendChild(sp);
      const a = Math.random() * Math.PI * 2, d = 30 + Math.random() * spread;
      sp.animate([
        { transform: `translate(${x}px, ${y}px) scale(.4)`, opacity: 1 },
        { transform: `translate(${x + Math.cos(a) * d}px, ${y + Math.sin(a) * d * 0.8}px) scale(.8)`, opacity: 0 }
      ], { duration: reduce ? 200 : 900 + Math.random() * 500, delay: i * 12, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' }).onfinish = () => sp.remove();
    }
  }
  function ring(x, y, r1, dur = 1100) {
    const el = document.createElement('div'); el.className = 'ring'; world.appendChild(el);
    el.animate([
      { left: x + 'px', top: y + 'px', width: '0px', height: '0px', transform: 'translate(-50%, -50%)', opacity: 1 },
      { left: x + 'px', top: y + 'px', width: r1 * 2 + 'px', height: r1 * 2 + 'px', transform: 'translate(-50%, -50%)', opacity: 0 }
    ], { duration: reduce ? 250 : dur, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' }).onfinish = () => el.remove();
  }
  const inStage = r => { const s = stage.getBoundingClientRect(); return { x: r.left - s.left + r.width / 2, y: r.top - s.top + r.height / 2 }; };

  // ── Слова: запоминаются в браузере человека (localStorage) ──
  const KEY = 'advent-nutcracker-2026-words', PLACED_KEY = 'advent-nutcracker-23-placed';
  const loadWords = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const PHRASE = [
    { w: 'Чудо', d: 13 }, { w: 'приходит', d: 14 }, { w: 'к' }, { w: 'тем,', d: 15 }, { w: 'кто', d: 16 }, { w: 'каждый', d: 17 },
    { w: 'вечер', d: 18 }, { w: 'зажигает', d: 19 }, { w: 'свет', d: 20 }, { w: 'и' }, { w: 'ждёт', d: 21 }, { w: 'свою', d: 22 }, { w: 'новогоднюю', d: 23 }, { w: 'сказку', d: 24 },
  ];
  const TOTAL = PHRASE.filter(p => p.d).length;
  const BUILD = PHRASE.filter(p => p.d && p.d <= 22).map(p => p.d); // 13…22 — их человек перетаскивает сам
  const wordOf = (w, d) => w[d] || PHRASE.find(p => p.d === d).w;
  // разложенные по местам слова помним до конца сеанса: ушёл в пропущенное окно и вернулся — книжка не пустеет
  const loadPlaced = () => { try { return new Set(JSON.parse(sessionStorage.getItem(PLACED_KEY)) || []); } catch { return new Set(); } };
  const savePlaced = () => { try { sessionStorage.setItem(PLACED_KEY, JSON.stringify([...placed])); } catch {} };
  let words = loadWords(), placed = new Set();

  // ── Бальная книжка ──
  const slotEls = {};
  let measureCtx = null;
  function textW(s, font) { measureCtx = measureCtx || document.createElement('canvas').getContext('2d'); measureCtx.font = font; return measureCtx.measureText(s).width; }
  function buildBook() {
    linesEl.innerHTML = '';
    const fs = parseFloat(getComputedStyle(linesEl).fontSize) || 22, font = `700 ${fs}px Caveat, cursive`;
    PHRASE.forEach(p => {
      let el;
      if (!p.d) { el = document.createElement('span'); el.className = 'w'; el.textContent = p.w; }
      else if (p.d === 24) { el = document.createElement('span'); el.className = 'slot later'; el.innerHTML = '<small>24 декабря</small>'; }
      else if (p.d === 23) { el = document.createElement('span'); el.className = 'slot today'; el.innerHTML = '<small>слово дня</small>'; if (todayDone) { el.className = 'slot filled'; el.textContent = DAY.word; } }
      else if (placed.has(p.d)) { el = document.createElement('span'); el.className = 'slot filled'; el.textContent = wordOf(words, p.d); }
      else if (words[p.d]) {
        el = document.createElement('button'); el.type = 'button'; el.className = 'slot open';
        el.setAttribute('aria-label', `Место для ${BUILD.indexOf(p.d) + 1}-го слова фразы`);
        el.addEventListener('click', () => { if (sel) tryPlace(sel, el); });
      } else {
        el = document.createElement('a'); el.className = 'slot miss'; el.href = `../${p.d}/`;
        el.innerHTML = `<img src="../assets/goat_${p.d}.webp" alt=""><small>окно ${p.d}</small>`;
        el.setAttribute('aria-label', `Слово из окна ${p.d} ещё не собрано. Открыть окно ${p.d}`);
      }
      if (p.d) { el.dataset.d = p.d; el.style.setProperty('--w', Math.ceil(textW(wordOf(words, p.d), font) + 6) + 'px'); slotEls[p.d] = el; }
      linesEl.appendChild(el); linesEl.appendChild(document.createTextNode(' '));
    });
  }

  // ── Карточки слов ──
  let sel = null, mode = '', idleTimer = null, todayDone = false;
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function makeCard(d) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'card-w'; b.dataset.d = d;
    b.textContent = wordOf(words, d); b.style.setProperty('--r', (Math.random() * 6 - 3).toFixed(1) + 'deg');
    bindCard(b); return b;
  }
  function buildDeck() {
    deck.innerHTML = ''; sel = null;
    shuffle(BUILD.filter(d => words[d] && !placed.has(d))).forEach(d => deck.appendChild(makeCard(d)));
  }
  const missing = () => BUILD.filter(d => !words[d]);
  function missText(n, list) {
    const ws = n === 1 ? 'слова' : 'слов';
    if (n > 4) return `Не хватает ${n} ${ws} — все прошлые окна открыты`;
    const names = list.length === 1 ? `окно ${list[0]} открыто` : `окна ${list.slice(0, -1).join(', ')} и ${list[list.length - 1]} открыты`;
    return `Не хватает ${n} ${ws} — ${names}`;
  }
  function updateNote() {
    const miss = missing(), cards = deck.children.length;
    takeBtn.hidden = true; deckNote.classList.remove('final');
    if (mode === 'empty') { deckNote.hidden = false; deckText.textContent = 'Все окна открыты — пройди их, и слова встанут сюда сами.'; takeBtn.hidden = false; }
    else deckNote.hidden = true;
  }
  function select(b) {
    if (sel) sel.classList.remove('sel');
    sel = b; if (b) b.classList.add('sel');
    linesEl.classList.toggle('targeting', !!b);
  }
  function slotAt(x, y) {
    let best = null, bd = 1e9;
    linesEl.querySelectorAll('.slot.open').forEach(s => {
      const r = s.getBoundingClientRect(), pad = 14;
      if (x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad) {
        const dd = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2)); if (dd < bd) { bd = dd; best = s; }
      }
    });
    return best;
  }
  function bindCard(b) {
    b.addEventListener('pointerdown', e => {
      if (mode !== 'build' || e.button > 0) return;
      e.preventDefault(); audio(); nudge();
      try { b.setPointerCapture(e.pointerId); } catch {}
      const sx = e.clientX, sy = e.clientY; let moved = false, hov = null;
      const move = ev => {
        const dx = ev.clientX - sx, dy = ev.clientY - sy;
        if (!moved && Math.hypot(dx, dy) > 6) { moved = true; b.classList.add('drag'); select(null); }
        if (!moved) return;
        b.style.transform = `translate(${dx}px, ${dy}px) scale(1.08)`;
        const s = slotAt(ev.clientX, ev.clientY); if (s !== hov) { hov?.classList.remove('hover'); hov = s; s?.classList.add('hover'); }
      };
      const up = ev => {
        b.removeEventListener('pointermove', move); b.removeEventListener('pointerup', up); b.removeEventListener('pointercancel', up);
        hov?.classList.remove('hover');
        if (!moved) { select(sel === b ? null : b); return; }
        b.classList.remove('drag');
        const s = ev.type === 'pointerup' ? slotAt(ev.clientX, ev.clientY) : null;
        if (s) tryPlace(b, s); else back(b);
      };
      b.addEventListener('pointermove', move); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    });
    b.addEventListener('click', e => { if (e.detail === 0 && mode === 'build') { audio(); select(sel === b ? null : b); } }); // клавиатура
  }
  function back(b) {
    b.classList.add('back'); b.style.transform = '';
    setTimeout(() => b.classList.remove('back'), 400);
  }
  let wrongOnce = false;
  function tryPlace(b, slot) {
    if (b.dataset.d === slot.dataset.d) return place(b, slot);
    tone(196, .3, .05, 'triangle'); tone(185, .3, .03, 'sine', .05);
    slot.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(0)' }], { duration: 300 });
    select(null); back(b);
    if (!wrongOnce) { wrongOnce = true; hintTop('Не то место — попробуй другое'); setTimeout(() => { if (mode === 'build') hintTop(BUILD_HINT()); }, 1800); }
  }
  function place(b, slot) {
    const d = +b.dataset.d, br = b.getBoundingClientRect(), sr = slot.getBoundingClientRect(), s0 = stage.getBoundingClientRect();
    select(null);
    // летящая карточка: из того места, где её отпустили, — в своё место в книжке
    const fly = document.createElement('span'); fly.className = 'card-w fly'; fly.textContent = b.textContent; stage.appendChild(fly);
    const fx = br.left - s0.left, fy = br.top - s0.top;
    fly.animate([
      { transform: `translate(${fx}px, ${fy}px)`, opacity: 1 },
      { transform: `translate(${sr.left - s0.left + (sr.width - br.width) / 2}px, ${sr.top - s0.top + (sr.height - br.height) / 2}px) scale(.85)`, opacity: .0 }
    ], { duration: reduce ? 120 : 420, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).onfinish = () => fly.remove();
    b.remove();
    placed.add(d); savePlaced();
    setTimeout(() => {
      const f = document.createElement('span'); f.className = 'slot filled ink'; f.dataset.d = d; f.textContent = wordOf(words, d);
      f.style.setProperty('--w', slot.style.getPropertyValue('--w')); slot.replaceWith(f); slotEls[d] = f;
      const c = inStage(f.getBoundingClientRect()); burst(c.x, c.y, 10, 30);
    }, reduce ? 100 : 380);
    const k = BUILD.filter(x => placed.has(x)).length - 1;
    celesta(SCALE[Math.min(k, SCALE.length - 1)], 0, .04); tone(196, .9, .014, 'sine');
    bow(k);
    updateNote(); nudge();
    if (!deck.children.length) { mode = ''; clearTimeout(idleTimer); showMe.hidden = true; setTimeout(() => finale(curRun), reduce ? 200 : 900); }
  }
  // поклон на каждое верное слово: по очереди Принц и Мари
  let bowTimer = null;
  function bow(k) {
    clearTimeout(bowTimer);
    if (k % 2 === 0) { pose(act.pr, 'pr_bow'); bowTimer = setTimeout(() => pose(act.pr, 'pr_invite'), 1100); }
    else { pose(act.mari, 'mari_curtsy'); bowTimer = setTimeout(() => pose(act.mari, 'mari_look'), 1100); }
  }
  // «Помочь»: подсветить место для одной карточки
  function nudge() { clearTimeout(idleTimer); showMe.hidden = true; idleTimer = setTimeout(() => { if (mode === 'build') showMe.hidden = false; }, 14000); }
  showMe.addEventListener('click', () => {
    const b = deck.querySelector('.card-w'); if (!b) return;
    const s = slotEls[b.dataset.d]; showMe.hidden = true;
    [b, s].forEach(el => { el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse'); });
    select(b); nudge();
  });
  takeBtn.addEventListener('click', () => { if (mode === 'empty') { mode = ''; deckNote.hidden = true; finale(curRun); } });
  const BUILD_HINT = () => 'Перетащи слова, которые открывались каждый день, на их места';

  // вернулся из пропущенного окна — новое слово ложится в карточки
  function refreshWords() {
    const w = loadWords(), fresh = BUILD.filter(d => w[d] && !words[d]);
    words = w; renderPhrase();
    if (!fresh.length) return;
    // 09.12: раньше во время выхода пары (mode '') слова попадали в память, а книжка не перестраивалась —
    // оставались козочки-заглушки, а в конце писалось «Фраза собрана». Теперь книжка и карточки догоняют память всегда.
    if (mode === '') { buildBook(); buildDeck(); return; }
    if (mode === 'final') { pendingRefresh = true; return; }
    if (!['build', 'empty', 'done'].includes(mode)) return;
    const wasDone = mode === 'done';
    mode = 'build'; buildBook();
    fresh.forEach(d => { const b = makeCard(d); deck.appendChild(b); b.animate([{ transform: 'translateY(16px) scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 500, easing: 'cubic-bezier(.2,1.2,.3,1)' }); });
    updateNote(); nudge(); hintTop(wasDone ? 'Новое слово! Положи его на место' : BUILD_HINT());
  }
  let pendingRefresh = false;
  addEventListener('pageshow', e => { if (e.persisted) refreshWords(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshWords(); });

  // ── Сброс ──
  let seenProgramme = false, curRun = 0, giftShown = false;
  const startPressed = new Promise(res => $('startBtn').addEventListener('click', res, { once: true }));
  function reset() {
    run++; curRun = run; clearTimeout(idleTimer); clearTimeout(bowTimer); mode = ''; sel = null; wrongOnce = false;
    Object.assign(live, { lit: 0, sep: 1, enter: 0, sparkle: 0, orbit: 0, twirl: 0, rise: 0 });
    Object.assign(act.pr, { key: 'pr_invite', prev: null, a: 1 }); Object.assign(act.mari, { key: 'mari_look', prev: null, a: 1 }); Object.assign(act.pair, { key: 'pair_bow', prev: null, a: 0 });
    stage.classList.remove('shown', 'open', 'building');
    stage.classList.add('instant'); requestAnimationFrame(() => stage.classList.remove('instant'));
    gift.className = 'gift floor'; giftImg.src = 'assets/gift_closed.webp'; gift.style.transform = ''; giftAt = null; giftHit.hidden = true;
    world.querySelectorAll('.spark, .ring').forEach(n => n.remove());
    flash.style.opacity = 0; showMe.hidden = true; hideHint();
    $('giftModal').classList.remove('in'); $('giftModal').hidden = true; tapResolve = null;
    words = loadWords(); placed = loadPlaced(); [...placed].forEach(d => { if (!words[d]) placed.delete(d); });
    $('scroll').classList.remove('sealed'); $('bookHint').textContent = 'Расставь слова, которые открывались каждый день'; todayDone = false; buildBook(); buildDeck(); deckNote.hidden = true; deckNote.classList.remove('final'); desk.classList.remove('on');
  }

  // ── Спектакль ──
  let tapResolve = null;
  giftHit.addEventListener('click', () => { if (tapResolve) { const r = tapResolve; tapResolve = null; r(); } });
  async function play() {
    reset(); const t = run;
    try {
      const prog = $('programme');
      if (!seenProgramme) {
        prog.hidden = false;
        await startPressed;
        if (!alive(t)) return;
        seenProgramme = true; audio();
        prog.classList.add('gone'); setTimeout(() => { prog.hidden = true; }, 500);
      } else prog.hidden = true;

      // 1. Занавес: зал в полумраке, Принц и Мари выходят в круг света
      stage.classList.add('shown');
      const r = stage.getBoundingClientRect();
      if (r.bottom > innerHeight || r.top < 0) stage.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      await wait(400, t);
      stage.classList.add('open'); desk.classList.add('on');
      harp([196, 246.94, 293.66, 392], 0, .02);
      await tween(1800, p => { live.enter = p; }, t, x => 1 - Math.pow(1 - x, 3));
      pose(act.pr, 'pr_bow'); await wait(900, t); pose(act.pr, 'pr_invite'); pose(act.mari, 'mari_curtsy'); await wait(900, t); pose(act.mari, 'mari_look');

      // 2. Бальная книжка и карточки
      await wait(300, t);
      const have = BUILD.filter(d => words[d]).length;
      if (!have) { mode = 'empty'; updateNote(); hintTop('Сегодня Принц и Мари танцуют па-де-де'); return; }
      if (!deck.children.length) { finale(t); return; }
      mode = 'build'; stage.classList.add('building'); updateNote(); hintTop(BUILD_HINT()); nudge();
      // пропущенные дни: подсказка про козочек в книжке
      if (missing().length) { await wait(4500, t); if (mode === 'build') hintTop('Пропущенный день — нажми на козочку в свитке'); }
    } catch (e) { if (e !== 'stop') console.error(e); }
  }

  // ── Финал: полная фраза — па-де-де с поддержкой; неполная — Принц подаёт Мари руку. Потом «новогоднюю» и подарок
  async function finale(t) {
    if (!alive(t)) return;
    // «собрана» — только если все слова и правда лежат в книжке, а не просто есть в памяти
    const full = missing().length === 0 && BUILD.every(d => placed.has(d));
    try {
      hideHint(); mode = 'final'; stage.classList.remove('building');
      if (full) {
        // 09.12: вальс вместо трёх рывков — сходятся, круг по залу с оборотом Мари, долгая поддержка, поклон (~9 с)
        hintTop('Принц и Мари танцуют па-де-де');   // 11.12: не «Фраза собрана» — без слова 24-го она не собрана; «Почти готово» — под свитком, без повтора
        const dur = playTheme(.95);
        tween(3000, p => { live.lit = p; }, t).catch(() => {});
        const sparkAt = (x, y, n = 16) => burst(x, y, n, L.hm * .3);
        // 1. сходятся навстречу
        await tween(1700, p => { live.sep = 1 - .45 * p; }, t, x => x * x * (3 - 2 * x));
        // 2. встают в танцевальные позы — смена за искрами
        sparkAt(L.cx - L.gap * .55, L.cy - L.hm * .55); sparkAt(L.cx + L.gap * .55, L.cy - L.hm * .5);
        pose(act.pr, 'pr_dance'); pose(act.mari, 'mari_spin');
        // 3. круг вальса, на середине круга Мари делает оборот
        tween(4200, p => { live.sep = .55 - .1 * Math.sin(p * Math.PI); }, t, x => x).catch(() => {});
        await tween(4200, p => { live.orbit = p * Math.PI * 2; live.twirl = p < .4 || p > .7 ? (p < .4 ? 0 : 1) : (p - .4) / .3; }, t, x => x * x * (3 - 2 * x));
        live.orbit = 0; live.twirl = 0;
        // 4. сходятся вплотную — поддержка за искрами
        await tween(700, p => { live.sep = .55 - .3 * p; }, t);
        live.sparkle = 1; ring(L.cx, L.cy - L.hm * .7, L.hm * .9); burst(L.cx, L.cy - L.hm * .9, 30, L.hm * .6);
        Object.assign(act.pair, { key: 'pair_lift', prev: null });
        await tween(180, p => { act.pair.a = p; }, t, x => x);
        await tween(2800, p => { live.rise = p; }, t, x => x);
        live.rise = 0;
        if (dur * 1000 > 9600) await wait(dur * 1000 - 9600, t);
      } else {
        const list = missing();
        hintTop('Принц приглашает Мари на танец');
        harp([196, 246.94, 293.66, 392], 0, .022); harp([261.63, 329.63, 392, 523.25], 1.2, .02);
        await tween(1600, p => { live.sep = 1 - .75 * p; live.lit = p * .45; }, t);
        burst(L.cx, L.cy - L.hm * .5, 22, L.hm * .4);   // 09.12: смена на пару — быстро и за искрами, без двойной фигуры
        Object.assign(act.pair, { key: 'pair_bow', prev: null });
        await tween(180, p => { act.pair.a = p; }, t, x => x);
        live.sparkle = .5;
        await wait(600, t);
      }
      burst(L.cx, L.cy - L.hm * .5, 18, L.hm * .35); pose(act.pair, 'pair_bow');
      await wait(900, t);

      // «новогоднюю» влетает в книжку
      const slot = slotEls[23];
      const s0 = stage.getBoundingClientRect(), sr = slot.getBoundingClientRect();
      const fly = document.createElement('span'); fly.className = 'card-w fly gold'; fly.textContent = DAY.word; stage.appendChild(fly);
      const fx = L.cx - fly.offsetWidth / 2, fy = L.cy - L.hm * .6;
      await new Promise(res => fly.animate([
        { transform: `translate(${fx}px, ${fy}px) scale(.4)`, opacity: 0 },
        { transform: `translate(${fx}px, ${fy - 20}px) scale(1.1)`, opacity: 1, offset: .35 },
        { transform: `translate(${sr.left - s0.left + (sr.width - fly.offsetWidth) / 2}px, ${sr.top - s0.top + (sr.height - fly.offsetHeight) / 2}px) scale(.9)`, opacity: .2 }
      ], { duration: reduce ? 200 : 1300, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).onfinish = res);
      fly.remove();
      todayDone = true;
      const f = document.createElement('span'); f.className = 'slot filled ink gold'; f.dataset.d = 23; f.textContent = DAY.word;
      f.style.setProperty('--w', slot.style.getPropertyValue('--w')); slot.replaceWith(f); slotEls[23] = f;
      const c = inStage(f.getBoundingClientRect()); burst(c.x, c.y, 18, 40);
      [783.99, 987.77, 1174.66].forEach((fq, i) => bell(fq, i * .09, .04));
      saveWord(); renderPhrase();
      // итог — под книжкой
      hideHint(); takeBtn.hidden = true; deckNote.hidden = false; deckNote.classList.add('final');
      if (full) { deckText.innerHTML = '<b>Почти готово</b><br>Последнее слово откроется завтра, 24&nbsp;декабря'; bell(523.25, .1, .04); }
      else if (!missing().length) {
        // слова пришли из других вкладок, пока шёл финал: кладём их в карточки
        pendingRefresh = false; buildBook(); buildDeck();
        deckText.innerHTML = '<b>Новые слова уже в&nbsp;карточках</b><br>Положи их на&nbsp;места, и&nbsp;фраза соберётся';
      }
      else deckText.innerHTML = `<b>${missText(missing().length, missing())}</b><br>Пройди их и&nbsp;вернись сюда&nbsp;— слова встанут на&nbsp;места`;
      const keepBuild = () => { mode = deck.children.length ? 'build' : 'done'; stage.classList.toggle('building', mode === 'build'); };
      if (!full) keepBuild();
      await wait(1600, t);

      if (giftShown) { keepBuild(); return; }
      // подарок у ног пары
      placeGift(); gift.classList.add('on');
      gift.animate([{ transform: 'scale(.2)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], { duration: reduce ? 150 : 600, easing: 'cubic-bezier(.2,1.2,.3,1)' });
      ring(giftAt.x, giftAt.y - gh * .5, gw * 1.5, 800); bell(1567.98, 0, .05);
      await wait(700, t);
      const gr = gift.getBoundingClientRect(), sr2 = stage.getBoundingClientRect();
      const hx = gr.left - sr2.left + gr.width / 2, hy = gr.top - sr2.top;
      if (full) { if (portrait()) hintTop('Коснись подарка у ног Принца и Мари'); else showHint('Коснись подарка', hx, hy - 4); }   // 11.12: на телефоне не на платье Мари
      Object.assign(giftHit.style, { left: gr.left - sr2.left - gr.width * .25 + 'px', top: hy - gr.height * .25 + 'px', width: gr.width * 1.5 + 'px', height: gr.height * 1.5 + 'px' });
      keepBuild();
      await new Promise(res => { tapResolve = res; giftHit.hidden = false; });
      hideHint(); giftHit.hidden = true;
      giftImg.src = 'assets/gift_ajar.webp'; tone(520, .2, .04, 'triangle');
      await wait(380, t);
      giftImg.src = 'assets/gift_open.webp'; gift.classList.add('opened');
      [783.99, 987.77, 1174.66, 1567.98].forEach((fq, i) => bell(fq, i * .12, .05));
      const g2 = gift.getBoundingClientRect();
      burst(g2.left - sr2.left + g2.width / 2, g2.top - sr2.top + g2.height * .3, 26, 90);
      await wait(650, t);
      giftShown = true; reward.hidden = false;
      openGift(gift.getBoundingClientRect());
    } catch (e) { if (e !== 'stop') console.error(e); }
  }

  // ── Данные окна ──
  // Окно Алины, 08.12. Подарок для всех — стикеры с козой адвента (Telegram), второй — мини-разбор страницы ВК первым десяти.
  // [ЖДЁМ от Алины] ссылку на пак стикеров: пока её нет, главным подарком стоит разбор, блок стикеров скрыт.
  // Превью (assets/st_01…08.webp) и архив PNG (assets/stickers.zip, 20 шт.) уже готовы — вписать только ссылку:
  // const STICKERS = { link: 'https://t.me/addstickers/…', zip: 'assets/stickers.zip', previews: [1, 2, 3, 4, 5, 6, 7, 8].map(i => `assets/st_0${i}.webp`) };
  const STICKERS = null;
  const REVIEW = { cta: { text: 'Написать Алине', href: 'https://vk.ru/club226666043' }, how: 'и пришли слово дня' };
  const DAY = {
    date: 23, word: 'новогоднюю',
    gift: STICKERS ? {
      title: 'Подарок дня: стикеры с козой из сказки', lead: '20 стикеров с героями «Щелкунчика» — для переписки в Telegram.', how: '',
      art: 'assets/gift_art.jpg', artAlt: 'Принц и Мари кланяются после па-де-де',
      cta: { text: 'Добавить стикеры', href: STICKERS.link },
      extra: { title: 'А если у тебя своё дело', text: 'Разберу твою страницу ВК — первым десяти, кто напишет.', ...REVIEW },
    } : {
      title: 'Подарок дня: разбор твоей страницы ВК', lead: 'Первым десяти, кто напишет.', how: REVIEW.how,
      art: 'assets/gift_art.jpg', artAlt: 'Принц и Мари кланяются после па-де-де',
      cta: REVIEW.cta,
    },
    from: { name: 'Алины Кругликовой', initials: 'АК', role: 'Делаю сайты и оформление ВК', link: 'https://vk.ru/club226666043', linkText: 'Посмотреть мои работы' },
  };

  // ── Попап подарка ──
  const modal = $('giftModal'), card = modal.querySelector('.modal-card');
  let lastFocus = null;
  function fillGift() {
    const g = DAY.gift, f = DAY.from;
    $('giftTitle').textContent = g.title; $('giftLead').textContent = g.lead;
    $('giftArt').src = g.art; $('giftArt').alt = g.artAlt;
    $('fromName').textContent = f.name; $('giftBy').textContent = f.name; $('giftBy').href = f.link; { const av = $('fromAva'); av.textContent = ''; av.style.backgroundImage = 'url(../assets/' + (f.initials === 'АК' ? 'alina' : 'head_23') + '.webp)'; } $('fromRole').textContent = f.role;
    $('fromLink').href = f.link; $('fromLinkText').textContent = f.linkText;
    $('fromLink').hidden = f.link === g.cta.href || (g.extra && f.link === g.extra.cta.href);
    $('giftHow').textContent = g.how || ''; $('giftHow').hidden = !g.how;
    const c = $('giftCta'); c.textContent = g.cta.text; c.href = g.cta.href; c.target = '_blank'; c.rel = 'noopener';
    const grid = $('stickerGrid');
    if (STICKERS && STICKERS.previews) { grid.innerHTML = STICKERS.previews.map(s => `<img src="${s}" alt="" loading="lazy">`).join(''); grid.hidden = false; } else grid.hidden = true;
    $('stZip').hidden = !(STICKERS && STICKERS.zip); if (STICKERS && STICKERS.zip) $('stZip').href = STICKERS.zip;
    const ex = g.extra;
    $('extraBox').hidden = !ex;
    if (ex) { $('exTitle').textContent = ex.title; $('exText').textContent = ex.text; $('exCta').textContent = ex.cta.text; $('exCta').href = ex.cta.href; $('exHow').textContent = ex.how; }
  }
  function openGift(from) {
    fillGift(); renderPhrase(); lastFocus = document.activeElement;
    modal.hidden = false; bell(1046.5, 0, .04);
    if (from && !reduce) {
      const cr = card.getBoundingClientRect();
      const dx = from.left + from.width / 2 - (cr.left + cr.width / 2), dy = from.top + from.height * .3 - (cr.top + cr.height / 2);
      card.style.transition = 'none';
      card.style.transform = `translate(${dx}px, ${dy}px) scale(.06) rotate(-6deg)`;
      card.style.opacity = '0';
      card.getBoundingClientRect();
      card.style.transition = 'transform .85s cubic-bezier(.2, 1.2, .3, 1), opacity .3s ease-out';
    }
    requestAnimationFrame(() => requestAnimationFrame(() => {
      modal.classList.add('in'); card.style.transform = ''; card.style.opacity = '';
      $('giftCta').focus({ preventScroll: true });
      setTimeout(() => { card.style.transition = ''; }, 900);
    }));
  }
  function closeGift() {
    modal.classList.remove('in');
    setTimeout(() => { modal.hidden = true; reward.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); }, 450);
    if (lastFocus) lastFocus.focus?.({ preventScroll: true });
  }
  modal.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', closeGift));
  addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) closeGift(); });
  $('reopenGift').addEventListener('click', () => openGift());

  // ── Фраза под сценой ──
  function saveWord() { const w = loadWords(); w[DAY.date] = DAY.word; try { localStorage.setItem(KEY, JSON.stringify(w)); } catch {} words = w; }
  function phraseItems(el) {
    const w = loadWords(); el.innerHTML = ''; let n = 0;
    PHRASE.forEach((p, i) => {
      const sp = document.createElement('span');
      if (!p.d) { sp.textContent = p.w; sp.className = 'pw free'; }
      else if (w[p.d]) { sp.textContent = w[p.d]; sp.className = 'pw on'; n++; }
      else { sp.className = 'pw blank'; sp.title = p.d <= 23 ? `Слово из окна ${p.d}` : `Слово откроется ${p.d} декабря`; }
      el.appendChild(sp);
      if (i < PHRASE.length - 1) el.appendChild(document.createTextNode(' '));
    });
    el.setAttribute('aria-label', `Секретная фраза: открыто ${n} слов из ${TOTAL}`);
    return n;
  }
  function renderPhrase() {
    const n = phraseItems($('phrase'));
    phraseItems($('phraseModal'));
    $('dwWord').textContent = DAY.word;
    $('dwCount').textContent = `Собрано ${n} из ${TOTAL}. Последнее слово — завтра`;
    $('phraseCount').textContent = `· ${n} из ${TOTAL}`;
  }
  $('copyWords').addEventListener('click', async () => {
    const w = loadWords(), text = PHRASE.map(p => !p.d ? p.w : (w[p.d] || '…')).join(' ');
    try { await navigator.clipboard.writeText(text); $('copyWords').textContent = 'Скопировано'; }
    catch { $('copyWords').textContent = text; }
    setTimeout(() => { $('copyWords').textContent = 'Скопировать мои слова'; }, 2000);
  });
  replayBtn.addEventListener('click', () => { stage.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); try { sessionStorage.removeItem(PLACED_KEY); } catch {} giftShown = false; play(); });
  addEventListener('resize', measure);
  if (qs.has('debug')) window.__adv = { st: () => ({ mode, cards: deck.children.length, placed: [...placed], miss: missing(), W, H }),
    solve: () => { [...deck.children].forEach(b => tryPlace(b, slotEls[b.dataset.d])); }, one: () => { const b = deck.firstElementChild; if (b) tryPlace(b, slotEls[b.dataset.d]); } };

  document.querySelectorAll('img').forEach(i => i.setAttribute('data-pin-nopin', 'true'));
  const ready = async () => { try { await document.fonts.load('700 22px Caveat', 'Чудо'); } catch {} measure(); reset(); renderPhrase(); requestAnimationFrame(frame); play(); };
  if (document.readyState === 'complete') ready(); else addEventListener('load', ready);
})();
