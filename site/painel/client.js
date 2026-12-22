'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const formatDate=s=>s?String(s).split('-').reverse().join('/'):'A combinar';
const dateTime=ms=>new Date(ms).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Sao_Paulo'});
const today=()=>new Date(Date.now()-10800000).toISOString().slice(0,10);
const admin=location.pathname.replace(/\/+$/,'')==='/admin';
const dialog=$('dlg');
let page=0,search='',pendingOnly=false,current=null,loading=0,busy=false,draft=null,prevWaiting;
const control=(id,label,css='')=>`<button type="button" class="${css}" data-do="${id}">${label}</button>`;
const postForm=(id,fields,caption,css='')=>`<form data-action="${id}">${fields}<button type="submit" class="solid ${css}">${caption}</button></form>`;
const versionId='fmt-simulacao';
const message=(s,error=false)=>{$('message').textContent=s;$('message').classList.toggle('bad',error)};
const moneyField=(label,name)=>`<label>${label} (R$)<input name="${name}" inputmode="decimal" placeholder="0,00" pattern="[0-9]{1,6}([.,][0-9]{1,2})?" required></label>`;
const moneyValue=s=>Math.round(Number(s.replace(',','.'))*100);
const explain=q=>`<h3>${esc(q.title)} · ${esc(q.estimate.plan)}</h3><p>${esc(q.kind)} · ${esc(q.area)} · ${esc(q.language)} · ${esc(q.norm)}</p>
<p class="minor">${q.estimate.unit==='lauda'?esc(q.quantity)+' caracteres com espaços · ':''}${esc(q.estimate.units)} × ${money(q.estimate.rate)} por ${esc(q.estimate.unit)}${q.estimate.min?' · mínimo de '+money(q.estimate.min):''} · Prazo solicitado: ${esc(formatDate(q.deadline))}</p>`;
const compare=(q,fixed)=>`<div class="compare"><div><span>Por produção</span><b>${money(q.estimate.production)}</b></div><div><span>Preço fixo</span><b>${fixed?money(fixed):'Sob proposta'}</b></div></div>`;
const status=o=>`<span class="status ${['comprovante','pagamento','triagem'].includes(o.stage)?'wait':['liberado','entregue'].includes(o.stage)?'good':['recusado','corrigir','cancelado'].includes(o.stage)?'no':''}">${esc(stages[o.stage])}</span>`;
function show(title,content){
  $('name').textContent=title;$('detail').innerHTML='<div class="stack">'+content+'</div>';$('error').textContent='';
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
}
function problem(e){
  const msg=e.message||'Não foi possível concluir. Atualize o painel.';
  if(dialog.open)$('error').textContent=msg;else message(msg,true);
}
async function api(path,body,file,version){
  const headers={'X-Formatation':'1'};
  const init={headers,cache:'no-store',credentials:'same-origin'};
  if(body!==undefined){
    init.method='POST';
    if(version)headers['X-Versao']=String(version);
    if(file){
      headers['X-Formato']=file.name.split('.').pop().toLowerCase();
      headers['Content-Type']='application/octet-stream';init.body=file;
    }else{
      headers['Content-Type']='application/json';init.body=JSON.stringify(body);
    }
  }
  let response;
  try{response=await fetch('/api/'+path,init)}catch{throw Error('Conexão indisponível. Confira o estado do pedido antes de tentar novamente.')}
  if(response.status===401)throw Error('Sessão expirada. Recarregue a página para entrar novamente.');
  const data=await response.json().catch(()=>({error:'Resposta indisponível. Confira o estado do pedido.'}));
  if(!response.ok||data.error)throw Error(data.error||'Falha ao consultar o pedido.');
  return data;
}
function drawDraft(){
  if(admin||!new URLSearchParams(location.search).has('proposta'))return;
  try{draft=JSON.parse(sessionStorage.getItem(versionId))}catch{}
  if(!draft){$('simulation').innerHTML='<div class="state">Não há uma simulação nesta aba. <a href="/">Simular valores</a></div>';return}
  const estimate=simulate(draft.service,draft.variant,draft.quantity);
  if(!estimate||!catalog[draft.service])return;
  $('simulation').innerHTML=`<div class="card"><p class="kicker">Sua simulação</p>${explain({...draft,title:catalog[draft.service],estimate})}${compare({estimate})}<p>Solicite a avaliação da equipe. Aguarde a proposta com os dois valores antes de pagar. O trabalho fica com você até a confirmação do Pix.</p><div class="row">${control('novo','Solicitar proposta','solid')}<a href="/">Refazer simulação</a></div></div>`;
}
function paint(data){
  current=data;
  $('role').textContent=admin?'Administração':'Área do cliente';
  $('title').textContent=admin?'Gestão de serviços':'Meus pedidos';
  $('settings').innerHTML=admin?`<div class="state"><div class="row"><span>${data.pix?'Recebedor do Pix · '+esc(data.pix.beneficiario):'Configure o Pix para emitir propostas.'}</span>${control('settings',data.pix?'Configurar Pix':'Cadastrar Pix')}</div></div>`:
    data.admin?'<div class="alert">Você está conectado como administrador. <a href="/admin">Acessar gestão de serviços</a></div>':'';
  if(data.admin&&!admin)$('simulation').innerHTML='';
  else if(!admin)drawDraft();
  $('notice').innerHTML=admin?`<div class="alert row"><b>${data.waiting===1?'1 comprovante aguarda conferência':data.waiting+' comprovantes aguardam conferência'}</b>${control('pending',pendingOnly?'Ver todos os pedidos':'Ver comprovantes')}</div>`:'';
  if(admin&&Number.isInteger(prevWaiting)&&data.waiting>prevWaiting)message('Novo comprovante recebido. Consulte a fila de pagamentos.');
  prevWaiting=data.waiting;
  document.title=(admin&&data.waiting?'('+data.waiting+') ':'')+(admin?'Administração':'Meus pedidos')+' | Formatation';
  $('orders').innerHTML=data.orders.map((o,index)=>`<article class="order"><div><p class="minor">${dateTime(o.updated)} · ${esc(o.request.kind)}${admin?' · '+esc(o.email):''}</p>
    <h3>${esc(o.request.title)}</h3>${o.code?'<p class="mono">'+esc(o.code)+'</p>':''}
    <p>${o.amount?money(o.amount)+' · '+(o.choice==='fixo'?'Preço fixo':'Por produção'):'Por produção · '+money(o.request.estimate.production)}</p></div>${status(o)}
    ${control('open-'+index,admin&&o.stage==='comprovante'?'Conferir Pix':!admin&&o.stage==='liberado'?'Enviar trabalho':'Abrir pedido','solid')}</article>`).join('')||
    `<div class="card"><h3>${search?'Código não encontrado':pendingOnly?'Nenhum Pix aguardando conferência':'Nenhum pedido nesta lista'}</h3>${search?'<p>Verifique o código e a conta utilizada.</p>':(!admin&&!draft&&!data.admin?'<a href="/">Simular um serviço</a>':'')}</div>`;
  $('last').textContent='Atualizado às '+new Date().toLocaleTimeString('pt-BR');
  $('back').hidden=!page;$('more').hidden=!data.more;$('current').textContent=page||data.more?'Página '+(page+1):'';
}
async function refresh(){
  const seq=++loading;
  const q=new URLSearchParams({modo:admin?'admin':'cliente',pagina:page,codigo:search,fila:pendingOnly?'pix':''});
  const data=await api('pedidos?'+q);
  if(seq===loading)paint(data);
}
const attachment=(o,k,title)=>o.files[k]?`<a href="/api/${o.id}/${k}" download>${title} (.${esc(o.files[k].ext)})</a>`:'';
const reason=(action,caption)=>`<details><summary>${caption}</summary>${postForm(action,'<label>Motivo visível ao cliente<input name="reason" maxlength="300" required></label>',caption,'reject')}</details>`;
function uploader(action,label){
  const proof=action==='pix';
  return postForm(action,`<label>${proof?'Comprovante em PDF, JPG ou PNG · até 5 MB':'Documento em DOCX, TXT ou PDF · até 15 MB'}<input type="file" name="file" required accept="${proof?'.jpg,.jpeg,.png,.pdf':'.txt,.docx,.pdf'}"></label>`,label);
}
function step(o){
  if(admin)switch(o.stage){
    case 'triagem':return (current.pix?postForm('propor',moneyField('Preço fechado','fixed')+`<label>Data de entrega<input type="date" name="due" min="${today()}" required></label>`,'Aceitar e enviar proposta'):'<p>Cadastre o Pix antes de enviar a proposta.</p>')+reason('recusar','Recusar serviço');
    case 'comprovante':return `<div class="state"><b>Conferir recebimento de ${money(o.amount)}</b><p>Abra o comprovante e confira o crédito no extrato da conta recebedora antes de aprovar.</p></div>`+postForm('aprovar',moneyField('Valor creditado','paid')+`<label>Identificador da transação Pix no extrato<input name="transaction" minlength="8" maxlength="64" pattern="[A-Za-z0-9\\-]{8,64}" required autocomplete="off"></label><label class="check"><input type="checkbox" name="confirm" required>Confirmei o crédito no extrato bancário.</label>`,'Aprovar Pix e liberar envio')+reason('rejeitar','Pedir novo comprovante');
    case 'recebido':return control('iniciar','Iniciar elaboração','solid');
    case 'elaboracao':return control('conferir','Iniciar conferência','solid');
    case 'conferencia':return uploader('entrega','Publicar entrega para o cliente')+control('retomar','Voltar à elaboração');
    default:return '<p class="minor">O histórico registra a última atualização deste pedido.</p>';
  }
  switch(o.stage){
    case 'triagem':return '<p>A equipe avalia o serviço e o preço fechado. O envio do trabalho fica bloqueado até a aprovação do Pix.</p>'+control('cancelar','Cancelar solicitação');
    case 'proposta':return `<p>Escolha como pagar pela quantidade informada. A escolha fixa o valor do pedido.</p><div class="row">${control('fixo','Escolher fixo · '+money(o.fixed),'solid')}${control('producao','Por produção · '+money(o.request.estimate.production),'solid')}</div>${control('cancelar','Recusar orçamento')}`;
    case 'pagamento':case 'corrigir':return `<div class="state"><b>Pix · ${money(o.amount)}</b><p>Recebedor · ${esc(o.pix.beneficiario)}</p><p>Chave Pix</p><p class="mono access">${esc(o.pix.chave)}</p><div class="row">${control('copiar','Copiar chave Pix')}</div></div><p>Confira o recebedor e o valor no aplicativo do banco. Envie somente o comprovante. Se já pagou, aguarde a conferência ou reenvie o comprovante solicitado, sem repetir o pagamento.</p>`+uploader('pix','Enviar comprovante');
    case 'comprovante':return '<div class="state">O administrador recebeu o comprovante. O envio do trabalho permanece bloqueado até a confirmação do crédito.</div>';
    case 'liberado':return '<p>Pagamento aprovado. Confira o arquivo antes de enviá-lo. O envio é único.</p>'+uploader('trabalho','Enviar trabalho');
    case 'entregue':return '<p>Seu arquivo está disponível. Use o link de entrega acima para baixá-lo.</p>';
    default:return '';
  }
}
let opened=null;
function openOrder(o){
  opened=o;
  const last=o.events.at(-1);
  const body=`<div class="row">${status(o)}<span class="minor">${admin?esc(o.email):dateTime(o.updated)}</span></div>
  ${o.code?'<div class="state"><b>Código de acompanhamento</b><p class="mono access">'+esc(o.code)+'</p><p class="minor">Consulte este pedido com a mesma conta.</p></div>':''}
  <div>${explain(o.request)}</div>${compare(o.request,o.fixed)}
  ${o.due?'<p>Entrega prevista · '+esc(formatDate(o.due))+'</p>':''}
  ${o.amount?'<b>'+esc(o.choice==='fixo'?'Preço fixo':'Por produção')+' · '+money(o.amount)+'</b>':''}
  ${last.reason?'<p class="alert">'+esc(last.reason)+'</p>':''}
  <div class="files">${attachment(o,'pix','Baixar comprovante')}${attachment(o,'trabalho','Baixar trabalho')}${attachment(o,'entrega','Baixar entrega')}</div>
  ${step(o)}
  <details><summary>Histórico do pedido</summary><ol>${o.events.map(e=>'<li>'+esc(stages[e.stage])+' · '+dateTime(e.time)+(e.reason?' · '+esc(e.reason):'')+'</li>').join('')}</ol></details>`;
  show('Detalhes do pedido',body);
}
function openSettings(){
  const value=current.pix;
  show('Recebimento via Pix',postForm('config',`<p>Os clientes veem estes dados ao escolher o orçamento. Pagamentos já iniciados conservam a chave anterior.</p><label>Nome do recebedor no banco<input required maxlength="100" name="recipient" value="${esc(value?.beneficiario)}"></label><label>Chave Pix<input required minlength="5" maxlength="100" name="key" autocomplete="off" value="${esc(value?.chave)}"></label><label class="check"><input type="checkbox" required>Conferi a chave e o nome do recebedor.</label>`,'Salvar dados do Pix'));
}
async function save(action,body={},file){
  if(busy)return;busy=true;loading++;
  const activeButtons=[...document.querySelectorAll('button:not(:disabled)')];
  activeButtons.forEach(b=>b.disabled=true);
  $('error').textContent='';
  try{
    const direct=['novo','config'].includes(action);
    const path=direct?action:opened.id+'/'+action;
    const result=await api(path,body,file,direct?null:opened.version);
    if(action==='novo'){
      draft=null;sessionStorage.removeItem(versionId);history.replaceState(null,'','/painel');$('simulation').innerHTML='';
    }
    if(dialog.open)dialog.close();
    page=0;pendingOnly=false;search='';$('code').value='';
    message(({config:'Dados do Pix salvos.',novo:'Solicitação recebida. Acompanhe a proposta neste painel.',aprovar:'Pagamento aprovado. Código e envio liberados para o cliente.',pix:'Comprovante enviado para conferência.',trabalho:'Trabalho recebido.',entrega:'Entrega disponível no painel do cliente.'})[action]||'Pedido atualizado.');
    await refresh();
    if(action==='escolher'){const target=current.orders.find(o=>o.id===opened.id);if(target)openOrder(target)}
    if(result.ok||result.id)window.scrollTo(0,0);
  }catch(e){problem(e)}finally{activeButtons.forEach(b=>b.disabled=false);busy=false}
}
async function operate(id){
  if(busy)return;
  if(id.startsWith('open-'))return openOrder(current.orders[Number(id.slice(5))]);
  if(id==='settings')return openSettings();
  if(id==='novo')return save('novo',draft);
  if(id==='copiar'){try{await navigator.clipboard.writeText(opened.pix.chave);$('error').textContent='Chave copiada.'}catch{$('error').textContent='Selecione e copie a chave indicada.'}return}
  if(id==='pending'){page=0;search='';$('code').value='';pendingOnly=!pendingOnly;return refresh()}
  if(['fixo','producao'].includes(id))return save('escolher',{mode:id});
  if(id==='cancelar')return show('Cancelar pedido','<p>O pedido será encerrado sem cobrança.</p>'+control('confirmar','Confirmar cancelamento','solid reject'));
  if(id==='confirmar')return save('cancelar');
  if(['iniciar','retomar','conferir'].includes(id))return save(id);
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-do]');if(b)operate(b.dataset.do).catch(problem);
});
$('lookup').onsubmit=e=>{e.preventDefault();page=0;pendingOnly=false;search=$('code').value.trim().toUpperCase();message('');refresh().catch(problem)};
$('clear').onclick=()=>{$('code').value='';$('lookup').requestSubmit()};
$('reload').onclick=()=>{message('');refresh().catch(problem)};
$('back').onclick=()=>{page=Math.max(0,page-1);refresh().catch(problem)};
$('more').onclick=()=>{page++;refresh().catch(problem)};
dialog.querySelector('.close').onclick=()=>dialog.close();
dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
dialog.addEventListener('submit',e=>{
  e.preventDefault();
  const form=e.target,body=Object.fromEntries(new FormData(form)),file=body.file;
  if(file&&file.size>(form.dataset.action==='pix'?5:15)*1024*1024){problem(Error('O arquivo excede o tamanho permitido.'));return}
  if(body.fixed)body.fixed=moneyValue(body.fixed);
  if(body.paid)body.paid=moneyValue(body.paid);
  if(body.confirm)body.confirm=true;
  save(form.dataset.action,body,file);
});
refresh().catch(problem);
setInterval(()=>{if(!document.hidden&&!dialog.open&&!busy)refresh().catch(problem)},30000);
