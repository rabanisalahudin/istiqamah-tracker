/* Istiqamah — Daily, Weekly & Yearly Tracker (Offline-first Android PWA) */
(() => {
  'use strict';

  const STORAGE_KEYS = {
    items: 'istiqamah_items_v1',
    logs: 'istiqamah_logs_v1',
    settings: 'istiqamah_settings_v1',
    queue: 'istiqamah_sync_queue_v1'
  };

  const DEFAULT_ITEMS = [
    { id: 'pull_up', name: 'Pull Up', icon: '💪', color: '#10b981', mode: 'cumulative', unit: 'reps', target: 50, stepButtons: [5, 10, 20], active: true, sortOrder: 1, frequency: 'daily' },
    { id: 'bumping', name: 'Bumping', icon: '🔥', color: '#f59e0b', mode: 'cumulative', unit: 'reps', target: 100, stepButtons: [10, 20, 30], active: true, sortOrder: 2, frequency: 'daily' },
    { id: 'sit_up', name: 'Sit Up', icon: '⚡', color: '#3b82f6', mode: 'cumulative', unit: 'reps', target: 100, stepButtons: [10, 20, 30], active: true, sortOrder: 3, frequency: 'daily' },
    { id: 'daily_steps', name: 'Daily Steps', icon: '👟', color: '#8b5cf6', mode: 'cumulative', unit: 'steps', target: 8000, stepButtons: [500, 1000, 2000], active: true, sortOrder: 4, frequency: 'daily' },
    { id: 'page_quran', name: 'Page Quran', icon: '📖', color: '#06b6d4', mode: 'cumulative', unit: 'm/s', target: 4, stepButtons: [1, 2, 4], active: true, sortOrder: 5, frequency: 'daily' },
    { id: 'berat', name: 'Berat Badan', icon: '⚖️', color: '#ec4899', mode: 'measurement', unit: 'kg', target: 70, stepButtons: [-0.5, -0.1, 0.1, 0.5], active: true, sortOrder: 6, frequency: 'daily' }
  ];

  const WEEKLY_STARTERS = [
    { name: 'Lari / Jogging', icon: '🏃', color: '#3b82f6', mode: 'cumulative', unit: 'km', target: 15, stepButtons: [1, 3, 5], frequency: 'weekly' },
    { name: 'Puasa Sunat', icon: '🕌', color: '#10b981', mode: 'cumulative', unit: 'hari', target: 2, stepButtons: [1], frequency: 'weekly' },
    { name: 'Senaman Berat', icon: '🏋️', color: '#f59e0b', mode: 'cumulative', unit: 'sesi', target: 3, stepButtons: [1], frequency: 'weekly' }
  ];

  const YEARLY_STARTERS = [
    { name: 'Khatam Quran', icon: '📖', color: '#06b6d4', mode: 'cumulative', unit: 'kali', target: 1, stepButtons: [1], frequency: 'yearly' },
    { name: 'Pull Up Tahunan', icon: '💪', color: '#10b981', mode: 'cumulative', unit: 'reps', target: 10000, stepButtons: [50, 100, 500], frequency: 'yearly' },
    { name: 'Steps Tahunan', icon: '👟', color: '#8b5cf6', mode: 'cumulative', unit: 'steps', target: 2500000, stepButtons: [5000, 10000, 50000], frequency: 'yearly' }
  ];

  const EMOJI_CHOICES = [
    '💪', '🔥', '⚡', '👟', '📖', '⚖️',
    '🏃', '🚴', '💧', '🧘', '🤲', '🕌',
    '🎯', '🏋️', '🥗', '😴', '🧠', '⭐'
  ];

  const COLOR_CHOICES = [
    '#10b981', '#06b6d4', '#3b82f6', '#8b5cf6',
    '#ec4899', '#f59e0b', '#ef4444', '#14b8a6'
  ];

  const MOTIVATION_QUOTES = [
    'Amalan yang paling disukai Allah ialah yang berterusan walaupun sedikit.',
    'Disiplin mengalahkan motivasi apabila hari terasa berat.',
    'Satu rep hari ini lebih baik daripada seribu rancangan esok.',
    'Badan sihat, hati tenang, bacaan terjaga — teruskan istiqamah!',
    'Jangan putus rantai streak anda. Cukup mulakan langkah pertama.',
    'Kejayaan besar hanyalah gabungan usaha kecil yang diulang setiap hari.',
    'Jaga solat, jaga Quran, jaga tubuh — semuanya amanah.',
    'Fokus pada hari ini. 1% lebih baik setiap hari.',
    'Letih itu sementara, tapi bangga kerana konsisten itu kekal.',
    'Mulakan walau cuma 5 pull up atau 1 muka surat. Momentum akan menyusul.',
    'Anda tidak perlu sempurna untuk maju, anda cuma perlu terus hadir.',
    'Tiada jalan pintas untuk kuat — konsistensi adalah rahsia sebenar.',
    'Rehat seketika jika penat, jangan berhenti terus.',
    'Setiap langkah & setiap ayat yang dibaca tidak pernah sia-sia.',
    'Hari ini adalah pelaburan untuk versi diri anda yang lebih kuat.'
  ];

  const MONTHS_MS = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
  const DAYS_MS = ['Ahd', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab'];
  const DAYS_MON_FIRST = ['Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab', 'Ahd'];

  // Local calendar date helpers (NEVER use toISOString() which shifts dates in UTC+8)
  function toLocalDateStr(dateObj) {
    const d = dateObj || new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function parseLocalDate(dateStr) {
    const [y, m, d] = String(dateStr).split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
  }

  function shiftDateStr(dateStr, deltaDays) {
    const d = parseLocalDate(dateStr);
    d.setDate(d.getDate() + deltaDays);
    return toLocalDateStr(d);
  }

  function isLeapYear(y) {
    return (y % 4 === 0 && y % 100 !== 0) || (y % 400 === 0);
  }

  function getDaysInYear(y) {
    return isLeapYear(Number(y)) ? 366 : 365;
  }

  function getDaysInMonth(y, monthIdx) {
    return new Date(Number(y), monthIdx + 1, 0).getDate();
  }

  // Exact local-timezone ISO-8601 week helpers (Monday=0..Sunday=6)
  function getIsoWeekInfo(dateObj) {
    const d = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
    const dayMon0 = (d.getDay() + 6) % 7; // Mon=0 ... Sun=6
    const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - dayMon0);
    const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);

    // Thursday in current week determines ISO year
    const thursday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 3);
    const isoYear = thursday.getFullYear();

    // First Thursday of isoYear is always in Week 1
    const jan4 = new Date(isoYear, 0, 4);
    const jan4DayMon0 = (jan4.getDay() + 6) % 7;
    const week1Monday = new Date(isoYear, 0, 4 - jan4DayMon0);

    const diffMs = Date.UTC(monday.getFullYear(), monday.getMonth(), monday.getDate()) -
                   Date.UTC(week1Monday.getFullYear(), week1Monday.getMonth(), week1Monday.getDate());
    const weekNum = Math.round(diffMs / 604800000) + 1;
    const key = `${isoYear}-W${String(weekNum).padStart(2, '0')}`;
    return { key, isoYear, weekNum, monday, sunday };
  }

  function parseIsoWeekKey(weekKey) {
    const m = /^(\d{4})-W(\d{2})$/.exec(String(weekKey || '').trim());
    if (!m) {
      const info = getIsoWeekInfo(new Date());
      const dates = [];
      for (let i = 0; i < 7; i++) {
        const dt = new Date(info.monday.getFullYear(), info.monday.getMonth(), info.monday.getDate() + i);
        dates.push(toLocalDateStr(dt));
      }
      return { ...info, dates };
    }
    const isoYear = Number(m[1]);
    const weekNum = Number(m[2]);
    const jan4 = new Date(isoYear, 0, 4);
    const jan4DayMon0 = (jan4.getDay() + 6) % 7;
    const monday = new Date(isoYear, 0, 4 - jan4DayMon0 + (weekNum - 1) * 7);
    const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
    const dates = [];
    for (let i = 0; i < 7; i++) {
      const dt = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
      dates.push(toLocalDateStr(dt));
    }
    return { key: `${isoYear}-W${String(weekNum).padStart(2, '0')}`, isoYear, weekNum, monday, sunday, dates };
  }

  function shiftWeekKey(weekKey, deltaWeeks) {
    const parsed = parseIsoWeekKey(weekKey);
    const nextMon = new Date(parsed.monday.getFullYear(), parsed.monday.getMonth(), parsed.monday.getDate() + deltaWeeks * 7);
    return getIsoWeekInfo(nextMon).key;
  }

  function formatDisplayDate(dateStr) {
    const today = toLocalDateStr(new Date());
    const yesterday = shiftDateStr(today, -1);
    const d = parseLocalDate(dateStr);
    const short = `${d.getDate()} ${MONTHS_MS[d.getMonth()]}`;
    if (dateStr === today) return `Hari Ini • ${short}`;
    if (dateStr === yesterday) return `Semalam • ${short}`;
    return `${DAYS_MS[d.getDay()]} • ${short}`;
  }

  function formatWeekDisplay(weekKey) {
    const curWeek = getIsoWeekInfo(new Date()).key;
    const info = parseIsoWeekKey(weekKey);
    const m1 = MONTHS_MS[info.monday.getMonth()];
    const m2 = MONTHS_MS[info.sunday.getMonth()];
    const rangeStr = m1 === m2
      ? `${info.monday.getDate()}–${info.sunday.getDate()} ${m1}`
      : `${info.monday.getDate()} ${m1}–${info.sunday.getDate()} ${m2}`;
    if (weekKey === curWeek) return `Minggu Ini • ${rangeStr}`;
    if (weekKey === shiftWeekKey(curWeek, -1)) return `Minggu Lepas • ${rangeStr}`;
    return `Minggu ${info.weekNum} • ${rangeStr}`;
  }

  function formatNumber(n) {
    if (n === null || typeof n === 'undefined' || isNaN(n)) return '0';
    const rounded = Math.round(Number(n) * 100) / 100;
    return rounded.toLocaleString('en-MY', { maximumFractionDigits: 2 });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function slugifyId(name) {
    const base = String(name || 'item')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 20) || 'item';
    return `${base}_${Date.now().toString(36).slice(-4)}`;
  }

  function normalizeFreq(val) {
    const f = String(val || 'daily').toLowerCase().trim();
    if (f === 'weekly' || f === 'yearly') return f;
    return 'daily';
  }

  function freqLabel(freq) {
    if (freq === 'weekly') return 'Mingguan';
    if (freq === 'yearly') return 'Tahunan';
    return 'Harian';
  }

  // State
  const state = {
    items: [],
    logs: {},
    settings: {
      scriptUrl: '',
      scriptToken: 'istiqamah2026',
      darkMode: true,
      celebration: true,
      lastSyncAt: ''
    },
    queue: {
      itemsDirty: false,
      logs: {} // key `${periodKey}||${itemId}` => entry
    },
    activeScope: 'daily', // daily | weekly | yearly
    selectedDate: toLocalDateStr(new Date()),
    selectedWeek: getIsoWeekInfo(new Date()).key,
    selectedYear: String(new Date().getFullYear()),
    activeTab: 'today',
    progressItemId: '',
    syncStatus: 'local', // local | synced | pending | syncing | offline | error
    syncMessage: 'Belum disambung ke Google Sheets (data disimpan lokal di phone).',
    valueModal: { itemId: null, periodKey: null, mode: 'set' },
    itemModal: { icon: '💪', color: '#10b981' }
  };

  let syncTimer = null;
  let isSyncing = false;

  // Storage helpers
  function loadState() {
    try {
      const savedItems = JSON.parse(localStorage.getItem(STORAGE_KEYS.items) || 'null');
      state.items = Array.isArray(savedItems) && savedItems.length > 0
        ? savedItems.map((it, idx) => normalizeItem(it, idx))
        : DEFAULT_ITEMS.map((it) => ({ ...it, stepButtons: [...it.stepButtons] }));
    } catch (_) {
      state.items = DEFAULT_ITEMS.map((it) => ({ ...it, stepButtons: [...it.stepButtons] }));
    }

    try {
      const savedLogs = JSON.parse(localStorage.getItem(STORAGE_KEYS.logs) || '{}');
      state.logs = savedLogs && typeof savedLogs === 'object' ? savedLogs : {};
    } catch (_) {
      state.logs = {};
    }

    try {
      const savedSettings = JSON.parse(localStorage.getItem(STORAGE_KEYS.settings) || '{}');
      if (savedSettings && typeof savedSettings === 'object') {
        state.settings = { ...state.settings, ...savedSettings };
      }
    } catch (_) {}

    try {
      const savedQueue = JSON.parse(localStorage.getItem(STORAGE_KEYS.queue) || 'null');
      if (savedQueue && typeof savedQueue === 'object') {
        state.queue = {
          itemsDirty: Boolean(savedQueue.itemsDirty),
          logs: savedQueue.logs && typeof savedQueue.logs === 'object' ? savedQueue.logs : {}
        };
      }
    } catch (_) {}

    const activeDaily = getActiveItems('daily');
    if (activeDaily.length > 0) state.progressItemId = activeDaily[0].id;
  }

  function normalizeItem(it, idx) {
    const mode = it.mode === 'measurement' ? 'measurement' : 'cumulative';
    const frequency = normalizeFreq(it.frequency);
    const steps = Array.isArray(it.stepButtons)
      ? it.stepButtons.map(Number).filter((n) => !isNaN(n) && n !== 0)
      : String(it.stepButtons || '')
          .split(',')
          .map((s) => Number(s.trim()))
          .filter((n) => !isNaN(n) && n !== 0);
    return {
      id: String(it.id || slugifyId(it.name)),
      name: String(it.name || 'Item'),
      icon: String(it.icon || '🎯'),
      color: String(it.color || '#10b981'),
      mode,
      unit: String(it.unit || ''),
      target: Number(it.target) || 0,
      stepButtons: steps.length > 0 ? steps : (mode === 'measurement' ? [-0.5, -0.1, 0.1, 0.5] : [1, 5, 10]),
      active: it.active !== false,
      sortOrder: Number(it.sortOrder) || (idx + 1),
      frequency
    };
  }

  function saveItemsLocal() {
    localStorage.setItem(STORAGE_KEYS.items, JSON.stringify(state.items));
  }

  function saveLogsLocal() {
    localStorage.setItem(STORAGE_KEYS.logs, JSON.stringify(state.logs));
  }

  function saveSettingsLocal() {
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(state.settings));
  }

  function saveQueueLocal() {
    localStorage.setItem(STORAGE_KEYS.queue, JSON.stringify(state.queue));
  }

  function getActiveItems(freq) {
    return state.items
      .filter((it) => it.active !== false && (!freq || normalizeFreq(it.frequency) === freq))
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
  }

  function getItemById(id) {
    return state.items.find((it) => it.id === id) || null;
  }

  function getPeriodKeyForItem(item) {
    const f = normalizeFreq(item && item.frequency);
    if (f === 'weekly') return state.selectedWeek;
    if (f === 'yearly') return state.selectedYear;
    return state.selectedDate;
  }

  function getLogEntry(periodKey, itemId) {
    return state.logs[periodKey] && state.logs[periodKey][itemId]
      ? state.logs[periodKey][itemId]
      : null;
  }

  function getLogValue(periodKey, itemId) {
    const entry = getLogEntry(periodKey, itemId);
    if (!entry || entry.value === '' || entry.value === null || typeof entry.value === 'undefined') {
      return null;
    }
    const num = Number(entry.value);
    return isNaN(num) ? null : num;
  }

  function getLatestMeasurementBefore(itemId, dateStr, includeCurrent) {
    const dates = Object.keys(state.logs)
      .filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k))
      .sort()
      .reverse();
    for (let i = 0; i < dates.length; i++) {
      const d = dates[i];
      if (includeCurrent ? d > dateStr : d >= dateStr) continue;
      const v = getLogValue(d, itemId);
      if (v !== null && v > 0) return { date: d, value: v };
    }
    return null;
  }

  function isMetTarget(item, value) {
    if (value === null || typeof value === 'undefined' || isNaN(value)) return false;
    if (item.mode === 'measurement') return value > 0;
    if (item.target <= 0) return value > 0;
    return value >= item.target;
  }

  // Daily completion evaluates ONLY active daily items
  function getDayCompletion(dateStr) {
    const active = getActiveItems('daily');
    const total = active.length;
    if (total === 0) return { completed: 0, total: 0, pct: 0 };
    let completed = 0;
    for (const item of active) {
      const val = getLogValue(dateStr, item.id);
      if (isMetTarget(item, val)) completed++;
    }
    return {
      completed,
      total,
      pct: Math.round((completed / total) * 100)
    };
  }

  // Weekly completion combines active weekly items (and falls back to daily weekly targets if none)
  function getPeriodItemsCompletion(freq, periodKey) {
    const items = getActiveItems(freq);
    const total = items.length;
    if (total === 0) return { completed: 0, total: 0, pct: 0 };
    let completed = 0;
    for (const item of items) {
      if (isMetTarget(item, getLogValue(periodKey, item.id))) completed++;
    }
    return { completed, total, pct: Math.round((completed / total) * 100) };
  }

  // Streak calculation (daily items only)
  function calculateStreaks() {
    const today = toLocalDateStr(new Date());
    const active = getActiveItems('daily');
    if (active.length === 0) return { current: 0, best: 0 };

    const isGoodDay = (d) => getDayCompletion(d).pct >= 50;

    let current = 0;
    let cursor = today;
    if (!isGoodDay(today)) {
      cursor = shiftDateStr(today, -1);
    }
    for (let i = 0; i < 366; i++) {
      if (isGoodDay(cursor)) {
        current++;
        cursor = shiftDateStr(cursor, -1);
      } else {
        break;
      }
    }

    const allDates = Object.keys(state.logs).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k));
    if (!allDates.includes(today)) allDates.push(today);
    allDates.sort();

    let best = current;
    let run = 0;
    let prev = null;
    for (const d of allDates) {
      if (isGoodDay(d)) {
        if (prev && shiftDateStr(prev, 1) === d) run++;
        else run = 1;
        if (run > best) best = run;
        prev = d;
      } else {
        run = 0;
        prev = null;
      }
    }

    return { current, best };
  }

  function getMotivationBanner(pct, completed, total) {
    if (total === 0) return { title: 'Tambah item pertama anda!', sub: 'Tekan "+ Tambah Item" untuk mula.' };
    if (pct === 0) return { title: 'Jom mulakan hari ini!', sub: 'Mulakan satu item kecil dulu untuk bina momentum.' };
    if (pct < 40) return { title: 'Permulaan yang padu!', sub: `${completed}/${total} selesai — teruskan langkah demi langkah.` };
    if (pct < 75) return { title: 'Separuh jalan sudah lepas!', sub: 'Mantap! Jangan berhenti sekarang, sikit lagi nak meletup.' };
    if (pct < 100) return { title: 'Sikit lagi nak 100%!', sub: `Tinggal ${total - completed} item sahaja lagi untuk hari sempurna!` };
    return { title: 'Alhamdulillah, 100% SEMPURNA!', sub: 'Semua target harian tercapai. Rehat & bangga dengan diri!' };
  }

  function getQuoteForDate(dateStr) {
    const d = parseLocalDate(dateStr);
    const dayIdx = Math.floor(d.getTime() / 86400000);
    return MOTIVATION_QUOTES[Math.abs(dayIdx) % MOTIVATION_QUOTES.length];
  }

  // Celebrations (vibration + lightweight canvas confetti)
  const confetti = { particles: [], rafId: null };

  function celebrate(big = false) {
    if (!state.settings.celebration) return;
    if (navigator.vibrate) {
      try {
        navigator.vibrate(big ? [30, 50, 30, 50, 60] : [20, 40, 20]);
      } catch (_) {}
    }
    launchConfetti(big ? 110 : 48);
  }

  function launchConfetti(count) {
    const canvas = document.getElementById('confetti-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width = window.innerWidth;
    const h = canvas.height = window.innerHeight;
    const colors = ['#10b981', '#06b6d4', '#3b82f6', '#f59e0b', '#ec4899', '#fbbf24'];

    for (let i = 0; i < count; i++) {
      confetti.particles.push({
        x: w * 0.5 + (Math.random() - 0.5) * (w * 0.5),
        y: h * 0.25 + (Math.random() - 0.5) * 80,
        vx: (Math.random() - 0.5) * 9,
        vy: -Math.random() * 8 - 3,
        size: Math.random() * 7 + 4,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        alpha: 1
      });
    }

    if (confetti.rafId) return;
    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      confetti.particles = confetti.particles.filter((p) => p.alpha > 0.03 && p.y < canvas.height + 30);
      for (const p of confetti.particles) {
        p.vy += 0.24;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        p.alpha -= 0.012;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      }
      if (confetti.particles.length > 0) {
        confetti.rafId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        confetti.rafId = null;
      }
    };
    confetti.rafId = requestAnimationFrame(tick);
  }

  // Toast
  function showToast(msg, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, 2600);
  }

  // Theme
  function applyTheme() {
    const mode = state.settings.darkMode ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', mode);
    const meta = document.getElementById('theme-color-meta');
    if (meta) meta.setAttribute('content', mode === 'dark' ? '#0B1120' : '#FFFFFF');
    const toggle = document.getElementById('toggle-dark-mode');
    if (toggle) toggle.checked = Boolean(state.settings.darkMode);
    const celToggle = document.getElementById('toggle-celebration');
    if (celToggle) celToggle.checked = Boolean(state.settings.celebration);
  }

  // Mutate Logs (supports daily YYYY-MM-DD, weekly YYYY-Www, yearly YYYY)
  function updateLogValue(itemId, newValue, explicitPeriodKey) {
    const item = getItemById(itemId);
    if (!item) return;

    const periodKey = explicitPeriodKey || getPeriodKeyForItem(item);
    const freq = normalizeFreq(item.frequency);
    const prevCompletion = getPeriodItemsCompletion(freq, periodKey);
    const prevVal = getLogValue(periodKey, itemId);
    const wasMet = isMetTarget(item, prevVal);

    const rounded = Math.round(Number(newValue) * 100) / 100;
    const finalVal = Math.max(0, rounded);
    const updatedAt = new Date().toISOString();

    if (!state.logs[periodKey]) state.logs[periodKey] = {};
    state.logs[periodKey][itemId] = { value: finalVal, updatedAt };
    saveLogsLocal();

    const nowMet = isMetTarget(item, finalVal);
    const nextCompletion = getPeriodItemsCompletion(freq, periodKey);

    if (!wasMet && nowMet) {
      if (nextCompletion.pct === 100 && prevCompletion.pct < 100) {
        celebrate(true);
        const scopeWord = freq === 'weekly' ? 'mingguan' : (freq === 'yearly' ? 'tahunan' : 'harian');
        showToast(`Alhamdulillah! Semua target ${scopeWord} selesai!`, 'success');
      } else {
        celebrate(false);
        showToast(`${item.icon} ${item.name} tercapai! Padu!`, 'success');
      }
    }

    state.queue.logs[`${periodKey}||${itemId}`] = {
      date: periodKey,
      periodType: freq,
      itemId: item.id,
      itemName: item.name,
      value: finalVal,
      target: item.target,
      unit: item.unit,
      updatedAt
    };
    saveQueueLocal();

    renderAll();
    scheduleSync();
  }

  function applyDelta(itemId, delta, explicitPeriodKey) {
    const item = getItemById(itemId);
    if (!item) return;
    const periodKey = explicitPeriodKey || getPeriodKeyForItem(item);
    let base = getLogValue(periodKey, itemId);
    if (base === null) {
      if (item.mode === 'measurement') {
        const latest = normalizeFreq(item.frequency) === 'daily'
          ? getLatestMeasurementBefore(itemId, periodKey, false)
          : null;
        base = latest ? latest.value : (item.target || 0);
      } else {
        base = 0;
      }
    }
    updateLogValue(itemId, base + delta, periodKey);
  }

  // Google Sheets Sync Engine (text/plain avoids CORS preflight on Apps Script)
  function updateSyncUI() {
    const pill = document.getElementById('sync-status-btn');
    const txt = document.getElementById('sync-status-text');
    const logTxt = document.getElementById('sync-log-text');
    const icon = document.getElementById('quick-sync-icon');

    const pendingCount = Object.keys(state.queue.logs).length + (state.queue.itemsDirty ? 1 : 0);
    let status = state.syncStatus;
    let label = 'Lokal';

    if (!state.settings.scriptUrl) {
      status = 'local';
      label = 'Lokal';
    } else if (!navigator.onLine) {
      status = 'offline';
      label = pendingCount > 0 ? `Offline (${pendingCount})` : 'Offline';
    } else if (isSyncing) {
      status = 'syncing';
      label = 'Sync...';
    } else if (pendingCount > 0) {
      status = 'pending';
      label = `Pending (${pendingCount})`;
    } else if (status === 'error') {
      label = 'Ralat Sync';
    } else {
      status = 'synced';
      label = 'Synced';
    }

    if (pill) pill.className = `sync-pill ${status}`;
    if (txt) txt.textContent = label;
    if (logTxt) logTxt.textContent = state.syncMessage;
    if (icon) icon.classList.toggle('spin', isSyncing);
  }

  function scheduleSync() {
    updateSyncUI();
    if (!state.settings.scriptUrl || !navigator.onLine) return;
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
      flushSyncQueue(false);
    }, 900);
  }

  async function flushSyncQueue(showFeedback = false) {
    const url = (state.settings.scriptUrl || '').trim();
    if (!url) {
      updateSyncUI();
      return;
    }
    if (!navigator.onLine) {
      state.syncStatus = 'offline';
      state.syncMessage = 'Tiada internet. Perubahan disimpan lokal & akan disync automatik.';
      updateSyncUI();
      return;
    }
    if (isSyncing) return;

    const logKeys = Object.keys(state.queue.logs);
    const needItems = state.queue.itemsDirty;
    if (logKeys.length === 0 && !needItems) {
      state.syncStatus = 'synced';
      if (showFeedback) showToast('Semua data sudah disegerakkan!', 'success');
      updateSyncUI();
      return;
    }

    isSyncing = true;
    state.syncStatus = 'syncing';
    updateSyncUI();

    const payloadLogs = logKeys.map((k) => state.queue.logs[k]);
    const payload = {
      token: state.settings.scriptToken || '',
      action: 'syncBatch',
      items: needItems ? state.items : [],
      logs: payloadLogs
    };

    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        redirect: 'follow',
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!data || !data.ok) {
        throw new Error((data && data.error) || 'Respons tidak sah daripada Apps Script');
      }

      logKeys.forEach((k) => {
        if (state.queue.logs[k] && payload.logs.some((pl) => `${pl.date}||${pl.itemId}` === k && pl.updatedAt === state.queue.logs[k].updatedAt)) {
          delete state.queue.logs[k];
        }
      });
      if (needItems) state.queue.itemsDirty = false;
      saveQueueLocal();

      state.settings.lastSyncAt = data.serverTime || new Date().toLocaleTimeString('ms-MY');
      saveSettingsLocal();
      state.syncStatus = 'synced';
      state.syncMessage = `Berjaya disync ke Google Sheets (${state.settings.lastSyncAt}).`;
      if (showFeedback) showToast('Google Sheets berjaya disync!', 'success');
    } catch (err) {
      state.syncStatus = 'error';
      state.syncMessage = `Ralat sync: ${err.message || err}`;
      if (showFeedback) showToast(`Gagal sync: ${err.message}`, 'error');
    } finally {
      isSyncing = false;
      updateSyncUI();
    }
  }

  async function pullFromSheets(showFeedback = true) {
    const url = (state.settings.scriptUrl || '').trim();
    if (!url) {
      if (showFeedback) showToast('Sila masukkan Web App URL dahulu.', 'error');
      return;
    }
    if (!navigator.onLine) {
      if (showFeedback) showToast('Tiada sambungan internet.', 'error');
      return;
    }

    isSyncing = true;
    state.syncStatus = 'syncing';
    updateSyncUI();

    try {
      const sep = url.includes('?') ? '&' : '?';
      const fullUrl = `${url}${sep}action=bootstrap&token=${encodeURIComponent(state.settings.scriptToken || '')}`;
      const res = await fetch(fullUrl, { method: 'GET', redirect: 'follow' });
      const data = await res.json();
      if (!data || !data.ok) {
        throw new Error((data && data.error) || 'Gagal membaca data dari Google Sheets');
      }

      if (!state.queue.itemsDirty && Array.isArray(data.items) && data.items.length > 0) {
        state.items = data.items.map((it, idx) => normalizeItem(it, idx));
        saveItemsLocal();
        const activeDaily = getActiveItems('daily');
        if (activeDaily.length > 0 && !getItemById(state.progressItemId)) {
          state.progressItemId = activeDaily[0].id;
        }
      }

      const remoteLogs = data.logs && typeof data.logs === 'object' ? data.logs : {};
      Object.keys(remoteLogs).forEach((periodKey) => {
        if (!state.logs[periodKey]) state.logs[periodKey] = {};
        Object.keys(remoteLogs[periodKey]).forEach((itemId) => {
          const queueKey = `${periodKey}||${itemId}`;
          if (!state.queue.logs[queueKey]) {
            state.logs[periodKey][itemId] = remoteLogs[periodKey][itemId];
          }
        });
      });
      saveLogsLocal();

      state.settings.lastSyncAt = data.serverTime || new Date().toLocaleTimeString('ms-MY');
      saveSettingsLocal();
      state.syncStatus = 'synced';
      state.syncMessage = `Data berjaya ditarik dari Sheets (${state.settings.lastSyncAt}).`;
      if (showFeedback) showToast('Data berjaya dimuat turun dari Sheets!', 'success');
      renderAll();
    } catch (err) {
      state.syncStatus = 'error';
      state.syncMessage = `Ralat tarik data: ${err.message || err}`;
      if (showFeedback) showToast(`Gagal tarik data: ${err.message}`, 'error');
    } finally {
      isSyncing = false;
      updateSyncUI();
    }
  }

  // Reusable interactive card renderer for Daily / Weekly / Yearly items
  function renderItemCardHtml(item, periodKey) {
    const val = getLogValue(periodKey, item.id);
    const met = isMetTarget(item, val);
    const freq = normalizeFreq(item.frequency);

    if (item.mode === 'measurement') {
      const prev = freq === 'daily' ? getLatestMeasurementBefore(item.id, periodKey, false) : null;
      const latestAny = val !== null ? { value: val, date: periodKey } : prev;
      let diffHtml = 'Tiada rekod sebelumnya';
      if (val !== null && prev) {
        const delta = Math.round((val - prev.value) * 100) / 100;
        const sign = delta > 0 ? '+' : '';
        diffHtml = `${sign}${formatNumber(delta)} ${escapeHtml(item.unit)} vs rekod lepas (${formatNumber(prev.value)})`;
      } else if (val === null && prev) {
        diffHtml = `Rekod terakhir: ${formatNumber(prev.value)} ${escapeHtml(item.unit)} (${formatDisplayDate(prev.date).replace(' • ', ' ')})`;
      }

      const goalDiffText = (latestAny && item.target > 0)
        ? (() => {
            const g = Math.round((latestAny.value - item.target) * 100) / 100;
            if (g === 0) return 'Tepat pada sasaran!';
            return `${Math.abs(g)} ${escapeHtml(item.unit)} lagi ke sasaran ${formatNumber(item.target)}`;
          })()
        : `Sasaran: ${formatNumber(item.target)} ${escapeHtml(item.unit)}`;

      const barPct = val !== null ? 100 : 0;
      const buttons = item.stepButtons.map((step) => {
        const sign = step > 0 ? '+' : '';
        return `<button type="button" class="step-btn ${step > 0 ? 'positive' : ''}" data-action="step" data-id="${escapeHtml(item.id)}" data-period="${escapeHtml(periodKey)}" data-delta="${step}">${sign}${step}</button>`;
      }).join('');

      return `
        <article class="item-card ${met ? 'done' : ''}" style="--item-color:${escapeHtml(item.color)}">
          <div class="item-card-top">
            <div class="item-identity">
              <div class="item-emoji">${escapeHtml(item.icon)}</div>
              <div>
                <h4 class="item-name">${escapeHtml(item.name)}</h4>
                <span class="item-status-pill ${met ? 'done' : ''}">${met ? '✓ Direkod' : 'Belum direkod'}</span>
              </div>
            </div>
            <div class="item-value-box" data-action="manual" data-id="${escapeHtml(item.id)}" data-period="${escapeHtml(periodKey)}" title="Ketik untuk ubah nilai">
              <span class="item-value-num">${val !== null ? formatNumber(val) : '—'}</span>
              <span class="item-value-target">${escapeHtml(item.unit)} • Sasaran ${formatNumber(item.target)}</span>
            </div>
          </div>
          <div class="item-progress-track">
            <div class="item-progress-fill" style="width:${barPct}%"></div>
          </div>
          <div class="item-meta-line">
            <span>${diffHtml}</span>
            <span>${goalDiffText}</span>
          </div>
          <div class="item-controls">
            ${buttons}
            <button type="button" class="step-btn manual-btn" data-action="manual" data-id="${escapeHtml(item.id)}" data-period="${escapeHtml(periodKey)}">✎ Input</button>
          </div>
        </article>
      `;
    }

    // Cumulative item
    const current = val !== null ? val : 0;
    const target = item.target > 0 ? item.target : 1;
    const pct = Math.min(100, Math.round((current / target) * 100));
    const remaining = Math.max(0, Math.round((item.target - current) * 100) / 100);
    const undoStep = item.stepButtons.length > 0 ? item.stepButtons[0] : 1;

    const buttons = item.stepButtons.map((step) => {
      const sign = step > 0 ? '+' : '';
      return `<button type="button" class="step-btn positive" data-action="step" data-id="${escapeHtml(item.id)}" data-period="${escapeHtml(periodKey)}" data-delta="${step}">${sign}${formatNumber(step)}</button>`;
    }).join('');

    return `
      <article class="item-card ${met ? 'done' : ''}" style="--item-color:${escapeHtml(item.color)}">
        <div class="item-card-top">
          <div class="item-identity">
            <div class="item-emoji">${escapeHtml(item.icon)}</div>
            <div>
              <h4 class="item-name">${escapeHtml(item.name)}</h4>
              <span class="item-status-pill ${met ? 'done' : ''}">${met ? '✓ Tercapai!' : `Baki ${formatNumber(remaining)} ${escapeHtml(item.unit)}`}</span>
            </div>
          </div>
          <div class="item-value-box" data-action="manual" data-id="${escapeHtml(item.id)}" data-period="${escapeHtml(periodKey)}" title="Ketik untuk ubah nilai">
            <span class="item-value-num">${formatNumber(current)}</span>
            <span class="item-value-target">/ ${formatNumber(item.target)} ${escapeHtml(item.unit)}</span>
          </div>
        </div>
        <div class="item-progress-track">
          <div class="item-progress-fill" style="width:${pct}%"></div>
        </div>
        <div class="item-controls">
          ${buttons}
          <button type="button" class="step-btn subtle" data-action="step" data-id="${escapeHtml(item.id)}" data-period="${escapeHtml(periodKey)}" data-delta="${-undoStep}" title="Tolak ${undoStep}">−${formatNumber(undoStep)}</button>
          <button type="button" class="step-btn manual-btn" data-action="manual" data-id="${escapeHtml(item.id)}" data-period="${escapeHtml(periodKey)}">✎ Input</button>
        </div>
      </article>
    `;
  }

  function setRingProgress(elId, pct) {
    const ring = document.getElementById(elId);
    const circumference = 2 * Math.PI * 50;
    if (ring) {
      ring.style.strokeDasharray = String(circumference);
      ring.style.strokeDashoffset = String(circumference * (1 - Math.min(100, Math.max(0, pct)) / 100));
    }
  }

  // Rendering
  function renderAll() {
    renderHeaderAndScope();
    renderDailyScope();
    renderWeeklyScope();
    renderYearlyScope();
    renderProgressTab();
    renderManageTab();
    updateSyncUI();
  }

  function renderHeaderAndScope() {
    document.querySelectorAll('.scope-btn').forEach((btn) => {
      const isActive = btn.dataset.scope === state.activeScope;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });
    document.querySelectorAll('.scope-pane').forEach((pane) => {
      pane.classList.toggle('active', pane.id === `scope-${state.activeScope}`);
    });

    const topSub = document.getElementById('topbar-date-sub');
    if (topSub) {
      if (state.activeScope === 'weekly') topSub.textContent = formatWeekDisplay(state.selectedWeek);
      else if (state.activeScope === 'yearly') topSub.textContent = `Tahun ${state.selectedYear}`;
      else topSub.textContent = formatDisplayDate(state.selectedDate);
    }
  }

  function renderDailyScope() {
    const today = toLocalDateStr(new Date());
    const label = document.getElementById('date-display-label');
    const nextBtn = document.getElementById('date-next-btn');
    const jumpBtn = document.getElementById('jump-today-btn');

    if (label) label.textContent = formatDisplayDate(state.selectedDate);
    if (nextBtn) nextBtn.disabled = state.selectedDate >= today;
    if (jumpBtn) jumpBtn.classList.toggle('hidden', state.selectedDate === today);

    const { completed, total, pct } = getDayCompletion(state.selectedDate);
    const streaks = calculateStreaks();
    const banner = getMotivationBanner(pct, completed, total);

    setRingProgress('hero-ring-fill', pct);
    document.getElementById('hero-pct').textContent = `${pct}%`;
    document.getElementById('hero-count').textContent = `${completed}/${total}`;
    document.getElementById('streak-badge').textContent = `🔥 ${streaks.current} Hari`;
    document.getElementById('best-streak-badge').textContent = `🏆 Rekod ${streaks.best}`;
    document.getElementById('hero-headline').textContent = banner.title;
    document.getElementById('hero-subtext').textContent = banner.sub;
    document.getElementById('daily-quote-text').textContent = getQuoteForDate(state.selectedDate);

    const container = document.getElementById('today-items-list');
    const active = getActiveItems('daily');
    if (active.length === 0) {
      container.innerHTML = `<div class="empty-state">Tiada item harian aktif. Tekan <strong>+ Tambah Item</strong> untuk mula menjejak rutin anda.</div>`;
      return;
    }
    container.innerHTML = active.map((it) => renderItemCardHtml(it, state.selectedDate)).join('');
  }

  function renderWeeklyScope() {
    const curWeek = getIsoWeekInfo(new Date()).key;
    const today = toLocalDateStr(new Date());
    const info = parseIsoWeekKey(state.selectedWeek);

    document.getElementById('week-display-label').textContent = formatWeekDisplay(state.selectedWeek);
    document.getElementById('week-next-btn').disabled = state.selectedWeek >= curWeek;
    document.getElementById('jump-this-week-btn').classList.toggle('hidden', state.selectedWeek === curWeek);

    // 7-day strip metrics
    let activeDays = 0;
    let perfectDays = 0;
    let sumPct = 0;
    const stripHtml = info.dates.map((d, idx) => {
      const comp = getDayCompletion(d);
      sumPct += comp.pct;
      if (comp.pct > 0) activeDays++;
      if (comp.pct >= 100 && comp.total > 0) perfectDays++;
      let lv = '';
      if (comp.pct >= 100 && comp.total > 0) lv = 'lv3';
      else if (comp.pct >= 50) lv = 'lv2';
      else if (comp.pct > 0) lv = 'lv1';
      const dayNum = parseLocalDate(d).getDate();
      const isToday = d === today;
      return `
        <button type="button" class="week-day-pill ${lv} ${isToday ? 'today' : ''}" data-jump-date="${d}" title="${d}: ${comp.pct}%">
          <span class="week-day-name">${DAYS_MON_FIRST[idx]}</span>
          <span class="week-day-num">${dayNum}</span>
          <span class="week-day-dot"></span>
        </button>
      `;
    }).join('');
    document.getElementById('week-strip').innerHTML = stripHtml;

    // Weekly Hero combines dedicated weekly items + daily weekly consistency
    const weeklyItems = getActiveItems('weekly');
    const weeklyComp = getPeriodItemsCompletion('weekly', state.selectedWeek);
    const dailyAvgPct = Math.round(sumPct / 7);

    const displayPct = weeklyItems.length > 0
      ? Math.round((weeklyComp.pct * 0.5) + (dailyAvgPct * 0.5))
      : dailyAvgPct;
    const displaySub = weeklyItems.length > 0
      ? `${weeklyComp.completed}/${weeklyComp.total}`
      : `${perfectDays}/7`;

    setRingProgress('weekly-ring-fill', displayPct);
    document.getElementById('weekly-pct').textContent = `${displayPct}%`;
    document.getElementById('weekly-count').textContent = displaySub;
    document.getElementById('weekly-active-badge').textContent = `📅 ${activeDays}/7 Hari Aktif`;
    document.getElementById('weekly-perfect-badge').textContent = `⭐ ${perfectDays} Sempurna`;

    let headline = 'Jom bina minggu padu!';
    let subtext = 'Ketik mana-mana hari di bawah untuk kemas kini rekod harian.';
    if (displayPct >= 100) {
      headline = 'Minggu LEGEND, tahniah!';
      subtext = 'Semua target mingguan & harian anda berjaya ditawan!';
    } else if (displayPct >= 70) {
      headline = 'Momentum mingguan sangat kuat!';
      subtext = 'Kekalkan rentak sehingga hari Ahad untuk rekod penuh.';
    } else if (displayPct >= 35) {
      headline = 'Progres mantap minggu ini!';
      subtext = `Purata harian ${dailyAvgPct}% — tambah sikit lagi setiap hari.`;
    }
    document.getElementById('weekly-headline').textContent = headline;
    document.getElementById('weekly-subtext').textContent = subtext;

    // Weekly custom target items
    const wList = document.getElementById('weekly-items-list');
    if (weeklyItems.length === 0) {
      wList.innerHTML = `
        <div class="starter-box">
          <p>Belum ada target mingguan khas. Tekan <strong>+ Tambah Mingguan</strong> atau mula pantas:</p>
          <div class="starter-chips">
            ${WEEKLY_STARTERS.map((s, i) => `<button type="button" class="starter-chip" data-starter-freq="weekly" data-starter-idx="${i}">${s.icon} ${s.name} (${s.target} ${s.unit})</button>`).join('')}
          </div>
        </div>
      `;
    } else {
      wList.innerHTML = weeklyItems.map((it) => renderItemCardHtml(it, state.selectedWeek)).join('');
    }

    // Automatic Mon-Sun rollup of Daily items
    const dailyItems = getActiveItems('daily');
    const rollupEl = document.getElementById('weekly-rollup-list');
    if (dailyItems.length === 0) {
      rollupEl.innerHTML = `<div class="empty-state">Tiada item harian untuk dirumus.</div>`;
      return;
    }

    const prevWeekDates = parseIsoWeekKey(shiftWeekKey(state.selectedWeek, -1)).dates;

    rollupEl.innerHTML = dailyItems.map((it) => {
      if (it.mode === 'measurement') {
        const vals = info.dates.map((d) => getLogValue(d, it.id)).filter((v) => v !== null && v > 0);
        const prevVals = prevWeekDates.map((d) => getLogValue(d, it.id)).filter((v) => v !== null && v > 0);
        const avg = vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length) : null;
        const prevAvg = prevVals.length ? (prevVals.reduce((a, b) => a + b, 0) / prevVals.length) : null;
        const minV = vals.length ? Math.min(...vals) : null;
        const maxV = vals.length ? Math.max(...vals) : null;
        const deltaStr = (avg !== null && prevAvg !== null)
          ? (() => {
              const df = Math.round((avg - prevAvg) * 100) / 100;
              return `${df > 0 ? '+' : ''}${formatNumber(df)} ${escapeHtml(it.unit)} vs minggu lepas`;
            })()
          : (vals.length ? `Julat: ${formatNumber(minV)}–${formatNumber(maxV)} ${escapeHtml(it.unit)}` : 'Tiada rekod minggu ini');

        return `
          <div class="rollup-card" style="--item-color:${escapeHtml(it.color)}">
            <div class="rollup-top">
              <div class="rollup-title-wrap">
                <span class="rollup-emoji">${escapeHtml(it.icon)}</span>
                <div>
                  <div class="rollup-name">${escapeHtml(it.name)}</div>
                  <div class="rollup-sub">${vals.length}/7 hari direkod • ${deltaStr}</div>
                </div>
              </div>
              <div class="rollup-val">
                ${avg !== null ? formatNumber(avg) : '—'}
                <small>Purata (${escapeHtml(it.unit)})</small>
              </div>
            </div>
          </div>
        `;
      }

      let total = 0;
      let daysHit = 0;
      for (const d of info.dates) {
        const v = getLogValue(d, it.id);
        if (v !== null && v > 0) {
          total += v;
          if (isMetTarget(it, v)) daysHit++;
        }
      }
      const weekTarget = it.target * 7;
      const pct = weekTarget > 0 ? Math.min(100, Math.round((total / weekTarget) * 100)) : 0;

      return `
        <div class="rollup-card" style="--item-color:${escapeHtml(it.color)}">
          <div class="rollup-top">
            <div class="rollup-title-wrap">
              <span class="rollup-emoji">${escapeHtml(it.icon)}</span>
              <div>
                <div class="rollup-name">${escapeHtml(it.name)}</div>
                <div class="rollup-sub">${daysHit}/7 hari capai target • ${pct}%</div>
              </div>
            </div>
            <div class="rollup-val">
              ${formatNumber(total)}
              <small>/ ${formatNumber(weekTarget)} ${escapeHtml(it.unit)}</small>
            </div>
          </div>
          <div class="item-progress-track">
            <div class="item-progress-fill" style="width:${pct}%"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderYearlyScope() {
    const yearNum = Number(state.selectedYear);
    const curYear = new Date().getFullYear();
    const curMonth = new Date().getMonth();
    const daysInYear = getDaysInYear(yearNum);
    const prefix = `${yearNum}-`;

    document.getElementById('year-display-label').textContent = `Tahun ${yearNum}`;
    // Allow planning ahead up to next year (e.g. 2027)
    document.getElementById('year-next-btn').disabled = yearNum >= curYear + 1;
    document.getElementById('jump-this-year-btn').classList.toggle('hidden', yearNum === curYear);

    // Aggregate daily logs inside selected year
    const dailyKeys = Object.keys(state.logs)
      .filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k) && k.startsWith(prefix))
      .sort();

    let yearActiveDays = 0;
    let yearPerfectDays = 0;
    const monthStats = Array.from({ length: 12 }, (_, m) => ({
      sumPct: 0,
      activeDays: 0,
      totalDays: getDaysInMonth(yearNum, m)
    }));

    for (const d of dailyKeys) {
      const mIdx = Number(d.slice(5, 7)) - 1;
      const comp = getDayCompletion(d);
      if (comp.pct > 0) {
        yearActiveDays++;
        if (mIdx >= 0 && mIdx < 12) {
          monthStats[mIdx].activeDays++;
          monthStats[mIdx].sumPct += comp.pct;
        }
      }
      if (comp.pct >= 100 && comp.total > 0) yearPerfectDays++;
    }

    // 12-month consistency grid
    document.getElementById('yearly-month-grid').innerHTML = monthStats.map((st, idx) => {
      const avgPct = Math.round(st.sumPct / st.totalDays);
      let lv = '';
      if (avgPct >= 75) lv = 'lv3';
      else if (avgPct >= 40) lv = 'lv2';
      else if (st.activeDays > 0) lv = 'lv1';
      const isCur = yearNum === curYear && idx === curMonth;
      return `
        <div class="month-tile ${lv} ${isCur ? 'current' : ''}">
          <span class="month-name">${MONTHS_MS[idx]}</span>
          <span class="month-pct">${avgPct}%</span>
          <span class="month-days">${st.activeDays} hari</span>
        </div>
      `;
    }).join('');

    // Yearly hero stats
    const yearlyItems = getActiveItems('yearly');
    const yearlyComp = getPeriodItemsCompletion('yearly', state.selectedYear);
    const yearActivePct = Math.round((yearActiveDays / daysInYear) * 100);
    const displayPct = yearlyItems.length > 0 ? yearlyComp.pct : yearActivePct;
    const displaySub = yearlyItems.length > 0
      ? `${yearlyComp.completed}/${yearlyComp.total}`
      : `${yearActiveDays}/${daysInYear}`;

    setRingProgress('yearly-ring-fill', displayPct);
    document.getElementById('yearly-pct').textContent = `${displayPct}%`;
    document.getElementById('yearly-count').textContent = displaySub;
    document.getElementById('yearly-active-badge').textContent = `🔥 ${yearActiveDays} Hari Aktif`;
    document.getElementById('yearly-perfect-badge').textContent = `🏆 ${yearPerfectDays} Sempurna`;

    let headline = `Visi ${yearNum} bermula hari ini!`;
    let subtext = `Rekod setiap hari & lihat kemajuan sepanjang ${daysInYear} hari.`;
    if (yearlyItems.length > 0 && yearlyComp.pct >= 100) {
      headline = `Target ${yearNum} TERCAPAI 100%!`;
      subtext = 'MasyaAllah, pencapaian luar biasa tahun ini!';
    } else if (yearActiveDays >= 100) {
      headline = `Hebat! ${yearActiveDays} hari konsisten!`;
      subtext = 'Disiplin anda benar-benar membentuk tabiat jangka panjang.';
    } else if (yearActiveDays > 0) {
      headline = `Teruskan rentak tahun ${yearNum}!`;
      subtext = `${yearPerfectDays} hari sempurna telah dicatat setakat ini.`;
    }
    document.getElementById('yearly-headline').textContent = headline;
    document.getElementById('yearly-subtext').textContent = subtext;

    // Yearly custom target items
    const yList = document.getElementById('yearly-items-list');
    if (yearlyItems.length === 0) {
      yList.innerHTML = `
        <div class="starter-box">
          <p>Belum ada target tahunan khas untuk <strong>${yearNum}</strong>. Tekan <strong>+ Tambah Tahunan</strong> atau mula pantas:</p>
          <div class="starter-chips">
            ${YEARLY_STARTERS.map((s, i) => `<button type="button" class="starter-chip" data-starter-freq="yearly" data-starter-idx="${i}">${s.icon} ${s.name} (${formatNumber(s.target)} ${s.unit})</button>`).join('')}
          </div>
        </div>
      `;
    } else {
      yList.innerHTML = yearlyItems.map((it) => renderItemCardHtml(it, state.selectedYear)).join('');
    }

    // Automatic Jan-Dec rollup of Daily & Weekly items
    const rollupItems = [...getActiveItems('daily'), ...getActiveItems('weekly')];
    const yRollupEl = document.getElementById('yearly-rollup-list');
    if (rollupItems.length === 0) {
      yRollupEl.innerHTML = `<div class="empty-state">Tiada item harian/mingguan untuk dirumus.</div>`;
      return;
    }

    const weekKeysInYear = Object.keys(state.logs)
      .filter((k) => /^\d{4}-W\d{2}$/.test(k) && k.startsWith(`${yearNum}-W`))
      .sort();

    yRollupEl.innerHTML = rollupItems.map((it) => {
      const freq = normalizeFreq(it.frequency);

      if (freq === 'weekly') {
        let total = 0;
        let weeksHit = 0;
        for (const wk of weekKeysInYear) {
          const v = getLogValue(wk, it.id);
          if (v !== null && v > 0) {
            total += v;
            if (isMetTarget(it, v)) weeksHit++;
          }
        }
        const annualTarget = it.target * 52;
        const pct = annualTarget > 0 ? Math.min(100, Math.round((total / annualTarget) * 100)) : 0;
        return `
          <div class="rollup-card" style="--item-color:${escapeHtml(it.color)}">
            <div class="rollup-top">
              <div class="rollup-title-wrap">
                <span class="rollup-emoji">${escapeHtml(it.icon)}</span>
                <div>
                  <div class="rollup-name">${escapeHtml(it.name)} <span class="freq-badge weekly">Mingguan</span></div>
                  <div class="rollup-sub">${weeksHit}/52 minggu capai target • ${pct}%</div>
                </div>
              </div>
              <div class="rollup-val">
                ${formatNumber(total)}
                <small>/ ${formatNumber(annualTarget)} ${escapeHtml(it.unit)}</small>
              </div>
            </div>
            <div class="item-progress-track">
              <div class="item-progress-fill" style="width:${pct}%"></div>
            </div>
          </div>
        `;
      }

      // Daily measurement (Berat Badan)
      if (it.mode === 'measurement') {
        const recs = dailyKeys
          .map((d) => ({ date: d, value: getLogValue(d, it.id) }))
          .filter((r) => r.value !== null && r.value > 0);
        const first = recs.length ? recs[0] : null;
        const last = recs.length ? recs[recs.length - 1] : null;
        const net = (first && last && recs.length > 1) ? Math.round((last.value - first.value) * 100) / 100 : null;
        const sub = recs.length === 0
          ? `Tiada rekod dalam tahun ${yearNum}`
          : (net !== null
              ? `Mula ${formatNumber(first.value)} → Terkini ${formatNumber(last.value)} ${escapeHtml(it.unit)} (${recs.length} rekod)`
              : `1 rekod dalam tahun ${yearNum}`);
        return `
          <div class="rollup-card" style="--item-color:${escapeHtml(it.color)}">
            <div class="rollup-top">
              <div class="rollup-title-wrap">
                <span class="rollup-emoji">${escapeHtml(it.icon)}</span>
                <div>
                  <div class="rollup-name">${escapeHtml(it.name)}</div>
                  <div class="rollup-sub">${sub}</div>
                </div>
              </div>
              <div class="rollup-val">
                ${net !== null ? `${net > 0 ? '+' : ''}${formatNumber(net)}` : (last ? formatNumber(last.value) : '—')}
                <small>${net !== null ? `Perubahan (${escapeHtml(it.unit)})` : escapeHtml(it.unit)}</small>
              </div>
            </div>
          </div>
        `;
      }

      // Daily cumulative rollup across entire year
      let total = 0;
      let daysHit = 0;
      for (const d of dailyKeys) {
        const v = getLogValue(d, it.id);
        if (v !== null && v > 0) {
          total += v;
          if (isMetTarget(it, v)) daysHit++;
        }
      }
      const annualTarget = it.target * daysInYear;
      const pct = annualTarget > 0 ? Math.min(100, Math.round((total / annualTarget) * 100)) : 0;

      return `
        <div class="rollup-card" style="--item-color:${escapeHtml(it.color)}">
          <div class="rollup-top">
            <div class="rollup-title-wrap">
              <span class="rollup-emoji">${escapeHtml(it.icon)}</span>
              <div>
                <div class="rollup-name">${escapeHtml(it.name)}</div>
                <div class="rollup-sub">${daysHit}/${daysInYear} hari capai target • ${pct}%</div>
              </div>
            </div>
            <div class="rollup-val">
              ${formatNumber(total)}
              <small>/ ${formatNumber(annualTarget)} ${escapeHtml(it.unit)}</small>
            </div>
          </div>
          <div class="item-progress-track">
            <div class="item-progress-fill" style="width:${pct}%"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderProgressTab() {
    const grid = document.getElementById('heatmap-grid');
    const today = toLocalDateStr(new Date());
    let perfectCount = 0;
    const tiles = [];

    for (let i = 27; i >= 0; i--) {
      const d = shiftDateStr(today, -i);
      const { pct } = getDayCompletion(d);
      let lv = 'lv0';
      if (pct >= 100) { lv = 'lv3'; perfectCount++; }
      else if (pct >= 50) lv = 'lv2';
      else if (pct > 0) lv = 'lv1';

      const dayNum = parseLocalDate(d).getDate();
      const isToday = d === today;
      tiles.push(`<div class="heat-tile ${lv} ${isToday ? 'today' : ''}" title="${d}: ${pct}%">${dayNum}</div>`);
    }
    grid.innerHTML = tiles.join('');
    document.getElementById('progress-perfect-badge').textContent = `${perfectCount} Sempurna`;

    const activeDaily = getActiveItems('daily');
    const chipRow = document.getElementById('progress-item-chips');
    const chartWrap = document.getElementById('progress-chart-wrap');
    const metricsGrid = document.getElementById('progress-metrics-grid');

    if (activeDaily.length === 0) {
      chipRow.innerHTML = '';
      chartWrap.innerHTML = `<div class="empty-state">Tambah item harian aktif untuk melihat carta trend.</div>`;
      metricsGrid.innerHTML = '';
      return;
    }

    if (!activeDaily.some((it) => it.id === state.progressItemId)) {
      state.progressItemId = activeDaily[0].id;
    }

    chipRow.innerHTML = activeDaily.map((it) => `
      <button type="button" class="chip-btn ${it.id === state.progressItemId ? 'active' : ''}" data-progress-item="${escapeHtml(it.id)}">
        ${escapeHtml(it.icon)} ${escapeHtml(it.name)}
      </button>
    `).join('');

    const item = getItemById(state.progressItemId) || activeDaily[0];
    renderItemChart(item, chartWrap, metricsGrid);
  }

  function renderItemChart(item, chartWrap, metricsGrid) {
    const today = toLocalDateStr(new Date());
    const days = 14;
    const points = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = shiftDateStr(today, -i);
      const val = getLogValue(d, item.id);
      const dayNum = parseLocalDate(d).getDate();
      points.push({ date: d, dayLabel: String(dayNum), value: val });
    }

    const W = 380;
    const H = 170;
    const padL = 36;
    const padR = 12;
    const padT = 18;
    const padB = 26;
    const innerW = W - padL - padR;
    const innerH = H - padT - padB;

    if (item.mode === 'measurement') {
      const valid = points.filter((p) => p.value !== null && p.value > 0);
      const values = valid.map((p) => p.value);
      if (item.target > 0) values.push(item.target);
      const minV = values.length ? Math.floor(Math.min(...values) - 1) : 0;
      const maxV = values.length ? Math.ceil(Math.max(...values) + 1) : 100;
      const span = Math.max(1, maxV - minV);

      const xOf = (idx) => padL + (idx / (days - 1)) * innerW;
      const yOf = (v) => padT + innerH - ((v - minV) / span) * innerH;

      const targetLine = item.target > 0
        ? `<line x1="${padL}" y1="${yOf(item.target)}" x2="${W - padR}" y2="${yOf(item.target)}" stroke="#94a3b8" stroke-width="1.2" stroke-dasharray="4 4"/>`
        : '';

      const linePts = points
        .map((p, idx) => (p.value !== null && p.value > 0 ? `${xOf(idx).toFixed(1)},${yOf(p.value).toFixed(1)}` : null))
        .filter(Boolean)
        .join(' ');

      const dots = points
        .map((p, idx) => {
          if (p.value === null || p.value <= 0) return '';
          return `<circle cx="${xOf(idx).toFixed(1)}" cy="${yOf(p.value).toFixed(1)}" r="4" fill="${escapeHtml(item.color)}" stroke="#0b1120" stroke-width="1.5"/>`;
        })
        .join('');

      const xLabels = points
        .filter((_, idx) => idx % 2 === 1 || idx === days - 1)
        .map((p) => {
          const idx = points.indexOf(p);
          return `<text x="${xOf(idx).toFixed(1)}" y="${H - 6}" text-anchor="middle" fill="#94a3b8" font-size="9">${p.dayLabel}</text>`;
        })
        .join('');

      chartWrap.innerHTML = valid.length === 0
        ? `<div style="text-align:center;padding:56px 12px;color:var(--text-muted);font-size:0.82rem;">Tiada rekod ${escapeHtml(item.name)} dalam 14 hari terakhir.</div>`
        : `<svg viewBox="0 0 ${W} ${H}">
            <text x="${padL - 5}" y="${padT + 4}" text-anchor="end" fill="#64748b" font-size="9">${maxV}</text>
            <text x="${padL - 5}" y="${padT + innerH}" text-anchor="end" fill="#64748b" font-size="9">${minV}</text>
            ${targetLine}
            <polyline fill="none" stroke="${escapeHtml(item.color)}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" points="${linePts}"/>
            ${dots}
            ${xLabels}
          </svg>`;

      const firstRec = getLatestWeightInRange(item.id, 30, 'first');
      const lastRec = getLatestMeasurementBefore(item.id, today, true);
      const change = (firstRec && lastRec) ? Math.round((lastRec.value - firstRec.value) * 100) / 100 : null;
      const toGoal = (lastRec && item.target > 0) ? Math.round((lastRec.value - item.target) * 100) / 100 : null;

      metricsGrid.innerHTML = `
        <div class="metric-tile">
          <span class="metric-val">${lastRec ? formatNumber(lastRec.value) : '—'}</span>
          <span class="metric-lbl">Terkini (${escapeHtml(item.unit)})</span>
        </div>
        <div class="metric-tile">
          <span class="metric-val">${change !== null ? `${change > 0 ? '+' : ''}${formatNumber(change)}` : '—'}</span>
          <span class="metric-lbl">Beza 30 Hari</span>
        </div>
        <div class="metric-tile">
          <span class="metric-val">${toGoal !== null ? `${toGoal > 0 ? '+' : ''}${formatNumber(toGoal)}` : '—'}</span>
          <span class="metric-lbl">Ke Sasaran</span>
        </div>
      `;
      return;
    }

    const maxVal = Math.max(item.target || 1, ...points.map((p) => p.value || 0), 1);
    const barGap = 4;
    const barW = (innerW - barGap * (days - 1)) / days;
    const yOf = (v) => padT + innerH - (v / maxVal) * innerH;
    const targetY = item.target > 0 ? yOf(item.target) : null;
    const targetLine = targetY !== null
      ? `<line x1="${padL}" y1="${targetY.toFixed(1)}" x2="${W - padR}" y2="${targetY.toFixed(1)}" stroke="#94a3b8" stroke-width="1.2" stroke-dasharray="4 4"/>`
      : '';

    const bars = points.map((p, idx) => {
      const v = p.value || 0;
      const x = padL + idx * (barW + barGap);
      const h = Math.max(v > 0 ? 3 : 0, (v / maxVal) * innerH);
      const y = padT + innerH - h;
      const met = item.target > 0 && v >= item.target;
      const fill = met ? '#10b981' : (v > 0 ? item.color : '#1e293b');
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${escapeHtml(fill)}"/>`;
    }).join('');

    const xLabels = points.map((p, idx) => {
      if (idx % 2 === 0 && idx !== days - 1) return '';
      const x = padL + idx * (barW + barGap) + barW / 2;
      return `<text x="${x.toFixed(1)}" y="${H - 6}" text-anchor="middle" fill="#94a3b8" font-size="9">${p.dayLabel}</text>`;
    }).join('');

    chartWrap.innerHTML = `<svg viewBox="0 0 ${W} ${H}">
      <text x="${padL - 5}" y="${padT + 4}" text-anchor="end" fill="#64748b" font-size="9">${formatNumber(maxVal)}</text>
      <text x="${padL - 5}" y="${padT + innerH}" text-anchor="end" fill="#64748b" font-size="9">0</text>
      ${bars}
      ${targetLine}
      ${xLabels}
    </svg>`;

    let total30 = 0;
    let daysLogged = 0;
    let daysHit = 0;
    for (let i = 0; i < 30; i++) {
      const d = shiftDateStr(today, -i);
      const v = getLogValue(d, item.id);
      if (v !== null && v > 0) {
        total30 += v;
        daysLogged++;
        if (isMetTarget(item, v)) daysHit++;
      }
    }
    const avg = daysLogged > 0 ? Math.round((total30 / daysLogged) * 10) / 10 : 0;

    metricsGrid.innerHTML = `
      <div class="metric-tile">
        <span class="metric-val">${formatNumber(total30)}</span>
        <span class="metric-lbl">Jumlah 30H</span>
      </div>
      <div class="metric-tile">
        <span class="metric-val">${formatNumber(avg)}</span>
        <span class="metric-lbl">Purata / Hari</span>
      </div>
      <div class="metric-tile">
        <span class="metric-val">${daysHit}</span>
        <span class="metric-lbl">Hari Capai</span>
      </div>
    `;
  }

  function getLatestWeightInRange(itemId, daysBack, which) {
    const today = toLocalDateStr(new Date());
    const recs = [];
    for (let i = daysBack - 1; i >= 0; i--) {
      const d = shiftDateStr(today, -i);
      const v = getLogValue(d, itemId);
      if (v !== null && v > 0) recs.push({ date: d, value: v });
    }
    if (recs.length === 0) return null;
    return which === 'first' ? recs[0] : recs[recs.length - 1];
  }

  function renderManageTab() {
    const sorted = [...state.items].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    const daily = sorted.filter((it) => it.active !== false && normalizeFreq(it.frequency) === 'daily');
    const weekly = sorted.filter((it) => it.active !== false && normalizeFreq(it.frequency) === 'weekly');
    const yearly = sorted.filter((it) => it.active !== false && normalizeFreq(it.frequency) === 'yearly');
    const archived = sorted.filter((it) => it.active === false);

    document.getElementById('daily-items-count').textContent = String(daily.length);
    document.getElementById('weekly-items-count').textContent = String(weekly.length);
    document.getElementById('yearly-items-count').textContent = String(yearly.length);
    document.getElementById('archived-items-count').textContent = String(archived.length);
    document.getElementById('archived-group').classList.toggle('hidden', archived.length === 0);

    const makeCard = (it, idx, listLen) => {
      const f = normalizeFreq(it.frequency);
      return `
        <div class="manage-card">
          <div class="manage-info">
            <div class="item-emoji" style="background:color-mix(in srgb, ${escapeHtml(it.color)} 20%, var(--surface-2))">${escapeHtml(it.icon)}</div>
            <div>
              <div class="manage-title">${escapeHtml(it.name)} <span class="freq-badge ${f}">${freqLabel(f)}</span></div>
              <div class="manage-meta">${it.mode === 'measurement' ? 'Ukuran' : 'Kumulatif'} • Sasaran ${formatNumber(it.target)} ${escapeHtml(it.unit)}</div>
            </div>
          </div>
          <div class="manage-actions">
            ${it.active !== false ? `
              <button type="button" class="mini-btn" data-manage="up" data-id="${escapeHtml(it.id)}" ${idx === 0 ? 'disabled' : ''} aria-label="Naik">↑</button>
              <button type="button" class="mini-btn" data-manage="down" data-id="${escapeHtml(it.id)}" ${idx === listLen - 1 ? 'disabled' : ''} aria-label="Turun">↓</button>
            ` : ''}
            <button type="button" class="mini-btn" data-manage="edit" data-id="${escapeHtml(it.id)}">Edit</button>
            <button type="button" class="mini-btn" data-manage="toggle" data-id="${escapeHtml(it.id)}">${it.active !== false ? 'Arkib' : 'Aktif'}</button>
            <button type="button" class="mini-btn danger" data-manage="delete" data-id="${escapeHtml(it.id)}" aria-label="Padam">🗑</button>
          </div>
        </div>
      `;
    };

    document.getElementById('manage-daily-list').innerHTML = daily.length
      ? daily.map((it, i) => makeCard(it, i, daily.length)).join('')
      : `<div class="empty-state">Tiada item harian aktif.</div>`;

    document.getElementById('manage-weekly-list').innerHTML = weekly.length
      ? weekly.map((it, i) => makeCard(it, i, weekly.length)).join('')
      : `<div class="empty-state">Belum ada item mingguan khas.</div>`;

    document.getElementById('manage-yearly-list').innerHTML = yearly.length
      ? yearly.map((it, i) => makeCard(it, i, yearly.length)).join('')
      : `<div class="empty-state">Belum ada item tahunan khas.</div>`;

    document.getElementById('manage-archived-list').innerHTML = archived
      .map((it, i) => makeCard(it, i, archived.length))
      .join('');
  }

  // Tabs & Scopes
  function switchTab(tab) {
    state.activeTab = tab;
    document.querySelectorAll('.tab-view').forEach((sec) => {
      sec.classList.toggle('active', sec.id === `view-${tab}`);
    });
    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });
    if (tab === 'progress') renderProgressTab();
    if (tab === 'settings') {
      document.getElementById('setting-script-url').value = state.settings.scriptUrl || '';
      document.getElementById('setting-script-token').value = state.settings.scriptToken || '';
    }
  }

  function switchScope(scope) {
    state.activeScope = scope;
    renderHeaderAndScope();
    if (scope === 'daily') renderDailyScope();
    if (scope === 'weekly') renderWeeklyScope();
    if (scope === 'yearly') renderYearlyScope();
  }

  // Modals
  function openModal(id) {
    document.getElementById(id).classList.remove('hidden');
  }

  function closeModal(id) {
    document.getElementById(id).classList.add('hidden');
  }

  function openValueModal(itemId, explicitPeriodKey) {
    const item = getItemById(itemId);
    if (!item) return;
    const periodKey = explicitPeriodKey || getPeriodKeyForItem(item);
    state.valueModal = { itemId, periodKey, mode: 'set' };
    document.getElementById('value-modal-title').textContent = `${item.icon} ${item.name}`;
    document.getElementById('value-modal-sub').textContent = `${periodKey} • Sasaran: ${formatNumber(item.target)} ${item.unit}`;
    document.getElementById('value-modal-label').textContent = `Jumlah (${item.unit})`;

    const cur = getLogValue(periodKey, item.id);
    const input = document.getElementById('value-modal-input');
    input.value = cur !== null ? String(cur) : '';

    document.querySelectorAll('#value-mode-pills .mode-pill').forEach((p) => {
      p.classList.toggle('active', p.dataset.inputMode === 'set');
    });
    openModal('value-modal');
    setTimeout(() => input.focus(), 80);
  }

  function updateTargetLabelByFreq(freq) {
    const lbl = document.getElementById('item-form-target-label');
    if (!lbl) return;
    if (freq === 'weekly') lbl.textContent = 'Target Mingguan';
    else if (freq === 'yearly') lbl.textContent = 'Target Tahunan';
    else lbl.textContent = 'Target Harian';
  }

  function buildPickers() {
    document.getElementById('emoji-picker-grid').innerHTML = EMOJI_CHOICES.map((em) => `
      <button type="button" class="emoji-opt" data-emoji="${em}">${em}</button>
    `).join('');

    document.getElementById('color-picker-row').innerHTML = COLOR_CHOICES.map((col) => `
      <button type="button" class="color-swatch" style="background:${col}" data-color="${col}" aria-label="${col}"></button>
    `).join('');
  }

  function syncPickerSelection() {
    document.querySelectorAll('.emoji-opt').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.emoji === state.itemModal.icon);
    });
    document.querySelectorAll('.color-swatch').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.color === state.itemModal.color);
    });
  }

  function openItemModal(editId = null, defaultFreq = 'daily') {
    const existing = editId ? getItemById(editId) : null;
    const freq = existing ? normalizeFreq(existing.frequency) : normalizeFreq(defaultFreq);
    const defaultTarget = freq === 'weekly' ? '3' : (freq === 'yearly' ? '12' : '30');
    const defaultSteps = freq === 'weekly' ? '1, 2' : (freq === 'yearly' ? '1, 5, 10' : '5, 10, 20');
    const defaultUnit = freq === 'weekly' ? 'sesi' : (freq === 'yearly' ? 'kali' : 'reps');

    document.getElementById('item-modal-title').textContent = existing ? 'Edit Item' : 'Tambah Item Baharu';
    document.getElementById('item-form-id').value = existing ? existing.id : '';
    document.getElementById('item-form-name').value = existing ? existing.name : '';
    document.getElementById('item-form-frequency').value = freq;
    document.getElementById('item-form-mode').value = existing ? existing.mode : 'cumulative';
    document.getElementById('item-form-unit').value = existing ? existing.unit : defaultUnit;
    document.getElementById('item-form-target').value = existing ? String(existing.target) : defaultTarget;
    document.getElementById('item-form-steps').value = existing ? existing.stepButtons.join(', ') : defaultSteps;
    updateTargetLabelByFreq(freq);

    state.itemModal.icon = existing ? existing.icon : '🎯';
    state.itemModal.color = existing ? existing.color : '#10b981';
    syncPickerSelection();
    openModal('item-modal');
  }

  function addStarterItem(freq, idx) {
    const list = freq === 'yearly' ? YEARLY_STARTERS : WEEKLY_STARTERS;
    const tpl = list[idx];
    if (!tpl) return;
    const maxOrder = state.items.reduce((m, it) => Math.max(m, it.sortOrder || 0), 0);
    state.items.push({
      id: slugifyId(tpl.name),
      name: tpl.name,
      icon: tpl.icon,
      color: tpl.color,
      mode: tpl.mode,
      unit: tpl.unit,
      target: tpl.target,
      stepButtons: [...tpl.stepButtons],
      active: true,
      sortOrder: maxOrder + 1,
      frequency: tpl.frequency
    });
    markItemsDirtyAndSync();
    showToast(`${tpl.icon} ${tpl.name} ditambah!`, 'success');
  }

  function markItemsDirtyAndSync() {
    saveItemsLocal();
    state.queue.itemsDirty = true;
    saveQueueLocal();
    renderAll();
    scheduleSync();
  }

  // Export / Import
  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function detectPeriodType(periodKey) {
    if (/^\d{4}-W\d{2}$/.test(periodKey)) return 'weekly';
    if (/^\d{4}$/.test(periodKey)) return 'yearly';
    return 'daily';
  }

  function exportJson() {
    const backup = {
      app: 'Istiqamah',
      exportedAt: new Date().toISOString(),
      items: state.items,
      logs: state.logs
    };
    downloadFile(`istiqamah-backup-${toLocalDateStr()}.json`, JSON.stringify(backup, null, 2), 'application/json');
    showToast('Backup JSON dimuat turun.', 'success');
  }

  function exportCsv() {
    const rows = [['date', 'itemId', 'itemName', 'value', 'target', 'unit', 'metTarget', 'updatedAt', 'periodType']];
    const periods = Object.keys(state.logs).sort();
    for (const p of periods) {
      const day = state.logs[p];
      for (const itemId of Object.keys(day)) {
        const entry = day[itemId];
        const it = getItemById(itemId);
        const val = entry ? entry.value : '';
        const met = it ? isMetTarget(it, Number(val)) : false;
        rows.push([
          p,
          itemId,
          `"${(it ? it.name : itemId).replace(/"/g, '""')}"`,
          val,
          it ? it.target : '',
          it ? it.unit : '',
          met,
          entry ? (entry.updatedAt || '') : '',
          it ? normalizeFreq(it.frequency) : detectPeriodType(p)
        ]);
      }
    }
    const csv = rows.map((r) => r.join(',')).join('\n');
    downloadFile(`istiqamah-logs-${toLocalDateStr()}.csv`, csv, 'text/csv;charset=utf-8');
    showToast('Fail CSV dimuat turun.', 'success');
  }

  // Event Binding
  function bindEvents() {
    // Bottom nav
    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Scope switcher (Harian / Mingguan / Tahunan)
    document.querySelectorAll('.scope-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchScope(btn.dataset.scope));
    });

    // Top bar sync
    document.getElementById('sync-status-btn').addEventListener('click', () => switchTab('settings'));
    document.getElementById('quick-sync-btn').addEventListener('click', () => {
      if (!state.settings.scriptUrl) {
        switchTab('settings');
        showToast('Sila masukkan Web App URL Google Sheets dahulu.');
      } else {
        flushSyncQueue(true);
      }
    });

    // Daily date navigation
    document.getElementById('date-prev-btn').addEventListener('click', () => {
      state.selectedDate = shiftDateStr(state.selectedDate, -1);
      renderHeaderAndScope();
      renderDailyScope();
    });
    document.getElementById('date-next-btn').addEventListener('click', () => {
      const today = toLocalDateStr(new Date());
      if (state.selectedDate < today) {
        state.selectedDate = shiftDateStr(state.selectedDate, 1);
        renderHeaderAndScope();
        renderDailyScope();
      }
    });
    document.getElementById('jump-today-btn').addEventListener('click', () => {
      state.selectedDate = toLocalDateStr(new Date());
      renderHeaderAndScope();
      renderDailyScope();
    });

    // Weekly navigation
    document.getElementById('week-prev-btn').addEventListener('click', () => {
      state.selectedWeek = shiftWeekKey(state.selectedWeek, -1);
      renderHeaderAndScope();
      renderWeeklyScope();
    });
    document.getElementById('week-next-btn').addEventListener('click', () => {
      const curWeek = getIsoWeekInfo(new Date()).key;
      if (state.selectedWeek < curWeek) {
        state.selectedWeek = shiftWeekKey(state.selectedWeek, 1);
        renderHeaderAndScope();
        renderWeeklyScope();
      }
    });
    document.getElementById('jump-this-week-btn').addEventListener('click', () => {
      state.selectedWeek = getIsoWeekInfo(new Date()).key;
      renderHeaderAndScope();
      renderWeeklyScope();
    });

    // Week strip click -> jump straight to that day in Harian
    document.getElementById('week-strip').addEventListener('click', (e) => {
      const pill = e.target.closest('[data-jump-date]');
      if (!pill) return;
      state.selectedDate = pill.dataset.jumpDate;
      switchScope('daily');
    });

    // Yearly navigation
    document.getElementById('year-prev-btn').addEventListener('click', () => {
      state.selectedYear = String(Number(state.selectedYear) - 1);
      renderHeaderAndScope();
      renderYearlyScope();
    });
    document.getElementById('year-next-btn').addEventListener('click', () => {
      const curYear = new Date().getFullYear();
      if (Number(state.selectedYear) < curYear + 1) {
        state.selectedYear = String(Number(state.selectedYear) + 1);
        renderHeaderAndScope();
        renderYearlyScope();
      }
    });
    document.getElementById('jump-this-year-btn').addEventListener('click', () => {
      state.selectedYear = String(new Date().getFullYear());
      renderHeaderAndScope();
      renderYearlyScope();
    });

    // Add item buttons
    document.getElementById('today-add-item-btn').addEventListener('click', () => openItemModal(null, 'daily'));
    document.getElementById('weekly-add-item-btn').addEventListener('click', () => openItemModal(null, 'weekly'));
    document.getElementById('yearly-add-item-btn').addEventListener('click', () => openItemModal(null, 'yearly'));
    document.getElementById('items-add-btn').addEventListener('click', () => openItemModal(null, state.activeScope));

    // Frequency label dynamic update
    document.getElementById('item-form-frequency').addEventListener('change', (e) => {
      updateTargetLabelByFreq(e.target.value);
    });

    // Delegated card actions across daily, weekly, and yearly lists
    const handleItemListClick = (e) => {
      const starter = e.target.closest('[data-starter-freq]');
      if (starter) {
        addStarterItem(starter.dataset.starterFreq, Number(starter.dataset.starterIdx));
        return;
      }
      const target = e.target.closest('[data-action]');
      if (!target) return;
      const action = target.dataset.action;
      const itemId = target.dataset.id;
      const periodKey = target.dataset.period || undefined;
      if (action === 'step') {
        const delta = Number(target.dataset.delta);
        if (!isNaN(delta)) applyDelta(itemId, delta, periodKey);
      } else if (action === 'manual') {
        openValueModal(itemId, periodKey);
      }
    };
    document.getElementById('today-items-list').addEventListener('click', handleItemListClick);
    document.getElementById('weekly-items-list').addEventListener('click', handleItemListClick);
    document.getElementById('yearly-items-list').addEventListener('click', handleItemListClick);

    // Progress item chip selection
    document.getElementById('progress-item-chips').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-progress-item]');
      if (!btn) return;
      state.progressItemId = btn.dataset.progressItem;
      renderProgressTab();
    });

    // Manage items actions (reorder within same frequency group)
    const handleManageClick = (e) => {
      const btn = e.target.closest('[data-manage]');
      if (!btn) return;
      const action = btn.dataset.manage;
      const id = btn.dataset.id;
      const item = getItemById(id);
      if (!item) return;

      if (action === 'edit') {
        openItemModal(id);
      } else if (action === 'toggle') {
        item.active = item.active === false;
        markItemsDirtyAndSync();
        showToast(item.active ? `${item.name} diaktifkan semula.` : `${item.name} diarkibkan.`);
      } else if (action === 'delete') {
        if (!confirm(`Padam item "${item.name}"? Rekod lama dalam Google Sheets tidak dipadam.`)) return;
        state.items = state.items.filter((it) => it.id !== id);
        markItemsDirtyAndSync();
        showToast(`${item.name} dipadam.`);
      } else if (action === 'up' || action === 'down') {
        const group = getActiveItems(normalizeFreq(item.frequency));
        const idx = group.findIndex((it) => it.id === id);
        const swapIdx = action === 'up' ? idx - 1 : idx + 1;
        if (idx >= 0 && swapIdx >= 0 && swapIdx < group.length) {
          const a = group[idx];
          const b = group[swapIdx];
          const tmpOrder = a.sortOrder;
          a.sortOrder = b.sortOrder;
          b.sortOrder = tmpOrder;
          if (a.sortOrder === b.sortOrder) {
            group.forEach((it, i) => { it.sortOrder = i + 1; });
          }
          markItemsDirtyAndSync();
        }
      }
    };
    ['manage-daily-list', 'manage-weekly-list', 'manage-yearly-list', 'manage-archived-list'].forEach((id) => {
      document.getElementById(id).addEventListener('click', handleManageClick);
    });

    // Close modals
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.classList.add('hidden');
      });
    });

    // Value modal mode pills & save
    document.querySelectorAll('#value-mode-pills .mode-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        state.valueModal.mode = pill.dataset.inputMode;
        document.querySelectorAll('#value-mode-pills .mode-pill').forEach((p) => p.classList.remove('active'));
        pill.classList.add('active');
        const input = document.getElementById('value-modal-input');
        if (state.valueModal.mode === 'add') input.value = '';
        input.focus();
      });
    });
    document.getElementById('value-modal-save').addEventListener('click', () => {
      const raw = document.getElementById('value-modal-input').value.trim();
      const num = Number(raw);
      if (raw === '' || isNaN(num)) {
        showToast('Sila masukkan nombor yang sah.', 'error');
        return;
      }
      const { itemId, periodKey, mode } = state.valueModal;
      if (mode === 'add') {
        const cur = getLogValue(periodKey, itemId) || 0;
        updateLogValue(itemId, cur + num, periodKey);
      } else {
        updateLogValue(itemId, num, periodKey);
      }
      closeModal('value-modal');
    });

    // Item modal pickers & submit
    document.getElementById('emoji-picker-grid').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-emoji]');
      if (!btn) return;
      state.itemModal.icon = btn.dataset.emoji;
      syncPickerSelection();
    });
    document.getElementById('color-picker-row').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-color]');
      if (!btn) return;
      state.itemModal.color = btn.dataset.color;
      syncPickerSelection();
    });
    document.getElementById('item-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const editId = document.getElementById('item-form-id').value.trim();
      const name = document.getElementById('item-form-name').value.trim();
      const frequency = normalizeFreq(document.getElementById('item-form-frequency').value);
      const mode = document.getElementById('item-form-mode').value === 'measurement' ? 'measurement' : 'cumulative';
      const unit = document.getElementById('item-form-unit').value.trim();
      const target = Number(document.getElementById('item-form-target').value);
      const rawSteps = document.getElementById('item-form-steps').value;
      const stepButtons = rawSteps
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n) => !isNaN(n) && n !== 0);

      if (!name || !unit || isNaN(target)) {
        showToast('Sila lengkapkan maklumat item.', 'error');
        return;
      }

      if (editId) {
        const it = getItemById(editId);
        if (it) {
          it.name = name;
          it.frequency = frequency;
          it.icon = state.itemModal.icon;
          it.color = state.itemModal.color;
          it.mode = mode;
          it.unit = unit;
          it.target = target;
          it.stepButtons = stepButtons.length ? stepButtons : (mode === 'measurement' ? [-0.5, -0.1, 0.1, 0.5] : [1, 5, 10]);
        }
        showToast(`Item "${name}" dikemas kini.`, 'success');
      } else {
        const maxOrder = state.items.reduce((m, it) => Math.max(m, it.sortOrder || 0), 0);
        const newItem = {
          id: slugifyId(name),
          name,
          frequency,
          icon: state.itemModal.icon,
          color: state.itemModal.color,
          mode,
          unit,
          target,
          stepButtons: stepButtons.length ? stepButtons : (mode === 'measurement' ? [-0.5, -0.1, 0.1, 0.5] : [1, 5, 10]),
          active: true,
          sortOrder: maxOrder + 1
        };
        state.items.push(newItem);
        if (frequency === 'daily') state.progressItemId = newItem.id;
        showToast(`Item "${name}" (${freqLabel(frequency)}) ditambah!`, 'success');
      }

      closeModal('item-modal');
      markItemsDirtyAndSync();
    });

    // Settings form
    document.getElementById('sync-settings-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      state.settings.scriptUrl = document.getElementById('setting-script-url').value.trim();
      state.settings.scriptToken = document.getElementById('setting-script-token').value.trim();
      saveSettingsLocal();

      if (!state.settings.scriptUrl) {
        state.syncStatus = 'local';
        state.syncMessage = 'URL dikosongkan. App berjalan dalam mod lokal.';
        updateSyncUI();
        showToast('Tetapan disimpan (mod lokal).');
        return;
      }

      if (Object.keys(state.queue.logs).length === 0 && !state.queue.itemsDirty) {
        state.queue.itemsDirty = true;
        saveQueueLocal();
      }
      await flushSyncQueue(true);
    });

    document.getElementById('pull-sync-btn').addEventListener('click', () => {
      state.settings.scriptUrl = document.getElementById('setting-script-url').value.trim();
      state.settings.scriptToken = document.getElementById('setting-script-token').value.trim();
      saveSettingsLocal();
      pullFromSheets(true);
    });

    // Toggles
    document.getElementById('toggle-dark-mode').addEventListener('change', (e) => {
      state.settings.darkMode = e.target.checked;
      saveSettingsLocal();
      applyTheme();
    });
    document.getElementById('toggle-celebration').addEventListener('change', (e) => {
      state.settings.celebration = e.target.checked;
      saveSettingsLocal();
    });

    // Backup & Restore
    document.getElementById('export-json-btn').addEventListener('click', exportJson);
    document.getElementById('export-csv-btn').addEventListener('click', exportCsv);
    document.getElementById('import-json-btn').addEventListener('click', () => {
      document.getElementById('import-file-input').click();
    });
    document.getElementById('import-file-input').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || '{}'));
          if (Array.isArray(parsed.items)) {
            state.items = parsed.items.map((it, idx) => normalizeItem(it, idx));
            saveItemsLocal();
            state.queue.itemsDirty = true;
          }
          if (parsed.logs && typeof parsed.logs === 'object') {
            state.logs = { ...state.logs, ...parsed.logs };
            saveLogsLocal();
          }
          saveQueueLocal();
          renderAll();
          showToast('Backup berjaya diimport!', 'success');
        } catch (_) {
          showToast('Fail JSON tidak sah.', 'error');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    // Network listeners
    window.addEventListener('online', () => {
      updateSyncUI();
      if (state.settings.scriptUrl) flushSyncQueue(false);
    });
    window.addEventListener('offline', () => updateSyncUI());
  }

  // Register Service Worker
  function registerSW() {
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  // Boot
  function init() {
    loadState();
    buildPickers();
    applyTheme();
    bindEvents();
    renderAll();
    registerSW();

    if (state.settings.scriptUrl && navigator.onLine) {
      if (Object.keys(state.queue.logs).length > 0 || state.queue.itemsDirty) {
        flushSyncQueue(false);
      } else {
        pullFromSheets(false);
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
