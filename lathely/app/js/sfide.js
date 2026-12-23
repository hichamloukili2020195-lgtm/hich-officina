// Lathely - sfide: pezzi da programmare, programmi con l'errore da trovare, pezzo del giorno
(function (radice) {
  'use strict';
  const nodo = typeof module !== 'undefined' && module.exports;
  const L = nodo ? require('./pezzo.js') : radice.L;
  const cil = (d, l, o) => Object.assign({ t: 'cil', d, l }, o), cono = (d, d2, l, o) => Object.assign({ t: 'cono', d, d2, l }, o), gola = (d, l) => ({ t: 'gola', d, l }), arco = (d, d2, l, r, verso, o) => Object.assign({ t: 'arco', d, d2, l, r, verso }, o);
  const G = (d, sporg) => ({ d, sovr: 1, sporg });
  L.SFIDE = [
    { id: 's1', liv: 1, nome: 'Perno liscio', punti: 20, testo: 'Sfaccia a Z0 e porta il diametro a 46 per 30 mm.', aiuti: ['Avvicinati in G00, poi lavora in G01.', 'Sfaccia fino a X-1.6: così il raggio di punta non lascia il testimone al centro.', 'Per il diametro: G00 X46. Z2. e poi G01 Z-30. F0.2'], p: { mat: 'acciaio', grezzo: G(50, 60), tratti: [cil(46, 30)] },
      base: 'O0001 (PERNO LISCIO)\nG21 G40 G99\nT0101\nG50 S2500\nG96 S180 M03\nG00 X52. Z0. M08\n\n\nG00 X200. Z100.\nM30' },
    { id: 's2', liv: 1, nome: 'Due gradini', punti: 25, testo: 'Due diametri e uno spallamento. Attento alla profondità di passata: massimo 5 mm.', aiuti: ['Da Ø50 a Ø40 sono 5 mm di profondità: fai due passate.', 'Prima il diametro grande su tutta la lunghezza, poi il piccolo.'], p: { mat: 'acciaio', grezzo: G(50, 70), tratti: [cil(40, 20), cil(46, 20)] } },
    { id: 's3', liv: 1, nome: 'Smussi puliti', punti: 25, testo: 'Come prima, con uno smusso 2×45° all\'inizio.', aiuti: ['Lo smusso toglie 2 mm per lato: parte da Ø26 (30 − 4) a Z0.', 'Arriva a X30. Z-2. in linea retta.', 'Senza G42 lo smusso esce piccolo: prova e guarda il collaudo.'], p: { mat: 'acciaio', grezzo: G(40, 60), tratti: [cil(30, 25, { sm: 2 }), cil(36, 15)] } },
    { id: 's4', liv: 2, nome: 'Primo G71', punti: 35, testo: 'Tre gradini: qui il ciclo G71 fa risparmiare molte righe.', aiuti: ['G71 U2. R1. e poi G71 P10 Q20 U0.5 W0.1 F0.25', 'Fra N10 e N20 descrivi solo il profilo finito.', 'Finisci con T0202 e G70 P10 Q20.'], p: { mat: 'acciaio', grezzo: G(60, 90), tratti: [cil(25, 20, { sm: 1 }), cil(35, 20, { sm: 1 }), cil(50, 20, { sm: 1 })] } },
    { id: 's5', liv: 2, nome: 'Punta conica', punti: 35, testo: 'Un cono da Ø16 a Ø30: la compensazione G42 è obbligatoria per la quota giusta.', aiuti: ['Sul cono il raggio di punta sposta il punto di taglio: usa G42.', 'G01 X30. Z-25. fa il cono in un solo movimento.'], p: { mat: 'acciaio', grezzo: G(45, 70), tratti: [cono(16, 30, 25), cil(30, 15), cil(40, 10, { sm: 1 })] } },
    { id: 's6', liv: 2, nome: 'Raggi', punti: 40, testo: 'Raggio esterno R3 e raccordo interno R4: G03 e G02.', aiuti: ['Verso il mandrino, lo spigolo esterno arrotondato è G03.', 'Il raccordo interno è G02.', 'Il raccordo finisce a Ø30 + 2×4 = Ø38.'], p: { mat: 'acciaio', grezzo: G(50, 70), tratti: [cil(30, 25, { rg: 3, rc: 4 }), cil(46, 15, { rg: 2 })] } },
    { id: 's7', liv: 2, nome: 'Testa sferica', punti: 45, testo: 'Mezza sfera Ø30: si parte dal centro.', aiuti: ['La sfera parte da X0 Z0 e finisce a X30. Z-15.', 'G03 X30. Z-15. R15.', 'Il profilo comincia con N10 G00 G42 X0.'], p: { mat: 'alluminio', grezzo: G(40, 70), tratti: [arco(0, 30, 15, 15, 'conv'), cil(30, 20), cil(38, 10, { sm: 1 })] } },
    { id: 's8', liv: 3, nome: 'Gola di scarico', punti: 45, testo: 'Dopo la finitura, una gola da 4 mm con utensile da 3.', aiuti: ['L\'utensile T3 è largo 3 mm: la quota Z è il fianco sinistro.', 'Prima passata a Z-28 (−25 −3), seconda a Z-29.', 'Puoi usare G75 con Q in micron.'], p: { mat: 'acciaio', grezzo: G(45, 70), tratti: [cil(30, 25, { sm: 1.5 }), gola(24, 4), cil(40, 15, { sm: 1 })] } },
    { id: 's9', liv: 3, nome: 'Vite M20', punti: 55, testo: 'Filetto M20×2,5 con gola di scarico. È il pezzo classico dell\'esame.', aiuti: ['Altezza del filetto: 0,6134 × 2,5 = 1,534 mm. Fondo: 20 − 3,067 = Ø16,933.', 'G97, giri fissi: mai filettare in G96.', 'G76 P021060 Q100 R0.03 e poi G76 X16.933 Z-27. P1534 Q350 F2.5'], p: { mat: 'acciaio', grezzo: G(40, 75), tratti: [cil(20, 25, { sm: 2.5, fil: { p: 2.5 } }), gola(16, 5), cil(30, 15, { sm: 1 })] } },
    { id: 's10', liv: 3, nome: 'Bussola forata', punti: 50, testo: 'Centro e foro Ø20 profondo 35, poi l\'esterno.', aiuti: ['T12 centra, T5 è la punta Ø20.', 'La punta ha il cono: per 35 mm utili scendi di altri 6 mm.', 'G83 Z-41. Q8000 F0.18 rompe il truciolo.'], p: { mat: 'acciaio', grezzo: G(50, 70), tratti: [cil(44, 40, { sm: 1 })], foro: { d: 20, l: 35 } } },
    { id: 's11', liv: 3, nome: 'Sede cuscinetto', punti: 60, testo: 'Foro, poi barenatura Ø32 e Ø26 con G71 interno.', aiuti: ['All\'interno il sovrametallo in X è negativo: U-0.4.', 'Si parte da un diametro più piccolo del foro: X19. Z2.', 'Dentro si usa G41.'], p: { mat: 'acciaio', grezzo: G(60, 70), tratti: [cil(56, 40, { sm: 1 })], foro: { d: 20, l: 38 }, interno: [{ d: 32, l: 12, sm: 1 }, { d: 26, l: 13, sm: 0 }] } },
    { id: 's12', liv: 3, nome: 'Tappo da barra', punti: 55, testo: 'Lavora e tronca: il pezzo finito cade a 20 mm.', aiuti: ['Il troncatore T8 è largo 3 mm e la quota è il fianco sinistro: Z-23.', 'Limita i giri: G50 S1500 prima di troncare.'], p: { mat: 'ottone', grezzo: G(36, 60), tratti: [cil(24, 12, { sm: 1 }), cil(34, 8, { sm: 1 })], tronca: true } },
    { id: 's13', liv: 4, nome: 'Albero completo', punti: 80, testo: 'Filetto, cono, raccordo e gola: tutto in un programma.', aiuti: ['Ordine: sfacciatura, sgrossatura, finitura, gola, filetto.', 'La gola di scarico viene prima del filetto.'], p: { mat: 'legato', grezzo: G(55, 110), tratti: [cil(24, 20, { sm: 2, fil: { p: 2 } }), gola(20, 4), cono(26, 34, 16), cil(34, 15, { rc: 3 }), cil(50, 20, { sm: 1.5 })] } },
    { id: 's14', liv: 4, nome: 'Raccordo idraulico', punti: 90, testo: 'Esterno filettato e foro a gradino. Livello maestro.', aiuti: ['Fai tutti gli sgrossi prima delle finiture.', 'Il bareno T6 vuole un foro di almeno Ø16.'], p: { mat: 'inox', grezzo: G(48, 95), tratti: [cil(33, 22, { sm: 2, fil: { p: 2 } }), gola(29, 4), cil(36, 12, { sm: 1 }), cil(45, 16, { rg: 2 })], foro: { d: 18, l: 50 }, interno: [{ d: 24, l: 20, sm: 1 }] } }
  ];
  L.LIVELLI_SFIDA = ['', 'Primi pezzi', 'Profili', 'Officina vera', 'Maestro'];

  // caccia all'errore: indice della riga sbagliata (da 0) e spiegazione
  L.CACCIA = [
    { id: 'c1', nome: 'Il rapido', righe: ['O0001', 'G21 G40 G99', 'T0101', 'G50 S2500', 'G96 S200 M03', 'G00 X46. Z2.', 'G00 Z-30.', 'G00 X200. Z100.', 'M30'], err: 6, giusta: 'G01 Z-30. F0.2', perche: 'G00 è il rapido: entra nel materiale a 12 metri al minuto. Per tagliare serve G01 con F.' },
    { id: 'c2', nome: 'Senza freno', righe: ['O0002', 'G21 G40 G99', 'T0101', 'G96 S220 M03', 'G00 X52. Z0.', 'G01 X-1.6 F0.15', 'G00 X200. Z100.', 'M30'], err: 3, giusta: 'G50 S2500  (riga prima)', perche: 'G96 fa salire i giri man mano che X scende: al centro vanno al massimo. Prima di G96 ci vuole G50 con il limite.' },
    { id: 'c3', nome: 'Il segno', righe: ['O0003', 'G21 G40 G99', 'T0101', 'G97 S1200 M03', 'G00 X46. Z2.', 'G01 Z30. F0.2', 'G00 X200. Z100.', 'M30'], err: 5, giusta: 'G01 Z-30. F0.2', perche: 'Il pezzo sta dalla parte dei meno: Z30. va in aria, lontano dal mandrino.' },
    { id: 'c4', nome: 'Il correttore', righe: ['O0004', 'G21 G40 G99', 'T0201', 'G97 S1500 M03', 'G00 X40. Z2.', 'G01 Z-20. F0.1', 'G00 X200. Z100.', 'M30'], err: 2, giusta: 'T0202', perche: 'Utensile 2 con le misure dell\'utensile 1: la punta non è dove la macchina crede. Risultato: pezzo sbagliato o collisione.' },
    { id: 'c5', nome: 'Convesso o concavo', righe: ['O0005', 'G21 G40 G99', 'T0202', 'G97 S1500 M03', 'G00 X24. Z2.', 'G01 Z0. F0.1', 'G02 X30. Z-3. R3.', 'G01 Z-20.', 'G00 X200. Z100.', 'M30'], err: 6, giusta: 'G03 X30. Z-3. R3.', perche: 'Lo spigolo esterno arrotondato è un arco antiorario: G03. Con G02 viene scavato.' },
    { id: 'c6', nome: 'Filetto ballerino', righe: ['O0006', 'G21 G40 G99', 'T0404', 'G50 S2000', 'G96 S120 M03', 'G00 X24. Z5.', 'G76 P021060 Q100 R0.03', 'G76 X16.933 Z-20. P1534 Q350 F2.5', 'G00 X200. Z100.', 'M30'], err: 4, giusta: 'G97 S1000 M03', perche: 'In G96 i giri cambiano con il diametro e le passate non cadono più nello stesso solco. Si filetta in G97.' },
    { id: 'c7', nome: 'Micron', righe: ['O0007', 'G21 G40 G99', 'T0404', 'G97 S1000 M03', 'G00 X24. Z5.', 'G76 P021060 Q100 R0.03', 'G76 X16.933 Z-20. P1.534 Q350 F2.5', 'G00 X200. Z100.', 'M30'], err: 6, giusta: 'G76 X16.933 Z-20. P1534 Q350 F2.5', perche: 'In G76 P e Q si scrivono in micron, senza punto: P1534.' },
    { id: 'c8', nome: 'Sovrametallo', righe: ['O0008', 'G21 G40 G99', 'T0606', 'G50 S2500', 'G96 S140 M03', 'G00 X19. Z2.', 'G71 U1. R0.5', 'G71 P30 Q40 U0.4 W0.1 F0.15', 'N30 G00 X32.', 'G01 Z-12. F0.08', 'X26.', 'Z-25.', 'N40 X19.', 'G70 P30 Q40', 'G00 Z100.', 'M30'], err: 7, giusta: 'G71 P30 Q40 U-0.4 W0.1 F0.15', perche: 'Nei fori il sovrametallo sta dalla parte dei diametri piccoli: U negativo.' },
    { id: 'c9', nome: 'Torretta', righe: ['O0009', 'G21 G40 G99', 'T0101', 'G97 S1000 M03', 'G00 X46. Z2.', 'G01 Z-30. F0.2', 'G00 X52. Z2.', 'T0202', 'G01 X40. F0.1', 'G00 X200. Z100.', 'M30'], err: 6, giusta: 'G00 X200. Z100.', perche: 'La torretta gira a 2 mm dal pezzo: gli altri utensili sporgono e urtano. Prima di cambiare ci si allontana.' },
    { id: 'c10', nome: 'Centro dell\'arco', righe: ['O0010', 'G21 G40 G99', 'T0202', 'G97 S1500 M03', 'G00 X20. Z2.', 'G01 Z0. F0.1', 'G03 X30. Z-5. I0. K5.', 'G01 Z-20.', 'G00 X200. Z100.', 'M30'], err: 6, giusta: 'G03 X30. Z-5. I0. K-5.', perche: 'I e K vanno dal punto di partenza al centro: il centro è 5 mm verso il mandrino, quindi K-5.' }
  ];

  // numeri a caso ripetibili
  L.caso = function (seme) { let a = seme >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  L.pezzoACaso = function (seme) {
    const r = L.caso(seme), i = (a, b) => a + Math.floor(r() * (b - a + 1)), sc = a => a[i(0, a.length - 1)];
    for (let prova = 0; prova < 60; prova++) {
      const n = i(2, 4), T = []; let d = sc([16, 18, 20, 22, 24, 25]);
      const testa = r();
      if (testa < 0.2) { const D = sc([20, 24, 30]); T.push(arco(0, D, D / 2, D / 2, 'conv')); d = D; T.push(cil(d, i(8, 16))); }
      else if (testa < 0.45) { const p = d >= 24 ? 2 : 1.5; if (![16, 18, 20, 22, 24].includes(d)) d = 20; const q = d === 16 || d === 18 || d === 20 || d === 22 ? 1.5 : p; T.push(cil(d, i(12, 22), { sm: q, fil: { p: q } }), gola(d - 4, 4)); }
      else T.push(cil(d, i(10, 22), { sm: sc([1, 1.5, 2]) }));
      while (T.length < n + 1) {
        const k = r(), prima = T[T.length - 1];
        if (k < 0.25) { const d2 = d + 2 * i(2, 5); T.push(cono(d, d2, i(8, 18))); d = d2; }
        else { const s = 2 * i(3, 7), rc = r() < 0.35 && prima.t === 'cil' ? sc([1, 2]) : 0; if (rc) prima.rc = rc; d += s; const o = r() < 0.6 ? { sm: 1 } : { rg: sc([1, 2]) }; if (rc + (o.sm || o.rg) > s / 2) { delete prima.rc; } T.push(cil(d, i(8, 18), o)); }
        if (d > 60) break;
      }
      const lt = T.reduce((s, t) => s + t.l, 0), p = { nome: 'Pezzo del giorno', mat: sc(['acciaio', 'alluminio', 'inox', 'ottone']), grezzo: { d: Math.ceil((d + 3) / 5) * 5, sovr: 1, sporg: Math.ceil((lt + 15) / 5) * 5 }, tratti: T };
      if (r() < 0.25 && T[0].t === 'cil' && !T[0].fil && T[0].d >= 22) p.foro = { d: sc([8, 10, 12]), l: i(15, 30) };
      if (!L.contorno(p).err && lt < 95) return p;
    }
    return JSON.parse(JSON.stringify(L.SFIDE[3].p));
  };
  if (nodo) module.exports = L;
})(typeof window !== 'undefined' ? window : globalThis);
