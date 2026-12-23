// Update 117 B2 (23.12.2026): der nächste Schritt je Seite. Jeder Lexikoneintrag und jeder Artikel gehört zu genau einem Thema;
// das Thema bestimmt den Kasten in der Mitte, den Knopf am Ende und die Handy-Leiste. Texte aus dem Brief.
// Zuordnung nach Kategorie, einzelne Begriffe und Artikel mit eigener Zuordnung. Ein unbekannter Eintrag bricht den Bau ab.
const themen = {
  bewertung: { frage: "Was ist Ihre Immobilie heute wert?", text: "", label: "Kostenlose Bewertung", href: "/immobilienbewertung/", leiste: "Kostenlose Bewertung", kontakt: "lennart", ziel: "bewertung" },
  vermieten: { frage: "Sie möchten vermieten und die Mieterauswahl abgeben?", text: "", label: "Vermietung anfragen", href: "/vermieten#anfrage", leiste: "Vermietung anfragen", kontakt: "lennart", ziel: "vermietung" },
  finanzierung: { frage: "Wie viel Finanzierung ist bei Ihnen drin?", text: "Timon Fischer vergleicht die Banken für Sie.", label: "Finanzierung anfragen", href: "/finanzierungsberatung#anfrage", leiste: "Finanzierung anfragen", kontakt: "timon", ziel: "finanzierung" },
  anlage: { frage: "Rechnet sich die Wohnung, die Sie im Blick haben?", text: "", label: "Kapitalanlage besprechen", href: "/kapitalanlage#anfrage", leiste: "Anlage besprechen", kontakt: "lennart", ziel: "kapitalanlage" },
  provision: { frage: "Was bleibt Ihnen nach dem Verkauf?", text: "Dafür brauchen Sie zuerst den Wert Ihrer Immobilie. Lennart Geserich ermittelt ihn kostenlos.", label: "Kostenlose Bewertung", href: "/immobilienbewertung/" },
  mehrfamilienhaus: { frage: "Was ist Ihr Mehrfamilienhaus wert?", text: "Wir rechnen mit Ihrer aktuellen Miete.", label: "Haus bewerten lassen", href: "/immobilienbewertung/mehrfamilienhaus/" }
};
const JE_KATEGORIE = { Vermietung: "vermieten", Finanzierung: "finanzierung", Kapitalanlage: "anlage", Immobilienkauf: "bewertung", Steuern: "bewertung" };
const JE_BEGRIFF = {
  // laufende Kosten und Verwaltung
  grundsteuer: "vermieten", hausgeld: "vermieten", instandhaltung: "vermieten", ruecklage: "vermieten", erhaltungsruecklage: "vermieten",
  wirtschaftsplan: "vermieten", sonderumlage: "vermieten", verwaltungskosten: "vermieten",
  // Kaufkosten und Eigenkapital
  kaufnebenkosten: "finanzierung", gesamtinvestition: "finanzierung", transaktionskosten: "finanzierung",
  "due-diligence": "anlage", ankaufspruefung: "anlage"
};
const JE_ARTIKELKATEGORIE = { finanzierung: "finanzierung", "kauf-kapitalanlage": "anlage", "bewertung-markt": "bewertung", vermietung: "vermieten", verkauf: "bewertung", steuern: "anlage" };
const lab = require("./labContent.js");
const lexikon = Object.fromEntries((typeof lab === "function" ? lab() : lab).lexicon.map((e) => {
  const thema = JE_BEGRIFF[e.slug] || JE_KATEGORIE[e.category];
  if (!thema) throw new Error(`weiter: Lexikoneintrag ${e.slug} (${e.category}) ohne Thema`);
  return [e.slug, thema];
}));
module.exports = { themen, lexikon, artikel: JE_ARTIKELKATEGORIE };
