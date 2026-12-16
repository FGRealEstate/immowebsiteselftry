/* Meta Conversions API: das Lead-Ereignis zusätzlich vom Server (Brief „Meta setup“, 16.12.2026).
   Regeln:
   - Nur wenn der Besucher im Banner „Marketing“ akzeptiert hat (Feld marketing_consent=true aus dem Browser).
   - Nur mit gesetzter Umgebungsvariable FG_META_CAPI_TOKEN (Zugriffstoken des Datensatzes, nie im Code). Ohne Token: übersprungen.
   - E-Mail, Telefon und Namen gehen nur als SHA-256-Hash raus, Meta verlangt das so. Keine Nachricht, keine Adresse.
   - Dieselbe event_id wie im Browser-Pixel (fbq('track','Lead',…,{eventID})), damit Meta beides als ein Ereignis zählt.
   - Blockiert nie die Anfrage: Fehler und Zeitüberschreitung (4 s) werden nur protokolliert. */
const crypto = require("crypto");

const PIXEL_ID = process.env.FG_META_PIXEL_ID || "2211633679636328";
const VERSION = "v21.0";
const ZEITLIMIT_MS = 4000;

const sha = (wert) => crypto.createHash("sha256").update(String(wert)).digest("hex");
const klein = (v) => String(v || "").trim().toLowerCase();

function telefon(raw) {
  let ziffern = String(raw || "").replace(/[^\d+]/g, "");
  if (ziffern.startsWith("+")) ziffern = ziffern.slice(1);
  else if (ziffern.startsWith("00")) ziffern = ziffern.slice(2);
  else if (ziffern.startsWith("0")) ziffern = "49" + ziffern.slice(1);
  ziffern = ziffern.replace(/\D/g, "");
  return ziffern.length >= 8 ? ziffern : "";
}

function baue({ data, lead, ip, userAgent, jetzt }) {
  const user = {};
  const mail = klein(lead.email);
  const tel = telefon(lead.phone);
  if (mail) user.em = [sha(mail)];
  if (tel) user.ph = [sha(tel)];
  if (klein(lead.firstName)) user.fn = [sha(klein(lead.firstName))];
  if (klein(lead.lastName)) user.ln = [sha(klein(lead.lastName))];
  if (ip) user.client_ip_address = ip;
  if (userAgent) user.client_user_agent = userAgent;
  if (/^fb\.\d\.\d+\.\S+$/.test(String(data.meta_fbp || ""))) user.fbp = data.meta_fbp;
  if (/^fb\.\d\.\d+\.\S+$/.test(String(data.meta_fbc || ""))) user.fbc = data.meta_fbc;
  const eintrag = {
    event_name: "Lead",
    event_time: Math.floor((jetzt || Date.now()) / 1000),
    action_source: "website",
    user_data: user,
    custom_data: { content_name: String(lead.concernType || "Anfrage").slice(0, 60) },
  };
  if (lead.sourceUrl) eintrag.event_source_url = String(lead.sourceUrl).slice(0, 500);
  if (/^[A-Za-z0-9_-]{8,64}$/.test(String(data.meta_event_id || ""))) eintrag.event_id = data.meta_event_id;
  return eintrag;
}

async function lead({ data, lead: l, event }) {
  const token = process.env.FG_META_CAPI_TOKEN;
  if (!token) return { gesendet: false, grund: "kein Token" };
  if (!(data && (data.marketing_consent === true || data.marketing_consent === "true"))) return { gesendet: false, grund: "keine Marketing-Einwilligung" };
  const kopf = (event && event.headers) || {};
  const eintrag = baue({
    data, lead: l,
    ip: kopf["x-nf-client-connection-ip"] || String(kopf["x-forwarded-for"] || "").split(",")[0].trim(),
    userAgent: kopf["user-agent"],
  });
  const body = { data: [eintrag] };
  if (process.env.FG_META_TEST_CODE) body.test_event_code = process.env.FG_META_TEST_CODE;
  try {
    const antwort = await fetch(`https://graph.facebook.com/${VERSION}/${PIXEL_ID}/events?access_token=${encodeURIComponent(token)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(ZEITLIMIT_MS),
    });
    return { gesendet: antwort.ok, status: antwort.status };
  } catch (fehler) {
    return { gesendet: false, grund: fehler && fehler.name === "TimeoutError" ? "Zeitüberschreitung" : "Fehler" };
  }
}

module.exports = { lead, baue, telefon, PIXEL_ID };
