"use client";
import {useEffect,useRef,useState,useCallback} from "react";
import type {Signal} from "./collaboration";

export default function useCall(send:(signal:Signal)=>boolean,polite:boolean,enabled:boolean){
 const pc=useRef<RTCPeerConnection|null>(null);const local=useRef<MediaStream|null>(null);const display=useRef<MediaStream|null>(null);const candidates=useRef<RTCIceCandidateInit[]>([]);const makingOffer=useRef(false);const ignoreOffer=useRef(false);const pendingOffer=useRef<RTCSessionDescriptionInit|null>(null);const connectionTimeout=useRef<ReturnType<typeof setTimeout>|null>(null);
 const [localStream,setLocalStream]=useState<MediaStream|null>(null);const[remoteStream,setRemoteStream]=useState<MediaStream|null>(null);
 const [status,setStatus]=useState("Not in call");const[error,setError]=useState("");const[muted,setMuted]=useState(false);const[cameraOff,setCameraOff]=useState(false);const[sharing,setSharing]=useState(false);const[incoming,setIncoming]=useState(false);
 const[active,setActive]=useState(false);
 function stopTracks(stream:MediaStream|null){stream?.getTracks().forEach(t=>t.stop());}
 const clean=useCallback(()=>{
   if(connectionTimeout.current)clearTimeout(connectionTimeout.current);connectionTimeout.current=null;pc.current?.close();pc.current=null;stopTracks(local.current);local.current=null;stopTracks(display.current);display.current=null;
   candidates.current=[];pendingOffer.current=null;makingOffer.current=false;ignoreOffer.current=false;
   setLocalStream(null);setRemoteStream(null);setActive(false);setIncoming(false);setSharing(false);setMuted(false);setCameraOff(false);setStatus("Not in call");
 },[]);
 const hangup=useCallback((notify=true)=>{if(notify)send({hangup:true});clean();},[send,clean]);
 useEffect(()=>{if(!enabled)clean();},[enabled,clean]);
 useEffect(()=>()=>{if(connectionTimeout.current)clearTimeout(connectionTimeout.current);pc.current?.close();stopTracks(local.current);stopTracks(display.current);},[]);
 function makePeer(){
   if(pc.current)return pc.current;
   const iceServers:RTCIceServer[]=[{urls:"stun:stun.l.google.com:19302"}];
   if(process.env.NEXT_PUBLIC_TURN_URL)iceServers.push({urls:process.env.NEXT_PUBLIC_TURN_URL,username:process.env.NEXT_PUBLIC_TURN_USERNAME,credential:process.env.NEXT_PUBLIC_TURN_CREDENTIAL});
   const p=new RTCPeerConnection({iceServers});pc.current=p;
   p.onicecandidate=e=>{if(e.candidate)send({candidate:e.candidate.toJSON()});};
   p.ontrack=e=>{if(e.streams[0])setRemoteStream(e.streams[0]);else setRemoteStream(old=>{const stream=new MediaStream(old?.getTracks()||[]);stream.addTrack(e.track);return stream;});};
   p.onconnectionstatechange=()=>{if(p!==pc.current)return;if(p.connectionState==="connected"&&connectionTimeout.current){clearTimeout(connectionTimeout.current);connectionTimeout.current=null;}setStatus(p.connectionState==="connected"?"Connected":p.connectionState==="failed"?"Connection failed":p.connectionState==="disconnected"?"Reconnecting…":"Connecting…");if(p.connectionState==="failed")setError("Peer connection failed. Try again or configure a TURN relay for restrictive networks.");};
   return p;
 }
 function watchConnection(p:RTCPeerConnection){
   if(connectionTimeout.current)clearTimeout(connectionTimeout.current);
   connectionTimeout.current=setTimeout(()=>{if(pc.current===p&&p.connectionState!=="connected"){setStatus("Connection delayed");setError("Could not establish media yet. Check both devices and the network; a TURN relay may be required. You can hang up and retry.");}},25000);
 }
 async function media(p:RTCPeerConnection){
   if(local.current)return;
   if(!navigator.mediaDevices?.getUserMedia)throw new Error("Camera and microphone require localhost or HTTPS.");
   const stream=await navigator.mediaDevices.getUserMedia({video:true,audio:true});
   if(pc.current!==p){stopTracks(stream);throw new Error("Call was closed.");}
   local.current=stream;setLocalStream(stream);
   stream.getTracks().forEach(t=>p.addTrack(t,stream));
 }
 async function flush(p:RTCPeerConnection){
   for(const c of candidates.current.splice(0)){try{await p.addIceCandidate(c);}catch(e){if(!ignoreOffer.current)console.warn(e);}}
 }
 async function start(){
   if(!enabled||active)return;setError("");setStatus("Requesting camera…");setActive(true);
   try{const p=makePeer();await media(p);makingOffer.current=true;await p.setLocalDescription(await p.createOffer());send({description:p.localDescription!.toJSON()});setStatus("Calling…");}
   catch(e){clean();setError((e as Error).message);}finally{makingOffer.current=false;}
 }
 async function accept(){
   const offer=pendingOffer.current;if(!offer||!enabled)return;
   setIncoming(false);setActive(true);setError("");setStatus("Connecting…");
   try{const p=makePeer();await p.setRemoteDescription(offer);await flush(p);await media(p);await p.setLocalDescription(await p.createAnswer());send({description:p.localDescription!.toJSON()});pendingOffer.current=null;watchConnection(p);}
   catch(e){send({hangup:true});clean();setError((e as Error).message);}
 }
 async function receive(signal:Signal){
   if(!enabled)return;
   try{
    if(signal.hangup){clean();return;}
    if(signal.description){
     const desc=signal.description;
     if(desc.type==="offer"&&!pc.current){pendingOffer.current=desc;setIncoming(true);setStatus("Incoming call");return;}
     const p=pc.current;if(!p)return;
     const collision=desc.type==="offer"&&(makingOffer.current||p.signalingState!=="stable");
     ignoreOffer.current=!polite&&collision;if(ignoreOffer.current)return;
     await p.setRemoteDescription(desc);await flush(p);setStatus("Connecting…");watchConnection(p);
     if(desc.type==="offer"){await media(p);await p.setLocalDescription(await p.createAnswer());send({description:p.localDescription!.toJSON()});}
    }else if(signal.candidate){
     if(ignoreOffer.current)return;
     const p=pc.current;
     if(p?.remoteDescription)await p.addIceCandidate(signal.candidate);else candidates.current.push(signal.candidate);
    }
   }catch(e){setError("Call signaling failed: "+(e as Error).message);}
 }
 function toggleMute(){const track=local.current?.getAudioTracks()[0];if(track){track.enabled=!track.enabled;setMuted(!track.enabled);}}
 function toggleCamera(){const track=local.current?.getVideoTracks()[0];if(track){track.enabled=!track.enabled;setCameraOff(!track.enabled);}}
 async function stopShare(){
   const p=pc.current;const camera=local.current?.getVideoTracks()[0];const sender=p?.getSenders().find(s=>s.track?.kind==="video");if(sender&&camera)await sender.replaceTrack(camera);
   stopTracks(display.current);display.current=null;setLocalStream(local.current);setSharing(false);
 }
 async function share(){
   if(sharing){await stopShare();return;}
   try{
    const p=pc.current;if(!p)throw new Error("Start a call first.");
    const sender=p.getSenders().find(s=>s.track?.kind==="video");if(!sender)throw new Error("No video track is available.");
    const stream=await navigator.mediaDevices.getDisplayMedia({video:true});display.current=stream;
    const track=stream.getVideoTracks()[0];if(!track)throw new Error("No screen selected.");
    await sender.replaceTrack(track);setLocalStream(stream);setSharing(true);track.onended=()=>void stopShare();
   }catch(e){stopTracks(display.current);display.current=null;setError((e as Error).message);}
 }
 return {localStream,remoteStream,status,error,active,incoming,muted,cameraOff,sharing,start,accept,hangup,toggleMute,toggleCamera,share,receive,setError};
}
