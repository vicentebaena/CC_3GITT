'use strict';
(function(){
const buttons=[...document.querySelectorAll('#pllLab [data-lab]')];
const pllPanel=document.getElementById('pllLab');
const sensPanel=document.getElementById('sensLab');
const pllMenu=document.getElementById('pllMenu');
const sensMenu=document.getElementById('sensTab');
const labs={
 synth:{id:'synthLab',hash:'#sintetizador',intro:'Sintetizador de frecuencia · ejemplo ADF4351',render:()=>window.SynthLab.render()},
 fm:{id:'fmLab',hash:'#fm',intro:'Demodulación FM · seguimiento y recuperación del mensaje',render:()=>window.FMLab.render()},
 costas:{id:'costasLab',hash:'#costas',intro:'Recuperación de portadora BPSK · lazo de Costas',render:()=>window.CostasLab.render()},
 clock:{id:'clockLab',hash:'#clock',intro:'Recuperación de reloj BPSK · PLL clásico',render:()=>window.ClockLab.render()}
};
const sensitivity={
 intro:'Sensibilidad del receptor · ejemplo DVB-T2 (NorDig)',
 render:()=>window.SensLab.render()
};
let lastPll='synth';
function markMenu(active,inactive){
 active.classList.add('active');
 active.setAttribute('aria-current','location');
 inactive.classList.remove('active');
 inactive.removeAttribute('aria-current');
}
function activate(name){
 lastPll=name;
 pllPanel.hidden=false;
 sensPanel.hidden=true;
 pllMenu.href=labs[name].hash;
 markMenu(pllMenu,sensMenu);
 Object.entries(labs).forEach(([key,lab])=>{document.getElementById(lab.id).hidden=key!==name;});
 buttons.forEach(b=>{const selected=b.dataset.lab===name;b.classList.toggle('active',selected);b.setAttribute('aria-selected',String(selected));b.tabIndex=selected?0:-1;});
 document.getElementById('labIntro').textContent=labs[name].intro;window.SynthLab.pause();labs[name].render();
}
function activateSensitivity(){
 const entering=sensPanel.hidden;
 pllPanel.hidden=true;
 sensPanel.hidden=false;
 markMenu(sensMenu,pllMenu);
 document.getElementById('labIntro').textContent=sensitivity.intro;
 window.SynthLab.pause();
 if(entering)window.SensLab.reset();
 else sensitivity.render();
}
function select(name){activate(name);history.replaceState(null,'',labs[name].hash);}
buttons.forEach((b,index)=>{b.addEventListener('click',()=>select(b.dataset.lab));b.addEventListener('keydown',e=>{let next;if(e.key==='ArrowRight')next=(index+1)%buttons.length;else if(e.key==='ArrowLeft')next=(index+buttons.length-1)%buttons.length;else if(e.key==='Home')next=0;else if(e.key==='End')next=buttons.length-1;else return;e.preventDefault();select(buttons[next].dataset.lab);buttons[next].focus();});});
window.addEventListener('app-language-change',()=>{
 if(sensPanel.hidden)labs[lastPll].render();
 else sensitivity.render();
});
function activateFromHash(){
 const pllTab=Object.keys(labs).find(key=>labs[key].hash===location.hash);
 if(pllTab)activate(pllTab);
 else activateSensitivity();
}
window.addEventListener('hashchange',activateFromHash);
activateFromHash();
})();
