// Update 118 §3 und §1.1: Bestätigungsmails und freiwillige Hausnummer
const test = require("node:test");
const assert = require("node:assert");
const b = require("../netlify/functions/_shared/bestaetigung");
const n = require("../netlify/functions/_shared/nachfrage");

test("Art je Anliegen, die Bewertung behält ihre eigene Mail", () => {
  assert.equal(b.artFuer({ anliegen: "Immobilie vermieten" }), "vermietung");
  assert.equal(b.artFuer({ anliegen: "Finanzierung" }), "finanzierung");
  assert.equal(b.artFuer({ anliegen: "Mehrfamilienhaus verkaufen" }), "mehrfamilienhaus");
  assert.equal(b.artFuer({ anliegen: "Kapitalanlage" }), "kapitalanlage");
  assert.equal(b.artFuer({ anliegen: "Gewerbeimmobilie vermieten", formType: "gewerbe" }), "kontakt");
  assert.equal(b.artFuer({ anliegen: "Kauf" }), "kontakt");
  assert.equal(b.artFuer({ anliegen: "Immobilienbewertung" }), null);
});

test("Text, Ansprechpartner und Nummer", () => {
  const m = b.mail({ art: "vermietung", name: "Test Person", gebiet: "timon", nachricht: "Zwei Zimmer." });
  assert.equal(m.subject, "Ihre Anfrage bei Fischer & Geserich");
  assert.match(m.text, /^Guten Tag Test Person,\n\nvielen Dank für Ihre Anfrage zur Vermietung\. Lennart Geserich/);
  assert.match(m.text, /1520 3083048/);
  assert.match(m.text, /Ihre Nachricht an uns:\nZwei Zimmer\./);
  assert.match(b.mail({ art: "finanzierung", name: "A B" }).text, /1523 9526826/);
  const ohne = b.mail({ art: "kontakt", name: "A B", gebiet: null, nachricht: "" }).text;
  assert.match(ohne, /Wir melden uns persönlich bei Ihnen\./);
  assert.doesNotMatch(ohne, /Ihre Nachricht an uns/);
});

test("Kauf- und Mietgesuch ohne „Wenn es eilt“ (Jesu, 23.12.2026)", () => {
  const g = b.mail({ art: "gesuch", name: "A B", gebiet: "timon", nachricht: "x" });
  assert.doesNotMatch(g.text + g.html, /eilt/);
  assert.match(b.mail({ art: "kontakt", name: "A B" }).text, /Wenn es eilt/);
});

test("Keine fremden Links und kein HTML in der Mail", () => {
  const m = b.mail({ art: "kontakt", name: "Klick http://x.ru", nachricht: "siehe www.beispiel.com" });
  assert.match(m.text, /^Guten Tag,/);
  assert.doesNotMatch(m.text, /x\.ru|beispiel\.com/);
  assert.match(b.mail({ art: "kontakt", name: "A", nachricht: "<b>x</b>" }).html, /&lt;b&gt;x/);
});

test("Aus ohne BESTAETIGUNG_FORMULARE, ein Fehler wirft nicht", async () => {
  let zahl = 0;
  const angaben = { art: "kontakt", name: "A B" };
  assert.equal((await b.senden(async () => { zahl += 1; }, "a@b.example", angaben, {})).skipped, true);
  assert.equal(zahl, 0);
  let gesendet;
  await b.senden(async (x) => { gesendet = x; return { sent: true }; }, "a@b.example", angaben, { BESTAETIGUNG_FORMULARE: "1" });
  assert.equal(gesendet.to, "a@b.example");
  assert.equal(gesendet.replyTo, "info@fg-realestate.de");
  assert.equal((await b.senden(async () => { throw new Error("x"); }, "a@b.example", angaben, { BESTAETIGUNG_FORMULARE: "1" })).sent, false);
});

test("Hausnummer: nur gefragt, wenn sie fehlt; ältere Links bleiben gültig", async () => {
  const frage = n.KATALOG.find((f) => f.key === "hausnummer");
  assert.equal(n.schritt1Angaben({}, "12a").oh, "");
  assert.equal(n.schritt1Angaben({}, "").oh, "1");
  assert.equal(n.gefragt(frage, "etw", { oh: "1" }), true);
  assert.equal(n.gefragt(frage, "etw", {}), false);
  for (const nr of ["12a", ""]) {
    const link = new URL(await n.link({ secret: "s", base: "https://x.example", contactId: "1", propertyId: "2", objectType: "Eigentumswohnung", schritt1: n.schritt1Angaben({}, nr) }));
    const daten = Object.fromEntries(link.searchParams);
    assert.equal(daten.oh, nr ? undefined : "1");
    assert.ok(await n.pruefen("s", daten));
    assert.equal(await n.pruefen("s", { ...daten, oh: nr ? "1" : "" }), null);
  }
  assert.equal(n.propstackFelder({ antworten: { hausnummer: "12 a" }, typ: "etw", s1: { oh: "1" } }).house_number ?? n.propstackFelder({ antworten: { hausnummer: "12 a" }, typ: "etw", s1: { oh: "1" } }).property?.house_number, "12 a");
  assert.equal(n.pruefeAntworten({ hausnummer: "12 a" }), "");
  assert.notEqual(n.pruefeAntworten({ hausnummer: "<script>" }), "");
});
