"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Search, ShoppingBag, X, Minus, Plus, MessageCircle, Sparkles } from "lucide-react";

type Product = { id:number; name:string; category:string; price:number; oldPrice?:number; image:string; description:string; offer?:string };
type CartLine = { product:Product; quantity:number };

const products:Product[] = [
 {id:1,name:"Golden Aura Ring",category:"Rings",price:1850,oldPrice:2300,image:"https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=900&q=85",description:"A delicate statement ring with a timeless golden finish.",offer:"20% OFF"},
 {id:2,name:"Pearl Drop Earrings",category:"Earrings",price:1450,image:"https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=900&q=85",description:"Elegant pearl-inspired drops for everyday and occasion wear."},
 {id:3,name:"Classic Charm Bracelet",category:"Bracelets",price:2200,oldPrice:2600,image:"https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=900&q=85",description:"A refined bracelet designed to complement every look.",offer:"SPECIAL PRICE"},
 {id:4,name:"Glow Essentials Set",category:"Cosmetics",price:3250,image:"https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=900&q=85",description:"A curated beauty set for your daily glow."},
 {id:5,name:"Minimal Gold Hoops",category:"Earrings",price:1250,image:"https://images.unsplash.com/photo-1630019852942-f89202989a59?auto=format&fit=crop&w=900&q=85",description:"Lightweight hoops with a clean, modern silhouette."},
 {id:6,name:"Rose Gold Stack Ring",category:"Rings",price:1650,image:"https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=900&q=85",description:"A subtle stackable ring with a warm rose-gold tone."},
 {id:7,name:"Everyday Shine Bracelet",category:"Bracelets",price:1950,image:"https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&w=900&q=85",description:"An easy-to-style bracelet for a polished finish."},
 {id:8,name:"Velvet Matte Lip Color",category:"Cosmetics",price:980,oldPrice:1200,image:"https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=900&q=85",description:"A rich, comfortable matte finish.",offer:"SALE"}
];

const money=(n:number)=>"Rs. "+n.toLocaleString("en-LK");
const whatsapp="94757561740";
const categories=["All Items","Rings","Earrings","Bracelets","Cosmetics"];

export default function Home(){
 const [category,setCategory]=useState("All Items");
 const [search,setSearch]=useState("");
 const [cart,setCart]=useState<CartLine[]>([]);
 const [cartOpen,setCartOpen]=useState(false);
 const [delivery,setDelivery]=useState(350);
 const [freeDelivery,setFreeDelivery]=useState(false);
 const [notice,setNotice]=useState("");
 const filtered=useMemo(()=>products.filter(p=>(category==="All Items"||p.category===category)&&p.name.toLowerCase().includes(search.toLowerCase())),[category,search]);
 const count=cart.reduce((n,l)=>n+l.quantity,0);
 const subtotal=cart.reduce((n,l)=>n+l.product.price*l.quantity,0);
 const add=(product:Product)=>{setCart(old=>{const found=old.find(l=>l.product.id===product.id);return found?old.map(l=>l.product.id===product.id?{...l,quantity:l.quantity+1}:l):[...old,{product,quantity:1}]});setNotice(product.name+" added to your bag");setTimeout(()=>setNotice(""),2200)};
 const change=(id:number,delta:number)=>setCart(old=>old.map(l=>l.product.id===id?{...l,quantity:l.quantity+delta}:l).filter(l=>l.quantity>0));
 const order=()=>{const lines=cart.map(l=>`• ${l.product.name} | Qty: ${l.quantity} | ${money(l.product.price*l.quantity)}\nImage: ${l.product.image}`).join("\n\n");const ship=freeDelivery?0:delivery;const message=`Hello ABC STORES! I would like to place an order:\n\n${lines}\n\nSubtotal: ${money(subtotal)}\nDelivery: ${ship===0?"FREE":money(ship)}\nTotal: ${money(subtotal+ship)}\n\nPlease confirm availability and delivery details.`;window.open("https://wa.me/"+whatsapp+"?text="+encodeURIComponent(message),"_blank");};
 return <main>
  <div className="announcement">A little beauty, a lot of confidence · Discover the latest collection</div>
  <header className="header"><div className="container header-inner">
   <a href="#" style={{textDecoration:"none",color:"inherit"}}><div className="brand">ABC STORES<small>BEAUTY · STYLE · ACCESSORIES</small></div></a>
   <nav className="nav"><a href="#shop">Shop All</a><a href="#categories">Categories</a><a href="#offers">Offers</a><a href="#about">About</a></nav>
   <button className="icon-btn" onClick={()=>setCartOpen(true)} aria-label="Open shopping bag"><ShoppingBag size={16} style={{verticalAlign:"middle",marginRight:7}}/>Bag ({count})</button>
  </div></header>
  <section className="container" style={{paddingTop:20}}>
   <div className="hero"><div className="hero-copy"><span className="eyebrow">The new season edit</span><h1>Find your<br/>everyday glow.</h1><p>Thoughtful little details. Beautiful accessories. Everyday beauty essentials selected to make your style feel like you.</p><a className="primary-btn" href="#shop">Explore collection <ArrowRight size={14}/></a></div><div className="hero-image" role="img" aria-label="Beauty and accessories collection"/></div>
  </section>
  <section className="section" id="categories"><div className="container"><div className="section-head"><div><span className="eyebrow">Curated for you</span><h2>Shop by category</h2></div><p className="muted">Find the pieces that make your day.</p></div>
   <div className="categories">{categories.map((c,i)=><button key={c} className={"category "+(category===c?"active":"")} onClick={()=>{setCategory(c);document.getElementById("shop")?.scrollIntoView({behavior:"smooth"})}}><span>{c}</span><span>{i===0?"Explore everything":"Discover collection"} ↗</span></button>)}</div>
  </div></section>
  <section className="section" id="shop" style={{paddingTop:15}}><div className="container">
   <div className="section-head"><div><span className="eyebrow">The ABC edit</span><h2>{category==="All Items"?"All the lovely things":category}</h2><p className="muted">{filtered.length} pieces to discover</p></div><div className="toolbar"><div style={{position:"relative"}}><Search size={16} style={{position:"absolute",left:13,top:14,color:"#958a81"}}/><input className="search" style={{paddingLeft:38}} placeholder="Search products..." value={search} onChange={e=>setSearch(e.target.value)}/></div></div></div>
   <div className="product-grid">{filtered.map(p=><article className="product-card" key={p.id}><div className="product-photo"><img src={p.image} alt={p.name}/>{p.offer&&<span className="tag">{p.offer}</span>}</div><div className="product-info"><h3>{p.name}</h3><div className="muted" style={{fontSize:11,marginBottom:8}}>{p.category}</div><div className="price">{money(p.price)}{p.oldPrice&&<span className="old-price">{money(p.oldPrice)}</span>}</div><p className="muted" style={{fontSize:11,minHeight:34}}>{p.description}</p><button className="add-btn" onClick={()=>add(p)}>Add to bag <Plus size={12} style={{verticalAlign:"middle"}}/></button></div></article>)}</div>
   {filtered.length===0&&<p className="muted" style={{padding:40,textAlign:"center"}}>No products found. Try another search or category.</p>}
  </div></section>
  <section className="container" id="offers"><div className="promo"><div><span className="eyebrow">A little something special</span><h2>Good things are on offer.</h2><p className="muted">Explore selected pieces and limited-time prices in our latest collection.</p></div><a className="primary-btn" href="#shop">Shop offers <Sparkles size={14}/></a></div></section>
  <section className="section" id="about"><div className="container" style={{textAlign:"center",maxWidth:680}}><span className="eyebrow">Welcome to ABC STORES</span><h2 style={{marginBottom:15}}>Your style, your choice.</h2><p className="muted">From little finishing touches to everyday beauty favourites, ABC STORES brings together a considered collection made for expressing your own style. Choose your favourites and send your order to us directly on WhatsApp.</p></div></section>
  <footer className="footer"><div className="container footer-inner"><div><div className="brand">ABC STORES</div><p>BEAUTY · STYLE · ACCESSORIES</p></div><div><strong style={{fontSize:12,letterSpacing:".1em"}}>ORDER WITH US</strong><p>WhatsApp: +94 75 756 1740<br/>Sri Lanka · Prices in LKR</p></div><div><p>© {new Date().getFullYear()} ABC STORES. All rights reserved.</p></div></div></footer>
  {notice&&<div style={{position:"fixed",bottom:20,left:"50%",transform:"translateX(-50%)",background:"#302723",color:"#fff",padding:"13px 20px",zIndex:70,fontSize:12}}>{notice}</div>}
  {cartOpen&&<><div className="overlay" onClick={()=>setCartOpen(false)}/><aside className="cart-panel"><div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><div><span className="eyebrow">Your selection</span><h2 style={{fontFamily:"Georgia,serif",fontWeight:400,margin:"8px 0"}}>Shopping bag ({count})</h2></div><button className="icon-btn" onClick={()=>setCartOpen(false)}><X size={17}/></button></div>
   <div style={{flex:1,overflowY:"auto"}}>{cart.length===0?<p className="muted" style={{paddingTop:25}}>Your bag is waiting for something lovely.</p>:cart.map(l=><div className="cart-row" key={l.product.id}><div style={{flex:1}}><strong>{l.product.name}</strong><div className="muted" style={{marginTop:5}}>{money(l.product.price)} each</div><div className="quantity" style={{marginTop:10}}><button onClick={()=>change(l.product.id,-1)}><Minus size={12}/></button><span>{l.quantity}</span><button onClick={()=>change(l.product.id,1)}><Plus size={12}/></button></div></div><strong>{money(l.product.price*l.quantity)}</strong></div>)}</div>
   <div style={{borderTop:"1px solid #eee",paddingTop:17}}><div style={{display:"flex",justifyContent:"space-between",fontSize:13,marginBottom:10}}><span>Subtotal</span><strong>{money(subtotal)}</strong></div><div style={{display:"flex",justifyContent:"space-between",fontSize:13,marginBottom:10}}><span>Delivery</span><strong>{freeDelivery?"FREE":money(delivery)}</strong></div><div style={{display:"flex",justifyContent:"space-between",fontSize:15,marginBottom:18}}><strong>Total</strong><strong>{money(subtotal+(freeDelivery?0:delivery))}</strong></div><button className="primary-btn" style={{width:"100%"}} disabled={!cart.length} onClick={order}><MessageCircle size={16}/> Order via WhatsApp</button><p className="muted" style={{fontSize:10,textAlign:"center"}}>Your selected items and quantities will be included in the WhatsApp message. Final availability is confirmed by the store.</p></div>
  </aside></>}
 </main>;
}
