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
// le misure con un'etichetta (X, Z, Ø, D, mm, °...) devono restare attaccate alla loro: "D{} a Z{}" non puo diventare "Z{} D{}" coi numeri scambiati
const segni = s => { const o = [], re = /\{([*\d]?)\}/g; let i = 0, m; while ((m = re.exec(s))) { i++; const p = (/([A-Za-zØ@#±]+ ?)$/.exec(s.slice(0, m.index)) || ['', ''])[1].trim(), d = (/^(°| ?mm³?\b|\. ?mm| HB| HRC| MPa|%)/.exec(s.slice(m.index + m[0].length)) || [''])[0].replace(/[ .]/g, ''); o[/\d/.test(m[1]) ? m[1] - 1 : i - 1] = [/^(?:[A-Z]{1,3}|Ø|Rm|Vc|@|#|z|h|x)$/.test(p) ? p : '', d]; } return o; };
const scambiati = (k, r) => { const a = segni(k), b = segni(r), un = L => L.map(y => y[1]).sort().join(); if (a.length < 2) return false;
  return a.some((x, j) => b[j] && ((x[0] && b[j][0] && x[0] !== b[j][0] && !/^[AE]$/.test(x[0]) && b[j][0].length < 3) || (x[1] !== b[j][1] && un(a) === un(b)))); };
// una scritta che in italiano comincia con una parola maiuscola (un pulsante, un titolo) comincia maiuscola anche nelle lingue che hanno le maiuscole; "ae", "ap", "a" sono sigle
const minuscola = (l, k, r) => /^(es|fr|de|tr|ru)$/.test(l) && /^\p{Lu}\p{Ll}/u.test(k) && /^\p{Ll}{3}/u.test(r);
let guasti = 0; const err = t => { console.log(t); guasti++; };
if (new Set(K).size !== K.length) err('chiavi.txt: testi ripetuti');
const scrivi = (nome, testo) => { const f = path.join(rad, nome); if (controlla) { if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== testo) err(nome + ' da rifare: node tools/lingue.js'); } else fs.writeFileSync(f, testo); };
const lista = (testa, chiama, L) => testa + '\n' + chiama + '[\n' + L.map(x => JSON.stringify(x)).join(',\n') + '\n]);\n';
// un testo di piu righe occupa piu righe del file: qui si riunisce [prima riga, quante]
const UNITE = [[39, 3]], unisci = L => { const r = L.slice(); for (const [i, n] of UNITE) { r[i] = L.slice(i, i + n).every(Boolean) ? L.slice(i, i + n).join('\n') : ''; for (let k = 1; k < n; k++) r[i + k] = ''; } return r; };
scrivi('lingua_chiavi.js', lista('// Generato da tools/lingue.js: testi italiani delle altre lingue. Non si modifica a mano.', 'Lingua.chiavi(', unisci(K)));
// i pochi testi della parte Android (scorciatoie dell'icona, "Condividi"): dalle stesse traduzioni a values-xx (l'inglese e scritto a mano)
const RES = 'android/app/src/main/res/', testiAndroid = [...fs.readFileSync(path.join(rad, RES, 'values/shortcuts.xml'), 'utf8').matchAll(/<string name="(\w+)">([^<]*)<\/string>/g)].map(m => [m[1], m[2]]);
const xml = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/(['"])/g, '\\$1');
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
      if (scambiati(K[i], r)) err(f + ' #' + b + ': numeri scambiati: ' + K[i] + ' => ' + r);
      if (minuscola(l, K[i], r)) err(f + ' #' + b + ': comincia minuscola: ' + K[i] + ' => ' + r);
      v[i] = r;
    }
    chiudi();
  }
  scrivi('lingua_' + l + '.js', lista('// Generato da tools/lingue.js. Le traduzioni si correggono in tools/lingue/' + l + '.N.txt.', "Lingua.registraLista('" + l + "', ", unisci(v)));
  const android = testiAndroid.filter(([, it]) => /[a-z]{3}/.test(it)).map(([n, it]) => { const x = v[K.indexOf(it)]; if (!x) err('values-' + l + ': manca "' + it + '"'); return '    <string name="' + n + '">' + xml(x || it) + '</string>'; });
  if (!controlla) fs.mkdirSync(path.join(rad, RES, 'values-' + l), { recursive: true });
  scrivi(RES + 'values-' + l + '/shortcuts.xml', '<?xml version="1.0" encoding="utf-8"?>\n<!-- Generato da tools/lingue.js: non si modifica a mano. -->\n<resources>\n' + android.join('\n') + '\n</resources>\n');
  console.log(l + ': ' + v.filter(Boolean).length + ' testi su ' + K.length);
}
console.log(guasti ? 'FALLITA lingue' : 'OK lingue'); process.exitCode = guasti ? 1 : 0;
