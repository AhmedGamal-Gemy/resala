/**
 * Saving. One lock, one read, then each edit is checked and written on its own.
 * An edit carries the value the person saw ("was"). If someone else changed that same field, it is refused, not overwritten.
 */

function applyOps_(user, opId, ops, since) {
  if (!Array.isArray(ops) || !ops.length || ops.length > 100) throw new Error('BAD_REQUEST');
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return { busy: true };
  try {
    var cache = CacheService.getScriptCache();
    var done = cache.get('op:' + opId);
    if (done) return { results: JSON.parse(done), sync: changesSince_(since) };

    var before = currentStamp_();
    var ctx = { user: user, book: readBook_(), log: [], changed: {} };
    var results = ops.map(function (op) {
      try {
        if (!op || !Object.prototype.hasOwnProperty.call(COMMANDS_, op.type)) throw fail_('BAD_REQUEST');
        return Object.assign({ ok: true }, COMMANDS_[op.type](ctx, op));
      } catch (e) {
        if (!e.code) console.error(e);
        return { ok: false, code: e.code || 'ERROR', message: e.code ? e.message : 'تعذر الحفظ. حاول مرة أخرى.', more: e.more };
      }
    });
    writeLog_(ctx);
    SpreadsheetApp.flush();
    cache.put('op:' + opId, JSON.stringify(results), 21600);

    // An unexpected error may leave a half-written row, and a direct edit may have arrived meanwhile:
    // in both cases memory cannot be trusted, so everyone reloads from the sheet.
    var untouched = currentStamp_() === before && !results.some(function (r) { return r.code === 'ERROR'; });
    var stamp = newStamp_(untouched ? Object.keys(ctx.changed).map(Number) : null);
    if (untouched) saveSnapshot_(stamp, { families: buildAll_(ctx.book), meta: buildMeta_(ctx.book) });
    return { results: results, sync: changesSince_(since) };
  } finally {
    lock.releaseLock();
  }
}

function fail_(code, message, more) {
  var e = new Error(message || code);
  e.code = code;
  e.more = more;
  return e;
}

var COMMANDS_ = {
  addFamily: function (ctx, op) { return addFamily_(ctx, op); },
  editFamily: function (ctx, op) { return editFamily_(ctx, op); },
  setBag: function (ctx, op) { return setBag_(ctx, op); },
  saveVisit: function (ctx, op) { return saveVisit_(ctx, op); },
  setOrder: function (ctx, op) { return setOrder_(ctx, op); },
  setPriceList: function (ctx, op) { return setPriceList_(ctx, op); },
  deliverOrder: function (ctx, op) { return deliverOrder_(ctx, op); }
};

/** Writes one block to the sheet and keeps the in-memory copy equal to it. */
function write_(ctx, part, tabName, firstRow, index, col, values) {
  tab_(tabName).getRange(firstRow + index, col, 1, values.length).setValues([values]);
  values.forEach(function (v, i) { ctx.book[part][index][col - 1 + i] = typeof v === 'string' ? v.replace(/^'/, '') : v; });
}

function touch_(ctx, id, action, details) {
  ctx.changed[id] = true;
  ctx.log.push([new Date(), ctx.user, action, 'MA' + id, details || '']);
}

function writeLog_(ctx) {
  if (!ctx.log.length) return;
  var tab = tab_(TABS.appLog);
  tab.getRange(tab.getLastRow() + 1, 1, ctx.log.length, 5).setValues(ctx.log);
}

function familyIndex_(ctx, id) {
  var i = -1;
  ctx.book.fam.some(function (r, k) {
    if (1000 + num_(r[0]) === Number(id) && isFamily_(r)) { i = k; return true; }
    return false;
  });
  if (i < 0) throw fail_('MISSING', 'الأسرة غير موجودة. ربما حُذفت من الشيت.');
  return i;
}

function familyNow_(ctx, id) {
  var row = ctx.book.fam[familyIndex_(ctx, id)];
  var visits = indexByCode_(ctx.book.rev), orders = indexByCode_(ctx.book.ord);
  return buildFamily_(row, id in visits ? ctx.book.rev[visits[id]] : null, id in orders, null);
}
