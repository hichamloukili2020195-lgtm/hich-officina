// ===== Hich-Officina: lettura ed esecuzione di un programma ISO (senza interfaccia) =====
// Serve alla simulazione, all'apertura dei programmi, al foglio di attrezzaggio e alla prova delle macro.
// Capisce: G0 G1 G2 G3 (I J K o R), G90 G91, G17 G18 G19, G20 G21, G94 G95/G98 G99, cicli di foratura G73 G81-G89
// (fresa), G32 G33 e cicli del tornio G70-G76, G90 G92 G94 (con X o Z: cicli; senza: modi), U W incrementali (tornio), T S F M; variabili #, espressioni [ ], funzioni, IF GOTO,
// IF THEN, WHILE DO END, GOTO, G65 (macro con argomenti), M98 / M99 (sottoprogrammi nello stesso testo).
// Quello che non capisce lo segnala negli avvisi e va avanti.
(function (radice) {
  'use strict';
  const O = typeof module !== 'undefined' && module.exports ? require('./calcoli.js') : radice.Officina;

  const LETTERE_VAR = { A: 1, B: 2, C: 3, I: 4, J: 5, K: 6, D: 7, E: 8, F: 9, H: 11, M: 13, Q: 17, R: 18, S: 19, T: 20, U: 21, V: 22, W: 23, X: 24, Y: 25, Z: 26 };
  const RAPIDO = 10000;   // mm/min per la stima del tempo dei rapidi

  /** Il programma diviso in righe e in sottoprogrammi (righe O....). */
  function prepara(testo) {
    const righe = String(testo || '').replace(/\r/g, '').split('\n');
    const prog = {};   // numero -> indice della prima riga
    righe.forEach((r, i) => {
      const m = /^\s*[O:](\d+)/i.exec(r);
      if (m && prog[Number(m[1])] === undefined) prog[Number(m[1])] = i;
    });
    return { righe, prog };
  }

  /** Toglie commenti, spazi e numero di riga. Ritorna {testo, n (etichetta N), commento}. */
  function pulisci(riga) {
    let commento = '';
    let t = String(riga).replace(/\(([^)]*)\)/g, (x, c) => { commento += (commento ? ' ' : '') + c.trim(); return ' '; });
    t = t.replace(/;.*$/, '').trim();
    if (t === '%' || /^[O:]\d+/i.test(t)) return { testo: '', n: null, commento, intestazione: true };
    let n = null;
    const mn = /^N(\d+)\s*/i.exec(t);
    if (mn) { n = Number(mn[1]); t = t.slice(mn[0].length); }
    if (t.startsWith('/')) t = t.slice(1);   // salto di blocco: si esegue
    return { testo: t.toUpperCase(), n, commento };
  }

  // ----- espressioni -----
  function errore(msg) { const e = new Error(msg); e.iso = true; return e; }
  /** Divide un'espressione in pezzi. */
  function pezzi(s) {
    const T = [];
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (c === ' ' || c === '\t') { i++; continue; }
      const num = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
      if (num) { T.push({ t: 'n', v: Number(num[0]) }); i += num[0].length; continue; }
      const parola = /^[A-Z]+/.exec(s.slice(i));
      if (parola) { T.push({ t: 'w', v: parola[0] }); i += parola[0].length; continue; }
      if ('#[]+-*/,='.includes(c)) { T.push({ t: c }); i++; continue; }
      throw errore('carattere non capito: ' + c);
    }
    return T;
  }
  const FUNZ = {
    SIN: x => Math.sin(x * Math.PI / 180), COS: x => Math.cos(x * Math.PI / 180), TAN: x => Math.tan(x * Math.PI / 180),
    ASIN: x => Math.asin(x) * 180 / Math.PI, ACOS: x => Math.acos(x) * 180 / Math.PI,
    SQRT: Math.sqrt, ABS: Math.abs, ROUND: Math.round, FIX: Math.trunc, FUP: x => (x < 0 ? Math.floor(x) : Math.ceil(x)),
    LN: Math.log, EXP: Math.exp
  };
  const CONFR = { EQ: (a, b) => a === b, NE: (a, b) => a !== b, GT: (a, b) => a > b, GE: (a, b) => a >= b, LT: (a, b) => a < b, LE: (a, b) => a <= b };
  /** Valuta i pezzi da p.i: espressione con + - * / , funzioni, confronti, AND OR. */
  function espr(T, p, leggi) {
    const vuoto = v => (v === null || v === undefined ? 0 : v);
    function primario() {
      const x = T[p.i];
      if (!x) throw errore('espressione incompleta');
      if (x.t === 'n') { p.i++; return x.v; }
      if (x.t === '-') { p.i++; return -vuoto(primario()); }
      if (x.t === '+') { p.i++; return primario(); }
      if (x.t === '#') { p.i++; const k = primario(); return leggi(Math.round(vuoto(k))); }
      if (x.t === '[') { p.i++; const v = logico(); if (!T[p.i] || T[p.i].t !== ']') throw errore('manca ]'); p.i++; return v; }
      if (x.t === 'w' && x.v === 'ATAN') {
        p.i++;
        if (!T[p.i] || T[p.i].t !== '[') throw errore('ATAN senza [');
        p.i++; const a = vuoto(logico());
        let b = 1;
        if (T[p.i] && (T[p.i].t === '/' || T[p.i].t === ',')) { p.i++; if (T[p.i] && T[p.i].t === '[') { p.i++; b = vuoto(logico()); if (T[p.i] && T[p.i].t === ']') p.i++; } else b = vuoto(logico()); }
        if (!T[p.i] || T[p.i].t !== ']') throw errore('manca ] dopo ATAN'); p.i++;
        let g = Math.atan2(a, b) * 180 / Math.PI; if (g < 0) g += 360; return g;
      }
      if (x.t === 'w' && FUNZ[x.v]) { p.i++; return FUNZ[x.v](vuoto(primario())); }
      throw errore('non capisco ' + (x.v || x.t));
    }
    function prodotto() {
      let v = primario();
      while (T[p.i] && (T[p.i].t === '*' || T[p.i].t === '/' || (T[p.i].t === 'w' && T[p.i].v === 'MOD'))) {
        const op = T[p.i].t === 'w' ? 'MOD' : T[p.i].t; p.i++;
        const b = vuoto(primario());
        if (op === '*') v = vuoto(v) * b; else if (op === '/') { if (b === 0) throw errore('divisione per zero'); v = vuoto(v) / b; } else v = vuoto(v) % b;
      }
      return v;
    }
    function somma() {
      let v = prodotto();
      while (T[p.i] && (T[p.i].t === '+' || T[p.i].t === '-')) { const op = T[p.i].t; p.i++; const b = vuoto(prodotto()); v = op === '+' ? vuoto(v) + b : vuoto(v) - b; }
      return v;
    }
    function confronto() {
      const a = somma();
      if (T[p.i] && T[p.i].t === 'w' && CONFR[T[p.i].v]) {
        const op = T[p.i].v; p.i++;
        const b = somma();
        if (op === 'EQ' || op === 'NE') { const u = (a === null || a === undefined) && (b === null || b === undefined); const r = u || Math.abs(vuoto(a) - vuoto(b)) < 1e-9; return op === 'EQ' ? (r ? 1 : 0) : (r ? 0 : 1); }
        return CONFR[op](vuoto(a), vuoto(b)) ? 1 : 0;
      }
      return a;
    }
    function logico() {
      let v = confronto();
      while (T[p.i] && T[p.i].t === 'w' && (T[p.i].v === 'AND' || T[p.i].v === 'OR')) {
        const op = T[p.i].v; p.i++; const b = confronto();
        v = op === 'AND' ? (v && b ? 1 : 0) : (v || b ? 1 : 0);
      }
      return v;
    }
    return logico();
  }

  // ----- esecuzione -----
  /**
   * Esegue un programma. opz = {modo:'fresa'|'tornio'|'auto', inizio:{x,y,z}, maxPassi, vars:{n:valore}}
   * Ritorna {modo, segmenti:[{x0,y0,z0,x,y,z,rapido,riga,t,f,taglio}], limiti, utensili:[{t,s,f,righe}], tempo (min),
   *          avvisi, errore, messaggi (allarmi e stop delle macro), vars (comuni e locali dell'ultimo livello)}
   */
  function esegui(testo, opz) {
    opz = opz || {};
    const P = prepara(testo);
    let modo = opz.modo && opz.modo !== 'auto' ? opz.modo : indovinaModo(testo);
    const tornio = modo === 'tornio';
    const avvisi = [], messaggi = [], segmenti = [];
    const segnalazioni = [];   // {riga, livello:'errore'|'avviso', testo}: il controllo del programma
    const avvisa = (m, riga, livello) => {
      const t = (riga !== undefined ? 'Riga ' + (riga + 1) + ': ' : '') + m;
      if (avvisi.length < 40 && !avvisi.includes(t)) avvisi.push(t);
      if (segnalazioni.length < 300 && !segnalazioni.some(x => x.riga === riga && x.testo === m)) segnalazioni.push({ riga: riga === undefined ? -1 : riga, livello: livello || 'avviso', testo: m });
    };
    const globali = Object.assign({}, opz.vars || {});
    // stato macchina (in tornio x = diametro)
    const st = {
      x: opz.inizio && opz.inizio.x !== undefined ? opz.inizio.x : 0, y: opz.inizio && opz.inizio.y !== undefined ? opz.inizio.y : 0,
      z: opz.inizio && opz.inizio.z !== undefined ? opz.inizio.z : (tornio ? 50 : 100),
      moto: 0, ass: true, piano: tornio ? 18 : 17, pollici: false, perGiro: tornio, f: 0, s: 0, t: 0, g96: false,
      ciclo: null, ritornoR: false, zIniz: null, r: null, q: null, zc: null, pausa: 0, finito: false
    };
    const utensili = [];
    let utAtt = null;
    const lim = { x: [Infinity, -Infinity], y: [Infinity, -Infinity], z: [Infinity, -Infinity], lavoro: { x: [Infinity, -Infinity], y: [Infinity, -Infinity], z: [Infinity, -Infinity] } };
    let tempo = 0;
    const segna = (k, v, lavoro) => { lim[k][0] = Math.min(lim[k][0], v); lim[k][1] = Math.max(lim[k][1], v); if (lavoro) { lim.lavoro[k][0] = Math.min(lim.lavoro[k][0], v); lim.lavoro[k][1] = Math.max(lim.lavoro[k][1], v); } };
    const scala = () => (st.pollici ? 25.4 : 1);
    const giriAttuali = (x) => {
      if (!st.g96) return st.s;
      const d = Math.abs(x) || 1;
      const n = st.s * 1000 / (Math.PI * d);
      return st.giriMax ? Math.min(n, st.giriMax) : n;
    };
    let filettando = 0;   // passo, mentre si fa un filetto (G32, G76, G92): il movimento lo porta con se (per disegnare le spire)
    function muovi(x, y, z, rapido, riga, taglio) {
      const s = { x0: st.x, y0: st.y, z0: st.z, x, y, z, rapido, riga, t: st.t, comp: st.comp || 0, f: st.f, n: Math.round(st.g96 ? giriAttuali(x) : st.s), g96: st.g96, taglio: !!taglio };
      if (filettando && !rapido) s.fil = filettando;
      const l = Math.hypot((x - st.x) / (tornio ? 2 : 1), y - st.y, z - st.z);
      if (l < 1e-9) return;
      segmenti.push(s);
      segna('x', x, !rapido); segna('y', y, !rapido); segna('z', z, !rapido);
      if (!rapido && segmenti.length > 1) { segna('x', st.x, true); segna('y', st.y, true); segna('z', st.z, true); }
      let fmm = st.f;
      if (!rapido && st.perGiro) fmm = st.f * giriAttuali((st.x + x) / 2);
      const dtSeg = rapido ? l / RAPIDO : (fmm > 0 ? l / fmm : 0);
      tempo += dtSeg; s.dt = dtSeg;   // minuti del movimento (per la simulazione in tempo reale)
      if (!rapido && !(st.f > 0)) avvisa('movimento di lavoro senza avanzamento F', riga, 'errore');
      if (!rapido && !st.mandrino && !st.mandrinoAvvisato && opz.controlloMandrino !== false) { avvisa('taglio con il mandrino fermo: manca M3 o M4 (o la S)', riga, 'errore'); st.mandrinoAvvisato = true; }
      if (rapido && !tornio && z < -1e-6 && st.z < -1e-6 && Math.hypot(x - st.x, y - st.y) > 1e-6) avvisa('rapido in X Y sotto Z0: possibile urto con il pezzo', riga, 'errore');
      if (!rapido && tornio && Math.abs(x) < 0.02 && Math.abs(st.x) < 0.02) st.zAsse = Math.min(st.zAsse || 0, z);   // fin dove il centro e gia forato
      if (!rapido) st.zTaglioMin = Math.min(st.zTaglioMin === undefined ? 0 : st.zTaglioMin, z, st.z);
      if (rapido && !tornio && !st.inCiclo && z < Math.min(0, st.zTaglioMin === undefined ? 0 : st.zTaglioMin) - 1e-6 && st.z >= Math.min(0, st.zTaglioMin === undefined ? 0 : st.zTaglioMin) - 1e-6) avvisa('rapido che scende sotto Z0: controlla che lì non ci sia materiale', riga, 'avviso');
      if ([x, y, z].some(v => Math.abs(v) > 3000)) avvisa('quota oltre 3000 mm: forse un numero letto male', riga, 'errore');
      if (utAtt && !rapido) utAtt.lunghezza += l;
      st.x = x; st.y = y; st.z = z;
    }
    function arco(xf, yf, zf, cw, parole, riga) {
      // piano XY (fresa) o ZX (tornio, G18): coordinate (a, b) del piano e asse perpendicolare
      const g18 = st.piano === 18, g19 = st.piano === 19;
      const rx = v => (tornio ? v / 2 : v);   // in tornio il raggio
      let a0, b0, a1, b1, ca, cb;
      if (g18) { a0 = st.z; b0 = rx(st.x); a1 = zf; b1 = rx(xf); } else if (g19) { a0 = st.y; b0 = st.z; a1 = yf; b1 = zf; } else { a0 = st.x; b0 = st.y; a1 = xf; b1 = yf; }
      const sc = scala();
      if (parole.R !== undefined) {
        const r = parole.R * sc;
        const dx = a1 - a0, dy = b1 - b0, d = Math.hypot(dx, dy);
        if (d < 1e-9) { avvisa('arco con R senza movimento', riga); return; }
        if (Math.abs(r) < d / 2 - 1e-6) { avvisa('raggio R troppo piccolo per l\'arco', riga); }
        const h = Math.sqrt(Math.max(0, r * r - d * d / 4));
        const mx = (a0 + a1) / 2, my = (b0 + b1) / 2;
        // centro a sinistra o a destra della corda secondo verso e segno di R
        // G2/G3 visti dal lato positivo dell'asse perpendicolare: con Z a destra e X in alto il verso e quello del disegno
        let lato = cw ? -1 : 1;
        if (r < 0) lato = -lato;
        ca = mx + lato * (-dy / d) * h; cb = my + lato * (dx / d) * h;
      } else {
        let i = (parole.I || 0) * sc, j = (parole.J || 0) * sc, k = (parole.K || 0) * sc;
        if (g18) { ca = a0 + k; cb = b0 + i; } else if (g19) { ca = a0 + j; cb = b0 + k; } else { ca = a0 + i; cb = b0 + j; }
      }
      const r0 = Math.hypot(a0 - ca, b0 - cb), r1 = Math.hypot(a1 - ca, b1 - cb);
      if (Math.abs(r0 - r1) > 0.01 + r0 * 1e-4) avvisa('arco con raggio d\'inizio e di fine diversi (' + O.gc(r0) + ' / ' + O.gc(r1) + ')', riga);
      let t0 = Math.atan2(b0 - cb, a0 - ca), t1 = Math.atan2(b1 - cb, a1 - ca);
      const orario = cw;
      let dt = t1 - t0;
      if (orario) { while (dt >= -1e-9) dt -= 2 * Math.PI; } else { while (dt <= 1e-9) dt += 2 * Math.PI; }
      const passi = Math.max(4, Math.min(180, Math.ceil(Math.abs(dt) * Math.max(r0, 1) / 0.5)));
      const perp0 = g18 ? st.y : g19 ? st.x : st.z, perp1 = g18 ? yf : g19 ? xf : zf;
      for (let k = 1; k <= passi; k++) {
        const t = t0 + dt * k / passi, a = ca + r0 * Math.cos(t), b = cb + r0 * Math.sin(t), p = perp0 + (perp1 - perp0) * k / passi;
        const fine = k === passi;
        if (g18) muovi(fine ? xf : (tornio ? b * 2 : b), p, fine ? zf : a, false, riga, true);
        else if (g19) muovi(p, fine ? yf : a, fine ? zf : b, false, riga, true);
        else muovi(fine ? xf : a, fine ? yf : b, p, false, riga, true);
      }
    }
    function cicloForo(x, y, riga) {
      st.inCiclo = true;
      try { cicloForoDentro(x, y, riga); } finally { st.inCiclo = false; }
    }
    function cicloForoDentro(x, y, riga) {
      const c = st.ciclo, sc = scala();
      const zIn = st.zIniz !== null ? st.zIniz : st.z;
      const r = st.r !== null ? st.r : zIn, zf = st.zc;
      if (zf === null) { avvisa('ciclo senza Z', riga); return; }
      muovi(x, y, st.z, true, riga);
      muovi(x, y, r, true, riga);
      if ((c === 83 || c === 73) && st.q > 0) {
        let z = r;
        let n = 0;
        while (z > zf + 1e-9 && n++ < 1000) {
          const zn = Math.max(z - st.q * sc, zf);
          if (z < r) muovi(x, y, c === 83 ? z + 0.5 : z, true, riga);
          muovi(x, y, zn, false, riga, true);
          if (c === 83) muovi(x, y, r, true, riga); else muovi(x, y, zn + 0.5, true, riga);
          z = zn;
        }
      } else muovi(x, y, zf, false, riga, true);
      // ritorno: avanzamento per alesatura e maschiatura, rapido per gli altri
      const lento = c === 85 || c === 84 || c === 89 || c === 74;
      muovi(x, y, r, !lento, riga);
      if (!st.ritornoR) muovi(x, y, zIn, true, riga);
    }

    /**
     * G83 al tornio: foro frontale a beccate, con uscita fino a R dopo ogni beccata e ritorno al punto di partenza. I controlli scrivono R in due
     * modi: negativo = distanza dal punto di partenza, positivo = quota. Q: col punto in mm, senza punto in millesimi. I J K: beccate che calano.
     */
    function foroTornio(w, testo, riga) {
      const c = st.foroT, sc = scala(), qt = v => O.gc(v).replace(/\.$/, '');
      if (w.R !== undefined) c.r = w.R < 0 ? c.z0 + w.R * sc : w.R > 0 ? w.R * sc : c.z0;
      if (w.Z !== undefined) c.z = w.Z * sc; else if (w.W !== undefined) c.z = c.r + w.W * sc;
      const x = w.X !== undefined ? w.X * sc : w.U !== undefined ? st.x + w.U * sc : st.x;
      if (w.R < 0) {
        if (c.r < (Math.abs(x) < 0.02 ? st.zAsse || 0 : 0) - 1e-6) avvisa('G83: con R' + qt(w.R) + ' il rapido arriva a Z' + qt(c.r) + ', dentro il pezzo: controlla la partenza e R', riga);
        else avvisa('G83: R' + qt(w.R) + ' è letta come distanza dal punto di partenza, il rapido arriva a Z' + qt(c.r) + '. Se sul tuo controllo R è una quota, scendi in rapido a Z' + qt(w.R * sc) + ': guarda il manuale', riga, 'nota');
      }
      if (w.Q !== undefined) {
        const punto = /Q[-+]?\d*\.\d*/.test(testo); c.q = Math.abs(w.Q) * (punto ? 1 : st.pollici ? 0.0001 : 0.001) * sc; c.i = 0;
        if (c.q > 0 && c.q < 0.05) { avvisa('G83: Q' + qt(w.Q) + ' vale ' + qt(c.q) + ' mm, una beccata troppo piccola (senza punto Q è in millesimi): simulo il foro in una volta sola', riga); c.q = 0; }
      } else if (w.I !== undefined) { c.q = Math.abs(w.I) * sc; c.i = Math.abs(w.J || 0) * sc; c.min = Math.max(0.05, Math.abs(w.K || 0) * sc); }
      if (w.F !== undefined) st.f = w.F;
      if (c.z === null) { avvisa('ciclo senza Z', riga); return; }
      if (Math.abs(x) > 0.01 && !c.fuori) { c.fuori = true; avvisa('G83 con la punta a X' + qt(x) + ': fuori dal centro serve l\'utensile motorizzato', riga); }
      muovi(x, st.y, st.z, true, riga); muovi(x, st.y, c.r, true, riga);
      let z = c.r, q = c.q > 0 ? c.q : Infinity;
      for (let n = 0; z > c.z + 1e-9 && n < 1000; n++) {
        if (n) muovi(x, st.y, z + 0.5, true, riga);
        z = n === 999 ? c.z : Math.max(z - q, c.z); muovi(x, st.y, z, false, riga, true);
        if (z > c.z + 1e-9) muovi(x, st.y, c.r, true, riga);
        if (c.i) q = Math.max(c.min, q - c.i);
      }
      if (w.P > 0) st.pausa += w.P / 1000;
      muovi(x, st.y, c.r, true, riga); muovi(x, st.y, c.z0, true, riga);
    }

    // pila delle chiamate: {riga di ritorno, locali, ripetizioni}
    const pila = [];
    let locali = {};
    const leggiVar = n => {
      if (n === 0) return null;
      if (n >= 1 && n <= 33) return locali[n] === undefined ? null : locali[n];
      if (n === 5001 || n === 5021 || n === 5041) return st.x;
      if (n === 5002 || n === 5022 || n === 5042) return st.y;
      if (n === 5003 || n === 5023 || n === 5043) return st.z;
      if (n === 5061) return st.saltoX !== undefined ? st.saltoX : st.x;
      if (n === 5062) return st.saltoY !== undefined ? st.saltoY : st.y;
      if (n === 5063) return st.saltoZ !== undefined ? st.saltoZ : st.z;
      if (n === 4120) return st.t;
      if (n === 4109) return st.f;
      if (n === 4119) return st.s;
      return globali[n] === undefined ? null : globali[n];
    };
    const scriviVar = (n, v, riga) => {
      if (n >= 1 && n <= 33) { locali[n] = v; return; }
      if (n === 3000) { messaggi.push({ tipo: 'allarme', testo: 'Allarme ' + v + (st.ultimoCommento ? ': ' + st.ultimoCommento : ''), riga }); st.finito = true; return; }
      if (n === 3006) { messaggi.push({ tipo: 'stop', testo: 'Stop ' + v + (st.ultimoCommento ? ': ' + st.ultimoCommento : ''), riga }); return; }
      if (n >= 5000 && n < 6000) { avvisa('variabile di sistema #' + n + ' scritta: non simulata', riga); return; }
      globali[n] = v;
    };
    /** Le parole di un blocco: lettera -> valore (numeri, #n, [espressioni]). */
    function parole(testo, riga) {
      const out = {}, G = [], M = [];
      let i = 0;
      while (i < testo.length) {
        const c = testo[i];
        if (c === ' ' || c === '\t') { i++; continue; }
        if (!/[A-Z]/.test(c)) throw errore('mi aspettavo una lettera, trovo ' + c);
        i++;
        // il valore arriva fino alla prossima lettera fuori dalle parentesi
        let j = i, prof = 0;
        while (j < testo.length) {
          const d = testo[j];
          if (d === '[') prof++; else if (d === ']') prof--;
          else if (prof === 0 && /[A-Z]/.test(d)) {
            // funzioni dentro un valore senza parentesi non sono ammesse: lettera nuova
            break;
          }
          j++;
        }
        const val = testo.slice(i, j).trim();
        i = j;
        if (val === '') { avvisa('lettera ' + c + ' senza valore', riga); continue; }
        const T = pezzi(val), p = { i: 0 };
        const v = espr(T, p, leggiVar);
        if (p.i < T.length) throw errore('valore non capito dopo ' + c + ': ' + val);
        if (c === 'G') G.push(v); else if (c === 'M') M.push(v); else out[c] = v;
      }
      out.G = G; out.M = M;
      return out;
    }

    // ----- cicli fissi del tornio (forma a due blocchi: il primo con U/R o P/Q/R, il secondo con i dati) -----
    const cicli = {};
    let g70 = null;   // {fine: riga di Q, ritorno}
    function profiloPQ(nP, nQ, riga) {
      const kP = etichetta(nP, riga), kQ = etichetta(nQ, riga);
      if (kP < 0 || kQ < 0 || kQ < kP) return null;
      const pts = [{ a: st.z, b: st.x / 2 }];
      let x = st.x, z = st.z, g = 0;
      for (let k = kP; k <= kQ; k++) {
        const t = pulisci(P.righe[k]).testo;
        if (!t) continue;
        const w = parole(t, k), sc = scala();
        w.G.forEach(v => { const gg = Math.round(v); if ([0, 1, 2, 3].includes(gg)) g = gg; });
        let xn = x, zn = z;
        if (w.X !== undefined) xn = w.X * sc; if (w.Z !== undefined) zn = w.Z * sc;
        if (w.U !== undefined) xn = x + w.U * sc; if (w.W !== undefined) zn = z + w.W * sc;
        if (xn === x && zn === z) continue;
        if ((g === 2 || g === 3) && (w.R !== undefined && O.centroArco || w.I !== undefined || w.K !== undefined)) {
          const p0 = { a: z, b: x / 2 }, p1 = { a: zn, b: xn / 2 };
          // come nei movimenti: vale R se c'e, altrimenti il centro e a I (sul raggio) e K dal punto di partenza
          const c = w.R !== undefined ? O.centroArco(p0, p1, w.R * sc, g === 2) : { a: z + (w.K || 0) * sc, b: x / 2 + (w.I || 0) * sc };
          if (c) {
            const a0 = Math.atan2(p0.b - c.b, p0.a - c.a), a1 = Math.atan2(p1.b - c.b, p1.a - c.a), rr = Math.hypot(p0.a - c.a, p0.b - c.b);
            let d = a1 - a0; if (g === 2) { while (d > 1e-9) d -= 2 * Math.PI; } else { while (d < -1e-9) d += 2 * Math.PI; }
            const n = Math.max(4, Math.ceil(Math.abs(d) * rr / 0.3));
            for (let i = 1; i < n; i++) { const an = a0 + d * i / n; pts.push({ a: c.a + rr * Math.cos(an), b: c.b + rr * Math.sin(an) }); }
          }
        }
        pts.push({ a: zn, b: xn / 2 });
        x = xn; z = zn;
      }
      return { pts, kQ };
    }
    // senza Pro (solo nell'APK con il pagamento) i cicli del tornio non si simulano: la riga si segnala e basta
    const cicloBloccato = (gg, riga) => {
      if (!O.proLimiti || !O.proLimiti.cicliTornio) return false;
      avvisa('ciclo G' + gg + ': la simulazione dei cicli del tornio fa parte di Hich-Officina Pro', riga);
      return true;
    };
    function cicloTornio(gg, w, riga) {
      const sc = scala();
      if (gg !== 70 && cicloBloccato(gg, riga)) {
        // il profilo scritto tra P e Q non e un movimento: si salta anche da bloccato
        if ([71, 72, 73].includes(gg) && w.P !== undefined && w.Q !== undefined) { const kQ = etichetta(Math.round(w.Q), riga); if (kQ >= 0) pc = kQ + 1; }
        return true;
      }
      if (gg === 70) {
        if (w.P === undefined || w.Q === undefined) return false;
        const kP = etichetta(Math.round(w.P), riga), kQ = etichetta(Math.round(w.Q), riga);
        if (kP < 0 || kQ < 0) return false;
        g70 = { fine: kQ, ritorno: pc, x: st.x, z: st.z };
        pc = kP;
        return true;
      }
      const datiCiclo = gg === 71 || gg === 72 || gg === 73 ? (w.P !== undefined && w.Q !== undefined) : gg === 74 ? w.Z !== undefined : (w.X !== undefined || w.Z !== undefined);
      if (!datiCiclo) {
        // primo blocco: i dati del ciclo
        cicli[gg] = Object.assign({}, w);
        return true;
      }
      const x0 = st.x, z0 = st.z;
      if (gg === 71) {
        const prima = cicli[71] || {};
        const ap = (prima.U !== undefined ? prima.U : 1) * sc;
        const pr = profiloPQ(Math.round(w.P), Math.round(w.Q), riga);
        if (!pr || !O.sgrossaTornio) return false;
        const zLim = pr.pts.length > 1 && Math.abs(pr.pts[1].b - pr.pts[0].b) < 1e-9 ? pr.pts[1].a : pr.pts[0].a;
        let sg;
        try { sg = O.sgrossaTornio(pr.pts.slice(1), x0, ap, (w.U || 0) * sc, (w.W || 0) * sc, z0, zLim + (w.W || 0) * sc); } catch (e) { if (!e.troppoLungo) throw e; avvisa('la passata del ciclo G71 è troppo piccola: più di ' + O.MAX_PASSATE + ' passate', riga, 'errore'); return true; }
        if (w.F !== undefined) st.f = w.F;
        sg.passate.forEach(pa => {
          if (pa.tasca) return;   // il G71 (tipo I) non scava le gole
          muovi(pa.x, st.y, z0, true, riga);
          muovi(pa.x, st.y, pa.z1, false, riga, true);
          muovi(pa.x + 1, st.y, pa.z1 + 0.5, false, riga, true);
          muovi(pa.x + 1, st.y, z0, true, riga);
        });
        // passata sul profilo con il sovrametallo
        if (sg.passate.length) {
          const sx = (w.U || 0) * sc, sz = (w.W || 0) * sc;
          pr.pts.slice(1).forEach((q, i) => muovi(2 * q.b + sx, st.y, Math.min(q.a + sz, z0), i === 0, riga, i > 0));
        }
        muovi(x0, st.y, st.z, true, riga);
        muovi(x0, st.y, z0, true, riga);
        if (!sg.monotono) avvisa('profilo del G71 con gole: il ciclo G71 (tipo I) non le scava e la simulazione le lascia piene; per scavarle usa la sgrossatura a passate', riga);
        pc = pr.kQ + 1;
        return true;
      }
      if (gg === 72) {
        // sgrossatura frontale: passate in X a Z sempre piu bassa fino al profilo (simulata per profili di faccia piani o quasi)
        const prima = cicli[72] || {};
        const ap = (prima.W !== undefined ? prima.W : 1) * sc;
        const pr = profiloPQ(Math.round(w.P), Math.round(w.Q), riga);
        if (!pr || !(ap > 0)) return false;
        const pts = pr.pts.slice(1);
        const zFin = Math.max.apply(null, pts.map(q => q.a)) + (w.W || 0) * sc, xFin = 2 * Math.min.apply(null, pts.map(q => q.b)) + (w.U || 0) * sc;
        if (Math.max.apply(null, pts.map(q => q.a)) - Math.min.apply(null, pts.map(q => q.a)) > 0.01) avvisa('G72 con un profilo non piano: la simulazione fa solo le passate fino alla faccia più alta', riga);
        if (w.F !== undefined) st.f = w.F;
        let z = z0, k = 0;
        while (z > zFin + 1e-9 && k++ < 2000) {
          z = Math.max(z - ap, zFin);
          muovi(x0, st.y, z, true, riga);
          muovi(xFin, st.y, z, false, riga, true);
          muovi(xFin, st.y, z + 0.5, true, riga);
          muovi(x0, st.y, z + 0.5, true, riga);
        }
        muovi(x0, st.y, z0, true, riga);
        pc = pr.kQ + 1;
        return true;
      }
      if (gg === 73) {
        // ripetizione del profilo: R passate, ognuna e il profilo spostato; la prima di U (raggio) e W in piu, l'ultima sul sovrametallo
        const prima = cicli[73] || {};
        const di = (prima.U || 0) * sc, dk = (prima.W || 0) * sc, nP = Math.max(1, Math.min(200, Math.round(prima.R || 1)));
        const pr = profiloPQ(Math.round(w.P), Math.round(w.Q), riga);
        if (!pr) return false;
        const pts = pr.pts.slice(1);
        if (!pts.length) return false;
        const fu = (w.U || 0) * sc, fw = (w.W || 0) * sc;
        if (w.F !== undefined) st.f = w.F;
        for (let i = 1; i <= nP; i++) {
          const k = nP > 1 ? (nP - i) / (nP - 1) : 0, ox = fu + 2 * di * k, oz = fw + dk * k;
          pts.forEach((q, j) => muovi(2 * q.b + ox, st.y, q.a + oz, j === 0, riga, j > 0));
          muovi(x0, st.y, st.z, true, riga);
          muovi(x0, st.y, z0, true, riga);
        }
        // da barra: tra il punto di partenza e il profilo c'e molto piu materiale di U, la prima passata e troppo profonda
        const xMinProf = Math.min.apply(null, pts.map(q => 2 * q.b));
        const resto = (Math.abs(x0) - xMinProf) / 2 - di - Math.abs(fu) / 2;
        const mm = v => String(+v.toFixed(1)).replace('.', ',');
        if (resto > 3) avvisa('G73: dal punto di partenza (X' + mm(x0) + ') al profilo ci sono ' + mm((Math.abs(x0) - xMinProf) / 2) + ' mm sul raggio, ma lo spostamento U è ' + mm(di) + ' mm: se il grezzo è una barra la prima passata entra di circa ' + mm(resto) + ' mm. G73 è per grezzi già sagomati (fusi, forgiati); da barra metti U circa ' + mm((Math.abs(x0) - xMinProf) / 2) + ' o sgrossa prima con G71', riga, 'avviso');
        pc = pr.kQ + 1;
        return true;
      }
      if (gg === 74) {
        const zf = w.Z * sc, q = (w.Q || 0) / 1000 * sc || Math.abs(zf - z0);
        if (w.F !== undefined) st.f = w.F;
        // con X: gola frontale, piu affondamenti spostati di P (raggio, millesimi) verso X
        const xx = [x0];
        if (w.X !== undefined) { const xf = w.X * sc, dp = 2 * ((w.P || 0) / 1000 * sc || Math.abs(xf - x0) / 2), s = xf < x0 ? -1 : 1; for (let x = x0 + s * dp, k = 0; s * (xf - x) > 1e-9 && k < 500; x += s * dp, k++) xx.push(x); if (Math.abs(xx[xx.length - 1] - xf) > 1e-9) xx.push(xf); }
        xx.forEach(x => {
          muovi(x, st.y, z0, true, riga);
          let z = z0, k = 0;
          while (z > zf + 1e-9 && k++ < 2000) { const zn = Math.max(z - q, zf); muovi(x, st.y, zn, false, riga, true); muovi(x, st.y, zn + 0.5, true, riga); z = zn; }
          muovi(x, st.y, z0, true, riga);
        });
        muovi(x0, st.y, z0, true, riga);
        return true;
      }
      if (gg === 75) {
        const xf = w.X * sc, zf = w.Z !== undefined ? w.Z * sc : z0, dq = (w.Q || 0) / 1000 * sc;
        if (w.F !== undefined) st.f = w.F;
        const zz = [];
        if (dq > 0) { for (let z = z0; z > zf + 1e-9; z -= dq) zz.push(z); }
        zz.push(zf);
        zz.forEach(z => { muovi(x0, st.y, z, true, riga); muovi(xf, st.y, z, false, riga, true); muovi(x0, st.y, z, true, riga); });
        muovi(x0, st.y, z0, true, riga);
        return true;
      }
      if (gg === 76) {
        const prima = cicli[76] || {};
        const h = (w.P || 0) / 1000 * sc, d1 = (w.Q || 0) / 1000 * sc, xf = w.X * sc, zf = w.Z * sc, i = (w.R || 0) * sc * 2;
        if (!(h > 0) || !(d1 > 0)) return false;
        const fin = prima.P !== undefined ? Math.floor(Math.round(prima.P) / 10000) : 1;
        if (w.F !== undefined) st.f = w.F;
        const sg = xf > x0 ? -1 : 1;      // filetto interno: si va verso l'esterno
        const xs = xf + sg * 2 * h + i;    // diametro della cresta all'inizio
        const prof = [];
        for (let k = 1; prof.length < 500; k++) { const p = Math.min(d1 * Math.sqrt(k), h); prof.push(p); if (p >= h - 1e-9) break; }
        for (let k = 0; k < fin; k++) prof.push(h);
        prof.forEach(p => {
          muovi(xs - sg * 2 * p, st.y, z0, true, riga);
          filettando = st.f;
          muovi(xf + sg * 2 * h - sg * 2 * p, st.y, zf, false, riga, true);
          filettando = 0;
          muovi(x0, st.y, zf, true, riga);
          muovi(x0, st.y, z0, true, riga);
        });
        return true;
      }
      return false;
    }
    // ----- cicli semplici del tornio, modali: G90 cilindratura, G92 filettatura, G94 sfacciatura (R = conicita) -----
    // si ripetono nelle righe dopo con solo X o Z, finche non arriva G0/G1/G2/G3 o un altro ciclo
    function cicloSemplice(gg, w, riga) {
      if (cicloBloccato(gg, riga)) { st.cicloT = st.cicloT || { gg }; return; }
      const sc = scala(), x0 = st.x, z0 = st.z;
      const xf = w.X !== undefined ? w.X * sc : w.U !== undefined ? x0 + w.U * sc : st.cicloT && st.cicloT.xf !== undefined ? st.cicloT.xf : x0;
      const zf = w.Z !== undefined ? w.Z * sc : w.W !== undefined ? z0 + w.W * sc : st.cicloT && st.cicloT.zf !== undefined ? st.cicloT.zf : z0;
      const r = (w.R !== undefined ? w.R : st.cicloT && st.cicloT.gg === gg ? st.cicloT.r : 0) * sc;
      if (w.F !== undefined) st.f = w.F;
      st.cicloT = { gg, xf, zf, r: r / sc };
      if (gg === 94) {
        // sfacciatura: in Z, taglio verso X, ritorno in Z al lavoro, uscita in X
        muovi(x0, st.y, zf + r, true, riga);
        muovi(xf, st.y, zf, false, riga, true);
        muovi(xf, st.y, z0, false, riga, true);
        muovi(x0, st.y, z0, true, riga);
      } else {
        // cilindratura (G90) e filettatura (G92): entra in X, taglia fino a Z, esce in X (G92 in rapido), torna a Z
        const fil = gg === 92;
        muovi(xf + 2 * r, st.y, z0, true, riga);
        if (fil) filettando = st.f;
        muovi(xf, st.y, zf, false, riga, true);
        filettando = 0;
        muovi(x0, st.y, zf, fil, riga, !fil);
        muovi(x0, st.y, z0, true, riga);
      }
      st.x = x0; st.z = z0;
    }
    const passiMax = opz.maxPassi || 200000, MAX_TRATTI = 500000;   // oltre, un telefono finisce la memoria
    let pc = 0, passi = 0;
    // si parte dalla prima riga dopo l'intestazione del primo programma
    const etichetta = (n, da) => {
      // cerca N n nel programma che contiene la riga da (fino alla prossima O)
      let inizio = da, fine = da;
      while (inizio > 0 && !/^\s*[O:]\d+/i.test(P.righe[inizio])) inizio--;
      fine = inizio + 1;
      while (fine < P.righe.length && !/^\s*[O:]\d+/i.test(P.righe[fine])) fine++;
      for (let k = inizio; k < fine; k++) { const m = /^\s*N(\d+)/i.exec(P.righe[k]); if (m && Number(m[1]) === n) return k; }
      return -1;
    };
    // si torna indietro dalla stessa riga con le stesse variabili (e la stessa posizione, se il programma la legge): non si esce mai.
    // Inutile rifare il giro migliaia di volte: su un telefono finisce la memoria.
    const giri = new Map(), leggePos = P.righe.some(r => /#\s*(5\d{3}|\[)/.test(r));
    const giroUguale = (da, a) => {
      const stato = JSON.stringify([globali, locali, pila, cicliWhile, leggePos ? [st.x, st.y, st.z] : 0]);
      if (giri.get(da) === stato) { avvisa('ciclo infinito: a ogni giro le variabili restano uguali e non si esce mai. Mi fermo.', a, 'errore'); return true; }
      giri.set(da, stato); return false;
    };
    const cicliWhile = [];   // {fine: indice riga END, inizio}
    try {
      while (pc < P.righe.length && !st.finito) {
        if (++passi > passiMax || segmenti.length > MAX_TRATTI) { avvisa('troppi blocchi eseguiti: forse un ciclo infinito. Mi fermo.'); break; }
        if (g70 && pc === g70.fine + 1) { pc = g70.ritorno; g70 = null; }   // finitura G70 finita: si torna dopo il G70
        const riga = pc;
        const raw = P.righe[pc];
        pc++;
        // un sottoprogramma che inizia mentre si esegue il principale: fine del principale
        if (/^\s*[O:]\d+/i.test(raw) && riga > 0 && pila.length === 0 && segmenti.length + utensili.length > 0) {
          // il principale e finito senza M30: ci si ferma
          break;
        }
        const b = pulisci(raw);
        if (b.commento) st.ultimoCommento = b.commento;
        let t = b.testo;
        if (!t) continue;
        // istruzioni delle macro
        let m;
        if ((m = /^#/.exec(t)) && /=/.test(t)) {
          const [sx, dx] = [t.slice(0, t.indexOf('=')), t.slice(t.indexOf('=') + 1)];
          const Ts = pezzi(sx), ps = { i: 0 };
          if (!Ts[0] || Ts[0].t !== '#') throw errore('assegnazione non capita');
          ps.i = 1;
          const n = Math.round(espr(Ts, ps, leggiVar) || 0);
          const Td = pezzi(dx), pd = { i: 0 };
          const v = espr(Td, pd, leggiVar);
          scriviVar(n, v, riga);
          continue;
        }
        if ((m = /^IF\s*\[(.*)\]\s*GOTO\s*(.+)$/.exec(t))) {
          const c = espr(pezzi('[' + m[1] + ']'), { i: 0 }, leggiVar);
          if (c) { const n = Math.round(espr(pezzi(m[2]), { i: 0 }, leggiVar)); const k = etichetta(n, riga); if (k < 0) throw errore('GOTO ' + n + ': etichetta N' + n + ' non trovata'); pc = k; if (k <= riga && giroUguale(riga, k)) break; }
          continue;
        }
        if ((m = /^IF\s*\[(.*)\]\s*THEN\s*(.+)$/.exec(t))) {
          const c = espr(pezzi('[' + m[1] + ']'), { i: 0 }, leggiVar);
          if (c) {
            const a = m[2];
            if (/^#.*=/.test(a)) {
              const sx = a.slice(0, a.indexOf('=')), dx = a.slice(a.indexOf('=') + 1);
              const Ts = pezzi(sx); const n = Math.round(espr(Ts, { i: 1 }, leggiVar) || 0);
              scriviVar(n, espr(pezzi(dx), { i: 0 }, leggiVar), riga);
            } else avvisa('IF THEN con un comando che non è un\'assegnazione', riga);
          }
          continue;
        }
        if ((m = /^GOTO\s*(.+)$/.exec(t))) {
          const n = Math.round(espr(pezzi(m[1]), { i: 0 }, leggiVar)); const k = etichetta(n, riga);
          if (k < 0) throw errore('GOTO ' + n + ': etichetta N' + n + ' non trovata'); pc = k; if (k <= riga && giroUguale(riga, k)) break; continue;
        }
        if ((m = /^WHILE\s*\[(.*)\]\s*DO\s*(\d+)$/.exec(t))) {
          const c = espr(pezzi('[' + m[1] + ']'), { i: 0 }, leggiVar);
          // trova END con lo stesso numero
          let k = pc, prof = 0;
          for (; k < P.righe.length; k++) {
            const tt = pulisci(P.righe[k]).testo;
            if (new RegExp('DO\\s*' + m[2] + '$').test(tt)) prof++;
            if (new RegExp('^END\\s*' + m[2] + '$').test(tt)) { if (prof === 0) break; prof--; }
          }
          if (k >= P.righe.length) throw errore('WHILE DO' + m[2] + ' senza END' + m[2]);
          if (c) cicliWhile.push({ inizio: riga, fine: k }); else pc = k + 1;
          continue;
        }
        if ((m = /^END\s*(\d+)$/.exec(t))) {
          const w = cicliWhile.pop();
          if (w) {
            if (giroUguale(riga, w.inizio)) break;
            pc = w.inizio;
          }
          continue;
        }
        if (/^DO\s*\d+$/.test(t)) continue;
        // blocco normale (una riga che non si capisce si segnala e si salta)
        let w;
        try { w = parole(t, riga); } catch (e) {
          if (!e.iso) throw e;
          avvisa(e.message, riga, 'errore');
          if (!st.primoErrore) st.primoErrore = e.message + ' (riga ' + (riga + 1) + ')';
          continue;
        }
        const sc = scala();
        let mossa = null, numG = null, senzaAssi = false;
        for (const g of w.G) {
          const gg = Math.round(g * 10) / 10;
          if (gg === 0 || gg === 1 || gg === 2 || gg === 3) { if ((st.ciclo || st.foroT && st.foroT.g === 83) && !w.G.includes(80)) avvisa('ciclo fisso G' + (st.ciclo || st.foroT.g) + ' chiuso senza G80', riga, 'avviso'); st.moto = gg; mossa = gg; st.ciclo = null; st.cicloT = null; st.foroT = null; }
          else if (gg === 4) { st.pausa += (w.P !== undefined ? w.P / 1000 : (w.X || w.U || 0)); senzaAssi = true; }
          else if (gg === 17 || gg === 18 || gg === 19) st.piano = gg;
          else if (gg === 20) st.pollici = true; else if (gg === 21) st.pollici = false;
          else if (tornio && (gg === 90 || gg === 92 || gg === 94) && (w.X !== undefined || w.Z !== undefined || w.U !== undefined || w.W !== undefined) && !w.G.some(v => [0, 1, 2, 3, 32, 33].includes(Math.round(v)))) { if (gg === 90) st.cicloT = null; numG = 'semplice' + gg; }
          else if (gg === 90) st.ass = true; else if (gg === 91) st.ass = false;
          else if (gg === 94) st.perGiro = false; else if (gg === 95) st.perGiro = true;
          else if (gg === 96) { st.g96 = true; if (tornio && !st.giriMax && !w.G.some(v => Math.round(v) === 50 || Math.round(v) === 92)) avvisa('G96 (Vc costante) senza limite dei giri G50 S... o G92 S...: vicino al centro il mandrino va al massimo', riga, 'errore'); } else if (gg === 97) st.g96 = false;
          else if (gg === 98) { if (tornio) st.perGiro = false; else st.ritornoR = false; }
          else if (gg === 99) { if (tornio) st.perGiro = true; else st.ritornoR = true; }
          else if (gg === 50 && tornio) { if (w.S !== undefined) { st.giriMax = w.S; w.S = undefined; } senzaAssi = true; }
          else if (gg === 92 && tornio && w.S !== undefined && w.X === undefined && w.Z === undefined) { st.giriMax = w.S; w.S = undefined; }
          else if ((gg === 10 || gg === 52 || gg === 92) && !tornio) { senzaAssi = true; if (gg !== 10) avvisa('G' + gg + ': spostamento dell\'origine non simulato', riga); }
          else if (gg === 32 || gg === 33) { st.moto = 32; mossa = 32; st.cicloT = null; st.foroT = null; }
          else if (gg === 80) { st.ciclo = null; st.cicloT = null; st.foroT = null; }
          else if (tornio && gg >= 81 && gg <= 89 && gg % 1 === 0) { st.foroT = { g: gg, z0: st.z, r: st.z, z: null, q: 0, i: 0 }; st.cicloT = null; if (gg !== 83) avvisa('G' + gg + ' non simulato', riga); }
          else if ([73, 74, 76, 81, 82, 83, 84, 85, 86, 87, 88, 89].includes(gg) && !tornio) {
            st.ciclo = gg; st.zIniz = st.z;
            if (gg === 76 || gg === 87 || gg === 88) avvisa('ciclo G' + gg + ' simulato come foratura semplice', riga);
          }
          else if (tornio && [70, 71, 72, 73, 74, 75, 76].includes(gg)) { st.foroT = null; if (!cicloTornio(gg, w, riga)) avvisa('ciclo G' + gg + ' scritto in un modo che non simulo: il percorso manca', riga); senzaAssi = true; numG = 'ciclo'; }
          else if (gg === 65) numG = 65;
          else if (gg === 28 || gg === 30 || gg === 53) { numG = gg; }
          else if (gg === 31) { st.moto = 31; mossa = 31; }
          else if ([40, 41, 42, 43, 44, 49, 15, 16, 61, 64, 68, 69, 69.1, 54, 55, 56, 57, 58, 59, 54.1, 40.1, 5, 5.1, 8, 9].includes(gg)) {
            if (gg === 40) st.comp = 0;
            if (gg === 41 || gg === 42) { st.comp = gg; avvisa('compensazione raggio G' + gg + ': la simulazione mostra il profilo programmato; il centro fresa si vede con il raggio', riga, 'nota'); }
          }
          else avvisa('G' + gg + ' non simulato', riga);
        }
        // G65: chiamata di macro con argomenti
        if (numG === 65) {
          const num = Math.round(w.P || 0);
          if (P.prog[num] === undefined) { avvisa('G65 P' + num + ': il sottoprogramma O' + num + ' non è nel testo', riga); continue; }
          const nuovi = {};
          for (const l in w) if (LETTERE_VAR[l] && w[l] !== undefined && l !== 'P' && l !== 'L') nuovi[LETTERE_VAR[l]] = w[l];
          const volte = Math.max(1, Math.round(w.L || 1));
          pila.push({ ritorno: pc, locali, volte: volte - 1, inizio: P.prog[num] + 1, args: nuovi });
          if (pila.length > 8) throw errore('troppe chiamate una dentro l\'altra');
          locali = Object.assign({}, nuovi);
          pc = P.prog[num] + 1;
          continue;
        }
        if (numG === 28 || numG === 30 || numG === 53) { avvisa('G' + numG + ': ritorno al punto macchina, non simulato', riga); continue; }
        if (w.F !== undefined) st.f = w.F * (st.perGiro ? 1 : sc);
        if (w.F !== undefined && ((st.perGiro && w.F > 3 && !w.G.some(v => [32, 33, 76].includes(Math.round(v))) && st.moto !== 32) || (!st.perGiro && w.F > 20000))) avvisa('avanzamento F' + w.F + ' molto alto: controlla (numero letto male?)', riga, 'avviso');
        if (w.H !== undefined && w.G.some(v => Math.round(v) === 43) && st.t && Math.round(w.H) !== st.t) avvisa('G43 H' + Math.round(w.H) + ' con l\'utensile T' + st.t + ': correttore di un altro utensile?', riga, 'avviso');
        if (w.S !== undefined) { st.s = w.S; if (utAtt && !utAtt.s.includes(Math.round(w.S))) utAtt.s.push(Math.round(w.S)); }
        if (w.T !== undefined) {
          const tt = Math.round(w.T);
          st.t = tornio && tt > 99 ? Math.floor(tt / 100) : tt;
          utAtt = utensili.find(u => u.t === st.t);
          if (!utAtt) { utAtt = { t: st.t, riga, s: [], f: [], lunghezza: 0, commento: st.ultimoCommento && /T\s*\d/.test(raw) ? b.commento : '' }; utensili.push(utAtt); }
          if (!utAtt.commento && b.commento) utAtt.commento = b.commento;
        }
        if (w.F !== undefined && utAtt && !utAtt.f.includes(w.F)) utAtt.f.push(w.F);
        // M
        for (const mm of w.M) {
          const k = Math.round(mm);
          if (k === 3 || k === 4) { st.mandrino = true; st.mandrinoAvvisato = false; if (!(st.s > 0) && w.S === undefined) avvisa('mandrino acceso senza giri S', riga, 'avviso'); }
          else if (k === 5 || k === 6) st.mandrino = false;
          if (k === 30 || k === 2) { st.mandrino = false; if (pila.length === 0) st.finito = true; }
          else if (k === 0 || k === 1) messaggi.push({ tipo: 'stop', testo: 'M' + k + (st.ultimoCommento ? ': ' + st.ultimoCommento : ''), riga });
          else if (k === 98) {
            let num = Math.round(w.P || 0), ripeti = w.L;
            // P30200 = tre volte O0200: le ultime quattro cifre sono il programma, a meno che ci sia davvero un O30200
            if (P.prog[num] === undefined && num > 9999 && w.L === undefined) { ripeti = Math.floor(num / 10000); num %= 10000; }
            if (P.prog[num] === undefined) { avvisa('M98 P' + num + ': il sottoprogramma O' + num + ' non è nel testo', riga); continue; }
            const volte = Math.max(1, Math.round(ripeti || 1));
            pila.push({ ritorno: pc, locali, volte: volte - 1, inizio: P.prog[num] + 1, args: null, m98: true });
            if (pila.length > 8) throw errore('troppe chiamate una dentro l\'altra');
            pc = P.prog[num] + 1;
          } else if (k === 99) {
            const c = pila[pila.length - 1];
            if (!c) { if (pila.length === 0) st.finito = true; continue; }
            if (c.volte > 0) { c.volte--; pc = c.inizio; if (c.args) locali = Object.assign({}, c.args); continue; }
            pila.pop(); pc = c.ritorno; if (!c.m98) locali = c.locali;
          }
        }
        if (w.M.some(k => Math.round(k) === 98 || Math.round(k) === 99) || senzaAssi) continue;
        if (tornio && typeof numG === 'string' && numG.startsWith('semplice')) { cicloSemplice(Number(numG.slice(8)), w, riga); continue; }
        if (tornio && st.cicloT && mossa === null && (w.X !== undefined || w.Z !== undefined || w.U !== undefined || w.W !== undefined)) { cicloSemplice(st.cicloT.gg, w, riga); continue; }
        // cicli di foratura del tornio: restano attivi, e Z e R sono dati del ciclo e non un movimento
        if (st.foroT && mossa === null && !numG) {
          if (st.foroT.g === 83 && ['X', 'Z', 'U', 'W', 'C', 'H', 'R'].some(k => w[k] !== undefined)) { if (!cicloBloccato(83, riga)) foroTornio(w, t, riga); }
          continue;
        }
        // coordinate
        const haAssi = w.X !== undefined || w.Y !== undefined || w.Z !== undefined || w.U !== undefined || w.W !== undefined || (!tornio && w.V !== undefined);
        if (!haAssi && mossa === null) continue;
        let x = st.x, y = st.y, z = st.z;
        if (tornio) {
          if (w.X !== undefined) x = st.ass ? w.X * sc : st.x + w.X * sc;
          if (w.Z !== undefined) z = st.ass ? w.Z * sc : st.z + w.Z * sc;
          if (w.U !== undefined) x = st.x + w.U * sc;
          if (w.W !== undefined) z = st.z + w.W * sc;
          if (w.Y !== undefined) y = st.ass ? w.Y * sc : st.y + w.Y * sc;
        } else {
          if (st.ciclo && !mossa) {
            // nei cicli Z e R sono i dati del ciclo
            if (w.Z !== undefined) st.zc = st.ass ? w.Z * sc : (st.r !== null ? st.r : st.z) + w.Z * sc;
            if (w.R !== undefined) st.r = st.ass ? w.R * sc : st.z + w.R * sc;
            if (w.Q !== undefined) st.q = w.Q;
            const xc = w.X !== undefined ? (st.ass ? w.X * sc : st.x + w.X * sc) : st.x;
            const yc = w.Y !== undefined ? (st.ass ? w.Y * sc : st.y + w.Y * sc) : st.y;
            if (w.X !== undefined || w.Y !== undefined || w.Z !== undefined || w.R !== undefined || w.G.some(g => [73, 81, 82, 83, 84, 85, 86, 87, 88, 89].includes(Math.round(g)))) cicloForo(xc, yc, riga);
            continue;
          }
          if (w.X !== undefined) x = st.ass ? w.X * sc : st.x + w.X * sc;
          if (w.Y !== undefined) y = st.ass ? w.Y * sc : st.y + w.Y * sc;
          if (w.Z !== undefined) z = st.ass ? w.Z * sc : st.z + w.Z * sc;
        }
        const g = mossa !== null ? mossa : st.moto;
        if (g === 0) muovi(x, y, z, true, riga);
        else if (g === 1 || g === 32 || g === 31) {
          if (g === 32) { const pf = w.F !== undefined ? w.F : (w.E !== undefined ? w.E : st.f); filettando = pf > 0 ? pf : 0; muovi(x, y, z, false, riga, true); filettando = 0; if (!(pf > 0)) avvisa('filettatura senza passo F', riga); }
          else muovi(x, y, z, false, riga, true);
          if (g === 31) { st.saltoX = x; st.saltoY = y; st.saltoZ = z; avvisa('G31 tastatura: simulata come se il tastatore toccasse alla fine della corsa', riga); }
        } else if (g === 2 || g === 3) arco(x, y, z, g === 2, w, riga);
      }
    } catch (e) {
      if (!e.iso) throw e;
      avvisa(e.message, pc - 1, 'errore');
      return risultato(e.message + ' (riga ' + (pc) + ')');
    }
    return risultato(st.primoErrore || null);

    function risultato(err) {
      const fin = v => (isFinite(v) ? v : 0);
      const L = {};
      for (const k of ['x', 'y', 'z']) L[k] = { min: fin(lim[k][0]), max: fin(lim[k][1]), minLavoro: isFinite(lim.lavoro[k][0]) ? lim.lavoro[k][0] : null, maxLavoro: isFinite(lim.lavoro[k][1]) ? lim.lavoro[k][1] : null };
      segnalazioni.sort((a, b) => (a.livello === b.livello ? 0 : a.livello === 'errore' ? -1 : 1) || a.riga - b.riga);
      return { modo, segmenti, limiti: L, utensili, tempo: tempo + st.pausa / 60, avvisi, messaggi, errore: err, segnalazioni, vars: Object.assign({}, globali), locali: Object.assign({}, locali), righe: P.righe };
    }
  }

  /** Tornio o fresa dal contenuto. */
  function indovinaModo(testo) {
    const t = String(testo || '').toUpperCase().replace(/\([^)]*\)/g, '');
    let tor = 0, fre = 0;
    if (/\bG18\b/.test(t)) tor += 2;
    if (/\bG9[67]\b/.test(t)) tor += 2;
    if (/\bG50\s*S/.test(t)) tor += 2;
    if (/\bT\d{4}\b/.test(t)) tor += 2;
    if (/\bG3[23]\b/.test(t)) tor += 1;
    if (/[^A-Z]U-?\d|[^A-Z]W-?\d/.test(' ' + t) && !/#/.test(t)) tor += 1;
    if (/\bG17\b/.test(t)) fre += 2;
    if (/\bM0?6\b/.test(t)) fre += 2;
    if (/\bG4[39]\b/.test(t)) fre += 2;
    if (/\bG8[1-9]\b|\bG73\b/.test(t)) fre += 1;
    if (/\bY-?[\d.#[]/.test(t)) fre += 2;
    return tor > fre ? 'tornio' : 'fresa';
  }

  // ----- compensazione del raggio calcolata: il centro fresa -----
  /**
   * Sposta i movimenti fatti con G41 (a sinistra) o G42 (a destra) di un raggio, con gli angoli raccordati dall'incontro delle rette.
   * raggio = numero oppure funzione (T) => raggio. Ritorna i segmenti con il percorso del centro fresa (x0 y0 x y cambiati).
   */
  function centroFresa(segmenti, raggio) {
    const R = t => (typeof raggio === 'function' ? raggio(t) : raggio) || 0;
    const out = segmenti.map(s => Object.assign({}, s));
    const lungo = s => Math.hypot(s.x - s.x0, s.y - s.y0);
    let i = 0;
    while (i < out.length) {
      if (!out[i].comp || out[i].rapido && false) { i++; continue; }
      // una serie di movimenti compensati e con lunghezza in XY
      let j = i;
      while (j < out.length && out[j].comp === out[i].comp && lungo(out[j]) > 1e-9) j++;
      if (j === i) { i++; continue; }
      const lato = out[i].comp === 41 ? 1 : -1, r = R(out[i].t);
      if (r > 0) {
        const seg = out.slice(i, j).map(s => { const L = lungo(s); const d = { a: (s.x - s.x0) / L, b: (s.y - s.y0) / L }; return { d, n: { a: -d.b * lato, b: d.a * lato } }; });
        const orig = segmenti.slice(i, j);
        const fine = [];
        for (let k = 0; k < seg.length; k++) {
          const s = orig[k];
          let v;
          if (k === 0 && seg.length > 1 && !orig[0].comp) v = null;
          const prossimo = seg[k + 1];
          if (k === 0 && seg.length > 1) {
            // l'avvicinamento termina sul profilo spostato dalla normale del primo tratto di profilo
            v = { x: s.x + prossimo.n.a * r, y: s.y + prossimo.n.b * r };
          } else if (prossimo) {
            // incontro delle due rette spostate; se sono quasi parallele o l'angolo e troppo aperto si usa la bisettrice
            const n1 = seg[k].n, n2 = prossimo.n, d1 = seg[k].d, d2 = prossimo.d;
            const c = d1.a * d2.b - d1.b * d2.a;
            if (Math.abs(c) < 1e-6) v = { x: s.x + n1.a * r, y: s.y + n1.b * r };
            else {
              const p1 = { x: s.x + n1.a * r, y: s.y + n1.b * r }, p2 = { x: s.x + n2.a * r, y: s.y + n2.b * r };
              const t = ((p2.x - p1.x) * d2.b - (p2.y - p1.y) * d2.a) / c;
              v = { x: p1.x + d1.a * t, y: p1.y + d1.b * t };
              if (Math.hypot(v.x - s.x, v.y - s.y) > 4 * r) { const m = { a: n1.a + n2.a, b: n1.b + n2.b }, L = Math.hypot(m.a, m.b) || 1; v = { x: s.x + m.a / L * r, y: s.y + m.b / L * r }; }
            }
          } else v = { x: s.x + seg[k].n.a * r, y: s.y + seg[k].n.b * r };
          fine.push(v);
        }
        for (let k = 0; k < seg.length; k++) { out[i + k].x = fine[k].x; out[i + k].y = fine[k].y; out[i + k].x0 = k ? fine[k - 1].x : segmenti[i].x0; out[i + k].y0 = k ? fine[k - 1].y : segmenti[i].y0; }
        // il movimento dopo la serie (uscita con G40) parte dal centro fresa
        if (j < out.length) { out[j].x0 = fine[fine.length - 1].x; out[j].y0 = fine[fine.length - 1].y; }
      }
      i = j;
    }
    return out;
  }

  // ----- urti con grezzo e staffe -----
  /** Il segmento attraversa la scatola? (lati con valori infiniti ammessi) */
  function segmentoInScatola(s, b) {
    let t0 = 0, t1 = 1;
    for (const [p0, p1, lo, hi] of [[s.x0, s.x, b.x0, b.x1], [s.y0, s.y, b.y0, b.y1], [s.z0, s.z, b.z0, b.z1]]) {
      const d = p1 - p0;
      if (Math.abs(d) < 1e-12) { if (p0 < lo || p0 > hi) return false; continue; }
      let a = (lo - p0) / d, c = (hi - p0) / d;
      if (a > c) { const tmp = a; a = c; c = tmp; }
      t0 = Math.max(t0, a); t1 = Math.min(t1, c);
      if (t0 > t1) return false;
    }
    return true;
  }
  /**
   * Controllo degli ingombri (fresa): segnala i movimenti che toccano una staffa o scendono sotto il fondo del grezzo.
   * ing = {grezzo:{lx, ly, lz} (angolo in basso a sinistra in X0 Y0, Z0 sopra), staffe:[{x0,y0,x1,y1,z}] (z = altezza sopra Z0 della parte alta),
   *        raggio: numero o funzione (T) => raggio}. Ritorna [{riga, livello, testo}].
   */
  function controllaIngombri(r, ing) {
    const out = [], visti = new Set();
    const R = t => (typeof ing.raggio === 'function' ? ing.raggio(t) : ing.raggio) || 0;
    const segs = r.segmentiCentro || r.segmenti;
    const metti = (riga, livello, testo) => { const k = riga + testo; if (!visti.has(k) && out.length < 60) { visti.add(k); out.push({ riga, livello, testo }); } };
    (ing.staffe || []).forEach((q, n) => {
      segs.forEach(s => {
        const rr = R(s.t);
        const b = { x0: q.x0 - rr, y0: q.y0 - rr, x1: q.x1 + rr, y1: q.y1 + rr, z0: -Infinity, z1: q.z - 1e-6 };
        if (segmentoInScatola(s, b)) metti(s.riga, 'errore', 'urto con la staffa ' + (n + 1) + (s.rapido ? ' in rapido' : ' in lavoro') + ' (la fresa è sotto la sua quota alta Z' + q.z + ')');
      });
    });
    const g = ing.grezzo;
    if (g && g.lz > 0) {
      segs.forEach(s => {
        if (s.rapido) return;
        const zmin = Math.min(s.z0, s.z);
        if (zmin < -g.lz - 3) metti(s.riga, 'errore', 'taglio sotto il fondo del grezzo: Z' + zmin.toFixed(2) + ' contro uno spessore di ' + g.lz + ' (si taglia la morsa o la parallela)');
        else if (zmin < -g.lz - 0.01) metti(s.riga, 'avviso', 'taglio sotto il fondo del grezzo di ' + (-g.lz - zmin).toFixed(2) + ' mm: va bene solo per i fori passanti con la parallela libera');
        const fuori = (v, lo, hi, tol) => v < lo - tol || v > hi + tol;
        if (g.lx > 0 && g.ly > 0 && zmin < 0 && (fuori(s.x, 0, g.lx, R(s.t) + 0.5) || fuori(s.y, 0, g.ly, R(s.t) + 0.5)) && (s.x !== s.x0 || s.y !== s.y0 || true)) {
          if (fuori(s.x, -R(s.t) - 80, g.lx + R(s.t) + 80, 0) || fuori(s.y, -R(s.t) - 80, g.ly + R(s.t) + 80, 0)) metti(s.riga, 'avviso', 'lavoro molto lontano dal grezzo (X' + s.x.toFixed(1) + ' Y' + s.y.toFixed(1) + '): origine o quota sbagliata?');
        }
      });
    }
    return out;
  }

  /**
   * Cerchi interi in mezzo a un contorno con compensazione (almeno altri 4 movimenti nel piano): quasi sempre un raccordo cosi piccolo che
   * coi decimali arrivo e partenza sono uguali. Un cerchio vero (entrata, giro, uscita) non si segnala. Ritorna le righe.
   */
  function giriSospetti(segmenti) {
    const out = new Set(); let tratti = [];   // un tratto = i segmenti di fila della stessa riga, dentro la stessa compensazione
    const chiudi = () => { const lin = tratti.filter(t => !t.giro && t.xy); tratti.forEach(t => { if (t.giro && lin.length >= 4) out.add(t.riga); }); tratti = []; };
    for (const q of segmenti) {
      if (!q.comp) { chiudi(); continue; }
      if (q.rapido) continue;
      let t = tratti[tratti.length - 1]; if (!t || t.riga !== q.riga || t.giro) tratti.push(t = { riga: q.riga, x: q.x0, y: q.y0, z: q.z0, l: 0, xy: false, giro: false });
      t.l += Math.hypot(q.x - q.x0, q.y - q.y0); if (t.l > 1e-6) t.xy = true;
      t.giro = t.l > 1e-3 && Math.abs(q.x - t.x) < 1e-6 && Math.abs(q.y - t.y) < 1e-6 && Math.abs(q.z - t.z) < 1e-6;
    }
    chiudi(); return [...out];
  }

  /** Controllo del programma: esecuzione piu i controlli sul testo. Ritorna il risultato di esegui con le segnalazioni. */
  function controlla(testo, opz) {
    const r = esegui(testo, opz);
    const S = r.segnalazioni, righe = r.righe;
    const metti = (riga, livello, t) => { if (!S.some(x => x.riga === riga && x.testo === t)) S.push({ riga, livello, testo: t }); };
    let fine = false;
    righe.forEach((l, i) => {
      const senza = l.replace(/;.*$/, '');
      const ap = (senza.match(/\(/g) || []).length, ch = (senza.match(/\)/g) || []).length;
      if (ap !== ch) metti(i, 'errore', 'parentesi del commento non chiuse');
      const t = pulisci(l).testo;
      if (/\bM0?(30|2|99)\b/.test(t)) fine = true;
      if (r.modo === 'fresa' && /(^|[^A-Z#])T\d+/.test(t) && !/\bM0?6\b/.test(t)) {
        const dopo = righe.slice(i + 1, i + 3).map(x => pulisci(x).testo).join(' ');
        if (!/\bM0?6\b/.test(dopo) && !/G65|M98/.test(t)) metti(i, 'avviso', 'T senza M6: l\'utensile si prepara ma non si cambia');
      }
    });
    if (!fine && righe.some(l => pulisci(l).testo)) metti(righe.length - 1, 'avviso', 'manca la fine del programma (M30 o M2)');
    giriSospetti(r.segmenti).forEach(i => metti(i, 'avviso', 'giro completo: l\'arrivo dell\'arco è uguale alla partenza. Se qui volevi un piccolo raccordo, la macchina gira tutto intorno ed entra nel pezzo'));
    S.sort((a, b) => (a.livello === b.livello ? 0 : a.livello === 'errore' ? -1 : 1) || a.riga - b.riga);
    return r;
  }

  /**
   * Pulizia del testo letto da una foto. Regola di fondo: in un programma ISO una lettera e un indirizzo solo se ha un
   * valore subito dopo. Se una lettera "che somiglia a una cifra" (O I L S B Z D Q) segue un indirizzo ancora senza valore
   * (YI2, XS0, Z-O.5, GO1) o chiude un numero senza valore (X1.234S, G0I), e una cifra letta male; O dopo una cifra e sempre 0.
   * Poi: maiuscole, trattini lunghi e ~ letti al posto del meno, virgole al posto dei punti, spazi dentro i numeri, simboli
   * sporchi, numeri di riga dello schermo, righe che non sono programma. I commenti non si toccano. Le righe con parole
   * intere (macro, altri linguaggi, scritte dei menu) hanno solo le correzioni sicure.
   * Ritorna {testo, cambiate, tolte, numeri, righe: [{riga, prima, dopo, dubbia}]} (righe = quelle cambiate, da controllare).
   */
  const CIFRA_DA_LETTERA = { O: '0', D: '0', Q: '0', I: '1', L: '1', S: '5', B: '8', Z: '2' };
  const PAROLE_LETTURA = /\b(TOOL|CALL|CYCL|DEF|BEGIN|END\d*|PGM|LBL|FMAX|MCALL|CYCLE\d*|BLK|FORM|IF|GOTO\d*|WHILE|DO\d*|THEN|EQ|NE|GT|LT|GE|LE|AND|OR|XOR|MOD|SIN|COS|TAN|ATAN|SQRT|ABS|ROUND|FIX|FUP)\b|[A-Z]{4,}|[#[\]=]/;
  function cifreDaLettere(q) {
    let out = '';
    for (let i = 0; i < q.length; i++) {
      const c = q[i];
      if (CIFRA_DA_LETTERA[c] !== undefined) {
        const pr = out[out.length - 1] || ' ', pr2 = out[out.length - 2] || ' ', nx = q[i + 1] || ' ';
        const indirizzoVuoto = /[A-Z]/.test(pr) || (/[-+]/.test(pr) && /[A-Z]/.test(pr2));
        if (indirizzoVuoto) { out += CIFRA_DA_LETTERA[c]; continue; }
        if (/[\d.]/.test(pr)) {
          if (c === 'O') { out += '0'; continue; }
          if (!/[-+\d.#[]/.test(nx)) { out += CIFRA_DA_LETTERA[c]; continue; }   // nessun valore dopo: non e un indirizzo
        }
      }
      out += c;
    }
    return out;
  }
  function pulisciLettura(testo) {
    let tolte = 0, numeri = 0;
    const out = [], righe = [];
    String(testo || '').replace(/\r/g, '').split('\n').forEach(riga => {
      let r = riga.replace(/[‘’´`]/g, "'").replace(/[“”]/g, '"').replace(/\t/g, ' ').trim();
      if (!r) return;
      const prima = r;
      let dubbia = false;
      // numero di programma con lo zero al posto della O: 0I234 (PEZZO) -> O1234 (PEZZO)
      r = r.replace(/^0([\dOIl|]{3,4})(?=\s*\(|\s*$)/, (m0, n) => 'O' + n.replace(/O/g, '0').replace(/[Il|]/g, '1'));
      // commenti a parte: non si toccano
      const pezzi = r.split(/(\([^)]*\)?)/);
      const speciale = pezzi.some(p => !p.startsWith('(') && PAROLE_LETTURA.test(p.toUpperCase()));
      r = pezzi.map(p => {
        if (p.startsWith('(')) return p.toUpperCase();
        // l minuscola e | lette al posto di 1, vicino a cifre o a lettere maiuscole
        let q = p.replace(/[l|](?=[\dOIl|.]|$|\s)|(?<=[\dA-Z])[l|]/g, '1').toUpperCase();
        q = q.replace(/[—–−~](?=\s*[\d.OSB])/g, '-');                    // trattino lungo o ~ al posto del meno
        // simboli che in un programma non ci sono (il punto e virgola resta: e un commento)
        q = q.replace(/[^A-Z0-9 .,+\-#[\]=*/<>%:;$&!?_]/g, (m0, k, tutto) => { if (/[A-Z0-9]/.test(tutto[k - 1] || '') && /[A-Z0-9.]/.test(tutto[k + 1] || '')) dubbia = true; return ''; });
        if (!speciale) q = q.replace(/(\d)\s*[,]\s*(\d)/g, '$1.$2');    // 10,5 -> 10.5 (non nei cicli con le virgole)
        if (speciale) return q;                                          // macro e altri linguaggi: gli spazi contano
        q = q.replace(/([A-Z#])\s+(?=[-+]?[\d.#[])/g, '$1');              // X 10 -> X10
        q = q.replace(/([A-Z])([-+])\s+(?=[\d.])/g, '$1$2');               // Y- 5 -> Y-5
        q = q.replace(/([-+\d.])\s+(?=[\d.])/g, (m0, a) => a);             // 10 .5 -> 10.5, 1 0 -> 10
        q = cifreDaLettere(q);
        return q;
      }).join('').replace(/\s+/g, ' ').trim();
      // numero di riga dello schermo davanti (non la N del programma): si toglie, non conta come correzione
      const senzaNumero = r.replace(/^\d{1,5}\s+(?=[A-Z%(#:;])/, '');
      const primaN = prima.toUpperCase().replace(/^\d{1,5}\s+(?=[A-Z%(#:;])/, '');
      if (senzaNumero !== r) numeri++;
      r = senzaNumero;
      if (!/^(%|[O:]\d+|\(|;)/.test(r) && !/[GMXYZUWFSTNIJKRPQ#][-+]?[\d.#[]/.test(r) && !/^(IF|WHILE|END|GOTO|DO|L |TOOL|CYCL|BEGIN|BLK|MCALL|CYCLE)/.test(r)) { tolte++; return; }
      if (r.replace(/\s+/g, '') !== primaN.replace(/\s+/g, '')) righe.push({ riga: out.length, prima, dopo: r, dubbia });
      out.push(r);
    });
    return { testo: out.join('\n'), cambiate: righe.length, tolte, numeri, righe };
  }

  /**
   * Due letture di seguito (programma lungo, piu foto): le righe ripetute tra la fine della prima e l'inizio della seconda
   * si tengono una volta sola. Una sola riga in comune conta solo se e lunga (una riga corta come G0 Z50 si ripete per caso).
   */
  function uniscLetture(a, b) {
    const A = String(a || '').split('\n').filter(x => x.trim()), B = String(b || '').split('\n').filter(x => x.trim());
    const nor = x => x.replace(/\s+/g, '');
    let k = Math.min(A.length, B.length);
    for (; k > 0; k--) {
      let uguali = true;
      for (let i = 0; i < k && uguali; i++) uguali = nor(A[A.length - k + i]) === nor(B[i]);
      if (uguali && (k >= 2 || nor(B[0]).length >= 8)) break;
    }
    return { testo: A.concat(B.slice(k)).join('\n'), ripetute: k };
  }

  const Iso = { centroFresa, controllaIngombri, eseguiISO: esegui, controllaISO: controlla, pulisciLettura, uniscLetture, indovinaModo, pulisciRiga: pulisci };
  Object.assign(O, Iso);
  if (typeof module !== 'undefined' && module.exports) module.exports = O;
})(typeof self !== 'undefined' ? self : this);
