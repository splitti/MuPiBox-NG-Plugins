/* Original learning model, MIT. Integer-only tasks with bounded object counts. */
(()=>{'use strict';
 const operations={add:{symbol:'+',name:'Plus'},subtract:{symbol:'−',name:'Minus'},multiply:{symbol:'×',name:'Mal'},divide:{symbol:'÷',name:'Geteilt'}};
 const learning={colors:{symbol:'●',name:'Farben'},shapes:{symbol:'△',name:'Formen'},sizes:{symbol:'◔',name:'Größen'},quantities:{symbol:'••',name:'Mengen'}};
 function normalize(value){const input=value&&typeof value==='object'&&!Array.isArray(value)?value:{};const out={sortLevel:['2','3'].includes(input.sortLevel)?input.sortLevel:'2',range:['5','10','20'].includes(input.range)?input.range:'10',theme:['fruit','toys','mixed'].includes(input.theme)?input.theme:'mixed',voice:typeof input.voice==='boolean'?input.voice:true,equation:typeof input.equation==='boolean'?input.equation:true};for(const key of Object.keys({...operations,...learning}))out[key]=typeof input[key]==='boolean'?input[key]:true;if(!Object.keys({...operations,...learning}).some(key=>out[key]))out.add=true;return out;}
 const randomInt=(low,high,rng)=>low+Math.min(high-low,Math.floor(Math.max(0,Math.min(.999999999,rng()))*(high-low+1)));
 function task(operation,settings={},rng=Math.random){const config=normalize(settings),max=Number(config.range);if(!Object.hasOwn(operations,operation)||!config[operation])throw Error('Diese Rechenart ist nicht freigegeben.');let a,b,answer,groups;
  if(operation==='add'){a=randomInt(1,max-1,rng);b=randomInt(1,max-a,rng);answer=a+b;groups=[a,b];}
  if(operation==='subtract'){a=randomInt(2,max,rng);b=randomInt(1,a,rng);answer=a-b;groups=[a];}
  if(operation==='multiply'){a=randomInt(2,Math.min(5,max),rng);b=randomInt(1,Math.min(5,Math.floor(max/a)),rng);answer=a*b;groups=Array(a).fill(b);}
  if(operation==='divide'){b=randomInt(2,Math.min(4,max),rng);answer=randomInt(1,Math.floor(max/b),rng);a=b*answer;groups=Array(b).fill(answer);}
  const theme=config.theme==='mixed'?(rng()<.5?'fruit':'toys'):config.theme;
  const choices=new Set([answer]);let attempts=0;while(choices.size<3&&attempts++<30)choices.add(randomInt(Math.max(0,answer-3),Math.min(max,answer+3),rng));for(let n=0;choices.size<3;n++)choices.add(n);
  const options=[...choices];for(let i=options.length-1;i>0;i--){const j=randomInt(0,i,rng);[options[i],options[j]]=[options[j],options[i]];}
  return {operation,a,b,answer,groups,theme,options};
 }
 const numberWords=['null','eins','zwei','drei','vier','fünf','sechs','sieben','acht','neun','zehn','elf','zwölf','dreizehn','vierzehn','fünfzehn','sechzehn','siebzehn','achtzehn','neunzehn','zwanzig'];
 function text(t){
  const number=(n,one='eins')=>n===1?one:numberWords[n];
  const things=(n,accusative=false)=>`${number(n,accusative&&t.theme==='fruit'?'einen':'ein')} ${t.theme==='fruit'?(n===1?'Apfel':'Äpfel'):(n===1?'Auto':'Autos')}`;
  let sentence;
  if(t.operation==='add')sentence=`${things(t.a)} und ${things(t.b)} kommen zusammen. Wie viele sind es insgesamt?`;
  else if(t.operation==='subtract')sentence=`Da ${t.a===1?'ist':'sind'} ${things(t.a)}. Nimm ${things(t.b,true)} weg. Wie viele bleiben übrig?`;
  else if(t.operation==='multiply')sentence=`${number(t.a,'eine')} ${t.a===1?'Reihe':'Reihen'}. In ${t.a===1?'dieser':'jeder'} Reihe ${t.theme==='toys'?(t.b===1?'steht':'stehen'):(t.b===1?'liegt':'liegen')} ${things(t.b)}. Wie viele sind es insgesamt?`;
  else if(t.theme==='toys')sentence=`Verteile ${things(t.a,true)} auf ${number(t.b)} leere Straßen. Auf jeder Straße sollen gleich viele Autos stehen. Wie viele sind auf jeder Straße?`;
  else sentence=`Verteile ${things(t.a,true)} auf ${number(t.b)} leere Körbe. In jeden Korb soll gleich viel kommen. Wie viele sind dann in jedem Korb?`;
  return sentence.charAt(0).toUpperCase()+sentence.slice(1);
 }

 function hint(t){return t.operation==='divide'&&t.theme==='toys'?'Schiebe die Autos auf die Straßen. Auf jede Straße gehören gleich viele Autos. Du kannst auch ein Auto und danach eine Straße antippen.':t.operation==='divide'?'Schiebe die Dinge in die Körbe. In jeden Korb gehört gleich viel. Du kannst auch ein Ding und danach einen Korb antippen.':t.operation==='multiply'?'Zähle die Reihen und die Dinge in einer Reihe. Mit dem Tauschpfeil kannst du Reihen und Spalten tauschen.':t.operation==='subtract'?'Zähle nur die Dinge, die nicht durchgestrichen sind.':'Tippe jedes Ding einmal an und zähle mit.';}

 function example(operation,settings={}){const t=task(operation,settings);const config=normalize(settings);if(operation==='divide'&&Number(config.range)>=6)return {...t,a:6,b:3,answer:2,groups:[2,2,2],theme:config.theme==='fruit'?'fruit':'toys',options:[1,3,2]};if(operation==='multiply'&&Number(config.range)>=10)return {...t,a:2,b:5,answer:10,groups:[5,5],theme:config.theme==='fruit'?'fruit':'toys',options:[8,10,9]};return t;}
 function transpose(t){if(t.operation!=='multiply')throw Error('Nur Mal-Aufgaben lassen sich als Reihen tauschen.');return {...t,a:t.b,b:t.a,groups:Array(t.b).fill(t.a)};}
 function distribution(total,baskets){if(!Number.isInteger(total)||total<1||total>20||!Number.isInteger(baskets)||baskets<2||baskets>4||total%baskets)throw Error('Ungültige Verteilaufgabe');const places=Array(total).fill(-1);return {move(piece,to){if(!Number.isInteger(piece)||piece<0||piece>=total||!Number.isInteger(to)||to< -1||to>=baskets)return false;places[piece]=to;return true;},snapshot(){const counts=Array(baskets).fill(0);for(const place of places)if(place>=0)counts[place]++;const remaining=places.filter(p=>p===-1).length;return {places:[...places],counts,remaining,ready:remaining===0&&counts.every(n=>n===total/baskets)};}};}
 const api={operations,learning,normalize,task,text,hint,example,transpose,distribution};if(typeof module!=='undefined')module.exports=api;if(typeof window!=='undefined')window.MathFun=api;
})();
