// Данные 12 окон — те же, что на сайте адвента (главная app.js и список авторов в окне 24, 09.12.2026).
const SITE = 'https://alinakruhlikova.github.io/advent-nutcracker/';
const SITE_SHORT = 'alinakruhlikova.github.io/advent-nutcracker';
const ADVENT_VK = 'https://vk.ru/club226666043';
const WINDOWS = [
  { d: 13, wd: 'вс', shape: 'rect',  title: 'Занавес',                 riddle: 'Кто первым выйдет на сцену?',            pos: '45% 42%', who: 'Алины Кругликовой', what: 'сайты и оформление ВК', link: 'https://vk.ru/club226666043' },
  { d: 14, wd: 'пн', shape: 'arch',  title: 'Ёлка растёт',             riddle: 'У него монокль и ключ от любого чуда', pos: '50% 45%', who: 'Дарьи',             what: 'фотопроекты',           link: 'https://vk.ru/fotoproekty051' },
  { d: 15, wd: 'вт', shape: 'rect',  title: 'Щелкунчик для Мари',      riddle: 'Подарок, который умеет колоть орехи',          pos: '50% 40%', who: 'Эвелины Гольдман',  what: 'мастер депиляции',      link: 'https://vk.ru/evelina.gold' },
  { d: 16, wd: 'ср', shape: 'arch',  title: 'Полночь',                 riddle: 'Часы бьют двенадцать. Кто проснётся?',         pos: '45% 40%', who: 'Алины Кругликовой', what: 'стикеры с козой и разбор страницы ВК', link: 'https://vk.ru/club226666043' },  // 15.12: вместо Анастасии Мироненко
  { d: 17, wd: 'чт', shape: 'arch',  title: 'Битва с Мышиным королём', riddle: 'Его войско шуршит под полом',             pos: '50% 40%', who: 'студии MyFace',     what: 'массаж лица',           link: 'https://vk.ru/myface51' },
  { d: 18, wd: 'пт', shape: 'rect',  title: 'Превращение',             riddle: 'Деревянный станет живым',                      pos: '45% 45%', who: 'Карины Никитиной',  what: 'маникюр и педикюр', link: 'https://vk.ru/rina.nogti' },
  { d: 19, wd: 'сб', shape: 'rect',  title: 'Вальс снежных хлопьев',   riddle: 'Она кружится и тает на ладони',     pos: '50% 12%', who: 'груминг-студии PetLove', what: 'груминг',          link: 'https://vk.ru/petlove51' },
  { d: 20, wd: 'вс', shape: 'arch',  title: 'Путь в страну сладостей', riddle: 'Река, по которой плывут облизываясь', pos: '40% 50%', who: 'студии «Нет волос и точка»', what: 'эстетика лица и тела', link: 'https://vk.ru/netvolositochka' },
  { d: 21, wd: 'пн', shape: 'round', title: 'Шоколад, кофе, чай',      riddle: 'Три чашки, три танца',                         pos: '42% 40%', who: 'Лины',              what: 'домашние полуфабрикаты', link: 'https://vk.ru/lina_vkusno' },
  { d: 22, wd: 'вт', shape: 'arch',  title: 'Вальс цветов',            riddle: 'Самый душистый танец бала',                    pos: '48% 40%', who: 'Марии Махининой',   what: 'семейный фотограф',     link: 'https://vk.ru/marymakhininaph' },
  { d: 23, wd: 'ср', shape: 'rect',  title: 'Па-де-де',                riddle: 'Двое, и весь зал замирает',              pos: '50% 45%', who: 'Анны', what: 'косметолог', link: 'https://vk.ru/club244241509' },  // 16.12: окно Анны-косметолога
  { d: 24, wd: 'чт', shape: 'arch',  title: 'Фея Драже',               riddle: 'Последняя гостья звенит, как колокольчик',     pos: '45% 40%', who: 'Ирины Лелис',       what: 'бьюти-мастер',          link: 'https://vk.ru/club207079017' },
];
