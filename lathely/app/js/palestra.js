// Lathely - palestra: esercizi senza fine con numeri sempre diversi, scelta delle domande d'esame.
// Ogni tema fa una scheda come quelle del corso: quiz, numero, scrivi, tocca.
(function (radice) {
  'use strict';
  const nodo = typeof module !== 'undefined' && module.exports;
  const L = nodo ? require('./corsi.js') : radice.L, O = nodo ? require('../../../calcoli.js') : radice.Officina, N = L.iso;
  const it = (v, d) => { let s = d === undefined ? String(+(+v).toFixed(3)) : (+v).toFixed(d); return L.virgola === false ? s : s.replace('.', ','); }, t2 = v => +(+v).toFixed(2), t3 = v => +(+v).toFixed(3), seg = v => (v > 0 ? '+' : v < 0 ? '−' : '') + it(Math.abs(v));
  const quiz = (d, giusta, sbagliate, s, o) => { const v = [giusta]; for (const x of sbagliate) if (!v.includes(x) && v.length < 4) v.push(x); return Object.assign({ t: 'quiz', d, o: v, s }, o); }, num = (d, sol, u, s, o) => Object.assign({ t: 'numero', d, sol, u, s }, o), scrivi = (d, sol, s) => ({ t: 'scrivi', d, sol: [].concat(sol), s });
  // un caso: i = intero, m = multiplo, sc = scelta
  const dado = r => ({ r, i: (a, b) => a + Math.floor(r() * (b - a + 1)), sc: a => a[Math.floor(r() * a.length)], m: (a, b, p) => t3(a + Math.floor(r() * (Math.round((b - a) / p) + 1)) * p) });

  L.TEMI = [
    { id: 'coord', nome: 'Coordinate', sotto: 'Punti, Z in catena, U e W', fai: [
      g => { const x = 2 * g.i(4, 24), z = -g.i(0, 38); return { t: 'tocca', d: 'Tocca il punto X' + x + ' Z' + z, x, z, s: 'Diametro ' + x + (z ? ', ' + -z + ' mm dentro dalla faccia.' : ', sulla faccia.') }; },
      g => { const a = g.i(8, 30), b = g.i(5, 25), c = g.i(5, 20); return num('Quote in catena dalla faccia: ' + a + ', ' + b + ' e ' + c + ' mm. A quale Z finisce il terzo tratto?', -(a + b + c), 'Z', a + ' + ' + b + ' + ' + c + ' = ' + (a + b + c) + ', col meno perché si va verso il mandrino.'); },
      g => { const x = 2 * g.i(8, 40), z = -g.i(0, 30), w = -g.i(3, 25); return num('Sei a X' + x + '. Z' + z + '. e scrivi G01 W' + w + '. A quale Z arrivi?', z + w, 'Z', z + ' ' + w + ' = ' + (z + w) + '. W si somma alla posizione.'); },
      g => { const x = 2 * g.i(8, 40), u = 2 * g.i(1, 6); return num('Sei a X' + x + '. e scrivi G01 U' + u + '. A quale X arrivi?', x + u, 'X', 'U è in diametro: ' + x + ' + ' + u + ' = ' + (x + u) + '.'); },
      g => { const x = 2 * g.i(10, 40), z = g.i(2, 5), a = -g.i(10, 50); return scrivi('Sei a X' + x + '. Z' + z + '. Torna al lavoro: vai in G01 a Z' + a + '. con l\'incrementale W.', ['G01 W' + N(a - z), 'W' + N(a - z)], 'Da Z' + z + ' a Z' + a + ' sono ' + (z - a) + ' mm: W' + N(a - z)); }
    ] },
    { id: 'passate', nome: 'Diametri e passate', sotto: 'Profondità sul raggio, numero di passate', fai: [
      g => { const x = 2 * g.i(15, 45), p = g.sc([1, 1.5, 2, 2.5, 3]); return num('Passi da X' + x + '. a X' + N(x - 2 * p) + ' Quanto è profonda la passata?', p, 'mm', '(' + x + ' − ' + it(x - 2 * p) + ') ÷ 2 = ' + it(p) + ' mm per lato.'); },
      g => { const x = 2 * g.i(15, 45), p = g.sc([1, 1.5, 2, 2.5, 3]); return num('Sei a X' + x + '. Vuoi una passata di ' + it(p) + ' mm per lato. Quale X scrivi?', x - 2 * p, 'X', 'Il diametro scende del doppio: ' + x + ' − ' + it(2 * p) + '.'); },
      g => { const p = g.sc([1.5, 2, 2.5, 3]), n = g.i(3, 6), b = 2 * g.i(10, 25); return num('Da Ø' + it(b + 2 * p * n) + ' a Ø' + b + ' con passate da ' + it(p) + ' mm per lato. Quante passate servono?', n, 'passate', 'Da togliere: ' + it(p * n) + ' mm per lato, divisi ' + it(p) + '.'); },
      g => { const u = g.sc([0.3, 0.4, 0.5, 0.6]); return num('G71 lascia U' + it(u).replace(',', '.') + ' di sovrametallo. Quanto materiale resta per lato alla finitura?', t3(u / 2), 'mm', 'U è sul diametro: per lato è la metà.'); },
      g => { const d = 2 * g.i(15, 40), p = g.i(2, 3); return quiz('Sei a X' + d + '. Quale riga scende di ' + p + ' mm per lato?', 'G01 U-' + 2 * p + '.', ['G01 U-' + p + '.', 'G01 W-' + 2 * p + '.', 'G01 U' + 2 * p + '.'], 'U è incrementale in diametro: ' + p + ' mm per lato sono ' + 2 * p + '.'); }
    ] },
    { id: 'giri', nome: 'Giri e avanzamento', sotto: 'Vc, G96, mm al minuto, tempo', fai: [
      g => { const vc = g.sc([80, 100, 120, 150, 180, 200, 220, 250]), d = g.sc([16, 20, 25, 30, 40, 50, 60, 80]), n = 1000 * vc / Math.PI / d; return num('Vc ' + vc + ' m/min, diametro ' + d + '. Quanti giri?', Math.round(n), 'giri/min', '1000 × ' + vc + ' ÷ (3,14 × ' + d + ') = ' + Math.round(n) + '. Va bene anche arrotondato.', { toll: n * 0.02 }); },
      g => { const n = g.sc([500, 800, 1000, 1200, 1500, 2000]), d = g.sc([20, 25, 30, 40, 50]), v = Math.PI * d * n / 1000; return num('Il mandrino fa ' + n + ' giri e il diametro è ' + d + '. Quanto è la velocità di taglio?', Math.round(v), 'm/min', '3,14 × ' + d + ' × ' + n + ' ÷ 1000 = ' + Math.round(v) + '.', { toll: v * 0.02 }); },
      g => { const n = g.sc([500, 800, 1000, 1200, 1500]), f = g.sc([0.1, 0.15, 0.2, 0.25, 0.3]); return num('F' + f + ' in G99 a ' + n + ' giri. A quanti mm al minuto avanza?', t3(n * f), 'mm/min', it(f) + ' × ' + n + ' = ' + it(n * f) + '.', { toll: 0.5 }); },
      g => { const n = g.sc([400, 500, 800, 1000]), f = g.sc([0.1, 0.2, 0.25]), sec = g.sc([12, 15, 20, 30, 45, 60].filter(q => n * f * q / 60 % 1 < 1e-9 || q === 60)), l = t3(n * f * sec / 60); return num('Passata di ' + it(l) + ' mm con F' + f + ' a ' + n + ' giri. Quanti secondi dura?', sec, 's', it(l) + ' ÷ (' + it(f) + ' × ' + n + ') = ' + it(sec / 60, 2) + ' minuti, cioè ' + sec + ' secondi.', { toll: 1 }); },
      g => { const s = g.sc([150, 180, 200, 220]); return quiz('In G96 S' + s + ' il diametro si dimezza. Che cosa fanno i giri?', 'Raddoppiano', ['Si dimezzano', 'Restano uguali', 'Vanno a ' + s], 'La velocità di taglio resta ' + s + ' m/min: con metà diametro servono giri doppi, fino al limite di G50.'); }
    ] },
    { id: 'profili', nome: 'Smussi, coni e raggi', sotto: 'Punti di partenza e di arrivo', fai: [
      g => { const d = 2 * g.i(10, 30), c = g.sc([1, 1.5, 2, 2.5, 3]); return num('Smusso ' + it(c) + '×45° su Ø' + d + '. Da quale X parte sulla faccia?', d - 2 * c, 'X', d + ' − 2 × ' + it(c) + ' = ' + it(d - 2 * c) + '.'); },
      g => { const d = 2 * g.i(10, 30), c = g.sc([1, 1.5, 2, 3]), z = -g.i(0, 30), z1 = t3(z - c); return scrivi('Sei a X' + N(d - 2 * c) + ' Z' + N(z) + ' Fai lo smusso ' + it(c) + '×45° fino a Ø' + d + ' (F già attiva).', ['G01 X' + N(d) + ' Z' + N(z1), 'X' + N(d) + ' Z' + N(z1)], 'La X arriva al diametro, la Z scende di ' + it(c) + '.'); },
      g => { const d = 2 * g.i(10, 25), r = g.i(1, 5), z = -g.i(10, 30); return num('Raccordo interno R' + r + ' alla fine di Ø' + d + '. A quale X finisce?', d + 2 * r, 'X', 'Allarga di ' + r + ' per lato: ' + d + ' + ' + 2 * r + '.'); },
      g => { const d = 2 * g.i(12, 30), r = g.i(1, 5); return scrivi('Sei a X' + N(d - 2 * r) + ' Z0. Arrotonda lo spigolo esterno R' + r + ' fino a Ø' + d + '.', 'G03 X' + N(d) + ' Z' + N(-r) + ' R' + N(r), 'Spigolo esterno, convesso, verso il mandrino: G03.'); },
      g => { const l = g.sc([10, 15, 20, 25, 30, 40]), k = g.i(2, 8), a = Math.atan(k / l) * 180 / Math.PI, d = 2 * g.i(8, 20); return num('Cono da Ø' + d + ' a Ø' + (d + 2 * k) + ' lungo ' + l + ' mm. Quanti gradi per lato?', t2(a), '°', 'Arcotangente di ' + k + ' ÷ ' + l + ' = ' + it(a, 1) + '°.', { toll: 0.26 }); },
      g => { const est = g.r() < 0.5; return quiz(est ? 'Verso il mandrino, spigolo esterno arrotondato: quale codice?' : 'Verso il mandrino, raccordo nell\'angolo interno: quale codice?', est ? 'G03' : 'G02', est ? ['G02', 'G01', 'G42'] : ['G03', 'G01', 'G41'], est ? 'Convesso: antiorario, G03.' : 'Concavo: orario, G02.'); }
    ] },
    { id: 'filetti', nome: 'Filetti', sotto: 'Altezza, fondo, preforo, G76', fai: (() => {
      const M = [[6, 1], [8, 1.25], [10, 1.5], [12, 1.75], [16, 2], [20, 2.5], [24, 3], [20, 1.5], [30, 2], [30, 3.5]], nm = m => 'M' + m[0] + '×' + it(m[1]);
      return [
        g => { const m = g.sc(M); return num('Che punta usi prima di maschiare ' + nm(m) + '?', t3(m[0] - m[1]), 'mm', 'Diametro − passo: ' + m[0] + ' − ' + it(m[1]) + '. In officina si arrotonda alla punta più vicina.', { toll: 0.101 }); },
        g => { const m = g.sc(M), a = 0.6134 * m[1]; return num('Altezza del filetto della vite ' + nm(m) + '?', t3(a), 'mm', '0,6134 × ' + it(m[1]) + ' = ' + it(a, 3) + '.', { toll: 0.011 }); },
        g => { const m = g.sc(M), a = m[0] - 2 * 0.6134 * m[1]; return num('A quale X arriva l\'ultima passata della vite ' + nm(m) + '?', t3(a), 'X', m[0] + ' − 2 × ' + it(0.6134 * m[1], 3) + ' = ' + it(a, 3) + '.', { toll: 0.03 }); },
        g => { const m = g.sc(M), a = Math.round(613.4 * m[1]); return num('In G76, che numero scrivi dopo P per l\'altezza di ' + nm(m) + '?', a, 'P', '0,6134 × ' + it(m[1]) + ' = ' + it(a / 1000) + ' mm, scritto in micron e senza punto.', { toll: 12 }); },
        g => { const m = g.sc(M); return quiz('Filetto ' + nm(m) + ' con G76: quale F?', 'F' + m[1], ['F' + it(m[1] / 10).replace(',', '.'), 'F' + m[0] + '.', 'F0.2'], 'In filettatura F è il passo.'); },
        g => { const p = g.sc([1, 1.5, 2, 2.5]), n = g.sc([400, 500, 800, 1000]); return num('Filetti passo ' + it(p) + ' a ' + n + ' giri. A quanti mm al minuto corre l\'asse Z?', p * n, 'mm/min', it(p) + ' × ' + n + ' = ' + it(p * n) + '. Per questo serve spazio per accelerare.', { toll: 1 }); }
      ]; })() },
    { id: 'usura', nome: 'Correttori e usura', sotto: 'Quanto scrivere e con quale segno', fai: [
      g => { const v = 2 * g.i(10, 30), e = g.sc([-0.08, -0.06, -0.05, -0.04, -0.03, -0.02, 0.02, 0.03, 0.04, 0.05, 0.06, 0.08]); return num('Volevi Ø' + it(v, 2) + ' e misuri Ø' + it(v + e, 2) + '. Che cosa aggiungi nell\'usura X?', t3(-e), 'X', 'Voluto − misurato: ' + it(v, 2) + ' − ' + it(v + e, 2) + ' = ' + seg(-e) + '.', { toll: 0.0005 }); },
      g => { const v = 2 * g.i(10, 25), e = g.sc([-0.06, -0.04, -0.03, 0.03, 0.04, 0.05]); return num('Foro: volevi Ø' + it(v, 2) + ' e misuri Ø' + it(v + e, 2) + '. Che cosa aggiungi nell\'usura X del bareno?', t3(-e), 'X', 'Stessa regola anche dentro: voluto − misurato = ' + seg(-e) + '. Con X negativo il foro si stringe.', { toll: 0.0005 }); },
      g => { const a = g.sc([-0.02, -0.03, 0.02, 0.04]), e = g.sc([0.02, 0.03, 0.05]); return num('Nell\'usura X c\'è già ' + seg(a) + '. Il pezzo è grande di ' + it(e) + '. Quale valore deve risultare?', t3(a - e), 'X', seg(a) + ' − ' + it(e) + ' = ' + (t3(a - e) ? seg(a - e) : '0') + '. La correzione si somma a quella che c\'è.', { toll: 0.0005 }); },
      g => { const l = g.i(20, 60), e = g.sc([0.05, 0.1, 0.15, -0.05, -0.1]); return num('Lo spallamento doveva essere a ' + l + ' mm dalla faccia, misuri ' + it(l + e, 2) + '. Che cosa aggiungi nell\'usura Z?', e, 'Z', e > 0 ? 'È troppo lontano, cioè troppo verso il mandrino: la Z va spostata in più di ' + it(e) + '.' : 'È troppo vicino alla faccia: la Z va spostata in meno di ' + it(-e) + '.', { toll: 0.0005 }); }
    ] },
    { id: 'misure', nome: 'Strumenti di misura', sotto: 'Leggere calibro e micrometro', fai: [
      g => { const v = t2(g.m(3, 86, 0.05)); return num('Quanto misura il calibro?', v, 'mm', 'Interi ' + Math.floor(v + 1e-9) + ', poi la tacca che coincide: ' + it(v - Math.floor(v + 1e-9), 2) + '.', { cal: v, toll: 0.026 }); },
      g => { const v = t2(g.m(1, 24.5, 0.01)), b = Math.floor(v * 2 + 1e-9) / 2; return num('Quanto misura il micrometro?', v, 'mm', 'Sul cilindro ' + it(b) + ', sul tamburo ' + Math.round((v - b) * 100) + ': totale ' + it(v, 2) + '.', { mic: v, toll: 0.0101 }); },
      g => { const e = g.sc([0.04, 0.06, 0.08, 0.1, 0.12, 0.2]); return num('Il comparatore si sposta in tutto di ' + it(e) + ' in un giro. Di quanto è fuori centro il pezzo?', t3(e / 2), 'mm', 'La metà dello scarto totale.', { toll: 0.0011 }); }
    ] },
    { id: 'tolleranze', nome: 'Tolleranze', sotto: 'Limiti, quota da programmare, pezzo buono', fai: [
      g => { const d = g.i(10, 60), t = g.sc([0.02, 0.05, 0.1]), e = g.sc([-1.6, -0.8, -0.4, 0.4, 0.8, 1.4]) * t, m = t3(d + e), ok = Math.abs(e) <= t; return quiz('Quota Ø' + d + ' ±' + it(t) + '. Misuri ' + it(m) + '. Il pezzo è...', ok ? 'buono' : 'fuori quota', ok ? ['fuori quota', 'da misurare in Z'] : ['buono', 'da misurare in Z'], 'Va bene da ' + it(d - t) + ' a ' + it(d + t) + '.'); },
      g => { const d = g.i(12, 60), a = g.sc([0, -0.01, -0.02, -0.03]), l = g.sc([0.02, 0.04, 0.05, 0.06]), b = t3(a - l); return num('Ø' + d + ' con ' + (a ? seg(a) : '0') + ' / ' + seg(b) + '. Quale X programmi?', t3(d + (a + b) / 2), 'X', 'Il centro fra ' + it(d + a) + ' e ' + it(d + b) + '.', { toll: 0.0011 }); },
      g => { const d = g.sc([12, 16, 20, 25, 30, 40, 50]), f = O.tolleranza(d, g.sc(['H7', 'H8', 'h6', 'h7', 'g6'])), nome = f.sup > 0 ? 'Foro' : 'Albero', sup = Math.round(f.sup), inf = Math.round(f.inf), b = g.r() < 0.5; return num(nome + ' Ø' + d + ' con ' + (sup ? seg(sup) : '0') + ' / ' + (inf ? seg(inf) : '0') + ' micron. Quanto vale il ' + (b ? 'massimo' : 'minimo') + '?', t3(d + (b ? sup : inf) / 1000), 'mm', d + ' ' + ((b ? sup : inf) < 0 ? '−' : '+') + ' ' + it(Math.abs(b ? sup : inf) / 1000, 3) + ' = ' + it(d + (b ? sup : inf) / 1000, 3) + '. Un micron è un millesimo.', { toll: 0.0006 }); },
      g => { const x = g.sc([['H7', 'foro'], ['g6', 'albero'], ['H8', 'foro'], ['h6', 'albero'], ['k6', 'albero'], ['N7', 'foro']]); return quiz('Ø30 ' + x[0] + ': è un foro o un albero?', x[1] === 'foro' ? 'Un foro' : 'Un albero', x[1] === 'foro' ? ['Un albero', 'Una filettatura'] : ['Un foro', 'Una filettatura'], 'Maiuscola foro, minuscola albero.'); }
    ] },
    { id: 'righe', nome: 'Leggere il programma', sotto: 'Che cosa fa questa riga?', fai: [
      g => { const c = g.sc(L.CODICI_G.filter(c => c[0] !== 'G20')), altri = L.CODICI_G.filter(x => x[4] !== c[4] || x[4] === 'Cicli' && x !== c).map(x => x[1]); return quiz('Che cosa fa ' + c[0] + '?', c[1], [g.sc(altri), g.sc(altri), g.sc(altri), g.sc(altri), g.sc(altri)], c[2]); },
      g => { const n = g.i(1, 9); return quiz('T0' + n + '0' + n + ': che cosa vuol dire?', 'Utensile ' + n + ' con correttore ' + n, ['Utensile ' + n + '0' + n, 'Utensile ' + n + ' senza correttore', n + ' utensili'], 'Prime due cifre il posto, ultime due le misure.'); },
      g => { const p = g.i(1, 6) * 500; return quiz('In G75, che cosa vuol dire P' + p + '?', 'Colpi da ' + it(p / 1000) + ' mm', ['Colpi da ' + p + ' mm', 'Pausa di ' + p + ' secondi', 'Riga N' + p], 'Nei cicli G74, G75 e G76 P e Q sono in micron.'); },
      g => { const p = g.i(1, 8) * 10, q = p + 10 * g.i(1, 5); return quiz('G70 P' + p + ' Q' + q + ': che cosa fa?', 'Finisce il profilo fra N' + p + ' e N' + q, ['Sgrossa ' + p + ' passate', 'Fora ' + q + ' mm', 'Si ferma ' + p + ' secondi'], 'P e Q sono la prima e l\'ultima riga del profilo.'); },
      g => { const x = 2 * g.i(12, 40), z = -g.i(10, 40), s = [['G01 X' + x + '. Z' + z + '. F0.2', 'Cono: X e Z insieme in lavoro'], ['G01 Z' + z + '. F0.2', 'Cilindro: solo Z in lavoro'], ['G01 X' + x + '. F0.1', 'Faccia o spallamento: solo X in lavoro'], ['G00 X' + x + '. Z5.', 'Spostamento veloce in aria']], c = g.sc(s); return quiz('Che cosa fa questa riga?', c[1], s.filter(q => q !== c).map(q => q[1]), 'Guarda il codice G e quali assi si muovono.', { cod: c[0] }); }
    ] },
    { id: 'errori', nome: 'Trova l\'errore', sotto: 'Quale riga è pericolosa o sbagliata?', fai: [
      g => { const x = 2 * g.i(12, 30), z = -g.i(10, 40); return quiz('L\'utensile è davanti al pezzo. Quale riga lo rompe?', 'G00 Z' + z + '.', ['G01 Z' + z + '. F0.2', 'G00 X200. Z100.', 'G00 X' + (x + 30) + '.'], 'G00 è il rapido: mai dentro il materiale.', { cod: 'G00 X' + x + '. Z2.   (grezzo Ø' + (x + 4) + ')' }); },
      g => { const x = 2 * g.i(12, 40); return quiz('Quale riga è scritta bene?', 'G00 X' + x + '. Z2.', ['G00 X' + x + ', Z2,', 'G00 ' + x + 'X 2Z', 'G0O X' + x + '. Z2.'], 'Lettera, numero, punto. La O non è uno zero.'); },
      g => { const s = g.sc([180, 200, 220]); return quiz('Che cosa manca prima di G96 S' + s + ' M03?', 'G50 con i giri massimi', ['G28 U0 W0', 'M30', 'G42'], 'Al centro i giri salirebbero senza limite.'); },
      g => { const u = g.sc([0.3, 0.4, 0.5]); return quiz('G71 in un foro: quale seconda riga è giusta?', 'G71 P30 Q40 U-' + u + ' W0.1 F0.15', ['G71 P30 Q40 U' + u + ' W0.1 F0.15', 'G71 P30 Q40 U' + 1000 * u + ' W100 F0.15', 'G71 U-' + u + ' R0.5'], 'Dentro il sovrametallo sta dalla parte dei diametri piccoli: U negativo.'); },
      g => { const p = g.sc([[1.5, 920], [2, 1227], [2.5, 1534]]); return quiz('Filetto passo ' + it(p[0]) + ': quale seconda riga di G76 è giusta?', 'G76 X17. Z-20. P' + p[1] + ' Q300 F' + p[0], ['G76 X17. Z-20. P' + p[1] / 1000 + ' Q0.3 F' + p[0], 'G76 X17. Z-20. P' + p[1] + ' Q300 F0.2', 'G76 X17. Z20. P' + p[1] + ' Q300 F' + p[0]], 'P e Q in micron senza punto, Z negativa, F uguale al passo.'); },
      g => { const x = 2 * g.i(12, 30), r = g.i(4, 8); return quiz('Sei a X' + x + '. Z-20. Quale riga dà allarme?', 'G02 X' + (x + 2 * r) + '. Z-' + (20 + r) + '. R' + (r / 2 >= 2.5 ? 2 : 1) + '.', ['G02 X' + (x + 2 * r) + '. Z-' + (20 + r) + '. R' + r + '.', 'G01 X' + (x + 2 * r) + '. Z-' + (20 + r) + '.', 'G01 Z-' + (20 + r) + '.'], 'Il raggio è troppo piccolo per unire i due punti: ' + r + ' mm per lato e ' + r + ' in Z vogliono almeno un raggio di ' + it(Math.hypot(r, r) / 2, 1) + '.'); },
      g => { const a = g.i(1, 5), b = a + 1; return quiz('Quale chiamata utensile è pericolosa?', 'T0' + a + '0' + b, ['T0' + a + '0' + a, 'T0' + b + '0' + b, 'T0' + (b + 1) + '0' + (b + 1)], 'Utensile ' + a + ' con le misure dell\'utensile ' + b + ': la punta non è dove la macchina crede.'); },
      g => { const x = 2 * g.i(12, 40); return quiz('Quale quota può portare l\'utensile quasi al centro del pezzo?', 'X' + x, ['X' + x + '.', 'X' + x + '.0', 'X' + x + '.00'], 'Senza punto molte macchine leggono millesimi: X' + x + ' diventa ' + it(x / 1000) + ' mm.'); },
      g => { const z = g.i(1, 3); return quiz('Sei a X52. Z' + z + '. e la riga dopo è T0202. Che cosa manca in mezzo?', 'G00 X200. Z100.', ['M30', 'G04 X1.', 'G50 S2500'], 'La torretta gira a ' + z + ' mm dal pezzo: prima ci si allontana.'); },
      g => { const p = g.sc([1.5, 2, 2.5, 3]); return quiz('Stai per filettare passo ' + it(p) + '. Quale riga del mandrino è giusta?', 'G97 S800 M03', ['G96 S120 M03', 'G96 S800 M03', 'M05'], 'Giri fissi: le passate devono cadere tutte nello stesso solco.'); }
    ] }
  ];
  const MAPPA = {}; L.TEMI.forEach(t => { MAPPA[t.id] = t; });
  /** Una scheda del tema (o di un tema a caso) dal numero di partenza: stesso numero, stessa scheda. */
  L.esercizio = function (tema, seme) { const g = dado(L.caso(seme)), t = MAPPA[tema] || g.sc(L.TEMI), k = Math.floor(g.r() * t.fai.length); return Object.assign(t.fai[k](g), { tema: t.id, tipo: k }); };
  const chiave = c => c.d + (c.cal || c.mic || '') + (c.o ? c.o[0] : '');
  /** n schede senza doppioni; tipi diversi di seguito */
  L.serieEsercizi = function (tema, n, seme) { const r = [], viste = new Set(); let u = ''; for (let i = 0; r.length < n && i < n * 40; i++) { const c = L.esercizio(Array.isArray(tema) ? tema[r.length % tema.length] : tema, seme + i * 7919), k = c.tema + c.tipo; if (viste.has(chiave(c)) || k === u && i < n * 30) continue; viste.add(chiave(c)); u = k; r.push(c); } return r; };

  /* ---------- esame ---------- */
  L.ESAME = { domande: 30, minuti: 30, soglia: 24 };
  /** 15 domande dal corso, 15 dalla palestra (tutti i temi) */
  L.esame = function (seme) {
    const r = L.caso(seme), corso = []; L.LEZIONI.forEach(l => l.c.forEach(c => { if (c.t === 'quiz') corso.push(Object.assign({ lez: l.id }, c)); })); for (let i = corso.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [corso[i], corso[j]] = [corso[j], corso[i]]; }
    const viste = {}, a = []; for (const c of corso) { if (a.length >= 15) break; if (viste[c.lez]) continue; viste[c.lez] = 1; a.push(c); }
    const b = L.serieEsercizi(L.TEMI.map(t => t.id), 15, seme + 11), tutte = []; for (let i = 0; i < 15; i++) tutte.push(a[i], b[i]); return tutte;
  };
  if (nodo) module.exports = L;
})(typeof window !== 'undefined' ? window : globalThis);
