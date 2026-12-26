// ===== Hich-Officina: lavoro guidato, i passi Forma (fresa e tornio), Lavorazioni e Programma =====
// Diviso da schermi_lavoro.js. K = stato comune della schermata (S, L, corpo, scelta, prop, tutto, disegna, chips...).
(function () {
  'use strict';
  const A = window.App, O = A.O, el = A.el, fmt = A.fmt;
  A.lavoroPassi = K => {
    const { S, L, corpo, calcolaProposta } = K, tutto = () => K.tutto(), disegna = () => K.disegna();
    const interruttore = (...a) => K.interruttore(...a), chips = (...a) => K.chips(...a);
    const { num, r1, svg, IC, FORME, NOMI_FORMA, MASCHI, nuovaForma } = A.lavoroComune;
    // ----- passo 2: forma -----
    const testa = (i, icona, titolo, sotto, n, lato) => { const q = (lato || '') + i, et = (lato || '') + (i + 1); return el('div', { class: 'lav-card-testa' }, [
      el('button', { class: 'lav-card-apri', 'aria-expanded': q === String(K.scelta) ? 'true' : 'false', onclick: () => { K.scelta = q === String(K.scelta) ? null : lato ? q : i; S.aperta = K.scelta; A.salva(); tutto(); } }, [el('span', { class: 'num', testo: et }), el('span', { class: 'ic', html: svg(icona) }), el('span', { class: 't' }, [el('b', { testo: titolo }), el('small', { testo: sotto })])]),
      el('div', { class: 'lav-card-az' }, [
        el('button', { class: 'icona-pul', 'aria-label': 'Sposta su ' + et, html: svg(IC.su), disabled: i === 0, onclick: () => sposta(i, -1, lato) }),
        el('button', { class: 'icona-pul', 'aria-label': 'Sposta giù ' + et, html: svg(IC.giu), disabled: i === n - 1, onclick: () => sposta(i, 1, lato) }),
        el('button', { class: 'icona-pul', 'aria-label': 'Elimina ' + et, html: A.icona('cestino'), onclick: () => togli(i, lato) })])]); };
    const lista = lato => (S.modo !== 'tornio' ? L().forme : lato ? L().fase2.tratti : L().tratti);
    const sposta = (i, d, lato) => { const a = lista(lato), j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; K.scelta = lato ? lato + j : j; S.aperta = K.scelta; A.salva(); tutto(); };
    const togli = (i, lato) => { const a = lista(lato); const via = a.splice(i, 1)[0]; S.ultimoTolto = { modo: S.modo, i, x: via, lato: lato || '' }; K.scelta = null; S.aperta = null; A.salva(); tutto(); A.avviso('Eliminato. Premi Ripristina per riaverlo'); };
    const descriviTratto = t => {
      const d = fmt(num(t.d), 3), l = fmt(num(t.l), 3);
      const base = t.tipo === 'cono' ? 'Cono fino a Ø' + d + ' · L ' + l : t.tipo === 'arco' ? 'Arco R' + fmt(num(t.r), 2) + ' fino a Ø' + d + ' · L ' + l : 'Ø ' + d + ' · L ' + l;
      const extra = [num(t.fil) > 0 ? 'filetto ' + (t.filNome || 'M' + d + 'x' + fmt(num(t.fil), 2)) : '', num(t.gola) > 0 ? 'gola ' + fmt(num(t.gola), 2) : '', t.toll || '', t.spigolo || ''].filter(Boolean).join(' · ');
      return [base, extra];
    };
    /** Le schede dei tratti: lato A ('' ) o lato B ('B'), con le stesse scelte. */
    const schedeTratti = (tratti, lato) => {
      tratti.forEach((t, i) => {
        const q = lato + i, aperta = q === String(K.scelta);
        const [tit, sotto] = descriviTratto(t);
        const card = el('div', { class: 'lav-card' + (aperta ? ' aperta' : ''), 'data-i': q }, [testa(i, IC[t.tipo] || IC.cil, tit, sotto || 'Tocca per scegliere filetto, gola, tolleranza, spigolo', tratti.length, lato)]);
        if (aperta) {
          const ed = el('div', { class: 'lav-card-corpo' });
          const ri = () => { A.salva(); tutto(); };
          const agg = (k, fine) => { A.salva(); disegna(); const tt = card.querySelector('.t b'); if (tt) tt.textContent = descriviTratto(t)[0]; if (fine) tutto(); };
          ed.append(chips([['cil', 'Cilindro'], ['cono', 'Cono'], ['arco', 'Arco']], t.tipo || 'cil', v => { t.tipo = v; if (v !== 'cil') { delete t.fil; delete t.gola; delete t.toll; } if (v === 'arco' && !(num(t.r) > 0)) t.r = Math.max(2, num(t.l) || 5); ri(); }, 'Tipo di tratto'));
          const campi = el('div', { class: 'lav-campi' }, [A.campoNum(t, 'd', t.tipo === 'cil' ? 'Diametro Ø' : 'Diametro alla fine Ø', 'mm', agg), A.campoNum(t, 'l', 'Lunghezza', 'mm', agg)]);
          if (t.tipo === 'arco') { campi.appendChild(A.campoNum(t, 'r', 'Raggio', 'mm', agg)); }
          ed.appendChild(campi);
          if (t.tipo === 'arco') ed.appendChild(chips([['bombato', 'Bombato'], ['incavato', 'Incavato']], t.forma || 'bombato', v => { t.forma = v; ri(); }, 'Forma dell\'arco'));
          if ((t.tipo || 'cil') === 'cil') {
            ed.appendChild(A.sceltaFiletto(t, { id: 'lav-fil-' + q, d: num(t.d), cambia: F => {
              if (!F) { delete t.fil; delete t.filFam; delete t.filNome; ri(); return; }
              t.d = F.d; t.fil = F.p; t.filFam = F.fam; t.filNome = F.nome; if (!t.gola && i < tratti.length - 1) t.gola = Math.max(3, Math.round(2 * F.p * 10) / 10); ri();
            } }));
            ed.append(el('div', { class: 'lav-et', testo: 'Gola di scarico alla fine' }), chips([['', 'No'], [3, '3 mm'], [4, '4 mm'], [5, '5 mm'], [6, '6 mm'], [8, '8 mm'], [10, '10 mm']], t.gola || '', v => { if (v) t.gola = v; else { delete t.gola; delete t.golaProf; } ri(); }, 'Gola'));
            if (num(t.gola) > 0 && !(num(t.fil) > 0)) ed.append(el('div', { class: 'lav-et', testo: 'Profondità della gola (sul raggio)' }), chips([['', '0,5'], [1, '1'], [1.5, '1,5'], [2, '2'], [3, '3']], t.golaProf || '', v => { if (v) t.golaProf = v; else delete t.golaProf; ri(); }, 'Profondità della gola'));
            ed.append(el('div', { class: 'lav-et', testo: 'Tolleranza' }), chips([['', 'No'], ['h6', 'h6'], ['h7', 'h7'], ['g6', 'g6'], ['f7', 'f7'], ['k6', 'k6'], ['js6', 'js6']], t.toll || '', v => { if (v) t.toll = v; else delete t.toll; ri(); }, 'Tolleranza'));
            ed.append(el('div', { class: 'lav-et', testo: 'Zigrinatura (passo)' }), chips([['', 'No'], [0.8, '0,8'], [1, '1'], [1.2, '1,2'], [1.6, '1,6']], t.zig || '', v => { if (v) { t.zig = v; if (!t.zigTipo) t.zigTipo = 'diritta'; } else { delete t.zig; delete t.zigTipo; } ri(); }, 'Zigrinatura'));
            if (num(t.zig) > 0) ed.append(chips([['diritta', 'Diritta'], ['incrociata', 'Incrociata']], t.zigTipo || 'diritta', v => { t.zigTipo = v; ri(); }, 'Tipo di zigrinatura'));
            ed.append(el('div', { class: 'lav-et', testo: 'Sovrametallo per la rettifica (sul diametro)' }), chips([['', 'No'], [0.2, '0,2'], [0.3, '0,3'], [0.5, '0,5']], t.rett || '', v => { if (v) t.rett = v; else delete t.rett; ri(); }, 'Rettifica'));
            const tutte = [];
            ['d', 'e', 'f', 'g', 'h', 'js', 'k', 'm', 'n', 'p'].forEach(l => ['5', '6', '7', '8', '9', '10', '11', '12', '13', '14'].forEach(g => tutte.push(l + g)));
            const altre = el('select', { class: 'lav-altra-toll', 'aria-label': 'Altra tolleranza', id: 'lav-altra-toll-' + q }, [el('option', { value: '', testo: 'Altra tolleranza…' })].concat(tutte.map(c => el('option', { value: c, testo: c }))));
            altre.value = tutte.includes(t.toll) ? t.toll : '';
            altre.addEventListener('change', () => { if (altre.value) t.toll = altre.value; else delete t.toll; ri(); });
            ed.appendChild(el('div', { class: 'ctrl' }, [altre]));
          }
          ed.append(el('div', { class: 'lav-et', testo: 'Spigolo alla fine' }), chips([['', 'Vivo'], ['C0.5', 'C0,5'], ['C1', 'C1'], ['C2', 'C2'], ['R0.5', 'R0,5'], ['R1', 'R1'], ['R2', 'R2']], t.spigolo || '', v => { t.spigolo = v; ri(); }, 'Spigolo'));
          card.appendChild(ed);
        }
        corpo.appendChild(card);
      });
    };
    /** Foro in asse, barenatura, filetto e gole interne, gola frontale: T e il lato A oppure il lato B (suf = '-b'). */
    const foroEInterni = (T, suf) => {
      const agg2 = (k, f) => { A.salva(); if (f) tutto(); };
      const box = el('div', { class: 'lav-campi' }, [A.campoNum(T, 'foroD', T.foroTipo === 'maschio' ? 'Foro filettato M' : 'Foro in asse Ø (vuoto = no)', 'mm', agg2)].concat(num(T.foroD) > 0 ? [A.campoNum(T, 'foroP', 'Profondità del foro', 'mm', agg2)] : []));
      corpo.append(box);
      if (num(T.foroD) > 0) {
        const dF = num(T.foroD), tipoF = T.foroTipo === 'maschio' || T.foroTipo === 'alesato' ? T.foroTipo : 'foro';
        corpo.append(chips([['foro', 'Liscio'], ['maschio', 'Filettato'], ['alesato', 'Alesato']], tipoF, v => { T.foroTipo = v; if (v === 'maschio' && !(num(T.foroPasso) > 0)) T.foroPasso = O.passoGrosso(dF) || 1.5; A.salva(); tutto(); }, 'Foro in asse'));
        if (tipoF === 'maschio') {
          const passi = Array.from(new Set([O.passoGrosso(dF)].concat(O.FILETTI_FINI.filter(f => f[0] === dF).map(f => f[1])))).filter(q => q > 0);
          corpo.append(el('div', { class: 'lav-et', testo: 'Passo del maschio' }), chips(passi.map(q => [q, 'M' + fmt(dF) + 'x' + fmt(q)]), num(T.foroPasso) || passi[0], v => { T.foroPasso = v; A.salva(); tutto(); }, 'Passo del maschio'));
        } else if (tipoF === 'alesato') corpo.append(el('div', { class: 'lav-et', testo: 'Tolleranza del foro' }), chips([['H7', 'H7'], ['H8', 'H8'], ['G7', 'G7']], T.foroToll || 'H7', v => { T.foroToll = v; A.salva(); tutto(); }, 'Tolleranza del foro'));
        else {
          T.interno = T.interno || {};
          const I = T.interno;
          corpo.append(el('div', { class: 'lav-et', testo: 'Barenatura interna (vuoto = solo il foro)' }), el('div', { class: 'lav-campi' }, [A.campoNum(I, 'di', 'Ø finito del foro', 'mm', agg2), A.campoNum(I, 'l', 'Profondità', 'mm', agg2)]));
          if (num(I.di) > 0) {
            // altri tratti interni dopo il primo, verso il fondo (sempre piu stretti): profilo interno completo
            I.altri = I.altri || [];
            I.altri.forEach((t, k) => corpo.appendChild(el('div', { class: 'lav-punto' }, [el('span', { class: 'n', testo: 'I' + (k + 2) }), A.campoNum(t, 'd', t.tipo === 'cono' ? 'Ø alla fine' : 'Ø', 'mm', agg2), A.campoNum(t, 'l', 'Lunghezza', 'mm', agg2),
              el('button', { class: 'chip' + (t.tipo === 'cono' ? ' attiva' : ''), testo: t.tipo === 'cono' ? 'Cono' : 'Cilindro', onclick: () => { t.tipo = t.tipo === 'cono' ? 'cil' : 'cono'; A.salva(); tutto(); } }),
              el('button', { class: 'icona-pul', 'aria-label': 'Togli il tratto interno ' + (k + 2), html: svg(IC.x), onclick: () => { I.altri.splice(k, 1); A.salva(); tutto(); } })])));
            corpo.append(el('button', { class: 'pul sec', id: 'lav-agg-int' + suf, html: svg(IC.piu) + 'Tratto interno più in fondo', onclick: () => { const u = I.altri[I.altri.length - 1]; const dPrec = u ? num(u.d) : num(I.di); I.altri.push({ tipo: 'cil', d: Math.max(num(T.foroD) + 2, dPrec - 6), l: 8 }); A.salva(); tutto(); } }));
            const filI = A.sceltaFiletto(I, { id: 'lav-fil-int' + suf, d: num(I.di), cambia: F => { if (!F) { delete I.fil; delete I.filFam; delete I.filNome; } else { I.di = F.d; I.fil = F.p; I.filFam = F.fam; I.filNome = F.nome; } A.salva(); tutto(); } });
            const etI = filI.querySelector('.lav-et'); if (etI) etI.textContent = etI.textContent.replace(/^Filetto/, 'Filetto interno');
            corpo.append(filI);
            if (num(I.fil) > 0) corpo.append(interruttore('Gola di scarico in fondo al filetto', I.scarico !== false, v => { I.scarico = v; A.salva(); tutto(); }, 'lav-scarico-int' + suf));
            corpo.append(interruttore('Gola interna', !!I.golaOn, v => { I.golaOn = v; I.gola = I.gola || { z: 5, b: 3, d: r1(num(I.di) + 3) }; A.salva(); tutto(); }, 'lav-gola-int' + suf));
            if (I.golaOn) { I.gola = I.gola || {}; corpo.append(el('div', { class: 'lav-campi' }, [A.campoNum(I.gola, 'z', 'Distanza dalla faccia', 'mm', agg2), A.campoNum(I.gola, 'b', 'Larghezza', 'mm', agg2), A.campoNum(I.gola, 'd', 'Ø del fondo', 'mm', agg2)])); }
          }
        }
      }
      corpo.append(interruttore('Gola frontale sulla faccia', !!T.golaFrontOn, v => { T.golaFrontOn = v; const d0 = num((T.tratti[0] || {}).d) || 30; T.golaFront = T.golaFront || { dInt: r1(d0 * 0.5), dEst: r1(d0 * 0.75), prof: 2 }; A.salva(); tutto(); }, 'lav-gola-front' + suf));
      if (T.golaFrontOn) { T.golaFront = T.golaFront || {}; corpo.append(el('div', { class: 'lav-campi' }, [A.campoNum(T.golaFront, 'dInt', 'Ø interno', 'mm', agg2), A.campoNum(T.golaFront, 'dEst', 'Ø esterno', 'mm', agg2), A.campoNum(T.golaFront, 'prof', 'Profondità', 'mm', agg2)])); }
    };
    const passoFormaTornio = () => {
      const T = L();
      schedeTratti(T.tratti, '');
      corpo.appendChild(el('button', { class: 'lav-aggiungi', id: 'lav-agg-tratto', html: svg(IC.piu) + 'Aggiungi un tratto', onclick: () => {
        const u = T.tratti[T.tratti.length - 1];
        if (u && num(u.fil) > 0 && !(num(u.gola) > 0)) u.gola = Math.max(3, Math.round(2 * num(u.fil) * 10) / 10);   // filetto contro uno spallamento: gola di scarico
        T.tratti.push({ tipo: 'cil', d: u ? Math.min(num(T.grezzo.dg) || 40, num(u.d) + 6) : 20, l: 10 });
        K.scelta = T.tratti.length - 1; S.aperta = K.scelta; A.salva(); tutto();
        setTimeout(() => { const i = corpo.querySelector('.lav-card.aperta input'); if (i) i.focus(); }, 50);
      } }));
      corpo.appendChild(el('div', { class: 'sez', testo: 'Testa e fine' }));
      corpo.append(el('div', { class: 'lav-et', testo: 'Smusso sulla testa' }), chips([['', 'Vivo'], ['C0.5', 'C0,5'], ['C1', 'C1'], ['C2', 'C2']], T.smussoTesta === undefined ? 'C0.5' : T.smussoTesta, v => { T.smussoTesta = v; A.salva(); tutto(); }, 'Smusso di testa'));
      foroEInterni(T, '');
      corpo.append(interruttore('Troncatura alla fine', !!T.troncatura, v => { T.troncatura = v; A.salva(); tutto(); }, 'lav-tronca'));
      if (T.troncatura) corpo.append(el('div', { class: 'lav-et', testo: 'Smusso sul pezzo che cade' }), chips([['', 'No'], [0.5, 'C0,5'], [1, 'C1'], [2, 'C2']], T.troncaSmusso || '', v => { if (v) T.troncaSmusso = v; else delete T.troncaSmusso; A.salva(); tutto(); }, 'Smusso sul pezzo che cade'));
      // seconda fase: pezzo girato (lato B)
      corpo.appendChild(el('div', { class: 'sez', testo: 'Lato B (pezzo girato)' }));
      const agg2 = (k, f) => { A.salva(); if (f) tutto(); };
      T.fase2 = T.fase2 || { on: false, tratti: [] };
      const F2 = T.fase2;
      corpo.append(interruttore('Seconda fase: giro il pezzo e lavoro l\'altro lato', !!F2.on, v => { F2.on = v; if (v && !(num(F2.lTot) > 0)) { const lA = (T.tratti || []).reduce((q, t) => q + (num(t.l) || 0), 0); F2.lTot = Math.round(lA + 15); } if (v && !F2.tratti.length) F2.tratti.push({ tipo: 'cil', d: Math.max(5, (num((T.tratti[0] || {}).d) || 20)), l: 10 }); if (v) T.troncatura = true; A.salva(); tutto(); }, 'lav-fase2'));
      if (F2.on) {
        corpo.append(el('p', { class: 'leggenda', testo: 'Dopo la troncatura il pezzo si gira e si serra sul lato A. Il lato B parte dalla faccia nuova (Z0), i tratti vanno verso il lato A.' }),
          el('div', { class: 'lav-campi' }, [A.campoNum(F2, 'lTot', 'Lunghezza finita del pezzo', 'mm', agg2)]));
        schedeTratti(F2.tratti, 'B');
        corpo.append(el('button', { class: 'lav-aggiungi', id: 'lav-agg-b', html: svg(IC.piu) + 'Aggiungi un tratto del lato B', onclick: () => { const u = F2.tratti[F2.tratti.length - 1]; if (u && num(u.fil) > 0 && !(num(u.gola) > 0)) u.gola = Math.max(3, Math.round(2 * num(u.fil) * 10) / 10); F2.tratti.push({ tipo: 'cil', d: u ? Math.min(num(T.grezzo.dg) || 40, num(u.d) + 6) : 20, l: 10 }); K.scelta = 'B' + (F2.tratti.length - 1); S.aperta = K.scelta; A.salva(); tutto(); } }),
          el('div', { class: 'lav-et', testo: 'Smusso sulla testa del lato B' }), chips([['', 'Vivo'], ['C0.5', 'C0,5'], ['C1', 'C1'], ['C2', 'C2']], F2.smussoTesta === undefined ? 'C0.5' : F2.smussoTesta, v => { F2.smussoTesta = v; A.salva(); tutto(); }, 'Smusso di testa lato B'));
        foroEInterni(F2, '-b');
      }
    };
    const passoFormaFresa = () => {
      const F = L();
      F.forme.forEach((f, i) => {
        const sotto = f.tipo === 'tasca' ? fmt(num(f.lx)) + ' x ' + fmt(num(f.ly)) + ' · prof. ' + fmt(num(f.prof)) : f.tipo === 'tascaTonda' ? 'Ø' + fmt(num(f.dt)) + ' · prof. ' + fmt(num(f.prof))
          : /^fori|^foro/.test(f.tipo) ? (f.foro === 'maschio' ? 'M' + fmt(num(f.d)) + 'x' + fmt(num(f.passo) || O.passoGrosso(num(f.d))) : 'Ø' + fmt(num(f.d)) + (f.foro === 'alesato' ? ' ' + (f.toll || 'H7') : '')) + (f.passante !== false ? ' passante' : ' prof. ' + fmt(num(f.prof))) + (f.tipo === 'foriCerchio' ? ' · ' + fmt(num(f.n)) + ' fori' : f.tipo === 'foriGriglia' ? ' · ' + fmt(num(f.nx) * num(f.ny)) + ' fori' : '')
            : f.tipo === 'asola' ? 'larga ' + fmt(num(f.w)) + ' · prof. ' + fmt(num(f.prof)) : (f.lav === 'tasca' ? 'Tasca' : 'Contorno') + ' · ' + (f.punti || []).length + ' punti';
        const card = el('div', { class: 'lav-card' + (i === K.scelta ? ' aperta' : ''), 'data-i': i }, [testa(i, IC[f.tipo], NOMI_FORMA[f.tipo], sotto, F.forme.length)]);
        if (i === K.scelta) card.appendChild(editorForma(f));
        corpo.appendChild(card);
      });
      const menu = el('div', { class: 'lav-forme', hidden: !S.menuForme });
      FORME.forEach(([id, t, s]) => menu.appendChild(el('button', { class: 'lav-forma', 'data-forma': id, onclick: () => { F.forme.push(nuovaForma(id, F.grezzo)); K.scelta = F.forme.length - 1; S.aperta = K.scelta; S.menuForme = false; A.salva(); tutto(); } }, [el('span', { class: 'ic', html: svg(IC[id]) }), el('b', { testo: t }), el('small', { testo: s })])));
      corpo.append(el('button', { class: 'lav-aggiungi', id: 'lav-agg-forma', html: svg(IC.piu) + 'Aggiungi una forma', onclick: () => { S.menuForme = !S.menuForme; menu.hidden = !S.menuForme; A.salva(); } }), menu);
    };
    const editorForma = f => {
      const ed = el('div', { class: 'lav-card-corpo' });
      const ri = () => { A.salva(); tutto(); };
      const agg = (k, fine) => { A.salva(); disegna(); if (fine) tutto(); };
      const campi = (lista2) => el('div', { class: 'lav-campi' }, lista2.map(([k, t, u]) => A.campoNum(f, k, t, u || 'mm', agg)));
      if (f.tipo === 'tasca') ed.append(campi([['cx', 'Centro X'], ['cy', 'Centro Y'], ['lx', 'Lunghezza X'], ['ly', 'Larghezza Y'], ['r', 'Raggio agli angoli'], ['prof', 'Profondità']]));
      else if (f.tipo === 'tascaTonda') ed.append(campi([['cx', 'Centro X'], ['cy', 'Centro Y'], ['dt', 'Diametro Ø'], ['prof', 'Profondità']]));
      else if (f.tipo === 'asola') ed.append(campi([['x1', 'Centro 1 X'], ['y1', 'Centro 1 Y'], ['x2', 'Centro 2 X'], ['y2', 'Centro 2 Y'], ['w', 'Larghezza'], ['prof', 'Profondità']]));
      else if (f.tipo === 'profilo') {
        ed.append(chips([['contorno', 'Contorno'], ['tasca', 'Tasca']], f.lav || 'contorno', v => { f.lav = v; ri(); }, 'Lavorazione del profilo'));
        if ((f.lav || 'contorno') === 'contorno') ed.append(chips([['esterno', 'Fresa fuori'], ['interno', 'Fresa dentro'], ['centro', 'Sulla linea']], f.lato || 'esterno', v => { f.lato = v; ri(); }, 'Lato della fresa'));
        ed.append(campi([['prof', 'Profondità']]));
        (f.punti || []).forEach((p, j) => ed.appendChild(el('div', { class: 'lav-punto' }, [el('span', { class: 'n', testo: 'P' + (j + 1) }), A.campoNum(p, 'x', 'X', 'mm', agg), A.campoNum(p, 'y', 'Y', 'mm', agg),
          el('button', { class: 'icona-pul', 'aria-label': 'Togli il punto ' + (j + 1), html: svg(IC.x), disabled: f.punti.length <= 2, onclick: () => { f.punti.splice(j, 1); ri(); } })])));
        ed.appendChild(el('button', { class: 'pul sec', html: svg(IC.piu) + 'Punto', onclick: () => { const u = f.punti[f.punti.length - 1] || { x: 0, y: 0 }; f.punti.push({ x: num(u.x) + 10, y: num(u.y) }); ri(); } }));
      } else {
        ed.append(chips([['foro', 'Liscio'], ['maschio', 'Filettato'], ['alesato', 'Alesato']], f.foro || 'foro', v => { f.foro = v; if (v === 'maschio' && !(num(f.passo) > 0)) f.passo = O.passoGrosso(num(f.d)) || 1.25; ri(); }, 'Tipo di foro'));
        if (f.foro === 'maschio') ed.append(chips(MASCHI.map(([d, p]) => [d + 'x' + p, 'M' + d]), num(f.d) + 'x' + num(f.passo), v => { const [d, p] = v.split('x').map(Number); f.d = d; f.passo = p; ri(); }, 'Misura del filetto'));
        const lst = f.tipo === 'foro' ? [['x', 'X'], ['y', 'Y']] : f.tipo === 'foriCerchio' ? [['cx', 'Centro X'], ['cy', 'Centro Y'], ['dc', 'Diametro del cerchio'], ['n', 'Numero di fori', 'n.'], ['a0', 'Angolo del primo', '°']] : [['x0', 'Primo X'], ['y0', 'Primo Y'], ['nx', 'Fori in X', 'n.'], ['ny', 'Fori in Y', 'n.'], ['px', 'Passo X'], ['py', 'Passo Y']];
        ed.append(campi([['d', f.foro === 'maschio' ? 'Filetto Ø' : 'Diametro Ø']].concat(lst)));
        if (f.foro === 'maschio') ed.append(campi([['passo', 'Passo']]));
        if (f.foro === 'alesato') ed.append(chips([['H7', 'H7'], ['H8', 'H8'], ['G7', 'G7']], f.toll || 'H7', v => { f.toll = v; ri(); }, 'Tolleranza'));
        ed.append(interruttore('Passante', f.passante !== false, v => { f.passante = v; ri(); }));
        if (f.foro !== 'maschio') ed.append(interruttore('Lamatura', num(f.lamD) > 0, v => { if (v) { f.lamD = Math.round(num(f.d) * 1.6 * 2) / 2; f.lamProf = Math.round(num(f.d) * 0.6 * 2) / 2; } else { delete f.lamD; delete f.lamProf; } ri(); }), num(f.lamD) > 0 ? campi([['lamD', 'Lamatura Ø'], ['lamProf', 'Profondità lamatura']]) : el('span'));
        if (f.passante === false) ed.append(campi([['prof', 'Profondità']]));
      }
      if (f.tipo !== 'profilo' || (f.lav || 'contorno') === 'tasca' || f.lato !== 'centro') ed.append(el('div', { class: 'lav-et', testo: 'Smusso dei bordi' }), chips([['', 'No'], [0.5, 'C0,5'], [1, 'C1'], [2, 'C2']], f.smusso || '', v => { if (v) f.smusso = v; else delete f.smusso; ri(); }, 'Smusso dei bordi'));
      return ed;
    };

    // ----- passo 3: lavorazioni proposte -----
    const passoLavorazioni = () => {
      if (!K.prop) K.prop = calcolaProposta();
      if (K.prop.errore) { corpo.appendChild(el('p', { class: 'errore', role: 'alert', testo: K.prop.errore })); return; }
      const sc = L().scelte = L().scelte || {}; sc.spente = sc.spente || {}; sc.correzioni = sc.correzioni || {};
      if (K.prop.modo === 'tornio') {
        corpo.append(el('div', { class: 'lav-et', testo: 'Come scrivere il programma' }), chips([['passate', 'A passate'], ['ciclo', 'Con cicli fissi']], L().metodo === 'ciclo' ? 'ciclo' : 'passate', v => { L().metodo = v; K.prop = null; A.salva(); tutto(); }, 'Metodo del programma'));
        corpo.appendChild(el('p', { class: 'leggenda', testo: L().metodo === 'ciclo' ? 'Cicli fissi: G71/G70 profilo, G72 sfacciatura, G74 foratura, G75 gole e troncatura, G76 filetti. Programma corto, da controllare sul manuale della macchina.' : 'A passate: ogni movimento scritto per esteso, va bene su ogni controllo.' }));
      }
      corpo.appendChild(el('p', { class: 'leggenda', testo: 'Proposte dalle regole di officina. Tocca una lavorazione per vederne il percorso sul disegno e correggere giri, avanzamento e passate; spegni quelle che non servono.' }));
      if (!K.prop.fasi.some(f => f.chiave === S.faseScelta)) S.faseScelta = (K.prop.fasi[0] || {}).chiave;
      const scegliFase = (chiave, card) => {
        S.faseScelta = chiave; A.salva();
        corpo.querySelectorAll('.lav-fase').forEach(x => x.classList.toggle('aperta', x === card));
        disegna();
      };
      K.prop.fasi.forEach((f, i) => {
        const on = !sc.spente[f.chiave];
        const c = sc.correzioni[f.chiave] = sc.correzioni[f.chiave] || {};
        const tornio = K.prop.modo === 'tornio';
        const card = el('div', { class: 'lav-fase' + (on ? '' : ' spenta') + (f.chiave === S.faseScelta ? ' aperta' : ''), 'data-chiave': f.chiave }, [
          el('div', { class: 'lav-fase-testa' }, [el('span', { class: 'num', testo: String(i + 1) }), el('span', { class: 't' }, [el('b', { testo: String(f.titolo).replace(/ T\d+$/, '') }), el('small', { testo: 'T' + f.c.t + (tornio ? ' · Vc ' + fmt(f.c.vc, 0) + ' · f ' + fmt(f.c.f || f.c.p, 3) : ' · S' + fmt(f.c.n, 0) + ' · F' + fmt(f.c.f, 0)) })]),
            interruttore('', on, v => { if (v) delete sc.spente[f.chiave]; else sc.spente[f.chiave] = true; A.salva(); tutto(); }, null)])]);
        card.querySelector('.lav-int').setAttribute('aria-label', 'Lavorazione ' + (i + 1) + ' accesa');
        const testaF = card.querySelector('.lav-fase-testa');
        testaF.setAttribute('role', 'button'); testaF.setAttribute('tabindex', '0'); testaF.setAttribute('aria-label', 'Mostra la lavorazione ' + (i + 1) + ' sul disegno');
        testaF.addEventListener('click', e => { if (e.target.closest('.lav-int')) return; scegliFase(f.chiave, card); });
        if (on) {
          const agg = () => { A.salva(); riassunto(); };
          const legato = O.avanzamentoLegato(f);   // maschi e filetti: decide il passo
          card.appendChild(el('div', { class: 'lav-campi due' }, (tornio
            ? [A.campoNum(c, 'vc', 'Vc (vuoto = ' + fmt(f.c.vc, 0) + ')', 'm/min', agg), A.campoNum(c, 'f', 'Avanzamento (vuoto = ' + fmt(f.c.f, 3) + ')', 'mm/giro', agg)]
            : [A.campoNum(c, 'n', 'Giri (vuoto = ' + fmt(f.c.n, 0) + ')', 'giri', agg), A.campoNum(c, 'f', 'Avanzamento (vuoto = ' + fmt(f.c.f, 0) + ')', 'mm/min', agg)]).slice(0, legato ? 1 : 2)));
          if (legato) card.appendChild(el('p', { class: 'leggenda', testo: 'L\'avanzamento lo decide il passo: cambia da solo con i giri.' }));
          // spessore delle passate: profondita di passata, passate del filetto, beccata
          const PS = O.passateDi ? O.passateDi(f) : [];
          if (PS.length) {
            const info = el('p', { class: 'leggenda lav-passate-info' });
            const aggP = () => { agg(); scriviInfo(); };
            const scriviInfo = () => {
              const fil = PS.find(q => q.id === 'np');
              if (fil) { const L = O.passateFilettoLavoro(f, num(c.np) > 0 ? num(c.np) : fil.v); info.textContent = L.length + ' passate: la prima ' + fmt(L[0], 3) + ' mm, l\'ultima ' + fmt(L[L.length - 1], 3) + ' mm sul raggio (più una a vuoto).'; }
              else { const q = PS[0]; const v = num(c[q.id]) > 0 ? num(c[q.id]) : q.v; info.textContent = q.et + ': ' + fmt(v, 2) + ' mm' + (num(c[q.id]) > 0 ? ' (scelta da te)' : ' (proposta dal materiale)') + '.'; }
            };
            card.appendChild(el('div', { class: 'lav-campi due lav-passate' }, PS.map(q => A.campoNum(c, q.id, q.et + ' (vuoto = ' + fmt(q.v, q.u === 'n.' ? 0 : 2) + ')', q.u, aggP))));
            card.appendChild(info); scriviInfo();
          }
        }
        corpo.appendChild(card);
      });
      if (K.prop.note && K.prop.note.length) corpo.appendChild(el('details', { class: 'lav-note' }, [el('summary', { testo: 'Note (' + K.prop.note.length + ')' }), el('ul', {}, K.prop.note.map(t => el('li', { testo: t })))]));
      const rias = el('div', { class: 'lav-riassunto', id: 'lav-riassunto' });
      corpo.appendChild(rias);
      const riassunto = () => {
        const r = O.programmaLavoro(K.prop, L().scelte, { num: A.imp().numProg, nome: O.com('Lavoro') });
        rias.innerHTML = '';
        if (r.errore) { rias.appendChild(el('p', { class: 'errore', testo: r.errore })); return; }
        rias.append(el('div', { class: 'lav-kpi' }, [el('div', {}, [el('b', { testo: isFinite(r.tempo) ? fmt(r.tempo, 1) : '—' }), el('small', { testo: 'minuti stimati' })]), el('div', {}, [el('b', { testo: String(r.utensili.length) }), el('small', { testo: 'utensili' })]), el('div', {}, [el('b', { testo: String(r.fasi.length) }), el('small', { testo: 'lavorazioni' })])]));
      };
      riassunto();
      listaLatoB();
    };

    const listaLatoB = () => {
      if (!K.prop || !K.prop.fase2) return;
      corpo.appendChild(el('div', { class: 'sez', testo: 'Lato B (pezzo girato)' }));
      if (K.prop.fase2.errore) { corpo.appendChild(el('p', { class: 'errore', role: 'alert', testo: K.prop.fase2.errore })); return; }
      corpo.appendChild(el('div', { class: 'lav-latob' }, K.prop.fase2.fasi.map((f, i) => el('div', { class: 'lav-fase', 'data-chiave': f.chiave }, [el('div', { class: 'lav-fase-testa' }, [el('span', { class: 'num', testo: 'B' + (i + 1) }), el('span', { class: 't' }, [el('b', { testo: String(f.titolo).replace(/ T\d+$/, '') }), el('small', { testo: 'T' + f.c.t + ' · Vc ' + fmt(f.c.vc, 0) + ' · f ' + fmt(f.c.f, 3) })])])]))));
      K.prop.fase2.note.forEach(t => corpo.appendChild(A.info(A.esc(t))));
    };
    // ----- passo 4: programma -----
    const passoProgramma = () => {
      if (!K.prop) K.prop = calcolaProposta();
      if (K.prop.errore) { corpo.appendChild(el('p', { class: 'errore', role: 'alert', testo: K.prop.errore })); return; }
      const r = O.programmaLavoro(K.prop, L().scelte, { num: A.imp().numProg, nome: O.com(S.modo === 'tornio' ? 'Albero' : 'Piastra'), numerare: A.imp().numerare });
      if (r.errore) { corpo.appendChild(el('p', { class: 'errore', role: 'alert', testo: r.errore })); return; }
      corpo.append(el('div', { class: 'lav-kpi' }, [el('div', {}, [el('b', { testo: isFinite(r.tempo) ? fmt(r.tempo, 1) : '—' }), el('small', { testo: 'minuti stimati' })]), el('div', {}, [el('b', { testo: String(r.righe.length) }), el('small', { testo: 'righe' })]), el('div', {}, [el('b', { testo: String(r.utensili.length) }), el('small', { testo: 'utensili' })])]));
      const apri = dove => {
        A.param.listato = { righe: r.righe, iso: r.righe.slice(), nome: (r.righe[1] || 'O0001').split(' ')[0], tipo: S.modo, avvisi: K.prop.note.concat(r.avvisi) };
        if (dove === 'simula') {
          // la simulazione sa il grezzo vero, la morsa o il mandrino, i diametri degli utensili e la forma voluta (per il confronto)
          const Lw = L(), sp = (Lw.scelte && Lw.scelte.spente) || {}, on = K.prop.fasi.filter(f => !sp[f.chiave]), g = Lw.grezzo || {};
          const { d: uD, tipo: uT, largo: uL } = O.utensiliFasi(S.modo, on);
          let ing;
          if (S.modo === 'tornio') {
            const lung = K.prop.punti && K.prop.punti.length ? -Math.min(...K.prop.punti.map(q => Number(q.z))) : 0, lg = num(g.lg) > 0 ? num(g.lg) : lung + 40;
            ing = { gtd: g.dg, gtl: lg, gts: 1, spMandrino: Math.max(lung + 5, Math.min(lg - 10, lung + 15)), utensiliD: uD, utensiliTipo: uT, utensiliLargo: uL, bersaglio: { tipo: 'tornio', punti: K.prop.punti, fasi: on.map(f => ({ op: f.op, c: f.c })) } };
          } else ing = { glx: g.lx, gly: g.ly, glz: g.lz, spMorsa: num(g.lz) > 6 ? num(g.lz) - 3 : '', morsaIpotizzata: true, utensiliD: uD, utensiliTipo: uT, bersaglio: { tipo: 'fresa', entita: K.prop.entita, lz: num(g.lz) } };
          A.param.sim = { testo: r.righe.join('\n'), modo: S.modo, nome: A.param.listato.nome, ingombri: ing };
        }
        A.vai(dove);
      };
      corpo.append(el('div', { class: 'lav-azioni' }, [
        el('button', { class: 'pul grande', id: 'lav-simula', html: svg('<path d="M7 4l12 8-12 8z"/>') + 'Simula', onclick: () => apri('simula') }),
        el('button', { class: 'pul sec grande', id: 'lav-programma', html: A.icona('codice') + 'Programma ISO', onclick: () => apri('listato') })]));
      // lato B: un programma a parte (numero dopo), con la sua simulazione
      if (K.prop.fase2 && !K.prop.fase2.errore) {
        const F2 = K.prop.fase2;
        const apriB = dove => {
          const r2 = O.programmaLavoro(F2, L().scelte, { num: (Number(A.imp().numProg) || 1) + 1, nome: O.com('Lato B'), numerare: A.imp().numerare });
          if (r2.errore) { A.avviso(r2.errore); return; }
          A.param.listato = { righe: r2.righe, iso: r2.righe.slice(), nome: (r2.righe[1] || 'O0002').split(' ')[0], tipo: 'tornio', avvisi: F2.note.concat(r2.avvisi) };
          if (dove === 'simula') {
            const g = L().grezzo || {};
            A.param.sim = { testo: r2.righe.join('\n'), modo: 'tornio', nome: A.param.listato.nome, ingombri: { gtd: g.dg, gtl: F2.L1, gts: r1(F2.L1 - F2.lTot), spMandrino: Math.min(F2.L1 - 3, F2.lenB + 10), utensiliD: O.utensiliFasi('tornio', F2.fasi).d, utensiliTipo: O.utensiliFasi('tornio', F2.fasi).tipo, utensiliLargo: O.utensiliFasi('tornio', F2.fasi).largo, bersaglio: { tipo: 'tornio', punti: F2.punti, fasi: F2.fasi.map(f => ({ op: f.op, c: f.c })) } } };
          }
          A.vai(dove);
        };
        corpo.append(el('div', { class: 'sez', testo: 'Lato B (pezzo girato): programma a parte' }), el('div', { class: 'lav-azioni' }, [
          el('button', { class: 'pul grande', id: 'lav-simula-b', html: svg('<path d="M7 4l12 8-12 8z"/>') + 'Simula lato B', onclick: () => apriB('simula') }),
          el('button', { class: 'pul sec grande', id: 'lav-programma-b', html: A.icona('codice') + 'Programma lato B', onclick: () => apriB('listato') })]));
      }
      // costo del pezzo
      const costo = L().costo = L().costo || { pezzi: 1, materiale: '' };
      const ris = el('div', { class: 'lav-costo', id: 'lav-costo' });
      const calcCosto = () => {
        const c = O.costoPezzo({ tempo: r.tempo, utensili: r.utensili.length, costoOra: A.imp().costoOra, materiale: costo.materiale, pezzi: costo.pezzi });
        ris.innerHTML = '';
        ris.append(el('div', { class: 'lav-kpi' }, [el('div', {}, [el('b', { testo: fmt(c.pezzo, 2) + ' €' }), el('small', { testo: 'a pezzo' })]), el('div', {}, [el('b', { testo: fmt(c.lotto, 2) + ' €' }), el('small', { testo: c.pezzi + (c.pezzi === 1 ? ' pezzo' : ' pezzi') })]), el('div', {}, [el('b', { testo: fmt(c.tempoLotto, 1) }), el('small', { testo: 'minuti totali' })])]),
          el('p', { class: 'leggenda', testo: 'Stima: tempo di taglio più 0,2 minuti a cambio utensile, a ' + fmt(A.imp().costoOra, 2) + ' €/h (cambialo in Impostazioni). Il costo del materiale lo scrivi tu.' }));
      };
      corpo.append(el('div', { class: 'sez', testo: 'Costo del pezzo' }), el('div', { class: 'lav-campi' }, [A.campoNum(costo, 'pezzi', 'Numero di pezzi', 'n.', calcCosto), A.campoNum(costo, 'materiale', 'Materiale a pezzo', '€', calcCosto)]), ris);
      calcCosto();
      corpo.appendChild(el('div', { class: 'sez', testo: 'Utensili da montare' }));
      corpo.appendChild(el('div', { class: 'lav-utensili' }, r.utensili.map(u => el('div', { class: 'lav-ut' }, [el('b', { testo: 'T' + u.t }), el('span', { testo: u.uso })]))));
      corpo.appendChild(el('button', { class: 'pul sec', id: 'lav-foglio', html: A.icona('salva') + 'Foglio di attrezzaggio', onclick: () => {
        const g = L().grezzo, mt = A.materiale(S.mat || 0);
        const note = '';   // la sequenza delle lavorazioni sta gia nel foglio
        const pz = { nome: O.com(S.modo === 'tornio' ? 'Albero' : 'Piastra'), materiale: mt ? A.scrittoMat(mt) : '', grezzo: S.modo === 'tornio' ? 'barra Ø' + fmt(num(g.dg)) : fmt(num(g.lx)) + ' x ' + fmt(num(g.ly)) + ' x ' + fmt(num(g.lz)), origine: S.modo === 'tornio' ? 'Z0 sulla faccia di testa, X sull\'asse' : 'Spigolo in basso a sinistra, Z0 sulla faccia finita', misure: (K.prop.misure || []).map(x => ({ nome: x.nome, nominale: x.nominale, toll: x.toll })), note, foto: [], modo: S.modo,
          dim: S.modo === 'tornio' ? { dg: num(g.dg), lg: num(g.lg) || (K.prop.punti ? -Math.min(...K.prop.punti.map(q => Number(q.z))) + 5 : 0) } : { lx: num(g.lx), ly: num(g.ly), lz: num(g.lz) },
          fasi: K.prop.fasi.filter(f => !((L().scelte || {}).spente || {})[f.chiave]).map(f => ({ titolo: String(f.titolo).replace(/ T\d+$/, ''), t: f.c.t, dati: S.modo === 'tornio' ? 'Vc ' + fmt(f.c.vc, 0) + ' · f ' + fmt(f.c.f || f.c.p, 3) : 'S' + fmt(f.c.n, 0) + ' · F' + fmt(f.c.f, 0) })) };
        const html = O.htmlFoglio(pz, [{ righe: r.righe, nome: pz.nome, tipo: S.modo }], []);
        A.param.foglio = { titolo: 'Attrezzaggio ' + pz.nome, html, nome: 'attrezzaggio-' + String(pz.nome).replace(/[^A-Za-z0-9_-]+/g, '_') + '.html' };
        A.vai('foglio');
      } }));
      corpo.appendChild(el('p', { class: 'leggenda lav-fiducia', testo: 'Programma indicativo: controllalo e provalo a vuoto prima di lavorare.' }));
    };

    return { lista, passoFormaTornio, passoFormaFresa, passoLavorazioni, passoProgramma };
  };
})();
