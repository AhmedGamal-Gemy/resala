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

/** Every field people fill in. "kind" says how the cell is read, checked and written (see Fields.gs). "label" is for the log. */
var FIELDS = {
  date: { col: 3, label: 'تاريخ الاستكشاف', kind: 'date' },
  village: { col: 4, label: 'القرية', kind: 'text' },
  area: { col: 5, label: 'المنطقة', kind: 'list', required: true }, // options come from تقرير
  guide: { col: 6, label: 'اسم الدليل', kind: 'text' },
  listName: { col: 7, label: 'اسم الأسرة في الكشف', kind: 'text' },
  income: { col: 8, label: 'صافي الدخل', kind: 'number' },
  marital: { col: 9, label: 'الحالة الاجتماعية', kind: 'list', options: ['متزوج', 'آعزب', 'أرملة', 'مطلقة'] },
  father: { col: 10, label: 'رب المنزل', kind: 'text' },
  fatherId: { col: 11, label: 'الرقم القومي للأب', kind: 'id' },
  mother: { col: 12, label: 'ربة المنزل', kind: 'text' },
  motherId: { col: 13, label: 'الرقم القومي للأم', kind: 'id' },
  phone: { col: 14, label: 'التليفون', kind: 'phone' },
  size: { col: 15, label: 'عدد الأفراد', kind: 'size' },
  bride: { col: 16, label: 'اسم العروسة', kind: 'text' },
  brideId: { col: 17, label: 'الرقم القومي للعروسة', kind: 'id' },
  groom: { col: 18, label: 'اسم العريس', kind: 'text' },
  brideStatus: { col: 19, label: 'حالة العروسة', kind: 'list', options: ['مخطوبة', 'مكتوب كتابها'] },
  engagement: { col: 20, label: 'ميعاد الخطوبة', kind: 'date' },
  wedding: { col: 21, label: 'ميعاد الزواج', kind: 'text' },
  items: { col: 22, label: 'المساعدات العينية', kind: 'counts' },
  damaged: { col: 39, label: 'التالف', kind: 'counts' },
  type: { col: 45, label: 'نوع الاستكشاف', kind: 'list', required: true, options: ['عام', SEASONAL] },
  cls: { col: 46, label: 'التقييم', kind: 'class' },
  notes: { col: 52, label: 'ملاحظات', kind: 'text' },
  services: { col: 54, label: 'خدمات أخرى', kind: 'ticks' },
  projectType: { col: 62, label: 'نوع المشروع', kind: 'text' },
  projectGrade: { col: 63, label: 'درجة الاستحقاق', kind: 'list', options: ['A', 'B'] }
};
