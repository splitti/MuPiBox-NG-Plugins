/* Packaged audio is owned; library transport requires an explicit game action. */
(()=>{'use strict';
 function createBundled(sdk){let queue=Promise.resolve(),generation=0,asset='',live=false,held=false;
  const enqueue=fn=>(queue=queue.catch(()=>{}).then(fn));
  async function available(method){return sdk.isHosted&&typeof sdk.supports==='function'&&await sdk.supports(method);}
  async function play(run){if(run!==generation)return false;if(!await available('audio.music.play')||!await available('audio.music.stop'))throw Error('Partymusik benötigt eine aktuelle Box und die Audio-Freigabe.');if(run!==generation)return false;const result=await sdk.audio.playMusic(asset,45,{relative:true});if(result===false)throw Error('Die Box konnte die Partymusik nicht starten.');if(run!==generation)return false;live=true;held=false;return true;}
  return {
   start(tune){asset=tune==='march'?'assets/audio/march.wav':'assets/audio/bounce.wav';const run=++generation;return enqueue(()=>play(run));},
   pause(){const run=generation;return enqueue(async()=>{if(run!==generation||!live)return false;if(await available('audio.music.pause')){const result=await sdk.audio.pauseMusic();if(result!==false&&result?.active!==false){held=true;return true;}}await sdk.audio.stopMusic();live=false;held=false;return true;});},
   resume(){const run=generation;return enqueue(async()=>{if(run!==generation)return false;if(held&&await available('audio.music.resume')){const result=await sdk.audio.resumeMusic();if(result!==false&&result?.active!==false){held=false;live=true;return true;}}return play(run);});},
   stop(){++generation;live=false;held=false;return enqueue(async()=>{if(await available('audio.music.stop'))await sdk.audio.stopMusic();return true;});}
  };
 }

 function create(sdk){
  const own=createBundled(sdk);let link=null,session=null,generation=0,queue=Promise.resolve();
  const enqueue=fn=>(queue=queue.catch(()=>{}).then(fn));
  async function check(run){
   if(run!==generation||!link)return false;
   const q=await sdk.playback.queue();if(run!==generation)return false;
   const state=await sdk.playback.status();if(run!==generation)return false;
   if(q?.session!==session||state?.title!==link.songTitle||!['playing','paused'].includes(state?.state))throw Error('Die Box-Wiedergabe wurde geändert oder das Lied ist zu Ende. Stopptanz bitte neu starten.');
   return true;
  }
  return {
   start(tune,config={}){
    const run=++generation;link=null;session=null;
    if(!config.songTrack)return own.start(tune);
    const selected={...config};
    return enqueue(async()=>{
     await own.stop();if(run!==generation)return false;
     if(!sdk.isHosted||!sdk.library||!sdk.playback||!sdk.capabilities||!await sdk.supports('library.play')||!await sdk.supports('playback.control')||!await sdk.supports('playback.queue')||!await sdk.supports('playback.status')||(await sdk.capabilities()).libraryTrackReferences!==true)throw Error('Für Box-Musik bitte Bibliotheksstart, Wiedergabestatus und Player-Steuerung freigeben.');
     if(run!==generation)return false;
     try{await sdk.library.play(selected.songFolder,selected.songIndex,{track_id:selected.songTrack,revision:selected.songRevision});}
     catch(error){if(/playback unavailable/i.test(error.message||''))throw Error('Bitte Audio-Ausgabegerät und Verbindung prüfen.');throw error;}
     if(run!==generation)return false;
     const q=await sdk.playback.queue();if(run!==generation)return false;
     if(!Number.isSafeInteger(q?.session)||q.session<0)throw Error('Diese Box liefert keine prüfbare Warteschlangensitzung. Bitte mitgelieferte Musik auswählen.');
     link=selected;session=q.session;return true;
    });
   },
   pause(){const run=generation;return enqueue(async()=>{if(run!==generation)return false;if(!link)return own.pause();if(!await check(run))return false;await sdk.playback.control('pause');return true;});},
   resume(){if(!link)return own.resume();const run=generation;return enqueue(async()=>{if(!await check(run))return false;await sdk.playback.control('play');return true;});},
   // Silence owned audio while retaining a library reference for a later explicit exit.
   silence(){return own.stop();},
   // Cleanup never controls the global player: there is no conditional/owned
   // library transport in the public SDK. Status+control is not atomic.
   stop(){++generation;link=null;session=null;return own.stop();}
  };
 }
 const api={create};if(typeof module!=='undefined')module.exports=api;if(typeof window!=='undefined')window.PartyMusic=api;
})();
