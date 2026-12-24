// Lathely - tabelle dei codici, spiegazione delle righe, inserti, glossario
(function (radice) {
  'use strict';
  const nodo = typeof module !== 'undefined' && module.exports;
  const L = nodo ? require('./sfide.js') : radice.L;

  // codice, nome breve, spiegazione, esempio, gruppo
  L.CODICI_G = [
    ['G00', 'Rapido', 'Va al punto alla massima velocità. Solo in aria, mai nel materiale.', 'G00 X52. Z2.', 'Movimento'],
    ['G01', 'Lavoro in linea retta', 'Va al punto in linea retta alla velocità F. È il movimento che taglia.', 'G01 Z-30. F0.2', 'Movimento'],
    ['G02', 'Arco orario', 'Arco in senso orario, con R (raggio) oppure I e K (centro). Verso il mandrino fa i raccordi interni, concavi.', 'G02 X38. Z-25. R4.', 'Movimento'],
    ['G03', 'Arco antiorario', 'Arco in senso antiorario. Verso il mandrino arrotonda gli spigoli esterni, convessi.', 'G03 X30. Z-3. R3.', 'Movimento'],
    ['G04', 'Sosta', 'Ferma gli assi per un tempo: X o U in secondi, P in millisecondi. Serve sul fondo delle gole.', 'G04 X0.5', 'Movimento'],
    ['G32', 'Filetto, una passata', 'Movimento con passo F legato ai giri. Una riga fa una sola passata.', 'G32 Z-20. F1.5', 'Filetti'],
    ['G20', 'Pollici', 'Misure in pollici. Da noi quasi mai.', 'G20', 'Impostazioni'],
    ['G21', 'Millimetri', 'Misure in millimetri. Si mette all\'inizio.', 'G21', 'Impostazioni'],
    ['G28', 'Zero macchina', 'Manda gli assi al punto di riferimento. Con U0 W0 ci va diritto.', 'G28 U0 W0', 'Movimento'],
    ['G40', 'Annulla compensazione', 'Spegne G41 e G42. Va messo all\'inizio e dopo la finitura.', 'G40 G00 X200. Z100.', 'Raggio di punta'],
    ['G41', 'Compensazione a sinistra', 'L\'utensile sta a sinistra del profilo, guardando nel verso di avanzamento. Si usa nei fori, verso il mandrino.', 'G00 G41 X32.', 'Raggio di punta'],
    ['G42', 'Compensazione a destra', 'L\'utensile sta a destra del profilo. Si usa all\'esterno, verso il mandrino.', 'G00 G42 X20.', 'Raggio di punta'],
    ['G50', 'Limite dei giri', 'Con S fissa i giri massimi. Obbligatorio per sicurezza prima di G96.', 'G50 S2500', 'Mandrino'],
    ['G53', 'Coordinate macchina', 'Le quote di questa riga partono dallo zero macchina, non dal pezzo.', 'G53 G00 X0. Z0.', 'Impostazioni'],
    ['G54', 'Zero pezzo', 'Sceglie l\'origine del pezzo. Ce ne sono sei: da G54 a G59.', 'G54', 'Impostazioni'],
    ['G70', 'Finitura', 'Ripassa il profilo da P a Q senza sovrametallo, con le F scritte nel profilo.', 'G70 P10 Q20', 'Cicli'],
    ['G71', 'Sgrossatura lungo Z', 'Toglie materiale a passate parallele all\'asse, poi lascia il sovrametallo. Due righe.', 'G71 U2. R1.\nG71 P10 Q20 U0.5 W0.1 F0.25', 'Cicli'],
    ['G72', 'Sgrossatura frontale', 'Come G71 ma le passate vanno verso il centro. Per pezzi larghi e corti. Il profilo si scrive dal mandrino verso la faccia.', 'G72 W1.5 R0.5\nG72 P10 Q20 U0.5 W0.1 F0.2', 'Cicli'],
    ['G73', 'Sgrossatura parallela al profilo', 'Ripete il profilo avvicinandosi. Per pezzi fusi o stampati, che hanno già la forma.', 'G73 U5. W2. R4\nG73 P10 Q20 U0.5 W0.1 F0.2', 'Cicli'],
    ['G74', 'Foratura o gola frontale', 'Avanza in Z e si ritira ogni Q micron per rompere il truciolo.', 'G74 R1.\nG74 Z-40. Q5000 F0.15', 'Cicli'],
    ['G75', 'Gola', 'Scende in X a colpi di P micron e si sposta in Z di Q micron.', 'G75 R0.5\nG75 X24. Z-30. P2000 Q2500 F0.08', 'Cicli'],
    ['G76', 'Filettatura in più passate', 'Fa tutto il filetto con due righe, con passate sempre più leggere.', 'G76 P021060 Q100 R0.03\nG76 X16.933 Z-27. P1534 Q350 F2.5', 'Filetti'],
    ['G80', 'Fine ciclo di foratura', 'Spegne G83, G84 e G85.', 'G80', 'Fori'],
    ['G83', 'Foratura profonda', 'Fora al centro e si ritira ogni Q micron per scaricare il truciolo.', 'G83 Z-41. Q8000 F0.18', 'Fori'],
    ['G84', 'Maschiatura', 'Entra col maschio, inverte il mandrino ed esce. F è il passo.', 'G84 Z-20. F1.5', 'Fori'],
    ['G85', 'Alesatura', 'Entra ed esce in lavoro.', 'G85 Z-20. F0.2', 'Fori'],
    ['G90', 'Cilindratura semplice', 'Un rettangolo: scende in X, lavora in Z, esce e torna. Ogni nuova X è una passata.', 'G90 X46. Z-30. F0.2\nX42.', 'Cicli'],
    ['G92', 'Filetto, una passata per riga', 'Come G90 ma filetta. Ogni riga nuova con X è una passata. F è il passo.', 'G92 X19.2 Z-20. F1.5\nX18.6', 'Filetti'],
    ['G94', 'Sfacciatura semplice', 'Un rettangolo con la passata verso il centro.', 'G94 X20. Z-2. F0.2\nZ-4.', 'Cicli'],
    ['G96', 'Velocità di taglio costante', 'S è in m/min: i giri cambiano da soli con il diametro.', 'G96 S200 M03', 'Mandrino'],
    ['G97', 'Giri fissi', 'S è in giri al minuto. Per fori e filetti.', 'G97 S1000 M03', 'Mandrino'],
    ['G98', 'Avanzamento al minuto', 'F è in mm/min.', 'G98 G01 Z-20. F100.', 'Avanzamento'],
    ['G99', 'Avanzamento al giro', 'F è in mm/giro: è il normale sul tornio.', 'G99 G01 Z-20. F0.2', 'Avanzamento']
  ];
  L.CODICI_M = [
    ['M00', 'Stop programmato', 'La macchina si ferma. Riparte con CYCLE START. Per misurare o girare il pezzo.'],
    ['M01', 'Stop opzionale', 'Si ferma solo se è acceso il tasto OPT STOP.'],
    ['M02', 'Fine programma', 'Come M30, ma su alcune macchine non riavvolge.'],
    ['M03', 'Mandrino avanti', 'Orario, guardando dal mandrino verso il pezzo. È il verso di quasi tutte le lavorazioni.'],
    ['M04', 'Mandrino indietro', 'Antiorario. Si usa se l\'inserto è montato rovesciato: guarda sempre la tua torretta.'],
    ['M05', 'Mandrino fermo', 'Ferma la rotazione.'],
    ['M08', 'Refrigerante acceso', 'Apre il liquido.'],
    ['M09', 'Refrigerante spento', 'Chiude il liquido.'],
    ['M10', 'Chiudi autocentrante', 'Dipende dalla macchina. Su molte è M10 o M68.'],
    ['M11', 'Apri autocentrante', 'Dipende dalla macchina. Su molte è M11 o M69.'],
    ['M30', 'Fine e riavvolgi', 'Ferma tutto e torna alla prima riga.'],
    ['M98', 'Chiama sottoprogramma', 'M98 P100 lancia O0100. Con L si ripete.'],
    ['M99', 'Ritorno', 'Chiude il sottoprogramma e torna a chi l\'ha chiamato. Con P torna alla riga N indicata.']
  ];
  const MAPPA = {}; L.CODICI_G.concat(L.CODICI_M).forEach(c => { MAPPA[c[0]] = c; });
  L.codice = c => MAPPA[c.replace(/^([GM])(\d)$/, '$10$2')];

  const it = v => String(+(+v).toFixed(4)).replace('.', ',');
  /** Spiega una riga parola per parola. ctx = stato del motore prima della riga (facoltativo). Torna [{s, d}] */
  L.spiega = function (riga, ctx) {
    const r = [], c = ctx || {}, { s, salta } = L.pulisci(riga), com = /\(([^)]*)\)?/.exec(riga);
    if (salta) r.push({ s: '/', d: 'riga saltata se è acceso BLOCK SKIP' });
    if (/^\s*%/.test(riga)) return [{ s: '%', d: 'inizio o fine del file' }];
    let m = /^\s*O\s*(\d+)/.exec(s); if (m) { r.push({ s: 'O' + m[1], d: 'nome del programma' }); if (com) r.push({ s: '( )', d: 'commento: la macchina non lo legge' }); return r; }
    if (/#|\bIF\b|WHILE|GOTO|END/.test(s)) { r.push({ s: 'MACRO', d: /WHILE/.test(s) ? 'ripete le righe fino a END finché la condizione è vera' : /IF/.test(s) ? 'salta solo se la condizione è vera' : /GOTO/.test(s) ? 'salta alla riga N indicata' : /END/.test(s) ? 'chiude il ciclo WHILE' : /^\s*#/.test(s) ? 'mette un valore in una variabile' : 'usa il valore di una variabile' }); return r; }
    let p; try { p = L.parole(s, {}); } catch (e) { return [{ s: '!', d: e.message, err: true }]; }
    const G = p.filter(q => q.l === 'G').map(q => q.v), M = p.filter(q => q.l === 'M').map(q => q.v), h = g => G.includes(g), ha = l => p.find(q => q.l === l), tx = q => riga.slice(q.da, q.a).trim();
    const cic = G.find(g => g >= 70 && g <= 76), g96 = h(96) || (c.sm === 96 && !h(97)), min = h(98) || (c.fm === 98 && !h(99));
    const PQ = ha('P') && ha('Q');
    for (const q of p) {
      const t = tx(q), v = q.v; let d = '', err = false;
      switch (q.l) {
        case 'N': d = 'numero di riga'; break;
        case 'G': { const k = L.codice('G' + String(v).padStart(2, '0')); if (k) d = k[1].charAt(0).toLowerCase() + k[1].slice(1); else if (v >= 54 && v <= 59) d = 'zero pezzo numero ' + (v - 53); else { d = 'codice sconosciuto'; err = true; } break; }
        case 'M': { const k = L.codice('M' + String(v).padStart(2, '0')); d = k ? k[1].charAt(0).toLowerCase() + k[1].slice(1) : 'dipende dalla macchina'; break; }
        case 'T': { const n = v >= 100 ? Math.floor(v / 100) : v, k = v >= 100 ? v % 100 : 0; d = 'utensile ' + n + (k ? ', correttore ' + k : ': manca il correttore'); err = !k; break; }
        case 'S': d = h(50) ? 'giri massimi ' + v : g96 ? 'velocità di taglio ' + v + ' m/min' : v + ' giri al minuto'; break;
        case 'F': d = cic === 76 || h(92) || h(32) ? 'passo ' + it(v) + ' mm' : h(84) ? min ? 'avanzamento ' + it(v) + ' mm/min: passo × giri' : 'avanzamento: è il passo, ' + it(v) + ' mm' : 'avanzamento ' + it(v) + (min ? ' mm/min' : ' mm/giro'); break;
        case 'X': d = h(4) ? it(v) + ' secondi' : cic === 76 || h(92) ? 'diametro di fondo ' + it(v) : 'diametro ' + it(v); break;
        case 'Z': d = v === 0 ? 'sulla faccia del pezzo' : v < 0 ? it(-v) + ' mm dentro, verso il mandrino' : it(v) + ' mm fuori dal pezzo'; break;
        case 'U': d = h(4) ? it(v) + ' secondi' : cic === 71 && !PQ ? it(v) + ' mm di profondità per passata (sul raggio)' : cic === 73 && !PQ ? it(v) + ' mm da togliere in X (sul raggio)' : cic >= 71 && cic <= 73 ? 'sovrametallo ' + it(v) + ' sul diametro' : 'X ' + (v < 0 ? 'scende' : 'sale') + ' di ' + it(Math.abs(v)) + ' (diametro)'; break;
        case 'W': d = cic === 72 && !PQ ? it(v) + ' mm di profondità per passata' : cic === 73 && !PQ ? it(v) + ' mm da togliere in Z' : cic >= 71 && cic <= 73 ? 'sovrametallo ' + it(v) + ' sulla faccia' : 'Z si sposta di ' + it(v) + (v < 0 ? ', verso il mandrino' : ', verso di te'); break;
        case 'R': d = cic === 71 || cic === 72 || cic === 74 || cic === 75 ? 'stacco ' + it(v) + ' mm' : cic === 73 ? it(v) + ' passate' : cic === 76 ? (ha('X') || ha('U') ? 'conicità: differenza di raggio fra inizio e fine ' + it(v) : 'ultima passata di ' + it(v) + ' mm') : h(83) || h(84) || h(85) ? 'distanza di avvicinamento ' + it(v) : h(90) || h(92) || h(94) || h(76) ? 'conicità: differenza di raggio fra inizio e fine ' + it(v) : 'raggio ' + it(v) + ' mm'; break;
        case 'I': d = 'centro dell\'arco: ' + it(v) + ' in X, sul raggio'; break;
        case 'K': d = 'centro dell\'arco: ' + it(v) + ' in Z'; break;
        case 'P': if (h(4)) d = it(v / 1000) + ' secondi'; else if (M.includes(98)) d = 'programma da chiamare: O' + v; else if (M.includes(99)) d = 'torna alla riga N' + v; else if (cic >= 70 && cic <= 73) d = 'il profilo comincia a N' + v; else if (cic === 75 || cic === 74) d = 'ogni colpo ' + it(v / 1000) + ' mm'; else if (cic === 76) { if (ha('X') || ha('U')) d = 'altezza del filetto ' + it(v / 1000) + ' mm'; else { const z = String(v).padStart(6, '0'); d = +z.slice(0, 2) + ' passate di finitura, uscita ' + it(+z.slice(2, 4) / 10) + ' passi, angolo ' + (+z.slice(4)) + '°'; } } break;
        case 'Q': if (cic >= 70 && cic <= 73) d = 'il profilo finisce a N' + v; else if (cic === 76) d = ha('X') || ha('U') ? 'prima passata ' + it(v / 1000) + ' mm' : 'passata minima ' + it(v / 1000) + ' mm'; else d = 'ogni colpo ' + it(v / 1000) + ' mm'; break;
        case 'L': d = v + ' volte'; break;
        case ',C': d = 'smusso automatico ' + it(v) + '×45°'; break;
        case ',R': d = 'raccordo automatico R' + it(v); break;
        default: d = 'valore ' + q.l;
      }
      if (!d) d = 'valore ' + it(v);
      if ('XZUW'.includes(q.l) && !q.punto && v && !h(4)) { d += ' (manca il punto!)'; err = true; }
      r.push({ s: t, d, err });
    }
    if (com) r.push({ s: '( )', d: 'commento: la macchina non lo legge' });
    return r;
  };

  /* ---------- inserti ---------- */
  L.INSERTI = {
    forma: { C: ['Rombo 80°', 'Sgrossatura e spallamenti a 90°: il più usato'], D: ['Rombo 55°', 'Profili e finitura'], V: ['Rombo 35°', 'Finitura di profili stretti, delicato'], W: ['Trigono 80°', 'Come il C ma con sei taglienti'], T: ['Triangolo 60°', 'Tre spigoli per lato, uso generale'], S: ['Quadrato 90°', 'Robusto, per sfacciare e smussare'], R: ['Tondo', 'Il più robusto, per materiali difficili'] },
    spoglia: { N: '0°, negativo: due facce utili', C: '7°, positivo: taglio leggero', P: '11°, positivo: per interni', B: '5°, positivo', E: '20°, molto positivo' },
    toll: { M: 'Media: il normale', G: 'Stretta: rettificato', U: 'Larga' },
    tipo: { G: 'Foro e rompitruciolo su due facce', M: 'Foro e rompitruciolo su una faccia', A: 'Foro, senza rompitruciolo', T: 'Foro svasato per vite, una faccia', W: 'Foro svasato per vite, senza rompitruciolo' }
  };
  L.leggiInserto = function (t) {
    const m = /^([CDVWTSR])([NCPBE])([MGU])([GMATW])\s*(\d{2})\s*([\dT]\d)\s*(\d{2})/i.exec(String(t).trim()); if (!m) return null;
    const I = L.INSERTI, sp = { '02': 2.38, '03': 3.18, T3: 3.97, '04': 4.76, '05': 5.56, '06': 6.35, '07': 7.94, '09': 9.52 }, F = m[1].toUpperCase();
    return [[F, I.forma[F][0], I.forma[F][1]], [m[2].toUpperCase(), 'Spoglia', I.spoglia[m[2].toUpperCase()]], [m[3].toUpperCase(), 'Tolleranza', I.toll[m[3].toUpperCase()]], [m[4].toUpperCase(), 'Fissaggio', I.tipo[m[4].toUpperCase()]], [m[5], 'Lunghezza tagliente', 'circa ' + +m[5] + ' mm'], [m[6].toUpperCase(), 'Spessore', it(sp[m[6].toUpperCase()] || +m[6]) + ' mm'], [m[7], 'Raggio di punta', it(+m[7] / 10) + ' mm']];
  };
  L.USURE = [
    ['Usura sul fianco', 'Normale: il tagliente si consuma piano.', 'Se è troppo rapida: abbassa Vc, o usa un grado più duro.'],
    ['Craterizzazione', 'Una buca sulla faccia, dove striscia il truciolo.', 'Abbassa Vc e F, più refrigerante, inserto più positivo.'],
    ['Tagliente di riporto', 'Materiale incollato sulla punta. Superficie strappata.', 'Alza Vc, usa refrigerante e un inserto più affilato.'],
    ['Scheggiatura', 'Piccole rotture del tagliente.', 'Controlla vibrazioni e sporgenza; grado più tenace; F più bassa in entrata.'],
    ['Deformazione', 'La punta si schiaccia per il calore.', 'Abbassa Vc e F, grado più duro.'],
    ['Rottura', 'L\'inserto si spacca.', 'Passata o F troppo alte: riduci, usa inserto più robusto e raggio più grande.'],
    ['Intaglio', 'Una tacca alla profondità di passata.', 'Cambia la profondità fra una passata e l\'altra, inserto con meno angolo di attacco.']
  ];
  L.RIMEDI = [
    ['Vibrazioni e fischio', ['Accorcia la sporgenza dell\'utensile e del pezzo', 'Abbassa i giri del 20 %', 'Raggio di punta più piccolo', 'Aumenta F: troppo piano fa vibrare', 'Usa la contropunta se L è più di 3 volte il diametro']],
    ['Truciolo lungo', ['Aumenta F', 'Aumenta la profondità di passata', 'Rompitruciolo adatto alla finitura o alla sgrossatura', 'Dirigi bene il refrigerante']],
    ['Superficie brutta', ['Riduci F o aumenta il raggio di punta', 'Alza Vc', 'Inserto nuovo', 'Controlla la compensazione e l\'altezza di centro']],
    ['Testimone al centro', ['Sfaccia fino a X-1.6 (il doppio del raggio di punta)', 'Controlla l\'altezza dell\'utensile: deve essere al centro']],
    ['Diametro conico', ['Il pezzo flette: contropunta o passata di finitura più leggera', 'Controlla l\'allineamento della contropunta', 'Pezzo corto: controlla le ganasce']],
    ['Diametro che cambia nella serie', ['Usura: correggi il correttore di pochi centesimi', 'Macchina fredda: riscaldala 15 minuti', 'Pulisci ganasce e battuta']],
    ['Bava', ['Inserto più affilato', 'Aggiungi uno smusso prima della fine', 'Cambia verso di uscita']]
  ];
  L.GLOSSARIO = [
    ['Autocentrante', 'Il mandrino a tre ganasce che stringe il pezzo e lo tiene al centro.'], ['Avanzamento', 'Quanto si muove l\'utensile a ogni giro (mm/giro): la F.'], ['Azzeramento', 'Dire alla macchina dove sta il pezzo e dove finisce ogni utensile.'], ['Bareno', 'Utensile lungo per lavorare dentro un foro.'], ['Blocco singolo', 'La macchina esegue una riga alla volta. Si usa sempre per il primo pezzo.'], ['Compensazione', 'G41 e G42: la macchina tiene conto del raggio di punta.'], ['Contropunta', 'Sostiene l\'altra estremità dei pezzi lunghi.'], ['Correttore', 'Le misure di ogni utensile salvate in macchina.'], ['DRO', 'Il quadro con le quote degli assi.'], ['Ganasce tenere', 'Ganasce che si torniscono su misura, per stringere senza segnare e in centro.'], ['Gola di scarico', 'Cava dove finisce il filetto: l\'utensile esce senza urtare.'], ['Inserto', 'La placchetta di metallo duro che taglia.'], ['MDI', 'Modo per scrivere ed eseguire una riga subito, senza programma.'], ['Modale', 'Un codice che resta attivo finché non ne arriva un altro dello stesso gruppo.'], ['Override', 'La manopola che rallenta o accelera avanzamento, rapido e giri.'], ['Passata', 'Ogni volta che l\'utensile toglie materiale.'], ['Passo', 'La distanza fra due creste del filetto.'], ['Quota incrementale', 'Uno spostamento dal punto dove sei: U e W.'], ['Raggio di punta', 'L\'arrotondamento dell\'inserto: 0,4, 0,8 o 1,2 mm.'], ['Rugosità Ra', 'Quanto è ruvida la superficie, in millesimi di millimetro (µm).'], ['Sfacciatura', 'Lavorare la faccia del pezzo verso il centro.'], ['Sovrametallo', 'Il materiale lasciato per la finitura.'], ['Spallamento', 'Il gradino fra due diametri.'], ['Testimone', 'Il codolino che resta al centro della faccia se non si passa oltre X0.'], ['Torretta', 'Il disco che porta gli utensili e li cambia.'], ['Troncatura', 'Staccare il pezzo dalla barra.'], ['Usura', 'La correzione fine del correttore, in centesimi.'], ['Velocità di taglio', 'La velocità con cui il materiale passa sull\'utensile, in m/min: Vc.'], ['Zero macchina', 'Il punto fisso della macchina, dato dal costruttore.'], ['Zero pezzo', 'L\'origine delle quote del programma: di solito al centro della faccia.']
  ];
  // semiangolo in gradi dal rapporto di conicita
  L.MORSE = [['CM0', 9.045, 19.212], ['CM1', 12.065, 20.047], ['CM2', 17.780, 20.020], ['CM3', 23.825, 19.922], ['CM4', 31.267, 19.254], ['CM5', 44.399, 19.002], ['CM6', 63.348, 19.180]].map(([n, d, k]) => ({ nome: n, d, k, ang: Math.atan(1 / k / 2) * 180 / Math.PI }));
  // materiali: Vc sgrossatura, Vc finitura (inserto rivestito), kc, densita
  L.MATERIALI = [
    ['acciaio', 'Acciaio dolce (S235, C15)', 'P', 220, 280, 1900, 7.85], ['acciaio', 'Acciaio C45', 'P', 180, 240, 2100, 7.85], ['legato', 'Bonificato (42CrMo4)', 'P', 140, 190, 2400, 7.85], ['acciaio', 'Automatico (11SMnPb37)', 'P', 260, 330, 1600, 7.85],
    ['inox', 'Inox 304', 'M', 130, 170, 2300, 7.9], ['inox', 'Inox 316', 'M', 110, 150, 2400, 7.98], ['ghisa', 'Ghisa grigia', 'K', 150, 200, 1200, 7.2], ['ghisa', 'Ghisa sferoidale', 'K', 130, 170, 1600, 7.1],
    ['alluminio', 'Alluminio 6082', 'N', 400, 600, 700, 2.7], ['ottone', 'Ottone CuZn39Pb3', 'N', 250, 350, 750, 8.47], ['ottone', 'Bronzo', 'N', 160, 220, 1000, 8.8], ['inox', 'Titanio Ti6Al4V', 'S', 45, 60, 1700, 4.43], ['ottone', 'Plastica (POM)', 'N', 250, 400, 200, 1.41]
  ];
  // calcoli
  L.calc = {
    giri: (vc, d) => 1000 * vc / Math.PI / d, vc: (n, d) => Math.PI * d * n / 1000, vf: (n, f) => n * f,
    rz: (f, r) => f * f / (8 * r) * 1000, ra: (f, r) => f * f / (18 * Math.sqrt(3) * r) * 1000,   // Ra teorico = f²/(18√3 r)
    fDaRa: (ra, r) => Math.sqrt(ra / 1000 * 18 * Math.sqrt(3) * r), potenza: (vc, ap, f, kc) => vc * ap * f * kc / 60000 / 0.8,
    cono: (D, d, l) => Math.atan((D - d) / 2 / l) * 180 / Math.PI, peso: (d, l, rho, di) => Math.PI / 4 * (d * d - (di || 0) * (di || 0)) * l * rho / 1e6,
    raggioSmusso: (r, ang) => r * (1 - Math.tan(ang * Math.PI / 360))
  };
  if (nodo) module.exports = L;
})(typeof window !== 'undefined' ? window : globalThis);
