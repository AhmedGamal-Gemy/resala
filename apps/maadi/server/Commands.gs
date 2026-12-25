/**
 * Saving. One lock, one read, one checked write.
 * An edit carries the value the person saw ("was"). If someone else changed that same field, it is refused, not overwritten.
 */

/** Returns {result, sync}, or {busy} when the page should try again. */
function applyOp_(user, opId, op, since) {
  if (!isReady_()) return { result: refuse_('NOT_READY', 'الملف غير مجهز. افتح نسخة التجربة، ومن قائمة "التطبيق" اختر "تجهيز الملف".') };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return { busy: true };
  try {
    var before = currentStamp_();
    var ctx = { user: user, opId: opId, book: null, earlier: null, saved: false };
    var result = runOp_(ctx, op || {});
    return { result: result, sync: syncAfter_(ctx, result, before, since) };
  } finally {
    lock.releaseLock();
  }
}

function isCopy_() { return SpreadsheetApp.getActive().getName().indexOf(COPY_MARK) >= 0; }

/** Only a prepared copy may be written to. */
function isReady_() {
  var book = SpreadsheetApp.getActive();
  return isCopy_() && !!book.getSheetByName(TABS.users) && !!book.getSheetByName(TABS.log);
}

function runOp_(ctx, op) {
  try {
    ctx.earlier = findLog_(ctx.opId);
    if (ctx.earlier && ctx.earlier.status === LOG_STATUS.done) return { ok: true, id: ctx.earlier.id };
    ctx.book = readBook_();
    if (backupOnce_(ctx.book)) ctx.book = readBook_();
    if (op.type === 'addFamily') return { ok: true, id: addFamily_(ctx, op) };
    if (op.type === 'editFamily') return { ok: true, id: editFamily_(ctx, op) };
    return refuse_('INVALID', 'طلب غير معروف.');
  } catch (e) {
    if (e.unsure) throw e; // the page tries again with the same id, and the log tells what happened
    if (e.refusal) return refuse_(e.refusal, e.message, e.more);
    console.error(e);
    return refuse_('ERROR', 'تعذر الحفظ. حاول مرة أخرى، وإذا تكرر أخبر المسؤول.');
  }
}

/** Writes the log line first, then the family, so a retry can always find out what happened. */
function saveRow_(ctx, index, cells, action, details) {
  var row = ctx.book.rows[index], id = idOf_(row), line = startLog_(ctx, id, action, details), status = LOG_STATUS.done, error;
  try {
    writeCells_(index, cells);
    SpreadsheetApp.flush(); // if the sheet refuses a value, find out now, not after answering "saved"
  } catch (e) {
    error = e;
    console.error(e);
    try {
      if (!holds_(readRow_(index), cells)) {
        status = LOG_STATUS.undone;
        restoreCells_(index, cells, row);
      }
    } catch (again) {
      error.unsure = true;
      throw error;
    }
  }
  finishLog_(line, status);
  if (status === LOG_STATUS.undone) throw error;
  cells.forEach(function (c) { row[c[0] - 1] = stored_(c[1]); }); // keep the copy in memory equal to the sheet
  ctx.saved = true;
  return id;
}

/**
 * Tells every page about the change. The family is already saved, so a problem here must not look like a failed save.
 * After an error or a direct edit in the sheet, memory cannot be trusted and everyone reloads.
 */
function syncAfter_(ctx, result, before, since) {
  try {
    var mustReload = result.code === 'ERROR' || result.code === 'MOVED' || result.code === 'MISSING' || (result.ok && ctx.earlier);
    if (mustReload || (ctx.saved && currentStamp_() !== before)) newStamp_(null);
    else if (ctx.saved) saveSnapshot_(newStamp_([result.id]), buildData_(ctx.book));
    return changesSince_(mustReload ? '' : since);
  } catch (e) {
    console.error(e);
    return null;
  }
}

/** An expected refusal, with a message for the person. more.field = the field it is about. */
function fail_(code, message, more) {
  var e = new Error(message);
  e.refusal = code;
  e.more = more;
  return e;
}

function refuse_(code, message, more) { return { ok: false, code: code, message: message, more: more || {} }; }
