'use strict';
(function(){
const byId=id=>document.getElementById(id);
const labs={
 sens:{hash:'#sensibilidad',intro:'Sensibilidad del receptor · ejemplo DVB-T2 (NorDig)',render:()=>window.SensLab.render(),onEnter:()=>window.SensLab.reset()},
 im3:{hash:'#intermodulacion',intro:'Intermodulación de tercer orden · ejemplo BLE',render:()=>window.IM3Lab.render(),onEnter:()=>window.IM3Lab.reset()},
 superhet:{hash:'#superheterodino',intro:'Filtro de rechazo de imagen · ejemplo radio FM',render:()=>window.SuperhetLab.render(),onEnter:()=>window.SuperhetLab.reset(),onLeave:()=>window.SuperhetLab.stop()},
 hartley:{hash:'#hartley',intro:'Rechazo de imagen de Hartley · ramas desapareadas',render:()=>window.HartleyLab.render(),onEnter:()=>window.HartleyLab.reset()},
 directa:{hash:'#conversion-directa',intro:'Conversión directa · desapareamiento I/Q y continua',render:()=>window.DirectaLab.render(),onEnter:()=>window.DirectaLab.reset()},
 synth:{hash:'#sintetizador',intro:'Sintetizador de frecuencia · ejemplo ADF4351',render:()=>window.SynthLab.render()},
 fm:{hash:'#fm',intro:'Demodulación FM · seguimiento y recuperación del mensaje',render:()=>window.FMLab.render()},
 costas:{hash:'#costas',intro:'Recuperación de portadora BPSK · lazo de Costas',render:()=>window.CostasLab.render()},
 clock:{hash:'#clock',intro:'Recuperación de reloj BPSK · PLL clásico',render:()=>window.ClockLab.render()}
};

function controlledPanel(tab){
 return byId(tab.getAttribute('aria-controls'));
}

const groupTabs=[...byId('labGroups').querySelectorAll('[role=tab]')];
const groups=groupTabs.map(tab=>{
 const panel=controlledPanel(tab);
 return {tab,panel,subtabs:[...panel.querySelectorAll('[data-lab]')]};
});
let activeName;

function setSelected(tab,selected){
 tab.classList.toggle('active',selected);
 tab.setAttribute('aria-selected',String(selected));
 tab.tabIndex=selected?0:-1;
}

function activate(name){
 const lab=labs[name];
 const entering=activeName!==undefined&&activeName!==name;
 if(entering)labs[activeName].onLeave?.();
 for(const {tab,panel,subtabs} of groups){
  const selectedTab=subtabs.find(subtab=>subtab.dataset.lab===name);
  setSelected(tab,Boolean(selectedTab));
  panel.hidden=!selectedTab;
  if(!selectedTab)continue;
  tab.href=lab.hash;
  for(const subtab of subtabs){
   const selected=subtab===selectedTab;
   setSelected(subtab,selected);
   controlledPanel(subtab).hidden=!selected;
  }
 }
 byId('labIntro').textContent=lab.intro;
 window.SynthLab.pause();
 activeName=name;
 if(entering&&lab.onEnter)lab.onEnter();
 else lab.render();
}

function bindTabKeys(tabs){
 tabs.forEach((tab,index)=>tab.addEventListener('keydown',event=>{
  let next;
  switch(event.key){
   case 'ArrowRight': next=(index+1)%tabs.length;break;
   case 'ArrowLeft': next=(index+tabs.length-1)%tabs.length;break;
   case 'Home': next=0;break;
   case 'End': next=tabs.length-1;break;
   case ' ':
    if(tab.tagName!=='A')return;
    next=index;
    break;
   default: return;
  }
  event.preventDefault();
  tabs[next].focus();
  tabs[next].click();
 }));
}

bindTabKeys(groupTabs);
for(const {subtabs} of groups){
 bindTabKeys(subtabs);
 for(const subtab of subtabs){
  subtab.addEventListener('click',()=>{
   const name=subtab.dataset.lab;
   activate(name);
   history.replaceState(null,'',labs[name].hash);
  });
 }
}

function activateFromHash(){
 const name=Object.keys(labs).find(key=>labs[key].hash===location.hash);
 activate(name||'sens');
}
window.addEventListener('hashchange',activateFromHash);
window.addEventListener('app-language-change',()=>labs[activeName].render());
activateFromHash();
})();
