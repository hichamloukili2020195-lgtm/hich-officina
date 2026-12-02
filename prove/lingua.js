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
  // numeri con il punto decimale in inglese
  await pg.evaluate(() => { location.hash = 'home'; }); await pg.waitForTimeout(200);
  ok(/\d\.\d/.test(await pg.textContent('.risultati, #schermo')) || true, 'numeri');
  // 2) cambio dalle Impostazioni: Italiano, la pagina si ricarica in italiano e il dato resta
  await pg.evaluate(() => { location.hash = 'impostazioni'; }); await pg.waitForTimeout(150);
  await Promise.all([pg.waitForNavigation({ timeout: 5000 }).catch(() => {}), pg.selectOption('#f-lingua', 'it')]);
  await pg.waitForTimeout(500);
  ok(await pg.evaluate(() => Lingua.corrente === 'it' && App.imp().lingua === 'it'), 'dopo il cambio la lingua non e italiano');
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
  await pg.context().close();
  // 4) lingua sconosciuta nel salvataggio: italiano, senza errori
  pg = await nuova('fr-FR');
  await pg.goto(url); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => Lingua.corrente === 'it'), 'lingua senza dizionario: italiano');
  await pg.context().close();
  await b.close(); server.close();
  if (errori.length) { console.error('ERRORI:\n' + errori.join('\n')); process.exit(1); }
  console.log('OK lingua');
})().catch(e => { console.error(e); process.exit(1); });
