const test = require('node:test'), assert = require('node:assert');
const { newServer, raw, col, AREA_NAMES } = require('./fixture');
const { formatDay } = require('./fake-values');

let n = 0;
const apply = (s, op, id = 'op' + ++n) => s.call('apiApply', '', id, op, '');
const one = (s, op, id) => apply(s, op, id).result;
const all = (s) => s.call('apiSync', '', '').families;
const get = (s, id) => all(s).find((f) => f.id === id);
const list = (size, o, zero = 0) => Array(size).fill(zero).map((z, i) => (i in o ? o[i] : z));
const items = (o) => list(17, o), services = (...on) => list(8, Object.fromEntries(on.map((i) => [i, true])), false);
const newFamily = (o) => ({ type: 'addFamily', family: { listName: 'أسرة جديدة', area: AREA_NAMES[1], size: 6, type: 'عام', cls: 'A', date: '2026-12-25', items: items({ 0: 1 }), ...o } });
const edit = (s, id, set, was, more) => {
  const f = get(s, id) || {};
  return one(s, { type: 'editFamily', id, who: f.who, set, was: was || Object.fromEntries(Object.keys(set).map((k) => [k, f[k]])), ...more });
};
const sheet = (s) => s.book.getSheetByName('إدخال').cells;
const cell = (s, id, letters) => sheet(s)[id - 1001 + 3][col(letters) - 1];
/** Which cells differ after doing something, as "row:col". */
const changed = (s, act) => {
  const before = sheet(s).map((r) => [...r]);
  act();
  return sheet(s).flatMap((r, i) => r.flatMap((v, k) => (Object.is(v, before[i][k]) ? [] : [`${i + 1}:${k + 1}`])));
};

test('setup refuses the original sheet, adds two tabs only, and is safe to run twice', () => {
  assert.throws(() => raw('المعادي 2027').box.setupSheet_(), /تجربة/);
  const s = raw('تجربة'), before = s.book.list.length;
  assert.deepEqual(changed(s, () => { s.box.setupSheet_(); s.box.setupSheet_(); }), []);
  assert.deepEqual(s.book.list.slice(before).map((t) => t.name), ['_app_users', '_app_log']);
});
test('nothing is saved before setup, or on the original sheet', () => {
  assert.equal(one(raw('تجربة'), newFamily()).code, 'NOT_READY');
  const s = newServer();
  s.book.getName = () => 'المعادي 2027';
  assert.deepEqual(changed(s, () => assert.equal(one(s, newFamily()).code, 'NOT_READY')), []);
});
test('strangers and disabled links are refused', () => {
  const s = newServer(), key = s.box.addUser_('شخص 1');
  s.state.email = '';
  assert.throws(() => s.call('apiSync', '', ''), /DENIED/);
  assert.throws(() => s.call('apiApply', 'wrong', 'x', {}, ''), /DENIED/);
  assert.ok(s.call('apiSync', key, '').families.length);
  assert.ok(!JSON.stringify(s.book.getSheetByName('_app_users').cells).includes(key));
  assert.match(s.box.doGet({ parameter: {} }).html, /لا يعمل/);
  s.book.getSheetByName('_app_users').cells[1][2] = false;
  Object.keys(s.cache).filter((k) => k.startsWith('user:')).forEach((k) => delete s.cache[k]);
  assert.throws(() => s.call('apiSync', key, ''), /DENIED/);
});
test('the page can call only what it should', () => {
  const open = Object.keys(newServer().box).filter((k) => !k.endsWith('_') && typeof newServer().box[k] === 'function');
  assert.deepEqual(open.sort(), ['apiApply', 'apiSync', 'doGet', 'menuAddUser', 'menuAppUrl', 'menuRestore', 'menuSetup', 'menuStopUser', 'onEdit', 'onOpen']);
});

test('add: every field lands in its own column and the formula columns stay', () => {
  const s = newServer();
  const full = {
    date: '2026-12-25', village: 'قرية', area: AREA_NAMES[1], guide: 'دليل', listName: 'أسرة', income: -250, marital: 'أرملة', father: 'أب', fatherId: '29001010000001',
    mother: 'أم', motherId: '29001010000002', phone: '01000000000', size: 5, type: 'عام', cls: 'B', items: items({ 0: 2, 16: 1 }), damaged: list(6, { 5: 1 }),
    bride: 'عروسة', brideId: '30001010000003', groom: 'عريس', brideStatus: 'مخطوبة', engagement: '2026-11-01', wedding: '1/2/2027', notes: '10/11 سطر\nسطر',
    services: services(0, 7), projectType: 'ماكينة', projectGrade: 'B'
  };
  const cells = changed(s, () => assert.equal(one(s, newFamily(full)).id, 1007)); // the leftover visit type does not take a code
  assert.ok(cells.every((c) => c.startsWith('10:')));
  const want = { D: 'قرية', E: AREA_NAMES[1], F: 'دليل', G: 'أسرة', H: -250, I: 'أرملة', J: 'أب', K: 29001010000001, L: 'أم', M: 29001010000002, N: 1000000000, O: 5,
    P: 'عروسة', Q: 30001010000003, R: 'عريس', S: 'مخطوبة', U: '1/2/2027', V: 2, W: '', AL: 1, AM: '', AR: 1, AS: 'عام', AT: false, AU: true, AX: false,
    AY: 0, AZ: '10/11 سطر\nسطر', BA: false, BB: true, BC: false, BI: true, BJ: 'ماكينة', BK: 'B', A: 7, B: 'MA1007' };
  Object.entries(want).forEach(([k, v]) => assert.equal(cell(s, 1007, k), v, k));
  assert.deepEqual(['C', 'T'].map((k) => formatDay(cell(s, 1007, k), 'Africa/Cairo')), ['2026-12-25', '2026-11-01']);
  const f = get(s, 1007), hidden = { fatherId: f.fatherId, motherId: f.motherId, brideId: f.brideId };
  assert.ok(Object.values(hidden).every((t) => /^id-[0-9a-f]{12}$/.test(t)) && new Set(Object.values(hidden)).size === 3);
  assert.deepEqual(f, { id: 1007, ...full, ...hidden, who: f.who });
  assert.deepEqual(s.book.getSheetByName('_app_log').cells[1].slice(1, 4), ['المالك', 'أسرة جديدة', 'MA1007']);
});
test('add: typed text never becomes a formula, a date or a number', () => {
  const s = newServer(), odd = { listName: '=HYPERLINK("x")', father: '1/2', mother: '010', guide: "'اسم", village: '+5', notes: 'true' };
  const f = get(s, one(s, newFamily(odd)).id);
  Object.entries(odd).forEach(([k, v]) => assert.equal(f[k], v));
});
test('add: a row that already holds something is never overwritten', () => {
  const s = newServer();
  sheet(s)[20][col('AZ') - 1] = 'ملاحظة وحيدة';
  assert.equal(one(s, newFamily()).id, 1000 + 21 - 3 + 1);
});
test('add: duplicate ID is caught across father, mother and bride, and can be forced', () => {
  const s = newServer(), id = '29001010000001';
  one(s, newFamily({ fatherId: id }));
  assert.equal(one(s, newFamily({ motherId: id })).code, 'DUPLICATE');
  assert.match(one(s, newFamily({ brideId: id })).message, /MA1007/);
  assert.equal(one(s, { ...newFamily({ motherId: id }), force: true }).id, 1008);
  assert.equal(one(s, newFamily({ fatherId: '29001010000009', motherId: '29001010000009' })).code, 'INVALID');
  assert.equal(edit(s, 1007, { motherId: id }, { motherId: '' }, { force: true }).code, 'INVALID');
  assert.deepEqual(one(s, newFamily({ motherId: id })).more.ids, [1007, 1008]);
});
test('add: bad values are refused and nothing is written', () => {
  const s = newServer();
  const bad = [{ area: 'غير موجودة' }, { cls: 'seasonYes' }, { type: '' }, { items: [1] }, { items: items({ 0: -1 }) }, { items: items({ 0: '=1' }) },
    { services: list(8, { 1: 1 }, false) }, { listName: ' ' }, { date: '2026-02-31' }, { date: '25/12/2026' }, { marital: 'x' }, { brideStatus: 'x' },
    { projectGrade: 'C' }, { projectGrade: 'A' }, { projectType: 'ماكينة' }, { notes: 'س'.repeat(2001) }]; // simple fields: bad-values.js
  assert.deepEqual(changed(s, () => bad.forEach((b) => assert.equal(one(s, newFamily(b)).code, 'INVALID', JSON.stringify(b)))), []);
});
test('add: full sheet is reported', () => {
  const s = newServer();
  sheet(s)[1002][col('G') - 1] = 'آخر أسرة';
  assert.equal(one(s, newFamily()).code, 'FULL');
});

test('edit: only the changed cells are written, even in a family full of odd values', () => {
  const s = newServer(), f = get(s, 1005);
  assert.deepEqual([f.area, f.income, f.marital, f.phone, f.size, f.engagement, f.wedding, f.items[2], f.projectGrade],
    ['منطقة قديمة', 'لا يعرف', 'منفصلة', 'بدون', '5 أو 6', '2026', '20/3/2026', 'واحدة', 'ج']);
  assert.deepEqual(changed(s, () => assert.ok(edit(s, 1005, { guide: 'دليل' }).ok)), ['8:6']);
  assert.deepEqual(changed(s, () => assert.ok(edit(s, 1005, { items: items({ 0: 1, 2: 'واحدة' }) }).ok)), ['8:22']);
  assert.deepEqual(changed(s, () => assert.ok(edit(s, 1005, { services: services(1) }).ok)), ['8:55']);
  assert.deepEqual(changed(s, () => assert.ok(edit(s, 1005, { items: items({ 0: 1, 2: 2 }) }).ok)), ['8:24']); // replaced on purpose
  assert.deepEqual(changed(s, () => assert.ok(edit(s, 1005, { cls: 'A' }).ok)), ['8:46', '8:48']);
  assert.deepEqual(changed(s, () => assert.ok(edit(s, 1005, { notes: '' }).ok)), ['8:52']);
});
test('dates: shown and saved without a day shift, in any sheet time zone', () => {
  for (const zone of ['Africa/Cairo', 'America/Los_Angeles', 'Asia/Tokyo', 'UTC']) {
    const s = newServer({ zone });
    assert.deepEqual([get(s, 1003).date, get(s, 1004).date], ['2025-11-07', 'العينة العشوائية']);
    for (const day of ['2026-12-25', '2027-04-30', '2027-10-29']) { // the last two are clock-change days in Egypt
      assert.ok(edit(s, 1003, { date: day }).ok);
      assert.equal(formatDay(cell(s, 1003, 'C'), zone), day);
      assert.equal(get(s, 1003).date, day);
    }
  }
});
test('edit: different fields both survive, same field is not overwritten', () => {
  const s = newServer(), old = get(s, 1001);
  assert.ok(edit(s, 1001, { size: 7 }).ok);
  assert.ok(edit(s, 1001, { guide: 'دليل' }, { guide: old.guide }).ok);
  const clash = edit(s, 1001, { size: 9 }, { size: old.size });
  assert.deepEqual([clash.code, clash.more.now], ['CONFLICT', { size: 7 }]);
  assert.deepEqual([get(s, 1001).size, get(s, 1001).guide], [7, 'دليل']);
});
test('edit: two people can change different items or services, but not the same one', () => {
  const s = newServer(), was = get(s, 1001);
  const set = (key, i, v) => edit(s, 1001, { [key]: was[key].map((x, k) => (k === i ? v : x)) }, { [key]: was[key] });
  assert.ok(set('items', 0, 3).ok && set('items', 4, 1).ok && set('services', 1, true).ok && set('services', 2, true).ok);
  assert.deepEqual([get(s, 1001).items, get(s, 1001).services], [items({ 0: 3, 1: 2, 4: 1 }), services(1, 2)]);
  assert.equal(set('items', 0, 1).code, 'CONFLICT');
});
test('edit: a national ID changed by someone else meanwhile is not replaced silently', () => {
  const s = newServer(), set = (last, was) => edit(s, 1001, { fatherId: '2900101000000' + last }, { fatherId: was });
  assert.ok(set(1, '').ok);
  const first = get(s, 1001).fatherId, clash = set(2, '');
  assert.deepEqual([clash.code, clash.more.now], ['CONFLICT', { fatherId: first }]);
  assert.ok(set(2, first).ok);
  assert.equal(set(3, first).code, 'CONFLICT'); // both replaced a saved one
  assert.ok(!JSON.stringify([clash, all(s)]).includes('2900101'));
});
test('edit: unknown family and unknown field', () => {
  const s = newServer();
  assert.equal(edit(s, 1900, { size: 3 }, {}).code, 'MISSING');
  assert.equal(edit(s, 1001, { constructor: 'x' }, {}).code, 'INVALID');
});

/** Swaps what two rows hold, but not their codes: what sorting C:BK does. */
const swap = (s, a, b) => {
  const rows = sheet(s), x = rows[a - 998], y = rows[b - 998];
  for (let c = 2; c < 63; c++) [x[c], y[c]] = [y[c], x[c]];
};
test('rows sorted in the sheet: an edit never lands on another family', () => {
  const s = newServer(), who = get(s, 1001).who, size = get(s, 1001).size;
  swap(s, 1001, 1003);
  let r;
  assert.deepEqual(changed(s, () => { r = apply(s, { type: 'editFamily', id: 1001, who, set: { size: 9 }, was: { size } }); }), []);
  assert.deepEqual([r.result.code, r.sync.full], ['MOVED', true]);
  assert.equal(r.sync.families.find((f) => f.id === 1001).listName, 'أسرة عم حسن');
  assert.equal(one(s, { type: 'editFamily', id: 1001, set: { size: 9 }, was: { size: 7 } }).code, 'MOVED'); // no mark at all
});
test('two families with the same short name are told apart by area', () => {
  const s = newServer();
  sheet(s)[4][6] = sheet(s)[5][6] = 'أم محمد'; // 1002 and 1003, different areas
  const who = get(s, 1002).who;
  swap(s, 1002, 1003);
  assert.equal(one(s, { type: 'editFamily', id: 1002, who, set: { guide: 'x' }, was: { guide: '' } }).code, 'MOVED');
});
test('one corrected name does not block other edits of the family', () => {
  const s = newServer(), who = get(s, 1001).who;
  assert.ok(edit(s, 1001, { father: 'اسم مصحح' }).ok);
  assert.ok(one(s, { type: 'editFamily', id: 1001, who, set: { size: 9 }, was: { size: 6 } }).ok);
});
test('the row is read again just before writing', () => {
  const s = newServer(), real = s.box.readRow_;
  s.box.readRow_ = (i) => { s.box.readRow_ = real; sheet(s)[3][9] = 'كتبه شخص في الشيت'; return real(i); };
  assert.equal(edit(s, 1001, { size: 9 }).code, 'MOVED');
  assert.equal(cell(s, 1001, 'O'), 6);
  s.box.readRow_ = (i) => { s.box.readRow_ = real; sheet(s)[9][3] = 'كتبه شخص في الشيت'; return real(i); };
  assert.equal(one(s, newFamily()).id, 1008); // 1007 was taken a moment ago
  assert.equal(cell(s, 1007, 'D'), 'كتبه شخص في الشيت');
});
test('rows without a valid code are counted, and never edited or used', () => {
  const s = newServer(), rows = sheet(s);
  rows[3][0] = ''; rows[4][0] = 0; rows[5][0] = 4; rows[9][0] = 9; // no code, zero, same as 1004, and an empty row same as 1009
  const r = s.call('apiSync', '', '');
  assert.deepEqual([r.families.map((f) => f.id), r.meta.noCode], [[1005, 1006], 4]);
  assert.deepEqual(changed(s, () => [1000, 1001, 1004].forEach((id) => assert.equal(edit(s, id, { size: 3 }, {}).code, 'MISSING'))), []);
  assert.equal(one(s, newFamily()).id, 1008);
  rows[3][10] = 29001010000001;
  assert.match(one(s, newFamily({ fatherId: '29001010000001' })).message, /الصف 4/);
});
test('a shorter sheet works until its last row', () => {
  const s = newServer({ rows: 10 });
  assert.equal(all(s).length, 6);
  assert.equal(one(s, newFamily()).id, 1007);
  assert.equal(one(s, newFamily()).code, 'FULL');
});

test('a retry with the same id is applied once, even when the cache is lost or down', () => {
  const s = newServer(), count = () => all(s).length;
  assert.equal(one(s, newFamily(), 'same').id, 1007);
  Object.keys(s.cache).forEach((k) => delete s.cache[k]);
  assert.equal(one(s, newFamily(), 'same').id, 1007);
  s.state.cacheDown = true;
  assert.equal(one(s, newFamily(), 'other').id, 1008);
  assert.equal(one(s, newFamily(), 'other').id, 1008);
  assert.ok(edit(s, 1008, { size: 3 }).ok);
  assert.equal(count(), 8);
});
test('an error after the write still answers "saved"', () => {
  const s = newServer(), flush = s.box.SpreadsheetApp.flush;
  s.box.SpreadsheetApp.flush = () => { s.box.SpreadsheetApp.flush = flush; throw new Error('timeout'); };
  assert.equal(one(s, newFamily(), 'x').id, 1007);
  assert.equal(one(s, newFamily(), 'x').id, 1007);
  assert.equal(all(s).length, 7);
});
test('a save cut off in the middle is finished by the retry, not repeated', () => {
  const cut = (s) => { s.box.finishLog_ = () => { throw new Error('killed'); }; };
  const a = newServer(), finish = a.box.finishLog_;
  cut(a);
  apply(a, newFamily({ notes: 'ملاحظة' }), 'x'); // written, but the log still says "started"
  a.box.finishLog_ = finish;
  assert.equal(one(a, newFamily({ notes: 'ملاحظة' }), 'x').id, 1007);
  assert.equal(all(a).length, 7);
  // Only the last block (notes) reached the sheet, and the answer was unknown.
  const b = newServer(), read = b.box.readRow_, tab = b.book.getSheetByName('إدخال'), rules = { ...tab.rules };
  let reads = 0;
  b.box.readRow_ = (i) => { if (reads++) throw new Error('killed'); return read(i); };
  tab.rules.valid = (r, c) => c !== col('G');
  assert.throws(() => apply(b, newFamily({ notes: 'ملاحظة' }), 'y'), /validation/);
  b.box.readRow_ = read; Object.assign(tab.rules, rules);
  assert.equal(one(b, newFamily({ notes: 'ملاحظة' }), 'y').id, 1007);
  assert.equal(all(b).length, 7);
});
test('if the sheet refuses a write, the row gets its old values back', () => {
  const s = newServer(), rules = s.book.getSheetByName('إدخال').rules, valid = rules.valid;
  rules.valid = (r, c, v) => c !== col('E') && valid(r, c, v);
  assert.deepEqual(changed(s, () => assert.equal(one(s, newFamily({ notes: '1/2', services: services(1) })).code, 'ERROR')), []);
  rules.valid = (r, c, v) => c !== col('F') && valid(r, c, v);
  assert.deepEqual(changed(s, () => assert.equal(edit(s, 1003, { date: '2026-01-01', notes: 'x', guide: 'x' }).code, 'ERROR')), []);
  const log = s.book.getSheetByName('_app_log').cells;
  assert.equal(log[1][5], 'لم يتم');
});
test('the log can grow past the size of a new tab', () => {
  const s = newServer(), log = s.book.getSheetByName('_app_log');
  for (let i = 1; i < 1000; i++) log.cells[i] = ['x'];
  assert.ok(edit(s, 1001, { size: 5 }).ok);
  assert.equal(log.cells.length, 1001);
});
test('without a log nothing is written, because a retry could not be recognised', () => {
  const s = newServer();
  s.book.getSheetByName('_app_log').rules = { open: false, readable: () => true };
  assert.deepEqual(changed(s, () => assert.equal(one(s, newFamily()).code, 'ERROR')), []);
});
test('a page that opens reads the sheet itself, not the memory', () => {
  const s = newServer();
  edit(s, 1001, { size: 7 });
  sheet(s)[3][14] = 9; // changed without any onEdit, like deleting a row
  assert.equal(get(s, 1001).size, 9);
});
test('a file that cannot be opened gives a clear page', () => {
  const s = newServer();
  s.state.noSheet = true;
  assert.match(s.box.doGet({}).html, /لا يستطيع فتح الشيت/);
});
test('link keys are stored as plain hex', () => {
  const s = newServer();
  s.box.addUser_('شخص 1');
  assert.match(s.book.getSheetByName('_app_users').cells[1][1], /^[0-9a-f]{64}$/);
});
test('menu: a wrong app link can be corrected', () => {
  const s = newServer(), said = [];
  let typed = 'https://script.google.com/macros/s/abc/exec';
  const ok = {};
  s.box.SpreadsheetApp.getUi = () => ({
    ButtonSet: {}, Button: { OK: ok }, alert: (...a) => said.push(a.join(' ')),
    prompt: () => ({ getResponseText: () => typed, getSelectedButton: () => ok })
  });
  s.box.menuAppUrl(); assert.equal(s.props.appUrl, typed);
  typed = 'https://example.com'; s.box.menuAppUrl(); assert.match(s.props.appUrl, /abc/);
  typed = 'https://script.google.com/macros/s/new/exec'; s.box.menuAppUrl(); assert.equal(s.props.appUrl, typed);
  typed = 'شخص 2'; s.box.menuAddUser(); assert.match(said.pop(), /new\/exec\?k=[0-9a-f]{64}/);
});
test('sync sends only what changed; a direct sheet edit reloads everything', () => {
  const s = newServer(), a = s.call('apiSync', '', '').stamp;
  assert.deepEqual(s.call('apiSync', '', a), { stamp: a });
  edit(s, 1001, { size: 7 });
  const d = s.call('apiSync', '', a);
  assert.deepEqual([d.full, d.families.map((f) => f.id)], [undefined, [1001]]);
  const typeIn = (name) => s.box.onEdit({ range: { getSheet: () => ({ getName: () => name }) } });
  typeIn('تعبئة');
  assert.deepEqual(s.call('apiSync', '', d.stamp), { stamp: d.stamp });
  sheet(s)[3][14] = 9;
  typeIn('إدخال');
  const e = s.call('apiSync', '', d.stamp);
  assert.ok(e.full && e.families.find((f) => f.id === 1001).size === 9);
});
test('what is remembered after a save equals what is in the sheet', () => {
  const s = newServer();
  one(s, newFamily({ phone: '01000000000', income: 500, notes: '1/2', engagement: '2026-01-01', wedding: '2027', services: services(3) }));
  edit(s, 1004, { date: '2026-01-02', cls: '', services: services(1) });
  const kept = all(s);
  Object.keys(s.cache).filter((k) => k.startsWith('data:')).forEach((k) => delete s.cache[k]);
  assert.deepEqual(kept, all(s));
});
test('busy lock asks the page to retry', () => {
  const s = newServer();
  s.state.lockFree = false;
  assert.deepEqual(apply(s, newFamily()), { busy: true });
});

test('the first visit prepares the copy, only for the owner and never the original', () => {
  const tabs = (s) => s.book.list.map((t) => t.name).filter((n) => n.startsWith('_app'));
  const copy = raw('تجربة'), original = raw('المعادي 2027'), stranger = raw('تجربة');
  copy.box.doGet({ parameter: {} });
  assert.deepEqual(tabs(copy), ['_app_users', '_app_log']);
  assert.equal(one(copy, newFamily()).ok, true);
  original.box.doGet({ parameter: {} });
  stranger.state.email = '';
  stranger.box.doGet({ parameter: {} });
  assert.deepEqual([...tabs(original), ...tabs(stranger)], []);
});

const backups = (s) => s.book.list.map((t) => t.name).filter((n) => n.startsWith('_app_backup_'));
test('backup: one a day, before the first save, equal to the sheet, and old ones go', () => {
  const s = newServer(), before = sheet(s).map((r) => [...r]);
  s.book.list.push(...Array.from({ length: 14 }, (_, i) => Object.assign(Object.create(s.book.list[0]), { name: `_app_backup_2020-01-${10 + i}` })));
  edit(s, 1001, { size: 7 }); edit(s, 1001, { size: 8 });
  const mine = backups(s).filter((n) => !n.includes('2020')), tab = s.book.getSheetByName(mine[0]);
  assert.equal(mine.length, 1);
  assert.deepEqual([backups(s).length, backups(s).includes('_app_backup_2020-01-10')], [14, false]);
  const last = 9; // the last row in use: a lone visit type does not count
  assert.deepEqual(tab.cells.slice(0, last), before.slice(0, last));
  assert.ok(s.book.getSheetByName('_app_users') && s.book.getSheetByName('_app_log'));
});
test('backup: a failure never stops a save, and one cut off in the middle is made again', () => {
  const s = newServer(), insert = s.book.insertSheet;
  s.book.insertSheet = () => { throw new Error('no room'); };
  assert.ok(one(s, newFamily()).ok);
  s.book.insertSheet = insert;
  s.book.insertSheet('_app_backup_unfinished'); // cut off
  edit(s, 1001, { size: 7 });
  assert.equal(backups(s).length, 1); assert.equal(s.book.getSheetByName(backups(s)[0]).cells[3][14], 6);
});
test('restore: one family goes back, nothing else changes, and it is logged', () => {
  const s = newServer(), row = [...sheet(s)[7]], first = one(s, newFamily()).id;
  edit(s, 1005, { listName: 'خطأ', size: 3, notes: '', wedding: 'x' });
  edit(s, 1001, { size: 9 });
  const other = JSON.stringify(sheet(s)[3]);
  const seen = s.box.planRestore_(s.box.readBook_(), 1005, backups(s)[0]).warnings; assert.equal(seen.length, 1); // its only name changed
  assert.equal(s.box.restoreFamily_('المالك', 1005, backups(s)[0], seen), true);
  assert.deepEqual([sheet(s)[7], JSON.stringify(sheet(s)[3])], [row, other]);
  assert.equal(s.box.restoreFamily_('المالك', 1005, backups(s)[0]), false);
  assert.throws(() => s.box.restoreFamily_('المالك', first, backups(s)[0]), /غير موجودة/);
  assert.equal(s.book.getSheetByName('_app_log').cells.at(-1)[2], 'استرجاع أسرة');
  edit(s, 1005, { phone: '01000000000', notes: 'جديد' }); // the old phone was a word, which the sheet refuses today
  assert.deepEqual(changed(s, () => assert.throws(() => s.box.restoreFamily_('المالك', 1005, backups(s)[0], seen), /انسخها بيدك/)), []);
});
test('the log keeps old and new values, but never a national ID', () => {
  const s = newServer();
  edit(s, 1001, { size: 7, phone: '01000000000', fatherId: '29001010000001', items: items({ 0: 3, 1: 2 }) });
  const text = s.book.getSheetByName('_app_log').cells.at(-1)[4];
  assert.match(text, /عدد الأفراد: 6 ← 7/); assert.match(text, /التليفون: فارغ ← 01000000000/);
  assert.match(text, /سرير 120: 2 ← 3/); assert.match(text, /الرقم القومي للأب: تغيّر/);
  assert.ok(!text.includes('29001010000001') && !text.includes('مرتبة 120') && !/id-/.test(text));
});
test('stopping a link works at once', () => {
  const s = newServer(), key = s.box.addUser_('شخص 1'), other = s.box.addUser_('شخص 2');
  s.state.email = '';
  s.call('apiSync', key, ''); s.call('apiSync', other, '');
  assert.equal(s.box.stopUser_('شخص 1'), 1);
  assert.throws(() => s.call('apiSync', key, ''), /DENIED/);
  assert.ok(s.call('apiSync', other, '').families.length);
  assert.deepEqual([...s.box.activeUsers_()], ['شخص 2']);
});
test('a big list is remembered in parts, so polls do not read the sheet again', () => {
  const s = newServer(), random = () => require('crypto').randomBytes(60).toString('hex');
  for (let i = 10; i < 1000; i++) Object.assign(sheet(s)[i], { 3: 'قرية', 4: AREA_NAMES[0], 6: random(), 51: random(), 14: 4 });
  const from = s.call('apiSync', '', '').stamp, stamp = apply(s, newFamily2(s)).sync.stamp;
  assert.ok(Number(s.cache['data:' + stamp]) > 1);
  s.box.readBook_ = () => { throw new Error('read the sheet'); };
  assert.deepEqual(s.call('apiSync', '', from).families.map((f) => f.id), [1001]);
  delete s.cache[`data:${stamp}:1`];
  assert.throws(() => s.call('apiSync', '', from), /read the sheet/);
});
test('restore: an emptied row comes back; another family in its place needs a clear yes', () => {
  const s = newServer(), rows = sheet(s), first = [...rows[3]], second = [...rows[4]];
  edit(s, 1006, { size: 7 });
  const day = backups(s)[0], wipe = (r) => first.forEach((_, i) => { if (![0, 1, 50, 52].includes(i)) r[i] = typeof first[i] === 'boolean' ? false : ''; });
  wipe(rows[3]); assert.equal(s.box.restoreFamily_('x', 1001, day), true); assert.deepEqual(rows[3], first);
  second.forEach((v, i) => { if (i > 1) rows[3][i] = v; });
  assert.throws(() => s.box.restoreFamily_('x', 1001, day), /أسرة أخرى/); assert.equal(rows[3][6], second[6]);
  assert.equal(s.box.restoreFamily_('x', 1001, day, s.box.planRestore_(s.box.readBook_(), 1001, day).warnings), true);
  assert.deepEqual(rows[3], first);
});
test('restore: from the oldest copy, and into a row that was only partly emptied', () => {
  const s = newServer(), row = sheet(s)[3], first = [...row];
  edit(s, 1006, { size: 7 }); s.book.getSheetByName(backups(s)[0]).name = '_app_backup_2020-01-01';
  for (let i = 2; i <= 13; i++) s.book.list.push(Object.assign(Object.create(s.book.list[0]), { name: `_app_backup_2021-01-${i + 10}` }));
  s.book.list.push(Object.assign(Object.create(s.book.list[0]), { name: '_app_backup_2021-02-01' }));
  row.fill('', 2, 15);
  assert.throws(() => s.box.restoreFamily_('x', 1001, '_app_backup_2020-01-01'), /أسرة أخرى/);
  const seen = s.box.planRestore_(s.box.readBook_(), 1001, '_app_backup_2020-01-01').warnings;
  assert.equal(s.box.restoreFamily_('x', 1001, '_app_backup_2020-01-01', seen), true); assert.deepEqual(row, first);
});
test('a stranger or a signed-out owner: only a stopped link clears the phone', () => {
  const s = newServer(); s.state.email = '';
  assert.match(s.box.doGet({ parameter: {} }).html, /forget = "";/); assert.match(s.box.doGet({ parameter: { k: 'old' } }).html, /forget = "maadi-unsent-/);
});
test('restore: a national ID that another family now has is pointed out', () => {
  const s = newServer(); sheet(s)[3][10] = 29001010000001; edit(s, 1006, { size: 7 });
  sheet(s)[3][10] = ''; sheet(s)[4][10] = 29001010000001;
  assert.throws(() => s.box.restoreFamily_('x', 1001, backups(s)[0]), /مسجل من قبل: MA1002/);
});
test('someone types in the sheet while the daily copy is made: nothing of theirs is overwritten', () => {
  const s = newServer(), insert = s.book.insertSheet;
  s.book.insertSheet = function (n) { if (n.includes('backup')) { sheet(s)[3][14] = 11; sheet(s)[9][6] = 'أسرة بخط اليد'; } return insert.call(this, n); };
  assert.equal(edit(s, 1001, { size: 9 }).code, 'CONFLICT'); assert.equal(sheet(s)[3][14], 11);
  assert.equal(one(s, newFamily()).id, 1008);
});
test('a national ID typed in a note, a name or an income is hidden in the log', () => {
  const s = newServer();
  edit(s, 1001, { notes: 'رقم الأم 29001010000001', father: '٢٩٠٠١٠١٠٠٠٠٠٠١', income: 29001010000001, village: '290 0101-0000001' });
  ['2900101/0000001', '290_0101_0000001', '(290)01010000001', '290,0101,0000001', '290\u200f01010000001'].forEach((t) => assert.equal(s.box.hideIds_(t).replace(/^\(/, ''), t[0] === '(' ? '(رقم مخفي)' : 'رقم مخفي)'));
  edit(s, 1001, { notes: 'تليفون 01000000000' });
  const text = JSON.stringify(s.book.getSheetByName('_app_log').cells);
  assert.ok(!/29001010000001|٢٩٠٠|290 0101/.test(text)); assert.match(text, /01000000000/); assert.equal(text.match(/رقم مخفي/g).length, 5);
});
const newFamily2 = (s) => { const f = get(s, 1001); return { type: 'editFamily', id: 1001, who: f.who, set: { size: 7 }, was: { size: f.size } }; };
test('menu: stop a link and restore a family, step by step', () => {
  const s = newServer(), said = [], ok = {}, yes = {};
  s.box.addUser_('شخص 1'); edit(s, 1001, { size: 9 });
  let answers = [];
  s.box.SpreadsheetApp.getUi = () => ({
    ButtonSet: {}, Button: { OK: ok, YES: yes }, alert: (...a) => { said.push(a.join(' ')); return yes; },
    prompt: () => ({ getResponseText: () => answers.shift(), getSelectedButton: () => ok })
  });
  answers = ['شخص 1']; s.box.menuStopUser(); assert.match(said.pop(), /توقف/);
  answers = ['MA1001', backups(s)[0].slice(-10)]; s.box.menuRestore();
  assert.match(said.pop(), /تم استرجاع/); assert.match(said.pop(), /9 ← 6/);
  assert.equal(cell(s, 1001, 'O'), 6);
});
