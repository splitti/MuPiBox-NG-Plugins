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

test("cold sunny or cloudy days wear warm clothing without claiming snowfall",()=>{
 const d={code:0,min:2,max:8,rain:0,wind:5,uv:1};
 assert.equal(m.describe(d,"de").scene,"cold");
 assert.equal(m.describe(d,"de").condition,"Sonnig");
 assert.match(m.describe(d,"de").tip,/warm/);
 assert.equal(m.describe({...d,code:63},"de").scene,"rain");
 assert.equal(m.landscape({...d,date:"2026-03-01"}).landscape,"spring");
});
test("all visual scenes and seasonal backdrops are packaged",()=>{
 const fs=require("node:fs"),path=require("node:path");
 const root=path.join(__dirname,"../examples/mupi-weather/assets");
 for(const n of ["spring","summer","autumn","winter","snow"])assert.ok(fs.existsSync(path.join(root,"landscape-"+n+".webp")));
 for(const n of ["sun","rain","snow","storm","wind","fog","cloud","hot","cold"])assert.ok(fs.existsSync(path.join(root,n+".webp")));
 for(const n of ["sun","rain","snow","storm","fog","cloud","unknown"])assert.ok(fs.existsSync(path.join(root,"condition-"+n+".svg")));
});

test("illustrated assets are real bounded WebP files and old mascot vectors are removed",()=>{
 const fs=require("node:fs"),path=require("node:path"),root=path.join(__dirname,"../examples/mupi-weather/assets");
 const names=["sun","hot","rain","snow","cold","wind","storm","fog","cloud","landscape-spring","landscape-summer","landscape-autumn","landscape-winter","landscape-snow"];
 let total=0;
 for(const name of names){const b=fs.readFileSync(path.join(root,name+".webp"));assert.equal(b.toString("ascii",0,4),"RIFF");assert.equal(b.toString("ascii",8,12),"WEBP");total+=b.length;assert.ok(!fs.existsSync(path.join(root,name+".svg")));}
 assert.ok(total<1250000);
 const manifest=JSON.parse(fs.readFileSync(path.join(root,"../manifest.json"),"utf8"));assert.equal(manifest.cover,"assets/cover.jpg");assert.equal(manifest.icon,"assets/icon.png");
 const icon=fs.readFileSync(path.join(root,"icon.png"));assert.deepEqual([...icon.subarray(0,8)],[137,80,78,71,13,10,26,10]);
 const cover=fs.readFileSync(path.join(root,"cover.jpg"));assert.equal(cover[0],0xff);assert.equal(cover[1],0xd8);assert.ok(cover.length>10000&&cover.length<250000);assert.ok(!fs.existsSync(path.join(root,"cover.webp")));
});

test("weather errors explain the location or missing country without leaking raw upstream errors",()=>{
 assert.equal(m.errorKind(new Error("forecast unavailable: place not found; check town or postcode")),"place");
 assert.equal(m.errorKind(new Error("forecast unavailable: postcode requires country code")),"country");
 assert.equal(m.errorKind(new Error("weather permission not granted")),"permission");
 assert.equal(m.errorKind(new Error("forecast unavailable: weather retry later")),"retry");
 assert.equal(m.errorKind(new Error("private provider details")),"unavailable");
});

// Gauges: the current conditions of newer hosts, and nothing without them.
{
 const assert=require("node:assert/strict");
 const m=require("../examples/mupi-weather/model.js"),g=require("../examples/mupi-weather/gauges.js");
 const now=new Date("2026-07-01T10:00:00Z");
 const raw={place:"X",timezone:"UTC",updated:now.toISOString(),days:[0,1,2].map(i=>({date:m.dateInZone(now,"UTC",i)}))};
 assert.equal(m.normalize(raw,now).current,null);
 assert.equal(m.normalize({...raw,current:{humidity:200}},now).current,null);
 const c=m.normalize({...raw,current:{temperature:21,humidity:"60",wind_direction:270}},now).current;
 assert.equal(c.temperature,21);assert.equal(c.humidity,null);
 const temperature=g.GAUGES[0];
 assert.equal(g.angle(temperature,-50),-135);assert.equal(g.angle(temperature,10),0);assert.equal(g.angle(temperature,99),135);
 assert.equal(g.compass(270,"de"),"W");assert.equal(g.compass(90,"de"),"O");assert.equal(g.compass(359,"en"),"N");assert.equal(g.compass(null,"de"),"");
 assert.ok(!g.svg(temperature,null,"").includes("needle"));
 assert.ok(g.svg(temperature,21.4,"").includes(">21<"));
}
