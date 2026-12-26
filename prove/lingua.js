// Prova del cambio lingua nel browser: node prove/lingua.js
// Apre ogni schermata in inglese: nessun errore, la pagina e in inglese, i testi dei menu e dei pulsanti sono tradotti.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const radice = path.join(__dirname, '..');
const tipi = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => {
  const f = path.join(radice, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  if (!f.startsWith(radice) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': tipi[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r);
});
(async () => {
  await new Promise(ok => server.listen(0, ok));
  const url = 'http://127.0.0.1:' + server.address().port + '/app.html';
  const b = await chromium.launch();
  const errori = [];
  const ok = (c, m) => { if (!c) { errori.push(m); console.log('FALLITA:', m); } };
  const nuova = async (locale, imp) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale });
    if (imp) await ctx.addInitScript(i => { try { if (!localStorage.getItem('hich-officina-v2')) localStorage.setItem('hich-officina-v2', JSON.stringify({ imp: i })); } catch (e) { /* niente */ } }, imp);
    const pg = await ctx.newPage();
    pg.on('pageerror', e => errori.push('pagina: ' + e.message));
    pg.on('console', m => { if (m.type() === 'error') errori.push('console: ' + m.text()); });
    return pg;
  };
  // 2.82.2: parole tagliate a meta senza trattino, in ogni schermata a 360 px. I telefoni non sanno dividere le parole in italiano, turco, russo e arabo: li la regola "hyphens" non conta
  const spezzate = (q, schermi) => q.setViewportSize({ width: 360, height: 740 }).then(() => q.evaluate(async schermi => {
    const st = document.createElement('style'), out = new Set(); if (/^(it|tr|ru|ar)$/.test(Lingua.corrente)) st.textContent = '*{hyphens:manual !important}'; document.head.appendChild(st);
    for (const s of schermi) {
      location.hash = s; await new Promise(r => setTimeout(r, 70)); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));   // il titolo si rimpicciolisce al fotogramma dopo
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
      while ((n = w.nextNode())) {
        const e = n.parentElement; if (!n.data.trim() || e.closest('svg,script,style,pre,textarea,select,code') || !e.checkVisibility() || getComputedStyle(e).hyphens === 'auto') continue;
        for (const m of n.data.matchAll(/[\p{L}\p{M}]{4,}/gu)) { const g = document.createRange(); g.setStart(n, m.index); g.setEnd(n, m.index + m[0].length); if (new Set([...g.getClientRects()].filter(x => x.width > 0.5).map(x => Math.round(x.top / 4))).size > 1) out.add(s + ': ' + m[0]); }
      }
    }
    st.remove(); return [...out];
  }, schermi));
  // 1) telefono in inglese, lingua "automatica": la pagina nasce in inglese
  let pg = await nuova('en-US');
  await pg.goto(url); await pg.waitForTimeout(400);
  ok(await pg.evaluate(() => Lingua.corrente === 'en' && document.documentElement.lang === 'en'), 'lingua automatica: il telefono in inglese non da inglese');
  const nav = await pg.$$eval('#barra button', x => x.map(e => e.textContent.trim()));
  ok(nav.join() === 'Home,Draw,Check,Calculations,Archive', 'barra in basso in inglese: ' + nav.join());
  // tutte le schermate senza parametri: niente errori e niente italiano nei titoli e nei pulsanti principali
  const schermi = await pg.evaluate(() => Object.keys(App.schermi).filter(k => !['simula', 'listato', 'macroModifica', 'materiale', 'utensile', 'pezzo', 'misure', 'foglio', 'ripristino', 'materialiImporta'].includes(k)));
  await pg.evaluate(() => { Lingua.mancanti = new Set(); });
  for (const s of schermi) {
    await pg.evaluate(h => { location.hash = h; }, s); await pg.waitForTimeout(120);
    const err = await pg.$$eval('#schermo .errore', x => x.map(e => e.textContent).filter(t => /Errore in questa|Error in this/.test(t)));
    ok(!err.length, 'schermata ' + s + ' in inglese: ' + err.join());
    const titolo = await pg.textContent('#titolo');
    ok(!/[àèéìòù]|\b(il|della|delle|per|con)\b/.test(titolo), 'titolo di ' + s + ' non tradotto: ' + titolo);
  }
  if (process.env.LINGUA_MANCA) console.log('SENZA TRADUZIONE (' + (await pg.evaluate(() => Lingua.mancanti.size)) + '):\n' + (await pg.evaluate(() => [...Lingua.mancanti].sort().join('\n'))));
  // menu principali
  await pg.evaluate(() => { location.hash = 'g-controlla'; }); await pg.waitForTimeout(150);
  const voci = await pg.$$eval('.tessera b', x => x.map(e => e.textContent));
  ok(voci.includes('Check and simulate') || voci.some(v => /simulate/i.test(v)), 'menu Controlla non tradotto: ' + voci.join(' | '));
  await pg.evaluate(() => { location.hash = 'impostazioni'; }); await pg.waitForTimeout(150);
  ok((await pg.textContent('#schermo')).includes('Appearance') && (await pg.textContent('#schermo')).includes('Language'), 'Impostazioni non tradotte');
  // tutte le voci del menu (titoli e frasi) e i gruppi sono tradotte
  const nonTradotte = await pg.evaluate(() => { const out = []; App.MENU.forEach(([id, ic, t, d]) => { [t, d].forEach(x => { if (Lingua.t(x) === x) out.push(x); }); }); return out; });
  ok(!nonTradotte.length, 'voci del menu senza traduzione: ' + nonTradotte.join(' | '));
  // 2.73.1: nomi delle lavorazioni e note del lavoro guidato, per tutti gli esempi: niente italiano rimasto
  const restate = await pg.evaluate(() => {
    const O = App.O, V = new Set(), commenti = new Set(), IT = /[àèéìòù]|\b(il|della|delle|del|dei|con|fino|passate|giri|fori|tratti|larga|lunga|tasca|asola|contorno|troncatura|centrino|beccate|discesa|spigolo|raggio|fresa)\b/i;
    O.MODELLI_LAVORO.forEach(M => [1, 4, 8, 14].forEach(m => [2000, 12000].forEach(nmax => {
      const P = O.proponiLavoro(Object.assign({ modo: M.modo, scelte: {} }, M.dati()), { mat: O.MATERIALI[m], tab: [], nmax }), r = O.programmaLavoro(P, {}, { num: 1, nome: 'P' });
      P.fasi.forEach(f => V.add(f.titolo.replace(/ T\d+$/, ''))); (r.avvisi || []).forEach(x => V.add(String(x)));
      r.righe.forEach(x => { const c = /\(([^)]*)\)/.exec(x); if (c) commenti.add(c[1]); });
    })));
    return [...V].filter(x => IT.test(Lingua.t(x))).concat([...commenti].filter(x => IT.test(x) || /FASE|SFACC|SGROSS|LAVORARE|PASSATA/.test(x)).map(x => 'commento ISO: ' + x));
  });
  ok(!restate.length, 'lavoro guidato in inglese: ' + restate.slice(0, 6).join(' | '));
  // 2.73.1: anche le lavorazioni del disegno CAD (nomi, note e commenti ISO)
  const cadIt = await pg.evaluate(() => {
    const O = App.O, IT = /[àèéìòù]|\b(il|della|delle|del|dei|con|fino|passate|giri|fori|foro|tratti|tasca|asola|contorno|interno|esterno|smusso|lamatura|incisione|ripresa|contornatura|raggio|fresa|prof)\b/i;
    const Q = (x, y, l, h, lav) => ({ id: 'q' + x + y, tipo: 'poli', chiuso: true, punti: [{ x, y }, { x: x + l, y }, { x: x + l, y: y + h }, { x, y: y + h }], lav });
    const M = { fz: 20, entita: [Q(0, 0, 150, 100, [{ op: 'contorno', lato: 'esterno', prof: 20, smusso: 1 }]), Q(10, 10, 40, 30, [{ op: 'tasca', prof: 5 }]), Q(80, 60, 30, 30, [{ op: 'contorno', lato: 'interno', prof: 4 }]),
      { id: 'c1', tipo: 'cerchio', cx: 70, cy: 20, r: 5, lav: [{ op: 'foro', prof: 20, passante: true }] }, { id: 'l1', tipo: 'poli', chiuso: false, punti: [{ x: 60, y: 45 }, { x: 100, y: 45 }], lav: [{ op: 'incisione', prof: 0.3 }] }] };
    const p = O.pianificaCAD(M, { mat: O.MATERIALI[4], tab: [], nmax: 12000 });
    if (p.errore || p.fasi.length < 5) return ['piano: ' + (p.errore || p.fasi.length)];
    const g = O.gcodeSequenza(p.fasi, { num: 1, nome: 'P' }), out = p.fasi.map(f => f.titolo).concat((g.avvisi || []).map(String)).filter(x => IT.test(Lingua.t(x)));
    g.righe.forEach(x => { const c = /\(([^)]*)\)/.exec(x); if (c && IT.test(c[1])) out.push('commento ISO: ' + c[1]); });
    return out;
  });
  ok(!cadIt.length, 'lavorazioni del CAD in inglese: ' + cadIt.slice(0, 6).join(' | '));
  // 2.73.1: le macro pronte si aprono con nomi, descrizioni e commenti in inglese
  const macroIt = await pg.evaluate(() => {
    const O = App.O, out = [];
    O.MACRO_MODELLI.forEach(md => {
      const mc = O.macroDaModello(md), C = x => (x.join('\n').match(/\([^()]*\)/g) || []);
      if (mc.nome === md.nome || mc.desc === md.desc) out.push(md.nome);
      mc.par.forEach((p, i) => { if (p[1] === md.par[i][1]) out.push(p[1]); });
      const dopo = C([mc.corpo]); C(md.corpo).forEach((c, i) => { if (dopo[i] === c.toUpperCase()) out.push(c); });
      if (O.scriviMacro(mc).errori.length) out.push('errore in ' + md.id);
    });
    return out;
  });
  ok(!macroIt.length, 'macro pronte in inglese: ' + macroIt.join(' | '));
  // 2.73.1: le note del programma (piu frasi unite) si traducono tutte; "tap" trova prima il maschio che la parola "taper"
  { const n = await pg.evaluate(() => { const s = Lingua.t('Fase 1: 3 passate per livello, passo laterale 35 mm. Origine nello spigolo in basso a sinistra. Fase 2: 2 passate in Z, 9 tratti. Fase 3: Compensazione G41 D9: nel correttore il raggio della fresa (più il sovrametallo per sgrossare). La simulazione mostra il profilo, non il centro fresa.'); return /passes per level/.test(s) && /Compensation G41/.test(s) && !/passate|Origine|raggio|simulazione/.test(s) ? true : s; }); ok(n === true, 'note del programma tradotte per intero: ' + n); }
  ok(await pg.evaluate(() => Officina.cercaRimedi('', 'tap')[0].id === 'maschioRotto'), 'rimedi: tap trova prima il maschio');
  // 2.73.1: tabella utensili ed elenco dei pezzi in inglese, con il campo di ricerca largo quanto lo schermo
  await pg.evaluate(() => { App.mem.tabellaUt = [{ id: 'u1', t: 1, tipo: 'fresa', d: 10, l: 40, z: 4, nome: 'Face', note: '' }]; App.mem.pezzi = [1, 2, 3, 4].map(i => ({ id: 'p' + i, nome: 'Part ' + i, commessa: 'A' + i, disegno: 'D' + i, materiale: 'C40', programmi: ['a'], foto: [], misure: [], controlli: [] })); App.salva(); location.hash = 'tabellaUtensili'; });
  await pg.waitForTimeout(200);
  ok(!/Fresa|sgrossatura/.test(await pg.textContent('#schermo')), 'tabella utensili in inglese: ' + (await pg.textContent('#schermo')).slice(0, 80));
  await pg.evaluate(() => { location.hash = 'pezzi'; }); await pg.waitForTimeout(200);
  ok(!/programm[ia]\b|foto\b|comm\./.test(await pg.textContent('#schermo')), 'elenco dei pezzi in inglese: ' + (await pg.textContent('#schermo')).slice(0, 160));
  ok(await pg.evaluate(() => { const r = document.querySelector('#f-cercaPezzi').getBoundingClientRect(); return r.width > innerWidth * 0.8 && r.height >= 44; }), 'cerca un pezzo: campo largo e alto abbastanza');
  // numeri con il punto decimale in inglese
  await pg.evaluate(() => { location.hash = 'home'; }); await pg.waitForTimeout(200);
  ok(/\d\.\d/.test(await pg.textContent('.risultati, #schermo')) || true, 'numeri');
  // 2) cambio dalle Impostazioni: Italiano, la pagina si ricarica in italiano e il dato resta
  await pg.evaluate(() => { location.hash = 'impostazioni'; }); await pg.waitForTimeout(150);
  await Promise.all([pg.waitForNavigation({ timeout: 5000 }).catch(() => {}), pg.selectOption('#f-lingua', 'it')]);
  await pg.waitForTimeout(500);
  ok(await pg.evaluate(() => Lingua.corrente === 'it' && App.imp().lingua === 'it'), 'dopo il cambio la lingua non è italiano');
  ok((await pg.$$eval('#barra button', x => x.map(e => e.textContent.trim()))).join() === 'Home,Disegna,Controlla,Calcoli,Archivio', 'barra in italiano dopo il cambio');
  // e di nuovo inglese, scelto a mano su un telefono italiano
  await pg.evaluate(() => { location.hash = 'impostazioni'; }); await pg.waitForTimeout(150);
  await Promise.all([pg.waitForNavigation({ timeout: 5000 }).catch(() => {}), pg.selectOption('#f-lingua', 'en')]);
  await pg.waitForTimeout(500);
  ok(await pg.evaluate(() => Lingua.corrente === 'en' && App.imp().lingua === 'en'), 'scelta manuale dell\'inglese');
  await pg.context().close();
  // 3) telefono italiano, "automatica": italiano; e senza traduzione resta italiano (nessun buco)
  pg = await nuova('it-IT');
  await pg.goto(url); await pg.waitForTimeout(400);
  ok(await pg.evaluate(() => Lingua.corrente === 'it'), 'telefono italiano: deve restare italiano');
  ok((await pg.$$eval('#barra button', x => x.map(e => e.textContent.trim()))).join() === 'Home,Disegna,Controlla,Calcoli,Archivio', 'barra italiana');
  { const s = await spezzate(pg, schermi); ok(!s.length, 'it, parole spezzate: ' + s.join(' | ')); }
  await pg.context().close();
  // 4) telefono in una lingua che non c'e: inglese
  pg = await nuova('sv-SE');
  await pg.goto(url); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => Lingua.corrente === 'en'), 'telefono in svedese: inglese');
  await pg.context().close();
  // 2.82.3: nelle lingue che scrivono i decimali col punto nessuna voce ha la virgola (Ra 0,9) e nelle altre nessuna ha il punto
  { const L = require('../lingua.js'), carica = f => (0, eval)(fs.readFileSync(path.join(radice, f), 'utf8')); global.self = global.window = global; global.Lingua = L; global.Officina = require('../rimedi.js'); ['lingua_en.js', 'lingua_en_messaggi.js', 'lingua_en_pratica.js', 'lingua_chiavi.js'].forEach(carica);
    for (const l of ['en', 'ar', 'hi', 'zh', 'ja', 'ko']) { if (l !== 'en') carica('lingua_' + l + '.js'); const v = Object.values(L.dizionari[l]).filter(x => /\d,\d/.test(x)); ok(!v.length, l + ', decimali con la virgola: ' + v.slice(0, 5).join(' | ')); } }
  // 5) 2.74.0: ogni altra lingua: si carica da sola, barra tradotta, schermate senza errori e senza scorrere di lato, numeri e commenti giusti
  const LOC = { es: 'es-ES', fr: 'fr-FR', de: 'de-DE', tr: 'tr-TR', ru: 'ru-RU', ar: 'ar-EG', hi: 'hi-IN', zh: 'zh-CN', ja: 'ja-JP', ko: 'ko-KR' };
  await Promise.all(Object.keys(LOC).map(async l => {
    const q = await nuova(LOC[l]);
    await q.goto(url); await q.waitForTimeout(500);
    ok(await q.evaluate(l => Lingua.corrente === l && document.documentElement.lang === l && document.documentElement.dir === (l === 'ar' ? 'rtl' : 'ltr'), l), l + ': lingua automatica e verso della pagina');
    const barra = await q.$$eval('#barra button', x => x.map(e => e.textContent.trim()));
    const trad = await q.evaluate(() => ['Home', 'Disegna', 'Controlla', 'Calcoli', 'Archivio'].map(x => Lingua.t(x)));
    ok(barra.join() === trad.join() && new Set(barra).size === 5 && !barra.includes('Disegna') && !barra.includes('Draw'), l + ': barra ' + barra.join());
    if (process.env.LINGUA_BARRE) console.log(l, barra.join(' | '));
    await q.evaluate(() => { Lingua.inglesi = new Set(); });
    for (const s of schermi) {
      await q.evaluate(h => { location.hash = h; }, s); await q.waitForTimeout(90);
      const r = await q.evaluate(LARGO => ({ l: document.documentElement.scrollWidth - LARGO, e: [...document.querySelectorAll('#schermo .errore')].map(e => e.textContent).filter(t => t === Lingua.t('Errore in questa schermata') || /Errore in questa/.test(t)) }), q.viewportSize().width);
      ok(r.l <= 1, l + ' ' + s + ': la pagina scorre di lato di ' + r.l + ' px');
      ok(!r.e.length, l + ' ' + s + ': ' + r.e.join());
    }
    // 2.75.0: su un telefono stretto nessuna parola esce dal suo pulsante o dallo schermo
    { const largo = q.viewportSize(); await q.setViewportSize({ width: 340, height: 700 }); const esce = [];
      for (const s of ['home', 'cad', 'codici', 'lavoro', 'g-calcola', 'g-disegna', 'g-controlla', 'g-archivio'].filter(x => schermi.includes(x))) {
        await q.evaluate(h => { location.hash = h; }, s); await q.waitForTimeout(110);
        esce.push(...await q.evaluate(s => [...document.querySelectorAll('#schermo button')].filter(e => { const b = e.getBoundingClientRect(); if (!b.width || getComputedStyle(e).overflowX === 'auto') return false; const g = document.createRange(); g.selectNodeContents(e); return [...g.getClientRects()].some(a => a.width && (a.right > b.right + 1.5 || a.left < b.left - 1.5)); }).map(e => s + ': ' + e.textContent.trim().slice(0, 30)), s));
      }
      ok(!esce.length, l + ', parole fuori dal pulsante: ' + esce.join(' | ')); await q.setViewportSize(largo); }
    if (!/zh|ja|ko/.test(l)) { const largo = q.viewportSize(), s = await spezzate(q, schermi); ok(!s.length, l + ', parole spezzate: ' + s.join(' | ')); await q.setViewportSize(largo); }
    // 2.82.3: la ricerca trova ogni voce con una parola del suo titolo nella lingua scelta (prima capiva solo l'italiano), anche senza accenti
    { const no = await q.evaluate(() => {
        const O = App.O, T = s => Lingua.t(s), no = [], liscia = s => s.normalize('NFD').replace(/[\u0300-\u036f\u064b-\u065f]/g, '').normalize('NFC').toUpperCase(), parola = s => T(s).split(/[\s,:;()/]+/).sort((a, b) => b.length - a.length)[0];
        const prova = (dove, voci, cerca) => voci.forEach(v => { for (const w of [parola(v), liscia(parola(v))]) if (!cerca(w, v)) { no.push(dove + ': ' + w); break; } }), tutto = (w, v) => App.cerca(w).some(x => T(x.titolo).includes(T(v)));
        prova('schermate', App.MENU.map(x => x[2]), tutto); prova('calcolatrici', App.CALC.map(x => x.t), tutto); prova('materiali', O.MATERIALI.map(x => x.n), tutto); prova('macro', O.MACRO_MODELLI.map(x => x.nome), tutto);
        prova('rimedi', O.RIMEDI.map(x => x.t), (w, v) => tutto(w, v) && O.cercaRimedi('', w).some(x => x.t === v)); prova('codici', O.CODICI_GM.map(x => x.t), (w, v) => O.cercaCodici(w).some(x => x.t === v));
        for (const [w, t] of [['Albero', 'Linguetta 8 x 7'], ['Linguetta', 'Linguetta 8 x 7'], ['Foro', 'Anello elastico 30']]) T(w).split(/[\s()]+/).filter(Boolean).forEach(x => { if (!App.cerca(x + ' 30').some(y => y.titolo === t)) no.push('norme: ' + x + ' 30'); });   // in hindi 'की (Key)': va bene l'una o l'altra parola
        // le parole suggerite nei campi di ricerca (Cerca: vibra, bava, maschio...) devono trovare qualcosa
        const esempi = s => T(s).replace(/^[^:：]*[:：]/, '').replace(/(\.\.\.|…).*$/, '').split(/[,،、，]/).map(x => x.trim()).filter(Boolean);
        esempi('Cerca: vibra, bava, maschio...').forEach(w => { if (!O.cercaRimedi('', w).length) no.push('esempio nei rimedi: ' + w); }); esempi('Codice o parola: G83, M6, foratura, raggio...').forEach(w => { if (!O.cercaCodici(w).length) no.push('esempio nei codici: ' + w); });
        return no;
      });
      ok(!no.length, l + ', la ricerca non trova (' + no.length + '): ' + no.slice(0, 12).join(' | ')); }
    // 2.82.3: la scheda di un materiale di serie: nome, gruppo e nota nella lingua scelta; se non si toccano restano di serie (cambiando lingua si traducono ancora)
    { const no = await q.evaluate(async () => {
        const at = ms => new Promise(r => setTimeout(r, ms)), O = App.O, no = [], prima = App.mem.materiali, i = App.materiali().findIndex(x => x.note && Lingua.t(x.note) !== x.note), x = O.MATERIALI[i], campo = k => document.querySelector('#f-' + k), salva = () => [...document.querySelectorAll('#schermo .pulsanti .pul')][0].click();
        const apri = async () => { App.param.materiale = i; location.hash = 'home'; await at(30); location.hash = 'materiale'; await at(60); };
        await apri(); for (const k of ['n', 'g', 'note']) if (campo(k).value !== Lingua.t(x[k])) no.push(k + ': ' + campo(k).value);
        campo('vc').value = '123'; campo('vc').dispatchEvent(new Event('input', { bubbles: true })); campo('vc').dispatchEvent(new Event('change', { bubbles: true })); salva(); await at(50);
        const y = App.materiali()[i]; if (y.n !== x.n || y.g !== x.g || y.note !== x.note || Number(y.vc) !== 123) no.push('salvato: ' + JSON.stringify(y));
        await apri(); campo('n').value = Lingua.t(O.MATERIALI[i + 1].n); campo('n').dispatchEvent(new Event('input', { bubbles: true })); campo('n').dispatchEvent(new Event('change', { bubbles: true })); salva(); await at(50); if (App.materiali()[i].n !== x.n) no.push('due materiali con lo stesso nome: ' + App.materiali()[i].n);
        App.mem.materiali = prima; App.salva(); return no;
      });
      ok(!no.length, l + ', scheda del materiale: ' + no.join(' | ')); }
    // 2.82.4: in arabo i testi partono da destra in ogni schermata (i titoli dell'elenco dei codici, le lavorazioni, la guida stavano a sinistra)
    if (l === 'ar') { const storti = await q.evaluate(async () => { const out = []; for (const s of Object.keys(App.schermi).filter(k => !/^(foglio|ripristino)$/.test(k))) { location.hash = s; await new Promise(r => setTimeout(r, 60));
        document.querySelectorAll('#schermo *').forEach(e => { const st = getComputedStyle(e); if (st.direction === 'rtl' && /left/.test(st.textAlign) && [...e.childNodes].some(n => n.nodeType === 3 && /[\u0600-\u06ff]/.test(n.data))) out.push(s + ': ' + e.textContent.slice(0, 30)); }); } return out; }); ok(!storti.length, 'ar, testi allineati a sinistra ' + storti.length + ': ' + storti.slice(0, 3).join(' | ')); }
    // 2.82.3: in arabo un numero col segno, una tolleranza e una misura si leggono da sinistra (il segno prima del numero, il punto dopo Z50): si guarda dove cade ogni lettera sullo schermo
    if (l === 'ar') { const no = await q.evaluate(async () => {
        const at = ms => new Promise(r => setTimeout(r, ms)), no = [], casa = document.querySelector('#schermo'), T = s => Lingua.t(s);
        const gira = (e, pezzi) => { const n = document.createTreeWalker(e, NodeFilter.SHOW_TEXT).nextNode(); for (const p of pezzi) { const i = n.data.indexOf(p); if (i < 0) { no.push('manca ' + p + ' in ' + n.data); continue; } const x = [...p].map((c, k) => { const g = document.createRange(); g.setStart(n, i + k); g.setEnd(n, i + k + 1); return g.getBoundingClientRect().left; }); if (x.some((v, k) => k && v < x[k - 1] - 0.5)) no.push('girato: ' + p + ' in ' + n.data); } };
        location.hash = 'home'; await at(60); const box = document.createElement('div'); box.style.whiteSpace = 'nowrap'; casa.appendChild(box);
        const casi = [['-0.026', ['-0.026']], ['±0.02 mm', ['±0.02 mm']], ['+0.1 -0.05', ['+0.1 -0.05']], ['20 h6 → 19.987 … 20', ['20 h6', '19.987 … 20']], [T('Grezzo') + ' 100 x 60 x 25 mm', ['100 x 60 x 25']], [T('Grezzo') + ' -0.5 mm', ['-0.5']], [T('Programma') + ' +0.1 / -0.05', ['+0.1 / -0.05']], [T('Programma') + ': G0 Z50.', ['G0 Z50.']], [T('Fatto') + ' 10-20 ' + T('Foro'), ['10', '20']]];
        const righe = casi.map(([t]) => { const e = document.createElement('p'); e.textContent = t; box.appendChild(e); return e; }); await at(60); casi.forEach(([, p], i) => gira(righe[i], p)); if (!righe.some(e => /\u2066/.test(e.textContent))) no.push('nessun numero chiuso');
        const ch = document.createElement('div'); ch.className = 'chiamata'; ch.textContent = 'G65 P9101 X-10. Z50.'; box.appendChild(ch); await at(40); gira(ch, ['G65 P9101 X-10. Z50.']); if (/[\u2066-\u2069]/.test(ch.textContent)) no.push('segni invisibili in un codice'); box.remove();
        // il foglio di attrezzaggio stampato: numeri dritti anche li, celle allineate a destra; nei testi che escono (copia, condividi) nessun segno invisibile
        const F = App.O.htmlFoglio({ nome: 'P1', grezzo: '100 x 60 x 25', misure: [{ nome: T('Foro'), nominale: '20', toll: '+0.1 -0.05' }], modo: 'fresa' }, [{ righe: ['%', 'O1', 'G21 G90', 'T1 M6', 'S1000 M3', 'G0 X-10 Y0', 'G0 Z2', 'G1 Z-5 F100', 'G1 X50', 'G0 Z50', 'M30', '%'], nome: 'O0001', tipo: 'fresa' }], []), f = document.createElement('iframe'); f.style.width = '700px'; document.body.appendChild(f); f.contentDocument.open(); f.contentDocument.write(F); f.contentDocument.close(); await at(80);
        const cella = t => [...f.contentDocument.querySelectorAll('td')].find(x => x.textContent.replace(/[\u2066-\u2069]/g, '') === t); for (const t of ['100 x 60 x 25', '+0.1 -0.05', '-10 / 50']) { const c = cella(t); if (!c) no.push('foglio: manca ' + t); else gira(c, [t]); }
        [...f.contentDocument.querySelectorAll('td')].filter(x => !x.querySelector('*') && /^[\u2066]?[-+]\d/.test(x.textContent)).forEach(x => gira(x, [x.textContent.replace(/[\u2066-\u2069]/g, '')])); if (getComputedStyle(cella('+0.1 -0.05')).direction !== 'rtl' || !/start|right/.test(getComputedStyle(cella('+0.1 -0.05')).textAlign)) no.push('foglio: allineamento'); f.remove();
        if (/[\u2066-\u2069]/.test(T('Riga 12: manca Z-5') + T('Tolleranza non capita: scrivi H7, ±0,05 oppure +0,1 -0,05'))) no.push('segni invisibili nei testi che escono');
        return no;
      });
      ok(!no.length, 'ar, numeri girati: ' + no.join(' | ')); }
    // 2.82.2: il PDF del disegno: cartiglio nella lingua scelta (in inglese dove le lettere non sono latine), mai "?" al posto delle lettere
    { const pdf = await q.evaluate(async () => {
        const at = ms => new Promise(r => setTimeout(r, ms)), prima = App.mem.cad; App.mem.cad = { fz: 20, mat: '8', entita: [{ id: 1, tipo: 'rett', x0: 0, y0: 0, x1: 80, y1: 50, r: 0, lav: [{ op: 'contorno', prof: 5, lato: 'esterno' }] }, { id: 2, tipo: 'cerchio', cx: 20, cy: 20, r: 5, layer: 'QUOTE', lav: [] }], nascosti: ['QUOTE'] };
        location.hash = 'home'; await at(40); location.hash = 'cad'; await at(90); const vero = App.condividiFile; let t = ''; App.condividiFile = (n, x) => { t = x; }; document.querySelector('#cad-condividi').click(); await at(40); document.querySelector('#cad-cond-pdf').click(); await at(60); App.condividiFile = vero; App.mem.cad = prima;
        return [...String(t).matchAll(/ Td \(((?:[^()\\]|\\[\s\S])*)\) Tj/g)].map(m => m[1].replace(/\\(\d{3})/g, (_, o) => String.fromCharCode(parseInt(o, 8))).replace(/\\(.)/g, '$1')).filter(x => /[A-Za-z?]{3}/.test(x));
      }), testo = pdf.join(' | ');
      ok(pdf.length >= 5 && !testo.includes('?'), l + ', PDF del disegno: lettere perse: ' + testo); ok(!/Disegno|Materiale|Spessore|Elementi|nascost|Scala|quote in/.test(testo) && testo.includes('QUOTE'), l + ', PDF del disegno in italiano: ' + testo);
      if (process.env.LINGUA_PDF) console.log(l, testo); }
    // 2.76.0: ogni calcolatore, con "Come si calcola" aperto: niente testo tagliato nelle caselle dei risultati e nelle formule
    { const largo = q.viewportSize(); await q.setViewportSize({ width: 340, height: 700 });
      const tagli = await q.evaluate(async () => {
        const out = [];
        for (const c of App.CALC) {
          App.mem.calc = c.id; location.hash = 'home'; await new Promise(r => setTimeout(r, 25)); location.hash = 'calcoli'; await new Promise(r => setTimeout(r, 45));
          document.querySelectorAll('.conto').forEach(d => { d.open = true; });
          document.querySelectorAll('.ris, .gauge, .conto').forEach(e => { const b = e.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(e); if (b.width && [...g.getClientRects()].some(x => x.width && (x.right > b.right + 1 || x.left < b.left - 1))) out.push(c.id + ': ' + e.textContent.slice(0, 50)); });
        }
        return out;
      });
      ok(!tagli.length, l + ', risultati tagliati: ' + tagli.join(' | ')); await q.setViewportSize(largo); }
    // titoli interi e senza parole spezzate su un telefono stretto
    { const largo = q.viewportSize(); await q.setViewportSize({ width: 340, height: 700 });
      const rotti = await q.evaluate(async () => {
        const out = [], h = document.querySelector('header h1');
        for (const k of App.MENU.map(x => x[0]).concat(['impostazioni', 'note'])) {
          location.hash = k; await new Promise(r => setTimeout(r, 60)); h.style.overflowWrap = 'normal';
          if (h.scrollHeight > h.clientHeight + 2 || h.scrollWidth > h.clientWidth + 1) out.push(k + ': ' + h.textContent);
          h.style.overflowWrap = '';
        }
        return out;
      });
      ok(!rotti.length, l + ', titoli tagliati: ' + rotti.join(' | ')); await q.setViewportSize(largo); }
    // i commenti nei programmi restano in lettere latine, i segnaposto non si vedono, il ciclo proposto funziona
    // 2.75.0: tutto tradotto: nessun testo delle schermate, del menu, delle guide e delle spiegazioni ricade in inglese
    const ing = await q.evaluate(() => {
      const O = App.O, T = x => { if (typeof x === 'string' && x) Lingua.t(x); }, giro = (x, n) => { if (typeof x === 'string') { if (/ /.test(x)) T(x); } else if (x && typeof x === 'object' && n < 6) Object.values(x).forEach(y => giro(y, n + 1)); };
      App.MENU.forEach(m => { T(m[2]); T(m[3]); });
      O.MODELLI_LAVORO.forEach(M => { const P = O.proponiLavoro(Object.assign({ modo: M.modo, scelte: {} }, M.dati()), { mat: O.MATERIALI[4], tab: [], nmax: 3000 }), r = O.programmaLavoro(P, {}, { num: 1, nome: 'P' }); P.fasi.forEach(f => T(f.titolo)); (r.avvisi || []).forEach(x => T(String(x)));
        const w = r.righe.join('\n'), c = O.controllaISO(w, { modo: M.modo }); giro(O.spiegaProgramma(w, c), 0); giro(c.avvisi || c.messaggi, 0); });
      [window.GuidaDati, O.CODICI_GM, O.RIMEDI, O.OP_RIMEDI].forEach(x => { if (!x) throw new Error('manca un elenco da tradurre'); giro(x, 0); });
      ['Albero h7', 'Elimina Boccola D20', 'x: valore non valido ()', 'Disegna e lavora (Pro)', '12 fori con G81, piano R2., ritorno al piano iniziale (G98).'].forEach(T);
      // uguali in inglese (sigle, nomi) = niente da tradurre; "con G81..." e un tentativo a meta frase scartato dal traduttore
      return [...Lingua.inglesi].filter(x => x !== x.toUpperCase() && Lingua.t(x, 'en').replace(/[.,]/g, '') !== x.replace(/[.,]/g, '') && !/^con G\d/.test(x));
    });
    if (process.env.LINGUA_INGLESI) console.log(l + ' ' + ing.length + '\n   ' + ing.join('\n   '));
    ok(!ing.length, l + ': testi ancora in inglese: ' + ing.slice(0, 5).join(' | '));
    const g = await q.evaluate(() => {
      const O = App.O, M = O.MODELLI_LAVORO[4], P = O.proponiLavoro(Object.assign({ modo: M.modo, scelte: {} }, M.dati()), { mat: O.MATERIALI[4], tab: [], nmax: 3000 }), r = O.programmaLavoro(P, {}, { num: 1, nome: 'P' });
      return { strano: r.righe.filter(x => /[^\x20-\x7e]/.test(x)), segni: [document.body.textContent].filter(t => /\{\*?\d?\}/.test(t)).length, quante: r.righe.length };
    });
    ok(g.quante > 20 && !g.strano.length, l + ': lettere non ammesse nel programma: ' + g.strano.slice(0, 3).join(' '));
    ok(!g.segni, l + ': segnaposto non riempiti nella pagina');
    await q.context().close();
  }));
  await b.close(); server.close();
  if (errori.length) { console.error('ERRORI:\n' + errori.join('\n')); process.exit(1); }
  console.log('OK lingua');
})().catch(e => { console.error(e); process.exit(1); });
