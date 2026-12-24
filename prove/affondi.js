// Il disco della fresa non deve mai mordere il pezzo finito: tasche con isole vicine alle pareti, canali stretti, contorni con rientranze.
// Per ogni movimento in lavoro si controlla la distanza del centro fresa (raggio vero) da tutte le pareti. node prove/affondi.js [quanti] [seme]
'use strict';
const O = require('../programmi.js'); ['profilo', 'iso', 'spiega', 'materiale', 'post', 'ciclo', 'filetti', 'cad', 'lavoro'].forEach(f => require('../' + f + '.js'));
const quanti = Number(process.argv[2]) || 300; let s = (Number(process.argv[3]) || 1) * 7919;
const c = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const tra = (a, b) => Math.round((a + c() * (b - a)) * 10) / 10, uno = l => l[Math.floor(c() * l.length)], si = p => c() < p, mt = O.MATERIALI.find(m => m.n === 'C40');
const G = new Map(), segna = (k, d, e) => { const g = G.get(k) || { n: 0, es: [] }; g.n++; g.es.push([d, e]); G.set(k, g); }, rif = new Map();
const giro = e => { const p = O.profiloCAD(e), g = O.costruisciProfilo(p.punti.map(q => ({ a: q.x, b: q.y, tratto: q.tratto, r: q.r, raccordo: q.raccordo, smusso: q.smusso })), true); return g.errore ? null : O.polilineaProfilo(g.tratti, 0.1); };
const dist = (P, x, y) => { let m = 1e9, d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j], X = b.a - a.a, Y = b.b - a.b, l = X * X + Y * Y, u = l ? Math.max(0, Math.min(1, ((x - a.a) * X + (y - a.b) * Y) / l)) : 0; m = Math.min(m, Math.hypot(x - a.a - u * X, y - a.b - u * Y)); if ((a.b > y) !== (b.b > y) && x < X * (y - a.b) / Y + a.a) d = !d; } return d ? m : -m; };   // positiva dentro
const stella = (cx, cy, r0, r1, n, rac) => { const P = [], a0 = c() * 6.28; for (let k = 0; k < n; k++) { const a = a0 + (k + (c() - 0.5) * 0.4) * 2 * Math.PI / n, r = tra(r0, r1); P.push({ x: Math.round((cx + r * Math.cos(a)) * 10) / 10, y: Math.round((cy + r * Math.sin(a)) * 10) / 10, raccordo: rac }); } if (si(0.5)) P.reverse(); return P; };
let lento = 0, casoLento = '', fatti = 0, avvisati = 0, peggio = 0;
for (let i = 0; i < quanti; i++) {
  s = ((Number(process.argv[3]) || 1) * 100003 + i * 7919) | 0;
  const tipo = uno(['isole', 'isole', 'tasca', 'esterno', 'cava', 'interno']), d = si(0.6) ? undefined : uno([4, 6, 8, 10, 12]), prof = 3, E = [], lav = o => [Object.assign({ prof }, o, d ? { d } : {})]; let id = 1;
  if (tipo === 'isole') { E.push(si(0.5) ? { id: id++, tipo: 'rett', x0: 0, y0: 0, x1: tra(50, 100), y1: tra(40, 80), r: uno([0, 4, 8]), lav: lav({ op: 'tasca' }) } : { id: id++, tipo: 'poli', chiuso: true, punti: stella(45, 40, 30, 48, 5, uno([0, 4, 8])), lav: lav({ op: 'tasca' }) }); for (let k = 0, n = 1 + Math.floor(c() * 3); k < n; k++) { const x = tra(15, 75), y = tra(15, 60); E.push(si(0.6) ? { id: id++, tipo: 'cerchio', cx: x, cy: y, r: tra(3, 10), lav: [{ op: 'isola' }] } : { id: id++, tipo: 'poli', chiuso: true, punti: stella(x, y, 4, 12, 4, 0), lav: [{ op: 'isola' }] }); } }
  if (tipo === 'tasca' || tipo === 'interno') E.push({ id: 1, tipo: 'poli', chiuso: true, punti: stella(0, 0, 8, 40, 5 + Math.floor(c() * 3), uno([0, 0, 2, 5])), lav: lav(tipo === 'tasca' ? { op: 'tasca' } : { op: 'contorno', lato: 'interno' }) });
  if (tipo === 'esterno') E.push({ id: 1, tipo: 'poli', chiuso: true, punti: stella(0, 0, 10, 45, 6 + Math.floor(c() * 4), uno([0, 0, 1, 3])), lav: lav({ op: 'contorno', lato: 'esterno' }) });
  if (tipo === 'cava') { const l = tra(4, 24), h = tra(8, 30), r = si(0.5) ? Math.min(l / 2 - 0.1, uno([2, 5, 8])) : 0, x = tra(15, 40); E.push({ id: 1, tipo: 'poli', chiuso: true, punti: [{ x: 0, y: 0 }, { x: 80, y: 0 }, { x: 80, y: 50 }, { x: x + l, y: 50 }, { x: x + l, y: 50 - h, raccordo: r }, { x, y: 50 - h, raccordo: r }, { x, y: 50 }, { x: 0, y: 50 }], lav: lav({ op: 'contorno', lato: 'esterno' }) }); }
  const t0 = Date.now();
  const P = O.pianificaCAD({ fz: 12, entita: E }, { mat: mt, tab: [], nmax: 12000 }), L = JSON.stringify(E);
  if (P.errore) { if (process.env.RIF && /da 1 mm/.test(P.errore)) console.log(P.errore, L.slice(0, 500)); const k = P.errore.replace(/[\d.,]+/g, '#'); rif.set(k, (rif.get(k) || 0) + 1); continue; }
  const r = O.gcodeSequenza(P.fasi, { num: 1, nome: 'P' }); if (r.errore) { const k = r.errore.replace(/[\d.,]+/g, '#'); rif.set(k, (rif.get(k) || 0) + 1); continue; }
  if (Date.now() - t0 > lento) { lento = Date.now() - t0; casoLento = L; }
  const giri = E.map(giro); if (giri.some(g => !g)) continue;
  // isole che escono dalla tasca o si toccano tra loro: disegno sbagliato, non si giudica
  if (tipo === 'isole' && giri.slice(1).some((g, k) => g.some(q => dist(giri[0], q.a, q.b) < 0.2 || giri.slice(1).some((h, z) => z !== k && dist(h, q.a, q.b) > -0.2)))) continue;
  const ud = {}; P.fasi.forEach(f => { ud[f.c.t] = f.c.d; }); let S = O.eseguiISO(r.righe.join('\n'), { modo: 'fresa' }).segmenti; if (S.some(q => q.comp)) S = O.centroFresa(S, t => (ud[t] || 0) / 2);
  fatti++; let m = 0, dove = null;
  const libero = (x, y) => (E[0].lav[0].op === 'contorno' && E[0].lav[0].lato === 'esterno' ? -dist(giri[0], x, y) : Math.min(dist(giri[0], x, y), ...giri.slice(1).map(g => -dist(g, x, y))));
  S.forEach(q => { if (!(Math.min(q.z, q.z0) < -0.01)) return; const n = Math.max(1, Math.ceil(Math.hypot(q.x - q.x0, q.y - q.y0) / 0.5)); for (let k = 0; k <= n; k++) { const x = q.x0 + (q.x - q.x0) * k / n, y = q.y0 + (q.y - q.y0) * k / n, z = q.z0 + (q.z - q.z0) * k / n; if (z > -0.01) continue; const e = (ud[q.t] || 0) / 2 - libero(x, y); if (e > m) { m = e; dove = [q, x, y]; } } });
  // niente strisce dimenticate: ogni punto dove la fresa di finitura ci sta deve essere stato coperto dal taglio a fondo
  if (E[0].lav[0].op === 'tasca') {
    const xs = giri[0].map(q => q.a), ys = giri[0].map(q => q.b), dm = Math.min(...Object.values(ud)), F = S.filter(q => q.z < -prof + 0.01 && (q.z0 < -prof + 0.01 || (q.x === q.x0 && q.y === q.y0))), T = new Set(); let persi = 0, es = '';
    F.forEach(q => { const R = (ud[q.t] || 0) / 2 + 0.05, X = q.x - q.x0, Y = q.y - q.y0, l = X * X + Y * Y; for (let gx = Math.ceil(Math.min(q.x, q.x0) - R); gx <= Math.max(q.x, q.x0) + R; gx++) for (let gy = Math.ceil(Math.min(q.y, q.y0) - R); gy <= Math.max(q.y, q.y0) + R; gy++) { const u = l ? Math.max(0, Math.min(1, ((gx - q.x0) * X + (gy - q.y0) * Y) / l)) : 0; if (Math.hypot(gx - q.x0 - u * X, gy - q.y0 - u * Y) <= R) T.add(gx * 10000 + gy); } });
    for (let gx = Math.ceil(Math.min(...xs)); gx <= Math.max(...xs); gx++) for (let gy = Math.ceil(Math.min(...ys)); gy <= Math.max(...ys); gy++) if (!T.has(gx * 10000 + gy) && libero(gx, gy) >= dm / 2 + 0.05) { persi++; es = 'X' + gx + ' Y' + gy; }
    if (persi > 1) segna(tipo + ' resta materiale' + (d ? '' : ' (fresa proposta)'), persi + ' punti ' + es + ' frese ' + Object.values(ud), L);
  }
  const avv = P.note.concat(r.avvisi).some(t => /Attenzione/.test(t)); if (avv) avvisati++;
  peggio = Math.max(peggio, avv ? 0 : m);
  if (m > 0.1 && !avv) segna(tipo + ' morde il pezzo' + (d ? '' : ' (fresa proposta)'), m.toFixed(2) + ' mm a X' + dove[1].toFixed(1) + ' Y' + dove[2].toFixed(1) + ' D' + ud[dove[0].t] + ' ' + r.righe[dove[0].riga], L);
  if (process.env.FALSI && avv && m < 0.02) segna(tipo + ' avviso senza motivo', P.note.concat(r.avvisi).filter(t => /Attenzione/.test(t)).join(' ').slice(0, 200), L);
}
for (const [k, g] of [...G].sort((a, b) => b[1].n - a[1].n)) { console.log('GUASTO x' + g.n, k); g.es.sort((a, b) => a[1].length - b[1].length).slice(0, 2).forEach(e => console.log('    ', e[0], e[1].slice(0, 420))); }
console.log((G.size ? 'FALLITA' : 'OK') + ' affondi, ' + fatti + ' programmi, avvisati ' + avvisati + ', peggio ' + peggio.toFixed(3) + ' mm; il piu lento ' + lento + ' ms; rifiuti ' + [...rif].map(x => x.join(' x')).join(' | ')); if (G.size) process.exitCode = 1;
if (process.env.RIF) console.log(casoLento);
