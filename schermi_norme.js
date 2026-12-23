// ===== Hich-Officina: tabelle delle sedi (viti, linguette, anelli elastici) e calcolatori di misura e banco =====
(function () {
  'use strict';
  const A = window.App, O = A.O, el = A.el, fmt = A.fmt;
  const cella = x => (x === null || x === undefined ? '—' : fmt(x, 3));
  const tabella = (testa, righe, attiva) => '<div class="pannello" style="padding:4px 8px"><div class="scorri"><table class="tab-fil"><tr>' + testa.map(t => '<th>' + t + '</th>').join('') + '</tr>' +
    righe.map((r, i) => '<tr' + (i === attiva ? ' class="attiva"' : '') + '>' + r.map((c, k) => '<td>' + (k ? c : '<b>' + c + '</b>') + '</td>').join('') + '</tr>').join('') + '</table></div></div>';

  // ----- disegni in sezione: linee del pezzo, quote in evidenza -----
  const svg = (w, h, dentro, nome) => '<svg class="disegno-norma" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + nome + '">' + dentro + '</svg>';
  const T = (x, y, t, anc) => '<text x="' + x + '" y="' + y + '" text-anchor="' + (anc || 'middle') + '">' + t + '</text>';
  const quotaO = (x1, x2, y, t) => '<path class="q" d="M' + x1 + ' ' + y + 'H' + x2 + 'M' + x1 + ' ' + (y - 4) + 'v8M' + x2 + ' ' + (y - 4) + 'v8"/>' + T((x1 + x2) / 2, y - 5, t);
  const quotaV = (x, y1, y2, t) => '<path class="q" d="M' + x + ' ' + y1 + 'V' + y2 + 'M' + (x - 4) + ' ' + y1 + 'h8M' + (x - 4) + ' ' + y2 + 'h8"/>' + T(x + 7, (y1 + y2) / 2 + 4, t, 'start');
  const disVite = v => svg(340, 150, '<path class="p" d="M8 40H40V76H62V140H8ZM154 40H122V76H100V140H154Z"/>' + quotaO(40, 122, 24, 'Ø' + fmt(v.lam)) + quotaO(62, 100, 118, 'Ø' + fmt(v.medio)) + quotaV(88, 40, 76, fmt(v.lamProf)) +
    (v.svas ? '<path class="p" d="M186 40H204L234 70V140H186ZM332 40H304L274 70V140H332Z"/>' + quotaO(204, 304, 24, 'Ø' + fmt(v.svas)) + quotaO(234, 274, 118, 'Ø' + fmt(v.medio)) + T(254, 58, '90°') : ''), 'Lamatura e svasatura');
  const disLinguetta = q => {
    const R = 52, cx = 110, cy = 92, k = R / (q.D / 2), b = q.b * k / 2, yS = cy - Math.sqrt(R * R - b * b), yF = cy - R + q.t1 * k;
    return svg(340, 160, '<path class="p" d="M' + (cx - b) + ' ' + yS + 'A' + R + ' ' + R + ' 0 1 0 ' + (cx + b) + ' ' + yS + 'V' + yF + 'H' + (cx - b) + 'Z"/>' + quotaO(cx - b, cx + b, 26, fmt(q.b)) + '<path class="g" d="M' + (cx + b) + ' ' + yF + 'H192M' + cx + ' ' + (cy + R) + 'H192"/>' + quotaV(184, yF, cy + R, fmt(q.albero, 2)) +
      '<path class="g" d="M' + cx + ' ' + (cy - R) + 'H262M' + (cx + b) + ' ' + yF + 'H262"/>' + quotaV(254, cy - R, yF, 't1 ' + fmt(q.t1)), 'Cava della linguetta');
  };
  const disAnello = q => {
    const f = q.foro, y0 = f ? 96 : 40, y1 = f ? 40 : 96, m0 = 120, m1 = 170;   // il pezzo sta sotto (albero) o sopra (foro)
    const p = f ? 'M20 16H300V74H' + m1 + 'V46H' + m0 + 'V74H20Z' : 'M20 120H300V56H' + m1 + 'V84H' + m0 + 'V56H20Z';
    return svg(340, 136, '<path class="p" d="' + p + '"/>' + quotaO(m0, m1, f ? 96 : 40, 'm ' + fmt(q.m)) + (f ? quotaV(200, 46, 74, fmt(q.prof, 2)) : quotaV(200, 56, 84, fmt(q.prof, 2))) + T(60, f ? 92 : 48, 'Ø' + fmt(q.d)) + T(145, f ? 40 : 100, 'Ø' + fmt(q.cava, 2)), 'Cava dell\'anello elastico');
  };
  const segno = x => (x > 0 ? '+' : '') + fmt(x, 3);
  const limiti = (q, sc) => { const t = O.tolleranza(q, sc); return t.errore ? '' : fmt(t.min, 3) + ' … ' + fmt(t.max, 3); };

  /** Campo del diametro sopra una tabella: scrive in S[id] e ridisegna. */
  const campo = (S, id, et, fn) => {
    const c = el('input', { type: 'text', inputmode: 'decimal', id: 'f-' + id, value: S[id], 'aria-label': et, autocomplete: 'off' });
    c.addEventListener('input', () => { S[id] = c.value; A.salva(); fn(); }); return el('div', {}, [el('div', { class: 'sez', testo: et }), el('div', { class: 'ctrl', style: 'margin-bottom:12px' }, [c])]);
  };
  const mostra = (box, r, dis, righe, nota) => {
    box.innerHTML = '';
    if (!r) { box.appendChild(A.info('Scrivi il diametro.')); return; }
    if (r.errore) { box.appendChild(el('p', { class: 'errore', testo: r.errore })); return; }
    box.append(el('div', { class: 'pannello', html: dis(r) }), A.griglia(righe(r))); if (nota) box.appendChild(A.info(nota));
  };
  A.tabNorme = {
    viti(S, corpo) {
      if (!O.sedeVite(Number(S.vite))) S.vite = 8;
      const chips = el('div', { class: 'chips fam' }), box = el('div', { id: 'norma-vite' }), tab = el('div', { style: 'margin-top:12px' });
      const disegna = () => {
        chips.querySelectorAll('.chip').forEach(b => b.classList.toggle('attiva', Number(b.dataset.id) === Number(S.vite)));
        const v = O.sedeVite(Number(S.vite)), p = O.FILETTI_GROSSI.find(f => f[0] === v.d);
        mostra(box, v, disVite, () => [['Foro passante', fmt(v.medio), 'mm'], ['Stretto … largo', fmt(v.fine) + ' … ' + fmt(v.largo), 'mm'], ['Lamatura', 'Ø' + fmt(v.lam), 'prof. ' + fmt(v.lamProf)], ['Testa cilindrica', 'Ø' + fmt(v.testa), 'alta ' + fmt(v.altezza)],
          v.svas ? ['Svasatura 90°', 'Ø' + fmt(v.svas), 'prof. ' + fmt(v.svasProf, 2)] : null, p ? ['Preforo del maschio', fmt(v.d - p[1], 2), 'mm'] : null].filter(Boolean),
        'Lamatura per viti a testa cilindrica con esagono incassato, senza rondella. La svasatura è il diametro teorico: con quella la testa resta a filo o appena sotto.');
        tab.innerHTML = tabella(['Vite', 'Stretto', 'Medio', 'Largo', 'Lamatura Ø', 'Prof.', 'Svasatura Ø'], O.SEDI_VITI.map(x => ['M' + x.d, cella(x.fine), cella(x.medio), cella(x.largo), cella(x.lam), cella(x.lamProf), cella(x.svas)]), O.SEDI_VITI.indexOf(v));
      };
      O.SEDI_VITI.forEach(v => chips.appendChild(el('button', { class: 'chip', 'data-id': v.d, testo: 'M' + v.d, onclick: () => { S.vite = v.d; A.salva(); disegna(); } })));
      corpo.append(chips, box, tab); disegna();
    },
    linguette(S, corpo) {
      if (typeof S.albero !== 'string') S.albero = '25';
      const box = el('div', { id: 'norma-linguetta' }), tab = el('div', { style: 'margin-top:12px' });
      const disegna = () => {
        const q = O.linguetta(O.num(S.albero));
        mostra(box, q, disLinguetta, () => [['Linguetta', q.b + ' x ' + q.h, 'mm'], ['Cava nell\'albero t1', fmt(q.t1), '+' + fmt(q.toll) + ' / 0'], ['Cava nel mozzo t2', fmt(q.t2), '+' + fmt(q.toll) + ' / 0'],
          ['Dal fondo cava al lato opposto', fmt(q.albero, 2), '0 / -' + fmt(q.toll)], ['Nel mozzo, foro più cava', fmt(q.mozzo, 2), '+' + fmt(q.toll) + ' / 0'], ['Scendi dopo il segno', fmt(q.dalSegno, 2), 'mm'],
          ['Larghezza albero N9', limiti(q.b, 'N9'), 'mm'], ['Larghezza mozzo JS9', limiti(q.b, 'JS9'), 'mm'], ['Bloccata P9', limiti(q.b, 'P9'), 'mm']],
        'Scendi dopo il segno: scendi piano finché la fresa segna tutta la larghezza della cava, azzera e scendi di questa quota. Vale per la fresa larga come la cava, centrata sull\'albero.');
        tab.innerHTML = tabella(['Albero', 'b x h', 't1 albero', 't2 mozzo', 'Toll.'], O.LINGUETTE.map((x, i) => [(i ? 'oltre ' : 'da ') + x.da + ' a ' + x.fino, x.b + ' x ' + x.h, cella(x.t1), cella(x.t2), '+' + fmt(x.toll)]), q && !q.errore ? O.LINGUETTE.findIndex(x => x.fino === q.fino) : -1);
      };
      corpo.append(campo(S, 'albero', 'Diametro dell\'albero', disegna), box, tab); disegna();
    },
    anelli(S, corpo) {
      if (S.anelloTipo !== 'foro') S.anelloTipo = 'albero'; if (typeof S.anelloD !== 'string') S.anelloD = '30';
      const chips = el('div', { class: 'chips' }), box = el('div', { id: 'norma-anello' }), tab = el('div', { style: 'margin-top:12px' });
      const disegna = () => {
        chips.querySelectorAll('.chip').forEach(b => b.classList.toggle('attiva', b.dataset.id === S.anelloTipo));
        const q = O.anello(S.anelloTipo, O.num(S.anelloD)), L = O.ANELLI[S.anelloTipo];
        mostra(box, q, disAnello, () => [['Diametro della cava', fmt(q.cava, 2), q.foro ? '+' + fmt(q.toll) + ' / 0' : '0 / -' + fmt(q.toll)], ['Larghezza della cava', fmt(q.m, 2), '+' + fmt(0.14) + ' / 0'], ['Profondità sul raggio', fmt(q.prof, 2), 'mm'], ['Spessore dell\'anello', fmt(q.s, 2), 'mm']],
          'Anelli di tipo normale. Il fianco che porta il carico deve essere a spigolo vivo e perpendicolare all\'asse.');
        tab.innerHTML = tabella([q && q.foro || S.anelloTipo === 'foro' ? 'Foro' : 'Albero', 'Cava Ø', 'Larga m', 'Anello', 'Toll. Ø'], L.map(x => [fmt(x.d), cella(x.cava), cella(x.m), cella(x.s), (x.foro ? '+' : '-') + fmt(x.toll, 3)]), q && !q.errore ? L.indexOf(q) : -1);
      };
      [['albero', 'Su albero'], ['foro', 'In un foro']].forEach(([k, t]) => chips.appendChild(el('button', { class: 'chip', 'data-id': k, testo: t, onclick: () => { S.anelloTipo = k; A.salva(); disegna(); } })));
      corpo.append(chips, campo(S, 'anelloD', 'Diametro dell\'albero o del foro', disegna), box, tab); disegna();
    }
  };

  // ----- calcolatori -----
  const SERIE = [['87', '87 pezzi'], ['112', '112 pezzi'], ['47', '47 pezzi'], ['46', '46 pezzi']];
  const somma = r => r.blocchi.map(x => fmt(x, 4)).join(' + ');
  A.CALC.push({
    id: 'blocchetti', t: 'Blocchetti pianparalleli',
    campi: [{ id: 'h', et: 'Altezza da comporre', u: 'mm', v: 38.268 }, { id: 'serie', et: 'Cassetta', tipo: 'scelta', scelte: SERIE, v: '87' }],
    calc(v, g) {
      const r = O.blocchetti(v.h, g.serie || '87'); if (!r || r.errore) return r;
      return { gauge: ['Blocchetti', String(r.blocchi.length), fmt(r.somma, 4) + ' mm'], html: '<table class="dati">' + r.blocchi.map((b, i) => '<tr><td>' + (i + 1) + '</td><td><b>' + fmt(b, 4) + '</b> mm</td></tr>').join('') + '</table>', avviso: r.resto ? 'Con questa cassetta l\'altezza si arrotonda: mancano ' + segno(r.resto) + ' mm.' : '' };
    },
    nota: 'Meno blocchetti ci sono, meno si sbaglia. Pulisci le facce, falli aderire ruotandoli e lasciali stare qualche minuto prima di misurare.'
  }, {
    id: 'posizione', t: 'Posizione vera di un foro',
    campi: [{ id: 'xt', et: 'X del disegno', u: 'mm', v: 50 }, { id: 'yt', et: 'Y del disegno', u: 'mm', v: 30 }, { id: 'xm', et: 'X misurata', u: 'mm', v: 50.03 }, { id: 'ym', et: 'Y misurata', u: 'mm', v: 29.96 }, { id: 'toll', et: 'Tolleranza di posizione Ø', u: 'mm', v: 0.1 },
      { id: 'mmc', et: 'Massimo materiale', tipo: 'scelta', scelte: [['', 'No'], ['foro', 'Sì, è un foro'], ['perno', 'Sì, è un perno']], v: '' },
      { id: 'lim', et: 'Diametro limite del disegno', sub: 'minimo del foro, massimo del perno', u: 'mm', v: '', se: v => !!v.mmc }, { id: 'mis', et: 'Diametro misurato', u: 'mm', v: '', se: v => !!v.mmc }],
    calc(v, g) {
      const r = O.posizioneVera(v.xm - v.xt, v.ym - v.yt, v.toll, g.mmc ? { perno: g.mmc === 'perno', limite: v.lim, misurato: v.mis } : null); if (!r || r.errore) return r;
      return { gauge: ['Errore di posizione Ø', fmt(r.valore, 3), 'mm'], ris: [r.buono === null ? null : ['Risultato', r.buono ? 'Buono' : 'Fuori tolleranza', ''], r.zona > 0 ? ['Zona ammessa Ø', fmt(r.zona, 3), 'mm'] : null, r.premio > 0 ? ['Premio del massimo materiale', '+' + fmt(r.premio, 3), 'mm'] : null, r.buono === null ? null : [r.buono ? 'Margine che resta' : 'Troppo di', fmt(Math.abs(r.resta), 3), 'mm'],
        ['Sposta X di', segno(v.xt - v.xm), 'mm'], ['Sposta Y di', segno(v.yt - v.ym), 'mm']] };
    },
    nota: 'L\'errore di posizione è due volte la distanza tra il centro vero e quello del disegno. Sposta X e Y: di quanto correggere le quote del foro nel programma.'
  }, {
    id: 'emulsione', t: 'Emulsione del refrigerante',
    campi: [{ id: 'lettura', et: 'Lettura del rifrattometro', u: '°Bx', v: 5 }, { id: 'fattore', et: 'Fattore del prodotto', sub: 'dalla scheda dell\'olio', v: 1 }, { id: 'voluta', et: 'Concentrazione voluta', u: '%', v: 7 },
      { id: 'litri', et: 'Litri nella vasca ora', u: 'l', v: 100 }, { id: 'pieno', et: 'Litri a vasca piena', sub: 'vuoto = non rabbocchi', u: 'l', v: 150 }],
    calc(v) {
      const r = O.emulsione(v); if (!r || r.errore) return r;
      return { gauge: ['Concentrazione', fmt(r.conc, 1), '%'], ris: [r.stato ? ['Stato', r.stato === 'buona' ? 'Buona' : r.stato === 'bassa' ? 'Troppo magra' : 'Troppo grassa', ''] : null, r.olio >= 0 ? ['Olio da aggiungere', fmt(r.olio, 1), 'l'] : null, r.acqua >= 0 ? ['Acqua da aggiungere', fmt(r.acqua, 1), 'l'] : null, r.miscela >= 0 ? ['Rabbocco al', fmt(r.miscela, 1), '%'] : null, r.finale >= 0 ? ['Concentrazione finale', fmt(r.finale, 1), '%'] : null],
        avviso: r.miscela >= 0 && Math.abs(r.finale - v.voluta) > 0.05 ? 'Con questo rabbocco non si arriva alla concentrazione voluta: togli un po\' di emulsione e ripeti il conto.' : '' };
    },
    nota: 'Prepara il rabbocco a parte: prima l\'acqua, poi l\'olio versato piano mescolando, mai il contrario. Sotto il 4-5% arrivano ruggine e batteri; vale sempre la scheda del prodotto.'
  }, {
    id: 'sporgenza', t: 'Sporgenza e flessione dell\'utensile',
    campi: [{ id: 'tipo', et: 'Utensile', tipo: 'scelta', scelte: [['barra', 'Bareno o barra da tornio'], ['fresa', 'Fresa a codolo']], v: 'barra' }, { id: 'gambo', et: 'Gambo', tipo: 'scelta', scelte: Object.keys(O.GAMBI).map(k => [k, O.GAMBI[k].t]), v: 'acciaio' }, selMat(),
      { id: 'd', et: 'Diametro del gambo', u: 'mm', v: 16 }, { id: 'L', et: 'Sporgenza', u: 'mm', v: 60 }, { id: 'kc', et: 'Forza specifica di taglio kc', u: 'N/mm²', v: 2000 }, { id: 'ap', et: 'Profondità di passata', u: 'mm', v: 1 },
      { id: 'f', et: 'Avanzamento', u: 'mm/giro', v: 0.15, se: v => v.tipo !== 'fresa' }, { id: 'ae', et: 'Larghezza di passata', u: 'mm', v: 2, se: v => v.tipo === 'fresa' }, { id: 'fz', et: 'Avanzamento al dente', u: 'mm', v: 0.05, se: v => v.tipo === 'fresa' }, { id: 'z', et: 'Taglienti', u: 'z', v: 3, se: v => v.tipo === 'fresa' }],
    mat: m => ({ kc: O.kcMateriale(m) }),
    calc(v, g) {
      const fresa = g.tipo === 'fresa', F = fresa ? v.kc * v.ap * v.ae * v.fz * v.z / (Math.PI * v.d) : v.kc * v.ap * v.f, r = O.sporgenza(v.d, v.L, F, g.gambo || 'acciaio'); if (!r) return null;
      if (fresa && v.ae > v.d) return { errore: 'La passata è più larga della fresa.' };
      return { gauge: ['Flessione in punta', fmt(r.flessione, r.flessione < 0.1 ? 3 : 2), 'mm'], ris: [['Sporgenza', fmt(r.rapporto, 1), 'x Ø'], ['Consigliata fino a', fmt(r.max, 0), 'mm'], ['Forza di taglio', fmt(F, 0), 'N'], ['Accorciando del 20%', fmt(r.meno20, r.meno20 < 0.1 ? 3 : 2), 'mm']],
        avviso: v.L > r.max + 1e-9 ? 'Sporge troppo per questo gambo: aspettati vibrazioni e cono. Accorcia, usa un gambo più grosso o più rigido, oppure togli meno.' : '' };
    },
    nota: 'Stima con la forza media di taglio e il gambo tondo tutto pieno. La sporgenza conta al cubo e il diametro alla quarta: accorciare poco aiuta molto.'
  });
  function selMat() { return { id: 'mat', et: 'Materiale', tipo: 'scelta', scelte: () => A.sceltaMateriali('— scegli —') }; }
  /** Riga dei blocchetti per la barra seno. */
  A.rigaBlocchetti = (h, serie) => { const r = O.blocchetti(h, serie || '87'); return r && !r.errore ? somma(r) : ''; };
  A.SERIE_BLOCCHETTI = SERIE;
})();
