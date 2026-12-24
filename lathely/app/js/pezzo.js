// Lathely - il pezzo: descrizione a tratti, contorno, programma generato e collaudo del pezzo simulato.
// pezzo = {nome, mat, grezzo:{d,sovr,sporg}, tratti:[{t,d,d2,l,sm,rg,rc,fil,r,verso}], foro:{d,l}, interno:[{d,l,sm}], tronca}
// tratti (dalla faccia verso il mandrino): cil (cilindro), cono, arco (verso conv|conc), gola
(function (radice) {
  'use strict';
  const nodo = typeof module !== 'undefined' && module.exports;
  const L = nodo ? require('./motore.js') : radice.L;
  const n3 = v => +(+v).toFixed(3);
  // numero ISO: sempre col punto
  const N = L.iso = v => { let s = (Math.round(v * 1000) / 1000).toFixed(3).replace(/0+$/, ''); if (s === '-0.') s = '0.'; return s; };
  const X = v => 'X' + N(v), Z = v => 'Z' + N(v);

  L.lunghezza = p => p.tratti.reduce((s, t) => s + (+t.l || 0), 0);
  L.lunFiletto = (t) => t.fil ? (t.fil.l || t.l) : 0;

  // contorno esterno (le gole si saltano e si elencano a parte). Punti in DIAMETRO.
  L.contorno = function (p) {
    const T = p.tratti, el = [], gole = [], filetti = [], quote = []; let z = 0, err = '';
    const u = i => T[i], fine = i => u(i).t === 'cono' || u(i).t === 'arco' ? u(i).d2 : u(i).d;
    const base = T.map(t => Object.assign({}, t));
    base.forEach((t, i) => { if (t.t === 'gola') { let a = i - 1; while (a >= 0 && T[a].t === 'gola') a--; let b = i + 1; while (b < T.length && T[b].t === 'gola') b++; const da = a >= 0 ? fine(a) : null, db = b < T.length ? T[b].d : null; t.sup = da !== null ? (db !== null ? Math.min(da, db) : da) : db || t.d; } });
    let cx = 0, cz = 0;
    const lin = (x, zz, o) => { if (Math.abs(x - cx) > 1e-6 || Math.abs(zz - cz) > 1e-6) { el.push(Object.assign({ t: 'l', x0: cx, z0: cz, x, z: zz }, o)); cx = x; cz = zz; } };
    const arc = (x, zz, r, cw, o) => { el.push(Object.assign({ t: 'a', x0: cx, z0: cz, x, z: zz, r, cw }, o)); cx = x; cz = zz; };
    base.forEach((t, i) => {
      const z0 = z, z1 = n3(z - t.l), pre = i ? base[i - 1] : null, dp = pre ? (pre.t === 'gola' ? pre.sup : fine(i - 1)) : 0;
      const ds = t.t === 'gola' ? t.sup : t.d;
      if (!(t.l > 0)) err = err || 'Un tratto ha lunghezza zero';
      if (!(ds >= 0)) err = err || 'Manca un diametro';
      if (i && ds < dp - 1e-6) err = err || 'Il diametro scende verso il mandrino (tratto ' + (i + 1) + '): usa una gola, oppure gira il pezzo';
      if (t.t === 'cil' && !(t.d > 0)) err = err || 'Il cilindro vuole un diametro maggiore di zero';
      const rc = pre && pre.rc || 0;                                 // raccordo interno alla fine del tratto prima
      const sm = t.t === 'gola' ? 0 : t.sm || 0, rg = t.t === 'gola' ? 0 : t.rg || 0, gr = (ds - dp) / 2;
      if (sm || rg) if ((sm || rg) + rc > gr + 1e-6) err = err || 'Smusso o raggio più grande dello spallamento (tratto ' + (i + 1) + ')';
      if ((sm || rg) + (t.rc || 0) > t.l + 1e-6) err = err || 'Smusso e raccordo più lunghi del tratto ' + (i + 1);
      if (i === 0) { cx = ds - 2 * (sm || rg); cz = 0; el.push({ t: 'i', x: cx, z: 0 }); }
      else if (gr > 1e-6) lin(ds - 2 * (sm || rg), z0, { spalla: 1 });
      if (sm) lin(ds, z0 - sm, { i, sm }); else if (rg) arc(ds, z0 - rg, rg, false, { i, rg });
      const nx = base[i + 1], dn = nx ? (nx.t === 'gola' ? nx.sup : nx.d) : 0;
      let rcv = t.rc || 0; if (rcv && nx && (dn - fine(i)) / 2 < rcv - 1e-6) err = err || 'Il raccordo interno del tratto ' + (i + 1) + ' è più grande dello spallamento';
      if (!nx) rcv = 0;
      if (t.t === 'cil' || t.t === 'gola') { lin(ds, z1 + rcv, { i }); if (rcv) arc(ds + 2 * rcv, z1, rcv, true, { i, rc: rcv }); }
      else if (t.t === 'cono') { if (t.d2 < t.d - 1e-6) err = err || 'Il cono si restringe verso il mandrino: gira il pezzo'; lin(t.d2, z1, { i }); }
      else if (t.t === 'arco') {
        if (t.d2 < t.d - 1e-6) err = err || 'L\'arco si restringe verso il mandrino'; const c = Math.hypot((t.d2 - t.d) / 2, t.l);
        if (!(t.r >= c / 2 - 1e-6)) err = err || 'Raggio troppo piccolo nell\'arco: almeno ' + (Math.ceil(c / 2 * 100) / 100);
        else {
          const cw = t.verso === 'conc', q = L.centroDaR(t.d / 2, z0, t.d2 / 2, z1, t.r, cw); arc(t.d2, z1, t.r, cw, { i });
          const g = cw ? [q.cz > z0 + 1e-3 || q.cx < t.d2 / 2 - 1e-3] : [q.cz < z1 - 1e-3 || q.cx > t.d / 2 + 1e-3]; if (g[0]) err = err || 'L\'arco esce dalla forma (rientranza): aumenta il raggio';
        }
      }
      if (t.t === 'gola') { if (!(t.d < t.sup - 1e-6)) err = err || 'Il fondo della gola deve essere più piccolo dei diametri vicini'; gole.push({ z1: z0, z2: z1, d: t.d, sup: t.sup, dopo: Math.max(t.sup, dn || 0), i }); }
      if (t.fil) filetti.push({ z1: z0, z2: n3(z0 - L.lunFiletto(t)), d: t.d, p: t.fil.p, i, gola: nx && nx.t === 'gola' && !(t.fil.l && t.fil.l < t.l) ? nx.l : 0 });
      quote.push({ i, t: t.t, z0, z1, d: ds, d2: fine(i) }); z = z1;
    });
    if (!T.length) err = 'Il pezzo è vuoto: aggiungi un tratto';
    const dmax = Math.max(0, ...base.map((t, i) => Math.max(t.t === 'gola' ? t.sup : t.d || 0, fine(i))));
    if (-z > 380 || dmax > 400) err = err || 'Pezzo troppo grande: al massimo Ø400 e 380 mm di lunghezza';
    if (p.grezzo && dmax > p.grezzo.d + 1e-6) err = err || 'Il pezzo (Ø' + dmax + ') non sta nel grezzo Ø' + p.grezzo.d;
    if (p.grezzo && -z > p.grezzo.sporg - 5) err = err || 'La sporgenza del grezzo è corta: servono almeno ' + (Math.ceil(-z) + 5) + ' mm';
    // interno
    const foro = p.foro && p.foro.d > 0 && p.foro.l > 0 ? p.foro : null, inte = foro ? (p.interno || []).filter(q => q.d > 0 && q.l > 0) : [];
    let zi = 0; inte.forEach((q, i) => { if (q.d <= foro.d + 0.5) err = err || 'La barenatura Ø' + q.d + ' deve essere più grande del foro Ø' + foro.d; if (i && q.d >= inte[i - 1].d) err = err || 'I diametri interni devono scendere verso il fondo'; q = zi -= q.l; });
    if (foro && -zi > foro.l + 1e-6) err = err || 'La barenatura è più profonda del foro';
    if (foro) { const dm = Math.max(foro.d, ...inte.map(q => q.d + 2 * (q.sm || 0))); if (base[0] && dm > base[0].d - 2 * (base[0].sm || base[0].rg || 0) - 1) err = err || 'Il foro è troppo grande per il primo diametro'; }
    return { el, gole, filetti, quote, lun: -z, dmax, foro, inte, err };
  };

  // raggio del disegno (est, int) per ogni cella del materiale
  L.bersaglio = function (p, mat, c) {
    c = c || L.contorno(p); const est = new Float64Array(mat.n), inte = new Float64Array(mat.n), pt = [];
    c.el.forEach(e => { if (e.t === 'i') pt.push([e.z, e.x / 2]); else if (e.t === 'l') pt.push([e.z, e.x / 2]); else { const q = L.centroDaR(e.x0 / 2, e.z0, e.x / 2, e.z, e.r, e.cw); L.spezza({ t: 'a', x0: e.x0 / 2, z0: e.z0, x1: e.x / 2, z1: e.z, cx: q.cx, cz: q.cz, r: e.r, cw: e.cw }).forEach(w => pt.push([w.z, w.x])); } });
    let k = 1;
    for (let i = 0; i < mat.n; i++) {
      const z = mat.zR - i * mat.h; if (z > 1e-6 || z < -c.lun - 1e-6) { est[i] = z > 0 ? 0 : p.grezzo.d / 2; continue; }
      while (k < pt.length - 1 && pt[k][0] > z - 1e-9) k++;
      const a = pt[k - 1], b = pt[k]; est[i] = b ? (Math.abs(a[0] - b[0]) < 1e-9 ? b[1] : a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (a[0] - z) / (a[0] - b[0])))) : a[1];
      for (const g of c.gole) if (z < g.z1 - 1e-6 && z > g.z2 + 1e-6) est[i] = g.d / 2;
      if (c.foro) {
        let r = z > -c.foro.l ? c.foro.d / 2 : Math.max(0, c.foro.d / 2 - (-c.foro.l - z) * Math.tan(59 * Math.PI / 180)), zz = 0;
        for (const q of c.inte) { if (z < zz + 1e-6 && z > zz - q.l) r = Math.max(r, q.d / 2 + Math.max(0, (q.sm || 0) - (zz - z))); zz -= q.l; } inte[i] = r;
      }
    }
    return { est, int: inte };
  };

  /* ---------- collaudo ---------- */
  L.collauda = function (p, mat) {
    const c = L.contorno(p), voci = [], h = mat.h, idx = z => Math.max(0, Math.min(mat.n - 1, Math.round((mat.zR - z) / h)));
    const re = z => mat.est[idx(z)], ri = z => mat.int[idx(z)];
    // le lunghezze si leggono a passi di una cella: una differenza di una cella non e un errore del pezzo
    const voce = (nome, nom, mis, tol, un) => { if (/^(Faccia|Lunghezza)/.test(nome) && Math.abs(mis - nom) <= h + 1e-6) mis = nom; const ok = isFinite(mis) && Math.abs(mis - nom) <= tol + 1e-6; voci.push({ nome, nom, mis, tol, un: un || 'mm', ok }); return ok; };
    // faccia: prima cella con materiale
    let i0 = 0; while (i0 < mat.n && mat.est[i0] <= mat.int[i0] + 1e-6) i0++;
    voce('Faccia Z0', 0, i0 < mat.n ? n3(mat.zR - (i0 - 1) * h) : NaN, 0.1);
    let testim = 0; for (let i = i0; i < Math.min(mat.n, i0 + 4); i++) testim = Math.max(testim, 0);
    c.quote.forEach((q, k) => {
      const t = p.tratti[q.i], m = (q.z0 + q.z1) / 2;
      if (t.t === 'cil') voce('Ø' + t.d, t.d, 2 * re(m - (t.sm || t.rg || 0) / 2 + (t.rc || 0) / 2), 0.05);
      else if (t.t === 'gola') voce('Fondo gola Ø' + t.d, t.d, 2 * re(m), 0.05);
      else if (t.t === 'cono') { voce('Cono a Z' + n3(m), n3((t.d + t.d2) / 2), 2 * re(m), 0.08); }
      else if (t.t === 'arco') { const o = L.centroDaR(t.d / 2, q.z0, t.d2 / 2, q.z1, t.r, t.verso === 'conc'), s = Math.sqrt(Math.max(0, t.r * t.r - (m - o.cz) * (m - o.cz))); voce('Arco R' + t.r + ' a Z' + n3(m), n3(2 * (o.cx + (t.verso === 'conc' ? -s : s))), 2 * re(m), 0.08); }
      if (t.sm) voce('Smusso ' + t.sm + '×45° (tratto ' + (q.i + 1) + ')', n3(t.d - t.sm), 2 * re(q.z0 - t.sm / 2), 0.12);
      if (t.rg) voce('Raggio R' + t.rg + ' (tratto ' + (q.i + 1) + ')', n3(t.d - 2 * t.rg * (1 - Math.SQRT1_2 * 1)), 2 * re(q.z0 - t.rg * (1 - Math.SQRT1_2)), 0.12);
      if (t.rc) voce('Raccordo R' + t.rc + ' (tratto ' + (q.i + 1) + ')', n3(t.d + 2 * t.rc * (1 - Math.SQRT1_2)), 2 * re(q.z1 + t.rc * (1 - Math.SQRT1_2)), 0.12);
      // spallamento: dove il raggio attraversa la meta fra i due diametri
      const s = c.quote[k + 1]; if (s) {
        const a = t.t === 'gola' ? t.d : q.d2, bt = p.tratti[s.i], b = bt.t === 'gola' ? bt.d : s.d;
        if (Math.abs(a - b) > 0.4) { const ta = p.tratti[q.i].rc || 0, tb = bt.sm || bt.rg || 0, lo = a / 2 + (b > a ? ta : 0), hi = b / 2 - (b > a ? tb : 0), med = (lo + hi) / 2; let f = NaN, best = 1e9; for (let i = idx(q.z1 + 3); i <= idx(q.z1 - 3); i++) if ((mat.est[i - 1] - med) * (mat.est[i] - med) <= 0 && mat.est[i - 1] !== mat.est[i]) { const z = mat.zR - (i - 0.5) * h; if (Math.abs(z - q.z1) < best) { best = Math.abs(z - q.z1); f = z; } } voce('Lunghezza ' + N(-q.z1).replace(/\.$/, ''), -q.z1, isNaN(f) ? NaN : Math.round(-f * 20) / 20, 0.1); }
      }
    });
    if (c.foro) {
      const ultimo = c.inte.reduce((s, q) => s + q.l, 0); if (c.foro.l - ultimo > 1) voce('Foro Ø' + c.foro.d, c.foro.d, 2 * ri(-(ultimo + c.foro.l) / 2), 0.05);
      let pr = 0; for (let i = 0; i < mat.n; i++) if (mat.int[i] > c.foro.d / 2 - 0.05 && mat.zR - i * h <= 0) pr = i * h - mat.zR; voce('Profondità foro', c.foro.l, n3(pr), 0.3);
      let z = 0; c.inte.forEach(q => { voce('Interno Ø' + q.d, q.d, 2 * ri(z - ((q.sm || 0) + q.l) / 2), 0.05); z -= q.l; });
    } else { let buco = false; for (let i = idx(0); i < idx(-c.lun); i++) if (mat.int[i] > 0.2) buco = true; if (buco) voci.push({ nome: 'Foro non previsto', nom: 0, mis: NaN, tol: 0, un: '', ok: false }); }
    const f1 = (z1, z2, d, ps, int) => mat.filetti.find(f => f.int === int && Math.abs(f.p - ps) < 0.005 && f.z2 <= z2 + Math.max(ps * 1.2, 1) && f.z1 >= z1 - 0.01 && (int ? f.x * 2 > d - 1.7 * ps : f.x * 2 < d - 0.95 * ps && f.x * 2 > d - 1.5 * ps));
    c.filetti.forEach(f => { const ok = !!f1(f.z1, f.z2, f.d, f.p, false); voci.push({ nome: 'Filetto M' + f.d + '×' + f.p, nom: f.p, mis: ok ? f.p : NaN, tol: 0, un: 'passo', ok }); });
    if (p.maschio) { const ok = !!f1(0, -p.maschio.l, p.maschio.d, p.maschio.p, true); voci.push({ nome: 'Filetto interno M' + p.maschio.d, nom: p.maschio.p, mis: ok ? p.maschio.p : NaN, tol: 0, un: 'passo', ok }); }
    if (p.tronca) { const st = []; for (let i = idx(-c.lun + 0.3); i < mat.n; i++) if (mat.est[i] === 0) st.push(mat.zR - i * h); const ok = st.length > 0; voci.push({ nome: 'Pezzo troncato a ' + N(c.lun).replace(/\.$/, ''), nom: c.lun, mis: ok ? n3(-st[0]) : NaN, tol: 0.1, un: 'mm', ok: ok && Math.abs(-st[0] - c.lun) <= 0.11 }); }
    // profilo intero, con un poco di tolleranza ai bordi degli spallamenti
    const b = L.bersaglio(p, mat, c), w = 3; let peggio = 0, zp = 0;
    for (let i = idx(-0.1); i < idx(-c.lun + 0.15); i++) for (const [a, t] of [[mat.est, b.est], [mat.int, b.int]]) {
      let lo = 1e9, hi = -1e9; for (let j = Math.max(0, i - w); j <= Math.min(mat.n - 1, i + w); j++) { if (mat.zR - j * h > 0 || mat.zR - j * h < -c.lun) continue; lo = Math.min(lo, t[j]); hi = Math.max(hi, t[j]); }
      const e = a[i] < lo ? lo - a[i] : a[i] > hi ? a[i] - hi : 0; if (e > peggio) { peggio = e; zp = mat.zR - i * h; }
    }
    voci.push({ nome: 'Profilo completo', nom: 0, mis: n3(peggio), tol: 0.09, un: 'mm', ok: peggio <= 0.09, dove: peggio > 0.09 ? n3(zp) : null });
    void testim; const giuste = voci.filter(v => v.ok).length;
    return { voci, ok: giuste === voci.length, voto: Math.round(100 * giuste / voci.length) };
  };

  /* ---------- programma dal disegno ---------- */
  L.VC = { acciaio: { nome: 'Acciaio C45', vs: 180, vf: 220, fs: 0.25, ff: 0.1, ap: 2, vh: 25, vg: 100 }, legato: { nome: 'Acciaio legato bonificato', vs: 140, vf: 180, fs: 0.22, ff: 0.1, ap: 1.5, vh: 18, vg: 80 }, inox: { nome: 'Acciaio inox', vs: 120, vf: 160, fs: 0.2, ff: 0.1, ap: 1.5, vh: 12, vg: 70 }, ghisa: { nome: 'Ghisa', vs: 140, vf: 180, fs: 0.3, ff: 0.12, ap: 2, vh: 22, vg: 80 }, alluminio: { nome: 'Alluminio', vs: 350, vf: 500, fs: 0.25, ff: 0.1, ap: 2, vh: 70, vg: 200 }, ottone: { nome: 'Ottone', vs: 250, vf: 320, fs: 0.2, ff: 0.1, ap: 2, vh: 60, vg: 150 } };
  L.altezzaFiletto = p => n3(0.6134 * p);
  L.genera = function (p) {
    const c = L.contorno(p); if (c.err) return { err: c.err };
    const g = p.grezzo, v = L.VC[p.mat] || L.VC.acciaio, ut = L.copiaUtensili(), r = [], gm = 3000, XS = g.d + 2, nota = s => String(s).normalize('NFD').replace(/[^\x20-\x7e]/g, '').toUpperCase();
    const casa = 'G00 X200. Z100.', rpm = (vc, d) => Math.min(gm, Math.round(1000 * vc / Math.PI / Math.max(d, 1) / 10) * 10);
    r.push('O0100 (' + nota(p.nome || 'PEZZO').replace(/[()]/g, '') + ')', 'G21 G40 G80 G99', 'G50 S' + gm);
    r.push('', '(SFACCIATURA E SGROSSATURA)', 'T0101', 'G96 S' + v.vs + ' M03', 'G00 ' + X(XS) + ' Z0. M08', 'G01 X' + (c.foro ? '-1.6' : '-1.6') + ' F' + (v.fs * 0.8).toFixed(2), 'G00 ' + X(XS) + ' Z2.');
    const el = c.el, prof = (n1, n2) => {
      const q = ['N' + n1 + ' G00 G42 ' + X(el[0].x), 'G01 Z0. F' + v.ff]; let px = el[0].x, pz = 0, g0 = 'G01';
      el.slice(1).forEach(e => { const G = e.t === 'l' ? 'G01' : e.cw ? 'G02' : 'G03'; let s = G === g0 && G === 'G01' ? '' : G + ' '; g0 = G; if (Math.abs(e.x - px) > 1e-6) s += X(e.x) + ' '; if (Math.abs(e.z - pz) > 1e-6) s += Z(e.z) + ' '; if (e.t === 'a') s += 'R' + N(e.r); px = e.x; pz = e.z; q.push(s.trim()); });
      if (q[q.length - 1] && Math.abs(px - XS) < 1e-6) return q; q.push('N' + n2 + (g0 === 'G01' ? ' ' : ' G01 ') + X(XS)); return q;
    };
    r.push('G71 U' + N(v.ap) + ' R1.', 'G71 P10 Q20 U0.5 W0.1 F' + v.fs, ...prof(10, 20), casa);
    if (c.foro) {
      const df = c.foro.d; ut[5].d = df; ut[5].nome = 'Punta Ø' + String(df).replace('.', ','); if (df < 16) { ut[6].dmin = Math.max(5, Math.floor(df * 0.8)); ut[7].dmin = ut[6].dmin; }
      r.push('', '(CENTRO E FORO D' + N(df).replace(/\.$/, '') + ')', 'T1212', 'G97 S' + Math.min(2000, rpm(v.vh, 6) * 2) + ' M03', 'G00 X0. Z3.', 'G01 Z-4. F0.08', 'G00 Z5.', casa);
      const pt = df / 2 / Math.tan(59 * Math.PI / 180);
      r.push('T0505', 'G97 S' + rpm(v.vh, df) + ' M03', 'G00 X0. Z3.', 'G83 ' + Z(-(c.foro.l + pt)) + ' Q' + Math.round(Math.min(15, Math.max(2, df * 0.5)) * 1000) + ' F' + (df > 12 ? 0.18 : 0.12), 'G80', casa);
      if (p.maschio) { ut[10] = { tipo: 'maschio', nome: 'Maschio M' + p.maschio.d, d: p.maschio.d, p: p.maschio.p }; r.push('T1010', 'G97 S' + rpm(8, p.maschio.d) + ' M03', 'G00 X0. Z5.', 'G84 ' + Z(-p.maschio.l) + ' F' + p.maschio.p, 'G80', casa); }
      if (c.inte.length) {
        const q = c.inte, x0 = q[0].d + 2 * (q[0].sm || 0), xi = df - 1, w = ['N30 G00 G41 ' + X(x0), 'G01 Z0. F' + v.ff]; let z = 0;
        q.forEach((s, i) => { const sm = s.sm || 0; if (i) w.push(X(s.d + 2 * sm)); if (sm) w.push(X(s.d) + ' ' + Z(z - sm)); z -= s.l; w.push(Z(z)); }); w.push('N40 ' + X(xi));
        r.push('', '(BARENATURA)', 'T0606', 'G96 S' + Math.round(v.vs * 0.8) + ' M03', 'G00 ' + X(xi) + ' Z2.', 'G71 U1. R0.5', 'G71 P30 Q40 U-0.4 W0.1 F' + (v.fs * 0.7).toFixed(2), ...w, 'G70 P30 Q40', 'G40 G00 Z5.', casa);
      }
    }
    r.push('', '(FINITURA)', 'T0202', 'G96 S' + v.vf + ' M03', 'G00 ' + X(XS) + ' Z2.', 'G70 P10 Q20', 'G40 ' + casa);
    if (c.gole.length) {
      r.push('', '(GOLE)', 'T0303', 'G96 S' + v.vg + ' M03');
      let w0 = Math.min(3, ...c.gole.map(q => n3(q.z1 - q.z2))); if (w0 < 3) { ut[3].w = w0; ut[3].nome = 'Gole ' + String(w0).replace('.', ',') + ' mm'; }
      for (const q of c.gole) {
        const lg = n3(q.z1 - q.z2), xa = X(q.dopo + 2); r.push('G00 ' + X(XS) + ' ' + Z(q.z1 - w0), 'G00 ' + xa);
        if (lg <= w0 + 1e-6) r.push('G01 ' + X(q.d) + ' F0.08', 'G04 X0.3', 'G00 ' + xa); else r.push('G75 R0.5', 'G75 ' + X(q.d) + ' ' + Z(q.z2) + ' P2000 Q' + Math.round((w0 - 0.5) * 1000) + ' F0.08'); r.push('G00 ' + X(XS));
      } r.push(casa);
    }
    if (c.filetti.length) {
      r.push('', '(FILETTATURA)', 'T0404');
      for (const f of c.filetti) { const h = L.altezzaFiletto(f.p), ze = f.gola ? f.z2 - Math.min(f.gola / 2, f.p * 1.5) : f.z2, i = f.i, dopo = Math.max(...c.quote.filter(q => q.i <= i).map(q => q.d2)); r.push('G97 S' + Math.min(1500, rpm(v.vs * 0.55, f.d)) + ' M03', 'G00 ' + X(Math.max(f.d, dopo) + 4) + ' ' + Z(f.z1 + (f.z1 < 0 ? Math.min(3 * f.p, 4) : 5)), 'G76 P02' + (f.gola ? '00' : '10') + '60 Q' + Math.round(50 + f.p * 20) + ' R0.03', 'G76 ' + X(n3(f.d - 2 * h)) + ' ' + Z(ze) + ' P' + Math.round(h * 1000) + ' Q' + Math.round(Math.min(350, h * 300)) + ' F' + f.p); }
      r.push(casa);
    }
    if (p.tronca) r.push('', '(TRONCATURA)', 'T0808', 'G50 S1500', 'G96 S' + Math.round(v.vg * 0.8) + ' M03', 'G00 ' + X(XS) + ' ' + Z(-c.lun - 3), 'G01 X0. F0.06', 'G00 ' + X(XS), casa);
    r.push('', 'M09', 'M05', 'M30');
    return { codice: r.join('\n'), utensili: ut, contorno: c };
  };
  if (nodo) module.exports = L;
})(typeof window !== 'undefined' ? window : globalThis);
