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
      // {} = un numero (anche con segno e decimali, e col punto finale dei programmi: Z-60.); {*} = un pezzo di testo qualunque (si traduce a sua volta) ma dentro
      // una frase sola: le frasi unite da "; " si traducono una per una
      const re = new RegExp('^' + k.split(/(\{\*\}|\{\})/).map(p => (p === '{}' ? '([-+]?\\d+(?:\\.\\d*|,\\d+)?)' : p === '{*}' ? '((?:(?!; )[\\s\\S])+?)' : p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).join('') + '$');
      modelli.push({ re, val: d[k], lung: k.length, frasi: /[.!?] /.test(k) });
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
    // la stessa frase con il punto, il punto e virgola o i due punti in fondo: vince il modello piu specifico (piu lungo)
    const fine = /^([\s\S]*[^.;:])([.;:]+)$/.exec(core);
    if (fine && c.esatte.has(fine[1])) return c.esatte.get(fine[1]) + fine[2];
    const r = trModelli(core, c, prof), r1 = fine ? trModelli(fine[1], c, prof) : null;
    if (r && !(r1 && r1.lung > r.lung)) return r.testo;
    if (r1) return r1.testo + fine[2];
    if (core.length < 16 || prof > 2) return null;
    // un testo lungo fatto di piu frasi (note unite una dopo l'altra): si traduce frase per frase, quelle senza traduzione restano
    const pezzi = core.split(/; /.test(core) ? /((?<=;) )/ : /((?<=[.!?])\s+|\s+·\s+)/);
    if (pezzi.length < 3) return null;
    let fatte = 0;
    const out = [];
    for (let i = 0; i < pezzi.length; i++) {
      const p = pezzi[i];
      if (i % 2 || !/[A-Za-zÀ-ÿ]{2}/.test(p)) { out.push(p); continue; }
      // prima le note di due o tre frasi che nel dizionario stanno insieme, poi la frase da sola
      let x = null, quante = 0;
      for (const n of [4, 2]) if (i + n < pezzi.length && (x = intero(pezzi.slice(i, i + n + 1).join(''), c, prof + 1)) !== null) { quante = n; break; }
      if (x === null) x = tr(p, c, prof + 1);
      if (x !== null) fatte++;
      out.push(x === null ? p : x); i += quante;
    }
    return fatte ? out.join('') : null;
  }
  /** Come tr, ma solo se il dizionario ha proprio questa frase (senza spezzarla). */
  function intero(s, c, prof) { if (c.esatte.has(s)) return c.esatte.get(s); const r = trModelli(s, c, prof, true);
    if (r) return r.testo;
    const f = /^(Fase \d+): ([\s\S]+)$/.exec(s), x = f && prof < 4 ? intero(f[2], c, prof + 1) : null;
    return x === null ? null : (tr(f[1], c, prof + 1) || f[1]) + ': ' + x;
  }
  /** Numeri e coordinate dentro una frase tradotta (0,25  X 10,5, Z -3): la virgola dei decimali diventa punto. */
  const decimali = p => (/^(?:[A-Z] ?)?[-+]?\d*(?:[.,]\d+)?(?:, [A-Z] ?[-+]?\d*(?:[.,]\d+)?)*$/.test(p) ? p.replace(/(\d),(\d)/g, '$1.$2') : p);
  function trModelli(core, c, prof, soloFrasi) {
    for (const mo of c.modelli) {
      if (soloFrasi && !mo.frasi) continue;
      const g = mo.re.exec(core);
      if (!g) continue;
      let i = 1;
      return { lung: mo.lung, testo: mo.val.replace(/\{\*?\}/g, () => { const p = g[i++]; if (p === undefined) return ''; const r2 = /[A-Za-zÀ-ÿ]{2}/.test(p) ? tr(p, c, prof + 1) : null; return r2 === null ? decimali(p) : r2; }) };
    }
    return null;
  }

  /** Una pagina HTML da stampare (foglio di attrezzaggio): si traducono i testi tra i tag, non lo stile. */
  function html(s) {
    if (L.corrente === 'it') return s;
    let stile = false;
    return String(s).split(/(<[^>]*>)/).map(p => {
      if (p[0] === '<') { if (/^<style/i.test(p)) stile = true; else if (/^<\/style/i.test(p)) stile = false; return p.replace('<html lang="it"', '<html lang="' + L.corrente + '"'); }
      return stile || !p ? p : t(p.replace(/&#39;/g, "'")).replace(/'/g, '&#39;');
    }).join('');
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

  /** Testi disegnati dall'app (canvas) o con piu significati: tx('Annulla', 'modifica') usa la voce 'Annulla @modifica' (Undo), non quella generale (Cancel). */
  const tx = (s, senso) => { if (L.corrente === 'it') return s; const k = s + ' @' + senso, r = senso ? t(k) : k; return r === k ? t(s) : r; };
  L.t = t; L.tx = tx; L.html = html; L.imposta = imposta; L.locale = () => LOCALE[L.corrente] || 'it-IT';
  /** Registra un dizionario (chiamato da lingua_xx.js). */
  L.registra = (lingua, d) => { L.dizionari[lingua] = Object.assign(L.dizionari[lingua] || {}, d); delete comp[lingua]; };
  L.compila = compila;
  radice.Lingua = L;
  if (typeof module !== 'undefined' && module.exports) module.exports = L;
})(typeof self !== 'undefined' ? self : this);
