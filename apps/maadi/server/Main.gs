/** Entry points: the web page, and the two functions the page may call. Everything else ends with _ (private). */

function doGet(e) {
  var key = String((e && e.parameter && e.parameter.k) || '');
  var user;
  try {
    tab_(TABS.families);
    user = findUser_(key);
    if (user === OWNER && !key && isCopy_() && !isReady_()) setupSheet_(); // the owner's first visit prepares the copy
  } catch (error) {
    console.error(error);
    return notice_('التطبيق لا يستطيع فتح الشيت', 'أخبر المسؤول عن التطبيق أن يراجع اسم الصفحة وصلاحيات التطبيق، ثم افتح الرابط مرة أخرى.');
  }
  if (!user) return notice_('هذا الرابط لا يعمل', 'اطلب من المسؤول رابطًا خاصًا بك.', key && unsentSlot_(key)); // the owner without a key is only signed out
  var page = HtmlService.createTemplateFromFile('client/index');
  page.boot = JSON.stringify({ key: key, slot: unsentSlot_(key) }).replace(/</g, '\\u003c');
  return finish_(page);
}

/** Where the phone keeps an edit that was not sent yet: one place per personal link. */
function unsentSlot_(key) { return 'maadi-unsent-' + hash_(key).slice(0, 12) + '-'; }

/** forget = the place of a link that no longer works: what it kept on the phone is removed. */
function notice_(title, text, forget) {
  var page = HtmlService.createTemplateFromFile('client/notice');
  page.title = title;
  page.text = text;
  page.forget = JSON.stringify(forget || '');
  return finish_(page);
}

function finish_(page) {
  return page.evaluate().setTitle('أسر المعادي')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** Used by the main page to pull in the other page files. */
function include_(name) {
  return HtmlService.createHtmlOutputFromFile('client/' + name).getContent();
}

/** "What changed since this stamp?" With no stamp, reads the sheet and returns everything. */
function apiSync(key, stamp) {
  requireUser_(key);
  return changesSince_(stamp);
}

/** Saves one edit. opId makes a retry safe: the same id is never applied twice. */
function apiApply(key, opId, op, stamp) {
  var user = requireUser_(key);
  return applyOp_(user, String(opId), op, stamp);
}
