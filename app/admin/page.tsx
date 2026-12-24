"use client";

import { useState } from "react";
import { LockKeyhole, LayoutDashboard, Package, Tags, Truck, Bell, Settings, LogOut } from "lucide-react";

const sections = [
  {label:"Overview",icon:LayoutDashboard},
  {label:"Products",icon:Package},
  {label:"Categories",icon:Tags},
  {label:"Offers & promotions",icon:Bell},
  {label:"Delivery settings",icon:Truck},
  {label:"Store settings",icon:Settings}
];

export default function AdminPage(){
 const [email,setEmail]=useState("");
 const [password,setPassword]=useState("");
 const [section,setSection]=useState("Overview");
 const [signedIn,setSignedIn]=useState(false);
 const [message,setMessage]=useState("Connect Supabase to activate secure admin sign-in and live product management.");
 return <main className="admin-wrap"><div className="container">
  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:28}}><a href="/" className="brand" style={{textDecoration:"none",color:"#211e1b"}}>ABC STORES</a><a href="/" className="muted">← View storefront</a></div>
  {!signedIn?<div className="admin-card" style={{maxWidth:440,margin:"60px auto",padding:35}}>
   <div style={{width:48,height:48,background:"#eee7df",display:"grid",placeItems:"center",marginBottom:22}}><LockKeyhole size={20}/></div>
   <span className="eyebrow">Store management</span><h1 style={{fontFamily:"Georgia,serif",fontWeight:400,fontSize:34,margin:"9px 0"}}>Admin sign in</h1>
   <p className="muted">Sign in with your authorized ABC STORES administrator account.</p>
   <form onSubmit={e=>{e.preventDefault();setMessage("Supabase authentication is not connected yet. Add your project URL and publishable key to enable secure sign-in.");}}>
    <label className="muted">Email address<input className="form-field" type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="admin@example.com"/></label>
    <label className="muted" style={{display:"block",marginTop:16}}>Password<input className="form-field" type="password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Your password"/></label>
    <button className="primary-btn" style={{width:"100%",marginTop:22}}>Sign in securely</button>
   </form>
   <p className="muted" style={{fontSize:11,marginTop:18}}>{message}</p>
  </div>:<div style={{display:"grid",gridTemplateColumns:"230px 1fr",gap:20}}>
   <aside className="admin-card"><span className="eyebrow">Workspace</span><h2 style={{fontFamily:"Georgia,serif",fontWeight:400}}>ABC Admin</h2>{sections.map(s=><button key={s.label} onClick={()=>setSection(s.label)} className="add-btn" style={{textAlign:"left",background:section===s.label?"#302723":"transparent",color:section===s.label?"white":"#302723"}}><s.icon size={14} style={{verticalAlign:"middle",marginRight:8}}/>{s.label}</button>)}<button className="add-btn" onClick={()=>setSignedIn(false)}><LogOut size={14} style={{verticalAlign:"middle",marginRight:8}}/>Sign out</button></aside>
   <section className="admin-card"><span className="eyebrow">ABC STORES / ADMIN</span><h1 style={{fontFamily:"Georgia,serif",fontWeight:400,fontSize:34}}>{section}</h1><p className="muted">Connect the Supabase project to manage live catalogue data, prices, stock, offers and delivery settings.</p></section>
  </div>}
 </div></main>;
}
