const test = require("node:test");
const assert = require("node:assert");
const s = require("../netlify/functions/_shared/sprache");
const b = require("../netlify/functions/_shared/bestaetigung");
const EN = { "Sprache der Anfrage": "Englisch", "Bevorzugte Sprache": "Englisch" };

test("Sprachzeile nur bei Sprachseiten", () => {
  assert.equal(s.zeile({}), "");
  assert.equal(s.zeile(undefined), "");
  assert.equal(s.zeile({ "Sprache der Anfrage": "http://x" }), "");
  assert.equal(s.zeile(EN), "Sprache des Kunden: Englisch");
  assert.equal(s.zeile({ ...EN, "Bevorzugte Sprache": "Deutsch" }), "Sprache des Kunden: Englisch, Antwort gern auf Deutsch");
  assert.equal(s.zeile({ ...EN, "Bevorzugte Sprache": "Quatsch" }), "Sprache des Kunden: Englisch");
});

test("Ohne Übersetzungsdienst geht nichts nach außen und die Mail bleibt beim Original", async () => {
  const r = await s.uebersetzen("Hello", EN);
  assert.equal(r.grund, "aus");
  assert.equal(s.einsetzen("a", r), "a");
  assert.equal((await s.uebersetzen("Hallo", {}, () => assert.fail("deutsch"))).grund, "nichts");
});

test("Mit Dienst: nur der Nachrichtentext, Übersetzung unter der Nachricht, Fehler halten nichts auf", async () => {
  const ok = await s.uebersetzen("Hello", EN, async (t) => { assert.equal(t, "Hello"); return "Hallo"; });
  assert.equal(s.einsetzen("Nachricht:\nHello\n\nMarketing-Quelle:\nx", ok), "Nachricht:\nHello\n\nAutomatische Übersetzung:\nHallo\n\nMarketing-Quelle:\nx");
  assert.equal((await s.uebersetzen("Hello", EN, async () => { throw new Error("weg"); })).grund, "Error");
  assert.equal((await s.uebersetzen("Hello", EN, async () => "")).grund, "leer");
  assert.match(s.einsetzen("a", { grund: "Error" }), /nicht verfügbar/);
  assert.equal(s.einsetzen("a", { grund: "nichts" }), "a");
});

test("Bestätigung auf Englisch, Deutsch unverändert, aus ohne Variable", async () => {
  const m = b.mail({ art: "finanzierung", name: "Test Person", gebiet: null, nachricht: "Hello", sprache: "Englisch" });
  assert.equal(m.subject, "Your enquiry at Fischer & Geserich");
  assert.match(m.text, /Dear Test Person,\n\nthank you for your message\. Timon Fischer will get back to you personally\./);
  assert.doesNotMatch(m.text.split("--")[0], /Guten Tag|Ihre|Freundliche/);
  assert.match(b.mail({ art: "kontakt", name: "", gebiet: null, sprache: "" }).text, /^Guten Tag,/);
  assert.equal((await b.senden(() => assert.fail(), "a@b.de", { art: "kontakt", sprache: "Englisch" }, {})).skipped, true);
});
