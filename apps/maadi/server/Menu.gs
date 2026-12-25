/** The "التطبيق" menu inside the sheet. */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('التطبيق')
    .addItem('1. تجهيز الملف', 'menuSetup')
    .addItem('2. رابط لشخص جديد', 'menuAddUser')
    .addItem('3. تصحيح رابط التطبيق', 'menuAppUrl')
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
    '\n\nيظهر مرة واحدة. من معه الرابط يدخل باسم هذا الشخص. لإيقافه: صفحة ' + TABS.users + '، عمود "مفعل".', ui.ButtonSet.OK);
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
