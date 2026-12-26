// ===== Hich-Officina: scambio di disegni in formato DXF (scritto da noi, nessuna libreria) =====
// Scrive un DXF di testo semplice (stile R12: LINE, CIRCLE, POINT, POLYLINE con archi a "bulge") che tutti i programmi leggono.
// Legge LINE, ARC, CIRCLE, POINT, LWPOLYLINE, POLYLINE, ELLIPSE, SPLINE e i blocchi (INSERT, anche ripetuti, ruotati, specchiati, uno dentro
// l'altro); ellissi e spline diventano archi tangenti entro 0,005 mm. Unisce i pezzi con gli estremi uguali in profili.
// Non legge: quote, testi, tratteggi (si dice quanti ne ha saltati).
(function (radice) {
  'use strict';
  const O = typeof module !== 'undefined' && module.exports ? require('./calcoli.js') : radice.Officina;
  const r3 = x => Math.round(x * 1000) / 1000 + 0;
  const num = v => { const n = Number(String(v === undefined || v === null ? '' : v).replace(',', '.')); return v === '' || v === null || v === undefined ? NaN : n; };
  const f4 = x => String(Math.round(x * 10000) / 10000 + 0);
  const norma = a => { while (a < 0) a += 2 * Math.PI; while (a >= 2 * Math.PI) a -= 2 * Math.PI; return a; };

  // ======================= scrittura =======================
  const pulisciLayer = s => String(s || '0').replace(/[<>\/\\":;?*|=`\r\n]/g, '_').slice(0, 31) || '0';
  /** Vertici con bulge di un'entita chiusa o aperta (rette e archi, raccordi compresi). Ritorna {v:[{x,y,b}], chiuso} oppure null. */
  function vertici(e) {
    const pr = O.profiloCAD(e);
    if (!pr) return null;
    const g = O.costruisciProfilo(pr.punti.map(p => ({ a: p.x, b: p.y, tratto: p.tratto, r: p.r, raccordo: p.raccordo, smusso: p.smusso })), pr.chiuso);
    if (g.errore || !g.tratti.length) return null;
    const v = [];
    g.tratti.forEach(t => {
      let b = 0;
      if (t.tipo === 'A') {
        const a1 = Math.atan2(t.p.b - t.c.b, t.p.a - t.c.a), a2 = Math.atan2(t.q.b - t.c.b, t.q.a - t.c.a), sw = t.cw ? norma(a1 - a2) : norma(a2 - a1);
        b = Math.tan((sw || 0) / 4) * (t.cw ? -1 : 1);
      }
      v.push({ x: t.p.a, y: t.p.b, b });
    });
    const u = g.tratti[g.tratti.length - 1];
    if (!pr.chiuso) v.push({ x: u.q.a, y: u.q.b, b: 0 });
    return { v, chiuso: pr.chiuso };
  }
  /** Il disegno (lista di entita del CAD) in testo DXF. */
  function scriviDXF(entita) {
    const o = [];
    const g = (c, v) => { o.push(String(c), String(v)); };
    g(0, 'SECTION'); g(2, 'HEADER'); g(9, '$ACADVER'); g(1, 'AC1009'); g(9, '$DWGCODEPAGE'); g(3, 'ANSI_1252'); g(9, '$INSUNITS'); g(70, 4); g(0, 'ENDSEC');
    const layer = [...new Set((entita || []).map(e => pulisciLayer(e.layer)).concat(['0']))];
    g(0, 'SECTION'); g(2, 'TABLES'); g(0, 'TABLE'); g(2, 'LAYER'); g(70, layer.length);
    layer.forEach(l => { g(0, 'LAYER'); g(2, l); g(70, 0); g(62, 7); g(6, 'CONTINUOUS'); });
    g(0, 'ENDTAB'); g(0, 'ENDSEC');
    g(0, 'SECTION'); g(2, 'ENTITIES');
    (entita || []).forEach(e => {
      const L = pulisciLayer(e.layer);
      if (e.tipo === 'punto') { g(0, 'POINT'); g(8, L); g(10, f4(num(e.x))); g(20, f4(num(e.y))); g(30, 0); return; }
      if (e.tipo === 'cerchio') { g(0, 'CIRCLE'); g(8, L); g(10, f4(num(e.cx))); g(20, f4(num(e.cy))); g(30, 0); g(40, f4(num(e.r))); return; }
      if (e.tipo === 'testo') {
        (O.tratteTesto ? O.tratteTesto(e) : []).forEach(tr => {
          if (tr.length === 2) { g(0, 'LINE'); g(8, L); g(10, f4(tr[0][0])); g(20, f4(tr[0][1])); g(30, 0); g(11, f4(tr[1][0])); g(21, f4(tr[1][1])); g(31, 0); return; }
          g(0, 'POLYLINE'); g(8, L); g(66, 1); g(10, 0); g(20, 0); g(30, 0); g(70, 0);
          tr.forEach(p => { g(0, 'VERTEX'); g(8, L); g(10, f4(p[0])); g(20, f4(p[1])); g(30, 0); });
          g(0, 'SEQEND'); g(8, L);
        });
        return;
      }
      const q = vertici(e);
      if (!q) return;
      if (!q.chiuso && q.v.length === 2 && !q.v[0].b) { g(0, 'LINE'); g(8, L); g(10, f4(q.v[0].x)); g(20, f4(q.v[0].y)); g(30, 0); g(11, f4(q.v[1].x)); g(21, f4(q.v[1].y)); g(31, 0); return; }
      g(0, 'POLYLINE'); g(8, L); g(66, 1); g(10, 0); g(20, 0); g(30, 0); g(70, q.chiuso ? 1 : 0);
      q.v.forEach(p => { g(0, 'VERTEX'); g(8, L); g(10, f4(p.x)); g(20, f4(p.y)); g(30, 0); if (p.b) g(42, String(Math.round(p.b * 1e8) / 1e8)); });
      g(0, 'SEQEND'); g(8, L);
    });
    g(0, 'ENDSEC'); g(0, 'EOF');
    return o.join('\r\n') + '\r\n';
  }

  // ======================= lettura =======================
  function coppie(testo) {
    const R = String(testo || '').split(/\r\n|\n|\r/), out = [];
    for (let i = 0; i + 1 < R.length; i += 2) { const c = parseInt(R[i].trim(), 10); if (!isFinite(c)) { i--; continue; } out.push([c, R[i + 1].trim()]); }
    return out;
  }
  // ----- trasformazioni: [a, b, c, d, e, f] = x' = a x + c y + e, y' = b x + d y + f -----
  const per = (M, N) => [M[0] * N[0] + M[2] * N[1], M[1] * N[0] + M[3] * N[1], M[0] * N[2] + M[2] * N[3], M[1] * N[2] + M[3] * N[3], M[0] * N[4] + M[2] * N[5] + M[4], M[1] * N[4] + M[3] * N[5] + M[5]];
  const punto = (M, x, y) => ({ x: M[0] * x + M[2] * y + M[4], y: M[1] * x + M[3] * y + M[5] });
  /** Scala se la trasformazione tiene i cerchi tondi (negativa se specchia), altrimenti 0. */
  const scala = M => { const det = M[0] * M[3] - M[1] * M[2], k = Math.sqrt(Math.abs(det)), t = 1e-6 * k; return k > 0 && Math.abs(Math.hypot(M[0], M[1]) - k) < t && Math.abs(Math.hypot(M[2], M[3]) - k) < t ? (det < 0 ? -k : k) : 0; };

  // ----- curve in archi tangenti (biarchi) -----
  const TOLC = 0.004;   // mm
  /** Arco da p, tangente t, fino a q: {tratto, r (negativo oltre 180 gradi), c} oppure null se e una retta. */
  function arcoTangente(p, t, q) {
    const wx = q.x - p.x, wy = q.y - p.y, s = t.x * wy - t.y * wx, L2 = wx * wx + wy * wy;
    if (Math.abs(s) * 1e5 < L2) return null;   // raggio oltre 50 metri: retta
    const R = L2 / (2 * s), oltre = t.x * wx + t.y * wy < 0;
    return { tratto: R > 0 ? 'ccw' : 'cw', r: Math.abs(R) * (oltre ? -1 : 1), c: { x: p.x - t.y * R, y: p.y + t.x * R } };
  }
  /** Curva P(t) da t0 a t1 in rette e archi: [{a, b, arco}]. T(t) = direzione (non serve unitaria). */
  function curvaInArchi(P, T, t0, t1, primi) {
    const out = [], uni = v => { const l = Math.hypot(v.x, v.y); return l > 1e-12 ? { x: v.x / l, y: v.y / l } : null; };
    const passo = (a, b, pa, pb, giu) => {
      const w = { x: pb.x - pa.x, y: pb.y - pa.y }, L = Math.hypot(w.x, w.y), Q = []; for (let i = 1; i < 12; i++) Q.push(P(a + (b - a) * i / 12));
      const lungo = Q.reduce((m, q) => Math.max(m, Math.hypot(q.x - pa.x, q.y - pa.y)), L);
      if (lungo < 1e-6) return;
      const fine = giu > 24 || out.length > 4000 || lungo < 0.02, u = L > 1e-9 ? { x: w.x / L, y: w.y / L } : null;
      if (u && (fine || Q.every(q => { const x = q.x - pa.x, y = q.y - pa.y, l = x * u.x + y * u.y; return Math.abs(x * u.y - y * u.x) < TOLC * 0.2 && l > -TOLC && l < L + TOLC; }))) { out.push({ a: pa, b: pb, arco: null }); return; }
      if (fine) return;
      const h = (b - a) * 1e-6, ta = uni(T(a, 1)) || uni({ x: P(a + h).x - pa.x, y: P(a + h).y - pa.y }), tb = uni(T(b, -1)) || uni({ x: pb.x - P(b - h).x, y: pb.y - P(b - h).y });
      if (ta && tb && u && ta.x * tb.x + ta.y * tb.y > 0.7 && ta.x * u.x + ta.y * u.y > 0.7) {
        const tt = 2 * (1 - ta.x * tb.x - ta.y * tb.y), vt = w.x * (ta.x + tb.x) + w.y * (ta.y + tb.y), d = tt < 1e-9 ? L * L / (2 * vt) : (-vt + Math.sqrt(vt * vt + tt * L * L)) / tt;
        const m = { x: (pa.x + pb.x + d * (ta.x - tb.x)) / 2, y: (pa.y + pb.y + d * (ta.y - tb.y)) / 2 };
        const A1 = arcoTangente(pa, ta, m), B = arcoTangente(pb, { x: -tb.x, y: -tb.y }, m), A2 = B && { tratto: B.tratto === 'cw' ? 'ccw' : 'cw', r: B.r, c: B.c };
        const tm = uni({ x: pb.x - tb.x * d - pa.x - ta.x * d, y: pb.y - tb.y * d - pa.y - ta.y * d }) || u;
        const dist = (q, A, p, z) => (A ? Math.abs(Math.hypot(q.x - A.c.x, q.y - A.c.y) - Math.abs(A.r)) : Math.abs((q.x - p.x) * (z.y - p.y) - (q.y - p.y) * (z.x - p.x)) / Math.max(1e-9, Math.hypot(z.x - p.x, z.y - p.y)));
        if (Q.every(q => ((q.x - m.x) * tm.x + (q.y - m.y) * tm.y < 0 ? dist(q, A1, pa, m) : dist(q, A2, m, pb)) < TOLC)) { out.push({ a: pa, b: m, arco: A1 && { tratto: A1.tratto, r: A1.r } }, { a: m, b: pb, arco: A2 && { tratto: A2.tratto, r: A2.r } }); return; }
      }
      const c = (a + b) / 2, pc = P(c); passo(a, c, pa, pc, giu + 1); passo(c, b, pc, pb, giu + 1);
    };
    const n = Math.max(1, primi || 1); let a = t0, pa = P(t0);
    for (let i = 1; i <= n; i++) { const b = i === n ? t1 : t0 + (t1 - t0) * i / n, pb = P(b); passo(a, b, pa, pb, 0); a = b; pa = pb; }
    return out;
  }
  /** Ellisse (o cerchio schiacciato da un blocco): centro, semiassi come vettori, parametri. */
  const ellisseInArchi = (c, u, v, t0, t1) => curvaInArchi(t => ({ x: c.x + u.x * Math.cos(t) + v.x * Math.sin(t), y: c.y + u.y * Math.cos(t) + v.y * Math.sin(t) }), t => ({ x: -u.x * Math.sin(t) + v.x * Math.cos(t), y: -u.y * Math.sin(t) + v.y * Math.cos(t) }), t0, t1, Math.ceil(Math.abs(t1 - t0) / (Math.PI / 2) - 1e-9));
  /** Spline (NURBS) in archi. S = {grado, nodi, punti:[{x,y,w}]}. Si divide dove la curva ha uno spigolo. */
  function splineInArchi(S) {
    const p = S.grado, U = S.nodi, C = S.punti, n = C.length;
    const val = (t, k) => {   // de Boor in coordinate omogenee
      const D = []; for (let j = 0; j <= p; j++) { const q = C[j + k - p]; D.push([q.x * q.w, q.y * q.w, q.w]); }
      for (let r = 1; r <= p; r++) for (let j = p; j >= r; j--) { const i = j + k - p, den = U[i + p - r + 1] - U[i], al = den > 0 ? (t - U[i]) / den : 0; for (let z = 0; z < 3; z++) D[j][z] = (1 - al) * D[j - 1][z] + al * D[j][z]; }
      return { x: D[p][0] / D[p][2], y: D[p][1] / D[p][2] };
    };
    const tratti = []; for (let k = p; k < n; k++) if (U[k + 1] > U[k] + 1e-12) tratti.push(k);
    const out = [];
    for (let i = 0; i < tratti.length;) {
      let j = i; const spigolo = a => tratti[a + 1] - tratti[a] >= p;   // nodo ripetuto quanto il grado: li la direzione puo cambiare
      while (j + 1 < tratti.length && !spigolo(j)) j++;
      const gr = tratti.slice(i, j + 1), a = U[gr[0]], b = U[gr[gr.length - 1] + 1], dove = t => { let l = 0, h = gr.length - 1; while (l < h) { const m = (l + h + 1) >> 1; if (U[gr[m]] <= t) l = m; else h = m - 1; } return gr[l]; };
      const P = t => { t = Math.min(b, Math.max(a, t)); return val(t, dove(t)); }, h = (b - a) * 1e-5;
      const T = t => { const q = P(t - h), z = P(t + h); return { x: z.x - q.x, y: z.y - q.y }; };
      // agli estremi la direzione si prende da un lato solo, un po' piu precisa: curva in tre punti
      const Tl = (t, lato) => { if (t > a + h && t < b - h) return T(t); const s = lato > 0 ? h : -h, q0 = P(t), q1 = P(t + s), q2 = P(t + 2 * s), k = lato > 0 ? 1 : -1; return { x: k * (4 * q1.x - 3 * q0.x - q2.x), y: k * (4 * q1.y - 3 * q0.y - q2.y) }; };
      out.push(...curvaInArchi(P, Tl, a, b, Math.min(400, gr.length))); i = j + 1;
    }
    return out;
  }
  /** Spline data solo con i punti di passaggio: cubica che passa per i punti (parametro = distanza). Ritorna {grado, nodi, punti}. */
  function splinePerPunti(Q, ti, tf) {
    Q = Q.filter((q, i) => !i || Math.hypot(q.x - Q[i - 1].x, q.y - Q[i - 1].y) > 1e-9); const n = Q.length; if (n < 2) return null;
    const t = [0]; for (let i = 1; i < n; i++) t.push(t[i - 1] + Math.hypot(Q[i].x - Q[i - 1].x, Q[i].y - Q[i - 1].y));
    const der = (k, d0, d1) => {   // derivate nei punti (sistema tridiagonale); senza direzione agli estremi la curvatura e zero
      const A = [], B = [], C = [], D = [];
      for (let i = 0; i < n; i++) {
        if (i === 0) { if (d0) { A.push(0); B.push(1); C.push(0); D.push(d0[k]); } else { A.push(0); B.push(2); C.push(1); D.push(3 * (Q[1][k] - Q[0][k]) / (t[1] - t[0])); } }
        else if (i === n - 1) { if (d1) { A.push(0); B.push(1); C.push(0); D.push(d1[k]); } else { A.push(1); B.push(2); C.push(0); D.push(3 * (Q[i][k] - Q[i - 1][k]) / (t[i] - t[i - 1])); } }
        else { const h0 = t[i] - t[i - 1], h1 = t[i + 1] - t[i]; A.push(h1); B.push(2 * (h0 + h1)); C.push(h0); D.push(3 * (h1 * (Q[i][k] - Q[i - 1][k]) / h0 + h0 * (Q[i + 1][k] - Q[i][k]) / h1)); }
      }
      for (let i = 1; i < n; i++) { const m = A[i] / B[i - 1]; B[i] -= m * C[i - 1]; D[i] -= m * D[i - 1]; }
      const X = new Array(n); X[n - 1] = D[n - 1] / B[n - 1]; for (let i = n - 2; i >= 0; i--) X[i] = (D[i] - C[i] * X[i + 1]) / B[i]; return X;
    };
    const u = v => { const l = v ? Math.hypot(v.x, v.y) : 0; return l > 1e-9 ? { x: v.x / l, y: v.y / l } : null; }, X = der('x', u(ti), u(tf)), Y = der('y', u(ti), u(tf)), punti = [Object.assign({ w: 1 }, Q[0])], nodi = [0, 0, 0, 0];
    for (let i = 0; i < n - 1; i++) { const h = (t[i + 1] - t[i]) / 3; punti.push({ x: Q[i].x + X[i] * h, y: Q[i].y + Y[i] * h, w: 1 }, { x: Q[i + 1].x - X[i + 1] * h, y: Q[i + 1].y - Y[i + 1] * h, w: 1 }); if (i < n - 2) { punti.push({ x: Q[i + 1].x, y: Q[i + 1].y, w: 1 }); nodi.push(t[i + 1], t[i + 1], t[i + 1]); } }
    punti.push({ x: Q[n - 1].x, y: Q[n - 1].y, w: 1 }); nodi.push(t[n - 1], t[n - 1], t[n - 1], t[n - 1]);
    return { grado: 3, nodi, punti };
  }

  const UNITA = { 1: [25.4, 'pollici'], 2: [304.8, 'piedi'], 5: [10, 'centimetri'], 6: [1000, 'metri'], 8: [25.4e-6, 'micropollici'], 9: [0.0254, 'millesimi di pollice'], 13: [0.001, 'micron'], 14: [100, 'decimetri'] };
  const MAX_PEZZI = 20000;
  /**
   * Legge un DXF di testo. Ritorna {entita:[...] (formato del CAD, senza id), avvisi:[...], unita, saltati:{TIPO:n}, spenti:[layer]} oppure {errore}.
   * I pezzi con gli estremi uguali (entro 0,01 mm) si uniscono in un solo profilo; un rettangolo con i lati sugli assi diventa rettangolo,
   * un giro chiuso di archi con lo stesso centro diventa cerchio.
   */
  function leggiDXF(testo) {
    testo = String(testo || '').replace(/\\U\+([0-9a-f]{4})/gi, (x, h) => String.fromCharCode(parseInt(h, 16)));   // lettere scritte con il loro numero (\U+00D8)
    if (/^AutoCAD Binary DXF/.test(testo) || !/\bENTITIES\b/.test(testo)) return { errore: 'Non sembra un file DXF di testo (manca la sezione ENTITIES). I DXF binari non si leggono.' };
    const C = coppie(testo), avvisi = [], saltati = {};
    let fattore = 1, unita = 'mm';
    for (let i = 0; i < C.length; i++) if (C[i][0] === 9 && C[i][1] === '$INSUNITS' && C[i + 1] && C[i + 1][0] === 70) { const u = UNITA[Number(C[i + 1][1])]; if (u) { fattore = u[0]; unita = u[1]; } break; }
    let k = 0;
    const n1 = (d, c, def) => (d[c] && d[c][0] !== '' && isFinite(Number(d[c][0]))) ? Number(d[c][0]) : def, nn = v => { const x = Number(v); return isFinite(x) ? x : 0; };
    const leggi = () => {   // un'entita: {tipo, d: liste di valori per codice, vert: vertici della polilinea}
      const e = { tipo: C[k][1].toUpperCase(), d: { ord: [] } }; k++;
      while (k < C.length && C[k][0] !== 0) { (e.d[C[k][0]] = e.d[C[k][0]] || []).push(C[k][1]); e.d.ord.push(C[k]); k++; }
      if (e.tipo === 'POLYLINE') {
        e.vert = [];
        while (k < C.length && C[k][0] === 0 && C[k][1] === 'VERTEX') { const w = leggi(); if (!(n1(w.d, 70, 0) & 16)) e.vert.push({ x: n1(w.d, 10, 0), y: n1(w.d, 20, 0), b: n1(w.d, 42, 0) }); }   // 16: punto di controllo, non sta sulla linea
        if (k < C.length && C[k][0] === 0 && C[k][1] === 'SEQEND') leggi();
      }
      return e;
    };
    const elenco = fine => { const L = []; while (k < C.length && !(C[k][0] === 0 && fine.includes(C[k][1]))) { if (C[k][0] !== 0) { k++; continue; } L.push(leggi()); } return L; };
    // ----- sezioni: layer spenti, blocchi, disegno -----
    const blocchi = new Map(), spenti = new Set(); let grezze = [];
    while (k < C.length) {
      if (!(C[k][0] === 0 && C[k][1] === 'SECTION')) { k++; continue; }
      k++; const nome = C[k] && C[k][0] === 2 ? C[k][1].toUpperCase() : ''; if (nome) k++;
      if (nome === 'TABLES') elenco(['ENDSEC', 'EOF']).forEach(e => { if (e.tipo === 'LAYER' && e.d[2] && ((n1(e.d, 70, 0) & 1) || n1(e.d, 62, 7) < 0)) spenti.add(e.d[2][0]); });
      else if (nome === 'BLOCKS') {
        while (k < C.length && !(C[k][0] === 0 && (C[k][1] === 'ENDSEC' || C[k][1] === 'EOF'))) {
          if (!(C[k][0] === 0 && C[k][1] === 'BLOCK')) { k++; continue; }
          const b = leggi(); blocchi.set(String((b.d[2] || [''])[0]).toUpperCase(), { x: n1(b.d, 10, 0), y: n1(b.d, 20, 0), L: elenco(['ENDBLK', 'ENDSEC', 'EOF']) });
        }
      } else if (nome === 'ENTITIES') grezze = grezze.concat(elenco(['ENDSEC', 'EOF']));
    }
    // il foglio di stampa (cartiglio, viste) non e il pezzo: si legge solo se il disegno vero e vuoto
    const vere = grezze.filter(e => n1(e.d, 67, 0) !== 1); if (vere.length) { if (vere.length < grezze.length) avvisi.push('Elementi del foglio di stampa saltati: ' + (grezze.length - vere.length) + '.'); grezze = vere; }

    // ----- dalle entita del file a pezzi (da unire) e altre (gia pronte), in millimetri -----
    const pezzi = [], altre = [], posto = [], visti = new Set(); let ordine = 0, lavoro = 0, doppi = 0, troppi = false, curve = 0, storti = 0;
    const q2 = x => Math.round(x * 100), nuovo = c => { if (visti.has(c)) { doppi++; return false; } visti.add(c); return true; };
    const ok = p => isFinite(p.x) && isFinite(p.y) && Math.abs(p.x) < 1e7 && Math.abs(p.y) < 1e7;
    /** Una catena di rette e archi: [{a, b, arco}]. poli: linea spezzata del file, che si unisce ad altre solo dove non c'e un bivio. */
    const metti = (sub, layer, poli) => {
      sub = sub.filter(s => ok(s.a) && ok(s.b) && (Math.hypot(s.a.x - s.b.x, s.a.y - s.b.y) > 1e-4 || s.arco && s.arco.r < 0)); if (!sub.length) return;
      const salto = sub.findIndex((s, i) => i && Math.hypot(s.a.x - sub[i - 1].b.x, s.a.y - sub[i - 1].b.y) > 0.005); if (salto > 0) { metti(sub.slice(0, salto), layer, poli); metti(sub.slice(salto), layer, poli); return; }   // curva spezzata: due profili
      const a = sub[0].a, b = sub[sub.length - 1].b, m = sub.length > 1 ? sub[sub.length >> 1].a : medio(sub[0]), e = [q2(a.x) + ',' + q2(a.y), q2(b.x) + ',' + q2(b.y)].sort().join('|');
      if (nuovo('s' + e + '|' + (sub.length > 1 ? sub.length : '') + '|' + q2(m.x) + ',' + q2(m.y))) pezzi.push({ a, b, sub, layer, poli, n: ordine++ });
    };
    const altro = (e, n) => { altre.push(e); posto.push(n === undefined ? ordine++ : n); };   // il posto nel file, per tenere lo stesso ordine
    const cerchio = (c, r, layer, n) => { if (ok(c) && r > 1e-4 && r < 1e7 && nuovo('c' + q2(c.x) + ',' + q2(c.y) + ',' + q2(r))) altro({ tipo: 'cerchio', cx: r3(c.x), cy: r3(c.y), r: r3(r), lav: [], layer }, n); };
    const emetti = (e, M, padre, prof) => {
      if (pezzi.length + altre.length > MAX_PEZZI || ++lavoro > 10 * MAX_PEZZI) { troppi = true; return; }   // lavoro: blocchi che si chiamano a vicenda
      const d = e.d, tipo = e.tipo, L0 = d[8] ? d[8][0] : '0', layer = L0 === '0' && padre ? padre : L0;
      if (n1(d, 60, 0) === 1) return;   // invisibile
      const nz = n1(d, 230, 1), piana = Math.abs(nz) > 0.999;
      // cerchi, archi, polilinee e blocchi stanno nel piano dell'oggetto: visto da sotto la X e al contrario
      const G = ['ARC', 'CIRCLE', 'LWPOLYLINE', 'INSERT'].includes(tipo) || tipo === 'POLYLINE' && !(n1(d, 70, 0) & 8) ? (nz < 0 ? per(M, [-1, 0, 0, 1, 0, 0]) : M) : M;
      if (!piana && ['ARC', 'CIRCLE', 'LWPOLYLINE', 'INSERT', 'ELLIPSE'].includes(tipo)) { storti++; return; }
      const X = (c, x) => n1(d, c, x === undefined ? 0 : x), k = scala(G);
      if (tipo === 'LINE') metti([{ a: punto(M, X(10), X(20)), b: punto(M, X(11), X(21)), arco: null }], layer);
      else if (tipo === 'CIRCLE' || tipo === 'ARC') {
        const r = X(40), a1 = X(50) * Math.PI / 180, sw = tipo === 'CIRCLE' ? 2 * Math.PI : norma((X(51) - X(50)) % 360 * Math.PI / 180) || 2 * Math.PI, pieno = sw > 2 * Math.PI - 1e-9;
        if (!(r > 0) || !isFinite(a1)) return;
        if (k && pieno) { cerchio(punto(G, X(10), X(20)), r * Math.abs(k), layer); return; }
        const su = t => punto(G, X(10) + r * Math.cos(t), X(20) + r * Math.sin(t));
        if (k) { metti([{ a: su(a1), b: su(a1 + sw), arco: { tratto: k > 0 ? 'ccw' : 'cw', r: r * Math.abs(k) * (sw > Math.PI + 1e-9 ? -1 : 1) } }], layer); return; }
        curve++; metti(ellisseInArchi(punto(G, X(10), X(20)), { x: G[0] * r, y: G[1] * r }, { x: G[2] * r, y: G[3] * r }, a1, a1 + sw), layer);
      } else if (tipo === 'ELLIPSE') {
        const ux = X(11), uy = X(21), q = X(40, 1), s = nz < 0 ? -1 : 1, c = punto(M, X(10), X(20)), u = { x: M[0] * ux + M[2] * uy, y: M[1] * ux + M[3] * uy }, vx = -uy * q * s, vy = ux * q * s, v = { x: M[0] * vx + M[2] * vy, y: M[1] * vx + M[3] * vy };
        const t0 = X(41), sw = norma((X(42, 2 * Math.PI) - t0) % (2 * Math.PI)) || 2 * Math.PI, pieno = sw > 2 * Math.PI - 1e-6, lu = Math.hypot(u.x, u.y), lv = Math.hypot(v.x, v.y);
        if (!(lu > 1e-6) || !(lv > 1e-6)) return;
        if (pieno && Math.abs(lu - lv) < 1e-4 && Math.abs(u.x * v.x + u.y * v.y) < 1e-6 * lu * lv) { cerchio(c, lu, layer); return; }
        curve++; metti(ellisseInArchi(c, u, v, t0, t0 + (pieno ? 2 * Math.PI : sw)), layer);
      } else if (tipo === 'SPLINE') {
        const pt = (cx, cy) => { const L = []; let c = null; d.ord.forEach(([co, v]) => { if (co === cx) { c = { x: nn(v), y: 0 }; L.push(c); } else if (co === cy && c) c.y = nn(v); }); return L.map(q => punto(M, q.x, q.y)); };
        const P = pt(10, 20), pesi = (d[41] || []).map(Number), nodi = (d[40] || []).map(Number), g = Math.round(X(71, 3)); let S = null;
        if (P.length > g && g >= 1 && g <= 11 && P.length < 20000) {
          P.forEach((q, i) => { q.w = pesi.length === P.length && pesi[i] > 0 ? pesi[i] : 1; });
          const buoni = nodi.length === P.length + g + 1 && nodi.every((x, i) => isFinite(x) && (!i || x >= nodi[i - 1])) && nodi[P.length] > nodi[g];
          S = { grado: g, punti: P, nodi: buoni ? nodi : Array.from({ length: P.length + g + 1 }, (_, i) => Math.min(P.length - g, Math.max(0, i - g))) };
        } else if (!P.length) { const F = pt(11, 21), dir = (a, b) => (d[a] ? { x: M[0] * X(a) + M[2] * X(b), y: M[1] * X(a) + M[3] * X(b) } : null); if (F.length < 20000) S = splinePerPunti(F, dir(12, 22), dir(13, 23)); }
        if (!S || !S.punti.every(ok)) { saltati.SPLINE = (saltati.SPLINE || 0) + 1; return; }
        curve++; const A = splineInArchi(S); if (X(70) & 1 && A.length && Math.hypot(A[0].a.x - A[A.length - 1].b.x, A[0].a.y - A[A.length - 1].b.y) > 1e-4) A.push({ a: A[A.length - 1].b, b: A[0].a, arco: null }); metti(A, layer);
      } else if (tipo === 'POINT') { const p = punto(M, X(10), X(20)); if (ok(p) && nuovo('p' + q2(p.x) + ',' + q2(p.y))) altro({ tipo: 'punto', x: r3(p.x), y: r3(p.y), lav: [], layer }); }
      else if (tipo === 'LWPOLYLINE' || tipo === 'POLYLINE') {
        if (tipo === 'POLYLINE' && X(70) & 80) { saltati['MESH 3D'] = (saltati['MESH 3D'] || 0) + 1; return; }
        let v = e.vert;
        if (!v) { v = []; let cur = null; d.ord.forEach(([c, x]) => { if (c === 10) { cur = { x: nn(x), y: 0, b: 0 }; v.push(cur); } else if (c === 20 && cur) cur.y = nn(x); else if (c === 42 && cur) cur.b = nn(x); }); }   // il bulge (42) va col vertice che lo precede
        const chiusa = (X(70) & 1) === 1, sub = [];
        for (let i = 0; i < (chiusa ? v.length : v.length - 1); i++) {
          const a = v[i], z = v[(i + 1) % v.length], A = punto(G, a.x, a.y), B = punto(G, z.x, z.y), D = Math.hypot(z.x - a.x, z.y - a.y); if (!(D > 1e-9)) continue;
          if (Math.abs(a.b) < 1e-7) { sub.push({ a: A, b: B, arco: null }); continue; }
          const sw = 4 * Math.atan(Math.abs(a.b)), r = D / (2 * Math.sin(sw / 2));
          if (k) { sub.push({ a: A, b: B, arco: { tratto: (a.b > 0) === (k > 0) ? 'ccw' : 'cw', r: r * Math.abs(k) * (sw > Math.PI + 1e-9 ? -1 : 1) } }); continue; }
          const s = a.b > 0 ? 1 : -1, h = r * Math.cos(sw / 2), cx = (a.x + z.x) / 2 - s * (z.y - a.y) / D * h, cy = (a.y + z.y) / 2 + s * (z.x - a.x) / D * h, t = Math.atan2(a.y - cy, a.x - cx);
          curve++; const E = ellisseInArchi(punto(G, cx, cy), { x: G[0] * r, y: G[1] * r }, { x: G[2] * r, y: G[3] * r }, t, t + s * sw); if (E.length) { E[0].a = A; E[E.length - 1].b = B; } sub.push(...E);
        }
        metti(sub, layer, true);
      } else if (tipo === 'INSERT') {
        const b = blocchi.get(String((d[2] || [''])[0]).toUpperCase()); if (!b || prof > 12) { saltati.INSERT = (saltati.INSERT || 0) + 1; return; }
        const a = X(50) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), sx = X(41, 1) || 1, sy = X(42, 1) || 1, nc = Math.min(1000, Math.max(1, X(70, 1))), nr = Math.min(1000, Math.max(1, X(71, 1)));
        for (let i = 0; i < nr && !troppi; i++) for (let j = 0; j < nc && !troppi; j++) {
          const T = per(per(per(G, [1, 0, 0, 1, X(10), X(20)]), [c, s, -s, c, 0, 0]), [sx, 0, 0, sy, j * X(44) - sx * b.x, i * X(45) - sy * b.y]);
          for (const q of b.L) { if (troppi) break; if (q.tipo === 'ATTDEF') continue; emetti(q, T, layer, prof + 1); }
        }
      } else if (!['VERTEX', 'SEQEND', 'ATTRIB', 'VIEWPORT'].includes(tipo)) saltati[tipo] = (saltati[tipo] || 0) + 1;
    };
    for (const e of grezze) emetti(e, [fattore, 0, 0, fattore, 0, 0], '', 0);
    if (troppi) return { errore: 'Il disegno ha troppi elementi (più di ' + MAX_PEZZI + '): esporta solo il pezzo che serve.' };

    // ----- unione dei pezzi con gli estremi uguali -----
    const TOL = 0.01, cella = x => Math.floor(x / TOL), vicini = (p, q) => Math.hypot(p.x - q.x, p.y - q.y) <= TOL;
    const usato = new Array(pezzi.length).fill(false), perEstremo = new Map();
    const chiusi = pezzi.map(s => vicini(s.a, s.b));
    pezzi.forEach((s, i) => { if (!chiusi[i]) [s.a, s.b].forEach(p => { const c = cella(p.x) + '|' + cella(p.y); if (!perEstremo.has(c)) perEstremo.set(c, []); perEstremo.get(c).push([i, p]); }); });
    /** Un pezzo libero che comincia o finisce li (anche nella cella accanto: due estremi quasi uguali possono stare a cavallo). */
    const cercaVicino = (p, daPoli) => {
      const T = []; for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (const [i, q] of perEstremo.get((cella(p.x) + x) + '|' + (cella(p.y) + y)) || []) if (!usato[i] && vicini(p, q)) T.push([i, Math.hypot(p.x - q.x, p.y - q.y)]);
      if (!T.length || T.length > 1 && (daPoli || T.some(t => pezzi[t[0]].poli))) return -1;
      return T.reduce((m, t) => (t[1] < m[1] - 1e-9 ? t : m))[0];
    };
    const rovescia = s => ({ a: s.b, b: s.a, poli: s.poli, sub: s.sub.slice().reverse().map(q => ({ a: q.b, b: q.a, arco: q.arco ? { tratto: q.arco.tratto === 'ccw' ? 'cw' : 'ccw', r: q.arco.r } : null })) });
    pezzi.forEach((s0, i0) => {
      if (usato[i0]) return;
      usato[i0] = true;
      const catena = [s0];
      if (!chiusi[i0]) for (const avanti of [true, false]) for (;;) {
        const cima = avanti ? catena[catena.length - 1] : catena[0], p = avanti ? cima.b : cima.a; if (catena.length > 1 && vicini(catena[0].a, catena[catena.length - 1].b)) break;
        const j = cercaVicino(p, cima.poli); if (j < 0) break;
        usato[j] = true; const s = pezzi[j];
        if (avanti) catena.push(vicini(s.a, p) ? s : rovescia(s)); else catena.unshift(vicini(s.b, p) ? s : rovescia(s));
      }
      const sub = catena.flatMap(s => s.sub), fine = sub[sub.length - 1].b, chiuso = sub.length >= 2 && vicini(fine, sub[0].a);
      // giro chiuso di archi con lo stesso centro: e un cerchio (molti programmi lo scrivono in due meta)
      if (chiuso && sub.every(q => q.arco && q.arco.tratto === sub[0].arco.tratto && Math.abs(Math.abs(q.arco.r) - Math.abs(sub[0].arco.r)) < 1e-3)) {
        const Ce = sub.map(centroDi), c = Ce[0], giro = sub.reduce((a, q) => a + ampiezza(q), 0);
        if (Ce.every(q => Math.hypot(q.x - c.x, q.y - c.y) < 2e-3) && Math.abs(giro - 2 * Math.PI) < 1e-2) { cerchio(c, Math.abs(sub[0].arco.r), s0.layer, s0.n); return; }
      }
      const punti = [{ x: r3(sub[0].a.x), y: r3(sub[0].a.y) }];
      sub.forEach((q, i) => {
        const p = { x: r3(q.b.x), y: r3(q.b.y) }, u = punti[punti.length - 1];
        if (p.x === u.x && p.y === u.y && !(q.arco && q.arco.r < 0)) return;   // piu corto di un millesimo
        if (q.arco) { p.tratto = q.arco.tratto; p.r = raggioGiusto(q, u, p); }
        if (chiuso && i === sub.length - 1) { if (p.tratto) { punti[0].tratto = p.tratto; punti[0].r = p.r; } } else punti.push(p);
      });
      if (punti.length >= 2) altro({ tipo: 'poli', punti, chiuso, lav: [], layer: s0.layer }, s0.n);
    });
    // ---------- rettangoli ----------
    const entita = altre.map((e, i) => [e, posto[i]]).sort((a, b) => a[1] - b[1]).map(([e]) => {
      if (e.tipo === 'poli' && e.chiuso && e.punti.length === 4 && !e.punti.some(p => p.tratto)) {
        const P = e.punti, ok = [0, 1, 2, 3].every(i => { const a = P[i], b = P[(i + 1) % 4]; return Math.abs(a.x - b.x) < 1e-6 || Math.abs(a.y - b.y) < 1e-6; }) && (Math.abs(P[0].x - P[1].x) < 1e-6) !== (Math.abs(P[1].x - P[2].x) < 1e-6);
        if (ok) { const xs = P.map(p => p.x), ys = P.map(p => p.y); return { tipo: 'rett', x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys), r: 0, lav: [], layer: e.layer }; }
      }
      return e;
    });
    if (!entita.length) return { errore: 'Nel file non ho trovato nulla che si possa leggere (rette, archi, cerchi, punti, polilinee, ellissi, spline, blocchi).' };
    if (storti) saltati['3D'] = storti;
    const sk = Object.keys(saltati);
    if (sk.length) avvisi.push('Non letti: ' + sk.map(t => saltati[t] + ' ' + t).join(', ') + '.');
    if (fattore !== 1) avvisi.push('Il file è in ' + unita + ': convertito in millimetri.');
    if (curve) avvisi.push('Ellissi e spline trasformate in archi, entro 0,005 mm: ' + curve + '.');
    if (doppi) avvisi.push('Elementi doppi, uno sopra l\'altro, tolti: ' + doppi + '.');
    const nasc = [...spenti].filter(l => entita.some(e => e.layer === l));
    if (nasc.length) avvisi.push('Layer spenti nel file, nascosti anche qui: ' + nasc.join(', ') + '.');
    return { entita, avvisi, unita, saltati, spenti: nasc };
  }
  /** Centro di un arco {a, b, arco}. */
  function centroDi(s) {
    const dx = s.b.x - s.a.x, dy = s.b.y - s.a.y, D = Math.hypot(dx, dy), R = Math.abs(s.arco.r), h = Math.sqrt(Math.max(0, R * R - D * D / 4)), v = (s.arco.tratto === 'ccw' ? 1 : -1) * (s.arco.r < 0 ? -1 : 1);
    return { x: (s.a.x + s.b.x) / 2 - v * dy / D * h, y: (s.a.y + s.b.y) / 2 + v * dx / D * h };
  }
  /** Raggio da scrivere tra due punti arrotondati: al millesimo se il centro resta al suo posto, altrimenti piu preciso (archi vicini ai 180 gradi, dove
   *  un millesimo di raggio sposta il centro di centesimi). Negativo oltre 180 gradi. */
  function raggioGiusto(q, u, p) {
    const c = centroDi(q), dx = p.x - u.x, dy = p.y - u.y, D = Math.hypot(dx, dy); if (!(D > 0)) return r3(q.arco.r);
    const v = q.arco.tratto === 'ccw' ? 1 : -1, h = v * ((c.x - (u.x + p.x) / 2) * -dy + (c.y - (u.y + p.y) / 2) * dx) / D, s = h < -1e-6 ? -1 : 1, R0 = r3(Math.abs(q.arco.r));
    const altezza = R => s * Math.sqrt(Math.max(0, R * R - D * D / 4));
    if (R0 >= D / 2 && Math.abs(altezza(R0) - h) < 0.003) return s * R0;
    return s * Math.ceil(Math.max(D / 2, Math.hypot(h, D / 2)) * 1e6 - 1e-3) / 1e6;
  }
  const ampiezza = s => { const a = 2 * Math.asin(Math.min(1, Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y) / (2 * Math.abs(s.arco.r)))); return s.arco.r < 0 ? 2 * Math.PI - a : a; };
  /** Punto a meta di una retta o di un arco. */
  function medio(s) {
    const m = { x: (s.a.x + s.b.x) / 2, y: (s.a.y + s.b.y) / 2 }; if (!s.arco) return m;
    const D = Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y), f = Math.abs(s.arco.r) * (1 - Math.cos(ampiezza(s) / 2)), v = s.arco.tratto === 'ccw' ? 1 : -1; if (!(D > 0)) return m;
    return { x: m.x + v * (s.b.y - s.a.y) / D * f, y: m.y - v * (s.b.x - s.a.x) / D * f };
  }

  const Dxf = { scriviDXF, leggiDXF };
  Object.assign(O, Dxf);
  if (typeof module !== 'undefined' && module.exports) module.exports = O;
})(typeof self !== 'undefined' ? self : this);
