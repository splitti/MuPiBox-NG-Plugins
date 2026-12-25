/* Scoped recorded speech playback through the public host SDK. MIT. */
(()=>{'use strict';
 function create(sdk){
  let epoch=0,handle=null,pending=Promise.resolve();
  function stop(){++epoch;const current=handle;handle=null;const stopping=current?Promise.resolve().then(()=>current.stop()).catch(()=>{}):Promise.resolve();return Promise.all([stopping,pending.catch(()=>{})]);}
  async function play(path){
   const stopped=stop(),run=epoch;await stopped;
   if(run!==epoch)return 'stopped';
   if(!sdk?.recording?.play||!await sdk.supports?.('audio.recording.play'))throw Error('Eigene Sprachaufnahmen benötigen eine aktuelle Box und die Audio- und Medienfreigabe.');
   if(run!==epoch)return 'stopped';
   const request=Promise.resolve().then(()=>sdk.recording.play(path));
   pending=request.then(async value=>{if(run!==epoch)await value.stop();}).catch(()=>{});
   const value=await request;
   if(run!==epoch){await pending;return 'stopped';}
   handle=value;
   try{return await value.ended;}finally{if(handle===value)handle=null;}
  }
  return {play,stop};
 }
 const api={create};if(typeof module!=='undefined')module.exports=api;if(typeof window!=='undefined')window.RecordedSpeech=api;
})();
