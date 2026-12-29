// Update 156 §2: Rechner auf /immobilienbewertung/mehrfamilienhaus/, Prüfwerte aus dem Brief
const test = require("node:test");
const assert = require("node:assert");
const daten = require("../_data/rechnerSeiten.js");

test("60.480 € Jahresmiete ergeben 1.366.848 € und 1.209.600 €", () => {
  const html = (daten.mietshauswert.hauptHtml + daten.mietshauswert.ergebnisHtml).replace(/&nbsp;|\u00a0|\u202f/g, " ");
  assert.match(html, /1\.366\.848 €/);
  assert.match(html, /1\.209\.600 €/);
  assert.ok(!daten.liste.some((r) => r.slug === "mietshauswert"), "keine eigene Seite unter /rechner/");
});
