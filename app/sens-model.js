/*
 * NorDig Unified Requirements v3.2.2, §3.4.10.4 and Tables 3.10–3.11:
 * −105.1 dBm of thermal noise for 8 MHz extended mode, NF = 6 dB in UHF,
 * Gaussian thresholds for PP2, 32K, GI 1/8 and code rate 1/2.
 * https://nordig.org/wp-content/uploads/2016/03/NorDig-Unified-Requirements-ver.-3.2.2.pdf#page=57
 * Skyworks Si2151 data sheet (2021), Table 1: typical NF = 3.2 dB at 471–870 MHz.
 * https://www.skyworksinc.com/-/media/Skyworks/SL/documents/public/data-shorts/Si2151-short.pdf#page=2
 */
(function(root){
'use strict';
const bandwidths=Object.freeze([1,1.5,2,2.5,3,3.5,4,4.5,5,5.5,6,6.5,7,7.5,7.77,8,8.5,9,9.5,10]);
const thresholds=Object.freeze({QPSK:3.5,'16-QAM':8.7,'64-QAM':13,'256-QAM':17});
const modulations=Object.freeze(Object.keys(thresholds));
const nordigNf=6;
const chipNf=3.2;
const defaults=Object.freeze({bandwidth:7.77,modulation:'256-QAM',nf:nordigNf});

function calculate({bandwidth,modulation,nf}=defaults){
 const thermal=-174+10*Math.log10(bandwidth*1e6);
 const floor=thermal+nf;
 const snr=thresholds[modulation];
 const minimum=floor+snr;
 const required=thermal+nordigNf+snr;
 const margin=nordigNf-nf;
 return {thermal,floor,snr,minimum,required,margin,complies:margin>=0};
}

function step(params,key,direction){
 const value=params[key];
 let next;
 if(key==='nf'){
  const index=direction>0?Math.floor(2*value)+1:Math.ceil(2*value)-1;
  next=Math.max(0,Math.min(15,index/2));
 }else{
  const options=key==='bandwidth'?bandwidths:modulations;
  const index=options.indexOf(value)+direction;
  next=options[Math.max(0,Math.min(options.length-1,index))];
 }
 return {...params,[key]:next};
}

const api={bandwidths,modulations,defaults,chipNf,calculate,step};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.SensModel=api;
})(typeof window!=='undefined'?window:globalThis);
