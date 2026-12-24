const exampleDissertation=String.raw`Resistência à punção de lajes lisas de concreto armado com conectores
Palavras-chave: punção; lajes lisas; concreto armado; conectores
1 INTRODUÇÃO
A punção pode limitar a resistência das ligações entre lajes lisas e pilares [1]. Ainda são escassos os dados sobre o efeito do espaçamento dos conectores na configuração investigada.
1.1 Objetivo
O objetivo desta dissertação foi avaliar a influência do espaçamento dos conectores na resistência à punção de lajes lisas de concreto armado.
1.2 Revisão da literatura
A distribuição da armadura transversal influencia o mecanismo de ruptura [1].
2 PROGRAMA EXPERIMENTAL
Foram ensaiadas seis lajes de concreto armado com espessura de 120 mm.
A resistência média à compressão do concreto foi de 35 MPa. Os corpos de prova foram divididos em duas séries de três lajes. A série A foi adotada como referência. Na série B, o espaçamento dos conectores foi reduzido. A carga foi aplicada em incrementos até a ruptura.
A diferença relativa entre as cargas médias foi calculada pela expressão:
\[\Delta=\frac{P_B-P_A}{P_A}\times 100\]
onde \(P_A\) e \(P_B\) representam as cargas médias das séries A e B, respectivamente.
3 RESULTADOS
A carga média de ruptura aumentou de 180 kN na série A para 207 kN na série B. Foi observado que a diferença relativa entre as séries foi de 15%. A ruptura ocorreu por punção nas seis lajes ensaiadas.
A Tabela 1 e a Figura 1 apresentam as cargas médias de ruptura das duas séries.
Tabela 1 – Cargas médias de ruptura por série
Figura 1 – Carga média de ruptura das lajes de cada série
4 DISCUSSÃO
A maior carga de ruptura da série B pode estar associada à distribuição dos conectores na região do pilar. O número reduzido de ensaios limita a extrapolação dos resultados para outras geometrias.
5 CONCLUSÕES
Nas condições ensaiadas, a redução do espaçamento dos conectores aumentou a resistência média à punção sem alterar o modo de ruptura.
REFERÊNCIAS
[1] REFERÊNCIA FICTÍCIA. Demonstração de vínculo entre uma chamada e a bibliografia. Material de teste, sem validade científica.`;
const freshArticle=()=>({raw:'',filename:'',note:'O texto é processado neste dispositivo.',opts:{title:'',focus:'',area:0,lang:'pt',type:'original',target:1400,polish:false},media:[],imported:null,result:null,section:'abstract',tab:'sources',step:'source',changed:false,undo:[],pending:false});
let paperState=freshArticle();
const paperButton=(text,cmd,style='',extra='')=>`<button type="button" data-art="${cmd}" class="${style}" ${extra}>${text}</button>`;
const formatCount=n=>n.toLocaleString('pt-BR');
const counted=(n,singular,plural=singular+'s')=>formatCount(n)+' '+(n===1?singular:plural);
const checkCount=n=>counted(n,'ponto')+' de conferência';
const progressArticle=s=>{if($('#art-error'))$('#art-error').textContent=s;else notice(s)};
function articleStart(){
 const st=paperState,opt0=st.opts;
 return `<div class="art"><div class="top split art-title"><div><p class="eyebrow">Autoria científica · Motor local</p><h1>Da dissertação ao artigo</h1><p class="meta">Selecione um recorte da pesquisa e confira a origem de cada trecho.</p></div><div class="row">${st.result?paperButton('Voltar ao rascunho','back','soft'):''}${paperButton('Abrir projeto','open-project','')}</div></div>
 <div class="workgrid">
 <section class="panel pad stack">
 <div class="formline"><h2>Texto de origem</h2>${paperButton('Usar exemplo fictício','sample','link')}</div>
 <label class="picker"><span>${ic('file')} Selecionar dissertação</span><small>DOCX, PDF com texto, TXT ou Markdown · até 50 MB</small><input type="file" id="art-file" accept=".pdf,.docx,.txt,.md"></label>
 <div class="filespec"><b id="art-file-name">${esc(st.filename)}</b><p id="art-file-info" class="smallprint">${esc(st.note)}</p>${st.filename==='Exemplo fictício · Lajes lisas.docx'?paperButton('Baixar Word do exemplo','sample-file','link'):''}</div>
 <label>${st.imported?"Texto extraído da fonte":"Ou cole o texto aqui"}<textarea id="art-source" ${st.imported?'readonly':''} maxlength="1200000" spellcheck="false" placeholder="Inclua os títulos das seções, o objetivo, os métodos, os resultados e as referências.">${esc(st.raw)}</textarea></label>
 <div class="formline"><span class="smallprint" id="art-length">${formatCount(st.raw.length)} de 1.200.000 caracteres</span>${paperButton('Limpar fonte','clear','bare small')}</div>
 </section>
 <aside class="panel pad stack">
 <h2>Plano do artigo</h2>
 <label>Título provisório (opcional)<input id="art-title" maxlength="240" value="${esc(opt0.title)}" placeholder="Usar somente o título da fonte"></label>
 <label>Recorte da pesquisa (opcional)<input id="art-focus" maxlength="160" value="${esc(opt0.focus)}" placeholder="Ex. Punção e espaçamento dos conectores"></label>
 <div class="pair"><label>Área de estudo<select id="art-area">${opt(subjects,opt0.area)}</select></label>
 <label>Idioma da fonte<select id="art-lang"><option value="pt" ${opt0.lang==='pt'?'selected':''}>Português</option><option value="en" ${opt0.lang==='en'?'selected':''}>Inglês</option></select></label></div>
 <div class="pair"><label>Estrutura<select id="art-type"><option value="original">Artigo original</option><option value="review" ${opt0.type==='review'?'selected':''}>Revisão de literatura</option></select></label>
 <label>Meta de palavras<select id="art-target">${[600,1000,1400,2200,3000,4500].map(n=>'<option '+(n===opt0.target?'selected':'')+' value="'+n+'">'+formatCount(n)+'</option>').join('')}</select></label></div>
 <div class="sourceRule"><b>Trechos do original</b><p>A montagem mantém a redação e a sequência dos trechos. Se faltar contexto, o motor deixa a passagem de fora. Aplique correções somente depois de conferir a fonte.</p></div>
 <p class="smallprint">Importe equações, figuras e tabelas do Word ou recorte a página do PDF. Após elaborar o artigo, use Revisão com IA para conferir a estrutura e a coesão.</p>
 <p role="status" id="art-error"></p>
 ${paperButton('Elaborar artigo','generate','primary wide')}
 <details><summary>Como usar sem internet</summary><p class="smallprint">Baixe o revisor completo e abra o HTML no navegador. Salve o projeto de artigo em JSON para retomar o trabalho. Os dados da aba não são armazenados automaticamente. A tradução e a reescrita por IA dependem de recursos já instalados.</p></details>
 </aside></div></div>`;
}
function articleDraft(){
 const s=paperState,r=s.result,k=s.section;
 return `<div class="art"><div class="top split"><div><p class="eyebrow">Artigo · ${esc(subjects[s.opts.area])} · ${s.opts.lang==='en'?'EN':'PT-BR'}</p><h1>Rascunho do artigo</h1><p class="meta" id="art-stat">${articleStatus()}</p></div>
 <div class="row tbtns">${paperButton('Revisão com IA','audit','soft')}${paperButton('Fonte e recorte','source')}${paperButton('Salvar projeto','save-project')}${paperButton('Exportar artigo','export','primary')}</div></div>
 <nav class="navsec" aria-label="Seções do artigo">${articleKeys.map(key=>paperButton(esc(r.names[key]),'section:'+key,(key===k?'chosen ':'')+(r.output[key]?'':'emptysec'),'aria-pressed="'+(key===k)+'"')).join('')}</nav>
 <div class="workgrid"><section class="panel"><div class="pad stack">
 <label>Título do artigo<textarea rows="2" id="art-title-final" maxlength="280" class="article-title" spellcheck="false">${esc(r.title)}</textarea></label>
 <div class="formline"><h2 class="subhead">${esc(r.names[k])}</h2><span class="smallprint" id="art-count">${counted(words(r.output[k]),'palavra')}</span></div>
 ${k!=='references'?'<div class="row">'+paperButton('Inserir ou editar equação','equation','soft small')+paperButton('Estrutura da seção','audit-this','link small')+'</div>':''}
 <textarea id="art-body" lang="${s.opts.lang==='pt'?'pt-BR':'en'}" spellcheck="false" maxlength="80000" aria-label="Texto da seção" placeholder="Não há material suficiente nesta seção. Use Pesquisar na fonte para localizar o trecho completo.">${esc(r.output[k])}</textarea>
 ${k==='abstract'?'<label>Palavras-chave<input id="art-key" maxlength="480" value="'+esc(r.keywords)+'"></label>':''}
 </div><div id="eq-render">${mathPreviewPanel(r.output[k])}</div><div id="art-visuals">${mediaSummary(s)}</div><div class="formline artfoot">${paperButton('Desfazer','undo','small','id="art-undo" '+(s.undo.length?'':'disabled'))}${paperButton('Ler artigo inteiro','read','link')}${k==='references'?paperButton('Conferir referências','refs'):paperButton('Reescrita e tradução','ai','soft')}</div></section>
 <aside class="side"><div class="panel"><div class="tabs">${[['sources','Origem'],['review','Revisão'],['checks','Conferência']].map(([key,label])=>paperButton(label,'tab:'+key,s.tab===key?'on':'','aria-pressed="'+(s.tab===key)+'"')).join('')}</div>
 <div id="art-side">${articleSidebar()}</div>
 </div><p class="smallprint filespec">Fonte · ${esc(s.filename||'Texto colado')} · ${formatCount(s.raw.length)} caracteres</p></aside></div></div>`;
}
function articleStatus(){
 const s=paperState,r=s.result;
 const count=articleKeys.filter(k=>k!=='references').reduce((n,k)=>n+words(r.output[k]),0);
 return counted(count,'palavra')+' sem referências · '+articleKeys.filter(k=>r.output[k].trim()).length+' de '+articleKeys.length+' seções preenchidas';
}
function positionLabel(x){return [x.page?'Pág. '+x.page+(x.pageEnd?'–'+x.pageEnd:''):'','Linha '+x.line+(x.endLine>x.line?'–'+x.endLine:''),x.chapter].filter(Boolean).join(' · ')}
let articleSuggestions=[];
function articleSidebar(){
 const s=paperState,r=s.result,k=s.section,body=r.output[k];
 if(s.tab==='sources'){
  const entries=r.picks[k];
  return `<div class="artitem"><b>${entries.length} ${entries.length===1?'trecho de origem':'trechos de origem'}</b><p class="smallprint">${r.initial[k]!==body?'A seção foi editada. As origens mostram a seleção inicial e os trechos adicionados.':'Confira a redação e os dados no texto extraído.'}</p><div class="row">${paperButton('Pesquisar na fonte','search','soft small')}</div></div>
   ${transitionView(s)}<div class="artlist">${entries.slice(0,100).map(x=>'<div class="artitem"><span class="mono">'+esc(positionLabel(x))+'</span><p>'+renderedText(x.original||x.text)+'</p>'+(x.original&&x.original!==x.text?'<p class="smallprint">Expressão adaptada no rascunho.</p>':'')+'</div>').join('')||'<div class="artitem">Nenhum trecho selecionado. Consulte a fonte antes de completar a seção.</div>'}</div>`;
 }
 if(s.tab==='review'){
   articleSuggestions=k==='references'?[]:reviewSection(body,s.opts.lang,s.opts.area,data.rules);
   return `<div class="artitem"><b>${counted(articleSuggestions.length,'sugestão','sugestões')}</b><p class="smallprint">${k==='references'?'Verifique cada chamada no original.':'Verificações locais de gramática, estilo, terminologia e contexto. Avalie cada mudança.'}</p></div><div class="artlist">${articleSuggestions.slice(0,80).map((h,i)=>`<div class="artitem c${h.cat}"><span class="category">${esc(h.title)}</span><p>${h.to?'<del>'+esc(h.from)+'</del><ins>'+esc(h.to)+'</ins>':esc(h.from)}</p><p class="smallprint">${esc(h.why)}</p><div class="row">${paperButton('Localizar','locate:'+i,'small')}${h.to?paperButton('Aplicar','apply:'+i,'primary small'):''}</div></div>`).join('')||'<div class="artitem">Sem outros padrões identificados nesta seção. Faça também a leitura técnica.</div>'}</div>`;
 }
 const status=articleSummary(s);
 return `<div class="artitem"><b>${checkCount(status.warnings.length)}</b><p class="smallprint">Resumo · ${counted(words(r.output.abstract),'palavra')}<br>Referências associadas · ${status.linked.used.length} de ${r.src.refs.length}</p></div><div class="artlist">${status.warnings.map(w=>'<div class="artitem">'+esc(w)+'</div>').join('')}<div class="artitem">Confira autoria, tabelas, medidas, referências e as exigências da revista. Declare a origem na dissertação quando aplicável.</div></div><div class="artfoot">${paperButton('Baixar mapa das fontes','map','soft')}</div>`;
}
function articleView(){return paperState.result&&paperState.step==='draft'?articleDraft():articleStart()}
const articleDimension=()=>{const s=paperState;return {raw:s.raw,filename:s.filename,note:s.note,opts:{...s.opts}}};
function articleSettings(){
 const s=paperState;
 if(!$('#art-source'))return;
 s.raw=$('#art-source').value;
 s.opts={title:$('#art-title').value.trim(),focus:$('#art-focus').value.trim(),area:Number($('#art-area').value),lang:$('#art-lang').value,type:$('#art-type').value,target:Number($('#art-target').value),polish:false};
}
function runArticle(){
 articleSettings();const s=paperState;
 s.raw=checkSource(s.raw);
 const r=composeArticle(s.raw,s.opts);
 s.media=mediaForSource(s).map(x=>({...x}));s.draftSource=s.imported;
 s.result=r;s.step='draft';s.section='abstract';s.tab='sources';s.undo=[];s.changed=true;s.base=articleDimension();draw(true);
}
function articleRefresh(){
 if(view!=='article'||!$('#art-side'))return;
 const s=paperState;
 $('#art-side').innerHTML=articleSidebar();if($('#eq-render'))$('#eq-render').innerHTML=mathPreviewPanel(s.result.output[s.section]);if($('#art-visuals'))$('#art-visuals').innerHTML=mediaSummary(s);$('#art-count').textContent=counted(words(s.result.output[s.section]),'palavra');
 $('#art-stat').textContent=articleStatus();$('#art-undo').disabled=!s.undo.length;
}
function setArticleSection(body){
 const s=paperState,r=s.result,k=s.section;
 if(body.length>80000)throw Error('Esta seção ultrapassa 80 mil caracteres.');
 if(r.output[k]===body)return;
 s.undo.push({k,text:r.output[k],picks:[...r.picks[k]]});if(s.undo.length>45)s.undo.shift();
 r.output[k]=body;s.changed=true;
 if($('#art-body'))$('#art-body').value=body;
 articleRefresh()
}
let artDebounce;
document.addEventListener('input',e=>{
 if(view!=='article')return;
 const s=paperState,id=e.target.id,v=e.target.value;
 if(id==='art-source'){$('#art-length').textContent=formatCount(v.length)+' de 1.200.000 caracteres';s.raw=v;s.changed=true;return}
 if(id==='art-body'&&s.result){
   if(!s.typing){const k=s.section;s.undo.push({k,text:s.result.output[k],picks:[...s.result.picks[k]]});if(s.undo.length>45)s.undo.shift()}
   s.typing=true;s.result.output[s.section]=v;s.changed=true;
   clearTimeout(artDebounce);artDebounce=setTimeout(()=>{s.typing=false;articleRefresh()},350);
 }else if(id==='art-title-final'){s.result.title=v.replace(/[\r\n]+/g,' ');s.changed=true}
 else if(id==='art-key'){s.result.keywords=v;s.changed=true}
 else if(id==='art-query')showArticleSearch(v);
 else if(id?.startsWith('art-')&&$('#art-source'))articleSettings();
});
function searchPanel(){
 modal('Buscar na dissertação','<label>Termo ou expressão<input id="art-query" type="search" maxlength="90" placeholder="Digite pelo menos duas letras"></label><div class="artlist" id="art-matches"></div>');
 $('#art-query').focus();
}
let articleMatches=[];
function showArticleSearch(v){
 const q=fold(v.trim()),r=paperState.result;
 articleMatches=[];
 if(q.length>=2){
  for(const c of [...r.src.rows,...r.src.refs]){
   if(fold(c.original||c.text).includes(q))articleMatches.push(c);
   if(articleMatches.length>=30)break;
  }
 }
 $('#art-matches').innerHTML=articleMatches.map((c,i)=>'<div class="artitem"><b>'+esc(positionLabel(c))+'</b><p>'+renderedText(c.original||c.text)+'</p><div class="row">'+paperButton('Incluir na seção','include:'+i,'soft')+'</div></div>').join('')||(q.length>=2?'Nenhuma ocorrência nos trechos indexados.':'');
}
