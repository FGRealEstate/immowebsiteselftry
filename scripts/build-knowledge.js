#!/usr/bin/env node
/*
 * Erzeugt fg-knowledge.js (Wissen für den F&G Assistenten) aus dem aktuellen Inhalt:
 *   - content/lexikon/*.json   → Einträge mit Link auf /lexikon/<slug>/
 *   - content/wissen/*.json    → Antworten der alten Wissensartikel. /wissen/ ist seit 22.10.2026
 *                                 offline, darum zeigt jeder Eintrag auf eine Seite, die live ist:
 *                                 den Blogartikel (laut _redirects), den passenden Lexikonbegriff
 *                                 oder die Leistungsseite zum Thema.
 *   - _data/blog.json           → die Blogartikel, die live sind.
 * Aufruf: node scripts/build-knowledge.js   (prüft jeden Link gegen die Quelldateien und bricht sonst ab)
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const read = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8"));
const LEX_WEG = new Set(require("./lexikon-weg.json").map((x) => x + ".json"));
const list = (dir) => fs.readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith(".json")).sort();

// Schlagwörter der bisherigen Datei weiterverwenden, damit der Assistent gleich gut trifft.
const previous = {};
const previousAnswer = {};
try {
  global.window = {};
  require(path.join(ROOT, "fg-knowledge.js"));
  for (const e of window.FG_SHARED_KNOWLEDGE || []) {
    previous[`${e.kind}:${e.id}`] = e.keywords;
    previousAnswer[`${e.kind}:${e.id}`] = e.answer;
  }
} catch (e) { /* erste Erzeugung */ }

function keywordsFor(kind, id, ...texts) {
  if (previous[`${kind}:${id}`]) return previous[`${kind}:${id}`];
  const words = texts.join(" ").toLowerCase().match(/[a-zäöüß0-9][a-zäöüß0-9%.\-/]{2,}/g) || [];
  return [...new Set(words)];
}

// Weiterleitungen /wissen/<slug> → Blogartikel
const redirects = {};
for (const line of fs.readFileSync(path.join(ROOT, "_redirects"), "utf8").split("\n")) {
  const m = line.match(/^\/wissen\/([a-z0-9-]+)\s+(\/blog\/[a-z0-9-]+\/)\s+301/);
  if (m) redirects[m[1]] = m[2];
}

// Alter Artikel → Lexikonbegriff, Blogartikel oder Seite, wenn es eine klar passende gibt.
const TARGET = {
  "5-afa-wann-ist-sie-moglich": "/lexikon/afa/",
  "afa-richtig-berechnen": "/lexikon/afa/",
  "annuitatendarlehen-erklart": "/lexikon/annuitaet/",
  "anschlussfinanzierung-planen": "/blog/anschlussfinanzierung-planen/",
  "bereitstellungszinsen": "/lexikon/bereitstellungszins/",
  "bodenrichtwert-richtig-lesen": "/lexikon/bodenrichtwert/",
  "brutto-vs-nettomietrendite": "/lexikon/nettomietrendite/",
  "bruttogeschossflache-vs-wohnflache": "/lexikon/wohnflaeche/",
  "capex-statt-schonrechnung": "/lexikon/capex/",
  "cashflow-verstehen": "/lexikon/cashflow/",
  "deal-screening-in-funf-minuten": "/investitionsrechner",
  "dscr-verstehen": "/lexikon/dscr/",
  "due-diligence-fur-einsteiger": "/lexikon/due-diligence/",
  "eigenkapital-optimal-einsetzen": "/lexikon/eigenkapital/",
  "ertragswertverfahren-kompakt": "/lexikon/ertragswert/",
  "exit-kosten-berucksichtigen": "/lexikon/exit/",
  "finanzierungsreserve-planen": "/blog/eigenkapital-optimal-einsetzen/",
  "gebaudeanteil-berechnen": "/lexikon/gebaeudeanteil/",
  "immobilie-ohne-eigenkapital": "/blog/immobilie-ohne-eigenkapital/",
  "indexmiete-kalkulieren": "/lexikon/indexmiete/",
  "instandhaltungsrucklage-pro-quadratmeter": "/lexikon/erhaltungsruecklage/",
  "irr-bei-immobilien": "/investment-lab",
  "kapitalwert-verstehen": "/investment-lab",
  "kaufnebenkosten-vollstandig-erfassen": "/lexikon/kaufnebenkosten/",
  "kaufpreisfaktor-richtig-einordnen": "/lexikon/kaufpreisfaktor/",
  "leerstand-richtig-bewerten": "/lexikon/leerstand/",
  "ltv-verstehen": "/lexikon/beleihungsauslauf/",
  "mietausfall-kalkulieren": "/lexikon/ausfallwagnis/",
  "mietmultiplikator-und-faktor": "/lexikon/kaufpreisfaktor/",
  "mietspiegel-richtig-nutzen": "/lexikon/mietspiegel/",
  "modernisierungsumlage": "/lexikon/modernisierung/",
  "nicht-umlagefahiges-hausgeld": "/lexikon/hausgeld/",
  "portfolio-risiko-messen": "/kapitalanlage",
  "restnutzungsgutachten-erklart": "/blog/restnutzungsdauergutachten-erklaert/",
  "sachwertverfahren-kompakt": "/lexikon/sachwert/",
  "sensitivitatsanalyse-nutzen": "/blog/zinsaenderungsstress-testen/",
  "sonderumlage-als-risiko": "/lexikon/sonderumlage/",
  "spekulationsfrist-im-uberblick": "/lexikon/spekulationsfrist/",
  "staffelmiete-kalkulieren": "/lexikon/staffelmiete/",
  "steuerlicher-gewinn-und-echter-cashflow": "/blog/steuerlicher-gewinn-und-echter-cashflow/",
  "tilgung-oder-sondertilgung": "/blog/tilgung-oder-sondertilgung/",
  "umlagefahige-betriebskosten": "/lexikon/betriebskosten/",
  "vergleichswertverfahren-kompakt": "/lexikon/verkehrswert/",
  "wann-lohnt-sich-ein-mehrfamilienhaus": "/mehrfamilienhaus",
  "weg-rucklage-verstehen": "/lexikon/erhaltungsruecklage/",
  "wertsteigerung-als-szenario": "/lexikon/wertsteigerung/",
  "wie-berechnet-man-die-eigenkapitalrendite": "/blog/wie-berechnet-man-die-eigenkapitalrendite/",
  "wohnflachenberechnung-prufen": "/lexikon/wohnflaeche/",
  "woran-orientiert-sich-der-bauzins": "/blog/zinsbindung-strategisch-waehlen/",
  "zinsanderungsstress-testen": "/blog/zinsaenderungsstress-testen/",
};
// Sonst die Leistungsseite zum Thema.
const BY_CATEGORY = {
  Finanzierung: "/finanzierungsberatung",
  Immobilienkauf: "/ankaufsberatung",
  Kapitalanlage: "/kapitalanlage",
  Marktanalysen: "/standorte/",
  Steuern: "/kapitalanlage",
  Vermietung: "/vermieten",
};

const lexSlugs = new Set(list("content/lexikon").filter((f) => !LEX_WEG.has(f)).map((f) => f.replace(/\.json$/, "")));
const blog = require("../_data/blog.js"); // Update 118: blog.json gibt es seit Update 42 nicht mehr
const blogUrls = new Set(blog.map((p) => p.url));
const PAGES = new Set(["/finanzierungsberatung", "/ankaufsberatung", "/kapitalanlage", "/standorte/",
  "/vermieten", "/mehrfamilienhaus", "/investitionsrechner", "/investment-lab", "/maklerprovision/"]);
function assertLive(url, from) {
  const lex = url.match(/^\/lexikon\/([a-z0-9-]+)\/$/);
  const ok = lex ? lexSlugs.has(lex[1]) : url.startsWith("/blog/") ? blogUrls.has(url) : PAGES.has(url);
  if (!ok) throw new Error(`${from}: Ziel ${url} ist keine Live-Seite`);
  return url;
}

const out = [];
for (const f of list("content/wissen")) {
  const a = read(`content/wissen/${f}`);
  const url = redirects[a.slug] || TARGET[a.slug] || BY_CATEGORY[a.category];
  if (!url) throw new Error(`${a.slug}: kein Ziel (Kategorie ${a.category})`);
  out.push({
    kind: "article", id: a.slug, title: a.title, category: a.category, summary: a.summary,
    // Ohne assistantAnswer (drei Artikel) bleibt die bisherige, längere Antwort stehen.
    answer: a.assistantAnswer
      ? [a.assistantAnswer, a.decisionUse && `Entscheidungsrelevant: ${a.decisionUse}`].filter(Boolean).join(" ")
      : previousAnswer[`article:${a.slug}`] || a.summary,
    url: assertLive(url, a.slug),
    keywords: keywordsFor("article", a.slug, a.title, a.summary, a.body || ""),
  });
}
for (const f of list("content/lexikon").filter((f) => !LEX_WEG.has(f))) {
  const l = read(`content/lexikon/${f}`);
  out.push({
    kind: "lexicon", id: l.slug, title: l.term, category: l.category, summary: l.definition,
    answer: l.assistantAnswer || [l.definition, l.explanation].filter(Boolean).join(" "),
    url: assertLive(`/lexikon/${l.slug}/`, l.slug),
    keywords: keywordsFor("lexicon", l.slug, l.term, l.definition, l.explanation || "", ...(l.keywords || [])),
  });
}
for (const p of blog) {
  out.push({
    kind: "blog", id: p.slug, title: p.titel, category: p.kategorie, summary: p.kurz, answer: p.kurz,
    url: assertLive(p.url, p.slug), keywords: keywordsFor("blog", p.slug, p.titel, p.kurz),
  });
}

const stale = out.filter((e) => e.url.startsWith("/wissen/"));
if (stale.length) throw new Error(`noch /wissen/-Links: ${stale.map((e) => e.id).join(", ")}`);
fs.writeFileSync(path.join(ROOT, "fg-knowledge.js"),
  "/* Automatisch erzeugt mit scripts/build-knowledge.js aus content/lexikon, content/wissen und _data/blog.json. Nicht von Hand ändern. */\n" +
  `window.FG_SHARED_KNOWLEDGE=${JSON.stringify(out)};\n`);
const count = out.reduce((c, e) => ((c[e.kind] = (c[e.kind] || 0) + 1), c), {});
console.log("fg-knowledge.js:", out.length, "Einträge", count);
