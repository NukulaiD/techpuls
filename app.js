'use strict';

/* =========================================================
   Состояние интерфейса, навигация и действия
   ========================================================= */

const ui = {
  route: 'overview',
  floor: 2,
  room: '204',
  deviceFilter: 'all',
  requestFilter: 'all',
  maintenanceMonth: CURRENT_YM,
  deviceTab: 'history',
  activeDevice: null,
  activeRequest: null
};

const mainEl = document.getElementById('main');
const viewRoot = document.getElementById('viewRoot');
const drawerRoot = document.getElementById('drawerRoot');
const modalRoot = document.getElementById('modalRoot');
const toastRoot = document.getElementById('toastRoot');
const sidebar = document.getElementById('sidebar');
const scrim = document.querySelector('.mobile-scrim');

const ROUTE_TITLES = {
  overview: 'Обзор',
  rooms: 'Кабинеты и техника',
  requests: 'Заявки',
  maintenance: 'Плановое ТО'
};

/* ---------- render ---------- */

function updateChrome() {
  document.querySelectorAll('.nav-item').forEach((item) => {
    item.classList.toggle('is-active', item.dataset.nav === ui.route);
  });
  const crumb = document.getElementById('crumbTitle');
  if (crumb) crumb.textContent = ROUTE_TITLES[ui.route] || 'Обзор';

  const badge = document.getElementById('openRequestsBadge');
  if (badge) {
    const count = openRequests().length;
    badge.textContent = count;
    badge.style.display = count ? '' : 'none';
  }

  const sidebarDue = document.getElementById('sidebarDueCount');
  if (sidebarDue) sidebarDue.textContent = maintenanceStats().current;

  document.title = `${ROUTE_TITLES[ui.route] || 'Обзор'} · ТехПульс`;
}

function renderView() {
  if (ui.route === 'rooms') viewRoot.innerHTML = renderRooms();
  else if (ui.route === 'requests') viewRoot.innerHTML = renderRequests();
  else if (ui.route === 'maintenance') viewRoot.innerHTML = renderMaintenance();
  else viewRoot.innerHTML = renderOverview();
}

function renderApp(options = {}) {
  const previousScroll = mainEl.scrollTop;
  updateChrome();
  renderView();
  if (options.resetScroll) {
    mainEl.scrollTop = 0;
  } else if (options.preserveScroll) {
    requestAnimationFrame(() => { mainEl.scrollTop = previousScroll; });
  }
}

function scrollToTop() {
  mainEl.scrollTo({ top: 0, behavior: 'smooth' });
}

function scrollToRoomWorkspace() {
  requestAnimationFrame(() => {
    const target = document.querySelector('.room-workspace');
    if (!target) return;
    const top = target.getBoundingClientRect().top - mainEl.getBoundingClientRect().top + mainEl.scrollTop - 82;
    mainEl.scrollTo({ top: Math.max(top, 0), behavior: 'smooth' });
  });
}

function setRoute(route) {
  if (!ROUTE_TITLES[route]) return;
  ui.route = route;
  if (route === 'maintenance' && ui.maintenanceMonth === 'overdue') {
    ui.maintenanceMonth = CURRENT_YM;
  }
  renderApp({ resetScroll: true });
  closeSidebar();
}

function setFloor(floor, scrollToTopAfter = true) {
  ui.floor = floor;
  const rooms = ROOMS.filter((room) => room.floor === floor);
  if (!rooms.some((room) => room.number === ui.room)) {
    ui.room = rooms[0].number;
  }
  ui.deviceFilter = 'all';
  if (ui.route !== 'rooms') ui.route = 'rooms';
  renderApp({ resetScroll: scrollToTopAfter });
  closeSidebar();
}

function setRoom(number) {
  if (!roomByNumber(number)) return;
  ui.room = number;
  ui.deviceFilter = 'all';
  renderApp({ preserveScroll: true });
  scrollToRoomWorkspace();
}

/* ---------- sidebar ---------- */

function toggleSidebar(force) {
  const shouldOpen = typeof force === 'boolean' ? force : !sidebar.classList.contains('is-open');
  sidebar.classList.toggle('is-open', shouldOpen);
  scrim.classList.toggle('is-visible', shouldOpen);
}

function closeSidebar() {
  toggleSidebar(false);
}

/* ---------- forms ---------- */

function shortRequestTitle(text) {
  const first = String(text || '').split(/[.!?\n]/)[0].trim().replace(/\s+/g, ' ');
  if (!first) return 'Новая заявка';
  if (first.length <= 74) return first.charAt(0).toUpperCase() + first.slice(1);
  return `${first.slice(0, 71).trim()}…`;
}

function handleNewRequest(form) {
  const data = new FormData(form);
  const device = deviceByCode(String(data.get('device')));
  if (!device) return;
  const id = nextRequestId();
  const createdAt = nowIso();
  const request = {
    id,
    deviceCode: device.code,
    title: shortRequestTitle(data.get('what')),
    status: 'new',
    createdAt,
    teacher: String(data.get('teacher') || '').trim(),
    priority: 'Средний',
    answers: {
      what: String(data.get('what') || '').trim(),
      when: String(data.get('when') || '').trim(),
      repeats: String(data.get('repeats') || '').trim(),
      tried: String(data.get('tried') || '').trim()
    },
    diagnostics: null,
    recheck: null,
    confirmation: null
  };
  state.requests.unshift(request);
  device.status = 'attention';
  saveData();
  closeModal();
  renderApp({ preserveScroll: true });
  openRequestDrawer(id);
  showToast(`Заявка № ${id.replace('REQ-', '')} записана. Ответы педагога сохранены.`);
}

function handleDiagnostics(form) {
  const data = new FormData(form);
  const request = state.requests.find((item) => item.id === String(data.get('request')));
  if (!request) return;
  request.diagnostics = {
    checked: String(data.get('checked') || '').trim(),
    actions: String(data.get('actions') || '').trim(),
    parts: String(data.get('parts') || 'Не требовались').trim(),
    master: String(data.get('master') || '').trim(),
    completedAt: nowIso()
  };
  request.status = 'repair';
  const device = deviceByCode(request.deviceCode);
  if (device) device.status = 'repair';
  saveData();
  closeModal();
  renderApp({ preserveScroll: true });
  renderRequestDrawer();
  showToast('Диагностика записана. Теперь зафиксируйте результат повторной проверки.');
}

function handleRecheck(form) {
  const data = new FormData(form);
  const request = state.requests.find((item) => item.id === String(data.get('request')));
  if (!request) return;
  request.recheck = {
    result: String(data.get('result') || '').trim(),
    by: String(data.get('master') || '').trim(),
    at: nowIso()
  };
  request.status = 'pending';
  const device = deviceByCode(request.deviceCode);
  if (device) device.status = 'attention';
  saveData();
  closeModal();
  renderApp({ preserveScroll: true });
  renderRequestDrawer();
  showToast('Результат проверки зафиксирован. Заявка ждёт подтверждения педагога.');
}

function splitWorks(value) {
  return String(value || '')
    .split(/[\n;,]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function handleService(form) {
  const data = new FormData(form);
  const device = deviceByCode(String(data.get('device')));
  if (!device) return;
  const works = splitWorks(data.get('works'));
  if (!works.length) return;
  const date = String(data.get('date') || todayIsoDate());
  const next = String(data.get('next') || addMonthsYm(CURRENT_YM, 6));
  const record = {
    date,
    type: String(data.get('type') || 'Плановое ТО'),
    master: String(data.get('master') || '').trim(),
    works,
    note: String(data.get('note') || '').trim(),
    next
  };
  device.history.push(record);
  device.history.sort((a, b) => b.date.localeCompare(a.date));
  if (date >= (device.history[0]?.date || '')) {
    device.nextMaintenance = next;
  }
  if (device.status === 'maintenance') device.status = 'online';
  saveData();
  closeModal();
  renderApp({ preserveScroll: true });
  if (ui.activeDevice) renderDeviceDrawer();
  showToast(`Обслуживание ${device.code} добавлено в историю. Следующее ТО — ${monthLabelCap(device.nextMaintenance)}.`);
}

function handleConfirmation(form) {
  const data = new FormData(form);
  const request = state.requests.find((item) => item.id === String(data.get('request')));
  if (!request) return;
  const at = nowIso();
  request.confirmation = {
    by: String(data.get('teacher') || request.teacher).trim(),
    at,
    comment: String(data.get('comment') || '').trim()
  };
  request.status = 'closed';
  request.closedAt = at;
  const device = deviceByCode(request.deviceCode);
  if (device && !openRequestsForDevice(device.code).length) {
    device.status = 'online';
  }
  saveData();
  closeModal();
  renderApp({ preserveScroll: true });
  renderRequestDrawer();
  showToast('Подтверждение педагога записано. Заявка закрыта.');
}

/* ---------- actions ---------- */

function handleAction(actionEl) {
  const action = actionEl.dataset.action;
  if (action === 'close-drawer') {
    closeDrawer();
  } else if (action === 'close-modal') {
    closeModal();
  } else if (action === 'toggle-sidebar') {
    toggleSidebar();
  } else if (action === 'close-sidebar') {
    closeSidebar();
  } else if (action === 'new-request') {
    openNewRequestModal(actionEl.dataset.device || '');
  } else if (action === 'add-service') {
    openServiceModal(actionEl.dataset.device || ui.activeDevice);
  } else if (action === 'add-diagnostics') {
    openDiagnosticsModal(actionEl.dataset.request || ui.activeRequest);
  } else if (action === 'add-recheck') {
    openRecheckModal(actionEl.dataset.request || ui.activeRequest);
  } else if (action === 'confirm-teacher') {
    openConfirmModal(actionEl.dataset.request || ui.activeRequest);
  } else if (action === 'reset-demo') {
    resetDemo();
  }
}

function resetDemo() {
  const confirmed = window.confirm('Сбросить все изменения и вернуть демонстрационные данные?');
  if (!confirmed) return;
  resetData();
  ui.route = 'overview';
  ui.floor = 2;
  ui.room = '204';
  ui.deviceFilter = 'all';
  ui.requestFilter = 'all';
  ui.maintenanceMonth = CURRENT_YM;
  ui.deviceTab = 'history';
  closeDrawer();
  closeModal();
  renderApp({ resetScroll: true });
  showToast('Демонстрационные данные восстановлены.');
}

/* ---------- events ---------- */

document.addEventListener('click', (event) => {
  if (event.target.matches('[data-modal-overlay]')) {
    closeModal();
    return;
  }
  if (event.target.matches('[data-drawer-overlay]')) {
    closeDrawer();
    return;
  }

  const actionEl = event.target.closest('[data-action]');
  if (actionEl) {
    handleAction(actionEl);
    return;
  }

  const routeEl = event.target.closest('[data-route]');
  if (routeEl) {
    setRoute(routeEl.dataset.route);
    return;
  }

  const floorEl = event.target.closest('[data-floor]');
  if (floorEl) {
    setFloor(Number(floorEl.dataset.floor));
    return;
  }

  const roomEl = event.target.closest('[data-room]');
  if (roomEl) {
    setRoom(roomEl.dataset.room);
    return;
  }

  const deviceFilterEl = event.target.closest('[data-device-filter]');
  if (deviceFilterEl) {
    ui.deviceFilter = deviceFilterEl.dataset.deviceFilter;
    renderApp({ preserveScroll: true });
    return;
  }

  const requestFilterEl = event.target.closest('[data-request-filter]');
  if (requestFilterEl) {
    ui.requestFilter = requestFilterEl.dataset.requestFilter;
    renderApp({ preserveScroll: true });
    return;
  }

  const maintenanceMonthEl = event.target.closest('[data-maintenance-month]');
  if (maintenanceMonthEl) {
    ui.maintenanceMonth = maintenanceMonthEl.dataset.maintenanceMonth;
    renderApp({ preserveScroll: true });
    return;
  }

  const tabEl = event.target.closest('[data-device-tab]');
  if (tabEl) {
    ui.deviceTab = tabEl.dataset.deviceTab;
    renderDeviceDrawer();
    return;
  }

  const deviceEl = event.target.closest('[data-device]');
  if (deviceEl) {
    if (modalRoot.innerHTML.trim()) closeModal();
    closeSidebar();
    openDeviceDrawer(deviceEl.dataset.device);
    return;
  }

  const requestEl = event.target.closest('[data-request]');
  if (requestEl) {
    if (modalRoot.innerHTML.trim()) closeModal();
    closeSidebar();
    openRequestDrawer(requestEl.dataset.request);
  }
});

document.addEventListener('change', (event) => {
  if (event.target.id === 'newRequestRoom') {
    updateNewRequestRoom(event.target.value);
  }
});

document.addEventListener('input', (event) => {
  if (event.target.id === 'globalSearchInput') {
    updateSearchResults(event.target.value);
  }
});

document.addEventListener('submit', (event) => {
  if (event.target.id === 'newRequestForm') {
    event.preventDefault();
    handleNewRequest(event.target);
  } else if (event.target.id === 'serviceForm') {
    event.preventDefault();
    handleService(event.target);
  } else if (event.target.id === 'diagnosticsForm') {
    event.preventDefault();
    handleDiagnostics(event.target);
  } else if (event.target.id === 'recheckForm') {
    event.preventDefault();
    handleRecheck(event.target);
  } else if (event.target.id === 'confirmForm') {
    event.preventDefault();
    handleConfirmation(event.target);
  }
});

document.getElementById('globalSearch').addEventListener('click', () => {
  openSearchModal();
});

document.addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    openSearchModal();
    return;
  }
  if (event.key === 'Escape') {
    if (modalRoot.innerHTML.trim()) {
      closeModal();
    } else if (drawerRoot.innerHTML.trim()) {
      closeDrawer();
    } else if (sidebar.classList.contains('is-open')) {
      closeSidebar();
    }
  }
});

/* ---------- init ---------- */

renderApp({ resetScroll: true });
