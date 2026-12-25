/** One-time preparation of the COPY. Safe to run again. Never runs on the original sheet. Returns false if prices are missing. */

function setupSheet_() {
  var book = SpreadsheetApp.getActive();
  if (book.getName().indexOf(COPY_MARK) < 0) throw new Error('هذا ليس ملف التجربة. اسم الملف يجب أن يحتوي على كلمة: ' + COPY_MARK);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    addAppTab_(book, TABS.appUsers, ['الاسم', 'بصمة الرابط', 'مفعل', 'تاريخ الإضافة']);
    addAppTab_(book, TABS.appLog, ['الوقت', 'الشخص', 'العملية', 'الأسرة', 'تفاصيل']);
    addAppTab_(book, TABS.appOrders, ['وقت التسجيل', 'تاريخ القافلة', 'الشخص', 'الأسرة', 'قائمة الأسعار', 'التكلفة']
      .concat(ITEMS, DAMAGED.map(function (d) { return 'تالف: ' + d; }), ITEMS.map(function (n) { return 'سعر: ' + n; })));
    moveBagTicks_(book);
    fixOrderTab_(book);
    loosenDates_(book);
    newStamp_(null);
    var meta = buildMeta_(readBook_());
    return meta.priceLists.some(function (l) { return sum_(l.prices) > 0; });
  } finally {
    lock.releaseLock();
  }
}

function addAppTab_(book, name, headers) {
  var tab = book.getSheetByName(name);
  if (tab) return tab;
  tab = book.insertSheet(name, book.getSheets().length);
  tab.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
  tab.setFrozenRows(1);
  tab.setRightToLeft(true);
  tab.hideSheet();
  return tab;
}

/**
 * Moves the ticks from "row position" to "family code", then lets the old tab show them with one formula.
 * If the totals do not match afterwards, everything is put back.
 */
function moveBagTicks_(book) {
  if (book.getSheetByName(TABS.appBags)) return;
  var tab = book.getSheetByName(TABS.bags), rows = BAG.last - BAG.first + 1;
  var codes = tab.getRange(BAG.first, 1, rows, 1).getValues();
  var range = tab.getRange(BAG.first, BAG.months, rows, 12), ticks = range.getValues();
  var rules = range.getDataValidations();
  var count = function (grid) { return grid.reduce(function (n, r) { return n + r.filter(function (v) { return v === true; }).length; }, 0); };
  var orphan = ticks.some(function (r, i) { return !/^MA\d+$/.test(String(codes[i][0])) && count([r]); });
  if (orphan) throw new Error('توجد علامات شنط بدون أسرة في صفحة تعبئة. راجعها أولًا.');

  var kept = ticks.map(function (r, i) { return [codes[i][0]].concat(r.map(function (v) { return v === true; })); })
    .filter(function (r) { return count([r]); });
  var store = addAppTab_(book, TABS.appBags, ['الكود'].concat(MONTHS));
  if (kept.length) store.getRange(2, 1, kept.length, 13).setValues(kept);
  range.clearContent().clearDataValidations(); // leftover checkbox values would block the formula
  tab.getRange(BAG.first, BAG.months).setFormula(
    '=ARRAYFORMULA(IF(A5:A1004="",FALSE,IFERROR(VLOOKUP(A5:A1004,\'' + TABS.appBags + '\'!A:M,SEQUENCE(1,12,2),FALSE)=TRUE,FALSE)))');
  SpreadsheetApp.flush();
  var shown = range.getValues();
  var same = shown.every(function (r, i) { return r.every(function (v, k) { return v === (ticks[i][k] === true); }); });
  if (!same) {
    range.clearContent();
    range.setValues(ticks).setDataValidations(rules);
    book.deleteSheet(store);
    throw new Error('لم تتطابق علامات الشنط بعد النقل، فأعدنا كل شيء كما كان.');
  }
  range.protect().setDescription('تُسجل من التطبيق').setWarningOnly(true);
}

/** Rows 5-11 of طلبية read the wrong family or show #REF!. Row 12 is right, so copy it up. */
function fixOrderTab_(book) {
  var tab = book.getSheetByName(TABS.order);
  tab.getRange('B12:AF12').copyTo(tab.getRange('B5:AF11'), SpreadsheetApp.CopyPasteType.PASTE_FORMULA, false);
  tab.getRange('A1').setFormula('=COUNTIF(A5:A304,">1000")');
}

/** The old dropdowns only accept last season's dates. */
function loosenDates_(book) {
  book.getSheetByName(TABS.families).getRange(FAM.first, FAM.cols.date, FAM.last - FAM.first + 1, 1).clearDataValidations().setNumberFormat('d/m/yyyy');
  book.getSheetByName(TABS.revisits).getRange(REV.first, REV.convoy, REV.last - REV.first + 1, 1).clearDataValidations().setNumberFormat('@');
}
