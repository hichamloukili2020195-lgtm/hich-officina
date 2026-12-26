// ===== Hich-Officina: programmi del tornio (G-code ISO, diametri in X, avanzamento al giro), senza interfaccia =====
// Diviso da calcoli.js: si aggiunge a Officina (nel browser dopo calcoli.js; in node lo carica calcoli.js stesso).
(function (radice) {
  'use strict';
  const O = typeof module !== 'undefined' && module.exports ? require('./calcoli.js') : radice.Officina;
  const { campoNonValido, filetto, foratura, giri, num, passateFiletto } = O;

  // ----- G-code tornio (ISO, diametri in X, avanzamento al giro) -----
  /** Numero per il G-code: sempre con il punto, al massimo 3 decimali. */
  function gc(x) {
    let s = (Math.round(x * 1000) / 1000).toFixed(3).replace(/0+$/, '');
    if (s === '-0.') s = '0.';
    return s;
  }
  const leg = v => gc(v).replace(/\.$/, '');   // numero per le note (senza il punto finale dell'ISO)
  const pad2 = t => String(Math.max(0, Math.round(t))).padStart(2, '0');

  /**
   * Genera un programma per tornio.
   * c = impostazioni comuni {num, nome, t, vc, nmax, f, codLimite:'G50'|'G92', codFiletto:'G32'|'G33', refrig}
   * op = 'sgrossatura' | 'sfacciatura' | 'gola' | 'filetto'
   * Ritorna {righe, percorso:[{x,z,rapido}], grezzo:{d,l}, avvisi, errore}
   */
  function gcodeTornio(op, c) {
    const R = [], P = [], avvisi = [];
    let x0 = 0, z0 = 0;
    const va = (x, z, rapido, extra) => {
      const parti = [rapido ? 'G0' : 'G1'];
      if (x !== null && x !== x0) parti.push('X' + gc(x));
      if (z !== null && z !== z0) parti.push('Z' + gc(z));
      if (extra) parti.push(extra);
      if (parti.length === 1) return;
      R.push(parti.join(' '));
      O.basta(P.length, O.MAX_MOVIMENTI);
      P.push({ x0, z0, x: x === null ? x0 : x, z: z === null ? z0 : z, rapido });
      if (x !== null) x0 = x;
      if (z !== null) z0 = z;
    };
    const err = e => ({ errore: e, righe: [], percorso: [], avvisi: [] });
    const pos = v => v > 0;
    const tx = v => String(Math.round(v * 1000) / 1000).replace('.', ',');   // numeri nei messaggi
    { const k = campoNonValido(c); if (k) return err('Il valore di "' + k + '" non è valido (numero infinito, non numerico o enorme).'); }
    if (!pos(c.dg)) return err('Diametro del grezzo mancante.');
    if (!pos(c.nmax)) return err('Giri massimi mancanti.');

    const sic = c.dg + 2;             // diametro di sicurezza
    const zSic = 2;
    R.push('%');
    R.push('O' + String(Math.max(1, Math.round(c.num || 1))).padStart(4, '0') + ' (' + (O.ascii(c.nome).trim() || O.ascii(op)).toUpperCase().replace(/[()]/g, '') + ')');
    R.push('(' + O.com('Controllare il programma prima di lavorare') + ')');
    R.push('G21 G18 G40 G99');
    R.push('T' + pad2(c.t || 1) + pad2(c.t || 1));
    const refrig = c.refrig === false ? '' : ' M8';

    /** Esegue fn tenendo il percorso ma togliendo le righe: per mostrare i cicli fissi nell'anteprima. */
    const soloPercorso = fn => { const k = R.length; fn(); R.length = k; };
    /** Un tratto di profilo (in Z e raggio) come riga G1/G2/G3 con il percorso spezzato. */
    const tratto = (t, extraPrimo) => {
      if (t.tipo === 'L') { va(t.q.b * 2, t.q.a, false, extraPrimo); return; }
      R.push((t.cw ? 'G2' : 'G3') + ' X' + gc(t.q.b * 2) + ' Z' + gc(t.q.a) + ' R' + gc(t.r) + (extraPrimo ? ' ' + extraPrimo : ''));
      const a0 = Math.atan2(t.p.b - t.c.b, t.p.a - t.c.a), a1 = Math.atan2(t.q.b - t.c.b, t.q.a - t.c.a), rr = Math.hypot(t.p.a - t.c.a, t.p.b - t.c.b);
      let d = a1 - a0;
      if (t.cw) { while (d > 1e-9) d -= 2 * Math.PI; } else { while (d < -1e-9) d += 2 * Math.PI; }
      const k = Math.max(4, Math.ceil(Math.abs(d) * rr / 0.5));
      for (let i = 1; i <= k; i++) {
        const an = a0 + d * i / k, nz = i === k ? t.q.a : t.c.a + rr * Math.cos(an), nx = i === k ? t.q.b * 2 : 2 * (t.c.b + rr * Math.sin(an));
        P.push({ x0, z0, x: nx, z: nz, rapido: false }); x0 = nx; z0 = nz;
      }
    };
    /** Sgrossatura e finitura di un profilo esterno (a passate o con i cicli G71/G70). */
    const profiloEsterno = (punti, o) => {
      if (!O.trattiTornio) return 'Profili non disponibili.';
      const g = O.trattiTornio(punti);
      if (g.errore) return g.errore;
      avvisi.push(...g.avvisi);
      const tr = g.tratti, p0 = tr[0].p, zIn = p0.a + 2, ff = pos(o.ff) ? o.ff : c.f / 2;
      const ultimo = tr[tr.length - 1].q;
      if (ultimo.b * 2 > o.dg + 1e-6) return 'Il profilo esce dal grezzo (D' + gc(ultimo.b * 2) + ' oltre D' + gc(o.dg) + ').';
      // l'ultimo pezzo in X verso il grezzo, se e piu corto di 1 mm, si unisce all'uscita: la strada e la stessa, ma un tratto piu corto del
      // raggio della punta dentro la compensazione G42 manderebbe la macchina in allarme
      const uscita = tr[tr.length - 1], corto = tr.length > 1 && uscita.tipo === 'L' && Math.abs(uscita.q.a - uscita.p.a) < 1e-9 && uscita.q.b > uscita.p.b && uscita.q.b - uscita.p.b < 1;
      const trF = corto ? tr.slice(0, -1) : tr;
      const poli = O.polilineaProfilo(tr, 0.3);
      const sg = O.sgrossaTornio(poli, o.dg, o.ap, o.sx || 0, o.sz || 0, zIn, p0.a + (o.sz || 0));
      const aCiclo = o.metodo === 'ciclo';
      if (!sg.monotono) {
        if (sg.tasche && !aCiclo) avvisi.push('Il profilo ha gole: la sgrossatura le scava a tasche, un livello alla volta (la lama deve entrare nella gola: controlla che sia più stretta della larghezza della gola).');
        else if (sg.tasche) avvisi.push('ATTENZIONE: il profilo ha gole e il ciclo G71 (tipo I) non le scava: la finitura le farebbe in una passata sola. Scegli "A passate" (le scava a tasche) oppure fai le gole a parte.');
        else avvisi.push('ATTENZIONE: il profilo ha sottosquadri: la sgrossatura non li scava e la finitura li farebbe in una passata sola. Toglili dal profilo e fai la gola a parte.');
      }
      const corpo = () => {
        sg.passate.forEach(pa => {
          if (pa.tasca) {
            if (aCiclo) return;   // il G71 non scava le tasche: nel percorso non ci sono
            // tasca: fuori dal grezzo, in mezzo alla gola, giu fino al livello gia libero, entrata, passata fino ai due fianchi, uscita
            const zc = (pa.z0 + pa.z1) / 2;
            va(o.dg + 2, null, true);
            va(null, zc, true);
            va(pa.xAlto, null, true);
            va(pa.x, null, false, 'F' + gc(c.f));
            va(null, pa.z1, false);
            va(null, pa.z0, false);
            va(pa.xAlto, null, true);
            va(o.dg + 2, null, true);
            va(null, zIn, true);
            return;
          }
          va(pa.x, null, true);
          va(null, pa.z1, false, 'F' + gc(c.f));
          va(pa.x + 1, pa.z1 + 0.5, false);
          va(null, zIn, true);
        });
        // passata sul profilo con il sovrametallo, per togliere gli scalini
        if (sg.passate.length && ((o.sx || 0) > 0 || (o.sz || 0) > 0)) {
          const sp = poli.map(q => ({ x: 2 * (q.b + (o.sx || 0) / 2), z: q.a + (o.sz || 0) }));
          va(sp[0].x, zIn, true);
          sp.forEach(q => va(q.x, Math.min(q.z, zIn), false));
          va(o.dg + 2, null, false);
          va(null, zIn, true);
        }
      };
      const fin = () => {
        va(p0.b * 2, zIn, true);
        va(null, p0.a, false, 'F' + gc(ff));
        R[R.length - 1] = R[R.length - 1].replace(/^G1/, 'G1 G42');
        trF.forEach(t => tratto(t));
        if (ultimo.b * 2 < o.dg + 2) va(o.dg + 2, null, false);
        R.push('G40'); va(null, zIn, true);
      };
      if (o.metodo === 'ciclo') {
        soloPercorso(() => { corpo(); if (o.finitura) fin(); });
        R.push('G71 U' + gc(o.ap) + ' R0.5');
        R.push('G71 P100 Q200 U' + gc(o.sx || 0) + ' W' + gc(o.sz || 0) + ' F' + gc(c.f));
        R.push('N100 G0 G42 X' + gc(p0.b * 2));
        R.push('G1 Z' + gc(p0.a) + ' F' + gc(ff));
        trF.forEach(t => R.push(t.tipo === 'L' ? 'G1 X' + gc(t.q.b * 2) + ' Z' + gc(t.q.a) : (t.cw ? 'G2' : 'G3') + ' X' + gc(t.q.b * 2) + ' Z' + gc(t.q.a) + ' R' + gc(t.r)));
        R.push('N200 G1 X' + gc(o.dg + 2));
        if (o.finitura) R.push('G70 P100 Q200');
        R.push('G40');
        x0 = o.dg + 2; z0 = zIn;
        avvisi.push('Cicli fissi G71 (sgrossatura) e G70 (finitura) con il profilo da N100 a N200.');
      } else { corpo(); if (o.finitura) { R.push('(' + O.com('Finitura') + ')'); fin(); } }
      avvisi.push(sg.passate.length + ' passate di sgrossatura. Finitura con G42: nel correttore il raggio della punta e il suo quadrante.');
      return null;
    };
    const avvioG96 = () => {
      R.push((c.codLimite || 'G50') + ' S' + Math.round(c.nmax));
      R.push('G96 S' + Math.round(c.vc) + ' M3');
    };
    x0 = NaN; z0 = NaN;

    if (op === 'sgrossatura') {
      const { dg, df, l, ap, sx = 0, sz = 0, smusso = 0 } = c;
      if (!pos(df) || df >= dg) return err('Il diametro finito deve essere minore del grezzo.');
      if (!pos(l)) return err('Lunghezza mancante.');
      if (!pos(ap)) return err('Profondità di passata mancante.');
      if (!pos(c.vc) || !pos(c.f)) return err('Velocità di taglio e avanzamento mancanti.');
      if (c.metodo === 'ciclo') {
        avvioG96();
        va(sic, 2, true, refrig.trim());
        const pt = smusso > 0 ? [{ x: df - 2 * smusso, z: 0 }, { x: df, z: -smusso }] : [{ x: df, z: 0 }];
        pt.push({ x: df, z: -l }, { x: dg, z: -l });
        const e = profiloEsterno(pt, { dg, ap, sx, sz, ff: c.ff, finitura: c.finitura, metodo: 'ciclo' });
        if (e) return err(e);
      } else {
      avvioG96();
      va(sic, zSic, true, refrig.trim());
      const xFin = df + sx, zFin = -(l - sz);
      let x = dg, passate = 0;
      while (x > xFin + 1e-9) { O.basta(passate, O.MAX_PASSATE);
        x = Math.max(x - 2 * ap, xFin);
        va(x, null, true);
        va(null, zFin, false, 'F' + gc(c.f));
        va(x + 1, null, false);
        va(null, zSic, true);
        passate++;
      }
      if (c.finitura) {
        const ff = pos(c.ff) ? c.ff : c.f / 2;
        R.push('(' + O.com('Finitura') + ')');
        if (pos(c.tf) && c.tf !== c.t) {
          va(c.xCambio || sic + 20, c.zCambio || 50, true);
          R.push('T' + pad2(c.tf) + pad2(c.tf));
        }
        if (pos(c.vcf)) R.push('G96 S' + Math.round(c.vcf) + ' M3');
        if (smusso > 0) {
          va(df - 2 * smusso - 2, 1, true);
          va(df, -smusso, false, 'F' + gc(ff));
        } else {
          va(df, 1, true);
          va(null, 0, false, 'F' + gc(ff));
        }
        va(null, -l, false);
        va(dg + 1, null, false);
        va(sic, null, true);
        va(null, zSic, true);
        if (df - 2 * smusso - 2 < 0) avvisi.push('Smusso troppo grande per il diametro.');
      }
      avvisi.push(passate + ' passate di sgrossatura.');
      avvisi.push('Senza compensazione del raggio della punta: su smussi e coni la quota esce spostata del raggio.');
      }
    } else if (op === 'sfacciatura') {
      const { dg, s, ap } = c;
      if (!pos(s) || !pos(ap)) return err('Sovrametallo e profondità mancanti.');
      if (!pos(c.vc) || !pos(c.f)) return err('Velocità di taglio e avanzamento mancanti.');
      avvioG96();
      va(sic, s + 1, true, refrig.trim());
      let passate = 0;
      const sfaccia = () => {
        let z = s;
        while (z > 1e-9) { O.basta(passate, O.MAX_PASSATE);
          z = Math.max(z - ap, 0);
          va(null, z, true);
          va(-0.8, null, false, 'F' + gc(c.f));
          va(null, z + 1, true);
          va(sic, null, true);
          passate++;
        }
      };
      if (c.metodo === 'ciclo') {
        soloPercorso(sfaccia);
        R.push('G72 W' + gc(ap) + ' R0.5');
        R.push('G72 P100 Q200 U0 W0 F' + gc(c.f));
        R.push('N100 G0 Z0');
        R.push('N200 G1 X-0.8');
        x0 = sic; z0 = s + 1;
        avvisi.push('Ciclo fisso G72 (sgrossatura frontale) con la faccia da N100 a N200.');
      } else sfaccia();
      avvisi.push(passate + ' passate fino a Z0, la punta supera il centro di 0.4 mm.');
    } else if (op === 'gola') {
      const { dg, dfondo, zg, b, w } = c;
      if (!pos(dfondo) || dfondo >= dg) return err('Il diametro del fondo deve essere minore del grezzo.');
      if (!pos(b) || !pos(w)) return err('Larghezza della gola e dell\'utensile mancanti.');
      if (w > b + 1e-9) return err('L\'utensile è più largo della gola.');
      if (!pos(c.vc) || !pos(c.f)) return err('Velocità di taglio e avanzamento mancanti.');
      if (zg > 0) return err('La Z della gola deve essere 0 o negativa.');
      avvioG96();
      const xG = Math.max(dg + 1, pos(c.dAvv) ? c.dAvv + 2 : 0);   // sopra il diametro piu grosso che sta davanti alla gola
      va(xG, zSic, true, refrig.trim());
      const passo = 0.8 * w, zUltima = zg - (b - w);
      const zz = [];
      for (let z = zg; z > zUltima + 1e-9; z -= passo) { O.basta(zz.length, O.MAX_PASSATE); zz.push(z); }
      zz.push(zUltima);
      const affonda = () => { for (const z of zz) { va(null, z, true); va(dg + 1, null, true); va(dfondo, null, false, 'F' + gc(c.f)); va(dg + 1, null, true); } };
      if (c.metodo === 'ciclo') {
        va(null, zg, true);
        va(dg + 1, null, true);
        soloPercorso(affonda);
        R.push('G75 R0.5');
        R.push('G75 X' + gc(dfondo) + ' Z' + gc(zUltima) + ' P' + Math.round((pos(c.q) ? c.q : (dg - dfondo) / 2) * 1000) + ' Q' + Math.round(passo * 1000) + ' F' + gc(c.f));
        avvisi.push('Ciclo fisso G75 (P e Q in millesimi di mm).');
      } else affonda();
      va(Math.max(sic, xG), null, true);
      va(null, zSic, true);
      avvisi.push(zz.length + ' affondamenti. Z riferita al fianco DESTRO dell\'utensile.');
    } else if (op === 'zigrinatura') {
      // zigrinatura a pressione: giri fissi bassi, l'utensile entra di mezza profondita del passo e scorre lungo il tratto
      const { d, za, zb } = c, pz = pos(c.pz) ? c.pz : 1;
      if (!pos(d)) return err('Diametro da zigrinare mancante.');
      if (!(za > zb)) return err('Il tratto da zigrinare ha lunghezza zero.');
      const giriZ = Math.round(c.giri || 0);
      if (!pos(giriZ)) return err('Giri al minuto mancanti.');
      if (giriZ > c.nmax) return err('I giri superano il massimo impostato.');
      const fz = pos(c.f) ? c.f : 0.15, dz = Math.round((d - 0.5 * pz) * 1000) / 1000;
      R.push('G97 S' + giriZ + ' M3');
      const xZ = Math.max(d, pos(c.dAvv) ? c.dAvv : 0) + 2;
      va(xZ, za + 1, true, refrig.trim());
      va(d + 2, null, true);
      va(dz, null, false, 'F0.05');
      va(null, zb, false, 'F' + gc(fz));
      va(xZ, null, true);
      va(null, zSic, true);
      avvisi.push('Zigrinatura ' + (c.incrociata ? 'incrociata' : 'diritta') + ' passo ' + tx(pz) + ': entra a Ø' + tx(dz) + ' e scorre da Z' + tx(za) + ' a Z' + tx(zb) + '. Il diametro della zigrinatura cresce: tornisci il cilindro un po\' sotto misura e prova su un pezzo di scarto.');
    } else if (op === 'filetto') {
      const { d, p, l, n } = c;
      if (!pos(d) || !pos(p) || !pos(l)) return err('Diametro, passo e lunghezza mancanti.');
      const np = Math.max(1, Math.round(n || 6)); if (np > O.MAX_PAS_FIL) return err('Troppe passate di filettatura: al massimo ' + O.MAX_PAS_FIL + '.');
      const giriF = Math.round(c.giri || 0);
      if (!pos(giriF)) return err('Giri al minuto mancanti.');
      if (giriF > c.nmax) return err('I giri superano il massimo impostato.');
      const trap = c.tipoFil === 'trapezio';
      const h = pos(c.h) ? c.h : trap ? 0.5 * p + (p <= 1.5 ? 0.15 : p <= 5 ? 0.25 : p <= 12 ? 0.5 : 1) : 0.613343 * p;
      const ang = c.ang > 0 ? Math.round(c.ang) : trap ? 30 : 60;
      const d2 = pos(c.d2) ? c.d2 : d;            // diametro alla fine: diverso = filetto conico
      const zs = c.zs < 0 && -c.zs < l ? c.zs : 0;                 // dove comincia il tratto filettato (0 = la faccia)
      const corsa = pos(c.corsa) ? c.corsa : Math.max(3 * p, 3);   // rincorsa prima del filetto
      const zA = zs + corsa, dIn = d - (d2 - d) * corsa / (l + zs);   // diametro allungato fino al punto di partenza
      const xR = Math.max(dIn, d2, pos(c.dCorsa) ? c.dCorsa : 0) + 2, xV = Math.max(xR, pos(c.dAvv) ? c.dAvv + 2 : 0);   // ritorno e avvicinamento
      R.push('G97 S' + giriF + ' M3');
      if (zs < 0) { va(xV, zSic, true, refrig.trim()); va(null, zA, true); va(xR, null, true); } else va(xR, zA, true, refrig.trim());
      const prof = passateFiletto(h, np);
      prof.push(h);   // passata a vuoto
      const passate = () => prof.forEach((pr, i) => {
        if (i === np) R.push('(' + O.com('Passata a vuoto') + ')');
        va(dIn - 2 * pr, null, true);
        va(d2 - 2 * pr, -l, false, 'F' + gc(p));
        R[R.length - 1] = R[R.length - 1].replace(/^G1/, c.codFiletto || 'G32');
        va(xR, null, true);
        va(null, zA, true);
      });
      if (c.metodo === 'ciclo') {
        soloPercorso(passate);
        const conico = Math.abs(d2 - d) > 1e-9;
        R.push('G76 P01' + '00' + String(ang).padStart(2, '0') + ' Q50 R0.02');
        R.push('G76 X' + gc(d2 - 2 * h) + ' Z' + gc(-l) + (conico ? ' R' + gc((dIn - d2) / 2) : '') + ' P' + Math.round(h * 1000) + ' Q' + Math.round(h / Math.sqrt(np) * 1000) + ' F' + gc(p));
        avvisi.push('Ciclo fisso G76 (P e Q in millesimi di mm, una passata di finitura, angolo ' + ang + '°).');
      } else passate();
      if (zs < 0) { va(xV, null, true); va(null, zSic, true); }
      avvisi.push((c.nomeFil ? 'Filetto ' + c.nomeFil : trap ? 'Trapezio' : 'Metrico') + (Math.abs(d2 - d) > 1e-9 ? ' conico (D' + leg(d) + ' a Z0, D' + leg(d2) + ' a Z' + leg(-l) + ')' : '') + ': profondità radiale ' + leg(h) + ' mm in ' + np + ' passate + 1 a vuoto.');
      if (trap) avvisi.push('Trapezio: inserto con il profilo a 30°, passate leggere; con passi grandi meglio l\'entrata sul fianco.');
      avvisi.push('Lascia una gola di scarico o tieni conto della rampa di uscita del filetto.');
    } else if (op === 'interna') {
      const { dp, di, l, ap, sx = 0, sz = 0, smusso = 0 } = c;
      if (!pos(dp) || !pos(di) || di <= dp) return err('Il diametro finito deve essere maggiore del preforo.');
      if (!pos(l) || !pos(ap)) return err('Lunghezza e profondità di passata mancanti.');
      if (!pos(c.vc) || !pos(c.f)) return err('Velocità di taglio e avanzamento mancanti.');
      avvioG96();
      const dentro = Math.max(dp - 1, 0);
      va(dentro, zSic, true, refrig.trim());
      const xFin = di - sx, zFin = -(l - sz);
      let x = dp, passate = 0;
      while (x < xFin - 1e-9) { O.basta(passate, O.MAX_PASSATE);
        const xPrec = x;
        x = Math.min(x + 2 * ap, xFin);
        va(x, null, true);
        va(null, zFin, false, 'F' + gc(c.f));
        va(x - Math.min(1, x - xPrec), null, false);
        va(null, zSic, true);
        va(dentro, null, true);
        passate++;
      }
      if (c.finitura) {
        const ff = pos(c.ff) ? c.ff : c.f / 2;
        R.push('(' + O.com('Finitura') + ')');
        if (smusso > 0) {
          va(di + 2 * smusso + 2, 1, true);
          va(di, -smusso, false, 'F' + gc(ff));
        } else {
          va(di, 1, true);
          va(null, 0, false, 'F' + gc(ff));
        }
        va(null, -l, false);
        va(dentro, null, false);
        va(null, zSic, true);
      }
      avvisi.push(passate + ' passate interne. Controlla che il bareno entri nel preforo e che lo stelo non tocchi.');
    } else if (op === 'profiloInterno') {
      // profilo interno a tratti (dall'imbocco verso il fondo, diametri che non crescono): passate e finitura con G41
      const { dp, ap, sx = 0, sz = 0 } = c;
      if (!pos(dp) || !pos(ap)) return err('Foro di partenza e profondità di passata mancanti.');
      if (!pos(c.vc) || !pos(c.f)) return err('Velocità di taglio e avanzamento mancanti.');
      if (!O.trattiTornio) return err('Profili non disponibili.');
      const g = O.trattiTornio(c.punti || []);
      if (g.errore) return err(g.errore);
      const poli = O.polilineaProfilo(g.tratti, 0.3);
      avvioG96();
      const dentro = Math.max(dp - 1, 0);
      va(dentro, zSic, true, refrig.trim());
      const rMax = Math.max(...poli.map(q => q.b));
      let x = dp, passate = 0;
      while (x < 2 * rMax - sx - 1e-9) { O.basta(passate, O.MAX_PASSATE);
        const xPrec = x;
        x = Math.min(x + 2 * ap, 2 * rMax - sx);
        // fin dove il profilo (meno il sovrametallo) e almeno largo come la passata
        const rp = x / 2 + sx / 2;
        let zF = poli[poli.length - 1].a;
        for (let i = 1; i < poli.length; i++) { const a = poli[i - 1], b = poli[i]; if (b.b < rp - 1e-9) { zF = Math.abs(b.b - a.b) > 1e-9 ? a.a + (b.a - a.a) * (rp - a.b) / (b.b - a.b) : a.a; break; } }
        zF = Math.min(zF + sz, -0.01);
        va(x, null, true);
        va(null, zF, false, 'F' + gc(c.f));
        va(x - Math.min(1, x - xPrec), null, false);
        va(null, zSic, true);
        va(dentro, null, true);
        passate++;
      }
      if (c.finitura) {
        const ff = pos(c.ff) ? c.ff : c.f / 2, p0 = g.tratti[0].p;
        R.push('(' + O.com('Finitura') + ')');
        va(p0.b * 2, zSic, true);
        va(null, p0.a, false, 'F' + gc(ff));
        R[R.length - 1] = R[R.length - 1].replace(/^G1/, 'G1 G41');
        g.tratti.forEach(t => tratto(t));
        va(dentro, null, false);
        R.push('G40'); va(null, zSic, true);
      }
      avvisi.push(passate + ' passate interne e finitura del profilo con G41. Controlla che il bareno entri nel foro e che lo stelo non tocchi il fondo.');
    } else if (op === 'foratura') {
      const { dpunta, prof, q } = c;
      if (!pos(dpunta) || !pos(prof)) return err('Diametro della punta e profondità mancanti.');
      if (!pos(c.f)) return err('Avanzamento mancante.');
      const giriF = Math.round(c.giri || 0);
      if (!pos(giriF)) return err('Giri al minuto mancanti.');
      if (giriF > c.nmax) return err('I giri superano il massimo impostato.');
      R.push('G97 S' + giriF + ' M3');
      va(0, zSic, true, refrig.trim());
      const passo = pos(q) ? q : prof;
      let beccate = 0;
      const fora = () => {
        let z = 0; beccate = 0;
        while (z > -prof + 1e-9) { O.basta(beccate, O.MAX_PASSATE);
          const zN = Math.max(z - passo, -prof);
          if (z < 0) va(null, z + 0.5, true);
          va(null, zN, false, 'F' + gc(c.f));
          va(null, zSic, true);
          z = zN; beccate++;
        }
      };
      if (c.metodo === 'ciclo') {
        soloPercorso(fora);
        R.push('G74 R0.5');
        R.push('G74 Z' + gc(-prof) + ' Q' + Math.round(passo * 1000) + ' F' + gc(c.f));
        avvisi.push('Ciclo fisso G74 (Q in millesimi di mm).');
      } else fora();
      avvisi.push(beccate + ' beccate fino a Z' + leg(-prof) + ' (profondità della punta, cono compreso).');
    } else if (op === 'centrino' || op === 'alesaturaAsse' || op === 'maschiatura') {
      // in asse: centrino, alesatore (entra e esce in lavoro), maschio (G32 avanti, M4, G32 indietro)
      const prof = c.prof, giriF = Math.round(c.giri || 0);
      if (!pos(prof)) return err('Profondità mancante.');
      if (!pos(giriF)) return err('Giri al minuto mancanti.');
      if (giriF > c.nmax) return err('I giri superano il massimo impostato.');
      const zA = op === 'maschiatura' ? Math.max(5, 3 * (c.p || 1)) : zSic;
      R.push('G97 S' + giriF + ' M3');
      va(0, zA, true, refrig.trim());
      if (op === 'maschiatura') {
        if (!pos(c.p)) return err('Passo del maschio mancante.');
        va(null, -prof, false, 'F' + gc(c.p));
        R[R.length - 1] = R[R.length - 1].replace(/^G1/, c.codFiletto || 'G32');
        R.push('M4');
        va(null, zA, false, 'F' + gc(c.p));
        R[R.length - 1] = R[R.length - 1].replace(/^G1/, c.codFiletto || 'G32');
        R.push('M3');
        avvisi.push('Maschio in asse con ' + (c.codFiletto || 'G32') + ' e inversione M4: serve un portamaschi compensato. Avanzamento = passo ' + tx(c.p) + ' mm/giro.');
      } else {
        if (!pos(c.f)) return err('Avanzamento mancante.');
        va(null, -prof, false, 'F' + gc(c.f));
        if (op === 'alesaturaAsse') { va(null, zSic, false); avvisi.push('Alesatore in asse: entra ed esce in lavoro.'); }
        else { R.push('G4 X0.3'); va(null, zSic, true); avvisi.push('Centrino a Z' + tx(-prof) + '.'); }
      }
      va(null, zSic, true);
    } else if (op === 'golaFrontale') {
      // gola sulla faccia: lama assiale, X sul diametro esterno della lama, Z sullo spigolo che tocca la faccia
      const { dInt, dEst, prof, w } = c;
      if (!pos(dInt) || !pos(dEst) || dEst <= dInt) return err('Il diametro esterno della gola deve essere maggiore di quello interno.');
      if (!pos(prof) || !pos(w)) return err('Profondità della gola e larghezza della lama mancanti.');
      if (dEst - dInt < 2 * w - 1e-9) return err('La lama (' + gc(w) + ' mm) è più larga della gola (' + gc((dEst - dInt) / 2) + ' mm).');
      if (!pos(c.vc) || !pos(c.f)) return err('Velocità di taglio e avanzamento mancanti.');
      avvioG96();
      const xx = [], passo = 0.8 * w, xUlt = dInt + 2 * w;
      for (let x = dEst; x > xUlt + 1e-9; x -= 2 * passo) { O.basta(xx.length, O.MAX_PASSATE); xx.push(x); }
      xx.push(xUlt);
      const q = pos(c.q) ? c.q : 2;
      va(dEst, zSic, true, refrig.trim());
      const affonda = () => xx.forEach(x => {
        va(x, null, true);
        let z = 0, k = 0;
        while (z > -prof + 1e-9) { O.basta(k++, O.MAX_PASSATE); const zn = Math.max(z - q, -prof); if (z < 0) va(null, z + 0.3, true); va(null, zn, false, 'F' + gc(c.f)); va(null, 1, true); z = zn; }
      });
      if (c.metodo === 'ciclo') {
        va(null, 1, true);
        soloPercorso(affonda);
        R.push('G74 R0.5');
        R.push('G74 X' + gc(xUlt) + ' Z' + gc(-prof) + ' P' + Math.round(passo * 1000) + ' Q' + Math.round(q * 1000) + ' F' + gc(c.f));
        x0 = dEst; z0 = 1;
        avvisi.push('Ciclo fisso G74 per la gola frontale (P e Q in millesimi di mm).');
      } else affonda();
      va(null, zSic, true);
      avvisi.push('Gola frontale da Ø' + tx(dInt) + ' a Ø' + tx(dEst) + ', profonda ' + tx(prof) + ': ' + xx.length + ' affondamenti. Serve una lama per gole frontali con il raggio adatto ai diametri.');
    } else if (op === 'golaInterna') {
      // gola dentro il foro: si entra al diametro del foro, si affonda verso l'esterno
      const { dp, dfondo, zg, b, w } = c;
      if (!pos(dp) || !pos(dfondo) || dfondo <= dp) return err('Il fondo della gola interna deve essere più grande del foro.');
      if (!pos(b) || !pos(w) || w > b + 1e-9) return err('Larghezza della gola e della lama non valide.');
      if (!(zg < 0)) return err('La gola interna deve stare dentro il foro (Z negativa).');
      if (!pos(c.vc) || !pos(c.f)) return err('Velocità di taglio e avanzamento mancanti.');
      avvioG96();
      const dentro = dp - 1, passo = 0.8 * w, zUlt = zg - (b - w), zz = [];
      for (let z = zg; z > zUlt + 1e-9; z -= passo) { O.basta(zz.length, O.MAX_PASSATE); zz.push(z); }
      zz.push(zUlt);
      va(dentro, zSic, true, refrig.trim());
      const affonda = () => zz.forEach(z => { va(null, z, true); va(dfondo, null, false, 'F' + gc(c.f)); va(dentro, null, true); });
      if (c.metodo === 'ciclo') {
        va(null, zg, true);
        soloPercorso(affonda);
        R.push('G75 R0.3');
        R.push('G75 X' + gc(dfondo) + ' Z' + gc(zUlt) + ' P' + Math.round((dfondo - dp) / 2 * 1000) + ' Q' + Math.round(passo * 1000) + ' F' + gc(c.f));
        x0 = dentro; z0 = zg;
        avvisi.push('Ciclo fisso G75 per la gola interna.');
      } else affonda();
      va(dentro, null, true);
      va(null, zSic, true);
      avvisi.push('Gola interna Ø' + tx(dfondo) + ' larga ' + tx(b) + ' a Z' + tx(zg) + ' (fianco DESTRO della lama). Controlla che la lama entri nel foro Ø' + tx(dp) + '.');
    } else if (op === 'filettoInt') {
      const { d, p, l, n } = c;
      if (!pos(d) || !pos(p) || !pos(l)) return err('Diametro, passo e lunghezza mancanti.');
      const np = Math.max(1, Math.round(n || 6)); if (np > O.MAX_PAS_FIL) return err('Troppe passate di filettatura: al massimo ' + O.MAX_PAS_FIL + '.');
      const giriF = Math.round(c.giri || 0);
      if (!pos(giriF)) return err('Giri al minuto mancanti.');
      if (giriF > c.nmax) return err('I giri superano il massimo impostato.');
      // h profondita radiale, d1 nocciolo all'imbocco; conico (Rc, NPT): d2 = diametro in fondo, piu piccolo
      const h = pos(c.h) ? c.h : 0.541266 * p, d1 = pos(c.d1) ? c.d1 : d - 1.082532 * p;
      const d2 = pos(c.d2) ? c.d2 : d, conico = Math.abs(d2 - d) > 1e-9;
      const zA = Math.max(3 * p, 3);
      const dIn = d + (d - d2) * zA / l;                  // diametro allungato fino al punto di partenza
      const nIn = d1 + (dIn - d), nFin = d1 - (d - d2);    // nocciolo all'inizio e in fondo
      const dentro = Math.min(nIn, nFin) - 1;
      if (dentro <= 0) return err('Diametro troppo piccolo per filettare all\'interno.');
      const ang = c.ang > 0 ? Math.round(c.ang) : 60;
      R.push('G97 S' + giriF + ' M3');
      va(dentro, zA, true, refrig.trim());
      const prof = passateFiletto(h, np);
      prof.push(h);
      const passate = () => prof.forEach((pr, i) => {
        if (i === np) R.push('(' + O.com('Passata a vuoto') + ')');
        va(nIn + 2 * pr, null, true);
        va(nFin + 2 * pr, -l, false, 'F' + gc(p));
        R[R.length - 1] = R[R.length - 1].replace(/^G1/, c.codFiletto || 'G32');
        va(dentro, null, true);
        va(null, zA, true);
      });
      if (c.metodo === 'ciclo') {
        soloPercorso(passate);
        R.push('G76 P01' + '00' + String(ang).padStart(2, '0') + ' Q50 R0.02');
        R.push('G76 X' + gc(d2) + ' Z' + gc(-l) + (conico ? ' R' + gc((nIn - nFin) / 2) : '') + ' P' + Math.round(h * 1000) + ' Q' + Math.round(h / Math.sqrt(np) * 1000) + ' F' + gc(p));
        avvisi.push('Ciclo fisso G76 interno (P e Q in millesimi di mm, angolo ' + ang + '°).');
      } else passate();
      avvisi.push((c.nomeFil ? 'Filetto interno ' + c.nomeFil + ': ' : '') + 'si parte dal nocciolo D1 ' + leg(d1) + ' fino al diametro ' + leg(d) + (conico ? ' (conico, Ø' + leg(d2) + ' in fondo)' : '') + ', ' + np + ' passate + 1 a vuoto.');
    } else if (op === 'profilo') {
      if (!pos(c.ap)) return err('Profondità di passata mancante.');
      if (!pos(c.vc) || !pos(c.f)) return err('Velocità di taglio e avanzamento mancanti.');
      if (!Array.isArray(c.punti) || c.punti.length < 2) return err('Scrivi almeno due punti del profilo.');
      avvioG96();
      va(sic, Number(c.punti[0].z) + 2, true, refrig.trim());
      const e = profiloEsterno(c.punti, { dg: c.dg, ap: c.ap, sx: c.sx, sz: c.sz, ff: c.ff, finitura: c.finitura, metodo: c.metodo });
      if (e) return err(e);
    } else if (op === 'troncatura') {
      const { dg, zt, w } = c;
      const dfin = pos(c.dfin) ? c.dfin : 0;
      if (!pos(w)) return err('Larghezza della lama mancante.');
      if (!(zt <= 0)) return err('La Z del taglio deve essere 0 o negativa.');
      if (dfin >= dg) return err('Il diametro finale deve essere minore del grezzo.');
      if (!pos(c.vc) || !pos(c.f)) return err('Velocità di taglio e avanzamento mancanti.');
      avvioG96();
      va(dg + 2, zSic, true, refrig.trim());
      va(null, zt, true);
      const q = pos(c.q) ? c.q : 3;
      const fine = dfin > 0 ? dfin : -1;
      let x = dg + 1, k = 0;
      va(x, null, true);
      // smusso sul pezzo che cade: prima una gola poco profonda, poi lo spigolo destro della lama fa lo smusso
      const cS = pos(c.smusso) ? c.smusso : 0, dS = pos(c.dSmusso) ? c.dSmusso : dg;
      if (cS > 0) {
        R.push('(' + O.com('Smusso ' + tx(cS) + ' sul pezzo') + ')');
        va(dS - 2 * cS - 1, null, false, 'F' + gc(c.f));
        va(x, null, true);
        va(null, zt + cS, true);
        va(dS + 0.2, null, true);
        va(dS - 2 * cS, zt, false);
        va(x, null, true);
        va(null, zt, true);
        avvisi.push('Smusso ' + tx(cS) + 'x45° sul pezzo prima di troncare (con lo spigolo destro della lama).');
      }
      const tronca = () => {
        while (x > fine + 1e-9) { O.basta(k++, O.MAX_PASSATE);
          const xn = Math.max(x - 2 * q, fine);
          va(xn, null, false, 'F' + gc(c.f));
          if (xn > fine + 1e-9) { va(xn + 1, null, true); va(xn, null, true); }
          x = xn;
        }
      };
      if (c.metodo === 'ciclo') {
        soloPercorso(tronca);
        R.push('G75 R0.5');
        R.push('G75 X' + gc(fine) + ' Z' + gc(zt) + ' P' + Math.round(q * 1000) + ' F' + gc(c.f));
        x0 = dg + 1; z0 = zt;
        avvisi.push('Ciclo fisso G75 per la troncatura (P in millesimi di mm).');
      } else tronca();
      va(dg + 2, null, true);
      va(null, zSic, true);
      avvisi.push('Troncatura a Z' + leg(zt) + ' (fianco DESTRO della lama), beccate di ' + leg(q) + ' mm sul raggio fino a ' + (dfin > 0 ? 'D' + leg(dfin) : 'oltre il centro') + '. Vicino al centro i giri arrivano al massimo: tieni basso il limite.');
    } else {
      return err('Lavorazione sconosciuta.');
    }

    const xC = pos(c.xCambio) ? c.xCambio : sic + 20, zC = pos(c.zCambio) ? c.zCambio : 50;
    va(xC, zC, true);
    R.push('M9');
    R.push('M5');
    R.push('M30');
    R.push('%');
    return { righe: R, percorso: P.filter(s => !isNaN(s.x0) && !isNaN(s.z0)), avvisi };
  }

  Object.assign(O, { gc, gcodeTornio: O.conLimite(gcodeTornio) });
  if (typeof module !== 'undefined' && module.exports) module.exports = O;
})(typeof self !== 'undefined' ? self : this);
