const fs = require("fs");
const path = require("path");

function isPlainObject(input) {
    return Object.prototype.toString.call(input) === "[object Object]";
}

function normalizeText(input) {
    return String(input || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/€/g, "euro")
        .replace(/²/g, "2")
        .replace(/[^a-z0-9]+/g, "")
        .trim();
}

function isEmpty(input) {
    if (input === null || input === undefined) return true;
    if (input === false) return true;

    if (typeof input === "number") {
        return Number.isNaN(input) || input === 0;
    }

    if (Array.isArray(input)) {
        return input.length === 0;
    }

    if (typeof input === "string") {
        const text = input.trim().toLowerCase();

        return (
            text === "" ||
            text === "0" ||
            text === "0.0" ||
            text === "0,0" ||
            text === "0.00" ||
            text === "0,00" ||
            text === "-" ||
            text === "null" ||
            text === "undefined" ||
            text === "keine angabe" ||
            text === "keine" ||
            text === "n/a"
        );
    }

    return false;
}

function rawValue(input) {
    if (isEmpty(input)) return null;

    if (isPlainObject(input)) {
        return (
            rawValue(input.pretty_value) ||
            rawValue(input.value) ||
            rawValue(input.name) ||
            rawValue(input.label) ||
            rawValue(input.title) ||
            null
        );
    }

    return input;
}

function textValue(input) {
    const raw = rawValue(input);
    if (isEmpty(raw)) return null;

    const text = String(raw).trim();
    if (isEmpty(text)) return null;

    return text;
}

function htmlValue(input) {
    const text = textValue(input);
    if (!text) return null;

    const cleaned = text
        .replace(/<p><br><\/p>/gi, "")
        .replace(/<p>\s*<\/p>/gi, "")
        .replace(/<br\s*\/?>/gi, "<br>")
        .trim();

    const withoutHtml = cleaned.replace(/<[^>]*>/g, "").trim();
    if (isEmpty(withoutHtml)) return null;

    return cleaned;
}

// Update 106 §4: Texte aus Propstack beim Bauen glätten, damit sie in Propstack nicht angefasst werden müssen
function ohneStriche(text, ersatz) {
    return text == null ? text : String(text).replace(/\s+[–—]\s+|\s+-\s+(?=[A-ZÄÖÜ])/g, ersatz).replace(/\s*!{2,}/g, "");
}

function numberValue(input) {
    let raw = rawValue(input);
    if (isEmpty(raw)) return null;

    if (typeof raw === "string") {
        raw = raw
            .replace(/\s/g, "")
            .replace(/€/g, "")
            .replace(/m²/g, "")
            .replace(/qm/g, "")
            .replace(/\./g, "")
            .replace(",", ".")
            .replace(/[^\d.-]/g, "");
    }

    const number = Number(raw);
    if (Number.isNaN(number) || number === 0) return null;

    return number;
}

function booleanValue(input) {
    if (input === true || input === 1) return true;
    if (input === false || input === 0 || input === null || input === undefined) return false;

    if (isPlainObject(input)) {
        return booleanValue(
            input.value ??
            input.pretty_value ??
            input.name ??
            input.label
        );
    }

    const text = String(input).trim().toLowerCase();

    return (
        text === "true" ||
        text === "1" ||
        text === "ja" ||
        text === "yes" ||
        text === "vorhanden"
    );
}

function formatPrice(input) {
    const number = numberValue(input);
    if (!number) return null;

    return new Intl.NumberFormat("de-DE", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(number) + " €";
}

function formatNumber(input, suffix = "") {
    const number = numberValue(input);
    if (!number) return null;

    return new Intl.NumberFormat("de-DE", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    }).format(number) + suffix;
}

function formatInteger(input, suffix = "") {
    const number = numberValue(input);
    if (!number) return null;

    return new Intl.NumberFormat("de-DE", {
        maximumFractionDigits: 0
    }).format(number) + suffix;
}

function formatDate(input) {
    const clean = textValue(input);
    if (!clean) return null;

    const date = new Date(clean);

    if (Number.isNaN(date.getTime())) {
        return clean;
    }

    return new Intl.DateTimeFormat("de-DE", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
    }).format(date);
}

function slugify(input) {
    return String(input || "immobilie")
        .toLowerCase()
        .replace(/ä/g, "ae")
        .replace(/ö/g, "oe")
        .replace(/ü/g, "ue")
        .replace(/ß/g, "ss")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

function translateMarketingType(input) {
    const text = textValue(input);
    if (!text) return null;

    const key = text.toUpperCase();

    const map = {
        BUY: "Kauf",
        SALE: "Kauf",
        PURCHASE: "Kauf",
        RENT: "Miete",
        LEASE: "Miete"
    };

    return map[key] || text;
}

function translateObjectType(input) {
    const text = textValue(input);
    if (!text) return null;

    const key = text.toUpperCase();

    const map = {
        LIVING: "Wohnen",
        APARTMENT: "Wohnung",
        FLAT: "Wohnung",
        HOUSE: "Haus",
        MULTI_FAMILY_HOUSE: "Mehrfamilienhaus",
        SINGLE_FAMILY_HOUSE: "Einfamilienhaus",
        COMMERCIAL: "Gewerbe",
        OFFICE: "Büro",
        STORE: "Ladenfläche",
        PLOT: "Grundstück",
        LAND: "Grundstück",
        GARAGE: "Garage",
        PARKING: "Stellplatz"
    };

    return map[key] || text;
}

function isPlaceholder(label, input) {
    const clean = textValue(input);
    if (!clean) return true;

    const nLabel = normalizeText(label);
    const nValue = normalizeText(clean);

    if (!nValue) return true;
    if (nLabel && nValue === nLabel) return true;
    if (nLabel && nValue === nLabel + "ca") return true;

    const placeholders = [
        "beschreibung",
        "objektbeschreibung",
        "lage",
        "ausstattung",
        "sonstiges",
        "baujahr",
        "baujahrca",
        "erstellungsdatum",
        "co2emissionen",
        "co2emissionsklasse",
        "energieverbrauchswert",
        "energiekennwertstrom",
        "energiekennwertwarme",
        "bodenbelag",
        "objektzustand",
        "stellplatztyp",
        "etage",
        "etagenlage",
        "etagenzahl",
        "anzahlparkplatze",
        "verfugbarab",
        "heizungsart",
        "energietrager"
    ];

    return placeholders.includes(nValue);
}

function isStreetLike(input, unit = {}) {
    const text = textValue(input);
    if (!text) return false;

    const lower = text.toLowerCase();

    const street = textValue(unit.street);
    const houseNumber = textValue(unit.house_number);
    const address = textValue(unit.address);
    const shortAddress = textValue(unit.short_address);

    if (street && lower.includes(street.toLowerCase())) return true;
    if (address && lower.includes(address.toLowerCase())) return true;
    if (shortAddress && lower.includes(shortAddress.toLowerCase())) return true;
    if (street && houseNumber && lower.includes(houseNumber.toLowerCase())) return true;

    return (
        /\b(strasse|straße|str\.|weg|allee|platz|damm|gasse|ufer|ring)\b/i.test(text) &&
        /\d/.test(text)
    );
}

function customField(unit, key) {
    if (!unit || !unit.custom_fields) return null;

    const fields = unit.custom_fields;
    const direct = fields[key] || fields[key.toLowerCase()] || fields[key.toUpperCase()];
    if (direct !== undefined && direct !== null) return direct;

    // Propstack custom field keys can differ by spaces, umlauts or separators.
    // Normalized lookup keeps the website stable when labels are adjusted in the CRM.
    const wanted = normalizeText(key);
    for (const [fieldKey, value] of Object.entries(fields)) {
        if (normalizeText(fieldKey) === wanted) return value;
    }
    return null;
}

function firstText(unit, fields) {
    for (const field of fields) {
        let candidate;

        if (field.startsWith("custom_fields.")) {
            candidate = customField(unit, field.replace("custom_fields.", ""));
        } else {
            candidate = unit[field];
        }

        const clean = textValue(candidate);
        if (clean) return clean;
    }

    return null;
}

function firstNumber(unit, fields) {
    for (const field of fields) {
        let candidate;

        if (field.startsWith("custom_fields.")) {
            candidate = customField(unit, field.replace("custom_fields.", ""));
        } else {
            candidate = unit[field];
        }

        const clean = numberValue(candidate);
        if (clean) return clean;
    }

    return null;
}


function firstBoolean(unit, fields) {
    for (const field of fields) {
        const candidate = field.startsWith("custom_fields.")
            ? customField(unit, field.replace("custom_fields.", ""))
            : unit[field];
        if (candidate === null || candidate === undefined || candidate === "") continue;
        return booleanValue(candidate);
    }
    return false;
}

function getInvestmentStrategy(unit, marketingType, coldRentRaw) {
    if (marketingType === "Miete") return { key: "miete", label: "Miete", isInvestment: false };

    const explicit = firstText(unit, [
        "custom_fields.investment_oder_eigennutz", "custom_fields.investment oder eigennutz",
        "custom_fields.investment-oder-eigennutz", "custom_fields.investmentodereigennutz",
        "custom_fields.website_nutzung", "custom_fields.nutzungsart", "custom_fields.zielgruppe",
        "custom_fields.investment_typ", "custom_fields.investmenttyp", "custom_fields.verwendungszweck",
        "custom_fields.vermietungsstatus"
    ]);
    const ownerSignals = ["eigennutz", "selbstnutz", "bezugsfrei", "eigenbedarf", "neueszuhause", "selbstbezug"];
    const investmentSignals = ["kapitalanlage", "investment", "anleger", "vermietet", "rendite", "cashflow", "mietvertrag"];
    const explicitText = normalizeText(explicit || "");

    // A dedicated Propstack website/custom field is authoritative. This lets
    // the team override older rent/title data for vacant or newly positioned units.
    if (ownerSignals.some((signal) => explicitText.includes(signal))) {
        return { key: "eigennutz", label: "Eigennutz", isInvestment: false };
    }
    if (investmentSignals.some((signal) => explicitText.includes(signal))) {
        return { key: "kapitalanlage", label: "Kapitalanlage", isInvestment: true };
    }

    // Update 71 §1.3: Propstack liefert Titel und Beschreibungen als {label, value}. Ohne textValue() wurde daraus
    // „[object Object]“, kein Signal griff und alles fiel auf Eigennutz (so stand Dresden-Reick, vermietet, als Eigennutz da).
    const text = normalizeText([
        unit.title, unit.name, unit.description, unit.description_long, unit.description_note,
        customField(unit, "website_titel"), customField(unit, "headline")
    ].map(textValue).filter(Boolean).join(" "));
    const explicitInvestment = firstBoolean(unit, ["custom_fields.kapitalanlage", "custom_fields.investment", "custom_fields.anlageobjekt"]);
    // „Vermietet“ ist in Propstack ein Ja/Nein-Feld ({label, value}); nur ein echtes Ja zählt als Kapitalanlage.
    const vermietet = (isPlainObject(unit.rented) ? unit.rented.value : unit.rented) === true;
    const owner = ownerSignals.some((signal) => text.includes(signal));
    const investment = explicitInvestment || vermietet || investmentSignals.some((signal) => text.includes(signal)) || Boolean(coldRentRaw);

    if (owner && !investment) return { key: "eigennutz", label: "Eigennutz", isInvestment: false };
    if (investment) return { key: "kapitalanlage", label: "Kapitalanlage", isInvestment: true };
    return { key: "eigennutz", label: "Eigennutz", isInvestment: false };
}

function addDetail(list, label, input) {
    const clean = textValue(input);
    if (!clean) return;
    if (isPlaceholder(label, clean)) return;

    list.push({ label, value: clean });
}

function addPriceDetail(list, label, input) {
    const clean = formatPrice(input);
    if (!clean) return;
    if (isPlaceholder(label, clean)) return;

    list.push({ label, value: clean });
}

function addAreaDetail(list, label, input) {
    const clean = formatNumber(input, " m²");
    if (!clean) return;
    if (isPlaceholder(label, clean)) return;

    list.push({ label, value: clean });
}

function addIntegerDetail(list, label, input, suffix = "") {
    const clean = formatInteger(input, suffix);
    if (!clean) return;
    if (isPlaceholder(label, clean)) return;

    list.push({ label, value: clean });
}

function addNumberDetail(list, label, input, suffix = "") {
    const clean = formatNumber(input, suffix);
    if (!clean) return;
    if (isPlaceholder(label, clean)) return;

    list.push({ label, value: clean });
}

function addDateDetail(list, label, input) {
    const clean = formatDate(input);
    if (!clean) return;
    if (isPlaceholder(label, clean)) return;

    list.push({ label, value: clean });
}

function addDescription(list, label, input) {
    const clean = htmlValue(input);
    if (!clean) return;
    if (isPlaceholder(label, clean)) return;

    const duplicate = list.some((item) => normalizeText(item.value) === normalizeText(clean));
    if (duplicate) return;

    list.push({ label, value: clean });
}

function addBooleanFeature(list, label, input) {
    if (!booleanValue(input)) return;

    list.push({
        label,
        value: "Ja"
    });
}

function addFeature(list, label, input) {
    const clean = textValue(input);
    if (!clean) return;
    if (isPlaceholder(label, clean)) return;

    list.push({ label, value: clean });
}

function getImageUrl(image) {
    if (!image) return null;
    if (typeof image === "string") return image;

    return (
        image.big ||
        image.original ||
        image.large ||
        image.medium ||
        image.url ||
        image.file_url ||
        image.photo_url ||
        image.image_url ||
        image.download_url ||
        image.thumb ||
        null
    );
}

function getImages(unit) {
    const sources = [
        ...(Array.isArray(unit.images) ? unit.images : []),
        ...(Array.isArray(unit.photos) ? unit.photos : []),
        ...(Array.isArray(unit.pictures) ? unit.pictures : []),
        ...(Array.isArray(unit.media) ? unit.media : [])
    ];

    const seen = new Set();

    return sources
        .map((image) => {
            const url = getImageUrl(image);
            if (!url) return null;
            if (seen.has(url)) return null;

            seen.add(url);

            return {
                url,
                title:
                    textValue(image.title) ||
                    textValue(image.name) ||
                    "Immobilie",
                // Design-Pass 3 §3.8: Bild-ID für data/listing-covers.json, Dateiname für die Titelbild-Regel
                id: typeof image === "object" && image.id != null ? String(image.id) : null,
                // Update 32 §3.3: Grundrisse (in Propstack „is_floorplan“) kommen ans Ende der Galerie und heißen „Grundriss“
                grundriss: typeof image === "object" && image.is_floorplan === true,
                file: (() => { try { return decodeURIComponent(url.split("?")[0].split("/").pop() || ""); } catch (e) { return url.split("/").pop() || ""; } })()
            };
        })
        .filter(Boolean);
}

// Update 32 §3.3: erst die Fotos, dann die Grundrisse, sonst in Propstacks Reihenfolge
function grundrisseZuletzt(images) {
    return [...images.filter((image) => !image.grundriss), ...images.filter((image) => image.grundriss)];
}

/*
 * Design-Pass 3 §3.8: Titelbild je Angebot (für jede Angebotskarte der Website)
 *   1. data/listing-covers.json (Angebots-ID → Bild-ID) geht vor. "gestaltet" = gestalteter Titel (Navy, F&G-Zeichen, Ort).
 *   2. Sonst das erste Bild, das mindestens 1600 px breit und quer ist und dessen Titel und Dateiname nicht auf
 *      TITELBILD_NICHT passen.
 *   3. Sonst das erste Bild. Ohne Bilder: gestalteter Titel.
 * Für Schritt 2 liest bildMasse() nur den Anfang der Datei (bis 256 KB) und daraus Breite und Höhe; ohne Netz oder bei
 * unbekanntem Format zählt das Bild als nicht passend.
 */
const TITELBILD_NICHT = /flur|grundriss|keller|bad|wc|treppenhaus|bild\d|whatsapp|screenshot/i;
const COVER_DATEI = path.join(__dirname, "..", "data", "listing-covers.json");
let coverWahl = null;
function coverOverrides() {
    if (coverWahl) return coverWahl;
    try { coverWahl = JSON.parse(fs.readFileSync(COVER_DATEI, "utf8")); } catch (error) { coverWahl = {}; }
    return coverWahl;
}

function jpegMasse(buf) {
    let drehen = false;
    let i = 2;
    while (i + 9 < buf.length) {
        if (buf[i] !== 0xff) { i += 1; continue; }
        const marker = buf[i + 1];
        if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue; }
        const len = buf.readUInt16BE(i + 2);
        // EXIF-Ausrichtung 5 bis 8: Bild steht hochkant gedreht, Breite und Höhe tauschen
        if (marker === 0xe1 && buf.toString("latin1", i + 4, i + 10) === "Exif\0\0") {
            const t = i + 10;
            const le = buf.toString("latin1", t, t + 2) === "II";
            const u16 = (o) => (le ? buf.readUInt16LE(o) : buf.readUInt16BE(o));
            const u32 = (o) => (le ? buf.readUInt32LE(o) : buf.readUInt32BE(o));
            try {
                const ifd = t + u32(t + 4);
                const n = u16(ifd);
                for (let k = 0; k < n; k += 1) {
                    const e = ifd + 2 + k * 12;
                    if (u16(e) === 0x0112) { drehen = u16(e + 8) >= 5 && u16(e + 8) <= 8; break; }
                }
            } catch (error) { /* EXIF unlesbar: Ausrichtung wie gespeichert */ }
        }
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
            const h = buf.readUInt16BE(i + 5);
            const w = buf.readUInt16BE(i + 7);
            return drehen ? { w: h, h: w } : { w, h };
        }
        i += 2 + len;
    }
    return null;
}

function leseMasse(buf) {
    if (buf.length < 30) return null;
    if (buf[0] === 0xff && buf[1] === 0xd8) return jpegMasse(buf);
    if (buf.toString("latin1", 1, 4) === "PNG") return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
    if (buf.toString("latin1", 0, 4) === "RIFF" && buf.toString("latin1", 8, 12) === "WEBP") {
        const art = buf.toString("latin1", 12, 16);
        if (art === "VP8X") return { w: 1 + buf.readUIntLE(24, 3), h: 1 + buf.readUIntLE(27, 3) };
        if (art === "VP8 ") return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
        if (art === "VP8L") { const b = buf.readUInt32LE(21); return { w: (b & 0x3fff) + 1, h: ((b >> 14) & 0x3fff) + 1 }; }
    }
    return null;
}

const masseCache = new Map();
function bildMasse(url) {
    if (!masseCache.has(url)) {
        masseCache.set(url, (async () => {
            try {
                const res = await fetch(url, { headers: { Range: "bytes=0-262143" }, signal: AbortSignal.timeout(10000) });
                if (!res.ok || !res.body) return null;
                const reader = res.body.getReader();
                const teile = [];
                let n = 0;
                while (n < 262144) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    teile.push(Buffer.from(value));
                    n += value.length;
                }
                reader.cancel().catch(() => {});
                return leseMasse(Buffer.concat(teile));
            } catch (error) {
                return null;
            }
        })());
    }
    return masseCache.get(url);
}

async function waehleTitelbild(id, images) {
    const wahl = coverOverrides()[String(id)];
    if (wahl && wahl.bild === "gestaltet") return { design: true, quelle: "Datei" };
    if (wahl) {
        const bild = images.find((image) => (image.id && String(image.id) === String(wahl.bild)) || (wahl.url && image.url === wahl.url));
        if (bild) return { url: bild.url, fokus: wahl.fokus || null, zoom: Number(wahl.zoom) > 1 ? Number(wahl.zoom) : null, quelle: "Datei" };
    }
    if (!images.length) return { design: true, quelle: "ohne Bilder" };
    for (const image of images) {
        if (image.grundriss || TITELBILD_NICHT.test(image.title || "") || TITELBILD_NICHT.test(image.file || "")) continue;
        const m = await bildMasse(image.url);
        if (m && m.w >= 1600 && m.w > m.h) return { url: image.url, quelle: "Regel" };
    }
    return { url: images[0].url, quelle: "erstes Bild" };
}

// Setzt cover, cover_design und main_image (= Titelbild) an Angeboten, Projekten und Projekteinheiten und stellt es in der Galerie nach vorn.
async function titelbilder(objekte) {
    const cache = new Map();
    await Promise.all(objekte.map(async (objekt) => {
        const schluessel = `${objekt.units ? "p" : "u"}:${objekt.id}`;
        if (!cache.has(schluessel)) cache.set(schluessel, waehleTitelbild(objekt.id, objekt.images || []));
        const cover = await cache.get(schluessel);
        objekt.cover = cover.url ? { url: cover.url, fokus: cover.fokus || null, zoom: cover.zoom || null } : null;
        objekt.cover_design = Boolean(cover.design);
        objekt.cover_source = cover.quelle;
        if (cover.url) objekt.main_image = cover.url;
        // Update 27 A3 (01.11.2026): Die Galerie beginnt mit dem Titelbild der Karte, die übrigen Bilder in Propstacks Reihenfolge.
        if (cover.url && Array.isArray(objekt.gallery) && objekt.gallery.includes(cover.url)) {
            objekt.gallery = [cover.url, ...objekt.gallery.filter((url) => url !== cover.url)];
        }
    }));
}

function getPublicLocation(unit) {
    return (
        textValue(unit.city) ||
        textValue(unit.region) ||
        textValue(unit.location_name) ||
        null
    );
}

// Ortsteil aus dem Propstack-Feld „district“ (API-Doku, Beispiel „Objekt lesen“: "district", "region", "zip_code", "city").
// Nur für die Zuordnung zur Gebietsseite und für Referenzen; Straße und Hausnummer bleiben weiter unveröffentlicht.
// Update 27 A1 (01.11.2026): Propstack liefert das Feld als { label: "Gemarkung", value: null }. textValue nimmt bei leerem
// Wert die Beschriftung, deshalb stand auf allen Karten „Berlin-Gemarkung“. Jetzt zählt nur der Wert.
function feldWert(input) {
    return isPlainObject(input) ? textValue(input.pretty_value) || textValue(input.value) : textValue(input);
}

function getDistrictName(unit) {
    return feldWert(unit.district) || feldWert(unit.sublocality) || feldWert(unit.sublocality_level_1) || null;
}

/* Update 27 A1: Ortsteil für Karte und Angebotsseite. 1. das Propstack-Feld (oben), 2. der Ortsteil, den Timon im Feld „Lage“
   (location_note) selbst nennt: „im Berliner Ortsteil Westend“, „im Dresdner Stadtteil Reick“, „Friedenau, ein … Ortsteil von
   Schöneberg“. Stand 01.11.2026 ist das Propstack-Feld bei allen 12 Angeboten leer, der Lage-Text nennt den Ortsteil bei 11.
   Ohne beides bleibt es bei der Stadt (Vorlage). Der Ansprechpartner richtet sich weiter nach der Gebietsseite, getDistrictName
   und der PLZ; für den Gebietslink zählt der Ortsteil in Berlin seit Update 48 §10.3 mit (getGebietsteil). */
function getOrtsteil(unit) {
    const feld = getDistrictName(unit);
    if (feld) return feld;
    const text = String(feldWert(unit.location_note) || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
    // ein Wort, mit Bindestrich verbunden („Alt-Treptow“) oder zwei Wörter mit „-er“ vorne („Prenzlauer Berg“, „Falkenhagener Feld“)
    const name = "([A-ZÄÖÜ][a-zäöüß]+er [A-ZÄÖÜ][a-zäöüß]+|[A-ZÄÖÜ][a-zäöüß]+(?:-[A-ZÄÖÜ][a-zäöüß]+)*)";
    const treffer = text.match(new RegExp(`\\b(?:Ortsteil|Stadtteil)\\s+${name}(?=[\\s,.;:()]|$)`))
        || text.match(new RegExp(`^${name}, (?:ein|eine|einer)\\b[^.]{0,120}?\\b(?:Ortsteil|Stadtteil)\\b`));
    return treffer && !["Von", "Der", "Die", "Des"].includes(treffer[1]) ? treffer[1] : null;
}

/* Update 48 §10.3 (08.11.2026): Gebietslink der Berliner Angebote über den Ortsteil zum Bezirk, z. B. Westend → Charlottenburg-
   Wilmersdorf, Friedenau → Tempelhof-Schöneberg (Tabelle BERLIN_ORTSTEILE). Ortsteile ohne Bezirksseite, z. B. Moabit (Mitte),
   bleiben bei der Berlin-Seite. Außerhalb Berlins bleibt es beim Propstack-Feld. */
function getGebietsteil(unit) {
    return getDistrictName(unit) || (placeKey(getPublicLocation(unit)) === "berlin" ? getOrtsteil(unit) : null);
}

// PLZ nur für die Zuordnung des Ansprechpartners (Teil B 4); sie wird nicht veröffentlicht, wie Straße und Hausnummer.
function getZip(unit) {
    return String(textValue(unit.zip_code) || "").replace(/\D/g, "") || null;
}

function grossAnfang(text) {
    const s = String(text || "");
    return s.replace(/^(\s*)(\p{Ll})/u, (_, leer, b) => leer + b.toLocaleUpperCase("de-DE"));
}

function getPublicTitle(unit, marketingType, propertyType) {
    /*
     * Wichtig:
     * Der öffentliche Website-Titel soll NICHT aus internen Notizen kommen.
     * Propstack-Feldlogik:
     * 1. Überschrift / Headline / Titel
     * 2. Website-spezifische Titelfelder
     * 3. technische Fallbacks
     * Interne Notizen werden bewusst NICHT als Titel verwendet.
     */
    const candidates = [
        unit.headline,
        unit.title,
        unit.name,
        unit.label,

        customField(unit, "ueberschrift"),
        customField(unit, "überschrift"),
        customField(unit, "headline"),
        customField(unit, "titel"),
        customField(unit, "title"),
        customField(unit, "website_titel"),
        customField(unit, "objekt_titel_website"),
        customField(unit, "objekt_ueberschrift"),
        customField(unit, "objekt überschrift"),
        customField(unit, "objektüberschrift")
    ];

    for (const candidate of candidates) {
        const clean = textValue(candidate);
        if (!clean) continue;
        if (isStreetLike(clean, unit)) continue;
        if (isPlaceholder("Titel", clean)) continue;

        return clean;
    }

    const location = getPublicLocation(unit);

    let base = "Immobilie";

    if (propertyType) {
        const normalized = normalizeText(propertyType);

        if (normalized.includes("wohnung") || normalized.includes("wohnen")) {
            base = marketingType === "Miete" ? "Mietwohnung" : "Eigentumswohnung";
        } else if (normalized.includes("haus")) {
            base = "Haus";
        } else if (normalized.includes("grundstuck")) {
            base = "Grundstück";
        } else if (normalized.includes("gewerbe")) {
            base = "Gewerbeimmobilie";
        } else if (normalized.includes("buro")) {
            base = "Bürofläche";
        } else {
            base = propertyType;
        }
    }

    return location ? `${base} in ${location}` : base;
}

/* Update 68 (18.11.2026): Angaben für Karte und Angebotsseite.
   karte_fotos: Titelbild (mit Ausschnitt) und die nächsten Fotos der Galerie ohne Grundrisse, höchstens fünf (§2.1).
   veroeffentlicht: Datum, seit dem das Angebot in der Vermarktung steht. Propstack liefert kein eigenes Veröffentlichungsdatum;
   am nächsten kommt status_updated_at, solange der Status „Vermarktung“ ist, sonst das Anlagedatum. Das Skript der Karte zeigt
   damit „Neu“ bis 14 Tage danach (§2.2). reserviert: Status enthält „reserv“. Öffentlich sind bisher nur Angebote im Status
   „Vermarktung“ (isPublicMarketingObject), „Reserviert“ greift also erst, wenn reservierte Angebote gezeigt werden.
   baujahr: „Baujahr ca.“ aus Propstack, ohne Tausenderpunkt. energie (§3.4): die fünf Angaben nach § 87 GEG, nur gefüllte;
   energie_fehlt nennt die leeren (für den Bericht an Timon). kosten: Hausgeld und Käuferprovision (Propstack-Text,
   „provisionsfrei“ bei provisionsfreien Angeboten). provision_prozent: Käuferprovision in Prozent für den Finanzierungsrechner.
   bundesland: Berlin, Brandenburg oder Sachsen (für die Grunderwerbsteuer), aus der Postleitzahl. tour: Link auf einen
   3D-Rundgang aus den Propstack-Links (Matterport, Ogulo, „Rundgang“, „3D“), sonst null. */
function bundeslandAusPlz(zip, ort) {
    const plz = String(zip || "").trim();
    const n = Number(plz.slice(0, 5));
    if (/berlin/i.test(String(ort || "")) || (n >= 10115 && n <= 14199)) return "berlin";
    if (/^(01|02|04|08|09)/.test(plz)) return "sachsen";
    if (/^(03|14|15|16|17|19)/.test(plz)) return "brandenburg";
    return null;
}
function prozentText(text) {
    // Propstack-Text wie eingetragen, nur ohne vorangestelltes „Käuferprovision:“, mit geschütztem Leerzeichen vor % und mit %
    // nach der ersten Zahl, wo es fehlt („3,57 inkl. gesetzliche MwSt.“)
    let t = String(text || "").replace(/^\s*K(ä|ae)uferprovision\s*:\s*/i, "").trim();
    if (!/%/.test(t)) t = t.replace(/^(\d+(?:,\d+)?)(?!\s*€)/, "$1 %");
    return t.replace(/(\d)\s*%/g, "$1\u00a0%");
}
function angebotsAngaben(items) {
    const zahl = (x) => new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 }).format(x);
    items.forEach((item) => {
        const raw = item.raw || {};
        const courtage = feldWert(raw.courtage) || feldWert(raw.courtage_note) || "";
        if (item.provisionsfrei === undefined) item.provisionsfrei = /provisionsfrei/i.test(String(courtage)); // Projekte
        const plaene = new Set(item.grundrisse || []);
        const cover = item.cover && item.cover.url ? item.cover : null;
        const rest = (item.gallery || []).filter((url) => url && (!cover || url !== cover.url) && !plaene.has(url));
        item.karte_fotos = cover ? [{ url: cover.url, fokus: cover.fokus || null, zoom: cover.zoom || null }, ...rest.slice(0, 4).map((url) => ({ url }))] : [];
        const status = String(item.status || "");
        const seit = /vermarkt/i.test(status) ? feldWert(raw.status_updated_at) : null;
        item.veroeffentlicht = String(seit || feldWert(raw.created_at) || "").slice(0, 10) || null;
        item.reserviert = /reserv/i.test(status);
        const bj = Number(feldWert(raw.construction_year));
        item.baujahr = bj > 1000 && raw.construction_year_unknown?.value !== true ? String(bj) : null;
        const ewert = raw.energy_efficiency_value || raw.thermal_characteristic;
        const ewertZahl = Number(feldWert(ewert));
        const ausweisBj = Number(feldWert(raw.energy_certificate_construction_year)) || bj || null;
        const felder = [
            ["Energieausweis", feldWert(raw.building_energy_rating_type)],
            [(isPlainObject(ewert) && textValue(ewert.label)) || "Energiekennwert", ewertZahl > 0 ? `${zahl(ewertZahl)} kWh/(m²·a)` : null],
            ["Wesentlicher Energieträger", feldWert(raw.firing_types)],
            ["Baujahr", ausweisBj > 1000 ? String(ausweisBj) : null],
            ["Energieeffizienzklasse", feldWert(raw.energy_efficiency_class)]
        ];
        // Ohne Ausweistyp, Kennwert und Klasse kein Abschnitt: Energieträger und Baujahr allein sind keine Ausweisdaten
        const ausweis = felder[0][1] || felder[1][1] || felder[4][1];
        item.energie = ausweis ? felder.filter(([, wert]) => wert).map(([label, wert]) => ({ label, wert })) : [];
        item.energie_fehlt = felder.filter(([, wert]) => !wert).map(([label]) => label);
        const kosten = [];
        if (item.house_money) kosten.push({ label: "Hausgeld", wert: `${item.house_money} / Monat` });
        if (item.marketing_type !== "Miete") {
            if (item.provisionsfrei) kosten.push({ label: "Käuferprovision", wert: "provisionsfrei" });
            else if (courtage) kosten.push({ label: "Käuferprovision", wert: prozentText(courtage) });
        }
        item.kosten = kosten;
        const pz = String(courtage).match(/(\d+(?:[.,]\d+)?)\s*%/);
        item.provision_prozent = item.provisionsfrei ? 0 : pz ? Number(pz[1].replace(",", ".")) : (Number(raw.external_commission_percentage) || null);
        item.bundesland = bundeslandAusPlz(feldWert(raw.zip_code), item.location);
        const links = Array.isArray(raw.links) ? raw.links : [];
        const tour = links.find((l) => /matterport|ogulo|rundgang|360|3d|tour/i.test(`${l && (l.url || "")} ${l && (l.title || l.name || "")}`));
        item.tour = tour && /^https:\/\//.test(String(tour.url || "")) ? String(tour.url) : null;
    });
}

function getStatusName(unit) {
    return (
        textValue(unit.status) ||
        textValue(unit.property_status) ||
        textValue(unit.property_status_name) ||
        textValue(unit.status_name) ||
        textValue(unit.marketing_status) ||
        textValue(unit.custom_fields?.status) ||
        textValue(unit.custom_fields?.objekt_status) ||
        textValue(customField(unit, "objekt_status")) ||
        textValue(customField(unit, "objekt status")) ||
        null
    );
}

function isPublicMarketingObject(unit) {
    const statusName = getStatusName(unit);

    if (!statusName) {
        return false;
    }

    const status = normalizeText(statusName);
    return status.includes("vermarktung") || status.includes("vermarkten");
}


/* Gebietsblock (Update 4, 3.2): Objekt-, Projekt- und Referenzseiten verlinken die passende Gebietsseite.
   Reihenfolge: Ortsteil (Berliner Bezirk oder Leipziger/Dresdner Marktgebiet), dann Ort (Ortsseite,
   Landkreis über seine Orte, zuletzt die Stadtseite). Ohne Treffer area = null; die Vorlage verlinkt dann /standorte/.
   Die Bezirksseiten nennen in „orte“ nur ausgewählte Kieze. Alle Ortsteile der vier Bezirke mit eigener Seite nach
   „Liste der Bezirke und Ortsteile Berlins“ (de.wikipedia.org, abgerufen 27.10.2026). */
const { BERLIN_ORTSTEILE } = require("../netlify/functions/_shared/berlin-bezirke.js");  // Update 48 §3: Tabelle dort

/* Teil B (31.10.2026, PLAN.md „Alles Offene in einem Brief“, Teil B 4; Update 15 Punkt 3): Berliner Bezirke ohne eigene Seite
   mit ihrem Ansprechpartner. Mitte und Friedrichshain-Kreuzberg bleiben bei Lennart, bis Timon jemanden nennt (Peer, 31.10.2026).
   Ortsteile nach „Liste der Bezirke und Ortsteile Berlins“ (de.wikipedia.org, Ortsteilnummern 0101–1211, abgerufen 31.10.2026). */
const { BERLIN_BEZIRKE_OHNE_SEITE } = require("../netlify/functions/_shared/berlin-bezirke.js");  // Update 48 §3: Tabelle dort
const berlinBezirkKontakt = new Map(Object.entries(BERLIN_BEZIRKE_OHNE_SEITE).flatMap(([bezirk, b]) =>
    [bezirk, ...b.ortsteile].map((name) => [placeKey(name), b.kontakt])));

/* PLZ → Bezirke mit Zahl der Adressen, aus der amtlichen Adressliste „Adressen Regionales Bezugssystem (RBS)“
   (Geoportal Berlin, Datenlizenz Deutschland – Zero – Version 2.0, abgerufen 30.10.2026, 404.303 Adressen, 193 PLZ).
   Ihre 97 Ortsteile decken sich mit den Ortsteillisten oben (geprüft 31.10.2026). */
const BERLIN_PLZ = require("./berlin-plz-bezirk.json").plz;
// Update 36 §2.1: Test- und Fremdobjekte kommen nie auf die Seite (scripts/angebotsschutz.js).
const { ueberspringen: angebotsschutzGreift } = require("../scripts/angebotsschutz.js");

let areaIndex = null;

function placeKey(input) {
    return normalizeText(String(input || "").replace(/\s+bei\s+berlin/i, "").replace(/\(.*?\)/g, ""));
}

function buildAreaIndex() {
    let pages = [];
    try {
        pages = require("./gebiete.js")() || [];
    } catch (error) {
        console.warn("Gebietsblock: Gebietsseiten nicht geladen:", error.message);
    }
    // Teil B: kontakt der Gebietsseite; die Berlin-Übersicht nennt zwei Personen (kontakte) und gibt deshalb keinen mit
    // Update 35 A3: preise und stand für die Preiszeile im Gebietsblock der Objekt-, Projekt- und Referenzseiten (areaPreise)
    const link = (page) => ({ name: page.name, nameLang: page.nameLang || page.name, inOrt: page.inOrt || `in ${page.name}`, url: page.url, kontakt: page.kontakte ? null : (page.kontakt || null), preise: areaPreise(page), stand: page.stand || null });
    const index = { district: new Map(), town: new Map(), county: new Map(), city: new Map() };
    const setOnce = (map, key, page) => { if (key && !map.has(key)) map.set(key, link(page)); };
    const bySlug = new Map(pages.map((page) => [page.slug, page]));

    for (const [slug, names] of Object.entries(BERLIN_ORTSTEILE)) {
        const page = bySlug.get(slug);
        if (page) for (const name of names) setOnce(index.district, `berlin|${placeKey(name)}`, page);
    }
    for (const page of pages) {
        const typ = page.typ || "ort";
        const orte = (page.orte || []).flatMap((ort) => String(ort).split("/"));
        if (typ === "bezirk" || typ === "marktgebiet") {
            const cityKey = placeKey(page.kreis && page.kreis.name);
            for (const ort of [page.name, ...orte]) setOnce(index.district, `${cityKey}|${placeKey(ort)}`, page);
        } else if (typ === "landkreis") {
            for (const ort of orte) setOnce(index.county, placeKey(ort), page);
        } else if (typ === "stadt") {
            setOnce(index.city, placeKey(page.name), page);
        } else {
            for (const ort of [page.name, ...orte]) setOnce(index.town, placeKey(ort), page);
        }
    }
    return index;
}

/* Update 35 A3: Preiszeile für den Gebietsblock, nur aus den Zahlen der Gebietsseite (content/gebiete, unverändert gelesen).
   Je Art die erste Zahl der Seite mit „€/m²“: miete (Label mit „miet“), boden (Bodenrichtwert, Bauland; wird nicht gezeigt),
   wohnung (Label mit „wohnung“), haus (Label mit „haus“ oder „häuser“). Eine Vermarktungsdauer führen die Gebietsseiten nicht. */
const PREIS_ART = (label) => /miet/i.test(label) ? "miete" : /Bodenrichtwert|Bauland/i.test(label) ? "boden"
    : /wohnung/i.test(label) ? "wohnung" : /h(a|ä)us/i.test(label) ? "haus" : null;
const ohneFussnoten = (text) => String(text || "").replace(/\s*\[\[[\d,\s]+\]\]/g, "").trim();
function areaPreise(page) {
    const preise = {};
    for (const z of page.zahlen || []) {
        if (!/€\/m²/.test(z.wert || "")) continue;
        const art = PREIS_ART(z.label || "");
        if (!art || art === "boden" || preise[art]) continue;
        const quelle = z.quelleNr && page.quellen ? page.quellen[z.quelleNr - 1] : null;
        preise[art] = {
            wert: ohneFussnoten(z.wert),
            label: ohneFussnoten(z.label),
            stichtag: ohneFussnoten(z.stichtag) || null,
            quelle: ohneFussnoten(z.quelle || (quelle && quelle.name)) || null,
            quelleUrl: z.url || (quelle && quelle.url) || null
        };
    }
    return preise;
}

// Update 35 A3: welche Preiszeile zum Angebot passt. Miete → Mietzahl; Wohnung → Wohnungspreis; Haus → Hauspreis; sonst keine
const HAUS_TYPEN = /HOUSE|VILLA|BUNGALOW|FARMHOUSE|CASTLE_MANOR/;
function preisArt(unit, marketingType) {
    if (marketingType === "Miete") return "miete";
    const typ = String(unit.rs_type || unit.object_type || "").toUpperCase();
    if (typ === "APARTMENT" || typ === "FLAT") return "wohnung";
    if (HAUS_TYPEN.test(typ) && !/MULTI_FAMILY/.test(typ)) return "haus";
    return null;
}

function findArea(cityName, districtName) {
    if (!areaIndex) areaIndex = buildAreaIndex();
    const cityKey = placeKey(cityName);
    const districtKey = placeKey(districtName);
    if (cityKey && districtKey) {
        const hit = areaIndex.district.get(`${cityKey}|${districtKey}`);
        if (hit) return hit;
    }
    if (!cityKey) return null;
    return areaIndex.town.get(cityKey) || areaIndex.county.get(cityKey) || areaIndex.city.get(cityKey) || null;
}

/* Teil B 4 (31.10.2026): Ansprechpartner für Objekt-, Projekt- und Referenzseiten. Zuerst kontakt der Gebietsseite. In Berlin
   sonst 1. der Bezirk aus district (Bezirk oder Ortsteil) über BERLIN_BEZIRKE_OHNE_SEITE, 2. die PLZ über BERLIN_PLZ, 3. Lennart.
   Liegt die PLZ in Bezirken beider Personen, bleibt Lennart (Update 18 Punkt 5); in Bezirken derselben Person bekommt sie diese.
   Außerhalb Berlins ohne Gebietsseite die bisherige Regel: Leipzig oder Dresden → Timon, sonst Lennart. Der Titel wird nicht gelesen. */
function findKontakt(cityName, districtName, area, zip) {
    if (area && area.kontakt) return area.kontakt;
    const cityKey = placeKey(cityName);
    if (cityKey === "berlin") return berlinBezirkKontakt.get(placeKey(districtName)) || plzKontakt(zip) || "lennart";
    return cityKey.includes("leipzig") || cityKey.includes("dresden") ? "timon" : "lennart";
}

// Bezirke mit eigener Seite: deren kontakt; die übrigen aus BERLIN_BEZIRKE_OHNE_SEITE
function bezirkKontakt(bezirk) {
    if (BERLIN_BEZIRKE_OHNE_SEITE[bezirk]) return BERLIN_BEZIRKE_OHNE_SEITE[bezirk].kontakt;
    if (!areaIndex) areaIndex = buildAreaIndex();
    const page = areaIndex.district.get(`berlin|${placeKey(bezirk)}`);
    return page ? page.kontakt : null;
}

function plzKontakt(zip) {
    const kontakte = [...new Set(Object.keys(BERLIN_PLZ[zip] || {}).map(bezirkKontakt))];
    return kontakte.length === 1 ? kontakte[0] : null;
}

// Update 48 §10.3: Gebietsteil einer schon gebauten Einheit (district, sonst in Berlin ortsteil), wie getGebietsteil
const projektGebietsteil = (unit) => unit.district || (placeKey(unit.location) === "berlin" ? unit.ortsteil : null);

// Projekt ohne eigene PLZ und ohne bekannten Bezirk: Die Einheiten haben ihre PLZ schon ausgewertet; sind sie sich einig, gilt das.
function findProjectKontakt(project, units, cityName, districtName, area) {
    const zip = getZip(project || {});
    if (placeKey(cityName) !== "berlin" || (area && area.kontakt) || zip || berlinBezirkKontakt.has(placeKey(districtName)) || !units.length) {
        return findKontakt(cityName, districtName, area, zip);
    }
    const kontakte = [...new Set(units.map((unit) => unit.kontakt))];
    return kontakte.length === 1 ? kontakte[0] : "lennart";
}

/* Referenzen (Update 4, 3.2; Update 50 §1, Vertrag Anlage A 1.4): Ein Objekt mit dem Status „Verkauft“ oder „Vermietet“ wird
   beim täglichen Build zur Referenz. Es behält seine Adresse /angebote/<slug>/ (referenz-detail.njk) und steht auf /referenzen/.
   Der Name kommt wie bei „Vermarktung“ aus getStatusName(). F&Gs Propstack hat am 09.11.2026 keinen dieser Stati (gelesen:
   Akquise, Vorbereitung, Vermarktung, Reserviert, Abgeschlossen, Offmarket). Heißt der Status anders, PROPSTACK_REFERENZ_STATUS
   setzen (Namen kommagetrennt, z. B. „Abgeschlossen“). Das Etikett ergibt sich aus dem Namen, sonst aus der Vermarktungsart.
   Archivierte Objekte liefert der Abruf nicht (API-Standard ohne archived=-1). Bewusst ohne Preis, Miete, Rendite,
   Beschreibung, Straße und Werbetitel: Der Titel wird aus Objektart und Ort gebildet. */
function referenceStatusNames() {
    return String(process.env.PROPSTACK_REFERENZ_STATUS || "Verkauft,Vermietet").split(",").map(normalizeText).filter(Boolean);
}

function referenceLabel(rawUnit, marketingType) {
    const status = normalizeText(getStatusName(rawUnit));
    if (status.includes("vermietet")) return "Vermietet";
    if (status.includes("verkauft")) return "Verkauft";
    return marketingType === "Miete" ? "Vermietet" : "Verkauft";
}

/* Update 50 §1.4: Testdaten nur für die Testumgebung. FG_TESTDATEN_REFERENZ zeigt auf eine JSON-Datei
   [{ "kopie_von": <Einheit-ID>, "status": "Verkauft" }]. Der Build nimmt eine Kopie dieser live vermarkteten Einheit und
   setzt in der Kopie den Status; in Propstack ändert sich nichts. Auf Netlify (NETLIFY gesetzt) wird die Variable nie gelesen. */
function testdatenReferenz(rawUnits) {
    const datei = process.env.FG_TESTDATEN_REFERENZ;
    if (!datei || process.env.NETLIFY) return rawUnits;
    let eintraege = [];
    try { eintraege = JSON.parse(require("fs").readFileSync(datei, "utf8")); } catch (error) { console.log("TESTDATEN REFERENZ: Datei nicht lesbar:", error.message); return rawUnits; }
    let n = 0;
    const neu = rawUnits.map((unit) => {
        const e = (eintraege || []).find((x) => unit && String(x.kopie_von) === String(unit.id));
        if (!e) return unit;
        n++;
        return { ...unit, status: e.status, property_status: { name: e.status }, property_status_id: null };
    });
    console.log("TESTDATEN REFERENZ: Kopien mit geändertem Status:", n);
    return neu;
}

function isSoldObject(unit) {
    const status = normalizeText(getStatusName(unit));
    return Boolean(status) && referenceStatusNames().some((name) => status.includes(name));
}

function buildReference(rawUnit) {
    const unit = buildUnit(rawUnit);
    const place = unit.district && unit.location && placeKey(unit.district) !== placeKey(unit.location)
        ? `${unit.district}, ${unit.location}`
        : (unit.district || unit.location);
    const title = `${unit.property_type || "Immobilie"}${place ? ` in ${place}` : ""}`;
    const soldDate = textValue(rawUnit.sold_date);
    // Update 50 §1: Adresse und Slug bleiben die der Angebotsseite (buildUnit), damit Links und Suchtreffer weiter funktionieren.
    return {
        id: unit.id,
        slug: unit.slug,
        url: unit.url,
        label: referenceLabel(rawUnit, unit.marketing_type),
        title,
        place,
        location: unit.location,
        district: unit.district,
        property_type: unit.property_type,
        marketing_type: unit.marketing_type,
        living_space: unit.living_space,
        rooms: unit.rooms,
        plot_area: formatNumber(firstNumber(rawUnit, ["plot_area"]), " m²"),
        construction_year: textValue(rawUnit.construction_year) || textValue(rawUnit.year_built),
        sold_date: soldDate,
        sold_year: soldDate && /^\d{4}/.test(soldDate) ? soldDate.slice(0, 4) : null,
        main_image: unit.main_image,
        gallery: unit.gallery,
        grundrisse: unit.grundrisse,
        images: unit.images,
        ortsteil: unit.ortsteil,
        area: unit.area,
        preisart: unit.preisart,
        kontakt: unit.kontakt
    };
}

function emptyPropstackData() {
    return {
        properties: [],
        units: [],
        projects: [],
        standaloneProperties: [],
        projectProperties: [],
        references: [],
        filters: {
            marketingTypes: [],
            propertyTypes: [],
            locations: [],
            projects: []
        },
        summary: {
            propertyCount: 0,
            projectCount: 0,
            projectUnitCount: 0,
            standaloneCount: 0,
            referenceCount: 0
        }
    };
}

function arrayFromApiPayload(payload, preferredKeys = []) {
    if (Array.isArray(payload)) return payload;
    if (!payload || typeof payload !== "object") return [];

    for (const key of preferredKeys) {
        if (Array.isArray(payload[key])) return payload[key];
    }

    if (Array.isArray(payload.data)) return payload.data;
    if (Array.isArray(payload.items)) return payload.items;
    if (Array.isArray(payload.results)) return payload.results;

    return [];
}

async function fetchJson(url, apiKey, label) {
    try {
        const response = await fetch(url, {
            headers: {
                "X-API-KEY": apiKey,
                "Accept": "application/json"
            }
        });

        if (!response.ok) {
            const body = await response.text();
            console.warn(`${label} API Fehler:`, response.status, body.slice(0, 500));
            return null;
        }

        return await response.json();
    } catch (error) {
        console.warn(`${label} konnte nicht geladen werden:`, error.message);
        return null;
    }
}

function withQueryParam(url, key, value) {
    try {
        const parsed = new URL(url);
        if (!parsed.searchParams.has(key)) parsed.searchParams.set(key, String(value));
        return parsed.toString();
    } catch {
        const separator = String(url).includes("?") ? "&" : "?";
        return `${url}${separator}${encodeURIComponent(key)}=${encodeURIComponent(value)}`;
    }
}

function uniqueById(items = []) {
    const seen = new Set();
    const result = [];
    for (const item of items) {
        if (!item || typeof item !== "object") continue;
        const key = textValue(item.id) || textValue(item.uuid) || JSON.stringify(item);
        if (seen.has(key)) continue;
        seen.add(key);
        result.push(item);
    }
    return result;
}

// Update 32 §7.4 (04.11.2026): alle Seiten lesen, nicht nur Seite 1 (vorher fehlten ab der 501. Einheit die übrigen ohne
// Warnung, Lücke 16). Propstack liefert je Seite ein Array ohne Gesamtzahl; die letzte Seite ist kürzer als `per`, danach
// kommt eine leere (lesend geprüft am 04.11.: per=10 → 10, 10, 4, 0 Einträge).
const PRO_SEITE = 500;
const MAX_SEITEN = 40; // 20.000 Einheiten; Schutz, falls die API `page` je ignoriert

function mitSeite(url, seite) {
    try {
        const parsed = new URL(url);
        parsed.searchParams.set("per", String(PRO_SEITE));
        parsed.searchParams.set("page", String(seite));
        return parsed.toString();
    } catch {
        return withQueryParam(withQueryParam(url, "per", PRO_SEITE), "page", seite);
    }
}

async function fetchAllPages(url, apiKey, label) {
    const alle = [];
    const ids = new Set();
    for (let seite = 1; seite <= MAX_SEITEN; seite++) {
        const payload = await fetchJson(mitSeite(url, seite), apiKey, `${label} (Seite ${seite})`);
        if (payload === null) {
            // Seite 1 wie bisher (keine Einheiten); eine spätere Seite: die gelesenen behalten, laut warnen
            if (seite > 1) console.warn(`${label}: Seite ${seite} nicht lesbar. Es fehlen alle Einheiten nach Nr. ${alle.length}.`);
            break;
        }
        const liste = arrayFromApiPayload(payload, ["units", "properties"]);
        let neu = 0;
        for (const item of liste) {
            const key = textValue(item?.id);
            if (key && ids.has(key)) continue;
            if (key) ids.add(key);
            alle.push(item);
            neu += 1;
        }
        if (liste.length < PRO_SEITE || !neu) break; // letzte Seite, oder dieselben Einträge noch einmal (page wirkt nicht)
        if (seite === MAX_SEITEN) console.warn(`${label}: nach ${MAX_SEITEN} Seiten abgebrochen; es kann mehr geben.`);
    }
    return alle;
}

async function fetchAllUnits(unitUrl, apiKey) {
    return fetchAllPages(unitUrl, apiKey, "Propstack Einheiten");
}

async function fetchUnitsForProject(apiBase, project, apiKey) {
    const projectId = textValue(project?.id) || textValue(project?.uuid);
    if (!projectId) return [];

    const base = `${apiBase.replace(/\/$/, "")}/units?expand=1`;
    const candidates = [
        withQueryParam(base, "project_id", projectId),
        withQueryParam(base, "project", projectId)
    ];

    for (const url of candidates) {
        // Update 32 §7.4: auch hier alle Seiten
        const units = await fetchAllPages(url, apiKey, `Propstack Projekteinheiten ${projectId}`);
        if (!units.length) continue;

        // Falls ein unbekannter Filter von der API ignoriert wird, filtern wir sicherheitshalber
        // selbst auf die tatsächliche Projektverknüpfung.
        const matching = units.filter((unit) => {
            const ref = getProjectReference(unit);
            return ref?.id && String(ref.id) === String(projectId);
        });
        if (matching.length) return matching;
    }

    return [];
}

function getProjectStatusName(project) {
    if (!project) return null;

    return (
        textValue(project.status) ||
        textValue(project.project_status) ||
        textValue(project.project_status_name) ||
        textValue(project.status_name) ||
        textValue(project.marketing_status) ||
        textValue(project.marketing_state) ||
        textValue(project.custom_fields?.status) ||
        textValue(project.custom_fields?.projekt_status) ||
        textValue(customField(project, "projekt_status")) ||
        textValue(customField(project, "projekt status")) ||
        null
    );
}

/* Update 76 (Timon, 11.12.2026): Nur was in Propstack auf „Vermarktung“ steht, gehört auf die Website. „Im Angebot“ zählt nicht mehr. */
/* 24.12.2026 (Timon, 23.12.2026: „berlichingenstraße kannst du drauf lassen“): Das Projekt 563901 steht in Propstack auf „Im Angebot“,
   seine Wohnungen stehen auf „Vermarktung“. Es bleibt deshalb auf der Website, solange es „Im Angebot“ ist. Für alle anderen gilt Update 76. */
const PROJEKTE_AUCH_IM_ANGEBOT = new Set(["563901"]);

function isPublicMarketingProject(project) {
    const status = getProjectStatusName(project);
    if (status && PROJEKTE_AUCH_IM_ANGEBOT.has(String(project.id)) && normalizeText(status).includes("imangebot")) return true;
    if (!status) return false;

    const normalizedStatus = normalizeText(status);
    return normalizedStatus.includes("vermarktung") || normalizedStatus.includes("vermarkten");
}

function getProjectReference(unit) {
    const nestedCandidates = [
        unit.project,
        unit.property_project,
        unit.development,
        unit.complex,
        unit.building,
        unit.parent_project
    ].filter(Boolean);

    for (const project of nestedCandidates) {
        if (!isPlainObject(project)) continue;

        const id = textValue(project.id) || textValue(project.uuid) || textValue(project.project_id);
        const name = textValue(project.name) || textValue(project.title) || textValue(project.project_name);
        const status = getProjectStatusName(project);

        if (id || name) return { id, name, status, raw: project };
    }

    const id = firstText(unit, [
        "project_id",
        "property_project_id",
        "development_id",
        "complex_id",
        "building_id",
        "parent_project_id",
        "custom_fields.projekt_id",
        "custom_fields.projektid",
        "custom_fields.project_id"
    ]) || textValue(customField(unit, "projekt_id")) || textValue(customField(unit, "project_id"));

    const name = firstText(unit, [
        "project_name",
        "property_project_name",
        "development_name",
        "complex_name",
        "building_name",
        "custom_fields.projekt",
        "custom_fields.projektname",
        "custom_fields.project_name"
    ]) || textValue(customField(unit, "projekt")) || textValue(customField(unit, "projektname"));

    return id || name ? { id, name, status: null, raw: null } : null;
}

function projectKey(project) {
    if (!project) return null;
    return textValue(project.id) || textValue(project.uuid) || normalizeText(textValue(project.name) || textValue(project.title));
}

function getProjectLocation(project, units = []) {
    const direct = firstText(project || {}, [
        "city",
        "location",
        "place",
        "address.city",
        "address.location",
        "custom_fields.projektort",
        "custom_fields.standort"
    ]);
    if (direct) return direct;

    for (const unit of units) {
        if (unit.location) return unit.location;
    }
    return null;
}

function getProjectImages(project, units = []) {
    const list = [];
    const seen = new Set();

    for (const image of getImages(project || {})) {
        if (!image?.url || seen.has(image.url)) continue;
        seen.add(image.url);
        list.push(image);
    }

    for (const unit of units) {
        for (const image of unit.images || []) {
            if (!image?.url || seen.has(image.url)) continue;
            seen.add(image.url);
            list.push(image);
        }
    }

    return list;
}

function buildUnit(unit) {
    const marketingType = translateMarketingType(unit.marketing_type);
    const propertyType = translateObjectType(
        unit.object_type || unit.rs_type || unit.rs_category || unit.category
    );

    // Update 27 A2 (01.11.2026): erster Buchstabe groß („bezugsfreie Wohnung …“ → „Bezugsfreie Wohnung …“), überall, wo der Titel
    // erscheint (Karte, H1, Browser-Tab, Alt-Text, JSON-LD); der Rest bleibt, wie Timon ihn schreibt. Die Adresse ändert sich nicht
    // (slugify schreibt alles klein).
    let title = ohneStriche(grossAnfang(getPublicTitle(unit, marketingType, propertyType)), ": ");
    const gegend = getDistrictName(unit) || getOrtsteil(unit);
    if (gegend && /^(Mietwohnung|Wohnung|Haus|Immobilie) in Berlin$/.test(title)) title = title.replace("Berlin", gegend);
    const slug = slugify(`${title}-${unit.id}`);

    const priceRaw = firstNumber(unit, [
        "price", "purchase_price", "marketing_price", "sale_price", "custom_fields.kaufpreis"
    ]);
    const coldRentRaw = firstNumber(unit, [
        "cold_rent", "net_cold_rent", "rent_net", "base_rent", "custom_fields.kaltmiete"
    ]);
    const warmRentRaw = firstNumber(unit, [
        "warm_rent", "gross_rent", "rent_gross", "custom_fields.warmmiete"
    ]);
    const serviceChargesRaw = firstNumber(unit, [
        "service_charge", "service_charges", "additional_costs", "custom_fields.nebenkosten"
    ]);
    const heatingCostsRaw = firstNumber(unit, [
        "heating_costs", "custom_fields.heizkosten"
    ]);
    const depositRaw = firstNumber(unit, [
        "deposit", "rent_deposit", "custom_fields.kaution"
    ]);

    const livingSpaceRaw = firstNumber(unit, [
        "living_space", "property_space_value", "living_area", "custom_fields.wohnflaeche", "custom_fields.wohnfläche"
    ]);
    const usableAreaRaw = firstNumber(unit, ["usable_area", "usable_space", "custom_fields.nutzflaeche"]);
    const roomsRaw = firstNumber(unit, ["number_of_rooms", "rooms", "custom_fields.zimmer"]);
    const bedroomsRaw = firstNumber(unit, ["number_of_bed_rooms", "bedrooms"]);
    const bathroomsRaw = firstNumber(unit, ["number_of_bath_rooms", "bathrooms"]);
    const images = grundrisseZuletzt(getImages(unit));
    const strategy = getInvestmentStrategy(unit, marketingType, coldRentRaw);
    const annualRentRaw = firstNumber(unit, [
        "annual_net_cold_rent", "annual_cold_rent", "yearly_rent", "custom_fields.jahresnettokaltmiete",
        "custom_fields.jahreskaltmiete", "custom_fields.jnkm", "custom_fields.ist_jahresmiete"
    ]) || (coldRentRaw ? coldRentRaw * 12 : null);
    const targetMonthlyRentRaw = firstNumber(unit, [
        "custom_fields.soll_miete", "custom_fields.sollmiete", "custom_fields.zielmiete", "custom_fields.target_rent"
    ]);
    const houseMoneyRaw = firstNumber(unit, ["house_money", "custom_fields.hausgeld", "custom_fields.wohngeld"]);
    const nonRecoverableCostsRaw = firstNumber(unit, [
        "custom_fields.nicht_umlagefaehige_kosten", "custom_fields.nichtumlagefaehig",
        "custom_fields.nicht_umlagefaehig", "custom_fields.nicht_umlagefähige_kosten"
    ]);
    const reserveRaw = firstNumber(unit, ["custom_fields.instandhaltungsruecklage", "custom_fields.ruecklage", "custom_fields.rücklage"]);
    const grossYieldRaw = priceRaw && annualRentRaw ? (annualRentRaw / priceRaw) * 100 : null;
    const targetAnnualRentRaw = targetMonthlyRentRaw ? targetMonthlyRentRaw * 12 : null;
    const targetGrossYieldRaw = priceRaw && targetAnnualRentRaw ? (targetAnnualRentRaw / priceRaw) * 100 : null;
    const rentPerSqmRaw = coldRentRaw && livingSpaceRaw ? coldRentRaw / livingSpaceRaw : null;

    const details = [];
    if (marketingType === "Miete") {
        addPriceDetail(details, "Kaltmiete", coldRentRaw);
        addPriceDetail(details, "Warmmiete", warmRentRaw);
        addPriceDetail(details, "Nebenkosten", serviceChargesRaw);
        addPriceDetail(details, "Heizkosten", heatingCostsRaw);
        addPriceDetail(details, "Kaution", depositRaw);
    } else {
        addPriceDetail(details, "Kaufpreis", priceRaw);
        if (numberValue(unit.price_per_sqm)) addPriceDetail(details, "Preis/qm", unit.price_per_sqm);
        else if (priceRaw && livingSpaceRaw) addPriceDetail(details, "Preis/qm", priceRaw / livingSpaceRaw);
    }

    addAreaDetail(details, "Wohnfläche", livingSpaceRaw);
    addAreaDetail(details, "Nutzfläche", usableAreaRaw);
    addAreaDetail(details, "Grundstücksfläche", unit.plot_area);
    addAreaDetail(details, "Balkon-/Terrassenfläche", unit.balcony_area);
    addAreaDetail(details, "Gartenfläche", unit.garden_area);
    // Update 59 §1.2 (16.11.2026): Zimmer genau wie aus Propstack (2,5 bleibt 2,5), nicht auf ganze Zahlen gerundet.
    addNumberDetail(details, "Zimmer", roomsRaw);
    addIntegerDetail(details, "Schlafzimmer", bedroomsRaw);
    addIntegerDetail(details, "Badezimmer", bathroomsRaw);
    addDetail(details, "Objektart", propertyType);
    addDetail(details, "Vermarktung", marketingType);
    addDetail(details, "Objektzustand", unit.condition);
    addDateDetail(details, "Verfügbar ab", unit.available_from);
    addIntegerDetail(details, "Anzahl Parkplätze", unit.number_of_parking_spaces);
    addDetail(details, "Stellplatztyp", unit.parking_space_type);
    addDetail(details, "Etage", unit.floor);
    addDetail(details, "Baujahr", unit.construction_year || unit.year_built);
    addDetail(details, "Energieausweistyp", unit.energy_certificate_type);
    addDetail(details, "Energieeffizienzklasse", unit.energy_efficiency_class);
    addDetail(details, "Energieverbrauchswert", unit.energy_consumption);

    const descriptions = [];
    addDescription(descriptions, "Objektbeschreibung", unit.description_note);
    addDescription(descriptions, "Objektbeschreibung", unit.description_long);
    addDescription(descriptions, "Objektbeschreibung", unit.long_description);
    addDescription(descriptions, "Objektbeschreibung", unit.description);
    addDescription(descriptions, "Lage", unit.location_note);
    addDescription(descriptions, "Lage", unit.location_description);
    addDescription(descriptions, "Lage", unit.location_long);
    addDescription(descriptions, "Ausstattung", unit.furnishing_note);
    addDescription(descriptions, "Ausstattung", unit.equipment_description);
    addDescription(descriptions, "Ausstattung", unit.furnishing_description);
    addDescription(descriptions, "Sonstiges", unit.other_note);
    addDescription(descriptions, "Sonstiges", unit.other_information);
    addDescription(descriptions, "Sonstiges", unit.miscellaneous);
    for (const d of descriptions) if (d.value) d.value = ohneStriche(d.value, ", ");

    const features = [];
    addBooleanFeature(features, "Keller", unit.cellar);
    addBooleanFeature(features, "Einbauküche", unit.built_in_kitchen);
    addBooleanFeature(features, "Balkon", unit.balcony);
    addBooleanFeature(features, "Terrasse", unit.terrace);
    addBooleanFeature(features, "Garten", unit.garden);
    addBooleanFeature(features, "Aufzug", unit.elevator);
    addBooleanFeature(features, "Gäste-WC", unit.guest_toilet);
    addBooleanFeature(features, "Abstellraum", unit.storage_room);
    addBooleanFeature(features, "Kamin", unit.fireplace);
    addBooleanFeature(features, "Sauna", unit.sauna);
    addBooleanFeature(features, "Barrierefrei", unit.barrier_free);
    addBooleanFeature(features, "Klimaanlage", unit.air_conditioning);
    addFeature(features, "Bad", unit.bathroom);
    addFeature(features, "Bodenbelag", unit.flooring);
    addFeature(features, "Ausstattung", unit.furnishing);
    addFeature(features, "Qualität der Ausstattung", unit.furnishing_quality);

    const projectRef = getProjectReference(unit);
    const displayPriceRaw = marketingType === "Miete" ? (coldRentRaw || warmRentRaw) : priceRaw;

    return {
        id: unit.id,
        slug,
        url: `/angebote/${slug}/`,
        title,
        unit_number: firstText(unit, ["unit_number", "external_id", "property_number", "custom_fields.einheitennummer"]),
        location: getPublicLocation(unit),
        district: getDistrictName(unit),
        ortsteil: getOrtsteil(unit),
        area: findArea(getPublicLocation(unit), getGebietsteil(unit)),
        kontakt: findKontakt(getPublicLocation(unit), getDistrictName(unit), findArea(getPublicLocation(unit), getGebietsteil(unit)), getZip(unit)),
        preisart: preisArt(unit, marketingType),
        marketing_type: marketingType,
        property_type: propertyType,
        status: getStatusName(unit),
        strategy: strategy.label,
        strategy_key: strategy.key,
        is_investment: strategy.isInvestment,
        annual_rent_raw: annualRentRaw,
        annual_rent: formatPrice(annualRentRaw),
        target_monthly_rent_raw: targetMonthlyRentRaw,
        target_monthly_rent: formatPrice(targetMonthlyRentRaw),
        target_annual_rent_raw: targetAnnualRentRaw,
        house_money_raw: houseMoneyRaw,
        house_money: formatPrice(houseMoneyRaw),
        non_recoverable_costs_raw: nonRecoverableCostsRaw,
        non_recoverable_costs: formatPrice(nonRecoverableCostsRaw),
        reserve_raw: reserveRaw,
        reserve: formatPrice(reserveRaw),
        gross_yield_raw: grossYieldRaw,
        gross_yield: grossYieldRaw ? formatNumber(grossYieldRaw, " %") : null,
        target_gross_yield_raw: targetGrossYieldRaw,
        target_gross_yield: targetGrossYieldRaw ? formatNumber(targetGrossYieldRaw, " %") : null,
        rent_per_sqm_raw: rentPerSqmRaw,
        rent_per_sqm: rentPerSqmRaw ? formatPrice(rentPerSqmRaw) : null,
        // Timon 01.12.2026: ohne Wert im Propstack-Feld null; die Objektseite nimmt dann Timons Vorgaben aus _data/finanzierung.json.
        investment_defaults: {
            equity_percent: firstNumber(unit, ["custom_fields.eigenkapitalquote", "custom_fields.ek_quote"]) || null,
            interest_percent: firstNumber(unit, ["custom_fields.zins", "custom_fields.sollzins"]) || null,
            repayment_percent: firstNumber(unit, ["custom_fields.tilgung", "custom_fields.anfangstilgung"]) || null,
            acquisition_cost_percent: firstNumber(unit, ["custom_fields.kaufnebenkosten", "custom_fields.nebenkosten_prozent"]) || null,
            monthly_non_recoverable: nonRecoverableCostsRaw || (houseMoneyRaw ? Math.max(houseMoneyRaw * 0.3, 0) : 0)
        },
        price_raw: displayPriceRaw,
        purchase_price_raw: priceRaw,
        price: marketingType === "Miete" ? formatPrice(coldRentRaw || warmRentRaw) : formatPrice(priceRaw),
        cold_rent_raw: coldRentRaw,
        cold_rent: formatPrice(coldRentRaw),
        warm_rent_raw: warmRentRaw,
        warm_rent: formatPrice(warmRentRaw),
        service_charges: formatPrice(serviceChargesRaw),
        heating_costs: formatPrice(heatingCostsRaw),
        deposit: formatPrice(depositRaw),
        price_per_sqm: numberValue(unit.price_per_sqm)
            ? formatPrice(unit.price_per_sqm)
            : priceRaw && livingSpaceRaw ? formatPrice(priceRaw / livingSpaceRaw) : null,
        living_space_raw: livingSpaceRaw,
        living_space: formatNumber(livingSpaceRaw, " m²"),
        usable_area_raw: usableAreaRaw,
        usable_area: formatNumber(usableAreaRaw, " m²"),
        rooms_raw: roomsRaw,
        rooms: formatNumber(roomsRaw),
        bedrooms_raw: bedroomsRaw,
        bedrooms: formatInteger(bedroomsRaw),
        bathrooms_raw: bathroomsRaw,
        bathrooms: formatInteger(bathroomsRaw),
        gallery: images.map((image) => image.url),
        grundrisse: images.filter((image) => image.grundriss).map((image) => image.url),
        images,
        main_image: images.length ? images[0].url : null,
        details,
        descriptions,
        features,
        project_ref: projectRef,
        project_id: projectRef?.id || null,
        project_name: projectRef?.name || null,
        request_url: `/objekt-anfragen?object_id=${unit.id}&object=${encodeURIComponent(title)}`,
        raw: unit
    };
}

function buildProject(project, units) {
    const id = textValue(project?.id) || textValue(project?.uuid) || units[0]?.project_id || slugify(textValue(project?.name) || units[0]?.project_name || "projekt");
    const name = textValue(project?.name) || textValue(project?.title) || textValue(project?.project_name) || units[0]?.project_name || `Immobilienprojekt ${id}`;
    const slug = slugify(`${name}-${id}`);
    const purchasePrices = units.map((unit) => unit.purchase_price_raw).filter(Boolean);
    const rents = units.map((unit) => unit.cold_rent_raw || unit.warm_rent_raw).filter(Boolean);
    const areas = units.map((unit) => unit.living_space_raw).filter(Boolean);
    const rooms = units.map((unit) => unit.rooms_raw).filter(Boolean);
    const images = grundrisseZuletzt(getProjectImages(project, units));
    const isRental = units.length > 0 && units.every((unit) => unit.marketing_type === "Miete");
    const prices = isRental ? rents : purchasePrices;
    const minPriceRaw = prices.length ? Math.min(...prices) : null;
    const maxPriceRaw = prices.length ? Math.max(...prices) : null;
    const description = htmlValue(project?.description_long) || htmlValue(project?.description) || htmlValue(project?.description_note) || htmlValue(customField(project || {}, "projektbeschreibung"));
    const strategies = [...new Set(units.map((unit) => unit.strategy).filter(Boolean))];
    const strategyKeys = [...new Set(units.map((unit) => unit.strategy_key).filter((key) => key && key !== "miete"))];
    const projectStrategy = strategies.length > 1 ? strategies.join(" & ") : (strategies[0] || (isRental ? "Miete" : "Eigennutz"));

    return {
        id,
        name,
        title: name,
        slug,
        url: `/projekte/${slug}/`,
        status: getProjectStatusName(project),
        location: getProjectLocation(project, units),
        area: findArea(getProjectLocation(project, units), getDistrictName(project || {}) || units.map(projektGebietsteil).find(Boolean)),
        kontakt: findProjectKontakt(project, units, getProjectLocation(project, units), getDistrictName(project || {}) || units.map((unit) => unit.district).find(Boolean),
            findArea(getProjectLocation(project, units), getDistrictName(project || {}) || units.map(projektGebietsteil).find(Boolean))),
        // Update 35 A3: Preiszeile nur, wenn alle Einheiten dieselbe Art haben (z. B. nur Wohnungen)
        preisart: (() => { const arten = [...new Set(units.map((unit) => unit.preisart))]; return arten.length === 1 ? arten[0] : null; })(),
        address: firstText(project || {}, ["address", "full_address", "street", "custom_fields.projektadresse"]),
        description,
        completion_date: formatDate(firstText(project || {}, ["completion_date", "planned_completion", "custom_fields.fertigstellung", "custom_fields.geplante_fertigstellung"])),
        construction_year: firstText(project || {}, ["construction_year", "year_built", "custom_fields.baujahr"]),
        total_units_declared: firstNumber(project || {}, ["number_of_units", "unit_count", "custom_fields.anzahl_einheiten"]),
        unit_count: units.length,
        available_unit_count: units.length,
        units,
        marketing_type: isRental ? "Miete" : "Kauf",
        min_price_raw: minPriceRaw,
        max_price_raw: maxPriceRaw,
        min_price: formatPrice(minPriceRaw),
        max_price: formatPrice(maxPriceRaw),
        price_range: minPriceRaw && maxPriceRaw
            ? (minPriceRaw === maxPriceRaw ? formatPrice(minPriceRaw) : `${formatPrice(minPriceRaw)} – ${formatPrice(maxPriceRaw)}`)
            : null,
        min_area: areas.length ? Math.min(...areas) : null,
        max_area: areas.length ? Math.max(...areas) : null,
        area_range: areas.length
            ? (Math.min(...areas) === Math.max(...areas)
                ? formatNumber(Math.min(...areas), " m²")
                : `${formatNumber(Math.min(...areas), " m²")} – ${formatNumber(Math.max(...areas), " m²")}`)
            : null,
        min_rooms: rooms.length ? Math.min(...rooms) : null,
        max_rooms: rooms.length ? Math.max(...rooms) : null,
        room_range: rooms.length
            ? (Math.min(...rooms) === Math.max(...rooms)
                ? formatNumber(Math.min(...rooms))
                : `${formatNumber(Math.min(...rooms))} – ${formatNumber(Math.max(...rooms))}`)
            : null,
        property_types: [...new Set(units.map((unit) => unit.property_type).filter(Boolean))],
        strategies,
        strategy_keys: strategyKeys,
        strategy: projectStrategy,
        strategy_key: strategyKeys.length === 1 ? strategyKeys[0] : (strategyKeys.length > 1 ? "gemischt" : (isRental ? "miete" : "eigennutz")),
        images,
        gallery: images.map((image) => image.url),
        grundrisse: images.filter((image) => image.grundriss).map((image) => image.url),
        main_image: images.length ? images[0].url : null,
        raw: project
    };
}

/* Update 57 §6 (15.11.2026): Browser-Titel der Angebots- und Projektseiten aus den Daten, nicht aus der Propstack-Überschrift
   (die bleibt H1, Karte, Alt-Text und Beschreibung). Form nach Brief: „2-Zimmer-Wohnung in Berlin-Moabit kaufen“,
   „Mehrfamilienhaus in …“, „Haus in …“; base.njk hängt „ | Fischer & Geserich“ an. Ohne Ortsteil im Angebot gilt der Ortsteil
   der anderen Einheiten desselben Projekts, wenn sie sich einig sind. Teilen sich mehrere Angebote einen Titel (gleiches Haus,
   gleiche Zimmerzahl), steht statt „kaufen“ die Wohnfläche dahinter; reicht das nicht, die Etage, zuletzt beides. */
function titelArt(item) {
    const raw = item.raw || {};
    const k = [raw.rs_type, raw.rs_category, raw.object_type, raw.category].map((x) => String(textValue(x) || "").toUpperCase());
    if (k.some((x) => x.includes("MULTI_FAMILY"))) return "Mehrfamilienhaus";
    if (k[0] === "APARTMENT" || k[0] === "FLAT") return "Wohnung";
    if (k[0] === "HOUSE" || k.some((x) => /(^|_)HOUSE$|VILLA|BUNGALOW/.test(x))) return "Haus";
    return null;
}
function titelOrt(ort, teil) {
    if (!ort) return teil || null;
    return teil && placeKey(teil) !== placeKey(ort) ? `${ort}-${teil}` : ort;
}
function titelEtage(item) {
    const wert = feldWert((item.raw || {}).floor);
    const n = Number(wert);
    if (wert == null || wert === "" || !Number.isFinite(n)) return null;
    return n === 0 ? "EG" : n < 0 ? "UG" : `${n}. OG`;
}
function eindeutigeTitel(items, stufen) {
    let titel = items.map((item) => stufen[0](item));
    for (const stufe of stufen.slice(1)) {
        const zahl = new Map();
        for (const t of titel) zahl.set(t, (zahl.get(t) || 0) + 1);
        titel = titel.map((t, i) => (zahl.get(t) > 1 ? stufe(items[i]) || t : t));
    }
    return titel;
}
function seitenTitelSetzen(properties, projects) {
    const projektTeil = new Map();
    for (const project of projects) {
        const teile = [...new Set(project.units.map((unit) => unit.ortsteil).filter(Boolean))];
        if (teile.length === 1) projektTeil.set(String(project.id), teile[0]);
    }
    const teil = (item) => item.ortsteil || (item.project_id != null ? projektTeil.get(String(item.project_id)) : null) || null;
    const verb = (item) => (item.marketing_type === "Miete" ? "mieten" : "kaufen");
    const kern = (item) => {
        const art = titelArt(item);
        const zimmer = Number(item.rooms_raw);
        const ding = art === "Wohnung" && zimmer > 0 ? `${String(zimmer).replace(".", ",")}-Zimmer-Wohnung` : art || "Immobilie";
        const ort = titelOrt(item.location, teil(item));
        return ort ? `${ding} in ${ort}` : ding;
    };
    const titel = eindeutigeTitel(properties, [
        (item) => `${kern(item)} ${verb(item)}`,
        (item) => (item.living_space ? `${kern(item)}, ${item.living_space}` : null),
        (item) => (titelEtage(item) ? `${kern(item)}, ${titelEtage(item)}` : null),
        (item) => (item.living_space && titelEtage(item) ? `${kern(item)}, ${item.living_space}, ${titelEtage(item)}` : null)
    ]);
    properties.forEach((item, i) => { item.seite_titel = titel[i]; });
    /* Update 64 D2 (17.11.2026, ersetzt den Teil von Update 57 §6, nach dem die Propstack-Überschrift H1 blieb): H1 der
       Angebotsseite ist der Datentitel wie im Brief („2,5-Zimmer-Wohnung in Berlin-Friedenau“), also der Seitentitel ohne das
       angehängte „kaufen“/„mieten“; Wohnfläche oder Etage bei gleichen Titeln bleiben. Die Propstack-Überschrift steht als
       Leitzeile darunter, ohne Schlusspunkt. */
    properties.forEach((item) => {
        item.h1_titel = String(item.seite_titel || "").replace(/ (kaufen|mieten)$/, "") || null;
        item.leitzeile = String(item.title || "").trim().replace(/\s*\.+$/, "") || null;
    });
    /* Update 64 B7 (17.11.2026): Angebotskarte aus den Daten statt der abgeschnittenen Propstack-Überschrift.
       karte_ort: Ortsteil mit Stadt („Dresden-Reick“, „Berlin-Moabit“), wie im Seitentitel. karte_art: „Eigentumswohnung“,
       „Mietwohnung“, „Haus“, „Mehrfamilienhaus“ …; provisionsfrei: Propstack-Feld Courtage (ohne Eintrag dort der
       Courtage-Hinweis) enthält „provisionsfrei“. gebaeude: Projekt oder Straße mit Hausnummer, nur zum Gruppieren (eine Karte
       je Haus), wird nirgends ausgegeben. angelegt: Anlagedatum in Propstack (created_at), für „Neueste zuerst“ (H2). */
    properties.forEach((item) => {
        const raw = item.raw || {};
        const art = titelArt(item);
        let karteArt = art === "Wohnung" ? (item.marketing_type === "Miete" ? "Mietwohnung" : "Eigentumswohnung") : art;
        if (!karteArt && item.property_type) {
            const typ = normalizeText(item.property_type);
            karteArt = typ.includes("wohnung") || typ.includes("wohnen") ? (item.marketing_type === "Miete" ? "Mietwohnung" : "Eigentumswohnung")
                : typ.includes("grundstuck") ? "Grundstück" : typ.includes("gewerbe") ? "Gewerbeimmobilie" : typ.includes("haus") ? "Haus" : null;
        }
        const courtage = feldWert(raw.courtage) || feldWert(raw.courtage_note) || "";
        const strasse = [feldWert(raw.street), feldWert(raw.house_number), feldWert(raw.zip_code) || item.location].map((x) => normalizeText(x || "")).join("|");
        item.karte_ort = titelOrt(item.location, teil(item)) || item.location || null;
        item.karte_art = karteArt || null;
        item.provisionsfrei = /provisionsfrei/i.test(String(courtage));
        item.gebaeude = item.project_id != null ? `projekt-${item.project_id}` : strasse.replace(/\|/g, "") ? `haus-${strasse}` : `angebot-${item.id}`;
        item.angelegt = String(feldWert(raw.created_at) || "").slice(0, 19) || null;
    });
    const projektTitel = eindeutigeTitel(projects, [
        (project) => {
            const arten = [...new Set(project.units.map(titelArt))];
            const ding = arten.length === 1 && arten[0] ? { Wohnung: "Wohnungen", Haus: "Häuser", Mehrfamilienhaus: "Mehrfamilienhäuser" }[arten[0]] : "Immobilien";
            const ort = titelOrt(project.location, projektTeil.get(String(project.id)));
            return `${ding}${ort ? ` in ${ort}` : ""} ${project.marketing_type === "Miete" ? "mieten" : "kaufen"}`;
        },
        (project) => project.name
    ]);
    projects.forEach((project, i) => { project.seite_titel = projektTitel[i]; });
}

async function propstackLaden() {
    const apiKey = process.env.PROPSTACK_API_KEY;
    const empty = emptyPropstackData();

    if (!apiKey) {
        console.warn("PROPSTACK_API_KEY fehlt.");
        return empty;
    }

    const unitUrl = process.env.PROPSTACK_API_URL || "https://api.propstack.de/v1/units?expand=1";
    const apiBase = process.env.PROPSTACK_API_BASE || "https://api.propstack.de/v1";
    const cleanBase = apiBase.replace(/\/$/, "");
    const projectUrls = process.env.PROPSTACK_PROJECTS_API_URL
        ? [process.env.PROPSTACK_PROJECTS_API_URL]
        : [
            `${cleanBase}/projects?expand=1`,
            `${cleanBase}/property_projects?expand=1`,
            `${cleanBase}/developments?expand=1`
        ];

    try {
        let rawUnits = await fetchAllUnits(unitUrl, apiKey);
        let projectPayload = null;
        let rawProjects = [];

        for (const candidateUrl of projectUrls) {
            projectPayload = await fetchJson(candidateUrl, apiKey, "Propstack Projekte");
            rawProjects = arrayFromApiPayload(projectPayload, ["projects", "property_projects", "developments"]);
            if (rawProjects.length) break;
        }

        const projectLookup = new Map();
        for (const project of rawProjects) {
            const key = projectKey(project);
            if (key) projectLookup.set(String(key), project);
            const nameKey = normalizeText(textValue(project.name) || textValue(project.title));
            if (nameKey) projectLookup.set(nameKey, project);
        }

        const publicProjects = rawProjects.filter((project) => project && project.archived !== true && isPublicMarketingProject(project));
        const publicProjectKeys = new Set();
        for (const project of publicProjects) {
            const key = projectKey(project);
            if (key) publicProjectKeys.add(String(key));
            const nameKey = normalizeText(textValue(project.name) || textValue(project.title));
            if (nameKey) publicProjectKeys.add(nameKey);
        }

        // Projekte sind in Propstack Über-Objekte. Zusätzlich zur allgemeinen Einheitenliste
        // laden wir die Einheiten jedes öffentlichen Projekts noch einmal gezielt nach.
        // Das verhindert, dass eine unvollständige/anders gefilterte Listenantwort dazu führt,
        // dass auf der Website z. B. nur 3 statt 7 vermarktete Einheiten erscheinen.
        for (const project of publicProjects) {
            const nestedUnits = [
                ...(Array.isArray(project.units) ? project.units : []),
                ...(Array.isArray(project.properties) ? project.properties : [])
            ];
            const fetchedProjectUnits = await fetchUnitsForProject(cleanBase, project, apiKey);
            rawUnits = uniqueById([...rawUnits, ...nestedUnits, ...fetchedProjectUnits]);
        }

        rawUnits = testdatenReferenz(rawUnits);
        rawUnits = testdatenAbgang(rawUnits); // Update 53 §2, nur Testumgebung

        const standaloneProperties = [];
        const projectUnitsByKey = new Map();
        const references = [];

        for (const rawUnit of rawUnits) {
            if (rawUnit && angebotsschutzGreift(rawUnit, "Einheit")) continue;
            if (rawUnit && rawUnit.archived !== true && isSoldObject(rawUnit)) { references.push(buildReference(rawUnit)); continue; }
            if (!rawUnit || rawUnit.archived === true || !isPublicMarketingObject(rawUnit)) continue;

            const unit = buildUnit(rawUnit);
            const ref = unit.project_ref;

            if (!ref) {
                standaloneProperties.push(unit);
                continue;
            }

            const idKey = ref.id ? String(ref.id) : null;
            const nameKey = ref.name ? normalizeText(ref.name) : null;
            const nestedProjectPublic = ref.raw ? isPublicMarketingProject(ref.raw) : false;
            const isProjectPublic = nestedProjectPublic || (idKey && publicProjectKeys.has(idKey)) || (nameKey && publicProjectKeys.has(nameKey));

            // Zentrale Freigabe: Eine Einheit eines Projekts erscheint nur,
            // wenn das Projekt selbst den Status "Vermarktung" hat.
            if (!isProjectPublic) continue;

            const groupingKey = idKey || nameKey;
            if (!groupingKey) continue;

            if (!projectUnitsByKey.has(groupingKey)) projectUnitsByKey.set(groupingKey, []);
            projectUnitsByKey.get(groupingKey).push(unit);
        }

        const projects = [];
        for (const [key, units] of projectUnitsByKey.entries()) {
            const project = projectLookup.get(key) || units[0]?.project_ref?.raw;
            if (!project || !isPublicMarketingProject(project)) continue;
            if (angebotsschutzGreift(project, "Projekt")) continue;
            projects.push(buildProject(project, units));
        }

        projects.sort((a, b) => a.name.localeCompare(b.name, "de"));
        standaloneProperties.sort((a, b) => String(a.title).localeCompare(String(b.title), "de"));
        await titelbilder([...standaloneProperties, ...projects, ...projects.flatMap((project) => project.units), ...references]);

        const projectProperties = projects.flatMap((project) => project.units.map((unit) => ({
            ...unit,
            project_id: project.id,
            project_name: project.name,
            project_url: project.url
        })));
        const properties = [...standaloneProperties, ...projectProperties];
        seitenTitelSetzen(properties, projects); // Update 57 §6
        // Update 68: auch project.units (eigene Objekte, die Projektseite zeigt sie als Karten), sonst fehlen dort Fotos und Angaben
        angebotsAngaben([...properties, ...projects, ...projects.flatMap((project) => project.units)]);

        const marketingTypes = [...new Set(properties.map((property) => property.marketing_type).filter(Boolean))];
        const propertyTypes = [...new Set(properties.map((property) => property.property_type).filter(Boolean))];
        const locations = [...new Set(properties.map((property) => property.location).filter(Boolean))];

        console.log("PROPSTACK EINZELOBJEKTE:", standaloneProperties.length);
        console.log("PROPSTACK PROJEKTE (Status Vermarktung):", projects.length);
        console.log("PROPSTACK PROJEKTEINHEITEN:", projectProperties.length);
        // Neueste Verkäufe zuerst (sold_date ist ein Sortierfeld der API), ohne Datum nach Titel
        references.sort((a, b) => String(b.sold_date || "").localeCompare(String(a.sold_date || "")) || a.title.localeCompare(b.title, "de"));
        console.log("PROPSTACK REFERENZEN (Status " + referenceStatusNames().join(" / ") + "):", references.length);

        // Update 49 §2: Fotos einmal laden und als AVIF, WebP und JPEG aufbereiten (Cache .cache/propstack-bilder, wirft nie).
        const bilder = require("../scripts/propstack-bilder.js");
        await bilder.aufbereiten(bilder.adressenAus({ properties, projects, references }));

        return {
            properties,
            units: properties,
            projects,
            standaloneProperties,
            projectProperties,
            references,
            filters: {
                marketingTypes,
                propertyTypes,
                locations,
                projects: projects.map((project) => ({ id: project.id, name: project.name }))
            },
            summary: {
                propertyCount: properties.length,
                projectCount: projects.length,
                projectUnitCount: projectProperties.length,
                standaloneCount: standaloneProperties.length,
                referenceCount: references.length
            }
        };
    } catch (error) {
        console.warn("Propstack Fehler:", error.message);
        return empty;
    }
}

/* Update 53 §2 (mit Update 57 §11, 15.11.2026): Testdaten nur für die Testumgebung. FG_TESTDATEN_ABGANG zeigt auf eine
   JSON-Datei [<Einheit-ID>, …]. Der Build lässt diese Einheiten weg, als hätte Propstack sie archiviert; in Propstack
   ändert sich nichts. Auf Netlify (NETLIFY gesetzt) wird die Variable nie gelesen. */
function testdatenAbgang(rawUnits) {
    const datei = process.env.FG_TESTDATEN_ABGANG;
    if (!datei || process.env.NETLIFY) return rawUnits;
    let ids = [];
    try { ids = JSON.parse(require("fs").readFileSync(datei, "utf8")).map(String); } catch (error) { console.log("TESTDATEN ABGANG: Datei nicht lesbar:", error.message); return rawUnits; }
    const neu = rawUnits.filter((unit) => !(unit && ids.includes(String(unit.id))));
    console.log("TESTDATEN ABGANG: weggelassene Einheiten:", rawUnits.length - neu.length);
    return neu;
}

/* Update 53 §2: Gedächtnis der Angebotsadressen und Weiterleitungen für weggefallene Angebote (scripts/angebote-gedaechtnis.js).
   Auch wenn der Propstack-Abruf scheitert, bleibt jede gemerkte Adresse in der Liste. */
module.exports = async function () {
    const daten = await propstackLaden();
    const gedaechtnis = require("../scripts/angebote-gedaechtnis.js");
    daten.gedaechtnis = gedaechtnis.fortschreiben(await gedaechtnis.laden(), daten);
    // Liefert Propstack gar nichts (kein Angebot, kein Projekt, keine Referenz), ist das ein Ausfall, kein Abgang:
    // keine 301 (Browser merken sie sich), die Adressen bleiben gemerkt und der nächste Build entscheidet.
    if (![daten.properties, daten.projects, daten.references].some((liste) => (liste || []).length)) {
        if (daten.gedaechtnis.abgaenge.length) console.warn(`GEDAECHTNIS: Propstack leer, ${daten.gedaechtnis.abgaenge.length} Weiterleitungen ausgesetzt`);
        daten.gedaechtnis.abgaenge = [];
    }
    console.log(`GEDAECHTNIS: ${daten.gedaechtnis.eintraege.length} Adressen gemerkt, ${daten.gedaechtnis.abgaenge.length} weitergeleitet`);
    return daten;
};
// Für Tests (Update 71 §1.3)
module.exports.getInvestmentStrategy = getInvestmentStrategy;
