/* Update 76: Objekte gehen nur einmal am Tag live. Die Webhooks bauen und prüfen im Tagesmodus nichts. */
const test = require("node:test");
const assert = require("node:assert");

async function mitModus(modus, fn) {
  const alt = { m: process.env.PROPSTACK_BUILD_MODUS, f: global.fetch, h: process.env.NETLIFY_BUILD_HOOK_URL };
  const aufrufe = [];
  global.fetch = async (url) => { aufrufe.push(url); return { ok: true, status: 200, json: async () => ({}) }; };
  process.env.NETLIFY_BUILD_HOOK_URL = "https://api.netlify.com/build_hooks/beispiel";
  if (modus === undefined) delete process.env.PROPSTACK_BUILD_MODUS; else process.env.PROPSTACK_BUILD_MODUS = modus;
  try { return await fn(aufrufe); } finally {
    global.fetch = alt.f;
    if (alt.m === undefined) delete process.env.PROPSTACK_BUILD_MODUS; else process.env.PROPSTACK_BUILD_MODUS = alt.m;
    if (alt.h === undefined) delete process.env.NETLIFY_BUILD_HOOK_URL; else process.env.NETLIFY_BUILD_HOOK_URL = alt.h;
  }
}

test("Standard ist der Tagesmodus, nur „sofort“ schaltet ihn ab", async () => {
  const { nurTaeglich } = require("../netlify/functions/_shared/build-sammler.js");
  await mitModus(undefined, async () => assert.strictEqual(nurTaeglich(), true));
  await mitModus("taeglich", async () => assert.strictEqual(nurTaeglich(), true));
  await mitModus("sofort", async () => assert.strictEqual(nurTaeglich(), false));
});

test("Objekt-Webhook: Statuswechsel in Propstack löst weder Abruf noch Build aus", async () => {
  await mitModus(undefined, async (aufrufe) => {
    const { handler } = require("../netlify/functions/propstack-build-hook.js");
    const r = await handler({ httpMethod: "POST", headers: {}, queryStringParameters: {}, body: JSON.stringify({ event: "property.updated", id: 1, property_status: "Vermarktung" }) });
    assert.strictEqual(r.statusCode, 200);
    assert.strictEqual(JSON.parse(r.body).skipped, true);
    assert.strictEqual(aufrufe.length, 0);
  });
});

test("Projekt-Webhook baut im Tagesmodus nicht", async () => {
  await mitModus(undefined, async (aufrufe) => {
    const { handler } = require("../netlify/functions/propstack-project-build-hook.js");
    const r = await handler({ httpMethod: "POST", headers: {}, queryStringParameters: {}, body: JSON.stringify({ project_id: 5 }) });
    assert.strictEqual(r.statusCode, 200);
    assert.strictEqual(aufrufe.length, 0);
  });
});

test("Der tägliche Build läuft weiter und löst genau einen Build aus", async () => {
  const { taeglicherBuild } = require("../netlify/functions/taeglicher-build.js");
  const aufrufe = [];
  const r = await taeglicherBuild({ jetzt: new Date("2026-12-10T05:00:00Z"), hookUrl: "https://api.netlify.com/build_hooks/x", abruf: async (u) => { aufrufe.push(u); return { status: 200 }; }, log: () => {} });
  assert.strictEqual(r.gebaut, true);
  assert.strictEqual(aufrufe.length, 1);
});
