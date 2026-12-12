'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const model=require('../examples/countdown/model.js'),advent=require('../examples/countdown/advent.js');
const sample=()=>model.validate([{id:'advent',title:'Advent',target:'2099-12-31T22:59:59Z',zone:'Europe/Berlin',theme:'winter',mode:'days',image:'',animation:false,display:'advent'}])[0];
test('calendar gates all 24 doors at local December midnight and across years',()=>{
 const item=sample();assert.equal(advent.available(item,Date.parse('2099-11-30T22:59:59Z')),0);
 assert.equal(advent.available(item,Date.parse('2099-11-30T23:00:00Z')),1);
 assert.equal(advent.available(item,Date.parse('2099-12-06T23:00:00Z')),7);
 assert.equal(advent.available(item,Date.parse('2099-12-24T12:00:00Z')),24);
 assert.equal(advent.available(item,Date.parse('2098-12-24T12:00:00Z')),0);
 assert.equal(advent.available(item,Date.parse('2100-01-01T00:00:00Z')),24);
 const west={...item,zone:'America/New_York',target:'2100-01-01T04:59:59Z'};assert.equal(advent.available(west,Date.parse('2099-12-01T05:00:00Z')),1);
 assert.equal(advent.numberText(24),'Türchen Nummer vierundzwanzig.');
 const malicious=sample();malicious.adventDoors[0]='../../external';assert.throws(()=>model.validate([malicious]),/24 Türchen/);
 assert.equal(sample().adventDoors.length,24);
});
function harness(){
 const nodes=new Map();const el=()=>({children:[],dataset:{},style:{},hidden:true,disabled:false,inert:false,classes:new Set(),focus(){},setAttribute(){},removeAttribute(){},append(node){this.children.push(node);},replaceChildren(){this.children=[];},addEventListener(name,fn){this[name]=fn;},classList:{toggle(){}}});
 const get=id=>{if(!nodes.has(id))nodes.set(id,el());return nodes.get(id);};
 const calls=[],writes=[],speech={create(sdk,options){return {stop:async()=>{},read:async()=>calls.push(options.text(options.item()))};}};
 const sdk={storage:{get:async()=>[],set:async(key,value)=>writes.push(structuredClone(value))},shared:{read:async()=>{throw Error('no image');}}};
 const ui=advent.create(sdk,model,speech,{getElementById:get,createElement:el});return {get,ui,calls,writes,sdk};
}

test('opened doors show their own picture after closing and reopening without starting audio',async()=>{
 const h=harness(),item=sample();item.target='2020-12-31T12:00:00Z';item.adventImages[0]='bilder/Adventskalender/01 - Mein Bild.JPG';
 let records=[];h.sdk.storage.get=async()=>structuredClone(records);h.sdk.storage.set=async(key,value)=>{assert.equal(key,'advent-opened');records=structuredClone(value)};
 h.sdk.shared.read=async()=>new Blob(['jpeg'],{type:'image/jpeg'});
 await h.ui.show(item);h.get('advent-doors').children[0].onclick();await new Promise(r=>setImmediate(r));h.ui.close();
 assert.deepEqual(records[0].days,[1]);let preview=h.get('advent-doors').children[0].children[0];assert.match(preview.src,/^blob:/);preview.onload();assert.equal(preview.hidden,false);
 h.ui.hide();await h.ui.show(item);await new Promise(r=>setImmediate(r));
 preview=h.get('advent-doors').children[0].children[0];assert.match(preview.src,/^blob:/);preview.onload();assert.equal(preview.hidden,false);
 assert.equal(h.get('advent-doors').children[1].children.length,0);assert.equal(h.get('advent-surprise').hidden,true);assert.deepEqual(h.calls,[]);
 const fresh=harness();fresh.sdk.storage.get=async()=>structuredClone(records);fresh.sdk.shared.read=h.sdk.shared.read;
 await fresh.ui.show(item);await new Promise(r=>setImmediate(r));assert.match(fresh.get('advent-doors').children[0].children[0].src,/^blob:/);fresh.ui.hide();h.ui.hide();
});

test('door audio waits for the image and closing before image completion cancels the start',async()=>{
 const h=harness(),item=sample(),calls=[];item.adventTest=true;
 item.adventAudio[0]={folderId:'a'.repeat(32),folderTitle:'Hörbuch',index:0,trackTitle:'Tag 1',trackId:'b'.repeat(32),revision:'c'.repeat(32)};
 h.sdk.supports=async()=>true;h.sdk.capabilities=async()=>({libraryTrackReferences:true});h.sdk.library={play:async(...a)=>calls.push(a)};h.sdk.playback={control:async action=>calls.push(action)};
 let finishImage;h.get('advent-gif').decode=()=>new Promise(r=>finishImage=r);
 await h.ui.show(item);h.get('advent-doors').children[0].onclick();assert.deepEqual(calls,[]);
 h.ui.close();finishImage();await new Promise(r=>setImmediate(r));assert.deepEqual(calls,[]);
 h.get('advent-doors').children[0].onclick();assert.deepEqual(calls,[]);finishImage();await new Promise(r=>setImmediate(r));
 assert.equal(calls.length,1);assert.equal(calls[0][0],item.adventAudio[0].folderId);
 h.get('advent-audio-stop').onclick();await new Promise(r=>setImmediate(r));assert.equal(calls.at(-1),'stop');assert.equal(h.get('advent-audio-play').hidden,false);
 h.ui.pause();await new Promise(r=>setImmediate(r));assert.equal(calls.filter(v=>Array.isArray(v)).length,1);
});

test('browser picture fallback preserves the personal reference and reports the read restriction',async()=>{
 const h=harness(),item=sample();item.adventTest=true;item.adventImages[0]='bilder/Adventskalender/01 - Mein Bild.JPG';
 h.sdk.shared.read=async()=>{throw Object.assign(Error('denied'),{status:403})};
 await h.ui.show(item);h.get('advent-doors').children[0].onclick();await new Promise(r=>setImmediate(r));
 assert.equal(item.adventImages[0],'bilder/Adventskalender/01 - Mein Bild.JPG');assert.equal(h.get('advent-gif').src,model.adventAsset(item.adventDoors[0]));
 assert.match(h.get('advent-status').textContent,/Freigabe/);assert.match(h.get('advent-status').textContent,/01 - Mein Bild.JPG/);
});

test('closing during an in-flight start never sends an unscoped stop after its completion',async()=>{
 const h=harness(),item=sample(),calls=[];item.adventTest=true;
 item.adventAudio[23]={folderId:'a'.repeat(32),folderTitle:'Hörbuch',index:23,trackTitle:'Tag 24',trackId:'b'.repeat(32),revision:'c'.repeat(32)};
 h.sdk.supports=async()=>true;h.sdk.capabilities=async()=>({libraryTrackReferences:true});
 let release;h.sdk.library={play:async(...args)=>{calls.push(args);await new Promise(r=>release=r)}};h.sdk.playback={control:async action=>calls.push(action)};
 await h.ui.show(item);assert.deepEqual(calls,[]);h.get('advent-doors').children[23].onclick();await new Promise(r=>setImmediate(r));
 assert.equal(h.get('advent-audio').hidden,false);assert.equal(h.get('advent-audio-play').hidden,true);
 assert.deepEqual(calls[0],[item.adventAudio[23].folderId,23,{track_id:item.adventAudio[23].trackId,revision:item.adventAudio[23].revision}]);
 h.ui.close();release();await new Promise(r=>setImmediate(r));assert.equal(calls.length,1);assert.equal(h.get('advent-audio').hidden,true);h.ui.hide();await new Promise(r=>setImmediate(r));assert.equal(calls.length,1);
});
test('cleanup never stops another player source after a door has started audio',async()=>{
 for(const cleanup of ['close','pause','hide','switch']){
  const h=harness(),item=sample(),calls=[];item.adventTest=true;
  item.adventAudio[0]={folderId:'a'.repeat(32),folderTitle:'Hörbuch',index:0,trackTitle:'Tag 1',trackId:'b'.repeat(32),revision:'c'.repeat(32)};
  let playing='before';h.sdk.supports=async()=>true;h.sdk.capabilities=async()=>({libraryTrackReferences:true});
  h.sdk.library={play:async()=>{playing='door';calls.push('door')}};
  h.sdk.playback={control:async action=>{calls.push(action);playing='stopped'}};
  await h.ui.show(item);h.get('advent-doors').children[0].onclick();await new Promise(r=>setImmediate(r));assert.equal(playing,'door');
  playing='another album';
  if(cleanup==='switch')await h.ui.show({...item,id:'another-calendar'});else h.ui[cleanup]();
  await new Promise(r=>setImmediate(r));assert.equal(playing,'another album',cleanup);assert.deepEqual(calls,['door'],cleanup);
 }
});

test('closing invalidates a queued explicit stop before it can affect newer playback',async()=>{
 const h=harness(),item=sample(),calls=[];item.adventTest=true;
 item.adventAudio[0]={folderId:'a'.repeat(32),folderTitle:'Hörbuch',index:0,trackTitle:'Tag 1',trackId:'b'.repeat(32),revision:'c'.repeat(32)};
 h.sdk.supports=async()=>true;h.sdk.capabilities=async()=>({libraryTrackReferences:true});let release;
 h.sdk.library={play:async()=>{calls.push('start');await new Promise(r=>release=r)}};
 h.sdk.playback={control:async action=>calls.push(action)};
 await h.ui.show(item);h.get('advent-doors').children[0].onclick();await new Promise(r=>setImmediate(r));
 h.get('advent-audio-stop').onclick();h.ui.close();release();await new Promise(r=>setImmediate(r));assert.deepEqual(calls,['start']);
});

test('locked taps cannot open; hold reads just the number and suppresses opening; open state is saved',async()=>{
 const h=harness(),item=sample();item.target='2020-12-31T23:59:59Z';await h.ui.show(item);
 const door=h.get('advent-doors').children[6];assert.equal(h.get('advent-doors').children.length,24);
 door.pointerdown({isPrimary:true,button:0,clientX:0,clientY:0});await new Promise(resolve=>setTimeout(resolve,700));door.pointerup();door.onclick();
 assert.deepEqual(h.calls,['Türchen Nummer sieben.']);assert.equal(h.get('advent-surprise').hidden,true);assert.equal(h.writes.length,0);
 door.onclick();await new Promise(resolve=>setImmediate(resolve));assert.equal(h.get('advent-surprise').hidden,false);assert.deepEqual(h.writes[0][0].days,[7]);assert.match(h.get('advent-gif').src,/^assets\/events\//);
 h.ui.close();item.target='2100-12-31T23:59:59Z';await h.ui.show(item);h.get('advent-doors').children[0].onclick();assert.equal(h.get('advent-surprise').hidden,true);assert.match(h.get('advent-status').textContent,/1. Dezember/);
 h.ui.hide();assert.equal(h.get('advent').hidden,true);
});
test('pause cancels pending number speech and late background loads cannot reopen hidden calendar',async()=>{
 const h=harness(),item=sample();await h.ui.show(item);const door=h.get('advent-doors').children[0];
 door.pointerdown({button:0,clientX:0,clientY:0});h.ui.pause();await new Promise(resolve=>setTimeout(resolve,700));assert.deepEqual(h.calls,[]);
});
test('test switch opens every door before December without saving normal opened state',async()=>{
 const h=harness(),item=sample();assert.equal(item.adventTest,false);item.adventTest=true;
 assert.equal(advent.available(item,Date.parse('2026-01-01T00:00:00Z')),24);
 await h.ui.show(item);assert.equal(h.get('advent-test-badge').hidden,false);
 h.get('advent-doors').children[23].onclick();await new Promise(resolve=>setImmediate(resolve));assert.equal(h.get('advent-surprise').hidden,false);assert.equal(h.writes.length,0);
 item.adventTest=false;await h.ui.show(item);assert.equal(h.get('advent-test-badge').hidden,true);h.get('advent-doors').children[23].onclick();assert.equal(h.get('advent-surprise').hidden,true);
 assert.throws(()=>model.validate([{...item,adventTest:'yes'}]),/Testmodus/);
});
test('own door images use scoped reads and cannot return after the surprise is closed',async()=>{
 const h=harness(),item=sample();item.adventTest=true;item.adventImages[0]='bilder/own.jpg';let resolve;
 h.sdk.shared.read=path=>{assert.equal(path,'bilder/own.jpg');return new Promise(r=>{resolve=r;});};
 await h.ui.show(item);h.get('advent-doors').children[0].onclick();h.ui.close();resolve(new Blob(['jpeg'],{type:'image/jpeg'}));await new Promise(r=>setImmediate(r));assert.equal(h.get('advent-surprise').hidden,true);
 h.sdk.shared.read=async()=>new Blob(['jpeg'],{type:'image/jpeg'});h.get('advent-doors').children[0].onclick();await new Promise(r=>setImmediate(r));assert.match(h.get('advent-gif').src,/^blob:/);h.ui.hide();
 assert.throws(()=>model.validate([{...item,adventImages:Array(24).fill('../outside.jpg')}]),/Türchenbild/);
});
test('shuffle is a stable permutation and keeps gifts associated with their numbered door',async()=>{
 const item=sample();assert.deepEqual(advent.order(item),Array.from({length:24},(_,i)=>i+1));item.adventShuffle=true;
 const order=advent.order(item);assert.equal(new Set(order).size,24);assert.deepEqual([...order].sort((a,b)=>a-b),Array.from({length:24},(_,i)=>i+1));assert.notDeepEqual(order,advent.order({...item,adventShuffle:false}));assert.deepEqual(advent.order(structuredClone(item)),order);
 const h=harness();item.adventTest=true;item.adventDoors[6]='ostern';await h.ui.show(item);const door=h.get('advent-doors').children.find(b=>b.dataset.day==='7');door.onclick();assert.equal(h.get('advent-gif').src,'assets/events/ostern.gif');h.ui.close();
 assert.throws(()=>model.validate([{...item,adventShuffle:'yes'}]),/Anordnung/);
});

test('Waldweihnacht opens packaged images without shared-folder access',async()=>{
 const h=harness(),item=sample();item.adventTest=true;item.adventDoors=model.adventPictures.map(p=>p.id);let reads=0;
 h.sdk.shared.read=async()=>{reads++;throw Error('not expected');};await h.ui.show(item);
 h.get('advent-doors').children[0].onclick();await new Promise(r=>setImmediate(r));assert.equal(h.get('advent-gif').src,model.adventPictures[0].asset);
 assert.equal(reads,0);h.ui.hide();
});

test('reset command closes only its calendar once and preserves subsequently reopened doors',async()=>{
 const h=harness(),item=sample();item.target='2020-12-31T12:00:00Z';item.adventResetToken='a'.repeat(24);item.adventImages[0]='bilder/own.jpg';
 let records=[{id:item.id,year:2020,days:[1,2]},{id:'other',year:2020,days:[3]}];
 h.sdk.storage.get=async()=>structuredClone(records);h.sdk.storage.set=async(key,value)=>{assert.equal(key,'advent-opened');records=structuredClone(value);};
 await h.ui.show(item);assert.deepEqual(records.find(r=>r.id===item.id).days,[]);assert.deepEqual(records.find(r=>r.id==='other').days,[3]);assert.equal(item.adventImages[0],'bilder/own.jpg');
 h.get('advent-doors').children[0].onclick();await new Promise(r=>setImmediate(r));assert.deepEqual(records.find(r=>r.id===item.id).days,[1]);assert.equal(records.find(r=>r.id===item.id).reset,item.adventResetToken);
 h.ui.hide();await h.ui.show(item);assert.deepEqual(records.find(r=>r.id===item.id).days,[1]);
 item.adventResetToken='b'.repeat(24);await h.ui.show(item);assert.deepEqual(records.find(r=>r.id===item.id).days,[]);assert.deepEqual(records.find(r=>r.id==='other').days,[3]);h.ui.hide();
 assert.throws(()=>model.validate([{...item,adventResetToken:'not valid'}]),/Reset/);
});

function statusHarness(){
 const h=harness(),item=sample(),calls=[];item.adventTest=true;
 item.adventAudio[0]={folderId:'a'.repeat(32),folderTitle:'Hörbuch',index:0,trackTitle:'Tag 1',trackId:'b'.repeat(32),revision:'c'.repeat(32)};
 h.sdk.supports=async()=>true;h.sdk.capabilities=async()=>({libraryTrackReferences:true});
 let state='playing';h.sdk.library={play:async()=>{calls.push('library.play');state='playing'}};
 h.sdk.playback={status:async()=>({state}),control:async action=>{calls.push(action);state=action==='play'?'playing':'stopped'}};
 return {...h,item,calls,setState:value=>state=value};
}
const settle=()=>new Promise(r=>setImmediate(r));

test('external pause and resume update symbols; resume continues instead of restarting the door title',async()=>{
 const h=statusHarness();await h.ui.show(h.item);h.get('advent-doors').children[0].onclick();await settle();
 assert.equal(h.get('advent-audio').dataset.state,'playing');assert.equal(h.get('advent-audio-playing').hidden,false);assert.equal(h.get('advent-audio-paused').hidden,true);
 h.setState('paused');h.ui.tick();await settle();
 assert.equal(h.get('advent-audio').dataset.state,'paused');assert.equal(h.get('advent-audio-play').hidden,false);assert.equal(h.get('advent-audio-playing').hidden,true);assert.equal(h.get('advent-audio-paused').hidden,false);
 await h.get('advent-audio-play').onclick();await settle();assert.deepEqual(h.calls,['library.play','play']);assert.equal(h.get('advent-audio').dataset.state,'playing');
 h.setState('paused');h.ui.tick();await settle();h.setState('playing');h.ui.tick();await settle();assert.equal(h.get('advent-audio-play').hidden,true);
 h.setState('stopped');h.ui.tick();await settle();assert.equal(h.get('advent-audio').dataset.state,'stopped');assert.equal(h.get('advent-audio-play').hidden,false);
 await h.get('advent-audio-play').onclick();await settle();assert.deepEqual(h.calls,['library.play','play','library.play']);h.ui.hide();
});

test('status polling is single-flight, read-only and ignores results after close',async()=>{
 const h=statusHarness();await h.ui.show(h.item);h.get('advent-doors').children[0].onclick();await settle();
 let finish,reads=0;h.sdk.playback.status=()=>{reads++;return new Promise(r=>finish=r)};
 h.ui.tick();await settle();h.ui.tick();h.ui.tick();assert.equal(reads,1);
 h.ui.close();finish({state:'paused'});await settle();assert.equal(h.get('advent-audio').hidden,true);assert.equal(h.get('advent-audio-paused').hidden,true);assert.deepEqual(h.calls,['library.play']);
 h.ui.tick();await settle();assert.equal(reads,1);h.ui.hide();
});

test('missing status permission and failed status reads clear stale indicators without controlling playback',async()=>{
 const h=statusHarness();h.sdk.supports=async method=>method!=='playback.status';let reads=0;
 h.sdk.playback.status=async()=>{reads++;return {state:'playing'}};
 await h.ui.show(h.item);h.get('advent-doors').children[0].onclick();await settle();assert.equal(reads,0);assert.equal(h.get('advent-audio').dataset.state,'unknown');assert.deepEqual(h.calls,['library.play']);
 h.sdk.supports=async()=>true;h.sdk.playback.status=async()=>({state:'paused'});h.ui.tick();await settle();assert.equal(h.get('advent-audio-paused').hidden,false);
 h.sdk.playback.status=async()=>{throw Error('session inactive')};h.ui.tick();await settle();assert.equal(h.get('advent-audio-paused').hidden,true);assert.equal(h.get('advent-audio').dataset.state,'unknown');assert.deepEqual(h.calls,['library.play']);
 h.ui.pause();h.ui.tick();await settle();assert.deepEqual(h.calls,['library.play']);
});
