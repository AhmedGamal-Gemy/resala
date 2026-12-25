/** Access: the owner, or a personal link. Only a hash of each link's key is stored. */

function hex_(bytes) {
  return bytes.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}

/** Hex, because other encodings can start with "+" or "=", which the sheet would read as a formula. */
function hash_(text) {
  return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text));
}

var OWNER = 'المالك';

/** Returns the person's name, or '' when the link is not valid. */
function findUser_(key) {
  if (key) {
    var tab = SpreadsheetApp.getActive().getSheetByName(TABS.users);
    var hash = hash_(key);
    var hit = tab && tab.getDataRange().getValues().filter(function (r) { return r[1] === hash && r[2] === true; })[0];
    if (hit) return String(hit[0]);
  }
  var email = Session.getActiveUser().getEmail();
  return email && email === Session.getEffectiveUser().getEmail() ? OWNER : '';
}

function requireUser_(key) {
  key = String(key || '');
  var slot = 'user:' + hash_(key);
  var name = key && cacheGet_(slot);
  if (!name) {
    name = findUser_(key);
    if (!name) throw new Error('DENIED');
    if (key) cachePut_(slot, name, 120); // a removed person loses access within 2 minutes
  }
  return name;
}

function addUser_(name) {
  var key = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  tab_(TABS.users).appendRow([plainText_(name), hash_(key), true, new Date()]);
  return key;
}
