const {test}=require('node:test');
const assert=require('node:assert/strict');
const {create}=require('../examples/Buecherkiste/book-page-audio.js');
const tick=()=>new Promise(r=>setImmediate(r));
test('turn mode stops the old title before starting the new page and never turns pages itself',async()=>{
 const calls=[];const a=create({play:async link=>{calls.push('play '+link);return true},stop:async()=>calls.push('stop')});
 a.setPage('book|1','one');await a.settled;assert.deepEqual(calls,[]);
 await a.select('on-turn');a.setPage('book|2',null);a.setPage('book|2','two');await a.settled;
 assert.deepEqual(calls,['play one','stop','play two']);
 a.setPage('book|3',null);await a.settled;assert.equal(calls.at(-1),'stop');assert.equal(a.state.mode,'on-turn');
 a.setPage('book|4','four');await a.settled;assert.equal(calls.at(-1),'play four');
 await a.select('on-turn');assert.equal(a.state.mode,null);assert.equal(calls.at(-1),'stop');
});
test('manual mode stops on a page change without starting the next title',async()=>{
 const calls=[];const a=create({play:async l=>calls.push(l),stop:async()=>calls.push('stop')});
 a.setPage('book|1','one');await a.select('manual');a.setPage('book|2','two');await a.settled;
 assert.deepEqual(calls,['one','stop']);assert.equal(a.state.mode,null);
});
test('rapid page turns skip outdated starts and stop a host request that completes late',async()=>{
 const calls=[];let finish;
 const a=create({play:async l=>{calls.push(l);if(l==='one')await new Promise(r=>finish=r);return true},stop:async()=>calls.push('stop')});
 a.setPage('book|1','one');const first=a.select('on-turn');await tick();
 a.setPage('book|2','two');a.setPage('book|3','three');finish();await first;await a.settled;
 assert.deepEqual(calls,['one','stop','three']);
 await a.reset();assert.equal(calls.at(-1),'stop');
});
test('stop failure prevents another title from starting and disables the mode',async()=>{
 const calls=[];let reported;
 const a=create({play:async l=>calls.push(l),stop:async()=>{throw Error('denied')},error:e=>reported=e.message});
 a.setPage('book|1','one');await a.select('on-turn');a.setPage('book|2','two');await a.settled;
 assert.deepEqual(calls,['one']);assert.equal(a.state.mode,null);assert.equal(reported,'denied');
});
