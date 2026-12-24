// ===== Hich-Officina: conti che servono a bordo macchina, senza interfaccia: correttore di usura, ripartenza a meta programma, contapezzi =====
(function (radice) {
  'use strict';
  const O = typeof module !== 'undefined' && module.exports ? require('./programmi.js') : radice.Officina;
  const r3 = x => Math.round(x * 1000) / 1000 || 0;   // "|| 0": niente meno zero
  const tx = x => String(r3(x)).replace('.', ',');

  // ----- correttore di usura -----
  // d: di quanto si muove il correttore per ogni mm di (misura voluta - misura trovata)
  const CASI = {
    tornioEst: { modo: 'tornio', t: 'Diametro esterno', asse: 'X', d: 1 },
    tornioInt: { modo: 'tornio', t: 'Diametro interno (foro)', asse: 'X', d: 1 },
    tornioLung: { modo: 'tornio', t: 'Lunghezza dalla faccia', asse: 'Z', d: -1 },
    fresaEst: { modo: 'fresa', t: 'Contorno esterno (G41/G42)', asse: 'D', d: 1 },
    fresaInt: { modo: 'fresa', t: 'Tasca o foro (G41/G42)', asse: 'D', d: -1 },
    fresaProf: { modo: 'fresa', t: 'Profondità', asse: 'H', d: -1 }
  };
  /**
   * Correzione da scrivere nella tabella usura. c = {caso, nominale, toll ('h6', '+0,1 -0,05', vuota), misurata, usura (valore di adesso),
   * lati (1 o 2: il contorno di fresa lavora una o due pareti della quota), inDiametro (la macchina vuole D in diametro)}.
   * Si punta al centro della tolleranza. Ritorna {errore} o {asse, voluta, min, max, scarto, delta, usura, stato: 'ok'|'recupera'|'scarto', testo}.
   */
  function correttore(c) {
    const K = CASI[c.caso] || CASI.tornioEst, nom = O.num(c.nominale), mis = O.num(c.misurata), us = O.num(c.usura) || 0;
    if (!(nom > 0)) return { errore: 'Scrivi la quota del disegno.' };
    const t = O.leggiTolleranza(nom, c.toll);
    if (t.errore) return { errore: t.errore };
    const voluta = r3(nom + (t.sup + t.inf) / 2), min = r3(nom + t.inf), max = r3(nom + t.sup);
    if (!(mis > 0)) return { errore: 'Scrivi la misura trovata.', voluta, min, max };
    const scarto = r3(mis - voluta);
    if (Math.abs(scarto) > 5) return { errore: 'La misura è lontana ' + tx(Math.abs(scarto)) + ' mm dalla quota: non è usura. Controlla utensile, origine e programma.', voluta, min, max };
    let q = voluta - mis;
    if (K.asse === 'D') q = q / (Number(c.lati) === 1 ? 1 : 2) * (c.inDiametro ? 2 : 1);
    const delta = r3(q * K.d), dentro = min < max && mis >= min - 1e-9 && mis <= max + 1e-9;
    // il materiale tolto non torna: esterno gia piccolo, foro gia grande, spallamento gia troppo lontano dalla faccia, quota gia troppo profonda
    const tolto = c.caso === 'tornioInt' || c.caso === 'tornioLung' || c.caso === 'fresaInt' || c.caso === 'fresaProf' ? scarto > 0 : scarto < 0;
    const stato = dentro || Math.abs(scarto) < 0.0005 ? 'ok' : tolto ? 'scarto' : 'recupera';
    return { asse: K.asse, voluta, min, max, scarto, delta, usura: r3(us + delta), stato };
  }
  /** Cilindro che viene conico: d1 vicino alla testa, d2 a distanza l verso il mandrino. Ritorna {diff, perCento, u}: u = quanto correggere X alla fine della passata. */
  function conicita(d1, d2, l) {
    d1 = O.num(d1); d2 = O.num(d2); l = O.num(l);
    if (!(d1 > 0 && d2 > 0 && l > 0)) return { errore: 'Scrivi i due diametri e la distanza.' };
    const diff = r3(d2 - d1);
    return { diff, perCento: r3(diff / l * 100), u: r3(-diff) };
  }

  // ----- ripartenza a meta programma -----
  const pulita = r => String(r).replace(/\([^)]*\)/g, ' ').replace(/;.*$/, '').toUpperCase().trim();
  const parole = r => (pulita(r).match(/[A-Z]\s*[+-]?(?:\d+\.?\d*|\.\d+)/g) || []).map(p => [p[0], p.slice(1).replace(/\s+/g, '')]);
  /**
   * I punti da cui un programma si puo riprendere senza rischi: i cambi utensile e, dentro ogni utensile, i rapidi che partono fuori dal pezzo
   * senza compensazione raggio, in quote assolute e senza cicli aperti. Ritorna {modo, punti: [{riga, tipo: 'utensile'|'rapido', t, stato}], utensili, errore}.
   */
  function puntiRipartenza(testo, opz) {
    const righe = String(testo).replace(/\r/g, '').split('\n'), R = O.eseguiISO(testo, { modo: (opz && opz.modo) || 'auto' }), tornio = R.modo === 'tornio';
    if (/[#\[]|\b(GOTO|WHILE)\b/i.test(righe.map(pulita).join('\n'))) return { modo: R.modo, punti: [], utensili: [], errore: 'Il programma usa variabili o salti: la ripartenza automatica non è sicura. Riparti dall\'inizio di un utensile, a mano.' };
    if (R.errore) return { modo: R.modo, punti: [], utensili: [], errore: 'Il programma ha un errore: ' + R.errore };
    // posizione prima di ogni riga
    const S = R.segmenti, fino = righe.length, pos = new Array(fino + 1).fill(null);
    for (const s of S) if (s.riga >= 0 && s.riga < fino) pos[s.riga + 1] = { x: s.x, y: s.y, z: s.z };
    for (let i = 1; i <= fino; i++) if (!pos[i]) pos[i] = pos[i - 1];
    const taglio = S.filter(s => !s.rapido);
    const xMax = tornio ? Math.max(0, ...taglio.map(s => Math.max(Math.abs(s.x0), Math.abs(s.x)))) : 0;
    // davanti (o sopra) a dove comincia ogni taglio: vale anche se l'origine e sulla tavola o al mandrino
    const zAlto = taglio.length ? Math.max(...taglio.map(s => Math.max(s.z0, s.z))) : Infinity;
    const st = { t: null, tRiga: -1, g20: null, piano: tornio ? 18 : 17, ass: true, wcs: '', comp: false, avanz: '', s: null, css: false, limite: '', giro: 0, m8: false, h: null, conH: false, ciclo: false, moto: null, f: null, primoTaglio: false };
    const punti = [], utensili = [];
    let prossimoT = null, saltaFino = null;
    for (let i = 0; i < fino; i++) {
      const W = parole(righe[i]), G = W.filter(w => w[0] === 'G').map(w => Number(w[1])), M = W.filter(w => w[0] === 'M').map(w => Number(w[1])), v = k => { const w = W.find(q => q[0] === k); return w ? w[1] : undefined; };
      if (!W.length) continue;
      if (M.some(m => m === 30 || m === 2 || m === 99)) break;
      if (M.includes(98) || G.includes(65) || G.includes(66)) { st.ciclo = true; continue; }
      const n = v('N');
      if (saltaFino !== null) { if (n !== undefined && Number(n) === saltaFino) saltaFino = null; continue; }   // il profilo di un G71/G72/G73
      // --- punto sicuro prima di questa riga?
      const p = pos[i], haT = v('T') !== undefined, soloMoto = G.every(g => [0, 1, 90, 40, 80].includes(g));
      const cambio = haT && (tornio || M.includes(6));
      if (!cambio && st.t !== null && st.primoTaglio && G.includes(0) && soloMoto && !M.length && !haT && st.ass && !st.comp && !st.ciclo && p &&
        (tornio ? p.z >= zAlto - 1e-6 || p.z >= 0.5 && Math.abs(p.x) >= xMax - 1e-6 : p.z >= zAlto - 1e-6 && v('Z') === undefined && !G.includes(80)))
        punti.push({ riga: i, tipo: 'rapido', t: st.t, stato: Object.assign({}, st), p: Object.assign({}, p) });
      // --- stato
      for (const g of G) {
        if (g === 20 || g === 21 || g === 70 && !tornio || g === 71 && !tornio) st.g20 = g;
        else if (g >= 17 && g <= 19) st.piano = g;
        else if (g === 90 && !tornio) st.ass = true; else if (g === 91) st.ass = false;
        else if (g >= 54 && g <= 59 && Number.isInteger(g)) st.wcs = 'G' + g;
        else if (g === 41 || g === 42) st.comp = true; else if (g === 40) st.comp = false;
        else if (g === 94 || g === 95 || g === 98 || g === 99) { if (tornio ? g === 98 || g === 99 : g === 94 || g === 95) st.avanz = 'G' + g; }
        else if (g === 96) st.css = true; else if (g === 97) st.css = false;
        else if ((g === 50 || g === 92) && v('S') !== undefined && v('X') === undefined) st.limite = 'G' + g + ' S' + v('S');
        if (g === 43 || g === 44) st.conH = true; if (g === 49) st.conH = false;
        if (g === 68 || g === 51 || g === 16) st.ciclo = true;
        if (!tornio && g >= 73 && g <= 89 && g !== 80) st.ciclo = true;
        if (g === 80 || g === 69 || g === 15) st.ciclo = false;
        if (tornio && [71, 72, 73].includes(g) && v('Q') !== undefined && v('P') !== undefined) { const q = Number(v('Q')); if (righe.some((r, k) => k > i && Number((parole(r).find(w => w[0] === 'N') || [])[1]) === q)) saltaFino = q; }
        if (tornio && [90, 92, 94].includes(g) && (v('X') !== undefined || v('U') !== undefined)) st.ciclo = true;
        if ([0, 1, 2, 3, 32, 33].includes(g)) { st.moto = g; if (tornio) st.ciclo = false; }
      }
      if (v('H') !== undefined) st.h = v('H');
      if (v('F') !== undefined) st.f = v('F');
      if (v('S') !== undefined && !/^G(50|92)/.test(pulita(righe[i]).replace(/^N\d+\s*/, ''))) st.s = v('S');
      if (M.includes(3)) st.giro = 3; if (M.includes(4)) st.giro = 4; if (M.includes(5)) st.giro = 0;
      if (M.includes(8) || M.includes(7)) st.m8 = true; if (M.includes(9)) st.m8 = false;
      if (haT) prossimoT = v('T');
      if (cambio || (!tornio && M.includes(6) && prossimoT !== null)) {
        // il cambio puo stare su due righe (T5 e poi M6): si riparte dalla prima
        const vecchia = !tornio && !haT, r0 = vecchia ? Math.max(0, i - [1, 2, 3].find(k => parole(righe[i - k] || '').some(w => w[0] === 'T')) || i) : i;
        const com = ([r0 - 1, i, i - 1].map(k => (String(righe[k] || '').match(/\(([^)]*)\)/) || [])[1]).find(x => x && !/^(FASE|STEP) FINE/.test(x)) || '').replace(/^\s*(FASE|STEP) \d+: */, '').replace(/ T\d+\s*$/, '');
        const t = tornio && String(prossimoT).length > 2 ? Number(String(prossimoT).slice(0, -2)) : Number(prossimoT);
        st.t = t; st.f = null; st.tTesto = String(prossimoT); st.tRiga = r0; st.primoTaglio = false; st.conH = false; st.h = null;
        if (tornio) st.ciclo = false;
        punti.push({ riga: r0, tipo: 'utensile', t, titolo: com.trim(), stato: Object.assign({}, st), p: pos[r0] ? Object.assign({}, pos[r0]) : null });
        utensili.push({ t, riga: r0, titolo: com.trim() });
      }
      if ([1, 2, 3, 32, 33].includes(st.moto) || st.ciclo || saltaFino !== null) st.primoTaglio = true;
    }
    // un rapido dopo l'ultimo taglio dell'utensile (il ritorno) non serve per ripartire
    const utili = punti.filter(p => p.tipo === 'utensile' || taglio.some(x => x.riga >= p.riga && x.riga < (utensili.find(u => u.riga > p.riga) || { riga: Infinity }).riga));
    return { modo: R.modo, punti: utili, utensili, righe };
  }
  /** L'ultimo punto sicuro prima della riga (contata da 0) in cui ci si e fermati. */
  function puntoPrima(P, riga) { let q = null; for (const p of P.punti) if (p.riga <= riga) q = p; return q; }
  /**
   * Il programma che riparte da un punto: testata, stato della macchina ricostruito, avvicinamento e poi le righe originali.
   * Prima di darlo si controlla: i tagli del programma nuovo devono essere la coda di quelli originali. Ritorna {righe, testata (quante righe aggiunte), verificato, note, errore}.
   */
  function ripartiDa(testo, punto, opz) {
    opz = opz || {};
    const righe = String(testo).replace(/\r/g, '').split('\n'), tornio = (opz.modo || O.eseguiISO(testo, {}).modo) === 'tornio', s = punto.stato, T = [], note = [];
    const n = x => { let q = r3(x).toFixed(3).replace(/0+$/, ''); if (q === '-0.') q = '0.'; return q; }, pr = O.eseguiISO(testo, { modo: tornio ? 'tornio' : 'fresa' });
    const pollici = s.g20 === 20 || (s.g20 === 70 && !tornio), k = pollici ? 25.4 : 1, nome = righe.map(r => /^\s*(O\d+)/i.exec(r)).find(Boolean);
    T.push('%', (nome ? nome[1].toUpperCase() : 'O0001') + ' (' + O.com('Ripartenza da riga ' + (punto.riga + 1)) + ')', '(' + O.com('Controllare a vuoto prima di lavorare') + ')');
    const base = [s.g20 ? 'G' + s.g20 : 'G21', 'G' + s.piano, 'G40'];
    if (tornio) T.push(base.concat(s.avanz || 'G99').join(' '));
    else { T.push(base.concat('G49', 'G80', 'G90', s.avanz || [], s.wcs || []).join(' ')); }
    if (punto.tipo === 'rapido') {
      const p = punto.p;
      if (tornio) {
        T.push('T' + s.tTesto);
        if (s.limite) T.push(s.limite);
        T.push((s.css ? 'G96' : 'G97') + ' S' + (s.s || 0) + ' M' + (s.giro || 3));
        T.push('G0 X' + n(p.x / k) + ' Z' + n(p.z / k) + (s.m8 ? ' M8' : ''));
      } else {
        T.push('T' + s.tTesto + ' M6', 'S' + (s.s || 0) + ' M' + (s.giro || 3), 'G0 X' + n(p.x / k) + ' Y' + n(p.y / k));
        T.push((s.conH ? 'G43 H' + (s.h || s.t) + ' ' : '') + 'Z' + n(p.z / k) + (s.m8 ? ' M8' : ''));
      }
      if (s.f) T.push('F' + s.f);
    } else if (tornio && s.limite) T.push(s.limite);
    note.push(tornio ? 'Porta la torretta nella posizione di cambio prima di partire.' : 'Porta l\'asse Z in alto, lontano dal pezzo, prima di partire.');
    if (!tornio && !s.wcs) note.push('Nel programma non c\'è G54-G59: controlla che sia attiva l\'origine giusta.');
    if (punto.tipo === 'rapido' && !tornio && !s.conH) note.push('Il programma non usa G43: controlla la lunghezza dell\'utensile.');
    const out = T.concat(righe.slice(punto.riga));
    // controllo: stessi tagli dell'originale da qui in poi
    const nuovo = O.eseguiISO(out.join('\n'), { modo: tornio ? 'tornio' : 'fresa' }), q = S => S.filter(x => !x.rapido).map(x => [x.x0, x.y0, x.z0, x.x, x.y, x.z, x.t, x.f, x.n]);
    const A = q(pr.segmenti), B = q(nuovo.segmenti), sfas = A.length - B.length;
    const verificato = !nuovo.errore && B.length > 0 && sfas >= 0 && B.every((b, i) => b.every((w, j) => Math.abs((w || 0) - (A[i + sfas][j] || 0)) < 0.002 || (j === 8 && Math.abs(w - A[i + sfas][j]) <= 1)));
    if (!verificato) return { errore: 'Da questa riga il programma non riparte uguale all\'originale: scegli l\'inizio dell\'utensile.' };
    return { righe: out, testata: T.length, verificato, note, tagli: B.length, saltati: sfas };
  }

  // ----- contapezzi -----
  /** Un pezzo in piu (o in meno con -1): conta anche i pezzi fatti da ogni tagliente. */
  function contaPezzo(C, passo) {
    passo = passo || 1;
    C.fatti = Math.max(0, (Number(C.fatti) || 0) + passo);
    (C.utensili || []).forEach(u => { u.fatti = Math.max(0, (Number(u.fatti) || 0) + passo); });
    return C;
  }
  /** Come va la serie: {fatti, mancano, minuti (che mancano), utensili: [{..., restano, stato: 'ok'|'presto'|'cambia'}], daCambiare: [..]}. */
  function statoSerie(C) {
    const fatti = Number(C.fatti) || 0, tot = O.num(C.daFare), tc = O.num(C.tempo), mancano = tot > 0 ? Math.max(0, tot - fatti) : NaN;
    const ut = (C.utensili || []).map(u => {
      const vita = O.num(u.vita), f = Number(u.fatti) || 0, restano = vita > 0 ? vita - f : NaN;
      return Object.assign({}, u, { restano, stato: !(vita > 0) ? 'ok' : restano <= 0 ? 'cambia' : restano <= Math.max(1, Math.ceil(vita * 0.1)) ? 'presto' : 'ok' });
    });
    return { fatti, mancano, minuti: tc > 0 && mancano >= 0 && mancano * tc < 1e7 ? mancano * tc : NaN, utensili: ut, daCambiare: ut.filter(u => u.stato === 'cambia') };
  }
  /** Pezzi che un tagliente puo fare: minuti di vita diviso i minuti di taglio per pezzo. */
  const pezziPerTagliente = (vitaMin, taglioMin) => (vitaMin > 0 && taglioMin > 0 ? Math.max(1, Math.floor(vitaMin / taglioMin + 1e-9)) : NaN);

  // ----- calcoli da banco -----
  // filetto metrico esterno: scostamento g e tolleranza grado 6 sul diametro medio (ISO 965, in micron)
  const ES_G = { 0.5: 20, 0.6: 21, 0.7: 22, 0.75: 22, 0.8: 24, 1: 26, 1.25: 28, 1.5: 32, 1.75: 34, 2: 38, 2.5: 42, 3: 48, 3.5: 53, 4: 60, 4.5: 63, 5: 71, 5.5: 75, 6: 80 };
  const R40 = [60, 63, 67, 71, 75, 80, 85, 90, 95, 100, 106, 112, 118, 125, 132, 140, 150, 160, 170, 180, 190, 200, 212, 224, 236, 250, 265, 280, 300, 315, 335, 355, 375, 400, 425, 450, 475, 500];
  const GRADINI = [0.99, 1.4, 2.8, 5.6, 11.2, 22.4, 45, 90, 180, 355];
  /** Limiti del diametro medio 6g: {d2, max, min}. */
  function medio6g(d, p) {
    const i = GRADINI.findIndex((g, k) => d > g && d <= GRADINI[k + 1]), d2 = d - 0.649519 * p;
    if (i < 0) return null;
    const td = 90 * Math.pow(p, 0.4) * Math.pow(Math.sqrt(GRADINI[i] * GRADINI[i + 1]), 0.1), es = ES_G[p] || Math.round(15 + 11 * p);
    const T = p === 0.5 && i === 2 ? 75 : R40.reduce((a, b) => (Math.abs(Math.log(b / td)) < Math.abs(Math.log(a / td)) ? b : a));
    return { d2, max: d2 - es / 1000, min: d2 - (es + T) / 1000 };
  }
  /** Misura sui tre fili di un filetto metrico 60° esterno. w vuoto = filo ideale; m = misura letta. */
  function treFili(d, p, w, m) {
    if (!(d > 0 && p > 0) || p > d / 2) return null;
    const ideale = p / (2 * Math.cos(Math.PI / 6)), filo = w > 0 ? w : ideale, k = 3 * filo - 0.866025 * p, L = medio6g(d, p);
    // il filo deve toccare i fianchi: ne dentro la cresta ne sul fondo
    const r = { ideale, filo, adatto: filo >= 0.505 * p && filo <= 1.01 * p, d2: d - 0.649519 * p, nominale: d - 0.649519 * p + k };
    if (L) Object.assign(r, { mMax: L.max + k, mMin: L.min + k, d2Max: L.max, d2Min: L.min });
    if (m > 0) { r.d2Letto = m - k; if (L) r.esito = m > L.max + k + 5e-4 ? 'grosso' : m < L.min + k - 5e-4 ? 'piccolo' : 'buono'; }
    return r;
  }
  /** Spessore sotto una griffa dell'autocentrante a 3 griffe per tornire eccentrico di e un pezzo di diametro d. */
  function eccentrico(d, e) {
    if (!(d > 0 && e > 0) || e >= d / 2) return null;
    const r = d / 2; return { spessore: 1.5 * e - r + Math.sqrt(r * r - 0.75 * e * e), semplice: 1.5 * e, comparatore: 2 * e };
  }
  /** Poligono regolare (4, 6, 8 lati) dal tondo: s = misura tra i piani, d = tondo. Se manca uno si calcola dall'altro. */
  function poligonoDalTondo(lati, s, d) {
    const c = Math.cos(Math.PI / lati); if (!(lati >= 4) || !(s > 0 || d > 0)) return null;
    const tondo = s > 0 ? s / c : d, piani = s > 0 ? s : d * c, barra = s > 0 && d > 0 ? d : tondo;
    return { tondo, piani, lato: piani * Math.tan(Math.PI / lati), passata: (barra - piani) / 2, vivo: barra >= tondo - 1e-9 };
  }
  /** Coppia di serraggio indicativa (vite metrica, 90% dello snervamento), attrito mu nel filetto e sotto testa. */
  function coppiaVite(d, p, classe, mu) {
    const Rp = { '8.8': d > 16 ? 660 : 640, '10.9': 940, '12.9': 1100, '5.8': 420, 'A2-70': 450, 'A4-80': 600 }[classe];
    if (!(d > 0 && p > 0 && mu > 0 && Rp) || p > d / 2) return null;
    const d2 = d - 0.649519 * p, d3 = d - 1.226869 * p, ds = (d2 + d3) / 2, As = Math.PI / 4 * ds * ds;
    const t = 2 * d2 / ds * (p / (Math.PI * d2) + 1.155 * mu), F = 0.9 * Rp * As / Math.sqrt(1 + 3 * t * t);
    return { precarico: F / 1000, coppia: F * (0.159 * p + 0.577 * d2 * mu + 0.675 * d * mu) / 1000, sezione: As, snervamento: Rp };
  }
  /** Centro e diametro da tre punti toccati sul foro o sul perno; dTasto > 0: diametro della sfera (dentro +, fuori -). */
  function centroTrePunti(P, dTasto, dentro) {
    const [a, b, c] = P; if (P.length !== 3 || P.some(q => !isFinite(q.x) || !isFinite(q.y))) return null;
    const D = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
    if (Math.abs(D) < 1e-6) return { errore: 'I tre punti sono sulla stessa linea: toccane uno più lontano.' };
    const q = u => u.x * u.x + u.y * u.y, x = (q(a) * (b.y - c.y) + q(b) * (c.y - a.y) + q(c) * (a.y - b.y)) / D, y = (q(a) * (c.x - b.x) + q(b) * (a.x - c.x) + q(c) * (b.x - a.x)) / D;
    const d = 2 * Math.hypot(a.x - x, a.y - y) + (dTasto > 0 ? (dentro ? dTasto : -dTasto) : 0);
    return d > 0 ? { x, y, d } : { errore: 'Il diametro viene negativo: controlla il diametro del tastatore.' };
  }
  /** Pezzo storto in morsa: differenza di lettura diff su una distanza l. */
  const storto = (l, diff) => (l > 0 && isFinite(diff) && Math.abs(diff) < l ? { gradi: Math.asin(diff / l) * 180 / Math.PI, per100: diff / l * 100 } : null);
  /**
   * Taglio delle barre: elenco "lunghezza x quanti" per riga. Mette prima i pezzi lunghi, ognuno nella barra dove avanza meno.
   * Ritorna {barre: [{pezzi: [..], avanzo}], nPezzi, usato (%), errore}.
   */
  function taglioBarre(elenco, barra, lama, presa) {
    if (!(barra > 0)) return { errore: 'Scrivi la lunghezza della barra.' };
    lama = lama > 0 ? lama : 0; const utile = barra - (presa > 0 ? presa : 0), L = [];
    for (const r of String(elenco || '').split(/\n|;/)) {
      if (!r.trim()) continue;
      const m = /^\s*(\d+(?:[.,]\d+)?)\s*(?:mm)?\s*(?:[x*×]\s*|\s+)?(\d+)?\s*(?:pz|pezzi)?\s*$/i.exec(r);
      if (!m) return { errore: 'Riga non capita: "' + r.trim() + '". Scrivi lunghezza x quantità, per esempio 120 x 8.' };
      const l = O.num(m[1]), n = m[2] ? Number(m[2]) : 1;
      if (l > utile) return { errore: 'Il pezzo da ' + tx(l) + ' mm non ci sta nella barra (utili ' + tx(utile) + ' mm).' };
      if (!(l > 0) || L.length + n > 3000) return { errore: L.length + n > 3000 ? 'Troppi pezzi: al massimo 3000.' : 'Una lunghezza è zero.' };
      for (let k = 0; k < n; k++) L.push(l);
    }
    if (!L.length) return { errore: 'Scrivi i pezzi, uno per riga: lunghezza x quantità.' };
    L.sort((a, b) => b - a);
    const B = [];
    for (const l of L) {
      let q = null; for (const b of B) if (b.resto >= l - 1e-9 && (!q || b.resto < q.resto)) q = b;
      if (!q) { q = { pezzi: [], resto: utile }; B.push(q); }
      q.pezzi.push(l); q.resto = r3(q.resto - l - lama);
    }
    const tot = L.reduce((a, l) => a + l, 0);
    return { barre: B.map(b => ({ pezzi: b.pezzi, avanzo: Math.max(0, b.resto) })), nPezzi: L.length, usato: tot / (B.length * barra) * 100, totale: tot };
  }

  /** Fresa a sfera: diametro che taglia davvero alla profondita ap, cresta che resta con il passo ae, passo per la cresta voluta h (mm). */
  function fresaSfera(D, ap, ae, h) {
    if (!(D > 0)) return null; const R = D / 2, r = {};
    if (ap > 0) r.dEff = ap >= R ? D : 2 * Math.sqrt(ap * (D - ap));
    if (ae > 0) { if (ae >= D) return { errore: 'Il passo laterale è più grande della fresa.' }; r.cresta = R - Math.sqrt(R * R - ae * ae / 4); }
    if (h > 0) { if (h >= R) return { errore: 'La cresta voluta è più grande del raggio.' }; r.passo = 2 * Math.sqrt(h * (D - h)); }
    return r;
  }
  /** Passata laterale piu stretta di mezza fresa: il truciolo e piu sottile dell'avanzamento al dente. k = quanto aumentare fz per averlo giusto. */
  function truciolo(D, ae, fz) {
    if (!(D > 0 && ae > 0 && fz > 0) || ae > D) return null;
    const k = ae >= D / 2 ? 1 : 1 / Math.sqrt(1 - Math.pow(1 - 2 * ae / D, 2));
    return { k, vero: fz / k, fz: fz * k, angolo: Math.acos(1 - 2 * ae / D) * 180 / Math.PI };
  }
  /** Catena di quote: una per riga, "50 ±0,1", "-20 h9". Nominale, caso peggiore e caso probabile (somma dei quadrati). */
  function catenaQuote(testo) {
    let nom = 0, sup = 0, inf = 0, q2 = 0, medio = 0, n = 0;
    for (const riga of String(testo || '').split(/\n/)) {
      if (!riga.trim()) continue;
      const m = /^\s*([+-])?\s*(\d+(?:[.,]\d+)?)(?:\s+(.*)|(\s*(?:±|[a-zA-Z]).*))?$/.exec(riga); if (!m) return { errore: 'Riga non capita: "' + riga.trim() + '". Scrivi per esempio 50 ±0,1 oppure -20 h9.' };
      const s = m[1] === '-' ? -1 : 1, v = O.num(m[2]), t = O.leggiTolleranza(v, m[3] || m[4] || ''); if (t.errore) return { errore: riga.trim() + ': ' + t.errore };
      const a = s > 0 ? t.sup : -t.inf, b = s > 0 ? t.inf : -t.sup; nom += s * v; sup += a; inf += b; medio += (a + b) / 2; q2 += Math.pow((a - b) / 2, 2); n++;
    }
    if (n < 2) return { errore: 'Scrivi almeno due quote, una per riga.' };
    const c = nom + medio, d = Math.sqrt(q2); return { n, nominale: r3(nom), max: r3(nom + sup), min: r3(nom + inf), probMax: r3(c + d), probMin: r3(c - d) };
  }
  /** Bonta di una serie di misure: media, scarto tipo, Cp, Cpk, quanto correggere. */
  function capacita(testo, nominale, toll) {
    const L = String(testo || '').split(/[\s;]+/).filter(Boolean).map(x => O.num(x)); if (L.some(x => !isFinite(x))) return { errore: 'Una misura non è un numero: scrivile separate da uno spazio o una per riga.' };
    if (L.length < 5) return { errore: 'Scrivi almeno 5 misure (meglio 25 o più).' };
    const t = O.leggiTolleranza(nominale, toll); if (t.errore) return { errore: t.errore }; if (!(t.sup > t.inf)) return { errore: 'Scrivi la tolleranza: H7, ±0,05 oppure +0,1 -0,05.' };
    const n = L.length, su = nominale + t.sup, giu = nominale + t.inf, media = L.reduce((a, x) => a + x, 0) / n, s = Math.sqrt(L.reduce((a, x) => a + (x - media) * (x - media), 0) / (n - 1));
    const zero = s < 1e-9, cp = zero ? Infinity : (su - giu) / (6 * s), cpk = zero ? (media <= su && media >= giu ? Infinity : -Infinity) : Math.min(su - media, media - giu) / (3 * s);
    return { n, media, s, min: Math.min(...L), max: Math.max(...L), su, giu, cp, cpk, sposta: (su + giu) / 2 - media, fuori: L.filter(x => x > su + 1e-9 || x < giu - 1e-9).length, stato: cpk >= 1.33 ? 'buona' : cpk >= 1 ? 'limite' : 'scarsa' };
  }
  /**
   * Preventivo: prezzo a pezzo per una quantita. c = {kg, prezzoKg, ciclo (min), attrezz (min per il lotto), oraria, utensili, esterne (euro a pezzo), scarto (%), ricarico (%)}.
   * I costi del pezzo crescono con lo scarto; l'attrezzaggio si divide per i pezzi buoni.
   */
  function preventivo(c, pezzi) {
    const p = x => { const v = O.num(x); return v > 0 ? v : 0; }, n = Math.max(1, Math.round(p(pezzi)) || 1), scarto = Math.min(90, p(c.scarto));
    const materiale = p(c.kg) * p(c.prezzoKg), lavoro = p(c.ciclo) / 60 * p(c.oraria), attrezzaggio = p(c.attrezz) / 60 * p(c.oraria) / n, altro = p(c.utensili) + p(c.esterne);
    const persi = (materiale + lavoro + altro) * (1 / (1 - scarto / 100) - 1), costo = materiale + lavoro + altro + persi + attrezzaggio, prezzo = costo * (1 + p(c.ricarico) / 100);
    return { pezzi: n, materiale, lavoro, attrezzaggio, altro, persi, costo, prezzo, totale: prezzo * n, ore: (p(c.ciclo) * n / (1 - scarto / 100) + p(c.attrezz)) / 60 };
  }

  Object.assign(O, { fresaSfera, truciolo, catenaQuote, capacita, preventivo, treFili, medio6g, eccentrico, poligonoDalTondo, coppiaVite, centroTrePunti, storto, taglioBarre, CASI_CORRETTORE: CASI, correttore, conicita, puntiRipartenza, puntoPrima, ripartiDa, contaPezzo, statoSerie, pezziPerTagliente });
  if (typeof module !== 'undefined' && module.exports) module.exports = O;
})(typeof self !== 'undefined' ? self : this);
