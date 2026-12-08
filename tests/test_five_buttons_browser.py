"""Exercise the actual HTML/CSS and scripts in opaque admin/runtime iframes."""
import json,os,shutil,subprocess,tempfile,unittest,threading
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
APP=ROOT/'examples/five-buttons'
BROWSER=shutil.which('google-chrome') or shutil.which('chromium') or shutil.which('chromium-browser')

@unittest.skipUnless(BROWSER and os.environ.get('MUPIBOX_RUN_BROWSER_SMOKE')=='1','requires enabled Chromium')
class FiveButtonsBrowserTest(unittest.TestCase):
 def run_page(self,admin=False,width=800,height=480,scoped=False):
  folder=APP/'admin' if admin else APP
  html=(folder/'index.html').read_text(encoding='utf-8')
  original=html
  for href,p in [('style.css',folder/'style.css'),('panel.css',APP/'style.css')]:
   html=html.replace('<link rel="stylesheet" href="'+href+'">','<style>'+p.read_text(encoding='utf-8')+'</style>')
  for source in (['model.js','view.js','app.js'] if admin else ['mupibox-sdk.js','model.js','view.js','app.js']):
   html=html.replace('<script src="'+source+'"></script>','')
  common=r"""
const el=id=>document.getElementById(id),assert=(v,m)=>{if(!v)throw Error(m)};
const wait=async p=>{for(let i=0;i<100;i++){if(p())return;await new Promise(r=>setTimeout(r,10));}throw Error('timeout '+(el('message')||el('status')).textContent)};
const click=async node=>{const original=node.onclick;let result;node.onclick=function(e){result=Promise.resolve(original.call(this,e));return result};node.click();node.onclick=original;assert(result,'click ignored');await result;};
"""
  if admin:
   mock=r"""
let config=null,rev=1,sets=0,fail=true;
window.MuPiBoxAdminSDK={settings:{get:async()=>({value:structuredClone(config||window.FiveButtons.defaults()),revision:'r'+rev}),set:async(value,opts)=>{
 if(opts.expectedRevision!=='r'+rev)throw Error('conflict');if(fail)throw Error('quota');config=structuredClone(value);rev++;sets++;return {revision:'r'+rev};
}}};
"""
   probe=r"""
await wait(()=>!el('reload').disabled&&el('fields').children.length===5&&el('message').textContent.includes('geladen'));
assert(el('save').disabled,'clean form is dirty');
el('color_0').value='#a030dd';el('color_0').dispatchEvent(new Event('input'));
el('shape_0').value='square';el('shape_0').dispatchEvent(new Event('change'));
el('action_0').value='stop';el('action_0').dispatchEvent(new Event('change'));
el('symbols').checked=true;el('symbols').dispatchEvent(new Event('change'));
assert(el('preview').children[0].classList.contains('square'),'shape preview missing');
assert(el('preview').children[0].style.getPropertyValue('--paint')==='#a030dd','color preview missing');
await click(el('preview').children[0]);assert(sets===0,'preview saves or plays');
await click(el('save'));assert(el('message').textContent==='quota'&&!el('save').disabled,'failure lost draft');
fail=false;await click(el('save'));assert(sets===1&&config.action_0==='stop'&&config.shape_0==='square'&&config.color_0==='#a030dd'&&config.symbols,'save mismatch');
assert(el('save').disabled,'saved form still dirty');
await click(el('reload'));assert(el('shape_0').value==='square'&&el('color_0').value==='#a030dd','reload lost settings');
el('shape_0').value='rounded';el('shape_0').dispatchEvent(new Event('change'));
await click(el('reload'));assert(el('discard').open,'reload has no dirty guard');el('keep').click();
assert(el('shape_0').value==='rounded','cancel loses draft');
rev++;await click(el('save'));assert(sets===1&&el('message').textContent.includes('woanders geändert'),'concurrent settings overwritten');
"""
  else:
   mock=r"""
const calls=[],events={};let allow=true;
window.MuPiBoxSDK={isHosted:true,config:{get:async()=>window.FiveButtons.defaults()},supports:async()=>allow,playback:{transport:async action=>calls.push(action),control:async action=>calls.push(action)},exit:async()=>calls.push('exit'),on:(name,fn)=>events[name]=fn};
"""
   probe=r"""
await wait(()=>el('board').children.length===5&&!el('board').children[0].disabled);
assert(calls.length===0,'opening starts playback');
const buttons=[...el('board').children],boxes=buttons.map(b=>b.getBoundingClientRect());
assert(boxes.every(b=>b.width>=52&&b.height>=52&&b.left>=0&&b.top>=0&&b.right<=innerWidth&&b.bottom<=innerHeight),'touch target outside screen');
assert(Math.abs(boxes[0].y-boxes[2].y)<2&&boxes[3].y>boxes[0].y+50&&boxes[3].x>boxes[0].x&&boxes[4].x<boxes[2].x,'3+2 layout incorrect');
for(const button of buttons)await click(button);
assert(calls.join(',')==='previous,play_pause,next,volume_down,volume_up','wrong command mapping');
events['lifecycle.pause']();assert(buttons.every(b=>b.disabled),'pause keeps buttons active');
events['lifecycle.resume']();await wait(()=>!el('board').children[0].disabled);
allow=false;await click(el('board').children[0]);assert(el('status').textContent.includes('freigeben'),'missing permission not visible');
el('status').textContent='';
"""
  scripts='\n'.join((APP/name).read_text(encoding='utf-8') for name in ['model.js','view.js'])+'\n'+(folder/'app.js').read_text(encoding='utf-8')
  errors="window.addEventListener('error',e=>parent.postMessage('FAIL SCRIPT: '+e.message,'*'));"
  html=html.replace('</body>','<script>'+errors+common+mock+scripts+'\n(async()=>{try{'+probe+"parent.postMessage('PASS','*')}catch(e){parent.postMessage('FAIL: '+e.message+' '+e.stack,'*')}})();</script></body>")
  server=None;denied=[]
  if scoped:
   # Serve the real separate files. The host allows the admin subtree only;
   # inlining root assets here would hide the original deployment bug.
   payload=original.replace('<script src="model.js">','<script>'+errors+common+mock+'</script><script src="model.js">',1)
   payload=payload.replace('</body>','<script>(async()=>{try{'+probe+"parent.postMessage('PASS','*')}catch(e){parent.postMessage('FAIL: '+e.message+' '+e.stack,'*')}})();</script></body>")
   class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def do_GET(self):
     prefix='/lease/admin/'
     relative=self.path[len(prefix):] if self.path.startswith(prefix) else ''
     if not relative or '/' in relative or relative not in {p.name for p in (APP/'admin').iterdir() if p.is_file()}:
      denied.append(self.path);self.send_error(403);return
     if relative=='index.html':data=payload.encode('utf-8');mime='text/html'
     else:
      data=(APP/'admin'/relative).read_bytes();mime='text/css' if relative.endswith('.css') else 'text/javascript'
     self.send_response(200);self.send_header('Content-Type',mime+'; charset=utf-8');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
   server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
   threading.Thread(target=server.serve_forever,daemon=True).start()
  outer="<!doctype html><body style='margin:0;background:#111' data-result='pending'><iframe sandbox='allow-scripts' id='app' style='display:block;border:0;width:"+str(width)+"px;height:"+str(height)+"px'></iframe><script>window.addEventListener('message',e=>{if(e.source===document.getElementById('app').contentWindow)document.body.dataset.result=e.data});document.getElementById('app').srcdoc="+json.dumps(html).replace('</','<\\/')+';</script>'
  if scoped:
   outer=outer[:outer.index("document.getElementById('app').srcdoc=")]+"document.getElementById('app').src='http://127.0.0.1:"+str(server.server_port)+"/lease/admin/index.html';</script>"
  output=ROOT/'dist';output.mkdir(exist_ok=True)
  screenshot=output/('five-buttons-'+('admin' if admin else str(width)+'x'+str(height))+'.png')
  with tempfile.TemporaryDirectory() as tmp:
   p=Path(tmp)/'test.html';p.write_text(outer,encoding='utf-8')
   result=subprocess.run([BROWSER,'--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--disable-site-isolation-trials','--no-first-run','--disable-background-networking','--user-data-dir='+str(Path(tmp)/'profile'),'--window-size='+str(width+30)+','+str(height+100),'--virtual-time-budget=12000','--screenshot='+str(screenshot),'--dump-dom',p.as_uri()],capture_output=True,text=True,timeout=60)
  self.assertEqual(result.returncode,0,result.stderr[-2000:])
  self.assertIn('data-result="PASS"',result.stdout[:3000],result.stdout[:3000]+'\n'+result.stderr[-2000:])
  if server:server.shutdown();server.server_close();self.assertEqual(denied,[],'admin requested resources outside its subtree')
 def test_runtime_small_landscape_and_portrait(self):
  for width,height in [(800,480),(480,320),(480,800)]:
   with self.subTest(width=width,height=height):self.run_page(width=width,height=height)
 def test_admin_preview_save_conflict_and_reload(self):self.run_page(admin=True,width=1100,height=800)
 def test_admin_loads_separate_files_inside_lease(self):self.run_page(admin=True,width=1100,height=800,scoped=True)

if __name__=='__main__':unittest.main()
