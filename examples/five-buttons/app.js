(() => {
 'use strict';
 const sdk=window.MuPiBoxSDK,model=window.FiveButtons,board=document.getElementById('board'),message=document.getElementById('status');
 let config=model.defaults(),busy=false,paused=false,closed=false,loadVersion=0;
 function status(text,error=false){message.textContent=text;message.classList.toggle('error',error)}
 function lock(){for(const button of board.children)button.disabled=busy||paused||config['action_'+button.dataset.index]==='none'}
 async function activate(index,action){
  if(busy||paused||closed||config['action_'+index]!==action)return;
  busy=true;lock();
  try{
   if(await model.execute(sdk,action))status('');
  }catch(error){status(error.message||'Die Taste konnte nicht ausgeführt werden.',true)}
  finally{busy=false;lock()}
 }
 async function load(){
  const run=++loadVersion;
  try{
   const value=await sdk.config.get();if(run!==loadVersion||closed)return;
   config=model.normalize(value);window.FiveButtonsView.render(board,config,activate);lock();
   status(sdk.isHosted?'':'Vorschau · Die Tasten steuern den Player auf der MuPiBox.');
  }catch(error){if(run===loadVersion&&!closed)status('Standardtasten geladen. Einstellungen nicht verfügbar: '+error.message,true)}
 }
 window.FiveButtonsView.render(board,config,activate);
 document.getElementById('exit').onclick=async()=>{
  if(closed)return;closed=true;loadVersion++;
  try{await sdk.exit()}catch(error){closed=false;status('Zurück zur MuPiBox nicht möglich: '+error.message,true)}
 };
 sdk?.on?.('lifecycle.pause',()=>{paused=true;loadVersion++;lock()});
 sdk?.on?.('lifecycle.resume',()=>{paused=false;lock();void load()});
 window.addEventListener('pagehide',()=>{closed=true;loadVersion++});
 void load();
})();
