// Адвент «Щелкунчик» — окно 22 декабря «Вальс цветов» (08.12, вариант А «Живая фотография»).
// Занавес → бальный зал в полумраке → вальс: зал разгорается, козы-розы кружат вокруг Мари →
// видоискатель: нажми, когда цветы сойдутся в венок → вспышка, полароид проявляется, а на снимке вальс продолжается →
// три кадра (2-й — с лепестками, 3-й — Мари смотрит в камеру) → полароиды складываются в подарок у ног Мари → попап.
// Свои снимки можно скачать: три полароида одной картинкой 1080 × 1350 с подписью.
(() => {
  'use strict';

  // ── Окно загорается в свой день в 9:00 по Москве. Раньше — силуэт героя и таймер.
  //    Посмотреть заранее (участницам, Алине): добавить к адресу ?preview. Проверка дат: ?today=2026-12-22T10:00
  const DAY_OPEN = new Date('2026-12-22T09:00:00+03:00');
  const qs = new URLSearchParams(location.search);
  const nowT = qs.get('today') ? new Date(qs.get('today') + '+03:00') : new Date();
  if (nowT < DAY_OPEN && !qs.has('preview')) {
    const wrap = document.querySelector('.stage-wrap');
    document.getElementById('reward')?.remove();
    const left = () => { const s = Math.max(0, (DAY_OPEN - (qs.get('today') ? nowT : new Date())) / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return d ? `${d} д ${h} ч` : `${h} ч ${m} мин`; };
    wrap.innerHTML = `<div class="locked-card">
      <img class="lc-goat" src="../assets/goat_22.webp" alt="">
      <p class="lc-riddle">Самый душистый танец бала</p>
      <h2>Окно загорится 22&nbsp;декабря в&nbsp;9:00</h2>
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
  const flash = $('flash'), shotFlash = $('shotFlash'), vf = $('vf'), tray = $('tray'), shutter = $('shutter');
  const gift = $('gift'), giftImg = $('giftImg'), giftHit = $('giftHit');
  const hint = $('hint'), showMe = $('showMe');
  const reward = $('reward'), replayBtn = $('replay'), soundBtn = $('sound');
  ['ajar', 'open'].forEach(k => { const i = new Image(); i.src = `assets/gift_${k}.webp`; });

  // ── Рисунки. Позы одной героини — в одном масштабе: h / REF = доля роста стоящей фигуры; ax — опорное копыто (доля ширины)
  const META = {
    rose_main:  { w: 587, h: 921, ax: .4445, ref: 921 }, rose_waltz: { w: 573, h: 909, ax: .4421, ref: 921 }, rose_bow: { w: 573, h: 831, ax: .4069, ref: 921 },
    mari_waltz: { w: 640, h: 885, ax: .4385, ref: 891 }, mari_spin:  { w: 624, h: 866, ax: .4975, ref: 891 }, mari_look: { w: 438, h: 891, ax: .5172, ref: 891 },
  };
  const loadImg = src => { const im = new Image(); im.decoding = 'async'; im.src = src; return im; };
  const IM = { hall: loadImg('assets/hall.webp'), dark: loadImg('assets/hall_dark.webp') };
  for (const k of Object.keys(META)) IM[k] = loadImg(`assets/${k}.webp`);
  const okImg = im => im && im.complete && im.naturalWidth > 0;

  // ── Размеры. Зал 1672 × 941: круг для танца — центр (0,5; 0,835), люстра — (0,5; 0,2)
  const IMG_W = 1672, IMG_H = 941;
  let W = 0, H = 0, dpr = 1;
  const L = { bx: 0, by: 0, bw: 0, bh: 0, cx: 0, cy: 0, hm: 0, rx: 0, ry: 0, chx: 0, chy: 0 };
  const VF = { x: 0, y: 0, s: 0 };
  const portrait = () => H > W;
  function measure() {
    const r = stage.getBoundingClientRect();
    W = r.width; H = r.height;
    const sc = Math.max(W / IMG_W, H / IMG_H);
    L.bw = IMG_W * sc; L.bh = IMG_H * sc; L.bx = (W - L.bw) / 2; L.by = (H - L.bh) / 2;
    const P = portrait();
    L.cx = W / 2; L.cy = Math.min(L.by + L.bh * .835, H * .86);
    L.hm = P ? Math.min(H * .4, W * .56) : H * .44;
    L.rx = P ? Math.min(W * .37, L.hm * .85) : L.hm * 1.3; L.ry = L.rx * .22;
    L.chx = L.cx; L.chy = L.by + L.bh * .2;
    // кадр видоискателя = кадр снимка: Мари и венок, пол чуть ниже копыт
    VF.s = Math.min(P ? W * .92 : H * .92, Math.max(L.hm * 1.45, L.rx * (P ? 1.7 : 1.35)));
    VF.x = L.cx - VF.s / 2; VF.y = Math.max(8, Math.min(H - VF.s - 8, L.cy - VF.s * .82));
    Object.assign(vf.style, { left: VF.x + 'px', top: VF.y + 'px', width: VF.s + 'px', height: VF.s + 'px' });
    gw = L.hm * .26; gh = gw * 311 / 332;
    Object.assign(gift.style, { width: gw + 'px', height: gh + 'px' });
    dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    if (giftAt) placeGift(giftAt.x, giftAt.y);
    layoutTray();
  }
  let gw = 0, gh = 0, giftAt = null;
  function placeGift(x, y) { giftAt = { x, y }; gift.style.left = x - gw / 2 + 'px'; gift.style.top = y - gh + 'px'; }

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

  // ── Звук (синтез в браузере, своя мелодия вальса) ──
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
  function tone(freq, dur, vol, type = 'sine', when = 0) {
    if (muted || !ac) return; const a = ac; const t = a.currentTime + when;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  const getNoise = a => { if (!noiseBuf) { noiseBuf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return noiseBuf; };
  function noise(dur, vol, f0, f1 = f0, when = 0, q = 1.2, type = 'bandpass') {
    if (muted || !ac) return; const a = ac; const t = a.currentTime + when;
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    src.buffer = getNoise(a); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.01, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(a.destination); src.start(t); src.stop(t + dur + 0.05);
  }
  const bell = (f, when = 0, vol = 0.05) => { tone(f, 1.6, vol, 'sine', when); tone(f * 2.01, 0.7, vol * .3, 'sine', when); tone(f * 3, .35, vol * .12, 'triangle', when); };
  const celesta = (f, when = 0, vol = .03) => { tone(f, 1, vol, 'sine', when); tone(f * 4.01, .22, vol * .25, 'sine', when); tone(f * 2, .45, vol * .2, 'triangle', when); };
  soundBtn.addEventListener('click', () => {
    muted = !muted; soundBtn.setAttribute('aria-pressed', String(!muted));
    soundBtn.textContent = muted ? 'Звук выкл.' : 'Звук вкл.';
  });
  // Вальс на три четверти: бас на «раз», аккорд на «два-три», мелодия своя (ре мажор: D — Bm — G — A)
  const BEAT = .6, BAR = BEAT * 3, CYC = BAR * 2;
  const BASS = [146.83, 123.47, 98, 110];
  const CHORD = [[293.66, 369.99, 440], [293.66, 369.99, 493.88], [293.66, 392, 493.88], [277.18, 329.63, 440]];
  const MEL = [[587.33, 739.99], [739.99, 659.25], [783.99, 739.99], [659.25, 554.37], [739.99, 880], [987.77, 880], [880, 783.99], [659.25, 587.33]];
  let music = false, lastBeat = -1;
  function playBeat(i) {
    const bar = Math.floor(i / 3), b = i % 3, ch = bar % 4;
    if (b === 0) {
      tone(BASS[ch], .9, .05, 'sine'); tone(BASS[ch] * 2, .5, .012, 'triangle');
      const m = MEL[bar % 8]; tone(m[0], 1.1, .028, 'sine'); tone(m[0] * 2, .4, .006, 'sine'); tone(m[1], .8, .018, 'sine', BEAT * 2);
    } else CHORD[ch].forEach(f => celesta(f, 0, .011));
  }

  // ── Сцена: всё — функция времени t, поэтому кадр на полароиде продолжает танцевать сам ──
  // форма «венок»: в конце каждых двух тактов цветы сходятся вокруг Мари (0…1)
  const form = t => smooth(.64, .76, (t % CYC) / CYC) * (1 - smooth(.95, 1, (t % CYC) / CYC));
  const OMEGA = Math.PI * 2 / 13;
  const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  // cfg: n — сколько коз-роз, round — номер кадра (0…2), lit — свет зала, enter — выход на сцену, fin — время финала (поклон)
  const live = { n: 4, round: 0, lit: 0, enter: 0, fin: 0 };

  function drawFig(c, key, x, y, hd, sxv, alpha, rot = 0) {
    if (alpha <= .01) return; const im = IM[key]; if (!okImg(im)) return;
    const m = META[key], h = hd * m.h / m.ref, w = h * m.w / m.h;
    c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(sxv, 1);
    c.globalAlpha = alpha; c.drawImage(im, -m.ax * w, -h, w, h); c.restore();
  }
  const edge = v => Math.abs(v) < .14 ? .14 * (v < 0 ? -1 : 1) : v;

  function figures(t, cfg) {
    const out = [], ft = cfg.fin ? Math.min(t, cfg.fin) : t, f = cfg.fin ? 1 : form(t), fin = cfg.fin ? smooth(0, .8, t - cfg.fin) : 0;
    const enter = cfg.enter, P = portrait();
    // венок — за Мари и по бокам: передний сектор (±0,9 рад от центра впереди) свободен, Мари всегда видно.
    // Порядок мест в венке считается по началу текущего цикла, поэтому в венке никто не перескакивает.
    const tc = Math.floor(ft / CYC) * CYC, M = .9;
    for (let i = 0; i < cfg.n; i++) {
      const base = i / cfg.n * Math.PI * 2 + .35;
      const free = base + ft * OMEGA + (1 - f) * .3 * Math.sin(ft * 1.1 + i * 1.9);
      const psi = (((base + tc * OMEGA - Math.PI / 2) % 6.2832) + 6.2832) % 6.2832;
      const target = Math.PI / 2 + M + psi / 6.2832 * (6.2832 - 2 * M);
      const d = ((target - free) % 6.2832 + 9.4248) % 6.2832 - 3.1416;
      const a = free + d * f;
      const rad = (1 + (1 - f) * .07 * Math.sin(ft * .9 + i * 2.3)) * (1 + (1 - enter) * (P ? 1.3 : .9));
      const x = L.cx + Math.cos(a) * L.rx * rad, y = L.cy + Math.sin(a) * L.ry * rad;
      const depth = (Math.sin(a) + 1) / 2, k = .72 + .22 * depth;
      const face = Math.max(-1, Math.min(1, -Math.sin(a) * 3)), toC = x < L.cx ? 1 : -1;
      const sxv = edge(face * (1 - f) + toC * f);
      // «раз» вальса — подъём на носочки
      const beat = (ft % BAR) / BAR, lift = Math.sin(Math.min(1, beat * 3) * Math.PI) * L.hm * k * .022 * (1 - f);
      const bar = Math.floor(ft / BAR) + i, q = (ft % BAR) / BAR, mix = smooth(0, .22, q);
      const cur = bar % 2 ? 'rose_waltz' : 'rose_main', prev = bar % 2 ? 'rose_main' : 'rose_waltz';
      out.push({ y, draw: c => {
        const hd = L.hm * k, al = smooth(0, .7, enter);
        shadow(c, x, y, hd, al * (1 - fin * .2));
        if (fin > 0) { drawFig(c, 'rose_main', x, y, hd, sxv, al * (1 - smooth(.5, 1, fin))); drawFig(c, 'rose_bow', x, y, hd, toC, al * smooth(0, .5, fin)); return; }
        // смена позы без «призраков»: нижняя поза плотная, пока верхняя проявляется
        const base = 1 - smooth(.6, 1, f), over = smooth(0, .6, f);
        drawFig(c, prev, x, y - lift, hd, sxv, al * base * (1 - smooth(.5, 1, mix)));
        drawFig(c, cur, x, y - lift, hd, sxv, al * base * smooth(0, .5, mix));
        drawFig(c, 'rose_main', x, y - lift, hd, sxv, al * over);
      } });
    }
    // Мари в центре: 1-й кадр — вальс, 2-й — вальс и вращение, 3-й — вращение; в венке поднимает руки, в 3-м — смотрит в камеру
    const bar = Math.floor(ft / BAR), q = (ft % BAR) / BAR, r = cfg.round;
    const pose = r === 0 ? 'mari_waltz' : r === 1 ? (bar % 2 ? 'mari_spin' : 'mari_waltz') : 'mari_spin';
    const prevPose = r === 0 ? 'mari_waltz' : r === 1 ? (bar % 2 ? 'mari_waltz' : 'mari_spin') : 'mari_spin';
    const side = bar % 2 ? 1 : -1, turnMix = smooth(0, .3, q);
    let sx = edge(-side + (side + side) * turnMix);
    if (r === 2) sx = edge(Math.cos(q * Math.PI * 2));            // в 3-м кадре — полные обороты
    const formPose = r === 2 || cfg.fin ? 'mari_look' : 'mari_spin';
    const rock = Math.sin(ft * Math.PI * 2 / BAR) * .025 * (1 - f);
    out.push({ y: L.cy + .5, draw: c => {
      const hd = L.hm;
      shadow(c, L.cx, L.cy, hd, 1);
      const mix = smooth(0, .22, q), base = 1 - smooth(.6, 1, f), over = smooth(0, .6, f);
      drawFig(c, prevPose, L.cx, L.cy, hd, sx, base * (1 - smooth(.5, 1, mix)), rock);
      drawFig(c, pose, L.cx, L.cy, hd, sx, base * smooth(0, .5, mix), rock);
      drawFig(c, formPose, L.cx, L.cy, hd, 1, over);
    } });
    return out.sort((a, b) => a.y - b.y);
  }
  function shadow(c, x, y, hd, a) {
    c.save(); c.globalAlpha = a * .55; c.fillStyle = 'rgba(60, 22, 10, .55)';
    c.beginPath(); c.ellipse(x, y, hd * .15, hd * .028, 0, 0, 6.283); c.fill(); c.restore();
  }
  function petals(c, t, amount) {
    const n = Math.round(30 * amount);
    for (let j = 0; j < n; j++) {
      const h1 = hash(j), h2 = hash(j + 50), h3 = hash(j + 99);
      const sp = .045 + h2 * .05, y = (((t * sp + h3) % 1.15) - .08) * H;
      const x = ((h1 * 1.2 - .1) * W + Math.sin(t * .8 + j) * 26 + W) % W;
      const s = (3 + h2 * 4) * Math.max(.8, L.hm / 260);
      c.save(); c.translate(x, y); c.rotate(t * (1 + h1 * 2) + j); c.scale(1, .55 + .45 * Math.sin(t * 2 + j));
      c.globalAlpha = .85; c.fillStyle = h3 > .5 ? '#F2917C' : '#F6B9A2';
      c.beginPath(); c.ellipse(0, 0, s, s * 1.7, 0, 0, 6.283); c.fill();
      c.fillStyle = 'rgba(255, 236, 220, .55)'; c.beginPath(); c.ellipse(-s * .25, -s * .3, s * .35, s * .8, 0, 0, 6.283); c.fill();
      c.restore();
    }
  }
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
  function rays(c, t, amount) {
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = amount * (.16 + .05 * Math.sin(t * 1.3));
    const g = c.createLinearGradient(0, L.chy, 0, L.cy);
    g.addColorStop(0, 'rgba(255, 228, 170, .9)'); g.addColorStop(1, 'rgba(255, 210, 150, 0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(L.chx - L.bw * .04, L.chy); c.lineTo(L.chx + L.bw * .04, L.chy);
    c.lineTo(L.cx + L.rx * 1.05, L.cy); c.lineTo(L.cx - L.rx * 1.05, L.cy); c.closePath(); c.fill(); c.restore();
  }
  // Вся сцена в координатах сцены; view — какую часть показать на холсте c
  function drawScene(c, t, cfg, view) {
    const cw = c.canvas.width, s = view ? cw / view.s : dpr, ox = view ? view.x : 0, oy = view ? view.y : 0;
    c.setTransform(s, 0, 0, s, -ox * s, -oy * s);
    c.fillStyle = '#140b0c'; c.fillRect(ox, oy, view ? view.s : W, view ? view.s : H);
    if (okImg(IM.dark)) c.drawImage(IM.dark, L.bx, L.by, L.bw, L.bh);
    if (cfg.lit > 0 && okImg(IM.hall)) { c.globalAlpha = cfg.lit; c.drawImage(IM.hall, L.bx, L.by, L.bw, L.bh); c.globalAlpha = 1; }
    // края зала темнее: танцоры не сливаются с золотом
    const vg = c.createRadialGradient(L.cx, L.cy - L.hm * .45, L.hm * .55, L.cx, L.cy - L.hm * .45, Math.max(W, H) * .8);
    vg.addColorStop(0, 'rgba(34, 12, 8, 0)'); vg.addColorStop(1, 'rgba(34, 12, 8, .5)');
    c.fillStyle = vg; c.fillRect(0, 0, W, H);
    if (cfg.round >= 1 || cfg.fin) chandelier(c, t, cfg.lit);
    if (cfg.round >= 2 || cfg.fin) rays(c, t, cfg.lit);
    // мягкий свет на круге для танца
    const g = c.createRadialGradient(L.cx, L.cy, 0, L.cx, L.cy, L.rx * 1.4);
    g.addColorStop(0, `rgba(255, 226, 170, ${.12 + .1 * (1 - cfg.lit)})`); g.addColorStop(1, 'rgba(255, 226, 170, 0)');
    c.fillStyle = g; c.fillRect(L.cx - L.rx * 1.4, L.cy - L.rx * 1.4, L.rx * 2.8, L.rx * 2.8);
    for (const f of figures(t, cfg)) f.draw(c);
    if (cfg.round >= 1 || cfg.fin) petals(c, t, cfg.round >= 2 || cfg.fin ? 1 : .6);
    c.setTransform(1, 0, 0, 1, 0, 0);
  }

  // ── Полароиды: живые снимки; каждый перерисовывает свой момент с замедлением ──
  const shots = [];
  function polaEl(w) {
    const el = document.createElement('div'); el.className = 'pola';
    const c = document.createElement('canvas'); c.width = c.height = 320; el.appendChild(c);
    el.style.setProperty('--pw', w + 'px'); tray.appendChild(el);
    return { el, c: c.getContext('2d') };
  }
  const trayW = () => portrait() ? Math.min(W * .17, 72) : Math.min(W * .085, 96);
  const SLOT_ROT = [-9, 3, 10];
  function slot(i) { const tw = trayW(); return { x: 14 + i * tw * .66, y: H - tw * 1.16 - 14, w: tw, rot: SLOT_ROT[i] }; }
  function layoutTray() {
    shots.forEach((s, i) => { if (s.inTray && s.el) { const sl = slot(i); s.el.style.setProperty('--pw', sl.w + 'px'); s.el.style.transform = `translate(${sl.x}px, ${sl.y}px) rotate(${sl.rot}deg)`; } });
  }

  // ── Кадр ──
  let lastT = performance.now(), tt = 0, frozen = false, mode = '';
  function frame(now) {
    const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
    if (!frozen && (music || live.fin)) tt += dt;   // 09.12: танец идёт только под музыку — без немого кружения до неё и без скачка
    if (music && !frozen) { const b = Math.floor(tt / BEAT); if (b !== lastBeat) { lastBeat = b; playBeat(b); } }
    drawScene(ctx, tt, live);
    for (const s of shots) if (s.el && s.live) drawScene(s.c, s.t0 + (now - s.born) / 1000 * .55, s.cfg, VF);
    const gold = mode === 'shoot' && form(tt) > .45;
    vf.classList.toggle('gold', gold); shutter.classList.toggle('gold', gold);
    requestAnimationFrame(frame);
  }

  // ── Искры ──
  function burst(x, y, n = 18, spread = 80, gold = true) {
    for (let i = 0; i < n; i++) {
      const sp = document.createElement('span'); sp.className = 'spark'; world.appendChild(sp);
      if (!gold) sp.style.background = '#F6B9A2';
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

  // ── Снимок ──
  let shotResolve = null, idleTimer = null, autoShot = false;
  function nudge() { clearTimeout(idleTimer); idleTimer = setTimeout(() => { if (mode === 'shoot') showMe.hidden = false; }, 9000); }
  function press() {
    if (mode !== 'shoot') return;
    audio(); const r = shotResolve; shotResolve = null; mode = ''; if (r) r(form(tt) > .45);
  }
  shutter.addEventListener('click', e => { e.stopPropagation(); press(); });
  stage.addEventListener('pointerdown', e => { if (mode === 'shoot' && !e.target.closest('button')) { e.preventDefault(); press(); } });
  showMe.addEventListener('click', () => { if (mode === 'shoot') { autoShot = true; showMe.hidden = true; } });
  giftHit.addEventListener('click', () => { if (tapResolve) { const r = tapResolve; tapResolve = null; r(); } });
  let tapResolve = null;
  // «Помочь»: камера сама снимет в следующем венке
  setInterval(() => { if (autoShot && mode === 'shoot' && form(tt) > .7) { autoShot = false; press(); } }, 50);
  if (qs.has('debug')) window.__adv = { st: () => ({ mode, tt, form: form(tt), shots: shots.length, W, H }), shoot: () => press() };

  function shutterSound(gold) {
    noise(.05, .12, 3800, 2400, 0, 2); noise(.09, .08, 900, 400, .05, 1.5, 'lowpass');
    if (gold) [783.99, 987.77, 1174.66].forEach((f, i) => bell(f, .08 + i * .07, .035));
  }

  async function takeShot(gold, t) {
    clearTimeout(idleTimer); showMe.hidden = true; hideHint(); stage.classList.remove('shooting');
    shutterSound(gold);
    frozen = true;
    shotFlash.animate([{ opacity: .95 }, { opacity: 0 }], { duration: reduce ? 150 : 600, easing: 'ease-out' });
    const t0 = tt, cfg = { ...live };
    // кадр для скачивания — неподвижный, ровно тот момент
    const still = document.createElement('canvas'); still.width = still.height = 900;
    drawScene(still.getContext('2d'), t0, cfg, VF);
    const shot = { t0, cfg, still, gold, born: performance.now(), live: true, inTray: false };
    const big = VF.s * (portrait() ? .66 : .58), { el, c } = polaEl(big); shot.el = el; shot.c = c;
    shots.push(shot);
    drawScene(c, t0, cfg, VF);
    if (gold) { burst(VF.x + VF.s / 2, VF.y + VF.s / 2, 24, VF.s * .5); showHint('Идеальный момент!', W / 2, VF.y + 8); }
    else showHint('Есть кадр!', W / 2, VF.y + 8);
    // полароид выезжает из-под видоискателя и проявляется
    const bx = W / 2 - big / 2, by = VF.y + VF.s / 2 - big * 1.16 / 2, rot = [-4, 3, -2][shots.length - 1];
    el.classList.add('dev');
    await new Promise(res => el.animate([
      { transform: `translate(${bx}px, ${VF.y + VF.s}px) rotate(0deg) scale(.4)`, opacity: 0 },
      { transform: `translate(${bx}px, ${by}px) rotate(${rot}deg) scale(1)`, opacity: 1 }
    ], { duration: reduce ? 150 : 700, easing: 'cubic-bezier(.2,1.1,.3,1)', fill: 'forwards' }).onfinish = res);
    el.style.transform = `translate(${bx}px, ${by}px) rotate(${rot}deg)`;
    await wait(250, t); frozen = false;
    await wait(1900, t);
    hideHint();
    // полароид ложится в веер внизу
    const sl = slot(shots.length - 1), k = sl.w / big;
    await new Promise(res => el.animate([
      { transform: `translate(${bx}px, ${by}px) rotate(${rot}deg)` },
      { transform: `translate(${sl.x - (big - sl.w) / 2}px, ${sl.y - (big * 1.16 - sl.w * 1.16) / 2}px) rotate(${sl.rot}deg) scale(${k})` }
    ], { duration: reduce ? 150 : 750, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).onfinish = res);
    el.getAnimations().forEach(a => a.cancel());
    el.style.setProperty('--pw', sl.w + 'px'); el.style.transform = `translate(${sl.x}px, ${sl.y}px) rotate(${sl.rot}deg)`;
    shot.inTray = true;
  }

  // ── Сброс ──
  let seenProgramme = false, cardUrls = [];
  const startPressed = new Promise(res => $('startBtn').addEventListener('click', res, { once: true }));
  function reset() {
    run++; clearTimeout(idleTimer); music = false; frozen = false; mode = ''; autoShot = false;
    Object.assign(live, { n: portrait() ? 4 : 6, round: 0, lit: 0, enter: 0, fin: 0 }); tt = 0; lastBeat = -1;
    stage.classList.remove('shown', 'open', 'shooting');
    stage.classList.add('instant'); requestAnimationFrame(() => stage.classList.remove('instant'));
    shots.forEach(s => s.el?.remove()); shots.length = 0;
    vf.classList.remove('on', 'gold'); shutter.hidden = true;
    gift.className = 'gift floor'; giftImg.src = 'assets/gift_closed.webp'; gift.style.transform = ''; giftAt = null;
    giftHit.hidden = true;
    world.querySelectorAll('.spark, .ring').forEach(n => n.remove());
    flash.style.opacity = 0; showMe.hidden = true;
    reward.hidden = true; hideHint();
    $('giftModal').classList.remove('in'); $('giftModal').hidden = true;
    shotResolve = tapResolve = null;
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

      // 1. Занавес: бальный зал в полумраке, Мари в центре круга
      stage.classList.add('shown');
      const r = stage.getBoundingClientRect();
      if (r.bottom > innerHeight || r.top < 0) stage.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      await wait(500, t);
      stage.classList.add('open');
      [587.33, 739.99, 880, 1174.66].forEach((f, i) => celesta(f, i * .22, .03));
      await wait(1500, t);

      // 2. Вальс: зал разгорается, козы-розы выплывают по кругу
      tt = 0; lastBeat = -1; music = true;
      // камера появляется вместе с музыкой: человек сразу понимает, что будет снимать
      vf.classList.add('on'); shutter.hidden = false; stage.classList.add('shooting');
      showHint('Приготовь камеру: цветы выходят в вальс', W / 2, VF.y - 6);
      tween(2600, p => { live.lit = p; }, t).catch(() => {});
      await tween(3200, p => { live.enter = p; }, t, x => 1 - Math.pow(1 - x, 3));

      // 3. Три кадра
      const HINTS = [coarse ? 'Коснись, когда цветы сойдутся в венок' : 'Нажми, когда цветы сойдутся в венок',
        'Летят лепестки: поймай ещё кадр', 'Последний кадр: Мари посмотрит в камеру'];
      for (let i = 0; i < 3; i++) {
        live.round = i;
        if (i > 0) await wait(1200, t);
        vf.classList.add('on'); shutter.hidden = false; stage.classList.add('shooting');
        showHint(HINTS[i], W / 2, VF.y - 6);
        mode = 'shoot'; nudge();
        const gold = await new Promise(res => { shotResolve = res; });
        if (!alive(t)) return;
        await takeShot(gold, t);
      }

      // 4. Финал: вальс замирает в поклоне, снимки складываются в подарок у ног Мари
      vf.classList.remove('on'); shutter.hidden = true; stage.classList.remove('shooting');
      music = false; live.fin = tt;
      [293.66, 369.99, 440, 587.33].forEach((f, i) => tone(f, 2.4, .022, 'sine', i * .04));
      bell(1174.66, .3, .035);
      makeCards();
      await wait(1500, t);
      const gx = L.cx + L.hm * .3, gy = L.cy + L.ry * .5;
      [523.25, 659.25, 783.99].forEach((f, i) => bell(f, i * .1, .035));
      await Promise.all(shots.map((s, i) => new Promise(res => {
        const sl = slot(i), tw = sl.w;
        s.el.animate([
          { transform: `translate(${sl.x}px, ${sl.y}px) rotate(${sl.rot}deg)` },
          { transform: `translate(${gx - tw / 2}px, ${gy - gh * .6 - tw * .58}px) rotate(${(i - 1) * 8}deg) scale(.9)` }
        ], { duration: reduce ? 150 : 900, delay: i * 120, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).onfinish = res;
      })));
      flash.style.setProperty('--fx', gx / W * 100 + '%'); flash.style.setProperty('--fy', (gy - gh * .5) / H * 100 + '%');
      tween(500, p => { flash.style.opacity = String(Math.sin(p * Math.PI) * .55); }, t, x => x).catch(() => {});
      ring(gx, gy - gh * .5, gw * 1.5, 800); burst(gx, gy - gh * .5, 24, gw * 1.2);
      shots.forEach(s => { s.live = false; s.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' }); });
      placeGift(gx, gy);
      gift.classList.add('on');
      gift.animate([{ transform: 'scale(.2)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], { duration: reduce ? 150 : 600, easing: 'cubic-bezier(.2,1.2,.3,1)' });
      bell(1567.98, 0, .05); bell(2093, .08, .04);
      await wait(700, t);

      // 5. Коснуться подарка — коробка открывается, из неё вылетает окно с призом
      const gr = gift.getBoundingClientRect(), sr = stage.getBoundingClientRect();
      const hx = gr.left - sr.left + gr.width / 2, hy = gr.top - sr.top;
      if (portrait()) showHint('Коснись подарка', W / 2, H * 0.1);   // 11.12: на телефоне наверху, не на танцующих
      else showHint('Коснись подарка', hx, hy - 4);
      Object.assign(giftHit.style, { left: gr.left - sr.left - gr.width * .25 + 'px', top: hy - gr.height * .25 + 'px', width: gr.width * 1.5 + 'px', height: gr.height * 1.5 + 'px' });
      await new Promise(res => { tapResolve = res; giftHit.hidden = false; });
      hideHint(); giftHit.hidden = true;
      tone(220, .25, .06, 'triangle');
      giftImg.src = 'assets/gift_ajar.webp'; tone(520, .2, .04, 'triangle');
      await wait(380, t);
      giftImg.src = 'assets/gift_open.webp'; gift.classList.add('opened');
      [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => bell(f, i * .12, .05));
      const g2 = gift.getBoundingClientRect();
      burst(g2.left - sr.left + g2.width / 2, g2.top - sr.top + g2.height * .3, 26, 90, false);
      await wait(650, t);

      // 6. Попап вылетает из коробки
      saveWord(); renderPhrase();
      reward.hidden = false;
      openGift(gift.getBoundingClientRect());
    } catch (e) { if (e !== 'stop') console.error(e); }
  }

  // ── Свои снимки: каждый — отдельной картинкой 1080 × 1314, только полароид (подпись от руки). Решение Алины 08.12: не веером и без фона зала
  const CAPTION = 'Вальс цветов · Мурманск, 22.12.2026';
  async function makeCards() {
    try { await Promise.all([document.fonts.load('700 48px Caveat', CAPTION), document.fonts.load('500 26px "Playfair Display"')]); } catch {}
    cardUrls.forEach(u => URL.revokeObjectURL(u)); cardUrls = [];
    // Правка Алины 08.12: без фона зала — сам полароид на весь кадр
    for (const s of shots.slice(0, 3)) {
      const w = 1080, pad = Math.round(w * .06), ph = w - pad * 2, h = pad + ph + 300;
      const C = document.createElement('canvas'); C.width = w; C.height = h; const c = C.getContext('2d');
      c.fillStyle = '#FBF7F0'; c.fillRect(0, 0, w, h);
      c.drawImage(s.still, pad, pad, ph, ph);
      c.strokeStyle = 'rgba(74, 53, 48, .12)'; c.lineWidth = 2; c.strokeRect(pad + 1, pad + 1, ph - 2, ph - 2);
      let fs = 72; c.font = `700 ${fs}px Caveat, cursive`;
      while (c.measureText(CAPTION).width > ph * .9 && fs > 36) { fs -= 2; c.font = `700 ${fs}px Caveat, cursive`; }
      c.fillStyle = '#4A3530'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(CAPTION, w / 2, pad + ph + 120);
      c.font = '500 24px "Playfair Display", Georgia, serif'; c.fillStyle = 'rgba(74, 53, 48, .5)';
      c.fillText('Адвент «Щелкунчик» · 13–24 декабря', w / 2, pad + ph + 222);
      // с диска (file://) браузер не отдаёт картинку из холста — тогда снимков для скачивания не будет; на сайте работает
      try { const b = await new Promise((res, rej) => { try { C.toBlob(res, 'image/jpeg', .92); } catch (e) { rej(e); } }); if (b) cardUrls.push(URL.createObjectURL(b)); }
      catch { return; }
    }
    if (!cardUrls.length) return;
    const list = $('shotsList'); list.innerHTML = '';
    cardUrls.forEach((u, i) => {
      const a = document.createElement('a'); a.className = 'shot-dl'; a.href = u; a.download = `Вальс цветов — снимок ${i + 1}.jpg`;
      a.setAttribute('aria-label', `Скачать снимок ${i + 1}`);
      const im = document.createElement('img'); im.src = u; im.alt = ''; a.appendChild(im);
      const sp = document.createElement('span'); sp.textContent = `Снимок ${i + 1}`; a.appendChild(sp);
      list.appendChild(a);
    });
    $('shotsBox').hidden = false; $('shotsOpen').hidden = false;
  }
  $('shotsOpen').addEventListener('click', () => { openGift(); setTimeout(() => $('shotsBox').scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }), 500); });

  // ── Данные окна: для окна участницы меняются только они ──
  // Окно Марии Махининой (vk.ru/marymakhininaph), 08.12: скидка 1 000 ₽ на съёмку первым пяти, кто напишет слово дня; срока нет.
  const DAY = {
    date: 22, word: 'свою',
    gift: {
      title: 'Подарок дня: скидка 1 000 ₽ на съёмку', lead: 'Первым пяти, кто напишет Марии.', how: 'и пришли ей слово дня',
      art: 'assets/gift_art.jpg', artAlt: 'Полароид с бала: Мари и козы-розы в вальсе цветов',
      cta: { text: 'Написать Марии', href: 'https://vk.ru/marymakhininaph' },
    },
    from: { name: 'Марии', initials: 'М', role: 'Семейный фотограф в Мурманске', link: 'https://vk.ru/marymakhininaph', linkText: 'Посмотреть работы' },
  };

  // ── Попап подарка ──
  const modal = $('giftModal'), card = modal.querySelector('.modal-card');
  let lastFocus = null;
  function fillGift() {
    const g = DAY.gift, f = DAY.from;
    $('giftTitle').textContent = g.title; $('giftLead').textContent = g.lead;
    $('giftArt').src = g.art; $('giftArt').alt = g.artAlt;
    $('fromName').textContent = f.name; $('giftBy').textContent = f.name; $('giftBy').href = f.link; { const av = $('fromAva'); av.textContent = ''; av.style.backgroundImage = 'url(../assets/' + (f.initials === 'АК' ? 'alina' : 'head_22') + '.webp)'; } $('fromRole').textContent = f.role;
    $('fromLink').href = f.link; $('fromLinkText').textContent = f.linkText;
    $('fromLink').hidden = f.link === g.cta.href;
    $('giftHow').textContent = g.how || '';
    const c = $('giftCta'); c.textContent = g.cta.text; c.href = g.cta.href;
    c.removeAttribute('download'); c.target = '_blank'; c.rel = 'noopener';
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
