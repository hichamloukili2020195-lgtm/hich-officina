// Programmi rovinati a caso (righe tagliate, numeri impossibili, codici senza senso): lettura, controllo, simulazione, ripartenza, traduzioni e
// piu pezzi non devono mai fermarsi, dare NaN o metterci troppo. node prove/rovinati.js [quanti] [seme]
'use strict';
const O = require('../programmi.js');
['profilo','iso','spiega','materiale','post','ciclo','filetti','cad','modifica','dxf','lavoro','officina', 'serie'].forEach(f=>require('../' + f + '.js'));
let seme=Number(process.argv[3]) || 1;const caso=()=>{seme|=0;seme=seme+0x6D2B79F5|0;let t=Math.imul(seme^seme>>>15,1|seme);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};const uno=l=>l[Math.floor(caso()*l.length)];
const base=[];O.MODELLI_LAVORO.forEach(M=>['passate','ciclo'].forEach(metodo=>{const P=O.proponiLavoro(Object.assign({modo:M.modo,scelte:{}},M.dati()),{mat:O.MATERIALI[4],tab:[],nmax:3000,metodo});base.push([M.modo,O.programmaLavoro(P,{},{num:1,nome:'P'}).righe])}));
const mac=['%','O9001','#1=10','#2=0','WHILE[#2LT#1]DO1','G1X[#2*2]Y#1F100','#2=#2+1','END1','IF[#1EQ0]GOTO10','N10M98P1L3','G65P9002A1.B2.','M99','#3=SQRT[#1]/#2','#[100+#1]=ATAN[1]/[0]','GOTO 5'];
const pezzi=['G2 X10 Y10 R1','G3 I0 J0','G71 U0 R0','G71 P1 Q2','G76 P0 Q0','G83 Q0 Z-10 R2','G83 Z-9999 Q0.001 R2','G41','G91','X','Z-','G','#','[','(',')','G1 X1e9','M98 P1','M99','GOTO 1','WHILE[1EQ1]DO1','END1','G54.1 P0','G68 R45','G16','G10 L2 P1 X1','T','T999999','S-1','F0','G4 X9999999','G33 Z-10 F0','G73 P1 Q1 U9 W9 R99999','G75 X0 P0 Q0','G92 X5 Z-5 F0.0001','N1','/G0 X5','\u0000','é','G12 I10','G5.1 Q1','C5','G81 K9999 X1','G81 X1 L100000'];
const guasti=new Map();const segna=(k,v)=>{if(!guasti.has(k))guasti.set(k,[0,v]);guasti.get(k)[0]++};let n = 0;
const quanti = Number(process.argv[2]) || 300;
while (n < quanti) { n++;let[modo,r]=caso()<.15?[uno(['fresa','tornio']),mac]:uno(base);r=r.slice();if(r.length>90&&caso()<.7){const a=Math.floor(caso()*(r.length-60));r=r.slice(0,8).concat(r.slice(a,a+60))}
 for(let k=0,m=1+Math.floor(caso()*6);k<m;k++){const i=Math.floor(caso()*r.length);const w=caso();if(w<.35)r.splice(i,0,uno(pezzi));else if(w<.5)r.splice(i,1);else if(w<.7)r[i]=r[i].slice(0,Math.floor(caso()*r[i].length));else if(w<.85)r[i]=r[i].replace(/-?\d+\.?\d*/,uno(['0','-0','99999','.','-','','0.0001','#1']));else r[i]=r[i].split('').reverse().join('')}
 const t=r.join('\n');const F={esegui:()=>O.eseguiISO(t,{modo}),controlla:()=>O.controllaISO(t,{modo}),riparti:()=>{const Q=O.puntiRipartenza(t,{modo});if(Q.punti&&Q.punti.length){const x=O.ripartiDa(t,uno(Q.punti),{modo});if(x.righe&&/NaN|undefined/.test(x.righe.join('\n')))throw new Error('NaN ripartenza')}},post:()=>{for(const l of['dialogo','cicli','personalizzato'])if(l!=='dialogo'||modo==='fresa'){const x=O.postProcessor(r,{linguaggio:l,modo});if(/NaN|undefined/.test(x.righe.join('\n')))throw new Error('NaN '+l+': '+x.righe.find(q=>/NaN|undefined/.test(q)).replace(/[\d.]+/g,'#'))}},
 materiale:()=>{const S=O.eseguiISO(t,{modo}).segmenti;const m=O.creaMateriale({modo,S,utensile:()=>({d:10,l:0,cono:0}),foro:()=>8,cono:()=>0,largo:()=>3,morsa:{sp:0},mandrino:{sp:0},grezzo:modo==='fresa'?{lx:100,ly:80,lz:20}:{d:60,l:100}});if(m.vaiA)m.vaiA(m.N)}};
 F.spiega=()=>O.spiegaProgramma(t,modo);
 F.blocco=()=>{const x=O.modificaBlocco(t,Object.assign({modo},uno([{cosa:'specchia',asse:'Y'},{cosa:'sposta',dx:5,dz:1},{cosa:'ruota',gradi:90},{cosa:'taglio',kf:80,ks:120,nmax:3000},{cosa:'utensile',da:1,a:31},{cosa:'righe',come:'metti'}])));if(/NaN|undefined/.test(x.righe.join('\n'))&&!/NaN|undefined/.test(t))throw new Error('NaN blocco')};
 if(modo==='fresa')F.serie=()=>{const x=O.ripetiPezzi(t,uno([{come:'griglia',nx:2,ny:2,px:200,py:150},{come:'origini',n:3}]));if(/NaN|undefined/.test(x.righe.join('\n')))throw new Error('NaN serie')};
 for(const k in F){const t0=Date.now();try{const x=F[k]();if(k==='esegui'&&x.segmenti.some(s=>![s.x,s.y,s.z,s.dt].every(Number.isFinite)))segna('numeri non finiti',t)}catch(e){segna(k+': '+e.message.slice(0,90)+' '+String(e.stack).split('\n')[1].trim().slice(0,90),t)}const d=Date.now()-t0;if(d>3000)segna(k+' lento '+Math.round(d/1000)+' s',t)}}
console.log('provati',n);for (const [k, v] of guasti) console.log('GUASTO x' + v[0], k, '\n' + v[1].slice(0, 1500));
if (guasti.size) { console.log('FALLITA'); process.exitCode = 1; } else console.log('OK');

