/*
 * Bluetooth Core Specification 6.0, Vol. 6, Part A, §§4.1 and 4.4, Table 4.3:
 * LE 1M reference sensitivity is −70 dBm. The intermodulation test uses a
 * wanted signal 6 dB above reference sensitivity and equal interferers with
 * f0 = 2f1 − f2 and |f2 − f1| = 3, 4 or 5 MHz. Co-channel rejection is 21 dB.
 * https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/Core-60/out/en/low-energy-controller/physical-layer-specification.html
 * TI CC2642R data sheet, Rev. J, §8.10: LE 1M wanted signal at 2402 MHz
 * (−64 dBm), with −42 dBm interferers at 2405 and 2408 MHz. The preset's IIP3
 * is an equivalent value inferred by placing the IM3 product at the limit.
 * https://www.ti.com/lit/ds/symlink/cc2642r.pdf#page=13
 * The compression warning uses IP1dB ≈ IIP3 − 9.6 dB, rounded to 10 dB.
 */
(function(root){
'use strict';
const ps=-64;
const ccrr=21;
const limit=ps-ccrr;
const defaults=Object.freeze({pint:-50,iip3:-32.5});
const chip=Object.freeze({pint:-42,iip3:-20.5});
const bounds={pint:[-70,-20],iip3:[-45,0]};

function iip3Min(pint){
 return pint+(pint-limit)/2;
}

function calculate({pint,iip3}=defaults){
 const pim3=3*pint-2*iip3;
 const margin=limit-pim3;
 const compressionStart=iip3-10;
 return {pim3,margin,complies:margin>=0,compressionStart,compression:pint>compressionStart,ratio:10**((pim3-ps)/20)};
}

function step(params,key,direction){
 const [min,max]=bounds[key];
 const value=params[key];
 const next=direction>0?Math.floor(value)+1:Math.ceil(value)-1;
 return {...params,[key]:Math.max(min,Math.min(max,next))};
}

const api={ps,ccrr,limit,defaults,chip,iip3Min,calculate,step};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.IM3Model=api;
})(typeof window!=='undefined'?window:globalThis);
