/**
 * A tiny stand-in for Google's services, so the real server files run on this computer.
 * It stores values only. The one formula it understands is the bag formula written by Setup.gs.
 */
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib'), crypto = require('crypto');
const root = path.join(__dirname, '..');

class Sheet {
  constructor(book, name, cells = [], locked = []) { Object.assign(this, { book, name, cells, locked, writes: 0 }); }
  getName() { return this.name; }
  get(r, c) {
    const v = this.spill && r >= 5 && r <= 1004 && c >= 16 && c <= 27 ? this.spill(r, c) : (this.cells[r - 1] || [])[c - 1];
    return v === undefined || v === null ? '' : v;
  }
  set(r, c, v) {
    if (this.locked.some((l) => c >= l[0] && c <= l[1] && r >= l[2] && r <= l[3])) throw new Error(`write into formula cell ${this.name} r${r} c${c}`);
    if (this.spill && c >= 16 && c <= 27 && r >= 5) throw new Error('write over the bag formula');
    (this.cells[r - 1] = this.cells[r - 1] || [])[c - 1] = typeof v === 'string' && v[0] === "'" ? v.slice(1) : v;
  }
  getLastRow() { let n = this.cells.length; while (n && !(this.cells[n - 1] || []).some((v) => v !== '' && v != null)) n--; return n; }
  getDataRange() { return new Range(this, 1, 1, Math.max(1, this.getLastRow()), Math.max(1, ...this.cells.map((r) => (r || []).length))); }
  getRange(r, c, h = 1, w = 1) { return typeof r === 'string' ? new Range(this, 1, 1, 0, 0) : new Range(this, r, c, h, w); }
  appendRow(row) { this.getRange(this.getLastRow() + 1, 1, 1, row.length).setValues([row]); }
  setFrozenRows() {} setRightToLeft() {} hideSheet() {}
}
class Range {
  constructor(s, r, c, h, w) { Object.assign(this, { s, r, c, h, w }); }
  getValues() { return Array.from({ length: this.h }, (_, i) => Array.from({ length: this.w }, (_, k) => this.s.get(this.r + i, this.c + k))); }
  setValues(v) {
    if (v.length !== this.h || v.some((r) => r.length !== this.w)) throw new Error(`size mismatch in ${this.s.name}`);
    this.s.writes++;
    v.forEach((row, i) => row.forEach((x, k) => this.s.set(this.r + i, this.c + k, x)));
    return this;
  }
  setValue(v) { return this.setValues([[v]]); }
  setFormula(f) {
    if (!f.includes('_app_bags')) return this;
    this.s.spill = this.s.book.breakBags ? () => '#REF!' : (r, c) => {
      const code = (this.s.cells[r - 1] || [])[0], hit = this.s.book.getSheetByName('_app_bags').cells.find((x) => x && x[0] === code);
      return !!code && !!hit && hit[c - 15] === true;
    };
    return this;
  }
  clearContent() { this.s.spill = null; for (let i = 0; i < this.h; i++) for (let k = 0; k < this.w; k++) this.s.set(this.r + i, this.c + k, ''); return this; }
  protect() { const p = { setDescription: () => p, setWarningOnly: () => p }; return p; }
  copyTo() {} getDataValidations() { return []; }
  setDataValidations() { return this; } clearDataValidations() { return this; } setNumberFormat() { return this; } setFontWeight() { return this; }
}

/** book = {name, tabs: {tabName: rows}, locked: {tabName: [[firstCol, lastCol, firstRow, lastRow]]}} */
module.exports = function createServer({ name, tabs, locked = {} }) {
  const cache = {}, props = {};
  const book = {
    list: [], getName: () => name, getSheets() { return this.list; },
    getSheetByName(n) { return this.list.find((s) => s.name === n) || null; },
    insertSheet(n) { const s = new Sheet(this, n); this.list.push(s); return s; },
    deleteSheet(s) { this.list = this.list.filter((x) => x !== s); }
  };
  Object.entries(tabs).forEach(([n, rows]) => book.list.push(new Sheet(book, n, rows, locked[n])));
  const store = (o) => ({ get: (k) => (k in o ? o[k] : null), put: (k, v) => { o[k] = String(v); }, getProperty: (k) => (k in o ? o[k] : null), setProperty: (k, v) => { o[k] = String(v); } });
  const state = { email: 'owner@example.com', lockFree: true };
  const blob = (b) => ({ getBytes: () => b, getDataAsString: () => b.toString('utf8') });
  const page = (html) => ({ html, setTitle() { return this; }, addMetaTag() { return this; }, getContent: () => html });
  const read = (f) => fs.readFileSync(path.join(root, f + '.html'), 'utf8');
  const box = {
    console: { error: (e) => { state.lastError = e; } },
    SpreadsheetApp: { getActive: () => book, flush() {}, CopyPasteType: {} },
    CacheService: { getScriptCache: () => store(cache) },
    PropertiesService: { getScriptProperties: () => store(props) },
    LockService: { getScriptLock: () => ({ tryLock: () => state.lockFree, waitLock() {}, releaseLock() {} }) },
    Session: { getActiveUser: () => ({ getEmail: () => state.email }), getEffectiveUser: () => ({ getEmail: () => 'owner@example.com' }) },
    Utilities: {
      DigestAlgorithm: {}, getUuid: () => crypto.randomUUID(), base64Encode: (b) => Buffer.from(b).toString('base64'), base64Decode: (s) => Buffer.from(s, 'base64'),
      computeDigest: (_, t) => crypto.createHash('sha256').update(t).digest(), newBlob: (d) => blob(Buffer.from(d)),
      gzip: (b) => blob(zlib.gzipSync(b.getBytes())), ungzip: (b) => blob(zlib.gunzipSync(b.getBytes()))
    },
    HtmlService: {
      createHtmlOutputFromFile: (f) => page(read(f)),
      createTemplateFromFile: (f) => ({ evaluate() { const t = this; return page(read(f).replace(/<\?!= (.+?) \?>/g, (_, x) => (x === 'boot' ? t.boot : vm.runInContext(x, box)))); } })
    }
  };
  vm.createContext(box);
  fs.readdirSync(path.join(root, 'server')).sort().forEach((f) => vm.runInContext(fs.readFileSync(path.join(root, 'server', f), 'utf8'), box, { filename: f }));
  // Google sends everything as JSON between page and server.
  const wire = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
  return { box, book, cache, props, state, call: (fn, ...a) => wire(box[fn](...wire(a))) };
};
