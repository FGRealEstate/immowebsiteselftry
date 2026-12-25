/**
 * Update 125 (26.12.2026): Der Besucher wartet nur noch, bis seine Anfrage sicher gespeichert ist. Alles Weitere
 * (Suchprofil, Objekt, Deal, Aufgabe, Mails, Cockpit, Meta) übernimmt die Hintergrundfunktion formular-nachlauf-background.js.
 *
 * uebergeben() gibt nur dann true zurück, wenn Netlify den Auftrag mit 202 angenommen hat. In jedem anderen Fall (keine
 * Hintergrundfunktionen, Fehler, zu große Nutzlast) arbeitet die Formularfunktion wie bisher alles vor der Antwort ab.
 * Die Übergabe bleibt innerhalb der eigenen Website und ist mit HMAC-SHA256 signiert; ohne gültige Signatur passiert nichts.
 */
const crypto = require("crypto");
const logsafe = require("./logsafe");

const PFAD = "/.netlify/functions/formular-nachlauf-background";
const SPEICHER_PFAD = "/.netlify/functions/formular-speicher";
const KOPF = "x-fg-nachlauf";
const MAX_ZEICHEN = 150000; // Netlify nimmt im Hintergrund höchstens 256 KB an
const ZEITLIMIT_MS = 8000;
const GUELTIG_MS = 60 * 60 * 1000;

// zweck trennt die Aufrufe: Eine Signatur für den Speicher (formular-speicher.js) gilt nicht für den Nachlauf und umgekehrt.
const signatur = (zeit, text, env, zweck = "nachlauf") => crypto.createHmac("sha256", `fg-${zweck}:${env.PROPSTACK_API_KEY}`).update(`${zeit}.${text}`).digest("hex");

async function uebergeben(auftrag, env = process.env) {
  if (!env.URL || !env.PROPSTACK_API_KEY) return false;
  const text = JSON.stringify(auftrag);
  if (text.length > MAX_ZEICHEN) return false;
  const zeit = String(Date.now());
  try {
    const r = await fetch(`${env.URL.replace(/\/$/, "")}${PFAD}`, {
      method: "POST",
      redirect: "manual",
      headers: { "Content-Type": "application/json", [KOPF]: `${zeit}.${signatur(zeit, text, env)}` },
      body: text,
      signal: AbortSignal.timeout(ZEITLIMIT_MS),
    });
    if (r.status !== 202) console.warn("NACHLAUF NICHT ANGENOMMEN:", { requestId: auftrag.requestId, status: r.status });
    return r.status === 202;
  } catch (error) {
    console.warn("NACHLAUF NICHT ANGENOMMEN:", { requestId: auftrag.requestId, ...logsafe.error(error) });
    return false;
  }
}

/**
 * Netlify gibt Hintergrundfunktionen keinen Zugang zu Netlify Blobs (live am 26.12.2026 gesehen: MissingBlobsEnvironmentError).
 * Darum legt der Nachlauf seine Einträge über die gewöhnliche Funktion formular-speicher.js ab. Wirft, wenn das nicht klappt.
 */
async function speichern(befehl, env = process.env) {
  if (!env.URL || !env.PROPSTACK_API_KEY) throw new Error("Kein Zugang zu formular-speicher");
  const text = JSON.stringify(befehl);
  for (let versuch = 1; ; versuch++) {
    const zeit = String(Date.now());
    let status = 0;
    try {
      const r = await fetch(`${env.URL.replace(/\/$/, "")}${SPEICHER_PFAD}`, {
        method: "POST",
        redirect: "manual",
        headers: { "Content-Type": "application/json", [KOPF]: `${zeit}.${signatur(zeit, text, env, "speicher")}` },
        body: text,
        signal: AbortSignal.timeout(ZEITLIMIT_MS),
      });
      status = r.status;
    } catch (error) {
      if (versuch >= 2) throw error;
    }
    if (status === 204) return;
    if (versuch >= 2) throw new Error(`formular-speicher antwortet mit ${status}`);
  }
}

/** Geprüfter Auftrag oder null. */
function annehmen(event, env = process.env, zweck = "nachlauf") {
  if (!event || event.httpMethod !== "POST" || !env.PROPSTACK_API_KEY) return null;
  const kopf = Object.entries(event.headers || {}).find(([k]) => k.toLowerCase() === KOPF);
  const [zeit, sig] = String(kopf ? kopf[1] : "").split(".");
  if (!/^\d+$/.test(zeit || "") || !/^[0-9a-f]{64}$/.test(sig || "") || Math.abs(Date.now() - Number(zeit)) > GUELTIG_MS) return null;
  const text = event.isBase64Encoded ? Buffer.from(event.body || "", "base64").toString("utf8") : event.body || "";
  if (!crypto.timingSafeEqual(Buffer.from(sig, "hex"), Buffer.from(signatur(zeit, text, env, zweck), "hex"))) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Von den Kopfzeilen der Anfrage nur, was Meta nach einer Marketing-Einwilligung braucht. */
function kopfzeilen(event) {
  const h = (event && event.headers) || {};
  const out = {};
  for (const k of ["x-nf-client-connection-ip", "x-forwarded-for", "user-agent"]) if (h[k]) out[k] = h[k];
  return out;
}

/** Mail mit Wiederholung. Im Hintergrund dürfen Pausen dazwischen liegen, solange ein Besucher wartet nicht. */
async function mitWiederholung(senden, imHintergrund, pausen = module.exports.PAUSEN) {
  let r = await senden();
  for (const ms of imHintergrund ? pausen : []) {
    if (r.sent || r.skipped) break;
    await new Promise((f) => setTimeout(f, ms));
    r = await senden();
  }
  return r;
}

module.exports = { uebergeben, annehmen, speichern, kopfzeilen, mitWiederholung, PAUSEN: [15000, 60000], KOPF, PFAD, SPEICHER_PFAD };
