export async function onRequestPost({request,env}) {
 const headers={"content-type":"application/json","cache-control":"no-store"};
 try{
  if(!env.PAYSTACK_SECRET_KEY||!env.SUPABASE_URL||!env.SUPABASE_SERVICE_ROLE_KEY)return new Response(JSON.stringify({error:"Payment verification is not configured."}),{status:503,headers});
  const {reference}=await request.json();if(!reference||!/^mindora_[a-f0-9]{32}$/.test(reference))return new Response(JSON.stringify({error:"Invalid payment reference."}),{status:400,headers});
  const key=env.SUPABASE_SERVICE_ROLE_KEY,base=env.SUPABASE_URL;
  const verify=await fetch("https://api.paystack.co/transaction/verify/"+encodeURIComponent(reference),{headers:{authorization:"Bearer "+env.PAYSTACK_SECRET_KEY}});
  const v=await verify.json();if(!verify.ok||!v.status||v.data?.status!=="success")return new Response(JSON.stringify({error:"Payment has not been confirmed."}),{status:402,headers});
  const q=await fetch(base+"/rest/v1/orders?reference=eq."+encodeURIComponent(reference)+"&select=id,product_id,amount_minor,currency,status",{headers:{apikey:key,authorization:"Bearer "+key}});
  const orders=await q.json(),o=orders?.[0];if(!o)return new Response(JSON.stringify({error:"Order not found."}),{status:404,headers});
  if(Number(v.data.amount)!==Number(o.amount_minor)||v.data.currency!==o.currency)return new Response(JSON.stringify({error:"Payment amount or currency mismatch."}),{status:409,headers});
  if(o.status!=="paid"){const upd=await fetch(base+"/rest/v1/orders?reference=eq."+encodeURIComponent(reference),{method:"PATCH",headers:{apikey:key,authorization:"Bearer "+key,"content-type":"application/json",prefer:"return=minimal"},body:JSON.stringify({status:"paid",paid_at:new Date().toISOString(),paystack_transaction_id:String(v.data.id)})});if(!upd.ok)return new Response(JSON.stringify({error:"Could not confirm order."}),{status:502,headers})}
  const pr=await fetch(base+"/rest/v1/products?id=eq."+encodeURIComponent(o.product_id)+"&select=file_path",{headers:{apikey:key,authorization:"Bearer "+key}});const product=(await pr.json())?.[0];
  if(!product?.file_path)return new Response(JSON.stringify({paid:true,message:"Payment confirmed. Digital file is being prepared."}),{headers});
  const signed=await fetch(base+"/storage/v1/object/sign/product-files/"+product.file_path,{method:"POST",headers:{apikey:key,authorization:"Bearer "+key,"content-type":"application/json"},body:JSON.stringify({expiresIn:600})});
  const data=await signed.json();if(!signed.ok)return new Response(JSON.stringify({paid:true,message:"Payment confirmed. Download link could not be created yet."}),{headers});
  return new Response(JSON.stringify({paid:true,download_url:base+"/storage/v1"+data.signedURL}),{headers});
 }catch{return new Response(JSON.stringify({error:"Unexpected verification error."}),{status:500,headers})}
}