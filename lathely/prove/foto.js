// Foto delle schermate, per guardarle: node prove/foto.js cartella [tema] [larghezza] [altezza] [solo]
'use strict';
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const [dir, tema, w, hh, solo] = process.argv.slice(2), b = await chromium.launch(), p = await b.newPage({ viewport: { width: +w || 390, height: +hh || 844 } }), err = []; p.on('pageerror', e => err.push(e.message)); p.on('console', m => m.type() === 'error' && err.push(m.text()));
  await p.goto('file://' + path.join(__dirname, '../app/index.html')); await p.evaluate(t => { L.mem.prefs.tema = t; L.mem.xp = 190; for (const l of L.LEZIONI.slice(0, 8)) L.mem.fatte[l.id] = { voto: 100 }; L.mem.sfide.s1 = { righe: 14 }; L.tema(); L.rifai(); }, tema || 'chiaro');
  const v = (solo || 'impara,lezione/l2,lezione/l10,sfide,caccia/c1,editor,editor/s9,macchina,macchina/azzera,disegna,strumenti,strumenti/giri,strumenti/filetti,strumenti/tolleranze,profilo').split(',');
  for (const s of v) { await p.evaluate(s => L.vai('#' + s), s); await p.waitForTimeout(500); if (s === 'lezione/l10') { await p.click('.piedelez .grande'); await p.waitForTimeout(2600); } await p.screenshot({ path: path.join(dir, s.replace(/\//g, '-') + '-' + (tema || 'chiaro') + '.png') }); const o = await p.evaluate(() => { const v = document.getElementById('vista'); return v.scrollWidth - v.clientWidth; }); if (o > 0) err.push(s + ': troppo largo di ' + o); }
  console.log(err.length ? [...new Set(err)].join('\n') : 'nessun errore'); await b.close();
})();
