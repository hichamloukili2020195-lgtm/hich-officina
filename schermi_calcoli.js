// ===== Hich-Officina: calcolatrice di taglio, utensili e dati di taglio, tolleranze =====
(function () {
  'use strict';
  const A = window.App, O = A.O, el = A.el, fmt = A.fmt, arrot = A.arrot;
  const selMat = { id: 'mat', et: 'Materiale', tipo: 'scelta', scelte: () => A.sceltaMateriali('— scegli —') };

  // ----- calcolatori -----
  // calc(v numeri, grezzi) -> {gauge:[et,val,u], ris:[[et,val,u]], avviso, html, errore} | null
  const CALC = [
    { id: 'utensile', t: 'Per utensile', speciale: m => renderUtensile(m) },
    {
      id: 'fresa', t: 'Fresatura',
      campi: [selMat, { id: 'd', et: 'Diametro fresa', u: 'mm', v: 10 }, { id: 'z', et: 'Taglienti', u: 'z', v: 3 },
        { id: 'vc', et: 'Velocità di taglio Vc', u: 'm/min', v: 180 }, { id: 'fz', et: 'Avanzamento al dente', u: 'mm', v: 0.04 },
        { id: 'ap', et: 'Profondità ap', sub: 'facoltativa', u: 'mm', v: '' }, { id: 'ae', et: 'Larghezza ae', sub: 'facoltativa', u: 'mm', v: '' }],
      mat: (m, v) => { const r = O.datiTaglio(m, { tipo: 'fresa', d: O.num(v.d) || 10, z: 1 }); return { vc: r.vc, fz: arrot(r.fz, 3) }; },
      ricalcolaMat: ['d'],
      calc(v) {
        if (!(v.d > 0 && v.vc > 0 && v.z > 0 && v.fz > 0)) return null;
        const r = O.fresatura(v);
        return { gauge: ['Velocità mandrino (n)', fmt(r.n, 0), 'giri/min'],
          ris: [['Avanzamento al dente', fmt(v.fz, 3), 'mm/dente'], ['Avanzamento lineare', fmt(r.vf, 0), 'mm/min'],
            r.q !== undefined ? ['Truciolo asportato', fmt(r.q, 1), 'cm³/min'] : null] };
      },
      nota: 'Con il materiale: Vc e fz della fresa in metallo duro (fz adattato al diametro, come nel programma parametrico).'
    },
    {
      id: 'tornio', t: 'Tornitura',
      campi: [selMat, { id: 'd', et: 'Diametro', u: 'mm', v: 50 }, { id: 'vc', et: 'Velocità di taglio Vc', u: 'm/min', v: 200 },
        { id: 'f', et: 'Avanzamento', u: 'mm/giro', v: 0.2 }, { id: 'nmax', et: 'Giri massimi', u: 'giri/min', v: '', ph: () => A.imp().nmaxTornio },
        { id: 'r', et: 'Raggio punta', u: 'mm', v: 0.8 }, { id: 'ap', et: 'Profondità ap', u: 'mm', v: 2 }, { id: 'l', et: 'Lunghezza di taglio', u: 'mm', v: 100 }],
      mat: m => (m.lvc > 0 ? { vc: m.lvc, f: m.lf } : {}),
      calc(v) {
        if (!(v.d > 0 && v.vc > 0 && v.f > 0)) return null;
        const r = O.tornitura(Object.assign({}, v, { nmax: v.nmax > 0 ? v.nmax : A.imp().nmaxTornio }));
        return { gauge: ['Velocità mandrino (n)', fmt(r.n, 0), 'giri/min'],
          ris: [['Avanzamento', fmt(r.vf, 0), 'mm/min'], r.ra !== undefined ? ['Ra teorica', fmt(r.ra, 2), 'µm ' + O.rugositaN(r.ra)] : null,
            r.tempo !== undefined ? ['Tempo passata', fmt(r.tempo * 60, 0), 's'] : null, r.q !== undefined ? ['Truciolo', fmt(r.q, 1), 'cm³/min'] : null],
          avviso: r.limitato ? 'Giri limitati al massimo: la Vc vera è ' + fmt(r.vcReale, 0) + ' m/min.' : '' };
      },
      nota: 'Ra teorica = f² / (32 · r): la finitura vera è sempre un po\' peggiore.'
    },
    {
      id: 'foro', t: 'Foratura',
      campi: [selMat, { id: 'tipo', et: 'Punta', tipo: 'scelta', scelte: [['puntaMD', 'Metallo duro'], ['puntaHSS', 'HSS-Co'], ['puntaIns', 'A inserti'], ['centrino', 'Centrino']] },
        { id: 'd', et: 'Diametro punta', u: 'mm', v: 8.5 }, { id: 'vc', et: 'Velocità di taglio Vc', u: 'm/min', v: 80 },
        { id: 'f', et: 'Avanzamento', u: 'mm/giro', v: 0.15 }, { id: 'prof', et: 'Profondità foro', u: 'mm', v: '' }],
      mat: (m, v) => { const r = O.datiTaglio(m, { tipo: v.tipo || 'puntaMD', d: O.num(v.d) || 10 }); return r ? { vc: r.vc, f: arrot(r.fn, 3) } : {}; },
      ricalcolaMat: ['tipo', 'd'],
      calc(v, g) {
        if (!(v.d > 0 && v.vc > 0 && v.f > 0)) return null;
        const r = O.foratura(v);
        const mezzo = g.tipo === 'puntaHSS' ? 59 : g.tipo === 'centrino' ? 45 : 70;   // punta a 118, 90 o 140 gradi
        const punta = g.tipo === 'puntaIns' ? 0 : v.d / (2 * Math.tan(mezzo * Math.PI / 180));
        return { gauge: ['Velocità mandrino (n)', fmt(r.n, 0), 'giri/min'],
          ris: [['Avanzamento', fmt(r.vf, 0), 'mm/min'], punta > 0 ? ['Altezza della punta ' + 2 * mezzo + '°', fmt(punta, 2), 'mm'] : null,
            v.prof > 0 ? ['Tempo', fmt((v.prof + punta) / r.vf * 60, 0), 's'] : null],
          avviso: v.prof > 5 * v.d && g.tipo !== 'puntaIns' ? 'Foro oltre 5 D: scarico del truciolo (ciclo a beccate) o punta lunga con refrigerante interno.' : '' };
      }
    },
    {
      id: 'maschio', t: 'Maschiatura',
      campi: [{ id: 'fil', et: 'Filetto', tipo: 'scelta', scelte: [['', '— scegli —']].concat(O.FILETTI_GROSSI.map(f => [f[0] + 'x' + f[1], 'M' + f[0] + ' x ' + f[1]]))
        .concat(O.FILETTI_FINI.map(f => [f[0] + 'x' + f[1], 'M' + f[0] + ' x ' + f[1] + ' fine'])) },
      selMat, { id: 'd', et: 'Diametro nominale', u: 'mm', v: 10 }, { id: 'p', et: 'Passo', u: 'mm', v: 1.5 }, { id: 'vc', et: 'Velocità di taglio Vc', u: 'm/min', v: 10 }],
      mat: m => ({ vc: m.tvc }),
      scelta(id, v, f) { if (id === 'fil' && v.fil) { const [d, p] = v.fil.split('x'); f.metti('d', d); f.metti('p', p); } },
      calc(v) {
        if (!(v.d > 0 && v.p > 0)) return null;
        const f = O.filetto(v.d, v.p), n = v.vc > 0 ? O.giri(v.vc, v.d) : NaN;
        return { gauge: ['Velocità mandrino (n)', fmt(n, 0), 'giri/min'],
          ris: [['Avanzamento', fmt(n * v.p, 0), 'mm/min'], ['Preforo maschio a taglio', fmt(f.preforo, 2), 'mm'],
            ['Preforo maschio a rullare', fmt(v.d - 0.45 * v.p, 2), 'mm'], ['Nocciolo madrevite D1', fmt(f.nocciolo, 3), 'mm']] };
      },
      nota: 'Preforo a rullare indicativo (D - 0,45 P): vale quello del costruttore del maschio.'
    },
    {
      id: 'filetto', t: 'Filettatura al tornio',
      campi: [{ id: 'tipo', et: 'Tipo', tipo: 'scelta', scelte: [['est', 'Esterno (vite)'], ['int', 'Interno (madrevite)']] },
        { id: 'd', et: 'Diametro nominale', u: 'mm', v: 20 }, { id: 'p', et: 'Passo', u: 'mm', v: 2.5 }, { id: 'n', et: 'Numero passate', v: 8 }],
      calc(v, g) {
        if (!(v.d > 0 && v.p > 0 && v.n >= 1)) return null;
        if (v.n > O.MAX_PAS_FIL) return { errore: 'Troppe passate di filettatura: al massimo ' + O.MAX_PAS_FIL + '.' };
        const f = O.filetto(v.d, v.p), est = g.tipo !== 'int', h = est ? f.hEsterno : f.hInterno;
        const pas = O.passateFiletto(h, Math.round(v.n));
        return { ris: [['Profondità radiale', fmt(h, 3), 'mm'], [est ? 'Diametro di fondo' : 'Si parte da D1', fmt(est ? v.d - 2 * h : f.nocciolo, 3), 'mm'], ['Diametro medio', fmt(f.medio, 3), 'mm']],
          html: '<div class="scorri"><table><tr><th>Passata</th><th>Prof.</th><th>Incremento</th><th>X</th></tr>' + pas.map((pr, i) => '<tr><td>' + (i + 1) + '</td><td>' + fmt(pr, 3) +
            '</td><td>' + fmt(i ? pr - pas[i - 1] : pr, 3) + '</td><td>' + fmt(est ? v.d - 2 * pr : f.nocciolo + 2 * pr, 3) + '</td></tr>').join('') + '</table></div>' };
      },
      nota: 'Passate a sezione di truciolo costante, poi una passata a vuoto.'
    },
    {
      id: 'cono', t: 'Cono',
      campi: [{ id: 'D', et: 'Diametro maggiore', u: 'mm', v: 30 }, { id: 'dm', et: 'Diametro minore', u: 'mm', v: 20 }, { id: 'l', et: 'Lunghezza', u: 'mm', v: 40 }],
      calc(v) {
        if (!(v.D > 0 && v.dm >= 0 && v.l > 0) || v.dm > v.D) return null;
        const c = O.cono(v.D, v.dm, v.l);
        return { ris: [['Semiangolo', fmt(c.semiangolo, 4), '°'], ['Angolo del cono', fmt(c.angolo, 4), '°'],
          ['Conicità', c.rapporto > 0 ? '1:' + fmt(1 / c.rapporto, 2) : '—'], ['Pendenza', fmt(c.rapporto / 2 * 100, 2), '%']] };
      }
    },
    {
      id: 'cerchio', t: 'Fori su cerchio',
      campi: [{ id: 'dc', et: 'Diametro circonferenza', u: 'mm', v: 80 }, { id: 'n', et: 'Numero fori', v: 6 }, { id: 'a', et: 'Angolo primo foro', u: '°', v: 0 }],
      calc(v) {
        if (!(v.dc > 0 && v.n >= 1 && v.n <= 360)) return null;
        const n = Math.round(v.n), p = O.foriSuCerchio(v.dc, n, v.a || 0);
        return { ris: [['Distanza tra due fori', fmt(v.dc * Math.sin(Math.PI / n), 3), 'mm'], ['Angolo tra i fori', fmt(360 / n, 4), '°']],
          html: '<div class="scorri"><table><tr><th>Foro</th><th>X</th><th>Y</th></tr>' + p.map(q => '<tr><td>' + q.n + '</td><td>' + fmt(q.x, 3) + '</td><td>' + fmt(q.y, 3) + '</td></tr>').join('') + '</table></div>' };
      }
    },
    {
      id: 'peso', t: 'Peso del grezzo',
      campi: [selMat, { id: 'forma', et: 'Forma', tipo: 'scelta', scelte: [['tondo', 'Tondo'], ['tubo', 'Tubo'], ['piatto', 'Piatto / blocco'], ['esagono', 'Esagono']] },
        { id: 'd', et: 'Diametro', u: 'mm', v: 50, se: v => v.forma === 'tondo' || v.forma === 'tubo' || !v.forma },
        { id: 'di', et: 'Diametro interno', u: 'mm', v: 30, se: v => v.forma === 'tubo' },
        { id: 'a', et: 'Larghezza', u: 'mm', v: 100, se: v => v.forma === 'piatto' }, { id: 'b', et: 'Spessore', u: 'mm', v: 20, se: v => v.forma === 'piatto' },
        { id: 's', et: 'Chiave (su piani)', u: 'mm', v: 30, se: v => v.forma === 'esagono' },
        { id: 'l', et: 'Lunghezza', u: 'mm', v: 200 }, { id: 'rho', et: 'Densità', u: 'kg/dm³', v: 7.85 }],
      mat: m => ({ rho: m.rho }),
      calc(v, g) {
        if (!(v.l > 0 && v.rho > 0)) return null;
        const kg = O.peso(g.forma || 'tondo', v, v.rho);
        if (!(kg > 0)) return null;
        return { gauge: ['Peso', fmt(kg, kg < 10 ? 3 : 2), 'kg'], ris: [['Peso al metro', fmt(kg / v.l * 1000, 2), 'kg/m'], ['Volume', fmt(kg / v.rho, 3), 'dm³']] };
      }
    },
    {
      id: 'triangolo', t: 'Triangolo rettangolo',
      campi: [{ id: 'a', et: 'Cateto a', sub: 'opposto all\'angolo α', u: 'mm', v: 10 }, { id: 'b', et: 'Cateto b', u: 'mm', v: '' },
        { id: 'c', et: 'Ipotenusa c', u: 'mm', v: '' }, { id: 'A', et: 'Angolo α', u: '°', v: 30 }],
      calc(v) {
        const r = O.triangolo(v);
        if (!r) return { errore: 'Scrivi due dati: due lati, oppure un lato e l\'angolo (minore di 90°). Lascia vuoti gli altri.' };
        return { ris: [['Cateto a', fmt(r.a, 4), 'mm'], ['Cateto b', fmt(r.b, 4), 'mm'], ['Ipotenusa c', fmt(r.c, 4), 'mm'], ['Angolo α', fmt(r.A, 4), '°'], ['Angolo β', fmt(r.B, 4), '°']] };
      },
      nota: 'Si usano i primi due dati scritti, in quest\'ordine: a e b, a e c, b e c, angolo e un lato.'
    },
    {
      id: 'rugo', t: 'Rugosità e avanzamento',
      campi: [{ id: 'ra', et: 'Ra voluta', u: 'µm', v: 1.6 }, { id: 'r', et: 'Raggio punta', u: 'mm', v: 0.8 }],
      calc(v) {
        if (!(v.ra > 0 && v.r > 0)) return null;
        const f = Math.sqrt(v.ra / 1000 * 32 * v.r);
        return { gauge: ['Avanzamento massimo', fmt(f, 3), 'mm/giro'], ris: [['Classe', O.rugositaN(v.ra)], ['Avanzamento consigliato', fmt(f * 0.8, 3), 'mm/giro']] };
      },
      nota: 'Dalla formula teorica Ra = f² / (32 · r); il consigliato tiene un margine del 20%.'
    },
    {
      id: 'seno', t: 'Barra seno',
      campi: [{ id: 'L', et: 'Interasse della barra', tipo: 'scelta', scelte: [['100', '100 mm'], ['200', '200 mm'], ['150', '150 mm'], ['300', '300 mm'], ['125', '125 mm (5")'], ['250', '250 mm (10")']], v: '100' },
        { id: 'ang', et: 'Angolo da ottenere', sub: 'oppure scrivi l\'altezza sotto', u: '°', v: 30 }, { id: 'h', et: 'Altezza dei blocchetti', sub: 'per trovare l\'angolo', u: 'mm', v: '' }, { id: 'serie', et: 'Cassetta dei blocchetti', tipo: 'scelta', scelte: () => A.SERIE_BLOCCHETTI, v: '87' }],
      calc(v, g) {
        const r = O.barraSeno(Number(g.L), v.ang, v.h);
        if (!r) return { errore: 'Scrivi un angolo tra 0° e 90°, oppure un\'altezza minore dell\'interasse.' };
        return { gauge: [v.ang > 0 ? 'Altezza dei blocchetti' : 'Angolo', v.ang > 0 ? fmt(r.altezza, 4) : fmt(r.angolo, 4), v.ang > 0 ? 'mm' : '°'], ris: [['Altezza', fmt(r.altezza, 4), 'mm'], ['Angolo', fmt(r.angolo, 4), '°'], ['Blocchetti', A.rigaBlocchetti(r.altezza, g.serie) || '—', 'mm'], ['Errore per 0,01 mm di altezza', fmt(Math.abs(0.01 / Number(g.L) / Math.cos(r.angolo * Math.PI / 180)) * 180 / Math.PI * 3600, 1), '″']] };
      },
      nota: 'Altezza = interasse x seno(angolo). Il pezzo si appoggia sulla barra, i blocchetti sotto il rullo alto.'
    },
    {
      id: 'ingr', t: 'Ingranaggi e divisore',
      campi: [{ id: 'm', et: 'Modulo', u: 'mm', v: 2 }, { id: 'z', et: 'Numero di denti', v: 30 }, { id: 'z2', et: 'Denti della ruota accoppiata', sub: 'facoltativo, per l\'interasse', v: '' },
        { id: 'al', et: 'Angolo di pressione', u: '°', v: 20 }, { id: 'rd', et: 'Rapporto del divisore', sub: 'di solito 40', v: 40 }],
      calc(v) {
        const g = O.ingranaggio(v.m, v.z, v.al);
        if (!g) return { errore: 'Scrivi il modulo e un numero intero di denti (almeno 6).' };
        const ris = [['Diametro primitivo', fmt(g.primitivo, 3), 'mm'], ['Diametro esterno (da tornire)', fmt(g.esterno, 3), 'mm'], ['Diametro di fondo', fmt(g.fondo, 3), 'mm'], ['Altezza del dente', fmt(g.altezzaDente, 3), 'mm'],
          ['Passo', fmt(g.passo, 4), 'mm'], ['Spessore del dente', fmt(g.spessoreDente, 3), 'mm'], ['Diametro di base', fmt(g.base, 3), 'mm']];
        if (v.z2 > 0) ris.push(['Interasse con ' + fmt(v.z2) + ' denti', fmt(g.interasseCon(v.z2), 3), 'mm'], ['Rapporto di trasmissione', fmt(v.z2 / v.z, 4)]);
        const d = O.divisore(v.rd, v.z);
        if (d) ris.push(['Divisore ' + fmt(v.rd) + ':1 per ' + fmt(v.z) + ' divisioni', (d.interi ? d.interi + (d.interi === 1 ? ' giro' : ' giri') : '') + (d.frazione ? (d.interi ? ' e ' : '') + d.frazione[0] + '/' + d.frazione[1] + (d.interi ? ' di giro' : ' di giro') : '')]);
        return { gauge: ['Diametro esterno', fmt(g.esterno, 3), 'mm'], ris };
      },
      nota: 'Denti dritti, dente normale (addendum = modulo). Il divisore da la frazione di giro: sul disco si conta il numero di fori che corrisponde.'
    },
    {
      id: 'dilat', t: 'Dilatazione termica',
      campi: [{ id: 'mt', et: 'Materiale', tipo: 'scelta', scelte: O.DILATAZIONE.map(x => [x[0], x[0]]), v: 'Acciaio' }, { id: 'L', et: 'Lunghezza', u: 'mm', v: 100 },
        { id: 't1', et: 'Temperatura di riferimento', u: '°C', v: 20 }, { id: 't2', et: 'Temperatura del pezzo', u: '°C', v: 35 }],
      calc(v, g) {
        const a = (O.DILATAZIONE.find(x => x[0] === g.mt) || [])[1];
        const r = O.dilatazione(a, v.L, v.t1, v.t2);
        if (!r) return null;
        return { gauge: ['Variazione di lunghezza', fmt(r.delta, 1), 'µm'], ris: [['Lunghezza a ' + fmt(v.t2) + ' °C', fmt(r.finale, 4), 'mm'], ['Coefficiente', fmt(a * 1e6, 1), '10⁻⁶/K']] };
      },
      nota: 'Si misura a 20 °C: un pezzo di alluminio lungo 100 mm a 35 °C è più lungo di 35 µm. Valori medi.'
    },
    {
      id: 'potenza', t: 'Potenza e coppia del mandrino',
      campi: [selMat, { id: 'ap', et: 'Profondità di passata', u: 'mm', v: 5 }, { id: 'ae', et: 'Larghezza di passata', u: 'mm', v: 10 }, { id: 'vf', et: 'Avanzamento', u: 'mm/min', v: 800 },
        { id: 'n', et: 'Giri', u: 'giri/min', v: 3000 }, { id: 'kc', et: 'Forza specifica di taglio kc', u: 'N/mm²', v: 2000 }, { id: 'eta', et: 'Rendimento', v: 0.8 }],
      mat: m => ({ kc: O.kcMateriale(m) }),
      calc(v) {
        const r = O.potenzaTaglio(v.ap, v.ae, v.vf, v.kc, v.eta, v.n);
        if (!r) return null;
        return { gauge: ['Potenza al mandrino', fmt(r.potenzaMandrino, 2), 'kW'], ris: [['Asportazione', fmt(r.asportazione, 2), 'cm³/min'], ['Potenza al tagliente', fmt(r.potenzaTaglio, 2), 'kW'], ['Coppia', fmt(r.coppia, 1), 'Nm']] };
      },
      nota: 'Stima: P = ap · ae · vf · kc / 60 · 10⁶, divisa per il rendimento. kc dipende dal materiale e dallo spessore del truciolo: confrontala con la potenza e la coppia della macchina alla velocità usata.'
    },
    {
      id: 'tempo', t: 'Tempo di lavoro',
      campi: [{ id: 'L', et: 'Lunghezza del percorso', u: 'mm', v: 120 }, { id: 'vf', et: 'Avanzamento', u: 'mm/min', v: 300 }, { id: 'p', et: 'Numero di passate', v: 3 }, { id: 'np', et: 'Numero di pezzi', v: 1 }],
      calc(v) {
        const r = O.tempoTaglio(v.L, v.vf, v.p);
        if (!r) return null;
        const n = Math.max(1, Math.round(v.np || 1));
        return { gauge: ['Tempo di taglio', fmt(r.minuti, 2), 'min'], ris: [['Per ' + n + (n === 1 ? ' pezzo' : ' pezzi'), fmt(r.minuti * n, 2), 'min'], ['Ore', fmt(r.minuti * n / 60, 2), 'h']] };
      },
      nota: 'Solo il tempo con l\'utensile in presa: rapidi, cambi utensile e carico del pezzo si aggiungono.'
    },
    {
      id: 'pollici', t: 'Pollici e mm',
      campi: [{ id: 'poll', et: 'Pollici', sub: 'anche 1 1/4 o 3/8', tipo: 'testo', v: '1/2' }, { id: 'mm', et: 'Millimetri', u: 'mm', v: 12 }],
      calc(v, g) {
        const pol = leggiPollici(g.poll), ris = [];
        if (isFinite(pol)) ris.push([g.poll + '"', fmt(pol * 25.4, 4), 'mm']);
        if (v.mm > 0) { ris.push([fmt(v.mm, 3) + ' mm', fmt(v.mm / 25.4, 4), 'pollici']); ris.push(['Frazione più vicina', frazione(v.mm / 25.4)]); }
        return ris.length ? { ris } : null;
      }
    },
    {
      id: 'treFili', t: 'Filetto sui tre fili',
      campi: [{ id: 'd', et: 'Diametro nominale', u: 'mm', v: 20 }, { id: 'p', et: 'Passo', u: 'mm', v: 2.5 }, { id: 'w', et: 'Diametro dei fili', sub: 'vuoto = filo ideale', u: 'mm', v: '' }, { id: 'm', et: 'Misura letta', sub: 'sopra i fili, facoltativa', u: 'mm', v: '' }],
      calc(v) {
        const r = O.treFili(v.d, v.p, v.w, v.m);
        if (!r) return { errore: 'Scrivi diametro e passo del filetto.' };
        const ris = [r.mMax ? ['Misura minima 6g', fmt(r.mMin, 3), 'mm'] : null, r.mMax ? ['Misura massima 6g', fmt(r.mMax, 3), 'mm'] : null, ['Filo ideale', fmt(r.ideale, 3), 'mm'], ['Misura senza tolleranza', fmt(r.nominale, 3), 'mm'], ['Diametro medio', fmt(r.d2, 3), 'mm']];
        if (r.d2Letto) ris.push(['Diametro medio trovato', fmt(r.d2Letto, 3), 'mm']);
        const E = { buono: 'Filetto buono: dentro la tolleranza 6g.', grosso: 'Filetto ancora grosso: togli ' + fmt(v.m - r.mMax, 3) + ' mm almeno, meglio ' + fmt(v.m - (r.mMax + r.mMin) / 2, 3) + ' mm sul diametro.', piccolo: 'Filetto troppo piccolo: è fuori tolleranza 6g.' }[r.esito];
        return { gauge: r.mMax ? ['Misura sopra i fili (centro 6g)', fmt((r.mMax + r.mMin) / 2, 3), 'mm'] : ['Misura sopra i fili', fmt(r.nominale, 3), 'mm'], ris,
          avviso: r.adatto ? E : 'Fili di questo diametro non toccano bene i fianchi: usa un filo vicino a ' + fmt(r.ideale, 2) + ' mm.' };
      },
      nota: 'Filetto metrico esterno a 60°, un filo da una parte e due dall\'altra, micrometro a piattelli. Limiti 6g secondo ISO 965.'
    },
    {
      id: 'eccentrico', t: 'Eccentrico sulle 3 griffe',
      campi: [{ id: 'd', et: 'Diametro serrato', u: 'mm', v: 50 }, { id: 'e', et: 'Eccentricità', sub: 'distanza tra i due assi', u: 'mm', v: 3 }],
      calc(v) {
        const r = O.eccentrico(v.d, v.e);
        if (!r) return { errore: 'Scrivi il diametro e un\'eccentricità minore del raggio.' };
        return { gauge: ['Spessore sotto una griffa', fmt(r.spessore, 2), 'mm'], ris: [['Il comparatore deve segnare', fmt(r.comparatore, 2), 'mm'], ['Formula rapida (1,5 x e)', fmt(r.semplice, 2), 'mm']] };
      },
      nota: 'Autocentrante a 3 griffe. Controlla col comparatore: se manca 0,1 mm di eccentricità aggiungi circa 0,15 mm di spessore. Giri bassi: il pezzo è sbilanciato.'
    },
    {
      id: 'chiave', t: 'Esagono o quadro dal tondo',
      campi: [{ id: 'n', et: 'Forma', tipo: 'scelta', scelte: [['6', 'Esagono'], ['4', 'Quadro'], ['8', 'Ottagono']], v: '6' }, { id: 's', et: 'Misura tra i piani', sub: 'la chiave', u: 'mm', v: 24 }, { id: 'd', et: 'Tondo che hai', sub: 'facoltativo', u: 'mm', v: '' }],
      calc(v, g) {
        const r = O.poligonoDalTondo(Number(g.n) || 6, v.s, v.d);
        if (!r) return { errore: 'Scrivi la misura tra i piani oppure il tondo.' };
        return { gauge: v.s > 0 ? ['Tondo minimo a spigoli vivi', fmt(r.tondo, 2), 'mm'] : ['Misura massima tra i piani', fmt(r.piani, 2), 'mm'], ris: [['Da togliere per ogni piano', fmt(r.passata, 3), 'mm'], ['Larghezza del piano', fmt(r.lato, 2), 'mm'], ['Angolo tra i piani', fmt(360 / (Number(g.n) || 6), 1), '°']],
          avviso: r.passata < 0 ? 'Il tondo è più piccolo della misura tra i piani: non basta.' : r.vivo ? '' : 'Con questo tondo gli spigoli restano smussati.' };
      },
      nota: 'La passata si conta dal punto più alto del tondo, un piano per volta sul divisore.'
    },
    {
      id: 'coppia', t: 'Coppia di serraggio viti',
      campi: [{ id: 'fil', et: 'Vite', tipo: 'scelta', scelte: O.FILETTI_GROSSI.map(f => [f[0] + 'x' + f[1], 'M' + fmt(f[0]) + ' x ' + fmt(f[1])]), v: '10x1.5' }, { id: 'cl', et: 'Classe', tipo: 'scelta', scelte: [['5.8', '5.8'], ['8.8', '8.8'], ['10.9', '10.9'], ['12.9', '12.9'], ['A2-70', 'Inox A2-70'], ['A4-80', 'Inox A4-80']], v: '8.8' },
        { id: 'mu', et: 'Stato della vite', tipo: 'scelta', scelte: [['0.14', 'Leggermente oliata'], ['0.12', 'Oliata'], ['0.1', 'Ingrassata'], ['0.18', 'Asciutta']], v: '0.14' }],
      calc(v, g) {
        const [d, p] = String(g.fil || '10x1.5').split('x').map(Number), r = O.coppiaVite(d, p, g.cl || '8.8', Number(g.mu) || 0.14);
        if (!r) return null;
        return { gauge: ['Coppia di serraggio', fmt(r.coppia, r.coppia < 20 ? 1 : 0), 'Nm'], ris: [['Forza che stringe', fmt(r.precarico, 1), 'kN'], ['Sezione resistente', fmt(r.sezione, 1), 'mm²']] };
      },
      nota: 'Valore massimo indicativo per viti intere in acciaio (90% dello snervamento). Per alluminio, ghisa o filetti corti stringi meno. Vale sempre quello che dice il costruttore della macchina.'
    },
    {
      id: 'centro3', t: 'Centro da tre punti',
      campi: [{ id: 'x1', et: 'Punto 1 X', u: 'mm', v: 0 }, { id: 'y1', et: 'Punto 1 Y', u: 'mm', v: 20 }, { id: 'x2', et: 'Punto 2 X', u: 'mm', v: 20 }, { id: 'y2', et: 'Punto 2 Y', u: 'mm', v: 0 }, { id: 'x3', et: 'Punto 3 X', u: 'mm', v: -20 }, { id: 'y3', et: 'Punto 3 Y', u: 'mm', v: 0 },
        { id: 'dt', et: 'Diametro del tastatore', sub: 'facoltativo', u: 'mm', v: '' }, { id: 'lato', et: 'Hai toccato', tipo: 'scelta', scelte: [['in', 'Dentro un foro'], ['out', 'Fuori da un perno']], v: 'in' },
        { id: 'l', et: 'Pezzo storto: distanza tra le letture', u: 'mm', v: '' }, { id: 'df', et: 'Differenza tra le letture', u: 'mm', v: '' }],
      calc(v, g) {
        const r = O.centroTrePunti([{ x: v.x1, y: v.y1 }, { x: v.x2, y: v.y2 }, { x: v.x3, y: v.y3 }], v.dt, g.lato !== 'out'), s = O.storto(v.l, v.df);
        const storto = s ? [['Pezzo storto di', fmt(s.gradi, 4), '°'], ['Storto ogni 100 mm', fmt(s.per100, 3), 'mm']] : [];
        if (!r) return s ? { ris: storto } : { errore: 'Scrivi X e Y dei tre punti.' };
        if (r.errore) return { errore: r.errore, ris: storto };
        return { ris: [['Centro X', fmt(r.x, 3), 'mm'], ['Centro Y', fmt(r.y, 3), 'mm'], ['Diametro', fmt(r.d, 3), 'mm']].concat(storto) };
      },
      nota: 'Tre punti ben distanti sul bordo, letti con la stessa altezza Z. Pezzo storto: tocca lo stesso lato in due punti e scrivi distanza e differenza; l\'angolo serve per raddrizzare il pezzo o per la rotazione G68.'
    },
    {
      id: 'barre', t: 'Taglio delle barre',
      campi: [{ id: 'L', et: 'Lunghezza della barra', u: 'mm', v: 3000 }, { id: 'lama', et: 'Larghezza del taglio', sub: 'lama della sega', u: 'mm', v: 2 }, { id: 'presa', et: 'Spezzone che si perde', sub: 'presa della morsa', u: 'mm', v: 50 },
        { id: 'elenco', et: 'Pezzi: lunghezza x quantità, uno per riga', tipo: 'area', mono: true, righe: 5, v: '420 x 5\n255 x 8\n120 x 10' }],
      calc(v, g) {
        const r = O.taglioBarre(g.elenco, v.L, v.lama, v.presa);
        if (r.errore) return { errore: r.errore };
        const riga = b => { const m = new Map(); b.pezzi.forEach(l => m.set(l, (m.get(l) || 0) + 1)); return [...m].map(([l, n]) => n + ' x ' + fmt(l, 1)).join(' + '); }, G = [];
        r.barre.forEach(b => { const t = riga(b), u = G[G.length - 1]; if (u && u.t === t) u.n++; else G.push({ t, n: 1, a: b.avanzo }); });   // barre uguali: una riga sola
        return { gauge: ['Barre che servono', String(r.barre.length), ''], ris: [['Pezzi', String(r.nPezzi), ''], ['Materiale usato', fmt(r.usato, 1), '%'], ['Avanzo dell\'ultima barra', fmt(r.barre[r.barre.length - 1].avanzo, 0), 'mm']],
          html: '<div class="scorri"><table><tr><th>Barre</th><th>Tagli</th><th>Avanzo</th></tr>' + G.map(q => '<tr><td>' + q.n + '</td><td style="white-space:normal">' + q.t + '</td><td>' + fmt(q.a, 0) + ' mm</td></tr>').join('') + '</table></div>' };
      },
      nota: 'Prima i pezzi lunghi, ognuno nella barra dove avanza meno: di solito è la soluzione migliore o a una barra dalla migliore.'
    },
    {
      id: 'sfera', t: 'Fresa a sfera',
      campi: [{ id: 'd', et: 'Diametro fresa', u: 'mm', v: 10 }, { id: 'ap', et: 'Profondità di passata', u: 'mm', v: 0.5 }, { id: 'ae', et: 'Passo laterale', u: 'mm', v: 0.4 }, { id: 'vc', et: 'Velocità di taglio Vc', u: 'm/min', v: 150 },
        { id: 'h', et: 'Cresta voluta', sub: 'facoltativa: trova il passo', u: 'µm', v: 5 }],
      calc(v) {
        const r = O.fresaSfera(v.d, v.ap, v.ae, v.h / 1000); if (!r || r.errore) return r;
        const n = r.dEff && v.vc > 0 ? v.vc * 1000 / (Math.PI * r.dEff) : NaN, max = A.imp().nmaxFresa;
        return { gauge: r.dEff ? ['Diametro che taglia', fmt(r.dEff, 2), 'mm'] : null, ris: [n > 0 ? ['Giri per la Vc', fmt(Math.min(n, max), 0), 'giri/min'] : null, r.cresta >= 0 ? ['Cresta che resta', fmt(r.cresta * 1000, 1), 'µm'] : null, r.passo ? ['Passo per la cresta voluta', fmt(r.passo, 3), 'mm'] : null],
          avviso: n > max ? 'Servirebbero ' + fmt(n, 0) + ' giri: la macchina arriva a ' + fmt(max, 0) + '. La Vc vera è ' + fmt(max * Math.PI * r.dEff / 1000, 0) + ' m/min.' : '' };
      },
      nota: 'Con poca profondità la sfera taglia vicino alla punta, su un diametro piccolo: i giri vanno calcolati su quello.'
    },
    {
      id: 'truciolo', t: 'Passata laterale leggera',
      campi: [{ id: 'd', et: 'Diametro fresa', u: 'mm', v: 10 }, { id: 'ae', et: 'Larghezza di passata', u: 'mm', v: 1 }, { id: 'fz', et: 'Spessore del truciolo voluto', sub: 'l\'avanzamento al dente della tabella', u: 'mm', v: 0.05 }, { id: 'z', et: 'Taglienti', u: 'z', v: 3 }, { id: 'n', et: 'Giri', u: 'giri/min', v: 5000 }],
      calc(v) {
        if (v.ae > v.d) return { errore: 'La passata è più larga della fresa.' };
        const r = O.truciolo(v.d, v.ae, v.fz); if (!r) return null;
        return { gauge: ['Avanzamento al dente', fmt(r.fz, 3), 'mm'], ris: [['Rispetto alla tabella', 'x ' + fmt(r.k, 2), ''], v.z > 0 && v.n > 0 ? ['Avanzamento', fmt(r.fz * v.z * v.n, 0), 'mm/min'] : null, ['Senza correzione il truciolo è', fmt(r.vero, 3), 'mm'], ['Angolo di presa', fmt(r.angolo, 0), '°']],
          avviso: r.k > 3 ? 'Aumento molto grande: arrivaci per gradi e controlla rugosità e macchina.' : '' };
      },
      nota: 'Se la fresa prende meno di metà diametro il truciolo viene più sottile: la fresa striscia invece di tagliare. Si aumenta l\'avanzamento.'
    },
    {
      id: 'catena', t: 'Catena di quote',
      campi: [{ id: 'q', et: 'Quote, una per riga', sub: 'col meno quelle da togliere; tolleranza ±0,1 o h9', tipo: 'area', mono: true, righe: 5, v: '80 ±0,1\n-25 ±0,05\n-30 h9' }],
      calc(v, g) {
        const r = O.catenaQuote(g.q); if (r.errore) return r;
        return { gauge: ['Quota che risulta', fmt(r.nominale, 3), 'mm'], ris: [['Massimo', fmt(r.max, 3), 'mm'], ['Minimo', fmt(r.min, 3), 'mm'], ['Campo in tutto', fmt(r.max - r.min, 3), 'mm'], ['Caso probabile', fmt(r.probMin, 3) + ' … ' + fmt(r.probMax, 3), 'mm']] };
      },
      nota: 'Massimo e minimo valgono sempre. Il caso probabile vale per le serie, quando le quote variano ognuna per conto suo.'
    },
    {
      id: 'cpk', t: 'Bontà della serie (Cp e Cpk)',
      campi: [{ id: 'nom', et: 'Quota nominale', u: 'mm', v: 30 }, { id: 'toll', et: 'Tolleranza', sub: 'h7, ±0,05 oppure +0,1 -0,05', tipo: 'testo', v: '±0,05' }, { id: 'mis', et: 'Misure prese', sub: 'separate da spazio o una per riga', tipo: 'area', mono: true, righe: 5, v: '30,01 30,02 29,99 30,00 30,01\n30,02 30,01 30,00 30,01 29,99' }],
      calc(v, g) {
        const r = O.capacita(g.mis, v.nom, g.toll); if (r.errore) return r;
        const c = x => (x === Infinity ? '> 10' : x === -Infinity ? '< 0' : fmt(Math.min(x, 99), 2));
        return { gauge: ['Cpk', c(r.cpk), r.stato === 'buona' ? 'buona' : r.stato === 'limite' ? 'al limite' : 'non basta'], ris: [['Cp', c(r.cp), ''], ['Media', fmt(r.media, 4), 'mm'], ['Scarto tipo', fmt(r.s, 4), 'mm'], ['Misure', String(r.n), 'da ' + fmt(r.min, 3) + ' a ' + fmt(r.max, 3)], ['Per centrare sposta di', (r.sposta > 0 ? '+' : '') + fmt(r.sposta, 4), 'mm'], ['Fuori tolleranza', String(r.fuori), '']],
          avviso: r.stato === 'buona' ? '' : r.cp >= 1.33 ? 'La macchina è precisa ma la quota non è centrata: basta il correttore.' : 'Le misure variano troppo: guarda utensile, serraggio e temperatura prima del correttore.' };
      },
      nota: 'Cpk da 1,33 in su: serie sicura. Con meno di 25 misure il risultato è solo indicativo.'
    }
  ];
  function leggiPollici(s) {
    const t = String(s || '').trim().replace(',', '.').replace(/"/g, '');
    if (!t) return NaN;
    const m = /^(?:(\d+(?:\.\d+)?)\s+)?(\d+)\s*\/\s*(\d+)$/.exec(t);
    if (m) return (m[1] ? Number(m[1]) : 0) + Number(m[2]) / Number(m[3]);
    return Number(t);
  }
  function frazione(inch) {
    const intero = Math.floor(inch);
    let num = Math.round((inch - intero) * 64), den = 64;
    if (num === 64) return String(intero + 1) + '"';
    while (num && num % 2 === 0) { num /= 2; den /= 2; }
    const err = (intero + num / den - inch) * 25.4;
    return (intero ? intero + (num ? ' ' : '') : '') + (num ? num + '/' + den : (intero ? '' : '0')) + '" (' + (err >= 0 ? '+' : '') + fmt(err, 3) + ' mm)';
  }

  function mostraRisultato(uscita, r) {
    uscita.innerHTML = '';
    if (!r) { uscita.appendChild(A.info('Compila i campi per vedere il risultato.')); return; }
    if (r.errore) uscita.appendChild(el('p', { class: 'errore', testo: r.errore }));
    if (r.gauge) uscita.appendChild(A.misuratore(...r.gauge));
    if (r.ris && r.ris.filter(Boolean).length) uscita.appendChild(A.griglia(r.ris.filter(Boolean)));
    (r.insoliti || []).forEach(t => uscita.appendChild(A.info(A.esc(t), 'avviso')));
    if (r.avviso) uscita.appendChild(A.info(A.esc(r.avviso), 'avviso'));
    if (r.html) uscita.appendChild(el('div', { class: 'pannello', style: 'margin-top:10px;padding:4px 8px', html: r.html }));
  }

  // "Come si calcola": resta aperto o chiuso mentre si cambiano i numeri
  let contoAperto = false;
  A.mostraConto = function (uscita, id, campi, v, g, dati) {
    const c = O.comeSiCalcola(id, campi, v, g, { nmaxTornio: A.imp().nmaxTornio, nmaxFresa: A.imp().nmaxFresa, dati }, fmt); if (!c) return;
    const formula = t => el('code', { translate: 'no', dir: 'ltr', testo: t });
    uscita.appendChild(el('details', { class: 'conto', open: contoAperto ? '' : null, ontoggle: e => { contoAperto = e.target.open; } }, [el('summary', { testo: 'Come si calcola' }),
      el('p', { class: 'nota', testo: 'Le formule con i tuoi numeri: puoi rifare il conto con una calcolatrice. Gli angoli sono in gradi.' }),
      ...c.righe.map(r => el('div', { class: 'conto-riga' }, [el('b', { testo: r.nome }), formula(r.formula), el('div', { class: 'conto-num', dir: 'ltr' }, [formula('= ' + r.numeri), el('strong', {}, [el('span', { translate: 'no', testo: '= ' + fmt(r.valore, r.dec) + ' ' }), el('span', { testo: r.u })])])])),
      el('ul', { class: 'conto-simboli' }, c.simboli.map(([s, n]) => el('li', {}, [formula(s), el('span', { testo: n })])))]));
  };

  /** Una calcolatrice con materiale, moduli e risultati: usata anche da altre schermate. */
  function calcolatore(m, c) {
    const valori = A.sezione('valori')[c.id] = A.sezione('valori')[c.id] || {};
    const pan = el('div', { class: 'pannello' });
    const uscita = el('div');
    const notaMat = el('div');
    m.append(pan, uscita, notaMat);
    if (c.nota) m.appendChild(A.info(A.esc(c.nota)));
    let f;
    const aggiorna = id => {
      if (c.mat && valori.mat !== '' && valori.mat !== undefined && (id === 'mat' || (c.ricalcolaMat || []).includes(id))) {
        const mt = A.materiale(valori.mat);
        if (mt) { const nuovi = c.mat(mt, valori); for (const k in nuovi) if (nuovi[k] !== undefined && nuovi[k] !== null) f.metti(k, nuovi[k]); }
      }
      if (c.scelta) c.scelta(id, valori, f);
      f.aggiorna();
      const mt = valori.mat !== undefined && valori.mat !== '' ? A.materiale(valori.mat) : null;
      notaMat.innerHTML = '';
      if (mt) notaMat.appendChild(A.info('<b>' + A.esc(A.scrittoMat(mt)) + '</b>: ' + A.esc(A.scrittoMat(mt, 'note'))));
      const n = A.numeri(valori), r = c.calc(n, valori);
      if (r) r.insoliti = O.insolito(c.id, n, A.imp());
      mostraRisultato(uscita, r);
      if (r && !r.errore) A.mostraConto(uscita, c.id, c.campi, n, valori);
    };
    f = A.modulo(pan, c.campi, valori, aggiorna);
    aggiorna();
  }
  A.calcolatore = calcolatore;

  // i calcolatori divisi per gruppo: pochi tasti alla volta, tutti in vista
  const GRUPPI = [['taglio', 'Taglio', ['utensile', 'fresa', 'tornio', 'foro', 'maschio', 'filetto', 'sfera', 'truciolo', 'rugo', 'potenza', 'sporgenza', 'tempo']],
    ['banco', 'Banco', ['eccentrico', 'chiave', 'coppia', 'ingr', 'barre', 'peso', 'emulsione']],
    ['misura', 'Misura', ['posizione', 'blocchetti', 'seno', 'treFili', 'centro3', 'catena', 'cpk']],
    ['geo', 'Geometria', ['triangolo', 'cono', 'cerchio', 'pollici', 'dilat']]];
  // sul tasto il nome corto, sopra i campi quello intero
  const BREVE = { filetto: 'Filettatura', rugo: 'Rugosità', sfera: 'Sfera', truciolo: 'Passata leggera', catena: 'Catena quote', cpk: 'Cp e Cpk', potenza: 'Potenza', tempo: 'Tempo', treFili: 'Tre fili', eccentrico: 'Eccentrico', chiave: 'Esagono', seno: 'Barra seno', centro3: 'Tre punti', coppia: 'Viti', ingr: 'Ingranaggi', barre: 'Barre', peso: 'Peso', triangolo: 'Triangolo', cerchio: 'Fori su cerchio', pollici: 'Pollici', dilat: 'Dilatazione', sporgenza: 'Sporgenza', emulsione: 'Emulsione', posizione: 'Posizione vera', blocchetti: 'Blocchetti' };
  const gruppoDi = id => (GRUPPI.find(g => g[2].includes(id)) || GRUPPI[0])[0];
  A.schermi.calcoli = {
    titolo: 'Calcolatrice di taglio',
    render(m) {
      const chips = el('div', { class: 'chips avvolte' }), schede = el('div', { class: 'schede', id: 'calc-gruppi' });
      const corpo = el('div');
      m.append(schede, chips, corpo);
      const apri = id => {
        const c = CALC.find(x => x.id === id) || CALC[0], g = gruppoDi(c.id);
        A.mem.calc = c.id; A.salva();
        schede.querySelectorAll('button').forEach(b => b.classList.toggle('attiva', b.dataset.id === g));
        chips.innerHTML = '';
        CALC.filter(x => gruppoDi(x.id) === g).forEach(x => chips.appendChild(el('button', { class: 'chip', 'data-id': x.id, testo: BREVE[x.id] || x.t, title: x.t, onclick: () => apri(x.id) })));
        chips.querySelectorAll('.chip').forEach(b => b.classList.toggle('attiva', b.dataset.id === c.id));
        corpo.innerHTML = '';
        if (BREVE[c.id]) corpo.appendChild(el('div', { class: 'sez', testo: c.t }));
        if (c.speciale) c.speciale(corpo); else calcolatore(corpo, c);
      };
      GRUPPI.forEach(([g, t, L]) => schede.appendChild(el('button', { 'data-id': g, testo: t, onclick: () => { if (gruppoDi(A.mem.calc) !== g) apri(L[0]); } })));
      apri(A.mem.calc || 'utensile');
    }
  };
  A.CALC = CALC;

  // ----- utensili e dati di taglio -----
  // (2.6.0) "Utensili e dati di taglio" e diventata la prima scheda della Calcolatrice: un posto solo per le velocita
  function renderUtensile(m) {
    {
      const v = A.sezione('utensili');
      const pan = el('div', { class: 'pannello' }), uscita = el('div'), tabella = el('div');
      m.append(pan, uscita, tabella);
      const campi = [
        { id: 'mat', et: 'Materiale', tipo: 'scelta', scelte: () => A.sceltaMateriali() },
        { id: 'tipo', et: 'Utensile', tipo: 'scelta', scelte: O.UTENSILI },
        { id: 'd', et: 'Diametro', sub: 'del pezzo per l\'inserto da tornio', u: 'mm', v: 10 },
        { id: 'z', et: 'Taglienti', u: 'z', v: 3, se: x => /^(fresa|fresaFin|fresaIns|altoAv|filettaFresa)$/.test(x.tipo) },
        { id: 'passo', et: 'Passo', u: 'mm', v: 1.5, se: x => x.tipo === 'maschio' || x.tipo === 'insertoFil' }
      ];
      const aggiorna = () => {
        f.aggiorna();
        const mt = A.materiale(v.mat || 0), n = A.numeri(v);
        const nmax = /^(inserto|lamaGole)/.test(v.tipo) ? A.imp().nmaxTornio : A.imp().nmaxFresa;
        const r = O.datiTaglio(mt, { tipo: v.tipo, d: n.d, z: n.z, passo: n.passo, nmax });
        uscita.innerHTML = '';
        if (!r) { uscita.appendChild(A.info(n.d > 0 ? 'Per questo materiale non ci sono dati per questo utensile.' : 'Scrivi il diametro.')); }
        else {
          uscita.appendChild(A.misuratore('Velocità mandrino (n)', fmt(r.n, 0), 'giri/min'));
          uscita.appendChild(A.griglia([['Velocità di taglio', fmt(r.vc, 0), 'm/min'],
            r.fz !== undefined ? ['Avanzamento al dente', fmt(r.fz, 3), 'mm/dente'] : ['Avanzamento al giro', fmt(r.fn, 3), 'mm/giro'],
            ['Avanzamento', fmt(r.f, 0), 'mm/min'], r.ap !== undefined ? ['Profondità ap', fmt(r.ap, 1), 'mm'] : null,
            r.ae !== undefined ? ['Passo laterale ae', fmt(r.ae, 1), 'mm'] : null]));
          uscita.appendChild(A.info('<b>' + A.esc(A.scrittoMat(mt)) + '</b>: ' + A.esc(r.testo) + '. ' + A.esc(A.scrittoMat(mt, 'note')) +
            (r.n >= nmax ? ' <b>Giri limitati al massimo delle impostazioni (' + nmax + ').</b>' : '')));
          A.mostraConto(uscita, 'utensile', campi, n, v, r);
        }
        // tutti gli utensili per questo materiale e diametro
        if (mt && n.d > 0) {
          let h = '<div class="sez">Tutti gli utensili, D' + fmt(n.d) + ' in ' + A.esc(A.scrittoMat(mt)) + '</div><div class="pannello" style="padding:4px 8px"><div class="scorri"><table><tr><th>Utensile</th><th>Vc</th><th>Giri</th><th>Avanz.</th></tr>';
          for (const [t, nome] of O.UTENSILI) {
            const x = O.datiTaglio(mt, { tipo: t, d: n.d, z: n.z > 0 ? n.z : 3, passo: n.passo > 0 ? n.passo : 1, nmax: /^(inserto|lamaGole)/.test(t) ? A.imp().nmaxTornio : A.imp().nmaxFresa });
            if (!x) continue;
            h += '<tr><td>' + A.esc(nome) + '</td><td>' + fmt(x.vc, 0) + '</td><td>' + fmt(x.n, 0) + '</td><td>' + fmt(x.f, 0) + ' <small>mm/min</small></td></tr>';
          }
          tabella.innerHTML = h + '</table></div></div>';
        } else tabella.innerHTML = '';
      };
      const f = A.modulo(pan, campi, v, aggiorna);
      aggiorna();
    }
  }
  /**
   * Calcolo rapido di velocita di taglio, giri e avanzamento: sta in cima alla home. Usa gli stessi valori della
   * calcolatrice completa (sezione "utensili"), cosi i due si trovano sempre uguali.
   */
  A.calcoloRapido = function () {
    const S = A.sezione('utensili');
    if (!A.materiale(S.mat || 0)) S.mat = '0';
    if (S.mat === undefined || S.mat === '') S.mat = String(Math.min(4, Math.max(0, A.materiali().length - 1)));
    if (!O.UTENSILI.some(u => u[0] === S.tipo)) S.tipo = 'fresa';
    if (S.d === undefined || S.d === '') S.d = '10';
    const scheda = el('section', { class: 'rapido', id: 'rapido', 'aria-label': 'Calcolo rapido di velocità di taglio e avanzamento' });
    const corpo = el('div', { class: 'rapido-corpo' });
    const ris = el('div', { class: 'rapido-ris', 'aria-live': 'polite' });
    const dopo = () => { A.salva(); aggiorna(); };
    const sel = (id, et, scelte, valore, cambia) => {
      const s2 = el('select', { id, 'aria-label': et }, scelte.map(([v, t]) => el('option', { value: v, testo: t })));
      s2.value = String(valore);
      s2.addEventListener('change', () => cambia(s2.value));
      return el('label', { class: 'cn' }, [el('span', { class: 'cn-et', testo: et }), el('span', { class: 'cn-box sel' }, [s2])]);
    };
    const campi = el('div', { class: 'rapido-campi' });
    const aggiorna = () => {
      const tipo = S.tipo, mt = A.materiale(S.mat || 0), nmax = /^(inserto|lamaGole)/.test(tipo) ? A.imp().nmaxTornio : A.imp().nmaxFresa;
      const fresa = /^(fresa|fresaFin|fresaIns|altoAv|filettaFresa)$/.test(tipo);
      const d = O.num(S.d), z = O.num(S.z) > 0 ? O.num(S.z) : 3, passo = O.num(S.passo) > 0 ? O.num(S.passo) : 1.5;
      campi.innerHTML = '';
      const ut = sel('rapido-tipo', 'Utensile', O.UTENSILI, tipo, v => { S.tipo = v; dopo(); });
      ut.classList.add('intero');
      campi.append(ut, sel('rapido-mat', 'Materiale', A.sceltaMateriali(), S.mat, v => { S.mat = v; dopo(); }),
        A.campoNum(S, 'd', /^(inserto|lamaGole)/.test(tipo) ? 'Diametro del pezzo' : 'Diametro', 'mm', () => { A.salva(); risultato(); }));
      // diametri di tutti i giorni con un tocco
      const comuni = /^(inserto|lamaGole)/.test(tipo) ? [20, 30, 40, 50, 60, 80, 100] : /^(fresaIns|altoAv)$/.test(tipo) ? [16, 20, 25, 32, 40, 50, 63, 80] : tipo === 'puntaIns' ? [16, 18, 20, 22, 25, 30, 32, 40] : /maschio/.test(tipo) ? [4, 5, 6, 8, 10, 12, 16, 20] : [3, 4, 5, 6, 8, 10, 12, 16, 20];
      campi.appendChild(el('div', { class: 'cn' }, [el('div', { class: 'chips una-riga', role: 'group', 'aria-label': 'Diametri comuni' }, comuni.map(n => el('button', { class: 'chip piccola' + (d === n ? ' attiva' : ''), 'data-d': String(n), testo: 'Ø' + n, onclick: () => { S.d = String(n); if (tipo === 'maschio' && O.passoGrosso && O.passoGrosso(n)) S.passo = String(O.passoGrosso(n)); dopo(); } })))]));
      if (fresa) campi.appendChild(el('div', { class: 'cn' }, [el('span', { class: 'cn-et', testo: 'Taglienti' }), el('div', { class: 'chips', role: 'group', 'aria-label': 'Numero di taglienti' }, [1, 2, 3, 4, 5, 6].map(n => el('button', { class: 'chip' + (z === n ? ' attiva' : ''), 'data-z': String(n), testo: String(n), onclick: () => { S.z = String(n); dopo(); } })))]));
      if (tipo === 'maschio' || tipo === 'insertoFil') campi.appendChild(A.campoNum(S, 'passo', 'Passo del filetto', 'mm', () => { A.salva(); risultato(); }));
      risultato();
      function risultato() {
        const r = O.datiTaglio(mt, { tipo, d: O.num(S.d), z, passo, nmax });
        ris.innerHTML = '';
        if (!r) { ris.appendChild(el('p', { class: 'rapido-vuoto', testo: d > 0 ? 'Per questo materiale non ci sono dati per questo utensile.' : 'Scrivi il diametro.' })); return; }
        ris.appendChild(el('div', { class: 'rapido-kpi' }, [
          el('div', { class: 'k grande' }, [el('b', { id: 'rapido-n', testo: fmt(r.n, 0) }), el('small', { testo: 'giri/min' })]),
          el('div', { class: 'k grande' }, [el('b', { id: 'rapido-f', testo: fmt(r.f, 0) }), el('small', { testo: 'avanzamento mm/min' })]),
          el('div', { class: 'k' }, [el('b', { id: 'rapido-vc', testo: fmt(r.vc, 0) }), el('small', { testo: 'Vc m/min' })])]));
        const riga = [r.fz !== undefined ? 'fz ' + fmt(r.fz, 3) + ' mm/dente' : 'fn ' + fmt(r.fn, 3) + ' mm/giro', r.ap !== undefined ? 'ap ' + fmt(r.ap, 1) + ' mm' : '', r.ae !== undefined ? 'ae ' + fmt(r.ae, 1) + ' mm' : ''].filter(Boolean).join(' · ');
        ris.appendChild(el('p', { class: 'rapido-riga', testo: riga + (r.n >= nmax ? ' · giri limitati al massimo (' + nmax + ')' : '') }));
      }
    };
    corpo.append(campi, ris);
    scheda.append(el('div', { class: 'rapido-testa' }, [el('b', { testo: 'Velocità di taglio e avanzamento' }), el('button', { class: 'rapido-apri', id: 'rapido-completo', 'aria-label': 'Apri la calcolatrice completa', testo: 'Completa', onclick: () => A.vai('utensili') })]), corpo,
      el('p', { class: 'leggenda rapido-nota', testo: 'Valori di partenza: adattali a macchina e fissaggio.' }));
    aggiorna();
    return scheda;
  };
  A.schermi.utensili = { titolo: 'Calcolatrice di taglio', preferibile: false, render() { A.mem.calc = 'utensile'; A.salva(); location.replace('#calcoli'); } };

  // ----- tolleranze e accoppiamenti -----
  function disegnoAccoppiamento(a, b, foro, alb) {
    // zone di tolleranza rispetto alla linea dello zero (micrometri in verticale)
    const vals = [a.sup, a.inf, b.sup, b.inf, 0];
    const max = Math.max(...vals), min = Math.min(...vals), span = Math.max(max - min, 1);
    const H = 150, top = 16, sc = (H - 2 * top) / span, Y = x => top + (max - x) * sc;
    const zona = (x, s, i, col, et) => '<rect x="' + x + '" y="' + Y(s) + '" width="70" height="' + Math.max(2, (s - i) * sc) + '" rx="4" fill="' + col + '" opacity=".85"/>' +
      '<text x="' + (x + 35) + '" y="' + (Y(s) - 4) + '" text-anchor="middle" font-size="12" fill="var(--testo)">' + et + '</text>' +
      '<text x="' + (x + 76) + '" y="' + (Y(s) + 4) + '" font-size="10.5" fill="var(--tenue)">' + (s > 0 ? '+' : '') + fmt(s, 1) + '</text>' +
      '<text x="' + (x + 76) + '" y="' + (Y(i) + 4) + '" font-size="10.5" fill="var(--tenue)">' + (i > 0 ? '+' : '') + fmt(i, 1) + '</text>';
    return '<svg viewBox="0 0 320 ' + H + '" style="width:100%;max-width:420px;margin:0 auto" role="img" aria-label="Zone di tolleranza">' +
      '<line x1="10" x2="310" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="var(--tenue)" stroke-dasharray="5 4"/>' +
      '<text x="12" y="' + (Y(0) - 4) + '" font-size="10.5" fill="var(--tenue)">0</text>' +
      zona(60, a.sup, a.inf, 'var(--accento)', 'Foro ' + A.esc(foro)) + zona(190, b.sup, b.inf, 'var(--ok)', 'Albero ' + A.esc(alb)) + '</svg>';
  }
  const SCELTE_FORI = ['H5', 'H6', 'H7', 'H8', 'H9', 'H10', 'H11', 'H12', 'H13', 'H14', 'G6', 'G7', 'F7', 'F8', 'E8', 'E9', 'D9', 'D10', 'JS6', 'JS7', 'JS9', 'K6', 'K7', 'M6', 'M7', 'N7', 'P7'].map(x => [x, x]);
  const SCELTE_ALB = ['h5', 'h6', 'h7', 'h8', 'h9', 'h10', 'h11', 'h12', 'h13', 'h14', 'g5', 'g6', 'f6', 'f7', 'e8', 'e9', 'd9', 'd10', 'js6', 'js7', 'k5', 'k6', 'm6', 'n6', 'p6', 'r6', 's6'].map(x => [x, x]);
  const SCELTE_ACC = [['H7/g6', 'H7/g6 con gioco preciso'], ['H7/h6', 'H7/h6 scorrevole'], ['H7/f7', 'H7/f7 girevole'], ['H8/f7', 'H8/f7 girevole largo'],
    ['H7/js6', 'H7/js6 incerto'], ['H7/k6', 'H7/k6 incerto (bloccato)'], ['H7/m6', 'H7/m6 leggermente forzato'], ['H7/n6', 'H7/n6 forzato'], ['H7/p6', 'H7/p6 a pressa'], ['H7/r6', 'H7/r6 a pressa forte'], ['H7/s6', 'H7/s6 a caldo'],
    ['H11/d9', 'H11/d9 con molto gioco'], ['', 'Scegli foro e albero']];
  function esitoMisura(uscita, d, t, campo) {
    const mis = O.num(v_mis());
    if (!isFinite(mis)) return;
    const e = A.esitoMisura(d, { sup: t.sup / 1000, inf: t.inf / 1000 }, mis);
    uscita.appendChild(el('div', { class: 'esito grande ' + (e.ok ? 'buona' : 'fuori'), testo: campo + ' misurato ' + fmt(mis, 3) + ': ' + e.testo }));
  }
  let v_mis = () => '';
  A.schermi.tolleranze = {
    titolo: 'Tolleranze e accoppiamenti',
    render(m) {
      const v = A.sezione('tolleranze');
      v_mis = () => v.misura;
      const pan = el('div', { class: 'pannello' }), uscita = el('div');
      m.append(pan, uscita);
      const campi = [{ id: 'd', et: 'Diametro nominale', u: 'mm', v: 25 }, { id: 'acc', et: 'Accoppiamento', tipo: 'scelta', scelte: SCELTE_ACC },
        { id: 'foro', et: 'Classe del foro', tipo: 'scelta', scelte: SCELTE_FORI, v: 'H7' }, { id: 'alb', et: 'Classe dell\'albero', tipo: 'scelta', scelte: SCELTE_ALB, v: 'g6' },
        { id: 'libero', et: 'Altra classe', sub: 'qualsiasi grado da IT01 a IT18, es. H12, h13, D10: vale questa', tipo: 'testo', v: '' },
        { id: 'misura', et: 'Misura presa', sub: 'del foro, o della classe scritta sopra', u: 'mm', v: '' }];
      const aggiorna = id => {
        if (id === 'acc' && v.acc) { const [x, y] = v.acc.split('/'); f.metti('foro', x); f.metti('alb', y); }
        if ((id === 'foro' || id === 'alb') && v.acc !== '') f.metti('acc', SCELTE_ACC.some(s => s[0] === v.foro + '/' + v.alb) ? v.foro + '/' + v.alb : '');
        const d = O.num(v.d);
        uscita.innerHTML = '';
        if (!(d > 0)) { uscita.appendChild(A.info('Scrivi il diametro.')); return; }
        const lib = String(v.libero || '').trim();
        if (lib) {
          const t = O.tolleranza(d, lib);
          if (t.errore) { uscita.appendChild(el('p', { class: 'errore', testo: t.errore })); return; }
          esitoMisura(uscita, d, t, lib);
          uscita.appendChild(A.misuratore('Campo di tolleranza ' + lib, fmt(t.it / 1000, 3), 'mm'));
          uscita.appendChild(A.griglia([['Massimo', fmt(t.max, 4), 'mm'], ['Minimo', fmt(t.min, 4), 'mm'], ['Scostamento superiore', (t.sup > 0 ? '+' : '') + fmt(t.sup, 1), 'µm'], ['Scostamento inferiore', (t.inf > 0 ? '+' : '') + fmt(t.inf, 1), 'µm']]));
          return;
        }
        const a = O.tolleranza(d, v.foro), b = O.tolleranza(d, v.alb);
        if (a.errore || b.errore) { uscita.appendChild(el('p', { class: 'errore', testo: a.errore || b.errore })); return; }
        const gMax = a.sup - b.inf, gMin = a.inf - b.sup;
        const tipo = gMin >= 0 ? 'Gioco' : gMax <= 0 ? 'Interferenza' : 'Incerto';
        esitoMisura(uscita, d, a, v.foro);
        uscita.appendChild(A.misuratore('Campo di tolleranza del foro', fmt(a.it / 1000, 3), 'mm'));
        uscita.appendChild(A.griglia([['Foro ' + v.foro, fmt(a.min, 3) + ' / ' + fmt(a.max, 3), 'mm'], ['Albero ' + v.alb, fmt(b.min, 3) + ' / ' + fmt(b.max, 3), 'mm'],
          ['Accoppiamento', tipo], [tipo === 'Interferenza' ? 'Interferenza' : 'Gioco', (gMin > 0 ? '+' : '') + fmt(gMin, 1) + ' … ' + (gMax > 0 ? '+' : '') + fmt(gMax, 1), 'µm']]));
        uscita.appendChild(el('div', { class: 'pannello pieno', style: 'margin-top:10px', html: disegnoAccoppiamento(a, b, v.foro, v.alb) }));
        uscita.appendChild(A.info(tipo === 'Gioco' ? 'Per un accoppiamento con gioco si usano H7/g6 o simili.' : tipo === 'Interferenza' ? 'Montaggio a pressa o a caldo.' : 'Può venire con gioco o con interferenza: montaggio con il martello di plastica.'));
      };
      const f = A.modulo(pan, campi, v, aggiorna);
      aggiorna();
    }
  };
})();
