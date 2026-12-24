// Testi composti (titoli delle fasi, avvisi, spiegazioni) in tutte le lingue: le altre prove a caso girano con un "ascoltatore" che raccoglie
// i testi restituiti dalle funzioni; poi ognuno si traduce e non deve restare niente in italiano, ne cadere sull'inglese.
// node prove/testi.js [seme]      VEDI=parola fa vedere i testi che la contengono
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), R = path.join(__dirname, '..');
if (process.env.TESTI_USCITA) {   // dentro la prova ascoltata: node -r prove/testi.js prove/pezzi.js ...
  const M = require('module'), testi = new Set(), viste = new WeakSet(), prima = M._load;
  const giro = (x, n) => { if (!x || n > 6 || typeof x !== 'object') return; if (Array.isArray(x)) return x.slice(0, 300).forEach(y => giro(y, n + 1));
    for (const k in x) { const v = x[k];
      if (typeof v === 'string') { if (/^(testo|errore|frase|titolo|motivo|nota)$/.test(k)) testi.add(v); }
      else if (/^(avvisi|note|testi|errori|segnalazioni|dubbi|blocchi|righe|fasi|messaggi|scartate|urti)$/.test(k)) { if (Array.isArray(v) && k !== 'righe') v.forEach(y => { if (typeof y === 'string') testi.add(y); }); giro(v, n + 1); } } };
  const ascolta = O => Object.keys(O).forEach(k => { const f = O[k]; if (typeof f !== 'function' || viste.has(f) || !/^(controlla|simula|spiegaP|proponi|programma|pianifica|gcode|profilo|ciclo|urti|pronto|insolito|tratti)/i.test(k)) return;
    const g = function () { const r = f.apply(this, arguments); try { giro(r, 0); } catch (e) { /* solo un ascolto */ } return r; }; viste.add(g); O[k] = g; });
  M._load = function () { const r = prima.apply(this, arguments); if (r && r.giri && r.datiTaglio) ascolta(r); return r; };
  process.on('exit', () => fs.writeFileSync(process.env.TESTI_USCITA, JSON.stringify([...testi])));
} else {
  const { spawn } = require('child_process'), seme = process.argv[2] || '1', dir = fs.mkdtempSync(path.join(os.tmpdir(), 'testi-'));
  const GIRI = [['rovinati.js', '400'], ['mano.js', '80'], ['pezzi.js', '70'], ['disegni.js', '25']];
  Promise.all(GIRI.map(([f, n]) => new Promise(ok => { const u = path.join(dir, f + 'on');
    spawn(process.execPath, ['-r', __filename, path.join(__dirname, f), n, seme], { cwd: R, env: Object.assign({}, process.env, { TESTI_USCITA: u }), stdio: 'ignore' }).on('exit', c => ok([f, c, fs.existsSync(u) ? JSON.parse(fs.readFileSync(u, 'utf8')) : []])); }))).then(esiti => {
    fs.rmSync(dir, { recursive: true, force: true });
    let male = 0; const T = new Map(), L = require('../lingua.js');
    global.self = global.window = global; global.Lingua = L; global.Officina = require('../rimedi.js');
    const carica = f => (0, eval)(fs.readFileSync(path.join(R, f), 'utf8'));
    esiti.forEach(([f, c, t]) => { if (t.length < 20) {   // se la prova a caso trova un errore lo dice lei, qui servono solo i testi
        console.log(f + ': non riuscita (codice ' + c + ', ' + t.length + ' testi)'); male++; } t.forEach(x => { const k = x.replace(/\d+([.,]\d+)?/g, '#'); if (!T.has(k)) T.set(k, x); }); });
    // testi composti dalle schermate, che nessuna funzione restituisce: testata del controllo e conto degli esercizi
    [1, 2].forEach(e => [0, 1, 2].forEach(a => T.set('testata' + e + a, e + (e === 1 ? ' errore' : ' errori') + (a ? ' e ' + a + (a === 1 ? ' avviso' : ' avvisi') : ''))));
    require('../lezioni.js').LEZIONI.forEach(l => l.esercizi.forEach(e => { if (e.fai) { const x = e.fai(() => 0.3, String); T.set('conto ' + l.id + e.id, x.conto + (x.u ? ' ' + x.u : '')); } }));
    // le note delle fasi, una dietro l'altra come sotto il listato
    { const O = require('../tornio.js') && require('../programmi.js'); ['profilo', 'iso', 'cad', 'ciclo', 'piastra', 'lavoro'].forEach(f => { if (fs.existsSync(path.join(R, f + '.js'))) Object.assign(O, require('../' + f + '.js')); });
      O.MODELLI_LAVORO.forEach(M => [4, 12].forEach(i => { const r = O.programmaLavoro(O.proponiLavoro(Object.assign({ modo: M.modo, scelte: {} }, M.dati()), { mat: O.MATERIALI[i], tab: [], nmax: 3000 }), {}, { num: 1, nome: 'X' }); if (r.avvisi && r.avvisi.length) T.set('note ' + M.id + i, r.avvisi.join(' ')); })); }
    ['lingua_en.js', 'lingua_en_messaggi.js', 'lingua_en_pratica.js', 'lingua_chiavi.js'].forEach(f => carica(f));
    // parole che in un testo tradotto non possono restare (le note del programmatore tra parentesi restano come sono scritte)
    // (spagnolo e francese ne hanno alcune uguali: per loro si contano solo quelle che restano diverse)
    const IT = p => new RegExp('(^|[\\s(])(' + p + ')(?=[\\s,.;:)/]|$)'), PAROLE = IT('il|della|dello|dei|delle|non|che|manca|fino|giri|riga|senza|dopo|prima|sul|sulla|nella|fori|foro|passo|su|fondo|errore|errori|avviso|avvisi'), ROMANZE = IT('della|dello|dei|delle|giri|riga|senza|dopo|prima|sulla|nella|fori|foro|passo|errore|errori|avviso|avvisi');
    for (const l of L.LINGUE.map(x => x[0]).filter(x => x !== 'auto' && x !== 'it')) {
      if (l !== 'en') carica('lingua_' + l + '.js');
      L.inglesi = l === 'en' ? null : new Set(); let n = 0;
      for (const t of T.values()) { if (/^Nota scritta dal/.test(t)) continue; const x = L.t(t, l);
        if ((/^(es|fr)$/.test(l) ? ROMANZE : PAROLE).test(x) || l !== 'es' && /Fase \d+:/.test(x)) { male++; if (n++ < 6) console.log(l + ': ' + t.slice(0, 160) + '\n   => ' + x.slice(0, 160)); } }
      const ing = L.inglesi ? [...L.inglesi].filter(x => /[a-zà-ù]{3}/.test(x)) : [];
      if (ing.length) { male++; console.log(l + ': in inglese ' + ing.slice(0, 5).join(' | ').slice(0, 300)); }
    }
    if (process.env.VEDI && process.env.VEDI !== '1') T.forEach(x => { if (x.includes(process.env.VEDI)) console.log('  ' + x); });
    if (process.env.VEDI) console.log(T.size + ' testi diversi');
    console.log(male ? 'TESTI SBAGLIATI: ' + male : 'OK testi: ' + T.size + ' testi composti tradotti in tutte le lingue');
    process.exit(male ? 1 : 0);
  });
}
