// Lathely - disegno su tela: pezzo in metallo, utensile, percorso, trucioli. Vista trascinabile e ingrandibile.
(function (radice) {
  'use strict';
  const L = radice.L;
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  function striscia(fermi) { const c = document.createElement('canvas'); c.width = 1; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256); fermi.forEach(([p, q]) => g.addColorStop(p, q)); x.fillStyle = g; x.fillRect(0, 0, 1, 256); return c; }
  let METALLO, GREZZO, FILO;
  function strisce() {
    if (METALLO) return;
    METALLO = striscia([[0, '#5d6a70'], [0.08, '#93a1a7'], [0.24, '#dfe7ea'], [0.31, '#ffffff'], [0.38, '#dbe3e6'], [0.6, '#96a4aa'], [0.86, '#55626a'], [0.95, '#6d7b83'], [1, '#434e55']]);
    GREZZO = striscia([[0, '#2b2a2c'], [0.1, '#454246'], [0.28, '#726c6d'], [0.34, '#837b79'], [0.42, '#6b6566'], [0.7, '#413e42'], [1, '#232225']]);
    FILO = striscia([[0, '#46525a'], [0.24, '#c3ced2'], [0.31, '#eef3f5'], [0.6, '#7f8e95'], [1, '#374148']]);
  }

  L.Tela = function (canvas, opz) {
    opz = Object.assign({ griglia: true, tocco: true }, opz); strisce();
    const x = canvas.getContext('2d'), V = { s: 4, ox: 0, oy: 0 }, trucioli = []; let W = 0, H = 0, dpr = 1, auto = true, scena = null;
    const X = z => V.ox + z * V.s, Y = r => V.oy - r * V.s;
    const T = { canvas, V, X, Y, get w() { return W; }, get h() { return H; } };
    T.misura = function () { const b = canvas.getBoundingClientRect(); dpr = Math.min(3, window.devicePixelRatio || 1); if (!b.width) return false; if (W !== b.width || H !== b.height || canvas.width !== Math.round(b.width * dpr)) { W = b.width; H = b.height; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); if (auto && scena) T.inquadra(scena); } return true; };
    T.inquadra = function (s) {
      s = s || scena; if (!s) return; auto = true; const g = s.vista || {}, z0 = g.z0 !== undefined ? g.z0 : -(s.lun || s.mat.sporg) - 10, z1 = g.z1 !== undefined ? g.z1 : 16, r = g.r || s.mat.d / 2 + 12, basso = g.basso === undefined ? r * 0.8 : g.basso;
      V.s = Math.min(W / (z1 - z0), H / (r + basso)); V.ox = W / 2 - (z0 + z1) / 2 * V.s; V.oy = H / 2 + (r - basso) / 2 * V.s;
    };
    T.punto = (cx, cy) => { const b = canvas.getBoundingClientRect(); return { z: (cx - b.left - V.ox) / V.s, r: -(cy - b.top - V.oy) / V.s }; };

    function griglia() {
      const p = V.s > 9 ? 1 : V.s > 3.2 ? 5 : 10, col = css('--griglia'); x.lineWidth = 1; x.strokeStyle = col;
      for (let z = Math.ceil(-V.ox / V.s / p) * p; X(z) < W; z += p) { x.globalAlpha = z % (p * 5) ? 0.45 : 1; x.beginPath(); x.moveTo(X(z), 0); x.lineTo(X(z), H); x.stroke(); }
      for (let r = Math.ceil((V.oy - H) / V.s / p) * p; Y(r) > 0; r += p) { x.globalAlpha = r % (p * 5) ? 0.45 : 1; x.beginPath(); x.moveTo(0, Y(r)); x.lineTo(W, Y(r)); x.stroke(); }
      x.globalAlpha = 1;
    }
    function ganasce(mat, giro) {
      const zg = X(-mat.sporg), R = mat.d / 2, sp = 22;
      const corpo = x.createLinearGradient(0, Y(R + 26), 0, Y(-R - 26)); corpo.addColorStop(0, '#39444a'); corpo.addColorStop(0.3, '#8b999f'); corpo.addColorStop(0.55, '#56636a'); corpo.addColorStop(1, '#20292d');
      x.fillStyle = corpo; x.fillRect(zg - (sp + 26) * V.s, Y(R + 26), 26 * V.s, (2 * R + 52) * V.s);
      x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(zg - (sp + 1) * V.s, Y(R + 26), 1 * V.s, (2 * R + 52) * V.s);
      const g = (a, b, tono) => { x.fillStyle = tono; x.beginPath(); const y0 = Y(a), y1 = Y(b), sg = Math.sign(a) || 1; x.moveTo(zg - sp * V.s, y0); x.lineTo(zg, y0); x.lineTo(zg, y0 + (y1 - y0) * 0.42); x.lineTo(zg - 9 * V.s, y0 + (y1 - y0) * 0.42); x.lineTo(zg - 9 * V.s, y1); x.lineTo(zg - sp * V.s, y1); x.closePath(); x.fill(); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 1; x.stroke(); void sg; };
      // tre ganasce che girano: si vedono avvicinarsi e allontanarsi
      const f = giro || 0, liste = [0, 1, 2].map(i => f + i * 2 * Math.PI / 3 + Math.PI / 2);
      if (!giro && giro !== 0) liste.length = 0;
      const vis = liste.length ? liste.filter(a => Math.cos(a) > -0.2 || Math.abs(Math.sin(a)) > 0.75) : [Math.PI / 2, -Math.PI / 2];
      vis.sort((a, b) => Math.cos(a) - Math.cos(b)).forEach(a => { const s = Math.sin(a), l = Math.round(120 + 50 * Math.max(0, Math.cos(a)) + 18 * s); const t = 'rgb(' + l + ',' + (l + 10) + ',' + (l + 13) + ')'; if (Math.abs(s) > 0.35) g(s * R, s * (R + 20), t); else { x.fillStyle = t; x.fillRect(zg - sp * V.s, Y(s * R + 9), sp * V.s, 18 * V.s); x.strokeStyle = 'rgba(0,0,0,.35)'; x.strokeRect(zg - sp * V.s, Y(s * R + 9), sp * V.s, 18 * V.s); } });
    }
    function pezzo(mat, o) {
      const a = Math.max(0, Math.floor(X(mat.zR - (mat.n - 1) * mat.h))), b = Math.min(W, X(mat.zR)), R0 = mat.d / 2 - 0.02, passo = 1 / dpr; let foro = false;
      for (let i = 0; i < mat.n; i += 4) if (mat.int[i] > 0.05 && mat.est[i] > mat.int[i]) { foro = true; break; }
      const sez = foro && !o.pieno, bz = [], cz = [];
      for (let p = a; p < b; p += passo) {
        const z = (p + passo / 2 - V.ox) / V.s, i = Math.round((mat.zR - z) / mat.h); if (i < 0 || i >= mat.n) continue;
        let e = mat.est[i], q = mat.int[i]; if (e <= q + 1e-3) continue; let dx = 0, dy = 0, fl = null;
        if (mat.tronco !== null && mat.tronco !== undefined && z > mat.tronco) dy = o.caduta || 0;
        for (const f of mat.filetti) if (z <= f.z1 && z >= f.z2) { const h = f.h || 0.6134 * f.p, t = k => Math.abs((((z / f.p + k) % 1) + 1) % 1 - 0.5) * 2; if (!f.int && Math.abs(e - f.x - h) < h + 0.3) { fl = f; dx = e - (f.x + h * t(0)); bz.push([p, Math.min(e, f.x + h * t(0)), Math.min(e, f.x + h * t(0.5))]); } else if (f.int) { q = Math.max(q, f.x - h + h * t(0)); } }
        void dx; const su = fl ? bz[bz.length - 1][1] : e, giu = fl ? bz[bz.length - 1][2] : e, st = fl ? FILO : e >= R0 ? GREZZO : METALLO;
        const y0 = Y(su) + dy, y1 = Y(-giu) + dy;
        if (!sez) x.drawImage(st, 0, 0, 1, 256, p, y0, passo + 0.3, y1 - y0);
        else { x.drawImage(st, 0, 128, 1, 128, p, Y(0) + dy, passo + 0.3, y1 - Y(0) - dy); cz.push([p, su, q, dy]); }
      }
      // luce sulle filettature inclinate
      if (bz.length) { x.strokeStyle = 'rgba(20,28,32,.35)'; x.lineWidth = 1; for (const f of mat.filetti) if (!f.int) for (let z = f.z2; z < f.z1 - f.p; z += f.p) { const i = Math.round((mat.zR - z) / mat.h); if (!(mat.est[i] > f.x)) continue; if (V.s * f.p < 3) break; x.beginPath(); x.moveTo(X(z), Y(f.x)); x.lineTo(X(z + f.p / 2), Y(sez ? 0 : -f.x)); x.stroke(); } }
      if (sez) {                                                       // meta di sopra in sezione
        for (const [p, e, q, dy] of cz) { x.fillStyle = '#c9b18b'; x.fillRect(p, Y(e) + dy, passo + 0.3, (e - q) * V.s); x.fillStyle = '#5a666c'; if (q > 0) x.fillRect(p, Y(q) + dy, passo + 0.3, q * V.s); }
        x.save(); x.beginPath(); for (const [p, e, q, dy] of cz) x.rect(p, Y(e) + dy, passo + 0.3, (e - q) * V.s); x.clip(); x.strokeStyle = 'rgba(70,45,15,.45)'; x.lineWidth = 1; const yb = Y(mat.d / 2), yt = Y(0); for (let k = a - (yt - yb); k < b; k += 7) { x.beginPath(); x.moveTo(k, yt); x.lineTo(k + yt - yb, yb); x.stroke(); } x.restore();
        x.strokeStyle = 'rgba(15,22,26,.7)'; x.lineWidth = 1; x.beginPath(); cz.forEach(([p, , q, dy], i) => i && cz[i - 1][0] > p - 2 ? x.lineTo(p, Y(q) + dy) : x.moveTo(p, Y(q) + dy)); x.stroke();
      }
    }
    function sagoma(c, dx) {                      // contorno del disegno
      x.beginPath(); let px, pz; c.el.forEach(e => { if (e.t === 'i') { x.moveTo(X(0), Y(0)); x.lineTo(X(0), Y(e.x / 2)); } else if (e.t === 'l') x.lineTo(X(e.z), Y(e.x / 2)); else { const q = L.centroDaR(e.x0 / 2, e.z0, e.x / 2, e.z, e.r, e.cw); L.spezza({ t: 'a', x0: e.x0 / 2, z0: e.z0, x1: e.x / 2, z1: e.z, cx: q.cx, cz: q.cz, r: e.r, cw: e.cw }).forEach(w => x.lineTo(X(w.z), Y(w.x))); } px = e.x; pz = e.z; }); void px; x.lineTo(X(pz), Y(0));
      x.strokeStyle = css('--verde-vivo'); x.lineWidth = 1.6; x.stroke(); c.gole.forEach(g => { x.beginPath(); x.moveTo(X(g.z1), Y(g.sup / 2)); x.lineTo(X(g.z1), Y(g.d / 2)); x.lineTo(X(g.z2), Y(g.d / 2)); x.lineTo(X(g.z2), Y(g.sup / 2)); x.stroke(); }); void dx;
    }
    function percorso(mov, qui, s, err) {
      const e0 = m => (err && err[m.st.ut]) || { x: 0, z: 0 };
      for (const giro of ['r', 'l']) {
        for (const passato of [false, true]) {
          x.beginPath(); mov.forEach((m, i) => { if (m.t === 'e' || m.t === 'd' || (m.t === 'r') !== (giro === 'r') || (i < qui) !== passato) return; const e = e0(m); x.moveTo(X(m.z0 + e.z), Y(m.x0 + e.x)); L.spezza(m).forEach(p => x.lineTo(X(p.z + e.z), Y(p.x + e.x))); });
          x.setLineDash(giro === 'r' ? [4, 4] : []); x.lineWidth = giro === 'r' ? 1 : passato ? 1.6 : 1; x.strokeStyle = giro === 'r' ? css('--rapido') : css('--lavoro'); x.globalAlpha = passato ? 0.9 : 0.28; x.stroke();
        }
      } x.setLineDash([]); x.globalAlpha = 1; void s;
    }
    function utensile(u, p, taglia, acqua) {
      if (!u) return; const px = X(p.z), py = Y(p.x), s = V.s, P = Math.PI / 180; x.save(); x.translate(px, py);
      const acc = (y0, y1) => { const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#6c7a80'); g.addColorStop(0.5, '#3b464b'); g.addColorStop(1, '#262f33'); return g; }, oro = '#e8b13a', bordo = 'rgba(30,20,0,.55)';
      const poli = (q, c, l) => { x.beginPath(); q.forEach((a, i) => i ? x.lineTo(a[0] * s, -a[1] * s) : x.moveTo(a[0] * s, -a[1] * s)); x.closePath(); x.fillStyle = c; x.fill(); if (l) { x.strokeStyle = l; x.lineWidth = 1; x.stroke(); } };
      if (u.tipo === 'est' || u.tipo === 'int') {
        const v = u.tipo === 'int' ? -1 : 1, a1 = (180 - u.kr) * P, a2 = (180 - u.kr - u.punta) * P, l = u.punta < 50 ? 13 : 11, r = u.r;
        // spigolo: lati a a1 (tagliente principale) e a2 (secondario), con raggio r
        const h = u.punta * P / 2, m = (a1 + a2) / 2, cz = r, cx = r, vz = cz - Math.cos(m) * r / Math.sin(h), vx = cx - Math.sin(m) * r / Math.sin(h), t = r / Math.tan(h);
        const A = [vz + Math.cos(a1) * l, vx + Math.sin(a1) * l], B = [vz + Math.cos(a2) * l, vx + Math.sin(a2) * l], C = [A[0] + B[0] - vz, A[1] + B[1] - vx];
        if (u.tipo === 'est') poli([[C[0] - 9, C[1] - 1], [A[0] + 1.5, A[1] - 2], [A[0] + 1.5, A[1] + 34], [C[0] + 7, A[1] + 34], [C[0] + 7, C[1] - 2]], acc(-(A[1] + 34) * s, 0), 'rgba(0,0,0,.4)');
        else { const d = u.dmin * 0.8; poli([[2.2, -1.2], [2.2, -d], [80, -d], [80, -1.2]], acc(d * s * 0.1, d * s), 'rgba(0,0,0,.4)'); }
        x.beginPath(); const k = q => [q[0] * s, -q[1] * v * s]; const p1 = [vz + Math.cos(a1) * t, vx + Math.sin(a1) * t], p2 = [vz + Math.cos(a2) * t, vx + Math.sin(a2) * t];
        x.moveTo(...k(A)); x.lineTo(...k(p1)); x.quadraticCurveTo(...k([vz, vx]), ...k(p2)); x.lineTo(...k(B)); x.lineTo(...k(C)); x.closePath(); x.fillStyle = oro; x.fill(); x.strokeStyle = bordo; x.lineWidth = 1; x.stroke();
        const c = k([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]); x.beginPath(); x.arc(c[0], c[1], 1.7 * s, 0, 7); x.fillStyle = '#4a4433'; x.fill();
      } else if (u.tipo === 'gola' || u.tipo === 'tronca') { poli([[u.w - 0.2, 3], [0.2, 3], [0.2, 26], [-3, 26], [-3, 42], [15, 42], [15, 26], [u.w - 0.2, 26]], acc(-42 * s, 0), 'rgba(0,0,0,.4)'); poli([[0, 0], [u.w, 0], [u.w - 0.2, 5], [0.2, 5]], oro, bordo); }
      else if (u.tipo === 'filest') { poli([[-2, 6], [9, 6], [9, 40], [-2, 40]], acc(-40 * s, 0), 'rgba(0,0,0,.4)'); poli([[0, 0], [1.6, 2.8], [6, 2.8], [6, 9], [-1.6, 9], [-1.6, 2.8]], oro, bordo); }
      else if (u.tipo === 'filint') { const d = u.dmin * 0.8; poli([[-1, -2.8], [-1, -d], [80, -d], [80, -2.8]], acc(0, d * s), 'rgba(0,0,0,.4)'); poli([[0, 0], [1.6, -2.8], [1.6, -7], [-1.6, -7], [-1.6, -2.8]], oro, bordo); }
      else { const r = (u.d || 6) / 2, c = u.tipo === 'centro' ? 3 : r / Math.tan(59 * P); poli([[0, 0], [c, r], [70, r], [70, -r], [c, -r]], u.tipo === 'maschio' ? '#8d7a4a' : acc(-r * s, r * s), 'rgba(0,0,0,.5)'); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = Math.max(1, r * 0.18 * s); for (let z = c; z < 64; z += r * 2.4) { x.beginPath(); x.moveTo(z * s, r * s); x.quadraticCurveTo((z + r * 0.9) * s, 0, (z + r * 1.6) * s, -r * s); x.stroke(); } }
      if (acqua) { x.strokeStyle = 'rgba(120,190,220,.5)'; x.lineWidth = Math.max(1.4, 0.5 * s); for (let i = -1; i <= 1; i++) { x.beginPath(); const int = L.internoTipo(u.tipo) || L.assialeTipo(u.tipo); if (int) { x.moveTo(30 * s, (i * 2 - 1) * s); x.quadraticCurveTo(12 * s, i * s, 2 * s, i * 0.6 * s); } else { x.moveTo((15 + i * 2) * s, -30 * s); x.quadraticCurveTo((5 + i) * s, -14 * s, (0.6 + i * 0.7) * s, -0.5 * s); } x.stroke(); } }
      x.restore();
      if (taglia > 0.03 && opz.trucioli !== false && trucioli.length < 40) for (let k = 0; k < 2; k++) trucioli.push({ x: px, y: py, vx: 0.6 + Math.random() * 1.8, vy: -1.2 - Math.random() * 1.8, a: Math.random() * 6, r: 1.6 + Math.random() * 2.6, v: 1 });
    }
    function volanti() {
      for (let i = trucioli.length - 1; i >= 0; i--) { const t = trucioli[i]; t.x += t.vx; t.y += t.vy; t.vy += 0.14; t.a += 0.3; t.v -= 0.022; if (t.v <= 0 || t.y > H) { trucioli.splice(i, 1); continue; } x.save(); x.translate(t.x, t.y); x.rotate(t.a); x.globalAlpha = Math.min(1, t.v * 1.6); x.strokeStyle = t.v > 0.7 ? '#ff8a3c' : t.v > 0.4 ? '#c9772f' : '#7d8a92'; x.lineWidth = 1.5; x.beginPath(); for (let k = 0; k < 9; k++) { const q = k * 0.75, r = t.r * (0.35 + k * 0.1); x.lineTo(Math.cos(q) * r, Math.sin(q) * r); } x.stroke(); x.restore(); }
      x.globalAlpha = 1;
    }
    T.vivi = () => trucioli.length > 0;
    // scena: {mat, mov, qui, s, pos, ut, taglia, acqua, sagoma, err, giro, zero, segno}
    T.disegna = function (s) {
      scena = s || scena; if (!scena || !T.misura()) return; s = scena; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
      if (opz.griglia) griglia();
      if (s.mat) { ganasce(s.mat, s.giro); pezzo(s.mat, s); }
      x.strokeStyle = css('--asse'); x.lineWidth = 1; x.setLineDash([14, 4, 3, 4]); x.beginPath(); x.moveTo(0, Y(0)); x.lineTo(W, Y(0)); x.stroke(); x.setLineDash([]);
      if (s.sagoma) sagoma(s.sagoma);
      if (s.mov) percorso(s.mov, s.qui === undefined ? 1e9 : s.qui, s.s, s.err);
      if (s.zero !== false) { x.save(); x.translate(X(0), Y(0)); x.beginPath(); x.arc(0, 0, 6, 0, 7); x.fillStyle = '#fff'; x.fill(); x.fillStyle = '#12201c'; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 6, -Math.PI / 2, 0); x.closePath(); x.fill(); x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 6, Math.PI / 2, Math.PI); x.closePath(); x.fill(); x.strokeStyle = '#12201c'; x.lineWidth = 1.2; x.beginPath(); x.arc(0, 0, 6, 0, 7); x.stroke(); x.restore(); }
      if (s.pos && s.ut) utensile(s.ut, s.pos, s.taglia, s.acqua);
      volanti();
      if (s.dopo) s.dopo(x, T);
    };
    // dita: trascina, pizzica, doppio tocco per inquadrare
    if (opz.tocco) {
      const dita = new Map(); let ult = 0, mosso = 0; canvas.style.touchAction = 'none';
      canvas.addEventListener('pointerdown', e => { try { canvas.setPointerCapture(e.pointerId); } catch (q) { /* dito gia alzato */ } dita.set(e.pointerId, { x: e.clientX, y: e.clientY }); mosso = 0; });
      canvas.addEventListener('pointermove', e => {
        const p = dita.get(e.pointerId); if (!p) return; const q = { x: e.clientX, y: e.clientY }, b = canvas.getBoundingClientRect();
        if (dita.size === 1) { mosso += Math.abs(q.x - p.x) + Math.abs(q.y - p.y); if (mosso > 5) { V.ox += q.x - p.x; V.oy += q.y - p.y; auto = false; } }
        else { const o = [...dita.entries()].find(k => k[0] !== e.pointerId)[1], d0 = Math.hypot(p.x - o.x, p.y - o.y) || 1, d1 = Math.hypot(q.x - o.x, q.y - o.y), k = Math.max(0.4, Math.min(80, V.s * d1 / d0)) / V.s, mx = (q.x + o.x) / 2 - b.left, my = (q.y + o.y) / 2 - b.top; V.ox = mx - (mx - V.ox) * k; V.oy = my - (my - V.oy) * k; V.s *= k; auto = false; mosso = 99; }
        dita.set(e.pointerId, q); T.disegna();
      });
      const via = e => { if (!dita.has(e.pointerId)) return; dita.delete(e.pointerId); if (e.type === 'pointerup' && mosso <= 5) { const t = Date.now(); if (t - ult < 320) { T.inquadra(); T.disegna(); } else if (opz.tocca) opz.tocca(T.punto(e.clientX, e.clientY)); ult = t; } };
      canvas.addEventListener('pointerup', via); canvas.addEventListener('pointercancel', via);
      canvas.addEventListener('wheel', e => { e.preventDefault(); const b = canvas.getBoundingClientRect(), k = e.deltaY < 0 ? 1.12 : 0.89, mx = e.clientX - b.left, my = e.clientY - b.top; if (V.s * k > 80 || V.s * k < 0.4) return; V.ox = mx - (mx - V.ox) * k; V.oy = my - (my - V.oy) * k; V.s *= k; auto = false; T.disegna(); }, { passive: false });
    }
    return T;
  };

  /* ---------- disegno tecnico quotato (SVG) ---------- */
  /** Miniatura del pezzo finito in metallo, senza quote */
  L.lucido = function (p) {
    const c = L.contorno(p); if (c.err || c.el.length < 2) return L.disegno(p, { w: 230, hmax: 84 }); const g = L.genera(p); let m; try { m = L.simula(g.codice, { grezzo: p.grezzo, utensili: g.utensili, h: 0.1 }).mat; } catch (e) { return ''; }
    const W = 230, H = 106, s = Math.min((W - 30) / (c.lun + 6), 88 / c.dmax), x0 = W / 2 + (c.lun + 6) * s / 2, t = [], X = z => x0 + z * s; let pr = null;
    const n = 150, dz = (c.lun + 6) / n; for (let i = 0; i < n; i++) { const z = -(i + 0.5) * dz; let r = L.raggioA(m, Math.max(z, -c.lun + 0.3)).e; const gre = z < -c.lun, fi = c.filetti.some(f => z < f.z1 && z > f.z2); if (gre) r = p.grezzo.d / 2; if (pr && Math.abs(pr.r - r) < 0.02 && pr.gre === gre && pr.fi === fi) pr.z = z - dz / 2; else t.push(pr = { r, z0: z + dz / 2, z: z - dz / 2, gre, fi }); }
    const col = (id, a) => '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">' + a.map(([o, k]) => '<stop offset="' + o + '" stop-color="' + k + '"/>').join('') + '</linearGradient>';
    return '<svg class="lucido" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true"><defs>' + col('lm', [[0, '#5d6a70'], [0.22, '#dfe7ea'], [0.31, '#ffffff'], [0.42, '#d3dcdf'], [0.65, '#8c9aa1'], [1, '#434e55']]) + col('lg', [[0, '#2b2a2c'], [0.3, '#837b79'], [0.6, '#4a4648'], [1, '#232225']]) + col('lf', [[0, '#46525a'], [0.3, '#e2e9eb'], [0.6, '#7f8e95'], [1, '#374148']]) + '</defs>' + t.filter(q => q.r > 0.05).map(q => '<rect x="' + X(q.z).toFixed(1) + '" y="' + (H / 2 - q.r * s).toFixed(1) + '" width="' + ((q.z0 - q.z) * s + 0.4).toFixed(1) + '" height="' + (2 * q.r * s).toFixed(1) + '" fill="url(#' + (q.gre ? 'lg' : q.fi ? 'lf' : 'lm') + ')"/>').join('') + c.filetti.map(f => { let d = ''; for (let z = f.z2; z < f.z1 - f.p / 2; z += f.p) d += 'M' + X(z).toFixed(1) + ' ' + (H / 2 - f.d / 2 * s).toFixed(1) + 'l' + (f.p / 2 * s).toFixed(1) + ' ' + (f.d * s).toFixed(1); return '<path d="' + d + '" stroke="#2f3a40" stroke-opacity=".55" stroke-width="1" fill="none"/>'; }).join('') + '</svg>';
  };
  L.disegno = function (p, o) {
    o = o || {}; const c = L.contorno(p); if (c.el.length < 2 || p.tratti.some(t => !(t.l > 0))) return ''; const W = o.w || 360, nq = p.tratti.length, D = Math.max(c.dmax, 1), sx = 16, dx = 26, basso = 15 * nq + 16, alto = 24;
    const s = Math.min((W - sx - dx) / c.lun, (o.hmax || 190) / D), H = Math.round(D * s + alto + basso), cy = alto + D * s / 2, x0 = sx + ((W - sx - dx) - c.lun * s) / 2 + c.lun * s, X = z => +(x0 + z * s).toFixed(2), Y = d => +(cy - d / 2 * s).toFixed(2), it = v => String(+(+v).toFixed(3)).replace('.', ',');
    const g = [], prof = v => { let d = ''; c.el.forEach(e => { if (e.t === 'i') d += 'M' + X(0) + ' ' + Y(0) + 'L' + X(0) + ' ' + Y(v * e.x); else if (e.t === 'l') d += 'L' + X(e.z) + ' ' + Y(v * e.x); else d += 'A' + (e.r * s).toFixed(2) + ' ' + (e.r * s).toFixed(2) + ' 0 0 ' + ((e.cw ? 1 : 0) ^ (v < 0 ? 1 : 0)) + ' ' + X(e.z) + ' ' + Y(v * e.x); }); return d + 'L' + X(-c.lun) + ' ' + Y(0); };
    const taglia = []; c.gole.forEach(q => taglia.push(q));
    g.push('<defs><pattern id="tr' + W + '" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V6" class="tratteggio"/></pattern></defs>');
    g.push('<path class="corpo" d="' + prof(1) + 'Z"/><path class="corpo" d="' + prof(-1) + 'Z"/>');
    // spigoli visibili
    c.el.forEach(e => { if (e.t !== 'i' && e.x > 0 && e.z < 0 && e.z > -c.lun) g.push('<path class="spigolo" d="M' + X(e.z) + ' ' + Y(Math.max(e.x0 && e.spalla ? e.x : e.x, 0)) + 'V' + Y(-e.x) + '"/>'); });
    c.gole.forEach(q => { for (const v of [1, -1]) g.push('<path class="vuoto" d="M' + X(q.z1) + ' ' + Y(v * (q.sup + 1.5 / s * 2)) + 'V' + Y(v * q.d) + 'H' + X(q.z2) + 'V' + Y(v * (q.sup + 1.5 / s * 2)) + 'Z"/><path class="bordo" d="M' + X(q.z1) + ' ' + Y(v * q.sup) + 'V' + Y(v * q.d) + 'H' + X(q.z2) + 'V' + Y(v * q.sup) + '"/>'); });
    c.filetti.forEach(f => { const d = f.d - 1.2269 * f.p; for (const v of [1, -1]) g.push('<path class="sottile" d="M' + X(f.z1) + ' ' + Y(v * d) + 'H' + X(f.z2) + '"/>'); if (!f.gola) g.push('<path class="bordo" d="M' + X(f.z2) + ' ' + Y(f.d) + 'V' + Y(-f.d) + '"/>'); });
    if (c.foro) { const h = []; let z = 0; c.inte.forEach((q, i) => { if (q.sm) { h.push([z, q.d + 2 * q.sm], [z - q.sm, q.d]); } else h.push([z, q.d]); z -= q.l; h.push([z, q.d]); void i; }); h.push([z, c.foro.d], [-c.foro.l, c.foro.d], [-c.foro.l - c.foro.d / 2 / Math.tan(59 * Math.PI / 180), 0]); for (const v of [1, -1]) g.push('<path class="nascosto" d="M' + h.map(q => X(Math.max(q[0], -c.lun)) + ' ' + Y(v * q[1])).join('L') + '"/>'); }
    g.push('<path class="assi" d="M' + (X(-c.lun) - 10) + ' ' + Y(0) + 'H' + (X(0) + 12) + '"/>');
    // quote dei diametri dentro il pezzo, lunghezze sotto dalla faccia
    let ult = 1e9; const testo = (x, y, t, k, e) => '<text x="' + x + '" y="' + y + '" class="' + (k || 'q') + '"' + (e || '') + '>' + t + '</text>';
    const sel = o.sel; c.quote.forEach(q => {
      const t = p.tratti[q.i], xm = (X(q.z0) + X(q.z1)) / 2, lar = X(q.z0) - X(q.z1);
      if (sel === q.i) g.push('<rect class="scelto" x="' + X(q.z1) + '" y="' + Y(Math.max(q.d, q.d2)) + '" width="' + lar + '" height="' + Math.max(q.d, q.d2) * s + '"/>');
      if (o.scegli) g.push('<rect class="presa" data-tratto="' + q.i + '" x="' + X(q.z1) + '" y="0" width="' + lar + '" height="' + H + '"/>');
      const eti = t.fil ? 'M' + it(t.d) + '×' + it(t.fil.p) : t.t === 'arco' ? 'R' + it(t.r) : 'Ø' + it(t.t === 'gola' ? t.d : t.d);
      if (lar > 15 && t.t !== 'gola') { const dd = t.t === 'cono' ? null : t.d; if (dd) g.push('<path class="quota" d="M' + xm + ' ' + Y(dd) + 'V' + Y(-dd) + '"/>' + freccia(xm, Y(dd), 0) + freccia(xm, Y(-dd), 2)); const ym = Y(0); g.push(t.t === 'cono' ? testo(xm, Y(t.d) + 12 > ym ? ym - 4 : ym - 4, 'Ø' + it(t.d) + ' → Ø' + it(t.d2), 'q', ' transform="rotate(-90 ' + (xm + 3) + ' ' + ym + ')" text-anchor="middle"') : testo(xm - 3, ym, eti, 'q', ' transform="rotate(-90 ' + (xm - 3) + ' ' + ym + ')" text-anchor="middle"')); }
      else if (t.t === 'gola' && lar > 11) g.push(testo(xm + 4, Y(0), eti, 'q', ' transform="rotate(-90 ' + (xm + 4) + ' ' + Y(0) + ')" text-anchor="middle"'));
      else { let xx = Math.min(xm, ult - 44); ult = xx; g.push('<path class="quota" d="M' + xm + ' ' + Y(t.t === 'gola' ? t.d : q.d) + 'L' + xx + ' ' + (alto - 9) + '"/>' + testo(xx, alto - 12, eti + (t.t === 'gola' ? ' gola' : ''), 'q', ' text-anchor="middle"')); }
      const yl = Y(-D) + 14 + 15 * q.i; g.push('<path class="quota" d="M' + X(q.z1) + ' ' + (Y(-Math.max(q.d2, 1)) + 2) + 'V' + (yl + 3) + 'M' + X(0) + ' ' + yl + 'H' + X(q.z1) + '"/>' + freccia(X(0), yl, 1) + freccia(X(q.z1), yl, 3) + testo((X(q.z1) + X(0)) / 2, yl - 2.5, it(-q.z1), 'q l', ' text-anchor="middle"'));
      const ang = t.sm ? it(t.sm) + '×45°' : t.rg ? 'R' + it(t.rg) : ''; if (ang) { const xa = X(q.z0) - (t.sm || t.rg) * s / 2, ya = Y(t.d - (t.sm || t.rg)); g.push('<path class="quota" d="M' + xa + ' ' + ya + 'l8 -8"/>' + testo(xa + 9, ya - 7, ang, 'q p')); }
      if (t.rc) g.push(testo(X(q.z1) + t.rc * s + 3, Y(t.d) - 3, 'R' + it(t.rc), 'q p'));
    });
    g.push('<path class="quota" d="M' + X(0) + ' ' + Y(-1) + 'V' + (Y(-D) + 14 + 15 * nq - 10) + '"/>');
    if (c.foro) { let e = c.inte.map(q => 'Ø' + it(q.d) + '×' + it(q.l)).concat('foro Ø' + it(c.foro.d) + '×' + it(c.foro.l)).join('  '); if (p.maschio) e += '  M' + p.maschio.d; g.push(testo(4, H - 3, 'Interno: ' + e, 'q')); }
    function freccia(x, y, v) { return '<path class="freccia" d="M0 0L-2.2 6H2.2Z" transform="translate(' + x + ' ' + y + ') rotate(' + [0, 90, 180, 270][v] + ')"/>'; }
    return '<svg class="disegno" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Disegno quotato">' + g.join('') + '</svg>';
  };
})(window);
