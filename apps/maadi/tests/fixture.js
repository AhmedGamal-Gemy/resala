/** Made-up families in the same layout as the sheet, with the sheet's own rules. No real data here. */
const createServer = require('./fake-google'), { parseDay } = require('./fake-values');
const { Sheet } = createServer;

const AREA_NAMES = ['المنطقة الشرقية', 'منطقة المسجد ', 'منطقة المدرسة']; // the space at the end is real life
const grid = (rows, cols) => Array.from({ length: rows }, () => Array(cols).fill(''));
const col = (letters) => [...letters].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0);

/** Code, class count and تعبئة, plus the three header rows. */
const isFormula = (r, c) => r < 4 || ['A', 'B', 'AY', 'BA'].map(col).includes(c);

/** The strict validations of the real tab (docs/maadi/reference/intake.md). */
function familyRules(areas) {
  const between = (a, b) => (v) => typeof v === 'number' && v >= a && v <= b;
  const oneOf = (...list) => (v) => list.includes(v);
  const checks = {
    C: () => false, // the old dropdown: none of its dates are useful this season
    E: (v) => areas().includes(v), I: oneOf('متزوج', 'آعزب', 'أرملة', 'مطلقة'), K: between(2e13, 3.2e13), M: between(2e13, 3.2e13), N: between(1e9, 1.599999999e9),
    S: oneOf('مخطوبة', 'مكتوب كتابها'), AS: oneOf('عام', 'موسمي'), BK: oneOf('A', 'B')
  };
  const byCol = Object.fromEntries(Object.entries(checks).map(([k, f]) => [col(k), f]));
  const box = (c) => (c >= col('AT') && c <= col('AX')) || (c >= col('BB') && c <= col('BI'));
  return {
    open: true, locked: isFormula,
    valid: (r, c, v) => (box(c) ? typeof v === 'boolean' : !byCol[c] || byCol[c](v)),
    clearValidations(range) {
      if (range.c !== 3 || range.w !== 1) throw new Error('only the date column may be loosened');
      delete byCol[3];
    }
  };
}

function families(zone) {
  const rows = grid(1003, 63);
  for (let i = 0; i < 1000; i++) {
    Object.assign(rows[3 + i], { 0: i + 1, 1: 'MA' + (1001 + i), 50: 0, 52: false });
    for (const c of [46, 47, 48, 49, 50, 54, 55, 56, 57, 58, 59, 60, 61]) rows[3 + i][c - 1] = false;
  }
  const add = (serial, cells) => Object.entries(cells).forEach(([k, v]) => { rows[2 + serial][col(k) - 1] = v; });
  add(1, { D: 'قرية تجريبية', E: AREA_NAMES[0], G: 'أسرة أم كريم', J: 'رب المنزل', L: 'ربة المنزل', O: 6, AS: 'عام', AT: true, V: 2, W: 2 });
  add(2, { D: 'قرية تجريبية', E: AREA_NAMES[0], G: 'أسرة أم سلمى', O: 4, AS: 'عام', AT: true, AA: 1 });
  add(3, { D: 'قرية تجريبية', E: AREA_NAMES[1], G: 'أسرة عم حسن', O: 7, AS: 'عام', AU: true, C: parseDay('2025-11-07', zone) });
  add(4, { D: 'قرية تجريبية', E: AREA_NAMES[1], G: 'أسرة أم ياسين', O: 3, AS: 'موسمي', AW: true, C: 'العينة العشوائية' });
  // Odd values that really occur: an area no longer listed, words in number cells, a bare year, a date where text is expected.
  add(5, { D: 'قرية تجريبية', E: 'منطقة قديمة', G: ' أسرة أم نور ', H: 'لا يعرف', I: 'منفصلة', N: 'بدون', O: '5 أو 6', AS: 'عام', AV: true, X: 'واحدة',
    P: 'عروسة', Q: 123, S: 'أخرى', T: 2026, U: parseDay('2026-03-20', zone), AZ: 'ملاحظة ', BJ: 'ماكينة', BK: 'ج' });
  add(6, { D: 'قرية تجريبية', E: AREA_NAMES[2], G: 'أسرة أم آدم', O: 8 });
  add(7, { AS: 'عام' }); // a leftover visit type, as in the real file
  return rows;
}

function sheets(zone) {
  const report = grid(22, 12);
  AREA_NAMES.forEach((a, i) => { report[2 + i][5] = a; });
  const areas = () => report.slice(2, 22).map((r) => r[5]).filter(Boolean);
  const closed = { open: false };
  return [new Sheet('إدخال', families(zone), familyRules(areas)),
    new Sheet('تقرير', report, { open: false, readable: (r, c) => c === 6 && r >= 3 && r <= 22 }),
    ...['عيني', 'الإعادة', 'طلبية', 'تعبئة'].map((n) => new Sheet(n, grid(10, 5), closed))];
}

/** A file before setup. options: zone, root, rows (a sheet where someone deleted the rows after this one). */
const raw = (name, options = {}) => {
  const s = createServer({ name, sheets: sheets(options.zone || 'Africa/Cairo'), ...options });
  const tab = s.book.getSheetByName('إدخال');
  if (options.rows) { tab.cells.length = options.rows; tab.maxRows = options.rows; }
  return s;
};
module.exports = {
  raw, col, familyRules, AREA_NAMES,
  newServer(options) {
    const s = raw('شيت - تجربة', options);
    s.box.setupSheet_();
    return s;
  }
};
