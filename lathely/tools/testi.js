// Lathely - elenco dei testi italiani del codice, con {} al posto delle parti variabili.
// node --expose-internals tools/testi.js  (scrive tools/testi.json, da cui si controllano le traduzioni)
'use strict';
const acorn=require('internal/deps/acorn/acorn/dist/acorn'),fs=require('fs'),dir=require('path').join(__dirname,'../app/js/');
const FILE=['app','s_domanda','s_impara','s_palestra','s_editor','s_extra','s_macchina','s_disegna','s_strumenti','scena','motore','pezzo','tela','sfide','cicli','palestra','dati','corsi','figure'];
const out=new Map();
const ital=s=>/\p{L}{2,}/u.test(s)&&!/^#?[a-z0-9_\-/.]+$/.test(s)&&!/^[MLHVCQAZ][\d .-]/.test(s);
function alt(n){ // elenco di alternative, ciascuna stringa con {}
 if(n.type==='Literal')return[typeof n.value==='string'?n.value:typeof n.value==='number'?String(n.value):'{}'];
 if(n.type==='TemplateLiteral')return[n.quasis.map(q=>q.value.cooked).join('{}')];
 if(n.type==='BinaryExpression'&&n.operator==='+'&&!strs(n))return['{}'];
 if(n.type==='BinaryExpression'&&n.operator==='+'){const a=alt(n.left),b=alt(n.right),r=[];for(const x of a)for(const y of b)r.push(x+y);return r.length>12?[a[0]+'{}']:r}
 if(n.type==='ConditionalExpression'){const s=[n.consequent,n.alternate].map(alt);const l=s.flat();return l.some(x=>x!=='{}'&&/\p{L}{2,}/u.test(x))||l.every(x=>x!=='{}')?l:['{}']}
 if(n.type==='LogicalExpression')return ['{}'];
 return['{}']}
const strs=n=>n.type==='BinaryExpression'&&n.operator==='+'?strs(n.left)||strs(n.right):n.type==='Literal'?typeof n.value==='string':n.type==='TemplateLiteral'||n.type==='ConditionalExpression'&&(strs(n.consequent)||strs(n.alternate));
function va(n,f,dentro){if(!n||typeof n.type!=='string')return;
 if(n.type==='Literal'&&typeof n.value==='string'){metti(n.value,f)}
 else if(n.type==='TemplateLiteral'||n.type==='BinaryExpression'&&n.operator==='+'&&strs(n)){for(const a of alt(n))metti(a,f);const giu=m=>{if(m.type==='BinaryExpression'&&m.operator==='+'){giu(m.left);giu(m.right)}else if(m.type==='Literal'){}else if(m.type==='ConditionalExpression'){va(m.test,f);giu(m.consequent);giu(m.alternate);for(const q of [m.consequent,m.alternate])if(q.type==='Literal'&&typeof q.value==='string')metti(q.value,f,1)}else va(m,f)};giu(n);return}
 for(const k in n){if(k==='type')continue;const v=n[k];if(Array.isArray(v))v.forEach(x=>x&&va(x,f));else if(v&&typeof v.type==='string'){if(k==='key'||n.type==='MemberExpression'&&k==='property'&&!n.computed)continue;if(n.type==='CallExpression'&&k==='callee'){va(v,f);continue}va(v,f)}}}
const NO=/^(use strict|Escape|Enter|NFD|viewBox|Lathely|LATHELY|Codice|EDIT|MEM|MDI|JOG|HANDLE|REF|POS|PROG|OFFSET|HOLD|START|ALM|EMG|CYCLE|FEED|RESET|refX|refZ|OPEN|WHILE.*|GOTO \{\}|THEN|ArrowUp|M\{\}×\{\})$/;
const parole=s=>(s.replace(/\{\d?\}/g,' ').replace(/<[^>]+>/g,' ').replace(/\b(CYCLE START|FEED HOLD|WHILE|GOTO|END|DO|THEN|IF|EQ|GT|LT|GE|LE|NE|MDI|MEM|HSS|CM\d|mm|ISO)\b/g,' ').replace(/#?(?<!\p{L})[A-Z],?[-+]?\d*\.?\d*(?![\p{L}\d])\.?/gu,' ').match(/\p{L}{2,}/gu)||[]);
function metti(s,f){
  if(/\\n|\n/.test(s))return; if(/^(<|[^<]*="|\{\}<)/.test(s)||/<\/?(svg|path|div|rect|span|i|button|text|g|small|line|circle|linearG|defs|stop|pattern)\b/.test(s)){for(const m of s.matchAll(/>([^<>]+)</g))metti(m[1],f);return}
  s=s.trim(); if(!s||NO.test(s)||/^[MLHVCQAZ][\d. -]+[\d.]/.test(s)&&!/[a-z]{3}/.test(s)||/px |px"|rgba?\(|^\(prefers|^--|^\.|^#|:\{\}|[a-z]\{\}?\(|\{\}deg|^[a-z]+-\{\}/.test(s))return;
  if(!/^(mm|giri|kg)\//.test(s)&&/^[a-z][a-z0-9]*([.\/][\w{}-]+)+$/.test(s)||/^(&\w+;|http.*|aria-.*|data-\w+|\{\}\.nc|_vista.*|\[data.*|ico \{\}|scheda t-.*|stato-prog \w+|v-\w+( v-\w+)?|t-\w+|modo\{\}|lathely-.*|XZUW|ATAN|MOD|AND|js6|JS7|[A-Z]{4} \d+T?\d+)$/.test(s))return; const p=parole(s); if(!p.length)return; if(/^[a-z]+([A-Z][a-z0-9]*)*$/.test(s)&&/^(app|tela|scena|motore|pezzo|s_|figure)/.test(f)&&!TIENI.has(s))return; if(/^(\S+ )*(f-|k-|q |q$)/.test(s))return;
  if(!out.has(s))out.set(s,f)}
const TIENI=new Set(['da','a','domande','minuti','lezioni','sfide','nuovo','fatto','adesso','superato','commento','gola','foro','manca']);
for(const f of FILE){const t=fs.readFileSync(dir+f+'.js','utf8');va(acorn.parse(t,{ecmaVersion:2022,sourceType:'script'}),f)}
fs.writeFileSync(require('path').join(__dirname,'testi.json'),JSON.stringify([...out.keys()],null,0).replace(/","/g,'",\n"'));
if(process.argv[2])for(const[k,f]of out)console.log(f+'\t'+k);
let n=0;for(const k of out.keys())n+=k.length;console.error(out.size+' testi, '+n+' lettere');
