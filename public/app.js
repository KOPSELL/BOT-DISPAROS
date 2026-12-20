const $=id=>document.getElementById(id)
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
 $('start').disabled=busy||!ready||!live||!$('consent').checked||!['livre','simulada','finalizada'].includes(stage)
 $('pause').disabled=busy||!['enviando','pausada'].includes(stage)
 $('pause').textContent=stage==='pausada'?'Retomar':'Pausar'
 $('cancel').disabled=busy||!stage||stage==='livre'
}
function edit(){id=undefined;$('notice').textContent='';render()}
for(const k of ['list','msg','consent'])$(k).oninput=edit
$('file').onchange=async e=>{const f=e.target.files[0];if(f){$('list').value=await f.text();edit()}}
$('pass').oninput=()=>{live=false;stage='';$('mode').textContent='Desconectado';render()}
async function run(action){
 if(busy)return
 const note=$('notice')
 const draft=['simulate','start'].includes(action)
 if(draft&&!ready){note.textContent='Informe uma mensagem e de 1 a 50 contatos. Corrija os inválidos.';return}
 if(!$('pass').value){$('pass').focus();note.textContent='Digite a senha do painel.';return}
 if(action==='start'&&!confirm('Iniciar envio real para até '+numbers.length+' contatos autorizados?'))return
 if(action==='cancel'&&!confirm('Cancelar a fila atual?'))return
 busy=true;render();note.textContent='Consultando…'
 try{
 const body={action}
 if(draft)Object.assign(body,{numbers,message:$('msg').value.trim(),consent:$('consent').checked,id:id??=crypto.randomUUID()})
 const r=await fetch('/api/bot',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+$('pass').value},body:JSON.stringify(body)})
 const d=await r.json()
 if(!r.ok)throw Error(d.info)
 live=d.test===false;stage=d.stage
 $('mode').textContent=live?'● Envio real':'● Simulação'
 $('stats').textContent='Fila '+stage+' · '+d.pending+' pendentes · '+d.ok+' aceitos pela API · '+d.failed+' sem confirmação · '+d.skipped+' descadastrados'
 note.textContent=d.info||'Fila atualizada.'
 if(action==='start'&&!d.error)$('consent').checked=false
 }catch(e){live=false;stage='';$('mode').textContent='Desconectado';note.textContent=e.message+' Confira a fila antes de repetir.'}
 finally{busy=false;render()}
}
$('login').onsubmit=e=>{e.preventDefault();run('status')}
for(const k of ['simulate','start','pause','cancel','status'])$(k).onclick=()=>run(k==='pause'&&stage==='pausada'?'resume':k)
render()