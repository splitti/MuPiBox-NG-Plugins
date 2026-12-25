"""Exercise the actual HTML/CSS and scripts in opaque admin/runtime iframes."""
import json,os,shutil,subprocess,tempfile,unittest,threading,time,urllib.request
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
APP=ROOT/'examples/five-buttons'
BROWSER=os.environ.get('MUPIBOX_TEST_BROWSER') or shutil.which('google-chrome') or shutil.which('chromium') or shutil.which('chromium-browser')

@unittest.skipUnless(BROWSER and os.environ.get('MUPIBOX_RUN_BROWSER_SMOKE')=='1','requires enabled Chromium')
class FiveButtonsBrowserTest(unittest.TestCase):
 def run_page(self,admin=False,width=800,height=480,scoped=False):
  folder=APP/'admin' if admin else APP
  html=(folder/'index.html').read_text(encoding='utf-8')
  original=html
  for href,p in [('style.css',folder/'style.css'),('panel.css',APP/'style.css')]:
   html=html.replace('<link rel="stylesheet" href="'+href+'">','<style>'+p.read_text(encoding='utf-8')+'</style>')
  for source in (['model.js','view.js','album-picker.js','app.js'] if admin else ['mupibox-sdk.js','model.js','view.js','app.js']):
   html=html.replace('<script src="'+source+'"></script>','')
  common=r"""
const el=id=>document.getElementById(id),assert=(v,m)=>{if(!v)throw Error(m)};
const wait=async p=>{for(let i=0;i<100;i++){if(p())return;await new Promise(r=>setTimeout(r,10));}throw Error('timeout '+(el('message')||el('status')).textContent)};
const click=async node=>{const original=node.onclick;let result;node.onclick=function(e){result=Promise.resolve(original.call(this,e));return result};node.click();node.onclick=original;assert(result,'click ignored');await result;};
"""
  if admin:
   mock=r"""
let config=null,rev=1,sets=0,fail=true;const allowedFields=["symbols", "background", "color_0", "shape_0", "action_0", "color_1", "shape_1", "action_1", "color_2", "shape_2", "action_2", "color_3", "shape_3", "action_3", "color_4", "shape_4", "action_4", "favoriteEnabled", "color_5", "shape_5", "favoriteFolder", "favoriteTitle", "favoriteTrackTitle", "favoriteTrack", "favoriteRevision"];
window.MuPiBoxAdminSDK={settings:{get:async()=>({value:structuredClone(config||window.FiveButtons.encode(window.FiveButtons.defaults())),revision:'r'+rev}),set:async(value,opts)=>{
 if(opts.expectedRevision!=='r'+rev)throw Error('conflict');if(Object.hasOwn(value,'favoriteAlbum'))throw Error('adminSettings: undeclared setting favoriteAlbum');for(const key of Object.keys(value))if(!allowedFields.includes(key))throw Error('undeclared '+key);if(fail)throw Error('quota');config=structuredClone(value);rev++;sets++;return {revision:'r'+rev};
}},library:{folders:async()=>({folders:[{id:'a'.repeat(32),title:'Mein Album'}],nextOffset:-1}),tracks:async()=>({tracks:[{index:0,title:'Erster Titel',track_id:'b'.repeat(32),revision:'c'.repeat(32)}],nextOffset:-1})}};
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
await click(el('reload'));el('discard-confirm').click();await wait(()=>!el('reload').disabled&&el('message').textContent.includes('geladen'));
const choosing=click(el('favorite-choose'));
await wait(()=>[...document.querySelectorAll('.album-picker section button')].some(b=>b.textContent==='Mein Album'));
await click([...document.querySelectorAll('.album-picker section button')].find(b=>b.textContent==='Mein Album'));await choosing;
assert(el('favorite-album').textContent.includes('Mein Album'),'selected album missing');
el('favorite-enabled').checked=true;el('favorite-enabled').dispatchEvent(new Event('change'));
el('color_5').value='#a16ae8';el('shape_5').value='rounded';el('shape_5').dispatchEvent(new Event('change'));
assert(el('preview').children.length===6&&el('preview').children[5].querySelector('svg'),'sixth preview button missing');
await click(el('save'));assert(window.FiveButtons.normalize(config).favoriteAlbum.index===0&&config.favoriteTrack==='b'.repeat(32)&&config.favoriteEnabled,'album not saved');
el('favorite-enabled').checked=false;el('favorite-enabled').dispatchEvent(new Event('change'));await click(el('save'));
assert(el('preview').children.length===5&&config.favoriteTitle==='Mein Album','hiding loses album');
await click(el('reload'));assert(el('favorite-album').textContent.includes('Mein Album')&&!el('favorite-enabled').checked,'reload loses hidden album');
el('favorite-enabled').checked=true;el('favorite-enabled').dispatchEvent(new Event('change'));await click(el('save'));

"""
  else:
   mock=r"""
const calls=[],events={};let allow=true,favoriteMode=false;
window.MuPiBoxSDK={isHosted:true,config:{get:async()=>window.FiveButtons.encode({...window.FiveButtons.defaults(),favoriteEnabled:favoriteMode,favoriteAlbum:favoriteMode?{folderId:'a'.repeat(32),folderTitle:'Mein Album',index:0,trackTitle:'Erster Titel',trackId:'b'.repeat(32),revision:'c'.repeat(32)}:null})},supports:async()=>allow,capabilities:async()=>({libraryTrackReferences:true}),library:{play:async(...args)=>calls.push(args)},playback:{transport:async action=>calls.push(action),control:async action=>calls.push(action)},exit:async()=>calls.push('exit'),on:(name,fn)=>events[name]=fn};
"""
   probe=r"""
await wait(()=>el('board').children.length===5&&!el('board').children[0].disabled);
assert(calls.length===0,'opening starts playback');
const buttons=[...el('board').children],boxes=buttons.map(b=>b.getBoundingClientRect());
assert(boxes.every(b=>b.width>=52&&b.height>=52&&b.left>=0&&b.top>=0&&b.right<=innerWidth&&b.bottom<=innerHeight),'touch target outside screen');
assert(getComputedStyle(document.documentElement).touchAction==='none','root allows pinch zoom');
for(const target of [document.body,el('exit'),...el('board').children])assert(getComputedStyle(target).touchAction==='none','touch surface allows zoom');
assert(document.querySelector('meta[name="viewport"]').content.includes('user-scalable=no'),'viewport allows zoom');
for(const type of ['gesturestart','gesturechange','gestureend','contextmenu','dblclick']){const event=new Event(type,{bubbles:true,cancelable:true});el('exit').dispatchEvent(event);assert(event.defaultPrevented,type+' not blocked');}
const touch=new Event('touchmove',{bubbles:true,cancelable:true});Object.defineProperty(touch,'touches',{value:[{},{}]});document.body.dispatchEvent(touch);assert(touch.defaultPrevented,'pinch not blocked');
const tap=new Event('touchstart',{bubbles:true,cancelable:true});Object.defineProperty(tap,'touches',{value:[{}]});el('board').children[0].dispatchEvent(tap);assert(!tap.defaultPrevented,'ordinary tap blocked');

assert(Math.abs(boxes[0].y-boxes[2].y)<2&&boxes[3].y>boxes[0].y+50&&boxes[3].x>boxes[0].x&&boxes[4].x<boxes[2].x,'3+2 layout incorrect');
for(const button of buttons)await click(button);
assert(calls.join(',')==='previous,play_pause,next,volume_down,volume_up','wrong command mapping');
events['lifecycle.pause']();assert(buttons.every(b=>b.disabled),'pause keeps buttons active');
events['lifecycle.resume']();await wait(()=>!el('board').children[0].disabled);
allow=false;await click(el('board').children[0]);assert(el('status').textContent.includes('freigeben'),'missing permission not visible');
el('status').textContent='';
allow=true;favoriteMode=true;events['lifecycle.resume']();await wait(()=>el('board').children.length===6&&!el('board').children[5].disabled);
const six=[...el('board').children],areas=six.map(b=>b.getBoundingClientRect());
assert(areas.every(b=>b.width>=52&&b.height>=52&&b.left>=0&&b.top>=0&&b.right<=innerWidth&&b.bottom<=innerHeight),'six buttons outside screen');
assert(areas[3].x<areas[5].x&&areas[5].x<areas[4].x&&Math.abs(areas[3].y-areas[5].y)<2,'favorite is not bottom center');
assert(six[5].querySelector('svg'),'favorite star missing');await click(six[5]);
assert(JSON.stringify(calls.at(-1))===JSON.stringify(['a'.repeat(32),0,{track_id:'b'.repeat(32),revision:'c'.repeat(32)}]),'favorite starts wrong album');

"""
  scripts='\n'.join((APP/name).read_text(encoding='utf-8') for name in ['model.js','view.js'])+('\n'+(APP/'admin/album-picker.js').read_text(encoding='utf-8') if admin else '')+'\n'+(folder/'app.js').read_text(encoding='utf-8')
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
  # Edge may briefly retain cache handles after closing on Windows.
  with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
   p=Path(tmp)/'test.html';p.write_text(outer,encoding='utf-8')
   # Read separate HTTP resources and async settings in wall time. Fast
   # virtual timers can otherwise end the browser before the final save.
   profile=Path(tmp)/'profile'
   browser=subprocess.Popen([BROWSER,'--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--disable-site-isolation-trials','--no-first-run','--disable-background-networking','--remote-debugging-port=0','--user-data-dir='+str(profile),'about:blank'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
   try:
    for _ in range(300):
     active=profile/'DevToolsActivePort'
     try:lines=active.read_text().splitlines()
     except OSError:lines=[]
     if len(lines)>=2 and lines[0].isdigit():break
     time.sleep(.1)
    self.assertTrue(len(lines)>=2 and lines[0].isdigit(), 'test browser did not expose a debugging port within 30 seconds')
    port=lines[0]
    with urllib.request.urlopen('http://127.0.0.1:'+port+'/json/list') as response:target=json.load(response)[0]['webSocketDebuggerUrl']
    driver=r"""
const fs=require('node:fs');
(async()=>{const ws=new WebSocket(process.argv[1]),pending=new Map();let serial=0;
ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}});
await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true})});
const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++serial;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}))});
await send('Emulation.setDeviceMetricsOverride',{width:Number(process.argv[4])+30,height:Number(process.argv[5])+100,deviceScaleFactor:1,mobile:false});
await send('Page.navigate',{url:process.argv[2]});let result='pending';
for(let i=0;i<300;i++){await new Promise(r=>setTimeout(r,100));const value=await send('Runtime.evaluate',{expression:'document.body?.dataset.result',returnByValue:true});result=value.result.value;if(result&&result!=='pending')break;}
const shot=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(process.argv[3],Buffer.from(shot.data,'base64'));ws.close();
if(result!=='PASS')throw Error(result||'no test result');console.log(result);
})().catch(e=>{console.error(e);process.exit(1)});
"""
    result=subprocess.run(['node','--experimental-websocket','-e',driver,target,p.as_uri(),str(screenshot),str(width),str(height)],capture_output=True,text=True,timeout=45)
   finally:
    browser.terminate();browser.wait(timeout=10)
    if server:server.shutdown();server.server_close()
  self.assertEqual(result.returncode,0,result.stdout+'\n'+result.stderr[-3000:])
  self.assertIn('PASS',result.stdout)
  self.assertEqual(denied,[],'admin requested resources outside its subtree')
 def test_runtime_small_landscape_and_portrait(self):
  for width,height in [(800,480),(480,320),(480,800)]:
   with self.subTest(width=width,height=height):self.run_page(width=width,height=height)
 def test_admin_preview_save_conflict_and_reload(self):self.run_page(admin=True,width=1100,height=800)
 def test_admin_loads_separate_files_inside_lease(self):self.run_page(admin=True,width=1100,height=800,scoped=True)

if __name__=='__main__':unittest.main()
