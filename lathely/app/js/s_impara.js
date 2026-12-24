// Lathely - Impara: percorso, lezioni, sfide, caccia all'errore, ripasso, profilo
(function (radice) {
  'use strict';
  const L = radice.L, h = L.h, M = L.mem;
  const PUNTI = { lezione: 20, caccia: 10 };
  const mescola = L.mescola;
  const fatta = l => !!M.fatte[l.id], prossima = () => L.LEZIONI.find(l => !fatta(l));
  L.semeOggi = () => L.oggi();
  L.sfidaOggi = function () { const g = L.oggi(), p = L.pezzoACaso(g); return { id: 'g' + g, liv: 0, nome: 'Pezzo del giorno', punti: 40, testo: 'Ogni giorno un pezzo nuovo. Programmalo come vuoi: conta solo il collaudo.', aiuti: ['Comincia da G71: ci sono più gradini.', 'Controlla sul disegno smussi, raggi e filetti prima di scrivere.'], p }; };
  L.trovaSfida = id => { if (/^g\d{8}$/.test(id)) { const p = L.pezzoACaso(+id.slice(1)); return Object.assign(L.sfidaOggi(), { id, p }); } return L.SFIDE.find(s => s.id === id); };

  /* ---------- percorso ---------- */
  L.schermi.impara = function () {
    const p = prossima(), fatti = L.LEZIONI.filter(fatta).length, g = L.grado(M.xp), serie = L.serie(), qui = p ? p.m.id : null, oggi = L.sfidaOggi(), nS = L.SFIDE.filter(s => M.sfide[s.id]).length, nC = L.CACCIA.filter(s => M.cacce[s.id]).length;
    const testa = h('header.casa', h('div.nome', L.logo(), h('b', { 'data-no': '' }, 'Lathely')), h('div.stato', h('a.pill', { href: '#profilo', title: 'Il tuo grado' }, L.ico('premio'), g.nome), serie > 0 && h('span.pill.caldo', { title: 'Giorni di fila' }, L.ico('fiamma'), String(serie)), L.tondo('lente', 'Cerca', () => L.vai('#cerca')), L.tondo('impost', 'Profilo e impostazioni', () => L.vai('#profilo'))));
    const riprendi = p ? h('a.riprendi', { href: '#lezione/' + p.id }, h('div', h('small', fatti ? 'Riprendi · ' + p.m.nome : 'Comincia da qui'), h('strong', p.nome), h('span', p.c.length + ' schede · circa ' + Math.max(2, Math.round(p.c.length * 0.8)) + ' minuti')), h('span.via', L.ico('play'))) : h('a.riprendi', { href: '#sfide' }, h('div', h('small', 'Corso completato'), h('strong', 'Ora mettiti alla prova'), h('span', 'Sfide e pezzo del giorno')), h('span.via', L.ico('play')));
    const err = L.daRivedere().length, veloci = h('div.veloci', (err ? [['#errori', 'gira', 'I tuoi errori', 'Da rivedere oggi: ' + err]] : []).concat([['#sfide', 'bersaglio', 'Sfide', nS + ' di ' + L.SFIDE.length], ['#caccia', 'insetto', 'Caccia all\'errore', nC + ' di ' + L.CACCIA.length], ['#palestra', 'peso', 'Palestra', 'Esercizi infiniti'], ['#ripasso', 'carte', 'Ripasso codici', '10 domande'], ['#editor/' + oggi.id, 'dado', 'Pezzo del giorno', M.sfide[oggi.id] ? 'fatto' : '+' + oggi.punti + ' punti'], ['#esame', 'orologio', 'Esame', M.esame && M.esame.ok ? 'superato' : '30 domande']]).map(([a, i, t, s]) => h('a.veloce' + (a === '#errori' ? '.larga' : ''), { href: a }, L.ico(i), h('b', t), h('small', s))));
    // il percorso e un albero da tornire: i moduli finiti diventano metallo lucido
    const larg = [34, 40, 40, 48, 48, 56, 56, 64, 52, 60, 44], alb = h('div.albero', L.CORSO.map((m, i) => {
      const n = m.lez.filter(fatta).length, tutto = n === m.lez.length, aperto = m.id === qui || !p && i === 0;
      const lista = h('div.lezioni', m.lez.map(l => { const ok = fatta(l), ora = p === l; return h('a.lez' + (ok ? '.ok' : '') + (ora ? '.ora' : ''), { href: '#lezione/' + l.id }, h('i.segno', ok && L.ico('ok')), h('span', l.nome), ora && h('em', 'adesso')); }));
      const d = h('details.modulo' + (tutto ? '.finito' : n ? '.mezzo' : ''), { open: aperto, style: '--l:' + larg[i % larg.length] + 'px;--f:' + n / m.lez.length }, h('summary', h('span.num', String(i + 1)), h('span.tx', h('b', m.nome), h('small', m.sotto)), h('span.conta', n + '/' + m.lez.length)), lista); return d;
    }));
    return { el: [testa, h('div.colonne', h('div', riprendi, veloci), h('section.percorso', h('div.capo', h('h2', 'Il percorso'), h('span', fatti + ' lezioni su ' + L.LEZIONI.length)), alb))] };
  };

  /* ---------- lezione ---------- */
  L.schermi.lezione = function (id) {
    const l = L.LEZIONI.find(x => x.id === id) || L.LEZIONI[0]; let k = 0, sbagli = 0, scena = null;
    const barra = h('div.prog', l.c.map(() => h('i'))), corpo = h('div.scheda', { 'aria-live': 'polite' }), piede = h('footer.piedelez'), testa = h('header.testalez', L.tondo('chiudi', 'Esci dalla lezione', () => L.vai('#impara')), barra);
    const avanti = (t, su, o) => piede.replaceChildren(L.tasto(t || 'Avanti', su || dopo, Object.assign({ c: 'grande' }, o)));
    function dopo() { k++; if (k >= l.c.length) fine(); else mostra(); }
    function mostra() {
      if (scena) { scena.libera(); scena = null; } const c = l.c[k]; [...barra.children].forEach((b, i) => { b.className = i < k ? 'fatto' : i === k ? 'ora' : ''; }); corpo.className = 'scheda t-' + c.t; corpo.replaceChildren(); L.schermi._v && (L.schermi._v.scrollTop = 0); document.getElementById('vista').scrollTop = 0;
      if (c.t === 'testo') { corpo.append(...[L.figuraDi(c), h('h2', c.h), h('p', { html: c.p })].filter(Boolean)); if (!corpo.querySelector('.figura')) corpo.classList.add('sola'); avanti(); }
      else if (c.t === 'prova') {
        scena = L.Scena({ compatta: true, mdi: true, grezzo: c.g, riga: i => { righe.forEach((r, j) => r.classList.toggle('ora', i === j)); const r = righe[i]; if (r) { r.parentNode.scrollTop = r.offsetTop - 60; spiega(i); } } });
        const righe = c.cod.split('\n').map((r, i) => h('button.riga', { type: 'button', html: L.colora(r) || ' ', onclick: () => { scena.allaRiga(i); righe.forEach((q, j) => q.classList.toggle('ora', i === j)); spiega(i); } })), sp = h('div.spiega'); const spiega = i => sp.replaceChildren(...L.spiegaRiga(c.cod.split('\n')[i]));
        corpo.append(h('h2', c.h), c.p ? h('p', { html: c.p }) : '', scena.el, h('div.codice', righe), sp); scena.carica(c.cod); spiega(0); setTimeout(() => scena && scena.parti(), 350);
        piede.replaceChildren(L.tasto('Apri nell\'editor', () => { L.nuovoProgramma({ nome: c.h, codice: c.cod, grezzo: c.g }); L.vai('#editor'); }), L.tasto('Avanti', dopo, { c: 'grande' }));
      }
      else if (c.t !== 'vai') L.domanda(c, { corpo, piede, seme: l.n * 97 + k * 13 + sbagli + 1, risposto: ok => { if (!ok) sbagli++; L.sbagliata(c, ok); }, dopo });
      else if (c.t === 'vai') { corpo.append(h('div.invito', L.ico(/macchina/.test(c.a) ? 'macchina' : /strumenti/.test(c.a) ? 'strumenti' : /caccia/.test(c.a) ? 'insetto' : 'bersaglio'), h('h2', c.h), c.p && h('p', c.p))); piede.replaceChildren(L.tasto(k === l.c.length - 1 ? 'Finisci' : 'Dopo', dopo), L.tasto(c.b, () => { if (k === l.c.length - 1) registra(); L.vai(c.a); }, { c: 'grande' })); }
    }
    function registra() { const nuova = !M.fatte[l.id]; M.fatte[l.id] = { voto: Math.max(0, 100 - sbagli * 15), g: L.oggi() }; if (nuova) L.punti(PUNTI.lezione); else L.punti(5); return nuova; }
    function fine() { const nuova = registra(); [...barra.children].forEach(b => { b.className = 'fatto'; }); const p = L.LEZIONI[l.n + 1]; L.suono('festa'); corpo.className = 'scheda t-fine'; corpo.replaceChildren(h('div.festa', h('div.medaglia', L.ico('ok')), h('h2', 'Lezione finita'), h('p', sbagli ? 'Errori: ' + sbagli + '. Sbagliare qui non costa inserti.' : 'Nessun errore.'), h('div.premio', '+' + (nuova ? PUNTI.lezione : 5) + ' punti'))); piede.replaceChildren(L.tasto('Percorso', () => L.vai('#impara')), p ? L.tasto('Prossima: ' + p.nome, () => L.vai('#lezione/' + p.id), { c: 'grande' }) : L.tasto('Passa alle sfide', () => L.vai('#sfide'), { c: 'grande' })); }
    return { el: [testa, corpo, piede], dopo: mostra, via: () => scena && scena.libera() };
  };

  /* ---------- sfide ---------- */
  // le miniature sono pezzi simulati davvero: una alla volta, dopo aver mostrato la pagina, cosi un telefono lento non si ferma
  const fatteMini = new Map(), codaMini = []; let gira = 0;
  function unaMini() { const q = codaMini.shift(); if (!q) { gira = 0; return; } if (q.d.isConnected) { const k = q.k; if (!fatteMini.has(k)) fatteMini.set(k, L.lucido(q.p)); q.d.innerHTML = fatteMini.get(k); } gira = setTimeout(unaMini, 8); }
  function miniatura(s) { const k = JSON.stringify(s.p), d = h('div.mini', fatteMini.has(k) ? { html: fatteMini.get(k) } : {}); if (!fatteMini.has(k)) { codaMini.push({ d, k, p: s.p }); if (!gira) gira = setTimeout(unaMini, 30); } return d; }
  L.schermi.sfide = function () {
    const g = L.sfidaOggi(), carta = s => { const e = M.sfide[s.id]; return h('a.sfida' + (e ? '.ok' : ''), { href: '#editor/' + s.id }, miniatura(s), h('div.st', h('b', s.nome), e && L.disStelle(e.stelle || 1), h('small', e ? 'In quota · ' + e.righe + ' righe' : '+' + s.punti + ' punti')), e && L.ico('ok')); };
    return { el: [L.testata('Sfide', { indietro: '#impara', sotto: 'Guarda il disegno, scrivi il programma, passa il collaudo.' }), h('h2.sez', 'Oggi'), h('div.sfide', carta(g)), ...[1, 2, 3, 4].map(n => [h('h2.sez', L.LIVELLI_SFIDA[n]), h('div.sfide', L.SFIDE.filter(s => s.liv === n).map(carta))]).flat()] };
  };

  /* ---------- caccia all'errore ---------- */
  L.schermi.caccia = function (id) {
    if (!id) return { el: [L.testata('Caccia all\'errore', { indietro: '#impara', sotto: 'Una riga di ogni programma fa danni. Trovala prima di premere CYCLE START.' }), h('div.elenco', L.CACCIA.map((c, i) => h('a.voce' + (M.cacce[c.id] ? '.ok' : ''), { href: '#caccia/' + c.id }, h('span.n', M.cacce[c.id] ? L.ico('ok') : String(i + 1)), h('b', c.nome), L.ico('avanti'))))] };
    const i = L.CACCIA.findIndex(c => c.id === id), c = L.CACCIA[Math.max(0, i)]; let prove = 0; const sotto = h('div'), righe = c.righe.map((r, k) => h('button.riga', { type: 'button', html: L.colora(r), onclick: () => tocca(k) }));
    function tocca(k) { if (k !== c.err) { prove++; righe[k].classList.add('no'); L.suono('errore'); sotto.replaceChildren(h('div.esito.ko', h('b', 'Questa riga va bene'), h('div.spiega', L.spiegaRiga(c.righe[k])))); return; } L.suono('giusto'); righe.forEach(r => { r.disabled = true; }); righe[k].classList.add('si'); const nuovo = !M.cacce[c.id]; M.cacce[c.id] = 1; if (nuovo) L.punti(Math.max(2, PUNTI.caccia - prove * 3)); L.salva(); const p = L.CACCIA[i + 1]; sotto.replaceChildren(h('div.esito.ok', h('b', 'Trovato'), h('p', c.perche), h('code', c.giusta)), h('div.fila', p ? L.tasto('Prossimo: ' + p.nome, () => L.vai('#caccia/' + p.id), { c: 'grande' }) : L.tasto('Finito', () => L.vai('#caccia'), { c: 'grande' }))); sotto.lastChild.scrollIntoView({ block: 'end', behavior: 'smooth' }); }
    return { el: [L.testata(c.nome, { indietro: '#caccia', sotto: 'Tocca la riga sbagliata.' }), h('div.codice.caccia', righe), sotto], indietro: () => { L.vai('#caccia'); return true; } };
  };

  /* ---------- ripasso dei codici ---------- */
  L.schermi.ripasso = function () {
    const tutti = L.CODICI_G.concat(L.CODICI_M), r = L.caso(Date.now()), deboli = Object.keys(M.ripasso.deboli).filter(k => M.ripasso.deboli[k] > 0), box = h('div.scheda'), punti = h('span.nota'); let n = 0, ok = 0; const TOT = 10;
    const base = mescola(tutti, Date.now()), scelta = deboli.map(k => tutti.find(c => c[0] === k)).filter(Boolean).slice(0, 4); for (const c of base) if (scelta.length < TOT && !scelta.includes(c)) scelta.push(c); const dom = mescola(scelta, Date.now() + 3);
    function fai() {
      if (n >= TOT) { L.punti(ok); L.suono('festa'); box.replaceChildren(h('div.festa', h('div.medaglia', L.ico('carte')), h('h2', ok + ' su ' + TOT), h('p', ok === TOT ? 'Li sai tutti.' : 'Quelli sbagliati tornano nel prossimo ripasso.'), h('div.premio', '+' + ok + ' punti')), h('div.fila', L.tasto('Ancora', L.rifai, { c: 'grande' }))); punti.textContent = ''; return; }
      const c = dom[n], inv = r() < 0.4, altri = mescola(tutti.filter(x => x !== c && x[0][0] === c[0][0]), Date.now() + n).slice(0, 3), op = mescola([c, ...altri], Date.now() + n * 7); punti.textContent = L.t((n + 1) + ' di ' + TOT);
      box.replaceChildren(h('p.occhio', inv ? 'Quale codice serve?' : 'Che cosa fa?'), h('h2' + (inv ? '' : '.codone'), inv ? c[1] : c[0]), h('div.opzioni', op.map(o => h('button.opz', { type: 'button', onclick: e => { const g = o === c; box.querySelectorAll('.opz').forEach((b, i) => { b.disabled = true; if (op[i] === c) b.classList.add('ok'); }); if (g) { ok++; M.ripasso.deboli[c[0]] = Math.max(0, (M.ripasso.deboli[c[0]] || 0) - 1); } else { e.currentTarget.classList.add('ko'); M.ripasso.deboli[c[0]] = 2; } L.salva(); L.suono(g ? 'giusto' : 'errore'); box.append(h('div.esito' + (g ? '.ok' : '.ko'), h('b', c[0] + ' · ' + c[1]), h('p', c[2])), h('div.fila', L.tasto('Avanti', () => { n++; fai(); }, { c: 'grande' }))); box.lastChild.scrollIntoView({ block: 'end', behavior: 'smooth' }); } }, inv ? h('code', o[0]) : o[1]))));
    }
    fai(); return { el: [L.testata('Ripasso codici', { indietro: '#impara', azioni: punti }), box] };
  };

  /* ---------- profilo e impostazioni ---------- */
  L.schermi.profilo = function () {
    const g = L.grado(M.xp), f = g.a ? (M.xp - g.da) / (g.a - g.da) : 1, nS = Object.keys(M.sfide).length; const premi = [['Primo truciolo', 'Finisci una lezione', Object.keys(M.fatte).length > 0], ['In quota', 'Passa un collaudo', nS > 0], ['Occhio fino', 'Trova 5 errori', Object.keys(M.cacce).length >= 5], ['Filettatore', 'Fai la vite M20', !!M.sfide.s9], ['Mani sul pannello', 'Completa le guide sulla macchina', Object.keys(L.GUIDE).every(k => M.guide[k])], ['Costante', '7 giorni di fila', L.serie() >= 7], ['Braccio allenato', 'Palestra: 90% in 5 temi', L.TEMI.filter(t => L.bravura(t.id) >= 0.9 && M.palestra[t.id].n >= 10).length >= 5], ['Diplomato', 'Supera l\'esame', !!(M.esame && M.esame.ok)], ['Corso finito', 'Tutte le lezioni', L.LEZIONI.every(l => M.fatte[l.id])], ['Capolavoro', 'Passa tutte le sfide', L.SFIDE.every(s => M.sfide[s.id])]];
    const scelta = (nome, voci, val, su) => h('div.riga-imp', h('span', nome), h('div.segmenti', { role: 'group', 'aria-label': nome }, voci.map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(v === val), onclick: () => { su(v); L.salva(); L.rifai(); } }, t))));
    const file = h('input', { type: 'file', accept: '.json,application/json,text/plain', hidden: true, onchange: e => { const q = e.target.files[0]; if (!q) return; q.text().then(t => { const d = JSON.parse(t); if (!d || !d.lathely) throw new Error('no'); L.ripristina(d.dati); location.reload(); }).catch(() => L.avviso('Questo file non è una copia di Lathely', 'ko')); } });
    return { el: [L.testata('Il tuo grado', { indietro: '#impara' }), h('div.grado', h('div.medaglia', L.ico('premio')), h('div', h('h2', g.nome), h('div.barra', h('i', { style: 'width:' + Math.round(f * 100) + '%' })), h('small', g.a ? M.xp + ' punti · ' + (g.a - M.xp) + ' al prossimo grado' : M.xp + ' punti'))),
      h('div.numeri', [[Object.keys(M.fatte).length, 'lezioni'], [nS, 'sfide'], [Object.keys(M.cacce).length, 'errori trovati'], [L.serie(), 'giorni di fila']].map(([n, t]) => h('div', h('b', String(n)), h('small', t)))),
      h('h2.sez', 'Traguardi'), h('div.premi', premi.map(([t, s, ok]) => h('div.premiox' + (ok ? '.ok' : ''), L.ico(ok ? 'premio' : 'bersaglio'), h('b', t), h('small', s)))),
      h('h2.sez', 'Impostazioni'), h('div.riga-lingua', h('h3', 'Lingua'), L.scegliLingua(L.rifai)), h('div.lista', scelta('Aspetto', [['auto', 'Automatico'], ['chiaro', 'Chiaro'], ['scuro', 'Scuro']], M.prefs.tema, v => { M.prefs.tema = v; L.tema(); }), scelta('Suoni', [[true, 'Sì'], [false, 'No']], M.prefs.suoni, v => { M.prefs.suoni = v; }), scelta('Vibrazione', [[true, 'Sì'], [false, 'No']], M.prefs.vibra, v => { M.prefs.vibra = v; }), scelta('Testo', [['normale', 'Normale'], ['grande', 'Grande']], M.prefs.testo, v => { M.prefs.testo = v; L.leggibile(); }), scelta('Schermo sempre acceso', [[true, 'Sì'], [false, 'No']], M.prefs.sveglio, v => { M.prefs.sveglio = v; L.sveglio(); }),
        h('div.riga-imp', h('span', 'Copia di sicurezza'), h('div.fila', L.tasto('Salva', () => L.esporta('lathely-copia.json', JSON.stringify({ lathely: L.VERSIONE, dati: M }))), L.tasto('Ripristina', () => file.click()), file)), h('div.riga-imp', h('span', 'Ricomincia da zero'), L.tasto('Azzera', () => L.chiedi('Azzerare tutto?', 'Si cancellano punti, lezioni, sfide e programmi salvati. Non si può annullare.', 'Azzera', () => { L.azzeraTutto(); L.vai('#impara'); }), { c: 'pericolo' }))),
      h('p.nota.lunga', 'Funziona senza rete e non raccoglie dati. Il linguaggio è l\'ISO del tornio più diffuso (codici G di tipo A): il manuale della tua macchina ha sempre l\'ultima parola. Programmi e dati di taglio sono indicativi: prima di lavorare davvero, simula e prova in blocco singolo.'), h('p.nota', { 'data-no': '' }, 'Lathely ' + L.VERSIONE + ' · ', h('button.legame', { type: 'button', onclick: () => { const f = () => L.foglio('Licenze', h('pre.testo-lic', L.LICENZE)); if (L.LICENZE) return f(); const x = document.createElement('script'); x.src = 'licenze.js'; x.onload = f; document.head.append(x); } }, 'Licenze dei componenti'))] };
  };
})(window);
