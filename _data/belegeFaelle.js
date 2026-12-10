/* Update 75 §1.2: Fallgeschichten für referenz-fall.njk. Nur Einträge mit freigabe: true aus _data/belege.js werden gebaut. */
const belege = require("./belege.js");
module.exports = (belege.faelle || []).filter((fall) => fall && fall.freigabe === true && fall.slug);
