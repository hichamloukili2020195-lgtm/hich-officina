# Cronologia delle versioni

CNC Toolbox (fino alla 2.81 "Hich-Officina"): una voce per versione, la piu recente in alto.

## 2.83.0 - Aprire un file da un'altra app
**Novità**
- App Android: un file ricevuto per posta, in un messaggio o nell'archivio si apre con "Condividi" o "Apri con" e poi CNC Toolbox. Va da solo nella schermata giusta: programma, disegno DXF, copia dei dati, utensili, macro, materiali.
- Una foto mandata all'app: chiede se è un disegno (legge le quote) o un programma (legge le righe).
- Sul PC il file si trascina sulla pagina, da qualunque schermata. Con l'app installata dal browser funziona anche "Apri con".
- Se in quella schermata c'è già un lavoro, prima di sostituirlo lo chiede. Un PDF, un disegno di un altro formato o un file che non c'entra non si aprono, e l'app dice che cosa fare.
- "Scegli un file" in "Controlla un programma" riconosce anche i disegni DXF e le copie dei dati e li apre nella loro schermata.
- Un programma aperto da un file si salva con lo stesso nome (PEZZO 12.MPF), anche dopo averlo corretto o tenuto in "Programmi salvati". Alla macchina il nome del file va solo se la sua estensione dice il tipo di programma.
- Guida: come aprire un file arrivato per posta o in un messaggio.

**Errori corretti**
- Se Android chiudeva l'app mentre si sceglieva un file o si faceva la foto a un programma, il file o la lettura andavano persi. Ora l'app li ritrova appena si riapre.
- Un file trascinato per sbaglio sulla pagina faceva uscire dall'app.
- Tedesco: nell'editor "Annulla" era scritto minuscolo e il numero di righe usciva dal bordo sui telefoni stretti. Turco: tre scritte con la minuscola all'inizio.
- Non provato: telefono vero, macchina vera.

## 2.82.5 - Dati al sicuro con due schede aperte o un programma enorme
**Errori corretti**
- Con il sito aperto in due schede (o l'app installata e una scheda) la prima rimetteva i suoi dati vecchi: i programmi tenuti nella seconda sparivano e quelli eliminati tornavano. Ora le due si aggiornano da sole: programmi, pezzi, utensili, macro, materiali e impostazioni si uniscono voce per voce; il lavoro aperto resta quello della sua scheda.
- Con un programma molto grande aperto in "Controlla un programma" (circa 5 MB) l'app non salvava più niente: programmi e pezzi nuovi sparivano alla chiusura. Ora resta fuori solo il lavoro troppo grande, e lo dice.
- "Tieni" diceva "Salvato" anche quando nella memoria non c'era più posto: ora lo dice e non lo tiene per finta.
- App Android: un file enorme scelto per sbaglio (un video) chiudeva l'app. Ora c'è un limite: 20 MB, 300 per le copie dei dati, che hanno dentro le foto.
- Utensili importati da un altro telefono: con lo stesso utensile già in tabella con un altro numero T, toccandone uno si apriva l'altro.
- Creazione macro: con l'elenco cambiato nel frattempo si poteva salvare sopra a un'altra macro.
- Non provato: telefono vero, macchina vera.

## 2.82.4 - Programmi e disegni aperti dalla macchina
**Errori corretti**
- I file salvati dalle macchine e dai PC di officina con lettere accentate o segni come Ø e ° si aprivano con dei quadratini al loro posto, e salvandoli i segni erano persi. Ora l'app riconosce da sola come è scritto il file (una lettera = un byte, UTF-8, Unicode, tabelle russe, turche, arabe, cinesi, giapponesi e coreane) e lo riscrive com'era.
- Non si leggevano per niente, o davano un errore falso alla prima riga: i file con l'a capo di una volta (solo CR), quelli in Unicode, quelli con i segni di inizio e fine nastro e quelli scaricati dalla seriale con il bit di parità.
- I programmi con lettere accentate uscivano con due segni strani al posto di ogni lettera sullo schermo della macchina ("File .nc", "Salva in...", Condividi). Ora escono come quando li mandi alla macchina.
- "Scegli un file" sul sito nascondeva i file senza estensione (O0001) e con estensioni insolite.
- App Android, "Salva in...": se il telefono restava senza memoria mentre sceglievi la cartella, restava un file vuoto senza dirlo. Ora il programma si salva lo stesso.
- Turco e francese: nei commenti dei programmi sparivano la ı e la œ. I nomi in russo ora si scrivono con le lettere latine (prima sparivano).
- Disegni DXF: i nomi dei layer accentati passano giusti da un programma all'altro.
- Arabo: titoli ed elenchi allineati dalla parte sbagliata in otto schermate. Cinese: punteggiatura giusta in circa mille testi.

**Novità**
- "Controlla un programma" avvisa se ci sono lettere che molti controlli non leggono (Ø, à, °...) e le cambia con un tocco: Ø10 diventa D10, à diventa a.
- Se nel codice c'è una lettera russa o greca che si vede uguale a quella latina (Х al posto di X), un meno copiato da un documento o una cifra larga delle tastiere asiatiche, lo dice e lo corregge con un tocco.
- Non provato: telefono vero, macchina vera.

## 2.82.3 - File con il nome giusto, ricerca in ogni lingua
**Errori corretti**
- Importante, solo app Android: il pulsante "File .nc" scriveva "Salvato: O0001.nc" ma creava "O0001.nc.txt", e la volta dopo un altro file ("O0001.nc (1).txt"): in macchina si poteva portare il programma vecchio. Ora il nome è quello giusto. Se il file c'è già ed è diverso, l'app chiede se sostituirlo o tenerli tutti e due, e il messaggio dice il nome vero. **Guarda nella cartella Download/CNC Toolbox (e Hich-Officina) se hai file ".txt" doppi.**
- App Android: se il telefono restava senza memoria con l'app aperta, lo schermo diventava nero finché non la chiudevi. Ora si riapre da sola.
- Invio alla macchina: se non riusciva, il motivo era in inglese e parlava di porte e tempi ("failed to connect..."). Ora dice in parole semplici se la macchina non risponde, se l'indirizzo è sbagliato o se ha smesso di rispondere. Se all'indirizzo risponde un altro servizio lo dice subito.
- I messaggi lunghi in basso sparivano dopo due secondi: ora restano il tempo di leggerli.
- Con l'app in un'altra lingua la ricerca capiva solo le parole italiane. Ora trova schermate, calcolatrici, materiali, macro, problemi e codici con le parole della lingua scelta, anche senza accenti, e in cinese, giapponese e coreano basta un segno.
- Sempre in un'altra lingua, restavano in italiano i messaggi del telefono (salvataggio, foto, condivisione, invio), le scorciatoie dell'icona, e nome, gruppo e nota dei materiali di serie nella loro scheda.
- Arabo: i numeri con il segno, le tolleranze e le misure si leggevano girati ("0.5-", "25 x 60 x 100"). Ora sono dritti, anche nel foglio di attrezzaggio stampato.
- Arabo, hindi, cinese, giapponese e coreano: 22 testi avevano la virgola al posto del punto nei decimali.
- La data di programmi, pezzi e copie era quella di Greenwich: di notte in Italia, la mattina in Asia o la sera in America era il giorno sbagliato. Ora è quella del telefono, scritta come nella lingua scelta.
- Provato su un Android 14 simulato (salvataggio, file doppi, condivisione, invio non riuscito). Non provato: telefono vero, macchina vera.

## 2.82.2 - Nomi come li scrivi tu
**Errori corretti**
- Con l'app in un'altra lingua i nomi scritti da te cambiavano da soli ("Albero di trasmissione" diventava "Welle di trasmissione"). Ora pezzi, clienti, disegni, quote, utensili, macro, lavori, materiali tuoi e layer restano come li scrivi, in ogni schermata, nel foglio di attrezzaggio e nella scheda condivisa.
- Sempre in un'altra lingua, il pezzo nuovo, le quote, il materiale nuovo e il lavoro duplicato nascevano con testi in italiano, e l'etichetta con il codice QR e la tabella utensili condivisa avevano le parole in italiano. Ora sono nella lingua scelta.
- PDF del disegno: il cartiglio restava in italiano, e con l'app in russo, arabo, hindi, cinese, giapponese o coreano l'ultima riga diventava "?????". Ora è nella lingua scelta (in inglese dove le lettere non sono latine).
- Tornio, profilo con G42: quando il diametro finito era quasi uguale al grezzo, il programma finiva con un tratto di pochi millesimi, più corto del raggio della punta, e la macchina poteva fermarsi con un allarme. Ora il tratto si unisce all'uscita: il pezzo è lo stesso.
- La vista 3D restava vuota tornando nell'app, se intanto il telefono si era ripreso la memoria della grafica. Ora si ridisegna da sola.
- Parole lunghe tagliate a metà senza trattino su schermi stretti o con i guanti (soprattutto in tedesco e russo).
- Non provato: telefono vero, macchina vera.

## 2.82.1 - Icona nuova
- Icona nuova scelta dall'autore: la cassetta degli attrezzi con fresa, calibro, calcolatrice e programma. È la stessa sul telefono, nell'app, sul sito e nelle immagini dello Store.
- Non provato: telefono vero.

## 2.82.0 - Nome nuovo: CNC Toolbox
- L'app ora si chiama **CNC Toolbox**. È la stessa app: si aggiorna sopra quella vecchia e programmi, pezzi, utensili e impostazioni restano.
- Le copie di sicurezza fatte con il nome vecchio si aprono come prima.
- I file nuovi vanno in Download/CNC Toolbox; quelli già salvati restano nella cartella Hich-Officina.
- L'app è gratuita: tolto dall'app Android il sistema di pagamento, che non era usato.
- Sito e informativa sulla privacy: lo sviluppatore è **Hich Digital**, come sul Play Store.
- Non provato: telefono vero.

## 2.81.1 - Traduzioni a posto
**Errori corretti**
- Con l'app in un'altra lingua restavano in italiano la testata del controllo con un errore e più avvisi ("1 errore e 2 avvisi") e "giri/min" nel conto degli esercizi di Impara. Ora sono tradotti in tutte le lingue.
- Nelle note sotto il listato la parola "Fase" (e a volte la prima nota intera) restava in italiano quando una nota aveva più frasi.

## 2.81.0 - Controllo dei programmi più severo
**Errori corretti**
- Importante: traducendo per i due linguaggi non ISO un programma scritto a mano, un ciclo in G91 usciva con la profondità sbagliata, e K, L, smussi ,C e raccordi ,R sparivano senza avviso. Ora l'app dice quale riga non sa tradurre e non traduce. I programmi fatti dall'app non erano toccati. Se hai tradotto programmi tuoi con questi codici, ricontrollali.
- Simulazione: G52, G92, G68, G16, ripetizioni K e L dei cicli, smussi ,C e raccordi ,R (al tornio anche C e R senza virgola) erano ignorati o letti male. Ora si vedono nel posto giusto.
- G20 valeva solo dalla riga dopo e l'avanzamento in pollici al giro era sbagliato.
- G28, G30 e G53 non davano la salita: il rapido seguente sembrava un urto.
- Utensile prenotato (T2 da solo, poi M6 più avanti): i tagli e i tempi finivano sotto l'utensile sbagliato.
- Programmi scritti attaccati (G90G17, T1M06), M13, M14 e salti di blocco /2 letti male.
**Novità**
- Nuovi controlli: G43 dimenticato, G90 dimenticato dopo G91 G28, G90 G28 Z0 che passa dal pezzo, G40 mancante prima del cambio utensile o della fine, G41 senza D o su un arco, punto decimale dimenticato, passo della maschiatura che non torna con F e S, G97 senza S, smusso più lungo del tratto.
- Correzioni con un tocco: aggiungi il punto, G90, G43.
- Simulati anche G83 con I J K al posto di Q e l'angolo A al tornio.
- La spiegazione del programma legge smussi, raccordi e ripetizioni.
- Non provato: macchina reale e telefono vero. Alcuni codici cambiano da un controllo all'altro. Le traduzioni nuove non sono state riviste da persone di madrelingua.

## 2.80.0 - Impara
**Novità**
- "Impara" (in Archivio e nella home): 6 lezioni brevi. Giri e avanzamento, il primo programma di fresa, compensazione G41 e G42, sgrossatura al tornio con G71, controllare prima di lavorare, trova l'errore.
- 17 esercizi: i numeri cambiano ogni volta, "Mostra il conto" spiega come si arriva al risultato, "Prova adesso nell'app" apre la schermata già pronta.
- "Trova l'errore": sei programmi con uno sbaglio da toccare, la spiegazione e la riga corretta. Si possono aprire nel controllo.
- Quando il controllo di un programma trova un errore, sotto c'è la lezione che spiega come si evita.
- Ogni lezione ha un codice (V1, V2...): scritto nella ricerca apre la lezione. È lo stesso che si mostrerà nei video.
- I progressi restano sul telefono. Funziona senza rete.
- Non provato: telefono vero. Le traduzioni non sono state riviste da persone di madrelingua.

## 2.79.0 - Canale YouTube
**Novità**
- Link al canale YouTube dell'autore, con i video dell'app e della meccanica (in inglese): una voce nelle Impostazioni, un invito nella home una volta sola dopo tre giorni di uso, il link nel sito. Con il logo del canale.
- Già pronto per i video delle singole funzioni: quando ci sono, una telecamera in alto nella schermata e un pulsante nella guida aprono il video giusto.
- I video si aprono fuori dall'app: dentro l'app non cambia niente, non c'è pubblicità e funziona sempre senza rete. Aggiornate la privacy e le note legali.
- Non provato: telefono vero. Le traduzioni nuove non sono state riviste da persone di madrelingua.

## 2.78.0 - G83 al tornio
**Errori corretti**
- Tornio: con un ciclo di foratura non simulato (G81-G89) l'app avvisava, ma disegnava un rapido dentro il pezzo fino al fondo del foro. Ora il movimento finto non c'è più.
- G83 del tornio veniva lasciato com'era anche nel linguaggio con i cicli a nome, dove non esiste. Ora l'app lo dice e non traduce.
**Novità**
- G83 al tornio (foro frontale a beccate): simulazione, controllo, spiegazione e scheda del codice. La punta esce fino a R dopo ogni beccata, rientra a mezzo millimetro dal fondo e alla fine torna al punto di partenza.
- R cambia da un controllo all'altro: negativo è letto come distanza dal punto di partenza, positivo come quota. Con R negativo l'app scrive dove arriva il rapido nei due casi. Q senza punto è in micron, col punto in millimetri.
- Avvisi: rapido che arriva dentro il pezzo, beccata di pochi millesimi (di solito manca il punto), punta fuori dal centro, G80 dimenticato.
- Non provato: macchina reale. G84 e G85 del tornio e i cicli radiali restano non simulati.

## 2.77.1 - Archi con I e K nei cicli del tornio
**Errori corretti**
- G71 e G73: nel profilo gli archi scritti con I e K erano simulati come linee dritte nelle passate di sgrossatura. Ora sono uguali a quelli scritti con R (la finitura G70 era già giusta).
- M98 P30200 (ripetizioni e numero insieme: tre volte O0200) non trovava il sottoprogramma. Ora la simulazione e la spiegazione del programma lo leggono; se nel testo c'è davvero un O30200, vale quello.

## 2.77.0 - Raccordi quasi piatti
**Errori corretti**
- Importante: con un raccordo su due lati quasi in linea l'arco poteva essere più corto di un millesimo. Nel programma usciva un G2/G3 con l'arrivo uguale alla partenza, che per la macchina è un giro completo dentro il pezzo. Ora questi archi si tolgono e i lati si uniscono. Vale per fresa, tornio e disegni del CAD. I programmi con raccordi fatti con le versioni precedenti vanno ricontrollati o rifatti.
- Contorno interno: a volte l'entrata era su un raccordo cortissimo e la fresa mordeva la parete di qualche decimo. Ora entra in un punto con più spazio.
- Tasca con isole: tolto un tuffo inutile della fresa grande in un punto dove ci stava appena.
- Correttore di usura, lunghezza dalla faccia al tornio: "si recupera" e "troppo materiale tolto" erano scambiati. Il valore della correzione era giusto.
**Novità**
- Controllo dei programmi: avvisa se in mezzo a un contorno con compensazione c'è un giro completo, anche nei programmi fatti altrove.
- Non provato: telefono vero, macchina reale. La traduzione dell'avviso nuovo non è stata rivista da persone di madrelingua.

## 2.76.0 - Come si calcola
**Novità**
- "Come si calcola" sotto il risultato di quasi tutti i calcolatori: la formula, la formula con i tuoi numeri e il significato di ogni lettera. Così puoi rifare il conto con una calcolatrice e controllare l'app.
- Una prova nuova rifà migliaia di queste formule con un lettore indipendente e le confronta con il risultato mostrato.
**Errori corretti**
- Tornitura: con i giri limitati dalla macchina il volume di truciolo era calcolato con la velocità chiesta e non con quella vera, quindi usciva troppo alto.
- Spiegazione del programma: con l'utensile scritto con una variabile (T#1) si leggeva "TNaN". Ora si legge come è scritto.
- Circa 180 testi rari (messaggi di errore, finestre del CAD, titoli delle fasi, righe di aiuto dei codici) restavano in italiano in tutte le lingue: ora sono tradotti.
- In tedesco due nomi lunghi uscivano dalla casella del risultato.
- Non provato: telefono vero, macchina reale. Le traduzioni non sono state riviste da persone di madrelingua.

## 2.75.0 - Tutte le lingue complete
**Novità**
- Spagnolo, tedesco, francese, turco, russo, arabo, hindi, cinese, giapponese e coreano: tradotto tutto, anche le guide, le schede dei codici G e M, i problemi e rimedi, i messaggi del controllo e la spiegazione dei programmi. Prima circa metà dei testi si vedeva in inglese. In russo, arabo, hindi, cinese, giapponese e coreano i commenti dentro i programmi restano in inglese, perché i controlli leggono solo le lettere latine.
**Errori corretti**
- Alcuni titoli composti (per esempio "Albero h7", "Piastra" con la data, due lavorazioni nello stesso blocco) restavano in italiano anche in inglese.
- Parole lunghe in tedesco, russo e francese uscivano dai pulsanti, e in tre schermate la pagina scorreva di lato. Ora vanno a capo.
- Prove nuove: nessun testo in inglese nelle altre lingue, nessun numero scambiato di posto nelle traduzioni (assi, diametri, gradi), nessuna parola fuori dai pulsanti sui telefoni stretti.
- Non provato: telefono vero, macchina reale. Le traduzioni non sono state riviste da persone di madrelingua.

## 2.74.0 - Dodici lingue e più controlli prima della macchina
**Errori corretti**
- Un numero scritto per sbaglio (per esempio un miliardo al posto di un diametro) poteva bloccare l'app. Ora c'è un messaggio, e tutti i campi sono stati provati con numeri impossibili.
- Tornio: con troppe passate il programma non si crea più a metà, l'app lo dice.
- Memoria del telefono rovinata: l'app recupera l'ultima copia buona.
- Titoli tagliati sui telefoni più stretti: ora si rimpiccioliscono finché stanno interi.
**Novità**
- Lingue: spagnolo, tedesco, francese, turco, russo, arabo (da destra a sinistra), hindi, cinese, giapponese e coreano, oltre a italiano e inglese. Le cifre e i programmi ISO non cambiano. I testi non ancora tradotti si vedono in inglese.
- "Pronto per la macchina?": errori, utensili, corse e giri della tua macchina, e la lista delle cose da fare a mano. Prima di mandare in macchina un programma con errori l'app chiede conferma.
- Controllo dell'app: rifà dei calcoli con il risultato già noto e dice se tornano.
- Copie automatiche ogni giorno sul telefono, per tornare indietro.
- Annulla: dopo aver eliminato qualcosa si può rimettere.
- Valori insoliti: l'app avvisa quando la velocità o l'avanzamento sono fuori dal normale.
- Non provato: telefono vero, macchina reale. Le traduzioni non sono state riviste da persone di madrelingua.

## 2.73.1 - Simulazione dei contorni e inglese completo
**Errori corretti**
- Simulazione: nel lavoro guidato il contorno esterno con compensazione (G41) si vedeva tagliato troppo, come se la fresa entrasse nel pezzo. Il programma era giusto, era sbagliato il disegno. Ora il raggio della fresa è quello vero, anche nei programmi scritti a mano con il diametro nel commento dell'utensile.
- CAD fresa e CAD tornio: con un punto lontanissimo (una quota scritta male, o un DXF con un elemento fuori posto) l'app si bloccava. Ora no.
- App in inglese: nomi delle lavorazioni, note, tabella utensili, elenco dei pezzi, urti con la morsa e macro pronte restavano in parte in italiano.
- Problemi e rimedi: la ricerca mette prima la parola intera nel titolo.
- Pezzi e materiali: il campo di ricerca era piccolo, ora è largo quanto lo schermo.
**Novità**
- I commenti dentro i programmi ISO sono nella lingua scelta nell'app.
- Simulazione: il tasto di avvio diventa "Metti in pausa" per chi usa la lettura dello schermo.
- Non provato: telefono vero, macchina reale.

## 2.73.0 - Sedi, misure e fine della serie
**Errori corretti**
- Lavoro guidato, fresa: cambiando i giri del maschio l'avanzamento restava quello di prima, quindi il passo era sbagliato e il maschio si poteva rompere. Ora l'avanzamento segue i giri.
- Lavoro guidato, tornio: la Vc corretta a mano su foratura, centrino, maschio, alesatore e filetto non cambiava i giri. Ora li cambia, fino al massimo della macchina.
- Filettatura: un numero di passate enorme, scritto per sbaglio, bloccava l'app. Ora c'è un messaggio.
**Novità**
- Tabelle: sedi delle viti (foro passante, lamatura, svasatura), cave delle linguette e degli anelli elastici, con il disegno quotato. Si trovano anche dalla ricerca: M8, albero 30, foro 47.
- Linguette: la quota da leggere col calibro e quanto scendere dopo che la fresa ha segnato tutta la larghezza.
- Calcolatrice: posizione vera di un foro (anche col massimo materiale), blocchetti pianparalleli, emulsione del refrigerante, sporgenza e flessione dell'utensile. Nuovo gruppo Misura.
- Barra seno: sotto l'altezza ci sono i blocchetti da mettere.
- Contapezzi: a che ora finisce la serie, col tuo orario di lavoro, e il ritmo vero misurato dai tocchi.
- Non provato: telefono vero, macchina reale. Le misure delle norme sono state confrontate con più fonti, non con il testo delle norme.

## 2.72.0 - Isole e canali stretti senza sorprese
**Errori corretti**
- Tasche con isole: la finitura non guardava le altre pareti e, con un'isola vicina alla parete o a un'altra isola, la fresa poteva tagliare il pezzo anche di diversi millimetri. Ora il percorso vero della fresa si controlla contro tutte le pareti.
- Contorni con una rientranza più stretta della fresa: la fresa ci entrava lo stesso. Ora l'app sceglie una fresa che passa.
- Se la fresa scritta a mano non passa, il programma non si crea e l'app dice il diametro massimo.
- Isola a cavallo della parete della tasca: prima si tagliava via con un avviso soltanto, ora l'app si ferma.
**Novità**
- Ripresa della tasca: dove la prima fresa non arriva si passa con una più piccola, solo lì, e poi si finisce.
- Contorno e tasca nel CAD: sotto i dati c'è la fresa più grande che passa, con il tasto per usarla.
- Chiudi i profili: unisce le linee che quasi si toccano (meno di 0,5 mm), come succede con certi DXF.
- Il calcolo delle tasche con le isole è molto più veloce.
- Prove: a ogni rilascio la fresa si controlla contro pareti e isole su centinaia di disegni a caso.
- Non provato: telefono vero, macchina reale.

## 2.71.0 - DXF completi e entrate sicure
**Errori corretti**
- Profili interni stretti (ellissi, poligoni a punta): l'entrata con G41 poteva cominciare dentro il materiale. Ora, se nel punto di sempre la fresa non ci sta, si entra dove c'è spazio o perpendicolari alla parete; se la fresa è troppo grande l'app lo dice.
- Archi interni più stretti della fresa: l'app non diceva niente. Ora avvisa e, quando la fresa la propone lei, ne sceglie una che ci passa; la finitura della tasca si fa con una fresa più piccola.
- DXF: gli archi vicini ai 180° (teste delle asole inclinate) perdevano qualche centesimo; gli estremi appena diversi non sempre si univano; i pezzi disegnati due volte si contavano due volte.
- Importa DXF: il disegno di prova non si mescola più con il file, e quello che non è stato letto resta scritto.
**Novità**
- DXF: si leggono ellissi, spline e blocchi (ripetuti, ruotati, specchiati, uno dentro l'altro). Le curve diventano archi tangenti entro 0,005 mm.
- DXF: si riconoscono i layer spenti, il foglio di stampa, le unità più comuni e i cerchi disegnati in due metà.
- Prove: curve e blocchi a caso confrontati con la formula, entrate a caso controllate una per una.
- Non provato: telefono vero, macchina reale, file di ogni programma di disegno.

## 2.70.0 - Modifica in blocco, costo del pezzo e calcoli per la serie
**Errori corretti**
- Una copia di sicurezza rovinata, o una memoria del telefono danneggiata, poteva rompere le schermate, anche la home, senza rimedio. Ora i dati che non tornano si scartano e il resto si salva.
- DXF: gli archi molto larghi si salvavano con il raggio arrotondato (differenze di qualche centesimo).
- Più pezzi sulla tavola: i numeri scritti senza punto restano senza punto, perché certe macchine leggono X50 e X50. in modo diverso.
**Novità**
- Modifica in blocco (Controlla, o dal listato): specchia per il pezzo destro o sinistro, sposta lo zero, ruota, giri e avanzamenti in percentuale, numero utensile, righe N. L'app simula prima e dopo e controlla che i movimenti tornino; i filetti restano al passo giusto.
- Costo del pezzo (Calcola): materiale dal peso, tempo anche da un programma salvato, attrezzaggio, scarto e ricarico, con la tabella dei prezzi per quantità.
- Calcolatrice: fresa a sfera (diametro che taglia e cresta), passata laterale leggera, catena di quote, Cp e Cpk della serie.
- Prove: memoria rovinata a caso su tutte le schermate, file DXF a caso.
- Non provato: telefono vero, macchina reale.

## 2.69.0 - Più pezzi sulla tavola e linguaggi delle macchine corretti
**Errori corretti** (importante: chi usa i programmi nel linguaggio a dialogo o a cicli li rifaccia)
- Linguaggio a dialogo: gli archi si perdevano e la correzione raggio usciva sempre R0. Ora ci sono archi, eliche e RL/RR; dopo il cambio utensile le quote si riscrivono e i fori partono dalla quota giusta.
- Linguaggio a cicli: archi con il raggio, sosta in secondi, correttore D1. I cicli fissi del tornio (G70-G76) lì non esistono: ora l'app lo dice invece di dare un programma che non funziona.
- Regole personali: il punto decimale resta (X50. e non X50, che certe macchine leggono 0,05).
- Una riga che non si può tradurre ferma la traduzione: niente programmi incompleti.
- Maschiatura: avanzamento esatto, passo per giri, senza arrotondare.
- Simulazione: una quota impossibile, un ciclo che non finisce mai o movimenti lontanissimi dal pezzo bloccavano l'app. Ora dice la riga da correggere.
- Lettura dalla foto: nel linguaggio a dialogo si perdevano le righe del centro dei cerchi.
**Novità**
- Più pezzi sulla tavola: dal programma di fresa di un pezzo a quello di tutta la tavola, a passo fisso o ognuno con la sua origine (da G54 a G59). Ogni utensile lavora tutti i pezzi prima del cambio: 6 utensili su 6 pezzi fanno 6 cambi invece di 36. L'app controlla che ogni pezzo abbia gli stessi tagli.
- Prove: ogni programma tradotto si rilegge e si confronta con l'ISO, movimento per movimento; programmi rovinati a caso.
- Non provato: telefono vero, macchina reale.

## 2.68.0 - Caccia agli errori e calcoli da banco
**Errori corretti** (trovati con disegni, programmi e tocchi a caso)
- Una misura scritta male (per esempio 99999) poteva bloccare il lavoro guidato, anche riaprendo l'app. Ora esce un messaggio che dice quale misura correggere.
- Tornio: con passate molto piccole il programma si fermava a metà senza dirlo. Ora l'app avvisa e non dà un programma incompleto.
- Una misura lasciata vuota non può più finire nel programma come testo sbagliato.
- Spianatura: dalla seconda passata la fresa scendeva in rapido sotto la faccia (fuori dal pezzo). Ora scende in lavoro.
- Tasca libera: con angoli stretti come la fresa mancava il giro lungo le pareti e restavano creste per la finitura.
- Tasca rettangolare: con passo laterale oltre l'80% restavano punte di materiale negli angoli.
- Simulazione: le isole erano segnate come materiale da togliere; un programma con la sola foratura al tornio non si vedeva.
- Se una schermata va in errore c'è il tasto per azzerare i suoi campi.
**Novità**
- Calcoli da banco: filetto sui tre fili con limiti 6g, eccentrico sulle 3 griffe, esagono o quadro dal tondo, coppia di serraggio viti, centro da tre punti, taglio delle barre.
- Calcolatrice divisa in tre gruppi (Taglio, Banco, Geometria): tutti i tasti in vista.
- Prove: a ogni rilascio anche disegni a caso, programmi a mano a caso e interfaccia toccata a caso.
- Non provato: telefono vero, macchina reale.

## 2.67.0 - Funzioni da bordo macchina e lavoro guidato più sicuro
**Errori corretti** (trovati provando migliaia di pezzi a caso: programma, simulazione, confronto col disegno)
- Tornio: gole e filetti dietro a un diametro più grosso ci passavano dentro in rapido. Ora l'utensile arriva da sopra, e il filetto parte subito prima del tratto da filettare. Se non c'è spazio l'app lo dice.
- Tornio: alesatore e troncatore potevano avere lo stesso numero T; gole di larghezza diversa chiedevano lame diverse con lo stesso T.
- Tornio: con i cicli, un profilo che torna più piccolo verso il mandrino dava un G71 che non ci entra. Ora si sgrossa a passate.
- Fresa: gli angoli delle tasche con raggio più grande della fresa venivano più stretti del disegno. Ora si fanno ad arco.
- Spigolo più grande del tratto, diametro con tolleranza più grosso del grezzo, raggio degli angoli troppo grande: messaggio chiaro invece di un programma sbagliato.
- Simulazione: troncatura, gole interne, punte a inserti e fori ciechi maschiati o alesati si vedono come vengono davvero.
**Novità**
- Correttore di usura: dalla misura trovata al valore da scrivere in macchina (X, Z, D, H), puntando al centro della tolleranza. Anche per il cilindro che viene conico. Si apre anche dal controllo misure del pezzo.
- Riparti da metà programma: utensile rotto o macchina ferma, scegli la riga e l'app prepara utensile, giri, origine, G43 e avvicinamento. Controlla da sola che i tagli siano gli stessi del programma intero.
- Problemi e rimedi: 19 problemi di lavorazione con cause in ordine e cosa provare, anche dalla ricerca.
- Contapezzi: pezzi fatti, tempo che manca e avviso quando cambiare il tagliente.
- Tutto anche in inglese e nella guida.
- Prove: 250 pezzi a caso a ogni rilascio, una prova per ogni errore corretto e per ogni funzione nuova.
- Non provato: telefono vero, macchina reale.

## 2.66.0 - Lato B completo, disegni letti meglio, inglese completo
**Errori corretti**
- Lavoro guidato (tornio): "Ripristina l'ultimo eliminato" non faceva niente. Ora rimette il tratto, anche sul lato B.
- Lato B: filetti e gole scritti sui tratti si perdevano nel programma.
- Pulsante "Correggi tutto" schiacciato e titolo delle tabelle sopra la descrizione. Accenti mancanti nelle schede dei codici.
**Novità**
- Lato B del tornio come il lato A: tratti con cono, arco, filetto, gola, tolleranza e spigolo, foro in asse e lavorazioni interne. Il disegno mostra il pezzo finito intero.
- Dal disegno al pezzo: le quote prese dalla stessa origine diventano le lunghezze dei tratti; Ø con tolleranza maiuscola (H7) è un foro e diventa alesato; un pezzo più stretto alle due estremità si divide da solo in lato A e lato B; le foto capovolte si leggono.
- Inglese completo: controllo, correzioni, spiegazione riga per riga, note dei calcoli, schede dei codici G e M, foglio di attrezzaggio; decimali con il punto nelle spiegazioni.
- Immagini nuove per il negozio, in italiano e in inglese.
- Prove: lato B con foro, filetto e ripristino, quote dalla stessa origine, divisione dei lati, testi inglesi di controllo, spiegazioni e codici senza parole italiane.
- Non provato: telefono vero (foto capovolte comprese), macchina reale.

## 2.65.0 - Pronti per il lancio: errori, grafica e facilità d'uso
**Errori corretti**
- Giri: non scendevano mai sotto 100, quindi un pezzo grande al tornio o un alesatore grande riceveva giri troppo alti (Ø300 a Vc 50: 53 giri, non 100). Ora sono quelli giusti.
- Tornio: gola, filetto, troncatura e gole interne prendevano il primo inserto della tabella, anche quello da sgrossare. Ora serve l'utensile adatto (dal tipo o dal nome); se manca, l'app propone un numero libero e lo segnala.
- Numeri T proposti: mai su un posto già occupato nella tabella; nella piastra ogni punta e ogni maschio ha il suo numero. Il maschio della tabella vale solo con lo stesso passo. Al tornio punta e maschio non hanno più lo stesso T.
- Programmi ISO: nomi con accenti o simboli (Ø, °, –) diventano caratteri semplici, quelli che la macchina capisce.
- Android: il tasto indietro chiude prima tastierino, finestre e ricerca; funziona anche sui telefoni nuovi. Se la pagina si blocca l'app si riapre invece di chiudersi.
**Novità**
- Sei materiali nuovi: acciaio automatico AVP, ghisa grigia, ghisa sferoidale, F44, titanio, rame (26 in tutto).
- Utensili nuovi con i loro dati: fresa a inserti, fresa ad alto avanzamento, punta HSS-Co, inserto da finitura, inserto per filettare, lama per gole e troncatura. La punta HSS vale anche nei programmi dei fori (cono a 118°).
- Calcolo rapido: i diametri di tutti i giorni a un tocco.
**Grafica e uso**
- Titoli interi su tutte le schermate, home più compatta, tema chiaro rifatto, interruttori tutti uguali, zone da toccare più grandi, testi non più tagliati.
- Schermate vuote con i pulsanti per cominciare. Accenti giusti in tutta l'app. Numeri senza il punto delle migliaia, che in officina sembra una virgola.
- Informativa sulla privacy corretta: dice quali dati tecnici invia il componente che legge il testo dalle foto. Testi per il negozio rifatti, in italiano e in inglese.
- Prove: giri bassi, utensili del tornio, numeri T, dati nuovi, caratteri dei programmi (5.399 combinazioni), tasto indietro, titoli a 320 pixel, tema chiaro. La prova dell'interfaccia gira divisa in parti.
- Non provato: telefono vero, macchina reale. I dati di taglio nuovi sono indicativi.

## 2.64.1 - Dal disegno: il pezzo si corregge prima di crearlo
- In "Dal disegno al pezzo" (tornio) la lista del pezzo e fatta di campi: per ogni tratto Ø, lunghezza, passo del filetto, tolleranza, spigolo (C1, R0,5) e gola di scarico; tratti da aggiungere e togliere; smusso di testa; foro in asse liscio, filettato (maschio: Ø, passo, profondita) o alesato. "Crea il pezzo" usa i valori corretti; "Ripristina dalle quote" torna a quelli letti.
- Un filetto letto dentro un diametro (M8 nel Ø16) diventa il foro filettato in asse del pezzo.
- Prove: valori letti nei campi, lunghezza corretta, tratto aggiunto con lo spigolo, foro filettato con passo e profondita fino al lavoro guidato.
- Non provato: telefono vero.

## 2.64.0 - Grafica in rilievo
- Stile 3D "metallo in rilievo": le schede delle funzioni e gli ingressi della home sono lastre spesse con il bordo del colore del gruppo, un riflesso lucido in alto e una leggera spazzolatura; si abbassano al tocco. Icone metalliche bombate del colore del gruppo. Pannelli e risultati in rilievo, pulsanti come tasti veri, campi incavati, testata e barra in basso come profilati. Anche nel tema chiaro; con "riduci animazioni" niente movimento.
- Non provato: telefono vero.

## 2.63.1 - Dal disegno: misure lette meglio
- Corretto: "M8" da solo diventava anche una "Tolleranza M8". Ora e solo il filetto.
- Corretto: lo smusso di testa era il primo letto (per esempio il 10x45° vicino al mandrino); ora e quello scritto piu vicino alla testa (lo 0,5x45° sul lato del filetto).
- Il Ø letto come Φ o φ si riconosce; nelle scritte in verticale (i diametri delle viste) anche lo zero o la O letti al posto del Ø (040 -> Ø40).
- Un filetto scritto dentro un diametro piu grande e nello stesso punto (M8 nel Ø16) diventa un foro filettato interno, con l'avviso, e non un tratto Ø8 sbagliato.
- Se si trova un solo diametro ma piu lunghezze, l'app lo dice e propone "Aggiungi una quota" o il profilo "A tocchi".
- Prove: M8 senza tolleranza, Φ e φ, Ø verticali letti come 0 o O, smusso di testa piu vicino alla testa, filetto interno, avviso dei diametri mancanti.
- Non provato: la lettura vera del telefono su disegni capovolti (dipende dal riconoscimento del testo del telefono).

## 2.63.0 - Simulazione per utensile
- **Pezzo colorato per utensile**: nella vista 3D ogni utensile ha il suo colore sulla parte che ha lavorato (tornio e fresa), l'acciaio grezzo resta grigio. Il pulsante nelle opzioni passa ai colori di prima (metallo al tornio, profondita alla fresa).
- **Spire dei filetti**: al tornio i filetti gia fatti (G32, G76, G92) si vedono con l'elica al passo del filetto.
- **Percorso dell'utensile anche nel 3D del tornio** (taglio azzurro, rapidi arancio), come alla fresa.
- **Barra del tempo per utensile** sopra il cursore: un pezzo per utensile (T1, T2...), largo quanto il suo tempo e con il suo colore; gli errori del controllo sono segni rossi; un tocco porta la simulazione in quel punto.
- **Errori sulla riga**: nel programma della simulazione le righe con un errore sono in rosso (avvisi in giallo); quando la simulazione ci arriva il commento mostra il messaggio.
- Il materiale ricorda quale utensile ha tolto ogni parte (anche tornando indietro); i movimenti di filettatura portano il passo.
- Prove: utensile per ogni parte tolta (tornio e fresa, avanti e indietro), filettature segnate, barra del tempo, segni degli errori, tocco sulla barra, riga in rosso e commento, pulsante dei colori.
- Non provato: telefono vero (velocita del 3D con i colori su telefoni vecchi).

## 2.62.0 - Piu colore: ogni gruppo il suo
- Ogni gruppo ha il suo colore: Disegna blu, Controlla verde, Calcola arancio, Archivio viola. Le schede delle funzioni hanno il bordo e l'icona del colore del gruppo e una sfumatura; la barra in basso e la testata prendono il colore del gruppo della schermata aperta. Anche nel tema chiaro.
- Prove: il gruppo della schermata, colori diversi tra i gruppi, la home senza gruppo.
- Non provato: telefono vero.

## 2.61.0 - Profilo a tocchi e piu misure riconosciute nella foto
- **Profilo a tocchi** (Dal disegno al pezzo, tornio: "A tocchi (solo quote)"): il profilo si costruisce senza ripassare, tratto per tratto dalla testa al mandrino. Per ogni tratto tocchi il campo e poi il puntino giallo della quota: il campo dopo si sceglie da solo; le misure si possono anche scrivere. Tratti: **cilindro** (Ø e lunghezza; un filetto toccato porta anche il passo, un Ø con tolleranza la tolleranza), **cono** (due dati su tre: Ø alla fine, lunghezza, mezzo angolo), **arco** (Ø alla fine, lunghezza, raggio, concavo o convesso). Alla fine di ogni tratto: spigolo vivo, **smusso con qualsiasi angolo** (2x30°) o raccordo; smusso sulla testa. Anteprima del profilo e "Apri nel disegno del tornio". Per i disegni complessi resta "Ripassa il profilo".
- **Piu misure lette dalla foto**: smussi con qualsiasi angolo (2x30°, 30°x2) e C1; raggi di sfera (SR10); filetti trapezi (Tr20x4), gas (G1/2), sinistri (LH) e con la classe (M12x1.5-6g); conicita scritta (conicita 1:10 o con il simbolo del cono: 1:10 da sola resta una scala).
- Corretto: aprendo nel disegno del tornio un profilo dalla foto, smussi e raccordi sugli spigoli non passavano.
- Smusso "a x angolo": a lungo l'asse, a·tan(angolo) sul raggio; tra un tratto dritto e una spalla diventa due punti, a 45° resta lo smusso dello spigolo.
- Prove: lettura delle misure nuove; profilo a tocchi (cilindri, filetto e gola, tolleranza, raccordo, cono con lunghezza o angolo, archi concavo e convesso, smusso 2x30°, errori chiari); interfaccia a tocchi con il dito sui puntini fino al disegno del tornio. Testi anche in inglese.
- Non provato: telefono vero, disegni veri con queste quote.

## 2.60.1 - Quote gialle: si scelgono con un tocco
- Corretto: le quote gialle non si riuscivano a scegliere. Ora basta **toccare il puntino** (senza premere altro): la quota e scelta e poi tocchi la linea verde. Il puntino e piu grande (cerchio bianco) e **ha il valore scritto accanto**; l'area del tocco e di 26 pixel dello schermo. Un tratto a mano libera che parte vicino a un puntino resta un tratto.
- Il testo di aiuto del passo 3 spiega come fare; "Usa le quote gialle" resta per chi vuole il modo fisso.
- Prove: tocco di dito vero sul puntino (un po' fuori centro) senza premere il pulsante, poi sulla linea, scelta tra diametro e lunghezza.
- Non provato: telefono vero.

## 2.60.0 - Cambio lingua: italiano e inglese
- **Lingua** nelle Impostazioni (la prima voce): Automatica (segue il telefono), Italiano, English. La pagina si ricarica nella lingua scelta; i dati restano.
- **Come funziona**: `lingua.js` traduce quello che compare sullo schermo con un dizionario per lingua (`lingua_en.js`, circa 2400 voci): menu, pulsanti, campi, messaggi del controllo, spiegazioni delle righe, calcoli, tabelle. Un testo senza traduzione resta in italiano, mai un buco. I numeri nei testi si gestiscono con modelli (`Riga {}` -> `Line {}`), le note lunghe si traducono frase per frase. In inglese anche i numeri usano il punto decimale.
- **Non ancora tradotto** (resta in italiano): le schede lunghe dei codici G e M, la guida, parte delle note delle tabelle, le scritte disegnate sul disegno (quote, cartiglio), il sito (index, guida, novita, privacy). I programmi e i commenti dell'utente non si toccano.
- Aggiungere una lingua: un file `lingua_xx.js` e una riga in `LINGUE`. Per vedere cosa manca: `LINGUA_MANCA=1 node prove/lingua.js`.
- Prove: traduzione esatta, a modelli e frase per frase; coerenza del dizionario (segnaposto); tutte le schermate in inglese senza errori; barra e menu tradotti; cambio dalle Impostazioni (italiano, inglese, automatica); lingua senza dizionario = italiano.
- Non provato: telefono vero; un madrelingua che rilegga le traduzioni (termini d'officina da controllare).

## 2.59.0 - Quote gialle per correggere il profilo dalla foto; la cava si scava
- **Ripassa il profilo, quote gialle**: nuovo pulsante "Usa le quote gialle". Si vedono i valori accanto ai puntini; si tocca una quota e poi la linea verde a cui si riferisce. Su una linea orizzontale la quota e un diametro o una lunghezza (se e un numero senza simbolo scegli tu), su un arco e un raggio. La quota assegnata vale piu di ogni altra e corregge il profilo (i punti dopo si spostano); con due o piu quote la scala del disegno si ricalcola da quelle. Le quote assegnate restano nell'elenco e si tolgono con la X.
- **Corretto, la cava non si vedeva nella simulazione**: la sgrossatura a passate scava ora le gole a tasche (livello per livello, tra le flange) invece di lasciarle alla finitura; il programma per il tornio le include. Il ciclo G71 (tipo I) non le scava e lo dice (avviso). Il profilo con sottosquadri resta come prima, con avviso.
- **Corretto, simulazione del materiale**: un movimento in X verso l'esterno lungo la parete di una spalla (la finitura) veniva preso per una gola e toglieva la spalla (flangia sparita in 3D).
- Prove: quote assegnate (diametro, lunghezza, raggio, scala, tratto non piu trovato), interfaccia delle quote gialle (scelta, diametro/lunghezza, togli), cava tra due flange nel materiale, profilo senza gole invariato.
- Non provato: telefono vero; tasche piu strette della lama non si controllano.

## 2.58.1 - Versione per i tester con tutte le funzioni aperte
- L'APK e l'AAB si costruiscono ora in due modi: **senza** la variabile del repository `PRO_BLOCCO` (il caso normale, per ora) tutte le funzioni sono aperte, come sul sito: e il pacchetto da dare ai tester del test chiuso. Con `PRO_BLOCCO=1` (GitHub, Impostazioni, Variabili) le funzioni Pro si bloccano e si pagano: e quella del negozio.
- Il ponte Android dice alla pagina se e la versione di prova (`proLibero`); la pagina allora non mostra ne blocchi, ne badge PRO, ne il riquadro di acquisto.
- La nota della release "apk" dice quale dei due modi e stato costruito.
- Prove: versione di prova con tutto aperto (schermate, menu, Impostazioni).
- Non provato: compilazione dell'APK (la fa il lavoro automatico).

## 2.58.0 - Hich-Officina Pro
- **Acquisto unico "Pro"** con Google Play Billing (libreria ufficiale `billing` 8.0.0, Apache 2.0, nell'APK). Prodotto da creare in Play Console: ID `pro`, acquisto una tantum.
- **Cosa sblocca**: simulazione 3D vera con materiale, percorso e confronto col disegno; lettura da foto; lavoro guidato e CAD (fresa e tornio, dal disegno al pezzo); editor dei programmi; simulazione dei cicli del tornio (G71-G76, G90, G92, G94).
- **Resta sempre gratis**: calcoli di taglio, tolleranze, filetti, tabelle, materiali, codici G e M, programma ISO a mano, controllo e simulazione 2D (anche isometrica), macro, pezzi, utensili.
- **Schermata Pro**: elenco di cosa si sblocca, prezzo preso da Google Play, "Sblocca Pro" e "Ripristina l'acquisto"; in Impostazioni lo stato di Pro. Le funzioni Pro hanno il segno PRO nel menu; la scheda "3D PRO" della simulazione porta all'acquisto.
- **Il blocco c'e solo nell'APK con il pagamento**: il sito e gli APK vecchi restano completi. Senza rete vale l'ultimo acquisto riconosciuto; dopo un rimborso Pro si chiude.
- Prove: schermate chiuse e aperte dopo l'acquisto, pulsanti che chiamano Google Play, menu, gratis che resta gratis, editor, foto, 3D, cicli del tornio con e senza Pro, senza rete e rimborso (con un finto Google Play).
- Non provato: il pagamento vero (serve il prodotto in Play Console e un tester) e la compilazione dell'APK (la fa il lavoro automatico). Il controllo e solo sul telefono: un APK modificato lo aggira.

## 2.57.0 - Tutti i cicli fissi del tornio nella simulazione
- **G73** (ripetizione del profilo): si simulano le R passate, ognuna il profilo spostato; la prima di U (sul raggio) e W in piu, l'ultima sul sovrametallo del secondo blocco.
- **Avviso G73 da barra**: se tra il punto di partenza e il profilo c'e molto piu materiale di U, l'app avvisa che la prima passata entra troppo (G73 e per grezzi gia sagomati) e propone il valore di U o di sgrossare prima con G71.
- **G90** (cilindratura, anche conica con R), **G92** (filettatura) e **G94** (sfacciatura, anche conica con R): si simulano e si ripetono nelle righe dopo con solo il nuovo X o Z, fino a G0/G1/G2/G3 o G80.
- Senza X e Z restano quello che erano: G90 quote assolute, G94 avanzamento al minuto, G92 S limite dei giri. Anche `G90 G0 X.. Z..` resta un rapido in quote assolute.
- Codici G e M: le schede G73, G90, G92 e G94 del tornio hanno l'esempio da simulare.
- Corretto: la spiegazione riga per riga di questi cicli (il G73 sembrava un rapido, la riga "X38" dopo un G90 un rapido, il G92 con X e Z un limite dei giri, il G94 con X e Z l'avanzamento al minuto). Sul tornio G98/G99 si spiegano come avanzamento al minuto / al giro (prima: "torna al piano R", che vale per la fresa).
- Prove: passate del G73 e sovrametallo, avviso da barra, G90 cilindrica e conica, G94, G92 e G92 S, G90 con G0, esempi delle schede, spiegazione delle righe.
- Non provato: macchina reale. I cicli possono cambiare un po da un controllo all'altro (ritorni, smussi di uscita del filetto): vale il manuale della macchina.

## 2.56.0 - File divisi (l'app non cambia)
- `calcoli.js` (999 righe): i programmi del tornio passano in `tornio.js`; `calcoli.js` resta con formule, materiali, dati di taglio e tolleranze (447 righe).
- `schermi_iso.js` (598 righe): la simulazione passa in `schermi_simula.js`; restano listato e apertura (313 righe).
- `schermi_lavoro.js` (608 righe, molto lunghe): il disegno del pezzo passa in `lavoro_disegno.js`, i passi Forma, Lavorazioni e Programma in `lavoro_passi.js`; restano la struttura e il passo Grezzo (187 righe).
- Nessuna funzione cambiata: le prove di sempre passano tutte uguali.
- Prova nuova: ogni file dell'app e nella lista per l'uso senza rete.

## 2.55.0 - Simulazione piu ordinata
- **Una barra sola** sotto la vista con sette comandi alti uguali: inizio, riga prima, passo indietro, avvia (in evidenza), passo avanti, riga dopo, fine. I pulsanti delle righe hanno la scritta "riga".
- **Opzioni raccolte**: materiale, percorso e sezione del 3D, centro fresa con il raggio e confronto col disegno stanno in un pannello che si apre con il pulsante accanto alle viste (3D, Dall'alto, Di fronte). Aperto o chiuso, resta come lo lasci. I pulsanti non coprono piu la vista 3D.
- La velocita sta accanto alla riga di stato.
- Prove: sette comandi nella barra alti almeno 48 px, apertura e chiusura delle opzioni, nessuno scorrimento orizzontale.
- Non provato: telefono vero.

## 2.54.0 - Editor dei programmi
- **Editor nuovo** (libreria CodeMirror 6, approvata dall'utente, MIT, in locale: si carica solo quando serve) in "Controlla e simula", nella modifica di un programma e nelle macro: colori per G, M, T, commenti e variabili, numeri di riga, riga attiva, Annulla e Ripeti.
- **Suggerimenti dei codici** mentre si scrive: G8 propone G80, G81, G82, G83... con il titolo (fresa o tornio secondo la macchina).
- **Errori sulla riga**: il controllo del programma segna in rosso gli errori e in giallo gli avvisi direttamente sulla riga, con la spiegazione al tocco.
- Impostazioni, Programmi: l'editor si puo spegnere (resta il campo di testo di prima, utile su telefoni vecchi).
- Licenza in `docs/LICENZE_TERZI.md`; si ricostruisce con `node tools/editor.js`.
- Prove: editor non caricato all'avvio, suggerimenti fresa/tornio, testo che passa tra campo ed editor nei due sensi, errore segnato, Annulla/Ripeti, editor spento.
- Non provato: telefono vero (tastiera del telefono e suggerimenti).

## 2.53.0 - Simulazione 3D della fresa piu realistica
- Il grezzo in 3D e ora una superficie unica (facce lisce e pareti nette, metallo opaco, colore per profondita) al posto delle colonne: niente piu righe che sfarfallano, spigoli che si leggono.
- La fresa ha la parte che taglia con due eliche, il gambo lucido e, per punte e centrini, la punta a cono.
- Il percorso gia fatto dall'utensile si vede in 3D (taglio azzurro, rapidi arancio); il pulsante "Percorso: si/no" lo spegne e la scelta resta.
- Prove: superficie di un grezzo di prova (facce, pareti, foro passante), pulsante del percorso.
- Non provato: telefono vero (velocita su telefoni vecchi).

## 2.52.0 - Piu bella da vedere e da usare
- Le schermate entrano con una dissolvenza leggera; i pulsanti rispondono al tocco; i campi attivi hanno un alone; la scheda attiva in basso ha il segno in alto; ombra sui pannelli; le voci lunghe dei menu a tendina finiscono con i puntini; margine sopra i campi (non finiscono sotto la testata o la barra). Con "riduci animazioni" tutto resta fermo.
- Prove: segno sulla scheda attiva, pulsanti alti almeno 44 px, dissolvenza, nessuno scorrimento orizzontale.
- Non provato: telefono vero.

## 2.51.2 - Ripassa il profilo: lo zoom con due dita non fissa piu l'asse
- Corretto: al passo "Tocca l'asse", ingrandendo la foto con due dita il primo dito appoggiato fissava l'asse in quel punto. Ora l'asse (e il tocco di "Scrivi una misura") vale quando si alza il dito, e solo se non si sono usate due dita e il dito non e scivolato.
- Prove: zoom con due dita al passo dell'asse.

## 2.51.1 - Dal disegno: richiami riconosciuti anche con le quote scritte da sole
- Corretto: su un disegno con i richiami numerati (1, 2, 3...) e quote lineari scritte da sole (25, 20, 60), i numeri dei richiami non venivano riconosciuti e finivano tra le quote. Ora si cerca la serie 1..N dei richiami e si scartano solo quei numeri; le quote piu grandi restano quote.
- Prove: richiami 1-8 insieme alle quote 25, 20, 60.

## 2.51.0 - Codici G e M: una scheda per ogni codice
- **Codici G e M** (Controlla): oltre 70 codici, ognuno con cosa fa, se resta attivo o vale solo in quella riga, come si scrive, le lettere e cosa vogliono dire, un esempio e l'attenzione da avere. Fresa e tornio separati: i codici che cambiano significato (G73, G74, G76, G90, G92, G94, G98, G99) hanno due schede.
- Ricerca per codice (G83, g 01, G56 porta alle origini G54...G59) o per parola (foratura, raggio); filtro Fresa / Tornio; elenco a gruppi (movimenti, compensazioni, origini, cicli della fresa e del tornio, giri e avanzamenti, macro e sottoprogrammi, mandrino, funzioni speciali); preferiti con la stella; scheda delle lettere (X, U, I J K, R, Q, P, #...).
- **Simula l'esempio**: l'esempio di ogni codice si apre nel simulatore con l'inizio e la fine del programma per la macchina giusta; oppure si copia.
- La ricerca della home porta alla scheda del codice (con fresa e tornio, se cambia significato); la tabella dei codici in Tabelle viene dalla stessa lista.
- La spiegazione riga per riga conosce i codici nuovi (G68, G16, G61...). Corretto: nelle righe con G68, G52 e G10 le quote X Y sono dati (centro, spostamento, valori), non un movimento.
- Prove: ogni scheda completa, nessun codice ripetuto per la stessa macchina, tutti gli esempi simulabili passano nel simulatore e nel controllo senza errori; ricerca; interfaccia: dalla home alla scheda, simulazione, filtri, preferiti, lettere.

## 2.50.0 - Ripassa il profilo: filetti, gole e tolleranze sul profilo del tornio
- **Filetti**: un filetto letto sul disegno (M20x1,5, M12) che torna con il diametro di un tratto va su quel tratto, con la famiglia giusta (metrico grosso o fine). Se ci sono piu quote che tornano (un M20 e un Ø20 da un'altra parte), vince quella scritta piu vicino al tratto, sopra o sotto l'asse.
- **Gole**: una gola ripassata sul profilo (gradino giu, tratto stretto, gradino su) diventa la gola di scarico alla fine del cilindro, con larghezza e, senza filetto, profondita sul raggio; anche in mezzo a un cilindro. Un filetto con una spalla dopo e senza gola disegnata riceve la gola proposta (2 passi, almeno 3 mm). Le gole si dicono nei dubbi: vanno controllate sul disegno.
- **Tolleranze**: la tolleranza di un diametro (Ø30 h6) passa sul tratto.
- Tutto va nel disegno del tornio, sulla linea del tratto, come se l'avessi scelto dal foglio della linea.
- Corretto: una gola piccola ripassata poteva essere presa per un arco; ora un arco vero non ha spigoli a 90 gradi.
- Prove: filetto con gola ripassata, gola in mezzo a un cilindro, filetto grosso con gola proposta, quota piu vicina che vince; interfaccia: filetto e gola fino al disegno del tornio.

## 2.49.0 - Dal disegno al pezzo: ripassa il profilo sulla foto, quote lette meglio
- **Ripassa il profilo** (nuovo, consigliato): sulla foto del disegno tocchi l'asse e ripassi col dito il profilo (tornio) o il contorno (fresa), anche a mano libera e in piu tratti. L'app raddrizza le linee, chiude gli spigoli ad angolo retto, riconosce i raccordi (archi tangenti), aggancia le linee a quelle vere del disegno e trova l'asse anche se tocchi vicino. Due dita: ingrandisci e sposta; schermo intero.
- **Misure dalle quote**: la scala si trova da sola confrontando il profilo con le quote lette vicino (non quelle delle altre viste, delle sezioni o dei dettagli); ogni misura prende la quota che torna (in verde), le altre sono misurate sulla foto, arrotondate al mezzo millimetro e da controllare (in arancione). Senza quote: "Scrivi una misura" su una linea del profilo e l'app ricava le altre.
- Il profilo va nel **disegno del tornio** (punti, archi compresi) o nel **CAD della fresa** (contorno chiuso), dove si corregge e si fa il programma.
- **Quote lette meglio**: non si prendono piu come quote i numeri dei richiami nei cerchietti (restano scartati nella lista, si possono riprendere), la rugosita (1,6/), le tolleranze geometriche (0,02 B), i numeri delle norme (DIN 509 diventava una lunghezza di 509), la scala (2:1, A-A (1:1)) e le scritte dei cartigli in inglese e tedesco. Corretto: "Ø3+0,1 30" diventava "Ø3 +0.130".
- La scheda "Solo le quote" e il modo di prima; nelle quote scartate si vede il motivo.
- Prove: richiami, rugosita, norme, scala e cartiglio su un disegno finto; profilo a gradini e raccordo concavo (con il verso dell'arco nel disegno del tornio), contorno della fresa con angolo raggiato, aggancio alle linee e all'asse, 300 tratti tremolanti; interfaccia: asse, profilo in due tratti, annulla, apertura nel disegno del tornio.

## 2.48.0 - Lettura del programma da una foto piu sicura, righe da controllare, piu foto di seguito
- **Correzioni migliori**: una lettera e un indirizzo solo se ha un valore dopo; se segue un indirizzo vuoto o chiude un numero senza valore e una cifra letta male (YI2 -> Y12, XS0 -> X50, Z-O.5 -> Z-0.5, GOl -> G01, HI -> H1, X1.234S -> X1.2345). Trattini lunghi e ~ diventano il meno; simboli sporchi (», °) si tolgono; 0I234 (PEZZO) -> O1234 (PEZZO).
- Corretto: una Z attaccata tra due numeri (X10Y20Z5) diventava un 2 e cambiava la quota. Le righe con parole intere (macro, altri linguaggi, scritte dei menu) non si toccano piu: prima "CALL 1" diventava "CALL1" e le scritte dei menu potevano passare per programma.
- Corretto: le righe di commento con il numero davanti ("3 ; TASCA") venivano tolte.
- **Righe da controllare**: dopo la lettura ogni riga corretta mostra cosa e stato letto, con i caratteri cambiati evidenziati, e la riga corretta in un campo: si conferma con la spunta o si corregge li. Le righe con caratteri strani in mezzo a un numero sono "dubbie" e si vedono in arancione.
- **Piu foto di seguito**: "Aggiungi un'altra foto" accoda il seguito di un programma lungo; le righe ripetute tra una foto e l'altra restano una volta sola (anche se nel frattempo hai corretto qualcosa).
- Guida: percorsi aggiornati al menu nuovo.
- Prove: 34 errori tipici della foto; 33 righe giuste e i programmi generati (anche tradotti negli altri linguaggi) che non devono cambiare; unione di piu foto; righe da controllare nell'interfaccia.

## 2.47.0 - Menu con uno schema solo, avvio piu rapido, dati piu sicuri
- **Uno schema solo**: la barra in basso e la home hanno gli stessi quattro gruppi: **Disegna** (lavoro guidato, CAD fresa e tornio, dal disegno, ciclo, programma a mano, macro), **Controlla** (apri e simula, programmi salvati, esempi), **Calcoli** (taglio, tolleranze, tabelle, angolo, materiali) e **Archivio** (pezzi, utensili, preferiti, guida). Ogni funzione sta in un posto solo; il gruppo Officina non c'e piu.
- **Avvio piu rapido**: la libreria della vista 3D non si carica piu all'apertura dell'app ma la prima volta che si apre la vista 3D della simulazione (nel frattempo si vede il 2D).
- **Tolleranze nuove**: fori K, M, N, P e alberi r, s (ISO 286-2, sopra i 50 mm con i campi di diametro fitti della norma). Nelle scelte: K6, K7, M6, M7, N7, P7, r6, s6 e gli accoppiamenti H7/r6 e H7/s6.
- **Privacy (APK)**: tolto il servizio con cui la libreria che legge il testo dalle foto poteva spedire statistiche d'uso; la lettura resta sul telefono.
- **Schermo sempre acceso durante la simulazione**: il telefono non si spegne mentre si guarda il percorso; fuori dalla simulazione torna normale.
- **Telefoni stretti (360 px)**: campi numerici, scelte rapide, linee del CAD e pulsanti dello zoom sono grandi almeno 44 pixel; "Spallamento" non e piu tagliato; la barra dello zoom del tornio va a capo invece di allargare la pagina.
- Corretto: una modifica fatta appena prima di passare a un'altra app (o di chiudere l'app) poteva non essere salvata, perche il salvataggio parte con un piccolo ritardo. Ora, quando l'app va in background o si chiude, si salva subito.
- Corretto (APK): quando si sceglieva una foto gia fatta invece di scattarla, o si annullava, restava un'immagine vuota in Immagini/Hich-Officina. Ora si toglie.
- Prove: salvataggio quando l'app va in background e quando la pagina si chiude; libreria 3D non caricata all'avvio; ogni voce del menu in un gruppo solo e barra uguale alla home; bersagli e testo a 360 px; memoria del telefono piena; schermo acceso in simulazione; tolleranze K M N P r s con i valori della norma; statistiche tolte dal manifest.

## 2.46.0 - Tornio: zigrinatura, sovrametallo per rettifica, gola larga e profonda
- **Zigrinatura** su un cilindro (passo 0,8 / 1 / 1,2 / 1,6, diritta o incrociata): fase a giri fissi bassi dopo la finitura; l'utensile entra di mezzo passo e scorre lungo il tratto. Utensile T8 se non c'e un zigrinatore in tabella. Il diametro cresce: la nota lo ricorda e consiglia la prova su un pezzo di scarto. Sui coni viene saltata con una nota.
- **Sovrametallo per la rettifica** (0,2 / 0,3 / 0,5 sul diametro): il tornio lascia il cilindro piu grosso della misura; la nota dice a che diametro e tornito.
- **Gola larga e profonda**: larghezze fino a 10 mm (piu affondamenti con lo stesso utensile) e profondita scelta (0,5 - 3 mm sul raggio) quando la linea non e filettata.
- Le nuove voci sono nel foglio della linea a schermo intero (scorciatoie Zigrinatura e Rettifica), nel pannello della linea e nelle schede dei tratti di Disegna e lavora; sul disegno la zigrinatura si vede tratteggiata e il sovrametallo con una linea.
- Prove: pianificazione e programma con zigrinatura, rettifica e gola profonda; scelte dal foglio e dai tratti.

## 2.45.0 - Tornio a schermo intero: foglio con le lavorazioni della linea
- **Disegna un profilo (tornio) a schermo intero**: toccando una linea (o un punto) si apre un foglio con le sue lavorazioni sul tornio: filetto per gruppi, gola di scarico, tolleranza, spigolo alla fine, quote, dividi, arco o retta, elimina. Con il telefono in orizzontale il foglio sta a destra e il disegno si stringe a sinistra senza coprire il pezzo; in verticale sta in basso. Scorciatoie in alto: Filetto, Gola, Tolleranza, Spigolo. Chiudi toglie la scelta.
- **Scelte rapide col dito** per gola di scarico (3, 4, 5, 6 mm) e tolleranza (h6, h7, g6, f7, k6, js6), anche fuori dallo schermo intero.
- Corretto: a schermo intero le file di pulsanti del pannello (per esempio "Tutti gli spigoli") finivano sopra la barra in alto.
- Prove: foglio della linea a schermo intero, filetto, gola e tolleranza dal foglio.

## 2.44.0 - Filetti per gruppi, spessore delle passate, simulazione del tornio piu vera, lavorazioni comode sul telefono
- **Filetti per gruppi** (Disegna e lavora e disegno del tornio): prima il gruppo (metrico grosso, metrico fine, gas G, gas conico R, NPT, UNC, UNF, UNEF, Whitworth BSW e BSF, trapezio, ACME, Pg), poi la misura. Le misure vicine al diametro del tratto sono a portata di dito, le altre in "Tutte le misure". Se la misura scelta ha un altro diametro, il tratto si adegua (e il programma lo dice).
- **Spessore delle passate**: al passo Lavorazioni ogni lavorazione mostra e fa cambiare la passata (in Z o radiale), le passate del filetto (con la profondita della prima e dell'ultima) e la beccata dei fori. Nel CAD della fresa: "Passata in Z" per contorno, tasca libera e asola. Vuoto = valore proposto dal materiale.
- **Simulazione del tornio come in macchina**: mandrino a sinistra e asse Z orizzontale, pezzo intero (non piu tagliato a spicchio; "Sezione: si" per vedere l'interno), griffe che girano, testa, bancale, torretta con portautensile e inserto. Nella vista di sezione il pezzo e intero (sopra e sotto l'asse) con le griffe sui due lati e l'utensile con inserto e portautensile.
- **Grafica**: materiali metallici e luce da officina nella vista 3D; tavola sotto il pezzo alla fresa.
- **Passo Lavorazioni sul telefono**: il disegno resta visibile e mostra il percorso della lavorazione toccata; le schede sono compatte (campi solo in quella scelta). "Schermo intero" e "Ruota": disegno grande a sinistra e lavorazioni a destra con il telefono in orizzontale.
- Prove: gruppi e misure dei filetti, passate (filetto, sgrossatura, CAD), passo Lavorazioni a schermo intero, interfaccia.

## 2.43.0 - Ricerca ovunque, scorciatoie dell'icona, condividere con un tocco
- **Ricerca in tutta l'app**: la lente in alto (su ogni schermata) apre la ricerca su programmi, pezzi (anche per cliente e commessa), materiali, filetti (M10), tolleranze (H7 25), codici G e M, utensili, schermate e calcolatori. Nuovo: equivalenze dei materiali (`C45`, `1.4301`, `304`) e conversione delle durezze (`45 HRC`, `392 HV`). Esc o Chiudi per uscire.
- **Scorciatoie sull'icona** (tieni premuta l'icona dell'app): CAD, Calcoli, Nuovo programma, Controlla. Funzionano anche con l'app gia aperta. Le stesse quattro per la versione installabile dal sito.
- **Condividi con un tocco**: nel CAD un menu con PDF del disegno, immagine PNG, file DXF e programma ISO; sul pezzo la scheda (cliente, commessa, stato, origine, fissaggio, note, programmi) e l'etichetta con il codice QR. Si manda con il menu di Android (WhatsApp, posta, Drive...); nel browser il file si scarica.
- Corretto: nel CAD la riga dei pulsanti del pannello poteva allargare la pagina oltre lo schermo.
- Prove: ricerca globale, scorciatoie (schermate esistenti, manifesti), condivisioni, interfaccia.

## 2.42.0 - Fase 4: durezze, equivalenze dei materiali, commesse, etichetta QR
- **Durezze** (Tabelle > Durezze): converti HRC, HV e HB e ottieni la resistenza a trazione approssimata (3,45 x HB). Valori indicativi per acciai, da 20 a 65 HRC; HB solo fino a 50 HRC; fuori campo lo dice.
- **Equivalenze dei materiali** (Tabelle > Equivalenze materiali): sigla EN, numero materiale e sigla americana piu vicina per acciai, inox, ghise, alluminio, ottone e titanio. Cerca per qualsiasi sigla. Sono equivalenze indicative: vale il certificato del materiale.
- **Commesse**: ogni pezzo ha cliente, commessa/ordine, stato (da fare, in lavorazione, finito, consegnato) e quantita. L'elenco ha la ricerca su nome, cliente, commessa, codice, materiale, grezzo e note, e il filtro per stato. La ricerca dalla home trova anche cliente e commessa.
- **Etichetta con codice QR** dal pezzo: nome, cliente, commessa, disegno, materiale e quantita in un QR (si legge con qualsiasi lettore), con le righe di testo sotto; si salva come immagine da stampare.
- Non fatto: le lettere rare delle tolleranze ISO 286 (a, b, c, s, t, u...): servono le tabelle ufficiali per non rischiare valori sbagliati; le lettere usate in officina ci sono gia.
- Prove: conversioni delle durezze (andata, ritorno, fuori campo), equivalenze, ricerca e filtri dei pezzi, etichetta QR, interfaccia.

## 2.41.0 - Fase 3 CAM: isole nelle tasche, incisione di testo, post personalizzato
- **Isole nelle tasche**: dai la lavorazione **Isola** a un profilo chiuso, a un rettangolo o a un cerchio che sta dentro una tasca. La fresa lo gira intorno: righe di sgrossatura che non entrano nell'isola, un giro di pulizia attorno a ogni isola e la finitura dell'isola a profondita piena. Un'isola fuori da ogni tasca resta solo disegnata e il programma lo scrive nelle note. La tasca rettangolare o circolare con un'isola passa alla tasca libera.
- **Incisione**: nuova lavorazione per i profili e per il nuovo elemento **Testo**. La fresa segue le linee a profondita fissa (preimpostata 0,3 mm), senza compensazione, con piu passate se serve. Utensile: il piu piccolo della tabella oppure il diametro scritto.
- **Strumento Testo**: tocca il disegno, scrivi il testo, l'altezza, la profondita e l'angolo. Il carattere a linee singole e scritto da noi (maiuscole, cifre e - _ . , : / + = ( ) % # * ? ! e i simboli di diametro e gradi; le minuscole diventano maiuscole e gli accenti si tolgono). Il testo si sposta, ruota, scala; non si specchia. Esce anche in DXF e PDF.
- **ISO personalizzato** (Impostazioni e scelta nel listato): le regole della tua macchina applicate al testo ISO dell'app: cambio utensile (T{t} M6...), refrigerante acceso e spento, fine programma, G43 si o no, % si o no, commenti tra parentesi o dopo il punto e virgola o senza, decimali, numeri di riga, righe dopo il numero programma e prima della fine. Mai provato su una macchina: prova a vuoto.
- Non fatto: i post con il nome della marca del controllo, in attesa della tua decisione su come scriverli; nel frattempo "ISO personalizzato" copre le differenze piu comuni.
- Prove: tasca con isola (nessun punto di lavoro dentro l'isola), carattere e testo, pianificazione dal CAD, trasformazioni, DXF, PDF, post personalizzato, interfaccia.

## 2.40.0 - Fase 2d CAD: vincoli veri
- **Vincoli** (Modifica > Vincoli): restano legati al disegno e si riapplicano da soli quando cambi qualcosa.
  - Su un segmento di profilo (quello che arriva al punto scelto): orizzontale, verticale, lunghezza fissa (numero o formula con i parametri), parallelo, perpendicolare o stessa lunghezza rispetto a un altro profilo (tocca il suo segmento).
  - Su un punto: bloccato, oppure coincidente con un punto di un altro profilo. Su un arco: raggio fisso.
  - Rettangolo: larghezza e altezza da formula; cerchio: diametro; asola: larghezza.
- **Parametri vivi**: se cambi `L` nel pannello, i profili con vincoli di lunghezza `L` si ridisegnano. Un risolutore (minimi quadrati, scritto da noi) sposta i punti il meno possibile; gli ultimi punti di un profilo si muovono prima dei primi.
- **Trascinando un punto** i vincoli restano veri (un lato orizzontale resta orizzontale). Se i vincoli sono in conflitto il movimento si annulla e il messaggio dice perche; lo stesso quando aggiungi un vincolo impossibile.
- Segni sul disegno (H, V, L, parallelo, perpendicolare...) e elenco dei vincoli con il cestino per toglierli.
- Le copie (serie, specchia, ruota, scala, parallela) non portano i vincoli che non valgono piu; spostando soltanto, restano.
- Non fatto: vincoli di tangenza e di simmetria; le coordinate scritte a mano nel pannello dell'elemento non riapplicano i vincoli finche non muovi o cambi qualcosa.
- Prove: risolutore (rettangolo storto, triangolo, conflitto, parallelo, perpendicolare, punto trascinato, tempo con 60 punti), interfaccia.

## 2.39.0 - Fase 2c CAD: parametri, quote, punti toccando, PDF, PNG e QR
- **Punti toccando il disegno**: in Modifica, accanto ai campi dei punti c'e "Tocca": centro di rotazione e scala, asse di simmetria, centro della serie, spostamento da punto a punto. Il pannello si nasconde, tocchi il punto (con l'aggancio) e torna con i numeri scritti.
- **Parametri**: dai un nome a una misura (L = 80, h = L/2) nel pannello; vale in ogni campo numerico, nel tastierino Digita (con i tasti dei nomi) e in Modifica. Il nome non puo contenere la x.
- **Quote**: il pulsante Quote mostra sul disegno lunghezze dei lati, larghezza e altezza dei rettangoli, diametri, raggi. Nuova operazione **Quota segmento** (in Modifica): cambia lunghezza o angolo del segmento che arriva a un punto, oppure lo rende orizzontale o verticale; il resto del profilo segue o resta fermo.
- **Esporta PDF** (A4, in scala, con cartiglio e quote) e **PNG**, scritti da noi senza librerie. Nel PDF c'e anche il QR del programma, se ci sta.
- **QR del programma**: codice QR scritto da noi (fino a 858 byte) per portare il testo del programma su un altro telefono. Se e troppo lungo lo dice.
- Android: salvataggio dei file immagine in Download/Hich-Officina e tipo giusto per i PDF.
- Non fatto: vincoli veri tra gli elementi (parallelo, tangente, uguale) che si riapplicano da soli; le quote cambiano la geometria una volta, non restano legate.
- Prove: parametri, quote, QR (letto con un lettore esterno nelle prove di sviluppo), PDF (struttura e indici), interfaccia.

## 2.38.0 - Fase 2b CAD: modifiche al disegno, layer e DXF
- **Finestra**: nuovo strumento per scegliere piu elementi trascinando un rettangolo (da sinistra a destra = solo quelli tutti dentro; da destra a sinistra = anche quelli toccati). Un tocco aggiunge o toglie un elemento.
- **Modifica** (pulsante in basso, o pressione lunga): sposta, ruota, scala, specchia (asse verticale, orizzontale o due punti), serie in fila, serie in cerchio, parallela (fuori/dentro o a sinistra/destra), raccordo e smusso su un vertice o su tutti, taglia/estendi, angolo vivo tra due profili aperti, layer. Si scrivono i numeri anche come espressioni (`50/2+3`); gli errori sono scritti in chiaro; si puo tenere l'originale (Copia).
- **Layer**: un nome per gruppo di elementi (Sagoma, Fori...); una barra per mostrarli e nasconderli. Gli elementi nascosti non sono disegnati, non agganciano e non entrano nel programma.
- **DXF**, scritto da noi senza librerie: esporta il disegno (rette, cerchi, punti, polilinee con archi, layer) e importa rette, archi, cerchi, punti e polilinee. Rette e archi con gli estremi uguali si uniscono in un profilo; un rettangolo sugli assi torna rettangolo; i pollici si convertono. Spline, testi e quote si saltano e il messaggio dice quanti. Controlla sempre le quote dopo l'importazione.
- Prove: trasformazioni, serie, parallela, raccordi, taglia/estendi, finestra, DXF (scrittura e rilettura), interfaccia.

## 2.37.0 - Fase 2a CAD: Digita, archi, poligono, aggancio intelligente
- **Digita**: tastierino per scrivere i punti con espressioni (`50/2+3`, `pi`, seno e coseno in gradi), assoluti (`50;30`), incrementali (`@10;5`) e polari (`@20<45`); anteprima in diretta e messaggi d'errore chiari. Per il rettangolo anche le misure `40x30`.
- **Arco** in tre modi: tre punti, centro-inizio-fine, inizio-fine-raggio (arco piccolo o grande).
- **Poligono regolare** con numero di lati a scelta.
- **Aggancio intelligente**: intersezioni, punti e centri, medi, tangenti e perpendicolari, griglia; ogni tipo ha il suo segno e la sua etichetta.
- **Doppio tocco** sul vuoto = adatta alla vista; **pressione lunga** = menu (duplica, elimina, lavorazioni; adatta, digita, aggancio).
- Prove: espressioni, archi, poligono, aggancio con 3000 elementi, interfaccia.

## 2.36.0 - Fase 1: navigazione a 5 voci, bersagli grandi, numeri monospace, vibrazione
- **Barra in basso a 5 voci**: Home, CAD, CAM, Calcoli, Archivio (prima: Home, Preferiti, Impostazioni). La voce della sezione in cui sei e accesa con una linea in alto. **Archivio** raccoglie pezzi, programmi salvati, tabella utensili, materiali, preferiti e guida.
- **Impostazioni**: rotella in alto a destra su ogni schermata (e nella testata della home); i Preferiti stanno in Archivio.
- **Bersagli piu grandi**: pulsanti da 56 px, icone da 48 px, campi da 52 px, barra da 64 px, interruttori da 56 px; con la modalita guanti restano piu grandi.
- **Numeri sempre in monospace** con cifre di larghezza uguale (risultati, quote, campi numerici, tastierino): si leggono in colonna.
- **Vibrazione breve** sui tasti del tastierino, sulla barra e sugli avvisi (dal ponte Android, o dal browser); si spegne in Impostazioni, "Vibrazione sui tasti e sugli avvisi".
- **Simulazione piu ordinata**: le opzioni (centro fresa, materiale, confronto) stanno in una sola riga; sotto i comandi c'e una seconda riga con "Riga" prima e dopo e la velocita, a pulsanti grandi.
- Animazioni ridotte se il telefono lo chiede.
- Non ancora fatto della Fase 1: italiano e inglese (decisione da prendere), tema "arancione sicurezza" (da confermare: la grafica e blu come scelto con Canva).

## 2.35.0 - Foglio di attrezzaggio completo
- **Foto con didascalia**: apri una foto del pezzo e scegli Morsa, Origine, Utensili, Pezzo o Altro. Nel foglio le foto stanno in quest'ordine, ognuna con la sua didascalia; la didascalia si vede anche sulla miniatura.
- **Serraggio e origine**: nuovi campi "Sporgenza dal serraggio" e "Posizione dell'origine" (angolo in basso, in alto o centro). Nel foglio c'e lo schema dell'origine: dall'alto per la fresa (X0 Y0 e assi), di lato per il tornio (griffe, asse e Z0 sulla faccia).
- **Sporgenza minima degli utensili** (fresa): per ogni utensile il foglio scrive quanto deve sporgere (profondita del lavoro piu 3 mm) e segna in rosso "TROPPO CORTO" se la sporgenza della tabella utensili non basta.
- **Sequenza delle lavorazioni** nel foglio del lavoro guidato, con utensile, dati di taglio e una casella "Fatta" da spuntare a mano.
- Il foglio si stampa, si salva in PDF o si condivide (WhatsApp, email) come prima.

## 2.34.0 - Simulazione con morsa e mandrino, confronto col disegno, lato B, profili interni
- **Simulazione in tempo reale**: velocita "Reale", "Reale x5", "Reale x20" con il tempo che scorre (anche a meta di un movimento lungo). Tocca una riga del programma e la simulazione va li; "Riga prima" e "Riga dopo".
- **Morsa, mandrino e portautensile**: le ganasce della morsa (fresa), il mandrino con tre griffe (tornio) e il portautensile si vedono in 2D e in 3D. Urti segnalati: fresa contro le ganasce, portautensile contro le ganasce o il pezzo (con la sporgenza della tabella utensili), utensile contro le griffe, lavori oltre la sporgenza dal mandrino. In "Controlla un programma" si scrivono sporgenza dalla morsa, Ø del portautensile e sporgenza dal mandrino; nel lavoro guidato sono ipotizzate.
- **Confronto col disegno** (simulazione dal lavoro guidato): in arancione il materiale che resta, in rosso quello tagliato troppo, con il riassunto in mm³. Spigoli, smussi e filetti non si confrontano (tolleranza 0,2 mm).
- **Tornio, profilo interno completo**: dopo il primo tratto interno se ne aggiungono altri (cilindri o coni) verso il fondo; sgrossatura a passate e finitura con G41.
- **Tornio, smusso sul pezzo che cade** prima della troncatura (C0,5, C1, C2).
- **Tornio, lato B (pezzo girato)**: lunghezza finita e tratti del secondo lato; la troncatura lascia 1 mm, il programma del lato B (numero dopo) fa la sfacciatura a lunghezza e il profilo, con la sua simulazione.
- Simulazione del materiale piu precisa: niente materiale tolto sotto la quota programmata, gole e troncatura dal lato giusto della lama, bareno riconosciuto dentro il foro, punte e centrini a cono, sfacciatura oltre il centro.
- Il controllo della fresa "oltre la lunghezza tagliente" ora si chiama per quello che e: la misura L della tabella utensili e la sporgenza, e il controllo e il portautensile che tocca il pezzo.

## 2.33.0 - Tutti i filetti al tornio, cicli fissi, nuove lavorazioni
- **Filetti al tornio di tutte le famiglie**, esterni e interni: metrici grossi e fini, UNC, UNF, UNEF, gas G, gas R/Rc conico, NPT conico, Whitworth BSW e BSF, trapezio Tr, ACME, Pg. Nel tratto (e nel filetto interno) c'e "Altro filetto": diametro e passo si mettono da soli. Profondita e angolo dell'inserto (60°, 55°, 30°, 29°, 80°) cambiano con la famiglia; i conici crescono 1:16.
- **Correzione**: con il filetto interno la barenatura andava al diametro del filetto (toglieva tutto il materiale da filettare); ora si ferma al nocciolo.
- **Cicli fissi del tornio a scelta** nel passo Lavorazioni: "A passate" o "Con cicli fissi" (G71/G70 profilo, G72 sfacciatura, G74 foratura e gola frontale, G75 gole e troncatura, G76 filetti anche interni). La simulazione li fa tutti, G72 compreso.
- **Tornio, lavori in asse**: centrino prima della punta; foro filettato (preforo e maschio con G32 e M4) o alesato (punta piu piccola e alesatore, misura H7 nel foglio delle misure).
- **Tornio, gole**: gola frontale sulla faccia, gola interna dentro la barenatura, gola di scarico in fondo al filetto interno (si puo spegnere).
- **Fresa, smussi dei bordi** (C0,5, C1, C2) su tasche, tasche tonde, asole, profili e fori, con lo smussatore a punta.
- **Fresa, fori e lamature a fresa**: se nella tabella utensili manca la punta (o il lamatore) di quel diametro, il foro o la lamatura si fanno a fresa a elica.
- Con il linguaggio a cicli a nome, i cicli fissi del tornio restano in ISO: l'app lo dice e consiglia il programma a passate.

## 2.32.1 - Correzione grafica nella spiegazione del programma
- Nella spiegazione riga per riga, le righe dei rapidi (G0) apparivano dentro un riquadro tondo preso dal calcolo rapido della home. Corretto: ora hanno solo la barretta colorata a sinistra come le altre.

## 2.32.0 - 3D vero con three.js
- **Vista 3D vera** nella simulazione (libreria three.js, approvata dall'utente, MIT, inclusa nel programma: non carica nulla dal web). Fresa: il grezzo con il suo materiale che si scava, l'utensile col suo diametro, luci e ombre. Tornio: nuova vista "3D" con il pezzo tornito, tagliato a spicchio per vedere anche l'interno. Si gira con un dito, si ingrandisce con due, doppio tocco per tornare alla vista iniziale.
- Se il telefono non ha WebGL resta il disegno di prima.
- La licenza di three.js e in `docs/LICENZE_TERZI.md`.

## 2.31.0 - Materiale che si asporta, utensile col suo diametro, urti
- **Utensile con le sue misure** nella simulazione della fresa: il cerchio del diametro dall'alto, il corpo con la parte tagliente di fronte e in 3D. Il diametro viene dalla tabella utensili, dal raggio scritto o dal commento del T (es. `T1 M6 (FRESA D10)`); se non si sa, usa 6 mm e lo dice.
- **Materiale che si asporta**: il grezzo diventa il pezzo mentre la simulazione va avanti, in 3D, dall'alto (colorato per profondita) e di fronte (sezione). Nel tornio si vede la sezione del grezzo che si trasforma in pezzo, anche con l'alesatura. Il pulsante "Materiale: si/no" lo toglie. In "Controlla un programma" si scrivono le misure del grezzo (fresa: X, Y, spessore; tornio: diametro, lunghezza, sovrametallo davanti); senza misure il grezzo e ipotizzato e la simulazione lo dice.
- **Urti**: il rapido che entra nel materiale (errore se il grezzo e scritto, avviso se e ipotizzato) e la fresa che taglia piu in profondita della sua lunghezza tagliente (misura L nella tabella utensili). Compaiono nel controllo degli errori.
- E una stima: utensile piatto, inserto del tornio con misure di prova, niente flessioni. Oltre 400.000 movimenti il materiale non si simula.

## 2.30.0 - Spiegazione del programma, correzioni e commento della simulazione
- **Cosa fa il programma** (in "Controlla un programma" e sotto la simulazione): riassunto (macchina, utensili, lavorazioni, tempo, profondita, fori, giri, fine) e il programma diviso per utensile. Ogni lavorazione si apre e mostra, sotto ogni riga, una frase semplice: "Rapido a X 10, Y 10", "Foratura profonda a gradini nel punto X 40 (fondo Z -20, piano R 2, passo Q 4)", "Cambio utensile: monta il T2".
- **Correzione con un tocco** sotto gli errori che si possono sistemare: chiudere la parentesi, aggiungere M6 dopo il T, aggiungere G80 prima di un movimento, aggiungere M30 alla fine. C'e anche "Correggi tutto". Cambia solo il testo: va riletto prima di usarlo.
- **Commento nella simulazione**: sotto il disegno una frase dice cosa sta facendo la macchina in quella riga (con "movimento 2 di 5" dentro i cicli).
- Le frasi sono indicative: i codici meno comuni possono voler dire altro su un controllo diverso. Il programma si controlla sempre con il manuale e a vuoto.

## 2.29.0 - Margini su Android recente
- Su Android 15 e successivi la barra in alto e i tasti in basso non coprono piu l'app: il contenuto resta dentro i margini del sistema. Sui telefoni piu vecchi non cambia nulla.

## 2.28.1 - Nuova icona, testata e sfondo (fatti con Canva)
- **Nuova icona**: un calibro che racchiude un ingranaggio con il centro azzurro, acciaio su blu notte. Per il telefono (quadrata e tonda di Android), per il negozio e per il sito. La cornice dell'immagine originale e stata tolta per usarla a tutto campo.
- **Nuova testata della home**: un ingranaggio, il mandrino e le scintille. Dall'immagine originale sono ritagliati i pannelli con scritte in inglese e dati finti, che nell'app non devono comparire; sopra c'e una sfumatura scura per leggere titolo e ricerca.
- **Sfondo con immagine** dietro le schermate (metallo scuro con ingranaggi), con una velatura che tiene i testi leggibili. Si toglie da Impostazioni, "Sfondo con immagine"; nel tema chiaro non c'e.
- Il marchio nella home usa la nuova icona. Le immagini sono leggere (testata e sfondo meno di 200 KB) e funzionano anche senza rete.
- Una prova controlla misure e peso delle immagini, che il funzionamento senza rete le includa e che lo sfondo non renda illeggibili i testi.

## 2.28.0 - Grafica: un colore per gruppo
- La home ha **un colore per ogni gruppo**: Calcola giallo, Controlla verde, Officina viola, con il bordo colorato e l'icona nello stesso colore. Il blu resta il colore principale dell'app.
- **Blu piu profondo** nel tema scuro (fondo, pannelli e bordi) e testi secondari piu leggibili.
- **Tema chiaro** con i colori dei gruppi scuriti per leggersi bene sul bianco.
- Una **prova automatica controlla il contrasto** (livello AA) di testi, pulsanti e colori dei gruppi in entrambi i temi.

## 2.27.0 - Velocita di taglio e avanzamento in primo piano
- **In cima alla home** c'e il calcolo rapido: materiale, utensile e diametro (con il tastierino grande e i taglienti a un tocco) danno subito **giri al minuto, avanzamento e velocita di taglio**, piu fz o fn, passata e passo laterale.
- Vale per tutti gli utensili (fresa, punta, alesatore, bareno, maschio, lamatore, inserto da tornio) e usa gli stessi dati della calcolatrice completa: i valori restano gli stessi tra le due. Il tasto "Completa" apre la calcolatrice con tutti gli utensili.
- I giri restano limitati al massimo delle Impostazioni, e la nota ricorda che i valori sono di partenza.

## 2.26.0 - Segnala un problema
- **Impostazioni, "Segnala un problema"**: apre l'email gia scritta con versione, schermata, telefono e misura dello schermo, per i tester e per chi usa l'app.
- L'indirizzo di contatto viene da `sito.json` (copiato in `contatto.js` da `node tools/sito.js`): non e scritto nel codice.
- `docs/TEST_CHIUSO.md`: come iscrivere i tester, il messaggio da mandare, le cinque prove e cosa chiedere nel resoconto.

## 2.25.0 - Dal disegno: richiami dei fori, flange, tolleranze geometriche
- **Richiami su piu righe** letti come una quota sola: "N°4 Fori Ø13 / Passanti / Equidistanti", "N°3 Fori Lamati Ø13 / Lamatura Ø18.5 / Prof.lamatura 13", "N°2 Fori spina Ø10 H7 / Prof.foro 10 / A 180°". Prima "N°" e "Fori" con la maiuscola non si capivano e le righe sotto si perdevano.
- **Riquadri di tolleranza geometrica** (posizione, concentricita) ignorati: prima "Ø 0.1 A B" diventava un foro.
- Ignorati anche il **cartiglio** con le tolleranze generali (smussi, raggi, angoli, rugosita), le **date**, le **quote di riferimento tra parentesi** e gli **scostamenti** (+0.2); le sigle delle flange (ISO F12) non sono tolleranze.
- Nuove quote: **angoli** (30°, 22,5°, A 180°), **fresature** (Fresatura 3 Profondita 2), lamature e profondita.
- **Pezzi tondi** (flange, dischi): il diametro piu grande e il pezzo, il centro e nel mezzo; ogni gruppo di fori va sul **suo cerchio** (la scritta "Fori spina" lega il cerchio ai fori spina), il primo foro all'angolo di mezzo passo se e quotato.
- **Lamatura** nei fori: nel passo Forma (interruttore Lamatura) e nel programma, con il lamatore dopo la punta e la sosta sul fondo.
- Ogni dubbio si dice: spessore che non c'e nella pianta, cerchio e angolo dei fori da controllare, diametri del tornio, fresature da mettere dove vanno.

## 2.24.0 - Dal disegno al pezzo, con la conferma di ogni quota
- **Foto del disegno**: l'app legge le quote **e dove stanno** sul disegno, anche quelle scritte in verticale (la foto si legge anche girata di 90 gradi). Il cartiglio (scala, revisione, tolleranze generali, note) non da quote; il materiale scritto nel cartiglio si prende.
- Le quote sono **numerate sulla foto** con il colore dello stato: da controllare, giusta, scartata. Ognuna si conferma, si scarta o si corregge scrivendo; quelle mancanti si aggiungono toccando la foto.
- **Tornio**: i diametri si mettono in fila lungo l'asse, la testa e dove c'e il filetto (o il diametro piu piccolo), le lunghezze vanno al loro diametro; una lunghezza mancante si ricava dal totale, una somma che non torna si dice. Filetto con gola, tolleranze, smusso di testa, barra commerciale. "Inverti testa e mandrino" se serve.
- **Fresa**: misure del pezzo, spessore, fori ripetuti, filetti e fori singoli; le posizioni dei fori si propongono e vanno controllate.
- **Niente senza conferma**: "Crea il pezzo" si accende solo quando tutte le quote sono controllate; il pezzo va nel lavoro guidato con l'avviso di ricontrollarlo.
- Nel browser (senza la lettura del telefono) le quote si aggiungono a mano sulla foto.

## 2.23.0 - Funzioni d'officina
- **Barra seno**: altezza dei blocchetti per un angolo, o l'angolo da un'altezza, con l'errore per 0,01 mm.
- **Ingranaggi e divisore**: da modulo e denti i diametri (primitivo, esterno, di fondo, di base), il passo, l'altezza e lo spessore del dente, l'interasse con la ruota accoppiata e i giri di manovella del divisore (40:1 e altri).
- **Dilatazione termica** di nove materiali dalla temperatura di riferimento a quella del pezzo.
- **Potenza e coppia del mandrino**: asportazione in cm3/min, potenza al tagliente e al mandrino, coppia; la forza specifica di taglio si riempie dal materiale.
- **Tempo di lavoro** di un percorso, per passate e per numero di pezzi.
- **Tabelle, Coni**: Morse 0-6, attacchi 7:24 (ISO 30-60) e altri coni, con il semiangolo per il carrello del tornio.

## 2.22.0 - Tolleranze: tutti i gradi IT01-IT18
- Tutti i **gradi di tolleranza normalizzati da IT01 a IT18** (prima da IT5 a IT11), per ogni classe: H12, h13, D10, js14, f9, k4...
- **Tabelle, Tolleranze**: scegli la lettera (16) e il grado (20) con i tasti; in fondo la tabella di tutti i gradi IT per ogni campo di diametro.
- La calcolatrice delle tolleranze ha piu classi nelle liste (H5-H14, h5-h14, D10, E9, js7...) e accetta qualsiasi classe nel campo "Altra classe".
- Disegno del lavoro: lista di tutte le classi d-p dai gradi 5 a 14 per i cilindri.
- Le altre lettere della norma (a, b, c, r, s, t, u, v, x, y, z) non ci sono ancora: servono le tabelle complete di ISO 286-2, che l'app non puo ricavare con formule senza arrotondamenti diversi dal libro.

## 2.21.0 - Modelli, lavori salvati, barenatura, costo e rampa
- **Modelli pronti** per partire: perno con filetto, albero a gradini, boccola, disco con foro (tornio); piastra con 4 fori M8, piastra con tasca, staffa con asole, flangia a 6 fori (fresa).
- **Lavori salvati con un nome**: salva, apri, duplica ed elimina, dal primo passo.
- **Tornio: barenatura interna e filetto interno** nel lavoro guidato, dopo il foro in asse.
- **Fresa: quote sul disegno** della forma scelta (larghezza, altezza, distanza dall'origine; Ø e coordinate di ogni foro).
- **Tasca libera con discesa a rampa** (3°) lungo le righe e lungo il primo tratto del giro, invece della discesa dritta.
- **Costo del pezzo**: numero pezzi e materiale; costo orario della macchina in Impostazioni.
- **Foglio di attrezzaggio** con un tocco dal passo 4: utensili, quote di lavoro, tempo.
- Ripasso grafico leggero delle schermate vecchie (raggi, spazi, schede piu grandi, stati vuoti).

## 2.20.0 - Disegna e lavora: dal pezzo al programma in 4 passi
- **Lavoro guidato**, uguale per fresa e tornio: 1 Grezzo, 2 Forma, 3 Lavorazioni, 4 Programma. Un passo alla volta, con Indietro e Avanti sempre in basso.
- La forma si scrive **a quote**. Tornio: un tratto dopo l'altro (cilindro, cono, arco) con filetto, gola, tolleranza e spigolo a un tocco. Fresa: forme pronte (tasca, tasca tonda, foro, fori a cerchio, fori a griglia, asola, profilo). Il disegno si aggiorna mentre scrivi; toccandolo si apre il tratto o la forma.
- **Tastierino numerico grande** dentro l'app: cifre, virgola, segno, Avanti al campo dopo, OK. Si puo tornare alla tastiera del telefono nelle Impostazioni.
- Lavorazioni **proposte da sole** con le regole di officina di sempre: ognuna si spegne con un interruttore, giri e avanzamento si correggono. Tempo stimato, numero di utensili e lista da montare.
- Passo 4: Simula e Programma ISO con un tocco.
- **Home nuova**: quattro ingressi grandi (Disegna e lavora, Calcola, Controlla, Officina) e "Continua l'ultimo lavoro". Le altre funzioni stanno dentro i gruppi; CAD libero di fresa e tornio sono in Officina.
- Primo avvio: una scheda con la macchina (fresa, tornio o tutte e due) e i giri massimi, senza bloccare niente.
- Telefono girato o tablet: disegno e dati affiancati. Stile comune (spazi, raggi, interruttori) per le schermate nuove.

## 2.19.0 - Mini CAD/CAM, tabella dei filetti, foto e nuova icona
- **CAD fresa** (nuova schermata): disegni profili, rettangoli, cerchi, fori e asole col dito e dai a ognuno la lavorazione (contorno, tasca, foro, maschio, alesatura, asola). L'app scrive il programma nell'ordine di officina, con i dati di taglio del materiale, e lo apri nella simulazione.
- Gesti: un dito disegna e sposta (mirino sopra il dito, il punto si mette quando lo alzi, lente d'ingrandimento); due dita zoom e spostamento; un tocco con due dita annulla, con tre ripete. Aggancio ai punti, alla griglia e alle linee dritte; quote scritte e frecce di 0,1 / 1 / 10 mm per la precisione.
- Schermo intero e rotazione dello schermo, per il CAD della fresa e per il disegno del tornio.
- Nuova lavorazione "tasca libera": righe dentro un profilo qualsiasi piu un giro lungo le pareti, finitura con il profilo interno. La fresa non va mai a meno di raggio piu sovrametallo dalla parete.
- Il contorno esterno chiuso va sempre per ultimo; due utensili diversi non hanno mai lo stesso numero T.
- **Tabella filetti** rifatta: metrico, metrico fine, UNC, UNF, UNEF, NPT, gas G e R/Rc, Whitworth BSW e BSF, trapezio Tr, ACME e Pg, con ricerca e le misure di ogni famiglia (preforo, diametro medio, nocciolo). Valori teorici di base.
- **Foto**: ora ci sono "Scatta una foto" (fotocamera subito) e "Dalla galleria".
- **Home** a tessere per gruppo di lavoro. Nuova icona dell'app (ingranaggio con fresa) e icona adattiva su Android.
- Il sito mostra il telefono con la cornice e le nuove schermate.

## 2.18.0 - Il sito di Hich-Officina
- Un sito vero: pagina principale con funzioni, schermate, installazione e domande frequenti; guida, novita e informativa sulla privacy; pagina "non trovata".
- L'app si apre da `app.html`. Chi l'ha gia installata viene portato all'app da solo.
- Le pagine si generano da una sola fonte (`node tools/sito.js`): guida e novita seguono l'app e il CHANGELOG, e le prove controllano che siano aggiornate.
- Nome, email e data della privacy si scrivono in `sito.json`.
- Corretto: nella home compariva la scritta "null" sotto la ricerca quando non c'era il promemoria della copia. Ora una prova cerca "null", "undefined" e "NaN" scritti sullo schermo in tutte le schermate.

## 2.17.1 - Preparazione per il negozio di app
- Informativa sulla privacy (`privacy.html`) e testi della scheda (`docs/SCHEDA_STORE.md`), con i campi personali da compilare.
- Android: livello di API 36 (richiesto dal negozio per le app nuove), strumenti di costruzione aggiornati.
- Il lavoro automatico costruisce anche il pacchetto per il negozio (AAB), ma solo se c'e la chiave dei segreti.

## 2.17.0 - Guida, note legali e presentazione
- "Come si fa": ogni funzione in pochi passi con un esempio, stampabile in PDF.
- Note legali e privacy: valori indicativi, responsabilita, dati solo sul telefono, marchi e componenti.
- Pagina di presentazione con le schermate (`presentazione.html`) e i passi per la pubblicazione su uno store (`docs/PUBBLICAZIONE.md`).

## 2.16.0 - Dati, sicurezza e prestazioni
- Promemoria della copia di sicurezza (una settimana, rimandabile) in home.
- La copia ha una somma di controllo: un file modificato o rovinato viene segnalato prima di ripristinare; il ripristino chiede conferma. La password della macchina non finisce mai nella copia.
- Password FTP chiesta a ogni invio e non salvata (si puo tornare a salvarla in Impostazioni).
- Migrazioni dei dati: i dati di versioni vecchie e anche rovinati si portano alla forma di adesso; provate su tutte le schermate.
- Esporta e importa: tabella utensili, macro, materiali nel formato della libreria di Hich-CAM.
- Simulazione di programmi molto lunghi (centinaia di migliaia di movimenti) senza piantarsi: strati in memoria, velocita fino a x4096; corretto un errore di pila su programmi enormi.
- Una sola funzione per leggere le tolleranze scritte a mano.
- APK: la chiave di firma puo venire dai segreti del repository (vedi README).

## 2.15.0 - Interfaccia e uso in officina
- Modalita guanti (testi, campi e pulsanti piu grandi) e contrasto alto, in Impostazioni.
- Tablet in orizzontale: home a tre colonne, moduli su due colonne, elenchi e risultati su piu colonne.
- Home: "Usati di recente".
- Se la memoria del telefono e piena o bloccata, l'app lo dice (prima falliva in silenzio).
- Prova automatica dell'accessibilita: ogni pulsante, campo e tela ha un nome per i lettori di schermo.

## 2.14.0 - Basi del progetto e affidabilita
- Prova a tappeto (migliaia di combinazioni di lavorazioni, utensili e materiali): nessun NaN, nessuna segnalazione.
- Prove contro le norme: tolleranze ISO 286 e filetti metrici.
- Valori non validi (infiniti, enormi) nei programmi: messaggio chiaro invece di NaN nel listato.
- Il controllo non segnala piu "rapido sotto Z0" nelle spianature a piu livelli.
- Un comando unico di prova (`node prove/tutte.js`) e le prove nel lavoro che costruisce l'APK.
- Compensazione G41/G42 calcolata: la simulazione mostra il centro fresa con il raggio (dalla tabella utensili o scritto).
- Urti con le staffe e taglio sotto il fondo del grezzo, nel controllo dei programmi (grezzo e staffe facoltativi).
- Tabelle > Linguaggi macchina: cosa traduce, cosa no, stato (mai provati su una macchina) e un programma d'esempio.
- `CLAUDE.md`, `CHANGELOG.md`, `package.json`.

## 2.13.0 - lavorazioni sulle linee del profilo, angolo da una foto
- Disegno: su un cilindro scelto filetto, gola di scarico alla fine e tolleranza;
  "Crea il programma" fa profilo, gole e filetti in un programma solo (diametri con
  tolleranza al centro, filetti un decimo sotto).
- Angolo da una foto: due linee sui lati con la lente, aggancio ai bordi della foto,
  angolo e utensile (smussatore, coda di rondine, fresa a V, inclinazione) con
  l'angolo di serie piu vicino.

## 2.12.0 - disegno del profilo a linee, piu semplice e completo
- Tocco su una linea: si sceglie; si elimina (un cilindro tolto fa accostare il resto),
  si cambiano Ø e lunghezza (quello che viene dopo si sposta), si divide, diventa arco
  o retta, smusso o raggio alla fine con un tocco.
- Elenco delle linee in parole con la ✕ per eliminarle.
- Linee nuove con i bottoni Cilindro, Spallamento, Cono, Arco (bombato o incavato) e
  Punto a quote, dopo la linea scelta o in fondo.
- Annulla e Ripeti; un tocco nel vuoto con qualcosa scelto toglie la scelta.

## 2.11.0 - disegno del profilo piu comodo e preciso
- Zoom con due dita, rotella e pulsanti, Adatta; la griglia segue lo zoom.
- Quote Ø e lunghezze sul disegno, quote vive con la croce mentre si trascina.
- Tocco su un tratto: punto in mezzo. Smussi e raggi con un tocco sul punto scelto o su
  tutti gli spigoli.
- Punto con le quote: avanti di una lunghezza, spallamento fino a un Ø, cono con
  lunghezza e semiangolo, quote esatte.

## 2.10.0 - ciclo di lavoro proposto e quote dal disegno
- Ciclo di lavoro proposto: dal pezzo descritto a misure (albero da tornio o piastra da
  fresa) la lavorazione completa con utensili della tabella, dati del materiale e ordine
  di officina; diametri con tolleranza finiti al centro, preforature giuste, gole di
  scarico, fori grandi a fresa. Poi programma, Sequenza o pezzo con le misure.
- Programma del tornio a piu fasi (cicli G71/G70 numerati per fase).
- Quote da una foto del disegno (o dal testo): Ø, tolleranze, filetti, fori ripetuti,
  smussi, raggi, lunghezze da toccare per riempire i campi.

## 2.9.0 - programma da una foto, controllo degli errori
- Controlla e simula un programma: lettura da una foto dello schermo (nell'APK, con il
  riconoscimento del testo del telefono, senza rete) e pulizia del testo letto (O e I al
  posto di 0 e 1, virgole, spazi, numeri di riga dello schermo).
- Controllo del programma riga per riga: taglio senza F o a mandrino fermo, rapidi in
  X Y sotto Z0, G96 senza limite dei giri, T senza M6, H di un altro utensile, valori
  fuori misura, parentesi, cicli senza G80, fine mancante, righe non capite (la lettura
  va avanti e le segnala tutte).

## 2.8.0 - profilo disegnato col dito, pezzo 3D, simulazione a pannello
- Disegna un profilo (tornio): punti col tocco o tratto a mano libera semplificato in
  rette, aggancio alla griglia e alle orizzontali e verticali, punti da trascinare,
  quote, raccordi e smussi; vista 3D del pezzo tornito da girare col dito; il profilo
  passa a Nuovo programma ISO.
- Simulazione a pannello: quote grandi, giri con indicatore, avanzamento, utensile,
  righe del programma con la riga in lavoro; su tablet grafico e pannello affiancati.

## 2.7.0 - profili liberi, sequenza, foro completo, cicli del tornio, ricerca
- Profilo libero (rette, archi, raccordi, smussi): fresa con G41/G42 ed entrata e
  uscita; tornio con sgrossatura, passata sul sovrametallo e finitura G42.
- Fresa: tasca circolare a elica (parte e finisce al centro), asola, filetto a fresa.
- Tornio: troncatura, filetti trapezi e conici, cicli fissi a scelta (G71/G70, G75,
  G74, G76); la simulazione legge anche questi cicli.
- Sequenza: piu lavorazioni in un programma nell'ordine di officina, senza cambio per
  lo stesso utensile, con il controllo degli ordini impossibili. Foro completo:
  centrino, punta, smusso, maschio o alesatore.
- Ricerca veloce dalla home. Corretto: cambiando strategia in Fresatura i campi della
  lavorazione non si aggiornavano.

## 2.6.0 - velocita di taglio in un posto solo
- "Utensili e dati di taglio" diventa la prima scheda della Calcolatrice di taglio
- ("Per utensile"); la voce doppia esce dal menu. Chi l'aveva nei preferiti arriva alla
- calcolatrice.

## 2.5.1 - i post-processor dicono con quali controlli sono compatibili
- ISO: controlli Fanuc e simili. Cicli a nome: controlli Siemens Sinumerik. Dialogo a
- testo: controlli Heidenhain. Solo indicazione di compatibilita (nuova regola).

## 2.5.0 - correzione della tabella utensili, post-processor
- Correzione: la tabella utensili usava lo stesso posto della schermata "Utensili e
  dati di taglio"; dopo averla aperta, Nuovo programma ISO si bloccava senza campi.
  Ora la tabella sta a parte e si recupera quella gia fatta. Prova che lo riproduce.
- Post-processor: ISO, ISO con cicli a nome (fresa e tornio), dialogo a testo con
  righe numerate e cicli con parametri Q (fresa). Si sceglie in Impostazioni o nel
  listato; simulazione e foglio di attrezzaggio leggono sempre l'ISO.

## 2.4.0 - simulazione, apertura programmi, tabella utensili, pezzi, invio FTP
- Lettura ed esecuzione dei programmi ISO e delle macro (iso.js): archi, cicli di
  foratura, variabili, IF, WHILE, G65, M98; quote, utensili, tempo stimato.
- Simulazione animata passo per passo (3D, dall'alto, di fronte, sezione tornio).
- Apri un programma da testo o da file; listato con ricerca, modifica, Salva in...
- Tabella utensili personale da scegliere in Nuovo programma ISO.
- Pezzi: dati, origine, fissaggio, programmi, note, foto, misure con tolleranze,
  controllo delle misure prese con storico, foglio di attrezzaggio da stampare.
- Macro: misura con tastatore, pezzi in serie, griglia su piu origini; simulazione
  della macro con i valori dei parametri.
- APK: invio alla macchina via FTP, Salva in..., condivisione di file, stampa, foto.
- Copia di sicurezza di tutti i dati in un file e ripristino.

## 2.3.0 - dati di taglio per utensili in metallo duro
- Velocita di taglio e avanzamenti di serie rifatti per tutti i materiali con valori
- medi tipici dei cataloghi: fresa di sgrossatura e di finitura, punta in metallo duro,
- punta a inserti, alesatore, bareno, inserto da tornio, maschio rivestito. Prima le punte
- e gli alesatori avevano valori da acciaio rapido.

## 2.2.0 - APK per Android costruito dal repository
- Progetto Android (WebView) che apre le pagine dell'app dagli asset, con salvataggio
  in Download/Hich-Officina, condivisione, appunti e scelta dei file.
- Lavoro automatico: a ogni aggiornamento di main costruisce l'APK firmato sempre con
  la stessa chiave e lo pubblica nella pagina di download "apk".
- La pagina usa le funzioni del telefono quando gira dentro l'APK.

## 2.1.0 - Vc che segue il materiale, importa la tabella materiali
- Nuovo programma ISO: Vc e avanzamento sono campi veri, si riempiono dal materiale
  quando cambiano materiale, utensile, diametro o lavorazione, e si possono correggere.
  Giri e avanzamento al minuto si vedono subito sotto. Prima i valori automatici erano
  solo in grigio e la Vc non si vedeva.
- Materiali: importa la propria tabella dal testo JSON della libreria di Hich-CAM
  (incollato o da file); tornitura e densita restano quelle di serie se mancano.
- Calcolatrice fresatura: fz riadattato quando cambia il diametro.

## 2.0.0 - nuova grafica, programmi di fresa e tornio, macro, utensili
- Schermate a pila con home, preferiti e impostazioni; tema scuro blu e tema chiaro.
- Nuovo programma ISO: spianatura, contorno, tasca; foratura con centrino, punte in
  metallo duro e a inserti, alesatore, bareno, maschio, lamatore; tornio con interna,
  foratura in asse e filetto interno. Anteprima, listato colorato, programmi salvati.
- Macro CNC: modelli pronti e macro personali con parametri.
- Materiali del programma parametrico, modificabili; dati di taglio per utensile.
- Calcolatrice con peso, triangolo, rugosita; tolleranze con disegno; galleria esempi.

## 1.0.0 - calcolatori, G-code tornio e tabelle per telefono
- App web installabile, funziona senza rete. Prove dei calcoli e dell'interfaccia.

