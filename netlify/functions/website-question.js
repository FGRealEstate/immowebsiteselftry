const { sendInternalNotification, clean } = require("./_shared/mailer");
const logsafe = require("./_shared/logsafe");
const cockpit = require("./_shared/cockpit");
const ansprechpartner = require("./_shared/ansprechpartner");
const bestaetigung = require("./_shared/bestaetigung");
const nachlauf = require("./_shared/nachlauf");
const fragen = require("./_shared/fragen");
const alarm = require("./_shared/alarm");

exports.handler = async function (event) {
  if (event.httpMethod !== "POST") {
    return json(405, { success: false, error: "Method not allowed" });
  }

  try {
    const data = JSON.parse(event.body || "{}");

    // Honeypot: echte Besucher lassen dieses Feld leer.
    if (clean(data.company_website)) {
      return json(200, { success: true, message: "Vielen Dank." });
    }

    const name = clean(data.name);
    const email = clean(data.email);
    const phone = clean(data.phone);
    const question = clean(data.question);
    const sourceUrl = clean(data.source_url);
    const consent = data.privacy_consent === true || data.privacy_consent === "true";

    if (!name || !email || !question || !consent) {
      return json(400, { success: false, error: "Name, E-Mail, Frage und Datenschutz-Einwilligung sind erforderlich." });
    }
    if (name.length > 160 || email.length > 254 || phone.length > 80 || question.length > 5000) {
      return json(400, { success: false, error: "Eingabe ist zu lang." });
    }

    // Update 125 §2.4: Erst die Kopie, dann übernimmt der Hintergrund die E-Mail (_shared/fragen.js). Klappt eins von beiden
    // nicht, geht die E-Mail wie bisher vor der Antwort raus.
    const requestId = logsafe.requestId(event);
    const frage = { name, email, phone, question, sourceUrl, zeit: new Date().toISOString() };
    const auftrag = { formular: "website-question", requestId, daten: data, frage };
    const gesichert = await fragen.sichern(event, requestId, frage);

    if (!gesichert || !(await nachlauf.uebergeben(auftrag))) {
      const mail = await fragen.senden(frage);
      if (gesichert) await fragen.loeschen(event, requestId);
      if (!mail.sent) {
        // Antwort an den Browser: nur success und message
        return json(500, { success: false, error: "Die Frage konnte derzeit nicht per E-Mail versendet werden." });
      }
      const rest = { ...auftrag, imPostfach: true };
      if (gesichert || !(await nachlauf.uebergeben(rest))) await verarbeiten({ ...rest, event });
    }

    return json(200, { success: true, message: "Vielen Dank. Ihre Frage wurde direkt an uns gesendet." });
  } catch (error) {
    console.error("WEBSITE QUESTION ERROR:", logsafe.error(error));
    return json(500, { success: false, error: "Die Frage konnte nicht versendet werden." });
  }
};

/** Die E-Mail ins Postfach (außer sie ist schon raus), danach Cockpit und Bestätigung. */
async function verarbeiten({ requestId, daten: data, frage, imPostfach, event, imHintergrund }) {
  if (!imPostfach) {
    // Ohne Erfolg bleibt die Kopie liegen, und die Uptime-Prüfung schickt sie, bis sie ankommt.
    const zugestellt = await nachlauf.mitWiederholung(() => fragen.senden(frage), imHintergrund);
    if (zugestellt.sent) await fragen.loeschen(event, requestId);
    else console.error("FRAGE NOCH NICHT IM POSTFACH:", { requestId });
    imPostfach = zugestellt.sent;
  }

  // Update 72 §3.1: zusätzlich ins F&G Cockpit (nach der E-Mail, blockiert nichts, ohne Variablen übersprungen)
  await cockpit.melden("website-question", data, { requestId, weiterleitung: { postfach: imPostfach ? "Mail" : "fehlt" } });

  // Update 118 §3: Bestätigung an den Absender (nur mit BESTAETIGUNG_FORMULARE=1); „Thema: …“ setzt das Kontaktformular davor
  const mail = await bestaetigung.senden(sendInternalNotification, clean(data.email), {
    art: "kontakt",
    name: clean(data.name),
    gebiet: ansprechpartner.kontaktFuer({ sourceUrl: clean(data.source_url) }),
    nachricht: clean(data.question).replace(/^Thema: [^\n]*\n?/, ""),
  });
  const alarmiert = !mail.sent && !mail.skipped;
  if (alarmiert) await alarm.melden(event, { requestId, formular: "website-question (Frage)", was: ["Die Bestätigung an den Absender ging nicht raus. Die Frage selbst kommt mit einer eigenen E-Mail."] });
  return { angekommen: true, alarmiert };
}

function json(statusCode, body) {
  return {
    statusCode,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
    body: JSON.stringify(body),
  };
}

// Formulare ohne JavaScript (Update 6, §1): POST als Formular → gleiche Nutzlast, dann Weiterleitung. Siehe _shared/formpost.js.
exports.handler = require("./_shared/formpost").wrap("website-question", exports.handler);
exports._nachlauf = verarbeiten;
