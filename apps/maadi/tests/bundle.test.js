const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { newServer, AREA_NAMES } = require('./fixture');
const root = require('../tools/bundle')();

test('dist/ holds four files that need nothing else', () => {
  assert.deepEqual(fs.readdirSync(root).sort(), ['Code.gs', 'appsscript.json', 'index.html', 'notice.html']);
  const page = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.deepEqual(page.match(/<\?.*?\?>/g), ['<?!= boot ?>']);
  assert.ok(!fs.readFileSync(path.join(root, 'Code.gs'), 'utf8').includes('client/'));
  assert.equal(JSON.parse(fs.readFileSync(path.join(root, 'appsscript.json'))).webapp.access, 'MYSELF');
});
test('the pasted version runs: same page, same saving', () => {
  const s = newServer({ root });
  assert.equal(s.box.doGet({}).html.replace(/\s+/g, ''), newServer().box.doGet({}).html.replace(/\s+/g, ''));
  const family = { listName: 'أسرة', area: AREA_NAMES[0], size: 3, type: 'عام' };
  assert.equal(s.call('apiApply', '', 'x', { type: 'addFamily', family }, '').result.id, 1007);
  s.state.email = '';
  assert.match(s.box.doGet({}).html, /لا يعمل/);
});
