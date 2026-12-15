'use strict';

/* =========================================================
   Заявки и плановое обслуживание
   ========================================================= */

function requestSteps(request) {
  const diagnosticsDone = Boolean(request.diagnostics);
  const recheckDone = Boolean(request.recheck);
  const confirmationDone = Boolean(request.confirmation);
  return [
    { label: 'Заявка', done: true, current: false, at: request.createdAt },
    { label: 'Диагностика', done: diagnosticsDone, current: !diagnosticsDone, at: request.diagnostics?.completedAt },
    { label: 'Проверка', done: recheckDone, current: diagnosticsDone && !recheckDone, at: request.recheck?.at },
    { label: 'Подтверждение', done: confirmationDone, current: recheckDone && !confirmationDone, at: request.confirmation?.at }
  ];
}

function requestProgress(request) {
  const steps = requestSteps(request);
  return steps.map((step) => `<span class="stage-dot ${step.done ? 'is-done' : step.current ? 'is-current' : 'is-pending'}"></span>`).join('');
}

function requestProgressLabel(request) {
  if (request.status === 'closed') return 'Все этапы пройдены';
  const steps = requestSteps(request);
  if (request.confirmation) return 'Закрыта';
  if (request.recheck) return 'Ждёт подтверждения педагога';
  if (request.status === 'repair') return 'Идёт ремонт';
  if (request.diagnostics) return 'Работы выполнены';
  if (request.status === 'new') return 'Ожидает диагностики';
  return 'Идёт диагностика';
}

function filteredRequests() {
  const filter = REQUEST_FILTERS.find((item) => item.id === ui.requestFilter) || REQUEST_FILTERS[0];
  return state.requests
    .filter(filter.test)
    .sort((a, b) => {
      if (a.status === 'closed' && b.status !== 'closed') return 1;
      if (b.status === 'closed' && a.status !== 'closed') return -1;
      return b.createdAt.localeCompare(a.createdAt);
    });
}

function requestRow(request) {
  const device = deviceByCode(request.deviceCode);
  if (!device) return '';
  const created = formatShortDate(request.createdAt);
  return `
    <button class="request-row" data-request="${escapeHtml(request.id)}">
      <span class="request-row-main">
        <span class="request-topline">
          <span class="request-id">№ ${escapeHtml(request.id.replace('REQ-', ''))}</span>
          ${requestPill(request)}
          ${request.id === 'REQ-2026-084' ? '<span class="demo-tag">Полный цикл</span>' : ''}
        </span>
        <span class="request-title">${escapeHtml(request.title)}</span>
        <span class="request-meta">
          <span>${escapeHtml(device.code)} · ${escapeHtml(device.name)}</span>
          <span class="sep">•</span>
          <span>каб. ${escapeHtml(device.room)}</span>
          <span class="sep">•</span>
          <span class="request-teacher">${icon('user')}${escapeHtml(request.teacher)}</span>
        </span>
      </span>
      <span class="request-row-side">
        <span class="request-stage">${requestProgress(request)}</span>
        <span class="request-stage-label">${requestProgressLabel(request)}</span>
        <span class="request-row-date">Создана ${created}</span>
      </span>
    </button>`;
}

function renderRequests() {
  const all = state.requests;
  const open = all.filter((request) => request.status !== 'closed');
  const pending = all.filter((request) => request.status === 'pending');
  const inRepair = all.filter((request) => request.status === 'repair');
  const rows = filteredRequests();

  const filterHtml = REQUEST_FILTERS.map((filter) => {
    const count = all.filter(filter.test).length;
    return `<button class="filter-btn ${ui.requestFilter === filter.id ? 'is-active' : ''}" data-request-filter="${filter.id}">
      ${filter.label}<span class="filter-count">${count}</span>
    </button>`;
  }).join('');

  return `
    <section class="page-head">
      <div>
        <div class="eyebrow"><span class="live-dot"></span>Полный цикл обслуживания</div>
        <h1>Заявки</h1>
        <p>Педагог описывает проблему, специалист фиксирует диагностику и работы, а результат подтверждает автор заявки.</p>
      </div>
      <div class="page-head-actions">
        <button class="btn btn-primary" data-action="new-request">${icon('plus')}Новая заявка</button>
      </div>
    </section>

    <div class="request-summary-row">
      <span class="summary-chip"><span class="dot"></span>Открыто <strong>${open.length}</strong></span>
      <span class="summary-chip"><span class="dot amber"></span>В ремонте <strong>${inRepair.length}</strong></span>
      <span class="summary-chip"><span class="dot violet"></span>Ждут подтверждения <strong>${pending.length}</strong></span>
      <span class="summary-chip"><span class="dot"></span>Закрыто <strong>${all.length - open.length}</strong></span>
    </div>

    <div class="request-note-banner">
      ${icon('spark')}
      <span><strong>Ответы педагога, диагностика, проверка и подтверждение</strong> записываются в одну карточку заявки. Откройте
      <button class="text-link" data-request="REQ-2026-084" style="font-size:inherit;display:inline">№ 2026-084</button>
      — это заполненный пример полного цикла.</span>
    </div>

    <div class="filter-bar">${filterHtml}</div>

    <section class="panel request-list-panel">
      ${rows.length ? rows.map(requestRow).join('') : `
        <div class="empty-state">
          ${icon('inbox')}
          <strong>В этой категории пока нет заявок</strong>
          <span>Выберите другой фильтр или создайте новую заявку.</span>
        </div>`}
    </section>`;
}

/* ---------- maintenance ---------- */

function maintenanceTabValue() {
  return ui.maintenanceMonth;
}

function maintenanceDevices() {
  if (maintenanceTabValue() === 'overdue') {
    return state.devices
      .filter((device) => isOverdueDate(device.nextMaintenance))
      .sort((a, b) => a.nextMaintenance.localeCompare(b.nextMaintenance) || a.code.localeCompare(b.code, 'ru'));
  }
  return devicesForMonth(maintenanceTabValue());
}

function maintenanceRow(device) {
  const latest = lastService(device);
  return `
    <div class="maint-row">
      ${typeIcon(device)}
      <button class="maint-device" data-device="${escapeHtml(device.code)}">
        <strong>${escapeHtml(device.name)}</strong>
        <span>${escapeHtml(device.code)} · ${device.type === 'laptop' ? 'ноутбук' : 'ПК'}</span>
      </button>
      <span class="maint-room"><strong>Кабинет ${escapeHtml(device.room)}</strong>${escapeHtml(device.roomName)}</span>
      <span class="maint-last"><strong>Последнее ТО</strong>${latest ? formatShortDate(latest.date) : '—'}</span>
      <span class="maint-actions">
        <button class="btn btn-soft btn-sm" data-action="add-service" data-device="${escapeHtml(device.code)}">
          ${icon('wrench')}<span>Обслужить</span>
        </button>
      </span>
    </div>`;
}

function renderMaintenance() {
  const stats = maintenanceStats();
  const nextMonth = addMonthsYm(CURRENT_YM, 1);
  const selected = maintenanceTabValue();
  const devices = maintenanceDevices();
  const selectedLabel = selected === 'overdue' ? 'Просроченное ТО' : monthLabelCap(selected);
  const months = [
    { key: 'overdue', label: 'Просрочено', caption: `${stats.overdue} ${plural(stats.overdue, ['устройство', 'устройства', 'устройств'])}`, count: stats.overdue, overdue: true },
    ...MONTH_KEYS.slice(1).map((key) => ({
      key,
      label: monthLabelCap(key),
      caption: `${devicesForMonth(key).length} ${plural(devicesForMonth(key).length, ['устройство', 'устройства', 'устройств'])}`,
      count: devicesForMonth(key).length,
      overdue: false
    }))
  ];

  return `
    <section class="page-head">
      <div>
        <div class="eyebrow"><span class="live-dot"></span>Профилактика по графику</div>
        <h1>Плановое ТО</h1>
        <p>Месяц следующей профилактики виден в каждой карточке. После обслуживания запись автоматически попадает в историю устройства.</p>
      </div>
      <div class="page-head-actions">
        <button class="btn btn-secondary" data-route="rooms">${icon('building')}К кабинетам</button>
      </div>
    </section>

    <div class="maintenance-hero">
      <article class="maint-stat ${stats.overdue ? 'is-alert' : ''}">
        <div class="maint-stat-top">Просрочено <span>${icon('alert')}</span></div>
        <div class="maint-stat-value">${stats.overdue}<small>${plural(stats.overdue, ['устройство', 'устройства', 'устройств'])}</small></div>
        <div class="maint-stat-caption">Нужно обслужить как можно скорее</div>
      </article>
      <article class="maint-stat">
        <div class="maint-stat-top">В этом месяце <span>${icon('calendar')}</span></div>
        <div class="maint-stat-value">${stats.current}<small>${plural(stats.current, ['устройство', 'устройства', 'устройств'])}</small></div>
        <div class="maint-stat-caption">${monthLabelCap(CURRENT_YM)}</div>
      </article>
      <article class="maint-stat">
        <div class="maint-stat-top">Следующий месяц <span>${icon('clock')}</span></div>
        <div class="maint-stat-value">${devicesForMonth(nextMonth).length}<small>${plural(devicesForMonth(nextMonth).length, ['устройство', 'устройства', 'устройств'])}</small></div>
        <div class="maint-stat-caption">${monthLabelCap(nextMonth)}</div>
      </article>
    </div>

    <div class="month-filter">
      ${months.map((month) => `
        <button class="month-filter-btn ${month.overdue ? 'is-overdue' : ''} ${selected === month.key ? 'is-active' : ''}" data-maintenance-month="${month.key}">
          <strong>${month.label}</strong>
          <span>${month.caption}</span>
        </button>`).join('')}
    </div>

    <section class="panel">
      <div class="panel-head">
        <div>
          <h2>${selectedLabel}</h2>
          <p>${devices.length} ${plural(devices.length, ['устройство', 'устройства', 'устройств'])} по графику профилактики</p>
        </div>
        ${selected === 'overdue' ? '<span class="pill pill-red">Требует внимания</span>' : '<span class="pill pill-green">По графику</span>'}
      </div>
      <div class="maintenance-list">
        ${devices.length ? devices.map(maintenanceRow).join('') : `
          <div class="empty-state">
            ${icon('check-circle')}
            <strong>На этот месяц всё выполнено</strong>
            <span>Просроченных устройств нет.</span>
          </div>`}
      </div>
    </section>`;
}
