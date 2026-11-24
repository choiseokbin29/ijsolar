import assert from 'node:assert/strict';
import {resolveSite} from '../web/parcel.mjs';
const pnu='4155039020100490001',ring=[[999990,1999990],[1000010,1999990],[1000010,2000010],[999990,2000010],[999990,1999990]];
globalThis.fetch=async(url,req)=>{const i=JSON.parse(req.body);assert(req.signal);return {ok:true,json:async()=>({response:i.service==='address'?{status:'OK',refined:{text:i.address.includes('죽화로')?'경기도 안성시 일죽면 죽화로 517':i.address},result:{point:{x:'1000000',y:'2000000'}}}:{result:{featureCollection:{features:[{properties:{pnu,addr:'경기도 안성시 일죽면 신흥리 49-1'},geometry:{type:'Polygon',coordinates:[ring]}}]}}}})}};
for(const query of ['죽화로 517','경기도 안성시 일죽면 신흥리 49-1']){const site=await resolveSite(query);assert.equal(site.features[0].pnu,pnu);assert.equal(site.parcelAddress,'경기도 안성시 일죽면 신흥리 49-1');}
await assert.rejects(()=>resolveSite('신흥리 49-2'),/필지 경계/);
console.log('PASS road and parcel share boundary resolution; wrong lot rejected; requests bounded');
