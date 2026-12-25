/** The only file that reads or writes the families. No rules here. */

function tab_(name) {
  var tab = SpreadsheetApp.getActive().getSheetByName(name);
  if (!tab) throw new Error('الصفحة غير موجودة: ' + name);
  return tab;
}

/** Rows first..last of a tab, or fewer when rows were deleted and the tab is now shorter. */
function rows_(tab, first, last, col, width) {
  return tab.getRange(first, col, Math.min(last, tab.getMaxRows()) - first + 1, width);
}

/** One read for all families, one for the area list. */
function readBook_() {
  return {
    rows: rows_(tab_(TABS.families), FAM.first, FAM.last, 1, FAM.width).getValues(),
    areas: rows_(tab_(TABS.areas), AREAS.first, AREAS.last, AREAS.col, 1).getValues()
      .map(function (r) { return String(r[0]); }).filter(function (a) { return a.trim(); }),
    zone: SpreadsheetApp.getActive().getSpreadsheetTimeZone(), // dates in cells belong to the sheet's own time zone
    secret: PropertiesService.getScriptProperties().getProperty('secret'),
    days: {}
  };
}

function readRow_(index) {
  return tab_(TABS.families).getRange(FAM.first + index, 1, 1, FAM.width).getValues()[0];
}

/**
 * cells = [[column, value], ...]. Neighbouring columns are written together, so the formula columns split the writes.
 * The last block goes first: a new family only counts once its first block (names and area) is in.
 */
function writeCells_(index, cells) {
  var blocks = [];
  cells.slice().sort(function (a, b) { return a[0] - b[0]; }).forEach(function (c) {
    if (FORMULA_COLS.indexOf(c[0]) >= 0) throw new Error('formula column ' + c[0]);
    var last = blocks[blocks.length - 1];
    if (last && last.col + last.values.length === c[0]) last.values.push(c[1]);
    else blocks.push({ col: c[0], values: [c[1]] });
  });
  blocks.reverse().forEach(function (b) {
    tab_(TABS.families).getRange(FAM.first + index, b.col, 1, b.values.length).setValues([b.values]);
  });
}

/** What a written value looks like when it is read again. */
function stored_(value) { return typeof value === 'string' ? value.replace(/^'/, '') : value; }

function sameCell_(a, b) { return isDate_(a) && isDate_(b) ? a.getTime() === b.getTime() : a === b; }

/** Same family data and same serial. The formula cells may differ. */
function sameRow_(a, b) {
  return a.every(function (v, i) { return (i > 0 && FORMULA_COLS.indexOf(i + 1) >= 0) || sameCell_(v, b[i]); });
}

/** Are all these cells already in the row? */
function holds_(row, cells) {
  return cells.every(function (c) { return sameCell_(row[c[0] - 1], stored_(c[1])); });
}

/** After a failed write: puts the old value back in each cell that changed, and touches nothing else. */
function restoreCells_(index, cells, before) {
  var now = readRow_(index);
  writeCells_(index, cells.filter(function (c) { return !sameCell_(now[c[0] - 1], before[c[0] - 1]); }).map(function (c) {
    var old = before[c[0] - 1];
    return [c[0], typeof old === 'string' ? plainText_(old) : old];
  }));
  SpreadsheetApp.flush();
}

/**
 * Keeps typed text as it is. Without the leading ' (which the sheet hides),
 * "=..." would become a formula, "1/2" a date and "010" the number 10.
 */
function plainText_(text) {
  return text && /^[^\p{L}]|[\d٠-٩]|^(true|false)$/iu.test(text) ? "'" + text : text;
}

/** A cell date as yyyy-MM-dd. Few different dates exist, so each is worked out once. */
function dayOf_(book, date) {
  var t = date.getTime();
  return book.days[t] || (book.days[t] = Utilities.formatDate(date, book.zone, 'yyyy-MM-dd'));
}

function dateFrom_(book, day) { return Utilities.parseDate(day, book.zone, 'yyyy-MM-dd'); }
