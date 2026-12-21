/**
 * Run with a fresh local backend (DEMO_SEED=true) on port 8080.
 * Exercises real REST and STOMP connections; no browser required.
 */
import assert from 'node:assert/strict';
import {Client} from '@stomp/stompjs';
import * as Y from 'yjs';

const base=process.env.TEST_API_URL||'http://localhost:8080';
async function api(path,token,body,status=200){
 const r=await fetch(base+'/api'+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)});
 const data=await r.json().catch(()=>null);
 assert.equal(r.status,status,JSON.stringify(data));
 return data;
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function waitFor(fn,description){
 for(let i=0;i<100;i++){const result=fn();if(result)return result;await sleep(100);}
 throw new Error('Timeout waiting for '+description);
}
const clients=[];
function connect(token,id){
 const received=[];
 return new Promise((resolve,reject)=>{
  const client=new Client({
   brokerURL:base.replace(/^http/,'ws')+'/ws',
   connectHeaders:{Authorization:'Bearer '+token},
   reconnectDelay:0,connectionTimeout:6000,heartbeatIncoming:0,heartbeatOutgoing:0,
   onConnect(){
    client.subscribe('/topic/session/'+id,m=>received.push(JSON.parse(m.body)));
    const send=(type,payload)=>client.publish({destination:'/app/room/'+id+'/'+type,body:JSON.stringify(payload)});
    send('sync',{clientId:token.slice(-8)});
    resolve({client,received,send});
   },
   onStompError:f=>reject(new Error(f.headers.message)),
   onWebSocketError:reject
  });
  clients.push(client);client.activate();
 });
}
try{
 await api('/health');
 await api('/sessions',undefined,undefined,401);
 const mentor=await api('/auth/login',undefined,{email:'mentor@mentordesk.demo',password:'DemoPass123!'});
 const student=await api('/auth/login',undefined,{email:'student@mentordesk.demo',password:'DemoPass123!'});
 const outsider=await api('/auth/register',undefined,{name:'Test outsider',email:'outsider-'+Date.now()+'@example.test',password:'TestPass123!',role:'STUDENT'},201);
 const input={title:'Integration test',startsAt:new Date().toISOString(),durationMinutes:45};
 await api('/sessions/create',student.token,input,403);
 const session=await api('/sessions/create',mentor.token,input,201);
 const id=session.id;
 await api('/sessions/'+id,outsider.token,undefined,403);
 await api('/sessions/join',student.token,{sessionId:id});
 await api('/sessions/join',outsider.token,{sessionId:id},403);
 await api('/sessions/end',student.token,{sessionId:id},403);
 console.log('PASS: JWT login; authenticated REST; mentor-only create/end; one student per private room.');
 const a=await connect(mentor.token,id);const b=await connect(student.token,id);
 await waitFor(()=>a.received.some(e=>e.type==='sync'),'mentor subscription');
 await waitFor(()=>b.received.some(e=>e.type==='sync'),'student subscription');
 const docA=new Y.Doc(),docB=new Y.Doc();
 docA.getText('monaco').insert(0,'// mentor\n');
 docB.getText('monaco').insert(0,'// student\n');
 const au=Buffer.from(Y.encodeStateAsUpdate(docA)).toString('base64');
 const bu=Buffer.from(Y.encodeStateAsUpdate(docB)).toString('base64');
 a.send('code',{data:au});b.send('code',{data:bu});
 const aRemote=await waitFor(()=>a.received.find(e=>e.type==='code'&&e.payload.data===bu),'mentor receives student code');
 const bRemote=await waitFor(()=>b.received.find(e=>e.type==='code'&&e.payload.data===au),'student receives mentor code');
 Y.applyUpdate(docA,Buffer.from(aRemote.payload.data,'base64'));Y.applyUpdate(docB,Buffer.from(bRemote.payload.data,'base64'));
 assert.equal(docA.getText('monaco').toString(),docB.getText('monaco').toString());
 console.log('PASS: actual two-client STOMP transport and concurrent Yjs edit convergence.');
 b.send('chat',{body:'Hello mentor',kind:'text'});
 await waitFor(()=>a.received.some(e=>e.type==='chat'&&e.payload.body==='Hello mentor'),'chat received');
 a.send('chat',{body:'int answer = 42;',kind:'code'});
 await waitFor(()=>b.received.some(e=>e.type==='chat'&&e.payload.kind==='code'),'code snippet received');
 a.send('language',{language:'python'});
 await waitFor(()=>b.received.some(e=>e.type==='session'&&e.payload.language==='python'),'language sync');
 a.send('signal',{description:{type:'offer',sdp:'test-sdp'}});
 await waitFor(()=>b.received.some(e=>e.type==='signal'&&e.payload.signal.description?.sdp==='test-sdp'),'WebRTC signaling relay');
 console.log('PASS: persisted chat & code snippets, language sync, WebRTC signaling relay.');
 const history=await api('/sessions/'+id+'/history',mentor.token);
 const restored=new Y.Doc();for(const encoded of history.updates)Y.applyUpdate(restored,Buffer.from(encoded,'base64'));
 assert.equal(restored.getText('monaco').toString(),docA.getText('monaco').toString());
 assert.ok(history.messages.some(m=>m.body==='Hello mentor'));
 const end=await api('/sessions/end',mentor.token,{sessionId:id});
 assert.equal(end.status,'ENDED');
 await waitFor(()=>b.received.some(e=>e.type==='session'&&e.payload.status==='ENDED'),'student notified of end');
 console.log('PASS: persisted CRDT replay, persisted chat, and end-session notification.');
 const attack=await connect(outsider.token,id);
 await sleep(1000);
 assert.ok(!attack.client.connected||attack.received.length===0);
 console.log('PASS: unauthorized WebSocket room subscription cannot receive session events.');
}finally{
 for(const client of clients)await client.deactivate({force:true});
}
