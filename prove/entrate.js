// Entrate e uscite nei profili chiusi a caso: il centro fresa, entrando e uscendo, deve restare ad almeno un raggio dal profilo e dalla parte giusta (calcolo indipendente dal programma)
'use strict';
const O = require('../programmi.js');
for(const f of ['profilo','iso','spiega','materiale','post','ciclo','filetti','cad','lavoro','dxf'])require('../' + f + '.js');
const quanti = Number(process.argv[2]) || 400;
let s = Number(process.argv[3]) || 77;const c=()=>{s=s*16807%2147483647;return s/2147483647},tra=(a,b)=>a+c()*(b-a),uno=l=>l[Math.floor(c()*l.length)];
const g=(...a)=>a.join('\n')+'\n',J=new Map();let n=0,male=0,avv=0;
function prova(nome,e,lav,d){const p=O.pianificaCAD({fz:12,entita:[Object.assign({},e,{id:1,lav:[Object.assign({},lav,d?{d}:{})]})]},{mat:O.MATERIALI[0],tab:[],nmax:8000,zSic:50,zR:2});if(p.errore)return;
 p.fasi.filter(f=>f.op==='profilo').forEach(f=>{const q=O.percorsoFresaProfilo(f.c);if(q.errore)return;n++;const P=O.polilineaProfilo(q.tratti,0.05),r=f.c.d/2,dist=(x,y)=>{let m=1e9;for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],X=b.a-a.a,Y=b.b-a.b,l=X*X+Y*Y,u=l?Math.max(0,Math.min(1,((x-a.a)*X+(y-a.b)*Y)/l)):0;m=Math.min(m,Math.hypot(x-a.a-u*X,y-a.b-u*Y))}return m};
  const den=(x,y)=>{let d=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a.b>y)!==(b.b>y)&&x<(b.a-a.a)*(y-a.b)/(b.b-a.b)+a.a)d=!d}return d};
  const M=q.mosse.filter(m=>m.x!==undefined),pt=[M[0],M[M.length-1]];const ko=pt.some(m=>den(m.x,m.y)!==(f.c.lato==='interno')||dist(m.x,m.y)<r-0.02);const a=q.avvisi.some(t=>/spazio per entrare/.test(t));if(a)avv++;if(ko&&!a){male++;const k=nome+' '+f.c.lato;J.set(k,(J.get(k)||0)+1);if(process.env.V&&J.get(k)<3)console.log(k,'D'+f.c.d,JSON.stringify(e).slice(0,300))}})}
for(let i=0;i<quanti;i++){const a=tra(8,60),q=tra(0.15,1),z=tra(0,6.28);const L=O.leggiDXF(g(0,'SECTION',2,'ENTITIES',0,'ELLIPSE',8,'0',10,30,20,30,11,a*Math.cos(z),21,a*Math.sin(z),40,q,41,0,42,6.2831853,0,'ENDSEC',0,'EOF')).entita[0];if(L.tipo==='poli')for(const l of [{op:'tasca',prof:3},{op:'contorno',prof:3,lato:'interno'},{op:'contorno',prof:3,lato:'esterno'}])prova('ellisse '+l.op,L,l);
 const k=3+Math.floor(c()*5),P=[];for(let j=0;j<k;j++){const w=j/k*6.283,r=tra(12,60);P.push({x:Math.round((80+r*Math.cos(w))*100)/100,y:Math.round((80+r*Math.sin(w))*100)/100})}for(const l of [{op:'tasca',prof:3},{op:'contorno',prof:3,lato:'interno'},{op:'contorno',prof:3,lato:'esterno'}])prova('poligono '+l.op,{tipo:'poli',chiuso:true,punti:P},l)}
// gli avvisi di spazio devono restare rari: se crescono, l'app rinuncia dove potrebbe entrare
const ok = !male && avv < n * 0.02;
console.log((ok ? 'OK' : 'FALLITA') + ' entrate, ' + n + ' profili, nel materiale ' + male + ', senza spazio ' + avv, [...J]); if (!ok) process.exitCode = 1;
