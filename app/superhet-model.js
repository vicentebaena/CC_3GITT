/*
 * ITU Radio Regulations, Art. 5: Region 1 FM broadcasting, 87.5–108 MHz.
 * https://www.itu.int/en/ITU-R/terrestrial/broadcast/Pages/Bands.aspx
 * B. Razavi, RF Microelectronics, 2nd ed., Prentice Hall, 2012, §4.2.1.
 * Low-side conversion puts RF and its image on opposite sides of LO1, one IF
 * away. The illustrative Butterworth attenuation is 10 log10(1 + r^(2n)),
 * with r = |f − 97.75|/10.6 (fixed) or |f − fRF|/2 (tuned), in MHz.
 * The slide's worst case assumes an image 40 dB above the wanted signal
 * and a minimum C/I of 20 dB, requiring 60 dB of image rejection.
 */
(function(root){
'use strict';
const band=Object.freeze([87.5,108]);
const pIm=40;
const ciMin=20;
const irrReq=pIm+ciMin;
const maxImage=-ciMin;
const defaults=Object.freeze({fRF:100,fIF:10.7,tuned:false,n:8});
const controls={fRF:[...band,10],fIF:[1,20,10],n:[1,12,1]};

function attenuation(f,{fRF,tuned,n}){
 const center=tuned?fRF:97.75;
 const scale=tuned?2:10.6;
 return 10*Math.log10(1+(Math.abs(f-center)/scale)**(2*n));
}

function calculate(params=defaults){
 const {fRF,fIF}=params;
 const fLO1=fRF-fIF;
 const separation=2*fIF;
 const fIM=fRF-separation;
 const imageBand=band.map(edge=>edge-separation);
 const imageInBand=fIM>=band[0]&&fIM<=band[1];
 const irr=attenuation(fIM,params);
 const imageAtIF=pIm-irr;
 return {fLO1,fIM,separation,imageBand,imageInBand,irr,imageAtIF,complies:irr>=irrReq};
}

function step(params,key,direction){
 const [min,max,scale]=controls[key];
 const next=(Math.round(params[key]*scale)+direction)/scale;
 return {...params,[key]:Math.max(min,Math.min(max,next))};
}

function toggleFilter(params){
 const tuned=!params.tuned;
 return {...params,tuned,n:tuned?3:8};
}

const api={band,pIm,ciMin,irrReq,maxImage,defaults,attenuation,calculate,step,toggleFilter};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.SuperhetModel=api;
})(typeof window!=='undefined'?window:globalThis);
