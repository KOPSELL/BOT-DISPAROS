const w=require('./workflow/Disparo-Bot.json'),assert=require('node:assert/strict')
const s={},fn=i=>new Function('$json','$getWorkflowStaticData','$',w.nodes[i].parameters.jsCode.replace('SUA-EVOLUTION','example.org').replace('teste=true','teste=false'))
let now=100000;Date.now=()=>now
const cmd=(action,delay=30)=>fn(7)({body:{action,id:crypto.randomUUID(),numbers:['5554988888888','5554977777777','5554966666666'],message:'Oi',consent:true,delay}},()=>s)[0].json
const tick=(data={})=>fn(2)(data,()=>s)[0]?.json
const result=(packet,ok)=>fn(4)(ok?{key:{id:'ok'}}:{error:true},()=>s,()=>({first:()=>({json:packet})}))[0].json
assert(cmd('start',1).error)
assert(cmd('start').dispatch)
const a=tick({dispatch:true});assert.equal(a.number,'5554988888888')
assert.equal(result(a,true).ok,1)
assert(!cmd('status').dispatch)
now+=29999;assert(!tick());now++;const b=tick()
assert.equal(b.number,'5554977777777');assert.equal(result(b,false).stage,'pausada')
now+=60000;assert(!tick());cmd('resume')
const c=tick();assert.equal(c.number,'5554966666666');assert.equal(result(c,true).stage,'finalizada')
assert(!tick());assert.equal(cmd('status').failed,1)
assert.equal(w.connections['Enviar agora?'].main[0][0].node,w.nodes[2].name)
assert.equal(w.nodes[1].parameters.rule.interval[0].secondsInterval,15)
console.log('Intervalo, ordem, pausa e conclusão OK')