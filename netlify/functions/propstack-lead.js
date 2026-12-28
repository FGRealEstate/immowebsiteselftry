const { sendInternalNotification } = require("./_shared/mailer");
const nachfrage = require("./_shared/nachfrage");
const bestaetigung = require("./_shared/bestaetigung");
const sprache = require("./_shared/sprache");
const logsafe = require("./_shared/logsafe");
const zustellung = require("./_shared/zustellung");
const ansprechpartner = require("./_shared/ansprechpartner");
const rueckfall = require("./_shared/rueckfall");
const cockpit = require("./_shared/cockpit");
const metaCapi = require("./_shared/meta-capi");
const nachlauf = require("./_shared/nachlauf");
const alarm = require("./_shared/alarm");
const PROPSTACK_BASE_URL = require("./_shared/propstack-basis").basis();

/**
 * netlify/functions/propstack-lead.js
 * Stabiler Lead-Prozess für Landingpage:
 *
 * Ziel:
 * - Kontakt zuverlässig anlegen/aktualisieren
 * - alle Formular-/Objektdaten verlustfrei im CRM speichern
 * - Käufer/Kapitalanlage: Suchprofil mit erweiterten Suchkriterien anlegen, wenn möglich
 * - Verkäufer/Vermieter: Kontakt wird als Eigentümer markiert + Bemerkung + Aufgabe
 * - Finanzierung: wird deutlich am Kontakt/Custom Field/Warnhinweis markiert
 * - Objektanlage V2: keine invaliden Felder property_space_value/internal_note/name mehr
 * - KEINE automatische Objektanlage per /units, damit Propstack keine fehlerhaften Objekte blockiert
 *
 * Objektanlage wird später separat richtig gebaut:
 * Kontakt -> Property/Objekt -> Eigentümerverknüpfung -> Deal
 */

exports.handler = async function (event) {
  // Update 31 §3: nur Anfrage-ID, Formulartyp, fehlende Felder, Endpunkte und Status ins Log, keine Personendaten
  const requestId = logsafe.requestId(event);
  console.log("PROPSTACK LEAD START", { requestId, method: event.httpMethod });

  try {
    if (event.httpMethod !== "POST") {
      return json(405, { success: false, error: "Method not allowed" });
    }

    const apiKey = process.env.PROPSTACK_API_KEY;
    if (!apiKey) {
      return json(500, { success: false, error: "PROPSTACK_API_KEY fehlt" });
    }

    const data = JSON.parse(event.body || "{}");
    const lead = normalizeLeadPayload(data);
    console.log("LEAD EINGANG:", { requestId, form: lead.concernType || "unbekannt", felder: Object.keys(data).length, dokumente: lead.documents.length });

    if (!lead.firstName || !lead.lastName || !lead.email || !lead.concernType || !lead.consent) {
      console.log("VALIDATION FAILED:", {
        requestId,
        form: lead.concernType || "unbekannt",
        missing: logsafe.missing(lead, ["firstName", "lastName", "email", "concernType", "consent"]),
      });

      return json(400, {
        success: false,
        error: "Pflichtfelder oder Datenschutz-Einwilligung fehlen.",
      });
    }

    // Update 28 §3.1: Wer „Mit einem Anruf“ wählt, muss eine Telefonnummer angeben (im Browser prüft fg-design.js das schon).
    if (normalize(lead.contactPreference) === "telefon" && !lead.phone) {
      console.log("VALIDATION FAILED:", { requestId, form: lead.concernType, missing: ["phone"] });
      return json(400, {
        success: false,
        error: "Bitte geben Sie Ihre Telefonnummer an, damit wir Sie anrufen können.",
      });
    }

    // Update 125: Erst der Kontakt mit der ganzen Anfrage (Notiz), zurückgelesen. Damit ist sie sicher gespeichert, der Besucher
    // bekommt die Bestätigung und der Rest läuft im Hintergrund weiter. Mit Unterlagen oder ohne Hintergrund alles vor der Antwort.
    const { note, contactPayload, api, formular, prot } = vorbereiten(data, lead, apiKey, requestId);
    let contactId = null;
    let kontaktDa = false;
    try {
      const contactResponse = await createContactWithFallback(apiKey, contactPayload, lead, note);
      contactId = getId(contactResponse, ["client", "contact", "data"]);
      kontaktDa = Boolean(await prot.pruefen("Kontakt", contactId, { endpoint: "/contacts" }));
    } catch (error) {
      prot.fehlgeschlagen("Kontakt", "/contacts", error);
    }
    if (contactId) console.log("CONTACT SAVED:", { requestId, contactId, gelesen: kontaktDa });

    const auftrag = { formular: "propstack-lead", requestId, daten: data, kontaktId: contactId, teile: prot.teile };
    const uebergeben = kontaktDa && !lead.documents.length && (await nachlauf.uebergeben({ ...auftrag, kopf: nachlauf.kopfzeilen(event) }));
    if (!uebergeben) {
      let ergebnis;
      try {
        ergebnis = await verarbeiten({ ...auftrag, event });
      } catch (error) {
        if (!kontaktDa) throw error;
        // Die Anfrage steht in Propstack. Der Besucher soll sie nicht noch einmal schicken, F&G bekommt die Meldung.
        console.error("PROPSTACK LEAD ERROR:", { requestId, ...logsafe.error(error) });
        await alarm.melden(event, { requestId, formular, kontaktId: contactId, api, was: ["Die Verarbeitung ist unerwartet abgebrochen. Bitte Aufgabe, Objekt oder Suchprofil und die E-Mail prüfen."] });
        ergebnis = { angekommen: true };
      }
      // Kein Kontakt in Propstack und keine Mail im Postfach: Die Anfrage ist nirgends angekommen. Das muss der Besucher erfahren.
      if (!ergebnis.angekommen) return zustellung.oeffentlich(502, { success: false, error: "Die Anfrage konnte gerade nicht gesendet werden." });
    }

    // Antwort an den Browser: nur success, message und wer sich meldet
    return zustellung.oeffentlich(200, { success: true, message: "Ihre Anfrage wurde erfolgreich übermittelt.", ansprechpartner: werMeldetSich(lead).wer });
  } catch (error) {
    console.error("PROPSTACK LEAD ERROR:", { requestId, ...logsafe.error(error) });
    // Fehlermeldung an den Browser: eigener Text
    return zustellung.oeffentlich(500, { success: false, error: "Die Anfrage konnte gerade nicht gesendet werden." });
  }
};

function vorbereiten(data, lead, apiKey, requestId) {
  // Update 48 §3: erste Zeile „Ansprechpartner laut Gebiet: …“ nach der Kontaktkarte des Gebiets (_shared/ansprechpartner.js); kein Propstack-Benutzer
  // Update 120 C6: Anfragen von den Sprachseiten beginnen mit „Sprache des Kunden: …“ (_shared/sprache.js)
  const sprachzeile = sprache.zeile(lead.propertyDetails);
  const note = (sprachzeile ? `${sprachzeile}\n` : "") + ansprechpartner.vorNotiz(buildNote(lead), { sourceUrl: lead.sourceUrl, zip: lead.zipCode, city: lead.city, orte: [lead.location] });
  const contactPayload = buildContactPayload(lead, note);

  // Update 32 §1: Jeder Teil wird nach dem Schreiben zurückgelesen (_shared/zustellung.js). Fehlt ein Teil, geht die
  // ganze Anfrage per Rückfall-Mail an das Postfach. Die Teile hängen am Kontakt; fehlt er, wird nichts weiter geschrieben.
  const api = zustellung.propstack(apiKey, PROPSTACK_BASE_URL);
  const formular = `propstack-lead (${mapLandingpageType(lead.concernType)})`;
  const prot = zustellung.protokoll(api, formular, requestId);
  return { note, contactPayload, api, formular, prot };
}

function werMeldetSich(lead) {
  const gebiet = ansprechpartner.kontaktFuer({ sourceUrl: lead.sourceUrl, zip: lead.zipCode, city: lead.city, orte: [lead.location] });
  const art = bestaetigung.artFuer({ anliegen: lead.rawConcern, formType: lead.propertyDetails && lead.propertyDetails.form_type });
  return { gebiet, art, wer: art ? bestaetigung.personFuer(art, gebiet) : gebiet };
}

/**
 * Alles nach dem Kontakt: übrige Teile in Propstack, Mails, Cockpit, Meta. Läuft im Hintergrund (formular-nachlauf-background.js)
 * oder, wenn das nicht geht, vor der Antwort an den Besucher.
 */
async function verarbeiten({ requestId, daten: data, kontaktId, teile, event, imHintergrund = false }) {
    const apiKey = process.env.PROPSTACK_API_KEY;
    const lead = normalizeLeadPayload(data);
    const { note, contactPayload, api, formular, prot } = vorbereiten(data, lead, apiKey, requestId);
    prot.uebernehmen(teile);
    // Update 121 §7: Die Übersetzung steht nur in den Mails an F&G und läuft neben Propstack her.
    const uebersetzung = sprache.uebersetzen("message_text" in data ? data.message_text : lead.message, lead.propertyDetails);
    let contactId = kontaktId;
    // Update 124: Status und Deal-Phasen hängen nicht am Kontakt und werden gleich gelesen.
    // Beide Funktionen fangen ihre Fehler selbst ab und geben dann null zurück.
    const mitObjekt = lead.concernType === "sell" || lead.concernType === "rent";
    const vorab = {
      statusId: mitObjekt && lead.hasAnyObjectSignal ? findPropertyStatusId(apiKey, "Akquise") : null,
      phase: (mitObjekt && lead.hasAnyObjectSignal) || lead.concernType === "finance" ? findBestDealStage(apiKey, lead.concernType) : null,
    };

    let propertyId = null;
    if (contactId) {
      // 24.12.2026: Die Teile hängen nur am Kontakt und laufen gleichzeitig, sonst wartet der Besucher auf jeden Propstack-Aufruf
      // nacheinander (Finanzierung live: 14,5 s). Allein der Deal braucht vorher das Objekt.
      const objektUndDeal = async () => {
        // Verkauf/Vermietung: wenn der Eigentümer Objektdaten angibt, legen wir ein echtes Propstack-Objekt an
        // und verknüpfen den Kontakt direkt über relationships_attributes als owner.
        // Update 48 §3: Finanzierungsanfragen bekommen einen eigenen Deal in „400 Finanzierung“. Ein Deal braucht laut Propstack-Doku
        // („Deals“: „das Deal-Objekt mit 3 Pflicht-Feldern: client_id, property_id und deal_stage_id“) ein Objekt, deshalb „Finanzierung: …“.
        const propertyResult = lead.concernType === "finance"
          ? await maybeCreateFinancingProperty(apiKey, lead, note)
          : await maybeCreateOwnerProperty(apiKey, contactId, lead, note, vorab.statusId);
        // Der Deal braucht nur die ID aus der Antwort; das Rücklesen des Objekts läuft daneben und zählt weiter als Prüfung.
        const objektGelesen = pruefeTeil(prot, "Objekt", "/units", propertyResult);
        const objektId = propertyResult.ok && !propertyResult.skipped ? zustellung.idAus(propertyResult.result) : null;
        // Update 51 §7: Klappt erst ein Rückfall-Versuch, steht das im Log und im Blobs-Zähler für die wöchentliche Prüfung.
        const deal = async () => {
          const dealResult = await maybeCreateDealForOwnerObject(apiKey, contactId, objektId, lead, note, vorab.phase);
          await pruefeTeil(prot, "Deal", "/client_properties", dealResult);
        };
        [propertyId] = await Promise.all([objektGelesen, deal(), rueckfall.melden(event, { formular, endpoint: "/units", ergebnis: propertyResult })]);
      };
      const suchprofil = async () => {
        const searchProfileResult = await maybeCreateSearchProfile(apiKey, contactId, lead, note);
        await pruefeTeil(prot, "Suchprofil", "/saved_queries", searchProfileResult, { kontaktId: contactId });
      };
      const aufgabe = async () => {
        const taskResult = await safeCreateFollowUpTask(apiKey, contactId, lead, note);
        await pruefeTeil(prot, "Aufgabe", "/tasks", taskResult.ok === false ? taskResult : { ok: true, result: taskResult });
      };
      // allSettled: Jeder Teil läuft zu Ende, auch wenn ein anderer scheitert. Einen unerwarteten Fehler danach weitergeben wie bisher.
      const ergebnisse = await Promise.allSettled([
        safeUpdateContact(apiKey, contactId, contactPayload.client),
        suchprofil(),
        objektUndDeal(),
        aufgabe(),
      ]);
      const unerwartet = ergebnisse.find((r) => r.status === "rejected");
      if (unerwartet) throw unerwartet.reason;

      const documentResults = lead.documents.length
        ? await uploadDocuments(apiKey, { contactId, propertyId, documents: lead.documents })
        : [];
      documentResults.filter((d) => !d.ok).forEach((d) => prot.fehlgeschlagen("Dokument", "/documents", d.errorObject));
    }

    const uebersetzt = await uebersetzung;
    if (!["nichts", "aus", undefined].includes(uebersetzt.grund)) console.warn("UEBERSETZUNG:", { requestId, grund: uebersetzt.grund });
    const mailtext = sprache.einsetzen(note, uebersetzt);

    // Interne Benachrichtigung. Update 32 §1.2: Ist alles in Propstack angekommen, die gewohnte Mail
    // „Neue Website-Anfrage: …“. Fehlt etwas, stattdessen die Rückfall-Mail „Website-Anfrage NICHT in Propstack angekommen“
    // mit der vollständigen Anfrage. Ein Mailfehler blockiert die CRM-Übermittlung nicht.
    const fehlend = prot.fehlend();
    if (fehlend.some((t) => t.teil === "Kontakt")) contactId = null; // nur ein zurückgelesener Kontakt gilt als angekommen
    const internalNotification = await nachlauf.mitWiederholung(() => fehlend.length
      ? zustellung.rueckfallMail({
          formular,
          requestId,
          text: mailtext,
          replyTo: lead.email,
          protokoll: prot,
          hinweis: fehlend.some((t) => t.teil === "Dokument") ? "Hochgeladene PDF-Unterlagen sind nicht in Propstack. Bitte beim Absender anfordern." : "",
        })
      : sendInternalNotification({
          subject: `Neue Website-Anfrage: ${mapLandingpageType(lead.concernType)} – ${lead.fullName}`,
          replyTo: lead.email,
          text: mailtext,
        }), imHintergrund);

    if (!contactId && !internalNotification.sent) return { angekommen: false };

    // Update 125: Was nach der Bestätigung scheitert, meldet _shared/alarm.js
    const was = [];
    if (!internalNotification.sent) was.push(`Die E-Mail an das Postfach ging nicht raus.${fehlend.length ? ` In Propstack fehlt: ${[...new Set(fehlend.map((t) => t.teil))].join(", ")}.` : ""}`);

    // Nachlauf gleichzeitig: Mail an Timon mit Cockpit-Meldung und Meta hängen nicht voneinander ab.
    const mailUndCockpit = async () => {
      // Update 72 §3.3: Finanzierungsanfragen zusätzlich per Mail an Timon (FG_FINANZIERUNG_MAIL; ohne Variable übersprungen)
      let finanzMail = null;
      if (lead.concernType === "finance" && process.env.FG_FINANZIERUNG_MAIL) {
        const r = await nachlauf.mitWiederholung(() => sendInternalNotification({
          to: process.env.FG_FINANZIERUNG_MAIL,
          subject: `Neue Finanzierungsanfrage – ${lead.fullName}`,
          replyTo: lead.email,
          text: mailtext,
        }), imHintergrund);
        if (!r.sent) was.push("Die E-Mail an Timon zur Finanzierungsanfrage ging nicht raus.");
        finanzMail = r.sent ? "gesendet" : "fehlgeschlagen";
      }

      // Update 72 §3.1: zusätzlich ins F&G Cockpit (nach Propstack und Postfach, blockiert nichts, ohne Variablen übersprungen)
      await cockpit.melden("propstack-lead", data, {
        requestId,
        propstackKontaktId: contactId,
        weiterleitung: {
          propstack: contactId ? (fehlend.length ? "teilweise" : "angelegt") : "fehlt",
          postfach: internalNotification.sent ? (fehlend.length ? "Rückfall-Mail" : "Mail") : "fehlt",
          ...(finanzMail ? { finanzierung_timon: finanzMail } : {}),
        },
      });
    };
    const meta = async () => {
      // Meta Conversions API (nur mit Marketing-Einwilligung und gesetztem Token, siehe _shared/meta-capi.js)
      const capi = await metaCapi.lead({ data, lead, event });
      console.log("META CAPI:", { requestId, ...capi });
    };
    const nachlaufFertig = Promise.all([mailUndCockpit(), meta()]);
    nachlaufFertig.catch(() => {}); // wird unten abgewartet; ein Fehler dort darf vorher nicht als unbehandelt gelten

    // Update 19 §5: Bewertungsanfrage → Bestätigungsmail an den Absender mit Link auf die Nachfrage.
    // Ohne Kontakt in Propstack (Rückfall-Mail) kommt die Bestätigung ohne Link.
    const bewertungsMail = nachfrage.istBewertung(lead.rawConcern)
      ? nachlauf.mitWiederholung(() => sendValuationConfirmation(lead, contactId, data, propertyId), imHintergrund)
      : null;

    // Update 118 §3: Bestätigung an den Absender (alle Formulare außer der Bewertung, nur mit BESTAETIGUNG_FORMULARE=1)
    const { gebiet, art } = werMeldetSich(lead);
    const antwortMail = art ? await bestaetigung.senden(sendInternalNotification, lead.email, { art, name: lead.fullName, gebiet, nachricht: "message_text" in data ? data.message_text : lead.message, sprache: sprache.seite(lead.propertyDetails) }) : null;
    const wertMail = await bewertungsMail;
    if ([antwortMail, wertMail].some((m) => m && !m.sent && !m.skipped)) was.push("Die Bestätigung an den Absender ging nicht raus.");
    await nachlaufFertig;
    if (was.length) await alarm.melden(event, { requestId, formular, kontaktId: contactId, was, api });
    return { angekommen: true, alarmiert: was.length > 0 };
}

/**
 * Update 32 §1.1: Ergebnis eines Schritts ({ ok, skipped, result, error }) ins Protokoll.
 * Absichtlich übersprungen (ok + skipped, z. B. kein Suchprofil bei Verkauf) zählt nicht als Teil.
 * Gibt die ID zurück, wenn der Teil angekommen ist, sonst null.
 */
async function pruefeTeil(prot, teil, endpoint, ergebnis, extra = {}) {
  if (!ergebnis || (ergebnis.ok && ergebnis.skipped)) return null;
  if (ergebnis.ok === false) return prot.fehlgeschlagen(teil, endpoint, ergebnis.error);
  return prot.pruefen(teil, zustellung.idAus(ergebnis.result), { ...extra, endpoint });
}

// Update 19 §5: Link mit Kontakt-ID und Signatur (_shared/nachfrage.js); ohne Geheimnis keine Mail
// (NACHFRAGE_SECRET oder ersatzweise der Propstack-Schlüssel, siehe nachfrage.geheimnis).
// Ein Mailfehler blockiert die Anfrage nicht.
async function sendValuationConfirmation(lead, contactId, data, propertyId) {
  try {
    const secret = nachfrage.geheimnis(process.env);
    if (!secret) return { sent: false, skipped: true, reason: "kein Geheimnis für den Nachfrage-Link" };
    const objectType = data.object_type || data.objectType;
    // Update 32 §2: Der Link trägt Kontakt und Objekt aus Schritt 1 (signiert), die Objektart und was Schritt 1 schon gefragt hat.
    // Ohne Kontakt in Propstack (Rückfall-Mail, Update 32 §1.2) kommt die Bestätigung ohne Link.
    const url = contactId
      ? await nachfrage.link({
          secret,
          base: process.env.URL || "https://fg-realestate.de",
          contactId,
          propertyId,
          objectType,
          schritt1: nachfrage.schritt1Angaben(lead.propertyDetails || {}, lead.houseNumber),
          anruf: nachfrage.perAnruf(lead.contactPreference),
        })
      : "";
    if (contactId && !url) return { sent: false, skipped: true, reason: "kein Nachfrage-Link" };
    // Update 28 §3.2: Version A (E-Mail) oder B (Anruf) je nach Kontaktwunsch, mit Adresse der Immobilie
    const mail = nachfrage.bestaetigung({ firstName: lead.firstName, lastName: lead.lastName, link: url, adresse: nachfrage.adresseText(data), anruf: nachfrage.perAnruf(lead.contactPreference), objectType });
    const result = await sendInternalNotification({
      to: lead.email,
      replyTo: process.env.WEBSITE_LEAD_EMAIL || "info@fg-realestate.de",
      ...mail,
    });
    return { sent: Boolean(result.sent), skipped: Boolean(result.skipped), reason: result.reason || result.error || "" };
  } catch (error) {
    console.error("BEWERTUNG BESTAETIGUNG ERROR:", logsafe.error(error));
    return { sent: false, skipped: false, reason: error.message };
  }
}

function normalizeLeadPayload(data) {
  const firstName = clean(data.first_name || data.firstName);
  const lastName = clean(data.last_name || data.lastName);
  const email = clean(data.email);
  const phone = clean(data.phone);

  const rawConcern = clean(data.concern || data.anliegen || data.type);
  const concernType = mapConcernType(rawConcern);

  const objectType = normalizeObjectType(clean(data.object_type || data.objectType));
  // Update 23 B3: Die Bewertung fragt Straße, Hausnummer, PLZ und Ort einzeln ab; ohne Skript kommt kein „location“ mit.
  const street = clean(data.street);
  const houseNumber = clean(data.house_number);
  const zipCode = clean(data.zip_code);
  const city = clean(data.city);
  const addressParts = [[street, houseNumber].filter(Boolean).join(" "), [zipCode, city].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  const location = clean(data.location || data.address || data.ort) || addressParts;
  const budget = clean(data.budget);
  const budgetNumber = numberOrNull(budget);
  const timeframe = clean(data.timeframe || data.zeitrahmen);
  const contactPreference = clean(data.contact_preference || data.contactPreference) || "E-Mail";
  const message = clean(data.message || data.nachricht);

  const financingInterest = clean(data.financing_interest);
  const propertyDetailsWanted = clean(data.property_details_wanted);
  const managementTakeover = clean(data.management_takeover);

  const sourceUrl = clean(data.source_url || data.sourceUrl);
  // Brief „Meta setup“ (16.12.2026): die Anfrage trägt ihre Quelle. UTM der Seite des Formulars zuerst, sonst die UTM des ersten
  // Kontakts der Sitzung (fg-herkunft.js, damit die Quelle auch dann ankommt, wenn der Besucher von der Anzeige über mehrere Seiten kam).
  const erster = cockpit.herkunftAus(data);
  const utmSource = clean(data.utm_source) || clean(erster.utm_source);
  const utmMedium = clean(data.utm_medium) || clean(erster.utm_medium);
  const utmCampaign = clean(data.utm_campaign) || clean(erster.utm_campaign);
  const utmContent = clean(data.utm_content) || clean(erster.utm_content);
  const utmTerm = clean(data.utm_term) || clean(erster.utm_term);
  const startPage = clean(erster.landing_page);
  const referrer = clean(erster.referrer);

  let propertyDetails = isPlainObject(data.property_details) ? data.property_details : {};
  // Update 120 B2: „Grundstück (Verpachtung)“ kommt als Grundstück an; die Fläche ist dann die Grundstücksgröße, nie eine Wohnfläche
  if (/verpacht/i.test(clean(data.object_type || data.objectType))) {
    const { "seller-area-value": flaeche, ...rest } = propertyDetails;
    propertyDetails = { Vermarktung: "Verpachtung", ...rest, ...(clean(flaeche) ? { "seller-plot-area": flaeche } : {}) };
  }
  const documents = Array.isArray(data.documents) ? data.documents : [];

  const consent =
    data.privacy_consent === true ||
    data.privacy_consent === "true" ||
    data.privacy === "zugestimmt" ||
    data.consent === true ||
    data.consent === "true";

  const newsletterConsent =
    data.newsletter_consent === true ||
    data.newsletter_consent === "true" ||
    data.newsletter === true ||
    data.newsletter === "true";

  const hasFinancingInterest =
    concernType === "finance" ||
    isAffirmative(financingInterest) ||
    isAffirmative(data.financing_interest) ||
    isAffirmative(data.financingInterest);

  const fullName = `${firstName} ${lastName}`.trim();
  // Sprachseiten: Sprache und Formularkennung sagen nichts über eine Immobilie, sonst entstünde in Propstack ein leeres Objekt
  const hasPropertyDetails = Object.entries(propertyDetails).some(([key, value]) => clean(value) && !sprache.istKennung(key, value));
  const hasAnyObjectSignal = hasPropertyDetails || Boolean(location) || Boolean(objectType) || Boolean(budget);

  return {
    firstName,
    lastName,
    fullName,
    email,
    phone,
    rawConcern,
    concernType,
    objectType,
    location,
    street,
    houseNumber,
    zipCode,
    city,
    budget,
    budgetNumber,
    timeframe,
    contactPreference,
    message,
    financingInterest,
    propertyDetailsWanted,
    managementTakeover,
    sourceUrl,
    startPage,
    referrer,
    utmSource,
    utmMedium,
    utmCampaign,
    utmContent,
    utmTerm,
    propertyDetails,
    documents,
    consent,
    newsletterConsent,
    hasFinancingInterest,
    hasPropertyDetails,
    hasAnyObjectSignal,
  };
}

function getWarningNotice(lead) {
  if (lead.concernType === "sell") return "Eigentümer-Lead prüfen";
  if (lead.concernType === "rent") return "Vermietungs-/Eigentümer-Lead prüfen";
  if (lead.hasFinancingInterest) return "Website Lead prüfen – Finanzierung gewünscht";
  return "Website Lead prüfen";
}

function buildContactPayload(lead, note) {
  const isBuyerLike = lead.concernType === "buy" || lead.concernType === "investment";
  const isOwnerLike = lead.concernType === "sell" || lead.concernType === "rent";

  return {
    client: removeEmpty({
      first_name: lead.firstName,
      last_name: lead.lastName,
      name: lead.fullName,
      email: lead.email,
      phone: lead.phone || "",
      home_cell: lead.phone || undefined,
      source: "Website Landingpage",
      description: note,
      note,
      warning_notice: getWarningNotice(lead),

      buyer: isBuyerLike,
      owner: isOwnerLike,

      newsletter: lead.newsletterConsent,
      property_mailing_wanted: lead.newsletterConsent,
      accept_contact: true,
      gdpr_status: 2,

      partial_custom_fields: buildContactCustomFields(lead),
    }),
  };
}

function buildContactPayloadWithoutCustomFields(lead, note) {
  const isBuyerLike = lead.concernType === "buy" || lead.concernType === "investment";
  const isOwnerLike = lead.concernType === "sell" || lead.concernType === "rent";

  return {
    client: removeEmpty({
      first_name: lead.firstName,
      last_name: lead.lastName,
      name: lead.fullName,
      email: lead.email,
      phone: lead.phone || "",
      home_cell: lead.phone || undefined,
      source: "Website Landingpage",
      description: note,
      note,
      warning_notice: getWarningNotice(lead),
      buyer: isBuyerLike,
      owner: isOwnerLike,
      newsletter: lead.newsletterConsent,
      property_mailing_wanted: lead.newsletterConsent,
      accept_contact: true,
      gdpr_status: 2,
    }),
  };
}

function buildContactCustomFields(lead) {
  const details = lead.propertyDetails || {};
  const buyer = getBuyerSearchDetails(details);

  return removeEmpty({
    website_lead: true,
    landingpage_typ: mapLandingpageType(lead.concernType),
    anliegen: lead.rawConcern,
    lead_typ: mapLandingpageType(lead.concernType),

    immobilienart: lead.objectType,
    objektart: lead.objectType,
    standort: lead.location,
    suchgebiet: lead.concernType === "buy" || lead.concernType === "investment" ? lead.location : undefined,
    objektadresse: lead.concernType === "sell" || lead.concernType === "rent" ? lead.location : undefined,

    budget: lead.budget,
    budget_zahl: lead.budgetNumber,
    zeitrahmen: lead.timeframe,
    kontaktwunsch: lead.contactPreference,

    // Käufer-/Suchprofil-Daten aus der erweiterten Landingpage
    zimmeranzahl: buyer.roomsFrom,
    wohnflache: buyer.livingSpaceFrom,
    grundstucksflache: buyer.plotAreaFrom,
    balkon_terrasse: buyer.balcony,
    // Update 31 §2: kein Zustand mehr in objektzustand/ausstattung. Beide Felder gibt es in Propstack nur für Objekte,
    // und „Ausstattung“ ist kein Zustand. Der gewünschte Zustand steht weiter in Notiz und Suchprofil.

    // Falls diese Custom Fields in Propstack existieren, werden sie sauber befüllt.
    // Falls nicht, greift der Fallback und alle Werte bleiben trotzdem in Beschreibung/Aufgabe/Suchprofil erhalten.
    etage: buyer.floor,
    aufzug: buyer.elevator,
    stellplatz: buyer.parking,
    keller: buyer.basement,
    garten: buyer.garden,
    einbaukuche: buyer.kitchen,
    barrierefrei: buyer.barrierFree,
    badezimmer: buyer.bathroomsFrom,
    schlafzimmer: buyer.bedroomsFrom,

    quelle_url: lead.sourceUrl,
    nachricht: lead.message,
    datenschutz_zugestimmt: true,

    newsletter_gewuenscht: lead.newsletterConsent,
    immobilienmailing_gewuenscht: lead.newsletterConsent,

    finanzierungsberatung_gewunscht: lead.hasFinancingInterest ? "Ja" : "Nein",
    finanzierung_interesse: lead.hasFinancingInterest ? "Ja" : "Nein",
    finanzierung_interessiert: lead.hasFinancingInterest,
    finanzierung_lead: lead.concernType === "finance",
    finanzierung_objekt_vorhanden: boolOrText(clean(details.financing_object_available || details["visible-financing-object"])),
    finanzierung_eigenkapital_notiz: clean(details.financing_equity_note || details["visible-financing-equity"]),
    finanzierung_kaufpreis: lead.concernType === "finance" ? lead.budget : undefined,
    finanzierung_kaufpreis_zahl: lead.concernType === "finance" ? lead.budgetNumber : undefined,

    verwaltung_interessant:
      lead.concernType === "management" ||
      lead.concernType === "rent" ||
      Boolean(lead.managementTakeover),
    verwaltungsubernahme_gewuenscht_ab: lead.managementTakeover,
    vermietungslead: lead.concernType === "rent",
    property_details_wanted: boolOrText(lead.propertyDetailsWanted),

    offmarket_geeignet: lead.concernType === "investment" || normalize(lead.objectType).includes("offmarket"),
    bonitatsgepruft: false,

    website_rohdaten: compactJson({
      concern: lead.rawConcern,
      concernType: lead.concernType,
      objectType: lead.objectType,
      location: lead.location,
      budget: lead.budget,
      budgetNumber: lead.budgetNumber,
      timeframe: lead.timeframe,
      contactPreference: lead.contactPreference,
      newsletterConsent: lead.newsletterConsent,
      financingInterest: lead.financingInterest,
      hasFinancingInterest: lead.hasFinancingInterest,
      propertyDetailsWanted: lead.propertyDetailsWanted,
      managementTakeover: lead.managementTakeover,
      buyerSearchDetails: buyer,
      propertyDetails: lead.propertyDetails,
      sourceUrl: lead.sourceUrl,
      utmSource: lead.utmSource,
      utmMedium: lead.utmMedium,
      utmCampaign: lead.utmCampaign,
      utmContent: lead.utmContent,
      utmTerm: lead.utmTerm,
    }),

    utm_source: lead.utmSource,
    utm_medium: lead.utmMedium,
    utm_campaign: lead.utmCampaign,
    utm_content: lead.utmContent,
    utm_term: lead.utmTerm,
  });
}

function getBuyerSearchDetails(details) {
  return {
    roomsFrom: numberOrNull(firstValue(details, [
      "buyer-rooms-from", "buyer_rooms_from", "rooms_from", "zimmer_ab", "rooms"
    ])),
    livingSpaceFrom: numberOrNull(firstValue(details, [
      "buyer-living-space-from", "buyer_living_space_from", "living_space_from", "wohnflaeche_ab", "wohnflache_ab", "area_from"
    ])),
    plotAreaFrom: numberOrNull(firstValue(details, [
      "buyer-plot-area-from", "buyer_plot_area_from", "plot_area_from", "grundstueck_ab", "grundstuck_ab"
    ])),
    bedroomsFrom: numberOrNull(firstValue(details, [
      "buyer-bedrooms-from", "buyer_bedrooms_from", "bedrooms_from", "schlafzimmer_ab"
    ])),
    bathroomsFrom: numberOrNull(firstValue(details, [
      "buyer-bathrooms-from", "buyer_bathrooms_from", "bathrooms_from", "badezimmer_ab"
    ])),
    floor: clean(firstValue(details, [
      "buyer-floor", "buyer_floor", "floor", "etage"
    ])),
    balcony: boolOrText(firstValue(details, [
      "buyer-balcony", "buyer_balcony", "balcony", "balkon_terrasse"
    ])),
    elevator: boolOrText(firstValue(details, [
      "buyer-elevator", "buyer_elevator", "elevator", "aufzug"
    ])),
    parking: boolOrText(firstValue(details, [
      "buyer-parking", "buyer_parking", "parking", "stellplatz"
    ])),
    basement: boolOrText(firstValue(details, [
      "buyer-basement", "buyer_basement", "basement", "keller"
    ])),
    garden: boolOrText(firstValue(details, [
      "buyer-garden", "buyer_garden", "garden", "garten"
    ])),
    kitchen: boolOrText(firstValue(details, [
      "buyer-kitchen", "buyer_kitchen", "kitchen", "einbaukueche", "einbaukuche"
    ])),
    barrierFree: boolOrText(firstValue(details, [
      "buyer-barrier-free", "buyer_barrier_free", "barrier_free", "barrierefrei"
    ])),
    condition: clean(firstValue(details, [
      "buyer-condition", "buyer_condition", "condition", "objektzustand"
    ])),
  };
}

function firstValue(object, keys) {
  for (const key of keys) {
    if (object && object[key] !== undefined && object[key] !== null && clean(object[key]) !== "") {
      return object[key];
    }
  }
  return "";
}

function buildNote(lead) {
  const detailLines = Object.entries(lead.propertyDetails || {})
    .filter(([, value]) => clean(value))
    .map(([key, value]) => `${humanizeKey(key)}: ${clean(value)}`);
  detailLines.push(...berechneteMietzeilen(lead));

  return [
    "Neue Website-Landingpage-Anfrage",
    "",
    `Name: ${lead.fullName}`,
    `E-Mail: ${lead.email}`,
    `Telefon: ${lead.phone || "-"}`,
    `Anliegen: ${lead.rawConcern || "-"}`,
    `Lead-Typ: ${mapLandingpageType(lead.concernType)}`,
    `Immobilienart / Thema: ${lead.objectType || "-"}`,
    `Standort / Suchgebiet / Objektadresse: ${lead.location || "-"}`,
    `Budget / Preisrahmen / Preisvorstellung: ${lead.budget || "-"}`,
    `Zeitrahmen: ${lead.timeframe || "-"}`,
    `Kontaktwunsch: ${lead.contactPreference || "-"}`,
    `Newsletter / Immobilienmailing: ${lead.newsletterConsent ? "Ja" : "Nein"}`,
    `Interesse an Finanzierungsberatung: ${lead.hasFinancingInterest ? "Ja" : "Nein"}`,
    `Weitere Objektdaten angegeben: ${lead.propertyDetailsWanted || "-"}`,
    `Verwaltungsübernahme interessant ab: ${lead.managementTakeover || "-"}`,
    "",
    "Objektdaten / Zusatzdaten:",
    ...(detailLines.length ? detailLines : ["-"]),
    "",
    "Nachricht:",
    lead.message || "-",
    "",
    "Marketing-Quelle:",
    `UTM Source: ${lead.utmSource || "-"}`,
    `UTM Medium: ${lead.utmMedium || "-"}`,
    `UTM Campaign: ${lead.utmCampaign || "-"}`,
    `UTM Content: ${lead.utmContent || "-"}`,
    `UTM Term: ${lead.utmTerm || "-"}`,
    `Erste Seite der Sitzung: ${lead.startPage || "-"}`,
    `Verweis (Referrer): ${lead.referrer || "-"}`,
    "",
    "Einwilligung:",
    "Datenschutz-Einwilligung wurde aktiv bestätigt.",
    `Zeitpunkt: ${new Date().toISOString()}`,
    `Quelle: ${lead.sourceUrl || "-"}`,
  ].join("\n");
}

async function createContactWithFallback(apiKey, contactPayload, lead, note) {
  try {
    return await propstackPost(apiKey, "/contacts", contactPayload);
  } catch (error) {
    console.warn("CONTACT CREATE WITH CUSTOM FIELDS FAILED:", logsafe.msg(error));
    console.warn("TRY CONTACT CREATE WITHOUT CUSTOM FIELDS");
    return await propstackPost(apiKey, "/contacts", buildContactPayloadWithoutCustomFields(lead, note));
  }
}

async function safeUpdateContact(apiKey, contactId, clientPayload) {
  const updatePayload = {
    client: removeEmpty({
      description: clientPayload.description,
      note: clientPayload.note,
      warning_notice: clientPayload.warning_notice,
      newsletter: clientPayload.newsletter,
      property_mailing_wanted: clientPayload.property_mailing_wanted,
      accept_contact: clientPayload.accept_contact,
      gdpr_status: clientPayload.gdpr_status,
      buyer: clientPayload.buyer,
      owner: clientPayload.owner,
      partial_custom_fields: clientPayload.partial_custom_fields,
    }),
  };

  try {
    return await propstackPut(apiKey, `/contacts/${contactId}`, updatePayload);
  } catch (error) {
    console.warn("CONTACT UPDATE WITH CUSTOM FIELDS SKIPPED:", logsafe.msg(error));

    try {
      const fallback = {
        client: removeEmpty({
          description: clientPayload.description,
          note: clientPayload.note,
          warning_notice: clientPayload.warning_notice,
          newsletter: clientPayload.newsletter,
          property_mailing_wanted: clientPayload.property_mailing_wanted,
          accept_contact: clientPayload.accept_contact,
          gdpr_status: clientPayload.gdpr_status,
          buyer: clientPayload.buyer,
          owner: clientPayload.owner,
        }),
      };

      return await propstackPut(apiKey, `/contacts/${contactId}`, fallback);
    } catch (fallbackError) {
      console.warn("CONTACT UPDATE FALLBACK SKIPPED:", logsafe.msg(fallbackError));
      return { ok: false, skipped: true, reason: fallbackError.message };
    }
  }
}


async function maybeCreateOwnerProperty(apiKey, contactId, lead, note, statusVorab) {
  const shouldCreate = lead.concernType === "sell" || lead.concernType === "rent";

  if (!shouldCreate) {
    return { ok: true, skipped: true, reason: "Für diesen Lead-Typ keine Objektanlage erforderlich." };
  }

  if (!lead.hasAnyObjectSignal) {
    return {
      ok: true,
      skipped: true,
      reason: "Keine ausreichenden Objektdaten angegeben. Kontakt/Aufgabe wurden gespeichert.",
    };
  }

  const property = await buildOwnerPropertyPayload(apiKey, contactId, lead, note, statusVorab);

  // Propstack V1 erwartet laut Doku bei POST /units einen Wrapper { property: {...} }.
  // Manche Accounts reagieren auf einzelne Attribute empfindlich. Deshalb robuste Fallbacks:
  // 1. Vollständiger sauberer Payload
  // 2. ohne Status
  // 3. ohne Custom Fields
  // 4. Minimalobjekt mit Eigentümer-Verknüpfung
  // Update 31 §2: lehnt Propstack den Zustandscode ab, folgt derselbe Payload mit Propstacks deutscher Bezeichnung, dann ohne Zustand.
  const conditionLabel = conditionOf(lead.propertyDetails || {}).label;
  const attempts = [
    { label: "full property", payload: { property } },
    ...(property.condition && conditionLabel ? [{ label: "condition as label", payload: { property: { ...property, condition: conditionLabel } } }] : []),
    { label: "without status", payload: { property: omitKeys(property, ["property_status_id"]) } },
    ...(property.condition ? [{ label: "without status and condition", payload: { property: omitKeys(property, ["property_status_id", "condition"]) } }] : []),
    { label: "without optional standard fields", payload: { property: omitKeys(property, ["property_status_id", "base_rent", "service_charge", "rental_income_actual", "rental_income_target", "rented", "industrial_area", "balcony_space", "interior_quality", "condition", "last_refurbishment", "rs_category", "country"]) } },
    { label: "without custom fields", payload: { property: omitKeys(property, ["partial_custom_fields", "interior_quality", "condition", "property_status_id", "base_rent", "service_charge", "rental_income_target", "rs_category", "country"]) } },
    { label: "without category", payload: { property: omitKeys(property, ["partial_custom_fields", "property_status_id", "rs_category", "country"]) } },
    {
      label: "minimal owner property",
      payload: {
        property: removeEmpty({
          title: property.title,
          unit_id: property.unit_id,
          marketing_type: property.marketing_type,
          object_type: property.object_type,
          rs_type: property.rs_type,
          city: property.city,
          address: property.address,
          note,
          relationships_attributes: property.relationships_attributes,
        }),
      },
    },
    {
      label: "ultra minimal owner property",
      payload: {
        property: removeEmpty({
          title: property.title,
          marketing_type: property.marketing_type,
          object_type: property.object_type,
          rs_type: property.rs_type,
          city: property.city,
          address: property.address,
          relationships_attributes: property.relationships_attributes,
        }),
      },
    },
  ];

  let lastError = null;
  const fehlversuche = [];

  for (const [i, attempt] of attempts.entries()) {
    try {
      console.log("PROPERTY CREATE ATTEMPT:", attempt.label);
      const result = await propstackPost(apiKey, "/units", attempt.payload);
      return { ok: true, attempt: attempt.label, versuch: i + 1, fehlversuche, result, used_payload: attempt.payload };
    } catch (error) {
      lastError = error;
      fehlversuche.push(`${attempt.label}: ${logsafe.msg(error)}`);
      console.warn("PROPERTY CREATE ATTEMPT FAILED:", attempt.label, logsafe.msg(error));
    }
  }

  return {
    ok: false,
    skipped: true,
    reason: "Objektanlage fehlgeschlagen.",
    error: lastError,
  };
}

async function buildOwnerPropertyPayload(apiKey, contactId, lead, note, statusVorab) {
  const details = lead.propertyDetails || {};
  const statusId = await (statusVorab || findPropertyStatusId(apiKey, "Akquise"));
  const objectMapping = mapOwnerObjectMapping(lead.objectType, details);
  const title = buildOwnerPropertyTitle(lead);
  const address = lead.location || undefined;
  const city = lead.city || extractCity(lead.location) || undefined;
  const priceNumber = lead.concernType === "sell" ? lead.budgetNumber : undefined;
  const coldRent = numberOrNull(firstValue(details, ["seller-cold-rent", "seller_cold_rent", "cold_rent", "net_cold_rent"])) || (lead.concernType === "rent" ? lead.budgetNumber : undefined);
  const netRentCurrent = numberOrNull(firstValue(details, ["seller-net-rent-current", "seller_net_rent_current", "net_rent_current"]));
  const netRentTarget = numberOrNull(firstValue(details, ["seller-net-rent-target", "seller_net_rent_target", "net_rent_target"]));
  const serviceCharge = numberOrNull(firstValue(details, ["seller-service-charge", "seller_service_charge", "service_charge"]));
  // Update 32 §2.2/§2.3: Nettokaltmiete im Monat (gesamt) und Nutzung aus Schritt 1 der Bewertung
  const rentMonthly = numberOrNull(details["seller-rent-monthly"]);
  const usage = clean(details["seller-usage"]);

  const property = removeEmpty({
    title,
    unit_id: buildUnitId(lead),
    marketing_type: lead.concernType === "rent" ? "RENT" : "BUY",
    object_type: objectMapping.object_type,
    rs_type: objectMapping.rs_type,
    rs_category: objectMapping.rs_category,

    address,
    street: lead.street || undefined,
    house_number: lead.houseNumber || undefined,
    zip_code: lead.zipCode || undefined,
    city,
    country: "DEU",

    price: priceNumber,
    // Update 51 §7: Propstack kennt cold_rent, net_cold_rent, rent, target_cold_rent, annual_net_rent, target_annual_net_rent,
    // last_modernization, balcony_area und status_id nicht (Feldliste von GET /units/:id?new=1 und API-Spezifikation v2,
    // gelesen 09.11.2026) und lehnte das ganze Objekt mit 400 ab (Befund 8). Die Werte gehen jetzt in Propstacks eigene Felder:
    // „Kaltmiete“ base_rent, „Nettomiete Ist p.a.“ rental_income_actual, „Nettomiete Soll p.a.“ rental_income_target,
    // „Letzte Modernisierung“ last_refurbishment, „Balkon/Terrasse Fläche ca.“ balcony_space. Für die Soll-Kaltmiete im Monat
    // hat Propstack kein Feld; sie steht wie alle Angaben in der Notiz und im Custom Field nettokaltmiete_soll.
    base_rent: rentMonthly || coldRent,
    service_charge: serviceCharge,
    // „Mtl. Mieteinnahmen“ (rental_income) ist in Propstack ein Textfeld, darum nicht
    rental_income_actual: netRentCurrent || (rentMonthly ? Math.round(rentMonthly * 12 * 100) / 100 : undefined),
    rental_income_target: netRentTarget,
    rented: /vermietet/i.test(usage) ? true : /selbst genutzt|leer stehend/i.test(usage) ? false : undefined,
    // Gewerbe: Fläche nie als Wohnfläche (Brief §2.4 D)
    industrial_area: numberOrNull(details["seller-commercial-area"]),
    living_space: numberOrNull(firstValue(details, ["seller-area-value", "seller_area_value", "living_space", "wohnflaeche"])),
    plot_area: numberOrNull(firstValue(details, ["seller-plot-area", "seller_plot_area", "plot_area", "grundstuecksflaeche"])),
    number_of_rooms: shouldUseRoomsForObject(lead.objectType) ? numberOrNull(firstValue(details, ["seller-rooms", "seller_rooms", "rooms", "zimmer"] )) : undefined,
    construction_year: numberOrNull(firstValue(details, ["seller-year", "seller_year", "construction_year", "baujahr"])),
    energy_efficiency_class: clean(firstValue(details, ["seller-energy", "seller_energy", "energy", "energieklasse"])),
    // Update 28 §2: Ausstattung ins Propstack-Standardfeld „Qualität der Ausstattung“ (interior_quality), das Sprengnetter liest.
    // Der Zustand (seller-quality) geht hier nicht mehr hinein; nur Ausstattungswerte werden übersetzt.
    interior_quality: interiorQuality(details).api,
    // Update 31 §2: Zustand ins Propstack-Standardfeld condition, das Sprengnetter liest (Zuordnung siehe CONDITION unten)
    condition: conditionOf(details).code,
    // Nur eine Jahreszahl (das Formular fragt „z. B. 2018“); anderer Text bleibt in Notiz und Custom Field letzte_modernisierung
    last_refurbishment: (clean(firstValue(details, ["seller-modernization", "seller_modernization", "modernization", "letzte_modernisierung"])).match(/^(19|20)\d{2}$/) || [])[0],
    balcony: isAffirmative(firstValue(details, ["seller-balcony", "seller_balcony", "balcony", "balkon"])),
    balcony_space: numberOrNull(firstValue(details, ["seller-balcony-area", "seller_balcony_area", "balcony_area"])),

    note,
    property_status_id: statusId || undefined,

    relationships_attributes: [
      {
        internal_name: "owner",
        related_client_id: contactId,
      },
    ],

    partial_custom_fields: buildOwnerPropertyCustomFields(lead),
  });

  return property;
}

function buildOwnerPropertyCustomFields(lead) {
  const details = lead.propertyDetails || {};
  const objectMapping = mapOwnerObjectMapping(lead.objectType, details);

  return removeEmpty({
    objekt_aus_landing_page: true,
    objekt_aus_landingpage: true,
    akquiseobjekt: true,
    website_prioritat: "Hoch",
    offmarket_geeignet: normalize(lead.objectType).includes("offmarket"),
    unterlagen_erhalten: lead.documents.length > 0,
    pdf_unterlagen_vorhanden: lead.documents.length > 0,

    objektart: lead.objectType,
    immobilienart: objectMapping.pretty,
    flachenart: clean(firstValue(details, ["seller-area-type", "seller_area_type"])),
    hausart: clean(firstValue(details, ["seller-house-subtype", "seller_house_subtype"])),
    wohnungsart: clean(firstValue(details, ["seller-apartment-subtype", "seller_apartment_subtype"])),
    etage: clean(firstValue(details, ["seller-floor", "seller_floor"])),
    // Update 31 §2: Custom Field „Objektzustand“ (Einfach, Gehoben, Luxus, Sanierungsbedürftig, Standard) nur mit genau passender Option
    objektzustand: conditionOf(details).objektzustand,
    ausstattung: interiorQuality(details).option,
    wohnflache: numberOrNull(firstValue(details, ["seller-area-value", "seller_area_value"])),
    grundstucksflache: numberOrNull(firstValue(details, ["seller-plot-area", "seller_plot_area"])),
    zimmeranzahl: shouldUseRoomsForObject(lead.objectType) ? numberOrNull(firstValue(details, ["seller-rooms", "seller_rooms"] )) : undefined,
    schlafzimmer: numberOrNull(firstValue(details, ["seller-bedrooms", "seller_bedrooms"])),
    badezimmer: numberOrNull(firstValue(details, ["seller-bathrooms", "seller_bathrooms"])),
    wohneinheiten: numberOrNull(firstValue(details, ["seller-units", "seller_units"])),
    gewerbeeinheiten: numberOrNull(firstValue(details, ["seller-commercial-units", "seller_commercial_units"])),
    nettokaltmiete_ist: numberOrNull(firstValue(details, ["seller-cold-rent", "seller_cold_rent", "seller-net-rent-current", "seller_net_rent_current"])),
    nettokaltmiete_soll: numberOrNull(firstValue(details, ["seller-cold-rent-target", "seller_cold_rent_target", "seller-net-rent-target", "seller_net_rent_target"])),
    hausgeld_nebenkosten: numberOrNull(firstValue(details, ["seller-service-charge", "seller_service_charge"])),
    leerstand_notiz: clean(firstValue(details, ["seller-vacancy-note", "seller_vacancy_note"])),
    // Update 32 §2.2: Nutzung aus Schritt 1 in das vorhandene Textfeld „Investment oder Eigennutz“
    investment_oder_eigennutz: clean(details["seller-usage"]),
    grundstuecksart: clean(firstValue(details, ["seller-plot-type", "seller_plot_type"])),
    erschliessung: clean(firstValue(details, ["seller-development-status", "seller_development_status"])),
    baujahr: numberOrNull(firstValue(details, ["seller-year", "seller_year"])),
    energieklasse: clean(firstValue(details, ["seller-energy", "seller_energy"])),
    balkon_terrasse: boolOrText(firstValue(details, ["seller-balcony", "seller_balcony"])),
    balkon_terrassenflache: numberOrNull(firstValue(details, ["seller-balcony-area", "seller_balcony_area"])),
    garten: boolOrText(firstValue(details, ["seller-garden", "seller_garden"])),
    aufzug: boolOrText(firstValue(details, ["seller-elevator", "seller_elevator"])),
    einbaukuche: boolOrText(firstValue(details, ["seller-kitchen", "seller_kitchen"])),
    keller: boolOrText(firstValue(details, ["seller-basement", "seller_basement"])),
    letzte_modernisierung: clean(firstValue(details, ["seller-modernization", "seller_modernization"])),
    verwaltungsubernahme_gewuenscht_ab: lead.managementTakeover,
    website_rohdaten: compactJson({ concern: lead.rawConcern, objectType: lead.objectType, propertyDetails: lead.propertyDetails }),
  });
}

async function findPropertyStatusId(apiKey, wantedName) {
  try {
    const response = await propstackGet(apiKey, "/property_statuses");
    const statuses = normalizeArray(response);
    const wanted = normalize(wantedName);
    const found = statuses.find((status) => normalize(status.name || status.title || status.label).includes(wanted));
    return found ? found.id : null;
  } catch (error) {
    console.warn("PROPERTY STATUS READ SKIPPED:", logsafe.msg(error));
    return null;
  }
}

async function maybeCreateDealForOwnerObject(apiKey, contactId, propertyId, lead, note, phaseVorab) {
  if (!(lead.concernType === "sell" || lead.concernType === "rent" || lead.concernType === "finance")) {
    return { ok: true, skipped: true, reason: "Für diesen Lead-Typ kein Eigentümer-Deal erforderlich." };
  }

  if (!propertyId) {
    return { ok: true, skipped: true, reason: "Kein Objekt angelegt, daher kein Objekt-Deal erstellt. Aufgabe/Kontakt sind vorhanden." };
  }

  const stage = await (phaseVorab || findBestDealStage(apiKey, lead.concernType));
  if (!stage || !stage.id) {
    // Update 32 §1.1: Ohne Phase fehlt der vorgesehene Deal; das zählt als fehlender Teil (Rückfall-Mail).
    return { ok: false, skipped: true, reason: "Keine passende Deal-Phase gefunden.", error: new Error("Keine Deal-Phase gefunden") };
  }

  const attempts = [
    {
      client_property: removeEmpty({
        client_id: contactId,
        contact_id: contactId,
        property_id: propertyId,
        unit_id: propertyId,
        deal_stage_id: stage.id,
        note,
        source: "Website Landingpage",
      }),
    },
    {
      client_property: removeEmpty({
        client_id: contactId,
        property_id: propertyId,
        deal_stage_id: stage.id,
        note,
      }),
    },
  ];

  let lastError = null;
  for (const payload of attempts) {
    try {
      const result = await propstackPost(apiKey, "/client_properties", payload);
      return { ok: true, stage, result };
    } catch (error) {
      lastError = error;
      console.warn("OWNER DEAL CREATE ATTEMPT FAILED:", logsafe.msg(error));
    }
  }

  return { ok: false, skipped: true, reason: "Deal konnte nicht erstellt werden.", stage, error: lastError };
}

async function findBestDealStage(apiKey, concernType) {
  try {
    const pipelinesResponse = await propstackGet(apiKey, "/deal_pipelines");
    const pipelines = normalizeArray(pipelinesResponse);
    const allStages = [];

    for (const pipeline of pipelines) {
      const pipelineName = pipeline.name || pipeline.title || pipeline.label || "";
      const stages = pipeline.deal_stages || pipeline.stages || pipeline.client_property_stages || [];
      for (const stage of stages) {
        allStages.push({ id: stage.id, name: stage.name || stage.title || stage.label || "", pipeline: pipelineName });
      }
    }

    // Update 48 §3: Eigentümer, die vermieten wollen, sind Eigentümer → „100 Eigentümer“ (bis dahin „300 Mieter“).
    // Finanzierungsanfragen → „400 Finanzierung / Neuer Finanzierungs-Lead“; ohne diese Phase kein Deal (Rückfall-Mail), keine andere Pipeline.
    const wanted = concernType === "finance"
      ? ["neuerfinanzierungslead", "finanzierung"]
      : ["neuereigentumerlead", "neuereigentuemerlead", "eigentumer", "eigentuemer"];

    for (const term of wanted) {
      const found = allStages.find((stage) => normalize(`${stage.pipeline} ${stage.name}`).includes(term));
      if (found) return found;
    }

    return concernType === "finance" ? null : allStages[0] || null;
  } catch (error) {
    console.warn("DEAL STAGES READ SKIPPED:", logsafe.msg(error));
    return null;
  }
}

/* Update 48 §3: Objekt für den Finanzierungs-Deal. Ohne Eigentümer-Verknüpfung (der Anfragende besitzt es nicht unbedingt),
   ohne Preis (das Formular fragt „Kaufpreis oder Darlehenssumme“; der Betrag steht in der Notiz) und ohne Status: Die Website
   zeigt nur Objekte mit Status „Vermarktung“, und die beiden bisher von der Website angelegten Objekte haben auch keinen
   (gelesen 08.11.2026). Objektart nur, wenn das Formular eine nennt oder das Vorhaben „Mehrfamilienhaus“ ist; lehnt Propstack
   ein Objekt ohne Art ab, folgt derselbe Satz mit der Standardart der Eigentümer-Objekte (Wohnung). */
async function maybeCreateFinancingProperty(apiKey, lead, note) {
  const vorhaben = (String(lead.message || "").match(/^Vorhaben: (.+)$/m) || [])[1] || "";
  const art = lead.objectType || (/mehrfamilien/i.test(vorhaben) ? "Mehrfamilienhaus" : "");
  const mapping = mapOwnerObjectMapping(art, {});
  const basis = removeEmpty({
    title: `Finanzierung: ${vorhaben || lead.objectType || "Anfrage"}${lead.location ? ` in ${lead.location}` : ""}`,
    unit_id: eindeutigeUnitId("FIN"),
    marketing_type: "BUY",
    address: lead.location || undefined,
    zip_code: lead.zipCode || undefined,
    city: lead.city || extractCity(lead.location) || undefined,
    note,
  });
  const mitArt = { ...basis, object_type: mapping.object_type, rs_type: mapping.rs_type };
  // Update 51 §7: object_type und rs_type sind bei Propstack Pflicht (API-Spezifikation v2, postProperties „required“); ohne Art
  // kam immer erst 400 (Befund 8). Darum zuerst mit Art (aus dem Formular oder die Standardart Wohnung), ohne Art nur als Rückfall.
  const attempts = art
    ? [{ label: "financing property", payload: { property: mitArt } }]
    : [{ label: "financing property with default type", payload: { property: mitArt } }, { label: "financing property without type", payload: { property: basis } }];

  let lastError = null;
  const fehlversuche = [];
  for (const [i, attempt] of attempts.entries()) {
    try {
      console.log("PROPERTY CREATE ATTEMPT:", attempt.label);
      const result = await propstackPost(apiKey, "/units", attempt.payload);
      return { ok: true, attempt: attempt.label, versuch: i + 1, fehlversuche, result };
    } catch (error) {
      lastError = error;
      fehlversuche.push(`${attempt.label}: ${logsafe.msg(error)}`);
      console.warn("PROPERTY CREATE ATTEMPT FAILED:", attempt.label, logsafe.msg(error));
    }
  }
  return { ok: false, skipped: true, reason: "Objekt für den Finanzierungs-Deal konnte nicht angelegt werden.", error: lastError };
}

function buildOwnerPropertyTitle(lead) {
  const type = lead.objectType || "Immobilie";
  const place = lead.location ? ` in ${lead.location}` : "";
  return `Akquise: ${type}${place}`;
}

// Update 51 §7: Propstack verlangt eine eindeutige Objektnummer (unit_id). „WEB-<Art>-<Datum>“ war für zwei Anfragen derselben Art
// am selben Tag gleich (Bewertung WEB-WOHNUN-20261108, danach Vermieten mit derselben Nummer, Befund 8): Die zweite scheiterte an
// jedem Versuch mit unit_id. Jetzt mit Uhrzeit (UTC) und drei Zufallszeichen, z. B. WEB-WOHNUN-20261109-143205-K7Q.
function eindeutigeUnitId(kuerzel) {
  const jetzt = new Date().toISOString();
  const stamp = `${jetzt.slice(0, 10).replace(/-/g, "")}-${jetzt.slice(11, 19).replace(/:/g, "")}`;
  const zufall = Math.random().toString(36).slice(2, 5).toUpperCase().padEnd(3, "0");
  return `WEB-${kuerzel}-${stamp}-${zufall}`;
}

function buildUnitId(lead) {
  const type = normalize(lead.objectType).slice(0, 6).toUpperCase() || "OBJ";
  return eindeutigeUnitId(type);
}

function mapOwnerObjectMapping(objectType, details) {
  const text = normalize(objectType);
  const sub = normalize(firstValue(details || {}, ["seller-house-subtype", "seller_house_subtype", "seller-subtype", "seller_subtype"]));

  // Update 32 §2: Nur Werte aus Propstacks API-Spezifikation v2 (rs_type kennt weder PLOT noch COMMERCIAL_UNIT;
  // INVEST_HOUSING_ESTATE ist „Wohnanlage“). Ein MFH mit Gewerbe wird in Schritt 2 zum Wohn-/Geschäftshaus.
  if (text.includes("grund")) return { object_type: "LIVING", rs_type: "TRADE_SITE", rs_category: "TRADE_SITE", pretty: "Grundstück" };
  if (text.includes("gewerbe")) return { object_type: "INVESTMENT", rs_type: "INVESTMENT", rs_category: "INVEST_COMMERCIAL_UNIT", pretty: "Gewerbe" };
  if (text.includes("mehrfamilien")) return { object_type: "INVESTMENT", rs_type: "INVESTMENT", rs_category: "INVEST_MULTI_FAMILY_HOUSE", pretty: "Mehrfamilienhaus" };
  if (text.includes("doppel") || sub.includes("doppel")) return { object_type: "LIVING", rs_type: "HOUSE", rs_category: "SEMIDETACHED_HOUSE", pretty: "Doppelhaushälfte" };
  if (text.includes("zweifamilien") || sub.includes("zweifamilien") || sub.includes("zfh")) return { object_type: "LIVING", rs_type: "HOUSE", rs_category: "TWO_FAMILY_HOUSE", pretty: "Zweifamilienhaus" };
  if (text.includes("reihenend") || sub.includes("reihenend")) return { object_type: "LIVING", rs_type: "HOUSE", rs_category: "TERRACE_END_HOUSE", pretty: "Reihenendhaus" };
  if (text.includes("reihenmittel") || sub.includes("reihenmittel")) return { object_type: "LIVING", rs_type: "HOUSE", rs_category: "MID_TERRACE_HOUSE", pretty: "Reihenmittelhaus" };
  if (text.includes("reihen") || sub.includes("reihen")) return { object_type: "LIVING", rs_type: "HOUSE", rs_category: "TERRACE_HOUSE", pretty: "Reihenhaus" };
  if (text.includes("villa") || sub.includes("villa")) return { object_type: "LIVING", rs_type: "HOUSE", rs_category: "VILLA", pretty: "Villa" };
  if (text.includes("bungalow") || sub.includes("bungalow")) return { object_type: "LIVING", rs_type: "HOUSE", rs_category: "BUNGALOW", pretty: "Bungalow" };
  if (text.includes("haus") || text.includes("einfamilien") || sub.includes("einfamilien") || sub.includes("efh")) return { object_type: "LIVING", rs_type: "HOUSE", rs_category: "SINGLE_FAMILY_HOUSE", pretty: "Einfamilienhaus" };
  if (text.includes("dachgeschoss")) return { object_type: "LIVING", rs_type: "APARTMENT", rs_category: "ROOF_STOREY", pretty: "Dachgeschosswohnung" };
  if (text.includes("loft")) return { object_type: "LIVING", rs_type: "APARTMENT", rs_category: "LOFT", pretty: "Loft" };
  if (text.includes("maisonette")) return { object_type: "LIVING", rs_type: "APARTMENT", rs_category: "MAISONETTE", pretty: "Maisonette" };
  if (text.includes("penthouse")) return { object_type: "LIVING", rs_type: "APARTMENT", rs_category: "PENTHOUSE", pretty: "Penthouse" };
  if (text.includes("terrassen")) return { object_type: "LIVING", rs_type: "APARTMENT", rs_category: "TERRACED_FLAT", pretty: "Terrassenwohnung" };
  if (text.includes("etagen")) return { object_type: "LIVING", rs_type: "APARTMENT", rs_category: "APARTMENT", pretty: "Etagenwohnung" };
  if (text.includes("erdgeschoss")) return { object_type: "LIVING", rs_type: "APARTMENT", rs_category: "GROUND_FLOOR", pretty: "Erdgeschosswohnung" };

  return { object_type: "LIVING", rs_type: "APARTMENT", rs_category: "APARTMENT", pretty: "Wohnung" };
}

function shouldUseRoomsForObject(objectType) {
  const text = normalize(objectType);
  return !(text.includes("grund") || text.includes("mehrfamilien") || text.includes("gewerbe"));
}

function omitKeys(object, keys) {
  const clone = { ...object };
  keys.forEach((key) => delete clone[key]);
  return clone;
}

async function maybeCreateSearchProfile(apiKey, contactId, lead, note) {
  const shouldCreate = lead.concernType === "buy" || lead.concernType === "investment";

  if (!shouldCreate) {
    return {
      ok: true,
      skipped: true,
      reason: "Für diesen Lead-Typ kein Suchprofil erforderlich.",
    };
  }

  const city = extractCity(lead.location);
  const buyer = getBuyerSearchDetails(lead.propertyDetails || {});
  const rsType = mapRsType(lead.objectType);
  const objectTypes = mapObjectTypeList(lead.objectType);

  // Wichtig: Propstack akzeptiert je nach Account/Version nicht jedes Suchprofil-Feld.
  // Deshalb versucht der Code zuerst eine reichere Variante und fällt danach automatisch
  // auf schlankere Varianten zurück. So bricht der Lead nicht ab.
  const richSavedQuery = removeEmpty({
    client_id: contactId,
    active: true,
    marketing_type: "BUY",
    cities: city ? [city] : undefined,
    regions: lead.location ? [lead.location] : undefined,
    price_to: lead.budgetNumber,
    rs_types: rsType ? [rsType] : undefined,
    object_types: objectTypes.length ? objectTypes : undefined,

    rooms_from: buyer.roomsFrom,
    number_of_rooms_from: buyer.roomsFrom,
    living_space_from: buyer.livingSpaceFrom,
    property_space_from: buyer.plotAreaFrom,
    plot_area_from: buyer.plotAreaFrom,
    bedrooms_from: buyer.bedroomsFrom,
    bathrooms_from: buyer.bathroomsFrom,

    balcony: buyer.balcony,
    terrace: buyer.balcony,
    elevator: buyer.elevator,
    lift: buyer.elevator,
    parking: buyer.parking,
    basement: buyer.basement,
    cellar: buyer.basement,
    garden: buyer.garden,
    fitted_kitchen: buyer.kitchen,
    barrier_free: buyer.barrierFree,
    condition: buyer.condition,
    property_condition: buyer.condition,

    note,
    internal_note: note,
  });

  const mediumSavedQuery = removeEmpty({
    client_id: contactId,
    active: true,
    marketing_type: "BUY",
    cities: city ? [city] : undefined,
    regions: lead.location ? [lead.location] : undefined,
    price_to: lead.budgetNumber,
    rs_types: rsType ? [rsType] : undefined,
    rooms_from: buyer.roomsFrom,
    living_space_from: buyer.livingSpaceFrom,
    note,
    internal_note: note,
  });

  const basicSavedQuery = removeEmpty({
    client_id: contactId,
    active: true,
    marketing_type: "BUY",
    cities: city ? [city] : undefined,
    regions: lead.location ? [lead.location] : undefined,
    price_to: lead.budgetNumber,
    rs_types: rsType ? [rsType] : undefined,
    note,
    internal_note: note,
  });

  const attempts = [
    { endpoint: "/saved_queries", payload: { saved_query: richSavedQuery }, label: "rich saved_query" },
    { endpoint: "/saved_queries", payload: { saved_query: mediumSavedQuery }, label: "medium saved_query" },
    { endpoint: "/saved_queries", payload: { saved_query: basicSavedQuery }, label: "basic saved_query" },
    { endpoint: "/search_profiles", payload: { search_profile: mediumSavedQuery }, label: "medium search_profile" },
    { endpoint: "/search_profiles", payload: { search_profile: basicSavedQuery }, label: "basic search_profile" },
  ];

  let lastError = null;
  for (const attempt of attempts) {
    try {
      console.log("SEARCH PROFILE ATTEMPT:", attempt.label);
      const result = await propstackPost(apiKey, attempt.endpoint, attempt.payload);
      return {
        ok: true,
        attempt: attempt.label,
        result,
        used_payload: attempt.payload,
      };
    } catch (error) {
      lastError = error;
      console.warn("SEARCH PROFILE CREATE ATTEMPT FAILED:", attempt.label, logsafe.msg(error));
    }
  }

  return {
    ok: false,
    skipped: true,
    reason: "Suchprofil konnte per API nicht angelegt werden. Daten stehen im Kontakt und in der Aufgabe.",
    error: lastError,
  };
}

async function safeCreateFollowUpTask(apiKey, contactId, lead, note) {
  const title = getTaskTitle(lead);
  const dueAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  const dueDate = dueAt.slice(0, 10);

  const attempts = [
    {
      task: removeEmpty({
        title,
        body: note,
        is_reminder: true,
        due_date: dueAt,
        client_ids: [contactId],
      }),
    },
    {
      task: removeEmpty({
        title,
        body: note,
        is_reminder: true,
        due_date: dueDate,
        client_ids: [contactId],
      }),
    },
  ];

  let lastError = null;
  for (const payload of attempts) {
    try {
      return await propstackPost(apiKey, "/tasks", payload);
    } catch (error) {
      lastError = error;
      console.warn("FOLLOWUP TASK ATTEMPT FAILED:", logsafe.msg(error));
    }
  }

  return {
    ok: false,
    skipped: true,
    reason: "Aufgabe konnte per API nicht angelegt werden. Daten stehen im Kontakt/Bemerkung.",
    error: lastError,
  };
}

function getTaskTitle(lead) {
  const type = mapLandingpageType(lead.concernType);
  if (lead.concernType === "sell") return `Eigentümer-Lead prüfen: Verkauf – ${lead.fullName}`;
  if (lead.concernType === "rent") return `Eigentümer-Lead prüfen: Vermietung – ${lead.fullName}`;
  if (lead.hasFinancingInterest) return `Finanzierung prüfen: ${type} – ${lead.fullName}`;
  return `Website Lead prüfen: ${type} – ${lead.fullName}`;
}

async function uploadDocuments(apiKey, input) {
  const results = [];
  const safeDocuments = input.documents
    .filter((file) => file && file.base64 && String(file.name || "").toLowerCase().endsWith(".pdf"))
    .slice(0, 3);

  for (const file of safeDocuments) {
    try {
      const result = await propstackPost(apiKey, "/documents", {
        document: removeEmpty({
          title: file.name || "Website-Unterlage.pdf",
          doc: file.base64,
          is_private: true,
          tags: ["Website Anfrage"],
          property_id: input.propertyId || undefined,
          client_id: input.propertyId ? undefined : input.contactId,
        }),
      });

      results.push({ ok: true, name: file.name, result });
    } catch (error) {
      console.warn("Dokument konnte nicht hochgeladen werden:", logsafe.msg(error));
      results.push({ ok: false, name: file.name, errorObject: error });
    }
  }

  return results;
}

// Update 32 §7.1: propstackGet fehlte. findPropertyStatusId und findBestDealStage riefen es auf, der Fehler wurde
// abgefangen, und so bekamen Verkaufs-, Vermietungs- und MFH-Anfragen nie den Status „Akquise“ und nie einen Deal.
async function propstackGet(apiKey, endpoint) {
  console.log("PROPSTACK GET:", logsafe.endpoint(endpoint));

  const response = await fetch(`${PROPSTACK_BASE_URL}${endpoint}`, {
    method: "GET",
    redirect: "manual",
    headers: {
      "X-API-KEY": apiKey,
      Accept: "application/json",
    },
  });

  return parsePropstackResponse(response, endpoint);
}

async function propstackPost(apiKey, endpoint, body) {
  console.log("PROPSTACK POST:", logsafe.endpoint(endpoint));

  const response = await fetch(`${PROPSTACK_BASE_URL}${endpoint}`, {
    method: "POST",
    // Dringend-Fix 02.11.: Schreibanfragen folgen keiner Umleitung (sonst wird aus POST ein GET)
    redirect: "manual",
    headers: {
      "X-API-KEY": apiKey,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(body),
  });

  return parsePropstackResponse(response, endpoint);
}

async function propstackPut(apiKey, endpoint, body) {
  console.log("PROPSTACK PUT:", logsafe.endpoint(endpoint));

  const response = await fetch(`${PROPSTACK_BASE_URL}${endpoint}`, {
    method: "PUT",
    // Dringend-Fix 02.11.: Schreibanfragen folgen keiner Umleitung (sonst wird aus POST ein GET)
    redirect: "manual",
    headers: {
      "X-API-KEY": apiKey,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(body),
  });

  return parsePropstackResponse(response, endpoint);
}

async function parsePropstackResponse(response, endpoint) {
  const text = await response.text();

  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }

  console.log("PROPSTACK RESPONSE:", logsafe.endpoint(endpoint), response.status);

  if (!response.ok) {
    throw logsafe.propstackError(response.status, endpoint, data);
  }

  return data;
}

function mapConcernType(value) {
  const text = normalize(value);

  if (text.includes("verkaufen") || text.includes("verkauf")) return "sell";
  if (text.includes("vermieten") || text.includes("vermietung")) return "rent";
  if (text.includes("finanzierung") || text.includes("finanz")) return "finance";
  if (text.includes("verwaltung")) return "management";
  if (text.includes("kapitalanlage") || text.includes("anlage")) return "investment";
  if (text.includes("suchen") || text.includes("mieten") || text.includes("miete")) return "buy";
  if (text.includes("kaufen") || text.includes("kauf")) return "buy";

  return "";
}

function normalizeObjectType(value) {
  const text = clean(value);
  const n = normalize(text);

  if (!text) return "";
  if (n.includes("dachgeschoss")) return "Dachgeschosswohnung";
  if (n.includes("loft")) return "Loft";
  if (n.includes("maisonette")) return "Maisonette";
  if (n.includes("penthouse")) return "Penthouse";
  if (n.includes("terrassenwohnung")) return "Terrassenwohnung";
  if (n.includes("eigentumswohnung") || n.includes("wohnung")) return "Wohnung";
  if (n.includes("mehrfamilien")) return "Mehrfamilienhaus";
  if (n.includes("zweifamilien") || n.includes("zfh")) return "Zweifamilienhaus";
  if (n.includes("doppel")) return "Doppelhaushälfte";
  if (n.includes("reihenend")) return "Reihenendhaus";
  if (n.includes("reihenmittel")) return "Reihenmittelhaus";
  if (n.includes("reihen")) return "Reihenhaus";
  if (n.includes("villa")) return "Villa";
  if (n.includes("bungalow")) return "Bungalow";
  if (n.includes("einfamilien") || n.includes("efh") || n.includes("haus")) return "Haus";
  if (n.includes("grund")) return "Grundstück";
  if (n.includes("gewerbe")) return "Gewerbe";
  if (n.includes("kapital") || n.includes("anlage")) return "Kapitalanlage";
  if (n.includes("offmarket")) return "Sonstiges";

  return text;
}

function mapLandingpageType(type) {
  return {
    buy: "Kauf",
    sell: "Verkauf",
    rent: "Vermietung",
    finance: "Finanzierung",
    management: "Verwaltung",
    investment: "Kapitalanlage",
  }[type] || "Website Lead";
}

function mapRsType(value) {
  const text = normalize(value);

  if (text.includes("dachgeschoss")) return "ROOF_STOREY";
  if (text.includes("loft")) return "LOFT";
  if (text.includes("maisonette")) return "MAISONETTE";
  if (text.includes("penthouse")) return "PENTHOUSE";
  if (text.includes("terrassenwohnung")) return "TERRACE_FLAT";
  if (text.includes("erdgeschoss")) return "GROUND_FLOOR";
  if (text.includes("mehrfamilien")) return "MULTI_FAMILY_HOUSE";
  if (text.includes("einfamilien") || text === "haus" || text.includes("haus")) return "SINGLE_FAMILY_HOUSE";
  if (text.includes("grund")) return "PLOT";
  if (text.includes("gewerbe")) return "COMMERCIAL_UNIT";
  if (text.includes("kapital") || text.includes("anlage")) return "INVEST_FREEHOLD_FLAT";
  if (text.includes("wohnung")) return "APARTMENT";

  return "APARTMENT";
}

function mapObjectTypeList(value) {
  const text = normalize(value);

  if (text.includes("dachgeschoss")) return ["ROOF_STOREY"];
  if (text.includes("loft")) return ["LOFT"];
  if (text.includes("maisonette")) return ["MAISONETTE"];
  if (text.includes("penthouse")) return ["PENTHOUSE"];
  if (text.includes("terrassenwohnung")) return ["TERRACE_FLAT"];
  if (text.includes("erdgeschoss")) return ["GROUND_FLOOR"];
  if (text.includes("mehrfamilien")) return ["MULTI_FAMILY_HOUSE"];
  if (text.includes("einfamilien") || text === "haus" || text.includes("haus")) return ["SINGLE_FAMILY_HOUSE"];
  if (text.includes("grund")) return ["PLOT"];
  if (text.includes("gewerbe")) return ["COMMERCIAL_UNIT"];
  if (text.includes("kapital") || text.includes("anlage")) return ["INVEST_FREEHOLD_FLAT"];
  if (text.includes("wohnung")) return ["APARTMENT"];

  return [];
}

function getId(response, keys) {
  if (!response) return null;
  if (response.id) return response.id;

  for (const key of keys) {
    if (response[key] && response[key].id) return response[key].id;
  }

  if (response.data && response.data.id) return response.data.id;
  return null;
}

function normalizeArray(response) {
  if (Array.isArray(response)) return response;
  if (response && Array.isArray(response.data)) return response.data;
  if (response && Array.isArray(response.deal_pipelines)) return response.deal_pipelines;
  if (response && Array.isArray(response.pipelines)) return response.pipelines;
  if (response && Array.isArray(response.property_statuses)) return response.property_statuses;
  if (response && Array.isArray(response.statuses)) return response.statuses;
  return [];
}

// Update 28 §2: Werte der Ausstattung genau wie in Propstack („Qualität der Ausstattung“: einfach, normal, gehoben, luxuriös).
// api = Wert für das Standardfeld interior_quality, option = Auswahl im Custom Field „Ausstattung“ dieses Kontos.
// Nimmt das neue Feld seller-interior-quality; aus seller-quality (ältere Landingpage) nur echte Ausstattungswerte, nie einen Zustand.
const INTERIOR_QUALITY = {
  luxurios: { api: "LUXURY", option: "luxus" },
  luxus: { api: "LUXURY", option: "luxus" },
  gehoben: { api: "SOPHISTICATED", option: "gehoben" },
  normal: { api: "NORMAL", option: "normal" },
  einfach: { api: "SIMPLE", option: "Einfach" },
};

// Update 31 §2: Zustand der Bewertungsanfrage → Propstack-Standardfeld condition (liest die Sprengnetter-Bewertung).
// Propstack speichert den Zustand als Code: die Doku zeigt im Rohdatenexport „condition": "DERELICT" und
// „interior_quality": "SIMPLE" (docs.propstack.de, Objekte, GET /v1/datadump/properties). GET /units liefert dieselben
// Werte übersetzt (saniert, gepflegt, renovierungsbedürftig …). Die API-Spezifikation v2 nennt für condition keine Liste.
// Versuch 1: code. Lehnt Propstack ihn ab, Versuch 2: label (Propstacks deutsche Bezeichnung), danach ohne Zustand.
// „Sanierungsbedürftig“ gibt es in Propstack als eigenen Wert, sein Code ist nicht dokumentiert: nächster dokumentierter
// Code NEED_OF_RENOVATION, dazu die genau passende Option im Custom Field „Objektzustand“.
const CONDITION = {
  neuwertigodersaniert: { code: "REFURBISHED", label: "saniert" },
  gepflegt: { code: "WELL_KEPT", label: "gepflegt" },
  renovierungsbedurftig: { code: "NEED_OF_RENOVATION", label: "renovierungsbedürftig" },
  sanierungsbedurftig: { code: "NEED_OF_RENOVATION", label: "sanierungsbedürftig" },
};

// Optionen des Custom Fields „Objektzustand“ (nur für Objekte, Stand 02.11.2026). Nur ein genau passender Wert wird gesetzt.
// Die alte Landingpage schickt Luxus, Gehoben, Einfach im selben Feld; sie passen genau und bleiben erhalten.
const OBJEKTZUSTAND_OPTIONS = ["Einfach", "Gehoben", "Luxus", "Sanierungsbedürftig", "Standard"];

function conditionOf(details) {
  const raw = firstValue(details || {}, ["seller-quality", "seller_quality", "quality", "condition"]);
  const value = normalize(raw);
  const entry = CONDITION[value] || {};
  const option = OBJEKTZUSTAND_OPTIONS.find((name) => normalize(name) === value);
  return { code: entry.code, label: entry.label, objektzustand: option };
}

function interiorQuality(details) {
  const neu = normalize(firstValue(details || {}, ["seller-interior-quality", "seller_interior_quality", "interior_quality"]));
  const alt = normalize(firstValue(details || {}, ["seller-quality", "seller_quality"]));
  return INTERIOR_QUALITY[neu] || INTERIOR_QUALITY[alt] || { api: undefined, option: undefined };
}

function clean(value) {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

function isPlainObject(value) {
  return Object.prototype.toString.call(value) === "[object Object]";
}

function normalize(value) {
  return clean(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "");
}

function numberOrNull(value) {
  // Update 32 §2: „72.5“ war 725 (Punkt als Tausender gelesen). Erst die Zahlformen aus nachfrage.zahl
  // („1.200“, „1.200,50“, „72,5“, „72.5“), sonst wie bisher alles außer Ziffern entfernen.
  const genau = nachfrage.zahl(value);
  if (Number.isFinite(genau)) return genau;
  const text = clean(value)
    .replace(/\./g, "")
    .replace(",", ".")
    .replace(/[^\d.]/g, "");

  if (!text) return null;

  const number = Number(text);
  return Number.isNaN(number) ? null : number;
}

function isAffirmative(value) {
  const text = normalize(value);
  return text === "ja" || text === "true" || text === "1" || text === "yes" || text.includes("finanzierung") || text.includes("gewunscht") || text.includes("interessiert");
}

function boolOrText(value) {
  const text = normalize(value);

  if (text === "ja" || text === "true") return true;
  if (text === "nein" || text === "false") return false;
  if (!text) return undefined;

  return value;
}

function extractCity(value) {
  const text = clean(value);
  if (!text) return "";

  return text
    .split(",")[0]
    .replace(/\d{5}/g, "")
    .trim();
}

function removeEmpty(object) {
  const result = {};

  for (const [key, value] of Object.entries(object)) {
    if (value === null || value === undefined || value === "") continue;
    if (Array.isArray(value) && value.length === 0) continue;
    if (isPlainObject(value) && Object.keys(value).length === 0) continue;

    result[key] = value;
  }

  return result;
}

function compactJson(value) {
  try {
    return JSON.stringify(value);
  } catch {
    return "";
  }
}

/**
 * Update 32 §2.3: berechnete Zeilen zur Miete aus Schritt 1 der Bewertung (Jahresnettokaltmiete, €/m², Bruttorendite).
 * Die Miete ist immer die monatliche Nettokaltmiete gesamt; €/m² nur aus der Fläche, die zur Objektart gehört.
 */
function berechneteMietzeilen(lead) {
  const d = lead.propertyDetails || {};
  const miete = numberOrNull(d["seller-rent-monthly"]);
  if (!miete) return [];
  const de = (n, stellen) => n.toLocaleString("de-DE", { minimumFractionDigits: stellen, maximumFractionDigits: stellen });
  const zeilen = [`Jahresnettokaltmiete (berechnet): ${de(Math.round(miete * 12 * 100) / 100, Number.isInteger(miete * 12) ? 0 : 2)} €`];
  const gewerbe = numberOrNull(d["seller-commercial-area"]);
  const wohnen = numberOrNull(d["seller-area-value"]);
  if (gewerbe) zeilen.push(`Nettokaltmiete je m² Gewerbe- bzw. Nutzfläche (berechnet): ${de(Math.round((miete / gewerbe) * 100) / 100, 2)} €/m²`);
  else if (wohnen) zeilen.push(`Nettokaltmiete je m² Wohnfläche (berechnet): ${de(Math.round((miete / wohnen) * 100) / 100, 2)} €/m²`);
  if (lead.concernType === "sell" && lead.budgetNumber) {
    zeilen.push(`Bruttorendite (berechnet, Jahresnettokaltmiete ÷ Preisvorstellung): ${de(Math.round(((miete * 12) / lead.budgetNumber) * 10000) / 100, 2)} %`);
  }
  return zeilen;
}

function humanizeKey(key) {
  return {
    "seller-rent-monthly": "Monatliche Nettokaltmiete gesamt in €",
    "seller-commercial-area": "Gewerbe- bzw. Nutzfläche in m²",
    "seller-usage": "Nutzung",
    "seller-area-type": "Flächenart",
    "seller-area-value": "Fläche in m²",
    "seller-rooms": "Zimmeranzahl",
    "seller-year": "Baujahr",
    "seller-energy": "Energielabel",
    "seller-balcony": "Balkon/Terrasse",
    "seller-balcony-area": "Balkon-/Terrassenfläche",
    "seller-plot-area": "Grundstücksgröße",
    "seller-quality": "Objektzustand",
    "seller-interior-quality": "Ausstattung",
    "buyer-rooms-from": "Zimmer ab",
    "buyer-living-space-from": "Wohnfläche ab m²",
    "buyer-plot-area-from": "Grundstück ab m²",
    "buyer-balcony": "Balkon/Terrasse gewünscht",
    "buyer-elevator": "Aufzug gewünscht",
    "buyer-condition": "Objektzustand gewünscht",
    "seller-modernization": "Letzte Modernisierung",
    financing_object_available: "Konkretes Objekt vorhanden",
    financing_equity_note: "Eigenkapital / Finanzierungsbemerkung",
    "visible-financing-object": "Konkretes Objekt vorhanden",
    "visible-financing-equity": "Eigenkapital / Finanzierungsbemerkung",
  }[key] || key;
}

function redactLargePayload(data) {
  const clone = { ...data };

  if (Array.isArray(clone.documents)) {
    clone.documents = clone.documents.map((doc) => ({
      name: doc.name,
      type: doc.type,
      base64: doc.base64 ? "[base64 gekürzt]" : undefined,
    }));
  }

  return clone;
}

function json(statusCode, body) {
  return {
    statusCode,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

// Formulare ohne JavaScript (Update 6, §1): POST als Formular → gleiche Nutzlast, dann Weiterleitung. Siehe _shared/formpost.js.
exports.handler = require("./_shared/formpost").wrap("propstack-lead", exports.handler, { "website-question": require("./website-question").handler });
exports._nachlauf = verarbeiten;
