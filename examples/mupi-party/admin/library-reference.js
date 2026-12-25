/* Indexed media references only; no paths, URLs or player internals. */
(() => {
 'use strict';
 const hex=v=>typeof v==='string'&&/^[a-f0-9]{32}$/i.test(v);
 function reference(v){
  if(!v||!hex(v.folderId)||!hex(v.trackId)||!hex(v.revision)||!Number.isSafeInteger(v.index)||v.index<0||
    typeof v.folderTitle!=='string'||v.folderTitle.length>500||typeof v.trackTitle!=='string'||v.trackTitle.length>500)
    throw Error('Ungültige oder veraltete Hörspiel-Zuordnung. Bitte den Titel erneut auswählen.');
  return {folderId:v.folderId,folderTitle:v.folderTitle,index:v.index,trackTitle:v.trackTitle,trackId:v.trackId,revision:v.revision};
 }
 async function play(sdk,value){
  const link=reference(value);
  if(!sdk?.library||!sdk.capabilities||!await sdk.supports('library.play')||(await sdk.capabilities()).libraryTrackReferences!==true)
    throw Error('Sichere Hörspiel-Wiedergabe benötigt eine aktuelle MuPiBox und die Freigabe media-library-control.');
  try{return await sdk.library.play(link.folderId,link.index,{track_id:link.trackId,revision:link.revision});}
  catch(error){if(error.status===409||error.status===404)throw Error('Der Titel fehlt oder wurde geändert. Bitte in der App-Verwaltung neu zuordnen.');throw error;}
 }
 const api={reference,play};if(typeof module!=='undefined')module.exports=api;if(typeof window!=='undefined')window.LibraryReference=api;
})();
