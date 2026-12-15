/* Update 75 (10.12.2026): alles, was F&G selbst liefern muss, damit die Seite Beweise zeigt statt Behauptungen.
   Jeder Block, der hier Daten braucht, bleibt unsichtbar, solange das Feld leer ist. Nichts geht leer oder erfunden live.
   Pflege: Peer oder Jesu tragen ein, was Timon und Lennart geschickt haben; der Build zeigt es dann von selbst.

   Quellen der Angaben (Stand 10.12.2026, Sprachnachrichten von Timon vom 07. und 10.12.2026):
   - Anonym zeigen dürfen wir Stadt, Objektart und Finanzierungssumme, ohne Kundendetails; laufende Fälle erst nach Abschluss. */

module.exports = {
  /* Stand der Referenzliste (Update 75 §6.5), sichtbar bei jedem Referenzblock. Beim Nachtragen der Liste anpassen. */
  referenzenStand: "Dezember 2026",

  /* ---- Zahlen auf der Startseite (§2). aktiv: false nimmt die Zahl samt Text von der Seite (wenn Timon sie nicht bestätigt).
     seit / stand: Text, der mit der Zahl erscheint. 4 Mio. und „rund 15 Finanzierungen“ hat Timon am 10.12.2026 bestätigt (Schätzung 12 bis 17). */
  zahlen: {
    stand: "Dezember 2026",
    // Jede Zahl mit Kontext und Datum (Update 75 §2.2). aktiv: false nimmt die Zahl von allen Seiten (Update 75 §2.3).
    mfh: { aktiv: true, bestaetigt: false, text: "Kaufinteressenten für Mehrfamilienhäuser in unserer Kartei, Stand Dezember 2026" },        // wartet auf Timon (Frage 4, Nachricht A)
    kapitalanlage: { aktiv: true, bestaetigt: false, text: "neue Anfragen von Kapitalanlegern pro Monat, Durchschnitt 2026" },               // ebenso
    finanzierung: { aktiv: true, bestaetigt: true, text: "Euro begleitetes Finanzierungsvolumen seit 2026" }                                // Timon am 10.12.2026; die GmbH besteht seit 01.01.2026
  },

  /* ---- Ein Satz je Gebiet und Person, „betreut X, was er dort sieht, wie oft vor Ort“ (§3). Schlüssel: Gebiets-Slug.
     { "leipzig": { timon: "…", lennart: "…" } }. Ohne Eintrag erscheint nichts. */
  gebietSaetze: {},

  /* ---- Vor-Ort-Zeile je Gebiet (§3), z. B. „Besichtigungen in Leipzig übernimmt Timon Fischer selbst.“ Schlüssel: Gebiets-Slug. */
  vorOrt: {},

  /* ---- Beleg neben dem Formular (Update 75 §6.2): welche Google-Bewertung zu welchem Formular passt. autor + wort suchen den Satz
     wörtlich in _data/google.js; fehlt er (Bewertung gelöscht, Text geändert), zeigt der Block nur die Note. Es gibt keine
     Bewertung, die den Verkauf selbst beschreibt; fürs Bewertungsformular steht darum die Einschätzung zu Objekt und Finanzierung. */
  formularBelege: {
    bewertung: { autor: "Alex", wort: "realistische Einschätzungen" },
    finanzierung: { autor: "Maria", wort: "Finanzierung einer Eigentumswohnung" },
    kauf: { autor: "Marc", wort: "schönzureden" },
    vermietung: { autor: "Jan", wort: "Ablauf der Vermietung" },
    kapitalanlage: { autor: "Jennifer", wort: "Ankaufsgespräch" },
    allgemein: { autor: "Alex", wort: "Man wird zu nichts gedrängt" }
  },

  /* ---- Antwortzeit und Vertretung (§3, §5, §6.3). Nur mit Timons OK füllen; null = nicht anzeigen.
     antwortzeit: "Wir melden uns in der Regel am selben Werktag."
     vertretung: "Wenn einer von uns im Urlaub oder krank ist, übernimmt der andere." */
  antwortzeit: null,
  vertretung: null,

  /* ---- Satz im FAQ „Wie unabhängig ist Ihre Finanzierungsberatung …“ auf /finanzierungsberatung/ (Update 79 §4.2). Bleibt null (unsichtbar),
     bis Timon Frage 4 der Nachricht beantwortet hat („kann jemand eure Finanzierungsberatung nutzen, ohne über euch zu kaufen?“).
     Text laut Jesu: „Ob Sie über uns kaufen oder verkaufen, ist davon getrennt: Sie können unsere Finanzierungsberatung ohne einen Kauf über uns nutzen und umgekehrt.“
     Weicht Timons Antwort ab, schreibt Jesu den Satz neu. Zum Freischalten den Text hier eintragen. */
  unabhaengigkeitSatz: null,

  /* ---- Manuelle Referenzen (§1): Liste aus Timons und Lennarts Objekten ohne Namen und Adressen. Jede Referenz:
     { id: "ref-2025-01", leistung: "Verkauf" | "Vermietung" | "Finanzierung", gebiet: "/standorte/leipzig/" (Adresse der Gebietsseite, auch die übergeordnete passt) | null,
       ort: "Leipzig", objektart: "Eigentumswohnung", groesse: "62 m²" | "Finanzierungssumme 280.000 €" | null,
       dauer: "7 Wochen" | null, ergebnis: "Verkauft nach 7 Wochen, über Angebotspreis", jahr: 2025, fall: "slug-des-falls" | null, bild: null }
     preis wird nur gezeigt, wenn Timon es erlaubt: preis: "412.000 €", preisFreigegeben: true. */
  referenzen: [],

  /* ---- Fallgeschichten (§1.2) unter /referenzen/<slug>/. Jede:
     { slug: "holding-darlehen", titel: "…", ort: "Berlin", leistung: "Finanzierung", jahr: 2025,
       ausgangslage: "…", schwierig: "…", gemacht: "…", ergebnis: "…", zitat: { text: "…", name: "…" } | null,
       freigabe: true }
     Eine Geschichte erscheint nur mit freigabe: true. Die Texte schreibt Jesu aus Timons Sprachnachrichten. */
  faelle: [],

  /* ---- Wer übernimmt was (§5): Partner mit Namen. */
  partner: [
    { rolle: "Gutachten", name: "Gutachten.org", text: "Wertgutachten und Restnutzungsdauergutachten" },
    { rolle: "Hausverwaltung", name: "MS-Immobilienservice Schmidt", text: "Hausverwaltung in Berlin und Brandenburg" }
  ]
};

/* Update 75 §7.2: Probelauf mit Beispieldaten NUR lokal (FG_BELEGE_BEISPIEL=1). Auf Netlify wird die Variable nie gelesen, die
   Testumgebung setzt sie nicht. Die Datei scripts/belege-beispiel.json enthält erfundene Einträge und steht nur zum Prüfen der Vorlagen. */
if (process.env.FG_BELEGE_BEISPIEL === "1" && !process.env.NETLIFY) {
  const beispiel = require("../scripts/belege-beispiel.json");
  Object.assign(module.exports, beispiel);
}
