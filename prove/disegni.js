// Disegni del CAD fresa a caso (tasche libere, isole, contorni dentro e fuori): programma simulato e confrontato col disegno.
// node prove/disegni.js [quanti] [seme]
'use strict';
const O = require('../programmi.js');
const { confronta } = require('./ritraduci.js');
['profilo','iso','spiega','materiale','post','ciclo','filetti','cad','lavoro'].forEach(f=>require('../' + f + '.js'));
let seme=(Number(process.argv[3])||1)*7919;const caso=()=>{seme|=0;seme=seme+0x6D2B79F5|0;let t=Math.imul(seme^seme>>>15,1|seme);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const tra=(a,b)=>Math.round(a+caso()*(b-a)),uno=l=>l[Math.floor(caso()*l.length)],si=p=>caso()<p;const mt=O.MATERIALI.find(m=>m.n=='C40');
const G=new Map();const segna=(k,d,L)=>{const g=G.get(k)||{n:0,es:[]};g.n++;g.es.push([d,L]);G.set(k,g)};let ok=0;const rif=new Map();
function stella(cx,cy,r0,r1,n,rac){const P=[],a0=caso()*6.28;for(let k=0;k<n;k++){const a=a0+(k+(caso()-.5)*.4)*2*Math.PI/n,r=tra(r0,r1);P.push({x:Math.round(cx+r*Math.cos(a)),y:Math.round(cy+r*Math.sin(a)),raccordo:rac})}if(si(.5))P.reverse();return P}
const N=Number(process.argv[2])||100;
for(let i=0;i<N;i++){seme=((Number(process.argv[3])||1)*100003+i*7919)|0;const tipo=uno(['tasca','tasca','isola','esterno','interno','rettIsola']);const d=uno([6,8,10]),prof=tra(2,14),lz=20;const E=[];let id=1;
 const rac=d/2+uno([0,0.5,2]);
 if(tipo==='tasca')E.push({id:id++,tipo:'poli',chiuso:true,punti:stella(0,0,20,40,tra(4,7),rac),lav:[{op:'tasca',prof,d}]});
 if(tipo==='isola'){E.push({id:id++,tipo:'poli',chiuso:true,punti:stella(0,0,36,46,tra(4,7),rac),lav:[{op:'tasca',prof,d}]});E.push(si(.5)?{id:id++,tipo:'cerchio',cx:tra(-4,4),cy:tra(-4,4),r:tra(4,9),lav:[{op:'isola'}]}:{id:id++,tipo:'poli',chiuso:true,punti:stella(0,0,6,11,4,1),lav:[{op:'isola'}]})}
 if(tipo==='rettIsola'){E.push({id:id++,tipo:'rett',x0:-45,y0:-35,x1:45,y1:35,r:rac,lav:[{op:'tasca',prof,d}]});E.push({id:id++,tipo:'cerchio',cx:-18,cy:0,r:tra(4,9),lav:[{op:'isola'}]});E.push({id:id++,tipo:'cerchio',cx:18,cy:0,r:tra(4,9),lav:[{op:'isola'}]})}
 if(tipo==='esterno'||tipo==='interno')E.push({id:id++,tipo:'poli',chiuso:true,punti:stella(0,0,22,40,tra(4,7),tipo==='interno'?rac:uno([0,3])),lav:[{op:'contorno',lato:tipo,prof,d}]});
 E.forEach(e=>{if(e.punti)e.punti.forEach(p=>{p.x+=52;p.y+=52});if(e.cx!==undefined){e.cx+=52;e.cy+=52}if(e.x0!==undefined){e.x0+=52;e.x1+=52;e.y0+=52;e.y1+=52}});
 const P=O.pianificaCAD({fz:lz,entita:E},{mat:mt,tab:[],nmax:12000});const L=JSON.stringify(E);
 if(P.errore){rif.set(P.errore,(rif.get(P.errore)||0)+1);continue}
 const r=O.gcodeSequenza(P.fasi.map(f=>({op:f.op,c:f.c,titolo:f.titolo,tipoUt:f.tipoUt})),{num:1,nome:'P'});if(r.errore){segna(tipo+' errore '+r.errore.replace(/\d+/g,'#'),r.errore,L);continue}
 confronta(r.righe,'fresa').forEach(d=>segna(tipo+' linguaggio '+d.slice(0,40),d.slice(0,400),L));
 const t=r.righe.join('\n'),C=O.controllaISO(t,{modo:'fresa'});C.segnalazioni.filter(x=>x.livello!='nota').forEach(x=>segna(tipo+' segn '+x.testo.replace(/[\d.,-]+/g,'#'),x.testo+' '+r.righe[x.riga],L));
 let S=O.eseguiISO(t,{modo:'fresa'}).segmenti;const ud={},ut={};P.fasi.forEach(f=>{ud[f.c.t]=f.c.d;ut[f.c.t]=f.tipoUt||''});if(S.some(q=>q.comp))S=O.centroFresa(S,t=>(ud[t]||0)/2);
 const m=O.creaMateriale({modo:'fresa',S,utensile:t=>({d:ud[t],l:0,cono:0}),foro:()=>8,morsa:{sp:0},grezzo:{lx:104,ly:104,lz,x0:-52,y0:-52}});
 (m.collisioni||[]).forEach(x=>segna(tipo+' urto '+x.testo.replace(/[\d.,-]+/g,'#'),r.righe[x.riga],L));
 if(!O.preparaBersaglio(m,{tipo:'fresa',entita:E,lz})){segna(tipo+' bersaglio','',L);continue}m.vaiA(m.N);const c=O.confrontaMateriale(m);ok++;
 if((tipo==='tasca'||/sola/.test(tipo))&&c.resta>=30)segna(tipo+' resta',c.resta+' celle '+Math.round(c.volResta)+' mm3',L);if(c.troppo>=30)segna(tipo+' troppo',c.troppo+' celle '+Math.round(c.volTroppo),L)}
console.log('fatti',ok,'rifiuti',[...rif].map(x=>x.join(' x')).join(' | '));for(const[k,g]of[...G].sort((a,b)=>b[1].n-a[1].n)){console.log(g.n,k);g.es.sort((a,b)=>parseInt(b[0])-parseInt(a[0])).slice(0,2).forEach(e=>console.log('    ',e[0],e[1].slice(0,330)))}
if (G.size) { console.log('FALLITA'); process.exitCode = 1; } else console.log('OK');
