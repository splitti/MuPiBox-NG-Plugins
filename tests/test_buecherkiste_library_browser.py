"""Exercise the actual picker in an opaque sandbox with a deterministic SDK."""
import json,os,shutil,subprocess,tempfile,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
BROWSER=shutil.which('google-chrome') or shutil.which('chromium') or shutil.which('chromium-browser')

@unittest.skipUnless(BROWSER and os.environ.get('MUPIBOX_RUN_BROWSER_SMOKE')=='1','requires enabled Chromium')
class LibraryBrowserTest(unittest.TestCase):
 def test_picker_triple_tap_persistence_play_and_discard(self):
  app=ROOT/'examples/Buecherkiste'
  html=(app/'index.html').read_text(encoding='utf-8')
  html=html[:html.index('<script src="mupibox-sdk.js">')]
  css=(app/'style.css').read_text(encoding='utf-8')
  html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
  mock=r"""
const values=new Map(),plays=[],events={};let failSave=false;
const folderId='a'.repeat(32),page='books/test/images/01.jpg';
window.MuPiBoxSDK={isHosted:true,supports:async()=>true,on:(n,f)=>events[n]=f,
 storage:{get:async k=>values.get(k)??null,set:async(k,v)=>{if(failSave)throw Error('quota');values.set(k,structuredClone(v));}},
 library:{folders:async(q,o,l)=>o===0?{folders:[],nextOffset:500}:{folders:[{id:folderId,title:'Testhörspiel',trackCount:3}],nextOffset:-1},
 tracks:async(id,o,l)=>({tracks:Array.from({length:Math.min(l,3-o)},(_,i)=>({index:o+i,title:'Kapitel '+(o+i+1)})),nextOffset:-1}),
 play:async(id,index)=>{plays.push({id,index});return {ok:true}}},playback:{control:async action=>plays.push({action})}};
const el=id=>document.getElementById(id),assert=(v,m)=>{if(!v)throw Error(m)};
const wait=async predicate=>{for(let i=0;i<200;i++){if(predicate())return;await new Promise(r=>setTimeout(r,10));}throw Error('timeout '+el('media-status').textContent)};
"""
  probe=r"""
(async()=>{try{
el('reader').hidden=true;let current={id:'test',path:page};
const ui=window.BookLibraryUI.create({sdk:window.MuPiBoxSDK,getBooks:()=>[{id:'test',title:'Testbuch'}],prepareBook:async()=>({pages:Array.from({length:24},(_,i)=>'books/test/images/'+String(i+1).padStart(2,'0')+'.jpg')}),getCurrent:()=>current,beforePlayback:async()=>{}});
const tap=()=>el('media-cup').click();
const hit=el('media-cup').getBoundingClientRect();
assert(document.elementFromPoint(hit.x+hit.width/2,hit.y+hit.height/2)===el('media-cup'),'cup is covered by another element');
const realNow=Date.now,start=realNow();let offset=0;Date.now=()=>start+offset;
tap();assert(el('media-cup').textContent==='1/3','first tap has no feedback');
offset=1700;tap();assert(el('media-cup').textContent==='2/3','second tap has no feedback');
assert(el('media-setup').hidden,'opens before third tap');offset=3200;tap();Date.now=realNow;
await wait(()=>el('media-target').options.length===25&&!el('media-close').disabled);
assert(!el('media-setup').hidden&&el('shelf').inert,'picker not modal');
assert(el('media-target').options[24].text.includes('Seite 24 von 24'),'last page missing');
el('media-page-open').click();assert(!el('media-page-picker').hidden,'page picker missing');
for(let i=0;i<4;i++)el('media-page-list-next').click();
assert(el('media-page-list').children.length===1&&el('media-page-list').firstElementChild.textContent.includes('Seite 24 von 24'),'last page unreachable');
const lastBox=el('media-page-list').firstElementChild.getBoundingClientRect();
assert(lastBox.top>=0&&lastBox.bottom<=innerHeight,'last page outside screen');
el('media-page-list').firstElementChild.click();assert(el('media-target').selectedIndex===24&&el('media-page-picker').hidden,'last page selection failed');
el('media-page-open').click();el('media-page-list-prev').click();
assert(el('media-page-list').children.length===6,'previous chooser page missing');
el('media-page-picker-close').click();
el('media-target').value='book';el('media-target').dispatchEvent(new Event('change'));

for(let i=0;i<24;i++)el('media-page-next').click();
assert(el('media-target').selectedIndex===24&&el('media-page-next').disabled,'cannot reach page 24');
el('media-page-prev').click();assert(el('media-target').selectedIndex===23,'previous page');
el('media-target').value='book';el('media-target').dispatchEvent(new Event('change'));
const visible=id=>{const box=el(id).getBoundingClientRect();return box.width>0&&box.height>0&&box.top>=0&&box.bottom<=innerHeight&&box.right<=innerWidth};
assert(visible('media-save')&&visible('media-page-next')&&visible('media-search'),'controls outside screen');

el('media-search').value='Test';el('media-search-go').click();
await wait(()=>!el('media-folders-next').disabled);
assert(el('media-folders').children.length===0,'expected empty first search page');
el('media-folders-next').click();await wait(()=>el('media-folders').children.length===1&&!el('media-close').disabled);
el('media-folders').firstElementChild.click();await wait(()=>el('media-tracks').options.length===4&&!el('media-save').disabled);
assert(el('media-folders').hidden&&el('media-search-row').hidden&&!el('media-title-column').hidden,'both lists displayed');
assert(visible('media-save')&&el('media-tracks').getBoundingClientRect().height>=100,'title list too small');
el('media-tracks').value='1';el('media-tracks').dispatchEvent(new Event('change'));
failSave=true;el('media-save').click();await wait(()=>el('media-status').textContent.includes('quota')&&!el('media-close').disabled);
assert(values.size===0&&!el('media-setup').hidden,'failed save closed or persisted');
failSave=false;el('media-save').click();await wait(()=>el('media-status').textContent.includes('gespeichert')&&!el('media-close').disabled);
assert(values.size===1,'book assignment missing');
el('media-target').value=page;el('media-target').dispatchEvent(new Event('change'));
assert(!el('media-title-column').hidden&&el('media-folder-name').textContent==='Testhörspiel','page change lost album');
assert(el('media-tracks').selectedIndex===-1,'previous title silently selected for unassigned page');
assert(el('media-tracks').options.length===4,'page change lost title list');
el('media-target').value='book';el('media-target').dispatchEvent(new Event('change'));

el('media-close').click();assert(el('media-setup').hidden&&!el('shelf').inert,'close');
await ui.refresh();assert(!el('linked-audio').hidden,'assigned audio missing');
el('reader').hidden=false;
const controls=el('linked-audio').getBoundingClientRect(),playBox=el('linked-audio-play').getBoundingClientRect();
assert(controls.width<=140&&playBox.width>=48&&playBox.height>=48,'child controls too large or too small');
assert(el('linked-audio-label').hidden&&!el('linked-audio-play').textContent.includes('Hörspiel'),'technical label shown to child');
el('linked-audio-play').click();await wait(()=>plays.length===1);
assert(plays[0].index===1&&plays[0].id===folderId,'wrong track');
el('linked-audio-stop').click();await wait(()=>plays.length===2);assert(plays[1].action==='stop','stop');
tap();tap();tap();await wait(()=>!el('media-close').disabled&&el('media-assigned').textContent.includes('Kapitel 2'));
el('media-target').value=page;el('media-target').dispatchEvent(new Event('change'));
el('media-show-folders').click();el('media-search-go').click();await wait(()=>!el('media-folders-next').disabled);el('media-folders-next').click();
await wait(()=>el('media-folders').children.length===1&&!el('media-close').disabled);el('media-folders').firstElementChild.click();
await wait(()=>el('media-tracks').options.length===4&&!el('media-save').disabled);
el('media-tracks').value='2';el('media-tracks').dispatchEvent(new Event('change'));el('media-save').click();
await wait(()=>el('media-status').textContent.includes('gespeichert')&&!el('media-close').disabled);
assert([...values.values()][0].pages[page].index===2,'page association missing');
assert(el('media-target').options[1].text.startsWith('✓ ')&&el('media-target').options[1].text.includes('Kapitel 3'),'saved title absent from page list');
el('media-load-book').click();await wait(()=>!el('media-close').disabled&&el('media-target').selectedIndex===2);
assert(el('media-assigned').textContent.startsWith('1 von 24 Seiten zugeordnet'),'saved progress missing');
assert([...values.values()][0].pages[page].index===2,'reload erased saved page');
el('media-target').value=page;el('media-target').dispatchEvent(new Event('change'));
await wait(()=>!el('media-close').disabled&&el('media-tracks').value==='2');
assert(!el('media-title-column').hidden,'saved track not restored');
el('media-close').click();assert(el('media-setup').hidden,'loading a saved choice marks it dirty');
tap();tap();tap();await wait(()=>!el('media-close').disabled&&el('media-target').selectedIndex===2);
assert(el('media-assigned').textContent.startsWith('1 von 24'),'reopen lost progress');
el('media-target').value=page;el('media-target').dispatchEvent(new Event('change'));
await wait(()=>!el('media-close').disabled&&el('media-tracks').value==='2');
el('media-remove').click();await wait(()=>!el('media-close').disabled&&el('media-status').textContent.includes('entfernt'));
assert([...values.values()][0].bookLink.index===1&&!Object.hasOwn([...values.values()][0].pages,page),'remove touched whole book');
el('media-show-folders').click();el('media-search-go').click();await wait(()=>!el('media-folders-next').disabled);el('media-folders-next').click();
await wait(()=>el('media-folders').children.length===1&&!el('media-close').disabled);el('media-folders').firstElementChild.click();
await wait(()=>el('media-tracks').options.length===4&&!el('media-close').disabled);el('media-close').click();
assert(!el('media-discard').hidden,'dirty choice lost without question');el('media-discard-no').click();assert(!el('media-setup').hidden,'keep closed');
el('media-close').click();el('media-discard-yes').click();assert(el('media-setup').hidden,'discard did not close');
const nextPage='books/test/images/02.jpg',record=[...values.values()][0];
record.pages[nextPage]={folderId,folderTitle:'Testhörspiel',index:0,trackTitle:'Kapitel 1'};
await ui.refresh();const beforeTurns=plays.length;
await ui.selectMode('continuous');assert(plays.at(-1).index===1,'turn mode did not start current page');
current={id:'test',path:nextPage};await ui.refresh();
await wait(()=>plays.length>=beforeTurns+3);
assert(plays.at(-2).action==='stop'&&plays.at(-1).index===0,'manual page turn failed to stop and switch title');
await ui.selectMode('continuous');assert(plays.at(-1).action==='stop','second tap did not stop turn mode');
parent.postMessage('PASS','*');
}catch(error){parent.postMessage('FAIL: '+error.message+' '+error.stack,'*')}})();
"""
  scripts='\n'.join((app/name).read_text(encoding='utf-8') for name in ['book-library.js','book-page-audio.js','book-library-ui.js'])
  errors="window.addEventListener('error',e=>parent.postMessage('FAIL SCRIPT: '+e.message,'*'));window.addEventListener('unhandledrejection',e=>parent.postMessage('FAIL PROMISE: '+e.reason,'*'));"
  html+='<script>'+errors+mock+scripts+'\n'+probe+'</script></body></html>'
  outer="<!doctype html><body data-result='pending'><iframe sandbox='allow-scripts' id='app' style='width:800px;height:400px'></iframe><script>window.addEventListener('message',e=>{if(e.source===document.getElementById('app').contentWindow)document.body.dataset.result=e.data});document.getElementById('app').srcdoc="+json.dumps(html).replace('</','<\\/')+';</script>'
  with tempfile.TemporaryDirectory() as tmp:
   p=Path(tmp)/'probe.html';p.write_text(outer,encoding='utf-8')
   run=subprocess.run([BROWSER,'--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--disable-site-isolation-trials','--no-first-run','--disable-background-networking','--user-data-dir='+str(Path(tmp)/'profile'),'--virtual-time-budget=15000','--dump-dom',p.as_uri()],capture_output=True,text=True,timeout=60)
  self.assertEqual(run.returncode,0,run.stderr[-2000:])
  self.assertIn('data-result="PASS"',run.stdout[:3000],run.stdout[:3000]+'\n'+run.stderr[-2000:])

if __name__=='__main__':unittest.main()
