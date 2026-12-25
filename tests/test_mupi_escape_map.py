"""Map transitions with deterministic image-ready events; real artwork tested on device."""
import test_mupi_escape_browser as browser
import functools,threading

def main():
 browser.MOCK += r"""
 const sourceDescriptor=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');
 Object.defineProperty(HTMLImageElement.prototype,'src',{get(){return this.dataset.testSource||''},set(v){if(this.id==='room-image'){this.dataset.testSource=v;setTimeout(()=>this.onload?.(),0)}else sourceDescriptor.set.call(this,v)}});
 HTMLImageElement.prototype.decode=async()=>{};
 """
 browser.PROBE=r"""
 (async()=>{try{
 await wait(()=>!el('start').disabled);el('map-button').click();assert(!el('kita-map').hidden,'map missing');assert(el('map-drawing').querySelectorAll('g > svg').length===7,'missing room symbols');assert(el('map-drawing').querySelectorAll('image').length===0,'map loads full room images');el('map-close').click();el('start').click();
 const ready=()=>el('loading').hidden&&el('answers').querySelector('.answer:not(:disabled)');await wait(ready);
 for(let i=0;i<7;i++){
  assert(el('room-title').textContent===EscapeModel.rooms[i].title,'wrong room');
  if(i===0){const wrong=[...el('answers').children].find(b=>b.dataset.answer!==EscapeModel.rooms[i].answer);wrong.click();await new Promise(r=>setTimeout(r,1400));assert(el('kita-map').hidden,'wrong answer advanced');}
  if(i===1){const original=window.requestAnimationFrame;window.restoreFrames=()=>window.requestAnimationFrame=original;let clock=0;window.requestAnimationFrame=fn=>original(()=>fn(clock+=5000));}
  el('answers').querySelector('[data-answer="'+EscapeModel.rooms[i].answer+'"]').click();
  await wait(()=>!el('kita-map').hidden);assert(el('map-close').hidden,'transition close active');
  if(i===1){await new Promise(r=>setTimeout(r,300));assert(!el('kita-map').hidden,'slow frame skipped journey');assert(el('room-title').textContent==='Gruppenraum','opened room before journey finished');await wait(()=>el('map-mupi').getAttribute('transform')==='translate(595 90)');await new Promise(r=>setTimeout(r,50));assert(!el('kita-map').hidden,'arrival not displayed');}
  if(i===0){events['lifecycle.pause']();await new Promise(r=>setTimeout(r,2600));assert(el('room-title').textContent===EscapeModel.rooms[0].title,'advanced during pause');el('resume').click();}
  if(i<6)await wait(ready);else await wait(()=>!el('ending').hidden);if(i===1)window.restoreFrames();
 }
 assert(data.completed===7&&data.finished,'progress lost');parent.postMessage('PASS','*');
 }catch(e){parent.postMessage('FAIL '+e.message,'*')}})();
 """
 server=browser.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(browser.Handler,directory=str(browser.APP)))
 thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
 try:browser.run(server,'map',800,480)
 finally:server.shutdown();server.server_close();thread.join()

if __name__=='__main__':main()
