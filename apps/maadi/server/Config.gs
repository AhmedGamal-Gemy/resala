/** Where everything lives in the sheet. If a column moves, change it here only. Columns are 1-based. */

var TABS = {
  families: 'إدخال', revisits: 'الإعادة', order: 'طلبية', bags: 'تعبئة', report: 'تقرير',
  appBags: '_app_bags', appOrders: '_app_orders', appLog: '_app_log', appUsers: '_app_users'
};

/** Setup only runs on a file whose name contains this word, so it can never change the real sheet. */
var COPY_MARK = 'تجربة';

var FAM = {
  first: 4, last: 1003, width: 59, serial: 1, // code = 1000 + serial
  cols: {
    date: 3, village: 4, area: 5, guide: 6, listName: 7, income: 8, marital: 9, father: 10, fatherId: 11,
    mother: 12, motherId: 13, phone: 14, size: 15, type: 45
  },
  items: 22, damaged: 39, classes: 46, tamween: 54, literacy: 59
};

var REV = {
  first: 4, last: 303, width: 59, code: 1, result: 28, priceList: 30, items: 32, damaged: 49,
  delivered: 58, convoy: 59, priceFirst: 304, priceRows: 3
};

var ORD = { first: 5, last: 304, code: 1 };
var BAG = { first: 5, last: 1004, months: 16 };

/** Order matters: the central file matches items by position. */
var ITEMS = ['سرير 120', 'مرتبة 120', 'بطانية', 'لحاف', 'مروحة', 'غسالة عادية', 'غسالة هاف', 'ثلاجة', 'سرير خشب',
  'مرتبة 150', 'بوتاجاز فرن', 'بوتاجاز عروسة', 'منظم', 'أنبوبة', 'مسطح', 'سخان غاز', 'سخان كهرباء'];
var DAMAGED = ['شعلة', 'بوتاجاز', 'فرن', 'مسطح', 'غسالة', 'ثلاجة'];

/** Same order as the five class columns. The first three are for عام, the last two for موسمي. */
var CLASSES = ['A', 'B', 'high', 'seasonYes', 'seasonNo'];
var TYPES = { general: 'عام', seasonal: 'موسمي' };
var MARITAL = ['متزوج', 'آعزب', 'أرملة', 'مطلقة'];
var RESULTS = { yes: 'نعم', later: 'مؤجل', cancel: 'ملغي' };
var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
