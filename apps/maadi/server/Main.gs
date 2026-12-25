/** Entry points: the web page, and the three functions the page may call. Everything else ends with _ (private). */

function doGet(e) {
  var key = String((e && e.parameter && e.parameter.k) || '');
  var user = findUser_(key);
  var page = HtmlService.createTemplateFromFile(user ? 'client/index' : 'client/denied');
  page.boot = JSON.stringify({ key: key, user: user }).replace(/</g, '\\u003c');
  return page.evaluate().setTitle('قوافل المعادي')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** Used by the page templates to pull in the other client files. */
function include_(name) {
  return HtmlService.createHtmlOutputFromFile('client/' + name).getContent();
}

/** "What changed since this stamp?" With no stamp, returns everything. */
function apiSync(key, stamp) {
  requireUser_(key);
  return changesSince_(stamp);
}

/** Saves a batch of edits. opId makes a retry safe: the same id is never applied twice. */
function apiApply(key, opId, ops, stamp) {
  var user = requireUser_(key);
  return applyOps_(user, String(opId), ops, stamp);
}
