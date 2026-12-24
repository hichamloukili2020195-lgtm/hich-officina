// ===== Hich-Officina: piu pezzi sulla tavola. Dal programma di fresa di un pezzo a quello di tutta la tavola, con un cambio solo per utensile.
// E le modifiche in blocco: specchio, spostamento, rotazione, giri e avanzamenti in percentuale, numero utensile, righe N =====
(function (radice) {
  'use strict';
  const O = typeof module !== 'undefined' && module.exports ? require('./programmi.js') : radice.Officina;
  if (typeof module !== 'undefined' && module.exports) require('./iso.js');
  const pulita = r => String(r).replace(/\([^)]*\)/g, ' ').replace(/;.*$/, '').toUpperCase().trim();
  const parole = r => (pulita(r).match(/[A-Z]\s*[+-]?(?:\d+\.?\d*|\.\d+)/g) || []).map(p => [p[0], Number(p.slice(1).replace(/\s+/g, ''))]);
  const num = x => { let q = (Math.round(x * 10000) / 10000).toFixed(4).replace(/0+$/, ''); if (q === '-0.') q = '0.'; return q; };
  /** Numero scritto come l'originale: X50 resta senza punto se il risultato e intero (certe macchine leggono X50 e X50. in modo diverso). */
  const come = (v, prima) => { const q = num(v); return /\./.test(prima) ? q : q.replace(/\.$/, ''); };
  /** Cambia le parole di una riga fuori dai commenti: f(lettera, valore, testo del numero) ritorna il nuovo valore, un testo intero, o undefined. */
  const cambia = (r, f) => String(r).replace(/\([^)]*\)|;.*$|([A-Z])\s*([+-]?(?:\d+\.?\d*|\.\d+))/gi, (t, l, v) => { if (!l) return t; const q = f(l.toUpperCase(), Number(v), v); return q === undefined ? t : typeof q === 'string' ? q : l + come(q, v); });
  const MAX_PEZZI = 100, MAX_RIGHE = 60000;

  /** Divide il programma in testata, blocchi utensile {prima, corpo, dopo} e fine. Il corpo va dal primo rapido in X Y all'ultima riga prima di M5, M9 o del ritorno. */
  function blocchi(righe) {
    const W = righe.map(parole), G = W.map(w => w.filter(x => x[0] === 'G').map(x => x[1])), M = W.map(w => w.filter(x => x[0] === 'M').map(x => x[1])), ha = (i, l) => W[i].some(w => w[0] === l);
    let fine = M.findIndex(m => m.some(x => x === 30 || x === 2)); if (fine < 0) return { errore: 'Nel programma manca M30: non si capisce dove finisce.' };
    const inizi = [];
    for (let i = 0; i < fine; i++) if (M[i].includes(6)) { let r = i; if (!ha(i, 'T')) for (let k = 1; k <= 3 && i - k >= 0; k++) if (ha(i - k, 'T')) { r = i - k; break; } inizi.push([r, i]); }
    if (!inizi.length) return { errore: 'Non trovo cambi utensile (T con M6).' };
    const B = [];
    for (let k = 0; k < inizi.length; k++) {
      const stop = k + 1 < inizi.length ? inizi[k + 1][0] : fine, [r0, cambio] = inizi[k];
      let a = -1; for (let i = cambio; i < stop; i++) if ((G[i].includes(0) || G[i].includes(43)) && (ha(i, 'X') || ha(i, 'Y')) && !G[i].some(g => g === 28 || g === 53 || g === 91)) { a = i; break; }
      if (a < 0) { B.push({ da: r0, a: stop, corpo: null }); continue; }
      // il corpo finisce al primo arresto (M5, M9, ritorno) dopo l'ultimo movimento di lavoro: in mezzo ci puo essere un'altra fase con lo stesso utensile
      let ultimo = a;
      for (let i = a; i < stop; i++) {
        const torna = G[i].some(g => g === 28 || g === 30 || g === 53);
        if (!torna && (ha(i, 'X') || ha(i, 'Y')) || G[i].some(g => [1, 2, 3].includes(g) || g >= 73 && g <= 89 && g !== 80)) ultimo = i;
      }
      let b = stop; for (let i = ultimo + 1; i < stop; i++) if (M[i].some(m => [0, 1, 5, 9, 19].includes(m)) || G[i].some(g => [28, 30, 53, 91].includes(g))) { b = i; break; }
      for (let i = a; i < b; i++) { const g = G[i].find(x => [28, 30, 53, 91].includes(x)); if (g !== undefined) return { errore: 'Riga ' + (i + 1) + ': G' + g + ' in mezzo al lavoro non si può ripetere da solo.' }; }
      B.push({ da: r0, a: stop, corpo: [a, b] });
    }
    return { B, W, G, M, fine };
  }

  /**
   * opz = {come: 'griglia' (nx, ny pezzi a passo px, py dalla stessa origine) | 'origini' (n pezzi su G54, G55...), modo}.
   * Ritorna {righe, pezzi, cambi, cambiSingoli, tempo, tempoSingolo, largo: {x, y}, avvisi, errore}. Prima di darlo lo simula: i tagli devono essere quelli del pezzo solo, spostati.
   */
  function ripetiPezzi(testo, opz) {
    const err = t => ({ errore: t, righe: [], avvisi: [] }), righe = String(testo || '').replace(/\r/g, '').split('\n').map(r => r.replace(/^\s*N\d+\s*/i, ''));
    const disp = opz.come === 'origini' ? 'origini' : 'griglia', R = O.eseguiISO(righe.join('\n'), { modo: opz.modo || 'auto' });
    if (R.modo === 'tornio') return err('Più pezzi sulla tavola: serve un programma di fresa.');
    if (/[#[]|\b(GOTO|WHILE)\b/.test(righe.map(pulita).join('\n'))) return err('Il programma usa variabili o salti: non si può ripetere da solo.');
    if (R.errore) return err('Il programma ha un errore: ' + R.errore);
    const D = blocchi(righe); if (D.errore) return err(D.errore);
    const vietato = { 10: 1, 15: 1, 16: 1, 50: 1, 51: 1, 52: 1, 65: 1, 66: 1, 68: 1, 69: 1, 92: 1 };
    let base = null;
    for (let i = 0; i < D.fine; i++) {
      const v = D.G[i].find(g => vietato[g]); if (v !== undefined) return err('Riga ' + (i + 1) + ': G' + v + ' non si può ripetere da solo.');
      if (D.M[i].some(m => m === 98 || m === 99)) return err('Il programma chiama dei sottoprogrammi: non si può ripetere da solo.');
      const o = D.G[i].find(g => g >= 54 && g < 60); if (o !== undefined) { if (base !== null && base !== o) return err('Il programma usa già più origini (G54, G55...).'); base = o; }
    }
    const P = [];
    let nx = 1, ny = 1, px = 0, py = 0;
    if (disp === 'origini') {
      const n = Math.round(O.num(opz.n)), da = base === null ? 54 : base;
      if (!(n >= 2)) return err('Scrivi quanti pezzi: almeno 2.');
      if (!Number.isInteger(da) || da + n - 1 > 59) return err('Le origini arrivano a G59: da G' + da + ' ci stanno al massimo ' + (60 - Math.floor(da)) + ' pezzi.');
      for (let k = 0; k < n; k++) P.push({ dx: 0, dy: 0, g: da + k });
    } else {
      nx = Math.round(O.num(opz.nx)) || 1; ny = Math.round(O.num(opz.ny)) || 1; px = O.num(opz.px) || 0; py = O.num(opz.py) || 0;
      if (nx < 1 || ny < 1 || nx * ny < 2) return err('Scrivi quanti pezzi in X e in Y: almeno 2 in tutto.');
      if (nx * ny > MAX_PEZZI) return err('Troppi pezzi: al massimo ' + MAX_PEZZI + '.');
      if (nx > 1 && !px) return err('Scrivi il passo in X tra un pezzo e l\'altro.');
      if (ny > 1 && !py) return err('Scrivi il passo in Y tra un pezzo e l\'altro.');
      // a serpentina: meno strada in rapido
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) P.push({ dx: (j % 2 ? nx - 1 - i : i) * px, dy: j * py });
    }
    if (D.B.reduce((q, b) => q + (b.corpo ? b.corpo[1] - b.corpo[0] + 2 : 0), 0) * P.length > MAX_RIGHE) return err('Il programma verrebbe troppo lungo: metti meno pezzi.');
    const pollici = D.G.slice(0, D.fine).some(g => g.includes(20) || g.includes(70)), k = pollici ? 25.4 : 1;
    // posizione dopo ogni riga
    const pos = new Array(righe.length + 1).fill(null); R.segmenti.forEach(s => { pos[s.riga + 1] = s; }); for (let i = 1; i < pos.length; i++) if (!pos[i]) pos[i] = pos[i - 1];
    const sposta = (r, i, q) => (D.G[i].includes(4) || (!q.dx && !q.dy) ? r : cambia(r, (l, v) => (l === 'X' ? v + q.dx / k : l === 'Y' ? v + q.dy / k : undefined)));
    const out = righe.slice(0, D.B[0].da);
    let zPassa = Infinity;   // la quota piu bassa a cui la fresa va da un pezzo all'altro
    for (const b of D.B) {
      if (!b.corpo) { out.push(...righe.slice(b.da, b.a)); continue; }
      const [a, z] = b.corpo; out.push(...righe.slice(b.da, a));
      // giri all'inizio e alla fine del corpo: se cambiano dentro, ogni pezzo riparte da quelli giusti
      const sDi = (da, fin) => { let s = null; for (let i = da; i < fin; i++) { const w = D.W[i].find(x => x[0] === 'S'); if (w) s = w[1]; } return s; }, s0 = sDi(b.da, a), s1 = sDi(a, z);
      const p = pos[a + 1], i43 = D.G.findIndex((g, i) => i >= a && i < z && g.includes(43)), zAlto = i43 >= 0 && pos[i43 + 1] ? pos[i43 + 1].z : p ? p.z : 0, zFine = pos[z] ? pos[z].z : 0;
      zPassa = Math.min(zPassa, Math.max(zAlto, zFine));
      P.forEach((q, n) => {
        out.push('(' + O.com('Pezzo') + ' ' + (n + 1) + ')');
        if (n && zFine < zAlto - 1e-6) out.push('G0 Z' + num(zAlto / k));
        if (n && s0 !== null && s1 !== null && s1 !== s0) out.push('S' + s0 + ' M3');
        if (q.g) out.push('G' + q.g);
        for (let i = a; i < z; i++) {
          let r = sposta(righe[i], i, q);
          if (i === a && p) {   // il primo rapido deve avere X e Y: prima c'era un altro pezzo
            const manca = ['X', 'Y'].filter(l => !D.W[i].some(w => w[0] === l)).map(l => l + num((p[l.toLowerCase()] + (l === 'X' ? q.dx : q.dy)) / k)).join(' '); if (manca) r = r.replace(/\bG0?0\b/i, '$& ' + manca);
          }
          if (q.g) r = r.replace(/(^|\s)G5[4-9](?!\d)/gi, '$1').trimEnd();   // l'origine e gia scritta sopra
          if (n && i === i43) {   // il correttore e gia attivo; con un'altra origine la quota Z si riscrive
            r = q.g ? r.replace(/\s*\bM0?8\b/i, '') : ''; if (!q.g && zFine < zAlto - 1e-6) r = '';
          }
          if (r.trim()) out.push(r);
        }
      });
      out.push(...righe.slice(z, b.a));
    }
    out.push(...righe.slice(D.fine));
    const nomeR = out.findIndex(r => /^\s*O\d+/i.test(r)); if (nomeR >= 0) out[nomeR] = /^\s*(O\d+)/i.exec(out[nomeR])[1].toUpperCase() + ' (' + P.length + ' ' + O.com('pezzi') + ((/\(([^)]*)\)/.exec(out[nomeR]) || [])[1] ? ' ' + /\(([^)]*)\)/.exec(out[nomeR])[1] : '') + ')';
    // controllo: per ogni utensile e per ogni pezzo gli stessi tagli, spostati
    const N = O.eseguiISO(out.join('\n'), { modo: 'fresa' }), taglio = R.segmenti.filter(s => !s.rapido), nuovi = N.segmenti.filter(s => !s.rapido);
    let j = 0, uguali = !N.errore; const eq = (u, v) => Math.abs(u - v) < 0.003;
    for (const b of D.B) for (const q of P) { if (!b.corpo) break; for (const s of taglio) { if (s.riga < b.da || s.riga >= b.a) continue; const w = nuovi[j++];
      if (!w || !eq(w.x, s.x + q.dx) || !eq(w.y, s.y + q.dy) || !eq(w.z, s.z) || !eq(w.x0, s.x0 + q.dx) || !eq(w.y0, s.y0 + q.dy) || !eq(w.z0, s.z0) || w.t !== s.t || !eq(w.f, s.f) || w.n !== s.n || w.comp !== s.comp) { uguali = false; break; } } }
    if (!uguali || j !== nuovi.length) return err('Questo programma non si ripete in modo sicuro: i tagli non verrebbero uguali. Usa le origini della macchina con il programma di un pezzo solo.');
    // i rapidi da un pezzo all'altro: mai piu bassi del punto piu alto lavorato
    const xs = taglio.flatMap(s => [s.x0, s.x]), ys = taglio.flatMap(s => [s.y0, s.y]), lim = (L, m) => L.reduce((u, v) => (m > 0 ? Math.max(u, v) : Math.min(u, v)), -m * Infinity);
    const largo = { x: lim(xs, 1) - lim(xs, -1), y: lim(ys, 1) - lim(ys, -1) }, avvisi = [], v = x => String(Math.round(x * 10) / 10).replace('.', ',');
    if (nx > 1 && Math.abs(px) < largo.x) avvisi.push('Il passo in X (' + v(Math.abs(px)) + ' mm) è più piccolo della zona dove passa la fresa (' + v(largo.x) + ' mm al centro): può toccare il pezzo vicino.');
    if (ny > 1 && Math.abs(py) < largo.y) avvisi.push('Il passo in Y (' + v(Math.abs(py)) + ' mm) è più piccolo della zona dove passa la fresa (' + v(largo.y) + ' mm al centro): può toccare il pezzo vicino.');
    avvisi.push(disp === 'origini' ? 'Azzera ogni pezzo nella sua origine, da G' + P[0].g + ' a G' + P[P.length - 1].g + ', con le Z a quasi la stessa altezza.' : 'Azzera solo il primo pezzo: gli altri devono stare al passo giusto.');
    avvisi.push('Tra un pezzo e l\'altro la fresa si sposta a Z' + num(zPassa / k).replace(/\.$/, '') + ': morse e staffe devono stare più in basso.');
    return { righe: out, pezzi: P.length, cambi: D.B.length, cambiSingoli: D.B.length * P.length, tempo: N.tempo, tempoSingolo: R.tempo, largo, avvisi };
  }

  /**
   * Modifica in blocco. opz = {cosa: 'specchia' (asse 'X'|'Y': cambia segno a quella quota, intorno a c), 'sposta' (dx, dy, dz), 'ruota' (gradi 90, 180, 270 intorno allo zero),
   * 'taglio' (kf, ks in %, nmax), 'utensile' (da, a), 'righe' (come 'togli'|'metti', passo)}, modo}.
   * Ritorna {righe, cambiate: [indici], avvisi, tempo, tempoPrima, errore}. Specchio, spostamento e rotazione si controllano in simulazione, movimento per movimento.
   */
  function modificaBlocco(testo, opz) {
    const err = t => ({ errore: t, righe: [], cambiate: [], avvisi: [] }), righe = String(testo || '').replace(/\r/g, '').split('\n'), avvisi = [];
    const A = O.eseguiISO(righe.join('\n'), { modo: opz.modo || 'auto' }), tornio = A.modo === 'tornio', cosa = opz.cosa;
    if (A.errore) return err('Il programma ha un errore: ' + A.errore);
    const W = righe.map(parole), G = W.map(w => w.filter(x => x[0] === 'G').map(x => x[1])), macro = righe.map(pulita).some(t => /[#[]|\b(GOTO|WHILE)\b/.test(t));
    const geo = cosa === 'specchia' || cosa === 'sposta' || cosa === 'ruota';
    if (macro && cosa !== 'righe') return err('Il programma usa variabili o salti: non si può modificare in blocco.');
    let out = righe.slice(), mappa = null;
    if (geo) {
      if (tornio && cosa !== 'sposta') return err('Specchio e rotazione servono per la fresa.');
      const no = tornio ? [10, 52, 65, 66, 68, 69] : [10, 15, 16, 18, 19, 50, 51, 52, 65, 66, 68, 69, 92];
      for (let i = 0; i < righe.length; i++) {
        const v = G[i].find(g => no.includes(g)); if (v !== undefined) return err('Riga ' + (i + 1) + ': G' + v + ' non si può modificare in blocco.');
        if (W[i].some(w => w[0] === 'M' && (w[1] === 98 || w[1] === 99))) return err('Il programma chiama dei sottoprogrammi: non si può modificare in blocco.');
        if (tornio && G[i].includes(50) && W[i].some(w => w[0] === 'X' || w[0] === 'Z')) return err('Riga ' + (i + 1) + ': G50 con X o Z sposta già lo zero: non si può modificare in blocco.');
      }
      const k = righe.some((x, i) => G[i].includes(20) || !tornio && G[i].includes(70)) ? 25.4 : 1, dx = O.num(opz.dx) || 0, dy = tornio ? 0 : O.num(opz.dy) || 0, dz = O.num(opz.dz) || 0, c = O.num(opz.c) || 0, gr = Number(opz.gradi) || 90;
      if (cosa === 'sposta' && !dx && !dy && !dz) return err('Scrivi di quanto spostare.');
      const sx = cosa === 'specchia' && opz.asse !== 'Y', sy = cosa === 'specchia' && opz.asse === 'Y';
      let inc = false;
      out = righe.map((r, i) => {
        if (!tornio) { if (G[i].includes(91)) inc = true; if (G[i].includes(90)) inc = false; }
        if (G[i].some(g => [4, 28, 30, 53].includes(g))) return r;   // soste e ritorni della macchina: non sono quote del pezzo
        return cambia(r, (l, v, t) => {
          if (cosa === 'sposta') return inc ? undefined : l === 'X' ? (dx ? v + dx / k : undefined) : l === 'Y' ? (dy ? v + dy / k : undefined) : l === 'Z' ? (dz ? v + dz / k : undefined) : l === 'R' && !tornio && dz && G[i].some(g => g >= 73 && g <= 89) ? v + dz / k : undefined;
          if (cosa === 'specchia') {
            if (l === 'X' && sx || l === 'Y' && sy) return (inc ? 0 : 2 * c / k) - v;
            if (l === 'I' && sx || l === 'J' && sy) return -v;
            if (l === 'G' && (v === 2 || v === 3)) return 'G' + (t.length > 1 ? '0' : '') + (5 - v);
            if (l === 'G' && (v === 41 || v === 42)) return 'G' + (83 - v);
            return undefined;
          }
          if (!/[XYIJ]/.test(l)) return undefined;
          if (gr === 180) return -v;
          const y = l === 'Y' || l === 'J', nuova = { X: 'Y', Y: 'X', I: 'J', J: 'I' }[l];
          return nuova + come(gr === 90 ? (y ? -v : v) : (y ? v : -v), t);
        });
      });
      mappa = cosa === 'sposta' ? s => [s.x + dx, s.y + dy, s.z + dz] : cosa === 'specchia' ? s => [sx ? 2 * c - s.x : s.x, sy ? 2 * c - s.y : s.y, s.z] : gr === 180 ? s => [-s.x, -s.y, s.z] : gr === 90 ? s => [-s.y, s.x, s.z] : s => [s.y, -s.x, s.z];
      if (cosa === 'specchia') avvisi.push('Lo specchio scambia concordanza e discordanza: controlla finitura, avanzamenti e lato della correzione raggio.');
      if (cosa === 'sposta' && dz < 0) avvisi.push('La Z scende: controlla anche le quote di sicurezza, che scendono insieme.');
      if (cosa !== 'sposta') avvisi.push('Morse, staffe e grezzo vanno messi dalla parte nuova.');
    } else if (cosa === 'taglio') {
      const kf = O.num(opz.kf) / 100, ks = O.num(opz.ks) / 100, nmax = O.num(opz.nmax);
      if (!(kf > 0 && kf <= 5 && ks > 0 && ks <= 5)) return err('Scrivi le percentuali: 100 = come adesso, al massimo 500.');
      if (kf === 1 && ks === 1) return err('Con 100% e 100% non cambia niente.');
      let S0 = 0, S1 = 0, gruppo = 0, alGiro = tornio, vc = false, limitati = 0;
      out = righe.map((r, i) => {
        for (const g of G[i]) { if ([0, 1, 2, 3, 32, 33].includes(g) || g >= 73 && g <= 92) gruppo = g; if (g === 80) gruppo = 0; if (g === (tornio ? 99 : 95)) alGiro = true; if (g === (tornio ? 98 : 94)) alGiro = false; if (g === 96) vc = true; if (g === 97) vc = false; }
        if (G[i].includes(4) || G[i].includes(50) || G[i].includes(92) && !tornio) return r;   // soste e limite dei giri
        const S = W[i].find(w => w[0] === 'S');
        if (S) { S0 = S[1]; S1 = vc ? Math.round(S0 * ks) : Math.max(1, Math.round(S0 * ks)); if (!vc && nmax > 0 && S1 > nmax && S0 <= nmax) { S1 = nmax; limitati++; } }
        const maschio = !tornio && (gruppo === 84 || gruppo === 74) || tornio && (gruppo === 84 || gruppo === 88), filetto = tornio && (G[i].includes(76) || [32, 33, 92].includes(gruppo)) || !tornio && gruppo === 33;
        return cambia(r, (l, v, t) => {
          if (l === 'S') return S1;
          if (l !== 'F' || filetto) return undefined;
          if (maschio) return alGiro || !(S0 > 0) ? undefined : num(v * S1 / S0) === num(v) ? undefined : 'F' + come(v * S1 / S0, '.').replace(/\.$/, /\./.test(t) ? '.' : '');
          const q = v * kf; return /\./.test(t) || alGiro ? 'F' + num(q).replace(/\.$/, /\./.test(t) ? '.' : '') : Math.max(1, Math.round(q));
        });
      });
      if (limitati) avvisi.push('Giri fermati al massimo della macchina (' + nmax + ') in ' + limitati + ' punti.');
      avvisi.push('I filetti restano al passo giusto: nella maschiatura l\'avanzamento segue i giri.');
      if (kf > 1.2 || ks > 1.2) avvisi.push('Aumento oltre il 20%: prova prima su un pezzo solo.');
      mappa = s => [s.x, s.y, s.z];
    } else if (cosa === 'utensile') {
      const da = Math.round(O.num(opz.da)), a = Math.round(O.num(opz.a)), di = v => (tornio && v >= 100 ? Math.floor(v / 100) : v), usati = new Set(W.flatMap(w => w.filter(x => x[0] === 'T').map(x => di(x[1])))); usati.delete(0);
      if (!(da > 0 && a > 0) || a > 9999 || tornio && a > 99) return err('Scrivi il numero di adesso e quello nuovo.');
      if (!usati.has(da)) return err('T' + da + ' non c\'è nel programma. Ci sono: ' + [...usati].map(t => 'T' + t).join(', ') + '.');
      if (da === a || usati.has(a)) return err('T' + a + ' è già nel programma: scegli un numero libero.');
      const due = n => String(n).padStart(2, '0');
      out = righe.map(r => cambia(r, (l, v, t) => {
        if (l === 'T' && di(v) === da) { if (tornio && v >= 100) { const c = v % 100; return 'T' + due(a) + due(c === da ? a : c); } return 'T' + (t.length > 1 && t[0] === '0' ? due(a) : a); }
        if (!tornio && (l === 'H' || l === 'D') && v === da) return l + (t.length > 1 && t[0] === '0' ? due(a) : a);
        return undefined;
      }).replace(/\([^)]*\)/g, q => q.replace(new RegExp('\\bT0*' + da + '\\b', 'g'), 'T' + a)));
      if (!tornio) avvisi.push('Cambiati anche H' + da + ' e D' + da + ': scrivi lunghezza e raggio al posto ' + a + ' della tabella.'); else avvisi.push('Il correttore segue il numero: scrivi le misure al posto ' + a + ' della tabella.');
      mappa = s => [s.x, s.y, s.z];
    } else if (cosa === 'righe') {
      if (righe.map(pulita).some((t, i) => /\bGOTO/.test(t) || W[i].some(w => w[0] === 'M' && w[1] === 99) && /P/.test(t) || G[i].some(g => g >= 70 && g <= 73) && /P\s*\d+\s*Q/.test(t))) return err('Il programma richiama le righe per numero (GOTO, G71 P Q): i numeri N non si toccano.');
      const passo = Math.min(1000, Math.max(1, Math.round(O.num(opz.passo)) || 10)); let n = 0;
      out = righe.map(r => { const q = r.replace(/^\s*N\d+\s*/i, ''); if (opz.come !== 'metti' || !q.trim() || /^\s*([%(;:]|O\d)/i.test(q)) return q; n += passo; return 'N' + n + ' ' + q; });
      if (n > 99999) return err('Troppe righe: usa un passo più piccolo.');
      mappa = s => [s.x, s.y, s.z];
    } else return err('Scegli cosa cambiare.');
    const cambiate = []; out.forEach((r, i) => { if (r !== righe[i]) cambiate.push(i); });
    if (!cambiate.length) return err('Non c\'è niente da cambiare in questo programma.');
    // controllo in simulazione: gli stessi movimenti, trasformati
    const B = O.eseguiISO(out.join('\n'), { modo: A.modo }), fermo = i => G[i].some(g => [28, 30, 53].includes(g)), eq = (u, v) => Math.abs(u - v) < 0.003;
    let bene = !B.errore;
    const La = A.segmenti.filter(s => !fermo(s.riga)), Lb = B.segmenti.filter(s => !fermo(s.riga));
    // prima che X, Y e Z siano stati scritti la fresa sta nel punto di partenza della macchina, che non si trasforma: si confronta solo il taglio
    const Ta = La.filter(s => !s.rapido), Tb = Lb.filter(s => !s.rapido); if (Ta.length !== Tb.length) bene = false;
    for (let i = 0; bene && i < Ta.length; i++) {
      const p = mappa(Ta[i]), q = mappa({ x: Ta[i].x0, y: Ta[i].y0, z: Ta[i].z0 }), w = Tb[i];
      if (!eq(p[0], w.x) || !eq(p[1], w.y) || !eq(p[2], w.z) || !eq(q[0], w.x0) || !eq(q[1], w.y0) || !eq(q[2], w.z0)) bene = false;
    }
    if (!bene) return err('Questa modifica non si può fare in modo sicuro su questo programma: i movimenti non tornano.');
    return { righe: out, cambiate, avvisi, tempo: B.tempo, tempoPrima: A.tempo, modo: A.modo };
  }
  Object.assign(O, { ripetiPezzi, modificaBlocco });
  if (typeof module !== 'undefined' && module.exports) module.exports = O;
})(typeof self !== 'undefined' ? self : this);
