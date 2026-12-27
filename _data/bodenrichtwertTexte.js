// Update 128 §4: Sätze, die nur für einen Ort stimmen. Jede Zahl steht in _data/brw/<ort>.json (Stichtag 01.01.2026).
// preise: Nummern der Einträge in content/gebiete/<gebiet>.json „zahlen“ (gezahlte Preise aus dem amtlichen Marktbericht).
const beginnt = (z, ...w) => w.some((x) => z.name.startsWith(x));
module.exports = {
  stand: 2026, // Stichtag, für den alle Sätze geprüft sind
  start: {
    bewegungen: [
      "Den stärksten Anstieg in unseren 30 Orten in Brandenburg gab es in Ludwigsfelde, wo der Wert für Mehrfamilienhäuser an der Brandenburgischen Straße von 200 auf 380 € je m² stieg.",
      "Am stärksten fiel der Wert in Germendorf bei Oranienburg, von 140 auf 70 € je m², dort wurde die Zone allerdings neu zugeschnitten.",
      "In Berlin fielen alle 427 Zonen für Häuser, während bei den Mehrfamilienhäusern alle Werte gleich blieben, die sich mit dem Vorjahr vergleichen lassen."
    ]
  },
  berlin: {
    gebiet: "berlin", preise: [2, 1],
    auffaellt: [
      "Bauland für Häuser wurde in jedem Bezirk mit solchen Zonen niedriger bewertet, meist um rund fünf Prozent.",
      "Am teuersten ist Wohnbauland in einer Zone für Mehrfamilienhäuser in Mitte mit 12.000 €, am günstigsten in einer Zone für Häuser in Treptow-Köpenick mit 180 €.",
      "Den Höchstwert von 2.700 € für Häuser teilen sich Mitte, Charlottenburg-Wilmersdorf und Steglitz-Zehlendorf.",
      "Friedrichshain-Kreuzberg hat als einziger Bezirk keine Zone für Häuser, die Werte für Mehrfamilienhäuser reichen dort von 1.500 bis 4.500 €.",
      "Im Umland liegt der mittlere Wert in Potsdam mit 600 € über dem für Häuser in Berlin, in Falkensee mit 400 € darunter."
    ],
    hoechste: "Bei Mehrfamilienhäusern liegt der höchste Wert mit 12.000 € je m² im Bezirk Mitte. Bei Häusern sind es 2.700 €, das gibt es in Mitte, in Charlottenburg-Wilmersdorf und in Steglitz-Zehlendorf. Geschäftslagen in der Innenstadt liegen mit bis zu 60.000 € noch weit darüber.",
    verkaufspreis: "Nein. Er sagt nur, was ein unbebautes Grundstück in der Zone im Durchschnitt wert ist. Bei einer Wohnung in der Berliner Innenstadt zählen vor allem Haus, Etage, Zustand und Vermietung.",
    verlauf: "Bei den Häusern lag der mittlere Wert 2022 und 2023 mit 580 € am höchsten, bei den Mehrfamilienhäusern 2022 mit 1.400 €."
  },
  "steglitz-zehlendorf": {
    gebiet: "berlin-steglitz-zehlendorf", preise: [1, 2],
    auffaellt: [
      "Alle 69 Zonen für Häuser sind niedriger bewertet als vor einem Jahr, alle 25 Zonen für Mehrfamilienhäuser stehen unverändert.",
      "Den Höchstwert von 2.700 € gibt es zweimal, in Dahlem rund um Im Dol und Am Hirschsprung bei lockerer Bebauung mit GFZ 0,4 und in Steglitz rund um die Markelstraße bei dichter Bebauung mit GFZ 2.",
      "Am niedrigsten ist der Wert mit 300 € bei Albrechts Teerofen in Wannsee, wo mit einer GFZ von 0,2 nur sehr locker gebaut wird.",
      "Prozentual am stärksten fiel ein Gewerbegebiet an der Körnerstraße und Bergstraße in Steglitz, von 1.200 auf 1.000 €.",
      "Beim mittleren Wert für Häuser liegt der Bezirk mit 950 € zwischen Charlottenburg-Wilmersdorf mit 1.400 € und Tempelhof-Schöneberg mit 620 €."
    ],
    hoechste: "Unter den Wohnlagen sind es 2.700 € je m², in Dahlem rund um Im Dol und Am Hirschsprung und in Steglitz rund um Markelstraße und Lepsiusstraße. Die Geschäftslage an der Schloßstraße hat 5.000 €.",
    verkaufspreis: "Nein. In Dahlem oder am Wannsee macht der Boden oft einen großen Teil des Preises aus, in einer Steglitzer Altbauwohnung nur einen kleinen. Was Käufer zahlen, hängt vom ganzen Objekt ab.",
    verlauf: "Häuser erreichten 2022 und 2023 mit 1.200 € den höchsten mittleren Wert, Mehrfamilienhäuser 2022 mit 1.650 €."
  },
  falkensee: {
    gebiet: "falkensee", preise: [2, 3],
    lage: (z) => beginnt(z, "Sanierungsgebiet") ? "Zentrum, Sanierungsgebiet" : beginnt(z, "Zentrum", "Spandauer Straße") ? "Zentrum und Spandauer Straße" : beginnt(z, "Falkenhagen") ? "Falkenhagen" : beginnt(z, "Falkenhain") ? "Falkenhain" : beginnt(z, "Falkenhöh") ? "Falkenhöh" : beginnt(z, "Finkenkrug", "Finkenherd") ? "Finkenkrug" : beginnt(z, "Seegefeld") ? "Seegefeld" : beginnt(z, "Nord", "Süd") ? "Gewerbegebiete" : "Weitere Lagen",
    auffaellt: [
      "In 39 von 41 vergleichbaren Wohnzonen ist der Wert gesunken, nur Falkenhagen West und Falkenhain Südwest blieben bei 360 €.",
      "Am teuersten ist Wohnbauland mit 800 € am Akazienhof im Zentrum, wo Mehrfamilienhäuser mit drei Vollgeschossen üblich sind.",
      "Direkt am Falkenhagener See gelten 750 €, ohne Wasserlage sind es in derselben Gegend 550 €.",
      "Am günstigsten sind Finkenkrug Süd und die Finkenkruger Straße mit 320 €, während es in Finkenkrug West 400 € sind.",
      "Mit 400 € liegt der mittlere Wert über dem in Dallgow-Döberitz mit 340 € und weit über dem in Nauen mit 160 €."
    ],
    hoechste: "Bei reinem Wohnbauland ist es der Akazienhof im Zentrum mit 800 € je m², dahinter das Ufer am Falkenhagener See mit 750 €. In der gemischten Lage an der Dallgower Straße sind es 1.100 €.",
    verkaufspreis: "Nein. Für ein Haus in Falkensee kommt zum Boden das Gebäude dazu. Baujahr, Heizung und Zustand verschieben den Preis oft stärker als 20 € mehr oder weniger beim Bodenrichtwert.",
    verlauf: "Den höchsten mittleren Wert gab es 2023 mit 490 €."
  },
  teltow: {
    gebiet: "teltow", preise: [2], kern: "Kernstadt",
    auffaellt: [
      "Beim Wohnbauland hat sich nichts bewegt, alle sechs Zonen haben denselben Wert wie vor einem Jahr.",
      "Seehof an der Grenze zu Berlin führt mit 700 € und kostet damit fast doppelt so viel wie das dörfliche Ruhlsdorf mit 360 €.",
      "Auch innerhalb von Ruhlsdorf gibt es einen Unterschied, denn in der Staedtlersiedlung sind es 400 €.",
      "Die stärkste Änderung betrifft ein Gewerbegebiet an der Stahnsdorfer Straße, dort stieg der Wert von 80 auf 140 €.",
      "Teltow liegt beim mittleren Wert mit 525 € knapp unter Stahnsdorf mit 550 € und deutlich unter Kleinmachnow mit 800 €."
    ],
    hoechste: "Seehof mit 700 € je m². Danach folgen die Zonen Iserstraße und Mahlower Straße mit jeweils 550 €.",
    verkaufspreis: "Nein. Er zeigt, was der Boden in Teltow ohne Haus wert ist. Eine Wohnung oder ein Reihenhaus wird nach Wohnfläche, Zustand und Lage bezahlt, der Boden ist nur ein Teil davon.",
    verlauf: "2023 lag der mittlere Wert mit 600 € am höchsten. 2010 gab es noch 17 Zonen, heute sind es sechs. Die frühen Jahre lassen sich deshalb nur grob vergleichen."
  },
  "bernau-bei-berlin": {
    gebiet: "bernau", preise: [1, 2], kern: "Kernstadt",
    auffaellt: [
      "Von 32 Wohnzonen blieben 21 gleich, neun fielen und zwei stiegen.",
      "Am deutlichsten ging es in der Ortslage von Schönow nach oben, von 300 auf 340 €, so viel kostet der Boden auch in der Ortslage von Ladeburg.",
      "Den höchsten Wert hat die Karl-Marx-Straße mit 440 €, dort sind vier Vollgeschosse üblich und das Grundstück lässt sich stärker ausnutzen.",
      "Ganz unten stehen mit 150 € die Ortslage von Birkholz und die Zone Einsame Kiefer in Lobetal, beide liegen außerhalb der Kernstadt.",
      "Mit 340 € liegt der mittlere Wert unter dem der Nachbarn Panketal mit 365 € und Ahrensfelde mit 375 €."
    ],
    hoechste: "Für Wohnbauland ist es die Karl-Marx-Straße mit 440 € je m², gefolgt vom Stadtkern mit 420 €. In der gemischten Lage im Zentrum der Altstadt sind es 550 €.",
    verkaufspreis: "Nein. Zwei Häuser in derselben Bernauer Zone haben denselben Bodenrichtwert und können trotzdem weit auseinander liegen, weil das eine saniert ist und das andere nicht.",
    verlauf: "Der Höchststand war 2023 mit 380 €."
  },
  oranienburg: {
    gebiet: "oranienburg", preise: [1, 2], preisZusatz: { "Einfamilienhäuser ab Baujahr 2010, gezahlter Preis je m² Wohnfläche": "Für alle Baujahre zusammen hat der Gutachterausschuss dort 112 Kauffälle ausgewertet." }, kern: "Kernstadt",
    auffaellt: [
      "Der mittlere Wert ist von 210 auf 220 € gestiegen, obwohl genauso viele Zonen günstiger wurden wie teurer, nämlich jeweils sieben.",
      "Am höchsten liegt mit 460 € das ehemalige Interfalz-Gelände, wo die typischen Grundstücke mit 500 m² kleiner sind als in den meisten anderen Lagen der Stadt.",
      "Am günstigsten ist Germendorf Dorf mit 70 € nach 140 € im Vorjahr, allerdings wurde die Zone neu zugeschnitten.",
      "Im Komponistenviertel im Süden fiel der Wert von 360 auf 330 €, das ist der stärkste Rückgang ohne neuen Zuschnitt.",
      "Im mittleren Wert ist Oranienburg günstiger als Hennigsdorf mit 410 € und Hohen Neuendorf mit 350 €."
    ],
    hoechste: "Beim Wohnbauland ist es das ehemalige Interfalz-Gelände mit 460 € je m². In der Geschäftslage der östlichen Innenstadt gelten 700 €.",
    verkaufspreis: "Nein. Gerade in den Ortsteilen von Oranienburg sind viele Grundstücke größer als die typische Fläche der Zone. Dann ist der einzelne Quadratmeter meist weniger wert und auch das Haus zählt mit.",
    verlauf: "Seit 2010 ist der mittlere Wert von 44 auf 220 € gestiegen. Am höchsten lag er 2023 mit 250 €."
  },
  "koenigs-wusterhausen": {
    kern: "Kernstadt",
    lage: (z) => beginnt(z, "Deutsch Wusterhausen") ? "Deutsch Wusterhausen" : null
  }
};
