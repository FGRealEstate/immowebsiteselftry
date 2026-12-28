/**
 * Update 125 §2.4 (28.12.2026): Kurze Frage in unter 3 Sekunden. Eine Frage steht nicht in Propstack, ihre einzige sichere
 * Ablage war bisher die E-Mail ins Postfach, und auf den Mailserver musste der Besucher warten.
 *
 * Jetzt liegt die Frage zuerst als Kopie in Netlify Blobs (Store „website-fragen“). Die E-Mail geht im Hintergrund raus, und
 * sobald sie angenommen ist, wird die Kopie gelöscht, normalerweise nach wenigen Sekunden. Geht die E-Mail nicht raus oder
 * bricht der Hintergrund ab, schickt uptime-pruefung.js die Frage alle 15 Minuten erneut, bis sie im Postfach liegt.
 * Die Datenschutzerklärung nennt die Kopie (Abschnitt „Kontaktaufnahme“). Im Log steht nie etwas aus der Frage.
 */
const logsafe = require("./logsafe");
const { sendInternalNotification, escapeHtml, clean } = require("./mailer");

const STORE = "website-fragen";
const WARTEN_MS = 10 * 60 * 1000; // so lange gehört die Frage dem Hintergrund (drei Versuche in gut einer Minute)
const JE_LAUF = 10;

function speicher(event) {
  const { connectLambda, getStore } = require("@netlify/blobs");
  if (event && event.blobs) connectLambda(event);
  return getStore({ name: STORE, consistency: "eventual" });
}

/** true nur, wenn Netlify die Kopie angenommen hat. */
async function sichern(event, requestId, frage) {
  try {
    await speicher(event).setJSON(requestId, frage);
    return true;
  } catch (error) {
    console.warn("FRAGE NICHT GESICHERT:", { requestId, ...logsafe.error(error) });
    return false;
  }
}

/** Bleibt eine Kopie nach dem Versand liegen, kommt die Mail höchstens ein zweites Mal; verloren geht nichts. */
async function loeschen(event, requestId) {
  try {
    await speicher(event).delete(requestId);
  } catch (error) {
    console.warn("FRAGE NICHT GELÖSCHT:", { requestId, ...logsafe.error(error) });
  }
}

function senden({ name, email, phone, question, sourceUrl, zeit }) {
  const text = [
    "Neue Frage über fg-realestate.de",
    "",
    `Name: ${name}`,
    `E-Mail: ${email}`,
    `Telefon: ${phone || "-"}`,
    `Quelle: ${sourceUrl || "-"}`,
    `Zeitpunkt: ${zeit}`,
    "",
    "Frage:",
    question,
  ].join("\n");

  const html = `
      <div style="font-family:Arial,sans-serif;color:#08082F;line-height:1.55">
        <h2 style="margin:0 0 16px">Neue Website-Frage</h2>
        <p><strong>Name:</strong> ${escapeHtml(name)}<br>
        <strong>E-Mail:</strong> ${escapeHtml(email)}<br>
        <strong>Telefon:</strong> ${escapeHtml(phone || "-")}<br>
        <strong>Quelle:</strong> ${escapeHtml(sourceUrl || "-")}</p>
        <div style="margin-top:20px;padding:18px;border-left:4px solid #D1B464;background:#f7f5ef">
          ${escapeHtml(question).replace(/\n/g, "<br>")}
        </div>
      </div>`;

  return sendInternalNotification({
    subject: `Neue Website-Frage von ${name}`,
    replyTo: email,
    text,
    html,
    to: clean(process.env.WEBSITE_QUESTION_EMAIL) || "info@fg-realestate.de",
  });
}

/** Läuft in der Uptime-Prüfung: liegen gebliebene Fragen zustellen, danach löschen. */
async function nachsenden({ store, jetzt = Date.now(), log = console.log }) {
  const { blobs } = await store.list();
  let raus = 0;
  let offen = 0;
  for (const { key } of blobs) {
    const frage = await store.get(key, { type: "json" });
    if (!frage || jetzt - Date.parse(frage.zeit) < WARTEN_MS) continue;
    if (raus + offen >= JE_LAUF) break;
    if ((await senden(frage)).sent) {
      await store.delete(key);
      raus += 1;
    } else {
      offen += 1;
    }
  }
  if (raus || offen) log(`website-fragen nachgesendet=${raus} offen=${offen}`);
  return raus;
}

module.exports = { STORE, speicher, sichern, loeschen, senden, nachsenden };
