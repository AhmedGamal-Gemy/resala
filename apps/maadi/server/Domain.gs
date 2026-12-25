/** The rules: turns raw rows into families the screens understand. Never touches the sheet. */

function num_(v) { return typeof v === 'number' ? v : Number(v) || 0; }
function quantities_(row, col, count) {
  return row.slice(col - 1, col - 1 + count).map(num_);
}
function sum_(list) { return list.reduce(function (a, b) { return a + b; }, 0); }

function isFamily_(row) {
  return row.slice(FAM.cols.village - 1, FAM.cols.size).some(function (v) { return v !== '' && v !== null; });
}

/** تعبئة rule from the sheet: A, B or eligible seasonal, and not in تموين or محو أمية. */
function getsBags_(cls, row) {
  return (cls === 'A' || cls === 'B' || cls === 'seasonYes') &&
    row[FAM.tamween - 1] !== true && row[FAM.literacy - 1] !== true;
}

function bagCount_(size) { return size >= 6 ? 2 : 1; }

/** One clear state per family, so each screen can offer one next step. */
function stateOf_(cls, requested, visit, ordered) {
  if (visit && visit.delivered) return 'done';
  if (visit && visit.result === RESULTS.cancel) return 'cancelled';
  if (visit && visit.result === RESULTS.yes) {
    if (!sum_(visit.items)) return 'none';
    return ordered ? 'ordered' : 'ready';
  }
  if (!cls) return 'unrated';
  if (cls === 'high' || cls === 'seasonNo') return 'notEligible';
  if (!sum_(requested)) return 'none';
  if (cls === 'seasonYes') return 'seasonal';
  return visit && visit.result === RESULTS.later ? 'later' : 'visit';
}

function buildFamily_(row, visitRow, ordered, bagRow) {
  var c = FAM.cols;
  var get = function (col) { return row[col - 1] === null ? '' : row[col - 1]; };
  var cls = CLASSES.filter(function (_, i) { return row[FAM.classes - 1 + i] === true; })[0] || '';
  var requested = quantities_(row, FAM.items, ITEMS.length);
  var visit = visitRow ? {
    result: String(visitRow[REV.result - 1] || ''), items: quantities_(visitRow, REV.items, ITEMS.length),
    damaged: quantities_(visitRow, REV.damaged, DAMAGED.length),
    delivered: visitRow[REV.delivered - 1] === true, convoy: String(visitRow[REV.convoy - 1] || '')
  } : null;
  var size = num_(get(c.size));
  return {
    id: 1000 + num_(row[FAM.serial - 1]),
    listName: String(get(c.listName)), father: String(get(c.father)), mother: String(get(c.mother)),
    hasFatherId: !!get(c.fatherId), hasMotherId: !!get(c.motherId), // the IDs themselves never leave the server
    phone: get(c.phone) ? '0' + String(get(c.phone)).replace(/^0/, '') : '',
    village: String(get(c.village)), area: String(get(c.area)), guide: String(get(c.guide)),
    income: get(c.income) === '' ? '' : num_(get(c.income)), marital: String(get(c.marital)), size: size,
    type: String(get(c.type)), cls: cls, items: requested,
    damaged: quantities_(row, FAM.damaged, DAMAGED.length),
    visit: visit, state: stateOf_(cls, requested, visit, ordered), inOrder: !!ordered,
    bags: getsBags_(cls, row) ? bagCount_(size) : 0,
    months: MONTHS.map(function (_, i) { return !!bagRow && bagRow[i + 1] === true; })
  };
}

function buildAll_(book) {
  var visits = indexByCode_(book.rev), orders = indexByCode_(book.ord), bags = {};
  book.bags.forEach(function (r) { bags[String(r[0])] = r; });
  return book.fam.filter(isFamily_).map(function (row) {
    var id = 1000 + num_(row[FAM.serial - 1]);
    return buildFamily_(row, id in visits ? book.rev[visits[id]] : null, id in orders, bags['MA' + id]);
  });
}

/** One list name has a trailing space in the sheet, so names are compared without spaces. */
function findPriceList_(lists, name) {
  return lists.filter(function (l) { return l.name.trim() && l.name.trim() === String(name).trim(); })[0];
}

function buildMeta_(book) {
  var lists = book.prices.map(function (r) {
    return { name: String(r[REV.result - 1]), prices: quantities_(r, REV.items, ITEMS.length) };
  });
  return {
    items: ITEMS, damaged: DAMAGED, marital: MARITAL, months: MONTHS, priceLists: lists,
    priceList: (findPriceList_(lists, book.ordHead[0][4]) || { name: '' }).name,
    areas: book.areas.map(function (r) { return String(r[0]); }).filter(function (a) { return a.trim(); })
  };
}
