/** Adding and editing families (tab إدخال). */

function cleanQuantities_(list, count) {
  if (!Array.isArray(list) || list.length !== count) throw fail_('INVALID', 'الكميات غير صحيحة.');
  return list.map(function (n) {
    if (typeof n !== 'number' || n % 1 || n < 0 || n > 20) throw fail_('INVALID', 'الكميات غير صحيحة.');
    return n;
  });
}

/** Checks one field and returns the value to store in the sheet. */
function cleanField_(ctx, name, value) {
  var text = String(value == null ? '' : value).trim();
  if (name === 'items') return cleanQuantities_(value, ITEMS.length);
  if (name === 'damaged') return cleanQuantities_(value, DAMAGED.length);
  if (name === 'fatherId' || name === 'motherId') {
    if (text && (!/^\d{14}$/.test(text) || Number(text) < 2e13 || Number(text) > 3.2e13)) {
      throw fail_('INVALID', 'الرقم القومي يجب أن يكون 14 رقمًا صحيحًا.');
    }
    return text ? Number(text) : '';
  }
  if (name === 'phone') {
    if (text && !/^01\d{9}$/.test(text)) throw fail_('INVALID', 'التليفون يجب أن يكون 11 رقمًا ويبدأ بـ 01.');
    return text ? Number(text) : '';
  }
  if (name === 'size') {
    var size = Number(value);
    if (size % 1 || size < 1 || size > 30) throw fail_('INVALID', 'عدد الأفراد غير صحيح.');
    return size;
  }
  if (name === 'income') {
    if (text && !isFinite(Number(text))) throw fail_('INVALID', 'الدخل يجب أن يكون رقمًا.');
    return text === '' ? '' : Number(text);
  }
  var lists = {
    area: buildMeta_(ctx.book).areas, marital: MARITAL.concat(''),
    type: [TYPES.general, TYPES.seasonal], cls: CLASSES.concat('')
  };
  if (lists[name]) {
    value = value == null ? '' : value;
    if (lists[name].indexOf(value) < 0) throw fail_('INVALID', 'اختر قيمة من القائمة.');
    return value;
  }
  if (['village', 'guide', 'listName', 'father', 'mother'].indexOf(name) < 0) throw fail_('INVALID', 'حقل غير معروف.');
  return safeText_(text);
}

/** "changed" = only the fields being saved, so an old gap in the sheet never blocks an unrelated edit. */
function checkFamily_(f, changed) {
  var touches = function (names) { return names.some(function (n) { return n in changed; }); };
  if (touches(['listName', 'father', 'mother']) && !f.listName && !f.father && !f.mother) throw fail_('INVALID', 'اكتب اسمًا واحدًا على الأقل.');
  var seasonal = f.type === TYPES.seasonal;
  if (touches(['type', 'cls']) && f.cls && (['seasonYes', 'seasonNo'].indexOf(f.cls) >= 0) !== seasonal) {
    throw fail_('INVALID', 'التقييم لا يناسب نوع الاستكشاف.');
  }
}

/** The colour rule in the sheet misses an ID used once as father and once as mother. This does not. */
function duplicates_(ctx, clean, ownId) {
  var ids = [clean.fatherId, clean.motherId].filter(Boolean);
  return ctx.book.fam.filter(function (r) {
    var id = 1000 + num_(r[0]);
    if (id === ownId) return false;
    return ids.indexOf(Number(r[FAM.cols.fatherId - 1])) >= 0 || ids.indexOf(Number(r[FAM.cols.motherId - 1])) >= 0;
  }).map(function (r) { return 1000 + num_(r[0]); });
}

function refuseDuplicates_(ctx, clean, ownId, force) {
  if (clean.fatherId && clean.fatherId === clean.motherId) throw fail_('INVALID', 'رقم الأب والأم متطابقان.');
  var same = duplicates_(ctx, clean, ownId);
  if (same.length && !force) {
    throw fail_('DUPLICATE', 'الرقم القومي مسجل من قبل للأسرة MA' + same.join(', MA') + '.', { ids: same });
  }
}

function classCells_(cls) { return CLASSES.map(function (c) { return c === cls; }); }

function addFamily_(ctx, op) {
  var clean = {}, input = op.family || {}, c = FAM.cols;
  ['listName', 'father', 'mother', 'fatherId', 'motherId', 'phone', 'village', 'area', 'guide', 'income', 'marital',
    'size', 'type', 'cls', 'items', 'damaged'].forEach(function (k) { clean[k] = cleanField_(ctx, k, input[k]); });
  checkFamily_(clean, clean);
  refuseDuplicates_(ctx, clean, 0, op.force === true);

  // First truly empty row after the last family, so a gap that once had a code is never reused.
  var last = -1;
  ctx.book.fam.forEach(function (r, i) { if (isFamily_(r)) last = i; });
  var index = last + 1;
  if (index >= ctx.book.fam.length || !num_(ctx.book.fam[index][0])) throw fail_('FULL', 'الشيت ممتلئ.');

  // C..AX is one continuous block of typed cells: one write.
  var start = c.date, end = FAM.classes + CLASSES.length - 1, row = [];
  for (var i = start; i <= end; i++) row.push('');
  var put = function (col, v) { row[col - start] = v; };
  put(c.date, new Date());
  Object.keys(c).forEach(function (k) { if (k in clean) put(c[k], clean[k]); });
  clean.items.forEach(function (n, k) { put(FAM.items + k, n || ''); });
  clean.damaged.forEach(function (n, k) { put(FAM.damaged + k, n || ''); });
  classCells_(clean.cls).forEach(function (v, k) { put(FAM.classes + k, v); });
  write_(ctx, 'fam', TABS.families, FAM.first, index, start, row);
  var id = 1000 + num_(ctx.book.fam[index][0]);
  touch_(ctx, id, 'أسرة جديدة');
  return { id: id };
}

/** op.set = {field: new value}, op.was = {field: value the person saw}. */
function editFamily_(ctx, op) {
  var index = familyIndex_(ctx, op.id), now = familyNow_(ctx, op.id), clean = {}, clash = {}, set = op.set || {}, was = op.was || {};
  Object.keys(set).forEach(function (k) {
    clean[k] = cleanField_(ctx, k, set[k]);
    if (k === 'fatherId' || k === 'motherId') return; // write-only: the page never knew the old value
    var current = JSON.stringify(now[k]);
    if (current !== JSON.stringify(was[k]) && current !== JSON.stringify(set[k])) clash[k] = now[k];
  });
  // Type and class depend on each other, so they are saved or refused together.
  checkFamily_(Object.assign({}, now, clean), clean);
  if (Object.keys(clash).length) throw fail_('CONFLICT', 'شخص آخر عدّل نفس البيانات.', { now: clash });
  refuseDuplicates_(ctx, clean, Number(op.id), op.force === true);

  Object.keys(clean).forEach(function (k) {
    var blank = function (n) { return n || ''; };
    if (k === 'items') write_(ctx, 'fam', TABS.families, FAM.first, index, FAM.items, clean.items.map(blank));
    else if (k === 'damaged') write_(ctx, 'fam', TABS.families, FAM.first, index, FAM.damaged, clean.damaged.map(blank));
    else if (k === 'cls') write_(ctx, 'fam', TABS.families, FAM.first, index, FAM.classes, classCells_(clean.cls));
    else write_(ctx, 'fam', TABS.families, FAM.first, index, FAM.cols[k], [clean[k]]);
  });
  touch_(ctx, op.id, 'تعديل أسرة', Object.keys(clean).join(', '));
}
