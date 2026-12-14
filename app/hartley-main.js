(function(){
'use strict';
const model=window.HartleyModel;
const byId=id=>document.getElementById(id);
const t=text=>window.I18n.t(text);
const panel=byId('hartleyLab');
const group=byId('architectureLab');
const steppers=[...panel.querySelectorAll('[data-hartley-step]')];
const palette={
 paper:'#132025', grid:'#36494e', ink:'#e1eded', cyan:'#48d6c8',
 maroon:'#dc7896', gold:'#ffc857', blue:'#7cb7ff'
};
let params=model.defaults;

function preparePlot(id){
 const canvas=byId(id);
 const {width,height}=canvas.getBoundingClientRect();
 const ratio=window.devicePixelRatio||1;
 const pixelsWide=Math.round(width*ratio),pixelsHigh=Math.round(height*ratio);
 if(canvas.width!==pixelsWide||canvas.height!==pixelsHigh){
  canvas.width=pixelsWide;
  canvas.height=pixelsHigh;
 }
 const ctx=canvas.getContext('2d');
 ctx.setTransform(ratio,0,0,ratio,0,0);
 ctx.fillStyle=palette.paper;
 ctx.fillRect(0,0,width,height);
 return {ctx,width,height};
}

function line(ctx,points,color,width=1,dash=[]){
 ctx.beginPath();
 ctx.moveTo(...points[0]);
 for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
 ctx.strokeStyle=color;
 ctx.lineWidth=width;
 ctx.setLineDash(dash);
 ctx.stroke();
 ctx.setLineDash([]);
}

function label(ctx,text,x,y,{align='left',size=12,color=palette.ink,backdrop=false}={}){
 ctx.font=size+'px system-ui, sans-serif';
 ctx.textAlign=align;
 ctx.textBaseline='middle';
 if(backdrop){
  const width=ctx.measureText(text).width;
  const left=align==='right'?x-width:align==='center'?x-width/2:x;
  ctx.fillStyle=palette.paper;
  ctx.fillRect(left-3,y-size/2-2,width+6,size+4);
 }
 ctx.fillStyle=color;
 ctx.fillText(text,x,y);
}

function arrow(ctx,x,y,{re,im},scale,color,{width=2,dash=[]}={}){
 const end=[x+re*scale,y-im*scale];
 const angle=Math.atan2(-im,re);
 const tail=Math.min(9,Math.hypot(re,im)*scale/2);
 line(ctx,[[x,y],end],color,width,dash);
 const wing=offset=>[end[0]-tail*Math.cos(angle+offset),end[1]-tail*Math.sin(angle+offset)];
 line(ctx,[wing(-.45),end,wing(.45)],color,width);
}

function circle(ctx,x,y,radius,color,fill=false){
 ctx.beginPath();
 ctx.arc(x,y,radius,0,2*Math.PI);
 if(fill){
  ctx.fillStyle=color;
  ctx.fill();
 }else{
  ctx.strokeStyle=color;
  ctx.lineWidth=1;
  ctx.stroke();
 }
}

function zoomFactor(length){
 // Pick the 1–2–5 magnification whose arrow is closest to 70 px.
 const target=70/length;
 const decade=10**Math.floor(Math.log10(target));
 return [decade,2*decade,5*decade,10*decade].reduce((best,value)=>
  Math.abs(value*length-70)<Math.abs(best*length-70)?value:best);
}

function drawResidue(ctx,cx,cy,scale,imageOut){
 const radius=102;
 circle(ctx,cx,cy,radius,palette.grid);
 line(ctx,[[cx-radius,cy],[cx+radius,cy]],palette.grid);
 line(ctx,[[cx,cy-radius],[cx,cy+radius]],palette.grid);
 const magnitude=Math.hypot(imageOut.re,imageOut.im);
 if(magnitude===0){
  circle(ctx,cx,cy,3,palette.maroon,true);
  label(ctx,'A + C = 0',cx,cy+radius+13,{align:'center',color:palette.maroon});
  return;
 }
 const zoom=zoomFactor(magnitude*scale);
 arrow(ctx,cx,cy,imageOut,scale*zoom,palette.maroon,{width:3});
 label(ctx,'A + C (× '+format(zoom)+')',cx,cy+radius+13,{align:'center',color:palette.maroon});
}

function drawPhasors(result){
 const {ctx,width,height}=preparePlot('hartleyPhasors');
 const stacked=width<=680;
 const panelWidth=stacked?width:width/2;
 const offsetX=stacked?0:panelWidth;
 const offsetY=stacked?176:0;
 const scale=Math.min(225,(panelWidth-70)/1.15);
 const origin=Math.max(26,(panelWidth-1.08*scale)/2);
 const head=origin+result.a.re*scale;
 if(stacked)line(ctx,[[14,offsetY],[width-14,offsetY]],palette.grid);
 else line(ctx,[[offsetX,12],[offsetX,height-12]],palette.grid);

 const wantedBranchY=stacked?72:120;
 const wantedSumY=stacked?125:230;
 label(ctx,t('Señal deseada'),panelWidth/2,23,{align:'center',size:14,color:palette.cyan});
 arrow(ctx,origin,wantedBranchY,result.a,scale,palette.cyan);
 arrow(ctx,head,wantedBranchY,result.wantedC,scale,palette.cyan,{dash:[6,4]});
 label(ctx,'A',origin+(head-origin)/2,wantedBranchY-15,{align:'center'});
 label(ctx,'C',head+result.wantedC.re*scale/2,wantedBranchY-15,{align:'center'});
 arrow(ctx,origin,wantedSumY,result.wantedOut,scale,palette.cyan,{width:3});
 label(ctx,'A + C',origin+result.wantedOut.re*scale/2,wantedSumY-15,{align:'center'});

 label(ctx,t('Señal imagen'),offsetX+panelWidth/2,offsetY+23,{align:'center',size:14,color:palette.maroon});
 const imageOrigin=offsetX+origin;
 const imageHead=offsetX+head;
 const branchY=offsetY+60;
 arrow(ctx,imageOrigin,branchY,result.a,scale,palette.maroon);
 // Offset the return vector for legibility while preserving its direction.
 line(ctx,[[imageHead,branchY],[imageHead,branchY+10]],palette.grid,1,[2,2]);
 arrow(ctx,imageHead,branchY+10,result.imageC,scale,palette.maroon,{dash:[6,4]});
 label(ctx,'A',(imageOrigin+imageHead)/2,branchY-13,{align:'center'});
 label(ctx,'C',imageHead+result.imageC.re*scale/2,branchY+32,{align:'center'});
 drawResidue(ctx,offsetX+panelWidth/2,offsetY+210,scale,result.imageOut);
}

function drawCurve(result){
 const {ctx,width,height}=preparePlot('hartleyCurve');
 const left=43,right=width-17,top=32,bottom=height-42;
 const x=phase=>left+phase*(right-left)/10;
 const y=irr=>bottom-(irr-20)*(bottom-top)/60;
 for(let phase=0;phase<=10;phase+=2){
  line(ctx,[[x(phase),top],[x(phase),bottom]],palette.grid);
  label(ctx,phase+'°',x(phase),bottom+13,{align:'center',size:11});
 }
 for(let irr=20;irr<=80;irr+=10){
  line(ctx,[[left,y(irr)],[right,y(irr)]],palette.grid);
  label(ctx,String(irr),left-7,y(irr),{align:'right',size:11});
 }
 line(ctx,[[left,top],[left,bottom],[right,bottom]],palette.ink);
 label(ctx,'IRR (dB)',left,14);
 label(ctx,t('Error de fase θ'),(left+right)/2,height-10,{align:'center',size:11});

 const points=[];
 for(let sample=0;sample<=300;sample++){
  const phaseDegrees=sample/30;
  const irr=model.calculate({...params,phaseDegrees}).irrDb;
  points.push([x(phaseDegrees),y(Math.min(110,irr))]);
 }
 ctx.save();
 ctx.beginPath();
 ctx.rect(left,top,right-left,bottom-top);
 ctx.clip();
 line(ctx,points,palette.blue,2);
 ctx.restore();
 for(const [db,text,color] of [
  [model.max1473Min,'MAX1473 (mín.)',palette.ink],
  [model.fmTarget,'60 dB: necesarios en el ejemplo de la FM',palette.gold]
 ]){
  line(ctx,[[left,y(db)],[right,y(db)]],color,1.3,[5,4]);
  label(ctx,t(text),right-4,y(db)-10,{align:'right',size:11,color,backdrop:true});
 }
 const markerX=x(params.phaseDegrees),markerY=y(Math.max(20,Math.min(80,result.irrDb)));
 const color=result.meetsTarget?palette.cyan:palette.maroon;
 circle(ctx,markerX,markerY,6,palette.paper,true);
 circle(ctx,markerX,markerY,4.5,color,true);
 if(result.irrDb===Infinity)label(ctx,'∞',markerX+11,markerY+2,{size:15,color,backdrop:true});
}

function format(value){
 const locale=window.I18n.language==='es'?'es-ES':'en-GB';
 return value.toLocaleString(locale,{maximumFractionDigits:1}).replace('-','−');
}

function updateReadings(result){
 byId('hartleyGain').textContent=format(params.gainPercent)+' %';
 byId('hartleyPhase').textContent=format(params.phaseDegrees)+'°';
 byId('hartleyPrecision').textContent=format(.1)+' % · '+format(.1)+'°';
 const irr=format(result.roundedIrr);
 const exact=byId('hartleyExact');
 exact.textContent=irr+' dB';
 exact.dataset.complies=String(result.meetsTarget);
 byId('hartleyApproximation').textContent=format(Math.round(result.approximationDb))+' dB';
 byId('hartleyImage').textContent=format(-result.roundedIrr)+' dB';
 const notice=byId('hartleyNotice');
 let message;
 if(result.irrDb===Infinity){
  message='✓ Ramas idénticas: la imagen se cancela del todo (solo en teoría).';
 }else if(result.meetsTarget){
  message='✓ {value} dB: basta para el ejemplo de la FM, pero exige ramas casi perfectas (o calibrar).';
 }else if(result.roundedIrr>=model.max1473Min){
  message='✗ {value} dB: más que el mínimo del MAX1473 (45 dB), pero no llega a los 60 dB del ejemplo de la FM.';
 }else if(result.roundedIrr>=30){
  message='✗ {value} dB: lo normal sin calibrar (30–40 dB); lejos de los 60 dB del ejemplo de la FM.';
 }else{
  message='✗ {value} dB: la imagen apenas se cancela.';
 }
 const text=t(message).replace('{value}',irr);
 if(notice.textContent!==text)notice.textContent=text;
 notice.dataset.complies=String(result.meetsTarget);
 for(const button of steppers){
  const {hartleyStep:key,direction}=button.dataset;
  button.setAttribute('aria-disabled',String(model.step(params,key,Number(direction))[key]===params[key]));
 }
}

function render(){
 if(panel.hidden||group.hidden)return;
 const result=model.calculate(params);
 updateReadings(result);
 drawPhasors(result);
 drawCurve(result);
}

function setParams(next){
 params=next;
 render();
}

for(const button of steppers){
 button.addEventListener('click',()=>{
  if(button.getAttribute('aria-disabled')==='true')return;
  const {hartleyStep:key,direction}=button.dataset;
  setParams(model.step(params,key,Number(direction)));
 });
}
for(const button of panel.querySelectorAll('[data-hartley-preset]')){
 button.addEventListener('click',()=>{
  const [gainPercent,phaseDegrees]=button.dataset.hartleyPreset.split(',').map(Number);
  setParams({gainPercent,phaseDegrees});
 });
}
window.addEventListener('resize',render);
window.HartleyLab={render,reset:()=>setParams(model.defaults)};
})();
