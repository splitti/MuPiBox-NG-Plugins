(function(global){
"use strict";
const text=v=>typeof v==="string"?v.slice(0,60):"";
const int=v=>Number.isInteger(v)?v:null;
// The club is found by a part of its name, ignoring case.
const isMine=(name,team)=>{const t=String(team||"").trim().toLocaleLowerCase("de");return t.length>=3&&text(name).toLocaleLowerCase("de").includes(t);};
function normalize(raw){
 if(!raw||!Array.isArray(raw.matches)||!Array.isArray(raw.table))throw Error("invalid results");
 const team=text(raw.team);
 const matches=raw.matches.slice(0,40).map(m=>({home:text(m.home),away:text(m.away),kickoff:text(m.kickoff),
  state:["live","finished"].includes(m.state)?m.state:"scheduled",homeGoals:int(m.home_goals),awayGoals:int(m.away_goals),
  mine:isMine(m.home,team)||isMine(m.away,team)}));
 // The own club comes first, the rest keeps the order of kick-off.
 matches.sort((a,b)=>Number(b.mine)-Number(a.mine));
 const table=raw.table.slice(0,30).map(r=>({place:int(r.place),team:text(r.team),played:int(r.played),won:int(r.won),draw:int(r.draw),lost:int(r.lost),diff:int(r.diff),points:int(r.points),mine:isMine(r.team,team)}));
 return {name:text(raw.name),matchday:text(raw.matchday),stale:raw.stale===true,matches,table};
}
const score=m=>m.homeGoals===null||m.awayGoals===null?"– : –":m.homeGoals+" : "+m.awayGoals;
function when(m,lang){
 if(m.state==="live")return lang==="en"?"live now":"läuft";
 if(m.state==="finished")return lang==="en"?"final":"beendet";
 const at=new Date(m.kickoff);
 return Number.isFinite(at.getTime())?new Intl.DateTimeFormat(lang,{weekday:"short",day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}).format(at):"";
}
const api={normalize,isMine,score,when};if(typeof module!=="undefined"&&module.exports)module.exports=api;else global.FootballModel=api;
})(typeof window!=="undefined"?window:globalThis);
