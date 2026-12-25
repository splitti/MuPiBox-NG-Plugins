"""Completed adventures restart from the welcome button, with new search tasks."""
import functools,threading
import test_mupi_escape_browser as b

def main():
 b.MOCK=b.MOCK.replace(':null,writes=0',':{version:1,index:6,completed:7,finished:true,search:[0,0,0,0,0,0,0]},writes=0')
 b.MOCK+=r"""
 const sourceDescriptor=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');Object.defineProperty(HTMLImageElement.prototype,'src',{get(){return this.dataset.testSource||''},set(v){if(this.id==='room-image'){this.dataset.testSource=v;setTimeout(()=>this.onload?.(),0)}else sourceDescriptor.set.call(this,v)}});HTMLImageElement.prototype.decode=async()=>{};
 """
 b.PROBE=r"""
 (async()=>{try{await wait(()=>!el('start').disabled);assert(el('start').textContent.includes('Neues Abenteuer'),'completed game offers continue');assert(el('restart').hidden,'duplicate restart');el('start').click();await wait(()=>el('loading').hidden&&el('answers').querySelector('.answer:not(:disabled)'));assert(el('room-title').textContent==='Garderobe','restart opens finale');assert(el('ending').hidden,'old finale still shown');await settle();assert(data.completed===0&&data.index===0&&!data.finished,'old completion saved');assert(data.search.every(n=>n!==0),'search objects not refreshed');parent.postMessage('PASS','*');}catch(e){parent.postMessage('FAIL '+e.message,'*')}})();
 """
 s=b.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(b.Handler,directory=str(b.APP)));t=threading.Thread(target=s.serve_forever,daemon=True);t.start()
 try:b.run(s,'completed',480,320)
 finally:s.shutdown();s.server_close();t.join()

if __name__=='__main__':main()
