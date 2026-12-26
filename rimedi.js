// ===== Hich-Officina: problemi di lavorazione, cause e rimedi (dal piu probabile e facile da provare) =====
(function (radice) {
  'use strict';
  // op: t tornitura, f fresatura, d foratura, m maschiatura, l filettatura al tornio, g gole e troncatura. r: [causa, rimedio]
  const RIMEDI = [
    { id: 'vibraT', t: 'Vibrazioni al tornio', op: 't', parole: 'vibra trema fischia segni onde', r: [
      ['Utensile troppo sporgente', 'Accorcia la sporgenza: in acciaio non oltre 3 volte il lato dello stelo, per i bareni 4 volte il diametro.'],
      ['Pezzo lungo e sottile', 'Oltre 3 volte il diametro usa la contropunta, oltre 10 volte anche la lunetta.'],
      ['Passata più piccola del raggio di punta', 'Fai una passata almeno pari al raggio, oppure monta un inserto con il raggio più piccolo.'],
      ['Giri nella zona di risonanza', 'Cambia i giri del 10-20% (di solito in meno) e alza un po\' l\'avanzamento.'],
      ['Punta non in centro', 'Porta il tagliente all\'altezza dell\'asse e controlla che la sede dell\'inserto sia pulita e serrata.']] },
    { id: 'vibraF', t: 'Vibrazioni in fresatura', op: 'f', parole: 'vibra trema fischia angoli', r: [
      ['Fresa troppo lunga', 'Serrala più corta possibile e usa il diametro più grosso che entra: metà sporgenza vuol dire circa 8 volte meno flessione.'],
      ['Troppo impegno laterale', 'Riduci il passo laterale (ae) prima della profondità, soprattutto negli angoli delle tasche.'],
      ['Giri nella zona di risonanza', 'Cambia i giri del 10-20% tenendo lo stesso avanzamento al dente.'],
      ['Avanzamento troppo basso', 'Se il dente striscia invece di tagliare, alza l\'avanzamento al dente fino al valore di tabella.'],
      ['Pezzo o portautensile che si muove', 'Controlla morsa, parallele, pinza pulita e fresa consumata. Una fresa a passo differenziato aiuta.']] },
    { id: 'ruvidoT', t: 'Superficie ruvida al tornio', op: 't', parole: 'rugosita finitura righe ra', r: [
      ['Avanzamento alto per quel raggio', 'Dimezzando l\'avanzamento la rugosità scende a un quarto. Con raggio 0,8 e avanzamento 0,15 la rugosità teorica è circa Ra 0,9.'],
      ['Materiale incollato sul tagliente', 'Alza la velocità di taglio, usa un inserto più affilato e refrigera bene.'],
      ['Inserto consumato', 'Gira o cambia l\'inserto: il segno di usura sul fianco non deve passare 0,3 mm.'],
      ['Il truciolo riga il pezzo', 'Cambia rompitruciolo o alza un po\' l\'avanzamento per spezzarlo. Dirigi il getto sul tagliente.'],
      ['Sovrametallo sbagliato', 'Lascia per la finitura una passata costante, da 0,2 a 0,5 mm sul raggio.']] },
    { id: 'ruvidoF', t: 'Superficie ruvida in fresatura', op: 'f', parole: 'rugosita finitura righe ra', r: [
      ['Fresa che gira eccentrica', 'Controlla con il comparatore: oltre 0,02 mm pulisci pinza e cono o cambia portautensile.'],
      ['Fresa consumata', 'Tieni una fresa nuova solo per la finitura.'],
      ['Finitura fatta con troppo sovrametallo', 'Lascia 0,1-0,3 mm e finisci in una passata sola, in concorde.'],
      ['Avanzamento al dente troppo alto', 'In finitura scendi a circa metà dell\'avanzamento di sgrossatura e alza la velocità di taglio.'],
      ['Trucioli tagliati due volte', 'Soffia con aria o refrigerante per tenere pulita la tasca.']] },
    { id: 'bava', t: 'Bava sugli spigoli', op: 'tfd', parole: 'bave sbavare riccio', r: [
      ['Tagliente consumato', 'Un tagliente tondo spinge il materiale invece di tagliarlo: cambialo per la finitura.'],
      ['L\'utensile esce sullo spigolo', 'Fai entrare e uscire l\'utensile da un lato che verrà lavorato dopo, oppure fai lo smusso per ultimo.'],
      ['Fresatura discorde', 'In finitura lavora in concorde.'],
      ['Uscita della punta a pieno avanzamento', 'Negli ultimi millimetri del foro passante dimezza l\'avanzamento.'],
      ['Materiale tenero', 'Usa taglienti affilati e lucidati e aggiungi uno smusso da 0,2-0,5 mm nel programma.']] },
    { id: 'usura', t: 'L\'inserto si consuma in fretta', op: 'tf', parole: 'usura fianco durata vita tagliente', r: [
      ['Velocità di taglio troppo alta', 'È la causa più comune: abbassala del 15-20%, la durata può raddoppiare.'],
      ['Qualità dell\'inserto non adatta', 'Controlla la lettera sulla scatola: P acciaio, M inox, K ghisa, N alluminio, S titanio e nichel, H temprati.'],
      ['Avanzamento troppo basso', 'Il tagliente striscia e scalda: non scendere sotto 0,05 mm/giro.'],
      ['Strato indurito', 'Con inox e superleghe non fermarti a strisciare e varia la profondità di passata.'],
      ['Refrigerante scarso o a tratti', 'Getto continuo e diretto sul tagliente, oppure niente del tutto: a tratti crea piccole crepe.']] },
    { id: 'scheggia', t: 'L\'inserto si scheggia o si rompe', op: 'tfg', parole: 'rotto rompe scheggiato crepa', r: [
      ['Taglio interrotto', 'Usa una qualità più tenace, abbassa l\'avanzamento all\'entrata e alza un po\' lo spigolo con un raggio più grande.'],
      ['Avanzamento o passata troppo alti', 'Scendi del 20-30% e controlla il campo scritto sulla scatola dell\'inserto.'],
      ['Sede rovinata o sporca', 'Pulisci la sede, cambia lo spessore sotto l\'inserto e la vite se è allungata.'],
      ['Vibrazioni', 'Prima elimina le vibrazioni: scheggiano anche gli inserti più tenaci.'],
      ['Entrata a pieno avanzamento', 'Entra in rampa o ad arco, oppure a metà avanzamento per il primo millimetro.']] },
    { id: 'riporto', t: 'Materiale incollato sul tagliente', op: 'tfd', parole: 'tagliente di riporto incolla alluminio inox', r: [
      ['Velocità di taglio troppo bassa', 'Alzala: il riporto nasce quasi sempre lavorando lento.'],
      ['Utensile poco affilato', 'Usa taglienti lucidati con angolo di spoglia alto.'],
      ['Rivestimento sbagliato per l\'alluminio', 'Per l\'alluminio usa utensili non rivestiti o con rivestimento specifico, non quelli per acciaio con alluminio dentro.'],
      ['Poco lubrificante', 'Alza la concentrazione dell\'emulsione (8-10%) o usa olio da taglio.']] },
    { id: 'truciolo', t: 'Truciolo lungo che si attorciglia', op: 't', parole: 'matassa truciolo nastro', r: [
      ['Avanzamento troppo basso', 'Alzalo: il truciolo si ispessisce e si spezza.'],
      ['Rompitruciolo non adatto', 'Con passate piccole usa il rompitruciolo da finitura, con passate grandi quello da sgrossatura.'],
      ['Passata più piccola del raggio di punta', 'Aumenta la profondità o usa un raggio più piccolo.'],
      ['Materiale tenero o inox', 'Spezza la passata con piccole pause o con l\'avanzamento che varia. Ferma il mandrino prima di togliere la matassa, mai con le mani.']] },
    { id: 'foro', t: 'Foro storto o più grande', op: 'd', parole: 'punta scappa ovale largo fuori posizione', r: [
      ['Manca il centrino', 'Fai il centrino con un angolo uguale o più aperto di quello della punta.'],
      ['Punta affilata male o consumata', 'I due taglienti devono essere uguali: se uno lavora di più il foro viene largo.'],
      ['Punta che gira eccentrica', 'Controlla la pinza: al massimo 0,02 mm sulla punta in metallo duro.'],
      ['Punta troppo lunga', 'Usa la punta più corta possibile. Per fori oltre 5 diametri fai prima un foro guida.'],
      ['Superficie inclinata', 'Spiana la zona con una fresa prima di forare.']] },
    { id: 'puntaRotta', t: 'La punta si rompe o stride', op: 'd', parole: 'rotta stride brucia foratura profonda', r: [
      ['Il truciolo non esce', 'Usa il ciclo a beccate (G83) con beccata pari a un diametro, meno se il foro è profondo.'],
      ['Avanzamento sbagliato', 'Troppo basso striscia e stride, troppo alto spezza: parti dal valore di tabella.'],
      ['Giri troppo alti', 'Abbassa la velocità di taglio se gli spigoli della punta sono azzurri o tondi.'],
      ['Refrigerante che non arriva al fondo', 'Dirigi il getto nel foro o usa la punta con i fori per il refrigerante.'],
      ['Uscita su una superficie inclinata', 'Dimezza l\'avanzamento prima dell\'uscita.']] },
    { id: 'maschioRotto', t: 'Il maschio si rompe', op: 'm', parole: 'maschiatura spezza filetto m6 m8', r: [
      ['Preforo troppo piccolo', 'Controlla la tabella dei filetti: per i passi grossi il preforo è circa diametro meno passo. Qualche centesimo in più salva il maschio.'],
      ['Tocca il fondo del foro', 'Lascia almeno 3 passi liberi sotto il filetto utile.'],
      ['Truciolo che si incastra', 'Foro cieco: maschio con elica. Foro passante: maschio con imbocco corretto, che spinge il truciolo avanti.'],
      ['Avanzamento diverso dal passo', 'L\'avanzamento deve essere passo per giri: con M8x1,25 a 500 giri sono 625 mm/min.'],
      ['Poca lubrificazione', 'Usa olio da maschiare, soprattutto su inox, e abbassa i giri.']] },
    { id: 'filettoLargo', t: 'Filetto che non passa al calibro', op: 'ml', parole: 'calibro tampone anello passa non passa lento duro', r: [
      ['Filetto esterno duro', 'Dai qualche centesimo con il correttore X in meno e ripassa: 0,05 mm per volta.'],
      ['Filetto interno stretto', 'Con il bareno correggi la X in più. Con il maschio controlla l\'usura e la classe di tolleranza scritta sul gambo.'],
      ['Filetto maschiato largo', 'Il maschio lavora fuori asse: controlla allineamento e portamaschi, e usa la maschiatura rigida.'],
      ['Diametro prima del filetto sbagliato', 'L\'esterno va tornito circa 0,1 mm sotto il nominale.'],
      ['Bava sulla cresta', 'Ripassa la finitura del diametro dopo il filetto oppure togli la bava con una spazzola.']] },
    { id: 'filettoStrappato', t: 'Filetto al tornio strappato', op: 'l', parole: 'filettatura cresta rovinata strappa', r: [
      ['Passate troppo profonde alla fine', 'Le passate devono calare: le ultime da 0,05 mm, poi una a vuoto.'],
      ['Inserto non in centro', 'Porta il tagliente esattamente all\'altezza dell\'asse.'],
      ['Entrata dritta con passo grande', 'Oltre passo 1,5 entra sul fianco (angolo 29-30 gradi nel ciclo G76).'],
      ['Velocità troppo bassa', 'Con il metallo duro alza i giri, restando sotto l\'avanzamento massimo della macchina.'],
      ['Manca la gola di scarico', 'Prevedi una gola larga almeno 2 passi alla fine del filetto.']] },
    { id: 'conico', t: 'Il cilindro viene conico', op: 't', parole: 'conicita conico cilindricita', vai: 'correttore', r: [
      ['Il pezzo flette', 'Più grosso in punta: usa la contropunta o dividi la finitura in due passate leggere.'],
      ['Contropunta non allineata', 'Controlla con una barra rettificata e il comparatore, poi correggi lo spostamento.'],
      ['Utensile che si consuma nella passata', 'Su pezzi lunghi abbassa la velocità di taglio o cambia inserto prima della finitura.'],
      ['Errore costante', 'Se è sempre uguale, correggi la X finale della passata nel programma: il calcolo è nel Correttore di usura.']] },
    { id: 'misura', t: 'La misura cambia durante la serie', op: 'tf', parole: 'deriva caldo temperatura quota serie', vai: 'correttore', r: [
      ['Macchina ancora fredda', 'Fai girare il mandrino 10-15 minuti prima della prima misura.'],
      ['Usura dell\'inserto', 'Misura ogni 5-10 pezzi e correggi a centesimi. Segna dopo quanti pezzi cambi il tagliente.'],
      ['Pezzo misurato caldo', 'Un Ø50 in acciaio a 40 gradi misura circa 0,012 mm in più che a 20 gradi: lascialo raffreddare.'],
      ['Trucioli sotto il pezzo', 'Pulisci griffe e riscontro a ogni pezzo.'],
      ['Pressione delle griffe che cambia', 'Controlla la pressione e che il pezzo appoggi sempre in battuta.']] },
    { id: 'troncatura', t: 'Troncatura: lama rotta o testimone', op: 'g', parole: 'troncare lama testimone pipolo gola', r: [
      ['Lama non in centro', 'Portala in centro al massimo a 0,1 mm: più bassa lascia il testimone, più alta striscia.'],
      ['Avanzamento alto vicino al centro', 'Sotto il diametro 5 mm riduci l\'avanzamento a metà e limita i giri con G50.'],
      ['Lama troppo sporgente', 'Fai uscire la lama solo di quanto serve: metà diametro più 2 mm.'],
      ['Troncatura lontana dal mandrino', 'Tronca più vicino possibile alle griffe, mai con la contropunta in spinta.'],
      ['Truciolo che non esce', 'Refrigerante in abbondanza dentro la gola e beccate sui diametri grandi.']] },
    { id: 'parete', t: 'Parete fresata inclinata o fuori quota', op: 'f', parole: 'flessione fresa parete verticale angolo quota', vai: 'correttore', r: [
      ['La fresa flette', 'Accorcia la sporgenza e fai una seconda passata di finitura alla stessa quota.'],
      ['Troppo sovrametallo in finitura', 'Lascia 0,1-0,2 mm uguali su tutta l\'altezza.'],
      ['Raggio della fresa diverso da quello scritto', 'Misura la fresa: una riaffilata è più piccola. Correggi il valore D.'],
      ['Testa o morsa fuori squadro', 'Controlla con il comparatore la testa in X e Y e la ganascia fissa.']] },
    { id: 'deforma', t: 'Pezzo sottile ovale o deformato', op: 'tf', parole: 'ovale griffe tubo sottile morsa deformato', r: [
      ['Griffe troppo strette', 'Abbassa la pressione per la finitura e usa griffe morbide tornite al diametro del pezzo.'],
      ['Tubo sottile', 'Usa un anello diviso o un tappo interno per distribuire la forza.'],
      ['Tensioni nel materiale', 'Sgrossa tutto, allenta, riserra piano e poi finisci.'],
      ['Pezzo alzato nella morsa', 'Batti il pezzo sulle parallele dopo il serraggio e controlla che non si muovano.']] }
  ];
  const OP_RIMEDI = [['', 'Tutti'], ['t', 'Tornitura'], ['f', 'Fresatura'], ['d', 'Foratura'], ['m', 'Maschiatura'], ['l', 'Filetti'], ['g', 'Gole']];
  const O = typeof module !== 'undefined' && module.exports ? require('./calcoli.js') : radice.Officina;
  const { piana, doppio } = typeof module !== 'undefined' && module.exports ? require('./lingua.js') : radice.Lingua;
  /** Cerca per lavorazione e parole (senza accenti, in italiano o nella lingua scelta): prima il titolo, poi cause e rimedi. */
  function cercaRimedi(op, testo) {
    const Q = piana(testo || '').split(/\s+/).filter(x => x.length > 1 || /[\u3040-\uffdc]/.test(x));   // in cinese, giapponese e coreano anche un segno solo e una parola
    return RIMEDI.filter(p => !op || p.op.includes(op)).map(p => {
      const tit = doppio(p.t) + ' ' + piana(p.parole), tutto = tit + ' ' + piana(p.en || '') + ' ' + p.r.map(x => x.map(doppio).join(' ')).join(' ');
      const intera = (t, q) => t.split(/[^\p{L}\p{N}]+/u).includes(q), en = piana(p.enT || '');
      // vince la parola intera nel titolo ("tap" = maschio, non "taper" = cono), poi un pezzo di parola nel titolo, poi il resto del testo
      const punti = q => (intera(tit, q) || intera(en, q) ? 4 : tit.includes(q) ? 2 : intera(tutto, q) ? 1 : 0);
      return { p, v: Q.length ? (Q.every(q => tutto.includes(q)) ? 1 + Q.reduce((s, q) => s + punti(q), 0) : 0) : 1 };
    }).filter(x => x.v > 0).sort((a, b) => b.v - a.v).map(x => x.p);
  }
  Object.assign(O, { RIMEDI, OP_RIMEDI, cercaRimedi });
  if (typeof module !== 'undefined' && module.exports) module.exports = O;
})(typeof self !== 'undefined' ? self : this);
