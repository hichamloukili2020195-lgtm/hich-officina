// Tutte le prove: sintassi, calcoli, prova a tappeto, interfaccia (se c'e il browser di prova). Si lancia con: node prove/tutte.js
'use strict';
const { spawnSync } = require('child_process');
const fs = require('fs'), path = require('path');
const radice = path.join(__dirname, '..');
let esito = 0;
const passo = (nome, fn) => { process.stdout.write(nome + '... '); const r = fn(); console.log(r.ok ? 'ok' + (r.nota ? ' (' + r.nota + ')' : '') : 'FALLITO'); if (!r.ok) { esito = 1; if (r.testo) console.log(r.testo); } };
const esegui = (args, opz) => { const r = spawnSync(process.execPath, args, Object.assign({ cwd: radice, encoding: 'utf8' }, opz)); return { ok: r.status === 0, testo: (r.stdout || '') + (r.stderr || '') }; };

passo('sintassi dei file', () => {
  const file = fs.readdirSync(radice).filter(f => f.endsWith('.js')).concat(fs.readdirSync(path.join(radice, 'prove')).map(f => 'prove/' + f));
  for (const f of file) { const r = esegui(['--check', f]); if (!r.ok) return { ok: false, testo: f + '\n' + r.testo }; }
  return { ok: true, nota: file.length + ' file' };
});
passo('versione coerente', () => {
  const app = /VERSIONE: '([\d.]+)'/.exec(fs.readFileSync(path.join(radice, 'app.js'), 'utf8'));
  const sw = /hich-officina-([\d.]+)/.exec(fs.readFileSync(path.join(radice, 'sw.js'), 'utf8'));
  const log = /^## ([\d.]+)/m.exec(fs.readFileSync(path.join(radice, 'CHANGELOG.md'), 'utf8'));
  const pk = JSON.parse(fs.readFileSync(path.join(radice, 'package.json'), 'utf8')).version;
  const ok = app && sw && log && app[1] === sw[1] && app[1] === log[1] && app[1] === pk;
  return { ok, testo: 'app.js ' + (app && app[1]) + ', sw.js ' + (sw && sw[1]) + ', CHANGELOG.md ' + (log && log[1]) + ', package.json ' + pk };
});
passo('file per l\'uso senza rete', () => {
  // ogni script dell'app (e quelli caricati quando servono) deve stare nella lista di sw.js, altrimenti senza rete manca
  const html = fs.readFileSync(path.join(radice, 'app.html'), 'utf8'), sw = fs.readFileSync(path.join(radice, 'sw.js'), 'utf8');
  const script = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]).concat(['three.min.js', 'editor.min.js']);
  const mancano = script.filter(f => !sw.includes("'./" + f + "'") || !fs.existsSync(path.join(radice, f)));
  return { ok: !mancano.length, nota: script.length + ' file', testo: 'Mancano in sw.js (o sul disco): ' + mancano.join(', ') };
});
passo('pagine del sito aggiornate', () => esegui(['tools/sito.js', '--controlla']));
passo('nome dell\'app', () => esegui(['prove/nome.js']));
passo('parte Android: frasi, invio, salvataggio', () => esegui(['prove/telefono.js'], { timeout: 120000 }));
passo('file letti e scritti in ogni codifica', () => esegui(['prove/file.js'], { timeout: 120000 }));
passo('file arrivati da fuori', () => esegui(['prove/ricevi.js'], { timeout: 120000 }));
passo('dizionari delle lingue', () => esegui(['tools/lingue.js', '--controlla']));
passo('tabelle e formule di riferimento', () => esegui(['prove/riferimenti.js']));
passo('calcoli e programmi', () => esegui(['prove/prove.js']));
passo('prova a tappeto', () => esegui(['prove/tappeto.js']));
// 250 pezzi a caso (sempre gli stessi): programma, simulazione e confronto col disegno
passo('pezzi a caso', () => esegui(['prove/pezzi.js', '250', '1']));
// disegni del CAD a caso (tasche, isole, contorni) e programmi scritti a mano con opzioni a caso
passo('disegni a caso', () => esegui(['prove/disegni.js', '60', '1']));
passo('programmi a mano a caso', () => esegui(['prove/mano.js', '200', '1']));
// codici speciali (origini spostate, rotazione, polari, ripetizioni, pollici, spigoli) contro lo stesso programma scritto per esteso
passo('codici speciali a caso', () => esegui(['prove/speciali.js', '3000', '1'], { timeout: 180000 }));
passo('programmi rovinati', () => esegui(['prove/rovinati.js', '1500', '1'], { timeout: 180000 }));
passo('file DXF a caso', () => esegui(['prove/dxf.js', '20000', '1']));
passo('curve e blocchi DXF a caso', () => esegui(['prove/curve.js', '6000', '1']));
passo('entrate nei profili a caso', () => esegui(['prove/entrate.js', '400', '77']));
passo('la fresa non morde il pezzo', () => esegui(['prove/affondi.js', '400', '1']));
passo('testi composti in tutte le lingue', () => esegui(['prove/testi.js', '1']));
passo('come si calcola: formule rifatte', () => {
  try { require.resolve('playwright'); } catch (e) { return { ok: true, nota: 'saltata: manca il browser di prova' }; }
  return esegui(['prove/formule.js'], { timeout: 180000 });
});
passo('memoria rovinata', () => {
  try { require.resolve('playwright'); } catch (e) { return { ok: true, nota: 'saltata: manca il browser di prova' }; }
  return esegui(['prove/memoria.js', '1', '40'], { timeout: 180000 });
});
passo('interfaccia toccata a caso', () => {
  try { require.resolve('playwright'); } catch (e) { return { ok: true, nota: 'saltata: manca il browser di prova' }; }
  return esegui(['prove/scimmia.js', '2', '40'], { timeout: 180000 });
});
passo('sito nel browser', () => {
  try { require.resolve('playwright'); } catch (e) { return { ok: true, nota: 'saltata: manca il browser di prova' }; }
  return esegui(['prove/sito.js'], { timeout: 300000 });
});
passo('cambio lingua', () => {
  try { require.resolve('playwright'); } catch (e) { return { ok: true, nota: 'saltata: manca il browser di prova' }; }
  return esegui(['prove/lingua.js'], { timeout: 300000 });
});
passo('nomi scritti dall\'utente in ogni lingua', () => {
  try { require.resolve('playwright'); } catch (e) { return { ok: true, nota: 'saltata: manca il browser di prova' }; }
  return esegui(['prove/scritti.js'], { timeout: 120000 });
});
passo('lingua senza rete', () => {
  try { require.resolve('playwright'); } catch (e) { return { ok: true, nota: 'saltata: manca il browser di prova' }; }
  return esegui(['prove/senza_rete.js'], { timeout: 120000 });
});
passo('fiducia: copie, annulla, controlli', () => {
  try { require.resolve('playwright'); } catch (e) { return { ok: true, nota: 'saltata: manca il browser di prova' }; }
  return esegui(['prove/fiducia.js'], { timeout: 300000 });
});
passo('impara: lezioni ed esercizi', () => esegui(['prove/impara.js'], { timeout: 180000 }));
passo('canale e video', () => {
  try { require.resolve('playwright'); } catch (e) { return { ok: true, nota: 'saltata: manca il browser di prova' }; }
  return esegui(['prove/canale.js'], { timeout: 120000 });
});
passo('numeri impossibili in ogni campo', () => {
  try { require.resolve('playwright'); } catch (e) { return { ok: true, nota: 'saltata: manca il browser di prova' }; }
  return esegui(['prove/estremi.js'], { timeout: 600000 });
});
passo('interfaccia', () => {
  try { require.resolve('playwright'); } catch (e) { return { ok: true, nota: 'saltata: manca il browser di prova' }; }
  return esegui(['prove/ui_parti.js'], { timeout: 900000 });
});
console.log(esito ? '\nPROVE FALLITE' : '\nTUTTO VERDE');
process.exit(esito);
