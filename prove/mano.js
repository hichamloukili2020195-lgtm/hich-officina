// Programmi scritti a mano (fresa, fori, tornio) con misure e opzioni a caso, sempre le stesse: simulati e confrontati col pezzo voluto.
// node prove/mano.js [quanti] [seme]
'use strict';
const O = require('../programmi.js');
['profilo','iso','spiega','materiale','post','ciclo','filetti','cad','lavoro'].forEach(f=>require('../' + f + '.js'));
const { confronta } = require('./ritraduci.js');
let seme=1;const S0=Number(process.argv[3])||1;const caso=()=>{seme|=0;seme=seme+0x6D2B79F5|0;let t=Math.imul(seme^seme>>>15,1|seme);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const tra=(a,b)=>Math.round(a+caso()*(b-a)),uno=l=>l[Math.floor(caso()*l.length)],si=p=>caso()<p;
const G=new Map();const segna=(k,d,L)=>{const g=G.get(k)||{n:0,es:[]};g.n++;g.es.push([d,JSON.stringify(L)]);G.set(k,g)};let ok=0;const rif=new Map();
for(let i=0;i<(Number(process.argv[2])||100);i++){seme=(S0*100003+i*7919)|0;let modo=si(.5)?'fresa':'tornio',op,c,b,g,extra='';const punti=[];
 if(modo==='fresa'){op=uno(['spianatura','contorno','tasca','tascaCircolare','asola','fori']);c={n:3000,f:600,t:1,zSic:50,zR:2,d:uno([6,8,10,12,16]),ae:uno([10,30,50,60,70,80,90]),prof:tra(1,15),finitura:si(.7)};c.ap=uno([1,2,3,c.prof]);c.sovra=uno([0,.2,.5]);if(!c.finitura)c.sovra=0;const lx=100,ly=80;let e;
  if(op==='spianatura'){c.d=uno([20,40,50]);c.lx=lx;c.ly=ly;e={tipo:'rett',x0:-50,y0:-50,x1:150,y1:150,r:0,lav:[{op:'tasca',prof:c.prof}]}}
  if(op==='contorno'){c.lx=94;c.ly=74;e={tipo:'rett',x0:0,y0:0,x1:94,y1:74,r:0,lav:[{op:'contorno',lato:'esterno',prof:c.prof}]}}
  if(op==='tasca'){c.cx=50;c.cy=40;c.lx=tra(c.d+1,90);c.ly=tra(c.d+1,70);c.r=uno([0,0,8,15]);const m=Math.min(c.lx,c.ly)/2;if(c.r>m)c.r=0;e={tipo:'rett',x0:50-c.lx/2,y0:40-c.ly/2,x1:50+c.lx/2,y1:40+c.ly/2,r:Math.min(m,Math.max(c.r,c.d/2)),lav:[{op:'tasca',prof:c.prof}]}}
  if(op==='tascaCircolare'){c.cx=50;c.cy=40;c.dt=tra(c.d+1,70);e={tipo:'cerchio',cx:50,cy:40,r:c.dt/2,lav:[{op:'tasca',prof:c.prof}]}}
  if(op==='asola'){c.w=c.d+uno([0,.5,2,6]);c.x1=tra(20,40);c.y1=tra(20,60);c.x2=tra(50,80);c.y2=tra(20,60);e={tipo:'asola',x1:c.x1,y1:c.y1,x2:c.x2,y2:c.y2,w:c.w,lav:[{op:'asola',prof:c.prof}]}}
  if(op==='fori'){c.ciclo=uno(['G81','G82','G83','G73','G85','G86']);c.q=uno([2,5]);c.punti=O.schemaFori({tipo:'griglia',x0:20,y0:20,nx:3,ny:2,px:25,py:30});e=null;b={tipo:'fresa',lz:25,entita:c.punti.map(p=>({tipo:'punto',x:p[0],y:p[1],lav:[{op:'foro',d:c.d,prof:c.prof}]}))}}
  if(e)b={tipo:'fresa',lz:25,entita:[e]};g={lx:op==='contorno'?94:lx,ly:op==='contorno'?74:ly,lz:25};extra=op+' ae'+c.ae;
 }else{op=uno(['sgrossatura','sfacciatura','interna','gola','troncatura','foratura','profilo']);const m=uno(['passate','ciclo']),dg=tra(30,80);c={dg,nmax:3000,vc:200,f:.2,t:1,metodo:m,ap:uno([.5,1,2.5]),sx:uno([0,.4]),sz:uno([0,.1]),finitura:true};g={dg,lg:100};let P=[{x:0,z:0},{x:dg,z:0},{x:dg,z:-90}];
  if(op==='sgrossatura'){c.df=tra(10,dg-1);c.l=tra(5,60);c.smusso=uno([0,1]);P=[{x:0,z:0}].concat(c.smusso?[{x:c.df-2,z:0},{x:c.df,z:-1}]:[{x:c.df,z:0}],[{x:c.df,z:-c.l},{x:dg,z:-c.l},{x:dg,z:-90}])}
  if(op==='sfacciatura'){c.s=uno([1,2,3]);g.s=c.s}
  if(op==='interna'){c.dp=tra(10,dg-12);c.di=tra(c.dp+1,dg-6);c.l=tra(5,50);c.smusso=uno([0,.5])}
  if(op==='gola'){c.dfondo=tra(dg/2,dg-2);c.zg=-tra(5,40);c.w=uno([2,3,4]);c.b=c.w+uno([0,1,5,9])}
  if(op==='troncatura'){c.zt=-tra(10,60);c.w=uno([2,3]);c.q=uno([1,3]);c.dfin=''}
  if(op==='foratura'){c.dpunta=tra(6,dg-10);c.prof=tra(8,70);c.q=uno(['',5,10]);c.giri=800}
  if(op==='profilo'){let d=tra(6,dg/2),z=0;const Q=[{x:0,z:0},{x:d,z:0}];for(let k=0;k<tra(1,4)&&d<dg-3;k++){z-=tra(5,18);Q.push(si(.3)&&k?{x:(d=Math.min(dg,d+tra(1,6))),z}:{x:d,z});const n=Math.min(dg,d+tra(2,12));Q.push({x:n,z});d=n}z-=8;Q.push({x:d,z});P=Q;c.punti=Q.map(p=>Object.assign({},p))}
  if(op==='interna')P=[{x:0,z:0},{x:dg,z:0},{x:dg,z:-90}];
  b={tipo:'tornio',punti:P,fasi:[]};if(['interna','gola','troncatura','foratura'].includes(op))b.fasi.push({op,c});if(op==='interna')b.fasi.unshift({op:'foratura',c:{prof:c.l+15,dpunta:c.dp}});extra=op+' '+m}
 const r=modo==='fresa'?O.gcodeFresa(op,c):O.gcodeTornio(op,c);if(r.errore){rif.set(op+': '+r.errore,(rif.get(op+': '+r.errore)||0)+1);continue}
 confronta(r.righe,modo).forEach(d=>segna(op+' linguaggio '+d.slice(0,40),d.slice(0,400),c));
 const t=r.righe.join('\n'),C=O.controllaISO(t,{modo});C.segnalazioni.filter(x=>x.livello!='nota').forEach(x=>segna(extra+' segn '+x.testo.replace(/[\d.,-]+/g,'#'),r.righe[x.riga],c));
 let S=O.eseguiISO(t,{modo}).segmenti;if(S.some(q=>q.comp))S=O.centroFresa(S,()=>c.d/2);
 if(op==='interna'){const pre=O.gcodeTornio('foratura',{dg:c.dg,nmax:3000,vc:100,f:.1,t:9,dpunta:c.dp,prof:c.l+15,giri:500,metodo:'passate'});S=O.eseguiISO(pre.righe.join('\n'),{modo}).segmenti.concat(S)}
 const du=t=>t===9?c.dp:op==='foratura'?c.dpunta:c.d||0;const cono=op==='foratura'||op==='fori'?O.CONI_PUNTA.puntaMD:0;
 const m=O.creaMateriale(modo==='fresa'?{modo,S,utensile:()=>({d:c.d,l:0,cono:op==='fori'?.364:0}),foro:()=>c.d,morsa:{sp:0},grezzo:g}:{modo,S,utensile:t=>du(t)>0&&(op==='foratura'||t===9)?{d:du(t),l:0,cono:.364}:null,foro:t=>du(t)||8,cono:()=>.364,largo:()=>c.w,mandrino:{sp:0},grezzo:{d:g.dg,l:g.lg,s:g.s||0}});
 (m.collisioni||[]).forEach(x=>segna(extra+' urto '+x.testo.replace(/[\d.,-]+/g,'#'),r.righe[x.riga]+' r'+x.riga,c));
 if(op==='foratura')b.punti=[{x:0,z:0},{x:c.dg,z:0},{x:c.dg,z:-90}];if(!O.preparaBersaglio(m,b)){segna(op+' bersaglio','',c);continue}m.vaiA(m.N);const k=O.confrontaMateriale(m);ok++;if(k.resta>=30)segna(extra+' resta',k.resta+' celle '+Math.round(k.volResta),c);if(k.troppo>=30)segna(extra+' troppo',k.troppo+' celle '+Math.round(k.volTroppo),c)}
console.log('fatti',ok,'rifiuti',[...rif].map(x=>x.join(' x')).join(' | '));for(const[k,g]of[...G].sort((a,b)=>b[1].n-a[1].n)){console.log(g.n,k);g.es.sort((a,b)=>parseInt(b[0])-parseInt(a[0])).slice(0,1).forEach(e=>console.log('    ',e[0],e[1].slice(0,400)))}
if (G.size) { console.log('FALLITA'); process.exitCode = 1; } else console.log('OK');
