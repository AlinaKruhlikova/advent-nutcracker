// Адвент «Щелкунчик» — главная «Окна дома Дроссельмейера».
// Окно загорается в 9:00 по Москве (Мурманск) в свой день. До даты — иней и силуэт героя с загадкой.
// Для проверки: ?today=2026-12-15T12:00 — притвориться, что сейчас это время.
(() => {
  'use strict';
  const q = new URLSearchParams(location.search);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // area — место в коллаже (см. grid-template-areas), shape — форма рамы, scene — фон главы
  const DAYS = [
    { d: 13, area: 'a', shape: 'rect',  scene: 'room',     title: 'Занавес',                  riddle: 'Кто первым выйдет на сцену?', art: true, pos: '45% 42%' },   // art — своя сцена assets/win_NN.webp, pos — что держать в кадре, drop: [масштаб, сдвиг вниз %] — чтобы номер не ложился на голову
    { d: 14, area: 'b', shape: 'arch',  scene: 'room',     title: 'Ёлка растёт',              riddle: 'У него монокль и ключ от\u00a0любого чуда', art: true, pos: '50% 45%' },
    { d: 15, area: 'c', shape: 'rect',  scene: 'room',     title: 'Щелкунчик для Мари',       riddle: 'Подарок, который умеет колоть орехи', art: true, pos: '50% 40%' },
    { d: 16, area: 'd', shape: 'arch',  scene: 'room',     title: 'Полночь',                  riddle: 'Часы бьют двенадцать. Кто проснётся?', art: true, pos: '45% 40%' },
    { d: 17, area: 'e', shape: 'arch',  scene: 'battle',   title: 'Битва с Мышиным королём',  riddle: 'Его войско шуршит под полом', art: true, pos: '50% 40%' },
    { d: 18, area: 'f', shape: 'rect',  scene: 'battle',   title: 'Превращение',              riddle: 'Деревянный станет живым', art: true, pos: '45% 45%' },
    { d: 19, area: 'g', shape: 'rect',  scene: 'snow',     title: 'Вальс снежных хлопьев',    riddle: 'Она кружится и тает на ладони', art: true, pos: '50% 12%' },
    { d: 20, area: 'h', shape: 'arch',  scene: 'sweets',   title: 'Путь в страну сладостей',  riddle: 'Река, по которой плывут облизываясь', art: true, pos: '40% 50%' },
    { d: 21, area: 'i', shape: 'round', scene: 'sweets',   title: 'Шоколад, кофе, чай',       riddle: 'Три чашки, три танца', art: true, pos: '42% 40%' },
    { d: 22, area: 'j', shape: 'arch',  scene: 'ballroom', title: 'Вальс цветов',             riddle: 'Самый душистый танец бала', art: true, pos: '48% 40%' },
    { d: 23, area: 'k', shape: 'rect',  scene: 'ballroom', title: 'Па-де-де',                 riddle: 'Двое, и весь зал замирает', art: true, pos: '50% 45%' },
    { d: 24, area: 'l', shape: 'arch',  scene: 'sweets',   title: 'Фея Драже',                riddle: 'Последняя гостья звенит, как колокольчик', art: true, pos: '45% 40%' },
  ];
  const openAt = d => new Date(`2026-12-${d}T09:00:00+03:00`);
  const now = () => { const t = q.get('today'); return t ? new Date(t + (/[+Z]/.test(t.slice(10)) ? '' : '+03:00')) : new Date(); };
  const href = d => `${d}/`;
  // 11.12: пробный режим окна 13 закрыт — все окна открываются в свой день в 9:00
  const state = (d, n) => n < openAt(d) ? 'locked' : (d === 24 || n < openAt(d + 1)) ? 'today' : 'past';
  const fmt = ms => {
    const s = Math.max(0, Math.floor(ms / 1000)), dd = Math.floor(s / 86400), hh = Math.floor(s % 86400 / 3600), mm = Math.floor(s % 3600 / 60);
    return dd > 0 ? `${dd} д ${hh} ч` : hh > 0 ? `${hh} ч ${mm} мин` : `${mm} мин`;
  };

  // ── Окна ──
  const box = document.getElementById('windows');
  function render() {
    const n = now(); box.innerHTML = '';
    const next = DAYS.find(x => state(x.d, n) === 'locked');
    DAYS.forEach(w => {
      const st = state(w.d, n), isNext = next && next.d === w.d;
      const el = document.createElement(st === 'locked' ? 'button' : 'a');
      el.className = `win ${w.shape} is-${st === 'demo' ? 'today' : st}${isNext ? ' is-next' : ''}`;
      const PH = { 13: [4, 3], 14: [2, 3], 15: [2, 2], 16: [2, 2], 17: [2, 3], 18: [2, 2], 19: [4, 2], 20: [2, 2], 21: [2, 2], 22: [2, 3], 23: [2, 3], 24: [4, 3] }[w.d];   // телефон: колонки × ряды
      el.style.setProperty('--area', w.area); el.style.setProperty('--c', PH[0]); el.style.setProperty('--rr', PH[1]);
      if (st !== 'locked') el.href = href(w.d); else el.type = 'button';
      let cap;
      if (st === 'demo') cap = `<span class="state">Пробное окно</span><span class="title">${w.title}</span><span class="go">Заглянуть</span>`;
      else if (st === 'today') cap = `<span class="state">Сегодня</span><span class="title">${w.title}</span><span class="go">Открыть окно</span>`;
      else if (st === 'past') cap = `<span class="title">${w.title}</span><span class="state">Посмотреть ещё раз</span>`;
      else {
        // 11.12: «завтра» — только если окно правда откроется завтра (по Москве)
        const msk = x => x.toLocaleDateString('ru-RU', { timeZone: 'Europe/Moscow' });
        const tmr = new Date(n.getTime() + 86400000);
        const when = msk(openAt(w.d)) === msk(n) ? 'Сегодня в\u00a09:00' : msk(openAt(w.d)) === msk(tmr) ? 'Завтра в\u00a09:00' : `Откроется ${w.d}\u00a0декабря`;
        cap = `<p class="riddle">${w.riddle}</p><span class="state">${when}</span>`;
      }
      // Открытое окно со своей сценой — цельная картина; иначе фон главы + герой (до даты — силуэт)
      const art = w.art && st !== 'locked';
      const pic = art
        ? `<img class="scene art" src="assets/win_${w.d}.webp" alt="" loading="lazy" style="object-position:${w.pos || '50% 50%'}${w.drop ? `;--sc:${w.drop[0]};--ty:${w.drop[1]}%` : ''}">`
        : `<img class="scene" src="assets/scene_${w.scene}.webp" alt="" loading="lazy">
          <img class="actor" src="assets/goat_${w.d}.webp" alt="" loading="lazy">`;
      // Иней: два узора по очереди, каждый второй — зеркально, чтобы соседние окна не повторялись
      const fv = `fv${w.d % 2 + 1}${Math.floor((w.d - 13) / 2) % 2 ? ' flip' : ''}`;
      const frost = st === 'locked' ? `<span class="frost ${fv}"></span>`
        : (st === 'today' || st === 'demo') && !reduce ? `<span class="frost melt ${fv}"></span>` : '';
      el.innerHTML = `<span class="pane">
          ${pic}
          ${frost}<span class="shade"></span>
        </span>
        <span class="num">${w.d}</span>
        <span class="cap">${cap}</span>`;
      el.setAttribute('aria-label', st === 'locked' ? `${w.d} декабря. Загадка: ${w.riddle}. Окно откроется ${w.d} декабря в 9:00` : `${w.d} декабря. ${w.title}`);
      if (st === 'locked') thaw(el);
      box.appendChild(el);
    });
  }

  // Иней оттаивает под пальцем или мышью; нажатие — окно вздрагивает
  function thaw(el) {
    const fr = el.querySelector('.frost'); let r = 0, target = 0, raf = 0;
    const loop = () => { r += (target - r) * 0.18; fr.style.setProperty('--fr', r.toFixed(1) + 'px'); if (Math.abs(target - r) > .5) raf = requestAnimationFrame(loop); else raf = 0; };
    const go = t => { target = t; if (!raf) raf = requestAnimationFrame(loop); };
    const move = e => { const b = el.getBoundingClientRect(); fr.style.setProperty('--fx', (e.clientX - b.left) + 'px'); fr.style.setProperty('--fy', (e.clientY - b.top) + 'px'); go(Math.min(b.width, b.height) * 0.32); };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerdown', move);
    el.addEventListener('pointerleave', () => go(0));
    el.addEventListener('click', () => { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); });
  }

  // ── Первый экран ──
  function renderHero() {
    const n = now(), cur = DAYS.find(x => state(x.d, n) === 'today'), next = DAYS.find(x => state(x.d, n) === 'locked');
    const opened = DAYS.filter(x => ['today', 'past'].includes(state(x.d, n))).length;
    document.getElementById('dayCount').textContent = opened ? `Открыто ${opened} из 12` : 'Старт 13 декабря';
    document.getElementById('heroDate').textContent = cur ? `Сегодня ${cur.d} декабря горит окно ${cur.d}` : ''; document.getElementById('heroDate').hidden = !cur;   // 11.12: до старта строку не показываем — про первое окно уже говорит таймер;
    const t = document.getElementById('timer');
    if (!next) t.innerHTML = 'Все 12 окон горят. Розыгрыш 25&nbsp;декабря в&nbsp;ВК';
    else t.innerHTML = `${opened ? 'Следующее окно загорится' : 'Первое окно загорится'} через <b>${fmt(openAt(next.d) - n)}</b>`;
  }

  // ── Гирлянда: лампочки по проводу ──
  function garland() {
    const g = document.getElementById('garland'), path = g.querySelector('path');
    g.querySelectorAll('.bulb').forEach(b => b.remove());
    const W = g.clientWidth, L = path.getTotalLength(), n = Math.max(10, Math.round(W / 70));
    const colors = ['#FFD27A', '#E8574A', '#FFF2C8', '#E9A23B'];
    for (let i = 0; i < n; i++) {
      const p = path.getPointAtLength((i + .5) / n * L), b = document.createElement('span');
      b.className = 'bulb'; b.style.left = (p.x / 1000 * W) + 'px'; b.style.top = (p.y + 2) + 'px';
      b.style.setProperty('--c', colors[i % colors.length]); b.style.animationDelay = (-Math.random() * 2.4) + 's';
      g.appendChild(b);
    }
  }

  // ── Снег ──
  if (!reduce) {
    const c = document.getElementById('snow'), x = c.getContext('2d'); let fl = [];
    const fit = () => { const k = devicePixelRatio || 1; c.width = innerWidth * k; c.height = innerHeight * k;
      fl = Array.from({ length: Math.round(innerWidth / 9) }, () => ({ x: Math.random() * c.width, y: Math.random() * c.height, r: (Math.random() * 1.8 + .5) * k, s: (Math.random() * .5 + .2) * k, w: Math.random() * 6.28 })); };
    fit(); addEventListener('resize', fit);
    (function loop() {
      x.clearRect(0, 0, c.width, c.height); x.fillStyle = 'rgba(243, 233, 220, .6)';
      for (const f of fl) { f.y += f.s; f.w += .01; f.x += Math.sin(f.w) * .3; if (f.y > c.height) { f.y = -4; f.x = Math.random() * c.width; } x.beginPath(); x.arc(f.x, f.y, f.r, 0, 6.28); x.fill(); }
      requestAnimationFrame(loop);
    })();
  }

  // ── Фраза: только слова, собранные в этом браузере ──
  const KEY = 'advent-nutcracker-2026-words';
  const loadWords = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const PHRASE = [
    { w: 'Чудо', d: 13 }, { w: 'приходит', d: 14 }, { w: 'к' }, { w: 'тем,', d: 15 }, { w: 'кто', d: 16 }, { w: 'каждый', d: 17 },
    { w: 'вечер', d: 18 }, { w: 'зажигает', d: 19 }, { w: 'свет', d: 20 }, { w: 'и' }, { w: 'ждёт', d: 21 }, { w: 'свою', d: 22 }, { w: 'новогоднюю', d: 23 }, { w: 'сказку', d: 24 },
  ];
  function renderPhrase() {
    const w = loadWords(), el = document.getElementById('phrase'); el.innerHTML = ''; let n = 0;
    PHRASE.forEach((p, i) => {
      const s = document.createElement('span');
      if (!p.d) { s.textContent = p.w; s.className = 'pw free'; }
      else if (w[p.d]) { s.textContent = w[p.d]; s.className = 'pw on'; n++; }
      else { s.className = 'pw blank'; s.title = `Слово откроется ${p.d} декабря`; }
      el.appendChild(s); if (i < PHRASE.length - 1) el.appendChild(document.createTextNode(' '));
    });
    document.getElementById('phraseCount').textContent = `· ${n} из ${PHRASE.filter(p => p.d).length}`;
  }

  // ── Поделиться ──
  const url = location.origin + location.pathname;
  const shareText = 'Сказка на 12 вечеров из Мурманска: каждый день новое окно, подарки от мастеров и секретная фраза';
  document.getElementById('shareVk').href = `https://vk.com/share.php?url=${encodeURIComponent(url)}&title=${encodeURIComponent(shareText)}`;
  document.getElementById('shareCopy').addEventListener('click', async e => {
    const b = e.currentTarget;
    try { if (navigator.share && matchMedia('(pointer: coarse)').matches) { await navigator.share({ title: 'Адвент «Щелкунчик»', text: shareText, url }); return; }
      await navigator.clipboard.writeText(url); b.textContent = 'Ссылка скопирована'; }
    catch { b.textContent = url; }
    setTimeout(() => { b.textContent = 'Скопировать ссылку'; }, 2500);
  });

  // ── Участницы: блок появится, когда участницы подтвердят имена (данные — в «Карта 12 окон») ──

  render(); renderHero(); renderPhrase(); garland();
  addEventListener('resize', garland);
  setInterval(() => { renderHero(); }, 30000);
})();
