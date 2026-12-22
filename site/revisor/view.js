const $=q=>document.querySelector(q),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const icons={book:'M4 4h6l2 2 2-2h6v16h-6l-2 1-2-1H4z M12 6v15',queue:'M3 5h18v14H3z M3 13h5l1 2h6l1-2h5',pen:'M4 16 16 4l4 4L8 20l-5 1z M13 7l4 4 M14 20h7',plus:'M5 12h14M12 5v14',local:'M5 3h14v13H5z M2 20h20 M9 10l2 2 4-5',help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M9 9a3 3 0 1 1 5 2.3c-1.8 1.3-2 1.4-2 2.7M12 17h.01',check:'M4 12l5 5L20 6',close:'M6 6l12 12M18 6 6 18',prev:'M15 6 9 12l6 6',next:'M9 6l6 6-6 6',arrow:'M3 12h17M14 6l6 6-6 6',undo:'M9 5 3 11l6 6 M4 11h11q6 0 6 7',down:'M12 3v12M6 9l6 6 6-6M4 17v4h16v-4',clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 6v6l4 2',file:'M5 3h9l5 5v13H5z M14 3v6h5 M9 13h6 M9 17h4'};
const ic=n=>n?`<svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[n]}"/></svg>`:'';
function btn(label,a,cls='',icon='',attr=''){return `<button type="button" data-a="${a}" class="${cls}" ${attr}>${ic(icon)}${label}</button>`}
const code=o=>'FMT-'+String(o.id).padStart(4,'0'),date=d=>d?d.split('-').reverse().join('/'):'A combinar';
const badge=s=>`<span class="pill ${s===7?'ok':[0,2,6,8,9].includes(s)?'warn':''}"><i class="dot"></i>${labels[s]}</span>`,opt=(arr,v=0)=>arr.map((x,i)=>`<option value="${i}" ${v===i?'selected':''}>${esc(x)}</option>`).join('');
const dt=k=>{let d=new Date();d.setDate(d.getDate()+k);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const demoText=`Introdução
Este estudo avalia a resistencia à punção de lajes lisas de concreto armado. A análise considera a posição dos conectores em relação ao pilar.

Materiais e métodos
Foram ensaiadas seis lajes com o objetivo de avaliar a contribuição da armadura de cizalhamento. A resistência média do concreto foi de 35 MPa.

Resultados
Os resutados indicam que a carga de ruptura aumentou de 180 kN para 207 kN. O aumento foi de 15% na série estudada.

Conclusão
A configuração ensaiada sempre garante maior resistência à punção.`;
function demo(){
 const a=newOrder(84,'Punção em lajes lisas',0,0,demoText,4,[],dt(3)),b=newOrder(85,'Indicadores de saúde coletiva',1,2,'O estudo transversal estimou a prevalencia de sintomas na população. A exposição causou o desfecho.',0,[],dt(5)),c=newOrder(83,'Inspeção de pontes de concreto',0,2,'A resistencia ao cizalhamento foi estimada a partir dos dados disponíveis. A equipe avaliou a a evolução das fissuras.',3,[],dt(4));
 a.events=labels.slice(0,5);a.quote=180;c.events=labels.slice(0,4);c.quote=220;
 return {orders:[a,b,c],rules:[],serial:85}
}
let data=demo(),active=84,view='editor',mode=0,pick=0,filter=0,popupTimer,loc=[],dirty=false;
const selected=()=>data.orders.find(o=>o.id===active);
function notice(text){$('#msg').textContent=text;clearTimeout(popupTimer);popupTimer=setTimeout(()=>$('#msg').textContent='',3900)}
function modal(title,body){
 const d=$('#dlg');d.innerHTML=`<div class="split"><h2 id="dh">${esc(title)}</h2>${btn('','close','bare small','close','aria-label="Fechar"')}</div><div class="stack">${body}<p class="danger" id="error" role="alert"></p></div>`;d.setAttribute('aria-labelledby','dh');if(!d.open)d.showModal()
}
const err=t=>{$('#error').textContent=t};
const words=t=>(t.match(/[\p{L}\p{N}]+(?:[-.,][\p{L}\p{N}]+)*/gu)||[]).length;
function draw(reset=false){
 let o=selected();
 if(!o||o.status!==4&&view==='editor')view='queue';
 $('#bar').innerHTML=`<div class="brand"><span class="symbol" aria-hidden="true">¶</span>formatation</div><nav aria-label="Área administrativa" class="nav">${btn('Pedidos <span class="num">'+data.orders.filter(a=>a.status<7||a.status>=10).length+'</span>','queue',view==='queue'?'on':'','queue')}${btn('Revisão','editor',view==='editor'?'on':'','pen')}${btn('Artigo','article',view==='article'?'on':'','file')}${btn('Memória','mem',view==='mem'?'on':'','book')}</nav><div class="row"><span class="net">${ic('local')}<span class="caption">Motor local</span></span>${view==='article'?paperButton('Projetos','open-project','small'):btn('Sessão','storage','small','file')}${btn('','help','bare small','help','aria-label="Ajuda"')}</div>`;
 const scr=$('.paper')?.scrollTop||0;
 $('#app').innerHTML=(view==='queue'?queue():view==='mem'?memory():view==='article'?articleView():editor(o))+`<footer class="split"><span>Protótipo local · Dados de exemplo · Sem acesso aos pedidos reais</span>${view==='article'?paperButton('Licença do leitor PDF','license','link'):btn('Salvar ou reabrir sessão','storage','link','down')}</footer>`;
 if(typeof history!=='undefined'&&typeof location!=='undefined'&&(view==='article'||location.hash==='#artigo')){
  try{history.replaceState(null,'',view==='article'?'#artigo':location.pathname+location.search)}catch{}
 }
 if(reset)window.scrollTo(0,0);
 const box=$('.paper'),m=$('.focus');
 if(box&&!reset)box.scrollTop=scr;
 if(m&&box){let r=m.getBoundingClientRect(),b=box.getBoundingClientRect();if(r.top<b.top+5||r.bottom>b.bottom-8)box.scrollTop+=r.top-b.top-box.clientHeight*.35}
}
function queue(){
 const names=['Em aberto','Triagem','Elaboração','Entrega','Encerrados','Todos','Pix ('+data.orders.filter(o=>o.status===11).length+')'];
 const list=data.orders.filter(o=>[o.status<7||o.status>=10,o.status<=2,[3,4].includes(o.status),[5,6].includes(o.status),o.status>=7&&o.status<=9,true,o.status>=10][filter]).sort((a,b)=>a.status-b.status||b.id-a.id);
 return `<div class="top split"><div class="lead"><p class="eyebrow">Administração / Fluxo editorial</p><h1>Pedidos</h1><p class="meta">Escolha um trabalho para conferir o escopo, decidir ou retomar a revisão.</p></div><div class="row">${btn('Novo pedido','new','primary','plus')}</div></div><div class="split space"><div class="tabs">${names.map((n,i)=>btn(n,'filter:'+i,i===filter?'active':'')).join('')}</div><span class="meta">${list.length} de ${data.orders.length} pedidos</span></div><section class="panel">${list.map(o=>`<article class="sheetrow"><div><span class="mono muted">${code(o)}</span><h3>${esc(o.title)}</h3><small>${subjects[o.area]} · ${words(o.text)} palavras</small></div><div>${badge(o.status)}</div><div><small>${o.status<=1?'Prazo solicitado':'Prazo'}</small><strong>${date(o.deadline)}</strong></div>${btn(actions[o.status],'order:'+o.id,o.status===4?'primary':'','next')}</article>`).join('')||'<div class="center muted">Nenhum pedido nesta etapa.</div>'}</section><div class="hint space">O envio de orçamentos, a resposta do cliente e a publicação são simulados. Use apenas exemplos sem dados confidenciais.</div>`
}
function detail(o){
 const s=o.status;
 const history=`<details><summary>Histórico do pedido</summary><ol class="list">${o.events.map((e,i)=>'<li><small>'+(i+1)+' · </small>'+esc(e)+'</li>').join('')}</ol></details>`;
 let body=`${badge(s)}<h3 class="break">${esc(o.title)}</h3><p class="muted">${subjects[o.area]} · ${formats[o.kind]} · PT-BR<br>${words(o.text)} palavras · ${o.text.length} caracteres com espaços · ${(o.text.length/2100).toFixed(2).replace('.',',')} lauda(s)</p>`;
 if(s===3)body+=`<div class="box scroller" style="white-space:pre-wrap">${esc(o.text)}</div>`;
 if(s!==1)body+=`<p>${o.quote?'Preço fixo de '+o.quote.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})+' · ':''}Prazo ${date(o.deadline)}</p>`;
 if(s===0)body+=' <p>Ao aceitar o serviço, você poderá propor preço e prazo. O cliente ainda precisará aprovar.</p><div class="row">'+btn('Aceitar serviço','stage:1','primary','check')+btn('Recusar serviço','refuse','danger')+'</div>';
 if(s===1)body+=`<p>Estimativa por produção · ${money(o.production)}</p><div class="pair"><label>Preço fixo em R$<input id="amount" type="text" inputmode="decimal" placeholder="Ex. 180,00"></label><label>Data de entrega<input id="due" type="date" min="${dt(0)}" value="${o.deadline||dt(4)}"></label></div>${btn('Simular envio do orçamento','stage:2','primary','arrow')}`;
 if(s===2)body+='<div class="hint">Área do cliente · Escolha uma proposta de teste. Nenhum valor será cobrado.</div><div class="row">'+btn('Fixo · '+money(Math.round(o.quote*100)),'choose:1','primary')+btn('Por produção · '+money(o.production),'choose:2','soft')+btn('Simular recusa','stage:9','danger')+'</div>';
 if([10,11,12,13].includes(s))body+='<p class="box"><b>'+(o.choice===1?'Preço fixo':'Por produção')+' · '+money(o.choice===1?Math.round(o.quote*100):o.production)+'</b><br>Simulação sem banco, chave, comprovante real ou cobrança.</p>';
 if(s===10||s===13)body+='<p>O trabalho está bloqueado até a aprovação do Pix.</p>'+btn(s===13?'Simular reenvio do comprovante':'Simular envio do comprovante','stage:11','primary');
 if(s===11)body+='<p class="hint">Notificação ao administrador · Um comprovante fictício aguarda conferência.</p><div class="row">'+btn('Aprovar Pix de teste','stage:12','primary','check')+btn('Recusar comprovante','stage:13','danger')+'</div>';
 if(s===12)body+='<p class="hint">Pix aprovado · Código de teste <b>TESTE-'+code(o)+'</b>. Agora o cliente pode enviar o trabalho fictício.</p>'+btn('Simular envio do trabalho','stage:3','primary','file');
 if(s===3)body+=`<div class="box scroller" style="white-space:pre-wrap">${esc(o.text)}</div>`;
 if(s!==1)body+=`<p>${o.quote?'Preço fixo de '+o.quote.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})+' · ':''}Prazo ${date(o.deadline)}</p>`;
 if(s===0)body+=' <p>Ao aceitar o serviço, você poderá propor preço e prazo. O cliente ainda precisará aprovar.</p><div class="row">'+btn('Aceitar serviço','stage:1','primary','check')+btn('Recusar serviço','refuse','danger')+'</div>';
 if(s===1)body+=`<p>Estimativa por produção · ${money(o.production)}</p><div class="pair"><label>Preço fixo em R$<input id="amount" type="text" inputmode="decimal" placeholder="Ex. 180,00"></label><label>Data de entrega<input id="due" type="date" min="${dt(0)}" value="${o.deadline||dt(4)}"></label></div>${btn('Simular envio do orçamento','stage:2','primary','arrow')}`;
 if(s===2)body+='<div class="hint">Simulação da área do cliente. No portal, somente o titular do pedido confirma esta proposta.</div><div class="row">'+btn('Simular aprovação','stage:3','primary','check')+btn('Simular recusa','stage:9','danger')+'</div>';
 if(s===3)body+=btn('Iniciar elaboração','stage:4','primary','pen');
 if(s===4)body+=btn('Continuar revisão','editor','primary','pen');
 if(s>=5&&s<=7)body+=`<details open><summary>Versão revisada</summary><div class="box scroller space" style="white-space:pre-wrap">${esc(corrected(o))}</div></details><div class="row">${btn('Baixar arquivos','export','soft','down')}${btn('Decisões','log','bare','clock')}</div>`;
 if(s===5)body+=`<label class="checkline"><input id="qa" type="checkbox">Conferi os números, as unidades, as referências e as decisões editoriais.</label><div class="row">${btn('Preparar entrega','stage:6','primary','check')}${btn('Voltar à revisão','stage:4','bare')}</div>`;
 if(s===6)body+='<p class="hint">O pacote está pronto neste dispositivo. Uma entrega real depende da confirmação do portal.</p><div class="row">'+btn('Simular entrega','stage:7','primary','check')+btn('Conferir de novo','stage:5','bare')+'</div>';
 if(s===7)body+='<p class="hint">Ciclo simulado concluído. Nenhum arquivo foi enviado.</p>';
 if(s===8)body+='<p class="box">Motivo registrado · '+esc(o.reason)+'</p>';
 modal('Pedido '+code(o),body+history)
}
function renderPaper(o){
 if(mode!==0)return formatted(esc(mode===1?o.text:corrected(o)));
 let p=0,out='';
 const parts=[...loc.filter(x=>x.at>=0),...o.log.filter(x=>x.op==='apply')].sort((a,b)=>a.at-b.at);
 for(const h of parts){
  out+=esc(o.text.slice(p,h.at));let i=loc.indexOf(h);
  out+=i===-1?'<ins>'+esc(h.to)+'</ins>':btn(esc(h.from),'pick:'+i,'mark c'+h.cat+(i===pick?' focus':''),'','aria-label="'+themes[h.cat]+' · '+esc(h.from)+'"');p=h.end
 }
 return formatted(out+esc(o.text.slice(p)))
}
function formatted(html){return html.split('\n').filter(l=>l.trim()).map(l=>isHead(l.replace(/<[^>]*>/g,''))?'<h3>'+l+'</h3>':'<p>'+l+'</p>').join('')}
function editor(o){
 const p=pending(o);loc=p.hits;pick=Math.max(0,Math.min(pick,loc.length-1));
 const current=loc[pick],n=loc.length,total=n+o.log.length;
 return `<div class="top split"><div class="lead"><div class="spread"><span class="eyebrow">${code(o)} / Revisão</span>${badge(4)}</div><h1>${esc(o.title)}</h1><p class="meta">${subjects[o.area]} &nbsp;·&nbsp; ${formats[o.kind]} &nbsp;·&nbsp; PT-BR &nbsp;·&nbsp; Prazo ${date(o.deadline)}</p></div><div class="row">${btn('Exportar','export','','down')}${btn('Conferir versão','stage:5','primary','check',n||p.capped?'disabled title="Decida todas as sugestões antes da conferência"':'')}</div></div>
 ${p.capped?'<p class="hint note space">Mais de 400 ocorrências. Divida o texto em partes para liberar a conferência.</p>':''}
 <div class="grid"><section class="panel"><div class="toolbar split"><div class="tabs">${['Marcações','Original','Revisado'].map((a,i)=>btn(a,'mode:'+i,i===mode?'on':'')).join('')}</div>${btn('Nova versão','manual','link','pen')}</div>
 <div class="paper" tabindex="0" aria-label="Texto do manuscrito">${renderPaper(o)}</div><div class="split paperfooter"><span>${words(corrected(o))} palavras · ${corrected(o).length} caracteres</span>${btn('Histórico ('+o.log.length+')','log','link','clock')}</div></section>
 <aside class="side"><section class="panel"><div class="sideHead"><div class="split"><h2>${n===1?'1 sugestão':n+' sugestões'}</h2><span class="mono muted">${o.log.length} / ${total} decisões</span></div><div class="track"><i style="width:${total?o.log.length/total*100:100}%"></i></div></div>
 ${current?issue(current):`<div class="issue stack"><h3>${p.capped?'Divida o manuscrito':'Pronto para conferir'}</h3><p>Revise o texto integralmente. As regras locais cobrem apenas os casos previstos.</p>${p.capped?btn('Nova versão','manual','primary','pen'):btn('Conferir versão','stage:5','primary','check')}</div>`}
 <div class="scroller">${loc.map((h,i)=>i===pick?'':btn(`<i class="dot"></i><span class="item">${esc(h.at<0?h.title:h.from)}</span><span class="meta">${themes[h.cat]}</span>${ic('next')}`,'pick:'+i,'chooser c'+h.cat)).join('')}</div></section>
 <div class="split">${btn('Desfazer','undo','bare small','undo',o.log.length?'':'disabled')}${btn('Sobre as regras','help','bare small','help')}</div></aside></div>`
}
function issue(h){
 return `<div class="issue c${h.cat}"><div class="split"><span class="category"><i class="dot"></i>${themes[h.cat]}</span><div class="spread"><small>${pick+1} de ${loc.length}</small>${btn('','prev','arrow','prev','aria-label="Anterior"')}${btn('','next','arrow','next','aria-label="Próxima"')}</div></div><h3>${h.title}</h3>
 <div class="oldnew">${h.to!==null?'<del>'+esc(h.from)+'</del>'+ic('arrow')+'<ins>'+esc(h.to)+'</ins>':'<span>'+esc(h.from)+'</span>'}</div><p>${esc(h.why)}</p>
 <div class="row">${h.to!==null?btn('Aplicar','accept','primary','check'):btn('Conferido','verified','primary','check')}${btn('Manter','skip')}${btn('Editar',h.at<0?'manual':'custom','bare','pen')}</div></div>`
}
let proposals=[];
function memory(){
 proposals=candidates(data.orders).filter(r=>!data.rules.some(x=>x.area===r.area&&x.a===r.a&&x.b===r.b));
 const row=(r,i,active)=>`<div class="wordRow"><div><p><b>${esc(r.a)}</b> → <b>${esc(r.b)}</b></p><small>${subjects[r.area]}${active?'':' · '+r.n+' pedido(s) · '+r.yes+' aceita(s) · '+r.no+' rejeitada(s)'}</small></div>${active?btn('Remover','delrule:'+i,'small danger'):r.eligible?btn('Consolidar','confirm:'+i,'small primary'):`<span class="pill warn">Em observação</span>`}</div>`;
 return `<div class="top split"><div class="lead"><p class="eyebrow">Administração / Aprendizado</p><h1>Memória editorial</h1><p class="meta">As preferências aprovadas serão sugestões em novos pedidos da mesma área.</p></div>${btn('Adicionar preferência','rule','primary','plus')}</div>
 <div class="grid"><div class="stack"><section class="panel pad stack"><h2>Correções recorrentes</h2>${proposals.length?proposals.map((r,i)=>row(r,i,false)).join(''):'<p class="muted">Aplique uma correção de grafia ou terminologia para iniciar a contagem. Os pedidos FMT-0084 e FMT-0083 compartilham termos.</p>'}</section><section class="panel pad stack"><h2>Glossário aprovado</h2>${data.rules.length?data.rules.map((r,i)=>row(r,i,true)).join(''):'<p class="muted">Nenhuma preferência consolidada.</p>'}</section></div><aside class="panel pad stack"><h3>Como uma regra é criada</h3><p>O protótipo agrupa pares de grafia por área e conta as decisões. Ele pede sua confirmação após duas aceitações em pedidos distintos e pelo menos 80% de aceitação.</p><p>Você pode remover preferências. Cada pedido preserva o glossário que recebeu ao ser criado.</p><div class="hint">A memória usa regras locais e contagens. Ela não treina um modelo de linguagem. Salve a sessão antes de fechar o arquivo.</div></aside></div>`
}
