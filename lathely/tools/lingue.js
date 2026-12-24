// Lathely - costruisce i dizionari app/lingue/xx.js da tools/traduzioni/xx.txt e li controlla.
// it.txt: numero|testo italiano ({} = parte variabile). xx.txt: stesso numero|traduzione ("=" se resta uguale).
// node tools/lingue.js [xx] [manca]
'use strict';
const fs = require('fs'), path = require('path'), D = path.join(__dirname, 'traduzioni'), OUT = path.join(__dirname, '../app/lingue');
const leggi = f => { const o = {}; fs.readFileSync(path.join(D, f), 'utf8').split('\n').forEach((r, i) => { if (!r.trim()) return; const k = r.indexOf('|'); if (!(+r.slice(0, k) > 0)) throw new Error(f + ' riga ' + (i + 1) + ': ' + r.slice(0, 60)); if (o[+r.slice(0, k)] !== undefined) throw new Error(f + ': numero doppio ' + r.slice(0, k)); o[+r.slice(0, k)] = r.slice(k + 1); }); return o; };
const it = leggi('it.txt'), solo = process.argv[2], PUNTO = ['en', 'ar', 'hi', 'zh', 'ja', 'ko'], conta = (s, re) => (s.match(re) || []).length; let guai = 0;
// sigle uguali in tutte le lingue
const UGUALI = [765, 795, 834, 1501, 1557, 2092, 2255, 2265, 2567, 3500];
// arabo: codici, misure e conti sono isolati (U+2066 ... U+2069), altrimenti si leggono al contrario
const isola = v => v.replace(/(?<![\d:])[-A-Za-z0-9#{+\u2212\u00b1\u2248\u00d8(,=][^\u0600-\u06ff<>\u00ab\u00bb\u00b7\u201c\u201d\u2026?!:]*/g, q => {
  let p = q.replace(/\s+$/, ''), prima = ''; const conti = (s, c) => s.split(c).length - 1; while (/^[(,] ?/.test(p) && (conti(p, '(') !== conti(p, ')') || p[0] === ',' && !/^,[CR]\d/.test(p))) { prima += p[0]; p = p.slice(1); }
  if (conti(p, ')') > conti(p, '(')) p = p.replace(/\)[^)]*$/, ''); if (/[.]$/.test(p) && !/(?:^|\s|,)[XZUWIKCR#=][^\s.]*[\d}]\.$/.test(p)) p = p.slice(0, -1); if (conti(p, '(') > conti(p, ')')) p = p.replace(/\([^(]*$/, ''); p = p.replace(/[\s,=]+$/, '').replace(/\s[\u00d7\u00f7\u2212+-]$|\/$/, ''); if (!/[\dA-Za-z}].*[^A-Za-z}]|[-+\u2212]/.test(p) || /^\{\d?\}$/.test(p)) return q;
  return prima + '\u2066' + p + '\u2069' + q.slice(prima.length + p.length);
});
exports.controlla = function () {
  for (const f of fs.readdirSync(D).filter(f => f !== 'it.txt' && f !== 'salta.txt' && (!solo || f === solo + '.txt'))) {
    const k = f.slice(0, 2), t = leggi(f), righe = [], manca = [], dice = m => { guai++; console.log(k + ' ' + m); };
    for (const n in t) if (it[n] === undefined) dice('numero in piu ' + n);
    for (const n in it) {
      let v = t[n]; if (v === undefined && UGUALI.includes(+n)) v = '='; if (v === undefined) { manca.push(n); continue; } if (v === '=') v = it[n]; const a = it[n], q = conta(a, /\{\}/g);
      if (/\{\d\}/.test(v)) { if (conta(v, /\{\}/g)) dice(n + ' {} e {1} insieme'); for (const m of v.matchAll(/\{(\d)\}/g)) if (+m[1] > q) dice(n + ' ' + m[0] + ' non esiste'); } else if (conta(v, /\{\}/g) !== q) dice(n + ' parti variabili: ' + v);
      if (conta(v, /<b>/g) !== conta(v, /<\/b>/g) || conta(v, /<br>/g) !== conta(a, /<br>/g)) dice(n + ' <b> o <br>: ' + v);
      if (/[àèìòù]\b|\b(della|dello|delle|degli|perché|però)\b/i.test(v) && k !== 'fr' && k !== 'es') dice(n + ' sembra italiano: ' + v);
      // i codici ISO devono restare gli stessi
      const cod = s => (s.replace(/<[^>]+>/g, ' ').match(/(?<![\p{L}\d.])(?:[GMT]\d{2,}|[XZUWRPQF]-?\d+\.\d*)/gu) || []).sort().join(' '); if (cod(a) !== cod(v)) dice(n + ' codici: ' + cod(a) + ' / ' + cod(v));
      if (PUNTO.includes(k)) v = v.replace(/(\d),(?=\d)/g, '$1.'); if (k === 'ar') v = isola(v); righe.push(JSON.stringify(a) + ':' + JSON.stringify(v));
    }
    if (manca.length && process.argv[3]) console.log(k + ' mancano ' + manca.slice(0,60).join(' ')); if (manca.length) dice('mancano ' + manca.length + ' testi (da ' + manca[0] + ')');
    fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, k + '.js'), "L.dizionario('" + k + "',{\n" + righe.join(',\n') + '\n});\n'); console.log(k + ': ' + righe.length + ' testi');
  }
  return guai;
};
// testi del codice che non stanno in it.txt: vanno aggiunti li (con le traduzioni) o in salta.txt se non si vedono mai
exports.nuovi = function () {
  const giri = process.execPath, f = path.join(__dirname, 'testi.json'); require('child_process').execFileSync(giri, ['--expose-internals', path.join(__dirname, 'testi.js')], { stdio: 'ignore' });
  const noti = new Set(Object.values(it).concat(fs.readFileSync(path.join(D, 'salta.txt'), 'utf8').split('\n'))), n = JSON.parse(fs.readFileSync(f, 'utf8')).filter(s => !noti.has(s));
  if (process.argv[2] !== 'nuovi' || process.argv[3] !== 'salta') n.forEach(s => console.log('senza traduzione: ' + s)); else fs.appendFileSync(path.join(D, 'salta.txt'), n.join('\n') + '\n'); return n.length;
};
if (solo === 'nuovi') process.exit(exports.nuovi() ? 1 : 0);
if (require.main === module) process.exit(exports.controlla() ? 1 : 0);
