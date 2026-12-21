// Google-Unternehmensprofil. Werte von Hand abgelesen; bei jeder Änderung
// `checked` mitziehen. Bewertungstexte kommen erst hinein, wenn sie vom
// Profil übernommen sind (nie umformulieren, nie erfinden).
module.exports = {
  name: "Fischer und Geserich Real Estate GmbH",
  rating: "5,0",
  ratingValue: 5,
  // Update 57 §10 (15.11.2026): Profil zeigt 5,0 bei 27 Rezensionen (Google-Suche, Rezensionen, öffentlich: 25 vom 06.11.
  // plus zwei neue). Eine dritte neue ist „nicht veröffentlicht“ und zählt nicht. Texte der zwei neuen noch nicht übernommen.
  // Update 59 §1.3 (16.11.2026): erneut abgelesen, 5,0 bei 27; alle 27 öffentlich, die zwei neuen sind jetzt im Text (siehe reviews).
  // Places API braucht ein Cloud-Projekt mit Abrechnung, daher kein täglicher Abruf: Zahl kommt mit jedem Freitags-Update.
  // Update 76 §5.4 (11.12.2026): Google Maps zeigt 5,0 bei 28 Bewertungen (Peer hat die Zahl 28 freigegeben). Die 28. ist neu seit dem
  // 16.11. und steht noch nicht unter reviews (Wortlaut noch nicht aus dem Profil übernommen, nie umformulieren).
  // Update 106 §1.1 (22.12.2026): Google Maps zeigt 5,0 bei 30 Bewertungen.
  count: 30,
  checked: "2026-12-22",
  checkedLabel: "22.12.2026",
  // Update 78 §2.1 (11.12.2026): Die Seite zeigt keine festen Altersangaben („vor 3 Tagen“) mehr, die veralten. Google nennt nur relative
  // Zeiten; sie sind hier in Monat und Jahr umgerechnet (aus dem Stand 16.11.2026 bzw. 11.12.2026, auf den Monat genau gerundet).
  url: "https://www.google.com/maps/search/?api=1&query=Fischer%20und%20Geserich%20Real%20Estate%20GmbH&query_place_id=ChIJ5bO7X_XZbiMRHH1Rwa62QAw",
  // Feste Adresse des Profils (CID), für sameAs im Markup (Update 4, 3.6). Geprüft am 27.10.2026: öffnet das Profil.
  mapsUrl: "https://www.google.com/maps?cid=882906388648525084",
  reviewUrl: "https://g.page/r/CRx9UcGutkAMEBM/review",
  // Update 26 §4.1 (01.11.2026): „Alle Bewertungen →“ öffnet die Liste der Rezensionen des Profils (Place-ID wie in url).
  // Geprüft am 01.11.2026: leitet auf die Google-Suche mit offenem Rezensionen-Dialog (lrd=…:0xc40b6aec1517d1c,1; hexadezimal
  // die CID aus mapsUrl), Fischer und Geserich Real Estate GmbH, Schützenstraße.
  bewertungenUrl: "https://search.google.com/local/reviews?placeid=ChIJ5bO7X_XZbiMRHH1Rwa62QAw",
  // Update 4, 3.5: alle 23 Rezensionen am 27.10.2026 aus dem Profil übernommen (Google-Suche, Dialog „Rezensionen“,
  // hl=de, sortiert nach „Neueste“), Wortlaut unverändert, auch Tippfehler und Zeilenumbrüche. Kein Hinweis auf
  // Übersetzung. Reihenfolge wie bei Google: neueste zuerst. Name: Vorname; wo Google keinen Personennamen zeigt,
  // der Kontoname. dateLabel: die Zeitangabe, die Google am 27.10.2026 zeigte (Google nennt kein genaues Datum).
  // Zwei Rezensionen haben nur Sterne und keinen Text. Rohdaten mit den Namen wie bei Google:
  // Website-Redesign/research/google-rezensionen-2026-10-27.json
  // Update 41 §2 (06.11.2026, abends): Profil zeigt 5,0 bei 25 Bewertungen (öffentliche Google-Suche, Dialog „Rezensionen“,
  // „Neueste“). Neu: Lajosch und Dominik, beide 5 Sterne, Wortlaut unverändert; Googles Zusatzfeld „Erreichbarkeit Personal“
  // gehört nicht zum Text (wie bei den übrigen). Die 23 älteren Texte unverändert (Länge und Anfang verglichen).
  // Alle dateLabel auf die Anzeige vom 06.11.2026 gesetzt. Keine nennt Adresse oder Preis eines Objekts (Timons Regel).
  // Update 59 §1.3 (16.11.2026): zwei neue Rezensionen übernommen (öffentliche Google-Suche, Dialog „Rezensionen“, hl=de,
  // „Neueste“), beide 5 Sterne, Wortlaut unverändert und ohne Zeilenumbruch. Name genau wie Google ihn zeigt (Auftrag Update 59 §1.3),
  // daher zuerst Vor- und Nachname. Update 60 §1 (16.11.2026): Regel der Seite, nur Vorname („Shpresa“). Alle dateLabel auf die Anzeige vom 16.11.2026 gesetzt; die 25 älteren Texte
  // unverändert (Anfang und Reihenfolge verglichen). Keine nennt Adresse oder Preis eines Objekts.
  // Update 76 (11.12.2026): die 28. Rezension von Pasax übernommen (Google Maps, Rezensionen, hl=de, „Neueste“, „Mehr anzeigen“
  // geöffnet), 5 Sterne, Wortlaut unverändert. Ihre Zeitangabe („vor einer Woche“ am 11.12.2026) ist als „Dezember 2026“ eingetragen. Peer Jülichs eigene Rezension (bei Google „nicht veröffentlicht“) steht hier nicht.
  reviews: [
    { author: "Pasax", dateLabel: "Dezember 2026", rating: 5, text: "Ich bin rundum begeistert von der Zusammenarbeit! Der Service war von Anfang bis Ende hervorragend. Die Beratung war äußerst kompetent, freundlich und transparent. Alle Fragen wurden schnell und verständlich beantwortet, und ich habe mich während des gesamten Finanzierungsprozesses bestens betreut und aufgehoben gefühlt.\n\nEine absolute Empfehlung. Danke für die Unterstützung." },
    { author: "Shpresa", dateLabel: "November 2026", rating: 5, text: "Kompetente Beratung und ein sehr angenehmer Kontakt. Alles lief reibungslos und unkompliziert." },
    { author: "Alex", dateLabel: "November 2026", rating: 5, text: "Sehr angenehme und vor allem ehrliche Beratung. Man wird zu nichts gedrängt und bekommt realistische Einschätzungen – sowohl zum Objekt als auch zur Finanzierung. Die Abwicklung lief zügig und absolut zuverlässig. Sehr professionelles Team, gerne wieder!" },
    { author: "Lajosch", dateLabel: "November 2026", rating: 5, text: "In besten Händen, mit guter Laune vorprogrammiert" },
    { author: "Dominik", dateLabel: "November 2026", rating: 5, text: "Sehr gute und Kompetente Beratung" },
    { author: "Justin", dateLabel: "Oktober 2026", rating: 5, text: "Kompetent und Zuverlässig. Kann ich nur weiterempfehlen!" },
    { author: "Veit", dateLabel: "Oktober 2026", rating: 5, text: "Seit einiger Zeit arbeite ich regelmäßig mit Fischer & Geserich Real Estate zusammen.\nWir unterstützen uns gegenseitig bei Finanzierungsfällen indem wir, unter anderem, unser Wissen austauschen und konnten auf diese Weise bereits mehrere anspruchsvolle Finanzierungen gemeinsam erfolgreich zum Abschluss bringen.\n\nBesonders schätze ich die Verlässlichkeit, die fachliche Kompetenz und den offenen Austausch auf Augenhöhe. Timon Fischer, als mein direkten Ansprechpartner, denkt lösungsorientiert, hält sein Wort ein und verliert auch bei komplexen Fällen nie den Blick für die Menschen hinter der Finanzierung.\n\nAus der geschäftlichen Zusammenarbeit ist mit der Zeit eine echte freundschaftliche Verbindung entstanden, die ich sehr schätze. Genau diese Mischung aus Professionalität, Vertrauen und Menschlichkeit macht die Zusammenarbeit für mich besonders. Ich freue mich auf viele weitere gemeinsame Projekte und kann Fischer & Geserich sowohl fachlich als auch persönlich uneingeschränkt empfehlen." },
    { author: "Beauty by Sanny", dateLabel: "Oktober 2026", rating: 5, text: "Wir haben uns bei der Baufinanzierung rundum hervorragend beraten gefühlt. Besonders positiv war, dass er sich viel Zeit für uns als Familie genommen hat und individuell auf unsere persönliche Situation und Bedürfnisse eingegangen ist. Auch die Betreuung im Nachgang war wirklich erstklassig. Gerade bei einer so wichtigen Lebensentscheidung ist es schön, jemanden an seiner Seite zu haben, bei dem man sich gut aufgehoben und verstanden fühlt. Wir können ihn uneingeschränkt weiterempfehlen und würden uns jederzeit wieder an ihn wenden!" },
    { author: "Maria", dateLabel: "Oktober 2026", rating: 5, text: "Ich habe mich bei F&G gemeldet, weil ich Unterstützung bei der Finanzierung einer Eigentumswohnung gebraucht habe und bin wirklich sehr zufrieden mit der Betreuung.\n\nVon Anfang an wurde sich viel Zeit genommen, um meine Situation zu verstehen und mir die verschiedenen Möglichkeiten verständlich zu erklären. Besonders positiv fand ich, dass ich jederzeit einen Ansprechpartner hatte und auch bei Rückfragen immer schnell eine Rückmeldung bekommen habe.\n\nMan hatte nie das Gefühl, dass einem einfach irgendeine Finanzierung verkauft werden soll, sondern dass wirklich geschaut wird, welche Lösung am besten passt.\n\nInsgesamt eine sehr angenehme, transparente und professionelle Zusammenarbeit. Ich würde mich bei einer zukünftigen Finanzierung definitiv wieder an F&G wenden." },
    { author: "Jan", dateLabel: "Oktober 2026", rating: 5, text: "Wir haben unser Haus über Fischer & Geserich Real Estate vermieten lassen. Der gesamte Ablauf der Vermietung von Inserat über Mieterauswahl und Übergabe des Mietobjekes ist zu unser vollsten Zufreidenheit verlaufen.Wir wurden dabei immer zuverlässig und professionell begleitet.\n\nDie Kommunikation war jederzeit transparent, Rückfragen wurden schnell beantwortet und wir hatten während des gesamten Prozesses das Gefühl, dass unsere Interessen als Eigentümer ernst genommen werden. Am Ende wurde ein passendes Mietverhältnis gefunden und die Vermietung reibungslos abgeschlossen. Vielen Dank für die angenehme Zusammenarbeit – wir können Fischer & Geserich uneingeschränkt weiterempfehlen." },
    { author: "Marc", dateLabel: "Oktober 2026", rating: 5, text: "Ich hatte mich wegen des Wunsches zum Erwerb einer Wohnung an Herrn Fischer gewandt und war wirklich positiv überrascht. Er hat sich Zeit genommen, alle meine Fragen ehrlich und verständlich zu beantworten, ohne mir irgendetwas schönzureden. Man merkt, dass er fachlich Ahnung hat und einem wirklich weiterhelfen möchte. Sehr angenehmer Kontakt." },
    { author: "Berlin Deutschland", dateLabel: "Oktober 2026", rating: 5, text: "Top Beratung! ich hoffe, auf erfolgreiche Zusammenarbeit in der Zukunft!" },
    { author: "Christian", dateLabel: "Oktober 2026", rating: 5, text: "Ich kann Fischer & Geserich uneingeschränkt weiterempfehlen. Herr Fischer hat mich bei der Darlehensfinanzierung äußerst professionell und zuverlässig begleitet. Besonders hilfreich waren seine sehr guten Kontakte und sein Netzwerk, wodurch der gesamte Prozess deutlich einfacher und effizienter wurde. Die Kommunikation war jederzeit schnell, transparent und kompetent. Vielen Dank für die tolle Unterstützung!" },
    { author: "Wil", dateLabel: "Oktober 2026", rating: 5, text: "Sehr gute Beratung. Verlässlichkeit ist heutzutage gerade in der Immobilienbranche nicht mehr selbstverständlich. Gerne wieder." },
    { author: "Jens", dateLabel: "Oktober 2026", rating: 5, text: "Ich bin als Erstkäufer zu Fischer & Geserich gekommen und wurde in allen Bereichen umfassend & top beraten.\n\nIch hatte bereits Kontakt zu anderen Finanzierungsberatern und wollte eigentlich nur die bestehenden Angebote überprüfen. Doch hier wurde die Beratung grundlegend anders und viel besser aufgebaut als bei anderen - der Abschluss ist nachrangig. Was hier zählt, sind wirklich die Vorstellungen und Wünsche des Kunden, egal wie abstrus sie sind.\n\nSelbst für verzwickte Fälle, wird geprüft, ob die Umsetzung bei gegebenen Voraussetzungen möglich ist. Das ist weitaus mehr, als der normale Finanzierungsberater und Bankberater machen würde.\n\nNachdem der erste Kauf so toll über Fischer & Geserich abgewickelt wurde, habe ich sehr gerne auch zwei weitere über das tolle Team abwickeln lassen. Natürlich nicht ohne die Konditionen auch bei der Konkurrenz zu überprüfen. Aber Fischer & Geserich bietet nicht nur den besten Service, sondern auch die besten Konditionen. Auch der Prozess und die Abwicklung waren schnell, einfach und Probleme wurden unkompliziert gelöst.\n\nIch kann mir keinen besseren Partner bei Immobilieninvestitionen vorstellen!" },
    { author: "Philipp", dateLabel: "Oktober 2026", rating: 5, text: "Sehr nette Jungs, die motiviert sind Dinge anzugehen. Sehr empfehlenswert!" },
    { author: "Jennifer", dateLabel: "Oktober 2026", rating: 5, text: "Ich hatte ein sehr angenehmes und hilfreiches Ankaufsgespräch bei Fischer & Geserich. Herr Geserich hat sich viel Zeit genommen und mir verständlich erklärt, worauf ich beim Kauf einer Kapitalanlage achten sollte und wie wichtig es ist, Ankauf und Finanzierung von Anfang an aufeinander abzustimmen.\n\nNach der Beratung weiß ich nun viel genauer, welche Art von Immobilie zu meiner persönlichen Strategie passt, wonach ich suchen sollte und welchen Kaufpreis ich mir realistisch leisten kann. Besonders positiv fand ich die ehrliche und ruhige Art von Herrn Geserich. Ich habe mich sehr gut beraten und zu keiner Zeit zu etwas gedrängt gefühlt. Klare Empfehlung!" },
    { author: "Ginno", dateLabel: "August 2026", rating: 5, text: "Ich bin gerade dabei, den Kauf einer Wohnung abzuwickeln, und dank der hervorragenden Beratung und der Tipps von Timon Fischer läuft alles wie am Schnürchen. Eine hervorragende Arbeit." },
    { author: "Constantin", dateLabel: "August 2026", rating: 5, text: "Wir kamen mit der Fischer und Geserich Real Estate GmbH in Kontakt, weil wir für unsere Immobilie einen neuen Kredit aufnehmen wollten. Die beiden Partner Herr Fischer und\nHerr Geserich haben sich wirklich viel Zeit für uns genommen und sind in ständigem Kontakt mit uns gewesen. Abgesehen der angenehmen Telefonate und Gespräche war die Beratung auch wirklich spitze! Wir wurden vom Anfang bis zum Ende überaus hervorragend begleitet. Die Beratung war äußerst kompetent und auf unsere persönliche Situation sehr gut abgestimmt. Die Fragen, die wir hatten wurden wirklich verständlich beantwortet und rundum hatten wir einfach das Gefühl sehr gut aufgehoben zu sein.\nÜber die Sympathie hinaus haben uns auch die schnelle Erreichbarkeit und die tatkräftige Unterstützung während des Finanzierungsprozesses stark überzeugt.\nGanz herzlichen Dank nochmal für die wirklich tolle Zusammenarbeit!\nWir empfehlen die Fischer und Geserich Real Estate GmbH wärmstens!\n\nMit lieben Grüßen" },
    { author: "Finn", dateLabel: "Juni 2026", rating: 5, text: "Stets eine gute Beratung und außerordentlich kompetente Empfehlungen bekommen.\n\nAuch die Mitarbeiter machen einen seriösen Eindruck." },
    { author: "Aurelio", dateLabel: "Juni 2026", rating: 5, text: "Top Erfahrung gemacht, sehr weiterzuempfehlen" },
    { author: "Affe Gorilla", dateLabel: "Juni 2026", rating: 5, text: "Sehr gute Firma.\nSuper freundlich, hilfsbereit und eine gute Beratung.\nVielen Dank 🙏" },
    { author: "Theodor", dateLabel: "Juni 2026", rating: 5, text: "Sehr kompetente und individuelle Beratung" },
    { author: "StalkedByMyself", dateLabel: "Juni 2026", rating: 5, text: "" },
    { author: "VIVESS", dateLabel: "Juni 2026", rating: 5, text: "Freundliches Team. Sehr gute Beratung." },
    { author: "Christian", dateLabel: "Juni 2026", rating: 5, text: "" },
    { author: "Anna", dateLabel: "Juni 2026", rating: 5, text: "Sehr kompetentes und cooles Team!" },
    { author: "Constantin", dateLabel: "Juni 2026", rating: 5, text: "Kompetente Beratung für Finanzierungen von Immobilien" }
  ]
};

// Update 27 A8 (01.11.2026): Bewertungen von Geschäftspartnern statt Kunden zeigt die Website nirgends; auf Google bleiben sie.
// Veit arbeitet mit F&G bei Finanzierungen zusammen. Die vollständige Liste wie bei Google steht weiter in alleReviews,
// count und rating bleiben die Werte des Profils (Stand 11.12.2026: 28 Bewertungen, 5,0).
const PARTNER = [{ author: "Veit", anfang: "Seit einiger Zeit arbeite ich regelmäßig mit Fischer & Geserich" }];
module.exports.alleReviews = module.exports.reviews;
module.exports.reviews = module.exports.alleReviews.filter((r) => !PARTNER.some((p) => r.author === p.author && r.text.startsWith(p.anfang)));
