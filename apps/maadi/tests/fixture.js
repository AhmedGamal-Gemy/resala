/** Made-up families in the same layout as the sheet. No real data here. */
const createServer = require('./fake-google');

const grid = (rows, cols) => Array.from({ length: rows }, () => Array(cols).fill(''));

function tabs() {
  const fam = grid(1003, 63), rev = grid(306, 59), ord = grid(308, 35), bags = grid(1004, 28), report = grid(22, 8);
  for (let i = 0; i < 1000; i++) { fam[3 + i][0] = i + 1; for (let c = 46; c <= 50; c++) fam[3 + i][c - 1] = false; }
  const add = (serial, name, area, size, type, cls, items = {}) => {
    const r = fam[2 + serial];
    Object.assign(r, { 3: 'قرية تجريبية', 4: area, 6: name, 14: size, 44: type });
    if (cls) r[44 + cls] = true;
    Object.entries(items).forEach(([k, n]) => { r[21 + Number(k)] = n; });
  };
  add(1, 'أسرة أم كريم', 'المنطقة الشرقية', 6, 'عام', 1, { 0: 2, 1: 2 });
  add(2, 'أسرة أم سلمى', 'المنطقة الشرقية', 4, 'عام', 1, { 5: 1 });
  add(3, 'أسرة عم حسن', 'منطقة المسجد', 7, 'عام', 2);
  add(4, 'أسرة أم ياسين', 'منطقة المسجد', 3, 'موسمي', 4);
  add(5, 'أسرة أم نور', 'منطقة المدرسة', 5, 'عام', 3, { 2: 2 });
  add(6, 'أسرة أم آدم', 'منطقة المدرسة', 8, '', 0);
  ['الأسعار الأولى', 'الأسعار الثانية ', 'الأسعار الثالثة'].forEach((n, i) => { rev[303 + i][27] = n; for (let k = 0; k < 17; k++) rev[303 + i][31 + k] = 1000 + k * 100 + i; });
  ord[1][4] = 'الأسعار الثانية ';
  ['المنطقة الشرقية', 'منطقة المسجد', 'منطقة المدرسة'].forEach((a, i) => { report[2 + i][5] = a; });
  [1, 2, 3, 4].forEach((n, i) => { bags[4 + i][0] = 'MA' + (1000 + n); for (let c = 15; c < 27; c++) bags[4 + i][c] = false; });
  for (let r = 8; r < 1004; r++) for (let c = 15; c < 27; c++) bags[r][c] = false;
  bags[5][15] = true; // MA1002, January
  return { 'إدخال': fam, 'الإعادة': rev, 'طلبية': ord, 'تعبئة': bags, 'تقرير': report };
}
/** Columns that hold formulas in the real sheet. The fake refuses any write into them. */
const locked = {
  'إدخال': [[1, 2, 4, 1003], [51, 51, 4, 1003], [53, 53, 4, 1003]],
  'الإعادة': [[2, 27, 4, 303], [31, 31, 4, 303], [55, 55, 4, 303], [32, 48, 304, 306]],
  'طلبية': [[2, 35, 5, 304]], 'تعبئة': [[1, 15, 5, 1004]]
};
module.exports = {
  locked,
  newServer(name = 'شيت - تجربة') {
    const s = createServer({ name, tabs: tabs(), locked });
    s.box.setupSheet_();
    return s;
  },
  raw: (name) => createServer({ name, tabs: tabs(), locked })
};
