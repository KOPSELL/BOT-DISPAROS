const name='KOPCODE-DISPAROS'
const incoming='kopcode-2a075152-73e9-4dac-83d2-a48d453226ca'
function problem(info){throw Object.assign(new Error(info),{publicInfo:info})}
module.exports=async function whatsapp(action,panel,input={}){
 const {EVOLUTION_URL:raw,EVOLUTION_API_KEY:master,EVOLUTION_INSTANCE_TOKEN:token,WHATSAPP_WEBHOOK_TOKEN:secret,N8N_URL}=process.env
 if(!raw?.startsWith('https://')||!master||!token||token.length<24||token===master||!secret||secret.length<24||secret===process.env.N8N_TOKEN)problem('Configure as chaves da Evolution e do webhook na Vercel.')
 const base=raw.replace(/\/+$/,'').replace(/\/manager$/,'')
 const url=new URL(N8N_URL)
 if(!url.pathname.endsWith('/webhook/disparo-painel'))problem('Confira a URL de produção do Painel web.')
 url.pathname=url.pathname.replace(/disparo-painel$/,incoming)
 url.search=''
 const webhook={enabled:true,url:url.href,headers:{'x-kop-token':secret},byEvents:false,base64:false,events:['MESSAGES_UPSERT']}
 async function call(path,method='GET',body,global=false){
  const r=await fetch(base+path,{method,headers:{apikey:global?master:token,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(10000),redirect:'error'})
  if(r.status===404&&path.startsWith('/instance/fetchInstances?'))return []
  if(!r.ok){
   if(r.status===401||r.status===403)problem('A Evolution recusou a chave. Confira a chave global e o token da instância.')
   problem('Evolution retornou HTTP '+r.status+' em '+path.split('/')[2]+'.')
  }
  return r.json().catch(()=>({}))
 }
 const rows=await call('/instance/fetchInstances?instanceName='+name,'GET',null,true)
 if(!Array.isArray(rows))problem('Resposta inesperada da Evolution. Confira a URL da API v2.')
 let item=rows.find(x=>(x.name||x.instance?.instanceName)===name)
 if(item?.token&&item.token!==token)problem('Instância já existente com outro token. Nenhuma alteração realizada.')
 const idle=async()=>{
  const status=await panel({action:'status'})
  if(!['livre','finalizada','simulada'].includes(status.stage))problem('Finalize ou cancele a campanha antes de trocar a conexão.')
 }
 let created
 if(!item){
  if(action!=='pair')return {connected:false,number:''}
  await idle()
  created=await call('/instance/create','POST',{instanceName:name,token,integration:'WHATSAPP-BAILEYS',qrcode:true,webhook},true)
  item={}
 }
 const state=created?'connecting':(await call('/instance/connectionState/'+name)).instance?.state
 const number=String(item.ownerJid||item.instance?.owner||'').split(/[:@]/)[0].replace(/\D/g,'')
 if(action==='groups'||action==='members'){
  if(state!=='open'||!number)problem('Conecte o WhatsApp para ver os grupos.')
  const data=await call('/group/fetchAllGroups/'+name+'?getParticipants=false')
  const rows=Array.isArray(data)?data:data?.groups??data?.data
  if(!Array.isArray(rows))problem('A Evolution não retornou uma lista de grupos.')
  const unique=new Map()
  for(const g of rows){
   if(!g?.id||unique.has(g.id))continue
   const size=Number(g.size)
   unique.set(g.id,{id:g.id,name:String(g.subject||'').trim()||'Grupo sem nome',
    size:g.size!=null&&g.size!==''&&Number.isSafeInteger(size)&&size>=0?size:null})
  }
  if(action==='members'){
   const {groupId,limit,existing,sender}=input
   if(sender!==number||!unique.has(groupId)||!/^\d+(?:-\d+)?@g\.us$/.test(groupId))problem('Atualize os grupos desta conta.')
   if(!Number.isInteger(limit)||limit<1||limit>50||!Array.isArray(existing)||existing.length+limit>50||existing.some(v=>typeof v!=='string'||!/^55\d{10,11}$/.test(v)))problem('Confira o limite de 50 destinatários.')
   const result=await call('/group/participants/'+name+'?groupJid='+encodeURIComponent(groupId))
   const members=Array.isArray(result)?result:result?.participants??result?.data?.participants??result?.data
   if(!Array.isArray(members))problem('A Evolution não retornou os participantes deste grupo.')
   const seen=new Set([number,...existing]),numbers=[]
   for(const p of members){
    const fields=[p?.phoneNumber,p?.pn,p?.phone,p?.jid,p?.id,p]
    const phone=fields.map((v,i)=>{
     if(typeof v!=='string')return ''
     if(i>=3&&!v.endsWith('@s.whatsapp.net')&&!v.endsWith('@c.us'))return ''
     return v.replace(/(?::\d+)?@(?:s\.whatsapp\.net|c\.us)$/,'').replace(/[ ()+.-]/g,'')
    }).find(v=>/^55[1-9]\d(?:9\d{8}|[2-5]\d{7})$/.test(v))
    if(!phone||seen.has(phone))continue
    seen.add(phone);numbers.push(phone)
    if(numbers.length===limit)break
   }
   return {number,numbers}
  }
  return {number,groups:[...unique.values()].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'))}
 }
 if(action==='logout'){
  await idle()
  await call('/instance/logout/'+name,'DELETE')
  return {connected:false,number:''}
 }
 if(action==='pair'||action==='start'||action==='resume'){
  if(action==='pair')await idle()
  await call('/webhook/set/'+name,'POST',{webhook})
 }
 if(state==='open')return {connected:true,number}
 if(action!=='pair')return {connected:false,number:''}
 const qr=created?.qrcode?.base64||(await call('/instance/connect/'+name)).base64
 if(typeof qr!=='string'||! /^(data:image\/png;base64,)?[A-Za-z0-9+/=]+$/.test(qr))problem('QR ainda indisponível. Aguarde alguns segundos e clique em gerar novamente.')
 return {connected:false,qr:qr.startsWith('data:')?qr:'data:image/png;base64,'+qr}
}