// "Impara": le lezioni (conti rifatti, programmi con l'errore trovati dal controllo e puliti dopo la correzione) e le schermate.
// node prove/impara.js [cartella per le foto]
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const radice = path.join(__dirname, '..'), foto = process.argv[2];
const O = require('../programmi.js'); ['tornio', 'profilo', 'iso'].forEach(f => require('../' + f + '.js'));
const L = require('../lezioni.js');

// ----- le lezioni -----
const tutti = L.LEZIONI.flatMap(l => l.esercizi.map(e => ({ l, e })));
assert.strictEqual(new Set(L.LEZIONI.map(l => l.codice)).size, L.LEZIONI.length); assert.strictEqual(new Set(tutti.map(x => x.l.id + '.' + x.e.id)).size, tutti.length);
let s = 7; const caso = () => (s = (s * 16807) % 2147483647) / 2147483647;
let numeri = 0;
tutti.forEach(({ l, e }) => {
  const dove = l.id + '.' + e.id;
  if (e.tipo === 'scelta') { assert.ok(e.scelte[e.giusta] && new Set(e.scelte).size === e.scelte.length && e.perche.length > 20, dove); return; }
  if (e.tipo === 'errore') {
    const A = O.controllaISO(e.righe.join('\n'), { modo: e.modo }).segnalazioni, C = O.controllaISO(L.programmaCorretto(e).join('\n'), { modo: e.modo }).segnalazioni;
    assert.strictEqual(A.length, 1, dove + ' deve avere un errore solo: ' + JSON.stringify(A)); assert.deepStrictEqual(C, [], dove + ' corretto');
    if (e.id !== 'e3') assert.ok(e.giuste.includes(A[0].riga), dove + ': riga ' + A[0].riga);   // senza M3 il controllo ferma il primo taglio, lo sbaglio e nella riga dei giri
    assert.ok(L.lezionePerErrore(A[0].testo), 'nessuna lezione per: ' + A[0].testo); return;
  }
  for (let i = 0; i < 300; i++) {
    const x = e.fai(caso, String), [conto, ris] = x.conto.split(' = '); numeri++;
    // il conto mostrato, rifatto cosi come e scritto, da il risultato giusto; la risposta mostrata viene accettata, una sbagliata no
    const v = Function('return ' + conto.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, 'Math.PI'))();
    assert.ok(Math.abs(v - x.giusto) < 1e-6 * Math.max(1, x.giusto), dove + ' ' + x.conto); assert.ok(L.rispostaGiusta(x, Number(ris)), dove + ' ' + x.conto);
    assert.ok(!L.rispostaGiusta(x, x.giusto * 1.1) && !L.rispostaGiusta(x, 0) && !L.rispostaGiusta(x, NaN), dove); assert.ok(!/undefined|NaN/.test(x.t + x.conto));
  }
});
// i giri degli esercizi sono gli stessi della calcolatrice
{ const x = L.lezione('giri').esercizi[0].fai(() => 0.4, String); assert.ok(Math.abs(x.giusto - 100 * 1000 / (Math.PI * 10)) < 1e-9); }
assert.strictEqual(L.lezioneDaCodice('v 3').id, 'comp'); assert.strictEqual(L.lezioneDaCodice('V03').id, 'comp'); assert.strictEqual(L.lezioneDaCodice('V99'), null); assert.strictEqual(L.lezioneDaCodice('V'), null);
assert.strictEqual(L.lezionePerErrore('parentesi del commento non chiuse'), null); assert.strictEqual(L.lezionePerErrore('giro completo: x').id, 'comp');
assert.deepStrictEqual([L.progressi({}).prossima, L.progressi(null).finite, L.progressi({ 'giri.n': true, 'giri.f': true, 'giri.max': true }).prossima], ['giri', 0, 'fresa']);
assert.strictEqual(L.progressi(Object.fromEntries(tutti.map(x => [x.l.id + '.' + x.e.id, true]))).prossima, null); assert.strictEqual(L.progressi({ 'giri.n': 'x' }).per[0].fatti, 0);

let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('OK impara (solo lezioni: manca il browser di prova), ' + numeri + ' conti'); process.exit(0); }
const tipi = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => { const f = path.join(radice, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(radice) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': tipi[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(ok => server.listen(0, ok));
  const url = 'http://127.0.0.1:' + server.address().port + '/app.html', b = await chromium.launch(), err = [];
  const c = await b.newContext({ viewport: { width: 340, height: 740 }, serviceWorkers: 'block', locale: 'it-IT' }), p = await c.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', e => err.push(e.message));
  await p.goto(url); await p.evaluate(() => { App.mem.benvenuto = true; App.mem.imp = Object.assign({}, App.mem.imp, { tastierino: false }); App.salva(); }); await p.reload();
  const vai = id => p.evaluate(id => App.vai(id), id).then(() => p.waitForTimeout(120)), largo = async d => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), d + ': scorre di lato');
  const scatta = async n => { if (foto) await p.screenshot({ path: path.join(foto, n + '.png'), fullPage: true }); };
  await p.click('#h-impara'); await p.waitForSelector('#imp-riprendi'); assert.strictEqual(await p.locator('[data-lezione]').count(), 6); await largo('elenco'); await scatta('elenco');
  await p.click('#imp-riprendi'); await p.waitForSelector('[data-es=n]');
  // risposta sbagliata, poi giusta (con la virgola), poi numeri nuovi
  const es = k => p.locator('[data-es=' + k + ']'), rispondi = async (k, v) => { await es(k).locator('input').fill(v); await es(k).locator('[data-imp=controlla]').click(); };
  await es('n').locator('[data-imp=controlla]').click(); assert.strictEqual(await es('n').locator('.controllo-esito').count(), 0, 'vuoto: niente esito');
  await rispondi('n', '1'); assert.ok(/Non ancora/.test(await es('n').innerText()) && await es('n').locator('.imp-fatto').isHidden());
  const giusto = k => es(k).evaluate(e => e.children[1]._giusto);
  for (const k of ['n', 'f']) { await rispondi(k, (await giusto(k)).toFixed(1).replace('.', ',')); assert.ok(/Giusto/.test(await es(k).innerText()) && await es(k).locator('.imp-fatto').isVisible(), k); }
  assert.strictEqual(await p.locator('#imp-dopo').count(), 0);
  await es('max').locator('[data-i="1"]').click(); assert.ok(/Non ancora/.test(await es('max').innerText())); await es('max').locator('[data-i="0"]').click(); assert.ok(/si può rompere/.test(await es('max').innerText()));
  await largo('lezione'); await scatta('lezione');
  await es('n').locator('[data-imp=altri]').click(); assert.strictEqual(await es('n').locator('.controllo-esito').count(), 0);
  await p.click('#imp-dopo'); await p.waitForSelector('[data-es=scende]'); assert.ok(/primo programma/.test(await p.locator('.imp-titolo').innerText()));
  // ogni lezione: si disegna e "Prova adesso" porta nel posto giusto senza errori
  for (const [id, dove] of [['giri', 'calcoli'], ['fresa', 'programma'], ['comp', 'programma'], ['tornio', 'programma'], ['controllo', 'apri'], ['errori', 'apri']]) {
    await p.evaluate(id => App.apriLezione(id), id); await p.waitForTimeout(80); if (await p.evaluate(() => App.attuale()) !== 'lezione') throw new Error(id); await vai('lezione'); await largo(id); if (id === 'comp') await scatta('comp');
    await p.click('#imp-prova'); await p.waitForTimeout(200); assert.strictEqual(await p.evaluate(() => App.attuale()), dove, id); assert.strictEqual(await p.locator('#schermo > .errore').count(), 0, id);
  }
  // l'errore da trovare, poi aperto nel controllo: sotto c'e la lezione che lo spiega
  await p.evaluate(() => App.apriLezione('errori')); await p.waitForSelector('[data-es=e6]');
  await es('e6').locator('[data-i="6"]').click(); assert.ok(/Non ancora/.test(await es('e6').innerText())); await es('e6').locator('[data-i="7"]').click(); assert.ok(/I10 J0/.test(await es('e6').innerText())); await scatta('errori');
  await es('e6').locator('[data-imp=apri]').click(); await p.waitForSelector('[data-impara]'); assert.strictEqual(await p.evaluate(() => App.attuale()), 'apri'); await scatta('controllo');
  await p.click('[data-impara=comp]'); await p.waitForSelector('[data-es=lato]');
  // il testo dell'utente non si perde senza chiedere
  await p.evaluate(() => { App.mem.apri.testo = 'G21 (MIO)'; App.salva(); App.apriLezione('controllo'); }); await p.waitForSelector('[data-es=verde]'); await p.click('#imp-prova'); await p.waitForSelector('.dialogo'); await p.locator('.dialogo .pul.sec').click(); await p.waitForTimeout(100);
  assert.strictEqual(await p.evaluate(() => App.mem.apri.testo), 'G21 (MIO)');
  // il codice del video nella ricerca; i progressi restano
  assert.strictEqual(await p.evaluate(() => { const r = App.cerca('v4')[0]; r.vai(); return r.titolo; }), 'V4 · Sgrossare al tornio con G71'); await p.waitForSelector('[data-es=passate]');
  await p.reload(); await vai('impara'); assert.ok(/1 di 6/.test(await p.locator('#imp-finite').innerText()));
  // il video, se c'e l'indirizzo
  await p.evaluate(() => { window.CANALE = { url: 'https://www.youtube.com/@x', video: { 'impara-comp': 'https://youtu.be/abc' } }; App.apriLezione('comp'); }); await p.waitForSelector('#imp-video'); assert.strictEqual(await p.locator('#imp-video').getAttribute('href'), 'https://youtu.be/abc');
  await p.evaluate(() => App.apriLezione('fresa')); await p.waitForSelector('[data-es=scende]'); assert.strictEqual(await p.locator('#imp-video').count(), 0);
  // tutti i testi delle lezioni in tutte le lingue, e i pulsanti citati tra virgolette con il loro nome vero
  const testi = [...new Set(L.LEZIONI.flatMap(l => [l.t, l.s, ...l.punti, ...l.esercizi.flatMap(e => e.fai ? [e.fai(() => 0.3, String).t] : [e.t, e.perche, ...(e.tipo === 'scelta' && !e.codici ? e.scelte : [])])]).concat(['Lezioni finite: 2 di 6', 'Esercizi: 1 di 3', 'Esercizio 2', 'La tua risposta', 'Mostra il conto', 'Altri numeri', 'Non ancora: riprova', 'Impara come si evita', 'Si corregge così:']))];
  for (const lin of ['en', 'es', 'fr', 'de', 'tr', 'ru', 'ar', 'hi', 'zh', 'ja', 'ko']) {
    await p.evaluate(l => { App.mem.imp = Object.assign({}, App.mem.imp, { lingua: l }); App.mem.impara.ultima = 'errori'; App.salva(); }, lin); await p.reload(); await vai('lezione');
    const r = await p.evaluate(([T, cit]) => ({ no: T.filter(t => Lingua.t(t) === t), nomi: cit.filter(([f, n]) => !Lingua.t(f).includes(Lingua.t(n))).map(x => x[1] + ' in: ' + Lingua.t(x[0])) }),
      [testi, [[L.lezione('controllo').punti[0], 'Controlla e simula'], ['In "Controlla e simula" c\'è già un testo: aprendo l\'esempio si perde.', 'Controlla e simula'], ['Archivio, Impara: scegli una lezione, leggi i punti e premi "Prova adesso nell\'app".', 'Prova adesso nell\'app'], ['Archivio, Impara: scegli una lezione, leggi i punti e premi "Prova adesso nell\'app".', 'Archivio'], ['Fai gli esercizi: i numeri cambiano ogni volta e "Mostra il conto" spiega come si arriva al risultato.', 'Mostra il conto']]]);
    assert.deepStrictEqual(r, { no: [], nomi: [] }, lin); await largo(lin); if (foto && ['ar', 'de'].includes(lin)) { await p.evaluate(() => App.apriLezione('giri')); await p.waitForTimeout(150); await scatta(lin); }
  }
  assert.deepStrictEqual(err, []);
  console.log('OK impara, ' + tutti.length + ' esercizi, ' + numeri + ' conti'); await b.close(); server.close();
})().catch(e => { console.error('FALLITA', e.stack.split('\n').slice(0, 4).join('\n')); process.exit(1); });
