const assert=require('node:assert/strict');
const {defaults,errorSteps,calculate,step}=require('../app/hartley-model.js');

function near(actual,expected,tolerance=.1){
 assert.ok(Math.abs(actual-expected)<=tolerance,`Expected ${actual} within ${tolerance} of ${expected}`);
}

for(const [gainPercent,phaseDegrees,expected] of [
 [1,1,40],[.1,.1,60],[5,0,32.3],[1,0,46],[0,5,27.2]
]){
 const result=calculate({gainPercent,phaseDegrees});
 near(result.irrDb,expected);
 assert.equal(result.imageDb,-result.irrDb);
 const g=1+gainPercent/100;
 const theta=phaseDegrees*Math.PI/180;
 const crossTerm=2*g*Math.cos(theta);
 near(result.irrDb,10*Math.log10((1+g*g+crossTerm)/(1+g*g-crossTerm)),1e-8);
 near(result.imageOut.re,result.a.re+result.imageC.re,1e-15);
 near(result.imageOut.im,result.a.im+result.imageC.im,1e-15);
}

const ideal=calculate();
assert.equal(ideal.irrDb,Infinity);
assert.equal(ideal.approximationDb,Infinity);
assert.equal(ideal.imageDb,-Infinity);
near(Math.hypot(ideal.imageOut.re,ideal.imageOut.im),0,1e-15);
assert.equal(ideal.wantedOut.re,1);

const precision=calculate({gainPercent:.1,phaseDegrees:.1});
assert.ok(precision.irrDb<60);
assert.equal(precision.roundedIrr,60);
assert.equal(precision.meetsTarget,true);
near(precision.approximationDb,precision.irrDb);
assert.equal(calculate({gainPercent:1,phaseDegrees:1}).meetsTarget,false);
assert.equal(calculate({gainPercent:5,phaseDegrees:0}).imageOut.re,-.025);
assert.ok(calculate({gainPercent:0,phaseDegrees:5}).imageOut.im<0);

for(const key of ['gainPercent','phaseDegrees']){
 assert.equal(step(defaults,key,-1)[key],0);
 assert.equal(step({...defaults,[key]:10},key,1)[key],10);
 for(let i=1;i<errorSteps.length;i++){
  assert.equal(step({...defaults,[key]:errorSteps[i-1]},key,1)[key],errorSteps[i]);
  assert.equal(step({...defaults,[key]:errorSteps[i]},key,-1)[key],errorSteps[i-1]);
 }
}
console.log('Hartley checks passed: exact phasors, rejection, approximation, rounded thresholds and control steps.');
