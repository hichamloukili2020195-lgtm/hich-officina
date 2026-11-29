// Sorgente dell'editor dei programmi (si impacchetta in editor.min.js con: node tools/editor.js).
// Espone window.EditorCodice.crea(opz): editor con colori ISO, numeri di riga, riga attiva, annulla/ripeti,
// completamento dei codici G e M e segnalazioni del controllo sulle righe. Niente di specifico dei controlli.
import { EditorState } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter, drawSelection } from '@codemirror/view';
import { history, historyKeymap, defaultKeymap, undo, redo, undoDepth, redoDepth } from '@codemirror/commands';
import { StreamLanguage, HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { autocompletion, completionKeymap } from '@codemirror/autocomplete';
import { linter, lintGutter, forceLinting } from '@codemirror/lint';
import { tags as t } from '@lezer/highlight';

// ----- colori: le parole di un programma ISO -----
const PAROLE = /^(IF|THEN|GOTO|WHILE|DO|END|EQ|NE|GT|LT|GE|LE|AND|OR|XOR|MOD|SIN|COS|TAN|ATAN|SQRT|ABS|ROUND|FIX|FUP)\b/i;
const iso = StreamLanguage.define({
  name: 'iso',
  startState: () => ({ commento: false }),
  token(s, st) {
    if (st.commento) { if (s.skipTo(')')) { s.next(); st.commento = false; } else s.skipToEnd(); return 'comment'; }
    if (s.eatSpace()) return null;
    if (s.eat('(')) { st.commento = true; if (s.skipTo(')')) { s.next(); st.commento = false; } else s.skipToEnd(); return 'comment'; }
    if (s.eat(';')) { s.skipToEnd(); return 'comment'; }
    if (s.match(/^%/)) return 'meta';
    if (s.match(PAROLE)) return 'keyword';
    if (s.match(/^#\d+/)) return 'variableName';
    if (s.match(/^[Gg]\s*\d+(\.\d)?/)) return 'tagName';
    if (s.match(/^[Mm]\s*\d+/)) return 'atom';
    if (s.match(/^[Tt]\s*\d+/)) return 'typeName';
    if (s.match(/^[NnOo]\s*\d+/)) return 'labelName';
    if (s.match(/^[A-Za-z]\s*[-+]?(\d+\.?\d*|\.\d+)/)) return 'number';
    s.next();
    return null;
  },
  copyState: st => ({ commento: st.commento })
});
const colori = HighlightStyle.define([
  { tag: t.tagName, color: 'var(--cod-g)', fontWeight: '600' },
  { tag: t.atom, color: 'var(--cod-m)', fontWeight: '600' },
  { tag: t.comment, color: 'var(--cod-com)', fontStyle: 'italic' },
  { tag: t.typeName, color: 'var(--cod-t)', fontWeight: '600' },
  { tag: t.labelName, color: 'var(--cod-num)' },
  { tag: t.number, color: 'var(--testo)' },
  { tag: t.variableName, color: 'var(--cod-t)' },
  { tag: t.keyword, color: 'var(--accento2)', fontWeight: '600' },
  { tag: t.meta, color: 'var(--tenue)' }
]);
const aspetto = EditorView.theme({
  '&': { backgroundColor: 'var(--campo)', color: 'var(--testo)', border: '1px solid var(--bordo)', borderRadius: '12px', fontSize: '14.5px' },
  '&.cm-focused': { outline: 'none', borderColor: 'var(--accento2)', boxShadow: '0 0 0 3px color-mix(in srgb, var(--accento2) 28%, transparent)' },
  '.cm-scroller': { fontFamily: 'var(--mono)', lineHeight: '1.55', minHeight: 'var(--ed-alto, 220px)', maxHeight: '62vh', overflow: 'auto', borderRadius: '12px' },
  '.cm-content': { caretColor: 'var(--accento2)', padding: '8px 0' },
  '.cm-cursor': { borderLeftColor: 'var(--accento2)', borderLeftWidth: '2px' },
  '.cm-gutters': { backgroundColor: 'var(--riga)', color: 'var(--tenue)', border: '0', borderRight: '1px solid var(--bordo)', borderRadius: '12px 0 0 12px' },
  '.cm-activeLine': { backgroundColor: 'color-mix(in srgb, var(--accento) 10%, transparent)' },
  '.cm-activeLineGutter': { backgroundColor: 'color-mix(in srgb, var(--accento) 18%, transparent)', color: 'var(--testo)' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection': { backgroundColor: 'color-mix(in srgb, var(--accento2) 35%, transparent) !important' },
  '.cm-tooltip': { backgroundColor: 'var(--pannello)', color: 'var(--testo)', border: '1px solid var(--bordo)', borderRadius: '10px', boxShadow: 'var(--ombra)' },
  '.cm-tooltip.cm-tooltip-autocomplete > ul': { fontFamily: 'var(--font)', maxHeight: '14em', maxWidth: 'min(420px, 92vw)' },
  '.cm-tooltip.cm-tooltip-autocomplete > ul > li': { padding: '6px 10px !important', minHeight: '38px', display: 'flex', alignItems: 'center', gap: '8px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  '@media (max-width: 560px)': { '.cm-completionInfo': { display: 'none' } },
  '.cm-tooltip-autocomplete > ul > li[aria-selected]': { backgroundColor: 'var(--accento)', color: 'var(--su-accento)' },
  '.cm-completionLabel': { fontFamily: 'var(--mono)', fontWeight: '700' },
  '.cm-completionDetail': { fontStyle: 'normal', opacity: '.85', marginLeft: '0 !important', fontFamily: 'var(--font)', overflow: 'hidden', textOverflow: 'ellipsis' },
  '.cm-completionInfo': { maxWidth: 'min(320px, 80vw)', padding: '8px 10px', fontSize: '13px', lineHeight: '1.4' },
  '.cm-diagnostic': { padding: '6px 10px', fontSize: '13px' },
  '.cm-diagnostic-error': { borderLeft: '4px solid var(--errore)' },
  '.cm-diagnostic-warning': { borderLeft: '4px solid var(--avviso)' },
  '.cm-lintRange-error': { backgroundImage: 'none', textDecoration: 'underline wavy var(--errore)', textUnderlineOffset: '3px' },
  '.cm-lintRange-warning': { backgroundImage: 'none', textDecoration: 'underline wavy var(--avviso)', textUnderlineOffset: '3px' },
  '.cm-lint-marker': { width: '0.9em', height: '0.9em' }
});

/**
 * opz: {parent, testo, cambio(testo), codici(prefisso) -> [{label, detail, info}], controlla(testo) -> [{riga, livello, testo}], etichetta}
 * Ritorna {view, get valore, set valore, annulla(), ripeti(), puoAnnulla(), puoRipetere(), fuoco(), distruggi()}.
 */
function crea(opz) {
  const est = [
    lineNumbers(), highlightActiveLineGutter(), highlightActiveLine(), drawSelection(), history(),
    iso, syntaxHighlighting(colori), aspetto, EditorView.lineWrapping,
    keymap.of([...defaultKeymap, ...historyKeymap, ...completionKeymap]),
    EditorView.contentAttributes.of({ 'aria-label': opz.etichetta || 'Programma', autocapitalize: 'characters', autocorrect: 'off', spellcheck: 'false', autocomplete: 'off' }),
    EditorView.updateListener.of(u => { if (u.docChanged && opz.cambio) opz.cambio(u.state.doc.toString()); })
  ];
  if (opz.codici) est.push(autocompletion({
    activateOnTyping: true, icons: false,
    override: [ctx => {
      const w = ctx.matchBefore(/[GgMm]\d{0,3}(\.\d?)?$/);
      if (!w) return null;
      // la lettera deve iniziare una parola (non dentro un commento o un numero)
      const prima = ctx.state.sliceDoc(Math.max(0, w.from - 1), w.from);
      if (prima && /[A-Za-z0-9.#]/.test(prima)) return null;
      const riga = ctx.state.doc.lineAt(ctx.pos), dentro = riga.text.slice(0, ctx.pos - riga.from);
      if ((dentro.match(/\(/g) || []).length > (dentro.match(/\)/g) || []).length || dentro.includes(';')) return null;
      if (w.from === w.to && !ctx.explicit) return null;
      const L = opz.codici(w.text.toUpperCase());
      return L.length ? { from: w.from, options: L.map(c => ({ label: c.label, detail: c.detail, info: c.info, apply: c.label })), validFor: /^[GgMm]\d{0,3}(\.\d?)?$/ } : null;
    }]
  }));
  if (opz.controlla) est.push(lintGutter(), linter(view => {
    const doc = view.state.doc;
    let L = [];
    try { L = opz.controlla(doc.toString()) || []; } catch (e) { return []; }
    return L.filter(x => x.riga >= 0 && x.riga < doc.lines).map(x => {
      const r = doc.line(x.riga + 1), inizio = r.from + (r.text.length - r.text.trimStart().length);
      return { from: inizio, to: Math.max(inizio, r.to), severity: x.livello === 'errore' ? 'error' : 'warning', message: x.testo };
    });
  }, { delay: 600 }));
  const view = new EditorView({ state: EditorState.create({ doc: opz.testo || '', extensions: est }), parent: opz.parent });
  return {
    view,
    get valore() { return view.state.doc.toString(); },
    set valore(v) { v = String(v == null ? '' : v); if (v !== view.state.doc.toString()) view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: v } }); },
    annulla: () => undo(view), ripeti: () => redo(view),
    puoAnnulla: () => undoDepth(view.state) > 0, puoRipetere: () => redoDepth(view.state) > 0,
    controllaOra: () => forceLinting(view),
    fuoco: () => view.focus(),
    distruggi: () => view.destroy()
  };
}

window.EditorCodice = { crea };
