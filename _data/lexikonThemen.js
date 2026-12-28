// Update 127 §6.3 (26.12.2026): die Lexikon-Übersicht ordnet die Einträge nach sechs Themen statt nach Buchstaben, ein Satz je Thema.
// Jeder Eintrag steht in genau einem Thema; fehlt einer oder steht er doppelt, bricht der Bau ab.
const lab = require("./labContent.js");
const themen = [
  { id: "verkaufen", name: "Verkaufen", satz: "Was im Grundbuch steht, was Sie vor dem Verkauf klären und welche Kosten entstehen können.",
    slugs: ["grundbuch", "grundschuld", "flurstueck", "baulast", "niessbrauch", "wohnrecht", "erbbaurecht", "spekulationsfrist", "vorfaelligkeitsentschaedigung", "zwangsversteigerung", "instandhaltungsstau", "exit"] },
  { id: "kaufen", name: "Kaufen", satz: "Was zum Kaufpreis dazukommt, was Sie vorher prüfen und was von der Miete übrig bleibt.",
    slugs: ["kaufnebenkosten", "grunderwerbsteuer", "baunebenkosten", "due-diligence", "capex", "mietrendite", "bruttomietrendite", "nettomietrendite", "cash-on-cash-rendite", "cashflow", "unterdeckung", "afa", "gebaeudeanteil"] },
  { id: "finanzieren", name: "Finanzieren", satz: "Wie Banken rechnen, woraus sich Ihre Rate zusammensetzt und was am Ende der Zinsbindung passiert.",
    slugs: ["zins", "zinsbindung", "tilgung", "annuitaet", "restschuld", "eigenkapital", "bonitaet", "beleihungswert", "beleihungsauslauf", "bereitstellungszins", "forward-darlehen", "prolongation", "nachrangdarlehen", "debt-service", "dscr", "zinsdeckungsgrad", "fremdkapitalhebel"] },
  { id: "vermieten", name: "Vermieten", satz: "Welche Miete erlaubt ist, was Sie abrechnen dürfen und welche Kosten bei Ihnen bleiben.",
    slugs: ["mietspiegel", "mietpreisbremse", "kappungsgrenze", "indexmiete", "staffelmiete", "mietbindung", "zweckentfremdung", "jahresnettokaltmiete", "betriebskosten", "nebenkostenabrechnung", "bewirtschaftungskosten", "ausfallwagnis", "leerstand", "instandhaltung", "instandsetzung", "modernisierung", "grundsteuer", "werbungskosten"] },
  { id: "bewerten", name: "Bewerten", satz: "Woraus sich der Wert einer Immobilie ergibt und welche amtlichen Zahlen dahinterstehen.",
    slugs: ["verkehrswert", "ertragswert", "sachwert", "bodenrichtwert", "liegenschaftszins", "kapitalisierungszins", "kaufpreisfaktor", "wertsteigerung", "wohnflaeche", "bruttogrundflaeche"] },
  { id: "eigentuemergemeinschaft", name: "Eigentümergemeinschaft", satz: "Was Ihnen allein gehört, was allen gehört und wer welche Kosten trägt.",
    slugs: ["weg", "teilungserklaerung", "sondereigentum", "gemeinschaftseigentum", "miteigentumsanteil", "hausgeld", "wirtschaftsplan", "erhaltungsruecklage", "sonderumlage", "verwaltungskosten", "sondereigentumsverwaltung", "umwandlung", "abgeschlossenheitsbescheinigung"] }
];
module.exports = () => {
  const L = lab().lexicon, je = new Map(L.map((e) => [e.slug, e])), alle = themen.flatMap((t) => t.slugs);
  const doppelt = alle.filter((s, i) => alle.indexOf(s) !== i), fremd = alle.filter((s) => !je.has(s)), fehlt = [...je.keys()].filter((s) => !alle.includes(s));
  if (doppelt.length || fremd.length || fehlt.length) throw new Error(`lexikonThemen: doppelt ${doppelt}, unbekannt ${fremd}, ohne Thema ${fehlt}`);
  return themen.map((t) => ({ ...t, eintraege: t.slugs.map((s) => je.get(s)).sort((a, b) => a.term.localeCompare(b.term, "de")) }));
};
