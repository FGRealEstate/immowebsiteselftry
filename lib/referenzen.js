/* Update 75 §1.1: eine Liste für alle Referenzen. Quellen:
   1. Propstack: Einheiten mit Status „Verkauft“ oder „Vermietet“ (propstack.references, gebaut in _data/propstack.js)
   2. Timons Liste ohne Namen und Adressen (_data/belege.js → referenzen)
   Jede Referenz hat danach dieselben Felder: leistung (Verkauf | Vermietung | Finanzierung), gebietUrl, ort, objektart, groesse,
   dauer, ergebnis, jahr, titel, url (nur wenn es eine Seite dazu gibt), bild, quelle. Preise gibt es nur, wenn Timon sie freigibt. */
const belege = require("../_data/belege.js");

function ausPropstack(r) {
  const leistung = r.label === "Vermietet" ? "Vermietung" : "Verkauf";
  return {
    id: "ps-" + r.id,
    quelle: "propstack",
    leistung,
    gebietUrl: (r.area && r.area.url) || null,
    ort: r.place || r.location || "",
    objektart: r.property_type || "Immobilie",
    groesse: r.living_space || null,
    dauer: null,
    ergebnis: (r.label || "Verkauft") + (r.sold_year ? " " + r.sold_year : ""),
    jahr: r.sold_year ? Number(r.sold_year) : null,
    titel: r.title,
    url: r.url,
    bild: r.main_image || null,
    preis: null
  };
}

function ausListe(m) {
  const finanzierung = m.leistung === "Finanzierung";
  return {
    id: m.id,
    quelle: "manuell",
    leistung: m.leistung,
    gebietUrl: m.gebiet || null,
    ort: m.ort || "",
    objektart: m.objektart || "",
    groesse: m.groesse || null,
    dauer: m.dauer || null,
    ergebnis: m.ergebnis || "",
    jahr: m.jahr || null,
    titel: finanzierung ? ("Finanzierung " + (m.objektart ? m.objektart + " " : "") + (m.ort ? "in " + m.ort : "")).replace(/\s+/g, " ").trim()
      : ((m.objektart || "Immobilie") + (m.ort ? " in " + m.ort : "")),
    url: m.fall && (belege.faelle || []).some((f) => f.slug === m.fall && f.freigabe === true) ? "/referenzen/" + m.fall + "/" : null,
    bild: m.bild || null,
    preis: m.preisFreigegeben === true && m.preis ? m.preis : null
  };
}

module.exports = function alleReferenzen(propstackRefs) {
  return (propstackRefs || []).map(ausPropstack).concat((belege.referenzen || []).map(ausListe))
    .sort((a, b) => (b.jahr || 0) - (a.jahr || 0));
};
