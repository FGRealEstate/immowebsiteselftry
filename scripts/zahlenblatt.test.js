/* Update 76 §4: F&G-eigene Zahlen stehen einmal in _data/zahlenblatt.json. Quellen enthalten nur ⟦zb.schluessel⟧, nie die Zahl selbst. */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const WURZEL = path.join(__dirname, "..");
const zb = require("../_data/zahlenblatt.json");
const dateien = execSync("git ls-files '*.njk' 'content/**/*.json' '_data/mangoTexte.js' '_data/nav.js' 'team/*.njk'", { cwd: WURZEL, encoding: "utf8" })
  .split("\n").filter(Boolean).filter((f) => !f.includes("belege"));

function lesen(f) {
  const s = fs.readFileSync(path.join(WURZEL, f), "utf8");
  // „pruefung“ in den Gebiets-JSON ist die interne Prüfliste und wird nicht ausgegeben
  if (f.startsWith("content/") && f.endsWith(".json")) { const j = JSON.parse(s); delete j.pruefung; return JSON.stringify(j); }
  return s;
}

test("keine F&G-Zahl steht als Zahl im Quelltext, nur als ⟦zb.…⟧", () => {
  const verboten = [
    [/(?<![\d.,])3,57(?!\d)/, "Provision pro Seite (zb.provision)"],
    [/(?<![\d.,])7,14(?!\d)/, "Provision Mehrfamilienhaus (zb.provisionMfh)"],
    [/rund 500 Banken/, "Zahl der Banken (zb.banken)"],
    [/über 100 (?:vorgemerkte|Interessenten|Kaufinteressenten|MFH)/, "MFH-Interessenten (zb.mfh)"],
    [/über 50 neue/, "Kapitalanlage-Interessenten (zb.kapitalanlage)"],
    [/(?<![\d.,])4 Mio\. ?€/, "Finanzierungsvolumen (zb.finanzierungMio)"]
  ];
  const funde = [];
  for (const f of dateien) {
    const s = lesen(f).replace(/\{#[\s\S]*?#\}/g, ""); // Kommentare zählen nicht
    for (const [muster, was] of verboten) if (muster.test(s)) funde.push(`${f}: ${was}`);
  }
  assert.deepStrictEqual(funde, [], "Zahl im Quelltext: ⟦zb.schluessel⟧ setzen");
});

test("jeder Schlüssel in den Quellen steht in zahlenblatt.json, und jeder Schlüssel wird benutzt", () => {
  const benutzt = new Set();
  for (const f of dateien) for (const m of lesen(f).matchAll(/⟦zb\.([A-Za-z0-9_]+)⟧/g)) benutzt.add(m[1]);
  for (const f of dateien) {
    const s = fs.readFileSync(path.join(WURZEL, f), "utf8");
    for (const m of s.matchAll(/zahlenblatt\.([A-Za-z0-9_]+)/g)) benutzt.add(m[1]);
  }
  for (const k of benutzt) assert.ok(k in zb, `Schlüssel ${k} fehlt in zahlenblatt.json`);
  for (const k of Object.keys(zb).filter((x) => !x.startsWith("_"))) assert.ok(benutzt.has(k), `Schlüssel ${k} wird nirgends benutzt`);
});

test("Ausnahmen, die den Wert nicht aus der Datei lesen, stimmen mit ihr überein (Assistent-Skript)", () => {
  const assistent = fs.readFileSync(path.join(WURZEL, "fg-assistant.js"), "utf8");
  assert.ok(assistent.includes(`name="broker" value="${zb.provision}"`), "fg-assistant.js: Standardwert der Provision weicht von zahlenblatt.json ab");
});
