# Lathely

App Android in 12 lingue per imparare a programmare il tornio a bordo macchina: lezioni, simulatore, pannello virtuale,
disegno del pezzo, tabelle e calcoli. Funziona senza rete e non raccoglie dati.

- `app/` le pagine dell'app (HTML, JS, CSS; si provano aprendo `app/index.html` nel browser). `app/comuni/` sono copie dei file della radice.
- `android/` progetto dell'APK (WebView, nessuna libreria, nessun permesso di rete).
- `prove/` prove: `node lathely/prove/tutte.js`. `prove/foto.js` fotografa le schermate.
- `tools/` lingue: `tools/traduzioni/it.txt` è l'elenco numerato dei testi, un file per lingua accanto; `node lathely/tools/lingue.js`
  controlla e costruisce `app/lingue/*.js`, `node lathely/tools/lingue.js nuovi` elenca i testi del codice ancora da tradurre
  (quelli che non si vedono mai vanno in `salta.txt`). `prove/lingue.js` gira tutta l'app in ogni lingua. I caratteri dell'app coprono
  le lettere latine e, nel codice, il cirillico; per gli altri alfabeti si usa il carattere del telefono.
- `strumenti/icone.js` rigenera le icone da `app/icone/icona.svg`. `negozio/` testi e immagini per il negozio (`strumenti/negozio.js`), `privacy.html` informativa.

Costruire l'APK: `cd lathely/android && gradle assembleRelease`.

I programmi e i dati di taglio sono indicativi: vanno sempre controllati in simulazione e in blocco singolo. Licenze dei componenti: `app/licenze.js`.
