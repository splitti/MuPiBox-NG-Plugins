/* Advent calendar uses packaged images/GIFs, scoped shared images and approved TTS only. */
(() => {
  'use strict';
 const mediaReference=typeof module!=='undefined'?require('./library-reference.js'):window.LibraryReference;
  const calendarYear=item=>Number(new Intl.DateTimeFormat('en',{timeZone:item.zone,year:'numeric'}).format(new Date(item.target)));
  function order(item){
    const days=Array.from({length:24},(_,i)=>i+1);if(!item.adventShuffle)return days;
    let seed=2166136261;for(const character of item.id+':'+calendarYear(item))seed=Math.imul(seed^character.charCodeAt(0),16777619)>>>0;
    for(let i=23;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=seed%(i+1);[days[i],days[j]]=[days[j],days[i]];}
    if(days.every((day,i)=>day===i+1))days.reverse();return days;
  }
  function available(item,now=Date.now()){
    if(item.adventTest===true)return 24;
    const parts=new Intl.DateTimeFormat('en',{timeZone:item.zone,year:'numeric',month:'numeric',day:'numeric'}).formatToParts(new Date(now));
    const n=type=>Number(parts.find(p=>p.type===type).value),year=calendarYear(item);
    return n('year')<year?0:n('year')>year?24:n('month')<12?0:Math.min(24,n('day'));
  }
  const words=['eins','zwei','drei','vier','fünf','sechs','sieben','acht','neun','zehn','elf','zwölf','dreizehn','vierzehn','fünfzehn','sechzehn','siebzehn','achtzehn','neunzehn','zwanzig','einundzwanzig','zweiundzwanzig','dreiundzwanzig','vierundzwanzig'];
  const numberText=day=>'Türchen Nummer '+words[day-1]+'.';
  function create(sdk,model,speech,doc=document){
    const $=id=>doc.getElementById(id);let item=null,run=0,url='',surpriseURL='',openRun=0,records=[],opened=new Set(),selected=1,paused=false,press=null,hold=null,held=false,ready=false,writes=Promise.resolve();
    const previews=new Map();
    const voice=speech.create(sdk,{item:()=>item&&!paused?selected:null,text:numberText,error:text=>$('advent-status').textContent=text});
    let audioLink=null,audioGeneration=0,audioQueue=Promise.resolve(),audioState='unknown',statusPending=false;
    function audioDisplay(state){
      audioState=state;
      const area=$('advent-audio');area.dataset.state=state;
      $('advent-audio-playing').hidden=state!=='playing';
      $('advent-audio-paused').hidden=state!=='paused';
      const resume=state==='paused',play=$('advent-audio-play');
      play.hidden=state==='playing'||state==='starting';
      play.setAttribute('aria-label',resume?'Aktuelle Box-Wiedergabe fortsetzen':'Türchen-Hörspiel erneut starten');
      play.setAttribute('title',resume?'Fortsetzen':'Nochmal abspielen');
    }
    async function refreshAudio(){
      if(statusPending||!audioLink||paused||doc.hidden||$('advent-surprise').hidden||audioState==='starting')return;
      const request=audioGeneration;statusPending=true;
      const current=()=>request===audioGeneration&&audioLink&&!paused&&!doc.hidden&&!$('advent-surprise').hidden;
      try{
        if(typeof sdk.playback?.status!=='function'||!await sdk.supports('playback.status')){
          if(current()){audioDisplay('unknown');$('advent-audio').setAttribute('title','Für die Statusanzeige das App-Recht Wiedergabe (playback) freigeben.');}
          return;
        }
        if(!current())return;
        const value=await sdk.playback.status();if(!current())return;
        const state=['playing','paused','stopped'].includes(value?.state)?value.state:'unknown';
        audioDisplay(state);$('advent-audio').setAttribute('title','Status der aktuellen Box-Wiedergabe');
      }catch{if(current()){audioDisplay('unknown');$('advent-audio').setAttribute('title','Wiedergabestatus zurzeit nicht verfügbar.');}}
      finally{statusPending=false;}
    }
    function stopAudio(explicit=false){
      const request=++audioGeneration;audioLink=null;audioDisplay('unknown');$('advent-audio').hidden=true;
      // The public stop command controls the global player, not an owned session.
      // Closing UI must never stop audio that another source may have started.
      if(!explicit)return Promise.resolve();
      audioQueue=audioQueue.catch(()=>{}).then(async()=>{if(request===audioGeneration)await sdk.playback.control('stop');});
      return audioQueue;
    }
    function playAudio(){
      if(!audioLink||paused||$('advent-surprise').hidden)return;
      const link=audioLink,request=++audioGeneration;
      audioDisplay('starting');
      $('advent-audio-status').textContent='Hörspiel wird gestartet …';
      audioQueue=audioQueue.catch(()=>{}).then(async()=>{
        if(request!==audioGeneration)return;
        if(!await sdk.supports('playback.control'))throw Error('Bitte die Stopp-Berechtigung playback-control freigeben.');
        await voice.stop();if(request!==audioGeneration)return;
        await mediaReference.play(sdk,link);
        if(request===audioGeneration){$('advent-audio-status').textContent='';audioDisplay('unknown');void refreshAudio();}
      }).catch(error=>{if(request===audioGeneration){$('advent-audio-status').textContent=error.message;audioDisplay('unknown');}});
      return audioQueue;
    }
    $('advent-audio-play').onclick=()=>{
      if(audioState!=='paused')return playAudio();
      if(paused||!audioLink||$('advent-surprise').hidden)return;
      const request=++audioGeneration;audioDisplay('starting');
      audioQueue=audioQueue.catch(()=>{}).then(async()=>{
        if(request!==audioGeneration)return;
        await sdk.playback.control('play');
        if(request===audioGeneration){audioDisplay('unknown');void refreshAudio();}
      }).catch(error=>{if(request===audioGeneration){audioDisplay('unknown');$('advent-audio-status').textContent=error.message;}});
      return audioQueue;
    };
    $('advent-audio-stop').onclick=()=>{const link=audioLink;void stopAudio(true).catch(error=>{$('advent-audio-status').textContent=error.message;});audioLink=link;$('advent-audio').hidden=!link;$('advent-audio-play').hidden=false;};
    function cancel(){if(hold!==null)clearTimeout(hold);hold=null;press=null;}
    function close(){ void stopAudio().catch(error=>{$('advent-status').textContent=error.message;});++openRun;if(surpriseURL)URL.revokeObjectURL(surpriseURL);surpriseURL='';const wasOpen=!$('advent-surprise').hidden;$('advent-surprise').hidden=true;$('advent-gif').removeAttribute('src');$('advent-doors').inert=false;void voice.stop();if(wasOpen)Array.from($('advent-doors').children).find(button=>Number(button.dataset.day)===selected)?.focus(); }
    function pause(){paused=true;cancel();close();}
    function hide(){++run;pause();item=null;if(url)URL.revokeObjectURL(url);url='';for(const preview of previews.values())if(preview.url)URL.revokeObjectURL(preview.url);previews.clear();$('advent').hidden=true;$('advent-background').removeAttribute('src');}
    function previewDoor(button,day){
      if(previews.has(day))return;
      const current=item,token=run,image=doc.createElement('img'),preview={url:'',image};previews.set(day,preview);
      image.alt='';image.draggable=false;image.hidden=true;image.className='door-preview';button.append(image);
      const active=()=>token===run&&item===current&&previews.get(day)===preview;
      let fallback=false;
      image.onload=()=>{if(active()){image.hidden=false;button.classList.toggle('has-preview',true);}};
      image.onerror=()=>{if(!active())return;if(!fallback){fallback=true;image.src=model.adventAsset(current.adventDoors[day-1]);}else{image.hidden=true;button.classList.toggle('has-preview',false);}};
      const path=current.adventImages?.[day-1];
      if(!path){fallback=true;image.src=model.adventAsset(current.adventDoors[day-1]);return;}
      void(async()=>{try{const blob=await sdk.shared.read(path);if(!active())return;if(!(blob instanceof Blob)||blob.size<1||blob.size>2*1024*1024)throw Error('Bild');if(model.pictureMime(path)==='image/gif')model.validateGif(new Uint8Array(await blob.arrayBuffer()));if(!active())return;preview.url=URL.createObjectURL(new Blob([blob],{type:model.pictureMime(path)}));image.src=preview.url;}catch{if(active()){fallback=true;image.src=model.adventAsset(current.adventDoors[day-1]);}}})();
    }
    function paint(){if(!item)return;const count=available(item);for(const button of $('advent-doors').children){const day=Number(button.dataset.day);button.classList.toggle('locked',day>count);button.classList.toggle('opened',opened.has(day));button.setAttribute('aria-label','Türchen '+day+(day>count?', noch geschlossen':opened.has(day)?', bereits geöffnet, Bild ansehen':', öffnen')+'. Lange drücken zum Vorlesen.');if(opened.has(day)&&day<=count)previewDoor(button,day);}}
    async function open(day){
      if(!item||paused||!ready)return;
      if(day>available(item)){$('advent-status').textContent='Dieses Türchen öffnet sich am '+day+'. Dezember.';return;}
      const current=item,token=run,opening=++openRun;selected=day;$('advent-status').textContent='';$('advent-surprise').hidden=false;$('advent-doors').inert=true;$('advent-close').focus();$('advent-surprise-title').textContent='★ '+day+' ★';
      const gif=$('advent-gif');gif.hidden=true;gif.removeAttribute('src');
      gif.onerror=()=>{if(token===run&&opening===openRun)$('advent-status').textContent='Das Türchenbild konnte nicht angezeigt werden.';};
      const path=current.adventImages?.[day-1];
      if(path){
        try{const blob=await sdk.shared.read(path);if(token!==run||opening!==openRun)return;if(!(blob instanceof Blob)||blob.size<1||blob.size>2*1024*1024)throw Error('Das Bild ist leer oder größer als 2 MiB.');if(/\.gif$/i.test(path))model.validateGif(new Uint8Array(await blob.arrayBuffer()));if(token!==run||opening!==openRun)return;if(surpriseURL)URL.revokeObjectURL(surpriseURL);surpriseURL=URL.createObjectURL(new Blob([blob],{type:model.pictureMime(path)}));gif.src=surpriseURL;if(typeof gif.decode==='function')await gif.decode();if(token!==run||opening!==openRun)return;gif.hidden=false;}
        catch(error){if(token!==run||opening!==openRun)return;gif.hidden=true;const detail=error?.status===403?'Diese Ansicht darf das eigene Bild nicht lesen; am Touchscreen gegebenenfalls die SMB-Freigabe prüfen.':error?.status===404?'Die Bilddatei wurde nicht gefunden.':error?.message||'Unbekannter Lesefehler.';$('advent-status').textContent='Eigenes Türchenbild nicht verfügbar: '+path+' · '+detail+' Das Standardbild wird angezeigt.';gif.src=model.adventAsset(current.adventDoors[day-1]);try{if(typeof gif.decode==='function')await gif.decode();if(token===run&&opening===openRun)gif.hidden=false;}catch{}}
      }else{gif.src=model.adventAsset(current.adventDoors[day-1]);try{if(typeof gif.decode==='function')await gif.decode();if(token===run&&opening===openRun)gif.hidden=false;}catch{if(token===run&&opening===openRun)$('advent-status').textContent='Das Türchenbild konnte nicht angezeigt werden.';}}
      if(token!==run||opening!==openRun||paused)return;
      audioLink=current.adventAudio?.[day-1]||null;$('advent-audio').hidden=!audioLink;$('advent-audio-play').hidden=true;$('advent-audio-status').textContent='';
      if(audioLink)void playAudio();
      opened.add(day);paint();
      if(current.adventTest)return;
      const year=calendarYear(current);records=records.filter(r=>r.id!==current.id);records.push({id:current.id,year,reset:current.adventResetToken||'',days:[...opened].sort((a,b)=>a-b)});records=records.slice(-12);
      const saved=records.map(record=>({...record,days:[...record.days]}));writes=writes.catch(()=>{}).then(()=>sdk.storage.set('advent-opened',saved));
      try{await writes;}catch{if(token===run)$('advent-status').textContent='Geöffnet; der Merkstand konnte nicht gespeichert werden.';}
    }
    async function show(value){
      hide();item=value;paused=false;ready=false;const token=run;$('advent').hidden=false;$('advent-test-badge').hidden=!item.adventTest;$('advent-status').textContent='';$('advent-doors').replaceChildren();
      const background=$('advent-background');background.style.objectFit=item.imageFit||'contain';background.src='assets/advent-background.jpg';background.onerror=()=>{if(token===run)$('advent-status').textContent='Das Hintergrundbild konnte nicht geladen werden.';};
      for(const day of order(item)){
        const button=doc.createElement('button');button.type='button';button.disabled=true;button.dataset.day=String(day);button.textContent=String(day);
        button.addEventListener('pointerdown',e=>{cancel();held=false;if(e.isPrimary===false||e.button>0)return;press={x:e.clientX,y:e.clientY};hold=setTimeout(()=>{hold=null;press=null;held=true;selected=day;void voice.read();},650);});
        button.addEventListener('pointermove',e=>{if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>12){held=true;cancel();}});
        for(const name of ['pointerup','pointercancel','pointerleave','lostpointercapture'])button.addEventListener(name,cancel);
        for(const name of ['contextmenu','selectstart','dragstart'])button.addEventListener(name,e=>e.preventDefault());
        button.addEventListener('keydown',e=>{if(e.key===' '){e.preventDefault();selected=day;void voice.read();}else if(e.key==='Enter'){e.preventDefault();void open(day);}});
        button.onclick=()=>{if(held){held=false;return;}void open(day);};$('advent-doors').append(button);
      }
      opened=new Set();paint();
      try{await writes.catch(()=>{});const data=await sdk.storage.get('advent-opened');if(token!==run)return;records=Array.isArray(data)?data.filter(r=>r&&typeof r.id==='string'&&r.id.length<=64&&Number.isInteger(r.year)&&Array.isArray(r.days)&&r.days.length<=24).slice(-12):[];const record=records.find(r=>r.id===item.id&&r.year===calendarYear(item));const reset=item.adventResetToken||'';opened=new Set((record?.days||[]).filter(n=>Number.isInteger(n)&&n>=1&&n<=24));
        if(reset&&record?.reset!==reset){
          opened=new Set();records=records.filter(r=>r.id!==item.id);records.push({id:item.id,year:calendarYear(item),days:[],reset});records=records.slice(-12);
          const saved=records.map(r=>({...r,days:[...r.days]}));writes=writes.catch(()=>{}).then(()=>sdk.storage.set('advent-opened',saved));await writes;if(token!==run)return;
        }paint();}catch{if(token===run)$('advent-status').textContent='Geöffnete Türchen können gerade nicht geladen werden.';}
      if(token!==run)return;ready=true;for(const button of $('advent-doors').children)button.disabled=false;
      if(value.image){try{const blob=await sdk.shared.read(value.image);if(token!==run)return;if(!(blob instanceof Blob)||blob.size>2*1024*1024)throw Error('Bild');if(/\.gif$/i.test(value.image))model.validateGif(new Uint8Array(await blob.arrayBuffer()));if(token!==run)return;url=URL.createObjectURL(new Blob([blob],{type:model.pictureMime(value.image)}));background.src=url;}catch{if(token===run)$('advent-status').textContent='Eigenes Bild nicht verfügbar; das Muppi-Motiv wird verwendet.';}}
    }
    $('advent-close').onclick=close;
    $('advent-surprise').addEventListener('keydown',event=>{if(event.key==='Tab'){const nodes=[...$('advent-surprise').querySelectorAll('button')].filter(n=>!n.disabled&&n.getClientRects().length);const first=nodes[0],last=nodes.at(-1);if(event.shiftKey&&doc.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&doc.activeElement===last){event.preventDefault();first.focus();}}});
    return {show,hide,pause,tick:()=>{paint();void refreshAudio();},close,cancelPress:()=>{held=true;cancel();void voice.stop();}};
  }
  const api={available,numberText,order,create};if(typeof module!=='undefined')module.exports=api;if(typeof window!=='undefined')window.CountdownAdvent=api;
})();
