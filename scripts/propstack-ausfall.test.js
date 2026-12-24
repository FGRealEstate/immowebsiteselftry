// Update 118: Propstack-Abruf mit Wiederholung; bei echtem Ausfall bricht der Build ab, statt die Angebote zu verlieren.
const test = require("node:test");
const assert = require("node:assert/strict");
const { fetchJson, PropstackAusfall } = require("../_data/propstack.js");
const pausen = [0, 0, 0];
const antwort = (status, daten) => ({ ok: status < 400, status, json: async () => daten, text: async () => "" });
const folge = (...schritte) => { const f = async () => { f.n++; const s = schritte[Math.min(f.n, schritte.length) - 1]; if (s instanceof Error) throw s; return s; }; f.n = 0; return f; };

test("ein Verbindungsabbruch wird wiederholt", async () => {
    const holen = folge(new Error("fetch failed"), antwort(503), antwort(200, [1, 2]));
    assert.deepEqual(await fetchJson("x", "k", "T", { pausen, holen }), [1, 2]);
    assert.equal(holen.n, 3);
});
test("nach vier Fehlern bricht der Abruf ab", async () => {
    const holen = folge(new Error("fetch failed"));
    await assert.rejects(fetchJson("x", "k", "T", { pausen, holen }), PropstackAusfall);
    assert.equal(holen.n, 4);
});
test("404 gibt null ohne Wiederholung", async () => {
    const holen = folge(antwort(404));
    assert.equal(await fetchJson("x", "k", "T", { pausen, holen }), null);
    assert.equal(holen.n, 1);
});
