(function(){
'use strict';
const model=window.SensModel;
const byId=id=>document.getElementById(id);
const panel=byId('sensLab');
const canvas=byId('sensPlot');
const ctx=canvas.getContext('2d');
const steppers=[...panel.querySelectorAll('[data-sens-step]')];
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
const palette={
 paper:'#132025', grid:'#36494e', ink:'#e1eded', thermal:'#a8b4b8',
 floor:'#070c10', minimum:'#c45676', cyan:'#48d6c8', gold:'#ffc857'
};
const levels=['thermal','floor','minimum','required'];
let params=model.defaults;
let displayed=model.calculate(params);
let frame;

function format(value,minDigits=1,maxDigits=minDigits,language=window.I18n.language){
 const locale=language==='es'?'es-ES':'en-GB';
 return value.toLocaleString(locale,{minimumFractionDigits:minDigits,maximumFractionDigits:maxDigits}).replace('-','−');
}

function line(x1,y1,x2,y2,color,width=1,dash=[]){
 ctx.beginPath();
 ctx.moveTo(x1,y1);
 ctx.lineTo(x2,y2);
 ctx.strokeStyle=color;
 ctx.lineWidth=width;
 ctx.setLineDash(dash);
 ctx.stroke();
 ctx.setLineDash([]);
}

function label(x,y,parts,color,{right=false,background=true}={}){
 const baseFont='13px system-ui, sans-serif';
 const subFont='10px system-ui, sans-serif';
 const widths=parts.map(part=>{
  ctx.font=typeof part==='string'?baseFont:subFont;
  return ctx.measureText(typeof part==='string'?part:part.sub).width;
 });
 const width=widths.reduce((sum,w)=>sum+w,0);
 let left=right?x-width:x;
 if(background){
  ctx.fillStyle=palette.paper;
  ctx.fillRect(left-3,y-9,width+6,19);
 }
 ctx.fillStyle=color;
 ctx.textBaseline='middle';
 parts.forEach((part,index)=>{
  const sub=typeof part!=='string';
  ctx.font=sub?subFont:baseFont;
  ctx.fillText(sub?part.sub:part,left,y+(sub?4:0));
  left+=widths[index];
 });
}

function arrow(x,top,bottom,parts){
 const height=bottom-top;
 if(height<1)return;
 line(x,top,x,bottom,palette.cyan,1.3);
 if(height<36)return;
 for(const [tip,direction] of [[top,1],[bottom,-1]]){
  line(x,tip,x-4,tip+direction*5,palette.cyan,1.3);
  line(x,tip,x+4,tip+direction*5,palette.cyan,1.3);
 }
 label(x+9,(top+bottom)/2,parts,palette.cyan);
}

function draw(result){
 if(panel.hidden)return;
 const {width,height}=canvas.getBoundingClientRect();
 const ratio=window.devicePixelRatio||1;
 const pixelsWide=Math.round(width*ratio),pixelsHigh=Math.round(height*ratio);
 if(canvas.width!==pixelsWide||canvas.height!==pixelsHigh){
  canvas.width=pixelsWide;
  canvas.height=pixelsHigh;
 }
 ctx.setTransform(ratio,0,0,ratio,0,0);
 ctx.fillStyle=palette.paper;
 ctx.fillRect(0,0,width,height);
 const left=47,right=width-9,top=39,bottom=height-22;
 const y=power=>top+(-70-power)*(bottom-top)/45;
 label(7,17,['power (dBm)'],palette.ink,{background:false});
 for(let power=-115;power<=-70;power+=5){
  line(left,y(power),right,y(power),palette.grid);
  label(left-7,y(power),[String(power).replace('-','−')],palette.ink,{right:true,background:false});
 }
 line(left,top,left,bottom,palette.grid);
 const x1=left+10;
 const x2=left+Math.min(120,(right-left)*.29);
 line(left,y(result.required),right,y(result.required),palette.gold,1.4,[7,5]);
 for(const level of ['thermal','floor','minimum']){
  if(level==='floor')line(x1,y(result.floor),x2,y(result.floor),palette.ink,5);
  line(x1,y(result[level]),x2,y(result[level]),palette[level],3);
 }
 const arrowX=x1+(x2-x1)*.35;
 arrow(arrowX,y(result.floor),y(result.thermal),['+NF = '+format(result.floor-result.thermal,1,1,'en')+' dB']);
 arrow(arrowX,y(result.minimum),y(result.floor),['+SNR',{sub:'min'},' = '+format(result.minimum-result.floor,1,1,'en')+' dB']);
 const captions=[
  {y:y(result.minimum),parts:['sensitivity S',{sub:'min'}],color:palette.minimum},
  {y:y(result.floor),parts:['noise floor'],color:palette.ink},
  {y:y(result.thermal),parts:['thermal noise kT',{sub:'0'},'B'],color:palette.thermal}
 ];
 const gap=20;
 for(let i=1;i<captions.length;i++)captions[i].y=Math.max(captions[i].y,captions[i-1].y+gap);
 captions[2].y=Math.min(captions[2].y,height-12);
 for(let i=1;i>=0;i--)captions[i].y=Math.min(captions[i].y,captions[i+1].y-gap);
 const requiredY=y(result.required);
 const above=requiredY<=y(result.minimum);
 let requiredLabelY=requiredY+(above?-12:12);
 while(width<385&&captions.some(caption=>Math.abs(caption.y-requiredLabelY)<gap)){
  requiredLabelY+=above?-gap:gap;
 }
 label(right-3,requiredLabelY,['NorDig: '+format(result.required,1,1,'en')+' dBm'],palette.gold,{right:true});
 for(const caption of captions)label(x2+7,caption.y,caption.parts,caption.color);
}

function updateReadings(result){
 byId('sensBandwidth').textContent=format(params.bandwidth,0,2)+' MHz';
 byId('sensModulation').textContent=params.modulation;
 byId('sensNf').textContent=format(params.nf)+' dB';
 for(const [id,key,unit] of [
  ['sensThermal','thermal','dBm'],['sensFloor','floor','dBm'],['sensSnr','snr','dB'],
  ['sensMinimum','minimum','dBm'],['sensRequired','required','dBm'],['sensMargin','margin','dB']
 ]){
  byId(id).textContent=format(result[key])+' '+unit;
 }
 const notice=byId('sensNotice');
 notice.classList.toggle('sens-fail',!result.complies);
 byId('sensPass').hidden=!result.complies;
 byId('sensFail').hidden=result.complies;
 for(const button of steppers){
  const {sensStep:key,direction}=button.dataset;
  button.setAttribute('aria-disabled',String(model.step(params,key,Number(direction))[key]===params[key]));
 }
}

function render(){
 if(panel.hidden)return;
 updateReadings(model.calculate(params));
 draw(displayed);
}

function setParams(next,animate=true){
 params=next;
 const target=model.calculate(params);
 updateReadings(target);
 cancelAnimationFrame(frame);
 if(!animate||reducedMotion.matches){
  displayed=target;
  draw(target);
  return;
 }
 const start=displayed;
 const started=performance.now();
 function tick(now){
  if(panel.hidden)return;
  const progress=Math.min(1,(now-started)/450);
  const eased=1-(1-progress)**3;
  displayed=Object.fromEntries(levels.map(key=>[key,start[key]+eased*(target[key]-start[key])]));
  draw(displayed);
  if(progress<1)frame=requestAnimationFrame(tick);
 }
 frame=requestAnimationFrame(tick);
}

for(const button of steppers){
 button.addEventListener('click',()=>{
  if(button.getAttribute('aria-disabled')==='true')return;
  const {sensStep,direction}=button.dataset;
  setParams(model.step(params,sensStep,Number(direction)));
 });
}
byId('sensNordig').addEventListener('click',()=>setParams(model.defaults));
byId('sensChip').addEventListener('click',()=>setParams({...params,nf:model.chipNf}));
window.addEventListener('resize',()=>draw(displayed));
window.SensLab={render,reset:()=>setParams(model.defaults,false)};
})();
