/** What a family is, how it is recognised, and what the page gets to know about it. */

/** The code of a row, or 0 when column A is empty or is not a serial number. */
function idOf_(row) {
  return typeof row[0] === 'number' && row[0] > 0 && row[0] % 1 === 0 ? 1000 + row[0] : 0;
}

function isFamily_(row) {
  return row.slice(FIELDS.village.col - 1, FIELDS.size.col).some(function (v) { return !isBlank_(v); });
}

/**
 * Someone typed something here, even if it is not a family yet.
 * A visit type alone does not count: the sheet has such leftovers.
 */
function isUsed_(row) {
  return row.some(function (v, i) {
    return i > 1 && i + 1 !== FIELDS.type.col && FORMULA_COLS.indexOf(i + 1) < 0 && !isBlank_(v) && v !== false;
  });
}

/**
 * at = {code: row index}. A family without a code, or sharing its code with another, is only counted:
 * guessing could change the wrong one.
 */
function indexFamilies_(book) {
  var at = {}, seen = {}, total = 0;
  book.rows.forEach(function (row, i) {
    if (!isFamily_(row)) return;
    var id = idOf_(row);
    total++;
    if (id && !seen[id]) at[id] = i; else delete at[id];
    seen[id] = true;
  });
  return { at: at, noCode: total - Object.keys(at).length };
}

function findFamily_(book, id) {
  var index = indexFamilies_(book).at[Number(id)];
  if (index === undefined) throw fail_('MISSING', 'الأسرة غير موجودة في الشيت، أو كودها مكرر. افتحها من القائمة مرة أخرى.');
  return index;
}

function buildFamily_(book, row) {
  var family = { id: idOf_(row) };
  Object.keys(FIELDS).forEach(function (name) { family[name] = readField_(book, row, name); });
  family.who = whoIs_(family);
  return family;
}

function buildData_(book) {
  var options = {}, index = indexFamilies_(book);
  Object.keys(FIELDS).forEach(function (name) { if (FIELDS[name].kind === 'list') options[name] = optionsOf_(book, name); });
  return {
    families: Object.keys(index.at).map(function (id) { return buildFamily_(book, book.rows[index.at[id]]); }),
    meta: { names: NAMES, options: options, noCode: index.noCode }
  };
}

/** Short marks of who a family is. The page sends them back with an edit, so rows that moved in the sheet are noticed. */
function whoIs_(family) {
  var mark = function (text) {
    var h = 5381;
    for (var i = 0; i < text.length; i++) h = (h * 33 ^ text.charCodeAt(i)) >>> 0;
    return text && h.toString(36);
  };
  var names = [family.listName, family.father, family.mother, family.phone].map(mark);
  return names.concat(family.fatherId, family.motherId, mark(family.area)).join('.');
}

/**
 * Is this still the family the person saw? Most of the names and numbers must be unchanged: someone may have corrected one.
 * When only one was known, the area must match too, because many families share a short name.
 */
function isSameFamily_(seen, now) {
  var a = String(seen).split('.'), b = now.split('.'), area = a.pop() === b.pop();
  var known = a.filter(Boolean).length;
  var hits = a.filter(function (mark, i) { return mark && mark === b[i]; }).length;
  if (a.length !== b.length) return false;
  if (!known) return area && !b.some(Boolean);
  return hits * 2 > known && (known > 1 || area);
}
