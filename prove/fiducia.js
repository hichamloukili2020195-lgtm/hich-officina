// Copie automatiche, dati rovinati o spariti, "Annulla" dopo le eliminazioni, "Pronto per la macchina", controllo dell'app, dati insoliti.
// node prove/fiducia.js
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const { chromium } = require('playwright');
const radice = path.join(__dirname, '..');
const tipi = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => { const f = path.join(radice, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(radice) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': tipi[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(ok => server.listen(0, ok));
  const url = 'http://127.0.0.1:' + server.address().port + '/app.html', b = await chromium.launch(), err = [];
  const c = await b.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, serviceWorkers: 'block', locale: 'it-IT' }), p = await c.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', e => err.push(e.message)); p.on('console', m => { if (m.type() === 'error' && /Error/.test(m.text())) err.push(m.text()); });
  let n = 0; const prova = async (nome, f) => { try { await f(); n++; } catch (e) { console.log('FALLITA ' + nome + ': ' + e.message.split('\n').slice(0, 6).join(' ')); process.exitCode = 1; } };
  const vai = id => p.evaluate(id => { App.vai('home'); App.vai(id); }, id).then(() => p.waitForTimeout(120));
  const finche = async (f, che) => { for (let i = 0; i < 40; i++) { if (await p.evaluate(f)) return; await p.waitForTimeout(150); } throw new Error('non succede: ' + che); };   // le condizioni asincrone si aspettano da qui
  await p.goto(url);
  await p.evaluate(() => {
    App.mem.benvenuto = true;
    App.mem.salvati.push({ id: 's1', nome: 'O0001', titolo: 'PRIMO', tipo: 'fresa', data: '2026-01-01', righe: ['%', 'O0001', 'G21 G90 G54', 'T1 M6', 'S1000 M3', 'G0 X0 Y0', 'G43 H1 Z50', 'G0 Z2', 'G1 Z-20 F100', 'G1 X100 F200', 'G0 Z50', 'M30', '%'] }, { id: 's2', nome: 'O0002', titolo: 'SECONDO', tipo: 'fresa', data: '2026-01-01', righe: ['%', 'M30', '%'] });
    App.mem.pezzi.push({ id: 'p1', nome: 'Pezzo uno', programmi: ['s1'], foto: ['f1'], misure: [], controlli: [] }); App.mem.tabellaUt.push({ id: 'u1', t: 1, tipo: 'fresa', d: 10, z: 3, l: 15, nome: 'corta' }); App.mem.macro.push({ num: 9101, nome: 'Mia', corpo: 'M99', par: [] });
    App.Foto.metti('f1', 'data:,x'); App.Foto.metti('f-orfana', 'data:,y'); App.salva();
  });
  await prova('copia automatica del giorno all\'avvio, senza la password', async () => {
    await p.evaluate(() => { App.mem.imp.ftpPassword = 'segreta'; App.salva(); }); await p.waitForTimeout(400); await p.reload();
    await finche(async () => (await App.copie.chiavi()).length === 1, 'copia del giorno');
    const t = await p.evaluate(async () => App.copie.prendi((await App.copie.chiavi())[0])); assert.ok(t.includes('PRIMO')); assert.ok(!t.includes('segreta')); assert.ok(!(await p.evaluate(t => App.O.leggiCopia(t).avvertenza, t)));
  });
  // 2.82.3: il giorno e quello del telefono, non quello di Greenwich (in Giappone la mattina era ancora ieri, in America la sera era gia domani)
  await prova('la data e quella del telefono, in ogni parte del mondo', async () => {
    for (const [zona, ora, giorno, scritta, locale] of [['Asia/Tokyo', '2026-03-10T23:30:00Z', '2026-03-11', '2026/03/11', 'ja-JP'], ['America/Los_Angeles', '2026-03-11T02:30:00Z', '2026-03-10', '10/03/2026', 'en-US'], ['Europe/Rome', '2026-06-30T22:30:00Z', '2026-07-01', '01/07/2026', 'it-IT'], ['Europe/Berlin', '2026-06-30T22:30:00Z', '2026-07-01', '01.07.2026', 'de-DE']]) {
      const c2 = await b.newContext({ timezoneId: zona, locale, serviceWorkers: 'block' }), q = await c2.newPage(); await q.clock.setFixedTime(new Date(ora)); await q.goto(url); await q.waitForTimeout(250);
      const r = await q.evaluate(() => { App.salvaInArchivio({ nome: 'O0009', righe: ['%', 'O0009', 'M30', '%'], iso: ['%', 'O0009', 'M30', '%'], tipo: 'fresa' }); return [App.oggi(), App.mem.primoUso, App.mem.salvati[0].data, Lingua.data()]; });
      assert.deepStrictEqual(r, [giorno, giorno, giorno, scritta], zona); await c2.close();
    }
  });
  await prova('le foto che non usa piu nessuno si tolgono, le altre no', async () => { await finche(async () => { const L = await App.Foto.chiavi(); return L.length === 1 && L[0] === 'f1'; }, 'foto orfana tolta'); });
  await prova('restano 7 copie dei giorni e 3 di prima di un ripristino', async () => {
    const K = await p.evaluate(async () => { for (let i = 1; i <= 9; i++) await App.copie.metti('2026-01-0' + i, '{}'); for (let i = 1; i <= 5; i++) await App.copie.metti('prima-2026-02-0' + i + 'T10:00:00', '{}'); await App.copiaAutomatica(); return App.copie.chiavi(); });
    assert.strictEqual(K.length, 10); assert.ok(!K.includes('2026-01-01') && K.includes('2026-01-09') && K.includes('prima-2026-02-05T10:00:00'));
    await p.evaluate(async () => { for (const k of await App.copie.chiavi()) if (/2026-0[12]-0/.test(k)) await App.copie.togli(k); });
  });
  await prova('programma eliminato e rimesso con Annulla, allo stesso posto', async () => {
    await vai('salvati'); const x = p.locator('[aria-label="Elimina PRIMO"]'); await x.click(); await x.click();
    assert.strictEqual(await p.evaluate(() => App.mem.salvati.length), 1); await p.click('#b-annulla-elimina');
    assert.deepStrictEqual(await p.evaluate(() => App.mem.salvati.map(x => x.id)), ['s1', 's2']); assert.strictEqual(await p.locator('.toast-annulla').count(), 0);
  });
  await prova('pezzo, utensile e macro si rimettono con Annulla', async () => {
    for (const [k, i, t] of [['pezzi', 0], ['tabellaUt', 0], ['macro', 0]]) { const r = await p.evaluate(([k, i]) => { const prima = JSON.stringify(App.mem[k]); App.eliminaVoce(k, App.mem[k][i], 'Tolto'); const vuoto = App.mem[k].length; document.querySelector('#b-annulla-elimina').click(); return [vuoto, prima === JSON.stringify(App.mem[k])]; }, [k, i]); assert.deepStrictEqual(r, [0, true]); }
  });
  await prova('dati rovinati: avviso nella home, il testo rovinato resta, si recupera dalla copia', async () => {
    await p.waitForTimeout(300); await p.goto(url.replace('app.html', 'privacy.html')); await p.evaluate(() => localStorage.setItem('hich-officina-v2', '{"salvati":[{"id":"s1","righe":["%"')); await p.goto(url);
    await p.waitForSelector('#b-recupera'); assert.ok(await p.evaluate(() => localStorage.getItem('hich-officina-v2-rovinati').includes('"s1"')));
    await p.click('#b-recupera'); await p.waitForSelector('text=Tutti i dati di adesso'); await p.click('#schermo .pulsanti .pul'); await p.click('.velo .pul:has-text("Ripristina")'); await p.waitForFunction(() => App.mem.salvati.length === 2);
    assert.strictEqual(await p.evaluate(() => localStorage.getItem('hich-officina-v2-rovinati')), null); assert.strictEqual(await p.locator('#h-guasto').count(), 0);
  });
  await prova('dati spariti: la home propone la copia', async () => { await p.waitForTimeout(300); await p.goto(url.replace('app.html', 'privacy.html')); await p.evaluate(() => localStorage.removeItem('hich-officina-v2')); await p.goto(url); await p.waitForSelector('#b-recupera'); await p.click('#b-recupera'); await p.click('#schermo .pulsanti .pul'); await p.click('.velo .pul:has-text("Ripristina")'); await p.waitForFunction(() => App.mem.salvati.length === 2); });
  await prova('pronto per la macchina: utensile corto, lista da spuntare', async () => {
    await vai('salvati'); await p.click('.elem >> nth=0'); await p.click('#l-pronto'); await p.waitForSelector('#pr-esito.fuori'); assert.match(await p.innerText('#schermo'), /15 mm: serve almeno 23 mm/);
    await p.click('label[for=pr-0]'); assert.match(await p.innerText('#pr-conta'), /^1 di 6/); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await p.evaluate(() => { App.mem.tabellaUt[0].l = 40; App.ridisegna(); }); await p.waitForSelector('#pr-esito.buona'); assert.match(await p.innerText('#pr-conta'), /^1 di 6/);
    await p.evaluate(() => { App.mem.imp.corsaX = 60; App.ridisegna(); }); await p.waitForSelector('#pr-esito.fuori'); assert.match(await p.innerText('.pr-voce.s-errore'), /Corsa X/); await p.evaluate(() => { delete App.mem.imp.corsaX; });
  });
  await prova('controllo dell\'app: tutto torna; con un conto rotto lo dice', async () => {
    await vai('verifica'); await p.waitForSelector('#ver-esito.buona'); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await p.evaluate(() => { App.O._giri = App.O.giri; App.O.giri = () => 1; }); await vai('verifica'); await p.waitForSelector('#ver-esito.fuori'); await p.evaluate(() => { App.O.giri = App.O._giri; });
  });
  await prova('virgola dimenticata nella calcolatrice', async () => {
    await p.evaluate(() => { App.mem.calc = 'fresa'; }); await vai('calcoli'); assert.strictEqual(await p.locator('#schermo .info.avviso').count(), 0);
    await p.fill('#f-fz', '4'); await p.waitForSelector('text=Manca una virgola?'); await p.fill('#f-fz', '0,04'); assert.strictEqual(await p.locator('#schermo .info.avviso').count(), 0);
  });
  if (err.length) { console.log('ERRORI ' + [...new Set(err)].join(' | ')); process.exitCode = 1; }
  await b.close(); server.close(); console.log((process.exitCode ? 'FALLITA' : 'OK') + ' fiducia, ' + n + ' prove');
})().catch(e => { console.error(e); process.exit(1); });
