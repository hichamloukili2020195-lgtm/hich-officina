// Carica il dizionario della lingua scelta (solo quello: l'italiano e l'inglese ci sono sempre). Va eseguito mentre la pagina si apre,
// prima che l'app disegni qualcosa: per questo scrive gli script nella pagina invece di aggiungerli dopo.
(function () {
  'use strict';
  let scelta = 'auto';
  try { scelta = ((JSON.parse(localStorage.getItem('hich-officina-v2') || '{}') || {}).imp || {}).lingua || 'auto'; } catch (e) { /* dati rovinati: automatica */ }
  const l = window.Lingua.quale(scelta);
  if (window.Lingua.CON_FILE.includes(l)) document.write('<script src="lingua_chiavi.js"></' + 'script><script src="lingua_' + l + '.js"></' + 'script>');
})();
