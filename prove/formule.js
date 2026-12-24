// "Come si calcola": ogni formula mostrata, rifatta coi numeri scritti sullo schermo, deve dare il risultato della calcolatrice.
// node prove/formule.js [quanti] [seme]
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const radice = path.join(__dirname, '..'), quanti = Number(process.argv[2]) || 60, seme = Number(process.argv[3]) || 1;
const tipi = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => {
  const f = path.join(radice, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(radice) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': tipi[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r);
});
/** Calcolatrice a parte: legge la riga scritta sullo schermo (virgola, ·, √, ², π, gradi), senza usare il codice dell'app. */
function rifai(t) {
  const js = t.replace(/(\d),(\d)/g, '$1.$2').replace(/π/g, 'Math.PI').replace(/·/g, '*').replace(/²/g, '**2').replace(/³/g, '**3').replace(/⁴/g, '**4').replace(/√/g, 'Math.sqrt')
    .replace(/\b(asin|acos|atan)\(/g, 'G$1(').replace(/(^|[^a-zA-Z.])(sin|cos|tan)\(/g, '$1R$2(');
  if (/[^-+*/()\d.\sA-Za-z]/.test(js)) throw new Error('segno sconosciuto: ' + t);
  const r = Math.PI / 180;
  return Function('Rsin', 'Rcos', 'Rtan', 'Gasin', 'Gacos', 'Gatan', '"use strict";return (' + js + ')')(x => Math.sin(x * r), x => Math.cos(x * r), x => Math.tan(x * r), x => Math.asin(x) / r, x => Math.acos(x) / r, x => Math.atan(x) / r);
}
(async () => {
  await new Promise(ok => server.listen(0, ok));
  const b = await chromium.launch(), errori = [];
  const pg = await (await b.newContext({ viewport: { width: 360, height: 800 }, locale: 'it-IT' })).newPage();
  pg.on('pageerror', e => errori.push('pagina: ' + e.message));
  await pg.goto('http://127.0.0.1:' + server.address().port + '/app.html'); await pg.waitForTimeout(300);
  const casi = await pg.evaluate(([quanti, seme]) => {
    let s = seme; const caso = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }, out = [], O = App.O;
    App.CALC.filter(c => O.CON_FORMULE.includes(c.id) && c.calc).forEach(c => {
      for (let k = 0; k < quanti; k++) {
        const g = {};
        c.campi.forEach(q => {
          const S = q.tipo === 'scelta' && (typeof q.scelte === 'function' ? q.scelte() : q.scelte);
          if (S) { g[q.id] = k && S.length ? String(S[Math.floor(caso() * S.length)][0]) : String(q.v !== undefined ? q.v : S[0][0]); return; }
          if (q.tipo) { g[q.id] = q.v; return; }
          let v = q.v; if (k && caso() < 0.15 && q.sub) v = ''; else if (k) { const base = Number(v) || 5, x = base * (0.4 + 1.6 * caso()); v = Number.isInteger(base) && base > 1 && /^(n|z|z2|N)$/.test(q.id) ? Math.round(x) : Math.round(x * 1000) / 1000; }
          g[q.id] = String(v).replace('.', ',');
        });
        const n = App.numeri(g); let r = null; r = c.calc(n, g); if (!r || r.errore) continue;
        const cs = O.comeSiCalcola(c.id, c.campi, n, g, { nmaxTornio: App.imp().nmaxTornio, nmaxFresa: App.imp().nmaxFresa }, App.fmt);
        out.push({ id: c.id, k, g, ris: [r.gauge].concat(r.ris || []).filter(Boolean).map(x => [x[0], String(x[1])]), cs, fr: cs && cs.righe.map(q => App.fmt(q.valore, q.dec)) });
      }
    });
    return out;
  }, [quanti, seme]);
  let conti = 0, uguali = 0; const visti = {};
  casi.forEach(c => {
    visti[c.id] = visti[c.id] || { n: 0, senza: 0, detti: new Set() }; const V = visti[c.id]; V.n++;
    if (!c.cs) { V.senza++; return; }
    const dove = c.id + ' ' + JSON.stringify(c.g) + ' ';
    c.cs.righe.forEach((q, i) => {
      conti++; let y; try { y = rifai(q.numeri); } catch (e) { errori.push(dove + q.numeri + ': ' + e.message); return; }
      const tol = 0.6 * Math.pow(10, -q.dec) + Math.abs(q.valore) * 2e-3; if (!(Math.abs(y - q.valore) <= tol)) errori.push(dove + q.nome + ': ' + q.numeri + ' fa ' + y + ', scritto ' + c.fr[i]);
      // lo stesso nome tra i risultati (o l'inizio: "Altezza della punta 118°"): stesso numero
      const R = c.ris.find(x => x[0] === q.nome) || c.ris.find(x => x[0].startsWith(q.nome + ' ')); if (!R) return;
      V.detti.add(q.nome); const a = Number(String(R[1]).replace(/^(1:|x )/, '').replace(',', '.')), d = (String(R[1]).split(',')[1] || '').length, lim = 0.51 * Math.pow(10, -Math.min(d, q.dec)) + Math.pow(10, -9);
      uguali++; if (!(Math.abs(a - q.valore) <= lim + 1e-6 * Math.abs(a))) errori.push(dove + q.nome + ': la formula dice ' + c.fr[i] + ', la calcolatrice ' + R[1]);
    });
    if (c.cs.simboli.some(s => !s[1])) errori.push(dove + 'simbolo senza nome: ' + JSON.stringify(c.cs.simboli));
  });
  for (const id in visti) if (visti[id].n < quanti * 0.2 || visti[id].senza > visti[id].n * 0.3 || !visti[id].detti.size && !['pollici', 'filetto'].includes(id)) errori.push(id + ': troppo pochi confronti ' + JSON.stringify([visti[id].n, visti[id].senza, [...visti[id].detti]]));
  if (process.env.VEDI) Object.keys(visti).forEach(id => console.log(id, visti[id].n, visti[id].senza, [...visti[id].detti].join(' | ')));
  // sullo schermo: si apre, resta aperto mentre si cambia un numero, e in inglese i nomi sono tradotti e le formule no
  await pg.evaluate(() => { App.mem.calc = 'fresa'; App.vai('calcoli'); }); await pg.waitForTimeout(200);
  await pg.click('.conto summary'); await pg.waitForTimeout(80); await pg.fill('#f-d', '20'); await pg.waitForTimeout(150);
  const st = await pg.evaluate(() => { const c = document.querySelector('.conto'); return { a: c && c.open, t: c && c.textContent, l: document.documentElement.scrollWidth }; });
  if (!st.a || !/1000 · Vc \/ \(π · D\)/.test(st.t) || !/1000 · 180 \/ \(π · 20\)/.test(st.t)) errori.push('schermo: ' + JSON.stringify(st)); if (st.l > 361) errori.push('la pagina scorre di lato: ' + st.l);
  await b.close(); server.close();
  if (errori.length) { console.error('FALLITA formule (' + errori.length + ')\n' + errori.slice(0, 25).join('\n')); process.exit(1); }
  console.log('OK formule: ' + conti + ' conti rifatti, ' + uguali + ' confrontati con la calcolatrice');
})().catch(e => { console.error(e); process.exit(1); });
