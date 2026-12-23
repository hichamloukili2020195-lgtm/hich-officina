// Schermate per la scheda del negozio (1080x1920, con il titolo sopra il telefono) e immagine di presentazione (1024x500):
// italiano in docs/store, inglese in docs/store/en. Le due lingue si fanno insieme.
// Si lancia con: node tools/negozio.js   (serve il browser di prova di Playwright, gia installato)
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const radice = path.join(__dirname, '..'), uscita = process.argv[2] || path.join(radice, 'docs', 'store');
const tipi = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => {
  const f = path.join(radice, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  if (!f.startsWith(radice) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': tipi[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r);
});

const FRESA = ['%', 'O0101 (PIASTRA CON TASCA)', 'G21 G90 G17 G40 G49', 'T1 M6 (FRESA D10)', 'S3000 M3', 'G0 X20 Y20', 'G43 H1 Z5', 'G1 Z-3 F250',
  'G1 X60 F500', 'G1 Y40', 'G1 X20', 'G1 Y20', 'G1 X28 Y28', 'G1 X52', 'G1 Y32', 'G1 X28', 'G1 Y28', 'G0 Z2', 'G0 X20 Y20', 'G1 Z-6 F250',
  'G1 X60 F500', 'G1 Y40', 'G1 X20', 'G1 Y20', 'G1 X28 Y28', 'G1 X52', 'G1 Y32', 'G1 X28', 'G1 Y28', 'G0 Z50', 'M5',
  'T2 M6 (PUNTA D8.5)', 'S1200 M3', 'G43 H2 Z50', 'G98 G83 X8 Y8 Z-12 R2 Q4 F120', 'X72', 'Y52', 'X8', 'G80', 'G0 Z100', 'M5', 'M30', '%'].join('\n');
const ALBERO = ['%', 'O0102 (ALBERO)', 'G21 G18 G99', 'T0101', 'G50 S2500', 'G96 S200 M3', 'G0 X62 Z2', 'G1 Z0 F.2', 'G1 X-1',
  'G0 X56 Z2', 'G1 Z-45 F.25', 'G1 X60', 'G0 Z2', 'G0 X52', 'G1 Z-45', 'G1 X56', 'G0 Z2', 'G0 X48', 'G1 Z-30', 'G1 X52', 'G0 Z2', 'G0 X47', 'G1 Z-30', 'G1 X51', 'G0 Z2',
  'G0 X40 Z2', 'G1 X44 Z0 F.1', 'G1 X45 Z-.5', 'G1 Z-30', 'G1 X50', 'G1 Z-45', 'G1 X60', 'G0 X100 Z50', 'M30', '%'].join('\n');
const DIFETTI = ['%', 'O0103 (PIASTRA)', 'G21 G90 G17', '(PUNTA 8.5)', 'T1 M6', 'S1200 M3', 'G0 X10 Y10', 'G43 H1 Z50', 'G83 X10 Y10 Z-12 R2 Q4 F150', 'X40', 'G0 Z100', 'T2', 'G0 X0 Y0', 'M5', '%'].join('\n');

// titolo e sottotitolo di ogni schermata
const TITOLI = {
  it: { '1-home': ['Giri e avanzamenti in un attimo', '26 materiali, frese, punte, inserti'], '2-disegna-e-lavora': ['Dal disegno al programma', 'Fresa e tornio, in 4 passi'],
    '3-simulazione-3d-fresa': ['Vedi il pezzo prima di tagliare', 'Simulazione 3D con asportazione'], '4-simulazione-3d-tornio': ['Anche il tornio in 3D', 'Il truciolo via, passata per passata'],
    '5-controllo-correzioni': ['Trova gli errori prima della macchina', 'E li corregge con un tocco'], '6-spiegazione-programma': ['Ogni riga spiegata', 'Capisci qualsiasi programma ISO'],
    '7-cad-fresa': ['CAD con il dito', 'Disegni, tasche, fori e percorsi'], '8-filetti': ['Tutte le tabelle in tasca', 'Filetti, tolleranze, coni, durezze'], pres: ['Dal disegno al programma CNC,<br>con simulazione 3D.', 'Fresa e tornio · Senza account · Funziona senza rete'] },
  en: { '1-home': ['Speeds and feeds in a moment', '26 materials, end mills, drills, inserts'], '2-disegna-e-lavora': ['From drawing to program', 'Mill and lathe, in 4 steps'],
    '3-simulazione-3d-fresa': ['See the part before you cut', '3D simulation with material removal'], '4-simulazione-3d-tornio': ['The lathe in 3D too', 'Chips away, pass by pass'],
    '5-controllo-correzioni': ['Find errors before the machine does', 'And fix them with one tap'], '6-spiegazione-programma': ['Every line explained', 'Understand any G-code program'],
    '7-cad-fresa': ['CAD with your finger', 'Drawings, pockets, holes and toolpaths'], '8-filetti': ['All the tables in your pocket', 'Threads, tolerances, tapers, hardness'], pres: ['From drawing to CNC program,<br>with 3D simulation.', 'Mill and lathe · No account · Works offline'] }
};
const dati = f => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');

async function serie(b, url, lingua, dir) {
  const T = TITOLI[lingua], errori = [], scatti = [];
  fs.mkdirSync(dir, { recursive: true });
  const ctx = await b.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 2.4, isMobile: true, hasTouch: true, locale: lingua === 'it' ? 'it-IT' : 'en-US', serviceWorkers: 'block' });
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(8000);
  pg.on('pageerror', e => errori.push(lingua + ': ' + e.message));
  const vai = async h => { await pg.evaluate(x => { location.hash = x; }, h); await pg.waitForTimeout(300); await pg.evaluate(() => window.scrollTo(0, 0)); };
  const foto = async nome => { await pg.waitForTimeout(300); await pg.evaluate(() => document.querySelectorAll('.sim-hint,.avviso-box').forEach(e => { e.style.display = 'none'; })); scatti.push([nome, (await pg.screenshot()).toString('base64')]); };
  const su = async (sel, px) => { await pg.$eval(sel, e => e.scrollIntoView({ block: 'start' })); await pg.evaluate(p => window.scrollBy(0, -p), px || 80); };
  const controlla = async (testo, campi) => {
    await vai('apri');
    await pg.fill('#f-testo', testo);
    await pg.evaluate(() => { const d = document.querySelector('.carta-det'); if (d) d.open = true; });
    for (const id of ['glx', 'gly', 'glz', 'gtd', 'gtl', 'gts']) if (await pg.$('#f-' + id)) await pg.fill('#f-' + id, (campi || {})[id] || '');
    await pg.click('button.pul:has-text("' + (lingua === 'it' ? 'Controlla e simula' : 'Check and simulate') + '")'); await pg.waitForTimeout(400);
  };
  const simula = async () => { await pg.click('button.pul:text-is("' + (lingua === 'it' ? 'Simula' : 'Simulate') + '")'); await pg.waitForTimeout(500); await pg.click('.schede button[data-id="iso"]'); await pg.waitForTimeout(500); };
  const aMeta = async k => { await pg.$eval('#f-passo', (e, q) => { e.value = Math.round(e.max * q); e.dispatchEvent(new Event('input', { bubbles: true })); }, k); await pg.waitForTimeout(600); };

  await pg.goto(url); await pg.waitForTimeout(500);
  await pg.evaluate(() => { App.mem.benvenuto = true; App.salva(); }); await pg.reload(); await pg.waitForTimeout(600);

  await vai('home'); await pg.evaluate(() => window.scrollTo(0, 130)); await foto('1-home');

  // il lavoro guidato con un albero di esempio (due prese, filetto, tolleranza)
  await pg.evaluate(() => { const L = App.sezione('lavoro'); L.modo = 'tornio'; L.usato = true; L.passo = 1; L.aperta = 0;
    L.tornio = { grezzo: { dg: 45, lg: 110 }, smussoTesta: 'C1', troncatura: true, scelte: {}, tratti: [{ tipo: 'cil', d: 20, l: 20, fil: 2.5, filNome: 'M20x2,5', filFam: 'M', gola: 5, spigolo: 'C1' }, { tipo: 'cil', d: 30, l: 25, toll: 'h6', spigolo: 'C0.5' }, { tipo: 'cil', d: 40, l: 20 }], fase2: { on: true, lTot: 85, smussoTesta: 'C0.5', tratti: [{ tipo: 'cil', d: 25, l: 20, toll: 'k6' }] } }; App.salva(); });
  await vai('lavoro'); await foto('2-disegna-e-lavora');

  await controlla(FRESA, { glx: '80', gly: '60', glz: '15' }); await simula(); await aMeta(0.93); await foto('3-simulazione-3d-fresa');
  await controlla(ALBERO, { gtd: '60', gtl: '70', gts: '1' }); await simula(); await aMeta(1);

  await foto('4-simulazione-3d-tornio');

  await controlla(DIFETTI, {}); await su('.controllo-esito'); await foto('5-controllo-correzioni');
  await controlla(ALBERO, { gtd: '60', gtl: '70', gts: '1' });
  await pg.evaluate(() => { document.querySelectorAll('.spiega-blocco').forEach((d, i) => { d.open = i === 1; }); }); await pg.waitForTimeout(150);
  await su('.spiega-blocco[open]'); await foto('6-spiegazione-programma');

  await vai('cad');
  await pg.evaluate(() => { const c = App.cadStato; c.S.entita = [
    { id: 1, tipo: 'rett', x0: 0, y0: 0, x1: 80, y1: 50, r: 5, lav: [{ op: 'contorno', prof: 12, lato: 'esterno' }] },
    { id: 2, tipo: 'cerchio', cx: 12, cy: 12, r: 4.25, lav: [{ op: 'foro', passante: true }] }, { id: 3, tipo: 'cerchio', cx: 68, cy: 12, r: 4.25, lav: [{ op: 'foro', passante: true }] },
    { id: 4, tipo: 'cerchio', cx: 12, cy: 38, r: 4.25, lav: [{ op: 'foro', passante: true }] }, { id: 5, tipo: 'cerchio', cx: 68, cy: 38, r: 4.25, lav: [{ op: 'foro', passante: true }] },
    { id: 6, tipo: 'rett', x0: 24, y0: 13, x1: 56, y1: 37, r: 6, lav: [{ op: 'tasca', prof: 5 }] }]; c.S.prossimo = 7; c.S.fz = '15'; c.aggiorna(); });
  await pg.click('#cad-percorso'); await pg.waitForTimeout(200); await pg.evaluate(() => window.scrollTo(0, 0)); await foto('7-cad-fresa');

  await vai('tabelle'); await pg.click('#schermo .chips.fam .chip[data-id="g"]'); await foto('8-filetti');
  await ctx.close();

  // ----- le immagini finali: titolo sopra, telefono sotto -----
  const p2 = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  for (const [nome, png] of scatti) {
    const [t, s] = T[nome];
    await p2.setContent(`<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;width:1080px;height:1920px;overflow:hidden;font-family:Inter,Roboto,"DejaVu Sans",Arial,sans-serif;text-align:center;background:radial-gradient(ellipse at 50% 18%,#1f55c4 0%,#10275a 46%,#070f22 100%)}
    h1{margin:92px 60px 0;font-size:68px;line-height:1.1;letter-spacing:-1.5px;color:#fff;text-wrap:balance}p{margin:24px 60px 0;font-size:36px;color:#bcd0f5}
    .z{position:absolute;left:0;right:0;top:0;height:378px;display:flex;flex-direction:column;justify-content:center}.z h1{margin-top:20px}
    .tel{position:absolute;left:123px;top:388px;width:834px;height:1600px;border-radius:64px;border:15px solid #05090f;outline:3px solid #35507f;overflow:hidden;background:#000;box-shadow:0 40px 90px rgba(0,0,0,.6)}.tel img{width:100%;display:block}</style>
    <div class="z"><h1>${t}</h1><p>${s}</p></div><div class="tel"><img src="data:image/png;base64,${png}"></div>`);
    await p2.waitForTimeout(120);
    await p2.screenshot({ path: path.join(dir, nome + '.png') });
  }
  // ----- immagine di presentazione 1024x500 -----
  const scatto = n => 'data:image/png;base64,' + scatti.find(x => x[0] === n)[1];
  await p2.setViewportSize({ width: 1024, height: 500 });
  await p2.setContent(`<!doctype html><meta charset="utf-8"><style>
  *{box-sizing:border-box}body{margin:0;width:1024px;height:500px;overflow:hidden;font-family:Inter,Roboto,Arial,sans-serif;color:#e8eef8;background:radial-gradient(ellipse at 80% 40%,#1c4aa8 0%,#0f2554 45%,#08122a 100%);position:relative}
  .t{position:absolute;left:56px;top:70px;width:500px}.t img{width:96px;height:96px;border-radius:22px;display:block}
  h1{font-size:62px;margin:34px 0 8px;letter-spacing:-1px;color:#fff}.s{font-size:27px;line-height:1.3;color:#b9cdf0}.p{margin-top:26px;font-size:17px;color:#8fb0e6}
  .tel{position:absolute;width:240px;height:470px;border-radius:30px;border:7px solid #0a1020;overflow:hidden;background:#000;box-shadow:0 18px 40px rgba(0,0,0,.5)}
  .tel img{width:100%;height:100%;object-fit:cover;object-position:top;display:block}
  .a{left:560px;top:36px;transform:rotate(-4deg)}.c{left:796px;top:84px;transform:rotate(4deg)}</style>
  <div class="t"><img src="${dati(path.join(radice, 'icone', 'icona-192.png'))}"><h1>Hich-Officina</h1><div class="s">${T.pres[0]}</div><div class="p">${T.pres[1]}</div></div>
  <div class="tel a"><img src="${scatto('3-simulazione-3d-fresa')}"></div><div class="tel c"><img src="${scatto('4-simulazione-3d-tornio')}"></div>`);
  await p2.waitForTimeout(300);
  await p2.screenshot({ path: path.join(dir, 'presentazione-1024x500.png') });
  await p2.close(); console.log('fatto ' + lingua + ': ' + (scatti.length + 1) + ' immagini');
  return errori;
}

(async () => {
  await new Promise(ok => server.listen(0, ok));
  const url = 'http://127.0.0.1:' + server.address().port + '/app.html';
  const b = await chromium.launch();
  const errori = (await Promise.all([serie(b, url, 'it', uscita), serie(b, url, 'en', path.join(uscita, 'en'))])).flat();
  await b.close(); server.close();
  if (errori.length) { console.error('ERRORI:\n' + errori.join('\n')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
