// ===== Hich-Officina: calcoli (senza interfaccia, provati da prove/prove.js) =====
// Tutti i valori di taglio sono INDICATIVI: sono un punto di partenza, non sostituiscono i dati dell'utensile.
(function (radice) {
  'use strict';

  /** Legge un numero accettando anche la virgola. NaN se vuoto o sbagliato. */
  function num(s) {
    if (typeof s === 'number') return s;
    const t = String(s == null ? '' : s).trim().replace(',', '.');
    if (t === '') return NaN;
    const n = Number(t);
    return isFinite(n) ? n : NaN;   // 1e400 non e una misura
  }

  // ----- materiali -----
  // Valori di partenza per utensili in METALLO DURO rivestito (maschi in acciaio super rapido da polveri rivestito),
  // valori medi tipici dei cataloghi utensili, INDICATIVI (aggiornati nella 2.3.0). Stessi nomi e stessi campi del
  // programma parametrico: le Vc si usano cosi come sono, gli avanzamenti si adattano al diametro.
  // vc/fz fresa sgrossatura (fz per D10), ap in volte D, ae in % di D, fvc/ffz fresa di finitura,
  // dvc/dfn punta in metallo duro (fn per D10), ivc/ifn punta a inserti (fn per D10), tvc maschio,
  // rvc/rfn alesatore in metallo duro, bvc/bfn bareno con inserto, lvc/lf tornitura con inserto in sgrossatura,
  // rho densita (kg/dm3). La propria tabella si importa dall'app (Materiali > Importa).
  const MATERIALI = [
    {n: "Alluminio", g: "Alluminio e leghe leggere", vc: 500, fz: 0.08, ap: 1, ae: 50, fvc: 600, ffz: 0.06, dvc: 200, dfn: 0.25, ivc: 300, ifn: 0.1, tvc: 40, rvc: 150, rfn: 0.3, bvc: 400, bfn: 0.1, lvc: 600, lf: 0.3, rho: 2.7, note: "Lubrificazione abbondante o nebbia; fresa a 2-3 taglienti lucidata."},
    {n: "Ottone", g: "Rame e leghe", vc: 300, fz: 0.07, ap: 1, ae: 50, fvc: 350, ffz: 0.05, dvc: 150, dfn: 0.2, ivc: 250, ifn: 0.08, tvc: 30, rvc: 100, rfn: 0.25, bvc: 250, bfn: 0.08, lvc: 350, lf: 0.25, rho: 8.5, note: "Ottone automatico: a secco o con poca emulsione; punte con angolo di spoglia ridotto."},
    {n: "Bronzo", g: "Rame e leghe", vc: 200, fz: 0.06, ap: 0.8, ae: 40, fvc: 240, ffz: 0.05, dvc: 100, dfn: 0.18, ivc: 180, ifn: 0.08, tvc: 20, rvc: 60, rfn: 0.22, bvc: 180, bfn: 0.08, lvc: 250, lf: 0.22, rho: 8.8, note: "Bronzi al piombo più facili; bronzo all'alluminio più duro: scendi del 30%."},
    {n: "Ferro (Fe360)", g: "Acciai al carbonio", vc: 220, fz: 0.06, ap: 0.8, ae: 45, fvc: 260, ffz: 0.05, dvc: 110, dfn: 0.2, ivc: 220, ifn: 0.08, tvc: 18, rvc: 60, rfn: 0.25, bvc: 200, bfn: 0.1, lvc: 280, lf: 0.3, rho: 7.85, note: "Acciaio dolce S235/Fe360: attenzione al truciolo che si incolla, usa emulsione."},
    {n: "C40", g: "Acciai al carbonio", vc: 180, fz: 0.055, ap: 0.7, ae: 40, fvc: 220, ffz: 0.045, dvc: 90, dfn: 0.18, ivc: 200, ifn: 0.07, tvc: 15, rvc: 50, rfn: 0.22, bvc: 180, bfn: 0.09, lvc: 240, lf: 0.28, rho: 7.85, note: "Acciaio da bonifica non bonificato (circa 200 HB)."},
    {n: "TR bonificato (30-40 HRC)", g: "Acciai al carbonio", vc: 120, fz: 0.045, ap: 0.5, ae: 30, fvc: 150, ffz: 0.035, dvc: 60, dfn: 0.14, ivc: 150, ifn: 0.06, tvc: 8, rvc: 35, rfn: 0.18, bvc: 140, bfn: 0.08, lvc: 180, lf: 0.22, rho: 7.85, note: "Acciaio bonificato (42CrMo4, 39NiCrMo3): meno profondità, emulsione abbondante."},
    {n: "Temprato (45-55 HRC)", g: "Acciai temprati", vc: 80, fz: 0.03, ap: 0.15, ae: 10, fvc: 100, ffz: 0.025, dvc: 35, dfn: 0.06, ivc: 70, ifn: 0.04, tvc: 3, rvc: 15, rfn: 0.1, bvc: 80, bfn: 0.05, nohss: true, lvc: 100, lf: 0.12, rho: 7.85, note: "Solo metallo duro con rivestimento TiAlN, profondità e passo laterale piccoli. Foratura e maschiatura sconsigliate: meglio eroditura o preforo prima della tempra."},
    {n: "AISI 303", g: "Inox", vc: 160, fz: 0.05, ap: 0.6, ae: 35, fvc: 190, ffz: 0.04, dvc: 70, dfn: 0.15, ivc: 160, ifn: 0.06, tvc: 10, rvc: 30, rfn: 0.2, bvc: 150, bfn: 0.08, lvc: 220, lf: 0.25, rho: 7.9, note: "Inox automatico (solforato)."},
    {n: "AISI 304/304L", g: "Inox", vc: 130, fz: 0.045, ap: 0.5, ae: 30, fvc: 160, ffz: 0.035, dvc: 55, dfn: 0.12, ivc: 140, ifn: 0.06, tvc: 8, rvc: 25, rfn: 0.18, bvc: 130, bfn: 0.07, lvc: 190, lf: 0.22, rho: 7.9, note: "Austenitico: si incrudisce, non fermare l'utensile nel taglio e non strisciare."},
    {n: "AISI 316/316L", g: "Inox", vc: 110, fz: 0.04, ap: 0.4, ae: 28, fvc: 140, ffz: 0.035, dvc: 45, dfn: 0.11, ivc: 120, ifn: 0.05, tvc: 6, rvc: 20, rfn: 0.16, bvc: 110, bfn: 0.07, lvc: 170, lf: 0.22, rho: 8, note: "Austenitico al molibdeno: più duro da lavorare del 304."},
    {n: "AISI 420", g: "Inox", vc: 140, fz: 0.045, ap: 0.5, ae: 28, fvc: 170, ffz: 0.035, dvc: 60, dfn: 0.13, ivc: 150, ifn: 0.06, tvc: 8, rvc: 25, rfn: 0.18, bvc: 140, bfn: 0.07, lvc: 200, lf: 0.22, rho: 7.7, note: "Martensitico ricotto; se temprato usa i valori di \"Temprato\"."},
    {n: "AISI 430", g: "Inox", vc: 150, fz: 0.05, ap: 0.6, ae: 28, fvc: 180, ffz: 0.04, dvc: 65, dfn: 0.14, ivc: 160, ifn: 0.06, tvc: 9, rvc: 28, rfn: 0.18, bvc: 140, bfn: 0.07, lvc: 210, lf: 0.22, rho: 7.7, note: "Ferritico."},
    {n: "AISI 17-4 PH", g: "Inox", vc: 90, fz: 0.04, ap: 0.4, ae: 22, fvc: 110, ffz: 0.03, dvc: 40, dfn: 0.1, ivc: 110, ifn: 0.05, tvc: 5, rvc: 18, rfn: 0.15, bvc: 100, bfn: 0.06, lvc: 150, lf: 0.18, rho: 7.8, note: "Indurente per precipitazione: valori per stato solubilizzato."},
    {n: "F51 (duplex 2205)", g: "Inox duplex", vc: 80, fz: 0.035, ap: 0.3, ae: 20, fvc: 100, ffz: 0.03, dvc: 35, dfn: 0.09, ivc: 100, ifn: 0.05, tvc: 4, rvc: 15, rfn: 0.14, bvc: 90, bfn: 0.06, lvc: 130, lf: 0.18, rho: 7.8, note: "Duplex: forze di taglio alte, attrezzatura rigida e refrigerazione abbondante."},
    {n: "F55 (super duplex 2507)", g: "Inox duplex", vc: 65, fz: 0.03, ap: 0.25, ae: 15, fvc: 80, ffz: 0.025, dvc: 28, dfn: 0.08, ivc: 80, ifn: 0.045, tvc: 3, rvc: 12, rfn: 0.12, bvc: 75, bfn: 0.05, lvc: 110, lf: 0.16, rho: 7.8, note: "Super duplex: ancora più severo del F51."},
    {n: "Lega di nichel 625/718", g: "Superleghe", vc: 35, fz: 0.025, ap: 0.2, ae: 10, fvc: 45, ffz: 0.02, dvc: 18, dfn: 0.06, ivc: 40, ifn: 0.04, tvc: 2, rvc: 8, rfn: 0.1, bvc: 40, bfn: 0.05, nohss: true, lvc: 50, lf: 0.15, rho: 8.3, note: "Solo metallo duro (meglio ceramica per sgrossare), refrigerazione ad alta pressione, usura rapida: sostituisci presto gli inserti."},
    {n: "Acciaio X153CrMoV12 (1.2379)", g: "Acciai per utensili", vc: 110, fz: 0.045, ap: 0.4, ae: 25, fvc: 140, ffz: 0.035, dvc: 55, dfn: 0.12, ivc: 130, ifn: 0.06, tvc: 7, rvc: 25, rfn: 0.16, bvc: 120, bfn: 0.07, lvc: 170, lf: 0.22, rho: 7.7, note: "Acciaio per lavorazioni a freddo ricotto (circa 250 HB). Temprato: vedi \"Temprato\"."},
    {n: "K12", g: "Acciai per utensili", vc: 110, fz: 0.045, ap: 0.4, ae: 25, fvc: 140, ffz: 0.035, dvc: 55, dfn: 0.12, ivc: 130, ifn: 0.06, tvc: 7, rvc: 25, rfn: 0.16, bvc: 120, bfn: 0.07, lvc: 170, lf: 0.22, rho: 7.7, note: "Acciaio per lavorazioni a freddo ricotto: stessi valori del X153CrMoV12. Confrontali con la scheda del tuo fornitore."},
    {n: "Legno", g: "Altri", vc: 600, fz: 0.1, ap: 1, ae: 60, fvc: 700, ffz: 0.08, dvc: 150, dfn: 0.3, tvc: 30, rvc: 80, rfn: 0.4, bvc: 400, bfn: 0.1, rho: 0.7, note: "Router: fresa a 2 taglienti, aspirazione."},
    {n: "Plastica", g: "Altri", vc: 350, fz: 0.1, ap: 0.5, ae: 55, fvc: 400, ffz: 0.08, dvc: 120, dfn: 0.2, ivc: 200, ifn: 0.08, tvc: 25, rvc: 60, rfn: 0.3, bvc: 300, bfn: 0.1, lvc: 300, lf: 0.2, rho: 1.2, note: "Evita il surriscaldamento: aria compressa o poco liquido, utensili ben affilati."},
    // 2.65.0: aggiunti in fondo (il materiale scelto si ricorda per posizione)
    {n: "AVP (11SMnPb37)", g: "Acciai al carbonio", vc: 240, fz: 0.06, ap: 0.8, ae: 45, fvc: 280, ffz: 0.05, dvc: 120, dfn: 0.2, ivc: 230, ifn: 0.08, tvc: 20, rvc: 65, rfn: 0.25, bvc: 210, bfn: 0.1, lvc: 300, lf: 0.3, rho: 7.85, note: "Acciaio automatico al piombo: truciolo corto, ottimo per barra e torneria."},
    {n: "Ghisa grigia GG25", g: "Ghise", vc: 180, fz: 0.06, ap: 0.7, ae: 45, fvc: 200, ffz: 0.05, dvc: 100, dfn: 0.25, ivc: 180, ifn: 0.12, tvc: 15, rvc: 60, rfn: 0.3, bvc: 180, bfn: 0.12, lvc: 220, lf: 0.3, rho: 7.2, note: "A secco o con aspirazione: la polvere con l'emulsione fa pasta. Prima passata sotto la crosta di fusione."},
    {n: "Ghisa sferoidale GGG50", g: "Ghise", vc: 150, fz: 0.055, ap: 0.6, ae: 40, fvc: 170, ffz: 0.045, dvc: 80, dfn: 0.2, ivc: 150, ifn: 0.1, tvc: 12, rvc: 50, rfn: 0.25, bvc: 160, bfn: 0.1, lvc: 180, lf: 0.25, rho: 7.1, note: "Più tenace della grigia: emulsione o aria."},
    {n: "F44 (super austenitico 6Mo)", g: "Inox duplex", vc: 70, fz: 0.03, ap: 0.3, ae: 18, fvc: 85, ffz: 0.025, dvc: 30, dfn: 0.08, ivc: 85, ifn: 0.05, tvc: 4, rvc: 14, rfn: 0.13, bvc: 85, bfn: 0.05, lvc: 120, lf: 0.18, rho: 8, note: "Si incrudisce molto: avanzamento sempre deciso, refrigerazione abbondante."},
    {n: "Titanio Ti6Al4V", g: "Superleghe", vc: 60, fz: 0.04, ap: 0.4, ae: 20, fvc: 75, ffz: 0.03, dvc: 40, dfn: 0.1, ivc: 50, ifn: 0.06, tvc: 5, rvc: 18, rfn: 0.15, bvc: 50, bfn: 0.08, lvc: 60, lf: 0.18, rho: 4.43, note: "Utensili affilati, emulsione ad alta pressione. I trucioli fini possono incendiarsi: tieni pulita la macchina."},
    {n: "Rame (Cu-ETP)", g: "Rame e leghe", vc: 250, fz: 0.05, ap: 0.8, ae: 40, fvc: 280, ffz: 0.04, dvc: 100, dfn: 0.15, ivc: 180, ifn: 0.07, tvc: 20, rvc: 60, rfn: 0.2, bvc: 200, bfn: 0.08, lvc: 300, lf: 0.2, rho: 8.94, note: "Impasta e fa truciolo lungo: utensili lucidati e molto affilati."}
  ];
  // 2.65.0: dati per gli altri utensili di tutti i giorni. hvc/hfn punta HSS-Co (fn per D10), svc/sfz fresa a inserti,
  // xvc/xfz/xap fresa ad alto avanzamento (ap massimo in mm), lfv/lff inserto da tornio in finitura. INDICATIVI.
  // Un materiale tuo senza questi campi usa quelli di serie con lo stesso nome, o una stima dai campi che ha.
  const ALTRI_DATI = {
    'Alluminio': [80, 0.2, 800, 0.12, 600, 1, 1.5, 800, 0.12], 'Ottone': [60, 0.18, 350, 0.15, 300, 1, 1.5, 450, 0.1], 'Bronzo': [35, 0.15, 250, 0.14, 200, 0.9, 1.2, 320, 0.1],
    'Rame (Cu-ETP)': [40, 0.15, 300, 0.12, 250, 0.8, 1.2, 400, 0.1], 'Ferro (Fe360)': [28, 0.16, 280, 0.18, 220, 1.2, 1.5, 340, 0.12], 'AVP (11SMnPb37)': [32, 0.18, 300, 0.18, 230, 1.2, 1.5, 360, 0.12],
    'C40': [25, 0.15, 250, 0.18, 200, 1.2, 1.5, 300, 0.12], 'TR bonificato (30-40 HRC)': [15, 0.1, 180, 0.15, 160, 1, 1.2, 230, 0.1], 'Temprato (45-55 HRC)': [0, 0, 90, 0.08, 90, 0.6, 0.5, 130, 0.08],
    'AISI 303': [16, 0.12, 210, 0.16, 170, 0.9, 1, 260, 0.1], 'AISI 304/304L': [12, 0.1, 180, 0.15, 150, 0.8, 1, 220, 0.1], 'AISI 316/316L': [10, 0.08, 160, 0.14, 130, 0.7, 1, 200, 0.1],
    'AISI 420': [14, 0.1, 180, 0.15, 150, 0.8, 1, 240, 0.1], 'AISI 430': [16, 0.12, 200, 0.15, 160, 0.8, 1, 250, 0.1], 'AISI 17-4 PH': [9, 0.07, 140, 0.12, 110, 0.6, 0.8, 180, 0.1],
    'F51 (duplex 2205)': [8, 0.06, 120, 0.12, 100, 0.6, 0.8, 160, 0.1], 'F44 (super austenitico 6Mo)': [7, 0.06, 100, 0.12, 85, 0.5, 0.8, 150, 0.1], 'F55 (super duplex 2507)': [6, 0.05, 90, 0.1, 80, 0.5, 0.7, 140, 0.08],
    'Lega di nichel 625/718': [0, 0, 40, 0.1, 35, 0.4, 0.5, 70, 0.08], 'Titanio Ti6Al4V': [10, 0.08, 60, 0.12, 55, 0.6, 0.8, 80, 0.1], 'Acciaio X153CrMoV12 (1.2379)': [12, 0.1, 160, 0.15, 140, 0.9, 1.2, 200, 0.1], 'K12': [12, 0.1, 160, 0.15, 140, 0.9, 1.2, 200, 0.1],
    'Ghisa grigia GG25': [25, 0.2, 220, 0.2, 180, 1.2, 1.5, 280, 0.15], 'Ghisa sferoidale GGG50': [20, 0.16, 180, 0.18, 160, 1, 1.5, 230, 0.12], 'Legno': [80, 0.25, 0, 0, 0, 0, 0, 0, 0], 'Plastica': [50, 0.15, 400, 0.15, 0, 0, 0, 400, 0.1]
  };
  const CAMPI_ALTRI = ['hvc', 'hfn', 'svc', 'sfz', 'xvc', 'xfz', 'xap', 'lfv', 'lff'];
  MATERIALI.forEach(m => { const a = ALTRI_DATI[m.n]; if (a) CAMPI_ALTRI.forEach((k, i) => { if (a[i] > 0) m[k] = a[i]; }); });
  /** I dati degli altri utensili di un materiale: i suoi, quelli di serie con lo stesso nome, o una stima. */
  function altriDati(m) {
    const s = ALTRI_DATI[m.n], o = {};
    const stima = { hvc: m.nohss ? 0 : m.dvc * 0.25, hfn: m.dfn * 0.8, svc: m.vc * 1.35, sfz: Math.min(0.2, m.fz * 3.2), xvc: m.vc * 1.15, xfz: Math.min(1.2, m.fz * 18), xap: Math.min(1.5, Math.max(0.5, m.ap * 2)), lfv: m.lvc * 1.25, lff: m.lf * 0.45 };
    CAMPI_ALTRI.forEach((k, i) => { o[k] = m[k] > 0 ? m[k] : s ? s[i] : stima[k]; });
    return o;
  }

  // ----- formule di base -----
  const giri = (vc, d) => vc * 1000 / (Math.PI * d);           // n [giri/min] da Vc [m/min] e D [mm]
  const vcDaGiri = (n, d) => n * Math.PI * d / 1000;            // Vc [m/min]

  /** Avanzamento per dente adattato al diametro della fresa (il valore di tabella e per D10). */
  function fzPerDiametro(fz10, d) {
    return fz10 * Math.min(2, Math.max(0.3, d / 10));
  }

  function fresatura(p) {
    const n = giri(p.vc, p.d);
    const vf = n * p.z * p.fz;
    const r = { n, vf };
    if (p.ae > 0 && p.ap > 0) r.q = p.ae * p.ap * vf / 1000;   // cm3/min
    return r;
  }

  function tornitura(p) {
    let n = giri(p.vc, p.d);
    const limitato = p.nmax > 0 && n > p.nmax;
    if (limitato) n = p.nmax;
    const vf = n * p.f;
    const r = { n, vf, limitato, vcReale: vcDaGiri(n, p.d) };
    if (p.r > 0) r.ra = p.f * p.f / (32 * p.r) * 1000;   // Ra teorica [um], approssimazione f^2/(32 r)
    if (p.l > 0) r.tempo = p.l / vf;                      // minuti
    if (p.ap > 0) r.q = r.vcReale * p.ap * p.f;          // cm3/min, con la Vc vera (giri limitati)
    return r;
  }

  function foratura(p) {
    const n = giri(p.vc, p.d);
    return { n, vf: n * p.f };
  }

  // ----- dati di taglio per tipo di utensile (stesse regole del programma parametrico) -----
  const UTENSILI = [
    ['fresa', 'Fresa metallo duro (sgrossatura)'], ['fresaFin', 'Fresa metallo duro (finitura)'],
    ['fresaIns', 'Fresa a inserti (spianatura, spallamento)'], ['altoAv', 'Fresa ad alto avanzamento'],
    ['puntaMD', 'Punta in metallo duro'], ['puntaHSS', 'Punta HSS-Co'], ['puntaIns', 'Punta a inserti'], ['centrino', 'Centrino'],
    ['alesatore', 'Alesatore'], ['bareno', 'Bareno'], ['maschio', 'Maschio'], ['lamatore', 'Lamatore'], ['smussatore', 'Smussatore 90°'],
    ['filettaFresa', 'Fresa per filettare'], ['inserto', 'Inserto da tornio (sgrossatura)'], ['insertoFin', 'Inserto da tornio (finitura)'],
    ['insertoFil', 'Inserto per filettare al tornio'], ['lamaGole', 'Lama per gole e troncatura']
  ];
  /** Giri da scrivere nel programma: arrotondati a 10 sopra i 100, interi sotto (un pezzo o un alesatore grande gira piano). */
  const giriArrot = (vc, d, nmax) => { const n = 1000 * vc / (Math.PI * d); return Math.min(nmax || 24000, n >= 100 ? Math.round(n / 10) * 10 : Math.max(1, Math.round(n))); };
  /**
   * Giri e avanzamenti di partenza per un utensile in un materiale.
   * p = {tipo, d, z, passo (maschio), nmax}. Ritorna {vc, n, fz|fn, f (mm/min), ap, ae, testo} oppure null.
   */
  function datiTaglio(m, p) {
    const d = p.d, z = p.z || 1;
    if (!m || !(d > 0)) return null;
    const r = { tipo: p.tipo };
    const perGiro = (vc, fn, testo) => {
      r.vc = vc; r.fn = fn; r.n = giriArrot(vc, d, p.nmax); r.f = Math.round(fn * r.n); r.testo = testo;
      return r;
    };
    switch (p.tipo) {
      case 'puntaMD': case 'centrino':
        return perGiro(m.dvc, Math.max(0.02, m.dfn * d / 10), 'Vc della punta in metallo duro, fn per D10 adattato al diametro');
      case 'puntaHSS': {
        const a = altriDati(m);
        return a.hvc > 0 ? perGiro(a.hvc, Math.max(0.02, a.hfn * Math.min(3, d / 10)), 'Punta in acciaio super rapido al cobalto, fn per D10 adattato al diametro') : null;
      }
      case 'fresaIns': case 'altoAv': {
        const a = altriDati(m), alto = p.tipo === 'altoAv', vc = alto ? a.xvc : a.svc, k = Math.min(1, d / 25);   // sotto D25 il dente e piu debole: fz e ap calano col diametro
        const fz = (alto ? a.xfz : a.sfz) * (alto ? k : Math.sqrt(k));
        if (!(vc > 0 && fz > 0)) return null;
        r.vc = vc; r.fz = fz; r.n = giriArrot(vc, d, p.nmax); r.f = Math.round(fz * z * r.n);
        r.ap = alto ? a.xap * Math.max(0.3, k) : Math.min(4, Math.max(0.3, m.ap * 3)); r.ae = d * (alto ? 0.6 : 0.7);
        r.testo = alto ? 'Alto avanzamento: passata bassa e avanzamento grande, solo con macchina e fissaggio rigidi' : 'Fresa a inserti: conta gli inserti come taglienti';
        return r;
      }
      case 'puntaIns':
        return perGiro(m.ivc > 0 ? m.ivc : m.dvc, Math.max(0.02, (m.ifn > 0 ? m.ifn : m.dfn) * d / 10),
          m.ivc > 0 ? 'Vc della punta a inserti' : 'Senza dati per la punta a inserti: quelli della punta in metallo duro');
      case 'alesatore':
        return perGiro(m.rvc, Math.max(0.02, m.rfn * Math.sqrt(d / 10)), 'fn adattato alla radice del diametro');
      case 'bareno':
        return perGiro(m.bvc, Math.max(0.02, m.bfn * Math.sqrt(d / 10)), 'fn adattato alla radice del diametro');
      case 'smussatore':
        return perGiro(m.dvc, Math.max(0.02, m.dfn * Math.min(1.5, d / 10) * 0.5), 'Vc della punta, avanzamento x0,5');
      case 'lamatore':
        return perGiro(m.dvc, Math.max(0.02, m.dfn * Math.min(1.5, d / 10) * 0.7), 'Vc della punta, avanzamento x0,7');
      case 'inserto':
        if (!(m.lvc > 0)) return null;
        r.vc = m.lvc; r.fn = m.lf; r.n = giriArrot(m.lvc, d, p.nmax); r.f = Math.round(m.lf * r.n); r.testo = 'Sgrossatura con inserto';
        return r;
      case 'insertoFin': {
        const a = altriDati(m);
        if (!(m.lvc > 0) || !(a.lfv > 0)) return null;
        r.vc = a.lfv; r.fn = a.lff; r.n = giriArrot(a.lfv, d, p.nmax); r.f = Math.round(a.lff * r.n); r.testo = 'Finitura con inserto'; return r;
      }
      case 'insertoFil': {
        if (!(m.lvc > 0)) return null;
        r.vc = Math.round(m.lvc * 0.5); r.fn = p.passo > 0 ? p.passo : 1; r.n = giriArrot(r.vc, d, p.nmax); r.f = Math.round(r.fn * r.n * 1000) / 1000; r.testo = 'Avanzamento = passo x giri'; return r;
      }
      case 'lamaGole':
        if (!(m.lvc > 0)) return null;
        r.vc = Math.round(m.lvc * 0.6); r.fn = Math.max(0.03, m.lf * 0.3); r.n = giriArrot(r.vc, d, p.nmax); r.f = Math.round(r.fn * r.n); r.testo = 'Vc della tornitura x0,6, avanzamento x0,3'; return r;
      case 'maschio': {
        const passo = p.passo > 0 ? p.passo : 1;
        r.vc = m.tvc; r.fn = passo; r.n = giriArrot(m.tvc, d, p.nmax); r.f = Math.round(passo * r.n * 1000) / 1000; r.testo = 'Avanzamento = passo x giri';
        return r;
      }
      case 'filettaFresa': {
        const fz = m.fz * 0.5 * Math.min(1, Math.max(0.3, Math.sqrt(d / 10)));
        r.vc = m.vc; r.fz = fz; r.n = giriArrot(m.vc, d, p.nmax); r.f = Math.max(1, Math.round(fz * z * r.n)); r.testo = 'fz sul filetto';
        return r;
      }
      default: {   // fresa e fresaFin
        const fin = p.tipo === 'fresaFin';
        const vc = fin && m.fvc > 0 ? m.fvc : m.vc;
        const fz = (fin && m.ffz > 0 ? m.ffz : m.fz) * Math.min(1.6, Math.max(0.35, Math.sqrt(d / 10)));
        r.vc = vc; r.fz = fz; r.n = giriArrot(vc, d, p.nmax); r.f = Math.round(fz * z * r.n);
        r.ap = m.ap * d; r.ae = m.ae * d / 100;
        r.testo = fin ? 'Finitura' + (m.fvc > 0 ? '' : ': senza dati, quelli della sgrossatura') : 'Sgrossatura';
        return r;
      }
    }
  }

  /**
   * Legge una libreria materiali incollata o caricata da file: {materiali:[...]} (Hich-CAM, pulsante JSON) oppure [...].
   * Tiene i campi di tornitura e densita di quelli di serie con lo stesso nome (o dello stesso gruppo).
   */
  function leggiMateriali(testo) {
    let a;
    try { a = JSON.parse(String(testo || '').trim().replace(/^﻿/, '')); } catch (e) { return { errore: 'Il testo non è un JSON valido: copia tutto, dalla prima { all\'ultima }.' }; }
    if (a && !Array.isArray(a)) a = a.materiali || a.mats || (a.prog && a.prog.mats);
    if (!Array.isArray(a) || !a.length) return { errore: 'Nel testo non trovo la lista dei materiali.' };
    const NUM = ['vc', 'fz', 'ap', 'ae', 'dvc', 'dfn', 'tvc', 'rvc', 'rfn', 'bvc', 'bfn', 'ivc', 'ifn', 'fvc', 'ffz', 'lvc', 'lf', 'rho'];
    const out = [], nomi = {};
    for (let i = 0; i < a.length; i++) {
      const x = a[i] || {};
      const n = String(x.n || '').trim();
      if (!n) return { errore: 'Il materiale numero ' + (i + 1) + ' non ha il nome.' };
      if (!(num(x.vc) > 0) || !(num(x.fz) > 0)) return { errore: n + ': mancano la Vc o lo fz della fresa.' };
      if (nomi[n]) return { errore: 'Il materiale ' + n + ' compare due volte.' };
      nomi[n] = true;
      const serie = MATERIALI.find(m => m.n === n) || MATERIALI.find(m => m.g === x.g) || {};
      const m = { n, g: String(x.g || serie.g || 'Altri') };
      for (const k of NUM) {
        const v = num(x[k]);
        if (v > 0) m[k] = v;
        else if ((k === 'lvc' || k === 'lf' || k === 'rho') && serie[k] > 0) m[k] = serie[k];
        else if (!['ivc', 'ifn', 'fvc', 'ffz', 'lvc', 'lf'].includes(k)) m[k] = serie[k] > 0 ? serie[k] : (k === 'rho' ? 7.85 : NaN);
      }
      const manca = NUM.filter(k => k !== 'rho' && !['ivc', 'ifn', 'fvc', 'ffz', 'lvc', 'lf'].includes(k) && !(m[k] > 0));
      if (manca.length) return { errore: n + ': mancano ' + manca.join(', ') + '.' };
      if (x.nohss) m.nohss = true;
      for (const k of CAMPI_ALTRI) { const v = num(x[k]); if (v > 0) m[k] = v; }
      m.note = String(x.note || serie.note || '');
      out.push(m);
    }
    return { materiali: out };
  }

  // ----- peso e trigonometria -----

  // ----- funzioni d'officina: barra seno, ingranaggi, divisore, dilatazione, potenza, tempo -----
  /** Barra seno: altezza dei blocchetti per un angolo, o l'angolo da un'altezza. L = interasse dei rulli. */
  function barraSeno(L, angolo, altezza) {
    if (!(L > 0)) return null;
    if (angolo > 0 && angolo < 90) return { altezza: L * Math.sin(angolo * Math.PI / 180), angolo };
    if (altezza > 0 && altezza < L) return { altezza, angolo: Math.asin(altezza / L) * 180 / Math.PI };
    return null;
  }
  /** Ingranaggio cilindrico a denti dritti, profilo ad evolvente. Ritorna i diametri e le misure del dente (mm). */
  function ingranaggio(m, z, alfa) {
    if (!(m > 0) || !(z >= 6) || z !== Math.round(z)) return null;
    const a = (alfa > 0 ? alfa : 20) * Math.PI / 180;
    return { primitivo: m * z, esterno: m * (z + 2), fondo: m * (z - 2.5), passo: Math.PI * m, altezzaDente: 2.25 * m, testa: m, piede: 1.25 * m,
      base: m * z * Math.cos(a), spessoreDente: Math.PI * m / 2, passoBase: Math.PI * m * Math.cos(a), interasseCon: z2 => (z2 > 0 ? m * (z + z2) / 2 : NaN) };
  }
  /** Divisore semplice: giri di manovella per N divisioni, con rapporto r (es. 40). Ritorna {giri, frazione:[num, den]} o null. */
  function divisore(r, n) {
    if (!(r > 0) || !(n >= 2) || n !== Math.round(n) || r !== Math.round(r)) return null;
    let num = r, den = n;
    const mcd = (a, b) => (b ? mcd(b, a % b) : a), g = mcd(num, den);
    num /= g; den /= g;
    const interi = Math.floor(num / den), resto = num - interi * den;
    return { giri: r / n, interi, frazione: resto ? [resto, den] : null };
  }
  /** Dilatazione termica lineare: coefficienti in 1/K per i materiali comuni. */
  const DILATAZIONE = [['Acciaio', 11.5e-6], ['Inox austenitico', 16e-6], ['Ghisa', 10.5e-6], ['Alluminio', 23e-6], ['Ottone', 19e-6], ['Bronzo', 18e-6], ['Rame', 17e-6], ['Titanio', 8.6e-6], ['Plastica (nylon)', 80e-6]];
  function dilatazione(alfa, L, t1, t2) {
    if (!(alfa > 0) || !(L > 0) || !isFinite(t1) || !isFinite(t2)) return null;
    const d = alfa * L * (t2 - t1);
    return { delta: d * 1000, finale: L + d };   // delta in micrometri
  }
  /** Forza specifica di taglio indicativa (N/mm2) dal materiale. */
  function kcMateriale(m) {
    const t = ((m && m.g) || '') + ' ' + ((m && m.n) || '');
    if (/allumin/i.test(t)) return 800;
    if (/rame|ottone|bronzo/i.test(t)) return 1000;
    if (/titanio/i.test(t)) return 1700;
    if (/ghis/i.test(t)) return /sferoid/i.test(t) ? 1500 : 1100;
    if (/superleghe|nichel/i.test(t)) return 3000;
    if (/temprat|utensili|420|1\.2379|X153/i.test(t)) return 3200;
    if (/duplex/i.test(t)) return 2800;
    if (/inox|AISI|17-4/i.test(t)) return 2400;
    if (/legno|plastic/i.test(t)) return 400;
    return 2000;
  }
  /** Asportazione e potenza di fresatura: ap, ae (mm), vf (mm/min), kc (N/mm2), rendimento, giri. */
  function potenzaTaglio(ap, ae, vf, kc, eta, n) {
    if (!(ap > 0 && ae > 0 && vf > 0 && kc > 0)) return null;
    const q = ap * ae * vf / 1000;                                  // cm3/min
    const pc = ap * ae * vf * kc / 60e6;                            // kW al tagliente
    const e = eta > 0 && eta <= 1 ? eta : 0.8, pm = pc / e;          // kW al mandrino
    return { asportazione: q, potenzaTaglio: pc, potenzaMandrino: pm, coppia: n > 0 ? pm * 9550 / n : NaN };
  }
  /** Tempo di taglio (minuti) di un percorso di lunghezza L (mm) con avanzamento vf (mm/min), n passate. */
  function tempoTaglio(L, vf, passate) {
    if (!(L > 0) || !(vf > 0)) return null;
    const n = Math.max(1, Math.round(passate || 1));
    return { minuti: L * n / vf, passate: n };
  }

  /** Peso in kg: forma 'tondo' {d,l}, 'tubo' {d,di,l}, 'piatto' {a,b,l}, 'esagono' {s,l} (s = chiave). mm e kg/dm3. */
  function peso(forma, q, rho) {
    let area;   // mm2
    if (forma === 'tondo') area = Math.PI * q.d * q.d / 4;
    else if (forma === 'tubo') area = Math.PI * (q.d * q.d - q.di * q.di) / 4;
    else if (forma === 'piatto') area = q.a * q.b;
    else if (forma === 'esagono') area = Math.sqrt(3) / 2 * q.s * q.s;
    else return NaN;
    return area * q.l * rho / 1e6;
  }
  /** Triangolo rettangolo da due dati qualsiasi: a,b cateti, c ipotenusa, A angolo opposto ad a (gradi). */
  function triangolo(t) {
    const rad = Math.PI / 180;
    let { a, b, c, A } = t;
    const ok = x => x > 0;
    if (ok(a) && ok(b)) { c = Math.hypot(a, b); A = Math.atan2(a, b) / rad; }
    else if (ok(a) && ok(c) && c > a) { b = Math.sqrt(c * c - a * a); A = Math.asin(a / c) / rad; }
    else if (ok(b) && ok(c) && c > b) { a = Math.sqrt(c * c - b * b); A = Math.acos(b / c) / rad; }
    else if (ok(A) && A < 90 && ok(a)) { b = a / Math.tan(A * rad); c = a / Math.sin(A * rad); }
    else if (ok(A) && A < 90 && ok(b)) { a = b * Math.tan(A * rad); c = b / Math.cos(A * rad); }
    else if (ok(A) && A < 90 && ok(c)) { a = c * Math.sin(A * rad); b = c * Math.cos(A * rad); }
    else return null;
    return { a, b, c, A, B: 90 - A };
  }

  // ----- filetti metrici ISO -----
  const FILETTI_GROSSI = [
    [1, .25], [1.2, .25], [1.6, .35], [2, .4], [2.5, .45], [3, .5], [4, .7], [5, .8], [6, 1], [8, 1.25], [10, 1.5],
    [12, 1.75], [14, 2], [16, 2], [18, 2.5], [20, 2.5], [22, 2.5], [24, 3], [27, 3], [30, 3.5], [33, 3.5], [36, 4],
    [39, 4], [42, 4.5], [45, 4.5], [48, 5], [52, 5], [56, 5.5], [60, 5.5], [64, 6]
  ];
  const FILETTI_FINI = [
    [8, 1], [10, 1], [10, 1.25], [12, 1], [12, 1.25], [12, 1.5], [14, 1.5], [16, 1.5], [18, 1.5], [20, 1.5], [22, 1.5],
    [24, 1.5], [24, 2], [27, 2], [30, 1.5], [30, 2], [36, 2], [36, 3], [42, 2], [42, 3], [48, 2], [48, 3]
  ];

  /** Dati di un filetto metrico ISO (profilo base, valori teorici). */
  function filetto(d, p) {
    const H = 0.866025 * p;
    return {
      d, p,
      preforo: d - p,                       // preforo per maschio a taglio (uso comune)
      nocciolo: d - 1.082532 * p,           // D1 diametro minimo madrevite
      nocciolo_vite: d - 1.226869 * p,      // d3 diametro di nocciolo della vite
      medio: d - 0.649519 * p,              // d2
      hEsterno: 0.613343 * p,               // profondita radiale vite (tornitura)
      hInterno: 0.541266 * p,               // profondita radiale madrevite (tornitura)
      H
    };
  }

  /** Profondita radiali cumulate di filettatura, passate a sezione costante (la prima piu profonda). */
  const MAX_PAS_FIL = 200;   // oltre e' un errore di scrittura: il programma verrebbe lungo centinaia di migliaia di righe
  function passateFiletto(h, n) {
    const out = []; n = Math.min(n, MAX_PAS_FIL);
    for (let i = 1; i <= n; i++) out.push(h * Math.sqrt(i / n));
    return out;
  }

  // ----- tolleranze ISO 286 (fino a 500 mm) -----
  const LIMITI = [3, 6, 10, 18, 30, 50, 80, 120, 180, 250, 315, 400, 500];
  // gradi di tolleranza normalizzati IT01..IT18 (ISO 286-1), in micrometri, per i 13 campi di diametro
  const IT = {
    '01': [0.3, 0.4, 0.4, 0.5, 0.6, 0.6, 0.8, 1, 1.2, 2, 2.5, 3, 4],
    '0': [0.5, 0.6, 0.6, 0.8, 1, 1, 1.2, 1.5, 2, 3, 4, 5, 6],
    '1': [0.8, 1, 1, 1.2, 1.5, 1.5, 2, 2.5, 3.5, 4.5, 6, 7, 8],
    '2': [1.2, 1.5, 1.5, 2, 2.5, 2.5, 3, 4, 5, 7, 8, 9, 10],
    '3': [2, 2.5, 2.5, 3, 4, 4, 5, 6, 8, 10, 12, 13, 15],
    '4': [3, 4, 4, 5, 6, 7, 8, 10, 12, 14, 16, 18, 20],
    '5': [4, 5, 6, 8, 9, 11, 13, 15, 18, 20, 23, 25, 27],
    '6': [6, 8, 9, 11, 13, 16, 19, 22, 25, 29, 32, 36, 40],
    '7': [10, 12, 15, 18, 21, 25, 30, 35, 40, 46, 52, 57, 63],
    '8': [14, 18, 22, 27, 33, 39, 46, 54, 63, 72, 81, 89, 97],
    '9': [25, 30, 36, 43, 52, 62, 74, 87, 100, 115, 130, 140, 155],
    '10': [40, 48, 58, 70, 84, 100, 120, 140, 160, 185, 210, 230, 250],
    '11': [60, 75, 90, 110, 130, 160, 190, 220, 250, 290, 320, 360, 400],
    '12': [100, 120, 150, 180, 210, 250, 300, 350, 400, 460, 520, 570, 630],
    '13': [140, 180, 220, 270, 330, 390, 460, 540, 630, 720, 810, 890, 970],
    '14': [250, 300, 360, 430, 520, 620, 740, 870, 1000, 1150, 1300, 1400, 1550],
    '15': [400, 480, 580, 700, 840, 1000, 1200, 1400, 1600, 1850, 2100, 2300, 2500],
    '16': [600, 750, 900, 1100, 1300, 1600, 1900, 2200, 2500, 2900, 3200, 3600, 4000],
    '17': [1000, 1200, 1500, 1800, 2100, 2500, 3000, 3500, 4000, 4600, 5200, 5700, 6300],
    '18': [1400, 1800, 2200, 2700, 3300, 3900, 4600, 5400, 6300, 7200, 8100, 8900, 9700]
  };
  const GRADI_IT = Object.keys(IT);
  // scostamento superiore degli alberi d..h (micrometri)
  const ES_ALBERO = {
    d: [-20, -30, -40, -50, -65, -80, -100, -120, -145, -170, -190, -210, -230],
    e: [-14, -20, -25, -32, -40, -50, -60, -72, -85, -100, -110, -125, -135],
    f: [-6, -10, -13, -16, -20, -25, -30, -36, -43, -50, -56, -62, -68],
    g: [-2, -4, -5, -6, -7, -9, -10, -12, -14, -15, -17, -18, -20],
    h: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
  };
  // scostamento inferiore degli alberi k..p (micrometri)
  const EI_ALBERO = {
    k: [0, 1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 4, 5],     // solo gradi da 4 a 7, altrimenti 0
    m: [2, 4, 6, 7, 8, 9, 11, 13, 15, 17, 20, 21, 23],
    n: [4, 8, 10, 12, 15, 17, 20, 23, 27, 31, 34, 37, 40],
    p: [6, 12, 15, 18, 22, 26, 32, 37, 43, 50, 56, 62, 68]
  };

  // alberi r e s: sopra i 50 mm la norma divide i campi di diametro (50-65, 65-80, ...), con valori propri
  const LIMITI_FINI = [3, 6, 10, 18, 30, 50, 65, 80, 100, 120, 140, 160, 180, 200, 225, 250, 280, 315, 355, 400, 450, 500];
  const EI_FINI = {
    r: [10, 15, 19, 23, 28, 34, 41, 43, 51, 54, 63, 65, 68, 77, 80, 84, 94, 98, 108, 114, 126, 132],
    s: [14, 19, 23, 28, 35, 43, 53, 59, 71, 79, 92, 100, 108, 122, 130, 140, 158, 170, 190, 208, 232, 252]
  };

  const CAMPI_FORI = ['D', 'E', 'F', 'G', 'H', 'JS', 'K', 'M', 'N', 'P'];
  const CAMPI_ALBERI = ['d', 'e', 'f', 'g', 'h', 'js', 'k', 'm', 'n', 'p', 'r', 's'];

  /**
   * Scostamenti di una tolleranza ISO, es. tolleranza(25,'H7') -> {sup:21, inf:0} in micrometri.
   * Restituisce {errore} se il campo o il diametro non sono nella tabella.
   */
  function tolleranza(d, campo) {
    const m = /^(js|JS|[a-zA-Z])(\d{1,2})$/.exec(String(campo || '').trim());
    if (!m) return { errore: 'Scrivi il campo come H7, g6, js6...' };
    const lettera = m[1], grado = Number(m[2]), chiave = m[2];
    if (!(d > 0) || d > 500) return { errore: 'Diametro da 0 a 500 mm.' };
    if (!IT[chiave]) return { errore: 'Gradi disponibili: da IT01 a IT18.' };
    const i = LIMITI.findIndex(l => d <= l);
    const it = IT[chiave][i];
    const foro = lettera === lettera.toUpperCase() && lettera !== lettera.toLowerCase();
    const l = lettera.toLowerCase();
    let sup, inf;
    if (l === 'js') { sup = it / 2; inf = -it / 2; }
    else if (ES_ALBERO[l]) {
      const es = ES_ALBERO[l][i];
      if (foro) { inf = -es; sup = inf + it; } else { sup = es; inf = es - it; }
    } else if (EI_ALBERO[l] && !foro) {
      const ei = l === 'k' && (grado < 4 || grado > 7) ? 0 : EI_ALBERO[l][i];
      inf = ei; sup = ei + it;
    } else if (EI_FINI[l] && !foro) {
      inf = EI_FINI[l][LIMITI_FINI.findIndex(x => d <= x)]; sup = inf + it;
    } else if (EI_ALBERO[l] && foro) {
      // fori K, M, N, P (ISO 286-1): ES = -ei dell'albero + delta per i gradi fini (K, M, N fino a IT8; P fino a IT7),
      // dove delta = IT(n) - IT(n-1); sotto i 3 mm delta e zero. Gradi grossi: K e N hanno ES = 0, M e P ES = -ei.
      const ei = EI_ALBERO[l][i];
      const prec = IT[String(grado - 1)];
      const delta = i === 0 || !prec || grado < 3 ? 0 : it - prec[i];
      const fine = l === 'p' ? grado <= 7 : grado <= 8;
      if (fine) sup = -ei + delta;
      else sup = l === 'k' ? 0 : l === 'n' ? (i === 0 ? -4 : 0) : -ei;
      if (l === 'm' && grado === 6 && d > 250 && d <= 315) sup = -9;   // eccezione scritta nella norma (sarebbe -11)
      inf = sup - it;
    } else {
      return { errore: 'Campi disponibili: fori ' + CAMPI_FORI.join(' ') + ', alberi ' + CAMPI_ALBERI.join(' ') + '.' };
    }
    sup += 0; inf += 0;   // niente -0
    return { sup, inf, it, foro, max: d + sup / 1000, min: d + inf / 1000 };
  }

  /**
   * Tolleranza scritta a mano: "H7", "g6", "±0,05", "+0,1 -0,05", "0/-0.02". Ritorna {sup, inf} in mm oppure {errore}.
   * (una sola funzione per tutta l'app: misure del pezzo, ciclo proposto, profilo disegnato)
   */
  function leggiTolleranza(nominale, testo) {
    const t = String(testo || '').trim().replace(/,/g, '.');
    if (!t) return { sup: 0, inf: 0 };
    if (/^(js|JS|[a-zA-Z])\d{1,2}$/.test(t)) {
      const r = tolleranza(nominale, t);
      return r.errore ? { errore: r.errore } : { sup: r.sup / 1000, inf: r.inf / 1000 };
    }
    let m = /^(?:±|\+\/?-|\+-)\s*(\d*\.?\d+)$/.exec(t);
    if (m) return { sup: Number(m[1]), inf: -Number(m[1]) };
    m = /^([+-]?\d*\.?\d+)\s*[/ ;]\s*([+-]?\d*\.?\d+)$/.exec(t);
    if (m) { const a = Number(m[1]), b = Number(m[2]); return { sup: Math.max(a, b), inf: Math.min(a, b) }; }
    return { errore: 'Tolleranza non capita: scrivi H7, ±0,05 oppure +0,1 -0,05' };
  }

  // ----- geometria -----
  /** Cono: semiangolo in gradi da diametro maggiore, minore e lunghezza. */
  function cono(dMax, dMin, l) {
    const a = Math.atan((dMax - dMin) / (2 * l)) * 180 / Math.PI;
    return { semiangolo: a, angolo: 2 * a, rapporto: (dMax - dMin) / l };
  }

  /** Fori su circonferenza: coordinate X Y (centro 0,0). */
  function foriSuCerchio(diametro, n, angoloInizio) {
    const out = [];
    for (let k = 0; k < n; k++) {
      const a = (angoloInizio + k * 360 / n) * Math.PI / 180;
      out.push({ n: k + 1, x: diametro / 2 * Math.cos(a), y: diametro / 2 * Math.sin(a) });
    }
    return out;
  }

  /** Classe di rugosita N da Ra in micrometri. */
  function rugositaN(ra) {
    const classi = [[.025, 'N1'], [.05, 'N2'], [.1, 'N3'], [.2, 'N4'], [.4, 'N5'], [.8, 'N6'], [1.6, 'N7'], [3.2, 'N8'],
      [6.3, 'N9'], [12.5, 'N10'], [25, 'N11'], [50, 'N12']];
    for (const c of classi) if (ra <= c[0] + 1e-9) return c[1];
    return 'oltre N12';
  }

  /** Un valore numerico non valido (NaN, infinito, enorme) in un'impostazione: ritorna il nome del campo. */
  function campoNonValido(c) {
    for (const k in c) {
      const v = c[k];
      // un campo vuoto (NaN) e "non scritto": lo gestiscono i controlli dei dati mancanti; qui solo infiniti ed enormi
      if (typeof v === 'number' && !isNaN(v) && (!isFinite(v) || Math.abs(v) > 1e6)) return k;
    }
    return null;
  }

  // Programmi senza fine (una misura scritta male, una passata minuscola): ci si ferma con un messaggio, mai a meta delle passate e mai con il telefono bloccato.
  const TROPPO_LUNGO = 'Programma troppo lungo: troppe passate o troppi movimenti. Controlla le misure, la profondità di passata e il numero di fori.';
  const MAX_MOVIMENTI = 150000, MAX_PASSATE = 2000;
  const basta = (quanti, massimo) => { if (quanti > massimo) { const e = new Error(TROPPO_LUNGO); e.troppoLungo = true; throw e; } };
  /** La stessa funzione, che restituisce l'errore "troppo lungo" invece di fermarsi. Un programma con un numero mancante dentro non esce mai. */
  const conLimite = fn => function () { try { const r = fn.apply(this, arguments); return r && r.righe && r.righe.some(l => /NaN|undefined|Infinity/.test(l)) ? Object.assign(r, { errore: 'Manca una misura in questa lavorazione: riempi i campi vuoti.', righe: [], percorso: [] }) : r; } catch (e) { if (e && e.troppoLungo) return { errore: e.message, righe: [], percorso: [], avvisi: [] }; throw e; } };

  // Lettere e segni che molti controlli non leggono, scritti con quelli semplici. Il russo con le lettere latine, come nei programmi fatti a mano (СВЕРЛО -> SVERLO).
  const SEMPLICI = { 'Ø': 'D', 'ø': 'D', '⌀': 'D', '∅': 'D', 'Φ': 'D', 'φ': 'D', 'ϕ': 'D', '×': 'x', '✕': 'x', '°': 'gr', '–': '-', '—': '-', '−': '-', '±': '+-', '’': ' ', '‘': ' ', '“': '', '”': '', '„': '', '«': '', '»': '', '·': '', '…': '', '€': 'E',
    'ß': 'ss', 'ı': 'i', 'œ': 'oe', 'Œ': 'OE', 'æ': 'ae', 'Æ': 'AE', 'ł': 'l', 'Ł': 'L', 'đ': 'd', 'Đ': 'D', 'µ': 'u', 'μ': 'u', '½': '1/2', '¼': '1/4', '¾': '3/4' };
  'АA БB ВV ГG ДD ЕE ЁE ЖZH ЗZ ИI ЙY КK ЛL МM НN ОO ПP РR СS ТT УU ФF ХKH ЦTS ЧCH ШSH ЩSHCH Ъ ЫY Ь ЭE ЮYU ЯYA'.split(' ').forEach(x => { SEMPLICI[x[0]] = x.slice(1); SEMPLICI[x[0].toLowerCase()] = x.slice(1).toLowerCase(); });
  /** Il testo con le sole lettere semplici: Città Ø20 -> Citta D20. Quello che non si puo scrivere cosi (孔) si toglie, oppure resta (resta = true). */
  const semplifica = (s, resta) => String(s === undefined || s === null ? '' : s).replace(/Ф(?=\s?\d)/g, 'D').replace(/[^\x20-\x7e]/gu, c => {
    if (SEMPLICI[c] !== undefined) return SEMPLICI[c];
    const x = c.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
    return /^[\x20-\x7e]*$/.test(x) ? x : resta ? c : '';
  });
  /** Testo per i programmi della macchina: solo caratteri semplici (molti controlli non leggono accenti e simboli). */
  const ascii = s => semplifica(s, false);

  /** Un commento del programma ISO, in maiuscolo e senza lettere accentate, nella lingua scelta (O.traduci lo mette l'interfaccia). */
  const com = s => { const O = (typeof self !== 'undefined' ? self : globalThis).Officina, f = Officina.traduci || (O && O.traduci); return ascii(f ? f(String(s)) : s).toUpperCase().replace(/[()']/g, ' '); };
  const Officina = {
    com, ascii, semplifica, giriArrot, altriDati, CAMPI_ALTRI,
    leggiTolleranza, campoNonValido, TROPPO_LUNGO, MAX_MOVIMENTI, MAX_PASSATE, basta, conLimite, num, MATERIALI, UTENSILI, datiTaglio, leggiMateriali, peso, triangolo, giri, vcDaGiri, fzPerDiametro, fresatura, tornitura, foratura,
    FILETTI_GROSSI, FILETTI_FINI, filetto, passateFiletto, MAX_PAS_FIL,
    tolleranza, CAMPI_FORI, CAMPI_ALBERI, LIMITI, IT, GRADI_IT, barraSeno, ingranaggio, divisore, DILATAZIONE, dilatazione, kcMateriale, potenzaTaglio, tempoTaglio,
    cono, foriSuCerchio, rugositaN
  };
  if (typeof module !== 'undefined' && module.exports) { module.exports = Officina; require('./tornio.js'); }   // i programmi del tornio stanno in tornio.js
  else radice.Officina = Officina;
})(typeof self !== 'undefined' ? self : this);
