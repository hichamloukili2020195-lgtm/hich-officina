// ===== Hich-Officina: tabella utensili, pezzi (attrezzaggio, note, foto, misure), copia di sicurezza =====
(function () {
  'use strict';
  const A = window.App, O = A.O, el = A.el, esc = A.esc, fmt = A.fmt;
  // La tabella sta in mem.tabellaUt. (2.4.0 la metteva in mem.utensili, dove la schermata "Utensili e dati di taglio"
  // tiene i suoi campi: si recupera da li se e una lista.)
  const utensili = () => {
    if (!Array.isArray(A.mem.tabellaUt)) {
      A.mem.tabellaUt = Array.isArray(A.mem.utensili) ? A.mem.utensili : [];
      if (Array.isArray(A.mem.utensili)) delete A.mem.utensili;
      A.salva();
    }
    return A.mem.tabellaUt;
  };
  A.tabellaUt = utensili;
  const pezzi = () => (A.mem.pezzi = A.mem.pezzi || []);
  const oggi = A.oggi;
  // l'origine con cui nasce un pezzo: scritta in italiano dalle versioni prima della 2.82.2, si traduce ancora
  const ORIGINE_NUOVA = 'G54: spigolo in basso a sinistra, Z0 sulla faccia sopra', ORIGINI_APP = [ORIGINE_NUOVA, 'Z0 sulla faccia in testa', 'G54: spigolo in basso a sinistra, Z0 sopra il finito'];
  let conferme = {};
  const conferma = (chiave, testo) => {
    if (conferme[chiave]) { delete conferme[chiave]; return true; }
    conferme[chiave] = true; A.avviso(testo || 'Premi ancora per confermare'); setTimeout(() => { delete conferme[chiave]; }, 3000); return false;
  };

  // ----- tabella utensili -----
  A.schermi.tabellaUtensili = {
    titolo: 'Tabella utensili',
    render(m) {
      const L = utensili().slice().sort((a, b) => Number(a.t) - Number(b.t));
      if (!L.length) m.appendChild(A.vuoto('Nessun utensile.<br>Aggiungi i tuoi: poi in Nuovo programma ISO li scegli e si riempiono numero T, diametro e taglienti.', 'utensile'));
      const lista = el('div', { class: 'elenco' });
      L.forEach(u => lista.appendChild(el('button', { class: 'elem', onclick: () => { A.param.utensile = u.id; A.vai('utensile'); } }, [
        el('span', { class: 'ic', testo: 'T' + u.t }), el('span', { class: 't' }, [el('b', { testo: A.descrUt(u) }), el('small', { testo: A.scritto(u.note || '') })]),
        el('span', { class: 'fine', html: A.icona('modifica') })])));
      m.appendChild(lista);
      m.appendChild(el('div', { class: 'pulsanti' }, [el('button', { class: 'pul', html: A.icona('piu') + 'Aggiungi utensile', onclick: () => {
        const usati = utensili().map(x => Number(x.t));
        let t = 1; while (usati.includes(t)) t++;
        const u = { id: 'u' + Date.now(), t, tipo: 'fresa', d: 10, z: 3, l: 50, nome: '', note: '' };
        utensili().push(u); A.salva(); A.param.utensile = u.id; A.vai('utensile');
      } })]));
      if (L.length) m.appendChild(el('div', { class: 'pulsanti' }, [el('button', { class: 'pul sec', html: A.icona('condividi') + 'Condividi la tabella', onclick: () => {
        const testo = 'T;' + ['Tipo', 'Nome', 'Diametro', 'Lunghezza', 'Taglienti', 'Raggio punta', 'Passo', 'Note'].map(A.trad).join(';') + '\n' + L.map(u => [u.t, A.trad((O.UTENSILI.find(x => x[0] === u.tipo) || [0, u.tipo])[1]), u.nome, u.d, u.l, u.z, u.r, u.passo, u.note].map(x => String(x === undefined ? '' : x).replace(/;/g, ',')).join(';')).join('\n');
        A.condividiFile('tabella-utensili.csv', (/[^\x00-\x7F]/.test(testo) ? '\uFEFF' : '') + testo, 'text/csv');   // il segno iniziale dice ai fogli di calcolo che le lettere accentate e non latine sono in UTF-8
      } })]));
    }
  };
  A.schermi.utensile = {
    titolo: 'Utensile', preferibile: false,
    render(m) {
      const u = utensili().find(x => x.id === A.param.utensile);
      if (!u) { A.vai('tabellaUtensili'); return; }
      const v = Object.assign({}, u);
      const pan = el('div', { class: 'pannello' }), msg = el('div');
      m.append(pan, msg);
      A.modulo(pan, [{ id: 't', et: 'Numero T', sub: 'posto nel magazzino o sulla torretta' }, { id: 'tipo', et: 'Tipo', tipo: 'scelta', scelte: O.UTENSILI },
        { id: 'nome', et: 'Nome', sub: 'es. fresa 3 taglienti alluminio', tipo: 'testo' }, { id: 'd', et: 'Diametro', u: 'mm' },
        { id: 'l', et: 'Lunghezza sporgente', u: 'mm' }, { id: 'z', et: 'Taglienti', u: 'z' }, { id: 'r', et: 'Raggio punta / spigolo', u: 'mm' },
        { id: 'passo', et: 'Passo', u: 'mm', se: x => x.tipo === 'maschio' || x.tipo === 'insertoFil' }, { id: 'note', et: 'Note', tipo: 'testo', largo: true }], v, () => {});
      m.appendChild(el('div', { class: 'pulsanti' }, [el('button', { class: 'pul', html: A.icona('salvati') + 'Salva', onclick: () => {
        const t = Math.round(O.num(v.t));
        if (!(t >= 0 && t <= 9999)) { msg.innerHTML = '<p class="errore">Numero T da 0 a 9999.</p>'; return; }
        if (utensili().some(x => x.id !== u.id && Number(x.t) === t)) { msg.innerHTML = '<p class="errore">Il T' + t + ' è già nella tabella.</p>'; return; }
        if (!/^(inserto|lamaGole)/.test(v.tipo) && !(O.num(v.d) > 0)) { msg.innerHTML = '<p class="errore">Scrivi il diametro.</p>'; return; }
        Object.assign(u, { t, tipo: v.tipo, nome: String(v.nome || '').trim(), d: O.num(v.d) || '', l: O.num(v.l) || '', z: Math.round(O.num(v.z)) || '', r: O.num(v.r) || '', passo: O.num(v.passo) || '', note: String(v.note || '') });
        A.salva(); A.avviso('Utensile salvato'); A.vai('tabellaUtensili');
      } })]));
      m.appendChild(el('div', { class: 'pulsanti' }, [el('button', { class: 'pul peric', html: A.icona('cestino') + 'Elimina', onclick: () => {
        if (!conferma('ut' + u.id, 'Premi ancora Elimina per confermare')) return;
        A.eliminaVoce('tabellaUt', utensili().find(x => x.id === u.id), 'Utensile eliminato'); A.vai('tabellaUtensili');
      } })]));
    }
  };
  /** Le scelte per il campo "Dalla tabella" di Nuovo programma ISO, filtrate per tipo. */
  A.scelteTabella = tipi => [['', utensili().length ? '— scegli dalla tabella —' : 'Tabella utensili vuota']].concat(utensili()
    .filter(u => !tipi || tipi.includes(u.tipo)).sort((a, b) => a.t - b.t).map(u => [u.id, 'T' + u.t + ' ' + A.descrUt(u)]));
  A.utensileDa = id => utensili().find(x => x.id === id);

  // ----- tolleranze scritte a mano -----
  const leggiTolleranza = O.leggiTolleranza;
  A.leggiTolleranza = leggiTolleranza;
  /** Esito di una misura: {ok, scarto (mm, rispetto al limite superato), testo}. */
  function esitoMisura(nom, tol, misurato) {
    if (!(isFinite(misurato))) return null;
    const max = nom + tol.sup, min = nom + tol.inf;
    if (misurato > max + 1e-9) return { ok: false, alto: true, scarto: misurato - max, testo: 'FUORI: alta di ' + fmt(misurato - max, 3) };
    if (misurato < min - 1e-9) return { ok: false, alto: false, scarto: min - misurato, testo: 'FUORI: bassa di ' + fmt(min - misurato, 3) };
    const meta = (max + min) / 2;
    return { ok: true, scarto: misurato - meta, testo: 'BUONA (' + (misurato - meta >= 0 ? '+' : '') + fmt(misurato - meta, 3) + ' dal centro)' };
  }
  A.esitoMisura = esitoMisura;
  O.esitoMisura = esitoMisura;

  // ----- pezzi -----
  A.schermi.pezzi = {
    titolo: 'Pezzi e attrezzaggio',
    render(m) {
      const L = pezzi();
      if (!L.length) m.appendChild(A.vuoto('Nessun pezzo.<br>Un pezzo tiene insieme programmi, utensili, origine, note, foto e misure da controllare.', 'galleria'));
      const V = A.sezione('pezziVista');
      if (!['', ...STATI.map(x => x[0])].includes(V.stato)) V.stato = '';
      const cerca = el('input', { type: 'search', id: 'f-cercaPezzi', placeholder: 'Cerca: nome, cliente, commessa, codice, materiale, note', value: V.q || '', 'aria-label': 'Cerca un pezzo', autocomplete: 'off' });
      const chipStato = el('div', { class: 'chips', id: 'pezzi-stati' });
      const lista = el('div', { class: 'elenco', id: 'pezzi-elenco' });
      const disegnaL = () => {
        const q = (V.q || '').trim().toLowerCase();
        chipStato.querySelectorAll('.chip').forEach(b => b.classList.toggle('attiva', b.dataset.id === V.stato));
        lista.innerHTML = '';
        const F = L.filter(p => (!V.stato || (p.stato || 'dafare') === V.stato) && (!q || Lingua.trova(q, [A.scrittoMat({ n: p.materiale })], [p.nome, p.disegno, p.cliente, p.commessa, p.note, p.grezzo])));
        F.forEach(p => lista.appendChild(el('button', { class: 'elem', onclick: () => { A.param.pezzo = p.id; A.vai('pezzo'); } }, [
          el('span', { class: 'ic', html: A.icona('galleria') }), el('span', { class: 't' }, [el('b', { testo: p.nome ? A.scritto(p.nome) : 'Pezzo' }),
            el('small', { testo: [A.scritto(p.cliente), p.commessa ? 'comm. ' + A.scritto(p.commessa) : '', A.scritto(p.disegno), A.scrittoMat({ n: p.materiale }), (STATI.find(x => x[0] === (p.stato || 'dafare')) || [])[1], ((p.programmi || []).length === 1 ? '1 programma' : (p.programmi || []).length + ' programmi'), (p.foto || []).length + ' foto'].filter(Boolean).join(' · ') })]),
          el('span', { class: 'fine', html: A.icona('avanti') })])));
        if (L.length && !F.length) lista.appendChild(el('div', { class: 'vuoto', testo: 'Nessun pezzo corrisponde.' }));
      };
      if (L.length > 3) m.appendChild(el('div', { class: 'ctrl', style: 'margin-bottom:10px' }, [cerca]));
      if (L.length) { [['', 'Tutti']].concat(STATI).forEach(([k, t]) => chipStato.appendChild(el('button', { class: 'chip', 'data-id': k, testo: t, onclick: () => { V.stato = k; A.salva(); disegnaL(); } }))); m.appendChild(chipStato); }
      cerca.addEventListener('input', () => { V.q = cerca.value; A.salva(); disegnaL(); });
      disegnaL();
      m.appendChild(lista);
      m.appendChild(el('div', { class: 'pulsanti' }, [el('button', { class: 'pul', html: A.icona('piu') + 'Nuovo pezzo', onclick: () => {
        const p = { id: 'p' + Date.now(), nome: A.trad('Pezzo ' + (L.length + 1)), disegno: '', materiale: '', grezzo: '', origine: A.trad(ORIGINE_NUOVA), fissaggio: '', note: '', programmi: [], foto: [], misure: [], controlli: [], data: oggi() };
        pezzi().unshift(p); A.salva(); A.param.pezzo = p.id; A.vai('pezzo');
      } })]));
    }
  };
  /** Etichetta da stampare o salvare: il codice QR con nome, cliente, commessa e codice del pezzo (si legge con qualsiasi lettore). */
  function etichettaQR(p) {
    const s = A.scritto, righe = [p.nome ? s(p.nome) : 'Pezzo', p.cliente ? 'Cliente: ' + s(p.cliente) : '', p.commessa ? 'Commessa: ' + s(p.commessa) : '', p.disegno ? 'Disegno: ' + s(p.disegno) : '', p.materiale ? 'Materiale: ' + A.scrittoMat({ n: p.materiale }) : '', p.quantita ? 'Quantità: ' + p.quantita : ''].filter(Boolean).map(A.trad);
    const q = O.qrMatrice(righe.join('\n'));
    document.querySelectorAll('.etichetta-qr').forEach(x => x.remove());
    const box = el('div', { class: 'etichetta-qr', role: 'dialog', 'aria-label': 'Etichetta con codice QR', style: 'position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px' });
    const carta = el('div', { class: 'pannello', style: 'max-width:420px;width:100%;max-height:92vh;overflow:auto;padding:16px' });
    box.appendChild(carta);
    const chiudi = () => box.remove();
    carta.appendChild(el('div', { class: 'sez', testo: 'Etichetta del pezzo' }));
    if (q.errore) carta.appendChild(el('p', { class: 'errore', id: 'qr-msg', testo: q.errore + ' Accorcia i dati del pezzo.' }));
    else {
      const k = 6, tela = el('canvas', { id: 'qr-tela', 'aria-label': 'Codice QR del pezzo', style: 'display:block;margin:8px auto;max-width:100%;background:#fff' });
      tela.width = (q.n + 8) * k; tela.height = (q.n + 8) * k + 26 * (righe.length + 1);
      const g = tela.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, tela.width, tela.height); g.fillStyle = '#000';
      for (let r = 0; r < q.n; r++) for (let c = 0; c < q.n; c++) if (q.m[r][c]) g.fillRect((c + 4) * k, (r + 4) * k, k, k);
      g.font = '600 18px sans-serif'; g.textAlign = 'center'; righe.forEach((t, i) => g.fillText(t.slice(0, 40), tela.width / 2, (q.n + 8) * k + 12 + i * 24));
      carta.appendChild(tela);
      const nomePng = 'etichetta-' + String(p.nome || 'pezzo').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.png';
      carta.appendChild(el('div', { class: 'pulsanti' }, [el('button', { class: 'pul', id: 'qr-condividi', html: A.icona('condividi') + 'Condividi', onclick: () => A.condividiBin(nomePng, tela.toDataURL('image/png').split(',')[1], 'image/png') }), el('button', { class: 'pul sec', id: 'qr-salva', html: A.icona('salva') + 'Salva come immagine', onclick: () => A.scaricaBin('etichetta-' + String(p.nome || 'pezzo').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.png', tela.toDataURL('image/png').split(',')[1], 'image/png') })]));
    }
    carta.appendChild(el('div', { class: 'pulsanti' }, [el('button', { class: 'pul sec', id: 'qr-x', testo: 'Chiudi', onclick: chiudi })]));
    document.body.appendChild(box);
  }
  A.schermi.pezzo = {
    titolo: 'Pezzo', preferibile: false,
    render(m) {
      const p = pezzi().find(x => x.id === A.param.pezzo);
      if (!p) { A.vai('pezzi'); return; }
      const pan = el('div', { class: 'pannello' });
      m.append(el('div', { class: 'sez', testo: 'Dati del pezzo' }), pan);
      A.modulo(pan, [{ id: 'nome', et: 'Nome', tipo: 'testo' }, { id: 'cliente', et: 'Cliente', tipo: 'testo' }, { id: 'commessa', et: 'Commessa / ordine', tipo: 'testo' }, { id: 'stato', et: 'Stato', tipo: 'scelta', scelte: STATI }, { id: 'quantita', et: 'Quantità', sub: 'pezzi da fare', v: 1 }, { id: 'disegno', et: 'Disegno / codice', tipo: 'testo' },
        { id: 'materiale', et: 'Materiale', tipo: 'testo' }, { id: 'grezzo', et: 'Grezzo', sub: 'es. 100 x 60 x 25 oppure D40 x 80', tipo: 'testo' },
        { id: 'origine', et: 'Origine', tipo: 'testo', largo: true }, { id: 'origTipo', et: 'Posizione dell\'origine (schema nel foglio)', tipo: 'scelta', scelte: ORIGINI }, { id: 'fissaggio', et: 'Fissaggio', sub: 'morsa, griffe, attrezzatura...', tipo: 'testo', largo: true }, { id: 'sporg', et: 'Sporgenza dal serraggio', u: 'mm', sub: 'quanto il pezzo esce dalla morsa o dalle griffe' },
        { id: 'note', et: 'Note', tipo: 'area', righe: 4 }], p, () => {});
      m.appendChild(el('div', { class: 'pulsanti' }, [el('button', { class: 'pul sec', id: 'pezzo-qr', html: A.icona('galleria') + 'Etichetta con codice QR', onclick: () => etichettaQR(p) }),
        el('button', { class: 'pul sec', id: 'pezzo-condividi', html: A.icona('condividi') + 'Condividi la scheda', onclick: () => {
          const s = A.scritto, righe = [p.nome ? s(p.nome) : 'Pezzo', p.cliente ? 'Cliente: ' + s(p.cliente) : '', p.commessa ? 'Commessa: ' + s(p.commessa) : '', p.stato ? 'Stato: ' + ((STATI.find(x => x[0] === p.stato) || [])[1] || p.stato) : '', p.quantita ? 'Quantità: ' + p.quantita : '', p.disegno ? 'Disegno / codice: ' + s(p.disegno) : '', p.materiale ? 'Materiale: ' + A.scrittoMat({ n: p.materiale }) : '', p.grezzo ? 'Grezzo: ' + s(p.grezzo) : '', p.origine ? 'Origine: ' + s(p.origine, ORIGINI_APP) : '', p.fissaggio ? 'Fissaggio: ' + s(p.fissaggio) : '', p.note ? 'Note: ' + s(p.note) : '', 'Programmi: ' + (p.programmi || []).map(id => ((A.mem.salvati || []).find(x => x.id === id) || {}).nome).filter(Boolean).join(', ')].filter(Boolean);
          A.condividi('scheda-' + String(p.nome || 'pezzo').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.txt', righe.concat('', '(Dati indicativi: controllali prima di lavorare)').map(A.trad).join('\n'));
        } })]));
      // programmi collegati
      m.appendChild(el('div', { class: 'sez', testo: 'Programmi' }));
      const progBox = el('div', { class: 'elenco' });
      m.appendChild(progBox);
      const salvati = A.mem.salvati || [];
      const disegnaProg = () => {
        progBox.innerHTML = '';
        (p.programmi || []).forEach(id => {
          const s = salvati.find(x => x.id === id);
          if (!s) return;
          progBox.appendChild(el('div', { style: 'display:flex;gap:6px;align-items:center' }, [
            el('button', { class: 'elem', style: 'flex:1;min-width:0', onclick: () => { A.param.listato = { righe: s.righe, nome: s.nome, tipo: s.tipo, idSalvato: s.id, tabella: s.tabella, iso: s.iso || null, ling: s.ling || 'iso', modificato: !s.iso && s.ling && s.ling !== 'iso' }; A.vai('listato'); } }, [
              el('span', { class: 'ic', testo: s.tipo === 'tornio' ? 'T' : 'F' }), el('span', { class: 't' }, [el('b', { testo: A.scritto(s.titolo || s.nome) }), el('small', { testo: s.nome + ' · ' + s.righe.length + ' righe' })])]),
            el('button', { class: 'icona-pul', 'aria-label': 'Togli dal pezzo', html: A.icona('cestino'), onclick: () => { p.programmi = p.programmi.filter(x => x !== id); A.salva(); disegnaProg(); } })]));
        });
        const liberi = salvati.filter(s => !(p.programmi || []).includes(s.id));
        if (liberi.length) {
          const sel = el('select', { id: 'f-aggiungiProg' }, [el('option', { value: '', testo: '+ Collega un programma salvato' })].concat(liberi.map(s => el('option', { value: String(s.id), testo: s.nome + ' ' + A.scritto(s.titolo || '') }))));
          sel.addEventListener('change', () => { if (!sel.value) return; p.programmi = (p.programmi || []).concat(Number(sel.value)); A.salva(); disegnaProg(); });
          progBox.appendChild(el('div', { class: 'ctrl' }, [sel]));
        } else if (!(p.programmi || []).length) progBox.appendChild(A.info('Nessun programma salvato da collegare: genera un programma e premi Tieni.'));
      };
      disegnaProg();
      // foto
      m.appendChild(el('div', { class: 'sez', testo: 'Foto' }));
      const fotoBox = el('div', { class: 'foto-griglia' });
      m.append(fotoBox, A.pulsantiFoto({ id: 'f-foto', multiple: true, dopo: async files => {
        for (const f of files) {
          try { const id = await A.riduciFoto(f); p.foto = (p.foto || []).concat(id); A.salva(); } catch (e) { A.avviso('Foto non aggiunta: ' + e.message); }
        }
        disegnaFoto();
      } }));
      const disegnaFoto = () => {
        fotoBox.innerHTML = '';
        (p.foto || []).forEach(id => {
          const img = el('img', { alt: 'Foto del pezzo', loading: 'lazy' });
          A.Foto.prendi(id).then(d => { if (d) img.src = d; });
          const dd = (p.dida || {})[id];
          fotoBox.appendChild(el('button', { class: 'foto', 'aria-label': 'Apri la foto' + (dd ? ': ' + dd : ''), onclick: () => apriFoto(id, img.src) }, [img, dd ? el('span', { class: 'foto-dida', testo: dd }) : null].filter(Boolean)));
        });
      };
      const apriFoto = (id, src) => {
        const vel = el('div', { class: 'velo', onclick: e => { if (e.target === vel) vel.remove(); } }, [
          el('img', { src, alt: 'Foto del pezzo' }),
          el('div', { class: 'chips foto-chips', role: 'group', 'aria-label': 'Didascalia della foto' }, [''].concat(DIDA).map(t => el('button', { class: 'chip' + (((p.dida || {})[id] || '') === t ? ' attiva' : ''), 'data-dida': t, testo: t || 'Nessuna', onclick: () => { p.dida = p.dida || {}; if (t) p.dida[id] = t; else delete p.dida[id]; A.salva(); vel.remove(); disegnaFoto(); } }))),
          el('div', { class: 'pulsanti' }, [el('button', { class: 'pul sec', testo: 'Chiudi', onclick: () => vel.remove() }),
            el('button', { class: 'pul peric', html: A.icona('cestino') + 'Elimina', onclick: () => {
              if (!conferma('foto' + id, 'Premi ancora per eliminare la foto')) return;
              const prima = p.foto.slice(); p.foto = p.foto.filter(x => x !== id); A.salva(); vel.remove(); disegnaFoto(); A.avvisoAnnulla('Foto eliminata', () => { p.foto = prima; });
            } })])]);
        document.body.appendChild(vel);
      };
      disegnaFoto();
      // misure
      m.appendChild(el('div', { class: 'sez', testo: 'Misure da controllare' }));
      const misBox = el('div', { class: 'pannello pieno' });
      m.appendChild(misBox);
      const disegnaMisure = () => {
        misBox.innerHTML = '';
        misBox.appendChild(el('div', { class: 'par-riga mis', style: 'font-size:11.5px;color:var(--tenue)' }, [el('span', { testo: 'Quota' }), el('span', { testo: 'Nominale' }), el('span', { testo: 'Toll.' }), el('span')]));
        (p.misure || []).forEach((q, i) => {
          const N = el('input', { value: q.nome || '', 'aria-label': 'Nome quota ' + (i + 1), autocomplete: 'off' });
          const V = el('input', { value: q.nominale === undefined ? '' : String(q.nominale), inputmode: 'decimal', 'aria-label': 'Nominale ' + (i + 1) });
          const T = el('input', { value: q.toll || '', 'aria-label': 'Tolleranza ' + (i + 1), autocomplete: 'off', spellcheck: 'false' });
          N.addEventListener('input', () => { q.nome = N.value; A.salva(); });
          V.addEventListener('input', () => { q.nominale = V.value; A.salva(); });
          T.addEventListener('input', () => { q.toll = T.value; A.salva(); });
          misBox.appendChild(el('div', { class: 'par-riga mis' }, [N, V, T, el('button', { class: 'icona-pul', 'aria-label': 'Togli quota', html: A.icona('cestino'), onclick: () => { p.misure.splice(i, 1); A.salva(); disegnaMisure(); A.avvisoAnnulla('Quota tolta', () => { p.misure.splice(i, 0, q); }); } })]));
        });
        misBox.appendChild(el('button', { class: 'pul sec', style: 'margin-top:6px', html: A.icona('piu') + 'Aggiungi quota', onclick: () => {
          p.misure = (p.misure || []).concat({ nome: A.trad('Quota ' + ((p.misure || []).length + 1)), nominale: '', toll: '' }); A.salva(); disegnaMisure();
        } }));
        misBox.appendChild(el('p', { class: 'leggenda', style: 'margin:8px 0 0', testo: 'Tolleranza: H7, g6, ±0,05 oppure +0,1 -0,05.' }));
      };
      disegnaMisure();
      m.appendChild(el('div', { class: 'pulsanti' }, [el('button', { class: 'pul', html: A.icona('tolleranza') + 'Controlla le misure', onclick: () => { A.vai('misure'); } })]));
      m.appendChild(el('div', { class: 'pulsanti' }, [el('button', { class: 'pul', id: 'pezzo-foglio', html: A.icona('tabella') + 'Foglio di attrezzaggio', onclick: () => foglio(p) })]));
      m.appendChild(el('div', { class: 'pulsanti' }, [el('button', { class: 'pul peric', html: A.icona('cestino') + 'Elimina il pezzo', onclick: () => {
        if (!conferma('pezzo' + p.id, 'Premi ancora per eliminare il pezzo')) return;
        A.eliminaVoce('pezzi', pezzi().find(x => x.id === p.id), 'Pezzo eliminato'); A.vai('pezzi');   // le foto si tolgono piu tardi, quando non servono piu (schermi_fiducia.js)
      } })]));
    }
  };

  // ----- controllo misure -----
  A.schermi.misure = {
    titolo: 'Controllo misure', preferibile: false,
    render(m) {
      const p = pezzi().find(x => x.id === A.param.pezzo);
      if (!p) { A.vai('pezzi'); return; }
      const Q = (p.misure || []).filter(q => O.num(q.nominale) > 0 || O.num(q.nominale) === 0 && String(q.nominale).trim() !== '');
      if (!Q.length) { m.appendChild(el('div', { class: 'vuoto', html: 'Nessuna quota.<br>Aggiungile nel pezzo: nome, nominale e tolleranza.' })); return; }
      m.appendChild(el('div', { class: 'sez', testo: A.scritto(p.nome) }));
      const valori = {};
      const righe = [];
      const pan = el('div', { class: 'pannello' });
      m.appendChild(pan);
      Q.forEach((q, i) => {
        const nom = O.num(q.nominale), tol = leggiTolleranza(nom, q.toll);
        const ing = el('input', { id: 'f-mis' + i, inputmode: 'decimal', autocomplete: 'off', placeholder: 'misurata' });
        const esito = el('div', { class: 'esito' });
        const limiti = tol.errore ? tol.errore : fmt(nom + tol.inf, 3) + ' … ' + fmt(nom + tol.sup, 3);
        pan.appendChild(el('div', { class: 'riga-campo' }, [el('label', { for: 'f-mis' + i }, [q.nome ? A.scritto(q.nome) : 'Quota ' + (i + 1), el('small', { testo: fmt(nom, 3) + ' ' + (q.toll || '') + ' → ' + limiti })]),
          el('div', { style: 'flex:0 1 52%;min-width:120px;display:flex;flex-direction:column;gap:4px' }, [el('div', { class: 'ctrl' }, [ing, el('span', { class: 'u', testo: 'mm' })]), esito])]));
        ing.addEventListener('input', () => {
          valori[i] = O.num(ing.value);
          const e = tol.errore ? null : esitoMisura(nom, tol, valori[i]);
          esito.textContent = e ? e.testo : '';
          esito.className = 'esito ' + (e ? (e.ok ? 'buona' : 'fuori') : '');
          corr.hidden = !e;
        });
        const corr = el('button', { class: 'pul sec', style: 'padding:7px 10px;font-size:13px', hidden: true, testo: 'Correttore', onclick: () => { A.param.correttore = { caso: p.modo === 'fresa' ? 'fresaEst' : 'tornioEst', nominale: String(q.nominale), toll: q.toll || '', misurata: ing.value }; A.vai('correttore'); } });
        esito.after(corr);
        righe.push({ q, nom, tol });
      });
      m.appendChild(el('div', { class: 'pulsanti' }, [el('button', { class: 'pul', html: A.icona('salvati') + 'Salva il controllo', onclick: () => {
        const voce = { data: window.Lingua.data(null, true), valori: righe.map((r, i) => ({ nome: r.q.nome, misurato: isFinite(valori[i]) ? valori[i] : null, ok: isFinite(valori[i]) && !r.tol.errore ? esitoMisura(r.nom, r.tol, valori[i]).ok : null })) };
        p.controlli = [voce].concat(p.controlli || []).slice(0, 30); A.salva(); A.avviso('Controllo salvato'); A.ridisegna();
      } })]));
      if ((p.controlli || []).length) {
        m.appendChild(el('div', { class: 'sez', testo: 'Controlli fatti' }));
        m.appendChild(el('div', { class: 'pannello', style: 'padding:4px 8px', html: '<div class="scorri"><table><tr><th>Data</th>' + Q.map(q => '<th>' + esc(A.scritto(q.nome || '')) + '</th>').join('') + '</tr>' +
          p.controlli.map(c => '<tr><td>' + esc(c.data) + '</td>' + Q.map(q => { const v = c.valori.find(x => x.nome === q.nome); return '<td class="' + (v && v.ok === false ? 'fuori' : '') + '">' + (v && v.misurato !== null ? fmt(v.misurato, 3) : '') + '</td>'; }).join('') + '</tr>').join('') + '</table></div>' }));
      }
    }
  };

  // ----- foglio di attrezzaggio -----
  const DIDA = ['Morsa', 'Origine', 'Utensili', 'Pezzo', 'Altro'];
  const STATI = [['dafare', 'Da fare'], ['inlav', 'In lavorazione'], ['finito', 'Finito'], ['consegnato', 'Consegnato']];
  const ORIGINI = [['bs', 'Angolo in basso a sinistra'], ['as', 'Angolo in alto a sinistra'], ['c', 'Centro del pezzo']];
  /** Schema dell'origine in SVG: dall'alto per la fresa, di lato per il tornio. */
  function schemaOrigine(p) {
    const nums = String(p.grezzo || '').replace(/,/g, '.').match(/\d+(?:\.\d+)?/g) || [];
    const d = p.dim || {};
    if (p.modo === 'tornio') {
      const dg = Number(d.dg) || Number(nums[0]) || 40, lg = Number(d.lg) || Number(nums[1]) || 80, k = Math.min(200 / lg, 80 / dg), w = lg * k, h = dg * k, x0 = 60, y0 = 20;
      return '<svg viewBox="0 0 340 130" width="340" height="130" role="img" aria-label="Schema dell\'origine al tornio"><rect x="' + x0 + '" y="' + y0 + '" width="' + w + '" height="' + h + '" fill="#dfe8f5" stroke="#1f3a66"/>' +
        '<rect x="14" y="' + (y0 - 8) + '" width="' + (x0 - 14) + '" height="' + (h + 16) + '" fill="#bbb" stroke="#555"/><text x="18" y="' + (y0 + h / 2 + 3) + '" font-size="9" fill="#333">griffe</text>' +
        '<line x1="8" y1="' + (y0 + h / 2) + '" x2="' + (x0 + w + 30) + '" y2="' + (y0 + h / 2) + '" stroke="#999" stroke-dasharray="6 3 1 3"/>' +
        '<line x1="' + (x0 + w) + '" y1="' + (y0 - 12) + '" x2="' + (x0 + w) + '" y2="' + (y0 + h + 12) + '" stroke="#d33" stroke-width="1.6"/><text x="' + (x0 + w - 10) + '" y="' + (y0 + h + 24) + '" font-size="10" fill="#d33">Z0 faccia</text>' +
        '<text x="' + (x0 + w + 6) + '" y="' + (y0 + h / 2 - 4) + '" font-size="9" fill="#555">asse X0</text>' +
        '<text x="' + (x0 + w / 2 - 22) + '" y="' + (y0 + 12) + '" font-size="9" fill="#1f3a66">Ø' + dg + ' · L' + lg + '</text></svg>';
    }
    const lx = Number(d.lx) || Number(nums[0]) || 100, ly = Number(d.ly) || Number(nums[1]) || 60, k = Math.min(220 / lx, 110 / ly), w = lx * k, h = ly * k, x0 = 50, y0 = 14;
    const tipo = ORIGINI.some(q => q[0] === p.origTipo) ? p.origTipo : 'bs';
    const ox = tipo === 'c' ? x0 + w / 2 : x0, oy = tipo === 'as' ? y0 : tipo === 'c' ? y0 + h / 2 : y0 + h;
    const dirY = tipo === 'as' ? 1 : -1;
    return '<svg viewBox="0 0 340 150" width="340" height="150" role="img" aria-label="Schema dell\'origine alla fresa"><rect x="' + x0 + '" y="' + y0 + '" width="' + w + '" height="' + h + '" fill="#dfe8f5" stroke="#1f3a66"/>' +
      '<line x1="' + ox + '" y1="' + oy + '" x2="' + (ox + 46) + '" y2="' + oy + '" stroke="#d33" stroke-width="2"/><text x="' + (ox + 48) + '" y="' + (oy + 4) + '" font-size="11" fill="#d33">X</text>' +
      '<line x1="' + ox + '" y1="' + oy + '" x2="' + ox + '" y2="' + (oy + dirY * 46) + '" stroke="#d33" stroke-width="2"/><text x="' + (ox - 4) + '" y="' + (oy + dirY * 56) + '" font-size="11" fill="#d33">Y</text>' +
      '<circle cx="' + ox + '" cy="' + oy + '" r="4" fill="#d33"/><text x="' + (ox + 7) + '" y="' + (oy + (dirY < 0 ? 14 : -6)) + '" font-size="10" fill="#d33">X0 Y0</text>' +
      '<text x="' + (x0 + w + 10) + '" y="' + (y0 + 12) + '" font-size="9" fill="#555">vista dall\'alto</text><text x="' + (x0 + w + 10) + '" y="' + (y0 + 25) + '" font-size="9" fill="#555">' + lx + ' x ' + ly + '</text><text x="' + (x0 + w + 10) + '" y="' + (y0 + 38) + '" font-size="9" fill="#555">Z0 sopra</text></svg>';
  }
  function htmlFoglio(p, programmi, foto) {
    const tab = utensili();
    const st = 'body{font:12px/1.4 system-ui,sans-serif;color:#111;margin:16px}h1{font-size:18px;margin:0 0 4px}h2{font-size:14px;margin:16px 0 6px;border-bottom:2px solid #1f7aff;padding-bottom:2px}' +
      'table{border-collapse:collapse;width:100%}th,td{border:1px solid #bbb;padding:4px 6px;text-align:start;vertical-align:top}th{background:#eef2f8;font-size:11px}' +
      '.dati td:first-child{width:28%;font-weight:600}.foto{display:flex;flex-wrap:wrap;gap:8px}.foto img{width:48%;max-height:260px;object-fit:contain;border:1px solid #ccc}' +
      '.piccolo{color:#555;font-size:11px}@page{margin:12mm}.schema{display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-top:6px}figure.fg{margin:0;width:48%;break-inside:avoid}figure.fg img{width:100%;max-height:260px;object-fit:contain;border:1px solid #ccc}figcaption{font-size:11px;font-weight:600;margin-top:2px}.corto{color:#b00020;font-weight:700}.grup{break-inside:avoid}';
    let h = '<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Attrezzaggio ' + esc(p.nome || '') + '</title><style>' + st + '</style></head><body>';
    h += '<h1>Foglio di attrezzaggio: ' + esc(p.nome || '') + '</h1><div class="piccolo">CNC Toolbox · ' + esc(window.Lingua.data()) + '</div>';
    h += '<h2>Pezzo</h2><table class="dati">' + [['Disegno / codice', p.disegno], ['Materiale', p.materiale], ['Grezzo', p.grezzo]]
      .map(([a, b]) => '<tr><td>' + a + '</td><td>' + esc(b || '') + '</td></tr>').join('') + '</table>';
    h += '<h2>Serraggio e origine</h2><table class="dati">' + [['Fissaggio', p.fissaggio], ['Sporgenza dal serraggio', p.sporg ? p.sporg + ' mm' : ''], ['Origine', p.origine]]
      .map(([a, b]) => '<tr><td>' + a + '</td><td>' + esc(b || '') + '</td></tr>').join('') + '</table><div class="schema">' + schemaOrigine(p) + '</div>';
    if ((p.fasi || []).length) {
      h += '<h2>Sequenza delle lavorazioni</h2><table><tr><th>N.</th><th>Lavorazione</th><th>T</th><th>Dati di taglio</th><th>Fatta</th></tr>' + p.fasi.map((f, i) => '<tr><td>' + (i + 1) + '</td><td>' + esc(f.titolo || '') + '</td><td>' + esc(f.t === undefined ? '' : 'T' + f.t) + '</td><td>' + esc(f.dati || '') + '</td><td style="width:44px"></td></tr>').join('') + '</table>';
    }
    programmi.forEach(pr => {
      const r = O.eseguiISO((pr.iso || pr.righe).join('\n'), { modo: pr.tipo === 'tornio' ? 'tornio' : pr.tipo ? 'fresa' : 'auto' });
      const L = r.limiti, q = k => (L[k].minLavoro === null ? '—' : fmt(L[k].minLavoro, 3) + ' / ' + fmt(L[k].maxLavoro, 3));
      h += '<h2>Programma ' + esc(pr.nome || '') + (pr.titolo ? ' · ' + esc(pr.titolo) : '') + '</h2>';
      h += '<table class="dati"><tr><td>Tempo stimato</td><td>' + fmt(r.tempo, 1) + ' min</td></tr><tr><td>Quote di lavoro X</td><td>' + q('x') + '</td></tr>' +
        (r.modo === 'tornio' ? '' : '<tr><td>Quote di lavoro Y</td><td>' + q('y') + '</td></tr>') + '<tr><td>Quote di lavoro Z</td><td>' + q('z') + '</td></tr></table>';
      const fr = r.modo !== 'tornio', zmin = {};
      if (fr) r.segmenti.forEach(sg => { if (!sg.rapido) zmin[sg.t] = Math.min(zmin[sg.t] === undefined ? 0 : zmin[sg.t], sg.z0, sg.z); });
      h += '<table style="margin-top:6px"><tr><th>T</th><th>Utensile</th><th>Sporgenza' + (fr ? ' (minima)' : '') + '</th><th>S</th><th>F</th><th>Montato</th></tr>' + r.utensili.map(u => {
        const d = tab.find(x => Number(x.t) === u.t), serve = fr && zmin[u.t] < 0 ? Math.ceil(-zmin[u.t] + 3) : 0, ha = d && d.l ? O.num(d.l) : 0;
        const sp = (ha ? fmt(ha) + ' mm' : '') + (serve ? (ha ? ' · ' : '') + 'serve almeno ' + serve + ' mm' : '') + (serve && ha && ha < serve ? ' <span class="corto">TROPPO CORTO</span>' : '');
        return '<tr><td><b>' + u.t + '</b></td><td>' + esc(d ? A.descrUt(d) : (u.commento || '')) + '</td><td>' + sp + '</td><td>' + u.s.join(', ') + '</td><td>' + u.f.map(x => fmt(x, 3)).join(', ') + '</td><td style="width:60px"></td></tr>';
      }).join('') + '</table>';
      if (r.avvisi.length) h += '<p class="piccolo">' + esc(r.avvisi.slice(0, 6).join(' · ')) + '</p>';
    });
    if ((p.misure || []).length) {
      h += '<h2>Misure da controllare</h2><table><tr><th>Quota</th><th>Nominale</th><th>Tolleranza</th><th>Min</th><th>Max</th><th>Misurata</th></tr>' + p.misure.map(q => {
        const nom = O.num(q.nominale), t = leggiTolleranza(nom, q.toll);
        return '<tr><td>' + esc(q.nome || '') + '</td><td>' + fmt(nom, 3) + '</td><td>' + esc(q.toll || '') + '</td><td>' + (t.errore ? '' : fmt(nom + t.inf, 3)) + '</td><td>' + (t.errore ? '' : fmt(nom + t.sup, 3)) + '</td><td style="width:80px"></td></tr>';
      }).join('') + '</table>';
    }
    if (p.note) h += '<h2>Note</h2><p>' + esc(p.note).replace(/\n/g, '<br>') + '</p>';
    if (foto.length) {
      // le foto con la didascalia (Morsa, Origine, Utensili, Pezzo, Altro) in quest'ordine; foto = [dataURL] oppure [{src, dida}]
      const F = foto.map(f => (typeof f === 'string' ? { src: f, dida: '' } : f));
      const ord = DIDA.concat(['']);
      F.sort((a, b) => ord.indexOf(DIDA.includes(a.dida) ? a.dida : '') - ord.indexOf(DIDA.includes(b.dida) ? b.dida : ''));
      h += '<h2>Foto</h2><div class="foto">' + F.map(f => '<figure class="fg"><img src="' + f.src + '" alt="' + esc(f.dida || 'Foto') + '">' + (f.dida ? '<figcaption>' + esc(f.dida) + '</figcaption>' : '') + '</figure>').join('') + '</div>';
    }
    h += '</body></html>';
    return window.Lingua ? window.Lingua.html(h) : h;
  }
  async function foglio(p) {
    const salvati = A.mem.salvati || [];
    const programmi = (p.programmi || []).map(id => salvati.find(x => x.id === id)).filter(Boolean);
    const foto = [];
    for (const id of (p.foto || [])) { const d = await A.Foto.prendi(id); if (d) foto.push({ src: d, dida: (p.dida || {})[id] || '' }); }
    const s = A.scritto, suoi = { nome: s(p.nome), disegno: s(p.disegno), materiale: A.scrittoMat({ n: p.materiale }), grezzo: s(p.grezzo), origine: s(p.origine, ORIGINI_APP), fissaggio: s(p.fissaggio),
      note: String(p.note || '').split('\n').map(r => (r.length < 30 ? s(r) : r)).join('\n'),   // le righe lunghe possono essere le note del ciclo di lavoro proposto, che sono dell'app
      misure: (p.misure || []).map(q => Object.assign({}, q, { nome: s(q.nome) })) };
    const html = htmlFoglio(Object.assign({ modo: /^\s*D\s*\d/i.test(p.grezzo || '') || /^\s*(barra|Ø)/i.test(p.grezzo || '') ? 'tornio' : 'fresa' }, p, suoi), programmi.map(q => Object.assign({}, q, { titolo: s(q.titolo) })), foto);
    A.param.foglio = { titolo: A.trad('Attrezzaggio ' + s(p.nome || '')), html, nome: 'attrezzaggio-' + String(p.nome || 'pezzo').replace(/[^A-Za-z0-9_-]+/g, '_') + '.html' };
    A.vai('foglio');
  }
  A.foglioDaProgramma = L => {
    const p = { nome: L.nome, origine: '', misure: [], foto: [] };
    const html = htmlFoglio(p, [{ righe: L.righe, nome: L.nome, tipo: L.tipo }], []);
    A.param.foglio = { titolo: 'Attrezzaggio ' + L.nome, html, nome: 'attrezzaggio-' + String(L.nome).replace(/[^A-Za-z0-9_-]+/g, '_') + '.html' };
    A.vai('foglio');
  };
  O.htmlFoglio = htmlFoglio; O.schemaOrigine = schemaOrigine;
  A.schermi.foglio = {
    titolo: 'Foglio di attrezzaggio', preferibile: false,
    render(m) {
      const F = A.param.foglio;
      if (!F) { A.vai('pezzi'); return; }
      const fr = el('iframe', { class: 'anteprima-foglio', title: 'Anteprima del foglio', sandbox: 'allow-same-origin' });
      m.appendChild(fr);
      fr.srcdoc = F.html;
      m.appendChild(el('div', { class: 'pulsanti' }, [el('button', { class: 'pul', html: A.icona('salva') + 'Stampa o PDF', onclick: () => A.stampa(F.titolo, F.html) }),
        el('button', { class: 'pul sec', html: A.icona('condividi') + 'Condividi', onclick: () => A.condividiFile(F.nome, F.html, 'text/html') })]));
      m.appendChild(A.info('Con Stampa scegli la stampante oppure "Salva come PDF".'));
    }
  };

  // ----- copia di sicurezza -----
  A.copiaSicurezza = async function () {
    const foto = {};
    for (const p of pezzi()) for (const id of (p.foto || [])) { const d = await A.Foto.prendi(id); if (d) foto[id] = d; }
    // la password della macchina non finisce mai in una copia
    const mem = JSON.parse(JSON.stringify(A.mem)); if (mem.imp) mem.imp.ftpPassword = '';
    const corpo = { mem, foto };
    const dati = { app: 'hich-officina', versione: A.VERSIONE, schema: A.SCHEMA, data: new Date().toISOString(), controllo: A.hash(JSON.stringify(corpo)), mem, foto };
    A.mem.ultimaCopia = oggi(); A.mem.promemoriaFino = null; A.salva();
    A.condividiFile('cnc-toolbox-copia-' + oggi() + '.json', JSON.stringify(dati), 'application/json');
  };
  /** Controlla il file di copia e ritorna {mem, foto} o {errore}. */
  function leggiCopia(testo) {
    let d;
    try { d = JSON.parse(String(testo || '').replace(/^﻿/, '')); } catch (e) { return { errore: 'Il file non è una copia di CNC Toolbox (JSON non valido).' }; }
    if (!d || d.app !== 'hich-officina' || !d.mem || typeof d.mem !== 'object') return { errore: 'Il file non è una copia di CNC Toolbox.' };
    const foto = d.foto && typeof d.foto === 'object' ? d.foto : {};
    // controllo: la copia non deve essere stata modificata, tagliata o rovinata
    let avvertenza = '';
    if (!d.controllo) avvertenza = 'Questa copia non ha il controllo di integrità (è di una versione vecchia): controlla i numeri qui sotto.';
    else if (d.controllo !== A.hash(JSON.stringify({ mem: d.mem, foto }))) avvertenza = 'Il file è stato modificato o è rovinato: la somma di controllo non torna. Ripristinarlo può dare dati sbagliati.';
    return { mem: A.migra(JSON.parse(JSON.stringify(d.mem))), foto, data: d.data, versione: d.versione, avvertenza, danneggiata: !!d.controllo && !!avvertenza };
  }
  O.leggiCopia = leggiCopia;
  A.ripristina = function () {
    A.scegliTesto(async testo => {
      const c = leggiCopia(testo);
      if (c.errore) { A.avviso(c.errore); return; }
      A.param.copia = c;
      A.vai('ripristino');
    }, '.json,application/json');
  };
  A.schermi.ripristino = {
    titolo: 'Ripristina la copia', preferibile: false,
    render(m) {
      const c = A.param.copia;
      if (!c) { A.vai('impostazioni'); return; }
      const n = k => (Array.isArray(c.mem[k]) ? c.mem[k].length : 0);
      m.appendChild(A.info('Copia del <b>' + esc(String(c.data || '').slice(0, 10)) + '</b> (versione ' + esc(c.versione || '?') + '): ' +
        n('salvati') + ' programmi, ' + n('macro') + ' macro, ' + n('pezzi') + ' pezzi, ' + (n('tabellaUt') || n('utensili')) + ' utensili' + (c.automatica ? '' : ', ' + Object.keys(c.foto).length + ' foto') +
        (Array.isArray(c.mem.materiali) ? ', materiali personali' : '') + '.' + (c.automatica ? ' Le foto restano quelle di questo telefono.' : '')));
      if (c.avvertenza) m.appendChild(A.info(esc(c.avvertenza), 'avviso'));
      m.appendChild(A.info('Tutti i dati di adesso su questo telefono vengono sostituiti da quelli della copia. Prima l\'app ne tiene una copia automatica.', 'avviso'));
      m.appendChild(el('div', { class: 'pulsanti' }, [el('button', { class: 'pul', html: A.icona('salvati') + (c.danneggiata ? 'Ripristina comunque' : 'Ripristina'), onclick: async () => {
        if (!(await A.conferma('Ripristinare la copia?', 'I dati di adesso su questo telefono vengono sostituiti.' + (c.danneggiata ? ' Il file risulta rovinato.' : ''), 'Ripristina', true))) return;
        if (A.copiaAutomatica && !A.guasto) await A.copiaAutomatica('prima-' + new Date().toISOString().slice(0, 19));
        const pw = (A.mem.imp || {}).ftpPassword;
        for (const id in c.foto) await A.Foto.metti(id, c.foto[id]);
        Object.keys(A.mem).forEach(k => delete A.mem[k]);
        Object.assign(A.mem, c.mem);
        A.mem.versione = A.VERSIONE;
        if (pw) { A.mem.imp = A.mem.imp || {}; A.mem.imp.ftpPassword = pw; }
        try { localStorage.setItem('hich-officina-v2', JSON.stringify(A.mem)); } catch (e) { A.avviso('Non salvato: ' + e.message); return; }
        A.param.copia = null; A.guasto = null; try { localStorage.removeItem('hich-officina-v2-rovinati'); } catch (e) { /* niente */ } A.applicaTema(); A.avviso('Copia ripristinata'); A.vai('home');
      } })]));
    }
  };

  // ----- ricerca veloce dalla home -----
  /** Risultati per un testo: [{titolo, sotto, vai()}]. */
  A.cerca = function (q) {
    const t = String(q || '').trim();
    if (A.cercaPoco(t)) return [];
    const T = t.toUpperCase().replace(',', '.'), out = [];
    const metti = (titolo, sotto, fn) => out.push({ titolo, sotto, vai: fn });
    const lz = window.Lezioni && window.Lezioni.lezioneDaCodice(t);   // il codice che si vede nel video: V3
    if (lz) metti(lz.codice + ' · ' + lz.t, 'Lezione', () => A.apriLezione(lz.id));
    // filetti: M10, M10x1, M10 x 1.25
    let m = /^M\s*(\d+(?:\.\d+)?)(?:\s*X\s*(\d+(?:\.\d+)?))?$/.exec(T);
    if (m) {
      const d = Number(m[1]);
      const lista = O.FILETTI_GROSSI.filter(f => f[0] === d).concat(O.FILETTI_FINI.filter(f => f[0] === d)).filter(f => !m[2] || Math.abs(f[1] - Number(m[2])) < 1e-9);
      lista.forEach(([dd, p]) => {
        const f = O.filetto(dd, p);
        metti('M' + fmt(dd) + ' x ' + fmt(p), 'Preforo ' + fmt(f.preforo, 2) + ' · nocciolo D1 ' + fmt(f.nocciolo, 3) + ' · medio ' + fmt(f.medio, 3), () => {
          const val = A.sezione('valori'); val.maschio = Object.assign(val.maschio || {}, { fil: dd + 'x' + p, d: String(dd), p: String(p) }); A.mem.calc = 'maschio'; A.salva(); A.vai('calcoli');
        });
      });
    }
    // tolleranze: H7, g6, H7 25, 25 H7
    m = /^(?:(\d+(?:\.\d+)?)\s+)?(JS|[A-Z])(\d{1,2})(?:\s+(\d+(?:\.\d+)?))?$/i.exec(t.replace(',', '.'));
    if (m && !/^M$/i.test(m[2]) && !/^[GT]$/i.test(m[2])) {
      const campo = (/^[A-Z]/.test(t.replace(/^[\d.,\s]+/, '')[0]) ? m[2].toUpperCase() : m[2].toLowerCase()) + m[3];
      const d = Number(m[1] || m[4]) || 0;
      const r = O.tolleranza(d > 0 ? d : 25, campo);
      if (!r.errore) metti('Tolleranza ' + campo + (d > 0 ? ' su D' + fmt(d) : ''), d > 0 ? fmt(r.min, 3) + ' … ' + fmt(r.max, 3) + ' mm (' + (r.inf > 0 ? '+' : '') + fmt(r.inf, 1) + ' / ' + (r.sup > 0 ? '+' : '') + fmt(r.sup, 1) + ' µm)' : 'Scrivi anche il diametro, es. "' + campo + ' 25"', () => {
        const v = A.sezione('tolleranze'); v.libero = campo; if (d > 0) v.d = String(d); A.salva(); A.vai('tolleranze');
      });
    }
    // codici G e M: la scheda del codice (fresa e tornio, se cambia significato)
    if (/^[GM]\s*\d{1,3}(\.\d)?$/.test(T) && O.cercaCodici) {
      O.cercaCodici(T).forEach(k => metti(k.c + ' · ' + O.MACCHINE_CODICI[k.m], k.t, () => A.apriCodice(k)));
    }
    // sedi delle viti: M8 dice anche foro passante e lamatura; albero 30 / linguetta 30 / anello 30
    const tabNorma = (k, dati) => () => { const V = A.sezione('tabelleVista'); V.tab = k; Object.assign(V, dati); A.salva(); A.vai('tabelle'); };
    m = /^M\s*(\d+)$/.exec(T); const sv = m && O.sedeVite(Number(m[1]));
    if (sv) metti('Sede della vite M' + sv.d, 'Passante ' + fmt(sv.medio) + ' · lamatura Ø' + fmt(sv.lam) + ' prof. ' + fmt(sv.lamProf) + (sv.svas ? ' · svasatura Ø' + fmt(sv.svas) : ''), tabNorma('viti', { vite: sv.d }));
    m = /^(\D+?)\s*(\d+(?:\.\d+)?)$/.exec(T);
    const cosa = m && [['albero', 'Albero', 'shaft'], ['linguetta', 'Linguetta', 'key'], ['anello', 'Anello', 'ring'], ['foro', 'Foro', 'bore']].find(([, it, en]) => [it, en, A.trad(it)].some(x => Lingua.piana(x).split(/[\s()]+/).includes(Lingua.piana(m[1]))));
    if (cosa) {
      const D = Number(m[2]), foro = cosa[0] === 'foro', li = !foro && cosa[0] !== 'anello' && O.linguetta(D), an = cosa[0] !== 'linguetta' && O.anello(foro ? 'foro' : 'albero', D);
      if (li && !li.errore) metti('Linguetta ' + li.b + ' x ' + li.h, 'Albero ' + fmt(D) + ' · t1 ' + fmt(li.t1) + ' · t2 ' + fmt(li.t2), tabNorma('linguette', { albero: String(D) }));
      if (an && !an.errore) metti('Anello elastico ' + fmt(D), 'Cava Ø' + fmt(an.cava) + ' · larga ' + fmt(an.m), tabNorma('anelli', { anelloTipo: foro ? 'foro' : 'albero', anelloD: String(D) }));
    }
    // durezze: 45 HRC, 392 HV, 286 HB
    m = /^(\d+(?:\.\d+)?)\s*(HRC|HV|HB)$/.exec(T);
    if (m && O.convertiDurezza) {
      const r = O.convertiDurezza(m[2], m[1]);
      if (!r.errore) metti(m[1] + ' ' + m[2] + ' = ' + [r.HRC !== null ? fmt(r.HRC, 1) + ' HRC' : '', r.HV !== null ? r.HV + ' HV' : '', r.HB !== null ? r.HB + ' HB' : ''].filter(Boolean).join(' · '), 'Conversione indicativa per acciai' + (r.Rm ? ' · Rm circa ' + r.Rm + ' MPa' : ''), () => { const V = A.sezione('tabelleVista'); V.tab = 'durezze'; V.durScala = m[2]; V.durValore = m[1]; A.salva(); A.vai('tabelle'); });
    }
    // equivalenze dei materiali: C45, 1.4301, 304
    if (O.equivalenze && t.length >= 2) O.equivalenze(t).slice(0, 4).forEach(r => metti(r.en + ' · ' + r.numero + ' · ' + r.usa, 'Equivalenza indicativa · ' + r.famiglia, () => { const V = A.sezione('tabelleVista'); V.tab = 'equivalenze'; V.cercaEq = t; A.salva(); A.vai('tabelle'); }));
    const trova = (testi, suoi) => Lingua.trova(t, testi, suoi), corta = t.length < 3 && !/[\u3040-\uffdc]/.test(t);   // si trova in italiano e nella lingua scelta, senza badare agli accenti
    // materiali
    A.materiali().forEach((x, i) => {
      if (trova([A.scrittoMat(x), A.scrittoMat(x, 'g')])) metti(A.scrittoMat(x), 'Fresa ' + x.vc + ' · Punta ' + x.dvc + ' · Maschio ' + x.tvc + (x.lvc ? ' · Tornio ' + x.lvc : '') + ' m/min', () => { A.param.materiale = i; A.vai('materiale'); });
    });
    // utensili della tabella: T5 oppure il nome
    utensili().forEach(u => {
      if (T === 'T' + u.t || trova([A.descrUt(u)])) metti('T' + u.t + ' ' + A.descrUt(u), u.note ? A.scritto(u.note) : 'Tabella utensili', () => { A.param.utensile = u.id; A.vai('utensile'); });
    });
    // schermate e calcolatori; problemi di lavorazione
    if (!corta) O.cercaRimedi('', t).filter(x => trova([x.t], [x.parole])).slice(0, 4).forEach(x => metti(x.t, 'Problemi e rimedi', () => { A.param.rimedi = x.t; A.vai('rimedi'); }));
    A.MENU.forEach(([id, , tt, sotto]) => { if (trova([tt])) metti(tt, sotto, () => A.vai(id)); });
    (A.CALC || []).forEach(c => { if (trova([c.t])) metti(c.t, 'Calcolatrice di taglio', () => { A.mem.calc = c.id; A.salva(); A.vai('calcoli'); }); });
    A.MENU.forEach(([id, , tt, sotto]) => { if (!trova([tt]) && trova([tt, sotto])) metti(tt, sotto, () => A.vai(id)); });   // la parola sta solo nella spiegazione: dopo
    // programmi, pezzi, macro
    (A.mem.salvati || []).forEach(p => { if (trova([], [p.nome, p.titolo])) metti(p.nome + ' ' + A.scritto(p.titolo || ''), 'Programma salvato · ' + p.data, () => { A.param.listato = { righe: p.righe, nome: p.nome, tipo: p.tipo, idSalvato: p.id, tabella: p.tabella, iso: p.iso || null, ling: p.ling || 'iso' }; A.vai('listato'); }); });
    pezzi().forEach(p => { if (trova([A.scrittoMat({ n: p.materiale })], [p.nome, p.disegno, p.cliente, p.commessa, p.note])) metti(A.scritto(p.nome), 'Pezzo' + (p.disegno ? ' · ' + A.scritto(p.disegno) : '') + (p.cliente ? ' · ' + A.scritto(p.cliente) : '') + (p.commessa ? ' · comm. ' + A.scritto(p.commessa) : ''), () => { A.param.pezzo = p.id; A.vai('pezzo'); }); });
    (A.mem.macro || []).forEach((mc, i) => { if (trova([A.scritto(mc.nome, O.MACRO_MODELLI.map(x => x.nome))], [mc.num])) metti(A.scritto(mc.nome, O.MACRO_MODELLI.map(x => x.nome)), 'Macro O' + mc.num, () => { A.param.macro = { i }; A.vai('macroModifica'); }); });
    O.MACRO_MODELLI.forEach(mc => { if (trova([mc.nome], [mc.num])) metti(mc.nome, 'Modello di macro O' + mc.num, () => { A.param.macro = { modello: mc.id }; A.vai('macroModifica'); }); });
    return out.slice(0, 20);
  };
})();
