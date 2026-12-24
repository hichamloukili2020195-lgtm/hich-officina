// ===== Hich-Officina: "Impara": lezioni brevi con esercizi; il video si apre fuori, se c'e =====
(function () {
  'use strict';
  const A = window.App, O = A.O, el = A.el, L = window.Lezioni;
  const sez = () => { const s = A.sezione('impara'); if (!s.fatti) s.fatti = {}; return s; };
  const chiaveVideo = l => A.videoDi('impara-' + l.id);
  const apriLezione = id => { const s = sez(); s.ultima = id; A.salva(); A.vai('lezione'); };
  A.apriLezione = apriLezione;
  A.progressiImpara = () => L.progressi(sez().fatti);

  /** Mette un programma in "Controlla e simula"; se li c'e gia un testo dell'utente chiede prima. */
  async function apriControllo(righe, modo) {
    const v = A.sezione('apri'), nuovo = righe.join('\n'), ora = String(v.testo || '').trim();
    const nostro = L.lezione('errori').esercizi.some(e => e.righe.join('\n') === ora || L.programmaCorretto(e).join('\n') === ora);
    if (ora && ora !== nuovo && !nostro && !await A.conferma('Sostituire il programma?', 'In "Controlla e simula" c\'è già un testo: aprendo l\'esempio si perde.', 'Sostituisci', true)) return;
    v.testo = nuovo; v.modo = modo; A.salva(); A.vai('apri');
  }
  const PROVA = {
    giri() { const s = A.sezione('utensili'); s.tipo = 'fresa'; s.d = '10'; s.mat = String(Math.max(0, A.materiali().findIndex(m => m.n === 'C40'))); A.mem.calc = 'utensile'; A.salva(); A.vai('calcoli'); },
    fresa: () => A.apriProgramma('fresa', A.ESEMPI.fresa[0].v()),
    comp: () => A.apriProgramma('fresa', A.ESEMPI.fresa[1].v()),
    tornio: () => A.apriProgramma('tornio', Object.assign(A.ESEMPI.tornio[0].v(), { metodo: 'ciclo' })),
    controllo() { const e = L.lezione('errori').esercizi[0]; apriControllo(e.righe, e.modo); }
  };

  A.schermi.impara = {
    titolo: 'Impara',
    render(m) {
      const s = sez(), p = L.progressi(s.fatti), pros = p.prossima && L.lezione(p.prossima);
      m.appendChild(el('div', { class: 'pannello imp-testa' }, [el('b', { id: 'imp-finite', testo: 'Lezioni finite: ' + p.finite + ' di ' + p.tutte }),
        el('div', { class: 'imp-barra', 'aria-hidden': 'true' }, [el('i', { style: 'width:' + Math.round(100 * p.finite / p.tutte) + '%' })]),
        pros ? el('button', { class: 'pul', id: 'imp-riprendi', testo: Object.keys(s.fatti).length ? 'Riprendi da qui' : 'Comincia', onclick: () => apriLezione(pros.id) }) : el('p', { testo: 'Hai finito tutte le lezioni. I numeri degli esercizi cambiano ogni volta: puoi ripeterli quando vuoi.' })]));
      m.appendChild(el('div', { class: 'menu' }, L.LEZIONI.map(l => { const q = p.per.find(x => x.id === l.id), fine = q.fatti === q.tutti;
        return el('button', { class: 'voce', 'data-lezione': l.id, onclick: () => apriLezione(l.id) }, [el('span', { class: 'ic imp-cod' + (fine ? ' fine' : ''), testo: l.codice }),
          el('span', { class: 't' }, [el('b', { testo: l.t }), el('small', { testo: l.s }), el('small', { class: 'imp-stato', testo: fine ? 'Finita' : 'Esercizi: ' + q.fatti + ' di ' + q.tutti })]), el('span', { html: A.icona('avanti', 'freccia') })]); })));
      m.appendChild(A.info('Il codice (V1, V2...) è lo stesso che si vede nei video: scrivilo nella ricerca e si apre la lezione.'));
      if (A.canale()) m.appendChild(el('div', { class: 'pulsanti' }, [A.linkFuori(A.canale(), { class: 'pul sec', testo: 'Canale YouTube' })]));
    }
  };

  /** Riquadro della risposta: giusto o no, con la spiegazione. */
  const esito = (box, ok, testi) => { box.innerHTML = ''; box.appendChild(el('div', { class: 'controllo-esito ' + (ok ? 'buona' : 'fuori'), testo: ok ? 'Giusto' : 'Non ancora: riprova' })); testi.filter(Boolean).forEach(t => box.appendChild(t)); };
  const DISEGNA = {
    numero(corpo, box, e, fatto) {
      const nuovo = () => {
        const x = e.fai(Math.random, A.fmt), v = { r: '' }; corpo.innerHTML = ''; box.innerHTML = '';
        const conto = () => el('p', { class: 'imp-conto', testo: x.conto + (x.u ? ' ' + x.u : '') });
        corpo.append(el('p', { class: 'imp-dom', testo: x.t }), el('div', { class: 'lav-campi' }, [A.campoNum(v, 'r', 'La tua risposta', x.u, () => {})]),
          el('div', { class: 'pulsanti' }, [el('button', { class: 'pul', 'data-imp': 'controlla', testo: 'Controlla', onclick: () => { if (A.chiudiTastierino) A.chiudiTastierino(); const n = O.num(v.r); if (!Number.isFinite(n) || String(v.r).trim() === '') { A.avviso('Scrivi un numero'); return; } const ok = L.rispostaGiusta(x, n); esito(box, ok, [ok ? conto() : null]); if (ok) fatto(); } }),
            el('button', { class: 'pul sec', 'data-imp': 'conto', testo: 'Mostra il conto', onclick: () => { box.innerHTML = ''; box.appendChild(conto()); } }),
            el('button', { class: 'pul sec', 'data-imp': 'altri', testo: 'Altri numeri', onclick: nuovo })]));
        corpo._giusto = x.giusto;   // per le prove
      };
      nuovo();
    },
    scelta(corpo, box, e, fatto) {
      const b = e.scelte.map((t, i) => el('button', { class: 'imp-scelta', 'data-i': String(i), onclick: () => { const ok = i === e.giusta; b.forEach(q => q.classList.remove('si', 'no')); b[i].classList.add(ok ? 'si' : 'no'); esito(box, ok, [ok ? el('p', { testo: e.perche }) : null]); if (ok) fatto(); } },
        [e.codici ? el('code', { testo: t }) : el('span', { testo: t })]));
      corpo.append(el('p', { class: 'imp-dom', testo: e.t }), el('div', { class: 'imp-scelte' }, b));
    },
    errore(corpo, box, e, fatto) {
      const b = e.righe.map((t, i) => el('button', { class: 'imp-riga', 'data-i': String(i), 'aria-label': 'Riga ' + (i + 1), onclick: () => { const ok = e.giuste.includes(i); b.forEach(q => q.classList.remove('si', 'no')); b[i].classList.add(ok ? 'si' : 'no');
        esito(box, ok, ok ? [el('p', { testo: e.perche }), el('p', { class: 'imp-giusta' }, [el('b', { testo: 'Si corregge così:' })].concat(e.corretta.map(r => el('code', { testo: r })))),
          el('div', { class: 'pulsanti' }, [el('button', { class: 'pul sec', 'data-imp': 'apri', testo: 'Aprilo nel controllo', onclick: () => apriControllo(e.righe, e.modo) })])] : []); if (ok) fatto(); } }, [el('small', { testo: String(i + 1) }), el('code', { testo: t })]));
      corpo.append(el('p', { class: 'imp-dom', testo: e.t }), el('div', { class: 'imp-listato' }, b));
    }
  };

  A.schermi.lezione = {
    titolo: 'Lezione', preferibile: false,
    render(m) {
      const s = sez(), l = L.lezione(s.ultima) || L.LEZIONI[0], i = L.LEZIONI.indexOf(l), video = chiaveVideo(l);
      m.appendChild(el('div', { class: 'imp-titolo' }, [el('span', { class: 'imp-cod', testo: l.codice }), el('div', {}, [el('h2', { testo: l.t }), el('small', { testo: l.s })])]));
      if (video) m.appendChild(el('div', { class: 'pulsanti' }, [A.linkFuori(video, { class: 'pul', id: 'imp-video', html: A.icona('video') + 'Guarda il video', 'aria-label': 'Guarda il video su YouTube (in inglese)' })]));
      m.appendChild(el('div', { class: 'pannello pieno' }, [el('ol', { class: 'guida-passi' }, l.punti.map(p => el('li', { testo: p })))]));
      m.appendChild(el('div', { class: 'pulsanti' }, [el('button', { class: 'pul sec', id: 'imp-prova', html: A.icona('avanti') + 'Prova adesso nell\'app', onclick: PROVA[l.prova] })]));
      m.appendChild(el('div', { class: 'sez', testo: 'Esercizi' }));
      const dopo = el('div', { class: 'pulsanti' });
      const seguito = () => {
        dopo.innerHTML = ''; if (!l.esercizi.every(e => s.fatti[l.id + '.' + e.id] === true)) return;
        const pr = L.LEZIONI[i + 1];
        dopo.appendChild(pr ? el('button', { class: 'pul', id: 'imp-dopo', testo: 'Lezione dopo', onclick: () => { s.ultima = pr.id; A.salva(); A.ridisegna(); } }) : el('button', { class: 'pul', id: 'imp-dopo', testo: 'Torna alle lezioni', onclick: () => A.vai('impara') }));
      };
      l.esercizi.forEach((e, k) => {
        const id = l.id + '.' + e.id, corpo = el('div'), box = el('div', { class: 'imp-esito', 'aria-live': 'polite' }), segno = el('span', { class: 'imp-fatto', testo: 'Fatto', hidden: s.fatti[id] !== true });
        m.appendChild(el('section', { class: 'pannello imp-es', 'data-es': e.id }, [el('div', { class: 'imp-es-testa' }, [el('b', { testo: 'Esercizio ' + (k + 1) }), segno]), corpo, box]));
        DISEGNA[e.tipo](corpo, box, e, () => { if (s.fatti[id] !== true) { s.fatti[id] = true; A.salva(); if (A.vibra) A.vibra(15); } segno.hidden = false; seguito(); });
      });
      m.appendChild(dopo); seguito();
    }
  };

  /** Sotto gli errori del controllo: le lezioni che li spiegano (al massimo due). */
  A.lezioniPerErrori = segnalazioni => {
    const id = []; segnalazioni.forEach(x => { const l = L.lezionePerErrore(x.testo); if (l && !id.includes(l.id)) id.push(l.id); });
    return id.slice(0, 2).map(k => { const l = L.lezione(k); return el('button', { class: 'voce', 'data-impara': k, onclick: () => apriLezione(k) }, [el('span', { class: 'ic imp-cod', testo: l.codice }), el('span', { class: 't' }, [el('b', { testo: 'Impara come si evita' }), el('small', { testo: l.t })]), el('span', { html: A.icona('avanti', 'freccia') })]); });
  };
})();
