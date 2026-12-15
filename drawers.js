'use strict';

/* =========================================================
   Боковые карточки устройства и заявки
   ========================================================= */

function syncBodyLock() {
  const locked = Boolean(drawerRoot.innerHTML.trim() || modalRoot.innerHTML.trim());
  document.body.classList.toggle('is-locked', locked);
}

function closeDrawer() {
  ui.activeDevice = null;
  ui.activeRequest = null;
  drawerRoot.innerHTML = '';
  syncBodyLock();
}

function openDeviceDrawer(code) {
  if (!deviceByCode(code)) return;
  ui.activeDevice = code;
  ui.activeRequest = null;
  ui.deviceTab = 'history';
  renderDeviceDrawer();
}

function requestDrawerSection() {
  const device = deviceByCode(ui.activeDevice);
  if (!device) return '';
  return requestsForDevice(device.code).map((request) => `
    <button class="drawer-request" data-request="${escapeHtml(request.id)}">
      <span class="drawer-request-icon">${icon(requestStatusIcon(request.status))}</span>
      <span class="drawer-request-copy">
        <strong>${escapeHtml(request.title)}</strong>
        <span>№ ${escapeHtml(request.id.replace('REQ-', ''))} · ${formatShortDate(request.createdAt)}</span>
      </span>
      ${requestPill(request)}
      ${icon('chevron-right')}
    </button>`).join('');
}

function renderDeviceDrawer() {
  const device = deviceByCode(ui.activeDevice);
  if (!device) return;
  const latest = lastService(device);
  const overview = requestsForDevice(device.code);
  const nextClass = isOverdueDate(device.nextMaintenance) ? 'is-overdue' : device.nextMaintenance === CURRENT_YM ? 'is-next' : '';
  const nextNote = isOverdueDate(device.nextMaintenance)
    ? 'Просрочено · требуется обслуживание'
    : device.nextMaintenance === CURRENT_YM
      ? 'Запланировано на этот месяц'
      : 'Запланировано по графику';

  const historyHtml = device.history.map((record, index) => `
    <div class="history-item">
      <span class="history-dot">${icon(record.type === 'Ремонт' ? 'wrench' : 'check')}</span>
      <div class="history-card">
        <div class="history-card-head">
          <div>
            <div class="history-card-title">${escapeHtml(record.type)}</div>
            <div class="history-date">${formatShortDate(record.date)}</div>
          </div>
          ${index === 0 ? '<span class="pill pill-green pill-no-dot">Последняя запись</span>' : ''}
        </div>
        <div class="history-works">
          ${record.works.map((work) => `<span class="work-chip">${escapeHtml(work)}</span>`).join('')}
        </div>
        <div class="history-master">
          ${icon('user')}
          <span>${escapeHtml(record.master)}</span>
          ${record.next ? `<span class="history-next">${icon('calendar')}Следующее: ${monthLabelCap(record.next)}</span>` : ''}
        </div>
      </div>
    </div>`).join('');

  const requestsHtml = overview.length
    ? `<div class="drawer-request-list">${requestDrawerSection()}</div>`
    : `<div class="empty-state" style="min-height:170px">
        ${icon('clipboard')}
        <strong>Заявок по устройству нет</strong>
        <span>Новую заявку можно создать из карточки.</span>
      </div>`;

  const passportHtml = `
    <div class="passport-grid">
      <div class="passport-row"><span>Кабинет</span><strong>${escapeHtml(device.room)} · ${escapeHtml(device.roomName)}</strong></div>
      <div class="passport-row"><span>Тип техники</span><strong>${device.type === 'laptop' ? 'Ноутбук' : 'Персональный компьютер'}</strong></div>
      <div class="passport-row"><span>Инвентарный номер</span><strong>${escapeHtml(device.inventory)}</strong></div>
      <div class="passport-row"><span>Серийный номер</span><strong>${escapeHtml(device.serial)}</strong></div>
      <div class="passport-row"><span>Операционная система</span><strong>${escapeHtml(device.os)}</strong></div>
      <div class="passport-row"><span>Процессор</span><strong>${escapeHtml(device.cpu)}</strong></div>
      <div class="passport-row"><span>Оперативная память</span><strong>${escapeHtml(device.ram)}</strong></div>
      <div class="passport-row"><span>Накопитель</span><strong>${escapeHtml(device.storage)}</strong></div>
      <div class="passport-row"><span>Ввод в эксплуатацию</span><strong>${escapeHtml(device.purchased)}</strong></div>
      <div class="passport-row"><span>Гарантия</span><strong>${escapeHtml(device.warranty)}</strong></div>
    </div>
    <div class="drawer-info-note">
      ${icon('user')}
      <span>Ответственный за кабинет: <strong style="color:var(--ink-2)">${escapeHtml(device.teacher)}</strong>. Все изменения фиксируются в истории устройства.</span>
    </div>`;

  const tabContent = ui.deviceTab === 'requests' ? requestsHtml : ui.deviceTab === 'passport' ? passportHtml : `
    <div class="history-header">
      <h3>История обслуживания</h3>
      <button class="text-link" data-action="add-service" data-device="${escapeHtml(device.code)}">${icon('plus')}Добавить запись</button>
    </div>
    <div class="history-list">${historyHtml}</div>
    <div class="drawer-info-note">
      ${icon('shield')}
      <span>История хранится вместе с устройством: по ней видно, когда технику обслуживали, какие работы выполнили и когда намечена следующая профилактика.</span>
    </div>`;

  drawerRoot.innerHTML = `
    <div class="overlay" data-drawer-overlay>
      <aside class="drawer" role="dialog" aria-modal="true" aria-label="Карточка устройства ${escapeHtml(device.code)}">
        <div class="drawer-head">
          <div class="drawer-head-top">
            <div class="drawer-kicker">
              <span>Карточка устройства</span><span>•</span><span>${escapeHtml(device.code)}</span>${devicePill(device)}
            </div>
            <button class="icon-btn drawer-close" data-action="close-drawer" aria-label="Закрыть карточку">${icon('close')}</button>
          </div>
          <div class="drawer-title-row">
            <div class="drawer-device-icon">${icon(device.type === 'laptop' ? 'laptop' : 'monitor')}</div>
            <div class="drawer-title-copy">
              <h2>${escapeHtml(device.name)}</h2>
              <p>Кабинет ${escapeHtml(device.room)} · ${escapeHtml(device.roomName)} · ${escapeHtml(device.inventory)}</p>
            </div>
          </div>

          <div class="device-summary-grid">
            <div class="summary-card">
              <div class="summary-label">${icon('wrench')}Последнее обслуживание</div>
              <div class="summary-value">${latest ? formatShortDate(latest.date) : 'Нет записей'}</div>
              <div class="summary-note">${latest ? `${escapeHtml(latest.type)} · ${escapeHtml(latest.master)}` : 'Добавьте первую запись'}</div>
            </div>
            <div class="summary-card ${nextClass}">
              <div class="summary-label">${icon('calendar')}Следующая профилактика</div>
              <div class="summary-value">${monthLabelCap(device.nextMaintenance)}</div>
              <div class="summary-note">${nextNote}</div>
            </div>
          </div>

          <div class="drawer-tabs" role="tablist">
            <button class="drawer-tab ${ui.deviceTab === 'history' ? 'is-active' : ''}" data-device-tab="history">История</button>
            <button class="drawer-tab ${ui.deviceTab === 'requests' ? 'is-active' : ''}" data-device-tab="requests">Заявки <span class="count">${overview.length}</span></button>
            <button class="drawer-tab ${ui.deviceTab === 'passport' ? 'is-active' : ''}" data-device-tab="passport">Паспорт</button>
          </div>
        </div>

        <div class="drawer-body">${tabContent}</div>

        <div class="drawer-footer">
          <button class="btn btn-secondary" data-action="new-request" data-device="${escapeHtml(device.code)}">${icon('plus')}Новая заявка</button>
          <button class="btn btn-primary" data-action="add-service" data-device="${escapeHtml(device.code)}">${icon('wrench')}Добавить обслуживание</button>
        </div>
      </aside>
    </div>`;
  syncBodyLock();
}

function stepDate(value) {
  if (!value) return 'Ожидает';
  return formatShortDate(value).replace(/ \d{4}$/, '');
}

function openRequestDrawer(id) {
  const request = state.requests.find((item) => item.id === id);
  if (!request) return;
  ui.activeRequest = id;
  ui.activeDevice = null;
  renderRequestDrawer();
}

function authorizationField(field) {
  return `<span class="section-author">${icon('user')}${field}</span>`;
}

function renderRequestDrawer() {
  const request = state.requests.find((item) => item.id === ui.activeRequest);
  if (!request) return;
  const device = deviceByCode(request.deviceCode);
  if (!device) return;
  const steps = requestSteps(request);

  const stepper = steps.map((step, index) => `
    <div class="step ${step.done ? 'is-done' : ''} ${step.current ? 'is-current' : ''}">
      <span class="step-dot">${step.done ? icon('check') : index + 1}</span>
      <span class="step-copy">
        <strong>${step.label}</strong>
        <span>${stepDate(step.at)}</span>
      </span>
    </div>`).join('');

  const diagnosticsHtml = request.diagnostics ? `
    <div class="detail-fields">
      <div class="detail-field full">
        <div class="detail-field-label">Что проверили</div>
        <div class="detail-field-value">${escapeHtml(request.diagnostics.checked)}</div>
      </div>
      <div class="detail-field full">
        <div class="detail-field-label">Какие действия выполнили</div>
        <div class="detail-field-value is-strong">${escapeHtml(request.diagnostics.actions)}</div>
      </div>
      <div class="detail-field">
        <div class="detail-field-label">Использованные запчасти</div>
        <div class="detail-field-value">${escapeHtml(request.diagnostics.parts)}</div>
      </div>
      <div class="detail-field">
        <div class="detail-field-label">Исполнитель</div>
        <div class="detail-field-value">${escapeHtml(request.diagnostics.master)}</div>
      </div>
    </div>
    <div class="detail-field-foot" style="padding:0 15px 12px">${icon('clock')}Работы завершены ${formatDateTime(request.diagnostics.completedAt)}</div>` : `
    <div class="empty-section">
      ${icon('search')}
      <div>
        <strong>Диагностика ещё не завершена</strong>
        Специалист укажет здесь, что проверил и какие действия выполнил.
        <button class="btn btn-soft btn-sm empty-section-action" data-action="add-diagnostics" data-request="${escapeHtml(request.id)}">${icon('wrench')}Зафиксировать диагностику</button>
      </div>
    </div>`;

  const recheckHtml = request.recheck ? `
    <div class="recheck-banner">
      <span class="recheck-icon">${icon('check-circle')}</span>
      <div class="recheck-copy">
        <strong>Повторная проверка пройдена</strong>
        <p>${escapeHtml(request.recheck.result)}</p>
        <div class="recheck-by">${icon('user')}${escapeHtml(request.recheck.by)} · ${formatDateTime(request.recheck.at)}</div>
      </div>
    </div>` : `
    <div class="empty-section">
      ${icon('clock')}
      <div>
        <strong>Результат проверки ещё не зафиксирован</strong>
        ${request.diagnostics
          ? 'После выполненных работ зафиксируйте, как устройство работает сейчас.'
          : 'Сначала зафиксируйте диагностику и выполненные работы.'}
        ${request.diagnostics
          ? `<button class="btn btn-soft btn-sm empty-section-action" data-action="add-recheck" data-request="${escapeHtml(request.id)}">${icon('check-circle')}Провести проверку</button>`
          : ''}
      </div>
    </div>`;

  let confirmationHtml = '';
  if (request.confirmation) {
    confirmationHtml = `
      <div class="confirmation-card">
        <span class="confirmation-badge">${icon('check')}</span>
        <div class="confirmation-copy">
          <strong>Педагог подтвердил результат</strong>
          <p>«${escapeHtml(request.confirmation.comment)}»</p>
          <div class="confirmation-sign">
            <span>Подтвердил:</span><strong>${escapeHtml(request.confirmation.by)}</strong><span>·</span><span>${formatDateTime(request.confirmation.at)}</span>
          </div>
        </div>
      </div>`;
  } else if (request.recheck) {
    confirmationHtml = `
      <div class="confirmation-pending">
        <span class="recheck-icon">${icon('clock')}</span>
        <p><strong>Ожидает подтверждения педагога</strong>Результат проверки готов. Педагог должен убедиться, что устройство работает, и подтвердить закрытие заявки.</p>
        <button class="btn btn-primary btn-sm" data-action="confirm-teacher" data-request="${escapeHtml(request.id)}">${icon('check')}Зафиксировать</button>
      </div>`;
  } else {
    confirmationHtml = `
      <div class="empty-section">
        ${icon('user')}
        <div><strong>Подтверждение появится после проверки</strong>Педагог, подавший заявку, подтвердит, что проблема решена и замечаний нет.</div>
      </div>`;
  }

  drawerRoot.innerHTML = `
    <div class="overlay" data-drawer-overlay>
      <aside class="drawer request-drawer" role="dialog" aria-modal="true" aria-label="Заявка ${escapeHtml(request.id)}">
        <div class="drawer-head">
          <div class="drawer-head-top">
            <div class="drawer-kicker">
              <span>Заявка № ${escapeHtml(request.id.replace('REQ-', ''))}</span><span>•</span><span>${formatShortDate(request.createdAt)}</span>${requestPill(request)}
            </div>
            <button class="icon-btn drawer-close" data-action="close-drawer" aria-label="Закрыть заявку">${icon('close')}</button>
          </div>
          <div class="request-hero">
            <div>
              <h2>${escapeHtml(request.title)}</h2>
              <p>
                <span>${escapeHtml(device.code)} · ${escapeHtml(device.name)}</span><span class="sep">•</span>
                <span>каб. ${escapeHtml(device.room)}</span><span class="sep">•</span>
                <span class="request-teacher">${icon('user')}${escapeHtml(request.teacher)}</span>
              </p>
            </div>
          </div>
          <div class="request-stepper">${stepper}</div>
        </div>

        <div class="drawer-body">
          <section class="detail-section">
            <div class="detail-section-head">
              <span class="section-num">1</span>
              <div class="detail-section-title">
                <h3>Заявка педагога</h3>
                <p>Что произошло и что уже пробовали</p>
              </div>
              ${authorizationField('Заполнил педагог')}
            </div>
            <div class="detail-fields">
              <div class="detail-field full">
                <div class="detail-field-label">Что перестало работать</div>
                <div class="detail-field-value is-strong">${escapeHtml(request.answers.what)}</div>
              </div>
              <div class="detail-field">
                <div class="detail-field-label">Когда появилась проблема</div>
                <div class="detail-field-value">${escapeHtml(request.answers.when)}</div>
              </div>
              <div class="detail-field">
                <div class="detail-field-label">Повторяется ли проблема</div>
                <div class="detail-field-value">${escapeHtml(request.answers.repeats)}</div>
              </div>
              <div class="detail-field full">
                <div class="detail-field-label">Что уже пробовали сделать</div>
                <div class="detail-field-value">${escapeHtml(request.answers.tried)}</div>
              </div>
            </div>
            <div class="detail-field-foot" style="padding:0 15px 12px">${icon('clock')}Заявка создана ${formatDateTime(request.createdAt)}</div>
          </section>

          <section class="detail-section">
            <div class="detail-section-head">
              <span class="section-num">2</span>
              <div class="detail-section-title">
                <h3>Диагностика и выполненные работы</h3>
                <p>Что проверил и что сделал специалист</p>
              </div>
              ${authorizationField('Заполнил специалист')}
            </div>
            ${diagnosticsHtml}
          </section>

          <section class="detail-section">
            <div class="detail-section-head">
              <span class="section-num">3</span>
              <div class="detail-section-title">
                <h3>Повторная проверка</h3>
                <p>Результат после выполненных работ</p>
              </div>
              ${authorizationField('Заполнил специалист')}
            </div>
            ${recheckHtml}
          </section>

          <section class="detail-section ${request.confirmation ? 'accent-green' : ''}">
            <div class="detail-section-head">
              <span class="section-num">4</span>
              <div class="detail-section-title">
                <h3>Подтверждение педагога</h3>
                <p>Проверка результата автором заявки</p>
              </div>
              ${authorizationField('Заполнил педагог')}
            </div>
            ${confirmationHtml}
          </section>
        </div>

        <div class="drawer-footer">
          <button class="btn btn-secondary" data-device="${escapeHtml(device.code)}">${icon(device.type === 'laptop' ? 'laptop' : 'monitor')}Карточка устройства</button>
          <button class="btn btn-primary" data-action="close-drawer">Готово</button>
        </div>
      </aside>
    </div>`;
  syncBodyLock();
}
