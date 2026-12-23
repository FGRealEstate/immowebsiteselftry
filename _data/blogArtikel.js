// Blogartikel im neuen Design (Brief Design-Pass §4.8).
// Quelle bleibt die Ausgabe von Blogs/design-muster/_build/live.py in blog/<slug>/index.html:
// Text, Grafiken, Fragen, Quellen und JSON-LD kommen wörtlich von dort und werden hier nicht geändert.
// Übernommen wird nur der Artikel selbst; Kopf, Menü, Lesemodus, Seitenleisten und Fuß der alten
// Vorlage fallen weg, die liefert base.njk. Passt die Vorlage nicht mehr, bricht der Build ab.
const fs = require("fs");
const path = require("path");
const posts = require("./blog"); // Update 42 §2: nur die Artikel, die heute erscheinen
const nav = require("./nav.js");
const kontakte = require("./kontakte.js");

// Bezeichnung und Notiz einer Leistung wie im Menü
const menuItems = nav.menu.flatMap((g) => g.items);
const leistung = (href) => {
  if (href === "/immobilienbewertung/") return { href, label: "Kostenlose Immobilienbewertung", note: "Marktwert meist am selben Tag" };
  const item = menuItems.find((i) => i.href === href);
  if (!item) throw new Error(`blogArtikel: Leistung ${href} nicht im Menü`);
  return { href, label: item.label, note: item.note };
};

const ENT = { amp: "&", lt: "<", gt: ">", quot: "\"", "#39": "'", nbsp: " ", shy: "" };
const text = (html) => html.replace(/<[^>]+>/g, "").replace(/&(amp|lt|gt|quot|#39|nbsp|shy);/g, (m, e) => ENT[e]).trim();

// Leistungen je Kategorie (Brief §4.8: verwandte Leistungen am Ende) und Ansprechpartner (Brief §4.0)
const KATEGORIEN = {
  "finanzierung": { kontakt: "timon", button: "gespraech", leistungen: ["/finanzierungsberatung", "/kapitalanlage", "/ankaufsberatung"] },
  "kauf-kapitalanlage": { kontakt: "lennart", button: "gespraech", leistungen: ["/kapitalanlage", "/ankaufsberatung", "/kaufen"] },
  "bewertung-markt": { kontakt: "lennart", button: "bewertung", leistungen: ["/immobilienbewertung/", "/verkaufen", "/ankaufsberatung"] },
  "vermietung": { kontakt: "lennart", button: "gespraech", leistungen: ["/vermieten", "/betreuung-nach-dem-kauf/", "/kapitalanlage"] },
  // Brief 18 (11.12.2026): neue Rubrik Verkauf (Lennart); Knopf wie bei Bewertung & Markt
  "verkauf": { kontakt: "lennart", button: "bewertung", leistungen: ["/immobilienbewertung/", "/verkaufen", "/ankaufsberatung"] },
  "steuern": { kontakt: "timon", button: "gespraech", leistungen: ["/kapitalanlage", "/finanzierungsberatung", "/betreuung-nach-dem-kauf/"] }
};

// Ende des festen Skripts der Vorlage (Menü, Lesemodus, Fortschritt); danach stehen die Skripte der Artikelgrafiken.
const SKRIPT_ENDE = 'addEventListener("scroll",function(){tick();shrink()},{passive:true});tick();shrink();\n})();';

function eins(html, re, slug, was) {
  const m = html.match(re);
  if (!m) throw new Error(`blogArtikel ${slug}: ${was} nicht gefunden`);
  return m;
}

/** "2026-10-22" → "2026-10-22T00:00:00+02:00": Mitternacht in Berlin, Versatz des Tages (MEZ oder MESZ). */
function mitZeitzone(tag) {
  const versatz = new Intl.DateTimeFormat("en", { timeZone: "Europe/Berlin", timeZoneName: "longOffset" })
    .formatToParts(new Date(`${tag}T00:00:00+01:00`)).find((t) => t.type === "timeZoneName").value.replace("GMT", "");
  return `${tag}T00:00:00${versatz || "+00:00"}`;
}

function artikel(post) {
  const slug = post.slug;
  const html = fs.readFileSync(path.join("blog", slug, "index.html"), "utf8");
  const kopf = html.slice(0, html.indexOf("</head>"));

  const kat = eins(html, /<a class="tag" href="\.\.\/#([a-z-]+)">([^<]*)<\/a>/, slug, "Kategorie");
  if (!KATEGORIEN[kat[1]]) throw new Error(`blogArtikel ${slug}: Kategorie ${kat[1]} ohne Zuordnung`);
  const lead = eins(html, /<figure class="lead-img"[^>]*>\s*<img src="([^"]+)" alt="([^"]*)" width="(\d+)" height="(\d+)"/, slug, "Aufmacherbild");
  // Livegang 31.10.2026: Ist das Titelbild ein Lizenzfoto (A7), steht die Bildzeile von artikel.py in der figure.
  const leadBild = (html.match(/<figure class="lead-img"[^>]*>\s*<img [^>]*>(<figcaption>Foto: [\s\S]*?<\/figcaption>)?\s*<\/figure>/) || [])[1];
  const dl = eins(html, /<p class="dateline"><span>(.*?)<\/span><span class="by">(.*?)<\/span><\/p>/, slug, "Datumszeile");

  const tocHtml = eins(html, /<nav class="toc" aria-label="Inhalt">([\s\S]*?)<\/nav>/, slug, "Inhaltsverzeichnis")[1];
  const toc = [...tocHtml.matchAll(/<a href="(#[^"]+)"(?: class="sub")?>(.*?)<\/a>/g)].map((m) => ({ href: m[1], label: m[2] }));

  const start = html.indexOf('<article class="body">');
  const ende = html.indexOf("</article>", start);
  if (start < 0 || ende < 0) throw new Error(`blogArtikel ${slug}: Artikeltext nicht gefunden`);
  const body = html.slice(start + '<article class="body">'.length, ende).trim();
  if (body.includes("<article")) throw new Error(`blogArtikel ${slug}: verschachtelter Artikel`);
  // Links der Vorlage auf die alte Übersicht zeigen auf /blog/, Links auf fg-realestate.de bleiben auf der
  // eigenen Seite (wichtig für die Testumgebung); der Linktext ändert sich nicht.
  const bodyNeu = body
    .replace(/href="\.\.\/(#[a-z-]+)?"/g, (m, anker) => `href="/blog/${anker || ""}"`)
    .replace(/href="https:\/\/fg-realestate\.de\//g, 'href="/')
    // Update 42 §2: live.py schreibt auch Artikel, die bereit sind, aber erst später erscheinen. Ein Link auf einen
    // solchen Artikel wird bis zu seinem Datum zu Text, wie live.py es mit Artikeln macht, die nicht bereit sind.
    .replace(/<a (?:class="[^"]*" )?href="\.\.\/([a-z0-9-]+)\/[^"]*"[^>]*>([\s\S]*?)<\/a>/g,
      (m, ziel, linktext) => (erscheint.has(ziel) ? m : linktext));

  const bodyMitLexikon = lexikonVerlinken(bodyNeu);
  const css = (kopf.match(/<style>\n?([\s\S]*?)<\/style>/) || [, ""])[1].trim();
  const skripte = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const fest = skripte.find((s) => s.includes(SKRIPT_ENDE));
  if (!fest) throw new Error(`blogArtikel ${slug}: Skript der Vorlage nicht erkannt`);
  const js = fest.slice(fest.indexOf(SKRIPT_ENDE) + SKRIPT_ENDE.length).trim();

  const jsonld = JSON.parse(eins(html, /<script type="application\/ld\+json">\n([\s\S]*?)\n<\/script>/, slug, "JSON-LD")[1]);
  // Update 35 B3: Datum im JSON-LD mit Uhrzeit und Zeitzone (Rich Results Test: „Zeitzone fehlt“). live.py führt
  // nur den Tag; daraus wird 00:00 Uhr deutscher Zeit, mit Sommer- oder Winterzeit des Tages. Das sichtbare Datum,
  // die Sortierung und die Sitemap (blog.js) bleiben beim Tag.
  // Update 42 §2: Die Daten des Artikels kommen aus dem Plan (Tag, an dem er erscheint), auch wenn er verschoben wurde.
  for (const knoten of [].concat(jsonld)) {
    if (knoten && knoten["@type"] === "Article") {
      knoten.datePublished = post.datePublished;
      knoten.dateModified = post.dateModified;
    }
    for (const feld of ["datePublished", "dateModified"]) {
      if (knoten && /^\d{4}-\d{2}-\d{2}$/.test(knoten[feld] || "")) knoten[feld] = mitZeitzone(knoten[feld]);
    }
  }
  // Autor (Update 4, 3.3): Person aus dem JSON-LD von artikel.py, erst nach Zustimmung von Timon und Lennart
  // (AUTOREN_FREIGEGEBEN). Zugeordnet über die Profiladresse; bis dahin ist der Autor die Firma und autor bleibt null.
  const verfasser = [].concat(jsonld).map((x) => x && x.author).find(Boolean);
  let autor = null;
  if (verfasser && verfasser["@type"] === "Person") {
    const pfad = String(verfasser.url || "").replace(/^https:\/\/fg-realestate\.de/, "");
    const key = Object.keys(kontakte).find((k) => kontakte[k].profile && kontakte[k].profile.href === pfad);
    if (!key) throw new Error(`blogArtikel ${slug}: Autor ${verfasser.name} ohne Profil in kontakte.js`);
    autor = { key, name: verfasser.name, url: pfad };
  }
  const woerter = text(body.replace(/<(style|script)[\s\S]*?<\/\1>/g, " ").replace(/</g, " <")).split(/\s+/).filter(Boolean).length;

  return {
    ...post,
    title: text(eins(kopf, /<title>(.*?)<\/title>/, slug, "Titel")[1]),
    description: text(eins(kopf, /<meta name="description" content="([^"]*)">/, slug, "Beschreibung")[1]),
    crumb: eins(html, /<nav class="crumbs"[^>]*>[\s\S]*?<span>(.*?)<\/span><\/nav>/, slug, "Brotkrume")[1],
    katId: kat[1],
    katLabel: kat[2],
    kat: KATEGORIEN[kat[1]],
    leistungen: KATEGORIEN[kat[1]].leistungen.map(leistung),
    h1: eins(html, /<div class="head">[\s\S]*?<h1>(.*?)<\/h1>/, slug, "H1")[1],
    stand: dl[1],
    by: dl[2].replace(/href="https:\/\/fg-realestate\.de\//g, 'href="/'),
    autor,
    minuten: Number(eins(html, /<span class="pill">(\d+) Min\. Lesezeit<\/span>/, slug, "Lesezeit")[1]),
    lead: { src: lead[1], alt: lead[2], width: lead[3], height: lead[4], caption: leadBild ? leadBild.slice("<figcaption>".length, -"</figcaption>".length) : null },
    toc,
    woerter,
    zeigeToc: woerter > 1200,
    body: ebenen(bodyMitLexikon),
    css,
    js,
    jsonld
  };
}

// Update 110: Die Grafik über dem Text hat eine H3 vor der ersten H2. Aussehen und Text bleiben, nur die Ebene stimmt jetzt.
function ebenen(body) {
  const h2 = body.search(/<h2\b/);
  const bis = h2 < 0 ? body.length : h2;
  return body.slice(0, bis).replace(/<h3\b(?![^>]*aria-level)/g, '<h3 aria-level="2"') + body.slice(bis);
}

const erscheint = new Set(posts.map((p) => p.slug));

// Update 106 §5.5: Die erste Erwähnung eines Lexikonbegriffs in einem Absatz führt zum Eintrag. Höchstens 15 je Artikel,
// zuerst die Begriffe mit den wenigsten Links, damit möglichst jeder Eintrag aus mindestens zwei Artikeln erreichbar ist.
const lexikonZaehler = {};
function lexikonVerlinken(body) {
  const { muster } = require("./lexikonLinks.js");
  const begriffe = require("./labContent.js")().lexicon
    .map((e) => ({ slug: e.slug, re: muster(e.term), lang: e.term.length }))
    .filter((e) => !body.includes(`lexikon/${e.slug}/`))
    .sort((a, b) => (lexikonZaehler[a.slug] || 0) - (lexikonZaehler[b.slug] || 0) || b.lang - a.lang);
  let frei = 15;
  for (const e of begriffe) {
    if (!frei) break;
    let gesetzt = false;
    body = body.replace(/(<p\b[^>]*>)([\s\S]*?)(<\/p>)/g, (ganz, auf, innen, zu) => {
      if (gesetzt || /class="(?:dateline|quelle|source|note-src)/.test(auf)) return ganz;
      // Nur Text außerhalb von Links und Tags
      const teile = innen.split(/(<a\b[\s\S]*?<\/a>|<[^>]+>)/);
      for (let i = 0; i < teile.length && !gesetzt; i += 2) {
        const m = teile[i].match(e.re);
        if (!m) continue;
        teile[i] = `${teile[i].slice(0, m.index)}<a href="/lexikon/${e.slug}/">${m[0]}</a>${teile[i].slice(m.index + m[0].length)}`;
        gesetzt = true;
      }
      return auf + teile.join("") + zu;
    });
    if (gesetzt) { frei--; lexikonZaehler[e.slug] = (lexikonZaehler[e.slug] || 0) + 1; }
  }
  return body;
}

// Update 117 B2: Kasten mit dem nächsten Schritt vor der dritten H2 (nach dem zweiten Abschnitt), bei kurzen Artikeln vor der letzten.
function mitTrennung(a) {
  const stellen = [...a.body.matchAll(/<h2\b/g)].map((m) => m.index);
  const schnitt = stellen[Math.min(2, stellen.length - 1)];
  return schnitt === undefined ? { ...a, bodyVor: a.body, bodyNach: "" } : { ...a, bodyVor: a.body.slice(0, schnitt), bodyNach: a.body.slice(schnitt) };
}
module.exports = () => posts.map(artikel).map(mitTrennung);
// Update 44 §2.1: dieselbe Zuordnung Kategorie → Leistungsseiten für „Mehr dazu im Wissen“ (_data/wissen.js)
module.exports.KATEGORIEN = KATEGORIEN;
