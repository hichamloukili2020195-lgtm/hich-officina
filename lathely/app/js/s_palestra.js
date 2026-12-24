// Lathely - palestra a temi, esame a tempo e attestato
(function (radice) {
  'use strict';
  const L = radice.L, h = L.h, M = L.mem;
  const ULTIMI = 20, TOT = 10, bravura = id => { const u = (M.palestra[id] || {}).u || ''; return u.length ? [...u].filter(c => c === '1').length / u.length : null; };
  L.bravura = bravura;
  const segna = (id, ok) => { const t = M.palestra[id] = M.palestra[id] || { n: 0, u: '' }; t.n++; t.u = ((t.u || '') + (ok ? '1' : '0')).slice(-ULTIMI); };
  // i temi da allenare: prima quelli mai provati, poi quelli con piu errori
  L.temiDeboli = () => L.TEMI.map(t => { const b = bravura(t.id), n = ((M.palestra[t.id] || {}).u || '').length; return { t, v: b === null ? 0.5 : b * Math.min(1, 0.6 + n / 50) }; }).sort((a, b) => a.v - b.v).map(x => x.t);

  function elenco() {
    const deb = L.temiDeboli()[0];
    return { el: [L.testata('Palestra', { indietro: '#impara', sotto: 'Esercizi con numeri sempre nuovi. Dieci domande per volta.' }),
      h('a.riprendi', { href: '#palestra/misto' }, h('div', h('small', 'Dieci domande miste'), h('strong', 'Allenati dove serve'), h('span', 'Si comincia da: ' + deb.nome)), h('span.via', L.ico('play'))),
      h('h2.sez', 'Scegli un tema'), h('div.temi', L.TEMI.map(t => { const b = bravura(t.id), n = (M.palestra[t.id] || {}).n || 0; return h('a.tema' + (b >= 0.9 && n >= TOT ? '.ok' : ''), { href: '#palestra/' + t.id }, h('div', h('b', t.nome), h('small', t.sotto)), h('div.voto', b === null ? 'nuovo' : Math.round(b * 100) + '%'), h('div.barra', h('i', { style: 'width:' + Math.round((b || 0) * 100) + '%' }))); })), h('p.nota.lunga', 'La percentuale conta le ultime ' + ULTIMI + ' risposte: chi si allena la vede salire.')] };
  }

  /* ---------- una fila di domande, usata da palestra ed esame ---------- */
  // o: {schede, muto, risposto(ok, scheda), fine(), esci(), testa (nodo a destra)}
  function fila(o) {
    let k = 0; const barra = h('div.prog' + (o.schede.length > 15 ? '.fitta' : ''), o.schede.map(() => h('i'))), corpo = h('div.scheda', { 'aria-live': 'polite' }), piede = h('footer.piedelez'), testa = h('header.testalez', L.tondo('chiudi', 'Esci', o.esci), barra, o.testa || null);
    function mostra() { const c = o.schede[k]; [...barra.children].forEach((b, i) => { b.className = i < k ? (o.muto ? 'fatto' : o.esiti[i] ? 'fatto' : 'sbagliato') : i === k ? 'ora' : ''; }); corpo.className = 'scheda t-' + c.t; corpo.replaceChildren(h('p.occhio', (k + 1) + ' di ' + o.schede.length + (c.tema ? ' · ' + L.TEMI.find(t => t.id === c.tema).nome : ''))); document.getElementById('vista').scrollTop = 0; L.domanda(c, { corpo, piede, seme: o.seme + k * 31, muto: o.muto, risposto: ok => { o.esiti[k] = ok; o.risposto(ok, c); }, dopo: () => { k++; if (k >= o.schede.length) o.fine(); else mostra(); } }); }
    return { testa, corpo, piede, barra, mostra };
  }

  L.schermi.palestra = function (tema) {
    if (!tema || tema !== 'misto' && !L.TEMI.some(t => t.id === tema)) return elenco();
    const seme = Date.now() % 1e9, deb = L.temiDeboli(), schede = L.serieEsercizi(tema === 'misto' ? [deb[0].id, deb[1].id, deb[2].id, deb[3].id, deb[0].id] : tema, TOT, seme), esiti = [];
    const F = fila({ schede, seme, esiti, esci: () => L.vai('#palestra'), risposto: (ok, c) => { segna(c.tema, ok); L.salva(); }, fine: () => {
      const g = esiti.filter(Boolean).length, p = g + (g === TOT ? 5 : 0), sb = schede.filter((c, i) => !esiti[i]); L.punti(p); L.suono('festa'); [...F.barra.children].forEach((b, i) => { b.className = esiti[i] ? 'fatto' : 'sbagliato'; }); F.corpo.className = 'scheda t-fine';
      F.corpo.replaceChildren(h('div.festa', h('div.medaglia', L.ico('peso')), h('h2', g + ' su ' + TOT), h('p', g === TOT ? 'Serie perfetta.' : g >= 8 ? 'Quasi. Rifalla e chiudi la serie.' : 'Guarda qui sotto dove sbagli, poi riprova.'), h('div.premio', '+' + p + ' punti')), ...(sb.length ? [h('h2.sez', 'Da rivedere'), h('div.elenco', sb.map(rivedi))] : []));
      F.piede.replaceChildren(L.tasto('Altri temi', () => L.vai('#palestra')), L.tasto('Ancora dieci', L.rifai, { c: 'grande' })); document.getElementById('vista').scrollTop = 0;
    } });
    return { classe: 'v-lezione', pieno: true, el: [F.testa, F.corpo, F.piede], dopo: F.mostra, indietro: () => { L.vai('#palestra'); return true; } };
  };
  /* ---------- i tuoi errori: tornano subito, poi dopo 1, 3 e 7 giorni ---------- */
  const PAUSE = [1, 3, 7], fra = n => { const d = new Date(); d.setDate(d.getDate() + n); return L.oggi(d); };
  // chiave: il testo della domanda, cosi resta giusta anche se le lezioni cambiano ordine
  const tutte = () => { const o = new Map(); L.LEZIONI.forEach(l => l.c.forEach(c => { if (['quiz', 'numero', 'scrivi', 'ordina', 'tocca'].includes(c.t)) o.set(l.id + '|' + c.d, c); })); return o; };
  L.sbagliata = (c, ok) => { const l = L.LEZIONI.find(l => l.c.includes(c)); if (!l) return; const k = l.id + '|' + c.d, e = M.errori[k]; if (!ok) M.errori[k] = { p: 0, g: L.oggi() }; else if (e) { if (!(e.p >= 0 && e.p < PAUSE.length)) delete M.errori[k]; else M.errori[k] = { p: e.p + 1, g: fra(PAUSE[e.p]) }; } L.salva(); };
  /** Le domande da rifare oggi, la piu vecchia per prima */
  L.daRivedere = () => { const t = tutte(), g = L.oggi(); return Object.entries(M.errori).filter(([k, e]) => t.has(k) && e && e.g <= g).sort((a, b) => a[1].g - b[1].g).map(([k]) => t.get(k)); };
  L.schermi.errori = function () {
    const schede = L.daRivedere().slice(0, TOT), esiti = [], attesa = () => Object.keys(M.errori).length;
    if (!schede.length) return { el: [L.testata('I tuoi errori', { indietro: '#impara', sotto: 'Le domande sbagliate tornano subito, poi dopo 1, 3 e 7 giorni.' }), h('div.invito', L.ico('ok'), h('h2', 'Per oggi hai finito'), h('p', attesa() ? 'Tornano nei prossimi giorni: ' + attesa() : 'Nessuna domanda sbagliata in attesa.'), L.tasto('Vai in palestra', () => L.vai('#palestra'), { c: 'grande' }))] };
    const F = fila({ schede, seme: Date.now() % 1e9, esiti, esci: () => L.vai('#impara'), risposto: (ok, c) => L.sbagliata(c, ok), fine: () => {
      const g = esiti.filter(Boolean).length, sb = schede.filter((c, i) => !esiti[i]); L.punti(g); L.suono('festa'); [...F.barra.children].forEach((b, i) => { b.className = esiti[i] ? 'fatto' : 'sbagliato'; }); F.corpo.className = 'scheda t-fine';
      F.corpo.replaceChildren(h('div.festa', h('div.medaglia', L.ico('gira')), h('h2', g + ' su ' + schede.length), h('p', 'Le domande sbagliate tornano subito, poi dopo 1, 3 e 7 giorni.'), h('div.premio', '+' + g + ' punti')), ...(sb.length ? [h('h2.sez', 'Da rivedere'), h('div.elenco', sb.map(rivedi))] : []));
      const n = L.daRivedere().length; F.piede.replaceChildren(L.tasto('Percorso', () => L.vai('#impara')), n ? L.tasto('Ancora', L.rifai, { c: 'grande' }) : L.tasto('Vai in palestra', () => L.vai('#palestra'), { c: 'grande' })); document.getElementById('vista').scrollTop = 0;
    } });
    return { classe: 'v-lezione', pieno: true, el: [F.testa, F.corpo, F.piede], dopo: F.mostra, indietro: () => { L.vai('#impara'); return true; } };
  };
  const giusta = c => c.t === 'quiz' ? c.o[0] : c.t === 'numero' ? (/^[A-Z]$/.test(c.u) ? c.u + L.it(c.sol) : L.it(c.sol) + ' ' + (c.u || '')) : c.t === 'scrivi' ? c.sol[0] : c.t === 'ordina' ? c.r.join(' → ') : 'X' + c.x + '. Z' + c.z + '.';
  const rivedi = c => h('details.cod', h('summary', h('b', c.d)), L.figuraDi(c), c.cod ? h('pre.codice', { html: c.cod.split('\n').map(L.colora).join('\n') }) : null, h('p', h('b', giusta(c))), h('p', c.s));

  /* ---------- esame ---------- */
  L.schermi.esame = function () {
    const E = L.ESAME, vista = h('div.esame-box'); let ora = 0, via = false, inizio = 0, F = null; const fermo = () => { clearInterval(ora); ora = 0; };
    const e = M.esame, intro = () => h('div', L.testata('Esame', { indietro: '#impara', sotto: 'Trenta domande su tutto il corso.' }),
      e ? h('div.verdetto' + (e.ok ? '.ok' : '.ko'), h('strong', e.ok ? 'Superato: ' + e.giuste + ' su ' + E.domande : 'Ultima prova: ' + e.ultima + ' su ' + E.domande), h('span', e.ok ? 'Puoi rifarlo quando vuoi, l\'attestato resta.' : 'Ne servono ' + E.soglia + '. Allenati in palestra e riprova.')) : null,
      h('div.regole', [['domande', E.domande, 'domande'], ['minuti', E.minuti, 'minuti'], ['soglia', E.soglia, 'giuste per passare']].map(([, n, t]) => h('div', h('b', String(n)), h('small', t)))), h('p.lunga', 'Durante l\'esame non vedi se hai risposto bene: lo scopri alla fine, domanda per domanda. Calcolatrice e tabelle si possono usare, come in officina.'),
      h('div.fila', e && e.ok ? L.tasto('Attestato', attestato, { ico: 'premio' }) : L.tasto('Vai in palestra', () => L.vai('#palestra')), L.tasto(e ? 'Rifai l\'esame' : 'Comincia l\'esame', comincia, { c: 'grande' })));
    function comincia() {
      const seme = Date.now() % 1e9, schede = L.esame(seme), esiti = [], orologio = h('span.orologio', { role: 'timer', 'aria-label': 'Tempo rimasto' }); inizio = Date.now(); via = true;
      const fine = () => { fermo(); via = false; risultato(schede, esiti); }, bat = () => { const r = Math.max(0, E.minuti * 60 - Math.floor((Date.now() - inizio) / 1000)); orologio.textContent = Math.floor(r / 60) + ':' + String(r % 60).padStart(2, '0'); orologio.classList.toggle('poco', r < 120); if (!r) { L.avviso('Tempo finito'); fine(); } };
      F = fila({ schede, seme, esiti, muto: true, esci: esci, testa: orologio, risposto: (ok, c) => { if (c.tema) segna(c.tema, ok); else L.sbagliata(c, ok); }, fine }); vista.replaceChildren(F.testa, F.corpo, F.piede); document.body.dataset.pieno = 'si'; document.getElementById('vista').className = 'v-esame v-lezione'; bat(); ora = setInterval(bat, 500); F.mostra();
    }
    const esci = () => L.chiedi('Uscire dall\'esame?', 'Le risposte date fin qui si perdono e la prova non conta.', 'Esci', () => { fermo(); via = false; L.rifai(); });
    function risultato(schede, esiti) {
      const g = esiti.filter(Boolean).length, ok = g >= E.soglia, min = Math.max(1, Math.round((Date.now() - inizio) / 60000)), p0 = M.esame || {}, primo = ok && !p0.ok; M.esame = { ok: ok || !!p0.ok, giuste: Math.max(g, p0.giuste || 0), ultima: g, g: ok && (!p0.ok || g > p0.giuste) ? L.oggi() : p0.g || L.oggi(), nome: p0.nome || '', prove: (p0.prove || 0) + 1 }; L.punti(primo ? 100 : ok ? 20 : 5); L.salva(); L.suono(ok ? 'festa' : 'errore');
      const sb = schede.filter((c, i) => !esiti[i]); document.body.dataset.pieno = ''; document.getElementById('vista').className = 'v-esame'; vista.replaceChildren(L.testata('Esito', { indietro: '#impara' }), h('div.verdetto' + (ok ? '.ok' : '.ko'), h('strong', g + ' su ' + E.domande + (ok ? ': superato' : ': non ancora')), h('span', ok ? 'In ' + min + ' minuti. Complimenti.' : 'Ne mancano ' + (E.soglia - g) + '. Rivedi queste, poi torna.')),
        h('div.fila', L.tasto('Rifai l\'esame', L.rifai), ok ? L.tasto('Attestato', attestato, { c: 'grande' }) : L.tasto('Vai in palestra', () => L.vai('#palestra'), { c: 'grande' })), ...(sb.length ? [h('h2.sez', 'Domande sbagliate o senza risposta'), h('div.elenco', sb.map(rivedi))] : [])); document.getElementById('vista').scrollTop = 0;
    }
    vista.append(intro());
    return { el: vista, via: fermo, indietro: () => { if (!via) return false; esci(); return true; } };
  };

  /* ---------- attestato: un'immagine da tenere o da mandare ---------- */
  function attestato() {
    const e = M.esame, cv = h('canvas.attestato', { width: 1600, height: 1131, role: 'img', 'aria-label': 'Attestato' }), nome = h('input', { type: 'text', value: e.nome || '', maxlength: 40, placeholder: 'Nome e cognome', 'aria-label': 'Nome', oninput: () => { e.nome = nome.value; L.salva(); dis(); } });
    const dis = () => L.disegnaAttestato(cv, e); L.foglio('Attestato', h('div', h('label.camp', h('span', 'Il tuo nome'), nome), cv, h('p.nota', 'Il nome resta sul telefono: esce solo se condividi l\'immagine.')), { alto: true, piede: [L.tasto('Salva o condividi', () => L.esportaImmagine('attestato-lathely.png', cv), { c: 'primo', ico: 'dividi' })] });
    (document.fonts ? Promise.all(['700 80px "Barlow Condensed"', '500 30px Barlow', '700 30px Codice'].map(f => document.fonts.load(f))) : Promise.resolve()).then(dis, dis);
  }
  L.attestato = attestato;
  L.disegnaAttestato = function (cv, e) {
    const x = cv.getContext('2d'), W = cv.width, H = cv.height, d = String(e.g), data = +d.slice(6) + '.' + d.slice(4, 6) + '.' + d.slice(0, 4), t = (s, y, f, c, no) => { s = no ? s : L.t(s); x.fillStyle = c; x.font = f; let q = +/(\d+)px/.exec(f)[1]; while (x.measureText(s).width > 1240 && q > 14) x.font = f.replace(/\d+px/, --q + 'px'); x.fillText(s, W / 2, y); };
    x.fillStyle = '#f7f9f6'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(29,92,77,.12)'; x.lineWidth = 1.5; for (let r = 60; r < 1500; r += 22) { x.beginPath(); x.arc(W, H * 1.05, r, 0, 7); x.stroke(); }
    // la barra a sinistra e un albero tornito
    let y = 0; for (const [q, l] of [[190, 150], [230, 10], [250, 171], [210, 150], [250, 10], [170, 170], [210, 10], [230, 170], [190, 160], [150, 130]].map(a => [a[0] * 0.55, a[1]])) { const g = x.createLinearGradient(110 - q / 2, 0, 110 + q / 2, 0); [[0, '#5b6970'], [0.3, '#f4f8f9'], [0.48, '#c4d0d4'], [0.85, '#6b7980'], [1, '#46525a']].forEach(([o, c]) => g.addColorStop(o, c)); x.fillStyle = g; x.fillRect(110 - q / 2, y, q, l + 1); y += l; }
    x.save(); x.translate(80, 0); x.textAlign = 'center'; t('LATHELY', 170, '700 44px "Barlow Condensed",sans-serif', '#1d5c4d'); t('Attestato', 300, '700 130px "Barlow Condensed",sans-serif', '#13211d'); t('di programmazione del tornio a controllo numerico', 360, '500 34px Barlow,sans-serif', '#4b5e57');
    let n = (e.nome || '').trim() || '……………………………', f = 92; do { x.font = '700 ' + f + 'px "Barlow Condensed",sans-serif'; f -= 4; } while (x.measureText(n).width > 1150 && f > 40); t(n, 540, x.font, '#13211d', true); x.fillStyle = '#ff6a2b'; x.fillRect(W / 2 - 160, 580, 320, 6);
    t('ha superato l\'esame finale con ' + e.giuste + ' risposte giuste su ' + L.ESAME.domande, 660, '500 36px Barlow,sans-serif', '#13211d'); t('coordinate · cicli · filetti · correttori · misure · tolleranze', 715, '500 28px Barlow,sans-serif', '#4b5e57');
    t('G01 X' + e.giuste + '. Z-' + L.ESAME.domande + '. F0.1', 830, '700 34px Codice,monospace', '#1d5c4d'); t(data, 925, '700 40px "Barlow Condensed",sans-serif', '#13211d'); t('Prova di allenamento fatta con l\'app: non è un titolo di studio né un\'abilitazione professionale.', 1040, '500 24px Barlow,sans-serif', '#4b5e57'); x.restore();
  };
  /** Immagine da una tela: su Android salva o condividi, altrove si scarica */
  L.esportaImmagine = function (nome, cv) {
    const dati = cv.toDataURL('image/png'), A = radice.Android;
    if (A && A.condividiImmagine) { const f = L.foglio('Immagine', h('div.elenco', h('button.voce', { type: 'button', onclick: () => { f.chiudi(); A.salvaImmagine(nome, dati.split(',')[1]); } }, L.ico('salva'), h('b', 'Salva sul telefono'), L.ico('avanti')), h('button.voce', { type: 'button', onclick: () => { f.chiudi(); A.condividiImmagine(nome, dati.split(',')[1]); } }, L.ico('dividi'), h('b', 'Condividi con un\'altra app'), L.ico('avanti')))); return; }
    const a = h('a', { href: dati, download: nome }); document.body.append(a); a.click(); a.remove();
  };
})(window);
