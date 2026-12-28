// Update 133 A: Links im Fließtext zu Seiten, die zu wenige Verweise aus passenden Texten haben. Der Text selbst bleibt unverändert,
// nur ein vorhandenes Wort wird zum Link (Transform „textlinks“ in .eleventy.js). Regeln:
//  - Reihenfolge = Vorrang: die schwächsten Ziele zuerst. Je Seite höchstens `hoechstens` neue Links, je Absatz einer, je Ziel einer.
//  - Kein Link im ersten Absatz, in Kästen, Tabellen, Formularen, Bewertungen und Quellen. Kein Link auf eine Seite, die es nicht gibt
//    oder die schon verlinkt ist (Entwürfe fallen dadurch von selbst weg).
//  - `auf` begrenzt eine Regel auf Seiten, deren Adresse so beginnt.
const W = (s) => new RegExp(`(?<![\\p{L}\\d-])(?:${s})(?![\\p{L}\\d]|-\\p{L})`, "u");
const TEXTE = ["/lexikon/", "/blog/"];
const LEISTUNG = ["/kaufen", "/verkaufen", "/kapitalanlage", "/ankaufsberatung", "/mehrfamilienhaus", "/finanzierungsberatung", "/betreuung-nach-dem-kauf", "/rechner/"];
const regel = (ziel, muster, auf) => ({ ziel, re: W(muster), auf: auf || [...TEXTE, ...LEISTUNG] });
// Verkaufslagen und Jahresübersicht gehen einzeln online (Update 139): Regeln nur für Seiten, die es in diesem Stand gibt.
const da = require("../scripts/seiten-da.js");
module.exports = {
  hoechstens: { standard: 4, "/blog/immobilienpreise-berlin-umland-2026/": 14 },
  regeln: [
    // Update 127 §6.4: Lexikoneinträge mit weniger als drei Links im Fließtext, die schwächsten zuerst
    regel("/lexikon/capex/", "große Reparaturen|größere Investitionen", TEXTE.concat("/verkaufen/")),
    regel("/lexikon/flurstueck/", "Flurstücke?s?|Flurstücken", TEXTE),
    regel("/lexikon/kapitalisierungszins/", "Kapitalisierungszins", TEXTE),
    regel("/lexikon/baunebenkosten/", "Baunebenkosten|Baukosten", TEXTE),
    regel("/lexikon/prolongation/", "Prolongation", TEXTE),
    regel("/lexikon/gebaeudeanteil/", "Gebäudeanteils?", TEXTE),
    regel("/lexikon/nebenkostenabrechnung/", "Nebenkostenabrechnung(?:en)?|Betriebskostenabrechnung(?:en)?", TEXTE),
    regel("/lexikon/bereitstellungszins/", "Bereitstellungszins(?:en)?", [...TEXTE, "/standorte/teltow/"]),
    regel("/lexikon/wertsteigerung/", "Wertsteigerung(?:en)?|Wertzuwachs", [...TEXTE, "/verkaufen/"]),
    regel("/lexikon/fremdkapitalhebel/", "Fremdkapitalhebel|Hebel", ["/blog/"]),
    regel("/lexikon/ausfallwagnis/", "Mietausfallwagnis|Mietausfall", ["/lexikon/leerstand/", "/lexikon/dscr/", "/lexikon/bruttomietrendite/", "/lexikon/verwaltungskosten/"]),
    regel("/lexikon/debt-service/", "Kapitaldienst", ["/lexikon/dscr/", "/lexikon/zinsdeckungsgrad/", "/blog/dscr", "/blog/zinsaenderungsstress"]),
    regel("/lexikon/grundsteuer/", "Grundsteuer", ["/lexikon/hausgeld/", "/lexikon/nebenkostenabrechnung/", "/lexikon/betriebskosten/"]),
    regel("/lexikon/umwandlung/", "Umwandlung|Aufteilung", ["/lexikon/abgeschlossenheitsbescheinigung/", "/verkaufen/vermietete-wohnung/"]),
    regel("/lexikon/verwaltungskosten/", "Verwaltungskosten", ["/lexikon/sondereigentumsverwaltung/", "/lexikon/bewirtschaftungskosten/", "/lexikon/mietrendite/"]),
    regel("/lexikon/weg/", "Eigentümergemeinschaft|Wohnungseigentümergemeinschaft", ["/lexikon/instandhaltungsstau/", "/lexikon/hausgeld/", "/lexikon/wirtschaftsplan/"]),
    regel("/lexikon/mietrendite/", "Mietrenditen?", TEXTE.concat("/standorte/")),
    // Update 133 A: Artikel mit weniger als acht Links (greifen erst, wenn der Artikel erschienen ist)
    regel("/blog/immobilienbewertung-leipzig/", "kostenlose[nr]? (?:Bewertung|Wertermittlung|Immobilienbewertung)|Wertermittlung|Bewertung", ["/standorte/leipzig"]),
    regel("/blog/immobilienbewertung-leipzig/", "Leipzig", ["/immobilienbewertung", "/verkaufen/"]),
    regel("/blog/mieter-auswaehlen-berlin/", "Mieterauswahl|Selbstauskunft|Bonitätsprüfung|Auswahl (?:der|des) Mieters?|Bonität", ["/lexikon/leerstand/", "/lexikon/ausfallwagnis/", "/lexikon/bonitaet/", "/vermieten", "/standorte/berlin/", "/standorte/potsdam/", "/blog/miete-", "/mieten", "/verkaufen/oder-vermieten/"]),
    regel("/blog/unterlagen-hausverkauf/", "(?:vollständige[nr]? |fehlende[nr]? |nötigen? )?Unterlagen", ["/verkaufen/", "/lexikon/grundbuch/", "/lexikon/wertsteigerung/", "/lexikon/baulast/", "/standorte/teltow-flaeming/", "/standorte/oranienburg/", "/standorte/oder-spree/"]),
    regel("/blog/miete-neuvermietung-berlin/", "Neuvermietung|neue[nr]? Miete|Mieterwechsel", ["/lexikon/mietspiegel/", "/lexikon/mietpreisbremse/", "/lexikon/kappungsgrenze/", "/lexikon/leerstand/", "/lexikon/staffelmiete/", "/lexikon/indexmiete/", "/standorte/berlin/", "/vermieten", "/verkaufen/"]),
    regel("/blog/dscr-verstehen/", "DSCR|Kapitaldienstdeckung(?:sgrad)?|Schuldendienstdeckung(?:sgrad)?"),
    regel("/blog/restnutzungsdauergutachten-erklaert/", "Restnutzungsdauergutachten|(?:kürzere |kürzeren |tatsächliche |tatsächlichen )?Restnutzungsdauer"),
    regel("/blog/tilgung-oder-sondertilgung/", "Sondertilgung(?:en)?"),
    regel("/blog/steuerlicher-gewinn-und-echter-cashflow/", "steuerliche[rn]? Gewinn|zu versteuernde[rn]? (?:Gewinn|Überschuss)|Abschreibung|AfA", [...TEXTE, ...LEISTUNG]),
    regel("/blog/wie-berechnet-man-die-eigenkapitalrendite/", "Eigenkapitalrendite|Rendite auf (?:das|Ihr) Eigenkapital"),
    regel("/blog/anschlussfinanzierung-planen/", "Anschlussfinanzierung"),
    regel("/blog/bauzinsen-aktuell/", "(?:aktuelle[nr]? )?Bauzins(?:en)?|Zinsniveau"),
    regel("/blog/annuitaetendarlehen-erklaert/", "Annuitätendarlehen|gleichbleibende[rn]? Rate"),
    regel("/blog/due-diligence-und-spekulationsfrist/", "Spekulationsfrist|innerhalb von zehn Jahren", [...TEXTE, "/verkaufen", "/kapitalanlage"]),
    regel("/blog/woran-orientiert-sich-der-bauzins/", "Pfandbriefe[n]?|Bundesanleihen?|Leitzins"),
    regel("/blog/zinsaenderungsstress-testen/", "Zinsänderung(?:srisiko)?|höhere[rmn]? Zins", ["/lexikon/annuitaet/", "/lexikon/zins/", "/lexikon/zinsbindung/", "/blog/annuitaetendarlehen", "/blog/anschlussfinanzierung", "/blog/zinsbindung"]),
    regel("/rechner/monatsrate/", "Monatsrate|monatliche Rate"),
    regel("/rechner/anschlussfinanzierung/", "Restschuld", ["/blog/", "/finanzierungsberatung"]),
    regel("/blog/vom-rechner-zum-bankgespraech/", "Finanzierungszusage|Finanzierungsbestätigung|Gespräch mit der Bank|Bank prüft", ["/blog/", "/lexikon/", "/kaufen", "/verkaufen", "/mehrfamilienhaus", "/rechner/", "/kapitalanlage", "/finanzierungsberatung"]),
    regel("/blog/eigenkapital-optimal-einsetzen/", "Eigenkapital", ["/lexikon/eigenkapital/", "/lexikon/beleihungsauslauf/", "/lexikon/bonitaet/", "/lexikon/kaufnebenkosten/", "/lexikon/fremdkapitalhebel/", "/finanzierungsberatung", "/kaufen"]),
    regel("/blog/aenderungen-immobilien/", "Heizungstausch|Gebäudeenergiegesetz|Energieausweis(?:es)?", ["/vermieten", "/verkaufen/", "/mehrfamilienhaus", "/standorte/"]),
    ...[
      ["berlin/charlottenburg-wilmersdorf", "Charlottenburg-Wilmersdorf|Charlottenburg|Wilmersdorf"], ["berlin/tempelhof-schoeneberg", "Tempelhof-Schöneberg|Schöneberg|Tempelhof"],
      ["berlin/pankow", "Pankow|Prenzlauer Berg"], ["berlin/steglitz-zehlendorf", "Steglitz-Zehlendorf|Zehlendorf|Steglitz"],
      ["teltow-flaeming", "Teltow-Fläming"], ["potsdam-mittelmark", "Potsdam-Mittelmark"], ["oder-spree", "Oder-Spree"], ["dahme-spreewald", "Dahme-Spreewald"],
      ["maerkisch-oderland", "Märkisch-Oderland"], ["havelland", "Havelland"], ["oberhavel", "Oberhavel"], ["barnim", "Barnim"],
      ["koenigs-wusterhausen", "Königs Wusterhausen"], ["eberswalde", "Eberswalde"], ["oranienburg", "Oranienburg"], ["falkensee", "Falkensee"],
      ["bernau", "Bernau bei Berlin|Bernau"], ["erkner", "Erkner"], ["potsdam", "Potsdam"], ["teltow", "Teltow|Kleinmachnow"], ["leipzig", "Leipzig"], ["dresden", "Dresden"]
    ].map(([z, m]) => regel(`/standorte/${z}/`, m, [...TEXTE, ...LEISTUNG, "/standorte/", "/bodenrichtwert/", "/mieten", "/ueber-uns"])).map((r) => (
      // Bernau steht in vielen Beispielen, ein paar Links reichen. Zehlendorf bei Oranienburg ist ein anderer Ort, Leipzig in Berlin nur Straßenname.
      r.ziel === "/standorte/bernau/" ? { ...r, auf: ["/lexikon/mietpreisbremse/", "/lexikon/mietspiegel/", "/lexikon/mietrendite/", "/blog/", "/bodenrichtwert/"] }
        : r.ziel === "/standorte/berlin/steglitz-zehlendorf/" ? { ...r, nicht: ["/standorte/oranienburg/"] }
          : r.ziel === "/standorte/leipzig/" ? { ...r, nicht: ["/standorte/berlin/"] } : r)),
    regel("/verkaufen/geerbte-immobilie/", "geerbte(?:s|n|r)? (?:Haus|Häuser|Immobilien?|Wohnung)|Erbengemeinschaft", [...TEXTE, "/verkaufen", "/immobilienbewertung", "/standorte/"]),
    regel("/verkaufen/scheidung/", "(?:bei|nach) (?:einer |der )?(?:Scheidung|Trennung)", [...TEXTE, "/verkaufen", "/immobilienbewertung", "/standorte/"]),
    regel("/verkaufen/vermietete-wohnung/", "vermietete[nr]? (?:Eigentumswohnung|Wohnung)", ["/blog/", "/standorte/", "/verkaufen", "/kapitalanlage", "/immobilienbewertung"]),
    regel("/verkaufen/grundstueck/", "unbebaute[ns]? Grundstücke?|Baugrundstücke?", [...TEXTE, "/standorte/", "/bodenrichtwert/", "/immobilienbewertung", "/verkaufen"]),
    regel("/verkaufen/haus-mit-kredit/", "Restschuld", ["/verkaufen", "/immobilienbewertung"]),
    regel("/immobilienbewertung/mehrfamilienhaus/", "Mehrfamilienhäusern?|Mehrfamilienhaus(?:es)?|Mietsh(?:aus|auses|äuser|äusern)", [...TEXTE, "/standorte/", "/bodenrichtwert/", "/mehrfamilienhaus", "/verkaufen"]),
    regel("/maklerprovision/", "Maklerprovision|Provision", [...TEXTE, ...LEISTUNG, "/standorte/", "/bodenrichtwert/"]),
    regel("/vermieten", "Neuvermietung|(?<!&(?:amp;)? )Vermietung|vermieten", ["/lexikon/", "/blog/", "/standorte/", "/verkaufen/", "/kapitalanlage", "/betreuung-nach-dem-kauf"])
  ].filter((r) => da(r.ziel))
};
