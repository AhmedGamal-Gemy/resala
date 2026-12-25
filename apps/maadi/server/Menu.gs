/** The "التطبيق" menu inside the sheet. */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('التطبيق')
    .addItem('1. تجهيز الملف', 'menuSetup')
    .addItem('2. رابط لشخص جديد', 'menuAddUser')
    .addItem('3. تصحيح رابط التطبيق', 'menuAppUrl')
    .addItem('4. إيقاف رابط شخص', 'menuStopUser')
    .addItem('5. استرجاع أسرة من نسخة سابقة', 'menuRestore')
    .addToUi();
}

function menuSetup() {
  var ui = SpreadsheetApp.getUi();
  try {
    setupSheet_();
    ui.alert('تم تجهيز الملف.');
  } catch (e) {
    ui.alert('لم يكتمل التجهيز', e.message, ui.ButtonSet.OK);
  }
}

function menuAddUser() {
  var ui = SpreadsheetApp.getUi();
  if (!SpreadsheetApp.getActive().getSheetByName(TABS.users)) return ui.alert('اختر "تجهيز الملف" أولًا.');
  // Asked once: Apps Script cannot reliably tell its own published address.
  var url = PropertiesService.getScriptProperties().getProperty('appUrl') || askAppUrl_(ui);
  if (!url) return;
  var answer = ui.prompt('اسم الشخص', ui.ButtonSet.OK_CANCEL);
  var name = answer.getResponseText().trim();
  if (answer.getSelectedButton() !== ui.Button.OK || !name) return;
  ui.alert('رابط ' + name, url + '?k=' + addUser_(name) +
    '\n\nيظهر مرة واحدة. من معه الرابط يدخل باسم هذا الشخص. لإيقافه: قائمة التطبيق، "إيقاف رابط شخص".', ui.ButtonSet.OK);
}

function menuAppUrl() {
  var ui = SpreadsheetApp.getUi();
  if (askAppUrl_(ui)) ui.alert('تم حفظ رابط التطبيق.');
}

/** Returns the saved address, or '' when the person cancels or pastes something else. */
function askAppUrl_(ui) {
  var props = PropertiesService.getScriptProperties(), old = props.getProperty('appUrl');
  var current = old ? 'الرابط الحالي: ' + old + '\n\n' : '';
  var answer = ui.prompt('رابط التطبيق', current + 'الصق رابط التطبيق المنشور (ينتهي بـ /exec)', ui.ButtonSet.OK_CANCEL);
  var url = answer.getResponseText().trim();
  if (answer.getSelectedButton() !== ui.Button.OK) return '';
  if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(url)) {
    ui.alert('الرابط غير صحيح.');
    return '';
  }
  props.setProperty('appUrl', url);
  return url;
}

/** The typed answer, or '' when the person cancels. */
function ask_(ui, title, text) {
  var answer = ui.prompt(title, text, ui.ButtonSet.OK_CANCEL);
  return answer.getSelectedButton() === ui.Button.OK ? answer.getResponseText().trim() : '';
}

function menuStopUser() {
  var ui = SpreadsheetApp.getUi();
  if (!SpreadsheetApp.getActive().getSheetByName(TABS.users)) return ui.alert('اختر "تجهيز الملف" أولًا.');
  var names = activeUsers_();
  if (!names.length) return ui.alert('لا توجد روابط مفعلة.');
  var name = ask_(ui, 'إيقاف رابط شخص', 'الروابط المفعلة: ' + names.join('، ') + '\n\nاكتب الاسم كما هو:');
  if (!name) return;
  ui.alert(stopUser_(name) ? 'توقف رابط ' + name + '.' : 'لا يوجد رابط مفعل بهذا الاسم.');
}

function menuRestore() {
  var ui = SpreadsheetApp.getUi(), title = 'استرجاع أسرة', tabs = backupTabs_();
  if (!tabs.length) return ui.alert('لا توجد نسخ بعد. تُؤخذ نسخة قبل أول حفظ في كل يوم.');
  var id = Number(ask_(ui, title, 'اكتب كود الأسرة، مثال: MA1002').replace(/^MA/i, ''));
  if (!id) return;
  var day = ask_(ui, title, 'اكتب يوم النسخة. النسخة فيها البيانات قبل أول حفظ في ذلك اليوم:\n' +
    tabs.map(function (t) { return t.getName().slice(-10); }).join('\n'));
  if (!day) return;
  var tab = tabs.filter(function (t) { return t.getName().slice(-10) === day; })[0];
  if (!tab) return ui.alert('لا توجد نسخة بهذا اليوم.');
  try {
    var book = readBook_(), plan = planRestore_(book, id, tab.getName());
    if (!plan.cells.length) return ui.alert('لا يوجد فرق بين الأسرة الآن وهذه النسخة.');
    var name = function (f) { return f.listName || f.father || f.mother || 'فارغ'; };
    var sure = function (text) { return ui.alert(title, text, ui.ButtonSet.YES_NO) === ui.Button.YES; };
    if (!sure('الآن: ' + name(plan.now) + '\nفي النسخة: ' + name(plan.then) + '\n\nسيتغير:\n' +
      (changesText_(book, plan.now, plan.then).slice(0, 1500) || 'فرق صغير في خانات التقييم أو في شكل القيم') + '\n\nهل تريد الاسترجاع؟')) return;
    if (plan.warnings.length && !sure('انتبه:\n' + plan.warnings.join('\n') + '\n\nهل أنت متأكد؟')) return;
    restoreFamily_('من قائمة الشيت', id, tab.getName(), plan.warnings);
    ui.alert('تم استرجاع الأسرة MA' + id + '.');
  } catch (e) {
    console.error(e);
    ui.alert('لم يتم الاسترجاع', e.message, ui.ButtonSet.OK);
  }
}
