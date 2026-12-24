// Lathely - cicli guidati, attrezzi dell'editor, torretta, ricerca, benvenuto
(function (radice) {
  'use strict';
  const L = radice.L, h = L.h, M = L.mem;
  const voce = (ico, t, su, s) => h('button.voce', { type: 'button', onclick: su }, L.ico(ico), h('b', t), s && h('small', s), L.ico('avanti'));

  /* ---------- cicli guidati ---------- */
  // o: {doc, metti(righe), codice()}
  L.cicliGuidati = function (o) {
    const f = L.foglio('Cicli guidati', h('div', h('p.nota', 'Scegli la lavorazione, scrivi le misure e le righe si compilano da sole.'), h('div.elenco', L.CICLI.map(c => h('button.voce.alta', { type: 'button', onclick: () => { f.chiudi(); apri(c); } }, h('span.fig-mini', { html: L.FIGURE[c.fig] }), h('div', h('b', c.nome), h('small', c.sotto)), L.ico('avanti'))))), { alto: true });
    function apri(c) {
      const v = L.valoriCiclo(c), g = o.doc && o.doc.grezzo; if (g) c.campi.forEach(k => { if ((k[0] === 'a' || k[0] === 'd' && c.id === 'faccia') && g.d >= 10) v[k[0]] = g.d; }); let con = true, sc = null;
      const cod = h('pre.codice'), nota = h('p.nota'), err = h('p.errore', { hidden: true, role: 'alert' }), giu = L.tasto('Inserisci', () => { const q = L.scriviCiclo(c, v, con); if (q.err) return; f2.chiudi(); o.metti(L.senzaDoppi(q.codice, o.codice()), q); }, { c: 'primo' });
      const fai = () => { const q = L.scriviCiclo(c, v, con); err.hidden = !q.err; err.textContent = q.err ? L.t(q.err) : ''; giu.disabled = !!q.err; cod.hidden = nota.hidden = !!q.err; if (q.err) return; cod.innerHTML = q.codice.split('\n').map(L.colora).join('\n'); nota.textContent = q.nota ? L.t(q.nota) : ''; if (sc) { sc.carica(q.tutto, { grezzo: q.grezzo, utensili: q.utensili }); sc.fine(); } };
      const campi = c.campi.map(k => k[4] ? h('div.camp', h('span', k[1]), h('select', { 'aria-label': k[1], onchange: e => { v[k[0]] = isNaN(+e.target.value) ? e.target.value : +e.target.value; fai(); } }, k[4].map(([a, n]) => h('option', { value: a, selected: a === v[k[0]] }, n)))) : (i => h('label.camp', h('span', k[1]), h('div.passi', i, k[3] && h('em', k[3]))))(h('input', { type: 'text', inputmode: 'decimal', value: L.it(v[k[0]]), 'aria-label': k[1], onfocus: e => e.target.select(), oninput: e => { v[k[0]] = L.num(e.target.value); fai(); } })));
      sc = L.Scena({ compatta: true, mdi: true, grezzo: { d: 50, sovr: 1, sporg: 60 } }); const inter = h('div.segmenti', { role: 'group' }, [[true, 'Con utensile e giri'], [false, 'Solo le righe del ciclo']].map(([x, t]) => h('button', { type: 'button', 'aria-pressed': String(x === con), onclick: e => { con = x; [...e.currentTarget.parentNode.children].forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); fai(); } }, t)));
      const f2 = L.foglio(c.nome, h('div.ciclo', sc.el, h('div.griglia2', campi), err, inter, cod, nota), { alto: true, chiuso: () => sc.libera(), piede: [L.tasto('Altri cicli', () => { f2.chiudi(); L.cicliGuidati(o); }), giu] }); fai(); setTimeout(fai, 60);
    }
  };

  /* ---------- attrezzi dell'editor ---------- */
  // o: {ed, doc, sfida, impostazioni(), torretta(), condividi()}
  L.attrezziEditor = function (o) {
    const cambia = (nuovo, detto) => { if (nuovo === o.ed.valore()) { L.avviso('Niente da cambiare'); return; } o.ed.scrivi(nuovo); L.avviso(detto, 'ok'); };
    const f = L.foglio('Attrezzi', h('div.elenco', voce('piu', 'Cicli guidati', () => { f.chiudi(); o.cicli(); }), voce('lente', 'Cerca e sostituisci', () => { f.chiudi(); cerca(); }), voce('passo', 'Numeri di blocco N', () => { f.chiudi(); numeri(); }), voce('tastiera', 'Tutto maiuscolo', () => { f.chiudi(); cambia(L.maiuscolo(o.ed.valore()), 'Fatto'); }), !o.sfida && voce('impost', 'Grezzo e programma', () => { f.chiudi(); o.impostazioni(); }), !o.sfida && voce('chiave', 'Utensili in torretta', () => { f.chiudi(); L.torretta(o.doc, o.ricarica); }), voce('orologio', 'Foglio di lavoro', () => { f.chiudi(); foglio(); }), voce('dividi', 'Condividi il programma', () => { f.chiudi(); o.condividi(); })));
    function cerca() {
      let k = -1; const q = h('input', { type: 'text', 'aria-label': 'Cerca', autocapitalize: 'characters', oninput: () => { k = -1; conta(); } }), con = h('input', { type: 'text', 'aria-label': 'Sostituisci con', autocapitalize: 'characters' }), n = h('p.nota', { 'aria-live': 'polite' }), conta = () => { const t = L.trova(o.ed.valore(), q.value).length; n.textContent = !q.value ? '' : L.t(t ? 'Trovati: ' + t : 'Non trovato'); return t; };
      const prossimo = () => { const t = L.trova(o.ed.valore(), q.value); if (!t.length) { conta(); return; } k = (k + 1) % t.length; const r = o.ed.valore().slice(0, t[k]).split('\n').length - 1; n.textContent = L.t('Riga ' + (r + 1)) + ': ' + o.ed.valore().split('\n')[r].trim(); o.ed.evidenzia(r); };
      L.foglio('Cerca e sostituisci', h('div', h('label.camp', h('span', 'Cerca'), q), h('label.camp', h('span', 'Sostituisci con'), con), n), { piede: [L.tasto('Trova', prossimo), L.tasto('Sostituisci tutti', () => { const t = conta(); if (t) { o.ed.scrivi(L.sostituisci(o.ed.valore(), q.value, con.value)); n.textContent = L.t('Sostituiti: ' + t); } }, { c: 'primo' })] }); q.focus();
    }
    /** Da portare in macchina: grezzo, utensili nell'ordine, giri, avanzamento, quote e tempi */
    function foglio() {
      const g = o.doc.grezzo, r = L.esegui(o.ed.valore(), { grezzo: g, utensili: o.doc.utensili }), l = L.foglioLavoro(r, o.doc.utensili || L.UTENSILI), it = v => L.it(+v.toFixed(3)), tra = (k, q) => q ? k + ' ' + it(q[0]) + (q[1] - q[0] > 1e-6 ? ' … ' + it(q[1]) : '') : '';
      const codice = u => 'T' + String(u.n).padStart(2, '0') + String(u.co || u.n).padStart(2, '0'), dati = u => [tra('S', u.s), tra('F', u.f), tra('X', u.x), tra('Z', u.z)].filter(Boolean), nome = u => u.ut ? L.t(u.ut.nome) : '', gre = L.t('Grezzo Ø' + L.it(g.d) + ', sporge ' + L.it(g.sporg) + ' mm') + (g.foro ? ' · Ø' + L.it(g.foro) : ''), tot = L.t('Tempo totale: ' + L.tempo(r.tempo));
      const testo = () => [L.t(o.doc.nome), gre, tot, ''].concat(l.map(u => codice(u) + '  ' + nome(u) + '\n    ' + dati(u).join('   ') + '\n    ' + L.tempo(u.tempo))).concat('', L.t('Programmi e dati di taglio sono indicativi: controllali sempre prima di lavorare.')).join('\n');
      const f3 = L.foglio('Foglio di lavoro', h('div.foglio-lav', h('p.nota', gre), l.length ? h('div.elenco', l.map(u => h('div.voce', h('div', h('b', h('code', codice(u)), ' ', nome(u)), h('small', { 'data-no': '', dir: 'ltr' }, dati(u).map(t => h('span', t)))), h('span.nota', h('bdi', L.tempo(u.tempo)))))) : h('p.nota', 'Nessun utensile nel programma'), h('p', h('b', tot))), { alto: true, piede: l.length ? [L.tasto('Condividi il foglio', () => { f3.chiudi(); L.esporta(o.doc.nome.replace(/[^\w-]+/g, '_') + '-foglio.txt', testo()); }, { ico: 'dividi', c: 'primo' })] : [] });
    }
    function numeri() { const f2 = L.foglio('Numeri di blocco N', h('div', h('p.nota', 'P e Q dei cicli e i GOTO seguono i numeri nuovi.'), h('div.elenco', voce('passo', 'Rinumera solo gli N che ci sono', () => { f2.chiudi(); cambia(L.rinumera(o.ed.valore(), { passo: 10 }), 'Fatto'); }), voce('piu', 'Numera tutte le righe', () => { f2.chiudi(); cambia(L.rinumera(o.ed.valore(), { passo: 10, tutti: true }), 'Fatto'); }), voce('cestino', 'Togli i numeri che non servono', () => { f2.chiudi(); cambia(L.togliNumeri(o.ed.valore()), 'Fatto'); })))); }
  };

  /* ---------- torretta ---------- */
  const TIPI = { est: ['Tornitura esterna', { r: 0.8, punta: 80, kr: 95 }], int: ['Bareno', { r: 0.4, punta: 80, kr: 95, dmin: 16 }], gola: ['Gole', { w: 3, r: 0 }], tronca: ['Troncatura', { w: 3, r: 0 }], filest: ['Filetti esterni', { r: 0 }], filint: ['Filetti interni', { r: 0, dmin: 16 }], punta: ['Punta elicoidale', { d: 10 }], centro: ['Punta da centro', { d: 6 }], maschio: ['Maschio', { d: 10, p: 1.5 }] };
  const DATI = { r: ['Raggio di punta', 0, 6, 'mm'], punta: ['Angolo dell\'inserto', 25, 100, '°'], kr: ['Angolo di registrazione', 45, 107, '°'], w: ['Larghezza della lama', 0.5, 12, 'mm'], d: ['Diametro', 0.5, 80, 'mm'], p: ['Passo', 0.2, 8, 'mm'], dmin: ['Foro minimo', 2, 100, 'mm'] };
  L.dettoUtensile = u => u.tipo === 'maschio' ? 'M' + L.it(u.d) + '×' + L.it(u.p) : u.w ? L.it(u.w) + ' mm' : u.d ? 'Ø' + L.it(u.d) : u.r ? 'R' + L.it(u.r) : '';
  L.torretta = function (doc, dopo) {
    const lista = h('div.elenco'), dis = () => lista.replaceChildren(...Object.entries(doc.utensili || L.UTENSILI).map(([n, u]) => h('button.voce', { type: 'button', onclick: () => apri(n) }, h('span.n', 'T' + n), h('b', u.nome), h('small', L.dettoUtensile(u)), L.ico('avanti')))); dis();
    const cambiata = () => { L.salva(); dis(); if (dopo) dopo(); };
    const f = L.foglio('Utensili in torretta', h('div', h('p.nota', 'Metti gli utensili della tua macchina: simulazione e collaudo usano questi.'), lista), { alto: true, piede: [L.tasto('Torretta di fabbrica', () => { delete doc.utensili; M.torretta = null; cambiata(); }), L.tasto('Usa per i nuovi', () => { M.torretta = L.copiaUtensili(doc.utensili); L.salva(); L.avviso('I programmi nuovi partono da questa torretta', 'ok'); }, { c: 'primo' })] }); void f;
    function apri(n) {
      doc.utensili = L.copiaUtensili(doc.utensili); const u = doc.utensili[n], box = h('div'), nome = h('input', { type: 'text', value: L.t(u.nome), maxlength: 30, 'aria-label': 'Nome', onchange: () => { u.nome = nome.value.trim() || u.nome; cambiata(); } });
      const campi = () => box.replaceChildren(h('div.griglia2', Object.keys(DATI).filter(k => k in TIPI[u.tipo][1] && !(k === 'r' && TIPI[u.tipo][1].r === 0)).map(k => L.campo(DATI[k][0], u[k], v => { u[k] = v; cambiata(); }, { min: DATI[k][1], max: DATI[k][2], u: DATI[k][3] }))));
      campi(); const f2 = L.foglio('Utensile T' + n, h('div', h('div.camp', h('span', 'Tipo'), h('select', { 'aria-label': 'Tipo', onchange: e => { const t = e.target.value; Object.keys(u).forEach(k => delete u[k]); Object.assign(u, { tipo: t, nome: TIPI[t][0] }, TIPI[t][1]); nome.value = L.t(u.nome); campi(); cambiata(); } }, Object.entries(TIPI).map(([k, t]) => h('option', { value: k, selected: k === u.tipo }, t[0])))), h('label.camp', h('span', 'Nome'), nome), box), { piede: [L.tasto('Fatto', () => f2.chiudi(), { c: 'primo' })] });
    }
  };

  /* ---------- ricerca in tutta l'app ---------- */
  const nudo = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  L.cercaTutto = function (q) {
    const p = nudo(q).split(/\s+/).filter(Boolean); if (!p.length) return []; const r = [], prova = (dove, titolo, testo, a, ico, su) => { const t = nudo(L.t(titolo)), c = nudo(Array.isArray(testo) ? testo.join(' ') : L.t(testo || '')); let v = 0; for (const x of p) { if (t.split(/[^\p{L}\p{N}]+/u).includes(x)) v += 5; else if (t.includes(x)) v += 3; else if (c.includes(x)) v += 1; else return; } r.push({ dove, titolo, a, ico, v, su }); };
    L.LEZIONI.forEach(l => prova('Lezione', l.nome, l.c.map(c => L.t(c.h || '') + ' ' + L.t(c.p || '').replace(/<[^>]+>/g, '')), '#lezione/' + l.id, 'impara'));
    L.CODICI_G.concat(L.CODICI_M).forEach(c => prova('Codice', c[0] + ' · ' + c[1], c[2], null, 'libro', () => L.foglio(c[0], h('div', h('h3', c[1]), h('p', c[2]), c[3] && h('pre.codice', { html: c[3].split('\n').map(L.colora).join('\n') })))));
    Object.entries(L.VOCI).forEach(([k, v]) => prova('Strumento', v[0], v[1], '#strumenti/' + k, 'strumenti'));
    L.GLOSSARIO.forEach(g => prova('Parola', g[0], g[1], null, 'aiuto', () => L.foglio(g[0], h('p', g[1]))));
    L.RIMEDI.forEach(([t, v]) => prova('Rimedio', t, v.map(x => L.t(x)), null, 'chiave', () => L.foglio(t, h('ol.sugg', v.map(x => h('li', x))))));
    L.SFIDE.forEach(s => prova('Sfida', s.nome, s.testo, '#editor/' + s.id, 'bersaglio')); Object.entries(L.GUIDE).forEach(([k, g]) => prova('Guida sulla macchina', g.nome, '', '#macchina/' + k, 'macchina')); L.TEMI.forEach(t => prova('Palestra', t.nome, t.sotto, '#palestra/' + t.id, 'peso')); L.CICLI.forEach(c => prova('Ciclo guidato', c.nome, c.sotto, '#editor', 'editor'));
    return r.sort((a, b) => b.v - a.v);
  };
  L.schermi.cerca = function () {
    const lista = h('div.elenco', { 'aria-live': 'polite' }), dis = () => { const q = i.value.trim(); L._cerca = q; const r = L.cercaTutto(q); lista.replaceChildren(...(r.length ? r.slice(0, 40).map(x => h(x.a ? 'a.voce' : 'button.voce', x.a ? { href: x.a } : { type: 'button', onclick: x.su }, L.ico(x.ico), h('b', x.titolo), h('small', x.dove))) : [h('p.nota', q ? 'Niente con queste parole. Prova con una sola.' : 'Lezioni, codici, tabelle, parole, problemi e sfide.')])); }, i = h('input.cerca', { type: 'search', placeholder: 'Cerca: filetto, G76, vibra…', 'aria-label': 'Cerca', value: L._cerca || '', oninput: dis }); dis();
    return { el: [L.testata('Cerca', { indietro: '#impara' }), i, lista], dopo: () => { if (!i.value) i.focus(); } };
  };

  /* ---------- primo avvio ---------- */
  L.scegliLingua = (dopo) => h('div.lingue', { role: 'group', 'aria-label': 'Lingua' }, L.LINGUE.map(([k, n]) => h('button', { type: 'button', lang: k, 'data-no': '', 'aria-pressed': String(k === L.lingua), onclick: () => { M.prefs.lingua = k; L.salva(); L.cambiaLingua(k).then(dopo); } }, n)));
  L.schermi.benvenuto = function () {
    const via = r => { M.visto = true; L.salva(); L.vai(r); };
    return { pieno: true, el: [h('div.benvenuto', h('div.marca', L.logo(), h('h1', { 'data-no': '' }, 'Lathely')), h('p.lunga', 'Impara a programmare il tornio: lezioni brevi, un simulatore e un pannello su cui provare senza rompere niente.'), L.scegliLingua(L.rifai),
      h('h2.sez', 'Da dove parti?'), h('div.elenco', [['impara', 'Comincio da zero', 'Prima lezione: gli assi del tornio', () => via('#lezione/' + L.LEZIONI[0].id)], ['bersaglio', 'So già qualcosa', 'Scegli le lezioni o prova una sfida', () => via('#impara')], ['editor', 'Voglio programmare', 'Editor, cicli guidati e simulazione', () => via('#editor')]].map(([i, t, s, su]) => h('button.voce.alta', { type: 'button', onclick: su }, L.ico(i), h('div', h('b', t), h('small', s)), L.ico('avanti')))))], indietro: () => { via('#impara'); return true; } };
  };
})(window);
