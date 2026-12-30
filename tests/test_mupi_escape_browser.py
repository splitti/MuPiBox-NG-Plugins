"""Exercise shipped MuPi-Escape HTML/scripts with a mocked host in opaque frames."""
import base64,functools,html,json,os,re,subprocess,tempfile,threading
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];APP=ROOT/'examples/mupi-escape'
EDGE=Path(os.environ.get('MUPIBOX_TEST_BROWSER',r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'))
MOCK=r"""
const assert=(v,m)=>{if(!v)throw Error(m)},el=id=>document.getElementById(id),settle=async()=>{for(let i=0;i<35;i++)await Promise.resolve()},wait=async p=>{for(let i=0;i<1000;i++){if(p())return;await new Promise(r=>setTimeout(r,20))}throw Error('timeout '+el('notice').textContent+' '+window.lastImageError+' '+el('loading-text').textContent+' paused='+!el('pause').hidden)};
let data=TEST_CASE==='resume'?{version:1,index:3,completed:3,finished:false}:null,writes=0,failWrites=false,speech=[],events={},breakImages=false,holdDecode=TEST_CASE==='loading',releaseOld;
const nativeDecode=HTMLImageElement.prototype.decode;HTMLImageElement.prototype.decode=function(){if(breakImages)return Promise.reject(Error('test image unavailable'));if(holdDecode)return new Promise(r=>releaseOld=r);return nativeDecode.call(this)};
window.MuPiBoxSDK={isHosted:true,config:{get:async()=>({voice:TEST_CASE!=='resume',remember:true,labels:TEST_CASE==='resume'})},storage:{get:async()=>structuredClone(data),set:async(k,v)=>{if(failWrites)throw Error('quota');writes++;data=structuredClone(v)}},on:(n,f)=>events[n]=f,exit:async()=>{},tts:{status:async()=>({available:true}),stop:async()=>true,speak:async text=>{speech.push(text);if(TEST_CASE==='slow')return new Promise(()=>{});return {done:true}}}};
"""
PROBE=r"""
(async()=>{try{
await settle();await wait(()=>!el('start').disabled);assert(speech.length===0,'autoplay before start');el('start').click();
const ready=()=>el('loading').hidden&&el('answers').querySelector('.answer:not(:disabled)');
if(TEST_CASE==='loading'){
 await wait(()=>!!releaseOld);events['lifecycle.pause']();assert(!el('pause').hidden,'pause during decode missing');holdDecode=false;el('resume').click();await wait(ready);releaseOld();await settle();assert(el('room-title').textContent==='Garderobe','late decode replaced scene');
}else await wait(ready);
function layout(){
 assert(document.documentElement.scrollWidth<=innerWidth+1,'horizontal overflow');assert(document.body.scrollHeight<=innerHeight+1,'vertical overflow');
 const scene=el('scene').getBoundingClientRect(),image=el('room-image').getBoundingClientRect();assert(image.width>200&&image.height>100,'picture too small');assert(image.left>=scene.left-1&&image.right<=scene.right+1&&image.top>=scene.top-1&&image.bottom<=scene.bottom+1,'cropped room picture');
 for(const button of el('answers').children){const r=button.getBoundingClientRect();assert(r.width>=48&&r.height>=48,'answer target too small');assert(r.right<=innerWidth+1&&r.bottom<=innerHeight+1,'answer outside viewport');assert(r.left>=scene.right-1,'answer covers picture');}
}
layout();
if(TEST_CASE==='resume'){
 assert(el('room-title').textContent==='Werkraum','saved room not resumed');assert([...el('answers').querySelectorAll('.answer-label')].every(n=>!n.hidden),'labels missing');el('previous').click();await wait(ready);assert(el('room-title').textContent==='Turnraum','previous room lost');assert(!el('next').hidden,'completed room locked');el('next').click();await wait(ready);assert(el('room-title').textContent==='Werkraum','next room lost');assert(speech.length===0,'muted session spoke');
}else{
 for(let i=0;i<7;i++){
  const room=EscapeModel.rooms[i];assert(el('room-title').textContent===room.title,'wrong room '+i);assert(el('answers').children.length===3,'not three answers');layout();
  if(i===0){el('help').click();await settle();assert(!el('hint-ring').hidden,'hint missing');el('look').click();assert(el('game').classList.contains('inspect'),'zoom missing');el('show-answers').click();assert(!el('game').classList.contains('inspect'),'zoom not closed');}
  if(i===1){events['lifecycle.pause']();assert([...el('answers').children].every(b=>b.disabled),'pause leaves answers active');events['lifecycle.resume']();assert(!el('pause').hidden,'auto resumed without confirmation');el('resume').click();assert(el('pause').hidden,'resume overlay stuck');}
  const wrong=[...el('answers').children].find(b=>b.dataset.answer!==room.answer);wrong.click();await settle();assert(el('next').hidden,'wrong answer opened room');assert(!wrong.disabled,'wrong answer locked game');
  if(i===4)failWrites=true;
  el('answers').querySelector('[data-answer="'+room.answer+'"]').click();await settle();assert(!el('next').hidden,'correct answer did not unlock room');assert([...el('answers').children].every(b=>b.disabled),'duplicate answers accepted');
  if(i===4){assert(el('notice').textContent.includes('Fortschritt'),'write failure silent');failWrites=false;}
  if(i===2)breakImages=true;
  el('next').click();
  if(i===2){await wait(()=>!el('retry').hidden);assert(el('room-image').hidden,'stale picture on error');assert([...el('answers').children].every(b=>b.disabled),'answer active before picture');breakImages=false;el('retry').click();}
  if(i<6)await wait(ready);
 }
 await settle();assert(!el('ending').hidden,'pickup finale missing');assert(data.completed===7&&data.finished,'final progress not saved');
 el('again').click();assert(el('confirm-restart').open,'restart has no confirmation');el('cancel-restart').click();assert(data.completed===7,'cancel reset progress');el('again').click();el('do-restart').click();await wait(ready);await settle();assert(data.completed===0,'restart did not reset');layout();
}
parent.postMessage('PASS','*');
}catch(e){parent.postMessage('FAIL '+e.message,'*')}})();
"""
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
 def end_headers(self):
  self.send_header('Access-Control-Allow-Origin','*');self.send_header('Access-Control-Allow-Private-Network','true');super().end_headers()
 def do_GET(self):
  if self.path=='/__escape_probe__.html':
   body=self.server.test_page;self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body)
  else:super().do_GET()

def run(server,kind,w,h):
 text=(APP/'index.html').read_text(encoding='utf-8-sig');text=text.replace('<head>','<head><base href="http://127.0.0.1:'+str(server.server_port)+'/">')
 for name in re.findall(r'<script src="([^"]+)"></script>',text):
  code='' if name=='mupibox-sdk.js' else (APP/name).read_text(encoding='utf-8-sig')
  if name=='app.js':code=code.replace('catch(error){if(request!==epoch)return;', 'catch(error){window.lastImageError=String(error);if(request!==epoch)return;')
  text=text.replace('<script src="'+name+'"></script>','<script>'+code+'</script>')
 pictures={}
 text=text.replace('<body>','<body><script>const TEST_PICTURES='+json.dumps(pictures)+';const TEST_CASE='+json.dumps(kind)+';'+MOCK+'</script>')
 text=text.replace('</body>','<script>'+PROBE+'</script></body>')
 outer='<!doctype html><body style="margin:0"><iframe id="frame" sandbox="allow-scripts" style="border:0;width:'+str(w)+'px;height:'+str(h)+'px"></iframe><script>window.addEventListener("message",e=>document.body.dataset.result=e.data);document.getElementById("frame").getBoundingClientRect();document.getElementById("frame").srcdoc='+json.dumps(text).replace('</',r'<\/')+'</script>'
 out=ROOT/'dist';out.mkdir(exist_ok=True)
 with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
  tmp=Path(tmp);server.test_page=outer.encode('utf-8');page_url='http://127.0.0.1:'+str(server.server_port)+'/__escape_probe__.html';shot=out/f'escape-{kind}-{w}x{h}.png'
  node=os.environ.get('MUPIBOX_TEST_NODE','node')
  args=[node,'--experimental-websocket',str(ROOT/'tests/mupi_escape_browser_driver.cjs'),str(EDGE),page_url,str(tmp/'profile'),str(w+30),str(h+160),str(shot)]
  result=subprocess.run(args,capture_output=True,encoding='utf-8',errors='replace',timeout=60)
  found=[line for line in result.stdout.splitlines() if line.startswith('{')]
  answer=json.loads(found[-1]) if found else {}
  outcome=answer.get('outcome','NO RESULT')
  print(kind,w,h,outcome,flush=True)
  if outcome!='PASS':raise RuntimeError(outcome+' '+result.stderr[-6000:])

def main():
 server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(APP)));thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
 try:
  for args in [('story',800,480),('slow',480,320),('resume',800,480),('loading',480,320)]:run(server,*args)
 finally:server.shutdown();server.server_close();thread.join()
if __name__=='__main__':main()
