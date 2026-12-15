/*
 * B. Razavi, RF Microelectronics, 2nd ed., 2012, §4.2.3 (Direct-Conversion Receivers).
 * A gain/phase imbalance generates a conjugate image; LO self-mixing contributes
 * a fixed I/Q offset. Display limits are LTE UE transmitter references only,
 * from 3GPP TS 36.101 §6.5.2.1, not receiver conformance requirements.
 */
(function(root){
'use strict';
const levels=[-3,-1,1,3];
const ideal=Object.freeze(levels.flatMap(i=>levels.map(q=>Object.freeze({i,q}))));
const meanPower=10;
const rms=Math.sqrt(meanPower);
const signalEnergy=ideal.length*meanPower;
const defaults=Object.freeze({gainPercent:0,phaseDegrees:0,dcPercent:0,subtractDc:false});
const branchSteps=Object.freeze([0,1,2,5,10,15,20]);
const dcSteps=Object.freeze([0,1,2,5,10,15,20,50]);
const limits=Object.freeze({'256-QAM':3.5,'64-QAM':8,'16-QAM':12.5,QPSK:17.5});

function measure(received){
 let re=0,im=0;
 for(let index=0;index<ideal.length;index++){
  const s=ideal[index],r=received[index];
  re+=r.i*s.i+r.q*s.q;
  im+=r.q*s.i-r.i*s.q;
 }
 // Energy is exactly 160 for the 16 equally weighted symbols.
 const alpha={re:re/signalEnergy,im:im/signalEnergy};
 let errorEnergy=0,fitEnergy=0;
 for(let index=0;index<ideal.length;index++){
  const s=ideal[index],r=received[index];
  const fitI=alpha.re*s.i-alpha.im*s.q;
  const fitQ=alpha.im*s.i+alpha.re*s.q;
  errorEnergy+=(r.i-fitI)**2+(r.q-fitQ)**2;
  fitEnergy+=fitI**2+fitQ**2;
 }
 return {alpha,evm:100*Math.sqrt(errorEnergy/fitEnergy)};
}

function calculate(params=defaults){
 const {gainPercent,phaseDegrees,dcPercent,subtractDc}=params;
 const gain=1+gainPercent/100;
 const theta=phaseDegrees*Math.PI/180;
 const dc=subtractDc?0:(dcPercent/100)*rms/Math.SQRT2;
 const mismatch=ideal.map(({i,q})=>({i,q:gain*(q*Math.cos(theta)+i*Math.sin(theta))}));
 const received=mismatch.map(({i,q})=>({i:i+dc,q:q+dc}));
 const {alpha,evm}=measure(received);
 const mismatchEvm=measure(mismatch).evm;
 const roundedEvm=Math.round(10*evm)/10;
 return {
  received,alpha,evm,roundedEvm,mismatchEvm,dcEvm:subtractDc?0:dcPercent,
  evmDb:20*Math.log10(evm/100),irrDb:-20*Math.log10(mismatchEvm/100),
  meetsTarget:roundedEvm<=limits['16-QAM']
 };
}

function step(params,key,direction){
 const options=key==='dcPercent'?dcSteps:branchSteps;
 const next=options.indexOf(params[key])+direction;
 return {...params,[key]:options[Math.max(0,Math.min(options.length-1,next))]};
}

const api={ideal,defaults,limits,branchSteps,dcSteps,calculate,step};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.DirectaModel=api;
})(typeof window!=='undefined'?window:globalThis);
