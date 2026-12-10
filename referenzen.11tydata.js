// Update 50 §1 (Vertrag Anlage A 1.4): /referenzen/ entsteht automatisch mit der ersten Referenz (Status „Verkauft“ oder
// „Vermietet“ in Propstack, siehe _data/propstack.js). Ohne Referenz wird die Seite nicht gebaut; das Menü zeigt den Link dann nicht.
// Update 75 §1: dazu die Einträge aus Timons Liste (_data/belege.js), siehe _data/referenzen-lib.js.
const alleReferenzen = require("./lib/referenzen.js");
module.exports = {
  eleventyComputed: {
    permalink: (data) => (alleReferenzen((data.propstack && data.propstack.references) || []).length ? "referenzen/index.html" : false)
  }
};
