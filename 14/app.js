// Адвент «Щелкунчик» — окно 14 декабря «Ёлка растёт».
// Логика: Дроссельмейер выходит и кланяется → колдует копытцем, гаснет свет →
// человек ведёт пальцем вверх: ёлка растёт, ярус за ярусом загораются свечи, камера поднимается →
// звезда вспыхивает, с верхушки падает подарок → коснуться → Дроссельмейер открывает его → попап.
(() => {
  'use strict';

  // ── Окно загорается в свой день в 9:00 по Москве. Раньше — силуэт героя и таймер.
  //    Посмотреть заранее (участницам, Алине): добавить к адресу ?preview. Проверка дат: ?today=2026-12-14T10:00
  const DAY_OPEN = new Date('2026-12-14T09:00:00+03:00');
  const qs = new URLSearchParams(location.search);
  const nowT = qs.get('today') ? new Date(qs.get('today') + '+03:00') : new Date();
  if (nowT < DAY_OPEN && !qs.has('preview')) {
    const wrap = document.querySelector('.stage-wrap');
    document.getElementById('reward')?.remove();
    const left = () => { const s = Math.max(0, (DAY_OPEN - (qs.get('today') ? nowT : new Date())) / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return d ? `${d}\u00a0д ${h}\u00a0ч` : `${h}\u00a0ч ${m}\u00a0мин`; };
    wrap.innerHTML = `<div class="locked-card">
      <img class="lc-goat" src="../assets/goat_14.webp" alt="">
      <p class="lc-riddle">У него монокль и ключ от\u00a0любого чуда</p>
      <h2>Окно загорится 14&nbsp;декабря в&nbsp;9:00</h2>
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
  const treeBox = $('treeBox'), treeImg = $('treeImg'), treeHalo = $('treeHalo'), treeLights = $('treeLights'), starFlare = $('starFlare');
  const goat = $('goat'), flip = $('flip'), rig = $('rig');
  const head = $('head'), tail = $('tail'), shadow = $('shadow'), bowImg = $('bowImg'), reachImg = $('reachImg');
  const legs = { A: $('legA'), B: $('legB'), C: $('legC'), D: $('legD') };
  const presentsEl = $('presents');
  const gift = $('gift'), giftImg = $('giftImg'), giftHit = $('giftHit');
  const hint = $('hint'), showMe = $('showMe'), swipeUp = $('swipeUp');
  const reward = $('reward'), replayBtn = $('replay'), soundBtn = $('sound');
  ['ajar', 'open'].forEach(k => { const i = new Image(); i.src = `assets/gift_${k}.webp`; });

  // ── Комната «cover» и ёлка (координаты — в пикселях картинки 1150 × 766) ──
  const IMG_W = 1150, IMG_H = 766;
  const TREE = { left: 0, top: 0, w: 440, h: 560, baseX: 205, baseY: 548, starY: 44 };
  // Свечи на ёлке, снизу вверх (в пикселях вырезанной ёлки 440 × 560)
  const CANDLES = [[42, 382], [350, 328], [230, 310], [108, 243], [306, 170], [326, 165], [141, 122], [260, 63]];
  const NOTES = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5];
  const GROW_MIN = 0.32, GROW_MAX = 1;                  // ёлочка вырастает из маленькой ровно до потолка комнаты (выше картинки нет — не уходим в пустоту)
  const lights = CANDLES.map(([x, y]) => {
    const el = document.createElement('span'); el.className = 'tl';
    el.style.left = (x / TREE.w * 100) + '%'; el.style.top = (y / TREE.h * 100) + '%';
    el.style.animationDelay = (-Math.random() * 2.6) + 's';
    treeLights.appendChild(el); return el;
  });

  let W = 0, H = 0, goatH = 0, goatW = 0, floorY = 0, giftW = 0, giftH = 0;
  let sc = 1, roomL = 0, roomT = 0;
  const portrait = () => H > W;
  function measure() {
    const r = stage.getBoundingClientRect();
    W = r.width; H = r.height;
    sc = Math.max(W / IMG_W, H / IMG_H);
    const rw = IMG_W * sc, rh = IMG_H * sc;
    roomL = (W - rw) * (portrait() ? 0.02 : 0.42);           // на телефоне видна вся ёлка
    roomT = 0;                                               // верх комнаты у верха сцены: звезда под потолком видна
    Object.assign(room.style, { left: roomL + 'px', top: roomT + 'px', width: rw + 'px', height: rh + 'px' });
    const Hs = Math.min(H, W * 4 / 3);
    goatH = Hs * (portrait() ? 0.36 : 0.47);
    goatW = goatH * 651 / 720;
    goat.style.height = goatH + 'px'; goat.style.width = goatW + 'px';
    floorY = H * 0.085;
    giftH = Hs * (portrait() ? 0.13 : 0.16);
    giftW = giftH * (332 / 311);
    gift.style.width = giftW + 'px'; gift.style.height = giftH + 'px';
    placeGift(); applyGrow(); applyCam();
  }
  const imgX = ix => roomL + ix * sc, imgY = iy => roomT + iy * sc;
  // Точка на ёлке с учётом роста (k): масштаб от основания ствола
  const treePt = (tx, ty, k = s.k) => ({
    x: imgX(TREE.baseX + (TREE.left + tx - TREE.baseX) * k),
    y: imgY(TREE.baseY + (TREE.top + ty - TREE.baseY) * k),
  });
  const X = {
    start: () => 1.14,
    goat: () => portrait() ? 0.77 : 0.64,   // 11.12: на телефоне правее — подарок падает между ёлкой и героем, не за него
    giftLand: () => imgX(portrait() ? 262 : 385) / W,   // 11.12: на телефоне — к подаркам под ёлкой, далеко от героя
  };

  // ── Состояние: только плавные числа, кадр рисуется из них ──
  const s = { x: 1.2, y: 0, tilt: 0, head: 0, wag: 0, face: -1, gait: 0, phase: 0, bow: 0, reach: 0, alpha: 0, k: GROW_MIN, grow: 0, cam: 0 };
  const t0 = performance.now();
  function frame(now) {
    const t = (now - t0) / 1000, g = s.gait, ph = s.phase;
    const breath = reduce ? 0 : Math.sin(t * 1.8) * 0.012 * (1 - g);
    // на ходу не подпрыгивает вверх (копыта отрывались — «парил»), а опускается на подъём копыта при взмахе ноги
    const legA = 16 * g * Math.abs(Math.sin(ph)) * Math.PI / 180;
    const bob = -goatH * 0.33 * (1 - Math.cos(legA));
    const idleHead = reduce ? 0 : (Math.sin(t * 0.7) * 2 + Math.sin(t * 1.9) * 0.6) * (1 - g) + Math.sin(ph * 2) * 2.2 * g;
    const wag = reduce ? 0 : Math.sin(t * 9) * (3 + s.wag * 12) + Math.sin(t * 1.3) * 3;
    goat.style.opacity = s.alpha;
    // в рисунке под копытами 1,7 % прозрачного запаса — опускаем фигуру на него, чтобы копыта стояли на полу
    goat.style.transform = `translate(${s.x * W - goatW / 2}px, ${-(floorY + s.y + bob) + goatH * 0.017}px)`;
    flip.style.transform = `scaleX(${s.face})`;
    const pose = Math.max(s.bow, s.reach);
    rig.style.opacity = 1 - pose;
    rig.style.transform = `rotate(${s.tilt + Math.sin(ph) * 1.2 * g}deg) scale(1, ${1 + breath})`;
    bowImg.style.opacity = s.bow; bowImg.style.transform = `scale(${0.97 + 0.03 * s.bow}, ${1 + breath})`;
    reachImg.style.opacity = s.reach; reachImg.style.transform = `scale(${0.97 + 0.03 * s.reach}, ${1 + breath})`;
    head.style.transform = `rotate(${s.head + idleHead}deg)`;
    tail.style.transform = `rotate(${wag}deg)`;
    const amp = 16 * g, sw = Math.sin(ph);                  // диагональная походка
    legs.A.style.transform = `rotate(${sw * amp}deg)`;
    legs.D.style.transform = `rotate(${sw * amp * 0.9}deg)`;
    legs.B.style.transform = `rotate(${-sw * amp}deg)`;
    legs.C.style.transform = `rotate(${-sw * amp * 0.9}deg)`;
    shadow.style.opacity = 1 - pose * 0.3;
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

  // Шаг: фаза ног привязана к пройденному пути — копыта не «буксуют»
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

  // ── Ёлка и камера ──
  let lit = 0;
  function applyGrow() {
    const p = s.grow;
    s.k = GROW_MIN + (GROW_MAX - GROW_MIN) * ease(p);
    treeBox.style.transform = `scale(${s.k})`;
    // коробки под ёлкой растут вместе с ней (с утра они маленькие, как в окне 13) и к концу отъезжают из-за кулисы
    presentsEl.style.transform = `translateX(${18 * (s.k - GROW_MIN) / (1 - GROW_MIN)}%) scale(${s.k})`;
    const night = stage.classList.contains('is-night');
    treeImg.style.filter = night ? `brightness(${0.5 + 0.55 * p}) saturate(${0.8 + 0.25 * p})` : '';
    treeHalo.style.opacity = night ? p : 0;
  }
  function applyCam() { world.style.transform = `translateY(${s.cam}px)`; }
  // Камера поднимается так, чтобы звезда оставалась в кадре
  const camFor = () => Math.max(0, Math.min(H * 0.2, H * 0.05 - treePt(TREE.baseX, TREE.starY).y));   // на случай очень узкого экрана
  function setGrow(p) {
    s.grow = Math.max(s.grow, Math.min(1, p));
    applyGrow();
    s.cam = camFor(); applyCam();
    s.head = -14 * s.grow;                                    // Дроссельмейер смотрит вверх
    const need = Math.floor(s.grow * (CANDLES.length + 1));
    while (lit < Math.min(need, CANDLES.length)) { lights[lit].classList.add('on'); bell(NOTES[lit], 0, .045); lit++; }
    placeSwipe();
  }
  function placeSwipe() {
    const p = treePt(TREE.w * 0.62, TREE.h * 0.55);
    swipeUp.style.left = p.x + 'px'; swipeUp.style.top = (p.y + s.cam - 40) + 'px';
  }

  // ── Коробка ──
  let giftX = 0, giftLift = 0, giftRot = 0;
  function placeGift() {
    gift.style.transform = `translate(${giftX - giftW / 2}px, ${-floorY - giftLift}px) rotate(${giftRot}deg)`;
    giftHit.style.left = (giftX - giftW * 0.7) + 'px';
    giftHit.style.width = giftW * 1.4 + 'px';
    giftHit.style.top = (H - floorY - giftLift - giftH * 1.2 + s.cam) + 'px';
    giftHit.style.height = giftH * 1.4 + 'px';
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

  // ── Жест «вверх»: тянуть пальцем или мышью в любом месте сцены ──
  let growResolve = null, dragY = null, idleTimer = null;
  const growing = () => !!growResolve;
  function nudge() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => { if (growing()) showMe.hidden = false; }, 9000);
  }
  function finishGrow() { if (growResolve) { const r = growResolve; growResolve = null; r(); } }
  stage.addEventListener('pointerdown', e => {
    if (!growing()) return;
    dragY = e.clientY; audio();
    try { stage.setPointerCapture(e.pointerId); } catch {}
  });
  stage.addEventListener('pointermove', e => {
    if (!growing() || dragY === null) return;
    const dy = dragY - e.clientY; dragY = e.clientY;
    if (dy > 0) {
      setGrow(s.grow + dy / (H * 0.8));
      hideHint(); swipeUp.classList.remove('on'); nudge();
      if (s.grow >= 1) finishGrow();
    }
  });
  const endDrag = () => { dragY = null; };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);
  // Клавиатура: стрелка вверх
  addEventListener('keydown', e => {
    if (!growing() || e.key !== 'ArrowUp') return;
    e.preventDefault(); setGrow(s.grow + 0.12); if (s.grow >= 1) finishGrow();
  });
  // Кнопка-подсказка: ёлка дорастает сама
  showMe.addEventListener('click', () => {
    if (!growing()) return; showMe.hidden = true; audio();
    const from = s.grow, t = run;
    tween(3200, p => setGrow(from + (1 - from) * p), t, x => x).then(finishGrow).catch(() => {});
  });

  let giftResolve = null;
  giftHit.addEventListener('click', () => { if (giftResolve) { const r = giftResolve; giftResolve = null; r(); } });

  // ── Сброс ──
  let timers = [], seenProgramme = false;
  const startPressed = new Promise(res => $('startBtn').addEventListener('click', res, { once: true }));
  function reset() {
    stage.classList.remove('open'); stage.classList.add('instant'); requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.remove('instant')));
    run++; timers.forEach(clearTimeout); timers = []; clearTimeout(idleTimer);
    stage.classList.remove('is-night', 'tree-lit', 'shown', 'growing');
    Object.assign(s, { x: X.start(), y: 0, tilt: 0, head: 0, wag: 0, face: -1, gait: 0, phase: 0, bow: 0, reach: 0, alpha: 0, k: GROW_MIN, grow: 0, cam: 0 });
    lit = 0; lights.forEach(l => l.classList.remove('on')); starFlare.classList.remove('on');
    applyGrow(); applyCam();
    gift.hidden = true; gift.classList.remove('opened', 'hidden-under'); giftImg.src = 'assets/gift_closed.webp';
    giftRot = 0; giftHit.hidden = true; reward.hidden = true; showMe.hidden = true;
    swipeUp.classList.remove('on'); hideHint();
    $('giftModal').classList.remove('in'); $('giftModal').hidden = true;
    growResolve = giftResolve = null; dragY = null;
  }

  // ── Спектакль ──
  async function play() {
    reset(); const t = run;
    try {
      // 0. Программка: сначала правила, потом игра (только при первом показе)
      const prog = $('programme');
      if (!seenProgramme) {
        prog.hidden = false;
        await startPressed;
        if (!alive(t)) return;
        seenProgramme = true; audio();
        prog.classList.add('gone'); setTimeout(() => { prog.hidden = true; }, 500);
      } else prog.hidden = true;

      // 1. Гостиная проявляется, Дроссельмейер входит справа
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
      await walkTo(X.goat(), 3000, t);
      await wait(250, t);

      // 2. Кланяется
      await to({ head: 10 }, 450, t);
      bell(659.25); bell(987.77, 0.25);
      burst(s.x * W, H - floorY - goatH * 0.55, 12); await to({ bow: 1, head: 14 }, 180, t);
      await wait(1200, t);
      burst(s.x * W, H - floorY - goatH * 0.55, 12); await to({ bow: 0, head: 6 }, 180, t);
      await to({ head: -4 }, 500, t);
      await wait(300, t);

      // 3. Колдует копытцем в сторону ёлки — свет гаснет
      burst(s.x * W, H - floorY - goatH * 0.55, 12); await to({ reach: 1 }, 180, t);
      const hx = s.x * W + s.face * goatW * 0.25, hy = H - floorY - goatH * 0.98;
      const tc = treePt(TREE.w * 0.5, TREE.h * 0.5);
      sparks(hx, hy, tc.x, tc.y, 18); shimmer();
      await wait(700, t);
      stage.classList.add('is-night'); applyGrow();
      await wait(900, t);
      burst(s.x * W, H - floorY - goatH * 0.55, 12); await to({ reach: 0, head: -6 }, 180, t);
      await wait(500, t);

      // 4. Ёлка растёт: человек ведёт пальцем вверх
      stage.classList.add('growing');
      placeSwipe(); swipeUp.classList.add('on');
      showHint(coarse ? 'Веди пальцем вверх: ёлка растёт' : 'Зажми мышь и веди вверх: ёлка растёт', W * 0.5, H * 0.2);   // над стрелкой, не на ней
      nudge();
      await new Promise(res => { growResolve = res; });
      clearTimeout(idleTimer); showMe.hidden = true; hideHint(); swipeUp.classList.remove('on');
      stage.classList.remove('growing');
      setGrow(1);

      // 5. Звезда вспыхивает
      const star = treePt(TREE.baseX, TREE.starY);
      starFlare.classList.add('on'); stage.classList.add('tree-lit');   // 11.12: свет ёлки на подарки и пол
      burst(star.x, star.y, 22);
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(f, i * .12, .05));
      s.wag = 1;
      await wait(1500, t);

      // 6. С верхушки падает подарок, камера опускается следом
      const gx = X.giftLand() * W;
      giftX = star.x; giftLift = H - floorY - star.y - giftH * 0.3; giftRot = 0; placeGift();
      gift.hidden = false;
      gift.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
      tone(1568, .4, .03);
      const lift0 = giftLift, cam0 = s.cam;
      await tween(2300, p => {
        giftX = star.x + (gx - star.x) * easeOut(Math.min(1, p * 1.4));
        giftLift = lift0 * (1 - p * p);
        giftRot = Math.sin(p * Math.PI * 3) * 10 * (1 - p);
        s.cam = cam0 * (1 - ease(p)); applyCam(); placeGift();
      }, t, x => x);
      tone(220, .25, .06, 'triangle');
      await tween(380, p => { giftLift = Math.sin(p * Math.PI) * giftH * 0.18; placeGift(); }, t, x => x);
      giftLift = 0; giftRot = 0; placeGift();
      s.wag = 0; gift.classList.add('hidden-under');
      await to({ head: 4 }, 500, t);

      // 7. Коснуться подарка — Дроссельмейер подходит и открывает его копытцем
      showHint('Коснись подарка', giftX, H - floorY - giftH * 1.3);
      await new Promise(res => { giftResolve = res; giftHit.hidden = false; placeGift(); });
      hideHint(); giftHit.hidden = true;
      tone(880, .4, .04); s.wag = 1;
      const dir = Math.sign(giftX - s.x * W) || -1;
      const reachCenter = (giftX - dir * (giftW * 0.5 + goatW * (portrait() ? 0.4 : 0.22))) / W;   // 11.12: на телефоне голова не нависает над коробкой   // рядом с коробкой, не на ней
      await walkTo(reachCenter, 1500, t);
      if (s.face !== dir) await to({ face: dir }, 420, t);   // 11.12: дойдя, поворачивается к подарку — колдует на него, а не от него
      to({ wag: 0 }, 900, t).catch(() => {});
      await to({ head: -6 }, 300, t);
      burst(s.x * W, H - floorY - goatH * 0.55, 12); await to({ reach: 1, head: 0 }, 180, t);
      await wait(400, t);
      const hoofX = s.x * W + s.face * goatW * 0.25, hoofY = H - floorY - goatH * 0.98;
      sparks(hoofX, hoofY, giftX, H - floorY - giftH * 0.75);
      gift.classList.remove('hidden-under');
      await wait(900, t);
      giftImg.src = 'assets/gift_ajar.webp'; tone(520, .2, .04, 'triangle');
      await wait(450, t);
      giftImg.src = 'assets/gift_open.webp'; gift.classList.add('opened');
      [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => bell(f, i * .14, .05));
      await wait(1000, t);
      burst(s.x * W, H - floorY - goatH * 0.55, 12); await to({ reach: 0, wag: 1 }, 180, t);
      await wait(600, t);
      to({ wag: 0 }, 1500, t).catch(() => {});

      // 8. Попап: подарок, слово дня, фраза
      saveWord(); renderPhrase();
      reward.hidden = false;
      openGift(document.getElementById('gift')?.getBoundingClientRect());
    } catch (e) { if (e !== 'stop') console.error(e); }
  }

  // ── Данные окна: для окна участницы меняются только они ──
  // Окно 14 — Дарья Фотопроекты (условия прислала 03.12, подпись утверждена 04.12)
  const DAY = {
    date: 14, word: 'приходит',
    gift: {
      title: 'Подарок дня: −50 % на фотопроект', lead: 'Скидка 50 % на участие в любом фотопроекте Дарьи, 30 минут. Для всех, действует до лета.', how: 'и пришли ей слово дня',
      art: 'assets/gift_photo.jpg', artAlt: 'Снимок-полароид: Дроссельмейер у большой ёлки',
      cta: { text: 'Написать Дарье', href: 'https://vk.ru/fotoproekty051' },
    },
    from: { name: 'Дарьи', initials: 'Д', role: 'Фотопроекты в Мурманске', link: 'https://vk.ru/fotoproekty051', linkText: 'Посмотреть фотопроекты' },
  };
  // ── Попап подарка ──
  const modal = $('giftModal');
  let lastFocus = null;
  function fillGift() {
    const g = DAY.gift, f = DAY.from;
    $('giftTitle').textContent = g.title; $('giftLead').textContent = g.lead;
    $('giftArt').src = g.art; $('giftArt').alt = g.artAlt;
    $('fromName').textContent = f.name; $('giftBy').textContent = f.name; $('giftBy').href = f.link; { const av = $('fromAva'); av.textContent = ''; av.style.backgroundImage = 'url(../assets/' + (f.initials === 'АК' ? 'alina' : 'head_14') + '.webp)'; } $('fromRole').textContent = f.role;
    $('fromLink').href = f.link; $('fromLinkText').textContent = f.linkText;
    $('fromLink').hidden = f.link === g.cta.href;   // кнопка действия уже ведёт туда же — вторую не показываем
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
    $('dwWord').textContent = DAY.word;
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
