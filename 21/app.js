// Адвент «Щелкунчик» — окно 21 декабря «Шоколад, кофе, чай».
// Логика (v3, 07.12): занавес → площадь, Принц у стола, на столе шоколад, кофейник, чайник и пустая чашечка →
// потянуть посуду — струя бежит в чашечку → пар уносит в сон: страна на весь экран, танцовщица танцует сама →
// пар — снова площадь; так три раза → чашечка становится подарком → Принц тянется → попап.
(() => {
  'use strict';

  // ── Окно загорается в свой день в 9:00 по Москве. Раньше — силуэт героя и таймер.
  //    Посмотреть заранее (участницам, Алине): добавить к адресу ?preview. Проверка дат: ?today=2026-12-21T10:00
  const DAY_OPEN = new Date('2026-12-21T09:00:00+03:00');
  const qs = new URLSearchParams(location.search);
  const nowT = qs.get('today') ? new Date(qs.get('today') + '+03:00') : new Date();
  if (nowT < DAY_OPEN && !qs.has('preview')) {
    const wrap = document.querySelector('.stage-wrap');
    document.getElementById('reward')?.remove();
    const left = () => { const s = Math.max(0, (DAY_OPEN - (qs.get('today') ? nowT : new Date())) / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return d ? `${d} д ${h} ч` : `${h} ч ${m} мин`; };
    wrap.innerHTML = `<div class="locked-card">
      <img class="lc-goat" src="../assets/goat_21.webp" alt="">
      <p class="lc-riddle">Три чашки, три танца</p>
      <h2>Окно загорится 21&nbsp;декабря в&nbsp;9:00</h2>
      <p class="lc-timer">Осталось <b id="lcLeft">${left()}</b></p>
      <a class="btn" href="../">Ко всем окнам</a>
    </div>`;
    setInterval(() => { const el = document.getElementById('lcLeft'); if (el) el.textContent = left(); }, 30000);
    return;
  }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const $ = id => document.getElementById(id);
  const stage = $('stage'), world = $('world'), flash = $('flash'), room = $('room'), dusk = $('dusk');
  const table = $('table');
  const prince = $('prince'), prImgs = { stand: $('prStand'), bow: $('prBow'), reach: $('prReach') };
  const gift = $('gift'), giftImg = $('giftImg'), giftHit = $('giftHit');
  const hint = $('hint'), showMe = $('showMe');
  const reward = $('reward'), replayBtn = $('replay'), soundBtn = $('sound');
  const cv = $('dance'), ctx = cv.getContext('2d');
  const fx = $('snowfx'), fctx = fx.getContext('2d');
  ['ajar', 'open'].forEach(k => { const i = new Image(); i.src = `assets/gift_${k}.webp`; });

  const cup = $('cup'), cupFill = $('cupFill'), dream = $('dream'), dreamImg = $('dreamImg'), mist = $('mist'), dcv = $('dreamCv'), dctx = dcv.getContext('2d');
  // ── Три угощения. Наклоняешь посуду — струя бежит в чашечку, чашечка полна — пар уносит в сон, где танцует угощение ──
  // spout — носик (доли рисунка), dir — куда наклоняется к чашке (+1 по часовой), flip — рисунок отражён, land — страна сна
  const T = {
    choc:   { el: $('tChoc'),   vb: [359, 360], spout: [.99, .28], dir: 1,  flip: false, land: 'assets/land_choc.webp',
              name: 'Испания. Танец Шоколада', liquid: '#4A200A', hi: '#8A4A22', spark: 'choc',
              poses: { main: 'assets/dc_choc_main.webp', side: 'assets/dc_choc_side.webp', spin: 'assets/dc_choc_spin.webp', twirl: 'assets/dc_choc_twirl.webp', bow: 'assets/dc_choc_bow.webp' } },
    coffee: { el: $('tCoffee'), vb: [285, 360], spout: [.99, .35], dir: 1,  flip: false, land: 'assets/land_coffee.webp',
              name: 'Аравия. Танец Кофе', liquid: '#5A3014', hi: '#B98450', spark: 'ice',
              poses: { main: 'assets/dc_coffee_main.webp', side: 'assets/dc_coffee_side.webp', spin: 'assets/dc_coffee_spin.webp', bow: 'assets/dc_coffee_bow.webp' } },
    tea:    { el: $('tTea'),    vb: [327, 360], spout: [.99, .39], dir: -1, flip: true,  land: 'assets/land_tea.webp',
              name: 'Китай. Танец Чая', liquid: '#C08A2A', hi: '#F3D27A', spark: 'mint',
              poses: { main: 'assets/dc_tea_main.webp', side: 'assets/dc_tea_side.webp', up: 'assets/dc_tea_up.webp', spin: 'assets/dc_tea_spin.webp', bow: 'assets/dc_tea_bow.webp' } },
  };
  const KEYS = Object.keys(T);
  const loadImg = src => { const im = new Image(); im.decoding = 'async'; im.src = src; return im; };
  for (const k of KEYS) { const t = T[k]; t.im = {}; for (const [p, src] of Object.entries(t.poses)) t.im[p] = loadImg(src); t.tilt = 0; t.tgt = 0; t.done = false; }
  KEYS.forEach(k => loadImg(T[k].land));

  // ── Размеры ──
  // Фон 1150 × 766. Позы Принца (в пикселях рисунка): стоит 667 × 1000, копыта (322, 968); тянет копыто 667 × 1000, (276, 982)
  // Стол — viewBox 600 × 320: пол под ножкой y 305, середина столешницы y 70, край скатерти спереди y 110.
  // Танцовщицы — все позы в одном масштабе: 820 px рисунка = рост стоящей козы.
  const IMG_W = 1150, IMG_H = 766;
  const POSE = { stand: { w: 667, h: 1000, ax: 322, ay: 968 }, reach: { w: 667, h: 1000, ax: 276, ay: 982 }, bow: { w: 1000, h: 667, ax: 232, ay: 628 } };
  let W = 0, H = 0, dpr = 1, ph = 0, gw = 0, gh = 0, floorY = 0;
  const tb = { x: 0, w: 0, h: 0, top: 0, surf: 0, front: 0 };
  const pr = { x: 0, y: 0, jx: 0, jy: 0 };
  const cupG = { x: 0, y: 0, w: 0, h: 0 };          // чашечка: x — середина, y — низ блюдца
  const portrait = () => H > W;
  function measure() {
    const r = stage.getBoundingClientRect();
    W = r.width; H = r.height;
    const sc = Math.max(W / IMG_W, H / IMG_H), iw = IMG_W * sc, ih = IMG_H * sc;
    Object.assign(room.style, { width: iw + 'px', height: ih + 'px', left: (W - iw) / 2 + 'px' });
    const P = portrait();
    floorY = H * (P ? .88 : .9);
    // Принц крупнее, чтобы держать масштаб площади (правка Алины 07.12)
    ph = P ? Math.min(H * .46, W * .62) : Math.min(H * .6, W * .36);
    prince.style.setProperty('--ph', ph + 'px');
    const k = ph / 1000;
    for (const [name, p] of Object.entries(POSE)) Object.assign(prImgs[name].style, { left: -p.ax * k + 'px', top: -p.ay * k + 'px', width: p.w * k + 'px', height: p.h * k + 'px' });
    pr.x = W * (P ? .2 : .3); pr.y = floorY;
    // стол — рисунок 520 × 465: низ ножки = пол, середина столешницы 13 % высоты, передняя кромка со шнуром 26 %
    // столешница Принцу примерно по пояс
    tb.h = ph * .56; tb.w = tb.h * 520 / 465; tb.x = W * (P ? .68 : .52);
    tb.top = floorY - tb.h; tb.surf = tb.top + tb.h * .13; tb.front = tb.top + tb.h * .26;
    Object.assign(table.style, { left: tb.x - tb.w / 2 + 'px', top: tb.top + 'px', width: tb.w + 'px', height: tb.h + 'px' });
    { const sw = tb.w * .62, sh = tb.h * .09; Object.assign($('tableShadow').style, { left: tb.x - sw / 2 + 'px', top: floorY - sh * .55 + 'px', width: sw + 'px', height: sh + 'px' }); }
    // посуда в заднем ряду стола, чашечка у передней кромки посередине
    const back = tb.top + tb.h * .15;
    placeTreat('choc', tb.x - tb.w * .31, tb.h * .42, back);
    placeTreat('coffee', tb.x + tb.w * .02, tb.h * .52, back - tb.h * .02);
    placeTreat('tea', tb.x + tb.w * .32, tb.h * .42, back);
    cupG.w = tb.w * .3; cupG.h = cupG.w * 238 / 300; cupG.x = tb.x; cupG.y = tb.front + tb.h * .02;
    Object.assign(cup.style, { left: cupG.x - cupG.w / 2 + 'px', top: cupG.y - cupG.h + 'px', width: cupG.w + 'px', height: cupG.h + 'px' });
    gw = ph * .22; gh = gw * 311 / 332;
    Object.assign(gift.style, { width: gw + 'px', height: gh + 'px' });
    dpr = Math.min(2, devicePixelRatio || 1);
    for (const c of [cv, fx, dcv]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    if (giftAt) placeGift(giftAt.x, giftAt.y);
  }
  function placeTreat(k, cx, h, bottom) {
    const t = T[k], w = h * t.vb[0] / t.vb[1];
    t.box = { x: cx - w / 2, y: bottom - h, w, h };
    Object.assign(t.el.style, { left: t.box.x + 'px', top: t.box.y + 'px', width: w + 'px', height: h + 'px' });
  }
  // носик с учётом наклона и отражения: посуда вращается вокруг середины дна
  // наклоняясь, посуда приподнимается и переносит носик к месту над чашечкой
  const tiltDeg = k => T[k].dir * T[k].tilt * 58;
  function spoutRaw(k) {
    const t = T[k], b = t.box, a = tiltDeg(k) * Math.PI / 180, sx = t.flip ? 1 - t.spout[0] : t.spout[0];
    const px = b.x + b.w / 2, py = b.y + b.h, lx = b.x + b.w * sx - px, ly = b.y + b.h * t.spout[1] - py;
    return { x: px + lx * Math.cos(a) - ly * Math.sin(a), y: py + lx * Math.sin(a) + ly * Math.cos(a) };
  }
  const cupMouth = () => ({ x: cupG.x - cupG.w * .08, y: cupG.y - cupG.h * .8 });
  function lift(k) {
    const s = spoutRaw(k), m = cupMouth(), e = smooth(0, 1, T[k].tilt);
    return { x: (m.x - T[k].dir * cupG.w * .08 - s.x) * e, y: (m.y - cupG.h * .9 - s.y) * e };
  }
  function spoutPt(k) { const s = spoutRaw(k), l = lift(k); return { x: s.x + l.x, y: s.y + l.y }; }
  let giftAt = null;
  function placeGift(x, y) { giftAt = { x, y }; gift.style.left = x - gw / 2 + 'px'; gift.style.top = y - gh + 'px'; }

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
    o.type = type; o.frequency.setValueAtTime(freq, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur * .4);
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
  soundBtn.addEventListener('click', () => {
    muted = !muted; soundBtn.setAttribute('aria-pressed', String(!muted));
    soundBtn.textContent = muted ? 'Звук выкл.' : 'Звук вкл.';
    if (muted) droneOff();
  });

  // Свои мелодии в духе трёх танцев: испанский — ре фригийский с кастаньетами, арабский — хиджаз на бурдоне, китайский — пентатоника с колокольчиком
  const SCALE = {
    choc:   [146.83, 155.56, 174.61, 196, 220, 233.08, 261.63, 293.66, 311.13, 349.23, 392, 440],
    coffee: [146.83, 155.56, 185, 196, 220, 233.08, 261.63, 293.66, 311.13, 369.99, 392, 440],
    tea:    [349.23, 392, 440, 523.25, 587.33, 698.46, 783.99, 880, 1046.5, 1174.66, 1396.91, 1567.98],
  };
  // фразы: [ступень, доля]; по одной на каждое па
  const PHR = {
    choc:   [[[11, 0], [10, .12], [9, .24], [8, .36], [7, .6]], [[7, 0], [9, .12], [10, .24], [11, .36], [10, .6]], [[11, 0], [10, .1], [11, .2], [10, .3], [9, .4], [8, .5], [7, .7]],
             [[9, 0], [8, .14], [7, .28], [8, .42], [9, .6]], [[11, 0], [10, .12], [9, .24], [8, .36], [7, .6]], [[8, 0], [7, .2], [8, .4], [7, .65]]],
    coffee: [[[7, 0], [8, .3], [9, .6]], [[9, 0], [10, .3], [11, .55], [10, .85]], [[10, 0], [9, .3], [8, .6]], [[7, 0], [8, .2], [9, .4], [10, .6], [9, .8]], [[11, 0], [10, .3], [9, .6]], [[9, 0], [8, .35], [7, .7]]],
    tea:    [[[5, 0], [6, .1], [7, .2], [6, .3], [5, .4]], [[7, 0], [6, .1], [5, .2], [4, .3], [5, .4]], [[8, 0], [7, .1], [8, .2], [9, .3], [10, .45]],
             [[10, 0], [9, .1], [8, .2], [7, .3], [6, .4], [5, .5]], [[5, 0], [7, .1], [9, .2], [7, .3], [5, .4]], [[4, 0], [5, .15], [7, .3], [8, .45], [10, .6]]],
  };
  function phrase(k, i) {
    const S = SCALE[k], P = PHR[k][i % PHR[k].length];
    if (k === 'choc') {
      P.forEach(([n, w]) => { tone(S[n], .42, .045, 'triangle', w); tone(S[n] * 2, .18, .012, 'sine', w); });
      tone(S[0], .7, .05, 'triangle'); tone(S[4], .5, .02, 'triangle', .02);
      [0, .1, .2, .45].forEach(w => noise(.045, .07, 3600, 3200, w, 5));          // кастаньеты
    } else if (k === 'coffee') {
      P.forEach(([n, w]) => tone(S[n] * .985, .75, .045, 'sine', w, S[n]));        // фразы с подъездом к ноте
      tone(2637, .5, .008, 'sine', 0); tone(2637, .5, .006, 'sine', .55);          // тарелочки на пальцах
      noise(.12, .04, 180, 120, 0, 1.5, 'lowpass');                                 // мягкий бубен
    } else {
      P.forEach(([n, w]) => celesta(S[n], w, .04));
      [0, .2, .4].forEach(w => noise(.03, .05, 1700, 1700, w, 7));                  // деревянная коробочка
    }
  }
  let drone = null;
  function droneOn() {
    if (muted || drone) return; const a = audio(), g = a.createGain(); g.gain.setValueAtTime(0, a.currentTime); g.gain.linearRampToValueAtTime(.022, a.currentTime + 1.2);
    const os = [73.42, 110].map(f => { const o = a.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.connect(g); o.start(); return o; });
    g.connect(a.destination); drone = { g, os };
  }
  function droneOff() {
    if (!drone || !ac) return; const { g, os } = drone; drone = null; const t = ac.currentTime;
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + .8); os.forEach(o => o.stop(t + .9));
  }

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

  // ── Танцовщица во сне: позы перетекают одна в другую, она движется по сцене сама ──
  const okImg = im => im && im.complete && im.naturalWidth > 0;
  const poseImg = (k, p) => okImg(T[k].im[p]) ? T[k].im[p] : T[k].im.main;
  // хореография: p — поза, x — куда прийти (доля ширины), lift — прыжок, spin — оборотов, rock — покачивание, sx — куда смотрит
  const CH = {
    choc: [
      { p: 'main', x: .58, ms: 1900, sx: -1, enter: 1 }, { p: 'side', x: .44, ms: 1300, sx: -1, rock: .05 }, { p: 'spin', x: .5, ms: 1500, sx: 1, spin: 1 },
      { p: 'twirl', x: .6, ms: 1400, sx: 1, rock: .06 }, { p: 'main', x: .46, ms: 1300, sx: -1, lift: .06 }, { p: 'spin', x: .52, ms: 1500, sx: 1, spin: 1 },
      { p: 'bow', x: .5, ms: 1500, sx: 1, hold: 1100 } ],
    coffee: [
      { p: 'main', x: .58, ms: 2100, sx: -1, enter: 1 }, { p: 'side', x: .46, ms: 1500, sx: -1, rock: .05 }, { p: 'spin', x: .52, ms: 1700, sx: 1, spin: 1 },
      { p: 'main', x: .6, ms: 1400, sx: 1, lift: .08 }, { p: 'side', x: .44, ms: 1500, sx: -1, rock: .05 }, { p: 'spin', x: .5, ms: 1700, sx: 1, spin: 1 },
      { p: 'bow', x: .5, ms: 1600, sx: 1, hold: 1100 } ],
    tea: [
      { p: 'main', x: .58, ms: 1700, sx: -1, enter: 1 }, { p: 'up', x: .52, ms: 1000, sx: -1, lift: .2 }, { p: 'side', x: .42, ms: 1100, sx: -1, rock: .06 },
      { p: 'spin', x: .5, ms: 1300, sx: 1, spin: 1 }, { p: 'up', x: .6, ms: 1000, sx: 1, lift: .22 }, { p: 'side', x: .5, ms: 1100, sx: 1, rock: .06 },
      { p: 'bow', x: .5, ms: 1500, sx: 1, hold: 1100 } ],
  };
  const D = { k: '', x: 1.3, lift: 0, sx: -1, sxFrom: -1, sxMix: 1, turn: 1, rot: 0, pose: 'main', prev: 'main', mix: 1, alpha: 0, on: false };
  const trail = [];
  // 11.12: танцоры ниже и чуть крупнее — стоят на паркете перед фонтаном, ближе к зрителю, а не парят на уровне чаши
  const dreamH = () => (portrait() ? Math.min(H * .5, W * 1.05) : H * .64) * 1.08;
  const dreamFloor = () => H * (portrait() ? .965 : .965);
  function drawPose(k, p, a, fx, fy, hd, sxv) {
    if (a <= .01) return;
    const im = poseImg(k, p); if (!okImg(im)) return;
    const h = hd * im.naturalHeight / 820, w = h * im.naturalWidth / im.naturalHeight;
    dctx.save(); dctx.translate(fx, fy); dctx.rotate(D.rot); dctx.scale(sxv, 1);
    dctx.globalAlpha = a * D.alpha;   // 09.12: без тёмного ореола вокруг фигуры — он и давал «яркую тень»
    dctx.drawImage(im, -w / 2, -h, w, h); dctx.restore();
  }
  // 09.12: тень под опорной ногой. FOOT — середина и полуширина опоры у низа рисунка (доли ширины), замерено по картинкам.
  // Нога почти никогда не в центре рисунка — тень по центру и давала «парение».
  const FOOT = {
    choc: { main: [.435, .17], side: [.6, .3], spin: [.435, .13], twirl: [.48, .09], bow: [.35, .33] },
    coffee: { main: [.435, .19], side: [.47, .22], spin: [.485, .05], bow: [.465, .08] },
    tea: { main: [.39, .08], side: [.325, .04], spin: [.39, .04], up: [.345, .04], bow: [.42, .07] },
  };
  function footShadow(p, a, fx, floor, hd, sxv) {
    if (a <= .01) return;
    const im = poseImg(D.k, p); if (!okImg(im)) return;
    const f = (FOOT[D.k] || {})[p] || [.5, .1];
    const h = hd * im.naturalHeight / 820, w = h * im.naturalWidth / im.naturalHeight;
    const up = Math.min(1, D.lift * 4), k = 1 - up * .6;
    const cx = fx + (f[0] - .5) * w * sxv, rx = Math.max(f[1] * w * Math.abs(sxv), hd * .035) * 1.25 * (1 + up * .4);
    dctx.save(); dctx.globalAlpha = a * D.alpha;
    // общая мягкая тень фигуры — светлая и широкая
    let g = dctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    dctx.translate(fx, floor); dctx.scale(hd * .17, hd * .028);
    g.addColorStop(0, `rgba(40, 12, 16, ${.2 * k})`); g.addColorStop(1, 'rgba(40, 12, 16, 0)');
    dctx.fillStyle = g; dctx.beginPath(); dctx.arc(0, 0, 1, 0, 6.283); dctx.fill(); dctx.restore();
    // плотная тень прямо под ногой: при прыжке бледнеет и расплывается
    dctx.save(); dctx.globalAlpha = a * D.alpha; dctx.translate(cx, floor); dctx.scale(rx, hd * .016 * (1 + up * .3));
    g = dctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, `rgba(30, 8, 12, ${.55 * k})`); g.addColorStop(.6, `rgba(30, 8, 12, ${.25 * k})`); g.addColorStop(1, 'rgba(30, 8, 12, 0)');
    dctx.fillStyle = g; dctx.beginPath(); dctx.arc(0, 0, 1, 0, 6.283); dctx.fill(); dctx.restore();
  }
  function drawDream(t, dt) {    dctx.setTransform(dpr, 0, 0, dpr, 0, 0); dctx.clearRect(0, 0, W, H);
    if (!D.on) { trail.length = 0; return; }
    const hd = dreamH(), floor = dreamFloor(), fx = D.x * W, fy = floor - D.lift * hd + (reduce ? 0 : Math.sin(t * 2.4) * hd * .006);
    // прожектор: страна по краям темнее, танцовщица в светлом пятне
    const v = dctx.createRadialGradient(fx, floor - hd * .5, hd * .35, fx, floor - hd * .5, Math.max(W, H) * .75);
    v.addColorStop(0, 'rgba(14, 5, 10, 0)'); v.addColorStop(1, 'rgba(14, 5, 10, .6)');
    dctx.globalAlpha = D.alpha; dctx.fillStyle = v; dctx.fillRect(0, 0, W, H); dctx.globalAlpha = 1;
    // мягкая тень на полу и светлое пятно
    const g = dctx.createRadialGradient(fx, floor, 0, fx, floor, hd * .5);
    g.addColorStop(0, 'rgba(255, 236, 190, .28)'); g.addColorStop(1, 'rgba(255, 236, 190, 0)');
    dctx.globalAlpha = D.alpha; dctx.fillStyle = g; dctx.fillRect(fx - hd * .5, floor - hd * .5, hd, hd);
    dctx.globalAlpha = 1;
    // поворот: при смене стороны рисунок «разворачивается» через ребро; во вращении — полный оборот
    const side = D.sxFrom + (D.sx - D.sxFrom) * D.sxMix;
    const sxv = (Math.abs(side) < .12 ? .12 * Math.sign(side || 1) : side) * D.turn;
    footShadow(D.prev, 1 - D.mix, fx, floor, hd, sxv); footShadow(D.pose, D.mix, fx, floor, hd, sxv);
    drawPose(D.k, D.prev, 1 - D.mix, fx, fy, hd, sxv);
    drawPose(D.k, D.pose, D.mix, fx, fy, hd, sxv);
    // искры за танцовщицей
    if (!reduce && Math.random() < .7) trail.push({ x: fx + (Math.random() - .5) * hd * .3, y: fy - hd * (.15 + Math.random() * .6), vy: 10 + Math.random() * 20, life: 1.4, r: .8 + Math.random() * 1.6 });
    for (let i = trail.length - 1; i >= 0; i--) {
      const p = trail[i]; p.life -= dt; if (p.life <= 0) { trail.splice(i, 1); continue; }
      p.y += p.vy * dt;
      dctx.globalAlpha = Math.min(1, p.life) * .8 * D.alpha; dctx.fillStyle = '#FFE7A8';
      dctx.beginPath(); dctx.arc(p.x, p.y, p.r, 0, 6.283); dctx.fill();
    }
    dctx.globalAlpha = 1;
  }
  async function danceIn(k, t) {
    Object.assign(D, { k, x: 1.25, lift: 0, sx: -1, sxFrom: -1, sxMix: 1, turn: 1, rot: 0, pose: 'main', prev: 'main', mix: 1, alpha: 0, on: true });
    for (const [i, s] of CH[k].entries()) {
      const x0 = D.x; D.prev = D.pose; D.pose = s.p; D.mix = 0; D.sxFrom = D.sx < 0 ? -1 : 1; D.sx = s.sx; D.sxMix = D.sxFrom === s.sx ? 1 : 0;
      phrase(k, i);
      await tween(s.ms, p => {
        D.mix = smooth(0, .22, p);
        if (D.sxFrom !== s.sx) D.sxMix = smooth(0, .3, p);
        if (s.enter) D.alpha = smooth(0, .4, p);
        const e = ease(p); D.x = x0 + (s.x - x0) * e;
        D.lift = s.lift ? Math.sin(p * Math.PI) * s.lift : 0;
        D.turn = s.spin ? Math.cos(p * Math.PI * 2 * s.spin) : 1;
        D.rot = s.rock ? Math.sin(p * Math.PI * 2) * s.rock : 0;
      }, t, x => x);
      D.turn = 1; D.rot = 0; D.lift = 0;
      if (s.p === 'bow') { [783.99, 1046.5, 1318.51].forEach((f, j) => bell(f, j * .12, .04)); }
      if (s.hold) await wait(s.hold, t);
    }
  }

  // ── Пар: сцена растворяется в тумане и проявляется уже другой ──
  const mistTo = (v, ms, t) => { const a = +getComputedStyle(mist).opacity || 0; return tween(ms, p => { mist.style.opacity = String(a + (v - a) * p); }, t); };

  // ── Кадр ──
  let lastT = performance.now(), steamT = 0, pourSnd = 0, streamA = 0, level = 0;
  const fxp = [];
  function setLevel(v) {
    level = v; const e = Math.max(0, Math.min(1, v));
    cupFill.style.opacity = smooth(.05, 1, e).toFixed(3);
  }
  function frame(now) {
    const dt = Math.min(.05, (now - lastT) / 1000); lastT = now; const t = now / 1000;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0); fctx.clearRect(0, 0, W, H);
    // наклон посуды
    for (const k of KEYS) {
      const tr = T[k]; if (autoK === k) tr.tgt = 1;
      tr.tilt += (tr.tgt - tr.tilt) * Math.min(1, dt * (reduce ? 20 : 9));
      if (Math.abs(tr.tilt) < .002 && tr.tgt === 0) tr.tilt = 0;
      const lf = tr.tilt ? lift(k) : { x: 0, y: 0 };
      tr.el.style.zIndex = tr.tilt > .05 ? 6 : '';
      tr.el.style.transform = `translate(${lf.x.toFixed(1)}px, ${lf.y.toFixed(1)}px) rotate(${tiltDeg(k).toFixed(2)}deg)` + (tr.flip ? ' scaleX(-1)' : '');
    }
    // струя из носика в чашечку
    let pouring = '';
    if (mode === 'pour') {
      const k = pourK || KEYS.find(x => !T[x].done && T[x].tilt > .6);
      if (k && T[k].tilt > .6) {
        pouring = k; if (!pourK) startPour(k);
        setLevel(Math.min(1, level + dt / (reduce ? 1.2 : 2.8)));
        pourSnd -= dt; if (pourSnd <= 0) { pourSnd = .26; noise(.32, .014, 900 + level * 900, 700 + level * 700, 0, .9); }
        if (level >= 1) finishPour(k);
      }
    }
    streamA += ((pouring ? 1 : 0) - streamA) * Math.min(1, dt * 12);
    if (streamA > .02 && (pouring || pourK)) {
      const k = pouring || pourK, a = spoutPt(k), b = cupMouth(), c = { x: a.x + (b.x - a.x) * .5, y: a.y + (b.y - a.y) * .2 };
      const wdt = Math.max(2, cupG.w * .045);
      ctx.save(); ctx.globalAlpha = streamA; ctx.lineCap = 'round';
      ctx.strokeStyle = T[k].liquid; ctx.lineWidth = wdt; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(c.x, c.y, b.x, b.y); ctx.stroke();
      ctx.strokeStyle = T[k].hi; ctx.globalAlpha = streamA * .55; ctx.lineWidth = wdt * .3; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(c.x, c.y, b.x, b.y); ctx.stroke();
      // капли бегут по струе
      ctx.fillStyle = T[k].hi;
      for (let i = 0; i < 4; i++) { const q = (t * 1.8 + i / 4) % 1, x = (1 - q) * (1 - q) * a.x + 2 * (1 - q) * q * c.x + q * q * b.x, y = (1 - q) * (1 - q) * a.y + 2 * (1 - q) * q * c.y + q * q * b.y; ctx.globalAlpha = streamA * .7; ctx.beginPath(); ctx.arc(x, y, wdt * .35, 0, 6.283); ctx.fill(); }
      ctx.restore();
    }
    // пар над кофейником, чайником и полной чашечкой
    steamT -= dt;
    if (!reduce && steamT <= 0 && stage.classList.contains('open')) {
      steamT = .16;
      for (const k of ['coffee', 'tea']) {
        if (T[k].tilt > .05) continue;
        const b = T[k].box; fxp.push({ x: b.x + b.w * .5, y: b.y + b.h * (k === 'coffee' ? .16 : .3), vx: (Math.random() - .5) * 8, vy: -14 - Math.random() * 10, r: 2 + Math.random() * 2, grow: 2.4, col: 'rgba(255, 252, 245, .55)', life: 1.6, max: 1.6, wob: Math.random() * 6 });
      }
      if (level > .5) { const m = cupMouth(); fxp.push({ x: m.x + (Math.random() - .5) * cupG.w * .4, y: m.y, vx: (Math.random() - .5) * 8, vy: -16 - Math.random() * 12, r: 2.5 + Math.random() * 2, grow: 3, col: 'rgba(255, 252, 245, .6)', life: 1.8, max: 1.8, wob: Math.random() * 6 }); }
    }
    for (let i = fxp.length - 1; i >= 0; i--) {
      const p = fxp[i]; p.life -= dt;
      if (p.life <= 0) { fxp.splice(i, 1); continue; }
      p.vy += (p.g || 0) * dt; p.x += (p.vx + (p.wob !== undefined ? Math.sin(t * 2 + p.wob) * 6 : 0)) * dt; p.y += p.vy * dt;
      const a = Math.min(1, p.life / p.max * 1.6) * (p.a || .5);
      const r = p.r * (p.grow ? 1 + (1 - p.life / p.max) * p.grow : 1);
      ctx.globalAlpha = a; ctx.fillStyle = p.col;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawDream(t, dt);
    const breathe = reduce || prince.dataset.pose !== 'stand' ? 1 : 1 + Math.sin(t * 1.7) * .007;
    prince.style.transform = `translate(${pr.x + pr.jx}px, ${pr.y + pr.jy}px) scale(1, ${breathe})`;
    requestAnimationFrame(frame);
  }

  // ── Налить: тянешь посуду — она наклоняется, струя бежит в чашечку ──
  let mode = '', curT = 0, autoK = '', pourK = '', drag = null, pourResolve = null, tapResolve = null, idleTimer = null;
  function nudge() { clearTimeout(idleTimer); idleTimer = setTimeout(() => { if (mode === 'pour') showMe.hidden = false; }, 9000); }
  function startPour(k) {
    pourK = k; setLevel(0);
    cupFill.src = `assets/cup_${k}.webp`;
    KEYS.forEach(x => { if (x !== k) T[x].tgt = 0; });
    hideHint(); showMe.hidden = true; nudge();
  }
  function finishPour(k) {
    T[k].tgt = 0; autoK = ''; drag = null;
    const r = pourResolve; pourResolve = null; if (r) r(k);
  }
  KEYS.forEach(k => {
    const el = T[k].el;
    // одно касание — посуда сама поднимается и наливает, держать не нужно (правка Алины 07.12)
    el.addEventListener('pointerdown', e => {
      if (mode !== 'pour' || T[k].done || autoK || (pourK && pourK !== k)) return;
      e.preventDefault(); audio(); hideHint(); showMe.hidden = true; nudge();
      autoK = k;
    });
    // с клавиатуры (Enter / пробел на кнопке) — так же
    el.addEventListener('click', e => { if (e.detail === 0 && mode === 'pour' && !T[k].done && !autoK && (!pourK || pourK === k)) autoK = k; });
  });
  giftHit.addEventListener('click', () => { if (tapResolve) { const r = tapResolve; tapResolve = null; r(); } });
  showMe.addEventListener('click', () => {
    if (mode === 'pour') { const left = KEYS.filter(k => !T[k].done); autoK = pourK || left[Math.floor(Math.random() * left.length)]; showMe.hidden = true; }
  });
  if (qs.has('debug')) window.__adv = { st: () => ({ phase: state.phase, mode, done: KEYS.filter(k => T[k].done), level, W, H }), pour: k => { autoK = k; } };

  // ── Позы Принца: смена быстрая и под искры (правило 02.12) ──
  function setPose(k, sparks = true) {
    prince.dataset.pose = k;
    if (sparks) burst(pr.x + ph * .05, pr.y - ph * .45, 10, ph * .35, 'candy');
  }

  // ── Сброс ──
  let seenProgramme = false;
  const startPressed = new Promise(res => $('startBtn').addEventListener('click', res, { once: true }));
  function reset() {
    run++; clearTimeout(idleTimer); droneOff();
    state.phase = 'room'; mode = ''; autoK = ''; pourK = ''; drag = null; streamA = 0;
    stage.classList.remove('shown', 'open', 'choose');
    stage.classList.add('instant'); requestAnimationFrame(() => stage.classList.remove('instant'));
    KEYS.forEach(k => { const t = T[k]; t.el.className = 'treat'; t.el.disabled = true; t.tilt = t.tgt = 0; t.done = false; });
    setLevel(0); cup.classList.remove('gone');
    D.on = false; dream.classList.remove('on'); mist.style.opacity = 0; fxp.length = 0;
    prince.dataset.pose = 'stand'; pr.jx = pr.jy = 0;
    gift.className = 'gift floor'; giftImg.src = 'assets/gift_closed.webp'; gift.style.transform = ''; giftAt = null;
    giftHit.hidden = true;
    world.querySelectorAll('.spark, .ring').forEach(n => n.remove());
    flash.style.opacity = 0; showMe.hidden = true;
    reward.hidden = true; hideHint();
    $('giftModal').classList.remove('in'); $('giftModal').hidden = true;
    pourResolve = tapResolve = null;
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

      // 1. Занавес: площадь у замка Конфитюренбург, Принц у праздничного стола
      stage.classList.add('shown');
      const r = stage.getBoundingClientRect();
      if (r.bottom > innerHeight || r.top < 0) stage.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      await wait(500, t);
      stage.classList.add('open');
      [293.66, 349.23, 440, 523.25].forEach((f, i) => celesta(f * 2, i * .2, .032));
      await wait(1900, t);

      // 2–4. Три раза: налить в чашечку → пар → сон-страна → танец → снова площадь
      for (let round = 0; round < 3; round++) {
        state.phase = 'pour'; mode = 'pour';
        stage.classList.add('choose');
        KEYS.forEach(k => { T[k].el.disabled = T[k].done; });
        const pourHint = round === 0 ? (coarse ? 'Коснись посуды: она нальёт угощение в чашку' : 'Нажми на посуду: она нальёт угощение в чашку')
          : round === 1 ? 'Налей следующее угощение' : 'Осталось последнее угощение';
        showHint(pourHint, tb.x, T.coffee.box.y - H * .1);
        nudge();
        const k = await new Promise(res => { pourResolve = res; });
        if (!alive(t)) return;
        mode = ''; clearTimeout(idleTimer); showMe.hidden = true; hideHint();
        stage.classList.remove('choose'); KEYS.forEach(x => { T[x].el.disabled = true; });
        await wait(700, t);
        pourK = '';
        // пар от полной чашечки застилает сцену
        state.phase = 'dream';
        const m = cupMouth();
        mist.style.setProperty('--mx', (m.x / W * 100).toFixed(1) + '%'); mist.style.setProperty('--my', (m.y / H * 100).toFixed(1) + '%');
        noise(2, .02, 400, 1800, 0, .6);
        [440, 554.37, 659.25, 880].forEach((f, i) => celesta(f, i * .25, .03));
        await mistTo(1, reduce ? 200 : 1300, t);
        dreamImg.src = T[k].land; dream.classList.add('on');
        if (k === 'coffee') droneOn();
        await wait(300, t);
        mistTo(0, reduce ? 200 : 1500, t).catch(() => {});
        showHint(T[k].name, W / 2, H * .1);
        setTimeout(() => { if (alive(t) && state.phase === 'dream') hideHint(); }, 2600);
        await danceIn(k, t);
        // сон тает — снова площадь, чашечка пустая
        droneOff();
        await mistTo(1, reduce ? 200 : 1200, t);
        D.on = false; dream.classList.remove('on');
        T[k].done = true; T[k].el.classList.add('done'); setLevel(0);
        await wait(300, t);
        await mistTo(0, reduce ? 200 : 1200, t);
        burst(cupG.x, cupG.y - cupG.h * .5, 10, cupG.w * .8, T[k].spark);
      }

      // 5. Все три страны увидены: подарок сразу появляется у ног Принца (без пути от стола)
      state.phase = 'finale';
      const gx = Math.min(pr.x + ph * .42 + gw * .5, tb.x - tb.w * .5 - gw * .1), gy = floorY + ph * .004;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(f, i * .09, .035));
      flash.style.setProperty('--fx', gx / W * 100 + '%'); flash.style.setProperty('--fy', (gy - gh * .5) / H * 100 + '%');
      tween(500, p => { flash.style.opacity = String(Math.sin(p * Math.PI) * .5); }, t, x => x).catch(() => {});
      ring(gx, gy - gh * .5, gw * 1.4, 800); burst(gx, gy - gh * .5, 22, gw * 1.2, 'candy');
      placeGift(gx, gy);
      gift.classList.add('on');
      gift.animate([{ transform: 'scale(.2)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], { duration: reduce ? 150 : 600, easing: 'cubic-bezier(.2,1.2,.3,1)' });
      bell(1567.98, 0, .05); bell(2093, .08, .04);
      await wait(600, t);

      // 6. Принц тянется к подарку
      [523.25, 659.25, 783.99].forEach((f, i) => bell(f, i * .15, .04));
      setPose('reach');
      await wait(450, t);

      // 7. Коснуться подарка — коробка открывается, из неё вылетает окно с призом
      state.phase = 'gift';
      const gr = gift.getBoundingClientRect(), sr = stage.getBoundingClientRect();
      const hx = gr.left - sr.left + gr.width / 2, hy = gr.top - sr.top;
      showHint('Коснись подарка', hx, hy - 4);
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

      // 8. Попап вылетает из коробки
      saveWord(); renderPhrase();
      reward.hidden = false;
      openGift(gift.getBoundingClientRect());
    } catch (e) { if (e !== 'stop') console.error(e); }
  }

  // ── Данные окна: для окна участницы меняются только они ──
  // Окно Лины (vk.ru/lina_vkusno), 08.12. [УТОЧНИТЬ у Лины: срок скидки — весь декабрь или только 21-го]. Картинку подарка заменить фото продукции, когда пришлёт.
  // Было: как подписать имя и род занятий, ссылка на ВК, условия скидки 30 % (на что, до какого числа, как получить), фото продукции.
  const DAY = {
    date: 21, word: 'ждёт',
    gift: {
      title: 'Подарок дня: скидка 30 %', lead: 'Скидка на домашние полуфабрикаты от Лины.', how: 'и пришли ей слово дня',
      art: 'assets/gift_art.jpg', artAlt: 'Принц у праздничного стола: шоколад, кофе и чай',
      cta: { text: 'Написать Лине', href: 'https://vk.ru/lina_vkusno' },
    },
    from: { name: 'Лины', initials: 'Л', role: 'Домашние полуфабрикаты в Мурманске', link: 'https://vk.ru/lina_vkusno', linkText: 'Посмотреть полуфабрикаты' },
  };

  // ── Попап подарка ──
  const modal = $('giftModal'), card = modal.querySelector('.modal-card');
  let lastFocus = null;
  function fillGift() {
    const g = DAY.gift, f = DAY.from;
    $('giftTitle').textContent = g.title; $('giftLead').textContent = g.lead;
    $('giftArt').src = g.art; $('giftArt').alt = g.artAlt;
    $('fromName').textContent = f.name; $('giftBy').textContent = f.name; $('giftBy').href = f.link; { const av = $('fromAva'); av.textContent = ''; av.style.backgroundImage = 'url(../assets/' + (f.initials === 'АК' ? 'alina' : 'head_21') + '.webp)'; } $('fromRole').textContent = f.role;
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
  const ready = () => { measure(); reset(); renderPhrase(); requestAnimationFrame(frame); play(); };
  if (document.readyState === 'complete') ready(); else addEventListener('load', ready);
})();
