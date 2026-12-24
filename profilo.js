// ===== Hich-Officina: profili liberi (rette, archi, raccordi, smussi) per fresa e tornio, senza interfaccia =====
// Un profilo e una lista di punti. Ogni punto dice come ci si arriva dal punto prima (retta, arco orario o antiorario
// con raggio) e cosa c'e nello spigolo (raccordo R o smusso C). Coordinate (a, b): in fresa (X, Y); in tornio (Z, raggio).
(function (radice) {
  'use strict';
  const O = typeof module !== 'undefined' && module.exports ? require('./calcoli.js') : radice.Officina;
  const gc = O.gc, leg = v => gc(v).replace(/\.$/, '');   // leg: numero per le note (senza il punto finale dell'ISO)
  const EPS = 1e-9;
  const sub = (p, q) => ({ a: p.a - q.a, b: p.b - q.b });
  const len = v => Math.hypot(v.a, v.b);
  const unit = v => { const l = len(v) || 1; return { a: v.a / l, b: v.b / l }; };
  const add = (p, v, k) => ({ a: p.a + v.a * k, b: p.b + v.b * k });
  const cross = (u, v) => u.a * v.b - u.b * v.a;

  /** Centro di un arco da due punti, raggio e verso (cw = orario visto con a a destra e b in alto). */
  function centroArco(p, q, r, cw) {
    const d = len(sub(q, p));
    if (d < EPS) return null;
    const R = Math.abs(r);
    if (R < d / 2 - 1e-6) return null;
    const h = Math.sqrt(Math.max(0, R * R - d * d / 4));
    const m = { a: (p.a + q.a) / 2, b: (p.b + q.b) / 2 }, u = unit(sub(q, p));
    let lato = cw ? -1 : 1;            // arco corto: centro a destra per l'orario, a sinistra per l'antiorario
    if (r < 0) lato = -lato;           // R negativo: arco lungo
    return { a: m.a + lato * -u.b * h, b: m.b + lato * u.a * h };
  }

  /**
   * Costruisce i tratti del profilo.
   * punti = [{a, b, tratto:'retta'|'cw'|'ccw', r (raggio dell'arco), raccordo, smusso}], chiuso = bool
   * Ritorna {tratti:[{tipo:'L'|'A', p, q, c, cw, r}], errore, avvisi}
   */
  function costruisci(punti, chiuso) {
    const avvisi = [];
    const P = punti.filter(p => isFinite(p.a) && isFinite(p.b));
    if (P.length < 2) return { errore: 'Servono almeno due punti.', tratti: [], avvisi };
    // tratti grezzi tra i punti
    const grezzi = [];
    const n = P.length;
    const ultimo = chiuso ? n : n - 1;
    for (let i = 0; i < ultimo; i++) {
      const p = P[i], q = P[(i + 1) % n];
      if (len(sub(q, p)) < 1e-6) { avvisi.push('Punto ' + (i + 2) + ' uguale al precedente: saltato.'); continue; }
      const tipo = q.tratto || 'retta';
      if (tipo === 'cw' || tipo === 'ccw') {
        const c = centroArco(p, q, q.r || 0, tipo === 'cw');
        if (!c) return { errore: 'Arco al punto ' + ((i + 1) % n + 1) + ': raggio troppo piccolo per la distanza tra i punti.', tratti: [], avvisi };
        grezzi.push({ tipo: 'A', p, q, c, cw: tipo === 'cw', r: Math.abs(q.r), ip: i, iq: (i + 1) % n });
      } else grezzi.push({ tipo: 'L', p, q, ip: i, iq: (i + 1) % n });
    }
    if (chiuso && grezzi.length < 2) return { errore: 'Un profilo chiuso ha bisogno di almeno tre punti.', tratti: [], avvisi };
    // raccordi e smussi negli spigoli tra due rette
    const out = grezzi.map(t => Object.assign({}, t));
    const spigoli = [];
    for (let k = 0; k < out.length; k++) {
      const nx = k + 1 < out.length ? k + 1 : (chiuso ? 0 : -1);
      if (nx < 0) break;
      spigoli.push([k, nx]);
    }
    const aggiunte = [];   // {dopo: k, tratto}
    for (const [k, nx] of spigoli) {
      const t1 = out[k], t2 = out[nx], V = P[t1.iq];
      const R = Number(V.raccordo) || 0, C = Number(V.smusso) || 0;
      if (!(R > 0) && !(C > 0)) continue;
      if (t1.tipo !== 'L' || t2.tipo !== 'L') { avvisi.push('Raccordo o smusso al punto ' + (t1.iq + 1) + ' tra un arco: non fatto.'); continue; }
      const u = unit(sub(t1.q, t1.p)), v = unit(sub(t2.q, t2.p));
      const cosA = Math.max(-1, Math.min(1, -(u.a * v.a + u.b * v.b)));
      const ang = Math.acos(cosA);                       // angolo interno dello spigolo
      if (ang < 1e-3 || Math.abs(ang - Math.PI) < 1e-3) { avvisi.push('Spigolo al punto ' + (t1.iq + 1) + ' piatto: niente raccordo.'); continue; }
      const dist = R > 0 ? R / Math.tan(ang / 2) : C;
      if (dist > len(sub(t1.q, t1.p)) + 1e-6 || dist > len(sub(t2.q, t2.p)) + 1e-6) return { errore: (R > 0 ? 'Raccordo' : 'Smusso') + ' al punto ' + (t1.iq + 1) + ' troppo grande per i tratti vicini.', tratti: [], avvisi };
      const T1 = add(V, u, -dist), T2 = add(V, v, dist);
      t1.q = T1; t2.p = T2;
      if (R > 0) {
        const cw = cross(u, v) < 0;
        const bis = unit({ a: v.a - u.a, b: v.b - u.b });
        const dc = R / Math.sin(ang / 2);
        const c = add(V, bis, dc);
        aggiunte.push({ dopo: k, tratto: { tipo: 'A', p: T1, q: T2, c, cw, r: R } });
      } else aggiunte.push({ dopo: k, tratto: { tipo: 'L', p: T1, q: T2 } });
    }
    const finale = [];
    out.forEach((t, k) => {
      finale.push(t);
      aggiunte.filter(x => x.dopo === k).forEach(x => finale.push(x.tratto));
    });
    // un profilo chiuso con raccordo nel primo punto: si parte dalla fine del raccordo
    const tratti = finale.filter(t => len(sub(t.q, t.p)) > 1e-7).map(t => ({ tipo: t.tipo, p: t.p, q: t.q, c: t.c, cw: t.cw, r: t.r }));
    return { tratti: togliArchiNulli(tratti, chiuso), avvisi, errore: null };
  }
  /** Quanto gira un arco (radianti, da 0 a 2 pi greco). */
  const giroArco = t => { const g = 2 * Math.PI, a0 = Math.atan2(t.p.b - t.c.b, t.p.a - t.c.a), a1 = Math.atan2(t.q.b - t.c.b, t.q.a - t.c.a); return (((t.cw ? a0 - a1 : a1 - a0) % g) + g) % g; };
  /**
   * Un arco piu corto di un millesimo e mezzo (il raccordo di uno spigolo quasi piatto) coi tre decimali del programma puo avere l'arrivo uguale
   * alla partenza, e per la macchina G2/G3 con lo stesso punto e un giro completo: si toglie e si uniscono i due tratti vicini (meglio se una retta).
   */
  function togliArchiNulli(T, chiuso) {
    for (let i = 0; i < T.length; i++) {
      const t = T[i]; if (t.tipo !== 'A' || T.length < 2 || len(sub(t.q, t.p)) >= 0.0015 || giroArco(t) > Math.PI) continue;
      const prima = i ? T[i - 1] : chiuso ? T[T.length - 1] : null, dopo = i + 1 < T.length ? T[i + 1] : chiuso ? T[0] : null;
      if (dopo && (!prima || dopo.tipo === 'L' && prima.tipo !== 'L')) dopo.p = t.p; else if (prima) prima.q = t.q;
      T.splice(i, 1); i--;
    }
    return T;
  }

  /** Punti di un tratto (archi spezzati in pezzi di lunghezza ~passo). */
  function puntiTratto(t, passo) {
    if (t.tipo === 'L') return [t.q];
    const a0 = Math.atan2(t.p.b - t.c.b, t.p.a - t.c.a), a1 = Math.atan2(t.q.b - t.c.b, t.q.a - t.c.a);
    let d = a1 - a0;
    if (t.cw) { while (d > 1e-9) d -= 2 * Math.PI; } else { while (d < -1e-9) d += 2 * Math.PI; }
    const r = Math.hypot(t.p.a - t.c.a, t.p.b - t.c.b);
    const k = Math.max(2, Math.ceil(Math.abs(d) * r / (passo || 0.3)));
    const out = [];
    for (let i = 1; i <= k; i++) { const a = a0 + d * i / k; out.push(i === k ? t.q : { a: t.c.a + r * Math.cos(a), b: t.c.b + r * Math.sin(a) }); }
    return out;
  }
  function polilinea(tratti, passo) {
    if (!tratti.length) return [];
    const out = [tratti[0].p];
    tratti.forEach(t => puntiTratto(t, passo).forEach(q => out.push(q)));
    return out;
  }
  /** Area con segno (positiva = antiorario). */
  function area(poli) {
    let s = 0;
    for (let i = 0; i < poli.length - 1; i++) s += poli[i].a * poli[i + 1].b - poli[i + 1].a * poli[i].b;
    return s / 2;
  }
  function inverti(tratti) {
    return tratti.slice().reverse().map(t => ({ tipo: t.tipo, p: t.q, q: t.p, c: t.c, cw: t.tipo === 'A' ? !t.cw : t.cw, r: t.r }));
  }

  /** Raggio dell'arco piu stretto dalla parte della fresa (G41: archi antiorari, G42: orari). Infinity se non ce ne sono. */
  const raggioStretto = (tratti, comp) => tratti.reduce((m, t) => (t.tipo === 'A' && t.cw === (comp === 'G42') ? Math.min(m, Math.hypot(t.p.a - t.c.a, t.p.b - t.c.b)) : m), Infinity);
  /** Fresa piu grande che entra in tutti gli archi interni di un profilo chiuso. punti come nel disegno {x, y, tratto, r...}. */
  function fresaMassima(punti, lato) {
    const g = costruisci((punti || []).map(p => ({ a: Number(p.x), b: Number(p.y), tratto: p.tratto, r: Number(p.r), raccordo: Number(p.raccordo), smusso: Number(p.smusso) })), true); if (g.errore) return Infinity;
    return 2 * raggioStretto((area(polilinea(g.tratti, 1)) > 0) === (lato === 'interno') ? g.tratti : inverti(g.tratti), 'G41');
  }

  // ----- pareti a quadretti: distanza e dentro/fuori senza guardare ogni volta tutti i lati -----
  /** anelli = lista di polilinee [{a, b}...]. dist(x, y, R): distanza dalla parete piu vicina se e entro R, altrimenti Infinity. dentro(k, x, y): dentro l'anello k. */
  function pareti(anelli) {
    const C = 4, Q = new Map(), fasce = anelli.map(() => new Map()), kc = (i, j) => i * 100003 + j;
    anelli.forEach((P, k) => {
      for (let n = P.length, i = 0, j = n - 1; i < n; j = i++) {
        const a = P[j], b = P[i], s = [a.a, a.b, b.a - a.a, b.b - a.b], l2 = s[2] * s[2] + s[3] * s[3]; s.push(l2, b.b);   // la fine del lato com'e scritta: rifatta con la somma puo cambiare all'ultima cifra
        const j0 = Math.floor(Math.min(a.b, b.b) / C), j1 = Math.floor(Math.max(a.b, b.b) / C);
        for (let v = j0; v <= j1; v++) {
          if (a.b !== b.b) { if (!fasce[k].has(v)) fasce[k].set(v, []); fasce[k].get(v).push(s); }
          // le colonne toccate dal lato dentro questa fascia
          let xa = Math.min(a.a, b.a), xb = Math.max(a.a, b.a);
          if (j1 > j0) { const u = y => a.a + s[2] * Math.max(0, Math.min(1, (y - a.b) / s[3])), x1 = u(v * C), x2 = u((v + 1) * C); xa = Math.min(x1, x2); xb = Math.max(x1, x2); }
          for (let w = Math.floor((xa - 1e-6) / C), z = Math.floor((xb + 1e-6) / C); w <= z; w++) { const c = kc(w, v); if (!Q.has(c)) Q.set(c, []); Q.get(c).push(s); }
        }
      }
    });
    const dist = (x, y, R) => {
      let m = R * R; const i1 = Math.floor((x + R) / C), j1 = Math.floor((y + R) / C); let trovato = false;
      for (let i = Math.floor((x - R) / C); i <= i1; i++) for (let j = Math.floor((y - R) / C); j <= j1; j++) {
        const L = Q.get(kc(i, j)); if (!L) continue;
        for (let k = 0; k < L.length; k++) { const s = L[k], px = x - s[0], py = y - s[1]; let t = s[4] > 0 ? (px * s[2] + py * s[3]) / s[4] : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = px - t * s[2], dy = py - t * s[3], d = dx * dx + dy * dy; if (d <= m) { m = d; trovato = true; } }
      }
      return trovato ? Math.sqrt(m) : Infinity;
    };
    const dentro = (k, x, y) => { const L = fasce[k].get(Math.floor(y / C)); let d = false; if (L) for (const s of L) if ((s[1] > y) !== (s[5] > y) && x < s[2] * (y - s[1]) / s[3] + s[0]) d = !d; return d; };
    return { dist, dentro };
  }

  // ----- fresa -----
  /**
   * Righe di movimento del profilo per la fresa (dopo testa e avvicinamento): G41/G42 con entrata e uscita.
   * c = {punti, chiuso, lato:'esterno'|'interno'|'sinistra'|'destra'|'centro', prof, ap, d, f, fp, zR, t}
   * Ritorna {mosse:[{g, x, y, z, f, extra, cw, i, j}], avvisi, errore, comp:'G41'|'G42'|null, inizio:{x,y}}
   */
  function percorsoFresa(c) {
    const pts = (c.punti || []).map(p => ({ a: Number(p.x), b: Number(p.y), tratto: p.tratto, r: Number(p.r), raccordo: Number(p.raccordo), smusso: Number(p.smusso) }));
    const chiuso = !!c.chiuso;
    const g = costruisci(pts, chiuso);
    if (g.errore) return { errore: g.errore, mosse: [], avvisi: g.avvisi };
    let tratti = g.tratti;
    const avvisi = g.avvisi.slice();
    let comp = null;
    if (chiuso) {
      const s = area(polilinea(tratti, 1));
      // fresatura concorde (M3) con G41: esterno in senso orario, interno in senso antiorario
      if (c.lato === 'esterno' && s > 0) tratti = inverti(tratti);
      if (c.lato === 'interno' && s < 0) tratti = inverti(tratti);
      comp = c.lato === 'centro' ? null : 'G41';
    } else comp = c.lato === 'sinistra' ? 'G41' : c.lato === 'destra' ? 'G42' : null;
    if (chiuso && c.lato !== 'esterno' && c.lato !== 'interno' && c.lato !== 'centro') return { errore: 'Profilo chiuso: scegli esterno, interno o centro.', mosse: [], avvisi };
    if (!chiuso && (c.lato === 'esterno' || c.lato === 'interno')) return { errore: 'Profilo aperto: scegli a sinistra, a destra o centro.', mosse: [], avvisi };
    const r = (c.d || 10) / 2, giro0 = tratti;
    /** Il giro che parte e finisce a meta del tratto k (per gli archi, all'inizio se intero = true). */
    const partiDa = (k, intero) => {
      const t = giro0[k], altri = giro0.slice(k + 1).concat(giro0.slice(0, k)); if (intero) return [t].concat(altri);
      let m = { a: (t.p.a + t.q.a) / 2, b: (t.p.b + t.q.b) / 2 };
      if (t.tipo === 'A') { const a0 = Math.atan2(t.p.b - t.c.b, t.p.a - t.c.a), a1 = Math.atan2(t.q.b - t.c.b, t.q.a - t.c.a), g2 = 2 * Math.PI; let sw = ((t.cw ? a0 - a1 : a1 - a0) % g2 + g2) % g2; if (sw < 1e-9) sw = g2; const a = a0 + (t.cw ? -1 : 1) * sw / 2, R = Math.hypot(t.p.a - t.c.a, t.p.b - t.c.b); m = { a: t.c.a + R * Math.cos(a), b: t.c.b + R * Math.sin(a) }; }
      return [Object.assign({}, t, { p: m })].concat(altri, [Object.assign({}, t, { q: m })]);
    };
    // lato libero: a sinistra della direzione con G41, a destra con G42
    const fuori = (u, cmp) => (cmp === 'G42' ? { a: u.b, b: -u.a } : { a: -u.b, b: u.a });
    const attacco = (T, L, perp) => {
      const P0 = T[0].p, ultimoT = T[T.length - 1], PN = ultimoT.q;
      const dirIn = T[0].tipo === 'L' ? unit(sub(T[0].q, T[0].p)) : unit({ a: -(P0.b - T[0].c.b) * (T[0].cw ? -1 : 1), b: (P0.a - T[0].c.a) * (T[0].cw ? -1 : 1) });
      const dirOut = ultimoT.tipo === 'L' ? unit(sub(ultimoT.q, ultimoT.p)) : unit({ a: -(PN.b - ultimoT.c.b) * (ultimoT.cw ? -1 : 1), b: (PN.a - ultimoT.c.a) * (ultimoT.cw ? -1 : 1) });
      const nIn = comp ? fuori(dirIn, comp) : { a: 0, b: 0 }, nOut = comp ? fuori(dirOut, comp) : { a: 0, b: 0 };
      if (perp) return { P0, PN, dirOut, nIn, nOut, perp, A: add(P0, nIn, L), B: add(PN, nOut, L) };   // dritta verso la parete
      return { P0, PN, dirOut, nIn, nOut, A: comp ? add(add(P0, dirIn, -L), nIn, L) : add(P0, dirIn, -L), B: comp ? add(add(PN, dirOut, L), nOut, L) : add(PN, dirOut, L) };
    };
    let L = Math.max(r * 2, 4), E, senzaEntrata = false;
    // le altre pareti da non toccare: le isole (dentro = false: materiale) o la parete della tasca (dentro = true)
    const fine = T => { const o = [T[0].p]; T.forEach(t => puntiTratto(t, t.tipo === 'A' ? Math.max(0.1, Math.sqrt(0.024 * Math.hypot(t.p.a - t.c.a, t.p.b - t.c.b))) : 1).forEach(q => o.push(q))); return o; };   // corda a 0,003 mm dall'arco
    const Pz = comp ? fine(giro0) : [], altre = comp ? (c.ostacoli || []).map(o => { const q = costruisci((o.punti || []).map(p => ({ a: Number(p.x), b: Number(p.y), tratto: p.tratto, r: Number(p.r), raccordo: Number(p.raccordo), smusso: Number(p.smusso) })), true); return q.errore ? null : { P: fine(q.tratti), dentro: !!o.dentro }; }).filter(Boolean) : [];
    const muri = comp ? pareti((chiuso ? [Pz] : []).concat(altre.map(o => o.P))) : null, versi = (chiuso ? [c.lato === 'interno'] : []).concat(altre.map(o => o.dentro)), vista = r + 5;
    /** Quanto spazio resta tra la fresa col centro in q e la parete piu vicina (negativo: morde; oltre 5 mm non serve saperlo). */
    const spazio = q => { const d = Math.min(muri.dist(q.a, q.b, vista), vista); return versi.every((v, k) => muri.dentro(k, q.a, q.b) === v) ? d - r : -d - r; };
    if (chiuso) {
      // si parte a meta del tratto dritto piu lungo (o dal primo arco)
      let k = 0, best = -1;
      giro0.forEach((t, i) => { const l = len(sub(t.q, t.p)); if (t.tipo === 'L' && l > best) { best = l; k = i; } });
      const dritto = giro0[k].tipo === 'L'; tratti = partiDa(k, !dritto); E = attacco(tratti, L);
      let spostata = false;
      if (comp) {
        // entrando e uscendo il centro della fresa deve stare a un raggio dal pezzo e dalla parte giusta: se li non ci sta, si cerca un altro punto
        const libero = e => {
          const C0 = add(e.P0, e.nIn, r), C1 = add(e.PN, e.nOut, r), B1 = add(add(e.B, e.nOut, r / Math.SQRT2), e.dirOut, -r / Math.SQRT2), F = add(e.B, e.nOut, 2); let m = Infinity;
          for (const [a, b] of e.perp ? [[e.A, C0], [C1, e.B]] : [[e.A, C0], [C1, B1], [B1, F]]) for (let i = 0; i <= 5; i++) { m = Math.min(m, spazio({ a: a.a + (b.a - a.a) * i / 5, b: a.b + (b.b - a.b) * i / 5 })); if (m < -0.02) return m; }
          return m;
        };
        if (libero(E) < -0.02) {
          const passo = Math.max(1, Math.ceil(giro0.length / 48)), prove = giro0.map((t, i) => i).filter(i => giro0[i].tipo === 'L' ? len(sub(giro0[i].q, giro0[i].p)) > 0.5 : i % passo === 0 && giroArco(giro0[i]) * giro0[i].r > 0.5);
          let scelta = null;
          for (const [lu, perp] of [[L], [1.5 * r], [1.1 * r], [2 * r, true], [1.5 * r, true], [1.1 * r, true]]) {
            for (const tipo of ['L', 'A']) { prove.filter(i => giro0[i].tipo === tipo).forEach(i => { const T = partiDa(i), e = attacco(T, lu, perp), s = libero(e); if (s >= -0.02 && (!scelta || s > scelta.s + 1e-6)) scelta = { s, T, e, lu }; }); if (scelta) break; }
            if (scelta) break;
          }
          if (scelta) { tratti = scelta.T; E = scelta.e; L = scelta.lu; spostata = true; avvisi.push(scelta.e.perp ? 'Poco spazio: entrata e uscita perpendicolari alla parete.' : 'Entrata e uscita spostate dove la fresa ha spazio.'); }
          else { senzaEntrata = true; avvisi.push('Attenzione: con la fresa D' + leg(2 * r) + ' non c\'è spazio per entrare senza toccare il pezzo. Usa una fresa più piccola.'); }
        }
      }
      if (!dritto && !spostata) avvisi.push('Profilo chiuso senza tratti dritti: l\'entrata è sul primo arco.');
    } else E = attacco(tratti, L);
    let stretto = false;
    if (comp) { const rc = raggioStretto(giro0, comp); stretto = rc < r - 1e-3; if (stretto) avvisi.push('Attenzione: c\'è un arco interno R' + leg(rc) + ', più stretto della fresa D' + leg(2 * r) + ': la macchina va in allarme o rovina il pezzo. Usa una fresa fino a D' + leg(Math.floor(20 * rc) / 10) + '.'); }
    const { P0, A, B, nOut } = E;
    const mosse = [];
    const livelli = [];
    const nl = Math.max(1, Math.ceil(c.prof / (c.ap > 0 ? c.ap : c.prof) - 1e-9));
    if (c.soloFondo) livelli.push(-c.prof);
    else for (let i = 1; i <= nl; i++) livelli.push(-c.prof * i / nl);
    livelli.forEach(z => {
      mosse.push({ g: 0, x: A.a, y: A.b });
      mosse.push({ g: 0, z: (c.zR || 2) });
      mosse.push({ g: 1, z, f: c.fp });
      mosse.push({ g: 1, x: P0.a, y: P0.b, f: c.f, extra: comp ? comp + ' D' + (c.t || 1) : '' });
      tratti.forEach(t => {
        if (t.tipo === 'L') mosse.push({ g: 1, x: t.q.a, y: t.q.b });
        else mosse.push({ g: t.cw ? 2 : 3, x: t.q.a, y: t.q.b, i: t.c.a - t.p.a, j: t.c.b - t.p.b, cx: t.c.a, cy: t.c.b });
      });
      if (E.perp) mosse.push({ g: 1, x: B.a, y: B.b, extra: 'G40' });
      else mosse.push({ g: 1, x: B.a, y: B.b });
      if (comp && !E.perp) mosse.push({ g: 1, x: B.a + nOut.a * 2, y: B.b + nOut.b * 2, extra: 'G40' });
      mosse.push({ g: 0, z: (c.zR || 2) });
    });
    // il centro fresa vero (con gli angoli tagliati come fa la macchina) contro tutte le pareti: canali piu stretti della fresa, isole vicine
    let morso = 0;
    if (comp && O.centroFresa && (chiuso || altre.length)) {
      const g = []; let u = null;
      const via = (q, k) => { if (u) g.push({ x0: u.a, y0: u.b, x: q.a, y: q.b, t: 1, comp: k ? (comp === 'G41' ? 41 : 42) : 0 }); u = q; };
      via(E.A); via(E.P0, 1); tratti.forEach(t => puntiTratto(t, 0.5).forEach(q => via(q, 1)));
      if (E.perp) via(E.B); else { via(E.B, 1); via(add(E.B, E.nOut, 2)); }
      O.centroFresa(g, r).forEach(s => { const n = Math.max(1, Math.ceil(Math.hypot(s.x - s.x0, s.y - s.y0) / 0.5)); for (let i = 1; i <= n; i++) morso = Math.max(morso, -spazio({ a: s.x0 + (s.x - s.x0) * i / n, b: s.y0 + (s.y - s.y0) * i / n })); });
      if (morso > 0.05 && !stretto && !senzaEntrata) avvisi.push('Attenzione: la fresa D' + leg(2 * r) + ' non passa in un punto stretto: entra nel pezzo di ' + leg(Math.round(morso * 100) / 100) + ' mm. Usa una fresa più piccola.');
    }
    if (comp) avvisi.push('Compensazione ' + comp + ' D' + (c.t || 1) + ': nel correttore il raggio della fresa (più il sovrametallo per sgrossare). La simulazione mostra il profilo, non il centro fresa.');
    return { mosse, avvisi, errore: null, comp, livelli: nl, tratti, morso, senzaEntrata, stretto };
  }

  // ----- tornio -----
  /** Profilo da tornio: punti {x (diametro), z}. Ritorna i tratti in (a = Z, b = raggio). */
  function trattiTornio(punti) {
    const pts = (punti || []).map(p => ({ a: Number(p.z), b: Number(p.x) / 2, tratto: p.tratto, r: Number(p.r), raccordo: Number(p.raccordo), smusso: Number(p.smusso) }));
    return costruisci(pts, false);
  }
  /**
   * Passate di sgrossatura esterna su un profilo (polilinea in (z, raggio) da destra verso il mandrino).
   * Usata dal generatore e dalla simulazione del ciclo G71. Ritorna {passate:[{x, z0, z1}], monotono}
   * x = diametro della passata, da z0 (inizio) a z1 (fine taglio).
   */
  function sgrossaTornio(poli, dg, ap, sx, sz, zInizio, zLimite) {
    if (zLimite === undefined) zLimite = zInizio;
    // profilo spostato del sovrametallo: raggio + sx/2, z + sz
    const P = poli.map(p => ({ z: p.a + (sz || 0), r: p.b + (sx || 0) / 2 }));
    let monotono = true;
    // (un calo di pochi millesimi, per esempio il raccordo tra un cilindro in tolleranza e un cono, non e una gola)
    for (let i = 1, alto = P.length ? P[0].r : 0; i < P.length; i++) { if (P[i].r < alto - 0.005 && P[i].z < P[i - 1].z) monotono = false; alto = Math.max(alto, P[i].r); }
    let rMin = Infinity; for (const p of P) if (p.r < rMin) rMin = p.r;
    const passate = [];
    let r = dg / 2;
    let k = 0;
    // profilo con gole (il raggio scende verso il mandrino): oltre alle passate dalla testa, ogni gola si scava a tasche,
    // un livello alla volta: a ogni livello i tratti di Z dove il profilo sta sotto il raggio r; quelli non raggiungibili dalla
    // testa sono tasche (si entra dall'alto, in mezzo alla gola). Il profilo con sottosquadri (Z che torna indietro) non si scava.
    const zOk = P.every((p, i) => i === 0 || p.z <= P[i - 1].z + 1e-6);
    if (!monotono && zOk && P.length > 1) {
      const Q = [{ z: zInizio, r: P[0].r }].concat(P, [{ z: P[P.length - 1].z, r: dg / 2 }]);   // prima della testa e dopo la fine del profilo: parete fino al grezzo
      const sotto = (p, lv) => p.r <= lv + 1e-9;
      const intervalli = lv => {
        const out = []; let aperto = null;
        for (let i = 0; i < Q.length; i++) {
          const p = Q[i];
          if (i === 0) { if (sotto(p, lv)) aperto = p.z; continue; }
          const a = Q[i - 1], sa = sotto(a, lv), sb = sotto(p, lv);
          const zc = () => (Math.abs(p.r - a.r) < 1e-12 ? p.z : a.z + (p.z - a.z) * (lv - a.r) / (p.r - a.r));
          if (sa && !sb) { out.push([aperto, zc()]); aperto = null; } else if (!sa && sb) aperto = zc();
        }
        if (aperto !== null) out.push([aperto, Q[Q.length - 1].z]);
        return out;
      };
      let lv = dg / 2, g = 0, ultimo = null;
      while (lv > rMin + 1e-6) { O.basta(g++, O.MAX_PASSATE);
        lv = Math.max(lv - ap, rMin);
        intervalli(lv).forEach(([za, zb]) => {
          if (za >= zInizio - 1e-9 && za <= zInizio + 1e-9) {   // dalla testa: passata normale
            if (zb < Math.min(zInizio, zLimite) - 0.01) passate.push({ x: 2 * lv, z0: zInizio, z1: zb });
          } else if (za - zb > 0.2) passate.push({ x: 2 * lv, z0: za, z1: zb, tasca: true, xAlto: 2 * (lv + ap) + 0.5 });
        });
      }
      return { passate, monotono, tasche: passate.some(q => q.tasca) };
    }
    while (r > rMin + 1e-6) { O.basta(k++, O.MAX_PASSATE);
      r = Math.max(r - ap, rMin);
      // primo punto, andando verso il mandrino, dove il profilo arriva al raggio r
      let zFine = P[P.length - 1].z;
      for (let i = 1; i < P.length; i++) {
        const a = P[i - 1], b = P[i];
        if ((a.r - r) * (b.r - r) <= 0 && Math.abs(b.r - a.r) > 1e-9) { zFine = a.z + (b.z - a.z) * (r - a.r) / (b.r - a.r); break; }
        if (a.r >= r - 1e-9) { zFine = a.z; break; }
      }
      if (zFine < Math.min(zInizio, zLimite) - 0.01) passate.push({ x: 2 * r, z0: zInizio, z1: zFine });
    }
    return { passate, monotono, tasche: false };
  }

  /** Righe ISO del profilo da tornio (G1/G2/G3 in X diametro e Z). */
  function righeTornio(tratti, ff) {
    const R = [];
    let primo = true;
    tratti.forEach(t => {
      const x = gc(t.q.b * 2), z = gc(t.q.a);
      if (t.tipo === 'L') R.push('G1 X' + x + ' Z' + z + (primo && ff ? ' F' + gc(ff) : ''));
      else R.push((t.cw ? 'G2' : 'G3') + ' X' + x + ' Z' + z + ' R' + gc(t.r) + (primo && ff ? ' F' + gc(ff) : ''));
      primo = false;
    });
    return R;
  }

  const Profilo = { costruisciProfilo: costruisci, polilineaProfilo: polilinea, areaProfilo: area, percorsoFresaProfilo: percorsoFresa, fresaMassima, pareti, trattiTornio, sgrossaTornio, righeTornio, centroArco };
  Object.assign(O, Profilo);
  if (typeof module !== 'undefined' && module.exports) module.exports = O;
})(typeof self !== 'undefined' ? self : this);
