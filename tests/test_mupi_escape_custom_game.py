"""Verify shipped game consumes admin-defined names, text and hit regions."""
import functools,threading
import test_mupi_escape_browser as b

def main():
 b.MOCK=b.MOCK.replace('remember:true,labels:',"remember:true,findInPicture:true,searchObjects:{garderobe:[{id:'own-hat',name:'Mein Hut',question:'Tippe auf meinen Hut.',hint:'Gelber Hut.',focus:[.65,.24,.13,.23],enabled:true}]},labels:")
 b.MOCK+=r"""
 const sourceDescriptor=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');Object.defineProperty(HTMLImageElement.prototype,'src',{get(){return this.dataset.source||''},set(v){if(this.id==='room-image'){this.dataset.source=v;setTimeout(()=>this.onload?.(),0)}else sourceDescriptor.set.call(this,v)}});Object.defineProperty(HTMLImageElement.prototype,'naturalWidth',{get(){return 1672}});Object.defineProperty(HTMLImageElement.prototype,'naturalHeight',{get(){return 941}});HTMLImageElement.prototype.decode=async()=>{};
 """
 b.PROBE=r"""
 (async()=>{try{await wait(()=>!el('start').disabled);el('start').click();await wait(()=>el('loading').hidden&&el('answers').querySelector('.answer:not(:disabled)'));assert(el('question').textContent==='Tippe auf meinen Hut.','custom prompt ignored');const target=el('answers').firstElementChild;assert(target.dataset.answer==='own-hat','custom target missing');assert(target.getAttribute('aria-label')==='Gesucht: Mein Hut','custom name ignored');el('help').click();assert(el('feedback').textContent==='Gelber Hut.','custom hint ignored');const rect=el('room-image').getBoundingClientRect();function tap(x,y){el('room-image').dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:rect.left+x*rect.width,clientY:rect.top+y*rect.height}));}tap(.52,.75);await settle();assert(el('next').hidden,'old default target accepted');tap(.70,.33);await settle();assert(!el('next').hidden,'custom hit rejected');assert(data.searchIds[0]==='own-hat','object identity not saved');parent.postMessage('PASS','*');}catch(e){parent.postMessage('FAIL '+e.message,'*')}})();
 """
 s=b.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(b.Handler,directory=str(b.APP)));t=threading.Thread(target=s.serve_forever,daemon=True);t.start()
 try:b.run(s,'custom-game',480,320)
 finally:s.shutdown();s.server_close();t.join()

if __name__=='__main__':main()
