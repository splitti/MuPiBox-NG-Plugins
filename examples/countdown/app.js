(() => {
  'use strict';
  const $=id=>document.getElementById(id),sdk=window.MuPiBoxSDK,model=window.CountdownModel;
  let events=[],index=0,timer=null,paused=false,loadRun=0,imageURL='',shown='',notice='',celebrated=new Set();
  const voice=window.CountdownSpeech.create(sdk,{item:()=>paused?null:events[index],text:item=>model.speech(item),error:text=>{notice=text;$('message').textContent=text;},speaking:value=>document.body.classList.toggle('speaking',value)});
  const advent=window.CountdownAdvent?.create(sdk,model,window.CountdownSpeech);
  function stop(){if(timer!==null)clearInterval(timer);timer=null;}
  function releaseImage(){if(imageURL)URL.revokeObjectURL(imageURL);imageURL='';}
  function displayImage(image,src,run){
    image.onerror=()=>{if(run!==loadRun)return;image.hidden=true;document.body.classList.remove('has-artwork');document.body.classList.remove('background-mode');notice='Das Ereignisbild konnte nicht geladen werden.';$('message').textContent=notice;};
    image.src=src;image.hidden=false;
  }
  function unit(value,label){const box=document.createElement('div');box.className='number';const number=document.createElement('b'),name=document.createElement('small');number.textContent=value;name.textContent=label;box.append(number,name);$('numbers').append(box);$('numbers').setAttribute('data-units',String($('numbers').children.length));}
  function tick(){
    if(paused)return;
    const current=model.current(events);
    if(current.length!==events.length||current.some((item,i)=>item.id!==events[i]?.id)){const previous=shown,promoted=current[0]?.display==='advent'&&current[0].id!==events[0]?.id;events=current;index=promoted?0:Math.max(0,events.findIndex(item=>item.id===previous));void render();return;}
    if(events[index]?.display==='advent'){advent?.tick();return;}
    const item=events[index];if(!item||paused)return;
    const time=model.remaining(item);$('numbers').replaceChildren();
    const isDial=item.display==='dial',isHands=item.display==='hands';$('wait-clock').hidden=!isDial;$('finger-countdown').hidden=!isHands;$('numbers').hidden=isDial||isHands;
    if(isHands){const count=model.fingers(item);$('finger-countdown').setAttribute('aria-label',model.speech(item));$('hands-more').hidden=model.fingerValue(item)<=10;$('hands-goal').hidden=!time.done;$('hand-b').hidden=count<=5;for(const [hand,amount] of [['a',Math.min(5,count)],['b',Math.max(0,count-5)]]){for(let finger=1;finger<=5;finger++){$('hand-'+hand+'-open-'+finger).style.display=finger<=amount?'':'none';$('hand-'+hand+'-closed-'+finger).style.display=finger<=amount?'none':'';}}}
    if(isDial){const clock=model.dial(item);$('clock-sector').setAttribute('d',clock.sector);$('clock-hand').setAttribute('transform','rotate('+clock.angle+' 120 120)');$('wait-clock').setAttribute('aria-label','Warte-Uhr: '+Math.round(clock.progress*100)+' Prozent vergangen.');$('wait-clock').classList.toggle('done',time.done);}
    if(time.done){if(!isDial&&!isHands)unit(item.showText?'Hurra!':'★','Es ist so weit');$('message').textContent=notice||(item.showText?'Dein großer Moment ist da!':'');
      const key=item.id+item.target;if(!celebrated.has(key)){celebrated.add(key);if(item.animation){$('confetti').replaceChildren();for(let i=0;i<24;i++){const piece=document.createElement('i');piece.style.left=(i*41%100)+'%';piece.style.animationDelay=(i%8)*.12+'s';$('confetti').append(piece);}}}
    }else{
      $('message').textContent=notice;
      if(isDial||isHands)return;
      if(item.mode==='sleeps'){unit(time.sleeps,time.sleeps===0?'Heute ist es so weit':time.sleeps===1?'noch einmal schlafen':'noch so oft schlafen');}
      else{const labels={days:'Tage',hours:'Stunden',minutes:'Minuten',seconds:'Sekunden'};model.parts(item).forEach((part,index)=>unit(index?String(part.value).padStart(2,'0'):part.value,labels[part.unit]));}
    }
  }
  async function render(){
    void voice.stop();advent?.hide();
    const item=events[index],run=++loadRun;shown=item?.id||'';notice='';releaseImage();
    for(const id of ['picture','background-picture']){$(id).hidden=true;$(id).removeAttribute('src');$(id).style.objectFit=item?.imageFit||'contain';}
    document.body.classList.toggle('background-mode',Boolean((item?.image||item?.eventGif)&&item.imageLayout==='background'));
    document.body.classList.toggle('has-artwork',Boolean(item?.image||item?.eventGif));
    document.body.classList.toggle('text-free',Boolean(item&&!item.showText));
    document.body.classList.toggle('dial-mode',item?.display==='dial');
    document.body.classList.toggle('hands-mode',item?.display==='hands');
    $('sleep-symbol').hidden=!item?.sleepSymbol;
    $('sleep-times').hidden=!item?.sleepSymbol;
    document.body.classList.toggle('sleep-symbol-on',Boolean(item?.sleepSymbol));
    $('card').hidden=item?.display==='advent';
    document.body.classList.toggle('advent-mode',item?.display==='advent');
    $('confetti').replaceChildren();
    if(!item){$('wait-clock').hidden=true;$('finger-countdown').hidden=true;$('title').textContent='Worauf freust du dich?';$('numbers').replaceChildren();$('target').textContent='';$('message').textContent='Deine Eltern können in der App-Verwaltung einen Countdown einrichten.';return;}
    if(item.display==='advent'){await advent?.show(item);return;}
    $('card').className=item.theme;$('symbol').textContent={birthday:'★',winter:'❄',travel:'➜'}[item.theme];$('title').textContent=item.title;
    $('target').textContent=new Intl.DateTimeFormat('de-DE',{timeZone:item.zone,dateStyle:'long',timeStyle:item.mode==='clock'?'short':undefined}).format(new Date(item.target));tick();
    if(item.eventGif&&!item.image){const image=$(item.imageLayout==='background'?'background-picture':'picture');displayImage(image,'assets/events/'+item.eventGif+'.gif',run);}
    else if(item.image){try{const blob=await sdk.shared.read(item.image);if(run!==loadRun)return;if(!(blob instanceof Blob)||blob.size>2*1024*1024)throw Error('Ungültiges Bild');const gif=/\.gif$/i.test(item.image);if(gif)model.validateGif(new Uint8Array(await blob.arrayBuffer()));if(run!==loadRun)return;imageURL=URL.createObjectURL(new Blob([blob],{type:model.pictureMime(item.image)}));const image=$(item.imageLayout==='background'?'background-picture':'picture');displayImage(image,imageURL,run);}catch{if(run===loadRun){document.body.classList.remove('has-artwork');document.body.classList.remove('background-mode');notice='Das eigene Bild konnte nicht geladen werden.';$('message').textContent=notice;}}}
  }
  async function load(){
    try{const config=await sdk.config.get();const previous=shown,previousFirst=events[0]?.id;events=model.current(model.validate(config.countdowns||[]));const promoted=events[0]?.display==='advent'&&events[0].id!==previousFirst;index=promoted?0:Math.max(0,events.findIndex(item=>item.id===previous));await render();}
    catch(error){notice='Countdowns konnten nicht geladen werden: '+error.message;$('message').textContent=notice;}
  }
  function move(offset){const next=Math.max(0,Math.min(events.length-1,index+offset));if(next!==index){index=next;void render();}}
  const cancelSwipe=window.CountdownSwipe?.bind(document,{enabled:()=>!paused&&$('advent-surprise').hidden,onSwipe:move,onDrag:()=>{void voice.stop();advent?.cancelPress();}});
  $('exit').onclick=async()=>{try{advent?.hide();await voice.stop();await sdk.exit();}catch{$('message').textContent='Bitte über die MuPiBox zurückgehen.';}};
  function resume(){paused=false;document.body.classList.remove('paused');stop();timer=setInterval(tick,1000);void load();}
  function pause(){cancelSwipe?.();advent?.pause();paused=true;stop();void voice.stop();document.body.classList.add('paused');}
  sdk.on('lifecycle.pause',pause);sdk.on('lifecycle.resume',resume);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else resume();});
  window.addEventListener('pagehide',()=>{pause();++loadRun;releaseImage();});
  document.addEventListener('keydown',event=>{if($('advent-surprise').hidden){if(event.key==='ArrowRight')move(1);if(event.key==='ArrowLeft')move(-1);}if(event.key==='Escape'){if(!$('advent-surprise').hidden)advent?.close();else $('exit').click();}});
  const visual=document.querySelector('.countdown-display');
  voice.bind(visual);
  for(const name of ['contextmenu','selectstart','dragstart'])visual.addEventListener(name,event=>event.preventDefault());
  resume();
})();
