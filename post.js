// ===== Hich-Officina: post-processor (dal programma ISO dell'app ai linguaggi delle macchine) =====
// I programmi dell'app nascono in ISO; qui si traducono. Linguaggi:
//   iso      ISO con codici G e M e cicli G81-G89 (come esce dall'app): controlli Fanuc e simili
//   cicli    ISO con cicli a nome e parametri (CYCLE81..., MCALL, LIMS, G33 K), commenti con ;   fresa e tornio:
//            controlli Siemens Sinumerik
//   dialogo  dialogo a testo con righe numerate (L, TOOL CALL, CYCL DEF con parametri Q)          solo fresa:
//            controlli Heidenhain
// Si traducono i programmi generati dall'app (non le macro e non programmi qualsiasi). Sempre da provare a vuoto.
(function (radice) {
  'use strict';
  const O = typeof module !== 'undefined' && module.exports ? require('./calcoli.js') : radice.Officina;

  // Il nome della marca serve solo a dire con quali controlli e compatibile il programma (regola dell'utente).
  const LINGUAGGI = {
    iso: { nome: 'ISO - compatibile con controlli Fanuc e simili', fresa: true, tornio: true },
    cicli: { nome: 'Cicli a nome - compatibile con controlli Siemens Sinumerik', fresa: true, tornio: true, estensione: '.MPF' },
    dialogo: { nome: 'Dialogo a testo - compatibile con controlli Heidenhain', fresa: true, tornio: false, estensione: '.H' },
    personalizzato: { nome: 'ISO personalizzato - con le regole scritte da te', fresa: true, tornio: true }
  };

  const numero = v => { const s = O.gc(v); return s.endsWith('.') ? s.slice(0, -1) : s; };
  const segno = v => (v >= 0 ? '+' : '') + numero(v);

  /** Una riga ISO dell'app: {parole:{G:[],M:[],X..}, commento, testo}. */
  function leggi(riga) {
    let commento = '';
    const t = String(riga).replace(/\(([^)]*)\)/g, (x, c) => { commento += (commento ? ' ' : '') + c.trim(); return ' '; }).trim();
    const p = { G: [], M: [] };
    const re = /([A-Z])\s*(-?\d*\.?\d+)/g;
    let m;
    while ((m = re.exec(t.toUpperCase()))) {
      const v = Number(m[2]);
      if (m[1] === 'G') p.G.push(v); else if (m[1] === 'M') p.M.push(v); else p[m[1]] = v;
    }
    return { p, commento, testo: t };
  }

  /**
   * La prima riga che i due linguaggi non ISO leggerebbero in un altro modo (o niente): un programma scritto a mano o da un CAM puo averne. Meglio
   * nessuna traduzione che una con le quote sbagliate: origini e rotazioni, ritorni allo zero macchina, sottoprogrammi, assi girevoli, smussi sullo
   * spigolo, cicli in quote incrementali o ripetuti con K e L.
   */
  function rigaIntraducibile(righe, modo) {
    const NO = modo === 'tornio' ? [10, 20, 28, 30, 52, 53, 66] : [10, 15, 16, 20, 28, 30, 51, 52, 53, 66, 68, 69, 76, 87, 88, 92]; let inc = false, ciclo = false;
    for (const r of righe) {
      if (r === '%' || /^\s*O\d+/.test(r)) continue;
      const { p, testo } = leggi(r); if (!testo) continue;
      if (p.G.includes(91)) inc = true; if (p.G.includes(90)) inc = false;
      if (p.G.some(g => g === 80 || g >= 0 && g <= 3)) ciclo = false; if (modo !== 'tornio' && p.G.some(g => g >= 73 && g <= 89 && g !== 80)) ciclo = true;
      if (p.G.some(g => NO.includes(g)) || p.M.includes(98) || p.M.includes(99) || /,\s*[A-Z]/.test(testo) || ciclo && (inc || p.K !== undefined || p.L !== undefined) || ['A', 'B', 'C'].some(k => p[k] !== undefined)) return testo;
    }
    return null;
  }

  /**
   * Traduce. righe = programma ISO dell'app; opz = {linguaggio, modo:'fresa'|'tornio', nome}.
   * Ritorna {righe, estensione, avvisi, errore}.
   */
  function postProcessor(righe, opz) {
    const ling = (opz && opz.linguaggio) || 'iso';
    const modo = (opz && opz.modo) || 'fresa';
    const L = LINGUAGGI[ling];
    if (!L) return { errore: 'Linguaggio sconosciuto: ' + ling, righe: [] };
    if (!L[modo]) return { errore: 'Il linguaggio "' + L.nome + '" è solo per la fresa.', righe: [] };
    if (ling === 'iso') return { righe: righe.slice(), estensione: null, avvisi: [] };
    if (ling === 'personalizzato') return personalizzato(righe, (opz && opz.pers) || {});
    if (righe.some(r => /\bG65\b|#|WHILE|GOTO/.test(r))) return { errore: 'Le macro restano in ISO: il post traduce i programmi generati dall\'app.', righe: [] };
    const strana = rigaIntraducibile(righe, modo); if (strana) return { errore: 'Riga che non si può tradurre in questo linguaggio: ' + strana + '. Qui sotto resta il programma ISO.', righe: [] };
    const nome = O.ascii((opz && opz.nome) || 'PEZZO').toUpperCase().replace(/[^A-Z0-9_]/g, '_').slice(0, 24) || 'PEZZO';
    const r = ling === 'cicli' ? cicli(righe, modo, nome) : dialogo(righe, nome, opz || {}), male = r.righe.find(t => /NaN|undefined|Infinity/.test(t));
    return male ? { errore: 'Nel programma ISO manca un numero (' + male.trim().slice(0, 40).replace(/NaN|undefined|Infinity/g, '?') + '): non si può tradurre. Qui sotto resta il programma ISO.', righe: [] } : r;
  }

  // ----- ISO personalizzato: l'ISO dell'app con le regole della tua macchina -----
  /**
   * pers: {cambio: 'T{t} M6', m8: 'M8', m9: 'M9', g43: true, fine: 'M30', iniziali: 'testo a righe', finali: 'testo a righe', percento: true,
   *        commenti: 'tonde' | 'punto' | 'nessuno', decimali: 3, passoN: 0}. Cambio utensile: {t} = numero utensile. m8/m9 vuoti = si tolgono.
   * Le righe iniziali vanno dopo la riga del nome programma; le finali prima della fine programma.
   */
  function personalizzato(righe, pers) {
    const avvisi = [];
    const cambio = String(pers.cambio || 'T{t} M6'), m8 = pers.m8 === undefined ? 'M8' : String(pers.m8), m9 = pers.m9 === undefined ? 'M9' : String(pers.m9);
    const fine = String(pers.fine || 'M30'), g43 = pers.g43 !== false, percento = pers.percento !== false, comm = pers.commenti || 'tonde';
    const dec = Math.max(0, Math.min(5, pers.decimali === undefined || pers.decimali === '' ? 3 : Number(pers.decimali)));
    const passo = Math.max(0, Number(pers.passoN) || 0);
    const righeDi = t => String(t || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
    const ini = righeDi(pers.iniziali), fin = righeDi(pers.finali);
    const fmtN = (v) => { const x = Number(v); if (!isFinite(x)) return v; let t = x.toFixed(dec); if (t.indexOf('.') >= 0) t = t.replace(/0+$/, '').replace(/\.$/, ''); if (t === '-0') t = '0'; return /\./.test(String(v)) && !/\./.test(t) ? t + '.' : t; };   // X50. resta X50.: senza punto certe macchine leggono 0,05
    const out = [];
    let nome = false, finito = false;
    for (const r0 of righe) {
      let r = String(r0);
      if (r === '%') { if (percento) out.push('%'); continue; }
      if (/^N\d+\s/.test(r)) r = r.replace(/^N\d+\s+/, '');
      // commenti
      const sole = /^\(.*\)$/.test(r.trim());
      if (comm === 'punto') r = r.replace(/\(([^)]*)\)/g, (x, c) => '; ' + c).replace(/(;.*?)\s*;/g, '$1');
      else if (comm === 'nessuno') r = r.replace(/\([^)]*\)/g, '').trim();
      if (comm === 'nessuno' && sole) continue;
      if (!r.trim()) continue;
      const testoSenza = r.replace(/\([^)]*\)/g, ' ').replace(/;.*$/, '');
      // cambio utensile: T7 M6 (fresa) ; i torni (T0101) restano
      const mt = /^\s*T(\d+)\s+M6\b/.exec(testoSenza);
      if (mt) { const coda = r.replace(/^\s*T\d+\s+M6/, '').trim(); r = cambio.replace(/\{t\}/g, mt[1]) + (coda ? ' ' + coda : ''); }
      else {
        if (!g43) r = r.replace(/\bG43\s+H\d+\s*/g, '').replace(/\s+$/, '');
        if (/\bM8\b/.test(testoSenza)) r = r.replace(/\bM8\b/, m8).replace(/\s+$/, '');
        if (/\bM9\b/.test(testoSenza)) r = r.replace(/\bM9\b/, m9).replace(/\s+$/, '');
        if (/\bM30\b/.test(testoSenza)) { fin.forEach(x => out.push(x)); finito = true; r = r.replace(/\bM30\b/, fine); }
        // decimali delle coordinate
        r = r.replace(/(^|[\s(])([XYZIJKRUWAB])(-?\d*\.?\d+)/g, (x, pre, l, v) => (/^[(;]/.test(pre) ? x : pre + l + fmtN(v)));
      }
      if (!r.trim()) continue;
      out.push(r);
      if (!nome && /^O\d+/.test(r.trim())) { nome = true; ini.forEach(x => out.push(x)); }
    }
    if (!nome && ini.length) { avvisi.push('Righe iniziali non inserite: nel programma non c\'è la riga del numero (O....).'); }
    if (!finito && fin.length) avvisi.push('Righe finali non inserite: nel programma non c\'è M30.');
    let k = 0;
    const num = passo > 0 ? out.map(r => (r === '%' || /^O\d+/.test(r) ? r : 'N' + (++k * passo) + ' ' + r)) : out;
    avvisi.push('Regole personalizzate applicate al testo ISO: controlla le prime righe e prova a vuoto.');
    return { righe: num, estensione: null, avvisi };
  }

  /** Dal piano R del ciclo ISO: superficie da cui parte il foro e distanza di sicurezza (R2 = superficie Z0 e 2 mm). */
  const piano = r => (r > 0 ? { sdis: r, sup: 0 } : { sdis: 2, sup: r === undefined ? 0 : r - 2 });

  // ----- ISO con cicli a nome -----
  function cicli(righe, modo, nome) {
    const out = [], avvisi = [];
    const tornio = modo === 'tornio';
    let z = null, s = null, lims = null, inCiclo = false, f = null;
    for (const r of righe) {
      if (r === '%') continue;
      const { p, commento, testo } = leggi(r);
      if (/^O\d+/.test(testo)) { if (commento) out.push('; ' + commento); continue; }
      if (!testo) { if (commento) out.push('; ' + commento); continue; }
      const gs = p.G.map(g => Math.round(g));
      if (gs.includes(21)) { out.push(tornio ? 'G18 G90 G71 G40 G95 DIAMON' : 'G17 G90 G71 G40'); continue; }
      if (p.T !== undefined && !gs.length && p.M.includes(6)) { out.push('T' + numero(p.T) + ' D1'); out.push('M6'); continue; }
      if (p.T !== undefined && tornio) { const t = Math.floor(p.T / 100) || p.T; const c = p.T % 100; out.push('T' + t + ' D' + (c && c !== t ? c : 1)); continue; }   // T0404 = utensile 4, primo tagliente
      if (gs.includes(50) && tornio) { lims = p.S; continue; }
      if (gs.includes(43)) { z = p.Z; out.push('G0 Z' + numero(p.Z) + (p.M.includes(8) ? ' M8' : '')); continue; }
      if (gs.includes(96)) { s = p.S; out.push('G96 S' + numero(p.S) + (lims ? ' LIMS=' + numero(lims) : '') + (p.M.length ? ' ' + p.M.map(m => 'M' + m).join(' ') : '')); continue; }
      if (gs.includes(97) || (p.S !== undefined && !gs.length)) { s = p.S; out.push(r.replace(/\.(?=\s|$)/g, '')); continue; }
      // qui G70 e G71 vogliono dire pollici e millimetri: un ciclo lasciato com'e sarebbe pericoloso
      if (tornio && gs.some(g => g >= 70 && g <= 76)) return { errore: 'I cicli fissi del tornio (G70-G76) non esistono in questo linguaggio: rifai il programma scegliendo "Passate scritte una per una". Qui sotto resta il programma ISO.', righe: [] };
      if (tornio && gs.some(g => g >= 81 && g <= 89)) return { errore: 'I cicli di foratura del tornio (G81-G89) non esistono in questo linguaggio: scrivi le beccate una per una. Qui sotto resta il programma ISO.', righe: [] };
      if (gs.includes(4)) { out.push('G4 F' + numero(p.X !== undefined ? p.X : (p.P || 0) / 1000)); continue; }
      const ciclo = !tornio ? gs.find(g => [73, 81, 82, 83, 84, 85, 86].includes(g)) : undefined;
      if (ciclo) {
        const rtp = z !== null ? z : 50, { sdis, sup } = piano(p.R), dp = p.Z;
        const ff = p.F !== undefined ? p.F : f;
        if (ff) out.push('F' + numero(ff));
        let c;
        if (ciclo === 81) c = 'CYCLE81(' + [rtp, sup, sdis, dp].map(numero).join(', ') + ')';
        else if (ciclo === 82) c = 'CYCLE82(' + [rtp, sup, sdis, dp].map(numero).join(', ') + ', , ' + numero((p.P || 300) / 1000) + ')';
        else if (ciclo === 83 || ciclo === 73) {
          const q = p.Q || 2;
          c = 'CYCLE83(' + [rtp, sup, sdis, dp].map(numero).join(', ') + ', , ' + numero(sup - q) + ', , ' + numero(q) + ', 0, 0, 1, ' + (ciclo === 83 ? 1 : 0) + ')';
        } else if (ciclo === 84) {
          const pit = s && ff ? ff / s : 1;
          c = 'CYCLE84(' + [rtp, sup, sdis, dp].map(numero).join(', ') + ', , 0, 3, , ' + numero(pit) + ', 0, ' + numero(s || 100) + ', ' + numero(s || 100) + ')';
        } else {
          c = 'CYCLE85(' + [rtp, sup, sdis, dp].map(numero).join(', ') + ', , 0, ' + numero(ff || 100) + ', ' + numero(ff || 100) + ')';
          if (ciclo === 86) avvisi.push('G86 tradotto con CYCLE85 (uscita in avanzamento).');
        }
        out.push('MCALL ' + c);
        out.push('X' + numero(p.X) + ' Y' + numero(p.Y));
        inCiclo = true;
        continue;
      }
      if (gs.includes(80)) { if (inCiclo) out.push('MCALL'); inCiclo = false; continue; }
      if (gs.includes(32) || gs.includes(33)) {
        out.push('G33' + (p.X !== undefined ? ' X' + numero(p.X) : '') + (p.Z !== undefined ? ' Z' + numero(p.Z) : '') + ' K' + numero(p.F));
        continue;
      }
      if (p.F !== undefined) f = p.F;
      if (p.Z !== undefined) z = p.Z;
      // il resto (G0 G1 G54 M3 M5 M8 M9 M30, posizioni nei cicli) resta com'e, senza il punto finale dei numeri
      out.push(testo.replace(/(\d)\.(?=\s|$)/g, '$1').replace(/^((?:N\d+ )?G0?[23]\b.*) R(?=\d)/, '$1 CR=') + (commento ? ' ; ' + commento : ''));
    }
    return { righe: out, estensione: '.MPF', avvisi, nomeFile: nome + '.MPF' };
  }

  // ----- dialogo a testo -----
  const CICLI_DIALOGO = {
    foratura: (q) => ['CYCL DEF 200 FORATURA ~', 'Q200=' + segno(q.sdis) + ' ;DISTANZA DI SICUREZZA ~', 'Q201=' + segno(q.dp - q.sup) + ' ;PROFONDITà ~',
      'Q206=' + segno(q.f) + ' ;AVANZAMENTO IN PROFONDITà ~', 'Q202=' + segno(q.passo) + ' ;PROFONDITà INCREMENTO ~', 'Q210=+0 ;TEMPO ATTESA SOPRA ~',
      'Q203=' + segno(q.sup) + ' ;COORD. SUPERFICIE ~', 'Q204=' + segno(q.sic2) + ' ;2. DISTANZA SICUREZZA ~', 'Q211=' + segno(q.sosta) + ' ;TEMPO ATTESA SOTTO'],
    alesatura: (q) => ['CYCL DEF 201 ALESATURA ~', 'Q200=' + segno(q.sdis) + ' ;DISTANZA DI SICUREZZA ~', 'Q201=' + segno(q.dp - q.sup) + ' ;PROFONDITà ~',
      'Q206=' + segno(q.f) + ' ;AVANZAMENTO IN PROFONDITà ~', 'Q211=+0 ;TEMPO ATTESA SOTTO ~', 'Q208=' + segno(q.f) + ' ;AVANZAMENTO DI RITORNO ~',
      'Q203=' + segno(q.sup) + ' ;COORD. SUPERFICIE ~', 'Q204=' + segno(q.sic2) + ' ;2. DISTANZA SICUREZZA'],
    maschiatura: (q) => ['CYCL DEF 207 MASCHIATURA RIGIDA ~', 'Q200=' + segno(q.sdis) + ' ;DISTANZA DI SICUREZZA ~', 'Q201=' + segno(q.dp - q.sup) + ' ;PROFONDITà ~',
      'Q239=' + segno(q.pitch) + ' ;PASSO FILETTATURA ~', 'Q203=' + segno(q.sup) + ' ;COORD. SUPERFICIE ~', 'Q204=' + segno(q.sic2) + ' ;2. DISTANZA SICUREZZA']
  };
  function dialogo(righe, nome, opz) {
    const out = [], avvisi = [];
    let n = 0;
    const b = t => { out.push((n++) + ' ' + t); };
    const cont = t => { out.push('  ' + t); };
    // grezzo dalle quote di lavoro
    let blk = opz.grezzo || null;
    if (!blk && O.eseguiISO) {
      const r = O.eseguiISO(righe.join('\n'), { modo: 'fresa' });
      const Lm = r.limiti;
      if (Lm.x.minLavoro !== null) blk = { x0: Lm.x.minLavoro, y0: Lm.y.minLavoro, z0: Math.min(Lm.z.minLavoro, -1), x1: Lm.x.maxLavoro, y1: Lm.y.maxLavoro, z1: 0 };
    }
    b('BEGIN PGM ' + nome + ' MM');
    if (blk) {
      b('BLK FORM 0.1 Z X' + segno(blk.x0) + ' Y' + segno(blk.y0) + ' Z' + segno(blk.z0));
      b('BLK FORM 0.2 X' + segno(blk.x1) + ' Y' + segno(blk.y1) + ' Z' + segno(blk.z1));
    }
    let origine = 0, comp = 'R0', X = null, Y = null, Z = null, Fm = null, t = null, s = null, mAttese = [], inCiclo = false, zIn = null;
    const mStr = () => { if (!mAttese.length) return ''; let m = [...new Set(mAttese)]; if (m.includes(30)) m = [30]; if (m.includes(3) && m.includes(8)) m = m.filter(k => k !== 3 && k !== 8).concat(13); mAttese = []; return ' ' + m.map(k => 'M' + k).join(' '); };
    const L = (x, y, z, rapido, f) => {
      let c = 'L';
      if (x !== undefined && x !== X) { c += ' X' + segno(x); X = x; }
      if (y !== undefined && y !== Y) { c += ' Y' + segno(y); Y = y; }
      if (z !== undefined && z !== Z) { c += ' Z' + segno(z); Z = z; }
      if (c === 'L' && !mAttese.length) return;
      if (c === 'L') c += ' Z' + segno(Z === null ? 50 : Z);
      c += ' ' + comp + ' ' + (rapido ? 'FMAX' : (f && f !== Fm ? 'F' + numero(f) : (Fm ? 'F' + numero(Fm) : 'F100')));
      if (!rapido && f) Fm = f;
      b(c + mStr());
    };
    /** Arco: centro con CC, poi C (nel piano) o CP con angolo e Z incrementali (elica). La compensazione attiva resta. */
    const arco = (p, orario) => {
      const x = p.X === undefined ? X : p.X, y = p.Y === undefined ? Y : p.Y, z = p.Z === undefined ? Z : p.Z, F = p.F || Fm || 100;
      let cx, cy;
      if (p.R !== undefined) {
        const dx = x - X, dy = y - Y, d = Math.hypot(dx, dy), h = Math.sqrt(Math.max(0, p.R * p.R - d * d / 4)) * ((orario ? 1 : -1) * (p.R < 0 ? -1 : 1));
        cx = X + dx / 2 + h * dy / d; cy = Y + dy / 2 - h * dx / d;
      } else { cx = X + (p.I || 0); cy = Y + (p.J || 0); }
      if (![x, y, cx, cy].every(Number.isFinite)) return false;
      b('CC X' + segno(cx) + ' Y' + segno(cy));
      const coda = ' DR' + (orario ? '-' : '+') + ' F' + numero(F);
      if (z !== Z) {
        let a = (Math.atan2(y - cy, x - cx) - Math.atan2(Y - cy, X - cx)) * 180 / Math.PI;
        if (orario) { while (a >= -1e-3) a -= 360; } else while (a <= 1e-3) a += 360;
        b('CP IPA' + segno(a) + ' IZ' + segno(z - Z) + coda + mStr());
      } else b('C X' + segno(x) + ' Y' + segno(y) + coda + mStr());
      X = x; Y = y; Z = z; Fm = F;
      return true;
    };
    for (const r of righe) {
      if (r === '%') continue;
      const { p, commento, testo } = leggi(r);
      if (/^O\d+/.test(testo)) { if (commento) b('; ' + commento); continue; }
      if (!testo) { if (commento) b('; ' + commento.replace(/[~]/g, '')); continue; }
      const gs = p.G.map(g => Math.round(g));
      if (gs.includes(21)) continue;
      { const o = gs.find(g => g >= 54 && g <= 59);
        if (o && origine && origine !== o) return { errore: 'Il programma usa più origini (G' + origine + ', G' + o + '): in questo linguaggio usa i pezzi a passo fisso con uno zero solo. Qui sotto resta il programma ISO.', righe: [] };
        if (o) { if (!origine) b('; ORIGINE: PRESET ATTIVO (G' + o + ' NEL PROGRAMMA ISO)'); origine = o; continue; } }
      if (p.T !== undefined && p.M.includes(6)) { t = p.T; continue; }
      if (p.S !== undefined && !gs.length) {
        s = p.S;
        if (mAttese.length && Z !== null) L(undefined, undefined, undefined, true);   // M5 e M9 prima del cambio, mai insieme all'M3 dell'utensile nuovo
        X = Y = Z = null;   // dopo il cambio le quote si riscrivono tutte
        b('TOOL CALL ' + numero(t || 1) + ' Z S' + numero(s));
        if (p.M.includes(3)) mAttese.push(3);
        continue;
      }
      if (gs.includes(43)) { if (p.M.includes(8)) mAttese.push(8); L(X === null ? undefined : X, Y === null ? undefined : Y, p.Z, true); zIn = p.Z; continue; }
      const ciclo = gs.find(g => [73, 81, 82, 83, 84, 85, 86].includes(g));
      if (ciclo) {
        const f = p.F !== undefined ? p.F : Fm || 100;
        const q = Object.assign(piano(p.R), { dp: p.Z, f, passo: (ciclo === 83 || ciclo === 73) ? (p.Q || 2) : Math.abs(p.Z - piano(p.R).sup), sic2: (Z !== null ? Z : 50) - piano(p.R).sup, sosta: ciclo === 82 ? (p.P || 300) / 1000 : 0, pitch: s ? f / s : 1 });
        const righeC = ciclo === 84 ? CICLI_DIALOGO.maschiatura(q) : (ciclo === 85 || ciclo === 86) ? CICLI_DIALOGO.alesatura(q) : CICLI_DIALOGO.foratura(q);
        b(righeC[0]); righeC.slice(1).forEach(cont);
        if (ciclo === 73) avvisi.push('G73 tradotto con il ciclo 200 (scarico completo del truciolo).');
        mAttese.push(99);
        L(p.X, p.Y, undefined, true);
        inCiclo = true;
        continue;
      }
      if (gs.includes(80)) { inCiclo = false; continue; }
      if (inCiclo && (p.X !== undefined || p.Y !== undefined) && !gs.length) { mAttese.push(99); L(p.X, p.Y, undefined, true); continue; }
      if (gs.includes(41)) comp = 'RL'; else if (gs.includes(42)) comp = 'RR'; else if (gs.includes(40)) comp = 'R0';
      if (gs.includes(2) || gs.includes(3)) {
        if (p.M.length) mAttese.push(...p.M);
        if (!arco(p, gs.includes(2))) return { errore: 'Riga che non si può tradurre in questo linguaggio: ' + r + '. Qui sotto resta il programma ISO.', righe: [] };
        continue;
      }
      if (gs.includes(0) || gs.includes(1) || (!gs.some(g => g !== 40 && g !== 41 && g !== 42) && [p.X, p.Y, p.Z].some(v => v !== undefined))) {
        const rap = gs.includes(0);
        if (p.M.length) mAttese.push(...p.M);
        if (X === null && p.X === undefined && rap) { L(p.X, p.Y, p.Z, true); continue; }
        L(p.X, p.Y, p.Z, rap, p.F);
        continue;
      }
      if (p.M.length && !gs.length) {
        const ms = p.M.map(Math.round);
        if (ms.includes(30)) { mAttese.push(30); L(undefined, undefined, undefined, true); continue; }
        mAttese.push(...ms);
        continue;
      }
      // un programma con una riga in meno taglia un altro pezzo: meglio niente
      return { errore: 'Riga che non si può tradurre in questo linguaggio: ' + r + '. Qui sotto resta il programma ISO.', righe: [] };
    }
    if (mAttese.length) L(undefined, undefined, undefined, true);
    b('END PGM ' + nome + ' MM');
    return { righe: out, estensione: '.H', avvisi, nomeFile: nome + '.H' };
  }

  const Post = { LINGUAGGI, postProcessor };
  Object.assign(O, Post);
  if (typeof module !== 'undefined' && module.exports) module.exports = O;
})(typeof self !== 'undefined' ? self : this);
