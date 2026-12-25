/**
 * Update 125 (26.12.2026): Nachlauf der Formulare im Hintergrund, siehe _shared/nachlauf.js.
 * Der Name endet auf „-background“, dadurch antwortet Netlify sofort mit 202 und die Funktion läuft danach weiter.
 * Wirft nie: Bei einem Fehler würde Netlify den ganzen Auftrag wiederholen und Einträge doppelt anlegen.
 */
const nachlauf = require("./_shared/nachlauf");
const alarm = require("./_shared/alarm");
const logsafe = require("./_shared/logsafe");
const FORMULARE = {
  "propstack-lead": require("./propstack-lead")._nachlauf,
  "propstack-search-profile": require("./propstack-search-profile")._nachlauf,
  "website-question": require("./website-question")._nachlauf,
};

exports.handler = async function (event) {
  const auftrag = nachlauf.annehmen(event);
  const lauf = auftrag && FORMULARE[auftrag.formular];
  if (!lauf) {
    console.warn("NACHLAUF ABGELEHNT");
    return { statusCode: 200, body: "" };
  }
  const { requestId, formular, kontaktId } = auftrag;
  await alarm.offen(event, { requestId, formular, kontaktId });
  try {
    const { alarmiert } = await lauf({ ...auftrag, event: { headers: auftrag.kopf || {}, blobs: event.blobs }, imHintergrund: true });
    if (!alarmiert) await alarm.erledigt(event, requestId);
    console.log("NACHLAUF FERTIG:", { requestId, formular, alarm: Boolean(alarmiert) });
  } catch (error) {
    console.error("NACHLAUF ERROR:", { requestId, formular, ...logsafe.error(error) });
    await alarm.melden(event, { requestId, formular, kontaktId, was: ["Die Verarbeitung ist unerwartet abgebrochen. Bitte Aufgabe, Objekt oder Suchprofil und die E-Mail prüfen."] });
  }
  return { statusCode: 200, body: "" };
};
