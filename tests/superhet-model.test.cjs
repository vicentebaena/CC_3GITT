const assert=require('node:assert/strict');
const {band,defaults,irrReq,maxImage,calculate,step,toggleFilter}=require('../app/superhet-model.js');

function near(actual,expected,tolerance=.1){
 assert.ok(Math.abs(actual-expected)<=tolerance,`Expected ${actual} within ${tolerance} of ${expected}`);
}

const initial=calculate();
near(initial.fLO1,89.3);
near(initial.fIM,78.6);
near(initial.irr,41.1);
assert.equal(initial.complies,false);
near(initial.imageBand[0],66.1);
near(initial.imageBand[1],86.6);
assert.equal(initial.imageAtIF,40-initial.irr);
assert.equal(irrReq,60);
assert.equal(maxImage,-20);

for(const [fRF,fIF,n,fIM,irr,complies] of [
 [87.5,10.7,8,66.1,76,true],
 [108,10.7,8,86.6,5.1,false],
 [108,10.7,20,86.6,9.3,false],
 [108,20,8,68,71.7,true]
]){
 const result=calculate({...defaults,fRF,fIF,n});
 near(result.fIM,fIM);
 near(result.irr,irr);
 assert.equal(result.complies,complies);
}
for(const fRF of [87.5,100,108]){
 const result=calculate({...defaults,fRF,tuned:true,n:3});
 near(result.irr,61.8);
 assert.equal(result.complies,true);
}
assert.equal(calculate({...defaults,fIF:5}).imageInBand,true);
assert.equal(calculate({...defaults,fRF:89.5,fIF:1}).imageInBand,true);
assert.equal(calculate({...defaults,fRF:89.4,fIF:1}).imageInBand,false);
assert.equal(calculate({...defaults,fRF:108,fIF:17.6}).complies,false);
assert.equal(calculate({...defaults,fRF:108,fIF:17.7}).complies,true);

for(const [key,min,max,increment] of [['fRF',...band,.1],['fIF',1,20,.1],['n',1,12,1]]){
 assert.equal(step({...defaults,[key]:min},key,-1)[key],min);
 assert.equal(step({...defaults,[key]:max},key,1)[key],max);
 assert.equal(step({...defaults,[key]:min},key,1)[key],min+increment);
}
assert.deepEqual(toggleFilter({...defaults,n:12}),{...defaults,tuned:true,n:3});
assert.deepEqual(toggleFilter({...defaults,tuned:true,n:9}),defaults);
console.log('Superhet checks passed: image frequencies, fixed and tuned rejection, IF threshold, and bounded controls.');
