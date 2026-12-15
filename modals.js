'use strict';

/* =========================================================
   Модальные окна, формы и поиск
   ========================================================= */

function openModal(html) {
  modalRoot.innerHTML = html;
  syncBodyLock();
  requestAnimationFrame(() => {
    const target = modalRoot.querySelector('[data-autofocus]');
    if (target) target.focus();
  });
}

function closeModal() {
  modalRoot.innerHTML = '';
  syncBodyLock();
}

function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `${icon('check-circle')}<span>${escapeHtml(message)}</span>`;
  toastRoot.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('is-out');
    setTimeout(() => toast.remove(), 220);
  }, 3400);
}

function deviceOptionsForRoom(roomNumber, selectedCode = '') {
  return state.devices
    .filter((device) => device.room === roomNumber)
    .map((device) => `<option value="${escapeHtml(device.code)}" ${device.code === selectedCode ? 'selected' : ''}>${escapeHtml(device.code)} · ${escapeHtml(device.model)} · ${device.type === 'laptop' ? 'ноутбук' : 'ПК'}</option>`)
    .join('');
}

function updateNewRequestRoom(roomNumber) {
  const room = roomByNumber(roomNumber);
  if (!room) return;
  const deviceSelect = document.getElementById('newRequestDevice');
  const teacherInput = document.getElementById('newRequestTeacher');
  if (deviceSelect) deviceSelect.innerHTML = deviceOptionsForRoom(roomNumber);
  if (teacherInput) teacherInput.value = room.teacher;
}

function openNewRequestModal(prefillDeviceCode = '') {
  const preselected = deviceByCode(prefillDeviceCode);
  const roomNumber = preselected?.room || ui.room || '204';
  const room = roomByNumber(roomNumber) || ROOMS[3];
  const roomOptions = ROOMS.map((item) => `
    <option value="${item.number}" ${item.number === room.number ? 'selected' : ''}>Кабинет ${item.number} · ${escapeHtml(item.name)}</option>`).join('');

  openModal(`
    <div class="modal-overlay" data-modal-overlay>
      <form class="modal modal-wide" id="newRequestForm">
        <div class="modal-head">
          <div>
            <div class="modal-kicker">Новая заявка</div>
            <h2>Сообщить о проблеме</h2>
            <p>Ответы педагога сразу попадут в карточку заявки</p>
          </div>
          <button class="icon-btn" type="button" data-action="close-modal" aria-label="Закрыть">${icon('close')}</button>
        </div>
        <div class="modal-body">
          <div class="form-info">
            ${icon('spark')}
            <span>Заявка пройдёт четыре этапа: <strong>ответы педагога → диагностика → повторная проверка → ваше подтверждение</strong>. Все записи сохранятся в истории устройства.</span>
          </div>

          <div class="form-section" style="margin-top:16px">
            <div class="form-section-title"><span class="num">1</span>Устройство и педагог</div>
            <div class="form-grid">
              <label class="form-field">
                <span class="form-label">Кабинет</span>
                <select class="form-select" id="newRequestRoom" name="room" required>${roomOptions}</select>
              </label>
              <label class="form-field">
                <span class="form-label">Устройство</span>
                <select class="form-select" id="newRequestDevice" name="device" required>
                  ${deviceOptionsForRoom(room.number, preselected?.code || '')}
                </select>
              </label>
              <label class="form-field full">
                <span class="form-label">Педагог, подающий заявку</span>
                <input class="form-input" id="newRequestTeacher" name="teacher" value="${escapeHtml(room.teacher)}" placeholder="Фамилия, имя, отчество" required>
              </label>
            </div>
          </div>

          <div class="form-section">
            <div class="form-section-title"><span class="num">2</span>Что случилось</div>
            <div class="form-grid">
              <label class="form-field full">
                <span class="form-label">Что перестало работать</span>
                <textarea class="form-textarea" name="what" placeholder="Опишите, что именно не работает и как это проявляется" required data-autofocus>${preselected ? '' : ''}</textarea>
              </label>
              <label class="form-field">
                <span class="form-label">Когда появилась проблема</span>
                <input class="form-input" name="when" placeholder="Например, сегодня на первом занятии" required>
              </label>
              <label class="form-field">
                <span class="form-label">Повторяется ли проблема</span>
                <select class="form-select" name="repeats" required>
                  <option value="">Выберите вариант</option>
                  <option>Да, повторяется постоянно</option>
                  <option>Да, периодически</option>
                  <option>Нет, появилась впервые</option>
                  <option>Затрудняюсь ответить</option>
                </select>
              </label>
              <label class="form-field full">
                <span class="form-label">Что уже пробовали сделать</span>
                <textarea class="form-textarea" name="tried" placeholder="Перезагрузка, проверка кабелей, подключение другого оборудования…" required></textarea>
                <div class="form-hint">Даже простые действия помогут специалисту быстрее найти причину.</div>
              </label>
            </div>
          </div>
        </div>
        <div class="modal-foot">
          <button class="btn btn-ghost" type="button" data-action="close-modal">Отмена</button>
          <button class="btn btn-primary" type="submit">${icon('check')}Записать заявку</button>
        </div>
      </form>
    </div>`);
}

function openServiceModal(code) {
  const device = deviceByCode(code);
  if (!device) return;
  const defaultNext = addMonthsYm(CURRENT_YM, 6);
  openModal(`
    <div class="modal-overlay" data-modal-overlay>
      <form class="modal" id="serviceForm">
        <div class="modal-head">
          <div>
            <div class="modal-kicker">История устройства</div>
            <h2>Добавить обслуживание</h2>
            <p>Запись сохранится в карточке устройства</p>
          </div>
          <button class="icon-btn" type="button" data-action="close-modal" aria-label="Закрыть">${icon('close')}</button>
        </div>
        <div class="modal-body">
          <input type="hidden" name="device" value="${escapeHtml(device.code)}">
          <div class="device-context">
            ${typeIcon(device)}
            <div>
              <strong>${escapeHtml(device.name)}</strong>
              <span>${escapeHtml(device.code)} · кабинет ${escapeHtml(device.room)}</span>
            </div>
          </div>

          <div class="form-grid">
            <label class="form-field">
              <span class="form-label">Дата работ</span>
              <input class="form-input" type="date" name="date" value="${todayIsoDate()}" required>
            </label>
            <label class="form-field">
              <span class="form-label">Вид работ</span>
              <select class="form-select" name="type" required>
                <option>Плановое ТО</option>
                <option>Ремонт</option>
                <option>Диагностика</option>
              </select>
            </label>
            <label class="form-field full">
              <span class="form-label">Какие работы выполнили</span>
              <textarea class="form-textarea" name="works" placeholder="Например: очистка от пыли, замена термопасты, обновление драйверов" required data-autofocus></textarea>
              <div class="form-hint">Каждое действие можно записать с новой строки или через запятую.</div>
            </label>
            <label class="form-field">
              <span class="form-label">Исполнитель</span>
              <input class="form-input" name="master" value="Ковалёв Д. С." required>
            </label>
            <label class="form-field">
              <span class="form-label">Следующая профилактика</span>
              <input class="form-input" type="month" name="next" value="${defaultNext}" required>
            </label>
            <label class="form-field full">
              <span class="form-label">Комментарий <span class="optional">необязательно</span></span>
              <input class="form-input" name="note" placeholder="Например: заменена клавиатура по заявке № 084">
            </label>
          </div>

          <div class="form-info" style="margin-top:14px">
            ${icon('calendar')}
            <span>Последняя запись и месяц следующей профилактики обновятся во всех списках, включая план ТО.</span>
          </div>
        </div>
        <div class="modal-foot">
          <button class="btn btn-ghost" type="button" data-action="close-modal">Отмена</button>
          <button class="btn btn-primary" type="submit">${icon('wrench')}Сохранить запись</button>
        </div>
      </form>
    </div>`);
}

function openDiagnosticsModal(requestId) {
  const request = state.requests.find((item) => item.id === requestId);
  if (!request) return;
  const device = deviceByCode(request.deviceCode);
  openModal(`
    <div class="modal-overlay" data-modal-overlay>
      <form class="modal" id="diagnosticsForm">
        <div class="modal-head">
          <div>
            <div class="modal-kicker">Шаг 2 · диагностика</div>
            <h2>Диагностика и работы</h2>
            <p>Заявка № ${escapeHtml(request.id.replace('REQ-', ''))} · ${escapeHtml(device?.name || '')}</p>
          </div>
          <button class="icon-btn" type="button" data-action="close-modal" aria-label="Закрыть">${icon('close')}</button>
        </div>
        <div class="modal-body">
          <input type="hidden" name="request" value="${escapeHtml(request.id)}">
          <div class="form-info" style="margin-bottom:16px">
            ${icon('clipboard')}
            <span><strong>Жалоба педагога:</strong> ${escapeHtml(request.answers.what)}</span>
          </div>
          <div class="form-grid">
            <label class="form-field full">
              <span class="form-label">Что проверили</span>
              <textarea class="form-textarea" name="checked" placeholder="Например: проверили накопитель, оперативную память, журнал событий Windows и температуру" required data-autofocus></textarea>
            </label>
            <label class="form-field full">
              <span class="form-label">Какие действия выполнили</span>
              <textarea class="form-textarea" name="actions" placeholder="Например: заменили SSD, перенесли систему, обновили драйверы" required></textarea>
            </label>
            <label class="form-field">
              <span class="form-label">Использованные запчасти</span>
              <input class="form-input" name="parts" value="Не требовались" required>
            </label>
            <label class="form-field">
              <span class="form-label">Исполнитель</span>
              <input class="form-input" name="master" value="Ковалёв Д. С." required>
            </label>
          </div>
          <div class="form-info" style="margin-top:14px">
            ${icon('clock')}
            <span>После сохранения заявка перейдёт к этапу повторной проверки. Педагог увидит выполненные работы в карточке заявки.</span>
          </div>
        </div>
        <div class="modal-foot">
          <button class="btn btn-ghost" type="button" data-action="close-modal">Отмена</button>
          <button class="btn btn-primary" type="submit">${icon('wrench')}Сохранить диагностику</button>
        </div>
      </form>
    </div>`);
}

function openRecheckModal(requestId) {
  const request = state.requests.find((item) => item.id === requestId);
  if (!request) return;
  const device = deviceByCode(request.deviceCode);
  openModal(`
    <div class="modal-overlay" data-modal-overlay>
      <form class="modal" id="recheckForm">
        <div class="modal-head">
          <div>
            <div class="modal-kicker">Шаг 3 · повторная проверка</div>
            <h2>Результат проверки</h2>
            <p>Заявка № ${escapeHtml(request.id.replace('REQ-', ''))} · ${escapeHtml(device?.name || '')}</p>
          </div>
          <button class="icon-btn" type="button" data-action="close-modal" aria-label="Закрыть">${icon('close')}</button>
        </div>
        <div class="modal-body">
          <input type="hidden" name="request" value="${escapeHtml(request.id)}">
          <div class="form-info" style="margin-bottom:16px">
            ${icon('wrench')}
            <span><strong>Выполненные работы:</strong> ${escapeHtml(request.diagnostics?.actions || '—')}</span>
          </div>
          <div class="form-grid">
            <label class="form-field full">
              <span class="form-label">Результат повторной проверки</span>
              <textarea class="form-textarea" name="result" placeholder="Например: устройство включается за 18 секунд, программы открываются штатно. Проверка длилась 40 минут, зависаний нет." required data-autofocus></textarea>
              <div class="form-hint">Опишите, как устройство работает после ремонта и сколько длилась проверка.</div>
            </label>
            <label class="form-field full">
              <span class="form-label">Проверку выполнил</span>
              <input class="form-input" name="master" value="Ковалёв Д. С." required>
            </label>
          </div>
          <div class="form-info" style="margin-top:14px">
            ${icon('user')}
            <span>После сохранения заявка будет ждать подтверждения педагога. Заявка закроется только после того, как педагог проверит устройство.</span>
          </div>
        </div>
        <div class="modal-foot">
          <button class="btn btn-ghost" type="button" data-action="close-modal">Отмена</button>
          <button class="btn btn-primary" type="submit">${icon('check')}Зафиксировать результат</button>
        </div>
      </form>
    </div>`);
}

function openConfirmModal(requestId) {
  const request = state.requests.find((item) => item.id === requestId);
  if (!request) return;
  const device = deviceByCode(request.deviceCode);
  openModal(`
    <div class="modal-overlay" data-modal-overlay>
      <form class="modal" id="confirmForm">
        <div class="modal-head">
          <div>
            <div class="modal-kicker">Шаг 4 · подтверждение</div>
            <h2>Результат проверки</h2>
            <p>Заявка № ${escapeHtml(request.id.replace('REQ-', ''))} · ${escapeHtml(device?.name || '')}</p>
          </div>
          <button class="icon-btn" type="button" data-action="close-modal" aria-label="Закрыть">${icon('close')}</button>
        </div>
        <div class="modal-body">
          <input type="hidden" name="request" value="${escapeHtml(request.id)}">
          <div class="form-info" style="margin-bottom:16px">
            ${icon('check-circle')}
            <span><strong>${escapeHtml(request.recheck?.result || 'Работы выполнены.')}</strong><br>Подтвердите, что устройство работает и замечаний нет. Заявка будет закрыта.</span>
          </div>
          <div class="form-grid">
            <label class="form-field full">
              <span class="form-label">Педагог</span>
              <input class="form-input" name="teacher" value="${escapeHtml(request.teacher)}" required>
            </label>
            <label class="form-field full">
              <span class="form-label">Комментарий педагога</span>
              <textarea class="form-textarea" name="comment" placeholder="Например: проверила на занятии, устройство работает, замечаний нет" required data-autofocus></textarea>
            </label>
          </div>
          <label class="checkbox-row" style="margin-top:12px">
            <input type="checkbox" name="confirm" value="yes" required>
            <span>Подтверждаю, что проверил(а) устройство: проблема решена, замечаний нет.</span>
          </label>
        </div>
        <div class="modal-foot">
          <button class="btn btn-ghost" type="button" data-action="close-modal">Отмена</button>
          <button class="btn btn-primary" type="submit">${icon('check')}Подтвердить и закрыть</button>
        </div>
      </form>
    </div>`);
}

/* ---------- search ---------- */

function searchDevices(query) {
  const normalized = query.trim().toLowerCase().replace(/ё/g, 'е');
  if (!normalized) {
    return state.devices
      .filter((device) => device.status !== 'online')
      .slice(0, 6);
  }
  return state.devices
    .filter((device) => {
      const haystack = [
        device.code, device.name, device.model, device.room, device.roomName,
        device.teacher, device.inventory, device.serial
      ].join(' ').toLowerCase().replace(/ё/g, 'е');
      return normalized.split(/\s+/).every((word) => haystack.includes(word));
    })
    .slice(0, 8);
}

function searchResultsHtml(query) {
  const devices = searchDevices(query);
  if (!devices.length) {
    return `<div class="search-empty">Ничего не найдено.<br>Попробуйте номер кабинета, код устройства или модель.</div>`;
  }
  return `
    <div class="search-group-label">${query.trim() ? 'Найденные устройства' : 'Требуют внимания'}</div>
    ${devices.map((device) => `
      <button class="search-result" data-device="${escapeHtml(device.code)}">
        ${typeIcon(device)}
        <span class="search-result-copy">
          <strong>${escapeHtml(device.name)}</strong>
          <span>${escapeHtml(device.code)} · каб. ${escapeHtml(device.room)} · ${escapeHtml(device.teacher)}</span>
        </span>
        ${devicePill(device)}
        ${icon('chevron-right')}
      </button>`).join('')}`;
}

function updateSearchResults(query) {
  const container = document.getElementById('searchResults');
  if (container) container.innerHTML = searchResultsHtml(query);
}

function openSearchModal() {
  openModal(`
    <div class="modal-overlay search-overlay" data-modal-overlay>
      <div class="modal search-modal" role="dialog" aria-modal="true" aria-label="Поиск техники">
        <div class="search-box">
          ${icon('search')}
          <input id="globalSearchInput" type="search" placeholder="Код, модель, кабинет или педагог" autocomplete="off" data-autofocus>
          <button class="search-esc" type="button" data-action="close-modal">Esc</button>
        </div>
        <div class="search-results" id="searchResults">${searchResultsHtml('')}</div>
        <div class="search-footer">
          <span><kbd>Ctrl</kbd><kbd>K</kbd> открыть поиск</span>
          <span><kbd>Esc</kbd> закрыть</span>
        </div>
      </div>
    </div>`);
}
