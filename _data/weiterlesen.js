// Update 133 A: je Lexikoneintrag ein passender Artikel oder eine Verkaufslage, sonst ein Rechner in der Seitenspalte („Zum Weiterlesen“).
// Linktext sagt, was dahinter steht. Ein Artikel, der noch nicht erschienen ist, wird übersprungen (lexikon-detail.njk).
const seiteDa = require("../scripts/seiten-da.js");
const Z = {
  dscr: ["/blog/dscr-verstehen/", "Trägt das Haus seine Finanzierung selbst?"],
  dd: ["/blog/due-diligence-und-spekulationsfrist/", "Wohnung vor dem Kauf prüfen"],
  zins: ["/blog/woran-orientiert-sich-der-bauzins/", "Woran sich Bauzinsen orientieren"],
  aktuell: ["/blog/bauzinsen-aktuell/", "Aktuelle Bauzinsen"],
  annu: ["/blog/annuitaetendarlehen-erklaert/", "Annuitätendarlehen mit Tilgungsverlauf"],
  ekr: ["/blog/wie-berechnet-man-die-eigenkapitalrendite/", "Eigenkapitalrendite berechnen"],
  gewinn: ["/blog/steuerlicher-gewinn-und-echter-cashflow/", "Steuerlicher Gewinn und Cashflow"],
  rnd: ["/blog/restnutzungsdauergutachten-erklaert/", "Mehr Abschreibung mit einem Gutachten"],
  tilg: ["/blog/tilgung-oder-sondertilgung/", "Tilgung oder Sondertilgung im Vergleich"],
  bank: ["/blog/vom-rechner-zum-bankgespraech/", "Was die Bank vor der Zusage prüft"],
  aend: ["/blog/aenderungen-immobilien/", "Neue Regeln für Eigentümer und Vermieter"],
  erbe: ["/verkaufen/geerbte-immobilie/", "Geerbtes Haus verkaufen"],
  trenn: ["/verkaufen/scheidung/", "Haus bei Scheidung verkaufen"],
  verm: ["/verkaufen/vermietete-wohnung/", "Vermietete Wohnung verkaufen"],
  miet: ["/verkaufen/oder-vermieten/", "Verkaufen oder vermieten?"],
  kredit: ["/verkaufen/haus-mit-kredit/", "Haus mit laufendem Kredit verkaufen"],
  alter: ["/verkaufen/im-alter/", "Haus im Alter verkaufen"],
  grund: ["/verkaufen/grundstueck/", "Grundstück verkaufen"],
  brw: ["/bodenrichtwert/", "Bodenrichtwerte in Berlin und im Umland"],
  rBudget: ["/rechner/budget/", "Budget für den Kauf berechnen"],
  rRate: ["/rechner/monatsrate/", "Monatsrate berechnen"],
  rNk: ["/rechner/kaufnebenkosten/", "Kaufnebenkosten berechnen"],
  rAn: ["/rechner/anschlussfinanzierung/", "Neue Rate nach der Zinsbindung berechnen"]
};
const JE = {
  abgeschlossenheitsbescheinigung: "verm", afa: "rnd", annuitaet: "annu", ausfallwagnis: "dscr", baulast: "grund", baunebenkosten: "grund",
  beleihungsauslauf: "rBudget", beleihungswert: "bank", bereitstellungszins: "aktuell", betriebskosten: "aend", bewirtschaftungskosten: "gewinn",
  bodenrichtwert: "grund", bonitaet: "bank", bruttogrundflaeche: "grund", bruttomietrendite: "ekr", capex: "dscr", "cash-on-cash-rendite": "ekr",
  cashflow: "gewinn", "debt-service": "dscr", dscr: "dscr", "due-diligence": "dd", eigenkapital: "rBudget", erbbaurecht: "grund",
  erhaltungsruecklage: "dd", ertragswert: "dscr", exit: "dd", flurstueck: "brw", "forward-darlehen": "aktuell", fremdkapitalhebel: "ekr",
  gebaeudeanteil: "rnd", gemeinschaftseigentum: "dd", grundbuch: "trenn", grunderwerbsteuer: "rNk", grundschuld: "kredit", grundsteuer: "brw",
  hausgeld: "dd", indexmiete: "verm", instandhaltung: "gewinn", instandhaltungsstau: "dd", instandsetzung: "aend", jahresnettokaltmiete: "ekr",
  kapitalisierungszins: "zins", kappungsgrenze: "miet", kaufnebenkosten: "rNk", kaufpreisfaktor: "verm", leerstand: "miet", liegenschaftszins: "brw",
  mietbindung: "verm", mietpreisbremse: "miet", mietrendite: "miet", mietspiegel: "aend", miteigentumsanteil: "trenn", modernisierung: "aend",
  nachrangdarlehen: "rBudget", nebenkostenabrechnung: "aend", nettomietrendite: "ekr", niessbrauch: "alter", prolongation: "rAn", restschuld: "rAn",
  sachwert: "rnd", sondereigentum: "dd", sondereigentumsverwaltung: "miet", sonderumlage: "dd", spekulationsfrist: "erbe", staffelmiete: "verm",
  teilungserklaerung: "dd", tilgung: "tilg", umwandlung: "verm", unterdeckung: "dscr", verkehrswert: "trenn", verwaltungskosten: "gewinn",
  vorfaelligkeitsentschaedigung: "kredit", weg: "verm", werbungskosten: "gewinn", wertsteigerung: "ekr", wirtschaftsplan: "aend", wohnflaeche: "aend",
  wohnrecht: "alter", zins: "zins", zinsbindung: "rAn", zinsdeckungsgrad: "dscr", zwangsversteigerung: "trenn", zweckentfremdung: "miet"
};
module.exports = () => {
  const lab = require("./labContent.js"), slugs = lab().lexicon.map((e) => e.slug);
  const da = new Set(require("./blogArtikel.js")().map((p) => p.url).concat("/blog/aenderungen-immobilien/")); // eigene Vorlage, nicht in blogArtikel
  for (const s of slugs) if (!Z[JE[s]]) throw new Error(`weiterlesen: Lexikoneintrag ${s} ohne Ziel`);
  for (const s of Object.keys(JE)) if (!slugs.includes(s)) throw new Error(`weiterlesen: ${s} gibt es im Lexikon nicht`);
  return Object.fromEntries(slugs.map((s) => [s, Z[JE[s]]]).filter(([, z]) => seiteDa(z[0]) && (!z[0].startsWith("/blog/") || da.has(z[0]))).map(([s, z]) => [s, { href: z[0], label: z[1] }]));
};
