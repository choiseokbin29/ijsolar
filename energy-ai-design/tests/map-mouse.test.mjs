import assert from 'node:assert/strict';
import {buildingAtPixel,isOutlineDoubleTap} from '../web/base-map.mjs';
const rings=[[[0,0],[100,0],[100,100],[0,100]],[[150,0],[200,0],[200,100],[150,100]]];
assert.equal(buildingAtPixel(rings,[50,50],p=>p),0);
assert.equal(buildingAtPixel(rings,[175,50],p=>p),1);
assert.equal(buildingAtPixel(rings,[125,50],p=>p),-1);
assert.equal(buildingAtPixel(rings,[103,50],p=>p),0);
assert.equal(buildingAtPixel(rings,[107,50],p=>p),-1);
assert.equal(buildingAtPixel(rings,[350,100],p=>[p[0]*2,p[1]*2]),1);
assert.equal(buildingAtPixel([], [50,50],p=>p),-1);
assert.equal(buildingAtPixel([rings[0],rings[0]],[50,50],p=>p),1);
console.log('PASS captured map pointer selects building interiors and edges after zoom; hidden/empty and off-building clicks are excluded');

const tap={x:100,y:200,time:1000,type:'mouse'};
assert.equal(isOutlineDoubleTap(tap,{...tap,x:104,time:1100}),true);
assert.equal(isOutlineDoubleTap(tap,{...tap,x:120,time:1100}),false);
assert.equal(isOutlineDoubleTap(tap,{...tap,time:1500}),false);
assert.equal(isOutlineDoubleTap(tap,{...tap,type:'touch',time:1100}),false);
assert.equal(isOutlineDoubleTap({...tap,type:'touch'},{...tap,type:'touch',x:112,time:1100}),true);
