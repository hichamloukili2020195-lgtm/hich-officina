// La parte Android vista dalla pagina: node prove/telefono.js      VEDI=1 fa vedere le frasi dell'invio
// 1) le funzioni che la pagina chiama ci sono nel ponte Java, con lo stesso numero di valori; 2) ogni frase scritta nei file Java ha la sua voce in tutte le lingue;
// 3) l'invio alla macchina (Ftp.java compilato qui) contro un server finto che sbaglia in ogni modo; 4) salvare e condividere un file con un nome che c'e gia.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), net = require('net'), http = require('http'), { execFile, spawnSync } = require('child_process');
const R = path.join(__dirname, '..'), J = path.join(R, 'android/app/src/main/java/it/hich/officina'), errori = [], ok = (c, m) => { if (!c) { errori.push(m); console.log('FALLITA:', m); } };
const L = require('../lingua.js'); global.self = global.window = global; global.Lingua = L; global.Officina = require('../rimedi.js');
['lingua_en.js', 'lingua_en_messaggi.js', 'lingua_en_pratica.js', 'lingua_chiavi.js'].concat(L.LINGUE.map(x => x[0]).filter(x => !/^(auto|it|en)$/.test(x)).map(l => 'lingua_' + l + '.js')).forEach(f => (0, eval)(fs.readFileSync(path.join(R, f), 'utf8')));
const ALTRE = L.LINGUE.map(x => x[0]).filter(x => x !== 'auto' && x !== 'it');
const java = f => fs.readFileSync(path.join(J, f), 'utf8');
/** Le scritte fra virgolette di un file Java, senza i commenti. */
function scritte(s) {
  const out = []; let i = 0;
  while (i < s.length) {
    const c = s[i], d = s[i + 1];
    if (c === '/' && d === '/') i = s.indexOf('\n', i); else if (c === '/' && d === '*') i = s.indexOf('*/', i) + 2; else if (c === "'") i += d === '\\' ? 4 : 3;
    else if (c === '"') { let j = i + 1; while (s[j] !== '"') j += s[j] === '\\' ? 2 : 1; out.push(JSON.parse(s.slice(i, j + 1))); i = j + 1; } else i++;
  }
  return out;
}
/** Quanti valori ci sono fra le parentesi che si aprono in s[i]. */
function quanti(s, i) {
  let liv = 0, n = 0, pieno = false, q = '';
  for (; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '\\') i++; else if (c === q) q = ''; continue; }
    if (/['"`]/.test(c)) { q = c; pieno = true; } else if (/[([{]/.test(c)) { if (liv++) pieno = true; } else if (/[)\]}]/.test(c)) { if (!--liv) return pieno ? n + 1 : 0; } else if (c === ',' && liv === 1) n++; else if (!/\s/.test(c)) pieno = true;
  }
}
// ----- 1) il ponte -----
{ const m = java('MainActivity.java'), ponte = {}; for (const x of m.matchAll(/@JavascriptInterface\s+public \w+ (\w+)(?=\()/g)) (ponte[x[1]] = ponte[x[1]] || []).push(quanti(m, x.index + x[0].length));
  ok(Object.keys(ponte).length > 12, 'ponte Java: trovate solo ' + Object.keys(ponte).length + ' funzioni'); let viste = 0;
  // il sistema di pagamento e tolto dalla 2.82 (pro.js lo cerca, e se manca e tutto aperto)
  fs.readdirSync(R).filter(f => f.endsWith('.js') && !/min\.js$|^lingua_|^pro\.js$/.test(f)).forEach(f => { const s = fs.readFileSync(path.join(R, f), 'utf8'); for (const x of s.matchAll(/(?:ANDROID|window\.Android)\.(\w+)(?=\()/g)) { viste++; const n = quanti(s, x.index + x[0].length); ok((ponte[x[1]] || []).includes(n), f + ': ' + x[1] + ' chiamata con ' + n + ' valori, nel ponte ' + (ponte[x[1]] || 'non c\'e')); } });
  ok(viste > 12, 'chiamate al ponte: trovate solo ' + viste);
  // se il motore delle pagine si ferma (poca memoria) la schermata si ricrea senza niente da ripristinare: va ricaricata la pagina (provato sull'Android emulato: restava nera)
  ok(/onRenderProcessGone/.test(m) && /restoreState\(stato\) == null\) web\.loadUrl/.test(m), 'motore delle pagine fermo: la pagina non si ricarica'); }
// ----- 2) le frasi -----
const INVIO = [['tutto bene', '', 'Inviato O0001.nc a 127.0.0.1'], ['tutto bene', 'PRG', 'Inviato O0001.nc a 127.0.0.1 in PRG'], ['altro servizio', '', 'Non inviato: il server non risponde come un FTP (SSH-2.0)'], ['chiude subito', '', 'Non inviato: il server ha chiuso la connessione'],
  ['chiude di colpo', '', 'Non inviato: il server ha chiuso la connessione'], ['muto', '', 'Non inviato: la macchina ha smesso di rispondere'], ['risposta a meta', '', 'Non inviato: la macchina ha smesso di rispondere'], ['password', '', 'Non inviato: utente o password non accettati (530 Login incorrect)'],
  ['binario', '', 'Non inviato: il server non accetta il modo binario (504 no)'], ['cartella', 'PRG', 'Non inviato: la cartella PRG non esiste sulla macchina (550 No such directory)'], ['passivo', '', 'Non inviato: il server non accetta il modo passivo (502 no)'],
  ['passivo strano', '', 'Non inviato: risposta PASV non capita: 227 boh'], ['indirizzo interno', '', 'Inviato O0001.nc a 127.0.0.1'], ['file', '', 'Non inviato: la macchina non accetta il file O0001.nc (553 Could not create file)'], ['a meta', '', 'Non inviato: il file non è arrivato intero (426 troncato)'],
  ['spenta', '', 'Non inviato: la macchina non risponde all\'indirizzo 127.0.0.1: controlla che sia accesa e sulla stessa rete del telefono'], ['nome sbagliato', '', 'Non inviato: l\'indirizzo tornio.invalid non si trova: controllalo nelle impostazioni']];
const FRASI = INVIO.map(x => x[2]).concat(['Nessuna foto', 'File salvato', 'Non salvato: cartella Download non disponibile', 'Non salvato: riprova', 'Il file non si legge: X1', 'Il file è troppo grande (massimo 20 MB)', 'Lettura non riuscita: X1', 'Foto non leggibile: X1', 'Foto non leggibile', 'Salvato in Download/CNC Toolbox/O0001.nc', 'Salvato in /storage/O0001.nc',
  'Non condiviso: X1', 'Nessuna app per scegliere la cartella', 'Nessuna app per le foto', 'Nessuna app per scegliere i file']);
// una frase nuova nel Java va aggiunta qui sopra: cosi si controlla che sia tradotta
['Ftp.java', 'MainActivity.java'].forEach(f => scritte(java(f)).filter(x => / /.test(x) && /[a-zà-ù]{3}/.test(x) && !/window\.|^\/?CNC Toolbox\/?$/.test(x)).forEach(x => ok(FRASI.some(y => y.includes(x)), f + ', frase senza prova: "' + x + '"')));
const IT = /(^|[\s(:])(il|della|non|che|alla|senza|come|sulla|per|Salvato|Nessuna|Inviato|Lettura|cartella|macchina)(?=[\s,.;:)]|$)/, ROM = /(^|[\s(:])(il|della|alla|senza|sulla|Salvato|Nessuna|Inviato|Lettura|cartella|macchina)(?=[\s,.;:)]|$)/;
ALTRE.forEach(l => { L.inglesi = l === 'en' ? null : new Set(); FRASI.forEach(x => { const y = L.t(x, l); ok(y !== x && !(/es|fr/.test(l) ? ROM : IT).test(y) && !/\{\*?\d?\}/.test(y), l + ', frase del telefono non tradotta: ' + x + ' -> ' + y); }); if (L.inglesi) ok(!L.inglesi.size, l + ', frasi del telefono solo in inglese: ' + [...L.inglesi].slice(0, 4).join(' | ')); }); L.inglesi = null;
// ----- 3) l'invio -----
const FILE = '%\nO0001\nM30\n%\n';
/** Una macchina finta: "caso" dice che cosa sbaglia. */
function macchina(caso) {
  const arrivati = [];
  const s = net.createServer(c => {
    c.on('error', () => { /* chiusa dall'app */ }); const di = x => c.write(x + '\r\n'); let dati = null, coda = '';
    if (caso === 'muto') return; if (caso === 'chiude subito') return c.end(); if (caso === 'altro servizio') return di('SSH-2.0');
    di('220-Benvenuto\r\n220 pronta');
    c.on('data', b => { coda += b; let i; while ((i = coda.indexOf('\r\n')) >= 0) { const r = coda.slice(0, i), k = r.split(' ')[0]; coda = coda.slice(i + 2); arrivati.push(r);
      if (k === 'USER') di('331 password'); else if (k === 'PASS') di(caso === 'password' ? '530 Login incorrect' : '230 ok'); else if (k === 'CWD') di(caso === 'cartella' ? '550 No such directory' : '250 ok'); else if (k === 'QUIT') di('221 ciao');
      else if (k === 'TYPE') { if (caso === 'chiude di colpo') c.resetAndDestroy(); else di(caso === 'binario' ? '504 no' : caso === 'risposta a meta' ? '200-aspetta' : '200 ok'); }
      else if (k === 'PASV') { if (caso === 'passivo') di('502 no'); else if (caso === 'passivo strano') di('227 boh'); else { dati = net.createServer(d => { let t = ''; d.on('data', x => { t += x; }); d.on('error', () => { /* niente */ }); d.on('end', () => { arrivati.push('FILE ' + t); dati.close(); di(caso === 'a meta' ? '426 troncato' : '226 fatto'); }); });
        dati.listen(0, '127.0.0.1', () => { const p = dati.address().port; di('227 Entering Passive Mode (' + (caso === 'indirizzo interno' ? '0,0,0,0' : '127,0,0,1') + ',' + (p >> 8) + ',' + (p & 255) + ')'); }); } }
      else if (k === 'STOR') di(caso === 'file' ? '553 Could not create file' : '150 vai'); else di('200 ok'); } });
  });
  return new Promise(si => s.listen(0, '127.0.0.1', () => si({ porta: s.address().port, arrivati, chiudi: () => s.close() })));
}
async function invio() {
  if (spawnSync('javac', ['-version']).status !== 0) { console.log('(invio alla macchina: saltato, manca javac)'); return; }
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'invio-'));
  try {
    fs.writeFileSync(path.join(d, 'Prova.java'), 'import it.hich.officina.Ftp;\npublic class Prova { public static void main(String[] a) throws Exception { java.io.PrintStream o = new java.io.PrintStream(System.out, true, "UTF-8"); for (String x : a) { String[] p = x.split("/", -1); String m;\n' +
      'try { m = Ftp.invia(p[0], Integer.parseInt(p[1]), "tizio", "segreta", p[2], "O0001.nc", ' + JSON.stringify(FILE) + '.getBytes("ISO-8859-1"), 700); } catch (Exception e) { m = "Non inviato: " + e.getMessage(); } o.println(m); } } }\n');
    const c = spawnSync('javac', ['-encoding', 'UTF-8', '-d', d, path.join(J, 'Ftp.java'), path.join(d, 'Prova.java')], { encoding: 'utf8' }); ok(c.status === 0, 'Ftp.java non si compila: ' + c.stderr); if (c.status !== 0) return;
    const M = await Promise.all(INVIO.map(x => macchina(x[0]))), chiusa = await macchina('spenta'); chiusa.chiudi();
    const testo = await new Promise(si => execFile('java', ['-cp', d, 'Prova'].concat(INVIO.map((x, i) => (x[0] === 'nome sbagliato' ? 'tornio.invalid' : '127.0.0.1') + '/' + (x[0] === 'spenta' ? chiusa.porta : M[i].porta) + '/' + x[1])), { encoding: 'utf8', timeout: 60000 }, (e, o) => si(o)));
    const righe = testo.trim().split('\n'); if (process.env.VEDI) console.log(testo);
    INVIO.forEach((x, i) => { ok(righe[i] === x[2], 'invio, ' + x[0] + ': "' + righe[i] + '" invece di "' + x[2] + '"'); if (/^Inviato/.test(x[2])) ok(M[i].arrivati.includes('FILE ' + FILE) && M[i].arrivati.includes('STOR O0001.nc') && (!x[1] || M[i].arrivati.includes('CWD ' + x[1])), 'invio, ' + x[0] + ': il file non e arrivato com\'era: ' + M[i].arrivati.join(' ; ')); });
    M.forEach(m => m.chiudi());
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
}
// ----- 4) salvare un file con un nome che c'e gia -----
async function salvataggio() {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('(salvataggio: saltato, manca il browser di prova)'); return; }
  const tipi = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
  const server = http.createServer((q, r) => { const f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(R) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': tipi[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r); });
  await new Promise(si => server.listen(0, si)); const b = await chromium.launch();
  await Promise.all([['it', 'it-IT'], ['de', 'de-DE'], ['ar', 'ar-EG']].map(async ([l, locale]) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, locale }), pg = await ctx.newPage(); pg.on('pageerror', e => errori.push(l + ': ' + e.message));
    // un telefono finto con la cartella dei file: come Android, un nome gia preso ne riceve un altro
    await ctx.addInitScript(() => {
      const F = window.__file = {}, C = window.__condivisi = [], nuovo = n => { let x = n; for (let i = 1; x in F; i++) x = n.replace(/(\.[^.]*)?$/, ' (' + i + ')$1'); return x; }, scrivi = (n, t) => { F[n] = t; return 'Salvato in Download/CNC Toolbox/' + n; };
      window.Android = { copia: () => true, schermoAcceso: () => { }, vibra: () => { }, orientamento: () => { }, statoFile: (n, t) => (!(n in F) ? 'no' : F[n] === t ? 'uguale' : 'diverso'), salvaFile: (n, t) => scrivi(nuovo(n), t), sostituisciFile: scrivi, condividiFile: (n, t, tipo, si) => { const x = si ? n : nuovo(n); F[x] = t; C.push(x); } };
    });
    await pg.goto('http://127.0.0.1:' + server.address().port + '/app.html'); await pg.waitForTimeout(400);
    const T = s => pg.evaluate(s => Lingua.t(s), s), stato = () => pg.evaluate(() => JSON.stringify(window.__file)), avviso = () => pg.evaluate(() => { const e = document.querySelector('#toast'); return e ? e.textContent.replace(/[\u2066-\u2069]/g, '') : ''; }), salva = async (n, t) => { await pg.evaluate(([n, t]) => { App.scarica(n, t); }, [n, t]); await pg.waitForTimeout(60); }, chiede = () => pg.$('.velo.dialogo');
    await salva('O0001.nc', 'uno'); ok(!(await chiede()) && await stato() === '{"O0001.nc":"uno"}', l + ', primo salvataggio: ' + await stato()); ok((await avviso()) === await T('Salvato in Download/CNC Toolbox/O0001.nc'), l + ', messaggio: ' + await avviso());
    await salva('O0001.nc', 'uno'); ok(!(await chiede()) && await stato() === '{"O0001.nc":"uno"}', l + ', lo stesso programma due volte: ' + await stato());
    await salva('O0001.nc', 'due'); { const d = await chiede(); ok(d, l + ', programma cambiato con lo stesso nome: non chiede'); const t = (await d.textContent()).replace(/[\u2066-\u2069]/g, ''); ok(t.includes(await T('Il file c\'è già')) && t.includes('O0001.nc') && t.includes(await T('Tieni tutti e due')) && (l === 'it' || !/Sostituisci|Tieni|già/.test(t)), l + ', domanda: ' + t);
      ok(await pg.evaluate(() => [...document.querySelectorAll('.velo.dialogo .pul')].every(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.height >= 40; })), l + ', pulsanti della domanda fuori dallo schermo'); }
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(60); ok(!(await chiede()) && await stato() === '{"O0001.nc":"uno"}', l + ', tasto Indietro: ha salvato lo stesso: ' + await stato());
    await salva('O0001.nc', 'due'); await pg.click('#file-tieni'); await pg.waitForTimeout(60); ok(await stato() === '{"O0001.nc":"uno","O0001 (1).nc":"due"}' && (await avviso()).includes('O0001 (1).nc'), l + ', tieni tutti e due: ' + await stato() + ' ' + await avviso());
    await salva('O0001.nc', 'tre'); await pg.click('#file-sostituisci'); await pg.waitForTimeout(60); ok(await stato() === '{"O0001.nc":"tre","O0001 (1).nc":"due"}' && (await avviso()) === await T('Salvato in Download/CNC Toolbox/O0001.nc'), l + ', sostituisci: ' + await stato() + ' ' + await avviso());
    // condividere: chi riceve il file deve leggere il nome giusto
    const cond = async (t, tasto) => { await pg.evaluate(t => { App.condividiFile('O0001.nc', t); }, t); await pg.waitForTimeout(60); if (tasto) { await pg.click(tasto); await pg.waitForTimeout(60); } return pg.evaluate(() => window.__condivisi.splice(0).join()); };
    ok(await cond('tre') === 'O0001.nc' && await cond('quattro', '#file-sostituisci') === 'O0001.nc' && await cond('cinque', '.velo.dialogo .pul') === '' && await cond('sei', '#file-tieni') === 'O0001 (2).nc', l + ', condividere un file che c\'e gia: ' + await stato());
    // un messaggio lungo resta il tempo di leggerlo, uno breve no (spariva sempre dopo due secondi)
    if (l === 'it') { const resta = async t => { await pg.evaluate(t => App.avviso(t), t); await pg.waitForTimeout(2600); return pg.evaluate(() => document.querySelector('#toast').classList.contains('vedi')); }; ok(!(await resta('Fatto')) && await resta(INVIO.find(x => x[0] === 'spenta')[2]), 'messaggio lungo: sparisce prima di averlo letto'); }
    await ctx.close();
  }));
  await b.close(); server.close();
}
(async () => {
  await Promise.all([invio(), salvataggio()]);
  if (errori.length) { console.log('ERRORI: ' + errori.length); process.exit(1); }
  console.log('OK telefono: ' + FRASI.length + ' frasi in ' + ALTRE.length + ' lingue');
})().catch(e => { console.error(e); process.exit(1); });
