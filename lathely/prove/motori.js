// Due motori scritti a parte (questo e quello di Hich-Officina) leggono gli stessi programmi: stesso taglio, stesso arrivo, stesso tempo.
// Restano fuori gli smussi con la virgola, che l'altro motore non simula.
// node prove/motori.js [quanti] [seme]
'use strict';
const L = require('../app/js/sfide.js'), O = require('../../programmi.js'); ['profilo', 'iso'].forEach(f => require('../../' + f + '.js'));
const quanti = +process.argv[2] || 400, r0 = L.caso(+process.argv[3] || 1), tra = (a, b, p) => { p = p || 1; return Math.round((a + r0() * (b - a)) / p) * p; }, uno = l => l[Math.floor(r0() * l.length)], n = x => { const s = String(+x.toFixed(3)); return s.includes('.') ? s : s + '.'; };
const PASSO = 0.25, guasti = new Map(); let fatti = 0;
function profilo(P) { const M = new Map(); for (const [a, b] of P) { const k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.02)); for (let i = 0; i <= k; i++) { const x = a[0] + (b[0] - a[0]) * i / k, z = Math.round((a[1] + (b[1] - a[1]) * i / k) / PASSO), q = M.get(z); if (!q) M.set(z, [x, x]); else { if (x < q[0]) q[0] = x; if (x > q[1]) q[1] = x; } } } return M; }
function mio(t) {
  const r = L.esegui(t, { grezzo: { d: 60, sovr: 1, sporg: 100 } }), P = []; for (const m of r.mov) { if (m.t === 'l') P.push([[2 * m.x0, m.z0], [2 * m.x1, m.z1]]); else if (m.t === 'a') { let p = [m.x0, m.z0]; for (let i = 1; i <= 60; i++) { const w = L.punto(m, i / 60), q = [w.x, w.z]; P.push([[2 * p[0], p[1]], [2 * q[0], q[1]]]); p = q; } } }
  const f = r.mov[r.mov.length - 1] || {}; return { P, all: r.allarmi, tempo: r.tempo, x: 2 * f.x1, z: f.z1, r };
}
function suo(t) { const r = O.eseguiISO(t, { modo: 'tornio' }), S = r.segmenti, f = S[S.length - 1] || {}; return { P: S.filter(s => !s.rapido).map(s => [[s.x0, s.z0], [s.x, s.z]]), all: r.segnalazioni, tempo: r.tempo * 60, x: f.x, z: f.z, err: r.errore }; }
function confronta(tipo, t) {
  let a, b; try { a = mio(t); } catch (e) { return segna(tipo, 'CADE ' + e.message, t); } b = suo(t); fatti++;
  if (b.err) return segna(tipo, 'altro motore: ' + JSON.stringify(b.err), t); if (a.all.some(x => x.tipo === 'err')) return segna(tipo, 'allarme ' + a.all.find(x => x.tipo === 'err').msg, t);
  if (Math.abs(a.x - b.x) > 0.01 || Math.abs(a.z - b.z) > 0.01) segna(tipo, 'arrivo', t, [a.x, a.z, b.x, b.z]);
  // si guarda il lato che resta sul pezzo; una cella prima o dopo vale lo stesso (pareti)
  const A = profilo(a.P), B = profilo(b.P), lato = /int$/.test(tipo) ? 1 : 0, FIL = /g92|g76/.test(tipo), fine = Math.min(...b.P.map(q => q[1][1]));   // l'uscita in diagonale dal filetto la disegna solo questo motore
  let peggio = 0, dove = null;
  for (const [P, Q, chi] of [[A, B, 'solo Lathely'], [B, A, 'solo l\'altro']]) for (const [z, p] of P) { if (z * PASSO > -0.5 || FIL && z * PASSO < fine + 2.5) continue; const v = [z - 1, z, z + 1].map(k => Q.get(k)).filter(Boolean).map(q => q[lato]), x = p[lato], d = !v.length ? 99 : Math.max(0, Math.min(...v) - x, x - Math.max(...v)); if (d > 0.12 && d > peggio) { peggio = d; dove = [z * PASSO, chi, x].concat(v); } }
  if (peggio) segna(tipo, 'taglio diverso', t, [+peggio.toFixed(3)].concat(dove));}
function segna(tipo, che, t, d) { const k = tipo + ': ' + che, g = guasti.get(k) || { n: 0, t, d }; g.n++; if (t.length < g.t.length) { g.t = t; g.d = d; } guasti.set(k, g); }
const TESTA = 'T0101\nG97 S1000 M03\n', FINE = '\nG00 X100. Z50.\nM30';
/** Contorno a caso, monotono: righe e punti */
function contorno(int, cic) { let d = int ? tra(40, 52) : tra(8, 26), z = 0; const s = int ? -1 : 1, R = ['G00 X' + n(d) , 'G01 Z0. F0.1']; for (let i = 0; i < tra(1, 4); i++) { const l = tra(4, 14); z -= l; R.push('G01 Z' + n(z)); const s2 = tra(2, 5), k = uno(['sp', 'cono', 'r', 'ik', 'inc']); d += s * 2 * s2; if (int ? d < 12 : d > 58) { d -= s * 2 * s2; continue; } if (k === 'sp') R.push('X' + n(d)); else if (k === 'cono') { z -= s2 * 2; R.push('X' + n(d) + ' Z' + n(z)); } else if (k === 'inc') { z -= s2; R.push('U' + n(s * 2 * s2) + ' W-' + n(s2)); } else { z -= s2; const c = uno([2, 3]); R.push('G0' + c + ' X' + n(d) + ' Z' + n(z) + (k === 'r' ? ' R' + n(s2) : (c === 2) === !int || false ? ' I' + n(s * s2) + ' K0.' : ' I0. K-' + n(s2))); } } R.push('G01 Z' + n(z - tra(3, 8))); return R; }
const TIPI = {
  profilo: () => TESTA + 'G00 X62. Z2.\n' + contorno().join('\n') + '\nG00 X64.' + FINE,
  g71: () => TESTA + 'G00 X62. Z2.\nG71 U' + uno(['1.5', '2.', '3.']) + ' R1.\nG71 P10 Q20 U' + uno(['0.4', '0.', '1.']) + ' W' + uno(['0.', '0.1']) + ' F0.2\n' + contorno(false, true).map((r, i, a) => (i ? i === a.length - 1 ? 'N20 ' : '' : 'N10 ') + r).join('\n') + '\nG70 P10 Q20' + FINE,
  g71int: () => 'T0404\nG97 S1000 M03\nG00 X10. Z2.\nG71 U1. R0.5\nG71 P10 Q20 U-0.4 W0.1 F0.2\n' + contorno(true, true).map((r, i, a) => (i ? i === a.length - 1 ? 'N20 ' : '' : 'N10 ') + r).join('\n') + '\nG70 P10 Q20\nG00 X8.\nZ5.' + FINE,
  g72: () => { const d = tra(10, 30), z = tra(5, 15); return TESTA + 'G00 X62. Z2.\nG72 W2. R1.\nG72 P10 Q20 U0.4 W0.1 F0.2\nN10 G00 Z-' + n(z) + '\nG01 X' + n(d + 10) + ' F0.1\nX' + n(d) + ' Z-' + n(z / 2) + '\nN20 Z0.\nG70 P10 Q20' + FINE; },
  g73: () => TESTA + 'G00 X70. Z5.\nG73 U6. W2. R4\nG73 P10 Q20 U0.4 W0.1 F0.2\n' + contorno(false, true).map((r, i, a) => (i ? i === a.length - 1 ? 'N20 ' : '' : 'N10 ') + r).join('\n') + '\nG70 P10 Q20' + FINE,
  g90: () => TESTA + 'G00 X62. Z2.\nG90 X' + n(tra(50, 56)) + ' Z-' + n(tra(10, 30)) + (r0() < 0.4 ? ' R-' + n(tra(1, 3)) : '') + ' F0.2\nX48.\nX' + n(tra(40, 46)) + FINE,
  g94: () => TESTA + 'G00 X62. Z2.\nG94 X' + n(tra(10, 30)) + ' Z-1.' + (r0() < 0.4 ? ' R-' + n(tra(1, 3)) : '') + ' F0.2\nZ-2.\nZ-3.5' + FINE,
  g92: () => 'T0303\nG97 S500 M03\nG00 X34. Z4.\nG92 X29.2 Z-' + n(tra(10, 25)) + ' F' + uno(['1.5', '2.']) + '\nX28.6\nX28.2' + FINE,
  g76: () => 'T0303\nG97 S500 M03\nG00 X34. Z4.\nG76 P0' + tra(1, 3) + '0060 Q100 R0.05\nG76 X27.55 Z-' + n(tra(10, 25)) + ' P1227 Q' + uno([200, 350]) + ' F2.' + FINE,
  g75: () => 'T0505\nG97 S800 M03\nG00 X42. Z-' + n(tra(8, 20)) + '\nG75 R0.5\nG75 X' + n(tra(24, 34)) + ' Z-' + n(tra(24, 35)) + ' P2000 Q' + uno([2000, 2500]) + ' F0.08' + FINE,
  g74: () => 'T0606\nG97 S800 M03\nG00 X0. Z3.\nG74 R1.\nG74 Z-' + n(tra(15, 45)) + ' Q' + uno([4000, 7000]) + ' F0.1' + FINE,
  g83: () => 'T0505\nG97 S400 M03\nG00 X0. Z' + uno(['3.', '5.']) + '\nG83 Z-' + n(tra(12, 60)) + uno(['', ' R-2.', ' R-1.5']) + uno([' Q8000', ' Q5500', '']) + ' F0.18' + uno(['', '\nZ-65.']) + '\nG80' + FINE,
  g32: () => 'T0303\nG97 S500 M03\nG00 X29. Z4.\nG32 Z-20. F2.\nG00 X34.\nZ4.\nX28.\nG32 X30. Z-20. F2.\nG00 X40.' + FINE,
  sotto: () => TESTA + 'G00 X62. Z2.\nM98 P' + '200 L3' + '\nG00 X100. Z50.\nM30\nO0200\nG00 U-6.\nG01 Z-20. F0.2\nG00 U1.\nZ2.\nM99',
  macro: () => TESTA + '#1=' + tra(30, 50) + '\n#2=' + tra(5, 25) + '\n#3=0\nG00 X62. Z2.\nWHILE [#3 LT 3] DO1\nG00 X[#1-#3*4.]\nG01 Z-[#2-#3] F0.2\nG00 U2.\nZ2.\n#3=#3+1\nEND1\nIF [#1 GT 40] GOTO 50\nG00 X20.\nG01 Z-3.\nN50 G00 X70.' + FINE,
  giri: () => 'G50 S' + uno([1500, 3000]) + '\nT0101\nG96 S' + tra(120, 250) + ' M03\nG00 X' + n(tra(20, 60)) + ' Z2.\nG01 Z-' + n(tra(10, 40)) + ' F0.2\nX62.\nG98 G01 X50. F150.\nG04 X1.5\nG99' + FINE
};
const solo = process.env.SOLO; if (solo !== 'pezzo') for (let i = 0; i < quanti; i++) { const k = solo || Object.keys(TIPI)[i % Object.keys(TIPI).length]; confronta(k, TIPI[k]()); }
if (!solo || solo === 'pezzo') for (let i = 1; i <= quanti / 4; i++) { const p = L.pezzoACaso(5000 + i), g = L.genera(p); if (!g.err) confronta('pezzo', g.codice.replace(/G4[12] /g, '')); }
for (const [k, g] of [...guasti].sort((a, b) => b[1].n - a[1].n)) console.log(g.n + ' × ' + k + ' ' + JSON.stringify(g.d || '') + (process.env.VEDI ? '\n' + g.t + '\n' : ''));
console.log(guasti.size ? guasti.size + ' differenze su ' + fatti : fatti + ' programmi: i due motori sono d\'accordo'); process.exit(guasti.size ? 1 : 0);
