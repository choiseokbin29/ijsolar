import assert from 'node:assert/strict';
import {productTemplate,validateProduct,productPatch,productFieldPresentation,productFormValue,productStoredValue} from '../web/product-library.mjs';
for(const kind of ['panel','inverter','clamp','bracket','anchor']) {
 const t=productTemplate(kind);t.model='Test';for(const key of Object.keys(t.spec)){assert.ok(productFieldPresentation[key],key);t.spec[key]=productStoredValue(key,'');assert.equal(t.spec[key],null);}
 assert.deepEqual(validateProduct(t),t);
}
const p={...productTemplate('panel'),model:'Test 730W'};p.spec.widthMm=1304;p.spec.lengthMm=2384;p.spec.watts=730;p.spec.railOffset=productStoredValue('railOffset','20');p.spec.betaVoc=productStoredValue('betaVoc','-0.25');assert.equal(p.spec.railOffset,.2);assert.equal(productFormValue('railOffset',.2),'20');assert.equal(productPatch(p).productPanelFields.pvWatts,730);assert.equal(productPatch(p).railOffset,.2);assert.equal(validateProduct(p).spec.voc,null);assert.throws(()=>validateProduct({...p,spec:{...p.spec,railOffset:productStoredValue('railOffset','50')}}));
console.log('PASS five product forms, blank optional values, percentage conversion, panel patch and invalid limit');
