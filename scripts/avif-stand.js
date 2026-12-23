// Update 110: hält fest, zu welchem WebP jedes AVIF gehört (SHA-1 des WebP in _data/avifStand.json).
// node scripts/avif-stand.js              prüft (Fehler, wenn ein WebP ohne neues AVIF geändert wurde)
// node scripts/avif-stand.js --schreiben  nach tools/avif.py: neuen Stand festhalten
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const wurzel = path.join(__dirname, ".."), ziel = path.join(wurzel, "_data/avifStand.json");
const stand = {};
(function lauf(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) lauf(p);
    else if (p.endsWith(".avif")) {
      const webp = p.replace(/\.avif$/, ".webp");
      if (fs.existsSync(webp)) stand[path.relative(wurzel, webp)] = crypto.createHash("sha1").update(fs.readFileSync(webp)).digest("hex");
    }
  }
})(path.join(wurzel, "images"));
const sortiert = Object.fromEntries(Object.keys(stand).sort().map((k) => [k, stand[k]]));
if (process.argv.includes("--schreiben")) {
  fs.writeFileSync(ziel, JSON.stringify(sortiert, null, 1) + "\n");
  console.log(`${Object.keys(stand).length} Bilder festgehalten.`);
} else {
  const alt = JSON.parse(fs.readFileSync(ziel, "utf8"));
  const veraltet = Object.keys(sortiert).filter((k) => alt[k] !== sortiert[k]);
  if (veraltet.length) { console.error(`AVIF veraltet oder neu:\n${veraltet.join("\n")}`); process.exit(1); }
  console.log("Alle AVIF passen zu ihrem WebP.");
}
