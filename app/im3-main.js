(function(){
'use strict';
const model=window.IM3Model;
const byId=id=>document.getElementById(id);
const panel=byId('im3Lab');
const steppers=[...panel.querySelectorAll('[data-im3-step]')];
const palette={
 paper:'#132025', grid:'#36494e', ink:'#e1eded', black:'#070c10',
 blue:'#7cb7ff', maroon:'#dc7896', gold:'#ffc857', shade:'#a8b4b831'
};
const statuses={
 compression:'Interferentes cerca de la compresión: aquí las rectas ya no valen.',
 limit:'El IM3 está justo en el límite: es el IIP3 mínimo para estos interferentes.',
 pass:'El IM3 queda por debajo del límite: la señal se recibe bien.',
 fail:'El IM3 supera el límite: 1 dB más de interferente son 3 dB más de IM3.'
};
let params=model.defaults;

function stroke(ctx,points,color,width=1,dash=[]){
 ctx.beginPath();
 ctx.moveTo(...points[0]);
 for(const point of points.slice(1))ctx.lineTo(...point);
 ctx.strokeStyle=color;
 ctx.lineWidth=width;
 ctx.setLineDash(dash);
 ctx.stroke();
 ctx.setLineDash([]);
}

function trace(ctx,points,color,width=2){
 if(color===palette.black)stroke(ctx,points,palette.ink,width+2);
 stroke(ctx,points,color,width);
}

function label(ctx,text,x,y,{align='left',color=palette.ink,size=12,backdrop=false}={}){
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

function dot(ctx,x,y,radius,fill,outline){
 ctx.beginPath();
 ctx.arc(x,y,radius,0,2*Math.PI);
 ctx.fillStyle=fill;
 ctx.fill();
 if(outline){
  ctx.strokeStyle=outline;
  ctx.lineWidth=2;
  ctx.stroke();
 }
}

function graph(id,xRange,yRange,{footer=42,header=30,gutter=44}={}){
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
 const left=gutter,right=width-13,top=header,bottom=height-footer;
 const x=value=>left+(value-xRange[0])/(xRange[1]-xRange[0])*(right-left);
 const y=value=>bottom-(value-yRange[0])/(yRange[1]-yRange[0])*(bottom-top);
 return {ctx,x,y,left,right,top,bottom,width,height};
}

function tick(value){
 return (value>0?'+':'')+String(value).replace('-','−');
}

function axes(plot,xTicks,yTicks,xTitle,yTitle){
 const {ctx,x,y,left,right,top,bottom,width,height}=plot;
 for(const value of yTicks){
  stroke(ctx,[[left,y(value)],[right,y(value)]],palette.grid);
  label(ctx,tick(value),left-6,y(value),{align:'right',size:11});
 }
 for(const [value,text] of xTicks){
  stroke(ctx,[[x(value),top],[x(value),bottom]],palette.grid);
  label(ctx,text,x(value),bottom+13,{align:'center',size:11});
 }
 stroke(ctx,[[left,top],[left,bottom],[right,bottom]],palette.ink);
 label(ctx,xTitle,(left+right)/2,height-10,{align:'center',size:11});
 if(yTitle)label(ctx,yTitle,width/2,13,{align:'center'});
}

function clipGraph({ctx,left,right,top,bottom}){
 ctx.save();
 ctx.beginPath();
 ctx.rect(left,top,right-left,bottom-top);
 ctx.clip();
}

function drawTransfer(result){
 const plot=graph('im3Transfer',[-70,10],[-120,10]);
 const {ctx,x,y,left,right,top,bottom}=plot;
 const xTicks=[-70,-50,-30,-10,10].map(value=>[value,tick(value)]);
 axes(plot,xTicks,[-120,-100,-80,-60,-40,-20,0,10],'interferer power Pᵢₙₜ (dBm)','output power, referred to input (dBm)');
 const compression=x(result.compressionStart);
 ctx.fillStyle=palette.shade;
 ctx.fillRect(compression,top,right-compression,bottom-top);
 clipGraph(plot);
 stroke(ctx,[[left,y(model.limit)],[right,y(model.limit)]],palette.gold,1.5,[6,4]);
 trace(ctx,[[x(-70),y(-70)],[x(10),y(10)]],palette.black);
 stroke(ctx,[[x(-70),y(3*-70-2*params.iip3)],[x(10),y(3*10-2*params.iip3)]],palette.blue,2);
 const inputX=x(params.pint);
 stroke(ctx,[[inputX,y(params.pint)],[inputX,y(result.pim3)]],palette.ink,1,[2,4]);
 dot(ctx,inputX,y(params.pint),4,palette.maroon);
 dot(ctx,inputX,y(result.pim3),4,result.complies?palette.black:palette.maroon,result.complies?palette.ink:null);
 ctx.restore();
 dot(ctx,x(params.iip3),y(params.iip3),5,palette.paper,palette.maroon);
 label(ctx,'IIP3',x(params.iip3)-9,y(params.iip3)-10,{align:'right',color:palette.maroon,backdrop:true});
 label(ctx,'compression',right-6,top+14,{align:'right',size:11,backdrop:true});
 label(ctx,'limit Pₛ − CCRR',right-6,y(model.limit)-9,{align:'right',color:palette.gold,backdrop:true});
}

function drawSpectrum(result){
 const plot=graph('im3Spectrum',[-1.4,11],[-110,-10],{footer:58});
 const {ctx,x,y,top,bottom}=plot;
 const xTicks=[[0,'f₀'],[3,'f₁'],[6,'f₂'],[9,'2f₂ − f₁']];
 axes(plot,xTicks,[-110,-90,-70,-50,-30,-10],'frequency (3 MHz steps)','power (dBm)');
 for(const offset of [3,6,9]){
  label(ctx,'f₀ + '+offset+' MHz',x(offset),bottom+29,{align:'center',size:10});
 }
 clipGraph(plot);
 ctx.fillStyle='#7cb7ff26';
 ctx.fillRect(x(-.5),top,x(.5)-x(-.5),bottom-top);
 const wanted=[
  [x(-.5),bottom],[x(-.32),y(model.ps)],[x(.32),y(model.ps)],[x(.5),bottom]
 ];
 ctx.fillStyle='#7cb7ff45';
 ctx.beginPath();
 ctx.moveTo(...wanted[0]);
 for(const point of wanted.slice(1))ctx.lineTo(...point);
 ctx.fill();
 stroke(ctx,wanted,palette.blue,1.5);
 for(const offset of [3,6])stroke(ctx,[[x(offset),bottom],[x(offset),y(params.pint)]],palette.maroon,2.5);
 if(result.pim3>=-110){
  trace(ctx,[[x(0),bottom],[x(0),y(result.pim3)]],result.complies?palette.black:palette.maroon);
  trace(ctx,[[x(9),bottom],[x(9),y(result.pim3)]],palette.black);
 }
 stroke(ctx,[[x(-.5),y(model.limit)],[x(.5),y(model.limit)]],palette.gold,1.5,[4,3]);
 ctx.restore();
 label(ctx,'wanted',x(0),y(model.ps)-10,{align:'center',color:palette.blue,backdrop:true});
}

function drawTime(result){
 const plot=graph('im3Time',[0,12],[-1.7,1.7],{header:50,gutter:27});
 const {ctx,x,y,left}=plot;
 axes(plot,[0,3,6,9,12].map(value=>[value,String(value)]),[-1,0,1],'time axis with display frequencies (scaled)','wanted signal after the channel filter');
 const amplitude=Math.min(.6,result.ratio);
 const receivedColor=result.complies?palette.black:palette.maroon;
 const ideal=[],received=[];
 for(let sample=0;sample<=720;sample++){
  const time=sample/60;
  const signal=Math.sin(2*Math.PI*time);
  ideal.push([x(time),y(signal)]);
  received.push([x(time),y(signal+amplitude*Math.sin(2*Math.PI*(1+1/12)*time+.8))]);
 }
 trace(ctx,received,receivedColor);
 stroke(ctx,ideal,palette.blue,1.5,[4,3]);
 stroke(ctx,[[left,33],[left+20,33]],palette.blue,1.5,[4,3]);
 label(ctx,'ideal',left+26,33);
 trace(ctx,[[left+70,33],[left+90,33]],receivedColor);
 label(ctx,'received',left+96,33);
}

function showValue(id,value,unit){
 const locale=window.I18n.language==='es'?'es-ES':'en-GB';
 const formatted=value.toLocaleString(locale,{maximumFractionDigits:1}).replace('-','−');
 byId(id).textContent=formatted+' '+unit;
}

function updateReadings(result){
 showValue('im3Pint',params.pint,'dBm');
 showValue('im3Iip3',params.iip3,'dBm');
 showValue('im3Power',result.pim3,'dBm');
 showValue('im3Limit',model.limit,'dBm');
 showValue('im3Margin',result.margin,'dB');
 byId('im3MarginReading').classList.toggle('im3-negative',!result.complies);
 const status=result.compression?'compression':result.margin>=0&&result.margin<=.5?'limit':result.complies?'pass':'fail';
 const notice=byId('im3Notice');
 const message=window.I18n.t(statuses[status]);
 if(notice.textContent!==message)notice.textContent=message;
 notice.dataset.status=status;
 for(const button of steppers){
  const {im3Step:key,direction}=button.dataset;
  button.setAttribute('aria-disabled',String(model.step(params,key,Number(direction))[key]===params[key]));
 }
}

function render(){
 if(panel.hidden||byId('meritLab').hidden)return;
 const result=model.calculate(params);
 updateReadings(result);
 drawTransfer(result);
 drawSpectrum(result);
 drawTime(result);
}

function setParams(next){
 params=next;
 render();
}

for(const button of steppers){
 button.addEventListener('click',()=>{
  if(button.getAttribute('aria-disabled')==='true')return;
  const {im3Step:key,direction}=button.dataset;
  setParams(model.step(params,key,Number(direction)));
 });
}
byId('im3Ble').addEventListener('click',()=>setParams(model.defaults));
byId('im3Chip').addEventListener('click',()=>setParams(model.chip));
window.addEventListener('resize',render);
window.IM3Lab={render,reset:()=>setParams(model.defaults)};
})();
