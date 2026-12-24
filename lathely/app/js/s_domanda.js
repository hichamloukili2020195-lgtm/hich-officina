// Lathely - le domande: scelta, numero, riga da scrivere, ordine, punto da toccare. Le usano lezioni, palestra ed esame.
(function (radice) {
  'use strict';
  const L = radice.L, h = L.h;
  L.mescola = (a, seme) => { const r = L.caso(seme || Date.now()), b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  L.figuraDi = c => { const f = c.cal !== undefined ? L.figCalibro(c.cal) : c.mic !== undefined ? L.figMicro(c.mic) : c.pezzo ? L.disegno(c.pezzo) : c.fig ? L.FIGURE[c.fig] : ''; return f ? h('div.figura', { html: f }) : null; };
  L.numeroGiusto = (v, c) => Math.abs(v - c.sol) <= (c.toll === undefined ? Math.max(1e-6, Math.abs(c.sol) * 1e-6) : c.toll) + 1e-9;

  // amb: {corpo, piede, seme, muto (esame: niente soluzione), risposto(ok), dopo()}
  L.domanda = function (c, amb) {
    const { corpo, piede } = amb, seme = amb.seme || 1, avanti = (t, su) => piede.replaceChildren(L.tasto(t, su, { c: 'grande' })), attesa = t => piede.replaceChildren(h('span.nota', t));
    let dato = false;
    function esito(ok, giusta) {
      if (dato) return; dato = true; amb.risposto(ok); if (amb.muto) { amb.dopo(); return; }
      L.suono(ok ? 'giusto' : 'errore'); const e = h('div.esito' + (ok ? '.ok' : '.ko'), h('b', ok ? 'Giusto' : 'Non ancora'), giusta && !ok ? h('code', giusta) : null, h('p', c.s)); corpo.append(e); avanti('Avanti', amb.dopo); e.scrollIntoView({ block: 'end', behavior: 'smooth' });
    }
    if (c.t === 'quiz') {
      const op = L.mescola(c.o, seme); corpo.append(...[L.figuraDi(c), h('h2', c.d), c.cod ? h('pre.codice', { html: c.cod.split('\n').map(L.colora).join('\n') }) : null].filter(Boolean)); const bt = op.map(o => h('button.opz', { type: 'button', onclick: e => scegli(o, e.currentTarget) }, o)); corpo.append(h('div.opzioni', bt)); attesa('Scegli una risposta');
      const scegli = (o, b) => { if (amb.muto) { L.suono('tocco'); bt.forEach(x => x.setAttribute('aria-pressed', String(x === b))); avanti('Conferma', () => esito(o === c.o[0])); return; } const ok = o === c.o[0]; bt.forEach((x, i) => { x.disabled = true; if (op[i] === c.o[0]) x.classList.add('ok'); }); if (!ok) b.classList.add('ko'); esito(ok); };
    } else if (c.t === 'numero') {
      const controlla = () => { const v = L.num(i.value.replace(/^[a-z]+/i, '')); if (isNaN(v)) { L.avviso('Scrivi un numero'); return; } i.readOnly = true; if (!amb.muto) campo.classList.add(L.numeroGiusto(v, c) ? 'ok' : 'ko'); esito(L.numeroGiusto(v, c), (c.u && /^[A-Z]$/.test(c.u) ? c.u : '') + L.it(c.sol) + (c.u && !/^[A-Z]$/.test(c.u) ? ' ' + c.u : '')); };
      // tastierino proprio: sul telefono quello di sistema spesso non ha il meno
      const i = h('input', { type: 'text', inputmode: 'none', 'aria-label': 'Risposta', autocomplete: 'off', onkeydown: e => { if (e.key === 'Enter' && !dato) controlla(); } }), lett = c.u && /^[A-Z]$/.test(c.u), campo = h('div.risposta', lett && h('b', c.u), i, c.u && !lett && h('em', c.u)); const dec = L.virgola ? ',' : '.', batti = k => { if (i.readOnly) return; L.suono('tocco'); if (k === '⌫') i.value = i.value.slice(0, -1); else if (k === '−') i.value = i.value.startsWith('-') ? i.value.slice(1) : '-' + i.value; else if (k === dec) { if (!/[.,]/.test(i.value)) i.value = (/\d/.test(i.value) ? i.value : i.value + '0') + dec; } else if (i.value.length < 10) i.value += k; };
      const tast = h('div.tastierino', ['7', '8', '9', '⌫', '4', '5', '6', '−', '1', '2', '3', dec, '0'].map(k => h('button.tk' + (/\d/.test(k) ? '.nu' : '.fz'), { type: 'button', 'aria-label': { '⌫': 'Cancella', '−': 'Meno', [dec]: 'Virgola' }[k] || k, onpointerdown: e => { e.preventDefault(); batti(k); }, onclick: e => { if (!e.detail) batti(k); } }, L.segno(k)))); corpo.append(...[L.figuraDi(c), h('h2', c.d), c.cod ? h('pre.codice', { html: c.cod.split('\n').map(L.colora).join('\n') }) : null, campo, tast].filter(Boolean)); avanti(amb.muto ? 'Conferma' : 'Controlla', controlla);
    } else if (c.t === 'scrivi') { const ed = L.Editor({ codice: '', righe: 1 }); corpo.append(...[L.figuraDi(c), h('h2', c.d), ed.el].filter(Boolean)); avanti(amb.muto ? 'Conferma' : 'Controlla', () => { const v = ed.valore().trim(); if (!v || dato) return; ed.blocca(); esito(L.rigaUguale(v, c.sol), c.sol[0]); }); }
    else if (c.t === 'ordina') {
      const resta = L.mescola(c.r, seme), presi = [], su = h('div.ordine'), giu = h('div.banco'); if (resta.every((x, i) => x === c.r[i])) resta.reverse();
      const dis = () => { su.replaceChildren(...presi.map((r, i) => h('button.pezzo', { type: 'button', onclick: () => { presi.splice(i, 1); resta.push(r); dis(); } }, h('i', String(i + 1)), r)), ...(presi.length < c.r.length ? [h('div.vuoto', presi.length ? 'Poi?' : 'Tocca la prima')] : [])); giu.replaceChildren(...resta.map((r, i) => h('button.pezzo', { type: 'button', onclick: () => { resta.splice(i, 1); presi.push(r); L.suono('tocco'); dis(); } }, r))); if (!resta.length) avanti(amb.muto ? 'Conferma' : 'Controlla', () => { const ok = presi.every((r, i) => r === c.r[i]); su.querySelectorAll('.pezzo').forEach((b, i) => { b.disabled = true; if (!amb.muto) b.classList.add(presi[i] === c.r[i] ? 'ok' : 'ko'); }); esito(ok, ok ? '' : c.r.join('  →  ')); }); else attesa('Toccale nell\'ordine giusto'); }; corpo.append(h('h2', c.d), su, giu); dis();
    } else if (c.t === 'tocca') {
      const cv = h('canvas.tocca', { 'aria-label': 'Piano X Z da toccare' }); let scelto = null, chiuso = false; const mat = L.nuovoMateriale({ d: 50, sovr: 0, sporg: 45 }), val = h('div.lettura', 'Tocca il disegno');
      const tela = L.Tela(cv, { tocca: p => { if (chiuso) return; scelto = { x: Math.round(2 * Math.max(0, p.r) / 2) * 2, z: Math.round(p.z) }; val.textContent = 'X' + scelto.x + '.  Z' + scelto.z + '.'; dis(); avanti(amb.muto ? 'Conferma' : 'Controlla', controlla); } });
      const dis = () => tela.disegna({ mat, lun: 45, vista: { z0: -52, z1: 14, r: 34, basso: 8 }, dopo: x => { x.font = '600 11px "Codice",monospace'; x.textAlign = 'center'; x.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--inch2'); for (let z = -40; z <= 10; z += 10) x.fillText('Z' + z, tela.X(z), tela.Y(31)); for (let d = 10; d <= 50; d += 10) x.fillText('X' + d, tela.X(9), tela.Y(d / 2) + 4); const seg = (p, c0) => { x.strokeStyle = c0; x.lineWidth = 2; x.beginPath(); x.arc(tela.X(p.z), tela.Y(p.x / 2), 8, 0, 7); x.moveTo(tela.X(p.z) - 13, tela.Y(p.x / 2)); x.lineTo(tela.X(p.z) + 13, tela.Y(p.x / 2)); x.moveTo(tela.X(p.z), tela.Y(p.x / 2) - 13); x.lineTo(tela.X(p.z), tela.Y(p.x / 2) + 13); x.stroke(); }; if (scelto) seg(scelto, '#ff6a2b'); if (chiuso && !amb.muto) seg(c, '#1fae74'); } });
      const controlla = () => { if (chiuso) return; chiuso = true; dis(); esito(Math.abs(scelto.x - c.x) <= 4 && Math.abs(scelto.z - c.z) <= 2, 'X' + c.x + '. Z' + c.z + '.'); };
      corpo.append(h('h2', c.d), cv, val); attesa('Tocca il punto, poi conferma'); requestAnimationFrame(dis);
    } else return false;
    return true;
  };
})(window);
