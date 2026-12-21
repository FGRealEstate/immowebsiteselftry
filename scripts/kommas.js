// Update 106 §1.3: Regel von Timon, kein Komma vor „und“ oder „oder“. Geprüft werden die Quelltexte, auch geplante Artikel.
// scripts/kommas-erlaubt.json hält je Datei fest, wie viele Kommas grammatisch nötig sind (Nebensatz, Einschub, Zitat).
// Neue Kommas brechen den Build ab. Nach bewusster Prüfung: node scripts/kommas.js --schreiben
const fs = require("fs");
const path = require("path");

const WURZEL = path.join(__dirname, "..");
const ERLAUBT = path.join(__dirname, "kommas-erlaubt.json");
const AUSGELASSEN = new Set(["node_modules", "_site", "scripts", "test", "tools", "docs", "research", "design", "quellbilder", "images", "bilder", "fonts", "vendor", "netlify", "data"]);
const MUSTER = /,(?:\s|&nbsp;)+(?:und|oder)(?![A-Za-zÄÖÜäöüß])/g;
const NICHT = /(^|\/)(google\.js|package(-lock)?\.json|seitenbilder\.json|titelbilder\.json|fotoquellen\.json|lizenzen\.json)$/;

function dateien(dir = "") {
  return fs.readdirSync(path.join(WURZEL, dir), { withFileTypes: true }).flatMap((e) => {
    const rel = dir ? `${dir}/${e.name}` : e.name;
    if (e.name.startsWith(".")) return [];
    if (e.isDirectory()) return AUSGELASSEN.has(e.name) ? [] : dateien(rel);
    return /\.(njk|html|json)$|^(_data|content)\/.*\.js$/.test(rel) && !NICHT.test(rel) ? [rel] : [];
  });
}

function zaehle() {
  const n = {};
  for (const f of dateien()) {
    // Kommentare zählen nicht
    const text = fs.readFileSync(path.join(WURZEL, f), "utf8").replace(/\{#[\s\S]*?#\}|<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "");
    const treffer = (text.match(MUSTER) || []).length;
    if (treffer) n[f] = treffer;
  }
  return n;
}

function pruefe() {
  const erlaubt = JSON.parse(fs.readFileSync(ERLAUBT, "utf8"));
  return Object.entries(zaehle())
    .filter(([f, n]) => n > (erlaubt[f] || 0))
    .map(([f, n]) => `${f}: ${n} Kommas vor „und“/„oder“, erlaubt ${erlaubt[f] || 0}`);
}

module.exports = { zaehle, pruefe };
if (require.main === module) {
  if (process.argv.includes("--schreiben")) fs.writeFileSync(ERLAUBT, JSON.stringify(zaehle(), null, 1) + "\n");
  else { const f = pruefe(); console.log(f.join("\n") || "Keine neuen Kommas."); process.exitCode = f.length ? 1 : 0; }
}
