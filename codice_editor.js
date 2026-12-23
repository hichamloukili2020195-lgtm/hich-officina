// ===== Hich-Officina: editor dei programmi (colori, numeri di riga, suggerimenti G e M, errori sulla riga, annulla) =====
// La libreria (editor.min.js, 355 KB, in locale) si carica la prima volta che serve. Il campo di testo originale resta
// nella pagina, invisibile, e si tiene uguale all'editor: il resto dell'app (salvataggio, analisi, prove) lo legge come prima.
// Se la libreria non si carica, o l'editor e spento nelle impostazioni, resta il campo di testo normale.
(function () {
  'use strict';
  const A = window.App, O = A.O, el = A.el;

  let attese = null;
  A.caricaEditor = fatto => {
    if (window.EditorCodice) { fatto(true); return; }
    if (attese) { attese.push(fatto); return; }
    attese = [fatto];
    const s = document.createElement('script');
    s.src = 'editor.min.js';
    const fine = esito => { const l = attese; attese = null; l.forEach(f => { try { f(esito); } catch (e) { /* la schermata e gia chiusa */ } }); };
    s.onload = () => fine(!!window.EditorCodice);
    s.onerror = () => { s.remove(); fine(false); };
    document.head.appendChild(s);
  };

  /** I codici G e M che iniziano con il prefisso (G8 -> G80, G81...), per la macchina ('fresa', 'tornio' o niente). */
  function suggerisciCodici(prefisso, modo) {
    const m = /^([GM])0*(\d*(?:\.\d?)?)$/.exec(String(prefisso || '').toUpperCase());
    if (!m || !O.CODICI_GM) return [];
    const p = m[1] + m[2], mac = modo === 'fresa' ? 'f' : modo === 'tornio' ? 't' : '';
    const per = new Map();
    O.CODICI_GM.forEach(k => {
      if (!k.c.startsWith(p) || (mac && !k.m.includes(mac))) return;
      if (!per.has(k.c)) per.set(k.c, []);
      per.get(k.c).push(k);
    });
    const num = c => parseFloat(c.slice(1)) || 0;
    return [...per.keys()].sort((a, b) => (a[0] === b[0] ? num(a) - num(b) : a < b ? -1 : 1)).slice(0, 40).map(c => {
      const L = per.get(c), due = L.length > 1;
      const info = L.map(k => (due ? (k.m === 't' ? 'Tornio: ' : 'Fresa: ') : '') + k.s + (k.f ? '\n' + k.f : '')).join('\n\n');
      return { label: c, detail: due ? L.map(k => k.t).join(' / ') : L[0].t, info };
    });
  }
  A.suggerisciCodici = suggerisciCodici;

  /**
   * Mette l'editor al posto del campo area (textarea). opz: {modo: () => 'fresa'|'tornio'|'auto', controlla: false per non
   * segnalare gli errori (es. un sottoprogramma da solo), etichetta}. Ritorna {distruggi(), get ed} (ed = null finche non e pronto).
   */
  A.editorCodice = (area, opz) => {
    opz = opz || {};
    const h = { ed: null, finito: false, distruggi() { h.finito = true; if (h.fine) h.fine(); } };
    if (!area || (A.imp && A.imp().editorAvanzato === false) || (A.pro && !A.pro.attivo())) return h;   // l'editor fa parte di Pro
    A.caricaEditor(ok => { if (ok && !h.finito && area.isConnected) crea(); });
    function crea() {
      const sopra = area.closest('.ctrl') || area;
      const proto = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value');
      let dentro = false;   // vero mentre l'editor scrive nel campo: non si rimanda indietro
      const box = el('div', { class: 'ed-box' });
      sopra.after(box);
      const modo = () => (typeof opz.modo === 'function' ? opz.modo() : opz.modo) || 'auto';
      const bAnn = el('button', { type: 'button', class: 'chip', id: 'ed-annulla', 'aria-label': A.tx('Annulla', 'modifica'), html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/></svg>' + A.tx('Annulla', 'modifica') });
      const bRip = el('button', { type: 'button', class: 'chip', id: 'ed-ripeti', 'aria-label': 'Ripeti', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 000 12h3"/></svg>Ripeti' });
      const stato = el('span', { class: 'ed-stato' });
      const ed = window.EditorCodice.crea({
        parent: box, testo: proto.get.call(area), etichetta: opz.etichetta || 'Programma',
        codici: q => suggerisciCodici(q, modo()),
        controlla: opz.controlla === false ? null : t => (t.length > 200000 ? [] : (O.controllaISO || O.controlla)(t, { modo: modo() }).segnalazioni),
        cambio: t => { dentro = true; proto.set.call(area, t); area.dispatchEvent(new Event('input', { bubbles: true })); dentro = false; barra(); }
      });
      const barra = () => {
        bAnn.disabled = !ed.puoAnnulla(); bRip.disabled = !ed.puoRipetere();
        const n = ed.view.state.doc.lines; stato.textContent = n + (n === 1 ? ' riga' : ' righe');
      };
      bAnn.addEventListener('click', () => { ed.annulla(); barra(); });
      bRip.addEventListener('click', () => { ed.ripeti(); barra(); });
      box.appendChild(el('div', { class: 'ed-barra' }, [bAnn, bRip, stato]));
      barra();
      // il campo resta: invisibile, ma chi gli scrive dentro (file scelto, foto, correzione) aggiorna l'editor
      area.classList.add('ed-nascosta'); area.setAttribute('aria-hidden', 'true'); area.tabIndex = -1;
      if (sopra !== area) sopra.classList.add('ed-sotto');
      Object.defineProperty(area, 'value', { configurable: true, get() { return proto.get.call(area); }, set(v) { proto.set.call(area, v); if (!dentro) { ed.valore = v; barra(); } } });
      const daFuori = () => { if (!dentro) { ed.valore = proto.get.call(area); barra(); } };
      area.addEventListener('input', daFuori);
      h.ed = ed;
      h.fine = () => {
        area.removeEventListener('input', daFuori); delete area.value;
        area.classList.remove('ed-nascosta'); area.removeAttribute('aria-hidden'); area.removeAttribute('tabindex');
        if (sopra !== area) sopra.classList.remove('ed-sotto');
        ed.distruggi(); box.remove(); h.ed = null;
      };
    }
    return h;
  };
})();
