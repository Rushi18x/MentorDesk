"use client";
import {useState} from "react";
import {ArrowRight, Code2, Users, Video, MessageSquare, Eye, EyeOff, CheckCircle2, LoaderCircle} from "lucide-react";
import {Auth,Role,request,emailDemo} from "../lib/api";
import {Brand,Feature} from "./Brand";

export default function AuthScreen({onAuth,invite}:{onAuth:(auth:Auth)=>void;invite:string|null}){
 const [mode,setMode]=useState<"login"|"register">("login");
 const [role,setRole]=useState<Role>(invite?"STUDENT":"MENTOR");
 const [name,setName]=useState("");const[email,setEmail]=useState("");const[password,setPassword]=useState("");const[show,setShow]=useState(false);const[busy,setBusy]=useState(false);const[error,setError]=useState("");
 async function submit(e:React.FormEvent){e.preventDefault();await authenticate(email,password,mode);}
 async function authenticate(e:string,p:string,m:"login"|"register"){
   setBusy(true);setError("");
   try{onAuth(await request<Auth>("/auth/"+m,undefined,m==="register"?{name,email:e,password:p,role}:{email:e,password:p}));}
   catch(err){setError((err as Error).message);}finally{setBusy(false);}
 }
 function demo(r:Role){setMode("login");setEmail(emailDemo[r]);setPassword("DemoPass123!");void authenticate(emailDemo[r],"DemoPass123!","login");}
 return <main className="auth-shell">
  <section className="auth-left">
   <Brand/>
   <div className="auth-content">
    <div className="eyebrow"><span className="dot"/> YOUR MENTORSHIP WORKSPACE</div>
    <h1>{mode==="login"?"Welcome back.":"Start learning together."}</h1>
    <p className="muted auth-intro">{invite?"Sign in or create a student account to claim your session invitation.":"Sign in to coordinate your sessions and build something together."}</p>
    <div className="auth-tabs"><button className={mode==="login"?"active":""} onClick={()=>{setMode("login");setError("");}}>Sign in</button><button className={mode==="register"?"active":""} onClick={()=>{setMode("register");setError("");}}>Create account</button></div>
    <form onSubmit={submit} className="auth-form">
     {mode==="register"&&<><label>Full name<input required maxLength={80} value={name} onChange={e=>setName(e.target.value)} placeholder="Alex Morgan"/></label><label>I am a</label><div className="role-picker">{(["MENTOR","STUDENT"] as Role[]).map(r=><button type="button" key={r} onClick={()=>setRole(r)} className={role===r?"selected":""}><Users size={18}/>{r==="MENTOR"?"Mentor":"Student"}{role===r&&<CheckCircle2 size={17}/>}</button>)}</div></>}
     <label>Email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email"/></label>
     <label>Password<div className="password-wrap"><input type={show?"text":"password"} required minLength={mode==="register"?8:1} maxLength={72} autoComplete={mode==="login"?"current-password":"new-password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password"/><button type="button" aria-label={show?"Hide password":"Show password"} onClick={()=>setShow(!show)}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></div>{mode==="register"&&<small className="muted">At least 8 characters.</small>}</label>
     {error&&<div className="alert error">{error}</div>}
     <button disabled={busy} className="button primary auth-submit">{busy?<LoaderCircle className="spin" size={18}/>:mode==="login"?"Sign in":"Create account"} {!busy&&<ArrowRight size={18}/>}</button>
    </form>
    <div className="demo-zone"><p>Explore with a demo account</p><div><button onClick={()=>demo("MENTOR")} disabled={busy}><Users size={16}/> Mentor demo</button><button onClick={()=>demo("STUDENT")} disabled={busy}><Users size={16}/> Student demo</button></div></div>
   </div>
   <footer>© {new Date().getFullYear()} MentorDesk <span>Private by design.</span></footer>
  </section>
  <section className="auth-right">
   <div className="auth-art">
    <div className="art-top"><div className="art-dots"><i/><i/><i/></div><span><span className="dot"/> Live workspace</span></div>
    <div className="art-inner"><div className="code-preview"><div className="code-preview-title"><Code2 size={15}/> Main.java <span>JAVA</span></div><pre><span>1  </span><b>public class</b> Main {"{"}{"\n"}<span>2  </span>  <b>public static void</b> main() {"{"}{"\n"}<span>3  </span>    String lesson = <em>"Learn by doing"</em>;{"\n"}<span>4  </span>    System.out.println(lesson);{"\n"}<span>5  </span>  {"}"}{"\n"}<span>6  </span>{"}"}<i className="art-cursor">Sam</i></pre><div className="code-preview-foot"> <span className="dot"/> Changes saved</div></div><div className="preview-people"><div><span className="avatar art-avatar">AM</span><strong>Alex</strong><small>Mentor</small></div><div><span className="avatar art-avatar second">SP</span><strong>Sam</strong><small>Student</small></div></div></div>
   </div>
   <div className="auth-pitch"><h2>Good code starts with<br/>a good conversation.</h2><p>Meet, share ideas and solve problems in one focused space.</p><div className="features"><Feature icon={Code2} title="Code in sync" description="Work in the same editor in real time."/><Feature icon={Video} title="Talk face to face" description="Connect with a private video call."/><Feature icon={MessageSquare} title="Keep the context" description="Share notes and code snippets." /></div></div>
  </section>
 </main>
}
