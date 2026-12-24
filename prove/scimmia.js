// Prova a caso dell'interfaccia: tocca pulsanti e scrive valori (anche sbagliati) in tutte le schermate, sempre negli stessi modi (seme fisso).
// Nessun errore in pagina, niente NaN o undefined a schermo, niente schermate che scorrono in orizzontale. node prove/scimmia.js [seme] [secondi]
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
const seme0 = Number(process.argv[2]) || 1, secondi = Number(process.argv[3]) || 45;
let seme = seme0 * 7919;
const caso = () => { seme |= 0; seme = seme + 0x6D2B79F5 | 0; let t = Math.imul(seme ^ seme >>> 15, 1 | seme); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const uno = l => l[Math.floor(caso() * l.length)];
const VALORI = ['', '0', '1', '2,5', '10', '12.7', '30', '50', '80', '100', '-5', '1000', 'abc', '3,14,2', 'H7', 'M10', '0,001', '99999', 'è°Ø', '<b>x</b>'];
(async () => {
  await new Promise(ok => server.listen(0, ok));
  const url = 'http://127.0.0.1:' + server.address().port + '/app.html';
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: uno([320, 360, 390]), height: 740 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const p = await c.newPage(), guasti = new Map(); let storia = [], schermo = '';
  const segna = m => { const k = schermo + ' | ' + m.slice(0, 260); if (!guasti.has(k)) guasti.set(k, storia.slice(-6).join(' > ')); };
  p.on('pageerror', e => segna('errore: ' + e.message + ' ' + String(e.stack || '').split('\n')[1]));
  p.on('dialog', d => d.dismiss().catch(() => {}));
  p.on('filechooser', () => {});
  await p.addInitScript(() => { window.open = () => null; window.print = () => {}; });
  await p.goto(url);
  // punto di partenza: qualche dato vero, cosi si provano anche le schermate con dei dati dentro
  const semina = () => p.evaluate(() => {
    const O = App.O; App.mem.benvenuto = true;
    if (!(App.mem.salvati || []).length) O.MODELLI_LAVORO.slice(0, 6).forEach((M, i) => {
      const P = O.proponiLavoro(Object.assign({ modo: M.modo, scelte: {} }, M.dati()), { mat: O.MATERIALI[4], tab: [], nmax: 3000 }), r = O.programmaLavoro(P, {}, { num: i + 1, nome: 'P' });
      App.mem.salvati.push({ id: 's' + i, nome: 'O000' + (i + 1), titolo: M.id, tipo: M.modo, data: '1/1/2026', righe: r.righe, iso: r.righe.slice() });
      App.mem.pezzi.push({ id: 'p' + i, nome: 'Pezzo ' + i, modo: M.modo, programmi: ['s' + i], foto: [], misure: [{ nome: 'Ø', nominale: '30', toll: 'h6' }, { nome: 'L', nominale: '20,5', toll: '±0,1' }], controlli: [] });
      App.param.listato = { righe: r.righe, iso: r.righe.slice(), nome: 'O0001', tipo: M.modo, avvisi: [] }; App.param.sim = { testo: r.righe.join('\n'), modo: M.modo, nome: 'O0001' };
    });
    App.param.pezzo = 'p0'; App.salva();
    return Object.keys(App.schermi);
  });
  const schermi = await semina(), fine = Date.now() + secondi * 1000;
  let mosse = 0, k = seme0 * 13;
  while (Date.now() < fine) {
    schermo = schermi[k++ % schermi.length]; storia = [];
    if (k % 25 === 0) { await p.goto(url); }
    // un tocco puo ricaricare la pagina (cambio lingua, copia ripristinata): si aspetta che l'app sia pronta; se non torna e' un guasto
    if (!(await p.waitForFunction(() => window.App && document.querySelector('#schermo') && document.readyState === 'complete', null, { timeout: 8000 }).then(() => 1, () => 0))) { segna('l\'app non torna: ' + p.url()); await p.goto(url); }
    // la ricarica del cambio lingua parte 120 ms dopo il tocco: se cade proprio qui si aspetta la pagina nuova e si riprova, una volta sola
    const vai = async () => { await semina(); await p.evaluate(h => { location.hash = h; }, schermo); };
    await vai().catch(async e => { if (!/context was destroyed/.test(e.message)) throw e; await p.waitForFunction(() => window.App && document.querySelector('#schermo') && document.readyState === 'complete', null, { timeout: 8000 }); await vai(); }); await p.waitForTimeout(60);
    for (let i = 0, n = 6 + Math.floor(caso() * 14); i < n && Date.now() < fine; i++) {
      const r = [caso(), caso(), caso()], v = uno(VALORI), t0 = Date.now();
      const fatto = await p.evaluate(([r, v]) => {
        const vis = e => { const q = e.getBoundingClientRect(); return q.width > 2 && q.height > 2 && !e.disabled && !e.closest('[hidden]'); };
        const sopra = document.querySelector('.velo, .cerca-globale') || document.querySelector('#schermo') || document.body;
        if (r[0] < 0.45) {
          const L = [...sopra.querySelectorAll('input:not([type=file]):not([type=checkbox]):not([type=range]), textarea, select')].filter(vis); if (!L.length) return 'niente campi';
          const e = L[Math.floor(r[1] * L.length)];
          if (e.tagName === 'SELECT') { if (!e.options.length) return ''; e.selectedIndex = Math.floor(r[2] * e.options.length); e.dispatchEvent(new Event('change', { bubbles: true })); return e.id + '=' + e.value; }
          e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return (e.id || e.className) + '="' + v + '"';
        }
        if (r[0] < 0.52) {
          const L = [...sopra.querySelectorAll('canvas, svg.disegno, svg')].filter(e => vis(e) && e.getBoundingClientRect().width > 200); if (!L.length) return '';
          const e = L[0], q = e.getBoundingClientRect(), x = q.left + r[1] * q.width, y = q.top + r[2] * q.height, o = { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: 'touch', isPrimary: true, button: 0, buttons: 1 };
          e.dispatchEvent(new PointerEvent('pointerdown', o)); e.dispatchEvent(new PointerEvent('pointermove', Object.assign({}, o, { clientX: x + 30, clientY: y + 12 }))); window.dispatchEvent(new PointerEvent('pointerup', Object.assign({}, o, { buttons: 0, clientX: x + 30, clientY: y + 12 }))); e.dispatchEvent(new PointerEvent('pointerup', Object.assign({}, o, { buttons: 0, clientX: x + 30, clientY: y + 12 })));
          return 'tocco ' + Math.round(x) + ',' + Math.round(y);
        }
        const L = [...sopra.querySelectorAll('button, summary, input[type=checkbox], [role=button]')].filter(vis); if (!L.length) return '';
        const e = L[Math.floor(r[1] * L.length)], t = (e.getAttribute('aria-label') || e.textContent || e.id).trim().slice(0, 40);
        e.click(); return '[' + t + ']';
      }, [r, v]).catch(e => 'pagina: ' + e.message.slice(0, 80));
      storia.push(fatto); mosse++;
      if (Date.now() - t0 > 2500) segna('lento: ' + Math.round((Date.now() - t0) / 1000) + ' s dopo ' + fatto);
      if (i % 3 === 2) await p.waitForTimeout(25);
      const m = await p.evaluate(() => {
        const s = document.querySelector('#schermo'); if (!s) return [];
        const out = [], t = s.innerText || ''; const x = /[^\n]*(\bNaN\b|\bundefined\b|\[object |\bInfinity\b)[^\n]*/.exec(t); if (x) out.push('testo: ' + x[0]);
        const e = s.querySelector('.errore'); if (e && /Errore in questa/.test(e.textContent)) out.push('schermata: ' + e.textContent);
        if (document.documentElement.scrollWidth > innerWidth + 2) out.push('scorre in orizzontale (' + location.hash + ')');
        if (s.querySelector('b b[data-x]')) out.push('html');
        return out;
      }).catch(() => []);
      m.forEach(segna);
    }
  }
  await b.close(); server.close();
  [...guasti].forEach(([g, s]) => console.error('GUASTO ' + g + '\n     ' + s));
  console.log((guasti.size ? 'SCIMMIA: ' + guasti.size + ' guasti' : 'OK scimmia') + ', ' + mosse + ' mosse'); if (guasti.size) process.exitCode = 1;
})().catch(e => { console.error(e); process.exit(1); });
