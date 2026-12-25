/** The "التطبيق" menu inside the sheet. */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('التطبيق')
    .addItem('1. تجهيز الملف', 'menuSetup')
    .addItem('2. رابط لشخص جديد', 'menuAddUser')
    .addToUi();
}

function menuSetup() {
  var ui = SpreadsheetApp.getUi();
  try {
    ui.alert(setupSheet_() ? 'تم تجهيز الملف.' :
      'تم تجهيز الملف، لكن الأسعار لا تظهر. افتح صفحة الإعادة، الخلية AF304، واضغط "السماح بالوصول" (Allow access).');
  } catch (e) {
    ui.alert('لم يكتمل التجهيز', e.message, ui.ButtonSet.OK);
  }
}

function menuAddUser() {
  var ui = SpreadsheetApp.getUi();
  if (!SpreadsheetApp.getActive().getSheetByName(TABS.appUsers)) return ui.alert('اختر "تجهيز الملف" أولًا.');
  var url = appUrl_(ui);
  if (!url) return;
  var answer = ui.prompt('اسم الشخص', ui.ButtonSet.OK_CANCEL);
  var name = answer.getResponseText().trim();
  if (answer.getSelectedButton() !== ui.Button.OK || !name) return;
  ui.alert('رابط ' + name, url + '?k=' + addUser_(name) +
    '\n\nيظهر مرة واحدة. من معه الرابط يدخل باسم هذا الشخص. لإيقافه: صفحة ' + TABS.appUsers + '، عمود "مفعل".', ui.ButtonSet.OK);
}

/** Asked once: Apps Script cannot reliably tell its own published address. */
function appUrl_(ui) {
  var props = PropertiesService.getScriptProperties();
  var url = props.getProperty('appUrl');
  if (url) return url;
  var answer = ui.prompt('الصق رابط التطبيق المنشور (ينتهي بـ /exec)', ui.ButtonSet.OK_CANCEL);
  url = answer.getResponseText().trim();
  if (answer.getSelectedButton() !== ui.Button.OK) return '';
  if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(url)) {
    ui.alert('الرابط غير صحيح.');
    return '';
  }
  props.setProperty('appUrl', url);
  return url;
}
