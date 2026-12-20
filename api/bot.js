const {timingSafeEqual,createHash}=require('node:crypto')
const hash=x=>createHash('sha256').update(x).digest()
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 const {PANEL_PASSWORD:p,N8N_URL:url,N8N_TOKEN:key}=process.env
 const fail=(status,info)=>res.status(status).json({error:true,info})
 if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json'))return fail(405,'Requisição inválida.')
 if(!p||p.length<16||!url?.startsWith('https://')||!key||key.length<24)return fail(503,'Configure as variáveis da Vercel.')
 if(!timingSafeEqual(hash(req.headers.authorization||''),hash('Bearer '+p)))return fail(401,'Senha incorreta.')
 if(req.body?.action==='login')return res.json({authenticated:true})
 async function panel(body){
 const stop=msg=>{throw Object.assign(new Error(msg),{publicInfo:msg})}
 let response
 try{response=await fetch(url.trim().replace(/\/+$/,''),{method:'POST',headers:{'content-type':'application/json','x-panel-token':key},body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(12000)})
 }catch(e){
 if(e.name==='TimeoutError')stop('O n8n demorou mais de 12 segundos. Veja Executions no n8n.')
 stop('Não foi possível acessar o n8n. Confira o domínio e a Production URL do nó Painel web na Vercel.')
 }
 if([401,403].includes(response.status))stop('n8n HTTP '+response.status+' • Confira Header Auth do Painel web. Name x-panel-token e Value igual a N8N_TOKEN.')
 if(response.status===404)stop('n8n HTTP 404 • Publique o fluxo e confira se N8N_URL é a Production URL do Painel web, terminando em /webhook/disparo-painel.')
 if(!response.ok)stop('n8n HTTP '+response.status+' • Abra Executions e confira o nó Comandos do painel.')
 const raw=await response.json().catch(()=>null)
 const data=Array.isArray(raw)&&raw.length===1?raw[0]:raw
 if(typeof data?.json?.test==='boolean'&&data.json.stage)return data.json
 if(typeof data?.test!=='boolean'||!data.stage)stop('Resposta inesperada do n8n. Confira Executions e configure Painel web para responder ao terminar o último nó com First Entry JSON.')
 return data
 }
 try{
 const action=req.body?.action
 if(!["members","groups","pair","connection","logout","status","simulate","start","pause","resume","cancel"].includes(action))return fail(400,"Comando inválido.")
 const wa=require("../lib/whatsapp")
 if(["members","groups","pair","connection","logout"].includes(action))return res.json(await wa(action,panel,req.body))
 if(["start","resume"].includes(action)){
 const state=await wa(action,panel)
 if(!state.connected||!state.number||state.number!==req.body.sender)return fail(409,"Confira o número conectado antes de enviar.")
 }
 return res.json(await panel(req.body))
 }catch(e){if(["groups","members"].includes(req.body?.action)&&!e.publicInfo)return fail(502,"Falha ao consultar grupos. Tente atualizar a lista.");if(e.publicInfo)return fail(409,e.publicInfo);if(["members","groups","pair","connection","logout"].includes(req.body?.action))return fail(502,"Verifique a conexão da Evolution e do n8n.");return fail(502,'Sem confirmação do n8n. Atualize a fila antes de repetir.')}
}