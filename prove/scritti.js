// Quello che scrive l'utente resta com'e in ogni lingua: node prove/scritti.js [lingue]
// Pezzi, clienti, utensili, macro, lavori e materiali con nomi che il dizionario saprebbe tradurre ("Boccola D20,5"): in ogni schermata
// devono comparire tante volte quante in italiano, uguali. I testi con cui l'app riempie i campi nascono invece nella lingua scelta.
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
const N = i => 'Boccola D' + i + ',5';
const PRG = ['%', 'O0007 (PROVA)', 'G21 G17 G40 G49 G80 G90', 'T1 M6', 'G54 G0 X0 Y0 S1000 M3', 'G43 H1 Z50. M8', 'G0 Z2.', 'G1 Z-5. F200', 'X40.', 'G0 Z50.', 'M5', 'M9', 'M30', '%'];
const TOR = ['%', 'O0008 (PROVA)', 'G21 G18 G40 G80 G99', 'T0202', 'G50 S2000', 'G96 S180 M3', 'G0 X42. Z2. M8', 'G1 X40. F0.2', 'G1 Z-20.', 'G1 X44.', 'G0 X100. Z100.', 'M5', 'M9', 'M30', '%'];
const dati = {
  salvati: [{ id: 1, nome: 'O0007', titolo: N(10), tipo: 'fresa', data: '2026-01-02', righe: PRG, iso: PRG }, { id: 2, nome: 'O0008', titolo: N(17), tipo: 'tornio', data: '2026-01-02', righe: TOR, iso: TOR }],
  macro: [{ nome: N(12), num: 9101, desc: N(13), par: [['A', N(14), 10]], corpo: ['#100 = #1', 'G1 X#100 F200', 'M99'] }],
  tabellaUt: [{ id: 'u1', t: 1, tipo: 'fresa', d: 10, z: 3, l: 50, nome: N(15), note: N(16) }, { id: 'u2', t: 2, tipo: 'inserto', r: 0.8, nome: N(18), note: '' }],
  pezzi: [{ id: 'p1', nome: N(20), cliente: N(21), commessa: N(22), disegno: N(23), materiale: N(24), grezzo: N(25), origine: N(26), fissaggio: N(27), note: N(28), programmi: [1], foto: [], misure: [{ nome: N(29), nominale: '20', toll: 'h6' }],
    controlli: [{ data: '02/01/2026', valori: [{ nome: N(29), misurato: 20, ok: true }] }], data: '2026-01-02' },
  { id: 'p2', nome: 'X1', cliente: '', commessa: '', disegno: '', materiale: 'Alluminio', grezzo: '', origine: '', fissaggio: '', note: '', programmi: [], foto: [], misure: [], controlli: [], data: '2026-01-02' }],
  contapezzi: { daFare: '10', fatti: 5, utensili: [{ nome: N(30), vita: 5, fatti: 5 }, { nome: N(31), vita: 50, fatti: 1 }] }
};
const MIO = { n: N(32), g: N(33), note: N(34) };

(async () => {
  await new Promise(ok => server.listen(0, ok));
  const url = 'http://127.0.0.1:' + server.address().port + '/app.html', b = await chromium.launch(), errori = [], ok = (c, m) => { if (!c) { errori.push(m); console.log('FALLITA:', m); } };
  /** Quante volte compare ogni nome, schermata per schermata. */
  const giro = async lingua => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'it-IT' });
    await ctx.addInitScript(([d, l]) => { try { if (!localStorage.getItem('hich-officina-v2')) localStorage.setItem('hich-officina-v2', JSON.stringify(Object.assign({ imp: { lingua: l, promemoriaCopia: false }, benvenuto: true }, d))); } catch (e) { /* niente */ } }, [dati, lingua]);
    const p = await ctx.newPage(); p.setDefaultTimeout(8000);
    p.on('pageerror', e => errori.push(lingua + ', pagina: ' + e.message)); p.on('console', m => { if (m.type() === 'error') errori.push(lingua + ', console: ' + m.text()); });
    await p.goto(url); await p.waitForTimeout(400);
    await p.evaluate(mio => {
      const A = App, O = A.O; if (Lingua.corrente !== A.mem.imp.lingua) throw new Error('lingua ' + Lingua.corrente);
      A.mem.materiali = O.MATERIALI.concat(Object.assign({}, O.MATERIALI[3], mio)); A.mem.utensili = { tipo: 'fresa', d: '10', mat: String(O.MATERIALI.length) }; A.mem.calc = 'utensile';
      // un lavoro guidato salvato: il primo modello di tornio e il primo di fresa
      const di = m => O.MODELLI_LAVORO.find(x => x.modo === m).dati(); A.mem.lavoro = { modo: 'tornio', mat: String(O.MATERIALI.length), fresa: di('fresa'), tornio: di('tornio'), passo: 0 };
      A.mem.lavori = [{ id: 'l1', nome: 'Boccola D11,5', data: '2026-01-02', stato: JSON.parse(JSON.stringify(A.mem.lavoro)) }]; A.salva();
      window.__uscite = []; ['condividi', 'condividiFile', 'condividiBin', 'scaricaBin', 'stampa', 'copia'].forEach(k => { A[k] = (...a) => { window.__uscite.push([k].concat(a.filter(x => typeof x === 'string' && x.length < 200000))); }; });
      window.__conta = () => {
        const out = {}, segni = []; let tutto = '';
        const leggi = doc => {
          const w = doc.createTreeWalker(doc.documentElement, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (!n.parentElement.closest('script,style,textarea,.listato,.sim-righe,.cm-editor,.codice-in')) tutto += '\n' + n.data;
          doc.querySelectorAll('[aria-label],[title],[placeholder],[alt]').forEach(e => ['aria-label', 'title', 'placeholder', 'alt'].forEach(a => { if (e.hasAttribute(a)) tutto += '\n' + e.getAttribute(a); }));
          doc.querySelectorAll('iframe').forEach(f => { if (f.contentDocument && f.contentDocument.documentElement) leggi(f.contentDocument); });
        };
        leggi(document); for (const m of tutto.matchAll(/Boccola D(\d\d),5/g)) out[m[1]] = (out[m[1]] || 0) + 1; for (const m of tutto.matchAll(/.{0,30}[\u2063\u2064].{0,30}/g)) segni.push(m[0]);
        return { out, segni };
      };
    }, MIO);
    const R = {}, vedi = async nome => { const x = await p.evaluate(() => window.__conta()); R[nome] = x.out; if (x.segni.length) ok(false, lingua + ', ' + nome + ': segni invisibili rimasti nel testo «' + x.segni[0] + '»'); };
    const vai = async (s, param) => { await p.evaluate(([s, q]) => { Object.assign(App.param, q || {}); App.vai(s); }, [s, param]); await p.waitForTimeout(90); };
    const conParametri = { macroModifica: { macro: { i: 0 } }, materiale: { materiale: 26 }, utensile: { utensile: 'u1' }, pezzo: { pezzo: 'p1' }, misure: { pezzo: 'p1' }, simula: { sim: { testo: PRG.join('\n'), modo: 'fresa', titolo: 'O0007' } }, pronto: { pronto: { testo: PRG.join('\n'), modo: 'fresa' } }, listato: { listato: { righe: PRG, iso: PRG, nome: 'O0007', tipo: 'fresa' } } };
    const schermi = await p.evaluate(() => Object.keys(App.schermi).filter(k => !['foglio', 'ripristino'].includes(k)));
    await p.evaluate(() => { App.mem.cad = { entita: [{ id: 1, tipo: 'cerchio', cx: 20, cy: 20, r: 5, layer: 'Boccola D40,5', lav: [{ op: 'foro', passante: true }] }, { id: 2, tipo: 'cerchio', cx: 50, cy: 20, r: 5, lav: [{ op: 'foro', passante: true }] }], parametri: [{ n: 'flangia', v: '80' }] }; App.salva(); });
    for (const s of schermi) { await vai(s, conParametri[s]); if (s === 'simula') await p.waitForTimeout(500); await vedi(s); }
    // il foglio di attrezzaggio, la scheda e l'etichetta del pezzo
    await vai('pezzo', { pezzo: 'p1' }); await p.click('#pezzo-condividi'); await p.click('#pezzo-foglio'); await p.waitForSelector('iframe.anteprima-foglio'); await p.waitForTimeout(250); await vedi('foglio');
    await vai('pezzo', { pezzo: 'p1' }); const qr = await p.evaluate(() => { const f = App.O.qrMatrice; let t = ''; App.O.qrMatrice = x => { t = x; return f(x); }; document.querySelector('#pezzo-qr').click(); App.O.qrMatrice = f; document.querySelector('#qr-x').click(); return t; });
    // un parametro del disegno col nome dell'utente, nel tastierino dello schizzo
    await vai('cad'); const par = await p.evaluate(async () => { document.querySelector('[data-strum="poli"]').click(); document.querySelector('#cad-digita').click(); await new Promise(r => setTimeout(r, 80)); return Array.from(document.querySelectorAll('.chip')).map(x => x.textContent); });
    // la tabella utensili da aprire in un foglio di calcolo
    await vai('tabellaUtensili'); await p.evaluate(() => { const v = Array.from(document.querySelectorAll('#schermo .pul.sec')); v[v.length - 1].click(); });
    // la ricerca in tutta l'app
    await vai('pezzi'); await p.evaluate(() => App.apriCerca()); await p.fill('#f-cerca-globale', 'boccola'); await p.waitForTimeout(80); await vedi('cerca'); await p.click('#cerca-globale-x');
    // un lavoro salvato: la domanda prima di eliminarlo, e il duplicato
    await vai('lavoro'); await p.click('[data-lavoro="l1"] .icona-pul:last-child'); await p.waitForTimeout(80); await vedi('elimina lavoro'); await p.evaluate(() => document.querySelectorAll('.velo').forEach(v => (v._annulla ? v._annulla() : v.remove())));
    await p.click('[data-lavoro="l1"] .icona-pul'); await p.waitForTimeout(60); const copia = await p.evaluate(() => App.mem.lavori[0].nome);
    // file di dati: cosa c'e dentro, prima di prenderlo
    for (const [nome, d] of [['macro', { app: 'hich-officina', tipo: 'macro', dati: dati.macro }], ['materiali', { materiali: await p.evaluate(() => App.mem.materiali.slice(-2)) }]]) {
      await vai('scambio'); await p.evaluate(t => { App.scegliTesto = f => f(t); }, JSON.stringify(d)); await p.evaluate(() => { const v = Array.from(document.querySelectorAll('#schermo .pulsanti .pul')); v[0].click(); }); await p.waitForTimeout(60); await vedi('importa ' + nome);
    }
    await vai('materialiImporta'); await p.fill('#f-testo', JSON.stringify({ materiali: await p.evaluate(() => App.mem.materiali.slice(-2)) })); await p.waitForTimeout(80); await vedi('importa materiali incollati');
    // macro con un numero gia usato: il messaggio dice di chi e
    await vai('macroModifica', { macro: { nuova: true } }); await p.fill('#f-num', '9101'); await p.evaluate(() => { const v = Array.from(document.querySelectorAll('#schermo .pul')).filter(x => !x.classList.contains('sec') && !x.classList.contains('peric')); v[v.length - 1].click(); }); await p.waitForTimeout(80); await vedi('numero di macro usato');
    // quello che nasce adesso: nella lingua scelta
    const nuovi = await p.evaluate(async () => {
      const at = () => new Promise(r => setTimeout(r, 80)), A = App, out = {}; A.param = Object.assign(A.param, {});
      A.vai('pezzi'); await at(); out.materiale = Array.from(document.querySelectorAll('#pezzi-elenco small')).map(x => x.textContent).find(x => !/Boccola/.test(x)) || '';
      const v = document.querySelectorAll('#schermo .pulsanti .pul'); v[v.length - 1].click(); await at(); out.pezzo = document.querySelector('#f-nome').value; out.origine = document.querySelector('#f-origine').value;
      A.param.macro = { modello: A.O.MACRO_MODELLI[0].id }; A.vai('macroModifica'); await at(); out.macro = document.querySelector('#f-nome').value;
      return out;
    });
    const uscite = await p.evaluate(() => window.__uscite); await ctx.close();
    return { R, nuovi, copia, uscite, qr, par };
  };
  const lingue = (process.argv[2] || 'de,en,ar').split(','), [it, ...altre] = await Promise.all(['it'].concat(lingue).map(giro));
  const visti = new Set(Object.values(it.R).flatMap(x => Object.keys(x)));
  ok(it.par.includes('flangia'), 'il parametro del disegno non si vede nel tastierino');
  const attesi = [10, 11, 12, 13, 15, 16, 17, 18, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 40].map(String).filter(k => !visti.has(k)); ok(!attesi.length, 'in italiano non si vedono mai: ' + attesi.join(', '));
  lingue.forEach((l, i) => {
    const X = altre[i], sbagliate = [];
    Object.keys(it.R).forEach(s => new Set(Object.keys(it.R[s]).concat(Object.keys(X.R[s] || {}))).forEach(k => { const a = it.R[s][k] || 0, c = (X.R[s] || {})[k] || 0; if (a !== c) sbagliate.push(s + ' «Boccola D' + k + ',5» ' + a + ' volte in italiano, ' + c + ' qui'); }));
    ok(!sbagliate.length, l + ': nomi dell\'utente cambiati (' + sbagliate.length + '):\n  ' + sbagliate.join('\n  '));
    ok(!/Pezzo|spigolo/.test(X.nuovi.pezzo + X.nuovi.origine), l + ': il pezzo nuovo nasce in italiano: ' + X.nuovi.pezzo + ' / ' + X.nuovi.origine);
    ok(!/Alluminio/.test(X.nuovi.materiale), l + ': un materiale di serie nel pezzo non e tradotto: ' + X.nuovi.materiale);
    ok(X.nuovi.macro !== it.nuovi.macro, l + ': la macro da un modello nasce in italiano: ' + X.nuovi.macro);
    ok(X.copia.startsWith('Boccola D11,5') && (l === 'es' || X.copia !== it.copia), l + ': il lavoro duplicato si chiama ' + X.copia);   // in spagnolo si dice proprio copia
    const csv = u => (u.uscite.find(x => x[1] === 'tabella-utensili.csv') || ['', '', ''])[2].replace(/^\uFEFF/, '').split('\n'), T1 = csv(X), T0 = csv(it); ok(T1.length === 3 && T1[1].includes(N(15)) && T1[1].includes(N(16)) && T1[0] !== T0[0] && T1[1].split(';')[1] !== T0[1].split(';')[1] && T1[0].split(';').length === T0[0].split(';').length, l + ': tabella utensili condivisa: ' + T1.slice(0, 2).join(' / '));
    const fuori = X.uscite.flat().filter(x => /[\u2063\u2064]/.test(x)); ok(!fuori.length, l + ': segni invisibili in quello che si condivide: ' + String(fuori[0]).slice(0, 80));
    [20, 21, 22, 23, 24].forEach(k => ok(X.qr.includes(N(k)), l + ': nell\'etichetta manca ' + N(k))); ok(!/Commessa|Disegno|Quantità|[\u2063\u2064]/.test(X.qr), l + ': etichetta col QR in italiano: ' + X.qr.replace(/\n/g, ' | '));
    ok(!it.par.includes('flangia') || X.par.includes('flangia'), l + ': il parametro "flangia" del disegno cambia nome');
    const scheda = X.uscite.find(u => u[0] === 'condividi') || []; [20, 21, 22, 23, 24, 25, 26, 27, 28].forEach(k => ok(String(scheda[2]).includes(N(k)), l + ': nella scheda condivisa manca ' + N(k)));
  });
  await b.close(); server.close(); errori.filter(x => /, (pagina|console): /.test(x)).forEach(x => console.log('ERRORE', x));
  if (errori.length) process.exitCode = 1; else console.log('OK scritti: ' + visti.size + ' nomi in ' + Object.keys(it.R).length + ' schermate, ' + lingue.join(', '));
})().catch(e => { console.error(e); process.exit(1); });
