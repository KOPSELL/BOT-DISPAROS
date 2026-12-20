const $=id=>document.getElementById(id)
let modern=false,nextAt=0,activeDelay=60,checking=false,revision=0
let sender="",locked=false,session=0,poll,countdown,watching=false
let numbers=[],ready=false,live=false,busy=false,stage='',id
function render(){
 const lines=$('list').value.split(/[\n,;]+/).map(x=>x.trim()).filter(Boolean)
 const raw=lines.map(x=>x.replace(/[ ()+.-]/g,'')).map(x=>x.length<=11?'55'+x:x)
 const valid=raw.filter(x=>/^55[1-9]\d(?:9\d{8}|[2-5]\d{7})$/.test(x))
 numbers=[...new Set(valid)]
 const msg=$('msg').value.trim()
 $('length').textContent=msg.length+' / 2000'
 $('count').textContent=numbers.length+' válidos · '+(valid.length-numbers.length)+' repetidos · '+(raw.length-valid.length)+' inválidos'
 $('bubble').textContent=msg?msg:'Sua mensagem aparecerá aqui.'
 $('delay').disabled=!modern
 $('timing').textContent=modern?'Primeiro envio imediato. Os demais seguem a ordem da lista, com até 15 s adicionais de espera por verificação.':$('login').hidden?'Atualize o fluxo n8n para habilitar intervalos. O fluxo anterior usa 1 minuto.':'Entre para configurar o intervalo.'
 ready=!!msg&&numbers.length>0&&numbers.length<=50&&raw.length===valid.length
 $('start').disabled=busy||locked||!sender||!ready||!live||!$('consent').checked||!['livre','simulada','finalizada'].includes(stage)
 $('pause').disabled=busy||!['enviando','pausada'].includes(stage)
 $('pause').textContent=stage==='pausada'?'Retomar':'Pausar'
 $('cancel').disabled=busy||!stage||stage==='livre'
}
function edit(){id=undefined;$('notice').textContent='';render()}
for(const k of ['list','msg','consent','delay'])$(k).oninput=edit
$('file').onchange=async e=>{const f=e.target.files[0];if(f){$('list').value=await f.text();edit()}}
$('pass').oninput=()=>{live=false;stage='';$('mode').textContent='Desconectado';render()}
async function run(action){
 if(busy||locked)return
 if(action!=='login'&&!$('login').hidden){$('pass').focus();$('waError').textContent='Clique em Entrar para acessar o painel.';return}
 const note=$('notice')
 const draft=['simulate','start'].includes(action)
 if(draft&&!ready){note.textContent='Informe uma mensagem e de 1 a 50 contatos. Corrija os inválidos.';return}
 if(!$('pass').value){$('pass').focus();note.textContent='Digite a senha do painel.';return}
 if(action==='start'&&!confirm('Enviar pelo WhatsApp +'+sender+' para até '+numbers.length+' contatos autorizados?'))return
 if(action==='cancel'&&!confirm('Cancelar a fila atual?'))return
 revision++;busy=true;render();note.textContent='Consultando…'
 try{
 const body={action,sender}
 if(draft)Object.assign(body,{delay:Number($('delay').value),numbers,message:$('msg').value.trim(),consent:$('consent').checked,id:id??=crypto.randomUUID()})
 const r=await fetch('/api/bot',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+$('pass').value},body:JSON.stringify(body)})
 const d=await r.json()
 if(!r.ok)throw Error(d.info)
 if(action==='login'&&d.authenticated){$('login').hidden=true;$('exit').hidden=false;connect('connection');busy=false;return await run('status')}
 showQueue(d)
 $('mode').textContent=live?'● Envio real':'● Simulação'
 note.textContent=d.info||'Fila atualizada.'
 if(action==='start')$('consent').checked=false
 }catch(e){live=false;stage='';$('mode').textContent='Desconectado';const msg=e.message+(['start','resume','cancel','pause'].includes(action)?' Atualize antes de repetir.':'')
 if(action==='login')$('waError').textContent=msg
 else $('stats').textContent=msg
 note.textContent=action==='status'?'':msg}
 finally{busy=false;render()}
}
$('login').onsubmit=e=>{e.preventDefault();run('login')}
for(const k of ['simulate','start','pause','cancel','status'])$(k).onclick=()=>run(k==='pause'&&stage==='pausada'?'resume':k)
render()
function hideCode(){
 clearInterval(countdown);clearTimeout(poll)
 $('qr').removeAttribute('src');$('pairing').hidden=true
}
async function connect(action){
 if(watching||$('login').hidden===false)return
 if(action==='logout'&&!confirm('Desconectar este WhatsApp? Será necessário ler um novo QR Code.'))return
 const current=++session
 watching=true;clearTimeout(poll)
 locked=action!=='connection'
 if(locked){hideCode();$('state').textContent='Aguarde…';render()}
 $('waError').textContent=''
 for(const k of ['pair','logout','refresh'])$(k).disabled=true
 try{
  const r=await fetch('/api/bot',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+$('pass').value},body:JSON.stringify({action})})
  const d=await r.json()
  if(current!==session)return
  if(!r.ok)throw Error(d.info)
  sender=d.connected?d.number:'';syncGroups(sender)
  $('state').className=d.connected?'on':''
  $('state').textContent=d.connected?(sender?'● Conectado · +'+sender:'Conectado · buscando número…'):'○ Desconectado'
  $('logout').hidden=!d.connected
  if(d.connected||action==='logout')hideCode()
  if(d.qr){
   $('qr').src=d.qr;$('qr').hidden=false;$('pairing').hidden=false
   let seconds=40
   $('timer').textContent='Aguardando leitura…'
   countdown=setInterval(()=>{
    $('timer').textContent='Aguardando leitura · '+(--seconds)+' s'
    if(seconds<=0){clearInterval(countdown);$('qr').hidden=true;$('qr').removeAttribute('src');$('timer').textContent='Código expirado. Gere outro para continuar.'}
   },1000)
  }
  $('pair').hidden=d.connected||!$('pairing').hidden
  if(d.connected||!$('pairing').hidden)poll=setTimeout(()=>connect('connection'),sender?30000:3500)
 }catch(e){
  sender='';syncGroups('');hideCode();$('state').className='';$('state').textContent='Conexão não confirmada'
  $('waError').textContent=e.message;$('pair').hidden=false;$('logout').hidden=true
 }finally{
  watching=false;locked=false
  for(const k of ['pair','logout','refresh'])$(k).disabled=false
  render()
 }
}
$('exit').onclick=()=>location.reload()
$('pair').onclick=$('refresh').onclick=()=>connect('pair')
$('logout').onclick=()=>connect('logout')
$('close').onclick=()=>{session++;hideCode();$('pair').hidden=false}

function showQueue(d){
 modern=d.version===2;live=d.test===false;stage=d.stage;nextAt=d.nextAt||0;activeDelay=d.delay||60
 $('stats').textContent='Fila '+stage+' · '+d.pending+' pendentes · '+d.ok+' aceitos pela API · '+d.failed+' sem confirmação · '+d.skipped+' descadastrados'
 if(stage==='pausada'&&d.failed)$('notice').textContent='Fila pausada. Verifique os envios sem confirmação na Evolution antes de retomar.'
 clock()
}
function clock(){
 const wait=Math.ceil((nextAt-Date.now())/1000)
 $('progress').textContent=stage==='enviando'?(modern?'Intervalo de '+activeDelay+' s · '+(wait>0?'Próximo em pelo menos '+wait+' s':wait < -40?'Confira o agendador no n8n':'Aguardando o agendador…'):'Acompanhando a fila…'):stage==='finalizada'?'Campanha concluída':''
}
setInterval(clock,1000)
setInterval(async()=>{
 if(checking||busy||locked||!$('login').hidden||!['enviando','pausada'].includes(stage)||document.hidden)return
 const rev=revision
 checking=true
 try{
 const r=await fetch('/api/bot',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+$('pass').value},body:JSON.stringify({action:'status'}),signal:AbortSignal.timeout(12000)})
 const d=await r.json()
 if(rev!==revision)return
 if(!r.ok)throw Error()
 showQueue(d);render()
 }catch{if(rev===revision)$('stats').textContent='Consulta indisponível. Tentando novamente…'}
 finally{checking=false}
},6000)

let groupOwner='',groupRows=[],groupVersion=0
const normalizeGroup=value=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
function drawGroups(){
 const query=normalizeGroup($('searchGroups').value)
 const results=groupRows.filter(g=>normalizeGroup(g.name).includes(query))
 $('totalGroups').textContent=groupRows.length
 $('groupInfo').textContent=!groupRows.length?'Nenhum grupo nesta conta.':!results.length?'Nenhum grupo encontrado.':query?results.length+' de '+groupRows.length+' grupos':'Ordem alfabética'
 $('groupList').replaceChildren(...results.map(g=>{
  const row=document.createElement('li'),count=document.createElement('small')
  const title=document.createElement('span'),copy=document.createElement('button')
  title.textContent=g.name;copy.textContent='Copiar números'
  copy.onclick=()=>openPicker(g)
  count.textContent=g.size==null?'':g.size+(g.size===1?' participante':' participantes')
  row.append(title,count,copy)
  return row
 }))
}
function syncGroups(owner){
 if(groupOwner===owner)return
 if($('picker').open)$('picker').close()
 groupVersion++;groupOwner=owner;groupRows=[]
 $('groups').hidden=!owner
 $('searchGroups').value=''
 $('groupList').replaceChildren()
 if(owner)loadGroups()
}
async function loadGroups(){
 if(!groupOwner)return
 const request=++groupVersion
 $('reloadGroups').disabled=$('searchGroups').disabled=true
 $('groupInfo').textContent='Consultando grupos…'
 $('totalGroups').textContent='…'
 try{
  const r=await fetch('/api/bot',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+$('pass').value},body:JSON.stringify({action:'groups'}),signal:AbortSignal.timeout(35000)})
  const data=await r.json()
  if(request!==groupVersion)return
  if(!r.ok)throw Error(data.info)
  if(data.number!==groupOwner||!Array.isArray(data.groups))throw Error('Confira o número conectado e tente novamente.')
  groupRows=data.groups;drawGroups()
 }catch(e){
  if(request!==groupVersion)return
  groupRows=[];$('groupList').replaceChildren();$('totalGroups').textContent='—'
  $('groupInfo').textContent=e.name==='TimeoutError'?'A consulta demorou. Tente atualizar.':e.message
 }finally{
  if(request===groupVersion)$('reloadGroups').disabled=$('searchGroups').disabled=false
 }
}
$('searchGroups').oninput=drawGroups
$('reloadGroups').onclick=loadGroups

let picked,copyVersion=0
function openPicker(g){
 render()
 picked=g.id
 const room=Math.max(0,50-numbers.length)
 $('pickTitle').textContent=g.name
 $('amount').max=room
 $('amount').value=room?Math.min(10,room):''
 $('copyNow').disabled=$('amount').disabled=!room
 $('room').textContent=room?'Até '+room+' novos números. Limite de 50 na lista.':'Lista cheia. Retire números para continuar.'
 $('copyInfo').textContent=''
 $('picker').showModal()
 if(room)$('amount').select()
}
$('dismiss').onclick=()=>$('picker').close()
$('picker').onclose=()=>{copyVersion++}
$('copyForm').onsubmit=async e=>{
 e.preventDefault()
 const limit=Number($('amount').value),owner=groupOwner,version=++copyVersion
 render()
 const original=$('list').value
 if(!owner||!Number.isInteger(limit)||limit<1||limit+numbers.length>50)return
 $('copyNow').disabled=$('amount').disabled=true
 $('copyInfo').textContent='Consultando participantes…'
 try{
  const r=await fetch('/api/bot',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+$('pass').value},body:JSON.stringify({action:'members',sender:owner,groupId:picked,existing:numbers,limit}),signal:AbortSignal.timeout(35000)})
  const data=await r.json()
  if(version!==copyVersion||!$('picker').open||owner!==groupOwner)return
  if(!r.ok)throw Error(data.info)
  if(data.number!==owner||original!==$('list').value)throw Error('A lista ou a conta mudou. Abra o grupo novamente.')
  const added=data.numbers
  if(!added.length)throw Error('Nenhum número brasileiro novo disponível. Telefones ocultos, o seu e repetidos são ignorados.')
  $('list').value=[original.trim(),...added].filter(Boolean).join('\n')
  $('consent').checked=false
  edit()
  $('count').textContent+=' · '+added.length+' de '+limit+' adicionados'
  $('picker').close()
  $('list').focus()
  $('list').scrollTop=$('list').scrollHeight
  $('list').scrollIntoView({block:'center',behavior:'smooth'})
 }catch(err){if(version===copyVersion)$('copyInfo').textContent=err.message}
 finally{if(version===copyVersion)$('copyNow').disabled=$('amount').disabled=false}
}