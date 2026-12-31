// Update 125 (26.12.2026): Der Besucher sieht die Bestätigung, sobald die Anfrage sicher gespeichert ist; der Rest läuft im
// Hintergrund (formular-nachlauf-background.js). Scheitert danach die E-Mail oder Propstack, gibt es eine Meldung.
// Alles nachgebaut (Propstack, Postausgang, Netlify Blobs, Hintergrundaufruf), es geht nichts nach draußen.
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");

const FN = path.join(__dirname, "..", "netlify", "functions");
const datei = (n) => require.resolve(path.join(FN, n));

const NETLIFY = { "x-nf-site-id": "s", "x-nf-deploy-id": "d" };

/** Baut die Umgebung auf. hintergrund: Status der Hintergrundfunktion; mail(m): Ergebnis je Mail; fehler(methode, pfad): Status. */
async function umgebung({ hintergrund = 202, mail = () => ({ sent: true }), fehler = () => 0, fragenKaputt = false } = {}, tun) {
  const w = { mails: [], aufrufe: [], auftraege: [], logs: [], blobs: new Map() };
  const speicher = new Map();
  let id = 100;
  for (const k of Object.keys(require.cache)) if (k.startsWith(FN)) delete require.cache[k];
  const echt = require(datei("_shared/mailer.js"));
  require.cache[datei("_shared/mailer.js")].exports = { ...echt, sendInternalNotification: async (m) => { w.mails.push(m); return mail(m, w.mails.length); } };
  const nachlauf = require(datei("_shared/nachlauf.js"));
  nachlauf.PAUSEN = [1, 1];
  const alarm = require(datei("_shared/alarm.js"));
  const ablage = (m, schreiben = () => {}) => ({
    setJSON: async (k, v) => { schreiben(); m.set(k, JSON.parse(JSON.stringify(v))); },
    get: async (k) => m.get(k) || null,
    delete: async (k) => void m.delete(k),
    list: async () => ({ blobs: [...m.keys()].map((key) => ({ key })) }),
  });
  w.fragen = new Map();
  w.store = ablage(w.blobs);
  w.fragenStore = ablage(w.fragen, () => { if (fragenKaputt) throw new Error("Blobs"); });
  const blobs = require("@netlify/blobs");
  const alt = { fetch: global.fetch, env: { ...process.env }, log: console.log, warn: console.warn, error: console.error, blobs: require.cache[require.resolve("@netlify/blobs")].exports };
  require.cache[require.resolve("@netlify/blobs")].exports = { ...blobs, 
    // Wie live: ohne Site-ID aus den Kopfzeilen kein Zugang. Jeder Aufruf setzt die Umgebung neu.
    connectLambda(e) { w.verbunden = Boolean(e.blobs && e.headers["x-nf-site-id"]); },
    getStore: ({ name }) => { if (!w.verbunden) throw Object.assign(new Error("Blobs"), { name: "MissingBlobsEnvironmentError" }); return name === "website-fragen" ? w.fragenStore : w.store; } };
  Object.assign(process.env, { PROPSTACK_API_KEY: "test", NACHFRAGE_SECRET: "test", URL: "https://website.test" });
  for (const k of ["COCKPIT_EINGANG_URL", "META_CAPI_TOKEN", "FG_FINANZIERUNG_MAIL", "BESTAETIGUNG_FORMULARE", "UPTIME_EMPFAENGER"]) delete process.env[k];
  const merken = (...a) => void w.logs.push(JSON.stringify(a));
  console.log = console.warn = console.error = merken;
  global.fetch = async (url, opt = {}) => {
    const u = new URL(url), methode = opt.method || "GET";
    const antwort = (status, d) => ({ ok: status < 400, status, headers: new Map(), text: async () => JSON.stringify(d), json: async () => d });
    if (u.host === "website.test") {
      w.auftraege.push({ httpMethod: "POST", headers: Object.fromEntries(Object.entries(opt.headers).map(([k, v]) => [k.toLowerCase(), v])), body: opt.body });
      if (hintergrund === "netz") throw new TypeError("fetch failed");
      return antwort(hintergrund, {});
    }
    const pfad = u.pathname.replace(/^.*\/v\d+/, "");
    w.aufrufe.push(`${methode} ${pfad}`);
    const f = fehler(methode, pfad);
    if (f) return antwort(f, { errors: ["Test"] });
    if (methode === "POST") { const neu = { id: ++id }; speicher.set(`${pfad}/${id}`, neu); return antwort(201, neu); }
    if (pfad === "/property_statuses") return antwort(200, { data: [{ id: 1, name: "Akquise" }] });
    if (pfad === "/deal_pipelines") return antwort(200, { data: ["100 Verkauf", "400 Finanzierung"].map((name, i) => ({ id: i + 1, name, deal_stages: [{ id: 10 + i, name: "Neu" }] })) });
    if (pfad === "/saved_queries") return antwort(200, { data: [...speicher].filter(([k]) => k.startsWith("/saved_queries")).map(([, v]) => v) });
    if (methode === "PUT") return antwort(200, { ok: true });
    return speicher.has(pfad) ? antwort(200, speicher.get(pfad)) : antwort(404, {});
  };
  w.senden = (name, daten) => require(datei(`${name}.js`)).handler({ httpMethod: "POST", headers: { "user-agent": "Test", ...NETLIFY }, blobs: "x", body: JSON.stringify(daten) }, {});
  w.hintergrund = (auftrag = w.auftraege[0]) => require(datei("formular-nachlauf-background.js")).handler({ ...auftrag, headers: { ...auftrag.headers, ...NETLIFY }, blobs: "x" });
  w.uptime = (jetzt) => alarm.verschicken({ store: w.store, senden: async (m) => { w.mails.push(m); return mail(m, w.mails.length); }, log: merken, jetzt });
  try {
    return await tun(w);
  } finally {
    global.fetch = alt.fetch; process.env = alt.env; console.log = alt.log; console.warn = alt.warn; console.error = alt.error;
    require.cache[require.resolve("@netlify/blobs")].exports = alt.blobs;
  }
}

const person = { first_name: "Erika", last_name: "Mustertest", email: "erika@example.org", phone: "030 123", privacy_consent: true, consent: true };
const FAELLE = {
  "propstack-lead": { ...person, concern: "Finanzierung", concern_type: "finance", location: "Berlin", purchase_price: "400000" },
  "propstack-search-profile": { ...person, marketing_type: "BUY", property_type: "Wohnung", location: "Steglitz" },
};
const posts = (w, p) => w.aufrufe.filter((a) => a === `POST ${p}`).length;

for (const [name, daten] of Object.entries(FAELLE)) {
  test(`${name}: Bestätigung erst nach dem zurückgelesenen Kontakt, der Rest danach und nur einmal`, () => umgebung({}, async (w) => {
    const r = await w.senden(name, daten);
    assert.strictEqual(r.statusCode, 200, r.body);
    assert.ok(JSON.parse(r.body).ansprechpartner);
    assert.deepStrictEqual(w.aufrufe.map((a) => a.replace(/\d+$/, "ID")), ["POST /contacts", "GET /contacts/ID"]);
    assert.strictEqual(w.mails.length, 0);
    await w.hintergrund();
    assert.strictEqual(posts(w, "/contacts"), 1);
    assert.strictEqual(posts(w, "/tasks"), 1);
    assert.strictEqual(w.mails.length, 1);
    assert.match(w.mails[0].subject, /^Neue/);
    assert.strictEqual(w.blobs.size, 0, "kein Alarm offen");
  }));

  for (const [was, opt] of Object.entries({
    "Hintergrund nicht angenommen (404)": { hintergrund: 404 },
    "Hintergrund nicht erreichbar": { hintergrund: "netz" },
    "Kontakt nicht lesbar": { fehler: (m, p) => (m === "GET" && /^\/contacts\//.test(p) ? 404 : 0) },
    "Kontakt nicht anlegbar": { fehler: (m, p) => (m === "POST" && p === "/contacts" ? 500 : 0) },
  })) {
    test(`${name}: ${was} → alles vor der Bestätigung, die Mail ist raus`, () => umgebung(opt, async (w) => {
      const r = await w.senden(name, daten);
      assert.strictEqual(r.statusCode, 200, r.body);
      assert.strictEqual(w.mails.length, 1);
      assert.match(w.mails[0].subject, /Kontakt/.test(was) ? /NICHT in Propstack/ : /^Neue/);
      if (/Kontakt/.test(was)) assert.strictEqual(w.auftraege.length, 0);
    }));
  }

  test(`${name}: weder Kontakt noch Mail → der Besucher bekommt keine Bestätigung`, () =>
    umgebung({ mail: () => ({ sent: false, error: "x" }), fehler: (m, p) => (p === "/contacts" ? 500 : 0) }, async (w) => {
      const r = await w.senden(name, daten);
      assert.strictEqual(r.statusCode, 502);
      assert.strictEqual(JSON.parse(r.body).success, false);
    }));

  test(`${name}: Propstack scheitert nach der Bestätigung → Rückfall-Mail mit der ganzen Anfrage`, () =>
    umgebung({ fehler: (m, p) => (m === "POST" && p === "/tasks" ? 500 : 0) }, async (w) => {
      assert.strictEqual((await w.senden(name, daten)).statusCode, 200);
      await w.hintergrund();
      assert.strictEqual(w.mails.length, 1);
      assert.match(w.mails[0].subject, /NICHT in Propstack/);
      assert.match(w.mails[0].text, /erika@example\.org/);
      assert.match(w.mails[0].text, /angekommen: Kontakt \(ID \d+\)/);
    }));

  test(`${name}: E-Mail scheitert nach der Bestätigung → drei Versuche, Aufgabe in Propstack, Meldung über die Uptime-Prüfung`, () => {
    let kaputt = true;
    return umgebung({ mail: () => (kaputt ? { sent: false, error: "SMTP" } : { sent: true }) }, async (w) => {
      assert.strictEqual((await w.senden(name, daten)).statusCode, 200);
      await w.hintergrund();
      assert.strictEqual(w.mails.length, 3);
      assert.strictEqual(posts(w, "/tasks"), 2, "gewohnte Aufgabe und Alarm-Aufgabe");
      assert.strictEqual(w.blobs.size, 1);
      assert.doesNotMatch(JSON.stringify([...w.blobs]), /Erika|Mustertest|example\.org|030 ?123/);
      await w.uptime(Date.now());
      assert.strictEqual(w.blobs.size, 1, "Meldung bleibt, solange keine Mail geht");
      kaputt = false;
      await w.uptime(Date.now());
      assert.match(w.mails.at(-1).subject, /bitte prüfen/);
      assert.strictEqual(w.blobs.size, 0);
    });
  });
}

test("E-Mail geht beim zweiten Versuch: kein Alarm", () => umgebung({ mail: (m, n) => ({ sent: n > 1 }) }, async (w) => {
  await w.senden("propstack-lead", FAELLE["propstack-lead"]);
  await w.hintergrund();
  assert.strictEqual(w.mails.length, 2);
  assert.strictEqual(w.blobs.size, 0);
}));

test("Unterlagen: alles vor der Bestätigung, nichts über den Hintergrund", () => umgebung({}, async (w) => {
  const pdf = "data:application/pdf;base64," + Buffer.from("%PDF-1.4 test").toString("base64");
  const r = await w.senden("propstack-lead", { ...FAELLE["propstack-lead"], documents: [{ name: "a.pdf", filename: "a.pdf", type: "application/pdf", data: pdf, content: pdf, base64: pdf }] });
  assert.strictEqual(r.statusCode, 200, r.body);
  assert.strictEqual(w.auftraege.length, 0);
  assert.strictEqual(w.mails.length, 1);
}));

const FRAGE = { name: "Erika", email: "erika@example.org", question: "Test?", privacy_consent: true };

test("Kurze Frage: Bestätigung nach der Kopie, die Mail danach und nur einmal, dann ist die Kopie weg", () => umgebung({}, async (w) => {
  assert.strictEqual((await w.senden("website-question", FRAGE)).statusCode, 200);
  assert.strictEqual(w.mails.length, 0);
  assert.strictEqual(w.fragen.size, 1);
  await w.hintergrund();
  assert.strictEqual(w.mails.length, 1);
  assert.match(w.mails[0].subject, /^Neue Website-Frage von Erika/);
  assert.match(w.mails[0].text, /erika@example\.org[\s\S]*Test\?/);
  assert.strictEqual(w.fragen.size, 0);
  assert.strictEqual(w.blobs.size, 0);
}));

for (const [was, opt] of Object.entries({
  "Kopie nicht möglich": { fragenKaputt: true },
  "Hintergrund nicht angenommen": { hintergrund: 404 },
  "Hintergrund nicht erreichbar": { hintergrund: "netz" },
})) {
  test(`Kurze Frage: ${was} → die Mail geht vor der Bestätigung raus, ohne Mail keine Bestätigung`, async () => {
    await umgebung(opt, async (w) => {
      assert.strictEqual((await w.senden("website-question", FRAGE)).statusCode, 200);
      assert.strictEqual(w.mails.length, 1);
      if (opt.fragenKaputt) await w.hintergrund();
      assert.strictEqual(w.mails.length, 1, "keine zweite Mail");
      assert.strictEqual(w.fragen.size, 0);
    });
    await umgebung({ ...opt, mail: () => ({ sent: false }) }, async (w) => {
      assert.strictEqual((await w.senden("website-question", FRAGE)).statusCode, 500);
      assert.strictEqual(w.fragen.size, 0);
    });
  });
}

test("Kurze Frage: Mailserver weg → Kopie bleibt, die Uptime-Prüfung stellt sie später zu und löscht sie", () => {
  let kaputt = true;
  return umgebung({ mail: () => ({ sent: !kaputt }) }, async (w) => {
    const { nachsenden } = require(datei("_shared/fragen.js"));
    const lauf = (min) => nachsenden({ store: w.fragenStore, jetzt: Date.now() + min * 60000, log: () => {} });
    assert.strictEqual((await w.senden("website-question", FRAGE)).statusCode, 200);
    await w.hintergrund();
    assert.strictEqual(w.mails.length, 3);
    assert.strictEqual(w.fragen.size, 1);
    assert.strictEqual(await lauf(11), 0);
    assert.strictEqual(w.fragen.size, 1, "bleibt, solange keine Mail geht");
    kaputt = false;
    assert.strictEqual(await lauf(5), 0, "vorher gehört sie dem Hintergrund");
    assert.strictEqual(await lauf(11), 1);
    assert.match(w.mails.at(-1).text, /Test\?/);
    assert.strictEqual(w.fragen.size, 0);
    assert.doesNotMatch(w.logs.join("\n"), /Erika|example\.org|Test\?/);
  });
});

test("Aufwecken (HEAD): 204, nichts wird gespeichert oder verschickt", () => umgebung({}, async (w) => {
  for (const name of ["propstack-lead", "propstack-search-profile", "website-question"]) {
    const r = await require(datei(`${name}.js`)).handler({ httpMethod: "HEAD", headers: {} }, {});
    assert.strictEqual(r.statusCode, 204);
  }
  assert.deepStrictEqual([w.aufrufe.length, w.mails.length, w.fragen.size, w.logs.length], [0, 0, 0, 0]);
}));

test("Bricht der Nachlauf ab, meldet die Uptime-Prüfung ihn nach 20 Minuten, vorher nicht", () => umgebung({}, async (w) => {
  await require(datei("_shared/alarm.js")).offen({ headers: NETLIFY, blobs: "x" }, { requestId: "r1", formular: "propstack-lead", kontaktId: 5 });
  assert.strictEqual(await w.uptime(Date.now() + 10 * 60000), 0);
  assert.strictEqual(await w.uptime(Date.now() + 21 * 60000), 1);
  assert.match(w.mails[0].text, /Propstack-Kontakt 5/);
}));

test("Unerwarteter Fehler im Nachlauf → Alarm, die Funktion wirft nicht (sonst wiederholt Netlify den Auftrag)", () =>
  umgebung({ mail: () => { throw new Error("unerwartet"); } }, async (w) => {
    await w.senden("propstack-lead", FAELLE["propstack-lead"]);
    assert.strictEqual((await w.hintergrund()).statusCode, 200);
    assert.strictEqual(w.blobs.size, 1);
    assert.strictEqual([...w.blobs.values()][0].offen, false);
  }));

test("Hintergrundfunktion: ohne gültige Signatur passiert nichts", () => umgebung({}, async (w) => {
  await w.senden("propstack-lead", FAELLE["propstack-lead"]);
  const [auftrag] = w.auftraege, vorher = w.aufrufe.length;
  const kopf = auftrag.headers["x-fg-nachlauf"];
  await w.hintergrund({ ...auftrag, headers: {} });
  await w.hintergrund({ ...auftrag, headers: { "x-fg-nachlauf": kopf.replace(/.$/, (c) => (c === "0" ? "1" : "0")) } });
  await w.hintergrund({ ...auftrag, body: auftrag.body.replace("Erika", "Maria") });
  await w.hintergrund({ ...auftrag, headers: { "x-fg-nachlauf": `${Date.now() - 2 * 3600000}.${kopf.split(".")[1]}` } });
  assert.strictEqual(w.aufrufe.length, vorher);
  assert.strictEqual(w.mails.length, 0);
}));

test("Im Log stehen keine Personendaten", () => umgebung({ mail: () => ({ sent: false }) }, async (w) => {
  for (const [name, daten] of Object.entries(FAELLE)) await w.senden(name, daten);
  for (const a of w.auftraege) await w.hintergrund(a);
  assert.doesNotMatch(w.logs.join("\n"), /Erika|Mustertest|erika@|030 123/);
}));
