import { Braces, ArrowUpRight } from "lucide-react";
export function Brand(){return <div className="brand"><div className="brand-symbol"><Braces size={22} strokeWidth={2.6}/><i/></div><span>mentor<span className="brand-accent">desk</span><small>.</small></span></div>}
export function Feature({icon:Icon,title,description}:{icon:React.ComponentType<{size?:number}>;title:string;description:string}){return <div className="feature"><span className="feature-icon"><Icon size={20}/></span><div><strong>{title}</strong><p>{description}</p></div></div>}
