/** Reads the sheet into memory in as few calls as possible. No rules here. */

function tab_(name) {
  var tab = SpreadsheetApp.getActive().getSheetByName(name);
  if (!tab) throw new Error('الصفحة غير موجودة: ' + name);
  return tab;
}

function readBook_() {
  var fam = tab_(TABS.families), rev = tab_(TABS.revisits), ord = tab_(TABS.order), bags = tab_(TABS.appBags);
  var revAll = rev.getRange(REV.first, 1, REV.priceFirst + REV.priceRows - REV.first, REV.width).getValues();
  var split = REV.last - REV.first + 1;
  return {
    fam: fam.getRange(FAM.first, 1, FAM.last - FAM.first + 1, FAM.width).getValues(),
    rev: revAll.slice(0, split),
    prices: revAll.slice(split),
    ord: ord.getRange(ORD.first, ORD.code, ORD.last - ORD.first + 1, 1).getValues(),
    ordHead: ord.getRange(2, 1, 2, 5).getValues(),
    bags: bags.getDataRange().getValues().slice(1),
    areas: tab_(TABS.report).getRange(3, 6, 20, 1).getValues()
  };
}

/** Text typed by people must never become a formula. */
function safeText_(value) {
  var text = String(value == null ? '' : value).trim().slice(0, 300);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function indexByCode_(rows) {
  var map = {};
  rows.forEach(function (r, i) { if (Number(r[0]) && !(Number(r[0]) in map)) map[Number(r[0])] = i; });
  return map;
}
