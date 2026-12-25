/**
 * A small stand-in for Google's services, so the real server files run on this computer.
 * It is strict on purpose: it refuses what the real sheet refuses, and any tab the app has no business with.
 */
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib'), crypto = require('crypto');
const { formatDay, parseDay, typed } = require('./fake-values');

class Sheet {
  /** rules = {open: may the app use this tab, readable(r,c), locked(r,c), valid(r,c,value)} */
  constructor(name, cells = [], rules = { open: true }) { Object.assign(this, { name, cells, rules, maxRows: cells.length || 1000, maxCols: Math.max(26, ...cells.map((r) => r.length)) }); }
  getName() { return this.name; }
  setName(n) { this.name = n; }
  getMaxRows() { return this.maxRows; }
  getMaxColumns() { return this.maxCols; }
  insertColumnsAfter(at, n) { this.maxCols += n; }
  insertRowsAfter(at, n) { this.maxRows += n; }
  get(r, c) {
    const { open, readable } = this.rules;
    if (!open && !(readable && readable(r, c))) throw new Error(`read outside the app's tabs: ${this.name} r${r} c${c}`);
    const v = (this.cells[r - 1] || [])[c - 1];
    return v === undefined || v === null ? '' : v;
  }
  check(r, c, v) {
    const { open, locked, valid } = this.rules;
    if (!open) throw new Error(`write into ${this.name}`);
    if (locked && locked(r, c)) throw new Error(`write into formula cell ${this.name} r${r} c${c}`);
    if (v !== '' && valid && !valid(r, c, v)) throw new Error(`validation refused ${this.name} r${r} c${c}`);
  }
  getLastRow() { let n = this.cells.length; while (n && !(this.cells[n - 1] || []).some((v) => v !== '' && v != null)) n--; return n; }
  getDataRange() { return new Range(this, 1, 1, Math.max(1, this.getLastRow()), Math.max(1, ...this.cells.map((r) => (r || []).length))); }
  getRange(r, c, h = 1, w = 1) {
    if (r < 1 || c < 1 || h < 1 || w < 1 || r + h - 1 > this.maxRows || c + w - 1 > this.maxCols) throw new Error('range outside the sheet: ' + this.name);
    return new Range(this, r, c, h, w);
  }
  appendRow(row) {
    const r = this.getLastRow() + 1;
    this.maxRows = Math.max(this.maxRows, r);
    this.getRange(r, 1, 1, row.length).setValues([row]);
  }
  setFrozenRows() {} setRightToLeft() {} hideSheet() {}
}
class Range {
  constructor(s, r, c, h, w) { Object.assign(this, { s, r, c, h, w }); }
  getValues() { return Array.from({ length: this.h }, (_, i) => Array.from({ length: this.w }, (_, k) => this.s.get(this.r + i, this.c + k))); }
  setValues(rows) {
    if (rows.length !== this.h || rows.some((r) => r.length !== this.w)) throw new Error(`size mismatch in ${this.s.name}`);
    const values = rows.map((row) => row.map(typed));
    values.forEach((row, i) => row.forEach((v, k) => this.s.check(this.r + i, this.c + k, v)));
    values.forEach((row, i) => row.forEach((v, k) => { (this.s.cells[this.r + i - 1] = this.s.cells[this.r + i - 1] || [])[this.c + k - 1] = v; }));
    return this;
  }
  setFontWeight() { return this; }
  clearDataValidations() {
    if (!this.s.rules.clearValidations) throw new Error('validations of ' + this.s.name + ' must stay');
    this.s.rules.clearValidations(this);
    return this;
  }
}

/** sheets = [Sheet]. root = the folder of the app, or its dist/ folder (one Code.gs, pages beside it). */
module.exports = function createServer({ name, sheets, zone = 'Africa/Cairo', root = path.join(__dirname, '..') }) {
  const cache = {}, props = {};
  const book = {
    list: sheets, getName: () => name, getSheets() { return this.list; }, getSpreadsheetTimeZone: () => zone,
    getSheetByName(n) { return this.list.find((s) => s.name === n) || null; },
    insertSheet(n) {
      if (!/^_app_(users|log|backup_unfinished)$/.test(n) || this.getSheetByName(n)) throw new Error('unexpected new tab ' + n);
      const s = new Sheet(n);
      this.list.push(s);
      return s;
    },
    deleteSheet(s) {
      if (!/^_app_backup_/.test(s.name)) throw new Error('deleting ' + s.name);
      this.list = this.list.filter((x) => x !== s);
    }
  };
  const state = { email: 'owner@example.com', lockFree: true, cacheDown: false, noSheet: false };
  const cacheStore = {
    get: (k) => { if (state.cacheDown) throw new Error('cache down'); return k in cache ? cache[k] : null; },
    put: (k, v) => { if (state.cacheDown) throw new Error('cache down'); if (String(v).length > 100000) throw new Error('cache value too big'); cache[k] = String(v); },
    remove: (k) => { delete cache[k]; }
  };
  const propStore = { getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } };
  const signed = (buffer) => Array.from(buffer, (b) => (b > 127 ? b - 256 : b)); // Google returns signed bytes
  const blob = (b) => ({ getBytes: () => b, getDataAsString: () => b.toString('utf8') });
  const page = (html) => ({ html, setTitle() { return this; }, addMetaTag() { return this; }, getContent: () => html });
  const read = (f) => fs.readFileSync(path.join(root, f + '.html'), 'utf8');
  const box = {
    console: { error: (e) => { state.lastError = e; } },
    SpreadsheetApp: { getActive: () => { if (state.noSheet) throw new Error('no permission'); return book; }, flush() {} },
    CacheService: { getScriptCache: () => cacheStore },
    PropertiesService: { getScriptProperties: () => propStore },
    LockService: { getScriptLock: () => ({ tryLock: () => state.lockFree, waitLock() {}, releaseLock() {} }) },
    Session: { getActiveUser: () => ({ getEmail: () => state.email }), getEffectiveUser: () => ({ getEmail: () => 'owner@example.com' }) },
    Utilities: {
      formatDate: formatDay, parseDate: parseDay,
      DigestAlgorithm: {}, getUuid: () => crypto.randomUUID(), base64Encode: (b) => Buffer.from(b).toString('base64'), base64Decode: (s) => Buffer.from(s, 'base64'),
      computeDigest: (_, t) => signed(crypto.createHash('sha256').update(t).digest()),
      computeHmacSha256Signature: (t, key) => signed(crypto.createHmac('sha256', key).update(t).digest()),
      newBlob: (d) => blob(Buffer.from(d)),
      gzip: (b) => blob(zlib.gzipSync(b.getBytes())), ungzip: (b) => blob(zlib.gunzipSync(b.getBytes()))
    },
    HtmlService: {
      createHtmlOutputFromFile: (f) => page(read(f)),
      createTemplateFromFile: (f) => ({ evaluate() { return page(read(f).replace(/<\?!?= (.+?) \?>/g, (_, x) => (x in this ? this[x] : vm.runInContext(x, box)))); } })
    }
  };
  vm.createContext(box);
  const folder = ['server', '.'].map((d) => path.join(root, d)).find((d) => fs.existsSync(d));
  fs.readdirSync(folder).filter((f) => f.endsWith('.gs')).sort().forEach((f) => vm.runInContext(fs.readFileSync(path.join(folder, f), 'utf8'), box, { filename: f }));
  // Google sends everything as JSON between page and server, and refuses dates.
  const wire = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v, function (k, x) {
    if (Object.prototype.toString.call(this[k]) === '[object Date]') throw new Error('a Date crossed to the page: ' + k);
    return x;
  })));
  return { box, book, cache, props, state, call: (fn, ...a) => wire(box[fn](...wire(a))) };
};
module.exports.Sheet = Sheet;
