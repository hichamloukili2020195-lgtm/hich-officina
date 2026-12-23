// File DXF a caso: disegno scritto e riletto uguale (forme, archi, limiti), file rovinati letti senza errori ne NaN. node prove/dxf.js [quanti] [seme]
'use strict';
const O = require('../programmi.js');
['profilo','iso','spiega','materiale','post','ciclo','filetti','cad','lavoro','dxf'].forEach(f=>require('../' + f + '.js'));
let s=(Number(process.argv[3]) || 1)*7919;const c=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},tra=(a,b)=>Math.round((a+c()*(b-a))*100)/100,uno=l=>l[Math.floor(c()*l.length)];
const G=new Map(),segna=(k,d)=>{const g=G.get(k)||[0,d];g[0]++;G.set(k,g)};const finito=e=>!/NaN|Infinity|null/.test(JSON.stringify(e,(k,v)=>typeof v==='number'&&!isFinite(v)?'NaN':v===null&&k!=='tratto'?'null':v));
let n=0;const quanti = Number(process.argv[2]) || 20000;
while (n < quanti) { n++;const E=[];for(let i=0,q=1+Math.floor(c()*5);i<q;i++){const ox=i*200,t=uno(['cerchio','rett','rettR','poli','poliArco'  ,'aperto','punto']);
 if(t==='cerchio')E.push({tipo:'cerchio',cx:ox+tra(0,50),cy:tra(0,50),r:tra(1,30),lav:[]});if(t==='punto')E.push({tipo:'punto',x:ox,y:tra(0,9),lav:[]});
 if(t==='rett'||t==='rettR')E.push({tipo:'rett',x0:ox,y0:0,x1:ox+tra(30,90),y1:tra(30,90),r:t==='rettR'?tra(1,10):0,lav:[]});
 if(/poli|aperto/.test(t)){const k=3+Math.floor(c()*4),P=[];for(let j=0;j<k;j++){const a=j/k*6.283,r=tra(20,60),p={x:Math.round((ox+r*Math.cos(a))*100)/100,y:Math.round(r*Math.sin(a)*100)/100};P.push(p)}
  if(t==='poliArco')P.forEach((p,j)=>{const b=P[(j+k-1)%k],d=Math.hypot(p.x-b.x,p.y-b.y);if(c()<.5){p.tratto=uno(['cw','ccw']);p.r=Math.round(d*(0.6+c())*1000)/1000*(c()<.2?-1:1)}});E.push({tipo:'poli',chiuso:t!=='aperto',punti:P,lav:[]})}}
 let D;try{D=O.scriviDXF(E)}catch(e){segna('scrivi '+e.message,JSON.stringify(E));continue}
 let L;try{L=O.leggiDXF(D)}catch(e){segna('leggi '+e.message,JSON.stringify(E));continue}
 const lim=E=>{let X=[];E.forEach(e=>{if(e.tipo==='cerchio')X.push([e.cx-e.r,e.cy-e.r],[e.cx+e.r,e.cy+e.r]);else if(e.tipo==='rett')X.push([e.x0,e.y0],[e.x1,e.y1]);else if(e.punti){const g=O.profiloCAD?O.profiloCAD(e):null;e.punti.forEach(p=>X.push([p.x,p.y]))}else X.push([e.x,e.y])});const f=(m,i)=>X.reduce((q,v)=>Math[m](q,v[i]),m==='min'?1e9:-1e9);return[f('min',0),f('min',1),f('max',0),f('max',1)].map(x=>Math.round(x*20)/20).join()};
 if(L.errore)segna('errore '+L.errore,JSON.stringify(E));else{if(!finito(L.entita))segna('NaN andata e ritorno',JSON.stringify(E));if(L.entita.length!==E.length)segna('entita '+E.map(e=>e.tipo).join()+' -> '+L.entita.map(e=>e.tipo).join(),JSON.stringify(E));else if(lim(L.entita)!==lim(E)&&!E.some(e=>e.tipo==='asola'))segna('limiti diversi',lim(E)+' '+lim(L.entita)+JSON.stringify(E));
  // archi uguali: stesso raggio e verso per punto
  L.entita.forEach((e,i)=>{const o=E[i];if(o&&o.tipo==='poli'&&e.tipo==='poli'&&o.punti.length===e.punti.length)o.punti.forEach((p,j)=>{const q=e.punti[j];if((p.tratto||'')!==(q.tratto||'')||p.tratto&&Math.abs(p.r-q.r)>0.02)segna('arco diverso',JSON.stringify([p,q,o]))})})}
 // rovinato
 const r=D.split('\r\n');for(let i=0;i<1+c()*6;i++){const k=Math.floor(c()*r.length);uno([()=>r.splice(k,1),()=>r[k]=uno(['abc','','1e400','-','0','99999999999','LWPOLYLINE','ARC','VERTEX']),()=>r.splice(k,Math.floor(c()*12)),()=>r.splice(k,0,r[k]),()=>r.length=k])()}
 const t0=Date.now();try{const x=O.leggiDXF(r.join('\n'));if(!x.errore&&!finito(x.entita))segna('NaN rovinato',r.join('|').slice(0,1500))}catch(e){segna('rovinato '+e.message,r.join('|').slice(0,900))}if(Date.now()-t0>800)segna('lento',n)}
for (const [k, v] of G) console.log('GUASTO x' + v[0], k.slice(0, 200), '\n   ', String(v[1]).slice(0, 500));
console.log((G.size ? 'FALLITA' : 'OK') + ' dxf, ' + n + ' disegni'); if (G.size) process.exitCode = 1;
