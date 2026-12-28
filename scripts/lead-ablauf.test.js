// 24.12.2026: Der Lead-Ablauf legt Objekt mit Deal, Suchprofil und Aufgabe gleichzeitig an (netlify/functions/propstack-lead.js).
// Geprüft mit nachgebautem Propstack und Postausgang, es geht nichts nach draußen: alle Teile kommen an, der Deal bekommt das Objekt,
// ein fehlender Teil führt weiter zur Rückfall-Mail, und die Propstack-Aufrufe warten nicht mehr alle aufeinander.
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");

const FN = path.join(__dirname, "..", "netlify", "functions");
const MAILER = require.resolve(path.join(FN, "_shared", "mailer.js"));
const LEAD = require.resolve(process.env.LEAD_DATEI || path.join(FN, "propstack-lead.js"));
const WARTEN = 60;

async function lauf(daten, { fehlerBei } = {}) {
  const mails = [], aufrufe = [], speicher = new Map();
  let id = 100;
  for (const k of Object.keys(require.cache)) if (k.startsWith(FN)) delete require.cache[k];
  const echt = require(MAILER);
  require.cache[MAILER].exports = { ...echt, sendInternalNotification: async (m) => { await new Promise((r) => setTimeout(r, WARTEN)); mails.push(m); return { sent: true }; } };
  const alt = { fetch: global.fetch, env: { ...process.env }, log: console.log, warn: console.warn, error: console.error };
  Object.assign(process.env, { PROPSTACK_API_KEY: "test", FG_FINANZIERUNG_MAIL: "test@example.org", NACHFRAGE_SECRET: "test" });
  delete process.env.COCKPIT_EINGANG_URL;
  delete process.env.META_CAPI_TOKEN;
  console.log = console.warn = console.error = () => {};
  global.fetch = async (url, opt = {}) => {
    const u = new URL(url), methode = opt.method || "GET", pfad = u.pathname.replace(/^.*\/v\d+/, "");
    const koerper = opt.body ? JSON.parse(opt.body) : null;
    aufrufe.push({ methode, pfad, koerper });
    await new Promise((r) => setTimeout(r, WARTEN));
    const antwort = (status, d) => ({ ok: status < 400, status, headers: new Map(), text: async () => JSON.stringify(d), json: async () => d });
    if (fehlerBei && methode === "POST" && pfad === fehlerBei) return antwort(422, { errors: ["Test"] });
    if (methode === "POST") { const neu = { id: ++id }; speicher.set(`${pfad}/${id}`, neu); return antwort(201, neu); }
    if (pfad === "/property_statuses") return antwort(200, { data: [{ id: 1, name: "Akquise" }] });
    if (pfad === "/deal_pipelines") return antwort(200, { data: ["100 Verkauf", "200 Vermietung", "400 Finanzierung", "Akquise"].map((name, i) => ({ id: i + 1, name, deal_stages: [{ id: 10 + i, name: "Neu" }] })) });
    if (pfad === "/saved_queries") return antwort(200, { data: [...speicher].filter(([k]) => k.startsWith("/saved_queries")).map(([, v]) => v) });
    if (methode === "PUT") return antwort(200, { ok: true });
    return speicher.has(pfad) ? antwort(200, speicher.get(pfad)) : antwort(404, {});
  };
  const start = Date.now();
  let r;
  try {
    r = await require(LEAD).handler({ httpMethod: "POST", headers: {}, body: JSON.stringify(daten) }, {});
  } finally {
    global.fetch = alt.fetch; process.env = alt.env; console.log = alt.log; console.warn = alt.warn; console.error = alt.error;
  }
  return { r, mails, aufrufe, dauer: Date.now() - start };
}

const person = { first_name: "Erika", last_name: "TEST", email: "test@example.org", phone: "030 123", privacy_consent: true, consent: true };
const finanzierung = { ...person, concern: "Finanzierung", concern_type: "finance", location: "Berlin", purchase_price: "400000", equity: "80000" };

test("Finanzierung: Kontakt, Objekt, Deal und Aufgabe kommen an, der Deal trägt das Objekt", async () => {
  const { r, mails, aufrufe, dauer } = await lauf(finanzierung);
  if (process.env.ZEIT) console.error("Dauer", dauer, "ms,", aufrufe.length, "Aufrufe je", WARTEN, "ms:", aufrufe.map((a) => a.methode + a.pfad).join(" "));
  assert.strictEqual(r.statusCode, 200, r.body);
  const post = (p) => aufrufe.filter((a) => a.methode === "POST" && a.pfad === p);
  for (const p of ["/contacts", "/units", "/client_properties", "/tasks"]) assert.strictEqual(post(p).length, 1, p);
  const objekt = aufrufe.find((a) => a.methode === "GET" && a.pfad.startsWith("/units/")).pfad.split("/").pop();
  assert.strictEqual(String(post("/client_properties")[0].koerper.client_property.property_id), objekt);
  assert.ok(mails.some((m) => /^Neue Website-Anfrage/.test(m.subject)));
  assert.ok(mails.some((m) => /^Neue Finanzierungsanfrage/.test(m.subject)));
});

test("Fehlt ein Teil, kommen die anderen trotzdem an und die Rückfall-Mail geht raus", async () => {
  const { r, mails, aufrufe } = await lauf(finanzierung, { fehlerBei: "/tasks" });
  assert.strictEqual(r.statusCode, 200, r.body);
  assert.ok(aufrufe.some((a) => a.methode === "POST" && a.pfad === "/client_properties"));
  assert.ok(mails.some((m) => /NICHT in Propstack/.test(m.subject)));
});

test("Die Propstack-Aufrufe laufen gleichzeitig, soweit sie nicht voneinander abhängen", async () => {
  const { aufrufe, dauer } = await lauf(finanzierung);
  assert.ok(dauer < aufrufe.length * WARTEN, `${dauer} ms bei ${aufrufe.length} Aufrufen`);
});

test("Englische Seite: Sprachzeile zuerst, das Original in der Mail, kein leeres Objekt in Propstack", async () => {
  const { r, mails, aufrufe } = await lauf({ ...person, concern: "Verkauf", message: "I want to sell my flat.", message_text: "I want to sell my flat.",
    property_details: { form_type: "anfrage-en", "Sprache der Anfrage": "Englisch", "Bevorzugte Sprache": "Englisch" } });
  assert.strictEqual(r.statusCode, 200, r.body);
  assert.strictEqual(aufrufe.filter((a) => a.methode === "POST" && a.pfad === "/units").length, 0);
  const m = mails.find((x) => /^Neue Website-Anfrage/.test(x.subject));
  assert.ok(m, mails.map((x) => x.subject).join(" | "));
  assert.match(m.text, /^Sprache des Kunden: Englisch\n/);
  assert.match(m.text, /I want to sell my flat\./);
  assert.doesNotMatch(m.text, /Automatische Übersetzung/);
});

test("Deutsches Formular: keine Sprachzeile, kein Übersetzungshinweis", async () => {
  const { mails } = await lauf(finanzierung);
  assert.ok(mails.every((m) => !/Sprache des Kunden|Automatische Übersetzung/.test(m.text)));
});

test("Grundstück (Verpachtung): Grundstück zur Miete, Fläche als Grundstücksgröße, Verpachtung steht in der Mail", async () => {
  const { r, mails, aufrufe } = await lauf({ ...person, concern: "Immobilie vermieten", object_type: "Grundstück (Verpachtung)", location: "Teltow",
    property_details: { "seller-area-value": "1200" } });
  assert.strictEqual(r.statusCode, 200, r.body);
  const units = aufrufe.filter((a) => a.methode === "POST" && a.pfad === "/units");
  assert.strictEqual(units.length, 1);
  const p = units[0].koerper.property || units[0].koerper;
  assert.strictEqual(p.marketing_type, "RENT");
  assert.strictEqual(p.rs_type, "TRADE_SITE");
  assert.strictEqual(p.plot_area, 1200);
  assert.ok(!p.living_space);
  assert.ok(mails.some((m) => /Verpachtung/.test(m.text)));
});
