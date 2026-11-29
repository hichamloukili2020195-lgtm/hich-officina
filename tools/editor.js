// Costruisce editor.min.js (editor dei programmi, libreria CodeMirror 6, licenza MIT) da tools/editor/sorgente.js.
// La prima volta: cd tools/editor && npm install. Poi: node tools/editor.js. Il file costruito si tiene nel repository
// (come three.min.js): l'app non ha bisogno di rete ne di costruire niente.
'use strict';
const path = require('path'), fs = require('fs');
const dir = path.join(__dirname, 'editor');
const esbuild = require(path.join(dir, 'node_modules', 'esbuild'));
const versioni = ['state', 'view', 'commands', 'language', 'autocomplete', 'lint'].map(p => '@codemirror/' + p + ' ' + require(path.join(dir, 'node_modules', '@codemirror', p, 'package.json')).version).join(', ');
const testa = '/* Editor dei programmi di Hich-Officina. Contiene CodeMirror 6 (' + versioni + ') e @lezer: licenza MIT,\n' +
  ' * Copyright (C) 2018-2021 by Marijn Haverbeke <marijn@haverbeke.berlin> and others. https://codemirror.net */';
esbuild.build({
  entryPoints: [path.join(dir, 'sorgente.js')], bundle: true, minify: true, format: 'iife', target: ['es2019'],
  outfile: path.join(__dirname, '..', 'editor.min.js'), banner: { js: testa }, legalComments: 'none', logLevel: 'warning'
}).then(() => console.log('editor.min.js: ' + Math.round(fs.statSync(path.join(__dirname, '..', 'editor.min.js')).size / 1024) + ' KB'));
