const SUPABASE_URL="https://txfzylywpdrcpashiwae.supabase.co";
const KEY="sb_publishable_YqEkc-SyynhhH3GttVqq6Q_Uf9PeuVr";
const ROW="kissa-suzu-reservations";
async function readRow(){const r=await fetch(`${SUPABASE_URL}/rest/v1/app_state?id=eq.${ROW}&select=data`,{headers:{apikey:KEY,Authorization:`Bearer ${KEY}`}});const j=await r.json();return (j&&j[0]&&j[0].data)||{reservations:[],bean_customers:{}};}
async function writeRow(data){const r=await fetch(`${SUPABASE_URL}/rest/v1/app_state?on_conflict=id`,{method:"POST",headers:{apikey:KEY,Authorization:`Bearer ${KEY}`,"Content-Type":"application/json",Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify({id:ROW,data,updated_at:new Date().toISOString()})});return r.ok;}
module.exports=async(req,res)=>{
 if(req.method!=="POST"){res.status(405).json({error:"method"});return;}
 const b=req.body||{};
 const name=String(b.name||"").trim(), phone=String(b.phone||"").trim(), type=String(b.type||"").trim(), item=String(b.item||"").trim();
 if(!name||!phone||!type||!item){res.status(400).json({error:"必須項目が不足しています"});return;}
 const data=await readRow(); data.reservations=data.reservations||[]; data.bean_customers=data.bean_customers||{};
 const code="SZ"+Date.now().toString(36).toUpperCase().slice(-6);
 const rec={code,created_at:new Date().toISOString(),name,phone,type,item,qty:Number(b.qty||1),pickup:String(b.pickup||""),option:String(b.option||""),note:String(b.note||"").slice(0,300),status:"受付"};
 data.reservations.push(rec);
 if(type==="豆"){
   const k=phone.replace(/\D/g,"")||name;
   const c=data.bean_customers[k]||{name,phone,purchases:[]};
   c.name=name;c.phone=phone;c.purchases.push({date:rec.created_at,item,qty:rec.qty,option:rec.option,code});
   c.total_orders=c.purchases.length; c.last_order=rec.created_at;
   data.bean_customers[k]=c; rec.bean_orders=c.total_orders;
 }
 const ok=await writeRow(data);
 if(!ok){res.status(500).json({error:"保存できませんでした"});return;}
 res.status(200).json({ok:true,code,bean_orders:rec.bean_orders||null});
};
