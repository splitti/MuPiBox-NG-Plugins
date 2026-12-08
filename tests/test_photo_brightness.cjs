const {test}=require('node:test');
const assert=require('node:assert/strict');
const {adjustPixels}=require('../examples/fotospass/brightness.js');
test('neutral leaves pixels unchanged and never changes the source',()=>{
 const p=new Uint8ClampedArray([0,64,255,37]);
 assert.deepEqual(adjustPixels(p,1),p);
 assert.notEqual(adjustPixels(p,1),p);
 adjustPixels(p,2);assert.deepEqual([...p],[0,64,255,37]);
});
test('gamma lifts shadows, retains black, white and transparency',()=>{
 assert.deepEqual([...adjustPixels(new Uint8ClampedArray([0,64,255,37]),2)],[0,128,255,37]);
});
test('repeated rendering is deterministic rather than cumulative',()=>{
 const p=new Uint8ClampedArray([32,100,180,255]);
 assert.deepEqual(adjustPixels(p,1.8),adjustPixels(p,1.8));
 assert.deepEqual(adjustPixels(p,1),p);
});
test('invalid correction values cannot reach pixel rendering',()=>{
 for(const g of [0,3,NaN,Infinity])assert.throws(()=>adjustPixels(new Uint8ClampedArray(4),g),RangeError);
});
