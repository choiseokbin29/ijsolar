import assert from 'node:assert/strict';
import {cuttingPlan,cuttingCsv,spliceReviewSvg} from '../web/cutting-plan.mjs';
import {structurePlan} from '../web/structure-plan.mjs';
import {designIntegrity,assertIntegrity} from '../web/project-integrity.mjs';
const r=structurePlan({points:[[0,0],[12,0],[12,18],[0,18]]},{width:1.304,length:2.384,gap:.02,setback:.5,watts:730},{tiers:2,connectorJ2:'angle',fasteningMode:'clamp'});
assert.equal(designIntegrity(r).fingerprint,'31207d1c-1687072'); // Saved-project fixture predating procurement fields.
const held=cuttingPlan(r),unresolved=held.procurement.unresolved_members;assert.ok(unresolved>0);assert.equal(held.procurement.required_members,held.procurement.allocated_members+unresolved);
assert.equal(held.procurement.unresolved_cut_total_mm,held.splice_reviews.reduce((n,p)=>n+p.cut_length_mm,0));
for(const p of held.splice_reviews){assert.ok(p.existing_holes.length);assert.ok(p.existing_supports.length);assert.ok(p.existing_supports.every(j=>j.from_a_mm>0&&j.from_a_mm<p.model_length_mm));assert.equal(p.new_accessories.length,0);assert.equal(p.new_holes.length,0);assert.match(spliceReviewSvg(held,p.member_id),/추가 가공도 아님/);}
const options={oversizePolicy:'long-stock',longStockLengths:[12000,18000,24000],longStockSource:'기능 시험용 입력 / 공급 미확인'};
const purchased=cuttingPlan(r,options);assert.equal(purchased.procurement.unresolved_members,0);assert.ok(purchased.procurement.purchase.some(a=>a.stock_length_mm>6000));assert.deepEqual(purchased.pieces,held.pieces);assert.deepEqual(purchased.accessories,held.accessories);
for(const g of purchased.groups){assert.equal(g.stock_total_mm,g.bars.reduce((n,b)=>n+b.stock_length_mm,0));assert.ok(Math.abs(g.stock_total_mm-g.bars.flatMap(b=>b.pieces).reduce((n,p)=>n+p.cut_length_mm,0)-g.kerf_loss_mm-g.trim_loss_mm-g.remnant_mm)<1e-7);}
assert.equal(purchased.procurement.purchase.reduce((n,p)=>n+p.total_mm,0),purchased.groups.reduce((n,g)=>n+g.stock_total_mm,0));
assert.deepEqual(cuttingPlan(structuredClone(r),structuredClone(options)),purchased);
const review=cuttingPlan(r,{oversizePolicy:'splice-review',longStockLengths:[24000]});assert.equal(review.procurement.unresolved_members,unresolved);assert.deepEqual(review.accessories,held.accessories);assert.ok(review.splice_reviews.every(a=>a.route==='splice-review-required'));
assert.match(cuttingCsv(held),/단品|단품 구매 최소/);assert.match(cuttingCsv(purchased),/12000|18000|24000/);
for(const invalid of [{oversizePolicy:'invented'},{longStockLengths:[NaN]},{longStockLengths:[-1]},{longStockLengths:[100001]},{kerf:6000}])assert.throws(()=>cuttingPlan(r,invalid));
const saved=structuredClone(r);saved.structure.cfg.cuttingOptions=options;assert.throws(()=>assertIntegrity(designIntegrity(r),designIntegrity(saved)));
console.log('PASS procurement conservation, length choices, unresolved quantities, support/hole handoff, no invented hardware, restored options and invalid inputs');
