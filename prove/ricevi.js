// Un file arrivato da fuori (Condividi e Apri con del telefono, trascinato sulla pagina, aperto dall'app sul PC) va nella schermata giusta: node prove/ricevi.js
// 1) che cos'e un file, dal contenuto; 2) Arrivo.java compilato qui: il file aspetta la pagina e si prende a pezzi; 3) la pagina con un telefono finto; 4) la pagina sul PC.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), { spawnSync } = require('child_process'), R = path.join(__dirname, '..'), errori = [], ok = (c, m) => { if (!c) { errori.push(m); console.log('FALLITA:', m); } };
const O = require('../calcoli.js'); ['tornio', 'programmi', 'profilo', 'iso', 'dxf', 'post', 'ricevi'].forEach(f => Object.assign(O, require('../' + f + '.js')));
const latino = s => Buffer.from(s, 'latin1'), utf8 = s => Buffer.from(s, 'utf8'), sedici = s => Buffer.from('\ufeff' + s, 'utf16le'), rumore = n => String.fromCharCode(...Array.from({ length: n }, (_, i) => (i * 97 + 13 * (i >> 3)) % 256));
const PROG = '%\nO0012 (PEZZO DI PROVA)\nG21 G90 G54 G17\nT1 M6\nS1000 M3\nG43 H1 Z50.\nG0 X0 Y0\nG0 Z2.\nG1 Z-5. F100\nG1 X50. F200\nG0 Z50.\nM30\n%\n';
const DXF = '0\nSECTION\n2\nENTITIES\n0\nCIRCLE\n8\n0\n10\n7\n20\n9\n40\n5\n0\nENDSEC\n0\nEOF\n';
const COPIA = foto => JSON.stringify({ app: 'hich-officina', tipo: 'copia', data: '2026-01-02', versione: '2.80.0', mem: { salvati: [{ id: 1, nome: 'O0001', titolo: 'PIÙ FORI', tipo: 'fresa', data: '', righe: ['%', 'O0001', 'M30'] }] }, foto: foto || {} });
const UTENSILI = JSON.stringify({ app: 'hich-officina', tipo: 'utensili', dati: [{ id: 'u1', t: 7, tipo: 'fresa', d: 10, z: 3 }] });
const LETTERA = 'Ciao, ti mando il disegno domani.\nIl pezzo va finito entro venerdì.\nGrazie';

// ----- 1) che cos'e -----
const CASI = [['programma', PROG], ['programma', 'N10 G54\nN20 T="FRESA" D1\nN30 M6\nX=AC(10) Y=IC(5)\nCYCLE83(10,0,2,-20)\nMCALL\nM30'], ['programma', '0 BEGIN PGM 100 MM\n1 BLK FORM 0.1 Z X+0 Y+0 Z-20\n2 TOOL CALL 1 Z S1000\n3 L X+10 Y+20 R0 FMAX M3\n4 CC X+0 Y+0\n5 END PGM 100 MM'], ['programma', '; COMMENTO\nG0 X10'],
  ['programma', 'IF [#1 GT 0] GOTO 10\n#1=#1+1\nWHILE [#2 LT 5] DO1\nEND1\nM99'], ['programma', ':1234\nN1G0X0\nN2G1Z-5.F100'], ['programma', 'M10'], ['programma', '<O0001>(PROVA)\nG0X0'], ['programma', '%_N_PIPPO_MPF\n;$PATH=/_N_WKS_DIR\nG0 X0\nM30'], ['programma', '$P1\nG0 X1.\nM2'], ['programma', '/1 G0 X10\n/ G1 Y5'],
  ['testo', LETTERA], ['testo', 'https://example.com/pagina'], ['testo', 'T;Tipo;Nome;Diametro\n1;Fresa;F10;10\n2;Punta;P8;8'], ['testo', ''], ['testo', 'Lista della spesa:\n- pane\n- latte'], ['testo', '<!DOCTYPE html>\n<html><body>G0 X0</body></html>'], ['testo', '[1, 2'],
  ['dxf', DXF], ['dxf', '999\nfatto da un disegnatore\n  0\nSECTION\n  2\nHEADER\n'], ['dati', COPIA()], ['dati', UTENSILI], ['dati', '[1,2]'],
  ['disegno', 'ISO-10303-21;\nHEADER;'], ['disegno', 'solid pezzo\nfacet normal 0 0 1\nouter loop'], ['disegno', 'AC1032\0\0\0'], ['disegno', ' '.repeat(72) + 'S      1\n'], ['pdf', '%PDF-1.7\n1 0 obj'], ['altro', 'PK\x03\x04' + rumore(600)], ['foto', '\xff\xd8\xff\xe0\0\x10JFIF'], ['foto', '\x89PNG\r\n\x1a\n'], ['foto', '\0\0\0\x18ftypheic']];
CASI.forEach(([a, t]) => [['ANSI', latino], ['UTF-8', utf8], ['Unicode', sedici]].forEach(([k, f]) => { if (k !== 'ANSI' && /foto|altro|disegno|pdf/.test(a)) return; [t].concat(/foto|altro|disegno|pdf/.test(a) ? [] : t.replace(/\n/g, '\r\n')).forEach(x => { const r = O.tipoFile(new Uint8Array(f(x)), 'it'); ok(r.tipo === a, 'tipo, ' + k + ': ' + JSON.stringify(t.slice(0, 40)) + ' letto come ' + r.tipo + ' invece di ' + a); }); }));
// i programmi che fa l'app, in ogni linguaggio di macchina, e le macro
{ let n = 0; const fresa = { ap: 2, n: 3000, f: 600, t: 1, zSic: 50, zR: 2, d: 10, prof: 5, cx: 50, cy: 40, lx: 60, ly: 40, r: 5, ae: 50, ciclo: 'G83', q: 2, giri: 800, punti: [[10, 10], [40, 10]] }, tornio = { dg: 60, nmax: 3000, vc: 200, f: 0.2, t: 1, metodo: 'passate', ap: 2, df: 40, l: 30, s: 2, giri: 800, dpunta: 10, prof: 30, q: 5 };
  const P = [['fresa', 'contorno', fresa], ['fresa', 'tasca', fresa], ['fresa', 'fori', fresa], ['tornio', 'sgrossatura', tornio], ['tornio', 'sfacciatura', tornio], ['tornio', 'foratura', tornio]].map(([m, op, c]) => [m, op, m === 'fresa' ? O.gcodeFresa(op, c) : O.gcodeTornio(op, c)]);
  P.forEach(([m, op, r]) => { ok(!r.errore, op + ': ' + r.errore); Object.keys(O.LINGUAGGI).filter(l => O.LINGUAGGI[l][m]).forEach(l => { const t = O.postProcessor(r.righe, { linguaggio: l, modo: m, nome: 'PROVA' }); if (t.errore) return; n++; const k = O.tipoFile(new Uint8Array(latino(t.righe.join('\r\n'))), 'it').tipo; ok(k === 'programma', op + ' in ' + l + ' letto come ' + k); }); });
  O.MACRO_MODELLI.forEach(md => { const mc = O.macroDaModello(md), r = O.programmaMacro ? O.programmaMacro(mc) : null; if (r && r.righe) { n++; ok(O.tipoFile(new Uint8Array(latino(r.righe.join('\n'))), 'it').tipo === 'programma', 'macro ' + md.id); } });
  ok(n > 20, 'programmi provati: solo ' + n); }
// byte a caso: mai un errore
for (let k = 0; k < 300; k++) { const b = Uint8Array.from({ length: k }, (_, i) => (i * 7919 * (k + 1) + (i >> 2) * 31 + k) % (k % 2 ? 256 : 128)); try { ok(!!O.tipoFile(b, 'it').tipo, 'byte a caso senza tipo'); } catch (e) { ok(false, 'byte a caso: ' + e.message); } }

// ----- 2) il file che aspetta nel telefono (Arrivo.java con le poche classi di Android che usa) -----
function arrivo() {
  if (spawnSync('javac', ['-version']).status !== 0) { console.log('(Arrivo.java: saltato, manca javac)'); return; }
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'arrivo-')), scrivi = (f, t) => { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), t); };
  try {
    scrivi('s/android/util/Base64.java', 'package android.util;\npublic class Base64 { public static final int NO_WRAP = 2; public static String encodeToString(byte[] b, int f) { return java.util.Base64.getEncoder().encodeToString(b); } }\n');
    scrivi('s/org/json/JSONObject.java', 'package org.json;\npublic class JSONObject { public static String quote(String s) { StringBuilder o = new StringBuilder("\\""); for (char c : s.toCharArray()) { if (c == \'"\' || c == \'\\\\\') o.append(\'\\\\\').append(c); else if (c < 32) o.append(String.format("\\\\u%04x", (int) c)); else o.append(c); } return o.append(\'"\').toString(); } }\n');
    scrivi('s/it/hich/officina/Prova.java', `package it.hich.officina;
import java.io.*; import java.util.*;
public class Prova {
  static int avvisi; static PrintStream o;
  static void di(String n, Object x) { o.println(n + "=" + x); }
  static byte[] byti(int n, String testa) { byte[] b = new byte[n], t = testa.getBytes(); for (int i = 0; i < n; i++) b[i] = i < t.length ? t[i] : (byte) (i * 31 + (i >> 9)); return b; }
  /** Un file di n byte fatto mentre si legge: non sta mai tutto in memoria. */
  static InputStream finto(int n, String testa) throws IOException { byte[] t = testa.getBytes("ISO-8859-1"); return new InputStream() { int i; public int read() { return i >= n ? -1 : i < t.length ? t[i++] & 255 : (i * 31 + (i++ >> 9)) & 255; } }; }
  static void prova(File c, String nome, int n, String testa) throws IOException {
    java.util.zip.CRC32 a = new java.util.zip.CRC32(), b = new java.util.zip.CRC32(); InputStream s = finto(n, testa); byte[] q = new byte[8192]; for (int k; (k = s.read(q)) > 0; ) a.update(q, 0, k);
    Arrivo.file(c, nome, finto(n, testa), true); String j = Arrivo.prendi(); di("json", j); int da = 0; if (j.contains("misura")) while (da < n) { byte[] p = Base64.getDecoder().decode(Arrivo.pezzo(da)); if (p.length == 0) break; b.update(p, 0, p.length); da += p.length; }
    di("uguale", da == n && a.getValue() == b.getValue()); di("rimasti", c.list() == null ? 0 : c.list().length); }
  public static void main(String[] a) throws Exception {
    o = new PrintStream(System.out, true, "UTF-8"); File c = new File(a[0], "arrivi"); Arrivo.avvisa = () -> avvisi++;
    di("vuoto", Arrivo.prendi().isEmpty() && Arrivo.pezzo(0).isEmpty());
    prova(c, "O0001.nc", 700, "%"); prova(c, "vuoto.nc", 0, ""); prova(c, "PEZZO \\"12\\" \\u00d810.MPF", 4000001, "%");
    prova(c, "video.mp4", 20 * 1048576 + 1, "abc"); prova(c, "copia.json", 60 * 1048576, " \\n{\\"app\\""); prova(c, "copia2.json", 21 * 1048576, "\\u00ef\\u00bb\\u00bf{");
    Arrivo.file(c, "rotto", new InputStream() { int n; public int read() throws IOException { if (n++ < 100000) return 65; throw new IOException("staccato"); } }, false); di("json", Arrivo.prendi()); di("rimasti", c.list().length);
    // due file insieme: vale l'ultimo arrivato, anche se il primo finisce dopo
    final Object lucchetto = new Object(); final boolean[] via = {false};
    Thread lento = new Thread(() -> Arrivo.file(c, "primo", new InputStream() { int n; public int read() { synchronized (lucchetto) { while (!via[0]) try { lucchetto.wait(); } catch (InterruptedException e) { } } return n++ < 5 ? 65 : -1; } }, false)); lento.start(); Thread.sleep(150);
    Arrivo.file(c, "secondo", new ByteArrayInputStream(new byte[]{66}), false); synchronized (lucchetto) { via[0] = true; lucchetto.notifyAll(); } lento.join(); di("json", Arrivo.prendi()); di("pezzo", Arrivo.pezzo(0)); di("rimasti", c.list().length);
    // un file arrivato mentre la pagina prende quello di prima non lo rovina
    byte[] g = byti(2000000, "%"); Arrivo.file(c, "grande", new ByteArrayInputStream(g), true); Arrivo.prendi(); byte[] p1 = Base64.getDecoder().decode(Arrivo.pezzo(0)); Arrivo.file(c, "altro", new ByteArrayInputStream(new byte[]{67}), false); byte[] p2 = Base64.getDecoder().decode(Arrivo.pezzo(p1.length)); byte[] u = Arrays.copyOf(p1, p1.length + p2.length); System.arraycopy(p2, 0, u, p1.length, p2.length); di("uguale", Arrays.equals(g, u)); di("json", Arrivo.prendi()); di("pezzo", Arrivo.pezzo(0));
    Arrivo.foto("O0001\\nM30"); di("json", Arrivo.prendi()); di("json", Arrivo.prendi()); di("avvisi", avvisi); Arrivo.avvisa = null; Arrivo.errore("Il file non si legge: x", false); di("json", Arrivo.prendi());
  }
}
`);
    const c = spawnSync('javac', ['-encoding', 'UTF-8', '-d', d, path.join(d, 's/android/util/Base64.java'), path.join(d, 's/org/json/JSONObject.java'), path.join(d, 's/it/hich/officina/Prova.java'), path.join(R, 'android/app/src/main/java/it/hich/officina/Arrivo.java')], { encoding: 'utf8' });
    ok(c.status === 0, 'Arrivo.java non si compila: ' + c.stderr); if (c.status !== 0) return;
    const r = spawnSync('java', ['-Xmx32m', '-cp', d, 'it.hich.officina.Prova', d], { encoding: 'utf8', timeout: 60000 }), J = r.stdout.trim().split('\n');   // 32 MB di memoria: un file da 60 non la deve riempire
    const no = (e, s) => '{"errore":"' + e + '","scelto":' + s + '}', si = (n, m, s) => '{"nome":"' + n + '","misura":' + m + ',"scelto":' + s + '}';
    const atteso = ['vuoto=true', 'json=' + si('O0001.nc', 700, true), 'uguale=true', 'rimasti=0', 'json=' + si('vuoto.nc', 0, true), 'uguale=true', 'rimasti=1', 'json=' + si('PEZZO \\"12\\" Ø10.MPF', 4000001, true), 'uguale=true', 'rimasti=0', 'json=' + no('Il file è troppo grande (massimo 20 MB)', true), 'uguale=false', 'rimasti=0',
      'json=' + si('copia.json', 60 * 1048576, true), 'uguale=true', 'rimasti=0', 'json=' + si('copia2.json', 21 * 1048576, true), 'uguale=true', 'rimasti=0', 'json=' + no('Il file non si legge: staccato', false), 'rimasti=0', 'json=' + si('secondo', 1, false), 'pezzo=Qg==', 'rimasti=0', 'uguale=true', 'json=' + si('altro', 1, false), 'pezzo=Qw==', 'json={"foto":"O0001\\u000aM30"}', 'json=', 'avvisi=11', 'json=' + no('Il file non si legge: x', false)];
    atteso.forEach((x, i) => ok(J[i] === x, 'Arrivo.java, riga ' + (i + 1) + ': ' + J[i] + ' invece di ' + x)); { const e = r.stderr.split('\n').filter(x => x && !/^Picked up/.test(x)).join('\n'); if (e) ok(false, 'Arrivo.java: ' + e.slice(0, 400)); }
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
}

// ----- la pagina -----
async function pagine() {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('(pagina: saltata, manca il browser di prova)'); return; }
  const tipi = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
  const server = http.createServer((q, r) => { const f = path.join(R, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(R) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': tipi[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r); });
  await new Promise(si => server.listen(0, si)); const b = await chromium.launch(), U = 'http://127.0.0.1:' + server.address().port + '/app.html';
  const foto = await (async () => { const p = await b.newPage(); await p.setContent('<body style="margin:0;background:#fff;font:40px monospace">G0 X10</body>'); const f = await p.screenshot({ type: 'jpeg', clip: { x: 0, y: 0, width: 400, height: 300 } }); await p.close(); return f; })();
  const GRANDE = utf8(COPIA(Object.fromEntries(Array.from({ length: 22 }, (_, i) => ['f' + i, 'data:image/jpeg;base64,' + 'A'.repeat(1048576)]))));   // 22 MB: una copia con tante foto
  const attrezzi = (pg, chi) => {
    const T = {
      dove: () => pg.evaluate(() => App.attuale()), toast: () => pg.evaluate(() => document.querySelector('#toast').textContent), testo: () => pg.evaluate(() => (App.mem.apri || {}).testo || ''), schermo: () => pg.evaluate(() => document.querySelector('#schermo').textContent),
      domanda: () => pg.evaluate(() => { const d = document.querySelector('.velo.dialogo'); return d ? d.textContent : ''; }), premi: async re => { await pg.evaluate(re => { const e = [...document.querySelectorAll('.velo.dialogo button')].concat([...document.querySelectorAll('#schermo button')]).find(x => new RegExp(re).test(x.textContent.trim())); if (!e) throw new Error('manca il pulsante ' + re); e.click(); }, re); await pg.waitForTimeout(150); },
      vai: async id => { await pg.evaluate(id => { App.vai(id); }, id); await pg.waitForTimeout(200); }, metti: t => pg.evaluate(t => { Object.assign(App.sezione('apri'), { testo: t }); App.salva(); }, t),
      dice: async (m, re) => { const t = await T.toast(); ok(re.test(t), chi + ', ' + m + ': messaggio "' + t + '"'); },
      /** Aspetta che la condizione sia vera (al massimo 6 secondi). */
      fino: async (m, f, x) => { for (let i = 0; i < 60; i++) { if (await pg.evaluate(f, x)) return true; await pg.waitForTimeout(100); } ok(false, chi + ', ' + m); return false; }
    };
    pg.on('pageerror', e => ok(false, chi + ': ' + e.message)); return T;
  };
  /** Le stesse cose devono succedere con un file mandato al telefono e con uno trascinato sul PC. arriva(nome, byte) */
  const giro = async (pg, chi, T, arriva) => {
    await arriva('O0012.nc', latino(PROG.replace('PROVA', 'PIÙ Ø10'))); ok(await T.dove() === 'apri' && await T.testo() === PROG.replace('PROVA', 'PIÙ Ø10'), chi + ', programma: ' + await T.dove() + ' ' + JSON.stringify((await T.testo()).slice(0, 40)));
    // un file solo aperto si sostituisce; un testo cambiato a mano no, prima si chiede
    await arriva('O0013.nc', utf8(PROG.replace('O0012', 'O0013'))); ok(!(await T.domanda()) && /O0013/.test(await T.testo()), chi + ', secondo file: ' + await T.domanda());
    await T.metti('G0 X1 (SCRITTO A MANO)'); await T.vai('calcoli'); await arriva('O0012.nc', utf8(PROG)); ok(/c'è già un testo/.test(await T.domanda()) && await T.dove() === 'calcoli', chi + ', testo scritto a mano: non chiede'); await T.premi('^Annulla$'); ok(await T.testo() === 'G0 X1 (SCRITTO A MANO)' && await T.dove() === 'calcoli', chi + ', Annulla: ' + await T.testo());
    await arriva('O0012.nc', utf8(PROG)); await T.premi('^Sostituisci$'); ok(await T.testo() === PROG && await T.dove() === 'apri', chi + ', Sostituisci: ' + (await T.testo()).slice(0, 30));
    // disegni
    await arriva('pezzo.dxf', latino(DXF)); ok(await T.dove() === 'cad' && await pg.evaluate(() => App.mem.cad.entita.length === 1 && App.mem.cad.entita[0].cx === 7), chi + ', DXF: ' + await T.dove() + ' ' + await pg.evaluate(() => JSON.stringify(App.mem.cad.entita).slice(0, 90)));
    await arriva('altro.dxf', latino(DXF.replace('\n7\n', '\n8\n'))); ok(/c'è già un disegno/.test(await T.domanda()), chi + ', secondo DXF: non chiede'); await T.premi('^Annulla$'); ok(await pg.evaluate(() => App.mem.cad.entita[0].cx === 7), chi + ', secondo DXF, Annulla'); await arriva('altro.dxf', latino(DXF.replace('\n7\n', '\n8\n'))); await T.premi('^Sostituisci$'); ok(await pg.evaluate(() => App.mem.cad.entita.length === 1 && App.mem.cad.entita[0].cx === 8), chi + ', secondo DXF, Sostituisci: ' + await pg.evaluate(() => JSON.stringify(App.mem.cad.entita).slice(0, 90)));
    // utensili e copie dei dati
    await arriva('utensili.json', utf8(UTENSILI)); ok(await T.dove() === 'scambio' && /1 utensili/.test(await T.schermo()), chi + ', utensili: ' + await T.dove()); await T.premi('^Importa$'); ok(await pg.evaluate(() => (App.mem.tabellaUt || []).some(u => String(u.t) === '7')), chi + ', utensili non presi');
    await arriva('copia.json', utf8(COPIA())); ok(await T.dove() === 'ripristino' && /1 programmi/.test(await T.schermo()), chi + ', copia: ' + await T.dove());
    // quello che non si apre: si dice perche e si resta dove si era
    await T.vai('calcoli'); for (const [n, d, re] of [['a.pdf', latino('%PDF-1.7\n1 0 obj'), /PDF/], ['a.dwg', latino('AC1032\0\0\0'), /DXF/], ['a.step', latino('ISO-10303-21;\nHEADER;'), /DXF/], ['a.zip', latino('PK\x03\x04' + rumore(900)), /non si apre qui/], ['altro.json', utf8('{"a":1}'), /./]]) { await pg.evaluate(() => { document.querySelector('#toast').textContent = ''; }); await arriva(n, d); await T.dice(n, re); ok(await T.dove() === 'calcoli', chi + ', ' + n + ': va in ' + await T.dove()); }
    await arriva('lettera.txt', utf8(LETTERA)); ok(/Non sembra un programma/.test(await T.domanda()), chi + ', lettera: non chiede'); await T.premi('^Annulla$'); ok(await T.dove() === 'calcoli', chi + ', lettera, Annulla: ' + await T.dove()); await arriva('lettera.txt', utf8(LETTERA)); await T.premi('^Apri lo stesso$'); ok(await T.testo() === LETTERA, chi + ', lettera aperta lo stesso: ' + (await T.testo()).slice(0, 30));
    // una copia con tante foto, piu di 20 MB
    await arriva('copia-grande.json', GRANDE); await T.fino('copia da 22 MB: non si apre', () => App.attuale() === 'ripristino' && /22 foto/.test(document.querySelector('#schermo').textContent));
  };
  /** Il nome del file aperto resta, finche nel testo c'e quel programma. */
  const nomi = async (pg, chi, T, arriva, ultimo) => {
    const esce = async (n, d) => { await arriva(n, d); await T.premi('^Listato$'); await T.premi('File .nc'); return ultimo(); };
    ok(await esce('PEZZO 12.MPF', utf8(PROG)) === 'PEZZO 12.MPF', chi + ', nome del file aperto: ' + await ultimo()); await T.premi('^Tieni$'); const v = await pg.evaluate(() => App.mem.salvati[0]); ok(v.nomeAperto === 'PEZZO 12.MPF' && v.nome === 'O0012', chi + ', tenuto: ' + JSON.stringify([v.nome, v.nomeAperto]));
    await pg.evaluate(() => { App.param.listato = App.daArchivio(App.mem.salvati[0]); App.vai('listato'); }); await pg.waitForTimeout(150); await T.premi('File .nc'); ok(await ultimo() === 'PEZZO 12.MPF', chi + ', riaperto da Programmi salvati: ' + await ultimo());
    await T.vai('apri'); await pg.evaluate(t => { const v = App.sezione('apri'); v.testo = t; App.salva(); App.vai('apri'); }, PROG.replace('X50.', 'X55.')); await pg.waitForTimeout(150); await T.premi('^Listato$'); await T.premi('File .nc'); ok(await ultimo() === 'PEZZO 12.MPF', chi + ', stesso programma corretto: ' + await ultimo());
    await pg.evaluate(t => { const v = App.sezione('apri'); v.testo = t; App.salva(); App.vai('apri'); }, PROG.replace('O0012', 'O0077')); await pg.waitForTimeout(150); await T.premi('^Listato$'); await T.premi('File .nc'); ok(await ultimo() === 'O0077.nc', chi + ', un altro programma incollato: ' + await ultimo());
    ok(await pg.evaluate(() => App.nomeFile({ righe: [], nome: 'O0012', nomeAperto: 'PEZZO 12.MPF' }, true) === 'PEZZO_12.MPF' && App.nomeFile({ righe: [], nome: 'O0012', nomeAperto: 'pezzo.txt' }, true) === 'O0012.nc'), chi + ', nome mandato alla macchina: ' + await pg.evaluate(() => App.nomeFile({ righe: [], nome: 'O0012', nomeAperto: 'pezzo.txt' }, true)));
  };
  // un telefono finto: come Arrivo.java, il file aspetta e si prende a pezzi
  const ANDROID = () => {
    window.__salvati = []; const s = (n, t) => { window.__salvati.push(n); return 'Salvato in Download/CNC Toolbox/' + n; }, A = { attesa: null, file: null, aperto: null }; window.__letture = 0;
    window.__arriva = (nome, b64, scelto) => { A.file = b64; A.attesa = JSON.stringify({ nome, misura: atob(b64).length, scelto: !!scelto }); if (window.__ricevuto) window.__ricevuto(); };
    window.__arrivaJSON = x => { A.attesa = JSON.stringify(x); if (window.__ricevuto) window.__ricevuto(); };
    window.Android = { copia: () => true, schermoAcceso() { }, vibra() { }, orientamento() { }, statoFile: () => 'no', salvaFile: s, sostituisciFile: s, salvaIn: s, condividiFile: s, scegliFile() { window.__chiesto = true; }, inAttesa: () => { const a = A.attesa; A.attesa = null; A.aperto = A.file; return a || ''; },
      pezzoFile: da => { window.__letture++; return A.aperto.substr(da / 3 * 4, 400000); }, leggiFoto() { }, leggiImmagine: d => { window.__letta = d; } };
    let x = null; try { x = JSON.parse(sessionStorage.getItem('prima') || 'null'); } catch (e) { /* pagina vuota */ } if (x) { sessionStorage.removeItem('prima'); if (x.foto) window.__arrivaJSON(x); else window.__arriva(x.nome, x.b64, x.scelto); }   // arrivato prima della pagina
    if (x && x.presto) { let f; Object.defineProperty(window, '__ricevuto', { configurable: true, get: () => f, set: v => { f = v; Promise.resolve().then(v); } }); }   // Android chiama appena puo: dopo uno script qualunque, con la pagina a meta
  };
  const telefono = async () => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, locale: 'it-IT' }), pg = await ctx.newPage(), T = attrezzi(pg, 'telefono'); await ctx.addInitScript(ANDROID); await pg.goto(U); await pg.waitForTimeout(400);
    const arriva = async (n, d, scelto) => { await pg.evaluate(([n, d, s]) => { window.__arriva(n, d, s); }, [n, d.toString('base64'), scelto]); await pg.waitForTimeout(d.length > 1e6 ? 400 : 200); };
    // arrivato quando l'app era chiusa: la pagina lo trova appena aperta; lo stesso per un file scelto e per una foto letta, se intanto il telefono aveva chiuso l'app
    const daCapo = async x => { await pg.evaluate(x => { sessionStorage.setItem('prima', JSON.stringify(x)); }, x); await pg.goto('about:blank'); await pg.goto(U); await pg.waitForTimeout(400); };
    await daCapo({ nome: 'O0012.nc', b64: utf8(PROG).toString('base64') }); ok(await T.dove() === 'apri' && await T.testo() === PROG, 'telefono, app chiusa: ' + await T.dove()); await daCapo({ nome: 'x.dxf', b64: latino(DXF).toString('base64'), scelto: true }); ok(await T.dove() === 'cad', 'telefono, file scelto e app richiusa: ' + await T.dove());
    await daCapo({ foto: '1 %\n2 O0007 (LETTO)\n3 G0 X1O\n4 M30' }); ok(await T.dove() === 'apri' && /O0007 \(LETTO\)\nG0 X10\nM30/.test(await T.testo()), 'telefono, foto letta e app richiusa: ' + JSON.stringify(await T.testo()));
    // pronto mentre la pagina si sta ancora caricando (un file in rete ci mette qualche secondo): non si perde
    await pg.evaluate(() => { App.mem.apri = {}; App.salvaOra(); }); await daCapo({ nome: 'O0012.nc', b64: utf8(PROG).toString('base64'), presto: true }); ok(await T.dove() === 'apri' && await T.testo() === PROG, 'telefono, file pronto prima della pagina: ' + await T.dove() + ' ' + JSON.stringify((await T.testo()).slice(0, 20)));
    // da un messaggio: solo testo, senza nome
    await pg.evaluate(() => { App.mem.apri = {}; App.mem.cad = {}; App.salva(); }); await arriva('', utf8(PROG)); ok(await T.testo() === PROG && !(await pg.evaluate(() => App.mem.apri.file)), 'telefono, testo di un messaggio');
    await giro(pg, 'telefono', T, arriva); ok(await pg.evaluate(() => window.__letture > 20), 'telefono: il file grande non e stato preso a pezzi');
    // scelto dalla schermata: si sostituisce senza chiedere, il testo e davanti agli occhi
    await T.vai('apri'); await T.metti('G0 X1 (MIO)'); await T.premi('Scegli un file'); ok(await pg.evaluate(() => window.__chiesto), 'telefono: non apre la scelta'); await arriva('O0012.nc', utf8(PROG), true); ok(!(await T.domanda()) && await T.testo() === PROG, 'telefono, file scelto: ' + await T.domanda());
    await nomi(pg, 'telefono', T, arriva, () => pg.evaluate(() => window.__salvati[window.__salvati.length - 1]));
    // memoria rovinata: un nome che non e un testo non ferma niente
    await arriva('O0012.nc', utf8(PROG)); if (await T.domanda()) await T.premi('^Sostituisci$'); await pg.evaluate(() => { App.mem.apri.file.nome = 5; }); await T.premi('^Listato$'); await T.premi('File .nc'); ok(await pg.evaluate(() => window.__salvati[window.__salvati.length - 1]) === 'O0012.nc', 'telefono, nome rovinato');
    await pg.evaluate(() => { App.param.listato = App.daArchivio(Object.assign({}, App.mem.salvati[0], { nomeAperto: { a: 1 } })); App.vai('listato'); }); await pg.waitForTimeout(150); await T.premi('File .nc'); ok(await pg.evaluate(() => window.__salvati[window.__salvati.length - 1]) === 'O0012.nc', 'telefono, nome rovinato in un programma salvato');
    // errori e foto
    await pg.evaluate(() => window.__arrivaJSON({ errore: 'Il file non si legge: x', scelto: false })); await T.dice('errore', /non si legge/);
    await T.metti(PROG); await pg.evaluate(() => { App.mem.apri.impronta = App.hash(App.mem.apri.testo); }); await arriva('foto.jpg', foto); ok(/Che cosa c'è nella foto/.test(await T.domanda()), 'telefono, foto: non chiede che cosa e'); await T.premi('programma'); await T.fino('foto di un programma: non la legge', () => /^data:image\/jpeg/.test(window.__letta || ''));
    // il numero di riga dello schermo e il programma sono due scritte alla stessa altezza; quelle in verticale non contano
    await pg.evaluate(() => window.__righeLette({ w: 400, h: 300, righe: [{ t: 'O0009', x: 40, y: 12, w: 80, h: 20, r: 0 }, { t: 'M30', x: 40, y: 72, w: 50, h: 20, r: 0 }, { t: '1', x: 5, y: 10, w: 10, h: 20, r: 0 }, { t: 'G0 X10', x: 40, y: 41, w: 90, h: 20, r: 0 }, { t: '2', x: 5, y: 40, w: 10, h: 20, r: 0 }, { t: 'MARCA', x: 300, y: 5, w: 20, h: 200, r: 90 }] })); await pg.waitForTimeout(250);
    ok(await T.dove() === 'apri' && await T.testo() === 'O0009\nG0 X10\nM30' && /Letto dalla foto/.test(await T.schermo()), 'telefono, foto di un programma: ' + JSON.stringify(await T.testo()));
    await arriva('foto.jpg', foto); await T.premi('disegno'); await T.fino('foto di un disegno: non la apre', () => App.attuale() === 'dalDisegno' && !!App.mem.dalDisegno.foto);
    await arriva('foto.jpg', foto); await T.premi('^Annulla$'); ok(await T.dove() === 'dalDisegno' && !(await T.domanda()), 'telefono, foto, Annulla');
    await ctx.close();
  };
  const pc = async () => {
    const ctx = await b.newContext({ viewport: { width: 1100, height: 800 }, locale: 'it-IT', acceptDownloads: true }), pg = await ctx.newPage(), T = attrezzi(pg, 'PC'); await ctx.addInitScript(() => { Object.defineProperty(window, 'launchQueue', { value: { setConsumer: f => { window.__lancia = f; } } }); }); await pg.goto(U); await pg.waitForTimeout(400); let ultimo = ''; pg.on('download', d => { ultimo = d.suggestedFilename(); });
    // trascinato sopra quello che c'e in mezzo alla pagina, anche l'editor dei programmi
    const arriva = async (n, d) => {
      const r = await pg.evaluate(async ([n, d]) => {
        const s = atob(d), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); const dt = new DataTransfer(); dt.items.add(new File([b], n)); const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2) || document.body, fai = t => { const v = new DragEvent(t, { bubbles: true, cancelable: true, dataTransfer: dt }); e.dispatchEvent(v); return v.defaultPrevented; };
        const sopra = fai('dragover'), velo = !!document.querySelector('.lascia-qui'), giu = fai('drop'); return { sopra, velo, giu, resta: !!document.querySelector('.lascia-qui') };
      }, [n, d.toString('base64')]); ok(r.sopra && r.velo && r.giu && !r.resta, 'PC, ' + n + ' trascinato: ' + JSON.stringify(r)); await pg.waitForTimeout(d.length > 1e6 ? 500 : 250);
    };
    await giro(pg, 'PC', T, arriva); await nomi(pg, 'PC', T, arriva, async () => { await pg.waitForTimeout(200); return ultimo; });
    // un testo trascinato dentro la pagina non c'entra; il file che esce dalla pagina toglie la scritta
    ok(await pg.evaluate(() => { const dt = new DataTransfer(); dt.setData('text/plain', 'G0'); const v = new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }); document.body.dispatchEvent(v); return !v.defaultPrevented && !document.querySelector('.lascia-qui'); }), 'PC: un testo trascinato viene preso per un file');
    await pg.evaluate(() => { const dt = new DataTransfer(); dt.items.add(new File(['x'], 'x')); document.body.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt })); }); await pg.waitForTimeout(900); ok(!(await pg.$('.lascia-qui')), 'PC: il file e uscito dalla pagina e la scritta resta');
    // aperto dall'app installata, e una foto (sul PC non si legge: va nel disegno)
    await pg.evaluate(t => window.__lancia({ files: [{ getFile: async () => new File([t], 'O0050.nc') }] }), PROG.replace('O0012', 'O0050')); await pg.waitForTimeout(250); if (await T.domanda()) await T.premi('^Sostituisci$'); ok(/O0050/.test(await T.testo()), 'PC, Apri con: ' + (await T.testo()).slice(0, 20));
    // le scorciatoie dell'icona con l'app gia aperta: la finestra resta quella e la schermata cambia; senza scorciatoia si resta dove si era
    await T.vai('calcoli'); await pg.evaluate(u => window.__lancia({ targetURL: u, files: [] }), U); await pg.waitForTimeout(150); ok(await T.dove() === 'calcoli', 'PC, app riaperta dall\'icona: ' + await T.dove());
    await pg.evaluate(u => window.__lancia({ targetURL: u + '#cad', files: [] }), U); await pg.waitForTimeout(150); ok(await T.dove() === 'cad', 'PC, scorciatoia CAD con l\'app aperta: ' + await T.dove());
    ok(await pg.evaluate(async u => { const e = document.querySelector('#schermo').firstChild; await window.__lancia({ targetURL: u + '#cad', files: [] }); await new Promise(ok => setTimeout(ok, 100)); return e === document.querySelector('#schermo').firstChild; }, U), 'PC, scorciatoia della schermata gia aperta: la ridisegna');
    await arriva('foto.jpg', foto); await T.fino('foto: non la apre', () => App.attuale() === 'dalDisegno' && !!App.mem.dalDisegno.foto);
    // troppo grande: si dice, senza leggerlo
    await pg.evaluate(() => { const dt = new DataTransfer(); dt.items.add(new File([new Uint8Array(21 * 1048576)], 'video.mp4')); document.body.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt })); }); await pg.waitForTimeout(300); await T.dice('file enorme', /troppo grande/);
    await ctx.close();
  };
  // ogni scritta nuova e tradotta e sta nello schermo
  const lingue = async () => {
    for (const [l, k] of [['de', 'de-DE'], ['ar', 'ar-EG'], ['ja', 'ja-JP']]) {
      const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, locale: k }), pg = await ctx.newPage(), T = attrezzi(pg, l); await ctx.addInitScript(ANDROID); await pg.goto(U); await pg.waitForTimeout(500);
      const guarda = async (m, t) => ok(t.trim() && !/(^|[\s(:])(il|della|non|che|alla|senza|come|sulla|per|qui|file|disegno|programma)(?=[\s,.;:)]|$)/i.test(t.replace(/CNC Toolbox/g, '')), l + ', ' + m + ' in italiano: ' + t), arriva = async (n, d) => { await pg.evaluate(([n, d]) => { window.__arriva(n, d); }, [n, d.toString('base64')]); await pg.waitForTimeout(200); };
      for (const [n, d] of [['a.pdf', latino('%PDF-1.7')], ['a.dwg', latino('AC1032\0\0')], ['a.zip', latino('PK\x03\x04' + rumore(900))]]) { await arriva(n, d); await guarda(n, await T.toast()); }
      for (const [n, d] of [['lettera.txt', utf8('Hallo\nDas ist ein Brief.')], ['foto.jpg', foto]]) { await arriva(n, d); await guarda(n, await T.domanda()); ok(await pg.evaluate(() => [...document.querySelectorAll('.velo.dialogo .pul')].every(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.height >= 40; })), l + ', ' + n + ': pulsanti fuori dallo schermo'); await pg.keyboard.press('Escape'); await pg.waitForTimeout(100); }
      await T.metti('G0 X1'); await arriva('O0012.nc', utf8(PROG)); await guarda('sostituire il programma', await T.domanda()); await pg.keyboard.press('Escape'); await arriva('a.dxf', latino(DXF)); await arriva('a.dxf', latino(DXF)); await guarda('sostituire il disegno', await T.domanda()); await ctx.close();
    }
  };
  await Promise.all([telefono(), pc(), lingue()]); await b.close(); server.close();
}
arrivo();
pagine().then(() => { if (errori.length) { console.log('ERRORI: ' + errori.length); process.exit(1); } console.log('OK ricevi: ogni file nella sua schermata'); }).catch(e => { console.error(e); process.exit(1); });
