/* Update 136 (29.12.2026): Seiten in anderen Sprachen. Start mit Englisch, je Sprache ein Schalter in _data/freigaben.js.
   Eine Seite steht nur in `seiten`, wenn ihre Sprache freigegeben ist. sprachseite.njk baut daraus die Adressen, der Kopf das Menü und base.njk die hreflang-Angaben.
   `gruppe`: Seiten mit demselben Inhalt in mehreren Sprachen, nur zwischen ihnen gibt es hreflang (Update 136 §6). */
const freigaben = require("./freigaben.js");
const bericht = require("./marktbericht.js")();

const texte = {
  en: {
    frei: freigaben.englisch, locale: "en_GB", name: "English", start: "/en/",
    springen: "Skip to content", zurStartseite: "Fischer & Geserich Real Estate, home page", nav: "Main navigation", menu: "Menu", menuAuf: "Open menu", menuZu: "Close menu",
    anrufen: "Call us", anfrage: "Send an enquiry", deutsch: "Deutsch", deutschLabel: "Deutsche Website",
    seitenTitel: "Property in Berlin", kontakt: "Contact", rechtliches: "Company", termine: "Meetings in person by appointment.", bewertungen: "Google reviews", erlaubnis: "Licensed under § 34c and § 34i GewO (German trade law)",
    impressum: "Legal notice (German)", datenschutz: "Privacy policy (German)", agb: "Terms (German)", bilder: "Picture credits (German)", cookies: "Cookie settings",
    kurz: "In short", fragen: "Common questions", quellen: "Sources", geprueft: "checked on", weitere: "More in English", stand: "Last updated", portraet: "Portrait of",
    form: {
      titel: "Send us your question", text: "Tell us what you are planning. You can write in English.", pflicht: "Fields marked with * are required.", thema: "What is it about? *", waehlen: "Please choose",
      themen: [["Finanzierung", "Mortgage"], ["Kauf", "Buying"], ["Verkauf", "Selling"], ["Vermietung", "Letting"]],
      vorname: "First name *", nachname: "Last name *", email: "Email *", telefon: "Phone", telefonHinweis: "with country code", nachricht: "Message *", nachrichtHinweis: "For example the place, your budget and when you want to buy",
      datenschutz: "I have read the <a href=\"/datenschutz\" hreflang=\"de\" target=\"_blank\" rel=\"noopener\">privacy policy (in German)</a> and agree that my details are used to answer my enquiry. *", senden: "Send enquiry",
      meta: "We use your details to answer your enquiry. If you allowed “Marketing” in the cookie notice, we tell Meta in encrypted form that an enquiry came in, so that our ads reach the right people. You can read more in the <a href=\"/datenschutz#meta\" hreflang=\"de\">privacy policy (in German)</a>.",
      danke: "Thank you. Your enquiry has arrived.", meldetSich: "will get back to you.", trenner: "or", termin: "Would you rather pick a time now?", buchen: "Book a first call (German calendar)", tel: "Or call us:"
    }
  }
};

const q = {
  zins: { text: "Average rates of the banks in Germany: European Central Bank, listed on our German page on current rates", url: "/blog/bauzinsen-aktuell/", stand: "2026-12-29" },
  kuendigung: { text: "Right to end the loan after ten years: § 489 of the German Civil Code (German)", url: "https://www.gesetze-im-internet.de/bgb/__489.html", stand: "2026-12-26" },
  steuer: { text: "Property transfer tax in Berlin, 6%: Berlin Senate Department for Finance (German)", url: require("./finanzierung.json").grunderwerbsteuer.berlin.url, stand: "2026-12-26" },
  notar: { text: "Notary and land register: about 2% is what we see in practice, the fees are set in the Court and Notary Fees Act (German)", url: "https://www.gesetze-im-internet.de/gnotkg/", stand: "2026-12-26" },
  provision: { text: "Agent’s commission: 3.57% per side at Fischer & Geserich for apartments and single-family houses, shared under § 656c of the German Civil Code (German)", url: "https://www.gesetze-im-internet.de/bgb/__656c.html", stand: "2026-12-26" }
};

// Preise je Quadratmeter 2025: Berlin aus dem Marktbericht (dort gegen content/gebiete geprüft), Leipzig und Dresden aus content/gebiete
const zahl = (s) => (s ? Number(String(s).replace(/\./g, "")) : null);
const namen = { "Berlin gesamt": "Berlin, whole city", "Früherer Bezirk Pankow": "Pankow (old district)" };
const preise = ["Berlin gesamt", "Steglitz", "Zehlendorf", "Wilmersdorf", "Schöneberg", "Prenzlauer Berg", "Früherer Bezirk Pankow"].map((n) => {
  const z = bericht.wohnungen.find((w) => w.name === n);
  if (!z) throw new Error(`Sprachen: ${n} fehlt im Marktbericht`);
  return { name: namen[n] || n, preis: zahl(z.preis), vorjahr: zahl(z.vorjahr), verkaeufe: zahl(z.verkaeufe), url: z.url };
});
const ausGebiet = (slug, wert) => {
  const text = require("fs").readFileSync(require("path").join(__dirname, "../content/gebiete", `${slug}.json`), "utf8");
  if (!text.includes(`${wert} €/m²`)) throw new Error(`Sprachen: ${wert} €/m² steht nicht in content/gebiete/${slug}.json`);
  return { preis: zahl(wert), url: JSON.parse(text).quellen[0].url };
};
const leipzig = { name: "Leipzig", art: "Resold apartments in renovated old buildings", neu: ausGebiet("leipzig", "5.953").preis, ...ausGebiet("leipzig", "2.850") };
const dresden = { name: "Dresden", art: "Resold apartments", neu: 6460, ...ausGebiet("dresden", "2.705") };

const alle = [
  {
    sprache: "en", slug: "mortgage-calculator", gruppe: "monatsrate", url: "/en/mortgage-calculator/", inhalt: "en-rechner.njk", rechner: true, art: "WebApplication",
    name: "Mortgage calculator", thema: "Finanzierung", person: "timon", stand: "2026-12-29",
    title: "Mortgage Calculator Germany: Monthly Payment", h1: "Mortgage calculator for Germany",
    description: "Enter loan, interest and repayment and see the monthly payment of a German mortgage, plus the loan left when the fixed rate ends.",
    faq: [
      { q: "How long is the interest rate fixed in Germany?", a: "Often for 10 or 15 years. After ten years you can end the loan with six months’ notice, even if the fixed period is longer." },
      { q: "What does Tilgung mean?", a: "Tilgung is the part of your payment that makes the loan smaller. The rest is interest. Many banks ask for at least 1 or 2 percent in the first year." },
      { q: "Which costs come on top of the price?", a: "In Berlin you pay 6 percent transfer tax and about 2 percent for the notary and the land register. If an agent is involved, 3.57 percent is common for each side." }
    ],
    quellen: [q.zins, q.kuendigung, q.steuer, q.notar, q.provision]
  },
  {
    sprache: "en", slug: "guide/berlin-apartment-prices", gruppe: "wohnungspreise", url: "/en/guide/berlin-apartment-prices/", inhalt: "en-preise.njk", art: "Article",
    name: "Apartment prices in Berlin", thema: "Kauf", person: "lennart", stand: "2026-12-29",
    title: "How Much Does an Apartment in Berlin Cost?", h1: "How much does an apartment in Berlin cost?",
    description: "Average prices per square metre from signed contracts in 2025: Berlin, six areas, Leipzig and Dresden, with an example for 70 square metres.",
    faq: [
      { q: "Why do adverts show other prices?", a: "An advert shows what the seller asks for. The figures on this page show what buyers paid and what is written in the notary’s contract. The two can differ." },
      { q: "Are Leipzig and Dresden cheaper than Berlin?", a: "Yes, for apartments that are sold again. In 2025 they cost about 2,850 euros per square metre in renovated old buildings in Leipzig and about 2,705 euros in Dresden. New apartments cost far more in both cities." },
      { q: "What do I pay on top of the price in Berlin?", a: "6 percent transfer tax, about 2 percent for the notary and the land register, and often 3.57 percent for the agent. Together that is about 11.6 percent." }
    ],
    quellen: [
      { text: "Berlin property market report 2025/2026, committee of valuation experts (German)", url: preise[0].url, stand: "2026-12-29" },
      { text: "Leipzig property market report 2026, committee of valuation experts (German)", url: leipzig.url, stand: "2026-12-29" },
      { text: "Dresden property market report 2026, committee of valuation experts (German)", url: dresden.url, stand: "2026-12-29" },
      q.steuer, q.notar, q.provision
    ]
  },
  {
    sprache: "en", slug: "guide/100-percent-mortgage", gruppe: "ohne-eigenkapital", url: "/en/guide/100-percent-mortgage/", inhalt: "en-100-prozent.njk", art: "Article",
    name: "100 percent mortgage", thema: "Finanzierung", person: "timon", stand: "2026-12-29",
    title: "Can You Get a 100 Percent Mortgage in Germany?", h1: "Can you get a 100 percent mortgage in Germany?",
    description: "A 100 percent mortgage covers the price only. What you still pay yourself in Berlin, what makes the loan more expensive and when it can work.",
    faq: [
      { q: "Can I also borrow the buying costs?", a: "Some banks do this, usually at a higher rate. Another way is a separate consumer loan at about 6 to 9 percent. Both make your monthly payment higher." },
      { q: "How much money should I have saved?", a: "At least the buying costs. In Berlin that is about 11.6 percent of the price when an agent is involved and about 8 percent without one." },
      { q: "What income do I need for a mortgage without savings?", a: "It usually makes sense from about 4,000 euros net a month. The bank also looks at your job, your other loans and the apartment." }
    ],
    quellen: [q.steuer, q.notar, q.provision, { text: "Buying without savings, our German article with an example", url: "/blog/immobilie-ohne-eigenkapital/", stand: "2026-12-29" }]
  }
];

const seiten = alle.filter((s) => texte[s.sprache].frei);
// Deutsche Seiten, die einer Gruppe genau entsprechen
const deutsch = { monatsrate: "/rechner/monatsrate/" };
const hreflang = {};
for (const s of seiten) {
  const gruppe = [...(deutsch[s.gruppe] ? [{ sprache: "de", url: deutsch[s.gruppe] }] : []), ...seiten.filter((x) => x.gruppe === s.gruppe).map((x) => ({ sprache: x.sprache, url: x.url }))];
  if (gruppe.length > 1) for (const g of gruppe) hreflang[g.url] = gruppe;
}

module.exports = { texte, seiten, hreflang, preise, leipzig, dresden };
