// Lathely - base dell'interfaccia: elementi, memoria, schermate, avvisi, pannelli dal basso
(function (radice) {
  'use strict';
  const L = radice.L; L.VERSIONE = '1.2.0';
  /** Crea un elemento: h('div.classe', {attr}, figli...) */
  const h = L.h = function (sel, a, ...figli) {
    const [tag, ...cl] = sel.split('.'), e = document.createElement(tag || 'div'); if (cl.length) e.className = cl.join(' ');
    if (a && (a.nodeType || typeof a !== 'object' || Array.isArray(a))) { figli.unshift(a); a = null; }
    for (const k in a || {}) { const v = a[k]; if (v === undefined || v === null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'html') { e.innerHTML = L.tHtml(v); if (v.includes('<text')) (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(() => L.adatta(e))); } else if (k === 'style') e.style.cssText = v; else if (k === 'value') e.value = v; else e.setAttribute(k, v === true ? '' : k === 'aria-label' || k === 'title' || k === 'placeholder' ? L.t(v) : v); }
    const fermo = a && a['data-no'] !== undefined;                 // testo che non si traduce
    figli.flat(9).forEach(f => { if (f !== null && f !== undefined && f !== false) e.append(f.nodeType ? f : fermo ? String(f) : L.t(String(f))); }); return e;
  };
  L.it = (v, d) => { if (!isFinite(v)) return '–'; let s = d === undefined ? String(+(+v).toFixed(3)) : (+v).toFixed(d); if (/^-0(\.0*)?$/.test(s)) s = s.slice(1); return L.virgola ? s.replace('.', ',') : s; };
  L.num = s => { const v = parseFloat(String(s).trim().replace(',', '.')); return isFinite(v) ? v : NaN; };
  // testi piu lunghi dell'italiano nei disegni: si stringono finche non escono e non si toccano
  L.adatta = function (e) {
    e.querySelectorAll('svg').forEach(v => { const vb = v.viewBox.baseVal; if (!vb || !vb.width) return; const t = [...v.querySelectorAll('text')].filter(x => !x.getAttribute('transform')).map(x => ({ x, b: x.getBBox(), k: 1 })).filter(q => q.b.width);
      // una scritta dentro un riquadro grigio non deve uscirne
      const gr = [...v.querySelectorAll('rect.f-gr')].map(x => x.getBBox()); t.forEach(q => { const y = q.b.y + q.b.height / 2, g = gr.find(g => q.b.x >= g.x && q.b.x < g.x + g.width && y > g.y && y < g.y + g.height); q.fine = g ? g.x + g.width - 5 : vb.x + vb.width - 1; });
      const fascia = q => { const a = getComputedStyle(q.x).textAnchor, c = q.b.x + q.b.width / 2, w = q.b.width * q.k; return a === 'middle' ? [c - w / 2, c + w / 2] : a === 'end' ? [q.b.x + q.b.width - w, q.b.x + q.b.width] : [q.b.x, q.b.x + w]; };
      for (let g = 0; g < 14; g++) { let mosso = false; const giu = q => { if (q.k > 0.56) { q.k *= 0.94; mosso = true; } }; t.forEach((q, i) => { const [a, b] = fascia(q); if (a < vb.x + 1 && q.k * q.b.width > 8 || b > q.fine) giu(q); for (let j = i + 1; j < t.length; j++) { const r = t[j], [c, d] = fascia(r); if (Math.min(q.b.y + q.b.height, r.b.y + r.b.height) - Math.max(q.b.y, r.b.y) > 4 && Math.min(b, d) - Math.max(a, c) > -2) { giu(q); giu(r); } } }); if (!mosso) break; }
      t.forEach(q => { if (q.k < 1) q.x.style.fontSize = parseFloat(getComputedStyle(q.x).fontSize) * q.k + 'px'; }); });
  };
  L.testo = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- icone (tratto unico, 24x24) ---------- */
  const I = { sinistra: 'M15 5l-7 7 7 7', destra: 'M9 5l7 7-7 7', spazio: 'M5 10v5h14v-5', cancella: 'M9 5h11v14H9l-6-7zM12 9.500l5 5M17 9.500l-5 5', acapo: 'M19 5v8H6M10 8.500L5.500 13l4.500 4.500', stella: 'M12 3l2.700 5.700 6.300.800-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.800z', onda: 'M3 14l3-6 3 9 3-11 3 11 3-9 3 6', cono: 'M4 9l16-4v14L4 15zM2 12h20', gira: 'M20 12a8 8 0 1 1-2.500-5.800M18 2v5h-5', smusso: 'M4 20V11l7-7h9M4 11h7V4', filo: 'M4 7l3 10M8 7l3 10M12 7l3 10M16 7l3 10M3 7h15M6 17h15', fasce: 'M4 5h7v6H4zM13 13h7v6h-7zM2 12h20', codice: 'M8 6l-5 6 5 6M16 6l5 6-5 6M13.500 5l-3 14', strati: 'M12 3l9 5-9 5-9-5zM3 12.500l9 5 9-5M3 17l9 5 9-5', rombo: 'M12 2l7 10-7 10-7-10zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z', impara: 'M3 18V9h4V6h5v3h5v3h4v6zM7 9v9M12 6v12M17 9v9', macchina: 'M3 4h18v16H3zM6 7h8v6H6zM17 8h1M17 12h1M6 17h5M15 17h3', editor: 'M4 5h16M4 10h10M4 15h13M4 20h7', disegna: 'M4 17V9h6V6h6v11zM3 20h14M3 19v2M17 19v2M20 6v11', strumenti: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
    indietro: 'M15 5l-7 7 7 7', annulla: 'M9 5L4 10l5 5M4 10h10a5.500 5.500 0 0 1 0 11h-3', avanti: 'M9 5l7 7-7 7', su: 'M5 15l7-7 7 7', giu: 'M5 9l7 7 7-7', chiudi: 'M6 6l12 12M18 6L6 18', ok: 'M5 13l4 4L19 7', play: 'M8 5v14l11-7z', pausa: 'M8 5v14M16 5v14', passo: 'M6 5v14l8-7zM18 5v14', inizio: 'M18 5v14l-8-7zM6 5v14', fine: 'M5 5v14l6-7zM12 5v14l6-7zM20 5v14', cubo: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5', piano: 'M3 7h18v10H3zM3 12h18', sezione: 'M4 6h16v6H4zM4 18h16M8 6l-4 6M14 6l-6 6M20 6l-6 6', libro: 'M5 4h14v16H5zM9 4v16', salva: 'M5 4h11l3 3v13H5zM8 4v5h7M8 20v-6h8v6', peso: 'M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12', orologio: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 3', chiave: 'M14 4a5 5 0 0 0-2 7l-8 8 1 1 2 0 7-7a5 5 0 0 0 6-6l-3 2-2-1-1-2z', cestino: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', copia: 'M8 8h12v12H8zM16 8V4H4v12h4', dividi: 'M12 15V4M8 7l4-4 4 4M5 12v8h14v-8', piu: 'M12 5v14M5 12h14', meno: 'M5 12h14', impost: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 5v4M8 15v4', fiamma: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3 2-4 1 2 2 2 2 2 0-3 0-6 2-9z', bersaglio: 'M12 3v4M12 17v4M3 12h4M17 12h4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', insetto: 'M8 9h8v7a4 4 0 0 1-8 0zM9 9a3 3 0 0 1 6 0M4 8l4 3M20 8l-4 3M3 14h5M16 14h5M5 20l3-3M19 20l-3-3', carte: 'M4 7h11v14H4zM8 7V3h12v14h-5', dado: 'M5 5h14v14H5zM9 9h.01M15 15h.01M15 9h.01M9 15h.01M12 12h.01', calibro: 'M3 5h18v5H3zM5 10v8l3-3v-5M14 10v8l-3-3v-5M9 5v2M13 5v2M17 5v2', tastiera: 'M3 6h18v12H3zM7 10h.01M11 10h.01M15 10h.01M8 14h8', aiuto: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .8-1 1.7M12 17h.01', premio: 'M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 5 3.500 5M17 6h3c0 3-1 5-3.500 5M12 14v4M8 20h8', allinea: 'M4 4l5 5M4 9V4h5M20 20l-5-5M20 15v5h-5M20 4l-5 5M15 4h5v5M4 20l5-5M9 20H4v-5', foglio: 'M6 3h9l4 4v14H6zM9 11h7M9 15h7', lente: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5' };
  L.ico = (n, c) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ico ' + (n === 'avanti' || n === 'indietro' ? 'verso ' : '') + (c || '')); s.setAttribute('aria-hidden', 'true'); s.innerHTML = '<path d="' + (I[n] || I.aiuto) + '"/>'; return s; };
  /** Segni dei tasti disegnati, non scritti: certi caratteri mancano in alcuni telefoni */
  const SEGNI = { '⌫': 'cancella', '⏎': 'acapo', '◀': 'sinistra', '▶': 'destra', '▲': 'su', '▼': 'giu', ' ': 'spazio' }; L.segno = k => SEGNI[k] ? L.ico(SEGNI[k]) : k;
  L.tasto = (testo, su, o) => { o = o || {}; return h('button.tasto' + (o.c ? '.' + o.c : ''), { type: 'button', onclick: su, disabled: o.no, 'aria-label': o.eti }, o.ico && L.ico(o.ico), testo && h('span', testo)); };
  L.tondo = (ico, eti, su, c) => h('button.tondo' + (c ? '.' + c : ''), { type: 'button', onclick: su, 'aria-label': eti, title: eti }, L.ico(ico));

  /* ---------- memoria ---------- */
  const CHIAVE = 'lathely-1', FORMA = () => ({ xp: 0, fatte: {}, sfide: {}, cacce: {}, giorni: [], prog: [], pezzo: null, corrente: null, bozze: {}, prefs: { tema: 'auto', suoni: true, vibra: true, vel: 3, d3: false, testo: 'normale', sveglio: false, lingua: '' }, premi: {}, ripasso: { giuste: 0, deboli: {} }, guide: {}, errori: {}, visto: false, palestra: {}, esame: null, torretta: null });
  const M = L.mem = FORMA();
  function leggi() {
    let d = null; const A = radice.Android; try { d = JSON.parse(localStorage.getItem(CHIAVE) || 'null'); } catch (e) { d = null; }
    // memoria vuota o rovinata: sul telefono c'e una seconda copia in un file dell'app
    if ((!d || typeof d !== 'object') && A && A.leggiCopia) try { d = JSON.parse(A.leggiCopia() || 'null'); } catch (e) { d = null; } if (!d || typeof d !== 'object') d = {};
    const f = FORMA(); for (const k in f) { const v = d[k], tipo = Array.isArray(f[k]) ? 'lista' : f[k] === null ? 'libero' : typeof f[k]; const ok = tipo === 'lista' ? Array.isArray(v) : tipo === 'libero' ? v === null || typeof v === 'object' : tipo === 'object' ? v && typeof v === 'object' && !Array.isArray(v) : typeof v === tipo && (tipo !== 'number' || isFinite(v)); M[k] = ok && v !== undefined ? (tipo === 'object' ? Object.assign(f[k], v) : v) : f[k]; }
    M.prog = M.prog.filter(p => p && typeof p.codice === 'string' && p.id); if (M.pezzo && !Array.isArray(M.pezzo.tratti)) M.pezzo = null; if (!(M.prefs.vel >= 1 && M.prefs.vel <= 5)) M.prefs.vel = 3;
  }
  let conto = 0; L.salva = () => { clearTimeout(conto); conto = setTimeout(L.salvaOra, 150); };
  let fermo = false; L.salvaOra = () => { if (fermo) return; clearTimeout(conto); const t = JSON.stringify(M); try { localStorage.setItem(CHIAVE, t); } catch (e) { L.avviso('Memoria piena: non riesco a salvare'); } try { if (radice.Android && radice.Android.scriviCopia) radice.Android.scriviCopia(t); } catch (e) { /* resta la prima copia */ } };
  /** Mette al posto dei dati quelli di una copia: da qui in poi niente deve riscrivere quelli vecchi */
  L.ripristina = d => { clearTimeout(conto); fermo = true; const t = JSON.stringify(d); localStorage.setItem(CHIAVE, t); try { if (radice.Android && radice.Android.scriviCopia) radice.Android.scriviCopia(t); } catch (e) { /* resta la prima copia */ } };
  if (radice.addEventListener) radice.addEventListener('pagehide', () => L.salvaOra());
  L.azzeraTutto = () => { Object.assign(M, FORMA()); L.salvaOra(); };
  const oggi = L.oggi = d => { d = d || new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  L.serie = () => { let n = 0; const d = new Date(), s = new Set(M.giorni); if (!s.has(oggi(d))) d.setDate(d.getDate() - 1); while (s.has(oggi(d))) { n++; d.setDate(d.getDate() - 1); } return n; };
  L.punti = function (n, perche) { const a = L.grado(M.xp).n; M.xp += n; const g = oggi(); if (!M.giorni.includes(g)) M.giorni.push(g); if (M.giorni.length > 400) M.giorni = M.giorni.slice(-400); L.salva(); const b = L.grado(M.xp); if (b.n > a) setTimeout(() => { L.suono('festa'); L.foglio('Nuovo grado', h('div.festa', h('div.medaglia', L.ico('premio')), h('h2', b.nome), h('p', 'Hai raggiunto ' + M.xp + ' punti.'))); }, 700); void perche; };

  /* ---------- suoni e vibrazione ---------- */
  let ac = null;
  L.suono = function (t) {
    if (M.prefs.vibra) { const v = { tocco: 8, giusto: 25, errore: [40, 50, 40], festa: [30, 40, 30, 40, 80], urto: 200 }[t]; try { if (radice.Android && radice.Android.vibra) radice.Android.vibra(Array.isArray(v) ? 90 : v); else if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(v); } catch (e) { /* senza vibrazione */ } }
    if (!M.prefs.suoni || t === 'tocco') return; try { ac = ac || new (radice.AudioContext || radice.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const no = { giusto: [[660, 0], [990, 0.09]], errore: [[220, 0], [165, 0.12]], festa: [[523, 0], [659, 0.1], [784, 0.2], [1046, 0.3]], urto: [[90, 0], [60, 0.08], [48, 0.18]] }[t] || []; no.forEach(([f, q]) => { const o = ac.createOscillator(), g = ac.createGain(), a = ac.currentTime + q; o.type = t === 'urto' ? 'sawtooth' : 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, a); g.gain.exponentialRampToValueAtTime(0.12, a + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, a + 0.2); o.connect(g).connect(ac.destination); o.start(a); o.stop(a + 0.22); }); } catch (e) { /* senza audio */ }
  };

  /* ---------- avvisi e pannelli ---------- */
  L.avviso = function (t, tipo) { const z = document.getElementById('avvisi'), e = h('div.avviso' + (tipo ? '.' + tipo : ''), t); z.replaceChildren(e); clearTimeout(L._av); L._av = setTimeout(() => e.remove(), 3200); };
  const pila = [];
  L.foglio = function (titolo, corpo, o) {
    o = o || {}; const primo = document.activeElement, chiudi = () => { const i = pila.indexOf(voce); if (i < 0) return; pila.splice(i, 1); velo.classList.add('via'); setTimeout(() => velo.remove(), 200); if (o.chiuso) o.chiuso(); if (primo && primo.isConnected) primo.focus({ preventScroll: true }); };
    const p = h('section.foglio' + (o.alto ? '.tutto' : ''), { role: 'dialog', 'aria-modal': 'true', 'aria-label': titolo, tabindex: '-1' }, h('header', h('h2', titolo), L.tondo('chiudi', 'Chiudi', () => chiudi())), h('div.corpo', corpo), o.piede && h('footer', o.piede)), velo = h('div.velo', { onclick: e => { if (e.target === velo) chiudi(); } }, p), voce = { chiudi, velo }; pila.push(voce); document.getElementById('strati').append(velo); p.focus({ preventScroll: true }); return { chiudi, el: p };
  };
  L.chiedi = (titolo, testo, si, su) => { const f = L.foglio(titolo, h('p', testo), { piede: [L.tasto('Annulla', () => f.chiudi()), L.tasto(si, () => { f.chiudi(); su(); }, { c: 'pericolo' })] }); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && pila.length) pila[pila.length - 1].chiudi(); });

  /* ---------- schermate ---------- */
  L.schermi = {}; let viva = null, chiave = '';
  const SEZIONI = [['impara', 'Impara'], ['macchina', 'Macchina'], ['editor', 'Editor'], ['disegna', 'Disegna'], ['strumenti', 'Strumenti']], CASA = { lezione: 'impara', sfide: 'impara', caccia: 'impara', ripasso: 'impara', profilo: 'impara', palestra: 'impara', esame: 'impara', cerca: 'impara', benvenuto: 'impara' };
  L.vai = r => { if (location.hash === r) mostra(); else location.hash = r; };
  L.testata = (titolo, o) => { o = o || {}; return h('header.testata', o.indietro && L.tondo('indietro', 'Indietro', () => L.vai(o.indietro)), h('div.tit', h('h1', titolo), o.sotto && h('p', o.sotto)), h('div.azioni', o.azioni)); };
  const sicuro = a => { try { return decodeURIComponent(a); } catch (e) { return a; } };
  function mostra() {
    const [n, ...arg] = (location.hash.slice(1) || 'impara').split('/'), nome = L.schermi[n] ? n : 'impara'; if (viva && viva.via) viva.via(); viva = null; document.getElementById('avvisi').replaceChildren(); while (pila.length) { const p = pila.pop(); p.velo.remove(); }
    const v = document.getElementById('vista'), s = L.schermi[nome]; document.body.dataset.schermo = nome; delete document.body.dataset.pieno; const nodi = s(...arg.map(sicuro)); viva = nodi; v.className = 'v-' + nome + (nodi.classe ? ' ' + nodi.classe : ''); if (nodi.pieno) document.body.dataset.pieno = 'si'; v.replaceChildren(...[].concat(nodi.el)); if (chiave !== location.hash) v.scrollTop = 0; chiave = location.hash;
    const casa = CASA[nome] || nome; document.getElementById('barra').replaceChildren(h('div.marchio', L.logo(), h('b', { 'data-no': '' }, 'Lathely')), ...SEZIONI.map(([k, t]) => h('a', { href: '#' + k, 'aria-current': k === casa ? 'page' : null }, L.ico(k), h('span', t)))); if (nodi.dopo) nodi.dopo();
  }
  L.rifai = mostra;
  L.logo = () => { const s = h('span.logo'); s.innerHTML = '<svg viewBox="24 17 66 70" aria-hidden="true"><path d="M35 25V68a10 10 0 0 0 10 10H58" fill="none" stroke="currentColor" stroke-width="11" stroke-linecap="round"/><path d="M58 78H69a9.5 9.5 0 0 0 0-19a4 4 0 0 0-3.5 4.6" fill="none" stroke="var(--caldo)" stroke-width="11" stroke-linecap="round"/><path d="M57 27l18 5-5 18-18-5z" fill="var(--oro)"/></svg>'; return s; };
  L.leggibile = () => { document.documentElement.classList.toggle('grande', M.prefs.testo === 'grande'); };
  // schermo acceso: sul telefono lo tiene l'app, nel browser il blocco dello schermo
  let sveglia = null; L.sveglio = () => { const si = !!M.prefs.sveglio; try { if (radice.Android && radice.Android.sveglio) radice.Android.sveglio(si); else if (navigator.wakeLock) { if (si && !sveglia && !document.hidden) navigator.wakeLock.request('screen').then(w => { sveglia = w; w.addEventListener('release', () => { sveglia = null; }); }).catch(() => {}); else if (!si && sveglia) sveglia.release(); } } catch (e) { /* non si puo */ } };
  L.tema = () => { const t = M.prefs.tema, s = t === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'scuro' : 'chiaro') : t; document.documentElement.dataset.tema = s; try { if (radice.Android && radice.Android.tema) radice.Android.tema(s === 'scuro'); } catch (e) { /* solo su Android */ } };
  // tasto Indietro del telefono: true se l'app l'ha usato
  L.indietro = function () { if (pila.length) { pila[pila.length - 1].chiudi(); return true; } const n = (location.hash.slice(1) || 'impara').split('/'); if (viva && viva.indietro && viva.indietro()) return true; if (n[0] === 'impara' || !n[0]) return false; if (n[0] === 'editor' && n[1]) L.vai('#sfide'); else if (n.length > 1 && !CASA[n[0]]) L.vai('#' + n[0]); else L.vai('#impara'); return true; };
  L.esporta = function (nome, testo) {
    if (radice.Android && radice.Android.condividi) { const f = L.foglio(nome, h('div.elenco', h('button.voce', { type: 'button', onclick: () => { f.chiudi(); radice.Android.salva(nome, testo); } }, L.ico('salva'), h('b', 'Salva sul telefono o su chiavetta'), L.ico('avanti')), h('button.voce', { type: 'button', onclick: () => { f.chiudi(); radice.Android.condividi(nome, testo); } }, L.ico('dividi'), h('b', 'Condividi con un\'altra app'), L.ico('avanti')))); return; }
    try { const f = new File([testo], nome, { type: 'text/plain' }); if (navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f], title: nome }).catch(() => {}); return; } } catch (e) { /* si scarica */ }
    const a = h('a', { href: URL.createObjectURL(new Blob([testo], { type: 'text/plain' })), download: nome }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  L.avvia = function () { leggi(); L.tema(); L.leggibile(); L.sveglio(); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { L.tema(); mostra(); }); window.addEventListener('hashchange', () => { if (viva) mostra(); }); window.addEventListener('pagehide', L.salvaOra); document.addEventListener('visibilitychange', () => { if (document.hidden) L.salvaOra(); else L.sveglio(); });
    L.cambiaLingua(L.LINGUE.some(x => x[0] === M.prefs.lingua) ? M.prefs.lingua : L.linguaTelefono()).then(() => { if (!M.visto && !M.xp && !location.hash) location.replace('#benvenuto'); mostra(); }); };
})(window);
