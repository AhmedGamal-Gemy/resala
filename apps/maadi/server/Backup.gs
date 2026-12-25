/**
 * A copy of the families, taken before the first save of each day, in a hidden tab of the same file.
 * Values only, in the same rows and columns as إدخال, so anyone can compare the two.
 */

var BACKUP_NAME = /^_app_backup_\d{4}-\d\d-\d\d$/;
var BACKUP_UNFINISHED = '_app_backup_unfinished';
var BACKUPS_KEPT = 14;

/** Newest first. */
function backupTabs_() {
  return SpreadsheetApp.getActive().getSheets()
    .filter(function (t) { return BACKUP_NAME.test(t.getName()); })
    .sort(function (a, b) { return a.getName() < b.getName() ? 1 : -1; });
}

/**
 * Runs inside the save's lock. Returns true when it made a copy: that takes a moment, so the caller reads the sheet again.
 * keep = a copy someone is restoring from, which must not be cleared away now.
 * The copy gets its real name last, so a tab with that name is always complete. A problem here never stops the save.
 */
function backupOnce_(book, keep) {
  try {
    var file = SpreadsheetApp.getActive(), name = '_app_backup_' + dayOf_(book, new Date());
    if (file.getSheetByName(name)) return false;
    var half = file.getSheetByName(BACKUP_UNFINISHED);
    if (half) file.deleteSheet(half);
    var last = book.rows.reduce(function (n, row, i) { return isUsed_(row) ? i + 1 : n; }, 0);
    var rows = tab_(TABS.families).getRange(1, 1, FAM.first - 1, FAM.width).getValues().concat(book.rows.slice(0, last));
    var tab = file.insertSheet(BACKUP_UNFINISHED, file.getSheets().length);
    tab.hideSheet();
    if (tab.getMaxColumns() < FAM.width) tab.insertColumnsAfter(tab.getMaxColumns(), FAM.width - tab.getMaxColumns());
    if (tab.getMaxRows() < rows.length) tab.insertRowsAfter(tab.getMaxRows(), rows.length - tab.getMaxRows());
    tab.getRange(1, 1, rows.length, FAM.width).setValues(rows.map(function (row) { return row.map(rawCell_); }));
    tab.setRightToLeft(true);
    SpreadsheetApp.flush();
    tab.setName(name);
    backupTabs_().slice(BACKUPS_KEPT).forEach(function (old) { if (old.getName() !== keep) file.deleteSheet(old); });
  } catch (e) {
    console.error(e);
  }
  return true;
}

/** A value read from one cell, ready to be written into another without changing its kind. */
function rawCell_(v) { return typeof v === 'string' ? plainText_(v) : v; }

/** The row of a family in a backup, or null when it was not there yet. */
function rowInBackup_(tab, id) {
  var count = tab.getLastRow() - FAM.first + 1;
  if (count < 1) return null;
  return tab.getRange(FAM.first, 1, count, FAM.width).getValues()
    .filter(function (row) { return idOf_(row) === id && isUsed_(row); })[0] || null;
}

/** What restoring would do: {index, row, old, cells, now, then, warnings}. Throws a message for the person when it cannot be done. */
function planRestore_(book, id, tabName) {
  var old = rowInBackup_(tab_(tabName), id), index = indexFamilies_(book).at[id], warnings = [];
  if (!old) throw new Error('الأسرة غير موجودة في هذه النسخة.');
  if (index === undefined) { // its row may have been emptied by mistake
    var same = book.rows.map(function (row, i) { return idOf_(row) === id ? i : -1; }).filter(function (i) { return i >= 0; });
    if (same.length !== 1) throw new Error('كود الأسرة غير موجود في الشيت الآن، أو مكرر.');
    index = same[0];
  }
  var row = book.rows[index], now = buildFamily_(book, row), then = buildFamily_(book, old), cells = [], ids = {};
  old.forEach(function (v, i) {
    if (FORMULA_COLS.indexOf(i + 1) < 0 && !sameCell_(v, row[i])) cells.push([i + 1, rawCell_(v)]);
  });
  if (isUsed_(row) && !isSameFamily_(then.who, now.who)) warnings.push('الأسماء مختلفة: ربما هذا الكود لأسرة أخرى الآن، والاسترجاع سيمسح بياناتها.');
  ['fatherId', 'motherId', 'brideId'].forEach(function (name) { if (now[name] !== then[name]) ids[name] = old[FIELDS[name].col - 1]; });
  try {
    refuseDuplicates_(book, ids, row, false);
  } catch (e) {
    if (!e.refusal) throw e;
    warnings.push(e.message);
  }
  return { index: index, row: row, old: old, cells: cells, now: now, then: then, warnings: warnings };
}

/**
 * Puts one family back as it was in a backup. Logged like any save.
 * accepted = the warnings the person has seen. New ones stop it.
 */
function restoreFamily_(user, id, tabName, accepted) {
  if (!isReady_()) throw new Error('الملف غير مجهز.');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ctx = { user: user, opId: 'restore-' + Utilities.getUuid(), book: readBook_(), earlier: null, saved: false };
    if (backupOnce_(ctx.book, tabName)) ctx.book = readBook_();
    var plan = planRestore_(ctx.book, id, tabName);
    if (plan.warnings.some(function (w) { return (accepted || []).indexOf(w) < 0; })) throw new Error(plan.warnings.join('\n'));
    if (!plan.cells.length) return false;
    if (!sameRow_(plan.row, readRow_(plan.index))) throw moved_();
    try {
      saveRow_(ctx, plan.index, plan.cells, 'استرجاع أسرة', changesText_(ctx.book, plan.now, plan.then));
    } catch (e) { // the usual reason: an old word in a cell that now accepts only numbers or a list
      throw new Error(e.unsure ? 'لم يكتمل الاسترجاع. راجع صف الأسرة في الشيت، فقد يكون بعضه تغير.' :
        'لم يقبل الشيت بعض القيم القديمة، فلم يتغير شيء. انسخها بيدك من الصفحة المخفية ' + tabName + '.');
    } finally {
      newStamp_(null);
    }
    return true;
  } finally {
    lock.releaseLock();
  }
}
