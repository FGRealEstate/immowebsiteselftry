// Update 120 D1: der Assistent kennt nur Seiten, die es im Build gibt, und liest Überschrift, ersten Absatz und FAQ daraus.
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), os = require("os"), path = require("path");
const { erzeuge, THEMEN } = require("./assistent-seiten");
const seite = (h1, p, faq) => `<h1>${h1}</h1><p>Von Lennart Geserich und Timon Fischer, Stand 29. Dezember 2026, fünf Minuten</p><p>${p}</p>` +
  `<script type="application/ld+json">${JSON.stringify({ "@graph": [{ "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }] })}</script>`;
function baue(dateien) {
  const aus = fs.mkdtempSync(path.join(os.tmpdir(), "fg-assistent-"));
  for (const [f, h] of Object.entries(dateien)) { fs.mkdirSync(path.dirname(path.join(aus, f)), { recursive: true }); fs.writeFileSync(path.join(aus, f), h); }
  return aus;
}
const satz = "Das ist ein erster Absatz, der lang genug ist und mit einem Punkt endet, damit er zählt.";
test("nur vorhandene Seiten, erster Absatz ohne Autorenzeile, FAQ gelesen", () => {
  const d = erzeuge(baue({ "verkaufen/steuer/index.html": seite("Steuer &amp; Verkauf", satz, [["Frage?", "Antwort."]]) }));
  assert.deepEqual(d.themen.map((t) => t.url), ["/verkaufen/steuer/"]);
  assert.equal(d.themen[0].titel, "Steuer & Verkauf");
  assert.equal(d.themen[0].antwort, satz);
  assert.deepEqual(d.themen[0].fragen, [{ q: "Frage?", a: "Antwort." }]);
  assert.deepEqual(d.sprachen, {});
});
test("Sprachseiten kommen automatisch dazu", () => {
  const d = erzeuge(baue({ "en/index.html": seite("Berlin", satz, []), "ru/voprosy/a/index.html": seite("Вопрос", satz, []) }));
  assert.deepEqual(Object.keys(d.sprachen), ["en", "ru"]);
  assert.equal(d.sprachen.ru[0].url, "/ru/voprosy/a/");
});
test("Themen: jede typische Frage trifft die richtige Seite", () => {
  const ziel = (n) => THEMEN.find(([, re]) => re.test(n))?.[0];
  for (const [frage, url] of [["ich habe ein haus geerbt", "/verkaufen/geerbte-immobilie/"], ["wir lassen uns scheiden", "/verkaufen/scheidung/"],
    ["kann ich mein grundstuck verpachten", "/vermieten"], ["haus ohne makler verkaufen", "/verkaufen/ohne-makler/"], ["vermieten sie auch gewerbeflachen", "/gewerbeimmobilien/"],
    ["wo finde ich den bodenrichtwert", "/bodenrichtwert/"], ["muss ich beim verkauf steuern zahlen", "/verkaufen/steuer/"], ["was andert sich 2027", "/blog/aenderungen-immobilien/"]])
    assert.equal(ziel(frage), url, frage);
  assert.equal(ziel("welche kaufnebenkosten fallen an"), undefined);
});
