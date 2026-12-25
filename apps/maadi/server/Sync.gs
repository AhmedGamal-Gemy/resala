/**
 * Sync: every change gives the sheet a new "stamp". Pages ask what changed since the stamp they hold.
 * Most polls read only the cache, so they are quick. The cache may lose anything at any time: then pages reload everything.
 */

var HISTORY_SIZE = 200;

function cacheGet_(key) {
  try { return CacheService.getScriptCache().get(key); } catch (e) { console.error(e); return null; }
}
function cachePut_(key, value, seconds) {
  try { CacheService.getScriptCache().put(key, value, seconds); } catch (e) { console.error(e); }
}

function currentStamp_() {
  var stamp = cacheGet_('stamp');
  if (!stamp) {
    stamp = PropertiesService.getScriptProperties().getProperty('stamp') || newStamp_(null);
    cachePut_('stamp', stamp, 600);
  }
  return stamp;
}

/** ids = the families that changed, or null for "anything may have changed". */
function newStamp_(ids) {
  var stamp = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  var history = JSON.parse(cacheGet_('history') || '[]');
  history.push([stamp, ids]);
  PropertiesService.getScriptProperties().setProperty('stamp', stamp);
  cachePut_('history', JSON.stringify(history.slice(-HISTORY_SIZE)), 21600);
  cachePut_('stamp', stamp, 600);
  return stamp;
}

function saveSnapshot_(stamp, data) {
  var zipped = Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(JSON.stringify(data), 'text/plain')).getBytes());
  if (zipped.length < 95000) cachePut_('data:' + stamp, zipped, 600);
}

function loadSnapshot_(stamp) {
  var zipped = cacheGet_('data:' + stamp);
  if (!zipped) return null;
  var blob = Utilities.newBlob(Utilities.base64Decode(zipped), 'application/x-gzip');
  return JSON.parse(Utilities.ungzip(blob).getDataAsString('UTF-8'));
}

/**
 * With no "since" (a page that just opened) the sheet itself is read, so a reload always shows the truth.
 * The stamp is read BEFORE the data, so a page can never believe it is newer than it is.
 */
function changesSince_(since) {
  var stamp = currentStamp_();
  if (since && since === stamp) return { stamp: stamp };
  var data = since ? loadSnapshot_(stamp) : null;
  if (!data) {
    data = buildData_(readBook_());
    saveSnapshot_(stamp, data);
  }
  return pickChanges_(stamp, since, data);
}

function pickChanges_(stamp, since, data) {
  var history = JSON.parse(cacheGet_('history') || '[]');
  var stamps = history.map(function (h) { return h[0]; });
  var from = stamps.indexOf(since), to = stamps.indexOf(stamp);
  var steps = from >= 0 && to >= from ? history.slice(from + 1, to + 1) : null;
  if (!steps || steps.some(function (h) { return !h[1]; })) {
    return { stamp: stamp, full: true, families: data.families, meta: data.meta };
  }
  var ids = {};
  steps.forEach(function (h) { h[1].forEach(function (id) { ids[id] = true; }); });
  return { stamp: stamp, families: data.families.filter(function (f) { return ids[f.id]; }), meta: data.meta };
}

/** Someone typed in the sheet itself: tell every open page to reload. Other tabs do not matter to the app. */
function onEdit(e) {
  var name = e.range.getSheet().getName();
  if (name === TABS.families || name === TABS.areas) newStamp_(null);
}
