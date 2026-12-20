const $=id=>document.getElementById(id)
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
 $('bubble').textContent=msg?msg+'\n\nPara não receber mais mensagens, responda SAIR.':'Sua mensagem aparecerá aqui.'
 ready=!!msg&&numbers.length>0&&numbers.length<=50&&raw.length===valid.length
 $('start').disabled=busy||locked||!sender||!ready||!live||!$('consent').checked||!['livre','simulada','finalizada'].includes(stage)
 $('pause').disabled=busy||!['enviando','pausada'].includes(stage)
 $('pause').textContent=stage==='pausada'?'Retomar':'Pausar'
 $('cancel').disabled=busy||!stage||stage==='livre'
}
function edit(){id=undefined;$('notice').textContent='';render()}
for(const k of ['list','msg','consent'])$(k).oninput=edit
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
 busy=true;render();note.textContent='Consultando…'
 try{
 const body={action,sender}
 if(draft)Object.assign(body,{numbers,message:$('msg').value.trim(),consent:$('consent').checked,id:id??=crypto.randomUUID()})
 const r=await fetch('/api/bot',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+$('pass').value},body:JSON.stringify(body)})
 const d=await r.json()
 if(!r.ok)throw Error(d.info)
 if(action==='login'&&d.authenticated){$('login').hidden=true;$('exit').hidden=false;connect('connection');busy=false;return await run('status')}
 live=d.test===false;stage=d.stage
 $('mode').textContent=live?'● Envio real':'● Simulação'
 $('stats').textContent='Fila '+stage+' · '+d.pending+' pendentes · '+d.ok+' aceitos pela API · '+d.failed+' sem confirmação · '+d.skipped+' descadastrados'
 note.textContent=d.info||'Fila atualizada.'
 if(action==='start'&&!d.error)$('consent').checked=false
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
  sender=d.connected?d.number:''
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
  sender='';hideCode();$('state').className='';$('state').textContent='Conexão não confirmada'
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
