// Update 107 §5: Bauzinsen aus dem EZB Data Portal (kostenlos, ohne Schlüssel). Jeder Build holt die vier Reihen; der tägliche
// Build (netlify/functions/taeglicher-build.js) hält die Seite damit aktuell. Antwortet die EZB nicht, gilt der eingecheckte
// Stand content/bauzinsen-cache.json; die Seite nennt immer den Monat der Zahlen und den Tag des Abrufs.
const cache = require("../content/bauzinsen-cache.json");

// Update 117: der Verlauf zeigt alle vier Reihen über 24 Monate. Geholt werden 26, falls eine Reihe einen Monat früher endet.
const VERLAUF_MONATE = 24;
const HOLEN_MONATE = 26;
// klasse: Farbe und Strichart im Diagramm (css/fg-system.css, .fgs-verlauf); kurz: Name am Linienende auf dem Handy
const REIHEN = [
  { code: "F", label: "variabel oder bis 1 Jahr", kurz: "bis 1 Jahr", klasse: "bis1" },
  { code: "I", label: "über 1 bis 5 Jahre", kurz: "1 bis 5 J.", klasse: "bis5" },
  { code: "O", label: "über 5 bis 10 Jahre", kurz: "5 bis 10 J.", klasse: "bis10" },
  { code: "P", label: "über 10 Jahre", kurz: "über 10 J.", klasse: "ab10" }
];
const schluessel = (code) => `MIR.M.DE.B.A2C.${code}.R.A.2250.EUR.N`;

// CSV mit Anführungszeichen (Titelspalten enthalten Kommas)
const zeile = (s) => (s.match(/("(?:[^"]|"")*"|[^,]*)(,|$)/g) || []).map((f) => f.replace(/,$/, "").replace(/^"|"$/g, ""));

async function holen(code) {
  const url = `https://data-api.ecb.europa.eu/service/data/MIR/${schluessel(code).slice(4)}?lastNObservations=${HOLEN_MONATE}&format=csvdata`;
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const [kopf, ...zeilen] = (await res.text()).trim().split(/\r?\n/);
  const k = zeile(kopf);
  const [iT, iW, iS] = ["TIME_PERIOD", "OBS_VALUE", "OBS_STATUS"].map((n) => k.indexOf(n));
  const werte = {};
  for (const z of zeilen) {
    const f = zeile(z);
    const wert = Number(f[iW]);
    if (/^\d{4}-\d{2}$/.test(f[iT]) && wert > 0 && wert < 25) werte[f[iT]] = [wert, f[iS]];
  }
  if (Object.keys(werte).length < VERLAUF_MONATE) throw new Error(`weniger als ${VERLAUF_MONATE} Monate`);
  return werte;
}

const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const monat = (m) => `${MONATE[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`;
const prozent = (n) => `${n.toFixed(2).replace(".", ",")}\u00a0%`;
const ganz = (n) => `${n.toLocaleString("de-DE", { maximumFractionDigits: 0 })}\u00a0€`;
const euro = (n) => `${n.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\u00a0€`;

// Update 110/117: Verlauf der vier Zinsbindungen als SVG-Maße, einmal fürs Handy und einmal breit (Schrift bleibt so lesbar).
// Die Namen stehen an den Linienenden. Liegen Endwerte dicht beieinander, rücken die Namen auseinander und eine
// Hilfslinie führt zum Punkt.
const KURZ = ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sept.", "Okt.", "Nov.", "Dez."];
const nr = (m) => Number(m.slice(0, 4)) * 12 + Number(m.slice(5));

// Wunschhöhen (sortiert) so verteilen, dass zwischen zwei Namen mindestens `abstand` liegt und alle in [oben, unten] bleiben
function verteilen(hoehen, abstand, oben, unten) {
  const y = [...hoehen];
  for (let i = 0; i < y.length; i++) y[i] = Math.max(y[i], i ? y[i - 1] + abstand : oben);
  for (let i = y.length - 1; i >= 0; i--) y[i] = Math.min(y[i], i < y.length - 1 ? y[i + 1] - abstand : unten);
  return y.map((v) => +v.toFixed(1));
}

function verlauf(reihen, neu) {
  const monate = Object.keys(reihen.O).filter((m) => m <= neu && REIHEN.every((r) => reihen[r.code][m])).sort().slice(-VERLAUF_MONATE);
  const letzter = VERLAUF_MONATE - 1;
  // nur zeichnen, wenn kein Monat fehlt
  if (monate.length < VERLAUF_MONATE || nr(monate[letzter]) - nr(monate[0]) !== letzter) return null;
  const wert = (r, m) => reihen[r.code][m][0];
  const alle = REIHEN.flatMap((r) => monate.map((m) => wert(r, m)));
  const spanne = Math.max(...alle) - Math.min(...alle);
  const schritt = spanne > 3 ? 1 : spanne > 1 ? 0.5 : 0.25;
  const min = Math.floor((Math.min(...alle) - 0.05) / schritt) * schritt;
  const max = Math.ceil((Math.max(...alle) + 0.05) / schritt) * schritt;
  const bild = ({ art, w, h, l, r, jeder, zweizeilig }) => {
    const o = 14, u = 30, breite = w - l - r, unten = h - u;
    const x = (i) => +(l + (i * breite) / letzter).toFixed(1);
    const y = (v) => +(o + ((max - v) * (unten - o)) / (max - min)).toFixed(1);
    const raster = [];
    for (let v = min; v <= max + 0.001; v += schritt) raster.push({ y: y(v), text: `${v.toFixed(schritt === 0.25 ? 2 : 1).replace(".", ",")}\u00a0%` });
    const sortiert = [...REIHEN].sort((a, b) => wert(b, neu) - wert(a, neu));
    const plaetze = verteilen(sortiert.map((n) => y(wert(n, neu))), zweizeilig ? 34 : 22, o + 6, unten - (zweizeilig ? 12 : 4));
    const tipp = { w: 244, h: 104 };
    return {
      art, w, h, l, rechts: w - r, unten, zweizeilig, tipp,
      raster,
      monate: monate.map((m, i) => ({ x: x(i), text: `${KURZ[+m.slice(5) - 1]} ${m.slice(2, 4)}`, zeigen: (letzter - i) % jeder === 0 && x(i) - 16 > l - 20 })),
      linien: REIHEN.map((n) => ({
        klasse: n.klasse, label: n.label, kurz: n.kurz,
        punkte: monate.map((m, i) => `${x(i)},${y(wert(n, m))}`).join(" "),
        ende: { x: x(letzter), y: y(wert(n, neu)), wert: prozent(wert(n, neu)), textY: plaetze[sortiert.indexOf(n)] }
      })),
      felder: monate.map((m, i) => ({
        x: +(x(i) - breite / letzter / 2).toFixed(1), w: +(breite / letzter).toFixed(1), mitte: x(i), titel: monat(m),
        // Kasten auf der freien Seite der Hilfslinie
        tippX: x(i) + 12 + tipp.w <= w ? x(i) + 12 : Math.max(0, +(x(i) - 12 - tipp.w).toFixed(1)),
        werte: sortiert.map((n) => ({ klasse: n.klasse, label: n.label, wert: prozent(wert(n, m)), y: y(wert(n, m)) }))
      }))
    };
  };
  // Tiefst- und Höchststand der Reihe, mit der auch die Raten gerechnet sind
  const o = REIHEN[2];
  const tief = monate.reduce((a, m) => (wert(o, m) <= wert(o, a) ? m : a));
  const hoch = monate.reduce((a, m) => (wert(o, m) >= wert(o, a) ? m : a));
  return {
    anzahl: VERLAUF_MONATE, von: monat(monate[0]), bis: monat(neu),
    tief: { monat: monat(tief), wert: prozent(wert(o, tief)) }, hoch: { monat: monat(hoch), wert: prozent(wert(o, hoch)) },
    bilder: [
      bild({ art: "handy", w: 342, h: 300, l: 42, r: 88, jeder: 6, zweizeilig: true }),
      bild({ art: "breit", w: 760, h: 360, l: 48, r: 216, jeder: 3, zweizeilig: false })
    ],
    zeilen: monate.map((m) => ({ monat: monat(m), werte: REIHEN.map((r) => prozent(wert(r, m))) })).reverse()
  };
}

// Update 117: Vergleich mit dem Vorjahr in Worten, damit der Text bei jeder Richtung stimmt
function richtung(reihen, neu, alt) {
  const d = REIHEN.map((r) => Math.sign(+(reihen[r.code][neu][0] - reihen[r.code][alt][0]).toFixed(2)));
  if (d.every((v) => v > 0)) return "Sie sind damit bei jeder Zinsbindung höher als ein Jahr zuvor";
  if (d.every((v) => v < 0)) return "Sie sind damit bei jeder Zinsbindung niedriger als ein Jahr zuvor";
  return "Gegenüber dem Vorjahr haben sie sich je nach Zinsbindung unterschiedlich entwickelt";
}

// Update 117: Häufige Fragen. Sichtbarer Text und FAQPage-Markup nehmen diese Liste. Zahlen nur aus den EZB-Reihen.
function fragen({ stand, heute, vorjahr, alt, guenstig, teuer }) {
  return [
    { q: "Wie hoch sind die Bauzinsen aktuell?",
      a: `Im ${stand} lagen die Bauzinsen in Deutschland im Durchschnitt zwischen ${heute[0]} und ${heute[1]}, je nach Zinsbindung. Im ${alt} waren es ${vorjahr[0]} bis ${vorjahr[1]}. Die Zahlen stammen aus der Zinsstatistik der Europäischen Zentralbank und erscheinen mit einigen Wochen Abstand. Das Angebot, das Sie heute bekommen, kann deshalb abweichen.` },
    { q: "Wie entwickeln sich die Bauzinsen 2027?",
      a: "Das kann niemand verlässlich vorhersagen, auch wir nicht. Deshalb nennen wir keine Zahl. Drei Dinge lohnt es sich zu beobachten: die Renditen langlaufender Bundesanleihen und Pfandbriefe, an denen sich lange Zinsbindungen orientieren, die Inflation im Euroraum und die Leitzinsbeschlüsse der EZB, die vor allem kurze Bindungen bewegen. Planen Sie Ihre Rate so, dass sie auch bei einem höheren Zins tragbar bleibt." },
    { q: "Welche Zinsbindung ist gerade am günstigsten?",
      a: `Im ${stand} war der Durchschnittszins bei der Zinsbindung „${guenstig.label}“ mit ${guenstig.wert} am niedrigsten und bei „${teuer.label}“ mit ${teuer.wert} am höchsten. Der niedrigste Zins ist aber nicht immer die beste Wahl. Es kommt auch darauf an, wie lange Sie die Immobilie halten wollen und wie viel Restschuld am Ende bleibt. Mehr dazu steht im Lexikon unter <a href="/lexikon/zinsbindung/">Zinsbindung</a>.` },
    { q: "Kann ich mir den Zins für die Anschlussfinanzierung schon heute sichern?",
      a: "Ja, mit einem <a href=\"/lexikon/forward-darlehen/\">Forward-Darlehen</a>. Laut Finanztip (Stand 16.09.2026) geht das meist bis zu 60 Monate vor Ende der Zinsbindung. Für die Vorlaufzeit kann die Bank einen Aufschlag verlangen. Sinken die Zinsen bis dahin, zahlen Sie mehr als ohne Forward-Darlehen, denn an den Vertrag sind Sie gebunden." },
    { q: "Warum weicht mein Angebot vom Durchschnitt der EZB ab?",
      a: "Die Statistik fasst alle neuen Wohnungsbaukredite einer Laufzeitgruppe zusammen, vom kleinen bis zum großen Darlehen. Ihre Bank rechnet mit Ihren Zahlen: Eigenkapital, Beleihungsauslauf, Einkommen, Tilgung und Objekt. Je höher der Kredit im Verhältnis zum Beleihungswert ist, desto höher ist in der Regel der Zins. Der Durchschnitt zeigt Ihnen also die Richtung und ersetzt kein Angebot." }
  ];
}

module.exports = async () => {
  let reihen, abgerufen, ausCache = false;
  const tagHeute = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });
  // Zweiter Versuch nur bei einem Fehler der EZB; antwortet sie 15 Sekunden lang nicht, zählt der Cache (die Reihen erscheinen monatlich)
  const zweimal = (code) => holen(code).catch((e) => { if (e.name === "TimeoutError") throw e; return holen(code); });
  if (cache.abgerufen === tagHeute) ({ reihen, abgerufen } = cache); // heute schon geholt
  else try {
    const geholt = await Promise.all(REIHEN.map((r) => zweimal(r.code)));
    reihen = Object.fromEntries(REIHEN.map((r, i) => [r.code, geholt[i]]));
    abgerufen = tagHeute;
  } catch (e) {
    console.warn(`[bauzinsen] EZB nicht erreichbar (${e.message}), Stand ${cache.abgerufen} aus dem Cache`);
    ({ reihen, abgerufen } = cache);
    ausCache = true;
  }
  // neuester Monat, den alle vier Reihen haben; dazu Vorjahresmonat und die zwei Monate davor
  const neu = Object.keys(reihen.O).filter((m) => REIHEN.every((r) => reihen[r.code][m])).sort().pop();
  const zurueck = (n) => { const d = new Date(Date.UTC(+neu.slice(0, 4), +neu.slice(5) - 1 - n, 1)); return d.toISOString().slice(0, 7); };
  const spalten = [zurueck(12), zurueck(2), zurueck(1), neu];
  const spanne = (m) => { const w = REIHEN.map((r) => reihen[r.code][m][0]); return [prozent(Math.min(...w)), prozent(Math.max(...w))]; };
  const basis = reihen.O[neu][0];
  const heute = spanne(neu), vorjahr = spanne(spalten[0]);
  const nachZins = REIHEN.map((r) => ({ label: r.label, zahl: reihen[r.code][neu][0], wert: prozent(reihen[r.code][neu][0]) })).sort((a, c) => a.zahl - c.zahl);
  return {
    ausCache,
    abgerufen: abgerufen.split("-").reverse().join("."),
    abgerufenIso: abgerufen,
    verlauf: verlauf(reihen, neu),
    labels: REIHEN.map((r) => r.label),
    monat: monat(neu),
    // Update 136 §3.1: Rohwerte für die Seiten in anderen Sprachen
    basis, monatIso: neu,
    vorlaeufig: REIHEN.some((r) => reihen[r.code][neu][1] === "P"),
    heute,
    vorjahr,
    richtung: richtung(reihen, neu, spalten[0]),
    faq: fragen({ stand: monat(neu), alt: monat(spalten[0]), heute, vorjahr, guenstig: nachZins[0], teuer: nachZins[3] }),
    spalten: spalten.map(monat),
    zeilen: REIHEN.map((r) => ({ label: r.label, werte: spalten.map((m) => prozent(reihen[r.code][m][0])) })),
    // Update 117: ein Prozentpunkt mehr bei 2 % anfänglicher Tilgung (Rate = Darlehen × (Zins + Tilgung) / 12)
    punkt: {
      zins: prozent(basis), zinsPlus: prozent(basis + 1),
      zeilen: [200000, 300000, 400000].map((d) => ({
        darlehen: ganz(d), rate: euro((d * (basis + 2)) / 1200), ratePlus: euro((d * (basis + 3)) / 1200), monat: euro(d / 1200), jahr: ganz(d / 100)
      }))
    },
    quellen: REIHEN.map((r) => ({ key: schluessel(r.code), label: r.label, url: `https://data.ecb.europa.eu/data/datasets/MIR/${schluessel(r.code)}` }))
  };
};
