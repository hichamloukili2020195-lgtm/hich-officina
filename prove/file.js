// I file che arrivano dalle macchine e dai PC di officina, letti e riscritti in ogni codifica: node prove/file.js [seme]
// 1) lettura: ANSI di ogni paese, Unicode, seriale con la parita, nastro, a capo di ogni tipo; 2) scrittura: una lettera = un byte, andata e ritorno;
// 3) lettere che molte macchine non leggono: la nota e la correzione con un tocco; 4) la pagina vera, sul sito e con il telefono finto.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), R = path.join(__dirname, '..'), errori = [], ok = (c, m) => { if (!c) { errori.push(m); console.log('FALLITA:', m); } };
const O = require('../calcoli.js'); ['tornio', 'programmi', 'profilo', 'iso', 'spiega', 'dxf', 'verifiche'].forEach(f => Object.assign(O, require('../' + f + '.js')));
let seme = Number(process.argv[2]) || 1; const caso = () => { seme = (seme * 1103515245 + 12345) % 2147483648; return seme / 2147483648; }, uno = l => l[Math.floor(caso() * l.length)];
const byte = h => Uint8Array.from(Buffer.from(h, 'hex')), latino = s => Uint8Array.from(Buffer.from(s, 'latin1')), utf8 = s => Uint8Array.from(Buffer.from(s, 'utf8')), unisci = (...p) => Uint8Array.from(Buffer.concat(p.map(x => Buffer.from(x))));
const sedici = (s, grande) => { const b = Buffer.from(s, 'utf16le'); return Uint8Array.from(grande ? b.swap16() : b); };
const RIGHE = ['%', 'O0001 (PIÙ FORI Ø10 ±0,05)', 'G21 G90 G54 G17 (città 90°)', 'T1 M6', 'S1000 M3', 'G43 H1 Z50.', 'G0 X0 Y0', 'G0 Z2.', 'G1 Z-5. F100', 'G1 X50. F200', 'G0 Z50.', 'M30', '%', ''], P = RIGHE.join('\n'), DOS = RIGHE.join('\r\n');
const leggi = (b, l) => O.testoDaByte(b, l), stesso = (nome, b, atteso, l) => { let r; try { r = leggi(b, l); } catch (e) { r = { testo: 'ECCEZIONE ' + e.message }; } ok(r.testo === atteso, nome + ': letto ' + JSON.stringify(r.testo.slice(0, 70)) + ' invece di ' + JSON.stringify(atteso.slice(0, 70))); return r; };

// ----- 1) lettura -----
ok(typeof O.testoDaByte === 'function', 'manca O.testoDaByte'); if (errori.length) process.exit(1);
[['UTF-8', utf8(DOS)], ['UTF-8 con il segno iniziale', utf8('\ufeff' + DOS)], ['ANSI', latino(DOS)], ['Unicode a 16 bit', sedici(DOS)], ['Unicode a 16 bit con il segno iniziale', sedici('\ufeff' + DOS)], ['Unicode a 16 bit rovesciato', sedici(DOS, true)], ['Unicode a 16 bit rovesciato con il segno iniziale', sedici('\ufeff' + DOS, true)]].forEach(x => stesso(x[0], x[1], P));
// a capo: DOS, solo LF, solo CR, LF CR, CR CR LF, con i NUL che la seriale mette dopo il ritorno a capo; le righe vuote restano
[['\r\n'], ['\n'], ['\r'], ['\n\r'], ['\r\r\n'], ['\r\0\0\n'], ['\n\r\r']].forEach(([a]) => { stesso('a capo ' + JSON.stringify(a), latino(RIGHE.join(a)), P); });
[['\r\n'], ['\n'], ['\r']].forEach(([a]) => stesso('righe vuote, a capo ' + JSON.stringify(a), latino(['G0 X1.', '', '', 'M30'].join(a)), 'G0 X1.\n\n\nM30'));
stesso('a capo a raffica', latino('A' + '\r'.repeat(300000) + 'B'), 'A' + '\n'.repeat(300000) + 'B');   // senza rallentare
// nastro e trasmissione: NUL in testa e in coda, DC1-DC4, EOT, fine file DOS, cancellature
stesso('nastro', unisci(new Uint8Array(500), latino(DOS), new Uint8Array(500)), P); stesso('segni della seriale', latino('\x02\x12' + DOS + '\x14\x13\x03\x04\x1a\x1a\x7f\x7f'), P); stesso('vuoto', new Uint8Array(0), '');
// scarico dalla seriale con il bit di parita (ISO a 7 bit letto a 8)
{ const pari = c => { let n = 0; for (let i = 0; i < 7; i++) n += c >> i & 1; return n & 1 ? c | 128 : c; }, S = P.replace(/[^\x00-\x7e]/g, 'X'); ok(!Buffer.from(S).equals(Buffer.from(Uint8Array.from(Buffer.from(S), pari))), 'la prova della parita non prova niente'); stesso('bit di parita', Uint8Array.from(Buffer.from(S), pari), S); }
// le tabelle degli altri paesi, con la lingua dell'app
const PAESI = [['ru', '28d1c2c5d0cbce20d4313020ced2c2c5d0d1d2c8c529', '(СВЕРЛО Ф10 ОТВЕРСТИЕ)', 'windows-1251'], ['tr', '2844454cdd4b2041c74d412049de494b20f0fdfe29', '(DELİK AÇMA IŞIK ğış)', 'windows-1254'], ['zh', '28d7eabfd720b4d6bcd3b9a429', '(钻孔 粗加工)', 'gb18030'],
  ['ja', '288c8a82a082af20835c208e648fe382b029', '(穴あけ ソ 仕上げ)', 'shift_jis'], ['ko', '28b1b8b8db20b0a1b0f829', '(구멍 가공)', 'euc-kr'], ['ar', '28cbdec820ded8d129', '(ثقب قطر)', 'windows-1256'], ['it', '285049d920464f524920d8313020b1302c30352063697474e0203930b029', '(PIÙ FORI Ø10 ±0,05 città 90°)', 'windows-1252']];
PAESI.forEach(([l, h, t, tab]) => { const r = stesso('tabella di ' + l, unisci(latino('%\r\nO0001 '), byte(h), latino('\r\nM30\r\n%\r\n')), '%\nO0001 ' + t + '\nM30\n%\n', l); ok(r.tabella === tab, l + ', tabella: ' + r.tabella); });
// un programma con i soli segni di officina e uguale in ogni lingua (in russo Ø diventava una lettera, in giapponese spariva)
O_LINGUE().forEach(l => stesso('Ø10 ±0,05 90° in ' + l, latino('O0001 (FORO Ø10 ±0,05 90° 5µ 3×20)\r\nM30\r\n'), 'O0001 (FORO Ø10 ±0,05 90° 5µ 3×20)\nM30\n', l));
function O_LINGUE() { return require('../lingua.js').LINGUE.map(x => x[0]).filter(x => x !== 'auto'); }
// un disegno DXF dice la sua tabella
{ const dxf = pag => unisci(latino('0\r\nSECTION\r\n2\r\nHEADER\r\n9\r\n$DWGCODEPAGE\r\n3\r\n' + pag + '\r\n0\r\nENDSEC\r\n0\r\nSECTION\r\n2\r\nENTITIES\r\n0\r\nCIRCLE\r\n8\r\n'), byte('ced2c2c5d0d1d2c8c5'), latino('\r\n10\r\n0\r\n20\r\n0\r\n40\r\n5\r\n0\r\nENDSEC\r\n0\r\nEOF\r\n'));
  const l = leggi(dxf('ANSI_1251'), 'it').testo; ok(/ОТВЕРСТИЕ/.test(l), 'DXF con la sua tabella: ' + JSON.stringify(l.slice(90, 150))); const d = O.leggiDXF(l); ok(!d.errore && d.entita.length === 1 && d.entita[0].layer === 'ОТВЕРСТИЕ', 'DXF letto: ' + JSON.stringify(d).slice(0, 200)); }
// il controllo legge lo stesso anche un testo incollato con questi segni
[['solo CR', RIGHE.join('\r')], ['nastro', '\0\0\0' + DOS + '\0\0'], ['segni della seriale', '\x11' + DOS + '\x13'], ['segno iniziale', '\ufeff' + DOS]].forEach(([n, t]) => { const r = O.controllaISO(t, { modo: 'fresa' }); ok(r.segmenti.length === 5 && !r.errore && !(r.segnalazioni || []).some(x => x.livello !== 'nota'), 'controllo, ' + n + ': ' + r.segmenti.length + ' movimenti, ' + (r.errore || JSON.stringify(r.segnalazioni))); });
// byte a caso: mai un errore, mai un segno invisibile
for (let k = 0; k < 400; k++) { const b = Uint8Array.from({ length: Math.floor(caso() * 200) }, () => Math.floor(caso() * (k % 2 ? 256 : 128))), l = uno(O_LINGUE()); let r; try { r = leggi(b, l); } catch (e) { ok(false, 'byte a caso, ' + e.message); break; } if (/[\x00-\x08\x0b-\x1f\x7f]/.test(r.testo) || typeof r.tabella !== 'string') { ok(false, 'byte a caso: segni invisibili o tabella ' + r.tabella + ' in ' + l); break; } }

// ----- 2) scrittura: quello che si legge si riscrive uguale -----
{ const esa = b => Buffer.from(b).toString('hex');
  ok(esa(O.byteDaTesto('(Ø10 °)', 'windows-1252')) === '28d8313020b029', 'una lettera = un byte: ' + esa(O.byteDaTesto('(Ø10 °)', 'windows-1252'))); ok(esa(O.byteDaTesto('€ “L’UTENSILE”', 'windows-1252')) === '8020934c925554454e53494c4594', 'segni 80-9F: ' + esa(O.byteDaTesto('€ “L’UTENSILE”', 'windows-1252')));
  ok(esa(O.byteDaTesto('(Ø10)', '')) === '28d8313029' && esa(O.byteDaTesto('(Ø10)', 'utf-8')) === '28c398313029' && esa(O.byteDaTesto('(孔)', 'windows-1252')) === '28e5ad9429', 'tabella non detta, UTF-8, lettera che nella tabella non c\'e');
  PAESI.filter(x => /^windows/.test(x[3])).forEach(([l, h, t, tab]) => ok(esa(O.byteDaTesto(t, tab)) === h, 'riscrittura in ' + tab + ': ' + esa(O.byteDaTesto(t, tab))));
  const LETTERE = [...'abcXYZ0123 .,-()ÀÈÉÌÒÙàèéìòùÄÖÜäöüßñçÇœŒØø°±µ²³×€“”’'];
  for (let k = 0; k < 300; k++) { const t = Array.from({ length: 5 + Math.floor(caso() * 60) }, () => uno(LETTERE)).join(''), tab = uno(['windows-1252', 'utf-8']), b = O.byteDaTesto(t, tab), r = leggi(b, 'it'); if (r.testo !== t) { let anche = false; try { new TextDecoder('utf-8', { fatal: true }).decode(b); anche = true; } catch (e) { /* ANSI */ } ok(tab === 'windows-1252' && anche, 'andata e ritorno in ' + tab + ': ' + JSON.stringify(t) + ' -> ' + JSON.stringify(r.testo)); } } }

// ----- 3) lettere che molte macchine non leggono -----
{ const nota = r => (r.segnalazioni || []).filter(x => x.livello === 'nota'), male = r => (r.segnalazioni || []).filter(x => x.livello !== 'nota'), tutto = (t, m) => { const r = O.controllaISO(t, { modo: m || 'fresa' }); return O.applicaCorrezioni(t, O.correzioniISO(t, r)); };
  const r = O.controllaISO(P, { modo: 'fresa' }); ok(!male(r).length && nota(r).length === 1 && /[Ùà]/.test(nota(r)[0].testo) && nota(r)[0].riga === 1, 'lettere speciali: una nota sola, senza avvisi: ' + JSON.stringify(r.segnalazioni));
  const c = O.correzioniISO(P, r), q = O.applicaCorrezioni(P, c); ok(c.length === 1 && q === P.replace('PIÙ FORI Ø10 ±0,05', 'PIU FORI D10 +-0,05').replace('città 90°', 'citta 90gr'), 'lettere semplici con un tocco: ' + JSON.stringify(q.slice(0, 90))); ok(!nota(O.controllaISO(q, { modo: 'fresa' })).length, 'dopo la correzione resta la nota');
  ok(!nota(O.controllaISO(P.replace(/[^\x00-\x7e]/g, 'X'), { modo: 'fresa' })).length, 'nota senza lettere speciali');
  // nel codice: il meno di un documento, le cifre larghe delle tastiere asiatiche, le lettere russe e greche uguali a quelle latine: errore, e la correzione rimette il programma di prima
  const buono = RIGHE.map(x => x.replace(/ \(.*\)/, '')).join('\n'), prima = O.controllaISO(buono, { modo: 'fresa' });
  [['meno', 'Z-5.', 'Z\u22125.'], ['trattino lungo', 'Z-5.', 'Z\u20135.'], ['cifre larghe', 'G1 X50. F200', 'Ｇ１\u3000Ｘ５０．\u3000Ｆ２００'], ['X russa', 'X50.', 'Х50.'], ['M russa', 'M30', 'М30'], ['S russa', 'S1000', 'Ѕ1000'], ['Z greca', 'Z-5.', 'Ζ-5.'], ['spazio duro', 'G0 X0 Y0', 'G0\u00a0X0\u00a0Y0']].forEach(([n, a, b]) => {
    const t = buono.replace(a, b), k = O.controllaISO(t, { modo: 'fresa' }); if (n !== 'spazio duro') ok(k.segnalazioni.some(x => x.livello === 'errore') || k.errore, n + ' nel codice: nessun errore'); const g = tutto(t), z = O.controllaISO(g, { modo: 'fresa' });
    ok(g === buono && z.segmenti.length === prima.segmenti.length && !z.errore, n + ' nel codice, dopo la correzione: ' + JSON.stringify(g.split('\n').find((x, i) => x !== buono.split('\n')[i]) || g.length)); });
  // quello che non si puo cambiare resta dov'e, mai tolto di nascosto; e allora niente pulsante
  { const t = buono.replace('M30', 'M30 (孔加工)'), k = O.controllaISO(t, { modo: 'fresa' }); ok(nota(k).length === 1 && !O.correzioniISO(t, k).length && tutto(t) === t, 'scrittura senza lettere semplici: ' + tutto(t).slice(-20)); }
  // i commenti dei programmi dell'app: nessuna lettera persa (in turco "calsmadan program" al posto di "calismadan programi")
  [['Çalışmadan önce programı kontrol et', 'CALISMADAN ONCE PROGRAMI KONTROL ET'], ['Cœur Ø10 ±0,05', 'COEUR D10 +-0,05'], ['Крышка Ф10', 'KRYSHKA D10'], ['Größe', 'GROSSE'], ['Città', 'CITTA'], ['孔φ10', 'D10']].forEach(([a, b]) => ok(O.ascii(a).toUpperCase() === b, 'lettere semplici: ' + a + ' -> ' + O.ascii(a).toUpperCase()));
}

// ----- 4) la pagina vera -----
async function pagina() {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('(pagina: saltata, manca il browser di prova)'); return; }
  const tipi = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
  const server = http.createServer((q, r) => { const f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(R) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': tipi[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r); });
  await new Promise(si => server.listen(0, si)); const b = await chromium.launch(), U = 'http://127.0.0.1:' + server.address().port + '/app.html';
  const ANSI = Buffer.from(latino(DOS)), sito = async () => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, locale: 'it-IT', acceptDownloads: true }), pg = await ctx.newPage(); pg.on('pageerror', e => ok(false, 'sito: ' + e.message)); await pg.goto(U + '#apri'); await pg.waitForTimeout(400);
    const apri = async (nome, dati) => { const [f] = await Promise.all([pg.waitForEvent('filechooser'), pg.evaluate(() => [...document.querySelectorAll('#schermo button')].find(x => /Scegli un file/.test(x.textContent)).click())]); const acc = await f.element().evaluate(e => e.accept); await f.setFiles({ name: nome, mimeType: 'application/octet-stream', buffer: dati }); await pg.waitForTimeout(250); return acc; };
    // anche un file senza estensione, come lo chiamano molte macchine, si deve poter scegliere
    const acc = await apri('O0001', ANSI); ok(!acc, 'sito: la scelta del file ne nasconde qualcuno (' + acc + ')'); const v = await pg.evaluate(() => App.sezione('apri').testo); ok(v === P, 'sito, file ANSI: ' + JSON.stringify(v.slice(0, 60)));
    ok(await pg.evaluate(() => /Nessun errore/.test(document.querySelector('.controllo-esito').textContent)), 'sito, file ANSI: segnala errori');
    // il pulsante mette le lettere semplici, nel testo e nell'editor
    await pg.evaluate(() => [...document.querySelectorAll('.controllo-voce button')].find(x => /lettere semplici/.test(x.textContent)).click()); await pg.waitForTimeout(200); ok(await pg.evaluate(() => /PIU FORI D10/.test(App.sezione('apri').testo) && !/[^\x00-\x7e]/.test(App.sezione('apri').testo)), 'sito: il pulsante non cambia le lettere');
    // riaperto e salvato: gli stessi byte del file di partenza
    for (const [n, dati, atteso] of [['ANSI', ANSI, ANSI], ['UTF-8', Buffer.from(DOS), Buffer.from(DOS)]]) {
      await pg.evaluate(() => { location.hash = 'home'; }); await pg.waitForTimeout(120); await pg.evaluate(() => { location.hash = 'apri'; }); await pg.waitForTimeout(150); await apri('O0001.NC', dati);
      await pg.evaluate(() => [...document.querySelectorAll('#schermo button')].find(x => x.textContent.trim() === 'Listato').click()); await pg.waitForTimeout(200);
      const [d] = await Promise.all([pg.waitForEvent('download'), pg.evaluate(() => [...document.querySelectorAll('#schermo button')].find(x => /File .nc/.test(x.textContent)).click())]); const fatto = fs.readFileSync(await d.path()); ok(fatto.equals(atteso), 'sito, ' + n + ' riscritto: ' + fatto.subarray(0, 40).toString('hex') + ' invece di ' + atteso.subarray(0, 40).toString('hex'));
    }
    await ctx.close();
  };
  const telefono = async () => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, locale: 'it-IT' }), pg = await ctx.newPage(); pg.on('pageerror', e => ok(false, 'telefono: ' + e.message));
    await ctx.addInitScript(() => { window.__salvati = []; const s = (n, t, tab, che) => { window.__salvati.push([n, t, tab, che]); return 'Salvato in Download/CNC Toolbox/' + n; }; window.Android = { copia: () => true, schermoAcceso() { }, vibra() { }, orientamento() { }, statoFile: () => 'no', salvaFile: s, sostituisciFile: s, salvaIn: s, condividiFile: (n, t, tipo, si, tab) => s(n, t, tab, 'condiviso'), inviaFtp: (h, p, u, w, c, n, t, tab) => s(n, t, tab, 'inviato'), inAttesa: () => { const b = window.__daScegliere; window.__preso = b; window.__daScegliere = null; return b ? JSON.stringify({ nome: 'O0001', misura: atob(b).length, scelto: true }) : ''; }, pezzoFile: da => window.__preso.substr(da / 3 * 4, 40), scegliFile() { setTimeout(() => window.__ricevuto(), 5); } }; });
    await pg.goto(U + '#apri'); await pg.waitForTimeout(400); const premi = re => pg.evaluate(re => { const e = [...document.querySelectorAll('#schermo button, #barra button, header button')].find(x => new RegExp(re).test(x.textContent.trim() || x.getAttribute('aria-label') || '')); if (!e) throw new Error('manca il pulsante ' + re); e.click(); }, re);
    const apri = async dati => { await pg.evaluate(d => { window.__daScegliere = d; }, dati.toString('base64')); await premi('Scegli un file'); await pg.waitForTimeout(200); };
    await apri(ANSI); const v = await pg.evaluate(() => App.sezione('apri').testo); ok(v === P, 'telefono, file ANSI: ' + JSON.stringify(String(v).slice(0, 60)));
    await premi('^Listato$'); await pg.waitForTimeout(200); await premi('File .nc'); await premi('Salva in'); await premi('^Condividi$'); await pg.waitForTimeout(100); await pg.evaluate(() => { App.mem.imp = Object.assign({}, App.mem.imp, { ftpHost: '127.0.0.1', ftpChiedi: false }); }); await premi('Invia alla macchina'); await pg.waitForTimeout(200);
    const S = await pg.evaluate(() => window.__salvati); ok(S.length === 4 && S.every(x => x[1] === DOS && x[2] === 'windows-1252'), 'telefono: il programma non esce con la tabella del file: ' + JSON.stringify(S.map(x => [x[0], x[2], x[3]])));
    // disegno e materiali
    await pg.evaluate(() => { location.hash = 'cad'; }); await pg.waitForTimeout(400); await pg.evaluate(d => { window.__daScegliere = d; }, Buffer.from(latino('0\r\nSECTION\r\n2\r\nENTITIES\r\n0\r\nCIRCLE\r\n8\r\nPIÙ FORI\r\n10\r\n0\r\n20\r\n0\r\n40\r\n5\r\n0\r\nENDSEC\r\n0\r\nEOF\r\n')).toString('base64')); await pg.evaluate(() => document.querySelector('#cad-dxf-imp').click()); await pg.waitForTimeout(300);
    ok(await pg.evaluate(() => App.cadStato.S.entita.some(e => e.layer === 'PIÙ FORI')), 'telefono, DXF ANSI: ' + await pg.evaluate(() => JSON.stringify(App.cadStato.S.entita).slice(0, 120)));
    await pg.evaluate(() => { location.hash = 'materialiImporta'; }); await pg.waitForTimeout(250); await apri(Buffer.from(utf8(JSON.stringify({ materiali: [{ n: 'Lega Però', vc: 100, fz: 0.1, dvc: 50, tvc: 10 }] })))); ok(/Lega Però/.test(await pg.evaluate(() => document.querySelector('#schermo').textContent)), 'telefono, materiali: ' + (await pg.evaluate(() => document.querySelector('#schermo').textContent)).slice(-200));
    await ctx.close();
  };
  await Promise.all([sito(), telefono()]); await b.close(); server.close();
}
pagina().then(() => { if (errori.length) { console.log('ERRORI: ' + errori.length); process.exit(1); } console.log('OK file: letti e riscritti in ogni codifica'); }).catch(e => { console.error(e); process.exit(1); });
