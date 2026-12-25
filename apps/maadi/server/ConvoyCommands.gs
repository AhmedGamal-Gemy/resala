/** Bags, visits, the convoy order and delivery. */

/** Ticks are stored by family code in _app_bags, so they can never slide to another family. */
function setBag_(ctx, op) {
  var month = Number(op.month), family = familyNow_(ctx, op.id), code = 'MA' + Number(op.id);
  if (!(month >= 1 && month <= 12) || month % 1 || typeof op.on !== 'boolean') throw fail_('INVALID', 'الشهر غير صحيح.');
  if (op.on && !family.bags) throw fail_('INVALID', 'هذه الأسرة ليست في قائمة التعبئة.');
  var index = ctx.book.bags.map(function (r) { return String(r[0]); }).indexOf(code);
  if (index < 0) {
    var row = [code].concat(MONTHS.map(function () { return false; }));
    ctx.book.bags.push(row);
    index = ctx.book.bags.length - 1;
    write_(ctx, 'bags', TABS.appBags, 2, index, 1, row);
  }
  write_(ctx, 'bags', TABS.appBags, 2, index, month + 1, [op.on]);
  touch_(ctx, op.id, op.on ? 'تسليم شنطة' : 'إلغاء تسليم شنطة', MONTHS[month - 1]);
}

function saveVisit_(ctx, op) {
  var family = familyNow_(ctx, op.id);
  if (Object.keys(RESULTS).map(function (k) { return RESULTS[k]; }).indexOf(op.result) < 0) throw fail_('INVALID', 'نتيجة الزيارة غير صحيحة.');
  if (family.cls !== 'A' && family.cls !== 'B') throw fail_('INVALID', 'الزيارة للأسر المستحقة A أو B فقط.');
  if (family.visit && family.visit.delivered) throw fail_('INVALID', 'هذه الأسرة استلمت أجهزتها بالفعل.');
  var seen = JSON.stringify(op.was || null), now = JSON.stringify(family.visit);
  if (seen !== now) throw fail_('CONFLICT', 'شخص آخر سجّل هذه الزيارة. راجع البيانات الجديدة.');

  var yes = op.result === RESULTS.yes;
  var items = yes ? cleanQuantities_(op.items, ITEMS.length) : ITEMS.map(function () { return 0; });
  var damaged = yes ? cleanQuantities_(op.damaged, DAMAGED.length) : DAMAGED.map(function () { return 0; });
  var visits = indexByCode_(ctx.book.rev), index = visits[op.id];
  if (index === undefined) {
    // Continue after the last used row: easier to read in the sheet than filling gaps.
    index = -1;
    ctx.book.rev.forEach(function (r, i) { if (r[0] !== '' && r[0] !== null) index = i; });
    index++;
    if (index >= ctx.book.rev.length) throw fail_('FULL', 'صفحة الإعادة ممتلئة.');
    write_(ctx, 'rev', TABS.revisits, REV.first, index, REV.code, [Number(op.id)]);
  }
  var blank = function (n) { return n || ''; };
  write_(ctx, 'rev', TABS.revisits, REV.first, index, REV.result, [op.result]);
  write_(ctx, 'rev', TABS.revisits, REV.first, index, REV.priceList, [buildMeta_(ctx.book).priceList]);
  write_(ctx, 'rev', TABS.revisits, REV.first, index, REV.items, items.map(blank));
  write_(ctx, 'rev', TABS.revisits, REV.first, index, REV.damaged, damaged.map(blank));
  // A family that is postponed, cancelled or needs nothing must not stay in the order.
  if (!sum_(items)) removeFromOrder_(ctx, op.id);
  touch_(ctx, op.id, 'زيارة', op.result);
}

function removeFromOrder_(ctx, id) {
  ctx.book.ord.forEach(function (r, i) {
    if (Number(r[0]) === Number(id)) write_(ctx, 'ord', TABS.order, ORD.first, i, ORD.code, ['']);
  });
}

function setOrder_(ctx, op) {
  var family = familyNow_(ctx, op.id);
  if (typeof op.on !== 'boolean') throw fail_('BAD_REQUEST');
  if (op.on && !family.inOrder) {
    if (family.state !== 'ready') throw fail_('INVALID', 'الأسرة ليست جاهزة للطلبية.');
    var index = ctx.book.ord.map(function (r) { return r[0] === '' || r[0] === null; }).indexOf(true);
    if (index < 0) throw fail_('FULL', 'الطلبية ممتلئة.');
    write_(ctx, 'ord', TABS.order, ORD.first, index, ORD.code, [Number(op.id)]);
  }
  if (!op.on) removeFromOrder_(ctx, op.id);
  touch_(ctx, op.id, op.on ? 'إضافة للطلبية' : 'حذف من الطلبية');
}

function setPriceList_(ctx, op) {
  if (!findPriceList_(buildMeta_(ctx.book).priceLists, op.name)) throw fail_('INVALID', 'قائمة أسعار غير معروفة.');
  tab_(TABS.order).getRange(2, 5).setValue(op.name);
  ctx.book.ordHead[0][4] = op.name;
  ctx.log.push([new Date(), ctx.user, 'قائمة الأسعار', '', op.name]);
}

/** Records the convoy, keeps a permanent copy with the prices of the day, then empties the order. */
function deliverOrder_(ctx, op) {
  var date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(op.date || ''));
  if (!date || !MONTHS[Number(date[2]) - 1]) throw fail_('INVALID', 'اختر تاريخ القافلة.');
  var ids = Object.keys(indexByCode_(ctx.book.ord)).map(Number).sort();
  if (!ids.length) throw fail_('INVALID', 'الطلبية فارغة.');
  if (JSON.stringify(ids) !== JSON.stringify((op.ids || []).map(Number).sort())) {
    throw fail_('CONFLICT', 'الطلبية تغيّرت. راجعها ثم أكّد مرة أخرى.');
  }
  var families = ids.map(function (id) { return familyNow_(ctx, id); });
  var bad = families.filter(function (f) { return f.state !== 'ordered'; });
  if (bad.length) throw fail_('INVALID', 'أسرة في الطلبية بدون زيارة مكتملة: MA' + bad[0].id);

  var meta = buildMeta_(ctx.book);
  var list = findPriceList_(meta.priceLists, meta.priceList);
  var priced = list && families.every(function (f) {
    return f.visit.items.every(function (n, i) { return !n || list.prices[i] > 0; });
  });
  if (!priced) throw fail_('NO_PRICES', 'يوجد جهاز بدون سعر في قائمة الأسعار. راجع الأسعار أولًا.');
  var day = Number(date[3]), month = MONTHS[Number(date[2]) - 1], year = Number(date[1]);
  var archive = families.map(function (f) {
    var cost = sum_(f.visit.items.map(function (n, i) { return n * list.prices[i]; }));
    return [new Date(), op.date, ctx.user, 'MA' + f.id, list.name, cost].concat(f.visit.items, f.visit.damaged, list.prices);
  });
  var history = tab_(TABS.appOrders);
  history.getRange(history.getLastRow() + 1, 1, archive.length, archive[0].length).setValues(archive);

  tab_(TABS.order).getRange(3, 1, 1, 3).setValues([[day, month, year]]);
  var visits = indexByCode_(ctx.book.rev);
  families.forEach(function (f) {
    write_(ctx, 'rev', TABS.revisits, REV.first, visits[f.id], REV.delivered, [true, day + '/' + month + '/' + year]);
    removeFromOrder_(ctx, f.id);
    touch_(ctx, f.id, 'تسليم أجهزة', op.date);
  });
}
