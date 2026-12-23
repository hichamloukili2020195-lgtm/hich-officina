// Prova dei pezzi: lavori guidati a caso (sempre gli stessi: il seme e fisso), fresa e tornio. Il programma generato si simula con il
// materiale e il pezzo che esce si confronta con il disegno: niente materiale in piu o in meno, niente rapidi nel pieno, niente segnalazioni.
// node prove/pezzi.js [quanti] [seme]   (PEZZI_TUTTI=1: elenca ogni guasto)
'use strict';
const O = require('../programmi.js');
['profilo', 'iso', 'spiega', 'materiale', 'post', 'ciclo', 'filetti', 'cad', 'lavoro'].forEach(f => require('../' + f + '.js'));
const { confronta } = require('./ritraduci.js');   // gli altri linguaggi devono fare gli stessi movimenti
const quanti = Number(process.argv[2]) || 400, seme0 = Number(process.argv[3]) || 1;
let seme = 1;
const caso = () => { seme |= 0; seme = seme + 0x6D2B79F5 | 0; let t = Math.imul(seme ^ seme >>> 15, 1 | seme); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const tra = (a, b, p) => { p = p || 1; return Math.round((a + caso() * (b - a)) / p) * p; };
const r2 = x => Math.round(x * 100) / 100;
const uno = l => l[Math.floor(caso() * l.length)];
const si = p => caso() < p;
const guasti = new Map();
let fatti = 0, rifiutati = 0;
const rifiuti = new Map();
const segna = (chiave, pezzo, dett) => { const g = guasti.get(chiave) || { n: 0, es: [] }; g.n++; if (g.es.length < 3) g.es.push({ dett, pezzo }); guasti.set(chiave, g); };

// ----- tornio -----
function trattiCaso(dMax, lMax, conFil) {
  const T = []; let d = tra(10, Math.max(12, dMax * 0.6)), l = 0, n = tra(1, 4);
  for (let i = 0; i < n; i++) {
    const L = tra(6, 30); if (l + L > lMax) break;
    const tipo = i > 0 && si(0.15) ? 'cono' : i > 0 && si(0.1) ? 'arco' : 'cil';
    const t = { tipo, d, l: L };
    if (tipo === 'cono') { t.d0 = T[i - 1].d; if (t.d <= t.d0) t.d = Math.min(dMax, t.d0 + tra(2, 8)); }
    if (tipo === 'arco') { const da = T[i - 1].d; if (t.d < da) t.d = da; t.r = r2(Math.hypot(L, (t.d - da) / 2) * tra(6, 15) / 10); t.forma = uno(['bombato', 'incavato']); if (t.forma === 'incavato') t.r *= 3; }
    if (tipo === 'cil' && conFil && si(0.3) && L >= 12) { t.fil = O.passoGrosso(d) || 1.5; if (si(0.6)) t.gola = tra(2, 4); }
    else if (tipo === 'cil' && si(0.15) && L >= 10) { t.gola = tra(3, 5); t.golaProf = tra(1, 2); }
    if (si(0.4)) t.toll = uno(['h6', 'g6', 'k6']);
    if (si(0.5)) t.spigolo = uno(['C1', 'C0.5', 'R1', 'R2']);
    T.push(t); l += L; d = Math.min(dMax, t.d + tra(1, 12));
    if (t.d >= dMax) break;
  }
  return T;
}
function tornioCaso() {
  const dg = tra(25, 90, 5), T = trattiCaso(dg - tra(0, 3), 90, true), lung = T.reduce((q, t) => q + t.l, 0), dMin = Math.min(...T.map(t => t.gola ? t.d - 6 : t.d));
  const L = { modo: 'tornio', grezzo: { dg, lg: lung + tra(30, 60) }, smussoTesta: uno(['C0.5', 'C1', 'C2', '']), tratti: T, troncatura: si(0.6), scelte: {} };
  if (si(0.5) && dMin > 16) {
    const dF = tra(5, Math.min(30, dMin - 8)); L.foroD = dF; L.foroP = tra(8, Math.min(80, lung + 10));
    if (dF >= 6 && dF <= 20 && si(0.3)) L.foroTipo = uno(['maschio', 'alesato']);
    else if (dF >= 10 && si(0.6) && dMin - dF > 8) {
      const di = tra(dF + 2, dMin - 5), li = tra(5, Math.min(L.foroP - dF * 0.3 - 1, 40)); if (li >= 5) {
        L.interno = { di, l: li };
        if (si(0.3) && di >= 14 && li >= 14) L.interno.fil = O.passoGrosso(di) || 1.5;
        else if (si(0.3) && di - dF > 3) { const l2 = tra(3, 12); if (li + l2 < L.foroP - dF * 0.3) L.interno.altri = [{ tipo: uno(['cil', 'cono']), d: tra(dF + 1, di - 1), l: l2 }]; }
        else if (si(0.3) && li > 10) { L.interno.golaOn = true; L.interno.gola = { z: tra(3, li - 5), b: tra(3, 4), d: di + 3 }; }
      }
    }
  }
  if (si(0.4)) { const lb = trattiCaso(dg - tra(0, 3), 40, true), lenB = lb.reduce((q, t) => q + t.l, 0); L.fase2 = { on: true, lTot: lung + lenB + tra(0, 10), smussoTesta: 'C1', tratti: lb }; L.grezzo.lg = L.fase2.lTot + 30; L.troncatura = true; }
  return L;
}
// ----- fresa -----
function fresaCaso() {
  const lx = tra(50, 160, 5), ly = tra(40, 120, 5), lz = tra(8, 40);
  const g = { lx, ly, lz, sovraZ: uno([0, 1, 2]), contorna: si(0.5), raggio: uno([0, 3, 6, 10]) }, F = [], libero = [];
  const posto = (cx, cy, w, h) => { if (cx - w / 2 < 4 || cy - h / 2 < 4 || cx + w / 2 > lx - 4 || cy + h / 2 > ly - 4) return false; if (libero.some(q => Math.abs(q[0] - cx) < (q[2] + w) / 2 + 3 && Math.abs(q[1] - cy) < (q[3] + h) / 2 + 3)) return false; libero.push([cx, cy, w, h]); return true; };
  for (let i = 0, n = tra(1, 5); i < n; i++) {
    const cx = tra(8, lx - 8), cy = tra(8, ly - 8), prof = tra(2, lz), t = uno(['tasca', 'tascaTonda', 'asola', 'foro', 'foro', 'foriCerchio', 'foriGriglia']);
    if (t === 'tasca') { const a = tra(14, 70), b = tra(14, 60); if (posto(cx, cy, a, b)) F.push({ tipo: t, cx, cy, lx: a, ly: b, r: tra(3, 8), prof: si(0.15) ? lz : prof, smusso: si(0.2) ? 0.5 : 0 }); }
    else if (t === 'tascaTonda') { const d = tra(14, 60); if (posto(cx, cy, d, d)) F.push({ tipo: t, cx, cy, dt: d, prof, smusso: si(0.2) ? 0.5 : 0 }); }
    else if (t === 'asola') { const w = tra(5, 16), l = tra(6, 40), oriz = si(0.5); if (posto(cx, cy, oriz ? l + w : w, oriz ? w : l + w)) F.push({ tipo: t, x1: oriz ? cx - l / 2 : cx, y1: oriz ? cy : cy - l / 2, x2: oriz ? cx + l / 2 : cx, y2: oriz ? cy : cy + l / 2, w, prof: si(0.4) ? lz : prof }); }
    else {
      const foro = uno(['foro', 'foro', 'maschio', 'alesato']), d = foro === 'maschio' ? uno([4, 5, 6, 8, 10, 12, 16]) : foro === 'alesato' ? uno([5, 6, 8, 10, 12, 16, 20]) : uno([3, 4.2, 5, 6.6, 8, 8.5, 11, 13, 17, 22, 28]);
      const f = { d, foro, passante: si(0.6), prof: tra(3, Math.max(4, lz - 2)), smusso: si(0.3) ? 0.5 : 0 };
      if (foro === 'foro' && si(0.25)) { f.lamD = tra(d + 3, d * 2 + 2); f.lamProf = tra(1, Math.max(2, lz / 2)); }
      const D = (f.lamD || d) + 2;
      if (t === 'foro') { if (posto(cx, cy, D, D)) F.push(Object.assign(f, { tipo: t, x: cx, y: cy })); }
      else if (t === 'foriCerchio') { const dc = tra(D * 2, 80), n2 = tra(3, 8); if (Math.PI * dc / n2 > D + 1 && posto(cx, cy, dc + D, dc + D)) F.push(Object.assign(f, { tipo: t, cx, cy, dc, n: n2, a0: tra(0, 90) })); }
      else { const nx = tra(1, 4), ny = tra(1, 3), px = tra(D + 2, 40), py = tra(D + 2, 40), w = (nx - 1) * px, h = (ny - 1) * py; if (posto(cx, cy, w + D, h + D)) F.push(Object.assign(f, { tipo: t, x0: cx - w / 2, y0: cy - h / 2, nx, ny, px, py })); }
    }
  }
  if (!F.length) g.contorna = true;
  return { modo: 'fresa', grezzo: g, forme: F, scelte: {} };
}

const CONI = O.CONI_PUNTA;
function verifica(L, P, lato, met) {
  const nome = L.modo + (lato ? ' lato ' + lato : '') + (met ? ' ' + met : '') + ': ';
  const r = O.programmaLavoro(P, {}, { num: 1, nome: 'P' });
  if (r.errore) return segna(nome + 'errore nel programma: ' + r.errore, L, '');
  const testo = r.righe.join('\n');
  if (/NaN|undefined|Infinity/.test(testo)) return segna(nome + 'NaN nel programma', L, '');
  const R = O.eseguiISO(testo, { modo: L.modo }), C = O.controllaISO(testo, { modo: L.modo });
  C.segnalazioni.filter(x => x.livello !== 'nota').forEach(x => segna(nome + 'segnalazione: ' + x.testo.replace(/-?\d+([.,]\d+)?/g, '#'), L, 'riga ' + x.riga + ' ' + r.righe[x.riga]));
  confronta(r.righe, L.modo).forEach(d => segna(nome + 'linguaggio ' + d.replace(/-?\d+([.,]\d+)?/g, '#').slice(0, 70), L, d.slice(0, 500)));
  const g = L.grezzo, { d: uD, tipo: uT, largo } = O.utensiliFasi(L.modo, P.fasi);
  const ut = t => uD[t] > 0 ? { d: uD[t], l: 0, cono: CONI[uT[t]] || 0 } : null;
  let S = R.segmenti, m, b;
  if (L.modo === 'tornio') {
    const lung = -Math.min(...P.punti.map(q => Number(q.z)));
    const G = lato === 'B' ? { d: g.dg, l: P.L1, s: r2(P.L1 - P.lTot) } : { d: g.dg, l: g.lg, s: 1 };
    m = O.creaMateriale({ modo: 'tornio', S, utensile: ut, foro: t => uD[t] || 8, cono: t => CONI[uT[t]] || 0, largo: t => largo[t], mandrino: { sp: 0 }, grezzo: G });
    b = { tipo: 'tornio', punti: P.punti, fasi: P.fasi.map(f => ({ op: f.op, c: f.c })) };
  } else {
    if (S.some(q => q.comp)) S = O.centroFresa(S, t => (uD[t] || 0) / 2);
    m = O.creaMateriale({ modo: 'fresa', S, utensile: ut, foro: t => uD[t] || 8, morsa: { sp: 0 }, grezzo: { lx: g.lx, ly: g.ly, lz: g.lz } });
    b = { tipo: 'fresa', entita: P.entita, lz: g.lz };
  }
  (m.collisioni || []).forEach(x => segna(nome + 'urto: ' + x.testo.replace(/-?\d+([.,]\d+)?/g, '#'), L, 'riga ' + x.riga + ' ' + r.righe[x.riga] + ' | ' + x.testo));
  if (O.preparaBersaglio(m, b)) {
    m.vaiA(m.N);
    const c = O.confrontaMateriale(m);
    if (c.resta >= 30) segna(nome + 'resta materiale', L, c.resta + ' celle, ' + Math.round(c.volResta) + ' mm3');
    if (c.troppo >= 30) segna(nome + 'tagliato troppo', L, c.troppo + ' celle, ' + Math.round(c.volTroppo) + ' mm3');
  }
}
const MAT = O.MATERIALI.filter(x => x.lvc > 0 && !/Temprato/.test(x.n));
for (let i = 0; i < quanti; i++) {
  seme = (seme0 * 100003 + i * 7919) | 0;
  const L = si(0.5) ? tornioCaso() : fresaCaso(), mat = uno(MAT), met = L.modo === 'tornio' && si(0.4) ? 'ciclo' : 'passate';
  L._caso = i; L._mat = mat.n;
  let P;
  try {
    P = O.proponiLavoro(L, { mat, tab: [], nmax: L.modo === 'tornio' ? 3000 : 12000, metodo: met });
    if (P.errore) { rifiutati++; const k = L.modo + ' ' + P.errore.replace(/-?\d+([.,]\d+)?/g, '#'); rifiuti.set(k, (rifiuti.get(k) || 0) + 1); continue; }
    fatti++;
    const m = L.modo === 'tornio' ? met : '';
    verifica(L, P, '', m);
    if (P.fase2) { if (P.fase2.errore) { const k = P.fase2.errore.replace(/-?\d+([.,]\d+)?/g, '#'); rifiuti.set(k, (rifiuti.get(k) || 0) + 1); } else verifica(L, P.fase2, 'B', m); }
  } catch (e) { segna('eccezione: ' + e.message + ' ' + String(e.stack).split('\n')[1], L, ''); }
}
if (process.env.PEZZI_TUTTI) console.log('rifiutati', rifiutati, JSON.stringify([...rifiuti], null, 1));
[...guasti].sort((a, b) => b[1].n - a[1].n).forEach(([k, g]) => { console.error('GUASTO x' + g.n + ' ' + k); g.es.slice(0, process.env.PEZZI_TUTTI ? 3 : 1).forEach(e => console.error('   ' + e.dett + '  ' + JSON.stringify(e.pezzo))); });
if (guasti.size) { console.log('PEZZI FALLITI'); process.exitCode = 1; } else console.log('OK pezzi: ' + fatti + ' lavori (' + rifiutati + ' rifiutati con un messaggio)');
