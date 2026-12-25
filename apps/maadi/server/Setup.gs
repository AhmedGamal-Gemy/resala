/** One-time preparation of the COPY. Safe to run again. Never runs on the original sheet. */

function setupSheet_() {
  var book = SpreadsheetApp.getActive();
  if (book.getName().indexOf(COPY_MARK) < 0) throw new Error('هذا ليس ملف التجربة. اسم الملف يجب أن يحتوي على كلمة: ' + COPY_MARK);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    addAppTab_(book, TABS.users, ['الاسم', 'بصمة الرابط', 'مفعل', 'تاريخ الإضافة']);
    addAppTab_(book, TABS.log, LOG_HEADERS);
    var props = PropertiesService.getScriptProperties();
    if (!props.getProperty('secret')) props.setProperty('secret', Utilities.getUuid() + Utilities.getUuid());
    // The old dropdown only accepts last season's dates.
    rows_(tab_(TABS.families), FAM.first, FAM.last, FIELDS.date.col, 1).clearDataValidations();
    newStamp_(null);
  } finally {
    lock.releaseLock();
  }
}

function addAppTab_(book, name, headers) {
  if (book.getSheetByName(name)) return;
  var tab = book.insertSheet(name, book.getSheets().length);
  tab.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
  tab.setFrozenRows(1);
  tab.setRightToLeft(true);
  tab.hideSheet();
}
