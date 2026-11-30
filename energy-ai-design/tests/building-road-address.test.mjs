import assert from 'node:assert/strict';
import {buildingsOnSelectedParcel} from '../web/building-parcel.mjs';

const parcelPnu='4155040021101040001';
const building=(rd_nm,buld_no,pnu)=>({properties:{rd_nm,buld_no,bd_mgt_sn:pnu+'00001'},geometry:{type:'Polygon'}});
const roadBuilding=building('장원남산길','12','4155040021101040002');
const sameParcelNeighbor=building('장원남산길','10',parcelPnu);
const suffixNeighbor=building('장원남산길','12-1',parcelPnu);
const site={roadAddress:'경기도 안성시 죽산면 장원남산길 12',query:'경기도 안성시 죽산면 장원남산길 12',features:[{pnu:parcelPnu}]};

assert.deepEqual(buildingsOnSelectedParcel(site,[sameParcelNeighbor,roadBuilding,suffixNeighbor]),[roadBuilding]);
assert.deepEqual(buildingsOnSelectedParcel({query:site.query,features:site.features},[sameParcelNeighbor,roadBuilding,suffixNeighbor]),[roadBuilding]);
assert.deepEqual(buildingsOnSelectedParcel(site,[sameParcelNeighbor,suffixNeighbor]),[]);
assert.deepEqual(buildingsOnSelectedParcel({features:[{pnu:parcelPnu}]},[sameParcelNeighbor,roadBuilding]),[sameParcelNeighbor]);

console.log('PASS road-address lookup keeps the exact numbered building across parcel PNU mismatch and rejects nearby numbers');
