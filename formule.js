// ===== Hich-Officina: "Come si calcola": per ogni calcolatrice le formule con i numeri dell'utente, da rifare a mano =====
(function (radice) {
  'use strict';
  const O = (typeof module !== 'undefined' && module.exports) ? require('./norme.js') : (radice.Officina = radice.Officina || {});
  const FUNZIONI = ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'π'];
  const SIMBOLO = /[A-Za-zα-ωΑ-Ω][A-Za-z0-9α-ω]*/g;
  // Ogni calcolatrice: s = simboli presi dai campi ('D:d' = simbolo D, campo d); f(v numeri, g scelte, x {nmaxTornio, nmaxFresa, S}) = righe
  // [nome del risultato, formula, decimali, unita]. Un simbolo calcolato si usa nelle righe dopo; x.S aggiunge simboli che non sono campi: [valore, nome].
  const N = (D, dec) => ['Velocità mandrino (n)', 'n = 1000 · Vc / (π · ' + (D || 'D') + ')', dec || 0, 'giri/min'];
  const F = {
    fresa: { s: 'D:d z:z Vc:vc fz:fz ap:ap ae:ae', f: v => [N(), ['Avanzamento lineare', 'Vf = n · z · fz', 0, 'mm/min'], v.ap > 0 && v.ae > 0 && ['Truciolo asportato', 'Q = ap · ae · Vf / 1000', 1, 'cm³/min']] },
    tornio: { s: 'D:d Vc:vc f:f r:r ap:ap L:l', f(v, g, x) {
      const max = v.nmax > 0 ? v.nmax : x.nmaxTornio, lim = 1000 * v.vc / (Math.PI * v.d) > max;
      if (lim) x.S.nmax = [max, 'Giri massimi'];
      return [lim ? ['Velocità mandrino (n)', 'n = nmax', 0, 'giri/min'] : N(), lim && ['Vc vera', 'Vr = π · D · n / 1000', 0, 'm/min'], ['Avanzamento', 'Vf = n · f', 0, 'mm/min'], v.r > 0 && ['Ra teorica', 'Ra = 1000 · f² / (32 · r)', 2, 'µm'],
        v.l > 0 && ['Tempo passata', 't = 60 · L / Vf', 0, 's'], v.ap > 0 && ['Truciolo', 'Q = ' + (lim ? 'Vr' : 'Vc') + ' · ap · f', 1, 'cm³/min']]; } },
    foro: { s: 'D:d Vc:vc f:f P:prof', f(v, g, x) {
      const b = g.tipo === 'puntaHSS' ? 118 : g.tipo === 'centrino' ? 90 : g.tipo === 'puntaIns' ? 0 : 140;
      if (b) x.S.β = [b, 'Angolo della punta'];
      return [N(), ['Avanzamento', 'Vf = n · f', 0, 'mm/min'], b && ['Altezza della punta', 'h = D / (2 · tan(β / 2))', 2, 'mm'], v.prof > 0 && ['Tempo', b ? 't = 60 · (P + h) / Vf' : 't = 60 · P / Vf', 0, 's']]; } },
    maschio: { s: 'D:d p:p Vc:vc', f: v => [v.vc > 0 && N(), v.vc > 0 && ['Avanzamento', 'Vf = n · p', 0, 'mm/min'], ['Preforo maschio a taglio', 'Dt = D - p', 2, 'mm'], ['Preforo maschio a rullare', 'Dr = D - 0.45 · p', 2, 'mm'], ['Nocciolo madrevite D1', 'D1 = D - 1.082532 · p', 3, 'mm']] },
    filetto: { s: 'D:d p:p N:n', f: (v, g) => (g.tipo !== 'int' ? [['Profondità radiale', 'h = 0.613343 · p', 3, 'mm'], ['Diametro di fondo', 'd3 = D - 2 · h', 3, 'mm']] : [['Profondità radiale', 'h = 0.541266 · p', 3, 'mm'], ['Si parte da D1', 'D1 = D - 1.082532 · p', 3, 'mm']])
      .concat([['Diametro medio', 'd2 = D - 0.649519 · p', 3, 'mm'], v.n === Math.round(v.n) && ['Profondità della prima passata', 'h1 = h · √(1 / N)', 3, 'mm']]) },
    cono: { s: 'D:D d:dm L:l', f: v => [['Semiangolo', 'α = atan((D - d) / (2 · L))', 4, '°'], ['Angolo del cono', 'β = 2 · α', 4, '°'], v.D > v.dm && ['Conicità', 'C = L / (D - d)', 2, ''], ['Pendenza', 'p = 100 · (D - d) / (2 · L)', 2, '%']] },
    cerchio: { s: 'Dc:dc N:n α:a', f: v => v.n === Math.round(v.n) && isFinite(v.a) ? [['Distanza tra due fori', 's = Dc · sin(180 / N)', 3, 'mm'], ['Angolo tra i fori', 'β = 360 / N', 4, '°'], ['X del primo foro', 'X = Dc / 2 · cos(α)', 3, 'mm'], ['Y del primo foro', 'Y = Dc / 2 · sin(α)', 3, 'mm']] : [] },
    peso: { s: 'D:d d:di a:a b:b s:s L:l ρ:rho', f: (v, g) => [['Sezione', { tubo: 'A = π · (D² - d²) / 4', piatto: 'A = a · b', esagono: 'A = √(3) / 2 · s²' }[g.forma] || 'A = π · D² / 4', 2, 'mm²'], ['Volume', 'V = A · L / 1000000', 3, 'dm³'], ['Peso', 'm = V · ρ', 2, 'kg'], ['Peso al metro', 'M = 1000 · m / L', 2, 'kg/m']] },
    triangolo: { s: 'a:a b:b c:c α:A', f(v) {
      const si = x => x > 0, A1 = si(v.A) && v.A < 90, a = q => ['Cateto a', 'a = ' + q, 4, 'mm'], b = q => ['Cateto b', 'b = ' + q, 4, 'mm'], c = q => ['Ipotenusa c', 'c = ' + q, 4, 'mm'], A = q => ['Angolo α', 'α = ' + q, 4, '°'];
      const r = si(v.a) && si(v.b) ? [c('√(a² + b²)'), A('atan(a / b)')] : si(v.a) && si(v.c) && v.c > v.a ? [b('√(c² - a²)'), A('asin(a / c)')] : si(v.b) && si(v.c) && v.c > v.b ? [a('√(c² - b²)'), A('acos(b / c)')]
        : A1 && si(v.a) ? [b('a / tan(α)'), c('a / sin(α)')] : A1 && si(v.b) ? [a('b · tan(α)'), c('b / cos(α)')] : A1 && si(v.c) ? [a('c · sin(α)'), b('c · cos(α)')] : null;
      return r && r.concat([['Angolo β', 'β = 90 - α', 4, '°']]); } },
    rugo: { s: 'Ra:ra r:r', f: () => [['Avanzamento massimo', 'f = √(32 · r · Ra / 1000)', 3, 'mm/giro'], ['Avanzamento consigliato', 'fc = 0.8 · f', 3, 'mm/giro']] },
    seno: { s: 'L:L α:ang h:h', f: v => [v.ang > 0 ? ['Altezza', 'h = L · sin(α)', 4, 'mm'] : ['Angolo', 'α = asin(h / L)', 4, '°']] },
    ingr: { s: 'm:m z:z z2:z2 α:al', f: v => [['Diametro primitivo', 'd = m · z', 3, 'mm'], ['Diametro esterno (da tornire)', 'da = m · (z + 2)', 3, 'mm'], ['Diametro di fondo', 'df = m · (z - 2.5)', 3, 'mm'], ['Altezza del dente', 'h = 2.25 · m', 3, 'mm'],
      ['Passo', 'p = π · m', 4, 'mm'], ['Spessore del dente', 's = π · m / 2', 3, 'mm'], v.al > 0 && ['Diametro di base', 'db = m · z · cos(α)', 3, 'mm'], v.z2 > 0 && ['Interasse', 'a = m · (z + z2) / 2', 3, 'mm'], v.z2 > 0 && ['Rapporto di trasmissione', 'i = z2 / z', 4, '']] },
    dilat: { s: 'L:L t1:t1 t2:t2', f(v, g, x) { x.S.α = [((O.DILATAZIONE.find(q => q[0] === g.mt) || [])[1]) * 1e6, 'Coefficiente (10⁻⁶/K)']; return [['Variazione di lunghezza', 'ΔL = α · L · (t2 - t1) / 1000', 1, 'µm'], ['Lunghezza finale', 'Lf = L + ΔL / 1000', 4, 'mm']]; } },
    potenza: { s: 'ap:ap ae:ae Vf:vf n:n kc:kc', f(v, g, x) { x.S.η = [v.eta > 0 && v.eta <= 1 ? v.eta : 0.8, 'Rendimento']; return [['Asportazione', 'Q = ap · ae · Vf / 1000', 2, 'cm³/min'], ['Potenza al tagliente', 'Pc = ap · ae · Vf · kc / 60000000', 2, 'kW'], ['Potenza al mandrino', 'P = Pc / η', 2, 'kW'], v.n > 0 && ['Coppia', 'M = 9550 · P / n', 1, 'Nm']]; } },
    tempo: { s: 'L:L Vf:vf', f(v, g, x) { x.S.N = [Math.max(1, Math.round(v.p || 1)), 'Numero di passate']; x.S.Np = [Math.max(1, Math.round(v.np || 1)), 'Numero di pezzi']; return [['Tempo di taglio', 't = L · N / Vf', 2, 'min'], ['Tempo di tutti i pezzi', 'T = t · Np', 2, 'min'], ['Ore', 'H = T / 60', 2, 'h']]; } },
    pollici: { s: 'M:mm', f: v => [v.mm > 0 && ['Pollici', 'P = M / 25.4', 4, '"']] },
    treFili: { s: 'D:d p:p w:w m:m', f: v => [v.w > 0 ? null : ['Filo ideale', 'w = p / (2 · cos(30))', 3, 'mm'], ['Diametro medio', 'd2 = D - 0.649519 · p', 3, 'mm'], ['Misura senza tolleranza', 'M = d2 + 3 · w - 0.866025 · p', 3, 'mm'], v.m > 0 && ['Diametro medio trovato', 'dt = m - 3 · w + 0.866025 · p', 3, 'mm']] },
    eccentrico: { s: 'D:d e:e', f: () => [['Raggio', 'r = D / 2', 3, 'mm'], ['Spessore sotto una griffa', 's = 1.5 · e - r + √(r² - 0.75 · e²)', 2, 'mm'], ['Il comparatore deve segnare', 'c = 2 · e', 2, 'mm']] },
    chiave: { s: 's:s D:d', f(v, g, x) { x.S.N = [Number(g.n) || 6, 'Lati']; const da = v.s > 0; return [da ? ['Tondo minimo a spigoli vivi', 'T = s / cos(180 / N)', 2, 'mm'] : ['Misura massima tra i piani', 's = D · cos(180 / N)', 2, 'mm'], ['Larghezza del piano', 'l = s · tan(180 / N)', 2, 'mm'], ['Da togliere per ogni piano', 'a = (' + (v.d > 0 ? 'D' : 'T') + ' - s) / 2', 3, 'mm'], ['Angolo tra i piani', 'β = 360 / N', 1, '°']]; } },
    coppia: { s: '', f(v, g, x) {
      const [d, p] = String(g.fil || '10x1.5').split('x').map(Number), mu = Number(g.mu) || 0.14, r = O.coppiaVite(d, p, g.cl || '8.8', mu); if (!r) return null;
      Object.assign(x.S, { D: [d, 'Diametro nominale'], p: [p, 'Passo'], μ: [mu, 'Attrito'], Re: [r.snervamento, 'Snervamento (N/mm²)'] });
      return [['Diametro medio', 'd2 = D - 0.649519 · p', 3, 'mm'], ['Diametro di nocciolo', 'd3 = D - 1.226869 · p', 3, 'mm'], ['Sezione resistente', 'As = π / 4 · ((d2 + d3) / 2)²', 1, 'mm²'], ['Torsione nella vite', 'k = 4 · d2 / (d2 + d3) · (p / (π · d2) + 1.155 · μ)', 4, ''],
        ['Forza che stringe', 'F = 0.9 · Re · As / √(1 + 3 · k²) / 1000', 1, 'kN'], ['Coppia di serraggio', 'M = F · (0.159 · p + 0.577 · d2 · μ + 0.675 · D · μ)', r.coppia < 20 ? 1 : 0, 'Nm']]; } },
    sfera: { s: 'D:d ap:ap ae:ae Vc:vc', f(v, g, x) {
      const n = v.ap > 0 && v.vc > 0 && 1000 * v.vc / (Math.PI * (v.ap >= v.d / 2 ? v.d : 2 * Math.sqrt(v.ap * (v.d - v.ap)))), lim = n > x.nmaxFresa; if (lim) x.S.nmax = [x.nmaxFresa, 'Giri massimi']; if (v.h > 0) x.S.h = [v.h / 1000, 'Cresta voluta (mm)'];
      return [v.ap > 0 && ['Diametro che taglia', v.ap >= v.d / 2 ? 'De = D' : 'De = 2 · √(ap · (D - ap))', 2, 'mm'], n > 0 && ['Giri per la Vc', lim ? 'n = nmax' : 'n = 1000 · Vc / (π · De)', 0, 'giri/min'],
        v.ae > 0 && ['Cresta che resta', 'c = 1000 · (D / 2 - √((D / 2)² - ae² / 4))', 1, 'µm'], v.h > 0 && ['Passo per la cresta voluta', 'a = 2 · √(h · (D - h))', 3, 'mm']]; } },
    truciolo: { s: 'D:d ae:ae hm:fz z:z n:n', f: v => [['Rispetto alla tabella', v.ae >= v.d / 2 ? 'k = 1' : 'k = 1 / √(1 - (1 - 2 · ae / D)²)', 2, ''], ['Avanzamento al dente', 'fz = hm · k', 3, 'mm'], v.z > 0 && v.n > 0 && ['Avanzamento', 'Vf = n · z · fz', 0, 'mm/min'], ['Senza correzione il truciolo è', 'hv = hm / k', 3, 'mm'], ['Angolo di presa', 'φ = acos(1 - 2 · ae / D)', 0, '°']] },
    cpk: { s: '', f(v, g, x) {
      const r = O.capacita(g.mis, v.nom, g.toll); if (r.errore || !(r.s > 1e-9)) return null; const alto = r.su - r.media <= r.media - r.giu;
      Object.assign(x.S, { Ls: [r.su, 'Limite superiore'], Li: [r.giu, 'Limite inferiore'], x: [r.media, 'Media delle misure'], s: [r.s, 'Scarto tipo'] });
      return [['Cp', 'Cp = (Ls - Li) / (6 · s)', 2, ''], ['Cpk', alto ? 'Cpk = (Ls - x) / (3 · s)' : 'Cpk = (x - Li) / (3 · s)', 2, '']]; } },
    posizione: { s: 'Xd:xt Yd:yt Xm:xm Ym:ym', f: () => [['Differenza in X', 'Δx = Xm - Xd', 3, 'mm'], ['Differenza in Y', 'Δy = Ym - Yd', 3, 'mm'], ['Errore di posizione Ø', 'E = 2 · √(Δx² + Δy²)', 3, 'mm']] },
    emulsione: { s: 'B:lettura Cv:voluta V:litri Vp:pieno', f(v, g, x) {
      const r = O.emulsione(v); if (!r || r.errore) return null; x.S.k = [v.fattore > 0 ? v.fattore : 1, 'Fattore del prodotto']; const R = v.pieno > 0 ? v.pieno - v.litri : 0;
      return [['Concentrazione', 'C = B · k', 1, '%']].concat(R > 0 && r.olio > 0 && r.acqua > 0 ? [['Olio da aggiungere', 'Vo = (Cv · Vp - C · V) / 100', 1, 'l'], ['Acqua da aggiungere', 'Va = Vp - V - Vo', 1, 'l'], ['Rabbocco al', 'm = 100 · Vo / (Vp - V)', 1, '%']]
        : !(R > 0) && r.olio > 0 ? [['Olio da aggiungere', 'Vo = V · (Cv - C) / (100 - Cv)', 1, 'l']] : !(R > 0) && r.acqua > 0 ? [['Acqua da aggiungere', 'Va = V · (C / Cv - 1)', 1, 'l']] : []); } },
    sporgenza: { s: 'D:d L:L kc:kc ap:ap f:f ae:ae fz:fz z:z', f(v, g, x) { x.S.E = [(O.GAMBI[g.gambo] || O.GAMBI.acciaio).E, 'Rigidezza del gambo (N/mm²)'];
      return [['Forza di taglio', g.tipo === 'fresa' ? 'F = kc · ap · ae · fz · z / (π · D)' : 'F = kc · ap · f', 0, 'N'], ['Flessione in punta', 'δ = 64 · F · L³ / (3 · π · E · D⁴)', 3, 'mm'], ['Sporgenza', 'k = L / D', 1, 'x Ø']]; } },
    // dati della tabella: Vc e avanzamento vengono dal materiale, i giri si arrotondano a 10 come nel programma
    utensile: { s: 'D:d', f(v, g, x) { const r = x.dati; if (!r) return null; x.S.Vc = [r.vc, 'Velocità di taglio']; if (r.fz !== undefined) { x.S.fz = [r.fz, 'Avanzamento al dente']; x.S.z = [v.z > 0 ? v.z : 1, 'Taglienti']; } else x.S.f = [r.fn, 'Avanzamento al giro'];
      x.S.n = [r.n, 'Giri usati (arrotondati o al massimo della macchina)'];
      return [['Giri dalla Vc', 'nt = 1000 · Vc / (π · D)', 0, 'giri/min'], ['Avanzamento', r.fz !== undefined ? 'Vf = n · z · fz' : 'Vf = n · f', 0, 'mm/min']]; } }
  };

  /** La formula in una forma che O.espressione sa calcolare, coi valori al posto dei simboli. */
  const conta = (f, val) => O.espressione(f.replace(/π/g, ' pi ').replace(SIMBOLO, s => (FUNZIONI.includes(s) || s === 'pi' ? s : '(' + (s in val ? val[s].toFixed(12) : 'nullo') + ')'))
    .replace(/√/g, 'sqrt').replace(/·/g, '*').replace(/²/g, '^2').replace(/³/g, '^3').replace(/⁴/g, '^4'));
  /**
   * Le formule di una calcolatrice coi numeri dentro. campi = i suoi campi (per i nomi), v = numeri, g = valori grezzi, x = {nmaxTornio, nmaxFresa, dati}.
   * scrivi(numero, decimali) scrive un numero. Ritorna {righe: [{nome, formula, numeri, valore, dec, u}], simboli: [[simbolo, nome]]} o null.
   */
  function comeSiCalcola(id, campi, v, g, x, scrivi) {
    const d = F[id]; if (!d) return null;
    const val = {}, nome = {}, dec = {}, X = Object.assign({}, x, { S: {} });
    d.s.split(' ').filter(Boolean).forEach(q => { const [s, c] = q.split(':'), k = (campi || []).find(y => y.id === c), n = typeof v[c] === 'number' && isFinite(v[c]) ? v[c] : O.num(g[c]); if (k && isFinite(n)) { val[s] = n; nome[s] = k.et; } });
    const R = (d.f(v, g, X) || []).filter(Boolean); if (!R.length) return null;
    for (const s in X.S) { val[s] = X.S[s][0]; nome[s] = X.S[s][1]; }
    const usati = new Set(), righe = [], virgola = /,/.test(scrivi(0.5, 1));
    for (const [et, formula, cifre, u] of R) {
      const [s, f] = formula.split(' = '), y = conta(f, val); if (!isFinite(y)) return null;
      const testo = q => (virgola ? q.replace(/(\d)\.(\d)/g, '$1,$2') : q);
      const numeri = testo(f).replace(SIMBOLO, q => { if (FUNZIONI.includes(q)) return q; if (nome[q]) usati.add(q); const w = val[q], t = scrivi(w, dec[q] === undefined ? 6 : Math.max(dec[q], 4)); return w < 0 ? '(' + t + ')' : t; });
      righe.push({ nome: et, formula: s + ' = ' + testo(f), numeri, valore: y, dec: cifre, u }); val[s] = y; dec[s] = cifre; delete nome[s];
    }
    return { righe, simboli: [...usati].map(s => [s, X.S[s] ? X.S[s][1] : (campi.find(c => d.s.split(' ').includes(s + ':' + c.id)) || {}).et || '']) };
  }
  Object.assign(O, { comeSiCalcola, CON_FORMULE: Object.keys(F) });
  if (typeof module !== 'undefined' && module.exports) module.exports = O;
})(typeof self !== 'undefined' ? self : this);
