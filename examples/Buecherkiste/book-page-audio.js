/* Page changes are explicit. No duration guesses or automatic page turns. */
(() => {
 'use strict';
 function create({play,stop,cancel=()=>{},change=()=>{},error=()=>{}}) {
  let page='',link=null,mode=null,version=0,owned=false,tail=Promise.resolve();
  const notify=()=>change({linked:Boolean(link),mode});
  function invalidate(){version++;cancel()}
  function enqueue(action){
   tail=tail.catch(()=>{}).then(action).catch(e=>{mode=null;invalidate();notify();error(e)});
   return tail;
  }
  async function stopOwned(){if(owned){await stop();owned=false}}
  function start(){
   const run=version,selected=link;
   return enqueue(async()=>{
    await stopOwned();
    if(run!==version||!selected)return;
    // A play request already dispatched to the host must be stopped even if
    // navigation occurs before its promise resolves.
    owned=true;
    const result=await play(selected);
    if(result===false)owned=false;
   });
  }
  function setPage(key,value){
   const changed=key!==page,hadLink=Boolean(link);
   if(changed){invalidate();enqueue(stopOwned);if(mode!=='on-turn')mode=null}
   page=key;link=value;
   if(!key)mode=null;
   notify();
   if(mode==='on-turn'&&value&&(changed||!hadLink))void start();
  }
  function select(next){
   if(!['manual','on-turn'].includes(next))throw Error('Ungültiger Hörspielmodus.');
   if(mode===next)return reset();
   if(!link)return Promise.resolve();
   invalidate();mode=next;notify();return start();
  }
  function reset(){invalidate();mode=null;notify();return enqueue(stopOwned)}
  return {setPage,select,reset,get state(){return {linked:Boolean(link),mode}},get settled(){return tail}};
 }
 const api={create};
 if(typeof module!=='undefined')module.exports=api;
 if(typeof window!=='undefined')window.BookPageAudio=api;
})();
