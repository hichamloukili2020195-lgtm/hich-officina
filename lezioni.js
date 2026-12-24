// ===== Hich-Officina: le lezioni di "Impara" (punti, esercizi con i numeri a caso, programmi con un errore da trovare) =====
// Il codice (V1, V2...) e quello che si vede nel video: scritto nella ricerca apre la lezione. Senza video la lezione funziona lo stesso.
(function (radice) {
  'use strict';
  const PI = Math.PI, tondo = (x, d) => Number(x.toFixed(d));
  const uno = (L, caso) => L[Math.min(L.length - 1, Math.floor(caso() * L.length))];

  // esercizi: tipo 'numero' {fai(caso, N) -> {t, u, giusto, toll, conto}}, 'scelta' {t, scelte, giusta, perche}, 'errore' {t, modo, righe, giuste, corretta, perche}
  const LEZIONI = [
    { id: 'giri', codice: 'V1', t: 'Giri e avanzamento', s: 'Dalla velocità di taglio ai numeri da scrivere in macchina', prova: 'giri',
      punti: ['La velocità di taglio Vc è quanto corre il tagliente sul materiale, in metri al minuto. Dipende dal materiale e dall\'utensile.',
        'I giri si calcolano così: Vc per 1000, diviso 3,14 e diviso il diametro. Fresa più piccola, più giri.',
        'L\'avanzamento della fresa è giri per numero di denti per avanzamento al dente.',
        'Se la macchina non arriva ai giri calcolati, usa il suo massimo e ricalcola l\'avanzamento con i giri veri.'],
      esercizi: [
        { id: 'n', tipo: 'numero', fai(c, N) { const d = uno([6, 8, 10, 12, 16, 20, 25], c), vc = uno([60, 80, 100, 120, 150, 180], c), n = vc * 1000 / (PI * d);
          return { t: 'Fresa Ø' + N(d) + ' mm, velocità di taglio ' + N(vc) + ' m/min. Quanti giri al minuto?', u: 'giri/min', giusto: n, toll: n * 0.02, conto: N(vc) + ' × 1000 ÷ (π × ' + N(d) + ') = ' + N(Math.round(n)) }; } },
        { id: 'f', tipo: 'numero', fai(c, N) { const n = uno([1200, 2000, 2500, 3000, 4000, 5000], c), z = uno([2, 3, 4], c), fz = uno([0.03, 0.04, 0.05, 0.08], c), f = n * z * fz;
          return { t: 'Fresa a ' + N(z) + ' denti, ' + N(n) + ' giri/min, ' + N(fz) + ' mm per dente. Quale avanzamento F?', u: 'mm/min', giusto: f, toll: f * 0.02, conto: N(n) + ' × ' + N(z) + ' × ' + N(fz) + ' = ' + N(tondo(f, 1)) }; } },
        { id: 'max', tipo: 'scelta', t: 'Il calcolo dice 12000 giri ma la macchina arriva a 8000. Cosa fai?',
          scelte: ['Metto 8000 giri e ricalcolo l\'avanzamento', 'Metto 8000 giri e lascio l\'avanzamento com\'era', 'Prendo una fresa più piccola'], giusta: 0,
          perche: 'Con meno giri e lo stesso F ogni dente taglia di più e la fresa si può rompere. Una fresa più piccola vorrebbe ancora più giri.' }] },
    { id: 'fresa', codice: 'V2', t: 'Il primo programma di fresa', s: 'Le righe che servono sempre, dall\'inizio alla fine', prova: 'fresa',
      punti: ['All\'inizio metti la macchina in uno stato conosciuto: G21 millimetri, G90 quote assolute, G17 piano XY, G40 e G80 per togliere compensazione e cicli.',
        'Poi l\'utensile (T e M6), l\'origine (G54), i giri con M3 e la lunghezza: G43 con H uguale al numero dell\'utensile.',
        'G0 è il rapido e si usa solo lontano dal pezzo. Per tagliare serve G1 con l\'avanzamento F.',
        'Alla fine alza la Z, ferma il mandrino con M5 e chiudi con M30.'],
      esercizi: [
        { id: 'scende', tipo: 'scelta', codici: true, t: 'Quale riga entra nel materiale nel modo giusto?', scelte: ['G0 Z-2', 'G1 Z-2 F150', 'G0 Z-2 F150'], giusta: 1, perche: 'G0 va in rapido e non guarda F: nel materiale si entra con G1 e il suo avanzamento.' },
        { id: 'lung', tipo: 'scelta', codici: true, t: 'Nel mandrino c\'è T5. Quale riga prende la sua lunghezza?', scelte: ['G43 H1 Z50', 'G41 D5', 'G43 H5 Z50'], giusta: 2, perche: 'G43 legge la lunghezza dal correttore H, che di solito ha lo stesso numero dell\'utensile. G41 usa il raggio, non la lunghezza.' }] },
    { id: 'comp', codice: 'V3', t: 'Compensazione G41 e G42', s: 'Scrivi le quote del disegno, la macchina pensa al raggio', prova: 'comp',
      punti: ['Con G41 o G42 scrivi le quote del disegno: la macchina sposta il centro della fresa del raggio scritto nel correttore D.',
        'Guarda nel verso in cui va la fresa: con G41 sta a sinistra del profilo, con G42 a destra.',
        'Con il mandrino in M3, G41 lavora in concorde: di solito è la scelta giusta per finire.',
        'Accendi e spegni la compensazione su un tratto dritto, più lungo del raggio e fuori dal pezzo. Si spegne con G40.'],
      esercizi: [
        { id: 'lato', tipo: 'scelta', codici: true, t: 'Contorno esterno percorso in senso orario. Quale codice tiene la fresa fuori dal pezzo?', scelte: ['G41', 'G42', 'G40'], giusta: 0, perche: 'Girando in senso orario il pezzo resta a destra, quindi la fresa sta a sinistra: G41.' },
        { id: 'raggio', tipo: 'numero', fai(c, N) { const d = uno([6, 8, 10, 12, 16, 20], c), s = uno([0.1, 0.2, 0.3, 0.5], c), r = d / 2 + s;
          return { t: 'Fresa Ø' + N(d) + ' mm, vuoi lasciare ' + N(s) + ' mm sul fianco. Quale raggio scrivi nel correttore D?', u: 'mm', giusto: r, toll: 0.0051, conto: N(d) + ' ÷ 2 + ' + N(s) + ' = ' + N(tondo(r, 2)) }; } }] },
    { id: 'tornio', codice: 'V4', t: 'Sgrossare al tornio con G71', s: 'Scrivi il profilo finito, le passate le fa la macchina', prova: 'tornio',
      punti: ['G71 toglie il materiale a passate lungo Z, fino al profilo scritto tra le righe P e Q.',
        'Prima riga: U è la passata sul raggio, R il distacco. Seconda riga: U è il sovrametallo sul diametro, W quello in Z.',
        'Nel profilo scrivi solo la forma finita. Poi G70 con gli stessi P e Q fa la finitura.',
        'Con G96 i giri salgono verso il centro: prima metti sempre il limite con G50 S.'],
      esercizi: [
        { id: 'passate', tipo: 'numero', fai(c, N) { const ap = uno([1, 1.5, 2, 2.5], c), n = uno([3, 4, 5, 6, 8], c), dF = uno([20, 25, 30, 40], c), dG = dF + 2 * ap * n;
          return { t: 'Da Ø' + N(dG) + ' a Ø' + N(dF) + ' con passate di ' + N(ap) + ' mm sul raggio, senza sovrametallo. Quante passate?', u: '', giusto: n, toll: 0.01, conto: '(' + N(dG) + ' − ' + N(dF) + ') ÷ 2 ÷ ' + N(ap) + ' = ' + N(n) }; } },
        { id: 'u', tipo: 'scelta', codici: true, t: 'Con G71 U2 R0.5 quanto scende il diametro a ogni passata?', scelte: ['2 mm', '4 mm', '0.5 mm'], giusta: 1, perche: 'U nella prima riga è sul raggio: 2 mm sul raggio sono 4 mm sul diametro.' }] },
    { id: 'controllo', codice: 'V5', t: 'Controllare prima di lavorare', s: 'Dal telefono alla macchina senza sorprese', prova: 'controllo',
      punti: ['Apri il programma in "Controlla e simula": gli errori sono scritti con il numero di riga.',
        'Guarda la simulazione: rapidi sopra il pezzo, profondità giuste, nessun movimento strano.',
        'In macchina controlla l\'origine, le lunghezze H e i raggi D. Poi fai una prova a vuoto con la Z alta.',
        'Il primo pezzo fallo in blocco singolo, con i rapidi rallentati e la mano vicino all\'arresto.'],
      esercizi: [
        { id: 'verde', tipo: 'scelta', t: 'Il controllo non trova errori. Cosa vuol dire?', scelte: ['Che posso partire subito in automatico', 'Che il pezzo sarà in tolleranza', 'Che il testo è a posto, ma origine, utensili e staffe li controllo io'], giusta: 2, perche: 'L\'app legge il programma, non vede la macchina: un\'origine sbagliata o una staffa fuori posto non le può trovare.' },
        { id: 'vuoto', tipo: 'scelta', t: 'Prima prova di un programma nuovo. Come parti?', scelte: ['Blocco singolo e rapidi rallentati', 'In automatico, con i rapidi al 100%', 'Senza utensile nel mandrino e con la Z del pezzo'], giusta: 0, perche: 'Una riga per volta, con i rapidi lenti, hai il tempo di fermarti se qualcosa non torna.' }] },
    { id: 'errori', codice: 'V6', t: 'Trova l\'errore', s: 'Sei programmi con uno sbaglio: tocca la riga', prova: 'controllo',
      punti: ['In ogni programma c\'è un errore solo. Leggilo dall\'alto e tocca la riga sbagliata.',
        'Chiediti sempre: dove sta la Z adesso? Il mandrino gira? C\'è l\'avanzamento? Il correttore è quello giusto?'],
      esercizi: [
        { id: 'e1', tipo: 'errore', t: 'Fresatura: la fresa rischia di rompersi.', modo: 'fresa', giuste: [7], corretta: ['G0 Z2', 'G0 X-20 Y30', 'G1 Z-2 F150'],
          righe: ['G21 G90 G17 G40 G80', 'T1 M6', 'G54 G0 X-20 Y10 S3000 M3', 'G43 H1 Z50', 'G0 Z2', 'G1 Z-2 F150', 'G1 X50 F400', 'G0 X-20 Y30', 'G1 X50 F400', 'G0 Z50', 'M5', 'M30'], perche: 'La Z è ancora a -2: il rapido attraversa il pezzo. Prima alza la Z, poi spostati.' },
        { id: 'e2', tipo: 'errore', t: 'Fresatura: la macchina si ferma con un allarme.', modo: 'fresa', giuste: [5], corretta: ['G1 Z-3 F150'],
          righe: ['G21 G90 G17 G40 G80', 'T2 M6', 'G54 G0 X-10 Y0 S2500 M3', 'G43 H2 Z50', 'G0 Z2', 'G1 Z-3', 'G1 X40 F300', 'G0 Z50', 'M5', 'M30'], perche: 'Il primo G1 non ha l\'avanzamento F: la macchina non sa a che velocità muoversi.' },
        { id: 'e3', tipo: 'errore', t: 'Foratura: la punta si rompe appena tocca.', modo: 'fresa', giuste: [2], corretta: ['G54 G0 X0 Y0 S1800 M3'],
          righe: ['G21 G90 G17 G40 G80', 'T4 M6', 'G54 G0 X0 Y0 S1800', 'G43 H4 Z50', 'G0 Z2', 'G1 Z-5 F100', 'G0 Z50', 'M5', 'M30'], perche: 'Ci sono i giri S ma manca M3: il mandrino resta fermo.' },
        { id: 'e4', tipo: 'errore', t: 'Fresatura: la profondità non è quella scritta.', modo: 'fresa', giuste: [3], corretta: ['G43 H3 Z50'],
          righe: ['G21 G90 G17 G40 G80', 'T3 M6', 'G54 G0 X-10 Y0 S2000 M3', 'G43 H2 Z50', 'G0 Z2', 'G1 Z-5 F100', 'G1 X40 F300', 'G0 Z50', 'M5', 'M30'], perche: 'C\'è T3 nel mandrino ma si legge la lunghezza H2: la Z è sbagliata della differenza tra i due utensili.' },
        { id: 'e5', tipo: 'errore', t: 'Tornitura: sfacciando fino al centro il mandrino va troppo forte.', modo: 'tornio', giuste: [2], corretta: ['G50 S2500', 'G96 S200 M3'],
          righe: ['G21 G18 G40 G99', 'T0101', 'G96 S200 M3', 'G0 X42 Z0', 'G1 X-1.6 F0.15', 'G0 Z2', 'G0 X100 Z100', 'M5', 'M30'], perche: 'Con G96 i giri salgono mentre il diametro scende. Senza il limite G50 S il mandrino arriva al massimo e il pezzo può uscire.' },
        { id: 'e6', tipo: 'errore', t: 'Fresatura: il raccordo R10 non viene.', modo: 'fresa', giuste: [7], corretta: ['G2 X10 Y30 I10 J0'],
          righe: ['G21 G90 G17 G40 G80', 'T1 M6', 'G54 G0 X0 Y-10 S3000 M3', 'G43 H1 Z50', 'G0 Z2', 'G1 Z-2 F150', 'G1 Y20 F400', 'G2 X10 Y30 I5 J0', 'G1 X40', 'G0 Z50', 'M5', 'M30'], perche: 'I e J vanno dalla partenza al centro. Per un raggio 10 serve I10: con I5 il centro è nel posto sbagliato.' }] }
  ];
  const lezione = id => LEZIONI.find(l => l.id === id) || null;
  /** La lezione con quel codice ("v3", "V 3") o null. */
  const lezioneDaCodice = q => { const m = /^V\s*0*(\d{1,3})$/i.exec(String(q || '').trim()); return m ? LEZIONI.find(l => l.codice === 'V' + m[1]) || null : null; };
  /** La lezione che spiega una segnalazione del controllo (testo in italiano), o null. */
  const PER_ERRORE = [[/G96|limite dei giri/, 'tornio'], [/giro completo|compensazione|arco con|raggio R|^G4[12] senza D/, 'comp'], [/avanzamento F|rapido (in|che)|G43|mandrino|G28|cambio utensile/, 'fresa']];
  const lezionePerErrore = testo => { const x = PER_ERRORE.find(([re]) => re.test(testo || '')); return x ? lezione(x[1]) : null; };
  /** La risposta scritta e giusta? */
  const rispostaGiusta = (e, v) => Number.isFinite(v) && Math.abs(v - e.giusto) <= e.toll + 1e-9;
  /** Il programma corretto di un esercizio 'errore'. */
  const programmaCorretto = e => { const r = e.righe.slice(); r.splice(e.giuste[0], 1, ...e.corretta); return r; };
  /** Esercizi superati e lezioni finite: fatti = {'giri.n': true, ...}. */
  function progressi(fatti) {
    const f = fatti || {}, per = LEZIONI.map(l => ({ id: l.id, fatti: l.esercizi.filter(e => f[l.id + '.' + e.id] === true).length, tutti: l.esercizi.length }));
    return { per, finite: per.filter(p => p.fatti === p.tutti).length, tutte: per.length, prossima: (per.find(p => p.fatti < p.tutti) || {}).id || null };
  }
  const Lezioni = { LEZIONI, lezione, lezioneDaCodice, lezionePerErrore, rispostaGiusta, programmaCorretto, progressi };
  if (typeof module !== 'undefined' && module.exports) module.exports = Lezioni;
  else radice.Lezioni = Lezioni;
})(typeof self !== 'undefined' ? self : this);
