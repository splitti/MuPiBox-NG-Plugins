(() => {
 'use strict';
 function create(options) {
  const {sdk,getBooks,prepareBook,beforePlayback}=options,core=window.BookLibrary.create(sdk);
  const $=id=>document.getElementById(id),root=$('media-setup');
  let version=0,book=null,baseline=null,folder=null,nextFolder=-1,nextTrack=-1,query='',dirty=false,busy=false;
  let saved=null,currentLink=null,readingVersion=0,playBusy=false,paused=false,presses=[];
  let readerKey='';
  const pageAudio=window.BookPageAudio.create({play:link=>core.play(link),stop:()=>core.stop(),cancel:()=>core.cancel(),
   change:()=>options.onReaderChange?.(),error:error=>{$('linked-audio-status').textContent=error.message;$('linked-audio').hidden=false}});
  if(options.onReaderChange){$('linked-audio-play').hidden=true;$('linked-audio-stop').hidden=true}
  let pressReset=null;
  let pageOffset=0;
  function renderPagePicker() {
   const select=$('media-target'),items=[...select.options],list=$('media-page-list');list.replaceChildren();
   items.slice(pageOffset,pageOffset+6).forEach(option=>{
    const button=document.createElement('button');button.type='button';button.textContent=option.text;
    button.setAttribute('aria-current',String(option.selected));
    button.onclick=()=>{if(busy||dirty)return;select.value=option.value;$('media-page-picker').hidden=true;select.onchange();$('media-page-open').focus()};
    list.append(button);
   });
   $('media-page-range').textContent=(pageOffset+1)+'–'+Math.min(pageOffset+6,items.length)+' von '+items.length+' Einträgen';
   $('media-page-list-prev').disabled=pageOffset===0;
   $('media-page-list-next').disabled=pageOffset+6>=items.length;
  }
  $('media-page-open').onclick=()=>{
   if(busy||dirty)return;
   pageOffset=Math.floor(Math.max(0,$('media-target').selectedIndex)/6)*6;
   $('media-page-picker').hidden=false;renderPagePicker();$('media-page-picker-close').focus();
  };
  $('media-page-picker-close').onclick=()=>{$('media-page-picker').hidden=true;$('media-page-open').focus()};
  $('media-page-list-prev').onclick=()=>{pageOffset=Math.max(0,pageOffset-6);renderPagePicker()};
  $('media-page-list-next').onclick=()=>{pageOffset=Math.min(Math.floor(($('media-target').options.length-1)/6)*6,pageOffset+6);renderPagePicker()};
  function resetPresses() {
   if(pressReset!==null)clearTimeout(pressReset);pressReset=null;presses=[];
   $('media-cup').textContent='';
   $('media-cup').setAttribute('aria-label','Hörspiele zuordnen – dreimal auf die Tasse tippen');
  }
  const status=(text,error=false)=>{$('media-status').textContent=text;$('media-status').classList.toggle('error',error)};
  function pageNavigation() {
   const select=$('media-target'),index=select.selectedIndex;
   $('media-page-prev').disabled=busy||dirty||index<=0;
   $('media-page-next').disabled=busy||dirty||index>=select.options.length-1;
   $('media-show-tracks').disabled=busy||!folder;
   $('media-page-open').disabled=busy||dirty;
   $('media-page-open').textContent=select.selectedOptions[0]?.text||'Buchseite wählen';
  }
  function showStep(tracks=false) {
   $('media-folders').hidden=tracks;
   $('media-search-row').hidden=tracks;
   $('media-title-column').hidden=!tracks;
   $('media-show-folders').setAttribute('aria-pressed',String(!tracks));
   $('media-show-tracks').setAttribute('aria-pressed',String(tracks));
  }
  $('media-show-folders').onclick=()=>showStep(false);
  $('media-show-tracks').onclick=()=>showStep(true);
  for(const [id,direction] of [['media-page-prev',-1],['media-page-next',1]])$(id).onclick=()=>{
   if(busy||dirty)return;
   const select=$('media-target');select.selectedIndex=Math.max(0,Math.min(select.options.length-1,select.selectedIndex+direction));
   select.onchange();
  };
  const lock=value=>{
   busy=value;
   for(const node of root.querySelectorAll('button,input,select'))node.disabled=value;
   $('media-folders-next').disabled=value||nextFolder<0;
   $('media-tracks-next').disabled=value||nextTrack<0||!folder;
   $('media-tracks-next').hidden=nextTrack<0;
   pageNavigation();
  };
  const clearTracks=()=>{$('media-tracks').replaceChildren();nextTrack=-1;$('media-tracks-next').disabled=true};
  function existing() {return $('media-target').value==='book'?saved?.bookLink:saved?.pages?.[$('media-target').value]}
  function targetOptions(value='book') {
   const target=$('media-target');target.replaceChildren(new Option((saved?.bookLink?'✓ ':'')+'Ganzes Buch','book'));
   book.pages.forEach((path,index)=>{
    const link=saved?.pages?.[path];
    const title=link?(link.index===null?link.folderTitle:link.trackTitle):saved?.bookLink?'Buch-Hörspiel':'offen';
    target.append(new Option((link?'✓ ':'○ ')+'Seite '+(index+1)+' von '+book.pages.length+' · '+title,path));
   });
   target.value=[...target.options].some(option=>option.value===value)?value:'book';
   targetBefore=target.value;pageNavigation();
  }
  function describe() {
   const link=existing();
   $('media-assigned').textContent=link?'Gespeichert: '+link.folderTitle+(link.index===null?' · ganzer Ordner':' · '+link.trackTitle):$('media-target').value!=='book'&&saved?.bookLink?'Keine eigene Seitenzuordnung. Es gilt das Hörspiel des ganzen Buchs.':'Noch kein Hörspiel zugeordnet. Vorlesetext bleibt verfügbar.';
   if(book&&saved){
    const count=book.pages.filter(path=>saved.pages[path]).length;
    $('media-assigned').textContent=count+' von '+book.pages.length+' Seiten zugeordnet'+(saved.bookLink?' · Buch-Hörspiel vorhanden':'')+' · '+$('media-assigned').textContent;
    $('media-assigned').title=$('media-assigned').textContent;
   }
  }
  async function restoreTarget(keepFolder=false) {
   const link=existing();
   if(keepFolder&&folder){
    dirty=false;$('media-discard').hidden=true;
    const select=$('media-tracks');
    if(!link){
     select.selectedIndex=-1;showStep(true);pageNavigation();describe();
     status('Hörbuch bleibt ausgewählt. Jetzt den Titel für diese Seite wählen und speichern.');return;
    }
    const option=[...select.options].find(option=>option.value===(link.index===null?'folder':String(link.index))&&(link.index===null||option.dataset.title===link.trackTitle));
    if(folder.id===link.folderId&&option){
     select.selectedIndex=option.index;showStep(true);pageNavigation();describe();
     status('Gespeicherter Titel ausgewählt. Das Hörbuch bleibt für weitere Seiten geöffnet.');return;
    }
   }else resetChoice();
   if(!link){status('Offene Seite: Hörspielordner suchen und Titel zuordnen.');return}
   await loadTracks({id:link.folderId,title:link.folderTitle},link.index??0,link);
  }
  function resetChoice() {dirty=false;folder=null;$('media-folder-name').textContent='Kein Ordner ausgewählt';$('media-folders').replaceChildren();clearTracks();$('media-discard').hidden=true;showStep(false);pageNavigation();describe()}
  async function chooseBook(id) {
   const run=++version;lock(true);
   try {
    const data=await prepareBook(id);
    const stored=await core.load(id,options.getAdminLinks?.(id));
    if(run!==version||root.hidden)return;
    book={id,...data};baseline=stored;saved=JSON.parse(JSON.stringify(stored));resetChoice();
    const assigned=data.pages.filter(path=>stored.pages[path]);
    const resume=assigned.length?(data.pages.find(path=>!stored.pages[path])||data.pages[0]):'book';
    targetOptions(resume);describe();await restoreTarget();
   }catch(error){book=null;saved=null;baseline=null;status(error.message,true)}
   finally{if(run===version)lock(false)}
  }
  async function findFolders(offset=0) {
   showStep(false);const run=++version;lock(true);
   try {
    const data=await core.folders(query,offset);
    if(run!==version||root.hidden)return;
    $('media-folders').replaceChildren();
    for(const entry of data.folders) {
     const button=document.createElement('button');button.type='button';button.textContent=entry.title+' ('+entry.trackCount+' Titel)';
     button.onclick=()=>loadTracks(entry,0);$('media-folders').append(button);
    }
    nextFolder=data.nextOffset;status(data.folders.length?'Ordner antippen.':nextFolder>=0?'Auf dieser Suchseite kein Treffer. Mit „Weitere Ordner“ fortsetzen.':'Keine passenden Ordner gefunden.');
   }catch(error){status(error.message,true)}finally{if(run===version)lock(false)}
  }
  async function loadTracks(entry,offset,restored=null) {
   const run=++version;lock(true);
   try {
    const data=await core.tracks(entry.id,offset);
    if(run!==version||root.hidden)return;
    folder=entry;clearTracks();$('media-folder-name').textContent=entry.title;
    const select=$('media-tracks');select.append(new Option('Ganzer Ordner – von Anfang an','folder'));
    for(const track of data.tracks){const option=new Option((track.index+1)+'. '+track.title,String(track.index));option.dataset.title=track.title;select.append(option)}
    nextTrack=data.nextOffset;dirty=!restored;showStep(true);
    if(restored){
     const option=[...select.options].find(option=>option.value===(restored.index===null?'folder':String(restored.index))&&(restored.index===null||option.dataset.title===restored.trackTitle));
     select.selectedIndex=option?option.index:-1;
     status(option?'Gespeicherte Zuordnung geladen. Du kannst sie ändern oder eine andere Seite wählen.':'Gespeicherter Titel fehlt oder wurde geändert. Die bisherige Zuordnung bleibt erhalten.',!option);
    }else status('Gewählt: '+entry.title+'. Speichern übernimmt die Zuordnung.');
   }catch(error){status(error.message,true)}finally{if(run===version)lock(false)}
  }
  async function open() {
   if(busy||paused||!root.hidden)return;
   const run=++version;
   root.hidden=false;$('shelf').inert=true;$('reader').inert=true;$('app-exit').inert=true;
   $('media-discard').hidden=true;lock(true);status('Freigaben prüfen …');
   try {
    await core.available();
    if(root.hidden||paused||run!==version)return;
    const books=getBooks(),select=$('media-book');select.replaceChildren();
    for(const item of books)select.append(new Option(item.title,item.id));
    if(!books.length){status('Noch keine Bücher geladen. Zurückgehen und erneut öffnen.',true);return}
    if(book&&books.some(item=>item.id===book.id))select.value=book.id;
    lock(false);await chooseBook(select.value);$('media-close').focus();
   }catch(error){if(run===version)status(error.message,true)}finally{if(run===version)lock(false)}
  }
  function close(force=false) {
   if(busy)return;
   if(dirty&&!force){$('media-discard').hidden=false;$('media-discard-yes').focus();return}
   ++version;root.hidden=true;dirty=false;resetPresses();
   $('media-page-picker').hidden=true;
   $('shelf').inert=false;$('reader').inert=false;$('app-exit').inert=false;$('media-cup').focus();
  }
  $('media-cup').addEventListener('click',()=>{
   const now=Date.now();presses=presses.filter(time=>now-time<4000);presses.push(now);
   const cup=$('media-cup');cup.textContent=presses.length+'/3';cup.setAttribute('aria-label',presses.length+' von 3 Klicks für die Hörspiel-Zuordnung');
   if(pressReset!==null)clearTimeout(pressReset);
   pressReset=setTimeout(resetPresses,4000);
   if(presses.length===3){resetPresses();void open()}
  });
  $('media-cup').addEventListener('contextmenu',event=>event.preventDefault());
  $('media-close').onclick=()=>close();
  $('media-discard-yes').onclick=()=>close(true);
  $('media-discard-no').onclick=()=>{$('media-discard').hidden=true;$('media-close').focus()};
  root.addEventListener('keydown',event=>{
   event.stopPropagation();
   if(event.key==='Escape'){event.preventDefault();if(!$('media-page-picker').hidden)$('media-page-picker-close').click();else if(!$('media-discard').hidden)$('media-discard-no').click();else close()}
   if(event.key==='Tab'){
    const scope=!$('media-page-picker').hidden?$('media-page-picker'):$('media-discard').hidden?root:$('media-discard');
    const nodes=[...scope.querySelectorAll('button,input,select')].filter(n=>!n.disabled&&n.getClientRects().length);
    const first=nodes[0],last=nodes.at(-1);
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}
    if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}
   }
  });
  $('media-book').onchange=()=>{
   if(dirty){$('media-book').value=book.id;status('Bitte die Auswahl zuerst speichern oder mit „Auswahl zurücksetzen“ verwerfen.',true);return}
   void chooseBook($('media-book').value);
  };
  $('media-load-book').onclick=()=>{
   if(busy)return;
   if(dirty){status('Bitte zuerst speichern oder die Auswahl zurücksetzen. Gespeicherte Zuordnungen bleiben erhalten.',true);return}
   void chooseBook($('media-book').value);
  };
  let targetBefore='book';
  $('media-target').onchange=()=>{
   if(dirty){$('media-target').value=targetBefore;status('Bitte zuerst speichern oder die Auswahl zurücksetzen.',true);return}
   targetBefore=$('media-target').value;describe();pageNavigation();void restoreTarget(true);
  };
  $('media-reset-choice').onclick=()=>{void restoreTarget(true)};
  $('media-search-go').onclick=()=>{query=$('media-search').value.trim();void findFolders()};
  $('media-search').addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();$('media-search-go').click()}});
  $('media-folders-next').onclick=()=>findFolders(nextFolder);
  $('media-tracks-next').onclick=()=>loadTracks(folder,nextTrack);
  $('media-tracks').onchange=()=>{dirty=true;pageNavigation()};
  async function persist(remove=false) {
   if(busy||!book||!saved)return;
   const admin=options.getAdminLinks?.(book.id);
   if(admin&&(admin.bookLink!==undefined||Object.keys(admin.pages||{}).length)){status('Dieses Buch wird in der App-Verwaltung zugeordnet. Bitte dort bearbeiten und speichern.',true);return;}
   const target=$('media-target').value;
   if(!remove&&!folder){status('Bitte zuerst einen Hörspielordner auswählen.',true);return}
   const next=JSON.parse(JSON.stringify(saved));
   let link=null;
   if(!remove) {
    const select=$('media-tracks'),option=select.selectedOptions[0];
    if(!option){status('Bitte einen Titel wählen.',true);return}
    link=window.BookLibrary.reference({folderId:folder.id,folderTitle:folder.title,index:option.value==='folder'?null:Number(option.value),trackTitle:option.dataset.title||''});
   }
   if(target==='book')next.bookLink=link;else if(remove)delete next.pages[target];else next.pages[target]=link;
   lock(true);
   try {
    saved=await core.save(book.id,next,baseline);baseline=JSON.parse(JSON.stringify(saved));dirty=false;targetOptions(target);describe();
    status(remove?'Zuordnung entfernt. Hörspiel und Buch bleiben erhalten.':'Zuordnung gespeichert. Im Buch die Hörspiel-Taste antippen.');
    void refresh();
   }catch(error){status(error.message+' Die Auswahl bleibt geöffnet.',true)}finally{lock(false)}
  }
  $('media-save').onclick=()=>persist();
  $('media-remove').onclick=()=>{folder=null;clearTracks();dirty=false;void persist(true)};
  async function refresh() {
   const run=++readingVersion,context=options.getCurrent();currentLink=null;
   const key=context?context.id+'|'+context.path:'';
   if(key!==readerKey){readerKey=key;pageAudio.setPage(key,null)}
   $('linked-audio').hidden=true;
   if(!context||paused)return;
   try {
    const value=await core.load(context.id,options.getAdminLinks?.(context.id));
    if(run!==readingVersion||paused)return;
    currentLink=core.resolve(value,context.path);
    pageAudio.setPage(key,currentLink);
    $('linked-audio').hidden=Boolean(options.onReaderChange)||!currentLink;
    $('linked-audio-label').textContent=currentLink?.index===null?'Hörspiel':'Hörspiel ab Titel '+((currentLink?.index??0)+1);
   }catch(error){console.warn('Hörspiel-Zuordnung nicht lesbar:',error)}
  }
  $('linked-audio-play').onclick=async()=>{
   if(playBusy||!currentLink)return;
   playBusy=true;const link=currentLink,request=readingVersion;$('linked-audio-play').disabled=true;
   try {await beforePlayback();if(request!==readingVersion||paused)return;const result=await core.play(link);if(result&&request===readingVersion)$('linked-audio-status').textContent=''}
   catch(error){if(request===readingVersion)$('linked-audio-status').textContent=error.message}
   finally{playBusy=false;$('linked-audio-play').disabled=false}
  };
  $('linked-audio-stop').onclick=async()=>{
   ++readingVersion;
   try{await core.stop();$('linked-audio-status').textContent=''}
   catch(error){$('linked-audio-status').textContent=error.message}
  };
  async function selectMode(mode){
   const request=readingVersion;
   await beforePlayback();
   if(request!==readingVersion||paused)return;
   return pageAudio.select(mode==='continuous'?'on-turn':mode);
  }
  function cancel() {++readingVersion;core.cancel();void pageAudio.reset();readerKey='';pageAudio.setPage('',null);resetPresses();currentLink=null;$('linked-audio').hidden=true}
  sdk?.on?.('lifecycle.pause',()=>{paused=true;cancel();++version;lock(false)});
  sdk?.on?.('lifecycle.resume',()=>{paused=false;void refresh()});
  window.addEventListener('pagehide',cancel);
  return {refresh,cancel,open,selectMode,get readerState(){return pageAudio.state},interrupt:()=>{++readingVersion;core.cancel();void pageAudio.reset()}};
 }
 window.BookLibraryUI={create};
})();
