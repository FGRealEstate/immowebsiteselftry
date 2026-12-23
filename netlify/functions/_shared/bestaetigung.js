/**
 * Update 118 §3 (23.12.2026): Bestätigungsmail an den Absender für alle Formulare außer der Bewertung
 * (die hat seit Update 19 ihre eigene, nachfrage.bestaetigung). Texte von Jesu, wörtlich.
 *
 * - Aus, solange BESTAETIGUNG_FORMULARE nicht „1“ ist: Timon sieht die Texte zuerst (Update 118 §4, Nachricht 2).
 *   Die Testumgebung verschickt nie, sie legt den fertigen Text in den Test-Eingang.
 * - Eine Mail je Anfrage. Ein Fehler hält die Anfrage nie auf; ins Log nur Art und Code (mailer.js).
 * - Die Adresse im Formular ist nicht geprüft. Damit niemand über das Formular Links an Fremde schickt, fällt „Ihre
 *   Nachricht an uns“ weg, wenn die Nachricht einen Link enthält, und der Name, wenn er wie ein Link aussieht.
 * Ohne Abhängigkeiten beim Bauen des Textes, damit die Testumgebung (Cloudflare) dasselbe Modul nutzt.
 */
const { SIGNATUR, istBewertung } = require("./nachfrage");

const clean = (v) => (v === null || v === undefined ? "" : String(v).trim());
const esc = (v) => clean(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const LINK = /https?:|www\.|\/\/|[a-z0-9-]\.(?:com|net|org|info|biz|io|ru|cn|xyz|top|shop|site|online|link|click|de|eu|me|ly|co)\b/i;
const NACHRICHT_MAX = 3000;

// Nummern wie in _data/kontakte.js; ohne bekannten Ansprechpartner die Büronummer
const PERSON = {
  timon: { name: "Timon Fischer", nummer: "+49 1523 9526826" },
  lennart: { name: "Lennart Geserich", nummer: "+49 1520 3083048" },
};
const BUERO = { name: "Timon Fischer und Lennart Geserich", nummer: "+49 1520 3083048" };

/** Formularart aus Anliegen und form_type; null bei der Bewertung (eigene Mail). */
function artFuer({ anliegen, formType } = {}) {
  const t = clean(anliegen).toLowerCase();
  if (istBewertung(t)) return null;
  if (clean(formType) === "gewerbe" || t.includes("gewerbe")) return "kontakt";
  if (t.includes("mehrfamilienhaus")) return "mehrfamilienhaus";
  if (t.includes("finanz")) return "finanzierung";
  if (t.includes("vermiet")) return "vermietung";
  if (t.includes("anlage") || t.includes("ankauf")) return "kapitalanlage";
  return "kontakt";
}

function absatz(art, wer) {
  const meldet = wer ? `${PERSON[wer].name} meldet sich persönlich bei Ihnen` : "";
  const unbekannt = "Wir melden uns persönlich bei Ihnen.";
  switch (art) {
    case "vermietung":
      return "vielen Dank für Ihre Anfrage zur Vermietung. Lennart Geserich meldet sich persönlich bei Ihnen und bespricht mit Ihnen die Miete, die Unterlagen und den Ablauf.";
    case "finanzierung":
      return "vielen Dank für Ihre Finanzierungsanfrage. Timon Fischer meldet sich persönlich bei Ihnen und bespricht mit Ihnen, welche Finanzierung zu Ihrem Vorhaben passt.";
    case "mehrfamilienhaus":
      return `vielen Dank für Ihre Anfrage zu Ihrem Mehrfamilienhaus-Vorhaben. ${meldet ? `${meldet}.` : unbekannt}`;
    case "kapitalanlage":
      return `vielen Dank für Ihre Anfrage. ${meldet ? `${meldet} und spricht mit Ihnen über Ihre Ausgangslage und Ihre Ziele.` : unbekannt}`;
    case "gesuch":
      return "vielen Dank, Ihr Suchprofil ist bei uns angekommen. Sobald wir eine passende Immobilie haben, melden wir uns bei Ihnen.";
    default:
      return `vielen Dank für Ihre Nachricht. ${meldet ? `${meldet}.` : unbekannt}`;
  }
}

/** Wer sich meldet: Vermietung immer Lennart, Finanzierung immer Timon, sonst die Gebietsregel (oder null). */
function personFuer(art, gebiet) {
  if (art === "vermietung") return "lennart";
  if (art === "finanzierung") return "timon";
  return PERSON[gebiet] ? gebiet : null;
}

/** { subject, text, html } oder null (Bewertung). gebiet = „timon“, „lennart“ oder null aus ansprechpartner.kontaktFuer. */
function mail({ art, name, gebiet, nachricht }) {
  if (!art) return null;
  const wer = personFuer(art, gebiet);
  const person = wer ? PERSON[wer] : BUERO;
  const n = clean(name).replace(/\s+/g, " ");
  const anrede = n && n.length <= 80 && !LINK.test(n) ? `Guten Tag ${n},` : "Guten Tag,";
  const text0 = clean(nachricht).slice(0, NACHRICHT_MAX);
  const eigene = text0 && !LINK.test(text0) ? text0 : "";
  // Jesu, 23.12.2026: Kauf- und Mietgesuch ohne „Wenn es eilt …“
  const eilt = art === "gesuch" ? "" : `Wenn es eilt, erreichen Sie uns unter ${person.nummer}.`;
  const gruss = ["Freundliche Grüße", person.name, "Fischer & Geserich Real Estate GmbH"];
  const text = [anrede, absatz(art, wer), ...(eilt ? [eilt] : []), ...(eigene ? [`Ihre Nachricht an uns:\n${eigene}`] : []), gruss.join("\n"), `--\n${SIGNATUR.join("\n")}`].join("\n\n");
  const p = 'style="margin:0 0 16px"';
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#08082F">
<p ${p}>${esc(anrede)}</p>
<p ${p}>${esc(absatz(art, wer))}</p>${eilt ? `
<p ${p}>${esc(eilt)}</p>` : ""}${eigene ? `
<p ${p}>Ihre Nachricht an uns:<br>${esc(eigene).replace(/\r?\n/g, "<br>")}</p>` : ""}
<p ${p}>${gruss.map(esc).join("<br>")}</p>
<p style="margin:24px 0 0;font-size:13px;color:#555">${SIGNATUR.map(esc).join("<br>")}</p>
</div>`;
  return { subject: "Ihre Anfrage bei Fischer & Geserich", text, html };
}

/** Verschickt die Mail, wenn sie eingeschaltet ist. Wirft nie. `versand` ist mailer.sendInternalNotification. */
async function senden(versand, an, angaben, env = process.env) {
  if (clean(env.BESTAETIGUNG_FORMULARE) !== "1") return { sent: false, skipped: true };
  try {
    const m = mail(angaben);
    if (!m || !clean(an)) return { sent: false, skipped: true };
    return await versand({ to: clean(an), replyTo: "info@fg-realestate.de", ...m });
  } catch (error) {
    console.error("BESTAETIGUNG ERROR:", { art: (error && error.name) || "unbekannt" });
    return { sent: false, skipped: false };
  }
}

module.exports = { artFuer, personFuer, mail, senden };
