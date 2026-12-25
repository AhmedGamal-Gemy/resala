/** Adding and editing families. Both return the family's code. */

function addFamily_(ctx, op) {
  var book = ctx.book, input = op.family || {}, clean = {}, cells = [];
  var blank = buildFamily_(book, Array(FAM.width).fill(''));
  Object.keys(FIELDS).forEach(function (name) {
    clean[name] = name in NAMES ? cleanList_(name, blank[name], blank[name], input[name] || blank[name]).value
      : cleanField_(book, name, input[name]);
    cells = cells.concat(cellsOf_(book, name, clean[name]));
  });
  checkFamily_(clean, clean);

  var index = ctx.earlier ? rowOfEarlierTry_(ctx, clean) : -1;
  if (index >= 0 && isFamily_(book.rows[index])) return ctx.earlier.id; // the first try did arrive
  refuseDuplicates_(book, clean, null, op.force === true);
  if (index < 0) index = nextFreeRow_(book);
  return saveRow_(ctx, index, cells, 'أسرة جديدة', '');
}

/** The first try stopped half way. Returns its row if it holds this family, or only leftovers of it. */
function rowOfEarlierTry_(ctx, clean) {
  var book = ctx.book, index = book.rows.findIndex(function (row) { return idOf_(row) === ctx.earlier.id; });
  if (index < 0 || !isFamily_(book.rows[index])) return index;
  var sent = Object.assign({}, clean, { fatherId: idToken_(book, clean.fatherId), motherId: idToken_(book, clean.motherId) });
  return isSameFamily_(whoIs_(sent), buildFamily_(book, book.rows[index]).who) ? index : -1;
}

/** The first empty row after the last used one, so a gap that once had a code is never reused. */
function nextFreeRow_(book) {
  var index = 0, times = {};
  book.rows.forEach(function (row, i) {
    if (isUsed_(row)) index = i + 1;
    times[idOf_(row)] = (times[idOf_(row)] || 0) + 1;
  });
  for (; index < book.rows.length; index++) {
    var id = idOf_(book.rows[index]);
    if (!id || times[id] > 1) continue;
    var fresh = readRow_(index); // someone may have typed in the sheet a moment ago
    if (!isUsed_(fresh) && idOf_(fresh) === id) {
      book.rows[index] = fresh;
      return index;
    }
  }
  throw fail_('FULL', 'لا يوجد صف فارغ في الشيت. أخبر المسؤول.');
}

/** op.set = {field: new value}, op.was = {field: value the person saw}, op.who = the family they saw. */
function editFamily_(ctx, op) {
  var book = ctx.book, index = findFamily_(book, op.id), row = book.rows[index], now = buildFamily_(book, row);
  var set = op.set || {}, was = op.was || {}, clean = {}, clash = {}, cells = [];
  Object.keys(set).forEach(function (name) {
    if (!Object.prototype.hasOwnProperty.call(FIELDS, name)) throw fail_('INVALID', 'حقل غير معروف.');
    if (name in NAMES) {
      var list = cleanList_(name, now[name], was[name], set[name]);
      clean[name] = list.value;
      if (list.clash) clash[name] = now[name];
    } else {
      clean[name] = cleanField_(book, name, set[name]);
      var mine = FIELDS[name].kind === 'id' ? idToken_(book, clean[name]) : clean[name];
      if (now[name] !== was[name] && now[name] !== mine) clash[name] = now[name];
    }
    cells = cells.concat(cellsOf_(book, name, clean[name], now[name]));
  });
  if (!cells.length || (ctx.earlier && holds_(row, cells))) return now.id;
  if (!isSameFamily_(op.who, now.who)) throw moved_();
  if (Object.keys(clash).length) throw fail_('CONFLICT', 'شخص آخر عدّل نفس البيانات.', { now: clash });
  checkFamily_(Object.assign({}, now, clean), clean);
  refuseDuplicates_(book, clean, row, op.force === true);
  if (!sameRow_(row, readRow_(index))) throw moved_(); // the sheet changed while we were checking
  return saveRow_(ctx, index, cells, 'تعديل أسرة', changesText_(book, now, clean));
}

function moved_() {
  return fail_('MOVED', 'تغيّرت صفوف الشيت، فلم نحفظ حتى لا نكتب في أسرة أخرى. افتح الأسرة من القائمة مرة أخرى.');
}

/** "changed" = only the fields being saved, so an old gap in the sheet never blocks an unrelated edit. */
function checkFamily_(family, changed) {
  var touches = function (names) { return names.some(function (n) { return n in changed; }); };
  if (touches(['listName', 'father', 'mother']) && !family.listName && !family.father && !family.mother) {
    throw fail_('INVALID', 'اكتب اسمًا واحدًا على الأقل.', { field: 'listName' });
  }
  var seasonalClass = CLASSES.indexOf(family.cls) >= 3;
  if (touches(['type', 'cls']) && family.cls && seasonalClass !== (family.type === SEASONAL)) {
    throw fail_('INVALID', 'التقييم لا يناسب نوع الاستكشاف.', { field: 'cls' });
  }
  if ((changed.projectType || changed.projectGrade) && !family.services[PROJECT]) {
    throw fail_('INVALID', 'اختر خدمة "مشروع" أولًا.', { field: 'services' });
  }
}

/** The colour rule in the sheet misses an ID used once as father and once as mother. This does not. */
function refuseDuplicates_(book, clean, ownRow, force) {
  var fields = ['fatherId', 'motherId', 'brideId'];
  var idsIn = function (row) { return fields.map(function (n) { return Number(row[FIELDS[n].col - 1]) || 0; }); };
  var typed = fields.map(function (n) { return Number(clean[n]) || 0; });
  var after = ownRow ? idsIn(ownRow).map(function (id, i) { return fields[i] in clean ? typed[i] : id; }) : typed;
  fields.forEach(function (name, i) {
    if (typed[i] && after.indexOf(typed[i]) !== after.lastIndexOf(typed[i])) {
      throw fail_('INVALID', 'نفس الرقم القومي مكتوب لشخصين في الأسرة.', { field: name });
    }
  });
  var codes = [], places = [], at = indexFamilies_(book).at;
  book.rows.forEach(function (row, i) {
    if (row === ownRow || !idsIn(row).some(function (id) { return id && typed.indexOf(id) >= 0; })) return;
    var hasCode = at[idOf_(row)] === i;
    if (hasCode) codes.push(idOf_(row));
    places.push(hasCode ? 'MA' + idOf_(row) : 'الصف ' + (FAM.first + i));
  });
  if (places.length && !force) throw fail_('DUPLICATE', 'الرقم القومي مسجل من قبل: ' + places.join('، ') + '.', { ids: codes });
}
