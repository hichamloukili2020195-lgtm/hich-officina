// Valori estremi in ogni campo di ogni schermata (dita grasse, virgola dimenticata, incolla sbagliato): l'app non si blocca, non da errori,
// non mostra NaN o undefined e non scorre in orizzontale. node prove/estremi.js [parte] [parti]   senza parte: tutte insieme, in 4 processi
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const radice = path.join(__dirname, '..');
const parte = Number(process.argv[2]) || 0, parti = Number(process.argv[3]) || 4, SOLO = process.argv[4] || '';
if (!parte) {
  let esito = 0, vive = 4;
  for (let i = 1; i <= 4; i++) { let o = ''; const c = spawn(process.execPath, [__filename, String(i), '4'], { env: process.env }); c.stdout.on('data', d => { process.stdout.write(d); }); c.stderr.on('data', d => { o += d; }); c.on('close', k => { console.log(o.trim()); if (k) esito = 1; if (!--vive) { console.log(esito ? 'FALLITA estremi' : 'OK estremi, 4 parti'); process.exit(esito); } }); }
} else {
  const { chromium } = require('playwright');
  const tipi = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
  const server = http.createServer((q, r) => { const f = path.join(radice, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(radice) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': tipi[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r); });
  const VALORI = process.env.ESTREMI_TUTTI ? ['0', '-1', '1e9', '999999999', '0,0000001', '1e400', '12345678901234567890', '-99999', 'abc', '1/0'] : ['1e9', '0'];   // tutti i valori: ESTREMI_TUTTI=1 (un quarto d'ora)
  (async () => {
    await new Promise(ok => server.listen(0, ok));
    const url = 'http://127.0.0.1:' + server.address().port + '/app.html', b = await chromium.launch();
    const guasti = new Map(); let p, c, dove = ''; const segna = m => { const k = dove.split(' = ')[0].replace(/ scheda \d+/, '') + ' | ' + String(m).slice(0, 220); if (!guasti.has(k)) { guasti.set(k, dove); console.log('GUASTO ' + k + '\n     ' + dove); } };
    const nuova = async () => {
      if (c) await Promise.race([c.close().catch(() => {}), new Promise(k => setTimeout(k, 3000))]);
      c = await b.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, serviceWorkers: 'block', locale: 'it-IT' }); p = await c.newPage(); p.setDefaultTimeout(8000);
      p.on('pageerror', e => segna('errore: ' + e.message + ' ' + String(e.stack || '').split('\n')[1])); p.on('dialog', d => d.dismiss().catch(() => {})); p.on('filechooser', () => {});
      p.on('console', m => { if (m.type() === 'error' && /Error/.test(m.text())) segna('schermata: ' + m.text().split('\n')[0]); });
      await p.addInitScript(() => { window.open = () => null; window.print = () => {}; }); await p.goto(url);
      return p.evaluate(() => {
        const O = App.O; App.mem.benvenuto = true;
        O.MODELLI_LAVORO.slice(0, 4).forEach((M, i) => {
          const P = O.proponiLavoro(Object.assign({ modo: M.modo, scelte: {} }, M.dati()), { mat: O.MATERIALI[4], tab: [], nmax: 3000 }), r = O.programmaLavoro(P, {}, { num: i + 1, nome: 'P' });
          App.mem.salvati.push({ id: 's' + i, nome: 'O000' + (i + 1), titolo: M.id, tipo: M.modo, data: '1/1/2026', righe: r.righe, iso: r.righe.slice() });
          App.mem.pezzi.push({ id: 'p' + i, nome: 'Pezzo ' + i, modo: M.modo, programmi: ['s' + i], foto: [], misure: [{ nome: 'Ø', nominale: '30', toll: 'h6' }], controlli: [] });
          App.param.listato = { righe: r.righe, iso: r.righe.slice(), nome: 'O0001', tipo: M.modo, avvisi: [] }; App.param.sim = { testo: r.righe.join('\n'), modo: M.modo, nome: 'O0001' };
        });
        App.param.pezzo = 'p0'; App.salva(); window.__base = JSON.stringify(App.mem); window.__param = JSON.stringify({ listato: App.param.listato, sim: App.param.sim, pezzo: 'p0' }); return Object.keys(App.schermi);
      });
    };
    // con un limite di tempo: una pagina ferma non risponde piu, si butta e si riparte
    const entro = (f, ms) => Promise.race([f, new Promise(k => setTimeout(() => k('__fermo'), ms))]);
    const schermi = await nuova(); let prove = 0;
    // le schermate con piu schede: si provano tutte
    const mie = schermi.filter((s, i) => (SOLO ? s === SOLO : i % parti === parte - 1));
    for (const s of mie) {
      const apri = tab => p.evaluate(([s, tab]) => { App.mem = Object.assign(App.mem, JSON.parse(window.__base)); Object.assign(App.param, JSON.parse(window.__param)); if (location.hash === '#' + s) App.vai('home'); App.vai(s); return new Promise(k => setTimeout(() => {
        const T = [...document.querySelectorAll('#schermo .schede button, #schermo .chips .chip')].filter(e => e.offsetWidth); if (tab > 0 && T[tab - 1]) T[tab - 1].click();
        setTimeout(() => k({ schede: T.length, campi: [...document.querySelectorAll('#schermo input:not([type=file]):not([type=checkbox]):not([type=range]):not([type=search]):not([type=date]):not([type=color])')].filter(e => e.offsetWidth).length }), 60); }, 60)); }, [s, tab]);
      let info = await entro(apri(0), 9000); dove = s; if (info === '__fermo') { segna('non si apre'); await nuova(); continue; }
      for (let tab = 0, nT = Math.min(info.schede, 40); tab <= nT; tab++) {
        dove = s + ' scheda ' + tab; info = await entro(apri(tab), 9000).catch(e => { segna(e.message); return '__fermo'; }); if (info === '__fermo') { segna('scheda ferma'); await nuova(); continue; }
        for (let i = 0; i <= info.campi; i++) {   // i = campi: tutti i campi insieme
          for (const v of VALORI) {
            if (i === info.campi && info.campi < 2) break;
            prove++; const t0 = Date.now();
            const f = p.evaluate(([i, v, tutti]) => {
              const L = () => [...document.querySelectorAll('#schermo input:not([type=file]):not([type=checkbox]):not([type=range]):not([type=search]):not([type=date]):not([type=color])')].filter(e => e.offsetWidth);
              const metti = (e, v) => { if (!e || !e.isConnected) return ''; e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return e.id || e.className; };
              const prima = L(), vecchi = prima.map(e => e.value); let nome = '';
              if (tutti) prima.forEach((e, k) => metti(L()[k], v)); else nome = metti(prima[i], v);
              // anche il tasto principale della schermata (calcola, crea il programma, simula)
              const B = [...document.querySelectorAll('#schermo button.pul:not(.sec):not(.peric)')].filter(e => e.offsetWidth && !e.disabled && !/copia|condividi|foto|pdf|stampa|salva|elimina|svuota/i.test(e.textContent)), qui = location.hash; if (B[0]) B[0].click();
              return new Promise(k => setTimeout(() => {
                const s = document.querySelector('#schermo'), out = [], t = (s.innerText || '').split(v).join('…'), x = /[^\n]*(\bNaN\b|\bundefined\b|\[object |\bInfinity\b|∞|\de[+-]?\d\d)[^\n]*/.exec(t); if (x) out.push('testo: ' + x[0].slice(0, 120));
                const e = s.querySelector('.errore'); if (e && /Errore in questa/.test(e.textContent)) out.push('schermata: ' + e.textContent.slice(0, 160));
                if (document.documentElement.scrollWidth > innerWidth + 2) { const g = [...s.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > innerWidth + 2).pop(); out.push('scorre in orizzontale: ' + (g ? g.tagName + '.' + g.className + ' ' + g.textContent.slice(0, 40) : '')); }
                const cambiata = location.hash !== qui; if (!cambiata) { const N = L(); vecchi.forEach((w, k) => { if ((tutti || k === i) && N[k]) metti(N[k], w); }); }
                document.querySelectorAll('.velo').forEach(e => e.remove());
                k({ nome, out, cambiata, campi: L().length });
              }, 25));
            }, [i, v, i === info.campi]).catch(e => ({ nome: '?', out: ['pagina: ' + e.message.slice(0, 120)], cambiata: true }));
            const r = await entro(f, 9000);
            if (r === '__fermo') { dove = s + ' scheda ' + tab + ' campo ' + i + ' = ' + v; segna('SI BLOCCA'); await nuova(); await entro(apri(tab), 9000); continue; }
            dove = s + ' scheda ' + tab + ' ' + (r.nome || 'tutti i campi') + ' = ' + v; if (Date.now() - t0 > 2500) segna('lento ' + (Date.now() - t0) + ' ms'); r.out.forEach(segna);
            if (r.cambiata || r.campi !== info.campi) { const a = await entro(apri(tab), 9000).catch(() => '__fermo'); if (a === '__fermo') { segna('non torna'); await nuova(); await entro(apri(tab), 9000); } }
          }
        }
      }
    }
    await Promise.race([b.close(), new Promise(k => setTimeout(k, 3000))]); server.close();
    console.log('parte ' + parte + ': ' + mie.length + ' schermate, ' + prove + ' prove, ' + guasti.size + ' guasti'); process.exit(guasti.size ? 1 : 0);
  })().catch(e => { console.error(e); process.exit(1); });
}
