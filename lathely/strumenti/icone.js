// Icona di Lathely: da app/icone/icona.svg fa le immagini per Android e per il negozio. node strumenti/icone.js
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const RES = path.join(__dirname, '../android/app/src/main/res'), svg = fs.readFileSync(path.join(__dirname, '../app/icone/icona.svg'), 'utf8');
// tracciati, riquadro 108 x 108: gambo della L, piede che si arriccia come un truciolo, inserto
const L1 = 'M35 25V68a10 10 0 0 0 10 10H69a9.5 9.5 0 0 0 0-19a4 4 0 0 0-3.5 4.6', GAMBO = 'M35 25V66', INS = 'M57 27l18 5-5 18-18-5z', FORO = 'M60 38.5a3.500 3.500 0 1 0 7 0a3.500 3.500 0 1 0-7 0z';
const testa = '<?xml version="1.0" encoding="utf-8"?>\n<vector xmlns:android="http://schemas.android.com/apk/res/android" xmlns:aapt="http://schemas.android.com/aapt"\n    android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">\n';
const sfuma = (attr, x0, y0, x1, y1, st) => '<aapt:attr name="android:' + attr + '"><gradient android:type="linear" android:startX="' + x0 + '" android:startY="' + y0 + '" android:endX="' + x1 + '" android:endY="' + y1 + '">' + st.map(([o, c]) => '<item android:offset="' + o + '" android:color="' + c + '" />').join('') + '</gradient></aapt:attr>';
// il segno sta dentro il cerchio sicuro delle icone adattive
const gruppo = d => '    <group android:scaleX="0.74" android:scaleY="0.74" android:pivotX="56.5" android:pivotY="51.5" android:translateX="-2.5" android:translateY="2.5">\n' + d + '    </group>\n';
const tratto = (d, resto) => '        <path android:pathData="' + d + '" android:strokeWidth="11" android:strokeLineCap="round" android:strokeLineJoin="round" ' + resto + '\n';
fs.writeFileSync(RES + '/drawable/icona_sfondo.xml', testa + '    <path android:pathData="M0 0h108v108h-108z">' + sfuma('fillColor', 18, 18, 90, 90, [[0, '#2a7a66'], [1, '#0f3b31']]) + '</path>\n</vector>\n');
fs.writeFileSync(RES + '/drawable/icona_segno.xml', testa + gruppo(tratto(L1, '>' + sfuma('strokeColor', 46, 78, 74, 60, [[0, '#ffffff'], [0.35, '#ffb27a'], [0.7, '#ff6a2b'], [1, '#ff6a2b']]) + '</path>') + tratto(GAMBO, 'android:strokeColor="#ffffff" />') + '        <path android:pathData="' + INS + '">' + sfuma('fillColor', 52, 27, 75, 50, [[0, '#ffd977'], [1, '#dc9a1c']]) + '</path>\n        <path android:pathData="' + FORO + '" android:fillColor="#0f3b31" />\n') + '</vector>\n');
fs.writeFileSync(RES + '/drawable/icona_mono.xml', testa + gruppo(tratto(L1, 'android:strokeColor="#ffffff" />') + '        <path android:pathData="' + INS + '" android:fillColor="#ffffff" />\n') + '</vector>\n');
(async () => {
  const b = await chromium.launch(), foto = async (px, file) => { const p = await b.newPage({ viewport: { width: px, height: px } }); await p.setContent('<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>' + svg); await p.screenshot({ path: file, omitBackground: true }); await p.close(); };
  for (const [k, px] of Object.entries({ mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 })) await foto(px, RES + '/mipmap-' + k + '/ic_launcher.png');
  await foto(512, path.join(__dirname, '../negozio/icona-512.png')); await b.close();
})();
