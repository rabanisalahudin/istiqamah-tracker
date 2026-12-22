/**
 * ISTIQAMAH — Daily, Weekly & Yearly Tracker (Google Apps Script Backend)
 *
 * CARA PASANG / KEMAS KINI:
 * 1. Buka Google Sheet anda -> klik menu "Extensions" -> "Apps Script".
 * 2. Padam semua kod sedia ada, paste keseluruhan kod ini, dan tukar API_SECRET
 *    di bawah jika mahu kata laluan sendiri. Klik ikon Save (Ctrl+S).
 * 3a. KALI PERTAMA: Klik "Deploy" -> "New deployment":
 *     - Select type: "Web app"
 *     - Execute as: "Me" (Saya)
 *     - Who has access: "Anyone" (Sesiapa sahaja)
 *     Klik "Deploy", beri kebenaran (Authorize access), dan salin Web App URL (/exec).
 * 3b. KEMAS KINI PROJEK SEDIA ADA: Klik "Deploy" -> "Manage deployments"
 *     -> Edit (ikon pensel) -> pilih "New version" -> "Deploy" supaya URL tidak berubah.
 *
 * Tab Google Sheets yang diurus secara automatik:
 * - Items (11 lajur termasuk `frequency`: daily | weekly | yearly)
 * - Logs (9 lajur termasuk `periodType`: daily | weekly | yearly)
 * - DailySummary
 * - WeeklySummary
 * - YearlySummary
 */

const API_SECRET = 'istiqamah2026';
const TIMEZONE = 'Asia/Kuala_Lumpur';

const SHEET_ITEMS = 'Items';
const SHEET_LOGS = 'Logs';
const SHEET_DAILY_SUMMARY = 'DailySummary';
const SHEET_WEEKLY_SUMMARY = 'WeeklySummary';
const SHEET_YEARLY_SUMMARY = 'YearlySummary';

const ITEMS_HEADERS = [
  'id', 'name', 'icon', 'color', 'mode', 'unit', 'target', 'stepButtons', 'active', 'sortOrder', 'frequency'
];
const LOGS_HEADERS = [
  'date', 'itemId', 'itemName', 'value', 'target', 'unit', 'metTarget', 'updatedAt', 'periodType'
];
const DAILY_SUMMARY_HEADERS = [
  'date', 'completedCount', 'totalActive', 'completionPct', 'allDone', 'updatedAt'
];
const WEEKLY_SUMMARY_HEADERS = [
  'week', 'startDate', 'endDate', 'weeklyItemsDone', 'weeklyItemsTotal', 'dailyDaysActive', 'dailyAvgPct', 'updatedAt'
];
const YEARLY_SUMMARY_HEADERS = [
  'year', 'yearlyItemsDone', 'yearlyItemsTotal', 'dailyDaysActive', 'perfectDays', 'updatedAt'
];

const DEFAULT_ITEMS = [
  ['pull_up', 'Pull Up', '💪', '#10b981', 'cumulative', 'reps', 50, '5,10,20', true, 1, 'daily'],
  ['bumping', 'Bumping', '🔥', '#f59e0b', 'cumulative', 'reps', 100, '10,20,30', true, 2, 'daily'],
  ['sit_up', 'Sit Up', '⚡', '#3b82f6', 'cumulative', 'reps', 100, '10,20,30', true, 3, 'daily'],
  ['daily_steps', 'Daily Steps', '👟', '#8b5cf6', 'cumulative', 'steps', 8000, '500,1000,2000', true, 4, 'daily'],
  ['page_quran', 'Page Quran', '📖', '#06b6d4', 'cumulative', 'm/s', 4, '1,2,4', true, 5, 'daily'],
  ['berat', 'Berat Badan', '⚖️', '#ec4899', 'measurement', 'kg', 70, '-0.5,-0.1,0.1,0.5', true, 6, 'daily']
];

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function nowStamp_() {
  return Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm:ss');
}

function normalizeFreq_(val) {
  const f = String(val || 'daily').toLowerCase().trim();
  if (f === 'weekly' || f === 'yearly') return f;
  return 'daily';
}

// Preserves 'YYYY-Www' and 'YYYY' verbatim without Date coercion
function normalizePeriod_(val) {
  if (!val && val !== 0) return '';
  if (val instanceof Date) {
    return Utilities.formatDate(val, TIMEZONE, 'yyyy-MM-dd');
  }
  const s = String(val).trim();
  if (/^\d{4}-W\d{2}$/.test(s)) return s;
  if (/^\d{4}$/.test(s)) return s;
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const parsed = new Date(s);
  if (!isNaN(parsed.getTime())) {
    return Utilities.formatDate(parsed, TIMEZONE, 'yyyy-MM-dd');
  }
  return s;
}

function detectPeriodType_(periodStr, item) {
  const p = String(periodStr || '');
  if (/^\d{4}-W\d{2}$/.test(p)) return 'weekly';
  if (/^\d{4}$/.test(p)) return 'yearly';
  if (item && item.frequency) return normalizeFreq_(item.frequency);
  return 'daily';
}

function fmtLocalYmd_(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + d;
}

function parseYmd_(dateStr) {
  const parts = String(dateStr).split('-');
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}

// Exact ISO-8601 week calculation (Mon=0..Sun=6), matching frontend app.js
function getIsoWeekInfo_(dateObj) {
  const d = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
  const dayMon0 = (d.getDay() + 6) % 7;
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - dayMon0);
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
  const thursday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 3);
  const isoYear = thursday.getFullYear();
  const jan4 = new Date(isoYear, 0, 4);
  const jan4DayMon0 = (jan4.getDay() + 6) % 7;
  const week1Monday = new Date(isoYear, 0, 4 - jan4DayMon0);
  const diffMs = Date.UTC(monday.getFullYear(), monday.getMonth(), monday.getDate()) -
                 Date.UTC(week1Monday.getFullYear(), week1Monday.getMonth(), week1Monday.getDate());
  const weekNum = Math.round(diffMs / 604800000) + 1;
  return {
    key: isoYear + '-W' + String(weekNum).padStart(2, '0'),
    isoYear: isoYear,
    weekNum: weekNum,
    monday: monday,
    sunday: sunday
  };
}

function parseIsoWeekKey_(weekKey) {
  const m = /^(\d{4})-W(\d{2})$/.exec(String(weekKey || '').trim());
  if (!m) return null;
  const isoYear = Number(m[1]);
  const weekNum = Number(m[2]);
  const jan4 = new Date(isoYear, 0, 4);
  const jan4DayMon0 = (jan4.getDay() + 6) % 7;
  const monday = new Date(isoYear, 0, 4 - jan4DayMon0 + (weekNum - 1) * 7);
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
  const dates = [];
  for (let i = 0; i < 7; i++) {
    dates.push(fmtLocalYmd_(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)));
  }
  return {
    key: isoYear + '-W' + String(weekNum).padStart(2, '0'),
    startDate: fmtLocalYmd_(monday),
    endDate: fmtLocalYmd_(sunday),
    dates: dates
  };
}

function verifyToken_(token) {
  if (!API_SECRET) return true;
  return String(token || '').trim() === String(API_SECRET).trim();
}

function styleHeader_(sheet, numCols) {
  sheet.getRange(1, 1, 1, numCols)
    .setFontWeight('bold')
    .setBackground('#0f172a')
    .setFontColor('#ffffff');
  sheet.setFrozenRows(1);
}

function ensureSheetWithHeaders_(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
  }
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    styleHeader_(sh, headers.length);
  } else {
    // Non-destructive header upgrade for existing sheets
    const curCols = Math.max(sh.getLastColumn(), headers.length);
    const existing = sh.getRange(1, 1, 1, curCols).getValues()[0];
    let changed = false;
    for (let i = 0; i < headers.length; i++) {
      if (!String(existing[i] || '').trim()) {
        sh.getRange(1, i + 1).setValue(headers[i]);
        changed = true;
      }
    }
    if (changed) {
      styleHeader_(sh, headers.length);
    }
  }
  return sh;
}

function ensureSheets_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const itemsSheet = ensureSheetWithHeaders_(ss, SHEET_ITEMS, ITEMS_HEADERS);
  const logsSheet = ensureSheetWithHeaders_(ss, SHEET_LOGS, LOGS_HEADERS);
  const dailySummarySheet = ensureSheetWithHeaders_(ss, SHEET_DAILY_SUMMARY, DAILY_SUMMARY_HEADERS);
  const weeklySummarySheet = ensureSheetWithHeaders_(ss, SHEET_WEEKLY_SUMMARY, WEEKLY_SUMMARY_HEADERS);
  const yearlySummarySheet = ensureSheetWithHeaders_(ss, SHEET_YEARLY_SUMMARY, YEARLY_SUMMARY_HEADERS);

  if (itemsSheet.getLastRow() < 2) {
    itemsSheet.getRange(2, 8, DEFAULT_ITEMS.length, 1).setNumberFormat('@');
    itemsSheet.getRange(2, 1, DEFAULT_ITEMS.length, ITEMS_HEADERS.length).setValues(DEFAULT_ITEMS);
  }

  return { ss, itemsSheet, logsSheet, dailySummarySheet, weeklySummarySheet, yearlySummarySheet };
}

function readItems_(itemsSheet) {
  const lastRow = itemsSheet.getLastRow();
  if (lastRow < 2) return [];
  const rows = itemsSheet.getRange(2, 1, lastRow - 1, ITEMS_HEADERS.length).getValues();
  const items = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const id = String(r[0] || '').trim();
    if (!id) continue;
    const rawSteps = String(r[7] || '').trim();
    const stepButtons = rawSteps
      ? rawSteps.split(',').map((s) => Number(s.trim())).filter((n) => !isNaN(n) && n !== 0)
      : [];
    const activeVal = r[8];
    const active = activeVal === true || String(activeVal).toLowerCase() === 'true' || activeVal === 1 || activeVal === '';
    items.push({
      id: id,
      name: String(r[1] || id),
      icon: String(r[2] || '🎯'),
      color: String(r[3] || '#10b981'),
      mode: String(r[4] || 'cumulative') === 'measurement' ? 'measurement' : 'cumulative',
      unit: String(r[5] || ''),
      target: Number(r[6]) || 0,
      stepButtons: stepButtons,
      active: active,
      sortOrder: Number(r[9]) || (i + 1),
      frequency: normalizeFreq_(r[10])
    });
  }
  items.sort((a, b) => a.sortOrder - b.sortOrder);
  return items;
}

function saveItems_(itemsSheet, incomingItems) {
  if (!Array.isArray(incomingItems)) return 0;
  const lastRow = itemsSheet.getLastRow();
  if (lastRow > 1) {
    itemsSheet.getRange(2, 1, lastRow - 1, ITEMS_HEADERS.length).clearContent();
  }
  if (incomingItems.length === 0) return 0;

  const rows = incomingItems.map((it, idx) => [
    String(it.id || ('item_' + (idx + 1))).trim(),
    String(it.name || 'Item').trim(),
    String(it.icon || '🎯'),
    String(it.color || '#10b981'),
    String(it.mode) === 'measurement' ? 'measurement' : 'cumulative',
    String(it.unit || '').trim(),
    Number(it.target) || 0,
    Array.isArray(it.stepButtons) ? it.stepButtons.join(',') : String(it.stepButtons || ''),
    it.active !== false,
    Number(it.sortOrder) || (idx + 1),
    normalizeFreq_(it.frequency)
  ]);

  itemsSheet.getRange(2, 8, rows.length, 1).setNumberFormat('@');
  itemsSheet.getRange(2, 1, rows.length, ITEMS_HEADERS.length).setValues(rows);
  return rows.length;
}

function readLogsMap_(logsSheet, maxRows) {
  const lastRow = logsSheet.getLastRow();
  if (lastRow < 2) return {};
  const totalDataRows = lastRow - 1;
  const limit = maxRows || 15000;
  const startRow = totalDataRows > limit ? (lastRow - limit + 1) : 2;
  const numRows = lastRow - startRow + 1;
  const rows = logsSheet.getRange(startRow, 1, numRows, LOGS_HEADERS.length).getValues();

  const logs = {};
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const period = normalizePeriod_(r[0]);
    const itemId = String(r[1] || '').trim();
    if (!period || !itemId) continue;
    const rawVal = r[3];
    if (rawVal === '' || rawVal === null || typeof rawVal === 'undefined') continue;
    const value = Number(rawVal);
    if (isNaN(value)) continue;
    if (!logs[period]) logs[period] = {};
    logs[period][itemId] = {
      value: value,
      updatedAt: String(r[7] || '')
    };
  }
  return logs;
}

function isMetTarget_(item, value) {
  if (value === null || typeof value === 'undefined' || isNaN(value)) return false;
  if (!item) return false;
  if (item.mode === 'measurement') return value > 0;
  if (item.target <= 0) return value > 0;
  return value >= item.target;
}

function upsertLogsBatch_(logsSheet, items, entries) {
  if (!Array.isArray(entries) || entries.length === 0) {
    return { dates: [], weeks: [], years: [] };
  }
  const itemMap = {};
  items.forEach((it) => { itemMap[it.id] = it; });

  const lastRow = logsSheet.getLastRow();
  const rowIndexByKey = {};
  let existingData = [];
  if (lastRow >= 2) {
    existingData = logsSheet.getRange(2, 1, lastRow - 1, LOGS_HEADERS.length).getValues();
    for (let i = 0; i < existingData.length; i++) {
      const p = normalizePeriod_(existingData[i][0]);
      const id = String(existingData[i][1] || '').trim();
      if (p && id) {
        rowIndexByKey[p + '||' + id] = i;
      }
    }
  }

  const stamp = nowStamp_();
  const touchedDates = {};
  const touchedWeeks = {};
  const touchedYears = {};
  const toAppend = [];
  let updatedExisting = false;

  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    const period = normalizePeriod_(e.date);
    const itemId = String(e.itemId || '').trim();
    if (!period || !itemId) continue;

    const item = itemMap[itemId];
    const val = (e.value === null || e.value === '' || typeof e.value === 'undefined')
      ? ''
      : Number(e.value);
    const numericVal = val === '' || isNaN(val) ? '' : val;
    const met = numericVal !== '' && isMetTarget_(item, numericVal);
    const pType = String(e.periodType || '').trim() || detectPeriodType_(period, item);
    const rowValues = [
      period,
      itemId,
      item ? item.name : String(e.itemName || itemId),
      numericVal,
      item ? item.target : (Number(e.target) || 0),
      item ? item.unit : String(e.unit || ''),
      met,
      String(e.updatedAt || stamp),
      normalizeFreq_(pType)
    ];

    const key = period + '||' + itemId;
    if (Object.prototype.hasOwnProperty.call(rowIndexByKey, key)) {
      const idx = rowIndexByKey[key];
      existingData[idx] = rowValues;
      updatedExisting = true;
    } else {
      rowIndexByKey[key] = -1;
      toAppend.push(rowValues);
    }

    if (/^\d{4}-\d{2}-\d{2}$/.test(period)) {
      touchedDates[period] = true;
      touchedWeeks[getIsoWeekInfo_(parseYmd_(period)).key] = true;
      touchedYears[period.slice(0, 4)] = true;
    } else if (/^\d{4}-W\d{2}$/.test(period)) {
      touchedWeeks[period] = true;
      touchedYears[period.slice(0, 4)] = true;
    } else if (/^\d{4}$/.test(period)) {
      touchedYears[period] = true;
    }
  }

  if (updatedExisting && existingData.length > 0) {
    logsSheet.getRange(2, 1, existingData.length, 1).setNumberFormat('@');
    logsSheet.getRange(2, 1, existingData.length, LOGS_HEADERS.length).setValues(existingData);
  }
  if (toAppend.length > 0) {
    const dedup = [];
    const seen = {};
    for (let i = toAppend.length - 1; i >= 0; i--) {
      const k = toAppend[i][0] + '||' + toAppend[i][1];
      if (!seen[k]) {
        seen[k] = true;
        dedup.unshift(toAppend[i]);
      }
    }
    const appendStart = logsSheet.getLastRow() + 1;
    logsSheet.getRange(appendStart, 1, dedup.length, 1).setNumberFormat('@');
    logsSheet.getRange(appendStart, 1, dedup.length, LOGS_HEADERS.length).setValues(dedup);
  }

  return {
    dates: Object.keys(touchedDates),
    weeks: Object.keys(touchedWeeks),
    years: Object.keys(touchedYears)
  };
}

function buildLogsLookup_(logsSheet) {
  const map = {};
  const logLast = logsSheet.getLastRow();
  if (logLast < 2) return map;
  const rows = logsSheet.getRange(2, 1, logLast - 1, LOGS_HEADERS.length).getValues();
  for (let i = 0; i < rows.length; i++) {
    const p = normalizePeriod_(rows[i][0]);
    const id = String(rows[i][1] || '').trim();
    const rawVal = rows[i][3];
    if (!p || !id || rawVal === '' || rawVal === null || typeof rawVal === 'undefined') continue;
    const val = Number(rawVal);
    if (isNaN(val)) continue;
    if (!map[p]) map[p] = {};
    map[p][id] = val;
  }
  return map;
}

function upsertSummaryRows_(sheet, numCols, rowUpdates) {
  if (!rowUpdates || rowUpdates.length === 0) return;
  const lastRow = sheet.getLastRow();
  let data = [];
  const idxByKey = {};
  if (lastRow >= 2) {
    data = sheet.getRange(2, 1, lastRow - 1, numCols).getValues();
    for (let i = 0; i < data.length; i++) {
      const k = normalizePeriod_(data[i][0]);
      if (k) idxByKey[k] = i;
    }
  }

  let updated = false;
  const toAppend = [];
  for (let i = 0; i < rowUpdates.length; i++) {
    const row = rowUpdates[i];
    const k = String(row[0]);
    if (Object.prototype.hasOwnProperty.call(idxByKey, k)) {
      data[idxByKey[k]] = row;
      updated = true;
    } else {
      toAppend.push(row);
    }
  }

  if (updated && data.length > 0) {
    sheet.getRange(2, 1, data.length, 1).setNumberFormat('@');
    sheet.getRange(2, 1, data.length, numCols).setValues(data);
  }
  if (toAppend.length > 0) {
    const start = sheet.getLastRow() + 1;
    sheet.getRange(start, 1, toAppend.length, 1).setNumberFormat('@');
    sheet.getRange(start, 1, toAppend.length, numCols).setValues(toAppend);
  }
}

function computeDayPct_(dailyItems, dayLogs) {
  const total = dailyItems.length;
  if (total === 0) return { completed: 0, total: 0, pct: 0 };
  let completed = 0;
  for (let j = 0; j < dailyItems.length; j++) {
    const it = dailyItems[j];
    const v = dayLogs ? dayLogs[it.id] : undefined;
    if (typeof v !== 'undefined' && isMetTarget_(it, v)) completed++;
  }
  return {
    completed: completed,
    total: total,
    pct: Math.round((completed / total) * 100)
  };
}

function updateDailySummaries_(summarySheet, items, logsMap, dates) {
  if (!dates || dates.length === 0) return;
  const dailyItems = items.filter((it) => it.active && normalizeFreq_(it.frequency) === 'daily');
  const stamp = nowStamp_();
  const rows = [];

  for (let i = 0; i < dates.length; i++) {
    const d = dates[i];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) continue;
    const comp = computeDayPct_(dailyItems, logsMap[d]);
    rows.push([d, comp.completed, comp.total, comp.pct, comp.total > 0 && comp.completed >= comp.total, stamp]);
  }
  upsertSummaryRows_(summarySheet, DAILY_SUMMARY_HEADERS.length, rows);
}

function updateWeeklySummaries_(summarySheet, items, logsMap, weeks) {
  if (!weeks || weeks.length === 0) return;
  const dailyItems = items.filter((it) => it.active && normalizeFreq_(it.frequency) === 'daily');
  const weeklyItems = items.filter((it) => it.active && normalizeFreq_(it.frequency) === 'weekly');
  const stamp = nowStamp_();
  const rows = [];

  for (let i = 0; i < weeks.length; i++) {
    const wk = parseIsoWeekKey_(weeks[i]);
    if (!wk) continue;

    let weeklyDone = 0;
    const wkLogs = logsMap[wk.key] || {};
    for (let j = 0; j < weeklyItems.length; j++) {
      if (isMetTarget_(weeklyItems[j], wkLogs[weeklyItems[j].id])) weeklyDone++;
    }

    let dailyActive = 0;
    let sumPct = 0;
    for (let j = 0; j < wk.dates.length; j++) {
      const comp = computeDayPct_(dailyItems, logsMap[wk.dates[j]]);
      if (comp.pct > 0) dailyActive++;
      sumPct += comp.pct;
    }
    const dailyAvgPct = Math.round(sumPct / 7);
    rows.push([wk.key, wk.startDate, wk.endDate, weeklyDone, weeklyItems.length, dailyActive, dailyAvgPct, stamp]);
  }
  upsertSummaryRows_(summarySheet, WEEKLY_SUMMARY_HEADERS.length, rows);
}

function updateYearlySummaries_(summarySheet, items, logsMap, years) {
  if (!years || years.length === 0) return;
  const dailyItems = items.filter((it) => it.active && normalizeFreq_(it.frequency) === 'daily');
  const yearlyItems = items.filter((it) => it.active && normalizeFreq_(it.frequency) === 'yearly');
  const allPeriods = Object.keys(logsMap);
  const stamp = nowStamp_();
  const rows = [];

  for (let i = 0; i < years.length; i++) {
    const yr = String(years[i]);
    if (!/^\d{4}$/.test(yr)) continue;

    let yearlyDone = 0;
    const yrLogs = logsMap[yr] || {};
    for (let j = 0; j < yearlyItems.length; j++) {
      if (isMetTarget_(yearlyItems[j], yrLogs[yearlyItems[j].id])) yearlyDone++;
    }

    let dailyActive = 0;
    let perfectDays = 0;
    for (let j = 0; j < allPeriods.length; j++) {
      const p = allPeriods[j];
      if (!/^\d{4}-\d{2}-\d{2}$/.test(p) || p.indexOf(yr + '-') !== 0) continue;
      const comp = computeDayPct_(dailyItems, logsMap[p]);
      if (comp.pct > 0) dailyActive++;
      if (comp.total > 0 && comp.pct >= 100) perfectDays++;
    }

    rows.push([yr, yearlyDone, yearlyItems.length, dailyActive, perfectDays, stamp]);
  }
  upsertSummaryRows_(summarySheet, YEARLY_SUMMARY_HEADERS.length, rows);
}

function refreshAllSummaries_(sheets, items, touched) {
  if (touched.dates.length === 0 && touched.weeks.length === 0 && touched.years.length === 0) return;
  const logsMap = buildLogsLookup_(sheets.logsSheet);
  if (touched.dates.length > 0) {
    updateDailySummaries_(sheets.dailySummarySheet, items, logsMap, touched.dates);
  }
  if (touched.weeks.length > 0) {
    updateWeeklySummaries_(sheets.weeklySummarySheet, items, logsMap, touched.weeks);
  }
  if (touched.years.length > 0) {
    updateYearlySummaries_(sheets.yearlySummarySheet, items, logsMap, touched.years);
  }
}

function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    if (!verifyToken_(params.token || '')) {
      return jsonOut_({ ok: false, error: 'Token tidak sah (Unauthorized)' });
    }

    const action = String(params.action || 'ping');
    const sheets = ensureSheets_();

    if (action === 'ping') {
      return jsonOut_({
        ok: true,
        action: 'ping',
        spreadsheetName: sheets.ss.getName(),
        serverTime: nowStamp_()
      });
    }

    if (action === 'bootstrap') {
      const items = readItems_(sheets.itemsSheet);
      const logs = readLogsMap_(sheets.logsSheet, 15000);
      return jsonOut_({
        ok: true,
        action: 'bootstrap',
        items: items,
        logs: logs,
        serverTime: nowStamp_()
      });
    }

    return jsonOut_({ ok: false, error: 'Action tidak dikenali: ' + action });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const body = JSON.parse(raw);

    if (!verifyToken_(body.token)) {
      return jsonOut_({ ok: false, error: 'Token tidak sah (Unauthorized)' });
    }

    const action = String(body.action || '');
    const sheets = ensureSheets_();
    let items = readItems_(sheets.itemsSheet);

    if (action === 'saveItems') {
      const count = saveItems_(sheets.itemsSheet, body.items || []);
      return jsonOut_({
        ok: true,
        action: 'saveItems',
        savedCount: count,
        serverTime: nowStamp_()
      });
    }

    if (action === 'upsertLog') {
      const entries = body.entry ? [body.entry] : (body.entries || []);
      const touched = upsertLogsBatch_(sheets.logsSheet, items, entries);
      refreshAllSummaries_(sheets, items, touched);
      return jsonOut_({
        ok: true,
        action: 'upsertLog',
        updatedDates: touched.dates,
        updatedWeeks: touched.weeks,
        updatedYears: touched.years,
        serverTime: nowStamp_()
      });
    }

    if (action === 'syncBatch') {
      let savedItemsCount = 0;
      if (Array.isArray(body.items) && body.items.length > 0) {
        savedItemsCount = saveItems_(sheets.itemsSheet, body.items);
        items = readItems_(sheets.itemsSheet);
      }
      const logs = Array.isArray(body.logs) ? body.logs : [];
      const touched = upsertLogsBatch_(sheets.logsSheet, items, logs);
      refreshAllSummaries_(sheets, items, touched);
      return jsonOut_({
        ok: true,
        action: 'syncBatch',
        savedItemsCount: savedItemsCount,
        syncedLogsCount: logs.length,
        updatedDates: touched.dates,
        updatedWeeks: touched.weeks,
        updatedYears: touched.years,
        serverTime: nowStamp_()
      });
    }

    return jsonOut_({ ok: false, error: 'Action POST tidak dikenali: ' + action });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}
