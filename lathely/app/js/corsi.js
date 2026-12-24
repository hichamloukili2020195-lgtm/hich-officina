// Lathely - il corso: moduli, lezioni, schede.
// Schede: testo {t,h,p,fig} | prova {t:'prova',h,p,cod,g} | quiz {t:'quiz',d,cod,o:[giusta, sbagliate..],s}
//         numero {t:'numero',d,sol,u,s,toll,cal|mic (misura da leggere sullo strumento)} | tocca {t:'tocca',d,x,z,s} | scrivi {t:'scrivi',d,sol,s} | ordina {t:'ordina',d,r,s} | vai {t:'vai',h,p,a,b}
(function (radice) {
  'use strict';
  const nodo = typeof module !== 'undefined' && module.exports;
  const L = nodo ? require('./dati.js') : radice.L;
  const T = (h, p, fig) => ({ t: 'testo', h, p, fig }), P = (h, p, cod, g, u) => ({ t: 'prova', h, p, cod, g: Object.assign({ d: 50, sovr: 1, sporg: 60 }, g), u }), Q = (d, o, s, cod) => ({ t: 'quiz', d, o, s, cod }), C = (d, x, z, s) => ({ t: 'tocca', d, x, z, s }), W = (d, sol, s) => ({ t: 'scrivi', d, sol: [].concat(sol), s }), O = (d, r, s) => ({ t: 'ordina', d, r, s }), V = (h, p, a, b) => ({ t: 'vai', h, p, a, b }), Nu = (d, sol, u, s, o) => Object.assign({ t: 'numero', d, sol, u, s }, o);

  L.CORSO = [
    { id: 'm1', nome: 'La macchina', sotto: 'Parti, assi e sicurezza', lez: [
      { id: 'l1', nome: 'Com\'è fatto un tornio CNC', c: [
        T('Il pezzo gira, l\'utensile si muove', 'Sul tornio il <b>mandrino</b> fa girare il pezzo. L\'utensile sta sulla <b>torretta</b> e si muove su due assi. Dove tocca, toglie materiale.', 'tornio'),
        T('Le parti da conoscere', '<b>Autocentrante</b>: le ganasce che stringono il pezzo.<br><b>Torretta</b>: porta gli utensili e li cambia da sola.<br><b>Contropunta</b>: sostiene i pezzi lunghi.<br><b>Pannello</b>: da qui programmi e comandi la macchina.', 'tornio'),
        Q('Che cosa gira durante la tornitura?', ['Il pezzo', 'L\'utensile', 'La torretta', 'La contropunta'], 'Il pezzo gira nel mandrino. Sulla fresatrice è il contrario: gira l\'utensile.'),
        Q('Un pezzo è lungo 200 mm e ha diametro 25. Che cosa serve?', ['La contropunta', 'Più refrigerante', 'Ganasce più strette', 'Niente'], 'Quando la sporgenza supera circa 3 volte il diametro il pezzo flette: ci vuole la contropunta.')
      ] },
      { id: 'l2', nome: 'I due assi: X e Z', c: [
        T('Z è l\'asse del pezzo', '<b>Z</b> corre lungo il pezzo. <b>Z−</b> va verso il mandrino, <b>Z+</b> se ne allontana.<br><b>X</b> è la distanza dal centro. <b>X+</b> si allontana dal pezzo, <b>X−</b> va verso il centro.', 'assi'),
        Q('L\'utensile deve andare verso il mandrino. Quale direzione è?', ['Z−', 'Z+', 'X−', 'X+'], 'Verso il mandrino è sempre Z meno. Se sbagli il segno, urti.'),
        Q('Vuoi allontanarti in sicurezza dal pezzo. Quale asse muovi per primo?', ['X+, poi Z+', 'Z−, poi X+', 'X−, poi Z+', 'È uguale'], 'Prima esci dal diametro (X+), poi ti allontani dalla faccia (Z+). Nei fori è il contrario: prima Z+, poi X.'),
        T('Se la torretta sta sotto o davanti', 'Su alcuni torni l\'utensile sta dalla parte dell\'operatore. I programmi restano uguali: X+ è sempre <b>via dal centro</b>, e anche G02, G03, G41 e G42 non cambiano. Cambia solo da che parte guardi.', 'assi')
      ] },
      { id: 'l3', nome: 'Sicurezza prima di tutto', c: [
        T('Le regole che salvano le mani', '<b>1.</b> Mai aprire la porta col mandrino in moto.<br><b>2.</b> Mai lasciare la chiave nell\'autocentrante.<br><b>3.</b> Niente guanti, maniche larghe o anelli vicino a ciò che gira.<br><b>4.</b> I trucioli si tolgono con il gancio, mai con le mani.<br><b>5.</b> Occhiali sempre.', 'sicurezza'),
        T('Il fungo rosso', 'L\'<b>emergenza</b> ferma tutto subito. Prima di premere CYCLE START, sappi dov\'è e tieni la mano vicina al <b>FEED HOLD</b>.', 'sicurezza'),
        Q('Il truciolo si è avvolto attorno al pezzo. Che cosa fai?', ['Fermo il mandrino e uso il gancio', 'Lo tiro via con la mano guantata', 'Soffio con l\'aria mentre gira', 'Aumento i giri'], 'Il truciolo taglia come un rasoio e può trascinare la mano. Prima si ferma, poi si usa il gancio.'),
        Q('A cosa serve G50 S2500?', ['A limitare i giri del mandrino', 'A fare 50 giri', 'A fermare la macchina', 'A cambiare utensile'], 'Un pezzo pesante o preso corto può volare via se gira troppo veloce. Il limite si mette sempre.')
      ] }
    ] },
    { id: 'm2', nome: 'Le coordinate', sotto: 'Zero pezzo, diametri, incrementali', lez: [
      { id: 'l4', nome: 'Lo zero pezzo', c: [
        T('Da dove si misura', 'Tutte le quote partono da un punto: lo <b>zero pezzo</b>. Di solito sta al centro della faccia: <b>X0 Z0</b>.<br>Il pezzo sta tutto dalla parte di <b>Z−</b>.', 'zero'),
        C('Tocca lo zero pezzo: X0 Z0', 0, 0, 'Centro della faccia: X0 perché è sull\'asse, Z0 perché è sulla faccia.'),
        C('Tocca il punto X30 Z0', 30, 0, 'Sulla faccia, a diametro 30.'),
        Q('Un gradino è a 25 mm dalla faccia. Quale Z scrivi?', ['Z-25.', 'Z25.', 'X-25.', 'W25.'], 'Dentro il pezzo, verso il mandrino, la Z è negativa.')
      ] },
      { id: 'l5', nome: 'X è il diametro', c: [
        T('Leggi il disegno e scrivi', 'Sul tornio la X si programma in <b>diametro</b>. Se il disegno dice Ø40, scrivi <b>X40.</b> Non serve dividere per due.', 'diametro'),
        T('Attento ai conti', 'Passando da X50. a X46. il diametro cala di 4 mm, ma l\'utensile taglia <b>2 mm per lato</b>: è la profondità di passata.', 'passata'),
        C('Tocca il punto X40 Z-20', 40, -20, 'Diametro 40, a 20 mm dalla faccia.'),
        C('Tocca il punto X20 Z-35', 20, -35, 'Più vicino al centro e più vicino al mandrino.'),
        Q('Passi da X60. a X54. Quanto è profonda la passata?', ['3 mm', '6 mm', '54 mm', '1,5 mm'], '(60 − 54) ÷ 2 = 3 mm sul raggio.')
      ] },
      { id: 'l6', nome: 'Assolute e incrementali', c: [
        T('X e Z: dove andare', 'Con <b>X</b> e <b>Z</b> scrivi il punto di arrivo misurato dallo zero.<br>Con <b>U</b> e <b>W</b> scrivi di quanto spostarti da dove sei. U è in diametro.', 'incr'),
        Q('Sei a X40. Z-10. e scrivi G01 W-15. Dove arrivi?', ['X40. Z-25.', 'X40. Z-15.', 'X25. Z-10.', 'X40. Z5.'], 'W si somma: −10 − 15 = −25. La X non cambia.'),
        Q('Sei a X30. Quale riga allarga di 2 mm per lato?', ['G01 U4.', 'G01 U2.', 'G01 X2.', 'G01 W4.'], 'U è in diametro: 2 mm per lato sono 4 in diametro.'),
        W('Sei a X50. Z2. Vai in rapido a X50. Z-30. usando l\'incrementale.', ['G00 W-32.', 'G0 W-32.'], 'Da Z2 a Z−30 sono 32 mm: W-32.')
      ] },
      { id: 'l7', nome: 'Il punto decimale', c: [
        T('X50 oppure X50. ?', 'Su molte macchine un numero <b>senza punto</b> è in millesimi: X50 diventa 0,050 mm. L\'utensile va dritto al centro del pezzo.<br>La regola: <b>scrivi sempre il punto</b>.', 'punto'),
        Q('Quale riga è scritta bene?', ['G00 X52. Z2.', 'G00 X52 Z2', 'G00 X52, Z2,', 'G00 52X 2Z'], 'La lettera, poi il numero con il punto. La virgola non è valida.'),
        Q('E i valori P e Q dei cicli G74, G75 e G76?', ['In micron, senza punto', 'In millimetri, con il punto', 'In pollici', 'In gradi'], 'Eccezione importante: P2000 vuol dire 2 mm.')
      ] }
    ] },
    { id: 'm12', nome: 'Leggere il disegno', sotto: 'Quote, tolleranze, simboli', lez: [
      { id: 'l36', nome: 'Viste e quote', c: [
        T('Di solito basta una vista', 'Un pezzo tornito è rotondo: il segno <b>Ø</b> lo dice già. La linea a tratto e punto è l\'<b>asse</b>.<br>La parte rigata è in <b>sezione</b>: il pezzo è come tagliato, e si vede l\'interno.', 'vista'),
        T('Da dove parte la quota', 'Se le lunghezze partono tutte dalla faccia, sono già le tue Z.<br>Se sono <b>in catena</b>, una dopo l\'altra, vanno sommate: 20 + 12 = <b>Z-32.</b>', 'quotecat'),
        Nu('Dalla faccia ci sono tre tratti in catena: 18, 12 e 25 mm. A quale Z finisce il terzo?', -55, 'Z', '18 + 12 + 25 = 55, col segno meno perché si va verso il mandrino.'),
        Q('Sul disegno c\'è scritto 2×45°. Che cosa vuol dire?', ['Smusso: 2 mm in Z e 2 mm per lato in X', 'Due smussi da 45 mm', 'Cono lungo 45 mm', 'Raggio 2'], 'Con lo smusso 2×45° il diametro sulla faccia è 4 mm più piccolo.'),
        Q('Dentro uno spallamento trovi R2. Che cosa è?', ['Un raccordo di raggio 2 mm', 'La rugosità', 'Una ripetizione', 'Un foro da 2'], 'Nell\'angolo interno si fa con G02, oppure con ,R2.')
      ] },
      { id: 'l37', nome: 'Le tolleranze', c: [
        T('Nessun pezzo è perfetto', '<b>Ø30 ±0,05</b>: il pezzo è buono da 29,95 a 30,05. La tolleranza dice quanto puoi sbagliare.', 'toll'),
        T('Lettera e numero', '<b>Maiuscola</b>: foro (H7). <b>Minuscola</b>: albero (g6).<br>La lettera dice <b>dove</b> sta la fascia, il numero quanto è <b>larga</b>: più è piccolo, più la quota è stretta.', 'lettere'),
        T('Mira al centro', 'Ø40 con <b>0 / −0,05</b>: se programmi X40. basta un centesimo per fare uno scarto.<br>Programma il centro della fascia: <b>X39.975</b>.', 'centrotoll'),
        Nu('Ø25 con −0,02 / −0,06. Quale diametro programmi?', 24.96, 'X', 'Massimo 24,98, minimo 24,94: il centro è 24,96.', { toll: 0.0005 }),
        Q('Foro Ø30 H7: da 30,000 a 30,021. Misuri 30,030. Che cosa hai?', ['Uno scarto: il foro è troppo grande', 'Un pezzo buono', 'Un pezzo da ripassare', 'Un errore di Z'], 'Un foro piccolo si può ancora allargare. Uno grande no: per questo ci si avvicina poco per volta.'),
        V('Calcola le tolleranze', 'Scrivi il diametro e scegli la lettera: hai massimo, minimo e quota da programmare.', '#strumenti/tolleranze', 'Apri la tabella')
      ] },
      { id: 'l38', nome: 'Rugosità e riquadri', c: [
        T('Quanto liscio, quanto dritto', 'Il segno a <b>V</b> con <b>Ra</b> dice quanto deve essere liscia la superficie.<br>Il <b>riquadro</b> dice quanto deve essere precisa la forma, rispetto a una superficie di riferimento (A).', 'simboli'),
        Q('Quale superficie è più liscia?', ['Ra 0,8', 'Ra 1,6', 'Ra 3,2', 'Ra 6,3'], 'Il numero più piccolo. Con Ra 0,8 servono F bassa, inserto buono e Vc giusta.'),
        Q('Oscillazione 0,02 rispetto ad A: come la ottieni più facilmente?', ['Finendo i due diametri nella stessa presa', 'Girando il pezzo fra i due', 'Con una F più alta', 'Con più refrigerante'], 'Se il pezzo non esce dalle ganasce, i due diametri girano sullo stesso centro.'),
        Q('Il disegno chiede Ra 1,6 e hai raggio di punta 0,8. Quale F scegli per finire?', ['F0.12', 'F0.35', 'F0.5', 'F0.02'], 'F0.12 dà circa 0,6 µm in teoria: in pratica si sta sotto 1,6. Con F0.35 si arriva a circa 5.')
      ] }
    ] },
    { id: 'm3', nome: 'Il primo programma', sotto: 'G00, G01, F, S, T, M', lez: [
      { id: 'l8', nome: 'Rapido e lavoro', c: [
        T('Due movimenti, due velocità', '<b>G00</b> corre alla massima velocità: solo in aria.<br><b>G01</b> avanza alla velocità <b>F</b>: è lui che taglia.<br>F0.2 vuol dire 0,2 mm a ogni giro del pezzo.', 'g0g1'),
        P('Guarda la differenza', 'Tratteggiato: rapido. Pieno: lavoro. L\'utensile si ferma a 2 mm dal pezzo, poi comincia a tagliare.', 'T0101\nG97 S1000 M03\nG00 X46. Z2.\nG01 Z-30. F0.2\nX52.\nG00 Z2.'),
        Q('L\'utensile è a X46. Z2. Quale riga tornisce fino a 30 mm?', ['G01 Z-30. F0.2', 'G00 Z-30.', 'G01 Z30. F0.2', 'G01 X-30. F0.2'], 'Lavoro (G01), verso il mandrino (Z meno), con avanzamento.'),
        W('Avvicinati in rapido a diametro 52, a 2 mm dalla faccia.', ['G00 X52. Z2.', 'G0 X52. Z2.'], 'G00 perché siamo in aria.')
      ] },
      { id: 'l9', nome: 'Utensile, giri, refrigerante', c: [
        T('Prima di tagliare', '<b>T0101</b>: utensile 1 con correttore 1.<br><b>G97 S1000 M03</b>: 1000 giri fissi, mandrino avanti.<br><b>M08</b>: acqua aperta. <b>M09</b>: chiusa.<br><b>M05</b>: mandrino fermo.', 'tsm'),
        Q('Che cosa vuol dire T0303?', ['Utensile 3 con correttore 3', 'Utensile 33', 'Trentesimo utensile', '3 utensili'], 'Prime due cifre: posto in torretta. Ultime due: le sue misure.'),
        Q('Quale riga manca?', ['G97 S1200 M03', 'M08', 'G28 U0 W0', 'M30'], 'Senza mandrino in moto l\'inserto si spacca al primo contatto.', 'T0101\n____________\nG00 X46. Z2.\nG01 Z-30. F0.2'),
        O('Metti in ordine l\'inizio del programma', ['O0001', 'G21 G40 G99', 'T0101', 'G97 S1000 M03', 'G00 X52. Z2. M08'], 'Nome, impostazioni, utensile, mandrino, avvicinamento.')
      ] },
      { id: 'l10', nome: 'Sfacciare e tornire', c: [
        T('Prima la faccia', 'La <b>sfacciatura</b> crea lo Z0. Si parte fuori dal pezzo e si va <b>oltre il centro</b>: con raggio di punta 0,8 si arriva a <b>X-1.6</b>. Fermandosi a X0 resta un testimone.', 'faccia'),
        P('Sfaccia e cilindra', 'Una faccia, poi un diametro. Tocca una riga per vedere cosa fa.', 'O0001\nG21 G40 G99\nT0101\nG97 S1000 M03\nG00 X52. Z0. M08\nG01 X-1.6 F0.15\nG00 X46. Z2.\nG01 Z-30. F0.2\nX52.\nG00 X200. Z100.\nM30'),
        W('Sei a X52. Z0. Sfaccia fino a oltre il centro (raggio 0,8) con F0.15', ['G01 X-1.6 F0.15', 'G1 X-1.6 F0.15'], 'Il doppio del raggio di punta, col segno meno.'),
        Q('Come si chiude un programma?', ['G00 X200. Z100. e M30', 'M30 vicino al pezzo', 'M05 e basta', 'G01 Z-100.'], 'Prima ci si allontana, poi M30 ferma tutto e torna all\'inizio.'),
        V('Tocca a te', 'Programma il tuo primo pezzo: un perno liscio. Il collaudo ti dice subito se le quote sono giuste.', '#editor/s1', 'Apri la sfida')
      ] }
    ] },
    { id: 'm4', nome: 'Velocità e giri', sotto: 'Vc, G96, avanzamento, rugosità', lez: [
      { id: 'l11', nome: 'La velocità di taglio', c: [
        T('Conta la velocità, non i giri', 'La <b>Vc</b> è la velocità con cui il materiale passa sull\'utensile, in metri al minuto. Dipende dal materiale.<br><b>n = 1000 × Vc ÷ (3,14 × D)</b><br>Diametro piccolo: più giri. Diametro grande: meno giri.', 'vc'),
        Q('Acciaio, Vc 180 m/min, diametro 50. Quanti giri?', ['circa 1150', 'circa 180', 'circa 3600', 'circa 570'], '1000 × 180 ÷ (3,14 × 50) = 1146.'),
        Q('Stessa Vc, diametro 25. I giri...', ['raddoppiano', 'si dimezzano', 'restano uguali', 'vanno a zero'], 'Metà diametro, doppio dei giri.'),
        V('Prova il calcolatore', 'Cambia materiale e diametro: i giri si aggiornano subito.', '#strumenti/giri', 'Apri il calcolatore')
      ] },
      { id: 'l12', nome: 'G96 e G97', c: [
        T('Lascia fare alla macchina', 'Con <b>G96 S180</b> la macchina tiene 180 m/min e cambia i giri da sola mentre il diametro cambia.<br>Con <b>G97 S1000</b> i giri restano fissi: per <b>fori</b> e <b>filetti</b>.', 'g96'),
        T('Sempre con G50', 'Verso il centro i giri tenderebbero all\'infinito. <b>G50 S2500</b> mette il tetto. Si scrive <b>prima</b> di G96.', 'g96'),
        O('Metti in ordine', ['T0101', 'G50 S2500', 'G96 S180 M03', 'G00 X52. Z0.', 'G01 X-1.6 F0.15'], 'Utensile, limite, velocità costante, avvicinamento, taglio.'),
        Q('Devi forare al centro. Quale usi?', ['G97 S900 M03', 'G96 S25 M03', 'G50 S900', 'G98 S900'], 'La punta è a X0: con G96 la macchina andrebbe al massimo dei giri.')
      ] },
      { id: 'l13', nome: 'Avanzamento e rugosità', c: [
        T('F decide la superficie', 'L\'inserto lascia un piccolo solco a ogni giro. <b>F più bassa</b> o <b>raggio più grande</b>: superficie più liscia.<br>Sgrossatura: F0.2 – 0.35. Finitura: F0.08 – 0.15.', 'rugosita'),
        Q('Vuoi una superficie più liscia. Che cosa fai?', ['Abbasso F', 'Alzo F', 'Uso un raggio di punta più piccolo', 'Spengo l\'acqua'], 'Con F a metà, la rugosità teorica diventa un quarto.'),
        Q('Perché non usare una F bassissima?', ['L\'inserto struscia, vibra e si consuma', 'Il pezzo si raffredda', 'La macchina va in allarme', 'Si allarga il diametro'], 'Sotto un certo spessore il truciolo non si forma: l\'inserto schiaccia il materiale, si scalda e vibra. Vale anche per passate troppo sottili.')
      ] }
    ] },
    { id: 'm5', nome: 'Gli utensili', sotto: 'Inserti, correttori, G41 e G42', lez: [
      { id: 'l14', nome: 'Leggere un inserto', c: [
        T('CNMG 12 04 08', 'Ogni lettera ha un significato.<br><b>C</b>: rombo da 80°. <b>N</b>: spoglia zero, due facce. <b>M</b>: tolleranza. <b>G</b>: rompitruciolo su due facce.<br><b>12</b> lunghezza, <b>04</b> spessore, <b>08</b> raggio 0,8 mm.', 'inserto'),
        Q('Quale inserto entra meglio nei profili stretti?', ['V, 35°', 'C, 80°', 'S, 90°', 'R, tondo'], 'Più l\'angolo è piccolo, più l\'inserto entra. Ma è anche più delicato.'),
        Q('Che raggio ha un inserto che finisce con 04?', ['0,4 mm', '4 mm', '0,04 mm', '40 mm'], 'Le ultime due cifre sono i decimi di millimetro.'),
        V('Leggi il tuo inserto', 'Scrivi la sigla della scatola e guarda cosa vuol dire.', '#strumenti/inserti', 'Apri la tabella')
      ] },
      { id: 'l15', nome: 'Il raggio di punta sbaglia i coni', c: [
        T('La punta non è a punta', 'L\'inserto è arrotondato. Sui cilindri e sulle facce non si nota. Su <b>coni, smussi e raggi</b> resta materiale in più, perché il punto che taglia si sposta.', 'nose'),
        T('G42 fuori, G41 dentro', '<b>G42</b>: utensile a destra del profilo. Esterno, verso il mandrino.<br><b>G41</b>: utensile a sinistra. Interno, verso il mandrino.<br><b>G40</b>: spegne. Si accende in rapido, prima di toccare il pezzo.', 'g42'),
        Q('Finitura esterna verso il mandrino: quale usi?', ['G42', 'G41', 'G40', 'G43'], 'Guarda nel verso di avanzamento: l\'utensile sta a destra del profilo.'),
        Q('Senza compensazione, uno smusso 2×45° esce...', ['più piccolo', 'più grande', 'giusto', 'rotondo'], 'Con raggio 0,8 mancano quasi 5 decimi sullo smusso.'),
        P('Con G42 lo smusso è giusto', 'Togli G42 nell\'editor e rifai il collaudo: vedrai la differenza.', 'T0202\nG97 S1500 M03\nG00 X32. Z2.\nG00 G42 X26.\nG01 Z0. F0.1\nX30. Z-2.\nZ-25.\nX36.\nG40 G00 X60. Z20.', { d: 31, sovr: 0 })
      ] },
      { id: 'l16', nome: 'Correttori e usura', c: [
        T('Ogni utensile ha le sue misure', 'La macchina deve sapere dove finisce ogni punta. Queste misure stanno nella pagina <b>OFFSET</b>: X e Z per ogni utensile.<br>Accanto c\'è l\'<b>usura</b> (WEAR), per i centesimi.', 'correttore'),
        T('Il pezzo è grande di 0,04', 'Misuri Ø30,04 e vuoi Ø30,00. Scrivi <b>−0.04</b> nell\'usura X. Il prossimo pezzo è giusto.<br>La regola: <b>quota voluta − quota misurata</b>.', 'correttore'),
        Q('Volevi Ø40,00 e misuri Ø39,94. Che cosa scrivi nell\'usura X?', ['+0.06', '−0.06', '+0.03', '−0.03'], '40,00 − 39,94 = +0,06. La X è in diametro.'),
        Q('Dopo un inserto nuovo che cosa controlli?', ['L\'usura e la quota del primo pezzo', 'Solo i giri', 'Niente', 'Il refrigerante'], 'L\'inserto nuovo non è consumato: di solito l\'usura torna a zero.'),
        V('Fallo sulla macchina', 'Correggi un diametro fuori quota dal pannello.', '#macchina/usura', 'Vai alla macchina')
      ] }
    ] },
    { id: 'm13', nome: 'Misurare', sotto: 'Calibro, micrometro, comparatore', lez: [
      { id: 'l39', nome: 'Il calibro', c: [
        Object.assign(T('Leggere il nonio', '<b>1.</b> I millimetri interi: l\'ultima tacca prima dello <b>zero</b> del nonio.<br><b>2.</b> La tacca del nonio che <b>coincide</b> con una sopra: sono i decimi e i mezzi decimi.<br><b>3.</b> Somma. Qui 24 + 0,35 = <b>24,35</b>.'), { cal: 24.35 }),
        Nu('Quanto misura?', 37.6, 'mm', 'Lo zero ha passato il 37. Coincide la tacca 6: sei decimi.', { cal: 37.6, toll: 0.026 }),
        Nu('E adesso?', 12.85, 'mm', '12 interi. Coincide la tacca fra 8 e 9: 0,85.', { cal: 12.85, toll: 0.026 }),
        Q('Puoi controllare una tolleranza di 0,02 con il calibro?', ['No, serve il micrometro', 'Sì, sempre', 'Sì, se è pulito', 'Solo sui fori'], 'Il calibro legge 0,05 e dipende da quanto stringi. Per i centesimi serve il micrometro.')
      ] },
      { id: 'l40', nome: 'Il micrometro', c: [
        Object.assign(T('Millimetri, mezzi, centesimi', '<b>Sopra</b> la linea i millimetri, <b>sotto</b> i mezzi millimetri, sul <b>tamburo</b> i centesimi.<br>Qui 12 + 0,5 + 0,28 = <b>12,78</b>.'), { mic: 12.78 }),
        Nu('Quanto misura?', 19.98, 'mm', '19, poi si vede il mezzo millimetro: 19,5. Il tamburo segna 48: 19,98.', { mic: 19.98, toll: 0.0101 }),
        Nu('E adesso?', 8.22, 'mm', '8 interi, il mezzo non si vede ancora. Il tamburo segna 22.', { mic: 8.22, toll: 0.0101 }),
        T('Frizione, zero, temperatura', 'Stringi solo con la <b>frizione</b>. Controlla lo <b>zero</b> a inizio turno, con le punte pulite.<br>Il pezzo caldo è più grande: un Ø50 di acciaio con 20 gradi in più cresce di circa <b>0,012 mm</b>.'),
        Q('Appena tornito e ancora caldo misura Ø50,01. Da freddo sarà...', ['più piccolo', 'più grande', 'uguale', 'ovale'], 'Raffreddandosi si ritira. Sulle tolleranze strette misura a temperatura ambiente.')
      ] },
      { id: 'l41', nome: 'Fori e centratura', c: [
        T('Passa e non passa', 'Per i fori di serie si usa il <b>tampone</b>: il lato P deve entrare, il lato NP no.<br>Per sapere la misura vera serve l\'<b>alesametro</b> o il micrometro per interni.', 'tampone'),
        Q('Nel foro entra anche il lato NP. Che cosa vuol dire?', ['Il foro è troppo grande', 'Il foro è giusto', 'Il foro è troppo piccolo', 'Il tampone è sporco'], 'Il lato NP è il limite massimo. Se entra, il pezzo è scarto.'),
        T('Il comparatore', 'Non dice quanto misura il pezzo: dice quanto <b>cambia</b>. Si appoggia al diametro e si gira il mandrino a mano.<br>Lo scarto totale è <b>il doppio</b> del fuori centro.', 'comparatore'),
        Nu('In un giro la lancetta passa da 0 a 0,10. Di quanto è fuori centro il pezzo?', 0.05, 'mm', 'Metà dello scarto totale: 0,10 ÷ 2 = 0,05.', { toll: 0.001 }),
        Q('Quando si misura un pezzo in macchina?', ['A mandrino fermo, con l\'utensile lontano', 'A bassi giri', 'Appena si apre l\'acqua', 'In FEED HOLD, col mandrino in moto'], 'FEED HOLD ferma gli assi, non il mandrino. Prima di avvicinare le mani il mandrino deve essere fermo.')
      ] }
    ] },
    { id: 'm6', nome: 'Profili', sotto: 'Coni, smussi e raggi', lez: [
      { id: 'l17', nome: 'Smussi e coni', c: [
        T('Due assi insieme', 'Scrivi X e Z nella stessa riga di <b>G01</b>: l\'utensile va in linea retta e fa un cono.<br>Smusso 2×45° su Ø30: parte da X26. Z0. e arriva a X30. Z-2.', 'smusso'),
        W('Sei a X26. Z0. Fai lo smusso 2×45° fino a Ø30 (F già attiva).', ['G01 X30. Z-2.', 'X30. Z-2.', 'G1 X30. Z-2.'], 'La X cresce di 4 (2 per lato), la Z scende di 2.'),
        Q('Un cono va da Ø20 a Ø30 in 20 mm. Che angolo ha per lato?', ['circa 14°', 'circa 27°', '45°', 'circa 5°'], '5 mm per lato in 20 mm: arcotangente di 0,25 = 14°.'),
        P('Un cono da Ø16 a Ø30', 'Una sola riga: G01 X30. Z-25.', 'T0202\nG97 S1500 M03\nG00 G42 X16. Z2.\nG01 Z0. F0.1\nX30. Z-25.\nZ-35.\nX44.\nG40 G00 X80. Z20.', { d: 32, sovr: 0 }),
        V('Sfida: smussi puliti', '', '#editor/s3', 'Apri la sfida')
      ] },
      { id: 'l18', nome: 'Raggi: G02 e G03', c: [
        T('Convesso o concavo', 'Andando verso il mandrino:<br><b>G03</b> arrotonda lo spigolo <b>esterno</b> (convesso).<br><b>G02</b> fa il raccordo <b>interno</b> (concavo).<br>Scrivi il punto di arrivo e il raggio R.', 'arco'),
        Q('Spigolo esterno arrotondato R3 su Ø30. Quale riga?', ['G03 X30. Z-3. R3.', 'G02 X30. Z-3. R3.', 'G01 X30. Z-3.', 'G03 X33. Z-3. R3.'], 'Parte da X24. Z0. e arriva a X30. Z-3.'),
        W('Sei a X30. Z-21. Raccordo interno R4 fino allo spallamento a Z-25.', ['G02 X38. Z-25. R4.', 'G2 X38. Z-25. R4.'], 'Il raccordo allarga di 4 per lato: 30 + 8 = 38.'),
        P('Convesso e concavo', '', 'T0202\nG97 S1500 M03\nG00 G42 X24. Z2.\nG01 Z0. F0.1\nG03 X30. Z-3. R3.\nG01 Z-21.\nG02 X38. Z-25. R4.\nG01 X44.\nG40 G00 X80. Z20.', { d: 32, sovr: 0 }),
        T('Con I e K', 'Al posto di R puoi dare il centro. <b>I</b> e <b>K</b> vanno dal punto di partenza al centro. I è in <b>raggio</b>, anche se X è in diametro.', 'ik'),
        V('Sfida: raggi', '', '#editor/s6', 'Apri la sfida')
      ] },
      { id: 'l19', nome: 'Smussi automatici', c: [
        T(',C e ,R', 'Molti controlli fanno lo smusso da soli. Scrivi lo spigolo vivo e aggiungi <b>,C2.</b> (smusso) o <b>,R3.</b> (raggio). La macchina calcola i punti.', 'autoc'),
        P('Spigoli senza calcoli', 'G01 X30. ,C2. sulla faccia, ,R4. nello spallamento.', 'T0101\nG50 S2500\nG96 S180 M03\nG00 X52. Z2.\nG71 U2. R1.\nG71 P10 Q20 U0.5 W0.1 F0.25\nN10 G00 G42 X20.\nG01 Z0. F0.12\nX30. ,C2.\nZ-25. ,R4.\nX46. ,C1.\nZ-35.\nN20 X52.\nG70 P10 Q20\nG40 G00 X80. Z20.', { sovr: 0 }),
        Q('A quale riga si aggiunge ,C2.?', ['A quella che arriva sullo spigolo', 'A quella dopo lo spigolo', 'Alla riga di G00', 'Alla prima riga del programma'], 'La macchina legge anche la riga dopo per sapere dove girare.')
      ] }
    ] },
    { id: 'm7', nome: 'I cicli', sotto: 'G71, G70, G72, G75, G83', lez: [
      { id: 'l20', nome: 'G71 e G70', c: [
        T('Descrivi il pezzo finito', 'Con <b>G71</b> scrivi solo il profilo finale. La macchina calcola tutte le passate e lascia il sovrametallo. Poi <b>G70</b> finisce.', 'g71'),
        T('Le due righe', '<b>G71 U2. R1.</b><br>U: profondità per passata, sul raggio. R: stacco.<br><b>G71 P10 Q20 U0.5 W0.1 F0.25</b><br>P e Q: prima e ultima riga del profilo. U e W: sovrametallo.', 'g71'),
        P('Guardalo lavorare', 'Prima sgrossa a passate, poi segue il profilo.', 'T0101\nG50 S2500\nG96 S180 M03\nG00 X52. Z2.\nG71 U2. R1.\nG71 P10 Q20 U0.5 W0.1 F0.25\nN10 G00 G42 X22.\nG01 Z0. F0.1\nX26. Z-2.\nZ-15.\nX36. Z-25.\nZ-35.\nN20 X52.\nG70 P10 Q20\nG40 G00 X200. Z100.'),
        Q('Nella prima riga G71 U2. che cosa vuol dire?', ['2 mm di profondità sul raggio', '2 mm di sovrametallo', '2 passate', '2 mm sul diametro'], 'Attento: nella prima riga U è la passata, nella seconda è il sovrametallo.'),
        Q('Quale regola vale per la riga N10 del profilo?', ['Muove solo X', 'Muove solo Z', 'Ha sempre F', 'È vuota'], 'Nel G71 semplice la prima riga del profilo porta l\'utensile in X, senza Z.'),
        V('Sfida: primo G71', '', '#editor/s4', 'Apri la sfida')
      ] },
      { id: 'l21', nome: 'G72 e G73', c: [
        T('G72: dalla faccia', 'Per dischi larghi e corti le passate vanno verso il centro. Il profilo si scrive <b>al contrario</b>: dal mandrino verso la faccia. La prima riga muove solo Z.', 'g72'),
        P('G72 su un disco', '', 'T0101\nG50 S1800\nG96 S180 M03\nG00 X82. Z2.\nG72 W1.5 R0.5\nG72 P10 Q20 U0.4 W0.1 F0.2\nN10 G00 Z-12.\nG01 X50. F0.12\nZ-5.\nX30.\nN20 Z2.\nG70 P10 Q20\nG00 X200. Z100.', { d: 80, sporg: 40 }),
        T('G73: segue la forma', 'Se il grezzo ha già la forma (fuso, stampato) G71 taglierebbe aria. <b>G73</b> ripete il profilo avvicinandosi ogni volta.', 'g73'),
        Q('Pezzo stampato, con 3 mm di sovrametallo ovunque. Quale ciclo?', ['G73', 'G71', 'G75', 'G83'], 'G73 toglie strati paralleli alla forma finale.')
      ] },
      { id: 'l22', nome: 'Gole e troncatura', c: [
        T('Una lama larga', 'L\'utensile per gole ha due spigoli. Noi usiamo lo <b>spigolo sinistro</b> come quota Z. Con una lama da 3 mm, la gola da −25 a −29 si fa a Z-28. e Z-29.', 'gola'),
        T('G75', '<b>G75 R0.5</b> stacco.<br><b>G75 X24. Z-29. P2000 Q2500 F0.08</b><br>P: ogni colpo in X, micron. Q: spostamento in Z, micron, più piccolo della lama.', 'gola'),
        P('Una gola da 6 mm', '', 'T0303\nG97 S800 M03\nG00 X42. Z-23.\nG75 R0.5\nG75 X28. Z-26. P2000 Q2500 F0.08\nG00 X60.\nZ20.', { d: 40 }),
        Q('Lama da 3 mm. La gola va da Z-20 a Z-23. Quale Z scrivi?', ['Z-23.', 'Z-20.', 'Z-21.5', 'Z-26.'], 'La quota è il fianco sinistro, quello verso il mandrino.'),
        Q('Prima di troncare abbassi il limite dei giri. Perché?', ['Il pezzo si stacca mentre gira', 'Per risparmiare corrente', 'Per fare più truciolo', 'Per l\'acqua'], 'Con G96 e X che va a zero i giri salgono proprio quando il pezzo cade.')
      ] },
      { id: 'l23', nome: 'Forare', c: [
        T('Centro, poi punta', 'La punta sta ferma sul centro: <b>X0</b>. Prima la <b>punta da centro</b>, poi la punta. Sempre <b>G97</b>.', 'foro'),
        T('G83 rompe il truciolo', '<b>G83 Z-41. Q8000 F0.18</b><br>Ogni 8 mm si ritira e scarica. <b>G80</b> chiude il ciclo.<br>Il cono della punta: per Ø20 sono circa 6 mm in più.', 'foro'),
        P('Foro Ø20', '', 'T1212\nG97 S1500 M03\nG00 X0. Z3.\nG01 Z-4. F0.08\nG00 Z100.\nT0505\nG97 S400 M03\nG00 X0. Z3.\nG83 Z-41. Q8000 F0.18\nG80\nG00 Z100.', { sovr: 0 }),
        Q('Foro Ø10 con 30 mm utili. Fin dove vai con la punta?', ['circa Z-33.', 'Z-30.', 'Z-40.', 'Z-27.'], 'Il cono di una punta 118° è lungo circa 0,3 × diametro: 3 mm.')
      ] }
    ] },
    { id: 'm8', nome: 'Filetti', sotto: 'Passo, altezza, G76 e G92', lez: [
      { id: 'l24', nome: 'I numeri del filetto', c: [
        T('M20 × 2,5', '<b>20</b> è il diametro esterno, <b>2,5</b> il passo: quanto avanza la vite in un giro.<br>Altezza (vite): <b>0,6134 × passo</b> = 1,534 mm.<br>Fondo: 20 − 2 × 1,534 = <b>Ø16,933</b>.', 'filetto'),
        Q('M10 ha passo 1,5. Quanto è alto il filetto della vite?', ['0,92 mm', '1,5 mm', '0,46 mm', '3 mm'], '0,6134 × 1,5 = 0,92.'),
        Q('Che foro si fa prima di maschiare M10×1,5?', ['Ø8,5', 'Ø10', 'Ø9,5', 'Ø7'], 'Preforo = diametro − passo.'),
        V('Tabella dei filetti', 'Metrici, gas, UNC e altri: diametro, passo, preforo e la riga G76 già pronta.', '#strumenti/filetti', 'Apri la tabella')
      ] },
      { id: 'l25', nome: 'G76', c: [
        T('Prima riga', '<b>G76 P021060 Q100 R0.03</b><br>P sono tre coppie: <b>02</b> passate finali, <b>10</b> uscita (1 passo), <b>60</b> gradi.<br>Q: passata minima in micron. R: ultima passata.', 'g76'),
        T('Seconda riga', '<b>G76 X16.933 Z-27. P1534 Q350 F2.5</b><br>X: fondo. Z: fine. <b>P</b>: altezza in micron. <b>Q</b>: prima passata in micron. <b>F</b>: il passo.', 'g76'),
        P('M20 in due righe', 'Ogni passata è più leggera: il truciolo resta costante.', 'T0404\nG97 S1000 M03\nG00 X24. Z5.\nG76 P021060 Q100 R0.03\nG76 X16.933 Z-25. P1534 Q350 F2.5\nG00 X100. Z50.', { d: 20, sovr: 0 }),
        Q('Perché si parte 5 mm prima del pezzo?', ['L\'asse deve arrivare a velocità', 'Per vedere meglio', 'Per l\'acqua', 'Per non urtare le ganasce'], 'Se l\'asse sta ancora accelerando il passo esce sbagliato nei primi filetti.'),
        Q('Quale modo per filettare?', ['G97', 'G96', 'G98', 'G71'], 'Giri fissi: ogni passata deve cadere nello stesso solco.'),
        V('Sfida: vite M20', '', '#editor/s9', 'Apri la sfida')
      ] },
      { id: 'l26', nome: 'G92 e controllo', c: [
        T('Una riga, una passata', '<b>G92 X19.2 Z-20. F1.5</b> fa una passata completa. Poi basta scrivere la nuova X: X18.7, X18.4, X18.2, X18.16.', 'g92'),
        P('M20×1,5 con G92', '', 'T0404\nG97 S1000 M03\nG00 X24. Z5.\nG92 X19.2 Z-20. F1.5\nX18.7\nX18.4\nX18.2\nX18.16\nG00 X100. Z50.', { d: 20, sovr: 0 }),
        T('Il controllo', 'Prova con il <b>calibro passa / non passa</b>: il lato P deve avvitarsi tutto, il lato NP al massimo due giri.<br>Se il P non entra, togli qualche centesimo con l\'<b>usura X</b> e ripassa il filetto <b>senza smontare il pezzo</b>.', 'passanonpassa'),
        Q('Il calibro passa non entra. Che cosa fai?', ['Usura X più negativa e rifaccio il ciclo', 'Smonto e rimonto il pezzo', 'Aumento il passo', 'Cambio Z'], 'Se smonti il pezzo perdi la posizione del filetto e lo rovini.')
      ] }
    ] },
    { id: 'm9', nome: 'Lavorare dentro', sotto: 'Barenatura e filetti interni', lez: [
      { id: 'l27', nome: 'Il bareno', c: [
        T('Al contrario', 'Nei fori X si allarga togliendo materiale. Per uscire: prima <b>X verso il centro</b>, poi <b>Z+</b>. Mai X+ dentro un foro.', 'bareno'),
        T('G71 interno', 'Stesse due righe, ma il sovrametallo in X è <b>negativo</b>: U-0.4. Si parte da un diametro poco più piccolo del foro. La compensazione è <b>G41</b>.', 'bareno'),
        P('Sede da Ø32', '', 'T0606\nG50 S2500\nG96 S140 M03\nG00 X19. Z2.\nG71 U1. R0.5\nG71 P30 Q40 U-0.4 W0.1 F0.18\nN30 G00 G41 X32.\nG01 Z-15. F0.08\nX26.\nZ-28.\nN40 X19.\nG70 P30 Q40\nG40 G00 Z50.', { foro: 20, sovr: 0 }),
        Q('Devi uscire da un foro. Qual è il primo movimento?', ['Un poco verso il centro, poi Z+', 'X+ in rapido', 'Z− in rapido', 'G28 U0'], 'G28 U0 dentro un foro porta il bareno contro la parete: prima si esce in Z.'),
        Q('Bareno Ø16 in acciaio. Quanto può sporgere al massimo, circa?', ['50–60 mm', '150 mm', '10 mm', '200 mm'], 'Con stelo in acciaio 3–4 volte il diametro. Oltre, vibra.')
      ] },
      { id: 'l28', nome: 'Filetti interni e maschi', c: [
        T('Due strade', 'Fori piccoli: <b>maschio</b> con G84, in G97, F uguale al passo.<br>Fori grandi: <b>utensile da filetti interni</b> con G76. Il fondo è il diametro nominale: X20. per M20.', 'filint'),
        P('Maschio M10', 'Il foro è Ø8,5. Il maschio entra, il mandrino inverte, il maschio esce.', 'T1010\nG97 S250 M03\nG00 X0. Z5.\nG84 Z-20. F1.5\nG80\nG00 Z100.', { d: 40, foro: 8.5, sovr: 0 }),
        Q('G84 con maschio M8×1,25: quale F in G99?', ['F1.25', 'F8.', 'F0.2', 'F125.'], 'Ogni giro il maschio avanza di un passo.'),
        Q('G76 per una madrevite M30×2: quale X?', ['X30.', 'X28.', 'X27.546', 'X32.'], 'Dentro si scava verso l\'esterno: il fondo è il diametro nominale.')
      ] }
    ] },
    { id: 'm14', nome: 'Attrezzare', sotto: 'Presa, utensili, ordine dei lavori', lez: [
      { id: 'l42', nome: 'Stringere il pezzo', c: [
        T('Dure o tenere', '<b>Ganasce dure</b>: per il grezzo, tengono molto ma segnano.<br><b>Ganasce tenere</b>: si torniscono sulla macchina al diametro del pezzo. Non segnano e il pezzo gira in centro.', 'ganasce'),
        T('Quanto può sporgere', 'Prendi più materiale che puoi. Oltre <b>3 volte il diametro</b> serve la contropunta: se no il pezzo si piega e viene conico.', 'sporgenza'),
        Q('Più aumentano i giri, più la presa delle ganasce...', ['diminuisce', 'aumenta', 'resta uguale', 'si raddoppia'], 'La forza centrifuga tira le ganasce verso l\'esterno. Anche per questo si mette G50.'),
        Q('Una bussola sottile è tonda in macchina e ovale appena la togli. Perché?', ['Troppa pressione di serraggio', 'Giri troppo bassi', 'F troppo bassa', 'Correttore sbagliato'], 'Le ganasce la deformano, tu la lavori tonda, poi torna indietro. Meno pressione e ganasce tenere avvolgenti.'),
        Q('Seconda presa su un diametro già finito: che cosa usi?', ['Ganasce tenere tornite a misura', 'Ganasce dure', 'La contropunta', 'Le ganasce strette al massimo'], 'Non lasciano il segno e tengono i due lati sullo stesso centro.')
      ] },
      { id: 'l43', nome: 'Montare gli utensili', c: [
        T('La punta sull\'asse', 'La punta dell\'inserto deve stare all\'<b>altezza del centro</b>. Se è bassa, sfacciando resta il testimone; se è alta, il fianco struscia.', 'altezza'),
        T('Corto è rigido', 'Con il <b>doppio</b> della sporgenza l\'utensile si piega <b>otto volte</b> di più. Bareno in acciaio: al massimo 3 o 4 volte il suo diametro.', 'bareno'),
        O('Cambio dell\'inserto, in ordine', ['Fermare la macchina', 'Allentare la vite', 'Pulire la sede', 'Montare l\'inserto nuovo', 'Stringere con la chiave giusta', 'Controllare la quota del pezzo'], 'Un truciolo sotto l\'inserto lo fa rompere al primo contatto.'),
        Q('Sfacciando resta un codolino al centro, ma il programma arriva a X-1.6. Che cosa controlli?', ['L\'altezza della punta', 'I giri', 'Il refrigerante', 'Lo zero in Z'], 'Se X passa il centro e il codolino resta, la punta non è all\'altezza dell\'asse.'),
        Q('Il bareno vibra. La prima cosa da provare?', ['Farlo sporgere meno', 'Aumentare i giri', 'Togliere il refrigerante', 'Un raggio di punta più grande'], 'La sporgenza conta più di tutto. Dopo: raggio più piccolo, meno giri, un poco più di F.')
      ] },
      { id: 'l44', nome: 'Che cosa si fa prima', c: [
        T('L\'ordine normale', 'Prima si toglie il grosso, dentro e fuori. Poi si finisce. Gole e filetti alla fine, quando i diametri sono in quota.', 'ordine'),
        O('Metti in ordine', ['Sfacciare', 'Sgrossare fuori', 'Forare', 'Sgrossare dentro', 'Finire', 'Filettare', 'Troncare'], 'Il filetto si fa sul diametro già finito; la troncatura è sempre l\'ultima.'),
        Q('Perché si sgrossa tutto prima di finire?', ['La sgrossatura scalda e muove il pezzo', 'Per consumare meno acqua', 'Perché lo chiede G70', 'Per usare un solo utensile'], 'Se finisci subito e poi togli altro materiale, il diametro finito può spostarsi.'),
        Q('Filetto con gola di scarico: che cosa fai prima?', ['La gola', 'Il filetto', 'È uguale', 'La troncatura'], 'L\'utensile per filettare deve uscire nella gola: la gola deve già esserci.')
      ] }
    ] },
    { id: 'm10', nome: 'A bordo macchina', sotto: 'Pannello, azzeramenti, primo pezzo', lez: [
      { id: 'l29', nome: 'Il pannello e i modi', c: [
        T('Un modo alla volta', '<b>EDIT</b>: scrivi e correggi.<br><b>MEM</b>: esegui il programma.<br><b>MDI</b>: una riga al volo.<br><b>JOG</b>: muovi con i tasti.<br><b>HANDLE</b>: muovi col volantino.<br><b>REF</b>: vai allo zero macchina.', 'pannello'),
        Q('Vuoi far girare il mandrino a 500 giri per controllare il pezzo. Quale modo?', ['MDI', 'EDIT', 'MEM', 'REF'], 'In MDI scrivi G97 S500 M03 e premi CYCLE START.'),
        Q('Quale tasto ferma gli assi ma non il mandrino?', ['FEED HOLD', 'RESET', 'EMERGENZA', 'CYCLE START'], 'Con FEED HOLD ti fermi a guardare, poi riparti con CYCLE START.'),
        V('Accendi la macchina', 'Fallo sul pannello virtuale, passo dopo passo.', '#macchina/accendi', 'Vai alla macchina')
      ] },
      { id: 'l30', nome: 'Azzerare gli utensili', c: [
        T('Z: tocca la faccia', '1. Mandrino in moto, volantino.<br>2. Sfiora la faccia del pezzo, o sfacciala.<br>3. Senza muovere Z, esci in X.<br>4. Pagina OFFSET, scrivi <b>Z0.</b> e premi <b>MISURA</b>.', 'azzeroz'),
        T('X: tornisci e misura', '1. Fai una passata corta sul diametro.<br>2. Senza muovere X, esci in Z e ferma il mandrino.<br>3. Misura con il micrometro: per esempio 48,62.<br>4. Scrivi <b>X48.62</b> e premi <b>MISURA</b>.', 'azzerox'),
        Q('Hai misurato Ø48,62 ma scrivi X48.26. Che cosa succede?', ['Tutti i diametri escono sbagliati di 0,36', 'Niente', 'La macchina va in allarme', 'Cambia solo la lunghezza'], 'L\'errore si ripete su ogni diametro fatto con quell\'utensile.'),
        Q('Perché non si deve muovere X prima di premere MISURA?', ['La macchina usa la posizione attuale', 'Si rovina il pezzo', 'Si spegne lo schermo', 'Per abitudine'], 'Il conto è: posizione attuale meno il valore che scrivi.'),
        V('Azzera l\'utensile 1', '', '#macchina/azzera', 'Vai alla macchina')
      ] },
      { id: 'l31', nome: 'Il primo pezzo', c: [
        T('Con calma', '1. Simula il programma a video.<br>2. <b>BLOCCO SINGOLO</b> acceso.<br>3. Rapido al 25 % o meno.<br>4. A ogni avvicinamento guarda <b>DISTANZA RIMANENTE</b>: deve tornare con quello che vedi.<br>5. Una mano sul FEED HOLD.', 'primopezzo'),
        O('Metti in ordine il primo pezzo', ['Azzerare gli utensili', 'Simulare a video', 'Accendere il blocco singolo', 'Abbassare il rapido', 'Premere CYCLE START'], 'Prima le misure, poi il controllo, poi la partenza lenta.'),
        Q('L\'utensile è a 5 mm dal pezzo e la distanza rimanente dice Z −40. Che cosa fai?', ['FEED HOLD subito', 'Aumento il rapido', 'Aspetto', 'Chiudo la porta'], 'Mancano 40 mm ma ne hai 5: sta per urtare. L\'azzeramento è sbagliato.'),
        V('Fallo sulla macchina', '', '#macchina/primo', 'Vai alla macchina')
      ] },
      { id: 'l32', nome: 'Allarmi e ripartenza', c: [
        T('Leggi, non premere a caso', 'Il messaggio dice quasi sempre la riga e il motivo. Correggi in EDIT, premi <b>RESET</b>, torna all\'inizio del programma.', 'allarme'),
        T('Ripartire da un utensile', 'Cerca la riga con il <b>T</b> dell\'utensile e parti da lì: ci sono già giri, correttore e avvicinamento. Mai partire a metà di un profilo.', 'allarme'),
        Q('Si è rotto l\'inserto a metà finitura. Da dove riparti?', ['Dalla riga T0202', 'Dalla riga dove si è rotto', 'Da M30', 'Da dentro il profilo'], 'Dal cambio utensile la macchina rimette tutto quello che serve.'),
        V('Caccia all\'errore', 'Dieci programmi sbagliati: trova la riga che fa danni.', '#caccia', 'Comincia')
      ] }
    ] },
    { id: 'm15', nome: 'Officina di ogni giorno', sotto: 'Materiali, truciolo, manutenzione', lez: [
      { id: 'l45', nome: 'Materiali e truciolo', c: [
        T('Sei famiglie, sei colori', 'Sulla scatola degli inserti trovi una lettera e un colore: dicono per quale <b>materiale</b> sono fatti. Con l\'inserto della famiglia giusta metà dei problemi sparisce.', 'gruppi'),
        T('Il truciolo parla', 'Corto, a <b>virgola</b>: va bene. Lungo, a <b>matassa</b>: si avvolge al pezzo, rovina la superficie ed è pericoloso.<br>Di solito basta più <b>F</b> o più <b>profondità</b>.', 'truciolo'),
        Q('Devi tornire inox 304. Quale colore cerchi sulla scatola?', ['Giallo, M', 'Blu, P', 'Rosso, K', 'Verde, N'], 'M è la famiglia degli inox. Si incrudiscono: mai strusciare, F non troppo bassa.'),
        Q('In finitura il truciolo è una lunga matassa. Che cosa provi per prima?', ['Alzo un poco F', 'Abbasso F', 'Tolgo il refrigerante', 'Abbasso la profondità'], 'Un truciolo più spesso si spezza. Se non basta, serve un rompitruciolo da finitura.'),
        V('Velocità per materiale', 'I valori di partenza per ogni famiglia.', '#strumenti/materiali', 'Apri la tabella')
      ] },
      { id: 'l46', nome: 'Trovare il problema', c: [
        T('Una cosa per volta', 'Cambia <b>un solo valore</b>, fai un pezzo, guarda. Se ne cambi tre insieme non saprai mai quale ha funzionato.<br>L\'ordine: presa e sporgenza, inserto, poi giri e avanzamento.', 'allarme'),
        Q('La superficie è strappata e sulla punta c\'è materiale incollato. Che cosa fai?', ['Alzo la Vc', 'Abbasso la Vc', 'Alzo la profondità', 'Allungo l\'utensile'], 'È il tagliente di riporto: si forma quando la velocità è bassa.'),
        Q('Un albero lungo viene conico: più grande lontano dalle ganasce. Perché?', ['Flette: manca la contropunta', 'Il mandrino è lento', 'Il correttore è positivo', 'Il pezzo è freddo'], 'Il pezzo scappa dall\'utensile dove è meno sostenuto.'),
        Q('Le quote crescono di un centesimo ogni venti pezzi. Che cosa succede?', ['L\'inserto si consuma', 'Lo zero macchina è perso', 'Il programma è sbagliato', 'Le ganasce sono allentate'], 'È normale: si corregge con l\'usura X, in negativo, prima di uscire dalla tolleranza.'),
        V('Problemi e rimedi', 'L\'elenco da tenere in tasca.', '#strumenti/rimedi', 'Apri i rimedi')
      ] },
      { id: 'l47', nome: 'La cura della macchina', c: [
        T('Prima di cominciare', '<b>Livelli</b>: olio delle guide e dell\'idraulica, refrigerante.<br><b>Pressioni</b>: aria e autocentrante.<br><b>Riscaldamento</b>: 10–15 minuti a giri crescenti. Una macchina fredda cambia le quote.', 'pannello'),
        T('Il refrigerante', 'Si misura con il <b>rifrattometro</b>: lettura × fattore del prodotto = concentrazione. Di solito fra 6 e 8 %, ma vale la scheda del prodotto.<br>Troppo magro: ruggine. Troppo grasso: schiuma e pelle irritata.', 'emulsione'),
        Nu('Il rifrattometro segna 4 e il fattore del prodotto è 1,5. Quanto è la concentrazione?', 6, '%', '4 × 1,5 = 6 %.', { toll: 0.01 }),
        O('Fine turno, in ordine', ['Allontanare gli assi', 'Fermare il mandrino', 'Togliere i trucioli con il gancio', 'Pulire vetro e ganasce', 'Segnare quello che non va'], 'Chi arriva dopo di te deve sapere come sta la macchina.'),
        Q('Perché non soffiare i trucioli con l\'aria verso le guide?', ['Entrano sotto i raschiatori e rovinano le guide', 'L\'aria scalda la macchina', 'Si consuma l\'olio', 'Il programma si cancella'], 'E volano negli occhi. Si usano gancio, scopa e refrigerante.')
      ] }
    ] },
    { id: 'm11', nome: 'Livello maestro', sotto: 'Sottoprogrammi, macro, serie', lez: [
      { id: 'l33', nome: 'Sottoprogrammi', c: [
        T('Scrivi una volta, usa molte', '<b>M98 P100 L3</b> esegue tre volte il programma O0100. <b>M99</b> lo chiude.<br>Con le quote incrementali <b>W</b> lo stesso pezzo di programma lavora in punti diversi.', 'sotto'),
        P('Tre gole uguali', '', 'T0303\nG97 S900 M03\nG00 X42. Z-5.\nM98 P100 L3\nG00 X80. Z50.\nM30\nO0100\nG00 W-8.\nG01 X32. F0.08\nG04 X0.3\nG00 X42.\nM99', { d: 40, sovr: 0 }),
        Q('Che cosa fa M99?', ['Torna al programma che ha chiamato', 'Finisce tutto', 'Ferma il mandrino', 'Apre la porta'], 'Alla fine del sottoprogramma si torna alla riga dopo M98.')
      ] },
      { id: 'l34', nome: 'Macro e variabili', c: [
        T('Numeri che cambiano', '<b>#1=50.</b> mette 50 nella variabile 1. Poi scrivi <b>X#1</b>.<br><b>WHILE[#1GT30.]DO1 ... END1</b> ripete finché la condizione è vera.<br>GT maggiore, LT minore, EQ uguale, GE e LE con l\'uguale.', 'macro'),
        P('Passate con WHILE', 'Da Ø50 a Ø34, 4 mm alla volta.', 'T0101\nG97 S1000 M03\n#1=50.\nWHILE [#1 GT 34.] DO1\n#1=#1-4.\nG00 X#1 Z2.\nG01 Z-25. F0.2\nU1. W1.\nG00 Z2.\nEND1\nG00 X200. Z100.\nM30'),
        Q('#1=46. e poi G00 X[#1-6.]. Dove va?', ['X40.', 'X46.', 'X52.', 'X-6.'], 'Prima si calcola la parentesi: 46 − 6 = 40.')
      ] },
      { id: 'l35', nome: 'Il tempo e la serie', c: [
        T('Dove si perde tempo', 'Tempo di passata = <b>lunghezza ÷ (F × giri)</b>.<br>In una serie contano: meno passate, meno cambi utensile, avvicinamenti corti ma sicuri.', 'tempo'),
        Q('Passata di 100 mm, F0.25, 800 giri. Quanto dura?', ['30 secondi', '2 minuti', '5 secondi', '80 secondi'], '100 ÷ (0,25 × 800) = 0,5 minuti.'),
        T('Tenere la serie in quota', 'Misura il primo pezzo, poi uno ogni 5 o 10. Quando la quota si avvicina al limite, correggi l\'usura di pochi centesimi: <b>prima</b> di fare scarti.', 'correttore'),
        V('Il pezzo difficile', 'Albero completo: filetto, cono, raccordo e gola. Se passa il collaudo, sei un programmatore.', '#editor/s13', 'Apri la sfida'),
        V('Esame finale', 'Trenta domande, trenta minuti. Chi passa riceve l\'attestato.', '#esame', 'Vai all\'esame')
      ] }
    ] }
  ];
  L.LEZIONI = []; L.CORSO.forEach(m => m.lez.forEach(l => { l.m = m; l.n = L.LEZIONI.length; L.LEZIONI.push(l); }));

  // confronta una riga scritta con le soluzioni: stesse parole, in qualunque ordine
  L.rigaUguale = function (a, sol) {
    const nor = s => { try { return L.parole(L.pulisci(s).s, {}).map(p => p.l + (+p.v.toFixed(4))).sort().join(' '); } catch (e) { return null; } };
    const x = nor(a); return x !== null && x !== '' && sol.some(s => nor(s) === x);
  };

  // guide sul pannello: passi con la condizione che li fa avanzare (la controlla la macchina virtuale)
  L.GUIDE = {
    accendi: { nome: 'Accendi e fai lo zero', passi: [['Sblocca il fungo rosso di emergenza', 'emergenzaOff'], ['Scegli il modo REF', 'modoREF'], ['Manda X allo zero macchina: tasto X+', 'refX'], ['Manda Z allo zero macchina: tasto Z+', 'refZ'], ['Scegli MDI', 'modoMDI'], ['Scrivi G97 S500 M03 e premi CYCLE START', 'mandrino'], ['Ferma il mandrino con RESET', 'mandrinoOff']] },
    azzera: { nome: 'Azzera l\'utensile 1', passi: [['In MDI chiama T0101 e avvia il mandrino: T0101 G97 S800 M03, poi CYCLE START', 'mandrinoT1'], ['Scegli HANDLE', 'modoHANDLE'], ['Con il volantino porta l\'utensile a sfiorare la faccia del pezzo (Z) senza tagliare oltre 1 mm', 'toccaZ'], ['Senza muovere Z apri OFFSET, scrivi Z0. e premi MISURA', 'misuraZ'], ['Fai una passata corta sul diametro: scendi in X di 1 o 2 mm e avanza in Z di almeno 5 mm', 'passataX'], ['Senza muovere X torna fuori in Z e ferma il mandrino (RESET)', 'esciZ'], ['Premi CALIBRO e leggi il diametro', 'calibro'], ['In OFFSET scrivi X con il diametro misurato e premi MISURA', 'misuraX']] },
    primo: { nome: 'Il primo pezzo', passi: [['Scegli MEM', 'modoMEM'], ['Accendi BLOCCO SINGOLO', 'singoloOn'], ['Porta il rapido al 25 % o meno', 'rapidoBasso'], ['Premi CYCLE START: una riga per volta', 'avviato'], ['Continua fino al primo taglio e guarda la DISTANZA RIMANENTE', 'primoTaglio'], ['Tutto bene: spegni BLOCCO SINGOLO e premi CYCLE START', 'singoloOff'], ['Aspetta la fine del programma', 'fine']] },
    usura: { nome: 'Correggi l\'usura', passi: [['Il primo pezzo è già fatto. Premi CALIBRO e leggi il diametro finito', 'calibro'], ['Il disegno vuole Ø40,00. Apri OFFSET, scheda USURA', 'paginaUsura'], ['Scrivi nella X dell\'utensile 1 la differenza: voluto − misurato, e premi INSERISCI', 'usuraGiusta'], ['Monta un pezzo nuovo e scegli MEM', 'pezzoNuovo'], ['Premi CYCLE START', 'fine'], ['Premi CALIBRO: ora deve essere in quota', 'calibroOk']] },
    punta: { nome: 'Azzera una punta', passi: [['Scegli MDI: chiama la punta e avviala con T0505 G97 S400 M03, poi CYCLE START', 'mandrinoT5'], ['La punta è già sull\'asse (X0). Scegli HANDLE', 'modoHANDLE'], ['Asse Z, passo ×100: porta la punta a sfiorare la faccia', 'toccaZ'], ['Senza muovere Z apri OFFSET, scrivi Z0. sull\'utensile 5 e premi MISURA', 'misuraZ'], ['Allontana la punta in Z e ferma il mandrino con RESET', 'esciZ']] },
    riparti: { nome: 'Riparti a metà programma', passi: [['L\'inserto di finitura si è rotto e l\'hai cambiato. La sgrossatura è già fatta. Scegli MEM', 'modoMEM'], ['Premi RIPARTI DA e scegli la riga T0202', 'rigaT2'], ['Accendi BLOCCO SINGOLO', 'singoloOn'], ['Porta il rapido al 25 % o meno', 'rapidoBasso'], ['Premi CYCLE START e controlla riga per riga utensile, giri e DISTANZA RIMANENTE', 'avviato'], ['Tutto bene: spegni BLOCCO SINGOLO', 'singoloOff'], ['Premi CYCLE START e aspetta la fine', 'fine']] }
  };
  L.GRADI = [[0, 'Apprendista'], [150, 'Operatore'], [450, 'Attrezzista'], [900, 'Programmatore'], [1600, 'Maestro tornitore']];
  L.grado = xp => { let g = 0; L.GRADI.forEach((x, i) => { if (xp >= x[0]) g = i; }); const s = L.GRADI[g + 1]; return { n: g, nome: L.GRADI[g][1], da: L.GRADI[g][0], a: s ? s[0] : null }; };
  if (nodo) module.exports = L;
})(typeof window !== 'undefined' ? window : globalThis);
