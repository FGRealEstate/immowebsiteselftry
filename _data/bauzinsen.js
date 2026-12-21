// Update 107 §5: Bauzinsen aus dem EZB Data Portal (kostenlos, ohne Schlüssel). Jeder Build holt die vier Reihen; der tägliche
// Build (netlify/functions/taeglicher-build.js) hält die Seite damit aktuell. Antwortet die EZB nicht, gilt der eingecheckte
// Stand content/bauzinsen-cache.json; die Seite nennt immer den Monat der Zahlen und den Tag des Abrufs.
const cache = require("../content/bauzinsen-cache.json");

const REIHEN = [
  { code: "F", label: "variabel oder bis 1 Jahr" },
  { code: "I", label: "über 1 bis 5 Jahre" },
  { code: "O", label: "über 5 bis 10 Jahre" },
  { code: "P", label: "über 10 Jahre" }
];
const schluessel = (code) => `MIR.M.DE.B.A2C.${code}.R.A.2250.EUR.N`;

// CSV mit Anführungszeichen (Titelspalten enthalten Kommas)
const zeile = (s) => (s.match(/("(?:[^"]|"")*"|[^,]*)(,|$)/g) || []).map((f) => f.replace(/,$/, "").replace(/^"|"$/g, ""));

async function holen(code) {
  const url = `https://data-api.ecb.europa.eu/service/data/MIR/${schluessel(code).slice(4)}?lastNObservations=13&format=csvdata`;
  const res = await fetch(url, { signal: AbortSignal.timeout(60000) });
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
  if (Object.keys(werte).length < 13) throw new Error("weniger als 13 Monate");
  return werte;
}

const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const monat = (m) => `${MONATE[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`;
const prozent = (n) => `${n.toFixed(2).replace(".", ",")} %`;
const euro = (n) => `${n.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;

module.exports = async () => {
  let reihen, abgerufen, ausCache = false;
  try {
    const geholt = await Promise.all(REIHEN.map((r) => holen(r.code).catch(() => holen(r.code))));
    reihen = Object.fromEntries(REIHEN.map((r, i) => [r.code, geholt[i]]));
    abgerufen = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });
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
  return {
    ausCache,
    abgerufen: abgerufen.split("-").reverse().join("."),
    abgerufenIso: abgerufen,
    monat: monat(neu),
    vorlaeufig: REIHEN.some((r) => reihen[r.code][neu][1] === "P"),
    heute: spanne(neu),
    vorjahr: spanne(spalten[0]),
    spalten: spalten.map(monat),
    zeilen: REIHEN.map((r) => ({ label: r.label, werte: spalten.map((m) => prozent(reihen[r.code][m][0])) })),
    raten: [0, 0.5, 1].map((plus, i) => ({ zins: prozent(basis + plus), rate: euro((300000 * (basis + plus + 2)) / 1200), heute: i === 0 })),
    quellen: REIHEN.map((r) => ({ key: schluessel(r.code), label: r.label, url: `https://data.ecb.europa.eu/data/datasets/MIR/${schluessel(r.code)}` }))
  };
};
