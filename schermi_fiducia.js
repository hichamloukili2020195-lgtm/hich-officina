// ===== Hich-Officina: copie automatiche dei dati, "Annulla" dopo una eliminazione, controllo dell'app, "Pronto per la macchina" =====
(function () {
  'use strict';
  const A = window.App, O = A.O, el = A.el, esc = A.esc, fmt = A.fmt;
  const oggi = () => new Date().toISOString().slice(0, 10);
  const haDati = m => ['salvati', 'pezzi', 'macro', 'tabellaUt', 'lavori'].some(k => (m[k] || []).length) || Array.isArray(m.materiali);

  // ----- annulla: il messaggio in basso resta 8 secondi con un tasto che rimette tutto come prima -----
  A.avvisoAnnulla = function (testo, rimetti) {
    document.querySelectorAll('.toast-annulla').forEach(x => x.remove());
    let t = 0; const box = el('div', { class: 'toast-annulla', role: 'status' }, [el('span', { testo }), el('button', { class: 'pul sec', id: 'b-annulla-elimina', testo: A.tx('Annulla', 'modifica'), onclick: () => { clearTimeout(t); box.remove(); rimetti(); A.salva(); A.ridisegna(); A.avviso('Rimesso come prima'); } })]);
    document.body.appendChild(box); A.vibra(10); t = setTimeout(() => box.remove(), 8000);
  };
  /** Toglie una voce da una lista della memoria (salvati, pezzi, macro...) e lascia il tempo di ripensarci. */
  A.eliminaVoce = function (chiave, voce, testo) {
    const L = A.mem[chiave] || [], i = L.indexOf(voce); if (i < 0) return;
    L.splice(i, 1); A.salva();
    A.avvisoAnnulla(testo, () => { const q = A.mem[chiave] = A.mem[chiave] || []; if (!q.includes(voce)) q.splice(Math.min(i, q.length), 0, voce); });
  };

  // ----- copie automatiche: una al giorno, le ultime 7, in un posto diverso dai dati (cosi un guasto non rovina tutti e due) -----
  const QUANTE = 7;
  const Copie = (() => {
    let db = null;
    const apri = () => new Promise(ok => {
      if (db !== null) return ok(db);
      try {
        const r = indexedDB.open('hich-officina-copie', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('copie');
        r.onsuccess = () => { db = r.result; ok(db); }; r.onerror = r.onblocked = () => { db = false; ok(false); };
      } catch (e) { db = false; ok(false); }
    });
    const tx = (modo, fn) => apri().then(d => new Promise((ok, ko) => { if (!d) return ko(new Error('nodb')); const t = d.transaction('copie', modo), r = fn(t.objectStore('copie')); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => ko(t.error || new Error('copia non scritta')); }));
    return { metti: (k, v) => tx('readwrite', s => s.put(v, k)), prendi: k => tx('readonly', s => s.get(k)), togli: k => tx('readwrite', s => s.delete(k)), chiavi: () => tx('readonly', s => s.getAllKeys()).then(L => L.map(String).sort().reverse()).catch(() => []) };
  })();
  /** I dati di adesso in una copia (senza foto, che restano dove sono, e senza la password della macchina). */
  function testoCopia() {
    const mem = JSON.parse(JSON.stringify(A.mem)); if (mem.imp) mem.imp.ftpPassword = '';
    return JSON.stringify({ app: 'hich-officina', automatica: true, versione: A.VERSIONE, schema: A.SCHEMA, data: new Date().toISOString(), controllo: A.hash(JSON.stringify({ mem, foto: {} })), mem, foto: {} });
  }
  /** Fa la copia del giorno (o quella prima di un ripristino). Le piu vecchie si tolgono; quelle "prima di un ripristino" contano a parte. */
  A.copiaAutomatica = async function (nome) {
    if (!haDati(A.mem)) return false;
    try {
      await Copie.metti(nome || oggi(), testoCopia());
      const K = await Copie.chiavi(), giorni = K.filter(k => /^\d{4}-\d\d-\d\d$/.test(k)), altre = K.filter(k => !/^\d{4}-\d\d-\d\d$/.test(k));
      for (const k of giorni.slice(QUANTE).concat(altre.slice(3))) await Copie.togli(k);
      return true;
    } catch (e) { return false; }   // senza spazio o senza archivio l'app va lo stesso: resta la copia fatta a mano
  };
  A.copie = Copie;
  const nomeCopia = k => { const m = /^prima-(\d{4}-\d\d-\d\d)/.exec(k), d = (m ? m[1] : k).split('-').reverse().join('/'); return (m ? 'Prima del ripristino del ' : 'Copia del ') + d; };
  async function apriCopia(k) {
    const c = O.leggiCopia(await Copie.prendi(k).catch(() => '')); if (c.errore) { A.avviso(c.errore); return; }
    c.automatica = true; A.param.copia = c; A.vai('ripristino');
  }
  /** Le foto che non servono piu a nessuno (ne ai dati di adesso ne alle copie) si tolgono all'avvio, non quando si elimina: cosi "Annulla" le ritrova. */
  async function pulisciFoto() {
    if (!(A.mem.pezzi || []).length || A.guasto || !A.Foto.chiavi) return;
    const L = await A.Foto.chiavi(); if (!L.length) return;
    let usate = JSON.stringify(A.mem);
    for (const k of await Copie.chiavi()) { const t = await Copie.prendi(k).catch(() => null); if (t === null) return; usate += t; }
    for (const id of L) if (!usate.includes('"' + id + '"')) await A.Foto.togli(id);
  }

  A.schermi.copie = {
    titolo: 'Copie automatiche', preferibile: false,
    render(m) {
      m.appendChild(A.info('Ogni giorno che usi l\'app si salva da sola una copia dei dati: restano le ultime ' + QUANTE + '. Servono se cancelli qualcosa per sbaglio. Stanno su questo telefono: se lo perdi o togli l\'app si perdono anche loro, quindi fai anche la copia di sicurezza su un file.'));
      const box = el('div', { class: 'elenco', id: 'copie-elenco' }); m.appendChild(box);
      const disegna = async () => {
        const K = await Copie.chiavi(); box.innerHTML = '';
        if (!K.length) box.appendChild(A.vuoto('Nessuna copia automatica per ora: la prima si fa da sola quando ci sono programmi, pezzi o utensili.', 'salvati', []));
        for (const k of K) {
          let sotto = ''; try { const d = JSON.parse(await Copie.prendi(k)); const n = x => (d.mem[x] || []).length; sotto = n('salvati') + ' programmi, ' + n('pezzi') + ' pezzi, ' + n('tabellaUt') + ' utensili, ' + n('macro') + ' macro, ' + n('lavori') + ' lavori'; } catch (e) { sotto = 'non leggibile'; }
          box.appendChild(el('button', { class: 'elem', 'data-copia': k, onclick: () => apriCopia(k) }, [el('span', { class: 't' }, [el('b', { testo: nomeCopia(k) }), el('small', { testo: sotto })]), el('span', { html: A.icona('avanti', 'freccia') })]));
        }
      };
      m.appendChild(el('div', { class: 'pulsanti' }, [el('button', { class: 'pul sec', id: 'b-copia-ora', html: A.icona('salva') + 'Fai una copia adesso', onclick: async () => { A.avviso(await A.copiaAutomatica() ? 'Copia fatta' : 'Niente da copiare, oppure memoria piena'); disegna(); } }),
        el('button', { class: 'pul', html: A.icona('condividi') + 'Copia su un file', onclick: () => A.copiaSicurezza() })]));
      disegna();
    }
  };

  /** Dati persi o rovinati: nella home si dice cosa e successo e si offre l'ultima copia buona. */
  A.avvisoGuasto = function () {
    if (!A.guasto) return null;
    const box = el('div', { class: 'info avviso', id: 'h-guasto', role: 'alert' }, [el('div', { html: A.icona('avviso') }), el('div', {}, [])]), dentro = box.lastChild;
    Copie.chiavi().then(K => {
      dentro.append(el('div', { testo: A.guasto === 'rovinati' ? 'I dati salvati su questo telefono non si leggono più. L\'app riparte vuota; il testo rovinato è stato messo da parte.' : 'Su questo telefono i dati salvati non ci sono più, ma c\'è una copia automatica.' }),
        el('div', { class: 'pulsanti', style: 'margin:8px 0 0' }, [K.length ? el('button', { class: 'pul', id: 'b-recupera', testo: 'Recupera i dati', onclick: () => apriCopia(K[0]) }) : el('button', { class: 'pul', testo: 'Ripristina da un file', onclick: () => A.ripristina() }), el('button', { class: 'pul sec', testo: 'Riparti da zero', onclick: () => { A.guasto = null; box.remove(); } })]));
    });
    return box;
  };

  // ----- controllo dell'app: i calcoli confrontati con valori noti, la memoria, la versione -----
  A.schermi.verifica = {
    titolo: 'Controllo dell\'app', preferibile: false,
    async render(m) {
      const R = O.autoprova(), male = R.filter(x => !x.ok), testa = el('div', { class: 'controllo-esito ' + (male.length ? 'fuori' : 'buona'), id: 'ver-esito', testo: male.length ? male.length + ' calcoli su ' + R.length + ' non tornano: non usare l\'app e segnalalo' : 'Tutti i ' + R.length + ' calcoli di prova tornano' });
      m.appendChild(A.info('L\'app rifà adesso, su questo telefono, dei calcoli di cui si conosce il risultato (tabelle delle norme e formule) e li confronta. Prima di ogni versione passa anche migliaia di prove automatiche su programmi, disegni e simulazione.'));
      m.appendChild(testa);
      const corpo = el('div', { class: 'pannello', style: 'padding:4px 8px' }); m.appendChild(corpo);
      let h = '<div class="scorri"><table><tr><th>Calcolo</th><th>Giusto</th><th>App</th><th></th></tr>', g = '';
      R.forEach(x => { if (x.gruppo !== g) { g = x.gruppo; h += '<tr><td colspan="4"><b>' + esc(g) + '</b></td></tr>'; } h += '<tr><td style="white-space:normal">' + esc(x.cosa) + '</td><td>' + fmt(x.atteso, 4) + (x.u ? ' <small>' + esc(x.u) + '</small>' : '') + '</td><td>' + (isFinite(x.trovato) ? fmt(x.trovato, 4) : '—') + '</td><td class="' + (x.ok ? 'buona' : 'fuori') + '">' + (x.ok ? '✓' : '✗') + '</td></tr>'; });
      corpo.innerHTML = h + '</table></div>';
      m.appendChild(el('div', { class: 'sez', testo: 'Dati su questo telefono' }));
      const dati = el('div'); m.appendChild(dati);
      const K = await Copie.chiavi(); let scrive = true; try { localStorage.setItem('hich-prova', '1'); scrive = localStorage.getItem('hich-prova') === '1'; localStorage.removeItem('hich-prova'); } catch (e) { scrive = false; }
      const peso = JSON.stringify(A.mem).length / 1024;
      dati.appendChild(A.griglia([['Memoria', scrive ? 'Funziona' : 'Non scrive', ''], ['Spazio usato', fmt(peso, 0), 'kB'], ['Ultima copia automatica', K.length ? nomeCopia(K[0]).replace(/^\D+/, '') : 'nessuna', ''], ['Ultima copia su file', A.mem.ultimaCopia ? A.mem.ultimaCopia.split('-').reverse().join('/') : 'mai', ''], ['Versione', A.VERSIONE, '']]));
      m.appendChild(el('div', { class: 'pulsanti' }, [el('button', { class: 'pul sec', html: A.icona('salvati') + 'Copie automatiche', onclick: () => A.vai('copie') }), el('button', { class: 'pul sec', html: A.icona('avviso') + 'Segnala un problema', onclick: () => { location.href = A.mailSegnalazione(); } })]));
      m.appendChild(A.info('Il controllo dice che i conti sono giusti, non che un programma va bene per la tua macchina: quello si vede solo in simulazione e con la prova a vuoto.', 'avviso'));
    }
  };

  // ----- pronto per la macchina: riepilogo del programma e lista da spuntare -----
  A.schermi.pronto = {
    titolo: 'Pronto per la macchina?', preferibile: false,
    render(m) {
      const P = A.param.pronto; if (!P) { A.vai('salvati'); return; }
      const q = O.prontoMacchina(P.testo, { modo: P.modo, imp: A.imp(), tab: A.tabellaUt() }), fatti = P.fatti = P.fatti || {};
      m.appendChild(el('div', { class: 'controllo-esito ' + ({ ok: 'buona', avviso: 'avviso', errore: 'fuori' })[q.stato], id: 'pr-esito', testo: ({ ok: 'Il programma è a posto: resta da controllare la macchina', avviso: 'Il programma ha degli avvisi: guardali prima di partire', errore: 'Non partire: c\'è qualcosa da sistemare' })[q.stato] }));
      const L = el('div', { class: 'pr-voci' }); m.appendChild(L);
      const ord = { errore: 0, avviso: 1, ok: 2 }; q.voci.slice().sort((x, y) => ord[x.stato] - ord[y.stato]).forEach(x => L.appendChild(el('div', { class: 'pr-voce s-' + x.stato }, [el('span', { class: 'seg', 'aria-hidden': 'true', testo: ({ ok: '✓', avviso: '!', errore: '✗' })[x.stato] }), el('span', { class: 't', testo: x.t }), el('b', { testo: x.v })])));
      if (q.errori || q.avvisi) m.appendChild(el('div', { class: 'pulsanti' }, [el('button', { class: 'pul', id: 'pr-vedi', html: A.icona('codice') + 'Vedi errori e avvisi', onclick: () => { const v = A.sezione('apri'); v.testo = P.testo; v.modo = q.modo; A.vai('apri'); } })]));
      if (q.utensili.length) {
        m.appendChild(el('div', { class: 'sez', testo: 'Utensili' }));
        m.appendChild(el('div', { class: 'pannello', style: 'padding:4px 8px', html: '<div class="scorri"><table><tr><th>T</th><th>Utensile</th><th>Sporgenza</th></tr>' + q.utensili.map(u => '<tr><td><b>T' + u.t + '</b></td><td style="white-space:normal">' + (u.dato ? esc(A.descrUt(u.dato)) : '<small>non è nella tabella utensili</small>') + '</td><td>' + (u.stato === 'errore' ? '<b class="fuori">' + fmt(u.ha) + ' mm: serve almeno ' + u.serve + ' mm</b>' : u.serve ? (u.ha ? fmt(u.ha) + ' mm (minimo ' + u.serve + ')' : 'almeno ' + u.serve + ' mm') : '') + '</td></tr>').join('') + '</table></div>' }));
      }
      m.appendChild(el('div', { class: 'sez', testo: 'Da controllare in macchina' }));
      const lista = el('div', { class: 'pr-lista' }), conta = el('p', { class: 'leggenda', id: 'pr-conta', 'aria-live': 'polite' }); m.append(lista, conta);
      const agg = () => { const n = q.lista.filter((_, i) => fatti[i]).length; conta.textContent = n === q.lista.length ? 'Tutto controllato.' : n + ' di ' + q.lista.length + ' controllati'; conta.classList.toggle('buona', n === q.lista.length); };
      q.lista.forEach((t, i) => { const c = el('input', { type: 'checkbox', id: 'pr-' + i }); c.checked = !!fatti[i]; c.addEventListener('change', () => { fatti[i] = c.checked; A.vibra(8); agg(); }); lista.appendChild(el('label', { class: 'pr-spunta', for: 'pr-' + i }, [c, el('span', { testo: t })])); }); agg();
      const I = A.imp(), senza = q.modo === 'tornio' ? !(O.num(I.corsaTX) > 0) : !(O.num(I.corsaX) > 0);
      if (senza) m.appendChild(el('div', { class: 'info' }, [el('div', { html: A.icona('info') }), el('div', {}, [el('div', { testo: 'Se scrivi le corse della tua macchina, l\'app controlla anche che il programma ci stia.' }), el('button', { class: 'chip', style: 'margin-top:8px', testo: 'Scrivi le corse', onclick: () => A.vai('impostazioni') })])]));
      m.appendChild(A.info('Il riepilogo legge solo il programma: morsa, staffe e portautensili si controllano a occhio e con la prova a vuoto.', 'avviso'));
    }
  };

  // ----- avvio: copia del giorno, foto che non servono, archivio che il browser non deve cancellare da solo -----
  document.addEventListener('DOMContentLoaded', () => setTimeout(async () => {
    if (!A.guasto && !haDati(A.mem) && !A.mem.benvenuto && (await Copie.chiavi()).length) { A.guasto = 'persi'; if (A.attuale() === 'home') A.ridisegna(); return; }
    if (A.guasto) return;
    if (!(await Copie.chiavi()).includes(oggi())) await A.copiaAutomatica();
    if (haDati(A.mem) && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { /* non permesso */ });
    pulisciFoto().catch(() => { /* si riprova la prossima volta */ });
  }, 1500));
})();
