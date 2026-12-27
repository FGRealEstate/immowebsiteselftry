/* Update 128: Adresssuche, Karte und sortierbare Tabellen unter /bodenrichtwert/.
   Alle Daten liegen auf der eigenen Website (bodenrichtwert-daten/). Die Adresse verlässt den Browser nicht;
   gezählt wird nur „Suche benutzt“ mit dem Ort. */
(function () {
  'use strict';
  const D = '/bodenrichtwert-daten/', NB = '\u00a0';
  const de = (n) => Number(n).toLocaleString('de-DE', { maximumFractionDigits: 2 });
  const euro = (n) => de(n) + NB + '€';
  const el = (tag, attr, ...kinder) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attr || {})) if (v !== null && v !== undefined) (k in e && k !== 'list' && typeof v !== 'string' ? (e[k] = v) : e.setAttribute(k, v));
    e.append(...kinder.filter((k) => k !== null && k !== undefined)); return e;
  };
  const cache = {};
  const hole = (n) => (cache[n] = cache[n] || fetch(D + n).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch((e) => { delete cache[n]; throw e; }));
  // „Straße“, „Strasse“, „Str.“ und Umlaute gleich behandeln
  const norm = (s) => s.toLowerCase().replace(/ß/g, 'ss').replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/str(\.|\b)/g, 'strasse').replace(/[^a-z0-9]/g, '');
  const teile = (t) => { const m = t.trim().match(/^(.*?\D)\s*(\d+\s*[a-zA-Z]?)(?:\s*[-–/].*)?$/); return m ? [m[1].trim().replace(/,$/, ''), m[2].replace(/\s/g, '')] : [t.trim(), '']; };
  const ORTE = { falkensee: 'Falkensee', teltow: 'Teltow', 'bernau-bei-berlin': 'Bernau bei Berlin', oranienburg: 'Oranienburg', 'koenigs-wusterhausen': 'Königs Wusterhausen', berlin: 'Berlin' };

  document.querySelectorAll('[data-brw-suche]').forEach((box) => {
    const form = box.querySelector('form'), feld = form.querySelector('input'), liste = form.querySelector('ul'), aus = box.querySelector('[data-brw-ergebnis]');
    const quellen = box.dataset.brwSuche === 'alle' ? Object.keys(ORTE) : [box.dataset.brwSuche];
    let strassen = null, treffer = [], aktiv = -1, gewaehlt = null;
    form.hidden = false;
    const laden = () => (strassen = strassen || Promise.all(quellen.map((q) => hole(`strassen-${q}.json`).then((j) => j.s.map(([s, o], i) => ({ q, i, t: j.t, s, o, k: norm(s), a: norm(s + o) }))))).then((l) => l.flat()).catch((e) => { strassen = null; throw e; }));
    const ortVon = (e) => (e.o || ORTE[e.q]);
    const zu = () => { liste.hidden = true; aktiv = -1; feld.setAttribute('aria-expanded', 'false'); feld.removeAttribute('aria-activedescendant'); };
    const suchen = (alle, text) => {
      const k = norm(text); if (k.length < 2) return [];
      const l = alle.filter((e) => e.k.startsWith(k)); if (l.length < 8) l.push(...alle.filter((e) => !e.k.startsWith(k) && (e.k.includes(k) || e.a.startsWith(k))));
      return l.sort((a, b) => (b.k === k) - (a.k === k));
    };
    const zeigen = () => {
      const [, nr] = teile(feld.value);
      liste.replaceChildren(...treffer.map((e, i) => { const li = el('li', { role: 'option', id: 'brw-o' + i, 'aria-selected': String(i === aktiv) }, el('b', {}, e.s + (nr ? NB + nr : '')), el('span', {}, ortVon(e))); li.addEventListener('mousedown', (ev) => ev.preventDefault()); li.addEventListener('click', () => nehmen(e)); return li; }));
      liste.hidden = !treffer.length; feld.setAttribute('aria-expanded', String(!!treffer.length));
      if (aktiv >= 0) { feld.setAttribute('aria-activedescendant', 'brw-o' + aktiv); liste.children[aktiv].scrollIntoView({ block: 'nearest' }); } else feld.removeAttribute('aria-activedescendant');
    };
    const nehmen = (e) => {
      const [, nr] = teile(feld.value); gewaehlt = e; feld.value = e.s + ' ' + nr; zu(); feld.focus();
      if (nr) finden(e, nr); else meldung('Bitte ergänzen Sie noch die Hausnummer.');
    };
    const meldung = (...t) => aus.replaceChildren(el('p', {}, ...t));
    feld.addEventListener('focus', () => laden().catch(() => {}));
    feld.addEventListener('input', () => {
      const wert = feld.value, [s] = teile(wert);
      if (gewaehlt && norm(gewaehlt.s) !== norm(s)) gewaehlt = null;
      if (gewaehlt) return zu();
      laden().then((alle) => { if (feld.value !== wert) return; treffer = suchen(alle, s).slice(0, 8); aktiv = -1; zeigen(); }).catch(() => meldung('Die Adressen konnten nicht geladen werden. Bitte versuchen Sie es noch einmal.'));
    });
    feld.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') return zu();
      if (liste.hidden || !treffer.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); aktiv = (aktiv + (e.key === 'ArrowDown' ? 1 : -1) + treffer.length + (aktiv < 0 && e.key === 'ArrowUp' ? 1 : 0)) % treffer.length; zeigen(); }
      else if (e.key === 'Enter' && aktiv >= 0) { e.preventDefault(); nehmen(treffer[aktiv]); }
    });
    feld.addEventListener('blur', () => setTimeout(zu, 120));
    form.addEventListener('submit', (ev) => {
      ev.preventDefault(); zu();
      const [s, nr] = teile(feld.value);
      if (!s) return meldung('Bitte geben Sie eine Straße mit Hausnummer ein.');
      laden().then((alle) => {
        if (gewaehlt) return nr ? finden(gewaehlt, nr) : meldung('Bitte ergänzen Sie noch die Hausnummer.');
        const k = norm(s), genau = alle.filter((e) => e.k === k || e.a === k), l = genau.length ? genau : suchen(alle, s).slice(0, 6);
        if (!l.length) return meldung(`Diese Straße haben wir ${quellen.length > 1 ? 'in den genannten Orten' : 'in ' + ORTE[quellen[0]]} nicht gefunden. Bitte prüfen Sie die Schreibweise.`);
        if (genau.length === 1) return nr ? finden(genau[0], nr) : meldung('Bitte ergänzen Sie noch die Hausnummer.');
        // Gibt es die Straße mehrmals, entscheidet die Hausnummer, wenn sie nur an einer Stelle vorkommt
        if (genau.length > 1 && nr) return Promise.all(genau.map((e) => gruppe(e, nr))).then((g) => { const m = genau.filter((e, i) => g[i]); if (m.length === 1) finden(m[0], nr); else liste2(m.length ? m : genau, true); });
        liste2(l, genau.length > 0);
      }).catch(() => meldung('Die Adressen konnten nicht geladen werden. Bitte versuchen Sie es noch einmal.'));
    });
    function liste2(l, mehrmals) {
        aus.replaceChildren(el('p', {}, mehrmals ? 'Diese Straße gibt es mehrmals. Welche meinen Sie?' : 'Diese Straße haben wir nicht genau so gefunden. Meinen Sie eine von diesen?'),
          el('ul', { class: 'fgs-brw-auswahl' }, ...l.slice(0, 12).map((e) => { const b = el('button', { type: 'button' }, `${e.s}, ${ortVon(e)}`); b.addEventListener('click', () => nehmen(e)); return el('li', {}, b); })));
    }
    const gruppe = (e, nr) => hole(`adressen-${e.q}-${e.i % e.t}.json`).then((t) => (t.s[e.i] || []).find(([, l]) => l.split(',').some((x) => x.toLowerCase().replace(/\s/g, '') === nr.toLowerCase())));

    function finden(e, nr) {
      Promise.all([hole(`adressen-${e.q}-${e.i % e.t}.json`), gruppe(e, nr)]).then(([t, g]) => {
        if (!g) return meldung(`Die Hausnummer ${nr} haben wir in dieser Straße nicht gefunden. Bitte prüfen Sie die Nummer.`);
        try { if (window.fgdTrack) window.fgdTrack('bodenrichtwert_suche', { ort: ORTE[e.q] }); } catch (x) { /* nie blockieren */ }
        if (!g[0].length) return meldung('Für diese Adresse gibt es keinen Bodenrichtwert für Bauland. Das kommt bei Wald, Wasser, Parks oder öffentlichen Flächen vor. ', el('a', { href: e.q === 'berlin' ? 'https://fbinter.stadt-berlin.de/boris/' : 'https://boris.brandenburg.de/', rel: 'noopener' }, 'Im amtlichen Portal nachsehen'));
        ergebnis(e, nr, g[0].map((z) => t.z[z]).filter(Boolean));
      }).catch(() => meldung('Der Wert konnte nicht geladen werden. Bitte versuchen Sie es noch einmal.'));
    }
    function ergebnis(e, nr, zonen) {
      let z = zonen[0]; const plz = (e.o.match(/^\d{5}/) || [''])[0];
      const karte = el('div', { class: 'fgs-re-ergebnis' }), summe = el('p', { class: 'fgs-brw-summe', 'aria-live': 'polite' });
      const groesse = el('input', { id: 'brw-groesse', type: 'text', inputmode: 'decimal' });
      const flaeche = () => { let s = groesse.value.replace(/[\s\u00a0m²]/g, ''); s = s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/\.(?=\d{3}(\D|$))/g, ''); const n = parseFloat(s); return n > 0 && n < 1e7 ? n : 0; };
      const rechne = () => {
        const m = flaeche(); if (!m) return summe.replaceChildren();
        summe.replaceChildren(el('strong', {}, `Bodenwert: ${de(m)}${NB}m² × ${euro(z[2])} = ${euro(Math.round(m * z[2]))}.`), ' Das ist der Wert des Bodens und nicht der Preis Ihrer Immobilie.',
          z[5] && Math.abs(m / z[5] - 1) > 0.2 ? ` Üblich sind in dieser Zone ${de(z[5])}${NB}m², Ihr Grundstück ist ${m > z[5] ? 'größer' : 'kleiner'} und der Wert je m² kann deshalb abweichen.` : '');
      };
      const zeichnen = () => {
        const zeile = (a, b) => (b ? el('div', {}, el('dt', {}, a), el('dd', {}, b)) : null);
        karte.replaceChildren(el('p', { class: 'fgs-brw-wert' }, el('strong', {}, euro(z[2])), ' je m²'), el('dl', {}, zeile('Zone', [z[0], z[6]].filter((x, i, l) => x && l.indexOf(x) === i).join(', ')), zeile('Stichtag', '1.' + NB + 'Januar ' + box.dataset.jahr), zeile('Nutzung', z[1]), zeile('Geschossflächenzahl (GFZ)', z[4] ? de(String(z[4]).replace(',', '.')) : ''), zeile('Vor einem Jahr', z[3] ? euro(z[3]) : 'neue Zone')));
        rechne();
      };
      const wahl = zonen.length > 1 ? el('fieldset', { class: 'fgs-brw-wahl' }, el('legend', {}, 'Hier gelten mehrere Werte, je nach Nutzung. Was passt zu Ihrem Grundstück?'), ...zonen.map((x, i) => { const r = el('input', { type: 'radio', name: 'brw-zone', checked: i === 0 }); r.addEventListener('change', () => { z = x; zeichnen(); }); return el('label', {}, r, ` ${x[1]}${x[4] ? `, GFZ ${de(String(x[4]).replace(',', '.'))}` : ''}: ${euro(x[2])}`); })) : null;
      groesse.addEventListener('input', rechne);
      const ort = ORTE[e.q], knopf = el('a', { class: 'fgs-btn fgs-btn--primary', href: '/immobilienbewertung/#formular', 'data-weiter': 'bodenrichtwert-suche' }, 'Was ist die ganze Immobilie wert?');
      knopf.addEventListener('click', () => { try { sessionStorage.setItem('fg-brw', JSON.stringify({ s: e.s, n: nr, p: plz, o: ort, m: flaeche() || '' })); } catch (x) { /* ohne Vorbelegung */ } });
      zeichnen();
      aus.replaceChildren(el('h3', { tabindex: '-1' }, `${e.s} ${nr}, ${e.o ? e.o.replace(/^(\d{5}) .*/, '$1 ') + (plz ? 'Berlin' : '') : ort}`), ...(wahl ? [wahl] : []), karte,
        el('div', { class: 'fgs-brw-groesse' }, el('label', { for: 'brw-groesse' }, 'Grundstücksgröße in m²'), groesse), summe, el('p', {}, knopf));
    }
  });

  document.querySelectorAll('[data-brw-karte]').forEach((box) => {
    const auf = box.querySelector('[data-brw-karte-auf]'), ort = box.querySelector('[data-brw-karte-ort]'), wahl = box.querySelector('[data-brw-karte-wahl]'), S = 'http://www.w3.org/2000/svg';
    auf.addEventListener('click', () => {
      auf.disabled = true;
      hole(`karte-${box.dataset.brwKarte}.json`).then((k) => {
        const zeilen = {}; document.querySelectorAll('tr[data-nr]').forEach((r) => (zeilen[r.dataset.nr] = zeilen[r.dataset.nr] || []).push(r));
        const werte = k.z.map(([nr]) => Number(zeilen[nr]?.[0]?.dataset.v) || 0).filter(Boolean).sort((a, b) => a - b), rang = (v) => werte.filter((w) => w < v).length / Math.max(werte.length - 1, 1);
        const svg = document.createElementNS(S, 'svg'); svg.setAttribute('viewBox', `0 0 ${k.b} ${k.h}`); svg.setAttribute('role', 'group'); svg.setAttribute('aria-label', 'Karte der Bodenrichtwerte in ' + box.dataset.name);
        k.z.forEach(([nr, g, d]) => {
          const r = zeilen[nr]; if (!r) return;
          const p = document.createElementNS(S, 'path'), v = Number(r[0].dataset.v), text = r.map((x) => [...x.cells].map((c, i) => (i ? (c.dataset.l ? c.dataset.l + ' ' : '') + c.textContent : c.textContent)).join(', '));
          p.setAttribute('d', d); p.setAttribute('class', v ? 'z z-' + g : 'z z-b'); if (v) p.style.fillOpacity = (0.12 + 0.55 * rang(v)).toFixed(2);
          p.setAttribute('tabindex', '0'); p.setAttribute('role', 'button'); p.setAttribute('aria-label', text.join('. '));
          const zeig = () => { svg.querySelector('.an')?.classList.remove('an'); p.classList.add('an'); wahl.replaceChildren(...text.flatMap((t, i) => (i ? [el('br'), t] : [t]))); };
          p.addEventListener('click', zeig); p.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); zeig(); } }); svg.append(p);
        });
        ort.replaceChildren(el('div', { class: 'fgs-brw-bild' }, el('img', { src: `${D}karte-${box.dataset.brwKarte}.webp`, alt: '', width: String(k.b), height: String(k.h) }), svg));
        auf.hidden = true; box.querySelector('[data-brw-karte-quelle]').hidden = false; wahl.textContent = 'Noch nichts ausgewählt.';
      }).catch(() => { auf.disabled = false; wahl.textContent = 'Die Karte konnte nicht geladen werden. Bitte versuchen Sie es noch einmal.'; });
    });
  });

  document.querySelectorAll('[data-brw-sortieren]').forEach((t, n) => {
    const k = [...t.tHead.rows[0].cells], b = t.tBodies[0];
    const sortiere = (i, auf) => {
      k.forEach((x) => x.removeAttribute('aria-sort')); k[i].setAttribute('aria-sort', auf ? 'ascending' : 'descending');
      const w = (r) => r.cells[i].dataset.v;
      [...b.rows].sort((x, y) => { const p = w(x), q = w(y); if (p === '' || q === '') return (p === '') - (q === ''); const d = isNaN(p) || isNaN(q) ? p.localeCompare(q, 'de') : p - q; return auf ? d : -d; }).forEach((r) => b.append(r));
    };
    // Am Handy gibt es keine Kopfzeile, dort sortiert eine Auswahl
    const id = 'brw-sort-' + n, wahl = el('select', { id }, ...k.map((th, i) => el('option', { value: String(i) }, th.textContent)));
    wahl.addEventListener('change', () => sortiere(+wahl.value, +wahl.value === 0));
    t.before(el('p', { class: 'fgs-brw-sort' }, el('label', { for: id }, 'Sortieren nach'), wahl));
    k.forEach((th, i) => {
      const kn = el('button', { type: 'button' }, th.textContent); th.replaceChildren(kn);
      kn.addEventListener('click', () => {
        const auf = th.getAttribute('aria-sort') === (i ? 'descending' : 'none') || (!th.hasAttribute('aria-sort') && !i);
        sortiere(i, auf);
      });
    });
  });
})();
