// Brief „Meta setup“ (16.12.2026): Conversions API nur mit Einwilligung und Token, Hashes, Ereignis-ID; Quelle in der Anfrage-Mail.
const test = require("node:test");
const assert = require("node:assert");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const capi = require("../netlify/functions/_shared/meta-capi.js");

const sha = (x) => crypto.createHash("sha256").update(x).digest("hex");
const lead = { email: " Max.Muster@Example.de ", phone: "0151 2345 6789", firstName: "Max", lastName: "Muster", concernType: "Immobilie verkaufen", sourceUrl: "https://fg-realestate.de/immobilienbewertung/" };
const data = { marketing_consent: true, meta_event_id: "leadabc12345", meta_fbp: "fb.1.1700000000000.123456789", meta_fbc: "fb.1.1700000000000.AbCd" };

test("Telefonnummern werden mit Ländervorwahl normalisiert", () => {
  assert.strictEqual(capi.telefon("0151 2345 6789"), "4915123456789");
  assert.strictEqual(capi.telefon("+49 1520 3083048"), "4915203083048");
  assert.strictEqual(capi.telefon("0049 30 123456"), "4930123456");
  assert.strictEqual(capi.telefon("12"), "");
});

test("Ereignis: nur Hashes, Kennung, Quelle; keine Klartextdaten", () => {
  const e = capi.baue({ data, lead, ip: "203.0.113.5", userAgent: "UA", jetzt: 1700000000000 });
  assert.strictEqual(e.event_name, "Lead");
  assert.strictEqual(e.event_id, "leadabc12345");
  assert.strictEqual(e.event_time, 1700000000);
  assert.deepStrictEqual(e.user_data.em, [sha("max.muster@example.de")]);
  assert.deepStrictEqual(e.user_data.ph, [sha("4915123456789")]);
  assert.strictEqual(e.user_data.fbp, data.meta_fbp);
  assert.strictEqual(e.user_data.fbc, data.meta_fbc);
  const roh = JSON.stringify(e);
  assert.ok(!/Muster|Example|0151|Max/.test(roh), "kein Klartext im Ereignis");
  assert.strictEqual(e.event_source_url, lead.sourceUrl);
});

test("ungültige Kennungen und Cookies werden verworfen", () => {
  const e = capi.baue({ data: { meta_event_id: "x y;", meta_fbp: "evil", meta_fbc: "<script>" }, lead });
  assert.strictEqual(e.event_id, undefined);
  assert.strictEqual(e.user_data.fbp, undefined);
  assert.strictEqual(e.user_data.fbc, undefined);
});

test("ohne Token oder ohne Marketing-Einwilligung wird nichts gesendet", async () => {
  const echt = global.fetch;
  let aufrufe = 0;
  global.fetch = async () => { aufrufe++; return { ok: true, status: 200 }; };
  try {
    delete process.env.FG_META_CAPI_TOKEN;
    assert.strictEqual((await capi.lead({ data, lead, event: {} })).gesendet, false);
    process.env.FG_META_CAPI_TOKEN = "t";
    assert.strictEqual((await capi.lead({ data: { ...data, marketing_consent: false }, lead, event: {} })).gesendet, false);
    assert.strictEqual((await capi.lead({ data: {}, lead, event: {} })).gesendet, false);
    assert.strictEqual(aufrufe, 0);
    const ok = await capi.lead({ data, lead, event: { headers: { "x-nf-client-connection-ip": "203.0.113.5", "user-agent": "UA" } } });
    assert.strictEqual(ok.gesendet, true);
    assert.strictEqual(aufrufe, 1);
  } finally {
    global.fetch = echt;
    delete process.env.FG_META_CAPI_TOKEN;
  }
});

test("ein Fehler beim Senden blockiert nichts", async () => {
  const echt = global.fetch;
  global.fetch = async () => { throw new Error("offline"); };
  process.env.FG_META_CAPI_TOKEN = "t";
  try {
    assert.strictEqual((await capi.lead({ data, lead, event: {} })).gesendet, false);
  } finally {
    global.fetch = echt;
    delete process.env.FG_META_CAPI_TOKEN;
  }
});

test("Anfrage-Mail nennt UTM, erste Seite und Verweis; die Formulare schicken die Einwilligung nur mit Marketing", () => {
  const funktion = fs.readFileSync(path.join(__dirname, "../netlify/functions/propstack-lead.js"), "utf8");
  assert.match(funktion, /Erste Seite der Sitzung: \$\{lead\.startPage/);
  assert.match(funktion, /Verweis \(Referrer\): \$\{lead\.referrer/);
  const browser = fs.readFileSync(path.join(__dirname, "../fg-design.js"), "utf8");
  assert.match(browser, /!toQuestion && marketing\) Object\.assign\(payload, \{ marketing_consent: true/);
  assert.match(browser, /fgdTrack\('generate_lead'/);
  assert.match(browser, /fgdTrack\('bewertung_schritt'/);
  assert.match(browser, /fgdTrack\('bewertung_nachfrage_gesendet'/);
});
