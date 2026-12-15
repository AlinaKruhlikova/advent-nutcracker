// Адвент «Щелкунчик» — окно 16 декабря «Полночь».
// Логика: ночная гостиная, игрушка Щелкунчик под ёлкой → каминные часы, без четверти двенадцать →
// человек ведёт минутную стрелку по кругу до 12 → часы бьют полночь, игрушка оживает и вырастает →
// опускается на четыре копыта, выходит, кланяется, наколдовывает подарок → попап.
(() => {
  'use strict';

  // ── Окно загорается в свой день в 9:00 по Москве. Раньше — силуэт героя и таймер.
  //    Посмотреть заранее (участницам, Алине): добавить к адресу ?preview. Проверка дат: ?today=2026-12-16T10:00
  const DAY_OPEN = new Date('2026-12-16T09:00:00+03:00');
  const qs = new URLSearchParams(location.search);
  const nowT = qs.get('today') ? new Date(qs.get('today') + '+03:00') : new Date();
  if (nowT < DAY_OPEN && !qs.has('preview')) {
    const wrap = document.querySelector('.stage-wrap');
    document.getElementById('reward')?.remove();
    const left = () => { const s = Math.max(0, (DAY_OPEN - (qs.get('today') ? nowT : new Date())) / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return d ? `${d} д ${h} ч` : `${h} ч ${m} мин`; };
    wrap.innerHTML = `<div class="locked-card">
      <img class="lc-goat" src="../assets/goat_16.webp" alt="">
      <p class="lc-riddle">Часы бьют двенадцать. Кто проснётся?</p>
      <h2>Окно загорится 16&nbsp;декабря в&nbsp;9:00</h2>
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
  const goat = $('goat'), flip = $('flip'), rig = $('rig'), aura = $('aura'), flash = $('flash');
  const head = $('head'), tail = $('tail'), shadow = $('shadow'), ushadow = $('ushadow');
  const P = { toy: $('toyImg'), up: $('upImg'), bow: $('bowImg'), reach: $('reachImg') };
  const legs = { A: $('legA'), B: $('legB'), C: $('legC'), D: $('legD') };
  const gift = $('gift'), giftImg = $('giftImg'), giftHit = $('giftHit'), orn = $('orn'), ornGlow = $('ornGlow');
  let ornFly = null;
  const clockWrap = $('clockWrap'), clock = $('clock'), minHand = $('minHand'), hourHand = $('hourHand'), arc = $('arc');
  const hint = $('hint'), showMe = $('showMe');
  const reward = $('reward'), replayBtn = $('replay'), soundBtn = $('sound');
  ['ajar', 'open'].forEach(k => { const i = new Image(); i.src = `assets/gift_${k}.webp`; });

  // ── Комната «cover» (1150 × 766, ёлка у левого края) ──
  const IMG_W = 1150, IMG_H = 766;
  let W = 0, H = 0, goatH = 0, goatW = 0, floorY = 0, giftW = 0, giftH = 0, sc = 1, roomL = 0;
  const portrait = () => H > W;
  function measure() {
    const r = stage.getBoundingClientRect();
    W = r.width; H = r.height;
    sc = Math.max(W / IMG_W, H / IMG_H);
    Object.assign(room.style, { top: '0px', width: IMG_W * sc + 'px', height: IMG_H * sc + 'px' });
    placeRoom();
    const Hs = Math.min(H, W * 4 / 3);
    goatH = Hs * (portrait() ? 0.36 : 0.44);
    goatW = goatH * 663 / 720;
    goat.style.height = goatH + 'px'; goat.style.width = goatW + 'px';
    floorY = H * 0.085;
    giftH = Hs * (portrait() ? 0.11 : 0.14); giftW = giftH * (332 / 311);
    gift.style.width = giftW + 'px'; gift.style.height = giftH + 'px';
    placeGift();
  }
  const imgX = ix => roomL + ix * sc;
  // 11.12: камера на телефоне. pan 0 — ёлка с игрушкой, 1 — середина зала и камин с часами (на телефоне их сразу не видно)
  let pan = 0;
  function placeRoom() {
    const L0 = (W - IMG_W * sc) * (portrait() ? 0.02 : 0.42), L1 = portrait() ? (W - IMG_W * sc) * 0.97 : L0;
    roomL = L0 + (L1 - L0) * pan; room.style.left = roomL + 'px';
  }
  // Каминные часы на картинке комнаты: центр циферблата (1019, 183), диаметр 50
  const MANTEL = { x: () => imgX(1019), y: () => 183 * sc, d: () => 50 * sc };
  function aimClock() {
    // часы — SVG, у него нет offsetLeft: меряем рамку без сдвига и считаем от сцены
    clock.style.transition = 'none'; clock.style.transform = 'none';
    const cr = clock.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    const cx = cr.left - sr.left + cr.width / 2, cy = cr.top - sr.top + cr.height / 2;
    clock.style.setProperty('--cdx', (MANTEL.x() - cx) + 'px'); clock.style.setProperty('--cdy', (MANTEL.y() - cy) + 'px');
    clock.style.setProperty('--cs', (MANTEL.d() / Math.max(1, cr.width)).toFixed(3));
    clock.style.transform = ''; void clock.getBoundingClientRect(); clock.style.transition = '';   // встал в каминные часы без анимации
  }
  const X = {
    toy: () => imgX(portrait() ? 250 : 330) / W,   // игрушка стоит у ёлки, перед подарками
    walk: () => portrait() ? 0.36 : 0.52,   // 11.12: на телефоне после поворота камеры — левее, чтобы справа было видно часы и подарок     // середина комнаты, правее подарков под ёлкой
  };

  // ── Состояние: только плавные числа, кадр рисуется из них ──
  const s = { x: 0.5, y: 0, sc: 1, tilt: 0, head: 0, wag: 0, face: 1, gait: 0, phase: 0, toy: 0, up: 1, bow: 0, reach: 0, alpha: 0, aura: 0 };
  const t0 = performance.now();
  function frame(now) {
    const t = (now - t0) / 1000, g = s.gait, ph = s.phase;
    const alive = 1 - s.toy;
    const breath = reduce ? 0 : Math.sin(t * 1.8) * 0.012 * (1 - g) * alive;
    // нога на взмахе поднимает копыто — опускаем фигуру на столько же, чтобы опорные копыта касались пола
    const legA = 15 * g * Math.abs(Math.sin(ph)) * Math.PI / 180;
    const bob = -goatH * 0.33 * (1 - Math.cos(legA));
    const idleHead = reduce ? 0 : ((Math.sin(t * 0.7) * 2 + Math.sin(t * 1.9) * 0.6) * (1 - g) + Math.sin(ph * 2) * 2.2 * g) * alive;
    const wag = reduce ? 0 : (Math.sin(t * 9) * (3 + s.wag * 12) + Math.sin(t * 1.3) * 3) * alive;
    goat.style.opacity = s.alpha;
    goat.style.transform = `translate(${s.x * W - goatW / 2}px, ${-(floorY + s.y + bob) + goatH * 0.02}px) scale(${s.sc})`;
    flip.style.transform = `scaleX(${s.face})`;
    const upr = Math.max(s.toy, s.up, s.reach), pose = Math.max(upr, s.bow);
    rig.style.opacity = 1 - pose;
    rig.style.transform = `rotate(${s.tilt + Math.sin(ph) * 1.2 * g}deg) scale(1, ${1 + breath})`;
    for (const k in P) { P[k].style.opacity = s[k]; P[k].style.transform = `scale(${0.98 + 0.02 * s[k]}, ${1 + breath})`; }
    head.style.transform = `rotate(${s.head + idleHead}deg)`;
    tail.style.transform = `rotate(${wag}deg)`;
    const amp = 15 * g, sw = Math.sin(ph);
    legs.A.style.transform = `rotate(${sw * amp}deg)`;
    legs.D.style.transform = `rotate(${sw * amp * 0.9}deg)`;
    legs.B.style.transform = `rotate(${-sw * amp}deg)`;
    legs.C.style.transform = `rotate(${-sw * amp * 0.9}deg)`;
    shadow.style.opacity = (1 - upr) * (1 - s.bow * 0.3);
    ushadow.style.opacity = upr;
    aura.style.opacity = s.aura * (0.85 + 0.15 * Math.sin(t * 5));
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
  const goatTop = () => ({ x: s.x * W, y: H - floorY - goatH * s.sc * 1.05 });

  // ── Коробка ──
  let giftX = 0, giftLift = 0, giftScale = 1;
  function placeGift() {
    gift.style.transformOrigin = '50% 100%';
    gift.style.transform = `translate(${giftX - giftW / 2}px, ${-floorY - giftLift}px) scale(${giftScale})`;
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
  // Бой часов: низкий колокол с долгим хвостом
  const strike = (when = 0) => { tone(196, 2.6, .09, 'sine', when); tone(392.5, 1.8, .035, 'sine', when); tone(589, 1.1, .02, 'triangle', when); tone(787, .5, .012, 'sine', when); };
  const tick = () => tone(2600, .03, .025, 'square');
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
      const a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 80;
      sp.animate([
        { transform: `translate(${x}px, ${y}px) scale(.4)`, opacity: 1 },
        { transform: `translate(${x + Math.cos(a) * d}px, ${y + Math.sin(a) * d * 0.8}px) scale(.8)`, opacity: 0 }
      ], { duration: reduce ? 200 : 900 + Math.random() * 500, delay: i * 12, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' }).onfinish = () => sp.remove();
    }
  }
  function swirl(cx, cy, r, n = 26, dur = 2600) {
    for (let i = 0; i < n; i++) {
      const sp = document.createElement('span'); sp.className = 'spark'; world.appendChild(sp);
      const a0 = Math.random() * Math.PI * 2, kf = [];
      for (let k = 0; k <= 8; k++) { const a = a0 + k * 0.7, rr = r * (1 - k / 10), y = cy + (0.5 - k / 8) * r * 1.4; kf.push({ transform: `translate(${cx + Math.cos(a) * rr}px, ${y + Math.sin(a) * rr * 0.25}px) scale(${0.5 + 0.5 * Math.sin(k / 8 * Math.PI)})`, opacity: k === 0 || k === 8 ? 0 : 1 }); }
      sp.animate(kf, { duration: reduce ? 200 : dur, delay: i * (dur / n / 2), easing: 'linear', fill: 'both' }).onfinish = () => sp.remove();
    }
  }

  // ── Часы ──
  const R0 = 270, R1 = 360;           // без четверти двенадцать → двенадцать
  let mAng = R0, clockResolve = null, idleTimer = null, lastTick = Math.floor(R0 / 6);
  (() => {
    const tk = $('ticks'), nm = $('nums'), ROM = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    for (let i = 0; i < 60; i++) {
      const a = i * 6 * Math.PI / 180, big = i % 5 === 0, r1 = 84, r2 = big ? 77 : 80.5;
      const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      l.setAttribute('x1', 100 + Math.sin(a) * r1); l.setAttribute('y1', 100 - Math.cos(a) * r1);
      l.setAttribute('x2', 100 + Math.sin(a) * r2); l.setAttribute('y2', 100 - Math.cos(a) * r2);
      l.setAttribute('stroke-width', big ? 2 : 0.8); tk.appendChild(l);
    }
    ROM.forEach((txt, i) => {
      const a = i * 30 * Math.PI / 180, t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      t.setAttribute('x', 100 + Math.sin(a) * 66); t.setAttribute('y', 100 - Math.cos(a) * 66); t.textContent = txt; nm.appendChild(t);
    });
  })();
  const pt = (a, r) => `${(100 + Math.sin(a * Math.PI / 180) * r).toFixed(2)} ${(100 - Math.cos(a * Math.PI / 180) * r).toFixed(2)}`;
  function setHands() {
    minHand.setAttribute('transform', `rotate(${mAng} 100 100)`);
    hourHand.setAttribute('transform', `rotate(${352.5 + (mAng - R0) / 90 * 7.5} 100 100)`);
    arc.setAttribute('d', mAng > R0 + 0.5 ? `M ${pt(R0, 74)} A 74 74 0 0 1 ${pt(mAng, 74)}` : '');
    clock.setAttribute('aria-valuenow', String(Math.round(45 + (mAng - R0) / 6)));
    const k = Math.floor(mAng / 6); if (k > lastTick) { lastTick = k; tick(); }
  }
  function advance(d) {
    if (!clockResolve) return;
    mAng = Math.max(R0, Math.min(R1, mAng + d)); setHands();
    if (d > 0) { hideHint(); nudge(); }
    if (mAng >= R1 - 0.5) { mAng = R1; setHands(); const r = clockResolve; clockResolve = null; r(); }
  }
  function nudge() { clearTimeout(idleTimer); idleTimer = setTimeout(() => { if (clockResolve) showMe.hidden = false; }, 9000); }
  let lastA = null;
  const angOf = e => { const r = clock.getBoundingClientRect(); return (Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180 / Math.PI + 360) % 360; };
  clock.addEventListener('pointerdown', e => { if (!clockResolve) return; audio(); lastA = angOf(e); try { clock.setPointerCapture(e.pointerId); } catch {} });
  clock.addEventListener('pointermove', e => {
    if (lastA === null || !clockResolve) return;
    const a = angOf(e); let d = a - lastA; if (d > 180) d -= 360; if (d < -180) d += 360; lastA = a;
    if (Math.abs(d) < 60) advance(d);
  });
  const endDrag = () => { lastA = null; };
  clock.addEventListener('pointerup', endDrag); clock.addEventListener('pointercancel', endDrag);
  clock.addEventListener('keydown', e => {
    if (['ArrowRight', 'ArrowUp'].includes(e.key)) { e.preventDefault(); audio(); advance(6); }
    if (['ArrowLeft', 'ArrowDown'].includes(e.key)) { e.preventDefault(); advance(-6); }
  });
  showMe.addEventListener('click', () => {
    if (!clockResolve) return; showMe.hidden = true; audio(); hideHint();
    const from = mAng, t = run;
    tween(2600, p => { if (clockResolve) advance(from + (R1 - from) * p - mAng); }, t, x => x).catch(() => {});
  });

  let giftResolve = null;
  giftHit.addEventListener('click', () => { if (giftResolve) { const r = giftResolve; giftResolve = null; r(); } });

  // ── Сброс ──
  let seenProgramme = false;
  const startPressed = new Promise(res => $('startBtn').addEventListener('click', res, { once: true }));
  function reset() {
    clock.getAnimations().forEach(a => a.cancel()); clock.style.transformOrigin = ''; clockWrap.classList.remove('glowing'); stage.querySelectorAll('.gift-fly').forEach(n => n.remove());
    stage.classList.remove('open'); stage.classList.add('instant'); requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.remove('instant')));
    run++; clearTimeout(idleTimer);
    stage.classList.remove('shown', 'is-night');
    pan = 0; placeRoom();
    Object.assign(s, { x: X.walk(), y: 0, sc: 1, tilt: 0, head: 0, wag: 0, face: 1, gait: 0, phase: 0, toy: 0, up: 1, bow: 0, reach: 0, alpha: 0, aura: 0 });
    if (ornFly) { ornFly.cancel(); ornFly = null; } ornGlow.classList.remove('on');
    mAng = R0; lastTick = Math.floor(R0 / 6); setHands();
    clockWrap.hidden = true; clockWrap.classList.remove('in', 'turn');
    gift.hidden = true; gift.classList.remove('opened'); giftImg.src = 'assets/gift_closed.webp'; giftScale = 1; giftHit.hidden = true;
    flash.style.opacity = 0; showMe.hidden = true;
    reward.hidden = true; hideHint();
    $('giftModal').classList.remove('in'); $('giftModal').hidden = true;
    clockResolve = giftResolve = null; lastA = null;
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

      // 1. Ночная гостиная: под ёлкой стоит игрушка
      stage.classList.add('shown', 'is-night');
      const r = stage.getBoundingClientRect();
      if (r.bottom > innerHeight || r.top < 0) stage.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      // занавес раскрывается — каждое окно начинается как сцена
      await wait(400, t);
      stage.classList.add('open');
      [392, 523.25, 659.25, 783.99].forEach((f, i) => bell(f, i * .2, .035));
      await wait(1700, t);
      await wait(1800, t);
      showHint('Без четверти полночь. Все спят', W / 2, H * 0.12);
      await wait(1900, t);

      // 2. Каминные часы: стрелку — по кругу до 12
      clockWrap.hidden = false; aimClock();   // циферблат вырастает из каминных часов и потом уходит обратно в них
      requestAnimationFrame(() => requestAnimationFrame(() => clockWrap.classList.add('in', 'turn')));
      [0, .35].forEach(w => tick());
      await wait(700, t);
      showHint(coarse ? 'Веди стрелку пальцем по кругу до 12' : 'Веди стрелку мышью по кругу до 12', W / 2, 48);
      nudge();
      if (!coarse) clock.focus({ preventScroll: true });
      await new Promise(res => { clockResolve = res; });
      clearTimeout(idleTimer); showMe.hidden = true; hideHint(); clockWrap.classList.remove('turn');

      // 3. Бьёт полночь: двенадцать ударов, игрушка на ёлке начинает светиться
      const sr = stage.getBoundingClientRect(), or = orn.getBoundingClientRect();
      const oc = { x: or.left - sr.left + or.width / 2, y: or.top - sr.top + or.height * 0.6 };
      const tg = { x: s.x * W, y: H - floorY - goatH * 0.62 };   // точка уже для повёрнутой камеры: s.x — доля экрана
      for (let i = 0; i < 12; i++) {
        strike(); if (i < 3) clock.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.03)' }, { transform: 'scale(1)' }], { duration: 300 });   // потом циферблат уже улетает в каминные часы — не дёргаем
        if (i === 3) { clockWrap.classList.remove('in'); clock.blur(); }   // часы не убираем (hidden): скрытие давало в Chrome кадр с огромной картинкой; погасшие часы не ловят нажатия
        if (i === 5) { ornGlow.classList.add('on'); swirl(oc.x, oc.y, or.width * 1.4, 22, 2600); }
        await wait(i < 3 ? 520 : 430, t);
      }

      // 4. «Фух»: игрушка срывается с ветки искрой, перелетает в середину комнаты — и там стоит живой Щелкунчик
      tone(1568, .5, .03); sparks(oc.x, oc.y, tg.x, tg.y, 18);
      if (portrait()) tween(1300, k => { pan = k; placeRoom(); }, t).catch(() => {});   // 11.12: камера едет за искрой к камину
      ornFly = orn.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reduce ? 100 : 250, fill: 'forwards' }); ornGlow.classList.remove('on');
      const ball = document.createElement('span'); ball.className = 'flyer'; world.appendChild(ball);
      const mx = (oc.x + tg.x) / 2, my = Math.min(oc.y, tg.y) - H * 0.14;
      ball.animate([
        { transform: `translate(${oc.x}px, ${oc.y}px) scale(.6)`, opacity: 0 },
        { transform: `translate(${oc.x}px, ${oc.y}px) scale(1)`, opacity: 1, offset: .12 },
        { transform: `translate(${mx}px, ${my}px) scale(1.2)`, opacity: 1, offset: .55 },
        { transform: `translate(${tg.x}px, ${tg.y}px) scale(1.6)`, opacity: 1, offset: .95 },
        { transform: `translate(${tg.x}px, ${tg.y}px) scale(2.4)`, opacity: 0 }
      ], { duration: reduce ? 200 : 1000, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'both' }).onfinish = () => ball.remove();
      await wait(900, t);
      flash.style.setProperty('--fx', (tg.x / W * 100) + '%'); flash.style.setProperty('--fy', (tg.y / H * 100) + '%');
      flash.animate([{ opacity: 0 }, { opacity: 1, offset: .25 }, { opacity: 0 }], { duration: reduce ? 200 : 1400, easing: 'ease-out' });
      shimmer(); [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(f, i * .12, .05));
      s.aura = 1; s.sc = 0.55;
      to({ alpha: 1 }, 350, t).catch(() => {});
      await to({ sc: 1 }, 900, t, easeOut);
      await to({ aura: 0.25 }, 900, t);
      await wait(700, t);

      // 5. Опускается на четыре копыта
      // смена позы быстрая и за вспышкой искр — иначе полсекунды просвечивают обе фигуры (видно лишнее копыто)
      s.aura = 0.9; burst(s.x * W, H - floorY - goatH * 0.45, 24); tone(1318.5, .4, .03);
      await to({ up: 0 }, 180, t, x => x);
      await to({ aura: 0 }, 700, t);
      s.wag = 1; await wait(900, t); s.wag = 0;

      // 6. Кланяется
      await to({ head: 10 }, 450, t);
      bell(659.25); bell(987.77, 0.25);
      await to({ bow: 1, head: 14 }, 260, t);
      await wait(1100, t);
      await to({ bow: 0, head: 4 }, 260, t);
      await wait(300, t);

      // 7. Каминные часы светятся, и из них, как кукушка, вылетает подарок — к копытам Щелкунчика
      const ccx = MANTEL.x(), ccy = MANTEL.y();
      flash.style.setProperty('--fx', (ccx / W * 100) + '%'); flash.style.setProperty('--fy', (ccy / H * 100) + '%');
      flash.animate([{ opacity: 0 }, { opacity: .8, offset: .4 }, { opacity: 0 }], { duration: reduce ? 200 : 1300, easing: 'ease-out' });
      swirl(ccx, ccy, MANTEL.d() * 1.6, 16, 1300);
      [1567.98, 1318.5, 1046.5].forEach((f, i) => bell(f, i * .15, .04));
      await wait(900, t);
      tone(330, .3, .04, 'triangle');
      giftX = Math.min(W - giftW * 0.7, s.x * W + s.face * goatW * 0.62); giftLift = 0; giftScale = 1;
      const fly = document.createElement('img'); fly.className = 'gift-fly'; fly.src = 'assets/gift_closed.webp'; fly.alt = '';
      fly.style.width = giftW + 'px'; stage.appendChild(fly);
      burst(ccx, ccy, 24, 90); shimmer();
      await fly.animate([
        { transform: `translate(${ccx - giftW / 2}px, ${ccy - giftH / 2}px) scale(.15) rotate(0deg)`, opacity: 0 },
        { transform: `translate(${ccx - giftW / 2}px, ${ccy - giftH * 1.2}px) scale(.7) rotate(-12deg)`, opacity: 1, offset: .3 },
        { transform: `translate(${giftX - giftW / 2}px, ${H - floorY - giftH}px) scale(1) rotate(0deg)`, opacity: 1 }
      ], { duration: reduce ? 200 : 1300, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'forwards' }).finished;
      placeGift(); gift.hidden = false; fly.remove();
      tone(196, .18, .06, 'triangle'); burst(giftX, H - floorY - giftH * .3, 10, 40);
      await wait(500, t);
      // Щелкунчик тянет копытце к подарку
      burst(s.x * W, H - floorY - goatH * 0.5, 14);
      await to({ reach: 1 }, 220, t);
      await wait(300, t);      tone(220, .25, .06, 'triangle');
      await wait(500, t);
      giftImg.src = 'assets/gift_ajar.webp'; tone(520, .2, .04, 'triangle');
      await wait(420, t);
      giftImg.src = 'assets/gift_open.webp'; gift.classList.add('opened');
      [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => bell(f, i * .14, .05));
      await wait(900, t);
      burst(s.x * W, H - floorY - goatH * 0.5, 12); await to({ reach: 0, wag: 1 }, 220, t);
      await wait(600, t);
      to({ wag: 0 }, 1500, t).catch(() => {});

      // 8. Попап: подарок, слово дня, фраза
      saveWord(); renderPhrase();
      reward.hidden = false;
      openGift(gift.getBoundingClientRect());
    } catch (e) { if (e !== 'stop') console.error(e); }
  }

  // ── Данные окна: для окна участницы меняются только они ──
  // Окно 16 — подарок Алины (15.12, вместо Анастасии Мироненко): стикеры с козой адвента для всех + разбор страницы ВК первым десяти (перенесён из окна 23).
  // Когда будет пак в Telegram — вписать link: главной кнопкой станет «Добавить в Telegram», архив уйдёт в ссылку под ней.
  const STICKERS = { link: 'https://t.me/addstickers/goat_new_year',zip: 'assets/stickers.zip', previews: [1, 2, 3, 4, 5, 6, 7, 8].map(i => `assets/st_0${i}.webp`) };
  const REVIEW = { cta: { text: 'Написать Алине', href: 'https://vk.ru/club226666043' }, how: 'и пришли слово дня' };
  const DAY = {
    date: 16, word: 'кто',
    gift: {
      title: 'Подарок дня: стикеры с козой из сказки', lead: '20 стикеров с героями «Щелкунчика» для переписки.', how: '',
      art: 'assets/wallpaper_thumb.jpg', artAlt: 'Щелкунчик в ночной гостиной',
      cta: STICKERS.link ? { text: 'Добавить в Telegram', href: STICKERS.link } : { text: 'Скачать стикеры', href: STICKERS.zip, download: 'Стикеры с козой — адвент Щелкунчик.zip' },
      extra: { title: 'А если у тебя своё дело', text: 'Разберу твою страницу ВК. Первым десяти, кто напишет.', ...REVIEW },
    },
    from: { name: 'Алины Кругликовой', initials: 'АК', role: 'Делаю сайты и оформление ВК', link: 'https://vk.ru/club226666043', linkText: 'Посмотреть мои работы' },
  };

  // ── Попап подарка ──
  const modal = $('giftModal');
  let lastFocus = null;
  function fillGift() {
    const g = DAY.gift, f = DAY.from;
    $('giftTitle').textContent = g.title; $('giftLead').textContent = g.lead;
    $('giftArt').src = g.art; $('giftArt').alt = g.artAlt;
    $('fromName').textContent = f.name; $('giftBy').textContent = f.name; $('giftBy').href = f.link; { const av = $('fromAva'); av.textContent = ''; av.style.backgroundImage = 'url(../assets/' + (f.initials === 'АК' ? 'alina' : 'head_16') + '.webp)'; } $('fromRole').textContent = f.role;
    $('fromLink').href = f.link; $('fromLinkText').textContent = f.linkText;
    $('giftHow').textContent = g.how || '';
    const c = $('giftCta'); c.textContent = g.cta.text; c.href = g.cta.href;
    if (g.cta.download) { c.setAttribute('download', g.cta.download); c.removeAttribute('target'); }
    else { c.removeAttribute('download'); c.target = '_blank'; c.rel = 'noopener'; }
    $('giftHow').hidden = !g.how;
    const grid = $('stickerGrid');
    grid.innerHTML = STICKERS.previews.map(s => `<img src="${s}" alt="" loading="lazy">`).join(''); grid.hidden = false;
    $('stZip').hidden = !STICKERS.link; $('stZip').href = STICKERS.zip;
    const ex = g.extra; $('extraBox').hidden = !ex;
    if (ex) { $('exTitle').textContent = ex.title; $('exText').textContent = ex.text; $('exCta').textContent = ex.cta.text; $('exCta').href = ex.cta.href; $('exHow').textContent = ex.how; }
    $('fromLink').hidden = f.link === g.cta.href || (ex && f.link === ex.cta.href);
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
