// Lathely - lingue. I testi nel codice sono in italiano; ogni lingua ha un dizionario in lingue/xx.js (L.dizionario).
// Chiavi con {} : il testo italiano ha una parte variabile. Nella traduzione {} oppure {1} {2} se l'ordine cambia.
(function (radice) {
  'use strict';
  const nodo = typeof module !== 'undefined' && module.exports, L = nodo ? {} : radice.L;
  L.LINGUE = [['it', 'Italiano'], ['en', 'English'], ['es', 'Español'], ['fr', 'Français'], ['de', 'Deutsch'], ['tr', 'Türkçe'], ['ru', 'Русский'], ['ar', 'العربية'], ['hi', 'हिन्दी'], ['zh', '中文'], ['ja', '日本語'], ['ko', '한국어']];
  const VIRGOLA = { it: 1, es: 1, fr: 1, de: 1, tr: 1, ru: 1 };
  L.lingua = 'it'; L.virgola = true; const pronti = {}; let D = null, MOD = [], memo = new Map(), manca = null;
  const scappa = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  L.dizionario = (k, d) => { pronti[k] = d; };
  L.usaLingua = function (k) { D = k === 'it' ? null : pronti[k] || null; L.lingua = D ? k : 'it'; L.virgola = !!VIRGOLA[L.lingua]; memo = new Map(); MOD = []; if (!D) return; for (const c in D) if (c.includes('{}')) { const pezzi = c.split('{}'); MOD.push({ fisso: pezzi.join('').length, inizio: pezzi[0], re: new RegExp('^' + pezzi.map(scappa).join('([\\s\\S]*?)') + '$'), t: D[c] }); } MOD.sort((a, b) => b.fisso - a.fisso); };
  L.ascoltaMancanti = f => { manca = f; };
  // decimali: il codice e i testi usano la virgola; dove si usa il punto si cambia solo nei numeri
  const punto = s => L.virgola ? s : s.replace(/(\d),(?=\d)/g, '$1.');
  /** Testo nella lingua scelta. Quello che non e nel dizionario resta com'e */
  L.t = function (s) {
    if (!D || typeof s !== 'string' || !s) return s; const gia = memo.get(s); if (gia !== undefined) return gia; const r = cerca(s, 0); if (memo.size > 6000) memo.clear(); memo.set(s, r); return r;
  };
  const SEP = ['  →  ', '  ·  ', ' · ', '  '];
  function cerca(s, n) {
    if (D[s] !== undefined) return D[s]; const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), c = m[2]; if (!c || !/\p{L}{2,}|°|×/u.test(c)) return punto(s); if (c !== s && D[c] !== undefined) return m[1] + D[c] + m[3];
    if (n < 5) {
      // fra gli schemi che combaciano si preferisce quello con le parti variabili tutte conosciute
      let q = null, v = null, certo = false; for (const k of MOD) { if (k.inizio && !c.startsWith(k.inizio)) continue; const w = k.re.exec(c); if (!w) continue; const noto = w.slice(1).every(x => !/\p{Ll}{2,}/u.test(x) || D[x.trim()] !== undefined); if (!q || noto) { q = k; v = w; } if (noto) { certo = true; break; } }
      if (q && !certo) { const u = SEP.find(u => c.includes(u)); if (u && c.split(u).every(x => !/\p{Ll}{2,}/u.test(x) || D[x.trim()] !== undefined)) q = null; }
      if (q) { let k = 0; return m[1] + q.t.replace(/\{(\d?)\}/g, (_, i) => { const x = v[i ? +i : ++k]; return x === undefined ? '' : cerca(x, n + 1); }) + m[3]; }
    }
    // elenchi composti: ogni pezzo per conto suo
    for (const u of SEP) if (n < 5 && c.includes(u)) return m[1] + c.split(u).map(x => cerca(x, n + 1)).join(L.lingua === 'ar' && u === '  →  ' ? '  ←  ' : u) + m[3];
    if (manca) manca(c); return punto(s);
  }
  /** Testi dentro un disegno SVG o un pezzo di HTML */
  L.tHtml = s => !D || typeof s !== 'string' ? s : !/^\s*<(?!b>|br>)/.test(s) && (!s.includes('<') || D[s] !== undefined) ? L.t(s) : ('>' + s + '<').replace(/>([^<>]+)(?=<)/g, (q, t) => '>' + L.t(t.replace(/&amp;/g, '&')).replace(/&(?!\w+;)/g, '&amp;')).slice(1, -1).replace(/aria-label="([^"]+)"/g, (q, t) => 'aria-label="' + L.t(t).replace(/"/g, '') + '"');
  // note dentro i programmi: solo lettere semplici, perche il controllo della macchina non ne legge altre
  const NOTE = ['SFACCIATURA E SGROSSATURA', 'CENTRO E FORO', 'BARENATURA', 'FINITURA', 'GOLE', 'FILETTATURA', 'TRONCATURA', 'SGROSSATURA', 'SFACCIATURA', 'ESTERNO', 'INTERNO', 'IL MIO PROGRAMMA', 'PERNO DI PROVA', 'PEZZO'], IN = { en: ['FACE AND ROUGH', 'CENTRE AND DRILL', 'BORING', 'FINISH', 'GROOVES', 'THREADING', 'PART OFF', 'ROUGHING', 'FACING', 'EXTERNAL', 'INTERNAL', 'MY PROGRAM', 'TEST PIN', 'PART'], es: ['REFRENTADO Y DESBASTE', 'PUNTEADO Y TALADRO', 'MANDRINADO', 'ACABADO', 'RANURAS', 'ROSCADO', 'TRONZADO', 'DESBASTE', 'REFRENTADO', 'EXTERIOR', 'INTERIOR', 'MI PROGRAMA', 'EJE DE PRUEBA', 'PIEZA'], fr: ['DRESSAGE ET EBAUCHE', 'CENTRAGE ET PERCAGE', 'ALESAGE', 'FINITION', 'GORGES', 'FILETAGE', 'TRONCONNAGE', 'EBAUCHE', 'DRESSAGE', 'EXTERIEUR', 'INTERIEUR', 'MON PROGRAMME', 'AXE D ESSAI', 'PIECE'], de: ['PLANEN UND SCHRUPPEN', 'ZENTRIEREN UND BOHREN', 'AUSDREHEN', 'SCHLICHTEN', 'EINSTICHE', 'GEWINDE', 'ABSTECHEN', 'SCHRUPPEN', 'PLANEN', 'AUSSEN', 'INNEN', 'MEIN PROGRAMM', 'PROBEBOLZEN', 'TEIL'], tr: ['ALIN VE KABA TORNALAMA', 'PUNTA VE DELIK', 'DELIK GENISLETME', 'FINIS', 'KANALLAR', 'DIS ACMA', 'KESME', 'KABA TORNALAMA', 'ALIN TORNALAMA', 'DIS', 'IC', 'PROGRAMIM', 'DENEME PIMI', 'PARCA'] };
  /** Nome scritto dentro un programma: maiuscole semplici; dove la lingua ha un altro alfabeto resta PART */
  L.nomeNota = n => { const v = L.t(n).replace(/ı/g, 'i').replace(/ß/g, 'ss').toUpperCase().normalize('NFD').replace(/[^A-Z0-9 ]/g, '').replace(/ +/g, ' ').trim(); return (v.match(/[A-Z]/g) || []).length > 3 ? v : 'PART'; };
  L.commenti = codice => { if (L.lingua === 'it') return codice; const v = IN[L.lingua] || IN.en; return String(codice).replace(/\(([^)]*)\)/g, (q, t) => { for (let i = 0; i < NOTE.length; i++) if (t === NOTE[i] || t.startsWith(NOTE[i] + ' D')) return '(' + v[i] + t.slice(NOTE[i].length) + ')'; return q; }); };
  if (nodo) { module.exports = L; return; }
  /** Carica il dizionario e lo mette in uso */
  L.cambiaLingua = k => new Promise(ok => { const fatto = () => { L.usaLingua(k); const e = document.documentElement; e.lang = L.lingua; e.dir = L.lingua === 'ar' ? 'rtl' : 'ltr'; try { if (radice.Android && radice.Android.lingua) radice.Android.lingua(L.lingua); } catch (q) { /* solo su Android */ } ok(); }; if (k === 'it' || pronti[k]) { fatto(); return; } const s = document.createElement('script'); s.src = 'lingue/' + k + '.js'; s.onload = s.onerror = fatto; document.head.append(s); });
  L.linguaTelefono = () => { for (const q of navigator.languages || [navigator.language || 'it']) { const k = String(q).slice(0, 2).toLowerCase(); if (L.LINGUE.some(x => x[0] === k)) return k; } return 'en'; };
})(typeof window !== 'undefined' ? window : globalThis);
