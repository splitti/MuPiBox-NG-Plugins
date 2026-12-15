"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const m=require("../examples/mupi-weather/model.js");
const day={code:0,min:4,max:22,rain:5,wind:12,uv:5};
test("weather code mapping, including unknown",()=>{assert.equal(m.weatherKind(63),"rain");assert.equal(m.weatherKind(75),"snow");assert.equal(m.weatherKind(99),"storm");assert.equal(m.weatherKind(48),"fog");assert.equal(m.weatherKind(null),"unknown");assert.equal(m.weatherKind(4),"unknown");});
test("weather-specific advice",()=>{assert.equal(m.describe(day,"de").scene,"hot");assert.match(m.describe(day,"de").tip,/Sonnencreme/);assert.match(m.describe({...day,code:63},"de").tip,/Schirm/);assert.equal(m.describe({...day,code:95,max:35,wind:80},"en").scene,"storm");assert.equal(m.describe({...day,uv:1,wind:50},"en").scene,"wind");assert.equal(m.describe({...day,code:73},"en").scene,"snow");});
test("location dates and missing values do not become zero",()=>{const now=new Date("2026-12-15T23:30:00Z");const raw={place:"Berlin",timezone:"Europe/Berlin",updated:now.toISOString(),days:["2026-12-16","2026-12-17","2026-12-18"].map(date=>({date,...day,rain:null,sunrise:date+"T08:00"}))};const out=m.normalize(raw,now);assert.equal(out.days[0].rain,null);assert.equal(m.format(null,"%"),"–");assert.equal(out.days[0].sunrise,"08:00");assert.throws(()=>m.normalize({...raw,updated:"2026-12-14T20:00:00Z"},now));raw.days[0].date="2026-12-15";assert.throws(()=>m.normalize(raw,now));});

test("landscape tracks forecast date, hemisphere, temperature and actual snow",()=>{
 const day=(date,max,code=0)=>({date,max,code});
 assert.deepEqual(m.landscape(day("2026-03-01",15)),{season:"spring",temperature:"mild",weather:"sun",landscape:"spring"});
 assert.equal(m.landscape(day("2026-07-01",31)).temperature,"hot");
 assert.equal(m.landscape(day("2026-09-01",8)).landscape,"autumn");
 assert.equal(m.landscape(day("2026-12-01",-1)).landscape,"winter");
 assert.equal(m.landscape(day("2026-12-01",-1)).temperature,"frost");
 assert.equal(m.landscape(day("2026-12-01",1,73)).landscape,"snow");
 assert.equal(m.landscape(day("2026-12-01",31),"south").landscape,"summer");
 assert.equal(m.landscape(day("2026-07-01",3),"south").season,"winter");
 assert.equal(m.landscape(day("2026-06-01",null)).temperature,"unknown");
 assert.equal(m.landscape(day("2026-02-28",6)).season,"winter");
 assert.equal(m.landscape(day("2026-03-01",6)).season,"spring");
});
