// Lingua scelta, poi telefono senza rete, poi versione nuova del sito: la lingua deve restare. node prove/senza_rete.js
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
let chromium; try { chromium = require('playwright').chromium; } catch (e) { console.log('SALTATA senza rete: manca il browser di prova'); process.exit(0); }
const R = path.join(__dirname, '..'), TIPI = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/json' };
let nuova = null;
const s = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(R, u);
  if (!f.startsWith(R) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  let b = fs.readFileSync(f);
  if (u === '/sw.js' && nuova) b = Buffer.from(b.toString().replace(/hich-officina-[\d.]+/, 'hich-officina-' + nuova));
  r.writeHead(200, { 'content-type': TIPI[path.extname(f)] || 'text/plain', 'cache-control': 'no-store' }); r.end(b);
});
s.listen(0, async () => {
  let rotte = 0; const ok = (c, t) => { if (!c) { rotte++; console.log('FALLITA: ' + t); } };
  const b = await chromium.launch(); const c = await b.newContext(), p = await c.newPage(); p.on('pageerror', e => ok(false, 'errore nella pagina: ' + e.message));
  const testo = () => p.evaluate(() => document.querySelector('#schermo').innerText);
  const lingue = () => p.evaluate(async () => { const o = {}; for (const n of await caches.keys()) o[n] = (await (await caches.open(n)).keys()).map(r => r.url.split('/').pop()).filter(x => /^lingua_(chiavi|ja|de)\.js/.test(x)).sort().join(' '); return o; });
  const aspetta = async (f, t) => { for (let i = 0; i < 60; i++) { try { if (await f()) return; } catch (e) { /* la pagina si sta ricaricando */ } await p.waitForTimeout(150); } ok(false, t); };
  try {
    await p.goto('http://localhost:' + s.address().port + '/app.html');
    await aspetta(async () => (await p.evaluate(() => !!navigator.serviceWorker.controller)), 'il funzionamento senza rete non parte');
    ok(!Object.values(await lingue()).join(''), 'i dizionari non usati non si scaricano');
    await p.evaluate(() => { App.mem.imp = Object.assign(App.mem.imp || {}, { lingua: 'ja' }); App.salva(); }); await p.waitForTimeout(400); await p.reload();
    await aspetta(async () => /[ぁ-ん]/.test(await testo()), 'giapponese in linea');
    await aspetta(async () => Object.values(await lingue()).some(x => x === 'lingua_chiavi.js lingua_ja.js'), 'il dizionario usato resta nel telefono');
    await c.setOffline(true); await p.reload(); await aspetta(async () => /[ぁ-ん]/.test(await testo()), 'giapponese senza rete');
    await c.setOffline(false); nuova = '999.0.0'; await p.reload(); await p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); }).catch(() => { });
    await aspetta(async () => { const l = await lingue(); return Object.keys(l).length === 1 && l['hich-officina-999.0.0'] === 'lingua_chiavi.js lingua_ja.js'; }, 'dopo l\'aggiornamento il dizionario c\'e ancora');
    await c.setOffline(true); await p.reload(); await aspetta(async () => /[ぁ-ん]/.test(await testo()), 'giapponese senza rete dopo l\'aggiornamento');
  } catch (e) { ok(false, e.message); }
  await b.close(); s.close(); console.log(rotte ? 'FALLITA senza rete' : 'OK senza rete'); process.exit(rotte ? 1 : 0);
});
