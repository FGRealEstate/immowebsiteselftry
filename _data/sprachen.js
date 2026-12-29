/* Update 136 (29.12.2026): Seiten in anderen Sprachen. Start mit Englisch, je Sprache ein Schalter in _data/freigaben.js.
   Eine Seite steht nur in `seiten`, wenn ihre Sprache freigegeben ist. sprachseite.njk baut daraus die Adressen, der Kopf das Menü und base.njk die hreflang-Angaben.
   `gruppe`: Seiten mit demselben Inhalt in mehreren Sprachen, nur zwischen ihnen gibt es hreflang (Update 136 §6). */
const freigaben = require("./freigaben.js");
const bericht = require("./marktbericht.js")();

const texte = {
  en: {
    frei: freigaben.englisch, locale: "en_GB", name: "English", kuerzel: "EN", start: "/en/",
    springen: "Skip to content", zurStartseite: "Fischer & Geserich Real Estate, home page", nav: "Main navigation", menu: "Menu", menuAuf: "Open menu", menuZu: "Close menu",
    anrufen: "Call us", anfrage: "Send an enquiry", deutsch: "Deutsch", deutschLabel: "Deutsche Website", sprachwahl: "Language",
    seitenTitel: "Property in Berlin", kontakt: "Contact", rechtliches: "Company", termine: "Meetings in person by appointment.", bewertungen: "Google reviews", erlaubnis: "Licensed under § 34c and § 34i GewO (German trade law)",
    impressum: "Legal notice (German)", datenschutz: "Privacy policy (German)", agb: "Terms (German)", bilder: "Picture credits (German)", cookies: "Cookie settings",
    kurz: "In short", fragen: "Common questions", quellen: "Sources", geprueft: "checked on", weitere: "More in English", stand: "Last updated", portraet: "Portrait of",
    form: {
      titel: "Write to us in English", text: "Tell us what you are planning and how we can reach you.", pflicht: "Fields marked with * are required.", thema: "What are you planning? *", waehlen: "Please choose",
      themen: [["Kauf", "Buy"], ["Finanzierung", "Finance"], ["Verkauf", "Sell"], ["Vermietung", "Let"]],
      vorname: "First name *", nachname: "Last name *", email: "Email *", telefon: "Phone", telefonHinweis: "with country code", nachricht: "Message *", nachrichtHinweis: "For example the place, your budget and when you want to buy", antwortIn: "Which language do you prefer?", antwortSprachen: [["Englisch", "English"], ["Deutsch", "German"], ["Andere", "Another language (tell us in your message)"]],
      datenschutz: "I have read the <a href=\"/datenschutz\" hreflang=\"de\" target=\"_blank\" rel=\"noopener\">privacy policy (in German)</a> and agree that my details are used to answer my enquiry. *", senden: "Send enquiry",
      meta: "We use your details to answer your enquiry. If you allowed “Marketing” in the cookie notice, we let Meta know in hashed form that an enquiry came in, so that our ads reach the right people. You can read more in the <a href=\"/datenschutz#meta\" hreflang=\"de\">privacy policy (in German)</a>.",
      danke: "Thank you. Your enquiry has arrived.", meldetSich: "will get back to you.", trenner: "or", termin: "Would you rather pick a time now?", buchen: "Book a first call (German calendar)", tel: "Or call us:"
    }
  }
};

const q = {
  zins: { text: "Average rates of the banks in Germany: European Central Bank, listed on our German page on current rates", url: "/blog/bauzinsen-aktuell/", stand: "2026-12-29" },
  kuendigung: { text: "Right to end the loan after ten years: § 489 of the German Civil Code (German)", url: "https://www.gesetze-im-internet.de/bgb/__489.html", stand: "2026-12-26" },
  steuer: { text: "Property transfer tax in Berlin, 6%: Berlin Senate Department for Finance (German)", url: require("./finanzierung.json").grunderwerbsteuer.berlin.url, stand: "2026-12-26" },
  notar: { text: "Notary and land registry fees: about 2% is what we see in practice. The fees are set in the Court and Notary Fees Act (German)", url: "https://www.gesetze-im-internet.de/gnotkg/", stand: "2026-12-26" },
  brandenburg: { text: "Property transfer tax in Brandenburg, 6.5%: state law (German)", url: require("./finanzierung.json").grunderwerbsteuer.brandenburg.url, stand: "2026-12-29" },
  sachsen: { text: "Property transfer tax in Saxony, 5.5%: state law (German)", url: require("./finanzierung.json").grunderwerbsteuer.sachsen.url, stand: "2026-12-29" },
  kaufrecht: { text: "No restrictions on real estate purchases: Germany Trade & Invest, Economic Overview Germany (English)", hl: "en", url: "https://www.gtai.de/resource/blob/686860/5429e4ed74994d577581dde27ebee597/20250319_EOG_Web.pdf", stand: "2026-12-29" },
  vollmacht: { text: "Notary and power of attorney: German missions in the United Kingdom (English)", hl: "en", url: "https://uk.diplo.de/uk-en/02/legalisation/buying-property/2456652", stand: "2026-12-29" },
  uebersetzung: { text: "Translation at the notary: § 16 of the Notarial Recording Act (German)", url: "https://www.gesetze-im-internet.de/beurkg/__16.html", stand: "2026-12-29" },
  bargeld: { text: "No cash for property: § 16a of the Money Laundering Act (German)", url: "https://www.gesetze-im-internet.de/gwg_2017/__16a.html", stand: "2026-12-29" },
  aufenthalt: { text: "Purposes of a residence permit: § 7 of the Residence Act (German)", url: "https://www.gesetze-im-internet.de/aufenthg_2004/__7.html", stand: "2026-12-29" },
  blaueKarte: { text: "How long a Blue Card is valid: § 18 of the Residence Act (German)", url: "https://www.gesetze-im-internet.de/aufenthg_2004/__18.html", stand: "2026-12-29" },
  niederlassung: { text: "Settlement permit for Blue Card holders: § 18c of the Residence Act (German)", url: "https://www.gesetze-im-internet.de/aufenthg_2004/__18c.html", stand: "2026-12-29" },
  mieter: { text: "Buying a rented apartment: §§ 566 and 577a of the German Civil Code (German)", url: "https://www.gesetze-im-internet.de/bgb/__577a.html", stand: "2026-12-29" },
  gewinn: { text: "Tax on the profit within ten years: § 23 of the Income Tax Act (German)", url: "https://www.gesetze-im-internet.de/estg/__23.html", stand: "2026-12-29" },
  ausland: { text: "Tax in Germany for owners who live abroad: § 49 of the Income Tax Act (German)", url: "https://www.gesetze-im-internet.de/estg/__49.html", stand: "2026-12-29" },
  finanzamt: { text: "Which tax office is responsible: § 19 of the Fiscal Code (German)", url: "https://www.gesetze-im-internet.de/ao_1977/__19.html", stand: "2026-12-29" },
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
const leipzig = { name: "Leipzig", neu: ausGebiet("leipzig", "5.953").preis, ...ausGebiet("leipzig", "2.850") };
const dresden = { name: "Dresden", neu: 6460, ...ausGebiet("dresden", "2.705") };

const alle = [
  {
    sprache: "en", slug: "", gruppe: "start", url: "/en/", inhalt: "en-start.njk", art: "WebPage",
    name: "Buy and finance", imMenue: "Buy and finance", thema: "Kauf", person: "timon", stand: "2026-12-29", bewertungen: true,
    title: "Buy and Finance Property in Berlin: Advice for Internationals", h1: "Buying and financing property in Berlin",
    description: "Find and finance a flat or house in Berlin and Brandenburg. Fischer & Geserich compares around 500 banks and guides you to the notary appointment.",
    faq: [], quellen: [q.kaufrecht, q.steuer, q.notar, q.provision]
  },
  {
    sprache: "en", slug: "sell-or-let", gruppe: "verkaufen-vermieten", url: "/en/sell-or-let/", inhalt: "en-verkaufen-vermieten.njk", art: "WebPage",
    name: "Sell or let from abroad", imMenue: "Sell or let", thema: "Verkauf", person: "lennart", stand: "2026-12-29", bewertungen: true,
    title: "Sell or Let Your Berlin Property from Abroad", h1: "Sell or let your property in Berlin from abroad",
    description: "You own a flat or house in Berlin and live abroad? Fischer & Geserich values it for free and takes care of selling or letting it here.",
    faq: [], quellen: [q.provision, q.vollmacht]
  },
  {
    sprache: "en", slug: "guide/mortgage-for-foreigners", gruppe: "kredit", url: "/en/guide/mortgage-for-foreigners/", inhalt: "en-kredit.njk", art: "Article",
    name: "Mortgages for foreigners", imMenue: "Mortgage", thema: "Finanzierung", person: "timon", stand: "2026-12-29",
    title: "Can Foreigners Get a Mortgage in Germany?", h1: "Can foreigners get a mortgage in Germany?",
    description: "What German banks check when you have no German passport: residence permit, Blue Card, income and savings, with an example for Berlin.",
    antwort: "Yes. German banks don’t ask for a German passport. They look at your residence permit, your income, your savings and how secure your job is. EU citizens and people with a permanent permit usually have the widest choice. Without an address in Germany it gets harder, but some banks do lend.",
    kurz: ["You don’t need a German passport for a mortgage.", "A permanent job and a permit that runs for a long time help most.", "Plan to pay the buying costs from your savings, in Berlin about 11.6 percent of the price with an agent.", "If one bank says no, another may still say yes."],
    faq: [
      { q: "Do I need permanent residence to get a mortgage in Germany?", a: "No law says so, and some banks lend to people with a limited permit. A permanent permit gives you more banks to choose from. With a limited one, the bank looks at how long it still runs and what your job is." },
      { q: "How much down payment do I need for a house in Germany?", a: "At least the buying costs, which are about 11.6 percent of the price in Berlin when an agent is involved. Most banks also want you to pay part of the price yourself. How much depends on the bank and on your case." },
      { q: "Can I get a mortgage during my probation period?", a: "Most banks prefer to wait until it is over, which is often after six months. You can still use the time to prepare your documents and work out your budget." }
    ],
    quellen: [q.blaueKarte, q.niederlassung, q.zins, q.steuer, q.notar, q.provision]
  },
  {
    sprache: "en", slug: "guide/cash-needed-berlin-apartment", gruppe: "eigenkapital", url: "/en/guide/cash-needed-berlin-apartment/", inhalt: "en-bargeld.njk", art: "Article",
    name: "How much cash you need", thema: "Kauf", person: "timon", stand: "2026-12-29",
    title: "How Much Cash Do You Need to Buy in Berlin?", h1: "How much cash do I need to buy an apartment in Berlin?",
    description: "House buying costs in Germany with numbers: transfer tax, notary, land registry and commission for apartments at 250,000, 400,000 and 600,000 euros.",
    antwort: "At least the buying costs, and those are higher than most people expect. For an apartment at 400,000 euros bought through an agent, you pay about 46,000 euros on top: transfer tax, notary and land registry fees, and commission. Banks usually want this from your savings, plus a part of the price.",
    kurz: ["The buying costs in Berlin are about 11.6 percent of the price with an agent and about 8 percent without one.", "Banks usually expect you to pay them from your savings.", "The more of the price you pay yourself, the more banks you can choose from.", "“Cash” means money in your account. You can’t pay for property in banknotes."],
    faq: [
      { q: "Can I pay for a property in Germany in cash?", a: "No. Since April 2023 the price of a property may not be paid in cash, gold or cryptocurrency. You pay by bank transfer and show the notary proof of the payment." },
      { q: "Can my family give me money for the purchase?", a: "Yes. The bank will ask where the money comes from and usually wants it confirmed in writing. For larger gifts, ask a tax adviser first whether gift tax is due." },
      { q: "Are the buying costs the same everywhere in Germany?", a: "No. The transfer tax depends on the federal state. It is 6 percent in Berlin, 6.5 percent in Brandenburg and 5.5 percent in Saxony, where Leipzig and Dresden are." }
    ],
    quellen: [q.steuer, q.brandenburg, q.sachsen, q.notar, q.provision, q.bargeld]
  },
  {
    sprache: "en", slug: "guide/can-foreigners-buy-property", gruppe: "kaufen", url: "/en/guide/can-foreigners-buy-property/", inhalt: "en-kaufen.njk", art: "Article",
    name: "Can foreigners buy property?", thema: "Kauf", person: "timon", stand: "2026-12-29",
    title: "Can Foreigners Buy Property in Berlin?", h1: "Can foreigners buy property in Berlin?",
    description: "Yes, also if you live abroad. How buying works in Germany, what the notary does, how to buy without travelling each time and what it costs.",
    antwort: "Yes, you don’t have to live in Germany to own property here. The loan is the hard part, because many banks turn down buyers without a German address. It can still work with more savings and the right bank. Viewings by video and a power of attorney for the notary save you some of the trips.",
    kurz: ["Your nationality and your address do not stop you from buying.", "A purchase is only binding once both sides have signed at the notary.", "Someone else can sign for you with a power of attorney.", "Owning a home does not give you a residence permit."],
    faq: [
      { q: "Can foreigners own land in Germany?", a: "Yes, a house usually comes with its plot and you own both. Larger pieces of farmland need an official approval, no matter who buys them." },
      { q: "Do I get a residence permit if I buy a house in Germany?", a: "No. Germany gives permits for reasons such as work, study or family. Buying a home is not one of them, and owning one does not extend a permit." },
      { q: "Can I move into an apartment that is rented out?", a: "Not straight away. The tenant’s contract continues with you as the new landlord. If the building was split into separate apartments after the tenant moved in, you may have to wait up to ten years in Berlin before you can give notice for your own use. The time runs from the first sale after the split. Check this before you sign." }
    ],
    quellen: [q.kaufrecht, q.vollmacht, q.uebersetzung, q.aufenthalt, q.mieter, q.steuer, q.notar, q.provision]
  },
  {
    sprache: "en", slug: "guide/selling-from-abroad", gruppe: "verkauf-ausland", url: "/en/guide/selling-from-abroad/", inhalt: "en-verkaufen-ausland.njk", art: "Article",
    name: "Selling a house from abroad", thema: "Verkauf", person: "lennart", stand: "2026-12-29",
    title: "Selling a House in Germany from Abroad: Steps and Taxes", h1: "Selling a house in Germany from abroad: steps and taxes",
    description: "How to sell property in Germany when you live abroad: the steps, the power of attorney, what the sale costs and when the profit is taxed.",
    antwort: "You can do almost everything from where you are. We value the property, handle viewings and prepare the documents, and a power of attorney can cover the notary appointment. If you sell within ten years of buying, ask a tax adviser first, because the profit can be taxable in Germany.",
    kurz: ["You don’t have to be in Germany for the valuation, the viewings or the notary appointment.", "Your signature on a power of attorney has to be certified, for example at a German embassy.", "More than ten years after buying, the profit from a private sale is usually free of German income tax.", "Within ten years, talk to a tax adviser before you sign."],
    faq: [
      { q: "How much is capital gains tax on property in Germany?", a: "There is no fixed rate. If the sale is taxable, the profit is added to your other income in Germany and taxed at your personal rate. A tax adviser can work out the amount before you sell." },
      { q: "What does it cost to sell a house in Germany?", a: "For an apartment or a house sold to a private buyer, our commission is 3.57 percent including VAT, and the buyer pays the same. The buyer normally pays the notary and the transfer tax. If a loan is still running, there can be a charge for ending it early and a fee for removing the bank’s charge from the land register." },
      { q: "I inherited the property. When do the ten years start?", a: "The date on which the person you inherited from bought it counts. If that was more than ten years ago, the profit is usually free of income tax. Inheritance tax is a separate matter." }
    ],
    quellen: [q.vollmacht, q.gewinn, q.ausland, q.finanzamt, q.provision]
  },
  {
    sprache: "en", slug: "mortgage-calculator", gruppe: "monatsrate", url: "/en/mortgage-calculator/", inhalt: "en-rechner.njk", rechner: true, art: "WebApplication",
    name: "Mortgage calculator", imMenue: "Calculator", thema: "Finanzierung", person: "timon", stand: "2026-12-29",
    title: "Mortgage Calculator Germany: Monthly Payment", h1: "Mortgage calculator for Germany",
    description: "Enter loan, interest and repayment and see the monthly payment of a German mortgage, plus the loan left when the fixed rate ends.",
    faq: [
      { q: "How long is the interest rate fixed in Germany?", a: "Often for 10 or 15 years. Ten years after you received the full loan amount, you can end the loan with six months’ notice, even if the fixed period is longer." },
      { q: "What does Tilgung mean?", a: "Tilgung is the part of your payment that makes the loan smaller. The rest is interest. The minimum depends on the bank. Our example uses 2 percent in the first year." },
      { q: "Which costs come on top of the price?", a: "In Berlin you pay 6 percent transfer tax and about 2 percent for notary and land registry fees. If an agent is involved, 3.57 percent is common for each side." }
    ],
    quellen: [q.zins, q.kuendigung, q.steuer, q.notar, q.provision]
  },
  {
    sprache: "en", slug: "guide/berlin-apartment-prices", gruppe: "wohnungspreise", url: "/en/guide/berlin-apartment-prices/", inhalt: "en-preise.njk", art: "Article",
    name: "Apartment prices in Berlin", imMenue: "Prices", thema: "Kauf", person: "lennart", stand: "2026-12-29",
    title: "How Much Does an Apartment in Berlin Cost?", h1: "How much does an apartment in Berlin cost?",
    description: "Average prices per square metre from signed contracts in 2025: Berlin, six areas, Leipzig and Dresden, with an example for 70 square metres.",
    faq: [
      { q: "Why do adverts show other prices?", a: "An advert shows what the seller asks for. The figures on this page show what buyers paid and what is written in the notary’s contract. The two can differ." },
      { q: "Are Leipzig and Dresden cheaper than Berlin?", a: "Existing apartments usually are. In 2025 they cost about 2,850 euros per square metre in renovated old buildings in Leipzig and about 2,705 euros in Dresden. New apartments cost far more, about 5,950 euros in Leipzig and 6,460 euros in Dresden. The Berlin average of about 5,000 euros mixes new and existing apartments, so compare with care." },
      { q: "What do I pay on top of the price in Berlin?", a: "6 percent transfer tax, about 2 percent for notary and land registry fees, and often 3.57 percent for the agent. Together that is about 11.6 percent." }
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
    antwort: "Sometimes, but it costs more and few buyers qualify. A 100 percent loan covers the price only. You still pay the buying costs yourself, in Berlin about 11.6 percent when an agent is involved. For an apartment at 400,000 euros that is around 46,000 euros.",
    description: "A 100 percent mortgage covers the price only. What you still pay yourself in Berlin, what makes the loan more expensive and when it can work.",
    faq: [
      { q: "Can I also borrow the buying costs?", a: "Some banks do this, usually at a higher rate. Another way is a separate consumer loan at about 6 to 9 percent. Both make your monthly payment higher." },
      { q: "How much money should I have saved?", a: "At least the buying costs. In Berlin that is about 11.6 percent of the price when an agent is involved and about 8 percent without one." },
      { q: "What income do I need for a 100 percent mortgage?", a: "As a rough guide, about 4,000 euros net a month. For a loan of 400,000 euros you would normally need more. The bank also looks at your job, your other loans and the apartment." }
    ],
    quellen: [q.steuer, q.notar, q.provision, q.zins, { text: "Buying without savings, our German article with an example", url: "/blog/immobilie-ohne-eigenkapital/", stand: "2026-12-29" }]
  }
];

const seiten = alle.filter((s) => texte[s.sprache].frei);
// Deutsche Seiten, die einer Gruppe genau entsprechen
const deutsch = { monatsrate: "/rechner/monatsrate/" };
const hreflang = {};
for (const s of seiten) {
  const gruppe = [...(deutsch[s.gruppe] ? [{ sprache: "de", url: deutsch[s.gruppe] }] : []), ...seiten.filter((x) => x.gruppe === s.gruppe).map((x) => ({ sprache: x.sprache, url: x.url }))];
  // Update 120 C6: Die Startseiten der Sprachen nennen sich und alle anderen, /en/ ist x-default. Die deutsche Startseite gehört nicht dazu.
  if (s.gruppe === "start" && texte.en.frei) gruppe.push({ sprache: "x-default", url: "/en/" });
  if (gruppe.length > 1) for (const g of gruppe.filter((x) => x.sprache !== "x-default")) hreflang[g.url] = gruppe;
}

// Sprachwahl im Kopf: Deutsch und jede Sprache, deren Startseite online ist
const wahl = [{ sprache: "de", kuerzel: "DE", name: "Deutsch", url: "/" }, ...seiten.filter((s) => s.gruppe === "start").map((s) => ({ sprache: s.sprache, kuerzel: texte[s.sprache].kuerzel, name: texte[s.sprache].name, url: s.url }))];

// Update 155 §11 (30.12.2026): Die Auswahl im Kopf zeigt eine Sprache erst, wenn ihre ganze Fassung fertig und freigegeben ist. Bis dahin steht nur Deutsch da, die englischen Seiten bleiben online
const imKopf = [];
const wahlKopf = wahl.filter((w) => w.sprache === "de" || imKopf.includes(w.sprache));

module.exports = { texte, seiten, hreflang, wahl, wahlKopf, preise, leipzig, dresden };
