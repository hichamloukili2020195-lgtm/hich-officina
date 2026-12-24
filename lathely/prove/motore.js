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
prova('G92 e filetto', () => { const r = sim(L.LEZIONI.find(l => l.id === 'l26').c[1].cod, { d: 20 }); assert.equal(r.mat.filetti.length, 1); vicino(r.mat.filetti[0].x * 2, 18.16, 1e-9); });
prova('WHILE', () => { const r = sim('T0101\nG97 S1000 M03\n#1=50.\nWHILE [#1 GT 34.] DO1\n#1=#1-4.\nG00 X#1 Z2.\nG01 Z-25. F0.2\nU1. W1.\nG00 Z2.\nEND1'); vicino(D(r, -10), 34); });
prova('IF GOTO e funzioni', () => { const r = L.esegui('#1=0\nN10 #1=#1+1\nIF [#1 LT 5] GOTO 10\n#2=SQRT[#1*5]+ABS[-2]\n#3=SIN[30]\n#4=2+3*[4-1]', { mdi: true }); assert.equal(r.vars[1], 5); assert.equal(r.vars[2], 7); vicino(r.vars[3], 0.5, 1e-9); assert.equal(r.vars[4], 11); assert(L.esegui('N1 GOTO 1').allarmi.some(a => /non finisce/.test(a.msg))); });
prova('sottoprogrammi', () => { const r = sim(L.LEZIONI.find(l => l.id === 'l33').c[1].cod, { d: 40 }); for (const z of [-12, -20, -28]) vicino(D(r, z), 32); vicino(D(r, -16.5), 40); });
prova('tempo: 100 mm, F0.25, 800 giri = 30 s', () => { const r = L.esegui('T0101\nG97 S800 M03\nG0 X50. Z0.\nG1 Z-100. F0.25', { mdi: true }); vicino(r.mov.at(-1).dur, 30, 1e-6); });
prova('giri in G96', () => { vicino(L.giri({ sp: 3, sm: 96, s: 180, smax: 2500, limite: 6000 }, 25), 1145.9, 0.1); assert.equal(L.giri({ sp: 3, sm: 96, s: 180, smax: 2500, limite: 6000 }, 0), 2500); });
prova('allarmi', () => {
  assert(ha(sim('T0101\nG97 S1000 M3\nG0 X46. Z2.\nG0 Z-20.'), /rapido G00/)); assert(ha(sim('T0101\nG0 X46. Z2.\nG1 Z-20. F0.2'), /mandrino fermo/)); assert(ha(sim('T0101\nG97 S1000 M3\nG0 X46. Z2.\nG1 Z-20.'), /Manca l'avanzamento/));
  assert(ha(sim('T0101\nG97 S1000 M3\nG0 X30. Z2.\nG1 Z-20. F0.2'), /troppo profonda/)); assert(ha(sim('T0101\nG97 S1000 M3\nG0 X48. Z2.\nG1 Z-70. F0.2'), /ganasce/)); assert(ha(sim('G0 X30. X20.'), /due volte/)); assert(ha(sim('G96 S200 M03'), /senza limite/));
  assert(ha(sim('G0 X50 Z2.'), /senza punto/)); assert(ha(sim(S + 'G1 X30. Z0. F0.1\nG2 X40. Z-20. R3.'), /troppo piccolo/)); assert(ha(sim('T0606\nG97 S1000 M3\nG0 X13. Z2.\nG1 Z-20. F0.1', { foro: 12 }), /non entra/)); assert(ha(sim('G1OO X3.'), /./));
});
prova('avanti e indietro uguale', () => { const c = L.genera(L.SFIDE[6].p), ris = L.esegui(c.codice, { utensili: c.utensili }), o = { grezzo: L.SFIDE[6].p.grezzo, utensili: c.utensili }, a = L.Simulatore(ris, o).tutto(), b = L.Simulatore(ris, o); b.avanti(30, 0.4); b.tutto(); b.avanti(12, 0.7); b.tutto(); for (let i = 0; i < a.mat.n; i++) vicino(a.mat.est[i], b.mat.est[i], 0.012); });
prova('mandrino al contrario', () => { assert(ha(sim('T0101\nG97 S1000 M04\nG0 X48. Z2.\nG1 Z-20. F0.2'), /contrario/)); assert(sim('T0909\nG97 S800 M04\nG0 X0. Z3.\nG1 Z-10. F0.1').allarmi.some(a => a.tipo === 'err' && /contrario/.test(a.msg))); });
prova('punta fuori centro in lavoro', () => { assert(sim('T0909\nG97 S800 M03\nG0 X10. Z2.\nG1 Z-10. F0.1').allarmi.some(a => a.tipo === 'err' && /centro/.test(a.msg))); });
prova('punta in G96', () => { assert(ha(sim('T0505\nG50 S2000\nG96 S50 M03\nG0 X0. Z3.\nG83 Z-20. Q5000 F0.1\nG80'), /G96/)); });
prova('maschio in G98: F = passo per giri', () => { const c = F => sim('T1010\nG98 G97 S200 M03\nG0 X0. Z5.\nG84 Z-15. F' + F + '.\nG80', { foro: 8.5 }); assert(!c(300).allarmi.length); assert(ha(c(100), /passo/)); vicino(c(300).ris.mov.filter(m => m.fil && m.t === 'l')[0].dur, 20 / 300 * 60, 0.01); });
prova('filetto conico: R sposta la partenza', () => { const r = sim('T0404\nG97 S1000 M03\nG0 X30. Z5.\nG92 X19. Z-20. R-1.25 F2.', { d: 20 }), m = r.ris.mov.find(m => m.fil && m.t === 'l'); vicino(m.x0, 9.5 - 1.25, 1e-6); const q = sim('T0404\nG97 S1000 M03\nG0 X30. Z5.\nG76 P010060 Q100 R0.03\nG76 X18. Z-20. R-1.25 P1200 Q300 F2.', { d: 20 }).ris.mov.filter(m => m.fil && m.t === 'l'); assert(q.every(m => m.uscita || m.x1 - m.x0 > 1)); });
prova('filetto piu corto dell\'uscita', () => { assert(ha(sim('T0404\nG97 S1000 M03\nG0 X24. Z1.\nG92 X19. Z0.5 F3.', { d: 20 }), /corto/)); });
prova('M99 P torna a una riga scelta', () => { const r = L.esegui('M98 P200\nG00 X10.\nN50 G00 Z3.\nM30\nO0200\nM99 P50', {}); assert.equal(r.st.x, L.CASA.x); assert.equal(r.st.z, 3); assert(!r.allarmi.length); });
prova('virgola al posto del punto', () => { assert(ha(sim('G00 X50,5'), /punto/)); });
prova('N doppio nel profilo', () => { assert(ha(sim('T0101\nG97 S1000 M03\nG0 X52. Z2.\nG71 U2. R1.\nG71 P10 Q20 U0.5 W0.1 F0.2\nN10 G0 X40.\nG1 Z-10. F0.1\nN10 X44.\nN20 X52.'), /N10.*due volte/)); });
prova('verso della compensazione', () => { const c = (t, g, u, o) => ha(sim(t + '\nG97 S1000 M03\nG0 ' + u + '\nG0 ' + g + ' X' + (o ? 21 : 48) + '.\nG1 Z-20. F0.1\nX' + (o ? 19 : 52) + '.', o), /lato sbagliato/); assert(c('T0202', 'G41', 'X52. Z2.')); assert(!c('T0202', 'G42', 'X52. Z2.')); assert(c('T0606', 'G42', 'X19. Z2.', { foro: 20 })); assert(!c('T0606', 'G41', 'X19. Z2.', { foro: 20 })); });
prova('avanzamento troppo alto per il raggio, sosta lunga, giri oltre il massimo, foro nel mandrino', () => { assert(ha(sim('T0202\nG97 S1000 M03\nG0 X49. Z2.\nG1 Z-20. F0.5'), /raggio di punta/)); assert(ha(sim('T0101\nG04 X500.'), /secondi/)); assert(ha(sim('T0101\nG97 S9000 M03'), /massimo/)); assert(ha(sim('T0909\nG97 S800 M03\nG0 X0. Z3.\nG83 Z-120. Q5000 F0.1\nG80'), /mandrino/)); });
prova('i giri si calcolano anche senza aver eseguito nulla', () => { const r = require('child_process').execFileSync(process.execPath, ['-e', "const L=require('" + require('path').join(__dirname, '../app/js/motore.js').replace(/\\/g, '/') + "');console.log(L.giri({sp:3,sm:97,s:500},10))"]); assert.equal(String(r).trim(), '500'); });
prova('R di G90, G92 e G94 vale anche per le passate dopo, finche non arriva un altro G', () => {
  const T = 'T0101\nG97 S800 M03\nG00 X62. Z2.\n', inizi = (c, k) => L.esegui(T + c, {}).mov.filter(m => m.t === 'l' && m[k] !== undefined).map(m => +(k === 'x0' ? 2 * m.x0 : m.z0).toFixed(2));
  assert.deepStrictEqual(inizi('G90 X50. Z-20. R-1. F0.2\nX46.', 'x0').filter((x, i) => i % 2 === 0), [48, 44], 'G90'); assert.deepStrictEqual(inizi('G94 X20. Z-2. R-1. F0.2\nZ-4.', 'z0').filter((x, i) => i % 2 === 0), [-3, -5], 'G94');
  assert.deepStrictEqual(inizi('G90 X50. Z-20. R-1. F0.2\nG90 X46.', 'x0').filter((x, i) => i % 2 === 0), [48, 44], 'G90 ripetuto'); assert.deepStrictEqual(inizi('G90 X50. Z-20. R-1. F0.2\nG00 X62. Z2.\nG90 X46. Z-20.', 'x0').filter((x, i) => i % 2 === 0), [48, 46], 'dopo G00');
  assert(L.simula(T + 'G90 X50. Z-20. F0.2\nG00 X62. Z2.\nG90 X46.', { mdi: true }).allarmi.some(a => /vuole X e Z/.test(a.msg)), 'la Z vecchia non vale dopo G00');
});
require('../app/js/cicli.js');
prova('foglio di lavoro: utensili in ordine, giri, quote e tempo', () => {
  const r = L.esegui('G50 S2500\nT0101\nG96 S180 M03\nG00 X52. Z2.\nG00 X40.\nG01 Z-30. F0.2\nX52.\nG00 X200. Z100.\nT0404\nG97 S800 M03\nG00 X44. Z5.\nG92 X39.2 Z-20. F1.5\nX38.6\nG00 X200. Z100.', {}), l = L.foglioLavoro(r, L.UTENSILI);
  assert.deepStrictEqual(l.map(u => u.n), [1, 4]); assert.deepStrictEqual(l[0].z, [-30, 2]); assert.deepStrictEqual(l[0].x, [40, 52]); assert.deepStrictEqual(l[0].f, [0.2, 0.2]); assert.deepStrictEqual(l[0].s, [Math.round(180000 / Math.PI / 52), Math.round(180000 / Math.PI / 40)]); assert.deepStrictEqual(l[1].s, [800, 800]); assert.deepStrictEqual(l[1].f, [1.5, 1.5]); vicino(l.reduce((a, u) => a + u.tempo, 0), r.tempo, 3);
});
prova('programmi delle lezioni', () => { for (const l of L.LEZIONI) for (const c of l.c) if (c.t === 'prova') { const r = L.simula(c.cod, { grezzo: c.g, mdi: true }), a = r.allarmi; assert(!a.length, l.id + ' ' + JSON.stringify(a)); } });
prova('schede delle lezioni', () => { for (const l of L.LEZIONI) for (const c of l.c) { if (c.t === 'quiz') assert(c.o.length >= 3 && new Set(c.o).size === c.o.length && c.s, l.id + c.d); if (c.t === 'scrivi') { assert(L.rigaUguale(c.sol[0].toLowerCase(), c.sol)); assert(!L.rigaUguale('G05', c.sol)); } if (c.t === 'vai' && /editor/.test(c.a)) assert(L.SFIDE.some(s => c.a.endsWith('/' + s.id))); if (c.t === 'vai' && /macchina\//.test(c.a)) assert(L.GUIDE[c.a.split('/')[1]]); } });
prova('esempi delle tabelle', () => { for (const c of L.CODICI_G) for (const q of L.spiega(c[3].split('\n').at(-1))) assert(!/sconosciuto|undefined/.test(q.d) && !q.err, c[0] + ' ' + q.s + ' ' + q.d); });
prova('programmi rovinati: mai un errore interno', () => { const r = L.caso(7), base = L.SFIDE.map(s => L.genera(s.p).codice), al = 'GXZUWFSTMNRIK0123456789.-[]#=, \n'; for (let i = 0; i < 160; i++) { let s = base[i % base.length].split(''); for (let k = 0; k < 6; k++) { const j = Math.floor(r() * s.length), q = r(); if (q < 0.4) s[j] = al[Math.floor(r() * al.length)]; else if (q < 0.7) s.splice(j, 1); else s.splice(j, 0, al[Math.floor(r() * al.length)]); } const o = L.simula(s.join(''), { grezzo: { d: 60, sovr: 1, sporg: 90 }, h: 0.2 }); for (const m of o.ris.mov) assert(isFinite(m.x1) && isFinite(m.z1) && isFinite(m.dur), 'NaN alla riga ' + m.riga); } });
console.log(n + ' prove del motore, ' + L.LEZIONI.length + ' lezioni, ' + L.LEZIONI.reduce((s, l) => s + l.c.length, 0) + ' schede');
