// ===== Hich-Officina: cambio lingua =====
// I testi del programma sono scritti in italiano. Per le altre lingue c'e un dizionario (lingua_en.js, ...): chiave = testo italiano,
// valore = testo tradotto. Un osservatore traduce i testi che arrivano sullo schermo (anche messaggi del controllo, spiegazioni, avvisi).
// Nel dizionario {} vale per un numero ('Riga {}: G{}' -> 'Line {}: G{}') e {*} per un pezzo di testo qualunque, che si traduce a sua volta.
// Un testo senza traduzione nella lingua scelta si mostra in inglese, e se manca anche li resta in italiano (mai un buco).
// L'inglese e nei file lingua_en*.js scritti a mano. Le altre lingue nascono da tools/lingue/ (chiavi.txt e xx.N.txt) con node tools/lingue.js:
// lingua_chiavi.js (i testi italiani) e lingua_xx.js (le traduzioni, nello stesso ordine); lingua_carica.js carica solo quella scelta.
// Nelle traduzioni {} segue l'ordine italiano; {1} {2}... prende il pezzo con quel numero, per le lingue che girano la frase.
(function (radice) {
  'use strict';
  const LINGUE = [['auto', 'Automatica / Auto'], ['it', 'Italiano'], ['en', 'English'], ['es', 'Español'], ['fr', 'Français'], ['de', 'Deutsch'], ['tr', 'Türkçe'], ['ru', 'Русский'], ['ar', 'العربية'], ['hi', 'हिन्दी'], ['zh', '中文'], ['ja', '日本語'], ['ko', '한국어']];
  // cifre sempre 0-9: sono quelle della macchina. Virgola o punto dei decimali come si usa nella lingua
  const LOCALE = { it: 'it-IT', en: 'en-US', es: 'es-ES', fr: 'fr-FR', de: 'de-DE', tr: 'tr-TR', ru: 'ru-RU', ar: 'en-US', hi: 'en-US', zh: 'en-US', ja: 'en-US', ko: 'en-US' };
  const CON_FILE = ['es', 'fr', 'de', 'tr', 'ru', 'ar', 'hi', 'zh', 'ja', 'ko'], VIRGOLA = ['es', 'fr', 'de', 'tr', 'ru'], LATINE = ['en', 'es', 'fr', 'de', 'tr'];
  const L = { LINGUE, corrente: 'it', dizionari: {}, mancanti: null, inglesi: null, raccolta: radice.__linguaRaccolta || null };
  const comp = {};   // lingua -> {esatte: Map, modelli: [{re, val}]}

  const compila = lingua => {
    const d = L.dizionari[lingua] || {}, esatte = new Map(), modelli = [];
    Object.keys(d).forEach(k => {
      if (k.indexOf('{}') < 0 && k.indexOf('{*}') < 0) { esatte.set(k, d[k]); return; }
      // {} = un numero (anche con segno e decimali, e col punto finale dei programmi: Z-60.) o una variabile delle macro (#1, [#1*2]); {*} = un pezzo di testo qualunque (si traduce a sua volta) ma dentro
      // una frase sola: le frasi unite da "; " si traducono una per una
      const re = new RegExp('^' + k.split(/(\{\*\}|\{\})/).map(p => (p === '{}' ? '([-+]?\\d+(?:\\.\\d*|,\\d+)?|-?#\\d+|\\[[^\\[\\]]*\\])' : p === '{*}' ? '((?:(?!; )[\\s\\S])+?)' : p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).join('') + '$');
      modelli.push({ re, val: d[k], lung: k.length, frasi: /[.!?] /.test(k), punti: /; /.test(k) });
    });
    modelli.sort((a, b) => b.lung - a.lung);   // il modello piu specifico prima
    comp[lingua] = { esatte, modelli, virgola: VIRGOLA.includes(lingua), riserva: CON_FILE.includes(lingua) && L.dizionari.en ? comp.en || compila('en') : null };
    return comp[lingua];
  };

  // Quello che scrive l'utente (nomi di pezzi, clienti, utensili, macro, materiali suoi...) resta com'e in ogni lingua: viaggia fra due segni invisibili
  // e in qualunque frase si trovi la traduzione lo tratta come un pezzo chiuso, poi toglie i segni. In italiano non si aggiunge niente.
  const SEGNO = '\u2063', POSTO = '\u2064';
  const scritto = s => (L.corrente === 'it' || s === undefined || s === null || s === '' ? s : SEGNO + String(s).split(SEGNO).join('') + SEGNO);

  /** Il testo tradotto (o lo stesso testo se non c'e traduzione). Tiene gli spazi ai bordi. */
  function t(s, lingua) {
    lingua = lingua || L.corrente;
    if (typeof s === 'string' && s.indexOf(SEGNO) >= 0) {
      const suoi = [], x = t(s.replace(/\u2063([^\u2063]*)\u2063/g, (m, n) => POSTO + (suoi.push(n) - 1) + POSTO).split(SEGNO).join(''), lingua);
      return x.replace(/\u2064(\d+)\u2064/g, (m, i) => suoi[i]);
    }
    if (typeof s !== 'string' || lingua === 'it' || !s) return s;
    const c = comp[lingua] || compila(lingua);
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), core = m[2];
    if (!core || !/[A-Za-zÀ-ÿ]{2}/.test(core)) return s;
    const r = trR(core, c, 0);
    if (r === null) { if (L.mancanti) L.mancanti.add(core.replace(/\u2064\d+\u2064/g, '{*}')); return s; }
    return m[1] + r + m[3];
  }
  /** Nella lingua scelta; quello che manca, in inglese (L.inglesi, solo per le prove: quali testi). */
  const trR = (s, c, prof) => { const r = tr(s, c, prof); if (r !== null || !c.riserva) return r; const e = tr(s, c.riserva, prof); if (e !== null && L.inglesi) L.inglesi.add(s); return e; };
  function tr(core, c, prof) {
    if (c.esatte.has(core)) return c.esatte.get(core);
    if (prof > 4) return null;
    // la stessa frase con il punto, il punto e virgola o i due punti in fondo: vince il modello piu specifico (piu lungo)
    const fine = /^([\s\S]*[^.;:])([.;:]+)$/.exec(core);
    if (fine && c.esatte.has(fine[1])) return c.esatte.get(fine[1]) + fine[2];
    // 'Riga 9: prima cosa; seconda cosa': se il dizionario ha tutta la frase dopo 'Riga 9:' vince quella
    const riga = /^(Riga \d+): ([\s\S]+; [\s\S]+)$/.exec(core);
    if (riga && prof < 4) { const x = c.esatte.get(riga[2]) || (trModelli(riga[2], c, prof + 1, '; ') || {}).testo, q = x && tr(riga[1] + ':', c, prof + 1); if (q) return q + ' ' + x; }
    // 'Fase 1: ... Fase 2: ...' (le note di un programma): ogni fase si traduce per conto suo, cosi una non si mangia la successiva
    const note = prof < 4 && /^Fase \d+: /.test(core) ? core.split(/(?<=[.!?]) (?=Fase \d+: )/) : [];
    if (note.length > 1) return note.map(n => { const x = trR(n, c, prof + 1); return x === null ? n : x; }).join(' ');
    const fase = /^(Fase \d+): ([\s\S]+; [\s\S]+)$/.exec(core);
    if (fase && prof < 4) { const x = tr(fase[2], c, prof + 1); if (x !== null) return conFase(fase[1], x, c, prof); }
    const r = trModelli(core, c, prof), r1 = fine ? trModelli(fine[1], c, prof) : null;
    if (r && !(r1 && r1.lung > r.lung)) return r.testo;
    if (r1) return r1.testo + fine[2];
    // 'X 0 (passo Q 3, sosta P 1)': la parte tra parentesi in fondo si traduce da sola
    const par = prof < 4 && /^([^()]+) \(([^()]+)\)([.;:]*)$/.exec(core);
    if (par) { const p1 = trR(par[1], c, prof + 1), p2 = trR(par[2], c, prof + 1); if (p2 !== null) return (p1 === null ? decimali(par[1], c) : p1) + ' (' + p2 + ')' + par[3]; }
    if ((core.length < 16 && !/ · /.test(core)) || prof > 2) return null;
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
      if (x === null) { x = tr(p, c, prof + 1); if (x === null && c.riserva) { x = tr(p, c.riserva, prof + 1); if (x !== null) { if (L.inglesi) L.inglesi.add(p); out.push(x); continue; } } }
      if (x !== null) fatte++;
      out.push(x === null ? p : x); i += quante;
    }
    return fatte ? out.join('') : null;
  }
  /** 'Fase 3' + ': ' + un testo gia tradotto: la parola e i due punti come nel modello 'Fase {}: {*}' di quella lingua. */
  const conFase = (fase, testo, c, prof) => { const m = trModelli(fase + ': §', c, prof) || (c.riserva && trModelli(fase + ': §', c.riserva, prof)); return m ? m.testo.replace('§', () => testo) : fase + ': ' + testo; };
  /** Come tr, ma solo se il dizionario ha proprio questa frase (senza spezzarla). */
  function intero(s, c, prof) { if (c.esatte.has(s)) return c.esatte.get(s); const r = trModelli(s, c, prof, true);
    if (r) return r.testo;
    const f = /^(Fase \d+): ([\s\S]+)$/.exec(s), x = f && prof < 4 ? intero(f[2], c, prof + 1) : null;
    return x === null ? null : conFase(f[1], x, c, prof);
  }
  /** Numeri e coordinate dentro una frase tradotta (0,25  X 10,5, Z -3): la virgola dei decimali diventa punto. */
  const decimali = (p, c) => (!c.virgola && /^(?:[A-Z] ?)?[-+]?\d*(?:[.,]\d+)?(?:, [A-Z] ?[-+]?\d*(?:[.,]\d+)?)*$/.test(p) ? p.replace(/(\d),(\d)/g, '$1.$2') : p);
  function trModelli(core, c, prof, soloFrasi) {
    for (const mo of c.modelli) {
      if (soloFrasi && !(soloFrasi === '; ' ? mo.punti : mo.frasi)) continue;
      const g = mo.re.exec(core);
      if (!g) continue;
      // il testo si compone solo se questo modello vince (get)
      return { lung: mo.lung, get testo() { let i = 1; return mo.val.replace(/\{(\*|\d)?\}/g, (m, q) => { const p = /\d/.test(q) ? g[+q] : g[i++]; if (p === undefined) return ''; const r2 = /[A-Za-zÀ-ÿ]{2}/.test(p) ? trR(p, c, prof + 1) : null; return r2 === null ? decimali(p, c) : r2; }); } };
    }
    return null;
  }

  // ----- le ricerche: maiuscole e accenti non contano, e un testo dell'app si trova sia con le parole italiane sia con quelle della lingua scelta -----
  const piana = s => String(s === undefined || s === null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u0640\u064b-\u065f\u0670\u2063]/g, '').replace(/ı/g, 'i').replace(/ß/g, 'ss');
  const daCercare = new Map();
  const doppio = s => { if (!s) return ''; let r = daCercare.get(s); if (r === undefined) { const a = piana(s), b = L.corrente === 'it' ? a : piana(t(s)); r = a === b ? a : a + '\n' + b; if (daCercare.size > 4000) daCercare.clear(); daCercare.set(s, r); } return r; };
  /** Le parole cercate ci sono tutte? "testi": quelli dell'app (e i nomi passati da L.scritto); "suoi": scritti dall'utente, codici, numeri. */
  const trova = (cercato, testi, suoi) => { const in_ = testi.map(doppio).concat((suoi || []).map(piana)).join('\n'), p = piana(cercato).split(/\s+/).filter(Boolean); return p.length > 0 && p.every(w => in_.includes(w)); };

  /** Una pagina HTML da stampare (foglio di attrezzaggio): si traducono i testi tra i tag, non lo stile. */
  function html(s) {
    if (L.corrente === 'it') return s;
    let stile = false;
    return String(s).split(/(<[^>]*>)/).map(p => {
      if (p[0] === '<') { if (/^<style/i.test(p)) stile = true; else if (/^<\/style/i.test(p)) stile = false; return p.replace('<html lang="it"', '<html lang="' + L.corrente + '"' + (L.corrente === 'ar' ? ' dir="rtl"' : '')); }
      return stile || !p ? p : verso(t(p.replace(/&#39;/g, "'"))).replace(/'/g, '&#39;');   // in arabo anche sulla carta il segno resta davanti al numero
    }).join('');
  }

  // ----- lo schermo: un osservatore traduce i testi e gli attributi che compaiono -----
  const ATTR = ['placeholder', 'title', 'aria-label'];
  const SALTA = 'script,style,textarea,.listato,.sim-righe,.cm-editor,.codice-in,[translate="no"]';
  let osserva = null;
  // In arabo la riga corre da destra a sinistra: un numero col segno (-0.5), una tolleranza (+0.1 -0.05), una misura (100 x 60 x 25) e una riga di soli numeri e codici si chiudono
  // nel loro verso fra due segni invisibili, altrimenti il segno e il punto finiscono dall'altra parte. Solo per l'occhio: mai nei testi che escono (copia, condividi) e mai dove c'e un programma
  const ARABO = /[\u0600-\u06ff]/, N_ = '\\d+(?:[.,]\\d+)*', S_ = '[-+\u2212\u00b1]' + N_ + '%?', GIRATI = new RegExp('(?<![\\d%A-Za-z.,)])' + S_ + '(?: ?/? ?' + S_ + ')*|' + N_ + '(?: ?[x\u00d7] ?' + N_ + ')+', 'g'), DRITTI = '.chiamata,code,svg,[dir=ltr]';
  const chiuso = s => s.replace(/^(\s*)([\s\S]*?)(\s*)$/, (m, a, b, c) => (/\d/.test(b) ? a + '\u2066' + b + '\u2069' + c : m));
  const verso = s => (L.corrente !== 'ar' || !/\d/.test(s) ? s : s.split('\n').map(r => { if (!ARABO.test(r)) return chiuso(r); const m = /^([\s\S]*: +)([^\u0600-\u06ff]+)$/.exec(r); return m && /[A-Z]-?\d/.test(m[2]) ? m[1].replace(GIRATI, '\u2066$&\u2069') + chiuso(m[2]) : r.replace(GIRATI, '\u2066$&\u2069'); }).join('\n'));
  // raccolta (solo per le prove): tutti i testi che compaiono sullo schermo, per sapere cosa tradurre
  const raccogli = s => { const c = String(s || '').trim(); if (c && /[A-Za-zÀ-ÿ]{2}/.test(c)) L.raccolta.add(c); };
  const fatti = new WeakMap(), fattiAttr = new WeakMap();
  function attributo(e, a) {
    const x = e.getAttribute(a), mem = fattiAttr.get(e) || {};
    if (mem[a] === x) return;
    if (L.raccolta) raccogli(x);
    const y = a === 'placeholder' ? verso(t(x)) : t(x);
    if (y !== x) { e.setAttribute(a, y); mem[a] = y; fattiAttr.set(e, mem); }
  }
  function nodo(n) {
    if (n.nodeType === 3) {
      const p = n.parentElement;
      if (p && p.closest && p.closest(SALTA)) return;
      if (fatti.get(n) === n.nodeValue) return;   // testo che abbiamo scritto noi: gia tradotto
      if (L.raccolta) raccogli(n.nodeValue);
      const v = L.corrente === 'ar' && !(p && p.closest(DRITTI)) ? verso(t(n.nodeValue)) : t(n.nodeValue);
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

  /** La lingua da usare: quella scelta, o quella del telefono; se il telefono parla una lingua che non c'e, inglese. */
  function quale(scelta) {
    if (scelta && scelta !== 'auto') return LINGUE.some(x => x[0] === scelta) ? scelta : 'it';
    const n = String((radice.navigator && (radice.navigator.language || (radice.navigator.languages || [])[0])) || 'it').toLowerCase().slice(0, 2);
    return LINGUE.some(x => x[0] === n) ? n : 'en';
  }
  /** Sceglie la lingua ('auto', 'it', 'en'...) e traduce quello che c'e gia sulla pagina. */
  function imposta(scelta) {
    let l = quale(scelta);
    if (l !== 'it' && !L.dizionari[l]) l = L.dizionari.en ? 'en' : 'it';   // file della lingua non caricato
    L.corrente = l; daCercare.clear();
    if (radice.document) {
      radice.document.documentElement.lang = l; radice.document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
      if (l !== 'it' || L.raccolta) { avviaOsservatore(); nodo(radice.document.documentElement); }
    }
    return l;
  }

  /** Testi disegnati dall'app (canvas) o con piu significati: tx('Annulla', 'modifica') usa la voce 'Annulla @modifica' (Undo), non quella generale (Cancel). */
  const tx = (s, senso) => { if (L.corrente === 'it') return s; const k = s + ' @' + senso, r = senso ? t(k) : k; return r === k ? t(s) : r; };
  /** Un commento dentro il programma: i controlli leggono solo lettere latine, quindi per le altre scritture si usa l'inglese. */
  L.commento = s => t(s, L.corrente === 'it' || LATINE.includes(L.corrente) ? L.corrente : 'en');
  L.quale = quale; L.CON_FILE = CON_FILE;
  /** Data (e ora) scritta come nella lingua scelta, sempre con le cifre normali: 05/12/2026, 05.12.2026, 2026/12/05. */
  const DATE = { de: 'de-DE', tr: 'tr-TR', ru: 'ru-RU', zh: 'zh-CN', ja: 'ja-JP', ko: 'ko-KR' };
  L.data = (d, ora) => (d || new Date()).toLocaleString(DATE[L.corrente] || 'it-IT', Object.assign({ day: '2-digit', month: '2-digit', year: 'numeric' }, ora ? { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false } : {}));
  let chiavi = [];
  L.chiavi = k => { chiavi = k; };
  L.registraLista = (lingua, v) => { const d = {}; v.forEach((x, i) => { if (x && chiavi[i]) d[chiavi[i]] = x; }); L.registra(lingua, d); };
  L.t = t; L.tx = tx; L.html = html; L.scritto = scritto; L.piana = piana; L.doppio = doppio; L.trova = trova; L.imposta = imposta; L.locale = () => LOCALE[L.corrente] || 'it-IT';
  /** Registra un dizionario (chiamato da lingua_xx.js). */
  L.registra = (lingua, d) => { L.dizionari[lingua] = Object.assign(L.dizionari[lingua] || {}, d); delete comp[lingua]; };
  L.compila = compila;
  radice.Lingua = L;
  if (typeof module !== 'undefined' && module.exports) module.exports = L;
})(typeof self !== 'undefined' ? self : typeof global !== 'undefined' ? global : this);   // in Node (le prove) i dizionari cercano Lingua fra i nomi globali
