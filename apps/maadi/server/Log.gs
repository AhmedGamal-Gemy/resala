/** _app_log: who changed what. It also remembers each save by its id, so a retry is never applied twice. */

var LOG_HEADERS = ['الوقت', 'الشخص', 'العملية', 'الأسرة', 'تفاصيل', 'الحالة', 'رقم المحاولة'];
var LOG_STATUS = { started: 'بدأ', done: 'تم', undone: 'لم يتم' };
var LOG_LOOK_BACK = 1000;

/** The last line of this save that did not fail: {id, status}, or null. */
function findLog_(opId) {
  var tab = tab_(TABS.log), last = tab.getLastRow(), first = Math.max(2, last - LOG_LOOK_BACK + 1);
  if (last < 2) return null;
  var hit = tab.getRange(first, 4, last - first + 1, 4).getValues().reverse()
    .find(function (r) { return String(r[3]) === opId && r[2] !== LOG_STATUS.undone; });
  return hit ? { id: Number(String(hit[0]).slice(2)), status: hit[2] } : null;
}

/** Returns the line's row number. */
function startLog_(ctx, id, action, details) {
  var tab = tab_(TABS.log);
  tab.appendRow([new Date(), plainText_(ctx.user), action, 'MA' + id, details, LOG_STATUS.started, plainText_(ctx.opId)]);
  return tab.getLastRow();
}

/** If this fails the line keeps saying "started", and a retry looks at the family itself. */
function finishLog_(line, status) {
  try {
    tab_(TABS.log).getRange(line, 6, 1, 1).setValues([[status]]);
  } catch (e) {
    console.error(e);
  }
}
