// Update 128: Seiten unter /bodenrichtwert/. Zahlen aus _data/brw/*.json, geschrieben von research/bodenrichtwerte/bauen.py
// (ein Befehl je Jahr, keine Abfrage beim amtlichen Dienst). Sätze je Ort: _data/bodenrichtwertTexte.js.
const fs = require("fs");
const path = require("path");
const texte = require("./bodenrichtwertTexte.js");
const kontakte = require("./kontakte.js");
const lies = (n) => JSON.parse(fs.readFileSync(path.join(__dirname, "brw", `${n}.json`), "utf8"));
const de = (n) => Number(n).toLocaleString("de-DE", { maximumFractionDigits: 2 });
const euro = (n) => (n === null || n === undefined ? "–" : `${de(n)} €`);
const proz = (p) => (p === null || p === undefined ? "–" : p === 0 ? "unverändert" : `${p > 0 ? "+" : "−"}${Math.abs(p).toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`);
const wechsel = (z) => (z.vor ? Math.round((z.wert / z.vor - 1) * 1000) / 10 : null);
const RANG = { wohnen: 0, gemischt: 1, gewerbe: 2, sonst: 3 };

// Zonen nach Ortsteil oder Lage; innerhalb nach Nutzung und Name, nie nach Preis
function lagen(o, t) {
  const m = new Map();
  for (const z of o.zonen) {
    if (z.gruppe === "sonst") continue;
    let lage = t.lage ? t.lage(z) : null;
    if (!lage) lage = (z.ortsteil && z.ortsteil !== o.name ? z.ortsteil.split(" und ")[0] : t.kern) || o.name;
    let name = z.name.startsWith(`${lage}, `) ? z.name.slice(lage.length + 2) : z.name;
    if (z.zusatz) name += `, ${z.zusatz}`;
    const nutzung = z.bau ? `${z.bau === "haus" ? "Häuser" : "Mehrfamilienhäuser"}, GFZ ${de(z.gfz)}` : z.art + (z.gfz ? `, GFZ ${de(z.gfz)}` : "");
    const p = wechsel(z);
    if (!m.has(lage)) m.set(lage, []);
    m.get(lage).push({ nr: z.nr, name, nutzung, rang: RANG[z.gruppe] * 2 + (z.bau === "mfh" ? 1 : 0), wert: euro(z.wert), vor: z.vor ? euro(z.vor) : "–", proz: z.vor ? proz(p) : "neue Zone", neu: z.neu, zahl: z.wert });
  }
  return [...m].map(([name, zonen]) => {
    zonen.sort((a, b) => a.rang - b.rang || a.name.localeCompare(b.name, "de"));
    const w = zonen.map((z) => z.zahl), min = Math.min(...w), max = Math.max(...w);
    return { name, zonen, spanne: min === max ? euro(min) : `${de(min)} bis ${euro(max)}` };
  }).sort((a, b) => (b.name === t.kern) - (a.name === t.kern) || a.name.localeCompare(b.name, "de"));
}

// Linien als SVG beim Bauen: funktioniert ohne Skript. Eine oder zwei Linien, beide mit derselben Achse.
// Zwei Fassungen: breit und fürs Handy, damit die Schrift lesbar bleibt und nichts seitlich wischt
const linien = (reihen, titel) => zeichne(reihen, titel, false) + zeichne(reihen, titel, true);
function zeichne(reihen, titel, schmal) {
  const B = schmal ? 350 : 760, H = schmal ? 260 : 320, l = schmal ? 44 : 62, r = schmal ? 84 : 118, o = 26, u = 34;
  const jahre = reihen[0].werte.map((w) => w.jahr), j0 = jahre[0], j1 = jahre[jahre.length - 1];
  const max = Math.max(...reihen.flatMap((x) => x.werte.map((w) => w.median)));
  const schritt = [20, 25, 50, 100, 200, 250, 500, 1000].find((s) => max / s <= 5), oben = Math.ceil(max / schritt) * schritt;
  const x = (j) => l + ((j - j0) / (j1 - j0)) * (B - l - r), y = (v) => H - u - (v / oben) * (H - o - u);
  let s = "";
  for (let v = 0; v <= oben; v += schritt) s += `<line class="g" x1="${l}" x2="${B - r}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/><text class="a" x="${l - 10}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${de(v)}</text>`;
  jahre.filter((j) => (j1 - j) % (schmal ? 8 : 4) === 0).forEach((j) => { s += `<text class="a" x="${x(j).toFixed(1)}" y="${H - 10}" text-anchor="middle">${j}</text>`; });
  const ende = reihen.map((q) => y(q.werte[q.werte.length - 1].median));
  if (ende.length === 2 && Math.abs(ende[0] - ende[1]) < 40) { const m = (ende[0] + ende[1]) / 2, k = ende[0] < ende[1] ? -1 : 1; ende[0] = m + 20 * k; ende[1] = m - 20 * k; }
  reihen.forEach((q, i) => {
    const letzte = q.werte[q.werte.length - 1];
    s += `<path class="l l${i + 1}" d="M${q.werte.map((w) => `${x(w.jahr).toFixed(1)} ${y(w.median).toFixed(1)}`).join("L")}"/>`;
    s += q.werte.map((w) => `<circle class="p p${i + 1}" cx="${x(w.jahr).toFixed(1)}" cy="${y(w.median).toFixed(1)}" r="${w === letzte ? 5 : schmal ? 2 : 3}"><title>${q.name ? `${q.name}, ` : ""}${w.jahr}: ${euro(w.median)} je m²</title></circle>`).join("");
    s += `<text class="e" x="${B - r + 14}" y="${(ende[i] + (q.name ? -2 : 5)).toFixed(1)}">${euro(letzte.median)}</text>${q.name ? `<text class="a" x="${B - r + 14}" y="${(ende[i] + 14).toFixed(1)}">${q.kurz}</text>` : ""}`;
  });
  return `<svg class="fgs-brw-linien${schmal ? " fgs-brw-linien--schmal" : ""}" viewBox="0 0 ${B} ${H}" role="img" aria-label="${titel}">${s}</svg>`;
}

const u = lies("uebersicht"), J = u.jahr;
// Die handgeschriebenen Sätze gelten für genau einen Stichtag. Passt das Jahr nicht, bricht der Bau ab, damit nie alte Sätze neben
// neuen Werten stehen. FG_BRW_PROBE=1 lässt sie für den Probelauf weg (Update 130 §3, research/bodenrichtwerte/stichtag.py).
const PROBE = process.env.FG_BRW_PROBE === "1" && texte.stand !== J;
if (texte.stand !== J && !PROBE) throw new Error(`[bodenrichtwerte] Werte von ${J}, aber Sätze von ${texte.stand}: _data/bodenrichtwertTexte.js neu schreiben und stand auf ${J} setzen`);

const LIZENZ = {
  berlin: { text: `Quelle: Gutachterausschuss für Grundstückswerte in Berlin, Geoportal Berlin, Stichtag 01.01.${J}, eigene Auswertung`, lizenz: "Datenlizenz Deutschland Zero 2.0", url: "https://www.govdata.de/dl-de/zero-2-0", amt: "https://fbinter.stadt-berlin.de/boris/", wer: "Gutachterausschuss für Grundstückswerte in Berlin" },
  brandenburg: { text: `Quelle: © Gutachterausschüsse für Grundstückswerte Brandenburg, LGB, dl-de/by-2-0, Stichtag 01.01.${J}, eigene Auswertung`, lizenz: "Datenlizenz Deutschland Namensnennung 2.0", url: "https://www.govdata.de/dl-de/by-2-0", amt: "https://boris.brandenburg.de/", wer: "Gutachterausschüsse für Grundstückswerte im Land Brandenburg" }
};
// Der nächste Stichtag: Veröffentlicht wird meist im Frühjahr
const FRAGE_NEU = { q: `Wann erscheinen die Bodenrichtwerte für ${J + 1}?`, a: `Sie gelten zum 1. Januar ${J + 1} und werden im Frühjahr ${J + 1} erwartet. Den Termin legt der Gutachterausschuss fest.` };

const platzhalter = (slug) => ({ auffaellt: [1, 2, 3].map((n) => `Probelauf ${slug}, Satz ${n} wird von Hand geschrieben.`), hoechste: "Probelauf, wird von Hand geschrieben.", verlauf: "Probelauf, wird von Hand geschrieben." });

// Update 133 A: Gebiete im Umkreis, unten auf der Seite verlinkt
const NAHE = { "steglitz-zehlendorf": ["teltow-flaeming", "potsdam-mittelmark"], falkensee: ["havelland", "oberhavel"], teltow: ["potsdam-mittelmark", "teltow-flaeming"],
  "bernau-bei-berlin": ["eberswalde", "maerkisch-oderland"], oranienburg: ["oberhavel", "eberswalde"], berlin: ["oder-spree", "dahme-spreewald"] };
function seite(slug) {
  const o = lies(slug), t = PROBE ? { ...texte[slug], ...platzhalter(slug) } : texte[slug], berlin = o.land === "berlin", h = berlin ? o.haus : o.wohnen, m = berlin ? o.mfh : null;
  const gebiet = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "content", "gebiete", `${t.gebiet}.json`), "utf8"));
  const min = m ? Math.min(h.min, m.min) : h.min, max = m ? Math.max(h.max, m.max) : h.max;
  const antwort = m
    ? [`In ${o.name} liegen die amtlichen Bodenrichtwerte für Häuser zum 1. Januar ${J} zwischen ${de(h.min)} und ${euro(h.max)} je m², für Mehrfamilienhäuser zwischen ${de(m.min)} und ${euro(m.max)}.`, `Der mittlere Wert der ${h.n} Zonen für Häuser beträgt ${euro(h.median)}. Vor einem Jahr waren es ${euro(h.medianVor)}.`, `Bei den ${m.n} Zonen für Mehrfamilienhäuser ${m.median === m.medianVor ? `sind es wie im Vorjahr ${euro(m.median)}` : `sind es ${euro(m.median)} nach ${euro(m.medianVor)}`}.`].join(" ")
    : `In ${o.name} liegen die amtlichen Bodenrichtwerte für Wohnbauland zum 1. Januar ${J} zwischen ${de(h.min)} und ${euro(h.max)} je m². Der mittlere Wert der ${h.n} Zonen beträgt ${euro(h.median)}. Vor einem Jahr waren es ${h.median === h.medianVor ? "ebenfalls " : ""}${euro(h.medianVor)}.`;
  const reihen = m ? [{ name: "Häuser", kurz: "Häuser", werte: o.verlauf.haus }, { name: "Mehrfamilienhäuser", kurz: "Mehrfamilien", werte: o.verlauf.mfh }] : [{ werte: o.verlauf }];
  const person = gebiet.kontakt, url = `/bodenrichtwert/${slug}/`;
  const faq = [{ q: `Wie hoch ist der Bodenrichtwert in ${o.name}?`, a: m ? `Für Häuser liegt er zwischen ${de(h.min)} und ${euro(h.max)} je m², für Mehrfamilienhäuser zwischen ${de(m.min)} und ${euro(m.max)}. Die mittleren Werte sind ${euro(h.median)} und ${euro(m.median)}, Stand 1. Januar ${J}.` : `Für Wohnbauland liegt er je nach Lage zwischen ${de(h.min)} und ${euro(h.max)} je m². Der mittlere Wert der ${h.n} Zonen ist ${euro(h.median)}, Stand 1. Januar ${J}.` },
    { q: `Welche Lage in ${o.name} hat den höchsten Bodenrichtwert?`, a: t.hoechste }, FRAGE_NEU,
    { q: "Ist der Bodenrichtwert der Verkaufspreis?", a: t.verkaufspreis }];
  for (const [k, v] of Object.entries({ antwort, hoechste: t.hoechste, auffaellt: t.auffaellt })) if (!v || /undefined|NaN|null/.test(String(v))) throw new Error(`[bodenrichtwerte] ${slug}: ${k} unvollständig`);
  if (t.auffaellt && t.auffaellt.length < 3) throw new Error(`[bodenrichtwerte] ${slug}: weniger als drei eigene Sätze`);
  return { slug, name: o.name, url, berlin, stufe: o.stufe, title: `Bodenrichtwert ${o.name} ${J}: Werte und Karte`,
    description: `Bodenrichtwerte in ${o.name} zum 1. Januar ${J}: von ${de(min)} bis ${de(max)} € je m². Mit Karte, Entwicklung und Rechner für Ihr Grundstück.`,
    h1: `Bodenrichtwert in ${o.name} ${J}`, antwort, neueZonen: h.n - h.nVor, auffaellt: t.auffaellt, faq, lagen: o.zonen ? lagen(o, t) : null, anzahl: o.zonen ? o.zonen.filter((z) => z.gruppe !== "sonst").length : 0,
    hatAussen: Boolean(o.zonen && o.zonen.some((z) => z.aussen)), hatSan: Boolean(o.zonen && o.zonen.some((z) => z.san)), hatNeu: Boolean(o.zonen && o.zonen.some((z) => z.neu)),
    chart: linien(reihen, `Mittlerer Bodenrichtwert in ${o.name} von ${reihen[0].werte[0].jahr} bis ${J}, alle Werte stehen in der Tabelle darunter`),
    verlauf: reihen[0].werte.map((w, i) => ({ jahr: w.jahr, a: euro(w.median), na: w.n, b: m ? euro(reihen[1].werte[i].median) : null, nb: m ? reihen[1].werte[i].n : null })).reverse(), seit: reihen[0].werte[0].jahr,
    verlaufSatz: t.verlauf, preise: (t.preise || []).map((i) => gebiet.zahlen[i]).map((z) => ({ ...z, detail: z.detail.split(/(?<=[.])\s+(?=[A-ZÄÖÜ])/).filter((s) => !/Erfahrung|erzielen nur/.test(s)).join(" ") + (t.preisZusatz && t.preisZusatz[z.label] ? ` ${t.preisZusatz[z.label]}` : "") })),
    person, kontakt: kontakte[person], gebietUrl: `/standorte/${gebiet.slug}/`, gebietName: gebiet.name, formular: `/immobilienbewertung/#ort=${encodeURIComponent(o.name)}`,
    quelle: LIZENZ[o.land], import_: o.import_, karte: slug, suche: berlin ? "berlin" : slug, adressen: o.adressen, nahe: NAHE[slug] || [] };
}

const pilot = ["steglitz-zehlendorf", "falkensee", "teltow", "bernau-bei-berlin", "oranienburg"];
const orte = pilot.map(seite), berlin = seite("berlin");
const seiten = new Set([...pilot]);
const zeile = (o, k, gruppe) => k && { slug: o.slug, name: o.name, url: seiten.has(o.slug) ? `/bodenrichtwert/${o.slug}/` : null, gruppe, n: k.n, min: k.min, median: k.median ?? null, max: k.max, proz: k.proz ?? null, t: { min: euro(k.min), median: k.median ? euro(k.median) : "–", max: euro(k.max), proz: k.proz === undefined ? "–" : proz(k.proz) } };
const start = PROBE ? { ...texte.start, bewegungen: platzhalter("start").auffaellt } : texte.start;
const kw = lies("koenigs-wusterhausen"), kwT = texte["koenigs-wusterhausen"];

// Kein Satz steht auf zwei Seiten (Update 128 §4)
const gesehen = new Map();
for (const s of [...orte, berlin, { slug: "start", auffaellt: start.bewegungen }]) for (const satz of s.auffaellt.join(" ").split(/(?<=[.])\s+/)) {
  if (gesehen.has(satz)) throw new Error(`[bodenrichtwerte] gleicher Satz auf ${gesehen.get(satz)} und ${s.slug}: ${satz}`);
  gesehen.set(satz, s.slug);
}

const csv = `/bodenrichtwert-daten/bodenrichtwerte-berlin-brandenburg-${J}.csv`;
const HOST = "https://fg-realestate.de";
const datensatz = (url, name, description, l, land, von) => ({ "@type": "Dataset", "@id": `${HOST}${url}#daten`, name, description, url: `${HOST}${url}`, inLanguage: "de", isAccessibleForFree: true, license: l.map((x) => x.url), creditText: l.map((x) => x.text).join("; "), isBasedOn: l.map((x) => x.amt), temporalCoverage: `${von}/${J}-01-01`, dateModified: u.import_, spatialCoverage: { "@type": "Place", name: land }, creator: { "@type": "Organization", name: "Fischer & Geserich Real Estate GmbH", url: `${HOST}/` }, distribution: { "@type": "DataDownload", encodingFormat: "text/csv", contentUrl: `${HOST}${csv}` } });
const krumen = (...l) => ({ "@type": "BreadcrumbList", itemListElement: l.map(([name, url], i) => ({ "@type": "ListItem", position: i + 1, name, ...(url ? { item: `${HOST}${url}` } : {}) })) });
const graph = (...g) => JSON.stringify({ "@context": "https://schema.org", "@graph": g }).replace(/</g, "\\u003c");
for (const s of [berlin, ...orte]) s.schema = graph(datensatz(s.url, s.h1, s.description, [s.quelle], s.name, s.berlin ? "2002-01-01" : "2010-01-01"), krumen(["Startseite", "/"], ["Bodenrichtwerte", "/bodenrichtwert/"], [s.name]));

module.exports = {
  jahr: J, vorjahr: J - 1,
  seiten: [berlin, ...orte], csv,
  schemaStart: graph(datensatz("/bodenrichtwert/", `Bodenrichtwerte in Berlin und Brandenburg ${J}`, `Niedrigster, mittlerer und höchster Bodenrichtwert zum 1. Januar ${J} für die Berliner Bezirke und 30 Orte in Brandenburg, mit Veränderung zum Vorjahr.`, [LIZENZ.berlin, LIZENZ.brandenburg], "Berlin und Brandenburg", `${J - 1}-01-01`), krumen(["Startseite", "/"], ["Bodenrichtwerte"])),
  orte, berlin, start, lizenz: LIZENZ, import_: u.import_,
  tabelleBerlin: u.bezirke.flatMap((b) => [zeile(b, b.haus, "Häuser"), zeile(b, b.mfh, "Mehrfamilienhäuser")]).filter(Boolean),
  tabelleBrandenburg: u.orte.map((o) => zeile(o, o.wohnen, "Wohnbauland")).sort((a, b) => a.name.localeCompare(b.name, "de")),
  kw: { ...kw.wohnen, t: { min: de(kw.wohnen.min), max: euro(kw.wohnen.max), median: euro(kw.wohnen.median), vor: euro(kw.wohnen.medianVor) }, lagen: lagen(kw, kwT), quelle: LIZENZ.brandenburg },
  // Links von den Gebietsseiten: Slug der Gebietsseite -> neue Seite
  zuGebiet: Object.fromEntries([...orte, berlin].map((s) => [s.gebietUrl.replace(/^\/standorte\/|\/$/g, ""), { url: s.url, name: s.name }]))
};
