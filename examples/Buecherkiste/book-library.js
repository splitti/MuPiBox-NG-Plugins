/* Local/NAS references only. The host owns browsing, permissions and playback. */
(() => {
 'use strict';
 const mediaReference=typeof module!=='undefined'?require('./library-reference.js'):window.LibraryReference;
 const idOK=v=>typeof v==='string'&&/^[0-9a-f]{32}$/i.test(v);
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 function reference(value) {
  if(!value||!idOK(value.folderId)||typeof value.folderTitle!=='string'||value.folderTitle.length>500||
     !(value.index===null||Number.isSafeInteger(value.index)&&value.index>=0)||
     typeof value.trackTitle!=='string'||value.trackTitle.length>500)throw Error('Ungültige Hörspiel-Zuordnung.');
  if(value.trackId!==undefined||value.revision!==undefined)return mediaReference.reference(value);
  return {folderId:value.folderId,folderTitle:value.folderTitle,index:value.index,trackTitle:value.trackTitle};
 }
 function storageKey(id) {
  if(typeof id!=='string'||!id||id.length>200)throw Error('Ungültige Buchkennung.');
  let a=2166136261,b=5381;
  for(const c of id){a=Math.imul(a^c.codePointAt(0),16777619)>>>0;b=(Math.imul(b,33)^c.codePointAt(0))>>>0}
  return 'bookmedia-'+a.toString(16).padStart(8,'0')+b.toString(16).padStart(8,'0');
 }
 function clean(value,id) {
  if(value===null||value===undefined)return {version:1,bookId:id,bookLink:null,pages:{}};
  if(value.version!==1||value.bookId!==id||!value.pages||Array.isArray(value.pages)||typeof value.pages!=='object')throw Error('Gespeicherte Zuordnung ist ungültig. Sie wurde nicht überschrieben.');
  const pages={};
  for(const [path,link] of Object.entries(value.pages)) {
   if(path.length>300||!/^books\/[A-Za-z0-9_-]+\/images\/[A-Za-z0-9_.-]+\.(jpg|jpeg|png|webp|gif)$/i.test(path)||path.includes('..'))throw Error('Ungültige Buchseite in der Zuordnung.');
   pages[path]=reference(link);
  }
  if(Object.keys(pages).length>200)throw Error('Zu viele Seitenzuordnungen.');
  return {version:1,bookId:id,bookLink:value.bookLink?reference(value.bookLink):null,pages};
 }
 function create(sdk) {
  let generation=0,playing=false;
  const cancel=()=>{generation++};
  async function available() {
   if(!sdk?.isHosted||!sdk.library||!sdk.storage)throw Error('Die Zuordnung funktioniert auf der Box mit SDK 1.2, nicht in der Web-Vorschau.');
   for(const method of ['library.folders','library.tracks','library.play','storage.get','storage.set']) {
    if(!await sdk.supports(method))throw Error('Hörspiel-Zuordnung nicht freigegeben. Bitte Box aktualisieren und die App-Rechte storage, media-library und media-library-control in der Verwaltung genehmigen.');
   }
  }
  async function load(id,overrides) {
   const saved=clean(await sdk.storage.get(storageKey(id)),id);
   if(overrides){if(overrides.bookLink!==undefined)saved.bookLink=overrides.bookLink===null?null:reference(overrides.bookLink);
    for(const [path,link] of Object.entries(overrides.pages||{})){if(link===null)delete saved.pages[path];else saved.pages[path]=reference(link);}}
   return clean(saved,id);
  }
  async function save(id,value,baseline) {
   const next=clean(value,id),current=await load(id);
   if(JSON.stringify(current)!==JSON.stringify(baseline))throw Error('Die Zuordnung wurde zwischenzeitlich geändert. Bitte neu öffnen.');
   if(new TextEncoder().encode(JSON.stringify(next)).length>60000)throw Error('Die Zuordnung ist zu groß. Bitte weniger Seiten verknüpfen.');
   await sdk.storage.set(storageKey(id),next);
   return next;
  }
  async function folders(query='',offset=0) {
   const result=await sdk.library.folders(query,offset,30);
   if(!Array.isArray(result?.folders)||!Number.isSafeInteger(result.nextOffset)||result.nextOffset< -1||result.nextOffset>=0&&result.nextOffset<=offset)throw Error('Ungültige Bibliotheksantwort.');
   return {...result,folders:result.folders.filter(v=>idOK(v.id)&&typeof v.title==='string').slice(0,30)};
  }
  async function tracks(id,offset=0) {
   const result=await sdk.library.tracks(id,offset,50);
   if(!Array.isArray(result?.tracks)||!Number.isSafeInteger(result.nextOffset)||result.nextOffset< -1||result.nextOffset>=0&&result.nextOffset<=offset)throw Error('Ungültige Titelliste.');
   return {...result,tracks:result.tracks.filter(v=>Number.isSafeInteger(v.index)&&v.index>=0&&typeof v.title==='string').slice(0,50)};
  }
  async function play(value) {
   const link=reference(value),run=++generation;
   if(!await sdk.supports('library.play'))throw Error('Wiedergabe nicht freigegeben. Bitte App-Berechtigungen prüfen.');
   if(link.trackId){
    if(run!==generation)return false;
    await mediaReference.play(sdk,link);playing=true;return true;
   }
   const current=await sdk.library.tracks(link.folderId,link.index??0,1);
   if(run!==generation)return false;
   const track=current?.tracks?.find(t=>t.index===(link.index??0));
   if(!track||link.index!==null&&track.title!==link.trackTitle)throw Error('Der verknüpfte Titel fehlt oder wurde geändert. Bitte über die Tasse neu zuordnen.');
   if(run!==generation)return false;
   await sdk.library.play(link.folderId,link.index===null?undefined:link.index);
   playing=true;return true;
  }
  async function stop() {
   cancel();
   if(!await sdk.supports('playback.control'))throw Error('Stopp nicht freigegeben. Bitte den MuPiBox-Player verwenden.');
   await sdk.playback.control('stop');playing=false;
  }
  function resolve(value,path) { return value&&own(value.pages,path)?value.pages[path]:value?.bookLink||null; }
  return {available,load,save,folders,tracks,play,stop,cancel,resolve,get playing(){return playing}};
 }
 const api={create,reference,storageKey,clean};
 if(typeof module!=='undefined')module.exports=api;
 if(typeof window!=='undefined')window.BookLibrary=api;
})();
