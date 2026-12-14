/*
 * B. Razavi, RF Microelectronics, 2nd ed., 2012, §4.2.4.
 * Low-side Hartley receiver with unit wanted and image inputs. The Q branch
 * has gain 1 + epsilon and LO phase error theta. At positive IF after its
 * 90° shift, the wanted and image phasors have opposite signs.
 * The MAX1473 data sheet (Mixer, p. 9) specifies 45 dB minimum image rejection:
 * https://www.analog.com/media/en/technical-documentation/data-sheets/MAX1473.pdf#page=9
 */
(function(root){
'use strict';
const errorSteps=Object.freeze([0,.1,.2,.5,1,2,3,5,10]);
const defaults=Object.freeze({gainPercent:0,phaseDegrees:0});
const fmTarget=60;
const max1473Min=45;

function calculate({gainPercent,phaseDegrees}=defaults){
 const epsilon=gainPercent/100;
 const theta=phaseDegrees*Math.PI/180;
 const g=1+epsilon;
 const a={re:.5,im:0};
 const qReal=g*Math.cos(theta)/2;
 const qImaginary=-g*Math.sin(theta)/2;
 const wantedC={re:qReal,im:qImaginary};
 const imageC={re:-qReal,im:qImaginary};
 const wantedOut={re:a.re+wantedC.re,im:wantedC.im};
 // Use 1 − cos(theta) = 2 sin²(theta/2) to avoid cancellation near ideal.
 const imageOut={re:g*Math.sin(theta/2)**2-epsilon/2,im:imageC.im};
 const wantedMagnitude=Math.hypot(wantedOut.re,wantedOut.im);
 const imageMagnitude=Math.hypot(imageOut.re,imageOut.im);
 const irrDb=20*Math.log10(wantedMagnitude/imageMagnitude);
 const approximationDb=10*Math.log10(4/(epsilon**2+theta**2));
 const roundedIrr=Math.round(irrDb);
 return {
  a,wantedC,imageC,wantedOut,imageOut,irrDb,approximationDb,roundedIrr,
  imageDb:-irrDb,meetsTarget:roundedIrr>=fmTarget
 };
}

function step(params,key,direction){
 const index=errorSteps.indexOf(params[key]);
 const next=Math.max(0,Math.min(errorSteps.length-1,index+direction));
 return {...params,[key]:errorSteps[next]};
}

const api={errorSteps,defaults,fmTarget,max1473Min,calculate,step};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.HartleyModel=api;
})(typeof window!=='undefined'?window:globalThis);
