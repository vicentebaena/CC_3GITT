(function(){
'use strict';
const model=window.DirectaModel;
const byId=id=>document.getElementById(id);
const t=text=>window.I18n.t(text);
const panel=byId('directaLab');
const group=byId('architectureLab');
const steppers=[...panel.querySelectorAll('[data-directa-step]')];
const subtract=byId('directaSubtract');
const palette={
 paper:'#132025',grid:'#36494e',ink:'#e1eded',gray:'#afbbbe',
 maroon:'#dc7896',cyan:'#48d6c8',blue:'#7cb7ff',gold:'#ffc857'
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

function line(ctx,x1,y1,x2,y2,color,dash=[]){
 ctx.beginPath();
 ctx.moveTo(x1,y1);
 ctx.lineTo(x2,y2);
 ctx.strokeStyle=color;
 ctx.setLineDash(dash);
 ctx.stroke();
 ctx.setLineDash([]);
}

function label(ctx,text,x,y,{align='left',size=12,color=palette.ink}={}){
 ctx.font=size+'px system-ui, sans-serif';
 ctx.textAlign=align;
 ctx.textBaseline='middle';
 ctx.fillStyle=color;
 ctx.fillText(text,x,y);
}

function format(value,digits=1){
 const locale=window.I18n.language==='es'?'es-ES':'en-GB';
 return value.toLocaleString(locale,{minimumFractionDigits:digits,maximumFractionDigits:digits}).replace('-','−');
}

function drawConstellation(received){
 const {ctx,width,height}=preparePlot('directaConstellation');
 const bound=4.6;
 const side=Math.min(width,height)-62;
 const left=(width-side)/2,top=(height-side)/2;
 const x=i=>left+(i+bound)*side/(2*bound);
 const y=q=>top+(bound-q)*side/(2*bound);
 for(let tick=-4;tick<=4;tick++){
  const color=tick===0?palette.gray:palette.grid;
  line(ctx,x(tick),top,x(tick),top+side,color);
  line(ctx,left,y(tick),left+side,y(tick),color);
  if(tick%2===0){
   label(ctx,format(tick,0),x(tick),top+side+14,{align:'center',size:11});
   label(ctx,format(tick,0),left-7,y(tick),{align:'right',size:11});
  }
 }
 ctx.strokeStyle=palette.grid;
 ctx.strokeRect(left,top,side,side);
 label(ctx,'I',width-12,y(0),{align:'center'});
 label(ctx,'Q',x(0),top-14,{align:'center'});
 for(const {i,q} of model.ideal){
  ctx.beginPath();
  ctx.arc(x(i),y(q),6,0,2*Math.PI);
  ctx.strokeStyle=palette.gray;
  ctx.stroke();
 }
 const clamp=value=>Math.max(-bound,Math.min(bound,value));
 for(const {i,q} of received){
  ctx.beginPath();
  ctx.arc(x(clamp(i)),y(clamp(q)),3.6,0,2*Math.PI);
  ctx.fillStyle=palette.maroon;
  ctx.fill();
 }
}

function drawEvm(result){
 const {ctx,width,height}=preparePlot('directaEvm');
 const max=25;
 const left=23,right=width-24,top=48,bottom=height-34;
 const x=value=>left+value*(right-left)/max;
 for(let value=0;value<=max;value+=5){
  line(ctx,x(value),top,x(value),bottom,palette.grid);
  label(ctx,value+' %',x(value),bottom+13,{align:'center',size:10});
 }
 const bars=[
  {label:'Desapareamiento I/Q',value:result.mismatchEvm,color:palette.blue,height:9},
  {label:'Continua',value:result.dcEvm,color:palette.gold,height:9},
  {label:'Total',value:result.evm,color:result.meetsTarget?palette.cyan:palette.maroon,height:15}
 ];
 const rowHeight=(bottom-top)/bars.length;
 bars.forEach((bar,index)=>{
  const y=top+index*rowHeight+36;
  const end=x(Math.min(max,bar.value));
  ctx.fillStyle=palette.grid;
  ctx.fillRect(left,y-bar.height/2,right-left,bar.height);
  ctx.fillStyle=bar.color;
  ctx.fillRect(left,y-bar.height/2,end-left,bar.height);
  label(ctx,t(bar.label),left,y-19,{size:11});
  label(ctx,bar.value>max?'> 25 %':format(bar.value)+' %',right,y-19,{align:'right',size:11,color:bar.color});
 });
 Object.entries(model.limits).forEach(([name,limit],index)=>{
  const position=x(limit);
  const labelY=index%2===0?13:29;
  line(ctx,position,top,position,bottom,palette.gray,[3,4]);
  // Keep the labels staggered; short ticks associate them with their thresholds.
  line(ctx,position,labelY+8,position,labelY+13,palette.gray);
  label(ctx,name,position,labelY,{align:'center',size:10,color:palette.gray});
 });
}

function statusMessage(result){
 const evm=result.roundedEvm;
 if(evm===0&&params.subtractDc)return '✓ Continua medida y restada (calibración): la constelación vuelve a su sitio.';
 if(evm===0)return '✓ Ramas idénticas y sin continua: la constelación es perfecta (solo en teoría).';
 if(evm<=model.limits['256-QAM'])return '✓ EVM {value} %: vale hasta para 256-QAM (3,5 %).';
 if(evm<=model.limits['64-QAM'])return '✓ EVM {value} %: vale para 64-QAM (8 %), no para 256-QAM.';
 if(result.meetsTarget)return '✓ EVM {value} %: vale para este 16-QAM (12,5 %), no para 64-QAM.';
 if(evm<=model.limits.QPSK)return '✗ EVM {value} %: no vale para este 16-QAM (12,5 %); solo para QPSK (17,5 %).';
 return '✗ EVM {value} %: ni siquiera vale para QPSK (17,5 %).';
}

function updateReadings(result){
 byId('directaGain').textContent=format(params.gainPercent,0)+' %';
 byId('directaPhase').textContent=format(params.phaseDegrees,0)+'°';
 byId('directaDc').textContent=format(params.dcPercent,0)+' %';
 subtract.setAttribute('aria-pressed',String(params.subtractDc));
 const total=byId('directaTotal');
 total.textContent=format(result.roundedEvm)+' %';
 total.dataset.complies=String(result.meetsTarget);
 byId('directaDb').textContent=format(result.evmDb)+' dB';
 byId('directaIrr').textContent=format(result.irrDb)+' dB';
 const notice=byId('directaNotice');
 const message=t(statusMessage(result)).replace('{value}',format(result.roundedEvm));
 if(notice.textContent!==message)notice.textContent=message;
 notice.dataset.complies=String(result.meetsTarget);
 for(const button of steppers){
  const {directaStep:key,direction}=button.dataset;
  button.setAttribute('aria-disabled',String(model.step(params,key,Number(direction))[key]===params[key]));
 }
}

function render(){
 if(panel.hidden||group.hidden)return;
 const result=model.calculate(params);
 updateReadings(result);
 drawConstellation(result.received);
 drawEvm(result);
}

function setParams(next){
 params=next;
 render();
}

for(const button of steppers){
 button.addEventListener('click',()=>{
  if(button.getAttribute('aria-disabled')==='true')return;
  const {directaStep:key,direction}=button.dataset;
  setParams(model.step(params,key,Number(direction)));
 });
}
for(const button of panel.querySelectorAll('[data-directa-preset]')){
 button.addEventListener('click',()=>{
  const [gainPercent,phaseDegrees,dcPercent]=button.dataset.directaPreset.split(',').map(Number);
  setParams({gainPercent,phaseDegrees,dcPercent,subtractDc:false});
 });
}
subtract.addEventListener('click',()=>setParams({...params,subtractDc:!params.subtractDc}));
window.addEventListener('resize',render);
window.DirectaLab={render,reset:()=>setParams(model.defaults)};
})();
