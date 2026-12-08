/* Shared, data-only configuration and exact SDK command mapping. */
(() => {
 'use strict';
 const positions=['Oben links','Oben Mitte','Oben rechts','Unten links','Unten rechts'];
 const actions={previous:'Vorheriger Titel',play_pause:'Play / Pause',next:'Nächster Titel',volume_down:'Leiser',volume_up:'Lauter',stop:'Stopp',none:'Ohne Funktion'};
 const shapes={round:'Rund',rounded:'Abgerundet',square:'Eckig'};
 const colors=['#19aa83','#f2ca19','#ed233d','#139cdc','#eeeeea'];
 const initial=['previous','play_pause','next','volume_down','volume_up'];
 const color=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value);
 function defaults(){
  const result={symbols:false,background:'#191b1d'};
  positions.forEach((_,i)=>Object.assign(result,{['color_'+i]:colors[i],['shape_'+i]:'round',['action_'+i]:initial[i]}));
  return result;
 }
 function normalize(value){
  const result=defaults();
  if(!value||typeof value!=='object'||Array.isArray(value))return result;
  if(typeof value.symbols==='boolean')result.symbols=value.symbols;
  if(color(value.background))result.background=value.background;
  positions.forEach((_,i)=>{
   if(color(value['color_'+i]))result['color_'+i]=value['color_'+i];
   if(Object.hasOwn(shapes,value['shape_'+i]))result['shape_'+i]=value['shape_'+i];
   if(Object.hasOwn(actions,value['action_'+i]))result['action_'+i]=value['action_'+i];
  });
  return result;
 }
 function contrast(hex){
  const channels=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  return channels[0]*.2126+channels[1]*.7152+channels[2]*.0722>.4?'#15201e':'#ffffff';
 }
 async function execute(sdk,action){
  if(!Object.hasOwn(actions,action))throw Error('Unbekannte Tastenfunktion.');
  if(action==='none')return false;
  if(!sdk?.isHosted)throw Error('Vorschau: Player-Steuerung funktioniert auf der MuPiBox.');
  const method=action==='stop'?'playback.control':'playback.transport';
  if(!await sdk.supports(method))throw Error('Player-Steuerung nicht verfügbar. Bitte App-Recht „playback-control“ freigeben und die Box-Version prüfen.');
  if(action==='stop')await sdk.playback.control('stop');
  else await sdk.playback.transport(action);
  return true;
 }
 const api={positions,actions,shapes,defaults,normalize,contrast,execute};
 if(typeof module!=='undefined')module.exports=api;
 if(typeof window!=='undefined')window.FiveButtons=api;
})();
