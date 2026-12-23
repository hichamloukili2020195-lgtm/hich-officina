// ===== Hich-Officina: piu pezzi sulla tavola. Dal programma di fresa di un pezzo a quello di tutta la tavola, con un cambio solo per utensile =====
(function (radice) {
  'use strict';
  const O = typeof module !== 'undefined' && module.exports ? require('./programmi.js') : radice.Officina;
  if (typeof module !== 'undefined' && module.exports) require('./iso.js');
  const pulita = r => String(r).replace(/\([^)]*\)/g, ' ').replace(/;.*$/, '').toUpperCase().trim();
  const parole = r => (pulita(r).match(/[A-Z]\s*[+-]?(?:\d+\.?\d*|\.\d+)/g) || []).map(p => [p[0], Number(p.slice(1).replace(/\s+/g, ''))]);
  const num = x => { let q = (Math.round(x * 10000) / 10000).toFixed(4).replace(/0+$/, ''); if (q === '-0.') q = '0.'; return q; };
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
    const come = opz.come === 'origini' ? 'origini' : 'griglia', R = O.eseguiISO(righe.join('\n'), { modo: opz.modo || 'auto' });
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
    if (come === 'origini') {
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
    const sposta = (r, i, q) => (D.G[i].includes(4) || (!q.dx && !q.dy) ? r : String(r).replace(/\([^)]*\)|;.*$|([XY])\s*([+-]?(?:\d+\.?\d*|\.\d+))/gi, (t, l, v) => (l ? l.toUpperCase() + num(Number(v) + (l.toUpperCase() === 'X' ? q.dx : q.dy) / k) : t)));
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
        out.push('(PEZZO ' + (n + 1) + ')');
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
    const nomeR = out.findIndex(r => /^\s*O\d+/i.test(r)); if (nomeR >= 0) out[nomeR] = /^\s*(O\d+)/i.exec(out[nomeR])[1].toUpperCase() + ' (' + P.length + ' PEZZI' + ((/\(([^)]*)\)/.exec(out[nomeR]) || [])[1] ? ' ' + /\(([^)]*)\)/.exec(out[nomeR])[1] : '') + ')';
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
    avvisi.push(come === 'origini' ? 'Azzera ogni pezzo nella sua origine, da G' + P[0].g + ' a G' + P[P.length - 1].g + ', con le Z a quasi la stessa altezza.' : 'Azzera solo il primo pezzo: gli altri devono stare al passo giusto.');
    avvisi.push('Tra un pezzo e l\'altro la fresa si sposta a Z' + num(zPassa / k).replace(/\.$/, '') + ': morse e staffe devono stare più in basso.');
    return { righe: out, pezzi: P.length, cambi: D.B.length, cambiSingoli: D.B.length * P.length, tempo: N.tempo, tempoSingolo: R.tempo, largo, avvisi };
  }
  Object.assign(O, { ripetiPezzi });
  if (typeof module !== 'undefined' && module.exports) module.exports = O;
})(typeof self !== 'undefined' ? self : this);
