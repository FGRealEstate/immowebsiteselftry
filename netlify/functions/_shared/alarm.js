/**
 * Update 125 (26.12.2026, Bedingung von Jesu zu den schnelleren Formularen): Meldung, wenn nach der Bestätigung an den
 * Besucher noch etwas scheitert (E-Mail oder Propstack).
 *
 * - Scheitert ein Teil in Propstack, geht wie bisher die Rückfall-Mail mit der ganzen Anfrage raus (_shared/zustellung.js).
 * - Scheitert die E-Mail, hilft eine weitere E-Mail über denselben Server oft nicht. Darum zwei andere Wege:
 *   1. eine Aufgabe am Kontakt in Propstack („E-Mail zu dieser Website-Anfrage ging nicht raus“),
 *   2. ein Eintrag in Netlify Blobs (Store „formular-alarm“). uptime-pruefung.js liest ihn alle 15 Minuten und schickt die
 *      Meldung, sobald Mails wieder gehen. Erst danach wird der Eintrag gelöscht.
 * - Der Nachlauf trägt sich beim Start als „offen“ ein und am Ende wieder aus. Bricht er ab, meldet die Uptime-Prüfung
 *   den Eintrag nach 20 Minuten.
 * In Blobs, Meldung und Log stehen nur Formular, Anfrage-ID, Propstack-Kontakt-ID, Zeit und Art des Fehlers, keine Personendaten.
 * Ein Fehler hier bricht nie eine Anfrage ab.
 */
const logsafe = require("./logsafe");
const nachlauf = require("./nachlauf");
const { sendInternalNotification } = require("./mailer");

const STORE = "formular-alarm";
const OFFEN_MAX_MS = 20 * 60 * 1000;
const IMMER = "info@fg-realestate.de";

function speicher(event) {
  const { connectLambda, getStore } = require("@netlify/blobs");
  if (event && event.blobs) connectLambda(event);
  return getStore({ name: STORE, consistency: "eventual" });
}

function empfaenger() {
  const zusatz = String(process.env.UPTIME_EMPFAENGER || "").split(",").map((s) => s.trim()).filter(Boolean);
  return [IMMER, ...zusatz.filter((a) => a.toLowerCase() !== IMMER)].join(", ");
}

/** Mit Blobs-Zugang direkt, aus der Hintergrundfunktion über formular-speicher.js (siehe nachlauf.speichern). */
async function ablegen(event, schluessel, wert) {
  if (!(event && event.blobs)) return nachlauf.speichern({ art: "alarm", schluessel, wert });
  if (wert) await speicher(event).setJSON(schluessel, wert);
  else await speicher(event).delete(schluessel);
}

async function eintragen(event, { requestId, formular, kontaktId, was, offen }) {
  try {
    await ablegen(event, requestId, { formular, kontaktId: kontaktId || null, was: was || [], offen: Boolean(offen), zeit: new Date().toISOString() });
    return true;
  } catch (error) {
    console.error("ALARM NICHT GESPEICHERT:", { requestId, formular, ...logsafe.error(error) });
    return false;
  }
}

const offen = (event, angaben) => eintragen(event, { ...angaben, offen: true });

async function erledigt(event, requestId) {
  try {
    await ablegen(event, requestId, null);
  } catch (error) {
    console.warn("ALARM NICHT AUSGETRAGEN:", { requestId, ...logsafe.error(error) });
  }
}

/** was: Liste kurzer Sätze ohne Personendaten. api: zustellung.propstack(...) oder null. */
async function melden(event, { requestId, formular, kontaktId, was, api }) {
  console.error("FORMULAR-ALARM:", { requestId, formular, kontakt: Boolean(kontaktId), was });
  const aufgabe = async () => {
    if (!api || !kontaktId) return;
    try {
      await api.post("/tasks", {
        task: {
          title: "Bitte prüfen: Zu dieser Website-Anfrage ist etwas fehlgeschlagen",
          body: `${was.join("\n")}\n\nDie Anfrage selbst steht am Kontakt.\nFormular: ${formular}`,
          is_reminder: true,
          due_date: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
          client_ids: [/^\d+$/.test(String(kontaktId)) ? Number(kontaktId) : kontaktId],
        },
      });
    } catch (error) {
      console.warn("ALARM-AUFGABE FEHLT:", { requestId, ...logsafe.error(error) });
    }
  };
  await Promise.all([eintragen(event, { requestId, formular, kontaktId, was }), aufgabe()]);
}

/** Läuft in der Uptime-Prüfung: gespeicherte Meldungen verschicken, danach löschen. */
async function verschicken({ store, senden = sendInternalNotification, jetzt = Date.now(), log = console.log }) {
  const { blobs } = await store.list();
  const faellig = [];
  for (const { key } of blobs.slice(0, 50)) {
    const e = await store.get(key, { type: "json" });
    if (!e || (e.offen && jetzt - Date.parse(e.zeit) < OFFEN_MAX_MS)) continue;
    faellig.push({ key, ...e });
  }
  if (!faellig.length) return 0;
  const zeit = (z) => new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", dateStyle: "short", timeStyle: "short" }).format(new Date(z));
  const text = [
    "Bei diesen Website-Anfragen ist nach dem Absenden etwas fehlgeschlagen. Bitte in Propstack nachsehen:",
    "",
    ...faellig.flatMap((e) => [
      `- ${zeit(e.zeit)} Uhr, ${e.formular}, ${e.kontaktId ? `Propstack-Kontakt ${e.kontaktId}` : "kein Kontakt in Propstack"}`,
      ...(e.offen ? ["  Die Verarbeitung wurde nicht beendet. Bitte Aufgabe, Objekt oder Suchprofil prüfen."] : e.was.map((w) => `  ${w}`)),
      `  Anfrage-ID: ${e.key}`,
    ]),
  ].join("\n");
  const r = await senden({ subject: `Website-Formulare: ${faellig.length === 1 ? "eine Anfrage" : `${faellig.length} Anfragen`} bitte prüfen`, text, to: empfaenger() });
  log("formular-alarm mail " + (r && r.sent ? "sent" : "not sent"));
  if (!(r && r.sent)) return 0;
  for (const e of faellig) await store.delete(e.key);
  return faellig.length;
}

module.exports = { STORE, speicher, ablegen, empfaenger, offen, erledigt, melden, verschicken };
