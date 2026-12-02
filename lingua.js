// ===== Hich-Officina: cambio lingua =====
// I testi del programma sono scritti in italiano. Per le altre lingue c'e un dizionario (lingua_en.js, ...): chiave = testo italiano,
// valore = testo tradotto. Un osservatore traduce i testi che arrivano sullo schermo (anche messaggi del controllo, spiegazioni, avvisi).
// Nel dizionario {} vale per un numero ('Riga {}: G{}' -> 'Line {}: G{}') e {*} per un pezzo di testo qualunque, che si traduce a sua volta.
// Un testo senza traduzione resta in italiano (mai un buco). Aggiungere una lingua: un file lingua_xx.js e una riga in LINGUE.
(function (radice) {
  'use strict';
  const LINGUE = [['auto', 'Automatica / Auto'], ['it', 'Italiano'], ['en', 'English']];
  const LOCALE = { it: 'it-IT', en: 'en-US' };
  const L = { LINGUE, corrente: 'it', dizionari: {}, mancanti: null, raccolta: radice.__linguaRaccolta || null };
  const comp = {};   // lingua -> {esatte: Map, modelli: [{re, val}]}

  const compila = lingua => {
    const d = L.dizionari[lingua] || {}, esatte = new Map(), modelli = [];
    Object.keys(d).forEach(k => {
      if (k.indexOf('{}') < 0 && k.indexOf('{*}') < 0) { esatte.set(k, d[k]); return; }
      // {} = un numero (anche con segno e decimali); {*} = un pezzo di testo qualunque (si traduce a sua volta)
      const re = new RegExp('^' + k.split(/(\{\*\}|\{\})/).map(p => (p === '{}' ? '([-+]?\\d+(?:[.,]\\d+)?)' : p === '{*}' ? '([\\s\\S]+?)' : p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).join('') + '$');
      modelli.push({ re, val: d[k], lung: k.length });
    });
    modelli.sort((a, b) => b.lung - a.lung);   // il modello piu specifico prima
    comp[lingua] = { esatte, modelli };
    return comp[lingua];
  };

  /** Il testo tradotto (o lo stesso testo se non c'e traduzione). Tiene gli spazi ai bordi. */
  function t(s, lingua) {
    lingua = lingua || L.corrente;
    if (typeof s !== 'string' || lingua === 'it' || !s) return s;
    const c = comp[lingua] || compila(lingua);
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), core = m[2];
    if (!core || !/[A-Za-zÀ-ÿ]{2}/.test(core)) return s;
    const r = tr(core, c, 0);
    if (r === null) { if (L.mancanti) L.mancanti.add(core); return s; }
    return m[1] + r + m[3];
  }
  function tr(core, c, prof) {
    if (c.esatte.has(core)) return c.esatte.get(core);
    if (prof > 4) return null;
    const r = trModelli(core, c, prof);
    if (r !== null || core.length < 40 || prof > 2) return r;
    // un testo lungo fatto di piu frasi (note unite una dopo l'altra): si traduce frase per frase, quelle senza traduzione restano
    const pezzi = core.split(/((?<=[.!?;])\s+|\s+·\s+)/);
    if (pezzi.length < 3) return null;
    let fatte = 0;
    const out = pezzi.map((p, i) => { if (i % 2) return p; const x = /[A-Za-zÀ-ÿ]{2}/.test(p) ? tr(p, c, prof + 1) : null; if (x !== null) { fatte++; return x; } return p; });
    return fatte ? out.join('') : null;
  }
  function trModelli(core, c, prof) {
    for (const mo of c.modelli) {
      const g = mo.re.exec(core);
      if (!g) continue;
      let i = 1;
      return mo.val.replace(/\{\*?\}/g, () => { const p = g[i++]; if (p === undefined) return ''; const r2 = /[A-Za-zÀ-ÿ]{2}/.test(p) ? tr(p, c, prof + 1) : null; return r2 === null ? p : r2; });
    }
    return null;
  }

  // ----- lo schermo: un osservatore traduce i testi e gli attributi che compaiono -----
  const ATTR = ['placeholder', 'title', 'aria-label'];
  const SALTA = 'script,style,textarea,.listato,.sim-righe,.cm-editor,.codice-in,[translate="no"]';
  let osserva = null;
  // raccolta (solo per le prove): tutti i testi che compaiono sullo schermo, per sapere cosa tradurre
  const raccogli = s => { const c = String(s || '').trim(); if (c && /[A-Za-zÀ-ÿ]{2}/.test(c)) L.raccolta.add(c); };
  const fatti = new WeakMap(), fattiAttr = new WeakMap();
  function attributo(e, a) {
    const x = e.getAttribute(a), mem = fattiAttr.get(e) || {};
    if (mem[a] === x) return;
    if (L.raccolta) raccogli(x);
    const y = t(x);
    if (y !== x) { e.setAttribute(a, y); mem[a] = y; fattiAttr.set(e, mem); }
  }
  function nodo(n) {
    if (n.nodeType === 3) {
      const p = n.parentElement;
      if (p && p.closest && p.closest(SALTA)) return;
      if (fatti.get(n) === n.nodeValue) return;   // testo che abbiamo scritto noi: gia tradotto
      if (L.raccolta) raccogli(n.nodeValue);
      const v = t(n.nodeValue);
      if (v !== n.nodeValue) { n.nodeValue = v; fatti.set(n, v); }
    } else if (n.nodeType === 1) {
      if (n.matches && n.matches(SALTA)) return;
      ATTR.forEach(a => { if (n.hasAttribute(a)) attributo(n, a); });
      for (let f = n.firstChild; f; f = f.nextSibling) nodo(f);
    }
  }
  function avviaOsservatore() {
    if (osserva || typeof MutationObserver === 'undefined' || !radice.document) return;
    osserva = new MutationObserver(lista => {
      for (const m of lista) {
        if (m.type === 'characterData') nodo(m.target);
        else if (m.type === 'attributes') attributo(m.target, m.attributeName);
        else m.addedNodes.forEach(nodo);
      }
    });
    osserva.observe(radice.document.documentElement, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ATTR });
  }

  /** Sceglie la lingua ('auto', 'it', 'en'...) e traduce quello che c'e gia sulla pagina. */
  function imposta(scelta) {
    let l = scelta || 'auto';
    if (l === 'auto') { const n = String((radice.navigator && (radice.navigator.language || (radice.navigator.languages || [])[0])) || 'it').toLowerCase().slice(0, 2); l = L.dizionari[n] ? n : 'it'; }
    if (l !== 'it' && !L.dizionari[l]) l = 'it';
    L.corrente = l;
    if (radice.document) {
      radice.document.documentElement.lang = l;
      if (l !== 'it' || L.raccolta) { avviaOsservatore(); nodo(radice.document.documentElement); }
    }
    return l;
  }

  L.t = t; L.imposta = imposta; L.locale = () => LOCALE[L.corrente] || 'it-IT';
  /** Registra un dizionario (chiamato da lingua_xx.js). */
  L.registra = (lingua, d) => { L.dizionari[lingua] = Object.assign(L.dizionari[lingua] || {}, d); delete comp[lingua]; };
  L.compila = compila;
  radice.Lingua = L;
  if (typeof module !== 'undefined' && module.exports) module.exports = L;
})(typeof self !== 'undefined' ? self : this);
