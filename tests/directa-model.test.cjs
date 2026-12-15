const assert=require('node:assert/strict');
const {defaults,ideal,calculate,step,branchSteps,dcSteps}=require('../app/directa-model.js');
const hartley=require('../app/hartley-model.js');

function near(actual,expected,tolerance=.05){
 assert.ok(Math.abs(actual-expected)<=tolerance,`Expected ${actual} within ${tolerance} of ${expected}`);
}

for(const [gainPercent,phaseDegrees,dcPercent,subtractDc,expected] of [
 [0,0,0,false,0],[1,1,0,false,1],[10,10,0,false,10],
 [0,0,20,false,20],[0,0,20,true,0]
]){
 const result=calculate({gainPercent,phaseDegrees,dcPercent,subtractDc});
 near(result.evm,expected);
 assert.equal(result.roundedEvm,expected);
}
assert.equal(ideal.length,16);
assert.deepEqual(calculate().received,ideal);
assert.equal(calculate().evmDb,-Infinity);
assert.equal(calculate().irrDb,Infinity);

for(const gainPercent of [0,1,10,20]){
 for(const phaseDegrees of [0,1,10,20]){
  if(gainPercent===0&&phaseDegrees===0)continue;
  const params={...defaults,gainPercent,phaseDegrees};
  near(calculate(params).irrDb,hartley.calculate(params).irrDb,1e-12);
  const theta=phaseDegrees*Math.PI/180;
  const g=1+gainPercent/100;
  near(calculate(params).alpha.re,(1+g*Math.cos(theta))/2,1e-14);
  near(calculate(params).alpha.im,g*Math.sin(theta)/2,1e-14);
 }
}

const mixed={...defaults,gainPercent:2,phaseDegrees:2,dcPercent:20};
const raw=calculate(mixed);
const corrected=calculate({...mixed,subtractDc:true});
near(raw.alpha.re,corrected.alpha.re,1e-14);
near(raw.alpha.im,corrected.alpha.im,1e-14);
assert.equal(raw.dcEvm,20);
assert.equal(corrected.dcEvm,0);
assert.equal(corrected.evm,corrected.mismatchEvm);
near(raw.evm**2,raw.mismatchEvm**2+(20/Math.hypot(raw.alpha.re,raw.alpha.im))**2,1e-12);
assert.equal(calculate({...defaults,dcPercent:12.54}).meetsTarget,true);
assert.equal(calculate({...defaults,dcPercent:12.56}).meetsTarget,false);

for(const [key,options] of [['gainPercent',branchSteps],['phaseDegrees',branchSteps],['dcPercent',dcSteps]]){
 assert.equal(step(defaults,key,-1)[key],0);
 for(let i=1;i<options.length;i++)assert.equal(step({...defaults,[key]:options[i-1]},key,1)[key],options[i]);
 assert.equal(step({...defaults,[key]:options.at(-1)},key,1)[key],options.at(-1));
}
console.log('Direct conversion checks passed: constellation, least-squares EVM, DC subtraction, Hartley IRR and controls.');
