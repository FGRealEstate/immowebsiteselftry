// Gibt es die Seite in diesem Stand? Verkaufslagen und die Jahresübersicht werden einzeln freigegeben (Update 139 §1),
// Links darauf sollen erst mit der Seite erscheinen.
const fs = require("fs"), path = require("path");
const wurzel = path.join(__dirname, "..");
const lagen = path.join(wurzel, "_data/verkaufsSituationen.js");
module.exports = (url) => {
  if (url === "/blog/aenderungen-immobilien/") return fs.existsSync(path.join(wurzel, "aenderungen-immobilien.njk"));
  if (!url.startsWith("/verkaufen/")) return true;
  if (!fs.existsSync(lagen)) return false;
  let d = require(lagen);
  if (typeof d === "function") d = d();
  return d.liste.some((s) => s.url === url);
};
