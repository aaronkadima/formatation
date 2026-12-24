function save(body,name,mime='text/plain;charset=utf-8'){
 const link=document.createElement('a'),url=URL.createObjectURL(body instanceof Blob?body:new Blob([body],{type:mime}));
 link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),45000)
}
function report(o){
 const descr={apply:'Aplicada',skip:'Mantida',verified:'Conferida'};
 return ['FORMATATION    /    RELATÓRIO DE REVISÃO',code(o)+'   ·   '+o.title,subjects[o.area]+'   ·   '+formats[o.kind]+'   ·   PT-BR',pending(o).hits.length+' sugestão(ões) pendente(s)   ·   '+o.log.length+' decisão(ões)','',...o.log.map((h,i)=>[(i+1)+'. '+themes[h.cat]+'   ·   '+descr[h.op]+(h.at>=0?'   ·   linha '+o.text.slice(0,h.at).split('\n').length:''),h.from+(h.op==='apply'?' → '+h.to:''),h.why,''].join('\n')),'Revisão experimental de texto simples. Confira valores, termos, expressões e referências.'].join('\n')
}
function checkRule(r){return !!r&&subjects[r.area]&&Number.isInteger(r.area)&&validPair(r.a,r.b)}
function validateSession(a){
 if(!a||a.format!=='formatation-piloto-1'||!Array.isArray(a.orders)||!a.orders.length||a.orders.length>120||!Array.isArray(a.rules)||a.rules.length>80||!a.rules.every(checkRule))throw Error('Sessão não reconhecida.');
 const all=[],ids=new Set;
 for(const v of a.orders){
 if(![v.id,v.area,v.kind,v.status].every(x=>Number.isSafeInteger(x)&&x>=0&&x<10000000)||!subjects[v.area]||!formats[v.kind]||!labels[v.status]||ids.has(v.id)||!v.id||!Array.isArray(v.rules)||v.rules.length>80||!v.rules.every(checkRule)||![v.title,v.text,v.deadline,v.reason].every(x=>typeof x==='string')||!v.title.trim()||v.title.length>160||v.text.length>50000||!v.text.trim()||v.reason.length>500||!/^(\d{4}-\d\d-\d\d)?$/.test(v.deadline)||!(v.quote===null||Number.isFinite(v.quote))||!Array.isArray(v.log)||v.log.length>400||!Array.isArray(v.events)||v.events.some(x=>typeof x!=='string'||!labels.includes(x)))throw Error('Dados do pedido inválidos.');
 const o=newOrder(v.id,v.title,v.area,v.kind,v.text,v.status,v.rules,v.deadline);
 if(Number.isSafeInteger(v.production)&&v.production>0&&v.production<=99999999)o.production=v.production;
 if([1,2].includes(v.choice))o.choice=v.choice;
 o.source=Number.isSafeInteger(v.source)&&v.source>0?v.source:v.id;ids.add(o.id);o.reason=v.reason;o.quote=v.quote;o.events=v.events;
 const known=new Map(scan(o,o.rules).hits.map(h=>[h.key,h]));
 for(const d of v.log){
  const h=known.get(d.key);
  if(!h||!['apply','skip','verified'].includes(d.op)||d.op==='apply'&&(h.at<0||typeof d.to!=='string'||!d.to.trim()||d.to.length>250||/[\r\n]/.test(d.to)))throw Error('Decisão inválida.');
  o.log.push({...h,to:d.op==='apply'?d.to:h.to,op:d.op});known.delete(h.key)
 }
 all.push(o)
 }
 return {orders:all,rules:a.rules.map(({a,b,area})=>({a,b,area})),serial:Math.max(...ids)}
}
let draft,returnDetail=false,sourceId=null;
function makeForm(o=null){
 const edit=o!==null;sourceId=o?.source||null;
 modal(edit?'Editar como novo pedido':'Novo pedido local',`<p class="hint">${edit?'A versão atual e as decisões serão preservadas no pedido anterior. A nova versão entra em triagem e conta como a mesma fonte para o glossário.':'Cole um texto de teste ou abra um TXT em UTF-8. Não use dados confidenciais.'}</p><label>Título<input type="text" id="title" maxlength="150" placeholder="Ex. Capítulo de resultados" value="${edit?esc((o.title.slice(0,135))+' · versão 2'):''}"></label><div class="pair"><label>Área<select id="area">${opt(subjects,o?.area)}</select></label><label>Modelo<select id="kind">${opt(formats,o?.kind??2)}</select></label></div><label>Texto em português · até 50 mil caracteres<textarea maxlength="50000" id="bodytext" placeholder="Cole aqui seu texto para revisão.">${edit?esc(corrected(o)):''}</textarea></label><label>Importar TXT<input type="file" accept=".txt,text/plain" id="txt"></label><label>Prazo desejado, se houver<input id="due" type="date" value="${o?.deadline||''}"></label><div class="row right">${btn('Cancelar','close','bare')}${btn('Registrar para triagem','create','primary','plus')}</div>`)
}
function addRule(a,b,area){
 if(!validPair(a,b)||!subjects[area])return err('Informe duas expressões diferentes, de até 45 letras, com espaços ou hífen.');
 if(data.rules.length>=80)return err('Este piloto admite até 80 preferências.');
 if(data.rules.find(x=>x.area===area&&x.a===a))return err('Já existe uma preferência para este termo na área.');
 data.rules.push({a,b,area});dirty=true;$('#dlg').close();draw();notice('Preferência aprovada para novos pedidos.')
}
function openOrder(o){
 active=o.id;mode=0;pick=0;
 if(o.status===4){view='editor';draw(true)}else detail(o)
}
function decide(op,custom){
 const o=selected(),h=loc[pick];if(!h||o.status!==4)return;
 let v={...h,op};
 if(custom!==undefined)v.to=custom;
 if(op==='apply'&&(v.at<0||!v.to?.trim()))return;
 o.log.push(v);dirty=true;mode=0;draw()
}
function showExport(o){
 modal('Exportar versão atual',`<h3 class="break">${esc(o.title)}</h3><p>${pending(o).hits.length} sugestão(ões) pendente(s). As alterações aplicadas aparecem no DOCX com marcas de revisão.</p><p class="hint">O protótipo cria um documento novo a partir de texto simples. Imagens, equações e estilos do arquivo de origem ficam de fora.</p>${btn('DOCX com alterações','tracked','primary','down')}${btn('DOCX limpo','clean','','down')}${btn('Texto revisado (.txt)','plain','','down')}${btn('Relatório de decisões (.txt)','report','','down')}${returnDetail?btn('Voltar ao pedido','detail','bare','prev'):''}`)
}
const closeDialog=()=>$('#dlg').close();
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-a]');if(!b||b.disabled)return;
 const [a,arg]=b.dataset.a.split(':'),i=Number(arg),o=selected(),h=loc[pick];
 switch(a){
 case 'close':closeDialog();return;
 case 'queue':view='queue';filter=0;draw(true);return;
 case 'filter':filter=i;draw();return;
 case 'article':view='article';draw(true);return;
 case 'mem':view='mem';draw(true);return;
 case 'editor':{
  const r=o.status===4?o:data.orders.find(x=>x.status===4);if(r){closeDialog();openOrder(r)}else{view='queue';filter=0;draw(true);notice('Inicie um pedido aprovado para abrir a revisão.')}return
 }
 case 'mode':mode=i;draw();return;
 case 'order':openOrder(data.orders.find(v=>v.id===i));return;
 case 'detail':detail(o);return;
 case 'pick':case 'prev':case 'next':pick=a==='pick'?i:(pick+(a==='prev'?-1:1)+loc.length)%loc.length;mode=0;draw();if(matchMedia('(max-width:810px)').matches&&e.target.closest('.chooser'))$('.sideHead').scrollIntoView({block:'center'});return;
 case 'accept':decide('apply');return;
 case 'verified':decide('verified');return;
 case 'skip':decide('skip');return;
 case 'custom':modal('Editar sugestão',`<p>Trocar o trecho <b>${esc(h.from)}</b> apenas nesta ocorrência.</p><label>Nova redação<input maxlength="250" type="text" id="rep" value="${esc(h.to??h.from)}"></label>${btn('Aplicar edição','replace','primary','check')}`);return;
 case 'replace':{
  const x=$('#rep').value.trim(); if(!x||x===h.from)return err('Digite um texto diferente ou selecione Manter.');
  closeDialog();decide('apply',x);return
 }
 case 'undo':if(o.status===4&&o.log.length){const v=o.log.pop();pick=pending(o).hits.findIndex(r=>r.key===v.key);mode=0;dirty=true;draw();notice('Última decisão desfeita.')}return;
 case 'new':makeForm();return;
 case 'manual':makeForm(o);return;
 case 'create':{
  const title=$('#title').value.trim(),t=$('#bodytext').value.replace(/\r\n?/g,'\n').normalize('NFC');
  if(!title||!t.trim()||t.length>50000)return err('Preencha o título e o texto dentro do limite.');
  if(data.orders.length>=120)return err('O limite da sessão é de 120 pedidos.');
  const r=newOrder(++data.serial,title,+$('#area').value,+$('#kind').value,t,0,data.rules,$('#due').value);if(sourceId)r.source=sourceId;data.orders.unshift(r);active=r.id;dirty=true;view='queue';filter=0;draw(true);detail(r);return
 }
 case 'choose':{
  if(o.status!==2||![1,2].includes(i))return;
  o.choice=i;if(!transition(o,10))return;dirty=true;view='queue';filter=0;draw(true);detail(o);return;
 }
 case 'stage':{
  if(i===2){let v=$('#amount').value.trim(),due=$('#due').value;if(!/^\d{1,7}(?:[.,]\d{1,2})?$/.test(v)||Number(v.replace(',','.'))<=0||!due||due<dt(0))return err('Confira o preço e escolha uma data a partir de hoje.');o.quote=Number(v.replace(',','.'));o.deadline=due}
  if(i===8){o.reason=$('#reason').value.trim();if(!o.reason)return err('Informe o motivo da recusa.')}
  if(i===6&&!$('#qa').checked)return err('Faça a conferência antes de preparar a entrega.');
  if(!transition(o,i)){notice('Confira as pendências antes de avançar.');return}
  dirty=true;closeDialog();filter=i>=7&&i<=9?4:0;view='queue';draw(true);openOrder(o);return
 }
 case 'refuse':modal('Recusar serviço',`<label>Motivo da recusa<textarea maxlength="500" id="reason" placeholder="Ex. Prazo incompatível com a extensão do trabalho."></textarea></label><div class="row right">${btn('Voltar','detail','bare')}${btn('Confirmar recusa','stage:8','danger')}</div>`);return;
 case 'log':modal('Histórico de decisões',`<p>${code(o)} · ${o.log.length} decisão(ões) nesta versão</p><div class="logbody"><ul class="list">${o.log.map(r=>'<li><span class="category c'+r.cat+'">'+themes[r.cat]+'</span> '+esc(r.from)+(r.op==='apply'?' → <b>'+esc(r.to)+'</b>':r.op==='verified'?' · conferido':' · mantido')+'</li>').join('')||'<li>Nenhuma decisão ainda.</li>'}</ul></div>${btn('Baixar relatório','report','soft','down')}${o.status!==4?btn('Voltar ao pedido','detail','bare','prev'):''}`);return;
 case 'rule':modal('Nova preferência',`<label>Área de estudo<select id="ra">${opt(subjects,o.area)}</select></label><p>Use termos de teste sem nomes próprios nem informações de clientes. A busca distingue maiúsculas e minúsculas.</p><label>Forma encontrada<input type="text" id="from" maxlength="45"></label><label>Forma preferida<input type="text" id="to" maxlength="45"></label>${btn('Adicionar ao glossário','addrule','primary','plus')}`);return;
 case 'addrule':addRule($('#from').value.trim(),$('#to').value.trim(),+$('#ra').value);return;
 case 'confirm':{
  let r=proposals[i];if(!r?.eligible)return;modal('Aprovar preferência',`<p>Na área de ${subjects[r.area]}, sugerir <b>${esc(r.b)}</b> no lugar de <b>${esc(r.a)}</b>.</p><p>Confira se os pedidos representam fontes independentes. Remova identificadores e termos exclusivos de um cliente antes de aprovar.</p>${btn('Aprovar para esta área','cons:'+i,'primary','check')}`);return
 }
 case 'cons':{let r=proposals[i];if(r?.eligible)addRule(r.a,r.b,r.area);return}
 case 'delrule':data.rules.splice(i,1);dirty=true;draw();notice('Preferência removida para novos trabalhos.');return;
 case 'export':returnDetail=$('#dlg').open;showExport(o);return;
 case 'tracked':case 'clean':save(word(o,a==='tracked'),code(o)+(a==='tracked'?'-alteracoes':'-limpo')+'.docx');return;
 case 'plain':save(corrected(o),code(o)+'-revisado.txt');return;
 case 'report':save(report(o),code(o)+'-decisoes.txt');return;
 case 'storage':modal('Sessão local',`<p>A sessão fica na memória desta aba. Para retomar o trabalho, baixe a cópia e abra-a aqui na próxima vez.</p><p class="hint note">O JSON contém todos os textos, pedidos, motivos e preferências sem criptografia. Use apenas dados fictícios neste protótipo.</p>${btn('Baixar sessão (.json)','backup','primary','down')}<label>Reabrir uma sessão salva<input type="file" accept=".json,application/json" id="load"></label><span id="preview" class="muted"></span>${btn('Substituir sessão atual','restore','','file','disabled id="restore"')}`);return;
 case 'backup':save(JSON.stringify({...data,format:'formatation-piloto-1'}),'formatation-sessao.json','application/json');dirty=false;return;
 case 'restore':if(draft){data=draft;draft=null;dirty=false;active=data.orders[0].id;view='queue';filter=5;closeDialog();draw(true);notice('Sessão restaurada.')}return;
 case 'help':if(view==='article'){modal('Da dissertação ao artigo','<p>Use uma cópia de teste. Escolha o idioma da fonte, o recorte e a extensão aproximada. Os títulos de capítulos ajudam o motor a distribuir os trechos.</p><p>Leia as origens, confira as sugestões e use Conferência para revisar lacunas. Salve o projeto em JSON para retomar as alterações. O Word exportado inclui o texto e os elementos posicionados. Para um PDF, abra Figuras e tabelas e recorte a região da página original.</p><p>O motor não consulta bases externas nem verifica a veracidade científica. Um PDF de imagens precisa de OCR antes da importação.</p>');return}modal('Como experimentar',`<p><b>1. Pedidos</b> · Use FMT-0085 para aceitar ou recusar o serviço. Simule a escolha do orçamento, o envio do comprovante e a aprovação do Pix. Use somente dados fictícios.</p><p><b>2. Revisão</b> · Selecione trechos destacados, aplique ou edite a sugestão, mantenha o original ou confirme um alerta. Decida todos os itens para avançar.</p><p><b>3. Memória</b> · Repita uma correção nos pedidos FMT-0084 e FMT-0083. Avalie a preferência sugerida e decida se ela vale para trabalhos futuros.</p><p><b>4. Sessão</b> · Exporte um JSON para retomar o trabalho ou gere um DOCX a partir do texto simples. Use somente exemplos sem dados confidenciais.</p><div class="hint">Regras limitadas de PT-BR, títulos de seção e padrões de frase. O piloto não usa IA generativa nem faz análise semântica completa. Funciona localmente, inclusive sem internet.</div>${btn('Entendi','close','primary')}`);return
 }
});
document.addEventListener('change',async e=>{
 const el=e.target;if(!['txt','load'].includes(el.id))return;let file=el.files[0];if(el.id==='load'){draft=null;$('#restore').disabled=true;$('#preview').textContent=''}
 if(!file)return;
 try{
 if(el.id==='txt'){
 if(!/\.txt$/i.test(file.name)||file.size>200000)throw Error('Escolha um arquivo TXT de até 50 mil caracteres.');
 const t=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()).replace(/\r\n?/g,'\n');
 if(t.length>50000||t.includes('\x00'))throw Error('O texto excede o limite ou contém caracteres inválidos.');
 $('#bodytext').value=t;if(!$('#title').value)$('#title').value=file.name.slice(0,-4).slice(0,140)
 }else{
 if(file.size>15000000)throw Error('Arquivo de sessão acima de 15 MB.');
 draft=validateSession(JSON.parse(await file.text()));$('#restore').disabled=false;$('#preview').textContent=draft.orders.length+' pedido(s) prontos para abrir. Guarde uma cópia do trabalho atual antes de substituí-lo.'
 }
 err('');
 }catch(x){if($('#error'))err('Não foi possível abrir o arquivo. '+x.message)}
});
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
draw(true);
