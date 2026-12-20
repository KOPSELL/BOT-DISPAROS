const {timingSafeEqual,createHash}=require('node:crypto')
const hash=x=>createHash('sha256').update(x).digest()
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 const {PANEL_PASSWORD:p,N8N_URL:url,N8N_TOKEN:key}=process.env
 const fail=(status,info)=>res.status(status).json({error:true,info})
 if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json'))return fail(405,'Requisição inválida.')
 if(!p||p.length<16||!url?.startsWith('https://')||!key||key.length<24)return fail(503,'Configure as variáveis da Vercel.')
 if(!timingSafeEqual(hash(req.headers.authorization||''),hash('Bearer '+p)))return fail(401,'Senha incorreta.')
 async function panel(body){
 const response=await fetch(url,{method:'POST',headers:{'content-type':'application/json','x-panel-token':key},body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(12000)})
 if(!response.ok)throw Error()
 const data=await response.json()
 if(typeof data.test!=='boolean')throw Error()
 return data
 }
 try{
 const action=req.body?.action
 if(!["pair","connection","logout","status","simulate","start","pause","resume","cancel"].includes(action))return fail(400,"Comando inválido.")
 const wa=require("../lib/whatsapp")
 if(["pair","connection","logout"].includes(action))return res.json(await wa(action,panel))
 if(["start","resume"].includes(action)){
 const state=await wa(action,panel)
 if(!state.connected||!state.number||state.number!==req.body.sender)return fail(409,"Confira o número conectado antes de enviar.")
 }
 return res.json(await panel(req.body))
 }catch(e){if(e.publicInfo)return fail(409,e.publicInfo);if(["pair","connection","logout"].includes(req.body?.action))return fail(502,"Verifique a conexão da Evolution e do n8n.");return fail(502,'Sem confirmação do n8n. Atualize a fila antes de repetir.')}
}