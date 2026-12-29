/* Update 129: Rechner unter /rechner/. Eine Datei für Browser und Bau (_data/rechnerSeiten.js rechnet damit die Startwerte ins HTML).
   Alles läuft im Browser, keine Eingabe wird gespeichert oder gesendet. Gezählt wird nur der Name des Rechners (calculator_use). */
(function (root) {
  'use strict';
  const NB = '\u00a0';
  // „1.234,5“, „1234,5“, „1.500“, „1234.5“ (nur in Prozentfeldern ist ein einzelner Punkt immer ein Dezimalpunkt), leer = 0
  function zahl(text, prozent) {
    let s = String(text == null ? '' : text).replace(/[\s\u00a0€%']/g, '');
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    else if (!prozent && /^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    const n = parseFloat(s);
    return Number.isFinite(n) ? Math.min(Math.max(n, 0), prozent ? 100 : 1e10) : 0;
  }
  // Englische Eingabe: „300,000“, „4.03“; auch die deutsche Schreibweise „300.000“ und „4,03“ wird verstanden
  function zahlPunkt(text, prozent) {
    let s = String(text == null ? '' : text).replace(/[\s\u00a0€%']/g, '');
    if (/^\d+,\d{1,2}$/.test(s) || /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s) && !prozent) s = s.replace(/\./g, '').replace(',', '.');
    else s = s.replace(/,/g, '');
    const n = parseFloat(s);
    return Number.isFinite(n) ? Math.min(Math.max(n, 0), prozent ? 100 : 1e10) : 0;
  }
  const euro = (n) => (Math.round(n) || 0).toLocaleString('de-DE') + NB + '€';
  const euroCent = (n) => (Number.isInteger(Math.round(n * 100) / 100) ? euro(n) : n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + NB + '€');
  const prozent = (n) => n.toLocaleString('de-DE', { maximumFractionDigits: 2 }) + NB + '%';
  const minus = (n) => (Math.round(n) > 0 ? '−' + NB : '') + euro(n);

  const vz = (n) => (Math.round(n) < 0 ? '−' + NB : '') + euro(Math.abs(n));

  // Update 136: je Sprache Zahlenformat und Wörter. `punkt`: Tausender mit Komma, Dezimalzeichen Punkt (Englisch).
  const SPRACHEN = {
    de: { euro, euroCent, prozent, locale: 'de-DE',
      monatsrate: { haupt: 'Monatsrate', rest: (j) => `Restschuld nach ${j} ${j === 1 ? 'Jahr' : 'Jahren'}`, getilgt: 'Bis dahin getilgt', titel: 'Verlauf je Jahr', kopf: ['Jahr', 'Zinsen', 'Tilgung', 'Restschuld'],
        ohneTilgung: 'Ohne Tilgung zahlen Sie nur Zinsen und das Darlehen wird nicht kleiner.', fertig: 'Das Darlehen ist vor dem Ende der Zinsbindung zurückgezahlt.' } },
    en: { punkt: true, locale: 'en-GB',
      euro: (n) => '€' + (Math.round(n) || 0).toLocaleString('en-GB'),
      euroCent: (n) => '€' + (Number.isInteger(Math.round(n * 100) / 100) ? Math.round(n).toLocaleString('en-GB') : n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })),
      prozent: (n) => n.toLocaleString('en-GB', { maximumFractionDigits: 2 }) + '%',
      monatsrate: { haupt: 'Monthly payment', rest: (j) => `Loan left after ${j} ${j === 1 ? 'year' : 'years'}`, getilgt: 'Paid back by then', titel: 'Year by year', kopf: ['Year', 'Interest', 'Repayment', 'Loan left'],
        ohneTilgung: 'Without repayment you pay only interest and the loan does not get smaller.', fertig: 'The loan is paid back before the fixed-rate period ends.' } }
  };

  // Restschuld nach n Monaten, q = 1 + Zins / 12
  function rest(darlehen, zins, rate, n) {
    const i = zins / 1200, q = Math.pow(1 + i, n);
    return Math.max(0, i ? darlehen * q - rate * (q - 1) / i : darlehen - rate * n);
  }
  const nebenkosten = (w, saetze) => saetze[w.land].satz + saetze.notar + (w.provision === 'ja' ? saetze.provision : 0);

  const rechnen = {
    verkaufserloes(w) {
      const provision = w.preis * w.provision / 100;
      const erloes = w.preis - w.restschuld - w.vorfaelligkeit - provision - w.weitere;
      const hinweise = [];
      if (erloes < 0) hinweise.push('Der Verkaufspreis reicht für Restschuld und Kosten nicht aus. Sprechen Sie vor dem Verkauf mit Ihrer Bank.');
      if (w.zehn === 'nein' && w.selbst === 'nein') hinweise.push('Beim Verkauf innerhalb von zehn Jahren kann auf den Gewinn Einkommensteuer anfallen. Fragen Sie dazu vorher Ihren Steuerberater.');
      return { haupt: [erloes < 0 ? 'Es fehlen' : 'Es bleiben übrig', euro(Math.abs(erloes))], wert: erloes,
        zeilen: [['Verkaufspreis', euro(w.preis)], ['Restschuld', minus(w.restschuld)], ['Vorfälligkeitsentschädigung', minus(w.vorfaelligkeit)], [`Maklerprovision, ${prozent(w.provision)}`, minus(provision)], ['Weitere Kosten', minus(w.weitere)]], hinweise };
    },
    kaufnebenkosten(w, s) {
      const steuer = w.preis * s[w.land].satz / 100, notar = w.preis * s.notar / 100, provision = w.provision === 'ja' ? w.preis * s.provision / 100 : 0;
      const summe = steuer + notar + provision;
      return { haupt: ['Kaufnebenkosten', euro(summe)], wert: summe,
        zeilen: [[`Grunderwerbsteuer ${s[w.land].land}, ${prozent(s[w.land].satz)}`, euro(steuer)], [`Notar und Grundbuch, etwa ${prozent(s.notar)}`, euro(notar)], [w.provision === 'ja' ? `Maklerprovision, ${prozent(s.provision)}` : 'Maklerprovision', euro(provision)], ['Kaufpreis mit Nebenkosten', euro(w.preis + summe)]], hinweise: [] };
    },
    // Update 136 §3.1: dritter Wert = Sprache der Seite (Wörter und Zahlenformat aus SPRACHEN)
    monatsrate(w, s0, sprache) {
      const L = SPRACHEN[sprache] || SPRACHEN.de, T = L.monatsrate;
      const rate = w.darlehen * (w.zins + w.tilgung) / 1200, jahre = Math.min(Math.max(Math.round(w.jahre), 0), 40);
      const zeilen = []; let vor = w.darlehen;
      for (let j = 1; j <= jahre && vor > 0.5; j += 1) {
        const nach = rest(w.darlehen, w.zins, rate, j * 12), tilgung = vor - nach;
        // Im letzten Jahr einer vollständigen Rückzahlung wird weniger als zwölfmal gezahlt: Zinsen monatsweise
        let zinsen = 0, s = vor;
        for (let m = 0; m < 12 && s > 0; m += 1) { const z = s * w.zins / 1200; zinsen += z; s = Math.max(0, s + z - rate); }
        zeilen.push([String(j), L.euro(zinsen), L.euro(tilgung), L.euro(nach)]); vor = nach;
      }
      const schuld = rest(w.darlehen, w.zins, rate, jahre * 12);
      const hinweise = [];
      if (!w.tilgung && w.darlehen) hinweise.push(T.ohneTilgung);
      if (w.darlehen && w.tilgung && jahre && schuld < 0.5) hinweise.push(T.fertig);
      return { haupt: [T.haupt, L.euroCent(rate)], wert: rate, rest: schuld,
        zeilen: [[T.rest(jahre), L.euro(schuld)], [T.getilgt, L.euro(w.darlehen - schuld)]],
        tabelle: { titel: T.titel, kopf: T.kopf, zeilen }, hinweise };
    },
    budget(w, s) {
      const satz = w.zins + w.tilgung, nk = nebenkosten(w, s);
      if (!satz) return { haupt: ['Höchster Kaufpreis', euro(0)], wert: 0, darlehen: 0, zeilen: [], hinweise: ['Bitte geben Sie Zins und Tilgung ein.'] };
      const darlehen = w.rate * 1200 / satz, preis = (darlehen + w.eigenkapital) / (1 + nk / 100);
      return { haupt: ['Höchster Kaufpreis', euro(preis)], wert: preis, darlehen,
        zeilen: [['Darlehen', euro(darlehen)], ['Eigenes Geld', euro(w.eigenkapital)], [`Davon Kaufnebenkosten ${s[w.land].land}, ${prozent(nk)}`, euro(preis * nk / 100)]],
        hinweise: w.eigenkapital < preis * nk / 100 ? ['Ihr eigenes Geld deckt die Kaufnebenkosten hier nicht ganz. Viele Banken erwarten das. Fragen Sie Timon Fischer, was in Ihrem Fall geht.'] : [] };
    },
    anschlussfinanzierung(w) {
      const r = (z) => w.restschuld * (z + w.tilgung) / 1200, neu = r(w.zins), d = neu - w.rate;
      const unterschied = (x) => (Math.abs(x - w.rate) < 0.005 ? 'gleich' : euroCent(Math.abs(x - w.rate)) + (x > w.rate ? ' mehr' : ' weniger'));
      return { haupt: ['Neue Monatsrate', euroCent(neu)], wert: neu, zeilen: [['Rate heute', euroCent(w.rate)], ['Unterschied im Monat', unterschied(neu)]],
        tabelle: { titel: 'Wenn der Zins anders ausfällt', kopf: ['Zins', 'Neue Rate', 'Zu heute'], zeilen: [Math.max(0, w.zins - 0.5), w.zins, w.zins + 0.5].map((z) => [prozent(z), euroCent(r(z)), unterschied(r(z))]) }, hinweise: [], diff: d };
    },
    // Update 127, /lexikon/mietrendite/: brutto auf den Kaufpreis, netto nach laufenden Kosten auf Kaufpreis plus Nebenkosten
    mietrendite(w) {
      const jahr = w.miete * 12, gesamt = w.preis + w.nebenkosten, bleibt = jahr - w.kosten;
      const brutto = w.preis > 0 ? jahr / w.preis * 100 : 0, netto = gesamt > 0 ? bleibt / gesamt * 100 : 0;
      return { haupt: ['Nettomietrendite', prozent(netto)], wert: netto, brutto,
        zeilen: [['Bruttomietrendite', prozent(brutto)], ['Jahreskaltmiete', euro(jahr)], ['Nach laufenden Kosten', vz(bleibt)], ['Kaufpreis mit Nebenkosten', euro(gesamt)]],
        hinweise: bleibt < 0 ? ['Die laufenden Kosten sind höher als die Miete.'] : [] };
    },
    // Update 156 §2, /immobilienbewertung/mehrfamilienhaus/: Berliner Durchschnitt 2025 (22,6) und Faktor 20 auf die Jahresnettokaltmiete
    mietshauswert(w) {
      const mittel = w.miete * 22.6, zwanzig = w.miete * 20;
      return { haupt: ['Wert mit dem Berliner Durchschnitt, Faktor 22,6', euro(mittel)], wert: mittel, zwanzig,
        zeilen: [['Wert mit Faktor 20', euro(zwanzig)]], hinweise: [] };
    },
    // Update 131, /verkaufen/oder-vermieten/: beide Wege über zehn Jahre, am Ende steht auf beiden Seiten Geld nach einem Verkauf
    'verkaufen-vermieten'(w) {
      const J = 10, a = 1 + w.anlage / 100, wertplus = 1 + (w.wertplus - w.wertminus) / 100;
      const start = w.preis * (1 - w.kosten / 100) - w.restschuld - w.vorfaelligkeit, verkauf = start > 0 ? start * Math.pow(a, J) : start;
      const zeilen = []; let konto = 0, schuld = w.restschuld, ersterMonat = 0;
      for (let j = 1; j <= J; j += 1) {
        const miete = w.miete * 12 * Math.pow(1 + w.mietplus / 100, j - 1) * (1 - w.ausfall / 100);
        let raten = 0;
        for (let m = 0; m < 12 && schuld > 0; m += 1) { const z = schuld * (1 + w.zins / 1200), r = Math.min(w.rate, z); raten += r; schuld = z - r; }
        const uebrig = miete - w.laufend * 12 - raten;
        if (j === 1) ersterMonat = uebrig / 12;
        konto = konto * (konto > 0 ? a : 1) + uebrig;
        zeilen.push([String(j), vz(uebrig), vz(konto), euro(schuld)]);
      }
      const haus = w.preis * Math.pow(wertplus, J), vermieten = konto + haus * (1 - w.kosten / 100) - schuld, d = vermieten - verkauf;
      const hinweise = [];
      if (start < 0) hinweise.push('Der Verkaufspreis reicht für Restschuld und Kosten nicht aus. Sprechen Sie vor dem Verkauf mit Ihrer Bank.');
      if (ersterMonat < 0) hinweise.push('Bei der Vermietung müssten Sie jeden Monat Geld dazugeben.');
      if (w.restschuld && w.rate <= w.restschuld * w.zins / 1200) hinweise.push('Die Kreditrate deckt nur die Zinsen oder weniger. Die Restschuld wird dann nicht kleiner.');
      return { haupt: [Math.round(d) === 0 ? 'Beide Wege gleich' : (d > 0 ? 'Vermieten liegt vorn um' : 'Verkaufen liegt vorn um'), euro(Math.abs(d))], wert: d, verkauf, vermieten, schuld,
        zeilen: [['Verkaufen: Geld nach zehn Jahren', vz(verkauf)], ['Davon Erlös heute', vz(start)], ['Vermieten: Geld nach zehn Jahren', vz(vermieten)], ['Davon angesparte Überschüsse', vz(konto)], ['Davon Haus nach Kosten und Restschuld', vz(vermieten - konto)], ['Im ersten Jahr bleibt je Monat', vz(ersterMonat)]],
        tabelle: { titel: 'Vermieten Jahr für Jahr', kopf: ['Jahr', 'Überschuss', 'Angespart', 'Restschuld'], zeilen }, hinweise };
    }
  };
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const haupt = (e) => `<span>${esc(e.haupt[0])}</span><strong>${esc(e.haupt[1])}</strong>`;
  function html(e) {
    return (e.zeilen.length ? `<dl>${e.zeilen.map((z) => `<div><dt>${esc(z[0])}</dt><dd>${esc(z[1])}</dd></div>`).join('')}</dl>` : '')
      + e.hinweise.map((h) => `<p class="fgs-re-warnung">${esc(h)}</p>`).join('');
  }
  function tabelle(t) {
    return t && t.zeilen.length ? `<div class="fgs-tabelle"><table><caption>${esc(t.titel)}</caption><thead><tr>${t.kopf.map((k) => `<th scope="col">${esc(k)}</th>`).join('')}</tr></thead><tbody>${t.zeilen.map((z) => `<tr>${z.map((c, i) => (i ? `<td>${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>` : '';
  }
  const api = { zahl, zahlPunkt, SPRACHEN, euro, prozent, rest, rechnen, haupt, html, tabelle };
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }

  root.document.querySelectorAll('[data-rechner]').forEach((box) => {
    const sprache = box.dataset.sprache || 'de', L = SPRACHEN[sprache] || SPRACHEN.de, lies = L.punkt ? zahlPunkt : zahl;
    const name = box.dataset.rechner, saetze = JSON.parse(box.dataset.saetze || '{}');
    const felder = [...box.querySelectorAll('input, select')], oben = box.querySelector('[data-re-haupt]'), aus = box.querySelector('[data-re-ergebnis]'), tab = root.document.querySelector('[data-re-tabelle-ort]');
    let gezaehlt = false;
    // Vorbelegung über den Anker (#preis=400000&land=berlin), zum Beispiel vom Angebot aus; der Anker geht an keinen Server
    const vor = new URLSearchParams(root.location.hash.slice(1));
    felder.forEach((f) => {
      if (!vor.has(f.name)) return;
      const v = vor.get(f.name);
      if (f.type === 'radio') f.checked = f.value === v;
      else if (f.tagName === 'SELECT') { if ([...f.options].some((o) => o.value === v)) f.value = v; }
      else f.value = lies(v, 'prozent' in f.dataset).toLocaleString(L.locale);
    });
    const los = () => {
      const w = {};
      felder.forEach((f) => { if (f.type === 'radio') { if (f.checked) w[f.name] = f.value; } else w[f.name] = f.tagName === 'SELECT' || 'text' in f.dataset ? f.value : lies(f.value, 'prozent' in f.dataset); });
      const e = rechnen[name](w, saetze, sprache);
      oben.innerHTML = haupt(e); aus.innerHTML = html(e); if (tab) tab.innerHTML = tabelle(e.tabelle);
    };
    box.addEventListener('input', () => { los(); if (!gezaehlt && root.fgdRechner) { gezaehlt = true; root.fgdRechner(name); } });
    felder.filter((f) => f.inputMode === 'decimal').forEach((f) => {
      f.addEventListener('focus', () => f.select());
      f.addEventListener('blur', () => { if (f.value.trim()) f.value = lies(f.value, 'prozent' in f.dataset).toLocaleString(L.locale, { maximumFractionDigits: 2 }); });
    });
    box.querySelector('form').addEventListener('submit', (ev) => ev.preventDefault());
    los();
  });
}(typeof window === 'undefined' ? null : window));
