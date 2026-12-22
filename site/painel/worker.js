// Fonte do Worker. Dados de catálogo, preços e HTML são anexados por build.mjs.
class Problem extends Error{constructor(status,message){super(message);this.status=status}}
function check(ok,message='Operação indisponível.',status=400){if(!ok)throw new Problem(status,message)}
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cross-Origin-Resource-Policy':'same-origin'};
const respond=(body,status=200,type='application/json')=>new Response(type==='application/json'?JSON.stringify(body):body,{status,headers:{...headers,'Content-Type':type+'; charset=utf-8'}});
const html=body=>respond(body,200,'text/html');
const missing=()=>new Problem(404,'Pedido ou arquivo indisponível.');
const requireAdmin=user=>check(user.admin,'Acesso restrito à administração.',403);
function identity(req,env){
  const id=req.headers.get('oai-authenticated-user-id');
  const email=req.headers.get('oai-authenticated-user-email')?.trim().toLowerCase();
  if(!id||!email)return null;
  return {id,email,admin:!!env.ADMIN_EMAIL&&email===env.ADMIN_EMAIL.trim().toLowerCase()};
}
const call=(env,sql,...args)=>env.DB.prepare(sql).bind(...args);
const config=env=>call(env,'SELECT beneficiario,chave FROM config_pagamento WHERE id=?',1).first();
const cents=v=>Number.isSafeInteger(v)&&v>0&&v<=99999999;
const future=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v)&&
  Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v&&v>=new Date(Date.now()-10800000).toISOString().slice(0,10);
const text=(v,max=300)=>typeof v==='string'&&v.trim().length>0&&v.length<=max&&!/[\x00-\x1f]/.test(v);
async function readSmall(req){
  check(/^application\/json\b/i.test(req.headers.get('content-type')||''),'Formato de solicitação inválido.',415);
  const bytes=await limited(req,6000);
  let obj;try{obj=JSON.parse(new TextDecoder().decode(bytes))}catch{}
  check(obj&&typeof obj==='object'&&!Array.isArray(obj),'Dados inválidos.');
  return obj;
}
async function limited(req,max){
  check(req.body&&Number(req.headers.get('content-length')||0)<=max,'Arquivo ou formulário acima do limite.',413);
  const reader=req.body.getReader(),chunks=[];let size=0;
  try{
    for(;;){const {value,done}=await reader.read();if(done)break;
      size+=value.byteLength;
      if(size>max){await reader.cancel();throw new Problem(413,'Arquivo acima do limite.')}
      chunks.push(value)
    }
  }finally{reader.releaseLock()}
  check(size>0,'Envie um arquivo com conteúdo.');
  const bytes=new Uint8Array(size);let offset=0;
  for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength}
  return bytes;
}
async function digest(value){
  const buffer=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
  return Array.from(new Uint8Array(buffer),x=>x.toString(16).padStart(2,'0')).join('');
}
function visible(row,admin){
  const d=JSON.parse(row.dados);
  const files=Object.fromEntries(Object.entries(d.files).map(([k,f])=>[k,{ext:f.ext,size:f.size}]));
  const showPix=['pagamento','corrigir'].includes(row.etapa);
  return {id:row.id,email:row.email,stage:row.etapa,code:row.codigo,version:row.versao,updated:row.atualizado,
    ...d,files,pix:showPix?d.pix:undefined,reviewer:admin?d.reviewer:undefined};
}
function getQuote(body){
  const {service,variant,quantity,kind,area,language,norm,deadline}=body;
  const estimate=simulate(service,variant,quantity);
  check(estimate&&types.includes(kind)&&areas.includes(area)&&['Português','Inglês'].includes(language)&&norms.includes(norm)&&
     (deadline===''||future(deadline)),'Confira o serviço, a quantidade e a data da simulação.');
  if(service==='B1')check(language==='Português');
  if(service==='B2')check(language===estimate.plan);
  return {service,variant,quantity,kind,area,language,norm,deadline,estimate,title:catalog[service]};
}
async function list(url,user,env){
  const admin=url.searchParams.get('modo')==='admin';
  if(admin)requireAdmin(user);
  const code=url.searchParams.get('codigo')?.trim().toUpperCase();
  const page=Number(url.searchParams.get('pagina')||0);
  check(Number.isSafeInteger(page)&&page>=0&&page<10000);
  const conditions=admin?['1=1']:['cliente=?'],args=admin?[]:[user.id];
  if(code){check(/^FMT-[0-9A-F]{16}$/.test(code),'Confira o código completo.');conditions.push('codigo=?');args.push(code)}
  if(admin&&url.searchParams.get('fila')==='pix')conditions.push("etapa='comprovante'");
  const result=await call(env,'SELECT * FROM pedidos WHERE '+conditions.join(' AND ')+" ORDER BY "+(admin?"(etapa='comprovante') DESC, ":"")+"atualizado DESC,id LIMIT 21 OFFSET ?",...args,page*20).all();
  const pix=admin?await config(env):undefined;
  const waiting=admin?(await call(env,'SELECT COUNT(*) AS total FROM pedidos WHERE etapa=?','comprovante').first()).total:undefined;
  return respond({admin:user.admin,email:user.email,pix,waiting,more:result.results.length>20,orders:result.results.slice(0,20).map(row=>visible(row,admin))});
}
async function create(user,env,req){
  const request=getQuote(await readSmall(req));
  const now=Date.now(),id=crypto.randomUUID();
  const data={request,files:{},events:[{stage:'triagem',time:now}]};
  const result=await call(env,`INSERT INTO pedidos(id,cliente,email,etapa,dados,atualizado,criado)
    SELECT ?,?,?,'triagem',?,?,? WHERE (SELECT COUNT(*) FROM pedidos WHERE cliente=? AND criado>?)<20`,
    id,user.id,user.email,JSON.stringify(data),now,now,user.id,now-86400000).run();
  check(result.meta.changes,'Limite diário de solicitações atingido.',429);
  return respond({id},201);
}
async function configure(user,env,req){
  requireAdmin(user);
  const {recipient,key}=await readSmall(req);
  check(text(recipient,100)&&text(key,100)&&!/\s/.test(key)&&key.length>=5,'Confira o nome do beneficiário e a chave Pix.');
  await call(env,`INSERT INTO config_pagamento (id,beneficiario,chave,atualizado) VALUES (1,?,?,?)
    ON CONFLICT(id) DO UPDATE SET beneficiario=excluded.beneficiario,chave=excluded.chave,atualizado=excluded.atualizado`,
    recipient.trim(),key.trim(),Date.now()).run();
  return respond({ok:true});
}
const media={jpg:'image/jpeg',png:'image/png',pdf:'application/pdf',txt:'text/plain',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'};
async function upload(env,req,type){
  const proof=type==='pix';
  const ext=(req.headers.get('x-formato')||'').toLowerCase().replace(/^jpeg$/,'jpg');
  check((proof?['pdf','jpg','png']:['docx','pdf','txt']).includes(ext),'Extensão não aceita.');
  const bytes=await limited(req,(proof?5:15)*1024*1024);
  const start=(...n)=>n.every((v,i)=>v===bytes[i]);
  let ok=false;
  if(ext==='jpg')ok=start(255,216,255);
  if(ext==='png')ok=start(137,80,78,71,13,10,26,10);
  if(ext==='pdf')ok=start(37,80,68,70,45);
  if(ext==='txt')try{ok=!bytes.includes(0)&&!!new TextDecoder('utf-8',{fatal:true}).decode(bytes).trim()}catch{}
  if(ext==='docx'&&start(80,75,3,4)){
    const names=new TextDecoder('latin1').decode(bytes.slice(-262144));
    ok=names.includes('word/document.xml')&&names.includes('[Content_Types].xml')&&!/vbaProject\.bin/i.test(names);
  }
  check(ok,'O conteúdo não corresponde ao formato aceito.');
  const key=crypto.randomUUID();
  await env.BUCKET.put(key,bytes,{httpMetadata:{contentType:media[ext]}});
  return {key,ext,size:bytes.length};
}
async function download(row,env,kind){
  const file=JSON.parse(row.dados).files[kind];
  if(!file?.key||!['pix','trabalho','entrega'].includes(kind))throw missing();
  const item=await env.BUCKET.get(file.key);
  if(!item)throw missing();
  return new Response(item.body,{headers:{...headers,'Content-Type':'application/octet-stream','Content-Security-Policy':"default-src 'none'; sandbox",
    'Content-Disposition':'attachment; filename="'+kind+'-'+row.id.slice(0,8)+'.'+file.ext+'"'}});
}
const flows={
  propor:['admin',['triagem'],'proposta'], recusar:['admin',['triagem'],'recusado'],
  escolher:['cliente',['proposta'],'pagamento'], cancelar:['cliente',['triagem','proposta'],'cancelado'],
  pix:['cliente',['pagamento','corrigir'],'comprovante'], rejeitar:['admin',['comprovante'],'corrigir'],
  aprovar:['admin',['comprovante'],'liberado'], trabalho:['cliente',['liberado'],'recebido'],
  iniciar:['admin',['recebido'],'elaboracao'], conferir:['admin',['elaboracao'],'conferencia'],
  retomar:['admin',['conferencia'],'elaboracao'], entrega:['admin',['conferencia'],'entregue']
};
async function advance(row,env,user,action,req){
  check(Object.hasOwn(flows,action),'Operação desconhecida.',404);
  const [role,allowed,next]=flows[action];
  if(role==='admin'){requireAdmin(user);check(row.cliente!==user.id,'Você não pode aprovar o próprio pedido.',403)}
  else check(row.cliente===user.id,'Apenas o cliente pode realizar esta etapa.',403);
  check(allowed.includes(row.etapa),'Etapa bloqueada. Atualize o pedido e confira as pendências.',409);
  check(Number(req.headers.get('x-versao'))===row.versao,'Este pedido mudou. Atualize o painel.',409);
  const d=JSON.parse(row.dados),now=Date.now(),event={stage:next,time:now};
  let code=row.codigo,tx=row.transacao,newFile,previousFile;
  const fileAction=['trabalho','pix','entrega'].includes(action);
  const input=fileAction?null:await readSmall(req);
  if(action==='propor'){
    check(cents(input.fixed)&&future(input.due),'Informe o preço fixo positivo e a data de entrega.');
    check(await config(env),'Cadastre a chave Pix antes de enviar propostas.',409);
    d.fixed=input.fixed;d.due=input.due;
  }
  if(action==='recusar'||action==='rejeitar'){
    check(text(input.reason),'Informe o motivo em até 300 caracteres.');
    event.reason=input.reason.trim();
  }
  if(action==='escolher'){
    check(['fixo','producao'].includes(input.mode),'Escolha uma forma de cálculo.');
    check(future(d.due),'A data da proposta passou. Solicite uma atualização antes de pagar.',409);
    d.choice=input.mode;d.amount=d.choice==='fixo'?d.fixed:d.request.estimate.production;
    check(cents(d.amount));d.pix=await config(env);check(d.pix,'O Pix ainda não foi configurado.',409);
  }
  if(action==='pix')check(d.amount&&d.pix,'Escolha o orçamento primeiro.',409);
  if(action==='aprovar'){
    check(d.files.pix&&input.confirm===true&&input.paid===d.amount,'Confira o crédito e o valor exato no extrato antes de aprovar.');
    check(typeof input.transaction==='string'&&/^[a-z0-9-]{8,64}$/i.test(input.transaction),'Informe o identificador da transação Pix do extrato.');
    tx=await digest(input.transaction.toUpperCase().replaceAll('-',''));
    check(!await call(env,'SELECT id FROM pedidos WHERE transacao=?',tx).first(),'Este pagamento já foi usado.',409);
    code='FMT-'+crypto.randomUUID().replaceAll('-','').slice(-16).toUpperCase();
    d.reviewer=user.email;d.approved=now;
  }
  if(action==='trabalho')check(row.codigo&&row.transacao&&d.approved&&d.files.pix,'Aguarde a aprovação do Pix.',403);
  if(action==='entrega')check(d.files.trabalho&&row.codigo,'O trabalho ainda não foi enviado.',409);
  if(fileAction){
    previousFile=d.files[action];
    newFile=await upload(env,req,action);
    d.files[action]=newFile;
  }
  d.events.push(event);
  let result;
  try{
    result=await call(env,`UPDATE pedidos SET etapa=?,codigo=?,transacao=?,dados=?,atualizado=?,versao=versao+1
      WHERE id=? AND versao=? AND etapa=?`,next,code,tx,JSON.stringify(d),now,row.id,row.versao,row.etapa).run();
  }catch(error){
    if(/UNIQUE constraint/.test(error.message))throw new Problem(409,'Pagamento ou código já registrado. Atualize o painel.');
    throw error;
  }
  if(!result.meta.changes){
    if(newFile)await env.BUCKET.delete(newFile.key);
    throw new Problem(409,'O pedido mudou em outra aba. Atualize o painel.');
  }
  if(previousFile)await env.BUCKET.delete(previousFile.key).catch(()=>{});
  return respond({ok:true,stage:next});
}
async function route(req,env){
  const url=new URL(req.url),p=url.pathname.replace(/\/+$/,'')||'/',get=req.method==='GET';
  const user=identity(req,env);
  if(get&&p==='/')return html(homePage);
  if(get&&(p==='/admin'||p==='/painel')){
    if(!user)return html(loginPage.replaceAll('RETURN_PATH',encodeURIComponent(p+(p==='/painel'&&url.searchParams.has('proposta')?'?proposta=1':''))));
    if(p==='/admin'&&!user.admin)return html(forbiddenPage);
    return html(dashboardPage);
  }
  if(!p.startsWith('/api/'))throw missing();
  check(user,'Entre para continuar.',401);
  check(['GET','POST'].includes(req.method),'Método não aceito.',405);
  if(!get){
    check(req.headers.get('x-formatation')==='1'&&req.headers.get('origin')===url.origin,'Origem não autorizada.',403);
  }
  if(get&&p==='/api/pedidos')return list(url,user,env);
  if(!get&&p==='/api/config')return configure(user,env,req);
  if(!get&&p==='/api/novo'){
    check(!user.admin,'Use uma conta de cliente para solicitar o serviço.',403);
    return create(user,env,req);
  }
  const m=p.match(/^\/api\/([a-f0-9-]{36})\/([a-z]+)$/);
  if(!m)throw missing();
  const row=await call(env,'SELECT * FROM pedidos WHERE id=?',m[1]).first();
  if(!row||(!user.admin&&row.cliente!==user.id))throw missing();
  if(get)return download(row,env,m[2]);
  return advance(row,env,user,m[2],req);
}
export default {
 async fetch(req,env){
   try{return await route(req,env)}
   catch(error){
     if(error instanceof Problem)return respond({error:error.message},error.status);
     return respond({error:'O painel está indisponível. Atualize antes de tentar novamente.'},503);
   }
 }
};
