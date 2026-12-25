const {test}=require('node:test'),a=require('node:assert/strict');
const player=require('../examples/Buecherkiste/recorded-speech.js');
const tick=()=>new Promise(r=>setImmediate(r));
test('pending start stopped before acknowledgement cannot leak playback or stop a later run',async()=>{
 let acknowledge,finish,stops=0;const api=player.create({supports:async()=>true,recording:{play:()=>new Promise(r=>acknowledge=r)}});
 const running=api.play('books/a/audio/p.ogg');await tick();const stopping=api.stop();
 acknowledge({ended:new Promise(r=>finish=r),stop:async()=>{stops++;finish('stopped')}});
 a.equal(await running,'stopped');await stopping;a.equal(stops,1);
});
test('completion releases handle and unsupported hosts never dispatch play',async()=>{
 let stops=0;const api=player.create({supports:async()=>true,recording:{play:async()=>({ended:Promise.resolve('completed'),stop:async()=>stops++})}});
 a.equal(await api.play('aufnahmen/a.ogg'),'completed');await api.stop();a.equal(stops,0);
 await a.rejects(player.create({supports:async()=>false,recording:{play:()=>{throw Error('must not dispatch')}}}).play('aufnahmen/a.ogg'),/aktuelle Box/);
});
test('both apps ship identical scoped playback implementation',()=>{const fs=require('node:fs');a.deepEqual(fs.readFileSync('examples/Buecherkiste/recorded-speech.js'),fs.readFileSync('examples/mupi-wochenplan/recorded-speech.js'));});
