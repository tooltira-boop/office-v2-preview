// Cầu nối phía cảnh 3D v2 khi được nhúng trong iframe cùng origin (?embed=1).
// Không dùng innerHTML với dữ liệu bot, không hiển thị teamId, không gọi mạng.
const CHANNEL = 'tiraai-office-v2-bridge';
const ROOM_MSG = 'tiraai:office-room';

const STATUS_LABEL = {
  working: 'Đang làm việc',
  ready: 'Sẵn sàng',
  idle: 'Nghỉ',
  meeting: 'Đang họp',
  waiting_approval: 'Chờ duyệt',
  offline: 'Ngoại tuyến',
  error: 'Lỗi',
  unknown: 'Chưa rõ',
};

const STATUS_COLOR = {
  working: '#10B981',
  ready: '#0EA5E9',
  idle: '#94A3B8',
  meeting: '#8B5CF6',
  waiting_approval: '#F59E0B',
  offline: '#64748B',
  error: '#EF4444',
  unknown: '#94A3B8',
};

const EMERGENCY_TITLE = {
  idle: 'Dừng khẩn cấp (hệ thống đang mở)',
  pending: 'Đang gửi lệnh dừng khẩn cấp...',
  active: 'Đã dừng khẩn cấp',
  failed: 'Dừng khẩn cấp chưa trọn, bấm để thử lại',
  unknown: 'Chưa rõ trạng thái dừng khẩn cấp',
};

function isRecord(v) {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function initSceneBridge(ctx) {
  const { THREE, camera, renderer, CARDS, presets, menu, goPreset, setOnPreset, stopBtn } = ctx;
  const origin = window.location.origin;
  const parentWin = window.parent;
  const canPost = parentWin && parentWin !== window && origin && origin !== 'null';

  const postBridge = message => {
    if (!canPost) return;
    parentWin.postMessage({ channel: CHANNEL, message }, origin);
  };

  const postRoom = room => {
    if (!canPost) return;
    parentWin.postMessage({ type: ROOM_MSG, room }, origin);
  };

  // Thêm góc nhìn riêng cho Phòng Tài chính để nút Sổ tay chỉ mở đúng phòng này, không mở cho cả cụm c4.
  if (presets && menu && !presets.finance) {
    presets.finance = { label: 'Phòng Tài chính', box: [-10.1, 45.7, -3.5, 52.1] };
    const btn = document.createElement('button');
    btn.textContent = presets.finance.label;
    btn.dataset.k = 'finance';
    btn.onclick = () => {
      goPreset('finance');
      menu.classList.remove('open');
    };
    const c4Btn = menu.querySelector('button[data-k="c4"]');
    if (c4Btn && c4Btn.nextSibling) menu.insertBefore(btn, c4Btn.nextSibling);
    else menu.appendChild(btn);
  }
  if (typeof setOnPreset === 'function') {
    setOnPreset(key => {
      postRoom(key === 'finance' ? 'finance' : null);
    });
  }

  // Ẩn nhãn dữ liệu mẫu trên HUD và thêm nhãn phụ khi dư bot.
  const subEl = document.querySelector('#title small');
  if (subEl) subEl.textContent = 'Đang kết nối dữ liệu văn phòng...';

  const hud = document.getElementById('hud');
  const overflowEl = document.createElement('div');
  overflowEl.className = 'panel';
  overflowEl.style.cssText = 'display:none;padding:4px 9px;font-size:10px;font-weight:700;color:#0F172A;';
  if (hud) hud.appendChild(overflowEl);

  // Nút dừng trong cảnh gọi dừng khẩn cấp thật qua cầu nối thay vì chỉ dừng hoạt ảnh.
  if (stopBtn) {
    stopBtn.onclick = e => {
      e.preventDefault();
      e.stopPropagation();
      postBridge({ type: 'requestEmergencyStop' });
    };
  }

  // Chế độ nhúng: ẩn toàn bộ bot mẫu ngay từ đầu.
  const slotToBotId = new Map();
  let currentData = null;
  let selectedBotId = null;
  let sessionState = 'locked';
  let privacyOn = false;

  const clearSlot = slot => {
    slot.hidden = true;
    slot.b.root.visible = false;
    slot.el.style.display = 'none';
    slot.el.textContent = '';
    slot.dot.style.display = 'none';
    slot.dot.onclick = null;
    slotToBotId.delete(slot);
  };

  const clearAll = reasonText => {
    currentData = null;
    selectedBotId = null;
    for (const slot of CARDS) clearSlot(slot);
    overflowEl.style.display = 'none';
    overflowEl.textContent = '';
    if (subEl && reasonText) subEl.textContent = reasonText;
  };

  // Chọn thứ tự chỗ có sẵn: ưu tiên chỗ Bot Tổng cho masterBot, sau đó chỗ làm việc trước chỗ ngủ.
  const masterSlotIndex = CARDS.findIndex(c => c.name === 'tira bot tele');
  const workIndices = [];
  const sleepIndices = [];
  for (let i = 0; i < CARDS.length; i += 1) {
    if (i === masterSlotIndex) continue;
    if (CARDS[i].sleep) sleepIndices.push(i);
    else workIndices.push(i);
  }
  const orderedIndices = masterSlotIndex >= 0
    ? [masterSlotIndex, ...workIndices, ...sleepIndices]
    : [...workIndices, ...sleepIndices];

  const renderCard = (slot, bot, platformName) => {
    const isSelected = selectedBotId !== null && selectedBotId === bot.id;
    const isSleeping = bot.status === 'idle' || bot.status === 'offline';
    const dotColor = STATUS_COLOR[bot.status] || STATUS_COLOR.unknown;

    slot.el.textContent = '';
    const card = document.createElement('div');
    card.className = 'simcard' + (isSleeping ? ' sleep' : '');
    card.style.position = 'relative';
    card.style.pointerEvents = 'auto';
    card.style.cursor = 'pointer';
    card.dataset.botId = bot.id;
    if (isSelected) {
      card.style.borderColor = '#0284C7';
      card.style.boxShadow = '0 0 0 2px rgba(14,165,233,0.45), 0 2px 6px rgba(15,23,42,0.22)';
    }
    card.onclick = e => {
      e.stopPropagation();
      postBridge({ type: 'selectBot', botId: bot.id });
    };

    const r1 = document.createElement('div');
    r1.className = 'r1';
    const dot = document.createElement('span');
    dot.className = 'dot';
    dot.style.background = dotColor;
    const nameEl = document.createElement('b');
    nameEl.textContent = (bot.isMaster ? '👑 ' : '') + bot.name;
    r1.appendChild(dot);
    r1.appendChild(nameEl);

    if (platformName) {
      const pill = document.createElement('span');
      pill.className = 'pill';
      pill.textContent = platformName;
      if (bot.color && /^#[0-9a-fA-F]{6}$/.test(bot.color)) pill.style.background = bot.color;
      r1.appendChild(pill);
    }
    card.appendChild(r1);

    const st = document.createElement('span');
    st.className = 'st';
    const statusText = STATUS_LABEL[bot.status] || STATUS_LABEL.unknown;
    if (bot.currentTask) {
      const shortTask = bot.currentTask.length > 28 ? bot.currentTask.slice(0, 28) + '...' : bot.currentTask;
      st.textContent = statusText + ' · ' + shortTask;
    } else {
      st.textContent = statusText;
    }
    st.style.color = isSleeping ? '#64748B' : dotColor;
    card.appendChild(st);

    slot.el.appendChild(card);

    slot.dot.className = 'cdot' + (isSleeping ? ' sleep' : '');
    slot.dot.style.background = dotColor;
    slot.dot.style.pointerEvents = 'auto';
    slot.dot.style.cursor = 'pointer';
    slot.dot.onclick = e => {
      e.stopPropagation();
      postBridge({ type: 'selectBot', botId: bot.id });
    };
  };

  const renderData = data => {
    if (!data || sessionState === 'locked') {
      clearAll(sessionState === 'locked' ? 'Phiên đang khóa' : 'Chưa có dữ liệu bot');
      return;
    }
    currentData = data;
    const platformMap = new Map();
    for (const p of data.platforms || []) {
      if (p && typeof p.id === 'string') platformMap.set(p.id, typeof p.name === 'string' && p.name ? p.name : p.id);
    }

    const bots = Array.isArray(data.bots) ? [...data.bots] : [];
    // Đưa Bot Tổng lên đầu để vào chỗ Giám đốc nếu có.
    bots.sort((a, b) => (a.isMaster === b.isMaster ? 0 : a.isMaster ? -1 : 1));

    for (const slot of CARDS) clearSlot(slot);

    const limit = Math.min(bots.length, orderedIndices.length);
    for (let i = 0; i < limit; i += 1) {
      const slot = CARDS[orderedIndices[i]];
      const bot = bots[i];
      slot.hidden = false;
      slot.b.root.visible = true;
      slotToBotId.set(slot, bot.id);
      const pName = bot.platformId ? (platformMap.get(bot.platformId) || bot.platformId) : '';
      renderCard(slot, bot, pName);
    }

    const extra = bots.length - limit;
    if (extra > 0) {
      overflowEl.textContent = '+' + String(extra) + ' bot khác';
      overflowEl.style.display = 'block';
    } else {
      overflowEl.style.display = 'none';
      overflowEl.textContent = '';
    }

    if (subEl) {
      const syncText = data.sync === 'stale' ? 'Mất kết nối trực tiếp (dữ liệu tạm)' : (data.sync === 'empty' ? 'Chưa có bot nào' : String(bots.length) + ' bot trực tiếp');
      subEl.textContent = privacyOn ? syncText + ' · Riêng tư' : syncText;
    }
  };

  const applyEmergencyUi = status => {
    if (!stopBtn) return;
    stopBtn.title = EMERGENCY_TITLE[status] || EMERGENCY_TITLE.unknown;
    stopBtn.setAttribute('aria-label', stopBtn.title);
    stopBtn.classList.toggle('off', status === 'idle' || status === 'unknown');
    if (status === 'pending') stopBtn.style.background = '#D97706';
    else if (status === 'active') stopBtn.style.background = '#DC2626';
    else if (status === 'failed') stopBtn.style.background = '#991B1B';
    else stopBtn.style.background = '';
  };

  // Chạm bot 3D để gửi selectBot.
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downX = 0;
  let downY = 0;
  renderer.domElement.addEventListener('pointerdown', e => {
    downX = e.clientX;
    downY = e.clientY;
  });
  renderer.domElement.addEventListener('pointerup', e => {
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
    if (slotToBotId.size === 0) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const targets = [];
    for (const slot of slotToBotId.keys()) targets.push(slot.b.root);
    const hits = raycaster.intersectObjects(targets, true);
    if (hits.length === 0) return;
    let obj = hits[0].object;
    while (obj) {
      for (const [slot, botId] of slotToBotId.entries()) {
        if (slot.b.root === obj) {
          postBridge({ type: 'selectBot', botId });
          return;
        }
      }
      obj = obj.parent;
    }
  });

  window.addEventListener('message', event => {
    if (event.origin !== origin || event.source !== parentWin) return;
    const payload = event.data;
    if (!isRecord(payload) || payload.channel !== CHANNEL || !isRecord(payload.message)) return;
    const msg = payload.message;
    if (msg.type === 'session') {
      sessionState = msg.state === 'unlocked' ? 'unlocked' : 'locked';
      if (sessionState === 'locked') clearAll('Phiên đang khóa');
    } else if (msg.type === 'privacy') {
      privacyOn = msg.enabled === true;
      if (currentData) renderData(currentData);
    } else if (msg.type === 'emergencyStop') {
      applyEmergencyUi(msg.status);
    } else if (msg.type === 'selection') {
      selectedBotId = typeof msg.botId === 'string' ? msg.botId : null;
      if (currentData) renderData(currentData);
    } else if (msg.type === 'data') {
      if (msg.data === null) clearAll(sessionState === 'locked' ? 'Phiên đang khóa' : 'Chưa có dữ liệu bot');
      else renderData(msg.data);
    }
  });

  clearAll('Đang chờ dữ liệu văn phòng...');
  postBridge({ type: 'ready' });
}
