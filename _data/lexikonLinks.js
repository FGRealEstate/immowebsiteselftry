// Lexikon (Brief Design-Pass §4.7): verwandte Begriffe und passende Leistung je Eintrag.
// Die Einträge selbst (content/lexikon/*.json) haben kein Feld „related“; die Verweise entstehen hier nach festen Regeln,
// damit sie bei neuen oder geänderten Texten mitwandern:
//  1. Begriffe, die im Text des Eintrags vorkommen (Definition, Einordnung, Beispiel, Formel), zählen 2 Punkte;
//  2. Begriffe, deren Text diesen Eintrag nennt, 1 Punkt; gleiche Kategorie 0,5 Punkte dazu;
//  3. reichen 1 und 2 nicht für drei Verweise, füllen Einträge derselben Kategorie mit den meisten gemeinsamen Wörtern auf.
// Höchstens vier Verweise, dazu die festen aus AUCH_VERWANDT_IN. Die Leistung kommt aus der Kategorie, einzelne Begriffe haben eine eigene Zuordnung (LEISTUNG_JE_BEGRIFF).
const lab = require("./labContent.js");
const nav = require("./nav.js");

const menuItems = nav.menu.flatMap((g) => g.items);
const leistung = (href) => {
  if (href === "/immobilienbewertung/") return { href, label: "Kostenlose Immobilienbewertung", note: "Marktwert meist am selben Tag" };
  const item = menuItems.find((i) => i.href === href);
  if (!item) throw new Error(`lexikonLinks: Leistung ${href} nicht im Menü`);
  return { href, label: item.label, note: item.note };
};

const LEISTUNG_JE_KATEGORIE = {
  Immobilienkauf: "/ankaufsberatung",
  Finanzierung: "/finanzierungsberatung",
  Kapitalanlage: "/kapitalanlage",
  Steuern: "/kapitalanlage",
  Vermietung: "/vermieten"
};
const LEISTUNG_JE_BEGRIFF = {
  // Wertermittlung
  bodenrichtwert: "/immobilienbewertung/", ertragswert: "/immobilienbewertung/",
  sachwert: "/immobilienbewertung/", verkehrswert: "/immobilienbewertung/",
  liegenschaftszins: "/immobilienbewertung/", kapitalisierungszins: "/immobilienbewertung/",
  // Kauf und Verkauf
  kaufnebenkosten: "/kaufen", grunderwerbsteuer: "/kaufen",
  spekulationsfrist: "/verkaufen", grundbuch: "/verkaufen", sondereigentum: "/verkaufen", gemeinschaftseigentum: "/verkaufen", miteigentumsanteil: "/verkaufen",
  // Update 127: Begriffe, die Eigentümer vor einem Verkauf nachschlagen, führen zur Bewertung
  niessbrauch: "/immobilienbewertung/", wohnrecht: "/immobilienbewertung/", erbbaurecht: "/immobilienbewertung/", baulast: "/immobilienbewertung/",
  flurstueck: "/immobilienbewertung/", instandhaltungsstau: "/immobilienbewertung/", zwangsversteigerung: "/immobilienbewertung/",
  bruttogrundflaeche: "/immobilienbewertung/", wohnflaeche: "/immobilienbewertung/",
  teilungserklaerung: "/mehrfamilienhaus", abgeschlossenheitsbescheinigung: "/mehrfamilienhaus", umwandlung: "/mehrfamilienhaus",
  // Finanzierung
  eigenkapital: "/finanzierungsberatung", restschuld: "/finanzierungsberatung",
  vorfaelligkeitsentschaedigung: "/finanzierungsberatung", "debt-service": "/finanzierungsberatung",
  // Vermietung
  mietspiegel: "/vermieten", mietpreisbremse: "/vermieten", kappungsgrenze: "/vermieten",
  nebenkostenabrechnung: "/vermieten", zweckentfremdung: "/vermieten", mietbindung: "/vermieten", grundsteuer: "/vermieten",
  // Verwaltung nach dem Kauf
  hausgeld: "/betreuung-nach-dem-kauf/", weg: "/betreuung-nach-dem-kauf/", wirtschaftsplan: "/betreuung-nach-dem-kauf/",
  sonderumlage: "/betreuung-nach-dem-kauf/", erhaltungsruecklage: "/betreuung-nach-dem-kauf/",
  verwaltungskosten: "/betreuung-nach-dem-kauf/"
};

// Update 127: von Hand gewählt, wo die Wortregel Unpassendes ergab (z. B. Zins beim Nießbrauch); ersetzt die Regeln 1 bis 3.
const VERWANDT_FEST = {
  niessbrauch: ["wohnrecht", "grundbuch", "erbbaurecht", "verkehrswert"], wohnrecht: ["niessbrauch", "grundbuch", "verkehrswert"],
  erbbaurecht: ["grundbuch", "niessbrauch", "bodenrichtwert"], baulast: ["grundbuch", "flurstueck", "bodenrichtwert"],
  flurstueck: ["grundbuch", "baulast", "bodenrichtwert"], zwangsversteigerung: ["verkehrswert", "grundschuld", "vorfaelligkeitsentschaedigung"],
  instandhaltungsstau: ["instandhaltung", "instandsetzung", "modernisierung", "sachwert"],
  abgeschlossenheitsbescheinigung: ["teilungserklaerung", "sondereigentum", "umwandlung"],
  umwandlung: ["teilungserklaerung", "abgeschlossenheitsbescheinigung"], zweckentfremdung: ["leerstand", "umwandlung", "mietpreisbremse"],
  bodenrichtwert: ["verkehrswert", "sachwert", "liegenschaftszins"], verkehrswert: ["ertragswert", "sachwert", "bodenrichtwert", "liegenschaftszins"],
  modernisierung: ["instandhaltung", "instandsetzung", "capex"], grundsteuer: ["betriebskosten", "nebenkostenabrechnung", "grunderwerbsteuer"],
  kaufnebenkosten: ["grunderwerbsteuer", "grundbuch", "eigenkapital", "beleihungsauslauf"]
};

// Update 127 §6.4: Jeder Eintrag bekommt mindestens drei Verweise aus passenden Einträgen. Hier stehen die, die über den Text allein
// zu wenige hätten: Eintrag → Einträge, die ihn zusätzlich unter „Verwandte Begriffe“ nennen (höchstens sechs Verweise je Eintrag).
const AUCH_VERWANDT_IN = {
  "cash-on-cash-rendite": ["cashflow", "nettomietrendite", "eigenkapital"], mietbindung: ["mietpreisbremse", "kappungsgrenze", "umwandlung"],
  nachrangdarlehen: ["beleihungsauslauf", "eigenkapital", "grundschuld"], unterdeckung: ["cashflow", "leerstand", "dscr"],
  exit: ["spekulationsfrist", "vorfaelligkeitsentschaedigung", "wertsteigerung"], flurstueck: ["grundbuch", "baulast", "bodenrichtwert"],
  kapitalisierungszins: ["liegenschaftszins", "ertragswert", "kaufpreisfaktor"], wertsteigerung: ["exit", "verkehrswert", "bodenrichtwert"],
  zweckentfremdung: ["umwandlung", "leerstand", "mietpreisbremse"], bereitstellungszins: ["baunebenkosten", "zins", "forward-darlehen"],
  bruttogrundflaeche: ["wohnflaeche", "sachwert", "baunebenkosten"], "debt-service": ["dscr", "annuitaet", "zinsdeckungsgrad"],
  fremdkapitalhebel: ["eigenkapital", "cash-on-cash-rendite", "mietrendite"], grundsteuer: ["betriebskosten", "grunderwerbsteuer", "nebenkostenabrechnung"],
  nebenkostenabrechnung: ["betriebskosten", "hausgeld", "wirtschaftsplan"], niessbrauch: ["wohnrecht", "grundbuch", "erbbaurecht"],
  prolongation: ["forward-darlehen", "zinsbindung", "restschuld"], zinsdeckungsgrad: ["dscr", "debt-service", "bonitaet"]
};

// Ansprechpartner im Abschlussblock (Brief §4.0): Timon für Finanzierung (und Steuern wie im Blog), sonst Lennart
const KONTAKT_JE_KATEGORIE = { Finanzierung: "timon", Steuern: "timon" };

const ENDUNG = "(?:e|en|n|s|es|er|em)?";
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function muster(term) {
  // Abkürzungen (zwei oder mehr Großbuchstaben, z. B. WEG, LTV, AfA) nur in genauer Schreibweise
  const abk = (term.match(/[A-ZÄÖÜ]/g) || []).length >= 2;
  const teile = term.split(/[\s-]+/).map((w) => esc(w) + (abk ? "" : ENDUNG));
  return new RegExp(`(?<![\\p{L}\\d])${teile.join("[\\s-]+")}(?![\\p{L}\\d])`, abk ? "u" : "iu");
}
const text = (e) => [e.definition, e.explanation, e.practiceExample, e.formula].filter(Boolean).join(" ");
const woerter = (e) => new Set(text(e).toLowerCase().match(/\p{L}{5,}/gu) || []);

module.exports = () => {
  const L = lab().lexicon;
  const re = Object.fromEntries(L.map((e) => [e.slug, muster(e.term)]));
  const w = Object.fromEntries(L.map((e) => [e.slug, woerter(e)]));
  const out = {};
  for (const e of L) {
    const t = text(e);
    const punkte = [];
    for (const f of L) {
      if (f.slug === e.slug) continue;
      let p = 0;
      if (re[f.slug].test(t)) p += 2;
      if (re[e.slug].test(text(f))) p += 1;
      if (p && f.category === e.category) p += 0.5;
      if (p) punkte.push({ f, p });
    }
    punkte.sort((a, b) => b.p - a.p || a.f.term.localeCompare(b.f.term, "de"));
    let rel = punkte.slice(0, 4).map((x) => x.f);
    if (rel.length < 3) {
      const gemeinsam = (f) => [...w[f.slug]].filter((x) => w[e.slug].has(x)).length;
      const fuell = L.filter((f) => f.slug !== e.slug && f.category === e.category && !rel.includes(f))
        .map((f) => ({ f, g: gemeinsam(f) }))
        .sort((a, b) => b.g - a.g || a.f.term.localeCompare(b.f.term, "de"));
      rel = rel.concat(fuell.slice(0, 3 - rel.length).map((x) => x.f));
    }
    if (VERWANDT_FEST[e.slug]) rel = VERWANDT_FEST[e.slug].map((s) => L.find((x) => x.slug === s) || (() => { throw new Error(`lexikonLinks: ${s} gibt es im Lexikon nicht`); })());
    for (const [ziel, in_] of Object.entries(AUCH_VERWANDT_IN)) if (in_.includes(e.slug) && !rel.some((f) => f.slug === ziel)) {
      const f = L.find((x) => x.slug === ziel);
      if (!f) throw new Error(`lexikonLinks: ${ziel} gibt es im Lexikon nicht`);
      if (rel.length < 6) rel = rel.concat(f);
    }
    const href = LEISTUNG_JE_BEGRIFF[e.slug] || LEISTUNG_JE_KATEGORIE[e.category];
    if (!href) throw new Error(`lexikonLinks: keine Leistung für ${e.slug} (${e.category})`);
    out[e.slug] = {
      related: rel.map((f) => ({ slug: f.slug, term: f.term, definition: f.definition })),
      leistung: leistung(href),
      kontakt: KONTAKT_JE_KATEGORIE[e.category] || "lennart"
    };
  }
  for (const slug of Object.keys(LEISTUNG_JE_BEGRIFF)) if (!out[slug]) throw new Error(`lexikonLinks: ${slug} gibt es im Lexikon nicht`);
  return out;
};
module.exports.muster = muster; // Update 106 §5.5: auch für die Links aus den Artikeln (_data/blogArtikel.js)
