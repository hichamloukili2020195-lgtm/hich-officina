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
let browser = true; try { require.resolve('playwright'); } catch (e) { browser = false; console.log('Browser di prova assente: interfaccia saltata'); }
const lancia = a => new Promise(ok => { const p = spawn(process.execPath, a, { cwd: qui, env: Object.assign({ SEME: '1' }, process.env) }); let s = ''; p.stdout.on('data', d => { s += d; }); p.stderr.on('data', d => { s += d; }); p.on('close', c => { console.log(s.trimEnd()); if (c) guai.push(a.join(' ')); ok(); }); });
const GRUPPI = [['motore.js'], ['palestra.js'], ['pezzi.js', '120']].concat(browser ? [['ui.js', 'schermate|risposta|grado|sfida|simulazione|caccia|ripasso'], ['ui.js', 'lezioni|macchina'], ['ui.js', 'disegna|programmi|strumenti|memoria|dati|ponte|dita'], ['ui.js', 'palestra|esame']] : []);
Promise.all(GRUPPI.map(lancia)).then(() => { console.log(guai.length ? 'LATHELY: PROVE FALLITE\n- ' + guai.join('\n- ') : 'Lathely ' + ver + ': tutte le prove superate'); process.exit(guai.length ? 1 : 0); });
