const assert=require('node:assert/strict'),api=require('./api/bot')
Object.assign(process.env,{PANEL_PASSWORD:'a'.repeat(24),N8N_TOKEN:'b'.repeat(32),N8N_URL:'https://n.example/webhook/disparo-painel',EVOLUTION_URL:'https://e.example',EVOLUTION_INSTANCE_TOKEN:'c'.repeat(32),EVOLUTION_API_KEY:'master',WHATSAPP_WEBHOOK_TOKEN:'d'.repeat(32)})
let rows=[],state='close',stage='livre',sent=0,hooks=0
const token=process.env.EVOLUTION_INSTANCE_TOKEN,name='KOPCODE-DISPAROS'
global.fetch=async(url,o)=>{
 const data=o.body&&JSON.parse(o.body)
 const ok=x=>({ok:true,json:async()=>x})
 if(url.includes('n.example')){
  if(data.action==='start')sent++
  return ok({stage,test:false})
 }
 if(url.includes('fetchInstances'))return ok(rows)
 if(url.endsWith('/create')){
  assert.equal(data.instanceName,name)
  rows=[{name,token}]
  return ok({qrcode:{base64:'abc='}})
 }
 assert.equal(o.headers.apikey,token)
  if(url.includes('/group/participants/'))return ok({participants:[
 {id:'5554999999999@s.whatsapp.net'},{id:'5554999999988@lid'},
 {id:'5554988888888@s.whatsapp.net'},{phoneNumber:'5554988888888@s.whatsapp.net'},
 {id:'123@lid',phoneNumber:'5554977777777@s.whatsapp.net'},
 ...Array.from({length:60},(_,i)=>({id:(5554960000000+i)+'@s.whatsapp.net'}))]})
 if(url.includes('fetchAllGroups')){
 assert(url.endsWith('/'+name+'?getParticipants=false'))
  return ok([{id:'1@g.us',subject:'Zeta',participants:[{id:'private'}]},{id:'2@g.us',subject:'Água',size:9},{id:'1@g.us'}])
 }
 assert(url.endsWith('/'+name))
 if(url.includes('/webhook/set/')){
  assert.equal(data.webhook.headers['x-kop-token'],process.env.WHATSAPP_WEBHOOK_TOKEN)
  assert(data.webhook.url.endsWith(require('./workflow/Disparo-Bot.json').nodes[0].parameters.path))
  hooks++;return ok({})
 }
 if(url.includes('logout')){state='close';return ok({})}
 if(url.includes('/connect/'))return ok({base64:'data:image/png;base64,def='})
 return ok({instance:{state}})
}
async function run(action,sender,extra={}){
 const result=await api({method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+process.env.PANEL_PASSWORD},body:{action,sender,...extra}},{setHeader(){},status(){return this},json:d=>d})
 assert(!JSON.stringify(result).includes(token))
 return result
}
;(async()=>{
 assert.equal((await run('connection')).connected,false)
 assert((await run('pair')).qr.endsWith('abc='))
 assert((await run('pair')).qr.endsWith('def='))
 assert((await run('start')).error)
 state='open';rows[0].ownerJid='5554999999999@s.whatsapp.net'
 const {number}=await run('connection')
 assert.equal(number,'5554999999999')
 assert.deepEqual((await run('groups')).groups,[{id:'2@g.us',name:'Água',size:9},{id:'1@g.us',name:'Zeta',size:null}])
 const copy=(limit,existing=[],groupId='1@g.us')=>run('members',number,{limit,existing,groupId})
 assert.deepEqual((await copy(2)).numbers,['5554988888888','5554977777777'])
 assert.deepEqual((await copy(1,['5554988888888'])).numbers,['5554977777777'])
 assert.equal((await copy(50)).numbers.length,50)
 assert((await copy(51)).error)
 assert((await copy(50,['5554988888888'])).error)
 assert((await copy(1,[],'3@g.us')).error)
 assert((await run('start','123')).error)
 assert.equal(sent,0)
 await run('start',number);assert.equal(sent,1)
 stage='enviando';assert((await run('logout')).error);assert.equal(state,'open')
 stage='finalizada';assert.equal((await run('logout')).connected,false)
 assert((await run('groups')).error)
 rows[0].token='other';assert((await run('pair')).error)
 assert(hooks>0);console.log('QR OK')
})()