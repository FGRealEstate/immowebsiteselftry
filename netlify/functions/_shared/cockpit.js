/**
 * Update 72 §3.1: Jede Website-Anfrage zusätzlich ins F&G Cockpit (leads.fg-realestate.de).
 * Propstack und Postfach bleiben genau wie bisher; das hier kommt danach und blockiert nichts:
 * - Ziel: Supabase-Funktion `anfrage-eingang` des echten Cockpits (COCKPIT_EINGANG_URL).
 * - Schutz: Kopfzeile x-cockpit-geheimnis = COCKPIT_EINGANG_GEHEIMNIS. Beides steht nur in der Netlify-Umgebung
 *   (bzw. als Secret der Testumgebung), nie im Seitencode. Kein Supabase-Dienstschlüssel auf Netlify.
 * - Fehlt eins davon, passiert nichts (übersprungen). Zeitlimit 4 s. Wirft nie.
 * - Ins Log nur Anfrage-ID, Endpunkt, Status. Keine Personendaten.
 * Ohne Abhängigkeiten, damit es auf Netlify (Node) und in der Testumgebung (Cloudflare) läuft.
 */

const ENDPUNKTE = new Set(["propstack-lead", "propstack-inquiry", "website-question", "propstack-search-profile"]);
const ZEITLIMIT_MS = 4000;

const text = (v, max = 300) => (v === null || v === undefined ? "" : String(v).trim().slice(0, max));

// Hochgeladene Unterlagen: nur Name und Typ, nie der Inhalt
function ohneDateien(daten) {
  const d = { ...daten };
  delete d.cockpit_herkunft;
  if (Array.isArray(d.documents)) d.documents = d.documents.map((x) => ({ name: text(x && (x.name || x.filename), 200), typ: text(x && (x.type || x.contentType), 80) }));
  return d;
}

// Herkunft aus fg-herkunft.js (erster Kontakt der Sitzung); ohne Skript: UTM und Seite des Formulars
function herkunftAus(daten) {
  const h = daten && typeof daten.cockpit_herkunft === "object" && daten.cockpit_herkunft ? daten.cockpit_herkunft : {};
  let landing = text(h.landing_page, 300);
  if (!landing) {
    try {
      landing = new URL(text(daten.source_url || daten.sourceUrl, 2000)).pathname;
    } catch {
      landing = "";
    }
  }
  const utm = (k) => text(h[k] || daten[k], 200) || null;
  return {
    utm_source: utm("utm_source"),
    utm_medium: utm("utm_medium"),
    utm_campaign: utm("utm_campaign"),
    utm_content: utm("utm_content"),
    utm_term: utm("utm_term"),
    fbclid: utm("fbclid"),
    referrer: text(h.referrer, 300) || null,
    landing_page: landing || null,
    // nur mit Statistik-Einwilligung gefüllt (fg-herkunft.js schickt sonst null)
    seiten: Array.isArray(h.seiten) ? h.seiten.map((s) => text(s, 200)).filter((s) => s.startsWith("/")).slice(0, 30) : null,
  };
}

/**
 * @param {string} endpunkt  Name der Netlify-Funktion
 * @param {object} daten     JSON-Körper, wie die Website ihn geschickt hat
 * @param {object} opt       { url, geheimnis, test, requestId, propstackKontaktId, weiterleitung }
 */
async function melden(endpunkt, daten, opt = {}) {
  const env = typeof process !== "undefined" && process.env ? process.env : {};
  const url = opt.url || env.COCKPIT_EINGANG_URL;
  const geheimnis = opt.geheimnis || env.COCKPIT_EINGANG_GEHEIMNIS;
  if (!url || !geheimnis || !ENDPUNKTE.has(endpunkt) || !daten || typeof daten !== "object") {
    return { ok: false, skipped: true };
  }
  const test = opt.test === true || env.COCKPIT_ALS_TEST === "1";
  const steuerung = typeof AbortController !== "undefined" ? new AbortController() : null;
  const uhr = steuerung ? setTimeout(() => steuerung.abort(), ZEITLIMIT_MS) : null;
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-cockpit-geheimnis": geheimnis },
      body: JSON.stringify({
        endpunkt,
        daten: ohneDateien(daten),
        herkunft: herkunftAus(daten),
        test,
        propstack_kontakt_id: opt.propstackKontaktId ? text(opt.propstackKontaktId, 40) : null,
        weiterleitung: opt.weiterleitung || {},
      }),
      signal: steuerung ? steuerung.signal : undefined,
    });
    const j = await r.json().catch(() => ({}));
    console.log("COCKPIT", { requestId: opt.requestId, endpunkt, status: r.status, einstufung: j.einstufung || null });
    return { ok: r.ok, status: r.status, id: j.id || null };
  } catch (e) {
    console.error("COCKPIT FEHLER", { requestId: opt.requestId, endpunkt, art: e && e.name === "AbortError" ? "Zeitlimit" : (e && e.name) || "unbekannt" });
    return { ok: false, fehler: true };
  } finally {
    if (uhr) clearTimeout(uhr);
  }
}

module.exports = { melden, herkunftAus, ohneDateien, ENDPUNKTE };
