export async function onRequestPost({request,env}){
 const headers={"content-type":"application/json","cache-control":"no-store"};
 try{
  if(!env.PAYSTACK_SECRET_KEY||!env.SUPABASE_URL||!env.SUPABASE_SERVICE_ROLE_KEY)return new Response("Not configured",{status:503});
  const raw=await request.text(),signature=request.headers.get("x-paystack-signature")||"";
  const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(env.PAYSTACK_SECRET_KEY),{name:"HMAC",hash:"SHA-512"},false,["sign"]);
  const digest=await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(raw));
  const expected=[...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,"0")).join("");
  if(!signature||signature.length!==expected.length||![...signature].every((c,i)=>c===expected[i]))return new Response("Invalid signature",{status:401});
  const event=JSON.parse(raw);if(event.event!=="charge.success")return new Response("Ignored",{status:200});
  const d=event.data,ref=String(d.reference||"");
  if(!/^mindora_[a-f0-9]{32}$/.test(ref))return new Response("Invalid reference",{status:400});
  const base=env.SUPABASE_URL,keyValue=env.SUPABASE_SERVICE_ROLE_KEY;
  const q=await fetch(base+"/rest/v1/orders?reference=eq."+encodeURIComponent(ref)+"&select=id,amount_minor,currency,status",{headers:{apikey:keyValue,authorization:"Bearer "+keyValue}});
  const rows=await q.json(),order=rows?.[0];if(!order)return new Response("Unknown order",{status:404});
  if(d.status!=="success"||Number(d.amount)!==Number(order.amount_minor)||d.currency!==order.currency)return new Response("Payment mismatch",{status:409});
  if(order.status!=="paid"){const u=await fetch(base+"/rest/v1/orders?reference=eq."+encodeURIComponent(ref),{method:"PATCH",headers:{apikey:keyValue,authorization:"Bearer "+keyValue,"content-type":"application/json",prefer:"return=minimal"},body:JSON.stringify({status:"paid",paid_at:new Date().toISOString(),paystack_transaction_id:String(d.id)})});if(!u.ok)return new Response("Update failed",{status:502})}
  return new Response("OK",{status:200});
 }catch{return new Response("Webhook error",{status:500})}
}