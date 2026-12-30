/* Update 104 §3.1 (24.12.2026): Marktbericht „Immobilienpreise rund um Berlin 2026“, nur Testumgebung (_data/freigaben.js).
   Nur amtliche Zahlen der Gutachterausschüsse, keine Preise aus dem Marktradar. Jede Zahl steht schon in content/gebiete/<slug>.json;
   der Build bricht ab, wenn eine hier abweicht. Die Veränderung wird aus beiden Jahren gerechnet.
   Zeile: [slug, Gebiet, Preis 2025, Preis 2024 oder null, Verkäufe 2025 oder null, was gezählt ist] */
const fs = require("fs");
const path = require("path");

const HAEUSER = [
  ["berlin", "Berlin gesamt", "4.366", "4.336", "1.321", "Für ein oder zwei Familien"],
  ["berlin-steglitz-zehlendorf", "Zehlendorf", "6.487", "5.551", "54", "Für ein oder zwei Familien"],
  ["berlin-steglitz-zehlendorf", "Steglitz", "5.037", "5.313", "87", "Für ein oder zwei Familien"],
  ["berlin-tempelhof-schoeneberg", "Tempelhof", "4.224", "4.188", "104", "Für ein oder zwei Familien"],
  ["berlin-pankow", "Früherer Bezirk Pankow", "4.723", "4.871", "53", "Für ein oder zwei Familien"],
  ["berlin-pankow", "Weißensee", "4.497", "4.287", "44", "Für ein oder zwei Familien"],
  ["potsdam", "Potsdam", "5.350", null, "29", "Baujahr 2002 bis 2020, Median"],
  ["potsdam-mittelmark", "Umland in Potsdam-Mittelmark", "4.766", null, "250", "Freistehende Häuser"],
  ["falkensee", "Falkensee und Dallgow-Döberitz", "4.680", "4.553", "50", "Freistehend, Baujahr 1991 bis 2022"],
  ["oranienburg", "Oranienburg", "4.726", null, null, "Einfamilienhäuser ab Baujahr 2010"],
  ["oberhavel", "Birkenwerder und Hohen Neuendorf", "4.374", null, null, "Ab Baujahr 2010"],
  ["bernau", "Bernau", "3.340", "3.290", "52", "Freistehend, alle Baujahre, normiert"],
  ["eberswalde", "Eberswalde", "2.570", "2.480", "35", "Freistehend, alle Baujahre, normiert"],
  ["koenigs-wusterhausen", "Königs Wusterhausen", "4.249", null, "39", "Baujahr 1990 bis 2020"],
  ["maerkisch-oderland", "Umland in Märkisch-Oderland", "3.830", null, "78", "Freistehend, Baujahr 1991 bis 2012"],
  ["teltow-flaeming", "Ludwigsfelde", "3.890", null, "26", "Freistehende Einfamilienhäuser"],
];
const WOHNUNGEN = [
  ["berlin", "Berlin gesamt", "5.017", "4.796", "11.110", "Neubau und Bestand"],
  ["berlin-steglitz-zehlendorf", "Steglitz", "4.390", "4.381", "712", "Neubau und Bestand"],
  ["berlin-steglitz-zehlendorf", "Zehlendorf", "4.768", "4.638", "271", "Neubau und Bestand"],
  ["berlin-charlottenburg-wilmersdorf", "Wilmersdorf", "5.547", "5.440", "761", "Neubau und Bestand"],
  ["berlin-tempelhof-schoeneberg", "Schöneberg", "5.421", "5.238", "677", "Neubau und Bestand"],
  ["berlin-pankow", "Prenzlauer Berg", "6.300", "6.161", "663", "Neubau und Bestand"],
  ["berlin-pankow", "Früherer Bezirk Pankow", "5.194", "4.415", "540", "Neubau und Bestand"],
  ["potsdam", "Potsdam", "4.650", null, "170", "Sanierter Altbau, Weiterverkauf, Median"],
  ["teltow", "Teltow", "5.409", "4.444", "100", "Alle Baujahre, viele Neubauten"],
  ["teltow", "Kleinmachnow", "5.338", "4.789", "28", "Alle Baujahre"],
  ["falkensee", "Falkensee und Dallgow-Döberitz", "3.140", "3.405", "90", "Baujahr 1991 bis 2022"],
  ["oranienburg", "Oranienburg", "2.941", null, "14", "Nach 1990 gebaut, Weiterverkauf"],
  ["oberhavel", "Hennigsdorf", "3.195", null, "58", "Nach 1990 gebaut, Weiterverkauf"],
  ["bernau", "Bernau, Friedenstal", "2.890", null, "10", "Baujahr nach 1992, Weiterverkauf, normiert"],
  ["dahme-spreewald", "Umland in Dahme-Spreewald", "4.201", null, "161", "Baujahr nach 1990"],
  ["koenigs-wusterhausen", "Königs Wusterhausen", "3.787", null, "21", "Baujahr ab 1990, Weiterverkauf"],
  ["oder-spree", "Fürstenwalde", "2.349", null, "17", "Baujahr nach 1990, gebraucht, mit Stellplatz"],
];

const gelesen = {};
const gebiet = (slug) => (gelesen[slug] ||= (() => {
  const text = fs.readFileSync(path.join(__dirname, "../content/gebiete", `${slug}.json`), "utf8");
  return { text, daten: JSON.parse(text) };
})());
const zahl = (s) => Number(s.replace(/\./g, ""));
const steht = (text, wert) => new RegExp(`(^|[^\\d.])${wert.replace(/\./g, "\\.")}(?![\\d]|\\.\\d)`).test(text);

function zeile([slug, name, preis, vorjahr, verkaeufe, basis]) {
  const { text, daten } = gebiet(slug);
  for (const wert of [preis, vorjahr, verkaeufe]) {
    if (wert && !steht(text, wert)) throw new Error(`Marktbericht: ${wert} (${name}) steht nicht in content/gebiete/${slug}.json`);
  }
  const quelle = daten.zahlen.find((z) => (z.wert + z.detail).includes(preis));
  if (!quelle || !quelle.url) throw new Error(`Marktbericht: keine Quelle für ${preis} (${name}) in ${slug}`);
  const pct = vorjahr ? Math.round((zahl(preis) / zahl(vorjahr) - 1) * 1000) / 10 : null;
  return {
    name, preis, vorjahr, verkaeufe, basis, url: quelle.url,
    link: slug.startsWith("berlin-") ? `/standorte/berlin/${slug.slice(7)}/` : `/standorte/${slug}/`,
    veraenderung: pct === null ? null : `${pct < 0 ? "−" : "+"}${Math.abs(pct).toFixed(1).replace(".", ",")} %`,
  };
}

module.exports = () => {
  const haeuser = HAEUSER.map(zeile);
  const wohnungen = WOHNUNGEN.map(zeile);
  const namen = { berlin: "Berlin", BAR: "Barnim", HVL: "Havelland", OHV: "Oberhavel", PM: "Potsdam-Mittelmark", P: "Potsdam", LDS: "Dahme-Spreewald", TF: "Teltow-Fläming", MOL: "Märkisch-Oderland", LOS_FF: "Oder-Spree und Frankfurt (Oder)" };
  const quellen = [...new Set([...haeuser, ...wohnungen].map((z) => z.url))].map((url) => {
    const k = (url.match(/GMB_([A-Z_]+)\.pdf/) || [])[1] || "berlin";
    return { url, label: k === "berlin" ? "Immobilienmarktbericht Berlin 2025/2026" : `Grundstücksmarktbericht 2025 ${namen[k]}` };
  });
  return { haeuser, wohnungen, quellen, stand: "2026-12-31" };
};
