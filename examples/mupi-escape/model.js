/* Original, fixed story and bounded local progress. MIT. */
(()=>{'use strict';
 const rooms=[
 {id:'garderobe',title:'Garderobe',image:'01-garderobe.png',question:'Was steht unter der Bank?',answer:'slippers',choices:['slippers','boots','hat'],hint:'Schau unter die Bank. MuPis rote Hausschuhe warten dort.',focus:[.42,.65,.23,.21]},
 {id:'gruppenraum',title:'Gruppenraum',image:'02-gruppenraum.png',question:'Welche Farbe hat der Teddy auf dem Teppich?',answer:'bear-red',choices:['bear-red','bear-blue','bear-green'],hint:'Schau auf den Teppich. Der Teddy ist so rot wie eine Erdbeere.',focus:[.4,.24,.3,.62]},
 {id:'turnraum',title:'Turnraum',image:'03-turnraum.png',question:'Was liegt unter der Turnbank?',answer:'ball',choices:['ball','hoop','rope'],hint:'Schau unter die Bank. Dort liegt etwas Rundes zum Spielen.',focus:[.46,.57,.18,.28]},
 {id:'werkraum',title:'Werkraum',image:'04-werkraum.png',question:'Womit können wir Papier schneiden?',answer:'scissors',choices:['scissors','brush','glue'],hint:'Schau auf den Tisch. Die Schere hat zwei rote Griffe.',focus:[.4,.54,.29,.25]},
 {id:'speisesaal',title:'Speisesaal',image:'05-speisesaal.png',question:'Was steht neben dem weißen Teller?',answer:'cup',choices:['cup','spoon','watering'],hint:'Schau neben den Teller. Aus der roten Tasse kannst du trinken.',focus:[.58,.38,.2,.29]},
 {id:'aussen',title:'Außengelände',image:'06-aussengelaende.png',question:'Was steht neben dem Sandkasten?',answer:'tricycle',choices:['tricycle','swing','watering'],hint:'Schau neben den Sandkasten. Auf dem blauen Dreirad kann MuPi fahren.',focus:[.58,.43,.29,.42]},
 {id:'abholung',title:'Abholung',image:'07-abholung.png',question:'Wer kommt zur Kita, um MuPi abzuholen?',answer:'parents',choices:['parents','cat','teddy'],hint:'Schau durch das offene Tor. Mama und Papa kommen auf MuPi zu.',focus:[.48,.13,.35,.48]}
 ];
 const searches=[
  [
    {
      "answer": "slippers",
      "question": "Tippe im Bild auf die roten Hausschuhe.",
      "focus": [
        0.43,
        0.68,
        0.19,
        0.17
      ],
      "hint": "Unter der Bank."
    },
    {
      "answer": "boots",
      "question": "Tippe im Bild auf die blauen Gummistiefel.",
      "focus": [
        0.84,
        0.6,
        0.14,
        0.21
      ],
      "hint": "Rechts neben der Bank."
    },
    {
      "answer": "hat",
      "question": "Tippe im Bild auf den gelben Hut.",
      "focus": [
        0.65,
        0.24,
        0.13,
        0.23
      ],
      "hint": "An der Garderobe hängt ein gelber Hut."
    },
    {
      "answer": "coat-blue",
      "question": "Tippe im Bild auf die blaue Jacke.",
      "focus": [
        0.325,
        0.255,
        0.12,
        0.28
      ],
      "hint": "Sie hängt links an der Garderobe."
    },
    {
      "answer": "coat-pink",
      "question": "Tippe im Bild auf die rosa Jacke.",
      "focus": [
        0.445,
        0.255,
        0.11,
        0.29
      ],
      "hint": "Sie hängt zwischen der blauen und der grünen Jacke."
    },
    {
      "answer": "coat-green",
      "question": "Tippe im Bild auf die grüne Jacke.",
      "focus": [
        0.55,
        0.25,
        0.09,
        0.28
      ],
      "hint": "Sie hängt neben dem gelben Hut."
    }
  ],
  [
    {
      "answer": "bear-red",
      "question": "Tippe im Bild auf den roten Teddy.",
      "focus": [
        0.4,
        0.25,
        0.3,
        0.59
      ],
      "hint": "Auf dem grünen Teppich."
    },
    {
      "answer": "kitchen",
      "question": "Tippe im Bild auf die Spielküche.",
      "focus": [
        0.64,
        0.13,
        0.22,
        0.43
      ],
      "hint": "Rechts hinter dem Teddy stehen Herd und Spüle."
    },
    {
      "answer": "window",
      "question": "Tippe im Bild auf das Fenster.",
      "focus": [
        0.0,
        0.0,
        0.29,
        0.4
      ],
      "hint": "Links kommt die Sonne durch das Fenster."
    },
    {
      "answer": "blocks",
      "question": "Tippe im Bild auf die bunten Bauklötze.",
      "focus": [
        0.335,
        0.17,
        0.18,
        0.13
      ],
      "hint": "Oben im Regal hinter dem Teddy."
    },
    {
      "answer": "play-table",
      "question": "Tippe im Bild auf den gelben Tisch.",
      "focus": [
        0.81,
        0.39,
        0.18,
        0.19
      ],
      "hint": "Rechts neben der Spielküche."
    },
    {
      "answer": "shelf-plant",
      "question": "Tippe im Bild auf die Pflanze auf dem Regal.",
      "focus": [
        0.28,
        0,
        0.22,
        0.16
      ],
      "hint": "Ganz oben auf dem kleinen Regal."
    }
  ],
  [
    {
      "answer": "ball",
      "question": "Tippe im Bild auf den bunten Ball.",
      "focus": [
        0.46,
        0.58,
        0.17,
        0.27
      ],
      "hint": "Unter der Turnbank."
    },
    {
      "answer": "hoop",
      "question": "Tippe im Bild auf den Reifen.",
      "focus": [
        0.74,
        0.12,
        0.16,
        0.3
      ],
      "hint": "Rechts an der Wand."
    },
    {
      "answer": "rope",
      "question": "Tippe im Bild auf das Seil.",
      "focus": [
        0.91,
        0.12,
        0.08,
        0.42
      ],
      "hint": "Ganz rechts neben dem Reifen."
    },
    {
      "answer": "gym-bench",
      "question": "Tippe im Bild auf die Turnbank.",
      "focus": [
        0.25,
        0.51,
        0.62,
        0.34
      ],
      "hint": "Sie steht vor der Sprossenwand."
    },
    {
      "answer": "wall-bars",
      "question": "Tippe im Bild auf die Sprossenwand.",
      "focus": [
        0.27,
        0.05,
        0.46,
        0.49
      ],
      "hint": "Die hölzernen Kletterstangen sind hinten an der Wand."
    },
    {
      "answer": "gym-plant",
      "question": "Tippe im Bild auf die Pflanze am Fenster.",
      "focus": [
        0.13,
        0.21,
        0.1,
        0.16
      ],
      "hint": "Links auf der Fensterbank."
    }
  ],
  [
    {
      "answer": "scissors",
      "question": "Tippe im Bild auf die Schere.",
      "focus": [
        0.41,
        0.57,
        0.27,
        0.21
      ],
      "hint": "Vorne auf dem Basteltisch."
    },
    {
      "answer": "brush",
      "question": "Tippe im Bild auf den Pinsel.",
      "focus": [
        0.58,
        0.48,
        0.18,
        0.08
      ],
      "hint": "Auf dem Tisch neben dem Kleber."
    },
    {
      "answer": "glue",
      "question": "Tippe im Bild auf den Kleber.",
      "focus": [
        0.52,
        0.33,
        0.06,
        0.2
      ],
      "hint": "Die gelbe Klebestange steht auf dem Tisch."
    },
    {
      "answer": "rainbow",
      "question": "Tippe im Bild auf das Regenbogenbild.",
      "focus": [
        0.69,
        0.07,
        0.1,
        0.16
      ],
      "hint": "Es hängt rechts neben dem Fenster."
    },
    {
      "answer": "paper-flower",
      "question": "Tippe im Bild auf die rosa Papierblume.",
      "focus": [
        0.68,
        0.63,
        0.11,
        0.12
      ],
      "hint": "Sie liegt vorne rechts auf dem Basteltisch."
    },
    {
      "answer": "green-chair",
      "question": "Tippe im Bild auf den grünen Stuhl.",
      "focus": [
        0.67,
        0.36,
        0.15,
        0.15
      ],
      "hint": "Er steht hinter dem Tisch."
    }
  ],
  [
    {
      "answer": "cup",
      "question": "Tippe im Bild auf die rote Tasse.",
      "focus": [
        0.59,
        0.38,
        0.17,
        0.27
      ],
      "hint": "Neben dem weißen Teller."
    },
    {
      "answer": "plate",
      "question": "Tippe im Bild auf den weißen Teller.",
      "focus": [
        0.35,
        0.46,
        0.25,
        0.2
      ],
      "hint": "Vorne auf dem großen Tisch."
    },
    {
      "answer": "fruit",
      "question": "Tippe im Bild auf die Obstschale.",
      "focus": [
        0.79,
        0.21,
        0.12,
        0.15
      ],
      "hint": "Hinten auf dem kleinen Tisch."
    },
    {
      "answer": "dining-chair",
      "question": "Tippe im Bild auf den Stuhl rechts am Tisch.",
      "focus": [
        0.74,
        0.39,
        0.17,
        0.48
      ],
      "hint": "Seine Lehne ist türkis, seine Beine sind gelb."
    },
    {
      "answer": "dining-books",
      "question": "Tippe im Bild auf die bunten Bücher.",
      "focus": [
        0.23,
        0.32,
        0.125,
        0.11
      ],
      "hint": "Links im Regal hinter MuPi."
    },
    {
      "answer": "curtain",
      "question": "Tippe im Bild auf den rechten gelben Vorhang.",
      "focus": [
        0.88,
        0,
        0.09,
        0.36
      ],
      "hint": "Er hängt rechts neben dem großen Fenster."
    }
  ],
  [
    {
      "answer": "tricycle",
      "question": "Tippe im Bild auf das blaue Dreirad.",
      "focus": [
        0.58,
        0.45,
        0.27,
        0.38
      ],
      "hint": "Neben dem Sandkasten."
    },
    {
      "answer": "swing",
      "question": "Tippe im Bild auf die Schaukel.",
      "focus": [
        0.7,
        0.22,
        0.19,
        0.22
      ],
      "hint": "Hinten im Garten."
    },
    {
      "answer": "watering",
      "question": "Tippe im Bild auf die grüne Gießkanne.",
      "focus": [
        0.87,
        0.52,
        0.12,
        0.17
      ],
      "hint": "Ganz rechts bei den Blumen."
    },
    {
      "answer": "bucket",
      "question": "Tippe im Bild auf den blauen Eimer.",
      "focus": [
        0.49,
        0.55,
        0.07,
        0.13
      ],
      "hint": "Im Sandkasten neben der Sandburg."
    },
    {
      "answer": "shovel",
      "question": "Tippe im Bild auf die rote Schaufel.",
      "focus": [
        0.3,
        0.51,
        0.065,
        0.17
      ],
      "hint": "Links im Sandkasten."
    },
    {
      "answer": "sandcastle",
      "question": "Tippe im Bild auf die Sandburg.",
      "focus": [
        0.4,
        0.52,
        0.1,
        0.14
      ],
      "hint": "Mitten im Sandkasten steht sie mit einer roten Fahne."
    }
  ],
  [
    {
      "answer": "parents",
      "question": "Tippe im Bild auf Mama oder Papa.",
      "focus": [
        0.49,
        0.14,
        0.32,
        0.46
      ],
      "hint": "Sie kommen durch das offene Tor."
    },
    {
      "answer": "cat",
      "question": "Tippe im Bild auf die Katze.",
      "focus": [
        0.02,
        0.62,
        0.1,
        0.22
      ],
      "hint": "Links neben MuPi sitzt sie im Gras."
    },
    {
      "answer": "teddy",
      "question": "Tippe im Bild auf den Teddy.",
      "focus": [
        0.01,
        0.31,
        0.08,
        0.14
      ],
      "hint": "Er wartet links im Kita-Fenster."
    },
    {
      "answer": "sun",
      "question": "Tippe im Bild auf die Sonne.",
      "focus": [
        0.64,
        0.01,
        0.08,
        0.13
      ],
      "hint": "Oben am blauen Himmel."
    },
    {
      "answer": "yellow-tulip",
      "question": "Tippe im Bild auf die gelbe Tulpe.",
      "focus": [
        0.87,
        0.73,
        0.07,
        0.17
      ],
      "hint": "Vorne rechts neben den rosa Tulpen."
    },
    {
      "answer": "window-books",
      "question": "Tippe im Bild auf die Bücher im Fenster.",
      "focus": [
        0.105,
        0.34,
        0.06,
        0.105
      ],
      "hint": "Im Kita-Fenster neben dem Teddy."
    }
  ]
];
 function config(v={}){return {voice:typeof v?.voice==='boolean'?v.voice:true,remember:typeof v?.remember==='boolean'?v.remember:true,labels:typeof v?.labels==='boolean'?v.labels:false,findInPicture:typeof v?.findInPicture==='boolean'?v.findInPicture:false};}
 function normalize(v){if(!v||v.version!==1)return {version:1,index:0,completed:0,finished:false};const completed=Number.isInteger(v.completed)&&v.completed>=0&&v.completed<=rooms.length?v.completed:0;const index=Number.isInteger(v.index)&&v.index>=0&&v.index<rooms.length?Math.min(v.index,completed):Math.min(completed,rooms.length-1);return {version:1,index,completed,finished:completed===rooms.length&&v.finished===true};}
 function shuffle(values,rng){const out=[...values];for(let i=out.length-1;i>0;i--){const value=rng(),j=Math.floor(Math.max(0,Math.min(.999999999,Number.isFinite(value)?value:0))*(i+1));[out[i],out[j]]=[out[j],out[i]]}return out;}
 function create(saved,rng=Math.random,previous=[],pools=searches){let state=normalize(saved);const search=pools.map((pool,i)=>{const storedId=saved?.version===1&&saved?.searchIds?.[i],stored=typeof storedId==='string'?pool.findIndex(r=>r.answer===storedId):saved?.version===1&&saved?.search?.[i];if(Number.isInteger(stored)&&stored>=0&&stored<pool.length)return stored;let options=pool.map((_,j)=>j).filter(j=>j!==previous[i]);if(!options.length)options=[0];const value=rng();return options[Math.floor(Math.max(0,Math.min(.999999999,Number.isFinite(value)?value:0))*options.length)];});const orders=rooms.map(r=>shuffle(r.choices,rng));return {snapshot(){return {...state,solved:state.completed>state.index,choices:[...orders[state.index]]};},room:()=>rooms[state.index],searchRoom:()=>({...rooms[state.index],...pools[state.index][search[state.index]]}),answerPicture(id){if(state.finished||state.completed>state.index||id!==pools[state.index][search[state.index]].answer)return false;state.completed=Math.max(state.completed,state.index+1);return true;},answer(id){if(state.finished||state.completed>state.index||!rooms[state.index].choices.includes(id))return false;if(id!==rooms[state.index].answer)return false;state.completed=Math.max(state.completed,state.index+1);return true;},next(){if(state.finished||state.completed<=state.index)return false;if(state.index===rooms.length-1)state.finished=true;else state.index++;return true;},previous(){if(state.finished){state.finished=false;return true}if(state.index===0)return false;state.index--;return true;},save:()=>({...state,search:[...search],searchIds:search.map((n,i)=>pools[i][n].answer)})};}
 function hit(room,x,y){if(!room||!Number.isFinite(x)||!Number.isFinite(y))return false;const [left,top,width,height]=room.focus;return x>=left&&x<=left+width&&y>=top&&y<=top+height;}
 function objects(value={}){
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Ungültige Objektmarkierungen.');
  const result={};for(const key of Object.keys(value))if(!rooms.some(r=>r.id===key))throw Error('Unbekannter Raum.');
  for(const room of rooms){if(!Object.hasOwn(value,room.id))continue;const list=value[room.id];if(!Array.isArray(list)||list.length<1||list.length>24)throw Error(room.title+': Bitte 1 bis 24 Objekte behalten.');const ids=new Set();result[room.id]=list.map(o=>{
   if(!o||typeof o!=='object'||typeof o.id!=='string'||!/^[a-zA-Z0-9_-]{1,60}$/.test(o.id)||ids.has(o.id))throw Error(room.title+': Ungültige Objektkennung.');ids.add(o.id);
   const text=(key,max,required=false)=>{const v=o[key]??'';if(typeof v!=='string'||v.length>max||(required&&!v.trim()))throw Error(room.title+': Name oder Text fehlt bzw. ist zu lang.');return v.trim();};
   const f=o.focus;if(!Array.isArray(f)||f.length!==4||!f.every(Number.isFinite)||f[0]<0||f[1]<0||f[2]<.005||f[3]<.005||f[0]+f[2]>1.000001||f[1]+f[3]>1.000001)throw Error(room.title+': Bitte für jedes Objekt einen Bereich im Bild markieren.');
   return {id:o.id,name:text('name',60,true),question:text('question',180),hint:text('hint',180),focus:f.map(n=>Math.round(n*100000)/100000),enabled:o.enabled!==false};
  });if(!result[room.id].some(o=>o.enabled))throw Error(room.title+': Mindestens ein Objekt muss eingeschaltet bleiben.');}
  if(JSON.stringify(result).length>55000)throw Error('Zu viele Texte. Bitte die Beschreibungen kürzen.');return result;
 }
 function objectPools(value){const configured=objects(value||{});return rooms.map((r,i)=>configured[r.id]?configured[r.id].filter(o=>o.enabled).map(o=>({answer:o.id,name:o.name,question:o.question||'Finde im Bild: '+o.name+'.',hint:o.hint||'Schau genau hin. Das gesuchte Objekt ist im Bild.',focus:[...o.focus]})):searches[i]);}
 const api={rooms,searches,config,normalize,create,hit,objects,objectPools};if(typeof module!=='undefined')module.exports=api;if(typeof window!=='undefined')window.EscapeModel=api;
})();
