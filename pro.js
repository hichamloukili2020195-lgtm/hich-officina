// ===== Hich-Officina Pro: cosa e a pagamento, la schermata di acquisto, il ponte con Google Play (APK) =====
// Regole: i calcoli di base, le tabelle, i codici G e M, il programma ISO a mano, il controllo e la simulazione 2D restano gratis.
// Pro (acquisto unico) sblocca: simulazione 3D e confronto col disegno, lettura da foto, lavoro guidato e CAD, editor e cicli del tornio.
// Il blocco c'e SOLO nell'APK con il pagamento (window.Android.proStato): il sito e gli APK vecchi restano completi.
(function () {
  'use strict';
  const A = window.App, O = A.O, el = A.el;

  // schermate intere che fanno parte di Pro: id -> nome
  const BLOCCATE = { lavoro: 'Disegna e lavora', cad: 'CAD fresa', disegno: 'CAD tornio', dalDisegno: 'Dal disegno al pezzo' };
  const INCLUSO = [
    ['Simulazione 3D con materiale e percorso', 'Vista 3D della fresa e del tornio, confronto col disegno'],
    ['Lettura da foto', 'Programmi, disegni e quote letti dalla fotocamera'],
    ['Lavoro guidato e CAD', 'Disegna e lavora in 4 passi, CAD fresa e CAD tornio'],
    ['Editor dei programmi', 'Colori, suggerimenti dei codici G e M, errori sulla riga'],
    ['Cicli del tornio nella simulazione', 'G71-G76, G90, G92, G94 con le passate']
  ];
  const GRATIS = 'Restano sempre gratis: calcoli di taglio, tolleranze, filetti, tabelle, materiali, codici G e M, programma ISO scritto a mano, controllo e simulazione 2D, macro, pezzi e utensili.';

  // proLibero: la versione di prova dell'APK (senza PRO_BLOCCO) lascia tutto aperto, come il sito
  const ponte = () => {
    const a = A.ANDROID;
    if (!a || typeof a.proStato !== 'function') return null;
    try { if (typeof a.proLibero === 'function' && a.proLibero()) return null; } catch (e) { /* si blocca */ }
    return a;
  };
  const disponibile = () => !!ponte();
  let stato = 'incerto', prezzo = '';
  const leggi = () => { try { stato = String(ponte().proStato()); prezzo = String(ponte().proPrezzo() || prezzo); } catch (e) { stato = 'incerto'; } };
  if (disponibile()) leggi();

  /** Pro attivo? Senza pagamento (sito, APK vecchi) e sempre vero. Se Google Play non risponde (nessuna rete) vale l'ultimo acquisto riconosciuto. */
  function attivo() {
    if (!disponibile()) return true;
    if (stato === 'si') return true;
    return stato === 'incerto' && !!A.mem.proOk;
  }
  const bloccata = id => disponibile() && !attivo() && !!BLOCCATE[id];
  const limiti = () => { O.proLimiti = attivo() ? null : { cicliTornio: true }; };
  limiti();

  /** Per le funzioni dentro una schermata libera: vero se si puo, altrimenti apre la schermata Pro. */
  function chiedi(nome) {
    if (attivo()) return true;
    A.param.proDa = nome || null; A.vai('pro');
    return false;
  }

  window.__proCambiato = (st, pr) => {
    const prima = attivo();
    stato = String(st || 'incerto'); if (pr) prezzo = String(pr);
    if (stato === 'si') A.mem.proOk = true; else if (stato === 'no') A.mem.proOk = false;
    A.salva(); limiti();
    if (prima !== attivo() && A.attuale) {
      if (attivo() && A.attuale() === 'pro' && A.param.proTorna) { A.param.proTorna = false; A.avviso('Pro attivo: grazie!'); if (A.indietro) A.indietro(); return; }
      A.ridisegna();
    } else if (A.attuale && A.attuale() === 'pro') A.ridisegna();
  };

  function azione(fn, messaggio) { try { fn(); A.avviso(messaggio); } catch (e) { A.avviso('Google Play non risponde: riprova tra poco'); } }

  /** Riquadro con lo stato di Pro e i due pulsanti: nella schermata Pro e in Impostazioni. */
  function riquadro() {
    leggi();
    const box = el('div', { class: 'pro-riquadro' });
    if (attivo() && stato === 'si') {
      box.append(el('div', { class: 'pro-stato si', testo: 'Pro attivo: grazie!' }));
    } else {
      if (stato === 'attesa') box.append(el('div', { class: 'pro-stato', testo: 'Pagamento in attesa di conferma da Google Play.' }));
      box.append(el('button', { class: 'pul', id: 'pro-acquista', type: 'button', testo: 'Sblocca Pro' + (prezzo ? ' · ' + prezzo : '') + ' · una volta sola',
        onclick: () => { A.param.proTorna = true; azione(() => ponte().proAcquista(), 'Apro Google Play...'); } }));
    }
    box.append(el('button', { class: 'pul sec', id: 'pro-ripristina', type: 'button', testo: 'Ripristina l\'acquisto',
      onclick: () => azione(() => ponte().proRipristina(), 'Controllo con Google Play...') }));
    return box;
  }

  function schermataPro(m, nome) {
    const da = nome || A.param.proDa;
    A.param.proDa = null;
    m.appendChild(el('div', { class: 'pro-testa' }, [
      el('div', { class: 'pro-titolo', testo: 'Hich-Officina Pro' }),
      el('div', { class: 'pro-sotto', testo: da ? '«' + da + '» fa parte di Pro.' : 'Un acquisto solo, per sempre, su tutti i tuoi telefoni.' })]));
    if (!disponibile()) {
      m.appendChild(A.info('Qui, sul sito, e gia tutto aperto. Pro serve solo nell\'app Android dal Play Store.'));
    }
    m.appendChild(el('div', { class: 'pannello pro-elenco' }, INCLUSO.map(([t, s]) => el('div', { class: 'pro-voce' }, [el('span', { class: 'pro-spunta', html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' }), el('div', {}, [el('b', { testo: t }), el('small', { testo: s })])]))));
    if (disponibile()) m.appendChild(riquadro());
    m.appendChild(el('p', { class: 'leggenda', testo: GRATIS }));
  }
  A.schermi.pro = { titolo: 'Hich-Officina Pro', preferibile: false, render: m => schermataPro(m, null) };

  // le schermate di Pro mostrano la schermata di acquisto finche non si sblocca
  Object.keys(BLOCCATE).forEach(id => {
    const s = A.schermi[id]; if (!s || s.proIncluso) return;
    const originale = s.render.bind(s);
    s.render = m => (attivo() ? originale(m) : schermataPro(m, BLOCCATE[id]));
    s.proIncluso = true;
  });

  A.pro = { disponibile, attivo, bloccata, chiedi, riquadro, schermata: schermataPro, BLOCCATE: Object.assign({}, BLOCCATE) };
})();
