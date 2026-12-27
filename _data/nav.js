// Hauptmenü, Mobilmenü und Footer lesen aus dieser Datei (Brief Redesign §4.1).
// Einträge mit `fallback` zeigen auf Seiten, die noch gebaut werden; bis dahin
// wird der Fallback verlinkt, damit lokal und live kein Link ins Leere geht.
// Sobald die Seite existiert: `fallback` löschen.

// Gewerbeimmobilien (Update 5, Abschnitt 4): unter „Verkaufen“ und im Fuß, nicht auf der Startseite.
// Erst mit freigaben.gewerbe, sonst fehlen beide Einträge.
const freigaben = require("./freigaben.js");
const gewerbe = freigaben.gewerbe;

const phone = { display: "+49 1520 3083048", href: "tel:+4915203083048" };
const email = "info@fg-realestate.de";
// Update 35 A4 (05.11.2026): „Erstgespräch buchen“ auf /kontakt und den Gebietsseiten. Derselbe Microsoft-Bookings-Link
// wie auf der Ankaufsberatung (ankaufBookingUrl); consent-manager.js zählt den Klick als booking_click („erstgespraech“).
// Update 35 B3: priceRange im JSON-LD (Startseite, Gebietsseiten, Seiten mit Firmenknoten). Unter 100 Zeichen (Google).
// Nur Aussagen, die auf der Seite stehen: kostenlose Wertermittlung (gebiet-detail.njk, mangoTexte),
// ⟦zb.provision⟧ % inkl. MwSt. pro Seite bei Wohnung und Einfamilienhaus (maklerprovision.njk, kaufen.njk).
const preisspanne = "Wertermittlung kostenlos; Provision bei Wohnung und Einfamilienhaus ⟦zb.provision⟧ % inkl. MwSt. pro Seite";

const buchung = { label: "Erstgespräch buchen", href: "https://outlook.office.com/bookwithme/user/72d1d477b1c94313b937eaf0288a9454@fg-realestate.de/meetingtype/CHqdXdox7UqN08gNHOu7dw2?anonymous&ismsaljsauthenabled&ep=mlink" };

const valuation = {
  label: "Kostenlose Bewertung",
  short: "Bewertung",
  href: "/immobilienbewertung/"
};

const menu = [
  {
    label: "Verkaufen",
    href: "/verkaufen",
    items: [
      { label: "Immobilie verkaufen", note: "Bewertung, Vermarktung, Abschluss", href: "/verkaufen" },
      // Update 50 §1: erscheint erst mit der ersten Referenz (Filter navFrei in .eleventy.js)
      { label: "Referenzen", note: "Verkauft und vermietet", href: "/referenzen/", nurMitReferenzen: true },
      { label: "Kostenlose Bewertung", note: "Meist noch am selben Tag", href: valuation.href },
      { label: "Mehrfamilienhaus", note: "Verkauf und Ankauf", href: "/mehrfamilienhaus" },
      ...(gewerbe ? [{ label: "Gewerbeimmobilien", note: "Hallen, Logistik, Gewerbeflächen", href: "/gewerbeimmobilien/" }] : []),
      { label: "Vermieten", note: "Mietpreis und Auswahl", href: "/vermieten" },
      { label: "Maklerprovision", note: "Alle Fälle erklärt", href: "/maklerprovision/" }
    ]
  },
  {
    label: "Kaufen & Investieren",
    href: "/kaufen",
    items: [
      { label: "Aktuelle Angebote", note: "Immobilien über F&G", href: "/angebote" },
      { label: "Immobilie kaufen", note: "Der passende Einstieg", href: "/kaufen" },
      { label: "Ankaufsberatung", note: "Objekt und Strategie prüfen", href: "/ankaufsberatung" },
      { label: "Kapitalanlage", note: "Vorher rechnen", href: "/kapitalanlage" },
      { label: "Betreuung nach dem Kauf", note: "Nach dem Notartermin", href: "/betreuung-nach-dem-kauf/" },
      { label: "Mieten", note: "Mietgesuch anlegen", href: "/mieten" },
      { label: "Suchprofil anlegen", note: "Passende Objekte zuerst", href: "/gesuch-anlegen/" }
    ]
  },
  {
    label: "Finanzierung",
    href: "/finanzierungsberatung",
    items: [
      { label: "Finanzierungsberatung", note: "Unabhängig, Banken vergleichen", href: "/finanzierungsberatung" },
      { label: "Bodenrichtwerte", note: "Werte je Adresse", href: "/bodenrichtwert/" },
      { label: "Investment Lab", note: "Rechner und Werkzeuge", href: "/investment-lab" },
      { label: "Investitionsrechner", note: "Rendite und Cashflow", href: "/investitionsrechner" }
    ]
  },
  {
    label: "Gebiete",
    href: "/standorte/",
    // Brief Gebietsseiten §7: jede Gebietsseite im Menü. Mit `areas` baut base.njk das Menü aus
    // _data/serviceArea.js (Bezirke, Landkreise, Städte, Marktgebiete); `items` sind die Köpfe der Spalten.
    areas: true,
    items: [
      { key: "berlin", label: "Berlin", note: "Stadt und Bezirke", href: "/standorte/berlin/" },
      { key: "brandenburg", label: "Brandenburg", note: "Berliner Umland", href: "/standorte/#region-brandenburg" },
      { key: "leipzig", label: "Leipzig", note: "Sachsen", href: "/standorte/leipzig/" },
      { key: "dresden", label: "Dresden", note: "Sachsen", href: "/standorte/dresden/" }
    ]
  },
  {
    label: "Ratgeber",
    href: "/blog/",
    items: [
      { label: "Ratgeber", note: "Artikel mit Rechnung", href: "/blog/" },
      { label: "Lexikon", note: "Begriffe erklärt", href: "/lexikon/" },
      { label: "Rechner", note: "Verkauf, Kauf und Rate", href: "/rechner/" },
      { label: "Investment Lab", note: "Analysen für Anleger", href: "/investment-lab" }
    ]
  },
  {
    label: "Über uns",
    href: "/ueber-uns",
    items: [
      { label: "Über uns", note: "Wer wir sind", href: "/ueber-uns" },
      { label: "Timon Fischer", note: "Finanzierung & Prozesse", href: "/team/timon-fischer/" },
      { label: "Lennart Geserich", note: "Sales & Vermietung", href: "/team/lennart-geserich/" },
      { label: "Bewertungen", note: "Was Kunden sagen", href: "/bewertungen/" },
      { label: "Kontakt", note: "Telefon, E-Mail, Termin", href: "/kontakt" }
    ]
  }
];

const services = [
  { label: "Immobilie verkaufen", href: "/verkaufen" },
  { label: "Kostenlose Bewertung", href: valuation.href },
  { label: "Immobilie kaufen", href: "/kaufen" },
  { label: "Ankaufsberatung", href: "/ankaufsberatung" },
  { label: "Kapitalanlage", href: "/kapitalanlage" },
  { label: "Mehrfamilienhaus", href: "/mehrfamilienhaus" },
  ...(gewerbe ? [{ label: "Gewerbeimmobilien", href: "/gewerbeimmobilien/" }] : []),
  { label: "Finanzierung", href: "/finanzierungsberatung" },
  { label: "Vermieten", href: "/vermieten" },
  { label: "Mieten", href: "/mieten" },
  { label: "Betreuung nach dem Kauf", href: "/betreuung-nach-dem-kauf/" },
  { label: "Maklerprovision", href: "/maklerprovision/" }
];

module.exports = { phone, email, buchung, preisspanne, valuation, menu, services };
