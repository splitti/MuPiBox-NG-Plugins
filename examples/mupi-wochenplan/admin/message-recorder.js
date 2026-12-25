/* Parent-recorded reminder messages. Microphone and file access stay in Admin. MIT. */
(()=>{'use strict';
 function create({sdk,get,changed,lock}){
  const $=id=>document.getElementById('message-'+id),audio=sdk?.audio;
  const supported=Boolean(audio&&['listInputDevices','startRecording','getRecordingStatus','stopRecording','cancelRecording','playRecording'].every(k=>typeof audio[k]==='function'));
  let inputs=[],active=false,command=false,candidate=null,preview=null,disposed=false,targetId=null,poll=null,epoch=0;
  const busy=()=>active||command||Boolean(candidate);
  function note(text){$('status').textContent=text;}
  function stopPreview(){if(preview){const old=preview;preview=null;try{old.player.pause();}finally{old.release();}}}
  function render(){
   const target=get();if(!busy()&&targetId!==target?.id){targetId=target?.id;stopPreview();}
   $('assigned').textContent=target?.recording?'Eigene Nachricht zugeordnet.':'Keine eigene Nachricht: Es ertönt der kurze Erinnerungston.';
   $('scan').disabled=!supported||busy();$('input').disabled=busy();$('start').disabled=!supported||busy()||!inputs.length||!target;
   $('stop').disabled=!active||command;$('cancel').disabled=!active||command;
   $('hear').disabled=active||command||!(candidate||target?.recording);
   $('adopt').disabled=!candidate?.heard||active||command;
   $('discard').disabled=!candidate||active||command;
   $('remove').disabled=busy()||!target?.recording;
   if(!supported)note('Aufnehmen benötigt eine aktuelle Box und die Aufnahmefreigabe.');
  }
  function update(){if(disposed)return;lock();render();}
  async function scan(){if(!supported||busy())return;command=true;update();note('Mikrofone werden gesucht …');try{
   const result=await audio.listInputDevices();if(disposed)return;
   inputs=(result.box||[]).filter(d=>typeof d.id==='string').map(d=>({...d,source:'box'}));
   if(result.secureContext){inputs.push({id:'',label:'Browser-Standardmikrofon',source:'browser'});inputs.push(...(result.browser||[]).filter(d=>typeof d.id==='string'&&d.id).map(d=>({...d,source:'browser'})));}
   $('input').replaceChildren();inputs.forEach((d,i)=>$('input').append(new Option((d.source==='box'?'Box: ':'Browser: ')+(d.label||'Mikrofon'),String(i))));
   note(inputs.length+' Mikrofon(e) gefunden.'+(!result.secureContext?' Browser-Mikrofon benötigt HTTPS oder localhost.':''));
  }catch(e){note('Mikrofonsuche fehlgeschlagen: '+e.message);}finally{command=false;update();}}
  async function start(){if(!supported||busy()||disposed)return;const target=get(),device=inputs[Number($('input').value)];if(!target||!device)return;
   stopPreview();const bytes=new Uint8Array(12);crypto.getRandomValues(bytes);const token=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
   const path='aufnahmen/nachricht-'+token+'.'+(device.source==='box'?'ogg':'webm'),run=++epoch;
   active=true;update();note('Aufnahme im Box-Dialog bestätigen. Danach „Stoppen und speichern“ wählen.');
   poll=setInterval(async()=>{try{const status=await audio.getRecordingStatus();if(!disposed&&run===epoch&&active)note('Aufnahme: '+status.state+' · '+Math.floor((status.durationMs||0)/1000)+' Sekunden');}catch{}},1000);
   try{const result=await audio.startRecording({source:device.source,deviceId:device.id,path,expectedRevision:''});if(disposed||run!==epoch)return;
    if(result?.cancelled){note('Aufnahme abgebrochen.');return;}
    if(result?.path!==path||typeof result.revision!=='string'||!result.revision||!Number.isFinite(result.size)||result.size<1||result.size>8*1024*1024)throw Error('Keine gültige gespeicherte Aufnahme bestätigt.');
    candidate={path,target,heard:false};note('Gespeichert. Bitte anhören und dann dem Magneten zuordnen.');
   }catch(e){if(!disposed)note('Aufnahme fehlgeschlagen: '+e.message);}finally{clearInterval(poll);poll=null;active=false;update();}
  }
  async function control(cancel){if(!active||command)return;command=true;update();try{if(cancel)await audio.cancelRecording();else{const state=await audio.getRecordingStatus();if(!['recording','paused'].includes(state.state))throw Error('Bitte die Aufnahme zuerst im Box-Dialog bestätigen.');await audio.stopRecording();}}catch(e){note(e.message);}finally{command=false;update();}}
  async function hear(){if(active||command||disposed)return;const item=candidate,path=item?.path||get()?.recording;if(!path||!window.WeekModel.safeRecording(path))return;stopPreview();command=true;const run=epoch;update();try{const result=await audio.playRecording(path);if(disposed||run!==epoch){result.player.pause();result.release();return;}preview=result;if(item)item.heard=true;note('Nachricht wird angehört. Zum Zuordnen anschließend übernehmen.');}catch(e){note('Anhören fehlgeschlagen: '+e.message);}finally{command=false;update();}}
  $('scan').onclick=()=>void scan();$('start').onclick=()=>void start();$('stop').onclick=()=>void control(false);$('cancel').onclick=()=>void control(true);$('hear').onclick=()=>void hear();
  $('adopt').onclick=()=>{if(!candidate?.heard||active||command)return;stopPreview();candidate.target.recording=candidate.path;candidate=null;changed();note('Zugeordnet. Bitte „Alles speichern“ wählen.');update();};
  $('discard').onclick=()=>{if(!candidate||active||command)return;stopPreview();candidate=null;note('Neue Zuordnung verworfen. Die Aufnahmedatei bleibt erhalten.');update();};
  $('remove').onclick=()=>{if(busy()||!get())return;stopPreview();delete get().recording;changed();note('Zuordnung entfernt. Die Datei bleibt erhalten.');update();};
  return {render,busy,dispose(){disposed=true;++epoch;clearInterval(poll);stopPreview();if(active)void audio.cancelRecording().catch(()=>{});}};
 }
 window.WeekMessageRecorder={create};
})();
