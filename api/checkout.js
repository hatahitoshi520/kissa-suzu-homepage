const PRICES={"bean-blend":{name:"焼き立てブレンド 100g",amount:800},"bean-ice":{name:"アイスブレンド 100g",amount:1000},
"plate-ticket":{name:"プレートチケット",amount:500},"ticket500":{name:"500円チケット",amount:500}};
module.exports=async(req,res)=>{
 if(req.method!=="POST"){res.status(405).json({error:"method"});return;}
 const key=process.env.STRIPE_SECRET_KEY;
 if(!key){res.status(503).json({error:"ネット決済は準備中です。予約フォームからお取り置きください。"});return;}
 const items=(req.body&&req.body.items)||[];
 const params=new URLSearchParams({mode:"payment",
  success_url:"https://kissa-suzu.vercel.app/reserve.html?paid=1",
  cancel_url:"https://kissa-suzu.vercel.app/shop.html"});
 let i=0,total=0;
 for(const it of items){const p=PRICES[it.id];const q=Math.max(1,Math.min(50,Number(it.qty||1)));
  if(!p)continue;total+=p.amount*q;
  params.set(`line_items[${i}][price_data][currency]`,"jpy");
  params.set(`line_items[${i}][price_data][product_data][name]`,p.name);
  params.set(`line_items[${i}][price_data][unit_amount]`,String(p.amount));
  params.set(`line_items[${i}][quantity]`,String(q));i++;}
 if(!i||!total){res.status(400).json({error:"商品を選んでください"});return;}
 const r=await fetch("https://api.stripe.com/v1/checkout/sessions",{method:"POST",
  headers:{Authorization:`Bearer ${key}`,"Content-Type":"application/x-www-form-urlencoded"},body:params});
 const j=await r.json();
 if(!r.ok){res.status(500).json({error:"決済ページを作れませんでした"});return;}
 res.status(200).json({url:j.url});
};
