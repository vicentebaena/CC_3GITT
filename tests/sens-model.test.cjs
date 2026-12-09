const assert=require('node:assert/strict');
const {defaults,bandwidths,modulations,chipNf,calculate,step}=require('../app/sens-model.js');
const uiValue=(value)=>Number(value.toFixed(1));
const initial=calculate();
const qpsk={...defaults,modulation:'QPSK'};
const reference=calculate(qpsk);
assert.equal(uiValue(reference.thermal),-105.1);
assert.equal(uiValue(reference.minimum),-95.6);
assert.equal(uiValue(reference.required),-95.6);
assert.equal(reference.margin,0);
assert.equal(reference.complies,true);
assert.equal(uiValue(initial.minimum),-82.1);

const chip=calculate({...qpsk,nf:chipNf});
assert.equal(uiValue(chip.minimum),-98.4);
assert.equal(chip.margin,2.8);
assert.equal(chip.complies,true);
const worst=calculate({...defaults,nf:15});
assert.equal(uiValue(worst.minimum),-73.1);
assert.equal(worst.margin,-9);
assert.equal(worst.complies,false);
assert.ok(worst.minimum < -70);
assert.equal(calculate({...defaults,bandwidth:1}).thermal,-114);

const low=calculate({bandwidth:1,modulation:'QPSK',nf:chipNf});
const high=calculate({bandwidth:10,modulation:'QPSK',nf:chipNf});
for(const key of ['thermal','floor','minimum','required'])assert.equal(high[key]-low[key],10);
assert.equal(high.margin,low.margin);
for(const modulation of modulations)assert.equal(calculate({...defaults,nf:chipNf,modulation}).margin,2.8);

assert.equal(bandwidths.length,20);
assert.equal(step(defaults,'bandwidth',-1).bandwidth,7.5);
assert.equal(step(defaults,'bandwidth',1).bandwidth,8);
for(const [key,min,max] of [['bandwidth',1,10],['modulation','QPSK','256-QAM'],['nf',0,15]]){
 assert.equal(step({...defaults,[key]:min},key,-1)[key],min);
 assert.equal(step({...defaults,[key]:max},key,1)[key],max);
}
assert.equal(step({...defaults,nf:chipNf},'nf',1).nf,3.5);
assert.equal(step({...defaults,nf:chipNf},'nf',-1).nf,3);
console.log('Sensitivity checks passed: noise, thresholds, margin, bandwidth scaling and control limits.');
