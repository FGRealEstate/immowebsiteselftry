/* Update 75 §1: Referenzen aus Propstack und Timons Liste in einer Form; Fallseiten nur mit freigabe: true. */
const test = require("node:test");
const assert = require("node:assert");

test("ohne Daten gibt es keine Referenzen und keine Fallseiten (Block und Seite bleiben unsichtbar)", () => {
  delete process.env.FG_BELEGE_BEISPIEL;
  const alle = require("../lib/referenzen.js");
  assert.strictEqual(alle([]).length, 0);
  assert.strictEqual(require("../_data/belegeFaelle.js").length, 0);
});

test("Propstack-Referenz wird in die gemeinsame Form gebracht, ohne Preis", () => {
  const alle = require("../lib/referenzen.js");
  const r = alle([{ id: 7, label: "Vermietet", sold_year: "2026", place: "Dresden", property_type: "Wohnung", living_space: "48 m²", title: "Wohnung in Dresden", url: "/angebote/x/", area: { url: "/standorte/dresden/" } }]);
  assert.strictEqual(r.length, 1);
  assert.strictEqual(r[0].leistung, "Vermietung");
  assert.strictEqual(r[0].gebietUrl, "/standorte/dresden/");
  assert.strictEqual(r[0].preis, null);
});

test("Preis aus Timons Liste erscheint nur mit preisFreigegeben", () => {
  process.env.FG_BELEGE_BEISPIEL = "0";
  const belege = require("../_data/belege.js");
  const alt = belege.referenzen;
  belege.referenzen = [
    { id: "a", leistung: "Verkauf", ort: "Leipzig", objektart: "Wohnung", preis: "400.000 €" },
    { id: "b", leistung: "Verkauf", ort: "Leipzig", objektart: "Wohnung", preis: "400.000 €", preisFreigegeben: true }
  ];
  const r = require("../lib/referenzen.js")([]);
  belege.referenzen = alt;
  assert.strictEqual(r.find((x) => x.id === "a").preis, null);
  assert.strictEqual(r.find((x) => x.id === "b").preis, "400.000 €");
});
