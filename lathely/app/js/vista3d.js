// Lathely - vista 3D: pezzo tornito in metallo, autocentrante, utensile. Usa three.js, caricato solo quando serve.
(function (radice) {
  'use strict';
  const L = radice.L; let attesa = null;
  L.carica3D = () => attesa || (attesa = new Promise((ok, no) => { if (radice.THREE) return ok(); const s = document.createElement('script'); s.src = 'comuni/three.min.js'; s.onload = ok; s.onerror = () => { attesa = null; no(new Error('Vista 3D non disponibile')); }; document.head.appendChild(s); }));

  L.Vista3D = function (canvas) {
    const T = radice.THREE, ren = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.05;
    const sc = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 1, 2000), V = { sezione: false }, gira = new T.Group(), pezzo = new T.Group(); sc.add(gira); gira.add(pezzo);
    // stanza con pannelli luminosi, per i riflessi del metallo
    const st = new T.Scene(); st.background = new T.Color(0x2a3230); const pan = (w, h, x, y, z, i) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(i, i, i * 1.02), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); st.add(m); };
    pan(10, 3, 0, 9, 4, 9); pan(3, 8, 9, 3, 5, 5); pan(3, 8, -9, 2, 4, 3); pan(14, 1, 0, -6, 8, 0.8); pan(8, 2, 0, 5, -9, 4);
    const pm = new T.PMREMGenerator(ren), env = pm.fromScene(st, 0.03); sc.environment = env.texture; pm.dispose();
    const sole = new T.DirectionalLight(0xffffff, 1.6); sole.position.set(60, 120, 90); sc.add(sole);
    const mat = (c, r, m) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m }), acciaio = mat(0x6b777c, 0.42, 0.9), scuro = mat(0x2b3336, 0.5, 0.8), oro = mat(0xe2a62c, 0.3, 0.85), mPez = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.92, side: T.DoubleSide }), mTag = new T.MeshStandardMaterial({ color: 0xd9a35f, roughness: 0.6, metalness: 0.35, side: T.DoubleSide });
    let mesh = null, tappo = null, mand = null, dMand = 0, ut = null, nUt = null, lun = 60, d = 50; const cam0 = { a: 0.62, b: 0.42, k: 1 };

    function mandrino(D, sp) {
      if (mand) { gira.remove(mand); mand.traverse(o => o.geometry && o.geometry.dispose()); } mand = new T.Group(); dMand = D; const R = D / 2, zg = -sp;
      const c = new T.Mesh(new T.CylinderGeometry(R + 26, R + 26, 24, 64), acciaio); c.rotation.z = Math.PI / 2; c.position.x = zg - 34; mand.add(c); const c2 = new T.Mesh(new T.CylinderGeometry(R + 20, R + 26, 3, 64), scuro); c2.rotation.z = -Math.PI / 2; c2.position.x = zg - 21; mand.add(c2);
      for (let i = 0; i < 3; i++) { const g = new T.Group(), a = new T.Mesh(new T.BoxGeometry(22, 20, 16), scuro), b = new T.Mesh(new T.BoxGeometry(12, 11, 14), acciaio); a.position.set(zg - 11, R + 10, 0); b.position.set(zg - 5.6, R + 5.6, 0); b.scale.set(1, 1, 1.02); g.add(a, b); for (const q of [6, 14]) { const v = new T.Mesh(new T.CylinderGeometry(2.6, 2.6, 1, 16), acciaio); v.rotation.z = Math.PI / 2; v.position.set(zg + 0.2 - (q < 10 ? 0 : 0), R + q, 0); g.add(v); } g.rotation.x = i * 2 * Math.PI / 3; mand.add(g); }
      gira.add(mand);
    }
    // profilo semplificato: solo i punti dove cambia direzione
    function semplice(m, campo) {
      const r = [], n = m.n; let i = 0; while (i < n && !(m.est[i] > m.int[i] + 1e-3)) i++; const primo = i; if (i >= n) return null; const at = k => { let v = m[campo][k]; const z = m.zR - k * m.h; for (const f of m.filetti) if ((campo === 'int') === !!f.int && z <= f.z1 && z >= f.z2) { const h = f.h || 0.6134 * f.p, w = Math.abs((((z / f.p) % 1) + 1) % 1 - 0.5) * 2; v = f.int ? Math.max(v, f.x - h + h * w) : Math.abs(v - f.x - h) < h + 0.3 ? Math.min(v, f.x + h * w) : v; } return v; };
      let a = primo; r.push([m.zR - a * m.h, at(a)]); let base = a;
      while (base < n - 1) { let k = base + 1; const r0 = at(base); let lo = -1e9, hi = 1e9; for (; k < n && k - base < 1400; k++) { const v = (at(k) - r0) / (k - base), t = 0.03 / (k - base); if (v > hi || v < lo) break; lo = Math.max(lo, v - t); hi = Math.min(hi, v + t); } const f = Math.max(base + 1, k - 1); r.push([m.zR - f * m.h, at(f)]); base = f; if (m.est[f] <= m.int[f] + 1e-3) break; } a = 0; return r;
    }
    function rivolve(tratti, a0, a1, colore) {            // tratti: liste di punti [z,r]; facce separate, normali per tratto con smussamento sui raccordi
      const N = 72, pos = [], nor = [], col = [], idx = [];
      for (const q of tratti) {
        const nn = []; for (let i = 0; i < q.p.length - 1; i++) { const dz = q.p[i + 1][0] - q.p[i][0], dr = q.p[i + 1][1] - q.p[i][1], l = Math.hypot(dz, dr) || 1; nn.push([dr / l * q.v, -dz / l * q.v]); }
        for (let i = 0; i < nn.length; i++) for (const e of [0, 1]) {
          let n = nn[i]; const k = e ? nn[i + 1] : nn[i - 1]; if (k && n[0] * k[0] + n[1] * k[1] > 0.86) { const s = [n[0] + k[0], n[1] + k[1]], l = Math.hypot(...s); n = [s[0] / l, s[1] / l]; }
          const [z, r] = q.p[i + e], b = pos.length / 3; const c = colore(z, r, q); for (let j = 0; j <= N; j++) { const a = a0 + (a1 - a0) * j / N, s = Math.sin(a), o = Math.cos(a); pos.push(z, r * o, r * s); nor.push(n[0], n[1] * o, n[1] * s); col.push(c[0], c[1], c[2]); if (e && j < N) { const p = b - N - 1; idx.push(p + j, b + j, p + j + 1, b + j, b + j + 1, p + j + 1); } }
        }
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
    }
    V.materiale = function (m) {
      if (dMand !== m.d || lun !== m.sporg) { lun = m.sporg; d = m.d; mandrino(m.d, m.sporg); }
      if (mesh) { mesh.geometry.dispose(); pezzo.remove(mesh); mesh = null; } if (tappo) { tappo.geometry.dispose(); pezzo.remove(tappo); tappo = null; }
      const e = semplice(m, 'est'), q = semplice(m, 'int'); if (!e) return; const foro = q.some(p => p[1] > 0.05), R0 = m.d / 2 - 0.02, a0 = V.sezione ? 0.15 : 0, a1 = V.sezione ? Math.PI * 1.5 + 0.15 : Math.PI * 2, chiaro = [0.8, 0.83, 0.85], bruno = [0.2, 0.185, 0.18];
      const tr = [{ p: e, v: 1 }, { p: [[e[0][0], q[0][1]], e[0]], v: 1 }]; if (foro) tr.push({ p: q, v: -1 });
      mesh = new T.Mesh(rivolve(tr, a0, a1, (z, r, t) => t.p === e && r >= R0 ? bruno : chiaro), mPez); pezzo.add(mesh);
      if (V.sezione) { const pos = [], idx = [], zs = [...new Set(e.map(p => p[0]).concat(q.map(p => p[0])))].sort((a, b) => b - a), val = (l, z) => { for (let i = 1; i < l.length; i++) if (z >= l[i][0] - 1e-9) { const A = l[i - 1], B = l[i]; return A[0] === B[0] ? B[1] : A[1] + (B[1] - A[1]) * (A[0] - z) / (A[0] - B[0]); } return l[l.length - 1][1]; }; for (const a of [a0, a1]) { const b = pos.length / 3; zs.forEach((z, i) => { for (const r of [val(q, z), val(e, z)]) pos.push(z, r * Math.cos(a), r * Math.sin(a)); if (i) { const k = b + i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } }); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); tappo = new T.Mesh(g, mTag); pezzo.add(tappo); }
    };
    V.utensile = function (u, p) {
      if (!u) { if (ut) ut.visible = false; return; }
      if (nUt !== u) {
        if (ut) { sc.remove(ut); ut.traverse(o => o.geometry && o.geometry.dispose()); } nUt = u; ut = new T.Group(); const box = (w, h, s, x, y, z, m) => { const b = new T.Mesh(new T.BoxGeometry(w, h, s), m); b.position.set(x, y, z); ut.add(b); return b; };
        const estr = (pt, s, m) => { const h = new T.Shape(pt.map(q => new T.Vector2(q[0], q[1]))), b = new T.Mesh(new T.ExtrudeGeometry(h, { depth: s, bevelEnabled: false }), m); b.position.z = -s; ut.add(b); };
        const int = L.internoTipo(u.tipo);
        if (u.tipo === 'est' || u.tipo === 'int') { const P = Math.PI / 180, a1 = (180 - u.kr) * P, a2 = a1 - u.punta * P, l = 11, v = int ? -1 : 1, A = [Math.cos(a1) * l, v * Math.sin(a1) * l], B = [Math.cos(a2) * l, v * Math.sin(a2) * l]; estr([[0, 0], B, [A[0] + B[0], A[1] + B[1]], A], 4.5, oro); if (int) { const c = new T.Mesh(new T.CylinderGeometry(u.dmin * 0.38, u.dmin * 0.38, 90, 24), acciaio); c.rotation.z = Math.PI / 2; c.position.set(47, -u.dmin * 0.45, -3); ut.add(c); } else box(20, 60, 18, 13, 38, -9.6, scuro); }
        else if (u.tipo === 'gola' || u.tipo === 'tronca') { estr([[0, 0], [u.w, 0], [u.w - 0.3, 6], [0.3, 6]], 4, oro); box(u.w - 0.4, 26, 14, u.w / 2, 17, -8, acciaio); box(20, 42, 18, 7, 50, -9, scuro); }
        else if (u.tipo === 'filest') { estr([[0, 0], [2, 3.4], [7, 3.4], [5, 10], [-2, 10], [-2, 3.4]], 4, oro); box(18, 60, 18, 6, 38, -9.6, scuro); }
        else if (u.tipo === 'filint') { estr([[0, 0], [2, -3.4], [2, -8], [-2, -8], [-2, -3.4]], 4, oro); const c = new T.Mesh(new T.CylinderGeometry(u.dmin * 0.36, u.dmin * 0.36, 80, 24), acciaio); c.rotation.z = Math.PI / 2; c.position.set(39, -u.dmin * 0.5, -3); ut.add(c); }
        else { const r = (u.d || 6) / 2, h = r / Math.tan(59 * Math.PI / 180), k = new T.Mesh(new T.ConeGeometry(r, h, 24), acciaio); k.rotation.z = Math.PI / 2; k.position.x = h / 2; const c = new T.Mesh(new T.CylinderGeometry(r, r, 70, 24), u.tipo === 'maschio' ? oro : acciaio); c.rotation.z = Math.PI / 2; c.position.x = h + 35; ut.add(k, c); }
        sc.add(ut);
      }
      ut.visible = true; ut.position.set(p.z, p.x, 0);
    };
    V.gira = a => { gira.rotation.x = V.sezione ? 0 : a; };
    V.disegna = function () {
      const b = canvas.getBoundingClientRect(); if (!b.width) return; const pr = Math.min(2, window.devicePixelRatio || 1); if (canvas.width !== Math.round(b.width * pr) || canvas.height !== Math.round(b.height * pr)) { ren.setPixelRatio(pr); ren.setSize(b.width, b.height, false); cam.aspect = b.width / b.height; }
      const vis = lun + 40, dist = (Math.max(vis / cam.aspect, d * 2.1) / 2 / Math.tan(16 * Math.PI / 180) + d) * cam0.k, cx = -lun / 2 - 13; cam.position.set(cx + dist * Math.sin(cam0.a) * Math.cos(cam0.b), dist * Math.sin(cam0.b), dist * Math.cos(cam0.a) * Math.cos(cam0.b)); cam.lookAt(cx, d * 0.12, 0); cam.updateProjectionMatrix(); ren.render(sc, cam);
    };
    const dita = new Map(); canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', e => { dita.set(e.pointerId, [e.clientX, e.clientY]); try { canvas.setPointerCapture(e.pointerId); } catch (q) { /* dito gia alzato */ } });
    canvas.addEventListener('pointermove', e => { const p = dita.get(e.pointerId); if (!p) return; if (dita.size === 1) { cam0.a -= (e.clientX - p[0]) * 0.008; cam0.b = Math.max(-1.3, Math.min(1.4, cam0.b + (e.clientY - p[1]) * 0.008)); } else { const o = [...dita.entries()].find(k => k[0] !== e.pointerId)[1], a = Math.hypot(p[0] - o[0], p[1] - o[1]), b = Math.hypot(e.clientX - o[0], e.clientY - o[1]); cam0.k = Math.max(0.3, Math.min(3, cam0.k * a / (b || 1))); } dita.set(e.pointerId, [e.clientX, e.clientY]); V.disegna(); });
    const via = e => dita.delete(e.pointerId); canvas.addEventListener('pointerup', via); canvas.addEventListener('pointercancel', via);
    canvas.addEventListener('wheel', e => { e.preventDefault(); cam0.k = Math.max(0.3, Math.min(3, cam0.k * (e.deltaY > 0 ? 1.1 : 0.9))); V.disegna(); }, { passive: false });
    V.libera = () => { V.disegna = V.materiale = V.utensile = () => {}; env.dispose(); ren.dispose(); if (ren.forceContextLoss) ren.forceContextLoss(); };
    return V;
  };
})(window);
