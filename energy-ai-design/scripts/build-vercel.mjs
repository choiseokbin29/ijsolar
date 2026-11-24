import fs from 'node:fs';
fs.rmSync('public',{recursive:true,force:true});fs.mkdirSync('public');
for(const file of fs.readdirSync('web'))if(file.endsWith('.mjs')||['index.html','install.js','sw.js','manifest.webmanifest','icon-192.png','icon-512.png','favicon.png'].includes(file))fs.copyFileSync('web/'+file,'public/'+file);
const index=fs.readFileSync('public/index.html','utf8').replace('href="/module.html"','href="https://energy-ai-module-design.spry-hill-0665.chatgpt.site/module.html"');fs.writeFileSync('public/index.html',index);
console.log('Built focused installable Energy AI design app');
