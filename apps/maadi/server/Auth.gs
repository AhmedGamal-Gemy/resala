/** Access: the owner, or a personal link. Only a hash of each link's key is stored. */

function hash_(text) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text));
}

/** Returns the person's name, or '' when the link is not valid. */
function findUser_(key) {
  if (key) {
    var tab = SpreadsheetApp.getActive().getSheetByName(TABS.appUsers);
    var hash = hash_(key);
    var hit = tab && tab.getDataRange().getValues().filter(function (r) { return r[1] === hash && r[2] === true; })[0];
    if (hit) return String(hit[0]);
  }
  var email = Session.getActiveUser().getEmail();
  return email && email === Session.getEffectiveUser().getEmail() ? 'المالك' : '';
}

function requireUser_(key) {
  key = String(key || '');
  var cache = CacheService.getScriptCache();
  var slot = 'user:' + hash_(key);
  var name = key && cache.get(slot);
  if (!name) {
    name = findUser_(key);
    if (!name) throw new Error('DENIED');
    if (key) cache.put(slot, name, 120); // a removed person loses access within 2 minutes
  }
  return name;
}

function addUser_(name) {
  var key = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  SpreadsheetApp.getActive().getSheetByName(TABS.appUsers).appendRow([safeText_(name), hash_(key), true, new Date()]);
  return key;
}
