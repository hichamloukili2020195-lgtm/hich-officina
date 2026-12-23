// Curve e blocchi dei DXF a caso: ellissi, spline (anche con pesi e per punti), blocchi ruotati, specchiati, schiacciati, uno dentro l'altro.
// Ogni punto della curva vera (calcolata qui con la formula) deve stare sul profilo letto, e viceversa. node prove/curve.js [quanti] [seme]
'use strict';
const O = require('../programmi.js'); ['profilo', 'iso', 'cad', 'dxf'].forEach(f => require('../' + f + '.js'));
let s = (Number(process.argv[3]) || 1) * 7919; const quanti = Number(process.argv[2]) || 3000;
const c = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const tra = (a, b) => a + c() * (b - a), uno = l => l[Math.floor(c() * l.length)], g = (...a) => a.join('\n') + '\n', PI = Math.PI;
const file = (ent, bl) => (bl ? g(0, 'SECTION', 2, 'BLOCKS') + bl + g(0, 'ENDSEC') : '') + g(0, 'SECTION', 2, 'ENTITIES') + ent + g(0, 'ENDSEC', 0, 'EOF');
/** Punti fitti e tratti di una entita letta. */
function tratti(e) {
  const pr = O.profiloCAD(e); if (!pr) throw new Error('senza profilo ' + e.tipo);
  const G = O.costruisciProfilo(pr.punti.map(p => ({ a: p.x, b: p.y, tratto: p.tratto, r: p.r })), pr.chiuso); if (G.errore) throw new Error(G.errore); return G.tratti;
}
const giro = a => { a %= 2 * PI; return a < 0 ? a + 2 * PI : a; };
const angoli = t => { const a = Math.atan2(t.p.b - t.c.b, t.p.a - t.c.a), b = Math.atan2(t.q.b - t.c.b, t.q.a - t.c.a); return { a, sw: giro(t.cw ? a - b : b - a) || 2 * PI }; };
function dist(p, t) {
  const est = Math.min(Math.hypot(p[0] - t.p.a, p[1] - t.p.b), Math.hypot(p[0] - t.q.a, p[1] - t.q.b));
  if (t.tipo === 'A') { const A = angoli(t), z = Math.atan2(p[1] - t.c.b, p[0] - t.c.a); return giro(t.cw ? A.a - z : z - A.a) <= A.sw ? Math.abs(Math.hypot(p[0] - t.c.a, p[1] - t.c.b) - Math.hypot(t.p.a - t.c.a, t.p.b - t.c.b)) : est; }
  const x = t.q.a - t.p.a, y = t.q.b - t.p.b, L = x * x + y * y, u = L ? ((p[0] - t.p.a) * x + (p[1] - t.p.b) * y) / L : 0; return u >= 0 && u <= 1 ? Math.hypot(p[0] - t.p.a - u * x, p[1] - t.p.b - u * y) : est;
}
const lungo = T => T.reduce((m, t) => m + (t.tipo === 'A' ? angoli(t).sw * Math.hypot(t.p.a - t.c.a, t.p.b - t.c.b) : Math.hypot(t.q.a - t.p.a, t.q.b - t.p.b)), 0);
/** Curva di riferimento: de Boor per definizione (Cox), lento ma indipendente dal lettore. */
const base = (i, p, U, t) => (p === 0 ? (t >= U[i] && t < U[i + 1] ? 1 : 0) : (U[i + p] > U[i] ? (t - U[i]) / (U[i + p] - U[i]) * base(i, p - 1, U, t) : 0) + (U[i + p + 1] > U[i + 1] ? (U[i + p + 1] - t) / (U[i + p + 1] - U[i + 1]) * base(i + 1, p - 1, U, t) : 0));
const G = new Map(), segna = (k, d) => { const v = G.get(k) || [0, d]; v[0]++; G.set(k, v); };
let archi = 0, curve = 0, peggio = 0;
function confronta(nome, testo, P, tol) {
  let L; try { L = O.leggiDXF(testo); } catch (e) { return segna(nome + ' ' + e.message, testo); }
  if (L.errore) return segna(nome + ' errore ' + L.errore, testo);
  let T; try { T = L.entita.flatMap(e => (e.tipo === 'cerchio' ? [{ tipo: 'A', c: { a: e.cx, b: e.cy }, p: { a: e.cx + e.r, b: e.cy }, q: { a: e.cx + e.r, b: e.cy }, cw: false }] : tratti(e))); } catch (e) { return segna(nome + ' ' + e.message, testo); }
  const m = P.reduce((m, p) => Math.max(m, T.reduce((q, t) => Math.min(q, dist(p, t)), 1e9)), 0); peggio = Math.max(peggio, m); archi += T.length; curve++;
  if (!(m < tol)) segna(nome + ' lontano dalla curva', m.toFixed(4) + '\n' + testo);
  // stessa lunghezza: niente tratti in piu, niente giri dalla parte sbagliata
  const l1 = P.slice(1).reduce((q, p, i) => q + (P.salti && P.salti.has(i + 1) ? 0 : Math.hypot(p[0] - P[i][0], p[1] - P[i][1])), 0), l2 = lungo(T); if (Math.abs(l1 - l2) > 0.05 + l1 * 0.004) segna(nome + ' lunghezza', l1.toFixed(3) + ' ' + l2.toFixed(3) + '\n' + testo);
}
const N = Number(process.env.PUNTI) || 160;
const ripeti = (U, p) => { const u = U[U.length - 1]; return u > 0 && U.filter(x => x === u).length < p; };   // un nodo ripetuto piu del grado spezza la curva
for (let n = 0; n < quanti; n++) {
  const tipo = uno(['ellisse', 'spline', 'pesi', 'blocco', 'blocco']);
  if (tipo === 'ellisse') {
    const a = tra(1, 80), q = tra(0.08, 1), z = tra(0, 2 * PI), x = tra(-50, 50), y = tra(-50, 50), int = c() < 0.4, t0 = int ? 0 : tra(0, 6), sw = int ? 2 * PI : tra(0.2, 6), nz = c() < 0.3 ? -1 : 1, ux = a * Math.cos(z), uy = a * Math.sin(z), P = [];
    for (let i = 0; i <= N; i++) { const t = t0 + sw * i / N; P.push([x + ux * Math.cos(t) - nz * uy * q * Math.sin(t), y + uy * Math.cos(t) + nz * ux * q * Math.sin(t)]); }
    confronta('ellisse', file(g(0, 'ELLIPSE', 8, '0', 10, x, 20, y, 11, ux, 21, uy, 40, q, 41, t0, 42, t0 + sw, 230, nz)), P, 0.008);
  } else if (tipo === 'spline' || tipo === 'pesi') {
    const p = uno([2, 3, 3, 3, 4]), k = p + 1 + Math.floor(c() * 7), C = [], U = []; let a = tra(0, 6), x = 0, y = 0;
    for (let i = 0; i < k; i++) { C.push([x, y, tipo === 'pesi' ? tra(0.4, 3) : 1]); a += tra(-1.1, 1.1); const l = tra(4, 25); x += l * Math.cos(a); y += l * Math.sin(a); }
    for (let i = 0; i <= p; i++) U.push(0); for (let i = 1; i < k - p; i++) U.push(U[U.length - 1] + (ripeti(U, p) && c() < 0.2 ? 0 : tra(0.3, 2))); const f = U[U.length - 1] + 1; for (let i = 0; i <= p; i++) U.push(f);
    const P = []; for (let i = 0; i <= N; i++) { const t = Math.min(f * i / N, f * (1 - 1e-9)); let X = 0, Y = 0, W = 0; C.forEach((q, j) => { const b = base(j, p, U, t) * q[2]; X += b * q[0]; Y += b * q[1]; W += b; }); P.push([X / W, Y / W]); }
    confronta(tipo, file(g(0, 'SPLINE', 8, '0', 70, 8, 71, p, 72, U.length, 73, k) + U.map(u => g(40, u)).join('') + (tipo === 'pesi' ? C.map(q => g(41, q[2])).join('') : '') + C.map(q => g(10, q[0], 20, q[1], 30, 0)).join('')), P, 0.008);
  } else {
    // un arco e una retta dentro un blocco, dentro un altro, con scale diverse (l'arco diventa un pezzo di ellisse)
    const r = tra(3, 30), a1 = tra(0, 360), sw = tra(15, 340), b = [tra(-9, 9), tra(-9, 9)], T = [0, 1].map(() => ({ x: tra(-60, 60), y: tra(-60, 60), a: uno([0, 90, 180, tra(0, 360)]), sx: uno([1, 1, -1, 2, tra(0.4, 2.5)]), sy: uno([1, 1, -1, tra(0.4, 2.5)]), nz: c() < 0.2 ? -1 : 1 }));
    if (c() < 0.5) T.forEach(t => { t.sy = Math.abs(t.sx) * Math.sign(t.sy); });
    const f = p => { T.forEach((t, i) => { const bx = i === 0 ? b : [0, 0], x = (p[0] - bx[0]) * t.sx, y = (p[1] - bx[1]) * t.sy, w = t.a * PI / 180, X = x * Math.cos(w) - y * Math.sin(w) + t.x, Y = x * Math.sin(w) + y * Math.cos(w) + t.y; p = [t.nz * X, Y]; }); return p; };
    const P = []; for (let i = 0; i <= N; i++) { const w = (a1 + sw * i / N) * PI / 180; P.push(f([5 + r * Math.cos(w), 2 + r * Math.sin(w)])); }
    const fine = (a1 + sw) * PI / 180, L0 = [5 + r * Math.cos(fine), 2 + r * Math.sin(fine)], L1 = [L0[0] + tra(20, 40), L0[1] + tra(40, 60)]; P.push(f(L1));
    const ins = (t, nome) => g(0, 'INSERT', 8, '0', 2, nome, 10, t.x, 20, t.y, 41, t.sx, 42, t.sy, 50, t.a, 230, t.nz), bl = (nome, x, y, e) => g(0, 'BLOCK', 8, '0', 2, nome, 70, 0, 10, x, 20, y) + e + g(0, 'ENDBLK', 8, '0');
    confronta('blocco', file(ins(T[1], 'fuori'), bl('DENTRO', b[0], b[1], g(0, 'ARC', 8, '0', 10, 5, 20, 2, 40, r, 50, a1, 51, a1 + sw, 0, 'LINE', 8, '0', 10, L0[0], 20, L0[1], 11, L1[0], 21, L1[1])) + bl('Fuori', 0, 0, ins(T[0], 'DENTRO'))), P, 0.008);
  }
}
for (const [k, v] of G) console.log('GUASTO x' + v[0], k.slice(0, 200), '\n   ', String(v[1]).replace(/\n/g, ' ').slice(0, 700));
console.log((G.size ? 'FALLITA' : 'OK') + ' curve, ' + quanti + ' casi, ' + (archi / curve).toFixed(1) + ' tratti a curva, distanza massima ' + peggio.toFixed(4) + ' mm'); if (G.size) process.exitCode = 1;
