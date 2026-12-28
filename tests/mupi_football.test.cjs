"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const m=require("../examples/mupi-football/model.js");
test("own club is found by part of the name and listed first",()=>{
 const out=m.normalize({team:"dortmund",name:"1. Bundesliga",matches:[{home:"A",away:"B",state:"scheduled"},{home:"C",away:"Borussia Dortmund",state:"finished",home_goals:1,away_goals:2}],table:[{place:1,team:"Borussia Dortmund",points:9}]});
 assert.equal(out.matches[0].away,"Borussia Dortmund");assert.equal(out.matches[0].mine,true);assert.equal(out.table[0].mine,true);
 assert.equal(m.score(out.matches[0]),"1 : 2");assert.equal(m.score(out.matches[1]),"– : –");
});
test("a short or empty club name marks nothing",()=>{assert.equal(m.isMine("Bayern",""),false);assert.equal(m.isMine("Bayern","ay"),false);});
test("broken input is refused and wrong types stay empty",()=>{
 assert.throws(()=>m.normalize({}));
 const out=m.normalize({matches:[{home:7,away:"x",state:"odd",home_goals:"3"}],table:[]});
 assert.deepEqual([out.matches[0].home,out.matches[0].state,out.matches[0].homeGoals],["","scheduled",null]);
});
