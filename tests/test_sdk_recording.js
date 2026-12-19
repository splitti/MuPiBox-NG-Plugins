'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../sdk/mupibox-sdk.js'),'utf8');

// A host with one recording slot that answers wait() like the box does.
function host(){
 const calls=[],runs=new Map();let current=null,n=0,failWait=false;
 const finish=(id,state)=>{const run=runs.get(id);if(run&&!run.state){run.state=state;run.waiting.forEach(f=>f({done:true,state}));if(current===id)current=null}};
 const invoke=async(method,payload)=>{
  calls.push([method,JSON.parse(JSON.stringify(payload))]);
  if(method==='audio.recording.play'){
   if(current)throw Error('another recording is active');
   current='id'+(++n);runs.set(current,{waiting:[],polls:0});return {playing:true,request_id:current};
  }
  if(method==='audio.recording.wait'){
   if(failWait)throw Error('app session ended');
   const run=runs.get(payload.request_id);
   if(run.state)return {done:true,state:run.state};
   if(!run.polls++)return {done:false,state:'playing'}; // the host's 15 seconds are over
   return new Promise(f=>run.waiting.push(f));
  }
  if(method==='audio.recording.stop'){const id=payload.request_id||current;const stopped=!!id&&id===current;if(stopped)finish(id,'stopped');return {ok:true,stopped}}
  return {state:current?'playing':'idle',playing:!!current,request_id:current||''};
 };
 const window={navigator:{language:'de'},console,localStorage:{getItem:()=>null,setItem(){}},addEventListener(){},
  __MUPIBOX_BRIDGE__:{invoke,subscribe:()=>()=>{}}};
 vm.runInNewContext(code,{window,console});
 return {sdk:window.MuPiBoxSDK,calls,finish,failWait:()=>{failWait=true}};
}
const settle=()=>new Promise(f=>setTimeout(f,10));

test('a recording reports its end exactly once',async()=>{
 const {sdk,calls,finish}=host();
 const run=await sdk.recording.play('books/mein-buch/seite-01.ogg');
 let ends=0;run.ended.then(()=>ends++);
 await settle();
 assert.equal(ends,0,'still playing after the first answer');
 assert.equal((await sdk.recording.status()).playing,true);
 finish('id1','completed');
 assert.equal(await run.ended,'completed');
 finish('id1','stopped');await settle();
 assert.equal(await run.ended,'completed');
 assert.equal(ends,1);
 assert.deepEqual(calls[0],['audio.recording.play',{path:'books/mein-buch/seite-01.ogg'}]);
});

test('stopping the last page never ends the new one',async()=>{
 const {sdk}=host();
 const first=await sdk.recording.play('books/1.ogg');
 await first.stop();
 assert.equal(await first.ended,'stopped');
 const second=await sdk.recording.play('books/2.webm');
 assert.equal((await first.stop()).stopped,false);
 assert.equal((await sdk.recording.status()).playing,true);
 assert.equal((await sdk.recording.stop()).stopped,true);
 assert.equal(await second.ended,'stopped');
});

test('a lost session ends the recording instead of leaving the app waiting',async()=>{
 const {sdk,failWait}=host();
 failWait();
 assert.equal(await (await sdk.recording.play('books/1.ogg')).ended,'error');
 assert.equal((await sdk.recording.status()).playing,false,'nothing plays on without the app knowing');
});

test('a refused start rejects and unsafe paths never reach the host',async()=>{
 const {sdk,calls}=host();
 await sdk.recording.play('books/1.ogg');
 await assert.rejects(()=>sdk.recording.play('books/2.ogg'),/another recording/);
 const before=calls.filter(c=>c[0]==='audio.recording.play').length;
 for(const bad of [undefined,'','books/1.mp3','/books/1.ogg','../x/1.ogg','books/../1.ogg','books/.1.ogg','books//1.ogg','books\\1.ogg','http://example.invalid/1.ogg','a'.repeat(240)+'.ogg'])
  await assert.rejects(()=>sdk.recording.play(bad),{name:'TypeError'},String(bad));
 assert.equal(calls.filter(c=>c[0]==='audio.recording.play').length,before);
});

test('the browser preview does not pretend to play',async()=>{
 const window={navigator:{language:'de'},console,localStorage:{getItem:()=>null,setItem(){}},addEventListener(){}};
 vm.runInNewContext(code,{window,console});
 await assert.rejects(()=>window.MuPiBoxSDK.recording.play('books/1.ogg'),/MuPiBox host unavailable/);
});
