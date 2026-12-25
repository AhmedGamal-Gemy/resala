/** Makes dist/: the whole app in four files, for pasting by hand into the Apps Script editor. npm run bundle */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), dist = path.join(root, 'dist');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

module.exports = function bundle() {
  const code = fs.readdirSync(path.join(root, 'server')).sort()
    .map((f) => `// ===== ${f} =====\n\n${read(`server/${f}`)}`).join('\n')
    .replaceAll("'client/", "'"); // pasted files have no folders
  const page = read('client/index.html').replace(/<\?!= include_\('(.+?)'\) \?>/g, (_, name) => read(`client/${name}.html`).trim());
  const files = { 'Code.gs': code, 'index.html': page, 'notice.html': read('client/notice.html'), 'appsscript.json': read('appsscript.json') };
  fs.rmSync(dist, { recursive: true, force: true });
  fs.mkdirSync(dist);
  Object.entries(files).forEach(([name, text]) => fs.writeFileSync(path.join(dist, name), text));
  return dist;
};
if (require.main === module) console.log('Written to ' + module.exports());
