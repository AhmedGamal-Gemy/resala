/** Runs the app on this computer with made-up families: npm start, then open http://localhost:8080 */
const http = require('http');
const { newServer } = require('./fixture');

const bridge = `<script>window.google={script:{history:{push(){},setChangeHandler(){}},run:(function make(ok,no){return new Proxy({},{get:(_,k)=>
k==='withSuccessHandler'?f=>make(f,no):k==='withFailureHandler'?f=>make(ok,f):(...a)=>{fetch('/call',{method:'POST',body:JSON.stringify([k,a])})
.then(r=>r.json()).then(r=>r.error?no(new Error(r.error)):ok(r.value),no)}})})()}}</script>`;

module.exports = function start(port, app = newServer()) {
  return new Promise((done) => {
    const web = http.createServer((q, r) => {
      if (q.url === '/call') {
        let body = '';
        q.on('data', (d) => { body += d; }).on('end', () => {
          const [fn, args] = JSON.parse(body);
          let out;
          try { out = { value: ['apiSync', 'apiApply'].includes(fn) ? app.call(fn, ...args) : null }; } catch (e) { out = { error: e.message }; }
          r.setHeader('content-type', 'application/json');
          r.end(JSON.stringify(out));
        });
        return;
      }
      const url = new URL(q.url, 'http://x');
      r.setHeader('content-type', 'text/html; charset=utf-8');
      r.end(app.box.doGet({ parameter: Object.fromEntries(url.searchParams) }).html.replace('<head>', '<head><meta name="viewport" content="width=device-width,initial-scale=1">' + bridge));
    }).listen(port, '127.0.0.1', () => done({ app, url: `http://localhost:${web.address().port}`, close: () => web.close() }));
  });
};
if (require.main === module) module.exports(Number(process.env.PORT) || 8080).then((s) => console.log(s.url));
