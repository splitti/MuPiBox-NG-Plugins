"""Picture taps at rendered coordinates with deterministic image load; no artwork decoding claim."""
import functools,threading
import test_mupi_escape_browser as b

def main():
 b.MOCK=b.MOCK.replace("remember:true,labels:","remember:true,findInPicture:true,labels:")
 b.MOCK+=r"""
 const sourceDescriptor=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');
 Object.defineProperty(HTMLImageElement.prototype,'src',{get(){return this.dataset.testSource||''},set(v){if(this.id==='room-image'){this.dataset.testSource=v;setTimeout(()=>this.onload?.(),0)}else sourceDescriptor.set.call(this,v)}});
 Object.defineProperty(HTMLImageElement.prototype,'naturalWidth',{get(){return 1672}});Object.defineProperty(HTMLImageElement.prototype,'naturalHeight',{get(){return 941}});HTMLImageElement.prototype.decode=async()=>{};
 """
 b.PROBE=r"""
 (async()=>{try{
 await wait(()=>!el('start').disabled);el('start').click();const ready=()=>el('loading').hidden&&el('answers').querySelector('.answer:not(:disabled)');await wait(ready);
 function tap(x,y){const r=el('room-image').getBoundingClientRect();assert(r.width>100&&r.height>50,'room unclickable');el('room-image').dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:r.left+r.width*x,clientY:r.top+r.height*y}));}
 for(let i=0;i<7;i++){
  assert(el('answers').children.length===1,'not a single target');const target=el('answers').firstElementChild;target.click();await settle();assert(!target.disabled,'target card completed room');
  const [x,y,w,h]=EscapeModel.searches[i][data.search[i]].focus;
  tap(.99,.99);await settle();assert(el('next').hidden,'background counted');
  if(i===0){events['lifecycle.pause']();tap(x+w/2,y+h/2);await settle();assert(el('next').hidden,'paused tap counted');el('resume').click();el('look').click();await new Promise(r=>setTimeout(r,80));}
  tap(x+w/2,y+h/2);await settle();assert(!el('next').hidden,'target tap missed');assert(target.disabled,'duplicate tap accepted');
  await wait(()=>!el('kita-map').hidden);if(i<6)await wait(ready);else await wait(()=>!el('ending').hidden);
 }
 assert(data.completed===7&&data.finished,'route unfinished');parent.postMessage('PASS','*');
 }catch(e){parent.postMessage('FAIL '+e.message,'*')}})();
 """
 s=b.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(b.Handler,directory=str(b.APP)));t=threading.Thread(target=s.serve_forever,daemon=True);t.start()
 try:b.run(s,'search',480,320)
 finally:s.shutdown();s.server_close();t.join()

if __name__=='__main__':main()
