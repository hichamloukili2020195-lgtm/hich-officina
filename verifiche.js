// ===== Hich-Officina: verifiche senza interfaccia: calcoli confrontati con valori noti, dati insoliti, riepilogo prima della macchina =====
(function (radice) {
  'use strict';
  const O = typeof module !== 'undefined' && module.exports ? require('./programmi.js') : radice.Officina;
  const r3 = x => Math.round(x * 1000) / 1000 || 0;
  const tx = x => String(r3(x)).replace('.', ',');

  // ----- calcoli confrontati con valori noti -----
  // [gruppo, cosa, valore giusto, unita, tolleranza, conto]. I valori giusti sono scritti a mano da tabelle e formule: non li calcola l'app.
  const PROG = '%\nO0001\nG21 G90 G17 G40 G80\nT1 M6\nS1000 M3\nG0 X0. Y0.\nG43 H1 Z50.\nG0 Z2.\nG1 Z-5. F100\nG1 X100. F200\nG3 X100. Y40. I0. J20.\nG1 X0.\nG0 Z50.\nM5\nM30\n%';
  const NOTI = [
    ['Taglio', 'Giri con Vc 100 m/min e Ø10', 3183.1, 'giri/min', 0.1, () => O.giri(100, 10)],
    ['Taglio', 'Vc con 1000 giri e Ø50', 157.08, 'm/min', 0.01, () => O.vcDaGiri(1000, 50)],
    ['Taglio', 'Avanzamento con Ø10, Vc 180, 3 taglienti, fz 0,04', 687.55, 'mm/min', 0.1, () => O.fresatura({ d: 10, z: 3, vc: 180, fz: 0.04 }).vf],
    ['Taglio', 'Ra teorica con f 0,2 e raggio 0,8', 1.5625, 'µm', 0.01, () => O.tornitura({ d: 50, vc: 200, f: 0.2, r: 0.8 }).ra],
    ['Tolleranze', 'Ø25 H7, scostamento superiore', 21, 'µm', 0, () => O.tolleranza(25, 'H7').sup],
    ['Tolleranze', 'Ø25 g6, scostamento superiore', -7, 'µm', 0, () => O.tolleranza(25, 'g6').sup],
    ['Tolleranze', 'Ø25 g6, scostamento inferiore', -20, 'µm', 0, () => O.tolleranza(25, 'g6').inf],
    ['Tolleranze', 'Ø50 k6, scostamento inferiore', 2, 'µm', 0, () => O.tolleranza(50, 'k6').inf],
    ['Tolleranze', 'Ø100 N7, scostamento superiore', -10, 'µm', 0, () => O.tolleranza(100, 'N7').sup],
    ['Filetti', 'M10, passo grosso', 1.5, 'mm', 0, () => O.FILETTI_GROSSI.find(f => f[0] === 10)[1]],
    ['Filetti', 'M10 x 1,5, preforo', 8.5, 'mm', 1e-6, () => O.filetto(10, 1.5).preforo],
    ['Filetti', 'M10 x 1,5, diametro medio', 9.026, 'mm', 0.001, () => O.filetto(10, 1.5).medio],
    ['Filetti', 'M10 x 1,5, nocciolo della madrevite', 8.376, 'mm', 0.001, () => O.filetto(10, 1.5).nocciolo],
    ['Filetti', 'M20 x 2,5, nocciolo della madrevite', 17.294, 'mm', 0.001, () => O.filetto(20, 2.5).nocciolo],
    ['Geometria', 'Semiangolo del cono 30/20 lungo 40', 7.125, '°', 0.001, () => O.cono(30, 20, 40).semiangolo],
    ['Geometria', 'Barra seno da 100 a 30°', 50, 'mm', 1e-6, () => O.barraSeno(100, 30).altezza],
    ['Geometria', 'Ipotenusa con cateti 3 e 4', 5, 'mm', 1e-9, () => O.triangolo({ a: 3, b: 4 }).c],
    ['Geometria', 'Esagono da 24, tondo minimo', 27.713, 'mm', 0.001, () => O.poligonoDalTondo(6, 24).tondo],
    ['Geometria', 'Peso di un tondo Ø50 lungo 200 in acciaio', 3.083, 'kg', 0.001, () => O.peso('tondo', { d: 50, l: 200 }, 7.85)],
    ['Geometria', 'Dilatazione di 100 mm di acciaio per 15 °C', 17.25, 'µm', 1, () => O.dilatazione(11.5e-6, 100, 20, 35).delta],
    // programma di prova: due lati da 100, un mezzo cerchio di raggio 20 (62,83) e la discesa (7)
    ['Programmi', 'Lunghezza di taglio del programma di prova', 269.83, 'mm', 0.02, () => O.eseguiISO(PROG, { modo: 'fresa' }).utensili[0].lunghezza],
    ['Programmi', 'Punto più basso del programma di prova', -5, 'mm', 1e-9, () => O.eseguiISO(PROG, { modo: 'fresa' }).limiti.z.minLavoro],
    ['Programmi', 'Il mezzo cerchio arriva fino a X', 120, 'mm', 0.01, () => O.eseguiISO(PROG, { modo: 'fresa' }).limiti.x.maxLavoro],
    ['Programmi', 'Rapido dentro il pezzo segnalato come errore (1 = sì)', 1, '', 0, () => (O.controllaISO(PROG.replace('G1 X100. F200', 'G0 X100.'), { modo: 'fresa' }).segnalazioni.some(s => s.livello === 'errore') ? 1 : 0)]
  ];
  /** Rifa i conti di prova su questo telefono: [{gruppo, cosa, atteso, trovato, u, ok}]. */
  function autoprova() {
    return NOTI.map(([gruppo, cosa, atteso, u, tol, f]) => {
      let trovato = NaN; try { trovato = Number(f()); } catch (e) { /* conto non riuscito: resta NaN, quindi non passa */ }
      return { gruppo, cosa, atteso, trovato, u, ok: Math.abs(trovato - atteso) <= tol + 1e-9 };
    });
  }

  // ----- dati insoliti: di solito e una virgola dimenticata -----
  /** Avvisi sui dati di una calcolatrice che in officina non si vedono quasi mai. id = calcolatrice, v = numeri, imp = impostazioni. */
  function insolito(id, v, imp) {
    const out = [], I = imp || {}, vir = ' Manca una virgola?';
    const giri = (n, max) => { if (max > 0 && n > max * 1.0001) out.push('Servirebbero ' + Math.round(n) + ' giri: la macchina arriva a ' + max + '. A quei giri la Vc è ' + Math.round(v.vc * max / n) + ' m/min.'); };
    if (v.vc > 2000) out.push('Velocità di taglio molto alta (' + tx(v.vc) + ' m/min).' + vir);
    if (id === 'fresa') {
      if (v.fz > Math.max(0.3, v.d * 0.03)) out.push('Avanzamento al dente molto alto per una fresa Ø' + tx(v.d) + '.' + vir);
      if (v.ae > v.d) out.push('La larghezza ae è più grande della fresa.');
      if (v.ap > 5 * v.d) out.push('La profondità ap è più di 5 volte il diametro della fresa.');
      if (v.d > 0 && v.vc > 0) giri(O.giri(v.vc, v.d), I.nmaxFresa);
    } else if (id === 'tornio') {
      if (v.f > 1.2) out.push('Avanzamento al giro molto alto (' + tx(v.f) + ' mm).' + vir);
      else if (v.r > 0 && v.f > v.r * 0.8) out.push('L\'avanzamento supera l\'80% del raggio della punta: l\'inserto si può rompere.');
      if (v.ap > 15) out.push('Profondità di passata molto alta (' + tx(v.ap) + ' mm).' + vir);
    } else if (id === 'foro') {
      if (v.f > Math.max(0.15, v.d * 0.05)) out.push('Avanzamento al giro molto alto per una punta Ø' + tx(v.d) + '.' + vir);
      if (v.d > 0 && v.vc > 0) giri(O.giri(v.vc, v.d), I.nmaxFresa);
    } else if (id === 'maschio' || id === 'filetto') {
      if (v.d > 0 && v.p > v.d * 0.3) out.push('Passo molto grande per un filetto da ' + tx(v.d) + ' mm.' + vir);
      if (id === 'maschio' && v.vc > 80) out.push('Velocità alta per un maschio (' + tx(v.vc) + ' m/min).' + vir);
    } else if (id === 'peso') {
      if (v.rho > 23 || (v.rho > 0 && v.rho < 0.1)) out.push('Densità insolita: l\'acciaio è 7,85 kg/dm³, l\'alluminio 2,7.');
    } else if (id === 'potenza' && v.eta > 1) out.push('Il rendimento va da 0 a 1 (di solito 0,8).');
    return out;
  }

  // ----- riepilogo prima di mandare il programma alla macchina -----
  /**
   * Legge il programma e dice se e pronto. opz: {modo, imp (giri massimi e corse), tab (tabella utensili)}.
   * Ritorna {stato: 'ok'|'avviso'|'errore', modo, errori, avvisi, voci: [{stato, t, v}], utensili: [{t, nome, serve, stato, testo}], lista: [testi da spuntare]}.
   */
  function prontoMacchina(testo, opz) {
    const o = opz || {}, I = o.imp || {}, tab = o.tab || [], r = O.controllaISO(testo, { modo: o.modo || 'auto' }), tor = r.modo === 'tornio', voci = [];
    const S = r.segnalazioni || [], err = S.filter(x => x.livello === 'errore').length + (r.errore && !S.some(x => x.livello === 'errore') ? 1 : 0), avv = S.filter(x => x.livello === 'avviso').length;
    const metti = (stato, t, v) => voci.push({ stato, t, v });
    metti(err ? 'errore' : avv ? 'avviso' : 'ok', 'Controllo del programma', err ? (err === 1 ? '1 errore' : err + ' errori') : avv ? (avv === 1 ? '1 avviso' : avv + ' avvisi') : 'Nessun errore');
    if (!r.segmenti.length) metti('errore', 'Movimenti', 'Nessun movimento letto');
    // giri
    const s = Math.max(0, ...r.segmenti.map(q => q.n || 0)), max = Number(tor ? I.nmaxTornio : I.nmaxFresa) || 0;
    if (s > 0) metti(max > 0 && s > max + 0.5 ? 'errore' : 'ok', 'Giri più alti', Math.round(s) + (max > 0 ? ' su ' + max : ''));
    // corse della macchina, se scritte nelle impostazioni
    const L = r.limiti, corse = tor ? [['x', 'X (diametro)', I.corsaTX], ['z', 'Z', I.corsaTZ]] : [['x', 'X', I.corsaX], ['y', 'Y', I.corsaY], ['z', 'Z', I.corsaZ]];
    corse.forEach(([k, nome, c]) => {
      if (L[k].min === null || L[k].max === null || !r.segmenti.length) return;
      const lunga = L[k].max - L[k].min, corsa = O.num(c);
      metti(corsa > 0 && lunga > corsa ? 'errore' : 'ok', 'Corsa ' + nome, 'da ' + tx(L[k].min) + ' a ' + tx(L[k].max) + ' mm' + (corsa > 0 ? ' (macchina ' + tx(corsa) + ')' : ''));
    });
    if (!tor && L.z.minLavoro < 0) metti('ok', 'Punto più basso', 'Z ' + tx(L.z.minLavoro) + ' mm');
    const zeri = [...new Set((testo.replace(/\([^)]*\)/g, '').toUpperCase().match(/\bG5[4-9]\b/g) || []))];
    if (!tor) metti(zeri.length > 1 ? 'avviso' : 'ok', 'Zero pezzo', zeri.length ? zeri.join(', ') : 'quello attivo in macchina');
    // utensili: in tabella? abbastanza lunghi?
    const zmin = {}; if (!tor) r.segmenti.forEach(q => { if (!q.rapido) zmin[q.t] = Math.min(zmin[q.t] === undefined ? 0 : zmin[q.t], q.z0, q.z); });
    const utensili = r.utensili.map(u => {
      const d = tab.find(x => Number(x.t) === u.t), serve = !tor && zmin[u.t] < 0 ? Math.ceil(3 - zmin[u.t]) : 0, ha = d ? O.num(d.l) || 0 : 0, corto = serve > 0 && ha > 0 && ha < serve;
      return { t: u.t, dato: d || null, serve, ha, stato: corto ? 'errore' : d ? 'ok' : 'nota' };
    });
    const corti = utensili.filter(u => u.stato === 'errore');
    if (corti.length) metti('errore', 'Utensili troppo corti', corti.map(u => 'T' + u.t).join(', '));
    const stato = voci.some(x => x.stato === 'errore') ? 'errore' : voci.some(x => x.stato === 'avviso') ? 'avviso' : 'ok';
    const lista = [
      tor ? 'Pezzo serrato e sporgenza giusta: le griffe non toccano l\'utensile' : 'Pezzo serrato, appoggiato e senza trucioli sotto; morsa e staffe fuori dal percorso',
      tor ? 'Z0 sulla faccia del pezzo, X sul diametro' : 'X0, Y0 e Z0 presi sul pezzo, come nel disegno',
      'Utensili montati nei posti giusti e correttori misurati',
      'Prova a vuoto, con il pezzo tolto o Z alzato',
      'Primo pezzo a blocco singolo, rapidi bassi e mano sull\'arresto',
      'Sportello chiuso e refrigerante puntato'
    ];
    return { stato, modo: r.modo, errori: err, avvisi: avv, voci, utensili, lista, analisi: r };
  }

  Object.assign(O, { autoprova, insolito, prontoMacchina });
  if (typeof module !== 'undefined' && module.exports) module.exports = O;
})(typeof self !== 'undefined' ? self : this);
