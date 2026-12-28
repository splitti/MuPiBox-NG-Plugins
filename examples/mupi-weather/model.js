(function(global){
"use strict";
const de={days:["Heute","Morgen","Übermorgen"],sun:"Sonnig",cloud:"Wolkig",fog:"Neblig",rain:"Regnerisch",snow:"Schnee",storm:"Gewitter",wind:"Windig",hot:"Heiß",unknown:"Wetter unbekannt",sunTip:"Draußen spielen macht Spaß!",cloudTip:"Schau, wie die Wolken ziehen!",fogTip:"Bleib gut sichtbar und pass auf den Verkehr auf.",rainTip:"Nimm deine Regenjacke und einen Schirm mit.",snowTip:"Mütze, Schal und warme Handschuhe nicht vergessen!",stormTip:"Bleib bei Gewitter drinnen und frag einen Erwachsenen.",windTip:"Halte deine Mütze fest. Bei starken Böen lieber drinnen spielen.",hotTip:"Trink Wasser, such Schatten und mach Pausen.",uvTip:"Denk an Sonnencreme, Sonnenhut und Schatten.",coldTip:"Zieh dich warm an!",unknownTip:"Frag einen Erwachsenen, wie das Wetter wird."};
const en={days:["Today","Tomorrow","Day after tomorrow"],sun:"Sunny",cloud:"Cloudy",fog:"Foggy",rain:"Rainy",snow:"Snow",storm:"Thunderstorms",wind:"Windy",hot:"Hot",unknown:"Weather unknown",sunTip:"Have fun playing outside!",cloudTip:"Watch the clouds drift by!",fogTip:"Stay visible and be careful near traffic.",rainTip:"Take a raincoat and umbrella.",snowTip:"Don't forget your hat, scarf and warm gloves!",stormTip:"Stay indoors in a thunderstorm and ask a grown-up.",windTip:"Hold onto your hat. Play indoors if gusts are strong.",hotTip:"Drink water, find shade and take breaks.",uvTip:"Remember sunscreen, a sun hat and shade.",coldTip:"Wrap up warm!",unknownTip:"Ask a grown-up about the weather."};
const strings=lang=>lang==="en"?en:de;
const num=(x,min,max)=>typeof x==="number"&&Number.isFinite(x)&&x>=min&&x<=max?x:null;
function weatherKind(code){if(!Number.isInteger(code))return "unknown";if(code===0||code===1)return "sun";if(code===2||code===3)return "cloud";if([45,48].includes(code))return "fog";if([51,53,55,56,57,61,63,65,66,67,80,81,82].includes(code))return "rain";if([71,73,75,77,85,86].includes(code))return "snow";if([95,96,99].includes(code))return "storm";return "unknown";}
function describe(d,lang){
 const l=strings(lang),kind=weatherKind(d.code);let scene=kind,tip=l[kind+"Tip"];
 if(kind!=="storm"&&kind!=="snow"&&kind!=="rain"&&d.wind!==null&&d.wind>=40){scene="wind";tip=l.windTip;}
 else if((kind==="sun"||kind==="cloud")&&d.max!==null&&d.max>=28){scene="hot";tip=l.hotTip;}
 else if(kind==="sun"&&d.uv!==null&&d.uv>=3){scene="hot";tip=l.sunTip;}
 if(["sun","cloud","fog"].includes(kind)&&scene!=="wind"&&d.max!==null&&d.max<=10)scene="cold";
 if(kind!=="storm"&&d.uv!==null&&d.uv>=3)tip+=" "+l.uvTip;
 if(kind!=="storm"&&kind!=="snow"&&((d.min!==null&&d.min<=3)||(d.max!==null&&d.max<=10)))tip+=" "+l.coldTip;
 return {scene,condition:l[kind],tip};
}
// Seasons are based on the forecast location's calendar day, never the box's
// local clock. The hemisphere is a coarse host-provided flag, not coordinates.
function landscape(day,hemisphere="north"){
 const month=typeof day?.date==="string"?Number(day.date.slice(5,7)):0;
 const index=month>=1&&month<=12?Math.floor(month%12/3):0;
 const season=["winter","spring","summer","autumn"][(index+(hemisphere==="south"?2:0))%4];
 const high=num(day?.max,-90,65);
 const temperature=high===null?"unknown":high<=0?"frost":high<=10?"cool":high<=20?"mild":high<28?"warm":"hot";
 const kind=weatherKind(day?.code);
 // Winter alone does not imply snow, nor does frost imply snowfall.
 return {season,temperature,weather:kind,landscape:kind==="snow"?"snow":season};
}
function dateInZone(now,zone,offset=0){
 const parts=new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
 const part=k=>Number(parts.find(p=>p.type===k).value);
 return new Date(Date.UTC(part("year"),part("month")-1,part("day")+offset)).toISOString().slice(0,10);
}
function normalize(raw,now=new Date()){
 if(!raw||typeof raw.place!=="string"||!raw.place.trim()||raw.place.length>400||typeof raw.timezone!=="string"||!Array.isArray(raw.days)||raw.days.length!==3)throw Error("invalid forecast");
 const updated=new Date(raw.updated);if(!Number.isFinite(updated.getTime())||updated.getTime()>now.getTime()+60000||now-updated>21600000)throw Error("expired forecast");
 const time=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(x)?x.slice(11):null;
 const days=raw.days.map((d,i)=>{if(!d||d.date!==dateInZone(now,raw.timezone,i))throw Error("wrong forecast date");
  const min=num(d.min,-90,65),max=num(d.max,-90,65);
  return {date:d.date,code:num(d.code,0,99),min:min!==null&&max!==null&&min>max?null:min,max:min!==null&&max!==null&&min>max?null:max,rain:num(d.rain,0,100),wind:num(d.wind,0,400),uv:num(d.uv,0,30),sunrise:time(d.sunrise),sunset:time(d.sunset)};});
 // Older hosts send no current conditions; then there are no gauges.
 const c=raw.current&&typeof raw.current==="object"?raw.current:null;
 const current=c?{temperature:num(c.temperature,-90,65),humidity:num(c.humidity,0,100),wind:num(c.wind,0,450),wind_direction:num(c.wind_direction,0,360),pressure:num(c.pressure,850,1100),rain:num(c.rain,0,500)}:null;
 const measured=current&&["temperature","humidity","wind","pressure","rain"].some(k=>current[k]!==null);
 return {place:raw.place,timezone:raw.timezone,hemisphere:raw.hemisphere==="south"?"south":"north",updated:updated.toISOString(),stale:raw.stale===true,days,current:measured?current:null};
}
const format=(n,unit="")=>n===null?"–":Math.round(n)+unit;
// Only classify stable, known host errors. Never display raw upstream text.
function errorKind(error){
 const message=String(error?.message||error||"");
 if(message.includes("postcode requires country code"))return "country";
 if(message.includes("place not found")||message.includes("invalid weather location"))return "place";
 if(message.includes("weather permission not granted"))return "permission";
 if(message.includes("weather retry later")||message.includes("weather update already running"))return "retry";
 return "unavailable";
}
const api={strings,describe,normalize,format,dateInZone,weatherKind,landscape,errorKind};if(typeof module!=="undefined"&&module.exports)module.exports=api;else global.WeatherModel=api;
})(typeof window!=="undefined"?window:globalThis);
