// Адвент «Щелкунчик» — окно 15 декабря «Щелкунчик для Мари».
// Логика: Мари входит и кланяется → под ёлкой три коробки → человек выбирает любую (в каждой Щелкунчик) →
// Мари открывает её копытцем, игрушка поднимается из коробки → Мари колдует орех к Щелкунчику →
// нажать на Щелкунчика: «щёлк», орех раскалывается, внутри свет → попап.
(() => {
  'use strict';

  // ── Окно загорается в свой день в 9:00 по Москве. Раньше — силуэт героя и таймер.
  //    Посмотреть заранее (участницам, Алине): добавить к адресу ?preview. Проверка дат: ?today=2026-12-15T10:00
  const DAY_OPEN = new Date('2026-12-15T09:00:00+03:00');
  const qs = new URLSearchParams(location.search);
  const nowT = qs.get('today') ? new Date(qs.get('today') + '+03:00') : new Date();
  if (nowT < DAY_OPEN && !qs.has('preview')) {
    const wrap = document.querySelector('.stage-wrap');
    document.getElementById('reward')?.remove();
    const left = () => { const s = Math.max(0, (DAY_OPEN - (qs.get('today') ? nowT : new Date())) / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return d ? `${d} д ${h} ч` : `${h} ч ${m} мин`; };
    wrap.innerHTML = `<div class="locked-card">
      <img class="lc-goat" src="../assets/goat_15.webp" alt="">
      <p class="lc-riddle">Подарок, который умеет колоть орехи</p>
      <h2>Окно загорится 15&nbsp;декабря в&nbsp;9:00</h2>
      <p class="lc-timer">Осталось <b id="lcLeft">${left()}</b></p>
      <a class="btn" href="../">Ко всем окнам</a>
    </div>`;
    setInterval(() => { const el = document.getElementById('lcLeft'); if (el) el.textContent = left(); }, 30000);
    return;
  }

  document.querySelectorAll('img').forEach(i => i.setAttribute('data-pin-nopin', 'true'));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const $ = id => document.getElementById(id);
  const stage = $('stage'), world = $('world'), room = $('room');
  const goat = $('goat'), flip = $('flip'), rig = $('rig');
  const head = $('head'), tail = $('tail'), shadow = $('shadow'), bowImg = $('bowImg'), reachImg = $('reachImg');
  const legs = { A: $('legA'), B: $('legB'), C: $('legC'), D: $('legD') };
  const boxes = [...document.querySelectorAll('.box3')], boxHits = [0, 1, 2].map(i => $('boxHit' + i));
  const toy = $('toy'), toyHit = $('toyHit'), nut = $('nut'), nutL = $('nutL'), nutR = $('nutR');
  const hint = $('hint');
  const reward = $('reward'), replayBtn = $('replay'), soundBtn = $('sound');
  ['ajar', 'open'].forEach(k => { const i = new Image(); i.src = `assets/gift_${k}.webp`; });

  // ── Комната «cover» (картинка 1150 × 766, ёлка у левого края) ──
  const IMG_W = 1150, IMG_H = 766;
  let W = 0, H = 0, goatH = 0, goatW = 0, floorY = 0, giftW = 0, giftH = 0, toyH = 0, toyW = 0, nutH = 0, nutW = 0;
  let sc = 1, roomL = 0;
  const portrait = () => H > W;
  function measure() {
    const r = stage.getBoundingClientRect();
    W = r.width; H = r.height;
    sc = Math.max(W / IMG_W, H / IMG_H);
    const rw = IMG_W * sc, rh = IMG_H * sc;
    roomL = (W - rw) * (portrait() ? 0.02 : 0.42);
    Object.assign(room.style, { left: roomL + 'px', top: '0px', width: rw + 'px', height: rh + 'px' });
    const Hs = Math.min(H, W * 4 / 3);
    goatH = Hs * (portrait() ? 0.38 : 0.47);
    goatW = goatH * 692 / 720;
    goat.style.height = goatH + 'px'; goat.style.width = goatW + 'px';
    floorY = H * 0.085;
    giftH = Hs * (portrait() ? 0.095 : 0.15);
    giftW = giftH * (332 / 311);
    boxes.forEach(b => { b.style.width = giftW + 'px'; b.style.height = giftH + 'px'; });
    toyH = goatH * 0.42; toyW = toyH * 261 / 640;     // игрушка-Щелкунчик маленькая — такой же она висит на ёлке в окне 16
    toy.style.height = toyH + 'px'; toy.style.width = toyW + 'px';
    nutH = toyH * 0.2; nutW = nutH * 100 / 110;
    nut.style.height = nutH + 'px'; nut.style.width = nutW + 'px';
    placeBoxes(); placeToy(); placeNut();
  }
  const X = {
    start: () => 1.14,
    goat: () => portrait() ? 0.84 : 0.72,
    // телефон: левее первой коробки должно хватать места Щелкунчику, правее последней — Мари
    box: i => (portrait() ? [0.4, 0.53, 0.66] : [0.34, 0.445, 0.55])[i],   // правее коробок под ёлкой — ничего не заслоняет друг друга
  };

  // ── Мари: только плавные числа, кадр рисуется из них ──
  const s = { x: 1.2, y: 0, tilt: 0, head: 0, wag: 0, face: -1, gait: 0, phase: 0, bow: 0, reach: 0, alpha: 0 };
  const t0 = performance.now();
  function frame(now) {
    const t = (now - t0) / 1000, g = s.gait, ph = s.phase;
    const breath = reduce ? 0 : Math.sin(t * 1.8) * 0.012 * (1 - g);
    // Нога на взмахе поворачивается у бедра и копыто поднимается — опускаем всю фигуру на столько же,
    // чтобы опорные копыта касались пола (раньше тело подпрыгивало вверх, и Мари «парила»)
    const legA = 15 * g * Math.abs(Math.sin(ph)) * Math.PI / 180;
    const bob = -goatH * 0.33 * (1 - Math.cos(legA));
    const idleHead = reduce ? 0 : (Math.sin(t * 0.7) * 2 + Math.sin(t * 1.9) * 0.6) * (1 - g) + Math.sin(ph * 2) * 2.2 * g;
    const wag = reduce ? 0 : Math.sin(t * 9) * (3 + s.wag * 12) + Math.sin(t * 1.3) * 3;
    goat.style.opacity = s.alpha;
    goat.style.transform = `translate(${s.x * W - goatW / 2}px, ${-(floorY + s.y + bob) + goatH * 0.02}px)`;
    flip.style.transform = `scaleX(${s.face})`;
    const pose = Math.max(s.bow, s.reach);
    rig.style.opacity = 1 - pose;
    rig.style.transform = `rotate(${s.tilt + Math.sin(ph) * 1.2 * g}deg) scale(1, ${1 + breath})`;
    bowImg.style.opacity = s.bow; bowImg.style.transform = `scale(${0.97 + 0.03 * s.bow}, ${1 + breath})`;
    reachImg.style.opacity = s.reach; reachImg.style.transform = `scale(${0.97 + 0.03 * s.reach}, ${1 + breath})`;
    head.style.transform = `rotate(${s.head + idleHead}deg)`;
    tail.style.transform = `rotate(${wag}deg)`;
    const amp = 15 * g, sw = Math.sin(ph);
    legs.A.style.transform = `rotate(${sw * amp}deg)`;
    legs.D.style.transform = `rotate(${sw * amp * 0.9}deg)`;
    legs.B.style.transform = `rotate(${-sw * amp}deg)`;
    legs.C.style.transform = `rotate(${-sw * amp * 0.9}deg)`;
    shadow.style.opacity = 1 - pose * 0.3;
    // Щелкунчик «дышит» как деревянная игрушка: чуть покачивается
    if (toyState.on && !toyState.busy) { toyState.rot = reduce ? 0 : Math.sin(t * 1.6) * 1.2; placeToy(); }
    if (nutState.on && !nutState.busy) { nutState.bob = reduce ? 0 : Math.sin(t * 2.4) * nutH * 0.08; placeNut(); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ── Время ──
  let run = 0;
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
  function to(props, dur, t, e = ease) {
    const from = {}; for (const k in props) from[k] = s[k];
    return tween(dur, p => { for (const k in props) s[k] = from[k] + (props[k] - from[k]) * p; }, t, e);
  }
  const smoothWalk = p => { const a = .18; if (p < a) return (p * p) / (2 * a * (1 - a)); if (p > 1 - a) return 1 - ((1 - p) * (1 - p)) / (2 * a * (1 - a)); return (p - a / 2) / (1 - a); };
  async function walkTo(x1, dur, t) {
    const x0 = s.x, dir = Math.sign(x1 - x0) || 1;
    if (s.face !== dir) await to({ face: dir }, 520, t);
    const stride = goatW * 0.33 / W;
    await to({ gait: 1 }, 240, t, easeOut);
    let last = s.x;
    await tween(dur, p => {
      const pos = x0 + (x1 - x0) * smoothWalk(p);
      s.phase += Math.abs(pos - last) / stride * Math.PI; last = pos; s.x = pos;
    }, t, x => x);
    await to({ phase: Math.round(s.phase / Math.PI) * Math.PI, gait: 0 }, 380, t, easeOut);
  }
  // Точка копытца Мари в позе «открытие подарка»
  const hoof = () => ({ x: s.x * W + s.face * goatW * 0.27, y: H - floorY - goatH * 0.95 });

  // ── Коробки ──
  const box = [0, 1, 2].map(() => ({ lift: 0, rot: 0, scale: 1 }));
  const boxX = i => X.box(i) * W;
  function placeBoxes() {
    boxes.forEach((b, i) => {
      const o = box[i];
      b.style.transform = `translate(${boxX(i) - giftW / 2}px, ${-floorY - o.lift}px) rotate(${o.rot}deg) scale(${o.scale})`;
      b.style.transformOrigin = '50% 100%';
      const h = boxHits[i];
      h.style.left = (boxX(i) - giftW * 0.62) + 'px'; h.style.width = giftW * 1.24 + 'px';
      h.style.top = (H - floorY - giftH * 1.25) + 'px'; h.style.height = giftH * 1.4 + 'px';
    });
  }

  // ── Щелкунчик-игрушка ──
  const toyState = { on: false, busy: false, x: 0, lift: 0, scale: 1, rot: 0, sy: 1, alpha: 0 };
  function placeToy() {
    const o = toyState;
    toy.style.opacity = o.alpha;
    toy.style.transform = `translate(${o.x - toyW / 2}px, ${-floorY - o.lift}px) rotate(${o.rot}deg) scale(${o.scale}, ${o.scale * o.sy})`;
    toyHit.style.left = (o.x - toyW * 0.8) + 'px'; toyHit.style.width = toyW * 1.6 + 'px';
    toyHit.style.top = (H - floorY - o.lift - toyH * 1.05) + 'px'; toyHit.style.height = toyH * 1.1 + 'px';
  }
  // Рот Щелкунчика (в рисунке игрушка смотрит вправо): нижняя челюсть
  const mouth = () => ({ x: toyState.x + toyW * 0.36, y: H - floorY - toyState.lift - toyH * 0.83 });

  // ── Орех ──
  const nutState = { on: false, busy: false, x: 0, y: 0, bob: 0, alpha: 0, scale: 1, crack: 0, fall: 0 };
  function placeNut() {
    const o = nutState;
    nut.style.opacity = o.alpha;
    nut.style.transform = `translate(${o.x - nutW / 2}px, ${o.y - H + nutH / 2 + o.bob}px) scale(${o.scale})`;
    const c = o.crack, f = o.fall;
    nutL.style.transform = `translate(${-c * nutW * 0.35}px, ${f * nutH * 2.2}px) rotate(${-c * 28 - f * 40}deg)`;
    nutR.style.transform = `translate(${c * nutW * 0.35}px, ${f * nutH * 2.2}px) rotate(${c * 28 + f * 40}deg)`;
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
    if (muted) return; const a = audio(); const t = a.currentTime + when;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  const bell = (f, when = 0, vol = 0.06) => { tone(f, 1.6, vol, 'sine', when); tone(f * 2.01, 0.7, vol * .3, 'sine', when); tone(f * 3, .35, vol * .12, 'triangle', when); };
  function shimmer() { [1318.5, 1568, 1760, 2093, 2349.3].forEach((f, i) => tone(f, .9, .02, 'sine', i * .07)); }
  // «Щёлк»: короткий шумовой удар + деревянный стук
  function crack() {
    if (muted) return; const a = audio(), t = a.currentTime;
    const len = Math.floor(a.sampleRate * 0.09), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    const n = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    n.buffer = buf; f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 1.2; g.gain.value = 0.5;
    n.connect(f).connect(g).connect(a.destination); n.start(t);
    tone(180, .12, .08, 'triangle'); tone(320, .08, .05, 'square', .01);
  }
  soundBtn.addEventListener('click', () => {
    muted = !muted; soundBtn.setAttribute('aria-pressed', String(!muted));
    soundBtn.textContent = muted ? 'Звук выкл.' : 'Звук вкл.';
  });

  // ── Искры ──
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
  function burst(x, y, n = 18) {
    for (let i = 0; i < n; i++) {
      const sp = document.createElement('span'); sp.className = 'spark'; world.appendChild(sp);
      const a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 70;
      sp.animate([
        { transform: `translate(${x}px, ${y}px) scale(.4)`, opacity: 1 },
        { transform: `translate(${x + Math.cos(a) * d}px, ${y + Math.sin(a) * d}px) scale(.8)`, opacity: 0 }
      ], { duration: reduce ? 200 : 900 + Math.random() * 600, delay: i * 20, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' }).onfinish = () => sp.remove();
    }
  }

  // ── Касания ──
  let pickResolve = null, toyResolve = null;
  boxHits.forEach((h, i) => h.addEventListener('click', () => { if (pickResolve) { const r = pickResolve; pickResolve = null; r(i); } }));
  toyHit.addEventListener('click', () => { if (toyResolve) { const r = toyResolve; toyResolve = null; r(); } });

  // ── Маленькое чудо из коробки (у каждой своё) ──
  function surprise(i, x, y) {
    const K = [['★', '#FFD86B', 'звёзды'], ['❄', '#F4FAFF', 'снег'], ['♪', '#FFE3A3', 'ноты']][i];
    if (i === 2) [659.25, 783.99, 987.77, 1174.66, 987.77, 1318.5].forEach((f, j) => tone(f, .5, .03, 'triangle', j * .16));
    else if (i === 1) [2093, 2349.3, 2637, 3136].forEach((f, j) => tone(f, .7, .015, 'sine', j * .12));
    else [1046.5, 1567.98, 2093].forEach((f, j) => bell(f, j * .1, .03));
    for (let k = 0; k < 14; k++) {
      const e = document.createElement('span'); e.className = 'boxmagic'; e.textContent = K[0]; e.style.color = K[1]; world.appendChild(e);
      const dx = (Math.random() - .5) * giftW * 3, up = H * (.12 + Math.random() * .22), sz = .7 + Math.random() * .9;
      e.animate([
        { transform: `translate(${x}px, ${y}px) scale(.3) rotate(0deg)`, opacity: 0 },
        { transform: `translate(${x + dx * .5}px, ${y - up * .6}px) scale(${sz}) rotate(${(Math.random() - .5) * 90}deg)`, opacity: 1, offset: .35 },
        { transform: `translate(${x + dx}px, ${y - up}px) scale(${sz * .8}) rotate(${(Math.random() - .5) * 180}deg)`, opacity: 0 }
      ], { duration: reduce ? 200 : 1500 + Math.random() * 700, delay: k * 50, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' }).onfinish = () => e.remove();
    }
  }
  // ── Сброс ──
  let seenProgramme = false;
  const startPressed = new Promise(res => $('startBtn').addEventListener('click', res, { once: true }));
  function reset() {
    stage.classList.remove('open'); stage.classList.add('instant'); requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.remove('instant')));
    run++;
    stage.classList.remove('shown');
    Object.assign(s, { x: X.start(), y: 0, tilt: 0, head: 0, wag: 0, face: -1, gait: 0, phase: 0, bow: 0, reach: 0, alpha: 0 });
    boxes.forEach((b, i) => { b.hidden = true; b.classList.remove('gone'); b.querySelector('img').src = 'assets/gift_closed.webp'; Object.assign(box[i], { lift: 0, rot: 0, scale: 1 }); });
    boxHits.forEach(h => { h.hidden = true; }); toyHit.hidden = true;
    Object.assign(toyState, { on: false, busy: false, x: 0, lift: 0, scale: 1, rot: 0, sy: 1, alpha: 0 });
    Object.assign(nutState, { on: false, busy: false, x: 0, y: 0, bob: 0, alpha: 0, scale: 1, crack: 0, fall: 0 });
    nut.classList.remove('cracked');
    placeBoxes(); placeToy(); placeNut();
    reward.hidden = true; hideHint();
    world.querySelectorAll('.goldnut, .boxmagic').forEach(n => n.remove());
    $('giftModal').classList.remove('in'); $('giftModal').hidden = true;
    pickResolve = toyResolve = null;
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

      // 1. Гостиная, Мари входит справа и кланяется
      stage.classList.add('shown');
      const r = stage.getBoundingClientRect();
      if (r.bottom > innerHeight || r.top < 0) stage.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      // занавес раскрывается — каждое окно начинается как сцена
      await wait(400, t);
      stage.classList.add('open');
      [392, 523.25, 659.25, 783.99].forEach((f, i) => bell(f, i * .2, .035));
      await wait(1700, t);
      await wait(900, t);
      s.alpha = 1; bell(392, 0, .05);
      await walkTo(X.goat(), 2800, t);
      await wait(250, t);
      await to({ head: 10 }, 450, t);
      bell(659.25); bell(987.77, 0.25);
      burst(s.x * W, H - floorY - goatH * 0.55, 12); await to({ bow: 1, head: 14 }, 180, t);
      await wait(1100, t);
      burst(s.x * W, H - floorY - goatH * 0.55, 12); await to({ bow: 0, head: 6 }, 180, t);
      await to({ head: -2 }, 450, t);

      // 2. Мари колдует — под ёлкой появляются три коробки
      burst(s.x * W, H - floorY - goatH * 0.55, 12); await to({ reach: 1 }, 180, t);
      const h = hoof();
      sparks(h.x, h.y, boxX(1), H - floorY - giftH * 0.6, 18); shimmer();
      await wait(500, t);
      for (let i = 0; i < 3; i++) {
        boxes[i].hidden = false; box[i].scale = 0.2; placeBoxes();
        tween(700, p => { box[i].scale = 0.2 + 0.8 * p; box[i].lift = Math.sin(p * Math.PI) * giftH * 0.4; placeBoxes(); }, t, easeOut).catch(() => {});
        tone([523.25, 659.25, 783.99][i], .5, .04, 'triangle');
        await wait(260, t);
      }
      await wait(500, t);
      burst(s.x * W, H - floorY - goatH * 0.55, 12); await to({ reach: 0, head: 4 }, 180, t);

      // 3. Выбрать коробку — Щелкунчик окажется в выбранной, а у каждой коробки своё чудо
      showHint('Выбери любую коробку', boxX(1), H - floorY - giftH * 1.9);
      const pick = await new Promise(res => { pickResolve = res; boxHits.forEach(b => { b.hidden = false; }); placeBoxes(); });
      hideHint(); boxHits.forEach(b => { b.hidden = true; });
      tone(880, .4, .04); s.wag = 1;
      boxes.forEach((b, i) => { if (i !== pick) b.classList.add('gone'); });
      const gx = boxX(pick);
      // Мари подходит к коробке (с той стороны, где стоит) и тянет копытце
      const reachCenter = (gx + giftW * 0.5 + goatW * 0.33) / W;   // рядом с коробкой, не на ней
      await walkTo(reachCenter, 1300, t);
      if (s.face !== -1) await to({ face: -1 }, 520, t);
      to({ wag: 0 }, 900, t).catch(() => {});
      burst(s.x * W, H - floorY - goatH * 0.55, 12); await to({ reach: 1, head: 0 }, 180, t);
      await wait(300, t);
      const h2 = hoof();
      sparks(h2.x, h2.y, gx, H - floorY - giftH * 0.75);
      await wait(900, t);
      const bimg = boxes[pick].querySelector('img');
      bimg.src = 'assets/gift_ajar.webp'; tone(520, .2, .04, 'triangle');
      await wait(420, t);
      bimg.src = 'assets/gift_open.webp';
      [783.99, 987.77, 1174.66].forEach((f, i) => bell(f, i * .14, .05));
      // у каждой коробки своё маленькое чудо: красная — звёзды, зелёная — снежинки, синяя — музыкальная шкатулка
      surprise(pick, gx, H - floorY - giftH * 0.9);
      await wait(1300, t);
      // 4. Щелкунчик поднимается из коробки и встаёт на пол слева от неё
      toyState.on = true; toyState.busy = true;
      Object.assign(toyState, { x: gx, lift: giftH * 0.55, scale: 0.15, alpha: 0 }); placeToy();
      await tween(900, p => { toyState.alpha = Math.min(1, p * 3); toyState.scale = 0.15 + 0.85 * p; toyState.lift = giftH * 0.55 + giftH * 1.4 * Math.sin(p * Math.PI / 2); placeToy(); }, t, easeOut);
      // Щелкунчик спрыгивает подальше влево: между его ртом и мордой Мари должно поместиться место для ореха
      const tx = Math.max(toyW * 0.7, gx - giftW * 1.3 - toyW * 0.5);
      await tween(900, p => { toyState.x = gx + (tx - gx) * p; toyState.lift = (giftH * 1.95) * (1 - p) + Math.sin(p * Math.PI) * giftH * 0.6; toyState.rot = Math.sin(p * Math.PI) * -8; placeToy(); }, t, ease);
      toyState.lift = 0; toyState.rot = 0; placeToy();
      tone(196, .18, .07, 'triangle');
      await tween(260, p => { toyState.sy = 1 - Math.sin(p * Math.PI) * 0.06; placeToy(); }, t, x => x);
      toyState.busy = false;
      burst(s.x * W, H - floorY - goatH * 0.55, 12); await to({ reach: 0, wag: 1, head: -4 }, 180, t);
      boxes[pick].classList.add('gone');
      await wait(500, t);

      // 5. Мари колдует орех к Щелкунчику
      burst(s.x * W, H - floorY - goatH * 0.55, 12); await to({ reach: 1, wag: 0 }, 180, t);
      const h3 = hoof(), m = mouth();
      sparks(h3.x, h3.y, m.x + nutW * 0.7, m.y, 16); shimmer();
      await wait(700, t);
      nutState.on = true; nutState.busy = true;
      Object.assign(nutState, { x: m.x + nutW * 0.7, y: m.y, alpha: 0, scale: 0.3 }); placeNut();
      await tween(600, p => { nutState.alpha = p; nutState.scale = 0.3 + 0.7 * p; placeNut(); }, t, easeOut);
      nutState.busy = false;
      burst(s.x * W, H - floorY - goatH * 0.55, 12); await to({ reach: 0, head: -6 }, 180, t);

      // 6. Нажать на Щелкунчика — он колет орех
      showHint(coarse ? 'Нажми на Щелкунчика' : 'Нажми на Щелкунчика', toyState.x, H - floorY - toyH * 1.25);
      await new Promise(res => { toyResolve = res; toyHit.hidden = false; placeToy(); });
      hideHint(); toyHit.hidden = true;
      toyState.busy = true; nutState.busy = true;
      await tween(140, p => { toyState.sy = 1 - 0.07 * p; toyState.rot = 4 * p; placeToy(); }, t, x => x);
      crack(); nut.classList.add('cracked');
      tween(260, p => { toyState.sy = 0.93 + 0.07 * p; toyState.rot = 4 * (1 - p); placeToy(); }, t, easeOut).catch(() => {});
      await tween(420, p => { nutState.crack = p; placeNut(); }, t, easeOut);
      burst(nutState.x, nutState.y, 24);
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(f, i * .12, .05));
      s.wag = 1;
      await wait(500, t);
      // из ореха поднимается золотое ядрышко — как орех Кракатук из сказки — и раскрывается подарком
      const gn = document.createElement('span'); gn.className = 'goldnut'; world.appendChild(gn);
      const gx0 = nutState.x, gy0 = nutState.y, gy1 = Math.max(H * .22, gy0 - H * .2);
      tween(700, p => { nutState.fall = p; nutState.alpha = 1 - Math.max(0, p - 0.6) / 0.4; placeNut(); }, t, x => x * x).catch(() => {});
      [1046.5, 1318.5, 1567.98, 2093].forEach((f, i) => tone(f, .9, .025, 'sine', i * .15));
      let lb = 0;
      await tween(1500, p => {
        const sz = nutW * (0.5 + 1.1 * p);
        Object.assign(gn.style, { width: sz + 'px', height: sz * 1.1 + 'px', transform: `translate(${gx0 - sz / 2}px, ${gy0 + (gy1 - gy0) * p - sz * .55}px) rotate(${p * 360}deg)`, opacity: Math.min(1, p * 4) });
        if (p - lb > .1) { lb = p; burst(gx0, gy0 + (gy1 - gy0) * p, 4, 40); }
      }, t, easeOut);
      toyState.busy = false;
      s.wag = 1;
      await wait(500, t);
      const gr = gn.getBoundingClientRect();
      burst(gx0, gy1, 30, 110); [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => bell(f, i * .1, .05));
      gn.animate([{ opacity: 1, filter: 'brightness(1)' }, { opacity: 0, filter: 'brightness(2.2)' }], { duration: 500, fill: 'forwards' }).onfinish = () => gn.remove();
      to({ wag: 0 }, 1500, t).catch(() => {});
      // 7. Попап: подарок, слово дня, фраза
      saveWord(); renderPhrase();
      reward.hidden = false;
      openGift(gr);
    } catch (e) { if (e !== 'stop') console.error(e); }
  }

  // ── Данные окна: для окна участницы меняются только они ──
  // Окно Эвелины Гольдман, мастер депиляции (vk.ru/evelina.gold): скидка 20 % на процедуру до 31.01.2027 (Алина 09.12).
  // Картинка подарка — пока сцена окна (Мари и Щелкунчик); пришлёт фото — заменить assets/wallpaper_thumb.jpg на своё.
  const DAY = {
    date: 15, word: 'тем,',
    gift: {
      title: 'Подарок дня: скидка 20 % на депиляцию', lead: 'На любую процедуру. До 31 января 2027.', how: 'и пришли ей слово дня',
      art: 'assets/wallpaper_thumb.jpg', artAlt: 'Мари и Щелкунчик у ёлки',
      cta: { text: 'Написать Эвелине', href: 'https://vk.ru/evelina.gold' },
    },
    from: { name: 'Эвелины', initials: 'Э', role: 'Мастер депиляции в Мурманске', link: 'https://vk.ru/evelina.gold', linkText: 'Посмотреть работы' },
  };

  // ── Попап подарка ──
  const modal = $('giftModal');
  let lastFocus = null;
  function fillGift() {
    const g = DAY.gift, f = DAY.from;
    $('giftTitle').textContent = g.title; $('giftLead').textContent = g.lead;
    $('giftArt').src = g.art; $('giftArt').alt = g.artAlt;
    $('fromName').textContent = f.name; $('giftBy').textContent = f.name; $('giftBy').href = f.link; $('fromAva').textContent = f.initials; $('fromRole').textContent = f.role;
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

  const ready = () => { measure(); renderPhrase(); play(); };
  if (document.readyState === 'complete') ready(); else addEventListener('load', ready);
})();
