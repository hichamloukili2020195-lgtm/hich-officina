# CNC Toolbox: regole per Claude Code

Fino alla 2.81 si chiamava Hich-Officina. Restano col nome vecchio, e non si cambiano (si perderebbero dati e link): `it.hich.officina`, le chiavi
`hich-officina-*` della memoria e delle copie, il repository e l'indirizzo del sito. Prova: `prove/nome.js`.

App per officina (fresa e tornio) in italiano: calcoli di taglio, programmi ISO, macro, simulazione, controllo errori,
pezzi e attrezzaggio. Sito (pagine statiche) + APK Android (WebView). Lavora in italiano: messaggi, commenti, CHANGELOG,
manuale. Rispondi in modo breve.

## Regole che non si cambiano
- **Nomi di aziende, marchi e controlli**: mai, da nessuna parte (codice, interfaccia, README, commit). **Eccezioni**
  (decise dall'utente): i post-processor possono dire con quali controlli sono compatibili, solo come indicazione di
  compatibilita, senza loghi e senza versioni del linguaggio. E "YouTube" per il canale
  dell'autore: solo come testo, senza logo (`icone/canale.png` e il logo del canale dell'autore, quello si puo usare).
- **Mai programmi dei clienti** nelle prove o nel materiale pubblico.
- **Niente librerie nuove senza chiedere.** Gia presenti: three.js (`three.min.js`, vista 3D), CodeMirror 6 (`editor.min.js`, editor dei
  programmi: si ricostruisce con `node tools/editor.js`), nell'APK il riconoscimento del testo del telefono. Licenze in `docs/LICENZE_TERZI.md`.
- Fasi piccole: prima gli errori, poi i miglioramenti. Ogni bug: prima la prova che lo riproduce, poi la correzione.
  Ogni funzione nuova: una prova.
- Le regole di officina (ordine delle lavorazioni, preforo, smussi, entrata e uscita perpendicolari al centro) non si
  cambiano senza chiedere.
- I dati di taglio e i programmi sono indicativi: vanno sempre controllati prima di lavorare.

## Struttura
- `calcoli.js` formule, materiali, dati di taglio, tolleranze. `tornio.js` programmi del tornio. `programmi.js` fresa, sequenza, schemi
  dei fori, macro. `profilo.js` profili liberi. `iso.js` lettura, simulazione e controllo dei programmi ISO e delle macro.
  `post.js` linguaggi delle macchine. `ciclo.js` ciclo di lavoro proposto e quote da un disegno.
  `formule.js` le formule mostrate da "Come si calcola" (un calcolatore nuovo va anche li).
- `app.js` base dell'interfaccia (schermate a pila con `#nome`, memoria, moduli). `schermi_*.js` le schermate (`schermi_iso.js`
  listato e apertura, `schermi_simula.js` simulazione; `schermi_lavoro.js` lavoro guidato con `lavoro_disegno.js` e
  `lavoro_passi.js`; `schermi_pratica.js` correttore di usura, ripartenza, problemi e rimedi, contapezzi, con i conti in
  `officina.js`, più pezzi sulla tavola e modifica in blocco in `serie.js` e i testi in `rimedi.js`). `norme.js` sedi di viti, linguette e anelli elastici, posizione vera, blocchetti,
  emulsione, sporgenza, fine della serie, con le schermate in `schermi_norme.js`. `codice_editor.js` editor dei programmi. `ricevi.js` i file arrivati da fuori (Condividi e Apri con del telefono, trascinati sulla pagina, aperti dall'app installata sul PC) vanno nella schermata giusta: nell'APK li prende `Ricevi.java` e li passa a pezzi `Arrivo.java`. `pro.js` versione a pagamento, spenta: dalla 2.82 l'APK non ha
  il sistema di pagamento e tutto e aperto (`Acquisti.java` e la libreria si ritrovano nella 2.81.1; il blocco c'e solo con `window.Android.proStato`). `lingua.js` + `lingua_en.js` cambio lingua (dizionario italiano -> inglese: ogni testo nuovo va aggiunto; `LINGUA_MANCA=1 node prove/lingua.js` elenca i mancanti). Le altre 10 lingue: `lingua_chiavi.js` e `lingua_xx.js` si GENERANO con `node tools/lingue.js` da `tools/lingue/` (`chiavi.txt`: una chiave italiana per riga, si aggiunge solo in fondo; `xx.N.txt`: blocchi `#n` da 10 righe, `=` = in inglese), e con loro i testi del telefono `android/app/src/main/res/values-xx/` (scorciatoie dell'icona, Condividi); `lingua_carica.js` carica solo quella scelta, `sw.js` tiene senza rete solo quelle usate. `verifiche.js` + `schermi_fiducia.js`: pronto per la macchina, controllo dell'app, copie automatiche, valori insoliti. `stile.css`. Ogni script nuovo va in `app.html` e nella lista di `sw.js`.
- `lezioni.js` + `schermi_impara.js`: "Impara", le lezioni (codice V1, V2... lo stesso mostrato nei video) con esercizi e programmi con un errore da trovare; il controllo dei programmi
  rimanda alla lezione giusta. Il video di una lezione va in `sito.json`, `video`, con chiave `impara-` + nome della lezione.
- `contatto.js` si GENERA con `node tools/sito.js` da `sito.json` (l'indirizzo di contatto non va scritto a mano nel codice).
  Li stanno anche il canale (`youtube`) e i video delle singole schermate (`video`: nome della schermata o della voce della guida -> indirizzo): vuoti = nessun link.
  I video si aprono fuori dall'app, mai dentro, e mai premi in cambio di iscrizioni o visualizzazioni.
- Sito: `index.html`, `guida.html`, `novita.html`, `privacy.html`, `404.html`, `sito.css` si GENERANO con `node tools/sito.js` (dati personali in `sito.json`): non si modificano a mano. L'app e `app.html`.
- `sw.js` funzionamento senza rete (cambia VERSIONE a ogni rilascio). `manifest.webmanifest`. `android/` progetto Android.
- La forma dei dati salvati e in `FORMA` (`app.js`): una sezione o lista nuova va aggiunta li, cosi una copia rovinata non rompe la schermata.
- Le schermate si registrano in `App.schermi`; i campi si costruiscono con `App.modulo`; i dati sono in `App.mem`
  (`localStorage`, chiave `hich-officina-v2`).

- `lathely/` app a parte (Lathely, impara il tornio) con le sue pagine, prove, CHANGELOG e APK: vedi `lathely/README.md`. `lathely/app/comuni/` sono copie di `calcoli.js`, `filetti.js` e `three.min.js`: se cambiano nella radice vanno ricopiate.

## Prove
- `node prove/tutte.js` (= `npm test`): sintassi, versione coerente, pagine del sito aggiornate, calcoli (`prove/prove.js`), prova a tappeto
  (`prove/tappeto.js`: migliaia di combinazioni, senza NaN e senza segnalazioni), pezzi a caso (`prove/pezzi.js [quanti] [seme]`:
  programma simulato e confrontato col disegno), disegni del CAD a caso (`prove/disegni.js`), programmi scritti a mano a caso
  (`prove/mano.js`), codici speciali contro lo stesso programma scritto per esteso (`prove/speciali.js [quanti] [seme]`), programmi rovinati (`prove/rovinati.js`), file DXF a caso
  (`prove/dxf.js`), curve e blocchi dei DXF (`prove/curve.js`), entrate nei profili chiusi (`prove/entrate.js`), fresa contro pareti e isole (`prove/affondi.js`), tabelle e formule contro valori noti (`prove/riferimenti.js`), copie, annulla e controlli (`prove/fiducia.js`), link al canale e ai video (`prove/canale.js`), lezioni ed esercizi (`prove/impara.js`), numeri impossibili in ogni campo (`prove/estremi.js`), formule di "Come si calcola" rifatte da un lettore indipendente (`prove/formule.js`), testi composti in tutte le lingue (`prove/testi.js [seme]`), quello che scrive l'utente mai tradotto (`prove/scritti.js [lingue]`; sullo schermo un nome suo passa da `App.scritto`, un testo dell'app che entra nei suoi dati da `App.trad`), lingua senza rete (`prove/senza_rete.js`), file letti e riscritti in ogni codifica e lettere che le macchine non leggono (`prove/file.js`), file arrivati da un'altra app o trascinati sulla pagina, ognuno nella sua schermata (`prove/ricevi.js`: anche `Arrivo.java` con `javac`), parte Android (`prove/telefono.js`: ogni frase dei file Java tradotta, l'invio alla macchina contro un server finto con `javac`, il salvataggio di un file con un nome che c'è già), memoria del telefono rovinata (`prove/memoria.js [seme] [secondi]`), interfaccia toccata a caso (`prove/scimmia.js [seme] [secondi]`), interfaccia (`prove/ui.js`, serve il
  browser di prova gia installato: se manca viene saltata).
- `prove/ritraduci.js` rilegge i linguaggi delle macchine e confronta ogni movimento con l'ISO (lo usano pezzi, disegni, mano e prove).
- Il lavoro automatico dell'APK lancia tutte le prove: se una fallisce non si costruisce l'APK.

## Rilascio (una fase = un rilascio)
1. Modifiche e prove verdi. Versione nuova in `app.js` (`VERSIONE`), `sw.js`, `package.json`, voce in `CHANGELOG.md`.
2. Commit su `main` con il trailer indicato dall'ambiente della sessione, push: GitHub pubblica il sito e costruisce
   l'APK (pagina di download "apk").
3. Resoconto: cosa e cambiato, cosa non e stato provato (macchina reale, telefono vero), cosa serve decidere.
