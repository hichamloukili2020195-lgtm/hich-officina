# Componenti di terzi

## three.js (vista 3D della simulazione)
- File: `three.min.js` (versione r187, riunita in un solo file con esbuild, senza modifiche al codice).
- Sito: https://threejs.org
- Licenza: MIT, Copyright 2010-2026 three.js authors.

> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

Il file e nella radice del progetto per essere copiato nell'APK con gli altri `*.js` e salvato per l'uso senza rete. Non si carica nulla dal web.

## CodeMirror 6 (editor dei programmi)
- File: `editor.min.js`, costruito con `node tools/editor.js` da `tools/editor/sorgente.js` (pacchetti @codemirror/state, view, commands, language, autocomplete, lint e @lezer/highlight, versioni fissate in `tools/editor/package.json`), riuniti in un solo file con esbuild, senza modifiche al codice delle librerie.
- Sito: https://codemirror.net
- Licenza: MIT, Copyright (C) 2018-2021 by Marijn Haverbeke and others (stessa licenza anche per style-mod, crelt, w3c-keyname e find-cluster-break, che ne fanno parte).

> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

Si carica solo quando si apre un programma da scrivere o modificare; non si carica nulla dal web.

## Google Play Billing Library (acquisto di Hich-Officina Pro, solo APK)
- Dipendenza Gradle `com.android.billingclient:billing:8.0.0` (`android/app/build.gradle`), usata da `Acquisti.java`.
- Licenza: Apache 2.0, Copyright Google LLC. Non e nel sito: si aggiunge all'APK al momento della costruzione.
