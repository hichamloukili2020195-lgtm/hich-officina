// Dizionari delle lingue: da tools/lingue/chiavi.txt (un testo italiano per riga) e tools/lingue/xx.N.txt (le traduzioni nello stesso ordine,
// a blocchi di 10 con "#numero" davanti; "=" = non tradotto, si vede in inglese) a lingua_chiavi.js e lingua_xx.js.
// node tools/lingue.js             scrive i file        node tools/lingue.js --controlla   dice se sono aggiornati e se i segnaposto tornano
'use strict';
const fs = require('fs'), path = require('path');
const rad = path.join(__dirname, '..'), dir = path.join(__dirname, 'lingue'), controlla = process.argv.includes('--controlla');
const K = fs.readFileSync(path.join(dir, 'chiavi.txt'), 'utf8').trim().split('\n'), LINGUE = ['es', 'fr', 'de', 'tr', 'ru', 'ar', 'hi', 'zh', 'ja', 'ko'];
const pezzi = s => (s.match(/\{[a-z*\d]?\}/g) || []).sort();
// coi numeri ({1} {2}...) conta che ci siano tutti, una volta sola; senza, che siano gli stessi
const torna = (k, r) => { const a = pezzi(k), b = pezzi(r); return b.some(x => /\d/.test(x)) ? b.join('') === a.map((_, i) => '{' + (i + 1) + '}').join('') : a.join('') === b.join(''); };
let guasti = 0; const err = t => { console.log(t); guasti++; };
if (new Set(K).size !== K.length) err('chiavi.txt: testi ripetuti');
const scrivi = (nome, testo) => { const f = path.join(rad, nome); if (controlla) { if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== testo) err(nome + ' da rifare: node tools/lingue.js'); } else fs.writeFileSync(f, testo); };
const lista = (testa, chiama, L) => testa + '\n' + chiama + '[\n' + L.map(x => JSON.stringify(x)).join(',\n') + '\n]);\n';
// un testo di piu righe occupa piu righe del file: qui si riunisce [prima riga, quante]
const UNITE = [[39, 3]], unisci = L => { const r = L.slice(); for (const [i, n] of UNITE) { r[i] = L.slice(i, i + n).every(Boolean) ? L.slice(i, i + n).join('\n') : ''; for (let k = 1; k < n; k++) r[i + k] = ''; } return r; };
scrivi('lingua_chiavi.js', lista('// Generato da tools/lingue.js: testi italiani delle altre lingue. Non si modifica a mano.', 'Lingua.chiavi(', unisci(K)));
for (const l of LINGUE) {
  const v = new Array(K.length).fill('');
  for (const f of fs.readdirSync(dir).filter(f => new RegExp('^' + l + '\\.\\d+\\.txt$').test(f))) {
    let b = -1, n = 0;
    const chiudi = () => { if (b >= 0 && n !== Math.min(10, K.length - b * 10)) err(f + ': il blocco #' + b + ' ha ' + n + ' righe'); };
    for (const r of fs.readFileSync(path.join(dir, f), 'utf8').replace(/\n+$/, '').split('\n')) {
      const m = /^#(\d+)$/.exec(r); if (m) { chiudi(); b = Number(m[1]); n = 0; continue; }
      const i = b * 10 + n; n++;
      if (r === '=' || i >= K.length) continue;
      if (!torna(K[i], r)) err(f + ' #' + b + ': segnaposto diversi: ' + K[i] + ' => ' + r);
      v[i] = r;
    }
    chiudi();
  }
  scrivi('lingua_' + l + '.js', lista('// Generato da tools/lingue.js. Le traduzioni si correggono in tools/lingue/' + l + '.N.txt.', "Lingua.registraLista('" + l + "', ", unisci(v)));
  console.log(l + ': ' + v.filter(Boolean).length + ' testi su ' + K.length);
}
console.log(guasti ? 'FALLITA lingue' : 'OK lingue'); process.exitCode = guasti ? 1 : 0;
