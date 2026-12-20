const assert=require('node:assert/strict'),w=require('./workflow/Disparo-Bot.json'),s={}
const fn=(i,test=false)=>new Function('$json','$getWorkflowStaticData',w.nodes[i].parameters.jsCode.replace('55DDDNUMERO','5554999999999').replace('SUA_INSTANCIA','bot').replace('SUA-EVOLUTION','example.org').replace('teste=true','teste='+test))
const a='5554988888888',b='5554977777777',payload={numbers:[a,a,b],message:'Teste',consent:true,id:crypto.randomUUID()}
const cmd=(action,test=false,extra={})=>fn(7,test)({body:{...payload,action,...extra}},()=>s)[0].json
assert(cmd('start',true).error)
assert(cmd('start',false,{consent:false}).error)
assert(cmd('simulate').info.includes('2 elegíveis'))
assert.equal(cmd('start').pending,2);assert.equal(s.job.msg,payload.message)
assert(cmd('start').info.includes('já'))
const tick=(data={})=>fn(2)(data,()=>s)
cmd('pause');assert.equal(tick().length,0);cmd('resume')
tick({body:{instance:'KOPCODE-DISPAROS',data:{key:{fromMe:false,remoteJid:a+'@s.whatsapp.net',id:'1'},message:{conversation:'SAIR'}}}})
assert.equal(tick()[0].json.number,b)
assert.equal(cmd('status').skipped,1)
assert.equal(tick()[0].json.tipo,'admin')
assert.equal(cmd('cancel').stage,'livre')
const api=require('./api/bot')
Object.assign(process.env,{PANEL_PASSWORD:'a'.repeat(24),N8N_TOKEN:'b'.repeat(32),N8N_URL:'https://example.org'})
const res={status(n){this.code=n;return this},json(d){return d},setHeader(){}}
const req={method:'POST',headers:{'content-type':'application/json'},body:{action:'status'}}
;(async()=>{assert((await api(req,res)).error);assert.equal(res.code,401)
global.fetch=async(url,o)=>{assert.equal(o.headers['x-panel-token'],process.env.N8N_TOKEN);return {ok:true,json:async()=>cmd('status')}}
req.headers.authorization='Bearer '+process.env.PANEL_PASSWORD
assert.equal((await api(req,res)).stage,'livre');req.body.action='login'
global.fetch=async()=>{throw Error('offline')}
assert((await api(req,res)).authenticated)
req.body.action='status'
assert.match((await api(req,res)).info,/domínio/)
for(const status of [401,403,404,500]){
 global.fetch=async()=>({ok:false,status})
 assert((await api(req,res)).info.includes(String(status)))
}
global.fetch=async()=>({ok:true,json:async()=>[cmd('status')]})
assert.equal((await api(req,res)).stage,'livre')
console.log('OK')})()