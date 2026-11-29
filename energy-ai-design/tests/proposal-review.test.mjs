import assert from 'node:assert/strict';
import {proposalReview} from '../web/proposal-review.mjs';
import {publishElectricalResult} from '../web/electrical-plan.mjs';
import {publishEnergyResult} from '../web/solar-energy.mjs';
const r={designRevision:10};let p=proposalReview(r);assert.match(p.html,/현재 설계 재계산 필요/);assert.equal(p.data.submissionStatus,'not-submitted');
publishEnergyResult({designRevision:10,coverage:{start:'a',end:'b',annual:false,hours:2},capacityKw:1,totals:{unshadedKwh:2,shadedKwh:1,lossKwh:1,lossFraction:.5},monthly:[]});
p=proposalReview(r);assert.match(p.html,/연간 환산 없음/);assert.equal(p.data.energy.totals.shadedKwh,1);assert.equal(proposalReview({designRevision:11}).data.energy,null);
publishEnergyResult(null);publishElectricalResult(null);console.log('proposal-review: missing results, partial period, same revision and stale exclusion passed');
