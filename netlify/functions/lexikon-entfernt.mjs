// Update 127 §5: zehn Lexikoneinträge sind dauerhaft entfernt. Sie antworten mit 410 (Gone), damit Google sie zügig aus dem Index nimmt.
// Eigene Funktion statt _redirects, weil Netlify den Status 410 dort nicht dokumentiert.
const BEGRIFFE = ["irr", "kapitalwert", "nettovermoegen", "nettovermogen", "nominalrendite", "opportunitaetskosten", "opportunitatskosten", "portfolio", "reale-rendite", "risikopuffer", "total-return", "zinseszins"];
const seite = `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Eintrag entfernt</title><style>body{font:18px/1.5 system-ui,sans-serif;margin:15vh auto;max-width:34rem;padding:0 24px;color:#1a1a1a}a{color:inherit}</style></head><body><h1>Diesen Eintrag gibt es nicht mehr</h1><p>Die übrigen Begriffe finden Sie im <a href="/lexikon/">Immobilienlexikon</a>.</p></body></html>`;
export default async () => new Response(seite, { status: 410, headers: { "content-type": "text/html; charset=utf-8" } });
export const config = { path: BEGRIFFE.flatMap((b) => [`/lexikon/${b}`, `/lexikon/${b}/`]) };
