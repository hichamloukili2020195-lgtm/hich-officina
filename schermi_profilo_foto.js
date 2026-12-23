// ===== Hich-Officina: "Ripassa il profilo" sulla foto del disegno =====
// Tornio: 1 tocchi l'asse (la linea tratto e punto), 2 ripassi col dito il profilo sopra l'asse; fresa: ripassi il
// contorno tutto intorno. L'app raddrizza il tratto (rette, spigoli, archi), lo aggancia alle linee del disegno e prende
// le misure dalle quote lette vicino al profilo; quelle che non tornano restano misurate sulla foto, da controllare.
// Due dita: ingrandisci e sposta. Il risultato va nel disegno del tornio o nel CAD della fresa, dove si corregge.
(function () {
  'use strict';
  const A = window.App, O = A.O, el = A.el, fmt = A.fmt;
  const col = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#888';
  const svg = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';

  /**
   * Monta la vista dentro box. ctx = {S (sezione dalDisegno), img: () => immagine caricata o null, quote: () => quote lette,
   * radice: contenitore per lo schermo intero}. Ritorna {aggiorna}.
   */
  A.profiloFoto = function (box, ctx) {
    const S = ctx.S;
    const P = S.prof = S.prof || {};
    if (!P.modo) P.modo = S.modo === 'fresa' ? 'fresa' : 'tornio';
    if (!Array.isArray(P.tratti)) P.tratti = [];
    if (!Array.isArray(P.fissate)) P.fissate = [];   // quote gialle assegnate a mano a un tratto del profilo
    if (P.aggancia === undefined) P.aggancia = true;
    let vista = { z: 1, x: 0, y: 0 }, tratto = null, dita = new Map(), pinch = null, scegliScala = false, scegliQuota = false, quotaScelta = null, colpo = null;
    let pixel = null, pixelDi = null, ris = null, mod = null;

    const passi = el('div', { class: 'pf-passi', 'aria-live': 'polite' });
    const scelte = el('div', { class: 'chips', role: 'group', 'aria-label': 'Macchina' });
    const tela = el('canvas', { class: 'pf-tela', 'aria-label': 'Foto del disegno: ripassa il profilo col dito, due dita per ingrandire' });
    const barra = el('div', { class: 'chips pf-barra' });
    const esito = el('div', { class: 'pf-esito' });
    const aiuto = el('p', { class: 'pf-aiuto' });
    const sceltaBox = el('div', { class: 'chips pf-scelta' });
    box.append(scelte, passi, el('div', { class: 'dd-foto pf-foto' }, [tela]), aiuto, sceltaBox, barra, esito);

    // ----- pixel della foto: per agganciare le linee e trovare l'asse -----
    const scuro = (x, y) => {
      if (!pixel) return 0;
      const xi = Math.round(x), yi = Math.round(y);
      if (xi < 0 || yi < 0 || xi >= pixel.width || yi >= pixel.height) return 0;
      const k = (yi * pixel.width + xi) * 4, d = pixel.data;
      const lum = 0.3 * d[k] + 0.59 * d[k + 1] + 0.11 * d[k + 2];
      return Math.max(0, Math.min(1, (200 - lum) / 140));
    };
    const caricaPixel = img => {
      if (!img || pixelDi === img) return;
      pixelDi = img;
      try { const c = document.createElement('canvas'); c.width = img.naturalWidth || img.width; c.height = img.naturalHeight || img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); pixel = g.getImageData(0, 0, c.width, c.height); } catch (e) { pixel = null; }
    };

    // ----- calcolo -----
    const iw = img => img.naturalWidth || img.width, ih = img => img.naturalHeight || img.height;
    const perSchermo = img => iw(img) / ((tela.clientWidth || 340) * vista.z);   // pixel della foto per pixel dello schermo
    const calcola = () => {
      const img = ctx.img(); ris = null; mod = null;
      if (!img) return;
      if (aTocchi()) return;   // a tocchi il profilo viene dai tratti scritti, non dal ripasso
      const pts = [].concat(...P.tratti);
      if (pts.length < 2 || (P.modo === 'tornio' && !(P.asseY > 0))) return;
      const ps = iw(img) / (tela.clientWidth || 340);   // tolleranza in pixel della foto: 3 pixel dello schermo senza zoom
      mod = O.raddrizza(pts, { tol: 3 * ps / Math.max(1, Math.min(4, P.zTratto || 1)) });
      if (P.aggancia && pixel) mod = O.agganciaBordi(mod, scuro, Math.max(4, Math.round(5 * ps)));
      ris = P.modo === 'tornio' ? O.profiloTornio(mod, P.asseY, ctx.quote(), iw(img), ih(img), { k: P.k, testa: P.testa, fissate: P.fissate })
        : O.profiloFresa(mod, ctx.quote(), iw(img), ih(img), { k: P.k });
    };

    // ----- disegno -----
    const daFoto = (img, W) => { const s = W / iw(img) * vista.z; return { s, ox: vista.x, oy: vista.y }; };
    const disegna = () => {
      const img = ctx.img();
      const W = tela.clientWidth || 340, H = img ? Math.round(W * ih(img) / iw(img)) : 160, dpr = window.devicePixelRatio || 1;
      tela.style.height = H + 'px'; tela.width = Math.round(W * dpr); tela.height = Math.round(H * dpr);
      const g = tela.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      if (!img) { g.fillStyle = col('--tenue'); g.font = '14px system-ui'; g.textAlign = 'center'; g.fillText(A.tx('Fai una foto del disegno, dritta e senza riflessi'), W / 2, H / 2); return; }
      const t = daFoto(img, W), X = x => t.ox + x * t.s, Y = y => t.oy + y * t.s;
      g.drawImage(img, t.ox, t.oy, iw(img) * t.s, ih(img) * t.s);
      g.fillStyle = 'rgba(11,18,32,0.18)'; g.fillRect(0, 0, W, H);
      // quote lette: puntini (verdi se usate)
      const usate = new Set(ris && ris.usate || []), vicine = new Set(ris && ris.quoteVicine || []);
      (ctx.quote() || []).forEach(q => {
        if (q.stato === 'no') return;
        g.fillStyle = usate.has(q.id) ? col('--ok') : vicine.has(q.id) ? col('--avviso') : 'rgba(150,160,180,0.6)';
        const qx = X(q.x * iw(img)), qy = Y(q.y * ih(img));
        if (aTocchi() && P.tocchi && P.tocchi.usate.includes(q.id)) usate.add(q.id);
        const gialla = aTocchi() ? !usate.has(q.id) : (!usate.has(q.id) && vicine.has(q.id)), alPasso3 = aTocchi() || !!(mod && mod.vertici.length > 1);
        g.beginPath(); g.arc(qx, qy, scegliQuota || (gialla && alPasso3) ? 7 : usate.has(q.id) ? 5 : 3.5, 0, 7); g.fill();
        if (gialla && alPasso3) { g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.arc(qx, qy, 7, 0, 7); g.stroke(); }
        if (scegliQuota || (gialla && alPasso3)) {   // si legge il valore accanto al puntino, per scegliere quello giusto
          const tx = String(q.testo || valoreQuota(q));
          g.font = '700 13px system-ui'; g.textAlign = 'left'; g.lineWidth = 3; g.strokeStyle = 'rgba(11,18,32,0.9)'; g.strokeText(tx, qx + 9, qy + 4); g.fillStyle = '#fff'; g.fillText(tx, qx + 9, qy + 4);
        }
        if (quotaScelta && quotaScelta.id === q.id) { g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.arc(qx, qy, 12, 0, 7); g.stroke(); }
      });
      // asse
      if (P.modo === 'tornio' && P.asseY > 0) {
        g.strokeStyle = col('--accento2'); g.lineWidth = 2; g.setLineDash([14, 5, 3, 5]);
        g.beginPath(); g.moveTo(0, Y(P.asseY)); g.lineTo(W, Y(P.asseY)); g.stroke(); g.setLineDash([]);
      }
      // tratti a mano
      g.strokeStyle = 'rgba(255,150,40,0.85)'; g.lineWidth = 2;
      P.tratti.concat(tratto ? [tratto] : []).forEach(tr => { g.beginPath(); tr.forEach((p, i) => (i ? g.lineTo(X(p.x), Y(p.y)) : g.moveTo(X(p.x), Y(p.y)))); g.stroke(); });
      // profilo corretto (e la sua meta sotto l'asse, per il tornio)
      if (mod && mod.vertici.length > 1) {
        const linea = (spec) => {
          g.beginPath();
          mod.vertici.forEach((p, i) => {
            const y = spec ? 2 * P.asseY - p.y : p.y;
            if (!i) { g.moveTo(X(p.x), Y(y)); return; }
            const l = mod.lati[i - 1];
            if (l.tipo === 'arco' && l.m) {
              const a = mod.vertici[i - 1], m = { x: l.m.x, y: spec ? 2 * P.asseY - l.m.y : l.m.y }, c = O.cerchioPerPunti([{ x: a.x, y: spec ? 2 * P.asseY - a.y : a.y }, m, { x: p.x, y }]);
              if (c) {
                const a0 = Math.atan2((spec ? 2 * P.asseY - a.y : a.y) - c.cy, a.x - c.cx), a1 = Math.atan2(y - c.cy, p.x - c.cx), am = Math.atan2(m.y - c.cy, m.x - c.cx);
                const norm = v => ((v - a0) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
                g.arc(X(c.cx), Y(c.cy), c.r * t.s, a0, a1, norm(am) > norm(a1));
                return;
              }
            }
            g.lineTo(X(p.x), Y(y));
          });
          g.stroke();
        };
        g.lineJoin = 'round'; g.lineCap = 'round';
        g.strokeStyle = col('--ok'); g.lineWidth = 4; linea(false);
        g.fillStyle = col('--ok'); mod.vertici.forEach(p => { g.beginPath(); g.arc(X(p.x), Y(p.y), 4, 0, 7); g.fill(); });
        if (P.modo === 'tornio') { g.globalAlpha = 0.5; g.lineWidth = 2; g.setLineDash([6, 4]); linea(true); g.setLineDash([]); g.globalAlpha = 1; }
      }
    };

    // ----- tocchi: un dito disegna, due dita ingrandiscono e spostano -----
    const inFoto = e => { const img = ctx.img(), b = tela.getBoundingClientRect(), t = daFoto(img, b.width); return { x: (e.clientX - b.left - t.ox) / t.s, y: (e.clientY - b.top - t.oy) / t.s }; };
    const limita = () => { const W = tela.clientWidth || 340, H = tela.clientHeight || 200; vista.z = Math.max(1, Math.min(8, vista.z)); vista.x = Math.min(0, Math.max(W - W * vista.z, vista.x)); vista.y = Math.min(0, Math.max(H - H * vista.z, vista.y)); };
    tela.style.touchAction = 'none';
    tela.addEventListener('pointerdown', e => {
      if (!ctx.img()) return;
      tela.setPointerCapture && tela.setPointerCapture(e.pointerId);
      dita.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (dita.size === 2) {   // due dita: niente tratto e niente tocco, si ingrandisce
        tratto = null; colpo = null;
        const [a, b] = Array.from(dita.values());
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, z: vista.z, vx: vista.x, vy: vista.y };
        return;
      }
      if (dita.size > 1) return;
      const p = inFoto(e);
      // il tocco sull'asse (o sulla misura da scrivere) vale quando si alza il dito: se nel frattempo arriva il
      // secondo dito per ingrandire, non conta
      if (aTocchi() || scegliScala || scegliQuota || (P.modo === 'tornio' && !(P.asseY > 0))) { colpo = { p, x: e.clientX, y: e.clientY }; return; }
      // un tocco su un puntino giallo sceglie quella quota (senza premere altro); se il dito scorre e un tratto a mano libera
      if (P.modo === 'tornio' && mod && quotaSotto(p)) colpo = { p, x: e.clientX, y: e.clientY, quota: true };
      tratto = [p];
    });
    tela.addEventListener('pointermove', e => {
      if (!dita.has(e.pointerId)) return;
      dita.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && dita.size === 2) {
        const [a, b] = Array.from(dita.values()), bb = tela.getBoundingClientRect();
        const z = pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / (pinch.d || 1), mx = (a.x + b.x) / 2 - bb.left, my = (a.y + b.y) / 2 - bb.top;
        const px0 = pinch.mx - bb.left, py0 = pinch.my - bb.top;
        vista.z = z; vista.x = mx - (px0 - pinch.vx) * z / pinch.z; vista.y = my - (py0 - pinch.vy) * z / pinch.z;
        limita(); disegna(); return;
      }
      if (colpo && Math.hypot(e.clientX - colpo.x, e.clientY - colpo.y) > 12) colpo = null;   // il dito scorre: non e un tocco
      if (tratto) { tratto.push(inFoto(e)); disegna(); }
    });
    const fine = e => {
      dita.delete(e.pointerId);
      if (pinch) { if (dita.size < 2) pinch = null; colpo = null; return; }
      if (colpo && e.type === 'pointerup') {
        const p = colpo.p, daPuntino = colpo.quota; colpo = null;
        if (aTocchi()) { toccaTocchi(p); return; }
        if (daPuntino) { tratto = null; scegliQuota = true; scegliScala = false; quotaScelta = null; toccaQuota(p); return; }
        if (scegliScala) { tocca(p); return; }
        if (scegliQuota) { toccaQuota(p); return; }
        if (P.modo === 'tornio' && !(P.asseY > 0)) {   // passo 1: l'asse
          const img = ctx.img(), r = Math.round(12 * perSchermo(img));
          P.asseY = pixel ? O.trovaAsse(p.y, scuro, Math.max(0, p.x - iw(img) * 0.25), Math.min(iw(img) - 1, p.x + iw(img) * 0.25), r) : p.y;
          A.salva(); aggiorna(); return;
        }
      }
      colpo = null;
      if (tratto && tratto.length > 2) { P.tratti.push(tratto.map(p => ({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 }))); P.zTratto = vista.z; A.salva(); }
      tratto = null; aggiorna();
    };
    tela.addEventListener('pointerup', fine); tela.addEventListener('pointercancel', fine);

    // scala scritta a mano: si tocca un tratto del profilo corretto e si scrive quanto misura
    const tocca = async p => {
      scegliScala = false;
      if (!mod) return;
      let meglio = null, dm = Infinity;
      mod.lati.forEach((l, i) => {
        const a = mod.vertici[i], b = mod.vertici[i + 1], vx = b.x - a.x, vy = b.y - a.y, L2 = vx * vx + vy * vy || 1;
        const u = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / L2)), d = Math.hypot(a.x + u * vx - p.x, a.y + u * vy - p.y);
        if (d < dm) { dm = d; meglio = { l, a, b }; }
      });
      const img = ctx.img();
      if (!meglio || dm > 25 * perSchermo(img)) { A.avviso('Tocca una linea verde del profilo'); aggiorna(); return; }
      const diam = P.modo === 'tornio' && meglio.l.dir === 'h';
      const t = await A.chiedi(diam ? 'Diametro di questo tratto (mm)' : 'Lunghezza di questo tratto (mm)', { nota: 'Lo leggi sul disegno: da questa misura l\'app ricava tutte le altre' });
      const v = O.num(t);
      if (!(v > 0)) { aggiorna(); return; }
      const px = diam ? 2 * Math.abs(P.asseY - meglio.a.y) : Math.hypot(meglio.b.x - meglio.a.x, meglio.b.y - meglio.a.y);
      if (px > 1) { P.k = v / px; A.salva(); }
      aggiorna();
    };

    // quote gialle: si tocca un puntino (una quota letta dal disegno), poi la linea del profilo a cui si riferisce
    const latoVicino = p => {
      let meglio = null, dm = Infinity;
      mod.lati.forEach((l, i) => {
        const a = mod.vertici[i], b = mod.vertici[i + 1], vx = b.x - a.x, vy = b.y - a.y, L2 = vx * vx + vy * vy || 1;
        const u = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / L2)), d = Math.hypot(a.x + u * vx - p.x, a.y + u * vy - p.y);
        if (d < dm) { dm = d; meglio = { l, a, b, dm: d }; }
      });
      return meglio && dm <= 25 * perSchermo(ctx.img()) ? meglio : null;
    };
    const valoreQuota = q => (q.tipo === 'filetto' ? q.d : q.valore);
    /** La quota letta piu vicina al punto p (coordinate della foto), se sta entro un tocco di dito (26 pixel dello schermo). */
    const quotaSotto = p => {
      const img = ctx.img(); if (!img) return null;
      const raggio = 26 * perSchermo(img); let q = null, dm = Infinity;
      (ctx.quote() || []).forEach(c => { if (c.stato === 'no') return; const d = Math.hypot(c.x * iw(img) - p.x, c.y * ih(img) - p.y); if (d < dm) { dm = d; q = c; } });
      return q && dm <= raggio ? q : null;
    };
    const assegna = (q, lato, kind) => {
      const v = valoreQuota(q);
      const mx = (lato.a.x + lato.b.x) / 2, my = (lato.a.y + lato.b.y) / 2;
      P.fissate = P.fissate.filter(f => f.id !== q.id && !(f.kind === kind && Math.hypot(f.mx - mx, f.my - my) < 6));
      P.fissate.push({ id: q.id, kind, v, testo: q.testo || String(v), tipo: q.tipo, p: q.p, toll: q.toll, mx, my });
      quotaScelta = null; sceltaBox.innerHTML = ''; A.salva();
      A.avviso((kind === 'd' ? 'Diametro ' : kind === 'l' ? 'Lunghezza ' : 'Raggio ') + String(v).replace('.', ',') + ' assegnato');
      aggiorna();
    };
    const toccaQuota = p => {
      if (!mod) return;
      const img = ctx.img(), raggio = 26 * perSchermo(img);
      // prima un puntino: vince il piu vicino; se c'e gia una quota scelta e il tocco e su una linea, vale la linea
      let q = null, dq = Infinity;
      (ctx.quote() || []).forEach(c => { if (c.stato === 'no') return; const d = Math.hypot(c.x * iw(img) - p.x, c.y * ih(img) - p.y); if (d < dq) { dq = d; q = c; } });
      const lato = latoVicino(p);
      // con una quota gia scelta, un tocco piu vicino a una linea che a un puntino vale la linea (le quote stanno vicino alle linee)
      if (quotaScelta && lato && !(q && dq <= raggio && dq < lato.dm)) {
        const tipo = lato.l.tipo;
        if (tipo === 'arco') { assegna(quotaScelta, lato, 'r'); return; }
        if (lato.l.dir !== 'h') { A.avviso('Una quota si assegna a una linea orizzontale (diametro o lunghezza) o a un arco (raggio)'); return; }
        if (quotaScelta.tipo === 'diametro' || quotaScelta.tipo === 'filetto') { assegna(quotaScelta, lato, 'd'); return; }
        if (quotaScelta.tipo === 'raggio') { A.avviso('Un raggio si assegna a un arco'); return; }
        // un numero senza il simbolo: puo essere un diametro o una lunghezza, lo dici tu
        const v = String(valoreQuota(quotaScelta)).replace('.', ',');
        sceltaBox.innerHTML = '';
        sceltaBox.append(el('span', { class: 'leggenda', testo: v + ' per questa linea è:' }),
          el('button', { class: 'chip', id: 'pf-q-diam', type: 'button', testo: 'Diametro Ø' + v, onclick: () => assegna(quotaScelta, lato, 'd') }),
          el('button', { class: 'chip', id: 'pf-q-lung', type: 'button', testo: 'Lunghezza ' + v + ' mm', onclick: () => assegna(quotaScelta, lato, 'l') }));
        return;
      }
      if (q && dq <= raggio) {
        quotaScelta = q; sceltaBox.innerHTML = '';
        aggiorna(); return;
      }
      A.avviso(quotaScelta ? 'Tocca una linea verde del profilo' : 'Tocca un puntino giallo');
    };

    /** Il profilo (punti x diametro, z) nel disegno del tornio: filetto, gola, tolleranza, smusso e raccordo sul punto, come li' */
    const apriTornio = punti => {
      const D = A.sezione('disegno');
      D.punti = punti.map(p => {
        const o = { x: String(p.x), z: String(p.z) };
        if (p.tratto) { o.tratto = p.tratto; o.r = String(p.r); }
        ['fil', 'gola', 'golaProf', 'smusso', 'raccordo'].forEach(k => { if (p[k] > 0) o[k] = String(p[k]); });
        ['filFam', 'filNome', 'toll'].forEach(k => { if (p[k]) o[k] = p[k]; });
        return o;
      });
      const dMax = Math.max(...punti.map(p => p.x)), lTot = Math.max(...punti.map(p => -p.z));
      D.dg = String(O.barraPer ? O.barraPer(dMax) : Math.ceil(dMax + 3)); D.lg = String(Math.ceil(lTot + 5)); D.vista = '2D';
      if (S.mat !== undefined) D.mat = S.mat;
      A.salva(); A.vai('disegno'); A.avviso('Profilo dalla foto: controlla le misure');
    };

    // ----- profilo a tocchi: i tratti dalla testa al mandrino, ogni misura presa toccando la sua quota (o scritta) -----
    const nuovoTratto = tipo => ({ tipo, d: '', l: '', ang: '', r: '', verso: 'concavo', fine: '', fineA: '', fineAng: '45', fineR: '', fil: '', filNome: '', filFam: '', gola: '', toll: '' });
    const T = () => { if (!P.tocchi) P.tocchi = { testaA: '', testaAng: '45', tratti: [nuovoTratto('cil')], usate: [] }; return P.tocchi; };
    let attivo = null;   // {i (tratto, -1 = testa), k (campo)}
    const ORDINE = { cil: ['d', 'l'], cono: ['d', 'l', 'ang'], arco: ['d', 'l', 'r'] };
    const listaTocchi = () => T().tratti.map(t => {
      const n = v => { const x = O.num(v); return x > 0 ? x : undefined; };
      const o = { tipo: t.tipo, d: n(t.d), l: n(t.l), ang: n(t.ang), r: n(t.r), verso: t.verso };
      if (n(t.fil)) { o.fil = n(t.fil); o.filNome = t.filNome || ''; o.filFam = t.filFam || ''; }
      if (n(t.gola)) o.gola = n(t.gola);
      if (t.toll) o.toll = t.toll;
      if (t.fine === 'smusso' && n(t.fineA)) o.fine = { tipo: 'smusso', a: n(t.fineA), ang: n(t.fineAng) || 45 };
      if (t.fine === 'raccordo' && n(t.fineR)) o.fine = { tipo: 'raccordo', r: n(t.fineR) };
      return o;
    });
    const risTocchi = () => O.profiloDaTocchi(listaTocchi(), { testa: O.num(T().testaA) > 0 ? { a: O.num(T().testaA), ang: O.num(T().testaAng) || 45 } : null });
    /** Una quota toccata va nel campo attivo; poi il campo dopo. Un filetto porta anche il passo, uno smusso anche l'angolo. */
    const toccaTocchi = p => {
      const q = quotaSotto(p);
      if (!q) { A.avviso('Tocca un puntino giallo (una quota)'); return; }
      if (!attivo) { const L = T().tratti; attivo = { i: L.length - 1, k: ORDINE[L[L.length - 1].tipo].find(k => !L[L.length - 1][k]) || 'd' }; }
      const v = q.tipo === 'filetto' ? q.d : q.valore;
      if (!(Number(v) > 0)) { A.avviso('Questa quota non ha un numero da usare'); return; }
      const scrivi = (o, k, x) => { o[k] = String(x).replace('.', ','); };
      if (attivo.i < 0) { scrivi(T(), attivo.k === 'testaAng' ? 'testaAng' : 'testaA', v); if (q.tipo === 'smusso' && q.angolo) scrivi(T(), 'testaAng', q.angolo); }
      else {
        const t = T().tratti[attivo.i];
        scrivi(t, attivo.k, v);
        if (attivo.k === 'd' && q.tipo === 'filetto' && q.p > 0) { t.fil = String(q.p); t.filNome = q.testo; t.filFam = O.FILETTI_GROSSI && O.FILETTI_GROSSI.some(f => f[0] === q.d && Math.abs(f[1] - q.p) < 1e-9) ? 'm' : 'mf'; }
        if (attivo.k === 'd' && q.toll) t.toll = q.toll;
        if (attivo.k === 'fineA' && q.tipo === 'smusso' && q.angolo) scrivi(t, 'fineAng', q.angolo);
        // il campo dopo, nel tratto
        const ord = ORDINE[t.tipo], j = ord.indexOf(attivo.k);
        if (j >= 0) { const dopo = ord.slice(j + 1).find(k => !t[k]); attivo = dopo ? { i: attivo.i, k: dopo } : null; } else attivo = null;
      }
      const U = T().usate; if (!U.includes(q.id)) U.push(q.id);
      A.salva(); aggiorna();
    };
    const pannelloTocchi = () => {
      const tt = T(), box = el('div', { class: 'pf-tocchi' });
      const campo = (o, i, k, et, u) => {
        const on = attivo && attivo.i === i && attivo.k === k;
        const inp = el('input', { inputmode: 'decimal', value: o[k] || '', 'data-tc': i + ':' + k, 'aria-label': et, autocomplete: 'off' });
        inp.addEventListener('focus', () => { attivo = { i, k }; box.querySelectorAll('.pf-tc-campo').forEach(c => c.classList.toggle('attivo', c.dataset.tc === i + ':' + k)); });
        inp.addEventListener('input', () => { o[k] = inp.value; A.salva(); anteprima(); });
        return el('label', { class: 'pf-tc-campo' + (on ? ' attivo' : ''), 'data-tc': i + ':' + k, onclick: () => { attivo = { i, k }; box.querySelectorAll('.pf-tc-campo').forEach(c => c.classList.toggle('attivo', c.dataset.tc === i + ':' + k)); } }, [el('small', { testo: et }), el('span', { class: 'pf-tc-in' }, [inp, u ? el('span', { class: 'u', testo: u }) : null])]);
      };
      box.appendChild(el('div', { class: 'pf-tc-testa' }, [el('b', { testo: 'Smusso sulla testa' }), campo(tt, -1, 'testaA', 'Smusso', 'mm'), campo(tt, -1, 'testaAng', 'Angolo', '°')]));
      const NOMI = { cil: 'Cilindro', cono: 'Cono', arco: 'Arco' };
      tt.tratti.forEach((t, i) => {
        const card = el('div', { class: 'pf-tc-tratto', 'data-i': i });
        card.appendChild(el('div', { class: 'pf-tc-titolo' }, [el('b', { testo: (i + 1) + '. ' + NOMI[t.tipo] }), el('button', { class: 'chip', type: 'button', 'aria-label': 'Togli il tratto ' + (i + 1), testo: '✕', onclick: () => { tt.tratti.splice(i, 1); if (!tt.tratti.length) tt.tratti.push(nuovoTratto('cil')); attivo = null; A.salva(); aggiorna(); } })]));
        const riga = el('div', { class: 'pf-tc-campi' }, [campo(t, i, 'd', t.tipo === 'cil' ? 'Diametro Ø' : 'Diametro alla fine Ø', 'mm'), campo(t, i, 'l', 'Lunghezza', 'mm')]);
        if (t.tipo === 'cono') riga.appendChild(campo(t, i, 'ang', 'Angolo (mezzo, dall\'asse)', '°'));
        if (t.tipo === 'arco') riga.appendChild(campo(t, i, 'r', 'Raggio R', 'mm'));
        card.appendChild(riga);
        if (t.tipo === 'cono') card.appendChild(el('p', { class: 'leggenda', testo: 'Bastano due dati su tre: diametro alla fine, lunghezza, angolo.' }));
        if (t.tipo === 'arco') card.appendChild(el('div', { class: 'chips' }, [['concavo', 'Concavo (cava)'], ['convesso', 'Convesso (bombato)']].map(([v, s]) => el('button', { type: 'button', class: 'chip' + (t.verso === v ? ' attiva' : ''), testo: s, onclick: () => { t.verso = v; A.salva(); aggiorna(); } }))));
        if (t.tipo === 'cil' && t.filNome) card.appendChild(el('p', { class: 'leggenda', testo: 'Filetto ' + t.filNome + (t.toll ? ' · ' + t.toll : '') }));
        // lo spigolo alla fine del tratto
        const sp = el('div', { class: 'chips pf-tc-fine' }, [['', 'Spigolo vivo'], ['smusso', 'Smusso'], ['raccordo', 'Raccordo']].map(([v, s]) => el('button', { type: 'button', class: 'chip' + ((t.fine || '') === v ? ' attiva' : ''), testo: s, onclick: () => { t.fine = v; A.salva(); aggiorna(); } })));
        if (i < tt.tratti.length - 1) { card.appendChild(el('small', { class: 'leggenda', testo: 'Alla fine del tratto:' })); card.appendChild(sp); }
        if (t.fine === 'smusso' && i < tt.tratti.length - 1) card.appendChild(el('div', { class: 'pf-tc-campi' }, [campo(t, i, 'fineA', 'Smusso', 'mm'), campo(t, i, 'fineAng', 'Angolo', '°')]));
        if (t.fine === 'raccordo' && i < tt.tratti.length - 1) card.appendChild(el('div', { class: 'pf-tc-campi' }, [campo(t, i, 'fineR', 'Raggio', 'mm')]));
        box.appendChild(card);
      });
      const agg = tipo => { tt.tratti.push(nuovoTratto(tipo)); attivo = { i: tt.tratti.length - 1, k: 'd' }; A.salva(); aggiorna(); };
      box.appendChild(el('div', { class: 'chips pf-tc-agg' }, [el('button', { type: 'button', class: 'chip', id: 'pf-tc-cil', testo: '+ Cilindro', onclick: () => agg('cil') }), el('button', { type: 'button', class: 'chip', id: 'pf-tc-cono', testo: '+ Cono', onclick: () => agg('cono') }), el('button', { type: 'button', class: 'chip', id: 'pf-tc-arco', testo: '+ Arco', onclick: () => agg('arco') })]));
      const prev = el('canvas', { class: 'pf-tc-anteprima', 'aria-label': 'Anteprima del profilo' }), msg = el('div', { class: 'pf-tc-msg' });
      box.append(prev, msg);
      const bApri = el('button', { class: 'pul grande', id: 'pf-crea', html: A.icona('avanti') + 'Apri nel disegno del tornio', onclick: () => { const r = risTocchi(); if (r.errore) { A.avviso(r.errore); return; } apriTornio(r.punti); } });
      box.appendChild(bApri);
      const anteprima = () => {
        const r = risTocchi();
        msg.innerHTML = '';
        if (r.errore) msg.appendChild(A.info(A.esc(r.errore), 'avviso'));
        else if (r.avvisi.length) msg.appendChild(A.info(r.avvisi.map(A.esc).join('<br>'), 'avviso'));
        bApri.disabled = !!r.errore;
        const W = prev.clientWidth || 320, H = 130, dpr = window.devicePixelRatio || 1;
        prev.style.height = H + 'px'; prev.width = Math.round(W * dpr); prev.height = Math.round(H * dpr);
        const g = prev.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
        if (r.errore || !O.trattiTornio) return;
        const tr = O.trattiTornio(r.punti); if (tr.errore) return;
        const poli = O.polilineaProfilo(tr.tratti, 0.2);
        const zMin = Math.min(...poli.map(q => q.a)), rMax = Math.max(...poli.map(q => q.b)) || 1;
        const sc = Math.min((W - 20) / Math.max(1, -zMin), (H - 20) / (2 * rMax)), ox = W - 10, oy = H / 2;
        g.strokeStyle = 'rgba(150,160,180,0.7)'; g.setLineDash([8, 4, 2, 4]); g.beginPath(); g.moveTo(0, oy); g.lineTo(W, oy); g.stroke(); g.setLineDash([]);
        g.fillStyle = 'rgba(80,140,255,0.18)'; g.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--ok').trim() || '#3fcf8e'; g.lineWidth = 2;
        [1, -1].forEach(s => { g.beginPath(); poli.forEach((q, k) => { const x = ox + q.a * sc, y = oy - s * q.b * sc; if (k) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); });
      };
      requestAnimationFrame(anteprima);
      return box;
    };

    // ----- comandi -----
    const comandi = () => {
      scelte.innerHTML = '';
      barra.hidden = !ctx.img() && !P.tratti.length;   // senza foto non c'e niente da ripassare
      [['tornio', 'Tornio'], ['fresa', 'Fresa']].forEach(([k, t]) => scelte.appendChild(el('button', { class: 'chip' + (P.modo === k ? ' attiva' : ''), 'data-pf-modo': k, testo: t, onclick: () => { if (P.modo === k) return; P.modo = k; P.tratti = []; P.k = undefined; P.fissate = []; scegliQuota = false; quotaScelta = null; A.salva(); aggiorna(); } })));
      if (P.modo === 'tornio') [['ripassa', 'Ripassa il profilo'], ['tocchi', 'A tocchi (solo quote)']].forEach(([k, t]) => scelte.appendChild(el('button', { class: 'chip' + ((P.metodo || 'ripassa') === k ? ' attiva' : ''), 'data-pf-metodo': k, testo: t, onclick: () => { P.metodo = k; scegliQuota = false; quotaScelta = null; attivo = null; A.salva(); aggiorna(); } })));
      barra.innerHTML = '';
      const b = (id, testo, fn, on) => barra.appendChild(el('button', { class: 'chip' + (on ? ' attiva' : ''), id, testo, onclick: fn }));
      if (aTocchi()) {   // a tocchi: solo vista e schermo intero (il ripasso ha i suoi comandi)
        if (vista.z > 1) b('pf-zoom', 'Vista intera', () => { vista = { z: 1, x: 0, y: 0 }; disegna(); comandi(); });
        b('pf-pieno', document.body.classList.contains('cad-pieno') ? 'Esci dallo schermo intero' : 'Schermo intero', () => { A.schermoPieno(ctx.radice, () => aggiorna()); });
        return;
      }
      if (P.tratti.length) b('pf-annulla', 'Annulla l\'ultimo tratto', () => { P.tratti.pop(); A.salva(); aggiorna(); });
      if (P.tratti.length || P.asseY) b('pf-ricomincia', 'Ricomincia', () => { P.tratti = []; P.asseY = undefined; P.k = undefined; P.fissate = []; scegliQuota = false; quotaScelta = null; A.salva(); aggiorna(); });
      if (P.modo === 'tornio' && P.asseY > 0) b('pf-asse', 'Sposta l\'asse', () => { P.asseY = undefined; A.salva(); aggiorna(); });
      if (P.modo === 'tornio' && P.tratti.length) b('pf-testa', P.testa === 'sinistra' ? 'Testa a sinistra' : 'Testa a destra', () => { P.testa = P.testa === 'sinistra' ? 'destra' : 'sinistra'; A.salva(); aggiorna(); });
      b('pf-aggancia', 'Aggancia alle linee: ' + (P.aggancia ? 'sì' : 'no'), () => { P.aggancia = !P.aggancia; A.salva(); aggiorna(); }, P.aggancia);
      if (mod && P.modo === 'tornio') b('pf-quota', scegliQuota ? 'Quote gialle: fatto' : 'Usa le quote gialle', () => {
        scegliQuota = !scegliQuota; scegliScala = false; quotaScelta = null; sceltaBox.innerHTML = '';
        aggiorna();
      }, scegliQuota);
      if (mod) b('pf-scala', P.k ? 'Scala scritta a mano: cambia' : 'Scrivi una misura', () => { scegliScala = true; scegliQuota = false; aiuto.textContent = 'Tocca una linea verde del profilo e scrivi quanto misura.'; });
      if (vista.z > 1) b('pf-zoom', 'Vista intera', () => { vista = { z: 1, x: 0, y: 0 }; disegna(); comandi(); });
      b('pf-pieno', document.body.classList.contains('cad-pieno') ? 'Esci dallo schermo intero' : 'Schermo intero', () => { A.schermoPieno(ctx.radice, () => aggiorna()); });
    };

    const aTocchi = () => P.modo === 'tornio' && P.metodo === 'tocchi';
    const mostraEsito = () => {
      esito.innerHTML = '';
      const img = ctx.img();
      if (!img) return;
      if (aTocchi()) {
        passi.innerHTML = '';
        passi.appendChild(el('ol', { class: 'pf-passo' }, ['Tocca le quote', 'Controlla e crea'].map((t, i) => el('li', { class: i === 0 ? 'ora' : '', testo: t }))));
        aiuto.textContent = 'Dalla testa verso il mandrino: per ogni tratto tocca il campo (diametro, lunghezza...) e poi il puntino giallo della sua quota; il campo dopo si sceglie da solo. Puoi anche scrivere le misure. Per i disegni difficili usa "Ripassa il profilo".';
        esito.appendChild(pannelloTocchi());
        return;
      }
      const passo = P.modo === 'tornio' && !(P.asseY > 0) ? 1 : !P.tratti.length ? 2 : 3;
      passi.innerHTML = '';
      const nPassi = P.modo === 'tornio' ? ['Tocca l\'asse', 'Ripassa il profilo', 'Controlla e crea'] : ['Ripassa il contorno', 'Controlla e crea'];
      const att = P.modo === 'tornio' ? passo : Math.max(1, passo - 1);
      passi.appendChild(el('ol', { class: 'pf-passo' }, nPassi.map((t, i) => el('li', { class: i + 1 === att ? 'ora' : i + 1 < att ? 'fatto' : '', testo: t }))));
      const testoQuota = () => (quotaScelta ? 'Quota ' + String(quotaScelta.testo || valoreQuota(quotaScelta)) + ': ora tocca la linea verde a cui si riferisce.' : 'Tocca un puntino giallo (una quota del disegno), poi la linea verde a cui si riferisce: la quota corregge il profilo.');
      aiuto.textContent = scegliQuota && passo === 3 ? testoQuota() : (passo === 1 ? 'Tocca la linea dell\'asse del pezzo (tratto e punto): l\'app la trova anche se tocchi vicino.'
        : passo === 2 ? (P.modo === 'tornio' ? 'Ripassa col dito il contorno del pezzo sopra l\'asse, dalla testa al mandrino. Anche a mano libera: l\'app raddrizza le linee. Con due dita ingrandisci; puoi staccare il dito e continuare.'
          : 'Ripassa col dito il contorno del pezzo, tutto intorno, e torna al punto di partenza. Con due dita ingrandisci.')
          : 'La linea verde è il profilo corretto. Se non va: Annulla l\'ultimo tratto e ripassa quel pezzo. Per usare una quota gialla (con il valore accanto) toccala, poi tocca la linea verde a cui si riferisce.');
      if (!ris) return;
      if (ris.errore) {
        esito.appendChild(A.info(A.esc(ris.errore), 'avviso'));
        if (ris.serveScala) esito.appendChild(el('button', { class: 'pul', id: 'pf-scrivi', html: svg('<path d="M4 20h4L19 9l-4-4L4 16z"/>') + 'Scrivi una misura', onclick: () => { scegliScala = true; scegliQuota = false; aiuto.textContent = 'Tocca una linea verde del profilo e scrivi quanto misura.'; } }));
        return;
      }
      const daQuota = ris.misure.filter(x => x.fonte !== 'foto').length, daFoto = ris.misure.length - daQuota;
      esito.appendChild(el('div', { class: 'sez', testo: 'Il profilo' + (P.k ? ' (scala scritta a mano)' : '') }));
      esito.appendChild(el('div', { class: 'pf-misure' }, ris.misure.map(x => el('span', { class: 'pf-mis ' + (x.fonte === 'foto' ? 'foto' : 'quota'), title: x.fonte === 'foto' ? 'Misurata sulla foto: controllala' : 'Dalla quota del disegno', testo: x.testo }))));
      if (P.fissate.length) {
        esito.appendChild(el('div', { class: 'chips pf-fissate', 'aria-label': 'Quote assegnate a mano' }, P.fissate.map((f, i) => el('button', { class: 'chip', type: 'button', 'data-fissata': i, title: 'Togli questa quota', testo: (f.kind === 'd' ? 'Ø' : f.kind === 'r' ? 'R' : 'L ') + String(f.v).replace('.', ',') + ' ✕', onclick: () => { P.fissate.splice(i, 1); A.salva(); aggiorna(); } }))));
      }
      esito.appendChild(el('p', { class: 'leggenda', testo: daQuota + ' misure dalle quote del disegno' + (daFoto ? ', ' + daFoto + ' misurate sulla foto (in arancione: controllale)' : '') + '.' }));
      if (ris.dubbi.length) esito.appendChild(A.info('<b>Da controllare:</b><br>' + ris.dubbi.map(A.esc).join('<br>'), 'avviso'));
      const crea = P.modo === 'tornio'
        ? el('button', { class: 'pul grande', id: 'pf-crea', html: A.icona('avanti') + 'Apri nel disegno del tornio', onclick: () => apriTornio(ris.punti) })
        : el('button', { class: 'pul grande', id: 'pf-crea', html: A.icona('avanti') + 'Apri nel CAD della fresa', onclick: () => {
          const C = A.sezione('cad');
          if (!Array.isArray(C.entita)) C.entita = [];
          C.prossimo = Math.max(C.prossimo || 0, 1 + Math.max(0, ...C.entita.map(e => e.id || 0)));
          C.entita.push({ id: C.prossimo++, tipo: 'poli', punti: ris.punti.map(p => { const o = { x: p.x, y: p.y }; if (p.tratto) { o.tratto = p.tratto; o.r = p.r; } return o; }), chiuso: true, lav: [{ op: 'contorno', prof: 5, lato: 'esterno' }] });
          A.salva(); A.vai('cad'); A.avviso('Contorno dalla foto: controlla le misure e la profondità');
        } });
      esito.appendChild(crea);
    };

    const aggiorna = () => {
      const img = ctx.img();
      caricaPixel(img);
      calcola(); comandi(); mostraEsito();
      requestAnimationFrame(disegna);
    };
    aggiorna();
    return { aggiorna };
  };
})();
