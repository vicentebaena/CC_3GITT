(function(){
'use strict';
const model=window.SuperhetModel;
const byId=id=>document.getElementById(id);
const panel=byId('architectureLab');
const sweepButton=byId('superhetSweep');
const filterButton=byId('superhetFilter');
const steppers=[...panel.querySelectorAll('[data-superhet-step]')];
const stations=[88.3,90.2,92.4,94.1,95.8,98.4,100.8,103,105.2,107.1];
const palette={
 paper:'#132025', grid:'#36494e', ink:'#e1eded', gray:'#afbbbe',
 black:'#080d10', cyan:'#48d6c8', maroon:'#dc7896', band:'#dce4e52b'
};
let params=model.defaults;
let sweepTimer;

function line(ctx,points,color,width=1,dash=[]){
 ctx.beginPath();
 ctx.moveTo(...points[0]);
 for(const point of points.slice(1))ctx.lineTo(...point);
 ctx.strokeStyle=color;
 ctx.lineWidth=width;
 ctx.setLineDash(dash);
 ctx.stroke();
 ctx.setLineDash([]);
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

function signed(value){
 return (value>0?'+':'')+String(value).replace('-','−');
}

function preparePlot(id,footer){
 const canvas=byId(id);
 const {width,height}=canvas.getBoundingClientRect();
 const ratio=devicePixelRatio||1;
 const pixelsWide=Math.round(width*ratio),pixelsHigh=Math.round(height*ratio);
 if(canvas.width!==pixelsWide||canvas.height!==pixelsHigh){
  canvas.width=pixelsWide;
  canvas.height=pixelsHigh;
 }
 const ctx=canvas.getContext('2d');
 ctx.setTransform(ratio,0,0,ratio,0,0);
 ctx.fillStyle=palette.paper;
 ctx.fillRect(0,0,width,height);
 const left=39,right=width-15,top=32,bottom=height-footer;
 const y=level=>top+(50-level)*(bottom-top)/130;
 return {ctx,left,right,top,bottom,y,width,height};
}

function levelAxis({ctx,left,right,top,bottom,y}){
 label(ctx,'level (dB re wanted)',left,14);
 for(const level of [-80,-60,-40,-20,0,20,40,50]){
  line(ctx,[[left,y(level)],[right,y(level)]],palette.grid);
  label(ctx,signed(level),left-6,y(level),{align:'right',size:10});
 }
 line(ctx,[[left,top],[left,bottom],[right,bottom]],palette.ink);
}

function usePlotClip({ctx,left,right,top,bottom}){
 ctx.save();
 ctx.beginPath();
 ctx.rect(left,top,right-left,bottom-top);
 ctx.clip();
}

function bracket(ctx,x1,x2,y,color){
 line(ctx,[[x1,y-4],[x1,y],[x2,y],[x2,y-4]],color,1.4);
}

function ifBracket(ctx,x1,x2,y){
 bracket(ctx,x1,x2,y,palette.ink);
 const middle=(x1+x2)/2;
 label(ctx,'f',middle-4,y+11,{align:'center'});
 label(ctx,'IF',middle+3,y+14,{align:'center',size:9});
}

function drawRF(result){
 const plot=preparePlot('superhetRFPlot',105);
 const {ctx,left,right,top,bottom,y,width,height}=plot;
 const x=f=>left+(f-40)*(right-left)/75;
 const [bandLow,bandHigh]=model.band;
 const narrow=width<440;
 ctx.fillStyle=palette.band;
 ctx.fillRect(x(bandLow),top,x(bandHigh)-x(bandLow),bottom-top);
 levelAxis(plot);
 for(let freq=40;freq<=115;freq+=5){
  const position=x(freq);
  line(ctx,[[position,top],[position,bottom+4]],palette.grid);
  if(narrow){
   ctx.save();
   ctx.translate(position,bottom+8);
   ctx.rotate(-Math.PI/2);
   label(ctx,String(freq),0,0,{align:'right',size:10});
   ctx.restore();
  }else label(ctx,String(freq),position,bottom+13,{align:'center',size:11});
 }
 usePlotClip(plot);
 for(const freq of stations){
  if(Math.abs(Math.round(freq*10)-Math.round(params.fRF*10))>=4){
   line(ctx,[[x(freq),bottom],[x(freq),y(-6)]],palette.gray,2);
  }
 }
 const curve=[];
 for(let i=0;i<=300;i++){
  const f=40+i/4;
  curve.push([x(f),y(-model.attenuation(f,params))]);
 }
 line(ctx,curve,palette.maroon,2,[6,4]);
 line(ctx,[[x(params.fRF),bottom],[x(params.fRF),y(0)]],palette.cyan,3);
 line(ctx,[[x(result.fIM),bottom],[x(result.fIM),y(model.pIm)]],palette.maroon,3);
 const lo=x(result.fLO1);
 const loTip=y(26);
 const arrow=[[lo,bottom],[lo,loTip],[lo-4,loTip+6],[lo,loTip],[lo+4,loTip+6]];
 line(ctx,arrow,palette.ink,3.8);
 line(ctx,arrow,palette.black,2);
 ctx.restore();
 label(ctx,'FM band',(x(bandLow)+x(bandHigh))/2,y(-67),{align:'center',size:11,backdrop:true});
 // Anchor the caption on the lower-frequency skirt, also for shallow filters.
 const captionLevel=-Math.min(25,model.attenuation(40,params)*.65);
 const [filterX,filterY]=curve.find(point=>point[1]<=y(captionLevel));
 const captionOnLeft=filterX-left>90;
 label(ctx,params.tuned?'IR filter (tuned)':'IR filter (fixed)',filterX+(captionOnLeft?-4:4),filterY-12,{
  align:captionOnLeft?'right':'left',color:palette.maroon,size:11,backdrop:true
 });
 label(ctx,'image',x(result.fIM),y(model.pIm)-9,{align:'center',color:palette.maroon,backdrop:true});
 label(ctx,'LO1',lo,loTip-9,{align:'center',backdrop:true});
 label(ctx,'wanted',x(params.fRF),y(0)-9,{align:'center',color:palette.cyan,backdrop:true});
 const measureRow=bottom+31;
 const short=x(params.fRF)-lo<32;
 ifBracket(ctx,x(result.fIM),lo,measureRow);
 ifBracket(ctx,lo,x(params.fRF),measureRow+(short?20:0));
 const imageRow=bottom+73;
 bracket(ctx,x(result.imageBand[0]),x(result.imageBand[1]),imageRow,palette.maroon);
 label(ctx,'images of all channels',(x(result.imageBand[0])+x(result.imageBand[1]))/2,imageRow+10,{align:'center',color:palette.maroon,size:11});
 label(ctx,'f (MHz)',(left+right)/2,height-10,{align:'center',size:11});
}

function drawIF(result){
 const plot=preparePlot('superhetIFPlot',47);
 const {ctx,left,right,bottom,y,height}=plot;
 levelAxis(plot);
 const wantedX=left+(right-left)*.29;
 const imageX=left+(right-left)*.72;
 const imageColor=result.complies?palette.gray:palette.maroon;
 line(ctx,[[wantedX,bottom],[wantedX,y(0)]],palette.cyan,12);
 if(result.imageAtIF>=-80){
  line(ctx,[[imageX,bottom],[imageX,y(result.imageAtIF)]],imageColor,12);
 }else{
  label(ctx,'↓ '+signed(Number(result.imageAtIF.toFixed(1)))+' dB',imageX,bottom-12,{align:'center',color:imageColor,size:11});
 }
 const threshold=[[left,y(model.maxImage)],[right,y(model.maxImage)]];
 line(ctx,threshold,palette.ink,3,[5,4]);
 line(ctx,threshold,palette.black,1.6,[5,4]);
 label(ctx,'max. image (wanted − C/I min)',right-3,y(model.maxImage)-11,{align:'right',size:10,backdrop:true});
 label(ctx,'wanted',wantedX,bottom+12,{align:'center',color:palette.cyan,size:11});
 label(ctx,'image',imageX,bottom+12,{align:'center',color:imageColor,size:11});
 label(ctx,'IF output (both at the same frequency)',(left+right)/2,height-10,{align:'center',size:10});
}

function number(value,digits=1){
 const locale=window.I18n.language==='es'?'es-ES':'en-GB';
 return value.toLocaleString(locale,{minimumFractionDigits:digits,maximumFractionDigits:digits});
}

function setText(element,value){
 if(element.textContent!==value)element.textContent=value;
}

function updateReadings(result){
 const t=window.I18n.t;
 const {fRF,fIF,n,tuned}=params;
 setText(byId('superhetRF'),number(fRF)+' MHz');
 setText(byId('superhetIF'),number(fIF)+' MHz');
 setText(byId('superhetOrder'),String(n));
 setText(byId('superhetIfPreset'),number(10.7)+' MHz');
 setText(byId('superhetLO'),number(result.fLO1)+' MHz');
 setText(byId('superhetImage'),number(result.fIM)+' MHz');
 setText(byId('superhetSeparation'),number(result.separation)+' MHz '+t('(banda: {value} MHz)').replace('{value}',number(model.band[1]-model.band[0])));
 const rejection=byId('superhetRejection');
 const irr=number(result.irr);
 setText(rejection,irr+' dB '+t('(mín. 60 dB)'));
 rejection.dataset.complies=String(result.complies);
 const inBandFixed=!tuned&&result.imageInBand;
 const message=inBandFixed?'✗ La imagen cae dentro de la banda FM: un filtro IR fijo no puede quitarla.':
  result.complies?'✓ El filtro IR atenúa la imagen {value} dB: suficiente.':'✗ El filtro IR solo atenúa la imagen {value} dB: no basta.';
 const notice=byId('superhetNotice');
 setText(notice,t(message).replace('{value}',irr));
 notice.dataset.complies=String(!inBandFixed&&result.complies);
 setText(filterButton,t(tuned?'Filtro IR: sintonizado':'Filtro IR: fijo'));
 filterButton.setAttribute('aria-pressed',String(tuned));
 setText(sweepButton,t(sweepTimer===undefined?'▶ Recorrer la banda':'⏹ Detener barrido'));
 for(const button of steppers){
  const {superhetStep:key,direction}=button.dataset;
  button.setAttribute('aria-disabled',String(model.step(params,key,Number(direction))[key]===params[key]));
 }
}

function render(){
 if(panel.hidden)return;
 const result=model.calculate(params);
 updateReadings(result);
 drawRF(result);
 drawIF(result);
}

function stop(){
 if(sweepTimer===undefined)return;
 clearInterval(sweepTimer);
 sweepTimer=undefined;
 setText(sweepButton,window.I18n.t('▶ Recorrer la banda'));
}

function update(next){
 stop();
 params=next;
 render();
}

function toggleSweep(){
 if(sweepTimer!==undefined){
  stop();
  return;
 }
 const [first,last]=model.band;
 params={...params,fRF:first};
 sweepTimer=setInterval(()=>{
  params=model.step(params,'fRF',1);
  if(params.fRF===last)stop();
  render();
 },40);
 render();
}

for(const button of steppers){
 button.addEventListener('click',()=>{
  const {superhetStep,direction}=button.dataset;
  update(model.step(params,superhetStep,Number(direction)));
 });
}
for(const button of panel.querySelectorAll('[data-superhet-if]')){
 button.addEventListener('click',()=>update({...params,fIF:Number(button.dataset.superhetIf)}));
}
filterButton.addEventListener('click',()=>update(model.toggleFilter(params)));
sweepButton.addEventListener('click',toggleSweep);
window.addEventListener('app-language-change',stop);
window.addEventListener('resize',render);
window.SuperhetLab={render,stop,reset:()=>update(model.defaults)};
})();
