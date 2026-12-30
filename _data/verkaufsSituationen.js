// Update 131: sieben Seiten unter /verkaufen/ für Menschen, die in einer bestimmten Lage verkaufen. Titel und erster Absatz (`erster`)
// stehen wörtlich im Brief und werden nicht umformuliert. Jede rechtliche Aussage wurde am Prüfdatum in der Quelle nachgelesen,
// die Quelle steht unten auf der Seite. Keine erfundenen Fälle: Beispiele sind als Beispiel mit angenommenen Zahlen benannt.
// Seite: verkaufen-situation.njk. Felder mit HTML: kurz, schritte.s, abschnitte.html, begleiten, faq.a.
const R = require("../fg-rechner.js");
const zb = require("./zahlenblatt.json");
const STAND = "2026-12-27";
const prov = Number(zb.provision.replace(",", "."));
const ge = (gesetz, nr, text) => ({ text, url: `https://www.gesetze-im-internet.de/${gesetz}/__${nr}.html`, stand: STAND });
const bgb = (nr, text) => ge("bgb", nr, `${text}: § ${nr} BGB`);
// text = Tabelle mit Sätzen: bricht um und steht am Handy gestapelt, die Spaltennamen kommen dann aus data-kopf
const tabelle = (titel, kopf, zeilen, text) => `<div class="fgs-tabelle${text ? " fgs-tabelle--text" : ""}"><table><caption>${titel}</caption><thead><tr>${kopf.map((k) => `<th scope="col">${k}</th>`).join("")}</tr></thead><tbody>${zeilen.map((z) => `<tr>${z.map((c, i) => (i ? `<td data-kopf="${kopf[i]}">${c}</td>` : `<th scope="row">${c}</th>`)).join("")}</tr>`).join("")}</tbody></table></div>`;
const euro = (name, label, wert, hilfe) => ({ name, label, wert, art: "euro", hilfe });
const pct = (name, label, wert, hilfe) => ({ name, label, wert, art: "prozent", hilfe });

const provisionWohnen = `Bei Eigentumswohnungen und Einfamilienhäusern teilen sich Verkäufer und Käufer die Provision, bei uns sind das ${zb.provision} Prozent inklusive Mehrwertsteuer pro Seite.`;
const spek = ge("estg", 23, "Verkauf innerhalb von zehn Jahren: § 23 EStG");
const notarGrundschuld = { text: "Löschung der Grundschuld vor dem Verkauf: Bundesnotarkammer, notar.de", url: "https://www.notar.de/aktuelles/details/vor-dem-immobilienverkauf-grundschuld-loeschen", stand: STAND };
const glossar = { text: "Lastenfreistellung, Fälligkeit und Baulasten: Bundesnotarkammer, Glossar zum Grundstückskauf (PDF)", url: "https://www.bnotk.de/fileadmin/user_upload_bnotk/presse/Informationsmaterialien/Glossar_Grundstueckskauf.pdf", stand: STAND };
const teilung = ge("zvg", 180, "Teilungsversteigerung und einstweilige Einstellung: § 180 ZVG");


// Update 135 N1: Preise je Ortsteil kommen aus dem Marktbericht, damit beide Seiten dieselben Zahlen zeigen
const berlin = require("./marktbericht.js")().wohnungen.filter((z) => z.link.startsWith("/standorte/berlin"));
const imb = "https://www.berlin.de/gutachterausschuss/_assets/amarktinformationen/amarktanalyse/04-03-010-2500.pdf";
const eur = (n, st = 2) => n.toLocaleString("de-DE", { minimumFractionDigits: st, maximumFractionDigits: st }) + "\u00a0€";
const steglitz = 80 * Number(berlin.find((z) => z.name === "Steglitz").preis.replace(".", ""));

const liste = [
  {
    slug: "geerbte-immobilie", kurzname: "Geerbtes Haus verkaufen", person: "lennart", ziel: "Geerbte Immobilie verkaufen",
    title: "Geerbtes Haus verkaufen: Ablauf, Steuern und Unterlagen",
    description: "Geerbtes Haus verkaufen: welcher Nachweis als Erbe reicht, was in der Erbengemeinschaft gilt, wann Steuern anfallen und welche Unterlagen Sie brauchen.",
    h1: "Geerbtes Haus verkaufen",
    erster: "Ein geerbtes Haus können Sie verkaufen, sobald Sie nachweisen können, dass Sie der Erbe sind. Dafür reicht meist ein Erbschein oder ein notarielles Testament mit dem Eröffnungsprotokoll. Gehört das Haus mehreren Erben, müssen alle dem Verkauf zustimmen.",
    kurz: [
      "Den Eintrag als neuer Eigentümer im Grundbuch gibt es ohne Gebühr, wenn Sie ihn innerhalb von zwei Jahren nach dem Todesfall beantragen.",
      "Für die Zehnjahresfrist bei der Einkommensteuer zählt der Tag, an dem der Verstorbene das Haus gekauft hat, nicht der Tag der Erbschaft.",
      "In einer Erbengemeinschaft kann ein einzelner Erbe das Haus nicht allein verkaufen, auch nicht mit der Mehrheit der Anteile."
    ],
    schritte: [
      { t: "Erbe nachweisen", wer: "Sie", s: "Sie beantragen beim Nachlassgericht einen Erbschein oder lassen sich das notarielle Testament mit dem Eröffnungsprotokoll geben." },
      { t: "Haus sichern", wer: "Sie", s: "Sie prüfen Versicherung, Heizung und Schlüssel und melden der Versicherung, wenn das Haus leer steht." },
      { t: "Wert ermitteln", wer: "F&G", s: "Wir bewerten das Haus kostenlos, damit alle Erben mit derselben Zahl entscheiden." },
      { t: "Einig werden", wer: "Sie und die Miterben", s: "Sie halten schriftlich fest, ob verkauft wird, zu welchem Mindestpreis und wer für die Gemeinschaft spricht." },
      { t: "Käufer finden", wer: "F&G", s: "Wir bereiten Unterlagen und Fotos vor, führen die Besichtigungen und prüfen die Finanzierung der Interessenten." },
      { t: "Vertrag beurkunden", wer: "Notar", s: "Der Notar entwirft den Kaufvertrag und beurkundet ihn. Wer nicht kommen kann, erteilt vorher eine Vollmacht." },
      { t: "Geld verteilen", wer: "Käufer, Bank und Erben", s: "Der Käufer zahlt, sobald der Notar die Fälligkeit bestätigt. Offene Kredite werden abgelöst und den Rest teilen die Erben auf." }
    ],
    abschnitte: [
      { h2: "Was zuerst, was danach", html: tabelle("Reihenfolge nach dem Erbfall", ["Zeitraum", "Was ansteht", "Wer es macht"], [
        ["In den ersten Wochen", "Testament beim Nachlassgericht abgeben, Versicherungen und laufende Verträge prüfen", "Sie"],
        ["Innerhalb von drei Monaten", "Die Erbschaft dem Finanzamt schriftlich anzeigen", "Jeder Erbe"],
        ["Danach", "Erbschein beantragen, falls es kein notarielles Testament gibt", "Sie, über Gericht oder Notar"],
        ["Vor der Vermarktung", "Wert ermitteln, Unterlagen sammeln, Haus räumen", "F&amp;G und Sie"],
        ["Innerhalb von zwei Jahren", "Grundbuch ohne Gebühr auf die Erben umschreiben lassen, wenn Sie das Haus erst einmal behalten", "Sie, über das Grundbuchamt"]
      ], true) + "<p>Wenn Sie zügig verkaufen, müssen Sie nicht zuerst im Grundbuch stehen. Der Notar kann den Verkauf auch dann vollziehen, wenn dort noch der Name des Verstorbenen eingetragen ist und Ihr Nachweis vorliegt.</p>" },
      { h2: "Wenn das Haus mehreren Erben gehört", html: "<p>Eine Erbengemeinschaft verfügt über das Haus nur gemeinsam. Alle Miterben unterschreiben also den Kaufvertrag oder lassen sich mit einer Vollmacht vertreten. Dringende Maßnahmen zum Erhalt, zum Beispiel nach einem Rohrbruch, darf jeder Erbe allein veranlassen.</p><p>Findet sich keine Einigung, kann ein Miterbe die Auseinandersetzung verlangen. Bei einem Haus führt das zur <a href=\"/lexikon/zwangsversteigerung/\">Teilungsversteigerung</a>. Möglich ist auch, dass ein Erbe die anderen auszahlt oder dass jemand seinen gesamten Erbteil beim Notar verkauft. Bei einem Verkauf des Erbteils an Außenstehende haben die übrigen Erben zwei Monate lang ein Vorkaufsrecht.</p>" },
      { h2: "Geschwister auszahlen: So wird gerechnet", html: "<p>Möchte einer das Haus behalten, zahlt er die anderen aus. Gerechnet wird mit dem Wert des Hauses abzüglich der offenen Schulden. Ein Beispiel mit drei Geschwistern, die zu gleichen Teilen erben:</p>" + tabelle("Auszahlung bei drei Geschwistern", ["Schritt", "Betrag"], [["Wert des Hauses", "480.000 €"], ["Restschuld", "60.000 €"], ["Bleibt zum Aufteilen", "420.000 €"], ["Anteil je Geschwister", "140.000 €"], ["Auszahlung an die beiden anderen", "280.000 €"]]) + "<p>Wer das Haus behält, zahlt den beiden anderen zusammen 280.000 € und übernimmt den Kredit über 60.000 €. Wie sich dieser Betrag finanzieren lässt, rechnet Timon Fischer in der <a href=\"/finanzierungsberatung\">Finanzierungsberatung</a> mit Ihnen durch.</p>" },
      { h2: "Welche Steuern anfallen können", html: tabelle("Freibeträge bei der Erbschaftsteuer", ["Wer erbt", "Freibetrag"], [["Ehepartner und eingetragene Lebenspartner", "500.000 €"], ["Kinder", "400.000 €"], ["Enkel", "200.000 €"], ["Geschwister, Nichten, Neffen und nicht Verwandte", "20.000 €"]]) + "<p class=\"fgs-small\">Quelle: <a href=\"https://www.gesetze-im-internet.de/erbstg_1974/__16.html\" rel=\"noopener\">§ 16 Erbschaftsteuer- und Schenkungsteuergesetz</a></p><p>Die <strong>Einkommensteuer</strong> spielt beim Verkauf nur eine Rolle, wenn der Verstorbene das Haus vor höchstens zehn Jahren gekauft hat. Diese <a href=\"/lexikon/spekulationsfrist/\">Spekulationsfrist</a> läuft beim Erben einfach weiter. Ein Beispiel: Ihre Mutter hat das Haus 1998 gekauft und Sie erben es 2026. Die zehn Jahre sind längst vorbei, ein Gewinn beim Verkauf 2027 bleibt frei von Einkommensteuer.</p><p>Vorsicht gilt bei einem Haus, das Sie als Kind oder Ehepartner steuerfrei geerbt haben, weil Sie selbst eingezogen sind. Ziehen Sie innerhalb von zehn Jahren ohne zwingenden Grund aus, entfällt diese Befreiung rückwirkend. Klären Sie Ihren Fall mit einem Steuerberater, bevor Sie den Kaufvertrag unterschreiben.</p>" },
      { h2: "Das Haus räumen", html: "<p>Suchen Sie zuerst nach Papieren. Baupläne, Rechnungen von Handwerkern, Grundbuchauszüge und alte Kreditverträge liegen oft in Schubladen und helfen beim Verkauf. Danach teilen die Erben Erinnerungsstücke und Wertsachen auf und halten das kurz schriftlich fest.</p><p>Für den Rest gibt es Entrümpelungsfirmen. Lassen Sie sich nach einer Besichtigung einen Festpreis nennen. Ein leeres Haus lässt sich besser zeigen, es muss aber nicht am Tag der ersten Besichtigung geräumt sein. Im Kaufvertrag steht, bis wann das Haus leer übergeben wird.</p>" }
    ],
    unterlagen: ["Erbschein oder notarielles Testament mit Eröffnungsprotokoll", "Ausweise aller Erben und Vollmachten, falls jemand vertreten wird", "Aktueller Grundbuchauszug und Flurkarte", "Baupläne, Baugenehmigung und Wohnflächenberechnung", "Energieausweis", "Rechnungen über Modernisierungen", "Kreditverträge und Angaben zu eingetragenen Grundschulden", "Mietverträge, falls das Haus vermietet ist"],
    begleiten: ["Wir klären zuerst, wer verkaufen darf und welche Unterlagen schon vorliegen. Was fehlt, besorgen wir mit Ihnen zusammen. Die Bewertung ist kostenlos und oft noch am selben Tag fertig.", "Manchmal drängt die Erbschaftsteuer. Dann rechnet Timon Fischer durch, ob eine Finanzierung der Steuer sinnvoller ist als ein Verkauf unter Zeitdruck. " + provisionWohnen],
    faq: [
      { q: "Kann ich ein geerbtes Haus ohne Erbschein verkaufen?", a: "Ja, wenn es ein notarielles Testament oder einen Erbvertrag gibt und das Nachlassgericht darüber ein Eröffnungsprotokoll ausgestellt hat. Bei einem handschriftlichen Testament oder ganz ohne Testament verlangt das Grundbuchamt einen Erbschein oder ein Europäisches Nachlasszeugnis." },
      { q: "Was passiert, wenn ein Erbe nicht verkaufen will?", a: "Ohne seine Zustimmung kommt kein Verkauf des Hauses zustande. Die anderen können ihn auszahlen, sich auszahlen lassen oder als letzten Weg die Teilungsversteigerung beantragen. Eine gemeinsame Bewertung hilft oft, weil dann alle über denselben Betrag sprechen." },
      { q: "Ist der Verkauf eines geerbten Hauses steuerfrei?", a: "Bei der Einkommensteuer ja, wenn zwischen dem Kauf durch den Verstorbenen und Ihrem Verkauf mehr als zehn Jahre liegen. Davon getrennt ist die Erbschaftsteuer. Ob sie anfällt, hängt vom Wert des gesamten Erbes und von Ihrem Freibetrag ab." },
      { q: "Muss ich als Erbe erst ins Grundbuch eingetragen werden?", a: "Für einen Verkauf ist das nicht nötig, wenn Sie Ihr Erbrecht nachweisen. Möchten Sie das Haus länger behalten, lohnt sich der Antrag in den ersten zwei Jahren nach dem Todesfall, weil die Eintragung dann keine Gebühr kostet." },
      { q: "Was tun, wenn das Geld für die Erbschaftsteuer fehlt?", a: "Für ein Haus, das zum Wohnen genutzt wird, können Sie beim Finanzamt eine Stundung beantragen. Die Steuer auf das Haus lässt sich dann bis zu zehn Jahre später zahlen, wenn Sie das Geld sonst nur durch einen Verkauf aufbringen könnten. Bei einer Erbschaft fallen dafür keine Zinsen an. Verkaufen Sie das Haus, endet die Stundung." }
    ],
    quellen: [bgb(2040, "Erben verfügen nur gemeinsam"), bgb(2038, "Gemeinsame Verwaltung und Maßnahmen zum Erhalt"), bgb(2033, "Verkauf eines Erbteils"), bgb(2034, "Vorkaufsrecht der Miterben"), bgb(2042, "Auseinandersetzung der Erbengemeinschaft"), bgb(2259, "Testament beim Nachlassgericht abliefern"), ge("gbo", 35, "Nachweis der Erbfolge im Grundbuch: § 35 GBO"), ge("gbo", 40, "Verkauf ohne vorherige Eintragung der Erben: § 40 GBO"), { text: "Keine Gebühr für die Eintragung der Erben innerhalb von zwei Jahren: GNotKG, Kostenverzeichnis Nr. 14110", url: "https://www.gesetze-im-internet.de/gnotkg/anlage_1.html", stand: STAND }, ge("erbstg_1974", 16, "Freibeträge: § 16 ErbStG"), ge("erbstg_1974", 13, "Selbst bewohntes Familienheim: § 13 ErbStG"), ge("erbstg_1974", 28, "Stundung der Steuer: § 28 ErbStG"), ge("erbstg_1974", 30, "Anzeige beim Finanzamt: § 30 ErbStG"), spek, teilung],
    weiter: ["im-alter", "oder-vermieten"]
  },
  {
    slug: "scheidung", kurzname: "Haus verkaufen bei Scheidung", person: "lennart", ziel: "Verkauf bei Trennung oder Scheidung",
    title: "Haus verkaufen bei Scheidung: Ihre Möglichkeiten",
    description: "Haus bei Trennung oder Scheidung: gemeinsam verkaufen, auszahlen oder behalten und vermieten. Mit Rechenbeispiel zur Auszahlung bei laufendem Kredit.",
    h1: "Haus verkaufen bei Scheidung",
    erster: "Gehört das Haus beiden, können Sie es nur gemeinsam verkaufen. Den Erlös teilen Sie danach so, wie es im Grundbuch steht oder wie Sie es vereinbaren. Können Sie sich nicht einigen, droht eine Teilungsversteigerung und dabei kommt oft weniger heraus als bei einem freien Verkauf.",
    kurz: [
      "Sie haben drei Wege: gemeinsam verkaufen, einer übernimmt das Haus oder Sie behalten es zusammen und vermieten.",
      "Der Kreditvertrag endet nicht mit der Trennung. Wer unterschrieben hat, haftet weiter, bis die Bank ihn entlässt.",
      "Ein Verkauf ist schon während der Trennung möglich. Sie müssen nicht auf die Scheidung warten."
    ],
    schritte: [
      { t: "Eigentum klären", wer: "Sie", s: "Sie sehen im Grundbuch nach, wem welcher Anteil gehört. Der Kreditvertrag sagt darüber nichts aus." },
      { t: "Wert ermitteln", wer: "F&G", s: "Wir bewerten das Haus kostenlos und geben beiden dasselbe Ergebnis." },
      { t: "Restschuld erfragen", wer: "Ihre Bank", s: "Die Bank nennt die Restschuld und eine mögliche Entschädigung für die vorzeitige Rückzahlung." },
      { t: "Weg festlegen", wer: "Sie beide", s: "Sie entscheiden sich für Verkauf, Übernahme oder Vermietung und halten das schriftlich fest, am besten mit anwaltlichem Rat." },
      { t: "Verkaufen oder übertragen", wer: "F&G und Notar", s: "Beim Verkauf suchen wir den Käufer. Übernimmt einer das Haus, beurkundet der Notar die Übertragung des Anteils." },
      { t: "Kredit ablösen", wer: "Bank und Notar", s: "Aus dem Kaufpreis geht zuerst die Restschuld an die Bank. Den Rest erhalten Sie nach Ihren Anteilen." }
    ],
    abschnitte: [
      { h2: "Drei Wege im Vergleich", html: tabelle("Verkaufen, übernehmen oder behalten", ["Weg", "Passt, wenn", "Darauf achten"], [
        ["Gemeinsam verkaufen", "beide neu anfangen möchten oder keiner das Haus allein bezahlen kann", "Mindestpreis, Zeitplan und Ansprechpartner vorab festlegen"],
        ["Einer übernimmt", "einer bleiben möchte und die Bank die Finanzierung mitträgt", "Auszahlung, Kredit und Grundbuch gleichzeitig regeln"],
        ["Behalten und vermieten", "der Verkauf gerade ungünstig ist und beide weiter zusammen entscheiden können", "Miete, Reparaturen und späteren Verkauf schriftlich regeln"]
      ], true) + "<p>Beim dritten Weg bleiben Sie gemeinsam Eigentümer und Vermieter. Jeder Mietvertrag und jede größere Reparatur braucht also weiter eine Absprache. Ob sich das rechnet, zeigt der Vergleich auf der Seite <a href=\"/verkaufen/oder-vermieten/\">Verkaufen oder vermieten</a>.</p>" },
      { h2: "Beispiel: Einer zahlt den anderen aus", html: "<p>Angenommen, das Haus ist 500.000 € wert, beiden gehört je die Hälfte und es läuft noch ein Kredit von 180.000 €.</p>" + tabelle("Auszahlung bei laufendem Kredit", ["Schritt", "Rechnung", "Betrag"], [
        ["Wert nach Abzug des Kredits", "500.000 € − 180.000 €", "320.000 €"],
        ["Anteil für jeden", "320.000 € ÷ 2", "160.000 €"],
        ["Auszahlung an den anderen", "", "160.000 €"],
        ["Übernommener Kredit", "", "180.000 €"],
        ["Finanzierungsbedarf ohne eigenes Geld", "160.000 € + 180.000 €", "340.000 €"]
      ]) + "<p>Wer das Haus übernimmt, braucht also eine Finanzierung über 340.000 € oder entsprechend viel eigenes Geld. Dazu kommen Kosten für Notar und Grundbuch. Der andere sollte seinen Anteil erst übertragen, wenn die Zahlung gesichert ist und die Bank ihn aus dem Kredit entlässt. Eine Absprache nur zwischen Ihnen beiden ändert an der Haftung gegenüber der Bank nichts.</p>" },
      { h2: "Wenn nur einer im Grundbuch steht", html: "<p>Steht nur einer im Grundbuch, gehört ihm das Haus auch allein. Leben Sie im gesetzlichen Güterstand und ist das Haus nahezu das ganze Vermögen, braucht er für den Verkauf trotzdem die Zustimmung des anderen. Der Wertzuwachs während der Ehe kann außerdem beim Zugewinnausgleich zählen. Das berechnen Anwälte, nicht der Makler.</p>" },
      { h2: "Teilungsversteigerung und Steuern", html: "<p>Jeder Miteigentümer kann verlangen, dass die Gemeinschaft aufgehoben wird. Bei einem Haus geschieht das durch eine <a href=\"/lexikon/zwangsversteigerung/\">Teilungsversteigerung</a> beim Amtsgericht. Das Gericht kann das Verfahren für höchstens sechs Monate einstellen und das einmal wiederholen. Geht es um das Wohl eines gemeinsamen Kindes, sind insgesamt bis zu fünf Jahre möglich.</p><p>Überträgt einer seinen Anteil auf den anderen, fällt unter Ehepartnern keine Grunderwerbsteuer an. Nach der Scheidung gilt das auch, wenn die Übertragung zur Aufteilung des Vermögens gehört. Bei der Einkommensteuer kann es anders aussehen: Der Bundesfinanzhof hat 2023 entschieden, dass der Verkauf des halben Hauses an den früheren Ehepartner steuerpflichtig sein kann, wenn der Kauf weniger als zehn Jahre zurückliegt und der Verkäufer schon ausgezogen ist. Lassen Sie das vor dem Notartermin von einem Steuerberater prüfen.</p>" }
    ],
    unterlagen: ["Aktueller Grundbuchauszug", "Kreditvertrag und Bestätigung der Restschuld", "Baupläne, Wohnflächenberechnung und Flurkarte", "Energieausweis", "Rechnungen über Modernisierungen", "Ehevertrag oder Vereinbarung über die Scheidungsfolgen, falls vorhanden", "Ausweise beider Eigentümer"],
    begleiten: ["Lennart Geserich ist für beide Seiten derselbe Ansprechpartner. Beide bekommen dieselben Informationen, dieselbe Bewertung und denselben Stand zu Interessenten und Angeboten. Auf Wunsch sprechen wir mit jedem einzeln.", "Möchte einer das Haus übernehmen, prüft Timon Fischer, welche Banken die Finanzierung tragen. " + provisionWohnen + " Rechtsberatung geben wir nicht, dafür arbeiten Sie mit Ihren Anwälten und dem Notar."],
    faq: [
      { q: "Sollte man das Haus vor oder nach der Scheidung verkaufen?", a: "Beides ist möglich. Ein Verkauf während der Trennung beendet die laufenden Kosten früher und schafft klare Zahlen für die Vereinbarung. Wenn Kinder noch im Haus wohnen oder die Preisvorstellungen weit auseinanderliegen, kann mehr Zeit sinnvoll sein." },
      { q: "Was gilt, wenn einer das Haus nicht verkaufen will?", a: "Ein freier Verkauf geht nur mit beiden Unterschriften. Bleibt es beim Nein, kann der andere eine Teilungsversteigerung beantragen. Vorher lohnt sich ein Gespräch über eine Übernahme, denn dabei bestimmen Sie Preis und Zeitpunkt selbst." },
      { q: "Kann ich nur meine Haushälfte verkaufen?", a: "Rechtlich ja, jeder Miteigentümer darf über seinen Anteil verfügen. Außenstehende kaufen einen halben Anteil an einem bewohnten Haus aber selten und wenn, dann mit deutlichem Abschlag. In der Praxis übernimmt meist der andere Miteigentümer." },
      { q: "Wer zahlt den Kredit während der Trennung?", a: "Gegenüber der Bank haften beide, wenn beide den Vertrag unterschrieben haben. Untereinander tragen Sie die Raten zu gleichen Teilen, solange nichts anderes vereinbart ist. Regeln Sie früh, wer zahlt und wie das später angerechnet wird." }
    ],
    quellen: [bgb(749, "Aufhebung der Gemeinschaft"), bgb(753, "Teilung durch Versteigerung"), teilung, bgb(1365, "Zustimmung beim Verkauf des ganzen Vermögens"), bgb(1378, "Zugewinnausgleich"), bgb(426, "Ausgleich zwischen Gesamtschuldnern"), bgb(415, "Übernahme des Kredits nur mit der Bank"), ge("grestg_1983", 3, "Befreiung von der Grunderwerbsteuer: § 3 GrEStG"), spek, { text: "Verkauf des halben Hauses nach der Scheidung: Bundesfinanzhof, Urteil vom 14.02.2023, IX R 11/21", url: "https://www.bundesfinanzhof.de/de/presse/pressemeldungen/detail/veraeusserung-eines-einfamilienhauses-nach-ehescheidung", stand: STAND }],
    weiter: ["haus-mit-kredit", "oder-vermieten"]
  },
  {
    slug: "vermietete-wohnung", kurzname: "Vermietete Wohnung verkaufen", person: "lennart", ziel: "Vermietete Wohnung verkaufen", objektart: "wohnung", nutzung: "Vermietet",
    title: "Vermietete Wohnung verkaufen: Preis, Mieter, Ablauf",
    description: "Vermietete Wohnung verkaufen: wie Käufer den Preis aus der Miete ableiten, wann der Mieter ein Vorkaufsrecht hat und wie Besichtigungen ablaufen.",
    h1: "Vermietete Wohnung verkaufen",
    erster: "Eine vermietete Wohnung können Sie jederzeit verkaufen. Der Mietvertrag läuft mit dem neuen Eigentümer unverändert weiter. Wurde die Wohnung erst nach dem Einzug des Mieters in eine Eigentumswohnung umgewandelt, hat der Mieter in vielen Fällen ein Vorkaufsrecht.",
    kurz: [
      "Käufer sind vor allem Kapitalanleger. Sie achten auf die Rendite und auf den Preis je Quadratmeter, deshalb zählt der Mietvertrag so viel wie die Lage.",
      "Der Käufer übernimmt den Vertrag mit allen Rechten und Pflichten, auch die Kaution.",
      "Besteht ein Vorkaufsrecht, hat der Mieter zwei Monate Zeit, zu denselben Bedingungen selbst zu kaufen."
    ],
    schritte: [
      { t: "Unterlagen sammeln", wer: "Sie", s: "Sie suchen den Mietvertrag mit allen Nachträgen und Mieterhöhungen heraus. Die Unterlagen der Eigentümergemeinschaft gibt es bei der Hausverwaltung." },
      { t: "Preis ermitteln", wer: "F&G", s: "Wir leiten den Preis aus Miete, Quadratmeterpreis, Lage, Zustand und Vergleichsverkäufen ab." },
      { t: "Vorkaufsrecht prüfen", wer: "F&G und Notar", s: "Wir vergleichen das Datum der Aufteilung mit dem Einzug des Mieters. Die rechtliche Prüfung übernimmt der Notar." },
      { t: "Mieter informieren", wer: "Sie oder F&G", s: "Der Mieter erfährt früh, dass verkauft wird und dass sein Vertrag weiter gilt." },
      { t: "Käufer ansprechen", wer: "F&G", s: "Wir sprechen gezielt Anleger an und prüfen ihre Finanzierung, bevor der Vertrag in Auftrag geht." },
      { t: "Beurkunden", wer: "Notar", s: "Der Notar beurkundet den Vertrag und teilt dem Mieter den Inhalt mit, falls ein Vorkaufsrecht besteht." },
      { t: "Übergeben", wer: "Sie und der Käufer", s: "Sie rechnen Miete, Hausgeld und Kaution zum Stichtag ab und nennen dem Mieter die neue Bankverbindung." }
    ],
    abschnitte: [
      { h2: "Wie Käufer den Preis berechnen", html: "<p>Anleger vergleichen den Kaufpreis mit der <a href=\"/lexikon/jahresnettokaltmiete/\">Nettokaltmiete eines Jahres</a>. Das Ergebnis heißt <a href=\"/lexikon/kaufpreisfaktor/\">Kaufpreisfaktor</a>. Ein Beispiel mit angenommenen Zahlen: Eine Wohnung mit 62 m² bringt 650 € Kaltmiete im Monat, also 7.800 € im Jahr.</p>" + tabelle("Dieselbe Wohnung, drei Faktoren", ["Kaufpreisfaktor", "Kaufpreis", "Bruttorendite"], [["22", "171.600 €", "4,55 %"], ["25", "195.000 €", "4,00 %"], ["28", "218.400 €", "3,57 %"]]) + "<p>Zwischen dem niedrigsten und dem höchsten Faktor liegen hier 46.800 €. Welcher Faktor passt, hängt von Lage, Zustand, Energiekennwert und vom Mietvertrag ab. Liegt die Miete deutlich unter dem Mietspiegel, sehen manche Käufer Spielraum. Liegt sie darüber, rechnen sie vorsichtiger.</p><p>Dazu kommen Kosten, die Sie nicht auf den Mieter umlegen können, etwa Verwaltung und Rücklage. Käufer ziehen sie von der Miete ab. Halten Sie deshalb die letzte Abrechnung und den Wirtschaftsplan bereit.</p><h3>Rendite und Quadratmeterpreis zählen zusammen</h3><p>Viele Anleger schauen neben der Rendite auf den Preis je Quadratmeter. Ein Beispiel mit angenommenen Zahlen: Eine vermietete Wohnung in Kreuzberg mit 60\u00a0m² kostet 150.000\u00a0€, also 2.500\u00a0€ je\u00a0m². Bei 375\u00a0€ Kaltmiete im Monat ergibt das nur 3\u00a0Prozent Rendite. Käufer finden sich trotzdem, weil der Quadratmeterpreis sehr niedrig ist.</p><h3>Frisch aufgeteilte Häuser</h3><p>Wurde das Haus erst in Eigentumswohnungen aufgeteilt, als der Mieter schon dort wohnte, ist er besonders geschützt. In Berlin kann ein Käufer dann <a href=\"#mieter\">zehn Jahre lang</a> nicht wegen Eigenbedarfs kündigen, gerechnet ab dem ersten Verkauf nach der Aufteilung. Solche Wohnungen kommen deshalb vor allem für Anleger infrage. Das gehört von Anfang an in die Preisberechnung.</p>" },
      { id: "mieter", h2: "Was für den Mieter gilt", html: "<p>Der Käufer tritt an Ihre Stelle als Vermieter. Miete, Laufzeit und Absprachen bleiben, wie sie sind. Der Verkauf allein ist kein Kündigungsgrund.</p><p>Ein <strong>Vorkaufsrecht</strong> hat der Mieter, wenn die Wohnung erst nach dem Einzug in Wohnungseigentum umgewandelt wurde oder werden soll und nun an einen Dritten verkauft wird. Verkaufen Sie an Familienangehörige oder an Personen aus Ihrem Haushalt, gilt es nicht. Der Mieter erhält den Inhalt des Kaufvertrags und wird über sein Recht informiert. Danach hat er zwei Monate Zeit, sich schriftlich zu erklären.</p><p>Nach einer solchen Umwandlung gilt außerdem eine Sperrfrist, bevor ein Käufer wegen Eigenbedarfs kündigen kann. Sie beträgt mindestens drei Jahre ab dem ersten Verkauf. In ganz Berlin sind es zehn Jahre. Für andere Orte fragen Sie bei der Gemeinde nach, die Länder können die Frist per Verordnung verlängern.</p>" },
      { h2: "Besichtigungen mit Mieter", html: "<p>Eine bewohnte Wohnung zeigt man anders als eine leere. Mit diesen Punkten bleibt es für alle ruhig:</p><ul><li>Termine früh ankündigen und mit dem Mieter abstimmen</li><li>Mehrere Interessenten an einem Tag bündeln</li><li>Vorab nur Käufer einladen, die Unterlagen und Finanzierung geklärt haben</li><li>Fotos der bewohnten Räume nur mit Zustimmung des Mieters machen</li></ul><p>Fragen Sie den Mieter auch, ob er selbst kaufen möchte. Er kennt die Wohnung und ein Umzug entfällt.</p>" }
    ],
    unterlagen: ["Mietvertrag mit Nachträgen und allen Mieterhöhungen", "Nachweis über die Kaution", "Letzte Betriebskostenabrechnung für den Mieter", "Teilungserklärung mit Aufteilungsplan", "Hausgeldabrechnung und Wirtschaftsplan", "Protokolle der letzten drei Eigentümerversammlungen", "Energieausweis", "Aktueller Grundbuchauszug"],
    begleiten: ["Wir sprechen gezielt Anleger an, die eine vermietete Wohnung suchen. Weil wir selbst Finanzierungen vermitteln, erkennen wir früh, welcher Käufer den Preis auch bezahlen kann. Rund die Hälfte unserer Immobilien vermarkten wir diskret, also ohne Anzeige im Internet.", "Die Termine stimmen wir mit Ihrem Mieter ab und wir beantworten seine Fragen zum Verkauf. " + provisionWohnen],
    faq: [
      { q: "Wie viel weniger ist eine vermietete Wohnung wert?", a: "Einen festen Abschlag gibt es nicht. Entscheidend ist, wie weit die heutige Miete von dem abweicht, was eine freie Wohnung im Verkauf bringt. Eine gut vermietete Wohnung mit klarem Vertrag kann für Anleger interessanter sein als eine leere, die erst renoviert werden muss." },
      { q: "Kann der Käufer dem Mieter wegen Eigenbedarfs kündigen?", a: "Nur wenn die gesetzlichen Voraussetzungen vorliegen und keine Sperrfrist läuft. Nach einer Umwandlung sind es mindestens drei Jahre, in Berlin zehn. Wer die Wohnung selbst beziehen möchte, sollte das vor dem Kauf rechtlich prüfen lassen." },
      { q: "Ist der Verkauf einer vermieteten Wohnung steuerfrei?", a: "Liegen zwischen Kauf und Verkauf mehr als zehn Jahre, fällt auf den Gewinn aus dem Privatvermögen in der Regel keine Einkommensteuer an. Bei einem früheren Verkauf kann der Gewinn steuerpflichtig sein. Dabei zählen auch frühere Abschreibungen, deshalb gehört die Rechnung zum Steuerberater." },
      { q: "Muss der Mieter Besichtigungen erlauben?", a: "Bei einem konkreten Anlass wie einem Verkauf kann der Vermieter in der Regel Termine verlangen, muss sie aber ankündigen und auf den Mieter Rücksicht nehmen. Am besten legen Sie gemeinsam feste Zeiten fest. Bei Streit hilft ein Anwalt für Mietrecht." }
    ],
    quellen: [bgb(566, "Kauf bricht nicht Miete"), bgb("566a", "Kaution beim Verkauf"), bgb(577, "Vorkaufsrecht des Mieters"), bgb(469, "Frist für das Vorkaufsrecht"), bgb("577a", "Sperrfrist nach der Umwandlung"), bgb(573, "Kündigung durch den Vermieter"), { text: "Zehn Jahre Sperrfrist und Vorkaufsrecht in Berlin: Senatsverwaltung für Stadtentwicklung, Bauen und Wohnen", url: "https://www.berlin.de/sen/wohnen/wissen-fuer-mieter/berliner-mietratgeber/umwandlung/", stand: STAND }, spek],
    weiter: ["oder-vermieten", "haus-mit-kredit"]
  },
  {
    slug: "haus-mit-kredit", kurzname: "Haus mit laufendem Kredit verkaufen", person: "lennart", zweite: "timon", ziel: "Immobilie mit laufendem Kredit verkaufen", rechner: "verkaufserloes",
    title: "Haus mit laufendem Kredit verkaufen: So geht es",
    description: "Haus verkaufen, obwohl der Kredit noch läuft: wie die Bank abgelöst wird, wann eine Entschädigung anfällt und ob der Kredit mit umziehen kann.",
    h1: "Haus mit laufendem Kredit verkaufen",
    erster: "Ja, Sie können ein Haus verkaufen, auf dem noch ein Kredit liegt. Die Restschuld wird aus dem Kaufpreis bezahlt und die Bank gibt danach die Grundschuld frei. Läuft Ihre Zinsbindung noch, kann die Bank eine Vorfälligkeitsentschädigung verlangen.",
    kurz: [
      "Der Käufer zahlt den Teil für Ihre Restschuld meist direkt an Ihre Bank. Sie müssen nicht in Vorleistung gehen.",
      "Zehn Jahre nach der vollständigen Auszahlung können Sie mit einer Frist von sechs Monaten kündigen, ohne Entschädigung.",
      "Kaufen Sie gleich wieder, kann der Kredit in manchen Fällen auf die neue Immobilie übergehen. Darüber entscheidet Ihre Bank."
    ],
    schritte: [
      { t: "Kreditvertrag prüfen", wer: "Sie und Timon Fischer", s: "Wir sehen nach, wann das Darlehen vollständig ausgezahlt wurde, wie lange der Zins fest ist und ob Sondertilgungen möglich sind." },
      { t: "Betrag erfragen", wer: "Ihre Bank", s: "Die Bank nennt die Restschuld zum geplanten Termin und berechnet eine mögliche Entschädigung." },
      { t: "Wert ermitteln", wer: "Lennart Geserich", s: "Mit dem realistischen Verkaufspreis steht fest, was nach der Ablösung übrig bleibt." },
      { t: "Käufer finden", wer: "F&G", s: "Wir vermarkten das Haus und prüfen die Finanzierung des Käufers." },
      { t: "Vertrag beurkunden", wer: "Notar", s: "Der Notar fordert bei Ihrer Bank die Löschungsbewilligung an und bestätigt dem Käufer, wann er zahlen soll." },
      { t: "Ablösen und löschen", wer: "Käufer, Bank und Notar", s: "Die Restschuld geht an die Bank, der übrige Kaufpreis an Sie. Danach lässt der Notar die Grundschuld im Grundbuch löschen." }
    ],
    vorRechner: { h2: "Was nach dem Verkauf übrig bleibt", text: "Tragen Sie Ihre Zahlen ein. Den Betrag für die Vorfälligkeitsentschädigung nennt Ihnen die Bank, bis dahin rechnen Sie mit einer Schätzung." },
    abschnitte: [
      { h2: "Haus noch nicht abbezahlt: Was heißt das für den Verkauf?", html: "<p>Sie müssen den Kredit nicht vorher zurückzahlen. Entscheidend ist, dass der Kaufpreis für Restschuld und Kosten reicht. Ein Beispiel mit angenommenen Zahlen:</p>" + tabelle("Verkauf eines Hauses, das noch nicht abbezahlt ist", ["Posten", "Betrag"], [["Kaufpreis", "450.000 €"], ["Restschuld bei der Bank", "180.000 €"], [`Provision des Verkäufers, ${zb.provision} Prozent`, (450000 * prov / 100).toLocaleString("de-DE") + "\u00a0€"], ["Bleibt vor einer möglichen Entschädigung und den Gebühren für die Löschung", (270000 - 450000 * prov / 100).toLocaleString("de-DE") + "\u00a0€"]]) + "<p>Die Restschuld sinkt mit jeder Rate. Lassen Sie sich den Betrag deshalb für den Monat nennen, in dem der Kaufpreis voraussichtlich fließt.</p>" },
      { h2: "Wann die Bank eine Entschädigung verlangen kann", html: tabelle("Kredit beim Verkauf zurückzahlen", ["Ihre Lage", "Was gilt"], [
        ["Variabler Zins", "Kündigung mit einer Frist von drei Monaten, ohne Entschädigung"],
        ["Zinsbindung läuft, Auszahlung vor weniger als zehn Jahren", "Rückzahlung beim Verkauf möglich, die Bank kann eine <a href=\"/lexikon/vorfaelligkeitsentschaedigung/\">Vorfälligkeitsentschädigung</a> verlangen"],
        ["Zinsbindung läuft, vollständige Auszahlung vor mehr als zehn Jahren", "Kündigung mit einer Frist von sechs Monaten, ohne Entschädigung"],
        ["Zinsbindung endet bald", "Zum Ende der Bindung ohne Entschädigung, der Verkaufstermin lässt sich oft darauf abstimmen"],
        ["Zinsbindung abgelaufen, keine neue vereinbart", "Der Kredit läuft meist mit variablem Zins weiter, Rückzahlung ohne Entschädigung"]
      ], true) + "<p>Sie müssen den Verkauf nicht genau auf das Ende der Zinsbindung legen. Vereinbaren Sie danach keinen neuen festen Zins, läuft der Kredit meist mit variablem Zins weiter. Dann verkaufen Sie ein oder zwei Monate später in Ruhe und zahlen ohne Vorfälligkeitsentschädigung zurück. Der variable Zins ist oft höher, bei so kurzer Zeit fällt das aber wenig ins Gewicht. Unterschreiben Sie in dieser Zeit kein neues Zinsangebot Ihrer Bank und lassen Sie Timon Fischer vorher in den Vertrag schauen, denn nicht jeder Kredit läuft automatisch weiter.</p><p>Ein Beispiel für die Frist: Ihr Darlehen wurde am 1. März 2017 vollständig ausgezahlt. Ab dem 1. März 2027 dürfen Sie kündigen und nach sechs Monaten, also Anfang September 2027, ohne Entschädigung zurückzahlen. Haben Sie zwischendurch eine neue Zinsbindung vereinbart, zählen die zehn Jahre ab dieser Vereinbarung.</p><p>Die Bank darf nur einen angemessenen Ersatz für ihren Schaden verlangen. Fehlen im Kreditvertrag wichtige Angaben zur Laufzeit, zum Kündigungsrecht oder zur Berechnung, kann der Anspruch ganz entfallen. Bei hohen Beträgen lohnt sich eine Prüfung, zum Beispiel durch eine Verbraucherzentrale.</p>" },
      { h2: "Den Kredit zum nächsten Haus mitnehmen", html: "<p>Kaufen Sie zeitnah eine neue Immobilie, können Sie Ihre Bank um einen Pfandtausch bitten. Die Grundschuld wird dann auf dem neuen Haus eingetragen und der Vertrag läuft mit seinem alten Zins weiter. Das ist vor allem interessant, wenn Ihr heutiger Zins niedriger ist als der aktuelle.</p><p>Ob die Bank zustimmen muss, hängt vom Einzelfall ab. Sie prüft Wert und Lage des neuen Hauses und kann Gebühren verlangen. Außerdem müssen die Termine zusammenpassen. Timon Fischer vergleicht für Sie, was günstiger ist: mitnehmen oder ablösen und <a href=\"/finanzierungsberatung\">neu finanzieren</a>.</p>" },
      { h2: "Wenn der Kaufpreis den Kredit nicht deckt", html: "<p>Reicht der Verkaufspreis nicht für Restschuld und Kosten, gibt die Bank die <a href=\"/lexikon/grundschuld/\">Grundschuld</a> nicht ohne Weiteres frei. Sprechen Sie dann mit der Bank, bevor das Haus angeboten wird. Möglich sind eigenes Geld, eine andere Sicherheit oder eine Vereinbarung über den Rest. Wer früh fragt, behält mehr Auswahl als jemand, der schon einen Käufer hat.</p>" }
    ],
    unterlagen: ["Kreditvertrag mit allen Änderungen und Zinsvereinbarungen", "Letzter Jahreskontoauszug des Darlehens", "Schreiben der Bank mit Restschuld und Entschädigung zum Termin", "Aktueller Grundbuchauszug mit eingetragenen Grundschulden", "Grundschuldbrief im Original, falls es einen gibt", "Baupläne, Wohnflächenberechnung und Flurkarte", "Energieausweis"],
    begleiten: ["Verkauf und Finanzierung liegen bei uns in einem Haus. Lennart Geserich kümmert sich um Bewertung, Vermarktung und Käufer. Timon Fischer liest den Kreditvertrag, stellt die Fragen an Ihre Bank zusammen und plant, wie viel Geld für den nächsten Kauf bleibt.", "Das erste Gespräch zur Finanzierung kostet nichts. " + provisionWohnen],
    faq: [
      { q: "Fällt die Vorfälligkeitsentschädigung weg, wenn die Zinsen gestiegen sind?", a: "Sie kann deutlich kleiner ausfallen oder ganz wegfallen, wenn der heutige Zins über Ihrem Vertragszins liegt. Die Bank legt Ihr Geld dann zu besseren Bedingungen wieder an. Den Betrag nennt Ihnen die Bank." },
      { q: "Kann ich ein Haus mit KfW-Kredit verkaufen?", a: "Ja. Auch ein KfW-Kredit wird beim Verkauf aus dem Kaufpreis zurückgezahlt oder mit Zustimmung übernommen. Die Bedingungen stehen im jeweiligen Vertrag, Ansprechpartner ist die Bank, über die der Kredit läuft." },
      { q: "Kann der Käufer meinen Kredit übernehmen?", a: "Nur wenn Ihre Bank zustimmt. Sie prüft den Käufer dann wie bei einem neuen Kredit. In der Praxis nimmt der Käufer meistens ein eigenes Darlehen auf und Ihres wird abgelöst." },
      { q: "Wer bezahlt die Löschung der Grundschuld?", a: "In der Regel der Verkäufer. Es fallen Gebühren beim Notar und beim Grundbuchamt an, die von der Höhe der Grundschuld abhängen. Sie wird nicht von allein gelöscht, auch wenn der Kredit schon bezahlt ist." },
      { q: "Muss ich die Bank vor dem Verkauf fragen?", a: "Eine Erlaubnis zum Verkauf brauchen Sie nicht. Sie sollten aber früh nach Restschuld, Entschädigung und Fristen fragen, damit der Preis und der Zeitplan passen." }
    ],
    quellen: [bgb(489, "Kündigung nach zehn Jahren und bei variablem Zins"), bgb(490, "Vorzeitige Kündigung beim Verkauf"), { ...bgb(500, "Vorzeitige Rückzahlung"), stand: "2026-12-30" }, bgb(502, "Höhe und Ausschluss der Entschädigung"), bgb(415, "Übernahme des Kredits nur mit der Bank"), notarGrundschuld, glossar, { text: "Gebühren für die Löschung: GNotKG, Kostenverzeichnis Nr. 14140", url: "https://www.gesetze-im-internet.de/gnotkg/anlage_1.html", stand: STAND }],
    weiter: ["scheidung", "im-alter"]
  },
  {
    slug: "im-alter", kurzname: "Haus im Alter verkaufen", person: "lennart", ziel: "Haus im Alter verkaufen",
    title: "Haus verkaufen und wohnen bleiben: Wege im Vergleich",
    description: "Haus im Alter verkaufen: ausziehen oder wohnen bleiben. Wohnrecht, Nießbrauch, Teilverkauf und Rückmietung im Vergleich, mit Kosten und Unterlagen.",
    h1: "Haus verkaufen und wohnen bleiben oder umziehen",
    erster: "Sie können Ihr Haus verkaufen und ausziehen oder verkaufen und darin wohnen bleiben. Bleiben Sie wohnen, wird das als Wohnrecht oder Nießbrauch ins Grundbuch eingetragen. Der Käufer zahlt dann weniger, weil er das Haus erst später nutzen kann.",
    kurz: [
      "Wer auszieht, erzielt meist den höheren Preis und kann das Geld für die nächste Wohnung oder die Pflege einsetzen.",
      "Beim Wohnrecht dürfen Sie selbst wohnen. Beim Nießbrauch dürfen Sie das Haus auch vermieten.",
      "Ein Teilverkauf bringt schnell Geld, kostet danach aber jeden Monat ein Entgelt und beim späteren Verkauf weitere Gebühren."
    ],
    schritte: [
      { t: "In Ruhe überlegen", wer: "Sie und Ihre Familie", s: "Sie klären, ob Sie umziehen möchten, wohin und bis wann. Angehörige sind bei jedem Gespräch willkommen." },
      { t: "Wert ermitteln", wer: "F&G", s: "Wir bewerten das Haus kostenlos, auf Wunsch einmal frei und einmal mit Wohnrecht." },
      { t: "Zahlen vergleichen", wer: "F&G und Sie", s: "Wir stellen Erlös, laufende Kosten und Miete am neuen Ort nebeneinander." },
      { t: "Unterlagen zusammentragen", wer: "F&G und Sie", s: "Was fehlt, fordern wir mit Ihrer Vollmacht bei Ämtern an." },
      { t: "Käufer finden", wer: "F&G", s: "Wir sagen Interessenten von Anfang an, wann das Haus frei wird oder welches Recht bestehen bleibt." },
      { t: "Vertrag beurkunden", wer: "Notar", s: "Der Notar beurkundet den Verkauf und lässt Wohnrecht oder Nießbrauch ins Grundbuch eintragen." },
      { t: "Umziehen oder bleiben", wer: "Sie", s: "Der Übergabetermin steht im Vertrag. Er kann auch mehrere Monate nach dem Notartermin liegen." }
    ],
    abschnitte: [
      { h2: "Wohnrecht, Nießbrauch, Teilverkauf und Rückmietung im Vergleich", html: tabelle("Verkaufen und wohnen bleiben", ["Frage", "Wohnrecht", "Nießbrauch", "Teilverkauf", "Verkauf mit Rückmietung"], [
        ["Wer zahlt Reparaturen?", "Sie die gewöhnliche Unterhaltung, größere Arbeiten der Eigentümer, wenn der Vertrag nichts anderes sagt", "Sie die gewöhnliche Unterhaltung und die laufenden Lasten wie Grundsteuer, größere Arbeiten der Eigentümer", "Laut Verbraucherzentrale oft vollständig Sie", "Der neue Eigentümer, kleine Reparaturen je nach Mietvertrag"],
        ["Wer darf vermieten?", "Niemand ohne Erlaubnis, das Recht gilt für Sie, Ihre Familie und Pflegepersonen", "Sie, die Miete steht Ihnen zu", "Das regelt der Vertrag mit dem Anbieter", "Der neue Eigentümer, Sie sind Mieter und brauchen für eine Untervermietung seine Erlaubnis"],
        ["Was gilt beim Auszug?", "Das Recht bleibt eingetragen, bringt Ihnen ohne Erlaubnis zur Vermietung aber kein Geld", "Sie können vermieten und die Miete behalten", "Meist wird das ganze Haus verkauft, dafür fallen weitere Gebühren an", "Sie kündigen den Mietvertrag wie jeder Mieter"],
        ["Wann endet es?", "Mit dem Tod oder wenn Sie der Löschung zustimmen", "Mit dem Tod oder wenn Sie der Löschung zustimmen", "Mit dem Verkauf oder nach den Regeln im Vertrag", "Mit der Kündigung. Schutz gibt nur der Mietvertrag"]
      ], true) + "<p>Beim Verkauf mit Rückmietung verkaufen Sie das ganze Haus und bleiben als Mieter wohnen. Der Preis ist meist höher als mit einem eingetragenen Recht, dafür zahlen Sie jeden Monat Miete. Die Verbraucherzentrale rät, die ordentliche Kündigung und die Kündigung wegen Eigenbedarf im Vertrag auszuschließen und Mieterhöhungen für mehrere Jahre zu begrenzen.</p><p>Mehr zu den Begriffen steht im Lexikon unter <a href=\"/lexikon/wohnrecht/\">Wohnrecht</a> und <a href=\"/lexikon/niessbrauch/\">Nießbrauch</a>. Achten Sie darauf, dass Ihr Recht im Grundbuch vor den Grundschulden des Käufers steht. Steht es dahinter, kann es bei einer Zwangsversteigerung erlöschen.</p>" },
      { h2: "Was ein Teilverkauf kostet", html: "<p>Beim Teilverkauf kauft ein Unternehmen einen Teil Ihres Hauses, oft bis zur Hälfte. Sie bleiben wohnen und zahlen für den verkauften Teil jeden Monat ein Nutzungsentgelt. Die Verbraucherzentrale rechnet das an einem Beispiel vor:</p>" + tabelle("Beispiel der Verbraucherzentrale, Stand Januar 2026", ["Posten", "Betrag"], [["Wert des Hauses", "500.000 €"], ["Verkaufter Anteil, 20 Prozent", "100.000 €"], ["Nutzungsentgelt, mindestens 4,99 Prozent im Jahr", "rund 416 € im Monat"], ["Summe nach zehn Jahren", "rund 50.000 €"], ["Gebühr beim späteren Gesamtverkauf", "rund 3,3 Prozent des Verkaufspreises"]]) + "<p>Einige Anbieter sichern sich zusätzlich einen Mindesterlös, auch wenn das Haus nicht mehr wert geworden ist. Die Verbraucherzentrale hält ein gewöhnliches Darlehen in vielen Fällen für günstiger. Lassen Sie ein Angebot dort oder von einem Anwalt prüfen, bevor Sie unterschreiben.</p>" },
      { h2: "Verkaufen und umziehen", html: "<p>Der Umzug lässt sich entspannter planen, wenn die neue Wohnung vor dem Verkauf feststeht. Falls das nicht geht, vereinbaren wir mit dem Käufer eine spätere Übergabe. Dann haben Sie nach dem Notartermin noch Zeit und der Käufer weiß, woran er ist.</p><p>Möchten Sie statt zu kaufen lieber mieten, rechnen Sie den Erlös auf die Jahre um. Bei einem Erlös von 420.000 € und einer Miete von 1.400 € im Monat reicht das Geld rechnerisch für 25 Jahre Miete, Zinsen und Mieterhöhungen nicht mitgerechnet.</p><p>Verkauft jemand mit einer Vorsorgevollmacht für Sie, muss diese für das Grundbuch öffentlich beglaubigt oder notariell beurkundet sein. Kümmern Sie sich darum, solange Sie selbst entscheiden können.</p>" }
    ],
    unterlagen: ["Aktueller Grundbuchauszug", "Baupläne, Wohnflächenberechnung und Flurkarte", "Energieausweis", "Rechnungen über Heizung, Dach, Fenster und Bad", "Kreditverträge, falls noch ein Darlehen läuft", "Vorsorgevollmacht, falls Angehörige für Sie handeln", "Ausweis"],
    begleiten: ["Lennart Geserich kommt auf Wunsch zu Ihnen nach Hause. Kinder, Freunde oder andere Vertraute sind bei jedem Termin willkommen und bekommen auf Wunsch dieselben Unterlagen. Wir erklären jeden Schritt so lange, bis er klar ist und Sie entscheiden ohne Zeitdruck.", "Brauchen Sie Handwerker oder einen Gutachter, nennen wir Ihnen kostenlos Kontakte. " + provisionWohnen],
    faq: [
      { q: "Kann ich mein Haus verkaufen und trotzdem wohnen bleiben?", a: "Ja, mit einem Wohnrecht oder einem Nießbrauch im Grundbuch. Möglich ist auch, dass Sie das Haus verkaufen und danach zur Miete darin wohnen. Dann gelten die normalen Regeln für Mietverträge und der Schutz ist nicht derselbe wie bei einem eingetragenen Recht." },
      { q: "Wie wird ein Wohnrecht berechnet?", a: "Ausgangspunkt sind die ortsübliche Miete für ein Jahr und die statistische Lebenserwartung. Für die Steuer gibt es dazu amtliche Vervielfältiger. Am Markt zählt außerdem, wie viele Käufer bereit sind, so lange auf das Haus zu warten." },
      { q: "Welche Nachteile hat ein Wohnrecht?", a: "Der Verkaufspreis ist niedriger und es gibt weniger Käufer. Ziehen Sie später aus, dürfen Sie die Räume ohne Erlaubnis nicht vermieten. Deshalb sollte im Vertrag stehen, was bei einem Umzug ins Pflegeheim gilt." },
      { q: "Muss ich mein Haus verkaufen, wenn ich ins Pflegeheim ziehe?", a: "Nicht automatisch. Ob das Haus für die Kosten eingesetzt werden muss, hängt unter anderem davon ab, ob Ihr Ehepartner noch darin wohnt. Auskunft geben das Sozialamt und die Pflegestützpunkte. Mit einer Vermietung lassen sich die Kosten manchmal ebenfalls decken." }
    ],
    quellen: [{ text: "Verkauf und Rückmietung der eigenen Immobilie: Verbraucherzentrale", url: "https://www.verbraucherzentrale.de/wissen/geld-versicherungen/altersvorsorge/verkauf-und-rueckmietung-der-eigenen-immobilie-104285", stand: "2026-12-28" }, bgb(540, "Untervermietung nur mit Erlaubnis"), bgb(1093, "Wohnrecht"), bgb(1092, "Überlassung an andere"), bgb(1030, "Nießbrauch"), bgb(1041, "Gewöhnliche Unterhaltung"), bgb(1047, "Laufende Lasten"), bgb(1059, "Ausübung durch andere, zum Beispiel Vermietung"), bgb(1061, "Ende mit dem Tod"), ge("zvg", 91, "Erlöschen von Rechten in der Zwangsversteigerung: § 91 ZVG"), ge("gbo", 29, "Form der Vollmacht für das Grundbuch: § 29 GBO"), ge("bewg", 14, "Amtliche Vervielfältiger nach Lebenserwartung: § 14 BewG"), { text: "Kosten eines Teilverkaufs: Verbraucherzentrale, Stand 19. Januar 2026", url: "https://www.verbraucherzentrale.de/wissen/geld-versicherungen/bau-und-immobilienfinanzierung/teilverkauf-der-eigenen-immobilie-was-sind-die-haken-der-angebote-48054", stand: STAND }],
    weiter: ["geerbte-immobilie", "oder-vermieten"]
  },
  {
    slug: "grundstueck", kurzname: "Grundstück verkaufen", person: "lennart", ziel: "Grundstück verkaufen", objektart: "grundstueck",
    title: "Grundstück verkaufen in Berlin und Brandenburg",
    description: "Grundstück in Berlin oder Brandenburg verkaufen: was gebaut werden darf, wie Sie den Bodenrichtwert lesen, was Sie das Bauamt fragen und was es kostet.",
    h1: "Grundstück verkaufen in Berlin und Brandenburg",
    erster: "Was ein Grundstück bringt, hängt vor allem davon ab, was darauf gebaut werden darf. Der Bodenrichtwert gibt eine erste Orientierung. Bebauungsplan, Erschließung, Zuschnitt und Altlasten können den Preis stark verändern.",
    kurz: [
      "Klären Sie vor dem Verkauf, was gebaut werden darf. Käufer stellen diese Frage zuerst.",
      "Ein Bauvorbescheid beantwortet einzelne Fragen verbindlich und nimmt Käufern Unsicherheit.",
      "Die Gemeinde kann ein Vorkaufsrecht haben. Der Notar fragt das nach der Beurkundung ab."
    ],
    schritte: [
      { t: "Bodenrichtwert nachsehen", wer: "Sie", s: "Mit Ihrer Adresse finden Sie den amtlichen Wert auf unserer Seite zum <a href=\"/bodenrichtwert/\">Bodenrichtwert</a>." },
      { t: "Baurecht klären", wer: "F&G und Bauamt", s: "Wir sehen im Bebauungsplan nach und stellen offene Fragen beim Bauamt." },
      { t: "Preis festlegen", wer: "F&G", s: "Wir vergleichen mit beurkundeten Verkäufen und rechnen Zuschnitt, Erschließung und Bebauung ein." },
      { t: "Käufer ansprechen", wer: "F&G", s: "Je nach Baurecht suchen wir private Bauherren, Bauträger oder Nachbarn." },
      { t: "Vertrag beurkunden", wer: "Notar", s: "Der Notar beurkundet den Kaufvertrag und fragt bei der Gemeinde nach dem Vorkaufsrecht." },
      { t: "Zahlen und umschreiben", wer: "Käufer und Notar", s: "Der Käufer zahlt nach der Mitteilung des Notars. Danach wird das Eigentum im Grundbuch umgeschrieben." }
    ],
    abschnitte: [
      { h2: "Vom Bodenrichtwert zum Preis", html: "<p>Der <a href=\"/lexikon/bodenrichtwert/\">Bodenrichtwert</a> ist ein Durchschnitt für eine Zone. Er gilt für ein typisches Grundstück dort und immer so, als wäre es unbebaut. Ein Beispiel mit angenommenen Zahlen zeigt, warum eine einfache Multiplikation oft zu viel ergibt:</p>" + tabelle("Beispiel: 800 m² in einer Zone mit 360 € je m²", ["Teil des Grundstücks", "Rechnung", "Betrag"], [["Alles als Bauland gerechnet", "800 m² × 360 €", "288.000 €"], ["Vorderer Teil, bebaubar", "600 m² × 360 €", "216.000 €"], ["Hinterer Teil, nur Garten", "200 m² × 40 €", "8.000 €"], ["Beide Teile zusammen", "216.000 € + 8.000 €", "224.000 €"]]) + "<p>Die Werte für Ihren Ort finden Sie hier: <a href=\"/bodenrichtwert/berlin/\">Berlin</a>, <a href=\"/bodenrichtwert/steglitz-zehlendorf/\">Steglitz-Zehlendorf</a>, <a href=\"/bodenrichtwert/falkensee/\">Falkensee</a>, <a href=\"/bodenrichtwert/teltow/\">Teltow</a>, <a href=\"/bodenrichtwert/bernau-bei-berlin/\">Bernau bei Berlin</a> und <a href=\"/bodenrichtwert/oranienburg/\">Oranienburg</a>.</p>" },
      { h2: "Bebaut oder unbebaut", html: tabelle("Was Käufer unterscheiden", ["Lage", "Was das heißt", "Folge für den Verkauf"], [
        ["Unbebaut mit Bebauungsplan", "Der Plan legt fest, was erlaubt ist", "Käufer können früh planen"],
        ["Unbebaut im Ort ohne Plan", "Ein Neubau muss sich in die Umgebung einfügen und die Erschließung muss gesichert sein", "Ein Vorbescheid schafft Klarheit"],
        ["Außerhalb des Ortes", "Bauen ist nur in Ausnahmen erlaubt", "Meist kein Preis wie für Bauland"],
        ["Bebaut mit altem Haus", "Käufer prüfen Umbau oder Abriss und ziehen Abrisskosten ab", "Erst Angebote einholen, dann über einen Abriss entscheiden"]
      ], true) + "<p>Reißen Sie ein altes Haus nicht vorschnell ab. Manche Käufer möchten es erhalten und an alten Gebäuden kann ein Bestandsschutz hängen, der nach dem Abriss verloren ist.</p>" },
      { h2: "Fragen an das Bauamt", html: "<ul><li>Gibt es einen Bebauungsplan und welche Art und Größe der Bebauung ist erlaubt?</li><li>Falls nein, was fügt sich nach Ansicht der Behörde in die Umgebung ein?</li><li>Darf das Grundstück geteilt oder in zweiter Reihe bebaut werden?</li><li>Sind Straße, Wasser, Abwasser und Strom vorhanden und bezahlt?</li><li>Gibt es Baulasten, Denkmalschutz oder geschützte Bäume?</li><li>Ist das Grundstück im Altlastenkataster verzeichnet?</li></ul><p>Einzelne Fragen können Sie mit einem Antrag auf Vorbescheid verbindlich klären lassen. Fragen Sie dabei auch, wie lange der Bescheid gilt. Zuständig ist in Brandenburg die untere Bauaufsichtsbehörde beim Landkreis oder bei der kreisfreien Stadt, in Berlin das Bezirksamt. Die Auskunft aus dem Bodenbelastungskataster gibt in Berlin das Umwelt- und Naturschutzamt des Bezirks. Planen Sie dafür etwa vier Wochen ein.</p>" },
      { h2: "Kosten, die Verkäufer oft übersehen", html: "<p>Für Straßen und Anschlüsse kann die Gemeinde Beiträge verlangen. Ist im Vertrag nichts anderes geregelt, trägt der Verkäufer die Beiträge für Arbeiten, die bis zum Vertragsschluss begonnen haben. Fragen Sie deshalb vorher nach offenen Bescheiden.</p><p>Die Provision zahlt bei Grundstücken in der Regel der Käufer. Einzelheiten stehen auf der Seite <a href=\"/maklerprovision/\">Maklerprovision</a>. Möchten Sie eine Fläche lieber verpachten als verkaufen, zum Beispiel an einen Betrieb, finden Sie mehr unter <a href=\"/gewerbeimmobilien/\">Gewerbeimmobilien</a>.</p>" }
    ],
    unterlagen: ["Aktueller Grundbuchauszug", "Flurkarte und, falls vorhanden, Vermessungsunterlagen", "Bebauungsplan oder schriftliche Auskunft des Bauamts", "Auszug aus dem Baulastenverzeichnis", "Auskunft zu Altlasten", "Bescheide über Erschließungsbeiträge", "Bei alten Gebäuden Baupläne und Baugenehmigung", "Pachtverträge, falls die Fläche genutzt wird"],
    begleiten: ["Wir prüfen Bodenrichtwert, Bebauungsplan und Vergleichsverkäufe und nennen Ihnen eine begründete Preisspanne. Die Anfragen bei Bauamt, Kataster und Grundbuch bereiten wir mit Ihnen vor.", "Danach sprechen wir gezielt die Käufer an, für die das Baurecht passt. Auch einen diskreten Verkauf ohne Anzeige können wir übernehmen. Ob die Finanzierung steht, prüfen wir, bevor der Notar den Vertrag entwirft."],
    faq: [
      { q: "Welche Steuern fallen beim Verkauf eines Grundstücks an?", a: "Liegen zwischen Kauf und Verkauf höchstens zehn Jahre, kann der Gewinn einkommensteuerpflichtig sein. Die Ausnahme für selbst bewohnte Häuser hilft bei einem unbebauten Grundstück nicht. Die Grunderwerbsteuer zahlt üblicherweise der Käufer. Bei mehreren Verkäufen in kurzer Zeit sollten Sie einen Steuerberater fragen." },
      { q: "Kann ich einen Teil des Grundstücks verkaufen und das Haus behalten?", a: "Ja, wenn der Teil bebaubar oder für den Nachbarn nützlich ist. Die Fläche wird vermessen und bekommt eine eigene Nummer im Kataster. Vorher klärt man, ob Abstände, Zufahrt und Leitungen für beide Teile noch passen." },
      { q: "Wie läuft der Verkauf eines Grundstücks ab?", a: "Zuerst klären Sie Baurecht und Belastungen, danach stehen Preis und Vermarktung an. Wie bei einem Haus beurkundet ein Notar den Vertrag. Wegen der Fragen an Behörden dauert die Vorbereitung oft länger als bei einer Wohnung." },
      { q: "Hat die Gemeinde ein Vorkaufsrecht?", a: "In bestimmten Gebieten ja, zum Beispiel in Sanierungsgebieten oder bei unbebauten Flächen, auf denen vor allem Wohnhäuser entstehen dürfen. Nach der Mitteilung des Kaufvertrags hat die Gemeinde drei Monate Zeit. In vielen Fällen bestätigt sie, dass sie nicht kauft." }
    ],
    quellen: [ge("bbaug", 196, "Bodenrichtwerte: § 196 BauGB"), ge("bbaug", 30, "Bauen mit Bebauungsplan: § 30 BauGB"), ge("bbaug", 34, "Bauen im Ort ohne Plan: § 34 BauGB"), ge("bbaug", 35, "Bauen im Außenbereich: § 35 BauGB"), ge("bbaug", 24, "Vorkaufsrecht der Gemeinde: § 24 BauGB"), ge("bbaug", 28, "Frist und Verfahren beim Vorkaufsrecht: § 28 BauGB"), bgb(436, "Erschließungsbeiträge beim Verkauf"), { text: "Vorbescheid in Berlin: Serviceportal Berlin", url: "https://service.berlin.de/dienstleistung/350914/", stand: STAND }, { text: "Auskunft aus dem Bodenbelastungskataster: Serviceportal Berlin", url: "https://service.berlin.de/dienstleistung/353866/", stand: STAND }, glossar, spek],
    weiter: ["geerbte-immobilie", "haus-mit-kredit"]
  },
  {
    slug: "oder-vermieten", kurzname: "Verkaufen oder vermieten?", person: "lennart", ziel: "Verkaufen oder vermieten, noch offen", rechner: "vergleich",
    title: "Haus verkaufen oder vermieten? Beispiel mit Zahlen",
    description: "Haus verkaufen oder vermieten? Ein Haus auf beiden Wegen über zehn Jahre gerechnet. Alle Annahmen sind sichtbar und Sie können jede Zahl ändern.",
    h1: "Haus verkaufen oder vermieten?",
    erster: "Verkaufen passt eher, wenn Sie das Geld für etwas anderes brauchen oder sich nicht um Mieter und Reparaturen kümmern möchten. Vermieten passt eher, wenn nach allen Kosten jeden Monat etwas übrig bleibt und Sie die Immobilie behalten möchten. Rechnen Sie beides einmal durch, bevor Sie sich entscheiden.",
    kurz: [
      "Vergleichen Sie nicht Kaufpreis und Miete, sondern das Geld, das nach zehn Jahren auf beiden Wegen da ist.",
      "Rechnen Sie Reparaturen, Verwaltung und Monate ohne Miete mit ein. Von der Kaltmiete bleibt deutlich weniger übrig.",
      "Kleine Änderungen beim Wert des Hauses drehen das Ergebnis. Rechnen Sie deshalb auch mit einem Rückgang."
    ],
    vorRechner: { h2: "Ein Haus, zwei Wege, zehn Jahre", text: "Die Startwerte sind ein angenommenes Beispiel. Mieterhöhungen und Wertänderung stehen auf null, weil niemand sie vorhersagen kann. Ändern Sie jede Zahl so, wie sie zu Ihrem Haus passt." },
    schritte: [
      { t: "Verkaufspreis ermitteln", wer: "F&G", s: "Wir bewerten das Haus kostenlos und nennen eine begründete Spanne." },
      { t: "Mögliche Miete ermitteln", wer: "F&G", s: "Wir vergleichen mit Mietspiegel, Angeboten und den Regeln zur Miethöhe am Ort." },
      { t: "Kosten sammeln", wer: "Sie", s: "Sie stellen Versicherung, Grundsteuer, Reparaturen der letzten Jahre und die Kreditrate zusammen." },
      { t: "Kredit prüfen", wer: "Ihre Bank und Timon Fischer", s: "Wir klären Restschuld, Zinsbindung und was eine vorzeitige Rückzahlung kosten würde." },
      { t: "Steuern klären", wer: "Ihr Steuerberater", s: "Mieteinnahmen, Abschreibung und ein späterer Verkauf wirken sich bei jedem anders aus." },
      { t: "Entscheiden", wer: "Sie", s: "Sie vergleichen beide Wege und wir begleiten den, der zu Ihnen passt." }
    ],
    abschnitte: [
      { h2: "Wie wird gerechnet?", html: "<p><strong>Weg 1, verkaufen:</strong> Vom Verkaufspreis gehen Restschuld und Kosten ab. Der Rest wird zehn Jahre zum angegebenen Zins angelegt.</p><p><strong>Weg 2, vermieten:</strong> Von der Jahresmiete gehen Mietausfall, Kosten und Kreditrate ab. Was übrig bleibt, wird jedes Jahr zum selben Zins angelegt. Nach zehn Jahren kommt der Wert des Hauses dazu, abzüglich der dann noch offenen Restschuld und der Verkaufskosten.</p><p>So stehen am Ende auf beiden Seiten vergleichbare Beträge. Steuern sind nicht enthalten, weil sie von Ihrem Einkommen und vom Kaufdatum abhängen.</p>" },
      { h2: "Was sich nicht in Euro rechnen lässt", html: tabelle("Verkaufen und vermieten im Alltag", ["Frage", "Verkaufen", "Vermieten"], [
        ["Wie viel Arbeit bleibt?", "Nach der Übergabe keine", "Mieterwechsel, Abrechnung und Reparaturen, auf Wunsch über eine Hausverwaltung"],
        ["Wann ist das Geld da?", "Nach dem Notartermin, sobald der Kaufpreis fällig ist", "Jeden Monat ein Teil"],
        ["Welches Risiko bleibt?", "Sie entscheiden, wie Sie das Geld anlegen", "Mietausfall, große Reparaturen und ein niedrigerer Wert"],
        ["Kommen Sie später zurück ins Haus?", "Nein", "Möglich, aber nur mit einem gesetzlichen Kündigungsgrund und Frist"]
      ], true) + "<p>Wer vermietet, kann später trotzdem verkaufen. Eine <a href=\"/verkaufen/vermietete-wohnung/\">vermietete Immobilie</a> spricht aber andere Käufer an als eine freie. Soll das Haus in wenigen Jahren verkauft werden, ist der Verkauf ohne Mieter oft einfacher.</p>" },
      { h2: "Warum die Zehnjahresfrist wichtig ist", html: "<p>Haben Sie selbst im Haus gewohnt, können Sie es im Jahr des Auszugs in der Regel ohne Einkommensteuer verkaufen, auch wenn der Kauf noch keine zehn Jahre her ist. Voraussetzung ist, dass Sie auch in den beiden Jahren davor selbst darin gewohnt haben. Vermieten Sie es danach, kann diese Ausnahme wegfallen. Sie müssten dann warten, bis zehn Jahre seit dem Kauf vorbei sind. Mehr dazu steht unter <a href=\"/lexikon/spekulationsfrist/\">Spekulationsfrist</a>. Sprechen Sie vor der ersten Vermietung mit einem Steuerberater.</p>" }
    ],
    unterlagen: ["Aktueller Grundbuchauszug", "Kreditvertrag und letzter Kontoauszug des Darlehens", "Wohnflächenberechnung und Grundrisse", "Energieausweis, er ist für Verkauf und Vermietung nötig", "Rechnungen über Reparaturen und Modernisierungen", "Grundsteuerbescheid und Versicherungspolice"],
    begleiten: ["Wir verkaufen und wir vermieten. Lennart Geserich kann Ihnen deshalb beide Wege offen vorrechnen. Beim Vermieten übernehmen wir Anzeige, Besichtigungen und die Auswahl der Mieter. Unsere Provision fällt dabei erst an, wenn der Mietvertrag unterschrieben ist.", "Verwalten werden wir das Haus nicht selbst, wir nennen Ihnen aber gern passende Hausverwaltungen. Beim Verkauf gilt: " + provisionWohnen],
    faq: [
      { q: "Was ist besser, verkaufen oder vermieten?", a: "Das hängt von Ihren Zahlen und Plänen ab. Bleibt nach Kreditrate, Kosten und Mietausfall jeden Monat etwas übrig und möchten Sie die Immobilie behalten, spricht mehr für die Vermietung. Brauchen Sie das Geld oder stehen große Reparaturen an, spricht mehr für den Verkauf." },
      { q: "Lohnt es sich, ein altes Haus zu vermieten?", a: "Nur wenn Sie anstehende Arbeiten einrechnen. Dach, Heizung oder Leitungen können die Miete mehrerer Jahre kosten. Tragen Sie im Rechner höhere monatliche Kosten ein und sehen Sie, ob das Ergebnis noch passt." },
      { q: "Soll ich ein geerbtes Haus verkaufen oder vermieten?", a: "Gehört es mehreren, ist ein Verkauf oft einfacher, weil der Erlös sich teilen lässt. Eine Vermietung braucht über Jahre gemeinsame Entscheidungen. Erben Sie allein und ist das Haus schuldenfrei, kann die Vermietung gut passen." },
      { q: "Kann ich das Haus vermieten, um das Pflegeheim zu bezahlen?", a: "Ja, wenn die Miete nach allen Kosten einen spürbaren Teil deckt. Vergleichen Sie den Überschuss im Monat mit dem Eigenanteil im Heim. Reicht er nicht, zeigt der Rechner, wie viel Geld ein Verkauf bringen würde." }
    ],
    quellen: [spek, bgb(566, "Mietvertrag läuft beim Verkauf weiter"), bgb(573, "Kündigung nur mit berechtigtem Interesse"), bgb("656c", "Teilung der Provision"), bgb(490, "Vorzeitige Rückzahlung beim Verkauf")],
    weiter: ["vermietete-wohnung", "im-alter"]
  },
  {
    slug: "wohnung-berlin", kurzname: "Wohnung verkaufen in Berlin", person: "lennart", ziel: "Eigentumswohnung in Berlin verkaufen", objektart: "wohnung",
    title: "Wohnung verkaufen in Berlin: Preise, Ablauf und Kosten",
    description: "Wohnung verkaufen in Berlin: gezahlte Preise je Ortsteil, Unterschied zwischen freien und vermieteten Wohnungen, Unterlagen der Gemeinschaft und Kosten.",
    h1: "Wohnung verkaufen in Berlin",
    erster: "Eine Eigentumswohnung kostete in Berlin 2025 im Mittel 5.017 € je m². Zwischen den Ortsteilen liegen die Preise weit auseinander: In Steglitz waren es 4.390 €, in Prenzlauer Berg 6.300 €. Wie viel Ihre Wohnung bringt, hängt auch davon ab, ob sie vermietet ist, in welchem Zustand sie ist und wie viel Geld die Eigentümergemeinschaft zurückgelegt hat.",
    kurz: [
      "Freie Wohnungen erzielen in Berlin höhere Preise als vermietete. Bei umgewandelten Altbauwohnungen waren es 2025 im Schnitt 5.833 € statt 4.017 € je m².",
      "Käufer lesen die Unterlagen der Eigentümergemeinschaft genau. Sie zeigen, welche Arbeiten am Haus anstehen und ob dafür Geld da ist.",
      "In manchen Häusern muss die Verwaltung dem Verkauf zustimmen. Ob das bei Ihnen so ist, steht in der Teilungserklärung und im Grundbuch."
    ],
    schritte: [
      { t: "Unterlagen anfordern", wer: "Sie oder F&G", s: "Protokolle, Abrechnung und Teilungserklärung gibt es bei der Hausverwaltung. Mit Ihrer Vollmacht fordern wir sie an." },
      { t: "Wert ermitteln", wer: "F&G", s: "Wir sehen uns die Wohnung an und vergleichen sie mit gezahlten Preisen in Ihrem Ortsteil." },
      { t: "Zustimmung klären", wer: "F&G und Notar", s: "Wir prüfen in der Teilungserklärung, ob die Verwaltung oder die anderen Eigentümer dem Verkauf zustimmen müssen." },
      { t: "Käufer finden", wer: "F&G", s: "Eine freie Wohnung zeigen wir Selbstnutzern und Anlegern, eine vermietete vor allem Anlegern." },
      { t: "Finanzierung prüfen", wer: "F&G", s: "Bevor der Notar den Vertrag vorbereitet, klären wir, ob der Käufer den Preis bezahlen kann." },
      { t: "Vertrag beurkunden", wer: "Notar", s: "Der Notar beurkundet den Verkauf und holt die Zustimmung der Verwaltung ein, falls sie nötig ist." },
      { t: "Wohnung übergeben", wer: "Sie und der Käufer", s: "Sie übergeben Schlüssel und Unterlagen, lesen die Zähler ab und melden der Verwaltung den neuen Eigentümer." }
    ],
    abschnitte: [
      { h2: "Was Wohnungen in den Berliner Ortsteilen kosten", html: "<p>Die Tabelle zeigt Durchschnitte aus den Kaufverträgen, die beim Gutachterausschuss eingegangen sind. Neubau und Bestand sind zusammengefasst.</p>" + tabelle("Gezahlte Preise für Eigentumswohnungen je m²", ["Ortsteil", "2025", "Seit 2024"], berlin.map((z) => [`<a href="${z.link}">${z.name}</a>`, z.preis + "\u00a0€", z.veraenderung])) + `<p>Auf anderen Seiten steht für Berlin oft ein Durchschnitt von 5.511 € je m². Beide Zahlen stammen aus <a href="${imb}" rel="noopener">demselben Bericht</a>. Die 5.511 € sind der Durchschnitt aller einzeln verkauften Wohnungen. Bei den 5.017 € hat der Gutachterausschuss vorher die auffällig hohen und niedrigen Preise herausgenommen. Für eine gewöhnliche Wohnung ist das der bessere Vergleich.</p><p>Auch innerhalb eines Ortsteils gibt es große Unterschiede. Baujahr, Etage, Aufzug, Balkon und Zustand entscheiden mit. Ein Durchschnitt ersetzt deshalb keine Bewertung.</p>` },
      { h2: "Frei oder vermietet: Was das für den Preis bedeutet", html: "<p>Eine freie Wohnung können Käufer selbst beziehen. Das vergrößert den Kreis der Interessenten und zeigt sich im Preis. Der Berliner Gutachterausschuss weist beide Gruppen für Mietwohnungen aus, die in Eigentum umgewandelt wurden:</p>" + tabelle("Umgewandelte Mietwohnungen in Berlin, Durchschnitt 2025 je m²", ["Baujahr", "Vermietet", "Frei"], [["Bis 1919", "4.017\u00a0€", "5.833\u00a0€"], ["1920 bis 1948", "3.134\u00a0€", "4.714\u00a0€"]]) + "<p>Der Abstand ist ein Durchschnitt und gilt nicht für jede Wohnung. Wie weit die heutige Miete unter der Marktmiete liegt, spielt eine große Rolle. Was für Ihren Mieter gilt und wie Anleger rechnen, lesen Sie unter <a href=\"/verkaufen/vermietete-wohnung/\">Vermietete Wohnung verkaufen</a>.</p>" },
      { h2: "Was Käufer über die Eigentümergemeinschaft wissen wollen", html: "<p>Wer eine Wohnung kauft, kauft auch einen Anteil am Haus. Deshalb achten Käufer und ihre Banken auf diese Punkte:</p><ul><li><strong>Erhaltungsrücklage:</strong> Wie viel Geld liegt für Dach, Fassade und Heizung bereit?</li><li><strong>Beschlüsse:</strong> Welche Arbeiten sind beschlossen und wer bezahlt sie?</li><li><strong>Hausgeld:</strong> Was kostet die Wohnung im Monat und welchen Teil davon kann ein Vermieter umlegen?</li><li><strong>Streit:</strong> Laufen Verfahren in der Gemeinschaft?</li></ul><p>Die Rücklage gehört der Gemeinschaft. Sie wird Ihnen beim Verkauf nicht ausgezahlt. Eine gut gefüllte Rücklage hilft trotzdem beim Preis, weil der Käufer seltener mit einer <a href=\"/lexikon/sonderumlage/\">Sonderumlage</a> rechnen muss.</p>" },
      { h2: "Rechenbeispiel: 80 m² in Steglitz", html: "<p>Zum Durchschnittspreis von 4.390 € je m² sieht die Rechnung so aus:</p>" + tabelle("Verkauf einer Wohnung mit 80 m² in Steglitz", ["Posten", "Betrag"], [["Kaufpreis", eur(steglitz)], [`Provision des Verkäufers, ${zb.provision} Prozent`, eur(steglitz * prov / 100)], ["Bleibt vor Steuern und Restschuld", eur(steglitz - steglitz * prov / 100)]]) + "<p>Der Käufer zahlt dieselbe Provision noch einmal auf seiner Seite. Notar und Grundbuch für den Kauf übernimmt üblicherweise der Käufer. Ist die Wohnung noch belastet, kommen für Sie die Kosten für die Löschung der <a href=\"/lexikon/grundschuld/\">Grundschuld</a> dazu. Mit Ihren eigenen Zahlen rechnen Sie im <a href=\"/rechner/verkaufserloes/\">Rechner für den Verkaufserlös</a>.</p>" }
    ],
    unterlagen: ["Teilungserklärung mit Aufteilungsplan", "Protokolle der letzten drei Eigentümerversammlungen", "Letzte Hausgeldabrechnung und aktueller Wirtschaftsplan", "Stand der Erhaltungsrücklage", "Grundriss und Wohnflächenberechnung", "Energieausweis des Hauses", "Aktueller Grundbuchauszug", "Mietvertrag mit allen Nachträgen, falls die Wohnung vermietet ist"],
    begleiten: ["Lennart Geserich bewertet Ihre Wohnung vor Ort und begleitet Sie bis zur Übergabe. Weil wir selbst Finanzierungen vermitteln, erkennen wir früh, welcher Käufer den Preis auch bezahlen kann.", "Die Bewertung ist kostenlos. " + provisionWohnen],
    faq: [
      { q: "Muss die Hausverwaltung dem Verkauf zustimmen?", a: "Nur wenn das in der Teilungserklärung vereinbart ist. Dann wird der Kaufvertrag erst mit der Zustimmung wirksam. Verweigert werden darf sie nur aus einem wichtigen Grund. Der Notar holt sie nach der Beurkundung ein." },
      { q: "Bekomme ich meinen Anteil an der Erhaltungsrücklage zurück?", a: "Nein, die Rücklage bleibt im Vermögen der Gemeinschaft. Sie können ihre Höhe aber im Verkaufsgespräch nennen, denn sie ist für den Käufer ein Vorteil." },
      { q: "Wer zahlt eine Sonderumlage, die schon beschlossen ist?", a: "Das regeln Sie am besten im Kaufvertrag. Nennen Sie beschlossene Umlagen von Anfang an. Käufer finden sie ohnehin in den Protokollen und rechnen sie in ihr Angebot ein." },
      { q: "Muss ich beim Verkauf der Wohnung Steuern zahlen?", a: "Bei privaten Eigentümern bleibt der Gewinn in der Regel steuerfrei, wenn zwischen Kauf und Verkauf mehr als zehn Jahre liegen. Haben Sie die Wohnung im Jahr des Verkaufs und in den beiden Jahren davor selbst bewohnt, gilt das auch früher. Ihren Fall prüft ein Steuerberater." },
      { q: "Soll ich die Wohnung vor dem Verkauf renovieren?", a: "Kleine Mängel beheben Sie am besten vorher, etwa tropfende Hähne oder beschädigte Türen. Ein neues Bad oder eine neue Küche trifft oft nicht den Geschmack des Käufers. Sprechen Sie mit uns, bevor Sie Handwerker beauftragen." }
    ],
    quellen: [{ text: "Durchschnittspreise, freie und vermietete Wohnungen: Immobilienmarktbericht Berlin 2025/2026 des Gutachterausschusses (PDF)", url: imb, stand: "2026-12-29" }, { ...ge("woeigg", 12, "Zustimmung zum Verkauf: § 12 WEG"), stand: "2026-12-29" }, { ...ge("woeigg", 19, "Erhaltungsrücklage: § 19 WEG"), stand: "2026-12-29" }, { ...ge("woeigg", "9a", "Vermögen der Gemeinschaft: § 9a WEG"), stand: "2026-12-29" }, { ...ge("woeigg", 24, "Protokolle und Beschluss-Sammlung: § 24 WEG"), stand: "2026-12-29" }, { ...bgb("656c", "Provision für beide Seiten in gleicher Höhe"), stand: "2026-12-29" }, spek],
    weiter: ["vermietete-wohnung", "haus-mit-kredit"]
  },
];

// Update 135: ohne Makler, Steuer, an Kinder, nach dem Notartermin
// Update 158 (30.12.2026): auf der Live-Seite stehen nur die Seiten, die Timon oder Lennart freigegeben hat.
// Scheidung kommt dazu, sobald Timon Ja sagt (Update 158 §3): Slug hier eintragen, die Links entstehen von selbst.
const FREI = ["geerbte-immobilie", "vermietete-wohnung", "haus-mit-kredit"];
liste.splice(0, liste.length, ...liste.filter((s) => FREI.includes(s.slug)).map((s) => ({ ...s, weiter: s.weiter.filter((w) => FREI.includes(w)) })));

// Rechner der Seite 7 (steht nur hier, nicht in der Übersicht /rechner/)
const vergleich = {
  slug: "verkaufen-vermieten", name: "Verkaufen oder vermieten",
  felder: [
    euro("preis", "Verkaufspreis heute", 500000), euro("restschuld", "Restschuld heute", 80000), pct("kosten", "Verkaufskosten", prov, "Provision des Verkäufers"),
    euro("vorfaelligkeit", "Vorfälligkeitsentschädigung", 0, "laut Ihrer Bank"), pct("anlage", "Zins für angelegtes Geld", 2.5, "im Jahr"),
    euro("miete", "Kaltmiete im Monat", 1600), pct("ausfall", "Mietausfall", 3, "Anteil der Jahresmiete"), euro("laufend", "Laufende Kosten im Monat", 400, "Reparaturen, Verwaltung und was der Mieter nicht zahlt"),
    euro("rate", "Kreditrate im Monat", 600), pct("zins", "Kreditzins", 2, "im Jahr"),
    pct("mietplus", "Mieterhöhung", 0, "im Jahr"), pct("wertplus", "Wertzuwachs des Hauses", 0, "im Jahr"), pct("wertminus", "oder Wertverlust des Hauses", 0, "im Jahr")
  ]
};
const e = R.rechnen[vergleich.slug](Object.fromEntries(vergleich.felder.map((f) => [f.name, f.wert])), {});
Object.assign(vergleich, { hauptHtml: R.haupt(e), ergebnisHtml: R.html(e), tabelleHtml: R.tabelle(e.tabelle), felder: vergleich.felder.map((f) => ({ ...f, text: f.wert.toLocaleString("de-DE", { maximumFractionDigits: 2 }) })) });

// Update 133 A: Gebiete, die unter der Seite als „Preise vor Ort“ verlinkt sind (Namen und Adressen aus _data/gebiete.js)
const GEBIETE = {
  "geerbte-immobilie": ["berlin/steglitz-zehlendorf", "berlin/charlottenburg-wilmersdorf", "berlin/tempelhof-schoeneberg", "berlin/pankow", "oder-spree", "havelland", "maerkisch-oderland"], scheidung: ["teltow-flaeming", "oberhavel", "dahme-spreewald"],
  "haus-mit-kredit": ["berlin/steglitz-zehlendorf", "berlin/charlottenburg-wilmersdorf", "berlin/tempelhof-schoeneberg", "berlin/pankow", "eberswalde", "havelland", "potsdam-mittelmark"],
  "vermietete-wohnung": ["berlin/steglitz-zehlendorf", "berlin/pankow", "leipzig"],
  grundstueck: ["oder-spree", "dahme-spreewald", "teltow-flaeming"], "im-alter": ["maerkisch-oderland", "oberhavel", "teltow-flaeming"],
  "wohnung-berlin": ["berlin/steglitz-zehlendorf", "berlin/charlottenburg-wilmersdorf", "berlin/tempelhof-schoeneberg", "berlin/pankow"],
  "oder-vermieten": ["dahme-spreewald", "oder-spree", "potsdam-mittelmark"]
};
for (const s of liste) { s.gebiete = GEBIETE[s.slug] || s.gebiete; if (!s.gebiete) throw new Error(`verkaufsSituationen: keine Gebiete für ${s.slug}`); }

const nach = Object.fromEntries(liste.map((s) => [s.slug, s]));
module.exports = {
  vergleich,
  liste: liste.map((s) => ({ ...s, url: `/verkaufen/${s.slug}/`, andere: s.weiter.map((w) => { if (!nach[w]) throw new Error(`verkaufsSituationen: ${w} fehlt`); return { url: `/verkaufen/${w}/`, name: nach[w].kurzname }; }) }))
};
