// ===== Hich-Officina: simulazione animata (vista 2D e 3D, barra dei comandi, quote, righe del programma) =====
// Diviso da schermi_iso.js: usa A.raggioDi e A.mostraAnalisi, che stanno li.
(function () {
  'use strict';
  const A = window.App, O = A.O, el = A.el, esc = A.esc, fmt = A.fmt;
  const raggioDi = def => A.raggioDi(def), mostraAnalisi = (...a) => A.mostraAnalisi(...a);

  // ----- simulazione -----
  function viste(modo, con3d) { return modo === 'tornio' ? [['zx', 'Sezione']].concat(con3d ? [['iso', '3D']] : []) : [['iso', '3D'], ['xy', 'Dall\'alto'], ['xz', 'Di fronte']]; }
  A.schermi.simula = {
    titolo: 'Simulazione', preferibile: false,
    render(m) {
      const P = A.param.sim;
      if (!P) { m.appendChild(A.vuoto('Apri o genera un programma, poi premi Simula.', 'codice', [['Apri un programma', 'codice', () => A.vai('apri')], ['Prova un esempio', 'galleria', () => A.vai('galleria')]])); return; }
      const r = P.risultato && P.risultato.testo === P.testo ? P.risultato.r : O.eseguiISO(P.testo, { modo: P.modo, vars: P.vars });
      P.risultato = { testo: P.testo, r };
      const sv = A.sezione('simVista');
      const haComp = r.segmenti.some(q => q.comp);
      if (haComp && !r.segmentiCentro) r.segmentiCentro = O.centroFresa(r.segmenti, raggioDi(P.ingombri ? P.ingombri.raggioDef : sv.raggio));
      const S = sv.centro && haComp && r.segmentiCentro ? r.segmentiCentro : r.segmenti, N = S.length;
      const modo = r.modo;
      const mat = !P.macro && A.modelloMateriale && N <= 400000 ? A.modelloMateriale(r, P.testo, P.ingombri) : null;
      const conMat = () => !!(mat && sv.materiale !== false && !mat.vuoto && mat.tipo !== 'troppo');
      const proOk = () => !A.pro || A.pro.attivo();   // 3D e confronto col disegno fanno parte di Pro
      const puo3d = () => !!(A.webgl3d && A.crea3D && conMat() && proOk());
      if (A.vista3DFine) A.vista3DFine();   // chiude la vista 3D di una simulazione precedente
      let v3 = null;
      if (!viste(modo, puo3d()).some(x => x[0] === sv.vista)) sv.vista = viste(modo, puo3d())[0][0];
      const cv = el('canvas', { class: 'vista sim-tela', 'aria-label': 'Simulazione del percorso' });
      const telaBox = el('div', { class: 'sim-box' }, [cv]);
      const schede = el('div', { class: 'schede' });
      const soloPro3d = !!(A.webgl3d && A.crea3D && conMat() && !proOk());   // senza Pro la vista 3D vera e chiusa: resta la isometrica disegnata
      viste(modo, puo3d()).forEach(([id, t]) => schede.appendChild(el('button', { 'data-id': id, testo: soloPro3d && id === 'iso' ? 'Isometrica' : t, onclick: () => { sv.vista = id; A.salva(); schede.querySelectorAll('button').forEach(b => b.classList.toggle('attiva', b.dataset.id === id)); prepara(); disegna(); } })));
      schede.querySelectorAll('button').forEach(b => b.classList.toggle('attiva', b.dataset.id === sv.vista));
      // senza Pro la vista 3D c'e ma e chiusa: tocco = schermata di acquisto
      if (soloPro3d) schede.appendChild(el('button', { id: 'sim-3d-pro', type: 'button', html: '3D <span class="pro-badge in-riga">PRO</span>', onclick: () => A.pro.chiedi('Vista 3D') }));
      const cursore = el('input', { type: 'range', min: 0, max: N, value: N, id: 'f-passo', style: 'width:100%;accent-color:var(--accento)', 'aria-label': 'Avanzamento della simulazione' });
      const stato = el('div', { class: 'chiamata', style: 'white-space:pre-wrap;font-size:13px' });
      // barra del tempo: un pezzo per utensile, largo quanto il suo tempo, con il colore dell'utensile; errori in rosso.
      // Un tocco salta in quel punto. (Si costruisce dopo, quando ci sono i tempi.)
      const linea = el('div', { class: 'sim-linea', id: 'sim-linea', role: 'group', 'aria-label': 'Tempo per utensile: tocca per andare in quel punto' });
      let lineaCur = null, totLinea = 0;
      // commento: cosa sta facendo la macchina in questa riga (frase della spiegazione, con il passo dentro il ciclo)
      const commento = el('div', { class: 'sim-commento', 'aria-live': 'polite' });
      const spieg = !P.macro && O.spiegaRighe && r.righe.length <= 20000 ? O.spiegaRighe(P.testo, r.modo) : null;
      const ord = new Uint32Array(N), cnt = new Map();
      if (spieg) for (let i = 0; i < N; i++) { const q = S[i].riga, c = (cnt.get(q) || 0) + 1; cnt.set(q, c); ord[i] = c; }
      const commentoDi = (i, riga) => (spieg && N ? O.commentoPasso(spieg, riga, ord[i], cnt.get(riga) || 1) : '');
      const b = (svg, et, fn) => el('button', { class: 'icona-pul', 'aria-label': et, html: '<svg viewBox="0 0 24 24" fill="currentColor">' + svg + '</svg>', onclick: fn });
      let k = N, gira = false, timer = null;
      const vel = el('select', { id: 'f-vel', 'aria-label': 'Velocità' });
      [['r1', 'Reale'], ['r5', 'Reale x5'], ['r20', 'Reale x20'], ['1', 'x1'], ['4', 'x4'], ['16', 'x16'], ['64', 'x64'], ['256', 'x256'], ['1024', 'x1024'], ['4096', 'x4096']].forEach(([v, t]) => vel.appendChild(el('option', { value: v, testo: t })));
      // tempo: secondi alla fine di ogni movimento; fraz = parte del movimento k gia fatta (solo in tempo reale)
      const tcum = new Float64Array(N + 1);
      for (let i = 0; i < N; i++) tcum[i + 1] = tcum[i] + Math.max(0, (S[i].dt || 0) * 60);
      let fraz = 0, tSim = 0;
      const mmss = sec => { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); };
      /** Il movimento attuale e la posizione dell'utensile (anche a meta di un movimento lungo). */
      const posizione = () => {
        if (fraz > 0 && k < N) { const s = S[k]; return { cur: s, px: [s.x0 + (s.x - s.x0) * fraz, s.y0 + (s.y - s.y0) * fraz, s.z0 + (s.z - s.z0) * fraz] }; }
        const cur = k > 0 ? S[k - 1] : S[0];
        return { cur, px: k > 0 ? [cur.x, cur.y, cur.z] : [cur.x0, cur.y0, cur.z0] };
      };
      vel.value = sv.vel || '4';
      vel.addEventListener('change', () => { sv.vel = vel.value; A.salva(); tSim = tcum[k]; fraz = 0; });
      const bPlay = b('<path d="M8 5v14l11-7z"/>', 'Avvia', () => (gira ? ferma() : avvia()));
      // una sola barra: inizio, riga prima, passo indietro, avvia, passo avanti, riga dopo, fine
      const bRiga = (svg, et, id, fn) => { const x = b(svg, et, fn); x.id = id; x.classList.add('sim-riga-pul'); x.appendChild(el('small', { testo: 'riga', 'aria-hidden': 'true' })); return x; };
      const comandi = el('div', { class: 'sim-barra', role: 'toolbar', 'aria-label': 'Comandi della simulazione' }, [
        b('<path d="M5 6h2v12H5zM8.5 12l8.5 6V6z"/>', 'Dall\'inizio', () => { ferma(); vai(0); }),
        bRiga('<path d="M12 6l-8 6 8 6zM21 6l-8 6 8 6z"/>', 'Riga prima', 'sim-riga-prima', () => rigaPrima()),
        b('<path d="M15 6l-8 6 8 6z"/>', 'Passo indietro', () => { ferma(); vai(Math.max(0, k - 1)); }),
        bPlay,
        b('<path d="M9 6l8 6-8 6z"/>', 'Passo avanti', () => { ferma(); vai(Math.min(N, k + 1)); }),
        bRiga('<path d="M3 6l8 6-8 6zM12 6l8 6-8 6z"/>', 'Riga dopo', 'sim-riga-dopo', () => rigaDopo()),
        b('<path d="M17 6h2v12h-2zM5 18l8.5-6L5 6z"/>', 'Alla fine', () => { ferma(); vai(N); })]);
      bPlay.classList.add('sim-play');
      // pannello stile controllo: quote grandi, giri, avanzamento, utensile, righe del programma
      const tor = modo === 'tornio';
      const nmax = tor ? A.imp().nmaxTornio : A.imp().nmaxFresa;
      const dro = {};
      const quota = (ax) => { const v = el('b', { testo: '0,000' }); dro[ax] = v; return el('div', { class: 'dro-riga' }, [el('span', { class: 'dro-asse', testo: ax }), v]); };
      const giriBox = el('div', { class: 'dro-giri' });
      const info = el('div', { class: 'dro-info' });
      const righe = el('div', { class: 'sim-righe', 'aria-label': 'Righe del programma' });
      const NR = Math.min(r.righe.length, 3000);
      // errori e avvisi del controllo, riga per riga (il primo, il piu grave)
      const segnRiga = new Map();
      (r.segnalazioni || []).filter(x => x.riga >= 0 && x.livello !== 'nota').forEach(x => { const g = segnRiga.get(x.riga); if (!g || (g.livello !== 'errore' && x.livello === 'errore')) segnRiga.set(x.riga, x); });
      righe.innerHTML = r.righe.slice(0, NR).map((x, i) => '<div data-r="' + i + '"><span class="n">' + (i + 1) + '</span><span>' + (A.colora ? A.colora(x) : esc(x)) + '</span></div>').join('');
      segnRiga.forEach((x, q) => { const d = righe.querySelector('[data-r="' + q + '"]'); if (d) { d.classList.add(x.livello === 'errore' ? 'sim-err' : 'sim-avv'); d.title = x.testo; } });
      {
        totLinea = tcum[N] > 0 ? tcum[N] : N;
        const tempo = i => (tcum[N] > 0 ? tcum[i] : i);
        const slotDi = t => { const L = mat && mat.slotT ? mat.slotT : []; const i = L.indexOf(t); return i >= 0 ? i + 1 : 0; };
        const pezzi = [];
        for (let i = 0; i < N; i++) { const t = S[i].t || 0, u = pezzi[pezzi.length - 1]; if (u && u.t === t) u.k1 = i + 1; else pezzi.push({ t, k0: i, k1: i + 1 }); }
        pezzi.forEach(p => {
          const w = 100 * (tempo(p.k1) - tempo(p.k0)) / (totLinea || 1), sl = slotDi(p.t);
          if (w <= 0) return;
          linea.appendChild(el('span', { class: 'sim-linea-pezzo', 'data-t': p.t, style: 'left:' + (100 * tempo(p.k0) / (totLinea || 1)) + '%;width:' + w + '%;background:' + (sl && A.coloreUtensile ? A.coloreUtensile(sl) : 'var(--bordo)'), testo: w > 9 ? 'T' + p.t : '' }));
        });
        segnRiga.forEach((x, q) => {
          if (x.livello !== 'errore') return;
          let i = 0; while (i < N && S[i].riga < q) i++;
          if (i >= N && !(N && S[N - 1].riga === q)) return;
          linea.appendChild(el('span', { class: 'sim-linea-err', title: 'Riga ' + (q + 1) + ': ' + x.testo, style: 'left:' + (100 * tempo(Math.min(i, N)) / (totLinea || 1)) + '%' }));
        });
        lineaCur = el('span', { class: 'sim-linea-ora' }); linea.appendChild(lineaCur);
        linea.addEventListener('click', e => {
          const b = linea.getBoundingClientRect(), f = Math.max(0, Math.min(1, (e.clientX - b.left) / (b.width || 1))), obiettivo = f * totLinea;
          let a = 0, z = N; while (a < z) { const m2 = (a + z) >> 1; if (tempo(m2) < obiettivo) a = m2 + 1; else z = m2; }
          ferma(); vai(Math.max(0, Math.min(N, a)));
        });
      }
      const pannello = el('div', { class: 'sim-pannello' }, [el('div', { class: 'dro' }, [tor ? null : quota('X'), tor ? quota('X') : quota('Y'), quota('Z')].filter(Boolean)), el('div', { class: 'dro-sotto' }, [giriBox, info]), righe]);
      if (tor) pannello.firstChild.insertBefore(el('div', { class: 'dro-nota', testo: 'X in diametro' }), pannello.firstChild.firstChild);
      const opzRiga = [];   // le opzioni della simulazione stanno tutte in una riga
      if (haComp) {
        const rin = el('input', { id: 'f-raggioComp', inputmode: 'decimal', placeholder: 'raggio', value: sv.raggio || '5', style: 'width:70px', 'aria-label': 'Raggio della fresa' });
        rin.addEventListener('change', () => { sv.raggio = rin.value; r.segmentiCentro = null; A.salva(); A.ridisegna(); });
        opzRiga.push(...[el('button', { class: 'chip' + (sv.centro ? ' attiva' : ''), testo: sv.centro ? 'Centro fresa: sì' : 'Centro fresa (G41/G42)', onclick: () => { sv.centro = !sv.centro; A.salva(); A.ridisegna(); } }), el('span', { class: 'leggenda', style: 'margin:0 4px;align-self:center', testo: 'raggio' }), rin]);
      }
      const conConf = () => !!(conMat() && proOk() && mat.bersaglio && sv.confronto !== false);
      if (mat && !mat.vuoto && mat.tipo !== 'troppo') opzRiga.push(...[el('button', { class: 'chip' + (conMat() ? ' attiva' : ''), testo: conMat() ? 'Materiale: sì' : 'Materiale: no', onclick: () => { sv.materiale = !conMat(); A.salva(); A.ridisegna(); } }),
        mat.bersaglio && conMat() ? el('button', { class: 'chip' + (conConf() ? ' attiva' : ''), id: 'sim-confronto', testo: conConf() ? 'Confronto col disegno: sì' : 'Confronto col disegno: no', onclick: () => { sv.confronto = !conConf(); A.salva(); A.ridisegna(); } }) : null].filter(Boolean));
      // le opzioni stanno in un pannello che si apre con il pulsante accanto alle viste (la scelta resta)
      const opzBox = el('div', { class: 'chips sim-opz', id: 'sim-opz-box' }, opzRiga);
      opzBox.hidden = !sv.opzAperte;
      const bOpz = el('button', { class: 'icona-pul sim-opz-pul' + (sv.opzAperte ? ' aperta' : ''), id: 'sim-opzioni', type: 'button', 'aria-label': 'Opzioni della simulazione', 'aria-expanded': String(!!sv.opzAperte), 'aria-controls': 'sim-opz-box',
        html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>',
        onclick: () => { sv.opzAperte = !sv.opzAperte; A.salva(); opzBox.hidden = !sv.opzAperte; bOpz.classList.toggle('aperta', !!sv.opzAperte); bOpz.setAttribute('aria-expanded', String(!!sv.opzAperte)); } });
      const opzVisibili = () => { bOpz.hidden = !opzBox.children.length; if (bOpz.hidden) opzBox.hidden = true; else opzBox.hidden = !sv.opzAperte; };
      opzVisibili();
      const testa = el('div', { class: 'sim-testa' }, [schede, bOpz]);
      const statoRiga = el('div', { class: 'sim-stato' }, [stato, el('div', { class: 'ctrl sim-vel' }, [vel])]);
      m.appendChild(el('div', { class: 'sim-griglia' }, [el('div', { class: 'sim-sinistra' }, [testa, opzBox, telaBox, linea, cursore, comandi, statoRiga, commento]), pannello]));
      let rigaVista = -1;
      const aggiornaPannello = (cur, px, riga) => {
        if (tor) { dro.X.textContent = fmt(px[0], 3); dro.Z.textContent = fmt(px[2], 3); }
        else { dro.X.textContent = fmt(px[0], 3); dro.Y.textContent = fmt(px[1], 3); dro.Z.textContent = fmt(px[2], 3); }
        const n = cur.n || 0, fr = Math.max(0, Math.min(1, n / (nmax || 1)));
        const a0 = Math.PI * 0.75, a1 = a0 + Math.PI * 1.5 * fr;
        const pt = a => (40 + 32 * Math.cos(a)).toFixed(1) + ' ' + (40 + 32 * Math.sin(a)).toFixed(1);
        giriBox.innerHTML = '<svg viewBox="0 0 80 66" aria-hidden="true"><path d="M' + pt(a0) + ' A32 32 0 1 1 ' + pt(Math.PI * 2.25) + '" fill="none" stroke="var(--bordo)" stroke-width="6" stroke-linecap="round"/>' +
          (fr > 0.003 ? '<path d="M' + pt(a0) + ' A32 32 0 ' + (a1 - a0 > Math.PI ? 1 : 0) + ' 1 ' + pt(a1) + '" fill="none" stroke="var(--accento2)" stroke-width="6" stroke-linecap="round"/>' : '') +
          '</svg><b>' + fmt(n, 0) + '</b><small>giri/min' + (cur.g96 ? ' (Vc costante)' : '') + '</small>';
        info.innerHTML = '<div><small>F</small><b>' + fmt(cur.f, 3) + '</b><small>' + (tor ? 'mm/giro' : 'mm/min') + '</small></div><div><small>T</small><b>' + (cur.t || 0) + '</b></div><div><small>' + (cur.rapido ? 'Rapido' : 'Lavoro') + '</small><b>' + Math.round(k / (N || 1) * 100) + '%</b></div>';
        if (riga !== rigaVista && riga < NR) {
          const prima = righe.querySelector('.attuale'); if (prima) prima.classList.remove('attuale');
          const d = righe.querySelector('[data-r="' + riga + '"]');
          if (d) { d.classList.add('attuale'); righe.scrollTop = d.offsetTop - righe.clientHeight / 2; }
          rigaVista = riga;
        }
      };
      const sotto = el('div');
      m.appendChild(sotto);
      // riassunto sotto la simulazione
      if (P.macro) {
        const vv = Object.keys(r.vars).filter(n => Number(n) >= 100).map(n => '<tr><td>#' + n + '</td><td>' + fmt(r.vars[n], 4) + '</td></tr>').join('');
        if (r.messaggi.length) sotto.appendChild(A.info(r.messaggi.map(x => '<b>' + esc(x.testo) + '</b> (riga ' + (x.riga + 1) + ')').join('<br>'), 'avviso'));
        if (vv) sotto.appendChild(el('div', { class: 'pannello', style: 'padding:4px 8px;margin-top:10px', html: '<div class="sez" style="margin:6px 0">Variabili alla fine</div><table>' + vv + '</table>' }));
        if (r.errore) sotto.appendChild(el('p', { class: 'errore', testo: r.errore }));
        if (r.avvisi.length) sotto.appendChild(A.info(esc(r.avvisi.join(' · ')), 'avviso'));
      } else {
        if (mat && mat.note && mat.note.length) sotto.appendChild(A.info(mat.note.map(esc).join('<br>'), 'avviso'));
        if (mat && mat.confronto) {
          const c = mat.confronto, mm3 = v => fmt(v, v < 10 ? 1 : 0);
          sotto.appendChild(A.info(c.resta || c.troppo ? '<b>Confronto col disegno (a fine programma)</b>: ' + (c.resta ? '<span style="color:#ff9628">resta materiale</span> circa ' + mm3(c.volResta) + ' mm³' : '') + (c.resta && c.troppo ? ', ' : '') + (c.troppo ? '<span style="color:#e6373c">tagliato troppo</span> circa ' + mm3(c.volTroppo) + ' mm³' : '') + '. Guarda le zone colorate' + (mat.tipo === 'tornio' ? ' nella Sezione' : '') + '. Spigoli, smussi e filetti non si confrontano (tolleranza 0,2 mm).'
            : '<b>Confronto col disegno</b>: il pezzo simulato corrisponde al disegno (tolleranza 0,2 mm; spigoli, smussi e filetti non si confrontano).', c.resta || c.troppo ? 'avviso' : ''));
        }
        mostraAnalisi(sotto, r, P.testo, P.titolo);
      }
      // proiezione
      let proj = null;
      const prepara = () => {
        const v = sv.vista;
        const c30 = Math.cos(Math.PI / 6);
        let f;
        if (v === 'iso') f = (x, y, z) => [(x - y) * c30, -(x + y) * 0.5 - z];
        else if (v === 'xy') f = (x, y) => [x, -y];
        else if (v === 'xz') f = (x, y, z) => [x, -z];
        else f = (x, y, z) => [z, -x / 2];
        // area: tutti i punti di lavoro e i rapidi vicini al pezzo
        const pts = [];
        const zMaxL = r.limiti.z.maxLavoro !== null ? r.limiti.z.maxLavoro : 0;
        const vicino = q => !conMat() || modo !== 'tornio' || (Math.abs(q.x) <= mat.R * 3 && q.z <= mat.zTop + 12 && q.z >= mat.zBot - 5);   // col materiale non si inquadrano i rapidi di ritorno lontani
        S.forEach(s => {
          if (!s.rapido) { pts.push(f(s.x0, s.y0, s.z0)); pts.push(f(s.x, s.y, s.z)); } else if (modo === 'tornio') { if (vicino({ x: s.x0, z: s.z0 }) || !conMat()) pts.push(f(s.x0, s.y0, s.z0)); if (vicino(s) || !conMat()) pts.push(f(s.x, s.y, s.z)); } else if (s.z <= zMaxL + 10) { pts.push(f(s.x0, s.y0, s.z0)); pts.push(f(s.x, s.y, s.z)); }
        });
        if (!pts.length) S.forEach(s => pts.push(f(s.x, s.y, s.z)));
        // minimo e massimo con un ciclo: con centinaia di migliaia di punti Math.min(...) supera la pila
        let mx = Infinity, Mx = -Infinity, my = Infinity, My = -Infinity;
        for (let i = 0; i < pts.length; i++) { const q = pts[i]; if (q[0] < mx) mx = q[0]; if (q[0] > Mx) Mx = q[0]; if (q[1] < my) my = q[1]; if (q[1] > My) My = q[1]; }
        if (conMat()) {
          const gr = mat.tipo === 'tornio' ? [[2 * mat.R, 0, mat.zTop], [0, 0, mat.zBot], [-2 * mat.R, 0, mat.zTop]] : [[mat.x0, mat.y0, 0], [mat.x1, mat.y1, -mat.lz]];
          gr.forEach(q => { const w = f(q[0], q[1], q[2]); if (w[0] < mx) mx = w[0]; if (w[0] > Mx) Mx = w[0]; if (w[1] < my) my = w[1]; if (w[1] > My) My = w[1]; });
        }
        proj = { f, mx, Mx, my, My };
        if (modo === 'tornio') proj.My = Math.max(proj.My, 0);
      };
      const colore = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
      // Strati in memoria: il percorso intero e quello gia fatto si disegnano una volta (e a pezzi), non a ogni fotogramma.
      // Cosi anche un programma con centinaia di migliaia di movimenti si simula senza piantarsi.
      let strati = null;   // {chiave, W, H, dpr, sc, ox, oy, base, fatto, kFatto}
      const nuovoStrato = (W, H, dpr) => { const c = document.createElement('canvas'); c.width = W * dpr; c.height = H * dpr; const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); return { c, g }; };
      const preparaStrati = (W, H, dpr) => {
        const chiave = [W, H, dpr, sv.vista, sv.centro ? 1 : 0, N].join('|');
        if (strati && strati.chiave === chiave) return strati;
        const sc = Math.min((W - 30) / ((proj.Mx - proj.mx) || 1), (H - 30) / ((proj.My - proj.my) || 1));
        const ox = (W - (proj.Mx - proj.mx) * sc) / 2 - proj.mx * sc, oy = (H - (proj.My - proj.my) * sc) / 2 - proj.my * sc;
        const P2 = (x, y, z) => { const q = proj.f(x, y, z); return [ox + q[0] * sc, oy + q[1] * sc]; };
        const base = nuovoStrato(W, H, dpr), fatto = nuovoStrato(W, H, dpr);
        const g = base.g;
        // il percorso intero, tenue; oltre 120000 movimenti se ne disegna uno ogni tanti (e solo per orientarsi)
        const passo = Math.max(1, Math.ceil(N / 120000));
        g.lineWidth = 1; g.globalAlpha = 0.35; g.strokeStyle = colore('--accento2');
        g.beginPath();
        for (let i = 0; i < N; i += passo) { const s = S[i]; if (s.rapido) continue; const a = P2(s.x0, s.y0, s.z0), c = P2(s.x, s.y, s.z); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); }
        g.stroke(); g.globalAlpha = 1;
        strati = { chiave, W, H, dpr, sc, ox, oy, P2, base, fatto, kFatto: 0 };
        return strati;
      };
      // testo dello stato, pannello delle quote e commento
      const aggiornaTesto = (cur, px) => {
        const riga = k > 0 ? cur.riga : (S[0] ? S[0].riga : 0);
        aggiornaPannello(cur, px, riga);
        stato.textContent = 'Riga ' + (riga + 1) + ':  ' + (r.righe[riga] || '').trim() + '\n' +
          (modo === 'tornio' ? 'X' + fmt(px[0], 3) + '  Z' + fmt(px[2], 3) : 'X' + fmt(px[0], 3) + '  Y' + fmt(px[1], 3) + '  Z' + fmt(px[2], 3)) +
          '   T' + (cur.t || 0) + '  F' + fmt(cur.f, 3) + '   ' + k + ' / ' + N + '\nTempo ' + mmss(fraz > 0 ? tSim : tcum[k]) + ' / ' + mmss(tcum[N]);
        // una riga con un errore o un avviso del controllo: il messaggio al posto della spiegazione, in rosso o in giallo
        const seg = segnRiga.get(riga);
        commento.textContent = seg ? (seg.livello === 'errore' ? 'Errore: ' : 'Attenzione: ') + seg.testo : commentoDi(k > 0 ? k - 1 : 0, riga);
        commento.classList.toggle('sim-err', !!(seg && seg.livello === 'errore')); commento.classList.toggle('sim-avv', !!(seg && seg.livello !== 'errore'));
        if (lineaCur) lineaCur.style.left = (100 * (fraz > 0 ? tSim : tcum[k]) / (totLinea || 1)) + '%';
      };
      const disegna = () => {
        // vista 3D vera (three.js) al posto del disegno 2D
        // la prima volta la libreria 3D non c'e ancora: si carica e intanto si vede il 2D; poi si ridisegna
        if (N && sv.vista === 'iso' && puo3d() && !window.THREE && A.carica3D) A.carica3D(pronto => {
          if (!telaBox.isConnected) return;
          if (!pronto && modo === 'tornio') { sv.vista = 'zx'; A.salva(); schede.querySelectorAll('button').forEach(b => { b.hidden = b.dataset.id === 'iso'; b.classList.toggle('attiva', b.dataset.id === 'zx'); }); prepara(); }
          disegna();
        });
        const tre = N && sv.vista === 'iso' && puo3d() && window.THREE && (v3 || (v3 = A.crea3D(telaBox, mat, { segmenti: sv.centro && r.segmentiCentro ? r.segmentiCentro : r.segmenti, barra: opzBox })));
        cv.style.display = tre ? 'none' : '';
        if (v3) { v3.canvas.style.display = tre ? '' : 'none'; v3.hint.style.display = tre ? '' : 'none'; opzBox.querySelectorAll('#sim-sez3d, #sim-perc3d, #sim-colori3d').forEach(bs => { bs.style.display = tre ? '' : 'none'; }); opzVisibili(); }
        if (tre) {
          const { cur: c3, px: p3 } = posizione();
          mat.vaiA(k);
          const d3 = modo === 'tornio' ? null : A.datiUtensile(r, P.ingombri, c3.t);
          const cf3 = conConf() && mat.tipo === 'fresa' ? O.confrontaMateriale(mat) : null;
          v3.aggiorna({ k, px: p3, raggio: d3 ? d3.d / 2 : 0, lung: d3 ? d3.l : 0, cono: d3 ? d3.cono : 0, stato: cf3 && cf3.stato });
          aggiornaTesto(c3, p3);
          return;
        }
        const dpr = window.devicePixelRatio || 1, W = cv.clientWidth || 340, H = cv.clientHeight || 300;
        if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = W * dpr; cv.height = H * dpr; }
        const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
        if (!N || !proj) return;
        const T = preparaStrati(W, H, dpr), P2 = T.P2;
        // asse e grezzo del tornio
        if (modo === 'tornio') {
          const L = r.limiti;
          if (L.x.maxLavoro !== null && !conMat()) {
            const a = P2(L.x.maxLavoro, 0, Math.max(L.z.maxLavoro, 0)), c = P2(0, 0, L.z.minLavoro);
            g.fillStyle = colore('--tenue'); g.globalAlpha = 0.14; g.fillRect(Math.min(a[0], c[0]), a[1], Math.abs(a[0] - c[0]), c[1] - a[1]); g.globalAlpha = 1;
          }
          g.strokeStyle = colore('--tenue'); g.setLineDash([8, 4, 2, 4]); g.beginPath(); g.moveTo(0, T.oy); g.lineTo(W, T.oy); g.stroke(); g.setLineDash([]);
        }
        const ten = colore('--tenue');
        const cur0 = k > 0 ? S[k - 1] : S[0];
        if (conMat()) { mat.vaiA(k); const cf = conConf() ? O.confrontaMateriale(mat) : null; A.disegnaMateriale(g, { mat, vista: sv.vista, P2, cur: { y: k > 0 ? cur0.y : cur0.y0 }, stato: cf && cf.stato }); A.disegnaAttrezzi(g, { mat, vista: sv.vista, P2 }); }
        g.drawImage(T.base.c, 0, 0, W, H);
        // quello fatto fin qui: si aggiunge solo il pezzo nuovo (se si torna indietro si rifa da capo)
        if (k < T.kFatto) { T.fatto.g.clearRect(0, 0, W, H); T.kFatto = 0; }
        if (k > T.kFatto) {
          const f = T.fatto.g; f.lineWidth = 1.6; f.strokeStyle = colore('--ok'); f.beginPath();
          for (let i = T.kFatto; i < k; i++) { const s = S[i]; if (s.rapido) continue; const a = P2(s.x0, s.y0, s.z0), c = P2(s.x, s.y, s.z); f.moveTo(a[0], a[1]); f.lineTo(c[0], c[1]); }
          f.stroke(); T.kFatto = k;
        }
        if (!conMat()) g.drawImage(T.fatto.c, 0, 0, W, H);
        g.setLineDash([4, 4]); g.lineWidth = 1; g.beginPath();
        for (let i = Math.max(0, k - 200); i < k; i++) { const s = S[i]; if (!s.rapido) continue; const a = P2(s.x0, s.y0, s.z0), c = P2(s.x, s.y, s.z); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); }
        g.strokeStyle = ten; g.stroke(); g.setLineDash([]);
        // utensile
        const { cur, px } = posizione();
        const p = P2(...px);
        const du = modo === 'tornio' ? null : A.datiUtensile(r, P.ingombri, cur.t);
        A.disegnaUtensile(g, { modo, vista: sv.vista, P2, sc: T.sc, px, raggio: du ? du.d / 2 : 0, lung: du ? du.l : 0, porta: conMat() && mat.porta ? mat.porta : 0, colore });
        g.fillStyle = colore('--avviso'); g.strokeStyle = colore('--avviso'); g.lineWidth = 3;
        g.beginPath(); g.arc(p[0], p[1], 5, 0, Math.PI * 2); g.fill();
        if (modo !== 'tornio' && sv.vista !== 'xy' && !(du && du.d > 0)) { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0], p[1] - 34); g.stroke(); }
        aggiornaTesto(cur, px);
      };
      const vai = (i, fr) => { k = i; fraz = fr || 0; if (!fr) tSim = tcum[k]; cursore.value = String(i); disegna(); };
      const passo = () => {
        if (k >= N) { ferma(); return; }
        if (/^r/.test(vel.value)) {
          // tempo reale: avanza il tempo di 40 ms per il moltiplicatore e trova il movimento a quel tempo
          tSim += 0.04 * (Number(vel.value.slice(1)) || 1);
          let j = k;
          while (j < N && tcum[j + 1] <= tSim) j++;
          if (j >= N) { vai(N); return; }
          const d = tcum[j + 1] - tcum[j];
          vai(j, d > 0 ? Math.min(0.999, (tSim - tcum[j]) / d) : 0);
          return;
        }
        const n = Number(vel.value) || 4;
        vai(Math.min(N, k + n));
      };
      // righe: tocco su una riga = la simulazione va alla fine di quella riga; riga prima e dopo
      const fineRiga = q => { let j = -1; for (let i = 0; i < N; i++) { if (S[i].riga === q) j = i; else if (j >= 0 && S[i].riga > q) break; } return j; };
      righe.addEventListener('click', e => {
        const d = e.target.closest('[data-r]'); if (!d) return;
        const q = Number(d.dataset.r);
        let j = fineRiga(q);
        if (j < 0) { const i = Array.from(S).findIndex(s => s.riga > q); j = i < 0 ? N - 1 : i - 1; }
        ferma(); vai(Math.max(0, j + 1));
      });
      const rigaDopo = () => { ferma(); if (k >= N) return; const q = S[k].riga; let j = k; while (j + 1 < N && S[j + 1].riga === q) j++; vai(j + 1); };
      const rigaPrima = () => { ferma(); if (k <= 0) return; const q = S[k - 1].riga; let j = k - 1; while (j > 0 && S[j - 1].riga === q) j--; vai(j); };
      const avvia = () => { if (k >= N) k = 0; gira = true; bPlay.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>'; bPlay.setAttribute('aria-label', 'Pausa'); timer = setInterval(passo, 40); };
      const ferma = () => { gira = false; clearInterval(timer); bPlay.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>'; bPlay.setAttribute('aria-label', 'Avvia'); };
      cursore.addEventListener('input', () => { ferma(); vai(Number(cursore.value)); });
      A.simFerma = ferma;
      prepara(); disegna();
      if (!N) stato.textContent = r.errore ? 'Errore: ' + r.errore : 'Nessun movimento da simulare.';
      else if (!P.fermo) { k = 0; avvia(); }
    }
  };
  window.addEventListener('hashchange', () => { if (location.hash !== '#simula') { if (A.simFerma) A.simFerma(); if (A.vista3DFine) A.vista3DFine(); } });
})();
