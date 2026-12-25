// Il nome dell'app (2.82): quello vecchio non deve restare in niente che si vede, i dati di chi l'ha gia installata si devono ritrovare,
// e nell'APK non c'e il sistema di pagamento (l'app e gratuita). node prove/nome.js
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const NOME = 'CNC Toolbox', CORTO = 'CNC Toolbox', VECCHIO = /Hich-Officina/;
const leggi = f => fs.readFileSync(path.join(R, f), 'utf8'), errori = [];
const senzaCommenti = t => t.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter(r => !/^\s*(\/\/|\*)/.test(r)).map(r => r.replace(/\s\/\/ .*$/, '')).join('\n');
const JAVA = 'android/app/src/main/java/it/hich/officina/';
[].concat(fs.readdirSync(R).filter(f => /\.(js|html|css|webmanifest)$/.test(f) && !/^(novita\.html|editor\.min\.js|three\.min\.js)$/.test(f)),
  fs.readdirSync(path.join(R, JAVA)).map(f => JAVA + f), ['android/app/src/main/AndroidManifest.xml', 'docs/SCHEDA_STORE.md', 'docs/SCHEDA_STORE_LINGUE.md', 'tools/negozio.js'])
  // (le note di rilascio della 2.82 dicono una volta il nome di prima)
  .forEach(f => senzaCommenti(leggi(f)).split('\n').forEach(r => { if (VECCHIO.test(/^docs/.test(f) ? r.replace(/^(.{0,20}CNC Toolbox.{0,20})Hich-Officina/, '$1') : r)) errori.push('nome vecchio in ' + f + ': ' + r.trim().slice(0, 110)); }));
const man = JSON.parse(leggi('manifest.webmanifest'));
if (man.name !== NOME || man.short_name !== CORTO) errori.push('manifest: ' + man.name + ' / ' + man.short_name);
if (!leggi('android/app/src/main/AndroidManifest.xml').includes('android:label="' + CORTO + '"')) errori.push('nome sotto l\'icona');
// il titolo dello Store: massimo 30 caratteri in ogni lingua
['docs/SCHEDA_STORE.md', 'docs/SCHEDA_STORE_LINGUE.md'].forEach(f => leggi(f).replace(/^## Tit(?:olo|le).*\n(.+)$/gm, (_, t) => { if ([...t].length > 30 || !t.includes(NOME)) errori.push(f + ': titolo "' + t + '"'); return _; }));
// quello che NON deve cambiare: codice dell'app, memoria e copie gia salvate
[['android/app/build.gradle', "applicationId 'it.hich.officina'"], ['app.js', "'hich-officina-v2'"], ['app.js', "'hich-officina-foto'"], ['schermi_fiducia.js', "'hich-officina-copie'"],
  ['schermi_officina.js', "d.app !== 'hich-officina'"]].forEach(([f, t]) => { if (!leggi(f).includes(t)) errori.push('cambiato ' + t + ' in ' + f + ': si perdono i dati'); });
// niente pagamenti nell'APK
if (/billing/i.test(leggi('android/app/build.gradle')) || fs.readdirSync(path.join(R, JAVA)).some(f => /billing|proStato|proAcquista/i.test(leggi(JAVA + f)))) errori.push('nell\'APK c\'e ancora il sistema di pagamento');
errori.slice(0, 40).forEach(e => console.log(e));
console.log(errori.length ? 'NOME SBAGLIATO: ' + errori.length : 'OK nome dell\'app');
process.exit(errori.length ? 1 : 0);
