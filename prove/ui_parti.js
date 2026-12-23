// Prova dell'interfaccia divisa in parti che girano insieme (la prova intera, prove/ui.js, e lunga): node prove/ui_parti.js [parte]
// Ogni parte = inizio di ui.js (apre l'app) + alcune sezioni + chiusura. I tagli stanno solo all'inizio di una sezione "// =====".
'use strict';
const fs = require('fs'), path = require('path'), { spawn } = require('child_process'), Module = require('module');
const file = path.join(__dirname, 'ui.js'), righe = fs.readFileSync(file, 'utf8').split('\n');
const TAGLI = ['2.4.0 =', '2.8.0: disegno col dito', '2.11.0: disegno piu', '2.20.0: lavoro guidato', '2.19.0: mini CAD/CAM', '2.16.0: migrazioni', '2.49.0: dal disegno', '2.30.0: cosa fa', '2.36.0: barra a 5 voci', '2.42.0: durezze', '2.47.0: telefono stretto', '2.65.0: pronti'];
const trova = (t, da) => { const i = righe.findIndex((r, k) => k >= (da || 0) && r.includes(t)); if (i < 0) throw new Error('ui_parti: non trovo "' + t + '" in ui.js'); return i; };
const inizio = trova('stato di un telefono che ha aperto'), fine = trova('if (process.env.LINGUA_RACCOGLI) { await');
const confini = [inizio].concat(TAGLI.map(t => trova('// ===== ' + t)), fine);
const n = confini.length - 1, scelta = Number(process.argv[2]);
if (scelta >= 1 && scelta <= n) {
  process.argv.splice(2, 1);
  const testo = righe.slice(0, inizio).concat(righe.slice(confini[scelta - 1], confini[scelta]), righe.slice(fine)).join('\n');
  const m = new Module(file, null); m.filename = file; m.paths = Module._nodeModulePaths(__dirname); m._compile(testo, file);
} else {
  // al massimo tante parti insieme quanti sono i processori (e mai piu di 4)
  const insieme = Math.max(1, Math.min(4, require('os').cpus().length)), coda = Array.from({ length: n }, (_, i) => i + 1); let esito = 0, vive = 0;
  const avanti = () => {
    while (vive < insieme && coda.length) {
      const p = coda.shift(), t0 = Date.now(); let out = ''; vive++;
      const c = spawn(process.execPath, [__filename, String(p)], { env: process.env });
      c.stdout.on('data', d => { out += d; }); c.stderr.on('data', d => { out += d; });
      c.on('close', cod => { vive--; if (cod) { esito = 1; console.log('PARTE ' + p + ' FALLITA\n' + out); } else console.log('parte ' + p + ' ok, ' + Math.round((Date.now() - t0) / 1000) + ' s'); if (!vive && !coda.length) { console.log(esito ? 'INTERFACCIA FALLITA' : 'OK interfaccia, ' + n + ' parti'); process.exit(esito); } avanti(); });
    }
  };
  avanti();
}
