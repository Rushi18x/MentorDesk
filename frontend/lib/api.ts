export type Role = "MENTOR" | "STUDENT";
export interface User {id:string;name:string;email:string;role:Role}
export interface Auth {token:string;user:User}
export interface Session {id:string;title:string;mentorId:string;mentorName:string;studentId:string|null;studentName:string|null;startsAt:string;endsAt:string;endedAt:string|null;status:"WAITING"|"LIVE"|"SCHEDULED"|"ENDED";language:string}
export interface Message {id:number;sessionId:string;senderId:string;senderName:string;kind:"text"|"code"|"system";body:string;sentAt:string}
export interface History {session:Session;messages:Message[];updates:string[]}
export const API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080").replace(/\/$/,"");
export const WS = API.replace(/^http/,"ws")+"/ws";
export async function request<T>(path:string,token?:string,body?:unknown):Promise<T>{
  let resp:Response;
  try{
    resp=await fetch(API+"/api"+path,{method:body===undefined?"GET":"POST",headers:{"Content-Type":"application/json",...(token?{Authorization:"Bearer "+token}:{})},body:body===undefined?undefined:JSON.stringify(body),cache:"no-store"});
  } catch {throw new Error("Cannot reach the server. Check that the Spring Boot backend is running.");}
  if(!resp.ok){const data=await resp.json().catch(()=>({}));throw new Error(data.message||data.detail||(resp.status===401?"Please sign in again.":resp.status===403?"You do not have access to this session.":"Request failed ("+resp.status+")."));}
  return resp.json();
}
export const emailDemo = {MENTOR:"mentor@mentordesk.demo",STUDENT:"student@mentordesk.demo"};
export function initials(name:string){return name.trim().split(/\s+/).slice(0,2).map(n=>n[0]?.toUpperCase()).join("");}
export function formatDate(value:string){return new Intl.DateTimeFormat("en-IN",{weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}).format(new Date(value));}
export function formatTime(value:string){return new Intl.DateTimeFormat("en-IN",{hour:"numeric",minute:"2-digit"}).format(new Date(value));}
export function sessionStatus(s:Session):Session["status"]{
 if(s.endedAt||Date.now()>=Date.parse(s.endsAt))return "ENDED";
 if(Date.now()<Date.parse(s.startsAt))return "SCHEDULED";
 return s.studentId?"LIVE":"WAITING";
}
