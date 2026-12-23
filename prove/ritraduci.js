// Controllo dei linguaggi delle macchine: il programma tradotto si rilegge (scritto a parte, senza usare post.js), si riporta in ISO e si
// confrontano movimenti, compensazione, avanzamenti e fori con il programma di partenza. confronta(righe, modo) -> elenco delle differenze.
'use strict';
const O = require('../programmi.js');
require('../iso.js'); require('../post.js');
const N = '([-+]?\\d*\\.?\\d+)', val = (t, l) => { const m = new RegExp('(?:^|\\s)' + l + '=?' + N).exec(t); return m ? Number(m[1]) : undefined; };
const g = x => String(Math.round(x * 1e6) / 1e6);

/** Dialogo a testo -> ISO. I fori (M99) diventano righe FORO x y fondo superficie tipo valore. */
function daDialogo(righe) {
  const out = ['G21 G90'], fori = [];
  let x = 0, y = 0, z = 0, cc = null, comp = 'R0', ciclo = null, prima = -1;
  for (const r of righe) {
    if (/^ {2}/.test(r)) { const m = /(Q\d+)=([-+]?\d*\.?\d+)/.exec(r); if (!m || !ciclo) throw new Error('riga strana: ' + r); ciclo[m[1]] = Number(m[2]); continue; }
    const m0 = /^(\d+) (.*)$/.exec(r); if (!m0 || Number(m0[1]) !== prima + 1) throw new Error('numero di riga: ' + r);
    prima = Number(m0[1]); const t = m0[2].replace(/;.*$/, '').trim(); if (!t || /^(BEGIN|END|BLK)/.test(t)) continue;
    const M = [...t.matchAll(/\bM(\d+)/g)].map(q => Number(q[1]));
    if (M.includes(5) && (M.includes(3) || M.includes(13)) || M.length > 2) throw new Error('codici M insieme: ' + t);
    const mc = () => M.filter(k => k !== 99).map(k => (k === 13 ? 'M3 M8' : 'M' + k)).join(' ');
    if (/^TOOL CALL/.test(t)) { const q = /^TOOL CALL (\d+) Z S(\d+)$/.exec(t); if (!q) throw new Error(t); out.push('T' + q[1] + ' M6', 'S' + q[2]); continue; }
    if (/^CYCL DEF/.test(t)) { ciclo = { n: Number(/DEF (\d+)/.exec(t)[1]) }; continue; }
    if (/^CC/.test(t)) { cc = [val(t, 'X'), val(t, 'Y')]; continue; }
    if (/^C /.test(t)) {
      const X = val(t, 'X'), Y = val(t, 'Y'); out.push((/DR\+/.test(t) ? 'G3' : 'G2') + ' X' + g(X) + ' Y' + g(Y) + ' I' + g(cc[0] - x) + ' J' + g(cc[1] - y) + ' F' + val(t, 'F')); x = X; y = Y; if (M.length) out.push(mc()); continue;
    }
    if (/^CP /.test(t)) {
      const a = val(t, 'IPA') * Math.PI / 180, dz = val(t, 'IZ'), dx = x - cc[0], dy = y - cc[1]; if ((a > 0) !== /DR\+/.test(t)) throw new Error('verso: ' + t);
      const X = cc[0] + dx * Math.cos(a) - dy * Math.sin(a), Y = cc[1] + dx * Math.sin(a) + dy * Math.cos(a); if (Math.abs(a) > 2 * Math.PI + 1e-6) throw new Error('piu di un giro: ' + t);
      out.push((a > 0 ? 'G3' : 'G2') + ' X' + g(X) + ' Y' + g(Y) + ' Z' + g(z + dz) + ' I' + g(-dx) + ' J' + g(-dy) + ' F' + val(t, 'F')); x = X; y = Y; z += dz; continue;
    }
    if (!/^L( [XYZ][-+]\d*\.?\d+)+ (R0|RL|RR) (FMAX|F\d*\.?\d+)( M\d+)*$/.test(t)) throw new Error('riga non capita: ' + t);
    const X = val(t, 'X'), Y = val(t, 'Y'), Z = val(t, 'Z'), c = / (R0|RL|RR) /.exec(t)[1], rap = /FMAX/.test(t); x = X === undefined ? x : X; y = Y === undefined ? y : Y; z = Z === undefined ? z : Z;
    out.push((rap ? 'G0' : 'G1') + (c !== comp ? { R0: ' G40', RL: ' G41 D1', RR: ' G42 D1' }[c] : '') + (X !== undefined ? ' X' + g(X) : '') + (Y !== undefined ? ' Y' + g(Y) : '') + (Z !== undefined ? ' Z' + g(Z) : '') + (rap ? '' : ' F' + val(t, 'F')) + ' ' + mc()); comp = c;
    if (M.includes(99)) fori.push([x, y, ciclo.Q203 + ciclo.Q201, ciclo.Q203 + ciclo.Q200, ciclo.n === 207 ? 'passo ' + ciclo.Q239 : 'F' + ciclo.Q206]);
  }
  return { iso: out, fori };
}
/** Cicli a nome -> ISO. */
function daCicli(righe, tornio) {
  const out = [], fori = []; let mc = null, f = null, comp = '';
  for (const r of righe) {
    const t = r.replace(/;.*$/, '').trim(); if (!t) continue;
    if (/^G1[78] G90 G71/.test(t)) { out.push(tornio ? 'G21 G18 G99' : 'G21 G90'); continue; }
    if (/\bG7[0-6]\b/.test(t)) throw new Error('ciclo ISO rimasto: ' + t);
    const T = /^T(\d+) D(\d+)$/.exec(t); if (T) { if (T[2] !== '1') throw new Error(t); out.push(tornio ? 'T' + String(T[1]).padStart(2, '0') + String(T[1]).padStart(2, '0') : 'T' + T[1]); continue; }
    if (/^MCALL$/.test(t)) { mc = null; continue; }
    const m = /^MCALL CYCLE(\d+)\((.*)\)$/.exec(t); if (m) { mc = { n: Number(m[1]), p: m[2].split(',').map(q => (q.trim() === '' ? undefined : Number(q))) }; continue; }
    if (mc) { const X = val(t, 'X'), Y = val(t, 'Y'); if (!/^X\S+ Y\S+$|^X\S+$|^Y\S+$/.test(t)) throw new Error('nel ciclo: ' + t); const u = fori[fori.length - 1] || [];
      fori.push([X === undefined ? u[0] : X, Y === undefined ? u[1] : Y, mc.p[3], mc.p[1] + mc.p[2], mc.n === 84 ? 'passo ' + mc.p[8] : 'F' + f]); continue; }
    const F = val(t, 'F'); if (F !== undefined) f = F;
    let q = t.replace(/ CR=/, ' R').replace(/^G33(.*) K/, 'G32$1 F').replace(/^G4 F/, 'G4 X');
    if (/ R[\d-]/.test(t) && !/CR=/.test(t)) throw new Error('raggio senza CR=: ' + t);
    const l = /LIMS=(\d+)/.exec(q); if (l) { out.push('G50 S' + l[1]); q = q.replace(/ LIMS=\d+/, ''); }
    out.push(q);
  }
  return { iso: out, fori, comp };
}
/** Movimenti (senza quelli dei cicli dei fori) e fori del programma ISO. */
function mosse(righe, modo) {
  const S = O.eseguiISO(righe.join('\n'), { modo }).segmenti, L = [], fori = []; let nel = false, dati = {}, x = 0, y = 0, S0 = 0;
  const salta = new Set();
  if (modo === 'fresa') righe.forEach((r, i) => {
    const t = r.replace(/\([^)]*\)/g, '').trim(), X = val(t, 'X'), Y = val(t, 'Y'), c = /\bG(73|8[1-6])\b/.exec(t); if (X !== undefined) x = X; if (Y !== undefined) y = Y; if (/^S\d/.test(t)) S0 = val(t, 'S');
    if (/\bG80\b/.test(t) && !/G21/.test(t)) { nel = false; return; } if (/\bF/.test(t)) dati.f = val(t, 'F');
    if (c) { nel = true; Object.assign(dati, { c: Number(c[1]), z: val(t, 'Z'), r: val(t, 'R') }); }
    if (nel && (c || X !== undefined || Y !== undefined)) { salta.add(i); fori.push([x, y, dati.z, dati.r, dati.c === 84 ? 'passo ' + Math.round(dati.f / S0 * 1000) / 1000 : 'F' + dati.f]); }
  });
  S.forEach(s => { if (!salta.has(s.riga) && Math.hypot(s.x - s.x0, s.y - s.y0, s.z - s.z0) > 1e-6) L.push(s); });
  return { L, fori };
}
function confronta(righe, modo, soloLing) {
  const diff = [];
  for (const ling of modo === 'tornio' ? ['cicli'] : ['dialogo', 'cicli']) {
    if (soloLing && soloLing !== ling) continue;
    const t = O.postProcessor(righe, { linguaggio: ling, modo, nome: 'P' });
    if (t.errore) { if (!/cicli fissi del tornio/.test(t.errore)) diff.push(ling + ': ' + t.errore); continue; }
    if (/NaN|undefined|null/.test(t.righe.join('\n'))) { diff.push(ling + ': NaN'); continue; }
    try {
      const R = ling === 'dialogo' ? daDialogo(t.righe) : daCicli(t.righe, modo === 'tornio'), a = mosse(righe, modo), b = mosse(R.iso, modo).L;
      // nei cicli dei fori si salta solo il movimento verso il foro: da un foro all'altro cambia chi lo scrive, quindi si guardano lavoro e fori
      const lav = L => L.filter(s => !s.rapido || modo === 'tornio'), A = lav(a.L), B = lav(b);
      const uguale = (p, q) => ['x', 'y', 'z'].every(k => Math.abs(p[k] - q[k]) < 0.004 && Math.abs(p[k + '0'] - q[k + '0']) < 0.004) && p.rapido === q.rapido && (p.comp || 0) === (q.comp || 0) && Math.abs(p.f - q.f) < 0.01 && p.t === q.t && (p.n === q.n || modo === 'tornio' && Math.abs(p.n - q.n) < 2);
      let k = 0; while (k < A.length && k < B.length && uguale(A[k], B[k])) k++;
      if (k < Math.max(A.length, B.length)) diff.push(ling + ': movimento ' + (k + 1) + ' di ' + A.length + '/' + B.length + ' diverso, riga "' + righe[A[k] ? A[k].riga : righe.length - 1] + '" ' + JSON.stringify([A[k], B[k]]));
      if (a.fori.length !== R.fori.length || a.fori.some((p, i) => p.some((v, j) => (typeof v === 'number' ? Math.abs(v - R.fori[i][j]) > 1e-3 : v !== R.fori[i][j])))) diff.push(ling + ': fori diversi ' + JSON.stringify([a.fori.slice(0, 3), R.fori.slice(0, 3)]));
      // rapidi: lo stesso posto prima di ogni lavoro e mai piu bassi di quelli dell'ISO
      if (modo === 'fresa') { const zA = Math.min(...a.L.filter(s => s.rapido).map(s => s.z), 99), zB = Math.min(...b.filter(s => s.rapido).map(s => s.z), 99); if (zB < zA - 1e-6) diff.push(ling + ': rapido piu basso ' + zB + ' invece di ' + zA); }
    } catch (e) { diff.push(ling + ': ' + e.message); }
  }
  return diff;
}
module.exports = { confronta, daDialogo, daCicli };
