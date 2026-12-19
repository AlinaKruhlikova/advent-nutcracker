// Адвент «Щелкунчик» — окно 20 декабря «Путь в страну сладостей».
// Логика: занавес → тот же зимний лес, Принц стоит в снегу, рядом поблёскивает половинка ореха Кракатук →
// коснуться скорлупки — она вырастает в лодку, на носу загорается фонарик, Принц запрыгивает в неё →
// провести пальцем по снегу — снег тает в Лимонадную реку, лодка всплывает →
// гнать волну пальцем — лодка плывёт: лес уплывает назад, снег становится сахарной посыпкой, из реки прыгают мармеладные рыбки,
// впереди растёт замок страны сладостей → лодка причаливает, река засахаривается, Принц выпрыгивает на площадь →
// ворота замка вспыхивают светом, сахарный салют, Принц кланяется → из ворот вылетает свет и становится подарком рядом с Принцем →
// коснуться подарка — вылетает окно с призом.
(() => {
  'use strict';

  // ── Окно загорается в свой день в 9:00 по Москве. Раньше — силуэт героя и таймер.
  //    Посмотреть заранее (участницам, Алине): добавить к адресу ?preview. Проверка дат: ?today=2026-12-20T10:00
  const DAY_OPEN = new Date('2026-12-20T09:00:00+03:00');
  const qs = new URLSearchParams(location.search);
  const nowT = qs.get('today') ? new Date(qs.get('today') + '+03:00') : new Date();
  if (nowT < DAY_OPEN && !qs.has('preview')) {
    const wrap = document.querySelector('.stage-wrap');
    document.getElementById('reward')?.remove();
    const left = () => { const s = Math.max(0, (DAY_OPEN - (qs.get('today') ? nowT : new Date())) / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return d ? `${d} д ${h} ч` : `${h} ч ${m} мин`; };
    wrap.innerHTML = `<div class="locked-card">
      <img class="lc-goat" src="../assets/goat_20.webp" alt="">
      <p class="lc-riddle">Река, по&nbsp;которой плывут облизываясь</p>
      <h2>Окно загорится 20&nbsp;декабря в&nbsp;9:00</h2>
      <p class="lc-timer">Осталось <b id="lcLeft">${left()}</b></p>
      <a class="btn" href="../">Ко всем окнам</a>
    </div>`;
    setInterval(() => { const el = document.getElementById('lcLeft'); if (el) el.textContent = left(); }, 30000);
    return;
  }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const $ = id => document.getElementById(id);
  const stage = $('stage'), world = $('world'), flash = $('flash'), tint = $('tint');
  const pano = $('pano'), panoSnow = $('panoSnow'), panoSweets = $('panoSweets');
  const boatEl = $('boat'), boatParts = [...boatEl.querySelectorAll('.boat-back, .boat-front, .boat-glow')];
  const prince = $('prince'), prImgs = { stand: $('prStand'), bow: $('prBow'), reach: $('prReach') };
  const gift = $('gift'), giftImg = $('giftImg'), giftHit = $('giftHit');
  const hint = $('hint'), showMe = $('showMe');
  const reward = $('reward'), replayBtn = $('replay'), soundBtn = $('sound');
  const river = $('river'), rctx = river.getContext('2d');
  const riverFront = $('riverFront'), ffctx = riverFront.getContext('2d');
  const sweetsImg = panoSweets.querySelector('img');
  const fx = $('snowfx'), fctx = fx.getContext('2d');
  ['ajar', 'open'].forEach(k => { const i = new Image(); i.src = `assets/gift_${k}.webp`; });

  // кнопка-невидимка над скорлупкой
  const boatHit = document.createElement('button');
  boatHit.type = 'button'; boatHit.className = 'boat-hit'; boatHit.hidden = true; boatHit.setAttribute('aria-label', 'Коснуться сахарного кораблика');
  stage.appendChild(boatHit);

  // Фактура скорлупы грецкого ореха: тёмная основа и плотные извилистые золотые валики с тенью и бликом (узор с зерном — всегда одинаковый)
  (function walnut() {
    const g = $('walnut'); if (!g) return;
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const NS = 'http://www.w3.org/2000/svg';
    const defs = g.ownerSVGElement.querySelector('defs');
    defs.insertAdjacentHTML('beforeend', '<filter id="wnSoft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation=".8"/></filter>');
    const add = (tag, attrs, parent = g) => { const p = document.createElementNS(NS, tag); for (const k in attrs) p.setAttribute(k, attrs[k]); parent.appendChild(p); return p; };
    add('rect', { x: 0, y: 40, width: 400, height: 160, fill: '#7A4718' });
    const worms = [];
    for (let y = 72; y < 198; y += 12) for (let x = -6; x < 410; x += 26) {
      let px = x + rnd() * 24, py = y + (rnd() - .5) * 10, a = rnd() * 6.283, d = `M${px.toFixed(1)} ${py.toFixed(1)}`;
      const flat = .55 + Math.min(1, (py - 62) / 90) * .45;      // у края скорлупы бугры сплющены перспективой
      for (let k = 0; k < 2 + Math.floor(rnd() * 3); k++) {
        a += (rnd() - .5) * 2.2; const s = 9 + rnd() * 9, cx = px + Math.cos(a) * s, cy = py + Math.sin(a) * s * flat;
        a += (rnd() - .5) * 1.6; px = cx + Math.cos(a) * s; py = cy + Math.sin(a) * s * flat;
        d += ` Q${cx.toFixed(1)} ${cy.toFixed(1)} ${px.toFixed(1)} ${py.toFixed(1)}`;
      }
      worms.push([d, (12 + rnd() * 6) * flat]);
    }
    const sh = add('g', { filter: 'url(#wnSoft)', fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    worms.forEach(([d, w]) => add('path', { d, stroke: '#3A1C05', 'stroke-width': (w + 3).toFixed(1), opacity: .8, transform: 'translate(1.6 3)' }, sh));
    const body = add('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    worms.forEach(([d, w]) => add('path', { d, stroke: '#D49A48', 'stroke-width': w.toFixed(1) }, body));
    const hl = add('g', { filter: 'url(#wnSoft)', fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    worms.forEach(([d, w]) => add('path', { d, stroke: '#FFE7A6', 'stroke-width': (w * .3).toFixed(1), opacity: .4, transform: 'translate(-1.5 -2.6)' }, hl));
    // объём: верх скорлупы светлее, низ уходит в тень
    defs.insertAdjacentHTML('beforeend', '<linearGradient id="wnShade" x1="0" y1="0" x2="0" y2="1"><stop offset=".3" stop-color="#fff" stop-opacity=".18"/><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#2A1000" stop-opacity=".55"/></linearGradient>');
    add('rect', { x: 0, y: 40, width: 400, height: 160, fill: 'url(#wnShade)' });
  })();

  // ── Размеры ──
  // Фоны 1150 × 766. Ворота замка на фоне сладостей — (622, 318).
  // Позы Принца (в пикселях рисунка): стоит 667 × 1000, копыта (322, 968); тянет копыто 667 × 1000, (276, 982); поклон 1000 × 667, задние копыта (232, 628)
  const IMG_W = 1150, IMG_H = 766, GATE = { x: 622 / 1150, y: 318 / 766 };
  const POSE = { stand: { w: 667, h: 1000, ax: 322, ay: 968 }, reach: { w: 667, h: 1000, ax: 276, ay: 982 }, bow: { w: 1000, h: 667, ax: 232, ay: 628 } };
  let W = 0, H = 0, dpr = 1, iw = 0, ih = 0, sweetsL = 0, camA = 0, camB = 0;
  let ph = 0, bw = 0, bh = 0, gw = 0, rTop = 0, floorY = 0;
  const portrait = () => H > W;
  // ключевые точки сцены в долях ширины
  const X = () => portrait()
    ? { prStart: .22, boatStart: .62, boatSail: .42, boatDock: .15, prFloor: .47 }
    : { prStart: .32, boatStart: .58, boatSail: .42, boatDock: .3, prFloor: .52 };
  let mask = null, mctx = null, rc = null, rcx = null;
  function measure() {
    const r = stage.getBoundingClientRect();
    W = r.width; H = r.height;
    const sc = Math.max(W / IMG_W, H / IMG_H);
    iw = IMG_W * sc; ih = IMG_H * sc;
    // лес продолжается зеркальной копией, страна сладостей начинается за правым краем первого кадра
    const ov = iw * .32; sweetsL = Math.max(iw - ov, (iw - W) / 2 + W);
    Object.assign(panoSnow.style, { left: '0px', width: iw + 'px', height: ih + 'px' });
    Object.assign($('panoSnow2').style, { left: iw - 1 + 'px', width: iw + 'px', height: ih + 'px' });
    Object.assign(panoSweets.style, { left: sweetsL + 'px', width: iw + 'px', height: ih + 'px' });
    pano.style.width = sweetsL + iw + 'px';
    camA = (iw - W) / 2;
    camB = Math.min(sweetsL + iw * GATE.x - W / 2, sweetsL + iw - W);
    rTop = H * (portrait() ? .74 : .72);
    floorY = H * (portrait() ? .88 : .87);
    ph = Math.min(H * (portrait() ? .4 : .5), W * .62);
    prince.style.setProperty('--ph', ph + 'px');
    const k = ph / 1000;
    for (const [name, p] of Object.entries(POSE)) Object.assign(prImgs[name].style, { left: -p.ax * k + 'px', top: -p.ay * k + 'px', width: p.w * k + 'px', height: p.h * k + 'px' });
    bw = ph * .95; bh = bw / 2;
    boatParts.forEach(el => Object.assign(el.style, { width: bw + 'px', height: bh + 'px' }));
    gw = ph * .3;
    Object.assign(gift.style, { width: gw + 'px', height: gw * 311 / 332 + 'px' });
    dpr = Math.min(2, devicePixelRatio || 1);
    for (const c of [fx, river, riverFront]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // маска реки: сохраняем растопленное при повороте экрана
    const old = mask;
    mask = document.createElement('canvas'); mask.width = river.width; mask.height = river.height; mctx = mask.getContext('2d');
    if (old) mctx.drawImage(old, 0, 0, mask.width, mask.height);
    rc = document.createElement('canvas'); rc.width = river.width; rc.height = river.height; rcx = rc.getContext('2d');
    if (state.phase === 'room' || state.phase === 'shell') { boat.x = X().boatStart * W; boat.y = boatRestY(); }
    if (state.phase === 'room' || state.phase === 'shell') { pr.x = X().prStart * W; pr.y = floorY; }
  }
  // лодка лежит на снегу / на полу: низ корпуса (182 из 200) на линии пола; ватерлиния — 118 из 200
  const boatRestY = () => floorY - bh * (182 - 118) / 200;
  const boatFloatY = () => rTop + (H - rTop) * .42;

  // ── Время ──
  let run = 0;
  const state = { phase: 'room' };
  const alive = t => t === run;
  const wait = (ms, t) => new Promise((res, rej) => setTimeout(() => alive(t) ? res() : rej('stop'), reduce ? Math.min(ms, 300) : ms));
  const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const easeOut = x => 1 - Math.pow(1 - x, 3);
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

  // ── Звук (синтез в браузере, без чужих записей). Баркарола — своя мелодия на 6/8, фа мажор ──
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
  const getNoise = a => { if (!noiseBuf) { noiseBuf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return noiseBuf; };
  function noise(dur, vol, f0, f1 = f0, when = 0, q = 1.2, type = 'bandpass') {
    if (muted) return; const a = audio(); const t = a.currentTime + when;
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    src.buffer = getNoise(a); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.02, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(a.destination); src.start(t); src.stop(t + dur + 0.05);
  }
  const bell = (f, when = 0, vol = 0.06) => { tone(f, 1.6, vol, 'sine', when); tone(f * 2.01, 0.7, vol * .3, 'sine', when); tone(f * 3, .35, vol * .12, 'triangle', when); };
  const celesta = (f, when = 0, vol = .04) => { tone(f, 1.1, vol, 'sine', when); tone(f * 4.01, .25, vol * .25, 'sine', when); tone(f * 2, .5, vol * .2, 'triangle', when); };
  const MEL = [440, 523.25, 698.46, 659.25, 587.33, 523.25, 466.16, 587.33, 783.99, 698.46, 659.25, 523.25,
               440, 523.25, 698.46, 880, 783.99, 698.46, 659.25, 587.33, 523.25, 466.16, 440, 349.23];
  const BASS = [87.31, 87.31, 116.54, 130.81, 87.31, 116.54, 130.81, 87.31];
  let noteI = 0;
  function playNote() {
    celesta(MEL[noteI % MEL.length], 0, .038);
    if (noteI % 3 === 0) tone(BASS[Math.floor(noteI / 3) % BASS.length] * 2, .9, .035, 'sine');
    noteI++;
  }
  const splash = (vol = .03) => { noise(.35, vol, 1800, 600, 0, .8); noise(.18, vol * .6, 3200, 2000, .05, 1.5); };
  const fanfare = when => { [[349.23, 440, 523.25], [466.16, 587.33, 698.46], [523.25, 659.25, 783.99], [698.46, 880, 1046.5]].forEach((ch, i) => ch.forEach(f => tone(f, i === 3 ? 1.2 : .32, .022, 'triangle', when + i * .2))); };
  soundBtn.addEventListener('click', () => {
    muted = !muted; soundBtn.setAttribute('aria-pressed', String(!muted));
    soundBtn.textContent = muted ? 'Звук выкл.' : 'Звук вкл.';
  });

  // ── Искры ──
  function burst(x, y, n = 18, spread = 80, kind = '') {
    for (let i = 0; i < n; i++) {
      const k = kind === 'candy' ? ['', 'pink', 'mint', 'ice'][i % 4] : kind;
      const sp = document.createElement('span'); sp.className = 'spark' + (k ? ' ' + k : ''); world.appendChild(sp);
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

  // ── Состояние сцены ──
  const cam = { p: 0 };                                   // путь: 0 — лес, 1 — у ворот замка
  const boat = { x: 0, y: 0, s: 1, afloat: 0, rock: 0, bob: 0, rr: 0 };
  const pr = { x: 0, y: 0, inBoat: false, jx: 0, jy: 0 };
  const rv = { vis: 0, level: 1, melt: 0, guide: 0, flow: 0, sugar: 0 };
  const ripples = [], bubbles = [], parts = [], fish = [];
  const flakes = [];
  const CANDY = ['#FFB3C9', '#B9F0D6', '#FFE08A', '#FFFFFF', '#F59AB0', '#A8D8FF'];
  for (let i = 0; i < 150; i++) flakes.push({ size: .8 + Math.random() * 2.2, x: Math.random(), y: Math.random(), v: 14 + Math.random() * 34, ph: Math.random() * 6.3, c: Math.random(), col: CANDY[i % CANDY.length], rot: Math.random() * 6.3 });
  const snow = { n: 0 };

  const camX = () => camA + (camB - camA) * ease(Math.min(1, cam.p));

  // ── Кадр ──
  let lastT = performance.now(), camV = 0, prevCam = 0;
  function frame(now) {
    const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
    sail(dt);
    const cx = camX(); camV = dt > 0 ? Math.max(0, (cx - prevCam) / dt) : 0; prevCam = cx;
    place(now);
    drawRiver(now, dt);
    drawFx(now, dt);
    requestAnimationFrame(frame);
  }

  function place(now) {
    const t = now / 1000;
    pano.style.transform = `translate3d(${-camX()}px, 0, 0)`;
    panoSweets.style.setProperty('--m0', smooth(.6, 1, cam.p).toFixed(3));
    tint.style.opacity = String(Math.sin(Math.min(1, cam.p) * Math.PI) * .55 * smooth(.15, .4, cam.p) + rv.sugar * .25);
    // лодка: на воде покачивается
    const bob = boat.afloat * (reduce ? 0 : Math.sin(t * 1.9) * bh * .035);
    const rock = boat.afloat * (reduce ? 0 : Math.sin(t * 1.3) * 2.2) + boat.rock;
    boat.bob = bob; boat.rr = rock;
    const L = boat.x - bw / 2, T = boat.y - bh * .59 + bob;
    const tr = `translate(${L}px, ${T}px) rotate(${rock}deg) scale(${boat.s})`;
    boatParts.forEach(el => { el.style.transform = tr; });
    boatHit.style.cssText = `left:${boat.x - bw * .3 * Math.max(boat.s, .6)}px;top:${boat.y - bh * .5}px;width:${bw * .6 * Math.max(boat.s, .6)}px;height:${bh * .9}px`;
    // Принц: в лодке — между стенкой и бортом, качается вместе с ней
    let ax = pr.x, ay = pr.y, rot = 0;
    if (pr.inBoat) {
      const a = rock * Math.PI / 180, ox = -bw * .03, oy = bh * .26;
      ax = boat.x + ox * Math.cos(a) - oy * Math.sin(a); ay = boat.y + bob + ox * Math.sin(a) + oy * Math.cos(a); rot = rock;
    }
    const breathe = reduce || prince.dataset.pose !== 'stand' ? 1 : 1 + Math.sin(t * 1.7) * .007;
    prince.style.transform = `translate(${ax + pr.jx}px, ${ay + pr.jy}px) rotate(${rot}deg) scale(1, ${breathe})`;
  }

  // ── Река: лимонад тает из снега под пальцем, течёт, пузырится ──
  const HULL = new Path2D('M8 33 L48 55 L88 68 L128 74 L168 75 L208 70 L236 63 L268 62 L308 68 L348 66 L380 53 L390 29 L384 89 L369 121 L342 153 L310 169 L256 182 L119 169 L86 153 L52 121 L32 89 L19 57 Z');
  let frontDirty = false;
  function drawRiver(now, dt) {
    const c = rctx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, river.width, river.height);
    if (frontDirty) { ffctx.setTransform(1, 0, 0, 1, 0, 0); ffctx.clearRect(0, 0, riverFront.width, riverFront.height); frontDirty = false; }
    if (rv.vis <= 0 && rv.guide <= 0) return;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const t = now / 1000;
    rv.flow += dt * (14 + camV);
    const top = rTop + (1 - rv.level) * (H - rTop) * 1.05;
    if (rv.vis > 0 && top < H) {
      const g = rcx; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, rc.width, rc.height);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const edge = x => top + Math.sin(x * .025 + t * 1.6 + rv.flow * .012) * 3 + Math.sin(x * .061 - t * 1.1) * 1.6;
      const path = new Path2D(); path.moveTo(0, H);
      for (let x = 0; x <= W + 8; x += 8) path.lineTo(x, edge(x));
      path.lineTo(W, H); path.closePath();
      g.save(); g.clip(path);
      // отражение берега в воде: перевёрнутая картинка полосками с рябью
      const sc = iw / IMG_W, cx = camX(), sw = smooth(.3, .75, cam.p), SL = 5;
      for (const [img, left, al, flip] of [[panoSnow, 0, 1 - sw, 0], [panoSnow, iw - 1, 1 - sw, 1], [sweetsImg, sweetsL, sw, 0]]) {
        if (al <= .01 || !img.complete) continue;
        const lx = left - cx, sx0 = Math.max(0, -lx), sx1 = Math.min(iw, W - lx + 8);
        if (sx1 <= sx0) continue;
        g.save(); g.globalAlpha = al;
        // зеркальная копия леса: рисуем перевёрнутой по горизонтали
        if (flip) { g.translate(2 * lx + iw, 0); g.scale(-1, 1); }
        const a0 = flip ? iw - sx1 : sx0, a1 = flip ? iw - sx0 : sx1;
        for (let y = top - 2; y < H; y += SL) {
          const sy = 2 * top - y - SL; if (sy < 0) break;
          const wob = reduce ? 0 : Math.sin(y * .19 + t * 3.2) * (1.2 + (y - top) * .025);
          g.drawImage(img, a0 / sc, sy / sc, (a1 - a0) / sc, SL / sc, lx + a0 + wob - 4, y, a1 - a0, SL + .5);
        }
        g.restore();
      }
      g.globalAlpha = 1;
      // лимонад: золотой цвет поверх отражения, к глубине темнее
      const lg = g.createLinearGradient(0, top, 0, H);
      lg.addColorStop(0, '#FFE39A'); lg.addColorStop(.3, '#F7B95A'); lg.addColorStop(1, '#C8722E');
      g.globalCompositeOperation = 'multiply'; g.fillStyle = lg; g.fillRect(0, top - 8, W, H - top + 8);
      g.globalCompositeOperation = 'source-over';
      const gl = g.createLinearGradient(0, top, 0, H);
      gl.addColorStop(0, 'rgba(255, 226, 150, .45)'); gl.addColorStop(.5, 'rgba(250, 186, 90, .28)'); gl.addColorStop(1, 'rgba(210, 120, 50, .35)');
      g.fillStyle = gl; g.fillRect(0, top - 8, W, H - top + 8);
      // сахарная корка, когда река засахаривается
      if (rv.sugar > 0) { g.globalAlpha = rv.sugar * .85; g.fillStyle = '#FFEFF2'; g.fillRect(0, top - 8, W, H - top + 8); g.globalAlpha = 1; }
      // блики течения: штрихи плывут влево вместе с камерой
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 18; i++) {
        const fy = i / 18, y = top + 6 + Math.pow(fy, 1.3) * (H - top - 6), sp = .5 + fy * .9, len = 30 + (i * 37 % 90);
        const x = ((i * 173 - rv.flow * sp) % (W + 200) + W + 200) % (W + 200) - 100;
        g.globalAlpha = .22 + .2 * (1 - fy); g.strokeStyle = '#FFF6D8'; g.lineWidth = 1.6 + fy * 1.6;
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + len / 2, y - 2.5, x + len, y); g.stroke();
      }
      // искорки на поверхности
      for (let i = 0; i < 14; i++) {
        const q = (t * .7 + i * .137) % 1, a = Math.sin(q * Math.PI);
        const x = ((i * 211 + Math.floor(t * .7 + i * .137) * 97 - rv.flow * .8) % W + W) % W, y = top + 6 + ((i * 53) % 100) / 100 * (H - top - 10);
        const s = 2 + a * 4;
        g.globalAlpha = a * .9; g.strokeStyle = '#FFFFFF'; g.lineWidth = 1.2;
        g.beginPath(); g.moveTo(x - s, y); g.lineTo(x + s, y); g.moveTo(x, y - s * .7); g.lineTo(x, y + s * .7); g.stroke();
      }
      // пузырьки лимонада
      if (!reduce && Math.random() < .25 + camV / W * 4) bubbles.push({ x: Math.random() * W, y: H - Math.random() * (H - top) * .3, r: .8 + Math.random() * 2.2, v: 10 + Math.random() * 20 });
      g.globalAlpha = .7; g.strokeStyle = '#FFFBEE'; g.lineWidth = .8;
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i]; b.y -= b.v * dt; b.x -= camV * dt;
        if (b.y < edge(b.x) + 2 || b.x < -10) { bubbles.splice(i, 1); continue; }
        g.beginPath(); g.arc(b.x, b.y, b.r, 0, 6.283); g.stroke();
      }
      // круги от волн и от лодки
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i], q = (now - r.t0) / r.dur;
        if (q >= 1) { ripples.splice(i, 1); continue; }
        g.globalAlpha = (1 - q) * .65; g.strokeStyle = '#FFFFFF'; g.lineWidth = 1.6;
        g.beginPath(); g.ellipse(r.wx - camX(), r.y, r.r * (.3 + q), r.r * (.3 + q) * .22, 0, 0, 6.283); g.stroke();
      }
      // свет фонарика лодки на воде
      if (boat.afloat > 0) {
        const lx = boat.x - bw * .525, ly = boat.y + bh * .12, rg = g.createRadialGradient(lx, ly, 0, lx, ly, bw * .5);
        rg.addColorStop(0, 'rgba(255, 240, 190, .35)'); rg.addColorStop(1, 'rgba(255, 240, 190, 0)');
        g.globalAlpha = boat.afloat; g.fillStyle = rg; g.fillRect(lx - bw * .5, ly - bw * .2, bw, bw * .4);
      }
      g.restore();
      // пена по кромке
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = .75; g.strokeStyle = '#FFF8E4'; g.lineWidth = 1.6;
      g.beginPath(); for (let x = 0; x <= W + 8; x += 8) x ? g.lineTo(x, edge(x)) : g.moveTo(x, edge(x)); g.stroke();
      g.globalAlpha = 1;
      // пока река тает — видно только растопленное пальцем
      if (rv.melt < 1) {
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in';
        g.drawImage(mask, 0, 0);
        if (rv.melt > 0) { g.globalAlpha = rv.melt; g.fillRect(0, 0, rc.width, rc.height); g.globalAlpha = 1; }
        g.globalCompositeOperation = 'source-over';
      }
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = rv.vis; c.drawImage(rc, 0, 0); c.globalAlpha = 1;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      // вода перед бортом: та же река поверх нижней части скорлупы — лодка сидит в воде
      if (boat.afloat > 0) {
        const f = ffctx; f.save(); f.setTransform(dpr, 0, 0, dpr, 0, 0);
        f.beginPath(); f.rect(0, boat.y + boat.bob + bh * .13, W, H); f.clip();
        const L = boat.x - bw / 2, T = boat.y - bh * .59 + boat.bob, ox = bw * .5, oy = bh * .91;
        f.translate(L + ox, T + oy); f.rotate(boat.rr * Math.PI / 180); f.scale(boat.s, boat.s); f.translate(-ox, -oy); f.scale(bw / 400, bh / 200);
        f.clip(HULL);
        f.setTransform(1, 0, 0, 1, 0, 0); f.globalAlpha = .62 * boat.afloat * rv.vis; f.drawImage(rc, 0, 0);
        f.restore(); frontDirty = true;
      }
    }
    // подсказка: золотая пунктирная дорожка по снегу, где потечёт река
    if (rv.guide > 0 && !reduce) {
      const y = rTop + (H - rTop) * .5, pulse = .5 + .5 * Math.sin(t * 3);
      c.globalAlpha = rv.guide * (.35 + .25 * pulse); c.strokeStyle = '#FFE3A0'; c.lineWidth = 2; c.setLineDash([4, 9]); c.lineDashOffset = -t * 30;
      c.beginPath(); for (let x = 0; x <= W; x += 10) { const yy = y + Math.sin(x * .02 + 1) * (H - rTop) * .12; x ? c.lineTo(x, yy) : c.moveTo(x, yy); } c.stroke();
      c.setLineDash([]); c.globalAlpha = 1;
    }
  }

  // ── Снег → сахарная посыпка, пар, рыбки, салют ──
  function drawFx(now, dt) {
    fctx.clearRect(0, 0, W, H);
    const candy = smooth(.42, .7, cam.p);
    if (!reduce) for (let i = 0; i < snow.n; i++) {
      const f = flakes[i];
      f.y += f.v * dt / H; f.ph += dt; f.x += Math.sin(f.ph) * 10 * dt / W - camV * (.5 + f.size / 6) * dt / W; f.rot += dt * 2;
      if (f.y > 1.02) { f.y = -.02; f.x = Math.random(); }
      if (f.x < -.02) f.x += 1.04;
      const x = f.x * W, y = f.y * H;
      if (f.c < candy) {   // посыпка: короткая цветная палочка
        fctx.globalAlpha = .9; fctx.strokeStyle = f.col; fctx.lineWidth = Math.max(1.6, f.size * 1.1); fctx.lineCap = 'round';
        const l = 2 + f.size * 1.6; fctx.beginPath(); fctx.moveTo(x - Math.cos(f.rot) * l, y - Math.sin(f.rot) * l); fctx.lineTo(x + Math.cos(f.rot) * l, y + Math.sin(f.rot) * l); fctx.stroke();
      } else {
        fctx.globalAlpha = .4 + f.size / 6; fctx.fillStyle = '#fff';
        fctx.beginPath(); fctx.arc(x, y, f.size, 0, 6.283); fctx.fill();
      }
    }
    // частицы: пар, брызги, салют
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= (1 - (p.drag || 0) * dt);
      const a = Math.min(1, p.life / p.max * 1.6) * (p.a || 1);
      fctx.globalAlpha = a; fctx.fillStyle = p.col;
      if (p.glow) { fctx.shadowColor = p.col; fctx.shadowBlur = p.glow; }
      const pr0 = p.r * (p.grow ? 1 + (1 - p.life / p.max) * p.grow : 1);
      fctx.beginPath(); fctx.arc(p.x, p.y, pr0, 0, 6.283); fctx.fill();
      fctx.shadowBlur = 0;
      if (p.glow && p.glow < 20) { fctx.fillStyle = '#FFFFFF'; fctx.beginPath(); fctx.arc(p.x, p.y, pr0 * .45, 0, 6.283); fctx.fill(); }
    }
    // ракеты салюта
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i]; r.y += r.vy * dt; r.vy += 260 * dt; r.x += r.vx * dt;
      fctx.globalAlpha = 1; fctx.fillStyle = '#FFF3C8'; fctx.shadowColor = '#FFD98A'; fctx.shadowBlur = 10;
      fctx.beginPath(); fctx.arc(r.x, r.y, 2.4, 0, 6.283); fctx.fill(); fctx.shadowBlur = 0;
      if (Math.random() < .8) parts.push({ x: r.x, y: r.y, vx: (Math.random() - .5) * 20, vy: 20, r: 1.4, col: '#FFE3A3', life: .5, max: .5 });
      if (r.vy > -40) { rockets.splice(i, 1); pop(r.x, r.y, r.hue); }
    }
    // мармеладные рыбки
    for (let i = fish.length - 1; i >= 0; i--) {
      const f = fish[i]; f.t += dt;
      const q = f.t / f.dur;
      const cx = camX();
      if (q >= 1) { fish.splice(i, 1); drops(f.x1 - cx, f.yw, f.col, 6); continue; }
      const x = f.x0 + (f.x1 - f.x0) * q - cx, y = f.yw - Math.sin(q * Math.PI) * f.hgt;
      const ang = Math.atan2(-Math.cos(q * Math.PI) * f.hgt * Math.PI, (f.x1 - f.x0));
      // рыбка, прыгнувшая влево, смотрит влево
      if (f.x1 < f.x0) { fctx.save(); fctx.translate(x, y); fctx.scale(-1, 1); drawFish(0, 0, Math.atan2(-Math.cos(q * Math.PI) * f.hgt * Math.PI, (f.x0 - f.x1)), f.size, f.col); fctx.restore(); }
      else drawFish(x, y, ang, f.size, f.col);
      if (q < .05 && !f.sp) { f.sp = 1; drops(f.x0 - cx, f.yw, f.col, 5); }
    }
    fctx.globalAlpha = 1;
  }
  function drawFish(x, y, ang, s, col) {
    const c = fctx; c.save(); c.translate(x, y); c.rotate(ang); c.globalAlpha = .95;
    c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 6;
    c.beginPath(); c.ellipse(0, 0, s, s * .48, 0, 0, 6.283); c.fill();
    c.beginPath(); c.moveTo(-s * .8, 0); c.lineTo(-s * 1.55, -s * .5); c.lineTo(-s * 1.4, 0); c.lineTo(-s * 1.55, s * .5); c.closePath(); c.fill();
    c.shadowBlur = 0; c.globalAlpha = .7; c.fillStyle = '#FFFFFF';
    c.beginPath(); c.ellipse(s * .1, -s * .2, s * .45, s * .1, -.15, 0, 6.283); c.fill();
    c.globalAlpha = 1; c.fillStyle = '#3B1A10'; c.beginPath(); c.arc(s * .55, -s * .08, s * .09, 0, 6.283); c.fill();
    c.restore();
  }
  function drops(x, y, col, n) { for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - .5) * 90, vy: -60 - Math.random() * 80, g: 380, r: 1.2 + Math.random() * 1.4, col, life: .7, max: .7 }); }
  function steam(x, y) { for (let i = 0; i < 3; i++) parts.push({ x: x + (Math.random() - .5) * 30, y, vx: (Math.random() - .5) * 14, vy: -25 - Math.random() * 30, r: 3 + Math.random() * 4, grow: 2.2, col: 'rgba(255, 250, 240, .5)', a: .5, life: 1.1, max: 1.1 }); }
  const rockets = [];
  const FW = [['#FFC2D4', '#FF8FB0', '#FFFFFF'], ['#C8F5E2', '#7FE0B8', '#FFF6C8'], ['#FFE08A', '#FFC24D', '#FFFFFF'], ['#CFE6FF', '#FFB3C9', '#FFF3C8']];
  function rocket(x, y0, y1, hue) {
    const vy = -Math.sqrt(2 * 260 * (y0 - y1));
    rockets.push({ x, y: y0, vx: (Math.random() - .5) * 20, vy, hue });
    tone(500, .6, .012, 'sine', 0, 1500);
  }
  function pop(x, y, hue) {
    const cols = FW[hue % FW.length], n = reduce ? 24 : 90, k = Math.max(.8, W / 390);
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.283 + Math.random() * .1, v = (110 + Math.random() * 90) * k;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 80, drag: 1.2, r: (2.2 + Math.random() * 1.4) * k, col: cols[i % 3], glow: 14, life: 1.6 + Math.random() * .6, max: 2 });
    }
    parts.push({ x, y, vx: 0, vy: 0, r: 12 * k, grow: 1, col: 'rgba(255, 250, 230, .9)', glow: 24, a: .5, life: .22, max: .22 });
    noise(.5, .05, 1200, 300, 0, .6, 'lowpass'); celesta(1318.51 + hue * 110, .05, .025);
  }

  // ── Плавание: волна пальцем толкает лодку, лодка плывёт с разгоном и торможением ──
  let sailV = 0, sailing = false, noteAcc = 0, fishT = 0;
  const PX_PER_PATH = () => W * 2.4;      // сколько пикселей «волн» нужно на весь путь
  function sail(dt) {
    if (!sailing && sailV <= 0) return;
    if (sailing) {
      cam.p = Math.min(1, cam.p + sailV * dt);
      sailV *= Math.exp(-dt * 1.5);
      if (sailV < .002) sailV = 0;
      noteAcc += sailV * dt;
      if (noteAcc > .055) { noteAcc = 0; playNote(); }
      // лодка понемногу выходит к середине
      boat.x += ((X().boatSail * W) - boat.x) * Math.min(1, dt * 1.2);
      if (Math.random() < sailV * dt * 30) ripples.push({ wx: boat.x - bw * .45 + camX(), y: boat.y + bh * .1, r: bw * .5, t0: performance.now(), dur: 1400 });
      // рыбки — в середине пути
      fishT -= dt;
      if (!reduce && cam.p > .28 && cam.p < .9 && fishT <= 0 && sailV > .02) {
        fishT = .7 + Math.random() * .9;
        const ahead = Math.random() < .6, x0 = camX() + (ahead ? boat.x + bw * (.6 + Math.random() * .5) : boat.x - bw * (.7 + Math.random() * .4));
        const yw = rTop + (H - rTop) * (.25 + Math.random() * .35), size = ph * (.045 + Math.random() * .02);
        fish.push({ x0, x1: x0 + (ahead ? 1 : -1) * ph * (.35 + Math.random() * .2), yw, hgt: ph * (.25 + Math.random() * .15), dur: .9 + Math.random() * .3, t: 0, size, col: ['#F0465E', '#5CCB7E', '#FF9A2E', '#E85AA0', '#FFD13B'][Math.floor(Math.random() * 5)] });
        splash(.02);
      }
      if (cam.p >= 1 && actResolve) done();
    } else { sailV = 0; }
  }

  // ── Ввод ──
  let actResolve = null, idleTimer = null, down = null, last = null, curT = 0, mode = '';
  function nudge() { clearTimeout(idleTimer); idleTimer = setTimeout(() => { if (actResolve) showMe.hidden = false; }, 9000); }
  const done = () => { if (!actResolve) return; const r = actResolve; actResolve = null; clearTimeout(idleTimer); showMe.hidden = true; r(); };
  const stagePt = e => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

  // таяние: под пальцем снег становится лимонадом
  const COLS = 36, meltCols = new Array(COLS).fill(0);
  let meltNote = 0;
  function meltAt(x, y) {
    const by = rTop + (H - rTop) * .5, rad = (H - rTop) * .85;
    mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const g = mctx.createRadialGradient(x, by, 0, x, by, rad);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.6, 'rgba(0,0,0,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    mctx.fillStyle = g; mctx.fillRect(x - rad, by - rad, rad * 2, rad * 2);
    const c0 = Math.max(0, Math.floor((x - rad * .7) / W * COLS)), c1 = Math.min(COLS - 1, Math.floor((x + rad * .7) / W * COLS));
    let fresh = 0; for (let i = c0; i <= c1; i++) { if (!meltCols[i]) fresh++; meltCols[i] = 1; }
    if (Math.random() < .5) steam(x, by - (H - rTop) * .2);
    if (fresh || Math.random() < .08) { meltNote++; if (meltNote % 2 === 0) playNote(); noise(.25, .012, 4000, 2500, 0, .7, 'highpass'); }
    const cov = meltCols.reduce((a, b) => a + b, 0) / COLS;
    rv.guide = Math.max(0, 1 - cov * 2.5);
    if (cov > .08) hideHint();
    nudge();
    if (cov >= .62) done();
  }
  function wave(p, dx, dy) {
    const push = Math.max(0, dx) + Math.abs(dy) * .25 + Math.abs(Math.min(0, dx)) * .15;
    sailV = Math.min(.36, sailV + push / PX_PER_PATH() * 1.5);
    if (Math.random() < .35) ripples.push({ wx: p.x + camX(), y: Math.max(rTop + 8, Math.min(H - 6, p.y)), r: ph * .25, t0: performance.now(), dur: 900 });
    if (cam.p > .04) hideHint();
    nudge();
  }

  stage.addEventListener('pointerdown', e => {
    if (!actResolve || !mode || e.target.closest('.show-me, .sound, .btn, .hotspot, .boat-hit')) return;
    audio(); down = e.pointerId;
    try { stage.setPointerCapture(e.pointerId); } catch {}
    last = stagePt(e);
    if (mode === 'melt') meltAt(last.x, last.y);
  });
  stage.addEventListener('pointermove', e => {
    if (!actResolve || down !== e.pointerId) return;
    const p = stagePt(e), dx = p.x - last.x, dy = p.y - last.y;
    if (Math.hypot(dx, dy) < 2) return;
    if (mode === 'melt') { const n = Math.ceil(Math.hypot(dx, dy) / 12); for (let i = 1; i <= n; i++) meltAt(last.x + dx * i / n, last.y + dy * i / n); }
    else if (mode === 'sail') wave(p, dx, dy);
    last = p;
  });
  const up = e => { if (down === e.pointerId) { down = null; last = null; } };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  if (qs.has('debug')) window.__adv = () => ({ phase: state.phase, mode, cam: cam.p, sailV, melt: meltCols.reduce((a, b) => a + b, 0) / COLS, boat: { ...boat }, pr: { ...pr }, W, H, rTop, floorY, ph, sr: stage.getBoundingClientRect().toJSON() });

  // «Помочь» и клавиатура
  async function autoAct(t) {
    showMe.hidden = true; hideHint(); down = null;
    if (mode === 'melt') {
      for (let i = 0; i <= 40 && actResolve; i++) { meltAt(i / 40 * W, 0); await wait(30, t); }
      done();
    } else if (mode === 'sail') {
      while (actResolve && cam.p < 1) { sailV = Math.min(.36, sailV + .05); await wait(220, t); }
    }
  }
  const tapShell = () => { if (state.phase === 'shell' && tapResolve) { const r = tapResolve; tapResolve = null; r(); return true; } return false; };
  showMe.addEventListener('click', () => { if (tapShell()) return; if (actResolve) autoAct(curT).catch(() => {}); });
  addEventListener('keydown', e => {
    if (!actResolve || e.target.closest?.('button, a')) return;
    if (['Enter', ' '].includes(e.key) && tapShell()) { e.preventDefault(); return; }
    if (['Enter', ' '].includes(e.key) || (mode === 'sail' && e.key === 'ArrowRight')) { e.preventDefault(); if (mode === 'sail' && e.key === 'ArrowRight') { sailV = Math.min(.36, sailV + .06); nudge(); } else autoAct(curT).catch(() => {}); }
  });

  let tapResolve = null;
  boatHit.addEventListener('click', () => { if (tapResolve) { const r = tapResolve; tapResolve = null; r(); } });
  giftHit.addEventListener('click', () => { if (tapResolve) { const r = tapResolve; tapResolve = null; r(); } });

  // ── Позы Принца: смена быстрая и под искры (правило 02.12) ──
  function setPose(k, sparks = true) {
    prince.dataset.pose = k;
    if (sparks) burst(pr.x + pr.jx + ph * .05, pr.y + pr.jy - ph * .45, 10, ph * .35, 'candy');
  }
  // прыжок по дуге из точки в точку
  async function jump(toX, toY, t, dur = 750) {
    const fx0 = pr.x + pr.jx, fy0 = pr.y + pr.jy;
    pr.x = fx0; pr.y = fy0; pr.jx = pr.jy = 0;
    tone(330, .18, .03, 'triangle'); tone(495, .2, .025, 'triangle', .08);
    await tween(dur, p => {
      pr.x = fx0 + (toX - fx0) * p;
      pr.y = fy0 + (toY - fy0) * p - Math.sin(p * Math.PI) * ph * .32;
    }, t, x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
  }

  // ── Сброс ──
  let seenProgramme = false;
  const startPressed = new Promise(res => $('startBtn').addEventListener('click', res, { once: true }));
  function reset() {
    run++; clearTimeout(idleTimer);
    state.phase = 'room'; mode = '';
    stage.classList.remove('shown', 'open', 'acting', 'sailing', 'gate-open');
    stage.classList.add('instant'); requestAnimationFrame(() => stage.classList.remove('instant'));
    cam.p = 0; sailV = 0; sailing = false; noteAcc = 0; noteI = 0; meltNote = 0;
    Object.assign(boat, { s: .32, afloat: 0, rock: 0 });
    Object.assign(pr, { inBoat: false, jx: 0, jy: 0 });
    Object.assign(rv, { vis: 0, level: 1, melt: 0, guide: 0, sugar: 0 });
    meltCols.fill(0); if (mctx) { mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.clearRect(0, 0, mask.width, mask.height); }
    ripples.length = bubbles.length = parts.length = fish.length = rockets.length = 0;
    boatEl.className = 'boat'; prince.className = 'prince'; prince.dataset.pose = 'stand';
    gift.className = 'gift floor'; giftImg.src = 'assets/gift_closed.webp'; gift.style.transform = '';
    giftHit.hidden = true; boatHit.hidden = true;
    world.querySelectorAll('.spark, .ring, .orb').forEach(n => n.remove());
    snow.n = 0; flash.style.opacity = 0; showMe.hidden = true;
    reward.hidden = true; hideHint();
    $('giftModal').classList.remove('in'); $('giftModal').hidden = true;
    actResolve = tapResolve = null; down = null;
    if (W) { boat.x = X().boatStart * W; boat.y = boatRestY(); pr.x = X().prStart * W; pr.y = floorY; }
  }

  // ── Спектакль ──
  async function play() {
    reset(); const t = run; curT = t;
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

      // 1. Занавес: тот же зимний лес, где вчера танцевала Снежинка. Принц стоит в снегу, рядом поблёскивает скорлупка
      stage.classList.add('shown'); snow.n = 90; boatEl.classList.add('shine');
      const r = stage.getBoundingClientRect();
      if (r.bottom > innerHeight || r.top < 0) stage.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      await wait(500, t);
      stage.classList.add('open');
      [440, 523.25, 698.46, 880].forEach((f, i) => celesta(f, i * .22, .035));
      await wait(1900, t);

      // 2. Коснуться скорлупки ореха Кракатук — она вырастает в лодку
      state.phase = 'shell';
      showHint(coarse ? 'Коснись сахарного кораблика' : 'Нажми на сахарный кораблик', portrait() ? W / 2 : boat.x, portrait() ? H * 0.1 : boat.y - bh * .9);   // 11.12: на телефоне наверху, не на героине
      boatHit.hidden = false; nudge();
      await new Promise(res => { tapResolve = res; actResolve = res; });
      actResolve = null; clearTimeout(idleTimer); showMe.hidden = true;
      boatHit.hidden = true; hideHint(); boatEl.classList.remove('shine');
      [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => bell(f, i * .1, .04));
      ring(boat.x, boat.y, bw * .6); burst(boat.x, boat.y - bh * .1, 22, bw * .5);
      const y0 = boat.y;
      await tween(1100, p => { boat.s = .32 + .68 * p; boat.rock = Math.sin(p * Math.PI * 3) * 6 * (1 - p); }, t, x => 1 - Math.pow(1 - x, 3) * Math.cos(x * 4));
      boat.s = 1; boat.rock = 0; boat.y = y0;
      boatEl.classList.add('lit'); bell(1567.98, 0, .04);
      await wait(400, t);
      // Принц запрыгивает в лодку
      const inX = boat.x - bw * .03, inY = boat.y + bh * .26;
      await jump(inX, inY, t, 800);
      pr.inBoat = true; prince.classList.add('in-boat'); pr.jx = pr.jy = 0;
      boat.rock = -3; tween(600, p => { boat.rock = -3 * (1 - p); }, t).catch(() => {});
      tone(180, .2, .04, 'triangle');
      await wait(500, t);

      // 3. Провести пальцем по снегу — снег тает в Лимонадную реку
      state.phase = 'melt'; mode = 'melt'; rv.vis = 1;
      await tween(600, p => { rv.guide = p; }, t);
      showHint(coarse ? 'Проведи пальцем по снегу: растопи реку' : 'Проведи мышью по снегу: растопи реку', W / 2, H * .24);
      stage.classList.add('acting'); nudge();
      await new Promise(res => { actResolve = res; });
      stage.classList.remove('acting'); hideHint(); down = null; mode = '';
      // остальное тает само, лодка всплывает
      [698.46, 880, 1046.5, 1396.91].forEach((f, i) => celesta(f, i * .12, .035));
      noise(1.2, .03, 600, 2400, 0, .6);
      const yRest = boat.y, yFloat = boatFloatY();
      await tween(1200, p => { rv.melt = p; rv.guide = Math.min(rv.guide, 1 - p); boat.y = yRest + (yFloat - yRest) * p; boat.afloat = p; }, t);
      rv.melt = 1; boatEl.classList.add('afloat'); splash(.04);
      ripples.push({ wx: boat.x + camX(), y: boat.y + bh * .1, r: bw * .8, t0: performance.now(), dur: 1500 });
      await wait(500, t);

      // 4. Гнать волну пальцем — лодка плывёт в страну сладостей
      state.phase = 'sail'; mode = 'sail'; sailing = true;
      showHint(coarse ? 'Гони волну пальцем вправо — поплывём' : 'Гони волну мышью вправо — поплывём', W / 2, H * .24);
      stage.classList.add('sailing'); nudge();
      await new Promise(res => { actResolve = res; });
      stage.classList.remove('sailing'); hideHint(); down = null; mode = '';
      sailing = false;

      // 5. Причалили: лодка подходит к площади, река засахаривается, Принц выпрыгивает
      state.phase = 'arrive';
      const bx0 = boat.x;
      tween(1300, p => { boat.x = bx0 + (X().boatDock * W - bx0) * p; }, t, easeOut).catch(() => {});
      [523.25, 698.46, 880, 1046.5].forEach((f, i) => bell(f, i * .14, .04));
      await wait(900, t);
      // река становится сахаром и уходит, лодка встаёт на площадь
      const yF = boat.y, yR = boatRestY();
      for (let i = 0; i < 8; i++) burst(Math.random() * W, rTop + (H - rTop) * Math.random() * .5, 3, 30, 'candy');
      noise(1.4, .025, 3000, 6000, 0, .6, 'highpass');
      await tween(1400, p => { rv.sugar = p; rv.level = 1 - p; boat.afloat = 1 - p; boat.y = yF + (yR - yF) * p; }, t);
      rv.vis = 0; boatEl.classList.remove('afloat');
      ripples.length = 0;
      // выпрыгивает на площадь
      const fX = X().prFloor * W;
      pr.inBoat = false; prince.classList.remove('in-boat');
      const a0 = { x: boat.x - bw * .03, y: boat.y + bh * .26 }; pr.x = a0.x; pr.y = a0.y;
      await jump(fX, floorY, t, 800);
      pr.jx = pr.jy = 0; burst(fX, floorY, 8, 30, 'candy');
      // лодка снова становится маленькой скорлупкой ореха — не спорит с замком
      boatEl.classList.remove('lit');
      burst(boat.x, boat.y - bh * .1, 18, bw * .4); [1318.51, 1046.5, 783.99].forEach((f, i) => celesta(f, i * .09, .03));
      await tween(900, p => { boat.s = 1 - .72 * p; boat.rock = Math.sin(p * Math.PI * 2) * 4 * (1 - p); }, t, easeOut);
      boat.rock = 0;
      await wait(200, t);

      // 6. Ворота замка вспыхивают светом, сахарный салют, Принц кланяется
      stage.classList.add('gate-open'); fanfare(0);
      const gx = sweetsL + iw * GATE.x - camX(), gy = ih * GATE.y;
      await wait(500, t);
      [[-.28, .06], [.24, .02], [0, -.04]].forEach(([dx, dy], i) => setTimeout(() => { if (alive(t)) rocket(gx + dx * W, gy + H * .15, Math.max(H * .08, gy - H * (.18 - dy)), i + (i === 2 ? 1 : 0)); }, i * 450));
      await wait(1500, t);
      setPose('bow'); [523.25, 659.25, 783.99].forEach((f, i) => bell(f, i * .15, .04)); tone(87.31, 1.4, .04);
      await wait(1500, t);
      setPose('stand');
      await wait(400, t);

      // 7. Из ворот вылетает свет и становится подарком рядом с Принцем (не на нём)
      const giftX = fX + ph * .35 + gw * .5, giftY = floorY + ph * .004;
      const gh = gw * 311 / 332;
      gift.style.left = giftX - gw / 2 + 'px'; gift.style.top = giftY - gh + 'px';
      const orb = document.createElement('div'); orb.className = 'orb'; world.appendChild(orb);
      celesta(1046.5, 0, .035); celesta(1318.51, .15, .03); celesta(1567.98, .3, .03);
      await tween(1300, p => {
        const x = gx + (giftX - gx) * p, y = gy + (giftY - gh * .5 - gy) * p - Math.sin(p * Math.PI) * H * .12;
        orb.style.transform = `translate(${x}px, ${y}px)`;
        if (Math.random() < .5) burst(x, y, 1, 16, Math.random() < .5 ? 'pink' : '');
      }, t, ease);
      orb.remove();
      flash.style.setProperty('--fx', giftX / W * 100 + '%'); flash.style.setProperty('--fy', (giftY - gh * .5) / H * 100 + '%');
      tween(500, p => { flash.style.opacity = String(Math.sin(p * Math.PI) * .45); }, t, x => x).catch(() => {});
      gift.classList.add('on'); ring(giftX, giftY - gh * .5, gw, 800); burst(giftX, giftY - gh * .5, 20, gw, 'candy');
      bell(1567.98, 0, .05); bell(2093, .08, .04);
      gift.animate([{ transform: 'scale(.2)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: reduce ? 150 : 600, easing: 'cubic-bezier(.2,1.2,.3,1)' });
      await wait(500, t);
      setPose('reach');
      await wait(500, t);

      // 8. Коснуться подарка — коробка открывается, из неё вылетает окно с призом
      const gr = gift.getBoundingClientRect(), sr = stage.getBoundingClientRect();
      const hx = gr.left - sr.left + gr.width / 2, hy = gr.top - sr.top;
      if (portrait()) showHint('Коснись подарка', W / 2, H * 0.1);   // 11.12: на телефоне наверху, не на героине
      else showHint('Коснись подарка', Math.min(hx, W - 80), hy - 56);
      Object.assign(giftHit.style, { left: gr.left - sr.left - gr.width * .25 + 'px', top: hy - gr.height * .25 + 'px', width: gr.width * 1.5 + 'px', height: gr.height * 1.5 + 'px' });
      await new Promise(res => { tapResolve = res; giftHit.hidden = false; });
      hideHint(); giftHit.hidden = true;
      tone(220, .25, .06, 'triangle');
      giftImg.src = 'assets/gift_ajar.webp'; tone(520, .2, .04, 'triangle');
      await wait(380, t);
      giftImg.src = 'assets/gift_open.webp'; gift.classList.add('opened');
      [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => bell(f, i * .12, .05));
      const g2 = gift.getBoundingClientRect();
      burst(g2.left - sr.left + g2.width / 2, g2.top - sr.top + g2.height * .3, 26, 90, 'candy');
      await wait(650, t);

      // 9. Попап вылетает из коробки
      saveWord(); renderPhrase();
      reward.hidden = false;
      openGift(gift.getBoundingClientRect());
    } catch (e) { if (e !== 'stop') console.error(e); }
  }

  // ── Данные окна: для окна участницы меняются только они ──
  // Окно 20: подарок Алины — фон страны сладостей + пять промптов для нейросети (19.12).
  const STYLE = 'Стиль второго фото: тёплая сказочная иллюстрация, как старинная книжная гравюра, тонкие линии, мягкая штриховка, розово-золотая палитра.';
  const DAY = {
    date: 20, word: 'свет',
    gift: {
      title: 'Подарок дня: попади в страну сладостей',
      lead: 'Скачай фон дворца и загрузи его в нейросеть вместе со своим фото. Потом скопируй промпт: ты, ребёнок или питомец окажетесь в сказке.',
      how: 'В Алисе AI открой режим «Студия», в обычном чате не получится. Подойдут и Nano Banana, ChatGPT.',
      art: 'assets/sweets_bg_t.jpg', artAlt: 'Пустой зал дворца в стране сладостей',
      cta: { text: 'Скачать фон', href: 'assets/sweets_bg.jpg', download: 'Страна сладостей — фон.jpg' },
      prompts: [
        { name: 'Я в стране сладостей', text: 'Помести человека с первого фото во дворец сладостей со второго фото. Сохрани его лицо, причёску и черты точно как на фото. Он стоит в центре зала, в нарядном костюме из сказки «Щелкунчик», вокруг тёплый свет из окон дворца, кружится сахарная пудра. ' + STYLE + ' Вертикальный кадр 9:16.' },
        { name: 'Ребёнок плывёт на кораблике', text: 'Помести ребёнка с первого фото в страну сладостей со второго фото. Сохрани лицо ребёнка точно как на фото. Он сидит в маленькой сахарной лодочке с вафельным парусом и плывёт по розовой лимонадной реке к дворцу, держит леденец на палочке и улыбается. ' + STYLE + ' Вертикальный кадр 9:16.' },
        { name: 'Питомец — принц дворца', text: 'Помести питомца с первого фото во дворец сладостей со второго фото. Сохрани породу, окрас и мордочку точно как на фото. Питомец сидит на бархатной подушке на ступенях дворца, на нём маленькая золотая корона и синий бархатный камзол, рядом башня из макарон. ' + STYLE + ' Вертикальный кадр 9:16.' },
        { name: 'Семейный портрет у дворца', text: 'Помести всех людей с первого фото в страну сладостей со второго фото. Сохрани лицо каждого точно как на фото, никого не добавляй и не убирай. Они стоят вместе на мраморном полу перед дворцом, как на парадном портрете, в нарядной одежде из сказки «Щелкунчик», над дворцом салют из конфетти. ' + STYLE + ' Вертикальный кадр 4:5.' },
        { name: 'Новогодняя открытка', text: 'Сделай новогоднюю открытку: человек с первого фото выглядывает из-за огромного леденца на фоне дворца сладостей со второго фото. Сохрани лицо точно как на фото. Вокруг падает снег из сахарной пудры, в руках чашка какао с зефиром. Внизу оставь пустое место для подписи. ' + STYLE + ' Вертикальный кадр 9:16.' },
      ],
      tip: 'Вышло непохоже? Возьми фото, где лицо крупно и при дневном свете, и допиши в конце: «Лицо не меняй, возьми его с первого фото без изменений».',
    },
    from: { name: 'Алины Кругликовой', initials: 'АК', role: 'Делаю сайты и оформление ВК', link: 'https://vk.ru/club226666043', linkText: 'Посмотреть мои работы' },
  };

  // ── Попап подарка ──
  const modal = $('giftModal'), card = modal.querySelector('.modal-card');
  let lastFocus = null;
  // короткие предлоги и союзы не висят в конце строки
  const nb = s => (s || '').replace(/(^|[\s«(])([а-яёА-ЯЁ]{1,2})\s/g, '$1$2 ').replace(/(^|[\s«(])([а-яёА-ЯЁ]{1,2})\s/g, '$1$2 ');
  function fillGift() {
    const g = DAY.gift, f = DAY.from;
    $('giftTitle').textContent = nb(g.title); $('giftLead').textContent = nb(g.lead);
    $('giftArt').src = g.art; $('giftArt').alt = g.artAlt;
    $('fromName').textContent = f.name; $('giftBy').textContent = f.name; $('giftBy').href = f.link; { const av = $('fromAva'); av.textContent = ''; av.style.backgroundImage = 'url(../assets/' + (f.initials === 'АК' ? 'alina' : 'head_20') + '.webp)'; } $('fromRole').textContent = f.role;
    $('fromLink').href = f.link; $('fromLinkText').textContent = f.linkText;
    $('fromLink').hidden = f.link === g.cta.href;
    $('giftHow').textContent = nb(g.how);
    const c = $('giftCta'); c.textContent = g.cta.text; c.href = g.cta.href;
    if (g.cta.download) { c.setAttribute('download', g.cta.download); c.removeAttribute('target'); }
    else { c.removeAttribute('download'); c.target = '_blank'; c.rel = 'noopener'; }
    renderPrompts(g);
  }
  // промпты: строка «название — Скопировать», текст копируется целиком
  async function copyText(s) {
    try { await navigator.clipboard.writeText(s); return true; } catch {}
    const ta = document.createElement('textarea'); ta.value = s; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, s.length);
    let ok = false; try { ok = document.execCommand('copy'); } catch {} ta.remove(); return ok;
  }
  function renderPrompts(g) {
    const box = $('giftPrompts'), list = $('promptList');
    if (!g.prompts) { box.hidden = true; return; }
    box.hidden = false; $('promptTip').textContent = nb(g.tip);
    if (list.childElementCount) return;
    g.prompts.forEach((p, i) => {
      const li = document.createElement('li'); li.className = 'prompt';
      const name = document.createElement('span'); name.className = 'prompt-name'; name.textContent = nb(`${i + 1}. ${p.name}`);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'text-btn prompt-copy'; b.textContent = 'Скопировать';
      b.setAttribute('aria-label', `Скопировать промпт «${p.name}»`);
      b.addEventListener('click', async () => {
        const ok = await copyText(p.text);
        list.querySelectorAll('.prompt-copy').forEach(x => { x.textContent = 'Скопировать'; x.classList.remove('done'); });
        b.textContent = ok ? 'Скопировано ✓' : 'Не вышло'; b.classList.toggle('done', ok);
        if (ok) tone(880, .12, .03, 'triangle');
      });
      li.append(name, b); list.append(li);
    });
  }
  // from — прямоугольник коробки: окно вырастает из неё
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
  const ready = () => { measure(); reset(); renderPhrase(); requestAnimationFrame(frame); play(); };
  if (document.readyState === 'complete') ready(); else addEventListener('load', ready);
})();
