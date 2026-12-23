// Lathely - Impara: percorso, lezioni, sfide, caccia all'errore, ripasso, profilo
(function (radice) {
  'use strict';
  const L = radice.L, h = L.h, M = L.mem;
  const PUNTI = { lezione: 20, caccia: 10 };
  const mescola = (a, seme) => { const r = L.caso(seme || Date.now()), b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  L.mescola = mescola;
  const fatta = l => !!M.fatte[l.id], prossima = () => L.LEZIONI.find(l => !fatta(l));
  L.semeOggi = () => L.oggi();
  L.sfidaOggi = function () { const g = L.oggi(), p = L.pezzoACaso(g); return { id: 'g' + g, liv: 0, nome: 'Pezzo del giorno', punti: 40, testo: 'Ogni giorno un pezzo nuovo. Programmalo come vuoi: conta solo il collaudo.', aiuti: ['Comincia da G71: ci sono più gradini.', 'Controlla sul disegno smussi, raggi e filetti prima di scrivere.'], p }; };
  L.trovaSfida = id => { if (/^g\d{8}$/.test(id)) { const p = L.pezzoACaso(+id.slice(1)); return Object.assign(L.sfidaOggi(), { id, p }); } return L.SFIDE.find(s => s.id === id); };

  /* ---------- percorso ---------- */
  L.schermi.impara = function () {
    const p = prossima(), fatti = L.LEZIONI.filter(fatta).length, g = L.grado(M.xp), serie = L.serie(), qui = p ? p.m.id : null, oggi = L.sfidaOggi(), nS = L.SFIDE.filter(s => M.sfide[s.id]).length, nC = L.CACCIA.filter(s => M.cacce[s.id]).length;
    const testa = h('header.casa', h('div.nome', L.logo(), h('b', 'Lathely')), h('div.stato', h('a.pill', { href: '#profilo', title: 'Il tuo grado' }, L.ico('premio'), g.nome), serie > 0 && h('span.pill.caldo', { title: 'Giorni di fila' }, L.ico('fiamma'), String(serie)), L.tondo('impost', 'Profilo e impostazioni', () => L.vai('#profilo'))));
    const riprendi = p ? h('a.riprendi', { href: '#lezione/' + p.id }, h('div', h('small', fatti ? 'Riprendi · ' + p.m.nome : 'Comincia da qui'), h('strong', p.nome), h('span', p.c.length + ' schede · circa ' + Math.max(2, Math.round(p.c.length * 0.8)) + ' minuti')), h('span.via', L.ico('play'))) : h('a.riprendi', { href: '#sfide' }, h('div', h('small', 'Corso completato'), h('strong', 'Ora mettiti alla prova'), h('span', 'Sfide e pezzo del giorno')), h('span.via', L.ico('play')));
    const veloci = h('div.veloci', [['#sfide', 'bersaglio', 'Sfide', nS + ' di ' + L.SFIDE.length], ['#caccia', 'insetto', 'Caccia all\'errore', nC + ' di ' + L.CACCIA.length], ['#ripasso', 'carte', 'Ripasso codici', '10 domande'], ['#editor/' + oggi.id, 'dado', 'Pezzo del giorno', M.sfide[oggi.id] ? 'fatto' : '+' + oggi.punti + ' punti']].map(([a, i, t, s]) => h('a.veloce', { href: a }, L.ico(i), h('b', t), h('small', s))));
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
    function esito(ok, s, giusta) { if (!ok) sbagli++; L.suono(ok ? 'giusto' : 'errore'); const e = h('div.esito' + (ok ? '.ok' : '.ko'), h('b', ok ? 'Giusto' : 'Non ancora'), giusta && !ok && h('code', giusta), h('p', s)); corpo.append(e); avanti('Avanti'); e.scrollIntoView({ block: 'end', behavior: 'smooth' }); }
    function dopo() { k++; if (k >= l.c.length) fine(); else mostra(); }
    function mostra() {
      if (scena) { scena.libera(); scena = null; } const c = l.c[k]; [...barra.children].forEach((b, i) => { b.className = i < k ? 'fatto' : i === k ? 'ora' : ''; }); corpo.className = 'scheda t-' + c.t; corpo.replaceChildren(); L.schermi._v && (L.schermi._v.scrollTop = 0); document.getElementById('vista').scrollTop = 0;
      if (c.t === 'testo') { corpo.append(h('div.figura', { html: L.FIGURE[c.fig] || '' }), h('h2', c.h), h('p', { html: c.p })); avanti(); }
      else if (c.t === 'prova') {
        scena = L.Scena({ compatta: true, mdi: true, grezzo: c.g, riga: i => { righe.forEach((r, j) => r.classList.toggle('ora', i === j)); const r = righe[i]; if (r) { r.parentNode.scrollTop = r.offsetTop - 60; spiega(i); } } });
        const righe = c.cod.split('\n').map((r, i) => h('button.riga', { type: 'button', html: L.colora(r) || ' ', onclick: () => { scena.allaRiga(i); righe.forEach((q, j) => q.classList.toggle('ora', i === j)); spiega(i); } })), sp = h('div.spiega'); const spiega = i => sp.replaceChildren(...L.spiegaRiga(c.cod.split('\n')[i]));
        corpo.append(h('h2', c.h), c.p ? h('p', { html: c.p }) : '', scena.el, h('div.codice', righe), sp); scena.carica(c.cod); spiega(0); setTimeout(() => scena && scena.parti(), 350);
        piede.replaceChildren(L.tasto('Apri nell\'editor', () => { L.nuovoProgramma({ nome: c.h, codice: c.cod, grezzo: c.g }); L.vai('#editor'); }), L.tasto('Avanti', dopo, { c: 'grande' }));
      }
      else if (c.t === 'quiz') {
        const op = mescola(c.o, l.n * 97 + k * 13 + sbagli + 1); corpo.append(h('h2', c.d), c.cod ? h('pre.codice', { html: c.cod.split('\n').map(L.colora).join('\n') }) : '', h('div.opzioni', op.map(o => h('button.opz', { type: 'button', onclick: e => { const ok = o === c.o[0]; corpo.querySelectorAll('.opz').forEach(b => { b.disabled = true; if (b.textContent === c.o[0]) b.classList.add('ok'); }); if (!ok) e.currentTarget.classList.add('ko'); esito(ok, c.s); } }, o)))); piede.replaceChildren(h('span.nota', 'Scegli una risposta'));
      }
      else if (c.t === 'tocca') {
        const cv = h('canvas.tocca', { 'aria-label': 'Piano X Z da toccare' }); let scelto = null, chiuso = false; const mat = L.nuovoMateriale({ d: 50, sovr: 0, sporg: 45 }); const val = h('div.lettura', 'Tocca il disegno');
        const tela = L.Tela(cv, { tocca: p => { if (chiuso) return; scelto = { x: Math.round(2 * Math.max(0, p.r) / 2) * 2, z: Math.round(p.z) }; val.textContent = 'X' + scelto.x + '.  Z' + scelto.z + '.'; dis(); avanti('Controlla', controlla); } });
        const dis = () => tela.disegna({ mat, lun: 45, vista: { z0: -52, z1: 14, r: 34, basso: 8 }, dopo: x => { x.font = '600 11px "Codice"'; x.textAlign = 'center'; x.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--inch2'); for (let z = -40; z <= 10; z += 10) x.fillText('Z' + z, tela.X(z), tela.Y(31)); for (let d = 10; d <= 50; d += 10) x.fillText('X' + d, tela.X(9), tela.Y(d / 2) + 4); const seg = (p, c0) => { x.strokeStyle = c0; x.lineWidth = 2; x.beginPath(); x.arc(tela.X(p.z), tela.Y(p.x / 2), 8, 0, 7); x.moveTo(tela.X(p.z) - 13, tela.Y(p.x / 2)); x.lineTo(tela.X(p.z) + 13, tela.Y(p.x / 2)); x.moveTo(tela.X(p.z), tela.Y(p.x / 2) - 13); x.lineTo(tela.X(p.z), tela.Y(p.x / 2) + 13); x.stroke(); }; if (scelto) seg(scelto, '#ff6a2b'); if (chiuso) seg(c, '#1fae74'); } });
        const controlla = () => { chiuso = true; const ok = Math.abs(scelto.x - c.x) <= 4 && Math.abs(scelto.z - c.z) <= 2; dis(); esito(ok, c.s, 'X' + c.x + '. Z' + c.z + '.'); };
        corpo.append(h('h2', c.d), cv, val); piede.replaceChildren(h('span.nota', 'Tocca il punto, poi controlla')); requestAnimationFrame(dis);
      }
      else if (c.t === 'scrivi') { const ed = L.Editor({ codice: '', righe: 1 }); corpo.append(h('h2', c.d), ed.el); avanti('Controlla', () => { const v = ed.valore().trim(); if (!v) return; const ok = L.rigaUguale(v, c.sol); ed.blocca(); esito(ok, c.s, c.sol[0]); }); }
      else if (c.t === 'ordina') {
        const resta = mescola(c.r, l.n * 31 + k + 5), presi = []; if (resta.every((x, i) => x === c.r[i])) resta.reverse(); const su = h('div.ordine'), giu = h('div.banco'); const dis = () => { su.replaceChildren(...presi.map((r, i) => h('button.pezzo', { type: 'button', onclick: () => { presi.splice(i, 1); resta.push(r); dis(); } }, h('i', String(i + 1)), r)), ...(presi.length < c.r.length ? [h('div.vuoto', presi.length ? 'Poi?' : 'Tocca la prima riga')] : [])); giu.replaceChildren(...resta.map((r, i) => h('button.pezzo', { type: 'button', onclick: () => { resta.splice(i, 1); presi.push(r); L.suono('tocco'); dis(); } }, r))); if (!resta.length) avanti('Controlla', () => { const ok = presi.every((r, i) => r === c.r[i]); su.querySelectorAll('.pezzo').forEach((b, i) => { b.disabled = true; b.classList.add(presi[i] === c.r[i] ? 'ok' : 'ko'); }); esito(ok, c.s, ok ? '' : c.r.join('  →  ')); }); else piede.replaceChildren(h('span.nota', 'Tocca le righe nell\'ordine giusto')); }; corpo.append(h('h2', c.d), su, giu); dis();
      }
      else if (c.t === 'vai') { corpo.append(h('div.invito', L.ico(/macchina/.test(c.a) ? 'macchina' : /strumenti/.test(c.a) ? 'strumenti' : /caccia/.test(c.a) ? 'insetto' : 'bersaglio'), h('h2', c.h), c.p && h('p', c.p))); piede.replaceChildren(L.tasto(k === l.c.length - 1 ? 'Finisci' : 'Dopo', dopo), L.tasto(c.b, () => { if (k === l.c.length - 1) registra(); L.vai(c.a); }, { c: 'grande' })); }
    }
    function registra() { const nuova = !M.fatte[l.id]; M.fatte[l.id] = { voto: Math.max(0, 100 - sbagli * 15), g: L.oggi() }; if (nuova) L.punti(PUNTI.lezione); else L.punti(5); return nuova; }
    function fine() { const nuova = registra(); [...barra.children].forEach(b => { b.className = 'fatto'; }); const p = L.LEZIONI[l.n + 1]; L.suono('festa'); corpo.className = 'scheda t-fine'; corpo.replaceChildren(h('div.festa', h('div.medaglia', L.ico('ok')), h('h2', 'Lezione finita'), h('p', sbagli ? 'Errori: ' + sbagli + '. Sbagliare qui non costa inserti.' : 'Nessun errore.'), h('div.premio', '+' + (nuova ? PUNTI.lezione : 5) + ' punti'))); piede.replaceChildren(L.tasto('Percorso', () => L.vai('#impara')), p ? L.tasto('Prossima: ' + p.nome, () => L.vai('#lezione/' + p.id), { c: 'grande' }) : L.tasto('Passa alle sfide', () => L.vai('#sfide'), { c: 'grande' })); }
    return { el: [testa, corpo, piede], dopo: mostra, via: () => scena && scena.libera() };
  };

  /* ---------- sfide ---------- */
  L.schermi.sfide = function () {
    const g = L.sfidaOggi(), carta = s => { const e = M.sfide[s.id]; return h('a.sfida' + (e ? '.ok' : ''), { href: '#editor/' + s.id }, h('div.mini', { html: L.disegno(s.p, { w: 230, hmax: 84 }) }), h('div.st', h('b', s.nome), h('small', e ? 'In quota · ' + e.righe + ' righe' : '+' + s.punti + ' punti')), e && L.ico('ok')); };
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
      const c = dom[n], inv = r() < 0.4, altri = mescola(tutti.filter(x => x !== c && x[0][0] === c[0][0]), Date.now() + n).slice(0, 3), op = mescola([c, ...altri], Date.now() + n * 7); punti.textContent = (n + 1) + ' di ' + TOT;
      box.replaceChildren(h('p.occhio', inv ? 'Quale codice serve?' : 'Che cosa fa?'), h('h2' + (inv ? '' : '.codone'), inv ? c[1] : c[0]), h('div.opzioni', op.map(o => h('button.opz', { type: 'button', onclick: e => { const g = o === c; box.querySelectorAll('.opz').forEach((b, i) => { b.disabled = true; if (op[i] === c) b.classList.add('ok'); }); if (g) { ok++; M.ripasso.deboli[c[0]] = Math.max(0, (M.ripasso.deboli[c[0]] || 0) - 1); } else { e.currentTarget.classList.add('ko'); M.ripasso.deboli[c[0]] = 2; } L.salva(); L.suono(g ? 'giusto' : 'errore'); box.append(h('div.esito' + (g ? '.ok' : '.ko'), h('b', c[0] + ' · ' + c[1]), h('p', c[2])), h('div.fila', L.tasto('Avanti', () => { n++; fai(); }, { c: 'grande' }))); box.lastChild.scrollIntoView({ block: 'end', behavior: 'smooth' }); } }, inv ? h('code', o[0]) : o[1]))));
    }
    fai(); return { el: [L.testata('Ripasso codici', { indietro: '#impara', azioni: punti }), box] };
  };

  /* ---------- profilo e impostazioni ---------- */
  L.schermi.profilo = function () {
    const g = L.grado(M.xp), f = g.a ? (M.xp - g.da) / (g.a - g.da) : 1, nS = Object.keys(M.sfide).length; const premi = [['Primo truciolo', 'Finisci una lezione', Object.keys(M.fatte).length > 0], ['In quota', 'Passa un collaudo', nS > 0], ['Occhio fino', 'Trova 5 errori', Object.keys(M.cacce).length >= 5], ['Filettatore', 'Fai la vite M20', !!M.sfide.s9], ['Mani sul pannello', 'Completa le 4 guide sulla macchina', Object.keys(L.GUIDE).every(k => M.guide[k])], ['Costante', '7 giorni di fila', L.serie() >= 7], ['Corso finito', 'Tutte le lezioni', L.LEZIONI.every(l => M.fatte[l.id])], ['Capolavoro', 'Passa tutte le sfide', L.SFIDE.every(s => M.sfide[s.id])]];
    const scelta = (nome, voci, val, su) => h('div.riga-imp', h('span', nome), h('div.segmenti', { role: 'group', 'aria-label': nome }, voci.map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(v === val), onclick: () => { su(v); L.salva(); L.rifai(); } }, t))));
    const file = h('input', { type: 'file', accept: '.json,application/json,text/plain', hidden: true, onchange: e => { const q = e.target.files[0]; if (!q) return; q.text().then(t => { const d = JSON.parse(t); if (!d || !d.lathely) throw new Error('no'); L.salvaOra(); localStorage.setItem('lathely-1', JSON.stringify(d.dati)); location.reload(); }).catch(() => L.avviso('Questo file non è una copia di Lathely', 'ko')); } });
    return { el: [L.testata('Il tuo grado', { indietro: '#impara' }), h('div.grado', h('div.medaglia', L.ico('premio')), h('div', h('h2', g.nome), h('div.barra', h('i', { style: 'width:' + Math.round(f * 100) + '%' })), h('small', g.a ? M.xp + ' punti · ' + (g.a - M.xp) + ' al prossimo grado' : M.xp + ' punti'))),
      h('div.numeri', [[Object.keys(M.fatte).length, 'lezioni'], [nS, 'sfide'], [Object.keys(M.cacce).length, 'errori trovati'], [L.serie(), 'giorni di fila']].map(([n, t]) => h('div', h('b', String(n)), h('small', t)))),
      h('h2.sez', 'Traguardi'), h('div.premi', premi.map(([t, s, ok]) => h('div.premiox' + (ok ? '.ok' : ''), L.ico(ok ? 'premio' : 'bersaglio'), h('b', t), h('small', s)))),
      h('h2.sez', 'Impostazioni'), h('div.lista', scelta('Aspetto', [['auto', 'Automatico'], ['chiaro', 'Chiaro'], ['scuro', 'Scuro']], M.prefs.tema, v => { M.prefs.tema = v; L.tema(); }), scelta('Suoni', [[true, 'Sì'], [false, 'No']], M.prefs.suoni, v => { M.prefs.suoni = v; }), scelta('Vibrazione', [[true, 'Sì'], [false, 'No']], M.prefs.vibra, v => { M.prefs.vibra = v; }),
        h('div.riga-imp', h('span', 'Copia di sicurezza'), h('div.fila', L.tasto('Salva', () => L.esporta('lathely-copia.json', JSON.stringify({ lathely: L.VERSIONE, dati: M }))), L.tasto('Ripristina', () => file.click()), file)), h('div.riga-imp', h('span', 'Ricomincia da zero'), L.tasto('Azzera', () => L.chiedi('Azzerare tutto?', 'Si cancellano punti, lezioni, sfide e programmi salvati. Non si può annullare.', 'Azzera', () => { L.azzeraTutto(); L.vai('#impara'); }), { c: 'pericolo' }))),
      h('p.nota.lunga', 'Lathely ' + L.VERSIONE + '. Funziona senza rete e non raccoglie dati. Il linguaggio è l\'ISO del tornio più diffuso (codici G di tipo A): il manuale della tua macchina ha sempre l\'ultima parola. Programmi e dati di taglio sono indicativi: prima di lavorare davvero, simula e prova in blocco singolo.'), h('p.nota', h('button.legame', { type: 'button', onclick: () => { const f = () => L.foglio('Licenze', h('pre.testo-lic', L.LICENZE)); if (L.LICENZE) return f(); const x = document.createElement('script'); x.src = 'licenze.js'; x.onload = f; document.head.append(x); } }, 'Licenze dei componenti'))] };
  };
})(window);
