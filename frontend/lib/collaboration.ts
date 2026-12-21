"use client";
import {useEffect,useRef,useState,useCallback} from "react";
import {Client,type IStompSocket} from "@stomp/stompjs";
import SockJS from "sockjs-client";
import * as Y from "yjs";
import {Awareness,applyAwarenessUpdate,encodeAwarenessUpdate,removeAwarenessStates} from "y-protocols/awareness";
import {API,WS,Auth,Session,History,Message,request,sessionStatus} from "./api";

export const encode=(bytes:Uint8Array)=>{let text="";for(let i=0;i<bytes.length;i+=8192)text+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(text);};
export const decode=(value:string)=>Uint8Array.from(atob(value),x=>x.charCodeAt(0));
export type Signal={description?:RTCSessionDescriptionInit;candidate?:RTCIceCandidateInit;hangup?:boolean};
export interface Peer {id:string;name:string;role:string;color:string}
export function useCollaboration(auth:Auth,initial:Session){
 const[session,setSession]=useState(initial);const[messages,setMessages]=useState<Message[]>([]);const[connected,setConnected]=useState(false);const[hydrated,setHydrated]=useState(false);const[problem,setProblem]=useState("");const[peers,setPeers]=useState<Peer[]>([]);const[editorState,setEditorState]=useState<{doc:Y.Doc;awareness:Awareness}|null>(null);
 const clientRef=useRef<Client|null>(null);const current=useRef(initial);const signalHandler=useRef<(s:Signal,senderId:string)=>void>(()=>{});const token=auth.token;
 const publish=useCallback((action:string,payload:unknown)=>{
   const client=clientRef.current;if(!client?.connected)return false;
   try{client.publish({destination:"/app/room/"+initial.id+"/"+action,body:JSON.stringify(payload)});return true;}catch{return false;}
 },[initial.id]);
 const mergeMessages=(incoming:Message[])=>setMessages(old=>Array.from(new Map([...old,...incoming].map(m=>[m.id,m])).values()).sort((a,b)=>a.id-b.id));
 useEffect(()=>{
  const doc=new Y.Doc();const awareness=new Awareness(doc);const clientId=crypto.randomUUID();let disposed=false;let reconnects=0;let syncInProgress=false;let fallback=false;let syncTimer:ReturnType<typeof setTimeout>|null=null;
  const local={id:auth.user.id,name:auth.user.name,role:auth.user.role,color:auth.user.role==="MENTOR"?"#e8ad6c":"#83d9cc"};
  const isWritable=()=>["LIVE","WAITING"].includes(sessionStatus(current.current));
  const updateSession=(s:Session)=>{current.current=s;setSession(s);};
  const sync=async()=>{
   if(syncInProgress||disposed)return;syncInProgress=true;
   try{
    const history=await request<History>("/sessions/"+initial.id+"/history",token);
    if(disposed)return;
    updateSession(history.session);mergeMessages(history.messages);
    history.updates.forEach(data=>{try{Y.applyUpdate(doc,decode(data),"remote");}catch{/* ignore malformed third-party updates */}});
    if(reconnects>1&&isWritable()&&doc.getText("monaco").length>0)publish("code",{data:encode(Y.encodeStateAsUpdate(doc))});
    setHydrated(true);
    if(isWritable()){awareness.setLocalStateField("user",local);publish("awareness",{data:encode(encodeAwarenessUpdate(awareness,[doc.clientID]))});}
   }catch(e){if(!disposed)setProblem((e as Error).message);}
   finally{syncInProgress=false;}
  };
  const docListener=(update:Uint8Array,origin:unknown)=>{if(origin!=="remote"&&isWritable())publish("code",{data:encode(update)});};
  doc.on("update",docListener);
  const awarenessListener=({added,updated,removed}:{added:number[];updated:number[];removed:number[]},origin:unknown)=>{
    if(disposed)return;
    const unique=new Map<string,Peer>();
    for(const [id,state] of awareness.getStates())if(id!==doc.clientID&&state.user&&state.user.id!==auth.user.id)unique.set(state.user.id,state.user);
    setPeers([...unique.values()]);
    if(!isWritable())return;
    if(origin!=="remote"){const ids=[...added,...updated,...removed];if(ids.length)publish("awareness",{data:encode(encodeAwarenessUpdate(awareness,ids))});}
    else if(added.length&&awareness.getLocalState())publish("awareness",{data:encode(encodeAwarenessUpdate(awareness,[doc.clientID]))});
  };
  awareness.on("update",awarenessListener);
  setEditorState({doc,awareness});setHydrated(false);setConnected(false);
  const client=new Client({
   brokerURL:WS,connectHeaders:{Authorization:"Bearer "+token},reconnectDelay:1800,connectionTimeout:5000,heartbeatIncoming:0,heartbeatOutgoing:10000,
   onConnect:()=>{
    if(disposed)return;reconnects++;setConnected(true);setProblem("");
    client.subscribe("/user/queue/errors",msg=>{try{setProblem(JSON.parse(msg.body).message);}catch{setProblem("Room action could not be completed.");}});
    client.subscribe("/topic/session/"+initial.id,msg=>{
     if(disposed)return;
     try{
      const {type,payload}=JSON.parse(msg.body);
      if(type==="sync"&&payload.clientId===clientId){if(syncTimer)clearTimeout(syncTimer);void sync();}
      else if(type==="code")Y.applyUpdate(doc,decode(payload.data),"remote");
      else if(type==="chat")mergeMessages([payload]);
      else if(type==="session")updateSession(payload);
      else if(type==="awareness"&&payload.senderId!==auth.user.id)applyAwarenessUpdate(awareness,decode(payload.data),"remote");
      else if(type==="signal"&&payload.senderId!==auth.user.id)signalHandler.current(payload.signal,payload.senderId);
     }catch(e){console.warn("Ignored invalid room event",e);}
    });
    publish("sync",{clientId});syncTimer=setTimeout(()=>void sync(),1200);
   },
   onStompError:frame=>{setProblem(frame.headers.message||"Room connection denied. Sign in again or check the session.");},
   onWebSocketClose:()=>{
    if(disposed)return;setConnected(false);setHydrated(false);
    removeAwarenessStates(awareness,[...awareness.getStates().keys()].filter(id=>id!==doc.clientID),"remote");
    if(!fallback&&reconnects===0){fallback=true;client.brokerURL=undefined;client.webSocketFactory=()=>new SockJS(API+"/ws-sockjs") as unknown as IStompSocket;}
   }
  });
  clientRef.current=client;client.activate();
  // Read-only history should still be visible if the realtime connection is unavailable.
  void request<History>("/sessions/"+initial.id+"/history",token).then(h=>{if(!disposed){updateSession(h.session);mergeMessages(h.messages);h.updates.forEach(u=>{try{Y.applyUpdate(doc,decode(u),"remote");}catch{}});}}).catch(e=>{if(!disposed)setProblem(e.message);});
  const refresh=setInterval(()=>{if(isWritable()&&!awareness.getLocalState()?.user){awareness.setLocalStateField("user",local);}void request<Session>("/sessions/"+initial.id,token).then(s=>{if(!disposed)updateSession(s);}).catch(()=>{});},15000);
  return()=>{
   clearInterval(refresh);if(syncTimer)clearTimeout(syncTimer);
   awareness.setLocalState(null);disposed=true;doc.off("update",docListener);awareness.off("update",awarenessListener);
   void client.deactivate();if(clientRef.current===client)clientRef.current=null;
   awareness.destroy();doc.destroy();
  };
 },[initial.id,token,auth.user.id,auth.user.name,auth.user.role,publish]);
 return {session,setSession:(s:Session)=>{current.current=s;setSession(s);},messages,connected,hydrated,problem,setProblem,peers,editorState,publish,signalHandler};
}
