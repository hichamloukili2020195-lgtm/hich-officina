// Prove della palestra: ogni tema con tanti numeri a caso, risposte ricontrollate a parte; esame; cicli guidati.
'use strict';
const assert = require('assert'); const L = require('../app/js/cicli.js'); let n = 0; const QUANTI = +process.argv[2] || 400;
const prova = (nome, f) => { try { f(); n++; } catch (e) { console.log('KO', nome, e.message); process.exitCode = 1; } };
const tondo = s => !/undefined|NaN|\bnull\b|\[object|Infinity|−0(?![,.\d])/.test(s), buona = c => {
  assert(c.d && c.s, 'vuota'); assert(tondo(JSON.stringify([c.d, c.s, c.o || '', c.sol === undefined ? '' : c.sol, c.cod || ''])), JSON.stringify(c));
  if (c.t === 'quiz') { assert(c.o.length >= 3, 'poche scelte: ' + c.d); assert.equal(new Set(c.o).size, c.o.length); } else if (c.t === 'numero') assert(isFinite(c.sol), c.d); else if (c.t === 'scrivi') assert(L.rigaUguale(c.sol[0], c.sol)); else assert.equal(c.t, 'tocca');
};
for (const t of L.TEMI) prova(t.nome, () => { const tipi = new Set(); for (let i = 1; i <= QUANTI; i++) { const c = L.esercizio(t.id, i); buona(c); tipi.add(c.tipo); assert.equal(c.tema, t.id); } assert.equal(tipi.size, t.fai.length, 'tipi mai usciti'); });
// le risposte ricalcolate leggendo il testo, come farebbe una persona
const numeri = s => (s.replace(/−/g, '-').match(/-?\d+(?:[.,]\d+)?/g) || []).map(x => parseFloat(x.replace(',', '.'))), ogni = (tema, tipo, f) => { let k = 0; for (let i = 1; i < 900; i++) { const c = L.esercizio(tema, i); if (c.tipo === tipo) { f(c, numeri(c.d)); k++; } } assert(k > 20); }, vic = (a, b, t, m) => assert(Math.abs(a - b) <= t, m + ': ' + a + ' e ' + b);
prova('conti ricontrollati', () => {
  ogni('coord', 1, (c, q) => vic(c.sol, -(q[0] + q[1] + q[2]), 1e-9, c.d)); ogni('coord', 2, (c, q) => { const r = L.esegui('G00 X' + q[0] + '. Z' + q[1] + '.\nW' + q[3] + '.', { mdi: true }); vic(c.sol, r.st.z, 1e-9, c.d); }); ogni('coord', 3, (c, q) => { const r = L.esegui('G00 X' + q[0] + '.\nU' + q[2] + '.', { mdi: true }); vic(c.sol, 2 * r.st.x, 1e-9, c.d); });
  ogni('coord', 4, (c, q) => { const r = L.esegui('T0101\nG97 S500 M03\nG00 X' + q[0] + '. Z' + q[1] + '.\nF0.2 ' + c.sol[0], { mdi: true }); vic(r.st.z, q[3], 1e-9, c.d); });
  ogni('passate', 0, (c, q) => vic(c.sol, (q[0] - q[1]) / 2, 1e-9, c.d)); ogni('giri', 0, (c, q) => vic(c.sol, 1000 * q[0] / 3.14159 / q[1], 0.6, c.d)); ogni('giri', 1, (c, q) => vic(c.sol, 3.14159 * q[0] * q[1] / 1000, 0.6, c.d));
  ogni('profili', 1, (c, q) => { const r = L.esegui('T0101\nG97 S500 M03 F0.1\nG00 X' + q[0] + ' Z' + q[1] + '\n' + c.sol[0], { mdi: true }), m = r.mov.at(-1); vic(m.x1 - m.x0, m.z0 - m.z1, 1e-9, c.d); assert(!r.allarmi.some(a => a.tipo === 'err'), JSON.stringify(r.allarmi)); });
  ogni('profili', 3, (c, q) => { const r = L.esegui('T0101\nG97 S500 M03 F0.1\nG00 X' + q[0] + ' Z0.\n' + c.sol[0], { mdi: true }), m = r.mov.at(-1); assert.equal(m.t, 'a'); vic(m.cx, m.x0, 1e-6, 'centro sotto la partenza'); });
  ogni('filetti', 0, (c, q) => vic(c.sol, q[0] - q[1], 1e-9, c.d)); ogni('usura', 0, (c, q) => vic(c.sol, q[0] - q[1], 1e-9, c.d)); ogni('usura', 1, (c, q) => vic(c.sol, q[0] - q[1], 1e-9, c.d)); ogni('usura', 3, (c, q) => vic(c.sol, q[1] - q[0], 1e-9, c.d));
  ogni('tolleranze', 1, (c, q) => vic(c.sol, q[0] + (q[1] + q[2]) / 2, 0.0006, c.d)); ogni('misure', 0, c => { vic(c.sol, c.cal, 1e-9, ''); vic(c.sol * 20, Math.round(c.sol * 20), 1e-6, 'non e un ventesimo'); });
});
prova('serie senza doppioni', () => { for (let s = 1; s < 60; s++) { const v = L.serieEsercizi(L.TEMI[s % L.TEMI.length].id, 10, s * 1000); assert(v.length === 10, L.TEMI[s % L.TEMI.length].id + ' ' + v.length); assert.equal(new Set(v.map(c => c.d + (c.cal || c.mic || '') + (c.o ? c.o[0] : ''))).size, 10); } });
// ogni ciclo guidato: valori di partenza e valori a caso, simulati: nessun allarme e misure giuste
const provaCiclo = (c, v) => { const q = L.scriviCiclo(c, v, true); assert(!q.err, c.id + ' ' + q.err + JSON.stringify(v)); const s = L.simula(q.codice, { grezzo: q.grezzo, utensili: q.utensili, mdi: true }); assert(!s.allarmi.length, c.id + ' ' + JSON.stringify(v) + JSON.stringify(s.allarmi) + '\n' + q.codice); return { D: z => 2 * L.raggioA(s.mat, z).e, I: z => 2 * L.raggioA(s.mat, z).i, mat: s.mat, q }; };
prova('cicli guidati', () => {
  const r = L.caso(5), i = (a, b) => a + Math.floor(r() * (b - a + 1)), C = id => L.CICLI.find(c => c.id === id), con = (id, o) => provaCiclo(C(id), Object.assign(L.valoriCiclo(C(id)), o)); for (const c of L.CICLI) provaCiclo(c, L.valoriCiclo(c));
  for (let k = 0; k < 25; k++) {
    let a = 2 * i(15, 45), d = a - 2 * i(1, 7), l = i(10, 60), s = con('cilindro', { a, d, l, p: i(1, 4) }); vic(s.D(-l / 2), d, 0.02, 'cilindro');
    s = con('faccia', { d: a, z: 0, s: i(1, 4), p: 1 }); vic(s.D(0.5), 0, 0.02, 'faccia');
    const w = [2, 3, 4][i(0, 2)], g = w + i(0, 9), fg = a - 2 * i(1, 4), zg = i(5, 30); s = con('gola', { a, d: fg, z: zg, l: g, w }); vic(s.D(-zg - g / 2), fg, 0.02, 'gola'); vic(s.D(-zg + 0.3), a, 0.02, 'gola: fianco'); vic(s.D(-zg - g - 0.3), a, 0.02, 'gola: fianco');
    const p = [1, 1.5, 2, 2.5, 3][i(0, 4)], e = i(0, 1); s = con('filetto', { t: e ? 'e' : 'i', d: i(24, 50), p, l: i(12, 30), g: 0 }); assert.equal(s.mat.filetti.length, 1); assert.equal(s.mat.filetti[0].int, !e);
    const b = i(16, 30); s = con('interno', { b, d1: b + i(6, 16), l1: i(8, 20), d2: b + i(2, 5), l2: i(5, 15) }); vic(s.I(-4), +/N30 G00 G41 X([\d.]+)/.exec(s.q.codice)[1], 0.03, 'interno');
    const d1 = 2 * i(8, 14), d2 = d1 + 2 * i(3, 8), d3 = r() < 0.5 ? 0 : d2 + 2 * i(3, 6); s = con('gradini', { a: 80, d1, d2, d3, l1: i(8, 25), l2: i(8, 25), l3: i(8, 20) }); vic(s.D(-5), d1, 0.03, 'gradini');
    const f = i(8, 30); s = con('foro', { d: f, l: i(10, 60), q: i(3, 10), f: 0.1 }); vic(s.I(-5), f, 0.01, 'foro'); s = con('tronca', { d: a, l: i(5, 40) }); assert(L.troncato(s.mat) !== null); con('maschio', { d: i(5, 16), p: [0.8, 1, 1.5][i(0, 2)], l: i(8, 25) });
  }
  for (const c of L.CICLI) for (const k of c.campi) if (!k[4]) { const v = L.valoriCiclo(c); v[k[0]] = NaN; const q = L.scriviCiclo(c, v, true); assert(q.err || !/NaN/.test(q.codice), c.id + ' ' + k[0] + ' NaN nel codice'); }
});
prova('rinumera, cerca, inserisci', () => {
  const c = 'O0001 (N10 PROVA)\nG21\nG71 U2. R1.\nG71 P10 Q20 U0.5 W0.1 F0.2\nN10 G00 X20.\nG01 Z-10.\nN20 X52.\nG70 P10 Q20\nIF [#1 GT 3] GOTO 20\nG76 X10. Z-5. P10 Q20 F1.\nM30';
  const r = L.rinumera(c, { passo: 5 }); assert(r.includes('G71 P5 Q10 U') && r.includes('N5 G00') && r.includes('N10 X52.') && r.includes('G70 P5 Q10') && r.includes('GOTO 10') && r.includes('(N10 PROVA)') && r.includes('P10 Q20 F1.'), r);
  const t = L.rinumera(c, { passo: 10, tutti: true }); assert(/^N10 G21$/m.test(t) && /^N30 G71 P40 Q60/m.test(t) && /^N40 G00/m.test(t) && !/^N\d+ O/m.test(t), t);
  assert.equal(L.togliNumeri(t).match(/^N/gm).length, 2); assert.equal(L.maiuscolo('g01 x2. (ciao)'), 'G01 X2. (ciao)');
  const p = L.senzaDoppi('G71 P10 Q20\nN10 G00 X1.\nN20 X5.', c); assert.equal(p, 'G71 P30 Q40\nN30 G00 X1.\nN40 X5.');
  assert.equal(L.trova(c, 'x').length, 3 + 0); assert.equal(L.sostituisci('X10. X10.', 'x10.', 'X12.'), 'X12. X12.'); assert.equal(L.sostituisci('AA', 'a', 'AA'), 'AAAA');
  for (const s of L.SFIDE) { const g = L.genera(s.p), o = { grezzo: s.p.grezzo, utensili: g.utensili }, a = L.simula(g.codice, o), b = L.simula(L.rinumera(g.codice, { passo: 10, tutti: true }), o); assert.equal(a.allarmi.length, b.allarmi.length, s.id); assert(Math.abs(L.raggioA(a.mat, -5).e - L.raggioA(b.mat, -5).e) < 1e-6); const T = L.tempoRif(s.p); assert(T > 1, 'tempo ' + s.id + T); assert.equal(L.stelle(a.allarmi, T, T), 3, s.id); }
});
prova('esame', () => { for (let s = 1; s < 80; s++) { const e = L.esame(s * 31); assert.equal(e.length, L.ESAME.domande); e.forEach(buona); assert.equal(new Set(e.filter(c => c.tema).map(c => c.tema)).size, L.TEMI.length); } });
console.log(n + ' prove della palestra, ' + L.TEMI.length + ' temi, ' + L.TEMI.reduce((s, t) => s + t.fai.length, 0) + ' tipi di esercizio');
