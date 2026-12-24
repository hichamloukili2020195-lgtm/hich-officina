// Ogni sfida e tanti pezzi a caso: programma generato -> simulato -> collaudato. Nessun allarme, tutto in quota.
'use strict';
const L = require('../app/js/sfide.js');
let ko = 0; const quanti = +process.argv[2] || 150;
function prova(nome, p, dett) {
  const g = L.genera(p); if (g.err) { ko++; console.log(nome, 'ERRORE', g.err); return; }
  const r = L.simula(g.codice, { grezzo: p.grezzo, utensili: g.utensili }), c = L.collauda(p, r.mat);
  if (r.allarmi.length || !c.ok) { ko++; console.log('KO', nome, r.allarmi.map(a => (a.riga + 1) + ' ' + r.ris.righe[a.riga] + ' -> ' + a.msg), c.voci.filter(v => !v.ok)); if (dett) console.log(g.codice); }
}
for (const s of L.SFIDE) prova(s.nome, s.p, process.argv[3]);
for (let i = 1; i <= quanti; i++) { const p = L.pezzoACaso(i); prova('caso ' + i + ' ' + JSON.stringify(p.tratti), p); }
// caccia all'errore: la riga corretta toglie il problema, quella sbagliata lo mostra o cambia il pezzo
for (const c of L.CACCIA) {
  const g = { d: 50, sovr: 1, sporg: 60, foro: /T0606/.test(c.righe[2]) ? 20 : 0 }; if (/T0404/.test(c.righe[2])) g.d = 20; if (/T0202/.test(c.righe[2])) g.d = 30.5; if (c.id === 'c4') g.d = 42;
  const a = L.simula(c.righe.join('\n'), { grezzo: g }), b = c.righe.slice(); b[c.err] = c.err === 3 && c.id === 'c2' ? 'G50 S2500 \nG96 S220 M03' : c.giusta; const q = L.simula(b.join('\n'), { grezzo: g });
  if (!a.allarmi.length && !['c3', 'c5'].includes(c.id)) { ko++; console.log('CACCIA', c.id, 'il programma sbagliato non da allarmi'); }
  if (q.allarmi.length) { ko++; console.log('CACCIA', c.id, 'corretta ma', q.allarmi); }
}
console.log(ko ? ko + ' da sistemare' : 'tutto in quota: ' + L.SFIDE.length + ' sfide, ' + quanti + ' pezzi a caso, ' + L.CACCIA.length + ' cacce');
process.exit(ko ? 1 : 0);
