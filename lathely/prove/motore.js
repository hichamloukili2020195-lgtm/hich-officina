// Prove del motore: archi, compensazione, cicli, macro, allarmi; tutte le lezioni e le tabelle.
'use strict';
const assert = require('assert'); const L = require('../app/js/corsi.js');
const g = o => Object.assign({ d: 50, sovr: 0, sporg: 60 }, o), sim = (c, o, u) => L.simula(c, { grezzo: g(o), utensili: u, mdi: true });
const D = (r, z) => 2 * L.raggioA(r.mat, z).e, I = (r, z) => 2 * L.raggioA(r.mat, z).i, vicino = (a, b, t, m) => assert(Math.abs(a - b) <= (t || 0.02), (m || '') + ' ' + a + ' invece di ' + b);
const ha = (r, re) => r.allarmi.some(a => re.test(a.msg)); let n = 0; const prova = (nome, f) => { try { f(); n++; } catch (e) { console.log('KO', nome, e.message); process.exitCode = 1; } };
const S = 'T0202\nG97 S1000 M03\n';
prova('smusso con e senza G42', () => {
  // senza compensazione restano r(2-√2)... sul diametro: 2 r (1 - tan(22,5°)) in Z
  const c = k => S + 'G00 X30. Z2.\nG00 ' + k + 'X26.\nG01 Z0. F0.1\nX30. Z-2.\nZ-20.\nX52.';
  vicino(D(sim(c('G42 '), { d: 31 }), -1), 28, 0.02); const e = D(sim(c(''), { d: 31 }), -1) - 28; vicino(e, 2 * 0.4 * (1 - Math.tan(Math.PI / 8)) * 1, 0.04);
});
prova('sfera con G42', () => { const r = sim(S + 'G00 X40. Z2.\nG00 G42 X0.\nG01 Z0. F0.1\nG03 X20. Z-10. R10.\nG01 Z-20.', { d: 24 }); for (const z of [1, 3, 5, 8]) vicino(D(r, -z), 2 * Math.sqrt(100 - (10 - z) ** 2), 0.02, 'z' + z); });
prova('R e I K uguali', () => { const a = sim(S + 'G00 X24. Z0.\nG01 Z-10. F0.1\nG02 X34. Z-15. R5.', { d: 25 }), b = sim(S + 'G00 X24. Z0.\nG01 Z-10. F0.1\nG02 X34. Z-15. I5. K0.', { d: 25 }); const m = a.ris.mov.at(-1), q = b.ris.mov.at(-1); vicino(m.cx, q.cx, 1e-6); vicino(m.cz, q.cz, 1e-6); });
prova('incrementali', () => { const r = L.esegui('G00 X50. Z2.\nU-10. W-5.', { mdi: true }); assert.equal(r.st.x, 20); assert.equal(r.st.z, -3); });
prova('smusso automatico', () => { const r = sim(S + 'G00 G42 X0. Z2.\nG01 Z0. F0.1\nX30. ,C2.\nZ-20. ,R3.\nX46.\nZ-30.', { d: 46.5 }); vicino(D(r, -1), 28, 0.03); vicino(D(r, -10), 30, 0.01); vicino(D(r, -20 + 3 * (1 - Math.SQRT1_2)), 30 + 6 * (1 - Math.SQRT1_2), 0.08); });
prova('G90 e G94', () => { const r = sim('T0101\nG97 S1000 M3\nG0 X52. Z2.\nG90 X46. Z-20. F0.2\nX42.\nG0 X52. Z2.\nG94 X20. Z-2. F0.2'); vicino(D(r, -10), 42); vicino(D(r, -1), 21.6, 1.7); assert(!r.allarmi.length); });
prova('G92 e filetto', () => { const r = sim(L.CORSO[7].lez[2].c[1].cod, { d: 20 }); assert.equal(r.mat.filetti.length, 1); vicino(r.mat.filetti[0].x * 2, 18.16, 1e-9); });
prova('WHILE', () => { const r = sim('T0101\nG97 S1000 M03\n#1=50.\nWHILE [#1 GT 34.] DO1\n#1=#1-4.\nG00 X#1 Z2.\nG01 Z-25. F0.2\nU1. W1.\nG00 Z2.\nEND1'); vicino(D(r, -10), 34); });
prova('IF GOTO e funzioni', () => { const r = L.esegui('#1=0\nN10 #1=#1+1\nIF [#1 LT 5] GOTO 10\n#2=SQRT[#1*5]+ABS[-2]\n#3=SIN[30]\n#4=2+3*[4-1]', { mdi: true }); assert.equal(r.vars[1], 5); assert.equal(r.vars[2], 7); vicino(r.vars[3], 0.5, 1e-9); assert.equal(r.vars[4], 11); assert(L.esegui('N1 GOTO 1').allarmi.some(a => /non finisce/.test(a.msg))); });
prova('sottoprogrammi', () => { const r = sim(L.CORSO[10].lez[0].c[1].cod, { d: 40 }); for (const z of [-12, -20, -28]) vicino(D(r, z), 32); vicino(D(r, -16.5), 40); });
prova('tempo: 100 mm, F0.25, 800 giri = 30 s', () => { const r = L.esegui('T0101\nG97 S800 M03\nG0 X50. Z0.\nG1 Z-100. F0.25', { mdi: true }); vicino(r.mov.at(-1).dur, 30, 1e-6); });
prova('giri in G96', () => { vicino(L.giri({ sp: 3, sm: 96, s: 180, smax: 2500, limite: 6000 }, 25), 1145.9, 0.1); assert.equal(L.giri({ sp: 3, sm: 96, s: 180, smax: 2500, limite: 6000 }, 0), 2500); });
prova('allarmi', () => {
  assert(ha(sim('T0101\nG97 S1000 M3\nG0 X46. Z2.\nG0 Z-20.'), /rapido G00/)); assert(ha(sim('T0101\nG0 X46. Z2.\nG1 Z-20. F0.2'), /mandrino fermo/)); assert(ha(sim('T0101\nG97 S1000 M3\nG0 X46. Z2.\nG1 Z-20.'), /Manca l'avanzamento/));
  assert(ha(sim('T0101\nG97 S1000 M3\nG0 X30. Z2.\nG1 Z-20. F0.2'), /troppo profonda/)); assert(ha(sim('T0101\nG97 S1000 M3\nG0 X48. Z2.\nG1 Z-70. F0.2'), /ganasce/)); assert(ha(sim('G0 X30. X20.'), /due volte/)); assert(ha(sim('G96 S200 M03'), /senza limite/));
  assert(ha(sim('G0 X50 Z2.'), /senza punto/)); assert(ha(sim(S + 'G1 X30. Z0. F0.1\nG2 X40. Z-20. R3.'), /troppo piccolo/)); assert(ha(sim('T0606\nG97 S1000 M3\nG0 X13. Z2.\nG1 Z-20. F0.1', { foro: 12 }), /non entra/)); assert(ha(sim('G1OO X3.'), /./));
});
prova('avanti e indietro uguale', () => { const c = L.genera(L.SFIDE[6].p), ris = L.esegui(c.codice, { utensili: c.utensili }), o = { grezzo: L.SFIDE[6].p.grezzo, utensili: c.utensili }, a = L.Simulatore(ris, o).tutto(), b = L.Simulatore(ris, o); b.avanti(30, 0.4); b.tutto(); b.avanti(12, 0.7); b.tutto(); for (let i = 0; i < a.mat.n; i++) vicino(a.mat.est[i], b.mat.est[i], 0.012); });
prova('programmi delle lezioni', () => { for (const l of L.LEZIONI) for (const c of l.c) if (c.t === 'prova') { const r = L.simula(c.cod, { grezzo: c.g, mdi: true }), a = r.allarmi; assert(!a.length, l.id + ' ' + JSON.stringify(a)); } });
prova('schede delle lezioni', () => { for (const l of L.LEZIONI) for (const c of l.c) { if (c.t === 'quiz') assert(c.o.length >= 3 && new Set(c.o).size === c.o.length && c.s, l.id + c.d); if (c.t === 'scrivi') { assert(L.rigaUguale(c.sol[0].toLowerCase(), c.sol)); assert(!L.rigaUguale('G05', c.sol)); } if (c.t === 'vai' && /editor/.test(c.a)) assert(L.SFIDE.some(s => c.a.endsWith('/' + s.id))); if (c.t === 'vai' && /macchina\//.test(c.a)) assert(L.GUIDE[c.a.split('/')[1]]); } });
prova('esempi delle tabelle', () => { for (const c of L.CODICI_G) for (const q of L.spiega(c[3].split('\n').at(-1))) assert(!/sconosciuto|undefined/.test(q.d) && !q.err, c[0] + ' ' + q.s + ' ' + q.d); });
prova('programmi rovinati: mai un errore interno', () => { const r = L.caso(7), base = L.SFIDE.map(s => L.genera(s.p).codice), al = 'GXZUWFSTMNRIK0123456789.-[]#=, \n'; for (let i = 0; i < 160; i++) { let s = base[i % base.length].split(''); for (let k = 0; k < 6; k++) { const j = Math.floor(r() * s.length), q = r(); if (q < 0.4) s[j] = al[Math.floor(r() * al.length)]; else if (q < 0.7) s.splice(j, 1); else s.splice(j, 0, al[Math.floor(r() * al.length)]); } const o = L.simula(s.join(''), { grezzo: { d: 60, sovr: 1, sporg: 90 }, h: 0.2 }); for (const m of o.ris.mov) assert(isFinite(m.x1) && isFinite(m.z1) && isFinite(m.dur), 'NaN alla riga ' + m.riga); } });
console.log(n + ' prove del motore, ' + L.LEZIONI.length + ' lezioni, ' + L.LEZIONI.reduce((s, l) => s + l.c.length, 0) + ' schede');
