window.CISEL_APP=Object.freeze({version:"1.1.0",web:true});
// Cisel dans le navigateur (cisel.arnaudhuck.fr/app) : ce fichier remplace l'ordinateur
// là où l'application Windows / Mac s'en sert.
//  - enregistrer un fichier : « Enregistrer sous » sur ordinateur, menu Partager sur tablette,
//    sinon un simple téléchargement ;
//  - le brouillon automatique est aussi copié dans IndexedDB (bien plus grand que localStorage,
//    ~5 Mo), et relu au démarrage avant de lancer Cisel ;
//  - l'app s'installe sur l'écran d'accueil et marche hors ligne (sw.js).
(function () {
  'use strict';
  window.CISEL_WEB = true;

  // ---------- 1. Le brouillon : localStorage reste la voie rapide, IndexedDB la copie sûre
  var DKEY = 'decoupage-brouillon:';
  var P = Storage.prototype, oget = P.getItem, oset = P.setItem, orem = P.removeItem;
  var cache = Object.create(null), pend = Object.create(null), npend = 0, timer = null, db = null;
  var LS = null;
  try { LS = window.localStorage; } catch (e) {}
  function isDraft(st, k) { return LS && st === LS && typeof k === 'string' && k.indexOf(DKEY) === 0; }
  function at(v) { try { var d = JSON.parse(v); return (d && d.at) || 0; } catch (e) { return 0; } }

  function flush() {
    if (timer) { clearTimeout(timer); timer = null; }
    if (!db || !npend) return;
    try {
      var t = db.transaction('kv', 'readwrite'), o = t.objectStore('kv');
      for (var k in pend) { if (pend[k] === null) o.delete(k); else o.put(pend[k], k); }
    } catch (e) {}
    pend = Object.create(null); npend = 0;
  }
  function later(k, v) { pend[k] = v; npend++; if (!timer) timer = setTimeout(flush, 400); }

  P.getItem = function (k) {
    if (isDraft(this, k) && k in cache) return cache[k];
    return oget.call(this, k);
  };
  P.setItem = function (k, v) {
    if (!isDraft(this, k)) return oset.call(this, k, v);
    v = String(v); cache[k] = v; later(k, v);
    // trop gros pour localStorage : on retire l'ancienne copie, IndexedDB garde la bonne
    try { oset.call(this, k, v); } catch (e) { try { orem.call(this, k); } catch (x) {} }
  };
  P.removeItem = function (k) {
    if (isDraft(this, k)) { cache[k] = null; later(k, null); }
    return orem.call(this, k);
  };
  // la tablette peut fermer l'app à tout moment : on écrit tout de suite en partant
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flush(); });
  window.addEventListener('pagehide', flush);

  var draftReady = new Promise(function (done) {
    var finished = false, end = function () { if (!finished) { finished = true; done(); } };
    setTimeout(end, 2500); // IndexedDB muet : on démarre quand même avec localStorage
    try {
      var rq = indexedDB.open('cisel', 1);
      rq.onupgradeneeded = function () { rq.result.createObjectStore('kv'); };
      rq.onerror = end;
      rq.onsuccess = function () {
        db = rq.result;
        try {
          var c = db.transaction('kv').objectStore('kv').openCursor();
          c.onsuccess = function () {
            var cur = c.result;
            if (!cur) { flush(); end(); return; }
            var k = String(cur.key), v = cur.value;
            if (k.indexOf(DKEY) === 0 && typeof v === 'string') {
              var l = null; try { l = oget.call(LS, k); } catch (e) {}
              if (!l || at(v) > at(l)) cache[k] = v;
            }
            cur.continue();
          };
          c.onerror = end;
        } catch (e) { end(); }
      };
    } catch (e) { end(); }
  });
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}

  // ---------- 2. Enregistrer un fichier
  var TYPES = { json: 'application/json', pdf: 'application/pdf', html: 'text/html', csv: 'text/csv', png: 'image/png', jpg: 'image/jpeg', mp4: 'video/mp4', webm: 'video/webm', txt: 'text/plain', fdx: 'application/xml' };
  var touch = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  var handle = null, handleName = '';
  function ext(n) { var m = /\.([a-z0-9]+)$/i.exec(n || ''); return m ? m[1].toLowerCase() : ''; }
  function declined() { var e = new Error('Enregistrement annulé'); e.code = 'declined'; return e; }
  function toBlob(d, type) {
    if (d instanceof Blob) return d.type ? d : new Blob([d], { type: type });
    return new Blob([d], { type: type });
  }
  function write(h, blob) {
    return h.createWritable().then(function (w) { return w.write(blob).then(function () { return w.close(); }); });
  }
  function download(blob, name) {
    var a = document.createElement('a'), u = URL.createObjectURL(blob);
    a.href = u; a.download = name; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
    return name;
  }
  var downloads = Object.freeze({
    save: function (o) {
      var name = o.filename || 'fichier', x = ext(name), type = TYPES[x] || 'application/octet-stream', blob = toBlob(o.data, type);
      // « Enregistrer » une seconde fois : même fichier, sans redemander (Chrome / Edge sur ordinateur)
      if (o.quiet && handle && handleName === name) {
        return write(handle, blob).then(function () { return name; }, function () { handle = null; return downloads.save({ filename: name, data: blob }); });
      }
      if (window.showSaveFilePicker && !touch) {
        var t = {}; t[type] = ['.' + (x || 'bin')];
        return window.showSaveFilePicker({ suggestedName: name, types: x ? [{ description: name, accept: t }] : undefined }).then(function (h) {
          return write(h, blob).then(function () { if (x === 'json') { handle = h; handleName = name; } return h.name || name; });
        }, function (e) { if (e && e.name === 'AbortError') throw declined(); return download(blob, name); });
      }
      if (touch && navigator.canShare) {
        var f; try { f = new File([blob], name, { type: type }); } catch (e) { f = null; }
        if (f && navigator.canShare({ files: [f] })) {
          return navigator.share({ files: [f], title: name }).then(function () { return name; }, function (e) {
            if (e && e.name === 'AbortError') throw declined();
            return download(blob, name); // partage refusé (geste trop ancien…) : téléchargement
          });
        }
      }
      return Promise.resolve(download(blob, name));
    },
  });
  window.claude = Object.freeze({ use: function (n) { return Promise.resolve(n === 'downloads' ? downloads : null); } });

  // ---------- 3. Lancer Cisel une fois le brouillon relu
  var domReady = new Promise(function (ok) {
    if (document.readyState !== 'loading') ok(); else document.addEventListener('DOMContentLoaded', ok);
  });
  Promise.all([draftReady, domReady]).then(function () {
    var o = document.getElementById('main');
    if (!o || o.type !== 'text/x-cisel') return;
    var n = document.createElement('script');
    for (var i = 0; i < o.attributes.length; i++) { var a = o.attributes[i]; if (a.name !== 'type') n.setAttribute(a.name, a.value); }
    n.textContent = o.textContent;
    o.replaceWith(n);
  });

  // ---------- 4. Hors ligne
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
})();
