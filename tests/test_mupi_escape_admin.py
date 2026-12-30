"""Exercise the editor with mocked settings bridge and image readiness."""
import functools,threading
import test_mupi_escape_browser as b

def main():
 b.APP=b.APP/'admin'
 b.MOCK+=r"""
 let adminValue={voice:false,remember:true,findInPicture:true,ownerData:'keep'},adminRevision='r1',saveCalls=0,failSave=false;
 window.MuPiBoxAdminSDK={settings:{get:async()=>({value:structuredClone(adminValue),revision:adminRevision}),set:async(v,options)=>{saveCalls++;assert(options.expectedRevision===adminRevision,'revision missing');if(failSave)throw Error('test failed save');adminValue=structuredClone(v);adminRevision='r'+(saveCalls+1);}}};
 const srcDescriptor=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');Object.defineProperty(HTMLImageElement.prototype,'src',{get(){return this.dataset.source||''},set(v){if(this.id==='room-picture'){this.dataset.source=v;this.width=1672;this.height=941;setTimeout(()=>this.onload?.(),0);}else srcDescriptor.set.call(this,v);}});
 """
 b.PROBE=r"""
 (async()=>{try{
 await wait(()=>!el('add').disabled);await wait(()=>!el('mark').disabled);assert(el('objects').children.length===6,'defaults missing');
 el('add').click();const customId=el('objects').querySelector('.selected').dataset.id;el('name').value='Mein roter Schuh';el('name').dispatchEvent(new Event('input'));
 el('save').click();await settle();assert(saveCalls===0,'unmarked object saved');assert(el('status').textContent.includes('markieren'),'missing validation');
 el('mark').click();const stage=el('stage'),r=el('room-picture').getBoundingClientRect();stage.setPointerCapture=()=>{};stage.releasePointerCapture=()=>{};
 function pointer(type,x,y){stage.dispatchEvent(new PointerEvent(type,{bubbles:true,pointerId:1,button:0,clientX:r.left+r.width*x,clientY:r.top+r.height*y}));}
 pointer('pointerdown',.6,.7);pointer('pointermove',.2,.3);pointer('pointerup',.2,.3);assert(el('preview').querySelector('svg'),'preview missing');
 el('question').value='Wo ist mein Schuh?';el('question').dispatchEvent(new Event('input'));el('hint').value='Unter der Bank.';el('hint').dispatchEvent(new Event('input'));el('save').click();await wait(()=>el('status').textContent.startsWith('Gespeichert.'));
 let saved=adminValue.searchObjects.garderobe.find(o=>o.id===customId);assert(saved.name==='Mein roter Schuh','name lost');assert(saved.focus.every((n,i)=>Math.abs(n-[.2,.3,.4,.4][i])<.00002),'wrong normalized area');assert(adminValue.ownerData==='keep','unrelated settings lost');assert(saved.question==='Wo ist mein Schuh?','speech lost');
 const config=EscapeModel.objectPools(adminValue.searchObjects);assert(config[0].some(o=>o.answer===customId),'game does not receive marker');
 el('name').value='Entwurf bleibt';el('name').dispatchEvent(new Event('input'));failSave=true;el('save').click();await wait(()=>el('status').textContent.includes('test failed save'));assert(el('name').value==='Entwurf bleibt','failed save lost draft');failSave=false;adminRevision='changed-elsewhere';const before=saveCalls;el('save').click();await wait(()=>el('status').textContent.includes('woanders'));assert(saveCalls===before,'conflict overwritten');assert(el('name').value==='Entwurf bleibt','conflict lost draft');
 el('room').value='1';el('room').dispatchEvent(new Event('change'));assert(el('objects').children.length===6,'room switch lost objects');el('room').value='0';el('room').dispatchEvent(new Event('change'));assert(el('objects').children.length===7,'room switch lost custom');
 parent.postMessage('PASS','*');
 }catch(e){parent.postMessage('FAIL '+e.message,'*')}})();
 """
 s=b.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(b.Handler,directory=str(b.APP)));t=threading.Thread(target=s.serve_forever,daemon=True);t.start()
 try:b.run(s,'admin-editor',1000,800)
 finally:s.shutdown();s.server_close();t.join()

if __name__=='__main__':main()
