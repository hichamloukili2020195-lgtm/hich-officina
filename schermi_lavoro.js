// ===== Hich-Officina: il lavoro guidato in 4 passi (grezzo, forma, lavorazioni, programma) =====
// Un percorso solo per fresa e tornio. La forma si scrive a quote con il tastierino dell'app; il disegno si aggiorna
// mentre scrivi; le lavorazioni si propongono da sole; alla fine programma, tempo, utensili e simulazione.
(function () {
  'use strict';
  const A = window.App, O = A.O, el = A.el, fmt = A.fmt;
  const col = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#888';
  const num = v => { if (v === '' || v === null || v === undefined) return NaN; return Number(String(v).replace(',', '.')); };
  const r1 = x => Math.round(x * 10) / 10;
  const PASSI = [['grezzo', 'Grezzo'], ['forma', 'Forma'], ['lav', 'Lavorazioni'], ['prog', 'Programma']];
  const svg = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  const IC = {
    cil: '<path d="M3 15h18"/><path d="M3 9h18" opacity=".35"/>', cono: '<path d="M4 16l16-6"/>', arco: '<path d="M4 18c2-9 7-12 16-12"/>',
    tasca: '<rect x="4" y="6" width="16" height="12" rx="2"/><rect x="8" y="9" width="8" height="6" rx="1"/>', tascaTonda: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/>',
    foro: '<circle cx="12" cy="12" r="4"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/>', foriCerchio: '<circle cx="12" cy="12" r="8" stroke-dasharray="2 3"/><circle cx="12" cy="4" r="1.6"/><circle cx="20" cy="12" r="1.6"/><circle cx="12" cy="20" r="1.6"/><circle cx="4" cy="12" r="1.6"/>',
    foriGriglia: '<circle cx="7" cy="7" r="1.8"/><circle cx="17" cy="7" r="1.8"/><circle cx="7" cy="17" r="1.8"/><circle cx="17" cy="17" r="1.8"/>', asola: '<rect x="3" y="9" width="18" height="6" rx="3"/>',
    profilo: '<path d="M4 18V8l6-4h10v14z"/>', fresa: '<path d="M4 18h16v3H4z"/><path d="M10 3h4v9h-4z"/><path d="M10 12l2 4 2-4"/>', tornio: '<path d="M3 9h5v6H3zM8 10h7v4H8zM15 11h4v2h-4zM19 12h2"/>',
    su: '<path d="M6 15l6-6 6 6"/>', giu: '<path d="M6 9l6 6 6-6"/>', piu: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>'
  };
  const FORME = [['tasca', 'Tasca', 'Rettangolare, con raggio agli angoli'], ['tascaTonda', 'Tasca tonda', 'Fresata a elica'], ['foro', 'Foro', 'Liscio, filettato o alesato'],
    ['foriCerchio', 'Fori a cerchio', 'Su una circonferenza'], ['foriGriglia', 'Fori a griglia', 'File e colonne'], ['asola', 'Asola', 'Tra due centri'], ['profilo', 'Profilo', 'A punti, contorno o tasca']];
  const NOMI_FORMA = Object.fromEntries(FORME.map(f => [f[0], f[1]]));
  const MASCHI = [[3, .5], [4, .7], [5, .8], [6, 1], [8, 1.25], [10, 1.5], [12, 1.75], [16, 2], [20, 2.5]];

  /**
   * Scelta del filetto per gruppi (metrico grosso, fine, gas, NPT, UNC, UNF...): prima il gruppo, poi la misura.
   * o: il tratto con d (o di), fil, filFam, filNome. opz: {id, d (diametro attuale), cambia(F | null)} con F = {fam, nome, d, p}.
   * Le misure piu vicine al diametro sono a portata di dito; le altre stanno in "Tutte le misure".
   */
  const gruppiAperti = {};
  A.sceltaFiletto = (o, opz) => {
    const id = opz.id, box = el('div', { class: 'fil-scelta', id });
    const d = Number(opz.d) || 0;
    const ridisegna = () => {
      box.innerHTML = '';
      const grp = gruppiAperti[id] !== undefined ? gruppiAperti[id] : O.gruppoFiletto(o);
      const chip = (t, on, fn, cid, tit) => el('button', { class: 'chip' + (on ? ' attiva' : ''), type: 'button', id: cid, testo: t, title: tit || t, onclick: fn });
      box.appendChild(el('div', { class: 'lav-et', testo: 'Filetto' + (Number(o.fil) > 0 ? ': ' + (o.filNome || 'M' + fmt(Number(o.d !== undefined ? o.d : o.di)) + 'x' + fmt(Number(o.fil))) : '') }));
      box.appendChild(el('div', { class: 'chips lav-chips fil-gruppi', role: 'group', 'aria-label': 'Gruppo del filetto' }, [chip('No', !grp, () => { gruppiAperti[id] = ''; opz.cambia(null); }, id + '-no')]
        .concat(O.GRUPPI_FILETTO.map(([k, t]) => chip(t, grp === k, () => { gruppiAperti[id] = k; ridisegna(); }, id + '-g-' + k)))));
      if (!grp) return;
      const G = O.filettiGruppo(grp, d, 8);
      const scelto = r => Number(o.fil) > 0 && Math.abs(r.p - Number(o.fil)) < 1e-9 && Math.abs(r.d - Number(o.d !== undefined ? o.d : o.di)) < 0.01;
      const usa = r => { delete gruppiAperti[id]; opz.cambia({ fam: grp, nome: r.nome, d: r.d, p: r.p }); };
      box.appendChild(el('div', { class: 'chips lav-chips fil-misure', role: 'group', 'aria-label': 'Misura del filetto' }, G.vicine.map((r, i) => chip(r.nome, scelto(r), () => usa(r), id + '-m-' + i, r.nome + ' · Ø' + fmt(r.d, 3) + ' · passo ' + fmt(r.p, 3)))));
      const tutte = el('select', { id: id + '-tutte', 'aria-label': 'Tutte le misure del gruppo' }, [el('option', { value: '', testo: 'Tutte le misure (' + G.righe.length + ')…' })].concat(G.righe.map((r, i) => el('option', { value: String(i), testo: r.nome + ' · Ø' + fmt(r.d, 3) + ' · passo ' + fmt(r.p, 3) }))));
      tutte.addEventListener('change', () => { const r = G.righe[Number(tutte.value)]; if (tutte.value !== '' && r) usa(r); });
      box.appendChild(el('div', { class: 'ctrl' }, [tutte]));
      if (d > 0 && G.vicine.length && !G.vicine.some(r => Math.abs(r.d - d) < 0.6)) box.appendChild(el('p', { class: 'leggenda', testo: 'Nessuna misura del gruppo vale Ø' + fmt(d, 2) + ': scegliendone una il diametro del tratto cambia.' }));
    };
    ridisegna();
    return box;
  };

  function nuovaForma(tipo, g) {
    const cx = (num(g.lx) || 100) / 2, cy = (num(g.ly) || 60) / 2;
    if (tipo === 'tasca') return { tipo, cx, cy, lx: Math.round(cx * 0.6), ly: Math.round(cy * 0.6), r: 5, prof: 5 };
    if (tipo === 'tascaTonda') return { tipo, cx, cy, dt: Math.round(Math.min(cx, cy)), prof: 5 };
    if (tipo === 'foro') return { tipo, x: 10, y: 10, d: 8, foro: 'maschio', passo: 1.25, passante: true };
    if (tipo === 'foriCerchio') return { tipo, cx, cy, dc: Math.round(Math.min(cx, cy) * 1.6), n: 6, a0: 0, d: 6.6, foro: 'foro', passante: true };
    if (tipo === 'foriGriglia') return { tipo, x0: 10, y0: 10, nx: 2, ny: 2, px: Math.max(10, 2 * cx - 20), py: Math.max(10, 2 * cy - 20), d: 8.5, foro: 'foro', passante: true };
    if (tipo === 'asola') return { tipo, x1: cx - 15, y1: cy, x2: cx + 15, y2: cy, w: 10, prof: 5 };
    return { tipo: 'profilo', chiuso: true, lav: 'contorno', lato: 'esterno', prof: 5, punti: [{ x: 10, y: 10 }, { x: 50, y: 10 }, { x: 50, y: 40 }, { x: 10, y: 40 }] };
  }

  A.lavoroComune = { col, num, r1, PASSI, svg, IC, FORME, NOMI_FORMA, MASCHI, nuovaForma };   // per lavoro_disegno.js e lavoro_passi.js
  A.schermi.lavoro = {
    titolo: 'Disegna e lavora',
    render(m) {
      const S = A.sezione('lavoro');
      if (S.modo !== 'tornio') S.modo = 'fresa';
      S.usato = true;
      S.passo = Math.max(0, Math.min(3, Number(S.passo) || 0));
      if (S.mat === undefined) S.mat = '4';
      S.fresa = S.fresa || { grezzo: { lx: 100, ly: 60, lz: 20, sovraZ: 1, contorna: false }, forme: [nuovaForma('tasca', { lx: 100, ly: 60 }), Object.assign(nuovaForma('foriGriglia', { lx: 100, ly: 60 }))], scelte: {} };
      S.tornio = S.tornio || { grezzo: { dg: 40, lg: 80 }, tratti: [{ tipo: 'cil', d: 20, l: 25, fil: 2.5, gola: 4, spigolo: 'C1' }, { tipo: 'cil', d: 30, l: 20, toll: 'h6', spigolo: 'C0.5' }], troncatura: true, smussoTesta: 'C0.5', scelte: {} };
      const L = () => S[S.modo];
      let scelta = typeof S.aperta === 'number' ? S.aperta : null;   // forma o tratto aperto
      let prop = null;

      // ----- struttura: passi in alto, disegno, contenuto, barra in basso -----
      const passi = el('ol', { class: 'lav-passi', 'aria-label': 'Passi del lavoro' });
      const tela = el('canvas', { class: 'lav-tela', 'aria-label': 'Disegno del pezzo: tocca una forma per correggerla' });
      const corpo = el('div', { class: 'lav-corpo' });
      const indietro = el('button', { class: 'pul sec', id: 'lav-indietro', testo: 'Indietro', onclick: () => vaiPasso(S.passo - 1) });
      const avanti = el('button', { class: 'pul', id: 'lav-avanti', testo: 'Avanti', onclick: () => vaiPasso(S.passo + 1) });
      const barra = el('div', { class: 'lav-barra' }, [indietro, avanti]);
      const radiceLav = el('div', { class: 'lav-radice' });
      const bPieno = el('button', { class: 'chip', id: 'lav-pieno', type: 'button', testo: 'Schermo intero', onclick: () => { const on = A.schermoPieno(radiceLav, () => disegna()); bPieno.textContent = on ? 'Esci' : 'Schermo intero'; bRuota.hidden = !on; } });
      const bRuota = el('button', { class: 'chip', id: 'lav-ruota', type: 'button', testo: 'Ruota', hidden: true, onclick: () => { const o = A.ruotaSchermo(() => disegna()); bRuota.textContent = o === 'libero' ? 'Ruota' : o === 'orizzontale' ? 'Orizzontale' : 'Verticale'; } });
      const barraDis = el('div', { class: 'chips lav-barra-dis', hidden: true }, [bPieno, bRuota]);
      const disegnoBox = el('div', { class: 'lav-disegno' }, [tela, barraDis]);
      radiceLav.append(el('div', { class: 'lav-grid' }, [disegnoBox, corpo]));
      m.append(passi, radiceLav, barra);
      document.body.classList.add('con-lav-barra');
      PASSI.forEach(([id, t], i) => passi.appendChild(el('li', {}, [el('button', { 'data-passo': i, 'aria-label': 'Passo ' + (i + 1) + ': ' + t, onclick: () => vaiPasso(i) }, [el('span', { class: 'n', testo: String(i + 1) }), el('span', { class: 't', testo: t })])])));
      const vaiPasso = i => {
        if (i < 0 || i > 3) return;
        if (i >= 2) { prop = calcolaProposta(); if (prop.errore) { S.passo = 1; A.salva(); tutto(); A.avviso(prop.errore); return; } }
        S.passo = i; A.salva(); A.chiudiTastierino(); tutto(); window.scrollTo(0, 0);
      };
      const ctx = () => { const I = A.imp(); return { mat: A.materiale(S.mat || 0), tab: A.tabellaUt ? A.tabellaUt() : [], nmax: S.modo === 'tornio' ? I.nmaxTornio : I.nmaxFresa, zSic: I.zSic, zR: I.zR, refrig: I.refrig, g43: I.g43, codLimite: I.codLimite, codFiletto: I.codFiletto, metodo: S.modo === 'tornio' && L().metodo === 'ciclo' ? 'ciclo' : 'passate' }; };
      const calcolaProposta = () => O.proponiLavoro(Object.assign({ modo: S.modo }, L()), ctx());

      // stato comune ai pezzi del lavoro guidato (lavoro_disegno.js, lavoro_passi.js): scelta e prop cambiano, gli altri no
      const K = {
        S, L, corpo, tela, calcolaProposta,
        get scelta() { return scelta; }, set scelta(v) { scelta = v; },
        get prop() { return prop; }, set prop(v) { prop = v; },
        tutto: () => tutto(), disegna: () => disegna(),
        interruttore: (...a) => interruttore(...a), chips: (...a) => chips(...a)
      };
      const { disegna, zone } = A.lavoroDisegno(K);

      // ----- passo 1: grezzo e materiale -----
      const passoGrezzo = () => {
        corpo.appendChild(el('div', { class: 'lav-scelta', role: 'radiogroup', 'aria-label': 'Macchina' }, [['fresa', 'Fresa', 'Piastre: tasche, fori, asole'], ['tornio', 'Tornio', 'Alberi: diametri, coni, filetti']].map(([id, t, s]) =>
          el('button', { class: 'lav-macchina' + (S.modo === id ? ' attiva' : ''), role: 'radio', 'aria-checked': S.modo === id ? 'true' : 'false', 'data-modo': id, onclick: () => { S.modo = id; scelta = null; S.aperta = null; A.salva(); tutto(); } }, [el('span', { class: 'ic', html: svg(IC[id]) }), el('b', { testo: t }), el('small', { testo: s })]))));
        corpo.appendChild(el('button', { class: 'lav-foto', id: 'lav-da-foto', onclick: () => A.vai('dalDisegno') }, [el('span', { class: 'ic', html: A.icona('fotocamera') }), el('span', { class: 't' }, [el('b', { testo: 'Parti da una foto del disegno' }), el('small', { testo: 'Le quote lette, controllate da te, diventano il pezzo' })])]));
        corpo.appendChild(el('div', { class: 'sez', testo: 'Materiale' }));
        const mats = A.sceltaMateriali();
        const usati = mats.slice(0, 6);
        const tess = el('div', { class: 'lav-mat' }, usati.map(([v, t]) => el('button', { class: 'chip' + (String(S.mat) === String(v) ? ' attiva' : ''), testo: t, onclick: () => { S.mat = v; A.salva(); tutto(); } })));
        const altri = el('select', { 'aria-label': 'Altri materiali', id: 'lav-mat' }, mats.map(([v, t]) => el('option', { value: v, testo: t })));
        altri.value = String(S.mat); altri.addEventListener('change', () => { S.mat = altri.value; A.salva(); tutto(); });
        corpo.append(tess, el('div', { class: 'ctrl' }, [altri]));
        const mt = A.materiale(S.mat || 0);
        if (S.modo === 'tornio' && mt && !(mt.lvc > 0)) corpo.appendChild(A.info('Questo materiale non ha i dati di tornitura: scegline un altro o completalo in Materiali.', 'avviso'));
        corpo.appendChild(el('div', { class: 'sez', testo: S.modo === 'tornio' ? 'Barra' : 'Pezzo finito' }));
        const g = L().grezzo, box = el('div', { class: 'lav-campi' });
        const agg = (k, fine) => { A.salva(); disegna(); if (fine) tutto(); };
        if (S.modo === 'tornio') box.append(A.campoNum(g, 'dg', 'Diametro della barra', 'mm', agg), A.campoNum(g, 'lg', 'Lunghezza fuori dal mandrino', 'mm', agg));
        else {
          box.append(A.campoNum(g, 'lx', 'Lunghezza X', 'mm', agg), A.campoNum(g, 'ly', 'Larghezza Y', 'mm', agg), A.campoNum(g, 'lz', 'Spessore', 'mm', agg), A.campoNum(g, 'sovraZ', 'Da spianare sopra', 'mm', agg));
          box.appendChild(interruttore('Contorna il pezzo (taglio esterno)', !!g.contorna, v => { g.contorna = v; A.salva(); tutto(); }, 'lav-contorna'));
        }
        corpo.appendChild(box);
        corpo.appendChild(el('p', { class: 'leggenda', testo: S.modo === 'tornio' ? 'Z0 sulla faccia di testa, X in diametro.' : 'Origine nello spigolo in basso a sinistra, Z0 sulla faccia finita.' }));
        // modelli pronti
        corpo.appendChild(el('div', { class: 'sez', testo: 'Parti da un modello' }));
        corpo.appendChild(el('div', { class: 'lav-modelli' }, O.MODELLI_LAVORO.filter(x => x.modo === S.modo).map(x => el('button', { class: 'lav-modello', 'data-modello': x.id, onclick: async () => {
          const pieno = S.modo === 'tornio' ? L().tratti.length : L().forme.length;
          if (pieno && !(await A.conferma('Usare il modello?', 'Il disegno di adesso viene sostituito da "' + x.nome + '". Puoi salvarlo prima con un nome.', 'Usa il modello'))) return;
          S[S.modo] = x.dati(); scelta = null; S.aperta = null; S.passo = 1; A.salva(); tutto(); A.avviso('Modello "' + x.nome + '": correggi le quote');
        } }, [el('b', { testo: x.nome }), el('small', { testo: x.descr })]))));
        // lavori salvati
        corpo.appendChild(el('div', { class: 'sez', testo: 'Lavori salvati' }));
        const salvati = A.mem.lavori = A.mem.lavori || [];
        corpo.appendChild(el('button', { class: 'pul sec', id: 'lav-salva', html: A.icona('salva') + 'Salva questo lavoro con un nome', onclick: async () => {
          const nome = await A.chiedi('Nome del lavoro', { nota: 'Per esempio il codice del disegno.' });
          if (nome === null || !String(nome).trim()) return;
          salvati.unshift({ id: 'l' + Date.now(), nome: String(nome).trim(), data: new Date().toISOString().slice(0, 10), stato: JSON.parse(JSON.stringify({ modo: S.modo, mat: S.mat, fresa: S.fresa, tornio: S.tornio })) });
          A.salva(); tutto(); A.avviso('Lavoro salvato');
        } }));
        if (!salvati.length) corpo.appendChild(el('p', { class: 'leggenda', testo: 'Nessun lavoro salvato: salva il primo e lo ritrovi qui.' }));
        salvati.forEach(w => corpo.appendChild(el('div', { class: 'lav-salvato', 'data-lavoro': w.id }, [
          el('div', { class: 't' }, [el('b', { testo: A.scritto(w.nome) }), el('small', { testo: (w.stato.modo === 'tornio' ? 'Tornio' : 'Fresa') + ' · ' + w.data })]),
          el('button', { class: 'pul sec', testo: 'Apri', 'aria-label': 'Apri ' + A.scritto(w.nome), onclick: () => { const st = JSON.parse(JSON.stringify(w.stato)); S.modo = st.modo; S.mat = st.mat; S.fresa = st.fresa; S.tornio = st.tornio; scelta = null; S.aperta = null; S.passo = 1; A.salva(); tutto(); } }),
          el('button', { class: 'icona-pul', 'aria-label': 'Duplica ' + A.scritto(w.nome), html: A.icona('copia'), onclick: () => { salvati.unshift({ id: 'l' + Date.now(), nome: A.trad(A.scritto(w.nome) + ' (copia)'), data: new Date().toISOString().slice(0, 10), stato: JSON.parse(JSON.stringify(w.stato)) }); A.salva(); tutto(); } }),
          el('button', { class: 'icona-pul', 'aria-label': 'Elimina ' + A.scritto(w.nome), html: A.icona('cestino'), onclick: async () => { if (!(await A.conferma('Eliminare il lavoro?', '"' + A.scritto(w.nome) + '" viene tolto dall\'elenco.', 'Elimina', true))) return; A.eliminaVoce('lavori', w, 'Lavoro eliminato'); tutto(); } })])));
      };
      const interruttore = (testo, on, cambia, id) => el('button', { class: 'lav-int' + (on ? ' on' : ''), role: 'switch', 'aria-checked': on ? 'true' : 'false', id, onclick: () => cambia(!on) }, [el('span', { class: 't', testo }), el('span', { class: 'sw', 'aria-hidden': 'true' })]);
      const chips = (valori, attuale, cambia, etichetta) => el('div', { class: 'chips lav-chips', role: 'group', 'aria-label': etichetta }, valori.map(([v, t]) => el('button', { class: 'chip' + (String(attuale) === String(v) ? ' attiva' : ''), testo: t, onclick: () => cambia(v) })));

      const { passoFormaTornio, passoFormaFresa, passoLavorazioni, passoProgramma, lista } = A.lavoroPassi(K);

      // ----- insieme -----
      const tutto = () => {
        passi.querySelectorAll('button').forEach((b, i) => { b.classList.toggle('attivo', i === S.passo); b.classList.toggle('fatto', i < S.passo); if (i === S.passo) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
        corpo.innerHTML = '';
        corpo.appendChild(el('h2', { class: 'lav-titolo', testo: ['Grezzo e materiale', S.modo === 'tornio' ? 'Il pezzo, dalla testa al mandrino' : 'Tasche, fori e profili', 'Lavorazioni', 'Programma pronto'][S.passo] }));
        if (S.passo === 0) passoGrezzo();
        else if (S.passo === 1) { if (S.daDisegno) corpo.appendChild(el('div', { class: 'info avviso', id: 'lav-dal-disegno' }, [el('div', { html: A.icona('avviso') }), el('div', {}, [el('b', { testo: 'Pezzo preso dal disegno. ' }), document.createTextNode('Ricontrolla le quote con il disegno in mano, poi Avanti. '), el('button', { class: 'pul sec', style: 'padding:6px 10px;margin-top:6px', testo: 'Ho controllato', onclick: () => { S.daDisegno = false; A.salva(); tutto(); } })])])); if (S.modo === 'tornio') passoFormaTornio(); else passoFormaFresa(); if (S.ultimoTolto && S.ultimoTolto.modo === S.modo) corpo.appendChild(el('button', { class: 'pul sec', id: 'lav-ripristina', testo: 'Ripristina l\'ultimo eliminato', onclick: () => { const a = lista(S.ultimoTolto.lato); a.splice(Math.min(S.ultimoTolto.i, a.length), 0, S.ultimoTolto.x); S.ultimoTolto = null; A.salva(); tutto(); } })); }
        else if (S.passo === 2) passoLavorazioni();
        else passoProgramma();
        disegnoBox.hidden = S.passo >= 3;
        barraDis.hidden = S.passo !== 2;
        indietro.disabled = S.passo === 0;
        avanti.hidden = S.passo === 3;
        avanti.textContent = S.passo === 2 ? 'Crea il programma' : 'Avanti';
        requestAnimationFrame(disegna);
      };
      A.lavoroStato = { S, tutto, disegna, zone, vaiPasso, proposta: () => (prop = calcolaProposta()) };
      tutto();
    }
  };
  window.addEventListener('resize', () => { if (A.attuale && A.attuale() === 'lavoro' && A.lavoroStato) A.lavoroStato.disegna(); });
})();