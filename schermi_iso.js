// ===== Hich-Officina: listato (cerca, modifica, invia), apertura di un programma e simulazione animata =====
(function () {
  'use strict';
  const A = window.App, O = A.O, el = A.el, esc = A.esc, fmt = A.fmt;

  const nomeFile = L => {
    if (L.nomeFile) return L.nomeFile;
    const f = A.imp().nomeFtp || 'O0001.nc';
    const base = (L.nome || 'O0001').replace(/[^A-Za-z0-9_-]/g, '') || 'O0001';
    return f === 'O0001' ? base : base + (f === 'O0001.NC' ? '.NC' : '.nc');
  };
  A.nomeFile = nomeFile;
  function salvaInArchivio(L) {
    const arch = A.mem.salvati = A.mem.salvati || [];
    const titolo = ((L.righe[1] || '').match(/\(([^)]*)\)/) || [])[1] || L.nome;
    const voce = { id: Date.now(), nome: L.nome, titolo, tipo: L.tipo, data: new Date().toISOString().slice(0, 10), righe: L.righe.slice(),
      iso: L.iso && !L.modificato ? L.iso.slice() : null, ling: L.ling || 'iso' };
    arch.unshift(voce);
    if (arch.length > 100) arch.length = 100;
    L.idSalvato = voce.id;
    A.salva(); A.avviso('Salvato in Programmi salvati');
  }
  A.salvaInArchivio = salvaInArchivio;

  /** Manda il programma alla macchina (solo nell'APK). */
  async function inviaMacchina(L) {
    const I = A.imp();
    if (!A.ANDROID || !A.ANDROID.inviaFtp) { A.avviso('L\'invio alla macchina si fa dall\'app Android (APK)'); return; }
    if (!I.ftpHost) { A.avviso('Scrivi prima l\'indirizzo della macchina in Impostazioni'); A.vai('impostazioni'); return; }
    let password = String(I.ftpPassword || '');
    if (I.ftpChiedi) {
      password = await A.chiedi('Password della macchina', { password: true, nota: 'Utente ' + (I.ftpUtente || '(nessuno)') + ' su ' + I.ftpHost + '. Non viene salvata.' });
      if (password === null) return;
    }
    window.__ftpEsito = (ok, msg) => A.avviso(msg);
    A.avviso('Invio a ' + I.ftpHost + '...');
    A.ANDROID.inviaFtp(String(I.ftpHost), Number(I.ftpPorta) || 21, String(I.ftpUtente || ''), password, String(I.ftpCartella || ''), nomeFile(L), L.righe.join('\r\n') + '\r\n');
  }
  A.inviaMacchina = inviaMacchina;

  // ----- listato -----
  A.schermi.listato = {
    titolo: 'Programma ISO', preferibile: false,
    azioni() {
      const L = A.param.listato;
      if (!L) return [];
      return [el('button', { class: 'icona-pul', 'aria-label': 'Copia', html: A.icona('copia'), onclick: () => A.copia(L.righe.join('\n'), 'Programma') }),
        el('button', { class: 'icona-pul', 'aria-label': 'Condividi', html: A.icona('condividi'), onclick: () => A.condividiFile(nomeFile(L), L.righe.join('\r\n') + '\r\n', 'text/plain') })];
    },
    render(m) {
      const L = A.param.listato;
      if (!L) { m.appendChild(el('div', { class: 'vuoto', testo: 'Nessun programma: generane uno o aprine uno.' })); return; }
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
      } else if (L.ling && L.ling !== 'iso') m.appendChild(A.info('Programma modificato a mano nel linguaggio della macchina: non si traduce piu.'));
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
      m.appendChild(el('div', { class: 'pulsanti' }, [
        el('button', { class: 'pul sec', html: A.icona('salva') + 'File .nc', onclick: () => A.scarica(nomeFile(L), L.righe.join('\r\n') + '\r\n') }),
        el('button', { class: 'pul sec', html: A.icona('salvati') + 'Salva in...', onclick: () => A.salvaIn(nomeFile(L), L.righe.join('\r\n') + '\r\n') })]));
      m.appendChild(el('div', { class: 'pulsanti' }, [
        el('button', { class: 'pul sec', html: A.icona('condividi') + 'Invia alla macchina', onclick: () => inviaMacchina(L) }),
        el('button', { class: 'pul sec', html: A.icona('salvati') + 'Tieni', onclick: () => salvaInArchivio(L) })]));
      m.appendChild(el('div', { class: 'pulsanti' }, [
        el('button', { class: 'pul sec', html: A.icona('tabella') + 'Foglio di attrezzaggio', onclick: () => A.foglioDaProgramma && A.foglioDaProgramma(Object.assign({}, L, { righe: L.iso && !L.modificato ? L.iso : L.righe })) })]));
      if (L.avvisi && L.avvisi.length) m.appendChild(A.info(esc(L.avvisi.join(' '))));
      m.appendChild(A.info('Controlla sempre il programma in simulazione o a vuoto prima di lavorare.', 'avviso'));
    }
  };

  // ----- apri un programma -----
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
          const si = el('button', { class: 'dd-si' + (x.stato ? ' on' : ''), 'aria-label': 'La riga e giusta', 'aria-pressed': x.stato ? 'true' : 'false', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>', onclick: () => { x.stato = x.stato ? null : 'ok'; mostraLettura(); } });
          box.appendChild(el('div', { class: 'foto-riga' + (x.stato ? ' ok' : '') + (x.dubbia ? ' dubbia' : '') }, [
            el('div', { class: 'foto-prima' }, [el('small', { html: (x.dubbia ? 'Dubbia, letto: ' : 'Letto: ') + segnaCambiati(x.prima, x.dopo) })]),
            el('div', { class: 'foto-dopo' }, [el('div', { class: 'ctrl' }, [ing]), si])]));
        });
        notaFoto.appendChild(box);
        notaFoto.appendChild(el('div', { class: 'pulsanti' }, [el('button', { class: 'pul sec', id: 'foto-agg', html: A.icona('fotocamera') + 'Aggiungi un\'altra foto (il seguito)', onclick: () => leggi(true) })]));
      };
      const leggi = seguito => {
        if (!A.ANDROID || !A.ANDROID.leggiFoto) { A.avviso('La lettura delle foto funziona nell\'app Android (APK). Qui incolla il testo o scegli un file.'); return; }
        window.__fotoLetta = (testo, errore) => {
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
        A.ANDROID.leggiFoto();
      };
      const foto = el('button', { class: 'pul', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>Leggi da una foto', onclick: () => leggi(false) });
      m.append(el('div', { class: 'pulsanti' }, [foto, el('button', { class: 'pul sec', html: A.icona('salvati') + 'Scegli un file', onclick: () => A.scegliTesto(t => { f.metti('testo', t); analizza(); }) })]), notaFoto, pan,
        el('div', { class: 'pulsanti' }, [el('button', { class: 'pul', html: A.icona('codice') + 'Controlla e simula', onclick: () => analizza() })]), esito);
      const f = A.modulo(pan, [{ id: 'modo', et: 'Macchina', tipo: 'scelta', scelte: [['auto', 'La riconosce da sola'], ['fresa', 'Fresa'], ['tornio', 'Tornio']] },
        { id: 'testo', et: 'Programma (incollalo qui)', tipo: 'area', mono: true, righe: 10 }], v, () => {});
      if (A.editorCodice) A.editorCodice(pan.querySelector('#f-testo'), { modo: () => v.modo, etichetta: 'Programma da controllare' });
      const det = el('details', { class: 'carta-det' }, [el('summary', { testo: 'Grezzo e staffe (facoltativo)' })]);
      const panIng = el('div', { class: 'pannello' });
      det.appendChild(panIng);
      pan.parentNode.insertBefore(det, pan.nextSibling);
      A.modulo(panIng, [{ id: 'glx', et: 'Grezzo X', u: 'mm', sub: 'angolo in basso a sinistra in X0 Y0' }, { id: 'gly', et: 'Grezzo Y', u: 'mm' }, { id: 'glz', et: 'Spessore del grezzo', u: 'mm', sub: 'Z0 e la faccia sopra' },
        { id: 'gtd', et: 'Tornio: diametro del grezzo', u: 'mm', sub: 'serve a vedere il materiale che si asporta' }, { id: 'gtl', et: 'Tornio: lunghezza del grezzo', u: 'mm', sub: 'dalla faccia davanti fino in fondo' },
        { id: 'gts', et: 'Tornio: sovrametallo davanti', u: 'mm', sub: 'quanto il grezzo sporge oltre Z0 (se vuoto: 1)' },
        { id: 'spMorsa', et: 'Fresa: il pezzo esce dalla morsa di', u: 'mm', sub: 'altezza sopra le ganasce (vuoto = niente morsa)' }, { id: 'dPorta', et: 'Fresa: Ø del portautensile', u: 'mm', sub: 'urti con la sporgenza della tabella utensili (vuoto = 40)' },
        { id: 'spMandrino', et: 'Tornio: sporgenza dal mandrino', u: 'mm', sub: 'quanto il grezzo esce dalle griffe (vuoto = niente mandrino)' },
        { id: 'staffe', et: 'Staffe: X1 Y1 X2 Y2 altezza, una per riga', tipo: 'area', mono: true, righe: 3, sub: 'altezza sopra Z0 della parte alta' },
        { id: 'raggioDef', et: 'Raggio fresa se non e in tabella', u: 'mm', sub: 'serve alla compensazione G41/G42 e agli urti' }], v, () => {});
      const analizza = () => {
        esito.innerHTML = '';
        if (!String(v.testo || '').trim()) { esito.appendChild(A.info('Incolla un programma o scegli un file.')); return; }
        const r = O.controllaISO(v.testo, { modo: v.modo });
        const ing = ingombriDa(v);
        if (r.modo === 'fresa' && ing) {
          if (r.segmenti.some(q => q.comp)) r.segmentiCentro = O.centroFresa(r.segmenti, raggioDi(v.raggioDef));
          ing.raggio = raggioDi(v.raggioDef);
          r.segnalazioni = r.segnalazioni.concat(O.controllaIngombri(r, ing)).sort((a, b) => (a.livello === b.livello ? 0 : a.livello === 'errore' ? -1 : 1) || a.riga - b.riga);
        }
        if (A.modelloMateriale) A.modelloMateriale(r, v.testo, v);
        mostraAnalisi(esito, r, v.testo, 'Programma aperto', true, { ingombri: v, correggi: t => { f.metti('testo', t); analizza(); } });
      };
      if (String(v.testo || '').trim()) analizza();
    }
  };
  /** Riassunto di un programma letto: quote, utensili, tempo, avvisi, pulsanti. */
  /** Il raggio della fresa dal T: tabella utensili (diametro / 2), altrimenti il raggio scritto. */
  function raggioDi(def) {
    const tab = A.tabellaUt ? A.tabellaUt() : [];
    return t => { const u = tab.find(x => Number(x.t) === Number(t) && Number(x.d) > 0); return u ? Number(u.d) / 2 : (O.num(def) > 0 ? O.num(def) : 0); };
  }
  function ingombriDa(v) {
    const lx = O.num(v.glx), ly = O.num(v.gly), lz = O.num(v.glz);
    const staffe = String(v.staffe || '').split('\n').map(r => r.trim().replace(/,/g, '.').split(/\s+/).map(Number)).filter(q => q.length >= 5 && q.slice(0, 5).every(isFinite))
      .map(q => ({ x0: Math.min(q[0], q[2]), y0: Math.min(q[1], q[3]), x1: Math.max(q[0], q[2]), y1: Math.max(q[1], q[3]), z: q[4] }));
    if (!(lz > 0) && !staffe.length) return null;
    return { grezzo: lz > 0 ? { lx: lx || 0, ly: ly || 0, lz } : null, staffe };
  }
  A.ingombriDa = ingombriDa; A.raggioDi = raggioDi;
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
    if (fix.length > 1) m.appendChild(el('div', { class: 'pulsanti' }, [el('button', { class: 'pul', testo: 'Correggi tutto (' + fix.length + ')', onclick: () => extra.correggi(O.applicaCorrezioni(r.righe.join('\n'), fix)) }),
      el('span', { class: 'nota', testo: 'Cambia solo il testo del programma: rileggilo prima di usarlo.' })]));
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
        const righe = String(testo).replace(/\r/g, '').split('\n');
        const nome = (righe.find(x => /^\s*O\d+/i.test(x)) || 'O0001').trim().split(/\s|\(/)[0];
        A.param.listato = { righe, nome, tipo: r.modo }; A.vai('listato');
      } })]));
    if (A.mostraSpiegazione && !(extra && extra.senzaSpiegazione)) A.mostraSpiegazione(m, r, testo);
    m.appendChild(A.info('Senza origini, correttori e cicli fissi del tornio: il percorso e quello scritto nel programma, a centro utensile.'));
  }
  A.mostraAnalisi = mostraAnalisi;
  function descrUt(u) {
    const tipo = (O.UTENSILI.find(x => x[0] === u.tipo) || [0, u.tipo || ''])[1];
    return (u.nome ? u.nome + ' · ' : '') + tipo + (u.d ? ' D' + fmt(O.num(u.d)) : '') + (u.l ? ' L' + fmt(O.num(u.l)) : '') + (u.z ? ' z' + u.z : '');
  }
  A.descrUt = descrUt;

  // ----- simulazione -----
  function viste(modo, con3d) { return modo === 'tornio' ? [['zx', 'Sezione']].concat(con3d ? [['iso', '3D']] : []) : [['iso', '3D'], ['xy', 'Dall\'alto'], ['xz', 'Di fronte']]; }
  A.schermi.simula = {
    titolo: 'Simulazione', preferibile: false,
    render(m) {
      const P = A.param.sim;
      if (!P) { m.appendChild(el('div', { class: 'vuoto', testo: 'Apri o genera un programma, poi premi Simula.' })); return; }
      const r = P.risultato && P.risultato.testo === P.testo ? P.risultato.r : O.eseguiISO(P.testo, { modo: P.modo, vars: P.vars });
      P.risultato = { testo: P.testo, r };
      const sv = A.sezione('simVista');
      const haComp = r.segmenti.some(q => q.comp);
      if (haComp && !r.segmentiCentro) r.segmentiCentro = O.centroFresa(r.segmenti, raggioDi(P.ingombri ? P.ingombri.raggioDef : sv.raggio));
      const S = sv.centro && haComp && r.segmentiCentro ? r.segmentiCentro : r.segmenti, N = S.length;
      const modo = r.modo;
      const mat = !P.macro && A.modelloMateriale && N <= 400000 ? A.modelloMateriale(r, P.testo, P.ingombri) : null;
      const conMat = () => !!(mat && sv.materiale !== false && !mat.vuoto && mat.tipo !== 'troppo');
      const puo3d = () => !!(A.webgl3d && A.crea3D && conMat());
      if (A.vista3DFine) A.vista3DFine();   // chiude la vista 3D di una simulazione precedente
      let v3 = null;
      if (!viste(modo, puo3d()).some(x => x[0] === sv.vista)) sv.vista = viste(modo, puo3d())[0][0];
      const cv = el('canvas', { class: 'vista sim-tela', 'aria-label': 'Simulazione del percorso' });
      const telaBox = el('div', { class: 'sim-box' }, [cv]);
      const schede = el('div', { class: 'schede' });
      viste(modo, puo3d()).forEach(([id, t]) => schede.appendChild(el('button', { 'data-id': id, testo: t, onclick: () => { sv.vista = id; A.salva(); schede.querySelectorAll('button').forEach(b => b.classList.toggle('attiva', b.dataset.id === id)); prepara(); disegna(); } })));
      schede.querySelectorAll('button').forEach(b => b.classList.toggle('attiva', b.dataset.id === sv.vista));
      const cursore = el('input', { type: 'range', min: 0, max: N, value: N, id: 'f-passo', style: 'width:100%;accent-color:var(--accento)', 'aria-label': 'Avanzamento della simulazione' });
      const stato = el('div', { class: 'chiamata', style: 'white-space:pre-wrap;font-size:13px' });
      // commento: cosa sta facendo la macchina in questa riga (frase della spiegazione, con il passo dentro il ciclo)
      const commento = el('div', { class: 'sim-commento', 'aria-live': 'polite' });
      const spieg = !P.macro && O.spiegaRighe && r.righe.length <= 20000 ? O.spiegaRighe(P.testo, r.modo) : null;
      const ord = new Uint32Array(N), cnt = new Map();
      if (spieg) for (let i = 0; i < N; i++) { const q = S[i].riga, c = (cnt.get(q) || 0) + 1; cnt.set(q, c); ord[i] = c; }
      const commentoDi = (i, riga) => (spieg && N ? O.commentoPasso(spieg, riga, ord[i], cnt.get(riga) || 1) : '');
      const b = (svg, et, fn) => el('button', { class: 'icona-pul', 'aria-label': et, html: '<svg viewBox="0 0 24 24" fill="currentColor">' + svg + '</svg>', onclick: fn });
      let k = N, gira = false, timer = null;
      const vel = el('select', { id: 'f-vel', 'aria-label': 'Velocita' });
      [['r1', 'Reale'], ['r5', 'Reale x5'], ['r20', 'Reale x20'], ['1', 'x1'], ['4', 'x4'], ['16', 'x16'], ['64', 'x64'], ['256', 'x256'], ['1024', 'x1024'], ['4096', 'x4096']].forEach(([v, t]) => vel.appendChild(el('option', { value: v, testo: t })));
      // tempo: secondi alla fine di ogni movimento; fraz = parte del movimento k gia fatta (solo in tempo reale)
      const tcum = new Float64Array(N + 1);
      for (let i = 0; i < N; i++) tcum[i + 1] = tcum[i] + Math.max(0, (S[i].dt || 0) * 60);
      let fraz = 0, tSim = 0;
      const mmss = sec => { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); };
      /** Il movimento attuale e la posizione dell'utensile (anche a meta di un movimento lungo). */
      const posizione = () => {
        if (fraz > 0 && k < N) { const s = S[k]; return { cur: s, px: [s.x0 + (s.x - s.x0) * fraz, s.y0 + (s.y - s.y0) * fraz, s.z0 + (s.z - s.z0) * fraz] }; }
        const cur = k > 0 ? S[k - 1] : S[0];
        return { cur, px: k > 0 ? [cur.x, cur.y, cur.z] : [cur.x0, cur.y0, cur.z0] };
      };
      vel.value = sv.vel || '4';
      vel.addEventListener('change', () => { sv.vel = vel.value; A.salva(); tSim = tcum[k]; fraz = 0; });
      const bPlay = b('<path d="M8 5v14l11-7z"/>', 'Avvia', () => (gira ? ferma() : avvia()));
      // una sola barra: inizio, riga prima, passo indietro, avvia, passo avanti, riga dopo, fine
      const bRiga = (svg, et, id, fn) => { const x = b(svg, et, fn); x.id = id; x.classList.add('sim-riga-pul'); x.appendChild(el('small', { testo: 'riga', 'aria-hidden': 'true' })); return x; };
      const comandi = el('div', { class: 'sim-barra', role: 'toolbar', 'aria-label': 'Comandi della simulazione' }, [
        b('<path d="M5 6h2v12H5zM8.5 12l8.5 6V6z"/>', 'Dall\'inizio', () => { ferma(); vai(0); }),
        bRiga('<path d="M12 6l-8 6 8 6zM21 6l-8 6 8 6z"/>', 'Riga prima', 'sim-riga-prima', () => rigaPrima()),
        b('<path d="M15 6l-8 6 8 6z"/>', 'Passo indietro', () => { ferma(); vai(Math.max(0, k - 1)); }),
        bPlay,
        b('<path d="M9 6l8 6-8 6z"/>', 'Passo avanti', () => { ferma(); vai(Math.min(N, k + 1)); }),
        bRiga('<path d="M3 6l8 6-8 6zM12 6l8 6-8 6z"/>', 'Riga dopo', 'sim-riga-dopo', () => rigaDopo()),
        b('<path d="M17 6h2v12h-2zM5 18l8.5-6L5 6z"/>', 'Alla fine', () => { ferma(); vai(N); })]);
      bPlay.classList.add('sim-play');
      // pannello stile controllo: quote grandi, giri, avanzamento, utensile, righe del programma
      const tor = modo === 'tornio';
      const nmax = tor ? A.imp().nmaxTornio : A.imp().nmaxFresa;
      const dro = {};
      const quota = (ax) => { const v = el('b', { testo: '0,000' }); dro[ax] = v; return el('div', { class: 'dro-riga' }, [el('span', { class: 'dro-asse', testo: ax }), v]); };
      const giriBox = el('div', { class: 'dro-giri' });
      const info = el('div', { class: 'dro-info' });
      const righe = el('div', { class: 'sim-righe', 'aria-label': 'Righe del programma' });
      const NR = Math.min(r.righe.length, 3000);
      righe.innerHTML = r.righe.slice(0, NR).map((x, i) => '<div data-r="' + i + '"><span class="n">' + (i + 1) + '</span><span>' + (A.colora ? A.colora(x) : esc(x)) + '</span></div>').join('');
      const pannello = el('div', { class: 'sim-pannello' }, [el('div', { class: 'dro' }, [tor ? null : quota('X'), tor ? quota('X') : quota('Y'), quota('Z')].filter(Boolean)), el('div', { class: 'dro-sotto' }, [giriBox, info]), righe]);
      if (tor) pannello.firstChild.insertBefore(el('div', { class: 'dro-nota', testo: 'X in diametro' }), pannello.firstChild.firstChild);
      const opzRiga = [];   // le opzioni della simulazione stanno tutte in una riga
      if (haComp) {
        const rin = el('input', { id: 'f-raggioComp', inputmode: 'decimal', placeholder: 'raggio', value: sv.raggio || '5', style: 'width:70px', 'aria-label': 'Raggio della fresa' });
        rin.addEventListener('change', () => { sv.raggio = rin.value; r.segmentiCentro = null; A.salva(); A.ridisegna(); });
        opzRiga.push(...[el('button', { class: 'chip' + (sv.centro ? ' attiva' : ''), testo: sv.centro ? 'Centro fresa: si' : 'Centro fresa (G41/G42)', onclick: () => { sv.centro = !sv.centro; A.salva(); A.ridisegna(); } }), el('span', { class: 'leggenda', style: 'margin:0 4px;align-self:center', testo: 'raggio' }), rin]);
      }
      const conConf = () => !!(conMat() && mat.bersaglio && sv.confronto !== false);
      if (mat && !mat.vuoto && mat.tipo !== 'troppo') opzRiga.push(...[el('button', { class: 'chip' + (conMat() ? ' attiva' : ''), testo: conMat() ? 'Materiale: si' : 'Materiale: no', onclick: () => { sv.materiale = !conMat(); A.salva(); A.ridisegna(); } }),
        mat.bersaglio && conMat() ? el('button', { class: 'chip' + (conConf() ? ' attiva' : ''), id: 'sim-confronto', testo: conConf() ? 'Confronto col disegno: si' : 'Confronto col disegno: no', onclick: () => { sv.confronto = !conConf(); A.salva(); A.ridisegna(); } }) : null].filter(Boolean));
      // le opzioni stanno in un pannello che si apre con il pulsante accanto alle viste (la scelta resta)
      const opzBox = el('div', { class: 'chips sim-opz', id: 'sim-opz-box' }, opzRiga);
      opzBox.hidden = !sv.opzAperte;
      const bOpz = el('button', { class: 'icona-pul sim-opz-pul' + (sv.opzAperte ? ' aperta' : ''), id: 'sim-opzioni', type: 'button', 'aria-label': 'Opzioni della simulazione', 'aria-expanded': String(!!sv.opzAperte), 'aria-controls': 'sim-opz-box',
        html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>',
        onclick: () => { sv.opzAperte = !sv.opzAperte; A.salva(); opzBox.hidden = !sv.opzAperte; bOpz.classList.toggle('aperta', !!sv.opzAperte); bOpz.setAttribute('aria-expanded', String(!!sv.opzAperte)); } });
      const opzVisibili = () => { bOpz.hidden = !opzBox.children.length; if (bOpz.hidden) opzBox.hidden = true; else opzBox.hidden = !sv.opzAperte; };
      opzVisibili();
      const testa = el('div', { class: 'sim-testa' }, [schede, bOpz]);
      const statoRiga = el('div', { class: 'sim-stato' }, [stato, el('div', { class: 'ctrl sim-vel' }, [vel])]);
      m.appendChild(el('div', { class: 'sim-griglia' }, [el('div', { class: 'sim-sinistra' }, [testa, opzBox, telaBox, cursore, comandi, statoRiga, commento]), pannello]));
      let rigaVista = -1;
      const aggiornaPannello = (cur, px, riga) => {
        if (tor) { dro.X.textContent = fmt(px[0], 3); dro.Z.textContent = fmt(px[2], 3); }
        else { dro.X.textContent = fmt(px[0], 3); dro.Y.textContent = fmt(px[1], 3); dro.Z.textContent = fmt(px[2], 3); }
        const n = cur.n || 0, fr = Math.max(0, Math.min(1, n / (nmax || 1)));
        const a0 = Math.PI * 0.75, a1 = a0 + Math.PI * 1.5 * fr;
        const pt = a => (40 + 32 * Math.cos(a)).toFixed(1) + ' ' + (40 + 32 * Math.sin(a)).toFixed(1);
        giriBox.innerHTML = '<svg viewBox="0 0 80 66" aria-hidden="true"><path d="M' + pt(a0) + ' A32 32 0 1 1 ' + pt(Math.PI * 2.25) + '" fill="none" stroke="var(--bordo)" stroke-width="6" stroke-linecap="round"/>' +
          (fr > 0.003 ? '<path d="M' + pt(a0) + ' A32 32 0 ' + (a1 - a0 > Math.PI ? 1 : 0) + ' 1 ' + pt(a1) + '" fill="none" stroke="var(--accento2)" stroke-width="6" stroke-linecap="round"/>' : '') +
          '</svg><b>' + fmt(n, 0) + '</b><small>giri/min' + (cur.g96 ? ' (Vc costante)' : '') + '</small>';
        info.innerHTML = '<div><small>F</small><b>' + fmt(cur.f, 3) + '</b><small>' + (tor ? 'mm/giro' : 'mm/min') + '</small></div><div><small>T</small><b>' + (cur.t || 0) + '</b></div><div><small>' + (cur.rapido ? 'Rapido' : 'Lavoro') + '</small><b>' + Math.round(k / (N || 1) * 100) + '%</b></div>';
        if (riga !== rigaVista && riga < NR) {
          const prima = righe.querySelector('.attuale'); if (prima) prima.classList.remove('attuale');
          const d = righe.querySelector('[data-r="' + riga + '"]');
          if (d) { d.classList.add('attuale'); righe.scrollTop = d.offsetTop - righe.clientHeight / 2; }
          rigaVista = riga;
        }
      };
      const sotto = el('div');
      m.appendChild(sotto);
      // riassunto sotto la simulazione
      if (P.macro) {
        const vv = Object.keys(r.vars).filter(n => Number(n) >= 100).map(n => '<tr><td>#' + n + '</td><td>' + fmt(r.vars[n], 4) + '</td></tr>').join('');
        if (r.messaggi.length) sotto.appendChild(A.info(r.messaggi.map(x => '<b>' + esc(x.testo) + '</b> (riga ' + (x.riga + 1) + ')').join('<br>'), 'avviso'));
        if (vv) sotto.appendChild(el('div', { class: 'pannello', style: 'padding:4px 8px;margin-top:10px', html: '<div class="sez" style="margin:6px 0">Variabili alla fine</div><table>' + vv + '</table>' }));
        if (r.errore) sotto.appendChild(el('p', { class: 'errore', testo: r.errore }));
        if (r.avvisi.length) sotto.appendChild(A.info(esc(r.avvisi.join(' · ')), 'avviso'));
      } else {
        if (mat && mat.note && mat.note.length) sotto.appendChild(A.info(mat.note.map(esc).join('<br>'), 'avviso'));
        if (mat && mat.confronto) {
          const c = mat.confronto, mm3 = v => fmt(v, v < 10 ? 1 : 0);
          sotto.appendChild(A.info(c.resta || c.troppo ? '<b>Confronto col disegno (a fine programma)</b>: ' + (c.resta ? '<span style="color:#ff9628">resta materiale</span> circa ' + mm3(c.volResta) + ' mm³' : '') + (c.resta && c.troppo ? ', ' : '') + (c.troppo ? '<span style="color:#e6373c">tagliato troppo</span> circa ' + mm3(c.volTroppo) + ' mm³' : '') + '. Guarda le zone colorate' + (mat.tipo === 'tornio' ? ' nella Sezione' : '') + '. Spigoli, smussi e filetti non si confrontano (tolleranza 0,2 mm).'
            : '<b>Confronto col disegno</b>: il pezzo simulato corrisponde al disegno (tolleranza 0,2 mm; spigoli, smussi e filetti non si confrontano).', c.resta || c.troppo ? 'avviso' : ''));
        }
        mostraAnalisi(sotto, r, P.testo, P.titolo);
      }
      // proiezione
      let proj = null;
      const prepara = () => {
        const v = sv.vista;
        const c30 = Math.cos(Math.PI / 6);
        let f;
        if (v === 'iso') f = (x, y, z) => [(x - y) * c30, -(x + y) * 0.5 - z];
        else if (v === 'xy') f = (x, y) => [x, -y];
        else if (v === 'xz') f = (x, y, z) => [x, -z];
        else f = (x, y, z) => [z, -x / 2];
        // area: tutti i punti di lavoro e i rapidi vicini al pezzo
        const pts = [];
        const zMaxL = r.limiti.z.maxLavoro !== null ? r.limiti.z.maxLavoro : 0;
        const vicino = q => !conMat() || modo !== 'tornio' || (Math.abs(q.x) <= mat.R * 3 && q.z <= mat.zTop + 12 && q.z >= mat.zBot - 5);   // col materiale non si inquadrano i rapidi di ritorno lontani
        S.forEach(s => {
          if (!s.rapido) { pts.push(f(s.x0, s.y0, s.z0)); pts.push(f(s.x, s.y, s.z)); } else if (modo === 'tornio') { if (vicino({ x: s.x0, z: s.z0 }) || !conMat()) pts.push(f(s.x0, s.y0, s.z0)); if (vicino(s) || !conMat()) pts.push(f(s.x, s.y, s.z)); } else if (s.z <= zMaxL + 10) { pts.push(f(s.x0, s.y0, s.z0)); pts.push(f(s.x, s.y, s.z)); }
        });
        if (!pts.length) S.forEach(s => pts.push(f(s.x, s.y, s.z)));
        // minimo e massimo con un ciclo: con centinaia di migliaia di punti Math.min(...) supera la pila
        let mx = Infinity, Mx = -Infinity, my = Infinity, My = -Infinity;
        for (let i = 0; i < pts.length; i++) { const q = pts[i]; if (q[0] < mx) mx = q[0]; if (q[0] > Mx) Mx = q[0]; if (q[1] < my) my = q[1]; if (q[1] > My) My = q[1]; }
        if (conMat()) {
          const gr = mat.tipo === 'tornio' ? [[2 * mat.R, 0, mat.zTop], [0, 0, mat.zBot], [-2 * mat.R, 0, mat.zTop]] : [[mat.x0, mat.y0, 0], [mat.x1, mat.y1, -mat.lz]];
          gr.forEach(q => { const w = f(q[0], q[1], q[2]); if (w[0] < mx) mx = w[0]; if (w[0] > Mx) Mx = w[0]; if (w[1] < my) my = w[1]; if (w[1] > My) My = w[1]; });
        }
        proj = { f, mx, Mx, my, My };
        if (modo === 'tornio') proj.My = Math.max(proj.My, 0);
      };
      const colore = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
      // Strati in memoria: il percorso intero e quello gia fatto si disegnano una volta (e a pezzi), non a ogni fotogramma.
      // Cosi anche un programma con centinaia di migliaia di movimenti si simula senza piantarsi.
      let strati = null;   // {chiave, W, H, dpr, sc, ox, oy, base, fatto, kFatto}
      const nuovoStrato = (W, H, dpr) => { const c = document.createElement('canvas'); c.width = W * dpr; c.height = H * dpr; const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); return { c, g }; };
      const preparaStrati = (W, H, dpr) => {
        const chiave = [W, H, dpr, sv.vista, sv.centro ? 1 : 0, N].join('|');
        if (strati && strati.chiave === chiave) return strati;
        const sc = Math.min((W - 30) / ((proj.Mx - proj.mx) || 1), (H - 30) / ((proj.My - proj.my) || 1));
        const ox = (W - (proj.Mx - proj.mx) * sc) / 2 - proj.mx * sc, oy = (H - (proj.My - proj.my) * sc) / 2 - proj.my * sc;
        const P2 = (x, y, z) => { const q = proj.f(x, y, z); return [ox + q[0] * sc, oy + q[1] * sc]; };
        const base = nuovoStrato(W, H, dpr), fatto = nuovoStrato(W, H, dpr);
        const g = base.g;
        // il percorso intero, tenue; oltre 120000 movimenti se ne disegna uno ogni tanti (e solo per orientarsi)
        const passo = Math.max(1, Math.ceil(N / 120000));
        g.lineWidth = 1; g.globalAlpha = 0.35; g.strokeStyle = colore('--accento2');
        g.beginPath();
        for (let i = 0; i < N; i += passo) { const s = S[i]; if (s.rapido) continue; const a = P2(s.x0, s.y0, s.z0), c = P2(s.x, s.y, s.z); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); }
        g.stroke(); g.globalAlpha = 1;
        strati = { chiave, W, H, dpr, sc, ox, oy, P2, base, fatto, kFatto: 0 };
        return strati;
      };
      // testo dello stato, pannello delle quote e commento
      const aggiornaTesto = (cur, px) => {
        const riga = k > 0 ? cur.riga : (S[0] ? S[0].riga : 0);
        aggiornaPannello(cur, px, riga);
        stato.textContent = 'Riga ' + (riga + 1) + ':  ' + (r.righe[riga] || '').trim() + '\n' +
          (modo === 'tornio' ? 'X' + fmt(px[0], 3) + '  Z' + fmt(px[2], 3) : 'X' + fmt(px[0], 3) + '  Y' + fmt(px[1], 3) + '  Z' + fmt(px[2], 3)) +
          '   T' + (cur.t || 0) + '  F' + fmt(cur.f, 3) + '   ' + k + ' / ' + N + '\nTempo ' + mmss(fraz > 0 ? tSim : tcum[k]) + ' / ' + mmss(tcum[N]);
        commento.textContent = commentoDi(k > 0 ? k - 1 : 0, riga);
      };
      const disegna = () => {
        // vista 3D vera (three.js) al posto del disegno 2D
        // la prima volta la libreria 3D non c'e ancora: si carica e intanto si vede il 2D; poi si ridisegna
        if (N && sv.vista === 'iso' && puo3d() && !window.THREE && A.carica3D) A.carica3D(pronto => {
          if (!telaBox.isConnected) return;
          if (!pronto && modo === 'tornio') { sv.vista = 'zx'; A.salva(); schede.querySelectorAll('button').forEach(b => { b.hidden = b.dataset.id === 'iso'; b.classList.toggle('attiva', b.dataset.id === 'zx'); }); prepara(); }
          disegna();
        });
        const tre = N && sv.vista === 'iso' && puo3d() && window.THREE && (v3 || (v3 = A.crea3D(telaBox, mat, { segmenti: sv.centro && r.segmentiCentro ? r.segmentiCentro : r.segmenti, barra: opzBox })));
        cv.style.display = tre ? 'none' : '';
        if (v3) { v3.canvas.style.display = tre ? '' : 'none'; v3.hint.style.display = tre ? '' : 'none'; opzBox.querySelectorAll('#sim-sez3d, #sim-perc3d').forEach(bs => { bs.style.display = tre ? '' : 'none'; }); opzVisibili(); }
        if (tre) {
          const { cur: c3, px: p3 } = posizione();
          mat.vaiA(k);
          const d3 = modo === 'tornio' ? null : A.datiUtensile(r, P.ingombri, c3.t);
          const cf3 = conConf() && mat.tipo === 'fresa' ? O.confrontaMateriale(mat) : null;
          v3.aggiorna({ k, px: p3, raggio: d3 ? d3.d / 2 : 0, lung: d3 ? d3.l : 0, cono: d3 ? d3.cono : 0, stato: cf3 && cf3.stato });
          aggiornaTesto(c3, p3);
          return;
        }
        const dpr = window.devicePixelRatio || 1, W = cv.clientWidth || 340, H = cv.clientHeight || 300;
        if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = W * dpr; cv.height = H * dpr; }
        const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
        if (!N || !proj) return;
        const T = preparaStrati(W, H, dpr), P2 = T.P2;
        // asse e grezzo del tornio
        if (modo === 'tornio') {
          const L = r.limiti;
          if (L.x.maxLavoro !== null && !conMat()) {
            const a = P2(L.x.maxLavoro, 0, Math.max(L.z.maxLavoro, 0)), c = P2(0, 0, L.z.minLavoro);
            g.fillStyle = colore('--tenue'); g.globalAlpha = 0.14; g.fillRect(Math.min(a[0], c[0]), a[1], Math.abs(a[0] - c[0]), c[1] - a[1]); g.globalAlpha = 1;
          }
          g.strokeStyle = colore('--tenue'); g.setLineDash([8, 4, 2, 4]); g.beginPath(); g.moveTo(0, T.oy); g.lineTo(W, T.oy); g.stroke(); g.setLineDash([]);
        }
        const ten = colore('--tenue');
        const cur0 = k > 0 ? S[k - 1] : S[0];
        if (conMat()) { mat.vaiA(k); const cf = conConf() ? O.confrontaMateriale(mat) : null; A.disegnaMateriale(g, { mat, vista: sv.vista, P2, cur: { y: k > 0 ? cur0.y : cur0.y0 }, stato: cf && cf.stato }); A.disegnaAttrezzi(g, { mat, vista: sv.vista, P2 }); }
        g.drawImage(T.base.c, 0, 0, W, H);
        // quello fatto fin qui: si aggiunge solo il pezzo nuovo (se si torna indietro si rifa da capo)
        if (k < T.kFatto) { T.fatto.g.clearRect(0, 0, W, H); T.kFatto = 0; }
        if (k > T.kFatto) {
          const f = T.fatto.g; f.lineWidth = 1.6; f.strokeStyle = colore('--ok'); f.beginPath();
          for (let i = T.kFatto; i < k; i++) { const s = S[i]; if (s.rapido) continue; const a = P2(s.x0, s.y0, s.z0), c = P2(s.x, s.y, s.z); f.moveTo(a[0], a[1]); f.lineTo(c[0], c[1]); }
          f.stroke(); T.kFatto = k;
        }
        if (!conMat()) g.drawImage(T.fatto.c, 0, 0, W, H);
        g.setLineDash([4, 4]); g.lineWidth = 1; g.beginPath();
        for (let i = Math.max(0, k - 200); i < k; i++) { const s = S[i]; if (!s.rapido) continue; const a = P2(s.x0, s.y0, s.z0), c = P2(s.x, s.y, s.z); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); }
        g.strokeStyle = ten; g.stroke(); g.setLineDash([]);
        // utensile
        const { cur, px } = posizione();
        const p = P2(...px);
        const du = modo === 'tornio' ? null : A.datiUtensile(r, P.ingombri, cur.t);
        A.disegnaUtensile(g, { modo, vista: sv.vista, P2, sc: T.sc, px, raggio: du ? du.d / 2 : 0, lung: du ? du.l : 0, porta: conMat() && mat.porta ? mat.porta : 0, colore });
        g.fillStyle = colore('--avviso'); g.strokeStyle = colore('--avviso'); g.lineWidth = 3;
        g.beginPath(); g.arc(p[0], p[1], 5, 0, Math.PI * 2); g.fill();
        if (modo !== 'tornio' && sv.vista !== 'xy' && !(du && du.d > 0)) { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0], p[1] - 34); g.stroke(); }
        aggiornaTesto(cur, px);
      };
      const vai = (i, fr) => { k = i; fraz = fr || 0; if (!fr) tSim = tcum[k]; cursore.value = String(i); disegna(); };
      const passo = () => {
        if (k >= N) { ferma(); return; }
        if (/^r/.test(vel.value)) {
          // tempo reale: avanza il tempo di 40 ms per il moltiplicatore e trova il movimento a quel tempo
          tSim += 0.04 * (Number(vel.value.slice(1)) || 1);
          let j = k;
          while (j < N && tcum[j + 1] <= tSim) j++;
          if (j >= N) { vai(N); return; }
          const d = tcum[j + 1] - tcum[j];
          vai(j, d > 0 ? Math.min(0.999, (tSim - tcum[j]) / d) : 0);
          return;
        }
        const n = Number(vel.value) || 4;
        vai(Math.min(N, k + n));
      };
      // righe: tocco su una riga = la simulazione va alla fine di quella riga; riga prima e dopo
      const fineRiga = q => { let j = -1; for (let i = 0; i < N; i++) { if (S[i].riga === q) j = i; else if (j >= 0 && S[i].riga > q) break; } return j; };
      righe.addEventListener('click', e => {
        const d = e.target.closest('[data-r]'); if (!d) return;
        const q = Number(d.dataset.r);
        let j = fineRiga(q);
        if (j < 0) { const i = Array.from(S).findIndex(s => s.riga > q); j = i < 0 ? N - 1 : i - 1; }
        ferma(); vai(Math.max(0, j + 1));
      });
      const rigaDopo = () => { ferma(); if (k >= N) return; const q = S[k].riga; let j = k; while (j + 1 < N && S[j + 1].riga === q) j++; vai(j + 1); };
      const rigaPrima = () => { ferma(); if (k <= 0) return; const q = S[k - 1].riga; let j = k - 1; while (j > 0 && S[j - 1].riga === q) j--; vai(j); };
      const avvia = () => { if (k >= N) k = 0; gira = true; bPlay.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>'; bPlay.setAttribute('aria-label', 'Pausa'); timer = setInterval(passo, 40); };
      const ferma = () => { gira = false; clearInterval(timer); bPlay.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>'; bPlay.setAttribute('aria-label', 'Avvia'); };
      cursore.addEventListener('input', () => { ferma(); vai(Number(cursore.value)); });
      A.simFerma = ferma;
      prepara(); disegna();
      if (!N) stato.textContent = r.errore ? 'Errore: ' + r.errore : 'Nessun movimento da simulare.';
      else if (!P.fermo) { k = 0; avvia(); }
    }
  };
  window.addEventListener('hashchange', () => { if (location.hash !== '#simula') { if (A.simFerma) A.simFerma(); if (A.vista3DFine) A.vista3DFine(); } });
})();
