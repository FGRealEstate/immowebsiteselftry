// Update 120 D1: der Assistent kennt nur Seiten, die es im Build gibt, und liest Überschrift, ersten Absatz und FAQ daraus.
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), os = require("os"), path = require("path");
const { erzeuge, kurz, THEMEN } = require("./assistent-seiten");
const ABSICHTEN = require("./assistent-absichten");
const glatt = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").replace(/[-'’]/g, " ").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const treffer = (l, frage) => ABSICHTEN[l].find(([, , muss, nicht]) => muss.every((r) => r.test(glatt(frage))) && !(nicht && nicht.test(glatt(frage))));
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

test("Update 141 §3: keine Antwort länger als vier Sätze, Abkürzungen und Daten beenden keinen Satz", () => {
  assert.equal(kurz("Eins. Zwei. Drei. Vier. Fünf."), "Eins. Zwei. Drei. Vier.");
  const a = "Das gilt z. B. nach § 34c GewO seit dem 1. Oktober 2026. Die Provision beträgt 3,57 Prozent. Drei. Vier.";
  assert.equal(kurz(a + " Fünf."), a);
  for (const l of ["de", "en"]) for (const [, frage, , , eigene] of ABSICHTEN[l]) if (eigene) assert.equal(kurz(eigene), eigene, frage);
});
test("Update 141 §3: Umschreibungen treffen die richtige Frage, fremde Themen treffen nichts", () => {
  for (const [l, frage, anfang] of [["de", "Mein Mieter zahlt nicht, was tun?", "mieter-zahlt-nicht"], ["de", "wie viel eigenkapital brauche ich", "eigenkapital"], ["de", "Was kostet mich eine Finanzierung bei euch?", "Wie verdient"],
    ["de", "macht ihr auch hausverwaltung für mein haus", "Übernehmen Sie auch die Hausverwaltung"], ["en", "I have a Blue Card, can I buy a flat?", "blue-card"], ["en", "Can I get a home loan during probation?", "Can I get a mortgage during my probation"]])
    assert.ok(treffer(l, frage)?.[1].startsWith(anfang), `${frage} → ${treffer(l, frage)?.[1]}`);
  for (const [l, frage] of [["de", "Darf ich als Mieter auf dem Balkon grillen?"], ["de", "bekomme ich wohngeld wenn meine miete zu hoch ist"], ["de", "Kann ich einen Autokredit über euch bekommen?"],
    ["en", "Can my landlord keep my deposit if I move out early?"], ["en", "How do I get internet installed in my new flat?"]])
    assert.equal(treffer(l, frage)?.[1], undefined, frage);
});
test("Update 141 §3: die sechs korrigierten Antworten stehen wörtlich im Assistenten", () => {
  const js = fs.readFileSync(path.join(__dirname, "../fg-assistant.js"), "utf8").replace(/\\'/g, "'");
  for (const satz of ["Mindestens die Kaufnebenkosten. In Berlin sind das mit Makler rund 11,6 Prozent des Preises, bei einer Wohnung für 400.000 € also etwa 46.000 €. Je mehr Sie darüber hinaus einbringen, desto mehr Banken kommen infrage und desto günstiger ist meist der Zins.",
    "Zählen Sie Zins und Tilgung zusammen, rechnen Sie das mal der Darlehenssumme und teilen Sie durch zwölf. Beispiel: 300.000 € mit 4,03 Prozent Zins und 2 Prozent Tilgung ergeben 1.507,50 € im Monat.",
    "In Berlin 6 Prozent Grunderwerbsteuer, rund 2 Prozent für Notar und Grundbuch und mit Makler 3,57 Prozent Provision. Bei 400.000 € sind das zusammen etwa 46.000 €. In Brandenburg beträgt die Grunderwerbsteuer 6,5 Prozent, in Sachsen 5,5 Prozent.",
    "Wenn Sie die Wohnung vermietet verkaufen möchten, sprechen Sie gern mit uns.",
    "Sie nennen uns Adresse, Größe und die bisherige Miete. Wir prüfen, welche Miete möglich ist, bereiten die Anzeige vor, führen die Besichtigungen und prüfen die Bewerber. Sie entscheiden, wer einzieht.",
    "Often, yes. Buying is possible with any permit. For the loan, many banks lend to Blue Card holders with a permanent contract and a finished probation period."]) assert.ok(js.includes(satz), satz);
});
