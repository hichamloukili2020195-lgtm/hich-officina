// Lathely - motore del tornio: legge il programma ISO, calcola i movimenti (cicli, compensazione raggio, macro)
// e simula l'asportazione del materiale. Interno: X in RAGGIO, Z in mm. Vista: Z verso destra, X verso l'alto.
(function (radice) {
  'use strict';
  const nodo = typeof module !== 'undefined' && module.exports;
  const L = radice.L = radice.L || {};

  const EPS = 1e-6;
  const CASA = { x: 125, z: 150 };             // zero macchina visto dallo zero pezzo (raggio, Z)
  L.RAPIDO = 12000;
  const RAPIDO = 12000;                        // mm/min
  L.CASA = CASA;

  /* ---------- utensili della torretta ---------- */
  // tipo: est, int (lama inclinata), gola, tronca, filest, filint, punta, centro, maschio
  L.UTENSILI = {
    1: { tipo: 'est', nome: 'Sgrossatore 80°', r: 0.8, punta: 80, kr: 95 },
    2: { tipo: 'est', nome: 'Finitore 35°', r: 0.4, punta: 35, kr: 93 },
    3: { tipo: 'gola', nome: 'Gole 3 mm', w: 3, r: 0 },
    4: { tipo: 'filest', nome: 'Filetti esterni 60°', r: 0 },
    5: { tipo: 'punta', nome: 'Punta Ø20', d: 20 },
    6: { tipo: 'int', nome: 'Bareno 80°', r: 0.4, punta: 80, kr: 95, dmin: 16 },
    7: { tipo: 'filint', nome: 'Filetti interni 60°', r: 0, dmin: 16 },
    8: { tipo: 'tronca', nome: 'Troncatore 3 mm', w: 3, r: 0 },
    9: { tipo: 'punta', nome: 'Punta Ø8,5', d: 8.5 },
    10: { tipo: 'maschio', nome: 'Maschio M10', d: 10, p: 1.5 },
    11: { tipo: 'est', nome: 'Finitore 55°', r: 0.8, punta: 55, kr: 93 },
    12: { tipo: 'centro', nome: 'Punta da centro', d: 6 }
  };
  L.copiaUtensili = u => JSON.parse(JSON.stringify(u || L.UTENSILI));
  L.internoTipo = t => t === 'int' || t === 'filint';
  L.assialeTipo = t => t === 'punta' || t === 'centro' || t === 'maschio';

  /* ---------- lettura di una riga ---------- */
  function errore(msg, aiuto) { const e = new Error(msg); e.iso = true; e.aiuto = aiuto || ''; return e; }

  const FUNZ = { SIN: a => Math.sin(a * Math.PI / 180), COS: a => Math.cos(a * Math.PI / 180), TAN: a => Math.tan(a * Math.PI / 180),
    ASIN: a => Math.asin(a) * 180 / Math.PI, ACOS: a => Math.acos(a) * 180 / Math.PI, ATAN: a => Math.atan(a) * 180 / Math.PI,
    SQRT: Math.sqrt, ABS: Math.abs, ROUND: Math.round, FIX: Math.trunc, FUP: a => Math.sign(a) * Math.ceil(Math.abs(a)) };

  // lettore di espressioni: numero, #1, [..], funzioni, + - * / MOD e confronti
  function Lettore(s, vars) {
    let i = 0;
    const T = {
      get i() { return i; }, set i(v) { i = v; },
      sp() { while (s[i] === ' ' || s[i] === '\t') i++; },
      fine() { T.sp(); return i >= s.length; },
      fattore() {
        T.sp();
        if (s[i] === '-') { i++; return -T.fattore(); }
        if (s[i] === '+') { i++; return T.fattore(); }
        if (s[i] === '#') {
          i++; const n = Math.round(T.fattore()); if (!(n >= 0)) throw errore('Variabile # non valida');
          const v = vars[n]; if (v === undefined) throw errore('La variabile #' + n + ' è vuota', 'Assegna un valore prima di usarla, per esempio #' + n + '=10.'); return v;
        }
        if (s[i] === '[') { i++; const v = T.logica(); T.sp(); if (s[i] !== ']') throw errore('Manca la parentesi quadra ]'); i++; return v; }
        const f = /^[A-Z]+(?=\s*\[)/.exec(s.slice(i));
        if (f && FUNZ[f[0]]) {
          i += f[0].length; let v = T.fattore(); T.sp();
          if (f[0] === 'ATAN' && s[i] === '/') { i++; const b = T.fattore(); return Math.atan2(v, b) * 180 / Math.PI; }
          return FUNZ[f[0]](v);
        }
        const m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i));
        if (!m) throw errore(s[i] ? 'Carattere inatteso «' + s[i] + '»' : 'Manca un numero');
        i += m[0].length; T.punto = m[0].includes('.'); return parseFloat(m[0]);
      },
      prod() { let v = T.fattore(); for (;;) { T.sp(); if (s[i] === '*') { i++; v *= T.fattore(); } else if (s[i] === '/') { i++; const d = T.fattore(); if (!d) throw errore('Divisione per zero'); v /= d; } else if (s.startsWith('MOD', i)) { i += 3; v %= T.fattore(); } else return v; } },
      somma() { let v = T.prod(); for (;;) { T.sp(); if (s[i] === '+') { i++; v += T.prod(); } else if (s[i] === '-') { i++; v -= T.prod(); } else return v; } },
      confronto() {
        let v = T.somma(); T.sp(); const m = /^(EQ|NE|GT|GE|LT|LE)/.exec(s.slice(i)); if (!m) return v; i += 2; const b = T.somma();
        const d = v - b, z = Math.abs(d) < 1e-9; return +({ EQ: z, NE: !z, GT: d > 0 && !z, GE: d > 0 || z, LT: d < 0 && !z, LE: d < 0 || z }[m[1]]);
      },
      logica() { let v = T.confronto(); for (;;) { T.sp(); const m = /^(AND|OR)/.exec(s.slice(i)); if (!m) return v; i += m[0].length; const b = T.confronto(); v = +(m[0] === 'AND' ? v && b : v || b); } }
    };
    return T;
  }

  // toglie commenti e barra; torna {s, salta}
  function pulisci(riga) {
    let s = String(riga).replace(/\([^)]*\)?/g, m => ' '.repeat(m.length)).replace(/;.*$/, '').toUpperCase();
    const salta = /^\s*\//.test(s); if (salta) s = s.replace('/', ' ');
    if (/^\s*%/.test(s)) s = '';
    return { s, salta };
  }
  L.pulisci = pulisci;

  // parole della riga: [{l, v, punto, da, a}]
  function parole(s, vars) {
    const T = Lettore(s, vars || {}), r = [];
    while (!T.fine()) {
      const da = T.i; let l = s[da];
      if (l === ',') { if (/^,\s*\d/.test(s.slice(da))) throw errore('Virgola al posto del punto', 'I decimali si scrivono col punto: X50.5'); const c = s.slice(da + 1).match(/^\s*([RCA])/); if (!c) throw errore('Dopo la virgola va C (smusso) o R (raggio)'); l = ',' + c[1]; T.i = da + 1 + c[0].length; }
      else if (/[A-Z]/.test(l)) T.i = da + 1;
      else throw errore('Carattere inatteso «' + l + '»', 'Ogni valore vuole la sua lettera: X30. Z-20.');
      T.punto = false; let v;
      try { v = T.fattore(); } catch (e) { if (/Manca un numero|inatteso/.test(e.message)) throw errore('Dopo la lettera ' + l + ' manca il numero', 'Se hai usato la lettera O al posto dello zero, correggila.'); throw e; }
      r.push({ l, v, punto: T.punto, da, a: T.i });
    }
    return r;
  }
  L.parole = parole;

  /* ---------- geometria di un movimento ---------- */
  // m: {t:'r'|'l'|'a', x0,z0,x1,z1, cx,cz,r,cw}
  function angoli(m) {
    const a0 = Math.atan2(m.x0 - m.cx, m.z0 - m.cz); let a1 = Math.atan2(m.x1 - m.cx, m.z1 - m.cz);
    if (m.cw) { while (a1 > a0 - 1e-9) a1 -= 2 * Math.PI; } else { while (a1 < a0 + 1e-9) a1 += 2 * Math.PI; }
    return [a0, a1];
  }
  function lung(m) {
    if (m.t === 'e' || m.t === 'd') return 0;
    if (m.t === 'a') { const [a, b] = angoli(m); return Math.abs(b - a) * m.r; }
    return Math.hypot(m.x1 - m.x0, m.z1 - m.z0);
  }
  function punto(m, s) {
    if (m.t === 'a') { const [a, b] = angoli(m), k = a + (b - a) * s; return s >= 1 ? { x: m.x1, z: m.z1 } : { x: m.cx + m.r * Math.sin(k), z: m.cz + m.r * Math.cos(k) }; }
    return { x: m.x0 + (m.x1 - m.x0) * s, z: m.z0 + (m.z1 - m.z0) * s };
  }
  function direzione(m, s) {                      // versore {x,z} della direzione
    if (m.t === 'a') { const [a, b] = angoli(m), k = a + (b - a) * s, v = m.cw ? -1 : 1; return { x: v * Math.cos(k), z: -v * Math.sin(k) }; }
    const l = Math.hypot(m.x1 - m.x0, m.z1 - m.z0) || 1; return { x: (m.x1 - m.x0) / l, z: (m.z1 - m.z0) / l };
  }
  L.punto = punto; L.lung = lung;
  function spezza(m) {                            // punti di un movimento (escluso il primo)
    if (m.t !== 'a') return [{ x: m.x1, z: m.z1 }];
    const [a, b] = angoli(m), n = Math.max(6, Math.ceil(Math.abs(b - a) / 0.06)), r = [];
    for (let i = 1; i <= n; i++) r.push(punto(m, i / n)); return r;
  }
  L.spezza = spezza;

  function centroDaR(x0, z0, x1, z1, R, cw) {
    const dx = x1 - x0, dz = z1 - z0, d = Math.hypot(dx, dz), r = Math.abs(R);
    if (d < EPS) throw errore('Arco con R: il punto finale è uguale a quello di partenza');
    if (d > 2 * r + 0.003) throw errore('Arco impossibile: il raggio ' + r + ' è troppo piccolo per unire i due punti', 'La distanza fra i punti è ' + d.toFixed(3) + ' mm: serve un raggio di almeno ' + (d / 2).toFixed(3) + '.');
    const h = Math.sqrt(Math.max(0, r * r - d * d / 4)), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    // sinistra della corda = (-dx, dz) in (z,x)
    const nz = -dx / d, nx = dz / d; let v = cw ? -1 : 1; if (R < 0) v = -v;
    return { cx: mx + nx * h * v, cz: mz + nz * h * v, r };
  }
  L.centroDaR = centroDaR;

  // giri reali del mandrino: s = stato (sp, sm, s, smax, limite), x = raggio
  L.giri = function (s, x) {
    if (!s.sp) return 0; const max = s.limite || 6000, lim = Math.min(s.smax || 1e9, max);
    return s.sm === 96 ? Math.min(lim, 1000 * s.s / (Math.PI * Math.max(0.1, Math.abs(2 * x)))) : Math.min(s.s, max);
  };

  /* ---------- interprete ---------- */
  // opz: {utensili, grezzo, stato, salta, m1, riga (parti dalla riga)}
  L.esegui = function (testo, opz) {
    opz = opz || {};
    const righe = Array.isArray(testo) ? testo : String(testo).split(/\r?\n/);
    const ut = opz.utensili || L.UTENSILI;
    const pul = righe.map(pulisci), nRiga = {}, nDoppi = {}, oRiga = {};
    pul.forEach((p, i) => { let m = /^\s*N\s*(\d+)/.exec(p.s); if (m) { if (nRiga[+m[1]] === undefined) nRiga[+m[1]] = i; else nDoppi[+m[1]] = i; } m = /^\s*O\s*(\d+)/.exec(p.s); if (m) oRiga[+m[1]] = i; });
    let mov = [];
    const allarmi = [], vars = Object.assign({}, opz.vars);
    const st = Object.assign({ x: CASA.x, z: CASA.z, g1: 0, f: 0, fm: 99, s: 0, sm: 97, smax: 0, sp: 0, ut: 0, co: 0, acqua: false, comp: 0, wcs: 54, limite: 6000 }, opz.stato);
    let riga = 0, ciclo = '', cons = {}, fine = false, tempo = 0, foro = null;
    const all = (tipo, msg, aiuto, r) => { r = r === undefined ? riga : r; if (!allarmi.some(a => a.riga === r && a.msg === msg)) allarmi.push({ riga: r, tipo, msg, aiuto: aiuto || '' }); };
    const avv = (m, a) => all('avv', m, a);

    const foto = () => ({ f: st.f, fm: st.fm, s: st.s, sm: st.sm, smax: st.smax, sp: st.sp, ut: st.ut, co: st.co, acqua: st.acqua, comp: st.comp, wcs: st.wcs, limite: st.limite, g1: st.g1 });

    function metti(t, x, z, extra) {
      const m = Object.assign({ t, x0: st.x, z0: st.z, x1: x, z1: z, riga, ciclo, st: foto(), comp: st.comp }, extra);
      if (t !== 'e' && t !== 'd' && lung(m) < 1e-7) { return null; }
      if (t === 'l' && opz.grezzo && z < -opz.grezzo.sporg - 30 && ut[st.ut] && L.assialeTipo(ut[st.ut].tipo)) avv('La punta arriva dentro il mandrino', 'Z' + +z.toFixed(1) + ' è oltre le ganasce: il pezzo sporge ' + opz.grezzo.sporg + ' mm.');
      mov.push(m); st.x = x; st.z = z; return m;
    }
    const evento = (testo, dur, ev) => mov.push({ t: 'e', x0: st.x, z0: st.z, x1: st.x, z1: st.z, riga, ciclo, st: foto(), testo, dur: dur || 0, ev: ev || '' });
    const rap = (x, z, e) => metti('r', x, z, e);
    function lav(x, z, e) { pronto(); return metti('l', x, z, e); }
    function pronto() {
      if (!st.sp) all('err', 'Si lavora con il mandrino fermo', 'Prima di avanzare in lavoro serve M03 (o M04) con i giri S.');
      if (!(st.f > 0)) throw errore('Manca l\'avanzamento F', 'Dopo G01, G02 e G03 la macchina deve sapere a che velocità avanzare: per esempio F0.2.');
      if (!st.ut) all('err', 'Nessun utensile chiamato', 'Prima di lavorare serve T0101 (utensile 1, correttore 1).');
      verso(); const u = ut[st.ut];
      if (u && L.assialeTipo(u.tipo) && st.sm === 96) avv('Foratura con G96: al centro i giri vanno al massimo', 'Con punte e maschi si usano i giri fissi: G97 S800 M03.');
      if (u && (u.tipo === 'est' || u.tipo === 'int') && st.fm === 99 && st.f > 0.8 * u.r && st.f <= 5) avv('Avanzamento F' + st.f + ' troppo alto per il raggio di punta ' + u.r, 'Regola pratica: F al massimo metà del raggio di punta, qui circa F' + +(u.r / 2).toFixed(2) + '.');
      if (st.fm === 99 && st.f > 5) avv('Avanzamento molto alto: F' + st.f + ' mm/giro', 'In G99 la F è in millimetri per giro. Forse volevi G98 (mm/min)?');
    }

    function verso() { const u = ut[st.ut]; if (!u || st.sp !== 4) return; const a = L.assialeTipo(u.tipo); all(a ? 'err' : 'avv', 'Mandrino al contrario (M04)', a ? 'Punte e maschi destri tagliano solo con M03.' : 'Gli utensili di questa torretta tagliano con M03. M04 serve solo se l\'inserto è montato rovesciato.'); }

    function smussi(E, C, R) {                      // ,C e ,R fra due rette: si applicano al movimento dopo
      cons.ang = C !== undefined ? { c: C } : { r: R }; cons.angMov = E; }
    function applicaAngolo(nuovo) {
      const a = cons.ang, m = cons.angMov; if (!a) return; cons.ang = null;
      if (!nuovo || m.t !== 'l' || nuovo.t !== 'l') { avv('Lo smusso o il raccordo automatico vuole due rette di seguito'); return; }
      const d1 = direzione(m, 1), d2 = direzione(nuovo, 0), px = m.x1, pz = m.z1;
      const cosi = -(d1.x * d2.x + d1.z * d2.z), ang = Math.acos(Math.max(-1, Math.min(1, cosi)));
      if (ang > Math.PI - 1e-3 || ang < 1e-3) { avv('Lo smusso o il raccordo automatico vuole due rette non allineate'); return; }
      const t = a.c !== undefined ? a.c : a.r / Math.tan(ang / 2);
      if (t > lung(m) + EPS || t > lung(nuovo) + EPS) throw errore('Smusso o raccordo più lungo del tratto', 'Accorcia il valore dopo ,C o ,R.');
      const ax = px - d1.x * t, az = pz - d1.z * t, bx = px + d2.x * t, bz = pz + d2.z * t;
      m.x1 = ax; m.z1 = az; nuovo.x0 = bx; nuovo.z0 = bz;
      const base = Object.assign({}, m, { x0: ax, z0: az, x1: bx, z1: bz });
      if (a.c !== undefined) base.t = 'l';
      else { const cw = d1.z * d2.x - d1.x * d2.z < 0, c = centroDaR(ax, az, bx, bz, a.r, cw); Object.assign(base, { t: 'a', cx: c.cx, cz: c.cz, r: a.r, cw }); }
      mov.splice(mov.indexOf(nuovo), 0, base);
    }

    // raccoglie il profilo da N(P) a N(Q) partendo dal punto attuale
    function profilo(P, Q) {
      const a = nRiga[P], b = nRiga[Q];
      if (a === undefined || b === undefined) throw errore('Non trovo le righe N' + P + ' e N' + Q + ' del profilo', 'I numeri P e Q del ciclo devono essere uguali alle righe N che aprono e chiudono il profilo.');
      for (const q of [P, Q]) if (nDoppi[q] !== undefined) avv('N' + q + ' è scritto due volte nel programma', 'Il ciclo prende la prima riga N' + q + ': cambia numero all\'altra (riga ' + (nDoppi[q] + 1) + ').');
      if (b < a) throw errore('Il profilo finisce prima di cominciare', 'P è la prima riga del profilo, Q l\'ultima.');
      const salvaMov = mov, salva = Object.assign({}, st), salvaRiga = riga, salvaCiclo = ciclo; mov = []; ciclo = '';
      let el;
      try { for (riga = a; riga <= b; riga++) blocco(pul[riga].s, true); applicaAngolo(null); el = mov.filter(m => m.t !== 'e' && m.t !== 'd'); }
      finally { mov = salvaMov; riga = salvaRiga; ciclo = salvaCiclo; cons.compFine = st.comp; cons.fFine = st.f; Object.assign(st, salva); }
      if (el.length < 2) throw errore('Il profilo fra N' + P + ' e N' + Q + ' è vuoto');
      return { el, fine: b };
    }
    const sposta = (m, dx, dz) => { const c = Object.assign({}, m, { x0: m.x0 + dx, x1: m.x1 + dx, z0: m.z0 + dz, z1: m.z1 + dz }); if (m.t === 'a') { c.cx = m.cx + dx; c.cz = m.cz + dz; } return c; };
    function segui(el, dx, dz, F, comp) {            // ripete gli elementi del profilo spostati
      el.forEach((m, i) => {
        const c = sposta(m, dx, dz); if (F) st.f = F; else if (m.st.f) st.f = m.st.f;
        if (m.t !== 'r') pronto();
        metti(i === 0 ? m.t : m.t, c.x1, c.z1, { cx: c.cx, cz: c.cz, r: c.r, cw: c.cw, comp: comp ? m.comp : 0, riga: comp ? m.riga : riga });
      });
    }

    function g71(g, w) {                             // sgrossatura longitudinale (71) o frontale (72)
      const lungo = g === 71;
      if (w.P === undefined || w.Q === undefined) {
        const p = Math.abs(lungo ? (w.U || 0) : (w.W || 0)); if (!(p > 0)) throw errore('G' + g + ': manca la profondità di passata', lungo ? 'Prima riga: G71 U2. R1.' : 'Prima riga: G72 W1.5 R0.5');
        cons.ap = p; cons.stacco = w.R === undefined ? 0.5 : Math.abs(w.R); return;
      }
      if (!cons.ap) throw errore('G' + g + ': manca la prima riga con la profondità di passata', lungo ? 'Prima di questa riga scrivi G71 U2. R1.' : 'Prima di questa riga scrivi G72 W1.5 R0.5');
      const A = { x: st.x, z: st.z }, { el, fine: b } = profilo(w.P, w.Q), F = st.f;
      const p1 = el[0], int = lungo ? p1.x1 > A.x + EPS : el.some(m => m.x1 > A.x + EPS);
      const u = (w.U || 0) / 2, wz = w.W || 0;
      if (int && u > 0) all('err', 'Interno con sovrametallo positivo', 'Nei fori il sovrametallo in X va scritto negativo (U-0.4), altrimenti la sgrossatura mangia la finitura.');
      if (!int && u < 0) all('err', 'Esterno con sovrametallo negativo', 'All\'esterno il sovrametallo in X è positivo: U0.5.');
      if (lungo && Math.abs(p1.z1 - p1.z0) > 0.001) all('err', 'G71: la prima riga del profilo deve muovere solo X', 'Scrivi solo la X nella riga N' + w.P + ', la Z viene dopo.');
      if (!lungo && Math.abs(p1.x1 - p1.x0) > 0.001) all('err', 'G72: la prima riga del profilo deve muovere solo Z', 'Scrivi solo la Z nella riga N' + w.P + '.');
      const resto = el.slice(1), pt = [{ x: p1.x1 + u, z: p1.z1 + wz }];
      resto.forEach(m => spezza(m).forEach(q => pt.push({ x: q.x + u, z: q.z + wz })));
      const s = int ? -1 : 1;
      if (lungo) for (let i = 1; i < pt.length; i++) if (s * (pt[i].x - pt[i - 1].x) < -0.002) { all('err', 'Il profilo torna indietro in X: G71 non lo può sgrossare', 'G71 semplice vuole diametri sempre crescenti (esterno) o decrescenti (interno). Gole e rientranze si fanno dopo, con un altro utensile.'); break; }
      const e = cons.stacco; ciclo = 'G' + g;
      if (lungo) {
        const zp = A.z, xf = pt[0].x, n = Math.ceil(Math.abs(A.x - xf) / cons.ap - 1e-6);
        for (let k = 1; k <= n; k++) {
          const xl = k === n ? xf : A.x - s * cons.ap * k; let zc = pt[pt.length - 1].z;
          for (let i = 1; i < pt.length; i++) { const p = pt[i - 1], q = pt[i]; if (s * (q.x - xl) > 1e-7) { zc = Math.abs(q.x - p.x) < 1e-9 ? p.z : p.z + (q.z - p.z) * Math.max(0, (xl - p.x) / (q.x - p.x)); break; } }
          if (zc >= zp - 1e-6) continue;
          if (p1.t === 'r') rap(xl, zp, { comp: 0 }); else lav(xl, zp, { comp: 0 });
          lav(xl, zc, { comp: 0 }); lav(xl + s * e, Math.min(zp, zc + e), { comp: 0 }); rap(xl + s * e, zp, { comp: 0 });
        }
        rap(A.x, A.z, { comp: 0 });
      } else {
        const zf = pt[0].z, n = Math.ceil(Math.abs(A.z - zf) / cons.ap - 1e-6);
        for (let k = 1; k <= n; k++) {
          const zl = k === n ? zf : A.z - cons.ap * k; let xc = pt[pt.length - 1].x;
          for (let i = 1; i < pt.length; i++) { const p = pt[i - 1], q = pt[i]; if (q.z - zl > 1e-7) { xc = Math.abs(q.z - p.z) < 1e-9 ? p.x : p.x + (q.x - p.x) * Math.max(0, (zl - p.z) / (q.z - p.z)); break; } }
          rap(A.x, zl, { comp: 0 }); lav(xc, zl, { comp: 0 }); lav(xc + s * e, zl + e, { comp: 0 }); rap(A.x, zl + e, { comp: 0 });
        }
        rap(A.x, A.z, { comp: 0 });
      }
      segui(el, u, wz, F, false);                    // passata lungo il profilo, col sovrametallo
      if (lungo) { rap(st.x + s * 0.5, st.z, { comp: 0 }); if (int) rap(st.x, A.z, { comp: 0 }); else rap(Math.max(st.x, A.x), st.z, { comp: 0 }); }
      rap(st.x, A.z, { comp: 0 }); rap(A.x, A.z, { comp: 0 });
      st.f = F; ciclo = ''; return b;
    }
    function g73(w) {
      if (w.P === undefined) { cons.g73 = { u: (w.U || 0) / 1, w: w.W || 0, n: Math.max(1, Math.round(w.R || 1)) }; return; }
      if (!cons.g73) throw errore('G73: manca la prima riga (G73 U W R)');
      const A = { x: st.x, z: st.z }, { el, fine: b } = profilo(w.P, w.Q), c = cons.g73, u = (w.U || 0) / 2, wz = w.W || 0, F = st.f; ciclo = 'G73';
      for (let i = 0; i < c.n; i++) { const k = c.n > 1 ? 1 - i / (c.n - 1) : 0; segui(el, c.u * k + u, c.w * k + wz, F, false); rap(Math.max(st.x, A.x + c.u * k), st.z, { comp: 0 }); rap(st.x, A.z + c.w * k, { comp: 0 }); }
      rap(A.x, A.z, { comp: 0 }); st.f = F; ciclo = ''; return b;
    }
    function g70(w) {
      if (w.P === undefined || w.Q === undefined) throw errore('G70 vuole P e Q', 'G70 P10 Q20 finisce il profilo fra N10 e N20.');
      const A = { x: st.x, z: st.z }, F = st.f, { el } = profilo(w.P, w.Q), int = el[0].x1 > A.x + EPS; ciclo = 'G70';
      segui(el, 0, 0, 0, true); const cf = cons.compFine; st.comp = 0;
      if (int) { rap(st.x, A.z); } else rap(Math.max(A.x, st.x), st.z);
      rap(st.x, A.z); rap(A.x, A.z); st.comp = cf; if (F && !st.f) st.f = F; ciclo = '';
    }
    const micron = (w, k, nome) => { const p = w[k]; if (p === undefined) return 0; if (w['.' + k]) { all('err', nome + ': ' + k + ' va scritto in micron, senza punto', k + p + ' si scrive ' + k + Math.round(p * 1000) + '.'); return Math.abs(p); } return Math.abs(p) / 1000; };
    function g75(g, w) {
      if (w.X === undefined && w.Z === undefined && w.U === undefined && w.W === undefined) { cons.sc = Math.abs(w.R || 0.5); return; }
      const A = { x: st.x, z: st.z }, B = arrivo(w), P = micron(w, 'P', 'G' + g), Q = micron(w, 'Q', 'G' + g), sc = cons.sc || 0.5; ciclo = 'G' + g;
      const assi = g === 75 ? [B.x - A.x, B.z - A.z, P, Q] : [B.z - A.z, B.x - A.x, Q, P];
      const [prof, lato, pp, ql] = assi, passi = ql > 0 && Math.abs(lato) > EPS ? Math.ceil(Math.abs(lato) / ql - 1e-6) : 0, sg = Math.sign(prof);
      if (!pp) avv('G' + g + ': manca il passo di rottura truciolo ' + (g === 75 ? 'P' : 'Q'), 'Senza, l\'utensile scende tutto in un colpo.');
      const vai = (a, b, r) => g === 75 ? (r ? rap(A.x + a, A.z + b) : lav(A.x + a, A.z + b)) : (r ? rap(A.x + b, A.z + a) : lav(A.x + b, A.z + a));
      for (let k = 0; k <= passi; k++) {
        const l = passi ? Math.sign(lato) * Math.min(Math.abs(lato), ql * k) : 0; vai(0, l, true); let p = 0;
        while (Math.abs(p) < Math.abs(prof) - EPS) { p = sg * Math.min(Math.abs(prof), Math.abs(p) + (pp || Math.abs(prof))); vai(p, l); if (Math.abs(p) < Math.abs(prof) - EPS) vai(p - sg * sc, l, true); }
        vai(0, l, true);
      }
      rap(A.x, A.z); ciclo = '';
    }
    function passataFiletto(x, z, F, A, chX, dzf, R) {   // una passata: discesa, filetto, uscita, ritorno. R = differenza di raggio fra partenza e fine
      if (!st.sp) pronto(); verso(); if (st.sm === 96) avv('Filetto con G96: i giri cambiano da una passata all\'altra', 'Per filettare usa G97, giri fissi.');
      if (!(F > 0)) throw errore('Manca il passo del filetto', 'Nei cicli di filettatura F è il passo: F1.5.');
      const s = Math.sign(A.x - x) || 1, dir = Math.sign(z - A.z) || -1;
      const z0 = A.z + (dzf || 0), lun = Math.abs(z - z0); R = R || 0; if (chX >= lun) { all('err', 'Filetto troppo corto: l\'uscita è lunga ' + +chX.toFixed(2) + ' mm e il tratto solo ' + +lun.toFixed(2), 'Parti più lontano dal pezzo o allunga la Z.'); chX = 0; }
      rap(x + R, z0);
      const fx = st.f; st.f = F;
      if (chX) { const k = R * chX / lun; metti('l', x + k, z - dir * chX, { fil: F }); metti('l', x + k + s * chX, z, { fil: F, uscita: 1 }); } else metti('l', x, z, { fil: F });
      st.f = fx; rap(A.x, st.z); rap(A.x, A.z);
    }
    function g76(w) {
      if (w.X === undefined && w.U === undefined) {
        const s = String(Math.round(w.P || 0)).padStart(6, '0'); if (!w['.P'] && w.P === undefined) throw errore('G76: manca P nella prima riga', 'G76 P021060 Q100 R0.05: 02 finiture, 10 uscita, 60 gradi.');
        cons.g76 = { fin: +s.slice(-6, -4) || 1, usc: +s.slice(-4, -2) / 10, ang: +s.slice(-2), min: micron(w, 'Q', 'G76'), res: Math.abs(w.R || 0) }; return;
      }
      const c = cons.g76; if (!c) throw errore('G76: manca la prima riga', 'G76 vuole due righe: la prima con P Q R, la seconda con X Z P Q F.');
      const A = { x: st.x, z: st.z }, B = arrivo(w), H = micron(w, 'P', 'G76'), q1 = micron(w, 'Q', 'G76'), F = w.F;
      if (!(H > 0)) throw errore('G76: manca P, l\'altezza del filetto', 'P in micron: per passo 1,5 è circa P920.');
      if (!(q1 > 0)) throw errore('G76: manca Q, la prima passata', 'Q in micron: per esempio Q300.');
      if (!(F > 0)) throw errore('G76: manca F, il passo del filetto');
      const int = B.x > A.x, s = int ? -1 : 1, cima = B.x + s * H, tn = Math.tan(c.ang * Math.PI / 360); ciclo = 'G76';
      let d = 0, n = 0; const prof = [], meta = H - c.res;
      while (d < meta - EPS && n < 200) { n++; let dn = q1 * Math.sqrt(n); if (dn - d < c.min) dn = d + c.min; d = Math.min(meta, dn); prof.push(d); }
      for (let i = 1; i <= c.fin; i++) prof.push(meta + c.res * i / c.fin);
      prof.forEach((p, i) => passataFiletto(cima - s * p, B.z, F, A, c.usc * F, -Math.min(p, meta) * tn, w.R));
      filetto({ x: B.x, z1: A.z, z2: B.z, p: F, int, h: H }); ciclo = ''; cons.nfil = prof.length;
    }
    function filetto(o) { mov.push({ t: 'e', x0: st.x, z0: st.z, x1: st.x, z1: st.z, riga, ciclo, st: foto(), testo: '', dur: 0, ev: 'filetto', fil: o }); }

    function arrivo(w) {
      if (w.X !== undefined && w.U !== undefined || w.Z !== undefined && w.W !== undefined) throw errore('Stesso asse scritto due volte (X con U, oppure Z con W)', 'X e Z sono assolute, U e W incrementali: usane una per asse.');
      return { x: w.X !== undefined ? w.X / 2 : st.x + (w.U || 0) / 2, z: w.Z !== undefined ? w.Z : st.z + (w.W || 0) };
    }
    function forare(w) {
      const f = foro; if (w.Z !== undefined || w.W !== undefined) f.z = arrivo({ Z: w.Z, W: w.W }).z; if (w.R !== undefined) f.R = w.R; if (w.Q !== undefined) f.q = micron(w, 'Q', 'G83'); if (w.P !== undefined) f.p = w.P / 1000;
      if (f.z === undefined) throw errore('G' + f.g + ': manca la profondità Z');
      if (w.X !== undefined && Math.abs(w.X) > EPS || Math.abs(st.x) > 1e-4 && w.X === undefined) avv('La punta non è al centro', 'Per forare sul tornio la punta va a X0.');
      if (w.X !== undefined) rap(w.X / 2, st.z);
      const z0 = st.z, zr = z0 + (f.R || 0); ciclo = 'G' + f.g; if (zr !== z0) rap(st.x, zr);
      if (f.g === 84) { const p = st.fm === 99 ? st.f : st.s > 0 ? st.f / st.s : 0; lav(st.x, f.z, { fil: p || 1 }); evento('Inversione mandrino', 0.4); lav(st.x, zr, { fil: p || 1 }); const t = ut[st.ut]; if (t && t.tipo === 'maschio') { if (p && Math.abs(p - t.p) > 0.01) all('err', 'Maschiatura: F' + st.f + ' non segue il passo del maschio (' + t.p + ')', st.fm === 99 ? 'In G99 la F deve essere uguale al passo, altrimenti il maschio si rompe.' : 'In G98 la F è passo × giri: qui F' + +(t.p * st.s).toFixed(1) + '.'); filetto({ x: t.d / 2, z1: zr, z2: f.z, p: t.p, int: true, h: t.p * 0.54 }); } else avv('G84 vuole un maschio', 'Chiama l\'utensile maschio.'); }
      else if (f.g === 85) { lav(st.x, f.z); lav(st.x, zr); }
      else {
        let z = zr; const q = f.q || 1e9;
        while (z > f.z + EPS) { const zn = Math.max(f.z, z - q); lav(st.x, zn); z = zn; if (z > f.z + EPS) { rap(st.x, zr); rap(st.x, z + 0.5); } }
        if (f.p) evento('Sosta ' + f.p + ' s', f.p); rap(st.x, zr);
      }
      if (zr !== z0) rap(st.x, z0); ciclo = '';
    }

    const G_NOTI = new Set([0, 1, 2, 3, 4, 10, 17, 18, 19, 20, 21, 22, 23, 28, 30, 32, 33, 40, 41, 42, 50, 53, 54, 55, 56, 57, 58, 59, 64, 65, 70, 71, 72, 73, 74, 75, 76, 80, 83, 84, 85, 90, 92, 94, 96, 97, 98, 99]);
    const M_NOTI = new Set([0, 1, 2, 3, 4, 5, 8, 9, 10, 11, 13, 14, 19, 23, 24, 30, 41, 42, 68, 69, 98, 99, 7]);
    let puntoVisto = false;
    const casa = () => (opz.casa && opz.casa[st.ut]) || CASA;

    function blocco(s, inProfilo) {
      let k = s.replace(/^\s*N\s*\d+/, m => ' '.repeat(m.length)); if (!k.trim()) return;
      if (/^\s*O\s*\d+/.test(k)) return;
      // macro
      let mm = /^\s*#/.exec(k);
      if (mm) { const T = Lettore(k, vars); T.sp(); T.i++; const n = Math.round(T.fattore()); T.sp(); if (k[T.i] !== '=') throw errore('Dopo #' + n + ' serve il segno ='); T.i++; vars[n] = T.somma(); if (!T.fine()) throw errore('Espressione non chiara dopo #' + n); return; }
      if ((mm = /^\s*IF\s*(?=\[)/.exec(k))) { const T = Lettore(k, vars); T.i = mm[0].length; const v = T.fattore(); const r = k.slice(T.i); const g = /^\s*GOTO\s*(\d+)/.exec(r), th = /^\s*THEN\s*(#.*)/.exec(r); if (g) return v ? { vai: +g[1] } : undefined; if (th) return v ? blocco(th[1], inProfilo) : undefined; throw errore('Dopo IF[...] serve GOTO oppure THEN'); }
      if ((mm = /^\s*GOTO\s*(\d+)/.exec(k))) return { vai: +mm[1] };
      if ((mm = /^\s*WHILE\s*(?=\[)/.exec(k))) { const T = Lettore(k, vars); T.i = mm[0].length; const v = T.fattore(), d = /^\s*DO\s*(\d+)/.exec(k.slice(T.i)); if (!d) throw errore('Dopo WHILE[...] serve DO1'); return { mentre: +d[1], v }; }
      if ((mm = /^\s*END\s*(\d+)/.exec(k))) return { finem: +mm[1] };

      const p = parole(k, vars), w = {}, G = [], M = [];
      for (const q of p) {
        if (q.l === 'G') G.push(Math.round(q.v * 10) / 10); else if (q.l === 'M') M.push(q.v);
        else { if (w[q.l] !== undefined) throw errore('La lettera ' + q.l + ' è scritta due volte nella stessa riga'); w[q.l] = q.v; if (q.punto) w['.' + q.l] = true; }
      }
      for (const g of G) if (!G_NOTI.has(g)) throw errore('G' + g + ' non esiste su questo tornio', 'Guarda la tabella dei codici G.');
      for (const m of M) if (!M_NOTI.has(m)) avv('M' + m + ' dipende dalla macchina: qui non fa niente');
      if (!puntoVisto) for (const q of p) if ('XZUW'.includes(q.l) && !q.punto && q.v && /^[-+ ]*\d/.test(k.slice(q.da + 1)) && ![71, 72, 73, 74, 75, 76].some(g => G.includes(g))) { puntoVisto = true; avv(q.l + q.v + ' è scritto senza punto', 'Su molte macchine ' + q.l + q.v + ' senza punto vale ' + (q.v / 1000) + ' mm. Scrivi sempre ' + q.l + q.v + '.'); break; }

      // modali
      const has = g => G.includes(g);
      if (has(20)) throw errore('G20 mette la macchina in pollici', 'In Lathely si lavora in millimetri: usa G21.');
      if (has(98)) { if (st.fm !== 98) st.f = 0; st.fm = 98; } if (has(99)) { if (st.fm !== 99) st.f = 0; st.fm = 99; }
      for (const g of G) if (g >= 54 && g <= 59) st.wcs = g;
      if (has(40)) st.comp = 0; if (has(41)) st.comp = 41; if (has(42)) st.comp = 42;
      const cicloFil = has(76) || has(92) || has(32) || has(33) || (st.g1 === 92 && !G.some(g => [0, 1, 2, 3, 90, 94].includes(g)));
      if (w.F !== undefined && !has(76) && !cicloFil) st.f = w.F;
      if (w.T !== undefined) {
        let t = Math.round(w.T), n = t >= 100 ? Math.floor(t / 100) : t, c = t >= 100 ? t % 100 : 0;
        if (n !== st.ut && n) {
          if (!ut[n]) throw errore('T' + n + ': in torretta non c\'è questo utensile');
          const gr = opz.grezzo; if (gr && st.z < (gr.sovr || 0) + 5 && st.x < gr.d / 2 + 10) all('err', 'Cambio utensile troppo vicino al pezzo', 'La torretta gira e può urtare. Prima allontanati: G00 X200. Z100. oppure G28 U0 W0.');
          if (opz.casa) { const a = opz.casa[st.ut] || CASA, b = opz.casa[n] || CASA; st.x += b.x - a.x; st.z += b.z - a.z; }
          st.ut = n; st.co = c; evento('Utensile T' + String(n).padStart(2, '0') + ' · ' + ut[n].nome, 1.5, 'ut');
        } else st.co = c;
        if (!c && n) avv('T' + String(t).padStart(2, '0') + ': correttore mancante', 'Scrivi T' + String(n).padStart(2, '0') + String(n).padStart(2, '0') + ': prime due cifre utensile, ultime due correttore.');
        else if (c && c !== n) avv('Utensile ' + n + ' con correttore ' + c, 'È permesso, ma di solito si usa lo stesso numero per non confondersi.');
      }
      if (has(50)) { if (w.S !== undefined) { st.smax = w.S; evento('Giri massimi ' + w.S, 0); } else if (w.X !== undefined || w.Z !== undefined) avv('G50 con X e Z sposta lo zero: è un vecchio metodo', 'Oggi si usa G54.'); return; }
      const m3 = M.includes(3) || M.includes(4) || M.includes(13) || M.includes(14);
      if (has(96)) { st.sm = 96; if (w.S === undefined) avv('G96 senza S', 'In G96 la S è la velocità di taglio in m/min.'); }
      if (has(97)) { if (st.sm === 96 && w.S === undefined) avv('G97 senza S', 'Passando ai giri fissi scrivi sempre quanti: G97 S800.'); st.sm = 97; }
      if (w.S !== undefined) st.s = w.S;
      if (st.sm === 97 && w.S > st.limite) avv('S' + w.S + ' è oltre il massimo di questa macchina', 'Il mandrino si ferma a ' + st.limite + ' giri al minuto.');
      if (m3) { st.sp = M.includes(4) || M.includes(14) ? 4 : 3; if (!(st.s > 0)) all('err', 'Mandrino in moto senza giri S', 'Scrivi per esempio G97 S1000 M03.'); evento('Mandrino in moto', 0.8, 'mand'); }
      if ((has(96) || m3) && st.sm === 96 && !st.smax) avv('G96 senza limite di giri', 'Vicino al centro i giri salgono al massimo. Metti prima G50 S2500: è una regola di sicurezza.');
      if (M.includes(8) || M.includes(7) || M.includes(13)) { st.acqua = true; evento('Refrigerante acceso', 0.2, 'acqua'); }

      const assi = ['X', 'Z', 'U', 'W'].some(a => w[a] !== undefined);
      let gg = null; for (const g of G) if ([0, 1, 2, 3, 32, 33, 90, 92, 94].includes(g)) { if (gg !== null) throw errore('Due movimenti nella stessa riga: G' + gg + ' e G' + g); gg = g; st.g1 = g; foro = null; }
      if (has(80)) { foro = null; st.g1 = 0; }
      const una = G.find(g => [4, 10, 28, 30, 53, 65, 70, 71, 72, 73, 74, 75, 76].includes(g));
      const dril = G.find(g => g >= 83 && g <= 85);
      if (una !== undefined && una >= 70 && inProfilo) throw errore('Un ciclo non può stare dentro il profilo');
      if (una !== undefined && una >= 70 && una <= 76) applicaAngolo(null);
      let salto;
      if (una === 4) { const t = w.X !== undefined ? w.X : w.U !== undefined ? w.U : (w.P || 0) / 1000; if (!t) avv('G04 senza tempo', 'G04 X1. ferma un secondo; G04 P1000 lo stesso in millisecondi.'); else if (t > 60) avv('Sosta di ' + t + ' secondi', 'G04 X e G04 U sono in secondi: G04 X0.5 è mezzo secondo.'); mov.push({ t: 'd', x0: st.x, z0: st.z, x1: st.x, z1: st.z, riga, ciclo, st: foto(), dur: t, testo: 'Sosta ' + t + ' s' }); }
      else if (una === 28 || una === 30) { if (!assi) avv('G28 senza assi', 'G28 U0 W0 manda X e Z allo zero macchina.'); const B = arrivo(w); if (assi) { const K = casa(); rap(B.x, B.z); rap(w.X !== undefined || w.U !== undefined ? K.x : st.x, w.Z !== undefined || w.W !== undefined ? K.z : st.z); } }
      else if (una === 53) rap(w.X !== undefined ? casa().x + w.X / 2 : st.x, w.Z !== undefined ? casa().z + w.Z : st.z);
      else if (una === 71 || una === 72) salto = g71(una, w);
      else if (una === 73) salto = g73(w);
      else if (una === 70) g70(w);
      else if (una === 74 || una === 75) g75(una, w);
      else if (una === 76) g76(w);
      else if (dril !== undefined) { foro = { g: dril }; forare(w); }
      else if (foro && assi) forare(w);
      else if (assi || (w.I !== undefined || w.K !== undefined) && (st.g1 === 2 || st.g1 === 3)) {
        const g = st.g1, B = arrivo(w); let nuovo;
        if (g <= 33) cons.z90 = cons.x90 = cons.r90 = cons.z92 = cons.r92 = undefined;   // un altro G di movimento cancella i valori dei cicli G90, G92, G94
        if (g === 0) { nuovo = rap(B.x, B.z); }
        else if (g === 1) nuovo = lav(B.x, B.z);
        else if (g === 2 || g === 3) {
          pronto(); let c;
          if (w.R !== undefined) c = centroDaR(st.x, st.z, B.x, B.z, w.R, g === 2);
          else if (w.I !== undefined || w.K !== undefined) { const cx = st.x + (w.I || 0), cz = st.z + (w.K || 0), r = Math.hypot(st.x - cx, st.z - cz), r2 = Math.hypot(B.x - cx, B.z - cz); if (Math.abs(r - r2) > 0.02) throw errore('Arco sbagliato: con I e K il punto finale non sta sul cerchio (differenza ' + Math.abs(r - r2).toFixed(3) + ' mm)', 'I e K vanno dal punto di partenza al centro: I è in raggio, non in diametro.'); c = { cx, cz, r }; }
          else throw errore('Arco senza raggio', 'G02 e G03 vogliono R (raggio) oppure I e K (centro).');
          nuovo = metti('a', B.x, B.z, { cx: c.cx, cz: c.cz, r: c.r, cw: g === 2 });
        }
        else if (g === 32 || g === 33) { const F = w.F || cons.f32; cons.f32 = F; if (!(F > 0)) throw errore('G32 vuole F, il passo'); const fx = st.f; st.f = F; if (!st.sp) pronto(); nuovo = metti('l', B.x, B.z, { fil: F }); st.f = fx; if (nuovo && Math.abs(nuovo.z1 - nuovo.z0) > F) filetto({ x: B.x, z1: nuovo.z0, z2: B.z, p: F, int: L.internoTipo((ut[st.ut] || {}).tipo), h: 0 }); }
        else if (g === 92) {
          const A = { x: st.x, z: st.z }; if (w.F !== undefined) cons.f92 = w.F; if (w.Z !== undefined || w.W !== undefined) cons.z92 = B.z; const z = cons.z92, F = cons.f92; if (z === undefined) throw errore('G92: manca Z, la fine del filetto');
          ciclo = 'G92'; if (w.R !== undefined) cons.r92 = w.R; passataFiletto(B.x, z, F, A, F * 0.5, 0, cons.r92 || 0); filetto({ x: B.x, z1: A.z, z2: z, p: F, int: B.x > A.x, h: 0 }); ciclo = '';
        }
        else if (g === 90 || g === 94) {
          const A = { x: st.x, z: st.z }; ciclo = 'G' + g; if (w.Z !== undefined || w.W !== undefined) cons.z90 = B.z; if (w.X !== undefined || w.U !== undefined) cons.x90 = B.x; const z = cons.z90, x = cons.x90; if (w.R !== undefined) cons.r90 = w.R; const R = cons.r90 || 0;
          if (z === undefined || x === undefined) throw errore('G' + g + ' vuole X e Z');
          if (g === 90) { rap(x + R, A.z); lav(x, z); lav(A.x, z); rap(A.x, A.z); } else { rap(A.x, z + R); lav(x, z); lav(x, A.z); rap(A.x, A.z); }
          ciclo = '';
        }
        if (nuovo) { applicaAngolo(nuovo); if (w[',C'] !== undefined || w[',R'] !== undefined) smussi(nuovo, w[',C'], w[',R']); }
      }
      else if (gg !== null && w.F === undefined && gg > 1) avv('G' + gg + ' senza coordinate');

      if (M.includes(9)) { st.acqua = false; evento('Refrigerante spento', 0.1, 'acqua'); }
      if (M.includes(5)) { st.sp = 0; evento('Mandrino fermo', 0.8, 'mand'); }
      if (M.includes(0)) evento('Stop programmato M00', 0, 'stop');
      if (M.includes(1)) evento('Stop opzionale M01', 0, 'stopopz');
      if (M.includes(98)) return { sotto: w.P, l: w.L };
      if (M.includes(99)) return { torna: true, p: w.P };
      if (M.includes(30) || M.includes(2)) { st.sp = 0; st.acqua = false; evento('Fine programma', 0, 'fine'); return { fine: true }; }
      if (salto !== undefined) return { dopo: salto };
    }

    const pila = []; let i = opz.riga || 0, giri = 0;
    const primaO = pul.findIndex(p => /^\s*O\s*\d+/.test(p.s));
    let errFatale = null;
    while (i < righe.length && !fine) {
      if (++giri > 60000 || mov.length > 60000) { riga = i; all('err', 'Il programma non finisce mai', 'Controlla i cicli WHILE, i GOTO e le ripetizioni.'); break; }
      riga = i;
      if (pul[i].salta && opz.salta) { i++; continue; }
      let r;
      try { r = blocco(pul[i].s, false); }
      catch (e) { if (!e.iso) throw e; all('err', e.message, e.aiuto); errFatale = i; break; }
      i++;
      if (!r) continue;
      try {
        if (r.dopo !== undefined) i = r.dopo + 1;
        else if (r.vai !== undefined) { if (nRiga[r.vai] === undefined) throw errore('GOTO ' + r.vai + ': non c\'è la riga N' + r.vai); i = nRiga[r.vai]; }
        else if (r.mentre !== undefined) { if (!r.v) { let j = i; while (j < righe.length && !new RegExp('^\\s*END\\s*' + r.mentre + '\\b').test(pul[j].s)) j++; if (j >= righe.length) throw errore('Manca END' + r.mentre); i = j + 1; } }
        else if (r.finem !== undefined) { let j = i - 2; while (j >= 0 && !new RegExp('DO\\s*' + r.finem + '\\b').test(pul[j].s)) j--; if (j < 0) throw errore('END' + r.finem + ' senza WHILE'); i = j; }
        else if (r.sotto !== undefined) {
          let P = Math.round(r.sotto), rip = r.l || 1; if (oRiga[P] === undefined && P > 9999) { rip = Math.floor(P / 10000); P = P % 10000; }
          if (oRiga[P] === undefined) throw errore('Sottoprogramma O' + P + ' non trovato', 'Scrivilo sotto M30, comincia con O' + P + ' e finisce con M99.');
          if (pila.length > 3) throw errore('Troppi sottoprogrammi uno dentro l\'altro'); pila.push({ i, da: oRiga[P] + 1, rip }); i = oRiga[P] + 1;
        }
        else if (r.torna) { const f = pila[pila.length - 1]; if (!f) { avv('M99 nel programma principale: ricomincia da capo', 'Si usa con la barra. Qui ci fermiamo dopo un pezzo.'); fine = true; } else if (--f.rip > 0) i = f.da; else { pila.pop(); i = f.i; if (r.p !== undefined) { const n = Math.round(r.p); if (nRiga[n] === undefined) throw errore('M99 P' + n + ': non c\'è la riga N' + n); i = nRiga[n]; } } }
        else if (r.fine) fine = true;
      } catch (e) { if (!e.iso) throw e; riga = i - 1; all('err', e.message, e.aiuto); errFatale = i - 1; break; }
    }
    if (cons.ang) avv('Smusso o raccordo automatico senza il tratto dopo');
    if (!fine && errFatale === null && !opz.mdi && righe.some(r => r.trim())) all('avv', 'Manca M30 alla fine', 'M30 chiude il programma, ferma tutto e torna all\'inizio.', righe.length - 1);
    try { compensa(mov, ut, (r, m, a, t) => all(t || 'err', m, a, r)); } catch (e) { if (!e.iso) throw e; all('err', e.message, e.aiuto); }
    for (const m of mov) { m.dur = durata(m); tempo += m.dur; }
    return { mov, allarmi, st, vars, tempo, righe, fatale: errFatale, primaO };
  };

  function durata(m) {
    if (m.t === 'e' || m.t === 'd') return m.dur || 0;
    const l = lung(m); if (m.t === 'r') return l / RAPIDO * 60 + 0.02;
    if (m.st.fm === 98 && !m.fil) return m.st.f > 0 ? l / m.st.f * 60 : 0;
    let t = 0; const f = m.fil || m.st.f, n = 8; if (!(f > 0)) return 0;
    for (let i = 0; i < n; i++) { const g = L.giri(m.st, punto(m, (i + 0.5) / n).x); if (g > 0) t += l / n / (f * g) * 60; } return t;
  }

  /* ---------- compensazione del raggio di punta G41/G42 ---------- */
  function compensa(mov, ut, err) {
    const geo = mov.filter(m => m.t === 'r' || m.t === 'l' || m.t === 'a');
    let k = 0;
    while (k < geo.length) {
      if (!geo[k].comp || geo[k].fil) { k++; continue; }
      let e = k; while (e + 1 < geo.length && geo[e + 1].comp === geo[k].comp && geo[e + 1].st.ut === geo[k].st.ut) e++;
      catena(geo.slice(k, e + 1), geo[e + 1], ut[geo[k].st.ut], mov, err); k = e + 1;
    }
  }
  function catena(el, dopo, u, mov, err) {
    if (!u || !(u.r > 0) || !(u.tipo === 'est' || u.tipo === 'int')) return;
    const r = u.r, lato = el[0].comp === 41 ? 1 : -1, sx = u.tipo === 'int' ? -1 : 1;   // 1 sinistra, -1 destra
    const norm = d => ({ z: -d.x * lato, x: d.z * lato });
    // esterno verso il mandrino G42, interno G41; verso la faccia il contrario
    const taglia = el.filter(m => m.t !== 'r'), va = taglia.reduce((s, m) => s + m.z1 - m.z0, 0);
    if (Math.abs(va) > 2 && Math.sign(va) * lato * sx < 0) err(taglia[0].riga, 'Compensazione dal lato sbagliato: G' + el[0].comp, (sx > 0 ? 'All\'esterno' : 'Nei fori') + (va < 0 ? ' verso il mandrino' : ' verso la faccia') + ' serve G' + (el[0].comp === 41 ? 42 : 41) + '.', 'avv');
    const orig = el.map(m => Object.assign({}, m));
    const verso = lato * -1;
    for (const m of orig) if (m.t === 'a') { m.ro = m.r + (m.cw ? 1 : -1) * lato * r; if (m.ro < 1e-4) { err(m.riga, 'Raccordo R' + (+m.r.toFixed(3)) + ' più piccolo del raggio di punta ' + r, 'Con la compensazione attiva l\'utensile non ci entra: usa un inserto con raggio minore.'); m.ro = 1e-3; } }
    void verso;
    const off = (m, s) => { const p = punto(m, s), n = norm(direzione(m, s)); return { x: p.x + n.x * r, z: p.z + n.z * r }; };
    const giunti = [], extra = [];
    for (let i = 0; i < orig.length - 1; i++) {
      const a = orig[i], b = orig[i + 1], P = { x: a.x1, z: a.z1 }, d1 = direzione(a, 1), d2 = direzione(b, 0);
      if (i === 0) { giunti.push(off(b, 0)); continue; }
      const cr = d1.z * d2.x - d1.x * d2.z, dt = d1.z * d2.z + d1.x * d2.x;
      if (Math.abs(cr) < 2e-3 && dt > 0) { giunti.push(off(b, 0)); continue; }
      const pa = off(a, 1), pb = off(b, 0); let c = [];
      if (a.t !== 'a' && b.t !== 'a') { if (Math.abs(cr) > 1e-9) { const t = ((pb.z - pa.z) * d2.x - (pb.x - pa.x) * d2.z) / cr; c = [{ x: pa.x + d1.x * t, z: pa.z + d1.z * t }]; } }
      else if (a.t === 'a' && b.t === 'a') c = cercCerc(a, a.ro, b, b.ro);
      else { const [ln, ar, q, d] = a.t === 'a' ? [b, a, pb, d2] : [a, b, pa, d1]; void ln; c = rettaCerc(q, d, ar.cx, ar.cz, ar.ro); }
      c = c.filter(q => Math.hypot(q.x - P.x, q.z - P.z) < 6 * r).sort((p, q) => Math.hypot(p.x - P.x, p.z - P.z) - Math.hypot(q.x - P.x, q.z - P.z));
      const fuori = cr * lato < 0;
      if (c.length && !(fuori && Math.hypot(c[0].x - P.x, c[0].z - P.z) > 3 * r)) giunti.push(c[0]);
      else { giunti.push(pa); extra.push({ i, pb }); }
    }
    giunti.push(orig.length === 1 ? off(orig[0], 1) : off(orig[orig.length - 1], 1));
    // punta teorica = centro - (r, r) all'esterno, centro + r in X all'interno
    const tip = c => ({ x: c.x - sx * r, z: c.z - r });
    const inizio = { x: el[0].x0, z: el[0].z0 };
    let prec = inizio;
    el.forEach((m, i) => {
      const f = tip(giunti[i]); m.x0 = prec.x; m.z0 = prec.z; m.x1 = f.x; m.z1 = f.z;
      if (m.t === 'a') { const c = tip({ x: m.cx, z: m.cz }); m.cx = c.x; m.cz = c.z; m.r = orig[i].ro; if (i === 0) m.t = 'l'; }
      prec = f; const ex = extra.find(q => q.i === i);
      if (ex) { const g = tip(ex.pb); mov.splice(mov.indexOf(m) + 1, 0, Object.assign({}, m, { t: 'l', x0: f.x, z0: f.z, x1: g.x, z1: g.z })); prec = g; }
      if (i > 0 && m.t !== 'a' && orig[i].t !== 'a') { const d = direzione(orig[i], 0); if ((m.x1 - m.x0) * d.x + (m.z1 - m.z0) * d.z < -1e-3 && i < el.length - 1) err(m.riga, 'Tratto più corto del raggio di punta: con G4' + (lato > 0 ? 1 : 2) + ' l\'utensile taglia troppo', 'Serve un inserto con raggio più piccolo.'); }
    });
    if (dopo) { dopo.x0 = prec.x; dopo.z0 = prec.z; }
  }
  function rettaCerc(q, d, cx, cz, r) { const ox = q.x - cx, oz = q.z - cz, b = ox * d.x + oz * d.z, c = ox * ox + oz * oz - r * r, D = b * b - c; if (D < 0) return []; const s = Math.sqrt(D); return [-b - s, -b + s].map(t => ({ x: q.x + d.x * t, z: q.z + d.z * t })); }
  function cercCerc(a, ra, b, rb) { const dx = b.cx - a.cx, dz = b.cz - a.cz, d = Math.hypot(dx, dz); if (d < 1e-9 || d > ra + rb || d < Math.abs(ra - rb)) return []; const t = (ra * ra - rb * rb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, ra * ra - t * t)), mx = a.cx + dx * t / d, mz = a.cz + dz * t / d; return [{ x: mx + dz * h / d, z: mz - dx * h / d }, { x: mx - dz * h / d, z: mz + dx * h / d }]; }

  /* ---------- forma dell'utensile: altezza del tagliente sopra la punta, per ogni dz ---------- */
  L.forma = function (u, h) {
    const f = { da: 0, v: [], naso: 1e9 }, P = Math.PI / 180;
    if (u.tipo === 'est' || u.tipo === 'int') {
      const r = u.r, tan = Math.tan((180 - u.kr - u.punta) * P), al = (180 - u.kr - u.punta) * P, corpo = u.tipo === 'int' ? 14 : 22;
      // cerchio di centro (r,r); la retta secondaria e tangente in basso
      const zt = r + r * Math.sin(al), ht = r - r * Math.cos(al); f.da = 1; f.naso = Math.ceil(r / h);   // da qui in poi il tagliente sale soltanto
      for (let i = 1; i * h <= corpo; i++) { const z = i * h; f.v.push(z <= zt ? r - Math.sqrt(Math.max(0, r * r - (r - z) * (r - z))) : ht + (z - zt) * tan); }
    } else if (u.tipo === 'gola' || u.tipo === 'tronca') { f.da = 1; for (let i = 1; i * h < u.w - 1e-9; i++) f.v.push(0); }
    else if (u.tipo === 'filest' || u.tipo === 'filint') { const n = Math.round(3 / h), a = Math.round(1.6 / h); f.da = -a; for (let i = -a; i <= n; i++) f.v.push(Math.max(0, (Math.abs(i * h) - 0.1) / Math.tan(30 * P))); }
    return f;
  };

  /* ---------- materiale ---------- */
  // grezzo: {d, sovr, sporg, foro}
  L.nuovoMateriale = function (g, h) {
    h = h || 0.05; const lim = (v, a, b, se) => isFinite(v) ? Math.max(a, Math.min(b, v)) : se; g = { d: lim(g.d, 1, 600, 50), sporg: lim(g.sporg, 1, 600, 60), sovr: lim(g.sovr || 0, 0, 20, 0), foro: lim(g.foro || 0, 0, 599, 0) }; const zR = Math.round(g.sovr / h) * h, lungh = g.sporg + 32, n = Math.round((zR + lungh) / h) + 1;
    return { h, zR, n, d: g.d, sporg: g.sporg, est: new Float64Array(n).fill(g.d / 2), int: new Float64Array(n).fill((g.foro || 0) / 2), filetti: [], tronco: null };
  };
  L.copiaMateriale = m => Object.assign({}, m, { est: m.est.slice(), int: m.int.slice(), filetti: m.filetti.map(f => Object.assign({}, f)) });
  const cella = (mat, z) => (mat.zR - z) / mat.h;
  L.raggioA = (mat, z) => { const i = Math.round(cella(mat, z)); return i < 0 || i >= mat.n ? { e: 0, i: 0 } : { e: mat.est[i], i: mat.int[i] }; };

  // toglie materiale con l'utensile nella posizione (x raggio, z). Torna la profondita tolta massima
  // prima: posizione gia lavorata subito prima {c, x}. Andando verso il mandrino senza affondare, il fianco che segue passa dove e gia passato: si guarda solo la punta
  function togli(mat, u, forma, x, z, prima) {
    const { est, int, n, h } = mat; let max = 0;
    if (u.tipo === 'punta' || u.tipo === 'centro' || u.tipo === 'maschio') {
      if (Math.abs(x) > 0.5) return Math.abs(x) < est[0] && z < mat.zR ? 99 : 0;
      const R = u.tipo === 'maschio' ? 0 : u.d / 2, tg = u.tipo === 'centro' ? Math.tan(30 * Math.PI / 180) : Math.tan(59 * Math.PI / 180);
      let i0 = Math.min(n - 1, Math.floor(cella(mat, z) + 1e-6));
      for (let i = i0; i >= 0; i--) { const dz = mat.zR - i * h - z, r = u.tipo === 'centro' ? (dz < 2 ? Math.min(1, dz * 1.7) : Math.min(R, 1 + (dz - 2) * tg)) : Math.min(R, dz * tg); if (r > int[i] + 1e-9) { const t = Math.min(r, est[i]) - int[i]; if (t > max) max = t; int[i] = r; } else if (r >= R - 1e-9 && int[i] >= R) { if (i0 - i > 40 / h) break; } }
      return max;
    }
    const c0 = cella(mat, z), v = forma.v, da = forma.da;
    // cella i ha z = zR - i h ; dz = z_i - z ; indice forma j = dz/h (arrotondato)
    const j0 = c0; // i = c0 - j
    const interno = u.tipo === 'int' || u.tipo === 'filint'; if (!interno && x >= mat.d / 2) { if (prima) prima.c = NaN; return 0; }
    let quanti = v.length; if (prima) { const passo = c0 - prima.c; if (passo >= 0 && (interno ? x <= prima.x : x >= prima.x)) quanti = Math.min(quanti, forma.naso + Math.ceil(passo) + 2); prima.c = c0; prima.x = x; }
    if (interno) {
      for (let k = 0; k < quanti; k++) { const i = Math.round(j0 - (da + k)); if (i < 0) break; if (i >= n) continue; const r = x - v[k]; if (r > int[i] + 1e-9 && int[i] < est[i]) { const t = Math.min(r, est[i]) - int[i]; if (t > max) max = t; int[i] = Math.min(r, est[i]); } }
      return max;
    }
    for (let k = 0; k < quanti; k++) { const i = Math.round(j0 - (da + k)); if (i < 0) break; if (i >= n) continue; const r = x + v[k]; if (r < est[i] - 1e-9 && est[i] > int[i]) { const t = est[i] - Math.max(r, int[i]); if (t > max) max = t; est[i] = Math.max(0, r); if (est[i] <= int[i] + 1e-6 || est[i] < 1e-3) est[i] = 0; } }
    return max;
  }

  // movimento a mano (JOG, volantino): toglie materiale da p0 a p1 e torna la profondita massima
  L.muovi = function (mat, u, p0, p1) {
    if (!u) return 0; const f = L.forma(u, mat.h), n = Math.max(1, Math.ceil(Math.hypot(p1.x - p0.x, p1.z - p0.z) / mat.h)); let max = 0, i0 = 0;
    // entrando di testa conta quanto si e dentro la faccia, non tutto lo spessore coperto
    while (i0 < mat.n && !(mat.est[i0] > 0)) i0++; const faccia = mat.zR - i0 * mat.h;
    for (let k = 0; k <= n; k++) { const z = p0.z + (p1.z - p0.z) * k / n, t = Math.min(togli(mat, u, f, p0.x + (p1.x - p0.x) * k / n, z), Math.max(mat.h, faccia - z + mat.h)); if (t > max) max = t; } return max;
  };

  /* ---------- simulatore: scorre i movimenti avanti e indietro ---------- */
  // opz: {utensili, grezzo, errori:{n:{x,z}} errore reale della punta in raggio}
  L.Simulatore = function (ris, opz) {
    const ut = opz.utensili || L.UTENSILI, forme = {}, mat0 = opz.materiale ? L.copiaMateriale(opz.materiale) : L.nuovoMateriale(opz.grezzo, opz.h);
    const S = { ris, i: 0, s: 0, mat: L.copiaMateriale(mat0), allarmi: [], taglio: 0, urto: null };
    const foto = [{ i: 0, mat: L.copiaMateriale(mat0), al: 0 }];
    const forma = n => forme[n] || (forme[n] = L.forma(ut[n], mat0.h));
    const err = n => (opz.errori && opz.errori[n]) || { x: 0, z: 0 };
    function al(m, msg, aiuto) { if (!S.allarmi.some(a => a.riga === m.riga && a.msg === msg)) { S.allarmi.push({ riga: m.riga, tipo: 'err', msg, aiuto, i: S.i }); if (!S.urto) S.urto = { i: S.i }; } }
    S.posizione = function () { const m = ris.mov[Math.min(S.i, ris.mov.length - 1)]; if (!m) return { x: CASA.x, z: CASA.z }; const p = punto(m, S.i >= ris.mov.length ? 1 : S.s), e = err(m.st.ut); return { x: p.x + e.x, z: p.z + e.z, xp: p.x, zp: p.z }; };
    S.attuale = () => ris.mov[Math.min(S.i, ris.mov.length - 1)];

    function tratto(m, s0, s1) {                 // lavora il movimento da s0 a s1
      const u = ut[m.st.ut], mat = S.mat, e = err(m.st.ut); S.taglio = 0;
      if (m.t === 'e') { if (m.ev === 'filetto' && s1 >= 1) { const o = Object.assign({}, m.fil); mat.filetti = mat.filetti.filter(f => !(f.int === o.int && Math.abs(f.z2 - o.z2) < 1.5 * f.p && Math.abs(f.p - o.p) < 1e-6 && Math.abs(f.x - o.x) < 3)); mat.filetti.push(o); } return; }
      if (m.t === 'd' || !u) return;
      const l = lung(m), dz = Math.abs(m.z1 - m.z0), p0 = punto(m, s0), h = mat.h;
      const n = Math.max(1, Math.ceil(l * (s1 - s0) / (h * 0.999))); let max = 0, spessi = 0; const lim = u.r <= 0.4 ? 2.6 : 5.2;
      const ganR = mat.d / 2 + 24, ganZ = -mat.sporg, asse = L.assialeTipo(u.tipo);
      const fo = forma(m.st.ut), vite = u.tipo === 'filest' || u.tipo === 'filint' || u.tipo === 'maschio', esce = m.t === 'r' && dz < 1e-9 && (u.tipo === 'filint' ? m.x1 < m.x0 : m.x1 > m.x0), fil = vite && (m.fil || esce);
      const vivo = !(Math.min(m.z0, m.z1) + e.z > mat.zR + 0.001), prima = { c: NaN, x: 0 };
      const retta = m.t !== 'a', orizz = retta && Math.abs(m.x1 - m.x0) < 1e-9;
      // retta tutta in aria: nessuna cella sotto l'utensile arriva alla quota piu profonda del movimento, non serve scorrerla
      let aria = false; if (vivo && retta && !asse && n > 2) {
        const q = punto(m, s1), za = Math.min(p0.z, q.z) + e.z, zb = Math.max(p0.z, q.z) + e.z, dentro = L.internoTipo(u.tipo), xa = Math.min(p0.x, q.x) + e.x, xb = Math.max(p0.x, q.x) + e.x;
        if (dentro || xa >= ganR || za >= ganZ + 0.2) { const i0 = Math.max(0, Math.floor(cella(mat, zb)) - fo.v.length - Math.abs(fo.da) - 2), i1 = Math.min(mat.n - 1, Math.ceil(cella(mat, za)) + Math.abs(fo.da) + 2); aria = true; for (let i = i0; i <= i1; i++) if (dentro ? xb > mat.int[i] + 1e-9 && mat.est[i] > 0 : xa < mat.est[i] - 1e-9) { aria = false; break; } }
      }
      if (vivo && !aria) for (let k = 0; k <= n; k++) {
        let s = s0 + (s1 - s0) * k / n, p = punto(m, s);
        // sulle rette si campiona esattamente sulle celle: il profilo viene giusto
        const zc = p.z + e.z; let x = p.x + e.x, z = zc;
        if (retta && dz > h && !asse) { const i = Math.round(cella(mat, zc)), zg = mat.zR - i * h - e.z, sg = (zg - m.z0) / (m.z1 - m.z0); if (sg >= Math.min(s0, s1) && sg <= s1) { x = punto(m, sg).x + e.x; z = zg + e.z; } else if (k && k < n) continue; }
        else if (m.t === 'a' && !asse && k && k < n) { const zg = mat.zR - Math.round(cella(mat, zc)) * h, q = m.r * m.r - (zg - e.z - m.cz) ** 2; if (q > 0 && Math.abs(p.x - m.cx) > 0.1 * m.r) { x = m.cx + Math.sign(p.x - m.cx) * Math.sqrt(q) + e.x; z = zg; } }
        if (fil) { continue; }
        const t = togli(mat, u, fo, x, z, prima); if (t > max) max = t; if (t > lim) spessi++;
        if (!asse && !L.internoTipo(u.tipo) && z < ganZ + 0.2 && x < ganR && k % 8 === 0) al(m, 'Collisione con le ganasce', 'La Z è troppo vicina al mandrino: il pezzo sporge ' + mat.sporg + ' mm.');
      }
      void orizz;
      // gambo del bareno contro il lato opposto del foro
      if (L.internoTipo(u.tipo)) { const q = punto(m, s1), i0 = Math.max(0, Math.ceil(cella(mat, q.z + e.z + 0.2) - 1)); if (q.z + e.z < 0 && i0 < mat.n) { const lib = q.x + e.x - (u.dmin || 10); for (let i = i0; i >= 0; i -= 10) if (mat.est[i] > 0 && lib < -mat.int[i] - 0.01) { al(m, 'Il bareno non entra nel foro', 'Il gambo vuole un foro di almeno Ø' + u.dmin + ': prima fora più grande.'); break; } } }
      S.taglio = max;
      if (max > 0.02 && !fil) {
        if (asse && max >= 99 && m.t !== 'r') al(m, 'La punta lavora fuori dal centro', 'Sul tornio punte e maschi stanno a X0.: qui la punta si spezza.');
        else if (m.t === 'r') al(m, 'Collisione: rapido G00 dentro il materiale', 'Con G00 ci si muove solo in aria. Per tagliare usa G01 con F.');
        else if (!m.st.sp) al(m, 'Taglio con il mandrino fermo', 'Accendi il mandrino prima: G97 S1000 M03.');
        else if ((u.tipo === 'est' || u.tipo === 'int') && spessi * h > 1.5 && Math.abs(m.x1 - m.x0) < 1e-6) al(m, 'Passata troppo profonda: ' + max.toFixed(1) + ' mm', 'Questo inserto regge circa ' + (u.r <= 0.4 ? '2,5' : '5') + ' mm di profondità. Dividi in più passate.');
      }
    }
    S.finito = () => S.i >= ris.mov.length;
    S.avanti = function (i, s) {                 // porta la simulazione al movimento i, frazione s
      i = Math.min(i, ris.mov.length);
      if (i < S.i || i === S.i && s < S.s) { let f = foto[0]; for (const q of foto) if (q.i <= i) f = q; S.mat = L.copiaMateriale(f.mat); S.i = f.i; S.s = 0; }
      while (S.i < i) { tratto(ris.mov[S.i], S.s, 1); S.i++; S.s = 0; if (S.i % 40 === 0 && S.i > foto[foto.length - 1].i && foto.length < 120) foto.push({ i: S.i, mat: L.copiaMateriale(S.mat) }); }
      if (i < ris.mov.length && s > S.s) { tratto(ris.mov[i], S.s, s); S.s = s; }
      const m = S.mat, t = L.troncato(m); if (t !== null) m.tronco = t; else m.tronco = null;
      return S;
    };
    S.tutto = () => S.avanti(ris.mov.length, 0);
    return S;
  };
  // indice piu a sinistra completamente tagliato con materiale a destra: il pezzo e staccato
  L.troncato = function (m) {
    let visto = false; for (let i = 0; i < m.n; i++) { if (m.est[i] > m.int[i] + 0.01) visto = true; else if (visto) return m.zR - i * m.h; } return null;
  };

  L.simula = function (testo, opz) {
    opz = opz || {}; const o = Object.assign({}, opz, { grezzo: opz.grezzo || { d: 50, sovr: 2, sporg: 80 } });
    const ris = L.esegui(testo, o), sim = L.Simulatore(ris, o); sim.tutto();
    return { ris, sim, mat: sim.mat, allarmi: ris.allarmi.concat(sim.allarmi).sort((a, b) => a.riga - b.riga) };
  };
  if (nodo) module.exports = L;
})(typeof window !== 'undefined' ? window : globalThis);
