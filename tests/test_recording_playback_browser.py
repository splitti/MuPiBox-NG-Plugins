"""Exercise recorded reminder authoring and alarm playback in the shipped UI."""
import test_wochenplan_browser as t
BASE=t.MOCK
t.MOCK+=r"""
let recordingRequest=null,recordingFinish=null,previewReleased=0;
window.MuPiBoxAdminSDK.audio={
 listInputDevices:async()=>({box:[{id:'mic',label:'USB Mikrofon'}],browser:[],secureContext:false}),
 startRecording:options=>{recordingRequest=options;return new Promise(r=>recordingFinish=r)},
 getRecordingStatus:async()=>({state:'recording',durationMs:1200}),
 stopRecording:async()=>{files.set(recordingRequest.path,new Blob(['voice'],{type:'audio/ogg'}));recordingFinish({path:recordingRequest.path,revision:'voice1',size:5})},
 cancelRecording:async()=>recordingFinish?.({cancelled:true}),
 playRecording:async path=>{assert(files.has(path),'missing recorded file');return {player:{pause(){}},release(){previewReleased++}}}
};
"""
t.ADMIN=r"""
(async()=>{try{
 await wait(()=>!el('add').disabled);el('message-scan').click();await wait(()=>!el('message-start').disabled);el('message-start').click();await wait(()=>recordingRequest);
 assert(el('save').disabled&&el('filter').disabled,'recording did not lock target and settings');assert(recordingRequest.source==='box'&&recordingRequest.expectedRevision==='','recording scope/revision missing');assert(/^aufnahmen\/nachricht-[a-f0-9]+\.ogg$/.test(recordingRequest.path),'recording path invalid');
 el('message-stop').click();await wait(()=>!el('message-hear').disabled);assert(el('message-adopt').disabled,'adopt before preview');el('message-hear').click();await wait(()=>!el('message-adopt').disabled);el('message-adopt').click();assert(previewReleased===1,'preview leaked');assert(!el('save').disabled,'assignment not dirty');el('save').click();await wait(()=>el('message').textContent.startsWith('Gespeichert.'));
 assert(adminValue.magnets.find(m=>m.id==='kita').recording===recordingRequest.path,'recording assignment lost');assert(!el('message-remove').disabled,'remove assignment missing');el('message-remove').click();el('save').click();await wait(()=>el('message').textContent.startsWith('Gespeichert.'));assert(!adminValue.magnets.find(m=>m.id==='kita').recording,'assignment not removed');assert(files.has(recordingRequest.path),'unassign deleted audio unexpectedly');
 parent.postMessage('PASS','*');
}catch(e){parent.postMessage('FAIL '+e.stack,'*')}})();
"""
def alarms():
 t.MOCK=BASE+r"""
configValue.magnets=[{id:'arzt',name:'Arzttermin',category:'termine',recording:'aufnahmen/papa.ogg'}];
const first=data.days.flat()[0];data.days.find(d=>d.length).push({...first,id:'alarm-two'});
let messages=[],messageStops=0;
window.MuPiBoxSDK.recording={play:async path=>{let finish;messages.push(path);return {ended:new Promise(r=>finish=r),stop:async()=>{messageStops++;finish('stopped')}}}};
"""
 t.ALARMS=r"""
(async()=>{try{
 await wait(()=>!el('content').inert&&coreTimers.length===2);alarmNow=Math.max(...coreTimers.map(r=>Date.parse(r.dueAt)))+1000;for(const row of coreTimers)row.delivered=true;fireTimer({slot:1});
 await wait(()=>el('alarm-dialog').open&&messages.length===1&&alarmState.handled.length===2);assert(messages[0]==='aufnahmen/papa.ogg','wrong message path');assert(alarmNotes===0,'extra beep with message');fireTimer({slot:1});await sleep(100);assert(messages.length===1,'duplicate playback');
 el('alarm-ok').click();await wait(()=>messages.length===2&&el('alarm-dialog').open);assert(messageStops===1,'previous message not stopped');el('alarm-audio-stop').click();await wait(()=>messageStops===2);el('alarm-ok').click();await sleep(100);assert(messages.length===2&&alarmNotes===0,'unexpected replay');assert(!el('alarm-dialog').open,'queue not cleared');parent.postMessage('PASS','*');
}catch(e){parent.postMessage('FAIL '+e.stack,'*')}})();
"""
 t.run('alarms',800,480)
if __name__=='__main__':
 t.run('admin-recording',1000,800)
 alarms()

