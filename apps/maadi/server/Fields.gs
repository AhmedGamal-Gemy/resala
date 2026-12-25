/** Turns one field into what the page sees, checks what the page sends, and turns it back into cells. */

function isBlank_(v) { return v === '' || v === null || v === undefined; }
function isDate_(v) { return Object.prototype.toString.call(v) === '[object Date]'; }

/** Old cells hold all sorts of things. Whatever is there is shown as text, never as an error. */
function textOf_(book, v) {
  if (isBlank_(v)) return '';
  return isDate_(v) ? dayOf_(book, v).split('-').reverse().map(Number).join('/') : String(v);
}
function numberOf_(book, v) {
  var isNumber = typeof v === 'number' || (typeof v === 'string' && v.trim() && !isNaN(Number(v)));
  return isNumber ? Number(v) : textOf_(book, v);
}

/**
 * A saved national ID never leaves the server. The page gets this instead: it changes when the number changes,
 * and cannot be turned back into the number without the secret made by setup.
 */
function idToken_(book, id) {
  if (isBlank_(id)) return '';
  if (!book.secret) return 'id-saved';
  return 'id-' + hex_(Utilities.computeHmacSha256Signature(String(id), book.secret)).slice(0, 12);
}

function readField_(book, row, name) {
  var f = FIELDS[name], v = row[f.col - 1];
  var group = function () { return row.slice(f.col - 1, f.col - 1 + NAMES[name].length); };
  switch (f.kind) {
    case 'id': return idToken_(book, v);
    case 'phone': return textOf_(book, v).replace(/^(1\d{9})$/, '0$1');
    case 'date': return isDate_(v) ? dayOf_(book, v) : textOf_(book, v);
    case 'number': case 'size': return numberOf_(book, v);
    case 'counts': return group().map(function (n) { return numberOf_(book, n) || 0; }); // an odd word stays a word
    case 'ticks': return group().map(function (t) { return t === true; });
    case 'class': return CLASSES.filter(function (_, i) { return row[f.col - 1 + i] === true; })[0] || '';
    default: return textOf_(book, v);
  }
}

/** Returns the value in its clean form, or refuses it with a message for the person. */
function cleanField_(book, name, value) {
  var f = FIELDS[name], text = String(isBlank_(value) ? '' : value).trim(), n = Number(text);
  var need = function (ok, message) { if (!ok) throw fail_('INVALID', message, { field: name }); };
  switch (f.kind) {
    case 'id':
      need(!text || (/^\d{14}$/.test(text) && n >= 2e13 && n <= 3.2e13), 'الرقم القومي يجب أن يكون 14 رقمًا صحيحًا.');
      return text;
    case 'phone':
      need(!text || /^01[0-5]\d{8}$/.test(text), 'التليفون يجب أن يكون 11 رقمًا ويبدأ بـ 01.');
      return text;
    case 'date':
      need(!text || (/^(19|20)\d\d-\d\d-\d\d$/.test(text) && dayOf_(book, dateFrom_(book, text)) === text), 'التاريخ غير صحيح.');
      return text;
    case 'number':
      need(isFinite(n), 'الدخل يجب أن يكون رقمًا.');
      return text && n;
    case 'size':
      need(n % 1 === 0 && n >= 1 && n <= 30, 'اكتب عدد الأفراد، من 1 إلى 30.');
      return n;
    case 'class':
      need(!text || CLASSES.indexOf(text) >= 0, 'اختر قيمة من القائمة.');
      return text;
    case 'list': // not trimmed: one area really ends with a space in the sheet
      value = isBlank_(value) ? '' : value;
      need(value === '' ? !f.required : optionsOf_(book, name).indexOf(value) >= 0, 'اختر قيمة من القائمة.');
      return value;
    default:
      need(text.length <= 2000, 'النص طويل جدًا.');
      return text;
  }
}

function optionsOf_(book, name) { return name === 'area' ? book.areas : FIELDS[name].options; }

/** Quantities and services: each item is its own small field, so two people can change different items. */
function cleanList_(name, now, was, value) {
  var size = NAMES[name].length, ticks = FIELDS[name].kind === 'ticks', clash = false;
  var fits = function (list) { return Array.isArray(list) && list.length === size; };
  var isGood = function (v) { return ticks ? typeof v === 'boolean' : typeof v === 'number' && v % 1 === 0 && v >= 0 && v <= 20; };
  if (!fits(value) || !fits(was)) throw fail_('INVALID', 'القائمة غير صحيحة.', { field: name });
  var merged = now.map(function (current, i) {
    if (value[i] === was[i]) return current;
    if (!isGood(value[i])) throw fail_('INVALID', 'الكميات غير صحيحة.', { field: name });
    if (current !== was[i] && current !== value[i]) clash = true;
    return value[i];
  });
  return { value: merged, clash: clash };
}

/** The cells to write for a clean value. "now" (optional) skips list items that did not change. */
function cellsOf_(book, name, value, now) {
  var f = FIELDS[name];
  switch (f.kind) {
    case 'counts': case 'ticks':
      return value.map(function (v, i) { return [f.col + i, v === 0 ? '' : v]; })
        .filter(function (_, i) { return !now || value[i] !== now[i]; });
    case 'class': return CLASSES.map(function (c, i) { return [f.col + i, c === value]; });
    case 'id': case 'phone': return [[f.col, value && Number(value)]];
    case 'date': return [[f.col, value && dateFrom_(book, value)]];
    case 'text': return [[f.col, plainText_(value)]];
    default: return [[f.col, value]];
  }
}
