(function(global){
"use strict";
// Five instruments for the current conditions, drawn as small SVGs.
const GAUGES=[
 {key:"temperature",min:-20,max:40,step:10,unit:"°C",colour:"#e8663d",label:{de:"Temperatur",en:"Temperature"}},
 {key:"humidity",min:0,max:100,step:20,unit:"%",colour:"#2f8fd8",label:{de:"Luftfeuchte",en:"Humidity"}},
 {key:"wind",min:0,max:100,step:20,unit:"km/h",colour:"#3f9b6c",label:{de:"Wind",en:"Wind"}},
 {key:"pressure",min:950,max:1050,step:25,unit:"hPa",colour:"#8a67c9",label:{de:"Luftdruck",en:"Air pressure"}},
 {key:"rain",min:0,max:10,step:2,unit:"mm",colour:"#31708f",label:{de:"Regen jetzt",en:"Rain now"}}
];
const COMPASS={de:["N","NO","O","SO","S","SW","W","NW"],en:["N","NE","E","SE","S","SW","W","NW"]};
// The scale covers 270 degrees; a value outside it stops at the end.
const angle=(g,v)=>-135+270*Math.min(1,Math.max(0,(v-g.min)/(g.max-g.min)));
const compass=(degrees,lang)=>degrees===null||degrees===undefined?"":COMPASS[lang==="en"?"en":"de"][Math.round(degrees/45)%8];
const point=(a,r)=>[100+r*Math.sin(a*Math.PI/180),100-r*Math.cos(a*Math.PI/180)].map(n=>n.toFixed(1)).join(" ");
const arc=(from,to,r)=>"M"+point(from,r)+" A"+r+" "+r+" 0 "+(to-from>180?1:0)+" 1 "+point(to,r);
// Every inserted value is a number or a fixed word of this file.
function svg(g,value,extra){
 let marks="";
 for(let v=g.min;v<=g.max;v+=g.step){const a=angle(g,v);
  marks+='<path d="M'+point(a,78)+' L'+point(a,68)+'" class="tick"/><text x="'+point(a,54).split(" ")[0]+'" y="'+(Number(point(a,54).split(" ")[1])+4)+'" class="mark">'+v+'</text>';}
 const has=value!==null&&value!==undefined;
 const shown=has?(g.key==="rain"?Math.round(value*10)/10:Math.round(value)):"–";
 return '<svg viewBox="0 0 200 190" aria-hidden="true"><circle cx="100" cy="100" r="92" class="face"/><path d="'+arc(-135,135,82)+'" class="track"/>'+
  (has&&angle(g,value)>-135?'<path d="'+arc(-135,angle(g,value),82)+'" class="level" stroke="'+g.colour+'"/>':"")+marks+
  (has?'<path d="M96 104 L100 30 L104 104 Z" class="needle" transform="rotate('+angle(g,value).toFixed(1)+' 100 100)"/>':"")+
  '<circle cx="100" cy="100" r="8" class="hub"/><text x="100" y="170" class="value">'+shown+'</text><text x="100" y="185" class="unit">'+g.unit+(extra?" "+extra:"")+'</text></svg>';
}
const api={GAUGES,angle,compass,svg};if(typeof module!=="undefined"&&module.exports)module.exports=api;else global.WeatherGauges=api;
})(typeof window!=="undefined"?window:globalThis);
