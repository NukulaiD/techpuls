'use strict';

/* =========================================================
   ТехПульс — данные, справочники и вспомогательные функции
   ========================================================= */

const STORAGE_KEY = 'tehpulse-demo-v1';
const DATA_VERSION = 1;
const TODAY = new Date();
const CURRENT_YM = `${TODAY.getFullYear()}-${String(TODAY.getMonth() + 1).padStart(2, '0')}`;
const RU_MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
const RU_MONTHS_SHORT = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];

const ROOMS = [
  {
    number: '103', floor: 1, name: 'Робототехника', type: 'laptop', count: 12,
    model: 'ASUS ExpertBook B1502C', teacher: 'Ильин Максим Сергеевич',
    os: 'Windows 11 Pro', cpu: 'Intel Core i5-1235U', ram: '16 ГБ', storage: '512 ГБ SSD',
    purchase: 'Август 2024', warranty: 'до августа 2027'
  },
  {
    number: '104', floor: 1, name: 'Разработка VR/AR-приложений', type: 'pc', count: 12,
    model: 'Rikor Pro R-430', teacher: 'Черкасова Ольга Дмитриевна',
    os: 'Windows 11 Pro', cpu: 'AMD Ryzen 5 5600G', ram: '16 ГБ', storage: '1 ТБ SSD',
    purchase: 'Июль 2024', warranty: 'до июля 2027'
  },
  {
    number: '201', floor: 2, name: '3D-прототипирование', type: 'pc', count: 12,
    model: 'DEPO Neos 550', teacher: 'Фёдоров Артём Ильич',
    os: 'Windows 11 Pro', cpu: 'Intel Core i5-12400', ram: '16 ГБ', storage: '1 ТБ SSD',
    purchase: 'Сентябрь 2024', warranty: 'до сентября 2027'
  },
  {
    number: '204', floor: 2, name: 'Веб-разработка', type: 'laptop', count: 12,
    model: 'Huawei MateBook D16', teacher: 'Смирнова Анна Викторовна',
    os: 'Windows 11 Pro', cpu: 'Intel Core i5-12450H', ram: '16 ГБ', storage: '512 ГБ SSD',
    purchase: 'Август 2024', warranty: 'до августа 2027'
  },
  {
    number: '206', floor: 2, name: 'Компьютерная графика, разработка мобильных приложений', type: 'pc', count: 12,
    model: 'Aquarius Pro P30 K44', teacher: 'Лебедев Павел Сергеевич',
    os: 'Windows 11 Pro', cpu: 'Intel Core i5-12400', ram: '32 ГБ', storage: '1 ТБ SSD',
    purchase: 'Сентябрь 2024', warranty: 'до сентября 2027'
  },
  {
    number: '208', floor: 2, name: 'Учебный кабинет', type: 'laptop', count: 12,
    model: 'Lenovo ThinkPad E16 Gen 1', teacher: 'Никитина Елена Юрьевна',
    os: 'Windows 11 Pro', cpu: 'AMD Ryzen 5 7530U', ram: '16 ГБ', storage: '512 ГБ SSD',
    purchase: 'Октябрь 2024', warranty: 'до октября 2027'
  },
  {
    number: '303', floor: 3, name: 'Python', type: 'laptop', count: 12,
    model: 'Acer TravelMate P2', teacher: 'Морозов Илья Андреевич',
    os: 'Windows 11 Pro', cpu: 'Intel Core i5-1235U', ram: '16 ГБ', storage: '512 ГБ SSD',
    purchase: 'Август 2024', warranty: 'до августа 2027'
  },
  {
    number: '304', floor: 3, name: 'Основы алгоритмики и логики', type: 'laptop', count: 12,
    model: 'ASUS ExpertBook B1502C', teacher: 'Соколова Мария Алексеевна',
    os: 'Windows 11 Pro', cpu: 'Intel Core i5-1235U', ram: '16 ГБ', storage: '512 ГБ SSD',
    purchase: 'Август 2024', warranty: 'до августа 2027'
  },
  {
    number: '305', floor: 3, name: 'Системное администрирование', type: 'laptop', count: 12,
    model: 'Huawei MateBook D15', teacher: 'Волков Денис Олегович',
    os: 'Windows 11 Pro', cpu: 'Intel Core i5-1135G7', ram: '16 ГБ', storage: '512 ГБ SSD',
    purchase: 'Июль 2024', warranty: 'до июля 2027'
  },
  {
    number: '306', floor: 3, name: 'Компьютерная графика', type: 'pc', count: 12,
    model: 'DEPO Neos 550', teacher: 'Карпова Виктория Игоревна',
    os: 'Windows 11 Pro', cpu: 'Intel Core i7-12700', ram: '32 ГБ', storage: '1 ТБ SSD',
    purchase: 'Сентябрь 2024', warranty: 'до сентября 2027'
  }
];

const MASTERS = ['Ковалёв Д. С.', 'Мельникова И. А.', 'Гаврилов С. Н.', 'Орлова Е. В.'];
const MONTH_KEYS = [-1, 0, 1, 2, 3, 4].map((delta) => addMonthsYm(CURRENT_YM, delta));

const DEVICE_STATUS = {
  online: { label: 'В работе', tone: 'green' },
  attention: { label: 'Требует внимания', tone: 'amber' },
  repair: { label: 'В ремонте', tone: 'red' },
  maintenance: { label: 'На профилактике', tone: 'blue' }
};

const REQUEST_STATUS = {
  new: { label: 'Новая', tone: 'blue', short: 'Ожидает' },
  diagnostics: { label: 'В диагностике', tone: 'amber', short: 'Диагностика' },
  repair: { label: 'В ремонте', tone: 'red', short: 'Ремонт' },
  pending: { label: 'Ждёт подтверждения', tone: 'violet', short: 'Проверка' },
  closed: { label: 'Закрыта', tone: 'green', short: 'Завершена' }
};

const REQUEST_FILTERS = [
  { id: 'all', label: 'Все', test: () => true },
  { id: 'open', label: 'Открытые', test: (r) => r.status !== 'closed' },
  { id: 'new', label: 'Новые', test: (r) => r.status === 'new' },
  { id: 'work', label: 'В работе', test: (r) => ['diagnostics', 'repair'].includes(r.status) },
  { id: 'pending', label: 'Ждут подтверждения', test: (r) => r.status === 'pending' },
  { id: 'closed', label: 'Закрытые', test: (r) => r.status === 'closed' }
];

/* ---------- helpers ---------- */

function pad2(n) {
  return String(n).padStart(2, '0');
}

function addMonthsYm(ym, delta) {
  const [year, month] = ym.split('-').map(Number);
  const d = new Date(year, month - 1 + delta, 1);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
}

function monthLabel(ym) {
  const [year, month] = ym.split('-').map(Number);
  return `${RU_MONTHS[month - 1]} ${year}`;
}

function monthLabelCap(ym) {
  const value = monthLabel(ym);
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function monthShort(ym) {
  const [year, month] = ym.split('-').map(Number);
  return `${RU_MONTHS_SHORT[month - 1]} ${year}`;
}

function parseDateValue(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  const [datePart, timePart = '00:00'] = String(value).split('T');
  const [year, month, day] = datePart.split('-').map(Number);
  const [hours, minutes] = timePart.split(':').map(Number);
  return new Date(year, month - 1, day, hours || 0, minutes || 0);
}

function formatShortDate(value) {
  const d = parseDateValue(value);
  if (!d) return '—';
  return `${d.getDate()} ${RU_MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}

function formatDate(value) {
  const d = parseDateValue(value);
  if (!d) return '—';
  return `${d.getDate()} ${RU_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

function formatNumericDate(value) {
  const d = parseDateValue(value);
  if (!d) return '—';
  return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}.${d.getFullYear()}`;
}

function formatDateTime(value) {
  const d = parseDateValue(value);
  if (!d) return '—';
  return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}.${d.getFullYear()}, ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function formatToday() {
  const formatted = new Intl.DateTimeFormat('ru-RU', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  }).format(TODAY).replace(' г.', '');
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

function nowIso() {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function todayIsoDate() {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
  }[char]));
}

function icon(name, className = '') {
  return `<svg class="icon ${className}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
}

function plural(number, forms) {
  const abs = Math.abs(number) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return forms[2];
  if (last > 1 && last < 5) return forms[1];
  if (last === 1) return forms[0];
  return forms[2];
}

function seededRandom(seed) {
  let t = seed >>> 0;
  return function random() {
    t += 0x6D2B79F5;
    let r = t;
    r = Math.imul(r ^ (r >>> 15), r | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleSeeded(items, random) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeMonthPool() {
  return [
    ...Array(4).fill(MONTH_KEYS[0]),
    ...Array(18).fill(MONTH_KEYS[1]),
    ...Array(26).fill(MONTH_KEYS[2]),
    ...Array(25).fill(MONTH_KEYS[3]),
    ...Array(26).fill(MONTH_KEYS[4]),
    ...Array(21).fill(MONTH_KEYS[5])
  ];
}

function worksFor(type, index) {
  const laptop = [
    ['Очистка системы охлаждения', 'Проверка аккумулятора', 'Обновление Windows и драйверов'],
    ['Диагностика накопителя', 'Проверка клавиатуры и тачпада', 'Калибровка аккумулятора'],
    ['Очистка от пыли', 'Замена термопасты', 'Проверка петель и корпуса'],
    ['Обновление BIOS', 'Проверка портов USB-C', 'Диагностика Wi-Fi-модуля']
  ];
  const pc = [
    ['Очистка системного блока от пыли', 'Проверка блока питания', 'Обновление Windows и драйверов'],
    ['Диагностика накопителя', 'Проверка оперативной памяти', 'Обновление BIOS'],
    ['Очистка системы охлаждения', 'Замена термопасты', 'Проверка вентиляторов'],
    ['Проверка видеокарты', 'Диагностика портов', 'Обновление драйверов GPU']
  ];
  const source = type === 'laptop' ? laptop : pc;
  return source[index % source.length].slice();
}

function olderWorksFor(type, index) {
  const laptop = [
    ['Чистка от пыли', 'Проверка системы охлаждения'],
    ['Замена аккумулятора', 'Калибровка батареи'],
    ['Переустановка драйверов', 'Проверка Wi-Fi'],
    ['Диагностика накопителя', 'Проверка SMART']
  ];
  const pc = [
    ['Чистка от пыли', 'Проверка вентиляторов'],
    ['Замена термопасты', 'Проверка температур'],
    ['Диагностика блока питания', 'Проверка напряжений'],
    ['Переустановка драйверов', 'Проверка видеовыхода']
  ];
  return (type === 'laptop' ? laptop : pc)[index % 4].slice();
}

function buildHistory(room, index, nextMonth, random) {
  const lastMonth = addMonthsYm(nextMonth, -6);
  const lastDay = 3 + Math.floor(random() * 20);
  const master = MASTERS[index % MASTERS.length];

  const current = {
    date: `${lastMonth}-${pad2(lastDay)}`,
    type: 'Плановое ТО',
    master,
    works: worksFor(room.type, index),
    note: 'Плановое обслуживание по графику. Замечаний нет.',
    next: nextMonth
  };

  const prevMonth = addMonthsYm(lastMonth, -6);
  const prevDay = 4 + Math.floor(random() * 19);
  const previous = {
    date: `${prevMonth}-${pad2(prevDay)}`,
    type: index % 5 === 0 ? 'Ремонт' : 'Плановое ТО',
    master: MASTERS[(index + 1) % MASTERS.length],
    works: olderWorksFor(room.type, index),
    note: index % 5 === 0 ? 'Устранено замечание педагога, работа проверена.' : 'Регламентные работы выполнены в полном объёме.'
  };

  const beforeMonth = addMonthsYm(prevMonth, -6);
  const beforeDay = 5 + Math.floor(random() * 17);
  const older = {
    date: `${beforeMonth}-${pad2(beforeDay)}`,
    type: 'Плановое ТО',
    master: MASTERS[(index + 2) % MASTERS.length],
    works: olderWorksFor(room.type, index + 2),
    note: 'Ежегодное плановое обслуживание.'
  };

  return [current, previous, older];
}

function makeDevice(room, index, nextMonth, random) {
  const code = `${room.number}-${pad2(index + 1)}`;
  const history = buildHistory(room, index, nextMonth, random);
  return {
    code,
    room: room.number,
    roomName: room.name,
    floor: room.floor,
    type: room.type,
    model: room.model,
    name: `${room.type === 'laptop' ? 'Ноутбук' : 'ПК'} ${room.model}`,
    inventory: `INV-${room.number}-${pad2(index + 1)}`,
    serial: `SN${room.number}${pad2(index + 1)}${1000 + Math.floor(random() * 8999)}`,
    os: room.os,
    cpu: room.cpu,
    ram: room.ram,
    storage: room.storage,
    purchased: room.purchase,
    warranty: room.warranty,
    teacher: room.teacher,
    status: 'online',
    nextMaintenance: nextMonth,
    history
  };
}

function baseAnswers(what, when, repeats, tried) {
  return { what, when, repeats, tried };
}

function buildRequests() {
  return [
    {
      id: 'REQ-2026-090',
      deviceCode: '103-11',
      title: 'Ноутбук не держит заряд',
      status: 'new',
      createdAt: `${CURRENT_YM}-14T08:35`,
      teacher: 'Ильин Максим Сергеевич',
      priority: 'Средний',
      answers: baseAnswers(
        'Ноутбук разряжается за 20–25 минут, хотя индикатор показывает 100%.',
        '14 декабря, к началу первого занятия.',
        'Да, проблема повторяется на каждом занятии.',
        'Перезагружали ноутбук, проверяли блок питания на другом устройстве. Результата нет.'
      ),
      diagnostics: null,
      recheck: null,
      confirmation: null
    },
    {
      id: 'REQ-2026-089',
      deviceCode: '306-08',
      title: 'Не включается монитор',
      status: 'diagnostics',
      createdAt: `${CURRENT_YM}-14T09:10`,
      teacher: 'Карпова Виктория Игоревна',
      priority: 'Высокий',
      answers: baseAnswers(
        'Монитор не выходит из спящего режима, системный блок при этом работает.',
        '14 декабря, при подготовке кабинета к занятию.',
        'Да, при каждом включении компьютера.',
        'Проверяли кабель питания и кнопку включения, подключали другой монитор — изображения нет.'
      ),
      diagnostics: null,
      recheck: null,
      confirmation: null
    },
    {
      id: 'REQ-2026-088',
      deviceCode: '206-03',
      title: 'Артефакты на экране',
      status: 'repair',
      createdAt: `${addMonthsYm(CURRENT_YM, 0)}-13T15:20`,
      teacher: 'Лебедев Павел Сергеевич',
      priority: 'Высокий',
      answers: baseAnswers(
        'На экране появляются розовые полосы и артефакты, изображение периодически пропадает.',
        '13 декабря, во время занятия по компьютерной графике.',
        'Да, дефект усиливается при нагрузке.',
        'Перезагружали компьютер, меняли кабель DisplayPort, проверяли монитор на другом ПК.'
      ),
      diagnostics: {
        checked: 'Проверили видеовыход, кабель DisplayPort, температуру видеокарты и журнал драйвера.',
        actions: 'Подключили другой монитор — дефект сохранился. Видеокарта передана на стендовую диагностику.',
        parts: 'Не требовались',
        master: 'Ковалёв Д. С.',
        completedAt: `${CURRENT_YM}-14T11:20`
      },
      recheck: null,
      confirmation: null
    },
    {
      id: 'REQ-2026-087',
      deviceCode: '304-07',
      title: 'Ноутбук сильно тормозит на занятиях',
      status: 'pending',
      createdAt: `${CURRENT_YM}-12T11:05`,
      teacher: 'Соколова Мария Алексеевна',
      priority: 'Средний',
      answers: baseAnswers(
        'Ноутбук включается 4–5 минут, программы зависают при запуске. Работать на занятии неудобно.',
        '12 декабря, на уроке по алгоритмике.',
        'Да, проблема повторяется каждый день, к вечеру становится хуже.',
        'Перезагружали ноутбук, закрывали лишние программы, проверяли свободное место на диске.'
      ),
      diagnostics: {
        checked: 'Проверили накопитель, оперативную память, автозагрузку, журнал событий Windows и температуру.',
        actions: 'Заменили SSD на 512 ГБ, перенесли систему, обновили драйверы и отключили лишние программы из автозагрузки.',
        parts: 'SSD 512 ГБ — 1 шт.',
        master: 'Ковалёв Д. С.',
        completedAt: `${CURRENT_YM}-12T16:40`
      },
      recheck: {
        result: 'Включение занимает 18 секунд, программы открываются штатно. Проверка длилась 40 минут, зависаний нет.',
        by: 'Ковалёв Д. С.',
        at: `${CURRENT_YM}-13T09:30`
      },
      confirmation: null
    },
    {
      id: 'REQ-2026-086',
      deviceCode: '305-12',
      title: 'Не запускается виртуальная машина',
      status: 'new',
      createdAt: `${CURRENT_YM}-14T10:00`,
      teacher: 'Волков Денис Олегович',
      priority: 'Средний',
      answers: baseAnswers(
        'VirtualBox не запускает виртуальную машину, появляется ошибка E_FAIL.',
        '14 декабря, в 09:40. До этого всё работало.',
        'Да, ошибка появляется при каждом запуске.',
        'Перезапускали программу и ноутбук, проверяли свободное место на диске. Настройки не меняли.'
      ),
      diagnostics: null,
      recheck: null,
      confirmation: null
    },
    {
      id: 'REQ-2026-084',
      deviceCode: '204-04',
      title: 'Не работают клавиши на клавиатуре',
      status: 'closed',
      createdAt: `${CURRENT_YM}-12T09:40`,
      closedAt: `${CURRENT_YM}-13T14:25`,
      teacher: 'Смирнова Анна Викторовна',
      priority: 'Средний',
      answers: baseAnswers(
        'Не работает часть клавиш в левой части клавиатуры: Q, W, A, S, Z.',
        '12 декабря, на первом занятии. До этого клавиатура работала штатно.',
        'Да, проблема повторяется после каждой перезагрузки.',
        'Перезагрузили ноутбук и подключили внешнюю клавиатуру — она работает. Настройки не меняли.'
      ),
      diagnostics: {
        checked: 'Проверили шлейф и разъём клавиатуры, драйвер HID-клавиатуры, журнал устройств Windows. Аппаратных ошибок контроллера не выявлено.',
        actions: 'Заменили клавиатуру на совместимую, проверили все клавиши, обновили драйвер HID.',
        parts: 'Клавиатура Huawei MateBook D16 — 1 шт.',
        master: 'Ковалёв Д. С.',
        completedAt: `${CURRENT_YM}-12T16:10`
      },
      recheck: {
        result: 'Все клавиши работают. Проверка длилась 30 минут, повторных сбоев и ошибок в журнале нет.',
        by: 'Ковалёв Д. С.',
        at: `${CURRENT_YM}-13T10:00`
      },
      confirmation: {
        by: 'Смирнова А. В.',
        at: `${CURRENT_YM}-13T14:25`,
        comment: 'Проверила ноутбук на занятии: клавиатура работает, замечаний нет.'
      }
    }
  ];
}

function buildData() {
  const random = seededRandom(24062026);
  const months = shuffleSeeded(makeMonthPool(), seededRandom(1987));
  const devices = [];

  ROOMS.forEach((room) => {
    for (let i = 0; i < room.count; i += 1) {
      devices.push(makeDevice(room, i, months[devices.length], random));
    }
  });

  const specialStatuses = {
    '103-11': 'attention',
    '206-03': 'repair',
    '304-07': 'attention',
    '305-12': 'attention',
    '306-08': 'repair',
    '208-02': 'maintenance',
    '303-06': 'maintenance'
  };

  devices.forEach((device) => {
    if (specialStatuses[device.code]) device.status = specialStatuses[device.code];
  });

  const fixed = devices.find((device) => device.code === '204-04');
  if (fixed) {
    fixed.status = 'online';
    fixed.nextMaintenance = addMonthsYm(CURRENT_YM, 6);
    fixed.history.unshift({
      date: `${CURRENT_YM}-13`,
      type: 'Ремонт',
      master: 'Ковалёв Д. С.',
      works: ['Замена клавиатуры', 'Проверка всех клавиш', 'Обновление драйвера HID'],
      note: 'Работы выполнены по заявке №084. Результат подтверждён педагогом.',
      next: fixed.nextMaintenance
    });
  }

  const ssdFixed = devices.find((device) => device.code === '304-07');
  if (ssdFixed) {
    ssdFixed.history.unshift({
      date: `${CURRENT_YM}-13`,
      type: 'Ремонт',
      master: 'Ковалёв Д. С.',
      works: ['Замена SSD 512 ГБ', 'Перенос системы', 'Проверка стабильности'],
      note: 'Работы выполнены по заявке №087. Ожидается подтверждение педагога.'
    });
  }

  return {
    version: DATA_VERSION,
    devices,
    requests: buildRequests()
  };
}

/* ---------- persistence ---------- */

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildData();
    const parsed = JSON.parse(raw);
    if (parsed && parsed.version === DATA_VERSION && Array.isArray(parsed.devices) && parsed.devices.length === 120) {
      return parsed;
    }
  } catch (error) {
    console.warn('Не удалось загрузить демо-данные:', error);
  }
  return buildData();
}

let state = loadData();

function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.warn('Не удалось сохранить демо-данные:', error);
  }
}

function resetData() {
  state = buildData();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.warn('Не удалось сохранить демо-данные:', error);
  }
}

/* ---------- queries ---------- */

function deviceByCode(code) {
  return state.devices.find((device) => device.code === code);
}

function roomByNumber(number) {
  return ROOMS.find((room) => room.number === number);
}

function requestsForDevice(code) {
  return state.requests.filter((request) => request.deviceCode === code);
}

function openRequests() {
  return state.requests.filter((request) => request.status !== 'closed');
}

function openRequestsForDevice(code) {
  return state.requests.filter((request) => request.deviceCode === code && request.status !== 'closed');
}

function lastService(device) {
  return device.history[0] || null;
}

function isOverdueDate(value) {
  return Boolean(value) && value < CURRENT_YM;
}

function deviceCounts() {
  return state.devices.reduce((acc, device) => {
    acc[device.status] = (acc[device.status] || 0) + 1;
    acc.total += 1;
    if (device.type === 'laptop') acc.laptops += 1;
    if (device.type === 'pc') acc.pcs += 1;
    return acc;
  }, { total: 0, laptops: 0, pcs: 0, online: 0, attention: 0, repair: 0, maintenance: 0 });
}

function devicesForMonth(ym) {
  return state.devices
    .filter((device) => device.nextMaintenance === ym)
    .sort((a, b) => a.code.localeCompare(b.code, 'ru'));
}

function maintenanceStats() {
  const overdue = state.devices.filter((device) => isOverdueDate(device.nextMaintenance)).length;
  return {
    overdue,
    current: devicesForMonth(CURRENT_YM).length,
    total: state.devices.length
  };
}

function nextRequestId() {
  const max = state.requests.reduce((acc, request) => {
    const value = Number(request.id.split('-').pop());
    return Number.isFinite(value) ? Math.max(acc, value) : acc;
  }, 0);
  return `REQ-${TODAY.getFullYear()}-${String(max + 1).padStart(3, '0')}`;
}
