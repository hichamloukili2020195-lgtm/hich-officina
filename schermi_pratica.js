// ===== Hich-Officina: schermate per il bordo macchina: correttore di usura, ripartenza, problemi e rimedi, contapezzi =====
(function () {
  'use strict';
  const A = window.App, O = A.O, el = A.el, esc = A.esc, fmt = A.fmt;
  const segno = x => (x > 0 ? '+' : '') + fmt(x, 3);

  // ----- correttore di usura -----
  A.schermi.correttore = {
    titolo: 'Correttore di usura',
    render(m) {
      const v = A.sezione('correttore'), da = A.param.correttore;
      if (da) { A.param.correttore = null; Object.assign(v, da); }
      const scelte = Object.entries(O.CASI_CORRETTORE).map(([k, c]) => [k, (c.modo === 'tornio' ? 'Tornio' : 'Fresa') + ': ' + c.t]);
      const pan = el('div', { class: 'pannello' }), uscita = el('div', { id: 'corr-esito', 'aria-live': 'polite' });
      m.append(pan, uscita);
      const raggio = x => (O.CASI_CORRETTORE[x.caso] || {}).asse === 'D';
      const aggiorna = () => {
        f.aggiorna();
        uscita.innerHTML = '';
        const r = O.correttore({ caso: v.caso, nominale: v.nominale, toll: v.toll, misurata: v.misurata, usura: v.usura, lati: v.lati, inDiametro: v.dDiam === '2' });
        if (r.errore) {
          uscita.appendChild(A.info(esc(r.errore)));
          if (r.voluta) uscita.appendChild(A.griglia([['Da tenere (centro tolleranza)', fmt(r.voluta, 3), 'mm'], r.max > r.min ? ['Limiti', fmt(r.min, 3) + ' … ' + fmt(r.max, 3), 'mm'] : null]));
          return;
        }
        uscita.appendChild(A.misuratore('Aggiungi al correttore ' + r.asse, segno(r.delta), 'mm'));
        uscita.appendChild(A.griglia([['Nuovo valore usura ' + r.asse, segno(r.usura), 'mm'], ['Da tenere (centro tolleranza)', fmt(r.voluta, 3), 'mm'],
          ['Differenza trovata', segno(r.scarto), 'mm'], r.max > r.min ? ['Limiti', fmt(r.min, 3) + ' … ' + fmt(r.max, 3), 'mm'] : null]));
        const T = { ok: ['Misura buona. La correzione porta il prossimo pezzo al centro della tolleranza.', 'buona'],
          recupera: ['C\'è ancora materiale: correggi e ripassa la finitura.', ''],
          scarto: ['Qui è stato tolto troppo materiale: questo pezzo non si recupera ripassando. La correzione vale per il prossimo.', 'fuori'] }[r.stato];
        uscita.appendChild(el('div', { class: 'esito grande ' + T[1], testo: T[0] }));
        const note = { X: 'Vale se la macchina legge l\'usura X in diametro. Se la legge in raggio scrivi la metà.', Z: 'Vale con Z0 sulla faccia e il pezzo verso Z negativo.',
          D: 'Contorno con G41 o G42: D più grande lascia più materiale. Se la compensazione è fatta dal CAM usa solo il valore di usura.', H: 'H più grande tiene l\'utensile più in alto: per scendere di più il valore deve calare.' }[r.asse];
        uscita.appendChild(A.info(esc(note) + ' <b>Controlla il segno sulla tua macchina con una correzione piccola.</b>', 'avviso'));
        uscita.appendChild(el('div', { class: 'pulsanti' }, [el('button', { class: 'pul sec', id: 'corr-fatto', testo: 'Fatto: tieni il nuovo valore', onclick: () => { f.metti('usura', fmt(r.usura, 3)); f.metti('misurata', ''); aggiorna(); A.avviso('Usura ' + r.asse + ' ' + segno(r.usura)); } })]));
      };
      const f = A.modulo(pan, [
        { id: 'caso', et: 'Cosa hai misurato', tipo: 'scelta', scelte, v: 'tornioEst', largo: true },
        { id: 'nominale', et: 'Quota del disegno', u: 'mm' },
        { id: 'toll', et: 'Tolleranza', sub: 'h7, ±0,05 oppure +0,1 -0,05', tipo: 'testo' },
        { id: 'misurata', et: 'Misura trovata', u: 'mm' },
        { id: 'usura', et: 'Usura di adesso', sub: 'il valore scritto in macchina', u: 'mm', v: 0 },
        { id: 'lati', et: 'La fresa lavora', tipo: 'scelta', scelte: [['2', 'Tutti e due i lati'], ['1', 'Un lato solo']], v: '2', se: raggio },
        { id: 'dDiam', et: 'D in macchina è', tipo: 'scelta', scelte: [['1', 'Raggio'], ['2', 'Diametro']], v: '1', se: raggio }
      ], v, aggiorna);
      aggiorna();
      // cilindro conico
      m.appendChild(el('div', { class: 'sez', testo: 'Il cilindro viene conico?' }));
      const p2 = el('div', { class: 'pannello' }), u2 = el('div', { id: 'corr-cono' });
      m.append(p2, u2);
      const conico = () => {
        const r = O.conicita(v.c1, v.c2, v.cl); u2.innerHTML = '';
        if (r.errore) return;
        u2.appendChild(A.griglia([['Conicità sulla lunghezza', segno(r.diff), 'mm'], ['Ogni 100 mm', segno(r.perCento), 'mm'], ['Correggi la X finale', segno(r.u), 'mm']]));
        u2.appendChild(A.info(r.diff === 0 ? 'Il cilindro è dritto.' : 'Nella finitura scrivi la X di fine passata corretta di questo valore. Se cambia da un pezzo all\'altro è flessione o usura: guarda Problemi e rimedi.'));
      };
      A.modulo(p2, [{ id: 'c1', et: 'Diametro vicino alla testa', u: 'mm' }, { id: 'c2', et: 'Diametro verso il mandrino', u: 'mm' }, { id: 'cl', et: 'Distanza tra le misure', u: 'mm' }], v, conico);
      conico();
    }
  };

  // ----- ripartenza -----
  /** Incolla, file o programmi salvati: la scelta iniziale di Riparti e di Più pezzi. */
  function scegliProgramma(m, spiega, id, quali, fatto) {
    const salvati = (A.mem.salvati || []).filter(quali).slice(0, 6), pan = el('div', { class: 'pannello' });
    m.appendChild(A.info(spiega));
    const usa = (testo, nome, tipo) => { if (!String(testo || '').trim()) { A.avviso('Incolla prima il programma'); return; } fatto({ testo, nome: nome || '', modo: tipo === 'tornio' ? 'tornio' : tipo ? 'fresa' : 'auto' }); };
    m.appendChild(pan);
    const t = {}, f = A.modulo(pan, [{ id: 'testo', et: 'Programma', tipo: 'area', righe: 7, mono: true }], t);
    m.appendChild(el('div', { class: 'pulsanti' }, [el('button', { class: 'pul', id, testo: 'Usa questo', onclick: () => usa(t.testo) }),
      el('button', { class: 'pul sec', html: A.icona('salvati') + 'Scegli un file', onclick: () => A.scegliTesto(x => { f.metti('testo', x); t.testo = x; usa(x); }) })]));
    if (!salvati.length) return;
    m.appendChild(el('div', { class: 'sez', testo: 'Programmi salvati' }));
    m.appendChild(el('div', { class: 'elenco' }, salvati.map(p => el('button', { class: 'elem', onclick: () => usa((p.iso || p.righe).join('\n'), p.nome, p.tipo) }, [el('span', { class: 't' }, [el('b', { testo: p.nome }), el('small', { testo: p.titolo ? A.scritto(p.titolo) : p.data || '' })])]))));
  }
  A.schermi.riparti = {
    titolo: 'Riparti da metà',
    render(m) {
      const v = A.sezione('riparti'), P = A.param.riparti;
      if (!P) {
        scegliProgramma(m, 'Utensile rotto o macchina ferma? Scegli il programma e la riga: l\'app prepara la ripartenza con utensile, giri, origine e avvicinamento.', 'rip-usa', () => true, P2 => { A.param.riparti = P2; v.riga = ''; A.salva(); A.ridisegna(); });
        return;
      }
      const righe = P.testo.replace(/\r/g, '').split('\n'), Q = O.puntiRipartenza(P.testo, { modo: P.modo });
      m.appendChild(el('div', { class: 'pulsanti' }, [el('span', { class: 'sez', style: 'flex:1;margin:0;align-self:center', testo: (P.nome || 'Programma') + ' · ' + righe.length + ' righe' }),
        el('button', { class: 'pul sec', style: 'flex:0 0 auto;width:auto', testo: 'Cambia programma', onclick: () => { A.param.riparti = null; A.ridisegna(); } })]));
      if (Q.errore || !Q.punti.length) { m.appendChild(A.info(esc(Q.errore || 'Non trovo cambi utensile: serve T con M6 (fresa) o T0101 (tornio).'), 'avviso')); return; }
      const pan = el('div', { class: 'pannello' }), consiglio = el('div', { id: 'rip-consiglio' }), lista = el('div', { class: 'elenco', id: 'rip-punti' }), esito = el('div', { id: 'rip-esito' });
      m.append(pan, consiglio, esito, el('div', { class: 'sez', testo: 'Oppure scegli tu da dove' }), lista);
      const titoloDi = p => 'T' + p.t + (p.titolo || (Q.utensili.filter(u => u.riga <= p.riga).pop() || {}).titolo ? ' · ' + (p.titolo || (Q.utensili.filter(u => u.riga <= p.riga).pop() || {}).titolo) : '');
      const scegli = p => {
        const r = O.ripartiDa(P.testo, p, { modo: Q.modo });
        esito.innerHTML = '';
        if (r.errore) { esito.appendChild(A.info(esc(r.errore), 'avviso')); return; }
        esito.appendChild(el('div', { class: 'sez', testo: 'Ripartenza da ' + titoloDi(p) }));
        esito.appendChild(el('pre', { class: 'pannello pieno', style: 'white-space:pre-wrap;font-size:13px;margin:0 0 10px', translate: 'no', testo: r.righe.slice(0, r.testata + 6).join('\n') + (r.righe.length > r.testata + 6 ? '\n…' : '') }));
        esito.appendChild(el('div', { class: 'esito grande buona', testo: 'Controllato: da qui in poi i tagli sono gli stessi del programma intero.' }));
        esito.appendChild(A.info(r.note.map(esc).join(' ') + ' <b>Fai i primi movimenti in blocco singolo con i rapidi bassi.</b>', 'avviso'));
        esito.appendChild(el('div', { class: 'pulsanti' }, [el('button', { class: 'pul', id: 'rip-apri', html: A.icona('codice') + 'Apri il programma', onclick: () => {
          A.param.listato = { righe: r.righe, iso: r.righe.slice(), nome: (r.righe[1] || 'O0001').split(' ')[0], tipo: Q.modo, avvisi: r.note }; A.vai('listato');
        } })]));
      };
      const mostra = () => {
        consiglio.innerHTML = ''; esito.innerHTML = '';
        const s = String(v.riga || '').trim().toUpperCase(); if (!s) return;
        const n = Number(s.replace(/^N/, '')); let i = -1;
        if (/^N/.test(s)) i = righe.findIndex(r => new RegExp('^\\s*/?\\s*N0*' + n + '(?!\\d)', 'i').test(r)); else if (n >= 1 && n <= righe.length) i = Math.floor(n) - 1;
        if (!(n >= 0) || i < 0) { consiglio.appendChild(A.info('Riga non trovata nel programma.')); return; }
        const p = O.puntoPrima(Q, i);
        if (!p) { consiglio.appendChild(A.info('La riga è prima del primo utensile: riparti dall\'inizio.')); return; }
        consiglio.appendChild(A.info('Riga ' + (i + 1) + ': <b translate="no">' + esc(righe[i].trim()) + '</b><br>Punto sicuro più vicino: riga ' + (p.riga + 1) + '.'));
        scegli(p);
      };
      A.modulo(pan, [{ id: 'riga', et: 'Dove ti sei fermato', sub: 'numero di riga, oppure N120', tipo: 'testo' }], v, mostra);
      Q.punti.forEach(p => lista.appendChild(el('button', { class: 'elem', 'data-riga': p.riga, style: p.tipo === 'rapido' ? 'margin-inline-start:18px;width:calc(100% - 18px)' : '', onclick: () => { scegli(p); esito.scrollIntoView({ block: 'start' }); } }, [
        el('span', { class: 't' }, [el('b', { testo: p.tipo === 'utensile' ? titoloDi(p) : righe[p.riga].trim() }), el('small', { testo: (p.tipo === 'utensile' ? 'Inizio utensile' : 'Dentro l\'utensile') + ' · riga ' + (p.riga + 1) })])])));
      mostra();
    }
  };

  // ----- più pezzi sulla tavola -----
  A.schermi.serie = {
    titolo: 'Più pezzi sulla tavola',
    render(m) {
      const v = A.sezione('serie'), P = A.param.serie;
      if (!P) { scegliProgramma(m, 'Dal programma di fresa di un pezzo a quello di tutta la tavola: ogni utensile lavora tutti i pezzi, poi si cambia.', 'ser-usa', p => p.tipo !== 'tornio', P2 => { A.param.serie = P2; v.px = v.py = ''; A.salva(); A.ridisegna(); }); return; }
      m.appendChild(el('div', { class: 'pulsanti' }, [el('span', { class: 'sez', style: 'flex:1;margin:0;align-self:center', testo: P.nome || 'Programma' }),
        el('button', { class: 'pul sec', style: 'flex:0 0 auto;width:auto', testo: 'Cambia programma', onclick: () => { A.param.serie = null; A.ridisegna(); } })]));
      const pan = el('div', { class: 'pannello' }), esito = el('div', { id: 'ser-esito' }); m.append(pan, esito);
      const griglia = x => x.come !== 'origini';
      // il passo proposto: la zona dove passa la fresa piu un po' di spazio
      const prova = O.ripetiPezzi(P.testo, { come: 'griglia', nx: 2, ny: 2, px: 1000, py: 1000, modo: P.modo }), passo = l => (prova.largo ? String(Math.ceil((prova.largo[l] + 10) / 10) * 10) : '');
      if (!v.px) v.px = passo('x'); if (!v.py) v.py = passo('y');
      let attesa = 0;
      const fai = () => {
        esito.innerHTML = '';
        const r = O.ripetiPezzi(P.testo, { come: griglia(v) ? 'griglia' : 'origini', nx: v.nx, ny: v.ny, px: v.px, py: v.py, n: v.n, modo: P.modo });
        if (r.errore) { esito.appendChild(A.info(esc(r.errore), 'avviso')); return; }
        esito.appendChild(A.misuratore('Pezzi per carico', String(r.pezzi), ''));
        esito.appendChild(A.griglia([['Tempo di lavoro di tutti', fmt(r.tempo, 1), 'min'], ['Tempo per pezzo', fmt(r.tempo / r.pezzi, 1), 'min'], ['Cambi utensile', String(r.cambi), 'invece di ' + r.cambiSingoli], ['Righe', String(r.righe.length), '']]));
        esito.appendChild(el('div', { class: 'esito grande buona', testo: 'Controllato: ogni pezzo ha gli stessi tagli del programma di partenza.' }));
        r.avvisi.forEach(t => esito.appendChild(A.info(esc(t), /può toccare/.test(t) ? 'avviso' : '')));
        const apri = dove => { A.param.listato = { righe: r.righe, iso: r.righe.slice(), nome: (r.righe[1] || 'O0001').split(' ')[0], tipo: 'fresa', avvisi: r.avvisi }; if (dove === 'simula') A.param.sim = { testo: r.righe.join('\n'), modo: 'fresa', titolo: r.pezzi + ' pezzi' }; A.vai(dove); };
        esito.appendChild(el('div', { class: 'pulsanti' }, [el('button', { class: 'pul', id: 'ser-apri', html: A.icona('codice') + 'Apri il programma', onclick: () => apri('listato') }),
          griglia(v) ? el('button', { class: 'pul sec', testo: 'Simula', onclick: () => apri('simula') }) : null]));
      };
      const f = A.modulo(pan, [{ id: 'come', et: 'Come sono messi', tipo: 'scelta', scelte: [['griglia', 'A passo fisso, uno zero solo'], ['origini', 'Ognuno con la sua origine (G54, G55...)']] },
        { id: 'nx', et: 'Pezzi in X', v: 2, se: griglia }, { id: 'ny', et: 'Pezzi in Y', v: 1, se: griglia }, { id: 'px', et: 'Passo in X', sub: 'da un pezzo al successivo', u: 'mm', se: griglia }, { id: 'py', et: 'Passo in Y', u: 'mm', se: griglia },
        { id: 'n', et: 'Numero di pezzi', sub: 'al massimo 6', v: 2, se: x => !griglia(x) }], v, () => { if (f) f.aggiorna(); clearTimeout(attesa); attesa = setTimeout(fai, 120); });
      fai();
    }
  };

  // ----- modifica in blocco -----
  const COSE = [['specchia', 'Specchia (pezzo destro o sinistro)'], ['sposta', 'Sposta lo zero'], ['ruota', 'Ruota'], ['taglio', 'Giri e avanzamenti in %'], ['utensile', 'Cambia numero utensile'], ['righe', 'Righe N']];
  A.schermi.trasforma = {
    titolo: 'Modifica in blocco',
    render(m) {
      const v = A.sezione('trasforma'), P = A.param.trasforma;
      if (!P) { scegliProgramma(m, 'Cambia tutto il programma in un colpo: specchio, spostamento, rotazione, percentuale di giri e avanzamenti, numero utensile, righe N. L\'app controlla che i movimenti tornino.', 'tra-usa', () => true, P2 => { A.param.trasforma = P2; A.salva(); A.ridisegna(); }); return; }
      const tornio = P.modo === 'tornio' || P.modo !== 'fresa' && O.eseguiISO(P.testo, { modo: 'auto' }).modo === 'tornio', cose = tornio ? COSE.filter(c => !/specchia|ruota/.test(c[0])) : COSE;
      if (!cose.some(c => c[0] === v.cosa)) v.cosa = cose[0][0];
      m.appendChild(el('div', { class: 'pulsanti' }, [el('span', { class: 'sez', style: 'flex:1;margin:0;align-self:center', testo: P.nome || 'Programma' }),
        el('button', { class: 'pul sec', style: 'flex:0 0 auto;width:auto', testo: 'Cambia programma', onclick: () => { A.param.trasforma = null; A.ridisegna(); } })]));
      if ((P.fatte || []).length) m.appendChild(A.info('Già fatto: ' + esc(P.fatte.join(', ')) + '.'));
      const pan = el('div', { class: 'pannello' }), esito = el('div', { id: 'tra-esito' }); m.append(pan, esito);
      const e = q => x => x.cosa === q, prima = P.testo.split('\n'); let attesa = 0;
      const fai = () => {
        esito.innerHTML = '';
        const r = O.modificaBlocco(P.testo, Object.assign({ modo: tornio ? 'tornio' : 'fresa', nmax: tornio ? A.imp().nmaxTornio : A.imp().nmaxFresa }, v));
        if (r.errore) { esito.appendChild(A.info(esc(r.errore), 'avviso')); return; }
        esito.appendChild(A.griglia([['Righe cambiate', String(r.cambiate.length), 'su ' + r.righe.length], ['Tempo di lavoro', fmt(r.tempo, 1), 'min, prima ' + fmt(r.tempoPrima, 1)]]));
        esito.appendChild(el('div', { class: 'esito grande buona', testo: 'Controllato: i movimenti tornano.' }));
        r.avvisi.forEach(t => esito.appendChild(A.info(esc(t), 'avviso')));
        const es = r.cambiate.slice(0, 40);
        esito.appendChild(el('div', { class: 'pannello', style: 'padding:4px 8px', id: 'tra-righe', html: '<div class="scorri"><table><tr><th>Riga</th><th>Prima</th><th>Dopo</th></tr>' + es.map(i => '<tr><td>' + (i + 1) + '</td><td>' + esc(prima[i]) + '</td><td>' + esc(r.righe[i]) + '</td></tr>').join('') + '</table></div>' + (r.cambiate.length > es.length ? '<p class="leggenda">Altre ' + (r.cambiate.length - es.length) + ' righe cambiate.</p>' : '') }));
        const tipo = tornio ? 'tornio' : 'fresa';
        esito.append(el('div', { class: 'pulsanti' }, [el('button', { class: 'pul', id: 'tra-apri', html: A.icona('codice') + 'Apri il programma', onclick: () => { A.param.listato = { righe: r.righe, iso: r.righe.slice(), nome: P.nome || 'O0001', tipo, avvisi: r.avvisi }; A.vai('listato'); } }),
          el('button', { class: 'pul sec', testo: 'Simula', onclick: () => { A.param.sim = { testo: r.righe.join('\n'), modo: tipo, titolo: P.nome }; A.vai('simula'); } })]),
          el('div', { class: 'pulsanti' }, [el('button', { class: 'pul sec', id: 'tra-ancora', html: A.icona('piu') + 'Tieni e fai un\'altra modifica', onclick: () => { A.param.trasforma = { testo: r.righe.join('\n'), nome: P.nome, modo: tipo, fatte: (P.fatte || []).concat(COSE.find(c => c[0] === v.cosa)[1]) }; A.ridisegna(); } })]));
      };
      const f = A.modulo(pan, [{ id: 'cosa', et: 'Cosa cambiare', tipo: 'scelta', scelte: cose },
        { id: 'asse', et: 'Specchia', tipo: 'scelta', scelte: [['X', 'Destra e sinistra (X cambia segno)'], ['Y', 'Sopra e sotto (Y cambia segno)']], se: e('specchia') }, { id: 'c', et: 'Intorno alla quota', sub: '0 = intorno allo zero pezzo', u: 'mm', v: 0, se: e('specchia') },
        { id: 'dx', et: 'X', sub: tornio ? 'sul diametro' : '', u: 'mm', v: 0, se: e('sposta') }, { id: 'dy', et: 'Y', u: 'mm', v: 0, se: x => !tornio && x.cosa === 'sposta' }, { id: 'dz', et: 'Z', u: 'mm', v: 0, se: e('sposta') },
        { id: 'gradi', et: 'Ruota di', sub: 'antiorario, intorno allo zero pezzo', tipo: 'scelta', scelte: [['90', '90°'], ['180', '180°'], ['270', '270° (90° orario)']], se: e('ruota') },
        { id: 'kf', et: 'Avanzamenti', sub: '100 = come adesso', u: '%', v: 100, se: e('taglio') }, { id: 'ks', et: 'Giri', sub: '100 = come adesso', u: '%', v: 100, se: e('taglio') },
        { id: 'da', et: 'Numero di adesso', u: 'T', v: 1, se: e('utensile') }, { id: 'a', et: 'Numero nuovo', u: 'T', v: '', se: e('utensile') },
        { id: 'come', et: 'Numeri di riga', tipo: 'scelta', scelte: [['metti', 'Metti N10, N20...'], ['togli', 'Togli i numeri N']], se: e('righe') }, { id: 'passo', et: 'Di quanto in quanto', v: 10, se: x => x.cosa === 'righe' && x.come !== 'togli' }],
      v, () => { if (f) f.aggiorna(); clearTimeout(attesa); attesa = setTimeout(fai, 120); });
      fai();
    }
  };

  // ----- costo del pezzo -----
  A.schermi.costo = {
    titolo: 'Costo del pezzo',
    render(m) {
      const v = A.sezione('costo'), pan = el('div', { class: 'pannello' }), p2 = el('div', { class: 'pannello' }), p3 = el('div', { class: 'pannello' }), esito = el('div', { id: 'cos-esito' });
      if (v.oraria === undefined) v.oraria = String(A.imp().costoOra || 60);
      const eu = x => (Math.abs(x) >= 1e12 ? '—' : x.toLocaleString(window.Lingua ? window.Lingua.locale() : 'it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false })), euro = x => eu(x) + ' €';
      const conti = () => {
        const n = A.numeri(v), kg = O.peso(v.forma || 'tondo', n, n.rho), c = Object.assign({}, v, { kg });
        return { kg, c, r: O.preventivo(c, v.pezzi) };
      };
      const fai = () => {
        const { kg, c, r } = conti(); esito.innerHTML = '';
        esito.appendChild(A.misuratore('Prezzo a pezzo', eu(r.prezzo), '€'));
        esito.appendChild(A.griglia([['Totale', eu(r.totale), '€ per ' + r.pezzi], ['Costo vivo', eu(r.costo), '€ a pezzo'], ['Materiale', eu(r.materiale), kg > 0 ? '€, ' + fmt(kg, kg < 10 ? 3 : 1) + ' kg' : '€'], ['Lavorazione', eu(r.lavoro), '€'], ['Attrezzaggio', eu(r.attrezzaggio), '€ a pezzo'], r.altro ? ['Utensili ed esterni', eu(r.altro), '€'] : null, r.persi ? ['Scarto', eu(r.persi), '€'] : null, ['Ore macchina', fmt(r.ore, 1), 'h']]));
        const Q = [...new Set([1, 5, 10, 50, 100, 500, r.pezzi])].sort((a, b) => a - b);
        esito.appendChild(el('div', { class: 'pannello', style: 'margin-top:10px;padding:4px 8px', html: '<div class="scorri"><table id="cos-tab"><tr><th>Pezzi</th><th>Prezzo a pezzo</th><th>Totale</th></tr>' + Q.map(q => { const x = O.preventivo(c, q); return '<tr' + (q === r.pezzi ? ' style="font-weight:700"' : '') + '><td>' + q + '</td><td>' + euro(x.prezzo) + '</td><td>' + euro(x.totale) + '</td></tr>'; }).join('') + '</table></div>' }));
      };
      const F = [];
      const cambia = () => { F.forEach(f => f && f.aggiorna()); fai(); };
      m.append(esito, el('div', { class: 'sez', testo: 'Tempi e quantità' }), pan);
      const usa = (testo, tipo) => { const R = O.eseguiISO(testo, { modo: tipo === 'tornio' ? 'tornio' : 'fresa' }); if (!(R.tempo > 0)) { A.avviso('Da questo programma non riesco a leggere il tempo'); return; } const t = R.tempo + 0.2 * new Set(R.utensili.map(u => u.t)).size; F[0].metti('ciclo', String(Math.round(t * 10) / 10)); v.ciclo = String(Math.round(t * 10) / 10); A.salva(); cambia(); A.avviso('Tempo preso dal programma'); };
      F.push(A.modulo(pan, [{ id: 'pezzi', et: 'Pezzi', v: 10 }, { id: 'ciclo', et: 'Tempo per pezzo', sub: 'col carico e lo scarico', u: 'min', v: 5 }, { id: 'attrezz', et: 'Attrezzaggio', sub: 'una volta per tutto il lotto', u: 'min', v: 60 }, { id: 'oraria', et: 'Costo orario', u: '€/h' }], v, cambia));
      const salvati = (A.mem.salvati || []).slice(0, 30);
      if (salvati.length) {
        const sel = el('select', { id: 'cos-prog', 'aria-label': 'Prendi il tempo da un programma salvato' }, [el('option', { value: '', testo: 'Prendi il tempo da un programma salvato' })].concat(salvati.map((p, i) => el('option', { value: String(i), testo: p.nome + (p.titolo ? ' · ' + A.scritto(p.titolo) : '') }))));
        sel.addEventListener('change', () => { const p = salvati[Number(sel.value)]; if (sel.value !== '' && p) usa((p.iso || p.righe).join('\n'), p.tipo); sel.value = ''; });
        pan.after(el('div', { class: 'pannello' }, [el('div', { class: 'riga-campo' }, [sel])]));
      }
      m.append(el('div', { class: 'sez', testo: 'Materiale' }), p2, el('div', { class: 'sez', testo: 'Altri costi' }), p3);
      const fo = q => x => (x.forma || 'tondo') === q;
      F.push(A.modulo(p2, [{ id: 'mat', et: 'Materiale', tipo: 'scelta', scelte: () => A.sceltaMateriali('— scegli —') }, { id: 'forma', et: 'Grezzo', tipo: 'scelta', scelte: [['tondo', 'Tondo'], ['tubo', 'Tubo'], ['piatto', 'Piatto / blocco'], ['esagono', 'Esagono']] },
        { id: 'd', et: 'Diametro', u: 'mm', v: 50, se: x => fo('tondo')(x) || fo('tubo')(x) }, { id: 'di', et: 'Diametro interno', u: 'mm', v: 30, se: fo('tubo') }, { id: 'a', et: 'Larghezza', u: 'mm', v: 100, se: fo('piatto') }, { id: 'b', et: 'Spessore', u: 'mm', v: 20, se: fo('piatto') }, { id: 's', et: 'Chiave (su piani)', u: 'mm', v: 30, se: fo('esagono') },
        { id: 'l', et: 'Lunghezza', sub: 'col taglio e il sovrametallo', u: 'mm', v: 60 }, { id: 'rho', et: 'Densità', u: 'kg/dm³', v: 7.85 }, { id: 'prezzoKg', et: 'Prezzo del materiale', u: '€/kg', v: 2 }], v, id => { if (id === 'mat') { const mt = v.mat !== '' ? A.materiale(v.mat) : null; if (mt && mt.rho > 0) F[1].metti('rho', String(mt.rho)); } cambia(); }));
      F.push(A.modulo(p3, [{ id: 'utensili', et: 'Utensili consumati', u: '€ a pezzo', v: 0.5 }, { id: 'esterne', et: 'Lavori esterni', sub: 'trattamento, rettifica...', u: '€ a pezzo', v: 0 }, { id: 'scarto', et: 'Scarto previsto', u: '%', v: 2 }, { id: 'ricarico', et: 'Ricarico', sub: 'guadagno e spese generali', u: '%', v: 20 }], v, cambia));
      m.appendChild(el('div', { class: 'pulsanti' }, [el('button', { class: 'pul sec', id: 'cos-invia', html: A.icona('condividi') + 'Condividi', onclick: () => {
        const { kg, r } = conti(), T = x => (window.Lingua ? window.Lingua.tx(x) : x);
        A.condividi('costo-pezzo.txt', [T('Pezzi') + ': ' + r.pezzi, T('Prezzo a pezzo') + ': ' + euro(r.prezzo), T('Totale') + ': ' + euro(r.totale), T('Materiale') + ': ' + euro(r.materiale) + (kg > 0 ? ' (' + fmt(kg, 3) + ' kg)' : ''), T('Lavorazione') + ': ' + euro(r.lavoro), T('Attrezzaggio') + ': ' + euro(r.attrezzaggio)].join('\n'));
      } })]));
      m.appendChild(A.info('Stima da controllare: il prezzo del materiale e il costo orario sono i tuoi.'));
      fai();
    }
  };

  // ----- problemi e rimedi -----
  A.schermi.rimedi = {
    titolo: 'Problemi e rimedi',
    render(m) {
      const v = A.sezione('rimediVista'), chips = el('div', { class: 'chips' }), lista = el('div', { class: 'elenco', id: 'rim-lista' });
      const cerca = el('input', { id: 'f-rimedi', type: 'search', placeholder: 'Cerca: vibra, bava, maschio...', autocomplete: 'off', spellcheck: 'false' });
      cerca.value = A.trad(A.param.rimedi || ''); A.param.rimedi = null;
      const disegna = () => {
        chips.querySelectorAll('.chip').forEach(b => b.classList.toggle('attiva', b.dataset.op === (v.op || '')));
        const L = O.cercaRimedi(cerca.value.trim() ? '' : v.op || '', cerca.value);
        lista.innerHTML = '';
        if (!L.length) lista.appendChild(el('div', { class: 'vuoto', testo: 'Niente con queste parole. Prova con una parola sola.' }));
        L.forEach(p => lista.appendChild(el('details', { class: 'pannello', 'data-id': p.id, open: L.length === 1 ? '' : null }, [
          el('summary', { style: 'padding:8px 0;font-weight:600;cursor:pointer', testo: p.t }),
          el('ol', { style: 'padding-inline-start:20px;margin:4px 0 10px' }, p.r.map(([c, r]) => el('li', { style: 'margin-bottom:8px' }, [el('b', { testo: c }), el('div', { style: 'color:var(--tenue)', testo: r })]))),
          p.vai ? el('div', { class: 'pulsanti' }, [el('button', { class: 'pul sec', testo: 'Correttore di usura', onclick: () => A.vai(p.vai) })]) : null])));
      };
      O.OP_RIMEDI.forEach(([k, t]) => chips.appendChild(el('button', { class: 'chip', 'data-op': k, testo: t, onclick: () => { v.op = k; cerca.value = ''; A.salva(); disegna(); } })));
      cerca.addEventListener('input', disegna);
      m.append(el('div', { class: 'ctrl', style: 'margin-bottom:10px' }, [cerca]), chips, el('p', { style: 'color:var(--tenue);font-size:13px;margin:0 2px 8px', testo: 'Le cause sono in ordine: prova la prima, cambia una cosa per volta.' }), lista);
      disegna();
    }
  };

  // ----- contapezzi -----
  const due = x => String(x).padStart(2, '0');
  /** Data di fine come si dice in officina: oggi, domani o il giorno. */
  const quando = d => { const o = new Date(), g = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(o.getFullYear(), o.getMonth(), o.getDate())) / 864e5), h = d.getHours() + ':' + due(d.getMinutes()); return g === 0 ? 'oggi ' + h : g === 1 ? 'domani ' + h : d.getDate() + '/' + due(d.getMonth() + 1) + ' ' + h; };
  const durata = min => { const h = Math.floor(min / 60), r = Math.round(min - h * 60); return h ? (r === 60 ? (h + 1) + ' h' : h + ' h ' + r + ' min') : r + ' min'; };
  A.schermi.contapezzi = {
    titolo: 'Contapezzi',
    render(m) {
      const v = A.sezione('contapezzi');
      if (!Array.isArray(v.utensili)) v.utensili = []; if (!Array.isArray(v.tocchi)) v.tocchi = [];
      const usa = el('button', { class: 'pul sec', id: 'cp-ritmo', type: 'button', testo: 'Usa il ritmo vero', hidden: true });
      const conto = el('div', { id: 'cp-conto' }), pan = el('div', { class: 'pannello' }), lista = el('div', { class: 'elenco', id: 'cp-utensili' });
      const piu = n => { O.contaPezzo(v, n); if (n > 0) v.tocchi = v.tocchi.concat(Date.now()).slice(-11); else v.tocchi.pop(); A.salva(); A.vibra(n > 0 ? 20 : 8); disegna(); };
      const disegna = () => {
        const s = O.statoSerie(v), fine = s.mancano === 0;
        conto.innerHTML = '';
        conto.appendChild(A.misuratore('Pezzi fatti', String(s.fatti), O.num(v.daFare) > 0 ? 'di ' + fmt(O.num(v.daFare), 0) : ''));
        // fine prevista (col turno) e ritmo vero, dai tocchi su +1
        const tu = O.leggiTurno(v.turno), fi = s.mancano > 0 && s.minuti >= 0 && !(tu && tu.errore) ? O.fineSerie(s.minuti, new Date(), tu, v.giorni) : null, rit = O.ritmo(v.tocchi);
        if (s.mancano >= 0 || rit > 0) conto.appendChild(A.griglia([s.mancano >= 0 ? ['Mancano', String(s.mancano), 'pezzi'] : null, s.minuti >= 0 ? ['Tempo che manca', durata(s.minuti), ''] : null, fi ? ['Fine prevista', quando(fi), ''] : null, rit > 0 ? ['Ritmo vero', fmt(rit, 1), 'min a pezzo'] : null].filter(Boolean)));
        if (tu && tu.errore) conto.appendChild(el('p', { class: 'errore', testo: tu.errore }));
        const t = O.num(v.tempo); usa.hidden = !(rit > 0 && !(Math.abs(rit - t) <= Math.max(0.1, t * 0.05)));
        if (s.daCambiare.length) conto.appendChild(el('div', { class: 'esito grande fuori', role: 'alert', testo: 'Cambia il tagliente: ' + s.daCambiare.map(u => A.scritto(u.nome)).join(', ') }));
        else if (fine) conto.appendChild(el('div', { class: 'esito grande buona', testo: 'Serie finita.' }));
        lista.innerHTML = '';
        s.utensili.forEach((u, i) => lista.appendChild(el('div', { class: 'elem', style: 'cursor:default' }, [
          el('span', { class: 't' }, [el('b', { testo: A.scritto(u.nome) }), el('small', { style: 'white-space:normal', testo: u.fatti + ' di ' + u.vita + ' pezzi' }),
            el('span', { class: 'esito ' + (u.stato === 'ok' ? 'buona' : 'fuori'), testo: u.stato === 'cambia' ? 'Da cambiare' : u.stato === 'presto' ? 'Quasi finito: restano ' + u.restano : 'Restano ' + u.restano })]),
          el('button', { class: 'pul sec', style: 'flex:0 0 auto;width:auto;padding:9px 12px', testo: 'Cambiato', onclick: () => { v.utensili[i].fatti = 0; A.salva(); disegna(); } }),
          el('button', { class: 'icona-pul', 'aria-label': 'Togli ' + A.scritto(u.nome), html: A.icona('cestino'), onclick: () => { v.utensili.splice(i, 1); A.salva(); disegna(); } })])));
        if (!s.utensili.length) lista.appendChild(el('div', { class: 'vuoto', testo: 'Nessun utensile: aggiungi quelli che si consumano prima.' }));
      };
      m.append(conto, el('div', { class: 'pulsanti' }, [el('button', { class: 'pul', id: 'cp-piu', style: 'flex:3;padding:22px;font-size:20px', testo: '+1 pezzo', onclick: () => piu(1) }),
        el('button', { class: 'pul sec', id: 'cp-meno', 'aria-label': 'Togli un pezzo', testo: '−1', onclick: () => piu(-1) })]), pan);
      const fp = A.modulo(pan, [{ id: 'daFare', et: 'Pezzi da fare' }, { id: 'tempo', et: 'Tempo per pezzo', sub: 'col carico e lo scarico', u: 'min' }, { id: 'turno', et: 'Orario di lavoro', sub: 'vuoto = giorno e notte', tipo: 'testo', ph: () => '6-14' },
        { id: 'giorni', et: 'Giorni di lavoro', tipo: 'scelta', scelte: [['5', 'Da lunedì a venerdì'], ['6', 'Da lunedì a sabato'], ['7', 'Tutti i giorni']], v: '5' }], v, disegna);
      usa.addEventListener('click', () => { const r = O.ritmo(v.tocchi); if (r > 0) { fp.metti('tempo', String(Math.round(r * 10) / 10)); A.salva(); disegna(); } });
      pan.appendChild(usa);
      m.append(el('div', { class: 'sez', testo: 'Durata dei taglienti' }), lista);
      const n = {}, p2 = el('div', { class: 'pannello' }); m.appendChild(p2);
      const f = A.modulo(p2, [{ id: 'nome', et: 'Utensile', tipo: 'testo', ph: () => 'T1 sgrossatura' }, { id: 'vita', et: 'Dura', sub: 'pezzi per tagliente', u: 'pezzi' }], n);
      m.appendChild(el('div', { class: 'pulsanti' }, [el('button', { class: 'pul sec', id: 'cp-agg', testo: 'Aggiungi utensile', onclick: () => {
        const vita = Math.floor(O.num(n.vita));
        if (!(vita > 0)) { A.avviso('Scrivi quanti pezzi dura il tagliente'); return; }
        v.utensili.push({ nome: String(n.nome || '').trim() || 'T' + (v.utensili.length + 1), vita, fatti: 0 }); A.salva(); f.metti('nome', ''); f.metti('vita', ''); disegna();
      } }), el('button', { class: 'pul peric', id: 'cp-zero', testo: 'Azzera i pezzi', onclick: () => { const prima = v.fatti; v.fatti = 0; v.tocchi = []; A.salva(); disegna(); A.avviso('Azzerati ' + (prima || 0) + ' pezzi. I taglienti restano.'); } })]));
      disegna();
    }
  };
})();
