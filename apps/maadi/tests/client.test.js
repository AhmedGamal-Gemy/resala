/** The page's own checks, without a browser. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const { bad, good } = require('./bad-values'), { newServer, AREA_NAMES } = require('./fixture');

const page = vm.createContext({ document: {}, window: {} });
['core-ui', 'family-fields', 'form-check'].forEach((f) => {
  vm.runInContext(fs.readFileSync(path.join(__dirname, `../client/${f}.html`), 'utf8').replace(/<\/?script>/g, ''), page);
});

test('the page and the server refuse and accept the same values', () => {
  const s = newServer(), family = { listName: 'أسرة', area: AREA_NAMES[0], size: 4, type: 'عام' };
  const send = (key, value, i) => s.call('apiApply', '', `v${key}${i}`, { type: 'addFamily', family: { ...family, [key]: value }, force: true }, '').result;
  bad.forEach(([key, value], i) => {
    assert.ok(page.valueProblem(key, value), `page accepts ${key} ${value}`);
    const r = send(key, value, i);
    assert.deepEqual([r.code, r.more.field], ['INVALID', key], `server accepts ${key} ${value}`);
  });
  good.forEach(([key, value], i) => {
    assert.equal(page.valueProblem(key, value), '', `page refuses ${key} ${value}`);
    assert.ok(send(key, value, 'g' + i).ok, `server refuses ${key} ${value}`);
  });
});
test('phones and IDs are tidied', () => {
  const phones = ['0100 000-0000', '+20 100 000 0000', '0020 1000000000', '+2001000000000', '٠١٠٠٠٠٠٠٠٠٠', '۰۱۰۰۰۰۰۰۰۰۰', '\u202a01000000000\u202c', '1000000000'];
  phones.forEach((p) => assert.equal(page.tidyValue('phone', p), '01000000000', p));
  assert.equal(page.tidyValue('fatherId', '290 0101 ٠٠٠٠٠٠١'), '29001010000001');
  assert.equal(page.tidyValue('phone', 'بدون'), 'بدون');
  assert.equal(page.tidyValue('listName', 'أسرة ٥ - أ'), 'أسرة ٥ - أ');
});
test('names compare the same however they are written', () => {
  assert.equal(page.simple(' أُمّ  سَلمى '), page.simple('ام سلمي'));
});
test('the log and the page call each field the same', () => {
  const fields = newServer().box.FIELDS;
  assert.deepEqual(Object.fromEntries(Object.entries(fields).map(([k, f]) => [k, f.label]).sort()), Object.fromEntries(Object.entries(page.FIELD_NAMES).sort()));
});
