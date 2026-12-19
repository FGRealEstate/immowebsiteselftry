/* Update 72 §3.2: Herkunft einer Anfrage fürs F&G Cockpit.
   - Erster Kontakt der Sitzung (sessionStorage, endet mit dem Tab): UTM-Parameter, externer Verweis, Einstiegsseite.
     Das ist technisch notwendig, um eine Anfrage ihrer Quelle zuzuordnen, und verlässt den Browser nur mit dem Formular.
   - Besuchte Seiten (nur Pfade, höchstens 30) NUR mit Statistik-Einwilligung (CookieConsent-Kategorie „analytics“).
   Beim Absenden eines Formulars an die Netlify-Funktionen hängt dieses Skript „cockpit_herkunft“ an. Die Funktionen
   geben es nur ans Cockpit weiter; Propstack und das Postfach bekommen es nicht. */
(function () {
  var SCHLUESSEL = 'fg_herkunft';
  var SEITEN = 'fg_seiten';
  var EIGENE = /(^|\.)fg-realestate\.(de|pages\.dev|netlify\.app)$/;
  var ZIELE = /\/\.netlify\/functions\/(propstack-lead|propstack-inquiry|website-question|propstack-search-profile)$/;

  function lesen(k) { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function schreiben(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* privates Fenster */ } }
  function statistik() { return Boolean(window.CookieConsent && window.CookieConsent.acceptedCategory && window.CookieConsent.acceptedCategory('analytics')); }

  // Erster Kontakt
  if (!lesen(SCHLUESSEL)) {
    var p = new URLSearchParams(location.search);
    var verweis = '';
    try {
      if (document.referrer && !EIGENE.test(new URL(document.referrer).hostname)) verweis = new URL(document.referrer).origin + '/';
    } catch (e) { verweis = ''; }
    schreiben(SCHLUESSEL, {
      utm_source: p.get('utm_source') || '', utm_medium: p.get('utm_medium') || '', utm_campaign: p.get('utm_campaign') || '',
      utm_content: p.get('utm_content') || '', utm_term: p.get('utm_term') || '',
      // Update 93 §2.4: Klick-Kennung aus Meta-Anzeigen (für die Quelle „Meta-Werbung“ im Cockpit)
      fbclid: (p.get('fbclid') || '').slice(0, 200),
      referrer: verweis, landing_page: location.pathname
    });
  }

  function seiteMerken() {
    if (!statistik()) return;
    var liste = lesen(SEITEN) || [];
    if (liste[liste.length - 1] !== location.pathname) liste.push(location.pathname);
    schreiben(SEITEN, liste.slice(-30));
  }
  seiteMerken();
  document.addEventListener('fg:consentchange', function (e) {
    if (e.detail && e.detail.analytics) seiteMerken();
    else try { sessionStorage.removeItem(SEITEN); } catch (x) { /* nichts */ }
  });

  window.fgHerkunft = function () {
    var h = lesen(SCHLUESSEL) || {};
    h.seiten = statistik() ? (lesen(SEITEN) || []) : null;
    return h;
  };

  // An die Formular-Aufrufe anhängen (alle Formulare der Website laufen über fetch mit JSON)
  var original = window.fetch;
  if (!original) return;
  window.fetch = function (eingabe, optionen) {
    try {
      var url = typeof eingabe === 'string' ? eingabe : (eingabe && eingabe.url) || '';
      if (optionen && optionen.method === 'POST' && typeof optionen.body === 'string' && ZIELE.test(new URL(url, location.href).pathname)) {
        var daten = JSON.parse(optionen.body);
        if (daten && typeof daten === 'object' && !Array.isArray(daten)) {
          daten.cockpit_herkunft = window.fgHerkunft();
          optionen = Object.assign({}, optionen, { body: JSON.stringify(daten) });
        }
      }
    } catch (e) { /* im Zweifel unverändert senden */ }
    return original.call(this, eingabe, optionen);
  };
})();
