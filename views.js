'use strict';

/* =========================================================
   Общие фрагменты интерфейса, обзор и кабинеты
   ========================================================= */

function devicePill(device) {
  const meta = DEVICE_STATUS[device.status] || DEVICE_STATUS.online;
  return `<span class="pill pill-${meta.tone}">${meta.label}</span>`;
}

function requestPill(request) {
  const meta = REQUEST_STATUS[request.status] || REQUEST_STATUS.new;
  return `<span class="pill pill-${meta.tone}">${meta.label}</span>`;
}

function typeIcon(device) {
  return `<span class="device-type-icon">${icon(device.type === 'laptop' ? 'laptop' : 'monitor')}</span>`;
}

function requestStatusIcon(status) {
  const icons = {
    new: 'inbox', diagnostics: 'search', repair: 'wrench', pending: 'clock', closed: 'check-circle'
  };
  return icons[status] || 'clipboard';
}

function roomCounts(roomNumber) {
  const devices = state.devices.filter((device) => device.room === roomNumber);
  return devices.reduce((acc, device) => {
    acc.total += 1;
    acc[device.status] = (acc[device.status] || 0) + 1;
    return acc;
  }, { total: 0, online: 0, attention: 0, repair: 0, maintenance: 0 });
}

function floorSummary(floor) {
  const rooms = ROOMS.filter((room) => room.floor === floor);
  const total = rooms.reduce((acc, room) => acc + room.count, 0);
  const issues = rooms.reduce((acc, room) => {
    const counts = roomCounts(room.number);
    return acc + counts.attention + counts.repair;
  }, 0);
  return { rooms, total, issues };
}

function nextMaintenanceClass(device) {
  if (isOverdueDate(device.nextMaintenance)) return 'is-overdue';
  if (device.nextMaintenance === CURRENT_YM) return 'is-soon';
  return '';
}

/* ---------- device card ---------- */

function deviceCard(device) {
  const latest = lastService(device);
  const nextClass = nextMaintenanceClass(device);
  return `
    <button class="device-card" data-device="${escapeHtml(device.code)}" aria-label="Открыть карточку ${escapeHtml(device.code)}">
      <span class="card-arrow">${icon('chevron-right')}</span>
      <span class="device-card-top">
        ${typeIcon(device)}
        ${devicePill(device)}
      </span>
      <span class="device-code">${escapeHtml(device.code)} · ${device.type === 'laptop' ? 'Ноутбук' : 'ПК'}</span>
      <span class="device-name">${escapeHtml(device.name)}</span>
      <span class="device-sub">${escapeHtml(device.os)} · ${escapeHtml(device.ram)}</span>
      <span class="device-card-foot">
        <span class="device-date">
          <span>Последнее ТО</span>
          <strong>${latest ? formatShortDate(latest.date) : '—'}</strong>
        </span>
        <span class="device-date ${nextClass}">
          <span>Профилактика</span>
          <strong>${monthLabelCap(device.nextMaintenance)}</strong>
        </span>
      </span>
    </button>`;
}

/* ---------- overview ---------- */

function overviewRequestRow(request) {
  const device = deviceByCode(request.deviceCode);
  const meta = REQUEST_STATUS[request.status] || REQUEST_STATUS.new;
  if (!device) return '';
  return `
    <button class="activity-row" data-request="${escapeHtml(request.id)}">
      <span class="activity-icon tone-${meta.tone}">${icon(requestStatusIcon(request.status))}</span>
      <span class="activity-body">
        <span class="activity-title">${escapeHtml(request.title)}</span>
        <span class="activity-meta">
          <span>${escapeHtml(device.code)} · каб. ${escapeHtml(device.room)}</span>
          <span class="dot">•</span>
          <span>${escapeHtml(request.teacher.split(' ').slice(0, 2).join(' '))}</span>
        </span>
      </span>
      <span class="activity-side">
        ${requestPill(request)}
        <span class="activity-date">${formatShortDate(request.createdAt).replace(/ \d{4}$/, '')}</span>
      </span>
    </button>`;
}

function overviewMaintenanceRow(device) {
  const [year, month] = device.nextMaintenance.split('-');
  const overdue = isOverdueDate(device.nextMaintenance);
  return `
    <button class="maintenance-mini" data-device="${escapeHtml(device.code)}">
      <span class="month-tile ${overdue ? 'is-overdue' : ''}">
        <strong>${RU_MONTHS_SHORT[Number(month) - 1]}</strong>
        <span>${year}</span>
      </span>
      <span class="mini-device">
        <strong>${escapeHtml(device.name)}</strong>
        <span>${escapeHtml(device.code)} · каб. ${escapeHtml(device.room)}${overdue ? ' · просрочено' : ''}</span>
      </span>
      <span class="chevron-action">${icon('chevron-right')}</span>
    </button>`;
}

function renderOverview() {
  const counts = deviceCounts();
  const open = openRequests();
  const maintenance = maintenanceStats();
  const pending = open.filter((request) => request.status === 'pending').length;
  const onlinePercent = Math.round((counts.online / counts.total) * 100);
  const dueDevices = state.devices
    .filter((device) => device.nextMaintenance <= CURRENT_YM)
    .sort((a, b) => {
      if (a.nextMaintenance !== b.nextMaintenance) return a.nextMaintenance.localeCompare(b.nextMaintenance);
      return a.code.localeCompare(b.code, 'ru');
    })
    .slice(0, 3);

  const pOnline = (counts.online / counts.total) * 100;
  const pAttention = pOnline + (counts.attention / counts.total) * 100;
  const pRepair = pAttention + (counts.repair / counts.total) * 100;
  const donutStyle = `background: conic-gradient(var(--green) 0 ${pOnline}%, #e2a11c ${pOnline}% ${pAttention}%, #db5144 ${pAttention}% ${pRepair}%, #4d83e8 ${pRepair}% 100%)`;

  return `
    <section class="page-head">
      <div>
        <div class="eyebrow"><span class="live-dot"></span>${formatToday()}</div>
        <h1>Техника под контролем</h1>
        <p>История обслуживания, заявки педагогов и профилактика — по каждому устройству центра в одном месте.</p>
      </div>
      <div class="page-head-actions">
        <button class="btn btn-secondary" data-route="maintenance">${icon('calendar')}Плановое ТО</button>
        <button class="btn btn-primary" data-action="new-request">${icon('plus')}Новая заявка</button>
      </div>
    </section>

    <div class="stats-grid">
      <article class="stat-card stat-primary">
        <div class="stat-top">
          <span class="stat-label">Парк техники</span>
          <span class="stat-icon">${icon('laptop')}</span>
        </div>
        <div class="stat-value">${counts.total}<small>устройств</small></div>
        <div class="stat-foot"><strong>${counts.laptops} ноутбука</strong><span>·</span><strong>${counts.pcs} ПК</strong><span>· 10 кабинетов</span></div>
      </article>
      <article class="stat-card">
        <div class="stat-top">
          <span class="stat-label">Открытые заявки</span>
          <span class="stat-icon">${icon('clipboard')}</span>
        </div>
        <div class="stat-value">${open.length}<small>в работе</small></div>
        <div class="stat-foot"><span class="${pending ? 'warn' : ''}">${pending} ${plural(pending, ['ждёт', 'ждут', 'ждут'])} подтверждения</span><span>·</span><span>педагогов</span></div>
      </article>
      <article class="stat-card ${maintenance.overdue ? 'stat-alert' : ''}">
        <div class="stat-top">
          <span class="stat-label">Плановое ТО</span>
          <span class="stat-icon">${icon('calendar')}</span>
        </div>
        <div class="stat-value">${maintenance.current}<small>в этом месяце</small></div>
        <div class="stat-foot">${maintenance.overdue ? `<span class="warn">${maintenance.overdue} ${plural(maintenance.overdue, ['просрочено', 'просрочено', 'просрочено'])}</span><span>·</span>` : ''}<span>по графику</span></div>
      </article>
      <article class="stat-card">
        <div class="stat-top">
          <span class="stat-label">Исправность парка</span>
          <span class="stat-icon">${icon('shield')}</span>
        </div>
        <div class="stat-value">${onlinePercent}%<small>устройств</small></div>
        <div class="stat-foot"><strong>${counts.online}</strong><span>из ${counts.total} в работе</span></div>
      </article>
    </div>

    <div class="overview-grid">
      <div class="overview-stack">
        <section class="panel">
          <div class="panel-head">
            <div>
              <h2>Активные заявки</h2>
              <p>Что сейчас в работе у специалистов</p>
            </div>
            <button class="text-link" data-route="requests">Все заявки ${icon('arrow-right')}</button>
          </div>
          <div class="activity-list">
            ${open.slice(0, 4).map(overviewRequestRow).join('')}
          </div>
        </section>

        <section class="panel">
          <div class="panel-head">
            <div>
              <h2>Ближайшая профилактика</h2>
              <p>Устройства, которым нужнее всего внимание</p>
            </div>
            <button class="text-link" data-route="maintenance">Весь план ${icon('arrow-right')}</button>
          </div>
          <div class="maintenance-mini-list">
            ${dueDevices.map(overviewMaintenanceRow).join('')}
          </div>
        </section>
      </div>

      <aside class="overview-side">
        <section class="panel">
          <div class="panel-head">
            <div>
              <h2>Состояние парка</h2>
              <p>120 устройств в 10 кабинетах</p>
            </div>
          </div>
          <div class="park-body">
            <div class="donut" style="${donutStyle}">
              <div class="donut-center"><strong>${counts.total}</strong><span>устройств</span></div>
            </div>
            <div class="park-legend">
              <div class="legend-row"><span class="legend-dot" style="background:var(--green)"></span>В работе<strong>${counts.online}</strong></div>
              <div class="legend-row"><span class="legend-dot" style="background:#e2a11c"></span>Требуют внимания<strong>${counts.attention}</strong></div>
              <div class="legend-row"><span class="legend-dot" style="background:#db5144"></span>В ремонте<strong>${counts.repair}</strong></div>
              <div class="legend-row"><span class="legend-dot" style="background:#4d83e8"></span>На профилактике<strong>${counts.maintenance}</strong></div>
            </div>
          </div>
        </section>

        <section class="panel">
          <div class="panel-head">
            <div>
              <h2>Кабинеты по этажам</h2>
              <p>Перейти к технике нужного этажа</p>
            </div>
          </div>
          <div class="cabinets-mini">
            ${[1, 2, 3].map((floor) => {
              const summary = floorSummary(floor);
              return `
                <button class="floor-row" data-floor="${floor}">
                  <span class="floor-badge">${floor}</span>
                  <span class="floor-copy">
                    <strong>${floor} этаж</strong>
                    <span>${summary.rooms.length} ${plural(summary.rooms.length, ['кабинет', 'кабинета', 'кабинетов'])}${summary.issues ? ` · ${summary.issues} требуют внимания` : ' · всё в порядке'}</span>
                  </span>
                  <span class="floor-count">${summary.total} устройств</span>
                  ${icon('chevron-right')}
                </button>`;
            }).join('')}
          </div>
        </section>
      </aside>
    </div>`;
}

/* ---------- rooms ---------- */

function roomTile(room) {
  const counts = roomCounts(room.number);
  const issues = counts.attention + counts.repair;
  const tone = counts.repair ? 'red' : issues ? 'amber' : 'green';
  const isActive = ui.room === room.number;
  return `
    <button class="room-tile ${isActive ? 'is-active' : ''}" data-room="${room.number}" aria-pressed="${isActive}">
      <span class="room-tile-top">
        <span class="room-number">${room.number}</span>
        <span class="room-status-dot ${tone === 'green' ? '' : tone}" title="${issues ? 'Есть замечания' : 'Всё в порядке'}"></span>
        <span style="margin-left:auto;color:var(--faint);font-size:9px">${room.floor} этаж</span>
      </span>
      <span class="room-purpose">${escapeHtml(room.name)}</span>
      <span class="room-tile-foot">
        <span>${room.count} ${plural(room.count, ['устройство', 'устройства', 'устройств'])} · ${room.type === 'laptop' ? 'ноутбуки' : 'ПК'}</span>
        ${issues ? `<span class="${counts.repair ? 'mini-danger' : 'mini-warn'}">${issues} ${plural(issues, ['замечание', 'замечания', 'замечаний'])}</span>` : '<span>всё в работе</span>'}
      </span>
    </button>`;
}

function renderRooms() {
  const floor = ui.floor;
  const floorRooms = ROOMS.filter((room) => room.floor === floor);
  if (!floorRooms.some((room) => room.number === ui.room)) {
    ui.room = floorRooms[0].number;
  }
  const room = roomByNumber(ui.room);
  const devices = state.devices.filter((device) => device.room === room.number);
  const counts = roomCounts(room.number);
  const issues = counts.attention + counts.repair;
  const filtered = devices.filter((device) => {
    if (ui.deviceFilter === 'online') return device.status === 'online';
    if (ui.deviceFilter === 'attention') return device.status !== 'online';
    return true;
  });

  const floorTabs = [1, 2, 3].map((item) => {
    const summary = floorSummary(item);
    return `
      <button class="floor-btn ${item === floor ? 'is-active' : ''}" data-floor="${item}" aria-pressed="${item === floor}">
        <span class="floor-num">${item}</span>
        <span class="floor-btn-copy">
          <strong>${item} этаж</strong>
          <span>${summary.rooms.length} ${plural(summary.rooms.length, ['кабинет', 'кабинета', 'кабинетов'])} · ${summary.total} устройств</span>
        </span>
      </button>`;
  }).join('');

  return `
    <section class="page-head">
      <div>
        <div class="eyebrow"><span class="live-dot"></span>Парк техники</div>
        <h1>Кабинеты и техника</h1>
        <p>Откройте этаж, выберите кабинет и карточку устройства. В карточке — вся история обслуживания и заявок.</p>
      </div>
      <div class="page-head-actions">
        <button class="btn btn-primary" data-action="new-request">${icon('plus')}Новая заявка</button>
      </div>
    </section>

    <div class="floor-switch">${floorTabs}</div>

    <section class="panel floor-plan-panel">
      <div class="panel-head">
        <div>
          <h2>${floor} этаж · схема расположения</h2>
          <p>Выберите кабинет, чтобы открыть его технику</p>
        </div>
        <div class="floor-legend">
          <span><i class="legend-ring"></i>всё в работе</span>
          <span><i class="legend-ring amber"></i>есть замечания</span>
          <span><i class="legend-ring red"></i>нужен ремонт</span>
        </div>
      </div>
      <div class="corridor">Коридор</div>
      <div class="room-tiles">${floorRooms.map(roomTile).join('')}</div>
    </section>

    <section class="room-workspace">
      <div class="room-workspace-head">
        <div class="room-hero-number"><strong>${room.number}</strong><span>кабинет</span></div>
        <div class="room-hero-copy">
          <h2>${escapeHtml(room.name)}</h2>
          <p>
            <span>${room.floor} этаж</span><span class="sep">•</span>
            <span>${room.count} ${plural(room.count, ['устройство', 'устройства', 'устройств'])}</span><span class="sep">•</span>
            <span>${room.type === 'laptop' ? 'ноутбуки' : 'ПК'}</span><span class="sep">•</span>
            <span>Отв. ${escapeHtml(room.teacher)}</span>
          </p>
        </div>
        <div class="room-kpis">
          <span class="room-kpi"><strong>${counts.online}</strong> в работе</span>
          <span class="room-kpi ${issues ? 'amber' : ''}"><strong>${issues}</strong> с замечаниями</span>
          <span class="room-kpi"><strong>${counts.maintenance}</strong> на профилактике</span>
        </div>
      </div>

      <div class="device-toolbar">
        <div class="device-toolbar-title">Устройства кабинета <span>${devices.length}</span></div>
        <div class="segmented" role="group" aria-label="Фильтр устройств">
          <button class="${ui.deviceFilter === 'all' ? 'is-active' : ''}" data-device-filter="all">Все</button>
          <button class="${ui.deviceFilter === 'online' ? 'is-active' : ''}" data-device-filter="online">В работе</button>
          <button class="${ui.deviceFilter === 'attention' ? 'is-active' : ''}" data-device-filter="attention">С замечаниями</button>
        </div>
      </div>

      <div class="device-grid">
        ${filtered.length ? filtered.map(deviceCard).join('') : `
          <div class="empty-state" style="grid-column:1/-1">
            ${icon('check-circle')}
            <strong>Здесь пока нет таких устройств</strong>
            <span>Переключите фильтр, чтобы увидеть весь кабинет.</span>
          </div>`}
      </div>
    </section>`;
}
