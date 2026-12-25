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
  // Netlify Blobs braucht neben event.blobs auch die Site-ID aus den Kopfzeilen dieses Aufrufs (sonst MissingBlobsEnvironmentError)
  const kopf = { ...(auftrag.kopf || {}) };
  for (const [k, v] of Object.entries(event.headers || {})) if (/^x-nf-(site|deploy)-id$/i.test(k)) kopf[k.toLowerCase()] = v;
  await alarm.offen(event, { requestId, formular, kontaktId });
  try {
    const { alarmiert } = await lauf({ ...auftrag, event: { headers: kopf, blobs: event.blobs }, imHintergrund: true });
    if (!alarmiert) await alarm.erledigt(event, requestId);
    console.log("NACHLAUF FERTIG:", { requestId, formular, alarm: Boolean(alarmiert) });
  } catch (error) {
    console.error("NACHLAUF ERROR:", { requestId, formular, ...logsafe.error(error) });
    await alarm.melden(event, { requestId, formular, kontaktId, was: ["Die Verarbeitung ist unerwartet abgebrochen. Bitte Aufgabe, Objekt oder Suchprofil und die E-Mail prüfen."] });
  }
  return { statusCode: 200, body: "" };
};
