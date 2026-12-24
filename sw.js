// Cache per usare l'app senza rete. Cambia VERSIONE a ogni aggiornamento dei file.
const VERSIONE = 'hich-officina-2.73.1';
const FILE = ['./app.html', './stile.css', './lingua.js', './lingua_en.js', './lingua_en_messaggi.js', './lingua_carica.js', './lingua_chiavi.js', './lingua_es.js', './lingua_fr.js', './lingua_de.js', './lingua_tr.js', './lingua_ru.js', './lingua_ar.js', './lingua_hi.js', './lingua_zh.js', './lingua_ja.js', './lingua_ko.js', './calcoli.js', './tornio.js', './programmi.js', './profilo.js', './filetti.js', './iso.js', './spiega.js', './codici.js', './materiale.js', './post.js', './ciclo.js', './cad.js', './modifica.js', './vincoli.js', './font.js', './durezze.js', './dxf.js', './qr.js', './pdf.js', './lavoro.js', './officina.js', './serie.js', './rimedi.js', './lingua_en_pratica.js', './disegno_foto.js', './profilo_foto.js', './contatto.js', './app.js', './schermi_calcoli.js',
  './schermi_programma.js', './schermi_macro.js', './schermi_altro.js', './norme.js', './schermi_norme.js', './schermi_iso.js', './schermi_simula.js', './schermi_spiega.js', './schermi_materiale.js', './vista3d.js', './three.min.js', './codice_editor.js', './pro.js', './editor.min.js', './schermi_officina.js', './schermi_pratica.js', './verifiche.js', './schermi_fiducia.js', './schermi_disegno.js', './schermi_cad.js', './schermi_lavoro.js', './lavoro_disegno.js', './lavoro_passi.js', './schermi_disegno_foto.js', './schermi_profilo_foto.js', './schermi_ciclo.js', './schermi_angolo.js', './schermi_dati.js', './guida_dati.js', './schermi_guida.js', './schermi_codici.js', './manifest.webmanifest',
  './icone/icona-192.png', './icone/testata.jpg', './icone/sfondo.jpg', './icone/icona-512.png', './icone/icona-maskable-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSIONE).then(c => c.addAll(FILE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== VERSIONE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
