// Update 120 D1: Wissen des Assistenten über die neuen Seiten. Es entsteht nach dem Build aus den fertigen Seiten (_site):
// Überschrift, erster Absatz und die Fragen aus den FAQ-Daten. Eine Seite, die es in diesem Stand nicht gibt, kennt er nicht,
// und eine neue Sprache unter /en/, /ru/, /es/, /uk/ oder /fr/ kommt ohne Handarbeit dazu.
const fs = require("fs"), path = require("path");

// Adresse → woran der Assistent das Thema erkennt (normalisierter Text: klein, ohne Umlautpunkte, ß als ss), Bereich
// und bei Seiten ohne passenden ersten Absatz eine eigene Antwort aus den Texten der Seite mit eigener Überschrift.
// Die Reihenfolge zählt: das genauere Thema steht zuerst.
const THEMEN = [
  ["/en/", /auf englisch|englische seite|in englisch|english/, "fg", "Ja, die wichtigsten Seiten zu Kauf, Finanzierung und Verkauf gibt es auch auf Englisch. Sie können uns auf Englisch schreiben.", "Seiten auf Englisch"],
  ["/vermieten", /verpacht|\bpacht/, "miete", "Ja. Wir übernehmen auch die Verpachtung von Grundstücken. Lennart Geserich bespricht mit Ihnen, was möglich ist.", "Grundstück verpachten"],
  ["/gewerbeimmobilien/", /gewerbe|\bburo|\bladen(flache|lokal)?\b|werkstatt|\bhalle|logistikflache|lagerflache/, "verkaufen"],
  ["/verkaufen/geerbte-immobilie/", /geerbt|\berbe|erbschaft|erbengemeinschaft/, "verkaufen"],
  ["/verkaufen/scheidung/", /scheid(ung|en)|trennung|getrennt/, "verkaufen"],
  ["/verkaufen/vermietete-wohnung/", /vermietete[ns]? (wohnung|haus|immobilie).*verkauf|verkauf.*(vermietete|mit mieter)|verkauf.*mieter/, "verkaufen"],
  ["/verkaufen/haus-mit-kredit/", /vorfalligkeit|(laufende|mit|trotz|noch).*(kredit|darlehen|finanzierung).*verkauf|verkauf.*(laufende|mit|trotz|noch).*(kredit|darlehen)/, "verkaufen"],
  ["/verkaufen/im-alter/", /pflegeheim|im alter|wohnrecht|niessbrauch|leibrente|altersheim/, "verkaufen"],
  ["/verkaufen/an-kinder/", /(an|den|meine[nr]?|unsere[nr]?) (kind|tochter|sohn).*(verkauf|ubertrag|schenk)|verkauf.*(kinder|tochter|sohn)/, "verkaufen"],
  ["/verkaufen/ohne-makler/", /ohne makler|privat verkauf|selbst verkauf/, "verkaufen"],
  ["/verkaufen/steuer/", /spekulationssteuer|steuer.*verkauf|verkauf.*steuer|spekulationsfrist/, "verkaufen"],
  ["/verkaufen/nach-dem-notartermin/", /nach dem notar|kaufpreis.*fallig|auflassungsvormerkung.*(danach|wie)|wann.*geld.*verkauf/, "verkaufen"],
  ["/verkaufen/oder-vermieten/", /verkaufen oder vermieten|vermieten oder verkaufen/, "verkaufen"],
  ["/verkaufen/grundstueck/", /grundstuck.*verkauf|verkauf.*grundstuck/, "verkaufen"],
  ["/bodenrichtwert/", /bodenrichtwert|bodenwert|was kostet der boden/, "verkaufen"],
  ["/kaufgesuche/", /kaufgesuch|wer sucht|suchende kaufer|kaufer.*(such|vorgemerkt)/, "verkaufen"],
  ["/blog/immobilienpreise-berlin-prognose/", /prognose|preise.*(2027|entwickl|steigen|fallen|sinken)|entwicklung.*preis/, "wissen"],
  ["/blog/sanierungspflicht-hauskauf/", /sanierungspflicht|muss ich.*(sanier|damm)|pflicht.*(sanier|damm)/, "kaufen"],
  ["/blog/aenderungen-immobilien/", /\b2027\b|andert sich|neue regeln|neues gesetz/, "wissen"],
  ["/rechner/verkaufserloes/", /verkaufserlos|was bleibt.*verkauf/, "verkaufen"],
  ["/rechner/", /welche rechner|rechner (gibt|habt|haben)/, "wissen"],
];
const SPRACHEN = ["en", "ru", "es", "uk", "fr"];

const text = (h) => String(h || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, "\u00a0").replace(/&shy;|\u00ad/g, "").replace(/&quot;/g, '"')
  .replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/[ \t\r\n]+/g, " ").replace(/ ([.,;:?!])/g, "$1").trim();
const datei = (aus, url) => [path.join(aus, url, "index.html"), path.join(aus, url.replace(/\/$/, "") + ".html")].find((f) => fs.existsSync(f));

function lies(f, url) {
  const html = fs.readFileSync(f, "utf8");
  const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
  if (!h1) return null;
  const danach = html.slice(html.indexOf(h1[0]) + h1[0].length);
  // Autoren- und Standzeilen haben keinen Satzpunkt am Ende, der erste Absatz schon
  const absatz = [...danach.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].slice(0, 6).map((m) => text(m[1])).find((t) => t.length > 60 && /[.!?]$/.test(t));
  const fragen = [];
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    const lauf = (o) => {
      if (Array.isArray(o)) return o.forEach(lauf);
      if (!o || typeof o !== "object") return;
      if (o["@type"] === "Question" && o.acceptedAnswer) fragen.push({ q: text(o.name), a: text(o.acceptedAnswer.text) });
      else Object.values(o).forEach(lauf);
    };
    lauf(JSON.parse(m[1]));
  }
  return { url, titel: text(h1[1]), antwort: absatz || "", fragen };
}

function erzeuge(aus) {
  const themen = [];
  for (const [url, wenn, bereich, eigene, titel] of THEMEN) {
    const f = datei(aus, url);
    const s = f && lies(f, url);
    if (!s) continue;
    if (eigene) { s.antwort = eigene; s.titel = titel; s.fragen = []; }
    if (s.antwort) themen.push({ ...s, wenn: wenn.source, bereich });
  }
  const sprachen = {};
  for (const l of SPRACHEN) {
    const wurzel = path.join(aus, l);
    if (!fs.existsSync(wurzel)) continue;
    const seiten = fs.readdirSync(wurzel, { recursive: true }).map(String).filter((f) => /(^|\/)index\.html$/.test(f)).sort()
      .map((f) => lies(path.join(wurzel, f), `/${l}/${f.replace(/index\.html$/, "")}`)).filter((s) => s && s.antwort);
    if (seiten.length) sprachen[l] = seiten;
  }
  return { themen, sprachen };
}

module.exports = { erzeuge, THEMEN, schreibe(aus) {
  const d = erzeuge(aus);
  fs.writeFileSync(path.join(aus, "fg-seiten.js"), `/* nach dem Build erzeugt: scripts/assistent-seiten.js */\nwindow.FG_SEITEN=${JSON.stringify(d).replace(/</g, "\\u003c")};\n`);
  return d;
} };
