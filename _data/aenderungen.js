// Update 130 §1 (26.12.2026): /blog/aenderungen-immobilien/. Jede Zeile am 26.12.2026 an der verlinkten Quelle geprüft.
// Wenn etwas entschieden ist: Zeile und Abschnitt ändern und `aktualisiert` auf den Tag setzen (sonst bleibt es leer).
// Im Herbst 2027 zieht die Seite unter derselben Adresse auf 2028 um.
const Q = {
  gmodg: "https://www.recht.bund.de/bgbl/1/2026/226/VO.html",
  heizkosten: "https://www.gesetze-im-internet.de/heizkostenv/__5.html",
  heizkosten12: "https://www.gesetze-im-internet.de/heizkostenv/__12.html",
  kfw: "https://www.kfw.de/inlandsfoerderung/Privatpersonen/Bestehende-Immobilie/F%C3%B6rderprodukte/Heizungsf%C3%B6rderung-f%C3%BCr-Privatpersonen-Wohngeb%C3%A4ude-(458)/",
  bundestag: "https://www.bundestag.de/dokumente/textarchiv/2026/kw51-de-mietrecht-1245302",
  ausschuss: "https://dserver.bundestag.de/btd/21/099/2109936.pdf",
  boden: "https://www.gesetze-im-internet.de/bbaug/__196.html",
  berlin: "https://www.berlin.de/gutachterausschuss/marktinformationen/bodenrichtwerte/"
};
module.exports = {
  jahr: 2027,
  geprueft: "2026-12-29",
  aktualisiert: "",
  Q,
  zeilen: [
    { ab: "bis 31.12.2026", was: "Zähler für Heizung und Warmwasser müssen aus der Ferne ablesbar sein", wer: "Vermieter, Eigentümergemeinschaften", stand: "gilt", quelle: "HeizkostenV § 5", url: Q.heizkosten },
    { ab: "01.01.2027", was: "Energieausweis auch bei Verlängerung eines Mietvertrags", wer: "Vermieter", stand: "beschlossen", quelle: "GModG § 80", url: Q.gmodg },
    { ab: "01.01.2027", was: "Ausnahme für Baudenkmäler beim Energieausweis entfällt", wer: "Eigentümer, Verkäufer", stand: "beschlossen", quelle: "GModG § 79", url: Q.gmodg },
    { ab: "01.01.2027", was: "Neuer Verbrauchsausweis nur noch für reine Wohngebäude", wer: "Eigentümer von Wohn- und Geschäftshäusern", stand: "beschlossen", quelle: "GModG § 82", url: Q.gmodg },
    // Update nach Jesu 29.12.: § 80 Abs. 3 verlangt den Bedarfsausweis ab 2027 nur noch für Nichtwohngebäude, § 82 Abs. 1 erfasst den Verbrauch über zwei Jahre.
    { ab: "01.01.2027", was: "Verbrauchsausweis auch für kleine, ältere Wohnhäuser möglich", wer: "Eigentümer, Verkäufer", stand: "beschlossen", quelle: "GModG §§ 80, 82", url: Q.gmodg },
    { ab: "01.02.2027", was: "Bonus für den schnellen Heizungstausch sinkt von 16 auf 12 Prozent, förderfähig sind höchstens 27.250 statt 28.000 €", wer: "Eigentümer, die selbst im Haus wohnen", stand: "beschlossen", quelle: "KfW 458", url: Q.kfw },
    { ab: "01.08.2027", was: "Bonus sinkt auf 8 Prozent, förderfähig sind höchstens 26.500 €", wer: "Eigentümer, die selbst im Haus wohnen", stand: "beschlossen", quelle: "KfW 458", url: Q.kfw },
    { ab: "Frühjahr 2027", was: "Neue Bodenrichtwerte zum 1. Januar 2027", wer: "alle", stand: "erwartet", quelle: "Gutachterausschuss Berlin", url: Q.berlin },
    { ab: "noch offen", was: "Mietrecht: Indexmiete, möblierte Wohnungen, Kurzzeitmiete", wer: "Vermieter", stand: "noch offen, Bundesrat entscheidet", quelle: "Bundestag", url: Q.bundestag }
  ],
  faq: [
    { q: "Brauche ich 2027 einen neuen Energieausweis?", a: "Nur, wenn Sie verkaufen, neu vermieten oder einen Mietvertrag verlängern und kein gültiger Ausweis da ist. Ein Ausweis gilt zehn Jahre, auch wenn er vor 2027 ausgestellt wurde. Wer im Haus wohnt und nichts davon vorhat, braucht keinen." },
    { q: "Gilt die Ausweispflicht 2027 auch für ein Baudenkmal?", a: "Ja. Bis Ende 2026 sind Baudenkmäler bei Verkauf und Vermietung ausgenommen. Diese Ausnahme steht ab dem 1. Januar 2027 nicht mehr im Gesetz. Ausgenommen bleiben kleine Gebäude." },
    { q: "Bis wann muss ich die Heizungsförderung beantragen, um 16 Prozent Bonus zu bekommen?", a: "Bis zum 31. Januar 2027. Für Anträge ab dem 1. Februar 2027 gelten 12 Prozent. Vor dem Antrag brauchen Sie einen Vertrag mit Ihrem Fachbetrieb, der erst mit der Zusage der KfW gilt." },
    { q: "Was ändert sich 2027 für Vermieter?", a: "Der Energieausweis wird auch bei der Verlängerung eines Mietvertrags Pflicht und Zähler für Heizung und Warmwasser müssen aus der Ferne ablesbar sein. Über neue Regeln für Indexmieten, möblierte Wohnungen und kurze Mietverträge muss der Bundesrat noch entscheiden." }
  ]
};
