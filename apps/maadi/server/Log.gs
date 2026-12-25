/** _app_log: who changed what. It also remembers each save by its id, so a retry is never applied twice. */

var LOG_HEADERS = ['الوقت', 'الشخص', 'العملية', 'الأسرة', 'تفاصيل', 'الحالة', 'رقم المحاولة'];
var LOG_STATUS = { started: 'بدأ', done: 'تم', undone: 'لم يتم' };
var LOG_LOOK_BACK = 5000;

/** The last line of this save that did not fail: {id, status}, or null. */
function findLog_(opId) {
  var tab = tab_(TABS.log), last = tab.getLastRow(), first = Math.max(2, last - LOG_LOOK_BACK + 1);
  if (last < 2) return null;
  var tries = tab.getRange(first, 7, last - first + 1, 1).getValues();
  for (var i = tries.length - 1; i >= 0; i--) {
    if (String(tries[i][0]) !== opId) continue;
    var line = tab.getRange(first + i, 4, 1, 3).getValues()[0];
    if (line[2] !== LOG_STATUS.undone) return { id: Number(String(line[0]).slice(2)), status: line[2] };
  }
  return null;
}

/** Returns the line's row number. */
function startLog_(ctx, id, action, details) {
  var tab = tab_(TABS.log);
  tab.appendRow([new Date(), plainText_(ctx.user), action, 'MA' + id, plainText_(details), LOG_STATUS.started, plainText_(ctx.opId)]);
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

/** Any 14 digits or more, in Arabic or Latin digits, with up to three signs or spaces between two of them. */
function hideIds_(text) { return text.replace(/\p{Nd}(?:[^\p{L}\p{N}]{0,3}\p{Nd}){13,}/gu, '(رقم مخفي)'); }

/** What a save changes, old and new, so a mistake can be put right: "التليفون: 010… ← 011…". National IDs are never written, not even one typed in a note. */
function changesText_(book, before, after) {
  var show = function (v) { return v === true ? 'نعم' : v === false || v === '' ? 'فارغ' : hideIds_(String(v)); };
  var line = function (label, a, b) { return label + ': ' + show(a) + ' ← ' + show(b); };
  var lines = [];
  Object.keys(FIELDS).forEach(function (name) {
    var a = before[name], b = after[name], label = FIELDS[name].label;
    if (!(name in after)) return;
    if (FIELDS[name].kind === 'id') {
      if (a !== b && a !== idToken_(book, b)) lines.push(label + ': تغيّر');
    } else if (name in NAMES) {
      b.forEach(function (v, i) { if (v !== a[i]) lines.push(line(label + ' / ' + NAMES[name][i], a[i], v)); });
    } else if (a !== b) lines.push(line(label, a, b));
  });
  return lines.join('\n').slice(0, 45000); // one cell holds 50,000 characters
}
