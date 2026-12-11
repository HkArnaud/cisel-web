window.CISEL_APP=Object.freeze({version:"1.0.0"});
// Version en ligne (iPad, iPhone, navigateur) : Cisel demande ses services à
// « claude.use(...) » comme dans Claude ; ce fichier y répond avec le navigateur.
// Seul l'enregistrement de fichiers est fourni : le reste reste dans le navigateur.
(function () {
  if (window.claude) return;
  var IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function toBlob(d) {
    if (d instanceof Blob) return d;
    return new Blob([d == null ? '' : d]);
  }
  function download(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }
  var downloads = Object.freeze({
    save: function (o) {
      var name = (o && o.filename) || 'fichier';
      var blob = toBlob(o && o.data);
      // Sur iPad / iPhone : la feuille de partage (« Enregistrer dans Fichiers », AirDrop, Mail…).
      if (IOS && navigator.canShare && typeof File === 'function') {
        var file = new File([blob], name, { type: blob.type || 'application/octet-stream' });
        if (navigator.canShare({ files: [file] })) {
          return navigator.share({ files: [file] }).then(function () { return name; }, function (e) {
            if (e && e.name === 'AbortError') {
              var x = new Error('Enregistrement annulé');
              x.code = 'declined';
              throw x;
            }
            // Partage refusé (trop longtemps après le clic) : téléchargement classique.
            download(blob, name);
            return name;
          });
        }
      }
      download(blob, name);
      return Promise.resolve(name);
    },
  });
  var M = { downloads: downloads };
  window.claude = Object.freeze({ use: function (n) { return Promise.resolve(M[n] || null); } });
  // Hors connexion : les fichiers de Cisel sont gardés sur l'appareil.
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function (e) { console.warn('Cisel hors connexion indisponible', e); });
    });
  }
})();
