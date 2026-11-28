// ===== Hich-Officina: "Codici G e M", la scheda di ogni codice =====
// Ricerca per codice o per parola, fresa o tornio (alcuni codici cambiano significato), gruppi, preferiti.
// Ogni scheda: cosa fa, se resta attivo, come si scrive, le lettere, l'esempio (da simulare o copiare), l'attenzione.
// Poi le lettere dei programmi (X, U, I, R, Q, P...). I dati stanno in codici.js.
(function () {
  'use strict';
  const A = window.App, O = A.O, el = A.el, esc = A.esc;
  const chiave = k => k.c + '|' + k.m;

  A.schermi.codici = {
    titolo: 'Codici G e M',
    render(m) {
      const S = A.sezione('codici');
      if (!['codici', 'lettere', 'preferiti'].includes(S.vista)) S.vista = 'codici';
      if (!['', 'f', 't'].includes(S.macchina)) S.macchina = '';
      const pref = () => (A.mem.codiciPref = Array.isArray(A.mem.codiciPref) ? A.mem.codiciPref : []);
      const cerca = el('input', { id: 'f-codici-cerca', type: 'search', placeholder: 'Codice o parola: G83, M6, foratura, raggio…', autocomplete: 'off', spellcheck: 'false', value: S.q || '', enterkeyhint: 'search' });
      const schede = el('div', { class: 'schede' });
      const filtri = el('div', { class: 'cod-filtri' });
      const lista = el('div', { class: 'cod-lista' });
      m.append(el('div', { class: 'ctrl cerca-home' }, [el('span', { html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>' }), cerca]), schede, filtri, lista,
        el('p', { class: 'leggenda', style: 'margin-top:10px', testo: 'Sono i significati piu comuni dei controlli ISO: su ogni macchina vale il suo manuale. La prima volta prova sempre a vuoto.' }));
      [['codici', 'Codici'], ['lettere', 'Lettere'], ['preferiti', 'Preferiti']].forEach(([k, t]) => schede.appendChild(el('button', { 'data-id': k, id: 'cod-vista-' + k, testo: t, onclick: () => { S.vista = k; A.salva(); tutto(); } })));
      cerca.addEventListener('input', () => { S.q = cerca.value; if (S.vista === 'lettere') S.vista = 'codici'; A.salva(); tutto(); });

      const scheda = k => {
        const id = chiave(k), aperta = S.aperto === id, stella = pref().includes(id);
        const testa = el('button', { class: 'cod-testa', 'aria-expanded': aperta ? 'true' : 'false', onclick: () => { S.aperto = aperta ? null : id; A.salva(); tutto(); } }, [
          el('b', { class: 'cod-c', testo: k.c }),
          el('span', { class: 'cod-t' }, [el('span', { testo: k.t }), el('small', { testo: O.MACCHINE_CODICI[k.m] + ' · ' + (k.modale ? 'resta attivo' : 'solo in quella riga') })])]);
        const star = el('button', { class: 'icona-pul cod-stella' + (stella ? ' attiva' : ''), 'aria-label': stella ? 'Togli ' + k.c + ' dai preferiti' : 'Aggiungi ' + k.c + ' ai preferiti', 'aria-pressed': stella ? 'true' : 'false', html: A.icona('stella'),
          onclick: () => { const P = pref(); const i = P.indexOf(id); if (i >= 0) P.splice(i, 1); else P.push(id); A.salva(); tutto(); } });
        const box = el('div', { class: 'cod' + (aperta ? ' aperta' : ''), 'data-cod': id }, [el('div', { class: 'cod-riga' }, [testa, star])]);
        if (!aperta) return box;
        const det = el('div', { class: 'cod-det' });
        det.appendChild(el('p', { testo: k.s }));
        det.appendChild(el('div', { class: 'sez', style: 'margin:8px 0 4px', testo: 'Si scrive' }));
        det.appendChild(el('pre', { class: 'listato cod-f', testo: k.f }));
        const P = Object.keys(k.p || {});
        if (P.length) det.appendChild(el('div', { class: 'pannello', style: 'padding:4px 8px;margin-top:8px', html: '<table>' + P.map(l => '<tr><th style="white-space:nowrap">' + esc(l) + '</th><td>' + esc(k.p[l]) + '</td></tr>').join('') + '</table>' }));
        det.appendChild(el('div', { class: 'sez', style: 'margin:10px 0 4px', testo: 'Esempio' }));
        det.appendChild(el('div', { class: 'listato cod-es', html: k.es.map(r => '<div><span>' + (A.colora ? A.colora(r) : esc(r)) + '</span></div>').join('') }));
        if (k.nota) det.appendChild(A.info(esc(k.nota), 'avviso'));
        const pul = [];
        if (k.sim) pul.push(el('button', { class: 'pul', id: 'cod-simula', html: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>Simula l\'esempio', onclick: () => {
          A.param.sim = { testo: O.programmaEsempio(k), modo: k.m === 't' ? 'tornio' : 'fresa', titolo: 'Esempio ' + k.c }; A.vai('simula');
        } }));
        pul.push(el('button', { class: 'pul sec', id: 'cod-copia', html: A.icona('copia') + 'Copia l\'esempio', onclick: () => A.copia(k.es.join('\n'), 'Esempio') }));
        det.appendChild(el('div', { class: 'pulsanti' }, pul));
        box.appendChild(det);
        return box;
      };

      const tutto = () => {
        schede.querySelectorAll('button').forEach(b => b.classList.toggle('attiva', b.dataset.id === S.vista));
        filtri.innerHTML = ''; lista.innerHTML = '';
        if (S.vista === 'lettere') {
          lista.appendChild(el('div', { class: 'pannello', style: 'padding:4px 8px', html: '<table class="cod-lettere">' + O.LETTERE_ISO.map(([l, d]) => '<tr><th style="white-space:nowrap">' + esc(l) + '</th><td>' + esc(d) + '</td></tr>').join('') + '</table>' }));
          return;
        }
        filtri.appendChild(el('div', { class: 'chips', role: 'group', 'aria-label': 'Macchina' }, [['', 'Tutte'], ['f', 'Fresa'], ['t', 'Tornio']].map(([k, t]) =>
          el('button', { class: 'chip' + (S.macchina === k ? ' attiva' : ''), 'data-macchina': k || 'tutte', testo: t, onclick: () => { S.macchina = k; A.salva(); tutto(); } }))));
        let L = O.cercaCodici(S.q || '', S.macchina);
        if (S.vista === 'preferiti') {
          L = L.filter(k => pref().includes(chiave(k)));
          if (!L.length) { lista.appendChild(el('div', { class: 'vuoto', html: 'Nessun preferito.<br>Apri un codice e tocca la stella.' })); return; }
        }
        if (!L.length) { lista.appendChild(el('div', { class: 'vuoto', testo: 'Nessun codice trovato. Prova con un\'altra parola o togli il filtro della macchina.' })); return; }
        if (S.vista === 'codici' && !String(S.q || '').trim()) {
          // senza ricerca: a gruppi
          O.GRUPPI_CODICI.forEach(([g, nome]) => {
            const G = L.filter(k => k.g === g);
            if (!G.length) return;
            lista.appendChild(el('div', { class: 'sez', testo: nome }));
            G.forEach(k => lista.appendChild(scheda(k)));
          });
        } else L.forEach(k => lista.appendChild(scheda(k)));
        const ap = lista.querySelector('.cod.aperta');
        if (ap && S.scorri) { S.scorri = false; setTimeout(() => ap.scrollIntoView({ block: 'start', behavior: 'smooth' }), 30); }
      };
      tutto();
    }
  };
  /** Apre la scheda di un codice (dalla ricerca della home). */
  A.apriCodice = k => { const S = A.sezione('codici'); S.vista = 'codici'; S.q = k.c; S.macchina = k.m === 'ft' ? S.macchina || '' : k.m; S.aperto = chiave(k); S.scorri = true; A.salva(); A.vai('codici'); };
})();
