import {execFileSync} from 'node:child_process';
execFileSync('python3',['scripts/prepare-cad-libs.py'],{stdio:'inherit'});
import fs from 'node:fs';
fs.rmSync('public',{recursive:true,force:true});
fs.cpSync('web','public',{recursive:true});
fs.copyFileSync('server/shared-structure/skp-wasm.ts','public/solar-five-models/skp-wasm.mjs');
for(const file of ['index.html','file-preview.mjs','desktop-studio.mjs','vendor/pdf-lib/pdf-lib.min.js','solar-five-models/download-bundle.mjs','solar-five-models/skp-wasm.mjs']) {
 if(!fs.existsSync('public/'+file)) throw Error('Missing deployment asset: '+file);
}
console.log('Built Energy AI workspace with DXF/SKP preview and export assets');

fs.mkdirSync('public/models',{recursive:true});
fs.writeFileSync('public/models/index.html','<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=/solar-five-models/index.html"><a href="/solar-five-models/index.html">구조물 5종 모델 열기</a>');

execFileSync('python3',['scripts/prepare-cadcraft.py'],{stdio:'inherit'});
