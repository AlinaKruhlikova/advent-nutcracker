// Адвент «Щелкунчик» — окно 19 декабря «Вальс снежных хлопьев».
// Логика: занавес → ночной зимний лес из вчерашнего окна, сбоку Принц →
// человек рисует пальцем по небу, рисунок отражается шестью лучами: растёт ледяная снежинка, у каждого своя,
// каждый штрих звучит нотой вальса, разгорается сияние → снежинка готова, звенит →
// рассыпается вихрем снега, из снега собирается коза-Снежинка → танцует вальс (покачивание, шаги, пируэт, поклон) → протягивает копыто:
// над ним маленькая снежинка человека, она превращается в подарок → коснуться подарка — вылетает окно с призом.
(() => {
  'use strict';

  // ── Окно загорается в свой день в 9:00 по Москве. Раньше — силуэт героя и таймер.
  //    Посмотреть заранее (участницам, Алине): добавить к адресу ?preview. Проверка дат: ?today=2026-12-19T10:00
  const DAY_OPEN = new Date('2026-12-19T09:00:00+03:00');
  const qs = new URLSearchParams(location.search);
  const nowT = qs.get('today') ? new Date(qs.get('today') + '+03:00') : new Date();
  if (nowT < DAY_OPEN && !qs.has('preview')) {
    const wrap = document.querySelector('.stage-wrap');
    document.getElementById('reward')?.remove();
    const left = () => { const s = Math.max(0, (DAY_OPEN - (qs.get('today') ? nowT : new Date())) / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return d ? `${d} д ${h} ч` : `${h} ч ${m} мин`; };
    wrap.innerHTML = `<div class="locked-card">
      <img class="lc-goat" src="../assets/goat_19.webp" alt="">
      <p class="lc-riddle">Двух одинаковых снежинок не&nbsp;бывает</p>
      <h2>Окно загорится 19&nbsp;декабря в&nbsp;9:00</h2>
      <p class="lc-timer">Осталось <b id="lcLeft">${left()}</b></p>
      <a class="btn" href="../">Ко всем окнам</a>
    </div>`;
    setInterval(() => { const el = document.getElementById('lcLeft'); if (el) el.textContent = left(); }, 30000);
    return;
  }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const $ = id => document.getElementById(id);
  const stage = $('stage'), world = $('world'), room = $('room'), flash = $('flash'), aurora = $('aurora');
  const hero = $('hero'), heroGlow = $('heroGlow'), sfWaltz = $('sfWaltz'), prince = $('prince'), mini = $('mini');
  const crystal = $('crystal'), cctx = crystal.getContext('2d');
  const gift = $('gift'), giftImg = $('giftImg'), giftHit = $('giftHit');
  const hint = $('hint'), showMe = $('showMe');
  const reward = $('reward'), replayBtn = $('replay'), soundBtn = $('sound');
  const snowfx = $('snowfx'), fctx = snowfx.getContext('2d');
  ['ajar', 'open'].forEach(k => { const i = new Image(); i.src = `assets/gift_${k}.webp`; });
  ['sf_reach', 'sf_stand', 'sf_bow'].forEach(k => { const i = new Image(); i.src = `assets/${k}.webp`; });

  // ── Размеры. Коза — 781 × 1000, копыта по центру на 96,75 % высоты. Принц — 667 × 1000 (середина 51,4 %, копыта 97,1 %) ──
  const IMG_W = 1150, IMG_H = 766, SF_AR = 781 / 1000, SF_FOOT = .9675;
  let W = 0, H = 0, floorY = 0, imgW = 0, imgH = 0, heroL = 0, heroT = 0, dpr = 1;
  const C = { x: 0, y: 0 }; let R = 100;                     // центр и радиус снежинки на небе
  const portrait = () => H > W;
  const heroX = () => portrait() ? 0.68 : 0.56;   // 11.12: на телефоне правее — слева в полный рост стоит Принц
  function measure() {
    const r = stage.getBoundingClientRect();
    W = r.width; H = r.height;
    const sc = Math.max(W / IMG_W, H / IMG_H);
    Object.assign(room.style, { left: (W - IMG_W * sc) * 0.5 + 'px', top: '0px', width: IMG_W * sc + 'px', height: IMG_H * sc + 'px' });
    const Hs = Math.min(H, W * 4 / 3);
    imgH = Hs * (portrait() ? 0.44 : 0.62); imgW = imgH * SF_AR;   // 11.12: на телефоне меньше — помещаются оба героя
    floorY = H * 0.07;
    heroL = heroX() * W - imgW * 0.5; heroT = H - floorY - imgH * SF_FOOT;
    Object.assign(hero.style, { left: heroL + 'px', top: heroT + 'px', width: imgW + 'px', height: imgH + 'px' });
    // 11.12: Принц — пара Снежинке, одного с ней роста (чуть выше) и на той же линии снега, а не маленький «вдали»
    const ph = imgH * 1.04, pw = ph * 0.667, px = (portrait() ? 0.25 : 0.19) * W;
    Object.assign(prince.style, { left: px - pw * 0.514 + 'px', top: H - floorY - ph * 0.971 + 'px', width: pw + 'px', height: ph + 'px' });
    // снежинка — в сиянии, левее луны (луна на фоне ≈ 61 % ширины, 11 % высоты)
    C.x = portrait() ? W * 0.44 : W * 0.42; C.y = portrait() ? H * 0.33 + 14 : H * 0.37;
    R = portrait() ? Math.min(W * 0.36, H * 0.25) : Math.min(W * 0.24, H * 0.28);
    dpr = Math.min(2, devicePixelRatio || 1);
    snowfx.width = Math.round(W * dpr); snowfx.height = Math.round(H * dpr); fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    crystal.width = Math.round(W * dpr); crystal.height = Math.round(H * dpr);
    buildIce();
  }

  // ── Снежинка человека. Всё хранится в долях радиуса, рисуется на отдельном холсте «лёд»:
  //    каждый штрих — 6 поворотов × отражение = 12 копий ──
  let ice = null, ictx = null, S = 0;
  const segs = [], branches = [], twinkles = [];
  // Сердцевина: свой узор у каждого — собирается случайно из шестиугольников, звёзд и веточек и растёт, пока человек рисует
  let core = [], coreI = 0, coreFill = 0;
  function makeCore() {
    core = []; coreI = 0; coreFill = 0;
    const rnd = (a, b) => a + Math.random() * (b - a), P = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
    const push = (x0, y0, x1, y1, w = .8) => core.push({ x: x0, y: y0, ang: Math.atan2(y1 - y0, x1 - x0), len: Math.hypot(x1 - x0, y1 - y0), w });
    const r1 = rnd(.07, .12), r2 = rnd(.18, .27), r3 = rnd(.32, .46), A60 = Math.PI / 3, A30 = Math.PI / 6;
    coreFill = r1;
    push(0, 0, r3, 0, 1.1);                                   // спица
    push(...P(r1, 0), ...P(r1, A60), .9);                     // шестиугольник в центре
    const kind = Math.floor(Math.random() * 3);               // второе кольцо: шестиугольник, звезда или лепестки
    if (kind === 0) push(...P(r2, 0), ...P(r2, A60));
    else if (kind === 1) push(...P(r2, 0), ...P(r2 * .58, A30));
    else push(...P(r1, 0), ...P(r2, A30));
    if (Math.random() < .7) push(...P(r1, A30), ...P(rnd(r2, r3), A30), .7);   // лучи между спицами
    const n = 1 + Math.floor(Math.random() * 3);              // веточки на спице
    for (let i = 0; i < n; i++) { const x = rnd(r1 * 1.3, r3 * .9), l = rnd(.04, .09); push(x, 0, x + l * Math.cos(A60), l * Math.sin(A60), .7); }
    if (Math.random() < .6) { const x = rnd(r2, r3), s = rnd(.02, .035); push(x - s, 0, x, s, .6); push(x, s, x + s, 0, .6); }   // ромбик-кристалл
    if (Math.random() < .5) { const r4 = rnd(r1 * .45, r1 * .75); push(...P(r4, 0), ...P(r4, A60), .6); }                     // крошечный шестиугольник
  }
  function fillHex(r) {
    const c = ictx; c.setTransform(R * dpr, 0, 0, R * dpr, S / 2, S / 2);
    c.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; k ? c.lineTo(r * Math.cos(a), r * Math.sin(a)) : c.moveTo(r, 0); } c.closePath();
    c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(180, 220, 255, .16)'; c.fill(); c.globalCompositeOperation = 'source-over';
  }
  // показать следующие части сердцевины (all — все сразу, с небольшим разбегом)
  function revealCore(upto, stagger = 0) {
    const now = performance.now();
    while (coreI < Math.min(upto, core.length)) {
      if (coreI === 0 && coreFill) fillHex(coreFill);
      branches.push({ ...core[coreI], t0: now + stagger * coreI, dur: 520, drawn: 0 }); coreI++;
    }
  }
  const cry = { vis: 0, rot: 0, spin: 0, sc: 1, glow: 0, guide: 0 };
  function buildIce() {
    S = Math.max(4, Math.ceil(R * 2.2 * dpr));
    ice = document.createElement('canvas'); ice.width = ice.height = S; ictx = ice.getContext('2d');
    ictx.lineCap = 'round'; ictx.lineJoin = 'round';
    // после поворота экрана перерисовать всё нарисованное
    segs.forEach(s => strokeSym([s], s.w));
    if (coreI && coreFill) fillHex(coreFill);
    branches.forEach(b => { if (b.drawn > 0) strokeSym([{ a: { x: b.x, y: b.y }, b: { x: b.x + Math.cos(b.ang) * b.len * b.drawn, y: b.y + Math.sin(b.ang) * b.len * b.drawn } }], b.w || .7); });
  }
  const SYM = []; for (let k = 0; k < 6; k++) for (const m of [1, -1]) SYM.push({ c: Math.cos(k * Math.PI / 3), s: Math.sin(k * Math.PI / 3), m });
  function strokeSym(list, w = 1) {
    const c = ictx; c.setTransform(R * dpr, 0, 0, R * dpr, S / 2, S / 2);
    c.beginPath();
    for (const sg of list) for (const t of SYM) {
      const ax = sg.a.x, ay = sg.a.y * t.m, bx = sg.b.x, by = sg.b.y * t.m;
      c.moveTo(ax * t.c - ay * t.s, ax * t.s + ay * t.c); c.lineTo(bx * t.c - by * t.s, bx * t.s + by * t.c);
    }
    c.globalCompositeOperation = 'lighter';
    c.lineWidth = .06 * w; c.strokeStyle = 'rgba(110, 170, 255, .06)'; c.stroke();
    c.lineWidth = .024 * w; c.strokeStyle = 'rgba(170, 215, 255, .26)'; c.stroke();
    c.globalCompositeOperation = 'source-over';
    c.lineWidth = .008 * w; c.strokeStyle = 'rgba(245, 252, 255, .95)'; c.stroke();
  }
  // перевод точки сцены в доли радиуса снежинки (с учётом её медленного вращения) и обратно
  function toLocal(p) {
    const x = (p.x - C.x) / (R * cry.sc), y = (p.y - C.y) / (R * cry.sc), c = Math.cos(-cry.rot), s = Math.sin(-cry.rot);
    let lx = x * c - y * s, ly = x * s + y * c; const d = Math.hypot(lx, ly);
    if (d > 1) { lx /= d; ly /= d; }
    return { x: lx, y: ly };
  }
  function fromLocal(q) {
    const c = Math.cos(cry.rot), s = Math.sin(cry.rot);
    return { x: C.x + (q.x * c - q.y * s) * R * cry.sc, y: C.y + (q.x * s + q.y * c) * R * cry.sc };
  }

  // ── Время ──
  let run = 0;
  const state = { phase: 'room' };
  const alive = t => t === run;
  const wait = (ms, t) => new Promise((res, rej) => setTimeout(() => alive(t) ? res() : rej('stop'), reduce ? Math.min(ms, 300) : ms));
  const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const easeOut = x => 1 - Math.pow(1 - x, 3);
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

  // ── Звук (синтез в браузере, без чужих записей). Мелодия вальса — своя, ре мажор, на три счёта ──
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
  // челеста: короткий звон с ярким призвуком
  const celesta = (f, when = 0, vol = .04) => { tone(f, 1.1, vol, 'sine', when); tone(f * 4.01, .25, vol * .25, 'sine', when); tone(f * 2, .5, vol * .2, 'triangle', when); };
  const MEL = [587.33, 739.99, 880, 987.77, 880, 739.99, 783.99, 987.77, 1174.66, 1108.73, 880, 659.25,
               739.99, 880, 1174.66, 1318.51, 1174.66, 987.77, 880, 783.99, 739.99, 659.25, 739.99, 587.33];
  const BASS = [146.83, 146.83, 196, 220, 146.83, 196, 220, 146.83];
  let noteI = 0;
  function playNote() {
    celesta(MEL[noteI % MEL.length]);
    if (noteI % 3 === 0) tone(BASS[Math.floor(noteI / 3) % BASS.length], .9, .035, 'sine');
    noteI++;
  }
  // вальс на три счёта: бас и два аккорда
  function waltzBar(when, root, vol = .03) {
    tone(root / 2, .7, vol * 1.3, 'sine', when);
    [1, 1.26, 1.5].forEach(m => { tone(root * m, .35, vol * .45, 'triangle', when + .4); tone(root * m, .35, vol * .45, 'triangle', when + .8); });
  }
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
  function ring(x, y, r1, dur = 1100) {
    const el = document.createElement('div'); el.className = 'ring'; world.appendChild(el);
    el.animate([
      { left: x + 'px', top: y + 'px', width: '0px', height: '0px', transform: 'translate(-50%, -50%)', opacity: 1 },
      { left: x + 'px', top: y + 'px', width: r1 * 2 + 'px', height: r1 * 2 + 'px', transform: 'translate(-50%, -50%)', opacity: 0 }
    ], { duration: reduce ? 250 : dur, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' }).onfinish = () => el.remove();
  }

  // ── Снег: тихий снегопад + частицы, из которых собирается Снежинка ──
  const flakes = [];
  for (let i = 0; i < 160; i++) flakes.push({ size: .8 + Math.random() * 2.2, x: Math.random(), y: Math.random(), v: 14 + Math.random() * 34, ph: Math.random() * 6.3 });
  const snow = { n: 0 };
  let parts = [];        // { x, y, size, a } — вихрь вальса
  let lastT = performance.now();
  function drawSnow(now, dt) {
    fctx.clearRect(0, 0, W, H);
    if (!reduce) for (let i = 0; i < snow.n; i++) {
      const f = flakes[i];
      f.y += f.v * dt / H; f.ph += dt; f.x += Math.sin(f.ph) * 10 * dt / W;
      if (f.y > 1.02) { f.y = -.02; f.x = Math.random(); }
      fctx.globalAlpha = .4 + f.size / 6; fctx.fillStyle = '#fff';
      fctx.beginPath(); fctx.arc(f.x * W, f.y * H, f.size, 0, 6.283); fctx.fill();
    }
    if (parts.length) {
      fctx.fillStyle = '#fff'; fctx.shadowColor = 'rgba(170, 215, 255, .9)'; fctx.shadowBlur = 6;
      for (const p of parts) {
        if (p.a <= 0) continue;
        fctx.globalAlpha = p.a; fctx.beginPath(); fctx.arc(p.x, p.y, p.size, 0, 6.283); fctx.fill();
      }
      fctx.shadowBlur = 0;
    }
    fctx.globalAlpha = 1;
  }

  // ── Небо: снежинка, подсказка-лучи, мерцание ──
  function drawCrystal(now, dt) {
    cry.rot += cry.spin * dt;
    const c = cctx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, crystal.width, crystal.height);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (cry.guide > 0 && !reduce) {
      const pulse = .5 + .5 * Math.sin(now / 600);
      c.save(); c.translate(C.x, C.y); c.rotate(cry.rot);
      c.globalAlpha = cry.guide * (.22 + .18 * pulse); c.strokeStyle = '#DCEBFF'; c.lineWidth = 1.2; c.setLineDash([3, 7]);
      c.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; c.moveTo(Math.cos(a) * R * .12, Math.sin(a) * R * .12); c.lineTo(Math.cos(a) * R * .92, Math.sin(a) * R * .92); } c.stroke();
      c.setLineDash([]); c.restore();
    }
    if (cry.guide > 0 || cry.vis > 0) {
      const g = c.createRadialGradient(C.x, C.y, 0, C.x, C.y, R * (.2 + cry.glow * 1.1));
      g.addColorStop(0, `rgba(225, 240, 255, ${.5 * Math.max(cry.guide * .6, cry.glow)})`); g.addColorStop(1, 'rgba(180, 215, 255, 0)');
      c.fillStyle = g; c.beginPath(); c.arc(C.x, C.y, R * (.2 + cry.glow * 1.1), 0, 6.283); c.fill();
    }
    if (cry.vis > 0) {
      c.save(); c.globalAlpha = cry.vis; c.translate(C.x, C.y); c.rotate(cry.rot); c.scale(cry.sc, cry.sc);
      c.drawImage(ice, 0, 0, S, S, -S / 2 / dpr, -S / 2 / dpr, S / dpr, S / dpr); c.restore();
    }
    // мерцание: четырёхлучевые звёздочки на 12 копиях точки
    for (let i = twinkles.length - 1; i >= 0; i--) {
      const tw = twinkles[i], q = (now - tw.t0) / 700;
      if (q >= 1) { twinkles.splice(i, 1); continue; }
      const a = Math.sin(q * Math.PI) * cry.vis, s = R * .05 * (1 + q);
      c.globalAlpha = a; c.strokeStyle = '#fff'; c.lineWidth = 1.2;
      for (const t of SYM) {
        const x = tw.x, y = tw.y * t.m, p = fromLocal({ x: x * t.c - y * t.s, y: x * t.s + y * t.c });
        c.beginPath(); c.moveTo(p.x - s, p.y); c.lineTo(p.x + s, p.y); c.moveTo(p.x, p.y - s); c.lineTo(p.x, p.y + s); c.stroke();
      }
    }
    c.globalAlpha = 1;
  }
  // ветви растут сами от штриха, под 60°, как у настоящего кристалла
  function growBranches(now) {
    for (const b of branches) {
      if (b.drawn >= 1) continue;
      const f = Math.min(1, (now - b.t0) / b.dur); if (f <= b.drawn) continue;
      const a = { x: b.x + Math.cos(b.ang) * b.len * b.drawn, y: b.y + Math.sin(b.ang) * b.len * b.drawn };
      const e = { x: b.x + Math.cos(b.ang) * b.len * f, y: b.y + Math.sin(b.ang) * b.len * f };
      strokeSym([{ a, b: e }], b.w || .7); b.drawn = f;
    }
  }

  function frame(now) {
    const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
    drawSnow(now, dt); growBranches(now); drawCrystal(now, dt); placeHero(now);
    requestAnimationFrame(frame);
  }

  // ── Положение героев: пируэт Снежинки, дыхание Принца ──
  const pose = { sx: 1, y: 0, x: 0, rot: 0 };
  function placeHero(now) {
    const t = now / 1000;
    hero.style.transform = `translate(${pose.x}px, ${-pose.y}px) rotate(${pose.rot}deg) scale(${pose.sx}, 1)`;
    prince.style.transform = reduce ? '' : `scale(1, ${1 + Math.sin(t * 1.7) * .007})`;
  }

  // ── Рисование ──
  const TARGET = 2.1;            // сколько «радиусов» нужно провести, чтобы снежинка сложилась
  let drawn = 0, last = null, branchAcc = 0, noteAcc = 0;
  let actResolve = null, idleTimer = null, down = null, curT = 0;
  function nudge() { clearTimeout(idleTimer); idleTimer = setTimeout(() => { if (actResolve) showMe.hidden = false; }, 9000); }
  const done = () => { if (!actResolve) return; const r = actResolve; actResolve = null; clearTimeout(idleTimer); showMe.hidden = true; r(); };
  const stagePt = e => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const progress = () => Math.min(1, drawn / TARGET);

  function addPoint(p, start) {
    const q = toLocal(p);
    if (start || !last) { last = q; return; }
    const d = Math.hypot(q.x - last.x, q.y - last.y);
    if (d < .018) return;
    const sg = { a: last, b: q, w: 1 }; segs.push(sg); strokeSym([sg]);
    drawn += d; branchAcc += d; noteAcc += d;
    if (branchAcc > .15) {
      branchAcc = 0;
      const dir = Math.atan2(q.y - last.y, q.x - last.x), side = Math.random() < .5 ? 1 : -1;
      branches.push({ x: q.x, y: q.y, ang: dir + side * Math.PI / 3, len: .05 + Math.random() * .1, t0: performance.now(), dur: 420, drawn: 0 });
    }
    if (noteAcc > .11) { noteAcc = 0; playNote(); twinkles.push({ x: q.x, y: q.y, t0: performance.now() }); }
    last = q;
    const pr = progress();
    aurora.style.opacity = String(pr * .8);
    cry.guide = Math.max(0, 1 - pr * 4);
    if (pr > .06) hideHint();
    nudge();
    revealCore(Math.floor(.02 + pr / .8 * core.length) + 1);
    if (pr >= 1) done();
  }

  stage.addEventListener('pointerdown', e => {
    if (!actResolve || e.target.closest('.show-me, .sound, .btn, .hotspot')) return;
    audio(); down = e.pointerId;
    try { stage.setPointerCapture(e.pointerId); } catch {}
    addPoint(stagePt(e), true);
  });
  stage.addEventListener('pointermove', e => { if (actResolve && down === e.pointerId) addPoint(stagePt(e)); });
  const up = e => { if (down === e.pointerId) { down = null; last = null; } };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  if (qs.has('debug')) window.__adv = () => ({ phase: state.phase, drawn, segs: segs.length, branches: branches.length, C: { ...C }, R, sr: stage.getBoundingClientRect().toJSON() });

  // «Помочь» и клавиатура: рисует красивую снежинку сам
  const AUTO = [
    [[.04, 0], [.97, 0]],
    [[.3, 0], [.47, .2]], [[.56, 0], [.72, .17]], [[.78, 0], [.88, .09]],
    [[.16, 0], [.08, .14]],
    [[.4, .1], [.44, .3]],
  ];
  async function autoAct(t) {
    showMe.hidden = true; hideHint(); down = null;
    for (const [a, b] of AUTO) {
      if (!actResolve) break;
      last = null; addPoint(fromLocal({ x: a[0], y: a[1] }), true);
      await tween(380, q => { if (actResolve) addPoint(fromLocal({ x: a[0] + (b[0] - a[0]) * q, y: a[1] + (b[1] - a[1]) * q })); }, t, x => x);
    }
    last = null; done();
  }
  showMe.addEventListener('click', () => { if (actResolve) autoAct(curT).catch(() => {}); });
  addEventListener('keydown', e => { if (actResolve && ['Enter', ' '].includes(e.key) && !e.target.closest?.('button, a')) { e.preventDefault(); autoAct(curT).catch(() => {}); } });

  let giftResolve = null;
  giftHit.addEventListener('click', () => { if (giftResolve) { const r = giftResolve; giftResolve = null; r(); } });

  // ── Точки: снежинка → снег, силуэт Снежинки → куда снег слетается ──
  function sampleIce(max) {
    let d; try { d = ictx.getImageData(0, 0, S, S).data; } catch { return []; }
    const step = Math.max(1, Math.floor(S / 110)), pts = [];
    for (let y = 0; y < S; y += step) for (let x = 0; x < S; x += step) if (d[(y * S + x) * 4 + 3] > 90) pts.push(fromLocal({ x: (x - S / 2) / (R * dpr), y: (y - S / 2) / (R * dpr) }));
    for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
    return pts.slice(0, max);
  }
  function sampleFigure(max) {
    const cw = Math.max(2, Math.round(imgW)), ch = Math.max(2, Math.round(imgH));
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    const c = cv.getContext('2d'); c.drawImage(sfWaltz, 0, 0, cw, ch);
    let d; try { d = c.getImageData(0, 0, cw, ch).data; } catch { return []; }
    const step = Math.max(2, Math.floor(cw / 45)), pts = [];
    for (let y = 0; y < ch; y += step) for (let x = 0; x < cw; x += step) if (d[(y * cw + x) * 4 + 3] > 120) pts.push({ x: heroL + x, y: heroT + y });
    for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
    return pts.slice(0, max);
  }

  // ── Сброс ──
  let seenProgramme = false;
  const startPressed = new Promise(res => $('startBtn').addEventListener('click', res, { once: true }));
  function reset() {
    run++; clearTimeout(idleTimer);
    state.phase = 'room';
    stage.classList.remove('shown', 'open', 'acting');
    stage.classList.add('instant'); requestAnimationFrame(() => stage.classList.remove('instant'));
    hero.className = 'hero'; mini.getAnimations().forEach(a => a.cancel());
    heroGlow.style.opacity = ''; Object.assign(pose, { sx: 1, y: 0, x: 0, rot: 0 }); hero.dataset.pose = 'waltz';
    segs.length = 0; branches.length = 0; twinkles.length = 0; parts = []; core = []; coreI = 0; coreFill = 0;
    Object.assign(cry, { vis: 0, rot: 0, spin: 0, sc: 1, glow: 0, guide: 0 });
    drawn = 0; last = null; branchAcc = noteAcc = 0; noteI = 0;
    if (W) buildIce();
    aurora.style.opacity = 0;
    gift.classList.remove('opened'); giftImg.src = 'assets/gift_closed.webp'; giftHit.hidden = true;
    world.querySelectorAll('.spark, .ring').forEach(n => n.remove());
    snow.n = 0; flash.style.opacity = 0; showMe.hidden = true;
    reward.hidden = true; hideHint();
    $('giftModal').classList.remove('in'); $('giftModal').hidden = true;
    actResolve = giftResolve = null; down = null;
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

      // 1. Занавес раскрывается: тот же зимний лес, где вчера Щелкунчик стал Принцем. Тихо падает снег
      stage.classList.add('shown'); snow.n = 90;
      const r = stage.getBoundingClientRect();
      if (r.bottom > innerHeight || r.top < 0) stage.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      await wait(500, t);
      stage.classList.add('open');
      [587.33, 739.99, 880, 1174.66].forEach((f, i) => celesta(f, i * .22, .035));
      await wait(2000, t);

      // 2. Небо ждёт: шесть лучей-подсказок. Человек рисует — рисунок повторяется шесть раз, растёт ледяная снежинка
      state.phase = 'draw'; cry.vis = 1; cry.spin = .05; makeCore();
      await tween(700, p => { cry.guide = p; }, t);
      showHint(coarse ? 'Нарисуй пальцем снежинку на небе' : 'Нарисуй мышью снежинку на небе', C.x, portrait() ? 48 : Math.min(H * .86, C.y + R + 36));   // 11.12: на телефоне — наверху, не на героях
      stage.classList.add('acting'); nudge();
      await new Promise(res => { actResolve = res; });
      stage.classList.remove('acting'); hideHint(); down = null; last = null;

      // 3. Снежинка готова: звенит, вспыхивает кольцом, медленно поворачивается
      state.phase = 'complete'; cry.guide = 0; revealCore(core.length, 90);
      ring(C.x, C.y, R * 1.5); [1174.66, 1479.98, 1760, 2349.3].forEach((f, i) => bell(f, i * .09, .045));
      await tween(1300, p => { cry.sc = 1 + .1 * p; cry.glow = p; cry.spin = .05 + p * .5; aurora.style.opacity = String(.8 + p * .2); }, t, easeOut);
      showHint('Двух одинаковых снежинок не бывает. Эта — твоя', W / 2, portrait() ? 48 : Math.min(H * .86, C.y + R * 1.15 + 36));
      await wait(1900, t);
      hideHint();

      // 4. Снежинка рассыпается снегом, снег кружится в вальсе и собирается в козу-Снежинку
      state.phase = 'waltz';
      const from = reduce ? [] : sampleIce(1100), to = reduce ? [] : sampleFigure(1100);
      // если штрихов мало — добираем снег вокруг снежинки
      while (!reduce && from.length && from.length < 1100) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * R; from.push({ x: C.x + Math.cos(a) * d, y: C.y + Math.sin(a) * d }); }
      parts = from.map((p, i) => {
        const tg = to.length ? to[i % to.length] : { x: C.x, y: C.y };
        return { x: p.x, y: p.y, sx: p.x, sy: p.y, a0: Math.atan2(p.y - C.y, p.x - C.x), r0: Math.hypot(p.x - C.x, p.y - C.y), tx: tg.x, ty: tg.y, size: 1 + Math.random() * 1.8, a: 1, dir: Math.random() < .85 ? 1 : -1 };
      });
      noise(3.2, .045, 500, 2600, 0, .7);
      waltzBar(0, 293.66); waltzBar(1.2, 392); waltzBar(2.4, 440);
      flash.style.setProperty('--fx', C.x / W * 100 + '%'); flash.style.setProperty('--fy', C.y / H * 100 + '%');
      tween(500, p => { flash.style.opacity = String(Math.sin(p * Math.PI) * .5); }, t, x => x).catch(() => {});
      // вихрь: снег кружится вокруг центра снежинки
      const ends = [];
      await tween(1500, p => {
        cry.vis = Math.max(0, 1 - p * 4); cry.glow = 1 - p;
        for (const q of parts) {
          const ang = q.a0 + q.dir * p * Math.PI * 2.2, rr = q.r0 * (1 + .55 * Math.sin(p * Math.PI)) + R * .15 * p;
          q.x = C.x + Math.cos(ang) * rr; q.y = C.y + Math.sin(ang) * rr * .8;
        }
      }, t, x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
      parts.forEach(q => ends.push({ x: q.x, y: q.y }));
      // снег слетается по силуэту
      await tween(1500, p => {
        parts.forEach((q, i) => {
          const e = ends[i], sw = Math.sin(p * Math.PI) * R * .25 * q.dir;
          q.x = e.x + (q.tx - e.x) * p + sw * (q.ty - e.y) / (R * 3 + 1) * .3;
          q.y = e.y + (q.ty - e.y) * p - Math.sin(p * Math.PI) * R * .12;
        });
      }, t, ease);
      // она появляется из снега
      hero.dataset.pose = 'waltz'; hero.classList.add('fadein', 'born'); heroGlow.style.opacity = .9;
      [587.33, 880, 1174.66, 1479.98, 1760].forEach((f, i) => bell(f, i * .08, .04));
      burst(heroL + imgW * .5, heroT + imgH * .45, 24, imgW * .7, 'ice');
      await tween(700, p => { parts.forEach(q => { q.a = 1 - p; q.y += .3; }); }, t, x => x);
      parts = []; hero.classList.remove('fadein');

      // 5. Танец — вальс на три счёта. Позы меняются на повороте или под искры
      const BAR = reduce ? 300 : 1350, A = imgW * (portrait() ? .22 : .35), hop = imgH * .035;
      const footX = () => heroL + imgW * .5 + pose.x;
      const setPose = k => { hero.dataset.pose = k; burst(footX(), heroT + imgH * .5, 8, imgW * .4, 'ice'); };
      const trail = () => { if (Math.random() < .3) burst(footX() + (Math.random() - .5) * imgW * .4, heroT + imgH * (.75 + Math.random() * .2), 1, 30, 'ice'); };
      const beats = (p, n = 3) => Math.abs(Math.sin(p * Math.PI * n));
      // такт 1: покачивается и поднимается на носочки
      waltzBar(0, 293.66);
      await tween(BAR, p => { pose.rot = Math.sin(p * Math.PI * 2) * 5; pose.y = beats(p) * hop * .6; trail(); }, t, x => x);
      // такт 2: скользит вправо
      setPose('stand'); waltzBar(0, 392);
      await tween(BAR, p => { pose.x = A * ease(p); pose.y = beats(p) * hop; pose.rot = 3 * Math.sin(p * Math.PI); trail(); }, t, x => x);
      // такт 3: разворачивается и скользит влево
      setPose('waltz'); pose.sx = -1; waltzBar(0, 440);
      await tween(BAR * 1.3, p => { pose.x = A - 2 * A * ease(p); pose.y = beats(p, 4) * hop; pose.rot = -3 * Math.sin(p * Math.PI); trail(); }, t, x => x);
      // такт 4: возвращается в центр
      setPose('stand'); pose.sx = 1; waltzBar(0, 293.66);
      await tween(BAR, p => { pose.x = -A * (1 - ease(p)); pose.y = beats(p) * hop; trail(); }, t, x => x);
      Object.assign(pose, { x: 0, y: 0, rot: 0 });
      // такты 5–6: пируэт, два оборота, за ней вьётся снег
      setPose('waltz'); waltzBar(0, 293.66); waltzBar(BAR / 1000, 369.99);
      await tween(BAR * 1.6, p => {
        pose.sx = Math.cos(p * Math.PI * 3); pose.y = Math.sin(p * Math.PI) * hop * 1.3;   // 11.12: полтора оборота — заканчивает лицом к Принцу
        if (Math.random() < .35) burst(footX() + imgW * (Math.random() - .5) * .6, heroT + imgH * (.3 + Math.random() * .6), 2, 40, 'ice');
      }, t, ease);
      Object.assign(pose, { sx: -1, y: 0 });   // 11.12: поклон и подарок — к Принцу (он слева)
      // такт 7: поклон Принцу
      setPose('bow'); [587.33, 739.99, 880].forEach((f, i) => bell(f, i * .15, .04)); tone(146.83, 1.4, .04);
      await wait(BAR + 400, t);
      // выпрямляется и протягивает копыто
      setPose('reach');
      heroGlow.style.opacity = .45;
      await wait(400, t);
      // 6. Над копытом — маленькая снежинка, которую нарисовал человек. Она вспыхивает и становится подарком
      const md = Math.min(2, devicePixelRatio || 1);
      mini.width = Math.max(2, Math.round(mini.offsetWidth * md)); mini.height = mini.width;
      const mc = mini.getContext('2d'); mc.clearRect(0, 0, mini.width, mini.height); mc.globalCompositeOperation = 'lighter'; mc.drawImage(ice, 0, 0, mini.width, mini.height); mc.drawImage(ice, 0, 0, mini.width, mini.height);
      celesta(1174.66, 0, .04); celesta(1479.98, .15, .035); celesta(1760, .3, .03);
      await mini.animate([
        { transform: 'translate(-50%, -60%) scale(0) rotate(0deg)', opacity: 0 },
        { transform: 'translate(-50%, -110%) scale(1) rotate(150deg)', opacity: 1 }
      ], { duration: reduce ? 200 : 1100, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' }).finished;
      if (!alive(t)) return;
      await wait(500, t);
      const m2 = mini.getBoundingClientRect(), sr0 = stage.getBoundingClientRect();
      const mx = m2.left - sr0.left + m2.width / 2, my = m2.top - sr0.top + m2.height / 2;
      bell(1567.98, 0, .05); bell(2093, .08, .04);
      flash.style.setProperty('--fx', mx / W * 100 + '%'); flash.style.setProperty('--fy', my / H * 100 + '%');
      mini.animate([
        { transform: 'translate(-50%, -110%) scale(1) rotate(150deg)', opacity: 1 },
        { transform: 'translate(-50%, -60%) scale(.2) rotate(300deg)', opacity: 0 }
      ], { duration: reduce ? 150 : 450, easing: 'ease-in', fill: 'forwards' });
      hero.classList.add('gifted'); ring(mx, my, imgW * .35, 800); burst(mx, my, 20, 70, 'ice');
      await tween(600, p => { flash.style.opacity = String(Math.sin(p * Math.PI) * .45); }, t, x => x);
      await wait(400, t);

      // 7. Коснуться подарка — коробка открывается, из неё вылетает окно с призом
      const gr = gift.getBoundingClientRect(), sr = stage.getBoundingClientRect();
      const gx = gr.left - sr.left + gr.width / 2, gy = gr.top - sr.top;
      if (portrait()) showHint('Коснись подарка', W / 2, 48);   // 11.12: на телефоне — наверху, не на героях
      else showHint('Коснись подарка', gx, gy - 56);
      Object.assign(giftHit.style, { left: gr.left - sr.left - gr.width * .25 + 'px', top: gy - gr.height * .25 + 'px', width: gr.width * 1.5 + 'px', height: gr.height * 1.5 + 'px' });
      await new Promise(res => { giftResolve = res; giftHit.hidden = false; });
      hideHint(); giftHit.hidden = true;
      tone(220, .25, .06, 'triangle');
      giftImg.src = 'assets/gift_ajar.webp'; tone(520, .2, .04, 'triangle');
      await wait(380, t);
      giftImg.src = 'assets/gift_open.webp'; gift.classList.add('opened');
      [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => bell(f, i * .12, .05));
      const g2 = gift.getBoundingClientRect();
      burst(g2.left - sr.left + g2.width / 2, g2.top - sr.top + g2.height * .3, 26, 90, 'ice');
      await wait(650, t);

      // 8. Попап вылетает из коробки
      saveWord(); renderPhrase();
      reward.hidden = false;
      openGift(gift.getBoundingClientRect());
    } catch (e) { if (e !== 'stop') console.error(e); }
  }

  // ── Данные окна: для окна участницы меняются только они ──
  // Окно груминг-студии PetLove (vk.ru/petlove51): скидка 10 % на первое посещение (Алина 09.12). Срок — не назван.
  // Картинка подарка — пока сцена окна; пришлют фото питомцев — заменить assets/wallpaper_thumb.jpg.
  const DAY = {
    date: 19, word: 'зажигает',
    gift: {
      title: 'Подарок дня: скидка 10 % на груминг', lead: 'На первое посещение студии.', how: 'и пришли слово дня',
      art: 'assets/wallpaper_thumb.jpg', artAlt: 'Коза-Снежинка танцует вальс в зимнем лесу',
      cta: { text: 'Написать в PetLove', href: 'https://vk.ru/petlove51' },
    },
    from: { name: 'груминг-студии PetLove', initials: 'PL', role: 'Груминг в Мурманске', link: 'https://vk.ru/petlove51', linkText: 'Посмотреть студию' },
  };

  // ── Попап подарка ──
  const modal = $('giftModal'), card = modal.querySelector('.modal-card');
  let lastFocus = null;
  function fillGift() {
    const g = DAY.gift, f = DAY.from;
    $('giftTitle').textContent = g.title; $('giftLead').textContent = g.lead;
    $('giftArt').src = g.art; $('giftArt').alt = g.artAlt;
    $('fromName').textContent = f.name; $('giftBy').textContent = f.name; $('giftBy').href = f.link; { const av = $('fromAva'); av.textContent = ''; av.style.backgroundImage = 'url(../assets/' + (f.initials === 'АК' ? 'alina' : 'head_19') + '.webp)'; } $('fromRole').textContent = f.role;
    $('fromLink').href = f.link; $('fromLinkText').textContent = f.linkText;
    $('fromLink').hidden = f.link === g.cta.href;
    $('giftHow').textContent = g.how || '';
    const c = $('giftCta'); c.textContent = g.cta.text; c.href = g.cta.href;
    if (g.cta.download) { c.setAttribute('download', g.cta.download); c.removeAttribute('target'); }
    else { c.removeAttribute('download'); c.target = '_blank'; c.rel = 'noopener'; }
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
  requestAnimationFrame(frame);
  const ready = () => { measure(); renderPhrase(); play(); };
  if (document.readyState === 'complete') ready(); else addEventListener('load', ready);
})();
