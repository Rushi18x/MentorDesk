"use client";
import {useEffect,useState} from "react";
import {Auth,Session,request} from "../lib/api";
import AuthScreen from "../components/AuthScreen";
import Dashboard from "../components/Dashboard";
import dynamic from "next/dynamic";
const Room=dynamic(()=>import("../components/Room"),{ssr:false,loading:()=> <div className="loading-screen"><span className="spinner"/> Opening workspace…</div>});
export default function Home(){
 const[auth,setAuth]=useState<Auth|null>(null);const[ready,setReady]=useState(false);const[room,setRoom]=useState<Session|null>(null);const[invite,setInvite]=useState<string|null>(null);
 useEffect(()=>{
  const query=new URLSearchParams(window.location.search);setInvite(query.get("join"));
  const saved=sessionStorage.getItem("mentordesk.auth");
  if(saved){try{const a=JSON.parse(saved) as Auth;request<Auth["user"]>("/auth/me",a.token).then(user=>setAuth({...a,user})).catch(()=>sessionStorage.removeItem("mentordesk.auth")).finally(()=>setReady(true));return;}catch{sessionStorage.removeItem("mentordesk.auth");}}
  setReady(true);
 },[]);
 function signedIn(a:Auth){sessionStorage.setItem("mentordesk.auth",JSON.stringify(a));setAuth(a);}
 function signOut(){sessionStorage.removeItem("mentordesk.auth");setRoom(null);setAuth(null);}
 function clearInvite(){setInvite(null);window.history.replaceState({}, "", window.location.pathname);}
 if(!ready)return <div className="loading-screen"><span className="spinner"/> Loading MentorDesk…</div>;
 if(!auth)return <AuthScreen onAuth={signedIn} invite={invite}/>;
 if(room)return <Room key={room.id} auth={auth} initial={room} onExit={()=>setRoom(null)}/>;
 return <Dashboard auth={auth} onSignOut={signOut} onRoom={setRoom} invite={invite} clearInvite={clearInvite}/>;
}
