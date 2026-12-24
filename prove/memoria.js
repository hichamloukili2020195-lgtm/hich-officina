// Memoria del telefono rovinata a caso (copia di sicurezza danneggiata, versione vecchia, scrittura interrotta): l'app si apre lo stesso e
// nessuna schermata va in errore. node prove/memoria.js [seme] [secondi]
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const radice = path.join(__dirname, '..');
const tipi = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => {
  const f = path.join(radice, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(radice) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': tipi[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r);
});
const secondi = Number(process.argv[3]) || 40;
let seme = (Number(process.argv[2]) || 1) * 7919;
const caso = () => { seme |= 0; seme = seme + 0x6D2B79F5 | 0; let t = Math.imul(seme ^ seme >>> 15, 1 | seme); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const uno = l => l[Math.floor(caso() * l.length)];
/** Cambia n valori a caso, a qualunque profondita. */
function rovina(o, n) {
  const fatti = [];
  for (let i = 0; i < n; i++) {
    let q = o, nome = '';
    for (let g = 0; g < 8; g++) {
      const k = Object.keys(q); if (!k.length) break;
      const c = uno(k); nome += '.' + c;
      if (q[c] && typeof q[c] === 'object' && Object.keys(q[c]).length && caso() < 0.8) { q = q[c]; continue; }
      const v = uno([null, 0, -1, 1e9, '', 'abc', '<b>', [], {}, [null], true, undefined, ['x'], { a: 1 }]);
      if (v === undefined) { if (Array.isArray(q)) q.splice(Number(c), 1); else delete q[c]; } else q[c] = v;
      fatti.push(nome.slice(1) + '=' + JSON.stringify(v)); break;
    }
  }
  return fatti;
}
(async () => {
  await new Promise(ok => server.listen(0, ok));
  const url = 'http://127.0.0.1:' + server.address().port + '/app.html';
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 740 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const p = await c.newPage(), guasti = new Map(); let fatti = [], schermo = 'avvio', giro = 0;
  const segna = m => { const k = schermo + ' | ' + m.replace(/http:\S+\//g, '').slice(0, 240); if (!guasti.has(k)) guasti.set(k, fatti.join(' ; ').slice(0, 700)); };
  p.on('pageerror', e => segna('errore: ' + e.message + ' ' + String(e.stack || '').split('\n').slice(1, 3).join(' ')));
  p.on('console', m => { if (m.type() === 'error' && /Error/.test(m.text())) segna('schermata: ' + m.text().split('\n').slice(0, 3).join(' ')); });
  p.on('dialog', d => d.dismiss().catch(() => {}));
  await p.goto(url);
  // memoria piena: programmi, pezzi, utensili, lavori e i campi di tutte le schermate
  const buona = await p.evaluate(async () => {
    const O = App.O; App.mem.benvenuto = true;
    O.MODELLI_LAVORO.slice(0, 4).forEach((M, i) => {
      const P = O.proponiLavoro(Object.assign({ modo: M.modo, scelte: {} }, M.dati()), { mat: O.MATERIALI[4], tab: [], nmax: 3000 }), r = O.programmaLavoro(P, {}, { num: i + 1, nome: 'P' });
      App.mem.salvati.push({ id: 's' + i, nome: 'O000' + (i + 1), titolo: M.id, tipo: M.modo, data: '1/1/2026', righe: r.righe.slice(0, 40), iso: r.righe.slice(0, 40) });
      App.mem.pezzi.push({ id: 'p' + i, nome: 'Pezzo ' + i, modo: M.modo, programmi: ['s' + i], foto: [], misure: [{ nome: 'Ø', nominale: '30', toll: 'h6' }], controlli: [{ data: '2026-01-02', valori: [{ nome: 'Ø', misurato: 29.99, ok: true }] }] });
      App.mem.tabellaUt.push({ id: 'u' + i, t: i + 1, tipo: M.modo === 'tornio' ? 'inserto' : 'fresa', d: 10, z: 3, nome: 'ut' });
    });
    App.param.pezzo = 'p0'; const L = Object.keys(App.schermi);
    for (const s of L) { try { App.vai(s); } catch (e) { /* si prova sotto */ } await new Promise(k => setTimeout(k, 30)); }
    App.mem.lavoro = Object.assign(App.mem.lavoro || {}, O.MODELLI_LAVORO[0].dati());
    App.mem.materiali = O.MATERIALI.slice(0, 3).map(x => Object.assign({}, x));
    return JSON.parse(JSON.stringify(App.mem));
  });
  // una memoria buona, con i campi di tutte le schermate, passa senza perdere niente
  schermo = 'memoria buona';
  const perso = await p.evaluate(t => {
    const giu = (a, b, dove, L) => { if (a && typeof a === 'object') Object.keys(a).forEach(k => giu(a[k], b && b[k], dove + '.' + k, L)); else if (a !== b && !(a === null && b === undefined)) L.push(dove); return L; };
    const M = JSON.parse(t), piu = App.mem;   // anche gli esempi che le schermate si sono scritte da sole
    return giu(M, App.migra(JSON.parse(t)), '', []).concat(giu(JSON.parse(JSON.stringify(piu)), App.migra(JSON.parse(JSON.stringify(piu))), 'app', []));
  }, JSON.stringify(buona));
  if (perso.length) segna('perso: ' + perso.slice(0, 12).join(' '));
  const fine = Date.now() + secondi * 1000;
  while (Date.now() < fine) {
    giro++; schermo = 'avvio';
    const m = JSON.parse(JSON.stringify(buona)); fatti = rovina(m, 1 + Math.floor(caso() * 6));
    // si passa da un file qualunque dello stesso indirizzo: l'app, chiudendosi, salverebbe la sua memoria sopra quella rovinata
    await p.goto(url.replace('app.html', 'package.json')); await p.evaluate(t => { localStorage.clear(); localStorage.setItem('hich-officina-v2', t); }, JSON.stringify(m)); await p.goto(url);
    const L = await p.evaluate(() => (window.App ? Object.keys(App.schermi) : [])); if (!L.length) { segna('l\'app non parte'); continue; }
    for (const s of L) {
      schermo = s;
      // una schermata che non finisce mai e un guasto: prima la prova restava ferma e poi diceva OK
      const blocco = setTimeout(() => { console.log('GUASTO ' + s + ' | la schermata si blocca\n   dopo: ' + fatti.join(' ; ').slice(0, 700)); console.log('FALLITA memoria: blocco'); process.exit(1); }, 15000);
      await p.evaluate(s => { App.param.pezzo = (App.mem.pezzi[0] || {}).id; App.vai(s); return new Promise(k => setTimeout(k, 12)); }, s); clearTimeout(blocco);
    }
  }
  await b.close(); server.close();
  for (const [k, v] of guasti) console.log('GUASTO ' + k + '\n   dopo: ' + v);
  console.log((guasti.size ? 'FALLITA memoria: ' + guasti.size + ' guasti' : 'OK memoria') + ', ' + giro + ' memorie rovinate');
  process.exit(guasti.size ? 1 : 0);
})();
