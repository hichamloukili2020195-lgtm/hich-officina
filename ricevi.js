// ===== CNC Toolbox: un file arrivato da fuori (Condividi o Apri con del telefono, trascinato sulla pagina, aperto dall'app installata sul PC) va nella schermata giusta =====
(function (radice) {
  'use strict';
  const O = typeof module !== 'undefined' && module.exports ? require('./iso.js') : radice.Officina;

  // una riga di programma: parola del codice con il suo numero, commento, variabile, sottoprogramma, oppure il linguaggio a frasi (5 L X+10 Y+20 FMAX)
  const RIGA = /^\s*(?:\/\d?\s*)?(?:[%$(;]|<[A-Z]?\d+>|[#:&]\d|(?:N\s*\d+\s*)?(?:[A-Z]\s*=?\s*[-+]?\s*[\d.#[]|[A-Z]\s*=\s*(?:AC|IC|R)|(?:IF|WHILE|GOTO|END|DO|DEF|PROC|CYCLE|CALL|MCALL|MSG|STOPRE|EXTERN|TRANS|ROT|POCKET|HOLES|DIAM\w*|LIMS|WORKPIECE)\b))|^\s*\d+\s+(?:BEGIN|END)\s+PGM\b|^\s*\d+\s+(?:BLK|TOOL|LBL|CALL|CYCL|FN|STOP|CC|CR|CT|CP|LP|LN|L|C|M|Q)\b/i;
  const FOTO = [['jpeg', /^\xff\xd8\xff/], ['png', /^\x89PNG\r\n/], ['webp', /^RIFF[^]{4}WEBP/], ['gif', /^GIF8\d/], ['bmp', /^BM[^]{4}\0\0\0\0/], ['heic', /^[^]{4}ftyp(?:hei[cfsx]|hevc|mif1|msf1)/], ['avif', /^[^]{4}ftypavi[fs]/]];
  /**
   * Che cos'e un file, guardando dentro: il nome spesso manca o dice altro (O0001, documento.bin). Ritorna {tipo, testo, tabella}:
   * 'programma', 'dxf', 'dati' (JSON: copia, utensili, macro, materiali), 'foto', 'testo' = si legge ma non sembra un programma, 'disegno' = disegno di un altro formato, 'pdf', 'altro' = non e testo.
   */
  function tipoFile(b, lingua) {
    const n = Math.min(b.length, 4000), testa = String.fromCharCode.apply(null, b.subarray(0, 90));
    const f = FOTO.find(x => x[1].test(testa)); if (f) return { tipo: 'foto', mime: 'image/' + f[0] };
    if (/^\s*%PDF-\d/.test(testa)) return { tipo: 'pdf' };
    // disegni che qui non si leggono: DWG, STEP, IGES, STL, DXF binario
    if (/^AC10\d\d|^\s*ISO-10303-21|^\w+ Binary DXF|^.{72}S {0,6}1\b/.test(testa) || (b.length > 84 && b.length === 84 + 50 * (b[80] + b[81] * 256 + b[82] * 65536 + b[83] * 16777216))) return { tipo: 'disegno' };
    let strani = 0; for (let i = 0; i < n; i++) if (b[i] && (b[i] < 9 || (b[i] > 13 && b[i] < 32))) strani++;
    if (strani > 8 + n * 0.02 && !(b[0] + b[1] === 509)) return { tipo: 'altro' };   // un programma compresso, un documento, un video. FF FE o FE FF: testo Unicode
    const r = O.testoDaByte(b, lingua), t = r.testo.trimStart(), righe = t.slice(0, 20000).split('\n').filter(x => x.trim()).slice(0, 200), con = tipo => ({ tipo, testo: r.testo, tabella: r.tabella });
    if (/^[[{]/.test(t)) { try { JSON.parse(t); return con('dati'); } catch (e) { /* non e JSON */ } }
    if (/^solid\b[^]{0,400}\bfacet normal\b/.test(t)) return { tipo: 'disegno' };
    if (/^(?:999\s*\n[^\n]*\n\s*)*0\s*\n\s*SECTION\b/i.test(t)) return con('dxf');
    return con(righe.length && righe.filter(x => RIGA.test(x)).length >= righe.length * 0.4 ? 'programma' : 'testo');
  }
  O.tipoFile = tipoFile;
  if (typeof module !== 'undefined' && module.exports) { module.exports = O; return; }

  // ----- nella pagina -----
  const A = radice.App, el = A.el;
  const MOTIVI = {
    disegno: 'I disegni si aprono in DXF: esporta questo in DXF dal programma che lo ha fatto.',
    pdf: 'Un PDF non si apre qui: esporta il disegno in DXF, oppure fanne una foto.',
    altro: 'Questo file non si apre qui: servono un programma, un disegno DXF, una foto o una copia dell\'app.'
  };
  /** Le righe lette da una foto (testo e posizione) in fila dall'alto: i pezzi alla stessa altezza, come il numero di riga e il programma, stanno nella stessa riga. */
  function inFila(righe) {
    const R = righe.filter(x => x.r !== 90).map(x => ({ t: x.t, x: x.x, y: x.y + x.h / 2, h: x.h })).sort((a, b) => a.y - b.y), out = [];
    R.forEach(x => { const u = out[out.length - 1]; if (u && Math.abs(x.y - u.y) <= Math.max(4, u.h * 0.55)) u.v.push(x); else out.push({ y: x.y, h: x.h, v: [x] }); });
    return out.map(u => u.v.sort((a, b) => a.x - b.x).map(x => x.t).join(' ')).join('\n');
  }
  /** Una foto: e un disegno da cui prendere le quote o lo schermo di una macchina col programma? Lo sa solo chi la manda. */
  async function apriFoto(b, tipo) {
    const foto = new Blob([b], { type: tipo }), che = A.ANDROID && A.ANDROID.leggiImmagine ? await A.scegli('Che cosa c\'è nella foto?', [['disegno', 'Un disegno: leggo le quote'], ['programma', 'Un programma: leggo le righe']]) : 'disegno';
    if (che === 'programma') {
      if (!await A.lasciaTesto()) return false;
      A.avviso('Leggo il file…');
      const dato = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsDataURL(foto); });
      radice.__righeLette = (r, errore) => {
        radice.__righeLette = null; const t = r ? inFila(r.righe || []) : '';
        if (!t.trim()) { A.avviso(errore || 'Nella foto non ho trovato testo'); return; }
        A.param.fotoLetta = t; A.vai('apri');
      };
      A.ANDROID.leggiImmagine(await A.perLettura(dato, 2600)); return true;
    }
    if (!che) return false;
    const S = A.sezione('dalDisegno');
    if (S.foto && ((S.quote || []).length || S.prof) && !await A.conferma('Sostituire il disegno?', 'In "Dal disegno al pezzo" c\'è già una foto con le sue quote: aprendo questa si perdono.', 'Sostituisci', true)) return false;
    A.param.fotoDisegno = foto; A.vai('dalDisegno'); return true;
  }
  /**
   * Apre un file nella schermata giusta: copia dei dati, utensili, macro e materiali, disegno DXF, foto; se no e un programma.
   * b = i suoi byte; qui = l'ha scelto chi e gia in "Controlla un programma": il testo che vede si sostituisce senza chiedere. Falso: non si e aperto niente.
   */
  A.apriFile = async function (nome, b, qui) {
    if (b.length > 1e6) { A.avviso('Leggo il file…'); await new Promise(ok => setTimeout(ok, 60)); }   // un file grande vuole qualche secondo: prima si vede il messaggio
    const f = O.tipoFile(b, radice.Lingua ? radice.Lingua.corrente : 'it'), t = f.testo;
    if (MOTIVI[f.tipo]) { A.avviso(MOTIVI[f.tipo]); return false; }
    if (f.tipo === 'foto') return apriFoto(b, f.mime);
    if (f.tipo === 'dati') {
      const d = O.leggiFileDati(t); if (d.errore) { A.avviso(d.errore); return false; }
      if (d.tipo === 'copia') { A.param.copia = O.leggiCopia(t); A.vai('ripristino'); } else { A.param.scambio = t; A.vai('scambio'); }
      return true;
    }
    if (f.tipo === 'dxf') {
      if (A.cadOccupato() && !await A.conferma('Sostituire il disegno?', 'Nel CAD c\'è già un disegno: aprendo il file si perde.', 'Sostituisci', true)) return false;
      A.param.dxf = t; A.vai('cad'); return true;
    }
    if (f.tipo === 'testo' && !qui && !await A.conferma('Non sembra un programma', 'Nel file non trovo righe di programma né un disegno DXF.', 'Apri lo stesso')) return false;
    return A.apriTesto({ testo: t, tabella: f.tabella, nome, senza: qui });
  };

  // un file trascinato sulla pagina (PC): prima il browser usciva dall'app per aprirlo lui
  const leggi = x => A.byteDiFile(x).then(b => (b ? A.apriFile(x.name, b) : false));
  let velo = null, tempo = 0;
  const conFile = e => e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files'), via = () => { clearTimeout(tempo); if (velo) velo.remove(); velo = null; };
  addEventListener('dragover', e => {
    if (!conFile(e)) return;
    e.preventDefault(); e.dataTransfer.dropEffect = 'copy';
    if (!velo) document.body.appendChild(velo = el('div', { class: 'lascia-qui', 'aria-hidden': 'true' }, [el('b', { testo: 'Lascia qui il file: programma, disegno DXF, foto o copia' })]));
    clearTimeout(tempo); tempo = setTimeout(via, 700);   // finche il file e sopra la pagina arriva di continuo
  }, true);
  addEventListener('drop', e => { via(); if (!conFile(e)) return; e.preventDefault(); e.stopPropagation(); const x = e.dataTransfer.files[0]; if (x) leggi(x); }, true);

  document.addEventListener('DOMContentLoaded', () => {
    // l'app installata sul PC: "Apri con" (manifest.webmanifest, file_handlers) e le scorciatoie dell'icona, che se l'app e gia aperta arrivano qui e non cambiano da sole la schermata
    if (radice.launchQueue && radice.launchQueue.setConsumer) radice.launchQueue.setConsumer(async p => {
      if (p.files && p.files.length) { leggi(await p.files[0].getFile()); return; }
      const id = String(p.targetURL || '').split('#')[1]; if (id && A.schermi[id] && A.attuale() !== id) A.vai(id);
    });
    radice.__ricevuto = A.ricevuto; A.ricevuto();   // il telefono: un file mandato da un'altra app puo essere arrivato prima della pagina
  });
})(typeof self !== 'undefined' ? self : this);
