// Tutte le prove di Lathely, a gruppi in parallelo: node lathely/prove/tutte.js
'use strict';
const fs = require('fs'), path = require('path'), { spawn, execFileSync } = require('child_process'), qui = __dirname, app = path.join(qui, '../app'), guai = [];
// sintassi, e file in comune uguali a quelli di Hich-Officina
for (const f of fs.readdirSync(app + '/js')) try { execFileSync(process.execPath, ['--check', app + '/js/' + f], { stdio: 'pipe' }); } catch (e) { guai.push('sintassi ' + f); }
for (const f of fs.readdirSync(app + '/comuni')) if (!fs.readFileSync(app + '/comuni/' + f).equals(fs.readFileSync(path.join(qui, '../..', f)))) guai.push('comuni/' + f + ' diverso da quello della radice: ricopiarlo');
// ogni file citato dalla pagina e dal foglio di stile c'e davvero
const html = fs.readFileSync(app + '/index.html', 'utf8'), css = fs.readFileSync(app + '/css/stile.css', 'utf8');
for (const m of html.matchAll(/(?:src|href)="([^"#]+)"/g)) if (!fs.existsSync(path.join(app, m[1]))) guai.push('manca ' + m[1]);
for (const m of css.matchAll(/url\(([^)"]+)\)/g)) if (!fs.existsSync(path.join(app, 'css', m[1]))) guai.push('manca ' + m[1]);
const ver = /L\.VERSIONE = '([\d.]+)'/.exec(fs.readFileSync(app + '/js/app.js', 'utf8'))[1]; if (!fs.readFileSync(path.join(qui, '../CHANGELOG.md'), 'utf8').includes('## ' + ver)) guai.push('la versione ' + ver + ' non e nel CHANGELOG');
// lingue: ogni testo tradotto, codici uguali, file costruiti dall'ultima traduzione, cosi come i messaggi del telefono
{ const D = app + '/lingue/', prima = fs.readdirSync(D).map(f => [f, fs.readFileSync(D + f, 'utf8')]); for (const a of [['x'], ['nuovi']]) try { execFileSync(process.execPath, [path.join(qui, '../tools/lingue.js')].concat(a[0] === 'x' ? [] : a), { stdio: 'pipe' }); } catch (e) { guai.push('lingue: ' + String(e.stdout).slice(0, 600)); } for (const [f, t] of prima) if (fs.readFileSync(D + f, 'utf8') !== t) guai.push('lingue/' + f + ' non era aggiornato: node lathely/tools/lingue.js');
  const R = path.join(qui, '../android/app/src/main/res'), nomi = d => [...fs.readFileSync(R + '/' + d + '/messaggi.xml', 'utf8').matchAll(/name="(\w+)"/g)].map(m => m[1]).join(); for (const [f] of prima) { const d = 'values-' + f.replace('.js', ''); if (!fs.existsSync(R + '/' + d + '/messaggi.xml') || nomi(d) !== nomi('values')) guai.push('messaggi del telefono: ' + d); } }
// ogni carattere ha la sua riserva senza grazie, senno cirillico, arabo e cinese escono con un altro stile
for (const f of ['css/stile.css', 'css/schermi.css', 'js/figure.js', 'js/s_palestra.js', 'js/s_domanda.js']) { const m = fs.readFileSync(app + '/' + f, 'utf8').match(/font: ?[^;}]*px[^;} ]* \"?(Barlow|Codice)( Condensed)?\"?[;}]/g); if (m) guai.push(f + ': carattere senza riserva ' + m[0]); }
let browser = true; try { require.resolve('playwright'); } catch (e) { browser = false; console.log('Browser di prova assente: interfaccia saltata'); }
const lancia = a => new Promise(ok => { const p = spawn(process.execPath, a, { cwd: qui, env: Object.assign({ SEME: '1' }, process.env) }); let s = ''; p.stdout.on('data', d => { s += d; }); p.stderr.on('data', d => { s += d; }); p.on('close', c => { console.log(s.trimEnd()); if (c) guai.push(a.join(' ')); ok(); }); });
const GRUPPI = [['motore.js'], ['palestra.js'], ['pezzi.js', '120'], ['motori.js', '1300']].concat(browser ? [['ui.js', 'schermate|risposta|grado|sfida|simulazione|caccia|ripasso'], ['ui.js', 'lezioni|macchina'], ['ui.js', 'disegna|programmi|strumenti|memoria|dati|ponte|dita'], ['ui.js', 'palestra|esame|tastierino|figure|note dei|errori delle|seconda copia|foglio di'], ['lingue.js', 'en,es,fr'], ['lingue.js', 'de,tr,ru'], ['lingue.js', 'ar,hi,zh'], ['lingue.js', 'ja,ko']] : []);
// un gruppo per processore: di piu si rallentano a vicenda
const coda = GRUPPI.slice(), posto = async () => { while (coda.length) await lancia(coda.shift()); };
Promise.all(Array.from({ length: Math.max(2, require('os').cpus().length) }, posto)).then(() => { console.log(guai.length ? 'LATHELY: PROVE FALLITE\n- ' + guai.join('\n- ') : 'Lathely ' + ver + ': tutte le prove superate'); process.exit(guai.length ? 1 : 0); });
