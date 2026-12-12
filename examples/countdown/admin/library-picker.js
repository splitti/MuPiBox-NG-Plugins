/* A read-only admin picker. Selection is a draft until the app saves it. */
(() => {
 'use strict';
 function create(sdk){
  const dialog=document.createElement('dialog');dialog.className='library-picker';dialog.setAttribute('aria-label','Hörspiel auswählen');
  function node(tag,text){const n=document.createElement(tag);if(text)n.textContent=text;return n;}
  const heading=node('h3','Hörspiel auswählen'),query=node('input'),search=node('button','Suchen'),folders=node('div'),tracks=node('div'),
    folderNext=node('button','Weitere Ordner'),trackNext=node('button','Weitere Titel'),notice=node('p'),close=node('button','Abbrechen');
  query.maxLength=80;query.placeholder='Hörspielordner suchen';query.setAttribute('aria-label','Hörspielordner suchen');notice.setAttribute('role','status');
  for(const button of [search,folderNext,trackNext,close])button.type='button';
  const row=node('div'),columns=node('div');row.className='library-search';columns.className='library-columns';
  const left=node('section'),right=node('section');left.append(folders,folderNext);right.append(tracks,trackNext);columns.append(left,right);row.append(query,search);
  dialog.append(heading,row,columns,notice,close);document.body.append(dialog);
  let resolve=null,generation=0,busy=false,folder=null,folderOffset=-1,trackOffset=-1,lastQuery='';
  function message(error){notice.textContent=error?.status===403?'Bibliothek nicht freigegeben. Bitte unter Berechtigungen & Freigaben „Admin-Bibliothek lesen“ erlauben.':error?.status===404?'Der Ordner fehlt oder ist gesperrt. Bitte erneut suchen.':error?.message||String(error);}
  function lock(value){busy=value;for(const b of dialog.querySelectorAll('button,input'))b.disabled=value;close.disabled=false;folderNext.disabled=value||folderOffset<0;trackNext.disabled=value||trackOffset<0||!folder;}
  function finish(value){++generation;dialog.close();const done=resolve;resolve=null;done?.(value);}
  close.onclick=()=>finish(null);dialog.oncancel=e=>{e.preventDefault();finish(null);};
  function page(data,key,offset){if(!Array.isArray(data?.[key])||!Number.isSafeInteger(data.nextOffset)||data.nextOffset< -1||data.nextOffset>=0&&data.nextOffset<=offset)throw Error('Ungültige Bibliotheksantwort.');return data;}
  async function find(offset=0){
   if(busy)return;const token=++generation;lock(true);notice.textContent='Ordner werden geladen …';
   try{const data=page(await sdk.library.folders(lastQuery,offset,30),'folders',offset);if(token!==generation)return;
    folders.replaceChildren();folderOffset=data.nextOffset;
    for(const entry of data.folders){if(!/^[a-f0-9]{32}$/i.test(entry.id)||typeof entry.title!=='string')continue;const b=node('button',entry.title);b.type='button';b.onclick=()=>loadTracks(entry,0);folders.append(b);}
    notice.textContent=data.folders.length?'Ordner auswählen.':folderOffset>=0?'Keine Treffer auf dieser Seite. Weitere Ordner laden.':'Keine passenden Ordner gefunden.';
   }catch(error){if(token===generation)message(error);}finally{if(token===generation)lock(false);}
  }
  async function loadTracks(entry,offset){
   if(busy)return;const token=++generation;lock(true);notice.textContent='Titel werden geladen …';
   try{const data=page(await sdk.library.tracks(entry.id,offset,50),'tracks',offset);if(token!==generation)return;
    folder=entry;tracks.replaceChildren(node('strong',entry.title));trackOffset=data.nextOffset;
    for(const track of data.tracks){let link;try{link=window.LibraryReference.reference({folderId:entry.id,folderTitle:entry.title,index:track.index,trackTitle:track.title,trackId:track.track_id,revision:track.revision});}catch{continue;}
     const b=node('button',(track.index+1)+'. '+track.title);b.type='button';b.onclick=()=>finish(link);tracks.append(b);}
    notice.textContent=tracks.children.length>1?'Titel antippen, um ihn zu übernehmen. Änderungen anschließend speichern.':trackOffset>=0?'Weitere Titel laden.':'Keine sicher verknüpfbaren Titel. Bitte die Bibliothek neu indizieren.';
   }catch(error){if(token===generation){tracks.replaceChildren();message(error);}}finally{if(token===generation)lock(false);}
  }
  search.onclick=()=>{lastQuery=query.value.trim();void find();};query.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();search.click();}};
  folderNext.onclick=()=>find(folderOffset);trackNext.onclick=()=>loadTracks(folder,trackOffset);
  return {open(label){if(resolve)return Promise.resolve(null);heading.textContent='Hörspiel für '+label;dialog.showModal();lock(false);
    const result=new Promise(done=>{resolve=done;});
    if(!sdk?.library?.folders||!sdk.library.tracks){notice.textContent='Diese Auswahl benötigt MuPiBox NG 1.0.7-alpha.1 oder neuer.';}
    else if(folder)void loadTracks(folder,0);else void find();return result;
   },cancel:()=>{if(resolve)finish(null);}};
 }
 window.AdminLibraryPicker={create};
})();
