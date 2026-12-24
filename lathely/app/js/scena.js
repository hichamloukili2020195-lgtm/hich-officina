// Lathely - la scena: tela 2D o 3D piu l'orologio della simulazione. Usata da lezioni, editor e disegno.
(function (radice) {
  'use strict';
  const L = radice.L, h = L.h; const VEL = [0, 1, 4, 12, 40, 150]; L.VELOCITA = VEL;
  // o: {codice, grezzo, utensili, sagoma, mdi, compatta, riga(i), stato()}
  L.Scena = function (o) {
    const c2 = h('canvas', { 'aria-label': 'Simulazione della lavorazione' }), c3 = h('canvas.tre', { hidden: true, 'aria-label': 'Vista 3D del pezzo' }), quadro = h('div.quadro'), avv = h('div.velato', { hidden: true }), box = h('div.scena' + (o.compatta ? '.compatta' : ''), c2, c3, quadro, avv);
    const tela = L.Tela(c2, { tocco: !o.compatta }), S = { el: box, tela, gioca: false }; let sim = null, ris = null, t0 = 0, raf = 0, giro = 0, ultMat = 0, d3 = null, taglia = 0, morta = false, rigaU = -1;
    const slitta = h('input', { type: 'range', min: 0, max: 1000, value: 0, 'aria-label': 'Avanzamento della simulazione', oninput: () => { S.ferma(); vaiA(slitta.value / 1000 * ris.tempo); } });
    const bPlay = L.tondo('play', 'Avvia', () => S.gioca ? S.ferma() : S.parti(), 'primo'), bVel = h('button.vel', { type: 'button', 'aria-label': 'Velocità', onclick: () => { L.mem.prefs.vel = L.mem.prefs.vel % 5 + 1; L.salva(); velo(); } }), b3 = L.tondo('cubo', 'Vista 3D', () => S.tre(!d3)), bs = L.tondo('sezione', 'Sezione', () => { if (d3) { d3.sezione = !d3.sezione; bs.classList.toggle('acceso', d3.sezione); ultMat = 0; ridisegna(true); } }); bs.hidden = true;
    const velo = () => { bVel.textContent = VEL[L.mem.prefs.vel] + '×'; }; velo();
    const comandi = S.comandi = h('div.comandi', L.tondo('inizio', 'Torna all\'inizio', () => { S.ferma(); vaiA(0); }), bPlay, L.tondo('passo', 'Riga dopo', () => S.passo()), slitta, bVel, !o.compatta && bs, !o.compatta && b3); if (o.compatta) box.append(comandi);
    const cum = []; let tot = 0;
    S.carica = function (codice, q) {
      S.ferma(); q = q || {}; const opz = { grezzo: q.grezzo || o.grezzo || { d: 50, sovr: 1, sporg: 60 }, utensili: q.utensili || o.utensili || L.UTENSILI, mdi: o.mdi }; ris = L.esegui(codice, opz); sim = L.Simulatore(ris, opz); S.opz = opz; S.ris = ris; cum.length = 0; tot = 0; ris.mov.forEach(m => { cum.push(tot); tot += Math.max(m.dur, m.t === 'e' ? 0.02 : 0); }); ris.tempo = tot; t0 = 0; rigaU = -1;
      // tutti gli allarmi si sanno subito, cosi l'editor li segna
      const prova = L.Simulatore(ris, opz); prova.tutto(); S.finale = prova.mat; S.allarmi = ris.allarmi.concat(prova.allarmi).sort((a, b) => a.riga - b.riga); S.urto = prova.urto ? prova.urto.i : null; S.sagoma = q.sagoma || o.sagoma; tela.inquadra(scena()); ultMat = 0; ridisegna(true); return S;
    };
    function scena() { const m = sim.attuale(), p = sim.posizione(), g = S.opz.grezzo; return { mat: sim.mat, mov: ris.mov, qui: sim.i, s: sim.s, pos: m ? p : null, ut: m ? S.opz.utensili[m.st.ut] : null, taglia, acqua: m && m.st.acqua && S.gioca, sagoma: S.sagoma, giro, lun: S.lun || g.sporg, vista: { z0: -g.sporg - 14, z1: 26, r: g.d / 2 + 24, basso: g.d / 2 + 10 } }; }
    function indice(t) { let a = 0, b = cum.length; while (a < b) { const k = (a + b) >> 1; if (cum[k] <= t) a = k + 1; else b = k; } return Math.max(0, a - 1); }
    function vaiA(t) {
      if (!ris) return; t0 = Math.max(0, Math.min(tot, t)); if (t0 >= tot - 1e-9) sim.tutto(); else { const i = indice(t0), m = ris.mov[i]; const pi = sim.i, ps = sim.s; sim.avanti(i, m ? Math.min(1, (t0 - cum[i]) / Math.max(m.dur, 0.02)) : 0); taglia = pi !== sim.i || ps !== sim.s ? sim.taglio : 0; }
      if (S.urto !== null && sim.i >= S.urto && S.gioca && !S.passato) { S.passato = true; S.ferma(); const a = sim.allarmi[0]; if (a) { L.suono('urto'); mostraAvviso(a); } }
      ridisegna();
    }
    function mostraAvviso(a) { avv.hidden = false; avv.replaceChildren(h('b', a.msg), h('span', 'Riga ' + (a.riga + 1) + '. ' + (a.aiuto || ''))); }
    function ridisegna(tutto) {
      if (!sim) return; const m = sim.attuale(), p = sim.posizione(); slitta.value = tot ? t0 / tot * 1000 : 0;
      if (m) { const gi = L.giri(m.st, p.x), fx = m.t === 'r' ? L.t('RAPIDO') : m.fil ? '<i>P</i>' + +(m.fil.p || m.fil).toFixed(3) : m.st.f ? '<i>F</i>' + +m.st.f.toFixed(3) : ''; quadro.innerHTML = '<span><i>X</i>' + (2 * p.x).toFixed(2) + '</span><span><i>Z</i>' + p.z.toFixed(2) + '</span><span><i>S</i>' + Math.round(gi) + '</span><span>' + fx + '</span>' + (m.ciclo ? '<span class="cic">' + m.ciclo + '</span>' : ''); if (m.riga !== rigaU) { rigaU = m.riga; if (o.riga) o.riga(m.riga, m); } }
      if (d3) { const ora = performance.now(); if (tutto || !S.gioca || ora - ultMat > 90) { ultMat = ora; d3.materiale(sim.mat); } d3.utensile(m ? S.opz.utensili[m.st.ut] : null, p); d3.gira(giro); d3.disegna(); } else tela.disegna(scena());
    }
    S.ridisegna = ridisegna;
    let ultimo = 0; function battito(ora) {
      raf = 0; if (morta) return; const dt = Math.min(0.05, (ora - ultimo) / 1000 || 0.016); ultimo = ora; const m = sim && sim.attuale(); if (S.gioca && m && m.st.sp) giro += dt * 14; if (S.gioca) { const m1 = m && m.t === 'e' ? 1 / 3 : 1; vaiA(t0 + dt * Math.max(1, VEL[L.mem.prefs.vel] * m1)); if (t0 >= tot - 1e-9) { S.ferma(); if (o.finito) o.finito(S); } } else if (tela.vivi()) ridisegna();
      if (S.gioca || tela.vivi()) raf = requestAnimationFrame(battito);
    }
    S.parti = function () { if (!ris || !ris.mov.length) return; if (t0 >= tot - 1e-6) { t0 = 0; S.passato = false; vaiA(0); } avv.hidden = true; S.gioca = true; bPlay.replaceChildren(L.ico('pausa')); bPlay.setAttribute('aria-label', L.t('Pausa')); ultimo = performance.now(); if (!raf) raf = requestAnimationFrame(battito); };
    S.ferma = function () { S.gioca = false; taglia = 0; bPlay.replaceChildren(L.ico('play')); bPlay.setAttribute('aria-label', L.t('Avvia')); };
    S.passo = function () { S.ferma(); if (!ris || !ris.mov.length) return; const r = sim.i < ris.mov.length ? ris.mov[sim.i].riga : -1; let k = sim.i; while (k < ris.mov.length && ris.mov[k].riga === r) k++; avv.hidden = true; vaiA(k >= ris.mov.length ? tot : cum[k] + 1e-6); if (S.urto !== null && sim.allarmi.length) mostraAvviso(sim.allarmi[0]); };
    S.allaRiga = r => { const k = ris.mov.findIndex(m => m.riga === r); if (k >= 0) { S.ferma(); let j = k; while (j + 1 < ris.mov.length && ris.mov[j + 1].riga === r) j++; vaiA(cum[j] + ris.mov[j].dur * 0.999); } };
    S.inizio = () => { S.passato = false; vaiA(0); }; S.fine = () => vaiA(tot); S.posizione = () => t0; S.sim = () => sim;
    S.tre = function (si) { if (!si) { if (d3) { d3 = null; } c3.hidden = true; c2.style.visibility = ''; bs.hidden = true; b3.classList.remove('acceso'); ridisegna(true); return; } L.carica3D().then(() => { if (morta) return; if (!S._d3) S._d3 = L.Vista3D(c3); d3 = S._d3; c3.hidden = false; c2.style.visibility = 'hidden'; bs.hidden = false; b3.classList.add('acceso'); ridisegna(true); }).catch(() => L.avviso('Questo telefono non riesce a mostrare il 3D', 'ko')); };
    const oss = new ResizeObserver(() => { if (sim) ridisegna(); }); oss.observe(box); S.libera = () => { morta = true; S.gioca = false; oss.disconnect(); if (S._d3) S._d3.libera(); };
    return S;
  };
})(window);
