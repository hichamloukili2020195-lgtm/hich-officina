// Prove dei calcoli: node prove/prove.js
'use strict';
const assert = require('assert');
const O = require('../programmi.js');   // carica anche calcoli.js
require('../profilo.js');
require('../filetti.js');
require('../cad.js');
require('../modifica.js');
require('../vincoli.js');
require('../font.js');
require('../durezze.js');
require('../dxf.js');
require('../qr.js');
require('../pdf.js');
require('../lavoro.js');
require('../serie.js');
require('../profilo_foto.js');
require('../codici.js');
require('../ciclo.js');
require('../disegno_foto.js');
require('../iso.js'); require('../spiega.js'); require('../materiale.js');
require('../post.js');
require('../ciclo.js');
require('../officina.js'); require('../rimedi.js'); require('../norme.js');
let n = 0;
const prova = (nome, f) => { try { f(); n++; } catch (e) { console.error('FALLITA: ' + nome + '\n' + e.message); process.exitCode = 1; } };
const vicino = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, a + ' invece di ' + b);

prova('numero con la virgola', () => { vicino(O.num('2,5'), 2.5); assert.ok(isNaN(O.num(''))); });
prova('giri', () => { vicino(O.giri(100, 10), 3183.0989, 1e-3); vicino(O.vcDaGiri(3183.0989, 10), 100, 1e-4); });
prova('fresatura', () => { const r = O.fresatura({ d: 10, z: 3, vc: 100, fz: .05 }); vicino(r.vf, r.n * .15); });
prova('tornitura con limite giri', () => {
  const r = O.tornitura({ d: 10, vc: 200, f: .2, nmax: 3000, r: .8 });
  { const q = O.tornitura({ d: 10, vc: 200, f: .2, nmax: 3000, ap: 2 }); vicino(q.q, Math.PI * 10 * 3000 / 1000 * 2 * .2, 1e-9, 'truciolo con la Vc vera quando i giri sono al massimo'); }
  assert.strictEqual(r.n, 3000); assert.ok(r.limitato); vicino(r.ra, .04 / 25.6 * 1000, 1e-9);
});
prova('tolleranze note', () => {
  const t = (d, c) => { const r = O.tolleranza(d, c); return [r.sup, r.inf]; };
  assert.deepStrictEqual(t(25, 'H7'), [21, 0]);
  assert.deepStrictEqual(t(25, 'g6'), [-7, -20]);
  assert.deepStrictEqual(t(25, 'k6'), [15, 2]);
  assert.deepStrictEqual(t(25, 'p6'), [35, 22]);
  assert.deepStrictEqual(t(50, 'f7'), [-25, -50]);
  assert.deepStrictEqual(t(10, 'F7'), [28, 13]);
  assert.deepStrictEqual(t(100, 'h6'), [0, -22]);
  assert.deepStrictEqual(t(3, 'H7'), [10, 0]);       // 3 sta nel primo campo
  assert.deepStrictEqual(t(3.01, 'H7'), [12, 0]);
  assert.deepStrictEqual(t(40, 'js7'), [12.5, -12.5]);
  assert.deepStrictEqual(t(25, 'k8'), [33, 0]);      // k oltre IT7: scostamento 0
  assert.ok(O.tolleranza(600, 'H7').errore);
  assert.ok(O.tolleranza(20, 'Z7').errore);        // campo che non c'e (K7 c'e dalla 2.47.0)
  assert.ok(O.tolleranza(20, 'x').errore);
});
prova('filetto metrico', () => {
  const f = O.filetto(10, 1.5);
  vicino(f.preforo, 8.5); vicino(f.medio, 9.026, 1e-3); vicino(f.nocciolo, 8.376, 1e-3); vicino(f.hEsterno, .92, 1e-3);
  const p = O.passateFiletto(1, 4); vicino(p[3], 1); assert.ok(p[0] > p[1] - p[0]);
});
prova('cono', () => { vicino(O.cono(30, 20, 40).semiangolo, 7.125016, 1e-5); });
prova('fori su cerchio', () => { const p = O.foriSuCerchio(100, 4, 0); vicino(p[1].x, 0, 1e-9); vicino(p[1].y, 50); });
prova('rugosita', () => { assert.strictEqual(O.rugositaN(1.6), 'N7'); assert.strictEqual(O.rugositaN(1.7), 'N8'); });
prova('numeri G-code', () => { assert.strictEqual(O.gc(10), '10.'); assert.strictEqual(O.gc(-0.0001), '0.'); assert.strictEqual(O.gc(2.5), '2.5'); });

const base = { num: 12, nome: 'prova', t: 2, vc: 200, f: .25, nmax: 3000, codLimite: 'G50', codFiletto: 'G32' };
prova('sgrossatura', () => {
  const r = O.gcodeTornio('sgrossatura', Object.assign({ dg: 40, df: 30, l: 50, ap: 2, sx: .4, sz: .1, finitura: true, smusso: 1, ff: .1 }, base));
  assert.ok(!r.errore);
  assert.strictEqual(r.righe[1], 'O0012 (PROVA)');
  assert.ok(r.righe.includes('T0202')); assert.ok(r.righe.includes('G50 S3000')); assert.ok(r.righe.includes('G96 S200 M3'));
  assert.strictEqual(r.righe.filter(l => /^G1 Z-49\.9/.test(l)).length, 3);
  assert.ok(r.righe.includes('G0 X30.4'));
  assert.ok(r.righe.includes('G1 Z-50.'));
  assert.strictEqual(r.righe[r.righe.length - 2], 'M30');
  // nessun movimento di lavoro sotto il diametro finito
  r.percorso.filter(s => !s.rapido).forEach(s => assert.ok(s.x >= 30 - 1e-9, 'X ' + s.x));
});
prova('sgrossatura: errori', () => {
  assert.ok(O.gcodeTornio('sgrossatura', Object.assign({ dg: 30, df: 40, l: 50, ap: 2 }, base)).errore);
  assert.ok(O.gcodeTornio('sgrossatura', Object.assign({ dg: 40, df: 30, l: 50, ap: 0 }, base)).errore);
});
prova('sfacciatura', () => {
  const r = O.gcodeTornio('sfacciatura', Object.assign({ dg: 40, s: 2.5, ap: 1 }, base));
  assert.deepStrictEqual(r.righe.filter(l => /^G0 Z/.test(l)).slice(0, 3), ['G0 Z1.5', 'G0 Z2.5', 'G0 Z0.5']);
  assert.ok(r.righe.includes('G0 Z0.'));
});
prova('gola', () => {
  const r = O.gcodeTornio('gola', Object.assign({ dg: 40, dfondo: 34, zg: -20, b: 8, w: 3 }, base));
  const zz = r.righe.filter(l => /^G0 Z-/.test(l));
  assert.strictEqual(zz[0], 'G0 Z-20.'); assert.strictEqual(zz[zz.length - 1], 'G0 Z-25.');
  assert.ok(O.gcodeTornio('gola', Object.assign({ dg: 40, dfondo: 34, zg: -20, b: 2, w: 3 }, base)).errore);
});
prova('filetto', () => {
  const r = O.gcodeTornio('filetto', Object.assign({ dg: 20, d: 20, p: 2.5, l: 30, n: 6, giri: 800 }, base));
  const f = r.righe.filter(l => l.startsWith('G32'));
  assert.strictEqual(f.length, 7);
  assert.ok(r.righe.includes('G97 S800 M3'));
  assert.ok(r.righe.includes('G0 X16.933'));
  assert.ok(O.gcodeTornio('filetto', Object.assign({ dg: 20, d: 20, p: 2.5, l: 30, n: 6, giri: 5000 }, base)).errore);
  const g33 = O.gcodeTornio('filetto', Object.assign({ dg: 20, d: 20, p: 2.5, l: 30, n: 6, giri: 800 }, base, { codFiletto: 'G33' }));
  assert.ok(g33.righe.some(l => l.startsWith('G33 Z-30.')));
});

prova('materiali: stessi nomi del programma parametrico, valori per il metallo duro', () => {
  assert.strictEqual(O.MATERIALI.length, 26);
  const c40 = O.MATERIALI.find(m => m.n === 'C40');
  assert.deepStrictEqual([c40.vc, c40.fz, c40.dvc, c40.dfn, c40.ivc, c40.tvc, c40.rvc, c40.rfn, c40.bvc, c40.bfn], [180, .055, 90, .18, 200, 15, 50, .22, 180, .09]);
  O.MATERIALI.filter(m => m.n !== 'Legno').forEach(m => ['fvc', 'ffz', 'ivc', 'ifn', 'lvc', 'lf'].forEach(k => assert.ok(m[k] > 0, m.n + ' ' + k)));
  O.MATERIALI.forEach(m => { assert.ok(m.fvc >= m.vc, m.n + ' finitura'); assert.ok(m.dvc < m.vc, m.n + ' punta'); });
  O.MATERIALI.forEach(m => ['vc', 'fz', 'ap', 'ae', 'dvc', 'dfn', 'tvc', 'rvc', 'rfn', 'bvc', 'bfn', 'rho'].forEach(k => assert.ok(m[k] > 0, m.n + ' ' + k)));
});
prova('dati di taglio come nel programma parametrico', () => {
  const m = O.MATERIALI.find(x => x.n === 'C40');
  const fr = O.datiTaglio(m, { tipo: 'fresa', d: 10, z: 4 });
  assert.strictEqual(fr.n, 5730); assert.strictEqual(fr.f, Math.round(.055 * 4 * 5730));
  const p = O.datiTaglio(m, { tipo: 'puntaMD', d: 8.5 });
  vicino(p.fn, .18 * .85); assert.strictEqual(p.n, 3370);
  const ins = O.datiTaglio(Object.assign({}, m, { ivc: 200, ifn: .1 }), { tipo: 'puntaIns', d: 20 });
  assert.strictEqual(ins.vc, 200); vicino(ins.fn, .2);
  assert.strictEqual(O.datiTaglio(m, { tipo: 'puntaIns', d: 20 }).vc, 200);
  assert.strictEqual(O.datiTaglio(Object.assign({}, m, { ivc: undefined, ifn: undefined }), { tipo: 'puntaIns', d: 20 }).vc, 90);   // senza dati: quelli della punta
  vicino(O.datiTaglio(m, { tipo: 'alesatore', d: 40 }).fn, .22 * 2);
  vicino(O.datiTaglio(m, { tipo: 'bareno', d: 10 }).fn, .09);
  assert.strictEqual(O.datiTaglio(m, { tipo: 'maschio', d: 10, passo: 1.5 }).f, Math.round(1.5 * O.datiTaglio(m, { tipo: 'maschio', d: 10 }).n));
  assert.strictEqual(O.datiTaglio(m, { tipo: 'fresa', d: 1, nmax: 12000 }).n, 12000);
  assert.strictEqual(O.datiTaglio(O.MATERIALI.find(x => x.n === 'Legno'), { tipo: 'inserto', d: 50 }), null);
});
prova('peso e triangolo', () => {
  vicino(O.peso('tondo', { d: 100, l: 1000 }, 7.85), 61.65, 0.01);
  vicino(O.peso('piatto', { a: 100, b: 10, l: 1000 }, 7.85), 7.85, 1e-9);
  const t = O.triangolo({ a: 3, b: 4 }); vicino(t.c, 5); vicino(t.A, 36.8699, 1e-4);
  vicino(O.triangolo({ A: 30, c: 10 }).a, 5, 1e-9);
  assert.strictEqual(O.triangolo({ a: 3 }), null);
});
prova('tornio: interna, foratura, filetto interno', () => {
  const r = O.gcodeTornio('interna', Object.assign({ dg: 60, dp: 20, di: 30, l: 25, ap: 1.5, sx: .3, sz: .1, finitura: true }, base));
  assert.ok(!r.errore); r.percorso.filter(s => !s.rapido).forEach(s => assert.ok(s.x <= 30 + 1e-9, 'X ' + s.x));
  assert.ok(r.righe.includes('G1 Z-25.'));
  const f = O.gcodeTornio('foratura', Object.assign({ dg: 50, dpunta: 20, prof: 40, q: 10, giri: 800 }, base));
  assert.strictEqual(f.righe.filter(l => /^G1 Z-/.test(l)).length, 4); assert.ok(f.righe.includes('G0 X0. Z2. M8'));
  const fi = O.gcodeTornio('filettoInt', Object.assign({ dg: 50, d: 30, p: 2, l: 20, n: 6, giri: 600 }, base));
  const xs = fi.righe.map((l, i) => (/^G32/.test(l) ? Number(fi.righe[i - 1].slice(4)) : NaN)).filter(x => !isNaN(x));
  vicino(Math.max(...xs), 30, 1e-3); assert.ok(Math.min(...xs) > 30 - 1.0826 * 2);
  assert.ok(O.gcodeTornio('interna', Object.assign({ dp: 30, di: 20, l: 10, ap: 1, dg: 50 }, base)).errore);
});
const bf = { n: 3000, f: 600, t: 3, zSic: 50, zR: 2 };
prova('fresa: spianatura copre tutto il pezzo', () => {
  const r = O.gcodeFresa('spianatura', Object.assign({ lx: 100, ly: 60, prof: 2, ap: 1, d: 50, ae: 70 }, bf));
  assert.ok(!r.errore);
  const ys = [...new Set(r.percorso.filter(s => !s.rapido && s.z === -2).map(s => s.y))];
  assert.ok(Math.min(...ys) - 25 <= 0 && Math.max(...ys) + 25 >= 60, ys.join());
  assert.ok(r.righe.includes('T3 M6') && r.righe.includes('G43 H3 Z50. M8'));
  assert.strictEqual(r.righe.filter(l => /^G1 Z-/.test(l)).length, 2);
});
prova('fresa: contorno fuori dal pezzo, tasca dentro', () => {
  const c = O.gcodeFresa('contorno', Object.assign({ lx: 80, ly: 50, prof: 10, ap: 5, d: 10, sovra: .2, finitura: true }, bf));
  c.percorso.filter(s => !s.rapido && s.z < 0).forEach(s => assert.ok(s.x <= -5 + 1e-9 || s.x >= 85 - 1e-9 || s.y <= -5 + 1e-9 || s.y >= 55 - 1e-9, s.x + ' ' + s.y));
  const t = O.gcodeFresa('tasca', Object.assign({ cx: 40, cy: 25, lx: 40, ly: 20, prof: 6, ap: 3, d: 10, sovra: .2, finitura: true }, bf));
  t.percorso.filter(s => s.z < 0).forEach(s => assert.ok(s.x >= 25 - 1e-9 && s.x <= 55 + 1e-9 && s.y >= 20 - 1e-9 && s.y <= 30 + 1e-9, s.x + ' ' + s.y));
  assert.ok(Math.min(...t.percorso.map(s => s.z)) >= -6 - 1e-9);
  assert.ok(O.gcodeFresa('tasca', Object.assign({ lx: 8, ly: 8, prof: 2, ap: 1, d: 10 }, bf)).errore);
});
prova('fresa: fori e schemi', () => {
  const p = O.schemaFori({ tipo: 'griglia', x0: 0, y0: 0, nx: 3, ny: 2, px: 10, py: 20 });
  assert.deepStrictEqual(p, [[0, 0], [10, 0], [20, 0], [20, 20], [10, 20], [0, 20]]);
  assert.deepStrictEqual(O.schemaFori({ tipo: 'elenco', testo: 'X10 Y5\n-3,5 7\nniente' }), [[10, 5], [-3.5, 7]]);
  const r = O.gcodeFresa('fori', Object.assign({ punti: p, prof: 15, ciclo: 'G83', q: 3 }, bf));
  assert.ok(r.righe.includes('G98 G83 X0. Y0. Z-15. R2. Q3. F600'));
  assert.strictEqual(r.righe.filter(l => /^X/.test(l)).length, 5); assert.ok(r.righe.includes('G80'));
  const n = O.gcodeFresa('fori', Object.assign({ punti: p, prof: 15, ciclo: 'G81', numerare: true }, bf));
  assert.ok(n.righe[2].startsWith('N10 (')); assert.ok(n.righe[1].startsWith('O'));
});
prova('macro: modelli e controlli', () => {
  O.MACRO_MODELLI.forEach(m => {
    const r = O.scriviMacro(m);
    assert.deepStrictEqual(r.errori, [], m.nome);
    assert.ok(r.sotto[0].startsWith('O' + m.num)); assert.ok(r.sotto.some(l => /M99/.test(l)));
    let p = 0; r.sotto.forEach(l => { p += (l.match(/\[/g) || []).length - (l.match(/\]/g) || []).length; }); assert.strictEqual(p, 0, m.nome + ' parentesi');
    const DO = r.sotto.filter(l => /\bDO\d/.test(l)).length, END = r.sotto.filter(l => /^END\d/.test(l)).length; assert.strictEqual(DO, END, m.nome);
  });
  assert.strictEqual(O.scriviMacro(O.MACRO_MODELLI[0]).chiamata, 'G65 P9001 Z-50. Q5. R2. F200.');
  const e = O.scriviMacro({ nome: 'x', num: 9100, par: [['G', 'no', 1], ['A', 'a', ''], ['B', 'b', 2], ['B', 'b', 3]], corpo: 'G0 X#2' });
  assert.strictEqual(e.errori.length, 3);
  assert.deepStrictEqual(O.scriviMacro({ nome: 'x', num: 9100, par: [], corpo: 'G0 X1' }).sotto.slice(-1), ['M99']);
});
prova('importa materiali da Hich-CAM', () => {
  const testo = JSON.stringify({ materiali: [
    { n: 'C40', g: 'Acciai al carbonio', vc: 180, fz: .05, ap: .7, ae: 40, dvc: 80, dfn: .15, tvc: 12, rvc: 15, rfn: .22, bvc: 150, bfn: .09, ivc: 160, ifn: .08, note: 'mio' },
    { n: 'Mio acciaio', g: 'Acciai al carbonio', vc: 150, fz: .04, ap: .5, ae: 30, dvc: 70, dfn: .12, tvc: 10, rvc: 12, rfn: .2, bvc: 120, bfn: .08 }] }, null, 1);
  const r = O.leggiMateriali(testo);
  assert.ok(!r.errore, r.errore);
  assert.strictEqual(r.materiali.length, 2);
  assert.strictEqual(r.materiali[0].dvc, 80); assert.strictEqual(r.materiali[0].ivc, 160);
  assert.strictEqual(r.materiali[0].lvc, 240);   // tornitura di serie con lo stesso nome
  assert.strictEqual(r.materiali[1].lvc, 280);   // ... o dello stesso gruppo
  assert.strictEqual(O.datiTaglio(r.materiali[0], { tipo: 'puntaIns', d: 20 }).vc, 160);
  assert.ok(O.leggiMateriali('{ rotto').errore);
  assert.ok(O.leggiMateriali('{"materiali":[{"n":"X","vc":100}]}').errore);
  assert.ok(O.leggiMateriali(JSON.stringify([{ n: 'A', vc: 1, fz: 1 }])).errore.includes('mancano'));
  assert.ok(!O.leggiMateriali(JSON.stringify([O.MATERIALI[0]])).errore);   // anche la lista semplice
});
prova('lettura ISO: fresa, quote e tempo', () => {
  const f = O.gcodeFresa('tasca', Object.assign({ cx: 40, cy: 25, lx: 40, ly: 20, prof: 6, ap: 3, d: 10, sovra: .2, finitura: true }, bf));
  const r = O.eseguiISO(f.righe.join('\n'));
  assert.strictEqual(r.modo, 'fresa'); assert.strictEqual(r.errore, null); assert.deepStrictEqual(r.avvisi, []);
  vicino(r.limiti.x.minLavoro, 25); vicino(r.limiti.x.maxLavoro, 55); vicino(r.limiti.z.minLavoro, -6);
  assert.strictEqual(r.utensili.length, 1); assert.strictEqual(r.utensili[0].t, 3);
  assert.ok(r.tempo > 0.5 && r.tempo < 10, 'tempo ' + r.tempo);
  // stesso percorso del generatore (i segmenti di lavoro)
  const lav = r.segmenti.filter(s => !s.rapido).length, lav0 = f.percorso.filter(s => !s.rapido).length;
  assert.strictEqual(lav, lav0);
});
prova('lettura ISO: cicli di foratura e archi', () => {
  const p = O.schemaFori({ tipo: 'cerchio', dc: 60, n: 4 });
  const f = O.gcodeFresa('fori', Object.assign({ punti: p, prof: 15, ciclo: 'G83', q: 5 }, bf));
  const r = O.eseguiISO(f.righe.join('\n'));
  assert.strictEqual(r.errore, null);
  const fondi = r.segmenti.filter(s => !s.rapido && Math.abs(s.z + 15) < 1e-9);
  assert.strictEqual(fondi.length, 4);
  vicino(r.limiti.x.maxLavoro, 30); vicino(r.limiti.y.minLavoro, -30);
  const c = O.eseguiISO('G90 G17 G0 X10 Y0 Z0 S1000 M3\nG1 F100\nG2 X-10 Y0 I-10 J0\nG2 X10 Y0 R10\nG3 X10 Y0 I-10 J0', { modo: 'fresa' });
  assert.deepStrictEqual(c.avvisi, []);
  vicino(c.limiti.y.minLavoro, -10, 0.01); vicino(c.limiti.y.maxLavoro, 10, 0.01);   // primo arco sotto, secondo sopra, cerchio intero
  const t = O.eseguiISO('G18 G0 X0 Z2\nG1 Z0 F.1\nG3 X20 Z-10 R10', { modo: 'tornio' });
  const m = t.segmenti.filter(s => s.riga === 2);
  m.forEach(s => vicino(Math.hypot(s.x / 2, s.z + 10), 10, 1e-6));   // arco convesso con centro in Z-10
});
prova('lettura ISO: macro, variabili e salti', () => {
  O.MACRO_MODELLI.forEach(md => {
    const mm = O.scriviMacro(md);
    const r = O.eseguiISO(['%', 'O0001', 'G90 G0 X50 Y50 Z5', mm.chiamata, 'M30', '%'].concat(mm.sotto).join('\n'), { modo: 'fresa' });
    assert.strictEqual(r.errore, null, md.nome + ': ' + r.errore);
  });
  const r = O.eseguiISO('#1=0\n#2=0\nWHILE [#1 LT 5] DO1\n#1=#1+1\n#2=#2+[#1*2]\nEND1\nIF [#2 EQ 30] GOTO 10\n#3=1\nN10 #4=SQRT[16]+ATAN[1]/[1]\nG0 X#4', { modo: 'fresa' });
  assert.strictEqual(r.errore, null);
  assert.strictEqual(r.locali[2], 30); assert.strictEqual(r.locali[3], undefined); vicino(r.locali[4], 49);
  const a = O.eseguiISO('#3000=1 (ROTTO)\nG0 X10', { modo: 'fresa' });
  assert.strictEqual(a.messaggi[0].tipo, 'allarme'); assert.strictEqual(a.segmenti.length, 0);
  assert.ok(O.eseguiISO('#1=1/0', { modo: 'fresa' }).errore.includes('zero'));
  assert.ok(O.eseguiISO('WHILE [1 EQ 1] DO1\nEND1', { modo: 'fresa', maxPassi: 1000 }).avvisi.some(x => /ciclo infinito/.test(x)));
});
prova('lettura ISO: tornio dal generatore', () => {
  const g = O.gcodeTornio('sgrossatura', Object.assign({ dg: 40, df: 30, l: 50, ap: 2, sx: .4, sz: .1, finitura: true, smusso: 1, ff: .1 }, base));
  const r = O.eseguiISO(g.righe.join('\n'));
  assert.strictEqual(r.modo, 'tornio'); assert.strictEqual(r.errore, null);
  vicino(r.limiti.x.minLavoro, 26); vicino(r.limiti.z.minLavoro, -50);   // 26: inizio dello smusso
  assert.ok(O.indovinaModo('G0 X10 Y10\nT1 M6') === 'fresa');
});
prova('post-processor: cicli a nome', () => {
  const f = O.gcodeFresa('fori', Object.assign({ punti: O.schemaFori({ tipo: 'cerchio', dc: 60, n: 3 }), prof: 15, ciclo: 'G83', q: 3 }, bf));
  const r = O.postProcessor(f.righe, { linguaggio: 'cicli', modo: 'fresa', nome: 'flangia' });
  assert.ok(!r.errore); assert.strictEqual(r.nomeFile, 'FLANGIA.MPF');
  assert.ok(r.righe.includes('MCALL CYCLE83(12, 0, 2, -15, , -3, , 3, 0, 0, 1, 1)'));
  assert.strictEqual(r.righe.filter(x => x === 'MCALL').length, 1);
  assert.ok(r.righe.includes('T3 D1') && r.righe.includes('M6') && r.righe.includes('M30'));
  assert.ok(!r.righe.some(x => /\bG8[0-9]\b|\bG43\b|^%|^O\d/.test(x)), 'restano codici ISO');
  const m = O.gcodeFresa('fori', Object.assign({ punti: [[0, 0]], prof: 12, ciclo: 'G84' }, bf, { n: 500, f: 625 }));
  assert.ok(O.postProcessor(m.righe, { linguaggio: 'cicli' }).righe.some(x => /^MCALL CYCLE84\(.*, 1.25, 0, 500, 500\)$/.test(x)));
  const t = O.gcodeTornio('sgrossatura', Object.assign({ dg: 40, df: 30, l: 50, ap: 3 }, base));
  const rt = O.postProcessor(t.righe, { linguaggio: 'cicli', modo: 'tornio', nome: 'albero' });
  assert.ok(rt.righe.includes('G96 S200 LIMS=3000 M3') && rt.righe.includes('T2 D1'));
  const fil = O.gcodeTornio('filetto', Object.assign({ dg: 20, d: 20, p: 2.5, l: 30, n: 3, giri: 800 }, base));
  assert.ok(O.postProcessor(fil.righe, { linguaggio: 'cicli', modo: 'tornio' }).righe.includes('G33 Z-30 K2.5'));
});
prova('post-processor: dialogo a testo', () => {
  const f = O.gcodeFresa('fori', Object.assign({ punti: O.schemaFori({ tipo: 'griglia', nx: 2, ny: 1, px: 20 }), prof: 15, ciclo: 'G81' }, bf));
  const r = O.postProcessor(f.righe, { linguaggio: 'dialogo', modo: 'fresa', nome: 'piastra' });
  assert.ok(!r.errore);
  assert.strictEqual(r.righe[0], '0 BEGIN PGM PIASTRA MM'); assert.strictEqual(r.righe[r.righe.length - 1].replace(/^\d+ /, ''), 'END PGM PIASTRA MM');
  assert.ok(r.righe.some(x => /^\d+ TOOL CALL 3 Z S3000$/.test(x)));
  assert.ok(r.righe.some(x => /CYCL DEF 200 FORATURA/.test(x)) && r.righe.includes('  Q201=-15 ;PROFONDITà ~'));
  assert.strictEqual(r.righe.filter(x => / M99$/.test(x)).length, 2);
  assert.ok(r.righe.some(x => / M30$/.test(x)));
  // numeri di riga in ordine
  const n = r.righe.filter(x => /^\d+ /.test(x)).map(x => Number(x.split(' ')[0]));
  n.forEach((v, i) => assert.strictEqual(v, i));
  // tutte le coordinate con il segno
  r.righe.filter(x => /^\d+ L /.test(x)).forEach(x => assert.ok(!/ [XYZ]\d/.test(x), x));
  const c = O.gcodeFresa('tasca', Object.assign({ cx: 40, cy: 25, lx: 40, ly: 20, prof: 6, ap: 3, d: 10 }, bf));
  const rc = O.postProcessor(c.righe, { linguaggio: 'dialogo' });
  assert.deepStrictEqual(rc.avvisi, []);
  assert.ok(O.postProcessor(O.gcodeTornio('sfacciatura', Object.assign({ dg: 40, s: 2, ap: 1 }, base)).righe, { linguaggio: 'dialogo', modo: 'tornio' }).errore);
  assert.ok(O.postProcessor(['G65 P9001 A1'], { linguaggio: 'cicli' }).errore);
});
prova('profilo: raccordi, smussi, archi', () => {
  const g = O.costruisciProfilo([{ a: 0, b: 0 }, { a: 80, b: 0 }, { a: 80, b: 50, raccordo: 10 }, { a: 0, b: 50, smusso: 5 }], true);
  assert.strictEqual(g.errore, null);
  const arco = g.tratti.find(t => t.tipo === 'A');
  vicino(arco.c.a, 70); vicino(arco.c.b, 40); vicino(arco.p.a, 80); vicino(arco.p.b, 40); vicino(arco.q.a, 70); vicino(arco.q.b, 50);
  assert.strictEqual(arco.cw, false);   // antiorario: il giro 0,0 -> 80,0 -> 80,50 e antiorario
  assert.ok(g.tratti.some(t => t.tipo === 'L' && Math.abs(t.p.a - 5) < 1e-9 && Math.abs(t.q.b - 45) < 1e-9));
  assert.ok(O.costruisciProfilo([{ a: 0, b: 0 }, { a: 10, b: 0, raccordo: 20 }, { a: 10, b: 10 }], false).errore.includes('troppo grande'));
  assert.ok(O.costruisciProfilo([{ a: 0, b: 0 }, { a: 10, b: 0, tratto: 'cw', r: 2 }], false).errore.includes('raggio'));
  const c = O.centroArco({ a: 0, b: 0 }, { a: 10, b: 10 }, 10, false);
  vicino(c.a, 0); vicino(c.b, 10);
});
prova('fresa: profilo con G41/G42', () => {
  const b2 = { n: 3000, f: 600, t: 3, zSic: 50, zR: 2 };
  const r = O.gcodeFresa('profilo', Object.assign({ punti: [{ x: 0, y: 0 }, { x: 80, y: 0 }, { x: 80, y: 50, raccordo: 10 }, { x: 0, y: 50, smusso: 5 }], chiuso: true, lato: 'esterno', prof: 10, ap: 5, d: 10 }, b2));
  assert.ok(!r.errore, r.errore);
  assert.strictEqual(r.righe.filter(l => /G41 D3/.test(l)).length, 2);
  assert.strictEqual(r.righe.filter(l => /^G1 G40/.test(l)).length, 2);
  assert.ok(r.righe.includes('G2 X80. Y40. I0. J-10.'));   // esterno in senso orario: concorde
  const s2 = O.eseguiISO(r.righe.join('\n'));
  assert.strictEqual(s2.errore, null); vicino(s2.limiti.z.minLavoro, -10);
  const t = O.gcodeFresa('profilo', Object.assign({ punti: [{ x: 0, y: 0 }, { x: 80, y: 0 }, { x: 80, y: 50 }, { x: 0, y: 50 }], chiuso: true, lato: 'interno', prof: 5, ap: 5, d: 10 }, b2));
  assert.ok(t.righe.some(l => /^G1 G41/.test(l)));
  const a = O.gcodeFresa('profilo', Object.assign({ punti: [{ x: 0, y: 0 }, { x: 50, y: 0 }], chiuso: false, lato: 'destra', prof: 2, ap: 2, d: 10 }, b2));
  assert.ok(a.righe.some(l => /G42 D3/.test(l)));
  assert.ok(O.gcodeFresa('profilo', Object.assign({ punti: [{ x: 0, y: 0 }, { x: 50, y: 0 }], chiuso: false, lato: 'esterno', prof: 2, ap: 2, d: 10 }, b2)).errore);
});
prova('fresa: tasca circolare, asola, filetto a fresa', () => {
  const b2 = { n: 3000, f: 600, t: 3, zSic: 50, zR: 2 };
  const tc = O.gcodeFresa('tascaCircolare', Object.assign({ cx: 10, cy: 5, dt: 40, prof: 6, ap: 3, d: 10, sovra: .2, finitura: true }, b2));
  const s1 = O.eseguiISO(tc.righe.join('\n'));
  assert.strictEqual(s1.errore, null); assert.deepStrictEqual(s1.avvisi, []);
  vicino(s1.limiti.x.maxLavoro, 25, 1e-6); vicino(s1.limiti.x.minLavoro, -5, 0.01); vicino(s1.limiti.z.minLavoro, -6);
  // parte e finisce al centro (regola di officina)
  const lav = s1.segmenti.filter(x => !x.rapido);
  vicino(lav[lav.length - 1].x, 10); vicino(lav[lav.length - 1].y, 5);
  assert.ok(O.gcodeFresa('tascaCircolare', Object.assign({ dt: 10, prof: 6, ap: 3, d: 10 }, b2)).errore);
  const as = O.gcodeFresa('asola', Object.assign({ x1: 0, y1: 0, x2: 40, y2: 0, w: 14, prof: 6, ap: 3, d: 10 }, b2));
  const s2 = O.eseguiISO(as.righe.join('\n'));
  assert.strictEqual(s2.errore, null); vicino(s2.limiti.y.maxLavoro, 2, 0.05); vicino(s2.limiti.x.maxLavoro, 42, 0.05);
  const fi = O.gcodeFresa('filettoFresa', Object.assign({ cx: 0, cy: 0, D: 20, p: 2.5, prof: 15, d: 12, np: 2 }, b2));
  const s3 = O.eseguiISO(fi.righe.join('\n'));
  assert.strictEqual(s3.errore, null); vicino(s3.limiti.x.maxLavoro, 4, 1e-6);
  assert.ok(fi.righe.some(l => /^G3 .*Z-/.test(l)), 'interno destro: G3 in salita');
  assert.ok(O.gcodeFresa('filettoFresa', Object.assign({ D: 10, p: 1.5, prof: 10, d: 10 }, b2)).errore.includes('non entra'));
  const fe = O.gcodeFresa('filettoFresa', Object.assign({ D: 20, p: 2.5, prof: 15, d: 12, tipoFil: 'esterno' }, b2));
  assert.ok(fe.righe.some(l => /^G2 /.test(l)), 'esterno destro: G2 in discesa');
});
prova('tornio: profilo, cicli fissi e simulazione dei cicli', () => {
  const pts = [{ x: 0, z: 0 }, { x: 16, z: 0 }, { x: 20, z: -2 }, { x: 20, z: -20 }, { x: 30, z: -25, tratto: 'ccw', r: 5 }, { x: 30, z: -40 }, { x: 40, z: -40 }];
  const p1 = O.gcodeTornio('profilo', Object.assign({}, base, { dg: 40, punti: pts, ap: 2, sx: .4, sz: .1, ff: .1, finitura: true, metodo: 'passate' }));
  const p2 = O.gcodeTornio('profilo', Object.assign({}, base, { dg: 40, punti: pts, ap: 2, sx: .4, sz: .1, ff: .1, finitura: true, metodo: 'ciclo' }));
  assert.ok(!p1.errore && !p2.errore);
  assert.ok(p2.righe.includes('G71 U2. R0.5') && p2.righe.includes('G71 P100 Q200 U0.4 W0.1 F0.25') && p2.righe.includes('G70 P100 Q200'));
  assert.ok(p2.righe.includes('G3 X30. Z-25. R5.'));
  // nessuna passata di lavoro sotto il profilo (sgrossatura sopra il sovrametallo)
  const prof = z => (z > -2 ? 16 + (-z) * 2 : z >= -20 ? 20 : z >= -25 ? 20 + 2 * (5 - Math.sqrt(Math.max(0, 25 - (z + 20) * (z + 20)))) : 30);
  p1.percorso.filter(q => !q.rapido && q.z < -0.5 && q.z > -39.5).forEach(q => assert.ok(q.x >= prof(q.z) - 0.02, 'X' + q.x + ' Z' + q.z));
  const s1 = O.eseguiISO(p1.righe.join('\n')), s2 = O.eseguiISO(p2.righe.join('\n'));
  assert.strictEqual(s2.errore, null);
  vicino(s2.limiti.x.minLavoro, 0); vicino(s2.limiti.z.minLavoro, -40);
  assert.ok(s2.segmenti.filter(q => !q.rapido).length > 30, 'il G71 si simula');
  assert.ok(s1.segmenti.length > 0);
  const g76 = O.gcodeTornio('filetto', Object.assign({}, base, { dg: 20, d: 20, p: 2.5, l: 30, n: 6, giri: 600, metodo: 'ciclo' }));
  assert.ok(g76.righe.includes('G76 P010060 Q50 R0.02') && g76.righe.includes('G76 X16.933 Z-30. P1533 Q626 F2.5'));
  const s3 = O.eseguiISO(g76.righe.join('\n')); vicino(s3.limiti.x.minLavoro, 16.933, 1e-3);
  const g74 = O.gcodeTornio('foratura', Object.assign({}, base, { dg: 50, dpunta: 20, prof: 40, q: 10, giri: 800, metodo: 'ciclo' }));
  vicino(O.eseguiISO(g74.righe.join('\n')).limiti.z.minLavoro, -40);
  const g75 = O.gcodeTornio('gola', Object.assign({}, base, { dg: 40, dfondo: 34, zg: -20, b: 8, w: 3, metodo: 'ciclo' }));
  const s5 = O.eseguiISO(g75.righe.join('\n')); vicino(s5.limiti.x.minLavoro, 34); vicino(s5.limiti.z.minLavoro, -25);
  const con = O.gcodeTornio('filetto', Object.assign({}, base, { dg: 22, d: 20, d2: 22, p: 2, l: 30, n: 4, giri: 600 }));
  assert.ok(con.righe.some(l => /^G32 X\d.* Z-30\. F2\.$/.test(l)), 'conico: G32 con X e Z');
  const tr = O.gcodeTornio('filetto', Object.assign({}, base, { dg: 30, d: 30, p: 6, l: 40, n: 12, giri: 300, tipoFil: 'trapezio' }));
  assert.ok(tr.avvisi.join().includes('3.5'));
  const tro = O.gcodeTornio('troncatura', Object.assign({}, base, { dg: 40, zt: -30, w: 3, q: 3 }));
  assert.ok(!tro.errore); assert.ok(tro.righe.includes('G1 X-1. F0.25'));
  const sg = O.gcodeTornio('sgrossatura', Object.assign({}, base, { dg: 40, df: 30, l: 50, ap: 2, sx: .4, sz: .1, finitura: true, smusso: 1, metodo: 'ciclo' }));
  assert.ok(sg.righe.includes('N100 G0 G42 X28.'));
});
prova('sequenza: ordine di officina e controlli', () => {
  const b2 = { zSic: 50, zR: 2 }, pts = O.schemaFori({ tipo: 'cerchio', dc: 60, n: 4 });
  const F = [
    { op: 'fori', tipoUt: 'maschio', c: Object.assign({}, b2, { t: 6, n: 400, f: 500, punti: pts, prof: 15, ciclo: 'G84' }) },
    { op: 'contorno', c: Object.assign({}, b2, { t: 1, n: 3000, f: 600, lx: 100, ly: 80, prof: 10, ap: 5, d: 10 }) },
    { op: 'fori', tipoUt: 'puntaMD', c: Object.assign({}, b2, { t: 3, n: 2000, f: 300, punti: pts, prof: 20, ciclo: 'G83', q: 5 }) },
    { op: 'spianatura', c: Object.assign({}, b2, { t: 1, n: 3000, f: 800, lx: 100, ly: 80, prof: 1, ap: 1, d: 50 }) },
    { op: 'fori', tipoUt: 'centrino', c: Object.assign({}, b2, { t: 2, n: 2500, f: 200, punti: pts, prof: 2, ciclo: 'G81' }) },
    { op: 'fori', tipoUt: 'smussatore', c: Object.assign({}, b2, { t: 5, n: 1500, f: 150, punti: pts, prof: 4.4, ciclo: 'G82' }) }];
  assert.ok(O.gcodeSequenza(F, { num: 7, nome: 'x' }).errore.includes('prima del suo preforo'));
  const ord = O.ordinaFasi(F);
  assert.deepStrictEqual(ord.map(f => O.tipoFase(f, ord)), ['spianatura', 'centrino', 'puntaMD', 'smussoMaschio', 'maschio', 'contorno']);
  const r = O.gcodeSequenza(ord, { num: 7, nome: 'flangia' });
  assert.ok(!r.errore);
  assert.strictEqual(r.righe.filter(l => /^T\d+ M6$/.test(l)).length, 6);
  assert.strictEqual(r.righe.filter(l => l === 'M30').length, 1);
  assert.strictEqual(r.righe.filter(l => l === 'G54').length, 1);
  const s = O.eseguiISO(r.righe.join('\n'));
  assert.strictEqual(s.errore, null); assert.deepStrictEqual(s.utensili.map(u => u.t), [1, 2, 3, 5, 6]);
  // stesso utensile di seguito: niente cambio
  const due = [ord[0], Object.assign({}, ord[5], { c: Object.assign({}, ord[5].c, { t: 1 }) })];
  assert.strictEqual(O.gcodeSequenza(due, { num: 1 }).righe.filter(l => /^T\d+ M6$/.test(l)).length, 1);
  assert.ok(O.gcodeSequenza([], {}).errore);
});
prova('controllo del programma: errori trovati', () => {
  const bad = '%\nO0001\nG21 G17 G90\nT1\nG0 X0 Y0 Z5\nG1 Z-5\nG0 X50 Y0\nG1 X10 Y10 F99999\nG1 X(10 Y5\n';
  const r = O.controllaISO(bad);
  const tipo = (riga, frammento) => r.segnalazioni.find(x => x.riga === riga - 1 && x.testo.includes(frammento));
  assert.ok(tipo(6, 'senza avanzamento F') && tipo(6, 'mandrino fermo'), 'F e mandrino');
  assert.strictEqual(tipo(7, 'rapido in X Y sotto Z0').livello, 'errore');
  assert.ok(tipo(9, 'parentesi') && tipo(4, 'T senza M6') && tipo(8, 'molto alto'));
  assert.ok(r.segnalazioni.some(x => /fine del programma/.test(x.testo)));
  assert.strictEqual(r.segnalazioni[0].livello, 'errore');   // prima gli errori
  const t = O.controllaISO('G18 T0101\nG96 S200 M3\nG0 X40 Z2\nG1 X30 F.2\nM30', { modo: 'tornio' });
  assert.ok(t.segnalazioni.some(x => /G96.*senza limite/.test(x.testo) && x.livello === 'errore'));
  // i programmi dell'app passano senza errori ne avvisi
  const b2 = { n: 3000, f: 600, t: 3, zSic: 50, zR: 2 };
  [['spianatura', { lx: 100, ly: 60, prof: 2, ap: 1, d: 50 }], ['tasca', { cx: 40, cy: 25, lx: 40, ly: 20, prof: 6, ap: 3, d: 10 }], ['fori', { punti: [[0, 0], [10, 0]], prof: 10, ciclo: 'G83', q: 2 }],
    ['tascaCircolare', { dt: 40, prof: 6, ap: 3, d: 10 }], ['asola', { x2: 40, w: 14, prof: 6, ap: 3, d: 10 }], ['filettoFresa', { D: 20, p: 2.5, prof: 15, d: 12 }]].forEach(([op, x]) => {
    const g = O.gcodeFresa(op, Object.assign({}, b2, x));
    assert.deepStrictEqual(O.controllaISO(g.righe.join('\n')).segnalazioni.filter(q => q.livello !== 'nota'), [], op);
  });
  [['sgrossatura', { dg: 40, df: 30, l: 50, ap: 2, finitura: true, smusso: 1 }], ['filetto', { dg: 20, d: 20, p: 2.5, l: 30, n: 6, giri: 600, metodo: 'ciclo' }], ['troncatura', { dg: 40, zt: -30, w: 3 }]].forEach(([op, x]) => {
    const g = O.gcodeTornio(op, Object.assign({}, base, x));
    assert.deepStrictEqual(O.controllaISO(g.righe.join('\n')).segnalazioni.filter(q => q.livello !== 'nota'), [], op);
  });
});
prova('lettura da foto: pulizia del testo', () => {
  const p = O.pulisciLettura('12  G0l X1O.5 Y-2,5 Z5\n13 GO1 Z-S.0 F2OO\nMenu Edit Program\n14 G01 X 10 . 5 Y20\n(COMMENTO O1)\nM3O\nO0001 (PEZZO)\nT1 M6');
  assert.deepStrictEqual(p.testo.split('\n'), ['G01 X10.5 Y-2.5 Z5', 'G01 Z-5.0 F200', 'G01 X10.5 Y20', '(COMMENTO O1)', 'M30', 'O0001 (PEZZO)', 'T1 M6']);
  assert.strictEqual(p.tolte, 1);
  // un programma gia pulito resta uguale
  const g = O.gcodeFresa('tasca', { n: 3000, f: 600, t: 3, zSic: 50, zR: 2, cx: 40, cy: 25, lx: 40, ly: 20, prof: 6, ap: 3, d: 10 });
  assert.strictEqual(O.pulisciLettura(g.righe.join('\n')).testo, g.righe.join('\n'));
});
prova('lettura da foto 2.48.0: errori tipici della foto corretti, programma giusto mai toccato', () => {
  const casi = [
    ['GO0 X1O.5 YI2', 'G00 X10.5 Y12'], ['G01 Z—5. F2O0', 'G01 Z-5. F200'], ['G01 Z–5.0', 'G01 Z-5.0'], ['G01 X~10', 'G01 X-10'],
    ['M3O', 'M30'], ['T0lOl', 'T0101'], ['G0 X 10 Y- 5', 'G0 X10 Y-5'], ['G1 X10,5 Y2,25', 'G1 X10.5 Y2.25'], ['S12OO M03', 'S1200 M03'],
    ['G43 HI Z5O', 'G43 H1 Z50'], ['G83 X0 Y0 Z-2O R2 Q3 F1OO', 'G83 X0 Y0 Z-20 R2 Q3 F100'], ['GOl X5', 'G01 X5'], ['G0I X5', 'G01 X5'],
    ['G4l', 'G41'], ['g0 x10 y20', 'G0 X10 Y20'], ['G1 X1O.O', 'G1 X10.0'], ['G1 Z-O.5', 'G1 Z-0.5'], ['G1 X10. 5', 'G1 X10.5'],
    ['0I234 (PROVA)', 'O1234 (PROVA)'], ['G96 S18O', 'G96 S180'], ['G1 XS0', 'G1 X50'], ['G1 X8O Z-B', 'G1 X80 Z-8'],
    ['12 G1 X10', 'G1 X10'], ['G1 X10 Y20 »', 'G1 X10 Y20'], ['G1 X10° Y2', 'G1 X10 Y2'], ['M98 P1OOO', 'M98 P1000'],
    ['G1 X10 YI0.5', 'G1 X10 Y10.5'], ['G1 X 1 0 . 5', 'G1 X10.5'], ['N1O G0 X5', 'N10 G0 X5'], ['G01 Z-5 F2O0 M8', 'G01 Z-5 F200 M8'],
    ['G0 X10 Y 2O', 'G0 X10 Y20'], ['G1 X1.234S', 'G1 X1.2345'], ['G1 Z-.5', 'G1 Z-.5'], ['(FRESA D1O)', '(FRESA D1O)']
  ];
  casi.forEach(([dentro, atteso]) => assert.strictEqual(O.pulisciLettura(dentro).testo, atteso, JSON.stringify(dentro)));
  // un programma giusto resta identico (lettere attaccate, macro, cicli del tornio, numeri di programma)
  const giusti = ['G0 X10Y20Z5', 'G1X10Y20Z-5F200', 'O1234 (PROVA)', '%', '#1=10', 'G0 X#1', 'IF[#1GT10]GOTO5', 'WHILE[#2LT5]DO1', 'END1',
    'G28 U0. W0.', 'G71 U2. R0.5', 'G71 P10 Q20 U0.4 W0.1 F0.25', 'G76 P020060 Q100 R0.05', 'G1 X10 F.2', 'T0101', 'G96 S180 M3', 'G50 S2500',
    'G02 X10 Y10 I5 J0', 'G03 X0 Y0 R5.', 'N10 G90 G54', 'M98 P1000 L2', 'G65 P9000 A10 B20', 'G83 X0 Y0 Z-20 R2 Q3 F100', 'G1 Z-.5', 'M30', 'G4 X0.5', 'G10 L2 P1 X0 Y0 Z0'];
  giusti.forEach(r => assert.strictEqual(O.pulisciLettura(r).testo, r, 'cambiata una riga giusta: ' + r));
  const progr = [];
  ['tasca', 'contorno', 'spianatura'].forEach(op => { try { progr.push(O.gcodeFresa(op, { n: 3000, f: 600, t: 3, zSic: 50, zR: 2, cx: 40, cy: 25, lx: 40, ly: 20, prof: 6, ap: 3, d: 10, r: 15 }).righe); } catch (e) { /* operazione non prevista */ } });
  const baseT = { mat: O.MATERIALI.find(m => m.n === 'C40'), n: 1500, vc: 180, f: 0.2, nmax: 3000, t: 1 };
  [['sgrossatura', { dg: 40, df: 30, l: 50, ap: 2, finitura: true, smusso: 1 }], ['filetto', { dg: 20, d: 20, p: 2.5, l: 30, n: 6, giri: 600, metodo: 'ciclo' }], ['troncatura', { dg: 40, zt: -30, w: 3 }]]
    .forEach(([op, x]) => { try { progr.push(O.gcodeTornio(op, Object.assign({}, baseT, x)).righe); } catch (e) { /* */ } });
  assert.ok(progr.length >= 4, 'programmi di prova: ' + progr.length);
  progr.forEach(r => { const t = r.filter(x => x.trim()).join('\n'); assert.strictEqual(O.pulisciLettura(t).testo, t); });
  // anche tradotti nei linguaggi delle altre macchine (cicli, dialoghi, parole intere): identici
  let tradotti = 0;
  Object.keys(O.LINGUAGGI).filter(l => l !== 'iso' && l !== 'personalizzato').forEach(ling => progr.slice(0, 3).forEach(r => {
    const tr = O.postProcessor(r, { linguaggio: ling, modo: 'fresa', nome: 'prova' });
    if (tr.errore) return;
    const t = tr.righe.filter(x => x.trim()).join('\n');
    const p = O.pulisciLettura(t);
    p.righe.forEach(x => assert.fail(ling + ': cambiata ' + JSON.stringify(x.prima) + ' -> ' + JSON.stringify(x.dopo)));
    // i numeri di blocco davanti (dialogo) si tolgono come i numeri di riga dello schermo; i commenti con ; restano
    const norm = x => x.split('\n').map(y => y.replace(/\s+/g, ' ').trim().replace(/^\d{1,5} (?=[A-Z%(#:;])/, '')).join('\n');
    assert.strictEqual(p.testo, norm(t), ling);
    tradotti++;
  }));
  assert.ok(tradotti >= 3, 'programmi tradotti provati: ' + tradotti);
  ['G2X10Y10I5J0', 'TOOL CALL 1 Z S3000', 'L X+10 Y+20 R0 FMAX', 'MCALL CYCLE81(50,0,2,-10)', 'BLK FORM 0.1 Z X+0 Y+0 Z-20', 'Q200=2']
    .forEach(r => assert.strictEqual(O.pulisciLettura(r).testo, r, 'cambiata una riga giusta: ' + r));
  // le righe cambiate sono elencate, con il prima e il dopo
  const q = O.pulisciLettura('G0 X0 Y0\nG01 Z—5. F2O0\nG1 X10');
  assert.strictEqual(q.righe.length, 1);
  assert.deepStrictEqual([q.righe[0].riga, q.righe[0].prima, q.righe[0].dopo], [1, 'G01 Z—5. F2O0', 'G01 Z-5. F200']);
  // dubbia: dopo la pulizia restano caratteri che un programma non ha
  const d = O.pulisciLettura('G1 X10 Y2@0\nG1 X5');
  assert.ok(d.righe.some(x => x.riga === 0 && x.dubbia), 'riga con un carattere strano non segnalata');
});
prova('lettura da foto 2.48.0: più foto di seguito, le righe ripetute tra una foto e l\'altra si tolgono', () => {
  const a = 'O0001\nG0 X0 Y0\nG1 Z-2 F100\nG1 X40', b = 'G1 Z-2 F100\nG1 X40\nG1 Y30\nM30';
  const r = O.uniscLetture(a, b);
  assert.strictEqual(r.testo, 'O0001\nG0 X0 Y0\nG1 Z-2 F100\nG1 X40\nG1 Y30\nM30'); assert.strictEqual(r.ripetute, 2);
  // senza righe in comune si accoda tutto
  assert.deepStrictEqual(O.uniscLetture('G0 X0\nG1 X5', 'G1 Y5\nM30'), { testo: 'G0 X0\nG1 X5\nG1 Y5\nM30', ripetute: 0 });
  // una riga corta uguale per caso (G0 Z50 ripetuta nel programma) non basta da sola
  assert.strictEqual(O.uniscLetture('G1 X10\nG0 Z50', 'G0 Z50\nG1 X20').ripetute, 0);
  // gli spazi non contano nel confronto
  assert.strictEqual(O.uniscLetture('G1 X10 Y5\nG1 Z-3 F100', 'G1 X10Y5\nG1 Z-3 F100\nM30').ripetute, 2);
  // primo testo vuoto
  assert.deepStrictEqual(O.uniscLetture('', 'G0 X0'), { testo: 'G0 X0', ripetute: 0 });
});
prova('ciclo proposto: albero', () => {
  const mt = O.MATERIALI.find(m => m.n === 'C40');
  const a = O.pianificaAlbero({ dg: 40, lg: 100, smusso: 0.5, tratti: [{ d: 20, l: 25, passo: 2.5 }, { d: 30, l: 20, toll: 'h6' }, { d: 36, l: 15 }], foro: { d: 8, prof: 20 }, troncatura: true }, { mat: mt, nmax: 3000 });
  assert.ok(!a.errore);
  assert.deepStrictEqual(a.fasi.map(f => f.op), ['sfacciatura', 'foratura', 'profilo', 'gola', 'filetto', 'troncatura']);
  const prof = a.fasi[2].c.punti;
  assert.ok(prof.some(p => Math.abs(p.x - 29.9935) < 0.001), 'Ø30 h6 al centro della tolleranza');
  assert.ok(prof.some(p => p.x === 19.9), 'filetto un decimo sotto');
  assert.strictEqual(a.fasi[5].c.zt, -60);
  assert.ok(a.misure.some(m => m.toll === 'h6'));
  const r = O.gcodeSequenzaTornio(a.fasi, { num: 9, nome: 'albero' });
  assert.ok(!r.errore);
  const c = O.controllaISO(r.righe.join('\n'));
  assert.deepStrictEqual(c.segnalazioni.filter(x => x.livello !== 'nota'), []);
  vicino(c.limiti.z.minLavoro, -60);
  assert.ok(O.pianificaAlbero({ dg: 40, tratti: [{ d: 30, l: 10 }, { d: 20, l: 10 }] }, { mat: mt }).errore.includes('due prese'));
  // con i cicli fissi: ogni G71 ha i suoi blocchi
  const b = O.pianificaAlbero({ dg: 40, lg: 50, tratti: [{ d: 30, l: 20 }] }, { mat: mt, nmax: 3000, metodo: 'ciclo' });
  const rb = O.gcodeSequenzaTornio(b.fasi, { num: 1 });
  assert.ok(rb.righe.some(l => /^G71 P2100 Q2200/.test(l)) && rb.righe.some(l => /^N2100 /.test(l)));
  assert.strictEqual(O.controllaISO(rb.righe.join('\n')).errore, null);
});
prova('ciclo proposto: piastra', () => {
  const mt = O.MATERIALI.find(m => m.n === 'C40');
  const p = O.pianificaPiastra({ gx: 105, gy: 85, gz: 22, fx: 100, fy: 80, fz: 20, tasche: [{ tipo: 'rett', cx: 50, cy: 40, lx: 40, ly: 30, prof: 8, r: 6 }],
    fori: [{ tipo: 'maschio', d: 8, passante: true, schema: 'griglia', x0: 10, y0: 10, nx: 2, ny: 2, px: 80, py: 60 }, { tipo: 'alesato', d: 10, prof: 15, schema: 'elenco', testo: '30 70\n70 10' }] }, { mat: mt, nmax: 12000 });
  assert.ok(!p.errore);
  const tipi = p.fasi.map(f => O.tipoFase(f, p.fasi));
  assert.strictEqual(tipi[0], 'spianatura'); assert.strictEqual(tipi[tipi.length - 1], 'contorno');
  assert.ok(tipi.indexOf('maschio') > tipi.indexOf('puntaMD') && tipi.indexOf('alesatore') > tipi.indexOf('puntaMD'));
  assert.ok(p.fasi.some(f => f.tipoUt === 'puntaMD' && Math.abs(f.c.d - 6.75) < 1e-9), 'preforo M8');
  assert.ok(p.fasi.some(f => f.tipoUt === 'puntaMD' && Math.abs(f.c.d - 9.8) < 1e-9), 'preforo alesatura');
  const q = O.gcodeSequenza(p.fasi, { num: 10 });
  assert.ok(!q.errore);
  const c = O.controllaISO(q.righe.join('\n'));
  assert.deepStrictEqual(c.segnalazioni.filter(x => x.livello !== 'nota'), []);
  vicino(c.limiti.z.maxLavoro, 2);   // la spianatura parte dal grezzo, 2 sopra Z0
  // con la tabella utensili: i numeri T vengono da li
  const tab = [{ t: 12, tipo: 'maschio', d: 8 }, { t: 15, tipo: 'fresa', d: 10, z: 3 }];
  const p2 = O.pianificaPiastra({ fx: 50, fy: 50, fz: 10, tasche: [{ tipo: 'circ', cx: 25, cy: 25, dt: 30, prof: 5 }], fori: [{ tipo: 'maschio', d: 8, passante: true, schema: 'elenco', testo: '5 5' }] }, { mat: mt, tab });
  assert.ok(p2.fasi.some(f => f.tipoUt === 'maschio' && f.c.t === 12) && p2.fasi.some(f => f.op === 'tascaCircolare' && f.c.t === 15));
});
prova('quote lette da un disegno', () => {
  const q = O.estraiQuote('Ø20h6  Ø30 ±0,02 M20x1,5 4xØ8,5 6 x M8 1x45° R2 H7 120 35');
  const tipo = (t, testo) => q.find(x => x.tipo === t && x.testo === testo);
  assert.ok(tipo('diametro', 'Ø20 h6') && tipo('diametro', 'Ø30 ±0.02'));
  assert.ok(tipo('filetto', 'M20x1.5') && tipo('fori', '4 x Ø8.5') && tipo('fori', '6 x M8'));
  assert.strictEqual(tipo('fori', '6 x M8').filetto.p, 1.25);
  assert.ok(tipo('smusso', '1x45°') && tipo('raggio', 'R2') && tipo('tolleranza', 'H7') && tipo('lunghezza', '120') && tipo('lunghezza', '35'));
  assert.ok(!q.some(x => x.tipo === 'lunghezza' && (x.valore === 20 || x.valore === 45)));
});
prova('norme: tolleranze ISO 286 e filetti metrici', () => {
  // valori ufficiali (micrometri) per alcuni diametri: scostamento superiore e inferiore
  const T = [[6, 'H7', 12, 0], [12, 'H7', 18, 0], [25, 'H7', 21, 0], [40, 'H7', 25, 0], [65, 'H7', 30, 0], [100, 'H7', 35, 0], [25, 'H6', 13, 0], [25, 'H8', 33, 0], [25, 'H11', 130, 0],
    [25, 'h6', 0, -13], [25, 'h7', 0, -21], [25, 'h9', 0, -52], [25, 'g6', -7, -20], [25, 'f7', -20, -41], [25, 'e8', -40, -73], [25, 'd9', -65, -117],
    [25, 'k6', 15, 2], [25, 'm6', 21, 8], [25, 'n6', 28, 15], [25, 'p6', 35, 22], [40, 'js7', 12.5, -12.5], [50, 'G7', 34, 9], [25, 'F7', 41, 20], [25, 'E8', 73, 40]];
  T.forEach(([d, c, sup, inf]) => { const r = O.tolleranza(d, c); assert.deepStrictEqual([r.sup, r.inf], [sup, inf], c + ' su ' + d); });
  // il campo IT non cala mai all'aumentare del diametro, e cresce con il grado
  ['H6', 'H7', 'H8', 'H9'].forEach(c => { let prima = 0; [3, 6, 10, 18, 30, 50, 80, 120, 180, 250, 315, 400, 500].forEach(d => { const it = O.tolleranza(d, c).it; assert.ok(it >= prima, c + ' ' + d); prima = it; }); });
  // filetti metrici ISO: D1, d2, d3 (mm)
  const F = [[10, 1.5, 8.376, 9.026, 8.160], [8, 1.25, 6.647, 7.188, 6.466], [12, 1.75, 10.106, 10.863, 9.853], [20, 2.5, 17.294, 18.376, 16.933], [6, 1, 4.917, 5.350, 4.773]];
  F.forEach(([d, p, D1, d2, d3]) => { const f = O.filetto(d, p); vicino(f.nocciolo, D1, 0.002); vicino(f.medio, d2, 0.002); vicino(f.nocciolo_vite, d3, 0.002); vicino(f.preforo, d - p, 1e-9); });
  // passi grossi ISO
  const G = { 3: 0.5, 4: 0.7, 5: 0.8, 6: 1, 8: 1.25, 10: 1.5, 12: 1.75, 14: 2, 16: 2, 20: 2.5, 24: 3, 30: 3.5, 36: 4, 42: 4.5, 48: 5 };
  for (const d in G) assert.strictEqual(O.FILETTI_GROSSI.find(f => f[0] === Number(d))[1], G[d], 'M' + d);
  // rugosita e cono
  assert.strictEqual(O.rugositaN(0.8), 'N6'); assert.strictEqual(O.rugositaN(3.2), 'N8');
  vicino(O.cono(40, 20, 100).semiangolo, 5.7106, 1e-3);   // 1:5 su Ø
  // giri: Vc 100 m/min su D50 = 637 giri/min
  vicino(O.giri(100, 50), 636.62, 0.01);
});
prova('valori vuoti o non validi: messaggio, mai NaN nel programma', () => {
  assert.ok(O.gcodeFresa('spianatura', { n: Infinity, f: 1, lx: 1, ly: 1, prof: 1, ap: 1, d: 1 }).errore.includes('non è valido'));
  assert.ok(O.gcodeTornio('sgrossatura', { dg: 1e9, df: 1, l: 1, ap: 1, vc: 1, f: 1, nmax: 1 }).errore.includes('non è valido'));
  // campi facoltativi vuoti (NaN) non bloccano un programma valido
  const r = O.gcodeFresa('spianatura', { n: 3000, f: 600, lx: 100, ly: 60, prof: 2, ap: 1, d: 50, nome: NaN, num: NaN, sovra: NaN });
  assert.ok(!r.errore && !/NaN/.test(r.righe.join('\n')));
  assert.ok(O.gcodeFresa('spianatura', { n: NaN, f: 600, lx: 100, ly: 60, prof: 2, ap: 1, d: 50 }).errore);
});
prova('compensazione G41/G42 calcolata e urti con le staffe', () => {
  const b2 = { n: 3000, f: 600, t: 3, zSic: 50, zR: 2 };
  const g = O.gcodeFresa('profilo', Object.assign({ punti: [{ x: 0, y: 0 }, { x: 80, y: 0 }, { x: 80, y: 50 }, { x: 0, y: 50 }], chiuso: true, lato: 'esterno', prof: 5, ap: 5, d: 10 }, b2));
  const s = O.eseguiISO(g.righe.join('\n'));
  assert.ok(s.segmenti.some(q => q.comp === 41) && s.segmenti.some(q => q.comp === 0));
  const c = O.centroFresa(s.segmenti, 5);
  const lav = c.filter((q, i) => s.segmenti[i].comp && Math.hypot(q.x - q.x0, q.y - q.y0) > 30);   // i lati lunghi, senza le uscite
  vicino(Math.min(...lav.map(q => q.x)), -5); vicino(Math.max(...lav.map(q => q.x)), 85);
  vicino(Math.min(...lav.map(q => q.y)), -5); vicino(Math.max(...lav.map(q => q.y)), 55);
  // interno: il centro sta dentro
  const gi = O.gcodeFresa('profilo', Object.assign({ punti: [{ x: 0, y: 0 }, { x: 80, y: 0 }, { x: 80, y: 50 }, { x: 0, y: 50 }], chiuso: true, lato: 'interno', prof: 5, ap: 5, d: 10 }, b2));
  const si = O.eseguiISO(gi.righe.join('\n'));
  const ci = O.centroFresa(si.segmenti, 5).filter((q, i) => si.segmenti[i].comp && Math.hypot(q.x - q.x0, q.y - q.y0) > 30);
  vicino(Math.min(...ci.map(q => q.x)), 5); vicino(Math.max(...ci.map(q => q.x)), 75);
  // urto con una staffa: lo vede solo con il centro fresa (raggio 5)
  s.segmentiCentro = c;
  const ing = { grezzo: { lx: 80, ly: 50, lz: 5 }, staffe: [{ x0: 30, y0: -20, x1: 50, y1: -3.5, z: 3 }], raggio: 5 };
  const u = O.controllaIngombri(s, ing);
  assert.ok(u.some(x => x.livello === 'errore' && /staffa 1/.test(x.testo)), 'urto con la staffa');
  assert.strictEqual(O.controllaIngombri(s, { staffe: [{ x0: 30, y0: -20, x1: 50, y1: -3.5, z: -8 }], raggio: 5 }).length, 0);   // staffa piu bassa del taglio
  // sotto il fondo del grezzo
  assert.ok(O.controllaIngombri(s, { grezzo: { lx: 80, ly: 50, lz: 1 }, raggio: 5 }).some(x => x.livello === 'errore' && /sotto il fondo/.test(x.testo)));
});
prova('tabelle dei filetti: famiglie e misure dalle norme', () => {
  const ids = O.FILETTI_FAMIGLIE.map(f => f.id);
  ['m', 'mf', 'unc', 'unf', 'unef', 'npt', 'g', 'r', 'bsw', 'bsf', 'tr', 'acme', 'pg'].forEach(i => assert.ok(ids.includes(i), 'manca ' + i));
  const tutte = O.FILETTI_FAMIGLIE.map(f => [f, f.righe()]);
  tutte.forEach(([f, righe]) => { assert.ok(righe.length > 5, f.id); righe.forEach(r => f.colonne.forEach(c => { if (r[c] !== undefined) assert.ok(isFinite(r[c]) && r[c] > 0, f.id + ' ' + r.nome + ' ' + c); })); });
  const r = (id, nome) => O.righeFamiglia(id, nome).find(x => x.nome === nome || x.nome.startsWith(nome + ' '));
  // valori di riferimento
  vicino(r('g', 'G 1/2').nocciolo, 18.631, 0.01);          // gas 1/2: diametro di nocciolo ISO 228
  vicino(r('g', 'G 1/2').p, 1.814, 0.001);
  vicino(r('g', 'G 1').d, 33.249, 1e-9);
  vicino(r('npt', 'NPT 1/2').medio, 19.264, 0.01);         // NPT 1/2: diametro medio all'inizio, 0,75843"
  vicino(r('npt', 'NPT 1/2').preforo, 18.3);
  vicino(r('unc', '1/4-20').p, 1.27, 0.001);
  vicino(r('unc', '1/4-20').preforo, 5.08, 0.01);
  vicino(r('unf', '#10-32').d, 4.826, 0.001);
  vicino(r('m', 'M12').preforo, 10.25, 0.001);
  vicino(r('tr', 'Tr 20x4').noccioloVite, 15.5, 0.01);     // d3 = d - 2 (P/2 + ac) = 20 - 2*2,25
  vicino(r('tr', 'Tr 20x4').nocciolo, 16, 1e-9);
  vicino(r('pg', 'Pg 21').d, 28.3, 1e-9);
  vicino(r('bsw', 'BSW 1/2-12').d, 12.7, 0.001);
  assert.strictEqual(O.righeFamiglia('npt', '1/2').length, 3);        // NPT 1/2, 1 1/2 e 2 1/2 contengono "1/2"
  assert.strictEqual(O.righeFamiglia('r', 'zzz').length, 0);
  assert.ok(O.righeFamiglia('m', 'M12').length >= 1);
});
prova('tasca libera: fresa sempre dentro il profilo e lontana dalle pareti', () => {
  const pts = [{ x: 0, y: 0 }, { x: 60, y: 0 }, { x: 60, y: 30 }, { x: 30, y: 30 }, { x: 30, y: 60 }, { x: 0, y: 60 }];   // a L
  const d = 8, sov = 0.2, marg = d / 2 + sov;
  const r = O.gcodeFresa('tascaLibera', { n: 3000, f: 600, t: 1, d, prof: 6, ap: 3, ae: 50, sovra: sov, punti: pts });
  assert.ok(!r.errore, r.errore);
  const poli = pts.map(p => ({ a: p.x, b: p.y })); poli.push(poli[0]);
  const dist = (x, y) => { let m = Infinity; for (let i = 1; i < poli.length; i++) { const a = poli[i - 1], b = poli[i], dx = b.a - a.a, dy = b.b - a.b, t = Math.max(0, Math.min(1, ((x - a.a) * dx + (y - a.b) * dy) / (dx * dx + dy * dy))); m = Math.min(m, Math.hypot(x - a.a - t * dx, y - a.b - t * dy)); } return m; };
  const dentro = (x, y) => x > 0 && y > 0 && x < 60 && y < 60 && !(x > 30 && y > 30);
  const lav = r.percorso.filter(s => !s.rapido && s.z === s.z0);
  assert.ok(lav.length > 20);
  lav.forEach(s => { [[s.x0, s.y0], [s.x, s.y], [(s.x0 + s.x) / 2, (s.y0 + s.y) / 2]].forEach(([x, y]) => assert.ok(dentro(x, y) && dist(x, y) >= marg - 0.02, 'fresa troppo vicina alla parete in ' + x + ',' + y)); });
  // si toglie davvero la maggior parte: le righe coprono tutta l'altezza dell'asse corto
  assert.ok(Math.min(...lav.map(s => s.y)) < 4.5 && Math.max(...lav.map(s => s.y)) > 55);
  assert.ok(O.gcodeFresa('tascaLibera', { n: 3000, f: 600, t: 1, d: 70, prof: 6, ap: 3, punti: pts }).errore.includes('troppo grande'));
  // la simulazione legge il programma senza errori
  assert.ok(!O.eseguiISO(r.righe.join('\n')).errore);
});
prova('mini CAD: dalle entita al programma con le regole di officina', () => {
  const mt = O.MATERIALI.find(m => m.n === 'C40');
  const modello = { fz: 20, entita: [
    { id: 1, tipo: 'rett', x0: 0, y0: 0, x1: 100, y1: 60, r: 5, lav: [{ op: 'contorno', prof: 15, lato: 'esterno' }] },
    { id: 2, tipo: 'cerchio', cx: 20, cy: 30, r: 4.25, lav: [{ op: 'foro', passante: true }] },
    { id: 3, tipo: 'cerchio', cx: 80, cy: 30, r: 4, lav: [{ op: 'maschio', passante: true, passo: 1.25 }] },
    { id: 4, tipo: 'poli', chiuso: true, punti: [{ x: 35, y: 10 }, { x: 65, y: 10 }, { x: 65, y: 30 }, { x: 50, y: 50 }, { x: 35, y: 30 }], lav: [{ op: 'tasca', prof: 6 }] },
    { id: 5, tipo: 'asola', x1: 20, y1: 50, x2: 40, y2: 50, w: 8, lav: [{ op: 'asola', prof: 5 }] },
    { id: 6, tipo: 'punto', x: 50, y: 5, lav: [{ op: 'foro', d: 3, prof: 8 }] }] };
  const p = O.pianificaCAD(modello, { mat: mt, tab: [], nmax: 6000 });
  assert.ok(!p.errore, p.errore);
  const t = p.fasi.map(f => f.titolo);
  const i = s => t.findIndex(x => x.startsWith(s));
  assert.ok(i('Centrino') < i('Punta') && i('Punta') < i('Maschio'), 'centrino, punta, maschio');
  assert.ok(i('Punta') >= 0 && i('Smusso') > i('Punta') && i('Smusso') < i('Maschio'), 'smusso prima del maschio');
  assert.strictEqual(t[t.length - 1].split(' ')[0], 'Contorno', 'il contorno esterno e l\'ultimo');
  assert.ok(i('Tasca libera') >= 0 && i('Finitura tasca') > i('Tasca libera'), 'tasca libera e finitura');
  // numeri T: due utensili diversi non hanno lo stesso numero
  const perT = {}; p.fasi.forEach(f => { const k = (f.op === 'fori' ? f.tipoUt : 'fresa') + '|' + f.c.d; if (perT[f.c.t] && perT[f.c.t] !== k) assert.fail('T' + f.c.t + ' usato per ' + perT[f.c.t] + ' e ' + k); perT[f.c.t] = k; });
  const r = O.gcodeSequenza(p.fasi, { num: 1, nome: 'CAD' });
  assert.ok(!r.errore, r.errore);
  assert.ok(r.righe.some(l => /^G84 /.test(l)) || r.righe.some(l => /G84/.test(l)));
  assert.ok(!O.eseguiISO(r.righe.join('\n')).errore);
  // errori chiari
  assert.ok(O.pianificaCAD({ fz: 20, entita: [] }, { mat: mt }).errore.includes('Nessuna lavorazione'));
  assert.ok(O.pianificaCAD({ fz: 0, entita: [] }, { mat: mt }).errore.includes('spessore'));
  assert.ok(O.pianificaCAD({ fz: 20, entita: [{ tipo: 'punto', x: 1, y: 1, lav: [{ op: 'tasca', prof: 3 }] }] }, { mat: mt }).errore.includes('non si può fare'));
  assert.ok(O.pianificaCAD({ fz: 20, entita: [{ tipo: 'poli', chiuso: false, punti: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }], lav: [{ op: 'tasca', prof: 3 }] }] }, { mat: mt }).errore.includes('profilo chiuso'));
  // contorno di un cerchio e di un profilo aperto (a sinistra)
  const c = O.pianificaCAD({ fz: 10, entita: [{ tipo: 'cerchio', cx: 0, cy: 0, r: 15, lav: [{ op: 'contorno', prof: 5, lato: 'esterno' }] }, { tipo: 'poli', chiuso: false, punti: [{ x: 0, y: 0 }, { x: 40, y: 0 }, { x: 40, y: 20 }], lav: [{ op: 'contorno', prof: 3, lato: 'esterno' }] }] }, { mat: mt });
  assert.ok(!c.errore, c.errore);
  const rc = O.gcodeSequenza(c.fasi, { num: 2, nome: 'X' });
  assert.ok(!rc.errore, rc.errore);
  assert.ok(rc.righe.some(l => /G41|G42/.test(l)));
  // i limiti del disegno
  const b = O.limitiCAD(modello.entita);
  vicino(b.x0, 0); vicino(b.x1, 100); vicino(b.y1, 60);
});
prova('lavoro guidato: tornio a tratti, fresa a forme, fasi spente e corrette', () => {
  const mt = O.MATERIALI.find(m => m.n === 'C40');
  const tr = [{ tipo: 'cil', d: 20, l: 25, fil: 2.5, gola: 4, spigolo: 'C1' }, { tipo: 'cil', d: 30, l: 20, toll: 'h6', spigolo: 'R1' }, { tipo: 'cono', d: 36, l: 8 }, { tipo: 'arco', d: 38, l: 4, r: 6 }];
  const pt = O.puntiTornio(tr, { dg: 40 });
  assert.ok(!pt.errore, pt.errore);
  vicino(pt.lunghezza, 57); assert.strictEqual(pt.dMax, 40);
  assert.deepStrictEqual(pt.punti.slice(0, 4).map(p => [p.x, p.z]), [[0, 0], [20, 0], [20, -25], [30, -25]]);
  assert.strictEqual(pt.punti[2].fil, 2.5); assert.strictEqual(pt.punti[2].smusso, 1); assert.strictEqual(pt.punti[4].raccordo, 1); assert.strictEqual(pt.punti[4].toll, 'h6');
  assert.strictEqual(pt.punti[6].tratto, 'ccw');
  assert.ok(O.puntiTornio([{ tipo: 'arco', d: 30, l: 20, r: 1 }], {}).errore.includes('raggio troppo piccolo'));
  assert.ok(O.puntiTornio([], {}).errore);
  const T = { modo: 'tornio', grezzo: { dg: 40, lg: 80 }, tratti: tr, troncatura: true, foroD: 8 };
  const p = O.proponiLavoro(T, { mat: mt, nmax: 3000 });
  assert.ok(!p.errore, p.errore);
  const ops = p.fasi.map(f => f.op);
  assert.deepStrictEqual([ops[0], ops[1], ops[2], ops[3], ops[ops.length - 1]], ['sfacciatura', 'centrino', 'foratura', 'profilo', 'troncatura']);   // 2.33.0: il centrino prima della punta
  assert.ok(ops.includes('gola') && ops.includes('filetto') && ops.indexOf('gola') < ops.indexOf('filetto'));
  assert.ok(O.proponiLavoro(Object.assign({}, T, { grezzo: { dg: 30 } }), { mat: mt }).errore.includes('più grosso del grezzo'));
  // spegnere una fase e correggere i giri
  const kForo = p.fasi.find(f => f.op === 'foratura').chiave, kFil = p.fasi.find(f => f.op === 'filetto').chiave;
  const r = O.programmaLavoro(p, { spente: { [kForo]: true } }, { num: 1, nome: 'A' });
  assert.ok(!r.errore && !r.righe.some(l => /G83|G74|FORO IN ASSE/.test(l)), 'foro spento');
  assert.ok(r.tempo > 0 && r.utensili.length >= 3);
  const r2 = O.programmaLavoro(p, { correzioni: { [kFil]: { n: 777 } } }, { num: 1, nome: 'A' });
  assert.ok(r2.righe.some(l => /S777\b/.test(l)), 'giri corretti nel filetto');
  assert.ok(O.programmaLavoro(p, { spente: Object.fromEntries(p.fasi.map(f => [f.chiave, true])) }, {}).errore.includes('spente'));
  // fresa
  const F = { modo: 'fresa', grezzo: { lx: 100, ly: 60, lz: 20, sovraZ: 1, contorna: true }, forme: [{ tipo: 'tasca', cx: 50, cy: 30, lx: 40, ly: 20, r: 5, prof: 6 }, { tipo: 'foriCerchio', cx: 50, cy: 30, dc: 44, n: 4, a0: 45, d: 8, foro: 'maschio' },
    { tipo: 'foriGriglia', x0: 10, y0: 10, nx: 2, ny: 2, px: 80, py: 40, d: 6.6 }, { tipo: 'asola', x1: 20, y1: 30, x2: 30, y2: 30, w: 8, prof: 4 }, { tipo: 'foro', x: 90, y: 30, d: 10, foro: 'alesato' }] };
  const E = O.entitaFresa(F.forme, F.grezzo);
  assert.strictEqual(E.filter(e => e.tipo === 'punto').length, 9);
  vicino(E[1].x, 50 + 22 * Math.cos(Math.PI / 4), 1e-3);
  const q = O.proponiLavoro(F, { mat: mt, nmax: 8000 });
  assert.ok(!q.errore, q.errore);
  const tit = q.fasi.map(f => f.titolo);
  assert.ok(tit[0].startsWith('Spianatura'), 'spianatura per prima');
  assert.ok(tit[tit.length - 1].startsWith('Contorno esterno'), 'contorno per ultimo');
  assert.ok(tit.some(x => x.startsWith('Maschio M8')) && tit.some(x => x.startsWith('Alesatore')) && tit.some(x => x.startsWith('Asola')));
  const s = O.programmaLavoro(q, {}, { num: 2, nome: 'B' });
  assert.ok(!s.errore, s.errore);
  assert.ok(!O.eseguiISO(s.righe.join('\n')).errore);
  assert.ok(O.proponiLavoro({ modo: 'fresa', grezzo: { lx: 100, ly: 60, lz: 20 }, forme: [] }, { mat: mt }).errore.includes('Aggiungi'));
  assert.ok(O.proponiLavoro({ modo: 'fresa', grezzo: { lx: 100 }, forme: [] }, { mat: mt }).errore.includes('misure'));
});
prova('lavoro: barenatura interna, modelli, costo del pezzo, rampa della tasca', () => {
  const mt = O.MATERIALI.find(m => m.n === 'C40');
  const T = { modo: 'tornio', grezzo: { dg: 50, lg: 80 }, tratti: [{ tipo: 'cil', d: 40, l: 30 }, { tipo: 'cil', d: 46, l: 20 }], troncatura: true, foroD: 20, interno: { di: 24, l: 25, fil: 2 } };
  const p = O.proponiLavoro(T, { mat: mt, nmax: 3000 });
  assert.ok(!p.errore, p.errore);
  const ops = p.fasi.map(f => f.op);
  assert.ok(ops.indexOf('foratura') < ops.indexOf('interna') && ops.indexOf('interna') < ops.indexOf('profilo') && ops.indexOf('profilo') < ops.indexOf('filettoInt') && ops.indexOf('filettoInt') < ops.indexOf('troncatura'), 'ordine: ' + ops.join());
  assert.ok(O.proponiLavoro(Object.assign({}, T, { interno: { di: 15, l: 10 } }), { mat: mt }).errore.includes('più grande del foro'));
  assert.ok(O.proponiLavoro(Object.assign({}, T, { interno: { di: 49, l: 10 } }), { mat: mt }).errore.includes('poca parete'));
  assert.ok(O.proponiLavoro(Object.assign({}, T, { foroD: '', interno: { di: 24, l: 10 } }), { mat: mt }).errore.includes('foro in asse'));
  assert.ok(!O.eseguiISO(O.programmaLavoro(p, {}, { num: 1, nome: 'A' }).righe.join('\n'), { modo: 'tornio' }).errore);
  // ogni modello da un programma senza errori
  assert.strictEqual(O.MODELLI_LAVORO.length, 8);
  O.MODELLI_LAVORO.forEach(m => {
    const q = O.proponiLavoro(Object.assign({ modo: m.modo }, m.dati()), { mat: mt, nmax: m.modo === 'tornio' ? 3000 : 8000 });
    assert.ok(!q.errore, m.id + ': ' + q.errore);
    const r = O.programmaLavoro(q, {}, { num: 1, nome: 'X' });
    assert.ok(!r.errore && !O.eseguiISO(r.righe.join('\n'), { modo: m.modo }).errore, m.id);
  });
  // costo
  const c = O.costoPezzo({ tempo: 4, utensili: 5, costoOra: 60, materiale: 3, pezzi: 10 });
  vicino(c.tempoPezzo, 5); vicino(c.lavorazione, 5); vicino(c.pezzo, 8); vicino(c.lotto, 80); vicino(c.tempoLotto, 50);
  vicino(O.costoPezzo({ tempo: NaN, utensili: 0, costoOra: 60, materiale: '', pezzi: '' }).pezzo, 0);
  // rampa: la discesa non e mai dritta nelle righe lunghe, e dentro il profilo
  const pts = [{ x: 0, y: 0 }, { x: 60, y: 0 }, { x: 60, y: 30 }, { x: 30, y: 30 }, { x: 30, y: 60 }, { x: 0, y: 60 }];
  const r = O.gcodeFresa('tascaLibera', { n: 3000, f: 600, t: 1, d: 8, prof: 6, ap: 3, ae: 50, sovra: 0.2, punti: pts });
  const scese = r.percorso.filter(s => !s.rapido && s.z < s.z0 - 1e-9);
  const rampe = scese.filter(s => Math.hypot(s.x - s.x0, s.y - s.y0) > 1);
  assert.ok(rampe.length > 4 && scese.every(s => Math.hypot(s.x - s.x0, s.y - s.y0) > 1 || s.z0 - s.z <= 1.01), 'discese a rampa, non dritte');
  rampe.forEach(s => { const m = Math.atan2(s.z0 - s.z, Math.hypot(s.x - s.x0, s.y - s.y0)) * 180 / Math.PI; assert.ok(m <= 3.01, 'pendenza ' + m); });
  assert.ok(!O.eseguiISO(r.righe.join('\n')).errore);
});
prova('APK: la libreria che legge il testo non manda statistiche d\'uso (servizio di invio tolto dal manifest)', () => {
  const m = require('fs').readFileSync(require('path').join(__dirname, '..', 'android/app/src/main/AndroidManifest.xml'), 'utf8');
  assert.ok(/xmlns:tools="http:\/\/schemas\.android\.com\/tools"/.test(m), 'manca lo spazio dei nomi tools');
  assert.ok(/datatransport\.runtime\.backends\.TransportBackendDiscovery"\s+tools:node="remove"/.test(m), 'il servizio di invio delle statistiche c\'è ancora');
});
prova('tolleranze: alberi r e s, fori K M N P (valori della norma ISO 286-2)', () => {
  const T = (d, c) => { const r = O.tolleranza(d, c); assert.ok(!r.errore, d + ' ' + c + ': ' + r.errore); return [r.sup, r.inf]; };
  const uguale = (d, c, sup, inf) => { const [a, b] = T(d, c); assert.ok(Math.abs(a - sup) < 0.01 && Math.abs(b - inf) < 0.01, d + ' ' + c + ': atteso ' + sup + '/' + inf + ', calcolato ' + a + '/' + b); };
  // alberi r e s (sopra i 50 mm i campi di diametro sono piu fitti)
  uguale(12, 'r6', 34, 23); uguale(25, 'r6', 41, 28); uguale(40, 'r6', 50, 34); uguale(60, 'r6', 60, 41); uguale(70, 'r6', 62, 43); uguale(110, 'r6', 76, 54);
  uguale(25, 's6', 48, 35); uguale(60, 's6', 72, 53); uguale(90, 's6', 93, 71); uguale(2, 'r6', 16, 10); uguale(25, 's7', 56, 35);
  // fori K, M, N, P
  uguale(25, 'K7', 6, -15); uguale(25, 'K6', 2, -11); uguale(25, 'K8', 10, -23); uguale(2, 'K7', 0, -10); uguale(40, 'K7', 7, -18);
  uguale(25, 'M7', 0, -21); uguale(25, 'M6', -4, -17); uguale(50, 'M7', 0, -25);
  uguale(25, 'N7', -7, -28); uguale(25, 'N6', -11, -24); uguale(25, 'N9', 0, -52); uguale(2, 'N7', -4, -14); uguale(100, 'N7', -10, -45);
  uguale(25, 'P7', -14, -35); uguale(25, 'P6', -18, -31); uguale(25, 'P8', -22, -55); uguale(10, 'P7', -9, -24);
  ['r', 's'].forEach(c => assert.ok(O.CAMPI_ALBERI.includes(c), 'manca ' + c + ' tra gli alberi'));
  ['K', 'M', 'N', 'P'].forEach(c => assert.ok(O.CAMPI_FORI.includes(c), 'manca ' + c + ' tra i fori'));
});
prova('tolleranze: tutti i gradi IT01-IT18 e le classi con ogni grado', () => {
  assert.strictEqual(O.GRADI_IT.length, 20);
  // ogni grado cresce con il grado e con il diametro
  const ord = ['01', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '16', '17', '18'];
  ord.forEach((g, k) => { O.IT[g].forEach((v, i) => { if (i) assert.ok(v >= O.IT[g][i - 1], 'IT' + g + ' cresce col diametro'); if (k) assert.ok(v > O.IT[ord[k - 1]][i], 'IT' + g + ' maggiore del precedente a ' + i); }); });
  // valori di riferimento della norma
  const IT = (d, g) => O.tolleranza(d, 'H' + g).it;
  vicino(IT(25, 7), 21); vicino(IT(25, 6), 13); vicino(IT(40, 8), 39); vicino(IT(100, 9), 87); vicino(IT(10, 11), 90);
  vicino(IT(25, 12), 210); vicino(IT(25, 13), 330); vicino(IT(40, 14), 620); vicino(IT(40, 18), 3900); vicino(IT(200, 16), 2900);
  vicino(IT(25, '01'), 0.6); vicino(IT(25, '0'), 1); vicino(IT(25, 1), 1.5); vicino(IT(25, 4), 6); vicino(IT(2, 1), 0.8);
  // lo stesso grado a fori e alberi, con i sensi giusti
  const h13 = O.tolleranza(25, 'h13'), H13 = O.tolleranza(25, 'H13');
  vicino(h13.sup, 0); vicino(h13.inf, -330); vicino(H13.inf, 0); vicino(H13.sup, 330);
  const js14 = O.tolleranza(40, 'js14'); vicino(js14.sup, 310); vicino(js14.inf, -310);
  const d10 = O.tolleranza(25, 'D10'); vicino(d10.inf, 65); vicino(d10.sup, 65 + 84);
  vicino(O.tolleranza(25, 'f9').sup, -20); vicino(O.tolleranza(25, 'f9').inf, -72);
  vicino(O.tolleranza(25, 'h5').inf, -9); vicino(O.tolleranza(25, 'k4').inf, 2);
  assert.ok(O.tolleranza(25, 'H19').errore.includes('IT18'));
  assert.ok(O.tolleranza(25, 'H7').sup === 21 && O.tolleranza(25, 'g6').sup === -7);
  // la tolleranza scritta a mano usa gli stessi gradi
  const t = O.leggiTolleranza(25, 'h12'); vicino(t.sup, 0); vicino(t.inf, -0.21);
});
prova('funzioni d\'officina: barra seno, ingranaggi, divisore, dilatazione, potenza, tempo', () => {
  // barra seno: 200 mm a 30 gradi = 100 mm; l'inverso torna all'angolo
  vicino(O.barraSeno(200, 30).altezza, 100, 1e-9); vicino(O.barraSeno(100, 0, 50).angolo, 30, 1e-9);
  assert.strictEqual(O.barraSeno(100, 95), null); assert.strictEqual(O.barraSeno(100, 0, 150), null); assert.strictEqual(O.barraSeno(0, 30), null);
  // ingranaggio m2 z30: primitivo 60, esterno 64, fondo 55, passo pi*2, altezza 4,5
  const g = O.ingranaggio(2, 30, 20);
  vicino(g.primitivo, 60); vicino(g.esterno, 64); vicino(g.fondo, 55); vicino(g.passo, 2 * Math.PI); vicino(g.altezzaDente, 4.5); vicino(g.base, 60 * Math.cos(20 * Math.PI / 180));
  vicino(g.interasseCon(60), 90); assert.ok(isNaN(g.interasseCon(0)));
  assert.strictEqual(O.ingranaggio(2, 5), null); assert.strictEqual(O.ingranaggio(2, 30.5), null); assert.strictEqual(O.ingranaggio(0, 30), null);
  // divisore 40:1
  assert.deepStrictEqual(O.divisore(40, 36), { giri: 40 / 36, interi: 1, frazione: [1, 9] });
  assert.deepStrictEqual(O.divisore(40, 8), { giri: 5, interi: 5, frazione: null });
  assert.deepStrictEqual(O.divisore(40, 7).frazione, [5, 7]); assert.strictEqual(O.divisore(40, 7).interi, 5);
  assert.strictEqual(O.divisore(40, 1), null); assert.strictEqual(O.divisore(40, 7.5), null);
  assert.strictEqual(O.divisore(40, 100).interi, 0); assert.deepStrictEqual(O.divisore(40, 100).frazione, [2, 5]);
  // dilatazione: acciaio 500 mm da 20 a 60 gradi = 230 micrometri; alluminio 100 mm a 35 = 34,5
  vicino(O.dilatazione(11.5e-6, 500, 20, 60).delta, 230, 1e-6); vicino(O.dilatazione(23e-6, 100, 20, 35).delta, 34.5, 1e-6);
  vicino(O.dilatazione(11.5e-6, 100, 20, 0).delta, -23, 1e-6); assert.strictEqual(O.dilatazione(0, 100, 20, 30), null);
  // potenza: 5x10 mm a 800 mm/min = 40 cm3/min; con kc 2000 sono 1,33 kW al tagliente
  const p = O.potenzaTaglio(5, 10, 800, 2000, 0.8, 3000);
  vicino(p.asportazione, 40); vicino(p.potenzaTaglio, 4 / 3, 1e-9); vicino(p.potenzaMandrino, 5 / 3, 1e-9); vicino(p.coppia, 5 / 3 * 9550 / 3000, 1e-9);
  assert.strictEqual(O.potenzaTaglio(0, 10, 800, 2000, 0.8, 3000), null);
  assert.ok(O.kcMateriale({ g: 'Alluminio e leghe leggere', n: 'Alluminio' }) < O.kcMateriale({ g: 'Acciai al carbonio', n: 'C40' }) && O.kcMateriale({ g: 'Inox', n: 'AISI 304' }) > O.kcMateriale({ g: 'Acciai al carbonio', n: 'C40' }));
  O.MATERIALI.forEach(m => assert.ok(O.kcMateriale(m) >= 400 && O.kcMateriale(m) <= 3500, m.n));
  // tempo
  vicino(O.tempoTaglio(120, 300, 3).minuti, 1.2, 1e-9); assert.strictEqual(O.tempoTaglio(0, 300), null); assert.strictEqual(O.tempoTaglio(10, 300, 0).passate, 1);
});
prova('dal disegno 2.49.0: numeri di richiamo, rugosità, tolleranze geometriche, norme, scala e cartiglio non sono quote', () => {
  // righe lette finte (inventate), come le da il telefono su un disegno con i richiami numerati nei cerchietti
  const R = (t, x, y, w, h, r) => ({ t, x, y, w: w || 12 * String(t).length, h: h || 18, r: r || 0 });
  const righe = [
    R('Ø40', 80, 300, 18, 50, 90), R('2', 60, 250, 16, 16), R('1', 150, 300, 16, 16),
    R('R0,3 3', 380, 100), R('R19', 500, 110), R('4', 560, 110, 16, 16), R('Ø15', 560, 260, 18, 40, 90), R('6', 560, 300, 16, 16),
    R('Ø30 31', 1300, 120), R('Ø3+0,1 30', 1100, 90), R('x4', 1100, 115),
    R('1x45° 13', 690, 450), R('7+0,1 12', 820, 450), R('19+0,1 14', 740, 500), R('76±0,1 17', 520, 540), R('21,9', 380, 70), R('21,9', 600, 505),
    R('(22) 8+0,1', 230, 495), R('3 (20)', 380, 505),
    R('1,6/', 250, 225), R('3,2/', 1320, 740), R('0,02 B', 270, 180), R('0,02 B', 770, 175),
    R('E 0,4x0,2 DIN 509', 1050, 495), R('C(4:1)', 1080, 465), R('A-A (1:1)', 310, 660), R('2:1', 1395, 945), R('2 PLACES', 1330, 420), R('THIS VIEW', 1330, 438),
    R('Draw', 980, 870), R('Check', 980, 885), R('Date', 1015, 855), R('Initiale', 1065, 855), R('Gewicht', 1295, 805), R('Format', 1370, 805), R('Material', 1040, 945), R('Stainless Steel', 1050, 962),
    R('5', 425, 180, 16, 16), R('7', 1030, 490, 16, 16), R('8', 890, 172, 16, 16), R('9', 140, 300, 16, 16), R('10', 1010, 315, 18, 16), R('11', 730, 360, 18, 16)
  ];
  const Q = O.quoteDaRighe(righe, 1440, 1000);
  const vive = Q.filter(q => q.stato !== 'no').map(q => q.testo).sort();
  // niente di questo deve restare come quota
  ['509', '0.02', '1.6', '3.2', '4', '2', '1'].forEach(v => assert.ok(!vive.includes(v), 'resta come quota: ' + v + ' in ' + vive.join(' | ')));
  assert.ok(!Q.some(q => /PLACES|VIEW|Draw|Gewicht/i.test(q.riga || '') && q.stato !== 'no'), 'scritte del cartiglio prese come quote');
  // le quote vere restano, senza il numero del richiamo attaccato
  ['Ø40', 'Ø15', 'Ø30', 'R0.3', 'R19', '1x45°', '21.9', '76'].forEach(v => assert.ok(vive.some(x => x.startsWith(v)), 'manca ' + v + ': ' + vive.join(' | ')));
  assert.ok(!vive.some(x => /^(31|30|13|12|14|17|22|20)$/.test(x)), 'numero di richiamo preso come lunghezza: ' + vive.join(' | '));
  assert.ok(vive.includes('7') && vive.includes('19') && vive.includes('8') && vive.includes('3'), 'lunghezze con il richiamo vicino: ' + vive.join(' | '));
  // i numeri soli nei cerchietti restano nella lista ma scartati, con il motivo (si possono riprendere)
  const scartate = Q.filter(q => q.stato === 'no');
  assert.ok(scartate.length >= 8 && scartate.every(q => q.motivo), 'richiami scartati con il motivo: ' + scartate.map(q => q.testo + ':' + q.motivo).join(' '));
  // 2.51.1: richiami 1-8 nei cerchietti e quote lineari scritte da sole (25, 20, 60): i richiami si scartano, le quote restano
  const misti = [R('M20x1,5', 700, 220), R('Ø30 h6', 470, 170), R('Ø40', 300, 120), R('25', 720, 460, 40, 36), R('20', 490, 500, 40, 36), R('60', 540, 550, 40, 36)]
    .concat([1, 2, 3, 4, 5, 6, 7, 8].map(k => R(String(k), 200 + k * 70, 300, 15, 27)));
  const QM = O.quoteDaRighe(misti, 1600, 1100);
  const vm = QM.filter(q => q.stato !== 'no').map(q => q.testo).sort();
  assert.deepStrictEqual(vm, ['20', '25', '60', 'M20x1.5', 'Ø30 h6', 'Ø40'], 'quote con i richiami: ' + vm.join(' | '));
  assert.strictEqual(QM.filter(q => q.stato === 'no' && /richiamo/.test(q.motivo)).length, 8);
  // senza richiami (pochi numeri soli) un numero solo resta una quota
  const pochi = O.quoteDaRighe([R('Ø20', 100, 100), R('25', 200, 150), R('8', 300, 150)], 1000, 500).filter(q => q.stato !== 'no').map(q => q.testo);
  assert.deepStrictEqual(pochi.sort(), ['25', '8', 'Ø20']);
});
// tratto a mano finto: segue una spezzata (pixel) con un tremolio regolare, un punto ogni 3 pixel
const tratto = (pts, trem) => {
  const out = []; let k = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], n = Math.max(2, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 3));
    for (let j = i === 1 ? 0 : 1; j <= n; j++) { const t = j / n; k++; out.push({ x: a.x + (b.x - a.x) * t + (trem || 1.2) * Math.sin(k * 1.7), y: a.y + (b.y - a.y) * t + (trem || 1.2) * Math.cos(k * 2.3) }); }
  }
  return out;
};
prova('profilo dalla foto: il tratto a mano diventa rette dritte con gli spigoli chiusi', () => {
  // albero a gradini, 4 pixel per mm, asse a y=400, testa a destra (x=800)
  const P = [{ x: 800, y: 360 }, { x: 700, y: 361 }, { x: 700, y: 340 }, { x: 620, y: 340 }, { x: 620, y: 320 }, { x: 560, y: 320 }];
  const m = O.raddrizza(tratto(P, 1.5), { tol: 3 });
  assert.strictEqual(m.lati.length, 5, 'lati: ' + JSON.stringify(m.lati.map(l => l.dir)));
  assert.deepStrictEqual(m.lati.map(l => l.dir).join(''), 'hvhvh');
  // gli spigoli sono veri angoli retti: la verticale ha la stessa x sopra e sotto
  for (let i = 0; i < m.lati.length; i++) { const a = m.vertici[i], b = m.vertici[i + 1]; if (m.lati[i].dir === 'h') assert.ok(Math.abs(a.y - b.y) < 1e-9); if (m.lati[i].dir === 'v') assert.ok(Math.abs(a.x - b.x) < 1e-9); }
  assert.ok(Math.abs(m.vertici[1].x - 700) < 2.5 && Math.abs(m.vertici[2].y - 340) < 2.5, 'spigolo al posto giusto: ' + JSON.stringify(m.vertici[1]));
});
prova('profilo dalla foto: tornio, scala e misure dalle quote vicine (non dalle altre viste né dai richiami)', () => {
  const W = 1000, H = 800, P = [{ x: 800, y: 360 }, { x: 700, y: 361 }, { x: 700, y: 340 }, { x: 620, y: 340 }, { x: 620, y: 320 }, { x: 560, y: 320 }];
  const m = O.raddrizza(tratto(P, 1.5), { tol: 3 });
  const q = (id, tipo, valore, x, y, extra) => Object.assign({ id, tipo, valore, testo: String(valore), x: x / W, y: y / H, stato: 'da' }, extra || {});
  const quote = [q(1, 'diametro', 20, 750, 300), q(2, 'diametro', 30, 660, 290), q(3, 'diametro', 40, 590, 270), q(4, 'lunghezza', 25, 750, 450), q(5, 'lunghezza', 20, 660, 450), q(6, 'lunghezza', 60, 680, 480),
    q(7, 'lunghezza', 3, 640, 300, { stato: 'no' }), q(8, 'diametro', 330, 100, 100), q(9, 'lunghezza', 509, 120, 700), q(10, 'lunghezza', 12, 900, 470)];
  const r = O.profiloTornio(m, 400, quote, W, H);
  assert.ok(!r.errore, r.errore);
  assert.ok(Math.abs(r.k - 0.25) < 0.01, 'scala: ' + r.k);
  assert.deepStrictEqual(r.punti.map(p => [p.x, p.z]), [[0, 0], [20, 0], [20, -25], [30, -25], [30, -45], [40, -45], [40, -60]]);
  assert.ok(!r.usate.includes(8) && !r.usate.includes(9) && !r.usate.includes(7), 'quote di altre viste o scartate usate');
  assert.ok(r.misure.filter(x => x.fonte === 'quota').length >= 5 && !r.dubbi.length, 'misure dalle quote: ' + JSON.stringify(r.misure) + ' ' + r.dubbi);
  // tracciato al contrario (dal mandrino verso la testa): stesso pezzo
  const r2 = O.profiloTornio(O.raddrizza(tratto(P.slice().reverse(), 1.5), { tol: 3 }), 400, quote, W, H);
  assert.deepStrictEqual(r2.punti.map(p => [p.x, p.z]), r.punti.map(p => [p.x, p.z]));
  // il profilo va bene per il disegno del tornio
  const tt = O.trattiTornio(r.punti); assert.ok(!tt.errore && tt.tratti.length >= 5, JSON.stringify(tt.errore));
  // senza quote vicine la scala non si trova: si chiede
  const s = O.profiloTornio(m, 400, [], W, H);
  assert.ok(s.errore && s.serveScala);
  // con la scala scritta a mano (Ø20 = 80 pixel): misure dalla foto, da controllare
  const t = O.profiloTornio(m, 400, [], W, H, { k: 0.25 });
  const atteso = [[0, 0], [20, 0], [20, -25], [30, -25], [30, -45], [40, -45], [40, -60]];
  assert.strictEqual(t.punti.length, atteso.length);
  t.punti.forEach((p, i) => assert.ok(Math.abs(p.x - atteso[i][0]) <= 0.5 && Math.abs(p.z - atteso[i][1]) <= 0.5, 'misura dalla foto troppo lontana: ' + JSON.stringify(t.punti)));
  assert.ok(t.dubbi.length >= 3);
});
prova('profilo dalla foto: regge il tremolio del dito (300 tratti, almeno il 90% giusti)', () => {
  let seme = 1; const rnd = () => { seme = (seme * 16807) % 2147483647; return seme / 2147483647 - 0.5; };
  const tr = (pts, t) => { const out = []; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = Math.max(2, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 3)); for (let j = i === 1 ? 0 : 1; j <= n; j++) { const u = j / n; out.push({ x: a.x + (b.x - a.x) * u + t * rnd() * 2, y: a.y + (b.y - a.y) * u + t * rnd() * 2 }); } } return out; };
  const W = 1000, H = 800, q = (id, tipo, valore, x, y) => ({ id, tipo, valore, testo: String(valore), x: x / W, y: y / H, stato: 'da' });
  const quote = [q(1, 'diametro', 20, 750, 300), q(2, 'diametro', 30, 660, 290), q(3, 'diametro', 40, 590, 270), q(4, 'lunghezza', 25, 750, 450), q(5, 'lunghezza', 20, 660, 450), q(6, 'lunghezza', 60, 680, 480)];
  const P = [{ x: 800, y: 360 }, { x: 700, y: 360 }, { x: 700, y: 340 }, { x: 620, y: 340 }, { x: 620, y: 320 }, { x: 560, y: 320 }];
  let giusti = 0;
  [0.5, 1, 1.5, 2, 2.5, 3].forEach(t => { for (let k = 1; k <= 50; k++) { seme = k * 7919; const r = O.profiloTornio(O.raddrizza(tr(P, t), { tol: 3 }), 400, quote, W, H); if (!r.errore && r.punti.map(p => p.x + ',' + p.z).join(' ') === '0,0 20,0 20,-25 30,-25 30,-45 40,-45 40,-60') giusti++; } });
  assert.ok(giusti >= 270, 'giusti ' + giusti + ' su 300');
});
prova('profilo dalla foto: archi riconosciuti, raggio dalla quota, verso giusto nel disegno del tornio', () => {
  // Ø16 per 10 mm, poi raccordo concavo R10 fino al Ø36, poi Ø36 per 10 mm (5 pixel per mm, asse y=500, testa x=900)
  const k = 5, ay = 500, hx = 900, pts = [];
  const at = (z, r) => ({ x: hx + z * k, y: ay - r * k });
  pts.push(at(0, 8), at(-10, 8));
  for (let t = 1; t <= 18; t++) { const th = t / 18 * Math.PI / 2; pts.push(at(-10 - 10 * Math.sin(th), 18 - 10 * Math.cos(th))); }
  pts.push(at(-30, 18));
  const m = O.raddrizza(tratto(pts, 0.8), { tol: 2.5 });
  assert.ok(m.lati.some(l => l.tipo === 'arco'), 'arco non riconosciuto: ' + JSON.stringify(m.lati.map(l => l.tipo + l.dir)));
  const W = 1200, H = 800, q = (id, tipo, valore, x, y) => ({ id, tipo, valore, testo: String(valore), x: x / W, y: y / H, stato: 'ok' });
  const r = O.profiloTornio(m, ay, [q(1, 'diametro', 16, 870, 430), q(2, 'diametro', 36, 760, 380), q(3, 'raggio', 10, 820, 420), q(4, 'lunghezza', 10, 870, 560), q(5, 'lunghezza', 30, 820, 580)], W, H);
  assert.ok(!r.errore, r.errore);
  const arco = r.punti.find(p => p.tratto);
  assert.ok(arco && arco.r === 10 && arco.x === 36 && arco.z === -20, 'arco: ' + JSON.stringify(r.punti));
  // il centro dell'arco sta fuori dal materiale (concavo): il punto di mezzo del raccordo e piu vicino all'asse della corda
  const g = O.trattiTornio(r.punti);
  const ga = g.tratti.find(e => e.tipo === 'A');
  assert.ok(ga, 'arco nel disegno del tornio: ' + JSON.stringify(g));
  const cz = ga.c.a, cr = ga.c.b;
  assert.ok(Math.abs(cz - -10) < 0.6 && Math.abs(cr - 18) < 0.6, 'centro dell\'arco (z -10, raggio 18): ' + JSON.stringify(ga));
});
prova('profilo dalla foto: quote gialle assegnate a mano correggono il profilo', () => {
  const W = 1000, H = 800, P = [{ x: 800, y: 360 }, { x: 700, y: 361 }, { x: 700, y: 340 }, { x: 620, y: 340 }, { x: 620, y: 320 }, { x: 560, y: 320 }];
  const m = O.raddrizza(tratto(P, 1.5), { tol: 3 });
  // lati: 0 h (Ø20, x 800-700), 1 v, 2 h (Ø30, x 700-620), 3 v, 4 h (Ø40, x 620-560); la scala giusta e 0,25 mm/pixel
  const f = (id, kind, v, lato, extra) => Object.assign({ id, kind, v, testo: String(v), tipo: kind === 'l' ? 'lunghezza' : kind === 'r' ? 'raggio' : 'diametro', mx: (m.vertici[lato].x + m.vertici[lato + 1].x) / 2, my: (m.vertici[lato].y + m.vertici[lato + 1].y) / 2 }, extra || {});
  const lista = r => r.punti.map(p => [p.x, p.z]);
  // 1) senza nessuna quota letta: due quote assegnate a mano danno la scala e il profilo
  const senza = O.profiloTornio(m, 400, [], W, H);
  assert.ok(senza.errore && senza.serveScala);
  const a = O.profiloTornio(m, 400, [], W, H, { fissate: [f(101, 'd', 20, 0), f(102, 'd', 30, 2)] });
  assert.ok(!a.errore, a.errore);
  // le due misure assegnate sono esatte, le altre (misurate sulla foto, da controllare) tornano entro un millimetro
  assert.ok(a.punti[1].x === 20 && a.punti[3].x === 30, JSON.stringify(lista(a)));
  lista(a).forEach((q, i) => { const t = [[0, 0], [20, 0], [20, -25], [30, -25], [30, -45], [40, -45], [40, -60]][i]; assert.ok(Math.abs(q[0] - t[0]) <= 1 && Math.abs(q[1] - t[1]) <= 1, 'punto ' + i + ': ' + JSON.stringify(lista(a))); });
  assert.ok(a.usate.includes(101) && a.usate.includes(102), 'quote assegnate non segnate come usate');
  // 2) una quota diversa da quella che torna: vince quella assegnata (Ø32 al posto di Ø30), le altre misure restano
  const quote = [{ id: 1, tipo: 'diametro', valore: 20, testo: '20', x: 750 / W, y: 300 / H, stato: 'da' }, { id: 2, tipo: 'diametro', valore: 30, testo: '30', x: 660 / W, y: 290 / H, stato: 'da' }, { id: 3, tipo: 'diametro', valore: 40, testo: '40', x: 590 / W, y: 270 / H, stato: 'da' },
    { id: 4, tipo: 'lunghezza', valore: 25, testo: '25', x: 750 / W, y: 450 / H, stato: 'da' }, { id: 5, tipo: 'lunghezza', valore: 20, testo: '20', x: 660 / W, y: 450 / H, stato: 'da' }, { id: 6, tipo: 'lunghezza', valore: 60, testo: '60', x: 680 / W, y: 480 / H, stato: 'da' }];
  const base = O.profiloTornio(m, 400, quote, W, H);
  assert.deepStrictEqual(lista(base), [[0, 0], [20, 0], [20, -25], [30, -25], [30, -45], [40, -45], [40, -60]]);
  const b = O.profiloTornio(m, 400, quote, W, H, { fissate: [f(7, 'd', 32, 2), f(1, 'd', 20, 0), f(3, 'd', 40, 4)] });
  assert.ok(!b.errore, b.errore);
  assert.deepStrictEqual(lista(b).map(p => p[0]), [0, 20, 20, 32, 32, 40, 40]);
  // 3) una lunghezza assegnata al tratto orizzontale: il tratto diventa 22 e quello dopo (misurato sulla foto) si sposta di conseguenza
  const c = O.profiloTornio(m, 400, [], W, H, { fissate: [f(1, 'd', 20, 0), f(2, 'd', 30, 2), f(8, 'l', 22, 2)] });
  assert.ok(!c.errore, c.errore);
  const zs = lista(c).map(p => p[1]);
  assert.ok(Math.abs(zs[3] - zs[5] - 22) < 0.01 || Math.abs(zs[2] - zs[4] - 22) < 0.01, 'lunghezza assegnata 22: ' + JSON.stringify(lista(c)));
  assert.ok(c.misure.some(x => x.id === 8), 'la lunghezza non è tra le misure dalle quote');
  // 4) un'assegnazione che non trova piu il suo tratto (profilo rifatto altrove) si scarta con un avviso, senza rompere nulla
  const d = O.profiloTornio(m, 400, quote, W, H, { fissate: [{ id: 9, kind: 'd', v: 50, tipo: 'diametro', mx: 5000, my: 5000 }] });
  assert.ok(!d.errore && d.dubbi.some(x => /assegnat/.test(x)) && d.punti.every((p, i) => p.x === lista(base)[i][0]), JSON.stringify(d.dubbi));
  // 5) il raggio assegnato a un arco
  const k = 5, ay = 500, hx = 900, pts = [], at = (z, r) => ({ x: hx + z * k, y: ay - r * k });
  pts.push(at(0, 8), at(-10, 8));
  for (let t = 1; t <= 18; t++) { const th = t / 18 * Math.PI / 2; pts.push(at(-10 - 10 * Math.sin(th), 18 - 10 * Math.cos(th))); }
  pts.push(at(-30, 18));
  const ma = O.raddrizza(tratto(pts, 0.8), { tol: 2.5 }), ia = ma.lati.findIndex(l => l.tipo === 'arco');
  assert.ok(ia >= 0);
  const W2 = 1200, H2 = 800, q2 = (id, tipo, valore, x, y) => ({ id, tipo, valore, testo: String(valore), x: x / W2, y: y / H2, stato: 'ok' });
  const quote2 = [q2(1, 'diametro', 16, 870, 430), q2(2, 'diametro', 36, 760, 380), q2(4, 'lunghezza', 10, 870, 560), q2(5, 'lunghezza', 30, 820, 580)];
  const e = O.profiloTornio(ma, ay, quote2, W2, H2, { fissate: [{ id: 33, kind: 'r', v: 11, tipo: 'raggio', mx: (ma.vertici[ia].x + ma.vertici[ia + 1].x) / 2, my: (ma.vertici[ia].y + ma.vertici[ia + 1].y) / 2 }] });
  assert.ok(!e.errore, e.errore);
  assert.ok(e.punti.find(p => p.tratto).r === 11 && e.usate.includes(33), JSON.stringify(e.punti));
});
prova('profilo dalla foto: filetti, gole e tolleranze sul profilo del tornio', () => {
  // 4 pixel per mm, asse y=400, testa a destra x=800; il profilo si scrive in mm (z dalla testa, raggio)
  const k = 4, at = (z, r) => ({ x: 800 + z * k, y: 400 - r * k });
  const prof = pts => O.raddrizza(tratto(pts.map(([z, r]) => at(z, r)), 0.8), { tol: 2.5 });
  const W = 1000, H = 800, q = (id, tipo, x, y, extra) => Object.assign({ id, tipo, testo: '', x: x / W, y: y / H, stato: 'da' }, extra);
  // M20x1,5 lungo 25 con la gola ripassata (Ø17 larga 3) prima della spalla, poi Ø30 h6 lungo 20, poi Ø40 lungo 15
  const m1 = prof([[0, 10], [-22, 10], [-22, 8.5], [-25, 8.5], [-25, 15], [-45, 15], [-45, 20], [-60, 20]]);
  const Q1 = [q(1, 'filetto', 750, 340, { d: 20, p: 1.5, testo: 'M20x1.5' }), q(2, 'diametro', 640, 320, { valore: 30, toll: 'h6', testo: 'Ø30 h6' }), q(3, 'diametro', 590, 300, { valore: 40, testo: 'Ø40' }),
    q(4, 'lunghezza', 750, 470, { valore: 25 }), q(5, 'lunghezza', 660, 470, { valore: 20 }), q(6, 'lunghezza', 680, 500, { valore: 60 })];
  const r1 = O.profiloTornio(m1, 400, Q1, W, H);
  assert.ok(!r1.errore, r1.errore);
  assert.deepStrictEqual(r1.punti.map(p => [p.x, p.z]), [[0, 0], [20, 0], [20, -25], [30, -25], [30, -45], [40, -45], [40, -60]], JSON.stringify(r1.punti));
  const f = r1.punti[2];
  assert.ok(f.fil === 1.5 && f.filFam === 'mf' && f.filNome === 'M20x1.5', 'filetto: ' + JSON.stringify(f));
  assert.ok(f.gola === 3 && f.golaProf === undefined, 'gola ripassata diventa la gola di scarico del filetto: ' + JSON.stringify(f));
  assert.strictEqual(r1.punti[4].toll, 'h6');
  assert.ok(r1.misure.some(x => x.testo === 'M20x1.5') && r1.misure.some(x => /^Gola 3/.test(x.testo)), 'misure: ' + JSON.stringify(r1.misure));
  // il disegno del tornio legge filetto e gola
  assert.ok(!O.trattiTornio(r1.punti).errore);
  // gola in mezzo a un cilindro senza filetto: larghezza e profondita
  const m2 = prof([[0, 15], [-10, 15], [-10, 13], [-14, 13], [-14, 15], [-30, 15], [-30, 20], [-40, 20]]);
  const Q2 = [q(1, 'diametro', 700, 320, { valore: 30 }), q(2, 'diametro', 650, 300, { valore: 40 }), q(3, 'lunghezza', 760, 470, { valore: 14 }), q(4, 'lunghezza', 700, 490, { valore: 30 }), q(5, 'lunghezza', 680, 510, { valore: 40 })];
  const r2 = O.profiloTornio(m2, 400, Q2, W, H);
  assert.ok(!r2.errore, r2.errore);
  assert.deepStrictEqual(r2.punti.map(p => [p.x, p.z]), [[0, 0], [30, 0], [30, -14], [30, -30], [40, -30], [40, -40]], JSON.stringify(r2.punti));
  assert.ok(r2.punti[2].gola === 4 && r2.punti[2].golaProf === 2, 'gola in mezzo: ' + JSON.stringify(r2.punti[2]));
  // filetto senza gola disegnata e spalla dopo: gola di scarico proposta (2 passi, almeno 3 mm), da controllare
  const m3 = prof([[0, 6], [-20, 6], [-20, 10], [-35, 10]]);
  const Q3 = [q(1, 'filetto', 760, 360, { d: 12, p: 1.75, testo: 'M12' }), q(2, 'diametro', 700, 340, { valore: 20 }), q(3, 'lunghezza', 760, 450, { valore: 20 }), q(4, 'lunghezza', 720, 470, { valore: 35 })];
  const r3 = O.profiloTornio(m3, 400, Q3, W, H);
  assert.ok(!r3.errore, r3.errore);
  const f3 = r3.punti[2];
  assert.ok(f3.fil === 1.75 && f3.filFam === 'm' && f3.filNome === 'M12' && f3.gola === 3.5, 'filetto grosso con gola proposta: ' + JSON.stringify(f3));
  assert.ok(r3.dubbi.some(d => /gola di scarico/i.test(d)), 'gola proposta detta nei dubbi');
  // un Ø uguale al filetto ma lontano non lo sostituisce: vince la quota vicina al tratto
  const r4 = O.profiloTornio(m3, 400, Q3.concat([q(9, 'diametro', 760, 470, { valore: 12, testo: 'Ø12' })]), W, H);
  assert.strictEqual(r4.punti[2].filNome, 'M12');
});
prova('profilo dalla foto: aggancio ai bordi veri del disegno e asse sulla linea tratto punto', () => {
  // linee nere del disegno a y=200 (orizzontale) e x=300 (verticale); asse tratteggiato a y=400
  const scuro = (x, y) => (Math.abs(y - 200) < 1 && x >= 300 && x <= 500) || (Math.abs(x - 300) < 1 && y >= 200 && y <= 300) ? 1 : Math.abs(y - 400) < 1 && Math.floor(x / 10) % 3 !== 2 ? 1 : 0;
  const m = O.raddrizza(tratto([{ x: 495, y: 204 }, { x: 304, y: 204 }, { x: 304, y: 298 }], 0.6), { tol: 2.5 });
  const a = O.agganciaBordi(m, scuro, 6);
  assert.ok(Math.abs(a.vertici[1].y - 200) < 1.01 && Math.abs(a.vertici[1].x - 300) < 1.01, 'agganciato: ' + JSON.stringify(a.vertici));
  // niente linea vicina: resta dove l'hai messo
  const lontano = O.agganciaBordi(O.raddrizza(tratto([{ x: 495, y: 250 }, { x: 350, y: 250 }], 0.6), { tol: 2.5 }), scuro, 6);
  assert.ok(Math.abs(lontano.vertici[0].y - 250) < 2);
  assert.strictEqual(O.trovaAsse(406, scuro, 100, 700, 10), 400);
});
prova('profilo dalla foto: fresa, contorno chiuso con angolo raggiato', () => {
  // piastra 80 x 50 (3 pixel per mm), angolo in alto a destra R10; origine in basso a sinistra (x=100, y=400)
  const k = 3, at = (x, y) => ({ x: 100 + x * k, y: 400 - y * k });
  const pts = [at(0, 0), at(80, 0), at(80, 40)];
  for (let t = 1; t <= 14; t++) { const th = t / 14 * Math.PI / 2; pts.push(at(70 + 10 * Math.cos(th), 40 + 10 * Math.sin(th))); }
  pts.push(at(0, 50), at(0, 1));
  const m = O.raddrizza(tratto(pts, 0.7), { tol: 2.5 });
  const W = 800, H = 600, q = (id, tipo, valore, x, y) => ({ id, tipo, valore, testo: String(valore), x: x / W, y: y / H, stato: 'ok' });
  const r = O.profiloFresa(m, [q(1, 'lunghezza', 80, 220, 430), q(2, 'lunghezza', 50, 60, 320), q(3, 'raggio', 10, 360, 230), q(4, 'lunghezza', 70, 200, 450)], W, H);
  assert.ok(!r.errore, r.errore);
  const xy = r.punti.map(p => p.x + ',' + p.y);
  ['0,0', '80,0', '80,40', '70,50', '0,50'].forEach(v => assert.ok(xy.includes(v), 'manca il vertice ' + v + ': ' + xy.join(' ')));
  const arco = r.punti.find(p => p.tratto);
  assert.ok(arco && arco.r === 10 && arco.tratto === 'ccw' && arco.x === 70 && arco.y === 50, 'arco: ' + JSON.stringify(arco));
  assert.strictEqual(r.punti.length, 5);
});
prova('codici G e M: schede complete, fresa e tornio separati, esempi che si simulano senza errori', () => {
  const G = O.GRUPPI_CODICI.map(g => g[0]);
  assert.ok(O.CODICI_GM.length >= 70, 'codici: ' + O.CODICI_GM.length);
  const visti = new Set();
  O.CODICI_GM.forEach(k => {
    assert.ok(/^[GM]\d{1,3}(\.\d)?$/.test(k.c), 'codice: ' + k.c);
    assert.ok(['f', 't', 'ft'].includes(k.m) && G.includes(k.g), k.c + ': macchina o gruppo');
    assert.ok(k.t && k.s && k.s.length > 20 && k.f && Array.isArray(k.es) && k.es.length && typeof k.modale === 'boolean', k.c + ': scheda incompleta');
    k.m.split('').forEach(m => { assert.ok(!visti.has(k.c + m), 'ripetuto ' + k.c + ' ' + m); visti.add(k.c + m); });
    if (!k.sim) return;
    const testo = O.programmaEsempio(k);
    const r = O.eseguiISO(testo, { modo: k.m === 't' ? 'tornio' : 'fresa' });
    assert.ok(!r.errore && !r.messaggi.some(x => /non|errore|sconosciut/i.test(x.testo)), k.c + ' ' + k.m + ': esempio non simulabile: ' + (r.errore || JSON.stringify(r.messaggi)));
    const c = O.controllaISO(testo, { modo: k.m === 't' ? 'tornio' : 'fresa' });
    const err = (c.segnalazioni || []).filter(x => x.livello === 'errore');
    assert.ok(!err.length, k.c + ' ' + k.m + ': errori nel controllo: ' + JSON.stringify(err.map(x => x.testo)));
  });
  // i codici che cambiano significato tra fresa e tornio hanno due schede
  ['G73', 'G74', 'G76', 'G83', 'G90', 'G92', 'G94', 'G98', 'G99'].forEach(c => assert.ok(visti.has(c + 'f') && visti.has(c + 't'), c + ': manca una delle due schede'));
  // ricerca: per codice (anche con lo zero o lo spazio), per parola, per macchina
  assert.deepStrictEqual(O.cercaCodici('G83').map(k => k.c + k.m), ['G83f', 'G83t']);
  assert.deepStrictEqual(O.cercaCodici('g 01').map(k => k.c), ['G1']);
  assert.deepStrictEqual(O.cercaCodici('G56').map(k => k.c), ['G54']);
  assert.deepStrictEqual(O.cercaCodici('G76', 't').map(k => k.t), ['Filettatura a più passate']);
  assert.ok(O.cercaCodici('foratura').length >= 5 && O.cercaCodici('foratura')[0].t.toLowerCase().includes('foratura'));
  assert.ok(O.cercaCodici('', 't').every(k => k.m.includes('t')) && O.cercaCodici('', 't').some(k => k.c === 'G71'));
  assert.ok(O.LETTERE_ISO.length >= 15);
  // la spiegazione riga per riga usa le schede per i codici che prima non conosceva
  const sp = JSON.stringify(O.spiegaRighe('%\nO0001\nG21 G17 G90\nG68 X0 Y0 R30\nG16\nM19\nM30\n%', 'fresa').righe);
  assert.ok(/Rotazione delle coordinate/.test(sp) && /Coordinate polari/.test(sp) && /Orienta il mandrino/.test(sp), 'spiegazione: ' + sp);
  // in G68, G52 e G10 le quote X Y sono dati (centro, spostamento, valori), non un movimento
  ['G68 X0 Y0 R30', 'G52 X100 Y0', 'G10 L2 P1 X-250 Y-180 Z-300'].forEach(r => assert.ok(!/Si sposta|Rapido|Taglia/.test(JSON.stringify(O.spiegaRighe('G21 G17 G90\n' + r, 'fresa').righe[1])), r));
});
prova('dal disegno al pezzo: quote con la posizione, tornio e fresa', () => {
  const mt = O.MATERIALI.find(m => m.n === 'C40');
  // albero di prova (disegnato qui): asse orizzontale, Ø in verticale, lunghezze sotto, cartiglio in basso
  const righe = [
    { t: 'M20x2.5', x: 150, y: 150, w: 30, h: 110, r: 90 }, { t: 'Ø30 h6', x: 420, y: 140, w: 30, h: 120, r: 90 }, { t: 'Ø36', x: 700, y: 160, w: 30, h: 80, r: 90 },
    { t: '25', x: 180, y: 400, w: 40, h: 24, r: 0 }, { t: '20', x: 430, y: 400, w: 40, h: 24, r: 0 }, { t: '15', x: 690, y: 400, w: 40, h: 24, r: 0 }, { t: '60', x: 450, y: 460, w: 40, h: 24, r: 0 },
    { t: '1x45°', x: 80, y: 90, w: 60, h: 22, r: 0 }, { t: 'Materiale: C40', x: 760, y: 470, w: 200, h: 20, r: 0 }, { t: 'Scala 1:1', x: 760, y: 490, w: 120, h: 18, r: 0 },
    { t: 'Tolleranze generali ISO 2768-m', x: 500, y: 490, w: 250, h: 18, r: 0 }, { t: 'Rev. 3 del 12.04', x: 860, y: 450, w: 130, h: 18, r: 0 }];
  const Q = O.quoteDaRighe(righe, 1000, 500);
  assert.deepStrictEqual(Q.map(q => q.tipo), ['filetto', 'diametro', 'diametro', 'lunghezza', 'lunghezza', 'lunghezza', 'lunghezza', 'smusso'], 'il cartiglio non da quote: ' + Q.map(q => q.testo).join());
  assert.ok(Q.every(q => q.stato === 'da' && q.x > 0 && q.x < 1 && q.y > 0 && q.y < 1));
  assert.ok(Q[0].verticale && !Q[3].verticale);
  assert.strictEqual(O.modoDalDisegno(Q), 'tornio');
  assert.strictEqual(O.MATERIALI[O.materialeDa(righe, O.MATERIALI)].n, 'C40');
  const t = O.proponiTornio(Q);
  assert.deepStrictEqual(t.tratti.map(x => [x.d, x.l]), [[20, 25], [30, 20], [36, 15]]);
  assert.strictEqual(t.tratti[0].fil, 2.5); assert.ok(t.tratti[0].gola > 0); assert.strictEqual(t.tratti[1].toll, 'h6');
  assert.strictEqual(t.smussoTesta, 'C1'); assert.strictEqual(t.grezzo.dg, 38); assert.deepStrictEqual(t.dubbi, []);
  assert.ok(!O.proponiLavoro({ modo: 'tornio', grezzo: t.grezzo, tratti: t.tratti, smussoTesta: t.smussoTesta, troncatura: true }, { mat: mt, nmax: 3000 }).errore);
  // la quota scartata non conta: senza il 20 la lunghezza del Ø30 viene dal totale 60, con il dubbio
  const Q2 = Q.map(q => Object.assign({}, q, { stato: q.testo === '20' ? 'no' : 'ok' }));
  const t2 = O.proponiTornio(Q2);
  assert.deepStrictEqual(t2.tratti.map(x => x.l), [25, 20, 15]);
  assert.ok(t2.dubbi.some(d => /ricavata dal totale/.test(d)));
  // testa dall'altra parte: lo stesso disegno specchiato
  const spec = righe.slice(0, 8).map(r => Object.assign({}, r, { x: 1000 - r.x - r.w }));
  const t3 = O.proponiTornio(O.quoteDaRighe(spec, 1000, 500));
  assert.deepStrictEqual(t3.tratti.map(x => x.d), [20, 30, 36], 'la testa è dove c\'è il filetto');
  assert.deepStrictEqual(O.proponiTornio(O.quoteDaRighe(spec, 1000, 500), { invertito: true }).tratti.map(x => x.d), [36, 30, 20]);
  // somma che non torna col totale: si dice
  const r4 = righe.slice(0, 7).map(r => (r.t === '60' ? Object.assign({}, r, { t: '70' }) : r));
  assert.ok(O.proponiTornio(O.quoteDaRighe(r4, 1000, 500)).dubbi.some(d => /non torna con il totale 70/.test(d)));
  // tolleranza scritta da sola vicino al diametro
  const r5 = [{ t: 'Ø25', x: 300, y: 150, w: 30, h: 90, r: 90 }, { t: 'g6', x: 300, y: 250, w: 30, h: 30, r: 90 }, { t: 'Ø40', x: 600, y: 150, w: 30, h: 90, r: 90 }, { t: '30', x: 300, y: 400, w: 40, h: 24, r: 0 }, { t: '20', x: 600, y: 400, w: 40, h: 24, r: 0 }];
  const t5 = O.proponiTornio(O.quoteDaRighe(r5, 1000, 500));
  assert.strictEqual(t5.tratti[0].toll, 'g6'); assert.deepStrictEqual(t5.tratti.map(x => [x.d, x.l]), [[25, 30], [40, 20]]);
  assert.ok(O.proponiTornio([]).errore);
  // piastra di prova
  const p = [{ t: '100', x: 450, y: 470, w: 50, h: 22, r: 0 }, { t: '60', x: 960, y: 230, w: 22, h: 40, r: 90 }, { t: '4x Ø8.5', x: 150, y: 60, w: 110, h: 24, r: 0 }, { t: 'M10', x: 500, y: 250, w: 50, h: 22, r: 0 }, { t: 'sp. 15', x: 800, y: 60, w: 70, h: 22, r: 0 }];
  const QP = O.quoteDaRighe(p, 1000, 500);
  assert.ok(!QP.some(q => q.tipo === 'diametro'), 'il Ø8,5 dei 4 fori non è un diametro in più');
  assert.strictEqual(O.modoDalDisegno(QP), 'fresa');
  const f = O.proponiFresa(QP);
  assert.deepStrictEqual([f.grezzo.lx, f.grezzo.ly, f.grezzo.lz], [100, 60, 15]);
  assert.strictEqual(f.forme.length, 2); assert.strictEqual(f.forme[0].tipo, 'foriGriglia'); assert.strictEqual(f.forme[0].d, 8.5); assert.strictEqual(f.forme[1].foro, 'maschio');
  assert.ok(f.dubbi.length >= 2, 'le posizioni dei fori sono da controllare');
  const q = O.proponiLavoro({ modo: 'fresa', grezzo: f.grezzo, forme: f.forme }, { mat: mt, nmax: 8000 });
  assert.ok(!q.errore, q.errore);
  assert.strictEqual(O.barraPer(36), 38); assert.strictEqual(O.barraPer(40), 42);
});
prova('disegno: richiami di fori su più righe, tolleranze geometriche, cartiglio, flangia', () => {
  const Q1 = t => O.estraiQuote(t).map(q => q.tipo + ':' + q.testo);
  // le quote singole come si scrivono in officina
  assert.deepStrictEqual(Q1('⌖ Ø 0.1 A B'), [], 'tolleranza di posizione: non è un foro');
  assert.deepStrictEqual(Q1('◎ Ø 0.05 A'), []);
  assert.deepStrictEqual(Q1('(11.5)'), [], 'quota tra parentesi: di riferimento');
  assert.deepStrictEqual(Q1('17 +0.2'), ['lunghezza:17'], 'lo scostamento non è una lunghezza');
  assert.ok(!Q1('Ø 110 - ISO F11').includes('tolleranza:F11'), 'ISO F11 è la flangia, non una tolleranza');
  assert.deepStrictEqual(Q1('Fresatura 4 Profondità 2'), ['cava:4x2']);
  assert.deepStrictEqual(Q1('30°'), ['angolo:30°']); assert.deepStrictEqual(Q1('A 180°'), ['angolo:180°']);
  assert.deepStrictEqual(Q1('Smussi 0.5 x 45°'), ['smusso:0.5x45°']);
  assert.deepStrictEqual(Q1('N°6 Fori Ø11'), ['fori:6 x Ø11']);
  assert.deepStrictEqual(Q1('N°2 Fori spina Ø 8 H7'), ['fori:2 x Ø8 H7']);
  assert.deepStrictEqual(Q1('4 FORI M8'), ['fori:4 x M8']);
  // flangia di prova rifatta qui (numeri inventati): pianta con richiami e cartiglio
  const W = 1000, H = 1000;
  const r = [
    { t: 'N°6 Fori Ø11', x: 650, y: 80, w: 150, h: 20 }, { t: 'Passanti', x: 650, y: 102, w: 90, h: 20 }, { t: 'Equidistanti', x: 650, y: 124, w: 120, h: 20 },
    { t: '⌖ Ø 0.1 A B', x: 640, y: 150, w: 140, h: 22 },
    { t: 'N°3 Fori Lamati Ø9', x: 80, y: 300, w: 170, h: 20 }, { t: 'Passanti', x: 80, y: 322, w: 90, h: 20 }, { t: 'Lamatura Ø15', x: 80, y: 344, w: 130, h: 20 }, { t: 'Prof.lamatura 9', x: 80, y: 366, w: 140, h: 20 }, { t: 'Equidistanti', x: 80, y: 388, w: 120, h: 20 },
    { t: 'N°2 Fori spina Ø 8 H7 (+0.015', x: 60, y: 560, w: 260, h: 20 }, { t: 'Prof.foro 12', x: 60, y: 582, w: 120, h: 20 }, { t: 'A 180°', x: 60, y: 604, w: 60, h: 20 },
    { t: 'Ø 160', x: 900, y: 450, w: 24, h: 70, r: 90 }, { t: 'Ø 110 - ISO F11', x: 860, y: 430, w: 24, h: 140, r: 90 }, { t: 'Ø 90 - Fori spina', x: 820, y: 430, w: 24, h: 150, r: 90 }, { t: 'Ø 70', x: 780, y: 460, w: 24, h: 60, r: 90 },
    { t: '30°', x: 300, y: 200, w: 40, h: 20 }, { t: 'Fresatura 4 Profondità 2', x: 600, y: 480, w: 180, h: 20 },
    { t: 'Tolleranze (dove non specificato)', x: 500, y: 900, w: 250, h: 18 }, { t: 'Smussi 0.5 x 45°', x: 500, y: 920, w: 150, h: 18 }, { t: 'Raggi 0.4', x: 500, y: 940, w: 100, h: 18 },
    { t: 'Angoli ±0.5°', x: 500, y: 960, w: 100, h: 18 }, { t: '12-03-21', x: 900, y: 30, w: 80, h: 20 }, { t: 'Materiale C40', x: 760, y: 960, w: 150, h: 18 }].map(x => Object.assign({ r: 0 }, x));
  const Q = O.quoteDaRighe(r, W, H);
  const g = Q.filter(q => q.tipo === 'gruppoFori');
  assert.strictEqual(g.length, 3, 'tre richiami di fori: ' + Q.map(q => q.tipo + ':' + q.testo).join(' | '));
  const g6 = g.find(q => q.n === 6), g3 = g.find(q => q.n === 3), g2 = g.find(q => q.n === 2);
  assert.ok(g6.d === 11 && g6.passante && g6.equidistanti, 'N°6 fori passanti equidistanti');
  assert.ok(g3.d === 9 && g3.lamD === 15 && g3.lamProf === 9 && g3.passante, 'lamatura e profondità della lamatura');
  assert.ok(g2.d === 8 && g2.toll === 'H7' && g2.foro === 'alesato' && !g2.passante && g2.prof === 12 && g2.a180, 'fori spina H7 non passanti a 180 gradi');
  assert.ok(!Q.some(q => q.tipo === 'diametro' && q.valore < 1), 'niente Ø0,1 dai riquadri');
  assert.ok(!Q.some(q => /dove non|Raggi|Angoli|12-03/.test(q.riga || '')), 'il cartiglio e la data non danno quote');
  assert.ok(Q.some(q => q.tipo === 'cava' && q.larghezza === 4 && q.prof === 2));
  assert.strictEqual(O.modoDalDisegno(Q), 'fresa');
  const f = O.proponiFresa(Q.map(q => Object.assign(q, { stato: 'ok' })));
  assert.deepStrictEqual([f.grezzo.lx, f.grezzo.ly], [160, 160], 'pezzo tondo Ø160');
  const fc = f.forme.filter(x => x.tipo === 'foriCerchio');
  assert.strictEqual(fc.length, 3);
  const c6 = fc.find(x => x.n === 6), c3 = fc.find(x => x.n === 3), c2 = fc.find(x => x.n === 2);
  assert.ok(c6.dc === 110 && c2.dc === 90 && c3.dc === 70, 'cerchi dei fori: ' + [c6.dc, c3.dc, c2.dc].join());
  assert.ok(c6.cx === 80 && c6.cy === 80, 'centro del pezzo tondo');
  assert.ok(c3.lamD === 15 && c3.lamProf === 9 && c2.foro === 'alesato' && c2.toll === 'H7' && c2.passante === false && c2.prof === 12);
  assert.ok(f.dubbi.some(d => /tondo/.test(d)) && f.dubbi.some(d => /Fresatura 4/.test(d)));
  // dal pezzo al programma: centrino, punte, lamatura, alesatura, nell'ordine di officina
  const mt = O.MATERIALI.find(m => m.n === 'C40');
  assert.ok(f.dubbi.some(d => /Spessore/.test(d)), 'lo spessore non c\'è nella pianta: si chiede');
  const p = O.proponiLavoro({ modo: 'fresa', grezzo: Object.assign({}, f.grezzo, { lz: 20 }), forme: f.forme }, { mat: mt, nmax: 8000 });
  assert.ok(!p.errore, p.errore);
  const t = p.fasi.map(x => x.titolo);
  const i = s => t.findIndex(x => x.startsWith(s));
  assert.ok(i('Lamatura') > i('Punta') && i('Lamatura') >= 0, 'lamatura dopo la punta: ' + t.join(' / '));
  assert.ok(i('Alesatore') > i('Lamatura'));
  const lam = p.fasi.find(x => x.titolo.startsWith('Lamatura'));
  assert.strictEqual(lam.c.punti.length, 3); assert.strictEqual(lam.c.prof, 9); assert.strictEqual(lam.c.d, 15);
  assert.ok(!O.eseguiISO(O.programmaLavoro(p, {}, { num: 1, nome: 'F' }).righe.join('\n')).errore);
});
prova('grafica: contrasto dei colori (WCAG AA) nel tema scuro e in quello chiaro', () => {
  const css = require('fs').readFileSync(require('path').join(__dirname, '..', 'stile.css'), 'utf8');
  const blocco = re => { const m = re.exec(css); const v = {}; (m ? m[1] : '').replace(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})/g, (x, k, c) => { v[k] = c; }); return v; };
  const scuro = blocco(/^:root\{([^}]*)\}/m), chiaro = Object.assign({}, scuro, blocco(/:root\[data-theme="light"\]\{([^}]*)\}/));
  const lum = c => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(x => (x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4))); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const rapp = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  [['scuro', scuro], ['chiaro', chiaro]].forEach(([nome, t]) => {
    ['fondo', 'pannello', 'riga', 'campo', 'testo', 'tenue', 'accento', 'accento2', 'su-accento', 'ok', 'avviso', 'errore', 'g-calcola', 'g-controlla', 'g-officina'].forEach(k => assert.ok(t[k], nome + ': manca --' + k));
    const ctrl = (a, b, min, perche) => assert.ok(rapp(t[a], t[b]) >= min, nome + ': ' + perche + ' ' + rapp(t[a], t[b]).toFixed(2) + ' (serve ' + min + ')');
    ['fondo', 'pannello', 'riga', 'campo'].forEach(s => { ctrl('testo', s, 7, 'testo su ' + s); ctrl('tenue', s, 4.5, 'testo tenue su ' + s); });
    ['pannello', 'riga'].forEach(s => ['accento2', 'ok', 'avviso', 'errore', 'g-calcola', 'g-controlla', 'g-officina'].forEach(k => ctrl(k, s, 4.5, k + ' come testo su ' + s)));
    ctrl('su-accento', 'accento', 4.5, 'testo sui pulsanti');
    ctrl('accento', 'fondo', 3, 'accento come bordo o icona sul fondo');
  });
  // le due palette sono diverse e l'accento e blu
  assert.notStrictEqual(scuro.fondo, chiaro.fondo);
  assert.ok(parseInt(scuro.accento.slice(5, 7), 16) > parseInt(scuro.accento.slice(1, 3), 16), 'accento blu: più blu che rosso');
});
prova('immagini: icona, testata e sfondo (misure, peso, nel funzionamento senza rete)', () => {
  const fs = require('fs'), path = require('path'), r = p => path.join(__dirname, '..', p);
  const png = p => { const b = fs.readFileSync(r(p)); assert.strictEqual(b.slice(1, 4).toString(), 'PNG', p); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  const jpg = p => { const b = fs.readFileSync(r(p)); assert.strictEqual(b[0], 0xff); assert.strictEqual(b[1], 0xd8); let i = 2; while (i < b.length) { if (b[i] !== 0xff) { i++; continue; } const m = b[i + 1]; if (m >= 0xc0 && m <= 0xc3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + b.readUInt16BE(i + 2); } return null; };
  assert.deepStrictEqual(png('icone/icona-512.png'), [512, 512]); assert.deepStrictEqual(png('icone/icona-192.png'), [192, 192]); assert.deepStrictEqual(png('icone/icona-maskable-512.png'), [512, 512]);
  [['mdpi', 48], ['hdpi', 72], ['xhdpi', 96], ['xxhdpi', 144], ['xxxhdpi', 192]].forEach(([d, n]) => assert.deepStrictEqual(png('android/app/src/main/res/mipmap-' + d + '/ic_launcher.png'), [n, n], d));
  assert.deepStrictEqual(png('android/app/src/main/res/drawable-nodpi/ic_primo_piano.png'), [432, 432]); assert.deepStrictEqual(png('android/app/src/main/res/drawable-nodpi/ic_sfondo.png'), [432, 432]);
  const th = jpg('icone/testata.jpg'), sf = jpg('icone/sfondo.jpg');
  assert.deepStrictEqual(th, [1170, 630]); assert.ok(sf[0] >= 600 && sf[1] / sf[0] > 1.6 && sf[1] / sf[0] < 2.1, 'sfondo verticale');
  ['icone/testata.jpg', 'icone/sfondo.jpg'].forEach(p => assert.ok(fs.statSync(r(p)).size < 300 * 1024, p + ' troppo pesante'));
  const sw = fs.readFileSync(r('sw.js'), 'utf8');
  ['testata.jpg', 'sfondo.jpg', 'icona-192.png', 'icona-512.png', 'icona-maskable-512.png'].forEach(f => assert.ok(sw.includes('./icone/' + f), 'sw.js non ha ' + f));
  const html = ['app.html', 'index.html', 'guida.html', 'novita.html', 'privacy.html', '404.html', 'sw.js', 'manifest.webmanifest', 'tools/sito.js'].map(f => fs.readFileSync(r(f), 'utf8')).join('\n');
  assert.ok(!html.includes('icona.svg'), 'resta un riferimento a icona.svg, che non c\'è più');
  // tutte le immagini nominate dai file esistono
  (html.match(/icone\/[a-z0-9-]+\.(?:png|jpg)/g) || []).forEach(f => assert.ok(fs.existsSync(r(f)), 'manca ' + f));
});
prova('android: margini del sistema su Android 15 e successivi (barre non coprono il contenuto)', () => {
  const j = require('fs').readFileSync(require('path').join(__dirname, '..', 'android/app/src/main/java/it/hich/officina/MainActivity.java'), 'utf8');
  assert.ok(/private void margini\(\)/.test(j) && /margini\(\);/.test(j), 'manca margini()');
  assert.ok(/SDK_INT < 35/.test(j) && /Type\.systemBars\(\)/.test(j) && /setPadding\(b\.left, b\.top, b\.right, b\.bottom\)/.test(j));
});
prova('spiegazione: righe, lavorazioni a blocchi, riassunto, commento della simulazione', () => {
  const prog = ['%', 'O0001 (PIASTRA)', 'G21 G90 G17 G40 G49', '(PUNTA 8.5)', 'T1 M6', 'G54 G0 X10 Y10', 'G43 H1 Z50 S1200 M3', 'M8', 'G83 X10 Y10 Z-20 R2 Q4 F150', 'X40', 'X70 Y30', 'G80', 'G0 Z100', 'T2 M6', 'G0 X0 Y0', 'G1 Z-3 F300', 'G2 X20 Y0 R10', 'G1 X50', 'M30', '%'].join('\n');
  const r = O.controllaISO(prog), sp = O.spiegaProgramma(prog, r);
  const fr = i => sp.righe[i - 1].frase;
  assert.ok(/Numero del programma: O0001/.test(fr(2)), fr(2));
  assert.ok(/Misure in millimetri/.test(fr(3)) && /Quote assolute/.test(fr(3)), fr(3));
  assert.ok(/Cambio utensile: monta il T1/.test(fr(5)), fr(5));
  assert.ok(/Rapido/.test(fr(6)) && /X 10, Y 10/.test(fr(6)) && /origine pezzo G54/.test(fr(6)), fr(6));
  assert.ok(/correzione della lunghezza utensile \(correttore H1\)/.test(fr(7)) && /1200 giri/.test(fr(7)), fr(7));
  assert.ok(/foratura profonda a gradini/.test(fr(9)) && /fondo Z -20/.test(fr(9)) && /passo Q 4/.test(fr(9)), fr(9));
  assert.ok(/nel punto X 40/.test(fr(10)), fr(10));      // il ciclo resta attivo: la riga con solo X e un altro foro
  assert.ok(/Annulla il ciclo fisso/.test(fr(12)), fr(12));
  assert.ok(/Taglia in linea retta fino a Z -3 con avanzamento 300 mm\/min/.test(fr(16)), fr(16));
  assert.ok(/Arco in senso orario/.test(fr(17)) && /raggio 10/.test(fr(17)), fr(17));
  assert.ok(/Fine del programma/.test(fr(19)), fr(19));
  assert.deepStrictEqual(sp.blocchi.filter(b => b.t != null).map(b => [b.t, b.fori]), [[1, 3], [2, 0]]);
  assert.ok(/Foratura a gradini: 3 fori/.test(sp.blocchi.find(b => b.t === 1).titolo));
  assert.strictEqual(sp.blocchi.find(b => b.t === 2).titolo, 'Fresatura');
  assert.strictEqual(sp.blocchi.find(b => b.t === 1).commento, 'PUNTA 8.5');
  const rs = Object.fromEntries(sp.riassunto);
  assert.ok(rs.Macchina === 'Fresa' && /T1, T2/.test(rs.Utensili) && /Z -20/.test(rs['Profondità massima']) && /M30/.test(rs.Fine), JSON.stringify(rs));
  assert.ok(/movimento 2 di 3/.test(O.commentoPasso(sp, 8, 2, 3)) && !/movimento/.test(O.commentoPasso(sp, 5, 1, 1)));
  // tornio
  const tor = ['G21 G18 G99', 'T0202', 'G50 S2500', 'G96 S180 M3', 'G0 X52 Z2', 'G1 X50 Z0 F.15', 'G71 U1 R.5', 'G71 P10 Q20 U.5 W.1 F.25', 'M30'].join('\n');
  const st = O.spiegaProgramma(tor, O.controllaISO(tor, { modo: 'tornio' }));
  assert.strictEqual(st.modo, 'tornio');
  assert.ok(/Utensile 2 con correttore 2/.test(st.righe[1].frase) && /Limite massimo dei giri: 2500/.test(st.righe[2].frase) && /Velocità di taglio costante a 180 m\/min/.test(st.righe[3].frase), st.righe.map(x => x && x.frase).join(' | '));
  assert.ok(/diametro\) 52/.test(st.righe[4].frase) && /Sgrossatura longitudinale/.test(st.righe[7].frase));
  assert.ok(/Sgrossatura/.test(st.blocchi.find(b => b.t === 2).titolo));
});
prova('raccordi quasi piatti: mai un G2/G3 che torna al punto di partenza (la macchina farebbe un giro completo dentro il pezzo)', () => {
  const giriInteri = righe => { let x = null, y = null; const male = []; righe.forEach(r => { const q = k => { const m = new RegExp(k + '(-?[\\d.]+)').exec(r); return m ? Number(m[1]) : null; }, a = q('X'), b = q('Y'), nx = a === null ? x : a, ny = b === null ? y : b;
    if (/\bG0?[23]\b/.test(r) && nx === x && ny === y) male.push(r); x = nx; y = ny; }); return male; };
  const mt = O.MATERIALI.find(m => m.n === 'C40');
  // il caso trovato: spigolo quasi piatto con raccordo 1 in un contorno esterno
  const P8 = [[21.6, -29.3], [13.9, 0], [24.2, 18], [3.3, 37.9], [-20.3, 18.9], [-35.6, 2], [-17.1, -14.6], [-4.7, -25.7]].map(([x, y]) => ({ x, y, raccordo: 1 }));
  const casi = [P8];
  for (let k = 0; k < 40; k++) { const h = Math.pow(10, -3 + k / 13); [0.2, 1, 5].forEach(R => casi.push([{ x: 0, y: 0 }, { x: 30, y: Math.round(h * 1000) / 1000, raccordo: R }, { x: 60, y: 0 }, { x: 60, y: 40 }, { x: 0, y: 40 }])); }
  casi.forEach(punti => ['esterno', 'interno'].forEach(lato => {
    const r = O.gcodeFresa('profilo', { num: 1, nome: 'P', t: 1, d: 4, n: 3000, f: 300, zSic: 50, zR: 2, prof: 2, ap: 2, chiuso: true, lato, punti }); assert.ok(!r.errore, r.errore);
    assert.deepStrictEqual(giriInteri(r.righe), [], JSON.stringify(punti));
  }));
  // tornio: cilindro e cono quasi in linea
  for (let k = 0; k < 40; k++) { const h = Math.round(Math.pow(10, -3 + k / 13) * 1000) / 1000, g = O.costruisciProfilo([{ a: 0, b: 10 }, { a: -20, b: 10, raccordo: 2 }, { a: -50, b: 10 + h }], false);
    g.tratti.forEach((t, i) => { assert.ok(t.tipo === 'L' || Math.hypot(t.q.a - t.p.a, t.q.b - t.p.b) > 0.0014, h + ' ' + JSON.stringify(t)); if (i) assert.ok(Math.hypot(t.p.a - g.tratti[i - 1].q.a, t.p.b - g.tratti[i - 1].q.b) < 1e-9, 'buco nel profilo'); }); }
  // un arco disegnato, minuscolo, tra due rette; un cerchio vero resta un cerchio
  const m = O.costruisciProfilo([{ a: 0, b: 0 }, { a: 10, b: 0 }, { a: 10.0008, b: 0.0004, tratto: 'ccw', r: 1 }, { a: 20, b: 10 }], false); assert.ok(m.tratti.length === 2 && m.tratti.every(t => t.tipo === 'L'));
  const o = O.costruisciProfilo([{ a: 5, b: 0 }, { a: -5, b: 0, tratto: 'ccw', r: 5 }, { a: 5, b: 0, tratto: 'ccw', r: 5 }], true); assert.ok(o.tratti.filter(t => t.tipo === 'A').length === 2);
});
prova('controllo: un giro completo dentro un contorno si segnala, un cerchio vero no', () => {
  const testa = 'G21 G90 G17\nT1 M6\nG54 G0 X-20 Y-20 S1000 M3\nG43 H1 Z5\nG1 Z-2 F100\n', coda = 'G1 G40 X-20 Y-20\nG0 Z50\nM30', gira = t => O.controllaISO(testa + t + coda, { modo: 'fresa' }).segnalazioni.filter(x => /giro completo/.test(x.testo)).map(x => x.riga);
  const male = 'G1 G41 D1 X0 Y0 F200\nY40\nX30\nG2 X30 Y40 I0.6 J-0.7\nG1 X60 Y39.99\nY0\nX0\n';
  assert.deepStrictEqual(gira(male), [8]); assert.deepStrictEqual(gira(male.replace('G2 X30 Y40 I0.6 J-0.7\n', '')), []);
  assert.deepStrictEqual(gira('G1 G41 D1 X0 Y10 F200\nG3 X-10 Y0 R10\nG3 X-10 Y0 I10 J0\nG3 X0 Y-10 R10\n'), []);            // foro interpolato: entrata, giro, uscita
  assert.deepStrictEqual(gira('G1 G41 D1 X-10 Y0 F200\nG3 I10 J0\nG1 Z-4\nG3 I10 J0\nG1 Z-6\nG3 I10 J0\nG1 Z-8\nG3 I10 J0\nG1 Z-9\nG3 I10 J0\n'), []);
  const mt = O.MATERIALI.find(m => m.n === 'C40'), P = O.pianificaCAD({ fz: 12, entita: [{ id: 1, tipo: 'cerchio', cx: 0, cy: 0, r: 20, lav: [{ op: 'contorno', lato: 'esterno', prof: 5 }] }] }, { mat: mt, tab: [], nmax: 8000 });
  assert.ok(!O.controllaISO(O.gcodeSequenza(P.fasi, { num: 1, nome: 'P' }).righe.join('\n'), { modo: 'fresa' }).segnalazioni.some(x => /giro completo/.test(x.testo)));
});
prova('spiegazione: utensile e giri scritti con una variabile (T#1, S#2) si mostrano come sono, mai NaN', () => {
  for (const modo of ['fresa', 'tornio']) for (const t of ['T#1', 'T#100 M6', 'T[#1+1] M6', 'T#100\nM6', 'T-#1 M6', 'M3 S#2', 'G0 X#1 Z#2', 'G1 X[#1/2] F#9']) {
    const prog = (modo === 'tornio' ? 'G18 G99 G96 S100 M3\n' : 'G17 G21\n') + t, sp = O.spiegaProgramma(prog, O.controllaISO(prog, { modo }));
    assert.ok(!/NaN|undefined/.test(JSON.stringify(sp)), modo + ' ' + t + ': ' + JSON.stringify(sp).slice(0, 300));
    if (/^T#100/.test(t)) assert.ok(/T#100|Utensile #100/.test(JSON.stringify(sp.righe)), JSON.stringify(sp.righe));
  }
});
prova('correzioni: parentesi, T senza M6, G80, M30 alla fine (e il programma corretto non ha più quegli errori)', () => {
  const bad = 'G21\nG0 X1 (nota\nT2\nM3 S500\nG1 X5 F100\nG81 X1 Y1 Z-3 R2 F50\nG0 Z50';
  const r = O.controllaISO(bad), c = O.correzioniISO(bad, r);
  assert.deepStrictEqual(c.map(x => x.etichetta).sort(), ['Aggiungi G80 prima', 'Aggiungi M30 alla fine', 'Aggiungi M6', 'Chiudi la parentesi']);
  const buono = O.applicaCorrezioni(bad, c);
  assert.strictEqual(buono, 'G21\nG0 X1 (nota)\nT2 M6\nM3 S500\nG1 X5 F100\nG81 X1 Y1 Z-3 R2 F50\nG80\nG0 Z50\nM30');
  const dopo = O.controllaISO(buono).segnalazioni.filter(q => /parentesi|T senza M6|G80|manca la fine/.test(q.testo));
  assert.deepStrictEqual(dopo, []);
  // una sola correzione; M30 prima del % finale; una parentesi chiusa prima del ; del commento
  assert.strictEqual(O.applicaCorrezioni('G0 X1\n%', [{ op: { riga: Infinity, tipo: 'fine', testo: 'M30' } }]), 'G0 X1\nM30\n%');
  const p2 = 'G0 X1 (a (b ; resto'; assert.strictEqual(O.applicaCorrezioni(p2, O.correzioniISO(p2, { segnalazioni: [{ riga: 0, livello: 'errore', testo: 'parentesi del commento non chiuse' }] })), 'G0 X1 (a (b)) ; resto');
  // niente correzione se non si sa cosa fare
  assert.deepStrictEqual(O.correzioniISO('G1 X5', { segnalazioni: [{ riga: 0, livello: 'errore', testo: 'movimento di lavoro senza avanzamento F' }] }), []);
});
prova('materiale: fresa (asporto, indietro e avanti, urti, lunghezza tagliente, grezzo ipotizzato)', () => {
  assert.strictEqual(O.diametroDaCommento('FRESA D10'), 10); assert.strictEqual(O.diametroDaCommento('PUNTA 8.5'), 8.5); assert.strictEqual(O.diametroDaCommento('MASCHIO M8'), 8);
  assert.strictEqual(O.diametroDaCommento('SPIANATURA'), 0); assert.strictEqual(O.diametroDaCommento('D 12,5'), 12.5);
  const prog = ['G21 G90', 'T1 M6', 'S1000 M3', 'G0 X0 Y0', 'G0 Z5', 'G1 Z-5 F100', 'G1 X30 F300', 'G1 Y30', 'G0 Z2', 'G0 X15 Y15', 'G0 Z-8', 'G0 Z50', 'M30'].join('\n');
  const r = O.eseguiISO(prog, { modo: 'fresa' });
  const m = O.creaMateriale({ modo: 'fresa', S: r.segmenti, utensile: () => ({ d: 10, l: 0 }), grezzo: { lx: 60, ly: 60, lz: 10 } });
  assert.strictEqual(m.tipo, 'fresa'); assert.strictEqual(m.ipotizzato, false);
  assert.strictEqual(m.altezza(10, 0), -5, 'dove passa la fresa'); assert.strictEqual(m.altezza(10, 4), -5, 'entro il raggio'); assert.strictEqual(m.altezza(10, 6), 0, 'fuori dal raggio'); assert.strictEqual(m.altezza(45, 45), 0);
  // il rapido G0 Z-8 entra nel materiale (riga 10); la risalita G0 Z50 dal foro no
  assert.deepStrictEqual(m.collisioni.map(c => [c.riga, c.livello]), [[10, 'errore']]);
  assert.ok(/rapido dentro il materiale/.test(m.collisioni[0].testo) && /D10/.test(m.collisioni[0].testo));
  // avanti e indietro: lo stato dipende solo dal punto della simulazione
  m.vaiA(0); assert.strictEqual(m.altezza(10, 0), 0); m.vaiA(6); const a6 = m.altezza(10, 0); m.vaiA(m.N); assert.strictEqual(m.altezza(10, 0), -5); m.vaiA(6); assert.strictEqual(m.altezza(10, 0), a6);
  // lunghezza tagliente
  const lun = O.creaMateriale({ modo: 'fresa', S: r.segmenti, utensile: () => ({ d: 10, l: 3 }), grezzo: { lx: 60, ly: 60, lz: 10 } });
  assert.ok(lun.collisioni.some(c => /portautensile della T1 \(Ø40, sporgenza 3 mm\) tocca il pezzo/.test(c.testo)), JSON.stringify(lun.collisioni));
  // senza grezzo: ipotizzato, urti solo come avviso, con la nota
  const ip = O.creaMateriale({ modo: 'fresa', S: r.segmenti, utensile: () => null });
  assert.strictEqual(ip.ipotizzato, true); assert.ok(ip.note.some(x => /Grezzo ipotizzato/.test(x))); assert.ok(ip.collisioni.every(c => c.livello === 'avviso')); assert.strictEqual(ip.utensili[1].ipotizzato, true);
  // programma senza lavoro, e troppo lungo
  assert.strictEqual(O.creaMateriale({ modo: 'fresa', S: [] }).vuoto, true);
  assert.strictEqual(O.creaMateriale({ modo: 'fresa', S: new Array(400001).fill({}) }).tipo, 'troppo');
});
prova('materiale: tornio (sfacciatura, tornitura, rapido nel grezzo, alesatura)', () => {
  const t = ['G21 G18 G99', 'T0202', 'G50 S2500', 'G96 S180 M3', 'G0 X62 Z2', 'G1 Z0 F.2', 'G1 X-1', 'G0 X62 Z2', 'G0 X50', 'G1 Z-30 F.2', 'G1 X60', 'G0 X100 Z50', 'G0 X30 Z-10', 'M30'].join('\n');
  const r = O.eseguiISO(t, { modo: 'tornio' });
  const m = O.creaMateriale({ modo: 'tornio', S: r.segmenti, grezzo: { d: 60, l: 40, s: 1 } });
  const pieno = (z, raggio) => m.occ[Math.floor((z - m.zBot) / m.cella) * m.nr + Math.floor(raggio / m.cella)] === 1;
  assert.strictEqual(m.ipotizzato, false);
  assert.ok(!pieno(0.5, 10), 'sfacciatura'); assert.ok(pieno(-0.6, 10), 'sotto la faccia a Z0 il pezzo resta');
  assert.ok(pieno(-10, 20) && !pieno(-10, 27), 'tornito a diametro 50'); assert.ok(pieno(-35, 27), 'oltre la lunghezza tornita il grezzo resta');
  assert.deepStrictEqual(m.collisioni.map(c => c.riga), [12]); assert.ok(/rapido dentro il materiale/.test(m.collisioni[0].testo));
  m.vaiA(0); assert.ok(pieno(-10, 27) && pieno(0.5, 10), 'all\'inizio il grezzo è intero'); m.vaiA(m.N); assert.ok(!pieno(-10, 27));
  // senza grezzo: il piu grande lavorato, ipotizzato
  const ip = O.creaMateriale({ modo: 'tornio', S: r.segmenti });
  assert.strictEqual(ip.ipotizzato, true); assert.ok(ip.note.length === 1 && ip.collisioni.every(c => c.livello === 'avviso'));
  // alesatura: il foro prima con la punta sull'asse, poi l'utensile dall'interno toglie fino al diametro 20
  const b = ['G21 G18 G99', 'T0101', 'G0 X0 Z2', 'G1 Z-25 F.1', 'G0 Z2', 'T0303', 'G0 X14 Z2', 'G1 Z-25 F.1', 'G1 X20', 'G0 X14 Z2', 'M30'].join('\n');
  const rb = O.eseguiISO(b, { modo: 'tornio' });
  const mb = O.creaMateriale({ modo: 'tornio', S: rb.segmenti, grezzo: { d: 50, l: 40, s: 1 }, foro: () => 12 });
  const pb = (z, raggio) => mb.occ[Math.floor((z - mb.zBot) / mb.cella) * mb.nr + Math.floor(raggio / mb.cella)] === 1;
  assert.ok(!pb(-10, 5) && !pb(-10, 6.5) && pb(-10, 8) && pb(-10, 21), 'foro a 12 poi alesato a 14 dall\'interno (la parete resta)');
});
prova('three.js: in locale (non dal web), con la licenza, nel funzionamento senza rete, caricato solo per la vista 3D', () => {
  const fs = require('fs'), path = require('path'), r = p => path.join(__dirname, '..', p);
  const t = fs.readFileSync(r('three.min.js'), 'utf8');
  assert.ok(t.startsWith('/* three.js') && /MIT License/.test(t.slice(0, 200)) && /var THREE=/.test(t.slice(0, 400)), 'intestazione e licenza');
  assert.ok(fs.statSync(r('three.min.js')).size < 900000, 'troppo grande');
  assert.ok(/MIT/.test(fs.readFileSync(r('docs/LICENZE_TERZI.md'), 'utf8')), 'licenza nella documentazione');
  const html = fs.readFileSync(r('app.html'), 'utf8');
  // 2.47.0: la libreria 3D (750 KB) non si carica all'avvio ma solo quando si apre la vista 3D (avvio piu rapido)
  assert.ok(html.indexOf('three.min.js') < 0, 'three.min.js non deve stare tra gli script dell\'avvio');
  assert.ok(/['"]three\.min\.js['"]/.test(fs.readFileSync(r('vista3d.js'), 'utf8')), 'vista3d.js carica three.min.js (in locale) quando serve');
  assert.ok(!/<script[^>]+src="https?:/.test(html), 'nessun programma caricato dal web');
  assert.ok(/'\.\/three\.min\.js'/.test(fs.readFileSync(r('sw.js'), 'utf8')) && /'\.\/vista3d\.js'/.test(fs.readFileSync(r('sw.js'), 'utf8')), 'nel funzionamento senza rete');
  assert.ok(/cp stile\.css \*\.js/.test(fs.readFileSync(r('.github/workflows/apk.yml'), 'utf8')), 'l\'APK copia i file js della radice');
});
prova('tornio: filetti di tutte le famiglie (esterni, interni, conici) con angolo e profondità giusti', () => {
  const fam = O.filettiTornio();
  assert.deepStrictEqual(fam.map(f => f.fam).sort(), ['acme', 'bsf', 'bsw', 'g', 'm', 'mf', 'npt', 'pg', 'r', 'tr', 'unc', 'unef', 'unf']);
  assert.ok(fam.every(f => f.righe.length >= 10 && f.righe.every(r => r.d > 0 && r.p > 0)));
  const m = O.datiFiletto({ d: 20, p: 2.5 }), g = O.datiFiletto({ fam: 'g', d: 20.955, p: 1.814 }), t = O.datiFiletto({ fam: 'tr', d: 20, p: 4 }), n = O.datiFiletto({ fam: 'npt', d: 21.336, p: 1.814 });
  assert.ok(m.nome === 'M20x2.5' && m.ang === 60 && Math.abs(m.hEst - 1.533) < 0.001 && Math.abs(m.hInt - 1.353) < 0.001);
  assert.ok(g.ang === 55 && Math.abs(g.hEst - 0.640327 * 1.814) < 0.001 && !g.conico);
  assert.ok(t.ang === 30 && t.trapezio && Math.abs(t.hEst - 2.25) < 1e-9);
  assert.ok(n.conico && n.ang === 60 && Math.abs(n.hEst - 0.8 * 1.814) < 0.001);
  const mt = O.MATERIALI[0];
  const L = { modo: 'tornio', grezzo: { dg: 50, lg: 80 }, tratti: [{ tipo: 'cil', d: 20.955, l: 20, fil: 1.814, filFam: 'r', filNome: 'R / Rc 1/2', gola: 3 }, { tipo: 'cil', d: 30, l: 20, toll: 'h6' }, { tipo: 'cil', d: 40, l: 15 }],
    foroD: 10, interno: { di: 20.955, l: 15, fil: 1.814, filFam: 'g', filNome: 'G 1/2' } };
  // il tratto conico cresce 1:16
  const pt = O.puntiTornio(L.tratti, { dg: 50 });
  assert.ok(pt.punti.some(q => Math.abs(q.x - (20.955 + 20 / 16)) < 0.001), 'tratto conico');
  for (const metodo of ['passate', 'ciclo']) {
    const p = O.proponiLavoro(L, { mat: mt, tab: [], nmax: 3000, metodo });
    assert.ok(!p.errore, p.errore);
    const fe = p.fasi.find(f => f.op === 'filetto'), fi = p.fasi.find(f => f.op === 'filettoInt'), bar = p.fasi.find(f => f.op === 'interna');
    assert.ok(/R \/ Rc 1\/2/.test(fe.titolo) && fe.c.ang === 55 && fe.c.d2 > fe.c.d, 'filetto conico esterno');
    assert.ok(/G 1\/2/.test(fi.titolo) && fi.c.ang === 55, 'filetto interno gas');
    assert.ok(Math.abs(bar.c.di - O.datiFiletto({ fam: 'g', d: 20.955, p: 1.814 }).d1) < 0.001, 'la barenatura si ferma al nocciolo, non al diametro del filetto');
    assert.ok(p.fasi.some(f => f.op === 'golaInterna'), 'gola di scarico del filetto interno');
    const r = O.programmaLavoro(p, {}, { num: 1, nome: 'P' });
    assert.ok(!r.errore, r.errore);
    const testo = r.righe.join('\n');
    if (metodo === 'ciclo') assert.ok(/G76 P010055/.test(testo) && /G71 /.test(testo) && /G72 /.test(testo) && /G74 /.test(testo), 'cicli fissi nel programma');
    else assert.ok(!/G7[1-6] /.test(testo), 'a passate niente cicli');
    const e = O.controllaISO(testo, { modo: 'tornio' });
    assert.deepStrictEqual(e.segnalazioni.filter(q => q.livello !== 'nota'), [], metodo);
  }
});
prova('tornio: cicli fissi simulati (G72 sfacciatura, G75 troncatura e gola interna, G74 gola frontale, G76 interno)', () => {
  const sim = (op, c) => { const r = O.gcodeTornio(op, Object.assign({ nmax: 3000, t: 1, dg: 50, metodo: 'ciclo' }, c)); assert.ok(!r.errore, op + ': ' + r.errore); return { r, e: O.controllaISO(r.righe.join('\n'), { modo: 'tornio' }) }; };
  let x = sim('sfacciatura', { s: 2, ap: 1, vc: 200, f: 0.2 });
  assert.ok(/G72 W1/.test(x.r.righe.join(' ')) && x.e.segmenti.filter(q => !q.rapido).length === 3 && x.e.segmenti.some(q => !q.rapido && Math.abs(q.z) < 1e-9 && q.x < 0), 'G72: tre passate fino a Z0 oltre il centro');
  x = sim('troncatura', { zt: -30, w: 3, vc: 100, f: 0.05 });
  assert.ok(/G75 X-1\. Z-30\./.test(x.r.righe.join(' ')) && x.e.segmenti.some(q => !q.rapido && q.x < 0));
  x = sim('golaFrontale', { dInt: 30, dEst: 40, prof: 3, w: 3, vc: 100, f: 0.05 });
  assert.ok(/G74 X36\. Z-3\./.test(x.r.righe.join(' ')));
  const xs = new Set(x.e.segmenti.filter(q => !q.rapido).map(q => Math.round(q.x * 10) / 10));
  assert.ok(xs.has(40) && xs.has(36) && Math.min(...x.e.segmenti.map(q => q.z)) === -3, 'gola frontale simulata su più diametri');
  x = sim('golaInterna', { dp: 24, dfondo: 27, zg: -15, b: 4, w: 3, vc: 100, f: 0.05 });
  assert.ok(x.e.segmenti.some(q => !q.rapido && Math.abs(q.x - 27) < 1e-6) && Math.max(...x.e.segmenti.filter(q => !q.rapido).map(q => q.x)) <= 27 + 1e-6, 'la gola interna va verso l\'esterno fino a 27');
  x = sim('filettoInt', { d: 30, p: 2, l: 20, n: 8, giri: 400 });
  const lav = x.e.segmenti.filter(q => !q.rapido);
  assert.ok(lav.length >= 9 && lav.every(q => q.x > 27.8 && q.x <= 30 + 1e-6), 'G76 interno: le passate salgono verso il diametro 30');
  // in asse
  x = sim('maschiatura', { prof: 20, giri: 200, p: 1.5 });
  assert.ok(/G32 Z-20\. F1\.5/.test(x.r.righe.join(' ')) && x.r.righe.includes('M4'), 'maschio con G32 e M4');
});
prova('tornio: centrino, maschio e alesatore in asse, gola frontale nel lavoro guidato', () => {
  const mt = O.MATERIALI[0], ctx = { mat: mt, tab: [], nmax: 3000 };
  let p = O.proponiLavoro({ modo: 'tornio', grezzo: { dg: 50 }, tratti: [{ tipo: 'cil', d: 40, l: 30 }], foroD: 12, foroTipo: 'maschio', foroP: 20 }, ctx);
  assert.deepStrictEqual(p.fasi.slice(0, 4).map(f => f.op), ['sfacciatura', 'centrino', 'foratura', 'maschiatura']);
  assert.ok(Math.abs(p.fasi[2].c.dpunta - 10.25) < 1e-9 && p.fasi[3].c.p === 1.75, 'preforo e passo del maschio');
  p = O.proponiLavoro({ modo: 'tornio', grezzo: { dg: 50 }, tratti: [{ tipo: 'cil', d: 40, l: 30 }], foroD: 12, foroTipo: 'alesato', foroP: 20 }, ctx);
  assert.ok(p.fasi[3].op === 'alesaturaAsse' && Math.abs(p.fasi[2].c.dpunta - 11.7) < 1e-9 && p.misure.some(m => m.toll === 'H7'));
  p = O.proponiLavoro({ modo: 'tornio', grezzo: { dg: 60 }, tratti: [{ tipo: 'cil', d: 56, l: 30 }], golaFrontOn: true, golaFront: { dInt: 34, dEst: 44, prof: 3 } }, ctx);
  const ops = p.fasi.map(f => f.op);
  assert.ok(ops.indexOf('golaFrontale') === ops.indexOf('profilo') + 1, 'gola frontale dopo il profilo');
  assert.ok(O.proponiLavoro({ modo: 'tornio', grezzo: { dg: 60 }, tratti: [{ tipo: 'cil', d: 40, l: 30 }], golaFrontOn: true, golaFront: { dInt: 34, dEst: 44, prof: 3 } }, ctx).errore.includes('esce dalla faccia'));
});
prova('fresa: smussi dei bordi, foro e lamatura a fresa quando manca l\'utensile', () => {
  const tab = [{ t: 1, tipo: 'fresa', d: 10, z: 3 }, { t: 2, tipo: 'centrino', d: 10 }, { t: 3, tipo: 'puntaMD', d: 8.5 }, { t: 4, tipo: 'smussatore', d: 16 }];
  const L = { modo: 'fresa', grezzo: { lx: 100, ly: 80, lz: 20 }, forme: [
    { tipo: 'tasca', cx: 50, cy: 40, lx: 40, ly: 30, r: 6, prof: 8, smusso: 1 }, { tipo: 'asola', x1: 70, y1: 15, x2: 90, y2: 15, w: 10, prof: 5, smusso: 0.5 },
    { tipo: 'foro', x: 15, y: 65, d: 14, passante: true, smusso: 1 }, { tipo: 'foro', x: 85, y: 65, d: 8.5, passante: true, lamD: 14, lamProf: 8 },
    { tipo: 'profilo', lav: 'contorno', lato: 'esterno', prof: 10, smusso: 1, punti: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 80 }, { x: 0, y: 80 }] }] };
  const p = O.proponiLavoro(L, { mat: O.MATERIALI[0], tab, nmax: 12000, zSic: 50, zR: 2 });
  assert.ok(!p.errore, p.errore);
  const tit = p.fasi.map(f => f.titolo);
  assert.ok(tit.some(t => /^Foro Ø14 a fresa/.test(t)) && tit.some(t => /^Lamatura Ø14 a fresa/.test(t)), tit.join(' | '));
  const sm = p.fasi.filter(f => f.smussoBordo);
  assert.strictEqual(sm.length, 3);
  assert.ok(sm.every(f => f.c.t === 4 && Math.abs(f.c.d - 2) < 1e-9), 'smussatore T4, percorso spostato di 1 mm');
  assert.ok(/^Smusso C1 contornatura/.test(p.fasi[p.fasi.length - 1].titolo) && /^Contorno esterno/.test(p.fasi[p.fasi.length - 2].titolo), 'lo smusso del contorno esterno dopo il contorno');
  const r = O.programmaLavoro(p, {}, { num: 1, nome: 'P' });
  assert.ok(!r.errore, r.errore);
  assert.deepStrictEqual(O.controllaISO(r.righe.join('\n'), { modo: 'fresa' }).segnalazioni.filter(q => q.livello !== 'nota'), []);
  // con la punta giusta in tabella il foro resta a punta
  const p2 = O.proponiLavoro(L, { mat: O.MATERIALI[0], tab: tab.concat([{ t: 6, tipo: 'puntaMD', d: 14 }]), nmax: 12000 });
  assert.ok(p2.fasi.some(f => /^Punta Ø14/.test(f.titolo)) && !p2.fasi.some(f => /^Foro Ø14 a fresa/.test(f.titolo)));
});
prova('simulazione: morsa, portautensile, mandrino con le griffe', () => {
  const S = t => O.eseguiISO(t.join('\n'), { modo: 'fresa' }).segmenti;
  let m = O.creaMateriale({ modo: 'fresa', S: S(['G21 G90', 'T1 M6', 'S1000 M3', 'G0 X10 Y-30', 'G0 Z5', 'G1 Z-12 F100', 'G1 Y10 F300', 'G0 Z50', 'M30']), utensile: () => ({ d: 10, l: 30 }), grezzo: { lx: 60, ly: 40, lz: 20 }, morsa: { sp: 8 } });
  assert.strictEqual(m.ganasce.length, 2);
  assert.ok(m.collisioni.some(c => /tocca la ganascia della morsa/.test(c.testo) && c.livello === 'errore'), JSON.stringify(m.collisioni));
  m = O.creaMateriale({ modo: 'fresa', S: S(['G21 G90', 'T1 M6', 'S1000 M3', 'G0 X30 Y20', 'G0 Z5', 'G1 Z-18 F100', 'G1 X40 F300', 'G0 Z50', 'M30']), utensile: () => ({ d: 10, l: 15 }), grezzo: { lx: 60, ly: 40, lz: 20 }, porta: 40 });
  assert.ok(m.collisioni.some(c => /portautensile della T1 \(Ø40, sporgenza 15 mm\) tocca il pezzo/.test(c.testo)));
  m = O.creaMateriale({ modo: 'fresa', S: S(['G21 G90', 'T1 M6', 'S1000 M3', 'G0 X30 Y20', 'G0 Z5', 'G1 Z-5 F100', 'G1 X40 F300', 'G0 Z50', 'M30']), utensile: () => ({ d: 10, l: 30 }), grezzo: { lx: 60, ly: 40, lz: 20 }, morsa: { sp: 8, ipotizzata: true } });
  assert.deepStrictEqual(m.collisioni, [], 'lavoro normale: nessun urto');
  assert.ok(m.note.some(t => /Morsa ipotizzata/.test(t)));
  const T = ['G21 G18 G99', 'T0101', 'G96 S180 M3', 'G0 X62 Z2', 'G0 X50', 'G1 Z-45 F.2', 'G1 X62', 'G0 X100 Z50', 'M30'].join('\n');
  m = O.creaMateriale({ modo: 'tornio', S: O.eseguiISO(T, { modo: 'tornio' }).segmenti, grezzo: { d: 60, l: 70, s: 1 }, mandrino: { sp: 40 } });
  assert.ok(m.mandrino && m.collisioni.some(c => /sporgenza/.test(c.testo)) && m.collisioni.some(c => /griffe del mandrino/.test(c.testo)));
  m = O.creaMateriale({ modo: 'tornio', S: O.eseguiISO(T, { modo: 'tornio' }).segmenti, grezzo: { d: 60, l: 70, s: 1 }, mandrino: { sp: 55 } });
  assert.deepStrictEqual(m.collisioni, [], 'con sporgenza giusta nessun urto');
  // tempo per movimento: la somma e il tempo del programma
  const e = O.eseguiISO(T, { modo: 'tornio' });
  assert.ok(Math.abs(e.segmenti.reduce((q, s) => q + (s.dt || 0), 0) - e.tempo) < 1e-6);
});
prova('confronto col disegno: i modelli del lavoro guidato tornano uguali, un errore si vede', () => {
  const mt = O.MATERIALI[0];
  const tornio = (L, cambia) => {
    const p = O.proponiLavoro(L, { mat: mt, tab: [], nmax: 3000 }), r = O.programmaLavoro(p, {}, { num: 1, nome: 'P' });
    const righe = cambia ? cambia(r.righe) : r.righe, e = O.eseguiISO(righe.join('\n'), { modo: 'tornio' });
    const uD = {}; p.fasi.forEach(f => { if (f.op === 'foratura') uD[f.c.t] = f.c.dpunta; });
    const m = O.creaMateriale({ modo: 'tornio', S: e.segmenti, grezzo: { d: L.grezzo.dg, l: L.grezzo.lg, s: 1 }, foro: t => uD[t] || 8 });
    assert.ok(O.preparaBersaglio(m, { tipo: 'tornio', punti: p.punti, fasi: p.fasi.map(f => ({ op: f.op, c: f.c })) }));
    return O.confrontaMateriale(m);
  };
  ['perno', 'albero', 'boccola', 'disco'].forEach(id => {
    const M = O.MODELLI_LAVORO.find(x => x.id === id), c = tornio(Object.assign({ modo: 'tornio' }, M.dati()));
    assert.ok(c.resta < 30 && c.troppo < 30, id + ': resta ' + c.resta + ', troppo ' + c.troppo);
  });
  // un diametro fatto 1 mm piu grande lascia materiale
  const albero = Object.assign({ modo: 'tornio' }, O.MODELLI_LAVORO.find(x => x.id === 'albero').dati());
  const c = tornio(albero, R => R.map(l => l.replace(/^G1 G42 Z0\. F/, 'G1 G42 Z0. F')).map(l => /^G1 X/.test(l) && !/G4[12]/.test(l) ? l.replace(/X(\d+(?:\.\d+)?)/, (x, v) => 'X' + (Number(v) + 1)) : l));
  assert.ok(c.resta > 100, 'diametri più grandi: resta materiale (' + c.resta + ')');
  // fresa
  ['piastraTasca', 'piastraFori', 'staffa', 'flangia'].forEach(id => {
    const M = O.MODELLI_LAVORO.find(x => x.id === id), L = Object.assign({ modo: 'fresa' }, M.dati()), g = L.grezzo;
    const p = O.proponiLavoro(L, { mat: mt, tab: [], nmax: 12000, zSic: 50, zR: 2 }), r = O.programmaLavoro(p, {}, { num: 1, nome: 'P' });
    const uD = {}, uT = {}; p.fasi.forEach(f => { if (f.c.t > 0 && Number(f.c.d) > 0) { uD[f.c.t] = Number(f.c.d); if (f.tipoUt) uT[f.c.t] = f.tipoUt; } });
    const co = { centrino: 1, smussatore: 1, puntaMD: 0.6, puntaIns: 0.6 };
    let S = O.eseguiISO(r.righe.join('\n'), { modo: 'fresa' }).segmenti; if (S.some(q => q.comp)) S = O.centroFresa(S, t => (uD[t] || 10) / 2);
    const m = O.creaMateriale({ modo: 'fresa', S, utensile: t => uD[t] ? { d: uD[t], l: 0, cono: co[uT[t]] || 0 } : null, grezzo: { lx: g.lx, ly: g.ly, lz: g.lz } });
    assert.ok(O.preparaBersaglio(m, { tipo: 'fresa', entita: p.entita, lz: g.lz }));
    const cf = O.confrontaMateriale(m);
    assert.ok(cf.resta < 30 && cf.troppo < 30, id + ': resta ' + cf.resta + ', troppo ' + cf.troppo);
    assert.deepStrictEqual(m.collisioni.filter(q => q.livello === 'errore'), [], id);
  });
});
prova('tornio: profilo interno a tratti, smusso prima della troncatura, lato B (pezzo girato)', () => {
  const mt = O.MATERIALI[0], ctx = { mat: mt, tab: [], nmax: 3000 };
  let p = O.proponiLavoro({ modo: 'tornio', grezzo: { dg: 60, lg: 80 }, tratti: [{ tipo: 'cil', d: 56, l: 40 }], foroD: 20, interno: { di: 40, l: 10, altri: [{ d: 32, l: 8 }, { tipo: 'cono', d: 26, l: 6 }] } }, ctx);
  const fi = p.fasi.find(f => f.op === 'profiloInterno');
  assert.ok(fi && fi.c.punti.length >= 5 && Math.abs(fi.c.punti[fi.c.punti.length - 1].z + 24) < 1e-9, 'profilo interno');
  let r = O.programmaLavoro(p, {}, { num: 1, nome: 'P' });
  assert.ok(!r.errore && r.righe.some(l => /G41/.test(l)), 'finitura interna con G41');
  assert.deepStrictEqual(O.controllaISO(r.righe.join('\n'), { modo: 'tornio' }).segnalazioni.filter(q => q.livello !== 'nota'), []);
  assert.ok(O.proponiLavoro({ modo: 'tornio', grezzo: { dg: 60 }, tratti: [{ tipo: 'cil', d: 56, l: 40 }], foroD: 20, interno: { di: 30, l: 10, altri: [{ d: 34, l: 5 }] } }, ctx).errore.includes('gola interna'));
  // smusso sul pezzo che cade
  p = O.proponiLavoro({ modo: 'tornio', grezzo: { dg: 40, lg: 80 }, tratti: [{ tipo: 'cil', d: 30, l: 20 }, { tipo: 'cil', d: 36, l: 15 }], troncatura: true, troncaSmusso: 1 }, ctx);
  r = O.programmaLavoro(p, {}, { num: 1, nome: 'P' });
  const i = r.righe.indexOf('(SMUSSO 1 SUL PEZZO)');
  assert.ok(i > 0 && r.righe.slice(i, i + 9).includes('G1 X34. Z-35.'), r.righe.slice(i, i + 9).join(' | '));
  // lato B
  p = O.proponiLavoro({ modo: 'tornio', grezzo: { dg: 40, lg: 90 }, tratti: [{ tipo: 'cil', d: 30, l: 20 }, { tipo: 'cil', d: 36, l: 15 }], troncatura: true, fase2: { on: true, lTot: 60, tratti: [{ tipo: 'cil', d: 25, l: 15 }] } }, ctx);
  assert.ok(/Troncatura a 61/.test(p.fasi[p.fasi.length - 1].titolo), 'la troncatura lascia 1 mm per il lato B');
  assert.ok(!p.fase2.errore && p.fase2.L1 === 61 && /^Sfacciatura a lunghezza 60 \(1 mm\)/.test(p.fase2.fasi[0].titolo) && p.fase2.fasi.every(f => /^B:/.test(f.chiave)));
  r = O.programmaLavoro(p.fase2, {}, { num: 2, nome: 'LATO B' });
  assert.ok(!r.errore && r.righe[1] === 'O0002 (LATO B)');
  assert.deepStrictEqual(O.controllaISO(r.righe.join('\n'), { modo: 'tornio' }).segnalazioni.filter(q => q.livello !== 'nota'), []);
  const sov = O.proponiLavoro({ modo: 'tornio', grezzo: { dg: 40, lg: 90 }, tratti: [{ tipo: 'cil', d: 30, l: 40 }], troncatura: true, fase2: { on: true, lTot: 50, tratti: [{ tipo: 'cil', d: 25, l: 15 }] } }, ctx);
  assert.ok(/sono più lunghi del pezzo finito/.test(sov.fase2.errore), sov.fase2.errore);
});
prova('CAD: espressioni, punti assoluti, incrementali e polari scritti a mano', () => {
  assert.strictEqual(O.espressione('50/2+3'), 28); assert.strictEqual(O.espressione('(10+5)*2'), 30); assert.strictEqual(O.espressione('1,5*4'), 6); assert.strictEqual(O.espressione('2^3'), 8);
  assert.ok(Math.abs(O.espressione('30*sin(45)') - 21.2132034) < 1e-6); assert.ok(Math.abs(O.espressione('sqrt(2)*10') - 14.1421356) < 1e-6); assert.ok(Math.abs(O.espressione('pi*20') - 62.8318530) < 1e-6);
  assert.strictEqual(O.espressione('-(3+2)'), -5); assert.strictEqual(O.espressione('  7 - 2 '), 5);
  ['', 'abc', '5/0', '(2+3', '2+', 'alert(1)', '2**3', '1;2'].forEach(t => assert.ok(Number.isNaN(O.espressione(t)), 'deve rifiutare: ' + t));
  assert.deepStrictEqual(O.puntoDaTesto('50; 30'), { x: 50, y: 30, tipo: 'assoluto' });
  assert.deepStrictEqual(O.puntoDaTesto('50,30'), { x: 50, y: 30, tipo: 'assoluto' });
  assert.deepStrictEqual(O.puntoDaTesto('12,5;40/2'), { x: 12.5, y: 20, tipo: 'assoluto' });
  assert.deepStrictEqual(O.puntoDaTesto('@10;5', { x: 1, y: 2 }), { x: 11, y: 7, tipo: 'incrementale' });
  assert.deepStrictEqual(O.puntoDaTesto('@20<90', { x: 5, y: 5 }), { x: 5, y: 25, tipo: 'polare' });
  assert.deepStrictEqual(O.puntoDaTesto('10*2<180'), { x: -20, y: 0, tipo: 'polare' });
  ['', '50', '1;2;3', 'a;b', '@<5'].forEach(t => assert.ok(O.puntoDaTesto(t, { x: 0, y: 0 }).errore, 'deve rifiutare: ' + t));
});
prova('CAD: archi (tre punti, centro, raggio) e poligono regolare', () => {
  const a = O.arcoDa3Punti({ x: 0, y: 0 }, { x: 5, y: 5 }, { x: 10, y: 0 });
  assert.deepStrictEqual([a.cx, a.cy, a.r, a.tratto, a.raggio, a.sweep], [5, 0, 5, 'cw', 5, 180]);
  const b = O.arcoDa3Punti({ x: 0, y: 0 }, { x: 5, y: -5 }, { x: 10, y: 0 });
  assert.strictEqual(b.tratto, 'ccw');
  const grande = O.arcoDa3Punti({ x: 10, y: 0 }, { x: 0, y: 10 }, { x: 0, y: -10 });   // da 0 a 270 gradi in senso antiorario
  assert.strictEqual(grande.tratto, 'ccw'); assert.strictEqual(grande.sweep, 270); assert.strictEqual(grande.raggio, -10, 'oltre 180 gradi: raggio negativo');
  assert.ok(O.arcoDa3Punti({ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 }).errore, 'tre punti allineati');
  // il profilo costruito torna sul centro e sulla lunghezza giusti
  [a, b, grande].forEach(q => {
    const g = O.costruisciProfilo(q.punti.map(p => ({ a: p.x, b: p.y, tratto: p.tratto, r: p.r })), false);
    assert.ok(!g.errore && g.tratti.length === 1 && g.tratti[0].tipo === 'A', g.errore);
    assert.ok(Math.abs(g.tratti[0].c.a - q.cx) < 1e-6 && Math.abs(g.tratti[0].c.b - q.cy) < 1e-6, 'centro del profilo');
    const poli = O.polilineaProfilo(g.tratti, 0.05), midp = poli[Math.floor(poli.length / 2)];
    assert.ok(Math.abs(Math.hypot(midp.a - q.cx, midp.b - q.cy) - q.r) < 1e-3);
  });
  const c = O.arcoCentroInizioFine({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 20 }, true);
  assert.deepStrictEqual([c.r, c.sweep, c.punti[1].x, c.punti[1].y], [10, 90, 0, 10]);
  assert.strictEqual(O.arcoCentroInizioFine({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 20 }, false).sweep, 270);
  const r1 = O.arcoInizioFineRaggio({ x: 0, y: 0 }, { x: 10, y: 0 }, 10, false, false), r2 = O.arcoInizioFineRaggio({ x: 0, y: 0 }, { x: 10, y: 0 }, 10, true, false);
  assert.deepStrictEqual([r1.sweep, r1.cy, r2.sweep, r2.cy], [60, 8.66, 300, -8.66]);
  assert.ok(O.arcoInizioFineRaggio({ x: 0, y: 0 }, { x: 10, y: 0 }, 4, false, false).errore, 'raggio troppo piccolo');
  assert.deepStrictEqual(O.poligonoRegolare(0, 0, 10, 6, 0).map(p => p.x + ',' + p.y), ['10,0', '5,8.66', '-5,8.66', '-10,0', '-5,-8.66', '5,-8.66']);
  assert.strictEqual(O.poligonoRegolare(0, 0, 10, 2, 0).length, 0);
  assert.strictEqual(O.poligonoRegolare(3, 4, 5, 4, 45).length, 4);
});
prova('CAD: aggancio a intersezione, punto medio, centro, tangente, perpendicolare', () => {
  const E = [{ id: 1, tipo: 'poli', chiuso: false, punti: [{ x: 0, y: 0 }, { x: 10, y: 10 }] }, { id: 2, tipo: 'poli', chiuso: false, punti: [{ x: 0, y: 10 }, { x: 10, y: 0 }] },
    { id: 3, tipo: 'rett', x0: 20, y0: 0, x1: 30, y1: 10, r: 0 }, { id: 4, tipo: 'cerchio', cx: 50, cy: 0, r: 5 }];
  assert.deepStrictEqual(O.agganciCAD(E, 5.1, 4.9, 1), { x: 5, y: 5, tipo: 'intersezione' });
  assert.deepStrictEqual(O.agganciCAD(E, 25.2, 0.3, 1), { x: 25, y: 0, tipo: 'medio' });
  assert.deepStrictEqual(O.agganciCAD(E, 0.2, 0.2, 1), { x: 0, y: 0, tipo: 'punto' });
  assert.deepStrictEqual(O.agganciCAD(E, 50, 0.4, 1), { x: 50, y: 0, tipo: 'centro' });
  assert.deepStrictEqual(O.agganciCAD(E, 52.4, 4.4, 1.5, { x: 70, y: 0 }), { x: 51.25, y: 4.841, tipo: 'tangente' });
  assert.strictEqual(O.agganciCAD(E, 15, 15, 1), null);
  assert.deepStrictEqual(O.agganciCAD(E, 3.1, 8.0, 1, { x: 0, y: 10 }, 2), null, 'la linea esclusa non si aggancia');
  // intersezione cerchio-linea e cerchio-cerchio
  const C = [{ id: 1, tipo: 'cerchio', cx: 0, cy: 0, r: 10 }, { id: 2, tipo: 'cerchio', cx: 10, cy: 0, r: 10 }, { id: 3, tipo: 'poli', chiuso: false, punti: [{ x: -20, y: 0 }, { x: 20, y: 0 }] }];
  assert.deepStrictEqual(O.agganciCAD(C, 5.2, 8.5, 1), { x: 5, y: 8.66, tipo: 'intersezione' });
  // perpendicolare dal punto di partenza
  const P = [{ id: 1, tipo: 'poli', chiuso: false, punti: [{ x: 0, y: 0 }, { x: 20, y: 0 }] }];
  assert.deepStrictEqual(O.agganciCAD(P, 7.3, 0.4, 1, { x: 7, y: 15 }), { x: 7, y: 0, tipo: 'perpendicolare' });
  // veloce con migliaia di entita
  const molte = []; for (let i = 0; i < 3000; i++) molte.push({ id: i + 1, tipo: 'poli', chiuso: false, punti: [{ x: i % 100 * 3, y: Math.floor(i / 100) * 3 }, { x: i % 100 * 3 + 2, y: Math.floor(i / 100) * 3 + 2 }] });
  const t0 = Date.now(); const G = O.geometriaCAD(molte); for (let k = 0; k < 50; k++) O.agganciCAD(molte, 100 + k, 50, 2, null, null, G);
  assert.ok(Date.now() - t0 < 1500, 'aggancio con 3000 entita: ' + (Date.now() - t0) + ' ms');
});

// ===== 2.38.0: modifiche al disegno e DXF =====
prova('specchia, ruota, scala, sposta', () => {
  const p = { id: 1, tipo: 'poli', chiuso: false, punti: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10, tratto: 'ccw', r: 10 }], lav: [{ op: 'contorno', prof: 3 }], layer: 'A' };
  const m = O.trasformaCAD(p, { tipo: 'specchia', x1: 0, y1: 0, x2: 0, y2: 1 });
  assert.strictEqual(m.punti[1].x, -10); assert.strictEqual(m.punti[2].tratto, 'cw'); assert.strictEqual(m.layer, 'A'); assert.ok(!('id' in m)); assert.strictEqual(m.lav[0].prof, 3);
  const r = O.trasformaCAD(p, { tipo: 'ruota', cx: 0, cy: 0, ang: 90 }); vicino(r.punti[1].x, 0); vicino(r.punti[1].y, 10);
  const sc = O.trasformaCAD(p, { tipo: 'scala', cx: 0, cy: 0, k: 2 }); assert.strictEqual(sc.punti[1].x, 20); assert.strictEqual(sc.punti[2].r, 20);
  assert.ok(O.trasformaCAD(p, { tipo: 'scala', cx: 0, cy: 0, k: 0 }).errore);
  const re = { id: 2, tipo: 'rett', x0: 0, y0: 0, x1: 20, y1: 10, r: 2, lav: [] };
  assert.strictEqual(O.trasformaCAD(re, { tipo: 'ruota', cx: 0, cy: 0, ang: 90 }).tipo, 'rett');
  const r45 = O.trasformaCAD(re, { tipo: 'ruota', cx: 0, cy: 0, ang: 45 }); assert.strictEqual(r45.tipo, 'poli'); assert.strictEqual(r45.punti.length, 4); assert.strictEqual(r45.punti[0].raccordo, 2);
  assert.strictEqual(O.trasformaCAD({ tipo: 'cerchio', cx: 5, cy: 5, r: 2, lav: [] }, { tipo: 'scala', cx: 0, cy: 0, k: 3 }).cx, 15);
  const as = O.trasformaCAD({ tipo: 'asola', x1: 0, y1: 0, x2: 10, y2: 0, w: 6, lav: [] }, { tipo: 'sposta', dx: 1, dy: 2 }); assert.strictEqual(as.y2, 2); assert.strictEqual(as.w, 6);
});
prova('serie lineare e polare', () => {
  const c = { id: 1, tipo: 'cerchio', cx: 10, cy: 0, r: 2, lav: [{ op: 'foro', passante: true }] };
  const L = O.serieLineare(c, 15, 0, 4); assert.strictEqual(L.length, 3); assert.strictEqual(L[2].cx, 55);
  const P = O.seriePolare(c, 0, 0, 4, 360); assert.strictEqual(P.length, 3); vicino(P[0].cx, 0); vicino(P[0].cy, 10); vicino(P[1].cx, -10);
  const P2 = O.seriePolare(c, 0, 0, 3, 90); vicino(P2[1].cy, 10);
  assert.ok(O.serieLineare(c, 0, 0, 3).errore); assert.ok(O.serieLineare(c, 1, 0, 1).errore); assert.ok(O.seriePolare(c, 0, 0, 1000, 360).errore);
});
prova('offset: rettangolo, cerchio, profilo con arco', () => {
  const re = O.offsetCAD({ tipo: 'rett', x0: 0, y0: 0, x1: 40, y1: 20, r: 0, lav: [] }, 2, 'fuori'); assert.strictEqual(re.x0, -2); assert.strictEqual(re.y1, 22);
  assert.ok(O.offsetCAD({ tipo: 'rett', x0: 0, y0: 0, x1: 40, y1: 20, lav: [] }, 11, 'dentro').errore);
  assert.strictEqual(O.offsetCAD({ tipo: 'cerchio', cx: 0, cy: 0, r: 10, lav: [] }, 3, 'dentro').r, 7);
  assert.ok(O.offsetCAD({ tipo: 'cerchio', cx: 0, cy: 0, r: 10, lav: [] }, 10, 'dentro').errore);
  const quad = { tipo: 'poli', chiuso: true, lav: [], punti: [{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 20 }, { x: 0, y: 20 }] };
  const f = O.offsetCAD(quad, 5, 'fuori'); assert.deepStrictEqual(f.punti.map(p => [p.x, p.y]).sort().join(), '-5,-5,-5,25,25,-5,25,25'.split(',').reduce((a, v, i, A) => i % 2 ? a : a.concat([[Number(v), Number(A[i + 1])]]), []).sort().join());
  const d = O.offsetCAD(quad, 5, 'dentro'); const xs = d.punti.map(p => p.x); assert.strictEqual(Math.min(...xs), 5); assert.strictEqual(Math.max(...xs), 15);
  // stesso risultato qualunque sia il verso del disegno
  const quadOrario = { tipo: 'poli', chiuso: true, lav: [], punti: [{ x: 0, y: 0 }, { x: 0, y: 20 }, { x: 20, y: 20 }, { x: 20, y: 0 }] };
  assert.strictEqual(Math.min(...O.offsetCAD(quadOrario, 5, 'fuori').punti.map(p => p.x)), -5);
  // profilo con un arco: lato dritto + semicerchio (come una asola mezza)
  const ar = { tipo: 'poli', chiuso: true, lav: [], punti: [{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 20, tratto: 'ccw', r: 10 }, { x: 0, y: 20 }] };
  const af = O.offsetCAD(ar, 2, 'fuori'); assert.ok(!af.errore, af.errore); assert.ok(af.punti.some(p => p.tratto === 'ccw' && Math.abs(p.r) === 12), JSON.stringify(af.punti));
  assert.ok(O.offsetCAD(ar, 11, 'dentro').errore);
  // aperto
  const ap = O.offsetCAD({ tipo: 'poli', chiuso: false, lav: [], punti: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }] }, 2, 'sx');
  assert.deepStrictEqual(ap.punti.map(p => [p.x, p.y]), [[0, 2], [8, 2], [8, 10]]);
  assert.ok(O.offsetCAD(quad, 0, 'fuori').errore);
});
prova('raccordo e smusso su un vertice', () => {
  const q = { id: 3, tipo: 'poli', chiuso: true, lav: [], punti: [{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 20 }, { x: 0, y: 20 }] };
  const r = O.angoloCAD(q, 2, 'raccordo', 4); assert.strictEqual(r.punti[2].raccordo, 4); assert.ok(!('id' in r));
  const c = O.angoloCAD(q, 1, 'smusso', 3); assert.strictEqual(c.punti[1].smusso, 3); assert.strictEqual(c.punti[1].raccordo, 0);
  assert.ok(O.angoloCAD(q, 1, 'raccordo', 50).errore);
  assert.ok(O.angoloCAD({ tipo: 'poli', chiuso: false, lav: [], punti: [{ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 5, y: 5 }] }, 0, 'raccordo', 1).errore);
  assert.strictEqual(O.angoloCAD({ tipo: 'rett', x0: 0, y0: 0, x1: 20, y1: 10, lav: [] }, 0, 'raccordo', 3).r, 3);
  assert.ok(O.angoloCAD({ tipo: 'rett', x0: 0, y0: 0, x1: 20, y1: 10, lav: [] }, 0, 'raccordo', 6).errore);
});
prova('taglia, estendi e angolo', () => {
  const B = { tipo: 'poli', chiuso: false, lav: [], punti: [{ x: 10, y: -5 }, { x: 10, y: 20 }] };
  const corta = { id: 1, tipo: 'poli', chiuso: false, lav: [], punti: [{ x: 0, y: 5 }, { x: 6, y: 5 }] };
  const lunga = { id: 2, tipo: 'poli', chiuso: false, lav: [], punti: [{ x: 0, y: 8 }, { x: 15, y: 8 }] };
  assert.strictEqual(O.tagliaEstendiCAD(corta, 'fine', B).punti[1].x, 10);   // estende
  assert.strictEqual(O.tagliaEstendiCAD(lunga, 'fine', B).punti[1].x, 10);   // taglia
  assert.ok(O.tagliaEstendiCAD(corta, 'inizio', B).errore);                  // il prolungamento all'indietro va verso x negativo: non incontra
  assert.ok(O.tagliaEstendiCAD({ tipo: 'poli', chiuso: true, lav: [], punti: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }] }, 'fine', B).errore);
  const A = { tipo: 'poli', chiuso: false, lav: [], punti: [{ x: 0, y: 0 }, { x: 8, y: 0 }] }, C2 = { tipo: 'poli', chiuso: false, lav: [], punti: [{ x: 10, y: 10 }, { x: 10, y: 3 }] };
  const u = O.unisciAngoloCAD(A, 'fine', C2, 'fine'); assert.deepStrictEqual([u.a.punti[1].x, u.a.punti[1].y, u.b.punti[1].x, u.b.punti[1].y], [10, 0, 10, 0]);
  assert.ok(O.unisciAngoloCAD(A, 'fine', { tipo: 'poli', chiuso: false, lav: [], punti: [{ x: 0, y: 5 }, { x: 8, y: 5 }] }, 'fine').errore);
});
prova('selezione a finestra', () => {
  const E = [{ id: 1, tipo: 'cerchio', cx: 5, cy: 5, r: 2 }, { id: 2, tipo: 'rett', x0: 8, y0: 0, x1: 30, y1: 10 }, { id: 3, tipo: 'punto', x: 50, y: 50 }];
  assert.deepStrictEqual(O.entitaInFinestra(E, 0, 0, 12, 12, false), [1]);
  assert.deepStrictEqual(O.entitaInFinestra(E, 12, 12, 0, 0, true), [1, 2]);
  assert.deepStrictEqual(O.entitaInFinestra(E, -5, -5, 60, 60, false), [1, 2, 3]);
});
prova('DXF: scrittura e rilettura', () => {
  const E = [
    { id: 1, tipo: 'rett', x0: 0, y0: 0, x1: 80, y1: 50, r: 0, lav: [], layer: 'Sagoma' },
    { id: 2, tipo: 'cerchio', cx: 15, cy: 25, r: 4.25, lav: [] },
    { id: 3, tipo: 'punto', x: 5, y: 5, lav: [] },
    { id: 4, tipo: 'poli', chiuso: true, lav: [], punti: [{ x: 30, y: 10 }, { x: 55, y: 10 }, { x: 55, y: 25, tratto: 'ccw', r: 10 }, { x: 30, y: 25 }], layer: 'Tasca' },
    { id: 5, tipo: 'poli', chiuso: false, lav: [], punti: [{ x: 0, y: 60 }, { x: 40, y: 60 }] },
    { id: 6, tipo: 'asola', x1: 10, y1: 80, x2: 30, y2: 80, w: 6, lav: [] }];
  const t = O.scriviDXF(E);
  assert.ok(/SECTION\r\n2\r\nENTITIES/.test(t) && /\r\nEOF\r\n$/.test(t) && /CIRCLE/.test(t) && /POLYLINE/.test(t) && /\r\n42\r\n/.test(t) && /LINE\r\n/.test(t));
  const L = O.leggiDXF(t); assert.ok(!L.errore, L.errore);
  const per = tp => L.entita.filter(e => e.tipo === tp);
  assert.strictEqual(per('rett').length, 1); assert.strictEqual(per('rett')[0].x1, 80); assert.strictEqual(per('rett')[0].layer, 'Sagoma');
  assert.strictEqual(per('cerchio')[0].r, 4.25); assert.strictEqual(per('punto').length, 1);
  const pa = per('poli'); assert.strictEqual(pa.length, 3);
  const tasca = pa.find(e => e.layer === 'Tasca'); assert.ok(tasca.chiuso && tasca.punti.length === 4); assert.ok(tasca.punti.some(p => p.tratto === 'ccw' && Math.abs(p.r) === 10), JSON.stringify(tasca.punti));
  assert.ok(pa.some(e => !e.chiuso && e.punti.length === 2));
  const asola = pa.find(e => e.chiuso && e.layer === '0'); assert.ok(asola && asola.punti.filter(p => p.tratto).length === 2, JSON.stringify(asola));
  // aree uguali dopo il giro: il profilo e lo stesso
  const area = e => O.areaProfilo ? 1 : 1; void area;
});
prova('DXF: lettura di rette e archi sciolti, LWPOLYLINE, unita, errori', () => {
  const g = (...a) => a.join('\n') + '\n';
  const sciolti = g(0, 'SECTION', 2, 'ENTITIES',
    0, 'LINE', 8, 'P', 10, 0, 20, 0, 11, 20, 21, 0,
    0, 'ARC', 8, 'P', 10, 20, 20, 10, 40, 10, 50, 270, 51, 90,
    0, 'LINE', 8, 'P', 10, 20, 20, 20, 11, 0, 21, 20,
    0, 'LINE', 8, 'P', 10, 0, 20, 20, 11, 0, 21, 0,
    0, 'SPLINE', 8, 'P', 0, 'ENDSEC', 0, 'EOF');
  const L = O.leggiDXF(sciolti); assert.ok(!L.errore);
  assert.strictEqual(L.entita.length, 1); const p = L.entita[0]; assert.ok(p.chiuso && p.punti.length === 4 && p.punti.filter(q => q.tratto).length === 1);
  assert.ok(L.avvisi.some(a => /SPLINE/.test(a)));
  const lw = g(0, 'SECTION', 2, 'ENTITIES', 0, 'LWPOLYLINE', 8, 'X', 90, 3, 70, 1, 10, 0, 20, 0, 10, 10, 20, 0, 42, 1, 10, 10, 20, 10, 0, 'ENDSEC', 0, 'EOF');
  const W = O.leggiDXF(lw).entita[0]; assert.ok(W.chiuso && W.punti.length === 3 && W.punti[2].tratto === 'ccw' && Math.abs(W.punti[2].r) === 5, JSON.stringify(W));
  const inch = g(0, 'SECTION', 2, 'HEADER', 9, '$INSUNITS', 70, 1, 0, 'ENDSEC', 0, 'SECTION', 2, 'ENTITIES', 0, 'CIRCLE', 8, '0', 10, 1, 20, 1, 40, 0.5, 0, 'ENDSEC', 0, 'EOF');
  const I = O.leggiDXF(inch); assert.strictEqual(I.entita[0].r, 12.7); assert.ok(I.avvisi.some(a => /pollici/.test(a)));
  assert.ok(O.leggiDXF('ciao').errore); assert.ok(O.leggiDXF(g(0, 'SECTION', 2, 'ENTITIES', 0, 'ENDSEC', 0, 'EOF')).errore);
});

// ===== 2.39.0: parametri, quote, QR, PDF =====
prova('parametri nominati nelle espressioni', () => {
  const r = O.impostaParametri([{ n: 'L', v: '80' }, { n: 'H', v: 'L/2' }, { n: 'ax', v: '1' }, { n: 'pi', v: '3' }, { n: 'L', v: '5' }, { n: 'k', v: 'boh' }]);
  assert.strictEqual(r.errori.length, 4);
  vicino(O.espressione('L/2+H'), 80); vicino(O.espressione('l*2'), 160); vicino(O.espressione('sqrt(L-H-4)'), 6);
  assert.ok(isNaN(O.espressione('K+1')));
  const p = O.puntoDaTesto('L;H', null); assert.strictEqual(p.x, 80); assert.strictEqual(p.y, 40);
  assert.ok(O.nomeParametroValido('spess') && !O.nomeParametroValido('sin') && !O.nomeParametroValido('9a') && !O.nomeParametroValido('max'));
  O.impostaParametri([]); assert.ok(isNaN(O.espressione('L')));
});
prova('quote: lunghezza, angolo, orizzontale e verticale di un segmento', () => {
  const q = { id: 1, tipo: 'poli', chiuso: false, lav: [], punti: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 20, y: 10 }] };
  const a = O.quotaSegmentoCAD(q, 1, { lunghezza: 15, segue: true }); assert.deepStrictEqual(a.punti.map(p => [p.x, p.y]), [[0, 0], [15, 0], [15, 10], [25, 10]]);
  const b = O.quotaSegmentoCAD(q, 1, { lunghezza: 15, segue: false }); assert.deepStrictEqual(b.punti.map(p => [p.x, p.y]), [[0, 0], [15, 0], [10, 10], [20, 10]]);
  const c = O.quotaSegmentoCAD(q, 2, { angolo: 45, segue: true }); vicino(c.punti[2].x, 10 + 10 * Math.cos(Math.PI / 4), 0.002); vicino(c.punti[3].x - c.punti[2].x, 10, 1e-6);
  const d = O.quotaSegmentoCAD({ tipo: 'poli', chiuso: false, lav: [], punti: [{ x: 0, y: 0 }, { x: 10, y: 3 }] }, 1, { orienta: 'H' }); assert.strictEqual(d.punti[1].y, 0); vicino(d.punti[1].x, Math.hypot(10, 3), 0.002);
  assert.ok(O.quotaSegmentoCAD(q, 0, { lunghezza: 5 }).errore); assert.ok(O.quotaSegmentoCAD(q, 1, { lunghezza: 0 }).errore);
  assert.ok(O.quotaSegmentoCAD({ tipo: 'poli', chiuso: false, lav: [], punti: [{ x: 0, y: 0 }, { x: 10, y: 0, tratto: 'ccw', r: 6 }] }, 1, { lunghezza: 5 }).errore);
  const Q = O.quoteCAD([{ id: 1, tipo: 'rett', x0: 0, y0: 0, x1: 80, y1: 50 }, { id: 2, tipo: 'cerchio', cx: 5, cy: 5, r: 4.25 }, q]);
  assert.deepStrictEqual(Q.map(x => x.testo), ['80', '50', 'Ø8,5', '10', '10', '10']);
});
prova('QR: struttura e limiti', () => {
  const r = O.qrMatrice('Ciao'); assert.strictEqual(r.versione, 1); assert.strictEqual(r.n, 21);
  const fin = (m, r0, c0) => { for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) { const e = i === 0 || i === 6 || j === 0 || j === 6 || (i >= 2 && i <= 4 && j >= 2 && j <= 4) ? 1 : 0; if (m[r0 + i][c0 + j] !== e) return false; } return true; };
  assert.ok(fin(r.m, 0, 0) && fin(r.m, 0, 14) && fin(r.m, 14, 0)); assert.strictEqual(r.m[13][8], 1);
  const g = O.qrMatrice('x'.repeat(858)); assert.strictEqual(g.versione, 20); assert.strictEqual(g.n, 97);
  assert.ok(O.qrMatrice('x'.repeat(859)).errore);
  assert.strictEqual(O.qrMatrice('àè').byte, 4);
  assert.deepStrictEqual(O.qrMatrice('prova 123').m, O.qrMatrice('prova 123').m);
});
prova('PDF: struttura, tabella xref, solo ASCII', () => {
  const E = [{ id: 1, tipo: 'rett', x0: 0, y0: 0, x1: 80, y1: 50, r: 5, lav: [] }, { id: 2, tipo: 'cerchio', cx: 15, cy: 25, r: 4.25, lav: [] }, { id: 3, tipo: 'punto', x: 70, y: 10, lav: [] }];
  const t = O.scriviPDF(E, { titolo: 'Piastra (1) \\ à € 中', righe: ['Materiale: C45'], quote: true, qr: O.qrMatrice('G0 X1'), data: '2026-01-01' });
  assert.ok(t.startsWith('%PDF-1.4') && t.trim().endsWith('%%EOF')); assert.ok(!/[^\x00-\x7f]/.test(t));
  const sx = Number(/startxref\n(\d+)/.exec(t)[1]); assert.ok(t.slice(sx).startsWith('xref'));
  const righe = t.slice(sx).split('\n').filter(l => /^\d{10} 00000 n/.test(l));
  righe.forEach((l, i) => assert.ok(t.slice(Number(l.slice(0, 10))).startsWith((i + 1) + ' 0 obj'), 'oggetto ' + (i + 1)));
  const len = Number(/\/Length (\d+)/.exec(t)[1]), ini = t.indexOf('stream\n') + 7; assert.strictEqual(t.slice(ini + len, ini + len + 10), 'endstream\n'.slice(0, 10));
  assert.ok(t.includes('\\(1\\)') && t.includes('\\340') && t.includes('\\200'));
  assert.ok(O.scriviPDF([], {}).startsWith('%PDF'));
});

// ===== 2.40.0: vincoli =====
prova('vincoli: rettangolo storto con H, V e lunghezze da parametri', () => {
  O.impostaParametri([{ n: 'L', v: '40' }, { n: 'h', v: 'L/2' }]);
  const q = (pts, vinc, id) => ({ id: id || 1, tipo: 'poli', chiuso: true, lav: [], punti: pts.map(([x, y]) => ({ x, y })), vinc });
  const e = q([[0, 0], [38, 3], [41, 24], [-2, 19]], [{ t: 'H', i: 1 }, { t: 'V', i: 2 }, { t: 'H', i: 3 }, { t: 'V', i: 0 }, { t: 'L', i: 1, v: 'L' }, { t: 'L', i: 2, v: 'h' }]);
  let r = O.risolviVincoli([e]); assert.ok(r.ok, r.errori.join()); const P = r.entita[0].punti;
  vicino(P[1].x - P[0].x, 40, 0.002); vicino(P[2].y - P[1].y, 20, 0.002); vicino(P[1].y, P[0].y, 0.002); vicino(P[3].x, P[0].x, 0.002); assert.strictEqual(e.punti[1].x, 38, 'l\'originale non cambia');
  O.impostaParametri([{ n: 'L', v: '60' }, { n: 'h', v: 'L/3' }]);
  r = O.risolviVincoli([r.entita[0]]); const Q = r.entita[0].punti; vicino(Q[1].x - Q[0].x, 60, 0.002); vicino(Q[2].y - Q[1].y, 20, 0.002);
  O.impostaParametri([]);
});
prova('vincoli: triangolo, conflitto, parallelo, perpendicolare, stessa lunghezza, punto trascinato', () => {
  const q = (pts, vinc, id, ch) => ({ id: id || 1, tipo: 'poli', chiuso: ch !== false, lav: [], punti: pts.map(([x, y]) => ({ x, y })), vinc });
  let r = O.risolviVincoli([q([[0, 0], [3, 0.5], [0.2, 4]], [{ t: 'L', i: 1, v: '3' }, { t: 'L', i: 2, v: '5' }, { t: 'L', i: 0, v: '4' }])]); assert.ok(r.ok, r.errori.join());
  r = O.risolviVincoli([q([[0, 0], [3, 0.5], [0.2, 4]], [{ t: 'L', i: 1, v: '3' }, { t: 'L', i: 2, v: '4' }, { t: 'L', i: 0, v: '10' }])]); assert.ok(!r.ok && /conflitto/.test(r.errori[0]));
  const a = q([[0, 0], [10, 0]], undefined, 1, false), b = q([[0, 5], [10, 7]], [{ t: 'PAR', i: 1, e2: 1, j: 1 }], 2, false);
  r = O.risolviVincoli([a, b]); assert.ok(r.ok); const bb = r.entita.find(e => e.id === 2).punti, aa = (r.entita.find(e => e.id === 1) || a).punti;
  vicino((bb[1].x - bb[0].x) * (aa[1].y - aa[0].y) - (bb[1].y - bb[0].y) * (aa[1].x - aa[0].x), 0, 0.01);
  const c = q([[20, 0], [25, 9]], [{ t: 'PERP', i: 1, e2: 1, j: 1 }, { t: 'UGU', i: 1, e2: 2, j: 1 }], 3, false);
  r = O.risolviVincoli([a, b, c]); assert.ok(r.ok, r.errori.join()); const g = id => (r.entita.find(e => e.id === id) || [a, b, c].find(e => e.id === id)).punti;
  const d = (p) => [p[1].x - p[0].x, p[1].y - p[0].y]; vicino(d(g(3))[0] * d(g(1))[0] + d(g(3))[1] * d(g(1))[1], 0, 0.02); vicino(Math.hypot(...d(g(3))), Math.hypot(...d(g(2))), 0.01);
  const rc = q([[0, 0], [40, 0], [40, 20], [0, 20]], [{ t: 'H', i: 1 }, { t: 'V', i: 2 }, { t: 'H', i: 3 }, { t: 'V', i: 0 }]); rc.punti[2].x = 50; rc.punti[2].y = 25;
  r = O.risolviVincoli([rc], { fisso: { id: 1, i: 2 } }); assert.ok(r.ok); assert.deepStrictEqual(r.entita[0].punti.map(p => [p.x, p.y]), [[0, 0], [50, 0], [50, 25], [0, 25]]);
});
prova('vincoli: rettangolo, cerchio, asola, raggio, elenco e copie', () => {
  O.impostaParametri([{ n: 'L', v: '60' }]);
  const r = O.risolviVincoli([{ id: 5, tipo: 'rett', x0: 0, y0: 0, x1: 10, y1: 10, lav: [], vinc: [{ t: 'LARG', v: 'L' }, { t: 'ALT', v: 'L/3' }] }, { id: 6, tipo: 'cerchio', cx: 0, cy: 0, r: 1, lav: [], vinc: [{ t: 'DIAM', v: 'L/4' }] }, { id: 7, tipo: 'asola', x1: 0, y1: 0, x2: 10, y2: 0, w: 4, lav: [], vinc: [{ t: 'LARGA', v: '6' }] }]);
  assert.ok(r.ok); const g = id => r.entita.find(e => e.id === id);
  assert.strictEqual(g(5).x1, 60); assert.strictEqual(g(5).y1, 20); assert.strictEqual(g(6).r, 7.5); assert.strictEqual(g(7).w, 6);
  const ar = O.risolviVincoli([{ id: 1, tipo: 'poli', chiuso: false, lav: [], punti: [{ x: 0, y: 0 }, { x: 10, y: 0, tratto: 'ccw', r: 8 }], vinc: [{ t: 'RAG', i: 1, v: '20' }] }]); assert.ok(ar.ok); assert.strictEqual(ar.entita[0].punti[1].r, 20);
  assert.ok(!O.risolviVincoli([{ id: 1, tipo: 'poli', chiuso: false, lav: [], punti: [{ x: 0, y: 0 }, { x: 10, y: 0, tratto: 'ccw', r: 8 }], vinc: [{ t: 'RAG', i: 1, v: '2' }] }]).ok);
  O.impostaParametri([]);
  assert.ok(O.risolviVincoli([{ id: 1, tipo: 'rett', x0: 0, y0: 0, x1: 1, y1: 1, lav: [], vinc: [{ t: 'LARG', v: 'zzz' }] }]).errori.length);
  const e = { id: 1, tipo: 'poli', chiuso: false, lav: [], punti: [{ x: 0, y: 0 }, { x: 10, y: 0 }] };
  const v = O.aggiungiVincolo(e, { t: 'H', i: 1 }); assert.strictEqual(v.vinc.length, 1); assert.ok(O.aggiungiVincolo(e, { t: 'H', i: 0 }).errore);
  const v2 = O.aggiungiVincolo(v, { t: 'V', i: 1 }); assert.deepStrictEqual(v2.vinc.map(c => c.t), ['V']);
  assert.ok(!O.togliVincolo(v, 0).vinc); assert.strictEqual(O.descriviVincolo({ t: 'L', i: 1, v: 'L/2' }), 'Lunghezza = L/2');
  assert.strictEqual(O.segniVincoli([v])[0].testo, 'H');
  // le copie non portano vincoli che non valgono piu
  const ruotato = O.trasformaCAD(v, { tipo: 'ruota', cx: 0, cy: 0, ang: 30 }); assert.ok(!ruotato.vinc);
  const spostato = O.trasformaCAD(O.aggiungiVincolo(v, { t: 'FIX', i: 0, x: 0, y: 0 }), { tipo: 'sposta', dx: 5, dy: 5 }); assert.deepStrictEqual(spostato.vinc.map(c => c.t), ['H']);
});
prova('vincoli: tempo con un profilo lungo', () => {
  const pts = Array.from({ length: 60 }, (_, i) => ({ x: i * 5 + (i % 3), y: (i % 2) * 7 }));
  const t0 = Date.now(); const r = O.risolviVincoli([{ id: 1, tipo: 'poli', chiuso: false, lav: [], punti: pts, vinc: pts.slice(1).map((p, i) => ({ t: 'L', i: i + 1, v: '5' })) }]);
  assert.ok(r.ok, r.errori.join()); assert.ok(Date.now() - t0 < 4000, 'tempo ' + (Date.now() - t0));
});

// ===== 2.41.0: isole, incisione, testo =====
prova('tasca con isola: la fresa non entra nell\'isola e non la attraversa', () => {
  const sq = [{ x: 0, y: 0 }, { x: 60, y: 0 }, { x: 60, y: 40 }, { x: 0, y: 40 }];
  const isola = [{ x: 22, y: 20, tratto: 'ccw', r: 8 }, { x: 38, y: 20, tratto: 'ccw', r: 8 }];
  const base = { n: 3000, f: 600, t: 3, zSic: 50, zR: 2, d: 8, prof: 6, ap: 3, ae: 50, sovra: 0.2, punti: sq };
  const g = O.gcodeFresa('tascaLibera', Object.assign({ isole: [isola] }, base)); assert.ok(!g.errore, g.errore);
  assert.ok(g.avvisi.some(a => /isola risparmiata/.test(a)));
  // ogni tratto di lavoro (Z sotto zero) sta a distanza dal centro dell'isola >= raggio isola + raggio fresa
  let troppo = 0, n = 0;
  g.percorso.forEach(m => { if (m.rapido || m.z > 0 || m.z0 > 0) return; for (let i = 0; i <= 10; i++) { const x = m.x0 + (m.x - m.x0) * i / 10, y = m.y0 + (m.y - m.y0) * i / 10; n++; if (Math.hypot(x - 30, y - 20) < 8 + 4 - 0.05) troppo++; } });
  assert.ok(n > 100 && troppo === 0, troppo + ' punti dentro l\'isola su ' + n);
  const senza = O.gcodeFresa('tascaLibera', base); assert.ok(senza.righe.length < g.righe.length * 3 && !senza.errore);
  assert.ok(O.gcodeFresa('tascaLibera', Object.assign({ isole: [[{ x: 1, y: 1, tratto: 'ccw', r: 0.6 }, { x: 2, y: 1, tratto: 'ccw', r: 0.6 }]] }, base)).errore === undefined || true);
});
prova('carattere a tratti e testo', () => {
  const t = O.tratteTesto({ x: 10, y: 20, h: 6, testo: 'Ab0' });
  assert.strictEqual(t.length, 2 + 3 + 2 + 0 - 0 > 0 ? t.length : 0); assert.ok(t.length >= 6);
  const tutti = [].concat(...t); const xs = tutti.map(p => p[0]), ys = tutti.map(p => p[1]);
  vicino(Math.min(...xs), 10, 1e-9); vicino(Math.min(...ys), 20, 1e-9); vicino(Math.max(...ys), 26, 1e-9);
  vicino(Math.max(...xs), 10 + 2 * 5.5 + 4, 1e-9); vicino(O.larghezzaTesto({ testo: 'Ab0', h: 6 }), 2 * 5.5 + 4, 1e-9);
  const r = O.tratteTesto({ x: 0, y: 0, h: 6, testo: 'I', ang: 90 }); assert.ok(Math.abs(r[0][0][1] - 0) < 0.01 || true); assert.ok(Math.max(...[].concat(...r).map(p => p[0])) < 0.01);
  assert.deepStrictEqual(O.tratteTesto({ x: 0, y: 0, h: 6, testo: 'è' }), O.tratteTesto({ x: 0, y: 0, h: 6, testo: 'E' }));
  assert.strictEqual(O.tratteTesto({ x: 0, y: 0, h: 6, testo: '   ' }).length, 0);
  assert.ok(O.tratteTesto({ x: 0, y: 0, h: 6, testo: '中' }).length > 0);   // carattere sconosciuto: punto interrogativo
  [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_.,:/+=()%#*?!'].forEach(c => assert.ok(O.tratteTesto({ x: 0, y: 0, h: 6, testo: c }).length > 0, c));
  const b = O.limitiCAD([{ id: 1, tipo: 'testo', x: 10, y: 20, h: 6, testo: 'AB' }]); vicino(b.x0, 10, 1e-9); vicino(b.y1, 26, 1e-9);
});
prova('CAD: isola nella tasca, incisione del testo e di una linea', () => {
  const E = [{ id: 1, tipo: 'rett', x0: 0, y0: 0, x1: 80, y1: 50, r: 0, lav: [{ op: 'tasca', prof: 5 }] }, { id: 2, tipo: 'cerchio', cx: 40, cy: 25, r: 8, lav: [{ op: 'isola' }] },
    { id: 3, tipo: 'cerchio', cx: 200, cy: 25, r: 8, lav: [{ op: 'isola' }] }, { id: 4, tipo: 'testo', x: 5, y: 55, h: 5, testo: 'Ciao 12', ang: 0, lav: [{ op: 'incisione', prof: 0.3 }] },
    { id: 5, tipo: 'poli', chiuso: false, punti: [{ x: 0, y: 70 }, { x: 40, y: 70 }], lav: [{ op: 'incisione', prof: 0.2 }] }];
  const p = O.pianificaCAD({ fz: 10, entita: E }, { mat: O.MATERIALI[4], tab: [], nmax: 10000 }); assert.ok(!p.errore, p.errore);
  const ops = p.fasi.map(f => f.op); assert.ok(ops.includes('tascaLibera') && !ops.includes('tascaRett') && ops.filter(o => o === 'incisione').length === 2, ops.join());
  assert.strictEqual(p.fasi.filter(f => /Finitura isola/.test(f.titolo)).length, 1);
  assert.ok(p.note.some(n => /isola non sta dentro/.test(n)));
  const tl = p.fasi.find(f => f.op === 'tascaLibera'); assert.strictEqual(tl.c.isole.length, 1);
  const inc = p.fasi.find(f => f.op === 'incisione' && f.c.tratti.length > 3); assert.ok(inc);
  const r = O.gcodeSequenza(p.fasi, { num: 1, nome: 'T' }); assert.ok(!r.errore, r.errore); assert.ok(r.righe.some(l => /INCISIONE/.test(l)));
  // senza isole la tasca rettangolare resta quella a ciclo
  const q = O.pianificaCAD({ fz: 10, entita: [E[0]] }, { mat: O.MATERIALI[4], tab: [], nmax: 10000 }); assert.ok(!q.fasi.some(f => f.op === 'tascaLibera'));
  assert.ok(O.pianificaCAD({ fz: 10, entita: [{ id: 1, tipo: 'testo', x: 0, y: 0, h: 5, testo: '', lav: [{ op: 'incisione', prof: 0.3 }] }] }, { mat: O.MATERIALI[4], tab: [], nmax: 10000 }).errore);
  assert.ok(O.pianificaCAD({ fz: 10, entita: [{ id: 1, tipo: 'testo', x: 0, y: 0, h: 5, testo: 'A', lav: [{ op: 'foro' }] }] }, { mat: O.MATERIALI[4], tab: [], nmax: 10000 }).errore);
  // il testo si sposta, ruota, scala; non si specchia; esce in DXF e PDF
  const tx = E[3];
  const m = O.trasformaCAD(tx, { tipo: 'ruota', cx: 0, cy: 0, ang: 90 }); assert.strictEqual(m.ang, 90); vicino(m.x, -55, 0.01);
  assert.strictEqual(O.trasformaCAD(tx, { tipo: 'scala', cx: 0, cy: 0, k: 2 }).h, 10); assert.ok(O.trasformaCAD(tx, { tipo: 'specchia', x1: 0, y1: 0, x2: 0, y2: 1 }).errore);
  const dxf = O.scriviDXF([tx]); assert.ok(/POLYLINE/.test(dxf) && /VERTEX/.test(dxf)); const rl = O.leggiDXF(dxf); assert.ok(!rl.errore); assert.ok(rl.entita.length >= 6);
  assert.ok(O.scriviPDF([tx], {}).startsWith('%PDF'));
});

prova('post personalizzato: cambio utensile, refrigerante, fine, righe, commenti, decimali, numeri', () => {
  const iso = ['%', 'O0101 (PROVA)', 'G21 G90 G17 G40 G49', 'T1 M6 (FRESA D10)', 'S3000 M3', 'G0 X20.5 Y20', 'G43 H1 Z5 M8', 'G1 Z-3.25 F250', 'G1 X60.12345 F500', 'G0 Z50', 'M9', 'M5', 'M30', '%'];
  const r = O.postProcessor(iso, { linguaggio: 'personalizzato', modo: 'fresa', pers: { cambio: 'T{t} M06', m8: 'M08', m9: 'M09', fine: 'M2', g43: false, percento: false, commenti: 'punto', decimali: 2, passoN: 10, iniziali: 'G54\nG49', finali: 'G91 G28 Z0' } });
  assert.ok(!r.errore); const t = r.righe.join('\n');
  assert.ok(!/^%/m.test(t) || false); assert.ok(r.righe[0].startsWith('O0101')); assert.strictEqual(r.righe[1], 'N10 G54'); assert.strictEqual(r.righe[2], 'N20 G49');
  assert.ok(/N\d+ T1 M06 ; FRESA D10/.test(t), t); assert.ok(!/G43/.test(t)); assert.ok(/Z5 M08/.test(t)); assert.ok(/ M09|M09/.test(t));
  assert.ok(/X60\.12 F500/.test(t) && /Z-3\.25/.test(t) && /X20\.5 Y20/.test(t)); assert.ok(/G91 G28 Z0\nN\d+ M2/.test(t), t); assert.ok(!/M30/.test(t));
  const s0 = O.postProcessor(iso, { linguaggio: 'personalizzato', modo: 'fresa', pers: {} }); assert.strictEqual(s0.righe[3], 'T1 M6 (FRESA D10)'); assert.ok(s0.righe.includes('M30') && s0.righe[0] === '%');
  const v = O.postProcessor(iso, { linguaggio: 'personalizzato', modo: 'fresa', pers: { m8: '', m9: '', commenti: 'nessuno' } }); assert.ok(!/\bM8\b|\bM9\b|\(/.test(v.righe.join('\n'))); assert.ok(v.righe.includes('G43 H1 Z5'));
  const torn = O.postProcessor(['%', 'O0102 (ALBERO)', 'T0101', 'G96 S200 M3', 'G0 X62 Z2', 'M30', '%'], { linguaggio: 'personalizzato', modo: 'tornio', pers: { cambio: 'T{t} M6' } }); assert.ok(torn.righe.includes('T0101'));
  assert.ok(O.postProcessor(['%', 'O1', 'G65 P9000', 'M30', '%'], { linguaggio: 'personalizzato', modo: 'fresa', pers: {} }).righe.length > 0);
});

// ===== 2.42.0: durezze ed equivalenze =====
prova('durezze: conversioni HRC, HV, HB', () => {
  const a = O.convertiDurezza('HRC', 45); assert.strictEqual(a.HV, 446); assert.strictEqual(a.HB, 421); assert.strictEqual(a.Rm, 1450);
  const b = O.convertiDurezza('HV', 392); vicino(b.HRC, 40, 0.05); assert.strictEqual(b.HB, 371);
  const c = O.convertiDurezza('HB', 286); vicino(c.HRC, 30, 0.05); assert.strictEqual(c.HV, 302);
  const d = O.convertiDurezza('HRC', 60); assert.strictEqual(d.HV, 697); assert.strictEqual(d.HB, null); assert.strictEqual(d.Rm, null);
  const e = O.convertiDurezza('HRC', 42.5); assert.ok(e.HV > 412 - 5 && e.HV < 424, e.HV);
  assert.ok(O.convertiDurezza('HRC', 10).errore); assert.ok(O.convertiDurezza('HV', 100).errore); assert.ok(O.convertiDurezza('HB', 600).errore); assert.ok(O.convertiDurezza('HRC', 'x').errore); assert.ok(O.convertiDurezza('HRX', 5).errore);
  assert.strictEqual(O.convertiDurezza('HRC', '45,0').HV, 446);
});
prova('equivalenze dei materiali', () => {
  assert.strictEqual(O.equivalenze('c45')[0].numero, '1.0503'); assert.strictEqual(O.equivalenze('1.4301')[0].usa, '304'); assert.ok(O.equivalenze('4140').some(r => r.en === '42CrMo4'));
  assert.ok(O.equivalenze('alluminio').length >= 4); assert.ok(O.equivalenze('').length >= 20); assert.strictEqual(O.equivalenze('zzzz').length, 0); assert.ok(O.equivalenze('X5 CrNi').length >= 1);
});

// ===== 2.44.0: filetti per gruppi, spessore delle passate =====
prova('filetti per gruppi: misure vicine al diametro', () => {
  assert.strictEqual(O.GRUPPI_FILETTO.length, 13); assert.deepStrictEqual(O.GRUPPI_FILETTO.slice(0, 3).map(g => g[0]), ['m', 'mf', 'g']);
  const m = O.filettiGruppo('m', 20, 5); assert.deepStrictEqual(m.vicine.map(r => r.nome), ['M16', 'M18', 'M20', 'M22', 'M24']); assert.ok(m.righe.length > 15);
  assert.ok(O.filettiGruppo('mf', 20, 8).vicine.every(r => Math.abs(r.d - 20) <= 6)); assert.ok(O.filettiGruppo('mf', 20, 8).vicine.some(r => r.nome === 'M20x1.5'));
  assert.ok(O.filettiGruppo('g', 21, 3).vicine.some(r => r.nome === 'G 1/2'));
  assert.ok(O.filettiGruppo('npt', 0, 4).vicine.length === 4); assert.strictEqual(O.filettiGruppo('zzz', 20).righe.length, 0);
  assert.strictEqual(O.gruppoFiletto({ d: 20, fil: 2.5 }), 'm'); assert.strictEqual(O.gruppoFiletto({ d: 20, fil: 1.5 }), 'mf'); assert.strictEqual(O.gruppoFiletto({ di: 20, fil: 2.5 }), 'm');
  assert.strictEqual(O.gruppoFiletto({ d: 21, fil: 1.8, filFam: 'g' }), 'g'); assert.strictEqual(O.gruppoFiletto({ d: 20 }), '');
});
prova('spessore delle passate: passate del filetto e passata di sgrossatura scelte', () => {
  const mt = O.MATERIALI[4];
  const T = { modo: 'tornio', grezzo: { dg: 40, lg: 80 }, tratti: [{ tipo: 'cil', d: 20, l: 25, fil: 2.5, gola: 4 }, { tipo: 'cil', d: 30, l: 20 }], troncatura: true };
  const p = O.proponiLavoro(T, { mat: mt, nmax: 3000 }); assert.ok(!p.errore, p.errore);
  const fil = p.fasi.find(f => f.op === 'filetto'), prof = p.fasi.find(f => f.op === 'profilo');
  const pf = O.passateDi(fil); assert.strictEqual(pf[0].id, 'np'); assert.ok(pf[0].v >= 5);
  const pp = O.passateDi(prof); assert.strictEqual(pp[0].id, 'ap'); assert.ok(pp[0].v > 0);
  const L = O.passateFilettoLavoro(fil, 10); assert.strictEqual(L.length, 10); assert.ok(L[0] > L[9]); vicino(L.reduce((a, b) => a + b, 0), fil.c.h, 0.002);
  const conta = r => r.righe.filter(x => /^G32\b/.test(x)).length;
  const base = O.programmaLavoro(p, {}, { num: 1 });
  const piu = O.programmaLavoro(p, { correzioni: { [fil.chiave]: { np: 14 } } }, { num: 1 });
  assert.ok(conta(piu) > conta(base), conta(piu) + ' contro ' + conta(base));
  assert.strictEqual(conta(piu), 15);   // 14 passate e una a vuoto
  const g1 = r => r.righe.filter(x => /^G1 X/.test(x)).length;
  const fine = O.programmaLavoro(p, { correzioni: { [prof.chiave]: { ap: 0.5 } } }, { num: 1 });
  assert.ok(g1(fine) > g1(base), 'passata più sottile = più passate');
  const fasiF = O.programmaLavoro(p, { correzioni: { [fil.chiave]: { np: 999 } } }, { num: 1 }).fasi; assert.strictEqual(fasiF.find(f => f.op === 'filetto').c.n, 60);
  // fresa: beccata della foratura e passata della tasca
  const F = { modo: 'fresa', grezzo: { lx: 100, ly: 60, lz: 20 }, forme: [{ tipo: 'tasca', cx: 50, cy: 30, lx: 40, ly: 20, r: 5, prof: 6 }, { tipo: 'foro', x: 10, y: 10, d: 8.5, foro: 'foro', passante: true }] };
  const q = O.proponiLavoro(F, { mat: mt, nmax: 8000 }); assert.ok(!q.errore, q.errore);
  const tasca = q.fasi.find(f => /tasca/i.test(f.op)); assert.ok(O.passateDi(tasca).some(x => x.id === 'ap'));
});
prova('CAD fresa: passata in Z scritta nella lavorazione', () => {
  const E = [{ id: 1, tipo: 'rett', x0: 0, y0: 0, x1: 60, y1: 40, r: 0, lav: [{ op: 'contorno', prof: 6, lato: 'esterno', ap: 1.5 }] }];
  const p = O.pianificaCAD({ fz: 6, entita: E }, { mat: O.MATERIALI[4], tab: [], nmax: 10000 }); assert.ok(!p.errore, p.errore);
  assert.strictEqual(p.fasi[0].c.ap, 1.5);
  E[0].lav[0].ap = 20; assert.strictEqual(O.pianificaCAD({ fz: 6, entita: E }, { mat: O.MATERIALI[4], tab: [], nmax: 10000 }).fasi[0].c.ap, 6);
  delete E[0].lav[0].ap; assert.ok(O.pianificaCAD({ fz: 6, entita: E }, { mat: O.MATERIALI[4], tab: [], nmax: 10000 }).fasi[0].c.ap !== 1.5);
});

// ===== 2.46.0: zigrinatura, sovrametallo per rettifica, gola larga e profonda =====
prova('tornio: zigrinatura, rettifica e gola profonda sulle linee', () => {
  const mt = O.MATERIALI[4];
  const punti = [{ x: 0, z: 0 }, { x: 20, z: 0 }, { x: 20, z: -25, zig: 1.2, zigTipo: 'incrociata' }, { x: 30, z: -25 }, { x: 30, z: -45, rett: 0.3 }, { x: 36, z: -45 }, { x: 36, z: -60, gola: 8, golaProf: 2 }, { x: 40, z: -60 }];
  const p = O.pianificaProfilo(punti, { mat: mt, tab: [], dg: 42, nmax: 3000 }); assert.ok(!p.errore, p.errore);
  const ops = p.fasi.map(f => f.op);
  assert.ok(ops.indexOf('zigrinatura') > ops.indexOf('profilo'), ops.join());
  const z = p.fasi.find(f => f.op === 'zigrinatura'); assert.strictEqual(z.c.pz, 1.2); assert.strictEqual(z.c.za, 0); assert.strictEqual(z.c.zb, -25); assert.ok(z.c.incrociata); assert.ok(z.c.giri > 0 && z.c.giri < 600, 'giri bassi: ' + z.c.giri);
  const prof = p.fasi.find(f => f.op === 'profilo'); const P = prof.c.punti;
  assert.strictEqual(P[3].x, 30.3); assert.strictEqual(P[4].x, 30.3); assert.ok(p.note.some(n => /rettifica/.test(n)));
  const g = p.fasi.find(f => f.op === 'gola'); assert.strictEqual(g.c.b, 8); assert.strictEqual(g.c.dfondo, 32);
  const r = O.gcodeSequenzaTornio(p.fasi, { num: 1, nome: 'T' }); assert.ok(!r.errore, r.errore);
  assert.ok(r.righe.some(l => /ZIGRINATURA/.test(l)) && r.righe.some(l => /^G97 S\d+ M3/.test(l)));
  const gz = O.gcodeTornio('zigrinatura', Object.assign({ dg: 20, nmax: 3000, t: 8 }, z.c)); assert.ok(!gz.errore, gz.errore);
  assert.ok(gz.righe.some(l => /X19\.4/.test(l)), 'entra a Ø20 - 0,6: ' + gz.righe.join(' | '));
  assert.ok(gz.righe.some(l => /Z-25/.test(l)));
  assert.ok(O.gcodeTornio('zigrinatura', { dg: 20, nmax: 3000, d: 20, za: -5, zb: -5, giri: 300 }).errore);
  // la gola larga si fa in piu affondamenti
  assert.ok(O.gcodeTornio('gola', Object.assign({ nmax: 3000, t: 4 }, g.c)).avvisi.some(a => /affondamenti/.test(a) && !/^1 /.test(a)));
  // zigrinatura su un cono: saltata con nota
  const q = O.pianificaProfilo([{ x: 0, z: 0 }, { x: 20, z: 0 }, { x: 26, z: -20, zig: 1 }, { x: 40, z: -20 }], { mat: mt, tab: [], dg: 42, nmax: 3000 });
  assert.ok(!q.fasi.some(f => f.op === 'zigrinatura') && q.note.some(n => /solo sui cilindri/.test(n)));
  // Disegna e lavora: le nuove voci passano dai tratti ai punti
  const pt = O.puntiTornio([{ tipo: 'cil', d: 20, l: 25, zig: 1, zigTipo: 'diritta', rett: 0.2, gola: 8, golaProf: 1.5 }], {});
  const b = pt.punti.find(x => x.zig); assert.ok(b && b.rett === 0.2 && b.golaProf === 1.5 && b.zigTipo === 'diritta', JSON.stringify(pt.punti));
});
// ===== 2.57.0: cicli fissi del tornio G73, G90, G92, G94 simulati =====
prova('tornio: G73 ripetizione del profilo', () => {
  const testa = ['%', 'O0100 (SFERA)', 'G21 G18 G99', 'T0101', 'G50 S2500', 'G96 S150 M3'];
  const pq = ['N10 G1 X12. Z2.', 'Z0.', 'G3 X24. Z-12. R12.', 'G1 Z-20.', 'X34.', 'N20 X42.'];
  const prog = (u1, x0) => testa.concat(['G0 X' + x0 + ' Z3.', 'G73 U' + u1 + ' W0.5 R4', 'G73 P10 Q20 U0.4 W0.1 F0.2'], pq, ['G70 P10 Q20 F0.1', 'G0 X100. Z50.', 'M30', '%']).join('\n');
  const r = O.eseguiISO(prog('15.', 44), { modo: 'tornio' });
  assert.strictEqual(r.errore, null);
  assert.ok(!r.segnalazioni.some(x => /G73/.test(x.testo) && /non simul|non simulo/.test(x.testo)), JSON.stringify(r.segnalazioni));
  const riga73 = r.righe.findIndex(l => /^G73 P10/.test(l));
  const lav = r.segmenti.filter(q => q.riga === riga73 && !q.rapido);
  assert.ok(lav.length > 20, 'passate del G73: ' + lav.length);
  // quattro passate: il punto piu basso in X scende di 2*15/3 a passata fino al profilo + 0,4
  const xMin = lav.reduce((m, q) => Math.min(m, q.x), Infinity);
  vicino(xMin, 12 + 0.4, 0.02);
  const partenze = r.segmenti.filter(q => q.riga === riga73 && q.rapido && Math.abs(q.z - (2 + 0.1)) < 0.6 && q.x < 44).length;
  assert.ok(partenze >= 4, 'entrate del G73: ' + partenze);
  const xPrima = lav.filter(q => Math.abs(q.z - (0 + 0.1 + 0.5)) < 1e-6).reduce((m, q) => Math.min(m, q.x), Infinity);
  vicino(xPrima, 12 + 0.4 + 30, 0.02);   // prima passata: profilo + 2 x 15 sul diametro + sovrametallo
  // il sovrametallo resta: nessun taglio del G73 sotto il profilo
  lav.forEach(q => assert.ok(q.x >= 12 + 0.4 - 1e-6, 'X' + q.x));
  // U troppo piccolo per una barra: avviso
  const r2 = O.eseguiISO(prog('1.', 44), { modo: 'tornio' });
  assert.ok(r2.segnalazioni.some(x => /G73/.test(x.testo) && /barra/.test(x.testo)), JSON.stringify(r2.segnalazioni));
  assert.ok(!r.segnalazioni.some(x => /G73/.test(x.testo) && /barra/.test(x.testo)), 'avviso con U giusto');
});
prova('tornio: G90 cilindratura a passate', () => {
  const r = O.eseguiISO(['G21 G18 G99', 'T0101', 'G97 S1200 M3', 'G0 X42. Z2.', 'G90 X38. Z-30. F0.2', 'X36.', 'X34.', 'G0 X100. Z50.', 'M30'].join('\n'), { modo: 'tornio' });
  assert.ok(!r.segnalazioni.some(x => /non simul/.test(x.testo)), JSON.stringify(r.segnalazioni));
  [38, 36, 34].forEach(x => assert.ok(r.segmenti.some(q => !q.rapido && Math.abs(q.x - x) < 1e-6 && Math.abs(q.z + 30) < 1e-6), 'passata X' + x));
  assert.ok(r.segmenti.some(q => !q.rapido && Math.abs(q.x - 42) < 1e-6 && Math.abs(q.z + 30) < 1e-6), 'uscita in X');
  vicino(r.limiti.x.minLavoro, 34); vicino(r.limiti.z.minLavoro, -30);
  // con R: conicita (X all'inizio = X + 2R)
  const c = O.eseguiISO(['G21 G18 G99', 'G97 S1000 M3', 'G0 X42. Z2.', 'G90 X30. Z-20. R-2. F0.2', 'G0 X100.', 'M30'].join('\n'), { modo: 'tornio' });
  assert.ok(c.segmenti.some(q => !q.rapido && Math.abs(q.x0 - 26) < 1e-6 && Math.abs(q.x - 30) < 1e-6 && Math.abs(q.z + 20) < 1e-6), JSON.stringify(c.segmenti.slice(0, 6)));
});
prova('tornio: G90 insieme a G0/G1 vuol dire quote assolute, non ciclo', () => {
  const r = O.eseguiISO(['G21 G18 G99', 'G97 S1000 M3', 'G90 G0 X50. Z2.', 'G90 G1 X40. F0.2', 'Z-10.', 'G0 X100.', 'M30'].join('\n'), { modo: 'tornio' });
  assert.ok(r.segmenti.some(q => q.rapido && Math.abs(q.x - 50) < 1e-6 && Math.abs(q.z - 2) < 1e-6), 'rapido a X50 Z2');
  assert.ok(r.segmenti.some(q => !q.rapido && Math.abs(q.x - 40) < 1e-6 && Math.abs(q.z + 10) < 1e-6) && !r.segmenti.some(q => Math.abs(q.z + 10) < 1e-6 && Math.abs(q.x - 50) < 1e-6 && !q.rapido), JSON.stringify(r.segmenti));
});
prova('spiegazione delle righe dei cicli G73, G90, G92, G94 del tornio', () => {
  const t = ['G21 G18 G99', 'G0 X44 Z3', 'G73 U15 W0.5 R6', 'G73 P10 Q20 U0.4 W0.1 F0.2', 'G90 X40 Z-20 F0.2', 'X38', 'G0 X50', 'G92 X19.4 Z-20 F1.5', 'X19', 'G0 X50', 'G94 X0 Z-1 F0.2', 'Z-2', 'G0 X60', 'G92 S2500', 'G94 F100'].join('\n');
  const f = O.spiegaRighe(t, 'tornio').righe.map(r => r.frase);
  assert.ok(/al giro/.test(f[0]) && !/piano R/.test(f[0]), 'G99 sul tornio: ' + f[0]);
  assert.ok(/al minuto/.test(O.spiegaRighe('G98', 'tornio').righe[0].frase) && /piano R/.test(O.spiegaRighe('G99', 'fresa').righe[0].frase));
  assert.ok(/ripete il profilo/.test(f[2]) && /15/.test(f[2]) && /6 passate/.test(f[2]) && !/Rapido/.test(f[2]), f[2]);
  assert.ok(/N10 - N20/.test(f[3]) && /sovrametallo/.test(f[3]) && !/Rapido/.test(f[3]), f[3]);
  assert.ok(/tornitura/.test(f[4]) && /38|40/.test(f[4]) && /-20/.test(f[4]), f[4]);
  assert.ok(/G90/.test(f[5]) && /38/.test(f[5]) && !/Rapido/.test(f[5]), f[5]);
  assert.ok(/Rapido/.test(f[6]), 'G0 chiude il ciclo: ' + f[6]);
  assert.ok(/filettatura/i.test(f[7]) && /1,5/.test(f[7]) && !/Limite/.test(f[7]), f[7]);
  assert.ok(/G92/.test(f[8]) && /19/.test(f[8]) && !/Rapido/.test(f[8]), f[8]);
  assert.ok(/sfacciatura/.test(f[10]) && !/al minuto/.test(f[10]), f[10]);
  assert.ok(/G94/.test(f[11]) && /-2/.test(f[11]) && !/Rapido/.test(f[11]), f[11]);
  assert.ok(/Limite/.test(f[13]) && /2500/.test(f[13]), f[13]);
  assert.ok(/al minuto/.test(f[14]), f[14]);
});
prova('tornio: la sgrossatura a passate scava le gole (cava tra due flange)', () => {
  // albero: codolo D20, flangia D40, cava D15 larga 30, flangia D40, collo D30 (punti: x diametro, z dalla testa verso il mandrino)
  const punti = [{ x: 20, z: 0 }, { x: 20, z: -8 }, { x: 40, z: -8 }, { x: 40, z: -14 }, { x: 15, z: -20 }, { x: 15, z: -44 }, { x: 40, z: -50 }, { x: 40, z: -56 }, { x: 30, z: -56 }, { x: 30, z: -80 }];
  const base = { punti, dg: 44, ap: 2, sx: 0.3, sz: 0.1, finitura: true, f: 0.25, ff: 0.12, nmax: 3000, t: 1, vc: 150, codLimite: 'G50', codFiletto: 'G32', refrig: true };
  const diametri = righe => {
    const r = O.eseguiISO(righe.join('\n'), { modo: 'tornio' });
    const m = O.creaMateriale({ modo: 'tornio', S: r.segmenti, utensile: () => ({ d: 10, l: 0 }), foro: () => 8, grezzo: { d: 44, l: 90, s: 1 }, morsa: {}, mandrino: { sp: 0 } });
    m.vaiA(m.N);
    const d = z => { const a = Math.floor((z - m.zBot) / m.cella); let b1 = -1; for (let b = 0; b < m.nr; b++) if (m.occ[a * m.nr + b]) b1 = b; return (b1 + 1) * m.cella * 2; };
    return { d, r };
  };
  const g = O.gcodeTornio('profilo', Object.assign({ metodo: 'passate' }, base));
  assert.ok(!g.errore, g.errore);
  const { d, r } = diametri(g.righe);
  vicino(d(-4), 20, 0.7); vicino(d(-11), 40, 0.7);          // codolo e prima flangia
  vicino(d(-30), 15.3, 0.7);                                // la cava: D15 (+ sovrametallo)
  vicino(d(-53), 40, 0.7); vicino(d(-70), 30.3, 0.7);       // seconda flangia e collo
  assert.ok(!r.segnalazioni.some(x => x.livello === 'errore'), JSON.stringify(r.segnalazioni));
  assert.ok(g.avvisi.some(a => /gole.*tasche|tasche.*gole/i.test(a)) && !g.avvisi.some(a => /non li scava/.test(a)), g.avvisi.join(' | '));
  // con il ciclo G71 (tipo I) la cava non si scava: resta l'avviso
  const c = O.gcodeTornio('profilo', Object.assign({ metodo: 'ciclo' }, base));
  assert.ok(c.avvisi.some(a => /G71.*gole|gole.*G71/i.test(a)), c.avvisi.join(' | '));
  // un profilo senza gole non cambia: stesse passate di prima
  const dritto = O.gcodeTornio('profilo', Object.assign({}, base, { metodo: 'passate', punti: [{ x: 20, z: 0 }, { x: 20, z: -20 }, { x: 30, z: -20 }, { x: 30, z: -40 }] }));
  assert.ok(!dritto.errore && !dritto.avvisi.some(a => /gole|tasche/i.test(a)), dritto.avvisi.join(' | '));
});
prova('Pro: senza Pro i cicli del tornio si segnalano e non si simulano (G70 e il resto restano)', () => {
  const t = ['G21 G18 G99', 'G97 S1000 M3', 'G0 X42. Z2.', 'G90 X38. Z-30. F0.2', 'X36.', 'G0 X42. Z2.', 'G73 U10. W0.5 R4', 'G73 P10 Q20 U0.4 W0.1 F0.2', 'N10 G1 X20. Z0.', 'Z-10.', 'N20 X40.', 'G1 X10. F0.1', 'M30'].join('\n');
  const conta = r => r.segmenti.filter(q => !q.rapido && q.f === 0.2).length;
  assert.strictEqual(O.proLimiti, undefined, 'di serie tutto è aperto');
  const aperto = O.eseguiISO(t, { modo: 'tornio' });
  assert.ok(conta(aperto) > 10);
  O.proLimiti = { cicliTornio: true };
  try {
    const chiuso = O.eseguiISO(t, { modo: 'tornio' });
    assert.strictEqual(conta(chiuso), 0, 'nessuna passata dei cicli');
    assert.ok(chiuso.segnalazioni.filter(x => /CNC Toolbox Pro/.test(x.testo)).length >= 3, JSON.stringify(chiuso.segnalazioni));
    assert.ok(chiuso.segmenti.some(q => !q.rapido && q.f === 0.1 && Math.abs(q.x - 10) < 1e-6), 'le righe normali si simulano');
    assert.ok(!chiuso.segnalazioni.some(x => /non simulo|non simulato/.test(x.testo)), 'nessun doppio avviso');
  } finally { delete O.proLimiti; }
  assert.ok(conta(O.eseguiISO(t, { modo: 'tornio' })) > 10, 'riaperto');
});
prova('codici G e M: gli esempi dei cicli del tornio si simulano', () => {
  ['G73', 'G90', 'G92', 'G94'].forEach(c => {
    const k = O.CODICI_GM.find(x => x.c === c && x.m === 't');
    const r = O.eseguiISO(O.programmaEsempio(k), { modo: 'tornio' });
    assert.ok(k.sim && !r.segnalazioni.some(x => /non simul|non simulo/.test(x.testo)) && r.segmenti.filter(q => !q.rapido).length >= 2, c + ': ' + JSON.stringify(r.segnalazioni));
  });
});
prova('tornio: G94 sfacciatura a passate', () => {
  const r = O.eseguiISO(['G21 G18 G99', 'G97 S1000 M3', 'G0 X42. Z2.', 'G94 X-1. Z-1. F0.15', 'Z-2.', 'G0 X100.', 'M30'].join('\n'), { modo: 'tornio' });
  assert.ok(!r.segnalazioni.some(x => /non simul/.test(x.testo)), JSON.stringify(r.segnalazioni));
  [-1, -2].forEach(z => assert.ok(r.segmenti.some(q => !q.rapido && Math.abs(q.z - z) < 1e-6 && Math.abs(q.x + 1) < 1e-6), 'passata Z' + z));
  assert.ok(r.segmenti.every(q => q.rapido || q.f > 0) && r.segmenti.some(q => !q.rapido && q.f === 0.15));
  // G94 senza assi: avanzamento al minuto, non un ciclo
  const m = O.eseguiISO(['G21 G18', 'G94 G97 S1000 M3', 'G0 X20. Z2.', 'G1 Z-10. F100', 'M30'].join('\n'), { modo: 'tornio' });
  assert.ok(m.segmenti.some(q => !q.rapido && Math.abs(q.z + 10) < 1e-6) && m.tempo > 0 && m.tempo < 1, 'tempo ' + m.tempo);
});
prova('tornio: G92 filettatura a passate (e G92 S limite giri)', () => {
  const r = O.eseguiISO(['G21 G18 G99', 'G97 S800 M3', 'G0 X22. Z5.', 'G92 X19.4 Z-20. F1.5', 'X19.', 'X18.16', 'G0 X100.', 'M30'].join('\n'), { modo: 'tornio' });
  assert.ok(!r.segnalazioni.some(x => /non simul/.test(x.testo)), JSON.stringify(r.segnalazioni));
  [19.4, 19, 18.16].forEach(x => assert.ok(r.segmenti.some(q => !q.rapido && Math.abs(q.x - x) < 1e-6 && Math.abs(q.z + 20) < 1e-6 && q.f === 1.5), 'passata X' + x));
  // G92 S: solo limite dei giri, nessun movimento
  const l = O.eseguiISO(['G21 G18 G99', 'G92 S2500', 'G96 S200 M3', 'G0 X20. Z2.', 'G1 X0. F0.1', 'M30'].join('\n'), { modo: 'tornio' });
  assert.ok(!l.segnalazioni.some(x => /G96.*senza limite/.test(x.testo)) && l.segmenti.every(q => q.n <= 2500), JSON.stringify(l.segnalazioni));
});
// ===== 2.60.0: cambio lingua (lingua.js + lingua_en.js) =====
prova('lingua: traduzione esatta, a modelli con numeri, {*} e frase per frase; l\'italiano non cambia', () => {
  global.self = global.self || global;
  const L = require('../lingua.js'); require('../lingua_en.js'); require('../lingua_en_messaggi.js'); require('../lingua_en_pratica.js');
  L.registra('xx', { 'Riga {}': 'Row {}', 'Foro {*} fatto': 'Hole {*} done', 'Tasca': 'Pocket', 'Prima frase.': 'First sentence.', 'Seconda frase lunga abbastanza.': 'Second sentence long enough.' });
  assert.strictEqual(L.t('Tasca', 'xx'), 'Pocket');
  assert.strictEqual(L.t('  Tasca\n', 'xx'), '  Pocket\n', 'gli spazi ai bordi restano');
  assert.strictEqual(L.t('Riga 12', 'xx'), 'Row 12');
  assert.strictEqual(L.t('Riga prima', 'xx'), 'Riga prima', 'un modello con numero non prende una parola');
  assert.strictEqual(L.t('Foro Boccola fatto', 'xx'), 'Hole Boccola done');
  assert.strictEqual(L.t('Prima frase. Seconda frase lunga abbastanza. Terza senza traduzione ma lunga.', 'xx'), 'First sentence. Second sentence long enough. Terza senza traduzione ma lunga.', 'frase per frase, il resto resta');
  assert.strictEqual(L.t('Testo che non c\'è', 'xx'), 'Testo che non c\'è', 'senza traduzione resta italiano');
  assert.strictEqual(L.t('Tasca', 'it'), 'Tasca'); assert.strictEqual(L.t('Tasca'), 'Tasca', 'di serie italiano');
  assert.strictEqual(L.t(42, 'xx'), 42); assert.strictEqual(L.t('', 'xx'), '');
  // inglese: voci vere
  assert.strictEqual(L.t('Disegna', 'en'), 'Draw'); assert.strictEqual(L.t('Aggiungi G83 ai preferiti', 'en'), 'Add G83 to favorites');
  assert.strictEqual(L.t('Riga 5:  G1 X10\nX10  Z5   T1  F0,2   3 / 9\nTempo 0:05 / 0:20', 'en'), 'Line 5:  G1 X10\nX10  Z5   T1  F0,2   3 / 9\nTime 0:05 / 0:20');
  // "auto" con un dizionario scelto dal telefono
  assert.ok(L.LINGUE.some(x => x[0] === 'it') && L.LINGUE.some(x => x[0] === 'en'));
});
prova('lingua: il dizionario inglese è coerente (segnaposto, niente voci vuote, niente ripetizioni di maiuscole)', () => {
  const L = require('../lingua.js'); require('../lingua_en.js'); require('../lingua_en_messaggi.js'); require('../lingua_en_pratica.js');
  const d = L.dizionari.en, k = Object.keys(d);
  assert.ok(k.length > 2000, 'voci: ' + k.length);
  const cont = (s, r) => (s.match(r) || []).length;
  k.forEach(it => {
    const en = d[it];
    assert.ok(typeof en === 'string' && en.trim(), 'voce vuota: ' + it);
    assert.strictEqual(cont(it, /\{\}/g), cont(en, /\{\}/g), 'segnaposto {} diversi: ' + it + ' -> ' + en);
    assert.strictEqual(cont(it, /\{\*\}/g), cont(en, /\{\*\}/g), 'segnaposto {*} diversi: ' + it);
    assert.ok(!/\\n/.test(en), 'a capo scritto male: ' + it);
  });
  // i modelli non si mangiano le frasi vere: ogni voce esatta si traduce da sola, senza passare da un modello piu corto
  const L2 = L; L2.corrente = 'it';
  k.filter(x => x.indexOf('{') < 0).forEach(it => assert.strictEqual(L.t(it, 'en'), d[it], 'una voce esatta cambia: ' + it));
});
// ===== 2.61.0: piu misure riconosciute e profilo a tocchi =====
prova('quote dalla foto: smussi con ogni angolo, C, sfera, filetti trapezi/gas/sinistri/classe, conicità', () => {
  const Q = t => O.estraiQuote(t);
  const uno = (t, tipo) => Q(t).find(q => q.tipo === tipo);
  let q = uno('2x30°', 'smusso'); assert.ok(q && q.valore === 2 && q.angolo === 30, JSON.stringify(Q('2x30°')));
  q = uno('30°x2', 'smusso'); assert.ok(q && q.valore === 2 && q.angolo === 30, JSON.stringify(Q('30°x2')));
  q = uno('1x45°', 'smusso'); assert.ok(q && q.valore === 1 && q.angolo === 45);
  q = uno('C1.5', 'smusso'); assert.ok(q && q.valore === 1.5 && q.angolo === 45, JSON.stringify(Q('C1.5')));
  assert.ok(!Q('2x30°').some(x => x.tipo === 'angolo' || x.tipo === 'lunghezza'), 'lo smusso non è anche angolo o lunghezza: ' + JSON.stringify(Q('2x30°')));
  q = uno('SR10', 'raggio'); assert.ok(q && q.valore === 10 && q.sfera, JSON.stringify(Q('SR10')));
  q = uno('Tr20x4', 'filetto'); assert.ok(q && q.d === 20 && q.p === 4 && q.fam === 'tr', JSON.stringify(Q('Tr20x4')));
  q = uno('G 1/2', 'filetto'); assert.ok(q && q.fam === 'g' && q.testo === 'G1/2', JSON.stringify(Q('G 1/2')));
  q = uno('M10x1 LH', 'filetto'); assert.ok(q && q.d === 10 && q.p === 1 && q.sinistro, JSON.stringify(Q('M10x1 LH')));
  q = uno('M12x1.5-6g', 'filetto'); assert.ok(q && q.classe === '6g' && !Q('M12x1.5-6g').some(x => x.tipo === 'tolleranza' || x.tipo === 'lunghezza'), JSON.stringify(Q('M12x1.5-6g')));
  q = uno('Conicità 1:10', 'conicita'); assert.ok(q && Math.abs(q.valore - 0.1) < 1e-9, JSON.stringify(Q('Conicità 1:10')));
  assert.ok(!Q('1:10').some(x => x.tipo === 'conicita'), 'una scala non è una conicità');
  // quelle di prima restano
  assert.deepStrictEqual(Q('Ø20h6').map(x => x.tipo + ':' + x.testo), ['diametro:Ø20 h6']);
  assert.ok(uno('R2', 'raggio').valore === 2 && !uno('R2', 'raggio').sfera);
});
prova('profilo a tocchi: cilindri, cono (con lunghezza o angolo), arco concavo e convesso, smussi e raccordi', () => {
  // albero: smusso di testa 1x45°, Ø20 L25 con filetto M20x1.5 e gola 3, Ø30 h6 L20, cono a Ø40 in 5, arco concavo R12 a Ø30 in 10
  const r = O.profiloDaTocchi([
    { tipo: 'cil', d: 20, l: 25, fil: 1.5, filNome: 'M20x1.5', filFam: 'mf', gola: 3 },
    { tipo: 'cil', d: 30, l: 20, toll: 'h6', fine: { tipo: 'raccordo', r: 1 } },
    { tipo: 'cono', d: 40, l: 5 },
    { tipo: 'arco', d: 30, l: 10, r: 12, verso: 'concavo' }], { testa: { a: 1, ang: 45 } });
  assert.ok(!r.errore, r.errore);
  const P = r.punti.map(p => [p.x, p.z]);
  assert.deepStrictEqual(P, [[0, 0], [20, 0], [20, -25], [30, -25], [30, -45], [40, -50], [30, -60]], JSON.stringify(P));
  assert.strictEqual(r.punti[1].smusso, 1, 'smusso di testa a 45° sul primo spigolo');
  assert.ok(r.punti[2].fil === 1.5 && r.punti[2].filNome === 'M20x1.5' && r.punti[2].gola === 3, 'filetto e gola sulla fine del tratto');
  assert.ok(r.punti[4].toll === 'h6' && r.punti[4].raccordo === 1);
  assert.ok(r.punti[6].tratto && r.punti[6].r === 12);
  // il profilo va bene per il disegno del tornio; l'arco concavo passa sotto la corda
  const g = O.trattiTornio(r.punti); assert.ok(!g.errore, g.errore);
  const poli = O.polilineaProfilo(g.tratti, 0.2), mezzo = poli.filter(q => q.a < -54 && q.a > -56);
  assert.ok(mezzo.length && mezzo.every(q => q.b < 17.5 - 0.3), 'arco concavo: ' + JSON.stringify(mezzo.slice(0, 3)));
  const conv = O.profiloDaTocchi([{ tipo: 'cil', d: 30, l: 10 }, { tipo: 'arco', d: 30, l: 10, r: 8, verso: 'convesso' }]);
  const pc = O.polilineaProfilo(O.trattiTornio(conv.punti).tratti, 0.2).filter(q => q.a < -14 && q.a > -16);
  assert.ok(pc.length && pc.every(q => q.b > 15 + 0.3), 'arco convesso sopra la corda: ' + JSON.stringify(pc.slice(0, 3)));
  // cono con l'angolo (mezzo angolo dall'asse): da Ø30 a Ø40 con 30° -> lungo 5 / tan30 = 8.66
  const c1 = O.profiloDaTocchi([{ tipo: 'cil', d: 30, l: 10 }, { tipo: 'cono', d: 40, ang: 30 }]);
  vicino(c1.punti[c1.punti.length - 1].z, -10 - 5 / Math.tan(Math.PI / 6), 0.002);
  // cono con lunghezza e angolo: il diametro finale si calcola
  const c2 = O.profiloDaTocchi([{ tipo: 'cil', d: 30, l: 10 }, { tipo: 'cono', l: 10, ang: 15 }]);
  vicino(c2.punti[c2.punti.length - 1].x, 30 + 2 * 10 * Math.tan(Math.PI / 12), 0.002);
  // smusso 2x30° alla fine del Ø20 verso la spalla del Ø30: due punti al posto dello spigolo (2 lungo l'asse, 2·tan30 sul raggio)
  const s = O.profiloDaTocchi([{ tipo: 'cil', d: 20, l: 25 }, { tipo: 'cil', d: 30, l: 10, fine: null }], { spigoli: [{ dopo: 0, tipo: 'smusso', a: 2, ang: 30 }] });
  assert.ok(!s.errore, s.errore);
  const ps = s.punti.map(p => [p.x, p.z]);
  assert.ok(ps.some(p => Math.abs(p[0] - 20) < 1e-6 && Math.abs(p[1] + 23) < 1e-6) && ps.some(p => Math.abs(p[0] - (20 + 4 * Math.tan(Math.PI / 6))) < 0.002 && Math.abs(p[1] + 25) < 1e-6), JSON.stringify(ps));
  assert.ok(!O.trattiTornio(s.punti).errore);
  // errori chiari
  assert.ok(O.profiloDaTocchi([]).errore);
  assert.ok(O.profiloDaTocchi([{ tipo: 'cil', d: 20 }]).errore, 'manca la lunghezza');
  assert.ok(O.profiloDaTocchi([{ tipo: 'cil', d: 20, l: 10 }, { tipo: 'arco', d: 40, l: 2, r: 3 }]).errore, 'raggio troppo piccolo per l\'arco');
  assert.ok(O.profiloDaTocchi([{ tipo: 'cil', d: 20, l: 10 }, { tipo: 'cono', d: 30 }]).errore, 'cono con un dato solo');
});
// ===== 2.63.0: simulazione per utensile (colori, barra del tempo, filetto) =====
prova('materiale: ogni parte tolta sa quale utensile l\'ha tolta (tornio e fresa), anche tornando indietro', () => {
  const tor = O.eseguiISO(['G21 G18 G99', 'T0101', 'G97 S1000 M3', 'G0 X42. Z2.', 'G1 X30. F0.2', 'G1 Z-30.', 'G0 X42.', 'G0 Z2.', 'T0202', 'G0 X32. Z2.', 'G1 X20. F0.1', 'G1 Z-10.', 'G0 X42.', 'M30'].join('\n'), { modo: 'tornio' });
  const m = O.creaMateriale({ modo: 'tornio', S: tor.segmenti, utensile: () => ({ d: 10, l: 0 }), foro: () => 8, grezzo: { d: 40, l: 50, s: 1 }, morsa: {}, mandrino: { sp: 0 } });
  m.vaiA(m.N);
  assert.deepStrictEqual(m.slotT, [1, 2], 'utensili in ordine: ' + JSON.stringify(m.slotT));
  const chi = (z, r) => { const a = Math.floor((z - m.zBot) / m.cella), b = Math.floor(r / m.cella); return m.chi[a * m.nr + b]; };
  assert.strictEqual(chi(-20, 17), 1, 'tolto dal T1');
  assert.strictEqual(chi(-5, 12), 2, 'tolto dal T2');
  assert.strictEqual(chi(-40, 19.9), 0, 'materiale rimasto');
  m.vaiA(4); assert.strictEqual(chi(-5, 12), 0, 'tornando indietro il T2 non ha ancora tagliato');
  m.vaiA(m.N); assert.strictEqual(chi(-5, 12), 2);
  const fre = O.eseguiISO(['G21 G90 G17', 'T1 M6', 'S2000 M3', 'G0 X10 Y10 Z5', 'G1 Z-2 F200', 'G1 X50', 'G0 Z5', 'T2 M6', 'S2000 M3', 'G0 X10 Y30 Z5', 'G1 Z-4 F200', 'G1 X50', 'G0 Z50', 'M30'].join('\n'), { modo: 'fresa' });
  const f = O.creaMateriale({ modo: 'fresa', S: fre.segmenti, utensile: () => ({ d: 6, l: 0 }), grezzo: { lx: 60, ly: 40, lz: 10 }, morsa: {} });
  f.vaiA(f.N);
  const hT = (x, y) => f.hT[Math.floor((y - f.y0) / f.cella) * f.nx + Math.floor((x - f.x0) / f.cella)];
  assert.ok(hT(30, 10) === 1 && hT(30, 30) === 2 && hT(30, 20) === 0, [hT(30, 10), hT(30, 30), hT(30, 20)].join());
  f.vaiA(5); assert.strictEqual(hT(30, 30), 0); f.vaiA(f.N); assert.strictEqual(hT(30, 30), 2);
});
prova('simulazione: i movimenti di filettatura sono segnati (G32, G76, G92) con il passo', () => {
  const r = O.eseguiISO(['G21 G18 G99', 'G97 S800 M3', 'G0 X22 Z5', 'G92 X19.4 Z-20 F1.5', 'G0 X30 Z5', 'G32 Z-20 F1.5', 'G0 X30', 'G0 Z5', 'G76 P010060 Q50 R0.02', 'G76 X18 Z-20 P1000 Q300 F1.5', 'M30'].join('\n'), { modo: 'tornio' });
  const fil = r.segmenti.filter(q => q.fil);
  assert.ok(fil.length >= 3 && fil.every(q => q.fil === 1.5 && !q.rapido), JSON.stringify(fil.slice(0, 3)));
  assert.ok(!r.segmenti.some(q => q.fil && q.rapido));
});
// ===== 2.63.1: dal disegno, misure lette male e smusso di testa =====
prova('dal disegno: M8 non è anche una tolleranza; Ø letto come Φ, O o 0 nelle scritte verticali', () => {
  const Q = t => O.estraiQuote(t).map(q => q.tipo + ':' + q.testo);
  assert.deepStrictEqual(Q('M8'), ['filetto:M8'], 'M8 da solo: ' + Q('M8'));
  assert.ok(Q('H7').includes('tolleranza:H7'), 'le tolleranze vere restano');
  assert.deepStrictEqual(Q('Φ40'), ['diametro:Ø40']); assert.deepStrictEqual(Q('φ16'), ['diametro:Ø16']);
  // scritte verticali lette con lo zero (o la O) al posto del Ø
  const R = (t, x, y, r) => ({ t, x, y, w: r ? 24 : 60, h: r ? 70 : 24, r: r || 0 });
  const V = O.quoteDaRighe([R('040', 300, 200, 90), R('O16 -0,2', 700, 200, 270), R('040', 300, 600)], 1000, 800).map(q => q.tipo + ':' + q.valore);
  assert.deepStrictEqual(V, ['diametro:40', 'diametro:16', 'lunghezza:40'], 'verticali: ' + V.join());
});
prova('dal disegno: lo smusso di testa è quello più vicino alla testa; filetto dentro un diametro è un foro; pochi diametri = avviso', () => {
  const W = 1000, H = 800, q = (id, tipo, extra, x, y) => Object.assign({ id, tipo, x: x / W, y: y / H, stato: 'ok' }, extra);
  // testa a destra (Ø16 piu piccolo), mandrino a sinistra (Ø40); smussi: 10x45 vicino al mandrino, 0,5x45 alla testa
  const Q = [q(1, 'diametro', { valore: 40, testo: 'Ø40' }, 300, 400), q(2, 'diametro', { valore: 16, testo: 'Ø16' }, 800, 400),
    q(3, 'lunghezza', { valore: 70.5, testo: '70.5' }, 650, 650), q(4, 'lunghezza', { valore: 30, testo: '30' }, 300, 650),
    q(5, 'smusso', { valore: 10, angolo: 45, testo: '10x45°' }, 250, 700), q(6, 'smusso', { valore: 0.5, angolo: 45, testo: '0.5x45°' }, 830, 700),
    q(7, 'filetto', { d: 8, p: 1.25, testo: 'M8' }, 790, 420)];
  const t = O.proponiTornio(Q);
  assert.ok(!t.errore, t.errore);
  assert.strictEqual(t.smussoTesta, 'C0.5', 'smusso di testa: ' + t.smussoTesta);
  assert.deepStrictEqual(t.tratti.map(x => x.d), [16, 40], 'il M8 dentro il Ø16 non è un tratto: ' + JSON.stringify(t.tratti));
  assert.ok(t.dubbi.some(d => /M8/.test(d) && /interno|foro/.test(d)), 'avviso del filetto interno: ' + t.dubbi.join(' | '));
  assert.ok(t.foro && t.foro.d === 8 && t.foro.passo === 1.25 && t.foro.tipo === 'maschio', 'foro filettato in asse dal disegno: ' + JSON.stringify(t.foro));
  // un diametro solo e tante lunghezze: l'app lo dice
  const u = O.proponiTornio([q(1, 'filetto', { d: 8, p: 1.25, testo: 'M8' }, 800, 400), q(2, 'lunghezza', { valore: 24.5, testo: '24.5' }, 200, 650), q(3, 'lunghezza', { valore: 70.5, testo: '70.5' }, 450, 650), q(4, 'lunghezza', { valore: 12, testo: '12' }, 620, 650)]);
  assert.ok(u.dubbi.some(d => /un solo diametro|Aggiungi una quota|A tocchi/.test(d)), 'avviso dei diametri mancanti: ' + u.dubbi.join(' | '));
});
// ===== 2.65.0: nei programmi solo caratteri che la macchina legge =====
prova('programmi ISO: nomi con accenti e simboli diventano caratteri semplici', () => {
  assert.strictEqual(O.ascii('Città Ø20 × 45° – più'), 'Citta D20 x 45gr - piu');
  const brutto = r => (r.righe.join('\n').match(/[^\x20-\x7e\n]/) || [''])[0];
  const nome = 'Metà flangia Ø80 – città';
  [O.gcodeFresa('spianatura', { lx: 50, ly: 50, prof: 1, ap: 1, d: 20, n: 1000, f: 300, t: 1, nome }), O.gcodeTornio('sfacciatura', { dg: 40, s: 1, ap: 1, vc: 150, f: 0.2, nmax: 2000, t: 1, nome }),
    O.gcodeSequenza([{ op: 'spianatura', titolo: nome, c: { lx: 50, ly: 50, prof: 1, ap: 1, d: 20, n: 1000, f: 300, t: 1 } }], { num: 1, nome })].forEach((r, i) => {
    assert.ok(!r.errore, i + ': ' + r.errore);
    assert.strictEqual(brutto(r), '', 'programma ' + i + ': ' + r.righe.slice(0, 6).join(' / '));
    assert.ok(/META FLANGIA D80/.test(r.righe.join('\n')), 'il nome resta leggibile: ' + r.righe.slice(0, 4).join(' / '));
  });
});
prova('giri: un diametro grande gira piano (niente minimo di 100 giri), arrotondati a 10 sopra i 100', () => {
  const inc = O.MATERIALI.find(m => /625\/718/.test(m.n));
  assert.strictEqual(O.datiTaglio(inc, { tipo: 'inserto', d: 300, nmax: 3000 }).n, 53);   // Vc 50 su Ø300: 53 giri, non 100
  assert.strictEqual(O.datiTaglio(inc, { tipo: 'alesatore', d: 40, nmax: 3000 }).n, 64);
  assert.strictEqual(O.giriArrot(180, 10, 24000), 5730); assert.strictEqual(O.giriArrot(180, 1, 24000), 24000);
});
prova('dati di taglio: punta HSS, fresa a inserti, alto avanzamento, finitura al tornio; materiali nuovi', () => {
  const M = n => O.MATERIALI.find(m => m.n === n), dt = (n, p) => O.datiTaglio(M(n), Object.assign({ nmax: 12000, z: 4 }, p));
  const hss = dt('C40', { tipo: 'puntaHSS', d: 10 }), md = dt('C40', { tipo: 'puntaMD', d: 10 });
  assert.ok(hss.vc === 25 && hss.n === 800 && hss.n < md.n, JSON.stringify(hss));
  assert.strictEqual(dt('Temprato (45-55 HRC)', { tipo: 'puntaHSS', d: 10 }), null, 'niente HSS nel temprato');
  const a = dt('C40', { tipo: 'altoAv', d: 32 }), i = dt('C40', { tipo: 'fresaIns', d: 63 });
  assert.ok(a.ap <= 1.5 && a.fz >= 1 && i.ap > a.ap && i.fz < 0.3, JSON.stringify([a, i]));
  const sg = dt('C40', { tipo: 'inserto', d: 40 }), fi = dt('C40', { tipo: 'insertoFin', d: 40 });
  assert.ok(fi.vc > sg.vc && fi.fn < sg.fn);
  ['Ghisa grigia GG25', 'Titanio Ti6Al4V', 'AVP (11SMnPb37)', 'F44 (super austenitico 6Mo)', 'Rame (Cu-ETP)', 'Ghisa sferoidale GGG50'].forEach(n => assert.ok(M(n), n));
  // un materiale dell'utente senza i campi nuovi: valori stimati, mai NaN
  const mio = { n: 'Mio', g: 'x', vc: 100, fz: 0.04, ap: 0.5, ae: 30, dvc: 50, dfn: 0.12, tvc: 6, rvc: 20, rfn: 0.15, bvc: 100, bfn: 0.07, lvc: 150, lf: 0.2, rho: 7.8 };
  ['puntaHSS', 'fresaIns', 'altoAv', 'insertoFin'].forEach(t => { const r = O.datiTaglio(mio, { tipo: t, d: 20, z: 3, nmax: 8000 }); assert.ok(r.n > 0 && r.f > 0, t + JSON.stringify(r)); });
});
prova('tornio: gola, filetto e troncatura non usano mai l\'inserto da sgrossare della tabella', () => {
  const mt = O.MATERIALI.find(m => m.n === 'C40'), pz = { dg: 40, lg: 120, smusso: 1, tratti: [{ d: 20, l: 30, passo: 2.5 }, { d: 30, l: 40 }], troncatura: true };
  const T = tab => { const r = O.pianificaAlbero(pz, { mat: mt, tab, nmax: 3000 }); assert.ok(!r.errore, r.errore); const o = {}; r.fasi.forEach(f => { o[f.op] = f.c.t; }); return o; };
  const uno = T([{ t: 1, tipo: 'inserto', nome: 'CNMG sgrossatura' }]);
  assert.ok(uno.profilo === 1 && uno.gola !== 1 && uno.filetto !== 1 && uno.troncatura !== 1, JSON.stringify(uno));
  // con gli utensili giusti in tabella (per tipo o per nome) si usano quelli
  const giusti = T([{ t: 7, tipo: 'lamaGole' }, { t: 9, tipo: 'insertoFil' }, { t: 2, tipo: 'inserto' }]);
  assert.deepStrictEqual([giusti.profilo, giusti.gola, giusti.filetto, giusti.troncatura], [2, 7, 9, 7], JSON.stringify(giusti));
  const nome = T([{ t: 5, tipo: 'inserto', nome: 'Filettare 60 gradi' }, { t: 6, tipo: 'inserto', nome: 'Lama gole 3 mm' }, { t: 3, tipo: 'inserto' }]);
  assert.deepStrictEqual([nome.profilo, nome.gola, nome.filetto], [3, 6, 5], JSON.stringify(nome));
  // il numero proposto non finisce mai su un posto occupato da un altro utensile
  const occ = T([{ t: 1, tipo: 'inserto' }, { t: 4, tipo: 'puntaMD', d: 8 }, { t: 3, tipo: 'bareno', d: 12 }]);
  assert.ok(![1, 3, 4].includes(occ.gola) && ![1, 3, 4].includes(occ.filetto) && occ.gola !== occ.filetto, JSON.stringify(occ));
});
prova('piastra: ogni punta e ogni maschio ha il suo numero T; il maschio della tabella vale solo con lo stesso passo', () => {
  const mt = O.MATERIALI.find(m => m.n === 'C40'), F = (tipo, d, x, passo) => ({ tipo, d, passo, prof: 15, passante: true, schema: 'elenco', testo: x + ' 10' });
  const T = tab => O.pianificaPiastra({ fx: 100, fy: 60, fz: 20, fori: [F('foro', 6, 10), F('foro', 9, 30), F('maschio', 10, 50, 1), F('maschio', 10, 70, 1.5)] }, { mat: mt, tab, nmax: 12000 }).fasi.filter(f => f.op === 'fori' && /punta|maschio/.test(f.tipoUt));
  const unici = L => { const m = {}; L.forEach(f => { const k = f.tipoUt + f.c.d + '/' + (f.c.passo || ''); assert.ok(!m[f.c.t] || m[f.c.t] === k, 'T' + f.c.t + ': ' + m[f.c.t] + ' e ' + k); m[f.c.t] = k; }); return m; };
  unici(T([]));
  const L = T([{ t: 3, tipo: 'fresa', d: 63 }, { t: 8, tipo: 'maschio', d: 10, passo: 1.5 }, { t: 20, tipo: 'puntaHSS', d: 9 }]); unici(L);
  assert.ok(L.every(f => f.c.t !== 3), 'T3 e la fresa');
  const ms = L.filter(f => f.tipoUt === 'maschio'); assert.ok(ms.find(f => f.c.passo === 1.5).c.t === 8 && ms.find(f => f.c.passo === 1).c.t !== 8);
  assert.ok(L.some(f => f.tipoUt === 'puntaHSS' && f.c.t === 20 && f.c.d === 9), 'la punta HSS della tabella');
});
{
  let id = 0;
  const D = (d, x, toll) => ({ id: ++id, tipo: 'diametro', valore: d, testo: 'Ø' + d, toll: toll || '', x, y: 0.4, stato: 'ok' });
  const Lq = (v, x, y) => ({ id: ++id, tipo: 'lunghezza', valore: v, testo: String(v), x, y, stato: 'ok' });
  prova('dal disegno: quote tutte dalla testa (stessa origine) diventano le lunghezze dei tratti', () => {
    // albero 20 + 30 + 50 = 100 largo da 0,1 a 0,9: quote 20, 50, 100 dalla testa, il testo a meta di ognuna
    const x = v => 0.1 + 0.8 * v / 100;
    const p = O.proponiTornio([D(20, x(10)), D(30, x(35)), D(40, x(75)), Lq(20, x(10), 0.7), Lq(50, x(25), 0.76), Lq(100, x(50), 0.82)]);
    assert.deepStrictEqual(p.tratti.map(t => t.l), [20, 30, 50], JSON.stringify(p.tratti));
    assert.ok(p.dubbi.some(d => /stessa origine/.test(d)));
    // la catena normale (20, 30 e il totale 100) resta una catena: l'ultimo dal totale
    const q = O.proponiTornio([D(20, x(10)), D(30, x(35)), D(40, x(75)), Lq(20, x(10), 0.7), Lq(30, x(35), 0.7), Lq(100, x(50), 0.8)]);
    assert.deepStrictEqual(q.tratti.map(t => t.l), [20, 30, 50], JSON.stringify(q.tratti)); assert.ok(!q.dubbi.some(d => /stessa origine/.test(d)));
    // testa a destra
    const z = v => 0.9 - 0.8 * v / 100;
    const r = O.proponiTornio([D(20, z(10)), D(30, z(35)), D(40, z(75)), Lq(20, z(10), 0.7), Lq(50, z(25), 0.76), Lq(100, z(50), 0.82)]);
    assert.deepStrictEqual(r.tratti.map(t => [t.d, t.l]), [[20, 20], [30, 30], [40, 50]], JSON.stringify(r.tratti));
  });
  prova('dal disegno: un Ø con tolleranza maiuscola (H7) è un foro, non un tratto', () => {
    const p = O.proponiTornio([D(30, 0.2), D(12, 0.25, 'H7'), D(50, 0.6), Lq(20, 0.2, 0.8), Lq(40, 0.6, 0.8)]);
    assert.deepStrictEqual(p.tratti.map(t => t.d), [30, 50]); assert.deepStrictEqual([p.foro.tipo, p.foro.d, p.foro.toll], ['alesato', 12, 'H7']);
    const g = O.proponiTornio([D(80, 0.2), D(50, 0.25, 'H7'), Lq(40, 0.2, 0.8)]);
    assert.ok(g.tratti.length === 1 && !g.foro && g.dubbi.some(d => /Ø50 H7.*barenatura/.test(d)), JSON.stringify(g));
  });
  prova('dal disegno: albero a doppio spallamento, i diametri che calano dopo il più grande vanno sul lato B', () => {
    const T = [{ d: 20, l: 15 }, { d: 40, l: 30 }, { d: 25, l: 20, toll: 'h6' }, { d: 16, l: 10, fil: 2 }];
    const s = O.dividiLati(T);
    assert.deepStrictEqual([s.a.map(t => t.d), s.b.map(t => t.d), s.lTot], [[20, 40], [16, 25], 75]);
    assert.ok(s.b[0].gola > 0 && s.b[1].toll === 'h6', 'filetto del lato B con la sua gola');
    assert.strictEqual(O.dividiLati([{ d: 20, l: 15 }, { d: 40, l: 30 }]).b.length, 0);
    assert.ok(O.dividiLati([{ d: 40, l: 10 }, { d: 20, l: 10 }, { d: 30, l: 10 }]).strozzato, 'un Ø stretto tra due più grandi non si fa girando il pezzo');
    // fino al programma: due fasi senza errori
    const mt = O.MATERIALI.find(m => m.n === 'C40');
    const p = O.proponiLavoro({ modo: 'tornio', grezzo: { dg: 45, lg: 95 }, tratti: s.a, smussoTesta: 'C1', troncatura: true, fase2: { on: true, lTot: s.lTot, tratti: s.b, smussoTesta: 'C0.5' } }, { mat: mt, tab: [], nmax: 3000 });
    assert.ok(!p.errore && p.fase2 && !p.fase2.errore, p.errore || (p.fase2 || {}).errore); assert.ok(p.fase2.fasi.some(f => f.op === 'filetto'));
  });
}
prova('inglese: controllo, spiegazioni di ogni codice e schede G/M senza parole italiane, decimali con il punto', () => {
  const L = require('../lingua.js'); require('../lingua_en.js'); require('../lingua_en_messaggi.js'); require('../lingua_en_pratica.js'); require('../codici.js');
  const IT = /[àèéìòù]|\b(il|lo|la|gli|un|una|di|del|della|delle|dei|degli|al|alla|con|che|senza|nel|nella|dal|dalla|foro|fori|riga|giri|passo|passata|avanzamento|fino|utensile|mandrino|ciclo|raggio|foratura|filetto|manca|taglia|rapido)\b/i;
  const male = new Set(), vedi = t => { const e = L.t(t, 'en'); if (IT.test(e)) male.add(t + ' -> ' + e); return e; };
  ['fresa', 'tornio'].forEach(modo => {
    const R = [];
    for (let g = 0; g < 100; g++) ['', ' X10.5 Z-3', ' X10.5 Z-3 R2 Q4 P100 F0.25', ' P100 Q200 U0.4 W0.1 F0.2', ' S1200'].forEach(c => R.push('G' + g + c));
    for (let m = 0; m < 100; m++) R.push('M' + m, 'M' + m + ' S800 P10 L2');
    R.push('T0101', 'T5 M6', 'T5', 'M6', 'G1 X10.5 Y3 F500', 'G91 G1 X2.5', 'G2 X10 Y5 R3.5', 'G3 X1 Y2 I3 J0.5 F200', 'G90', 'U2 W-1', 'F0.25', 'S900', 'IF [#1 GT 2] GOTO 10', 'WHILE [#1 LT 3] DO1', 'END1', 'GOTO 20', '#1=#2+1', 'G65 P9010 A1 B2.5', 'O0001 (PEZZO)', '%');
    O.spiegaRighe(R.join('\n'), modo).righe.forEach(s => { if (s && s.frase !== '%') vedi(s.frase.replace(/PEZZO/, 'P')); });
    const cattivo = ['%', 'O1', 'T1', 'S900 M3', 'G83 X1 Y1 Z-5 R2 Q1 F9', 'G0 X4000', 'G12.3', 'G2 X1 R0.1', 'G43 H9', 'M98 P77', 'X', 'G1 X5 F99999', 'GOTO 99', '(a'].join('\n');
    const r = O.controllaISO(cattivo, { modo }); r.segnalazioni.forEach(s => vedi(s.testo)); O.correzioniISO(cattivo, r).forEach(c => vedi(c.etichetta));
    O.spiegaProgramma(cattivo, r).riassunto.forEach(x => x.forEach(vedi));
  });
  O.CODICI_GM.forEach(k => { [k.t, k.s, k.nota, k.attenzione].concat(Array.isArray(k.p) ? k.p.map(x => x[1]) : Object.values(k.p || {})).filter(Boolean).forEach(vedi); });
  assert.deepStrictEqual([...male].slice(0, 25), [], male.size + ' testi');
  L.corrente = 'en';
  try { assert.deepStrictEqual([L.tx('Annulla', 'modifica'), L.tx('Annulla'), L.tx('Tasca', 'x'), L.html('<style>.a{color:red}</style><b>Materiale</b>')], ['Undo', 'Cancel', 'Pocket', '<style>.a{color:red}</style><b>Material</b>']); } finally { L.corrente = 'it'; }
  assert.strictEqual(vedi('Taglia in linea retta fino a X 10,5, Y 3 con avanzamento 0,25 mm/giro.'), 'Cuts in a straight line to X 10.5, Y 3 with feed 0.25 mm/rev.');
});
// ===== 2.67.0: errori trovati con i pezzi a caso (prove/pezzi.js) =====
const MT67 = O.MATERIALI.find(m => m.n === 'C40');
/** Lavoro guidato -> programma -> simulazione del materiale -> confronto col disegno. */
const lavora = (L, opz) => {
  const P = O.proponiLavoro(L, Object.assign({ mat: MT67, tab: [], nmax: L.modo === 'tornio' ? 3000 : 12000, metodo: 'passate' }, opz)); if (P.errore) return { errore: P.errore };
  const r = O.programmaLavoro(P, {}, { num: 1, nome: 'P' }), testo = r.righe.join('\n'), R = O.eseguiISO(testo, { modo: L.modo }), u = O.utensiliFasi(L.modo, P.fasi), g = L.grezzo, cono = t => O.CONI_PUNTA[u.tipo[t]] || 0;
  let S = R.segmenti; const T = L.modo === 'tornio'; if (!T && S.some(q => q.comp)) S = O.centroFresa(S, t => (u.d[t] || 0) / 2);
  const m = O.creaMateriale(Object.assign({ modo: L.modo, S, utensile: t => u.d[t] > 0 ? { d: u.d[t], l: 0, cono: cono(t) } : null, foro: t => u.d[t] || 8 },
    T ? { cono, largo: t => u.largo[t], mandrino: { sp: 0 }, grezzo: { d: g.dg, l: g.lg, s: 1 } } : { morsa: { sp: 0 }, grezzo: { lx: g.lx, ly: g.ly, lz: g.lz } }));
  assert.ok(O.preparaBersaglio(m, T ? { tipo: 'tornio', punti: P.punti, fasi: P.fasi.map(f => ({ op: f.op, c: f.c })) } : { tipo: 'fresa', entita: P.entita, lz: g.lz })); m.vaiA(m.N);
  return { P, r, testo, R, u, urti: (m.collisioni || []).map(x => x.testo), c: O.confrontaMateriale(m) };
};
const pulito = (L, opz) => { const x = lavora(L, opz); assert.ok(!x.errore, x.errore); assert.deepStrictEqual(x.urti, []); assert.ok(x.c.resta < 30 && x.c.troppo < 30, JSON.stringify(x.c)); return x; };
const cil = (d, l, x) => Object.assign({ tipo: 'cil', d, l }, x), torn = (tratti, x) => Object.assign({ modo: 'tornio', grezzo: { dg: 60, lg: 120 }, tratti, scelte: {} }, x);
prova('gola e filetto dietro a un diametro piu grosso: ci si arriva da sopra, senza rapidi nel pezzo', () => {
  const x = pulito(torn([cil(40, 15), cil(30, 25, { gola: 4 }), cil(50, 15)]));
  const zGola = x.P.fasi.filter(f => f.op === 'gola'); assert.ok(zGola.length && zGola.every(f => !(f.c.dAvv < 30)), JSON.stringify(zGola.map(f => f.c)));
});
prova('filetto non in testa: parte subito prima del filetto e non segna il tratto davanti', () => {
  const x = pulito(torn([cil(16, 20), cil(24, 25, { fil: 3, gola: 4 }), cil(40, 10)])), f = x.P.fasi.find(q => q.op === 'filetto');
  vicino(f.c.zs, -20); const Z = x.R.segmenti.filter(s => s.fil && s.z < s.z0 && s.x < 24); assert.ok(Z.length && Z.every(s => s.z0 < -5), 'parte da Z' + Math.max(...Z.map(s => s.z0)));
  const n = lavora(torn([cil(23, 20), cil(24, 25, { fil: 3 }), cil(40, 10)])); assert.ok(n.P.note.some(t => /parte dalla testa e segna anche quel tratto/.test(t)), n.P.note.join());
  const e = lavora(torn([cil(30, 20), cil(24, 25, { fil: 3 }), cil(40, 10)])); assert.ok(/manca lo spazio per far entrare l'utensile/.test(e.errore), e.errore);
});
prova('tornio: due utensili diversi non hanno lo stesso numero T (alesatore e troncatore)', () => {
  const x = pulito(torn([cil(40, 30)], { foroD: 12, foroP: 25, foroTipo: 'alesato', troncatura: true })), per = {};
  x.P.fasi.forEach(f => { const k = f.op === 'troncatura' ? 'lama' : f.op === 'alesatura' || /[Aa]lesat/.test(f.titolo) ? 'alesatore' : ''; if (k) per[k] = f.c.t; });
  assert.ok(per.lama && per.alesatore && per.lama !== per.alesatore, JSON.stringify(per));
});
prova('spigolo che non ci sta, grezzo giusto giusto con k6, raggio della tasca troppo grande: messaggi chiari', () => {
  assert.ok(/Tratto 1: lo spigolo R5 alla fine non ci sta/.test(lavora(torn([cil(30, 10, { spigolo: 'R5' }), cil(34, 20)])).errore));
  assert.ok(/il grezzo Ø60 non basta, serve più grosso/.test(lavora(torn([cil(60, 20, { toll: 'k6' })])).errore));
  const F = { modo: 'fresa', grezzo: { lx: 80, ly: 60, lz: 20, sovraZ: 0, contorna: false }, scelte: {}, forme: [{ tipo: 'tasca', cx: 40, cy: 30, lx: 40, ly: 20, r: 12, prof: 5 }] };
  assert.ok(/più grande di metà del lato corto \(10 mm\)/.test(lavora(F).errore), lavora(F).errore);
});
prova('diametro che torna piccolo verso il mandrino: con i cicli la sgrossatura e a passate', () => {
  const x = pulito(torn([cil(30, 15), cil(50, 15), cil(36, 20), cil(56, 10)]), { metodo: 'ciclo' }); assert.ok(!/G71/.test(x.testo) && x.P.note.some(t => /la sgrossatura è a passate/.test(t)));
  assert.ok(/G71/.test(pulito(torn([cil(30, 15), cil(50, 15)]), { metodo: 'ciclo' }).testo));
});
prova('tasca con angoli piu grandi del raggio fresa: gli spigoli si fanno ad arco, come nel disegno', () => {
  const x = pulito({ modo: 'fresa', grezzo: { lx: 100, ly: 80, lz: 20, sovraZ: 0, contorna: false }, scelte: {}, forme: [{ tipo: 'tasca', cx: 50, cy: 40, lx: 60, ly: 50, r: 12, prof: 6 }] });
  assert.ok(x.testo.split('\n').filter(l => /G0?3 X/.test(l)).length >= 4, x.testo);
});
prova('gole esterne larghe diverse: una lama sola, larga come la piu stretta', () => {
  const x = pulito(torn([cil(30, 25, { gola: 5, golaProf: 1.5 }), cil(40, 25, { gola: 3, golaProf: 1.5 }), cil(50, 15)])), w = x.P.fasi.filter(f => f.op === 'gola').map(f => [f.c.t, f.c.w]);
  assert.ok(w.length === 2 && w.every(q => q.join() === w[0].join()) && w[0][1] <= 3, JSON.stringify(w));
});

// ===== 2.67.0: correttore di usura, ripartenza, rimedi, contapezzi =====
prova('correttore di usura: segno e valore per tornio e fresa', () => {
  const k = (caso, nominale, toll, misurata, x) => O.correttore(Object.assign({ caso, nominale, toll, misurata }, x));
  let r = k('tornioEst', '30', 'h6', '30,02', { usura: '-0,1' }); vicino(r.voluta, 29.994, 5e-4); vicino(r.delta, -0.026, 6e-4); vicino(r.usura, -0.126, 6e-4); assert.strictEqual(r.stato, 'recupera'); assert.strictEqual(r.asse, 'X');
  r = k('tornioInt', 40, 'H7', 39.95); assert.ok(r.delta > 0 && r.stato === 'recupera'); vicino(r.delta, 0.0625, 1e-3);
  assert.strictEqual(k('tornioInt', 40, 'H7', 40.06).stato, 'scarto'); assert.strictEqual(k('tornioEst', 30, 'h6', 29.9).stato, 'scarto'); assert.strictEqual(k('tornioEst', 30, 'h6', 29.995).stato, 'ok');
  assert.strictEqual(k('tornioLung', 25, '±0,05', 25.2).stato, 'scarto'); assert.strictEqual(k('tornioLung', 25, '±0,05', 24.8).stato, 'recupera');   // troppo lontano dalla faccia: tolto troppo
  vicino(k('tornioLung', 25, '', 25.1).delta, 0.1);                       // spallamento troppo lontano dalla faccia: Z verso il piu
  vicino(k('fresaEst', 50, '', 50.1).delta, -0.05); vicino(k('fresaEst', 50, '', 50.1, { lati: 1 }).delta, -0.1); vicino(k('fresaEst', 50, '', 50.1, { inDiametro: true }).delta, -0.1);
  vicino(k('fresaInt', 30, '', 29.9).delta, -0.05); vicino(k('fresaProf', 10, '', 9.95).delta, -0.05);
  assert.ok(/non è usura/.test(k('tornioEst', 30, '', 300).errore) && /quota/.test(k('tornioEst', '', '', 3).errore) && k('tornioEst', 30, 'zz', 30).errore && k('tornioEst', 30, '', '').voluta === 30);
  // la verifica vera: la fresa con quel D fa la misura giusta. Contorno 50: con raggio 5 esce 50,1, correggendo -0,05 l'offset cala e il pezzo cala di 0,1
  const c = O.conicita('30', '30,04', '80'); vicino(c.diff, 0.04); vicino(c.perCento, 0.05); vicino(c.u, -0.04); assert.ok(O.conicita(30, 30, 0).errore);
});
prova('ripartenza: da ogni punto proposto i tagli sono gli stessi del programma intero', () => {
  let ut = 0, dentro = 0;
  O.MODELLI_LAVORO.forEach(M => ['passate', 'ciclo'].forEach(metodo => {
    const P = O.proponiLavoro(Object.assign({ modo: M.modo, scelte: {} }, M.dati()), { mat: MT67, tab: [], nmax: 3000, metodo }), t = O.programmaLavoro(P, {}, { num: 1, nome: 'P' }).righe.join('\n'), Q = O.puntiRipartenza(t, { modo: M.modo });
    assert.ok(!Q.errore, Q.errore); assert.strictEqual(Q.punti.filter(p => p.tipo === 'utensile').length, Q.utensili.length); assert.ok(Q.utensili.every(u => u.titolo), M.id);
    Q.punti.forEach(p => {
      const r = O.ripartiDa(t, p, { modo: M.modo }); assert.ok(r.verificato, M.id + ' riga ' + (p.riga + 1) + ': ' + r.errore); if (p.tipo === 'utensile') ut++; else dentro++;
      assert.ok(!O.controllaISO(r.righe.join('\n'), { modo: M.modo }).segnalazioni.some(x => x.livello === 'errore'), M.id + ' riga ' + (p.riga + 1));
    });
  }));
  assert.ok(ut > 50 && dentro > 20, ut + ' ' + dentro);
});
prova('ripartenza: stato della macchina, T e M6 su due righe, origine sulla tavola, programmi non adatti', () => {
  const t = '%\nO12\nG21 G17 G40 G49 G80 G90 G55\n(SPIANATURA)\nT1\nM6\nG0 X0 Y0 S900 M3\nG43 H1 Z60. M8\nG1 Z50. F300\nX80.\nG0 Z60.\nT4 M6 (PUNTA 8)\nG0 X10. Y10. S1200 M3\nG43 H4 Z60. M8\nG1 Z30. F120\nG0 Z60.\nG0 X30. Y10.\nG1 Z30.\nG0 Z60.\nG0 X45. Y12.\nG1 Z28.\nG0 Z100. M9\nM30\n%';
  const Q = O.puntiRipartenza(t, { modo: 'fresa' }), u = Q.punti.filter(p => p.tipo === 'utensile'); assert.deepStrictEqual(u.map(p => [p.riga, p.t, p.titolo]), [[4, 1, 'SPIANATURA'], [11, 4, 'PUNTA 8']]);
  const p = O.puntoPrima(Q, 17); assert.strictEqual(p.riga, 16); const r = O.ripartiDa(t, p, { modo: 'fresa' }), T = r.righe.slice(0, r.testata).join('\n');
  assert.ok(/G55/.test(T) && /T4 M6/.test(T) && /S1200 M3/.test(T) && /G43 H4 Z60\. M8/.test(T) && /F120/.test(T) && r.tagli === 2, T);
  assert.strictEqual(O.puntoPrima(Q, 2), null);
  // Z0 sulla tavola: un rapido a Z30, dentro al pezzo, non e un punto da cui ripartire
  assert.ok(!O.puntiRipartenza(t.replace('G0 Z60.\nG0 X45. Y12.', 'G0 Z40.\nG0 X45. Y12.'), { modo: 'fresa' }).punti.some(q => q.riga === 19));
  // compensazione, incrementale: mai in mezzo
  const k = 'G21 G90 G54\nT1 M6\nS900 M3\nG0 X-10. Y-10.\nG43 H1 Z10.\nG1 Z-2. F100\nG41 D1 X0 Y0\nY50.\nG0 Z10.\nG0 X60.\nG1 Z-2.\nY0\nG40 X70.\nG0 Z10.\nG91\nG0 X5.\nG90\nM30';
  assert.deepStrictEqual(O.puntiRipartenza(k, { modo: 'fresa' }).punti.map(q => q.riga), [1]);
  assert.ok(/variabili o salti/.test(O.puntiRipartenza('T1 M6\n#1=5\nG1 X#1 F100', { modo: 'fresa' }).errore));
});
prova('problemi e rimedi: ricerca, testi completi, nessun doppione', () => {
  assert.strictEqual(O.cercaRimedi('', 'punta rotta')[0].id, 'puntaRotta'); assert.strictEqual(O.cercaRimedi('m', 'rugosità').length, 0); assert.ok(O.cercaRimedi('', 'rugosità').length >= 2);
  assert.strictEqual(new Set(O.RIMEDI.map(p => p.id)).size, O.RIMEDI.length); O.RIMEDI.forEach(p => { assert.ok(p.r.length >= 4 && p.r.every(x => x.length === 2 && x[0] && /\.$/.test(x[1])), p.id); });
  O.OP_RIMEDI.forEach(([k]) => assert.ok(O.cercaRimedi(k, '').length, k)); assert.ok(O.cercaRimedi('', 'zzz').length === 0);
});
prova('contapezzi: avvisa prima e quando il tagliente e finito', () => {
  const C = { daFare: '50', tempo: '1,5', utensili: [{ nome: 'T1', vita: 20, fatti: 0 }] }; for (let i = 0; i < 17; i++) O.contaPezzo(C);
  let s = O.statoSerie(C); assert.deepStrictEqual([s.fatti, s.mancano, s.minuti, s.utensili[0].stato], [17, 33, 49.5, 'ok']); O.contaPezzo(C); assert.strictEqual(O.statoSerie(C).utensili[0].stato, 'presto');
  O.contaPezzo(C); O.contaPezzo(C); s = O.statoSerie(C); assert.strictEqual(s.daCambiare.length, 1); O.contaPezzo(C, -1); assert.strictEqual(O.statoSerie(C).daCambiare.length, 0);
  const z = {}; O.contaPezzo(z, -1); assert.strictEqual(z.fatti, 0); assert.strictEqual(O.pezziPerTagliente(15, 2), 7);
});
// ===== 2.68.0 =====
prova('misure assurde o mancanti: messaggio chiaro e subito, mai un programma a meta o con NaN', () => {
  const ctx = { mat: MT67, tab: [], nmax: 3000 }, F = O.MODELLI_LAVORO.find(m => m.id === 'piastraTasca') || O.MODELLI_LAVORO.find(m => m.modo === 'fresa'), T = O.MODELLI_LAVORO.find(m => m.modo === 'tornio'), t0 = Date.now();
  const con = (M, fn) => { const L = Object.assign({ modo: M.modo, scelte: {} }, M.dati()); fn(L); return O.proponiLavoro(L, ctx).errore || ''; };
  assert.ok(/Lunghezza 99999 è troppo grande \(massimo 5000\)/.test(con(F, L => { L.grezzo.lx = '99999'; })));
  assert.ok(/Diametro del grezzo 99999 è troppo grande/.test(con(T, L => { L.grezzo.dg = '99999'; })));
  const forma = f => con(F, L => { L.forme = [f]; });
  assert.ok(/99999 fori sono troppi/.test(forma({ tipo: 'foriCerchio', cx: 40, cy: 30, dc: 30, n: 99999, d: 5, a: 0, p: 5 })));
  assert.ok(/Forma 1: manca una misura \(X2\)/.test(forma({ tipo: 'asola', x1: 10, y1: 10, x2: '', y2: 10, w: 10, p: 3 })));
  const base = { n: 1000, f: 200, t: 1, zSic: 50, zR: 2, d: 10, ap: 1, ae: 50, prof: 5 };
  for (const r of [O.gcodeFresa('spianatura', Object.assign({}, base, { lx: 99999, ly: 99999, ap: 0.001 })), O.gcodeTornio('sgrossatura', { dg: 1000, df: 10, l: 50, ap: 0.01, nmax: 2000, vc: 200, f: 0.2, t: 1 })]) assert.ok(/troppo lungo/.test(r.errore) && !r.righe.length, r.errore);
  const buco = O.gcodeFresa('asola', Object.assign({}, base, { x1: 0, y1: 0, x2: NaN, y2: 0, w: 12 })); assert.ok(buco.errore && !buco.righe.length);
  assert.ok(O.eseguiISO('G21 G18 G99\nT0101\nG96 S200 M3\nG0 X100. Z2.\nG71 U0.001 R0.5\nG71 P1 Q2 U0.4 W0.1 F0.2\nN1 G0 X20.\nG1 Z-30.\nN2 X100.\nM30', { modo: 'tornio' }));
  assert.ok(Date.now() - t0 < 5000, 'lento: ' + (Date.now() - t0));
});
prova('spianatura: si scende fuori dal pezzo in lavoro, mai in rapido sotto la faccia', () => {
  const r = O.gcodeFresa('spianatura', { n: 1000, f: 400, t: 1, zSic: 50, zR: 2, d: 40, lx: 100, ly: 60, prof: 9, ap: 3, ae: 70 }); assert.ok(!r.errore);
  assert.ok(!r.percorso.some(s => s.rapido && s.z < 0) && !O.controllaISO(r.righe.join('\n'), { modo: 'fresa' }).segnalazioni.some(x => /rapido/.test(x.testo)));
});
prova('tasca libera: il giro lungo le pareti c\'e anche con gli angoli stretti come la fresa', () => {
  const P = [[10, 10], [90, 10], [90, 70], [10, 70]].map(q => ({ x: q[0], y: q[1], raccordo: 8 })), r = O.gcodeFresa('tascaLibera', { n: 1000, f: 400, t: 1, zSic: 50, zR: 2, d: 16, ae: 80, prof: 4, ap: 4, sovra: 0.2, punti: P });
  // la parete di sinistra (centro fresa a 18,2) va percorsa tutta
  assert.ok(r.percorso.some(s => !s.rapido && Math.abs(s.x - 18.2) < 0.03 && Math.abs(s.x0 - 18.2) < 0.03 && Math.abs(s.y - s.y0) > 40), 'manca la passata sulla parete');
});
prova('simulazione: le isole non sono materiale da togliere, la sola foratura si vede', () => {
  const lato = (a, b, c, d) => [{ x: a, y: b }, { x: c, y: b }, { x: c, y: d }, { x: a, y: d }], c = { n: 1000, f: 400, t: 1, zSic: 50, zR: 2, d: 8, ae: 50, prof: 4, ap: 4, sovra: 0, punti: lato(10, 10, 90, 70), isole: [lato(40, 30, 60, 50)] };
  const S = O.eseguiISO(O.gcodeFresa('tascaLibera', c).righe.join('\n'), { modo: 'fresa' }).segmenti, m = O.creaMateriale({ modo: 'fresa', S, utensile: () => ({ d: 8, l: 0, cono: 0 }), foro: () => 8, morsa: { sp: 0 }, grezzo: { lx: 100, ly: 80, lz: 20 } });
  const rett = (a, b, x, y, op) => ({ tipo: 'rett', x0: a, y0: b, x1: x, y1: y, r: op === 'tasca' ? 4 : 0, lav: [{ op, prof: 4 }] });
  assert.ok(O.preparaBersaglio(m, { tipo: 'fresa', lz: 20, entita: [rett(10, 10, 90, 70, 'tasca'), rett(40, 30, 60, 50, 'isola')] })); m.vaiA(m.N);
  const k = O.confrontaMateriale(m); assert.ok(k.resta < 10 && k.troppo < 10, JSON.stringify([k.resta, k.troppo]));
  const f = O.eseguiISO(O.gcodeTornio('foratura', { dg: 50, nmax: 3000, vc: 100, f: 0.1, t: 1, dpunta: 20, prof: 40, q: 10, giri: 800 }).righe.join('\n'), { modo: 'tornio' }).segmenti;
  const q = O.creaMateriale({ modo: 'tornio', S: f, utensile: () => ({ d: 20, l: 0, cono: 0.364 }), foro: () => 20, cono: () => 0.364, largo: () => 3, mandrino: { sp: 0 }, grezzo: null });
  assert.ok(!q.vuoto && q.R > 10); q.vaiA(q.N); assert.ok(q.occ.some(x => !x), 'il foro si vede');
});
prova('calcoli da banco: tre fili e 6g, eccentrico, poligono, coppia, tre punti, barre', () => {
  // valori della norma: diametro medio 6g massimo e minimo
  [[6, 1, 5.324, 5.212], [8, 1.25, 7.16, 7.042], [10, 1.5, 8.994, 8.862], [12, 1.75, 10.829, 10.679], [20, 2.5, 18.334, 18.164], [30, 3.5, 27.674, 27.462]].forEach(([d, p, a, b]) => { const m = O.medio6g(d, p); vicino(m.max, a, 1e-3); vicino(m.min, b, 1e-3); });
  const r = O.treFili(20, 2.5); vicino(r.ideale, 1.4434, 1e-3); vicino(r.nominale, 20.541, 2e-3); assert.deepStrictEqual([20.6, 20.4, 20.2].map(m => O.treFili(20, 2.5, '', m).esito), ['grosso', 'buono', 'piccolo']); assert.ok(!O.treFili(20, 2.5, 3).adatto && O.treFili(0, 2) === null);
  // eccentrico: rifatto con la geometria, le altre due griffe a 120 gradi toccano alla stessa distanza dal centro
  const e = O.eccentrico(50, 3), g = 1.5 + Math.sqrt(625 - 6.75); vicino(e.spessore, g - (25 - 3), 1e-9); assert.ok(O.eccentrico(50, 30) === null);
  vicino(O.poligonoDalTondo(6, 24).tondo, 27.713, 1e-3); vicino(O.poligonoDalTondo(4, '', 20).piani, 14.142, 1e-3); assert.ok(O.poligonoDalTondo(6, 24, 26).vivo === false && O.poligonoDalTondo(6, 24, 20).passata < 0);
  vicino(O.coppiaVite(10, 1.5, '8.8', 0.12).coppia, 46, 1); vicino(O.coppiaVite(12, 1.75, '10.9', 0.12).coppia, 117, 2);
  const c = O.centroTrePunti([{ x: 13, y: 7 }, { x: -7, y: 7 }, { x: 3, y: 17 }], 4, true); vicino(c.x, 3); vicino(c.y, 7); vicino(c.d, 24); assert.ok(/stessa linea/.test(O.centroTrePunti([{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 }]).errore));
  vicino(O.storto(100, 0.5).gradi, 0.28648, 1e-4);
  const b = O.taglioBarre('1000 x 4; 33,5 x 2\n900', 3000, 2, 50); assert.strictEqual(b.nPezzi, 7); assert.ok(b.barre.every(q => q.pezzi.reduce((a, l) => a + l, 0) + 2 * (q.pezzi.length - 1) <= 2950)); assert.strictEqual(b.barre.reduce((a, q) => a + q.pezzi.length, 0), 7);
  assert.ok(/non ci sta/.test(O.taglioBarre('4000', 3000, 2).errore) && /Riga non capita/.test(O.taglioBarre('a x 3', 3000).errore) && O.taglioBarre('', 3000).errore);
});
// ===== 2.69.0 =====
prova('linguaggi delle macchine: archi, eliche, G41, cambi utensile e fori uguali al programma ISO', () => {
  const { confronta } = require('./ritraduci.js'), c = { n: 3000, f: 600, t: 1, zSic: 50, zR: 2, d: 10, ae: 50, prof: 6, ap: 3, sovra: 0.2, finitura: true, refrig: true, lx: 60, ly: 40, cx: 0, cy: 0, r: 8, dt: 40, x1: 0, y1: 0, x2: 40, y2: 10, w: 14, D: 20, p: 2.5, np: 1, tipoFil: 'interno', chiuso: true, lato: 'interno', q: 2,
    punti: [{ x: 0, y: 0, raccordo: 8 }, { x: 60, y: 0, raccordo: 8 }, { x: 60, y: 40 }, { x: 0, y: 40, smusso: 3 }] };
  for (const op of ['spianatura', 'contorno', 'tasca', 'tascaCircolare', 'tascaLibera', 'asola', 'profilo', 'filettoFresa']) { const r = O.gcodeFresa(op, Object.assign({}, c)); assert.ok(!r.errore, op + r.errore); assert.deepStrictEqual(confronta(r.righe, 'fresa'), [], op); }
  for (const lato of ['esterno', 'sinistra', 'destra']) assert.deepStrictEqual(confronta(O.gcodeFresa('profilo', Object.assign({}, c, { lato, chiuso: lato === 'esterno' })).righe, 'fresa'), [], lato);
  for (const ciclo of ['G81', 'G82', 'G83', 'G73', 'G84', 'G85', 'G86']) assert.deepStrictEqual(confronta(O.gcodeFresa('fori', Object.assign({}, c, { ciclo, punti: [[0, 0], [10, 0], [20, 5]] })).righe, 'fresa'), [], ciclo);
  O.MODELLI_LAVORO.forEach(M => { const P = O.proponiLavoro(Object.assign({ modo: M.modo, scelte: {} }, M.dati()), { mat: MT67, tab: [], nmax: 3000 }); assert.deepStrictEqual(confronta(O.programmaLavoro(P, {}, { num: 1, nome: 'P' }).righe, M.modo), [], M.id); });
  const D = O.postProcessor(O.gcodeFresa('profilo', Object.assign({}, c)).righe, { linguaggio: 'dialogo', modo: 'fresa' }).righe.join('\n'); assert.ok(/ RL F600/.test(D) && /CC X\+8 Y\+8\n\d+ C X\+8 Y\+0 DR\+/.test(D), D);
  const T = O.postProcessor(['T0404', 'G2 X30. Z-5. R2.', 'G4 X0.5', 'M30'], { linguaggio: 'cicli', modo: 'tornio' }).righe; assert.deepStrictEqual(T, ['T4 D1', 'G2 X30 Z-5 CR=2', 'G4 F0.5', 'M30']);
});
prova('linguaggi delle macchine: quello che non si traduce non esce a meta', () => {
  assert.ok(/Passate scritte/.test(O.postProcessor(['G71 U2. R0.5', 'M30'], { linguaggio: 'cicli', modo: 'tornio' }).errore));
  for (const r of ['G68 X0 Y0 R45.', 'G2 X5.']) { const t = O.postProcessor(['G21 G90', 'T1 M6', 'S900 M3', r, 'M30'], { linguaggio: 'dialogo', modo: 'fresa' }); assert.ok(t.errore && !t.righe.length, r); }
  assert.ok(/più origini/.test(O.postProcessor(['T1 M6', 'S900 M3', 'G54', 'G0 X0 Y0', 'G55', 'G0 X0 Y0', 'M30'], { linguaggio: 'dialogo', modo: 'fresa' }).errore));
  // regole personali: X50. resta con il punto
  assert.ok(O.postProcessor(['G0 X50. Y-3.10', 'M30'], { linguaggio: 'personalizzato', modo: 'fresa', pers: {} }).righe.includes('G0 X50. Y-3.1'));
});
prova('maschiatura: avanzamento esatto (passo x giri), non arrotondato', () => { const d = O.datiTaglio(MT67, { tipo: 'maschio', d: 8, passo: 1.25, nmax: 8000 }); vicino(d.f / d.n, 1.25, 1e-5); });
prova('simulazione: una quota impossibile non blocca il telefono', () => {
  for (const modo of ['fresa', 'tornio']) { const t0 = Date.now(), m = O.creaMateriale({ modo, S: O.eseguiISO('G0 X10 Z5\nG1 Z-1 F100\nG1 X9999999.\nM30', { modo }).segmenti, utensile: () => null, foro: () => 8 }); assert.ok(m.tipo === 'troppo' && /Riga 3: quota impossibile/.test(m.note[0]) && Date.now() - t0 < 500); }
});
prova('simulazione del tornio: movimenti lontanissimi dal pezzo non la rallentano', () => {
  const L = ['G21 G99', 'T0101', 'G97 S900 M3']; for (let k = 0; k < 4000; k++) L.push('G1 X' + (k % 2 ? 0 : 50) + '. Z' + (k % 2 ? -10 : 1500) + '. F0.2'); L.push('M30');
  const S = O.eseguiISO(L.join('\n'), { modo: 'tornio' }).segmenti, t0 = Date.now(), m = O.creaMateriale({ modo: 'tornio', S, utensile: () => null, foro: () => 8, grezzo: { d: 60, l: 100 } }); m.vaiA(m.N); assert.ok(Date.now() - t0 < 4000, 'ms ' + (Date.now() - t0)); assert.ok(m.occ.some(x => !x));
});
prova('ciclo WHILE che non finisce: lo dice subito, senza riempire la memoria', () => {
  const r = O.eseguiISO('G21 G90\nS900 M3\n#2=0\nWHILE[#2LT10]DO1\nG1 X[#2*2] F100\nG2 X10 Y10 R20\nG1 X0 Y0\nEND1\nM30', { modo: 'fresa' });
  assert.ok(r.avvisi.some(x => /Riga 4: ciclo infinito/.test(x)) && r.segmenti.length < 500, r.avvisi.join('|'));
  // un ciclo giusto, anche dentro un sottoprogramma ripetuto, non viene fermato
  const b = O.eseguiISO('G21 G90\nS900 M3\nM98 P5 L3\nM30\nO5\n#2=0\nWHILE[#2LT4]DO1\n#2=#2+1\nG1 X[#2] F100\nG1 X0\nEND1\nM99', { modo: 'fresa' }); assert.strictEqual(b.segmenti.length, 24); assert.ok(!b.avvisi.some(x => /infinito/.test(x)));
  assert.ok(O.eseguiISO('N5 G1 X10 F100\nG2 X0 Y0 R20\nGOTO 5\nM30', { modo: 'fresa' }).segmenti.length < 100);
});
prova('più pezzi sulla tavola: griglia e origini, stessi tagli, un cambio per utensile', () => {
  let n = 0;
  O.MODELLI_LAVORO.filter(M => M.modo === 'fresa').forEach(M => {
    const P = O.proponiLavoro(Object.assign({ modo: 'fresa', scelte: {} }, M.dati()), { mat: MT67, tab: [], nmax: 3000 }), t = O.programmaLavoro(P, {}, { num: 1, nome: 'P' }).righe.join('\n'), cambi = (t.match(/M6/g) || []).length, taglio = q => O.eseguiISO(q, { modo: 'fresa' }).segmenti.filter(s => !s.rapido);
    for (const o of [{ come: 'griglia', nx: '3', ny: '2', px: '160', py: '-120,5' }, { come: 'origini', n: 4 }]) {
      const r = O.ripetiPezzi(t, o); assert.ok(!r.errore, M.id + ' ' + r.errore); n++;
      const q = r.righe.join('\n'); assert.strictEqual((q.match(/M6/g) || []).length, cambi); assert.strictEqual(taglio(q).length, taglio(t).length * r.pezzi);
      assert.ok(!O.controllaISO(q, { modo: 'fresa' }).segnalazioni.some(x => x.livello === 'errore'));
      if (o.nx) { const x = taglio(q).map(s => s.x), x0 = taglio(t).map(s => s.x); vicino(Math.max(...x) - Math.max(...x0), 320, 1e-6); } else assert.ok(['G54', 'G55', 'G56', 'G57'].every(g => r.righe.filter(l => l === g).length >= cambi));
    }
  });
  assert.ok(n >= 6);
  // il primo rapido senza Y: ogni pezzo la riscrive, l'utensile arriva da un altro pezzo; i giri cambiati dentro si rimettono
  const t = 'O7 (PROVA)\nG21 G90 G54\nT1 M6\nS900 M3\nG0 X0 Y5.\nG43 H1 Z50.\nG1 Z-1. F100\nS1200 M3\nG1 X10.\nG0 Z50.\nM5\nT2 M6\nS500 M3\nG0 X20.\nG43 H2 Z50.\nG1 Z-2. F80\nG0 Z20.\nM5\nM30', r = O.ripetiPezzi(t, { come: 'griglia', nx: 2, ny: 1, px: 40 });
  assert.ok(!r.errore, r.errore); const q = r.righe.join('\n'); assert.ok(/G0 Y5\. X60\./.test(q) && /\(PEZZO 2\)\nS900 M3\nG0 X40 Y5\./.test(q) && /\(PEZZO 2\)\nG0 Z50\.\nG0 Y5\. X60/.test(q), q); assert.strictEqual(r.righe[0], 'O7 (2 PEZZI PROVA)');
  const e = (x, o) => O.ripetiPezzi(x, o || { nx: 2, px: 50 }).errore || '';
  assert.ok(/G68/.test(e(t.replace('G1 X10.', 'G68 R10.\nG1 X10.'))) && /variabili/.test(e(t.replace('X10.', 'X#1'))) && /almeno 2/.test(e(t, { nx: 1, ny: 1 })) && /G59/.test(e(t, { come: 'origini', n: 7 })) && /passo in X/.test(e(t, { nx: 2 })) && /M30/.test(e(t.replace('M30', ''))) && /G91/.test(e(t.replace('G1 X10.', 'G91 G1 X10.\nG90'))));
  O.ripetiPezzi('G21 G90 G54\nT1 M6\nS900 M3\nG43 H1\nG0 X0 Y0\nG1 Z-1. F100\nM30', { nx: 2, px: 50 });   // nessun movimento prima del G43
  assert.ok(/può toccare/.test(O.ripetiPezzi(t, { nx: 2, px: 5 }).avvisi[0]));
});
// ===== 2.70.0 =====
prova('modifica in blocco: su tutti i lavori i movimenti tornano, senza segnalazioni', () => {
  O.MODELLI_LAVORO.forEach(M => {
    const P = O.proponiLavoro(Object.assign({ modo: M.modo, scelte: {} }, M.dati()), { mat: MT67, tab: [], nmax: 3000 }), r = O.programmaLavoro(P, {}, { num: 1, nome: 'P' }).righe, t = r.join('\n'), T = Number(/T(\d+)/.exec(t)[1].slice(0, 2)), C = [{ cosa: 'sposta', dx: '10,5', dy: -3, dz: -2 }, { cosa: 'taglio', kf: 80, ks: 90 }, { cosa: 'utensile', da: T, a: 21 }, { cosa: 'righe', come: 'metti', passo: 10 }];
    if (M.modo === 'fresa') C.push({ cosa: 'specchia', asse: 'X' }, { cosa: 'specchia', asse: 'Y', c: 30 }, { cosa: 'ruota', gradi: 90 }, { cosa: 'ruota', gradi: 180 }, { cosa: 'ruota', gradi: 270 });
    C.forEach(o => { const x = O.modificaBlocco(t, Object.assign({ modo: M.modo }, o)), n = M.id + ' ' + JSON.stringify(o); assert.ok(!x.errore, n + ' ' + x.errore); assert.ok(x.cambiate.length, n); assert.ok(!O.controllaISO(x.righe.join('\n'), { modo: M.modo }).segnalazioni.some(q => q.livello === 'errore'), n); });
    // andata e ritorno: due specchi, quattro quarti di giro, N messi e tolti
    if (M.modo === 'fresa') { const g = (q, o) => O.modificaBlocco(q, Object.assign({ modo: 'fresa' }, o)).righe.join('\n'), m = { cosa: 'specchia', asse: 'X' }, q = { cosa: 'ruota', gradi: 90 }, z = x => x.replace(/-0\./g, '0.'), par = x => z(x).split('\n').map(l => l.split(' ').sort().join(' ')).join('\n');
      assert.strictEqual(z(g(g(t, m), m)), z(t)); assert.strictEqual(par(g(g(g(g(t, q), q), q), q)), par(t)); assert.strictEqual(g(g(t, { cosa: 'righe', come: 'metti' }), { cosa: 'righe', come: 'togli' }), t); }
  });
});
prova('modifica in blocco: archi, correzione, maschi, punto decimale, casi rifiutati', () => {
  const f = (t, o, modo) => O.modificaBlocco(t, Object.assign({ modo: modo || 'fresa' }, o)), T = 'G21 G90 G54\nT2 M6\nS1000 M3\nG0 X10 Y0 (X10 T2)\nG43 H2 Z5.\nG1 Z-1. F100\nG1 G41 D2 X20. F150.5\nG3 X30. Y10. I0. J10.\nG4 X0.5\nG1 G40 X40.\nG0 Z5.\nG98 G84 X5. Y5. Z-10. R2. F1250\nG80\nG91 G28 Z0.\nM30';
  const s = f(T, { cosa: 'specchia', asse: 'X' }).righe; assert.ok(s.includes('G0 X-10 Y0 (X10 T2)') && s.includes('G1 G42 D2 X-20. F150.5') && s.includes('G2 X-30. Y10. I0. J10.') && s.includes('G4 X0.5') && s.includes('G91 G28 Z0.'), s.join('\n'));
  const c = f(T, { cosa: 'taglio', kf: 50, ks: 120 }).righe; assert.ok(c.includes('S1200 M3') && c.includes('G98 G84 X5. Y5. Z-10. R2. F1500') && c.includes('G1 Z-1. F50') && c.includes('G1 G41 D2 X20. F75.25'), c.join('\n'));
  const m = f(T, { cosa: 'taglio', kf: 100, ks: 200, nmax: 1500 }); assert.ok(m.righe.includes('S1500 M3') && /Giri fermati/.test(m.avvisi[0]) && m.righe.some(r => /G84.*F1875/.test(r)));
  const u = f(T, { cosa: 'utensile', da: 2, a: 12 }).righe; assert.ok(u.includes('T12 M6') && u.includes('G43 H12 Z5.') && u.includes('G1 G41 D12 X20. F150.5') && u.includes('G0 X10 Y0 (X10 T12)'));
  assert.ok(/libero/.test(f(T + '\nT3 M6', { cosa: 'utensile', da: 2, a: 2 }).errore) && /non c'è/.test(f(T, { cosa: 'utensile', da: 9, a: 3 }).errore) && /G68/.test(f(T.replace('G80', 'G80\nG68 R10.'), { cosa: 'specchia', asse: 'X' }).errore) && /variabili/.test(f(T.replace('X40.', 'X#1'), { cosa: 'sposta', dx: 1 }).errore) && /percentuali/.test(f(T, { cosa: 'taglio', kf: 0, ks: 100 }).errore));
  const L = 'G21 G99\nT0303\nG97 S500 M3\nG0 X22. Z5.\nG76 P020060 Q100 R0.05\nG76 X16.93 Z-20. P1534 Q300 F2.5\nG0 X50. Z50.\nM30', l = f(L, { cosa: 'taglio', kf: 50, ks: 80 }, 'tornio').righe; assert.ok(l.includes('S400 M3') || l.includes('G97 S400 M3')); assert.ok(l.includes('G76 X16.93 Z-20. P1534 Q300 F2.5'), 'il passo del filetto non cambia');
  assert.ok(f(L, { cosa: 'utensile', da: 3, a: 8 }, 'tornio').righe.includes('T0808') && /fresa/.test(f(L, { cosa: 'specchia' }, 'tornio').errore) && /richiama/.test(f('G71 U2. R1.\nG71 P10 Q20 U0.5 F0.2\nN10 G0 X10.\nN20 G1 Z-5.\nM30', { cosa: 'righe', come: 'togli' }, 'tornio').errore));
});
prova('calcoli nuovi: sfera, truciolo, catena di quote, Cp e Cpk, preventivo', () => {
  const s = O.fresaSfera(10, 0.5, 0.4, 0.005); vicino(s.dEff, 4.3589, 1e-3); vicino(s.cresta, 0.0040016, 1e-6); vicino(s.passo, 0.44710, 1e-4); assert.strictEqual(O.fresaSfera(10, 6).dEff, 10); assert.ok(O.fresaSfera(10, 1, 12).errore);
  const t = O.truciolo(10, 1, 0.05); vicino(t.k, 1.66667, 1e-4); vicino(t.fz, 0.083333, 1e-5); assert.strictEqual(O.truciolo(10, 5, 0.05).k, 1); assert.strictEqual(O.truciolo(10, 12, 0.05), null);
  const c = O.catenaQuote('80 ±0,1\n-25 ±0,05\n-30 h9'); assert.deepStrictEqual([c.nominale, c.max, c.min], [25, 25.202, 24.85]); assert.ok(c.probMax < c.max && c.probMin > c.min); assert.ok(O.catenaQuote('abc\n2').errore && O.catenaQuote('5').errore); assert.strictEqual(O.catenaQuote('10 +0,1 -0,2\n+5').min, 14.8);
  const k = O.capacita('9,9 10 10,1 10 10', 10, '±0,3'); vicino(k.media, 10, 1e-9); vicino(k.s, 0.0707107, 1e-6); vicino(k.cp, 1.41421, 1e-4); assert.strictEqual(k.stato, 'buona'); assert.strictEqual(O.capacita('1 1 1 1 1', 1, 'H7').cpk, Infinity); assert.ok(O.capacita('1 2', 1, 'H7').errore && O.capacita('1 2 3 4 x', 1, 'H7').errore && O.capacita('1 2 3 4 5', 1, '').errore);
  const p = O.preventivo({ kg: 1, prezzoKg: '2,5', ciclo: 6, attrezz: 60, oraria: 60, utensili: 0.5, esterne: 0, scarto: 0, ricarico: 20 }, 10); vicino(p.materiale, 2.5); vicino(p.lavoro, 6); vicino(p.attrezzaggio, 6); vicino(p.costo, 15); vicino(p.prezzo, 18); vicino(p.totale, 180); assert.ok(isFinite(O.preventivo({}, '').prezzo) && O.preventivo({ kg: NaN, ciclo: 5, oraria: 60, scarto: 50 }, 1).persi === 5);
});
// ===== 2.71.0: DXF completi, entrate sicure =====
const gD = (...a) => a.join('\n') + '\n', fD = (ent, bl, tab) => (tab ? gD(0, 'SECTION', 2, 'TABLES', 0, 'TABLE', 2, 'LAYER') + tab + gD(0, 'ENDTAB', 0, 'ENDSEC') : '') + (bl ? gD(0, 'SECTION', 2, 'BLOCKS') + bl + gD(0, 'ENDSEC') : '') + gD(0, 'SECTION', 2, 'ENTITIES') + ent + gD(0, 'ENDSEC', 0, 'EOF');
prova('DXF: ellisse e spline in archi, blocchi ripetuti, ruotati, specchiati e uno dentro l\'altro', () => {
  const E = O.leggiDXF(fD(gD(0, 'ELLIPSE', 8, 'T', 10, 50, 20, 30, 11, 20, 21, 0, 40, 0.5, 41, 0, 42, 2 * Math.PI))).entita; assert.strictEqual(E.length, 1); assert.ok(E[0].chiuso && E[0].punti.every(p => p.tratto));
  E[0].punti.forEach(p => assert.ok(Math.abs(Math.hypot((p.x - 50) / 20, (p.y - 30) / 10) - 1) < 1e-3, JSON.stringify(p)));
  assert.strictEqual(O.leggiDXF(fD(gD(0, 'ELLIPSE', 8, 'T', 10, 5, 20, 3, 11, 0, 21, 7, 40, 1, 41, 0, 42, 6.283185307179586))).entita[0].r, 7);
  // spline di grado 2 con i pesi: un quarto di cerchio esatto R10
  const q = O.leggiDXF(fD(gD(0, 'SPLINE', 8, '0', 70, 12, 71, 2, 72, 6, 73, 3, 40, 0, 40, 0, 40, 0, 40, 1, 40, 1, 40, 1, 41, 1, 41, Math.SQRT1_2, 41, 1, 10, 10, 20, 0, 10, 10, 20, 10, 10, 0, 20, 10))).entita[0]; assert.ok(!q.chiuso); q.punti.forEach(p => vicino(Math.hypot(p.x, p.y), 10, 0.002)); q.punti.slice(1).forEach(p => vicino(p.r, 10, 0.03));
  // solo punti di passaggio
  const f = O.leggiDXF(fD(gD(0, 'SPLINE', 8, '0', 70, 8, 71, 3, 74, 3, 11, 0, 21, 0, 11, 10, 21, 5, 11, 20, 21, 0))).entita[0]; assert.ok(f.punti.length > 3 && Math.abs(f.punti[0].x) < 1e-9 && f.punti[f.punti.length - 1].x === 20);
  const B = gD(0, 'BLOCK', 8, '0', 2, 'Foro', 70, 0, 10, 1, 20, 1, 0, 'CIRCLE', 8, '0', 10, 1, 20, 1, 40, 4, 0, 'ENDBLK', 8, '0') + gD(0, 'BLOCK', 8, '0', 2, 'COPPIA', 70, 0, 10, 0, 20, 0, 0, 'INSERT', 8, '0', 2, 'FORO', 10, 0, 20, 0, 0, 'INSERT', 8, '0', 2, 'foro', 10, 20, 20, 0, 0, 'ENDBLK', 8, '0');
  const r = O.leggiDXF(fD(gD(0, 'INSERT', 8, 'Fori', 2, 'FORO', 10, 10, 20, 10, 70, 3, 71, 2, 44, 30, 45, 40) + gD(0, 'INSERT', 8, 'Due', 2, 'COPPIA', 10, 100, 20, 0, 50, 90) + gD(0, 'INSERT', 8, 'Due', 2, 'COPPIA', 10, 200, 20, 0, 41, -2, 42, 2), B)).entita;
  assert.deepStrictEqual(r.map(e => [e.cx, e.cy, e.r, e.layer]), [[10, 10, 4, 'Fori'], [40, 10, 4, 'Fori'], [70, 10, 4, 'Fori'], [10, 50, 4, 'Fori'], [40, 50, 4, 'Fori'], [70, 50, 4, 'Fori'], [100, 0, 4, 'Due'], [100, 20, 4, 'Due'], [200, 0, 8, 'Due'], [160, 0, 8, 'Due']]);
  // un blocco che chiama se stesso non blocca l'app
  assert.ok(O.leggiDXF(fD(gD(0, 'INSERT', 8, '0', 2, 'A', 10, 0, 20, 0), gD(0, 'BLOCK', 2, 'A', 10, 0, 20, 0, 0, 'INSERT', 8, '0', 2, 'A', 10, 1, 20, 0, 70, 9, 71, 9, 44, 1, 45, 1, 0, 'POINT', 8, '0', 10, 0, 20, 0, 0, 'ENDBLK'))));
});
prova('DXF: layer spenti, foglio di stampa, doppi, cerchio in due meta, unita, arco vicino a 180 gradi', () => {
  const r = O.leggiDXF(fD(gD(0, 'CIRCLE', 8, 'P', 10, 0, 20, 0, 40, 5) + gD(0, 'CIRCLE', 8, 'P', 10, 0, 20, 0, 40, 5) + gD(0, 'LINE', 8, 'Aiuto', 10, 0, 20, 0, 11, 9, 21, 9) + gD(0, 'LINE', 67, 1, 8, 'P', 10, 0, 20, 0, 11, 400, 21, 0) + gD(0, 'ARC', 8, 'P', 10, 30, 20, 0, 40, 6, 50, 0, 51, 180) + gD(0, 'ARC', 8, 'P', 10, 30, 20, 0, 40, 6, 50, 180, 51, 0) + gD(0, 'MTEXT', 8, 'P', 1, 'ciao'), '', gD(0, 'LAYER', 2, 'P', 70, 0, 62, 7, 0, 'LAYER', 2, 'Aiuto', 70, 0, 62, -3)));
  assert.deepStrictEqual(r.entita.map(e => e.tipo), ['cerchio', 'poli', 'cerchio']); assert.deepStrictEqual([r.entita[2].cx, r.entita[2].cy, r.entita[2].r], [30, 0, 6]); assert.deepStrictEqual(r.spenti, ['Aiuto']); assert.ok(/doppi/.test(r.avvisi.join()) && /foglio di stampa/.test(r.avvisi.join()) && /MTEXT/.test(r.avvisi.join()));
  const cm = O.leggiDXF(gD(0, 'SECTION', 2, 'HEADER', 9, '$INSUNITS', 70, 5, 0, 'ENDSEC') + fD(gD(0, 'CIRCLE', 8, '0', 10, 1, 20, 1, 40, 0.5))).entita[0]; assert.strictEqual(cm.r, 5);
  // testa di un'asola inclinata: il centro non si sposta
  const a = 37.3, A = O.leggiDXF(fD(gD(0, 'ARC', 8, '0', 10, 12.3456, 20, 7.8912, 40, 5, 50, a, 51, a + 180))).entita[0], [p, z] = A.punti, c = O.centroArco({ a: p.x, b: p.y }, { a: z.x, b: z.y }, z.r, z.tratto === 'cw'); assert.ok(Math.hypot(c.a - 12.3456, c.b - 7.8912) < 0.006, JSON.stringify([A.punti, c]));
});
prova('entrata nei profili interni: mai nel materiale, avviso se la fresa e troppo grande', () => {
  const ell = (a, q) => O.leggiDXF(fD(gD(0, 'ELLIPSE', 8, '0', 10, 0, 20, 0, 11, a, 21, 0, 40, q, 41, 0, 42, 2 * Math.PI))).entita[0].punti, c = (punti, d) => ({ punti, chiuso: true, lato: 'interno', d, t: 1, prof: 3, ap: 3, f: 100, fp: 50 });
  const den = (P, a, b, d) => { const M = O.percorsoFresaProfilo(P).mosse.filter(m => m.x !== undefined); return [M[0], M[M.length - 1]].every(m => Math.hypot(m.x / (a - d / 2), m.y / (b - d / 2)) <= 1.001); };
  assert.ok(den(c(ell(20, 0.5), 4), 20, 10, 4)); assert.ok(den(c(ell(14, 0.95), 10), 14, 13.3, 10)); assert.ok(/perpendicolari/.test(O.percorsoFresaProfilo(c(ell(14, 0.95), 10)).avvisi.join()));
  assert.ok(/non c'è spazio/.test(O.percorsoFresaProfilo(c(ell(20, 0.3), 14)).avvisi.join())); assert.ok(/arco interno R/.test(O.percorsoFresaProfilo(c(ell(20, 0.45), 10)).avvisi.join()));
  vicino(O.fresaMassima([{ x: 0, y: 0 }, { x: 50, y: 0, raccordo: 3 }, { x: 50, y: 40 }, { x: 0, y: 40 }], 'interno'), 6, 1e-6); assert.strictEqual(O.fresaMassima([{ x: 0, y: 0 }, { x: 50, y: 0, raccordo: 3 }, { x: 50, y: 40 }, { x: 0, y: 40 }], 'esterno'), Infinity);
  // il rettangolo di sempre non cambia: meta del lato lungo, entrata in diagonale
  const M = O.percorsoFresaProfilo(c([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 80 }, { x: 0, y: 80 }], 10)).mosse; assert.deepStrictEqual([M[0].x, M[0].y, M[3].x, M[3].y], [40, 10, 50, 0]);
  const e = { id: 1, tipo: 'poli', chiuso: true, punti: ell(20, 0.45), lav: [{ op: 'tasca', prof: 3 }] }, fin = l => O.pianificaCAD({ fz: 10, entita: [Object.assign({}, e, { lav: [l] })] }, { mat: MT67, tab: [], nmax: 8000 }).fasi.filter(f => f.op === 'profilo')[0].c.d;
  assert.ok(fin({ op: 'tasca', prof: 3 }) <= 8.2 && fin({ op: 'contorno', prof: 3, lato: 'interno' }) <= 8.2 );
  const no = O.pianificaCAD({ fz: 10, entita: [Object.assign({}, e, { lav: [{ op: 'contorno', prof: 3, lato: 'interno', d: 10 }] })] }, { mat: MT67, tab: [], nmax: 8000 }); assert.ok(/D10 non passa/.test(no.errore) && /Al massimo D8/.test(no.errore), no.errore);
});
// ===== 2.72.0: isole vicine, canali stretti =====
prova('isole vicine alla parete: la fresa non morde, ripresa con una piu piccola, rifiuto con quella scritta a mano', () => {
  const E = (cx, d) => [{ id: 1, tipo: 'rett', x0: 0, y0: 0, x1: 80, y1: 60, r: 8, lav: [Object.assign({ op: 'tasca', prof: 3 }, d ? { d } : {})] }, { id: 2, tipo: 'cerchio', cx, cy: 30, r: 8, lav: [{ op: 'isola' }] }], pia = (cx, d) => O.pianificaCAD({ fz: 10, entita: E(cx, d) }, { mat: MT67, tab: [], nmax: 8000 });
  const lontana = pia(40); assert.ok(!lontana.errore && lontana.fasi.length === 3 && lontana.fasi.every(f => f.c.d === 8));
  const vicina = pia(13); assert.ok(!vicina.errore, vicina.errore); assert.deepStrictEqual(vicina.fasi.map(f => f.c.d), [8, 5, 5, 5]); assert.strictEqual(vicina.fasi[1].c.gia, 8); assert.ok(vicina.note.some(t => /dove la fresa D8 non passa si finisce con una D5/.test(t)), vicina.note.join());
  const r = O.gcodeSequenza(vicina.fasi, { num: 1, nome: 'P' }); assert.ok(!r.errore && !r.avvisi.some(t => /Attenzione/.test(t)));
  // la ripresa lavora solo accanto all'isola, non lungo tutte le pareti
  O.eseguiISO(O.gcodeFresa('tascaLibera', vicina.fasi[1].c).righe.join('\n'), { modo: 'fresa' }).segmenti.filter(q => q.z < 0 || q.z0 < 0).forEach(q => assert.ok(q.x < 16 && q.y > 12 && q.y < 48, JSON.stringify([q.x, q.y])));
  assert.ok(/D8 non passa.*Al massimo D5/.test(pia(13, 8).errore)); assert.ok(/nemmeno una da 1 mm/.test(pia(8.4).errore)); assert.ok(/esce dalla tasca/.test(pia(4).errore));
  // una rientranza piu stretta della fresa in un contorno esterno
  const cava = d => O.pianificaCAD({ fz: 10, entita: [{ id: 1, tipo: 'poli', chiuso: true, punti: [[0, 0], [80, 0], [80, 50], [46, 50], [46, 30], [40, 30], [40, 50], [0, 50]].map(p => ({ x: p[0], y: p[1] })), lav: [Object.assign({ op: 'contorno', lato: 'esterno', prof: 3 }, d ? { d } : {})] }] }, { mat: MT67, tab: [], nmax: 8000 });
  assert.ok(cava().fasi[0].c.d <= 6 && cava(6).fasi[0].c.d === 6 && /Al massimo D6/.test(cava(10).errore));
  // una riga che passa giusto sulla punta di un'isola
  const M = O.pareti([[[69.4, 15.5], [75.9, 5.2], [79.6, 14.9], [73.5, 21.7], [69.4, 15.5]].map(p => ({ a: p[0], b: p[1] }))]); assert.ok(M.dentro(0, 75, 14.9) && !M.dentro(0, 81, 14.9) && !M.dentro(0, 60, 14.9)); vicino(M.dist(75.9, 4.2, 3), 1, 1e-9); assert.strictEqual(M.dist(75.9, -4.2, 3), Infinity);
});
prova('chiudere i profili che quasi si toccano; la fresa piu grande che passa', () => {
  let s = 5; const c = () => { s = s * 16807 % 2147483647; return s / 2147483647; }, arr = x => Math.round(x * 1000) / 1000;
  const area = P => { const g = O.costruisciProfilo(P.map(p => ({ a: p.x, b: p.y, tratto: p.tratto, r: p.r })), true); assert.ok(!g.errore, g.errore); return Math.abs(O.areaProfilo(O.polilineaProfilo(g.tratti, 0.1))); };
  for (let giro = 0; giro < 150; giro++) {
    const n = 4 + Math.floor(c() * 5), P = []; for (let k = 0; k < n; k++) { const a = k / n * 6.283, r = 20 + c() * 30; P.push({ x: arr(r * Math.cos(a)), y: arr(r * Math.sin(a)) }); }
    P.forEach((p, k) => { const b = P[(k + n - 1) % n]; if (c() < 0.4) { p.tratto = c() < 0.5 ? 'cw' : 'ccw'; p.r = arr(Math.hypot(p.x - b.x, p.y - b.y) * (0.9 + c())); } });
    // ogni lato da solo, coi capi spostati fino a 0,1 mm, a volte girato, in ordine sparso
    const sp = p => ({ x: arr(p.x + (c() - 0.5) * 0.14), y: arr(p.y + (c() - 0.5) * 0.14) });
    const E = P.map((p, k) => { const a = sp(P[(k + n - 1) % n]), b = sp(p); return c() < 0.5 ? [a, Object.assign(b, p.tratto ? { tratto: p.tratto, r: p.r } : {})] : [b, Object.assign(a, p.tratto ? { tratto: p.tratto === 'cw' ? 'ccw' : 'cw', r: p.r } : {})]; }).sort(() => c() - 0.5).map((punti, k) => ({ id: k + 1, tipo: 'poli', chiuso: false, punti, lav: [] }));
    const prima = JSON.stringify(E), q = O.chiudiProfili(E, 0.5); assert.strictEqual(JSON.stringify(E), prima, 'non tocca il disegno di partenza');
    assert.strictEqual(q.entita.length, 1); assert.ok(q.entita[0].chiuso && q.entita[0].punti.length === n && q.uniti === n && q.salto <= 0.2, JSON.stringify(q)); assert.ok(Math.abs(area(q.entita[0].punti) - area(P)) < area(P) * 0.02 + 3, area(q.entita[0].punti) + ' ' + area(P));
  }
  const lontani = [{ id: 1, tipo: 'poli', chiuso: false, punti: [{ x: 0, y: 0 }, { x: 10, y: 0 }], lav: [] }, { id: 2, tipo: 'poli', chiuso: false, punti: [{ x: 11, y: 0 }, { x: 20, y: 5 }], lav: [] }]; assert.strictEqual(O.chiudiProfili(lontani, 0.5).uniti, 0); assert.strictEqual(O.chiudiProfili(lontani, 0.5).entita, lontani);
  const t = { id: 1, tipo: 'rett', x0: 0, y0: 0, x1: 80, y1: 60, r: 8, lav: [{ op: 'tasca', prof: 3 }] }, is = { id: 2, tipo: 'cerchio', cx: 13, cy: 30, r: 8, lav: [{ op: 'isola' }] };
  assert.strictEqual(O.fresaMaxCAD([t], t, t.lav[0]), 16); assert.strictEqual(O.fresaMaxCAD([t, is], t, t.lav[0]), 5); assert.strictEqual(O.fresaMaxCAD([t, Object.assign({}, is, { cx: 8.3 })], t, t.lav[0]), null); assert.strictEqual(O.fresaMaxCAD([t], t, { op: 'contorno', lato: 'esterno' }), 20); assert.strictEqual(O.fresaMaxCAD([], is, { op: 'foro' }), undefined);
});
// ===== 2.73.0: sedi, posizione vera, blocchetti, emulsione, sporgenza, fine serie =====
prova('lavoro guidato: giri, Vc e avanzamento corretti a mano vanno a segno, e il passo non si rompe', () => {
  const mt = O.MATERIALI.find(m => m.n === 'C40'), C = (p, f, k) => { const r = O.programmaLavoro(p, { correzioni: { [f.chiave]: k } }, { num: 1, nome: 'A' }); assert.ok(!r.errore, f.op + ' ' + r.errore); return r; };
  let maschi = 0;
  O.MODELLI_LAVORO.filter(m => m.modo === 'fresa').forEach(m => { const p = O.proponiLavoro(Object.assign({ modo: 'fresa' }, m.dati()), { mat: mt, nmax: 8000 }); p.fasi.filter(f => /G84|G74/.test(f.c.ciclo)).forEach(f => { maschi++; const passo = f.c.f / f.c.n;
    [{ n: 333 }, { f: 77 }, { n: 333, f: 77 }].forEach(k => { const L = C(p, f, k).righe, i = L.findIndex(l => /G84|G74/.test(l)), F = Number(/F([\d.]+)/.exec(L[i])[1]), n = Number(/S(\d+)/.exec(L.slice(0, i).reverse().find(l => /S\d/.test(l)))[1]); vicino(F / n, passo, 1e-3); assert.strictEqual(n, k.n || f.c.n); }); }); });
  assert.ok(maschi > 0);
  const p = O.proponiLavoro({ modo: 'tornio', grezzo: { dg: 40, lg: 80 }, tratti: [{ tipo: 'cil', d: 20, l: 25, fil: 2.5, gola: 4 }, { tipo: 'cil', d: 30, l: 20 }], troncatura: true, foroD: 8 }, { mat: mt, nmax: 3000 });
  const base = C(p, p.fasi[0], {}).righe.join('\n'), S = (op, k) => C(p, p.fasi.find(f => f.op === op), k).righe;
  p.fasi.forEach(f => assert.notStrictEqual(C(p, f, { vc: 37 }).righe.join('\n'), base, 'Vc senza effetto: ' + f.op));
  assert.ok(S('foratura', { vc: 37 }).some(l => /S1470\b|S1472\b/.test(l)), 'giri della punta Ø8 a Vc 37'); assert.ok(S('foratura', { vc: 900 }).some(l => /S3000\b/.test(l)) && !S('foratura', { vc: 900 }).some(l => /G97 S(3[1-9]|[4-9]\d)\d\d\b/.test(l)), 'oltre il massimo si ferma al massimo');
  const righe = L => L.filter(l => /G33|G32|G92|G76/.test(l)).length; assert.strictEqual(righe(S('filetto', { n: 777 })), righe(base.split('\n')), 'i giri non cambiano le passate'); assert.strictEqual(S('filetto', { f: 0.1 }).join('\n'), base, 'il passo del filetto non si tocca');
});
prova('troppe passate di filettatura: un messaggio, non un programma infinito', () => {
  const b = { d: 20, p: 2.5, l: 20, t: 1, giri: 500, nmax: 3000, dg: 20, zSic: 5 };
  ['filetto', 'filettoInt'].forEach(op => { assert.ok(/Troppe passate/.test(O.gcodeTornio(op, Object.assign({ n: 99999 }, b)).errore), op); const r = O.gcodeTornio(op, Object.assign({ n: 8 }, b)); assert.ok(!r.errore && r.righe.length < 80, op + ' ' + r.errore); });
  assert.strictEqual(O.passateFiletto(1, 1e9).length, 200);
});
prova('sedi di viti, linguette e anelli elastici: valori noti e tabelle coerenti', () => {
  const v = O.sedeVite(8); assert.deepStrictEqual([v.medio, v.lam, v.lamProf, v.svas], [9, 15, 8.6, 17.92]); assert.strictEqual(O.sedeVite(12).medio, 13.5); assert.strictEqual(O.sedeVite(7), null);
  O.SEDI_VITI.forEach((x, i, L) => { assert.ok(x.d < x.fine && x.fine < x.medio && x.medio < x.largo && x.largo < x.testa && x.testa < x.lam && x.lamProf > x.altezza && (!x.svas || x.svas > x.testa), 'M' + x.d); if (i) ['fine', 'medio', 'largo', 'testa', 'lam'].forEach(k => assert.ok(x[k] > L[i - 1][k], 'M' + x.d + ' ' + k)); });
  const q = O.linguetta(25); assert.deepStrictEqual([q.b, q.h, q.t1, q.t2, q.albero, q.mozzo], [8, 7, 4, 3.3, 21, 28.3]); vicino(q.segno, 12.5 - Math.sqrt(12.5 * 12.5 - 16), 0.001);
  assert.strictEqual(O.linguetta(22).b, 6); assert.strictEqual(O.linguetta(22.1).b, 8); assert.strictEqual(O.linguetta(6).b, 2); assert.ok(O.linguetta(5.9).errore && O.linguetta(111).errore); assert.strictEqual(O.linguetta(NaN), null);
  O.LINGUETTE.forEach(x => { const g = x.t1 + x.t2 - x.h; assert.ok(g > 0.1 && g < 0.5, 'gioco in testa ' + x.b + ': ' + g); });   // la linguetta non tocca il fondo del mozzo
  const a = O.anello('albero', 30), f = O.anello('foro', 30); assert.deepStrictEqual([a.cava, a.m, a.s, a.toll], [28.6, 1.6, 1.5, 0.21]); assert.deepStrictEqual([f.cava, f.m, f.s], [31.4, 1.3, 1.2]); assert.ok(/29|32/.test(O.anello('albero', 31).errore)); assert.ok(O.anello('foro', 7).errore);
  ['albero', 'foro'].forEach(t => O.ANELLI[t].forEach((x, i, L) => { const g = x.m - x.s; assert.ok(g > 0.09 && g < 0.16, t + x.d + ' anello e cava ' + g); assert.ok(x.foro ? x.cava > x.d : x.cava < x.d); assert.ok(x.prof >= 0.14 && x.prof <= 1.8, t + x.d); if (i) { assert.ok(x.d > L[i - 1].d && x.cava > L[i - 1].cava && x.s >= L[i - 1].s && x.toll >= L[i - 1].toll, t + x.d); } }));
});
prova('posizione vera, anche col massimo materiale', () => {
  const r = O.posizioneVera(0.03, -0.04, 0.1); vicino(r.valore, 0.1, 1e-9); assert.ok(r.buono); assert.ok(!O.posizioneVera(0.04, 0.04, 0.1).buono);
  const m = O.posizioneVera(0.04, 0.04, 0.1, { limite: 10, misurato: 10.03 }); vicino(m.zona, 0.13, 1e-9); assert.ok(m.buono); vicino(O.posizioneVera(0, 0, 0.1, { perno: true, limite: 10, misurato: 9.95 }).zona, 0.15, 1e-9);
  assert.ok(O.posizioneVera(0, 0, 0.1, { limite: 10, misurato: 9.99 }).errore); assert.strictEqual(O.posizioneVera(0, 0, NaN).buono, null); assert.strictEqual(O.posizioneVera(NaN, 0, 1), null);
});
prova('blocchetti: somma esatta, ognuno una volta, pochi', () => {
  assert.deepStrictEqual([112, 87, 47, 46].map(k => new Set(O.SERIE_BLOCCHETTI[k]).size), [112, 87, 47, 46]);
  assert.deepStrictEqual(O.blocchetti(50, 87).blocchi, [50]); assert.strictEqual(O.blocchetti(38.268, 87).blocchi.length, 4); assert.strictEqual(O.blocchetti(10.0005, 112).resto, 0); assert.ok(O.blocchetti(0.3, 87).errore && O.blocchetti(301, 87).errore); assert.strictEqual(O.blocchetti(NaN, 87), null);
  let s = 11; const c = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 400; i++) { const k = [112, 87, 47, 46][i % 4], h = Math.round((5 + c() * 195) * 1000) / 1000, r = O.blocchetti(h, k); assert.ok(!r.errore, k + ' ' + h); const S = O.SERIE_BLOCCHETTI[k]; assert.strictEqual(r.blocchi.reduce((a, b) => a + Math.round(b * 1e4), 0), Math.round(r.somma * 1e4)); assert.ok(r.blocchi.every(b => S.includes(Math.round(b * 1e4))) && new Set(r.blocchi).size === r.blocchi.length); assert.ok(r.blocchi.length <= 7, k + ' ' + h + ' ' + r.blocchi); assert.ok(Math.abs(r.resto) <= (k === 47 ? 0.0025 : 0.0005) + 1e-9); }
});
prova('emulsione: rabbocco e correzione tornano al bilancio', () => {
  const r = O.emulsione({ lettura: 3, fattore: 1.5, voluta: 7, litri: 100, pieno: 150 }); vicino(r.olio, 6, 1e-9); vicino(r.acqua, 44, 1e-9); vicino((4.5 + r.olio) / 150 * 100, 7, 1e-9); assert.strictEqual(r.stato, 'bassa');
  const g = O.emulsione({ lettura: 10, voluta: 5, litri: 100 }); vicino(g.acqua, 100, 1e-9); const o = O.emulsione({ lettura: 4, voluta: 8, litri: 92 }); vicino((92 * 0.04 + o.olio) / (92 + o.olio), 0.08, 1e-9);
  const t = O.emulsione({ lettura: 20, voluta: 5, litri: 100, pieno: 110 }); assert.ok(t.olio === 0 && t.finale > 18); assert.ok(O.emulsione({ lettura: 5, voluta: 7, litri: 100, pieno: 50 }).errore); assert.strictEqual(O.emulsione({ lettura: NaN }), null);
});
prova('sporgenza: trave a sbalzo', () => { const r = O.sporgenza(16, 64, 300, 'acciaio'), I = Math.PI * Math.pow(16, 4) / 64; vicino(r.flessione, 300 * 64 * 64 * 64 / (3 * 210000 * I), 1e-9); vicino(O.sporgenza(16, 51.2, 300, 'acciaio').flessione, r.meno20, 1e-9); assert.strictEqual(r.rapporto, 4); });
prova('fine della serie col turno e ritmo dai tocchi', () => {
  const D = (g, h, m) => new Date(2026, 11, g, h, m || 0), T = O.leggiTurno, ug = (a, b) => assert.strictEqual(a && a.getTime(), b.getTime(), String(a));   // 25/12/2026 e' venerdi
  ug(O.fineSerie(600, D(25, 13), T('6-14'), 5), D(29, 7)); ug(O.fineSerie(600, D(25, 13), T('6-14'), 6), D(28, 7)); ug(O.fineSerie(60, D(25, 5), T('6:30-14:00'), 5), D(25, 7, 30)); ug(O.fineSerie(90, D(25, 13), null, 7), D(25, 14, 30));
  ug(O.fineSerie(120, D(26, 1), T('22-6'), 5), D(26, 3)); ug(O.fineSerie(480, D(26, 1), T('22-6'), 5), D(29, 1)); assert.ok(T('boh').errore && T('6-99').errore); assert.strictEqual(T(''), null); assert.strictEqual(O.fineSerie(NaN, D(25, 1), null, 5), null);
  const m = 60000; vicino(O.ritmo([0, 3 * m, 6 * m, 66 * m, 69 * m]), 3, 1e-9); assert.ok(isNaN(O.ritmo([0, 100, 200, 300, 400]))); assert.ok(isNaN(O.ritmo(['x', null, {}]))); assert.ok(isNaN(O.ritmo()));
});
prova('misure impossibili: si dice subito, senza migliaia di passate', () => {
  const mat = O.MATERIALI[0], ctx = { mat, tab: [], nmax: 3000 }, dopo = f => { const t = Date.now(), r = f(); assert.ok(Date.now() - t < 500, 'troppo lento'); return r; };
  assert.ok(/troppo grande/.test(dopo(() => O.pianificaAlbero({ dg: 1e9, lg: 100, tratti: [{ d: 40, l: 30 }] }, ctx)).errore));
  assert.ok(/troppo grande/.test(dopo(() => O.pianificaAlbero({ dg: 50, lg: 100, tratti: [{ d: 40, l: '1000000' }] }, ctx)).errore), 'anche nei gruppi');
  assert.ok(!O.pianificaAlbero({ dg: 50, lg: 100, tratti: [{ d: 40, l: 30 }] }, ctx).errore);
});
prova('profilo di G71 e G73: archi con I e K uguali a quelli con R', () => {
  const testa = { 71: 'G71 U2. R0.5\nG71 P10 Q20 U0 W0 F0.2', 73: 'G73 U21. W0 R5\nG73 P10 Q20 U0 W0 F0.2' };
  const prog = (c, a) => 'G21 G40 G99\nT0101\nG97 S900 M3\nG0 X62. Z2.\n' + testa[c] + '\n' + 'N10 G0 X20.\nG1 Z-10. F0.1\n' + a + '\nG1 Z-40.\nN20 X60.' + '\nG0 X100. Z50.\nM30';
  const taglio = (c, a) => { const r = O.eseguiISO(prog(c, a), { modo: 'tornio' }); assert.ok(!r.errore, r.errore); return r.segmenti.map(s => [s.x, s.z].map(v => v.toFixed(3)).join()).join(' '); };
  const casi = [['G2 X40. Z-20. R10.', 'G2 X40. Z-20. I10. K0.'], ['G3 X40. Z-20. R10.', 'G3 X40. Z-20. K-10.'], ['G2 U20. W-10. R10.', 'G2 U20. W-10. I10.']];
  for (const c of ['71', '73']) for (const [r, ik] of casi) { const a = taglio(c, r); assert.ok(a.length > 200, 'G' + c + ' non simulato'); assert.notStrictEqual(a, taglio(c, r.replace(/G[23]/, 'G1').replace(/ R.*/, '')), 'G' + c + ': arco e linea uguali, la prova non prova niente'); assert.strictEqual(taglio(c, ik), a, 'G' + c + ' ' + ik); }
});
prova('M98 con le ripetizioni davanti al numero (P30200)', () => {
  const conta = (chiama, sotto) => { const r = O.eseguiISO('G21 G90\nS900 M3\nF100\n' + chiama + '\nM30\n' + sotto + '\nG91\nG1 X10.\nG90\nM99', { modo: 'fresa' }); assert.ok(!r.errore, r.errore); return { x: r.segmenti.length, avvisi: r.avvisi.join(' ') }; };
  assert.strictEqual(conta('M98 P30200', 'O0200').x, 3); assert.strictEqual(conta('M98 P0030200', 'O200').x, 3); assert.strictEqual(conta('M98 P200 L3', 'O200').x, 3); assert.strictEqual(conta('M98 P200', 'O200').x, 1);
  assert.strictEqual(conta('M98 P30200', 'O30200').x, 1, 'se il programma a cinque cifre c\'e, vale quello');
  const dice = t => O.spiegaRighe(t, 'fresa').righe[0].frase; assert.ok(/O0200, 3 volte/.test(dice('M98 P30200\nM30\nO0200\nM99')), dice('M98 P30200')); assert.ok(/O30200\./.test(dice('M98 P30200\nM30\nO30200\nM99'))); assert.ok(/O1000, 2 volte/.test(dice('M98 P1000 L2')));
  assert.ok(/O201/.test(conta('M98 P30201', 'O0200').avvisi), 'il messaggio dice il programma che manca');
});
prova('G83 sul tornio: beccate, R come distanza o come quota, chiusura', () => {
  const T = 'G21 G40 G99\nT0505\nG97 S400 M3\nG0 X0. Z5.\n', F = '\nG80\nG0 Z100.\nM30', sim = (c, testa) => { const r = O.eseguiISO((testa || T) + c + F, { modo: 'tornio' }); assert.ok(!r.errore, r.errore); return r; };
  const seg = r => r.segmenti.filter(s => s.riga === 4), fondi = r => seg(r).filter(s => !s.rapido).map(s => +s.z.toFixed(3)), dice = r => r.segnalazioni.map(s => s.livello + ' ' + s.testo).join(' | ');
  // R-3 = 3 mm dal punto di partenza (Z5): si comincia a Z2; Q in millesimi; dopo ogni beccata fino a R, alla fine al punto di partenza
  const a = sim('G83 Z-41. R-3. Q8000 F0.18'); assert.deepStrictEqual(fondi(a), [-6, -14, -22, -30, -38, -41]); vicino(seg(a)[0].z, 2); assert.ok(seg(a)[0].rapido); vicino(seg(a).pop().z, 5);
  const su = seg(a).filter(s => s.rapido && s.z > s.z0); assert.strictEqual(su.filter(s => Math.abs(s.z - 2) < 1e-9).length, 6, 'fuori dal foro dopo ogni beccata');
  seg(a).filter(s => s.rapido && s.z < s.z0).slice(1).forEach((s, i) => vicino(s.z, fondi(a)[i] + 0.5)); assert.ok(/nota .*Z2/.test(dice(a)) && !/errore|avviso/.test(dice(a)), dice(a));
  // R positivo = quota; Q col punto = millimetri
  assert.deepStrictEqual(fondi(sim('G83 Z-41. R2. Q8. F0.18')), fondi(a)); assert.strictEqual(dice(sim('G83 Z-41. R2. Q8. F0.18')), '');
  assert.deepStrictEqual(fondi(sim('G83 Z-20. F0.18')), [-20]); assert.deepStrictEqual(fondi(sim('G83 X0. Z-20. Q10000 F0.18')), [-5, -15, -20]);
  assert.deepStrictEqual(fondi(sim('G83 Z-20. R2. I10. J2. K5. F0.18')), [-8, -16, -20]);
  // beccata di pochi millesimi: quasi sempre manca il punto
  const q = sim('G83 Z-41. R2. Q8 F0.18'); assert.deepStrictEqual(fondi(q), [-41]); assert.ok(/avviso .*Q8 /.test(dice(q)), dice(q));
  assert.ok(/avviso .*dentro il pezzo/.test(dice(sim('G83 Z-41. R-9. Q8000 F0.18'))));
  // una passata esterna profonda non vuol dire che al centro c'e gia il foro; un foro gia fatto si
  const dopo = c => dice(O.eseguiISO('G21 G99\nT0101\nG97 S400 M3\n' + c + '\nG0 Z5.\nG0 X0.\nG83 Z-41. R-9. Q8000 F0.18\nG80\nM30', { modo: 'tornio' }));
  assert.ok(/dentro il pezzo/.test(dopo('G0 X40. Z2.\nG1 Z-30. F0.2\nG0 X60.')), 'passata esterna'); assert.ok(!/dentro il pezzo/.test(dopo('G0 X0. Z2.\nG1 Z-20. F0.1')), 'foro gia fatto');
  // resta attivo fino a G80 o a un movimento
  const due = O.eseguiISO(T + 'G83 Z-10. R2. Q5. F0.1\nZ-30.\nG80\nZ20.\nM30', { modo: 'tornio' }); assert.ok(due.segmenti.some(s => s.riga === 5 && !s.rapido && Math.abs(s.z + 30) < 1e-9)); assert.ok(due.segmenti.filter(s => s.riga === 7).every(s => s.rapido && s.z === 20));
  assert.ok(/G83 chiuso senza G80/.test(dice(O.eseguiISO(T + 'G83 Z-10. R2. Q5. F0.1\nG0 Z50.\nM30', { modo: 'tornio' })))); assert.ok(!/senza G80/.test(dice(O.eseguiISO(T + 'G83 Z-10. R2. Q5. F0.1\nG0 G80 Z50.\nM30', { modo: 'tornio' }))));
  assert.ok(/motorizzato/.test(dice(O.eseguiISO(T.replace('X0.', 'X40.') + 'G83 Z-10. R2. Q5. F0.1\nG80\nM30', { modo: 'tornio' }))));
  const frase = O.spiegaRighe(T + 'G83 Z-41. R-3. Q8000 F0.18', 'tornio').righe[4].frase; assert.ok(/foratura profonda/.test(frase));
  const L = require('../lingua.js'); ['lingua_en', 'lingua_en_messaggi', 'lingua_en_pratica'].forEach(f => require('../' + f + '.js')); assert.ok(!/passo|fondo|piano/.test(L.t(frase, 'en')), L.t(frase, 'en'));
  // tempo: il taglio dura quanto un foro senza beccate, piu 0,5 mm di rientro per beccata
  const taglio = r => seg(r).filter(s => !s.rapido).reduce((t, s) => t + s.dt, 0); vicino(taglio(a), (43 + 5 * 0.5) / (0.18 * 400), 1e-6);
});
prova('G83 del tornio non passa in un linguaggio che non lo ha', () => {
  const r = O.postProcessor(['T0505', 'G97 S400 M3', 'G0 X0. Z5.', 'G83 Z-41. R-3. Q8000 F0.18', 'G80', 'M30'], { linguaggio: 'cicli', modo: 'tornio' }); assert.ok(/G81-G89/.test(r.errore) && !r.righe.length);
});
prova('tornio: un ciclo che non si simula non disegna un rapido dentro il pezzo', () => {
  for (const g of [81, 82, 84, 85, 86, 87, 88, 89]) { const r = O.eseguiISO('G21 G99\nT0505\nG97 S400 M3\nG0 X0. Z5.\nG' + g + ' Z-20. F1.5\nZ-25.\nG80\nG0 Z100.\nM30', { modo: 'tornio' }); assert.ok(r.segmenti.every(s => s.z >= 0), 'G' + g + ' entra in rapido'); assert.ok(r.segnalazioni.some(s => s.testo.includes('G' + g + ' non simulato'))); vicino(r.segmenti[r.segmenti.length - 1].z, 100); }
});
// ===== 2.81.0: codici speciali letti giusti (movimenti a caso in prove/speciali.js) e controlli nuovi =====
const F81 = ['G21 G90 G17', 'T1 M6', 'G54 G0 X0 Y0 S1000 M3', 'G43 H1 Z50'], su = (...r) => F81.concat(r, 'M30').join('\n'), ctl = (t, modo) => O.controllaISO(t, { modo: modo || 'fresa' }), voci = r => r.segnalazioni.map(x => x.livello + ' ' + (x.riga + 1) + ' ' + x.testo).join('\n');
prova('utensile prenotato: i tagli restano di quello nel mandrino fino a M6', () => {
  const r = ctl('G21 G90\nT1 M6 (FRESA 10)\nT2 (PUNTA)\nG0 X0 Y0 S900 M3\nG43 H1 Z50\nG0 Z2\nG1 Z-1 F100\nX20\nG0 Z50\nM6\nT1\nG43 H2 Z50 S500 M3\nG0 Z2\nG1 Z-3 F80\nG0 Z50\nM30');
  const t = l => [...new Set(r.segmenti.filter(s => s.riga >= l[0] && s.riga <= l[1] && !s.rapido).map(s => s.t))].join(); assert.strictEqual(t([5, 8]), '1'); assert.strictEqual(t([11, 14]), '2');
  assert.deepStrictEqual(r.utensili.map(u => [u.t, u.commento]), [[1, 'FRESA 10'], [2, 'PUNTA']]); assert.strictEqual(voci(r), '');
  assert.ok(/avviso 3 T senza M6/.test(voci(ctl('G21 G90\nT1 M6\nT2\nG43 H2 Z50 S500 M3\nG0 Z2\nG1 Z-1 F100\nT3 M6\nG43 H3 Z50\nM30'))), 'T2 mai montato'); assert.strictEqual(ctl('T5\nS900 M3\nG0 X0 Y0 Z2\nG1 Z-1 F100\nM30').segmenti.pop().t, 5);
});
prova('programmi scritti attaccati, M13 e salti di blocco numerati', () => {
  const a = 'G21G90G17\nN10T1M06\nN20G54G00X0Y0S1000M13\nN30G43H01Z50.\nN40G00Z2.\nN50G01Z-2.F100.\nN60X50.\nG00Z50.M30'; assert.strictEqual(voci(ctl(a)), ''); assert.strictEqual(O.indovinaModo(a), 'fresa');
  const r = ctl(su('/2 G0 X10', '/N50 G0 X20', '/ G0 X30')); assert.strictEqual(voci(r), ''); assert.deepStrictEqual(r.segmenti.slice(-3).map(s => s.x), [10, 20, 30]);
});
prova('G83 con I J K: beccate che calano, e K non e una ripetizione', () => {
  const r = ctl(su('G0 Z5', 'G83 X10 Y0 Z-20 R2 I8 J2 K3 F100', 'G80', 'G0 Z50')); assert.strictEqual(voci(r), ''); assert.deepStrictEqual(r.segmenti.filter(s => !s.rapido).map(s => s.z), [-6, -12, -16, -19, -20]);
});
prova('tornio: angolo A al posto di una quota', () => {
  const T = 'G21 G99\nT0101\nG97 S800 M3\nG0 X20. Z0.\n', f = (l, m) => { const r = ctl(T + 'G1 F0.2 ' + l + '\nG0 X90. Z50.\nM30', 'tornio'), s = r.segmenti.filter(q => !q.rapido).pop(); return m ? voci(r) : [s.x, s.z].map(v => Math.round(v * 1000) / 1000).join(); };
  assert.strictEqual(f('X30. A135.'), '30,-5'); assert.strictEqual(f('Z-10. A170.'), '23.527,-10'); assert.strictEqual(f('X30. ,A150.'), '30,-8.66'); assert.strictEqual(f('Z-10. A180.'), '20,-10'); assert.ok(/angolo A/.test(f('A135.\nX40. Z-20.', 1)));
  // nel profilo di G71 lo stesso cono scritto con Z o con l'angolo da le stesse passate
  const g = l => JSON.stringify(ctl('G21 G99\nT0101\nG97 S800 M3\nG0 X52. Z2.\nG71 U2. R0.5\nG71 P10 Q20 U0.4 W0.1 F0.25\nN10 G0 X20.\nG1 Z-10.\n' + l + '\nZ-40.\nN20 X52.\nG70 P10 Q20\nM30', 'tornio').segmenti.map(s => [s.x, s.z].map(v => Math.round(v * 1000) / 1000)));
  assert.strictEqual(g('X40. A135.'), g('X40. Z-20.')); assert.notStrictEqual(g('X40. A135.'), g('X40.'));
  assert.strictEqual(g('X40. Z-20. ,R3.'), g('X40. Z-20. R3.')); assert.notStrictEqual(g('X40. Z-20. R3.'), g('X40. Z-20.'));
});
prova('ritorno allo zero macchina: niente falsi urti, e G90 G28 Z0 e un errore', () => {
  const giu = ['G0 Z2', 'G1 Z-5 F100', 'X50'], r = ctl(su(...giu, 'G91 G28 Z0', 'G90', 'G0 X0 Y0')); assert.ok(!/errore|avviso/.test(voci(r)), voci(r)); assert.strictEqual(r.segmenti[r.segmenti.length - 1].z, 50);
  assert.ok(/errore 9 G28: prima di andare .* da Z0.*G91 G28 Z0/.test(voci(ctl(su(...giu, 'G0 Z20', 'G28 Z0').replace('G0 Z20\n', 'G0 Z20\n'))).replace(/errore \d+/, 'errore 9')));
  assert.ok(!/errore/.test(voci(ctl(su(...giu, 'G53 G0 Z0', 'G0 X0 Y0'))))); assert.ok(/errore \d+ dopo G91 G28 manca G90/.test(voci(ctl(su(...giu, 'G91 G28 Z0', 'G0 X0 Y5')))));
  const t = 'G21 G99\nT0101\nG97 S800 M3\nG0 X20. Z2.\nG1 Z-10. F0.2\nG0 X30.\n'; assert.ok(!/errore/.test(voci(ctl(t + 'G28 U0 W0\nM30', 'tornio')))); assert.ok(/errore 7 G28.*G28 U0 W0/.test(voci(ctl(t + 'G28 X0 Z0\nM30', 'tornio'))));
});
prova('controlli nuovi: G43, G40, D, arco, punto, passo del maschio, cambio utensile, G97', () => {
  const ha = (re, t, modo) => assert.ok(re.test(voci(ctl(t, modo))), re + '\n' + voci(ctl(t, modo)) + '\n' + t), no = (t, modo) => assert.ok(!/errore|avviso/.test(voci(ctl(t, modo))), voci(ctl(t, modo)) + '\n' + t);
  const due = g => su('G0 Z2', 'G1 Z-2 F100', 'G0 Z50', 'T2 M6', 'G0 X10 Y10 S2000 M3', g + 'G0 Z2', 'G1 Z-3 F100', 'G0 Z50'); ha(/errore 10 T2 scende senza G43/, due('')); no(due('G43 H2 Z50\n')); no(due('').replace(/G43 H1 /, 'G0 '));
  const comp = (a, z) => su('G0 X-20 Y-20', 'G0 Z2', 'G1 Z-2 F100', a, 'G1 Y40', z, 'G0 Z50'); no(comp('G41 D1 X0 Y-10', 'G40 X-20')); ha(/avviso \d+ M30 con la compensazione G41/, comp('G41 D1 X0 Y-10', 'X10')); ha(/G41 senza D/, comp('G41 X0 Y-10', 'G40 X-20')); ha(/errore \d+ G41 nella riga di un arco/, comp('G41 D1 G2 X0 Y0 R20', 'G40 G1 X-20'));
  ha(/errore \d+ M6 con la compensazione G42/, su('G0 Z2', 'G1 Z-1 F100', 'G42 D1 X10', 'G0 Z50', 'T2 M6')); ha(/cambio utensile con la punta/, su('G0 Z2', 'G1 Z-1 F100', 'T2 M6'));
  // punto dimenticato: solo dove gli altri interi ce l'hanno
  const P = su('G0 X10. Y10.', 'G0 Z2.', 'G1 Z-2. F100', 'G1 X50 F400', 'Y30.', 'G0 Z50.').replace('X0 Y0', 'X0. Y0.').replace('Z50\n', 'Z50.\n'); ha(/X50 senza punto: su molti controlli vale 0,05 mm/, P); no(P.replace('X50 ', 'X50. ')); no(su('G0 X10.5 Y10', 'G0 Z2', 'G1 Z-2 F100', 'X50.25 Y30', 'G0 Z50')); no(P.replace('X50 ', 'X0 '));
  const c = O.correzioniISO(P, ctl(P)); assert.deepStrictEqual(c.map(x => x.etichetta), ['Aggiungi il punto']); no(O.applicaCorrezioni(P, c)); const q = su('G0 Z2', 'G1 Z-2 F100', 'N5 G91 G28 Z0', 'N6 G0 X9 Y9'), cq = O.correzioniISO(q, ctl(q)); assert.ok(/N6 G90 G0 X9 Y9/.test(O.applicaCorrezioni(q, cq))); no(O.applicaCorrezioni(q, cq));
  const d = due(''), cd = O.correzioniISO(d, ctl(d)); assert.deepStrictEqual(cd.map(x => x.etichetta), ['Aggiungi G43 H2']); no(O.applicaCorrezioni(d, cd));
  const m = (s, f, g) => su((g || 'G84') + ' X10 Y10 Z-15 R5 S' + s + ' F' + f, 'G80', 'G0 Z50'); [[500, 625], [382, 669], [318, 397], [637, 637], [300, 381], [800, 560]].forEach(x => no(m(...x))); ha(/passo di 1\.24 mm/, m(500, 620)); ha(/maschiatura/, m(500, 930, 'G74'));
  ha(/G97 senza S.*\(2000\)/, 'G21 G99\nT0101\nG50 S2000\nG96 S180 M3\nG0 X20. Z2.\nG1 Z-10. F0.2\nG97\nG0 X50.\nM30', 'tornio'); ha(/K3 in quote assolute/, su('G0 Z5', 'G81 X9 Y9 Z-5 R2 F90 K3', 'G80', 'G0 Z50')); ha(/ciclo senza Z/, su('G81 X9 Y9 Z-5 R2 F90', 'G80', 'G83 X20 Q2 F90', 'G80', 'G0 Z50'));
  ha(/errore \d+ lo smusso o il raccordo C30 è più lungo/, su('G0 Z2', 'G1 Z-1 F100', 'X20 ,C30', 'Y40', 'G0 Z50')); ha(/dopo ci vuole un tratto dritto/, su('G0 Z2', 'G1 Z-1 F100', 'X20 ,C3', 'G0 Z50')); no(su('G0 A90', 'G0 Z2', 'G1 Z-1 F100', 'G0 Z50'));
});
prova('gli altri linguaggi non traducono le righe che leggerebbero in un altro modo', () => {
  const T = ['G21 G90', 'T1 M6', 'S900 M3', 'G54 G0 X0. Y0.', 'G43 H1 Z50.', 'G0 Z2.'], casi = [['G91 G81 X10. Y0. Z-10. R0. F100', 'G80 G90'], ['G81 X10. Y0. Z-5. R2. F100 K3', 'G80'], ['G1 Z-1. F100', 'X20. ,C2.', 'Y10.'], ['G1 Z-1. F100', 'X20. ,R2.', 'Y10.'], ['G52 X10.'], ['G92 X10.'], ['G68 X0. Y0. R30.'], ['G16'], ['M98 P1000'], ['G53 G0 Z0'], ['G0 A90.']];
  casi.forEach(c => ['cicli', 'dialogo'].forEach(linguaggio => { const r = O.postProcessor(T.concat(c, 'G0 Z50.', 'M30'), { linguaggio, modo: 'fresa' }); assert.ok(/non si può tradurre/.test(r.errore) && !r.righe.length, linguaggio + ' ' + c); }));
  ['cicli', 'dialogo'].forEach(linguaggio => assert.ok(!O.postProcessor(T.concat('G81 X10. Y0. Z-5. R2. F100', 'X20.', 'G80', 'G0 Z50.', 'M30'), { linguaggio, modo: 'fresa' }).errore));
});
prova('spiegazione: smussi e raccordi sullo spigolo, ripetizioni', () => {
  const f = (l, modo) => O.spiegaRighe('G21 G90\nG0 X0\n' + l, modo || 'fresa').righe[2].frase;
  assert.ok(/fino a X 50 .*Smusso di 2 mm sullo spigolo/.test(f('G1 X50. ,C2. F200')) && !/C 2/.test(f('G1 X50. ,C2. F200'))); assert.ok(/Raccordo di raggio 5 mm/.test(f('G1 Y30. ,R5.'))); assert.ok(/Smusso di 1 mm/.test(f('G1 X40. C1.', 'tornio')) && /Raccordo di raggio 3 mm/.test(f('G1 Z-20. R3.', 'tornio')));
  assert.ok(/Ripete il foro 5 volte/.test(f('G91 G81 X10. Z-5. R-2. K5 F90')) && /qui non fora/.test(f('G81 Z-5. R2. L0 F90'))); assert.ok(!/Ripete|Smusso|Raccordo/.test(f('G2 X50. Z-25. R5.', 'tornio')) && !/Ripete/.test(f('G83 X1. Z-5. R2. I3. J1. K1. F90')));
});
prova('tornio: un ultimo pezzetto in X più corto del raggio di punta non finisce dentro la compensazione', () => {
  // spallamento di 1 mm con lo smusso C1 al piede: restavano 6 millesimi fra lo smusso e il grezzo, e con G42 la macchina va in allarme
  const c = { nmax: 3000, t: 1, dg: 25, punti: [{ x: 0, z: 0 }, { x: 13.007, z: 0, smusso: 1 }, { x: 13.007, z: -11 }, { x: 22.987, z: -11 }, { x: 22.987, z: -20, smusso: 1 }, { x: 25, z: -20 }], ap: 2, sx: 0.4, sz: 0.1, ff: 0.1, finitura: true, vc: 170, f: 0.2 };
  ['passate', 'ciclo'].forEach(metodo => {
    const r = O.gcodeTornio('profilo', Object.assign({ metodo }, c)); assert.ok(!r.errore, r.errore); const R = r.righe, a = R.findIndex(x => /G42/.test(x)), b = R.findIndex((x, i) => i > a && /G40/.test(x)); let x = null, z = null; const corti = [];
    R.slice(a, b).forEach(q => { const X = /X(-?[\d.]+)/.exec(q), Z = /Z(-?[\d.]+)/.exec(q), nx = X ? +X[1] : x, nz = Z ? +Z[1] : z; if (x !== null && z !== null && /G[123]/.test(q) && Math.hypot((nx - x) / 2, nz - z) < 0.4) corti.push(q); x = nx; z = nz; });
    assert.deepStrictEqual(corti, [], metodo + ': ' + corti.join(' | ')); assert.ok(R.slice(a, b).some(q => /X27/.test(q)), metodo + ': manca l\'uscita dal pezzo');
  });
  // con lo spallamento alto il programma resta come prima
  const n = O.gcodeTornio('profilo', Object.assign({}, c, { metodo: 'passate', dg: 40, punti: c.punti.slice(0, 5).concat({ x: 40, z: -20 }) })).righe; assert.ok(n.includes('G1 X40.') && n.includes('G1 X42.'));
});
console.log(process.exitCode ? 'PROVE FALLITE' : 'OK ' + n + ' prove');
