import assert from 'node:assert/strict';
import {Worker} from 'node:worker_threads';
import {backgroundJob} from '../web/background-job.mjs';
import {assemblyReview} from '../web/assembly-review.mjs';
import {structurePlan} from '../web/structure-plan.mjs';
const layout=structurePlan({points:[[0,0],[12,0],[12,15],[0,15]]},{width:1.304,length:2.384,gap:.02,setback:.5,watts:730},{layoutAlgorithm:'shadow-pack-v3',layoutMode:'repeated',panelsPerRack:2,autoTiers:true,connectorJ1:'socket',connectorJ2:'angle',connectorJ4:'socket-l',foundationMode:'auto',fasteningMode:'clamp'});
const source=`import {parentPort} from 'node:worker_threads';globalThis.self=globalThis;globalThis.postMessage=v=>parentPort.postMessage(v);await import(${JSON.stringify(new URL('../public/design-worker.mjs',import.meta.url).href)});parentPort.on('message',data=>self.onmessage({data}));`;
let terminated=0;
const workerFactory=()=>{const worker=new Worker(new URL('data:text/javascript,'+encodeURIComponent(source)),{type:'module'}),adapter={postMessage:v=>worker.postMessage(v),terminate(){terminated++;return worker.terminate();}};worker.on('message',data=>adapter.onmessage?.({data}));worker.on('error',error=>adapter.onerror?.(error));return adapter;};
const progress=[],result=await backgroundJob('assembly',{layout},{workerFactory,onProgress:m=>progress.push(m)});
assert.deepEqual(result,assemblyReview(layout));assert.ok(progress.length);assert.equal(terminated,1);
const c=new AbortController();const promise=backgroundJob('review-package',{layout},{workerFactory,signal:c.signal});c.abort();await assert.rejects(promise,{name:'AbortError'});assert.equal(terminated,2);
const pre=new AbortController();pre.abort();await assert.rejects(backgroundJob('assembly',{layout},{workerFactory,signal:pre.signal}),{name:'AbortError'});assert.equal(terminated,2);
await assert.rejects(backgroundJob('invalid',{}, {workerFactory}),/지원하지/);assert.equal(terminated,3);
// Late messages after termination cannot publish a stale result.
let fake,publications=0;const abort=new AbortController();const pending=backgroundJob('assembly',{}, {signal:abort.signal,workerFactory:()=>fake={postMessage(){},terminate(){}}}).then(()=>publications++);abort.abort();fake.onmessage({data:{result:'stale'}});await assert.rejects(pending,{name:'AbortError'});assert.equal(publications,0);
layout.template={id:'test'};const files=await backgroundJob('bundle',{layout,energy:null,electrical:null},{workerFactory});assert.ok(files.some(f=>f.name==='02_structure.skp'&&f.blob.size>1000));assert.ok(files.some(f=>f.name==='03_drawings_and_quantities.pdf'&&f.blob.size>100));const stored=JSON.parse(await files.find(f=>f.name==='08_connections.json').blob.text());assert.equal(stored.joints.length,result.summary.joints);const zip=await backgroundJob('zip',{entries:files},{workerFactory});assert.equal(new DataView(await zip.slice(0,4).arrayBuffer()).getUint32(0,true),0x04034b50);
console.log('background jobs: real worker parity, progress, termination, pre-abort, errors, stale-result exclusion passed');
