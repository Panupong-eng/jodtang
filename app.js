/* ==========================================================================
   จดตังค์ — Student Daily Expense Tracker (Vanilla JS, LocalStorage)
   ========================================================================== */

(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     1. Constants & Defaults
     ------------------------------------------------------------------------ */
  const STORAGE_TX_KEY = 'jodtang_transactions_v1';
  const STORAGE_SETTINGS_KEY = 'jodtang_settings_v1';

  const DEFAULT_QUICK_PRESETS = [
    { id: 'qp_food', label: 'ค่าข้าว', amount: 50, category: 'food' },
    { id: 'qp_snack', label: 'น้ำ/ขนม', amount: 30, category: 'snack' },
    { id: 'qp_transport', label: 'น้ำมัน/เดินทาง', amount: 40, category: 'transport' },
  ];

  const DEFAULT_SETTINGS = {
    dailyBudget: 200,
    theme: null, // 'light' | 'dark' | null (follow prefers-color-scheme)
    quickAmounts: {
      food: 50,
      snack: 30,
      transport: 40,
    },
    quickPresets: DEFAULT_QUICK_PRESETS.map((p) => ({ ...p })),
  };

  const CATEGORIES = {
    expense: [
      { id: 'food', label: 'ค่าข้าว', colorVar: '--cat-food' },
      { id: 'snack', label: 'น้ำ/ขนม', colorVar: '--cat-snack' },
      { id: 'transport', label: 'เดินทาง/น้ำมัน', colorVar: '--cat-transport' },
      { id: 'other', label: 'อื่น ๆ', colorVar: '--cat-other' },
    ],
    income: [
      { id: 'allowance', label: 'ค่าขนม/เบี้ยเลี้ยง', colorVar: '--cat-allowance' },
      { id: 'parttime', label: 'งานพิเศษ', colorVar: '--cat-parttime' },
      { id: 'income_other', label: 'ทุน/อื่น ๆ', colorVar: '--cat-income-other' },
    ],
  };

  const CATEGORY_MAP = new Map();
  CATEGORIES.expense.forEach((c) => CATEGORY_MAP.set(c.id, { ...c, type: 'expense' }));
  CATEGORIES.income.forEach((c) => CATEGORY_MAP.set(c.id, { ...c, type: 'income' }));

  const CATEGORY_ICONS = {
    food: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16a8 8 0 0 1-16 0z"></path><path d="M8 12V7M12 12V5M16 12V8"></path></svg>',
    snack: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 8h10l-1 11a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2L7 8z"></path><path d="M5 8h14M13 8l2-5"></path></svg>',
    transport: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6.5" cy="17.5" r="2.5"></circle><circle cx="17.5" cy="17.5" r="2.5"></circle><path d="M9 17.5h6l-1.5-6h-5L6.5 17.5M14 7h2.5l1 4.5"></path></svg>',
    other: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="7" height="7" rx="1.5"></rect><rect x="13" y="4" width="7" height="7" rx="1.5"></rect><rect x="4" y="13" width="7" height="7" rx="1.5"></rect><path d="M16.5 13v7M13 16.5h7"></path></svg>',
    allowance: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2.5"></rect><circle cx="12" cy="12" r="2.5"></circle></svg>',
    parttime: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2.5"></rect><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>',
    income_other: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>',
  };

  const TRASH_ICON = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m5 0V4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v2"></path></svg>';

  const THAI_DAYS_SHORT = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
  const THAI_MONTHS_SHORT = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const THAI_MONTHS_FULL = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];

  /* ------------------------------------------------------------------------
     2. State & Storage Layer
     ------------------------------------------------------------------------ */
  let state = {
    transactions: [],
    settings: cloneDefaultSettings(),
    activeTab: 'daily', // 'daily' | 'summary' | 'data'
    selectedDate: getLocalDateKey(new Date()),
    summaryPeriod: 'week', // 'week' | 'month'
    summaryOffset: 0, // 0 = current week/month, -1 = previous, ...
    editingTxId: null,
    sheetType: 'expense',
    sheetCategory: 'food',
    editingPresetId: null,
    presetSheetCategory: 'food',
    selectedBarDate: null,
  };

  let undoAction = null;
  let toastTimer = null;
  let toastHideTimer = null;
  let lastBarDays = new Map();

  function cloneDefaultSettings() {
    return {
      dailyBudget: DEFAULT_SETTINGS.dailyBudget,
      theme: DEFAULT_SETTINGS.theme,
      quickAmounts: { ...DEFAULT_SETTINGS.quickAmounts },
      quickPresets: DEFAULT_QUICK_PRESETS.map((p) => ({ ...p })),
    };
  }

  function sanitizePreset(item) {
    if (!item || typeof item !== 'object') return null;
    const label = String(item.label || '').trim().slice(0, 20);
    const amount = Number(item.amount);
    if (!label || !Number.isFinite(amount) || amount <= 0) return null;
    const category = CATEGORIES.expense.some((c) => c.id === item.category) ? item.category : 'other';
    const id = typeof item.id === 'string' && item.id.trim()
      ? item.id.trim()
      : `qp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    return { id, label, amount: roundMoney(amount), category };
  }

  function syncLegacyQuickAmounts() {
    for (const key of ['food', 'snack', 'transport']) {
      const match = state.settings.quickPresets.find((p) => p.category === key);
      if (match) state.settings.quickAmounts[key] = match.amount;
    }
  }

  function loadData() {
    try {
      const rawTx = localStorage.getItem(STORAGE_TX_KEY);
      if (rawTx) {
        const parsed = JSON.parse(rawTx);
        if (Array.isArray(parsed)) {
          state.transactions = parsed.filter(isValidTransaction);
        }
      }
    } catch (err) {
      console.warn('Failed to parse transactions from localStorage:', err);
      state.transactions = [];
    }

    try {
      const rawSettings = localStorage.getItem(STORAGE_SETTINGS_KEY);
      if (rawSettings) {
        const parsed = JSON.parse(rawSettings);
        if (parsed && typeof parsed === 'object') {
          const budget = Number(parsed.dailyBudget);
          const legacyAmounts = {
            food: sanitizePositive(parsed.quickAmounts?.food, DEFAULT_SETTINGS.quickAmounts.food),
            snack: sanitizePositive(parsed.quickAmounts?.snack, DEFAULT_SETTINGS.quickAmounts.snack),
            transport: sanitizePositive(parsed.quickAmounts?.transport, DEFAULT_SETTINGS.quickAmounts.transport),
          };
          const migratedPresets = Array.isArray(parsed.quickPresets)
            ? parsed.quickPresets.map(sanitizePreset).filter(Boolean)
            : [
                { id: 'qp_food', label: 'ค่าข้าว', amount: legacyAmounts.food, category: 'food' },
                { id: 'qp_snack', label: 'น้ำ/ขนม', amount: legacyAmounts.snack, category: 'snack' },
                { id: 'qp_transport', label: 'น้ำมัน/เดินทาง', amount: legacyAmounts.transport, category: 'transport' },
              ];
          state.settings = {
            dailyBudget: Number.isFinite(budget) && budget >= 0 ? budget : DEFAULT_SETTINGS.dailyBudget,
            theme: parsed.theme === 'light' || parsed.theme === 'dark' ? parsed.theme : null,
            quickAmounts: legacyAmounts,
            quickPresets: migratedPresets,
          };
        }
      }
    } catch (err) {
      console.warn('Failed to parse settings from localStorage:', err);
      state.settings = cloneDefaultSettings();
    }
  }

  function saveTransactions() {
    try {
      localStorage.setItem(STORAGE_TX_KEY, JSON.stringify(state.transactions));
    } catch (err) {
      showToast('บันทึกข้อมูลไม่สำเร็จ (พื้นที่เก็บข้อมูลอาจเต็ม)');
      console.error(err);
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(state.settings));
    } catch (err) {
      showToast('บันทึกการตั้งค่าไม่สำเร็จ');
      console.error(err);
    }
  }

  function isValidTransaction(tx) {
    return (
      tx &&
      typeof tx === 'object' &&
      typeof tx.id === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(tx.date) &&
      (tx.type === 'expense' || tx.type === 'income') &&
      typeof tx.category === 'string' &&
      Number.isFinite(Number(tx.amount)) &&
      Number(tx.amount) > 0
    );
  }

  /* ------------------------------------------------------------------------
     3. Date, Number & Escape Helpers
     ------------------------------------------------------------------------ */
  function getLocalDateKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function parseDateKey(dateKey) {
    const [y, m, d] = dateKey.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function addDays(dateKey, delta) {
    const dt = parseDateKey(dateKey);
    dt.setDate(dt.getDate() + delta);
    return getLocalDateKey(dt);
  }

  function formatThaiDateShort(dateKey) {
    const dt = parseDateKey(dateKey);
    return `${THAI_DAYS_SHORT[dt.getDay()]} ${dt.getDate()} ${THAI_MONTHS_SHORT[dt.getMonth()]} ${dt.getFullYear() + 543}`;
  }

  function formatThaiDateCompact(dateKey) {
    const dt = parseDateKey(dateKey);
    return `${dt.getDate()} ${THAI_MONTHS_SHORT[dt.getMonth()]}`;
  }

  function formatRelativeDateTitle(dateKey) {
    const today = getLocalDateKey(new Date());
    if (dateKey === today) return 'วันนี้';
    if (dateKey === addDays(today, -1)) return 'เมื่อวาน';
    if (dateKey === addDays(today, 1)) return 'พรุ่งนี้';
    const dt = parseDateKey(dateKey);
    return `${THAI_DAYS_SHORT[dt.getDay()]} ${dt.getDate()} ${THAI_MONTHS_SHORT[dt.getMonth()]}`;
  }

  function formatTime(timestamp) {
    if (!timestamp) return '';
    const dt = new Date(timestamp);
    return `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
  }

  function formatMoney(amount, options = {}) {
    const num = Number(amount) || 0;
    const abs = Math.abs(num);
    const hasDecimal = Math.abs(abs - Math.round(abs)) > 0.001;
    const formatted = abs.toLocaleString('th-TH', {
      minimumFractionDigits: hasDecimal ? 2 : 0,
      maximumFractionDigits: 2,
    });
    const sign = options.showPlus && num > 0 ? '+' : num < 0 ? '-' : '';
    return `${sign}฿${formatted}`;
  }

  function roundMoney(num) {
    return Math.round(Number(num) * 100) / 100;
  }

  function sanitizePositive(value, fallback) {
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? roundMoney(n) : fallback;
  }

  function generateId() {
    return `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function getCategoryInfo(categoryId, type) {
    const found = CATEGORY_MAP.get(categoryId);
    if (found) return found;
    return type === 'income' ? CATEGORY_MAP.get('income_other') : CATEGORY_MAP.get('other');
  }

  function getCssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDurationDays(startDate, endDate) {
    const diffMs = endDate.getTime() - startDate.getTime();
    return Math.round(diffMs / 86400000) + 1;
  }

  function getPeriodRange(period, offset) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (period === 'week') {
      // Monday-start week
      const dayOfWeek = today.getDay();
      const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      const start = new Date(today);
      start.setDate(today.getDate() + diffToMonday + offset * 7);
      const end = new Date(start);
      end.setDate(start.getDate() + 6);

      let label = 'สัปดาห์นี้';
      if (offset === -1) label = 'สัปดาห์ที่แล้ว';
      else if (offset === 1) label = 'สัปดาห์หน้า';
      else if (offset !== 0) label = `${formatThaiDateCompact(getLocalDateKey(start))} – ${formatThaiDateCompact(getLocalDateKey(end))}`;

      const sub = `${start.getDate()} ${THAI_MONTHS_SHORT[start.getMonth()]} – ${end.getDate()} ${THAI_MONTHS_SHORT[end.getMonth()]} ${end.getFullYear() + 543}`;
      return { start, end, startKey: getLocalDateKey(start), endKey: getLocalDateKey(end), label, sub, totalDays: 7 };
    }

    const start = new Date(today.getFullYear(), today.getMonth() + offset, 1);
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 0);
    const label = `${THAI_MONTHS_FULL[start.getMonth()]} ${start.getFullYear() + 543}`;
    const sub = offset === 0 ? 'เดือนนี้' : offset === -1 ? 'เดือนที่แล้ว' : `รวม ${end.getDate()} วัน`;
    return {
      start,
      end,
      startKey: getLocalDateKey(start),
      endKey: getLocalDateKey(end),
      label,
      sub,
      totalDays: formatDurationDays(start, end),
    };
  }

  /* ------------------------------------------------------------------------
     4. Theme Management
     ------------------------------------------------------------------------ */
  function getEffectiveTheme() {
    if (state.settings.theme === 'light' || state.settings.theme === 'dark') {
      return state.settings.theme;
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function applyTheme() {
    const theme = getEffectiveTheme();
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.getElementById('meta-theme-color');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#0B1117' : '#F5F6F8');
    }
    // Re-render charts so inline SVG colors sync cleanly
    if (state.activeTab === 'summary') {
      renderSummaryView();
    }
  }

  function toggleTheme() {
    const current = getEffectiveTheme();
    state.settings.theme = current === 'dark' ? 'light' : 'dark';
    saveSettings();
    applyTheme();
  }

  /* ------------------------------------------------------------------------
     5. Core CRUD Operations
     ------------------------------------------------------------------------ */
  function addTransaction({ date, type, category, amount, note }) {
    const tx = {
      id: generateId(),
      date: date || state.selectedDate,
      type: type === 'income' ? 'income' : 'expense',
      category: category || (type === 'income' ? 'allowance' : 'other'),
      amount: roundMoney(amount),
      note: (note || '').trim().slice(0, 60),
      createdAt: Date.now(),
    };
    state.transactions.push(tx);
    saveTransactions();
    renderAll();
    return tx;
  }

  function updateTransaction(id, updates) {
    const idx = state.transactions.findIndex((t) => t.id === id);
    if (idx === -1) return null;
    state.transactions[idx] = {
      ...state.transactions[idx],
      date: updates.date,
      type: updates.type,
      category: updates.category,
      amount: roundMoney(updates.amount),
      note: (updates.note || '').trim().slice(0, 60),
    };
    saveTransactions();
    renderAll();
    return state.transactions[idx];
  }

  function deleteTransaction(id, withUndo = true) {
    const idx = state.transactions.findIndex((t) => t.id === id);
    if (idx === -1) return;
    const removed = state.transactions[idx];
    state.transactions.splice(idx, 1);
    saveTransactions();
    renderAll();

    if (withUndo) {
      const cat = getCategoryInfo(removed.category, removed.type);
      showToast(`ลบ "${removed.note || cat.label}" แล้ว`, () => {
        state.transactions.splice(Math.min(idx, state.transactions.length), 0, removed);
        saveTransactions();
        renderAll();
        showToast('กู้คืนรายการแล้ว');
      });
    }
  }

  function handleQuickAdd(target) {
    if (target === 'other') {
      openTxSheet({ mode: 'create', type: 'expense', category: 'other' });
      return;
    }

    const preset = state.settings.quickPresets.find((p) => p.id === target)
      || state.settings.quickPresets.find((p) => p.category === target);

    const catId = preset ? preset.category : (CATEGORIES.expense.some((c) => c.id === target) ? target : 'other');
    const amount = preset
      ? preset.amount
      : sanitizePositive(state.settings.quickAmounts[catId], DEFAULT_SETTINGS.quickAmounts[catId] || 50);
    const cat = getCategoryInfo(catId, 'expense');
    const displayLabel = preset ? preset.label : cat.label;
    const note = preset && preset.label !== cat.label ? preset.label : '';

    const created = addTransaction({
      date: state.selectedDate,
      type: 'expense',
      category: catId,
      amount,
      note,
    });

    showToast(`หัก ${displayLabel} -${formatMoney(amount)} แล้ว`, () => {
      state.transactions = state.transactions.filter((t) => t.id !== created.id);
      saveTransactions();
      renderAll();
      showToast('ยกเลิกรายการแล้ว');
    });
  }

  /* ------------------------------------------------------------------------
     6. Sample Data Generator (Realistic 30-day Thai Student History)
     ------------------------------------------------------------------------ */
  function generateSampleTransactions() {
    const todayKey = getLocalDateKey(new Date());
    const samples = [];

    const foodNotes = ['ข้าวกะเพราไข่ดาว', 'ก๋วยเตี๋ยวต้มยำ', 'ข้าวหมูทอด', 'ข้าวแกงโรงอาหาร', 'ข้าวผัดไก่', 'ราเมงหน้ามอ', 'ข้าวมันไก่', 'บะหมี่หมูแดง'];
    const snackNotes = ['ชานมไข่มุก', 'กาแฟเย็น', 'ขนมปังเซเว่น', 'น้ำเปล่า', 'ไอติม', 'ชาเขียว', 'โตเกียว'];
    const transportNotes = ['วินมอเตอร์ไซค์', 'เติมน้ำมัน', 'รถเมล์ไปมอ', 'BTS', 'Grab กลับหอ'];
    const otherNotes = ['ค่าชีทเรียน', 'ถ่ายเอกสาร', 'อุปกรณ์เครื่องเขียน', 'ซักผ้าหยอดเหรียญ', 'ค่าเน็ตมือถือ'];

    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const now = Date.now();

    for (let offset = 29; offset >= 0; offset -= 1) {
      const dateKey = addDays(todayKey, -offset);
      const dt = parseDateKey(dateKey);
      const isWeekend = dt.getDay() === 0 || dt.getDay() === 6;
      const baseTime = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate(), 8, 0).getTime();

      // Weekly allowance on Mondays or start of sample
      if (dt.getDay() === 1 || offset === 29) {
        samples.push({
          id: `sample_${dateKey}_allow`,
          date: dateKey,
          type: 'income',
          category: 'allowance',
          amount: 1500,
          note: 'ค่าขนมรายสัปดาห์',
          createdAt: baseTime + 10 * 60000,
        });
      }

      // Occasional part-time income
      if (offset === 18 || offset === 5) {
        samples.push({
          id: `sample_${dateKey}_pt`,
          date: dateKey,
          type: 'income',
          category: 'parttime',
          amount: offset === 18 ? 600 : 450,
          note: offset === 18 ? 'สอนพิเศษน้องมัธยม' : 'ช่วยงานอีเวนต์คณะ',
          createdAt: baseTime + 10 * 3600000,
        });
      }

      // Meals (1-2 per day)
      const lunchAmt = [45, 50, 55, 60, 65][Math.floor(Math.random() * 5)];
      samples.push({
        id: `sample_${dateKey}_f1`,
        date: dateKey,
        type: 'expense',
        category: 'food',
        amount: lunchAmt,
        note: pick(foodNotes),
        createdAt: baseTime + 4 * 3600000 + Math.floor(Math.random() * 40) * 60000,
      });

      if (offset > 0 || Math.random() > 0.25) {
        const dinnerAmt = isWeekend ? [75, 85, 95, 110][Math.floor(Math.random() * 4)] : [45, 50, 60, 70][Math.floor(Math.random() * 4)];
        samples.push({
          id: `sample_${dateKey}_f2`,
          date: dateKey,
          type: 'expense',
          category: 'food',
          amount: dinnerAmt,
          note: pick(foodNotes),
          createdAt: baseTime + 10 * 3600000 + Math.floor(Math.random() * 45) * 60000,
        });
      }

      // Snacks / drinks
      if (Math.random() > 0.25) {
        samples.push({
          id: `sample_${dateKey}_s1`,
          date: dateKey,
          type: 'expense',
          category: 'snack',
          amount: [20, 25, 30, 35, 45, 55][Math.floor(Math.random() * 6)],
          note: pick(snackNotes),
          createdAt: baseTime + 6 * 3600000 + Math.floor(Math.random() * 50) * 60000,
        });
      }

      // Transport
      if (!isWeekend || Math.random() > 0.5) {
        samples.push({
          id: `sample_${dateKey}_t1`,
          date: dateKey,
          type: 'expense',
          category: 'transport',
          amount: Math.random() > 0.8 ? 100 : [20, 30, 40, 45][Math.floor(Math.random() * 4)],
          note: pick(transportNotes),
          createdAt: baseTime + 1 * 3600000 + Math.floor(Math.random() * 30) * 60000,
        });
      }

      // Occasional other expense
      if (offset % 4 === 1) {
        samples.push({
          id: `sample_${dateKey}_o1`,
          date: dateKey,
          type: 'expense',
          category: 'other',
          amount: [25, 40, 60, 80, 120][Math.floor(Math.random() * 5)],
          note: pick(otherNotes),
          createdAt: baseTime + 8 * 3600000,
        });
      }
    }

    // Ensure timestamps never exceed current time for today
    return samples.map((item) => ({
      ...item,
      createdAt: Math.min(item.createdAt, now - Math.floor(Math.random() * 600000)),
    }));
  }

  /* ------------------------------------------------------------------------
     7. CSV Export & Import (RFC 4180 + UTF-8 BOM for Thai in Excel)
     ------------------------------------------------------------------------ */
  function csvEscape(value) {
    let str = value == null ? '' : String(value);
    // Neutralize spreadsheet formula injection on string cells
    if (/^[=+\-@\t\r]/.test(str)) {
      str = `'${str}`;
    }
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function exportCsv() {
    if (state.transactions.length === 0) {
      showToast('ยังไม่มีข้อมูลให้ส่งออก');
      return;
    }

    const sorted = [...state.transactions].sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return (a.createdAt || 0) - (b.createdAt || 0);
    });

    const header = ['id', 'date', 'type', 'category', 'category_label', 'amount', 'note', 'createdAt'];
    const lines = [header.join(',')];

    for (const tx of sorted) {
      const cat = getCategoryInfo(tx.category, tx.type);
      const row = [
        csvEscape(tx.id),
        csvEscape(tx.date),
        csvEscape(tx.type),
        csvEscape(tx.category),
        csvEscape(cat.label),
        String(tx.amount),
        csvEscape(tx.note || ''),
        String(tx.createdAt || ''),
      ];
      lines.push(row.join(','));
    }

    const csvContent = '\uFEFF' + lines.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `jodtang-expenses-${getLocalDateKey(new Date())}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    showToast(`ส่งออก ${sorted.length} รายการเป็น CSV แล้ว`);
  }

  function parseCsvRows(text) {
    // Strip UTF-8 BOM if present
    const src = text.replace(/^\uFEFF/, '');
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;

    for (let i = 0; i < src.length; i += 1) {
      const ch = src[i];
      if (inQuotes) {
        if (ch === '"') {
          if (src[i + 1] === '"') {
            field += '"';
            i += 1;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field);
        field = '';
      } else if (ch === '\r') {
        if (src[i + 1] === '\n') i += 1;
        row.push(field);
        if (row.some((c) => c.trim() !== '')) rows.push(row);
        row = [];
        field = '';
      } else if (ch === '\n') {
        row.push(field);
        if (row.some((c) => c.trim() !== '')) rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }

    row.push(field);
    if (row.some((c) => c.trim() !== '')) rows.push(row);
    return rows;
  }

  function stripFormulaGuard(val) {
    const str = String(val || '').trim();
    if (str.startsWith("'") && /^'[=+\-@]/.test(str)) {
      return str.slice(1);
    }
    return str;
  }

  function mapCategoryFromCsv(rawCat, rawLabel, type) {
    const c = (rawCat || '').trim().toLowerCase();
    if (CATEGORY_MAP.has(c) && CATEGORY_MAP.get(c).type === type) return c;

    const label = (rawLabel || rawCat || '').trim();
    for (const item of CATEGORIES[type]) {
      if (item.label === label) return item.id;
    }

    if (type === 'expense') {
      if (/ข้าว|อาหาร|กิน/.test(label)) return 'food';
      if (/น้ำ|ขนม|ชา|กาแฟ/.test(label)) return 'snack';
      if (/เดินทาง|น้ำมัน|รถ|วิน|bts/i.test(label)) return 'transport';
      return 'other';
    }
    if (/ขนม|เบี้ยเลี้ยง|พ่อ|แม่/.test(label)) return 'allowance';
    if (/งาน|พิเศษ|สอน/.test(label)) return 'parttime';
    return 'income_other';
  }

  function handleCsvFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const rows = parseCsvRows(String(reader.result || ''));
        if (rows.length < 2) {
          showToast('ไฟล์ CSV ไม่มีรายการข้อมูล');
          return;
        }

        const headers = rows[0].map((h) => h.trim().toLowerCase());
        const findCol = (...names) => headers.findIndex((h) => names.includes(h));

        const colId = findCol('id');
        const colDate = findCol('date', 'วันที่');
        const colType = findCol('type', 'ประเภท');
        const colCat = findCol('category', 'หมวด', 'หมวดหมู่');
        const colCatLabel = findCol('category_label', 'ชื่อหมวด', 'ชื่อหมวดหมู่');
        const colAmount = findCol('amount', 'จำนวนเงิน', 'ยอด');
        const colNote = findCol('note', 'หมายเหตุ', 'รายละเอียด');
        const colCreated = findCol('createdat', 'created_at', 'เวลา');

        if (colDate === -1 || colAmount === -1) {
          openModal({
            title: 'รูปแบบไฟล์ไม่ถูกต้อง',
            bodyHtml: '<p>ไม่พบคอลัมน์ที่จำเป็น (<code>date</code> และ <code>amount</code>)</p><p style="margin-top:6px;">แนะนำให้ลองส่งออกไฟล์ CSV จากแอปนี้ก่อนเพื่อดูรูปแบบหัวตารางที่รองรับ</p>',
            actions: [{ label: 'ปิด', className: 'btn btn-primary btn-full', onClick: closeModal }],
          });
          return;
        }

        const valid = [];
        let skipped = 0;

        for (let i = 1; i < rows.length; i += 1) {
          const r = rows[i];
          const dateVal = (r[colDate] || '').trim();
          const amtVal = Number(String(r[colAmount] || '').replace(/[,฿\s]/g, ''));

          if (!/^\d{4}-\d{2}-\d{2}$/.test(dateVal) || !Number.isFinite(amtVal) || amtVal <= 0) {
            skipped += 1;
            continue;
          }

          const rawType = colType !== -1 ? String(r[colType] || '').trim().toLowerCase() : 'expense';
          const type = rawType === 'income' || rawType === 'รายรับ' ? 'income' : 'expense';
          const category = mapCategoryFromCsv(colCat !== -1 ? r[colCat] : '', colCatLabel !== -1 ? r[colCatLabel] : '', type);
          const id = colId !== -1 && (r[colId] || '').trim() ? (r[colId] || '').trim() : generateId();
          const note = colNote !== -1 ? stripFormulaGuard(r[colNote]).slice(0, 60) : '';
          const createdNum = colCreated !== -1 ? Number(r[colCreated]) : NaN;
          const createdAt = Number.isFinite(createdNum) && createdNum > 0
            ? createdNum
            : parseDateKey(dateVal).getTime() + 12 * 3600000;

          valid.push({
            id,
            date: dateVal,
            type,
            category,
            amount: roundMoney(amtVal),
            note,
            createdAt,
          });
        }

        if (valid.length === 0) {
          openModal({
            title: 'ไม่พบรายการที่นำเข้าได้',
            bodyHtml: `<p>ตรวจสอบแล้วพบ ${skipped} แถวที่ไม่ผ่านเงื่อนไข (วันที่ต้องเป็น <code>YYYY-MM-DD</code> และยอดเงินมากกว่า 0)</p>`,
            actions: [{ label: 'ปิด', className: 'btn btn-primary btn-full', onClick: closeModal }],
          });
          return;
        }

        const previewItems = valid.slice(0, 3).map((tx) => {
          const cat = getCategoryInfo(tx.category, tx.type);
          const sign = tx.type === 'income' ? '+' : '-';
          return `<div>${escapeHtml(tx.date)} · ${escapeHtml(tx.note || cat.label)} · <strong>${sign}${formatMoney(tx.amount)}</strong></div>`;
        }).join('');

        openModal({
          title: 'พร้อมนำเข้าไฟล์ CSV',
          bodyHtml: `
            <p>พบรายการที่นำเข้าได้ <strong>${valid.length} รายการ</strong>${skipped > 0 ? ` (ข้ามแถวที่ผิดรูปแบบ ${skipped} แถว)` : ''}</p>
            <div class="modal-preview-list">
              ${previewItems}
              ${valid.length > 3 ? `<div style="color:var(--text-muted)">… และอีก ${valid.length - 3} รายการ</div>` : ''}
            </div>
          `,
          actions: [
            {
              label: 'รวมต่อจากข้อมูลเดิม (แนะนำ)',
              className: 'btn btn-primary btn-full',
              onClick: () => {
                const existingIds = new Set(state.transactions.map((t) => t.id));
                let added = 0;
                for (const item of valid) {
                  if (!existingIds.has(item.id)) {
                    state.transactions.push(item);
                    existingIds.add(item.id);
                    added += 1;
                  }
                }
                saveTransactions();
                renderAll();
                closeModal();
                showToast(`นำเข้าเพิ่ม ${added} รายการแล้ว`);
              },
            },
            {
              label: 'แทนที่ข้อมูลทั้งหมด',
              className: 'btn btn-danger-ghost btn-full',
              onClick: () => {
                state.transactions = valid;
                saveTransactions();
                renderAll();
                closeModal();
                showToast(`แทนที่ด้วย ${valid.length} รายการแล้ว`);
              },
            },
            {
              label: 'ยกเลิก',
              className: 'btn btn-secondary btn-full',
              onClick: closeModal,
            },
          ],
        });
      } catch (err) {
        console.error(err);
        showToast('อ่านไฟล์ CSV ไม่สำเร็จ');
      }
    };
    reader.onerror = () => showToast('ไม่สามารถเปิดไฟล์นี้ได้');
    reader.readAsText(file, 'utf-8');
  }

  /* ------------------------------------------------------------------------
     8. UI Rendering
     ------------------------------------------------------------------------ */
  function renderAll() {
    renderDailyView();
    renderQuickDock();
    renderSummaryView();
    renderDataView();
  }

  function renderDailyView() {
    const todayKey = getLocalDateKey(new Date());
    const dateKey = state.selectedDate;

    document.getElementById('daily-date-label').textContent = formatRelativeDateTitle(dateKey);
    document.getElementById('daily-date-sub').textContent = formatThaiDateShort(dateKey);
    document.getElementById('daily-date-input').value = dateKey;
    document.getElementById('btn-go-today').hidden = dateKey === todayKey;

    const dayTx = state.transactions
      .filter((t) => t.date === dateKey)
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    let totalIncome = 0;
    let totalExpense = 0;
    for (const tx of dayTx) {
      if (tx.type === 'income') totalIncome += tx.amount;
      else totalExpense += tx.amount;
    }
    const net = roundMoney(totalIncome - totalExpense);

    const netEl = document.getElementById('daily-net');
    netEl.textContent = formatMoney(net, { showPlus: net > 0 });
    netEl.classList.toggle('is-positive', net > 0);
    netEl.classList.toggle('is-negative', net < 0);

    document.getElementById('daily-income').textContent = totalIncome > 0 ? `+${formatMoney(totalIncome)}` : '฿0';
    document.getElementById('daily-expense').textContent = totalExpense > 0 ? `-${formatMoney(totalExpense)}` : '฿0';

    // Daily Budget Bar
    const budget = state.settings.dailyBudget;
    const budgetSection = document.getElementById('budget-section');
    const budgetFill = document.getElementById('budget-fill');
    const budgetBar = document.getElementById('budget-progressbar');
    const budgetText = document.getElementById('budget-status-text');
    const budgetHint = document.getElementById('budget-hint');
    const budgetPctEl = document.getElementById('budget-pct');

    budgetSection.classList.remove('is-warning', 'is-over');

    if (budget <= 0) {
      budgetText.textContent = 'ยังไม่ได้ตั้งงบรายวัน';
      budgetFill.style.width = '0%';
      budgetFill.style.opacity = '0';
      budgetBar.setAttribute('aria-valuenow', '0');
      budgetHint.textContent = 'แตะ "ตั้งงบ" เพื่อเปิดแจ้งเตือน';
      budgetPctEl.textContent = '—';
    } else {
      const pct = Math.round((totalExpense / budget) * 1000) / 10;
      const pctDisplay = Number.isInteger(pct) ? `${pct}%` : `${pct.toFixed(1)}%`;
      const clampedWidth = Math.min(100, Math.max(0, pct));

      budgetText.textContent = `งบรายวัน ${formatMoney(totalExpense)} / ${formatMoney(budget)}`;
      budgetFill.style.width = `${clampedWidth}%`;
      budgetFill.style.opacity = clampedWidth > 0 ? '1' : '0';
      budgetBar.setAttribute('aria-valuenow', String(Math.round(clampedWidth)));
      budgetPctEl.textContent = pctDisplay;

      const remaining = roundMoney(budget - totalExpense);
      if (totalExpense > budget) {
        budgetSection.classList.add('is-over');
        budgetHint.textContent = `เกินงบแล้ว ${formatMoney(Math.abs(remaining))}`;
      } else if (pct === 100) {
        budgetSection.classList.add('is-over');
        budgetHint.textContent = 'ใช้เต็มงบวันนี้แล้ว';
      } else if (pct >= 80) {
        budgetSection.classList.add('is-warning');
        budgetHint.textContent = `ใกล้เต็มงบ! เหลืออีก ${formatMoney(remaining)}`;
      } else {
        budgetHint.textContent = `เหลืองบใช้ได้อีก ${formatMoney(remaining)}`;
      }
    }

    // Transaction List
    document.getElementById('daily-count').textContent = String(dayTx.length);
    const listEl = document.getElementById('daily-tx-list');
    const emptyEl = document.getElementById('daily-empty');
    const hintEl = document.getElementById('daily-list-hint');

    if (dayTx.length === 0) {
      listEl.innerHTML = '';
      emptyEl.hidden = false;
      hintEl.hidden = true;
      return;
    }

    emptyEl.hidden = true;
    hintEl.hidden = false;

    listEl.innerHTML = dayTx.map((tx) => {
      const cat = getCategoryInfo(tx.category, tx.type);
      const icon = CATEGORY_ICONS[cat.id] || CATEGORY_ICONS.other;
      const title = tx.note ? escapeHtml(tx.note) : escapeHtml(cat.label);
      const timeStr = formatTime(tx.createdAt);
      const meta = tx.note ? `${escapeHtml(cat.label)}${timeStr ? ` · ${timeStr}` : ''}` : (timeStr || (tx.type === 'income' ? 'รายรับ' : 'รายจ่าย'));
      const amountStr = tx.type === 'income' ? `+${formatMoney(tx.amount)}` : `-${formatMoney(tx.amount)}`;

      return `
        <li class="tx-item">
          <button type="button" class="tx-main-btn" data-edit-id="${escapeHtml(tx.id)}" aria-label="แก้ไข ${title} ${amountStr}">
            <span class="tx-icon cat-${escapeHtml(cat.id)}" aria-hidden="true">${icon}</span>
            <span class="tx-info">
              <span class="tx-title">${title}</span>
              <span class="tx-meta">${meta}</span>
            </span>
            <span class="tx-amount tabular is-${tx.type}">${amountStr}</span>
          </button>
          <button type="button" class="tx-del-btn" data-delete-id="${escapeHtml(tx.id)}" aria-label="ลบ ${title}">${TRASH_ICON}</button>
        </li>
      `;
    }).join('');
  }

  function renderQuickDock() {
    const row = document.getElementById('quick-scroll-row');
    if (!row) return;
    const presets = state.settings.quickPresets;
    row.innerHTML = presets.map((p) => {
      const cat = getCategoryInfo(p.category, 'expense');
      return `
        <button type="button" class="quick-pill" data-preset-id="${escapeHtml(p.id)}" aria-label="หัก ${escapeHtml(p.label)} ${formatMoney(p.amount)}">
          <span class="quick-pill-dot" style="background: var(${cat.colorVar})" aria-hidden="true"></span>
          <span>${escapeHtml(p.label)}</span>
          <span class="quick-pill-amt tabular">-${formatMoney(p.amount)}</span>
        </button>
      `;
    }).join('');
  }

  function renderSummaryView() {
    // Segmented button states
    document.getElementById('btn-period-week').classList.toggle('is-active', state.summaryPeriod === 'week');
    document.getElementById('btn-period-week').setAttribute('aria-selected', String(state.summaryPeriod === 'week'));
    document.getElementById('btn-period-month').classList.toggle('is-active', state.summaryPeriod === 'month');
    document.getElementById('btn-period-month').setAttribute('aria-selected', String(state.summaryPeriod === 'month'));

    const range = getPeriodRange(state.summaryPeriod, state.summaryOffset);
    document.getElementById('summary-period-label').textContent = range.label;
    document.getElementById('summary-period-sub').textContent = range.sub;

    const periodTx = state.transactions.filter((t) => t.date >= range.startKey && t.date <= range.endKey);
    const expenseTx = periodTx.filter((t) => t.type === 'expense');

    let totalIncome = 0;
    let totalExpense = 0;
    const catTotals = new Map();
    const dailyExpense = new Map();
    const dailyIncome = new Map();

    for (const tx of periodTx) {
      if (tx.type === 'income') {
        totalIncome += tx.amount;
        dailyIncome.set(tx.date, (dailyIncome.get(tx.date) || 0) + tx.amount);
      } else {
        totalExpense += tx.amount;
        catTotals.set(tx.category, (catTotals.get(tx.category) || 0) + tx.amount);
        dailyExpense.set(tx.date, (dailyExpense.get(tx.date) || 0) + tx.amount);
      }
    }

    const net = roundMoney(totalIncome - totalExpense);
    // Average per elapsed day for current period so today doesn't deflate future days
    const todayKey = getLocalDateKey(new Date());
    let divisorDays = range.totalDays;
    if (range.startKey <= todayKey && todayKey <= range.endKey) {
      divisorDays = formatDurationDays(range.start, parseDateKey(todayKey));
    }
    const avgPerDay = divisorDays > 0 ? totalExpense / divisorDays : 0;

    document.getElementById('summary-income').textContent = formatMoney(totalIncome);
    document.getElementById('summary-expense').textContent = formatMoney(totalExpense);
    const netEl = document.getElementById('summary-net');
    netEl.textContent = formatMoney(net, { showPlus: net > 0 });
    netEl.classList.toggle('is-income', net > 0);
    netEl.classList.toggle('is-expense', net < 0);
    document.getElementById('summary-avg').textContent = formatMoney(Math.round(avgPerDay));
    document.getElementById('summary-tx-count').textContent = `${expenseTx.length} รายการจ่าย`;

    renderDonutChart(catTotals, totalExpense);
    renderBarChart(range, dailyExpense, dailyIncome);
  }

  function renderDonutChart(catTotals, totalExpense) {
    const donutWrap = document.getElementById('donut-wrap');
    const donutSvg = document.getElementById('donut-chart');
    const legendEl = document.getElementById('category-legend');
    const emptyEl = document.getElementById('summary-empty');

    if (totalExpense <= 0) {
      donutWrap.hidden = true;
      legendEl.innerHTML = '';
      emptyEl.hidden = false;
      return;
    }

    donutWrap.hidden = false;
    emptyEl.hidden = true;
    document.getElementById('donut-total').textContent = formatMoney(totalExpense);

    const rows = CATEGORIES.expense
      .map((cat) => ({
        ...cat,
        amount: roundMoney(catTotals.get(cat.id) || 0),
        color: getCssVar(cat.colorVar),
      }))
      .filter((r) => r.amount > 0)
      .sort((a, b) => b.amount - a.amount);

    const r = 68;
    const circumference = 2 * Math.PI * r;
    let offset = 0;

    const segments = rows.map((item) => {
      const fraction = item.amount / totalExpense;
      const dash = fraction * circumference;
      const seg = `<circle class="donut-segment" cx="90" cy="90" r="${r}" fill="none" stroke="${item.color}" stroke-width="22" stroke-dasharray="${dash.toFixed(2)} ${circumference.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" stroke-linecap="butt"></circle>`;
      offset += dash;
      return seg;
    }).join('');

    donutSvg.innerHTML = `<circle class="donut-track" cx="90" cy="90" r="${r}" fill="none" stroke-width="22"></circle>${segments}`;

    legendEl.innerHTML = rows.map((item) => {
      const pct = (item.amount / totalExpense) * 100;
      const pctLabel = pct < 1 ? '<1%' : `${Math.round(pct)}%`;
      return `
        <li class="legend-row">
          <div class="legend-top">
            <span class="legend-left">
              <span class="legend-dot" style="background:${item.color}"></span>
              <span class="legend-name">${escapeHtml(item.label)}</span>
            </span>
            <span class="legend-right">
              <span class="legend-amount tabular">${formatMoney(item.amount)}</span>
              <span class="legend-pct tabular">${pctLabel}</span>
            </span>
          </div>
          <div class="legend-bar-track">
            <div class="legend-bar-fill" style="width:${Math.max(2, pct).toFixed(1)}%; background:${item.color}"></div>
          </div>
        </li>
      `;
    }).join('');
  }

  function hideBarTooltip() {
    state.selectedBarDate = null;
    const tip = document.getElementById('bar-tooltip');
    if (tip) tip.hidden = true;
    document.querySelectorAll('#bar-chart .bar-hit.is-selected').forEach((el) => el.classList.remove('is-selected'));
  }

  function showBarTooltip(dateKey) {
    const info = lastBarDays.get(dateKey);
    const tip = document.getElementById('bar-tooltip');
    if (!info || !tip) return;

    state.selectedBarDate = dateKey;
    document.querySelectorAll('#bar-chart .bar-hit').forEach((el) => {
      el.classList.toggle('is-selected', el.dataset.barDate === dateKey);
    });

    const netSign = info.net > 0 ? '+' : '';
    const netColor = info.net > 0 ? 'var(--income)' : info.net < 0 ? 'var(--expense)' : 'inherit';
    tip.innerHTML = `
      <div class="bar-tooltip-title">${escapeHtml(formatThaiDateShort(dateKey))}</div>
      <div class="bar-tooltip-row"><span>รายจ่าย</span><span class="tabular">-${formatMoney(info.expense)}</span></div>
      ${info.income > 0 ? `<div class="bar-tooltip-row"><span>รายรับ</span><span class="tabular">+${formatMoney(info.income)}</span></div>` : ''}
      <div class="bar-tooltip-row"><span>สุทธิ</span><span class="bar-tooltip-net tabular" style="color:${netColor}">${netSign}${formatMoney(info.net)}</span></div>
    `;

    tip.style.left = '';
    tip.hidden = false;
  }

  function renderBarChart(range, dailyExpense, dailyIncome = new Map()) {
    const svg = document.getElementById('bar-chart');
    const budgetLegend = document.getElementById('bar-budget-legend');
    const budget = state.settings.dailyBudget;
    budgetLegend.textContent = budget > 0 ? `เส้นประ = งบ ${formatMoney(budget)} · แตะดูยอด` : 'แตะแท่งเพื่อดูยอด';

    const width = 360;
    const height = 175;
    const padLeft = 10;
    const padRight = 10;
    const padTop = 18;
    const padBottom = 26;
    const chartW = width - padLeft - padRight;
    const chartH = height - padTop - padBottom;

    lastBarDays = new Map();
    const days = [];
    for (let i = 0; i < range.totalDays; i += 1) {
      const key = addDays(range.startKey, i);
      const dt = parseDateKey(key);
      const expense = roundMoney(dailyExpense.get(key) || 0);
      const income = roundMoney(dailyIncome.get(key) || 0);
      days.push({
        key,
        dayNum: dt.getDate(),
        dayShort: THAI_DAYS_SHORT[dt.getDay()].replace('.', ''),
        value: expense,
        expense,
        income,
        net: roundMoney(income - expense),
      });
    }

    const maxData = Math.max(0, ...days.map((d) => d.value));
    const maxVal = Math.max(maxData, budget > 0 ? budget * 1.1 : 0, 100);

    const accentColor = getCssVar('--accent');
    const overColor = getCssVar('--expense');
    const warningColor = getCssVar('--warning');
    const trackColor = getCssVar('--bg-muted');
    const labelColor = getCssVar('--text-muted');
    const borderColor = getCssVar('--border-strong');

    const slotW = chartW / days.length;
    const barW = range.totalDays <= 7 ? Math.min(28, slotW * 0.56) : Math.max(4, slotW * 0.65);
    const todayKey = getLocalDateKey(new Date());

    let svgContent = '';

    // Base line
    svgContent += `<line x1="${padLeft}" y1="${padTop + chartH}" x2="${width - padRight}" y2="${padTop + chartH}" stroke="${borderColor}" stroke-width="1" />`;

    // Bars + generous invisible tap targets
    days.forEach((d, idx) => {
      const xCenter = padLeft + slotW * idx + slotW / 2;
      const x = xCenter - barW / 2;
      const slotX = padLeft + slotW * idx;
      const barH = d.value > 0 ? Math.max(4, (d.value / maxVal) * chartH) : 0;
      const y = padTop + chartH - barH;

      lastBarDays.set(d.key, { ...d, xCenter });

      let fill = accentColor;
      if (budget > 0 && d.value > budget) fill = overColor;
      else if (budget > 0 && d.value >= budget * 0.8) fill = warningColor;

      // Subtle background slot for weekly view
      if (range.totalDays <= 7) {
        svgContent += `<rect x="${x.toFixed(1)}" y="${padTop}" width="${barW.toFixed(1)}" height="${chartH}" rx="6" fill="${trackColor}" opacity="0.55" />`;
      }

      const isSelected = state.selectedBarDate === d.key;
      svgContent += `<rect class="bar-hit ${isSelected ? 'is-selected' : ''}" data-bar-date="${d.key}" x="${slotX.toFixed(1)}" y="${padTop}" width="${slotW.toFixed(1)}" height="${chartH + 18}" fill="transparent" role="button" tabindex="0" aria-label="${d.key}: จ่าย ${formatMoney(d.expense)} สุทธิ ${formatMoney(d.net)}" />`;

      if (barH > 0) {
        const radius = Math.min(6, barW / 2);
        svgContent += `<rect class="bar-rect" pointer-events="none" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" rx="${radius}" fill="${fill}" opacity="${state.selectedBarDate && !isSelected ? '0.45' : '1'}" />`;
      }

      // Value labels on weekly bars
      if (range.totalDays <= 7 && d.value > 0) {
        const valText = d.value >= 1000 ? `${(d.value / 1000).toFixed(1)}k` : String(Math.round(d.value));
        svgContent += `<text pointer-events="none" x="${xCenter.toFixed(1)}" y="${(y - 5).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="600" fill="${fill}">${valText}</text>`;
      }

      // X-axis labels (skip %5 label when adjacent to month-end so 30/31 never collide)
      const showLabel = range.totalDays <= 7
        || d.dayNum === 1
        || d.dayNum === range.totalDays
        || (d.dayNum % 5 === 0 && range.totalDays - d.dayNum >= 2);
      if (showLabel) {
        const label = range.totalDays <= 7 ? d.dayShort : String(d.dayNum);
        const weight = d.key === todayKey || isSelected ? '700' : '500';
        const col = d.key === todayKey || isSelected ? accentColor : labelColor;
        svgContent += `<text pointer-events="none" x="${xCenter.toFixed(1)}" y="${height - 8}" text-anchor="middle" font-size="10" font-weight="${weight}" fill="${col}">${label}</text>`;
      }
    });

    // Dashed budget reference line
    if (budget > 0 && budget <= maxVal) {
      const budgetY = padTop + chartH - (budget / maxVal) * chartH;
      svgContent += `<line pointer-events="none" x1="${padLeft}" y1="${budgetY.toFixed(1)}" x2="${width - padRight}" y2="${budgetY.toFixed(1)}" stroke="${overColor}" stroke-width="1.25" stroke-dasharray="4 4" opacity="0.7" />`;
    }

    svg.innerHTML = svgContent;

    if (state.selectedBarDate && lastBarDays.has(state.selectedBarDate)) {
      showBarTooltip(state.selectedBarDate);
    } else {
      hideBarTooltip();
    }
  }

  function renderDataView() {
    document.getElementById('input-daily-budget').value = state.settings.dailyBudget > 0 ? String(state.settings.dailyBudget) : '';
    document.getElementById('data-total-count').textContent = `${state.transactions.length} รายการทั้งหมด`;

    const listEl = document.getElementById('preset-manage-list');
    const emptyEl = document.getElementById('preset-empty');
    if (!listEl || !emptyEl) return;

    const presets = state.settings.quickPresets;
    if (presets.length === 0) {
      listEl.innerHTML = '';
      emptyEl.hidden = false;
      return;
    }

    emptyEl.hidden = true;
    listEl.innerHTML = presets.map((p) => {
      const cat = getCategoryInfo(p.category, 'expense');
      const icon = CATEGORY_ICONS[cat.id] || CATEGORY_ICONS.other;
      return `
        <li class="preset-manage-item">
          <button type="button" class="preset-edit-row-btn" data-edit-preset-id="${escapeHtml(p.id)}" aria-label="แก้ไขปุ่มลัด ${escapeHtml(p.label)}">
            <span class="tx-icon cat-${escapeHtml(cat.id)}" aria-hidden="true">${icon}</span>
            <span class="preset-row-info">
              <span class="preset-row-name">${escapeHtml(p.label)}</span>
              <span class="preset-row-cat">${escapeHtml(cat.label)}</span>
            </span>
            <span class="preset-row-amt tabular">-${formatMoney(p.amount)}</span>
          </button>
          <button type="button" class="tx-del-btn" data-delete-preset-id="${escapeHtml(p.id)}" aria-label="ลบปุ่มลัด ${escapeHtml(p.label)}">${TRASH_ICON}</button>
        </li>
      `;
    }).join('');
  }

  /* ------------------------------------------------------------------------
     9. Navigation, Bottom Sheet, Modal & Toast
     ------------------------------------------------------------------------ */
  function switchTab(tab) {
    state.activeTab = tab;
    const shell = document.getElementById('app-shell');
    shell.classList.toggle('has-quick-dock', tab === 'daily');

    ['daily', 'summary', 'data'].forEach((name) => {
      const isActive = name === tab;
      document.getElementById(`view-${name}`).hidden = !isActive;
      document.getElementById(`view-${name}`).classList.toggle('is-active', isActive);
      const navBtn = document.getElementById(`tab-${name}`);
      navBtn.classList.toggle('is-active', isActive);
      navBtn.setAttribute('aria-selected', String(isActive));
    });

    document.getElementById('quick-dock').hidden = tab !== 'daily';
    document.getElementById('app-main').scrollTop = 0;

    if (tab === 'summary') renderSummaryView();
    if (tab === 'data') renderDataView();
  }

  function openTxSheet({ mode, type, category, tx }) {
    state.editingTxId = mode === 'edit' && tx ? tx.id : null;
    state.sheetType = mode === 'edit' && tx ? tx.type : (type || 'expense');
    state.sheetCategory = mode === 'edit' && tx
      ? tx.category
      : (category || (state.sheetType === 'income' ? 'allowance' : 'food'));

    document.getElementById('tx-sheet-title').textContent = mode === 'edit'
      ? 'แก้ไขรายการ'
      : (state.sheetType === 'income' ? 'เพิ่มรายรับ' : 'เพิ่มรายจ่าย');

    document.getElementById('tx-amount').value = mode === 'edit' && tx ? String(tx.amount) : '';
    document.getElementById('tx-note').value = mode === 'edit' && tx ? (tx.note || '') : '';
    document.getElementById('tx-date').value = mode === 'edit' && tx ? tx.date : state.selectedDate;
    document.getElementById('btn-delete-tx').hidden = mode !== 'edit';
    document.getElementById('tx-error').hidden = true;

    syncSheetTypeUI();
    document.getElementById('tx-sheet-backdrop').hidden = false;

    setTimeout(() => {
      const amountInput = document.getElementById('tx-amount');
      amountInput.focus();
      if (mode === 'edit') amountInput.select();
    }, 60);
  }

  function animateCloseOverlay(backdrop, onDone) {
    if (!backdrop || backdrop.hidden || backdrop.classList.contains('is-closing')) return;
    backdrop.classList.add('is-closing');
    setTimeout(() => {
      backdrop.hidden = true;
      backdrop.classList.remove('is-closing');
      if (onDone) onDone();
    }, 150);
  }

  function closeTxSheet() {
    const backdrop = document.getElementById('tx-sheet-backdrop');
    animateCloseOverlay(backdrop, () => {
      state.editingTxId = null;
    });
  }

  function openPresetSheet(preset = null) {
    state.editingPresetId = preset ? preset.id : null;
    state.presetSheetCategory = preset ? preset.category : 'food';

    document.getElementById('preset-sheet-title').textContent = preset ? 'แก้ไขปุ่มลัด' : 'เพิ่มปุ่มลัด';
    document.getElementById('preset-label-input').value = preset ? preset.label : '';
    document.getElementById('preset-amount-input').value = preset ? String(preset.amount) : '';
    document.getElementById('btn-delete-preset').hidden = !preset;
    document.getElementById('preset-error').hidden = true;

    syncPresetCategoryUI();
    const backdrop = document.getElementById('preset-sheet-backdrop');
    backdrop.classList.remove('is-closing');
    backdrop.hidden = false;

    setTimeout(() => {
      const labelInput = document.getElementById('preset-label-input');
      labelInput.focus();
      if (preset) labelInput.select();
    }, 60);
  }

  function closePresetSheet() {
    const backdrop = document.getElementById('preset-sheet-backdrop');
    animateCloseOverlay(backdrop, () => {
      state.editingPresetId = null;
    });
  }

  function syncPresetCategoryUI() {
    const container = document.getElementById('preset-category-chips');
    if (!container) return;
    container.innerHTML = CATEGORIES.expense.map((cat) => `
      <button type="button" class="cat-chip ${cat.id === state.presetSheetCategory ? 'is-selected' : ''}" data-preset-cat-id="${escapeHtml(cat.id)}">
        <span class="cat-chip-dot" style="background: var(${cat.colorVar})" aria-hidden="true"></span>
        <span>${escapeHtml(cat.label)}</span>
      </button>
    `).join('');
  }

  function syncSheetTypeUI() {
    const isExpense = state.sheetType === 'expense';
    document.getElementById('tx-type-expense').classList.toggle('is-active', isExpense);
    document.getElementById('tx-type-income').classList.toggle('is-active', !isExpense);

    if (!state.editingTxId) {
      document.getElementById('tx-sheet-title').textContent = isExpense ? 'เพิ่มรายจ่าย' : 'เพิ่มรายรับ';
    }

    const cats = CATEGORIES[state.sheetType];
    if (!cats.some((c) => c.id === state.sheetCategory)) {
      state.sheetCategory = cats[0].id;
    }

    const container = document.getElementById('tx-category-chips');
    container.innerHTML = cats.map((cat) => `
      <button type="button" class="cat-chip ${cat.id === state.sheetCategory ? 'is-selected' : ''}" data-cat-id="${escapeHtml(cat.id)}">
        <span class="cat-chip-dot" style="background: var(${cat.colorVar})" aria-hidden="true"></span>
        <span>${escapeHtml(cat.label)}</span>
      </button>
    `).join('');
  }

  function openModal({ title, bodyHtml, actions }) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = bodyHtml;
    const actionsEl = document.getElementById('modal-actions');
    actionsEl.innerHTML = '';

    actions.forEach((act) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = act.className || 'btn btn-secondary btn-full';
      btn.textContent = act.label;
      btn.addEventListener('click', act.onClick);
      actionsEl.appendChild(btn);
    });

    const backdrop = document.getElementById('modal-backdrop');
    backdrop.classList.remove('is-closing');
    backdrop.hidden = false;
  }

  function closeModal() {
    animateCloseOverlay(document.getElementById('modal-backdrop'));
  }

  function hideToastImmediate() {
    const toastEl = document.getElementById('toast');
    clearTimeout(toastTimer);
    clearTimeout(toastHideTimer);
    toastEl.classList.remove('is-hiding');
    toastEl.hidden = true;
    undoAction = null;
  }

  function showToast(message, onUndo = null) {
    const toastEl = document.getElementById('toast');
    const msgEl = document.getElementById('toast-message');
    const undoBtn = document.getElementById('toast-undo');

    clearTimeout(toastTimer);
    clearTimeout(toastHideTimer);
    toastEl.classList.remove('is-hiding');

    undoAction = onUndo;
    msgEl.textContent = message;
    undoBtn.hidden = typeof onUndo !== 'function';
    toastEl.hidden = false;

    const duration = typeof onUndo === 'function' ? 4000 : 2400;
    toastTimer = setTimeout(() => {
      toastEl.classList.add('is-hiding');
      toastHideTimer = setTimeout(() => {
        toastEl.hidden = true;
        toastEl.classList.remove('is-hiding');
        undoAction = null;
      }, 160);
    }, duration);
  }

  /* ------------------------------------------------------------------------
     10. Event Binding & Init
     ------------------------------------------------------------------------ */
  function bindEvents() {
    // Theme toggle
    document.getElementById('btn-theme-toggle').addEventListener('click', toggleTheme);

    // Follow OS theme changes when user hasn't forced one
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      if (!state.settings.theme) applyTheme();
    });

    // Bottom Nav
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Date Navigation
    document.getElementById('btn-prev-day').addEventListener('click', () => {
      state.selectedDate = addDays(state.selectedDate, -1);
      renderDailyView();
    });

    document.getElementById('btn-next-day').addEventListener('click', () => {
      state.selectedDate = addDays(state.selectedDate, 1);
      renderDailyView();
    });

    document.getElementById('daily-date-input').addEventListener('change', (e) => {
      if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) {
        state.selectedDate = e.target.value;
        renderDailyView();
      }
    });

    document.getElementById('btn-go-today').addEventListener('click', () => {
      state.selectedDate = getLocalDateKey(new Date());
      renderDailyView();
    });

    document.getElementById('btn-quick-budget').addEventListener('click', () => {
      switchTab('data');
      setTimeout(() => document.getElementById('input-daily-budget').focus(), 80);
    });

    // Quick-Add horizontal pills (event delegation)
    document.getElementById('quick-scroll-row').addEventListener('click', (e) => {
      const pill = e.target.closest('[data-preset-id]');
      if (pill) handleQuickAdd(pill.dataset.presetId);
    });

    document.getElementById('btn-add-expense').addEventListener('click', () => {
      openTxSheet({ mode: 'create', type: 'expense', category: 'food' });
    });

    document.getElementById('btn-add-income').addEventListener('click', () => {
      openTxSheet({ mode: 'create', type: 'income', category: 'allowance' });
    });

    // Quick amount increment chips (+10, +20, +50, +100)
    document.querySelector('.amount-quick-adds').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-add-amount]');
      if (!chip) return;
      const addVal = Number(chip.dataset.addAmount);
      const input = document.getElementById('tx-amount');
      const current = Number(input.value);
      const next = roundMoney((Number.isFinite(current) && current > 0 ? current : 0) + addVal);
      input.value = String(next);
      document.getElementById('tx-error').hidden = true;
      input.focus();
    });

    // Daily list edit / delete delegation
    document.getElementById('daily-tx-list').addEventListener('click', (e) => {
      const delBtn = e.target.closest('[data-delete-id]');
      if (delBtn) {
        deleteTransaction(delBtn.dataset.deleteId, true);
        return;
      }
      const editBtn = e.target.closest('[data-edit-id]');
      if (editBtn) {
        const tx = state.transactions.find((t) => t.id === editBtn.dataset.editId);
        if (tx) openTxSheet({ mode: 'edit', tx });
      }
    });

    // Bottom Sheet controls
    document.getElementById('btn-close-sheet').addEventListener('click', closeTxSheet);
    document.getElementById('tx-sheet-backdrop').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) closeTxSheet();
    });

    document.getElementById('tx-type-expense').addEventListener('click', () => {
      state.sheetType = 'expense';
      syncSheetTypeUI();
    });

    document.getElementById('tx-type-income').addEventListener('click', () => {
      state.sheetType = 'income';
      syncSheetTypeUI();
    });

    document.getElementById('tx-category-chips').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-cat-id]');
      if (!chip) return;
      state.sheetCategory = chip.dataset.catId;
      syncSheetTypeUI();
    });

    document.getElementById('form-tx').addEventListener('submit', (e) => {
      e.preventDefault();
      const errEl = document.getElementById('tx-error');
      const amount = Number(document.getElementById('tx-amount').value);
      const note = document.getElementById('tx-note').value;
      const date = document.getElementById('tx-date').value;

      if (!Number.isFinite(amount) || amount <= 0) {
        errEl.textContent = 'กรุณากรอกจำนวนเงินที่มากกว่า 0';
        errEl.hidden = false;
        document.getElementById('tx-amount').focus();
        return;
      }

      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        errEl.textContent = 'กรุณาเลือกวันที่ให้ถูกต้อง';
        errEl.hidden = false;
        return;
      }

      errEl.hidden = true;

      if (state.editingTxId) {
        updateTransaction(state.editingTxId, {
          date,
          type: state.sheetType,
          category: state.sheetCategory,
          amount,
          note,
        });
        state.selectedDate = date;
        closeTxSheet();
        renderDailyView();
        showToast('แก้ไขรายการแล้ว');
      } else {
        const created = addTransaction({
          date,
          type: state.sheetType,
          category: state.sheetCategory,
          amount,
          note,
        });
        state.selectedDate = date;
        closeTxSheet();
        renderDailyView();
        const cat = getCategoryInfo(created.category, created.type);
        const sign = created.type === 'income' ? '+' : '-';
        showToast(`บันทึก ${cat.label} ${sign}${formatMoney(created.amount)} แล้ว`, () => {
          state.transactions = state.transactions.filter((t) => t.id !== created.id);
          saveTransactions();
          renderAll();
          showToast('ยกเลิกรายการแล้ว');
        });
      }
    });

    document.getElementById('btn-delete-tx').addEventListener('click', () => {
      const id = state.editingTxId;
      closeTxSheet();
      if (id) deleteTransaction(id, true);
    });

    // Summary View Controls
    document.querySelectorAll('[data-period]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.summaryPeriod = btn.dataset.period;
        state.summaryOffset = 0;
        renderSummaryView();
      });
    });

    document.getElementById('btn-prev-period').addEventListener('click', () => {
      state.summaryOffset -= 1;
      renderSummaryView();
    });

    document.getElementById('btn-next-period').addEventListener('click', () => {
      state.summaryOffset += 1;
      renderSummaryView();
    });

    // Settings: Daily Budget
    document.getElementById('form-budget').addEventListener('submit', (e) => {
      e.preventDefault();
      const raw = document.getElementById('input-daily-budget').value.trim();
      const val = raw === '' ? 0 : Number(raw);
      if (!Number.isFinite(val) || val < 0) {
        showToast('กรุณากรอกงบรายวันให้ถูกต้อง');
        return;
      }
      state.settings.dailyBudget = roundMoney(val);
      saveSettings();
      renderAll();
      showToast(val > 0 ? `ตั้งงบรายวัน ${formatMoney(val)} แล้ว` : 'ปิดการตั้งงบรายวันแล้ว');
    });

    document.querySelectorAll('[data-budget-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = Number(btn.dataset.budgetPreset);
        document.getElementById('input-daily-budget').value = String(val);
        state.settings.dailyBudget = val;
        saveSettings();
        renderAll();
        showToast(`ตั้งงบรายวัน ${formatMoney(val)} แล้ว`);
      });
    });

    // Interactive Bar Chart Tooltip (tap / keyboard)
    const barChartEl = document.getElementById('bar-chart');
    barChartEl.addEventListener('click', (e) => {
      const hit = e.target.closest('[data-bar-date]');
      if (!hit) {
        hideBarTooltip();
        return;
      }
      const dateKey = hit.dataset.barDate;
      if (state.selectedBarDate === dateKey) {
        hideBarTooltip();
      } else {
        showBarTooltip(dateKey);
      }
    });

    barChartEl.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const hit = e.target.closest('[data-bar-date]');
      if (!hit) return;
      e.preventDefault();
      const dateKey = hit.dataset.barDate;
      if (state.selectedBarDate === dateKey) hideBarTooltip();
      else showBarTooltip(dateKey);
    });

    // Dismiss bar tooltip when tapping outside bar chart
    document.getElementById('view-summary').addEventListener('click', (e) => {
      if (!e.target.closest('#bar-chart-wrap')) {
        hideBarTooltip();
      }
    });

    // Settings: Custom Quick Presets (Add / Edit / Delete)
    document.getElementById('btn-add-preset').addEventListener('click', () => openPresetSheet(null));
    document.getElementById('btn-close-preset-sheet').addEventListener('click', closePresetSheet);
    document.getElementById('preset-sheet-backdrop').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) closePresetSheet();
    });

    document.getElementById('preset-category-chips').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-preset-cat-id]');
      if (!chip) return;
      state.presetSheetCategory = chip.dataset.presetCatId;
      syncPresetCategoryUI();
    });

    document.getElementById('preset-manage-list').addEventListener('click', (e) => {
      const delBtn = e.target.closest('[data-delete-preset-id]');
      if (delBtn) {
        const id = delBtn.dataset.deletePresetId;
        const idx = state.settings.quickPresets.findIndex((p) => p.id === id);
        if (idx === -1) return;
        const removed = state.settings.quickPresets.splice(idx, 1)[0];
        syncLegacyQuickAmounts();
        saveSettings();
        renderQuickDock();
        renderDataView();
        showToast(`ลบปุ่ม "${removed.label}" แล้ว`, () => {
          state.settings.quickPresets.splice(Math.min(idx, state.settings.quickPresets.length), 0, removed);
          syncLegacyQuickAmounts();
          saveSettings();
          renderQuickDock();
          renderDataView();
          showToast('กู้คืนปุ่มลัดแล้ว');
        });
        return;
      }

      const editBtn = e.target.closest('[data-edit-preset-id]');
      if (editBtn) {
        const preset = state.settings.quickPresets.find((p) => p.id === editBtn.dataset.editPresetId);
        if (preset) openPresetSheet(preset);
      }
    });

    document.getElementById('form-preset-editor').addEventListener('submit', (e) => {
      e.preventDefault();
      const label = document.getElementById('preset-label-input').value.trim().slice(0, 20);
      const amount = Number(document.getElementById('preset-amount-input').value);
      const errEl = document.getElementById('preset-error');

      if (!label) {
        errEl.textContent = 'กรุณากรอกชื่อปุ่มลัด';
        errEl.hidden = false;
        document.getElementById('preset-label-input').focus();
        return;
      }
      if (!Number.isFinite(amount) || amount <= 0) {
        errEl.textContent = 'กรุณากรอกจำนวนเงินที่มากกว่า 0';
        errEl.hidden = false;
        document.getElementById('preset-amount-input').focus();
        return;
      }
      errEl.hidden = true;

      if (state.editingPresetId) {
        const idx = state.settings.quickPresets.findIndex((p) => p.id === state.editingPresetId);
        if (idx !== -1) {
          state.settings.quickPresets[idx] = {
            ...state.settings.quickPresets[idx],
            label,
            amount: roundMoney(amount),
            category: state.presetSheetCategory,
          };
        }
        showToast('แก้ไขปุ่มลัดแล้ว');
      } else {
        state.settings.quickPresets.push({
          id: `qp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          label,
          amount: roundMoney(amount),
          category: state.presetSheetCategory,
        });
        showToast(`เพิ่มปุ่ม "${label}" แล้ว`);
      }

      syncLegacyQuickAmounts();
      saveSettings();
      renderQuickDock();
      renderDataView();
      closePresetSheet();
    });

    document.getElementById('btn-delete-preset').addEventListener('click', () => {
      const id = state.editingPresetId;
      closePresetSheet();
      if (!id) return;
      const idx = state.settings.quickPresets.findIndex((p) => p.id === id);
      if (idx === -1) return;
      const removed = state.settings.quickPresets.splice(idx, 1)[0];
      syncLegacyQuickAmounts();
      saveSettings();
      renderQuickDock();
      renderDataView();
      showToast(`ลบปุ่ม "${removed.label}" แล้ว`, () => {
        state.settings.quickPresets.splice(Math.min(idx, state.settings.quickPresets.length), 0, removed);
        syncLegacyQuickAmounts();
        saveSettings();
        renderQuickDock();
        renderDataView();
        showToast('กู้คืนปุ่มลัดแล้ว');
      });
    });

    // CSV Export & Import
    document.getElementById('btn-export-csv').addEventListener('click', exportCsv);
    document.getElementById('input-import-csv').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      handleCsvFile(file);
      e.target.value = '';
    });

    // Sample Data
    document.getElementById('btn-load-sample').addEventListener('click', () => {
      const applySample = () => {
        const samples = generateSampleTransactions();
        state.transactions = samples;
        state.selectedDate = getLocalDateKey(new Date());
        state.summaryOffset = 0;
        saveTransactions();
        renderAll();
        showToast(`โหลดข้อมูลตัวอย่าง ${samples.length} รายการแล้ว`);
      };

      if (state.transactions.length === 0) {
        applySample();
        return;
      }

      openModal({
        title: 'โหลดข้อมูลตัวอย่าง?',
        bodyHtml: `<p>ขณะนี้คุณมีข้อมูลอยู่ <strong>${state.transactions.length} รายการ</strong> การโหลดข้อมูลตัวอย่างจะแทนที่ข้อมูลเดิมทั้งหมด (แนะนำให้ส่งออก CSV สำรองไว้ก่อน)</p>`,
        actions: [
          {
            label: 'แทนที่ด้วยข้อมูลตัวอย่าง',
            className: 'btn btn-primary btn-full',
            onClick: () => {
              closeModal();
              applySample();
            },
          },
          { label: 'ยกเลิก', className: 'btn btn-secondary btn-full', onClick: closeModal },
        ],
      });
    });

    // Clear All Data (with Confirmation Modal)
    document.getElementById('btn-clear-all').addEventListener('click', () => {
      if (state.transactions.length === 0) {
        showToast('ไม่มีข้อมูลให้ล้าง');
        return;
      }

      openModal({
        title: 'ล้างข้อมูลทั้งหมด?',
        bodyHtml: `<p>รายการทั้งหมด <strong>${state.transactions.length} รายการ</strong> จะถูกลบออกจากเครื่องถาวร ไม่สามารถกู้คืนได้</p>`,
        actions: [
          {
            label: 'ยืนยันล้างทั้งหมด',
            className: 'btn btn-danger btn-full',
            onClick: () => {
              state.transactions = [];
              saveTransactions();
              renderAll();
              closeModal();
              showToast('ล้างข้อมูลทั้งหมดแล้ว');
            },
          },
          { label: 'ยกเลิก', className: 'btn btn-secondary btn-full', onClick: closeModal },
        ],
      });
    });

    // Modal backdrop & Escape key
    document.getElementById('modal-backdrop').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) closeModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!document.getElementById('modal-backdrop').hidden) closeModal();
        else if (!document.getElementById('preset-sheet-backdrop').hidden) closePresetSheet();
        else if (!document.getElementById('tx-sheet-backdrop').hidden) closeTxSheet();
        else hideBarTooltip();
      }
    });

    // Toast Undo
    document.getElementById('toast-undo').addEventListener('click', () => {
      if (typeof undoAction === 'function') {
        const fn = undoAction;
        hideToastImmediate();
        fn();
      }
    });
  }

  /* ------------------------------------------------------------------------
     11. PWA Install, Offline Service Worker & Home-Screen Shortcuts
     ------------------------------------------------------------------------ */
  let deferredInstallPrompt = null;

  function isStandaloneMode() {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    );
  }

  function isIosDevice() {
    return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
  }

  function syncInstallCard() {
    const installCard = document.getElementById('install-card');
    const standaloneStatus = document.getElementById('standalone-status');
    const installBtn = document.getElementById('btn-install-app');
    const iosTip = document.getElementById('install-ios-tip');
    const installedBadge = document.getElementById('install-status-badge');
    const desc = document.getElementById('install-card-desc');
    if (!installCard || !installBtn || !iosTip || !installedBadge || !desc) return;

    if (isStandaloneMode()) {
      installCard.hidden = true;
      if (standaloneStatus) standaloneStatus.hidden = false;
      return;
    }

    installCard.hidden = false;
    if (standaloneStatus) standaloneStatus.hidden = true;
    installedBadge.hidden = true;
    if (deferredInstallPrompt) {
      installBtn.hidden = false;
      iosTip.hidden = true;
      desc.textContent = 'ติดตั้งไว้บนหน้าจอโฮมเพื่อเปิดจดไวเต็มจอ ไม่มีแถบเบราว์เซอร์ และใช้งานออฟไลน์ได้';
    } else if (isIosDevice()) {
      installBtn.hidden = true;
      iosTip.hidden = false;
      desc.textContent = 'เพิ่มไว้บนหน้าจอโฮม iPhone เพื่อเปิดใช้เหมือนแอปจริง';
    } else {
      installBtn.hidden = true;
      iosTip.hidden = false;
      iosTip.innerHTML = 'บน Chrome มือถือ: กดเมนู <strong>⋮</strong> → <strong>เพิ่มลงในหน้าจอหลัก / ติดตั้งแอป</strong>';
      desc.textContent = 'เปิดลิงก์นี้บนมือถือเพื่อปักหมุดไว้หน้าแรกและกดจดได้ทันที';
    }
  }

  function initPwa() {
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch((err) => {
        console.warn('Service worker registration skipped:', err);
      });
    }

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      syncInstallCard();
    });

    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      syncInstallCard();
      showToast('ติดตั้งแอปจดตังค์แล้ว');
    });

    const installBtn = document.getElementById('btn-install-app');
    if (installBtn) {
      installBtn.addEventListener('click', async () => {
        if (!deferredInstallPrompt) return;
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          deferredInstallPrompt = null;
        }
        syncInstallCard();
      });
    }

    syncInstallCard();
  }

  function handleLaunchShortcut() {
    const params = new URLSearchParams(window.location.search);
    const quick = params.get('quick');
    if (!quick) return;

    // Clean URL so refreshing never repeats the quick action
    const cleanUrl = window.location.pathname + window.location.hash;
    window.history.replaceState({}, '', cleanUrl);

    state.selectedDate = getLocalDateKey(new Date());
    switchTab('daily');

    if (quick === 'food' || quick === 'snack' || quick === 'transport') {
      handleQuickAdd(quick);
    } else if (quick === 'income') {
      openTxSheet({ mode: 'create', type: 'income', category: 'allowance' });
    } else if (quick === 'expense') {
      openTxSheet({ mode: 'create', type: 'expense', category: 'other' });
    }
  }

  function init() {
    loadData();
    applyTheme();
    document.getElementById('app-shell').classList.add('has-quick-dock');
    bindEvents();
    renderAll();
    initPwa();
    handleLaunchShortcut();
  }

  init();
})();
