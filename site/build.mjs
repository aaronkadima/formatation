// Node >= 22.18. DEV é estático e autônomo. PROD usa Worker, D1 e armazenamento privado.
import { readFileSync,writeFileSync,mkdirSync,readdirSync,rmSync } from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {gzipSync} from 'node:zlib';
import {dirname,join} from 'node:path';
import {SERVICES,GROUPS,NORMS,DOC_TYPES} from '../src/lib/catalog.ts';
import {BUSINESS,PRICING,DEADLINES} from '../src/config.ts';

const path=f=>fileURLToPath(new URL(f,import.meta.url));
const read=f=>readFileSync(path(f),'utf8');
function emit(file,html){
  assert(!html.includes('{{') && !html.includes('[SEU-') && !html.includes('[PREÇO]'));
  mkdirSync(path('./out/'+file.substring(0,file.lastIndexOf('/'))),{recursive:true});
  writeFileSync(path('./out/'+file),html);
}
const escape=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const json=v=>JSON.stringify(v).replaceAll('<','\\u003c');
const assemble=(template,data)=>template.replace(/\{\{(\w+)\}\}/g,(_,key)=>{
  assert(Object.hasOwn(data,key),'Valor ausente '+key);
  return data[key];
});
const fonts=['DM400','DM700','Space700'].map(n=>read('fonts/'+n+'.css')).join('\n');
const robots='<meta name="robots" content="noindex,nofollow,noarchive">';
const options=(labels,pick)=>labels.map(v=>'<option'+(v===pick?' selected':'')+'>'+escape(v)+'</option>').join('');
const subjects=['Engenharia Civil','Ciências da Saúde','Ciências Sociais','Computação','Geral'];
const serviceList=[...SERVICES].sort((a,b)=>Number(b.id==='B2')-Number(a.id==='B2'));
const charges=s=>escape(s.price)+(s.id==='A1'?' · mínimo de '+escape(PRICING.minimum):'');
assert(/^\d{10,15}$/.test(BUSINESS.whatsapp));
assert(serviceList.length && new Set(serviceList.map(s=>s.id)).size===serviceList.length);
for(const s of serviceList) assert(/^[ABC]\d+$/.test(s.id)&&GROUPS[s.group]&&s.title&&s.deadline&&s.price);
const rows=serviceList.map(s=>`<article class="service" data-group="${s.group}">
<div><h3>${escape(s.title)}</h3><p>${escape(s.description)}</p></div>
<div class="price">${charges(s)}<span>${escape(s.deadline)}</span></div>
<button class="choose" data-quote="${s.id}" aria-label="Simular valores para ${escape(s.title)}">Simular valores</button>
</article>`).join('\n');
const services=serviceList.map(s=>`<option value="${s.id}" data-price="${charges(s)}" data-deadline="${escape(s.deadline)}">${escape(s.title)}</option>`).join('\n');
const tabs=[['*','Todos'],...Object.entries(GROUPS)].map(([id,label])=>`<button data-category="${id}" aria-pressed="${id==='*'}">${escape(label)}</button>`).join('');
function catalog(test){
  const destination=test
    ? `$('next').href='../#'+new URLSearchParams({pedido:service.value,tipo:$('tipo').selectedIndex,area:$('area').selectedIndex,prazo:val('prazo'),variante:data.variant,quantidade:data.quantity});`
    : `$('next').href='/painel?proposta=1';
      $('next').onclick=e=>{try{sessionStorage.setItem('fmt-simulacao',JSON.stringify(data))}catch{e.preventDefault();$('copied').textContent='Ative o armazenamento temporário do navegador para levar a simulação ao painel.'}};`;
  return assemble(read('public/index.html'),{
    prefix:test?'DEV · ':'',robots:test?robots:'',fonts,css:read('public/style.css'),
    notice:test?'<div class="devbar"><strong>DEV · Catálogo de teste</strong><span>Simulação sem envio externo</span><a href="../">Abrir revisor</a></div>':'',
    rows,services,tabs,documents:options(DOC_TYPES,'Artigo'),areas:options(subjects,'Geral'),standards:options(NORMS,NORMS.at(-1)),
    revisionWindow:escape(BUSINESS.revisionWindow),minimum:escape(PRICING.minimum),
    times:DEADLINES.map(d=>'<li>'+escape(d.doc)+' · '+escape(d.days)+'</li>').join(''),
    account:test?'<a class="solid dark" href="../">Revisor DEV</a>':'<a class="solid dark" href="/painel">Meu painel</a>',
    contact:test?'<a href="../">Voltar ao revisor</a>':'<a href="/painel">Meus pedidos</a>',
    explain:'Depois que o administrador confirmar o crédito do Pix. O envio do comprovante, por si só, mantém o trabalho bloqueado. O código aparece no seu painel após a aprovação.',
    hint:test?'Ambiente de teste com dados fictícios. Nenhum pagamento será solicitado.':'Você só enviará o arquivo após a aprovação do Pix. Primeiro, confira a simulação.',
    confirm:test?'Abra uma fila isolada com um texto fictício em português. A simulação de revisão funciona sem pagamentos reais.':'Acesse seu painel com a conta ChatGPT e confirme a solicitação. Você poderá comparar o preço fixo com o valor por produção antes de pagar.',
    next:test?'<a class="solid" id="next" target="_blank" rel="noreferrer">Simular recebimento</a>':'<a class="solid" id="next" target="_top">Ir para meu painel</a>',
    client:read('painel/pricing.js')+'\n'+assemble(read('public/client.js'),{destination})
  });
}
// Os módulos de leitura são incorporados no build. O navegador não instala nem busca arquivos.
const require=createRequire(import.meta.url);
const pdfRoot=dirname(require.resolve('pdfjs-dist/package.json'));
assert.equal(JSON.parse(readFileSync(join(pdfRoot,'package.json'),'utf8')).version,'5.6.205');
const compressedPDF=['pdf.worker.min.mjs','pdf.min.mjs'].map(file=>gzipSync(readFileSync(join(pdfRoot,'build',file)),{level:9}).toString('base64'));
const importers='const pdfLicense='+json(readFileSync(join(pdfRoot,'LICENSE'),'utf8'))+';\n'+assemble(read('revisor/import.js'),{pdfBundles:json(compressedPDF)});
const articleScripts=[importers,'const sampleWord='+json(read('revisor/example.b64').trim())+';',...['article-engine','equations','structure','scholar-ui','continuity','media','media-ui','article-review','article-ui','article-actions'].map(n=>read('revisor/'+n+'.js'))].join('\n');
function editor(web,offlineSource){
  const banner=`<aside class="dev"><strong>DEV · Use apenas dados fictícios</strong><div><a href="./catalogo/" target="_blank" rel="noreferrer">Catálogo de teste</a><a href="./revisor-offline.html" download="Formatation_Revisao_Offline.html">Baixar revisor offline</a></div></aside>`;
  const styles=`.dev{background:#142480;color:#fff;padding:.55rem max(16px,calc((100vw - 1250px) / 2));display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:4px 12px;font:14px/1.55 DM,Arial,sans-serif}.dev a{color:inherit;text-underline-offset:3px;padding:.4rem 0}.dev div{display:flex;flex-wrap:wrap;gap:0 20px}@media(max-width:660px){.dev{justify-content:center;text-align:center;padding-block:6px 0}.dev div{justify-content:center}}`;
  const portal=web?assemble(read('revisor/portal.js'),{serviceMap:json(Object.fromEntries(serviceList.map(s=>[s.id,s.title]))),docTypes:json(DOC_TYPES)}):'';
  const head=read('revisor/head.html')
    .replace('<title>formatation',robots+'<title>DEV · Formatation')
    .replace('/*FONTS*/',()=>fonts)
    .replace('</style>',()=>read('revisor/article.css')+(web?styles:'')+'</style>')
    .replace('<header>',(web?banner:'')+'<header>');
  const download=web?`if(typeof URL!=='undefined'&&URL.createObjectURL&&typeof atob==='function'){
    const link=document.querySelector('a[download]');
    if(link)link.href=URL.createObjectURL(new Blob([Uint8Array.from(atob('${Buffer.from(offlineSource).toString('base64')}'),c=>c.charCodeAt(0))],{type:'text/html;charset=utf-8'}));
  }`:'';
  return head+'\n'+read('painel/pricing.js')+'\n'+['engine','docx','view','control'].map(n=>read('revisor/'+n+'.js')).join('\n')
    .replace(/\ndraw\(true\);\s*$/,()=>'\n'+articleScripts+'\n'+portal+'\n'+download+'\ndraw(true);\n')+'</script></body></html>';
}
rmSync(path('out'),{force:true,recursive:true});
const prod=catalog(false),test=catalog(true),offline=editor(false),dev=editor(true,offline);
assert(!/protótipo|FMT-\d|newOrder|[Rr]evisor offline|catalogo\/|\.railway\.|supabase|DEV ·|data-a="/i.test(prod));
assert(prod.includes('/painel?proposta=1')&&!prod.includes('wa.me/'));
assert(![test,dev,offline].some(s=>s.includes('wa.me/')||s.includes(BUSINESS.whatsapp)));
assert(dev.includes('receiveExample(') && !offline.includes('receiveExample('));
for(const [name,source] of Object.entries({'prod/index.html':prod,'dev/catalogo/index.html':test,'dev/index.html':dev,'dev/revisor-offline.html':offline})){
  assert(source.includes("connect-src 'none'"));
  assert(!/<(?:link|script|img|iframe)[^>]+(?:src|href)="(?:\/\/|https?:)/i.test(source));
  emit(name,source);
}
assert.deepEqual(readdirSync(path('out/prod')),['index.html']);
console.log('Catálogo com',serviceList.length,'serviços. PROD isolado. DEV com catálogo simulado e revisor.');


const serviceMap=Object.fromEntries(serviceList.map(s=>[s.id,s.title]));
const pricing=read('painel/pricing.js');
const panelStyle=read('public/style.css')+'\n'+read('painel/style.css');
const loginCard=(title,message,link,label)=>`<div class="card signin"><p class="kicker">Formatation</p><h1>${title}</h1><p>${message}</p><a class="solid" target="_top" href="${link}">${label}</a><a href="/" target="_top">Voltar ao catálogo</a></div>`;
function panel(title,main,client='',navigation=''){
 return assemble(read('painel/index.html'),{title,main,client,navigation,fonts,css:panelStyle});
}
const loginPage=panel('Entrar',loginCard('Acesse seu painel','Use a mesma conta para pedir uma proposta, enviar o comprovante e acompanhar a entrega.','/signin-with-chatgpt?return_to=RETURN_PATH','Entrar com ChatGPT'));
const forbiddenPage=panel('Acesso restrito',loginCard('Acesso restrito','Esta conta não tem permissão para administrar os pagamentos.','/painel','Acessar meus pedidos'));
const dashboardPage=panel('Atendimento',read('painel/home.html'),pricing+'\nconst catalog='+json(serviceMap)+';\n'+read('painel/client.js'),
  '<div class="row"><a href="/" target="_top">Catálogo</a><a target="_top" href="/signout-with-chatgpt?return_to=%2F">Sair</a></div>');
const worker=pricing+'\n'+Object.entries({catalog:serviceMap,types:DOC_TYPES,areas:subjects,norms:NORMS,homePage:prod,loginPage,forbiddenPage,dashboardPage})
  .map(([name,content])=>'const '+name+'='+json(content)+';').join('\n')+'\n'+read('painel/worker.js');
assert(!/newOrder\(|FMT-0084|receiveExample\(|revisor-offline|[Rr]ailway|[Ss]upabase/.test(worker));
emit('worker/index.js',worker);
emit('worker/drizzle/0000_servicos.sql',read('drizzle/0000_servicos.sql'));
console.log('Painéis e controle de pagamentos gerados para PROD.');

