// Programmi con G52, G68, G16, ripetizioni K/L, pollici, smussi e raccordi sullo spigolo: la simulazione deve fare gli stessi movimenti
// di un programma scritto a mano con le quote gia calcolate (qui, con conti rifatti da capo). node prove/speciali.js [quanti] [seme]
'use strict';
const assert = require('assert'), O = require('../programmi.js'); ['tornio', 'profilo', 'iso'].forEach(f => require('../' + f + '.js'));
let s = Number(process.argv[3]) || 1; const N = Number(process.argv[2]) || 2000;
const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }, tra = (a, b, d) => { const q = Math.pow(10, d === undefined ? 1 : d); return Math.round((a + rnd() * (b - a)) * q) / q; }, uno = L => L[Math.floor(rnd() * L.length)];
const f = v => { const t = v.toFixed(6).replace(/0+$/, ''); return t === '-0.' ? '0.' : t; }, T = ['G21 G90 G17', 'T1 M6', 'S1000 M3', 'G54 G0 X0. Y0.', 'G43 H1 Z50.'];
const gr = Math.PI / 180, gira = (p, c, a) => { const x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * Math.cos(a * gr) - y * Math.sin(a * gr), c[1] + x * Math.sin(a * gr) + y * Math.cos(a * gr)]; };
// i movimenti uno per uno, senza quelli nulli e senza badare alle righe
const passi = (t, modo) => { const r = O.eseguiISO(t.join('\n'), { modo: modo || 'fresa' }); assert.ok(!r.errore, r.errore); return r.segmenti.map(q => [q.x, q.y, q.z, q.rapido ? 1 : 0, q.f]); };
const uguali = (A, B, nome) => { const a = passi(A[0], A[1]), b = passi(B[0], B[1]), male = i => nome + ' movimento ' + i + ': ' + JSON.stringify(a[i]) + ' invece di ' + JSON.stringify(b[i]) + '\n' + A[0].join('\n') + '\n---\n' + B[0].join('\n');
  for (let i = 0; i < Math.max(a.length, b.length); i++) assert.ok(a[i] && b[i] && a[i].every((v, k) => Math.abs(v - b[i][k]) < 2e-3), male(i)); };
// la geometria dello spigolo rifatta con le bisettrici: centro a distanza r / sen(meta angolo)
const spigolo = (a, b, c, tipo, v) => { const u = (p, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / L, (q[1] - p[1]) / L, L]; }, p = u(b, a), q = u(b, c), ang = Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1])));
  const t = tipo === 'C' ? v : v / Math.tan(ang / 2), P = [b[0] + p[0] * t, b[1] + p[1] * t], Q = [b[0] + q[0] * t, b[1] + q[1] * t], m = u([0, 0], [p[0] + q[0], p[1] + q[1]]), d = v / Math.sin(ang / 2), C = [b[0] + m[0] * d, b[1] + m[1] * d];
  return { t, La: p[2], Lb: q[2], ang, P, Q, C, cw: (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) < 0 }; };
const casi = {
  origine() {   // G52 e G92 spostano, G68 ruota intorno a un punto; archi con I J e con R
    const d = [tra(-80, 80), tra(-80, 80), tra(-5, 5)], c = [tra(-30, 30), tra(-30, 30)], a = uno([0, 30, 45, 90, -90, 180, tra(-180, 180, 2)]), come = uno(['G52', 'G92', '']), rot = rnd() < 0.7;
    const A = T.slice(), B = T.slice(), qui = [0, 0], fw = p => { const q = rot ? gira(p, c, a) : p; return come ? [q[0] + d[0], q[1] + d[1]] : q; }, dz = come ? d[2] : 0;
    if (come === 'G52') A.push('G52 X' + f(d[0]) + ' Y' + f(d[1]) + ' Z' + f(d[2])); if (come === 'G92') A.push('G92 X' + f(-d[0]) + ' Y' + f(-d[1]) + ' Z' + f(50 - d[2]));
    if (rot) A.push('G68 X' + f(c[0]) + ' Y' + f(c[1]) + ' R' + f(a));
    let p = [tra(-40, 40), tra(-40, 40)], z = 2; const w = q => { const m = fw(q); return 'X' + f(m[0]) + ' Y' + f(m[1]); };
    A.push('G0 X' + f(p[0]) + ' Y' + f(p[1]), 'Z' + f(z)); B.push('G0 ' + w(p), 'Z' + f(z + dz)); A.push('G1 Z-1. F100'); B.push('G1 Z' + f(-1 + dz) + ' F100');
    for (let i = 0; i < 6; i++) { const q = [tra(-40, 40), tra(-40, 40)], k = uno(['retta', 'solo', 'inc', 'arcoR', 'arcoIJ']);
      if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 1) continue;
      if (k === 'retta') { A.push('G1 X' + f(q[0]) + ' Y' + f(q[1])); B.push('G1 ' + w(q)); } else if (k === 'solo') { q[1] = p[1]; A.push('G1 X' + f(q[0])); B.push('G1 ' + w(q)); }
      else if (k === 'inc') { A.push('G91 G1 X' + f(q[0] - p[0]) + ' Y' + f(q[1] - p[1]), 'G90'); B.push('G1 ' + w(q)); }
      else if (k === 'arcoR') { const r = Math.hypot(q[0] - p[0], q[1] - p[1]) * tra(0.6, 2), g = uno(['G2', 'G3']); A.push(g + ' X' + f(q[0]) + ' Y' + f(q[1]) + ' R' + f(r)); B.push(g + ' ' + w(q) + ' R' + f(r)); }
      else { const o = gira(q, p, 180), m = [(p[0] + q[0]) / 2 - p[0], (p[1] + q[1]) / 2 - p[1]], mm = rot ? gira(m, [0, 0], a) : m; void o; A.push('G2 X' + f(q[0]) + ' Y' + f(q[1]) + ' I' + f(m[0]) + ' J' + f(m[1])); B.push('G2 ' + w(q) + ' I' + f(mm[0]) + ' J' + f(mm[1])); }
      p = q; }
    if (rot) A.push('G69'); if (come === 'G52') A.push('G52 X0. Y0. Z0.'); void qui;
    if (come !== 'G92') { A.push('G0 Z60.', 'X5. Y7.'); B.push('G0 Z60.', 'X5. Y7.'); }
    uguali([A.concat('M30')], [B.concat('M30')], 'origine');
  },
  polari() {   // fori su un cerchio con G16: angolo assoluto o incrementale con K
    const r = tra(10, 80), n = 2 + Math.floor(rnd() * 10), a0 = tra(-180, 180), pa = tra(5, 60), inc = rnd() < 0.5, A = T.slice(), B = T.slice(), R = tra(1, 5), z = -tra(2, 30);
    A.push('G16', 'G81 X' + f(r) + ' Y' + f(a0) + ' Z' + f(z) + ' R' + f(R) + ' F100'); if (inc) A.push('G91 Y' + f(pa) + ' ' + uno(['K', 'L']) + (n - 1), 'G90'); else for (let i = 1; i < n; i++) A.push('Y' + f(a0 + pa * i));
    A.push('G80 G15', 'G0 X1. Y2.');
    for (let i = 0; i < n; i++) { const g = (a0 + pa * i) * gr; B.push((i ? '' : 'G81 Z' + f(z) + ' R' + f(R) + ' F100 ') + 'X' + f(r * Math.cos(g)) + ' Y' + f(r * Math.sin(g))); } B.push('G80', 'G0 X1. Y2.');
    // in G91 Z e R non si riscrivono: restano quelle del ciclo
    uguali([A.concat('G0 Z50.', 'M30')], [B.concat('G0 Z50.', 'M30')], 'polari');
  },
  ripeti() {   // fila di fori in incrementale con K o L; K0 = solo dati
    const n = 1 + Math.floor(rnd() * 9), px = tra(-20, 20), py = tra(-20, 20), z = tra(3, 20), g = uno(['81', '83', '73', '82']), q = g === '83' || g === '73' ? ' Q' + f(tra(1, 5)) : '', x = tra(-30, 30), y = tra(-30, 30), zero = rnd() < 0.3, l = uno(['K', 'L']);
    if (!px && !py) return;
    const A = T.concat('G0 X' + f(x) + ' Y' + f(y), 'Z10.', zero ? 'G' + g + ' Z' + f(-z) + ' R2.' + q + ' F90 ' + l + '0' : 'G91 G' + g + ' X' + f(px) + ' Y' + f(py) + ' Z' + f(-z - 2) + ' R-8.' + q + ' F90 ' + l + n, zero ? 'X' + f(x + px) + ' Y' + f(y + py) : '', 'G90 G80', 'G0 Z50.', 'M30'), B = T.concat('G0 X' + f(x) + ' Y' + f(y), 'Z10.');
    for (let i = 1; i <= (zero ? 1 : n); i++) B.push((i === 1 ? 'G' + g + ' Z' + f(-z) + ' R2.' + q + ' F90 ' : '') + 'X' + f(x + px * i) + ' Y' + f(y + py * i));
    uguali([A], [B.concat('G80', 'G0 Z50.', 'M30')], 'ripeti');
  },
  pollici() {   // le stesse quote in pollici (G20 sulla stessa riga del movimento) e in millimetri
    const v = () => tra(-3, 3, 3), P = [0, 0, 0, 0].map(() => [v(), v()]), k = 25.4, A = ['T1 M6', 'S1000 M3', 'G90 G20 G0 X' + f(P[0][0]) + ' Y' + f(P[0][1]) + ' Z2.', 'G1 Z-0.1 F4.'], B = ['T1 M6', 'S1000 M3', 'G21 G90 G0 X' + f(P[0][0] * k) + ' Y' + f(P[0][1] * k) + ' Z50.8', 'G1 Z-2.54 F101.6'];
    P.slice(1).forEach(p => { A.push('X' + f(p[0]) + ' Y' + f(p[1])); B.push('X' + f(p[0] * k) + ' Y' + f(p[1] * k)); }); uguali([A.concat('M30')], [B.concat('M30')], 'pollici');
    const g = tra(0.002, 0.02, 3), t = m => ['T0101', 'G97 S500 M3', (m ? 'G21 G99 G0 X' : 'G20 G99 G0 X') + f(2 * (m ? k : 1)) + ' Z' + f(0.1 * (m ? k : 1)), 'G1 Z' + f(-1 * (m ? k : 1)) + ' F' + f(g * (m ? k : 1)), 'M30'];
    uguali([t(0), 'tornio'], [t(1), 'tornio'], 'pollici al giro'); const a = O.eseguiISO(t(0).join('\n'), { modo: 'tornio' }).tempo, b = O.eseguiISO(t(1).join('\n'), { modo: 'tornio' }).tempo; assert.ok(Math.abs(a - b) < 1e-3 * b, 'tempo in pollici ' + a + ' ' + b);
  },
  spigoli() {   // una spezzata con ,C e ,R (fresa) o con C e R (tornio) contro smussi e archi scritti a mano
    const tor = rnd() < 0.5, P = [[0, tor ? 10 : 0]], n = 3 + Math.floor(rnd() * 4); let guardia = 0;
    while (P.length < n + 1 && guardia++ < 200) { const u = P[P.length - 1], q = tor ? [u[0] - tra(4, 20), Math.max(2, Math.min(60, u[1] + tra(-15, 15)))] : [u[0] + tra(-30, 30), u[1] + tra(-30, 30)]; if (Math.hypot(q[0] - u[0], q[1] - u[1]) < 6) continue;
      if (P.length > 1) { const S = spigolo(P[P.length - 2], u, q, 'C', 1); if (S.ang < 0.5 || S.ang > 2.9) continue; } P.push(q); }
    if (P.length < 4) return;
    const xy = p => (tor ? 'X' + f(p[1] * 2) + ' Z' + f(p[0]) : 'X' + f(p[0]) + ' Y' + f(p[1])), testa = tor ? ['G21 G18 G99', 'T0101', 'G97 S800 M3', 'G0 ' + xy(P[0]), 'G1 F0.2'] : T.concat('G0 ' + xy(P[0]), 'Z2.', 'G1 Z-1. F100'), A = testa.slice(), B = testa.slice(); let usato = 0;
    for (let i = 1; i < P.length; i++) { let q = ''; const u = P[i];
      if (i < P.length - 1 && rnd() < 0.8) { const tipo = uno(['C', 'R']), v = tra(0.5, 3), S = spigolo(P[i - 1], u, P[i + 1], tipo, v);
        if (S.t < S.La - usato - 0.05 && S.t < S.Lb * 0.45) { q = (tor && rnd() < 0.5 ? ' ' : ' ,') + tipo + f(v); B.push('G1 ' + xy(S.P)); if (tipo === 'C') B.push(xy(S.Q)); else B.push((S.cw ? 'G2 ' : 'G3 ') + xy(S.Q) + (tor ? ' I' + f(S.C[1] - S.P[1]) + ' K' + f(S.C[0] - S.P[0]) : ' I' + f(S.C[0] - S.P[0]) + ' J' + f(S.C[1] - S.P[1]))); usato = S.t; } }
      if (!q) { B.push('G1 ' + xy(u)); usato = 0; } A.push('G1 ' + xy(u) + q); }
    const fine = tor ? ['G0 X200. Z50.', 'M30'] : ['G0 Z50.', 'M30'], a = passi(A.concat(fine), tor ? 'tornio' : 'fresa'), b = passi(B.concat(fine), tor ? 'tornio' : 'fresa');
    // gli archi possono avere un numero diverso di pezzetti: si confronta la forma, punto per punto
    const dist = (p, L) => { let m = Infinity; for (let i = 1; i < L.length; i++) { const u = L[i - 1], v = L[i], k = [v[0] - u[0], v[1] - u[1], v[2] - u[2]], l = k[0] * k[0] + k[1] * k[1] + k[2] * k[2], t = l ? Math.max(0, Math.min(1, ((p[0] - u[0]) * k[0] + (p[1] - u[1]) * k[1] + (p[2] - u[2]) * k[2]) / l)) : 0; m = Math.min(m, Math.hypot(p[0] - u[0] - k[0] * t, p[1] - u[1] - k[1] * t, p[2] - u[2] - k[2] * t)); } return m; };
    const lungo = L => L.reduce((q, v, i) => q + (i ? Math.hypot(v[0] - L[i - 1][0], v[1] - L[i - 1][1], v[2] - L[i - 1][2]) : 0), 0), dice = '\n' + A.join('\n') + '\n---\n' + B.join('\n');
    a.forEach(p => assert.ok(dist(p, b) < 0.03, 'spigoli: ' + p + ' fuori dal profilo di ' + dist(p, b) + dice)); b.forEach(p => assert.ok(dist(p, a) < 0.03, 'spigoli: manca ' + p + ' ' + dist(p, a) + dice)); assert.ok(Math.abs(lungo(a) - lungo(b)) < 0.1, 'lunghezza ' + lungo(a) + ' ' + lungo(b) + dice);
  }
};
const nomi = Object.keys(casi), falliti = {}; let male = 0;
for (let i = 0; i < N; i++) { const k = nomi[i % nomi.length]; try { casi[k](); } catch (e) { male++; if (!falliti[k]) falliti[k] = e.message.slice(0, 900); } }
for (const k in falliti) console.log(k + ': ' + falliti[k] + '\n');
console.log(male ? 'SPECIALI FALLITA: ' + male + ' su ' + N : 'OK speciali: ' + N + ' programmi'); process.exit(male ? 1 : 0);
