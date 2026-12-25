/**
 * Sync: every change gives the sheet a new "stamp". Pages ask what changed since the stamp they hold.
 * Most polls read only the cache, so they are quick.
 */

var HISTORY_SIZE = 200;

function currentStamp_() {
  var cache = CacheService.getScriptCache();
  var stamp = cache.get('stamp');
  if (!stamp) {
    stamp = PropertiesService.getScriptProperties().getProperty('stamp') || newStamp_(null);
    cache.put('stamp', stamp, 21600);
  }
  return stamp;
}

/** ids = the families that changed, or null for "anything may have changed". */
function newStamp_(ids) {
  var cache = CacheService.getScriptCache();
  var stamp = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  var history = JSON.parse(cache.get('history') || '[]');
  history.push([stamp, ids]);
  cache.put('history', JSON.stringify(history.slice(-HISTORY_SIZE)), 21600);
  PropertiesService.getScriptProperties().setProperty('stamp', stamp);
  cache.put('stamp', stamp, 21600);
  return stamp;
}

function saveSnapshot_(stamp, data) {
  var zipped = Utilities.base64Encode(Utilities.gzip(Utilities.newBlob(JSON.stringify(data), 'text/plain')).getBytes());
  if (zipped.length < 95000) CacheService.getScriptCache().put('data:' + stamp, zipped, 600);
}

function loadSnapshot_(stamp) {
  var zipped = CacheService.getScriptCache().get('data:' + stamp);
  if (!zipped) return null;
  var blob = Utilities.newBlob(Utilities.base64Decode(zipped), 'application/x-gzip');
  return JSON.parse(Utilities.ungzip(blob).getDataAsString('UTF-8'));
}

/** The stamp is read BEFORE the data, so a page can never believe it is newer than it is. */
function changesSince_(since) {
  var stamp = currentStamp_();
  if (since && since === stamp) return { stamp: stamp };
  var data = loadSnapshot_(stamp);
  if (!data) {
    var book = readBook_();
    data = { families: buildAll_(book), meta: buildMeta_(book) };
    saveSnapshot_(stamp, data);
  }
  return pickChanges_(stamp, since, data);
}

function pickChanges_(stamp, since, data) {
  var history = JSON.parse(CacheService.getScriptCache().get('history') || '[]');
  var from = history.map(function (h) { return h[0]; }).indexOf(since);
  var to = history.map(function (h) { return h[0]; }).indexOf(stamp);
  var steps = from >= 0 && to >= from ? history.slice(from + 1, to + 1) : null;
  if (!steps || steps.some(function (h) { return !h[1]; })) {
    return { stamp: stamp, full: true, families: data.families, meta: data.meta };
  }
  var ids = {};
  steps.forEach(function (h) { h[1].forEach(function (id) { ids[id] = true; }); });
  return { stamp: stamp, families: data.families.filter(function (f) { return ids[f.id]; }), meta: data.meta };
}

/** Someone typed in the sheet itself: tell every open page to reload its data. */
function onEdit() {
  newStamp_(null);
}
