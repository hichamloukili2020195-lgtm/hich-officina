// ===== Hich-Officina: listato (cerca, modifica, invia) e apertura di un programma (la simulazione sta in schermi_simula.js) =====
(function () {
  'use strict';
  const A = window.App, O = A.O, el = A.el, esc = A.esc, fmt = A.fmt;

  // nomeFile = quello che vuole il linguaggio della macchina (PEZZO.MPF); nomeAperto = il file aperto da fuori: si risalva col suo nome. Alla macchina va il nome scelto
  // in Impostazioni, a meno che il file aperto abbia un'estensione che dice il tipo di programma (principale, sottoprogramma, a frasi)
  const nomeFile = (L, macchina) => {
    if (L.nomeFile) return L.nomeFile;
    const aperto = typeof L.nomeAperto === 'string' && L.nomeAperto;
    if (aperto && (!macchina || /\.(mpf|spf|h|i|min|eia|sub)$/i.test(aperto))) return macchina ? aperto.replace(/[^A-Za-z0-9_.-]/g, '_') : aperto;
    const f = A.imp().nomeFtp || 'O0001.nc';
    const base = (L.nome || 'O0001').replace(/[^A-Za-z0-9_-]/g, '') || 'O0001';
    return f === 'O0001' ? base : base + (f === 'O0001.NC' ? '.NC' : '.nc');
  };
  A.nomeFile = nomeFile;
  /** Un programma salvato, come lo vuole il listato. */
  A.daArchivio = p => ({ righe: p.righe, nome: p.nome, nomeAperto: p.nomeAperto, tipo: p.tipo, idSalvato: p.id, tabella: p.tabella, iso: p.iso || null, ling: p.ling || 'iso', modificato: !p.iso && p.ling && p.ling !== 'iso' });
  function salvaInArchivio(L) {
    const arch = A.mem.salvati = A.mem.salvati || [];
    const titolo = ((L.righe[1] || '').match(/\(([^)]*)\)/) || [])[1] || L.nome;
    const voce = { id: Date.now(), nome: L.nome, titolo, tipo: L.tipo, data: A.oggi(), righe: L.righe.slice(),
      iso: L.iso && !L.modificato ? L.iso.slice() : null, ling: L.ling || 'iso' };
    if (L.tabella) voce.tabella = L.tabella; if (L.nomeAperto) voce.nomeAperto = L.nomeAperto;
    arch.unshift(voce);   // nessun limite di numero: i piu vecchi non si buttano mai senza dirlo; se la memoria e piena lo dice il salvataggio
    if (!A.salvaOra()) { arch.shift(); A.salvaOra(); A.avviso('Non c\'è spazio per tenere questo programma nell\'app: salvalo con "File .nc" o "Condividi".'); return false; }   // non si tiene per finta: alla chiusura sparirebbe
    L.idSalvato = voce.id; A.avviso('Salvato in Programmi salvati'); return true;
  }
  A.salvaInArchivio = salvaInArchivio;

  /** Manda il programma alla macchina (solo nell'APK). */
  async function inviaMacchina(L) {
    const I = A.imp();
    if (!A.ANDROID || !A.ANDROID.inviaFtp) { A.avviso('L\'invio alla macchina si fa dall\'app Android (APK)'); return; }
    if (!I.ftpHost) { A.avviso('Scrivi prima l\'indirizzo della macchina in Impostazioni'); A.vai('impostazioni'); return; }
    const iso = L.iso && !L.modificato ? L.iso : (!L.ling || L.ling === 'iso' ? L.righe : null), q = iso ? O.prontoMacchina(iso.join('\n'), { modo: L.tipo === 'tornio' ? 'tornio' : L.tipo ? 'fresa' : 'auto', imp: I, tab: A.tabellaUt() }) : null;
    if (q && q.stato === 'errore' && !(await A.conferma('Il programma ha degli errori', q.voci.filter(x => x.stato === 'errore').map(x => x.t + ': ' + x.v).join('. ') + '. Mandarlo lo stesso alla macchina?', 'Manda lo stesso', true))) return;
    let password = String(I.ftpPassword || '');
    if (I.ftpChiedi) {
      password = await A.chiedi('Password della macchina', { password: true, nota: 'Utente ' + (I.ftpUtente || '(nessuno)') + ' su ' + I.ftpHost + '. Non viene salvata.' });
      if (password === null) return;
    }
    window.__ftpEsito = (ok, msg) => A.avviso(msg);
    A.avviso('Invio a ' + I.ftpHost + '...');
    A.ANDROID.inviaFtp(String(I.ftpHost), Number(I.ftpPorta) || 21, String(I.ftpUtente || ''), password, String(I.ftpCartella || ''), nomeFile(L, true), L.righe.join('\r\n') + '\r\n', A.tabellaDi(L));
  }
  A.inviaMacchina = inviaMacchina;

  // ----- listato -----
  A.schermi.listato = {
    titolo: 'Programma ISO', preferibile: false,
    azioni() {
      const L = A.param.listato;
      if (!L) return [];
      return [el('button', { class: 'icona-pul', 'aria-label': 'Copia', html: A.icona('copia'), onclick: () => A.copia(L.righe.join('\n'), 'Programma') }),
        el('button', { class: 'icona-pul', 'aria-label': 'Condividi', html: A.icona('condividi'), onclick: () => A.condividiFile(nomeFile(L), L.righe.join('\r\n') + '\r\n', 'text/plain', A.tabellaDi(L)) })];
    },
    render(m) {
      const L = A.param.listato;
      if (!L) { m.appendChild(A.vuoto('Nessun programma: generane uno o aprine uno.', 'codice', [['Nuovo programma', 'nuovo', () => A.vai('programma')], ['Apri un programma', 'codice', () => A.vai('apri')]])); return; }
      // linguaggio della macchina (post-processor): si traduce dal programma ISO
      const modoL = L.tipo === 'tornio' ? 'tornio' : 'fresa';
      if (L.iso && !L.modificato) {
        const I = A.imp();
        if (!L.ling) L.ling = modoL === 'tornio' ? I.postTornio : I.postFresa;
        if (!O.LINGUAGGI[L.ling] || !O.LINGUAGGI[L.ling][modoL]) L.ling = 'iso';
        const tr = O.postProcessor(L.iso, { linguaggio: L.ling, modo: modoL, pers: A.persPost(I), nome: ((L.iso[1] || '').match(/\(([^)]*)\)/) || [])[1] || L.nome });
        if (tr.errore) { L.ling = 'iso'; L.righe = L.iso.slice(); L.nomeFile = null; m.appendChild(A.info(esc(tr.errore), 'avviso')); }
        else { L.righe = tr.righe; L.nomeFile = tr.nomeFile || null; if (tr.avvisi.length) m.appendChild(A.info(esc(tr.avvisi.join(' ')), 'avviso')); }
        const sel = el('select', { id: 'f-ling' }, Object.keys(O.LINGUAGGI).filter(k => O.LINGUAGGI[k][modoL]).map(k => el('option', { value: k, testo: O.LINGUAGGI[k].nome })));
        sel.value = L.ling;
        sel.addEventListener('change', () => { L.ling = sel.value; A.ridisegna(); });
        m.appendChild(el('div', { class: 'pannello' }, [el('div', { class: 'riga-campo' }, [el('label', { for: 'f-ling', testo: 'Linguaggio della macchina' }), el('div', { class: 'ctrl' }, [sel])])]));
      } else if (L.ling && L.ling !== 'iso') m.appendChild(A.info('Programma modificato a mano nel linguaggio della macchina: non si traduce più.'));
      if (L.riassunto) m.appendChild(el('div', { class: 'riassunto' }, L.riassunto.map(t => el('span', { testo: t }))));
      // ricerca
      const cerca = el('input', { id: 'f-cerca', type: 'search', placeholder: 'Cerca nel programma (es. T3, G83, Z-)', autocomplete: 'off', spellcheck: 'false' });
      const conta = el('span', { class: 'u' });
      let trovati = [], att = -1;
      const su = el('button', { class: 'icona-pul', 'aria-label': 'Precedente', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 15l6-6 6 6"/></svg>' });
      const giu = el('button', { class: 'icona-pul', 'aria-label': 'Successivo', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg>' });
      m.appendChild(el('div', { style: 'display:flex;gap:4px;align-items:center;margin-bottom:8px' }, [el('div', { class: 'ctrl', style: 'flex:1' }, [cerca, conta]), su, giu]));
      const box = el('div', { class: 'listato' });
      const area = el('textarea', { class: 'codice-in', id: 'f-listato', spellcheck: 'false', style: 'width:100%;min-height:340px;background:var(--campo);color:var(--testo);border:1px solid var(--bordo);border-radius:12px;padding:10px', hidden: true });
      m.append(box, area);
      const disegna = () => {
        const q = cerca.value.trim().toUpperCase();
        trovati = [];
        box.innerHTML = L.righe.map((r, i) => {
          const si = q && r.toUpperCase().includes(q);
          if (si) trovati.push(i);
          return '<div' + (si ? ' class="trovato"' : '') + ' data-i="' + i + '"><span class="n">' + (i + 1) + '</span><span>' + A.colora(r) + '</span></div>';
        }).join('');
        conta.textContent = q ? (trovati.length ? trovati.length + ' righe' : 'nessuna') : '';
        att = -1;
      };
      const vaiA = d => {
        if (!trovati.length) return;
        att = (att + d + trovati.length) % trovati.length;
        box.querySelectorAll('.attuale').forEach(x => x.classList.remove('attuale'));
        const r = box.querySelector('[data-i="' + trovati[att] + '"]');
        if (r) { r.classList.add('attuale'); box.scrollTop = r.offsetTop - box.clientHeight / 2; }
        conta.textContent = (att + 1) + ' di ' + trovati.length;
      };
      cerca.addEventListener('input', disegna);
      cerca.addEventListener('keydown', e => { if (e.key === 'Enter') vaiA(1); });
      su.addEventListener('click', () => vaiA(-1)); giu.addEventListener('click', () => vaiA(1));
      disegna();
      // modifica
      const bMod = el('button', { class: 'pul sec', html: A.icona('modifica') + 'Modifica' });
      let edMod = null;
      bMod.addEventListener('click', () => {
        if (area.hidden) {
          area.value = L.righe.join('\n'); area.hidden = false; box.hidden = true; bMod.innerHTML = A.icona('salvati') + 'Fine modifica'; area.focus();
          if (A.editorCodice) edMod = A.editorCodice(area, { modo: () => (L.tipo === 'tornio' ? 'tornio' : L.tipo ? 'fresa' : 'auto'), controlla: !L.ling || L.ling === 'iso', etichetta: 'Modifica del programma' });
          return;
        }
        if (edMod) { edMod.distruggi(); edMod = null; }
        L.righe = area.value.replace(/\r/g, '').split('\n');
        while (L.righe.length > 1 && L.righe[L.righe.length - 1] === '') L.righe.pop();
        if (L.ling && L.ling !== 'iso') L.modificato = true; else if (L.iso) L.iso = L.righe.slice();
        if (L.idSalvato) { const v = (A.mem.salvati || []).find(x => x.id === L.idSalvato); if (v) { v.righe = L.righe.slice(); v.iso = L.modificato ? null : (L.iso || null); A.salva(); } }
        area.hidden = true; box.hidden = false; bMod.innerHTML = A.icona('modifica') + 'Modifica'; disegna();
        A.avviso(L.idSalvato ? 'Modifiche salvate' : 'Modifiche fatte: premi Tieni per salvarle');
      });
      m.appendChild(el('div', { class: 'pulsanti' }, [
        el('button', { class: 'pul', html: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>Simula', onclick: () => {
          const isoOk = L.iso && !L.modificato ? L.iso : (!L.ling || L.ling === 'iso' ? L.righe : null);
          if (!isoOk) { A.avviso('La simulazione legge solo il programma ISO'); return; }
          A.param.sim = { testo: isoOk.join('\n'), modo: L.tipo === 'tornio' ? 'tornio' : L.tipo ? 'fresa' : 'auto', titolo: L.nome }; A.vai('simula');
        } }),
        bMod]));
      m.appendChild(el('div', { class: 'pulsanti' }, [el('button', { class: 'pul sec', id: 'l-pronto', html: A.icona('tolleranza') + 'Pronto per la macchina?', onclick: () => {
        const iso = L.iso && !L.modificato ? L.iso : (!L.ling || L.ling === 'iso' ? L.righe : null);
        if (!iso) { A.avviso('Il controllo legge solo il programma ISO'); return; }
        const testo = iso.join('\n'); A.param.pronto = { testo, tabella: L.tabella, modo: L.tipo === 'tornio' ? 'tornio' : L.tipo ? 'fresa' : 'auto', fatti: A.param.pronto && A.param.pronto.testo === testo ? A.param.pronto.fatti : {} }; A.vai('pronto');
      } })]));
      m.appendChild(el('div', { class: 'pulsanti' }, [
        el('button', { class: 'pul sec', html: A.icona('salva') + 'File .nc', onclick: () => A.scarica(nomeFile(L), L.righe.join('\r\n') + '\r\n', A.tabellaDi(L)) }),
        el('button', { class: 'pul sec', html: A.icona('salvati') + 'Salva in...', onclick: () => A.salvaIn(nomeFile(L), L.righe.join('\r\n') + '\r\n', A.tabellaDi(L)) })]));
      m.appendChild(el('div', { class: 'pulsanti' }, [
        el('button', { class: 'pul sec', html: A.icona('condividi') + 'Invia alla macchina', onclick: () => inviaMacchina(L) }),
        el('button', { class: 'pul sec', html: A.icona('salvati') + 'Tieni', onclick: () => salvaInArchivio(L) })]));
      m.appendChild(el('div', { class: 'pulsanti' }, [
        el('button', { class: 'pul sec', html: A.icona('tabella') + 'Foglio di attrezzaggio', onclick: () => A.foglioDaProgramma && A.foglioDaProgramma(Object.assign({}, L, { righe: L.iso && !L.modificato ? L.iso : L.righe })) }),
        el('button', { class: 'pul sec', id: 'l-riparti', html: A.icona('avanti') + 'Riparti da metà', onclick: () => {
          const iso = L.iso && !L.modificato ? L.iso : (!L.ling || L.ling === 'iso' ? L.righe : null);
          if (!iso) { A.avviso('La ripartenza legge solo il programma ISO'); return; }
          A.param.riparti = { testo: iso.join('\n'), nome: L.nome, modo: L.tipo === 'tornio' ? 'tornio' : L.tipo ? 'fresa' : 'auto' }; A.sezione('riparti').riga = ''; A.vai('riparti');
        } })]));
      m.appendChild(el('div', { class: 'pulsanti' }, [
        el('button', { class: 'pul sec', id: 'l-blocco', html: A.icona('modifica') + 'Modifica in blocco', onclick: () => {
          const iso = L.iso && !L.modificato ? L.iso : (!L.ling || L.ling === 'iso' ? L.righe : null);
          if (!iso) { A.avviso('Modifica in blocco legge solo il programma ISO'); return; }
          A.param.trasforma = { testo: iso.join('\n'), nome: L.nome, modo: L.tipo === 'tornio' ? 'tornio' : L.tipo ? 'fresa' : 'auto' }; A.vai('trasforma');
        } }),
        L.tipo === 'tornio' ? null : el('button', { class: 'pul sec', id: 'l-serie', html: A.icona('tabella') + 'Più pezzi', onclick: () => {
          const iso = L.iso && !L.modificato ? L.iso : (!L.ling || L.ling === 'iso' ? L.righe : null);
          if (!iso) { A.avviso('Più pezzi legge solo il programma ISO'); return; }
          A.param.serie = { testo: iso.join('\n'), nome: L.nome, modo: L.tipo ? 'fresa' : 'auto' }; const q = A.sezione('serie'); q.px = q.py = ''; A.vai('serie');
        } })]));
      if (L.avvisi && L.avvisi.length) m.appendChild(A.info(esc(L.avvisi.join(' '))));
      m.appendChild(A.info('Controlla sempre il programma in simulazione o a vuoto prima di lavorare.', 'avviso'));
    }
  };

  // ----- apri un programma -----
  /** Di che programma si tratta: il numero O, o la prima riga che dice qualcosa. Cosi il nome del file non resta a un altro programma incollato dopo. */
  const firma = t => { const r = O.pulisciTesto(String(t).slice(0, 5000)).split('\n').map(x => x.trim()).filter(x => x && x !== '%'); return (r.find(x => /^[O:]\s*\d+/i.test(x)) || r[0] || '').replace(/\(.*$/, '').trim().toUpperCase(); };
  const pulisciNome = n => String(n || '').replace(/^.*[\\/]/, '').replace(/[\x00-\x1f:*?"<>|]/g, '_').trim().slice(0, 120);
  /** Il nome del file aperto, se il testo e ancora quel programma. */
  const nomeAperto = (v, testo) => (v && v.file && typeof v.file.nome === 'string' && v.file.nome && v.file.firma === firma(testo) ? v.file.nome : undefined);
  /**
   * Il testo che sta in "Controlla un programma" si puo sostituire? Se e scritto, letto da una foto o cambiato a mano lo chiede (chiede: che cosa si perde);
   * un file solo aperto, o un esempio dell'app (nostro: testo => vero), si sostituisce e basta.
   */
  A.lasciaTesto = async function (nuovo, nostro, chiede) {
    const v = A.sezione('apri'), ora = String(v.testo || '');
    return !ora.trim() || ora === nuovo || A.hash(ora) === v.impronta || !!(nostro && nostro(ora.trim())) ||
      !!await A.conferma('Sostituire il programma?', chiede || 'In "Controlla un programma" c\'è già un testo: aprendo il file si perde.', 'Sostituisci', true);
  };
  /** Mette un programma in "Controlla un programma" e lo mostra. p = {testo, tabella, nome del file, modo, senza: non chiede, nostro, chiede}. Falso: si e tenuto quello di prima. */
  A.apriTesto = async function (p) {
    if (!p.senza && !await A.lasciaTesto(p.testo, p.nostro, p.chiede)) return false;
    Object.assign(A.sezione('apri'), { testo: p.testo, tabella: p.tabella || '', modo: p.modo || 'auto', impronta: A.hash(p.testo), file: p.nome ? { nome: pulisciNome(p.nome), firma: firma(p.testo) } : null });
    A.salva(); A.vai('apri'); return true;
  };
  /** Come si apre un programma: il telefono li riceve dalle altre app, sul PC si trascinano. */
  const COME = A.ANDROID && A.ANDROID.inAttesa ? 'Incolla un programma o scegli un file. Se è in un messaggio o nella posta: premi Condividi e scegli CNC Toolbox.'
    : window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches ? 'Incolla un programma, scegli un file o trascinalo qui.' : 'Incolla un programma o scegli un file.';
  A.schermi.apri = {
    titolo: 'Controlla un programma',
    render(m) {
      const v = A.sezione('apri');
      const pan = el('div', { class: 'pannello' }), esito = el('div');
      const notaFoto = el('div');
      // lettura da foto: le righe corrette da controllare e il seguito con un'altra foto (programmi lunghi)
      let lettura = null;   // { letto: testo come letto (per trovare le righe ripetute), righe: [{prima, dopo, dubbia, stato}], ripetute }
      const righeProgramma = () => String(v.testo || '').split('\n');
      // il testo letto con evidenziati i caratteri che la correzione ha cambiato (la O e lo 0 si somigliano: si deve vedere)
      const segnaCambiati = (letto, corretto) => {
        const a = letto.replace(/^\d{1,5}\s+(?=[A-Za-z%(#:;])/, ''), A2 = a.toUpperCase(), B = corretto.toUpperCase();
        const n = A2.length, m = B.length, L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
        for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A2[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
        let i = 0, j = 0, out = '';
        while (i < n) {
          if (j < m && A2[i] === B[j]) { out += esc(a[i]); i++; j++; }
          else if (j < m && L[i][j + 1] >= L[i + 1][j]) j++;
          else { out += /\s/.test(a[i]) ? a[i] : '<mark>' + esc(a[i]) + '</mark>'; i++; }
        }
        return out;
      };
      const mostraLettura = () => {
        notaFoto.innerHTML = '';
        if (!lettura) return;
        const R = lettura.righe, resta = R.filter(x => !x.stato).length;
        notaFoto.appendChild(A.info('<b>Letto dalla foto: ' + righeProgramma().filter(x => x.trim()).length + ' righe</b>' + (lettura.tolte ? ', ' + lettura.tolte + ' tolte (non erano programma)' : '') +
          (lettura.ripetute ? ', ' + lettura.ripetute + ' righe ripetute tra una foto e l\'altra tenute una volta sola' : '') + '. Confronta il testo con lo schermo prima di fidarti: una cifra letta male cambia la quota.', 'avviso'));
        const box = el('div', { class: 'pannello foto-controllo' }, [el('div', { class: 'sez', style: 'margin:4px 0 8px', testo: (R.length ? 'Righe corrette: ' + resta + ' da controllare' : 'Nessuna riga corretta') + (lettura.ripetute ? ' · ' + lettura.ripetute + ' righe ripetute tolte' : '') })]);
        R.forEach(x => {
          const ing = el('input', { type: 'text', value: x.dopo, spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Riga corretta' });
          const cambia = nuovo => {
            const L = righeProgramma(); let i = L.indexOf(x.dopo);
            if (i < 0) return;
            L[i] = nuovo; x.dopo = nuovo; f.metti('testo', L.join('\n'));
          };
          ing.addEventListener('change', () => { const t = ing.value.trim().toUpperCase(); if (!t || t === x.dopo) return; cambia(t); x.stato = 'ok'; mostraLettura(); analizza(); });
          const si = el('button', { class: 'dd-si' + (x.stato ? ' on' : ''), 'aria-label': 'La riga è giusta', 'aria-pressed': x.stato ? 'true' : 'false', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>', onclick: () => { x.stato = x.stato ? null : 'ok'; mostraLettura(); } });
          box.appendChild(el('div', { class: 'foto-riga' + (x.stato ? ' ok' : '') + (x.dubbia ? ' dubbia' : '') }, [
            el('div', { class: 'foto-prima' }, [el('small', { html: (x.dubbia ? 'Dubbia, letto: ' : 'Letto: ') + segnaCambiati(x.prima, x.dopo) })]),
            el('div', { class: 'foto-dopo' }, [el('div', { class: 'ctrl' }, [ing]), si])]));
        });
        notaFoto.appendChild(box);
        notaFoto.appendChild(el('div', { class: 'pulsanti' }, [el('button', { class: 'pul sec', id: 'foto-agg', html: A.icona('fotocamera') + 'Aggiungi un\'altra foto (il seguito)', onclick: () => leggi(true) })]));
      };
      /** Quello che si fa del testo letto da una foto; seguito = e il resto del programma della foto di prima. */
      const prendiFoto = seguito => (testo, errore) => {
        if (errore || !testo) { A.avviso(errore || 'Nella foto non ho trovato testo'); return; }
        const p = O.pulisciLettura(testo);
        const nuove = p.righe.map(x => ({ prima: x.prima, dopo: x.dopo, dubbia: x.dubbia, stato: null, riga: x.riga }));
        if (seguito && lettura) {
          // le righe ripetute si cercano nel testo come era stato letto, cosi le correzioni fatte a mano non contano
          const u = O.uniscLetture(lettura.letto, p.testo);
          const resto = p.testo.split('\n').slice(u.ripetute);
          const prima = righeProgramma().filter(x => x.trim());
          f.metti('testo', prima.concat(resto).join('\n'));
          lettura.letto = u.testo; lettura.ripetute += u.ripetute; lettura.tolte += p.tolte;
          lettura.righe = lettura.righe.concat(nuove.filter(x => x.riga >= u.ripetute));
        } else {
          f.metti('modo', 'auto'); f.metti('testo', p.testo);
          lettura = { letto: p.testo, righe: nuove, ripetute: 0, tolte: p.tolte };
        }
        mostraLettura();
        analizza();
      };
      const leggi = seguito => {
        if (A.pro && !A.pro.chiedi('Lettura da foto')) return;
        if (!A.ANDROID || !A.ANDROID.leggiFoto) { A.avviso('La lettura delle foto funziona nell\'app Android (APK). Qui incolla il testo o scegli un file.'); return; }
        window.__fotoLetta = prendiFoto(seguito); A.ANDROID.leggiFoto();
      };
      const daFoto = A.param.fotoLetta; A.param.fotoLetta = null;   // le righe lette da una foto mandata da un'altra app
      const foto = el('button', { class: 'pul', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>Leggi da una foto', onclick: () => leggi(false) });
      m.append(el('div', { class: 'pulsanti' }, [foto, el('button', { class: 'pul sec', html: A.icona('salvati') + 'Scegli un file', onclick: () => A.scegliByte((b, nome) => A.apriFile(nome, b, true)) })]), notaFoto, pan,
        el('div', { class: 'pulsanti' }, [el('button', { class: 'pul', html: A.icona('codice') + 'Controlla e simula', onclick: () => analizza() })]), esito);
      const f = A.modulo(pan, [{ id: 'modo', et: 'Macchina', tipo: 'scelta', scelte: [['auto', 'La riconosce da sola'], ['fresa', 'Fresa'], ['tornio', 'Tornio']] },
        { id: 'testo', et: 'Programma (incollalo qui)', tipo: 'area', mono: true, righe: 10 }], v, () => {});
      if (A.editorCodice) A.editorCodice(pan.querySelector('#f-testo'), { modo: () => v.modo, etichetta: 'Programma da controllare' });
      const det = el('details', { class: 'carta-det' }, [el('summary', { testo: 'Grezzo e staffe (facoltativo)' })]);
      const panIng = el('div', { class: 'pannello' });
      det.appendChild(panIng);
      pan.parentNode.insertBefore(det, pan.nextSibling);
      A.modulo(panIng, [{ id: 'glx', et: 'Grezzo X', u: 'mm', sub: 'angolo in basso a sinistra in X0 Y0' }, { id: 'gly', et: 'Grezzo Y', u: 'mm' }, { id: 'glz', et: 'Spessore del grezzo', u: 'mm', sub: 'Z0 è la faccia sopra' },
        { id: 'gtd', et: 'Tornio: diametro del grezzo', u: 'mm', sub: 'serve a vedere il materiale che si asporta' }, { id: 'gtl', et: 'Tornio: lunghezza del grezzo', u: 'mm', sub: 'dalla faccia davanti fino in fondo' },
        { id: 'gts', et: 'Tornio: sovrametallo davanti', u: 'mm', sub: 'quanto il grezzo sporge oltre Z0 (se vuoto: 1)' },
        { id: 'spMorsa', et: 'Fresa: il pezzo esce dalla morsa di', u: 'mm', sub: 'altezza sopra le ganasce (vuoto = niente morsa)' }, { id: 'dPorta', et: 'Fresa: Ø del portautensile', u: 'mm', sub: 'urti con la sporgenza della tabella utensili (vuoto = 40)' },
        { id: 'spMandrino', et: 'Tornio: sporgenza dal mandrino', u: 'mm', sub: 'quanto il grezzo esce dalle griffe (vuoto = niente mandrino)' },
        { id: 'staffe', et: 'Staffe: X1 Y1 X2 Y2 altezza, una per riga', tipo: 'area', mono: true, righe: 3, sub: 'altezza sopra Z0 della parte alta' },
        { id: 'raggioDef', et: 'Raggio fresa se non è in tabella', u: 'mm', sub: 'serve alla compensazione G41/G42 e agli urti' }], v, () => {});
      const analizza = () => {
        esito.innerHTML = '';
        if (!String(v.testo || '').trim()) { v.tabella = ''; esito.appendChild(A.info(COME)); return; }
        const r = O.controllaISO(v.testo, { modo: v.modo });
        const ing = ingombriDa(v);
        if (r.modo === 'fresa' && ing) {
          if (r.segmenti.some(q => q.comp)) r.segmentiCentro = O.centroFresa(r.segmenti, A.raggioComp(r, v));
          ing.raggio = t => { const u = A.datiUtensile(r, v, t); return u ? u.d / 2 : 0; };
          r.segnalazioni = r.segnalazioni.concat(O.controllaIngombri(r, ing)).sort((a, b) => (a.livello === b.livello ? 0 : a.livello === 'errore' ? -1 : 1) || a.riga - b.riga);
        }
        if (A.modelloMateriale) A.modelloMateriale(r, v.testo, v);
        mostraAnalisi(esito, r, v.testo, 'Programma aperto', true, { ingombri: v, correggi: t => { f.metti('testo', t); analizza(); } });
      };
      if (daFoto) { window.__fotoLetta = null; prendiFoto(false)(daFoto); } else if (String(v.testo || '').trim()) analizza();
    }
  };
  /** Riassunto di un programma letto: quote, utensili, tempo, avvisi, pulsanti. */
  function ingombriDa(v) {
    const lx = O.num(v.glx), ly = O.num(v.gly), lz = O.num(v.glz);
    const staffe = String(v.staffe || '').split('\n').map(r => r.trim().replace(/,/g, '.').split(/\s+/).map(Number)).filter(q => q.length >= 5 && q.slice(0, 5).every(isFinite))
      .map(q => ({ x0: Math.min(q[0], q[2]), y0: Math.min(q[1], q[3]), x1: Math.max(q[0], q[2]), y1: Math.max(q[1], q[3]), z: q[4] }));
    if (!(lz > 0) && !staffe.length) return null;
    return { grezzo: lz > 0 ? { lx: lx || 0, ly: ly || 0, lz } : null, staffe };
  }
  A.ingombriDa = ingombriDa;
  /** Il controllo del programma: errori e avvisi riga per riga. */
  function mostraControllo(m, r, extra) {
    const S = r.segnalazioni || [];
    // correzioni con un tocco (solo dove il testo si puo cambiare: schermata "Controlla un programma")
    const fix = extra && extra.correggi && O.correzioniISO ? O.correzioniISO(r.righe.join('\n'), r) : [];
    const fixDi = x => fix.find(c => c.riga === x.riga && c.testo === x.testo);
    const err = S.filter(x => x.livello === 'errore'), avv = S.filter(x => x.livello === 'avviso'), note = S.filter(x => x.livello === 'nota');
    m.appendChild(el('div', { class: 'sez', testo: 'Controllo del programma' }));
    m.appendChild(el('div', { class: 'controllo-esito ' + (err.length ? 'fuori' : avv.length ? 'avviso' : 'buona'), testo: err.length ? err.length + (err.length === 1 ? ' errore' : ' errori') + (avv.length ? ' e ' + avv.length + (avv.length === 1 ? ' avviso' : ' avvisi') : '') : avv.length ? 'Nessun errore, ' + avv.length + (avv.length === 1 ? ' avviso' : ' avvisi') : 'Nessun errore trovato' }));
    if (!err.length && !avv.length && !note.length) return;
    const lista = el('div', { class: 'controllo' });
    err.concat(avv, note).slice(0, 80).forEach(x => {
      const riga = x.riga >= 0 ? (r.righe[x.riga] || '').trim() : '';
      lista.appendChild(el('div', { class: 'controllo-voce ' + x.livello }, [
        el('div', { class: 'controllo-riga' }, [el('b', { testo: x.riga >= 0 ? 'Riga ' + (x.riga + 1) : 'Programma' }), riga ? el('code', { testo: riga.length > 60 ? riga.slice(0, 60) + '…' : riga }) : null]),
        el('div', { testo: x.testo }),
        fixDi(x) ? el('button', { class: 'pul sec piccolo', testo: fixDi(x).etichetta, onclick: () => extra.correggi(O.applicaCorrezioni(r.righe.join('\n'), [fixDi(x)])) }) : null]));
    });
    m.appendChild(lista);
    const imp = A.lezioniPerErrori ? A.lezioniPerErrori(err.concat(avv)) : [];
    if (imp.length) m.appendChild(el('div', { class: 'menu imp-aiuto' }, imp));
    if (fix.length > 1) m.appendChild(el('div', { class: 'pulsanti' }, [el('button', { class: 'pul', testo: 'Correggi tutto (' + fix.length + ')', onclick: () => extra.correggi(O.applicaCorrezioni(r.righe.join('\n'), fix)) })]), el('p', { class: 'nota', testo: 'Cambia solo il testo del programma: rileggilo prima di usarlo.' }));
    else if (fix.length === 1) m.appendChild(el('p', { class: 'nota', testo: 'La correzione cambia solo il testo del programma: rileggilo prima di usarlo.' }));
  }
  A.mostraControllo = mostraControllo;
  function mostraAnalisi(m, r, testo, titolo, controllo, extra) {
    if (r.errore) m.appendChild(el('p', { class: 'errore', testo: 'Il programma si ferma: ' + r.errore }));
    if (controllo) mostraControllo(m, r, extra);
    const Lm = r.limiti, q = (k, w) => (Lm[k][w] === null ? '—' : fmt(Lm[k][w], 3));
    m.appendChild(A.misuratore('Tempo stimato', fmt(r.tempo, r.tempo < 10 ? 1 : 0), 'min'));
    const tor = r.modo === 'tornio';
    m.appendChild(el('div', { class: 'sez', testo: 'Quote di lavoro (min / max)' }));
    m.appendChild(A.griglia([[tor ? 'X (diametro)' : 'X', q('x', 'minLavoro') + ' / ' + q('x', 'maxLavoro'), 'mm'],
      !tor ? ['Y', q('y', 'minLavoro') + ' / ' + q('y', 'maxLavoro'), 'mm'] : null, ['Z', q('z', 'minLavoro') + ' / ' + q('z', 'maxLavoro'), 'mm'],
      ['Corsa totale X', fmt(Lm.x.min, 1) + ' / ' + fmt(Lm.x.max, 1), 'mm'], ['Corsa totale Z', fmt(Lm.z.min, 1) + ' / ' + fmt(Lm.z.max, 1), 'mm']]));
    if (r.utensili.length) {
      m.appendChild(el('div', { class: 'sez', testo: 'Utensili' }));
      const tab = A.tabellaUt ? A.tabellaUt() : [];
      m.appendChild(el('div', { class: 'pannello', style: 'padding:4px 8px', html: '<div class="scorri"><table><tr><th>T</th><th>Descrizione</th><th>S</th><th>F</th><th>Lavoro</th></tr>' +
        r.utensili.map(u => { const d = tab.find(x => Number(x.t) === u.t); return '<tr><td><b>' + u.t + '</b></td><td>' + esc(d ? descrUt(d) : (u.commento || '')) + '</td><td>' + u.s.join(', ') + '</td><td>' + u.f.map(x => fmt(x, 3)).join(', ') + '</td><td>' + fmt(u.lunghezza / 1000, 2) + ' m</td></tr>'; }).join('') + '</table></div>' }));
    }
    if (r.messaggi.length) m.appendChild(A.info(r.messaggi.map(x => '<b>' + esc(x.testo) + '</b> (riga ' + (x.riga + 1) + ')').join('<br>'), 'avviso'));
    if (!controllo && r.segnalazioni && r.segnalazioni.length) mostraControllo(m, r);
    m.appendChild(el('div', { class: 'pulsanti' }, [
      el('button', { class: 'pul', html: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>Simula', onclick: () => { A.param.sim = { testo, modo: r.modo, titolo, ingombri: extra && extra.ingombri }; A.vai('simula'); } }),
      el('button', { class: 'pul sec', html: A.icona('codice') + 'Listato', onclick: () => {
        const righe = O.pulisciTesto(testo).split('\n');
        while (righe.length > 1 && righe[righe.length - 1] === '') righe.pop();   // le righe vuote in fondo al file
        const aperto = nomeAperto(extra && extra.ingombri, testo), nome = (righe.find(x => /^\s*O\d+/i.test(x)) || (aperto || 'O0001').replace(/\.\w{1,4}$/, '')).trim().split(/\s|\(/)[0];
        A.param.listato = { righe, nome, nomeAperto: aperto, tipo: r.modo, tabella: extra && extra.ingombri && extra.ingombri.tabella }; A.vai('listato');
      } })]));
    if (A.mostraSpiegazione && !(extra && extra.senzaSpiegazione)) A.mostraSpiegazione(m, r, testo);
    m.appendChild(A.info('Senza origini, correttori e cicli fissi del tornio: il percorso è quello scritto nel programma, a centro utensile.'));
  }
  A.mostraAnalisi = mostraAnalisi;
  function descrUt(u) {
    const it = (O.UTENSILI.find(x => x[0] === u.tipo) || [0, u.tipo || ''])[1], tipo = window.Lingua ? window.Lingua.t(it) : it;
    return (u.nome ? A.scritto(u.nome) + ' · ' : '') + tipo + (u.d ? ' D' + fmt(O.num(u.d)) : '') + (u.l ? ' L' + fmt(O.num(u.l)) : '') + (u.z ? ' z' + u.z : '');
  }
  A.descrUt = descrUt;

})();
