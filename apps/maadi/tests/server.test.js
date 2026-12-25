const test = require('node:test'), assert = require('node:assert');
const { newServer, raw } = require('./fixture');
const zeros = (n) => Array(n).fill(0);
let n = 0;
const apply = (s, ...ops) => s.call('apiApply', '', 'op' + ++n, ops, '');
const one = (s, op) => apply(s, op).results[0];
const get = (s, id) => s.call('apiSync', '', '').families.find((f) => f.id === id);
const visit = (s, id, items, result = 'نعم') => one(s, { type: 'saveVisit', id, result, items, damaged: zeros(6), was: get(s, id).visit });
const items = (o) => zeros(17).map((_, i) => o[i] || 0);
const newFamily = (o) => ({ type: 'addFamily', family: { listName: 'أسرة جديدة', area: 'منطقة المسجد', size: 6, type: 'عام', cls: 'A', items: items({ 0: 1 }), damaged: zeros(6), ...o } });

test('setup refuses the original sheet and is safe to run twice', () => {
  assert.throws(() => raw('المعادي 2027').box.setupSheet_(), /تجربة/);
  const s = newServer();
  s.box.setupSheet_();
  assert.equal(get(s, 1002).months[0], true);
  assert.equal(s.book.getSheetByName('تعبئة').get(6, 16), true);
});
test('setup puts bag ticks back if the formula does not work', () => {
  const s = raw('تجربة');
  s.book.breakBags = true;
  assert.throws(() => s.box.setupSheet_(), /كما كان/);
  assert.equal(s.book.getSheetByName('تعبئة').get(6, 16), true);
  assert.equal(s.book.getSheetByName('_app_bags'), null);
});
test('states and bags follow the sheet rules', () => {
  const s = newServer();
  assert.deepEqual([1001, 1002, 1003, 1004, 1005, 1006].map((i) => [get(s, i).state, get(s, i).bags]),
    [['visit', 2], ['visit', 1], ['none', 2], ['seasonal', 1].map((x, i) => (i ? x : 'none')), ['notEligible', 0], ['unrated', 0]]);
});
test('strangers and disabled links are refused', () => {
  const s = newServer(), key = s.box.addUser_('منى');
  s.state.email = '';
  assert.throws(() => s.call('apiSync', '', ''), /DENIED/);
  assert.throws(() => s.call('apiApply', 'wrong', 'x', [{}], ''), /DENIED/);
  assert.ok(s.call('apiSync', key, '').families.length);
  assert.ok(!JSON.stringify(s.book.getSheetByName('_app_users').cells).includes(key));
  assert.match(s.box.doGet({ parameter: {} }).html, /لا يعمل/);
  s.book.getSheetByName('_app_users').cells[1][2] = false;
  Object.keys(s.cache).filter((k) => k.startsWith('user:')).forEach((k) => delete s.cache[k]);
  assert.throws(() => s.call('apiSync', key, ''), /DENIED/);
});
test('add: next code, no formula injection, full IDs never sent back', () => {
  const s = newServer(), r = one(s, newFamily({ listName: '=HYPERLINK("x")', fatherId: '29001010000001', phone: '01000000000' }));
  assert.equal(r.id, 1007);
  const f = get(s, 1007);
  assert.equal(f.listName, '=HYPERLINK("x")');
  assert.equal(f.phone, '01000000000');
  assert.ok(f.hasFatherId && !JSON.stringify(f).includes('29001010000001'));
  assert.equal(f.state, 'visit');
});
test('add: duplicate ID is caught across father and mother, and can be forced', () => {
  const s = newServer(), id = '29001010000001';
  one(s, newFamily({ fatherId: id }));
  const again = one(s, newFamily({ motherId: id }));
  assert.deepEqual([again.code, again.more.ids], ['DUPLICATE', [1007]]);
  assert.equal(one(s, { ...newFamily({ motherId: id }), force: true }).id, 1008);
});
test('add: bad values are refused', () => {
  const s = newServer();
  [{ phone: '123' }, { fatherId: '12' }, { area: 'غير موجودة' }, { size: 0 }, { cls: 'seasonYes' }, { items: [1] }, { items: items({ 0: -1 }) }, { listName: ' ' }]
    .forEach((bad) => assert.equal(one(s, newFamily(bad)).code, 'INVALID', JSON.stringify(bad)));
  assert.equal(s.call('apiSync', '', '').families.length, 6);
});
test('edits: different fields both survive, same field is not overwritten', () => {
  const s = newServer(), old = get(s, 1001);
  assert.ok(one(s, { type: 'editFamily', id: 1001, set: { size: 7 }, was: { size: old.size } }).ok);
  assert.ok(one(s, { type: 'editFamily', id: 1001, set: { guide: 'دليل' }, was: { guide: old.guide } }).ok);
  const clash = one(s, { type: 'editFamily', id: 1001, set: { size: 9 }, was: { size: old.size } });
  assert.deepEqual([clash.code, clash.more.now], ['CONFLICT', { size: 7 }]);
  assert.deepEqual([get(s, 1001).size, get(s, 1001).guide], [7, 'دليل']);
});
test('a retry with the same id is applied once', () => {
  const s = newServer();
  s.call('apiApply', '', 'same', [newFamily()], '');
  const r = s.call('apiApply', '', 'same', [newFamily()], '');
  assert.equal(r.results[0].id, 1007);
  assert.equal(s.call('apiSync', '', '').families.length, 7);
});
test('sync sends only what changed; a direct sheet edit reloads everything', () => {
  const s = newServer(), a = s.call('apiSync', '', '').stamp;
  assert.deepEqual(s.call('apiSync', '', a), { stamp: a });
  one(s, { type: 'setBag', id: 1001, month: 3, on: true });
  const d = s.call('apiSync', '', a);
  assert.deepEqual([d.full, d.families.map((f) => f.id)], [undefined, [1001]]);
  s.book.getSheetByName('إدخال').cells[3][14] = 9;
  s.box.onEdit();
  const e = s.call('apiSync', '', d.stamp);
  assert.ok(e.full && e.families.find((f) => f.id === 1001).size === 9);
});
test('what is remembered after a save equals what is in the sheet', () => {
  const s = newServer();
  one(s, newFamily({ phone: '01000000000', income: 500 }));
  visit(s, 1001, items({ 0: 1 }));
  one(s, { type: 'setOrder', id: 1001, on: true });
  one(s, { type: 'setBag', id: 1003, month: 2, on: true });
  const kept = s.call('apiSync', '', '').families;
  Object.keys(s.cache).filter((k) => k.startsWith('data:')).forEach((k) => delete s.cache[k]);
  assert.deepEqual(kept, s.call('apiSync', '', '').families);
});
test('busy lock asks the page to retry', () => {
  const s = newServer();
  s.state.lockFree = false;
  assert.deepEqual(apply(s, newFamily()), { busy: true });
});
test('bags follow the family even when the bag list is re-sorted', () => {
  const s = newServer(), tab = s.book.getSheetByName('تعبئة');
  one(s, { type: 'setBag', id: 1001, month: 1, on: true });
  tab.cells[4][0] = 'MA1000'; tab.cells[5][0] = 'MA1001'; tab.cells[6][0] = 'MA1002'; tab.cells[7][0] = 'MA1003';
  assert.deepEqual([5, 6, 7, 8].map((r) => tab.get(r, 16)), [false, true, true, false]);
  assert.equal(one(s, { type: 'setBag', id: 1005, month: 1, on: true }).code, 'INVALID');
});
test('order: only visited families, cancel removes, delivery is archived with prices', () => {
  const s = newServer();
  assert.equal(one(s, { type: 'setOrder', id: 1001, on: true }).code, 'INVALID');
  visit(s, 1001, items({ 0: 2 })); visit(s, 1002, items({ 5: 1 }));
  assert.ok(apply(s, { type: 'setOrder', id: 1001, on: true }, { type: 'setOrder', id: 1002, on: true }).results.every((r) => r.ok));
  assert.ok(visit(s, 1002, items({}), 'ملغي').ok);
  assert.deepEqual([get(s, 1001).state, get(s, 1002).state], ['ordered', 'cancelled']);
  assert.equal(one(s, { type: 'deliverOrder', date: '2027-02-05', ids: [1001, 1002] }).code, 'CONFLICT');
  assert.ok(one(s, { type: 'deliverOrder', date: '2027-02-05', ids: [1001] }).ok);
  assert.deepEqual([get(s, 1001).state, get(s, 1001).visit.convoy, get(s, 1001).inOrder], ['done', '5/فبراير/2027', false]);
  const saved = s.book.getSheetByName('_app_orders').cells[1];
  assert.deepEqual([saved[3], saved[5]], ['MA1001', 2002]);
  assert.deepEqual(s.book.getSheetByName('طلبية').cells[2].slice(0, 3), [5, 'فبراير', 2027]);
});
test('order: no delivery while a price is missing', () => {
  const s = newServer();
  visit(s, 1001, items({ 0: 2 }));
  one(s, { type: 'setOrder', id: 1001, on: true });
  s.book.getSheetByName('الإعادة').cells[304][31] = '#REF!';
  assert.equal(one(s, { type: 'deliverOrder', date: '2027-02-05', ids: [1001] }).code, 'NO_PRICES');
  assert.equal(get(s, 1001).state, 'ordered');
});
test('two people saving the same visit: the second is told', () => {
  const s = newServer();
  visit(s, 1001, items({ 0: 2 }));
  assert.equal(one(s, { type: 'saveVisit', id: 1001, result: 'ملغي', items: zeros(17), damaged: zeros(6), was: null }).code, 'CONFLICT');
});
