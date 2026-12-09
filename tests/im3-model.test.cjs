const assert=require('node:assert/strict');
const {ps,ccrr,limit,defaults,chip,iip3Min,calculate,step}=require('../app/im3-model.js');

assert.equal(ps,-64);
assert.equal(ccrr,21);
assert.equal(limit,-85);
const standard=calculate();
assert.equal(standard.pim3,-85);
assert.equal(standard.margin,0);
assert.equal(standard.complies,true);
assert.equal(standard.ratio,10**(-21/20));
assert.equal(iip3Min(-50),-32.5);
assert.equal(calculate(chip).pim3,-85);
assert.equal(iip3Min(-42),-20.5);
assert.equal(calculate({...defaults,pint:defaults.pint+1}).pim3-standard.pim3,3);
assert.equal(calculate({...defaults,iip3:defaults.iip3+1}).pim3-standard.pim3,-2);

const failure=calculate({pint:-50,iip3:-38});
assert.equal(failure.pim3,-74);
assert.equal(failure.margin,-11);
assert.equal(failure.complies,false);
assert.equal(calculate({pint:-42,iip3:-32.5}).compression,true);
assert.equal(standard.compression,false);
assert.equal(calculate({pint:-42,iip3:-32}).compression,false);

for(const [key,min,max] of [['pint',-70,-20],['iip3',-45,0]]){
 assert.equal(step({...defaults,[key]:min},key,-1)[key],min);
 assert.equal(step({...defaults,[key]:max},key,1)[key],max);
 assert.equal(step({...defaults,[key]:min},key,1)[key],min+1);
}
assert.equal(step(defaults,'iip3',-1).iip3,-33);
assert.equal(step(defaults,'iip3',1).iip3,-32);
console.log('IM3 checks passed: BLE and TI presets, slopes, margin, compression, ratio and control limits.');
