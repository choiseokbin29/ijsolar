import assert from 'node:assert/strict';
import {matchRoofCandidates} from '../web/roof-candidate-match.mjs';
import {detectRoofCandidates} from '../web/roof-detect.mjs';
const rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
const candidate=(id,points,score=.95)=>({id,points,score,pixels:100});
const reference=rect(100,100,200,80),full=candidate('full',rect(98,98,204,84),.7),fragment=candidate('tiny',rect(120,110,30,6)),neighbour=candidate('neighbour',rect(310,100,200,80)),strip=candidate('strip',rect(100,100,200,10)),merged=candidate('merged',rect(20,20,550,250)),partial=candidate('partial',rect(100,100,110,80));
const original=JSON.stringify([reference,full]);
const result=matchRoofCandidates([fragment,neighbour,strip,merged,partial,full],reference);
assert.deepEqual(result.map(c=>c.id),['full','partial']);assert.equal(result[0].buildingMatch.coverage,1);assert.equal(result[1].buildingMatch.partial,true);assert.equal(JSON.stringify([reference,full]),original);
assert.deepEqual(matchRoofCandidates([full],null),[]);assert.deepEqual(matchRoofCandidates([full],rect(0,0,0,0)),[]);
assert.deepEqual(matchRoofCandidates([fragment,neighbour,strip],reference),[]);
// Metre coordinates with large origins, rotation, winding and concave reference.
const transform=([x,y])=>[950000+x*Math.cos(.61)-y*Math.sin(.61),1900000+x*Math.sin(.61)+y*Math.cos(.61)];
const rotated=matchRoofCandidates([full,fragment,neighbour].map(c=>({...c,points:c.points.map(transform).reverse()})),reference.map(transform));assert.equal(rotated.length,1);assert.ok(Math.abs(rotated[0].buildingMatch.coverage-1)<1e-8);
const concave=[[0,0],[20,0],[20,5],[10,5],[10,10],[0,10]];const c=matchRoofCandidates([candidate('cover',rect(0,0,20,10))],concave);assert.equal(c[0].buildingMatch.coverage,1);assert.equal(c[0].buildingMatch.precision,.75);
// Image integration: a higher-colour-score fragment and neighbouring roof must
// not displace the selected whole roof before the maxCandidates limit.
const width=500,height=220,data=new Uint8ClampedArray(width*height*4);const paint=(x,y,w,h,r,g,b)=>{for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++){const i=(yy*width+xx)*4;data.set([r,g,b,255],i);}};
paint(70,70,160,65,180,180,180);paint(110,95,25,8,20,40,200);paint(300,60,150,65,20,40,200);
const image={data,width,height},targetRing=rect(70,70,160,65);
const proposals=detectRoofCandidates(image,{targetRing,maxCandidates:1});assert.equal(proposals.length,1);assert.ok(proposals[0].buildingMatch.coverage>.9);assert.ok(proposals[0].center[0]<250);
assert.equal(detectRoofCandidates(image,{targetRing:rect(20,150,150,50)}).length,0);
console.log('PASS selected-building ranking, tiny/strip/neighbour/merged rejection, partial labels, rotation, concavity, immutable coordinates and full image analysis');
