// ===== Hich-Officina: lavoro guidato, il disegno del pezzo (si aggiorna mentre scrivi) e il percorso della lavorazione scelta =====
// Diviso da schermi_lavoro.js. K = stato comune della schermata (S, L, corpo, tela, scelta, prop, tutto...).
(function () {
  'use strict';
  const A = window.App, O = A.O, fmt = A.fmt;
  A.lavoroDisegno = K => {
    const { S, L, corpo, tela } = K, tutto = () => K.tutto();
    const { col, num, NOMI_FORMA } = A.lavoroComune;
    // ----- disegno del pezzo (si aggiorna mentre scrivi) -----
    const zone = [];   // aree toccabili: {x0,y0,x1,y1,i}
    const disegna = () => {
      const W = tela.clientWidth || 340, H = tela.clientHeight || 220, dpr = window.devicePixelRatio || 1;
      tela.width = Math.round(W * dpr); tela.height = Math.round(H * dpr);
      const g = tela.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      zone.length = 0;
      g.font = '600 11px system-ui'; g.textAlign = 'center';
      if (S.modo === 'tornio') disegnaTornio(g, W, H); else disegnaFresa(g, W, H);
      if (S.passo === 2) disegnaPercorsoFase(g, W, H);
    };
    // ----- passo 3: il percorso della lavorazione scelta, sopra il disegno -----
    let trasf = null;
    const cachePerc = {};
    const percorsoFase = f => {
      const cor = ((L().scelte || {}).correzioni || {})[f.chiave] || {}, chiave = f.chiave + JSON.stringify(cor);
      if (cachePerc[chiave]) return cachePerc[chiave];
      let P = [];
      try {
        const c = Object.assign({}, f.c);
        if (num(cor.ap) > 0 && num(c.ap) > 0) c.ap = num(cor.ap);
        if (num(cor.np) > 0) c.n = Math.round(num(cor.np));
        const r = S.modo === 'tornio' ? O.gcodeTornio(f.op, c) : O.gcodeFresa(f.op, c);
        P = (r && r.percorso) || [];
      } catch (e) { P = []; }
      return (cachePerc[chiave] = P);
    };
    const disegnaPercorsoFase = (g, W) => {
      if (!trasf || !K.prop || !K.prop.fasi) return;
      const f = K.prop.fasi.find(x => x.chiave === S.faseScelta);
      if (!f) return;
      const P = percorsoFase(f), X = trasf.X, Y = trasf.Y, tor = trasf.tor;
      const pt = (a, b) => (tor ? [X(b), Y(a / 2)] : [X(a), Y(b)]);
      g.save(); g.lineWidth = 1.6;
      [true, false].forEach(rap => {
        g.beginPath(); g.setLineDash(rap ? [4, 4] : []); g.strokeStyle = rap ? col('--tenue') : col('--avviso'); g.globalAlpha = rap ? 0.7 : 0.95;
        P.forEach(m => { if (!!m.rapido !== rap) return; const a = tor ? pt(m.x0, m.z0) : pt(m.x0, m.y0), b = tor ? pt(m.x, m.z) : pt(m.x, m.y); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); });
        g.stroke();
      });
      g.restore();
      quota(g, String(f.titolo).replace(/ T\d+$/, ''), W / 2, 14, col('--avviso'));
    };
    const quota = (g, t0, x, y, c) => { const t = window.Lingua ? String(t0).replace(/^(\d+ )?(.*)$/, (m, n, r) => (n || '') + window.Lingua.t(r)) : t0; g.font = '600 11px system-ui'; const w = g.measureText(t).width + 8; g.fillStyle = col('--pannello'); g.globalAlpha = 0.85; g.fillRect(x - w / 2, y - 9, w, 15); g.globalAlpha = 1; g.fillStyle = c || col('--testo'); g.fillText(t, x, y + 2); };
    const disegnaTornio = (g, W, H) => {
      const T = L(), dg = num(T.grezzo.dg) || 40;
      const pr = O.puntiTornio(T.tratti, { dg, smussoTesta: T.smussoTesta });
      const lung = pr.errore ? (num(T.grezzo.lg) || 50) : Math.max(pr.lunghezza, 10);
      const F2 = T.fase2 && T.fase2.on && num(T.fase2.lTot) > (pr.lunghezza || 0) ? T.fase2 : null, lTot = F2 ? num(F2.lTot) : 0;   // lato B: si disegna il pezzo intero
      const zMin = -Math.max(lung, lTot) - 6, zMax = 4, rMax = dg / 2 + 3;
      const sc = Math.min((W - 24) / (zMax - zMin), (H - 56) / (2 * rMax));
      const largo = (zMax - zMin) * sc, X = z => (W + largo) / 2 - (zMax - z) * sc, Y = r => H / 2 - r * sc;
      trasf = { tor: true, X, Y };
      // grezzo e asse
      g.fillStyle = col('--tenue'); g.globalAlpha = 0.14; g.fillRect(X(zMin + 2), Y(dg / 2), X(0) - X(zMin + 2), dg * sc); g.globalAlpha = 1;
      g.strokeStyle = col('--tenue'); g.setLineDash([10, 4, 2, 4]); g.beginPath(); g.moveTo(4, Y(0)); g.lineTo(W - 4, Y(0)); g.stroke(); g.setLineDash([]);
      if (pr.errore) { quota(g, pr.errore, W / 2, H / 2, col('--errore')); return; }
      const gt = O.trattiTornio(pr.punti.map(p => Object.assign({}, p)));
      const poli = gt.errore ? pr.punti.map(p => ({ a: p.z, b: p.x / 2 })) : O.polilineaProfilo(gt.tratti, 0.25);
      let poliB = [];
      if (F2) {
        const pb = O.puntiTornio(F2.tratti, { smussoTesta: F2.smussoTesta });
        if (!pb.errore) { const gb = O.trattiTornio(pb.punti.map(p => Object.assign({}, p))); poliB = (gb.errore ? pb.punti.map(p => ({ a: p.z, b: p.x / 2 })) : O.polilineaProfilo(gb.tratti, 0.25)).map(p => ({ a: -lTot - p.a, b: p.b })); }
        const zA = -pr.lunghezza, zB = -lTot + (pb.errore ? 0 : pb.lunghezza);
        if (zA - zB > 0.01) { g.fillStyle = col('--accento'); g.globalAlpha = 0.2; g.fillRect(X(zB), Y(dg / 2), X(zA) - X(zB), dg * sc); g.globalAlpha = 1; }   // la parte che resta del grezzo
      }
      [poli, poliB].filter(q => q.length).forEach(poli => [1, -1].forEach(k => {
        g.fillStyle = col('--accento'); g.globalAlpha = 0.2;
        g.beginPath(); g.moveTo(X(poli[0].a), Y(0)); poli.forEach(p => g.lineTo(X(p.a), Y(k * p.b))); g.lineTo(X(poli[poli.length - 1].a), Y(0)); g.closePath(); g.fill(); g.globalAlpha = 1;
        g.strokeStyle = gt.errore ? col('--errore') : col('--accento2'); g.lineWidth = k > 0 ? 2.4 : 1.2; g.globalAlpha = k > 0 ? 1 : 0.5;
        g.beginPath(); poli.forEach((p, i) => (i ? g.lineTo(X(p.a), Y(k * p.b)) : g.moveTo(X(p.a), Y(k * p.b)))); g.stroke(); g.globalAlpha = 1;
      }));
      // tratti: zona toccabile, quote, filetti
      const segna = (tratti, lato) => { let z = 0; tratti.forEach((t, n) => {
        const i = lato ? lato + n : n;
        const d = num(t.d), l = num(t.l); if (!(d > 0 && l > 0)) return;
        const za = z, zb = z - l; z = zb;
        const Z = lato ? q => X(-lTot - q) : X, x0 = Z(za), x1 = Z(zb);
        zone.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0: 0, y1: H, i });
        if (i === K.scelta) { g.fillStyle = col('--avviso'); g.globalAlpha = 0.18; g.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0), H); g.globalAlpha = 1; }
        if (num(t.fil) > 0 && (t.tipo || 'cil') === 'cil') { g.strokeStyle = col('--ok'); g.lineWidth = 1.2; g.beginPath(); for (let zz = za, k = 0; zz > zb + (num(t.gola) || 0); zz -= Math.max(num(t.fil), 3 / sc) / 2, k++) { const y = Y(d / 2 - (k % 2 ? Math.min(0.6 * num(t.fil), d * 0.15) : 0)); k ? g.lineTo(Z(zz), y) : g.moveTo(Z(zz), y); } g.stroke(); }
        if (Math.abs(x1 - x0) > 34) quota(g, 'Ø' + fmt(d, 2) + (t.toll ? ' ' + t.toll : '') + (num(t.fil) > 0 ? ' ' + (t.filNome || 'M') : ''), (x0 + x1) / 2, Y(d / 2) - 10, i === K.scelta ? col('--avviso') : null);
        if (Math.abs(x1 - x0) > 24) quota(g, fmt(l, 2), (x0 + x1) / 2, Y(-d / 2) + 12, col('--tenue'));
        g.fillStyle = i === K.scelta ? col('--avviso') : col('--tenue'); g.font = '700 10px system-ui'; g.fillText((lato || '') + (n + 1), (x0 + x1) / 2, H - 4);
      }); };
      segna(T.tratti, ''); if (F2) segna(F2.tratti, 'B');
    };
    const disegnaFresa = (g, W, H) => {
      const F = L(), lx = num(F.grezzo.lx) || 100, ly = num(F.grezzo.ly) || 60;
      const m0 = 30, sc = Math.min((W - 2 * m0) / lx, (H - 2 * m0) / ly);
      const ox = (W - lx * sc) / 2, oy = (H + ly * sc) / 2;
      const X = x => ox + x * sc, Y = y => oy - y * sc;
      trasf = { tor: false, X, Y };
      g.fillStyle = col('--campo'); g.strokeStyle = col('--bordo'); g.lineWidth = 1.5;
      g.fillStyle = col('--accento'); g.globalAlpha = 0.12; g.fillRect(X(0), Y(ly), lx * sc, ly * sc); g.globalAlpha = 1;
      g.strokeStyle = F.grezzo.contorna ? col('--accento2') : col('--tenue'); g.lineWidth = F.grezzo.contorna ? 2.2 : 1.2; g.strokeRect(X(0), Y(ly), lx * sc, ly * sc);
      // origine e quote del pezzo
      g.strokeStyle = col('--tenue'); g.lineWidth = 1.2; g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(0) + 22, Y(0)); g.moveTo(X(0), Y(0)); g.lineTo(X(0), Y(0) - 22); g.stroke();
      quota(g, fmt(lx, 2), X(lx / 2), Y(0) + 12, col('--tenue')); g.save(); g.translate(X(lx) + 12, Y(ly / 2)); g.rotate(-Math.PI / 2); quota(g, fmt(ly, 2), 0, 0, col('--tenue')); g.restore();
      let ent = [];
      try { ent = O.entitaFresa(F.forme.map(f => Object.assign({}, f, { spenta: false })), null); } catch (e) { ent = []; }
      // ogni forma: il suo gruppo di entita (in ordine)
      let k = 0;
      F.forme.forEach((f, i) => {
        const n = f.tipo === 'foriCerchio' ? Math.max(1, Math.round(num(f.n) || 1)) : f.tipo === 'foriGriglia' ? Math.max(1, Math.round(num(f.nx) || 1)) * Math.max(1, Math.round(num(f.ny) || 1)) : 1;
        const mie = ent.slice(k, k + n); k += n;
        const sel = i === K.scelta, c = sel ? col('--avviso') : /^fori|^foro/.test(f.tipo) ? col('--avviso') : col('--ok');
        let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
        const box = (x, y, r) => { bx0 = Math.min(bx0, x - r); bx1 = Math.max(bx1, x + r); by0 = Math.min(by0, y - r); by1 = Math.max(by1, y + r); };
        mie.forEach(e => {
          g.strokeStyle = c; g.fillStyle = c; g.lineWidth = sel ? 3 : 2;
          if (e.tipo === 'punto') { const r = Math.max(3, num(e.lav[0].d) / 2 * sc); g.globalAlpha = 0.25; g.beginPath(); g.arc(X(e.x), Y(e.y), r, 0, 7); g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(X(e.x), Y(e.y), r, 0, 7); g.stroke(); box(X(e.x), Y(e.y), r + 6); return; }
          if (e.tipo === 'cerchio') { g.globalAlpha = 0.2; g.beginPath(); g.arc(X(e.cx), Y(e.cy), e.r * sc, 0, 7); g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(X(e.cx), Y(e.cy), e.r * sc, 0, 7); g.stroke(); box(X(e.cx), Y(e.cy), e.r * sc); return; }
          if (e.tipo === 'asola') { g.save(); g.lineCap = 'round'; g.lineWidth = Math.max(3, e.w * sc); g.globalAlpha = 0.3; g.beginPath(); g.moveTo(X(e.x1), Y(e.y1)); g.lineTo(X(e.x2), Y(e.y2)); g.stroke(); g.restore(); box(X(e.x1), Y(e.y1), e.w * sc / 2); box(X(e.x2), Y(e.y2), e.w * sc / 2); return; }
          const pr = O.profiloCAD(e);
          const gg = O.costruisciProfilo(pr.punti.map(p => ({ a: p.x, b: p.y, tratto: p.tratto, r: p.r, raccordo: p.raccordo, smusso: p.smusso })), pr.chiuso);
          const poli = gg.errore ? pr.punti.map(p => ({ a: p.x, b: p.y })) : O.polilineaProfilo(gg.tratti, 0.5);
          g.beginPath(); poli.forEach((p, j) => (j ? g.lineTo(X(p.a), Y(p.b)) : g.moveTo(X(p.a), Y(p.b)))); if (pr.chiuso) g.closePath();
          g.globalAlpha = 0.18; g.fill(); g.globalAlpha = 1; g.strokeStyle = gg.errore ? col('--errore') : c; g.stroke();
          poli.forEach(p => box(X(p.a), Y(p.b), 0));
        });
        // quote sul disegno della forma scelta
        if (sel && mie.length) {
          const lim = O.limitiCAD(mie);
          const dim = (xa, ya, xb, yb, t) => {
            g.strokeStyle = col('--avviso'); g.fillStyle = col('--avviso'); g.lineWidth = 1;
            g.beginPath(); g.moveTo(xa, ya); g.lineTo(xb, yb); g.stroke();
            [[xa, ya], [xb, yb]].forEach(([x, y]) => { g.beginPath(); g.moveTo(x - (yb === ya ? 0 : 4), y - (yb === ya ? 4 : 0)); g.lineTo(x + (yb === ya ? 0 : 4), y + (yb === ya ? 4 : 0)); g.stroke(); });
            quota(g, t, (xa + xb) / 2, (ya + yb) / 2 - (yb === ya ? 8 : 0), col('--avviso'));
          };
          if (/^foro$|^fori/.test(f.tipo)) {
            mie.slice(0, 12).forEach(e => { const d = num(e.lav[0].d); quota(g, (f.foro === 'maschio' ? 'M' : 'Ø') + fmt(d, 2) + '  X' + fmt(e.x, 2) + ' Y' + fmt(e.y, 2), X(e.x), Y(e.y) + Math.max(14, d / 2 * sc + 12), col('--avviso')); });
          } else if (lim) {
            const wx = lim.x1 - lim.x0, wy = lim.y1 - lim.y0;
            dim(X(lim.x0), Y(lim.y0) + 16, X(lim.x1), Y(lim.y0) + 16, fmt(wx, 2));
            dim(X(lim.x1) + 16, Y(lim.y1), X(lim.x1) + 16, Y(lim.y0), fmt(wy, 2));
            quota(g, 'da origine X' + fmt(lim.x0, 2) + ' Y' + fmt(lim.y0, 2), Math.min(Math.max(X(lim.x0) + 48, 60), 330), Math.min(Y(lim.y0) + 32, H - 8), col('--avviso'));
          }
        }
        if (isFinite(bx0)) { zone.push({ x0: bx0 - 4, y0: by0 - 4, x1: bx1 + 4, y1: by1 + 4, i }); quota(g, String(i + 1) + ' ' + NOMI_FORMA[f.tipo], (bx0 + bx1) / 2, Math.max(10, by0 - 8), sel ? col('--avviso') : col('--testo')); }
      });
    };
    tela.addEventListener('click', e => {
      const b = tela.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
      const z = zone.filter(q => x >= q.x0 && x <= q.x1 && y >= q.y0 && y <= q.y1).sort((a, c) => (a.x1 - a.x0) * (a.y1 - a.y0) - (c.x1 - c.x0) * (c.y1 - c.y0))[0];
      if (!z) return;
      if (S.passo !== 1) S.passo = 1;
      K.scelta = z.i; S.aperta = K.scelta; A.salva(); tutto();
      const card = corpo.querySelector('[data-i="' + z.i + '"]'); if (card) card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });

    return { disegna, zone };
  };
})();
