/**
 * Update 120 C6 / 121 §7 (29.12.2026): Anfragen von den Sprachseiten. Die Mail an F&G und die Notiz in Propstack beginnen mit
 * „Sprache des Kunden: …“, unter der Nachricht steht später eine deutsche Übersetzung.
 *
 * - Das Formular schickt „Sprache der Anfrage“ (Seite) und „Bevorzugte Sprache“ (Auswahl des Kunden) mit.
 * - Update 141 §1.6: nicht DeepL, sondern das Sprachmodell aus dem Cockpit-Konto. Bis es angeschlossen ist, steht nur das Original in der Mail.
 * - Übersetzt wird nur der Text der Nachricht, nie Name, E-Mail oder Telefon aus den Feldern. Ein Fehler hält die Anfrage nie auf.
 */
const clean = (v) => (v === null || v === undefined ? "" : String(v).trim());
const CODE = { Englisch: "EN", Russisch: "RU", Spanisch: "ES", Ukrainisch: "UK", Französisch: "FR" };
const WAHL = { ...CODE, Deutsch: "DE", Andere: "" };
const MAX = 3000;

/** Sprache der Seite, nur bekannte Werte; sonst "". */
const seite = (details) => (CODE[clean(details && details["Sprache der Anfrage"])] ? clean(details["Sprache der Anfrage"]) : "");

/** Erste Zeile der Mail oder "" bei deutschen Formularen. */
function zeile(details) {
  const s = seite(details);
  if (!s) return "";
  const w = clean(details["Bevorzugte Sprache"]);
  const zusatz = w in WAHL && w !== s ? (w === "Andere" ? ", möchte eine andere Antwortsprache (siehe Nachricht)" : `, Antwort gern auf ${w}`) : "";
  return `Sprache des Kunden: ${s}${zusatz}`;
}

/**
 * { text } oder { grund }. Wirft nie. `dienst` ist die Übersetzung über das Sprachmodell (Update 141 §4, noch nicht angeschlossen):
 * eine Funktion (text) => Promise<deutscher Text>. Ohne Dienst verlässt keine Nachricht unsere Systeme.
 */
async function uebersetzen(nachricht, details, dienst = null) {
  const text = clean(nachricht).slice(0, MAX);
  if (!seite(details) || !text) return { grund: "nichts" };
  if (!dienst) return { grund: "aus" };
  try {
    const t = clean(await dienst(text));
    return t ? { text: t } : { grund: "leer" };
  } catch (error) {
    return { grund: (error && error.name) || "Fehler" };
  }
}

/** Fügt die Übersetzung direkt unter der Nachricht in den Mailtext ein. */
function einsetzen(note, ergebnis) {
  if (!ergebnis || ["nichts", "aus"].includes(ergebnis.grund)) return note;
  const block = ergebnis.text
    ? `Automatische Übersetzung:\n${ergebnis.text}`
    : "Automatische Übersetzung: nicht verfügbar, bitte das Original lesen.";
  const marke = "\n\nMarketing-Quelle:\n";
  const i = note.lastIndexOf(marke);
  return i < 0 ? `${note}\n\n${block}` : `${note.slice(0, i)}\n\n${block}${note.slice(i)}`;
}

/** Felder, die nur das Formular beschreiben. */
const istKennung = (feld, wert) => feld === "Sprache der Anfrage" || feld === "Bevorzugte Sprache" || (feld === "form_type" && clean(wert).startsWith("anfrage-"));

module.exports = { istKennung, seite, zeile, uebersetzen, einsetzen };
