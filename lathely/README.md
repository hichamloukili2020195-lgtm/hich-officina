# Lathely

App Android in italiano per imparare a programmare il tornio a bordo macchina: lezioni, simulatore, pannello virtuale,
disegno del pezzo, tabelle e calcoli. Funziona senza rete e non raccoglie dati.

- `app/` le pagine dell'app (HTML, JS, CSS; si provano aprendo `app/index.html` nel browser). `app/comuni/` sono copie dei file della radice.
- `android/` progetto dell'APK (WebView, nessuna libreria, nessun permesso di rete).
- `prove/` prove: `node lathely/prove/tutte.js`. `prove/foto.js` fotografa le schermate.
- `strumenti/icone.js` rigenera le icone da `app/icone/icona.svg`. `negozio/` immagine per il negozio.

Costruire l'APK: `cd lathely/android && gradle assembleRelease`.

I programmi e i dati di taglio sono indicativi: vanno sempre controllati in simulazione e in blocco singolo. Licenze dei componenti: `app/licenze.js`.
