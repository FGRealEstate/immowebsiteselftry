// Update 75 §1.2: Titel, Beschreibung und Kopf der Fallseite aus dem Eintrag in _data/belege.js (faelle).
const kurz = (text, n) => (text && text.length > n ? text.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : (text || ""));
module.exports = {
  eleventyComputed: {
    title: (data) => `${data.fall.titel} | Fischer & Geserich`,
    description: (data) => kurz(data.fall.ausgangslage, 155),
    canonicalPath: (data) => `/referenzen/${data.fall.slug}/`,
    pg: (data) => ({
      crumb: data.fall.titel,
      kicker: `Fall · ${data.fall.leistung} in ${data.fall.ort}`,
      h1: data.fall.titel,
      intro: kurz(data.fall.ausgangslage, 220),
      buttons: [{ label: "Kostenlose Bewertung", href: "/immobilienbewertung/" }, { label: "Alle Referenzen", href: "/referenzen/", line: true }],
      contact: data.fall.kontakt || "timon",
      closing: { title: "Ähnliche Lage? Sprechen wir darüber.", text: "Das erste Gespräch kostet Sie nichts und verpflichtet Sie zu nichts.", button: "gespraech" },
      schema: { type: "WebPage", id: "referenz-fall" }
    })
  }
};
