// Адвент «Щелкунчик» — окно 13 декабря «Марш».
// Логика как в «Анастасии»: сначала маленький поиск, потом действие.
// 1) В темноте свечой найти кисть → потянуть → занавес.
// 2) Коза-перекладка выходит шагом, смотрит на зрителя, кланяется (готовый рисунок поклона с перетеканием).
// 3) Второй поиск: подарок под ёлкой → коснуться → коробка плывёт к козе → коза встаёт и тянет копытце (готовый рисунок) → подарок → прыжок радости.
(() => {
  'use strict';

  // ── 11.12: пробный режим закрыт. Окно загорается 13 декабря в 9:00 по Москве, раньше — силуэт и таймер.
  //    Посмотреть заранее: ?preview. Проверка дат: ?today=2026-12-13T10:00
  const DAY_OPEN = new Date('2026-12-13T09:00:00+03:00');
  const qs = new URLSearchParams(location.search);
  const nowT = qs.get('today') ? new Date(qs.get('today') + '+03:00') : new Date();
  if (nowT < DAY_OPEN && !qs.has('preview')) {
    const wrap = document.querySelector('.stage-wrap');
    document.getElementById('reward')?.remove();
    const left = () => { const s = Math.max(0, (DAY_OPEN - (qs.get('today') ? nowT : new Date())) / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return d ? `${d} д ${h} ч` : `${h} ч ${m} мин`; };
    wrap.innerHTML = `<div class="locked-card">
      <img class="lc-goat" src="../assets/goat_13.webp" alt="">
      <p class="lc-riddle">Кто первым выйдет на сцену?</p>
      <h2>Окно загорится 13&nbsp;декабря в&nbsp;9:00</h2>
      <p class="lc-timer">Осталось <b id="lcLeft">${left()}</b></p>
      <a class="btn" href="../">Ко всем окнам</a>
    </div>`;
    setInterval(() => { const el = document.getElementById('lcLeft'); if (el) el.textContent = left(); }, 30000);
    return;
  }

  // ── Вариант оформления ──
  const variant = 'D';                                       // публикация: только вариант Г
  document.body.classList.add('v-' + variant);
  document.querySelectorAll('img').forEach(i => i.setAttribute('data-pin-nopin', 'true'));
  document.querySelectorAll('.variants a').forEach(a => { if (a.getAttribute('href') === '?v=' + variant) a.setAttribute('aria-current', 'true'); });

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = id => document.getElementById(id);
  const stage = $('stage'), goat = $('goat'), flip = $('flip'), rig = $('rig');
  const head = $('head'), tail = $('tail'), collar = $('collar'), shadow = $('shadow'), bowImg = $('bowImg'), reachImg = $('reachImg');
  const legs = { A: $('legA'), B: $('legB'), C: $('legC'), D: $('legD') };
  const gift = $('gift'), giftImg = $('giftImg'), giftHit = $('giftHit'), spot = $('spot');
  const cord = $('cord'), cordLine = $('cordLine'), tassel = $('tassel');
  const dark = $('dark'), candle = $('candle'), showMe = $('showMe');
  const dusk = $('dusk'), cglows = $('cglows'), winsnow = $('winsnow'), wctx = winsnow.getContext('2d');
  const hint = $('hint'), reward = $('reward'), replayBtn = $('replay'), soundBtn = $('sound');
  ['ajar', 'open'].forEach(k => { const i = new Image(); i.src = `assets/gift_${k}.webp`; });

  // ── Геометрия ──
  let W = 0, H = 0, goatH = 0, goatW = 0, floorY = 0, giftW = 0, giftH = 0;
  const portrait = () => H > W;
  function measure() {
    const r = stage.getBoundingClientRect();
    W = r.width; H = r.height;
    const Hs = Math.min(H, W * 4 / 3);                     // на высоком экране (вариант В) считаем от ширины
    goatH = Hs * (portrait() ? 0.34 : 0.41);
    goatW = goatH * 853 / 960;
    goat.style.height = goatH + 'px'; goat.style.width = goatW + 'px';
    floorY = H * 0.085;
    if (variant === 'A') {
      // Рамка театра 1150 × 766 лежит «cover»: считаем, где на экране проём и паркет
      const sc = Math.max(W / 1150, H / 766), ox = (W - 1150 * sc) / 2, oy = (H - 766 * sc) / 2;
      const px = f => ox + f * 1150 * sc, py = f => oy + f * 766 * sc;
      const bd = stage.querySelector('.backdrop');
      bd.style.left = px(0.16) + 'px'; bd.style.width = (px(0.84) - px(0.16)) + 'px';
      bd.style.top = py(0.19) + 'px'; bd.style.height = (py(0.83) - py(0.19)) + 'px';
      bd.style.objectPosition = portrait() ? '12% 50%' : '42% 50%';  // на телефоне видна ёлка
      floorY = H - py(0.865);                                // копыта — на середине паркета
    }
    else stage.querySelector('.backdrop').style.objectPosition = portrait() ? '14% 50%' : '';   // на телефоне видна маленькая ёлка
    giftH = Hs * 0.125;               // подарок под маленькой ёлкой — по размеру ёлки, не больше её
    giftW = giftH * (332 / 311);
    gift.style.width = giftW + 'px'; gift.style.height = giftH + 'px';
    placeGift(); placeGlows();
  }
  // Где стоят герои (доля ширины сцены, центр)
  const X = {
    // на телефоне (11.12) коза выходит из правой кулисы и встаёт справа: не проходит мимо подарка и не закрывает его
    start: () => variant === 'A' ? (portrait() ? 1.25 : 0.1) : (portrait() ? 1.2 : -0.12),
    goat: () => portrait() ? 0.74 : 0.52,   // на компьютере правее: подарок отодвинут от нарисованной зелёной коробки
    tree: () => variant === 'A' ? (portrait() ? 0.17 : 0.33) : imgMap ? Math.max(0.1, imgMap(305, 0).x / W) : (portrait() ? 0.14 : 0.29),   // справа от маленькой ёлки, там же, куда подарок прилетает в окне 14
  };

  // ── Огоньки дома: точки пламени на картинке гостиной 1150 × 766 (по порядку, как их зажигает огонёк) ──
  // Ёлка в 13 — та же маленькая, с которой начинается окно 14 (там она вырастает): масштаб 0,32 от основания ствола (205, 548)
  const TK = 0.32, tp = (x, y) => [205 + (x - 205) * TK, 548 + (y - 548) * TK];
  const LIGHTS = [
    ...[[42, 380], [107, 242], [142, 128], [230, 312], [350, 338], [306, 178], [327, 175], [261, 75]].map(([x, y]) => [...tp(x, y), 'c', TK + .25]),
    [...tp(207, 45), 'star', TK + .2], [597, 262, 'c'], [624, 248, 'c'], [651, 262, 'c'], [880, 150, 'c'], [1126, 150, 'c'], [1050, 455, 'big'],
  ];
  const glowEls = LIGHTS.map(([, , k]) => { const g = document.createElement('span'); g.className = 'cglow' + (k === 'c' ? '' : ' ' + k); cglows.appendChild(g); return g; });
  let imgMap = null;
  function placeGlows() {
    const bd = stage.querySelector('.backdrop'); if (!bd) return;
    const op = getComputedStyle(bd).objectPosition.split(' ').map(v => parseFloat(v) / 100);
    const sc = Math.max(W / 1150, H / 766), ox = (W - 1150 * sc) * (isNaN(op[0]) ? .5 : op[0]), oy = (H - 766 * sc) * (isNaN(op[1]) ? .5 : op[1]);
    imgMap = (x, y) => ({ x: ox + x * sc, y: oy + y * sc });
    LIGHTS.forEach(([x, y, k, m = 1], i) => { const p = imgMap(x, y), d = (k === 'big' ? 190 : k === 'star' ? 120 : 46) * sc * m; Object.assign(glowEls[i].style, { left: p.x + 'px', top: p.y + 'px', width: d + 'px', height: d + 'px' }); });
    // снег за окном: стекло 383…745 × 0…368
    const a = imgMap(383, 0), b = imgMap(745, 368), dpr = Math.min(2, devicePixelRatio || 1);
    Object.assign(winsnow.style, { left: a.x + 'px', top: a.y + 'px', width: b.x - a.x + 'px', height: b.y - a.y + 'px' });
    winsnow.width = Math.max(1, Math.round((b.x - a.x) * dpr)); winsnow.height = Math.max(1, Math.round((b.y - a.y) * dpr)); wctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const wflakes = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), r: .6 + Math.random() * 1.6, v: .04 + Math.random() * .07, ph: Math.random() * 6 }));
  let winSnowOn = false, wLast = performance.now();
  (function winLoop(now) {
    const dt = Math.min(.05, (now - wLast) / 1000); wLast = now;
    const w = winsnow.clientWidth, h = winsnow.clientHeight; wctx.clearRect(0, 0, w, h);
    if (winSnowOn && !reduce) {
      wctx.fillStyle = 'rgba(255, 255, 255, .8)';
      for (const f of wflakes) { f.y += f.v * dt; f.ph += dt; if (f.y > 1.02) { f.y = -.02; f.x = Math.random(); } wctx.beginPath(); wctx.arc((f.x + Math.sin(f.ph) * .01) * w, f.y * h, f.r, 0, 6.283); wctx.fill(); }
    }
    requestAnimationFrame(winLoop);
  })(wLast);
  // огонёк летит от свечи к точке
  function ember(x0, y0, x1, y1, dur) {
    const e = document.createElement('span'); e.className = 'ember'; stage.appendChild(e);
    const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - H * .08;
    const an = e.animate([{ transform: `translate(${x0}px, ${y0}px) scale(.6)` }, { transform: `translate(${mx}px, ${my}px) scale(1)`, offset: .5 }, { transform: `translate(${x1}px, ${y1}px) scale(.7)` }], { duration: reduce ? 150 : dur, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'forwards' });
    return an.finished.then(() => e.remove());
  }
  // ── Состояние козы: только плавные числа, кадр рисуется из них ──
  const s = { x: -0.3, y: 0, tilt: 0, head: 0, wag: 0, squash: 0, face: 1, gait: 0, phase: 0, bow: 0, reach: 0, alpha: 0 };
  const t0 = performance.now();
  function frame(now) {
    const t = (now - t0) / 1000, g = s.gait, ph = s.phase;
    const breath = reduce ? 0 : Math.sin(t * 1.8) * 0.012 * (1 - g);
    const bob = Math.abs(Math.cos(ph)) * goatH * 0.02 * g;
    const idleHead = reduce ? 0 : (Math.sin(t * 0.7) * 2 + Math.sin(t * 1.9) * 0.6) * (1 - g) + Math.sin(ph * 2) * 2.2 * g;
    const wag = reduce ? 0 : Math.sin(t * 9) * (4 + s.wag * 14) + Math.sin(t * 1.3) * 3;
    goat.style.opacity = s.alpha;
    goat.style.transform = `translate(${s.x * W - goatW / 2}px, ${-(floorY + s.y + bob)}px)`;
    flip.style.transform = `scaleX(${s.face})`;
    const pose = Math.max(s.bow, s.reach);
    rig.style.opacity = 1 - pose;
    rig.style.transform = `rotate(${s.tilt + Math.sin(ph) * 1.2 * g}deg) scale(${1 + s.squash * .04}, ${1 + breath - s.squash * .05})`;
    bowImg.style.opacity = s.bow; bowImg.style.transform = `scale(${0.97 + 0.03 * s.bow}, ${1 + breath})`;
    reachImg.style.opacity = s.reach; reachImg.style.transform = `scale(${0.97 + 0.03 * s.reach}, ${1 + breath})`;
    head.style.transform = `rotate(${s.head + idleHead}deg)`;
    collar.style.transform = `rotate(${(s.head + idleHead) * 0.15}deg)`;
    tail.style.transform = `rotate(${wag}deg)`;
    const amp = 17 * g, sw = Math.sin(ph);                  // диагональная походка
    legs.A.style.transform = `rotate(${sw * amp}deg)`;
    legs.D.style.transform = `rotate(${sw * amp * 0.9}deg)`;
    legs.B.style.transform = `rotate(${-sw * amp}deg)`;
    legs.C.style.transform = `rotate(${-sw * amp * 0.9}deg)`;
    const air = Math.min(s.y, goatH * 0.3);
    shadow.style.transform = `scale(${1 - air / (goatH * 0.6)})`;
    shadow.style.opacity = (1 - air / (goatH * 0.45)) * (1 - pose * 0.3);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ── Время ──
  let run = 0;
  const alive = t => t === run;
  const coarse = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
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
  async function walkTo(x1, dur, t, fadeIn = false) {
    const x0 = s.x, dir = Math.sign(x1 - x0) || 1;
    if (s.face !== dir) await to({ face: dir }, 520, t);
    const stride = goatW * 0.33 / W;                         // путь за полшага
    await to({ gait: 1 }, 240, t, easeOut);
    let last = s.x;
    await tween(dur, p => {
      const pos = x0 + (x1 - x0) * smoothWalk(p);
      s.phase += Math.abs(pos - last) / stride * Math.PI; last = pos; s.x = pos;
      if (fadeIn) s.alpha = Math.min(1, p * 4);
    }, t, x => x);
    await to({ phase: Math.round(s.phase / Math.PI) * Math.PI, gait: 0 }, 380, t, easeOut);
  }

  // ── Коробка ──
  let giftX = 0, giftLift = 0;
  // подарок стоит на полу у самой ёлки (у стены), а не на авансцене рядом с козой
  const gFloor = () => (variant !== 'A' && imgMap) ? Math.max(floorY, H - imgMap(305, 566).y) : floorY;
  function placeGift() {
    gift.style.transform = `translate(${giftX - giftW / 2}px, ${-gFloor() - giftLift}px)`;
    giftHit.style.left = (giftX - giftW * 0.7) + 'px';
    giftHit.style.width = giftW * 1.4 + 'px';
    giftHit.style.top = (H - gFloor() - giftLift - giftH * 1.2) + 'px';
    giftHit.style.height = giftH * 1.4 + 'px';
  }

  // ── Подсказка ──
  function showHint(text, xPx, yPx) {
    hint.textContent = text;
    const half = hint.offsetWidth / 2 + 12;                 // подсказка целиком внутри сцены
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
  function swoosh() {
    if (muted) return; const a = audio(); const t = a.currentTime;
    const len = a.sampleRate * 1.8, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = a.createBufferSource(); src.buffer = buf;
    const f = a.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = .7;
    f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(1400, t + 1.4);
    const g = a.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.08, t + .5); g.gain.exponentialRampToValueAtTime(.0001, t + 1.8);
    src.connect(f).connect(g).connect(a.destination); src.start(t);
  }
  // Маленький праздничный марш (11.12): звучит, пока коза выходит и кланяется. Своя мелодия в духе «Щелкунчика», синтез — без чужих записей
  function march() {
    if (muted) return; audio();
    const B = .46;   // доля — ~130 ударов в минуту, бодрый шаг
    const MEL = [[392, 1], [293.66, .5], [392, .5], [493.88, 1], [587.33, 1],
                 [523.25, .5], [493.88, .5], [440, .5], [493.88, .5], [392, 2],
                 [659.25, 1], [587.33, .5], [523.25, .5], [493.88, 1], [440, 1],
                 [392, 1], [493.88, 1], [587.33, 1], [783.99, 2.5]];
    let at = 0;
    for (const [f, d] of MEL) { tone(f, d * B * 1.05, .03, 'triangle', at); tone(f * 2, d * B * .6, .008, 'sine', at); at += d * B; }
    const BASS = [98, 146.83, 98, 146.83, 98, 146.83, 98, 146.83, 130.81, 196, 146.83, 110, 98, 146.83, 98, 98];
    BASS.forEach((f, i) => { tone(f, B * .8, .05, 'sine', i * B); if (i % 2) [392, 493.88].forEach(c => tone(c, B * .35, .008, 'triangle', i * B)); });
    [392, 493.88, 587.33].forEach(f => tone(f, 1.4, .016, 'sine', at - 2.5 * B));   // финальный аккорд под последней нотой
  }
  soundBtn.addEventListener('click', () => {
    muted = !muted; soundBtn.setAttribute('aria-pressed', String(!muted));
    soundBtn.textContent = muted ? 'Звук выкл.' : 'Звук вкл.';
  });

  // ── Свеча ──
  let searching = false, candleX = 0, candleY = 0, found = false;
  function tasselPoint() {
    const r = cord.getBoundingClientRect(), st = stage.getBoundingClientRect();
    return { x: r.left - st.left + r.width / 2, y: r.top - st.top + r.height * 0.72, h: r.height };
  }
  function moveCandle(x, y) {
    candleX = x; candleY = y;
    dark.style.setProperty('--cx', x + 'px'); dark.style.setProperty('--cy', y + 'px');
    candle.style.transform = `translate(${x}px, ${y}px)`;
    if (searching && !found) {
      const p = tasselPoint();
      if (Math.hypot(p.x - x, p.y - y) < Math.max(70, W * 0.12)) {
        found = true; showMe.hidden = true;
        tone(1318.5, .5, .04);
        setCandleAside(p);
      }
    }
  }
  // Кисть нашлась: свеча отходит в сторону и встаёт рядом, светит на кисть. Тянуть кисть — пальцем, не свечой
  function setCandleAside(p) {
    const side = p.x > W * 0.5 ? -1 : 1, tx = p.x + side * Math.max(56, W * 0.09), ty = p.y + p.h * 0.12;
    const x0 = candleX, y0 = candleY, t = run;
    tween(650, k => {
      candleX = x0 + (tx - x0) * k; candleY = y0 + (ty - y0) * k;
      candle.style.transform = `translate(${candleX}px, ${candleY}px)`;
      // свет — между свечой и кистью, чтобы видно было обеих
      dark.style.setProperty('--cx', (candleX + p.x) / 2 + 'px'); dark.style.setProperty('--cy', (candleY + p.y) / 2 + 'px');
    }, t, easeOut).then(() => {
      if (alive(t) && openResolve) showHint(coarse ? 'Потяни кисть пальцем вниз' : 'Потяни кисть мышью вниз', p.x, p.y + p.h * 0.28 + 8);
    }).catch(() => {});
  }
  const candleFromEvent = e => { if (!searching || found) return; const st = stage.getBoundingClientRect(); moveCandle(e.clientX - st.left, e.clientY - st.top); };
  stage.addEventListener('pointermove', candleFromEvent);
  stage.addEventListener('pointerdown', candleFromEvent);
  showMe.addEventListener('click', () => {
    const p = tasselPoint(), x0 = candleX, y0 = candleY;
    tween(900, k => { if (!found) moveCandle(x0 + (p.x - x0) * k, y0 + (p.y - y0) * k); }, run).catch(() => {});
  });

  // ── Шнур: потянуть или нажать ──
  let openResolve = null, pullY = 0, dragging = false, startY = 0, moved = false;
  function drawCord(dyPx) {
    const k = 200 / cord.getBoundingClientRect().height, d = 120 + dyPx * k;
    cordLine.setAttribute('d', `M20 0 L20 ${d}`);
    tassel.setAttribute('transform', `translate(0 ${d})`);
  }
  const fireOpen = () => { if (openResolve) { const r = openResolve; openResolve = null; r(); } };
  cord.addEventListener('pointerdown', e => {
    if (!openResolve) return;
    dragging = true; moved = false; startY = e.clientY; cord.setPointerCapture(e.pointerId); cord.classList.add('pulling'); audio();
  });
  cord.addEventListener('pointermove', e => {
    if (!dragging) return;
    pullY = Math.max(0, Math.min(H * 0.18, e.clientY - startY));
    if (pullY > 4) moved = true;
    drawCord(pullY);
  });
  const release = () => {
    if (!dragging) return; dragging = false;
    const enough = pullY > H * 0.06 || !moved, from = pullY;
    tween(420, p => drawCord(from * (1 - p)), run, easeOut).catch(() => {});
    pullY = 0;
    if (enough) fireOpen(); else cord.classList.remove('pulling');
  };
  cord.addEventListener('pointerup', release);
  cord.addEventListener('pointercancel', release);
  cord.addEventListener('click', e => { if (e.detail === 0) fireOpen(); });   // клавиатура

  let giftResolve = null;
  giftHit.addEventListener('click', () => { if (giftResolve) { const r = giftResolve; giftResolve = null; r(); } });

  // ── Искры от копытца к коробке ──
  function sparks(x0, y0, x1, y1) {
    for (let i = 0; i < 14; i++) {
      const sp = document.createElement('span'); sp.className = 'spark'; stage.appendChild(sp);
      const dx = (Math.random() - .5) * 36, dy = (Math.random() - .5) * 36, mx = (x0 + x1) / 2 + dx, my = Math.min(y0, y1) - 30 + dy;
      sp.animate([
        { transform: `translate(${x0}px, ${y0}px) scale(.5)`, opacity: 0 },
        { transform: `translate(${mx}px, ${my}px) scale(1)`, opacity: 1, offset: .5 },
        { transform: `translate(${x1 + dx / 2}px, ${y1 + dy / 2}px) scale(.6)`, opacity: 0 }
      ], { duration: reduce ? 200 : 1100 + Math.random() * 400, delay: i * 45, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'forwards' }).onfinish = () => sp.remove();
    }
  }

  // ── Сброс ──
  let timers = [], seenProgramme = false;
  // Кнопка «Начать» слушает нажатие сразу, даже пока грузятся картинки
  const startPressed = new Promise(res => $('startBtn').addEventListener('click', res, { once: true }));
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  function reset() {
    run++; timers.forEach(clearTimeout); timers = [];
    stage.classList.add('instant'); stage.classList.remove('open', 'lit', 'push');
    requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.remove('instant')));
    cord.classList.remove('pulling'); drawCord(0);
    Object.assign(s, { x: X.start(), y: 0, tilt: 0, head: 0, wag: 0, squash: 0, face: 1, gait: 0, phase: 0, bow: 0, reach: 0, alpha: 0 });
    spot.classList.remove('on', 'dim');
    gift.hidden = true; gift.classList.remove('opened', 'hidden-under'); giftImg.src = 'assets/gift_closed.webp';
    giftHit.hidden = true; reward.hidden = true; showMe.hidden = true;
    $('giftModal').classList.remove('in'); $('giftModal').hidden = true;
    dark.classList.remove('off'); candle.classList.remove('off');
    stage.classList.remove('dim'); dusk.style.opacity = ''; glowEls.forEach(g => g.classList.remove('on')); winSnowOn = false; stage.querySelectorAll('.ember').forEach(n => n.remove());
    openResolve = giftResolve = null; found = false;
  }

  // ── Спектакль ──
  async function play() {
    reset(); const t = run;
    try {
      // 1. Поиск в темноте
      // 0. Программка: сначала правила, потом игра (только при первом показе)
      const prog = $('programme');
      if (!seenProgramme) {
        candle.classList.add('off'); prog.hidden = false;
        await startPressed;
        if (!alive(t)) return;
        seenProgramme = true; audio();
        prog.classList.add('gone'); setTimeout(() => { prog.hidden = true; }, 500);
        candle.classList.remove('off');
      } else prog.hidden = true;

      searching = true; stage.style.touchAction = 'none'; stage.classList.add('searching');
      moveCandle(W * 0.35, H * 0.62);
      showHint('Проведи свечой по сцене', W * 0.5, H * 0.42);
      later(8000, () => { if (alive(t) && !found && openResolve) showHint('Кажется, справа что-то блеснуло', W * 0.6, H * 0.42); });
      later(15000, () => { if (alive(t) && !found && openResolve) showMe.hidden = false; });
      await new Promise(res => { openResolve = res; });
      searching = false; stage.style.touchAction = ''; stage.classList.remove('searching'); showMe.hidden = true; hideHint();
      timers.forEach(clearTimeout); timers = [];

      // 2. Свет, занавес. Подарок уже стоит под ёлкой и поблёскивает
      swoosh();
      const ex = candleX, ey = candleY;
      dark.classList.add('off'); candle.classList.add('off');
      stage.classList.add('open', 'dim');
      await wait(1500, t);
      // огонёк со свечи зажигает дом: ёлка снизу вверх, звезда, канделябр, камин
      const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1567.98, 783.99, 880, 1046.5, 1174.66, 1318.5, 392];
      // на телефоне часть комнаты за краем экрана: огонёк летит только к видимым огням, невидимые загораются без паузы
      const seen = i => { const p = imgMap(LIGHTS[i][0], LIGHTS[i][1]); return p.x > 4 && p.x < W - 4; };
      const first = LIGHTS.findIndex((_, i) => seen(i));
      const p0 = imgMap(LIGHTS[first][0], LIGHTS[first][1]);
      await ember(ex, ey, p0.x, p0.y, 900);
      let prev = first;
      for (let i = 0; i < LIGHTS.length; i++) {
        if (!seen(i)) { glowEls[i].classList.add('on'); continue; }
        if (i !== first && (i === 9 || i === 12 || i === 14 || i - prev > 3)) { const a = imgMap(LIGHTS[prev][0], LIGHTS[prev][1]), b = imgMap(LIGHTS[i][0], LIGHTS[i][1]); await ember(a.x, a.y, b.x, b.y, 650); }
        prev = i;
        glowEls[i].classList.add('on');
        const k = LIGHTS[i][2];
        if (k === 'star') { [1567.98, 2093, 2637].forEach((f, j) => bell(f, j * .08, .04)); }
        else if (k === 'big') { tone(110, 1.2, .05, 'triangle', 0, 70); }
        else bell(NOTES[i], 0, .035);
        dusk.style.opacity = String(Math.max(.15, 1 - (i + 1) / LIGHTS.length));
        await wait(k === 'star' ? 600 : 230, t);
      }
      winSnowOn = true;
      stage.classList.add('lit'); stage.classList.remove('dim'); dusk.style.opacity = '';
      giftX = X.tree() * W; giftLift = 0; placeGift();
      gift.hidden = false; gift.classList.add('hidden-under');
      const r = stage.getBoundingClientRect();
      if (r.bottom > innerHeight || r.top < 0) stage.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: variant === 'C' ? 'start' : 'center' });
      await wait(1300, t);

      // 3. Коза выходит шагом
      stage.classList.add('push');
      spot.style.setProperty('--sx', (X.goat() * 100) + '%'); spot.classList.add('on');
      march();
      if (variant === 'A') s.alpha = 1;                    // в А прячется за кулисой, проявляться не нужно
      await walkTo(X.goat(), 3200, t, variant !== 'A');
      s.alpha = 1;
      await wait(250, t);

      // 4. Кланяется
      await to({ head: 12 }, 500, t);
      bell(659.25); bell(987.77, 0.25);
      await to({ bow: 1, head: 16 }, 180, t);
      await wait(1300, t);
      await to({ bow: 0, head: 8 }, 180, t);
      await to({ head: 0 }, 500, t);
      await wait(500, t);

      // 5. Подарок под ёлкой: коснуться — коза сама к нему идёт
      await to({ head: -6 }, 600, t);                       // коза оглядывается
      showHint('Коснись подарка под ёлкой', giftX, H - gFloor() - giftH * 1.25);
      await new Promise(res => { giftResolve = res; giftHit.hidden = false; });
      hideHint(); giftHit.hidden = true;
      tone(880, .4, .04); s.wag = 1; to({ head: 0 }, 400, t).catch(() => {});

      // 6. Коза идёт к ёлке (разворачивается к подарку), встаёт и тянет копытце — готовый рисунок с перетеканием
      const x1 = giftX, dir = Math.sign(x1 - s.x * W) || -1;
      // стоит рядом с коробкой, копытце — над её краем; и на четырёх копытах передние ноги не заходят на коробку (11.12)
      const reachCenter = (x1 - dir * (giftW * 0.6 + goatW * (portrait() ? 0.4 : 0.2))) / W;
      await walkTo(reachCenter, 1600, t);
      if (s.face !== dir) await to({ face: dir }, 420, t);   // 11.12: поворачивается к подарку
      to({ wag: 0 }, 900, t).catch(() => {});
      await to({ head: -6 }, 300, t);
      await to({ reach: 1, head: 0 }, 180, t);
      await wait(500, t);
      const hoofX = s.x * W + s.face * goatW * 0.306, hoofY = H - floorY - goatH * 1.235;
      sparks(hoofX, hoofY, x1, H - gFloor() - giftH * 0.75);
      gift.classList.remove('hidden-under');
      await wait(900, t);
      giftImg.src = 'assets/gift_ajar.webp'; tone(520, .2, .04, 'triangle');
      await wait(450, t);
      giftImg.src = 'assets/gift_open.webp'; gift.classList.add('opened');
      [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => bell(f, i * .14, .05));
      await wait(1000, t);
      // 8. Коза опускается на четыре копыта и остаётся у коробки, радостно виляя хвостом
      // на телефоне остаётся стоять над открытым подарком: на четырёх копытах голова закрыла бы коробку (11.12)
      await to(portrait() ? { wag: 1 } : { reach: 0, wag: 1 }, 180, t);
      await wait(700, t);
      to({ wag: 0 }, 1500, t).catch(() => {});

      // 9. Попап: что за подарок, от кого, как забрать. Слово дня сохраняется
      saveWord(); renderPhrase();
      reward.hidden = false;
      openGift(document.getElementById('gift')?.getBoundingClientRect());
    } catch (e) { if (e !== 'stop') console.error(e); }
  }

  // ── Данные окна: для окон партнёров меняются только они ──
  const DAY = {
    date: 13, word: 'Чудо',
    gift: {
      title: 'Подарок дня: пять новогодних обоев', lead: 'Выбери любые, можно все.', how: 'и поставь на заставку телефона или в блог',
      art: 'assets/wp_window_t.jpg', artAlt: 'Обои: коза у окна с подарком',
      cta: { text: 'Скачать обои', href: 'assets/wp_window.jpg', download: 'Обои — коза у окна.jpg' },
      // выбор обоев: превью слева и кнопка «Скачать» меняются по нажатию
      choices: [
        { src: 'assets/wp_window.jpg', thumb: 'assets/wp_window_t.jpg', name: 'коза у окна', alt: 'коза у окна с подарком и письмом' },
        { src: 'assets/wp_ball.jpg', thumb: 'assets/wp_ball_t.jpg', name: 'бал', alt: 'коза в бальном зале у ёлки' },
        { src: 'assets/wp_toys.jpg', thumb: 'assets/wp_toys_t.jpg', name: 'мастерская игрушек', alt: 'коза в мастерской игрушек со Щелкунчиком' },
        { src: 'assets/wp_sweets.jpg', thumb: 'assets/wp_sweets_t.jpg', name: 'страна сладостей', alt: 'коза в розовой стране сладостей' },
        { src: 'assets/wp_snow.jpg', thumb: 'assets/wp_snow_t.jpg', name: 'снежный лес', alt: 'коза в голубом наряде в снежном лесу под луной' },
      ],
    },
    from: { name: 'Алины Кругликовой', initials: 'АК', role: 'Делаю сайты и оформление ВК', link: 'https://vk.ru/club226666043', linkText: 'Посмотреть мои работы' },
  };
  // Пример окна партнёра (заполнить, когда участницы согласятся):
  // gift: { title: 'Подарок дня: скидка 15 % на ламинирование', lead: 'До 31 января.', how: 'напиши мастеру в ВК слово дня', cta: { text: 'Написать мастеру', href: 'https://vk.ru/...' } }

  // ── Попап подарка ──
  const modal = $('giftModal');
  let lastFocus = null;
  function fillGift() {
    const g = DAY.gift, f = DAY.from;
    $('giftTitle').textContent = g.title; $('giftLead').textContent = g.lead;
    $('giftArt').src = g.art; $('giftArt').alt = g.artAlt;
    $('fromName').textContent = f.name; $('giftBy').textContent = f.name; $('giftBy').href = f.link; { const av = $('fromAva'); av.textContent = ''; av.style.backgroundImage = 'url(../assets/' + (f.initials === 'АК' ? 'alina' : 'head_13') + '.webp)'; } $('fromRole').textContent = f.role;
    $('fromLink').href = f.link; $('fromLinkText').textContent = f.linkText;
    $('giftHow').textContent = g.how || '';
    const c = $('giftCta'); c.textContent = g.cta.text; c.href = g.cta.href;
    if (g.cta.download) { c.setAttribute('download', g.cta.download); c.removeAttribute('target'); }
    else { c.removeAttribute('download'); c.target = '_blank'; c.rel = 'noopener'; }
    const box = $('wpChoice');
    box.hidden = !g.choices; $('giftAll').hidden = !g.choices;
    if (g.choices) {
      box.innerHTML = '';
      g.choices.forEach((ch, i) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'wp';
        b.setAttribute('aria-label', 'Обои: ' + ch.name);
        const im = document.createElement('img'); im.src = ch.thumb; im.alt = ''; b.appendChild(im);
        b.addEventListener('click', () => pickWp(i)); box.appendChild(b);
      });
      pickWp(wpSel);
    }
  }
  let wpSel = 0;
  // «Скачать все»: каждая картинка — отдельным файлом, по очереди (браузер может один раз спросить разрешение)
  $('giftAll').addEventListener('click', async () => {
    const btn = $('giftAll'), list = DAY.gift.choices || [];
    btn.disabled = true;
    for (let i = 0; i < list.length; i++) {
      btn.textContent = `Скачиваю ${i + 1} из ${list.length}…`;
      const a = document.createElement('a'); a.href = list[i].src; a.download = `Обои ${i + 1} — ${list[i].name}.jpg`;
      document.body.appendChild(a); a.click(); a.remove();
      await new Promise(r => setTimeout(r, 700));
    }
    btn.textContent = 'Готово, все пять скачаны'; btn.disabled = false;
    setTimeout(() => { btn.textContent = 'Скачать все пять'; }, 3000);
  });
  function pickWp(i) {
    const g = DAY.gift, ch = g.choices[i]; wpSel = i;
    $('giftArt').src = ch.thumb; $('giftArt').alt = 'Обои: ' + ch.alt;
    const c = $('giftCta'); c.href = ch.src; c.setAttribute('download', `Обои — ${ch.name}.jpg`);
    $('wpChoice').querySelectorAll('.wp').forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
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
  // Фраза: 12 слов дня (13–24 декабря); «к» и «и» стоят сразу. 24-е — последнее слово и розыгрыш (07.12)
  const PHRASE = [
    { w: 'Чудо', d: 13 }, { w: 'приходит', d: 14 }, { w: 'к' }, { w: 'тем,', d: 15 }, { w: 'кто', d: 16 }, { w: 'каждый', d: 17 },
    { w: 'вечер', d: 18 }, { w: 'зажигает', d: 19 }, { w: 'свет', d: 20 }, { w: 'и' }, { w: 'ждёт', d: 21 }, { w: 'свою', d: 22 }, { w: 'новогоднюю', d: 23 }, { w: 'сказку', d: 24 },
  ];
  const TOTAL = PHRASE.filter(p => p.d).length;
  // Фраза — предложение с пропусками: открытые слова видны, на месте закрытых — черта и дата под ней
  function phraseItems(el) {
    const w = loadWords(); el.innerHTML = ''; let n = 0;
    PHRASE.forEach((p, i) => {
      const s = document.createElement('span');
      if (!p.d) { s.textContent = p.w; s.className = 'pw free'; }
      else if (w[p.d]) { s.textContent = w[p.d]; s.className = 'pw on'; n++; }
      else { s.className = 'pw blank'; s.title = `Слово откроется ${p.d} декабря`; }
      el.appendChild(s);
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

  // ── Снег для варианта Б ──
  if (variant === 'B' && !reduce) {
    const c = $('snow'), x = c.getContext('2d'); let fl = [];
    const fit = () => { c.width = innerWidth * devicePixelRatio; c.height = innerHeight * devicePixelRatio; fl = Array.from({ length: 70 }, () => ({ x: Math.random() * c.width, y: Math.random() * c.height, r: (Math.random() * 1.6 + .6) * devicePixelRatio, s: Math.random() * .5 + .25, w: Math.random() * 6.28 })); };
    fit(); addEventListener('resize', fit);
    (function loop() {
      x.clearRect(0, 0, c.width, c.height); x.fillStyle = 'rgba(230,240,237,.55)';
      for (const f of fl) { f.y += f.s * devicePixelRatio; f.w += .01; f.x += Math.sin(f.w) * .3; if (f.y > c.height) { f.y = -4; f.x = Math.random() * c.width; } x.beginPath(); x.arc(f.x, f.y, f.r, 0, 6.28); x.fill(); }
      requestAnimationFrame(loop);
    })();
  }

  const ready = () => { measure(); renderPhrase(); play(); };
  if (document.readyState === 'complete') ready(); else addEventListener('load', ready);
})();
