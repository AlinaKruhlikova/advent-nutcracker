// Адвент «Щелкунчик» — окно 24 декабря «Фея Драже» (08.12). Сценарий: «Окно 24 — сценарий до сборки (08.12).md».
// Занавес → зал в полумраке, Фея Драже на пуантах, над ней висят драже-колокольчики →
// «повтори за огоньком»: нажимаешь светящееся драже — звучит нота челесты; три фразы мотива — три позы Феи (проиграть нельзя) →
// свет, мотив целиком, бальная книжка с фразой: «сказку» влетает последним → на поклон выходят герои всех окон → подарок Ирины Лелис.
// Под сценой: фраза (пропущенные слова — козочки со ссылкой на окно), розыгрыш, «Спасибо авторам», оффер к 8 Марта.
(() => {
  'use strict';

  // ── Окно загорается в свой день в 9:00 по Москве. Посмотреть заранее: ?preview. Проверка дат: ?today=2026-12-24T10:00
  const DAY_OPEN = new Date('2026-12-24T09:00:00+03:00');
  const qs = new URLSearchParams(location.search);
  const nowT = qs.get('today') ? new Date(qs.get('today') + '+03:00') : new Date();
  if (nowT < DAY_OPEN && !qs.has('preview')) {
    const wrap = document.querySelector('.stage-wrap');
    document.getElementById('reward')?.remove();
    const left = () => { const s = Math.max(0, (DAY_OPEN - (qs.get('today') ? nowT : new Date())) / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return d ? `${d} д ${h} ч` : `${h} ч ${m} мин`; };
    wrap.innerHTML = `<div class="locked-card">
      <img class="lc-goat" src="../assets/goat_24.webp" alt="">
      <p class="lc-riddle">Последний танец&nbsp;— самый сладкий</p>
      <h2>Окно загорится 24&nbsp;декабря в&nbsp;9:00</h2>
      <p class="lc-timer">Осталось <b id="lcLeft">${left()}</b></p>
      <a class="btn" href="../">Ко всем окнам</a>
    </div>`;
    setInterval(() => { const el = document.getElementById('lcLeft'); if (el) el.textContent = left(); }, 30000);
    return;
  }

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = id => document.getElementById(id);
  const stage = $('stage'), world = $('world'), cv = $('scene'), ctx = cv.getContext('2d');
  const gift = $('gift'), giftImg = $('giftImg'), giftHit = $('giftHit');
  const hint = $('hint'), showMe = $('showMe'), reward = $('reward'), replayBtn = $('replay'), soundBtn = $('sound');
  const desk = $('desk'), linesEl = $('lines'), bookNote = $('bookNote');
  ['ajar', 'open'].forEach(k => { const i = new Image(); i.src = `assets/gift_${k}.webp`; });

  // ── Рисунки Феи (ChatGPT, 08.12; копыта проверены — по четыре). Исходники: «Иллюстрации из Figma\Окно 24»
  // h / ref — доля роста стоящей фигуры; ax — опорное копыто (доля ширины); face — куда смотрит рисунок (1 — вправо)
  // реверанс нарисован крупнее (голова больше) — ref больше h, чтобы голова была того же размера, что в других позах
  const META = {
    fa_1: { w: 549, h: 1044, ax: .5073, ref: 1044, face: 1 },  // ждёт музыку
    fa_2: { w: 642, h: 1066, ax: .4593, ref: 1066, face: 1 },  // тянется к драже
    fa_4: { w: 549, h: 1054, ax: .5619, ref: 1054, face: 1 },  // скрещённые ноги
    fa_3: { w: 710, h: 1012, ax: .5169, ref: 1150, face: 1 },  // реверанс
  };
  // герои всех окон выходят на поклон (превью из общей папки assets)
  const CAST = [15, 18, 14, 16, 19, 17, 13]; // по одному: Мари, Принц, Дроссельмейер, Щелкунчик, Снежинка, Мышиный король, Коза
  const loadImg = src => { const im = new Image(); im.decoding = 'async'; im.src = src; return im; };
  const IM = { hall: loadImg('assets/hall.webp'), dark: loadImg('assets/hall_dark.webp') };
  const BELLS = ['pink', 'gold', 'pearl'].map(n => loadImg(`assets/bell_${n}.webp`));
  for (const k of Object.keys(META)) IM[k] = loadImg(`assets/${k}.webp`);
  // cast_N — герой окна N стоя на задних копытах, все высотой 640 px (13, 20, 22, 23 — стоящие позы из своих окон)
  CAST.forEach(d => { IM['g' + d] = loadImg(`assets/cast_${d}.webp`); });
  const okImg = im => im && im.complete && im.naturalWidth > 0;

  // ── Размеры. Зал 1672 × 941: пол — 0,835 высоты, люстра — (0,5; 0,2)
  const IMG_W = 1672, IMG_H = 941;
  let W = 0, H = 0, dpr = 1, gw = 0, gh = 0, giftAt = null;
  const L = { bx: 0, by: 0, bw: 0, bh: 0, cx: 0, cy: 0, hm: 0, chx: 0, chy: 0, R: 24 };
  const drops = [];
  const portrait = () => H > W;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function measure() {
    const r = stage.getBoundingClientRect();
    W = r.width; H = r.height;
    const P = portrait();
    // телефон: зал крупнее и прижат низом — пол начинается выше, и заднему ряду поклона есть где стоять на паркете
    const sc = Math.max(W / IMG_W, H / IMG_H) * (P ? 1.25 : 1.12);
    L.bw = IMG_W * sc; L.bh = IMG_H * sc;
    L.cx = W / 2; L.cy = H * (P ? .9 : .88);
    L.bx = clamp(L.cx - L.bw / 2, W - L.bw, 0); L.by = P ? H - L.bh : clamp(L.cy - L.bh * .835, H - L.bh, 0);
    L.floor = L.by + L.bh * .69;  // где в картинке зала стена переходит в паркет
    L.hm = P ? Math.min(H * .5, W * 1.05) : Math.min(H * .62, W * .42);
    L.chx = L.bx + L.bw / 2; L.chy = L.by + L.bh * .2;
    // драже — аркой над Феей: слева низкие ноты, справа высокие
    L.R = clamp(Math.min(W, H) * .06, 22, 34);
    const span = Math.min(W / 2 - L.R - 12, L.hm * 1.25), base = L.cy - L.hm * .86, arch = L.hm * .34;
    drops.length = 0;
    for (let i = 0; i < 7; i++) { const u = i / 6; drops.push({ x: L.cx - span + span * 2 * u, y: base - arch * Math.sin(Math.PI * u), hit: -9, i }); }
    gw = L.hm * (P ? .2 : .24); gh = gw * 311 / 332;
    Object.assign(gift.style, { width: gw + 'px', height: gh + 'px' });
    dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    layoutCast();
    if (giftAt) placeGift();
  }
  const fairyW = () => L.hm * live.k * META.fa_1.w / META.fa_1.h;
  function placeGift() {
    // на поклоне подарок стоит в ряду последним справа, ростом с героев на краю
    if (live.cast > 0 && giftSlot) { gw = giftSlot.w; gh = gw * 311 / 332; Object.assign(gift.style, { width: gw + 'px', height: gh + 'px' }); giftAt = { x: giftSlot.x, y: giftSlot.y }; gift.style.left = giftAt.x - gw / 2 + 'px'; gift.style.top = giftAt.y - gh + 'px'; return; }
    giftAt = portrait() ? { x: L.cx, y: Math.min(H - 6, L.cy + gh + 4) } : { x: L.cx - fairyW() * .55, y: L.cy + gh * .5 }; gift.style.left = giftAt.x - gw / 2 + 'px'; gift.style.top = giftAt.y - gh + 'px'; }

  // ── Поклон: каждый герой сказки — один раз, все в один ряд на полу, без нахлёста.
  // Пирамидка: Фея в центре чуть выше всех, рядом Мари и Принц, к краям герои всё меньше.
  // Слева четверо, справа трое — последним справа стоит подарок, чтобы ряд был ровным.
  const SIDE_L = [15, 14, 19, 13];   // Мари, Дроссельмейер, Снежинка, Коза
  const SIDE_R = [18, 16, 17];       // Принц, Щелкунчик, Мышиный король
  const STEP = [.78, .7, .62, .55];  // рост героя от роста Феи (в реверансе она сама .88), от центра к краю
  const castPos = [];
  let kEnd = .82, fxEnd = 0, fyEnd = 0, giftSlot = null;
  // Телефон: в один ряд восемь фигур выходят мелкими — ставим два ряда с перспективой зала.
  // Передний (ниже, крупнее): Мари, Фея, Принц. Задний (дальше по полу, меньше): Коза, Дроссельмейер, Снежинка | над Феей просвет | Щелкунчик, Мышиный король, подарок.
  // Задний ряд стоит выше голов переднего — никто никого не закрывает. Передний ряд увеличен на 20 % (Алина 08.12), задний подстраивается по ширине.
  function layoutPhone(ratio, fRatio) {
    const gap = 6, giftR = .3, S_FRONT = .8, CENTER = fRatio * .45;
    const BACK_L = [14, 19, 13], BACK_R = [16, 17];
    const s0 = stage.getBoundingClientRect(), d = desk.getBoundingClientRect();
    const top = (d.height ? d.bottom - s0.top : H * .45) + 58;  // под книжкой — место для подсказки
    const yF = H * .96, room = yF - top - 4;
    const sum = list => list.reduce((s, x) => s + ratio(x), 0), sumBack = sum(BACK_L) + sum(BACK_R);
    // прежний размер (подарок в переднем ряду) — от него +20 %
    const hd0 = Math.min(L.hm * .95, (W - 12 - gap * 4) / (fRatio + (ratio(15) + ratio(18)) * S_FRONT + giftR), (W - 12 - gap * 6) / (sumBack * .56 + CENTER), room / (.88 + .56));
    let hd = Math.min(hd0 * 1.2, L.hm * .95, (W - 12 - gap * 2) / (fRatio + (ratio(15) + ratio(18)) * S_FRONT));
    const backScale = h => clamp(((W - 12 - gap * 7) / h - CENTER - giftR * .7) / sumBack, .3, .56);
    let sb = backScale(hd);
    if ((.88 + sb) * hd > room) { hd = room / (.88 + sb); sb = backScale(hd); }
    const giftW = giftR * .7 * hd;
    const yB = Math.max(yF - .88 * hd - 4, L.floor + 10);  // задний ряд — ногами на паркете, не на базах колонн
    const leftW = ratio(15) * S_FRONT * hd + gap, rightW = ratio(18) * S_FRONT * hd + gap;
    const fx = L.cx + (leftW - rightW) / 2;
    kEnd = hd / L.hm; fxEnd = fx - L.cx; fyEnd = yF - L.cy;
    const row = (list, dir, y, from, s) => {
      let x = from;
      list.forEach(dd => {
        const h = hd * s, w = ratio(dd) * h;
        castPos.push({ d: dd, x: x + dir * w / 2, y, h, w, n: 0, flip: dir > 0 ? -1 : 1 });
        x += dir * (w + gap);
      });
      return x;
    };
    // задний ряд — первым (рисуется позади); центрируем по сцене, просвет — над Феей
    const bl = sum(BACK_L) * sb * hd + gap * 3, br = sum(BACK_R) * sb * hd + giftW + gap * 3, c = CENTER * hd / 2;
    const bx = clamp(fx, 6 + bl + c, W - 6 - br - c);
    row(BACK_L, -1, yB, bx - c, sb);
    const xb = row(BACK_R, 1, yB, bx + c, sb);
    const half = fRatio * hd / 2 + gap;
    row([15], -1, yF, fx - half, S_FRONT);
    row([18], 1, yF, fx + half, S_FRONT);
    giftSlot = { x: xb + giftW / 2, y: yB, w: giftW };
    // порядок выхода: передний ряд от Феи, потом задний
    const order = [15, 18, 14, 16, 19, 17, 13];
    castPos.forEach(p => { p.n = order.indexOf(p.d); });
  }  function layoutCast() {
    castPos.length = 0;
    const ratio = d => { const im = IM['g' + d]; return okImg(im) ? im.naturalWidth / im.naturalHeight : .45; };
    const fm = META.fa_3, fRatio = (fm.h / fm.ref) * (fm.w / fm.h); // ширина Феи в реверансе на единицу роста
    if (portrait()) return layoutPhone(ratio, fRatio);
    fyEnd = 0;
    const gap = portrait() ? 4 : 12;
    // сколько ширины ряд занимает на единицу роста Феи: слева герои, справа герои и подарок
    const side = list => list.reduce((s, d, i) => s + ratio(d) * STEP[i], 0);
    const giftR = .3;
    // телефон: подарок не в ряду, а перед Феей; ряд центрируем целиком (Фея чуть сдвигается в сторону короткой стороны)
    const P = portrait(), sL = side(SIDE_L), sR = side(SIDE_R) + (P ? 0 : giftR);
    const half = P ? (sL + sR) / 2 + fRatio / 2 : Math.max(sL, sR) + fRatio / 2;
    const avail = W / 2 - (P ? 6 : 12) - gap * (SIDE_L.length + 1);
    const hd = Math.min(L.hm * .82, avail / half);
    kEnd = hd / L.hm; fxEnd = P ? (sL - sR) / 2 * hd : 0;
    const fx = L.cx + fxEnd;
    const place = (list, dir) => {
      let x = fx + dir * (fRatio * hd / 2 + gap);
      list.forEach((d, i) => {
        const h = hd * STEP[i], w = ratio(d) * h;
        // все рисунки смотрят вправо: правую сторону разворачиваем — все лицом к Фее
        castPos.push({ d, x: x + dir * w / 2, y: L.cy, h, w, n: i * 2 + (dir > 0 ? 1 : 0), flip: dir > 0 ? -1 : 1 });
        x += dir * (w + gap);
      });
      return x;
    };
    place(SIDE_L, -1);
    const xr = place(SIDE_R, 1);
    giftSlot = P ? { x: fx, y: Math.min(H - 6, L.cy + giftR * hd * .94 + 6), w: giftR * hd * 1.1 } : { x: xr + giftR * hd / 2, y: L.cy, w: giftR * hd };
  }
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

  // ── Подсказка: над драже, а когда открыта книжка — под ней ──
  function showHint(text, xPx, yPx) {
    hint.textContent = text;
    const half = hint.offsetWidth / 2 + 12;
    hint.style.left = Math.max(half, Math.min(W - half, xPx)) + 'px';
    hint.style.top = Math.max(16, yPx) + 'px';
    hint.classList.remove('off');
  }
  const hideHint = () => hint.classList.add('off');
  function hintTop(text) {
    const s = stage.getBoundingClientRect(), d = desk.getBoundingClientRect();
    hint.textContent = text; // подсказка стоит над точкой (translate -100 %): прибавляем её высоту
    const y = (desk.classList.contains('on') ? d.bottom - s.top + 12 : 16) + hint.offsetHeight;
    showHint(text, W / 2, y);
  }

  // ── Звук (синтез в браузере) ──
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
    if (muted || !ac) return; const a = ac; const t = a.currentTime + when;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  const bell = (f, when = 0, vol = 0.05) => { tone(f, 1.6, vol, 'sine', when); tone(f * 2.01, 0.7, vol * .3, 'sine', when); tone(f * 3, .35, vol * .12, 'triangle', when); };
  // челеста: чистый тон + короткий звонкий обертон, как у колокольчиков
  const celesta = (f, when = 0, vol = .04) => { tone(f, 1.3, vol, 'sine', when); tone(f * 4.01, .2, vol * .3, 'sine', when); tone(f * 2, .5, vol * .22, 'triangle', when); };
  const harp = (fs, when = 0, vol = .016) => fs.forEach((f, i) => { tone(f, 1.6, vol, 'triangle', when + i * .07); tone(f * 2, .5, vol * .3, 'sine', when + i * .07); });
  soundBtn.addEventListener('click', () => {
    muted = !muted; soundBtn.setAttribute('aria-pressed', String(!muted));
    soundBtn.textContent = muted ? 'Звук выкл.' : 'Звук вкл.';
  });
  // Мотив «Танца Феи Драже» (Чайковский, общественное достояние), ми минор. Три фразы — три позы Феи.
  // Каждая нота ложится на своё драже: внутри фразы слева низкие, справа высокие; off — сдвиг фразы по арке
  const N = { Ds4: 311.13, E4: 329.63, Fs4: 369.99, G4: 392, As4: 466.16, B4: 493.88, Cs5: 554.37, D5: 587.33, Ds5: 622.25, E5: 659.25 };
  const PHRASES = [
    { notes: [N.G4, N.E4, N.G4, N.Fs4, N.Ds4, N.E4], off: 0, pose: 'fa_2', dir: 1 },
    { notes: [N.D5, N.B4, N.D5, N.Cs5, N.As4, N.B4], off: 3, pose: 'fa_4', dir: -1 },
    { notes: [N.E5, N.Ds5, N.E5, N.B4, N.G4, N.E4], off: 1, pose: 'fa_2', dir: -1 },
  ];
  PHRASES.forEach(p => { const u = [...new Set(p.notes)].sort((a, b) => a - b); p.drop = p.notes.map(f => u.indexOf(f) + p.off); });
  const HARP = [[164.81, 246.94, 329.63], [123.47, 246.94, 293.66], [164.81, 196, 329.63]];
  function playTheme(step = .34) {
    let t = 0;
    PHRASES.forEach((p, k) => {
      harp(HARP[k], t, .013);
      p.notes.forEach((f, i) => { celesta(f, t + i * step, .036); });
      t += p.notes.length * step + .25;
    });
    [164.81, 246.94, 329.63, 659.25].forEach((f, i) => bell(f, t + i * .06, .03));
    return t + 1;
  }

  // ── Фея и сцена ──
  const fairy = { key: 'fa_1', prev: null, t0: 0, dir: 1 };
  const live = { lit: 0, enter: 0, drops: 0, k: 1, fx: 0, fy: 0, cast: 0, bowT: -9, sparkle: 0, confetti: 0, lift: 0 };
  let clock = 0, cur = { ph: 0, n: 0 }, mode = '';
  function pose(key, dir) { if (fairy.key === key && (dir === undefined || dir === fairy.dir)) return; fairy.prev = { key: fairy.key, dir: fairy.dir }; fairy.key = key; if (dir !== undefined) fairy.dir = dir; fairy.t0 = clock; }
  function drawFig(c, im, m, x, y, hd, sxv, alpha, rot = 0) {
    if (alpha <= .01 || !okImg(im)) return;
    const h = hd * m.h / m.ref, w = h * m.w / m.h;
    c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(sxv * m.face, 1);
    c.globalAlpha = alpha; c.drawImage(im, -m.ax * w, -h, w, h); c.restore();
  }
  function shadow(c, x, y, hd, a, wide = 1) {
    c.save(); c.globalAlpha = a * .55; c.fillStyle = 'rgba(60, 22, 10, .55)';
    c.beginPath(); c.ellipse(x, y, hd * .13 * wide, hd * .026, 0, 0, 6.283); c.fill(); c.restore();
  }
  function drawFairy(c) {
    const hd = L.hm * live.k, a = smooth(0, .7, live.enter), fy = L.cy + live.fy, y = fy - (1 - live.enter) * 10;
    const mix = fairy.prev ? smooth(0, .35, clock - fairy.t0) : 1;
    const sway = Math.sin(clock * 1.4) * .01;
    const fx = L.cx + live.fx;
    shadow(c, fx, fy, hd, a);
    if (fairy.prev && mix < 1) drawFig(c, IM[fairy.prev.key], META[fairy.prev.key], fx, y, hd, fairy.prev.dir, a * (1 - smooth(.5, 1, mix)), sway);
    drawFig(c, IM[fairy.key], META[fairy.key], fx, y, hd, fairy.dir, a * (fairy.prev ? smooth(0, .5, mix) : 1), sway);
  }
  function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function chandelier(c, t, amount) {
    const R = L.bw * .13;
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let j = 0; j < 18; j++) {
      const a = hash(j + 7) * 6.283, d = hash(j + 13) * R, x = L.chx + Math.cos(a) * d, y = L.chy + Math.sin(a) * d * .45;
      const v = Math.pow(Math.max(0, Math.sin(t * 2.6 + j * 1.7)), 6) * amount;
      if (v < .02) continue;
      const g = c.createRadialGradient(x, y, 0, x, y, 9); g.addColorStop(0, `rgba(255, 236, 230, ${v})`); g.addColorStop(1, 'rgba(255, 200, 210, 0)');
      c.fillStyle = g; c.fillRect(x - 9, y - 9, 18, 18);
    }
    c.restore();
  }
  // сахарная пыль: розовая и золотая
  function dust(c, t, amount) {
    const n = Math.round(40 * amount);
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let j = 0; j < n; j++) {
      const h1 = hash(j), h2 = hash(j + 50), h3 = hash(j + 99);
      const y = (((t * (.03 + h2 * .04) + h3) % 1.1) - .05) * H;
      const x = (h1 * 1.1 - .05) * W + Math.sin(t * .7 + j) * 18;
      const s = 1.5 + h2 * 2.5, v = (.5 + .5 * Math.sin(t * 3 + j * 2.1)) * amount, pink = j % 2;
      const g = c.createRadialGradient(x, y, 0, x, y, s * 3);
      g.addColorStop(0, pink ? `rgba(255, 190, 215, ${v})` : `rgba(255, 232, 180, ${v})`); g.addColorStop(1, 'rgba(255, 200, 200, 0)');
      c.fillStyle = g; c.fillRect(x - s * 3, y - s * 3, s * 6, s * 6);
    }
    c.restore();
  }
  // конфетти-драже в финале: падают кругляшки
  function confetti(c, t, amount) {
    const n = Math.round(46 * amount);
    for (let j = 0; j < n; j++) {
      const h1 = hash(j + 300), h2 = hash(j + 400), h3 = hash(j + 500);
      const y = (((t * (.06 + h2 * .05) + h3) % 1.15) - .08) * H;
      const x = h1 * W + Math.sin(t * 1.3 + j) * 10, r = 2.5 + h2 * 3;
      c.fillStyle = ['#F4B6C8', '#F2C66B', '#FBF1E6', '#E98FAE'][j % 4]; c.globalAlpha = .85 * amount;
      c.beginPath(); c.ellipse(x, y, r, r * .8, t + j, 0, 6.283); c.fill();
    }
    c.globalAlpha = 1;
  }
  // колокольчики Феи Драже на тонкой нитке: розовый, золотой, жемчужный по кругу
  function drawDrops(c, t) {
    const a = live.drops; if (a <= .01) return;
    const lit = mode === 'game' ? PHRASES[cur.ph].drop[cur.n] : -1;
    drops.forEach((d, i) => {
      const age = clock - d.hit, swing = age < 3 ? Math.sin(age * 9) * Math.exp(-age * 2.4) * .22 : 0;
      const yy = d.y - (1 - a) * (d.y + L.R * 2) - live.lift * (d.y + L.R * 2);
      const R = L.R * (i === lit ? 1 + .06 * Math.sin(t * 5) : 1);
      const len = yy - R;
      c.save(); c.globalAlpha = a; c.translate(d.x, 0); c.rotate(swing * (len > 0 ? len / Math.max(1, d.y) : 0) * .5);
      c.strokeStyle = 'rgba(242, 198, 107, .5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, yy - R * 1.2); c.stroke();
      if (i === lit) {
        const g = c.createRadialGradient(0, yy, R * .5, 0, yy, R * 2.6);
        g.addColorStop(0, `rgba(255, 214, 228, ${.55 + .25 * Math.sin(t * 5)})`); g.addColorStop(1, 'rgba(255, 190, 215, 0)');
        c.fillStyle = g; c.fillRect(-R * 2.6, yy - R * 2.6, R * 5.2, R * 5.2);
      }
      const im = BELLS[i % 3];
      if (okImg(im)) { const bh = R * 2.5, bw = bh * im.naturalWidth / im.naturalHeight; c.drawImage(im, -bw / 2, yy - R * 1.25, bw, bh); }
      c.restore();
    });
  }
  function drawCast(c) {
    if (live.cast <= 0) return;
    const bowAge = clock - live.bowT;
    castPos.forEach((p, j) => {
      const q = smooth(p.n / CAST.length * .85, p.n / CAST.length * .85 + .15, live.cast);
      if (q <= .01) return;
      const dip = bowAge >= 0 && bowAge < 2.4 ? Math.sin(Math.min(1, (bowAge % 1.2) / 1) * Math.PI) * .07 : 0;
      const im = IM['g' + p.d]; if (!okImg(im)) return;
      const h = p.h, w = p.w, y = p.y + (1 - q) * 14;
      c.save(); c.globalAlpha = q * (p.back ? .9 : 1); c.translate(p.x, y);
      c.fillStyle = 'rgba(60, 22, 10, .3)'; c.beginPath(); c.ellipse(0, 0, w * .32, h * .04, 0, 0, 6.283); c.fill();
      c.rotate(dip * p.flip); c.scale(p.flip, 1 - dip * .6);
      if (p.back) c.filter = 'brightness(.82)';
      c.drawImage(im, -w / 2, -h, w, h); c.restore();
    });
  }
  function drawScene(t) {
    const c = ctx;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = '#140b0e'; c.fillRect(0, 0, W, H);
    if (okImg(IM.dark)) c.drawImage(IM.dark, L.bx, L.by, L.bw, L.bh);
    if (live.lit > 0 && okImg(IM.hall)) { c.globalAlpha = live.lit; c.drawImage(IM.hall, L.bx, L.by, L.bw, L.bh); c.globalAlpha = 1; }
    // розовый полумрак: свет Феи
    const vg = c.createRadialGradient(L.cx, L.cy - L.hm * .5, L.hm * .45, L.cx, L.cy - L.hm * .5, Math.max(W, H) * .8);
    vg.addColorStop(0, 'rgba(40, 10, 22, 0)'); vg.addColorStop(1, `rgba(40, 10, 22, ${.6 - live.lit * .25})`);
    c.fillStyle = vg; c.fillRect(0, 0, W, H);
    if (live.lit > 0) chandelier(c, t, live.lit);
    const g = c.createRadialGradient(L.cx, L.cy - L.hm * .35, 0, L.cx, L.cy - L.hm * .35, L.hm * 1.05);
    g.addColorStop(0, `rgba(255, 196, 214, ${.18 + .06 * (1 - live.lit)})`); g.addColorStop(1, 'rgba(255, 196, 214, 0)');
    c.fillStyle = g; c.fillRect(L.cx - L.hm * 1.2, L.cy - L.hm * 1.5, L.hm * 2.4, L.hm * 2.6);
    drawCast(c);
    drawFairy(c);
    drawDrops(c, t);
    if (live.sparkle > 0) dust(c, t, live.sparkle);
    if (live.confetti > 0) confetti(c, t, live.confetti);
  }
  function frame(now) { clock = now / 1000; drawScene(clock); requestAnimationFrame(frame); }

  // ── Искры ──
  function burst(x, y, n = 18, spread = 80, cls = '') {
    for (let i = 0; i < n; i++) {
      const sp = document.createElement('span'); sp.className = 'spark' + (cls ? ' ' + cls : '') + (i % 2 ? ' pink' : ''); world.appendChild(sp);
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
  const inStage = r => { const s = stage.getBoundingClientRect(); return { x: r.left - s.left + r.width / 2, y: r.top - s.top + r.height / 2 }; };

  // ── Игра «повтори за огоньком»: проиграть нельзя ──
  let idleTimer = null, phraseDone = null;
  function idle() { clearTimeout(idleTimer); showMe.hidden = true; idleTimer = setTimeout(() => { if (mode === 'game') { hintTop('Нажимай на колокольчик, который светится'); showMe.hidden = false; } }, 7000); }
  function dropAt(x, y) {
    let best = -1, bd = 1e9;
    drops.forEach((d, i) => { const dd = Math.hypot(x - d.x, y - d.y); if (dd < L.R + 12 && dd < bd) { bd = dd; best = i; } });
    return best;
  }
  function hitDrop(i) {
    if (mode !== 'game' || i < 0) return;
    audio(); idle();
    const p = PHRASES[cur.ph], want = p.drop[cur.n], d = drops[i];
    d.hit = clock;
    if (i !== want) { tone(1318.5, .08, .012, 'sine'); drops[want].hit = clock - .05; return; } // тихий «тинь», нужное драже качнётся
    hideHint(); showMe.hidden = true;
    celesta(p.notes[cur.n]); tone(p.notes[cur.n] / 2, .9, .01, 'sine');
    burst(d.x, d.y, 8, 26);
    if (cur.n === 0) pose(p.pose, p.dir);
    cur.n++;
    if (cur.n >= p.notes.length) {
      mode = 'pause'; live.sparkle = Math.min(1, live.sparkle + .35);
      ring(L.cx, L.cy - L.hm * .55, L.hm * .7, 900);
      const next = cur.ph + 1;
      setTimeout(() => { if (mode !== 'pause') return; if (next >= PHRASES.length) { phraseDone?.(); return; } cur = { ph: next, n: 0 }; mode = 'game'; idle(); }, reduce ? 300 : 900);
    }
  }
  stage.addEventListener('pointerdown', e => {
    if (mode !== 'game' || e.button > 0) return;
    const s = stage.getBoundingClientRect(); hitDrop(dropAt(e.clientX - s.left, e.clientY - s.top));
  });
  // клавиатура: Пробел или Enter — следующая нота
  addEventListener('keydown', e => {
    if (mode !== 'game' || !(e.key === ' ' || e.key === 'Enter')) return;
    if (e.target.closest && e.target.closest('a, button:not(#showMe), input')) return;
    e.preventDefault(); hitDrop(PHRASES[cur.ph].drop[cur.n]);
  });
  showMe.addEventListener('click', () => { if (mode === 'game') hitDrop(PHRASES[cur.ph].drop[cur.n]); });

  // ── Слова: запоминаются в браузере человека (localStorage) ──
  const KEY = 'advent-nutcracker-2026-words';
  const loadWords = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const PHRASE = [
    { w: 'Чудо', d: 13 }, { w: 'приходит', d: 14 }, { w: 'к' }, { w: 'тем,', d: 15 }, { w: 'кто', d: 16 }, { w: 'каждый', d: 17 },
    { w: 'вечер', d: 18 }, { w: 'зажигает', d: 19 }, { w: 'свет', d: 20 }, { w: 'и' }, { w: 'ждёт', d: 21 }, { w: 'свою', d: 22 }, { w: 'новогоднюю', d: 23 }, { w: 'сказку', d: 24 },
  ];
  const TOTAL = PHRASE.filter(p => p.d).length;
  const BEFORE = PHRASE.filter(p => p.d && p.d < 24).map(p => p.d);
  const wordOf = (w, d) => w[d] || PHRASE.find(p => p.d === d).w;
  let words = loadWords(), todayDone = false;
  const missing = () => BEFORE.filter(d => !words[d]);
  function missText(list) {
    const n = list.length, ws = n === 1 ? 'слова' : 'слов';
    if (n > 4) return `Не хватает ${n} ${ws} — все прошлые окна открыты`;
    const names = n === 1 ? `окно ${list[0]} открыто` : `окна ${list.slice(0, -1).join(', ')} и ${list[n - 1]} открыты`;
    return `Не хватает ${n} ${ws} — ${names}`;
  }

  // ── Бальная книжка: собранные слова уже на местах, пропущенные дни — козочки со ссылкой ──
  const slotEls = {};
  let measureCtx = null;
  function textW(s, font) { measureCtx = measureCtx || document.createElement('canvas').getContext('2d'); measureCtx.font = font; return measureCtx.measureText(s).width; }
  function buildBook() {
    linesEl.innerHTML = '';
    const fs = parseFloat(getComputedStyle(linesEl).fontSize) || 22, font = `700 ${fs}px Caveat, cursive`;
    PHRASE.forEach(p => {
      let el;
      if (!p.d) { el = document.createElement('span'); el.className = 'w'; el.textContent = p.w; }
      else if (p.d === 24) { el = document.createElement('span'); el.className = todayDone ? 'slot filled gold' : 'slot today'; el.innerHTML = todayDone ? DAY.word : '<small>сегодня</small>'; }
      else if (words[p.d]) { el = document.createElement('span'); el.className = 'slot filled'; el.textContent = wordOf(words, p.d); }
      else {
        el = document.createElement('a'); el.className = 'slot miss'; el.href = `../${p.d}/`;
        el.innerHTML = `<img src="../assets/goat_${p.d}.webp" alt=""><small>окно ${p.d}</small>`;
        el.setAttribute('aria-label', `Слово из окна ${p.d} ещё не собрано. Открыть окно ${p.d}`);
      }
      if (p.d) { el.dataset.d = p.d; el.style.setProperty('--w', Math.ceil(textW(wordOf(words, p.d), font) + 6) + 'px'); slotEls[p.d] = el; }
      linesEl.appendChild(el); linesEl.appendChild(document.createTextNode(' '));
    });
    updateBookNote();
  }
  function updateBookNote() {
    if (!todayDone) { bookNote.hidden = true; return; }
    const miss = missing(); bookNote.hidden = false;
    bookNote.innerHTML = miss.length
      ? `<b>${missText(miss)}</b> Пройди их и&nbsp;вернись&nbsp;— фраза соберётся`
      : '<b>Фраза собрана.</b> Ты можешь участвовать в&nbsp;розыгрыше&nbsp;— как, написано под сценой';
  }
  // вернулся из пропущенного окна — слово уже в книжке
  function refreshWords() {
    const w = loadWords(); if (JSON.stringify(w) === JSON.stringify(words)) return;
    words = w; renderPhrase(); if (desk.classList.contains('on')) buildBook();
  }
  addEventListener('pageshow', e => { if (e.persisted) refreshWords(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshWords(); });

  // ── Сброс ──
  let seenProgramme = false, giftShown = false;
  const startPressed = new Promise(res => $('startBtn').addEventListener('click', res, { once: true }));
  function reset() {
    run++; clearTimeout(idleTimer); mode = ''; cur = { ph: 0, n: 0 }; phraseDone = null;
    Object.assign(live, { lit: 0, enter: 0, drops: 0, k: 1, fx: 0, fy: 0, cast: 0, bowT: -9, sparkle: 0, confetti: 0, lift: 0 });
    Object.assign(fairy, { key: 'fa_1', prev: null, dir: 1 });
    stage.classList.remove('shown', 'open', 'playing');
    stage.classList.add('instant'); requestAnimationFrame(() => stage.classList.remove('instant'));
    gift.className = 'gift floor'; giftImg.src = 'assets/gift_closed.webp'; gift.style.transform = ''; giftAt = null; giftHit.hidden = true;
    world.querySelectorAll('.spark, .ring').forEach(n => n.remove());
    showMe.hidden = true; hideHint();
    $('giftModal').classList.remove('in'); $('giftModal').hidden = true; tapResolve = null;
    words = loadWords(); todayDone = false; desk.classList.remove('on'); bookNote.hidden = true;
    measure();
  }

  // ── Спектакль ──
  let tapResolve = null;
  giftHit.addEventListener('click', () => { if (tapResolve) { const r = tapResolve; tapResolve = null; r(); } });
  async function play() {
    reset(); const t = run;
    try {
      const prog = $('programme');
      if (!seenProgramme) {
        prog.hidden = false;
        await startPressed;
        if (!alive(t)) return;
        seenProgramme = true; audio();
        prog.classList.add('gone'); setTimeout(() => { prog.hidden = true; }, 500);
      } else prog.hidden = true;

      // 1. Занавес: зал в полумраке, Фея выходит в розовый свет, сверху спускаются драже
      stage.classList.add('shown');
      const r = stage.getBoundingClientRect();
      if (r.bottom > innerHeight || r.top < 0) stage.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      await wait(400, t);
      stage.classList.add('open');
      [659.25, 493.88, 392, 329.63].forEach((f, i) => celesta(f, i * .14, .03));
      await tween(1600, p => { live.enter = p; }, t, x => 1 - Math.pow(1 - x, 3));
      await tween(1200, p => { live.drops = p; }, t, x => 1 - Math.pow(1 - x, 3));

      // 2. Игра: три фразы мотива
      stage.classList.add('playing'); mode = 'game';
      hintTop('Нажимай на колокольчик, который светится'); idle();
      await new Promise(res => { phraseDone = res; });
      if (!alive(t)) return;
      finale(t);
    } catch (e) { if (e !== 'stop') console.error(e); }
  }

  // ── Финал: свет и мотив целиком → книжка, «сказку» → поклон всех героев → подарок
  async function finale(t) {
    try {
      mode = 'final'; clearTimeout(idleTimer); showMe.hidden = true; hideHint(); stage.classList.remove('playing');
      const dur = playTheme();
      tween(2600, p => { live.lit = p; }, t).catch(() => {});
      live.sparkle = 1; pose('fa_2', 1);
      await tween(1400, p => { live.lift = p; }, t, x => x * x);
      live.drops = 0;
      // Фея чуть отступает — над ней открывается книжка
      words = loadWords(); buildBook(); desk.classList.add('on');
      layoutCast(); const k0 = live.k, f0 = live.fx, y0 = live.fy;
      await tween(900, p => { live.k = k0 + (kEnd - k0) * p; live.fx = f0 + (fxEnd - f0) * p; live.fy = y0 + (fyEnd - y0) * p; }, t);
      measure();

      // «сказку» вылетает из рук Феи и ложится последним словом
      const slot = slotEls[24];
      const s0 = stage.getBoundingClientRect(), sr = slot.getBoundingClientRect();
      const fly = document.createElement('span'); fly.className = 'card-w fly gold'; fly.textContent = DAY.word; stage.appendChild(fly);
      const fx = L.cx - fly.offsetWidth / 2, fy = L.cy - L.hm * live.k * .7;
      await new Promise(res => fly.animate([
        { transform: `translate(${fx}px, ${fy}px) scale(.4)`, opacity: 0 },
        { transform: `translate(${fx}px, ${fy - 20}px) scale(1.1)`, opacity: 1, offset: .35 },
        { transform: `translate(${sr.left - s0.left + (sr.width - fly.offsetWidth) / 2}px, ${sr.top - s0.top + (sr.height - fly.offsetHeight) / 2}px) scale(.9)`, opacity: .2 }
      ], { duration: reduce ? 200 : 1300, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).onfinish = res);
      fly.remove();
      todayDone = true; saveWord();
      const f = document.createElement('span'); f.className = 'slot filled ink gold'; f.dataset.d = 24; f.textContent = DAY.word;
      f.style.setProperty('--w', slot.style.getPropertyValue('--w')); slot.replaceWith(f); slotEls[24] = f;
      const c = inStage(f.getBoundingClientRect()); burst(c.x, c.y, 18, 40);
      [659.25, 830.61, 987.77, 1318.51].forEach((fq, i) => bell(fq, i * .09, .04));
      updateBookNote(); renderPhrase();
      await wait(900, t);

      // поклон: из-за кулис выходят герои всех окон
      layoutCast();
      CAST.forEach((_, i) => celesta([329.63, 392, 493.88, 587.33, 659.25, 783.99, 987.77, 1174.66, 1318.51, 1567.98, 1975.53][i], i * .13 + .05, .022));
      await tween(CAST.length * 130 + 500, p => { live.cast = p; }, t, x => x);
      pose('fa_3', 1); live.bowT = clock; live.confetti = 1;
      harp([164.81, 246.94, 329.63, 415.3, 493.88], 0, .02);
      await wait(1800, t);

      if (giftShown) { mode = 'done'; return; }
      // подарок у ног Феи
      placeGift(); gift.classList.add('on');
      gift.animate([{ transform: 'scale(.2)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], { duration: reduce ? 150 : 600, easing: 'cubic-bezier(.2,1.2,.3,1)' });
      ring(giftAt.x, giftAt.y - gh * .5, gw * 1.5, 800); bell(1567.98, 0, .05);
      await wait(700, t);
      const gr = gift.getBoundingClientRect(), sr2 = stage.getBoundingClientRect();
      const hx = gr.left - sr2.left + gr.width / 2, hy = gr.top - sr2.top;
      if (portrait()) hintTop('Коснись подарка'); else showHint('Коснись подарка', hx, hy - 10);
      Object.assign(giftHit.style, { left: gr.left - sr2.left - gr.width * .25 + 'px', top: hy - gr.height * .25 + 'px', width: gr.width * 1.5 + 'px', height: gr.height * 1.5 + 'px' });
      mode = 'done';
      await new Promise(res => { tapResolve = res; giftHit.hidden = false; });
      hideHint(); giftHit.hidden = true;
      giftImg.src = 'assets/gift_ajar.webp'; tone(520, .2, .04, 'triangle');
      await wait(380, t);
      giftImg.src = 'assets/gift_open.webp'; gift.classList.add('opened');
      [659.25, 830.61, 987.77, 1318.51].forEach((fq, i) => bell(fq, i * .12, .05));
      const g2 = gift.getBoundingClientRect();
      burst(g2.left - sr2.left + g2.width / 2, g2.top - sr2.top + g2.height * .3, 26, 90);
      await wait(650, t);
      giftShown = true; reward.hidden = false;
      openGift(gift.getBoundingClientRect());
    } catch (e) { if (e !== 'stop') console.error(e); }
  }

  // ── Данные окна ──
  // Окно Ирины Лелис, сообщество vk.ru/club207079017. Подарок — из её голосовых 08.12: −500 ₽ на любую процедуру + профессиональный уход.
  // Скидки на обучение НЕТ — только на услуги (решение Алины 14.12). [УТОЧНИТЬ у Иры] срок скидки 500 ₽.
  const DAY = {
    date: 24, word: 'сказку',
    gift: {
      title: 'Подарок дня: скидка 500 ₽ на любую процедуру', lead: 'И профессиональный уход в подарок.', how: 'и пришли ей слово дня',
      art: 'assets/gift_art.jpg', artAlt: 'Фея Драже в бальном зале',
      cta: { text: 'Написать Ирине', href: 'https://vk.ru/club207079017' },
    },
    from: { name: 'Ирины Лелис', initials: 'ИЛ', role: 'Бьюти-мастер, Мурманск', link: 'https://vk.ru/club207079017', linkText: 'Сообщество Ирины ВК' },
  };
  // Розыгрыш 25 декабря (решение Алины 08.12). [ЖДЁМ от Алины] главный приз, время, ссылка на пост адвента
  const RAFFLE = {
    when: '25&nbsp;декабря',
    post: 'https://vk.ru/club226666043',
    prizes: [
      { what: 'Оформление сообщества ВК под ключ: обложка, аватар, меню и&nbsp;обложки разделов', from: 'от Алины Кругликовой' },
      { what: 'Маникюр с&nbsp;гель-лаком', from: 'от Карины Никитиной' },
      { what: 'Ассорти сырников, 1,5&nbsp;кг', from: 'от Лины' },
      { what: 'Скидка 2&nbsp;000&nbsp;₽ на&nbsp;фотодень или съёмку до&nbsp;31&nbsp;марта 2027', from: 'от Марии Махининой' },
      { what: 'Лёгкий массаж лица и&nbsp;маска', from: 'от студии MyFace' },
      { what: 'Любая процедура бесплатно', from: 'от Ирины Лелис' },
      { what: 'Любая процедура на&nbsp;выбор бесплатно', from: 'от Анны, косметолога' },   // 16.12: слова Анны — «бесплатная процедура на выбор»
    ],
  };
  // Авторы окон. link: null — ссылки ещё нет, имя показываем без ссылки
  const AUTHORS = [
    { d: 13, win: 'Занавес', who: 'Алина Кругликова', what: 'сайты и оформление ВК', link: 'https://vk.ru/club226666043' },
    { d: 14, win: 'Ёлка растёт', who: 'Дарья', what: 'фотопроекты', link: 'https://vk.ru/fotoproekty051' },
    { d: 15, win: 'Щелкунчик для Мари', who: 'Эвелина Гольдман', what: 'мастер депиляции', link: 'https://vk.ru/evelina.gold' },
    { d: 16, win: 'Полночь', who: 'Алина Кругликова', what: 'сайты и оформление ВК', link: 'https://vk.ru/club226666043' },
    { d: 17, win: 'Битва с Мышиным королём', who: 'Студия MyFace', what: 'массаж лица', link: 'https://vk.ru/myface51' },
    { d: 18, win: 'Превращение', who: 'Карина Никитина', what: 'маникюр и педикюр', link: 'https://vk.ru/rina.nogti' },
    { d: 19, win: 'Вальс снежных хлопьев', who: 'PetLove', what: 'груминг-студия', link: 'https://vk.ru/petlove51' },
    { d: 20, win: 'Путь в страну сладостей', who: '«Нет волос и точка»', what: 'студия эстетики', link: 'https://vk.ru/netvolositochka' },
    { d: 21, win: 'Шоколад, кофе, чай', who: 'Лина', what: 'полуфабрикаты', link: 'https://vk.ru/lina_vkusno' },
    { d: 22, win: 'Вальс цветов', who: 'Мария Махинина', what: 'семейный фотограф', link: 'https://vk.ru/marymakhininaph' },
    { d: 23, win: 'Па-де-де', who: 'Анна', what: 'косметолог', link: 'https://vk.ru/club244241509' },
    { d: 24, win: 'Фея Драже', who: 'Ирина Лелис', what: 'бьюти-мастер', link: 'https://vk.ru/club207079017' },
  ];
  function fillPage() {
    $('raffleWhen').innerHTML = RAFFLE.when;
    $('rafflePost').href = RAFFLE.post;
    $('prizes').innerHTML = RAFFLE.prizes.map(p => `<li><b>${p.what}</b> <span class="muted">${p.from}</span></li>`).join('');
    $('authors').innerHTML = AUTHORS.map(a => {
      const tag = a.link ? `a href="${a.link}" target="_blank" rel="noopener"` : 'div';
      return `<li><${tag} class="author${a.link ? '' : ' nolink'}"><img src="../assets/goat_${a.d}.webp" alt="" loading="lazy">
        <span class="au-text"><span class="au-day">${a.d}&nbsp;декабря · ${a.win}</span><b>${a.who}</b><span class="au-what">${a.what}</span></span></${tag.split(' ')[0]}></li>`;
    }).join('');
  }

  // ── Попап подарка ──
  const modal = $('giftModal'), card = modal.querySelector('.modal-card');
  let lastFocus = null;
  function fillGift() {
    const g = DAY.gift, f = DAY.from;
    $('giftTitle').textContent = g.title; $('giftLead').textContent = g.lead;
    $('giftArt').src = g.art; $('giftArt').alt = g.artAlt;
    $('fromName').textContent = f.name; $('giftBy').textContent = f.name; $('giftBy').href = f.link; { const av = $('fromAva'); av.textContent = ''; av.style.backgroundImage = 'url(../assets/' + (f.initials === 'АК' ? 'alina' : 'head_24') + '.webp)'; } $('fromRole').textContent = f.role;
    $('fromLink').href = f.link; $('fromLinkText').textContent = f.linkText;
    $('fromLink').hidden = f.link === g.cta.href;
    $('giftHow').textContent = g.how || ''; $('giftHow').hidden = !g.how;
    const c = $('giftCta'); c.textContent = g.cta.text; c.href = g.cta.href; c.target = '_blank'; c.rel = 'noopener';
    $('prizeWhen').innerHTML = RAFFLE.when;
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

  // ── Фраза под сценой: пропущенные слова — козочки со ссылкой на своё окно ──
  function saveWord() { const w = loadWords(); w[DAY.date] = DAY.word; try { localStorage.setItem(KEY, JSON.stringify(w)); } catch {} words = w; }
  function phraseItems(el, links) {
    const w = loadWords(); el.innerHTML = ''; let n = 0;
    PHRASE.forEach((p, i) => {
      let sp;
      if (!p.d) { sp = document.createElement('span'); sp.textContent = p.w; sp.className = 'pw free'; }
      else if (w[p.d]) { sp = document.createElement('span'); sp.textContent = w[p.d]; sp.className = 'pw on'; n++; }
      else if (links) { sp = document.createElement('a'); sp.className = 'pw miss'; sp.href = `../${p.d}/`; sp.innerHTML = `<img src="../assets/goat_${p.d}.webp" alt="">окно ${p.d}`; }
      else { sp = document.createElement('span'); sp.className = 'pw blank'; sp.title = `Слово из окна ${p.d}`; }
      el.appendChild(sp);
      if (i < PHRASE.length - 1) el.appendChild(document.createTextNode(' '));
    });
    el.setAttribute('aria-label', `Секретная фраза: открыто ${n} слов из ${TOTAL}`);
    return n;
  }
  function renderPhrase() {
    const n = phraseItems($('phrase'), true);
    phraseItems($('phraseModal'), false);
    $('dwWord').textContent = DAY.word;
    $('dwCount').textContent = n === TOTAL ? `Собрано ${n} из ${TOTAL} — фраза целиком` : `Собрано ${n} из ${TOTAL}. Пропущенные окна ещё открыты`;
    $('phraseCount').textContent = `· ${n} из ${TOTAL}`;
    $('raffleReady').hidden = n !== TOTAL;
  }
  $('copyWords').addEventListener('click', async () => {
    const w = loadWords(), text = PHRASE.map(p => !p.d ? p.w : (w[p.d] || '…')).join(' ');
    try { await navigator.clipboard.writeText(text); $('copyWords').textContent = 'Скопировано'; }
    catch { $('copyWords').textContent = text; }
    setTimeout(() => { $('copyWords').textContent = 'Скопировать фразу'; }, 2000);
  });
  replayBtn.addEventListener('click', () => { stage.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); giftShown = false; play(); });
  addEventListener('resize', () => { measure(); });
  if (qs.has('debug')) window.__adv = {
    st: () => ({ mode, ph: cur.ph, n: cur.n, miss: missing(), W, H, drops: drops.map(d => [Math.round(d.x), Math.round(d.y)]), R: L.R }),
    next: () => hitDrop(PHRASES[cur.ph].drop[cur.n]), wrong: () => hitDrop((PHRASES[cur.ph].drop[cur.n] + 1) % 7),
    solve: () => { const go = () => { if (mode === 'game') { hitDrop(PHRASES[cur.ph].drop[cur.n]); setTimeout(go, 60); } else if (mode === 'pause') setTimeout(go, 200); }; go(); },
  };

  document.querySelectorAll('img').forEach(i => i.setAttribute('data-pin-nopin', 'true'));
  const ready = async () => { try { await document.fonts.load('700 22px Caveat', 'Чудо'); } catch {} fillPage(); measure(); reset(); renderPhrase(); requestAnimationFrame(frame); play(); };
  if (document.readyState === 'complete') ready(); else addEventListener('load', ready);
})();
