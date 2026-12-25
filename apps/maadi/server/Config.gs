/** Where everything lives in the sheet. If a column moves, change it here only. Columns are 1-based. */

var TABS = { families: 'إدخال', areas: 'تقرير', users: '_app_users', log: '_app_log' };

/** The app only writes to a file whose name contains this word, so it can never change the real sheet. */
var COPY_MARK = 'تجربة';

var FAM = { first: 4, last: 1003, width: 63 };
var AREAS = { first: 3, last: 22, col: 6 };

/** Code, class count and تعبئة are formulas. Nothing may ever be written there. */
var FORMULA_COLS = [1, 2, 51, 53];

/** Same order as the five class columns. The first three are for عام, the last two for موسمي. */
var CLASSES = ['A', 'B', 'high', 'seasonYes', 'seasonNo'];
var SEASONAL = 'موسمي';

/** Names of the columns in each group, in sheet order. */
var NAMES = {
  items: ['سرير 120', 'مرتبة 120', 'بطانية', 'لحاف', 'مروحة', 'غسالة عادية', 'غسالة هاف', 'ثلاجة', 'سرير خشب',
    'مرتبة 150', 'بوتاجاز فرن', 'بوتاجاز عروسة', 'منظم', 'أنبوبة', 'مسطح', 'سخان غاز', 'سخان كهرباء'],
  damaged: ['شعلة', 'بوتاجاز', 'فرن', 'مسطح', 'غسالة', 'ثلاجة'],
  services: ['تموين', 'أسقف', 'ميا وبناء', 'مسنين', 'براعم', 'محو أمية', 'طبيات', 'مشروع']
};
var PROJECT = NAMES.services.indexOf('مشروع');

/** Every field people fill in. "kind" says how the cell is read, checked and written (see Fields.gs). */
var FIELDS = {
  date: { col: 3, kind: 'date' },
  village: { col: 4, kind: 'text' },
  area: { col: 5, kind: 'list', required: true }, // options come from تقرير
  guide: { col: 6, kind: 'text' },
  listName: { col: 7, kind: 'text' },
  income: { col: 8, kind: 'number' },
  marital: { col: 9, kind: 'list', options: ['متزوج', 'آعزب', 'أرملة', 'مطلقة'] },
  father: { col: 10, kind: 'text' },
  fatherId: { col: 11, kind: 'id' },
  mother: { col: 12, kind: 'text' },
  motherId: { col: 13, kind: 'id' },
  phone: { col: 14, kind: 'phone' },
  size: { col: 15, kind: 'size' },
  bride: { col: 16, kind: 'text' },
  brideId: { col: 17, kind: 'id' },
  groom: { col: 18, kind: 'text' },
  brideStatus: { col: 19, kind: 'list', options: ['مخطوبة', 'مكتوب كتابها'] },
  engagement: { col: 20, kind: 'date' },
  wedding: { col: 21, kind: 'text' },
  items: { col: 22, kind: 'counts' },
  damaged: { col: 39, kind: 'counts' },
  type: { col: 45, kind: 'list', required: true, options: ['عام', SEASONAL] },
  cls: { col: 46, kind: 'class' },
  notes: { col: 52, kind: 'text' },
  services: { col: 54, kind: 'ticks' },
  projectType: { col: 62, kind: 'text' },
  projectGrade: { col: 63, kind: 'list', options: ['A', 'B'] }
};
