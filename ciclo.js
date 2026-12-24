// ===== Hich-Officina: ciclo di lavoro proposto e quote lette da un disegno (senza interfaccia) =====
// Dal pezzo descritto a misure (albero da tornio o piastra da fresa) si propone la sequenza completa delle lavorazioni,
// con i dati di taglio del materiale, gli utensili della tabella e l'ordine di officina. Tutto da controllare.
(function (radice) {
  'use strict';
  const O = typeof module !== 'undefined' && module.exports ? require('./calcoli.js') : radice.Officina;
  if (typeof module !== 'undefined' && module.exports) require('./filetti.js');
  const r3 = x => Math.round(x * 1000) / 1000;
  const giriDa = O.giriArrot;

  /** Numero proposto quando l'utensile non e in tabella: mai un posto gia occupato da un altro. I numeri fino a 12 sono le
   *  proposte di serie, quindi al posto di uno occupato si prende uno libero sopra il 12 (sempre lo stesso a parita di tabella). */
  function propostoLibero(tab, proposto) {
    const occ = new Set((tab || []).map(u => Number(u.t)));
    if (!occ.has(proposto)) return proposto;
    let k = 0, n = 13;
    for (let i = 1; i < proposto; i++) if (occ.has(i)) k++;
    for (; ; n++) if (!occ.has(n) && k-- === 0) return n;
  }
  /** Numero T dalla tabella utensili (stesso tipo e diametro; per i maschi anche il passo), altrimenti quello proposto. */
  function trovaT(tab, tipi, d, proposto, note, passo) {
    const u = (tab || []).find(x => tipi.includes(x.tipo) && (!(d > 0) || Math.abs(Number(x.d) - d) < 0.05) && !(passo > 0 && Number(x.passo) > 0 && Math.abs(Number(x.passo) - passo) > 0.001));
    if (u) return Number(u.t);
    const t = propostoLibero(tab, proposto);
    note.daControllare.add(t);
    return t;
  }
  /** A cosa serve un utensile da tornio della tabella: dal tipo, o dal nome se il tipo e generico. */
  function usoTornio(u) {
    const testo = String(u.nome || '') + ' ' + String(u.note || '');
    const interno = u.tipo === 'bareno' || /intern|\bint\b|bareno|boring/i.test(testo);
    const uso = u.tipo === 'insertoFil' || /filett|thread/i.test(testo) ? 'filetto' : u.tipo === 'lamaGole' || /\bgol[ae]\b|\blama\b|tronc|groov|\bpart(ing|[- ]?off)/i.test(testo) ? 'gola' : 'sgrossa';
    if (uso === 'gola' && /frontal|\bface/i.test(testo)) return 'golaFrontale';
    return uso + (interno ? 'Int' : '');
  }
  /** Numero T per una lavorazione da tornio (sgrossa, gola, filetto, sgrossaInt, golaInt, filettoInt, golaFrontale): un inserto
   *  da sgrossare non fa gole ne filetti, quindi se manca quello giusto si propone un numero libero. */
  function trovaTornio(tab, uso, proposto, note) {
    const L = (tab || []).filter(u => /^(inserto|insertoFin|insertoFil|lamaGole|bareno)$/.test(u.tipo) && usoTornio(u) === uso);
    const u = L.find(x => x.tipo !== 'insertoFin') || L[0];
    if (u) return Number(u.t);
    const t = propostoLibero(tab, proposto);
    note.daControllare.add(t);
    return t;
  }
  /** Che utensile usa una fase del tornio (per non dare lo stesso numero a due utensili diversi). */
  const GRUPPO_TORNIO = { sfacciatura: 'esterno', sgrossatura: 'esterno', profilo: 'esterno', interna: 'bareno', profiloInterno: 'bareno' };
  const chiaveTornio = f => (GRUPPO_TORNIO[f.op] || f.op) + (f.op === 'foratura' ? '|' + r3(Number(f.c.dpunta)) : f.op === 'filetto' || f.op === 'filettoInt' ? '|' + (f.c.ang || 60) : '');
  /** Due utensili diversi non possono avere lo stesso numero: si rinumera il secondo (i numeri della tabella restano). */
  function rinumera(fasi, tab, chiave) {
    const chiaveUt = chiave || (f => { const tp = f.op === 'fori' ? f.tipoUt || 'puntaMD' : f.c.utTipo || 'fresa'; return tp + '|' + (tp === 'smussatore' ? 'S' : r3(Number(f.c.d))) + (tp === 'maschio' ? 'x' + (f.c.passo || '') : ''); });
    const perT = new Map(), perChiave = new Map(), occ = (tab || []).map(u => Number(u.t));
    fasi.forEach(f => { const k = chiaveUt(f), t = Number(f.c.t); if (!perT.has(t)) { perT.set(t, k); if (!perChiave.has(k)) perChiave.set(k, t); } });
    fasi.forEach(f => {
      const k = chiaveUt(f), t = Number(f.c.t);
      if (perT.get(t) === k || (chiave && occ.includes(t))) return;   // tornio: un utensile della tabella puo fare piu lavori (gola e troncatura)
      let nt = perChiave.get(k);
      if (nt === undefined) { nt = Math.max(6, ...Array.from(perT.keys())) + 1; while (occ.includes(nt)) nt++; perT.set(nt, k); perChiave.set(k, nt); }
      f.c.t = nt; f.titolo = String(f.titolo).replace(/ T\d+(?= |$)/, ' T' + nt);
    });
  }
  const mancano = (fasi, tab) => new Set(fasi.map(f => Number(f.c.t)).filter(t => !(tab || []).some(u => Number(u.t) === t)));

  // ----- quote lette da un disegno -----
  /**
   * Cerca le quote nel testo letto da una foto di disegno.
   * Ritorna [{tipo:'diametro'|'filetto'|'lunghezza'|'smusso'|'raggio'|'fori'|'tolleranza', testo, valore, ...}]
   */
  function estraiQuote(testo) {
    const out = [], visti = new Set();
    const metti = q => { const k = q.tipo + '|' + q.testo; if (!visti.has(k)) { visti.add(k); out.push(q); } };
    let t = String(testo || '').replace(/\r/g, '').replace(/[⌀Ø∅øΦφФ]/g, 'Ø').replace(/(\d),(\d)/g, '$1.$2');
    // tolleranze geometriche (riquadri con il simbolo e i riferimenti): non sono quote del pezzo
    if (/[⌖⊕◎⌯⏥⌭]/.test(t) || (/Ø\s*0\.\d+/.test(t) && /(?:^|\s)[A-F](?:\s+[A-F])*\s*$/.test(t.trim()))) return out;
    // quote di riferimento tra parentesi e scostamenti tra parentesi: si tolgono
    t = t.replace(/\(\s*\d+(?:\.\d+)?\s*\)/g, ' ').replace(/\(\s*[+\-±][^)]*\)?/g, ' ');
    let m;
    // fori ripetuti: 4xØ8.5, 6 x M8, 4 fori Ø9, N°4 Fori Ø13, N°2 Fori spina Ø 10 H7, n.4 fori M10
    const reFori = /(?:[Nn]\s*°\s*|[Nn]\.\s*|[Nn]r\.?\s*)?(\d{1,3})\s*(?:x|X|×|[Ff]ori|FORI|pz)[^Ø\d\n]{0,30}?(Ø\s*\d+(?:\.\d+)?|M\s*\d+(?:\.\d+)?(?:\s*[xX×]\s*\d+(?:\.\d+)?)?)(?:\s*((?:js|JS|[A-Za-z])\d{1,2})(?![\d.]))?/g;
    while ((m = reFori.exec(t))) {
      const n = Number(m[1]), q = m[2].replace(/\s+/g, '');
      if (n < 1 || n > 999) continue;
      if (q[0] === 'M') { const [d, p] = q.slice(1).split(/[xX×]/).map(Number); metti({ tipo: 'fori', testo: n + ' x ' + q, n, filetto: { d, p: p || passoGrosso(d) } }); }
      else metti({ tipo: 'fori', testo: n + ' x ' + q + (m[3] ? ' ' + m[3] : ''), n, d: Number(q.slice(1)), toll: m[3] || '' });
    }
    const t2 = t.replace(reFori, ' ');
    // fresature (cave): Fresatura 3 Profondita 2
    const reCava = /fresatura\s*(\d+(?:\.\d+)?)\s*(?:mm\s*)?profondit[aà]\s*(\d+(?:\.\d+)?)/gi;
    while ((m = reCava.exec(t2))) metti({ tipo: 'cava', testo: m[1] + 'x' + m[2], larghezza: Number(m[1]), prof: Number(m[2]) });
    // lamatura e profondita (nei richiami dei fori)
    const reLam = /lamatur[ae]\s*Ø\s*(\d+(?:\.\d+)?)/gi;
    while ((m = reLam.exec(t2))) metti({ tipo: 'lamatura', testo: 'lamatura Ø' + m[1], d: Number(m[1]) });
    const reProf = /(?:prof\.?\s*(lamatura|foro)?\s*|profondit[aà]\s*)(\d+(?:\.\d+)?)/gi;
    while ((m = reProf.exec(t2.replace(reCava, ' ')))) metti({ tipo: 'profondita', testo: 'prof. ' + (m[1] ? m[1].toLowerCase() + ' ' : '') + m[2], valore: Number(m[2]), di: m[1] ? m[1].toLowerCase() : '' });
    const t3 = t2.replace(reCava, ' ').replace(reLam, ' ').replace(reProf, ' ');
    // filetti: M20x1.5, M8, M10x1 LH (sinistro), M12x1.5-6g (classe); trapezi Tr20x4; gas G1/2
    const reM = /(?:^|[^A-Z\d])M\s*(\d+(?:\.\d+)?)(?:\s*[xX×]\s*(\d+(?:\.\d+)?))?(?:\s*-\s*(\d[a-hA-H](?:\d[a-hA-H])?))?(?:\s*(LH|SX|sinistr[oa]))?/g;
    while ((m = reM.exec(t3))) {
      const d = Number(m[1]); if (!(d >= 1 && d <= 200)) continue;
      const q = { tipo: 'filetto', testo: 'M' + m[1] + (m[2] ? 'x' + m[2] : '') + (m[3] ? '-' + m[3] : '') + (m[4] ? ' LH' : ''), d, p: m[2] ? Number(m[2]) : passoGrosso(d) };
      if (m[3]) q.classe = m[3]; if (m[4]) q.sinistro = true;
      metti(q);
    }
    const reTr = /(?:^|[^A-Za-z])Tr\s*(\d+(?:\.\d+)?)\s*[xX×]\s*(\d+(?:\.\d+)?)(?:\s*(LH))?/g;
    while ((m = reTr.exec(t3))) metti(Object.assign({ tipo: 'filetto', fam: 'tr', testo: 'Tr' + m[1] + 'x' + m[2] + (m[3] ? ' LH' : ''), d: Number(m[1]), p: Number(m[2]) }, m[3] ? { sinistro: true } : {}));
    const reG = /(?:^|[^A-Za-z])G\s*((?:\d\s+)?\d{1,2}\s*\/\s*\d{1,2})(?![\d\/])/g;
    while ((m = reG.exec(t3))) metti({ tipo: 'filetto', fam: 'g', testo: 'G' + m[1].replace(/\s+(?=\d\/)/, ' ').replace(/\s*\/\s*/, '/'), pollici: m[1].replace(/\s+/g, ' ') });
    // diametri: Ø20, Ø20h6, Ø20 H7, Ø 20 ±0.02
    const reD = /Ø\s*(\d+(?:\.\d+)?)\s*((?:js|JS|[a-zA-Z])\d{1,2}(?![\d.]))?(?:\s*(±\s*\d*\.?\d+|[+-]\s*\d*\.?\d+\s*\/?\s*[+-]?\s*\d*\.?\d+))?/g;
    while ((m = reD.exec(t3))) { if (Number(m[1]) <= 0) continue; metti({ tipo: 'diametro', testo: 'Ø' + m[1] + (m[2] ? ' ' + m[2] : '') + (m[3] ? ' ' + m[3].replace(/\s+/g, '') : ''), valore: Number(m[1]), toll: m[2] || (m[3] ? m[3].replace(/\s+/g, '') : '') }); }
    // smussi: 1x45°, 0.5 x 45, 2x30°, 30°x2, C1 (C solo fino a 10: C40 e un acciaio)
    const reC = /(\d+(?:\.\d+)?)\s*[xX×]\s*(?:(45)\s*°?|(\d{1,2}(?:\.\d+)?)\s*°)/g;
    while ((m = reC.exec(t3))) { const a = m[2] ? 45 : Number(m[3]); if (a > 0 && a < 90) metti({ tipo: 'smusso', testo: m[1] + 'x' + a + '°', valore: Number(m[1]), angolo: a }); }
    const reC2 = /(\d{1,2}(?:\.\d+)?)\s*°\s*[xX×]\s*(\d+(?:\.\d+)?)/g;
    while ((m = reC2.exec(t3))) { const a = Number(m[1]); if (a > 0 && a < 90) metti({ tipo: 'smusso', testo: m[2] + 'x' + a + '°', valore: Number(m[2]), angolo: a }); }
    const reC3 = /(?:^|[^A-Za-z\d])C\s*(\d(?:\.\d+)?|10)(?![\d.]|\s*[xX×:])/g;
    while ((m = reC3.exec(t3))) metti({ tipo: 'smusso', testo: 'C' + m[1], valore: Number(m[1]), angolo: 45 });
    // raggi: R2, R0.5; SR10 = raggio di una sfera
    const reSR = /(?:^|[^A-Z])S\s*R\s*(\d+(?:\.\d+)?)/g;
    while ((m = reSR.exec(t3))) metti({ tipo: 'raggio', testo: 'SR' + m[1], valore: Number(m[1]), sfera: true });
    const reR = /(?:^|[^A-Z])R\s*(\d+(?:\.\d+)?)/g;
    while ((m = reR.exec(t3))) metti({ tipo: 'raggio', testo: 'R' + m[1], valore: Number(m[1]) });
    // conicita, solo se e scritta (parola o simbolo del cono): 1:10 da sola e una scala
    const reK = /(?:conicit[aà]|▷|⊳|◁|⊲|cono)\s*:?\s*(\d+(?:\.\d+)?)\s*:\s*(\d+(?:\.\d+)?)/gi;
    while ((m = reK.exec(t3))) { const a = Number(m[1]), b = Number(m[2]); if (a > 0 && b > 0) metti({ tipo: 'conicita', testo: m[1] + ':' + m[2], valore: a / b }); }
    // angoli: 30°, 22.5°, A 180° (non gli smussi)
    const t4 = t3.replace(reC, ' ').replace(reC2, ' ').replace(reC3, ' ').replace(reK, ' ');
    const reA = /(?:^|[^\d.])(\d{1,3}(?:\.\d+)?)\s*°/g;
    while ((m = reA.exec(t4))) { const v = Number(m[1]); if (v > 0 && v <= 360) metti({ tipo: 'angolo', testo: m[1] + '°', valore: v }); }
    // tolleranze isolate: H7, g6 (senza diametro davanti; non le sigle delle flange come ISO F12)
    const reT = /(?:^|\s)((?:JS|js|[A-HJ-NP-Za-hj-np-z])\d{1,2})(?=\s|$)/g;
    while ((m = reT.exec(t3))) {
      if (/ISO\s*$/i.test(t3.slice(0, m.index + m[0].indexOf(m[1])).replace(/[\s-]+$/, ' ').trimEnd() + ' ')) continue;
      if (/ISO\s*-?\s*$/i.test(t3.slice(0, m.index + m[0].indexOf(m[1])))) continue;
      if (/^M\d/.test(m[1]) && out.some(q => q.tipo === 'filetto' && q.testo.replace(/x.*/, '') === m[1])) continue;   // M8 e il filetto, non la tolleranza M8
      if (!O.tolleranza(10, m[1]).errore) metti({ tipo: 'tolleranza', testo: m[1], valore: m[1] });
    }
    // lunghezze: numeri rimasti (quote lineari), non gli scostamenti (+0.2, -0.1) ne gli angoli
    const resto = t4.replace(reM, ' ').replace(reTr, ' ').replace(reG, ' ').replace(reD, ' ').replace(reSR, ' ').replace(reR, ' ').replace(reA, ' ').replace(/ISO\s*[A-Z]\d+/gi, ' ');
    const reL = /(?:^|[^\w.+\-±])(\d{1,4}(?:\.\d+)?)(?![\w.°])/g;
    while ((m = reL.exec(resto))) { const v = Number(m[1]); if (v > 0 && v < 5000) metti({ tipo: 'lunghezza', testo: m[1], valore: v }); }
    return out;
  }
  function passoGrosso(d) { const f = O.FILETTI_GROSSI.find(x => x[0] === d); return f ? f[1] : 1; }

  // ----- albero da tornio -----
  /** Una misura fuori da ogni macchina (uno zero o una virgola di troppo): si dice subito, prima di fare migliaia di passate. Anche nei gruppi (tratti, fori, tasche). */
  function misuraEnorme(x) {
    for (const k in x || {}) {
      const v = x[k];
      if (Array.isArray(v) || (v && typeof v === 'object')) { const e = misuraEnorme(v); if (e) return e; continue; }
      if (k === 'testo' || k === 'mat' || v === '' || v === null || typeof v === 'boolean') continue;
      const n = typeof v === 'number' ? v : /^\s*[-+]?[\d.,]+(e[-+]?\d+)?\s*$/i.test(String(v)) ? Number(String(v).replace(',', '.')) : NaN;
      if (Math.abs(n) > 10000) return 'Una misura è troppo grande (' + String(v).trim() + '): controlla gli zeri e la virgola.';
    }
    return '';
  }

  /**
   * pezzo = {dg, lg, smusso (sugli spigoli), tratti:[{d, l, toll, passo (filetto)}], foro:{d, prof}, troncatura}
   * ctx = {mat, tab (tabella utensili), nmax, metodo}
   * Ritorna {fasi:[{op, c, titolo}], note:[], misure:[{nome, nominale, toll}], errore}
   */
  function pianificaAlbero(pezzo, ctx) {
    const enorme = misuraEnorme(pezzo); if (enorme) return { errore: enorme };
    const note = { testi: [], daControllare: new Set() };
    const mt = ctx.mat, tab = ctx.tab || [], nmax = ctx.nmax || 3000;
    const dg = Number(pezzo.dg), lg = Number(pezzo.lg) || 0, c = Number(pezzo.smusso) || 0;
    const tratti = (pezzo.tratti || []).map(t => ({ d: Number(t.d), l: Number(t.l), toll: String(t.toll || '').trim(), passo: Number(t.passo) || 0 })).filter(t => t.d > 0 && t.l > 0);
    if (!(dg > 0)) return { errore: 'Scrivi il diametro del grezzo.' };
    if (!tratti.length) return { errore: 'Scrivi almeno un diametro con la sua lunghezza.' };
    if (!mt || !(mt.lvc > 0)) return { errore: 'Il materiale non ha i dati di tornitura.' };
    for (let i = 1; i < tratti.length; i++) if (tratti[i].d < tratti[i - 1].d - 1e-9) return { errore: 'I diametri calano verso il mandrino (Ø' + tratti[i].d + ' dopo Ø' + tratti[i - 1].d + '): il pezzo si fa in due prese. Scrivi qui solo il lato da lavorare per primo, dalla testa.' };
    if (tratti.some(t => t.d > dg + 1e-9)) return { errore: 'Un diametro è più grosso del grezzo.' };
    const lFin = tratti.reduce((s, t) => s + t.l, 0);
    const misure = [];
    // diametri di finitura: al centro della tolleranza
    const dFin = tratti.map((t, i) => {
      if (t.passo > 0) return t.d - 0.1;   // filetto: un decimo sotto il nominale
      if (!t.toll) return t.d;
      const tol = leggiTol(t.d, t.toll);
      if (tol.errore) { note.testi.push('Tolleranza "' + t.toll + '" su Ø' + t.d + ' non capita: si fa al nominale.'); return t.d; }
      misure.push({ nome: 'Ø' + t.d + ' ' + t.toll, nominale: String(t.d), toll: t.toll });
      return r3(t.d + (tol.sup + tol.inf) / 2);
    });
    if (dFin.some((d, i) => d !== tratti[i].d && !tratti[i].passo)) note.testi.push('I diametri con tolleranza si finiscono al centro della tolleranza.');
    const mezzo = mt.lvc >= 300 ? 3 : mt.lvc <= 100 ? 1 : 2;
    const base = { nmax, codLimite: ctx.codLimite, codFiletto: ctx.codFiletto, refrig: ctx.refrig };
    const fasi = [];
    const tSgr = trovaTornio(tab, 'sgrossa', 1, note);
    // 1. sfacciatura
    fasi.push({ op: 'sfacciatura', titolo: 'Sfacciatura T' + tSgr, c: Object.assign({}, base, { t: tSgr, dg, s: 1, ap: 1, vc: mt.lvc, f: r3(mt.lf * 0.8) }) });
    // 2. foro in asse
    const foro = pezzo.foro || {};
    if (Number(foro.d) > 0 && Number(foro.prof) > 0) {
      const dp = Number(foro.d);
      const uP = tab.find(u => /^punta(MD|HSS|Ins)$/.test(u.tipo) && Math.abs(Number(u.d) - dp) < 0.05);   // i dati sono quelli della punta che c'e in tabella
      const tipoP = uP ? uP.tipo : dp > 20 ? 'puntaIns' : 'puntaMD', dt = O.datiTaglio(mt, { tipo: tipoP, d: dp, nmax }) || O.datiTaglio(mt, { tipo: 'puntaMD', d: dp, nmax }) || {};
      const tP = trovaT(tab, ['puntaMD', 'puntaHSS', 'puntaIns'], dp, 5, note);
      fasi.push({ op: 'foratura', titolo: 'Foro in asse Ø' + dp + ' T' + tP, c: Object.assign({}, base, { t: tP, dg, dpunta: dp, prof: r3(Number(foro.prof) + dp * 0.3), q: dp > 20 ? 0 : dp, giri: dt.n, f: r3(dt.fn || 0.1), vc: dt.vc }) });
    }
    // 3. profilo: sgrossatura e finitura
    const punti = [{ x: 0, z: 0 }];
    let z = 0;
    tratti.forEach((t, i) => {
      const d = dFin[i];
      const cc = Math.min(t.passo > 0 ? Math.max(c, t.passo * 0.6) : c, t.l / 2, d / 4);
      if (cc > 0) { punti.push({ x: r3(d - 2 * cc), z: r3(z) }, { x: d, z: r3(z - cc) }); }
      else punti.push({ x: d, z: r3(z) });
      z -= t.l;
      punti.push({ x: d, z: r3(z) });
    });
    if (dFin[dFin.length - 1] < dg - 1e-9) punti.push({ x: dg, z: r3(z) });
    const ff = r3(Math.max(0.05, mt.lf * 0.4));
    fasi.push({ op: 'profilo', titolo: 'Sgrossatura e finitura del profilo T' + tSgr, c: Object.assign({}, base, { t: tSgr, dg, punti, ap: mezzo, sx: 0.4, sz: 0.1, ff, finitura: true, metodo: ctx.metodo || 'passate', vc: mt.lvc, f: mt.lf }) });
    // 4. gole di scarico e filetti
    let zz = 0, errFil = '';
    const poliA = punti.map(q => ({ a: q.z, b: q.x / 2 }));
    tratti.forEach((t, i) => {
      const zIn = zz; zz -= t.l;
      if (!(t.passo > 0)) return;
      const h = 0.613343 * t.passo, b = Math.max(3, r3(2 * t.passo));
      const spalla = i < tratti.length - 1 || dFin[i] < dg - 1e-9;
      let lFil = t.l;
      if (spalla && t.l > b + 2) {
        const tG = trovaTornio(tab, 'gola', 4, note);
        fasi.push({ op: 'gola', titolo: 'Gola di scarico del M' + t.d + ' T' + tG, c: Object.assign({}, base, { t: tG, dg: t.d, dfondo: r3(t.d - 2 * h - 0.2), zg: r3(zz + b), b, w: Math.min(3, b), vc: r3(mt.lvc * 0.6), f: r3(Math.max(0.03, mt.lf * 0.3)) }) });
        lFil = t.l - b / 2;
        note.testi.push('Gola di scarico larga ' + b + ' alla fine del filetto M' + t.d + '.');
      }
      const tF = trovaTornio(tab, 'filetto', 3, note), da = partenzaFiletto(poliA, zIn, t.d, h, t.passo, 'M' + t.d + 'x' + t.passo);
      if (da.errore) errFil = da.errore;
      const np = t.passo <= 1 ? 5 : t.passo <= 1.5 ? 6 : t.passo <= 2 ? 8 : t.passo <= 3 ? 10 : 12;
      fasi.push({ op: 'filetto', titolo: 'Filetto M' + t.d + 'x' + t.passo + ' T' + tF, c: Object.assign({}, base, { t: tF, dg: t.d, zs: da.zs, corsa: da.corsa, dCorsa: da.dCorsa, dAvv: da.dAvv, d: t.d, p: t.passo, l: r3(-zIn + lFil), n: np, giri: giriDa(mt.lvc * 0.5, t.d, nmax), metodo: ctx.metodo || 'passate', vc: Math.round(mt.lvc * 0.5) }) });
      if (da.nota) note.testi.push(da.nota);
    });
    if (errFil) return { errore: errFil };
    // 5. troncatura
    if (pezzo.troncatura && lg > lFin + 8) {
      const tT = trovaTornio(tab, 'gola', 6, note);
      fasi.push({ op: 'troncatura', titolo: 'Troncatura a ' + lFin + ' T' + tT, c: Object.assign({}, base, { t: tT, dg, zt: r3(-lFin), w: 3, q: 3, vc: r3(mt.lvc * 0.6), f: r3(Math.max(0.03, mt.lf * 0.3)) }) });
      note.testi.push('Troncatura con la lama larga 3 (fianco destro a Z-' + lFin + ').');
    } else if (pezzo.troncatura) note.testi.push('Grezzo troppo corto per troncare (servono ' + (lFin + 8) + ' mm): niente troncatura.');
    misure.push({ nome: 'Lunghezza totale', nominale: String(lFin), toll: '±0.1' });
    return { fasi, misure, note: finisci(note), modo: 'tornio' };
  }

  // ----- piastra o flangia da fresa -----
  /**
   * pezzo = {gx, gy, gz (grezzo), fx, fy, fz (finito, origine nello spigolo in basso a sinistra, Z0 sopra il finito),
   *          tasche:[{tipo:'rett'|'circ', cx, cy, lx, ly, dt, prof}], fori:[{tipo:'foro'|'maschio'|'alesato', d, passo, prof, passante,
   *          schema:'cerchio'|'griglia'|'elenco', ...}]}
   */
  function pianificaPiastra(pezzo, ctx) {
    const enorme = misuraEnorme(pezzo); if (enorme) return { errore: enorme };
    const note = { testi: [], daControllare: new Set() };
    const mt = ctx.mat, tab = ctx.tab || [], nmax = ctx.nmax || 12000, Pg = O.schemaFori ? O : null;
    if (!mt) return { errore: 'Scegli il materiale.' };
    const fx = Number(pezzo.fx), fy = Number(pezzo.fy), fz = Number(pezzo.fz);
    const gx = Number(pezzo.gx) || fx, gy = Number(pezzo.gy) || fy, gz = Number(pezzo.gz) || fz;
    if (!(fx > 0 && fy > 0 && fz > 0)) return { errore: 'Scrivi le misure del pezzo finito.' };
    const base = { zSic: ctx.zSic || 50, zR: ctx.zR || 2, refrig: ctx.refrig, g43: ctx.g43 };
    const fasi = [], misure = [];
    const fresa = (tipo, d, z) => { const dt = O.datiTaglio(mt, { tipo, d, z, nmax }) || {}; return { n: dt.n, f: dt.f, ap: dt.ap, ae: dt.ae && d ? Math.round(dt.ae / d * 100) : 50 }; };
    const frese = tab.filter(u => u.tipo === 'fresa' && Number(u.d) > 0).sort((a, b) => Number(b.d) - Number(a.d));
    const sceltaFresa = (max, prop) => { const u = frese.find(x => Number(x.d) <= max + 1e-9); if (u) return { d: Number(u.d), z: Number(u.z) || 3, t: Number(u.t) }; const t = propostoLibero(tab, prop.t); note.daControllare.add(t); return Object.assign({}, prop, { t }); };
    // 1. spianatura
    const sov = gz - fz;
    if (sov > 0.05) {
      const u = sceltaFresa(80, { d: 50, z: 5, t: 1 });
      const dt = fresa('fresa', u.d, u.z);
      fasi.push({ op: 'spianatura', titolo: 'Spianatura (' + r3(sov) + ' mm) D' + u.d + ' T' + u.t, c: Object.assign({}, base, { t: u.t, d: u.d, n: dt.n, f: dt.f, lx: Math.max(gx, fx), ly: Math.max(gy, fy), prof: r3(sov), ap: Math.min(r3(sov), Math.max(0.5, Math.min(2, dt.ap || 1))), ae: 70, zTop: r3(sov) }) });
      note.testi.push('Spianatura dal grezzo (' + gz + ') al finito (' + fz + '): Z0 sulla faccia finita.');
    }
    // 2. fori
    (pezzo.fori || []).forEach((g, k) => {
      const punti = O.schemaFori(Object.assign({}, g, { tipo: g.schema || 'elenco', testo: g.testo, n: Number(g.nf), dc: Number(g.dc), cx: Number(g.cx) || 0, cy: Number(g.cy) || 0, a: Number(g.a) || 0, x0: Number(g.x0) || 0, y0: Number(g.y0) || 0, nx: Number(g.nx), ny: Number(g.ny), px: Number(g.px), py: Number(g.py) }));
      if (!punti.length) { note.testi.push('Gruppo di fori ' + (k + 1) + ' senza posizioni: saltato.'); return; }
      const tipo = g.tipo || 'foro', d = Number(g.d), passo = Number(g.passo) || passoGrosso(d);
      if (!(d > 0)) return;
      const passante = !!g.passante;
      const prof = passante ? fz + 1 : Number(g.prof) || d * 2;
      const fil = tipo === 'maschio' ? O.filetto(d, passo) : null;
      const dPre = tipo === 'maschio' ? fil.preforo : tipo === 'alesato' ? r3(d - (d <= 10 ? 0.2 : 0.3)) : d;
      const fase = (tipoUt, dd, pr, t, extra, titolo) => {
        const dt = O.datiTaglio(mt, { tipo: tipoUt, d: dd, passo, nmax }) || {};
        const giri = dt.n || 500, f = tipoUt === 'maschio' ? Math.round(passo * giri * 1000) / 1000 : dt.f || 100;
        const ciclo = tipoUt === 'maschio' ? 'G84' : tipoUt === 'alesatore' ? 'G85' : tipoUt === 'smussatore' ? 'G82' : (/^punta(MD|HSS)$/.test(tipoUt) && pr > 3 * dd ? 'G83' : 'G81');
        return { op: 'fori', tipoUt, titolo: titolo + ' T' + t, c: Object.assign({}, base, { t, n: giri, f, punti, prof: r3(pr), d: dd, ciclo, q: dd }, extra || {}) };
      };
      const nome = (tipo === 'maschio' ? 'M' + d + 'x' + passo : 'Ø' + d + (tipo === 'alesato' ? ' ' + (g.toll || 'H7') : '')) + ' (' + punti.length + ' fori)';
      const senzaPunta = tipo === 'foro' && tab.length > 0 && dPre >= 8 && !tab.some(u => /^punta(MD|HSS|Ins)$/.test(u.tipo) && Math.abs(Number(u.d) - dPre) < 0.05);
      if (senzaPunta && dPre <= 40) note.testi.push('Foro Ø' + d + ': nessuna punta di quel diametro nella tabella, si fa a fresa a elica.');
      if (dPre > 40 || senzaPunta) {
        // foro grande (o senza la punta giusta): tasca circolare a elica
        const u = sceltaFresa(dPre * 0.6, { d: Math.max(2, Math.min(16, Math.floor(dPre * 0.6))), z: 4, t: 7 });
        const dt = fresa('fresa', u.d, u.z);
        punti.forEach((p, i) => fasi.push({ op: 'tascaCircolare', titolo: 'Foro Ø' + d + ' a fresa ' + (i + 1) + ' D' + u.d + ' T' + u.t, c: Object.assign({}, base, { t: u.t, d: u.d, n: dt.n, f: dt.f, cx: p[0], cy: p[1], dt: dPre, prof: r3(prof), ap: Math.max(0.5, Math.min(dt.ap || 2, 5)), ae: 40, sovra: 0.2, finitura: true }) }));
        if (Number(g.smusso) > 0) {
          const cc = Number(g.smusso);
          if (d + 2 * cc <= 16) fasi.push(fase('smussatore', 16, (d + 2 * cc) / 2, trovaT(tab, ['smussatore'], 0, 4, note), null, 'Smusso ' + cc + 'x45° ' + nome));
          else note.testi.push('Foro Ø' + d + ': lo smusso C' + cc + ' è più grande dello smussatore, fallo come tasca tonda con smusso.');
        }
      } else {
        fasi.push(fase('centrino', 10, Math.min(dPre, 10) / 2, trovaT(tab, ['centrino'], 0, 2, note), null, 'Centrino ' + nome));
        const ins = dPre > 20;
        const haP = t => tab.some(u => u.tipo === t && Math.abs(Number(u.d) - dPre) < 0.05);
        const tipoP = haP('puntaMD') ? 'puntaMD' : haP('puntaHSS') ? 'puntaHSS' : ins || haP('puntaIns') ? 'puntaIns' : 'puntaMD';   // la punta che c'e in tabella, se no quella di serie
        fasi.push(fase(tipoP, dPre, prof + (tipo === 'maschio' && !passante ? 2 * passo : 0) + (tipoP === 'puntaIns' ? 0 : dPre * (tipoP === 'puntaHSS' ? 0.3 : 0.182)), trovaT(tab, [tipoP], dPre, tipoP === 'puntaIns' ? 8 : 3, note), null, (tipoP === 'puntaIns' ? 'Punta a inserti Ø' : tipoP === 'puntaHSS' ? 'Punta HSS Ø' : 'Punta Ø') + dPre + ' per ' + nome));
        if (tipo !== 'foro' || Number(g.smusso) > 0) {
          const cc = Number(g.smusso) > 0 ? Number(g.smusso) : d < 10 ? 0.5 : 1;
          fasi.push(fase('smussatore', 16, (d + 2 * cc) / 2, trovaT(tab, ['smussatore'], 0, 4, note), null, 'Smusso ' + cc + 'x45° ' + nome));
        }
        if (tipo === 'maschio') fasi.push(fase('maschio', d, prof, trovaT(tab, ['maschio'], d, 5, note, passo), { passo }, 'Maschio ' + nome));
        if (tipo === 'alesato') { fasi.push(fase('alesatore', d, prof, trovaT(tab, ['alesatore'], d, 6, note), null, 'Alesatore ' + nome)); misure.push({ nome: 'Fori ' + nome, nominale: String(d), toll: g.toll || 'H7' }); }
      }
    });
    // 3. tasche
    (pezzo.tasche || []).forEach((q, k) => {
      const prof = Number(q.prof);
      if (!(prof > 0)) return;
      if (q.tipo === 'circ') {
        const dt0 = Number(q.dt); if (!(dt0 > 0)) return;
        const u = sceltaFresa(dt0 * 0.6, { d: 10, z: 3, t: 7 });
        const dt = fresa('fresa', u.d, u.z);
        fasi.push({ op: 'tascaCircolare', titolo: 'Tasca Ø' + dt0 + ' D' + u.d + ' T' + u.t, c: Object.assign({}, base, { t: u.t, d: u.d, n: dt.n, f: dt.f, cx: Number(q.cx) || 0, cy: Number(q.cy) || 0, dt: dt0, prof, ap: Math.max(0.5, Math.min(dt.ap || 2, prof)), ae: 40, sovra: 0.2, finitura: true }) });
      } else {
        const lx = Number(q.lx), ly = Number(q.ly); if (!(lx > 0 && ly > 0)) return;
        const rAng = Number(q.r) || 0;
        const max = Math.min(lx, ly) / 2, u = sceltaFresa(rAng > 0 ? Math.min(max, 2 * rAng) : max, { d: Math.min(10, Math.floor(max)), z: 3, t: 7 });
        const dt = fresa('fresa', u.d, u.z);
        fasi.push({ op: 'tasca', titolo: 'Tasca ' + lx + 'x' + ly + ' D' + u.d + ' T' + u.t, c: Object.assign({}, base, { t: u.t, d: u.d, n: dt.n, f: dt.f, cx: Number(q.cx) || 0, cy: Number(q.cy) || 0, lx, ly, r: Number(q.r) || 0, prof, ap: Math.max(0.5, Math.min(dt.ap || 2, prof)), ae: 50, sovra: 0.2, finitura: true }) });
        if (rAng > 0 && u.d / 2 > rAng + 1e-9) note.testi.push('Tasca ' + (k + 1) + ': raggio negli angoli ' + rAng + ' più piccolo di quello della fresa (' + u.d / 2 + '): serve la ripresa degli angoli.');
      }
    });
    // 4. contorno (se il grezzo e piu grande del finito)
    if (gx > fx + 0.05 || gy > fy + 0.05) {
      const u = sceltaFresa(20, { d: 12, z: 4, t: 9 });
      const dt = fresa('fresa', u.d, u.z);
      const pr = Math.max(1, r3(fz - 3));
      fasi.push({ op: 'contorno', titolo: 'Contornatura ' + fx + 'x' + fy + ' D' + u.d + ' T' + u.t, c: Object.assign({}, base, { t: u.t, d: u.d, n: dt.n, f: dt.f, lx: fx, ly: fy, prof: pr, ap: Math.max(0.5, Math.min(dt.ap || 2, pr)), sovra: 0.2, finitura: true }) });
      note.testi.push('Contornatura fino a 3 mm dal fondo (' + pr + ' mm): il resto resta nella morsa.');
    }
    misure.push({ nome: 'Spessore', nominale: String(fz), toll: '±0.05' });
    if (gx > fx + 0.05) misure.push({ nome: 'Lunghezza X', nominale: String(fx), toll: '±0.05' });
    if (gy > fy + 0.05) misure.push({ nome: 'Larghezza Y', nominale: String(fy), toll: '±0.05' });
    rinumera(fasi, tab); note.daControllare = mancano(fasi, tab);
    const ordinate = O.ordinaFasi ? O.ordinaFasi(fasi) : fasi;
    return { fasi: ordinate, misure, note: finisci(note), modo: 'fresa' };
  }
  function finisci(note) {
    const t = note.testi.slice();
    if (note.daControllare.size) t.push('Utensili non trovati nella tabella: numeri proposti ' + Array.from(note.daControllare).sort((a, b) => a - b).map(x => 'T' + x).join(' ') + ', da controllare.');
    return t;
  }
  const leggiTol = (d, testo) => O.leggiTolleranza(d, testo);

  // ----- programma del tornio con piu lavorazioni -----
  function gcodeSequenzaTornio(fasi, comuni) {
    const err = e => ({ errore: e, righe: [], percorso: [], avvisi: [] });
    if (!fasi.length) return err('Nessuna lavorazione.');
    const R = [], P = [], avvisi = [];
    let tPrima = null;
    for (let i = 0; i < fasi.length; i++) {
      const f = fasi[i];
      const r = O.gcodeTornio(f.op, Object.assign({}, f.c, { num: comuni.num, nome: comuni.nome }));
      if (r.errore) return err('Fase ' + (i + 1) + ' (' + f.titolo + '): ' + r.errore);
      const iT = r.righe.findIndex(l => /^T\d{4}$/.test(l)), iFine = r.righe.lastIndexOf('M30');
      if (!R.length) R.push(...r.righe.slice(0, iT));
      R.push('(' + O.com('Fase') + ' ' + (i + 1) + ': ' + O.com(f.titolo || f.op) + ')');
      r.righe.slice(iT, iFine).forEach(l => { if (/^T\d{4}$/.test(l) && Number(l.slice(1, 3)) === tPrima) return; R.push(l); });
      tPrima = Number(f.c.t);
      r.percorso.forEach(q => P.push(q));
      r.avvisi.forEach(a => avvisi.push('Fase ' + (i + 1) + ': ' + a));
    }
    R.push('M30', '%');
    // i blocchi N100/N200 dei cicli G71/G70 non si devono ripetere: ogni fase ha i suoi (N1100, N2100...)
    const righe = R.slice();
    let fase = 0;
    for (let i = 0; i < righe.length; i++) {
      if (/^\((FASE|STEP) /.test(R[i])) fase++;
      righe[i] = R[i].replace(/\b([PQ])(100|200)\b/g, (m0, a, n) => a + (Number(n) + fase * 1000)).replace(/^N(100|200)\b/, (m0, n) => 'N' + (Number(n) + fase * 1000));
    }
    return { righe, percorso: P, avvisi };
  }

  /**
   * Programma dal profilo disegnato: profilo (sgrossatura e finitura) piu le lavorazioni messe sulle linee
   * (gola di scarico alla fine, filetto, tolleranza). punti = [{x, z, tratto, r, raccordo, smusso, fil (passo), gola (larghezza), toll}]
   */
  /** Il diametro piu grosso del profilo tra due Z (za > zb); 0 se non c'e niente. poli = [{a: z, b: raggio}]. */
  function dMassimo(poli, za, zb) {
    let m = 0;
    for (let i = 1; i < poli.length; i++) {
      const p = poli[i - 1], q = poli[i], hi = Math.min(za, Math.max(p.a, q.a)), lo = Math.max(zb, Math.min(p.a, q.a));
      if (hi - lo < 1e-6) continue;   // le spalle si contano con i tratti accanto
      const r = z => (Math.abs(q.a - p.a) < 1e-9 ? Math.max(p.b, q.b) : p.b + (q.b - p.b) * (z - p.a) / (q.a - p.a));
      m = Math.max(m, 2 * r(hi), 2 * r(lo));
    }
    return r3(m);
  }
  /**
   * Da dove parte un filetto che non comincia dalla faccia. La rincorsa (3 passi) sta appena prima del filetto; se li il pezzo e piu grosso del
   * nocciolo si accorcia fino a 1 passo e mezzo. Ritorna {zs, corsa, dCorsa, dAvv}, oppure {nota} (parte dalla faccia) o {errore}.
   */
  function partenzaFiletto(poli, zA, d, h, p, nome) {
    if (!(zA < -1e-9)) return {};
    const nocciolo = d - 2 * h, piena = r3(Math.max(3 * p, 3)), dAvv = dMassimo(poli, 0, zA), sm = 0.05, v = x => String(r3(x)).replace('.', ',');
    const davanti = c => dMassimo(poli, Math.min(0, zA + c), zA + sm);
    let corsa = piena;
    while (corsa - 0.25 >= 1.5 * p && davanti(corsa) > nocciolo) corsa = r3(corsa - 0.25);
    const dCorsa = davanti(corsa);
    if (dCorsa > nocciolo && dAvv > d + 1e-6) return { errore: 'Filetto ' + nome + ': manca lo spazio per far entrare l\'utensile. Subito prima serve un tratto più piccolo di Ø' + v(nocciolo) + ', lungo almeno ' + v(1.5 * p) + ' mm (per esempio una gola); oppure fai il filetto sul lato B.' };
    // davanti niente piu grosso del filetto: si parte dalla faccia, come per una vite intera
    if (dCorsa > nocciolo) return { nota: 'Filetto ' + nome + ': il Ø' + v(dCorsa) + ' davanti è più grosso del nocciolo (Ø' + v(nocciolo) + '), quindi il filetto parte dalla testa e segna anche quel tratto. Se deve restare liscio, metti prima del filetto una gola o un diametro più piccolo.' };
    return { zs: zA, corsa, dCorsa, dAvv };
  }
  function pianificaProfilo(punti, ctx) {
    const note = { testi: [], daControllare: new Set() };
    const mt = ctx.mat, tab = ctx.tab || [], nmax = ctx.nmax || 3000, dg = Number(ctx.dg);
    if (!mt || !(mt.lvc > 0)) return { errore: 'Il materiale non ha i dati di tornitura.' };
    if (!(dg > 0)) return { errore: 'Scrivi il diametro del grezzo.' };
    const P = punti.map(p => Object.assign({}, p, { x: Number(p.x), z: Number(p.z) }));
    const misure = [];
    // diametri dei cilindri con tolleranza o filetto: si spostano tutti e due i punti della linea
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], b = P[i];
      if (Math.abs(a.x - b.x) > 1e-9 || Math.abs(a.z - b.z) < 1e-9) continue;
      const d = Number(punti[i].x);
      let nuovo = d;
      if (Number(b.fil) > 0) nuovo = d - 0.1;
      else if (b.toll) {
        const t = leggiTol(d, b.toll);
        if (t.errore) note.testi.push('Tolleranza "' + b.toll + '" su Ø' + d + ' non capita: al nominale.');
        else { nuovo = r3(d + (t.sup + t.inf) / 2); misure.push({ nome: 'Ø' + d + ' ' + b.toll, nominale: String(d), toll: b.toll }); }
      }
      // sovrametallo per la rettifica: il tornio lascia il cilindro piu grosso (sul diametro)
      const sr = Number(punti[i].rett);
      if (sr > 0) { nuovo = r3(d + sr); note.testi.push('Ø' + d + ': lasciati ' + String(sr).replace('.', ',') + ' mm sul diametro per la rettifica (tornito a Ø' + String(nuovo).replace('.', ',') + ').'); }
      a.x = nuovo; b.x = nuovo;
    }
    // un tratto grande come il grezzo con tolleranza sopra il nominale (k6) o con il sovrametallo di rettifica non si puo fare
    { const k = P.findIndex(p => p.x > dg + 1e-6); if (k >= 0 && Number(punti[k].x) <= dg) return { errore: 'Ø' + String(punti[k].x).replace('.', ',') + (punti[k].toll ? ' ' + punti[k].toll : '') + ' va finito a Ø' + String(r3(P[k].x)).replace('.', ',') + ': il grezzo Ø' + String(dg).replace('.', ',') + ' non basta, serve più grosso.' }; }
    // la tolleranza cambia di poco l'altezza delle spalle: uno smusso o un raccordo alto quanto la spalla si adatta
    for (let i = 1; i < P.length - 1; i++) ['raccordo', 'smusso'].forEach(k => {
      const v = Number(P[i][k]) || 0; if (!(v > 0)) return;
      [i - 1, i + 1].forEach(j => {
        if (Math.abs(P[i].z - P[j].z) > 1e-9) return;
        const prima = Math.abs(Number(punti[i].x) - Number(punti[j].x)) / 2, dopo = Math.abs(P[i].x - P[j].x) / 2;
        if (v <= prima + 1e-9 && P[i][k] > dopo) P[i][k] = Math.floor(dopo * 1000 - 1e-6) / 1000;
      });
    });
    const base = { nmax, codLimite: ctx.codLimite, codFiletto: ctx.codFiletto, refrig: ctx.refrig };
    const tSgr = trovaTornio(tab, 'sgrossa', 1, note);
    const mezzo = mt.lvc >= 300 ? 3 : mt.lvc <= 100 ? 1 : 2;
    const gP = O.trattiTornio ? O.trattiTornio(P) : { errore: 1 }, poli = gP.errore ? P.map(q => ({ a: q.z, b: q.x / 2 })) : O.polilineaProfilo(gP.tratti, 0.3);
    // il ciclo G71 di base non entra dove il diametro torna piu piccolo: li la sgrossatura si scrive a passate
    const soloPassate = !gP.errore && ctx.metodo === 'ciclo' && !O.sgrossaTornio(poli, dg, mezzo, 0.4, 0.1, 2, 0.1).monotono;
    if (soloPassate) note.testi.push('Il diametro torna più piccolo verso il mandrino: la sgrossatura è a passate, perché il ciclo G71 di base non ci entra.');
    const fasi = [{ op: 'profilo', titolo: 'Sgrossatura e finitura del profilo T' + tSgr, c: Object.assign({}, base, { t: tSgr, dg, punti: P.map(p => ({ x: p.x, z: p.z, tratto: p.tratto, r: Number(p.r) || 0, raccordo: Number(p.raccordo) || 0, smusso: Number(p.smusso) || 0 })),
      ap: mezzo, sx: 0.4, sz: 0.1, ff: r3(Math.max(0.05, mt.lf * 0.4)), finitura: true, metodo: soloPassate ? 'passate' : ctx.metodo || 'passate', soloPassate, vc: mt.lvc, f: mt.lf }) }];
    if (P.some((p, i) => Number(punti[i].toll) || punti[i].toll)) note.testi.push('I cilindri con tolleranza si finiscono al centro della tolleranza.');
    // zigrinature sui cilindri, dopo la finitura
    for (let i = 1; i < punti.length; i++) {
      const b = punti[i], pz = Number(b.zig);
      if (!(pz > 0)) continue;
      const d = Number(b.x), a = punti[i - 1];
      if (Math.abs(Number(a.x) - d) > 1e-9) { note.testi.push('La zigrinatura si fa solo sui cilindri: saltata sulla linea ' + i + '.'); continue; }
      const tZ = trovaT(tab, ['zigrinatore'], 0, 11, note), zA = Number(a.z), zB = Number(b.z);
      fasi.push({ op: 'zigrinatura', titolo: 'Zigrinatura ' + (b.zigTipo === 'incrociata' ? 'incrociata' : 'diritta') + ' passo ' + pz + ' su Ø' + d + ' T' + tZ,
        c: Object.assign({}, base, { t: tZ, dg: d, dAvv: dMassimo(poli, 0, zA), d, pz, za: zA, zb: r3(zB + (Number(b.gola) > 0 ? Number(b.gola) : 0)), incrociata: b.zigTipo === 'incrociata', giri: giriDa(Math.min(25, mt.lvc * 0.12), d, nmax), f: 0.15 }) });
      note.testi.push('Zigrinatura su Ø' + d + ': il diametro cresce di circa ' + String(r3(0.5 * pz)).replace('.', ',') + ' mm; prova su un pezzo di scarto.');
    }
    // gole alla fine delle linee, poi i filetti (una lama sola per tutte: larga come la gola piu stretta)
    const lama = Math.min(3, ...punti.map(b => Number(b.gola)).filter(x => x > 0));
    for (let i = 1; i < punti.length; i++) {
      const b = punti[i], d = Number(b.x), zA = Number(punti[i - 1].z), zB = Number(b.z);
      if (Number(b.gola) > 0) {
        const w = Number(b.gola), pf = Number(b.fil) > 0 ? O.datiFiletto({ fam: b.filFam, d, p: Number(b.fil) }).hEst + 0.1 : Math.max(0.5, Number(b.golaProf) || 0.5);
        const tG = trovaTornio(tab, 'gola', 4, note);
        fasi.push({ op: 'gola', titolo: 'Gola di scarico su Ø' + d + ' larga ' + w + ' T' + tG, c: Object.assign({}, base, { t: tG, dg: d, dAvv: dMassimo(poli, 0, zB), dfondo: r3(d - 2 * pf), zg: r3(zB + w), b: w, w: lama, vc: r3(mt.lvc * 0.6), f: r3(Math.max(0.03, mt.lf * 0.3)) }) });
      }
    }
    for (let i = 1; i < punti.length; i++) {
      const b = punti[i], p = Number(b.fil);
      if (!(p > 0)) continue;
      const d = Number(b.x), zA = Number(punti[i - 1].z), zB = Number(b.z);
      const w = Number(b.gola) > 0 ? Number(b.gola) : 0;
      const F = O.datiFiletto({ fam: b.filFam, nome: b.filNome, d: F0(b, punti[i - 1]), p });
      const dA = F.d, dB = F.conico ? d : F.d;
      const tF = trovaTornio(tab, 'filetto', 3, note);
      const da = partenzaFiletto(poli, zA, dA, F.hEst, p, F.nome);
      if (da.errore) return { errore: da.errore };
      const np = F.hEst <= 0.65 ? 5 : F.hEst <= 0.95 ? 6 : F.hEst <= 1.25 ? 8 : F.hEst <= 1.9 ? 10 : F.hEst <= 3 ? 12 : 16;
      fasi.push({ op: 'filetto', titolo: 'Filetto ' + F.nome + ' T' + tF, c: Object.assign({}, base, { t: tF, dg: Math.max(dA, dB), zs: da.zs, corsa: da.corsa, dCorsa: da.dCorsa, dAvv: da.dAvv, d: dA, d2: dB, p, h: F.hEst, ang: F.ang, nomeFil: F.nome, tipoFil: F.trapezio ? 'trapezio' : '', l: r3(-zB - w / 2), n: np, giri: giriDa(mt.lvc * (F.trapezio ? 0.35 : 0.5), Math.max(dA, dB), nmax), metodo: ctx.metodo || 'passate', vc: Math.round(mt.lvc * (F.trapezio ? 0.35 : 0.5)) }) });
      if (da.nota) note.testi.push(da.nota);
      if (!w && i < punti.length - 1 && Number(punti[i + 1].x) > d) note.testi.push('Il filetto ' + F.nome + ' finisce contro uno spallamento senza gola di scarico.');
      if (F.conico) note.testi.push('Filetto ' + F.nome + ': conico 1:16, da Ø' + r3(dA) + ' in testa a Ø' + r3(dB) + '. Controlla il diametro sul piano di misura con il calibro del filetto.');
      if (F.ang !== 60) note.testi.push('Filetto ' + F.nome + ': inserto con profilo a ' + F.ang + '°.');
    }
    return { fasi, misure, note: finisci(note), modo: 'tornio' };
  }

  /** Diametro all'inizio del tratto filettato: per i conici quello del punto prima (la spalla), se no quello del tratto. */
  function F0(b, prima) { const F = O.datiFiletto({ fam: b.filFam, d: Number(b.x), p: Number(b.fil) }); return F.conico && prima ? Number(prima.x) : Number(b.x); }
  const Ciclo = { pianificaProfilo, estraiQuote, pianificaAlbero, pianificaPiastra, gcodeSequenzaTornio, passoGrosso, trovaT, trovaTornio, usoTornio, propostoLibero, rinumera, chiaveTornio, mancano };
  Object.assign(O, Ciclo);
  if (typeof module !== 'undefined' && module.exports) module.exports = O;
})(typeof self !== 'undefined' ? self : this);
