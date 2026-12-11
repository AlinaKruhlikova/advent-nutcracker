// Адвент «Щелкунчик» — окно 18 декабря «Превращение».
// Логика: занавес → Щелкунчик стоит в комнате битвы с орехом в зубах, уже деревянный (заколдован в конце окна 17, 09.12) →
// поднимается метель, человек раскручивает её пальцем по кругу → метель уносит его в зимний лес →
// по деревянной скорлупе там, где ведёт палец, бегут золотые трещины → скорлупа рассыпается →
// Принц с подарком в руках → коснуться подарка — он открывается, и из него вылетает окно с призом.
(() => {
  'use strict';

  // ── Окно загорается в свой день в 9:00 по Москве. Раньше — силуэт героя и таймер.
  //    Посмотреть заранее (участницам, Алине): добавить к адресу ?preview. Проверка дат: ?today=2026-12-18T10:00
  const DAY_OPEN = new Date('2026-12-18T09:00:00+03:00');
  const qs = new URLSearchParams(location.search);
  const nowT = qs.get('today') ? new Date(qs.get('today') + '+03:00') : new Date();
  if (nowT < DAY_OPEN && !qs.has('preview')) {
    const wrap = document.querySelector('.stage-wrap');
    document.getElementById('reward')?.remove();
    const left = () => { const s = Math.max(0, (DAY_OPEN - (qs.get('today') ? nowT : new Date())) / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return d ? `${d} д ${h} ч` : `${h} ч ${m} мин`; };
    wrap.innerHTML = `<div class="locked-card">
      <img class="lc-goat" src="../assets/goat_18.webp" alt="">
      <p class="lc-riddle">Деревянный станет живым</p>
      <h2>Окно загорится 18&nbsp;декабря в&nbsp;9:00</h2>
      <p class="lc-timer">Осталось <b id="lcLeft">${left()}</b></p>
      <a class="btn" href="../">Ко всем окнам</a>
    </div>`;
    setInterval(() => { const el = document.getElementById('lcLeft'); if (el) el.textContent = left(); }, 30000);
    return;
  }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const $ = id => document.getElementById(id);
  const stage = $('stage'), world = $('world'), room = $('room'), flash = $('flash'), veil = $('veil');
  const hero = $('hero'), heroNc = $('heroNc'), heroPr = $('heroPr'), heroGlow = $('heroGlow'), nut = $('nut');
  const shell = $('shell'), shctx = shell.getContext('2d'), cracks = $('cracks'), crctx = cracks.getContext('2d');
  const gift = $('gift'), giftImg = $('giftImg'), giftHit = $('giftHit');
  const hint = $('hint'), showMe = $('showMe');
  const reward = $('reward'), replayBtn = $('replay'), soundBtn = $('sound');
  const snowfx = $('snowfx'), fctx = snowfx.getContext('2d');
  ['ajar', 'open'].forEach(k => { const i = new Image(); i.src = `assets/gift_${k}.webp`; });
  const statueImg = new Image(); statueImg.src = 'assets/nc_statue.webp';
  statueImg.onload = () => { if (W && state.phase !== 'prince') buildWood(); };

  // ── Размеры. Рисунки «стоит» (Щелкунчик 28 и Принц 43) — 667 × 1000, один масштаб:
  //    середина фигуры — 51,4 % ширины, копыта — 97,1 % высоты ──
  const IMG_W = 1150, IMG_H = 766, FIG_CX = 343 / 667, FIG_FOOT = 971 / 1000;
  let W = 0, H = 0, floorY = 0, imgW = 0, imgH = 0, heroL = 0, heroT = 0, dpr = 1;
  const portrait = () => H > W;
  const heroX = () => portrait() ? 0.5 : 0.46;
  function measure() {
    const r = stage.getBoundingClientRect();
    W = r.width; H = r.height;
    const sc = Math.max(W / IMG_W, H / IMG_H);
    Object.assign(room.style, { left: (W - IMG_W * sc) * 0.5 + 'px', top: '0px', width: IMG_W * sc + 'px', height: IMG_H * sc + 'px' });
    const Hs = Math.min(H, W * 4 / 3);
    imgH = Hs * (portrait() ? 0.52 : 0.62); imgW = imgH * 667 / 1000;
    floorY = H * 0.085;
    heroL = heroX() * W - imgW * FIG_CX; heroT = H - floorY - imgH * FIG_FOOT;
    Object.assign(hero.style, { left: heroL + 'px', top: heroT + 'px', width: imgW + 'px', height: imgH + 'px' });
    dpr = Math.min(2, devicePixelRatio || 1);
    snowfx.width = Math.round(W * dpr); snowfx.height = Math.round(H * dpr); fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (state.phase !== 'prince') buildWood();
  }

  // ── Деревянный Щелкунчик: рисунок 28, перекрашенный в лакированное дерево, с волокнами и бликом ──
  let wood = null, alpha = null;   // холст дерева (в пикселях экрана × dpr) и маска непрозрачности
  function buildWood() {
    const cw = Math.max(2, Math.round(imgW * dpr)), ch = Math.max(2, Math.round(imgH * dpr));
    wood = document.createElement('canvas'); wood.width = cw; wood.height = ch;
    const c = wood.getContext('2d');
    // 09.12: скорлупа — готовая деревянная фигурка из окна 17 (подставка на полу, середина фигуры на месте Щелкунчика)
    const st = statueImg.complete && statueImg.naturalWidth;
    if (st) { const hs = ch * .95, ws = hs * 342 / 900; c.drawImage(statueImg, cw * FIG_CX - ws * .478, ch * .971 - hs, ws, hs); }
    else c.drawImage(heroNc, 0, 0, cw, ch);
    let data; try { data = c.getImageData(0, 0, cw, ch); } catch { data = null; }
    if (data && st) { const d = data.data; alpha = new Uint8Array(cw * ch); for (let i = 3, k = 0; i < d.length; i += 4, k++) alpha[k] = d[i]; }
    if (data && !st) {
      const d = data.data; alpha = new Uint8Array(cw * ch);
      for (let i = 0, k = 0; i < d.length; i += 4, k++) {
        alpha[k] = d[i + 3];
        const l = (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) / 255, red = d[i] > d[i + 1] * 1.6;
        const v = Math.pow(l, 0.85);
        // дерево: от тёмного ореха к мёду; красный мундир остаётся вишнёвым лаком
        let r = 52 + v * 168, g = 24 + v * 112, b = 10 + v * 52;
        if (red) { r = r * .62 + d[i] * .38; g *= .78; b *= .78; }
        d[i] = r * .9 + d[i] * .1; d[i + 1] = g * .9 + d[i + 1] * .1; d[i + 2] = b * .9 + d[i + 2] * .1;
      }
      c.putImageData(data, 0, 0);
    }
    // волокна дерева и лаковый блик — только по фигуре (у нарисованной фигурки они уже есть)
    if (!st) {
    c.globalCompositeOperation = 'source-atop';
    c.lineWidth = Math.max(1, dpr * .8);
    for (let i = 0; i < 70; i++) {
      const x0 = Math.random() * cw; c.strokeStyle = `rgba(55, 26, 8, ${.08 + Math.random() * .14})`;
      c.beginPath(); c.moveTo(x0, 0);
      for (let y = 0; y <= ch; y += ch / 24) c.lineTo(x0 + Math.sin(y / ch * 9 + i) * cw * .012, y);
      c.stroke();
    }
    const gl = c.createLinearGradient(0, 0, cw, ch * .6);
    gl.addColorStop(.25, 'rgba(255, 236, 200, 0)'); gl.addColorStop(.4, 'rgba(255, 236, 200, .3)'); gl.addColorStop(.48, 'rgba(255, 236, 200, 0)');
    c.fillStyle = gl; c.fillRect(0, 0, cw, ch);
    c.globalCompositeOperation = 'source-over';
    }
    shell.width = cw; shell.height = ch; shctx.drawImage(wood, 0, 0);
    cracks.width = cw; cracks.height = ch;
    buildMesh();
  }
  const opaque = (x, y) => { if (!alpha) return true; const X = Math.round(x * dpr), Y = Math.round(y * dpr); if (X < 0 || Y < 0 || X >= wood.width || Y >= wood.height) return false; return alpha[Y * wood.width + X] > 60; };

  // ── Сетка трещин: треугольники по фигуре. Трещины идут по их рёбрам, по ним же скорлупа и раскалывается ──
  let mesh = null;
  function buildMesh() {
    const x0 = imgW * 151 / 667, x1 = imgW * 535 / 667, y0 = imgH * .03, y1 = imgH * .975;
    const cols = 6, rows = 13, pts = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
      const edge = i === 0 || j === 0 || i === cols || j === rows;
      const jx = edge ? 0 : (Math.random() - .5) * .7, jy = edge ? 0 : (Math.random() - .5) * .7;
      pts.push({ x: x0 + (x1 - x0) * (i + jx) / cols, y: y0 + (y1 - y0) * (j + jy) / rows });
    }
    const P = (i, j) => j * (cols + 1) + i, tris = [], edges = new Map();
    const addE = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; if (!edges.has(k)) edges.set(k, { a: Math.min(a, b), b: Math.max(a, b) }); };
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1);
      const T = (i + j) % 2 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]];
      T.forEach(t => { tris.push(t); addE(t[0], t[1]); addE(t[1], t[2]); addE(t[0], t[2]); });
    }
    const E = [];
    edges.forEach(e => {
      const A = pts[e.a], B = pts[e.b];
      const inside = [.25, .5, .75].filter(q => opaque(A.x + (B.x - A.x) * q, A.y + (B.y - A.y) * q)).length >= 2;
      if (!inside) return;
      const len = Math.hypot(B.x - A.x, B.y - A.y), nx = -(B.y - A.y) / len, ny = (B.x - A.x) / len;
      const jag = [.3, .55, .8].map(q => { const o = (Math.random() - .5) * len * .14; return { x: A.x + (B.x - A.x) * q + nx * o, y: A.y + (B.y - A.y) * q + ny * o }; });
      E.push({ a: e.a, b: e.b, jag, lit: 0, from: 0 });
    });
    mesh = { pts, tris, E, litN: 0 };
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
  const creak = () => { for (let i = 0; i < 5; i++) { noise(.28, .035, 260 + i * 40, 140, i * .42, 4); tone(70 + i * 6, .3, .02, 'sawtooth', i * .42, 55); } };
  const crackSnd = () => { noise(.05, .05, 4200, 2600, 0, 1, 'highpass'); tone(1800 + Math.random() * 1600, .25, .012, 'sine'); };
  // ветер метели: петля шума, громкость — по силе вихря
  let wind = null;
  function windOn() {
    if (muted || wind) return; const a = audio();
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    src.buffer = getNoise(a); src.loop = true; f.type = 'bandpass'; f.Q.value = .8; f.frequency.value = 500; g.gain.value = 0;
    src.connect(f).connect(g).connect(a.destination); src.start(); wind = { src, f, g };
  }
  function windSet(p) { if (!wind) return; const t = ac.currentTime; wind.g.gain.setTargetAtTime(.02 + p * .09, t, .15); wind.f.frequency.setTargetAtTime(400 + p * 1400, t, .2); }
  function windOff() { if (!wind) return; const w = wind; wind = null; w.g.gain.setTargetAtTime(0, ac.currentTime, .4); setTimeout(() => { try { w.src.stop(); } catch {} }, 2000); }
  soundBtn.addEventListener('click', () => {
    muted = !muted; soundBtn.setAttribute('aria-pressed', String(!muted));
    soundBtn.textContent = muted ? 'Звук выкл.' : 'Звук вкл.';
    if (muted) windOff();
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

  // ── Снег: вихрь вокруг героя или обычный снегопад ──
  const flakes = [];
  for (let i = 0; i < 320; i++) flakes.push({ a: Math.random() * 6.283, r: .5 + Math.random() * .7, h: Math.random() * 2 - 1, s: .7 + Math.random() * .6, size: .8 + Math.random() * 2.4, x: Math.random(), y: Math.random(), v: 18 + Math.random() * 40, ph: Math.random() * 6.3 });
  const snow = { mode: 'off', power: 0, spin: 0, n: 0 };
  let lastT = performance.now();
  function drawSnow(now) {
    const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
    fctx.clearRect(0, 0, W, H);
    if (snow.mode === 'off' || reduce) return;
    const cx = heroX() * W, cy = heroT + imgH * .55 - lift.y, R = imgW * 1.05;
    for (let i = 0; i < snow.n; i++) {
      const f = flakes[i];
      if (snow.mode === 'vortex') {
        f.a += dt * f.s * (1.1 + snow.power * 7 + snow.spin);
        const z = Math.sin(f.a);   // спереди / сзади
        const x = cx + Math.cos(f.a) * R * f.r * (1 + snow.power * .25), y = cy + f.h * imgH * .55 + z * R * f.r * .22;
        fctx.globalAlpha = (.35 + .45 * (z + 1) / 2) * Math.min(1, .4 + snow.power);
        fctx.fillStyle = '#fff';
        fctx.beginPath(); fctx.ellipse(x, y, f.size * (1 + snow.power * 2.2), f.size, -Math.sin(f.a) * .4, 0, 6.283); fctx.fill();
        f.x = x / W; f.y = y / H;
      } else {
        f.y += f.v * dt / H; f.ph += dt; f.x += Math.sin(f.ph) * 10 * dt / W;
        if (f.y > 1.02) { f.y = -.02; f.x = Math.random(); }
        fctx.globalAlpha = .45 + f.size / 5; fctx.fillStyle = '#fff';
        fctx.beginPath(); fctx.arc(f.x * W, f.y * H, f.size, 0, 6.283); fctx.fill();
      }
    }
    fctx.globalAlpha = 1;
  }

  // ── Трещины: рисуются по рёбрам, растут от точки касания, светятся золотом ──
  function drawCracks(now) {
    if (!mesh || state.phase !== 'cracks' && state.phase !== 'shatter') return;
    const c = crctx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cracks.width, cracks.height);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const e of mesh.E) {
      if (!e.lit) continue;
      const q = Math.min(1, (now - e.lit) / 260), A = mesh.pts[e.from ? e.b : e.a], B = mesh.pts[e.from ? e.a : e.b];
      const path = [A, ...(e.from ? [...e.jag].reverse() : e.jag), B];
      const total = path.length - 1, upto = q * total;
      for (const pass of [[6, 'rgba(255, 196, 90, .35)'], [2.2, '#FFE7A8'], [1, '#FFFFFF']]) {
        c.lineWidth = pass[0]; c.strokeStyle = pass[1];
        c.beginPath(); c.moveTo(path[0].x, path[0].y);
        for (let k = 1; k <= total; k++) {
          if (k <= upto) c.lineTo(path[k].x, path[k].y);
          else { const f = upto - (k - 1); if (f > 0) c.lineTo(path[k - 1].x + (path[k].x - path[k - 1].x) * f, path[k - 1].y + (path[k].y - path[k - 1].y) * f); break; }
        }
        c.stroke();
      }
    }
    // трещины — только по дереву
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-in'; c.drawImage(wood, 0, 0); c.globalCompositeOperation = 'source-over';
  }

  function frame(now) { drawSnow(now); drawCracks(now); placeHero(now); requestAnimationFrame(frame); }

  // ── Положение героя: подъём и покачивание в метели, дыхание Принца ──
  const lift = { y: 0, rot: 0, sway: 0 };
  function placeHero(now) {
    const t = now / 1000;
    const rot = lift.rot + (reduce ? 0 : Math.sin(t * 3.1) * lift.sway);
    const br = state.phase === 'prince' && !reduce ? Math.sin(t * 1.8) * .008 : 0;
    hero.style.transform = `translateY(${-lift.y}px) rotate(${rot}deg) scale(1, ${1 + br})`;
  }

  // ── Взаимодействие ──
  let actResolve = null, idleTimer = null, down = null, lastAng = null, spinAcc = 0, curT = 0;
  function nudge() { clearTimeout(idleTimer); idleTimer = setTimeout(() => { if (actResolve) showMe.hidden = false; }, 9000); }
  const done = () => { if (!actResolve) return; const r = actResolve; actResolve = null; clearTimeout(idleTimer); showMe.hidden = true; r(); };
  const stagePt = e => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

  // метель: вести пальцем по кругу вокруг Щелкунчика
  const VORTEX_TURNS = 2;
  function spinTo(p) {
    const cx = heroX() * W, cy = heroT + imgH * .5;
    const ang = Math.atan2(p.y - cy, p.x - cx);
    if (lastAng !== null) {
      let d = ang - lastAng; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
      if (Math.abs(d) < 1.2) { spinAcc += Math.abs(d); snow.spin = Math.min(6, snow.spin + Math.abs(d) * 3); }
    }
    lastAng = ang;
    const pr = Math.min(1, spinAcc / (VORTEX_TURNS * 2 * Math.PI));
    setVortex(pr);
    if (pr > .08) hideHint();
    nudge();
    if (pr >= 1) done();
  }
  function setVortex(pr) {
    snow.power = pr; snow.n = Math.round(70 + pr * 250);
    veil.style.opacity = String(Math.pow(pr, 2.2) * .75);
    lift.y = pr * imgH * .06; lift.sway = 1 + pr * 4;
    windSet(pr);
  }
  // скорлупа: где ведёт палец — загораются трещины
  function crackAt(p) {
    const hx = p.x - heroL, hy = p.y - heroT + lift.y, R = imgW * .16, now = performance.now();
    let any = false;
    for (const e of mesh.E) {
      if (e.lit) continue;
      const A = mesh.pts[e.a], B = mesh.pts[e.b], mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
      if ((mx - hx) ** 2 + (my - hy) ** 2 < R * R) {
        e.lit = now; e.from = (A.x - hx) ** 2 + (A.y - hy) ** 2 > (B.x - hx) ** 2 + (B.y - hy) ** 2 ? 1 : 0;
        mesh.litN++; any = true; spread(e, 1);
      }
    }
    if (any) { crackSnd(); if (Math.random() < .5) burst(p.x, p.y, 3, 26); }
    heroGlow.style.opacity = String(.25 + .75 * crackProgress());
    nudge();
    if (crackProgress() >= .5) done();
  }
  // трещина сама бежит дальше к соседнему ребру
  function spread(e, depth) {
    if (depth > 2) return;
    setTimeout(() => {
      if (state.phase !== 'cracks') return;
      const v = e.from ? e.a : e.b;
      const next = mesh.E.filter(n => !n.lit && (n.a === v || n.b === v));
      if (!next.length || Math.random() < .35) return;
      const n = next[Math.floor(Math.random() * next.length)];
      n.lit = performance.now(); n.from = n.a === v ? 0 : 1; mesh.litN++;
      spread(n, depth + 1);
      if (crackProgress() >= .5) done();
    }, 200 + Math.random() * 120);
  }
  const crackProgress = () => mesh ? mesh.litN / Math.max(1, mesh.E.length) : 0;

  stage.addEventListener('pointerdown', e => {
    if (!actResolve || e.target.closest('.show-me, .sound, .btn, .hotspot')) return;
    audio(); down = e.pointerId; lastAng = null;
    try { stage.setPointerCapture(e.pointerId); } catch {}
    act(stagePt(e));
  });
  stage.addEventListener('pointermove', e => {
    if (!actResolve) return;
    if (down === e.pointerId || e.pointerType === 'mouse') act(stagePt(e));
  });
  const up = e => { if (down === e.pointerId) { down = null; lastAng = null; } };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  function act(p) { if (state.phase === 'vortex') spinTo(p); else if (state.phase === 'cracks') crackAt(p); }
  if (qs.has('debug')) window.__adv = () => ({ phase: state.phase, spinAcc, lastAng, crack: crackProgress(), edges: mesh && mesh.E.length });

  // «Помочь» и клавиатура: делает действие сам
  async function autoAct(t) {
    showMe.hidden = true; hideHint();
    if (state.phase === 'vortex') {
      const cx = heroX() * W, cy = heroT + imgH * .5, r = imgW * .9; lastAng = null;
      await tween(2600, q => { if (actResolve) spinTo({ x: cx + Math.cos(q * 13) * r, y: cy + Math.sin(q * 13) * r }); }, t, x => x);
    } else if (state.phase === 'cracks') {
      await tween(2000, q => { if (actResolve) crackAt({ x: heroL + imgW * (.3 + .4 * (Math.sin(q * 20) * .5 + .5)), y: heroT + imgH * (.08 + .88 * q) - lift.y }); }, t, x => x);
    }
    done();
  }
  showMe.addEventListener('click', () => { if (actResolve) autoAct(curT).catch(() => {}); });
  addEventListener('keydown', e => { if (actResolve && ['Enter', ' '].includes(e.key) && !e.target.closest?.('button, a')) { e.preventDefault(); autoAct(curT).catch(() => {}); } });

  let giftResolve = null;
  giftHit.addEventListener('click', () => { if (giftResolve) { const r = giftResolve; giftResolve = null; r(); } });

  // ── Скорлупа раскалывается: каждый треугольник сетки — осколок ──
  function shatter() {
    const cx = imgW * FIG_CX, cy = imgH * .5, frag = document.createDocumentFragment(), anims = [];
    for (const t of mesh.tris) {
      const P = t.map(i => mesh.pts[i]);
      const gx = (P[0].x + P[1].x + P[2].x) / 3, gy = (P[0].y + P[1].y + P[2].y) / 3;
      if (![[gx, gy], ...P.map(p => [(p.x + gx) / 2, (p.y + gy) / 2])].some(([x, y]) => opaque(x, y))) continue;
      const bx = Math.floor(Math.min(...P.map(p => p.x))) - 2, by = Math.floor(Math.min(...P.map(p => p.y))) - 2;
      const bw = Math.ceil(Math.max(...P.map(p => p.x))) - bx + 4, bh = Math.ceil(Math.max(...P.map(p => p.y))) - by + 4;
      const cv = document.createElement('canvas'); cv.className = 'shard';
      cv.width = Math.max(1, Math.round(bw * dpr)); cv.height = Math.max(1, Math.round(bh * dpr));
      Object.assign(cv.style, { left: bx + 'px', top: by + 'px', width: bw + 'px', height: bh + 'px' });
      const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, -bx * dpr, -by * dpr);
      c.beginPath(); c.moveTo(P[0].x, P[0].y); c.lineTo(P[1].x, P[1].y); c.lineTo(P[2].x, P[2].y); c.closePath();
      c.save(); c.clip(); c.drawImage(wood, 0, 0, imgW, imgH);
      c.globalCompositeOperation = 'source-atop'; c.strokeStyle = '#FFE3A0'; c.lineWidth = 2.4; c.stroke(); c.restore();
      frag.appendChild(cv);
      const dx = gx - cx, dy = gy - cy, dl = Math.hypot(dx, dy) || 1, dist = imgW * (.35 + Math.random() * .9);
      const ex = dx / dl * dist, ey = dy / dl * dist * .6, rot = (Math.random() - .5) * 540, fall = imgH * (.25 + Math.random() * .3);
      anims.push([cv, [
        { transform: 'translate(0, 0) rotate(0deg) scale(1)', opacity: 1, filter: 'brightness(1.6)' },
        { transform: `translate(${ex * .55}px, ${ey * .55 - imgH * .06}px) rotate(${rot * .5}deg) scale(.85)`, opacity: 1, filter: 'brightness(1.2)', offset: .4 },
        { transform: `translate(${ex}px, ${ey + fall}px) rotate(${rot}deg) scale(.4)`, opacity: 0, filter: 'brightness(1)' }
      ], { duration: reduce ? 250 : 1300 + Math.random() * 700, delay: reduce ? 0 : Math.hypot(dx, dy) / imgH * 260, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'both' }]);
    }
    hero.appendChild(frag);
    shell.style.opacity = 0; cracks.style.opacity = 0; heroNc.style.opacity = 0;
    anims.forEach(([el, kf, o]) => { el.animate(kf, o).onfinish = () => el.remove(); });
    // орех тоже разлетается
    nut.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${imgW * .5}px, ${imgH * .55}px) rotate(400deg)`, opacity: 0 }], { duration: reduce ? 200 : 1400, easing: 'cubic-bezier(.3,0,.7,1)', fill: 'forwards' });
  }

  // ── Сброс ──
  let seenProgramme = false;
  const startPressed = new Promise(res => $('startBtn').addEventListener('click', res, { once: true }));
  function reset() {
    run++; clearTimeout(idleTimer); windOff();
    state.phase = 'room';
    stage.classList.remove('shown', 'open', 'to-snow', 'acting');
    stage.classList.add('instant'); requestAnimationFrame(() => stage.classList.remove('instant'));
    hero.className = 'hero'; hero.querySelectorAll('.shard').forEach(n => n.remove());
    shell.style.opacity = ''; shell.style.setProperty('--p', 0); cracks.style.opacity = ''; heroNc.style.opacity = '';
    heroGlow.style.opacity = ''; nut.getAnimations().forEach(a => a.cancel());
    crctx.setTransform(1, 0, 0, 1, 0, 0); crctx.clearRect(0, 0, cracks.width, cracks.height);
    Object.assign(lift, { y: 0, rot: 0, sway: 0 });
    gift.classList.remove('opened'); giftImg.src = 'assets/gift_closed.webp'; giftHit.hidden = true;
    world.querySelectorAll('.spark').forEach(n => n.remove());
    Object.assign(snow, { mode: 'off', power: 0, spin: 0, n: 0 });
    veil.style.opacity = 0; flash.style.opacity = 0; showMe.hidden = true;
    reward.hidden = true; hideHint();
    $('giftModal').classList.remove('in'); $('giftModal').hidden = true;
    actResolve = giftResolve = null; down = null; lastAng = null; spinAcc = 0;
    if (W) buildWood();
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

      // 1. Занавес раскрывается: Щелкунчик стоит там, где мы оставили его вчера, — деревянный, с орехом в зубах
      hero.classList.add('wooden'); shell.style.setProperty('--p', 1);
      stage.classList.add('shown');
      const r = stage.getBoundingClientRect();
      if (r.bottom > innerHeight || r.top < 0) stage.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      await wait(500, t);
      stage.classList.add('open');
      [392, 523.25, 659.25, 783.99].forEach((f, i) => bell(f, i * .2, .035));
      await wait(2200, t);

      // 2. (09.12) Щелкунчик уже деревянный: Мышиный король заколдовал его вчера, в конце окна 17
      showHint('Вчера Мышиный король заколдовал Щелкунчика', W / 2, H * 0.1);
      creak();
      await wait(2200, t);

      // 3. Поднимается метель — человек раскручивает её пальцем по кругу
      state.phase = 'vortex'; snow.mode = 'vortex'; windOn(); setVortex(0);
      showHint(coarse ? 'Раскрути метель пальцем по кругу' : 'Раскрути метель мышью по кругу', W / 2, H * 0.1);
      stage.classList.add('acting'); nudge();
      const decay = setInterval(() => { snow.spin *= .9; }, 100);
      await new Promise(res => { actResolve = res; });
      clearInterval(decay);
      stage.classList.remove('acting'); hideHint();

      // 4. Метель уносит его: белая мгла, а когда она рассеивается — зимний лес
      await tween(700, p => { veil.style.opacity = String(.75 + .25 * p); snow.spin = 6; }, t, x => x);
      stage.classList.add('instant', 'to-snow'); requestAnimationFrame(() => stage.classList.remove('instant'));
      windOff(); tone(392, 2.4, .03, 'sine'); tone(587.33, 2.4, .02, 'sine', .3);
      snow.mode = 'fall'; snow.n = 110; snow.power = 0;
      await tween(1600, p => { veil.style.opacity = String(1 - p); lift.y = imgH * .06 * (1 - p); lift.sway = 5 * (1 - p); }, t, easeOut);
      Object.assign(lift, { y: 0, sway: 0 });
      await wait(500, t);

      // 5. Деревянная скорлупа — по ней бегут золотые трещины там, где ведёт палец
      state.phase = 'cracks'; hero.classList.add('cracking');
      showHint(coarse ? 'Проведи пальцем по Щелкунчику: расколи чары' : 'Проведи мышью по Щелкунчику: расколи чары', W / 2, H * 0.1);
      stage.classList.add('acting'); nudge();
      await new Promise(res => { actResolve = res; });
      stage.classList.remove('acting'); hideHint();
      // остальные трещины добегают сами
      const rest = mesh.E.filter(e => !e.lit).sort(() => Math.random() - .5), now0 = performance.now();
      rest.forEach((e, i) => { e.lit = now0 + i * (700 / rest.length); e.from = Math.random() < .5 ? 1 : 0; });
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, .5, .02, 'triangle', i * .12));
      heroGlow.style.opacity = 1;
      await wait(1100, t);

      // 6. Скорлупа рассыпается — Принц с подарком в руках
      state.phase = 'shatter';
      const fx = heroX() * W, fy = heroT + imgH * .45;
      flash.style.setProperty('--fx', fx / W * 100 + '%'); flash.style.setProperty('--fy', fy / H * 100 + '%');
      noise(.5, .08, 3000, 800, 0, .7); [783.99, 987.77, 1174.66, 1567.98, 1975.5, 2349.3].forEach((f, i) => bell(f, i * .1, .05));
      hero.classList.add('prince'); shatter();
      burst(fx, fy, 34, imgW * .9);
      await tween(1000, p => { flash.style.opacity = String(Math.sin(p * Math.PI) * .85); }, t, x => x);
      state.phase = 'prince';
      await tween(1400, p => { heroGlow.style.opacity = String(1 - p * .7); }, t);
      await wait(600, t);

      // 7. Коснуться подарка — коробка открывается, из неё вылетает окно с призом
      const gr = gift.getBoundingClientRect(), sr = stage.getBoundingClientRect();
      const gx = gr.left - sr.left + gr.width / 2, gy = gr.top - sr.top;
      if (portrait()) showHint('Коснись подарка', W / 2, H * 0.1);   // 11.12: на телефоне — наверху, не на рогах Принца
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
      burst(g2.left - sr.left + g2.width / 2, g2.top - sr.top + g2.height * .3, 26, 90);
      await wait(650, t);

      // 8. Попап вылетает из коробки
      saveWord(); renderPhrase();
      reward.hidden = false;
      openGift(gift.getBoundingClientRect());
    } catch (e) { if (e !== 'stop') console.error(e); }
  }

  // ── Данные окна: для окна участницы меняются только они ──
  // Окно 18 свободно: подарок от Алины (обои). Если окно займёт участница — заменить gift и from.
  const DAY = {
    date: 18, word: 'вечер',
    gift: {
      // Окно Карины: гигиенический маникюр первым трём (Алина 09.12), до 31.01.2027. Картинка — коллаж из трёх фото её работ (09.12).
      title: 'Подарок дня: гигиенический маникюр', lead: 'Первым трём, кто напишет Карине. До 31 января 2027.', how: 'и пришли ей слово дня',
      art: 'assets/gift_art.jpg', artAlt: 'Щелкунчик превращается в Принца, рядом лежит деревянная скорлупа',
      cta: { text: 'Написать Карине', href: 'https://vk.ru/rina.nogti' },
    },
    from: { name: 'Карины', initials: 'К', role: 'Маникюр и педикюр в Мурманске', link: 'https://vk.ru/rina.nogti', linkText: 'Посмотреть работы' },
  };

  // ── Попап подарка ──
  const modal = $('giftModal'), card = modal.querySelector('.modal-card');
  let lastFocus = null;
  function fillGift() {
    const g = DAY.gift, f = DAY.from;
    $('giftTitle').textContent = g.title; $('giftLead').textContent = g.lead;
    $('giftArt').src = g.art; $('giftArt').alt = g.artAlt;
    $('fromName').textContent = f.name; $('giftBy').textContent = f.name; $('giftBy').href = f.link; { const av = $('fromAva'); av.textContent = ''; av.style.backgroundImage = 'url(../assets/' + (f.initials === 'АК' ? 'alina' : 'head_18') + '.webp)'; } $('fromRole').textContent = f.role;
    $('fromLink').href = f.link; $('fromLinkText').textContent = f.linkText;
    $('fromLink').hidden = f.link === g.cta.href;   // кнопка действия уже ведёт туда же — вторую не показываем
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
