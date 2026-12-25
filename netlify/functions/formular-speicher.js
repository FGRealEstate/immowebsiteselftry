/**
 * Update 125 (26.12.2026): legt Einträge der Hintergrundfunktion in Netlify Blobs ab, weil Netlify dort keinen
 * Blobs-Zugang mitgibt. Nimmt nur Aufrufe mit gültiger Signatur an (_shared/nachlauf.js) und kennt nur zwei Arten:
 *   alarm      Meldung zu einer Anfrage eintragen (wert) oder austragen (ohne wert), siehe _shared/alarm.js
 *   rueckfall  Zähler der Propstack-Rückfall-Versuche, siehe _shared/rueckfall.js
 */
const nachlauf = require("./_shared/nachlauf");
const alarm = require("./_shared/alarm");
const rueckfall = require("./_shared/rueckfall");
const logsafe = require("./_shared/logsafe");

exports.handler = async function (event) {
  const b = nachlauf.annehmen(event, process.env, "speicher");
  if (!b || !b.schluessel || !["alarm", "rueckfall"].includes(b.art)) return { statusCode: 403, body: "" };
  // Ohne Blobs-Zugang hier abbrechen, sonst riefe sich die Funktion über alarm.ablegen selbst auf
  if (!event.blobs) {
    console.error("FORMULAR-SPEICHER OHNE BLOBS");
    return { statusCode: 503, body: "" };
  }
  try {
    if (b.art === "alarm") await alarm.ablegen(event, b.schluessel, b.wert);
    else await rueckfall.zaehlen(event, b.schluessel, b.fehler);
    return { statusCode: 204, body: "" };
  } catch (error) {
    console.error("FORMULAR-SPEICHER ERROR:", { art: b.art, ...logsafe.error(error) });
    return { statusCode: 500, body: "" };
  }
};
