"use client";
import {useEffect,useRef,useState} from "react";
import Editor,{loader,OnMount} from "@monaco-editor/react";
import type {editor} from "monaco-editor";
import type * as Y from "yjs";
import type {Awareness} from "y-protocols/awareness";
loader.config({paths:{vs:"/monaco/vs"}});

export default function CodeEditor({doc,awareness,language,readOnly,onChange}:{doc:Y.Doc;awareness:Awareness;language:string;readOnly:boolean;onChange:(code:string)=>void}){
 const [instance,setInstance]=useState<editor.IStandaloneCodeEditor|null>(null);
 const [error,setError]=useState("");
 const latest=useRef(onChange);latest.current=onChange;
 useEffect(()=>{
  const text=doc.getText("monaco");const listener=()=>latest.current(text.toString());text.observe(listener);listener();return()=>text.unobserve(listener);
 },[doc]);
 useEffect(()=>{
  if(!instance)return;
  let disposed=false;let binding:{destroy():void}|null=null;
  const model=instance.getModel();if(!model)return;
  instance.updateOptions({readOnly:true});
  import("y-monaco").then(({MonacoBinding})=>{
   if(disposed)return;
   binding=new MonacoBinding(doc.getText("monaco"),model,new Set([instance]),awareness);
   setBound(true);
  }).catch(e=>setError("Collaborative editor failed to load: "+e.message));
  return()=>{disposed=true;binding?.destroy();setBound(false);};
 },[instance,doc,awareness]);
 const[bound,setBound]=useState(false);
 useEffect(()=>{instance?.updateOptions({readOnly:readOnly||!bound});},[instance,readOnly,bound]);
 const onMount:OnMount=(ed,monaco)=>{
   monaco.editor.defineTheme("mentordesk",{base:"vs-dark",inherit:true,rules:[{token:"comment",foreground:"738581"},{token:"keyword",foreground:"C1A0EF"},{token:"string",foreground:"A6D6AA"},{token:"number",foreground:"E6B77C"}],colors:{"editor.background":"#142120","editor.foreground":"#DDE7E2","editorLineNumber.foreground":"#647874","editorLineNumber.activeForeground":"#BEE1D5","editorCursor.foreground":"#A3DFC9","editor.selectionBackground":"#315B51","editor.lineHighlightBackground":"#1D302D","editorGutter.background":"#142120"}});
   monaco.editor.setTheme("mentordesk");setInstance(ed);
 };
 return <div className="editor-container">{error&&<div className="alert error">{error}</div>}<Editor height="100%" language={language} defaultValue="" theme="vs-dark" onMount={onMount} options={{automaticLayout:true,readOnly:readOnly||!bound,minimap:{enabled:false},fontSize:15,fontFamily:"'SF Mono',Consolas,monospace",fontLigatures:false,lineHeight:25,padding:{top:20,bottom:20},scrollBeyondLastLine:false,wordWrap:"on",tabSize:4,renderLineHighlight:"line",smoothScrolling:true,overviewRulerBorder:false}} loading={<div className="editor-loading"><span className="spinner"/> Loading editor…</div>}/></div>
}
