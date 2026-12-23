// ===== Hich-Officina: quote delle norme e conti da banco, senza interfaccia: sedi delle viti, linguette, anelli elastici, posizione vera, blocchetti, emulsione, sporgenza, fine della serie =====
(function (radice) {
  'use strict';
  const O = typeof module !== 'undefined' && module.exports ? require('./programmi.js') : radice.Officina;
  const r3 = x => Math.round(x * 1000) / 1000 || 0, pos = x => x > 0 && isFinite(x);

  // ----- sedi delle viti -----
  // vite, foro passante fine / medio / largo (ISO 273), testa cilindrica Ø e altezza (ISO 4762), lamatura Ø (DIN 974), svasatura 90° Ø teorico (ISO 10642)
  const SEDI_VITI = [[3, 3.2, 3.4, 3.6, 5.5, 3, 6.5, 6.72], [4, 4.3, 4.5, 4.8, 7, 4, 8, 8.96], [5, 5.3, 5.5, 5.8, 8.5, 5, 10, 11.2], [6, 6.4, 6.6, 7, 10, 6, 11, 13.44], [8, 8.4, 9, 10, 13, 8, 15, 17.92],
    [10, 10.5, 11, 12, 16, 10, 18, 22.4], [12, 13, 13.5, 14.5, 18, 12, 20, 26.88], [16, 17, 17.5, 18.5, 24, 16, 26, 33.6], [20, 21, 22, 24, 30, 20, 33, 40.32], [24, 25, 26, 28, 36, 24, 40, null]]
    .map(([d, fine, medio, largo, testa, altezza, lam, svas]) => ({ d, fine, medio, largo, testa, altezza, lam, lamProf: r3(altezza + (d <= 6 ? 0.4 : d <= 20 ? 0.6 : 0.8)), svas, svasProf: svas ? Math.round((svas - medio) * 50) / 100 : null }));
  const sedeVite = d => SEDI_VITI.find(v => v.d === d) || null;

  // ----- linguette (sede normale, alta): albero fino a, larghezza, altezza, cava nell'albero t1, cava nel mozzo t2, tolleranza delle profondita -----
  const LINGUETTE = [[8, 2, 2, 1.2, 1, 0.1], [10, 3, 3, 1.8, 1.4, 0.1], [12, 4, 4, 2.5, 1.8, 0.1], [17, 5, 5, 3, 2.3, 0.1], [22, 6, 6, 3.5, 2.8, 0.1], [30, 8, 7, 4, 3.3, 0.2], [38, 10, 8, 5, 3.3, 0.2], [44, 12, 8, 5, 3.3, 0.2],
    [50, 14, 9, 5.5, 3.8, 0.2], [58, 16, 10, 6, 4.3, 0.2], [65, 18, 11, 7, 4.4, 0.2], [75, 20, 12, 7.5, 4.9, 0.2], [85, 22, 14, 9, 5.4, 0.2], [95, 25, 14, 9, 5.4, 0.2], [110, 28, 16, 10, 6.4, 0.2]]
    .map(([fino, b, h, t1, t2, toll], i, L) => ({ da: i ? L[i - 1][0] : 6, fino, b, h, t1, t2, toll }));
  /** Linguetta per un albero: misure della cava e quote da leggere col calibro. segno = quanto scende la fresa prima di tagliare su tutta la larghezza. */
  function linguetta(D) {
    if (!pos(D)) return null;
    const q = D < 6 ? null : LINGUETTE.find(x => D <= x.fino); if (!q) return { errore: 'La tabella va da 6 a 110 mm di albero.' };
    const R = D / 2, segno = R - Math.sqrt(R * R - q.b * q.b / 4);
    return Object.assign({}, q, { D, albero: r3(D - q.t1), mozzo: r3(D + q.t2), segno: r3(segno), dalSegno: r3(q.t1 - segno) });
  }

  // ----- anelli elastici (tipo normale): diametro nominale, spessore, cava Ø, larghezza della cava -----
  const ALBERO = '6 .7 5.7 .8|7 .8 6.7 .9|8 .8 7.6 .9|9 1 8.6 1.1|10 1 9.6 1.1|11 1 10.5 1.1|12 1 11.5 1.1|13 1 12.4 1.1|14 1 13.4 1.1|15 1 14.3 1.1|16 1 15.2 1.1|17 1 16.2 1.1|18 1.2 17 1.3|19 1.2 18 1.3|20 1.2 19 1.3|21 1.2 20 1.3|22 1.2 21 1.3|24 1.2 22.9 1.3|25 1.2 23.9 1.3|26 1.2 24.9 1.3|28 1.5 26.6 1.6|29 1.5 27.6 1.6|30 1.5 28.6 1.6|32 1.5 30.3 1.6|34 1.5 32.3 1.6|35 1.5 33 1.6|36 1.75 34 1.85|38 1.75 36 1.85|40 1.75 37.5 1.85|42 1.75 39.5 1.85|45 1.75 42.5 1.85|48 1.75 45.5 1.85|50 2 47 2.15|52 2 49 2.15|55 2 52 2.15|56 2 53 2.15|58 2 55 2.15|60 2 57 2.15|62 2 59 2.15|63 2 60 2.15|65 2.5 62 2.65|68 2.5 65 2.65|70 2.5 67 2.65|72 2.5 69 2.65|75 2.5 72 2.65|78 2.5 75 2.65|80 2.5 76.5 2.65|82 2.5 78.5 2.65|85 3 81.5 3.15|88 3 84.5 3.15|90 3 86.5 3.15|95 3 91.5 3.15|100 3 96.5 3.15';
  const FORO = '8 .8 8.4 .9|9 .8 9.4 .9|10 1 10.4 1.1|11 1 11.4 1.1|12 1 12.5 1.1|13 1 13.6 1.1|14 1 14.6 1.1|15 1 15.7 1.1|16 1 16.8 1.1|17 1 17.8 1.1|18 1 19 1.1|19 1 20 1.1|20 1 21 1.1|21 1 22 1.1|22 1 23 1.1|24 1.2 25.2 1.3|25 1.2 26.2 1.3|26 1.2 27.2 1.3|28 1.2 29.4 1.3|30 1.2 31.4 1.3|31 1.2 32.7 1.3|32 1.2 33.7 1.3|34 1.5 35.7 1.6|35 1.5 37 1.6|36 1.5 38 1.6|37 1.5 39 1.6|38 1.5 40 1.6|40 1.75 42.5 1.85|42 1.75 44.5 1.85|45 1.75 47.5 1.85|47 1.75 49.5 1.85|48 1.75 50.5 1.85|50 2 53 2.15|52 2 55 2.15|55 2 58 2.15|56 2 59 2.15|58 2 61 2.15|60 2 63 2.15|62 2 65 2.15|63 2 66 2.15|65 2.5 68 2.65|68 2.5 71 2.65|70 2.5 73 2.65|72 2.5 75 2.65|75 2.5 78 2.65|78 2.5 81 2.65|80 2.5 83.5 2.65|85 3 88.5 3.15|88 3 91.5 3.15|90 3 93.5 3.15|92 3 95.5 3.15|95 3 98.5 3.15|98 3 101.5 3.15|100 3 103.5 3.15';
  // tolleranza della cava (mm), verso il fondo: a scaglioni di diametro nominale
  const TA = [[6, 0.048], [9, 0.06], [19, 0.11], [22, 0.13], [30, 0.21], [52, 0.25], [82, 0.3], [100, 0.35]], TF = [[8, 0.09], [17, 0.11], [22, 0.13], [28, 0.21], [47, 0.25], [75, 0.3], [100, 0.35]];
  const leggi = (s, T, foro) => s.split('|').map(r => { const [d, sp, cava, m] = r.split(' ').map(Number); return { d, s: sp, cava, m, toll: T.find(t => d <= t[0])[1], prof: r3(Math.abs(d - cava) / 2), foro }; });
  const ANELLI = { albero: leggi(ALBERO, TA, false), foro: leggi(FORO, TF, true) };
  /** Cava dell'anello elastico: tipo 'albero' o 'foro'. Se la misura non c'e, l'errore dice le due piu vicine. */
  function anello(tipo, d) {
    if (!pos(d)) return null;
    const L = ANELLI[tipo === 'foro' ? 'foro' : 'albero'], q = L.find(x => Math.abs(x.d - d) < 1e-6); if (q) return q;
    const giu = L.filter(x => x.d < d).pop(), su = L.find(x => x.d > d);
    return { errore: giu && su ? 'Nessun anello di serie per questo diametro. I più vicini: ' + giu.d + ' e ' + su.d + ' mm.' : 'La tabella va da ' + L[0].d + ' a ' + L[L.length - 1].d + ' mm.' };
  }

  // ----- posizione vera -----
  /**
   * Errore di posizione di un foro o di un perno: due volte la distanza dal centro teorico. toll = zona Ø del disegno.
   * Con il massimo materiale (mmc) la zona cresce: foro = misurato - minimo; perno = massimo - misurato (limite = quella misura del disegno).
   */
  function posizioneVera(dx, dy, toll, mmc) {
    if (!isFinite(dx) || !isFinite(dy)) return null;
    const errore = 2 * Math.hypot(dx, dy); let premio = 0;
    if (mmc && pos(mmc.limite) && pos(mmc.misurato)) {
      const p = mmc.perno ? mmc.limite - mmc.misurato : mmc.misurato - mmc.limite;
      if (p < -1e-9) return { errore: mmc.perno ? 'Il perno misurato è più grande del massimo: è già fuori tolleranza.' : 'Il foro misurato è più piccolo del minimo: è già fuori tolleranza.' };
      premio = p;
    }
    return { valore: errore, zona: pos(toll) ? toll + premio : NaN, premio, buono: pos(toll) ? errore <= toll + premio + 1e-9 : null, resta: pos(toll) ? toll + premio - errore : NaN };
  }

  // ----- blocchetti pianparalleli -----
  const passi = (da, a, p) => { const L = []; for (let x = da; x <= a + 1; x += p) L.push(x); return L; };   // in decimillesimi di mm
  const SERIE = {
    112: [10005].concat(passi(10010, 10090, 10), passi(10100, 14900, 100), passi(5000, 245000, 5000), [250000, 500000, 750000, 1000000]),
    87: passi(10010, 10090, 10).concat(passi(10100, 14900, 100), passi(5000, 95000, 5000), passi(100000, 1000000, 100000)),
    47: [10050].concat(passi(10100, 11900, 100), passi(12000, 19000, 1000), passi(10000, 90000, 10000), passi(100000, 1000000, 100000)),
    46: passi(10010, 10090, 10).concat(passi(10100, 10900, 100), passi(11000, 19000, 1000), passi(10000, 90000, 10000), passi(100000, 1000000, 100000))
  };
  const COPPIE = {};
  function coppie(nome) {   // tutte le somme di due blocchetti diversi, una volta sola per serie
    if (COPPIE[nome]) return COPPIE[nome];
    const L = SERIE[nome], M = new Map(); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const s = L[i] + L[j], q = M.get(s); if (q) q.push([L[i], L[j]]); else M.set(s, [[L[i], L[j]]]); }
    return (COPPIE[nome] = M);
  }
  /** Meno blocchetti possibile per un'altezza (mm), ognuno usato una volta: {blocchi (dal piu grande), somma, resto} o {errore}. */
  function blocchetti(h, serie) {
    const nome = SERIE[serie] ? serie : 87, L = SERIE[nome], P = coppie(nome), passo = nome === 112 || String(nome) === '112' ? 5 : String(nome) === '47' ? 50 : 10;
    if (!pos(h)) return null;
    if (h > 300) return { errore: 'Al massimo 300 mm.' };
    const T = Math.round(h * 10000 / passo) * passo;
    const cerca = (t, uso) => {   // fino a cinque blocchetti tra quelli liberi
      const lib = x => !uso.includes(x), due = (s, no) => (P.get(s) || []).find(c => c.every(x => lib(x) && !no.includes(x)));
      if (!t) return [];
      if (L.includes(t) && lib(t)) return [t];
      let c = due(t, []); if (c) return c;
      for (let i = L.length - 1; i >= 0; i--) if (lib(L[i]) && (c = due(t - L[i], [L[i]]))) return [L[i]].concat(c);
      for (const [s, C] of P) if (P.has(t - s)) for (const a of C) if (a.every(lib) && (c = due(t - s, a))) return a.concat(c);
      for (let i = L.length - 1; i >= 0; i--) if (lib(L[i]) && L[i] < t) for (const [s, C] of P) if (P.has(t - L[i] - s)) for (const a of C) if (a.every(x => lib(x) && x !== L[i]) && (c = due(t - L[i] - s, a.concat(L[i])))) return [L[i]].concat(a, c);
      return null;
    };
    // altezze grandi: prima i blocchi grossi, poi la ricerca vera sul resto
    const grossi = L.filter(x => x >= 200000).sort((a, b) => b - a), uso = []; let t = T;
    while (t > 1200000) { const g = grossi.find(x => !uso.includes(x) && t - x >= 50000); if (!g) break; uso.push(g); t -= g; }
    let r = cerca(t, uso);
    for (let i = L.length - 1; !r && i >= 0; i--) if (L[i] >= 100000 && L[i] < t && !uso.includes(L[i])) { const q = cerca(t - L[i], uso.concat(L[i])); if (q) r = [L[i]].concat(q); }
    if (!r) return { errore: 'Con questa cassetta non trovo una combinazione: prova un\'altra cassetta.' };
    const B = uso.concat(r).sort((a, b) => b - a); return { blocchi: B.map(x => x / 10000), somma: T / 10000, resto: Math.round((h - T / 10000) * 1e6) / 1e6 };
  }

  // ----- emulsione -----
  /**
   * Concentrazione dal rifrattometro e quanto aggiungere. litri = quanti ce ne sono ora, pieno = quanti a vasca piena (vuoto = non si rabbocca).
   * Ritorna {conc, stato: 'bassa'|'alta'|'buona', olio, acqua (litri da aggiungere), miscela (% del rabbocco)}.
   */
  function emulsione(q) {
    const k = pos(q.fattore) ? q.fattore : 1, conc = q.lettura * k, V = q.litri, t = q.voluta; if (!(q.lettura >= 0) || !(k <= 10)) return null;
    if (conc > 100) return { errore: 'La lettura per il fattore supera il 100%: controlla i numeri.' };
    const out = { conc }; if (!(t > 0)) return out;
    if (t >= 50) return { errore: 'La concentrazione voluta è troppo alta.' };
    out.stato = conc < t - 0.5 ? 'bassa' : conc > t + 0.5 ? 'alta' : 'buona'; if (!pos(V)) return out;
    const R = pos(q.pieno) ? q.pieno - V : 0; if (R < -1e-9) return { errore: 'La vasca piena contiene meno litri di quelli che ci sono ora.' };
    if (R > 0) {
      const olio = (t * (V + R) - V * conc) / 100;
      out.olio = Math.max(0, Math.min(R, olio)); out.acqua = R - out.olio; out.miscela = out.olio / R * 100; out.finale = (V * conc + 100 * out.olio) / (V + R);
    } else if (conc < t) { out.olio = V * (t - conc) / (100 - t); out.acqua = 0; out.finale = t; } else { out.olio = 0; out.acqua = V * (conc / t - 1); out.finale = t; }
    return out;
  }

  // ----- sporgenza dell'utensile -----
  const GAMBI = { acciaio: { t: 'Acciaio', E: 210000, max: 4 }, pesante: { t: 'Metallo pesante', E: 330000, max: 6 }, duro: { t: 'Metallo duro', E: 580000, max: 7 } };
  /** Flessione di un gambo tondo a sbalzo (mm): forza in N in punta, d e L in mm. Ritorna {rapporto, flessione, max (sporgenza consigliata, mm), meno20 (flessione accorciando del 20%)}. */
  function sporgenza(d, L, F, gambo) {
    const g = GAMBI[gambo] || GAMBI.acciaio; if (!pos(d) || !pos(L) || !pos(F)) return null;
    const f = 64 * F * L * L * L / (3 * Math.PI * g.E * Math.pow(d, 4));
    return { rapporto: L / d, flessione: f, max: g.max * d, meno20: f * 0.512 };
  }

  // ----- quando finisce la serie -----
  /** Ritmo vero dai tocchi del contapezzi (millisecondi): mediana delle ultime distanze, in minuti. Servono almeno 3 distanze. */
  function ritmo(tocchi) {
    const T = (tocchi || []).map(Number).filter(isFinite), D = []; for (let i = 1; i < T.length; i++) if (T[i] - T[i - 1] > 3000) D.push((T[i] - T[i - 1]) / 60000);   // tocchi di fila: pezzi segnati insieme
    if (D.length < 3) return NaN;
    D.sort((a, b) => a - b); const m = D.length >> 1; return D.length % 2 ? D[m] : (D[m - 1] + D[m]) / 2;
  }
  /** "6-14", "6:00-14:00", "22-6": minuti dalla mezzanotte {da, a} (a oltre 1440 se passa la mezzanotte); null se vuoto, {errore} se non si capisce. */
  function leggiTurno(s) {
    const t = String(s || '').trim(); if (!t) return null;
    const m = /^(\d{1,2})(?:[:.,](\d{2}))?\s*(?:-|–|a|alle)\s*(\d{1,2})(?:[:.,](\d{2}))?$/i.exec(t), k = m && [m[1], m[2] || 0, m[3], m[4] || 0].map(Number);
    if (!k || k[0] > 24 || k[2] > 24 || k[1] > 59 || k[3] > 59) return { errore: 'Scrivi l\'orario così: 6-14 oppure 7:30-16:30.' };
    const da = (k[0] % 24) * 60 + k[1]; let a = k[2] * 60 + k[3]; if (a <= da) a += 1440; return { da, a };
  }
  /** Data di fine: minuti di lavoro da adesso (Date), dentro il turno e nei giorni di lavoro (giorni = 5, 6 o 7). */
  function fineSerie(minuti, ora, turno, giorni) {
    if (!(minuti >= 0) || minuti > 600000) return null;
    const G = Number(giorni) || 7, lavora = d => { const g = d.getDay(); return G >= 7 || (g !== 0 && (G >= 6 || g !== 6)); };
    const T = turno && !turno.errore ? turno : { da: 0, a: 1440 }; let resta = minuti;
    for (let k = -1; k < 3700; k++) {   // k = -1: il turno di notte cominciato ieri
      const g = new Date(ora.getFullYear(), ora.getMonth(), ora.getDate() + k); if (!lavora(g)) continue;
      const in0 = new Date(g.getFullYear(), g.getMonth(), g.getDate(), 0, T.da), fi = new Date(g.getFullYear(), g.getMonth(), g.getDate(), 0, T.a), da = Math.max(in0, ora);
      if (fi <= da) continue;
      const utili = (fi - da) / 60000; if (resta <= utili + 1e-9) return new Date(da + resta * 60000);
      resta -= utili;
    }
    return null;
  }

  Object.assign(O, { SEDI_VITI, sedeVite, LINGUETTE, linguetta, ANELLI, anello, posizioneVera, SERIE_BLOCCHETTI: SERIE, blocchetti, emulsione, GAMBI, sporgenza, ritmo, leggiTurno, fineSerie });
  if (typeof module !== 'undefined' && module.exports) module.exports = O;
})(typeof self !== 'undefined' ? self : this);
