const SUPABASE_URL = window.MINDORA_CONFIG?.supabaseUrl || "";
const SUPABASE_ANON_KEY = window.MINDORA_CONFIG?.supabaseAnonKey || "";
const productGrid = document.querySelector("#product-grid");
const searchInput = document.querySelector("#product-search");
const filterButtons = [...document.querySelectorAll(".filter")];
let products = [];
let activeFilter = "All";

const demoProducts = [
 {id:"sample-1",title:"Starting Monday",category:"Personal growth",description:"A thoughtful guide to fresh starts, better habits and meaningful personal progress.",price:3500,currency:"NGN",cover:"STARTING\nMONDAY",featured:true},
 {id:"sample-2",title:"The Growth Mindset Workbook",category:"Education",description:"Practical reflection prompts and exercises to turn learning into consistent action.",price:4200,currency:"NGN",cover:"GROWTH\nMINDSET"},
 {id:"sample-3",title:"Build Your First Digital Product",category:"Business",description:"A clear starting framework for shaping, packaging and selling a useful digital product.",price:5500,currency:"NGN",cover:"MAKE IT\nDIGITAL"},
 {id:"sample-4",title:"The Power of Better Decisions",category:"Ebooks",description:"Explore simple thinking tools for clearer choices in work and everyday life.",price:3900,currency:"NGN",cover:"BETTER\nDECISIONS"}
];

function money(amount,currency="NGN"){
 try{return new Intl.NumberFormat(currency==="NGN"?"en-NG":"en-US",{style:"currency",currency,maximumFractionDigits:0}).format(amount)}
 catch{return currency+" "+amount}
}
function escapeHtml(value=""){
 return String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
function renderProducts(){
 const term=(searchInput?.value||"").trim().toLowerCase();
 const visible=products.filter(p=>(activeFilter==="All"||p.category===activeFilter)&&(!term||[p.title,p.description,p.category].join(" ").toLowerCase().includes(term)));
 if(!visible.length){productGrid.innerHTML='<div class="empty-state"><p>No matching resources yet. Try another search or category.</p></div>';return}
 productGrid.innerHTML=visible.map((p,index)=>'<article class="product-card"><div class="product-art" style="background:'+["#edf2ff","#f0edff","#fff0e8","#e7f5f0"][index%4]+'"><div class="product-cover" style="background:'+["#174fca","#5440a8","#a94e2e","#18775d"][index%4]+'"><span>MINDORA · '+escapeHtml(p.category.toUpperCase())+'</span><b>'+escapeHtml(p.cover||p.title)+'</b><span>IDEAS THAT MOVE YOU FORWARD</span></div></div><div class="product-info"><span class="product-category">'+escapeHtml(p.category)+'</span><h3>'+escapeHtml(p.title)+'</h3><p>'+escapeHtml(p.description||"A useful resource to support your next step.")+'</p><div class="product-bottom"><span class="product-price">'+money(Number(p.price||0),p.currency||"NGN")+'</span><button class="product-buy" data-product="'+escapeHtml(p.id)+'">Buy now ↗</button></div></div></article>').join("");
 productGrid.querySelectorAll("[data-product]").forEach(button=>button.addEventListener("click",()=>showProduct(button.dataset.product)));
}
async function showProduct(id){
 const p=products.find(item=>String(item.id)===String(id));if(!p)return;
 const email=prompt("Enter your email address to continue to checkout for "+p.title+":");if(!email)return;
 if(!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)){alert("Enter a valid email address.");return}
 try{
  const response=await fetch("/api/checkout",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({productId:p.id,email,currency:p.currency||"NGN"})});
  const data=await response.json();if(!response.ok)throw new Error(data.error||"Checkout is unavailable.");
  location.href=data.authorization_url;
 }catch(error){alert(error.message+"\\nPlease try again later.");}
}
async function loadProducts(){
 if(SUPABASE_URL&&SUPABASE_ANON_KEY){
  try{
   const response=await fetch(SUPABASE_URL+"/rest/v1/products?select=id,title,category,description,price,currency,cover_url,featured&published=eq.true&order=created_at.desc",{headers:{apikey:SUPABASE_ANON_KEY,Authorization:"Bearer "+SUPABASE_ANON_KEY}});
   if(!response.ok)throw new Error("Catalog request failed");
   const rows=await response.json();
   if(Array.isArray(rows)&&rows.length){products=rows.map(p=>({...p,cover:p.cover_url||p.title}));renderProducts();return}
  }catch(error){console.warn("MINDORA catalogue is using preview content until the backend is configured.",error)}
 }
 products=[];
 renderProducts();
}
filterButtons.forEach(button=>button.addEventListener("click",()=>{
 activeFilter=button.dataset.filter;
 filterButtons.forEach(item=>item.classList.toggle("active",item===button));
 renderProducts();
}));
searchInput?.addEventListener("input",renderProducts);
document.querySelector("#year").textContent=new Date().getFullYear();
const menuButton=document.querySelector(".menu-toggle");
menuButton?.addEventListener("click",()=>{
 const nav=document.querySelector(".desktop-nav");
 const open=nav.classList.toggle("open");
 menuButton.setAttribute("aria-expanded",String(open));
});
document.querySelectorAll(".desktop-nav a").forEach(link=>link.addEventListener("click",()=>document.querySelector(".desktop-nav").classList.remove("open")));
document.querySelector("#newsletter-form")?.addEventListener("submit",async event=>{
 event.preventDefault();
 const email=document.querySelector("#newsletter-email").value.trim();
 const message=document.querySelector("#newsletter-message");
 if(!email)return;
 if(SUPABASE_URL&&SUPABASE_ANON_KEY){
  try{
   const response=await fetch(SUPABASE_URL+"/rest/v1/newsletter_subscribers",{method:"POST",headers:{apikey:SUPABASE_ANON_KEY,Authorization:"Bearer "+SUPABASE_ANON_KEY,"Content-Type":"application/json",Prefer:"return=minimal"},body:JSON.stringify({email,source:"website"})});
   if(!response.ok)throw new Error("Subscription failed");
   message.textContent="You're on the list. Watch your inbox for MINDORA updates.";
   event.target.reset();return;
  }catch(error){console.error(error)}
 }
 message.textContent="Thanks for your interest. Newsletter sign-up will activate when the store backend is connected.";
});
const accountForm=document.querySelector("#account-form");
const accountMessage=document.querySelector("#account-message");
const accountSession=document.querySelector("#account-session");
const accountUser=document.querySelector("#account-user");
const accountSignout=document.querySelector("#account-signout");
let authClient=null;
if(window.supabase?.createClient&&SUPABASE_URL&&SUPABASE_ANON_KEY){
 authClient=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
 const showSession=session=>{
  const user=session?.user;
  if(accountForm)accountForm.hidden=!!user;
  if(accountSession)accountSession.hidden=!user;
  if(accountUser)accountUser.textContent=user?"Signed in as "+user.email:"";
 };
 authClient.auth.getSession().then(({data})=>showSession(data.session));
 authClient.auth.onAuthStateChange((_event,session)=>showSession(session));
}
accountForm?.addEventListener("submit",async event=>{
 event.preventDefault();
 const email=document.querySelector("#account-email").value.trim();
 if(!authClient){accountMessage.textContent="Account sign-in is temporarily unavailable. Please try again later.";return}
 accountMessage.textContent="Sending your secure sign-in link…";
 const {error}=await authClient.auth.signInWithOtp({email,options:{emailRedirectTo:window.location.origin}});
 accountMessage.textContent=error?"Unable to send the link: "+error.message:"Check your inbox for your secure MINDORA sign-in link.";
 if(!error)accountForm.reset();
});
accountSignout?.addEventListener("click",async()=>{
 if(!authClient)return;
 const {error}=await authClient.auth.signOut();
 if(error)accountMessage.textContent="Sign-out failed. Please try again.";
});
loadProducts();