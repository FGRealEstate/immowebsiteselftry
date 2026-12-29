// Update 129: die Rechner unter /rechner/. Sätze, die sich ändern können, stehen nur in _data/finanzierung.json (Grunderwerbsteuer,
// Notar und Grundbuch, jeweils mit Quelle und Prüfdatum) und _data/zahlenblatt.json (Provision). Die Rechnung selbst: fg-rechner.js.
const R = require("../fg-rechner.js");
const fin = require("./finanzierung.json");
const zb = require("./zahlenblatt.json");
const prov = Number(zb.provision.replace(",", "."));
const g = fin.grunderwerbsteuer;
const saetze = { ...Object.fromEntries(Object.entries(g).map(([k, v]) => [k, { land: v.land, satz: v.satz }])), notar: fin.vorgaben.notar_grundbuch_prozent, provision: prov };
const euro = (name, label, wert, hilfe) => ({ name, label, wert, art: "euro", hilfe });
const pct = (name, label, wert, hilfe) => ({ name, label, wert, art: "prozent", hilfe });
const wahl = (name, label, wert, optionen, hilfe) => ({ name, label, wert, art: "wahl", optionen, hilfe });
const janein = [["ja", "ja"], ["nein", "nein"]];
const land = wahl("land", "Bundesland", "berlin", [["berlin", "Berlin"], ["brandenburg", "Brandenburg"], ["sachsen", "Sachsen"]]);
const mitProvision = wahl("provision", "Mit Maklerprovision?", "ja", janein);
const steuerQuellen = ["berlin", "brandenburg", "sachsen"].map((k) => ({ text: `Grunderwerbsteuer ${g[k].land}, ${R.prozent(g[k].satz)}, gilt seit ${g[k].seit.split("-").reverse().join(".")}`, url: g[k].url, stand: "2026-12-26" }));
const notarQuelle = { text: "Notar und Grundbuch: etwa 2 % sind unser Erfahrungswert, die genauen Gebühren stehen im Gerichts- und Notarkostengesetz", url: "https://www.gesetze-im-internet.de/gnotkg/", stand: "2026-12-26" };
const provQuelle = { text: `Maklerprovision: ${zb.provision} % je Seite bei Fischer & Geserich für Wohnungen und Einfamilienhäuser, Teilung nach § 656c BGB`, url: "https://www.gesetze-im-internet.de/bgb/__656c.html", stand: "2026-12-26" };
const zinsQuelle = { text: "Zins und Tilgung sind Beispielwerte. Die aktuellen Durchschnitte der Banken stehen unter Bauzinsen aktuell", url: "/blog/bauzinsen-aktuell/", stand: "2026-12-26" };

const liste = [
  {
    slug: "verkaufserloes", punkte: ["Im Beispiel bleiben von 500.000 € Verkaufspreis nach Restschuld und Provision 302.150 €.", "Zahlen Sie das Darlehen während der Zinsbindung zurück, kann die Bank eine Entschädigung verlangen.", "Verkaufen Sie innerhalb von zehn Jahren nach dem Kauf, kann der Gewinn steuerpflichtig sein."], name: "Verkaufserlös", kurz: "Was nach Restschuld, Bank und Provision übrig bleibt.", person: "lennart", gruppe: "Verkaufen",
    title: "Was bleibt nach dem Hausverkauf übrig? Rechner",
    description: "Verkaufspreis minus Restschuld, Entschädigung an die Bank und Maklerprovision: Der Rechner zeigt sofort, was Ihnen nach dem Verkauf bleibt.",
    h1: "Was bleibt nach dem Verkauf übrig?",
    erster: "Vom Verkaufspreis gehen die Restschuld, eine mögliche Entschädigung an die Bank und Ihr Anteil an der Maklerprovision ab. Was übrig bleibt, zeigt der Rechner.",
    felder: [euro("preis", "Verkaufspreis", 500000), euro("restschuld", "Restschuld", 180000), euro("vorfaelligkeit", "Vorfälligkeitsentschädigung", 0, "laut Ihrer Bank"), pct("provision", "Maklerprovision Verkäufer", prov), euro("weitere", "Weitere Kosten", 0, "zum Beispiel Unterlagen oder die Löschung der Grundschuld"), wahl("zehn", "Gekauft vor mehr als zehn Jahren?", "ja", janein), wahl("selbst", "Selbst bewohnt?", "ja", janein)],
    schritt: { satz: "Den Verkaufspreis kennen Sie noch nicht? Lennart Geserich ermittelt ihn kostenlos.", label: "Kostenlose Bewertung", href: "/immobilienbewertung/" },
    formel: "Verkaufspreis minus Restschuld minus Vorfälligkeitsentschädigung minus Maklerprovision minus weitere Kosten.",
    beispiel: "Ein Haus wird für 500.000 € verkauft, die Restschuld beträgt 180.000 €. Die Verkäuferprovision von 3,57 % sind 17.850 €. Übrig bleiben 500.000 € minus 180.000 € minus 17.850 €, also 302.150 €.",
    abschnitt: { h2: "Wann beim Verkauf Steuern anfallen können", text: "Liegen zwischen Kauf und Verkauf höchstens zehn Jahre, kann der Gewinn steuerpflichtig sein. Ausgenommen ist eine Immobilie, die Sie seit dem Kauf oder der Fertigstellung nur selbst bewohnt haben oder die Sie im Jahr des Verkaufs und in den beiden Jahren davor selbst bewohnt haben. Eine Steuer rechnet der Rechner nicht aus. Das klärt Ihr Steuerberater, am besten bevor Sie zum Notar gehen." },
    faq: [
      { q: "Wo finde ich meine Restschuld?", a: "Im letzten Jahreskontoauszug Ihrer Bank. Für den Verkauf brauchen Sie später den genauen Betrag zum Tag der Ablösung, den nennt Ihnen die Bank auf Anfrage." },
      { q: "Wann verlangt die Bank eine Vorfälligkeitsentschädigung?", a: "Wenn Sie das Darlehen während der Zinsbindung zurückzahlen. Zehn Jahre nach der vollständigen Auszahlung dürfen Sie mit einer Frist von sechs Monaten kündigen, dann fällt keine Entschädigung an. Den Betrag berechnet Ihre Bank." },
      { q: "Wann bekomme ich das Geld aus dem Verkauf?", a: "Der Notar teilt dem Käufer mit, wann der Kaufpreis fällig ist. Vorher muss unter anderem die Vormerkung für den Käufer im Grundbuch stehen und die Löschung Ihrer Grundschuld gesichert sein. Die Restschuld geht meist direkt vom Käufer an Ihre Bank." }
    ],
    quellen: [provQuelle, { text: "Verkauf innerhalb von zehn Jahren: § 23 Einkommensteuergesetz", url: "https://www.gesetze-im-internet.de/estg/__23.html", stand: "2026-12-26" }, { text: "Kündigung nach zehn Jahren: § 489 Bürgerliches Gesetzbuch", url: "https://www.gesetze-im-internet.de/bgb/__489.html", stand: "2026-12-26" }]
  },
  {
    slug: "kaufnebenkosten", punkte: ["Bei 400.000 € Kaufpreis kommen in Berlin mit Maklerprovision rund 46.000 € dazu.", "Die Grunderwerbsteuer beträgt in Berlin 6 %, in Brandenburg 6,5 % und in Sachsen 5,5 %.", "Ohne Maklerprovision bleiben Grunderwerbsteuer, Notar und Grundbuch."], name: "Kaufnebenkosten", kurz: "Steuer, Notar und Provision für Berlin, Brandenburg und Sachsen.", person: "timon", gruppe: "Kaufen",
    title: "Kaufnebenkosten-Rechner für Berlin und Brandenburg",
    description: "Grunderwerbsteuer, Notar, Grundbuch und Maklerprovision für Berlin, Brandenburg und Sachsen berechnen, mit Quelle für jeden Satz.",
    h1: "Kaufnebenkosten in Berlin, Brandenburg und Sachsen berechnen",
    erster: "Zum Kaufpreis kommen Grunderwerbsteuer, Notar, Grundbuch und meist eine Maklerprovision. Bei 400.000 € sind das in Berlin rund 46.000 €. Der Rechner zeigt die Summe für Ihren Preis und Ihr Bundesland.",
    felder: [euro("preis", "Kaufpreis", 400000), land, mitProvision],
    schritt: { satz: "Wie viel davon können Sie finanzieren? Timon Fischer rechnet es mit Ihnen durch.", label: "Finanzierung anfragen", href: "/finanzierungsberatung#anfrage" },
    formel: "Kaufpreis mal Grunderwerbsteuer, dazu Kaufpreis mal 2 % für Notar und Grundbuch, dazu Kaufpreis mal 3,57 % Provision.",
    beispiel: "Eine Wohnung in Berlin kostet 400.000 €. Dazu kommen 24.000 € Grunderwerbsteuer (6 %), etwa 8.000 € für Notar und Grundbuch und 14.280 € Provision. Zusammen sind das 46.280 €. In Brandenburg wären es 48.280 €, in Sachsen 44.280 €.",
    faq: [
      { q: "Wie hoch ist die Grunderwerbsteuer in Berlin und Brandenburg?", a: "In Berlin 6 Prozent, in Brandenburg 6,5 Prozent. In Sachsen sind es 5,5 Prozent. Gerechnet wird vom Kaufpreis, den der Notar beurkundet." },
      { q: "Kann ich die Kaufnebenkosten mitfinanzieren?", a: "Manche Banken machen das, oft zu einem höheren Zins. Die meisten erwarten, dass Sie die Nebenkosten aus eigenem Geld zahlen. Timon Fischer prüft, was bei Ihnen möglich ist." },
      { q: "Gilt die Provision von 3,57 Prozent immer?", a: "Sie gilt bei uns für Wohnungen und Einfamilienhäuser und zwar für beide Seiten gleich. Bei Mehrfamilienhäusern und Grundstücken zahlt meist der Käufer allein. Die Höhe steht im Angebot und im Maklervertrag." }
    ],
    quellen: [...steuerQuellen, notarQuelle, provQuelle]
  },
  {
    slug: "monatsrate", punkte: ["180.000 € Darlehen mit 4 % Zins und 2 % Tilgung ergeben 900 € im Monat.", "Nach zehn Jahren sind davon noch 135.825 € offen.", "Mit jeder Rate wird der Anteil der Zinsen kleiner und der Anteil der Tilgung größer."], name: "Monatsrate und Restschuld", kurz: "Rate, Restschuld und Verlauf je Jahr.", person: "timon", gruppe: "Finanzieren",
    title: "Monatsrate berechnen: Rate und Restschuld der Finanzierung",
    description: "Darlehen, Zins und Tilgung eingeben und sofort Monatsrate, Restschuld und den Verlauf für jedes Jahr sehen. Ohne Anmeldung.",
    h1: "Monatsrate und Restschuld berechnen",
    erster: "Aus Darlehen, Zins und Tilgung ergibt sich Ihre Rate. Der Rechner zeigt sie sofort und dazu, wie viel Sie der Bank am Ende der Zinsbindung noch schulden.",
    felder: [euro("darlehen", "Darlehen", 180000), pct("zins", "Zins im Jahr", 4), pct("tilgung", "Tilgung im ersten Jahr", 2), { name: "jahre", label: "Zinsbindung", wert: 10, art: "jahre" }],
    schritt: { satz: "Welchen Zins bekommen Sie wirklich? Timon Fischer vergleicht die Banken für Sie.", label: "Finanzierung anfragen", href: "/finanzierungsberatung#anfrage" },
    formel: "Darlehen mal Zins plus Tilgung, geteilt durch zwölf. Für die Restschuld wird jeden Monat der Zins auf die verbliebene Schuld gerechnet, der Rest der Rate tilgt.",
    beispiel: "180.000 € Darlehen, 4 % Zins und 2 % Tilgung sind 6 % im Jahr, also 10.800 €. Geteilt durch zwölf ergibt das eine Rate von 900 €. Nach zehn Jahren sind noch 135.825 € offen.",
    faq: [
      { q: "Warum steigt der Anteil der Tilgung jedes Jahr?", a: "Die Rate bleibt gleich, die Schuld wird aber kleiner. Damit fallen weniger Zinsen an und ein größerer Teil der Rate zahlt das Darlehen zurück." },
      { q: "Was passiert nach der Zinsbindung?", a: "Für die Restschuld brauchen Sie eine neue Vereinbarung, die Anschlussfinanzierung. Der neue Zins kann höher oder niedriger sein. Deshalb lohnt es sich, früh zu vergleichen." },
      { q: "Wie viel Tilgung ist sinnvoll?", a: "Das hängt davon ab, was Sie im Monat sicher zahlen können und wann das Haus bezahlt sein soll. Verändern Sie die Tilgung im Rechner und sehen Sie auf die Restschuld. Timon Fischer rechnet es mit Ihren Zahlen durch." }
    ],
    weiter: { satz: "Wie ein Annuitätendarlehen aufgebaut ist, steht im Artikel", label: "Annuitätendarlehen erklärt", href: "/blog/annuitaetendarlehen-erklaert/" },
    quellen: [zinsQuelle]
  },
  {
    slug: "budget", punkte: ["Mit 1.500 € im Monat und 60.000 € eigenem Geld sind in Berlin höchstens 322.667 € Kaufpreis möglich.", "Die Nebenkosten gehen vom eigenen Geld ab und senken deshalb den Kaufpreis.", "Beim eigenen Haus kommen Heizung, Wasser, Versicherung und Grundsteuer zur Rate dazu."], name: "Budget", kurz: "Welcher Kaufpreis zu Ihrer Rate passt.", person: "timon", gruppe: "Kaufen",
    title: "Wie viel Haus kann ich mir leisten? Rechner",
    description: "Aus Ihrer Monatsrate und Ihrem eigenen Geld wird der höchste Kaufpreis, mit Nebenkosten für Berlin, Brandenburg oder Sachsen.",
    h1: "Wie viel Haus kann ich mir leisten?",
    erster: "Aus der Rate, die Sie im Monat zahlen können, ergibt sich ein Darlehen. Zusammen mit Ihrem eigenen Geld und nach Abzug der Nebenkosten bleibt der höchste Kaufpreis.",
    felder: [euro("rate", "Rate, die Sie zahlen können", 1500), euro("eigenkapital", "Eigenes Geld", 60000), pct("zins", "Zins im Jahr", 4), pct("tilgung", "Tilgung im ersten Jahr", 2), land, mitProvision],
    schritt: { satz: "Wie viel gibt Ihnen die Bank wirklich? Timon Fischer rechnet es mit Ihren Zahlen durch.", label: "Finanzierung anfragen", href: "/finanzierungsberatung#anfrage" },
    formel: "Rate mal zwölf, geteilt durch Zins plus Tilgung, ergibt das Darlehen. Darlehen plus eigenes Geld, geteilt durch eins plus Nebenkosten, ergibt den Kaufpreis.",
    beispiel: "Bei 1.500 € im Monat, 4 % Zins und 2 % Tilgung sind 300.000 € Darlehen möglich. Mit 60.000 € eigenem Geld stehen 360.000 € bereit. In Berlin gehen davon 11,57 % Nebenkosten ab, der Kaufpreis darf also höchstens 322.667 € betragen.",
    faq: [
      { q: "Welche Rate kann ich mir leisten?", a: "Rechnen Sie Ihre Einnahmen im Monat gegen alle festen Ausgaben und lassen Sie Luft für Reparaturen und Unerwartetes. Beim eigenen Haus kommen Heizung, Wasser, Versicherung und Grundsteuer zur Rate dazu." },
      { q: "Wie viel Eigenkapital brauche ich?", a: "Gut ist, wenn Sie mindestens die Kaufnebenkosten selbst zahlen können. Mit mehr eigenem Geld wird der Zins meist günstiger. Ob es bei Ihnen auch mit weniger geht, prüft Timon Fischer." },
      { q: "Gibt mir die Bank genau diesen Betrag?", a: "Nicht unbedingt. Die Bank prüft Ihr Einkommen, Ihre anderen Kredite und den Wert der Immobilie. Der Rechner zeigt, was zu Ihrer Rate passt." }
    ],
    quellen: [zinsQuelle, ...steuerQuellen, notarQuelle, provQuelle]
  },
  {
    slug: "anschlussfinanzierung", punkte: ["150.000 € Restschuld mit 4 % Zins und 2 % Tilgung ergeben 750 € im Monat.", "Ein halber Prozentpunkt Zins verändert die Rate in diesem Beispiel um 62,50 €.", "Vergleichen Sie die Angebote etwa ein Jahr vor dem Ende der Zinsbindung."], name: "Anschlussfinanzierung", kurz: "Neue Rate nach der Zinsbindung, auch bei anderem Zins.", person: "timon", gruppe: "Finanzieren",
    title: "Anschlussfinanzierung: neue Rate berechnen",
    description: "Restschuld, neuer Zins und Tilgung eingeben: Der Rechner zeigt die neue Rate, den Unterschied zu heute und was ein halber Prozentpunkt ausmacht.",
    h1: "Anschlussfinanzierung: neue Rate berechnen",
    erster: "Endet Ihre Zinsbindung, wird die Rate für die Restschuld neu vereinbart. Der Rechner zeigt die neue Rate, den Unterschied zu heute und was ein halber Prozentpunkt mehr oder weniger ausmacht.",
    felder: [euro("restschuld", "Restschuld", 150000, "am Ende der Zinsbindung"), euro("rate", "Rate heute", 650), pct("zins", "Neuer Zins im Jahr", 4), pct("tilgung", "Neue Tilgung im ersten Jahr", 2)],
    schritt: { satz: "Timon Fischer vergleicht die Angebote, bevor Ihre Zinsbindung endet.", label: "Anschlussfinanzierung anfragen", href: "/finanzierungsberatung#anfrage" },
    formel: "Restschuld mal neuer Zins plus neue Tilgung, geteilt durch zwölf. Der Unterschied ist die neue Rate minus die Rate von heute.",
    beispiel: "150.000 € Restschuld, 4 % Zins und 2 % Tilgung ergeben 9.000 € im Jahr, also 750 € im Monat. Bei bisher 650 € sind das 100 € mehr. Mit 3,5 % Zins wären es 687,50 €, mit 4,5 % 812,50 €.",
    faq: [
      { q: "Wann sollte ich mich um die Anschlussfinanzierung kümmern?", a: "Etwa ein Jahr vor dem Ende der Zinsbindung ist ein guter Zeitpunkt. Mit einem Forward-Darlehen lässt sich der Zins auch früher sichern, dafür verlangt die Bank meist einen Aufschlag." },
      { q: "Muss ich bei meiner Bank bleiben?", a: "Nein. Am Ende der Zinsbindung können Sie die Restschuld bei einer anderen Bank finanzieren. Die Grundschuld lässt sich in der Regel abtreten, dafür fallen Gebühren an." },
      { q: "Was kann ich tun, wenn die neue Rate zu hoch ist?", a: "Sie können die Tilgung senken oder zum Ende der Zinsbindung einen Teil der Schuld aus Erspartem zahlen. Mit weniger Tilgung dauert die Rückzahlung länger und kostet mehr Zinsen." }
    ],
    weiter: { satz: "Was Sie wann tun sollten, steht im Artikel", label: "Anschlussfinanzierung 2027 planen", href: "/blog/anschlussfinanzierung-planen/" },
    quellen: [zinsQuelle]
  }
];
const start = (r) => { const w = Object.fromEntries(r.felder.map((f) => [f.name, f.wert])); return R.rechnen[r.slug](w, saetze); };
const daten = {
  saetze,
  liste: liste.map((r) => { const e = start(r); return { ...r, url: `/rechner/${r.slug}/`, felder: r.felder.map((f) => ({ ...f, text: typeof f.wert === "number" ? f.wert.toLocaleString("de-DE", { maximumFractionDigits: 2 }) : f.wert })), hauptHtml: R.haupt(e), ergebnisHtml: R.html(e), tabelleHtml: R.tabelle(e.tabelle), hatTabelle: !!e.tabelle }; }),
  // Weitere Rechner, die an ihrer Adresse bleiben
  andere: [
    { name: "Bodenwert", kurz: "Bodenrichtwert zur Adresse und Wert Ihres Grundstücks.", href: "/bodenrichtwert/", gruppe: "Verkaufen" },
    { name: "Maklerprovision", kurz: "Anteil von Käufer und Verkäufer nach Kaufpreis.", href: "/maklerprovision/#rechner", gruppe: "Verkaufen" },
    { name: "Investitionsrechner", kurz: "Cashflow, Rendite und Steuerwirkung einer vermieteten Wohnung.", href: "/investitionsrechner", gruppe: "Vermieten" },
    { name: "Investment Lab", kurz: "Mietrendite, AfA, Exit und weitere Werkzeuge für Kapitalanleger.", href: "/investment-lab", gruppe: "Vermieten" }
  ]
};
// Zugriff über den Namen: Nunjucks behält ein `set` aus einer for-Schleife nicht
daten.nach = Object.fromEntries(daten.liste.map((r) => [r.slug, r]));
// Update 127 §2: Rechner auf /lexikon/mietrendite/ mit den Zahlen aus dem Beispiel dort. Er hat keine eigene Seite unter /rechner/.
const mr = { slug: "mietrendite", name: "Mietrendite", felder: [euro("preis", "Kaufpreis", 160000), euro("miete", "Kaltmiete im Monat", 585), euro("nebenkosten", "Kaufnebenkosten", 18512, "Steuer, Notar und Provision"), euro("kosten", "Laufende Kosten im Jahr", 1210, "Verwaltung, Instandhaltung und Mietausfall")] };
const mrE = start(mr);
daten.mietrendite = { ...mr, felder: mr.felder.map((f) => ({ ...f, text: f.wert.toLocaleString("de-DE") })), hauptHtml: R.haupt(mrE), ergebnisHtml: R.html(mrE) };
// Update 156 §2: Rechner auf /immobilienbewertung/mehrfamilienhaus/, ein Feld, keine eigene Seite unter /rechner/.
const mh = { slug: "mietshauswert", name: "Mietshauswert", felder: [euro("miete", "Jahresmiete ohne Betriebskosten", 60480, "alle Nettokaltmieten eines Jahres")] };
const mhE = start(mh);
daten.mietshauswert = { ...mh, felder: mh.felder.map((f) => ({ ...f, text: f.wert.toLocaleString("de-DE") })), hauptHtml: R.haupt(mhE), ergebnisHtml: R.html(mhE) };
module.exports = daten;
