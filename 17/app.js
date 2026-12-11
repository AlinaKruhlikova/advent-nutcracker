// Адвент «Щелкунчик» — окно 17 декабря «Битва с Мышиным королём».
// Логика: Мышиный король входит и встаёт со шпагой перед подарком → входит Щелкунчик, тоже со шпагой →
// человек три раза взмахивает пальцем к королю: Щелкунчик делает выпад, шпаги звенят →
// на третий раз шпага короля вылетает → король кланяется головой, отдаёт подарок и уходит →
// Щелкунчик кланяется и открывает подарок → попап.
(() => {
  'use strict';

  // ── Окно загорается в свой день в 9:00 по Москве. Раньше — силуэт героя и таймер.
  //    Посмотреть заранее (участницам, Алине): добавить к адресу ?preview. Проверка дат: ?today=2026-12-17T10:00
  const DAY_OPEN = new Date('2026-12-17T09:00:00+03:00');
  const qs = new URLSearchParams(location.search);
  const nowT = qs.get('today') ? new Date(qs.get('today') + '+03:00') : new Date();
  if (nowT < DAY_OPEN && !qs.has('preview')) {
    const wrap = document.querySelector('.stage-wrap');
    document.getElementById('reward')?.remove();
    const left = () => { const s = Math.max(0, (DAY_OPEN - (qs.get('today') ? nowT : new Date())) / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return d ? `${d} д ${h} ч` : `${h} ч ${m} мин`; };
    wrap.innerHTML = `<div class="locked-card">
      <img class="lc-goat" src="../assets/goat_17.webp" alt="">
      <p class="lc-riddle">Его войско шуршит под полом</p>
      <h2>Окно загорится 17&nbsp;декабря в&nbsp;9:00</h2>
      <p class="lc-timer">Осталось <b id="lcLeft">${left()}</b></p>
      <a class="btn" href="../">Ко всем окнам</a>
    </div>`;
    setInterval(() => { const el = document.getElementById('lcLeft'); if (el) el.textContent = left(); }, 30000);
    return;
  }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const $ = id => document.getElementById(id);
  const stage = $('stage'), world = $('world'), room = $('room'), flash = $('flash');
  const gift = $('gift'), giftImg = $('giftImg'), giftHit = $('giftHit');
  const hint = $('hint'), showMe = $('showMe');
  const reward = $('reward'), replayBtn = $('replay'), soundBtn = $('sound');
  ['ajar', 'open'].forEach(k => { const i = new Image(); i.src = `assets/gift_${k}.webp`; });

  // ── Шпага (SVG): рукоять слева, клинок вправо. Точка вращения — середина рукояти (8 %) ──
  const swordSVG = (id, gem) => `<svg viewBox="0 0 200 24" aria-hidden="true">
    <defs><linearGradient id="bl${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="#C9CED6"/><stop offset="1" stop-color="#7D8590"/></linearGradient>
    <linearGradient id="gd${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6DC93"/><stop offset=".5" stop-color="#C99A3E"/><stop offset="1" stop-color="#8E6526"/></linearGradient></defs>
    <path d="M30 10.4 L194 11.4 L200 12 L194 12.6 L30 13.6 Z" fill="url(#bl${id})" stroke="#5E6670" stroke-width=".6"/>
    <path d="M34 12 L170 12" stroke="#FFFFFF" stroke-width=".7" opacity=".8"/>
    <rect x="6" y="9.6" width="20" height="4.8" rx="2" fill="#3A2412"/>
    <path d="M9 9.8 L11 14.2 M13 9.8 L15 14.2 M17 9.8 L19 14.2 M21 9.8 L23 14.2" stroke="#C99A3E" stroke-width=".8"/>
    <ellipse cx="28.5" cy="12" rx="3.2" ry="9.5" fill="url(#gd${id})" stroke="#6E4A18" stroke-width=".6"/>
    <circle cx="4" cy="12" r="3.4" fill="url(#gd${id})" stroke="#6E4A18" stroke-width=".6"/>
    <circle cx="28.5" cy="12" r="1.8" fill="${gem}"/>
  </svg>`;

  // ── Герой-перекладка: части + готовые позы. Поза «стоит» обёрнута вместе со шпагой ──
  function buildGoat(cls, pre, poses, gem) {
    const el = document.createElement('div'); el.className = `goat ${cls}`; el.setAttribute('aria-hidden', 'true');
    const parts = ['tail', 'legB', 'legD', 'legA', 'legC', 'body', 'head'].map(p => `<div class="part p-${p}"><img src="assets/${pre}_${p}.webp" alt="" draggable="false"></div>`).join('');
    const ps = poses.map(p => p === 'up'
      ? `<div class="pose pose-up pose-wrap"><img src="assets/${pre}_up.webp" alt="" draggable="false"><div class="sword">${swordSVG(cls, gem)}</div></div>`
      : `<img class="pose pose-${p}" src="assets/${pre}_${p}.webp" alt="" draggable="false">`).join('');
    el.innerHTML = `<div class="flip"><div class="aura"></div>
      <div class="shadow"><i class="hf a"></i><i class="hf b"></i><i class="hf c"></i><i class="hf d"></i></div>
      <div class="ushadow"><i></i><i></i></div><div class="rig">${parts}</div>${ps}</div>`;
    world.appendChild(el);
    const q = c => el.querySelector(c);
    const P = {}; poses.forEach(p => { P[p] = q('.pose-' + p); });
    return { el, flip: q('.flip'), rig: q('.rig'), aura: q('.aura'), head: q('.p-head'), tail: q('.p-tail'), shadow: q('.shadow'), ushadow: q('.ushadow'), sword: q('.sword'),
      legs: { A: q('.p-legA'), B: q('.p-legB'), C: q('.p-legC'), D: q('.p-legD') }, P, ratio: 1, w: 0, s: {} };
  }
  const king = buildGoat('king', 'mk', ['up', 'reach'], '#B5333A');
  const nc = buildGoat('nc', 'nc', ['up', 'bow', 'reach'], '#2E4A7A');
  king.ratio = 670 / 720; nc.ratio = 663 / 720;
  const actors = [king, nc];
  const fresh = (x, face) => ({ x, y: 0, sc: 1, tilt: 0, head: 0, wag: 0, face, gait: 0, phase: 0, up: 0, bow: 0, reach: 0, alpha: 0, aura: 0, wob: 0, sw: -30, swOn: 0 });

  // ── Комната «cover» (1150 × 766, окно посередине) ──
  const IMG_W = 1150, IMG_H = 766;
  let W = 0, H = 0, goatH = 0, floorY = 0, giftW = 0, giftH = 0, sc = 1, roomL = 0;
  const portrait = () => H > W;
  function measure() {
    const r = stage.getBoundingClientRect();
    W = r.width; H = r.height;
    sc = Math.max(W / IMG_W, H / IMG_H);
    roomL = (W - IMG_W * sc) * 0.5;
    Object.assign(room.style, { left: roomL + 'px', top: '0px', width: IMG_W * sc + 'px', height: IMG_H * sc + 'px' });
    const Hs = Math.min(H, W * 4 / 3);
    goatH = Hs * (portrait() ? 0.33 : 0.44);
    actors.forEach(a => { a.w = goatH * a.ratio; a.el.style.height = goatH + 'px'; a.el.style.width = a.w + 'px'; });
    floorY = H * 0.085;
    giftH = Hs * (portrait() ? 0.11 : 0.14); giftW = giftH * (332 / 311);
    gift.style.width = giftW + 'px'; gift.style.height = giftH + 'px';
    if (giftHome) giftX = X.gift() * W;
    placeGift(); placeMice(); if (statue.style.opacity > 0) placeStatue();
  }
  const X = {
    nc: () => portrait() ? 0.31 : 0.37,      // Щелкунчик слева
    king: () => portrait() ? 0.69 : 0.63,    // король справа, перед подарком
    gift: () => portrait() ? 0.5 : 0.77,   // 11.12: на телефоне — посреди зала между дуэлянтами, а не под копытами короля   // на телефоне 0.85, а не 0.9 — иначе подарок наполовину за занавеской (09.12)
    // подарок за спиной короля (правее на компьютере — нарисованные ящики)
  };

  // ── Кадр: все герои рисуются из своих чисел ──
  const t0 = performance.now();
  function draw(a, t) {
    const s = a.s, g = s.gait, ph = s.phase;
    const still = a.stone ? 0 : 1;   // 09.12: заколдованный Щелкунчик — деревянная статуя, не дышит
    const breath = reduce ? 0 : Math.sin(t * 1.8 + (a === king ? 1 : 0)) * 0.012 * (1 - g) * still;
    const legA = 15 * g * Math.abs(Math.sin(ph)) * Math.PI / 180;
    const bob = -goatH * 0.33 * (1 - Math.cos(legA));   // нога на взмахе — фигура опускается, опорные копыта на полу
    const idleHead = reduce ? 0 : ((Math.sin(t * 0.7) * 2 + Math.sin(t * 1.9) * 0.6) * (1 - g) + Math.sin(ph * 2) * 2.2 * g) * still;
    const wag = reduce ? 0 : (Math.sin(t * 9) * (3 + s.wag * 12) + Math.sin(t * 1.3) * 3) * still;
    a.el.style.opacity = s.alpha;
    a.el.style.transform = `translate(${s.x * W - a.w / 2}px, ${-(floorY + s.y + bob) + goatH * 0.02}px) scale(${s.sc})`;
    a.flip.style.transform = `scaleX(${s.face})`;
    const upr = Math.max(s.up, s.reach), pose = Math.max(upr, s.bow);
    a.rig.style.opacity = 1 - pose;
    a.rig.style.transform = `rotate(${s.tilt + Math.sin(ph) * 1.2 * g}deg) scale(1, ${1 + breath})`;
    for (const k in a.P) a.P[k].style.opacity = s[k];
    a.P.up.style.transform = `rotate(${s.wob}deg) scale(1, ${1 + breath})`;
    if (a.P.bow) a.P.bow.style.transform = `scale(${0.98 + 0.02 * s.bow}, ${1 + breath})`;
    a.P.reach.style.transform = `scale(${0.98 + 0.02 * s.reach}, ${1 + breath})`;
    a.sword.style.opacity = s.swOn;
    a.sword.style.transform = `rotate(${s.sw}deg)`;
    a.head.style.transform = `rotate(${s.head + idleHead}deg)`;
    a.tail.style.transform = `rotate(${wag}deg)`;
    const amp = 15 * g, sw = Math.sin(ph);
    a.legs.A.style.transform = `rotate(${sw * amp}deg)`;
    a.legs.D.style.transform = `rotate(${sw * amp * 0.9}deg)`;
    a.legs.B.style.transform = `rotate(${-sw * amp}deg)`;
    a.legs.C.style.transform = `rotate(${-sw * amp * 0.9}deg)`;
    a.shadow.style.opacity = (1 - upr) * (1 - s.bow * 0.3);
    a.ushadow.style.opacity = upr;
    a.aura.style.opacity = s.aura * (0.85 + 0.15 * Math.sin(t * 5));
  }
  function frame(now) { const t = (now - t0) / 1000; actors.forEach(a => draw(a, t)); requestAnimationFrame(frame); }

  // ── Время ──
  let run = 0;
  const alive = t => t === run;
  const wait = (ms, t) => new Promise((res, rej) => setTimeout(() => alive(t) ? res() : rej('stop'), reduce ? Math.min(ms, 300) : ms));
  const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const easeOut = x => 1 - Math.pow(1 - x, 3);
  const easeIn = x => x * x * x;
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
  function to(a, props, dur, t, e = ease) {
    const s = a.s, from = {}; for (const k in props) from[k] = s[k];
    return tween(dur, p => { for (const k in props) s[k] = from[k] + (props[k] - from[k]) * p; }, t, e);
  }
  const smoothWalk = p => { const a = .18; if (p < a) return (p * p) / (2 * a * (1 - a)); if (p > 1 - a) return 1 - ((1 - p) * (1 - p)) / (2 * a * (1 - a)); return (p - a / 2) / (1 - a); };
  async function walkTo(a, x1, dur, t) {
    const s = a.s, x0 = s.x, dir = Math.sign(x1 - x0) || 1;
    if (s.face !== dir) await to(a, { face: dir }, 520, t);
    const stride = a.w * 0.33 / W;
    await to(a, { gait: 1 }, 240, t, easeOut);
    let last = s.x;
    await tween(dur, p => {
      const pos = x0 + (x1 - x0) * smoothWalk(p);
      s.phase += Math.abs(pos - last) / stride * Math.PI; last = pos; s.x = pos;
    }, t, x => x);
    await to(a, { phase: Math.round(s.phase / Math.PI) * Math.PI, gait: 0 }, 380, t, easeOut);
  }
  // Смена стойки (четыре копыта ↔ задние) — быстрая и за искрами, иначе просвечивают обе фигуры
  async function stand(a, on, t) {
    burst(a.s.x * W, H - floorY - goatH * 0.5, 22); tone(on ? 1174.66 : 987.77, .35, .03);
    await to(a, { up: on ? 1 : 0, wob: 0 }, 130, t, x => x);
  }
  // Точки шпаги на экране: рукоять (в копыте) и острие
  function swordPts(a) {
    const s = a.s, d = s.face;
    const gx = s.x * W + d * (a === king ? 0.026 : 0.015) * a.w, gy = H - floorY - goatH * 0.735;
    const L = a.w * (a === king ? 0.986 : 0.997) * 0.74 * 0.92, ang = s.sw * Math.PI / 180;
    return { gx, gy, tx: gx + d * Math.cos(ang) * L, ty: gy + Math.sin(ang) * L };
  }
  const headPt = a => ({ x: a.s.x * W - a.s.face * a.w * 0.19, y: H - floorY - goatH * 1.12 });
  // Выпад Мышиного короля (09.12): замах → шаг вперёд и укол → Щелкунчик парирует и отступает на полшага, оба в стойку.
  // Мыши в укрытиях подаются вперёд и пищат — болеют за своего короля.
  async function kingLunge(t) {
    const step = portrait() ? 0.035 : 0.03, kx = king.s.x, nx = nc.s.x;
    swish(); miceCheer(); squeak(); squeak(.12);
    await Promise.all([to(king, { sw: -58, wob: -4 }, 180, t, easeOut), to(nc, { sw: -42 }, 180, t, easeOut)]);
    await Promise.all([
      to(king, { x: kx - step, sw: -6, wob: 7 }, 180, t, easeIn),
      to(nc, { sw: -20, wob: -3 }, 180, t, easeIn),
    ]);
    const a = swordPts(nc), b = swordPts(king);
    clang(.9); clashAt((a.tx + b.tx) / 2, (a.ty + b.ty) / 2, .9);
    await Promise.all([
      to(nc, { x: nx - step * 0.4, wob: -5, sw: -38 }, 260, t, easeOut),
      to(king, { x: kx, wob: 0, sw: -30 }, 340, t),
    ]);
    await to(nc, { x: nx, wob: 0, sw: -30 }, 300, t);
  }

  // ── Коробка ──
  let giftX = 0, giftLift = 0, giftScale = 1, giftHome = true;
  function placeGift() {
    gift.style.transformOrigin = '50% 100%';
    gift.style.transform = `translate(${giftX - giftW / 2}px, ${-floorY - giftLift}px) scale(${giftScale})`;
  }

  // ── Мышиное войско (09.12): мыши выглядывают из-за ящиков у пушек и из щелей под шкафом, глаза горят.
  //    Каждая сидит в «укрытии» (overflow: hidden) — нижний край укрытия совпадает с краем предмета на картинке.
  //    x — середина, y — край укрытия, w — ширина в пикселях картинки комнаты 1150 × 766; eyes — доли картинки мыши.
  //    09.12 (вечер): мыши заменены на нарисованных (Алина, ChatGPT): серая мышь в бумажной треуголке и красной ленте.
  //    У каждой три позы: стоит → пугается (звон шпаг) → радуется (король нападает). Одна выглядывает из-за крепости.
  //    x — середина, y — линия, на которой стоят лапы, h — рост стоящей мыши, всё в пикселях картинки комнаты 1150 × 766.
  //    look: куда смотрит (1 — вправо). Позы нарисованы: stand и cheer — вправо, scared и peek — влево.
  //    ft — где на картинке позы лапы (доля высоты; ниже — только хвост): лапы ставим ровно на линию y.
  const MS = { stand: { r: 264 / 420, k: 1, f: 1, ft: .94 }, scared: { r: 649 / 420, k: .52, f: -1, ft: .92 }, cheer: { r: 333 / 420, k: 1.06, f: 1, ft: .97 }, peek: { r: 196 / 420, k: 1, f: -1, ft: .985 } };
  const MICE = [
    { x: 105, y: 374, h: 92, look: 1 },               // на верхе барабана слева
    { x: 236, y: 421, h: 92, look: 1 },               // на стволе левой пушки
    { x: 903, y: 414, h: 96, look: -1, peek: 1 },     // выглядывает из-за стены крепости (правый край картинки = край стены)
    { x: 1008, y: 500, h: 98, look: -1 },             // на красном ящике у правой пушки
    { x: 342, y: 290, h: 84, look: 1, only: 'p' },    // телефон: на книгах (края комнаты с войском не видны)
    { x: 545, y: 366, h: 84, look: 1, only: 'p' },    // телефон: на подоконнике между глобусом и свечами
  ];
  const mice = MICE.map((m, i) => {
    const el = document.createElement('div');
    el.className = 'mouse' + (m.peek ? ' peek' : ''); el.setAttribute('aria-hidden', 'true');
    const poses = m.peek ? ['peek'] : ['stand', 'scared', 'cheer'];
    el.innerHTML = `<div class="mi">${poses.map(p => `<img class="mp mp-${p}" src="assets/ms_${p}.webp" alt="" draggable="false" style="--fx:${m.look * MS[p].f}">`).join('')}</div>`;
    world.insertBefore(el, gift);
    return { el, m, imgs: [...el.querySelectorAll('.mp')] };
  });
  function placeMice() {
    mice.forEach(({ el, m, imgs }) => {
      const h = m.h * sc, base = m.peek ? MS.peek : MS.stand, w = h * base.r, x = roomL + m.x * sc;
      // у выглядывающей мыши правый край — по краю стены
      const left = m.peek ? x - w : x - w / 2;
      Object.assign(el.style, { left: left + 'px', top: m.y * sc - h + 'px', width: w + 'px', height: h + 'px' });
      imgs.forEach(img => { const p = MS[img.classList[1].slice(3)], hp = h * p.k; img.style.height = hp + 'px'; img.style.width = hp * p.r + 'px'; img.style.bottom = -hp * (1 - p.ft) + 'px'; });
      el.style.display = x < W * 0.08 || x > W * 0.92 || (m.only === 'p' && !portrait()) ? 'none' : '';
    });
  }
  const miceSet = (cls, on, stagger = 0) => mice.forEach(({ el }, i) => setTimeout(() => el.classList.toggle(cls, on), reduce ? 0 : i * stagger));
  function miceFlinch() { miceSet('duck', true); setTimeout(() => miceSet('duck', false, 90), reduce ? 0 : 380); }
  function miceCheer() { miceSet('cheer', true); setTimeout(() => miceSet('cheer', false), reduce ? 0 : 650); }
  // ── Заколдованный Щелкунчик: деревянная фигурка на подставке, держит орех у рта ──
  const statue = document.createElement('img');
  statue.className = 'statue'; statue.src = 'assets/nc_statue.webp'; statue.alt = ''; statue.draggable = false; statue.setAttribute('aria-hidden', 'true');
  world.insertBefore(statue, gift);
  function placeStatue() {
    const h = goatH * 1.12, w = h * 342 / 900;
    Object.assign(statue.style, { height: h + 'px', width: w + 'px', transform: `translate(${nc.s.x * W - w / 2}px, ${-floorY + goatH * 0.02}px)` });
  }
  const creakWood = () => { noise(.5, .05, 380, 160, 0, 4); noise(.35, .04, 520, 240, .45, 5); tone(140, .5, .03, 'triangle', .1, 110); };
  const squeak = (when = 0) => { tone(2900 + Math.random() * 600, .07, .012, 'sine', when, 3600); };

  // ── Подсказка ──
  function showHint(text, xPx, yPx) {
    hint.textContent = text;
    const half = hint.offsetWidth / 2 + 12;
    hint.style.left = Math.max(half, Math.min(W - half, xPx)) + 'px';
    hint.style.top = Math.max(48, yPx) + 'px';
    hint.classList.remove('off');
  }
  const hideHint = () => hint.classList.add('off');

  // ── Звук (синтез в браузере, без чужих записей) ──
  let ac = null, muted = false, noiseBuf = null;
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
  function tone(freq, dur, vol, type = 'sine', when = 0, f1 = 0) {
    if (muted) return; const a = audio(); const t = a.currentTime + when;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol, f0, f1 = f0, when = 0, q = 1.2, type = 'bandpass') {
    if (muted) return; const a = audio(); const t = a.currentTime + when;
    if (!noiseBuf) { noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    src.buffer = noiseBuf; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.02, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(a.destination); src.start(t); src.stop(t + dur + 0.05);
  }
  const bell = (f, when = 0, vol = 0.06) => { tone(f, 1.6, vol, 'sine', when); tone(f * 2.01, 0.7, vol * .3, 'sine', when); tone(f * 3, .35, vol * .12, 'triangle', when); };
  const drum = (when = 0, vol = 1) => { noise(.12, .16 * vol, 900, 500, when, .8); tone(120, .16, .09 * vol, 'sine', when, 70); };
  const roll = (n = 12, when = 0) => { for (let i = 0; i < n; i++) drum(when + i * .075, .35 + .65 * i / n); drum(when + n * .075 + .05, 1.3); };
  const shing = () => noise(.4, .05, 2500, 7000, 0, 5);                       // шпага из ножен
  const swish = () => noise(.2, .06, 600, 2400, 0, 1.4);                     // взмах
  const clang = (big = 1) => { [2093, 3136, 4186, 1568].forEach((f, i) => tone(f * (0.98 + Math.random() * .04), .5 + i * .1, .045 * big / (i + 1), i % 2 ? 'sine' : 'triangle')); noise(.05, .12 * big, 6000, 3000, 0, .8, 'highpass'); };
  const thud = () => { tone(180, .15, .06, 'triangle', 0, 90); noise(.06, .06, 1500, 600); };
  function shimmer() { [1318.5, 1568, 1760, 2093, 2349.3].forEach((f, i) => tone(f, .9, .02, 'sine', i * .07)); }
  soundBtn.addEventListener('click', () => {
    muted = !muted; soundBtn.setAttribute('aria-pressed', String(!muted));
    soundBtn.textContent = muted ? 'Звук выкл.' : 'Звук вкл.';
  });

  // ── Искры ──
  function burst(x, y, n = 18, spread = 80, kind = '') {
    for (let i = 0; i < n; i++) {
      const sp = document.createElement('span'); sp.className = 'spark' + (kind ? ' ' + kind : ''); world.appendChild(sp);
      const a = Math.random() * Math.PI * 2, d = 30 + Math.random() * spread;
      sp.animate([
        { transform: `translate(${x}px, ${y}px) scale(.4)`, opacity: 1 },
        { transform: `translate(${x + Math.cos(a) * d}px, ${y + Math.sin(a) * d * 0.8}px) scale(.8)`, opacity: 0 }
      ], { duration: reduce ? 200 : 900 + Math.random() * 500, delay: i * 12, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' }).onfinish = () => sp.remove();
    }
  }
  function sparks(x0, y0, x1, y1, n = 14) {
    for (let i = 0; i < n; i++) {
      const sp = document.createElement('span'); sp.className = 'spark'; world.appendChild(sp);
      const dx = (Math.random() - .5) * 36, dy = (Math.random() - .5) * 36, mx = (x0 + x1) / 2 + dx, my = Math.min(y0, y1) - 30 + dy;
      sp.animate([
        { transform: `translate(${x0}px, ${y0}px) scale(.5)`, opacity: 0 },
        { transform: `translate(${mx}px, ${my}px) scale(1)`, opacity: 1, offset: .5 },
        { transform: `translate(${x1 + dx / 2}px, ${y1 + dy / 2}px) scale(.6)`, opacity: 0 }
      ], { duration: reduce ? 200 : 1100 + Math.random() * 400, delay: i * 45, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'both' }).onfinish = () => sp.remove();
    }
  }
  function clashAt(x, y, big = 1) {
    const c = document.createElement('span'); c.className = 'clash'; world.appendChild(c);
    c.animate([{ transform: `translate(${x}px, ${y}px) scale(.3)`, opacity: 1 }, { transform: `translate(${x}px, ${y}px) scale(${1.4 * big})`, opacity: 0 }], { duration: reduce ? 150 : 420, easing: 'ease-out', fill: 'both' }).onfinish = () => c.remove();
    burst(x, y, Math.round(12 * big), 50 * big);
  }
  function dizzy(getC, r, n = 5, dur = 2200) {
    for (let i = 0; i < n; i++) {
      const st = document.createElement('span'); st.className = 'star'; world.appendChild(st);
      const a0 = i / n * Math.PI * 2, kf = [], c = getC();
      for (let k = 0; k <= 16; k++) {
        const a = a0 + k / 16 * Math.PI * 3, z = Math.sin(a);
        kf.push({ transform: `translate(${c.x + Math.cos(a) * r}px, ${c.y + z * r * 0.28}px) scale(${0.65 + 0.35 * (z + 1) / 2})`, opacity: k === 0 || k === 16 ? 0 : 0.6 + 0.4 * (z + 1) / 2 });
      }
      st.animate(kf, { duration: reduce ? 200 : dur, easing: 'linear', fill: 'both' }).onfinish = () => st.remove();
    }
  }

  // ── Салют игрушечного войска: точки на картинке комнаты 1150 × 766 ──
  const ROOMPT = (x, y) => ({ x: roomL + x * sc, y: y * sc });
  const CONF = ['#E8B04A', '#F6DC93', '#B5333A', '#FFFFFF', '#2E4A7A'];
  function confetti(x, y, dirX, n = 26) {
    for (let i = 0; i < n; i++) {
      const c = document.createElement('span'); c.className = 'confetti'; c.style.background = CONF[i % CONF.length]; world.appendChild(c);
      const vx = dirX * (60 + Math.random() * 200) + (Math.random() - .5) * 60, up = H * (.18 + Math.random() * .25), fall = H * (.25 + Math.random() * .3);
      const r0 = Math.random() * 360, r1 = r0 + (Math.random() - .5) * 900;
      c.animate([
        { transform: `translate(${x}px, ${y}px) rotate(${r0}deg) scale(.6)`, opacity: 1 },
        { transform: `translate(${x + vx * .6}px, ${y - up}px) rotate(${(r0 + r1) / 2}deg) scale(1)`, opacity: 1, offset: .35 },
        { transform: `translate(${x + vx}px, ${y - up + fall}px) rotate(${r1}deg) scale(.9)`, opacity: 0 }
      ], { duration: reduce ? 200 : 1800 + Math.random() * 900, delay: i * 15, easing: 'cubic-bezier(.2,.6,.4,1)', fill: 'both' }).onfinish = () => c.remove();
    }
  }
  function boom(when = 0) { noise(.5, .12, 400, 80, when, .7, 'lowpass'); tone(70, .4, .08, 'sine', when, 40); }
  function rocket(x0, y0, x1, y1, delay) {
    setTimeout(() => {
      const r = document.createElement('span'); r.className = 'spark'; world.appendChild(r);
      noise(.6, .03, 1200, 5000, 0, 2);
      r.animate([{ transform: `translate(${x0}px, ${y0}px)` }, { transform: `translate(${x1}px, ${y1}px)` }], { duration: reduce ? 100 : 700, easing: 'cubic-bezier(.3,.6,.5,1)', fill: 'forwards' }).onfinish = () => {
        r.remove(); burst(x1, y1, 22, 90); confetti(x1, y1, 0, 10);
        [1567.98, 2093, 2637].forEach((f, i) => tone(f * (0.97 + Math.random() * .06), .6, .02, 'sine', i * .05));
      };
    }, reduce ? 0 : delay);
  }
  function salute() {
    roll(8, .1);
    const L = ROOMPT(298, 418), R = ROOMPT(880, 432);
    [[L, 1, 0], [R, -1, 280]].forEach(([p, d, dl]) => setTimeout(() => {
      boom(); burst(p.x, p.y, 8, 30, 'smoke'); confetti(p.x, p.y, d);
    }, reduce ? 0 : 250 + dl));
    const rk = ROOMPT(300, 345);
    rocket(rk.x, rk.y, W * .32, H * .16, 800); rocket(rk.x, rk.y, W * .62, H * .12, 1150);
  }
  // ── Удар: взмах пальцем / мышью к королю, нажатие, Enter или стрелка вправо ──
  let strikeResolve = null, idleTimer = null, drag = null, autoHelp = false;
  function nudge() { clearTimeout(idleTimer); idleTimer = setTimeout(() => { if (strikeResolve) showMe.hidden = false; }, 9000); }
  function strike() { if (!strikeResolve) return; const r = strikeResolve; strikeResolve = null; drag = null; clearTimeout(idleTimer); hideHint(); audio(); r(); }
  stage.addEventListener('pointerdown', e => {
    if (!strikeResolve || e.target.closest('.show-me, .sound, .btn')) return;
    audio(); drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
    try { stage.setPointerCapture(e.pointerId); } catch {}
  });
  stage.addEventListener('pointermove', e => { if (drag && e.pointerId === drag.id && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 36) strike(); });
  stage.addEventListener('pointerup', e => { if (drag && e.pointerId === drag.id) strike(); });
  stage.addEventListener('pointercancel', () => { drag = null; });
  addEventListener('keydown', e => { if (strikeResolve && ['Enter', ' ', 'ArrowRight'].includes(e.key) && !e.target.closest?.('button, a')) { e.preventDefault(); strike(); } });
  showMe.addEventListener('click', () => { showMe.hidden = true; autoHelp = true; strike(); });

  let giftResolve = null;
  giftHit.addEventListener('click', () => { if (giftResolve) { const r = giftResolve; giftResolve = null; r(); } });

  // ── Сброс ──
  let seenProgramme = false;
  const startPressed = new Promise(res => $('startBtn').addEventListener('click', res, { once: true }));
  function reset() {
    stage.classList.remove('open'); stage.classList.add('instant'); requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.remove('instant')));
    run++; clearTimeout(idleTimer);
    stage.classList.remove('shown'); stage.style.touchAction = '';
    king.s = fresh(1.3, -1); nc.s = fresh(-0.3, 1); statue.style.opacity = 0;
    gift.hidden = true; gift.classList.remove('opened', 'guarded'); giftImg.src = 'assets/gift_closed.webp'; giftScale = 1; giftLift = 0; giftHit.hidden = true;
    giftHome = true; giftX = X.gift() * W; placeGift();
    world.querySelectorAll('.spark, .star, .clash, .sword-fly, .confetti').forEach(n => n.remove());
    flash.style.opacity = 0; showMe.hidden = true; autoHelp = false;
    reward.hidden = true; hideHint();
    $('giftModal').classList.remove('in'); $('giftModal').hidden = true;
    strikeResolve = giftResolve = null; drag = null;
    mice.forEach(({ el }) => el.classList.remove('out', 'duck', 'cheer'));
  }

  // ── Спектакль ──
  async function play() {
    reset(); const t = run;
    try {
      // 0. Программка (только при первом показе)
      const prog = $('programme');
      if (!seenProgramme) {
        prog.hidden = false;
        await startPressed;
        if (!alive(t)) return;
        seenProgramme = true; audio();
        prog.classList.add('gone'); setTimeout(() => { prog.hidden = true; }, 500);
      } else prog.hidden = true;

      // 1. Комната с игрушечным войском, у окна поблёскивает подарок
      stage.classList.add('shown');
      const r = stage.getBoundingClientRect();
      if (r.bottom > innerHeight || r.top < 0) stage.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      // занавес раскрывается — каждое окно начинается как сцена
      await wait(400, t);
      stage.classList.add('open');
      [392, 523.25, 659.25, 783.99].forEach((f, i) => bell(f, i * .2, .035));
      await wait(1700, t);
      gift.hidden = false; gift.classList.add('guarded');
      // мыши по одной выглядывают из укрытий — войско короля ждёт битву
      miceSet('out', true, 260); [0, .26, .52, .78].forEach(w => squeak(w));
      await wait(1000, t);

      // 2. Барабанная дробь — Мышиный король входит справа, встаёт на задние копыта и выхватывает шпагу
      roll(10); king.s.alpha = 1;
      await walkTo(king, X.king(), 2400, t);
      await stand(king, true, t);
      shing(); king.s.sw = -80; await to(king, { swOn: 1, sw: -30 }, 380, t, easeOut);
      showHint('Мышиный король не отдаёт подарок', W / 2, H * 0.1);
      await wait(1900, t);

      // 3. Труба — Щелкунчик входит слева, встаёт, шпага наголо
      hideHint();
      [523.25, 659.25, 783.99].forEach((f, i) => tone(f, .35, .04, 'triangle', i * .12)); tone(1046.5, .7, .04, 'triangle', .36);
      nc.s.alpha = 1;
      await walkTo(nc, X.nc(), 2200, t);
      await stand(nc, true, t);
      shing(); nc.s.sw = -80; await to(nc, { swOn: 1, sw: -30 }, 380, t, easeOut);
      await wait(450, t);
      // король нападает первым
      await kingLunge(t);
      await wait(300, t);

      // 4. Три выпада: человек взмахивает к королю, шпаги звенят
      const HINTS = [coarse ? 'Взмахни пальцем к королю: выпад!' : 'Потяни мышью к королю: выпад!', 'Ещё выпад!', 'Последний — выбей шпагу!'];
      stage.style.touchAction = 'none';
      for (let i = 0; i < 3; i++) {
        if (!autoHelp) {
          showHint(HINTS[i], W / 2, H * 0.1); nudge();
          await new Promise(res => { strikeResolve = res; });
        } else await wait(350, t);
        const last = i === 2, step = (portrait() ? 0.035 : 0.03);
        // замах
        swish();
        await Promise.all([to(nc, { sw: -55, wob: -4 }, 160, t, easeOut), to(king, { sw: -45 }, 160, t, easeOut)]);
        // выпад: Щелкунчик шагает вперёд и бьёт, король парирует
        await Promise.all([
          to(nc, { x: nc.s.x + step, sw: last ? -10 : -6, wob: 7 }, 170, t, easeIn),
          to(king, { sw: last ? -12 : -20 }, 170, t, easeIn),
        ]);
        const a = swordPts(nc), b = swordPts(king);
        const cx = (a.tx + b.tx) / 2, cy = (a.ty + b.ty) / 2;   // там, где сходятся клинки
        clang(last ? 1.4 : 1); clashAt(cx, cy, last ? 1.5 : 1); miceFlinch();
        if (!last) {
          // король отступает на полшага, оба возвращаются в стойку
          await Promise.all([
            to(king, { x: king.s.x + step * 0.6, wob: -5, sw: -38 }, 260, t, easeOut),
            to(nc, { wob: 0, sw: -30 }, 320, t),
          ]);
          await to(king, { wob: 0, sw: -30 }, 260, t);
          await wait(250, t);
          // и сразу отвечает своим выпадом
          await kingLunge(t);
          await wait(200, t);
          continue;
        }
        // мыши видят, что король проиграл, и прячутся
        setTimeout(() => miceSet('out', false, 120), reduce ? 0 : 500);
        // 5. Шпага короля вылетает, крутится и падает на ковёр
        const p = swordPts(king);
        king.s.swOn = 0;
        const fly = document.createElement('div'); fly.className = 'sword-fly';
        fly.innerHTML = swordSVG('fly', '#B5333A');
        const len = king.w * 0.986 * 0.74; fly.style.width = len + 'px'; world.appendChild(fly);
        const fx = (x, y, r) => `translate(${x - len * 0.08}px, ${y - len * 0.06}px) rotate(${r}deg) scaleX(${king.s.face})`;
        // клинок смотрит в сторону Щелкунчика (зеркально), поэтому угол — с обратным знаком; ложится плашмя
        const landX = (nc.s.x + king.s.x) / 2 * W + len * 0.45, landY = H - floorY * 0.55, r0 = king.s.face * -12;
        fly.animate([
          { transform: fx(p.gx, p.gy, r0), offset: 0 },
          { transform: fx(p.gx + (landX - p.gx) * 0.5, p.gy - H * 0.32, r0 + 420), offset: .45 },
          { transform: fx(landX, landY, 1080 + 4), offset: 1 },
        ], { duration: reduce ? 200 : 1300, easing: 'cubic-bezier(.3,0,.7,1)', fill: 'forwards' });
        tween(900, q => { king.s.wob = -10 * Math.sin(q * Math.PI * 3) * (1 - q); }, t, x => x).catch(() => {});
        dizzy(() => headPt(king), king.w * 0.26, 5, 2000);
        await to(nc, { wob: 0, sw: -40 }, 400, t);
        await wait(900, t);
        thud(); burst(landX - len * 0.45, landY, 10, 40);
        salute();   // игрушечное войско празднует победу: пушки бьют конфетти, ракеты — салютом
        await wait(600, t);
      }
      stage.style.touchAction = ''; clearTimeout(idleTimer); showMe.hidden = true;

      // 6. Король сдаётся: опускается на четыре копыта и трясёт головой (09.12: без поклона — он не смирился)
      await stand(king, false, t);
      await tween(800, p => { king.s.head = Math.sin(p * Math.PI * 4) * 9 * (1 - p); }, t, x => x);
      await wait(250, t);

      // 7. Отдаёт подарок: протягивает копытце — подарок плывёт к Щелкунчику
      burst(king.s.x * W, H - floorY - goatH * 0.5, 20);
      await to(king, { reach: 1 }, 160, t, x => x);
      gift.classList.remove('guarded'); shimmer();
      // 11.12: на телефоне — вплотную к Щелкунчику, чтобы уходящий король не прошёл по подарку
      const g0 = giftX, g1 = portrait() ? (nc.s.x + 0.1) * W : nc.s.x * W + nc.s.face * nc.w * 0.62; giftHome = false;
      sparks(g0, H - floorY - giftH * 0.6, g1, H - floorY - giftH * 0.6, 14);
      await tween(1400, p => { giftX = g0 + (g1 - g0) * p; giftLift = Math.sin(p * Math.PI) * H * 0.16; placeGift(); }, t);
      thud();
      await wait(400, t);
      burst(king.s.x * W, H - floorY - goatH * 0.5, 18);
      await to(king, { reach: 0 }, 160, t, x => x);
      // Щелкунчик прячет шпагу
      shing(); await to(nc, { swOn: 0, sw: -80 }, 300, t);

      // 8. Король убегает — но у края оборачивается и напоследок колдует (09.12, история: Щелкунчика заколдовали после битвы)
      roll(6, .05);
      await walkTo(king, 0.8, 1100, t);   // у края, но не за занавеской — чтобы было видно, кто колдует
      await to(king, { face: -1 }, 320, t);
      showHint('Мышиный король напоследок колдует', W / 2, H * 0.1);
      burst(king.s.x * W, H - floorY - goatH * 0.5, 20);
      await to(king, { reach: 1 }, 160, t, x => x);
      tone(98, 2.4, .05, 'sawtooth', 0, 82); noise(1.6, .04, 300, 1200, 0, 1.5);
      const hx = king.s.x * W - king.w * 0.34, hy = H - floorY - goatH * 0.62;
      sparks(hx, hy, nc.s.x * W, H - floorY - goatH * 0.6, 22);
      await wait(900, t);
      // Щелкунчик превращается в деревянную фигурку с орехом (картинка Алины, 09.12): вспышка и древесные искры, смена за 0,18 с
      flash.style.opacity = .45; setTimeout(() => { flash.style.opacity = 0; }, 180);
      placeStatue(); creakWood();
      for (let k = 0; k < 4; k++) burst(nc.s.x * W, H - floorY - goatH * (0.2 + k * 0.25), 10, 40, 'wood');
      tween(180, p => { statue.style.opacity = p; nc.s.alpha = 1 - p; }, t, x => x).catch(() => {});
      await tween(1800, p => {
        if (Math.random() < .45) burst(nc.s.x * W + (Math.random() - .5) * nc.w * .5, H - floorY - goatH * p * 1.05, 2, 22, 'wood');
      }, t, x => x);
      burst(king.s.x * W, H - floorY - goatH * 0.5, 16);
      await to(king, { reach: 0 }, 160, t, x => x);
      hideHint();
      roll(5, .05);
      await walkTo(king, 1.35, 1100, t);
      king.s.alpha = 0;
      await wait(500, t);

      // 9. Коснуться подарка — он открывается сам: Щелкунчик теперь деревянная игрушка
      if (portrait()) showHint('Коснись подарка', W / 2, H * 0.1);   // 11.12: наверху, не на фигурке
      else showHint('Коснись подарка', giftX, H - floorY - giftH * 2.4);
      giftHit.style.left = (giftX - giftW * 0.7) + 'px'; giftHit.style.width = giftW * 1.4 + 'px';
      giftHit.style.top = (H - floorY - giftH * 1.2) + 'px'; giftHit.style.height = giftH * 1.4 + 'px';
      await new Promise(res => { giftResolve = res; giftHit.hidden = false; });
      hideHint(); giftHit.hidden = true;
      burst(giftX, H - floorY - giftH * 0.6, 14);
      tone(220, .25, .06, 'triangle');
      await wait(300, t);
      giftImg.src = 'assets/gift_ajar.webp'; tone(520, .2, .04, 'triangle');
      await wait(420, t);
      giftImg.src = 'assets/gift_open.webp'; gift.classList.add('opened');
      [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => bell(f, i * .14, .05));
      await wait(1100, t);
      // 11. Попап: подарок, слово дня, фраза
      saveWord(); renderPhrase();
      reward.hidden = false;
      openGift(document.getElementById('gift')?.getBoundingClientRect());
    } catch (e) { if (e !== 'stop') console.error(e); }
  }

  // ── Данные окна: для окна участницы меняются только они ──
  // Окно Маргариты, студия массажа лица MyFace (vk.ru/myface51). Подарок — из её сообщения 09.12: −500 ₽ на лёгкий, средний или глубокий массаж лица. Срок — до 31.01.2027 (Алина, 09.12).
  const DAY = {
    date: 17, word: 'каждый',
    gift: {
      title: 'Подарок дня: скидка 500 ₽ на массаж лица', lead: 'На лёгкий, средний или глубокий массаж. До 31 января 2027.', how: 'и пришли ей слово дня',
      art: 'assets/wallpaper_thumb.jpg', artAlt: 'Мышиный король в комнате с игрушечным войском',
      cta: { text: 'Написать Маргарите', href: 'https://vk.ru/myface51' },
    },
    from: { name: 'Маргариты', initials: 'М', role: 'Студия массажа лица MyFace, Мурманск', link: 'https://vk.ru/myface51', linkText: 'Сообщество студии ВК' },
  };

  // ── Попап подарка ──
  const modal = $('giftModal');
  let lastFocus = null;
  function fillGift() {
    const g = DAY.gift, f = DAY.from;
    $('giftTitle').textContent = g.title; $('giftLead').textContent = g.lead;
    $('giftArt').src = g.art; $('giftArt').alt = g.artAlt;
    $('fromName').textContent = f.name; $('giftBy').textContent = f.name; $('giftBy').href = f.link; { const av = $('fromAva'); av.textContent = ''; av.style.backgroundImage = 'url(../assets/' + (f.initials === 'АК' ? 'alina' : 'head_17') + '.webp)'; } $('fromRole').textContent = f.role;
    $('fromLink').href = f.link; $('fromLinkText').textContent = f.linkText;
    $('giftHow').textContent = g.how || '';
    const c = $('giftCta'); c.textContent = g.cta.text; c.href = g.cta.href;
    if (g.cta.download) { c.setAttribute('download', g.cta.download); c.removeAttribute('target'); }
    else { c.removeAttribute('download'); c.target = '_blank'; c.rel = 'noopener'; }
  }
  // from — прямоугольник подарка: окно с призом вырастает из него
  const card = modal.querySelector('.modal-card');
  function openGift(from) {
    fillGift(); renderPhrase(); lastFocus = document.activeElement;
    modal.hidden = false; bell(1046.5, 0, .04);
    if (from && from.width && !reduce) {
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

  // ── Слова: запоминаются в браузере человека (localStorage) ──
  const KEY = 'advent-nutcracker-2026-words';
  const loadWords = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  function saveWord() { const w = loadWords(); w[DAY.date] = DAY.word; try { localStorage.setItem(KEY, JSON.stringify(w)); } catch {} }
  const PHRASE = [
    { w: 'Чудо', d: 13 }, { w: 'приходит', d: 14 }, { w: 'к' }, { w: 'тем,', d: 15 }, { w: 'кто', d: 16 }, { w: 'каждый', d: 17 },
    { w: 'вечер', d: 18 }, { w: 'зажигает', d: 19 }, { w: 'свет', d: 20 }, { w: 'и' }, { w: 'ждёт', d: 21 }, { w: 'свою', d: 22 }, { w: 'новогоднюю', d: 23 }, { w: 'сказку', d: 24 },
  ];
  const TOTAL = PHRASE.filter(p => p.d).length;
  function phraseItems(el) {
    const w = loadWords(); el.innerHTML = ''; let n = 0;
    PHRASE.forEach((p, i) => {
      const sp = document.createElement('span');
      if (!p.d) { sp.textContent = p.w; sp.className = 'pw free'; }
      else if (w[p.d]) { sp.textContent = w[p.d]; sp.className = 'pw on'; n++; }
      else { sp.className = 'pw blank'; sp.title = `Слово откроется ${p.d} декабря`; }
      el.appendChild(sp);
      if (i < PHRASE.length - 1) el.appendChild(document.createTextNode(' '));
    });
    el.setAttribute('aria-label', `Секретная фраза: открыто ${n} слов из ${TOTAL}`);
    return n;
  }
  function renderPhrase() {
    const n = phraseItems($('phrase'));
    phraseItems($('phraseModal'));
    $('dwWord').textContent = DAY.word.replace(/,$/, '');
    $('dwCount').textContent = `Собрано ${n} из ${TOTAL}. Следующее слово — завтра`;
    $('phraseCount').textContent = `· ${n} из ${TOTAL}`;
  }
  $('copyWords').addEventListener('click', async () => {
    const w = loadWords(), text = PHRASE.map(p => !p.d ? p.w : (w[p.d] || '…')).join(' ');
    try { await navigator.clipboard.writeText(text); $('copyWords').textContent = 'Скопировано'; }
    catch { $('copyWords').textContent = text; }
    setTimeout(() => { $('copyWords').textContent = 'Скопировать мои слова'; }, 2000);
  });
  replayBtn.addEventListener('click', () => { stage.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); play(); });
  addEventListener('resize', measure);

  document.querySelectorAll('img').forEach(i => i.setAttribute('data-pin-nopin', 'true'));
  king.s = fresh(1.3, -1); nc.s = fresh(-0.3, 1);
  requestAnimationFrame(frame);
  const ready = () => { measure(); renderPhrase(); play(); };
  if (document.readyState === 'complete') ready(); else addEventListener('load', ready);
})();
