export async function onRequestPost({request,env}) {
  const headers={"content-type":"application/json","cache-control":"no-store"};
  try {
    if(!env.PAYSTACK_SECRET_KEY||!env.SUPABASE_URL||!env.SUPABASE_SERVICE_ROLE_KEY) return new Response(JSON.stringify({error:"Checkout is not configured."}),{status:503,headers});
    const body=await request.json(); const productId=String(body.productId||""); const currency=String(body.currency||"NGN").toUpperCase();
    if(!productId||!["NGN","USD"].includes(currency)) return new Response(JSON.stringify({error:"Invalid checkout request."}),{status:400,headers});
    const productRes=await fetch(env.SUPABASE_URL+"/rest/v1/products?id=eq."+encodeURIComponent(productId)+"&published=eq.true&select=id,title,price,currency,price_usd",{headers:{apikey:env.SUPABASE_SERVICE_ROLE_KEY,authorization:"Bearer "+env.SUPABASE_SERVICE_ROLE_KEY}});
    const products=await productRes.json();const p=products?.[0];if(!p)return new Response(JSON.stringify({error:"Product unavailable."}),{status:404,headers});
    const amount=Math.round(Number(currency==="USD"?(p.price_usd??0):p.price)*100);if(!Number.isSafeInteger(amount)||amount<=0)return new Response(JSON.stringify({error:"This currency is not priced for this product."}),{status:400,headers});
    const origin=new URL(request.url).origin;const reference="mindora_"+crypto.randomUUID().replaceAll("-","");
    const init=await fetch("https://api.paystack.co/transaction/initialize",{method:"POST",headers:{authorization:"Bearer "+env.PAYSTACK_SECRET_KEY,"content-type":"application/json"},body:JSON.stringify({email:String(body.email||""),amount,currency,reference,callback_url:origin+"/payment-return.html",metadata:{product_id:p.id,product_title:p.title}})});
    const result=await init.json();if(!init.ok||!result.status) return new Response(JSON.stringify({error:result.message||"Payment could not be initialized."}),{status:502,headers});
    const order=await fetch(env.SUPABASE_URL+"/rest/v1/orders",{method:"POST",headers:{apikey:env.SUPABASE_SERVICE_ROLE_KEY,authorization:"Bearer "+env.SUPABASE_SERVICE_ROLE_KEY,"content-type":"application/json",prefer:"return=minimal"},body:JSON.stringify({reference,status:"pending",email:String(body.email||""),currency,amount:amount/100,amount_minor:amount,product_id:p.id})});
    if(!order.ok)return new Response(JSON.stringify({error:"Could not record order."}),{status:502,headers});
    return new Response(JSON.stringify({authorization_url:result.data.authorization_url,reference}),{headers});
  } catch {return new Response(JSON.stringify({error:"Unexpected checkout error."}),{status:500,headers});}
}