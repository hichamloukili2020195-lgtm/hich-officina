// Link al canale e ai video: senza indirizzo non si vede niente; con l'indirizzo compaiono, si aprono fuori e l'invito esce una volta sola.
// node prove/canale.js [cartella per le foto]
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const { chromium } = require('playwright');
const radice = path.join(__dirname, '..'), foto = process.argv[2];
const tipi = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => { const f = path.join(radice, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(radice) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': tipi[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r); });
const URL_C = 'https://www.youtube.com/@canale-di-prova', URL_V = 'https://youtu.be/prova12345';
(async () => {
  await new Promise(ok => server.listen(0, ok));
  const url = 'http://127.0.0.1:' + server.address().port + '/app.html', b = await chromium.launch(), err = [];
  // giorni = da quanto si usa l'app
  const apri = async (canale, giorni, lingua) => {
    const c = await b.newContext({ viewport: { width: 340, height: 740 }, serviceWorkers: 'block', locale: 'it-IT' }), p = await c.newPage(); p.setDefaultTimeout(8000);
    p.on('pageerror', e => err.push(e.message));
    await c.route('**/contatto.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.CONTATTO="a@b.it";' + (canale ? 'window.CANALE=' + JSON.stringify(canale) : '') }));
    await p.goto(url);
    await p.evaluate(([g, l]) => { App.mem.benvenuto = true; App.mem.primoUso = new Date(Date.now() - g * 86400000).toISOString().slice(0, 10); if (l) App.mem.imp = Object.assign({}, App.mem.imp, { lingua: l }); App.salva(); }, [giorni, lingua]);
    await p.reload(); return p;
  };
  const vai = (p, id) => p.evaluate(id => App.vai(id), id).then(() => p.waitForTimeout(120)), quanti = (p, s) => p.locator(s).count();
  // senza indirizzo (o senza contatto.js nuovo): niente
  for (const cn of [null, { url: '', video: {} }]) {
    const p = await apri(cn, 30); assert.strictEqual(await quanti(p, '#h-canale'), 0);
    for (const id of ['impostazioni', 'guida', 'note', 'cad']) { await vai(p, id); assert.strictEqual(await quanti(p, 'a[target=_blank], #b-video'), 0, id); assert.ok(!/YouTube/.test(await p.locator('#schermo').innerText()), id); }
    await p.context().close();
  }
  const C = { url: URL_C, video: { apri: URL_V, cad: URL_V } };
  let p = await apri(C, 1); assert.strictEqual(await quanti(p, '#h-canale'), 0, 'il primo giorno niente invito'); await p.context().close();
  p = await apri(C, 5);
  assert.strictEqual(await quanti(p, '#h-canale'), 1); if (foto) await p.screenshot({ path: path.join(foto, 'home.png') });
  assert.ok(await p.locator('#h-canale img').evaluate(i => i.decode().then(() => i.naturalWidth > 0)), 'manca il logo del canale');
  await vai(p, 'calcoli'); await vai(p, 'home'); assert.strictEqual(await quanti(p, '#h-canale'), 1, 'resta finche non si tocca');
  await p.click('#h-canale button'); assert.strictEqual(await quanti(p, '#h-canale'), 0); await vai(p, 'calcoli'); await vai(p, 'home'); assert.strictEqual(await quanti(p, '#h-canale'), 0);
  await p.reload(); assert.strictEqual(await quanti(p, '#h-canale'), 0, 'mai una seconda volta');
  await vai(p, 'impostazioni'); assert.deepStrictEqual(await p.locator('#canale').evaluate(a => [a.getAttribute('href'), a.target, a.rel]), [URL_C, '_blank', 'noopener']);
  if (foto) { await p.locator('#canale').scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(foto, 'impostazioni.png') }); }
  await vai(p, 'apri'); assert.strictEqual(await p.locator('#b-video').getAttribute('href'), URL_V); if (foto) await p.screenshot({ path: path.join(foto, 'apri.png') });
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'la testata scorre di lato');
  await vai(p, 'correttore'); assert.strictEqual(await quanti(p, '#b-video'), 0);
  await vai(p, 'guida'); assert.ok(await quanti(p, '#guida-cad a[target=_blank]') === 1 && await quanti(p, '#guida-correttore a[target=_blank]') === 0);
  await vai(p, 'note'); assert.ok(/YouTube/.test(await p.locator('#schermo').innerText()));
  // si apre fuori: l'app resta dov'era
  await p.context().route('https://www.youtube.com/**', r => r.fulfill({ contentType: 'text/html', body: 'fuori' }));
  await vai(p, 'impostazioni'); const [altra] = await Promise.all([p.context().waitForEvent('page'), p.click('#canale')]); await altra.waitForLoadState(); assert.ok(altra.url().startsWith(URL_C) && p.url().includes('app.html')); await p.context().close();
  for (const l of ['en', 'de', 'ru', 'ar', 'ja']) {
    p = await apri(C, 5, l); const t = await p.locator('#h-canale').innerText(); assert.ok(!/Sul canale|No, grazie|Apri il/.test(t), l + ': ' + t);
    await vai(p, 'impostazioni'); assert.ok(!/Canale YouTube|Video dell'app/.test(await p.locator('#canale').innerText()), l); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), l); await p.context().close();
  }
  assert.deepStrictEqual(err, []);
  console.log('OK canale'); await b.close(); server.close();
})().catch(e => { console.error('FALLITA', e.message); process.exit(1); });
