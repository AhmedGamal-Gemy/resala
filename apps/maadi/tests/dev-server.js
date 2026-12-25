/** Runs the app on this computer with made-up families: npm start, then open http://localhost:8080 */
const http = require('http'), fs = require('fs'), path = require('path');
const { newServer } = require('./fixture');

const head = '<head><meta name="viewport" content="width=device-width,initial-scale=1"><script>' +
  fs.readFileSync(path.join(__dirname, 'dev-bridge.js'), 'utf8') + '</script>';

function answer(app, body) {
  const [name, args] = JSON.parse(body);
  try {
    return { value: ['apiSync', 'apiApply'].includes(name) ? app.call(name, ...args) : null };
  } catch (e) { return { error: e.message }; }
}

module.exports = function start(port, app = newServer()) {
  return new Promise((done) => {
    const web = http.createServer((q, r) => {
      if (q.url === '/call') {
        let body = '';
        q.on('data', (d) => { body += d; }).on('end', () => {
          r.setHeader('content-type', 'application/json');
          r.end(JSON.stringify(answer(app, body)));
        });
        return;
      }
      const parameter = Object.fromEntries(new URL(q.url, 'http://x').searchParams);
      r.setHeader('content-type', 'text/html; charset=utf-8');
      r.end(app.box.doGet({ parameter }).html.replace('<head>', () => head));
    }).listen(port, '127.0.0.1', () => done({ app, url: `http://localhost:${web.address().port}`, close: () => web.close() }));
  });
};
if (require.main === module) module.exports(Number(process.env.PORT) || 8080).then((s) => console.log(s.url));
