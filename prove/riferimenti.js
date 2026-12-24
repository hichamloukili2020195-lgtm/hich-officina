// I numeri dell'app confrontati con valori di riferimento scritti qui a parte (tabelle delle norme, formule note): se una tabella dell'app
// viene toccata per sbaglio, questa prova se ne accorge. node prove/riferimenti.js
'use strict';
const O = require('../calcoli.js'); require('../norme.js');
let quante = 0; const err = [];
const ok = (a, b, dove, tol) => { quante++; if (!(Math.abs(a - b) <= (tol === undefined ? 1e-6 : tol))) err.push(dove + ': app ' + a + ', riferimento ' + b); };
// ----- ISO 286: campi di misura fino a 3, 6, 10, 18, 30, 50, 80, 120, 180, 250, 315, 400, 500 -----
const D = [2, 5, 8, 15, 25, 40, 70, 100, 150, 220, 300, 380, 450], l = s => s.split(' ').map(Number);
const IT = { 5: l('4 5 6 8 9 11 13 15 18 20 23 25 27'), 6: l('6 8 9 11 13 16 19 22 25 29 32 36 40'), 7: l('10 12 15 18 21 25 30 35 40 46 52 57 63'), 8: l('14 18 22 27 33 39 46 54 63 72 81 89 97'),
  9: l('25 30 36 43 52 62 74 87 100 115 130 140 155'), 10: l('40 48 58 70 84 100 120 140 160 185 210 230 250'), 11: l('60 75 90 110 130 160 190 220 250 290 320 360 400'), 12: l('100 120 150 180 210 250 300 350 400 460 520 570 630') };
// alberi con lo scostamento superiore (d..g) e inferiore (k..p)
const ES = { d: l('-20 -30 -40 -50 -65 -80 -100 -120 -145 -170 -190 -210 -230'), e: l('-14 -20 -25 -32 -40 -50 -60 -72 -85 -100 -110 -125 -135'), f: l('-6 -10 -13 -16 -20 -25 -30 -36 -43 -50 -56 -62 -68'), g: l('-2 -4 -5 -6 -7 -9 -10 -12 -14 -15 -17 -18 -20'), h: l('0 0 0 0 0 0 0 0 0 0 0 0 0') };
const EI = { k: l('0 1 1 1 2 2 2 3 3 4 4 4 5'), m: l('2 4 6 7 8 9 11 13 15 17 20 21 23'), n: l('4 8 10 12 15 17 20 23 27 31 34 37 40'), p: l('6 12 15 18 22 26 32 37 43 50 56 62 68') };
D.forEach((d, i) => {
  for (const g in IT) { ok(O.tolleranza(d, 'H' + g).sup, IT[g][i], 'H' + g + ' D' + d); ok(O.tolleranza(d, 'H' + g).inf, 0, 'H' + g + ' inf D' + d); }
  for (const c in ES) for (const g of [6, 7, 8, 9]) { const t = O.tolleranza(d, c + g); ok(t.sup, ES[c][i], c + g + ' D' + d); ok(t.inf, ES[c][i] - IT[g][i], c + g + ' inf D' + d); }
  for (const c in EI) for (const g of [5, 6, 7]) { const t = O.tolleranza(d, c + g); ok(t.inf, EI[c][i], c + g + ' D' + d); ok(t.sup, EI[c][i] + IT[g][i], c + g + ' sup D' + d); }
});
// fori di accoppiamento: scostamento superiore dalle tabelle della norma
const FORI = { K7: '0 3 5 6 6 7 9 10 12 13 16 17 18', K6: '0 2 2 2 2 3 4 4 4 5 5 7 8', M7: '-2 0 0 0 0 0 0 0 0 0 0 0 0', M6: '-2 -1 -3 -4 -4 -4 -5 -6 -8 -8 -9 -10 -10', N7: '-4 -4 -4 -5 -7 -8 -9 -10 -12 -14 -14 -16 -17', N9: '-4 0 0 0 0 0 0 0 0 0 0 0 0', P7: '-6 -8 -9 -11 -14 -17 -21 -24 -28 -33 -36 -41 -45', P6: '-6 -9 -12 -15 -18 -21 -26 -30 -36 -41 -47 -51 -55', P9: '-6 -12 -15 -18 -22 -26 -32 -37 -43 -50 -56 -62 -68' };
for (const c in FORI) l(FORI[c]).forEach((v, i) => { const t = O.tolleranza(D[i], c), g = c.slice(1); ok(t.sup, v, c + ' D' + D[i]); ok(t.inf, v - IT[g][i], c + ' inf D' + D[i]); });
// r e s hanno campi piu stretti
[[2, 10, 14], [5, 15, 19], [8, 19, 23], [15, 23, 28], [25, 28, 35], [40, 34, 43], [60, 41, 53], [70, 43, 59], [90, 51, 71], [110, 54, 79], [130, 63, 92], [150, 65, 100], [170, 68, 108], [190, 77, 122], [210, 80, 130], [240, 84, 140], [270, 94, 158], [300, 98, 170], [340, 108, 190], [380, 114, 208], [430, 126, 232], [480, 132, 252]]
  .forEach(([d, r, s]) => { ok(O.tolleranza(d, 'r6').inf, r, 'r6 D' + d); ok(O.tolleranza(d, 's6').inf, s, 's6 D' + d); });
// ----- filetti metrici ISO: passo grosso, diametro medio e nocciolo -----
[[3, 0.5, 2.675, 2.459], [4, 0.7, 3.545, 3.242], [5, 0.8, 4.48, 4.134], [6, 1, 5.35, 4.917], [8, 1.25, 7.188, 6.647], [10, 1.5, 9.026, 8.376], [12, 1.75, 10.863, 10.106], [14, 2, 12.701, 11.835], [16, 2, 14.701, 13.835], [20, 2.5, 18.376, 17.294], [24, 3, 22.051, 20.752], [30, 3.5, 27.727, 26.211], [36, 4, 33.402, 31.67], [42, 4.5, 39.077, 37.129], [48, 5, 44.752, 42.587], [64, 6, 60.103, 57.505]]
  .forEach(([d, p, d2, d1]) => { const g = O.FILETTI_GROSSI.find(x => x[0] === d); ok(g ? g[1] : NaN, p, 'M' + d + ' passo'); const f = O.filetto(d, p); ok(f.d2 !== undefined ? f.d2 : f.medio, d2, 'M' + d + ' medio', 0.0011); ok(f.d1 !== undefined ? f.d1 : f.nocciolo, d1, 'M' + d + ' nocciolo', 0.0011); });
module.exports = { O, ok, err };
console.log((err.length ? 'FALLITA riferimenti\n' + err.join('\n') : 'OK riferimenti') + ', ' + quante + ' valori'); if (err.length) process.exitCode = 1;
