'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../examples/Buecherkiste/app.js'),'utf8');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function setup(mode='ok'){
 const nodes=new Map(),calls=[],urls=new Set(),revoked=[],events={},spoken=[],stopped=[],prepared=[];let next=0;
 function element(){return {hidden:false,children:[],style:{setProperty(){},backgroundImage:''},classList:{toggle(){}},addEventListener(){},setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},appendChild(c){this.children.push(c)},replaceChildren(){this.children=[]},isConnected:true}}
 function get(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)}
 get('reader').hidden=true;
 const appRoot=path.join(__dirname,'../examples/Buecherkiste');
 const info=mode==='attribution'?JSON.parse(fs.readFileSync(path.join(appRoot,'books/henne-und-adler/book.json'),'utf8')):{title:'Gleicher Titel',cover:'images/01.jpg',imagePattern:'images/{page:02d}.jpg',layout:'full-page',...(mode==='smb-speech'?{tts:'tts/pages.json'}:{})};
 const shared={
  async read(p){calls.push(p);if(mode==='denied')throw Error('Permission denied');
   if(p==='books/index.json'){
    if(['no-index','root-books'].includes(mode))throw Error('File missing');
    if(mode==='broken-index')return new Blob(['{broken']);
    return new Blob([JSON.stringify({books:['ole','henne-und-adler1','../escape','constructor']})]);
   }
   if(p.endsWith('book.json'))return new Blob([JSON.stringify(mode==='unsafe'?{...info,imagePattern:'../secret.jpg'}:info)]);
   if(p.endsWith('pages.json'))return new Blob([JSON.stringify({pages:[{text:'<script>content</script>'}]})]);
   if(mode==='bad-image')return new Blob(['<svg onload="alert(1)">']);
   return new Blob([new Uint8Array([255,216,255,0])]);
  },
  async list(p){
   calls.push(p);if(mode==='denied')throw Error('Permission denied');
   if(p==='books'||p===''){
    const discover=['no-index','broken-index','root-books','duplicates'].includes(mode);
    const correctBase=mode==='root-books'?p==='':p==='books';
    return {entries:discover&&correctBase?['ole','henne-und-adler1'].map(name=>({name,isDir:true})).concat([{name:'../escape',isDir:true},{name:'not-a-book',isDir:false}]):[],truncated:false};
   }
   const imageNames=mode==='attribution'?fs.readdirSync(path.join(appRoot,'books/henne-und-adler/images')):['01.jpg','02.jpg','03.png'];
   return {entries:imageNames.map(name=>({name,isDir:false})),truncated:false};
  }
 };
 const context={Blob,Uint8Array,console:{warn(){}},URL:{createObjectURL(){const u='blob:'+ ++next;urls.add(u);return u},revokeObjectURL(u){urls.delete(u);revoked.push(u)}},
  window:{innerWidth:800,innerHeight:480,MuPiBoxSDK:mode==='absent'?undefined:{on(n,f){events[n]=f},shared,tts:{status:async()=>({available:mode==='speech'||mode==='smb-speech',preRenderingEnabled:mode==='speech'}),prepare:async(text)=>{prepared.push(text);return{queued:true}},stop:async()=>{stopped.push(true);return{ok:true}},speak:async(text)=>{spoken.push(text);return{state:'completed'}}}},addEventListener(n,f){events[n]=f}},
  document:{getElementById:get,querySelector:get,createElement:element,documentElement:element(),addEventListener(){}},
  requestAnimationFrame(){},fetch:async p=>{
   if(mode==='attribution'||mode==='speech'){
    const file=path.join(appRoot,p.split('?')[0]);
    return {ok:fs.existsSync(file),json:async()=>JSON.parse(fs.readFileSync(file,'utf8'))};
   }
   return {ok:true,json:async()=>p.startsWith('books/index')?{books:['ole']}:{...info}};
  }};
 // Expose lexical app functions only in this test VM, without changing shipped code.
 const exposed=source.replace(/\}\)\(\);\s*$/,`;globalThis.app={loadShelf,loadSharedShelf,scanPages,open,show,turn,validSharedInfo,sharedImage,releaseCovers,releasePage,renderShelf,splitSpeechText,bookSpeech,bookInfo,pageFiles,bookTexts,sharedBooks,readCover:(entry,button)=>readCoverAloud(entry,button,coverRender),get entries(){return shelfEntries},get current(){return current}};})();`);
 if(mode==='library')context.window.BookLibraryUI={create(options){context.window.libraryOptions=options;context.window.audioState={linked:false,mode:null};context.window.audioSelections=[];return {refresh(){},cancel(){},interrupt(){},get readerState(){return context.window.audioState},selectMode(mode){context.window.audioSelections.push(mode)}}}};
 vm.runInNewContext(fs.readFileSync(path.join(appRoot,'recorded-speech.js'),'utf8'),context);
 vm.runInNewContext(exposed,context);
 return {...context,app:context.app,get,calls,urls,revoked,events,spoken,stopped,prepared};
}
test('library setup receives stable book identities, actual page paths and TTS stop hook',async()=>{
 const h=setup('library');await tick();await tick();
 const options=h.window.libraryOptions;
 assert.ok(options.getBooks().some(b=>b.id==='smb:ole'&&b.title));
 assert.equal(options.getCurrent(),null);
 const data=await options.prepareBook('smb:ole');
 assert.equal(data.pages.length,3);assert.equal(data.pages[0],'books/ole/images/01.jpg');
 await h.app.open('smb:ole');
 assert.equal(options.getCurrent().id,'smb:ole');assert.equal(options.getCurrent().path,'books/ole/images/01.jpg');
 h.app.turn(1);assert.equal(options.getCurrent().path,'books/ole/images/02.jpg');
 const before=h.stopped.length;await options.beforePlayback();assert.equal(h.stopped.length,before+1);
});

test('real shared-book scan passes all 24 generated image paths to library setup',async()=>{
 const h=setup('library');await tick();await tick();
 const sdk=h.window.MuPiBoxSDK;
 const pattern='images/edit-mx3e77kv-czydk81z-{page:02d}.jpg';
 h.app.bookInfo['smb:ole'].imagePattern=pattern;
 const names=Array.from({length:25},(_,i)=>'edit-mx3e77kv-czydk81z-'+String(i).padStart(2,'0')+'.jpg');
 sdk.shared.list=async p=>({entries:names.map(name=>({name,isDir:false})),truncated:false});
 const data=await h.window.libraryOptions.prepareBook('smb:ole');
 assert.equal(data.pages.length,24);
 assert.equal(data.pages[23],'books/ole/images/edit-mx3e77kv-czydk81z-24.jpg');
});

test('existing reading buttons route linked audio to manual turns instead of continuous TTS',async()=>{
 const h=setup('library');await tick();await tick();await h.app.open('smb:ole');
 h.window.audioState={linked:true,mode:null};h.window.libraryOptions.onReaderChange();
 assert.equal(h.get('speech-controls').hidden,false);assert.equal(h.get('read-turn').hidden,true);
 assert.match(h.get('read-book')['aria-label'],/Beim Blättern/);
 await h.get('read-book').onclick();await h.get('read-aloud').onclick();
 assert.deepEqual(h.window.audioSelections,['continuous','manual']);assert.deepEqual(h.spoken,[]);
 h.window.audioState={linked:true,mode:'on-turn'};h.window.libraryOptions.onReaderChange();
 assert.equal(h.get('read-book')['aria-pressed'],'true');assert.equal(h.get('read-book')['aria-label'],'Hörspiel stoppen');
});

test('shelf speech uses cover text, falls back to title and does not open the book',async()=>{
 const h=setup('smb-speech');await tick();await tick();
 const button={classList:{add(){},remove(){}}};
 await h.app.readCover({title:'Titel',info:{coverText:'Mein Covertext'}},button);
 assert.equal(h.spoken.at(-1),'Mein Covertext');assert.equal(h.get('reader').hidden,true);
 await h.app.readCover({title:'Titel',coverText:'   '},button);
 assert.equal(h.spoken.at(-1),'Titel');
 const info=h.app.validSharedInfo({title:'Buch',cover:'images/00.jpg',imagePattern:'images/{page:02d}.jpg',coverText:'Cover'});
 assert.equal(info.coverText,'Cover');
});
test('SMB books append with separate identities and titles may repeat',async()=>{
 const h=setup();await tick();await tick();
 assert.equal(h.app.entries.length,4);
 assert.equal(h.app.entries[0].folder,'ole');
 assert.equal(h.app.entries[1].folder,'smb:ole');
 assert.equal(h.app.entries[0].title,h.app.entries[1].title);
 assert.ok(!h.calls.some(p=>p.includes('..')));
 assert.equal(Object.getPrototypeOf(h.app.bookInfo),null);
 await h.app.open('smb:ole');await tick();
 assert.equal(h.app.pageFiles['smb:ole'].length,3);
 assert.ok(h.get('page').src.startsWith('blob:'));
 const first=h.get('page').src;h.app.turn(1);await tick();
 assert.equal(h.app.current,2);assert.ok(h.revoked.includes(first));
 h.get('back').onclick();await tick();await tick();
 assert.ok(!h.urls.has(h.get('page').src));
 h.events.pagehide();assert.equal(h.urls.size,0);
});
test('MuPiBox exit is available in shelf, hidden in reader, and retryable after failure',async()=>{
 const h=setup();await tick();await tick();let exits=0;
 h.window.MuPiBoxSDK.exit=async()=>{exits++};
 await h.get('app-exit').onclick();assert.equal(exits,1);
 await h.app.open('smb:ole');await tick();
 assert.equal(h.get('app-exit').hidden,true);
 h.get('back').onclick();await tick();await tick();
 assert.equal(h.get('app-exit').hidden,false);
 await h.get('app-exit').onclick();assert.equal(exits,2);
 h.window.MuPiBoxSDK.exit=async()=>{throw Error('Host unavailable')};
 await h.get('app-exit').onclick();assert.equal(h.get('app-exit').disabled,false);
 h.window.MuPiBoxSDK.exit=async()=>{exits++};
 await h.get('app-exit').onclick();assert.equal(exits,3);
});
test('Henne attribution is the eleventh page for bundled and SMB copies; Ole stays at sixteen',async()=>{
 const h=setup('attribution');await tick();await tick();
 for(const key of ['henne-und-adler','smb:henne-und-adler1']){
  await h.app.open(key);await tick();
  assert.equal(h.get('counter').textContent,'1 / 11');
  h.app.turn(9);h.app.turn(1);await tick();
  assert.equal(h.get('counter').textContent,'11 / 11');
  assert.equal(h.get('attribution-page').hidden,false);
  assert.equal(h.get('page').hidden,true);assert.equal(h.get('henne-page').hidden,true);
  assert.equal(h.get('next').disabled,true);
  const card=h.get('attribution-page').children[0];
  const text=card.children.flatMap(node=>node.children.length?node.children.map(c=>c.textContent):[node.textContent]).join(' ');
  for(const value of ['Ann Nduku','Wiehan de Jager','Anna Westpfahl','CC BY 3.0','https://creativecommons.org/licenses/by/3.0/'])assert.ok(text.includes(value));
  if(key.startsWith('smb:'))assert.ok(!h.calls.some(p=>p.endsWith('/12.jpg')));
  h.app.turn(-1);await tick();
  assert.equal(h.get('counter').textContent,'10 / 11');assert.equal(h.get('attribution-page').hidden,true);
  assert.equal(h.get('henne-page').hidden,false);
 }
 await h.app.open('ole');await tick();assert.equal(h.get('counter').textContent,'1 / 16');
 h.app.turn(100);assert.equal(h.get('counter').textContent,'16 / 16');assert.equal(h.get('attribution-page').hidden,true);
});
for(const mode of ['denied','absent','unsafe'])test(mode+' preserves bundled shelf',async()=>{
 const h=setup(mode);await tick();await tick();assert.equal(h.app.entries.length,1);
 assert.equal(h.app.entries[0].folder,'ole');
});
test('external metadata and image signatures reject executable or escaping content',async()=>{
 const h=setup('bad-image');await tick();await tick();
 for(const patch of [{cover:'images/../secret.jpg'},{imagePattern:'https://evil/{page}.jpg'},{text:'text/../secret.json'},{layout:'html'},{imagePattern:'images/{page:099d}.jpg'}])assert.throws(()=>h.app.validSharedInfo({...h.app.bookInfo['smb:ole'],cover:'images/01.jpg',...patch}));
 await assert.rejects(h.app.sharedImage('books/ole/images/01.jpg'));
 assert.equal(h.urls.size,0);
});
test('outdated cover and page requests release their URLs',async()=>{
 const h=setup();await tick();await tick();
 h.app.renderShelf();h.app.renderShelf();await tick();
 assert.equal(h.urls.size,3);
 h.app.show();h.app.releasePage();h.app.releaseCovers();await tick();
 assert.equal(h.urls.size,0);
});
for(const mode of ['no-index','broken-index','duplicates'])test(mode+' discovers directories without losing bundled books',async()=>{
 const h=setup(mode);await tick();await tick();
 assert.equal(h.app.entries.length,mode==='broken-index'||mode==='no-index'||mode==='root-books'?3:4);
 const key=mode==='root-books'?'smb-root:ole':'smb:ole';
 assert.equal(h.app.entries.filter(e=>e.folder===key).length,1);
 assert.ok(!h.calls.some(p=>p.includes('..')));
 await h.app.open(key);await tick();
 assert.equal(h.app.pageFiles[key].length,3);
 assert.ok(h.calls.includes((mode==='root-books'?'':'books/')+'ole/images/01.jpg'));
 assert.ok(h.get('page').src.startsWith('blob:'));
 h.events.pagehide();assert.equal(h.urls.size,0);
});
test('only the manifest-declared books directory is accessed',async()=>{
 const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../examples/Buecherkiste/manifest.json'),'utf8'));
 assert.deepEqual(manifest.sharedDirectories,['books']);
 const h=setup('root-books');await tick();await tick();
 assert.equal(h.app.entries.length,1);
 assert.ok(h.calls.includes('books'));
 assert.ok(h.calls.every(p=>p==='books'||p.startsWith('books/')));
});

test('Bücherkiste reads existing per-page TTS texts and hides the button on credits',async()=>{
 const h=setup('speech');await tick();await tick();
 await h.app.open('ole');await tick();await tick();
 assert.equal(h.get('speech-controls').hidden,false);
 await h.get('read-aloud').onclick();
 assert.match(h.spoken[0],/Ole und der verschwundene Knopf/);
 h.app.turn(1);await tick();
 await h.get('read-aloud').onclick();
 assert.notEqual(h.spoken[0],h.spoken[1]);
 await h.app.open('henne');await tick();await tick();
 assert.equal(h.get('speech-controls').hidden,false);
 await h.get('read-aloud').onclick();
 assert.match(h.spoken[2],/Henne und ein Adler/);
 h.app.turn(10);await tick();
 assert.equal(h.get('attribution-page').hidden,false);
 assert.equal(h.get('speech-controls').hidden,true);
});

test('SMB books can provide their own TTS JSON without granting file or voice control',async()=>{
 const h=setup('smb-speech');await tick();await tick();
 await h.app.open('smb:ole');await tick();await tick();
 assert.equal(h.get('speech-controls').hidden,false);
 await h.get('read-aloud').onclick();
 assert.equal(h.spoken[0],'<script>content</script>'); // spoken as text; not rendered as HTML
 assert.ok(h.calls.includes('books/ole/tts/pages.json'));
 assert.throws(()=>h.app.validSharedInfo({
  title:'Unsicher',cover:'images/01.jpg',imagePattern:'images/{page:02d}.jpg',
  tts:'tts/../../secret.json'
 }));
});

test('on-turn mode starts new-page speech; leaving the reader always stops',async()=>{
 const h=setup('speech');await tick();await tick();
 await h.app.open('ole');await tick();await tick();
 assert.ok(h.prepared.length>0,'known pages are prepared with pre-rendering enabled');
 assert.ok(h.prepared.length<=3,'only current and two following pages prepared');
 await h.get('read-turn').onclick();
 await tick();
 assert.equal(h.spoken.length,1,'on-turn reads the current page first');
 h.app.turn(1);await tick();await tick();
 assert.equal(h.spoken.length,2);
 assert.match(h.spoken[0],/Ole/);
 await h.get('read-turn').onclick();
 h.app.turn(1);await tick();await tick();
 assert.equal(h.spoken.length,2,'stopping on-turn disables speech on later page turns');
 h.get('back').onclick();await tick();
 assert.ok(h.stopped.length>=2);
});
test('continuous mode advances only after speech completion and stops at book end',async()=>{
 const h=setup('speech');await tick();await tick();
 await h.app.open('ole');await tick();await tick();
 void h.get('read-book').onclick();
 for(let n=0;n<25;n++)await tick();
 assert.equal(h.app.current,16,'auto reading should advance through the book');
 assert.equal(h.spoken.length,16,'read exactly each of the sixteen pages');
 h.events.pagehide();await tick();
 assert.ok(h.stopped.length>=16);
});


test('speech splitting preserves Unicode, punctuation and whitespace within 500 characters',()=>{
 const h=setup();
 for(const text of ['', 'Kurz.', '😀'.repeat(1201), 'a'.repeat(1201),
  '  Erster Satz.\n'+ 'Zweiter Satz! '.repeat(150)+' Ende?  ',
  ' '.repeat(650)+'Wort', 'Ein Wort '.repeat(200)]){
  const blocks=h.app.splitSpeechText(text);
  assert.equal(blocks.join(''),text);
  for(const block of blocks)assert.ok(Array.from(block).length<=500);
 }
 const sentence='Ein Satz mit Schluss. ';
 const text=sentence.repeat(30);
 const first=h.app.splitSpeechText(text)[0];
 assert.ok(first.endsWith('. '),'prefer sentence boundaries');
});

test('long page speaks each block in order and keeps original page text',async()=>{
 const h=setup('speech');await tick();await tick();
 await h.app.open('ole');await tick();await tick();
 const text='Ein vollständiger Satz. '.repeat(70);
 h.app.bookSpeech.ole=[text];
 const expected=Array.from(h.app.splitSpeechText(text));
 await h.get('read-aloud').onclick();
 assert.deepEqual(h.spoken,expected);
 assert.equal(h.app.bookSpeech.ole[0],text);
 assert.equal(h.app.current,1);
 assert.equal(h.get('speech-controls').hidden,false);
 await h.get('read-aloud').onclick();
 assert.deepEqual(h.spoken,expected.concat(expected),'replaying uses the same cache inputs');
});

test('waiting for playback completion pauses the chunk queue; stop cancels later blocks',async()=>{
 const h=setup('speech');await tick();await tick();
 await h.app.open('ole');await tick();await tick();
 h.app.bookSpeech.ole=['Satz. '.repeat(200)];
 let complete;
 h.window.MuPiBoxSDK.tts.speak=text=>{
  h.spoken.push(text);
  return new Promise(resolve=>{complete=resolve});
 };
 h.app.bookSpeech['smb:ole']=['Seite eins','Seite zwei'];const reading=h.get('read-book').onclick();
 await tick();await tick();
 assert.equal(h.spoken.length,1);
 await tick();
 assert.equal(h.spoken.length,1,'no next chunk while current playback is paused or unfinished');
 await h.get('read-book').onclick();
 complete({state:'completed'});
 await reading;await tick();
 assert.equal(h.spoken.length,1,'stale completion must not restart after stop');
 assert.equal(h.app.current,1);
});

test('page changes and lifecycle pause discard a pending chunk queue',async()=>{
 for(const action of ['turn','pagehide','lifecycle.pause']){
  const h=setup('speech');await tick();await tick();
  await h.app.open('ole');await tick();await tick();
  h.app.bookSpeech.ole=['Satz. '.repeat(200)];
  let complete;
  h.window.MuPiBoxSDK.tts.speak=text=>{
   h.spoken.push(text);
   return new Promise(resolve=>{complete=resolve});
  };
  const reading=h.get('read-aloud').onclick();
  await tick();await tick();
  if(action==='turn')h.app.turn(1);else h.events[action]();
  complete({state:'completed'});
  await reading;await tick();
  assert.equal(h.spoken.length,1);
 }
});

test('a cancelled or failed block prevents subsequent chunks and automatic turning',async()=>{
 for(const outcome of ['cancelled','error']){
  const h=setup('speech');await tick();await tick();
  await h.app.open('ole');await tick();await tick();
  h.app.bookSpeech.ole=['Satz. '.repeat(200)];
  h.window.MuPiBoxSDK.tts.speak=async text=>{
   h.spoken.push(text);
   if(outcome==='error')throw Error('host failed');
   return{state:outcome};
  };
  await h.get('read-book').onclick();
  assert.equal(h.spoken.length,1);
  assert.equal(h.app.current,1);
  assert.equal(h.get('read-book')['aria-pressed'],'false');
 }
});

test('continuous mode waits for every block before changing the image',async()=>{
 const h=setup('speech');await tick();await tick();
 await h.app.open('ole');await tick();await tick();
 const text='Satz. '.repeat(200);
 h.app.bookSpeech.ole=[text,'Nächste Seite.'];
 const blocks=Array.from(h.app.splitSpeechText(text));
 const pages=[];
 h.window.MuPiBoxSDK.tts.speak=async text=>{
  h.spoken.push(text);pages.push(h.app.current);return{state:'completed'};
 };
 await h.get('read-book').onclick();
 for(let i=0;i<40;i++)await tick();
 assert.deepEqual(h.spoken.slice(0,blocks.length),blocks);
 assert.ok(pages.slice(0,blocks.length).every(page=>page===1));
 assert.equal(pages[blocks.length],2);
});

test('pre-rendering uses chunk limits and respects the host request budget',async()=>{
 const h=setup('speech');await tick();await tick();
 await h.app.open('ole');await tick();await tick();
 h.app.bookSpeech.ole=['Vorbereitung. '.repeat(800)];
 for(let i=0;i<10;i++){
  h.app.show();await tick();await tick();
 }
 assert.ok(h.prepared.length<=10);
 assert.ok(h.prepared.every(text=>Array.from(text).length<=500));
});


test('resuming a host-paused block continues the remaining page blocks in order',async()=>{
 const h=setup('speech');await tick();await tick();
 await h.app.open('ole');await tick();await tick();
 h.app.bookSpeech.ole=['Ein Satz. '.repeat(140)];
 const expected=Array.from(h.app.splitSpeechText(h.app.bookSpeech.ole[0]));
 let resume;
 h.window.MuPiBoxSDK.tts.speak=text=>{
  h.spoken.push(text);
  if(h.spoken.length===1)return new Promise(resolve=>{resume=resolve});
  return Promise.resolve({state:'completed'});
 };
 const reading=h.get('read-aloud').onclick();
 await tick();await tick();
 assert.equal(h.spoken.length,1);
 resume({state:'completed'});
 await reading;
 assert.deepEqual(h.spoken,expected);
});

test('stopping during pending pre-rendering cannot start audio after preparation finishes',async()=>{
 const h=setup('speech');await tick();await tick();
 await h.app.open('ole');await tick();await tick();
 h.app.bookSpeech.ole=['Noch ein Satz. '.repeat(140)];
 let finishPreparation;
 h.window.MuPiBoxSDK.tts.prepare=()=>new Promise(resolve=>{finishPreparation=resolve});
 h.app.show();await tick();
 const reading=h.get('read-aloud').onclick();
 await tick();await tick();
 assert.equal(h.spoken.length,0);
 await h.get('read-aloud').onclick();
 finishPreparation({queued:true});
 await reading;await tick();
 assert.equal(h.spoken.length,0);
});


test('assigned page recordings play without TTS and continuous mode waits for completion',async()=>{
 const h=setup('smb-speech');await tick();await tick();const sdk=h.window.MuPiBoxSDK,played=[];let finish;sdk.tts.speak=()=>new Promise(()=>{});h.app.bookSpeech['smb:ole']=['Seite eins','Seite zwei'];
 sdk.supports=async method=>method==='audio.recording.play';sdk.recording={play:async path=>{played.push(path);return {ended:new Promise(r=>finish=r),stop:async()=>finish('stopped')}}};
 h.app.bookInfo['smb:ole'].pageRecordings={'images/01.jpg':{path:'audio/page-1.ogg'}};
 await h.app.open('smb:ole');await tick();await tick();
 h.app.bookSpeech['smb:ole']=['Seite eins','Seite zwei'];const reading=h.get('read-book').onclick();await tick();await tick();
 assert.deepEqual(played,['books/ole/audio/page-1.ogg']);assert.equal(h.spoken.length,0);assert.equal(h.app.current,1);
 finish('completed');await reading;await tick();await tick();assert.equal(h.app.current,2);
 h.get('back').onclick();await tick();
});
test('turning a recorded page stops only its scoped handle; stopped playback never advances',async()=>{
 const h=setup('smb-speech');await tick();await tick();let finish,stops=0;h.window.MuPiBoxSDK.tts.speak=()=>new Promise(()=>{});
 h.window.MuPiBoxSDK.supports=async()=>true;h.window.MuPiBoxSDK.recording={play:async()=>({ended:new Promise(r=>finish=r),stop:async()=>{stops++;finish('stopped')}})};
 h.app.bookInfo['smb:ole'].pageRecordings={'images/01.jpg':{path:'audio/page-1.webm'}};
 await h.app.open('smb:ole');await tick();await tick();const run=h.get('read-turn').onclick();await tick();h.app.turn(1);await run;await tick();
 assert.equal(stops,1);assert.equal(h.app.current,2);h.get('back').onclick();
});
test('recording metadata cannot escape its book folder or fall back silently to TTS',async()=>{
 const h=setup('smb-speech');await tick();await tick();const paths=[];
 h.window.MuPiBoxSDK.supports=async()=>false;h.window.MuPiBoxSDK.recording={play:async p=>paths.push(p)};
 h.app.bookInfo['smb:ole'].pageRecordings={'images/01.jpg':{path:'audio/valid.ogg'}};
 await h.app.open('smb:ole');await tick();await tick();assert.equal(h.get('speech-controls').hidden,true);
 await h.get('read-aloud').onclick();assert.equal(paths.length,0);assert.equal(h.spoken.length,0);
 h.app.bookInfo['smb:ole'].pageRecordings['images/01.jpg'].path='../../other/audio/a.ogg';
 await h.get('read-aloud').onclick();assert.equal(paths.length,0);
});

test('a recorded page is readable even when host TTS is disabled',async()=>{
 const h=setup('smb-speech');await tick();await tick();const sdk=h.window.MuPiBoxSDK,paths=[];
 sdk.tts.status=async()=>({available:false});sdk.supports=async()=>true;sdk.recording={play:async path=>{paths.push(path);return {ended:Promise.resolve('completed'),stop:async()=>{}}}};
 h.app.bookInfo['smb:ole'].pageRecordings={'images/01.jpg':{path:'audio/mama.ogg'}};
 await h.app.open('smb:ole');await tick();await tick();assert.equal(h.get('speech-controls').hidden,false);await h.get('read-aloud').onclick();assert.deepEqual(paths,['books/ole/audio/mama.ogg']);assert.equal(h.spoken.length,0);
});
