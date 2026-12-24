function articleBackup(){
 const s=paperState,r=s.result;
 const record={type:'formatation-article-2',...s.base,media:s.media||[],notes:s.draftSource?.notes||[],title:r.title,keywords:r.keywords,output:r.output,
  origins:Object.fromEntries(articleKeys.map(k=>[k,r.picks[k].map(h=>[h.id||0,h.line])]))};
 save(JSON.stringify(record),'Formatation_Projeto_Artigo.json','application/json');s.changed=false;
}
function reopenArticle(obj){
 const e=()=>{throw Error('Projeto de artigo inválido ou incompatível.')};
 if(!['formatation-article-1','formatation-article-2'].includes(obj?.type)||typeof obj.raw!=='string')e();
 const {opts:o}=obj;
 if(!o||!Number.isInteger(o.area)||!subjects[o.area]||!['pt','en'].includes(o.lang)||!['original','review'].includes(o.type)||![600,1000,1400,2200,3000,4500].includes(o.target))e();
 for(const [field,max] of [[o.title,240],[o.focus,160],[obj.filename,500],[obj.note,1000],[obj.title,280],[obj.keywords,480]]){
  if(typeof field!=='string'||field.length>max)e();
 }
 const s=freshArticle();s.raw=checkSource(obj.raw);s.opts={...o,polish:false};s.filename=obj.filename;s.note=obj.note;
 const r=composeArticle(s.raw,s.opts);
 if(obj.type==='formatation-article-2'){
  s.media=readSavedMedia(obj.media);
  const notes=Array.isArray(obj.notes)?obj.notes.filter(v=>typeof v==='string'&&v.length<=500).slice(0,12):[];
  if(s.filename.toLowerCase().endsWith('.pdf')&&!notes.some(x=>x.startsWith('Os recortes salvos')))notes.push('Os recortes salvos continuam disponíveis. Para outro recorte, reabra o PDF da mesma fonte.');
  s.imported={text:s.raw,media:s.media,notes};
 }else{
  r.warnings.push('Projeto anterior. O texto salvo foi preservado. Para aplicar a seleção por contexto e recuperar figuras, reimporte o original.');
 }
 s.draftSource=s.imported;
 const index=new Map([...r.src.rows,...r.src.refs].map(x=>[(x.id||0)+'/'+x.line,x]));
 for(const k of articleKeys){
   if(k==='literature'&&obj.output?.literature===undefined){r.output[k]='';r.picks[k]=[];continue}
   const t=obj.output?.[k],items=obj.origins?.[k];if(typeof t!=='string'||t.length>80000||!Array.isArray(items)||items.length>3000)e();
   r.output[k]=t;
   if(obj.type==='formatation-article-1'){
     const lines=new Set(items.map(x=>x?.[1]));
     r.picks[k]=(k==='references'?r.src.refs:r.src.rows).filter(x=>lines.has(x.line)&&t.includes(x.original||x.text));
     continue;
   }
   r.picks[k]=items.map(pair=>{if(!Array.isArray(pair)||pair.length!==2||!pair.every(Number.isInteger))e();return index.get(pair.join('/'))}).filter(Boolean);
 }
 r.title=obj.title;r.keywords=obj.keywords;s.result=r;s.step='draft';
 s.base={raw:s.raw,filename:s.filename,note:s.note,opts:{...s.opts}};
 return s;
}
let modelProposal=null;
async function localArticleOption(kind){
 const s=paperState,k=s.section,source=s.result.output[k],lang=s.opts.lang,translate=kind==='translate',target=lang==='pt'?'en':'pt';
 if(source.length>12000||!source.trim())return err('Selecione uma seção com texto de até 12 mil caracteres.');
 const elem=$('#model-info'),dialog=$('#dlg');
 if(!elem||elem.dataset.processing)return;
 const current=()=>dialog.open&&elem===$('#model-info')&&paperState===s&&s.section===k&&s.result.output[k]===source;
 const buttons=dialog.querySelectorAll('[data-art]');
 const provider=translate?globalThis.Translator:globalThis.LanguageModel;
 const opts=translate?{sourceLanguage:lang,targetLanguage:target}:{expectedInputs:[{type:'text',languages:[lang]}],expectedOutputs:[{type:'text',languages:[lang]}]};
 const unavailable='Este navegador não tem um modelo local pronto para esta operação ou idioma. A composição e a revisão por regras continuam disponíveis.';
 err('');elem.dataset.processing='1';buttons.forEach(b=>b.disabled=true);
 elem.textContent=kind==='rules'?'Conferindo o texto…':'Verificando recursos instalados no dispositivo…';
 let session;
 try{
   let answer;
   if(kind==='rules'){
    answer=localRevision(source,lang,s.opts.area,data.rules);
    if(source===answer)return err('Nenhuma alteração em conjunto foi sugerida para esta seção. Confira as observações na aba Revisão.');
   }else{
   if(!provider?.availability||await provider.availability(opts)!=='available'){if(current())err(unavailable);return}
   if(!current())return;
   $('#model-info').textContent='Processando localmente…';
   session=await provider.create(opts);
   if(translate)answer=await session.translate(source);
   else{
    answer=await session.prompt(editorialPrompt(s,k,source));
   }
   }
   if(!current())return;
   const revised=answer.trim();
   if(!safeEquationChange(source,revised)||!safeAlternative(source,revised,translate)||kind==='rewrite'&&!nativeChangeAllowed(s,k,source,revised)||kind==='rules'&&!checkScholarlyChange(s,k,source,revised))return err('A proposta falhou na conferência de dados, termos ou citações. O original foi preservado.');
   modelProposal={s,k,source,revised,translate};
   modal(translate?'Tradução para conferência':'Redação para conferência',`<p>Compare afirmações, negações e termos técnicos. A verificação de padrões não garante equivalência de sentido.</p><details><summary>Original</summary><div class="articleProof">${esc(source)}</div></details><div class="articleProof">${esc(revised)}</div><div class="row">${paperButton('Descartar','discard')}${paperButton(translate?'Baixar tradução TXT':'Aceitar reescrita','adopt','primary')}</div>`);
 }catch{if(current())err(kind==='rules'?'Confira individualmente as sugestões em Revisão.':unavailable)}
 finally{
  delete elem.dataset.processing;buttons.forEach(b=>b.disabled=false);
  elem.textContent='O motor por regras funciona sem modelos extras.';
  session?.destroy?.();
 }
}
function generateOrConfirm(){
 const s=paperState;
 if(s.result){
  articleSettings();
  modal('Refazer rascunho?','<p>O novo recorte substituirá as edições atuais. Salve uma cópia se quiser preservá-las.</p><div class="row">'+paperButton('Salvar projeto anterior','save-project')+paperButton('Refazer rascunho','redo','primary')+'</div>');
 }else runArticle();
}
async function paperAction(cmd,i){
 const s=paperState,r=s.result,k=s.section;
 switch(cmd){
  case 'license':modal('Mozilla PDF.js · Apache 2.0','<div class="articleProof">'+esc(pdfLicense)+'</div>');return;
  case 'source':s.step='source';draw(true);return;
  case 'back':if(r){Object.assign(s,s.base);s.imported=s.draftSource;s.opts={...s.base.opts};s.step='draft';draw(true)}return;
  case 'clear':case 'sample':{
   if(s.pending)return;
   if(s.raw.trim()&&!s.confirmSource){modal('Substituir texto de origem?','<p>O texto no campo de origem será substituído. O rascunho anterior fica disponível até você refazê-lo.</p>'+paperButton('Confirmar substituição','replace-source:'+(cmd==='sample'?1:0),'primary'));return}
   s.confirmSource=false;s.imported=null;
   s.raw='';s.filename='';s.note='Dados locais.';
   if(cmd==='sample'){
    s.pending=true;
    try{
     s.imported=await docxText(Uint8Array.from(atob(sampleWord),c=>c.charCodeAt(0)));
     s.raw=s.imported.text;s.filename='Exemplo fictício · Lajes lisas.docx';s.note='Dados fictícios. '+s.imported.note;
    }finally{s.pending=false}
   }
   if(s.raw){s.opts.lang='pt';s.opts.area=0;s.opts.type='original';s.opts.title='';s.opts.focus='';s.opts.target=600}
   draw();return;
  }
  case 'replace-source':s.confirmSource=true;closeDialog();return paperAction(i?'sample':'clear');
  case 'generate':if(s.pending)return;generateOrConfirm();return;
  case 'redo':closeDialog();runArticle();return;
  case 'section':s.typing=false;s.section=i;draw();return;
  case 'tab':s.tab=i;draw();return;
  case 'sample-file':return save(new Blob([Uint8Array.from(atob(sampleWord),c=>c.charCodeAt(0))],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}),'Exemplo_Formatation.docx');
  case 'audit':return openScholar('abstract');
  case 'audit-this':return openScholar(k);
  case 'audit-section':return showScholar(i);
  case 'audit-report':return save(reviewReport(scholarly),'Formatation_Revisao_do_artigo.txt');
  case 'audit-run':return reviewProse();
  case 'audit-edit':case 'audit-source':case 'audit-style':case 'audit-style-drop':case 'audit-model':case 'audit-model-drop':case 'audit-join':case 'audit-skip':return applyScholar(cmd,i);
  case 'equation':return openEquation();
  case 'eq-tool':return formulaTool(i);
  case 'eq-save':return insertEquation();
  case 'eq-cancel':eqDialog=null;return closeDialog();
  case 'media':return mediaShelf();
  case 'attach':case 'detach':case 'auto-place':return assignMedia(cmd,i);
  case 'crop':return startCrop();
  case 'show-page':return pageForCrop();
  case 'see-crop':return reviewCrop();
  case 'add-crop':return addCrop();
  case 'read':modal('Leitura integral',readingView(s)+paperButton('Exportar artigo','export','primary'));return;
  case 'export':{
   const warn=articleSummary(s).warnings;
   modal('Exportar rascunho',`<p>${esc(articleStatus())}</p><p class="hint">${warn.length?'Há '+checkCount(warn.length)+'. ':''}O Word inclui os elementos posicionados no artigo (${layoutMedia(s).positions.length}). O TXT contém apenas o texto. As observações ficam no mapa das fontes.</p><p>${warn.length?esc(warn.slice(0,4).join(" ")):""}</p>${paperButton('Artigo editável em Word (.docx)','docx','primary')}${paperButton('Texto simples (.txt)','txt')}${paperButton('Mapa das fontes (.txt)','map')}${paperButton('Salvar projeto completo','save-project','soft')}`);return;
  }
  case 'txt':save(articleText(s),'Formatation_Artigo.txt');return;
  case 'docx':save(articleDocx(s),'Formatation_Artigo.docx');return;
  case 'map':save(articleMap(s),'Formatation_Mapa_de_Fontes.txt');return;
  case 'save-project':modal('Salvar projeto de artigo',`<p>O JSON inclui o texto extraído, os elementos importados e o rascunho sem criptografia. O PDF original não é incluído. Armazene-o em local protegido. Projetos de artigo são independentes da fila de pedidos.</p>${paperButton('Baixar projeto JSON','save-now','primary')}`);return;
  case 'save-now':articleBackup();closeDialog();return;
  case 'open-project':modal('Abrir projeto de artigo','<p>Escolha um projeto JSON salvo neste motor. Ele substituirá o artigo atual.</p><label>Projeto local<input type="file" id="art-project" accept=".json"></label>');return;
  case 'search':searchPanel();return;
  case 'include':{
   const x=articleMatches[i];if(x.orphan||x.eligible===false)return err('O trecho está incompleto. Confira o parágrafo inteiro no arquivo original.');
   const rows=x.anchor?r.src.rows.slice(x.anchor-1,x.id):[x];
   const t=rows.some(h=>h.equation)?passageText(rows):rows.map(h=>h.original||h.text).join(' ');if(r.output[k].includes(t))return err('Esse trecho já está na seção.');
   setArticleSection((r.output[k].trim()+'\n\n'+t).trim());for(const h of rows)if(!r.picks[k].includes(h))r.picks[k].push(h);
   s.tab='sources';closeDialog();draw();return;
  }
  case 'apply':case 'locate':{
    const h=articleSuggestions[i],body=r.output[k];
    if(!h||body.slice(h.at,h.end)!==h.from)return articleRefresh();
    if(cmd==='apply'&&h.to)setArticleSection(body.slice(0,h.at)+h.to+body.slice(h.end));
    const box=$('#art-body');box.focus();box.setSelectionRange(h.at,h.at+(cmd==='apply'?h.to.length:h.from.length));
    box.scrollTop=Math.max(0,box.scrollHeight*h.at/Math.max(1,body.length)-box.clientHeight*.35);return;
  }
  case 'undo':{
    const last=s.undo.pop();if(!last)return;
    s.section=last.k;r.output[last.k]=last.text;r.picks[last.k]=last.picks;s.typing=false;s.changed=true;draw();return;
  }
  case 'refs':{
    const matches=articleSummary(s).linked;
    const newRefs=matches.used.filter(ref=>!r.output.references.includes(ref.text));
    if(!newRefs.length)return notice('Nenhuma nova correspondência exata identificada. Confira autores e datas.');
    setArticleSection([r.output.references,...newRefs.map(x=>x.text)].filter(Boolean).join('\n'));r.picks.references.push(...newRefs);draw();return;
  }
  case 'ai':modelProposal=null;modal('Recursos do dispositivo',`<p>Confira uma proposta para a seção aberta antes de aceitar as mudanças.</p>${paperButton('Revisar com regras offline','rules','primary')}<p class="smallprint">As duas opções seguintes exigem um modelo disponível no navegador.</p>${paperButton('Reescrever com IA local','rewrite')}${paperButton(s.opts.lang==='pt'?'Traduzir seção para inglês':'Traduzir seção para português','translate')}<p id="model-info" class="smallprint">O motor básico funciona sem modelos extras.</p>`);return;
  case 'rules':case 'translate':case 'rewrite':return localArticleOption(cmd);
  case 'discard':modelProposal=null;closeDialog();return;
  case 'adopt':{
    const a=modelProposal;
    if(!a||a.s!==s||a.source!==r.output[k]||a.k!==k)return err('A seção mudou. Faça uma nova análise.');
    if(a.translate)save(a.revised,'Formatation_Traducao_'+k+'.txt');
    else setArticleSection(a.revised);
    modelProposal=null;closeDialog();return;
  }
 }
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-art]');if(!el||el.disabled)return;
 const [cmd,arg]=el.dataset.art.split(':');
 const param=['section','tab'].includes(cmd)?arg:Number(arg);
 paperAction(cmd,param).catch(e=>{if($('#dlg')?.open)err(e.message);else progressArticle(e.message)});
});
document.addEventListener('change',async e=>{
 if(!['art-file','art-project','art-samepdf'].includes(e.target.id))return;
 const el=e.target,file=el.files[0],s=paperState;if(!file||s.pending)return;
 try{
   s.pending=true;
   if(el.id==='art-samepdf'){
     if(!/\.pdf$/i.test(file.name))throw Error('Selecione o PDF de origem.');
     const info=await readArticleFile(file,t=>{if(el.isConnected)err(t)});
     if(!el.isConnected||paperState!==s||!$('#dlg').open)return;
     if(info.text!==s.raw)throw Error('O texto do PDF difere da fonte salva. O projeto foi mantido sem alterações.');
     s.imported={...info,media:s.media,notes:[]};s.draftSource=s.imported;mediaShelf();return;
   }
   if(el.id==='art-project'){
    if(file.size>90000000)throw Error('Projeto acima de 90 MB.');
    const restored=reopenArticle(JSON.parse(await file.text()));
    paperState=restored;closeDialog();draw(true);notice('Projeto restaurado neste dispositivo.');return;
   }
   articleSettings();progressArticle('Lendo arquivo local…');
   const info=await readArticleFile(file,progressArticle);
   if(paperState!==s||view!=='article')return;
   s.imported={...info,media:info.media||pipeTableMedia(info.text)};s.raw=info.text;s.note=info.note;s.filename=file.name;s.changed=true;
   draw();notice('Arquivo lido. Confira o texto e defina o recorte.');
 }catch(e){
   const message=e.name==='RangeError'||e.name==='TypeError'?'Não foi possível extrair o conteúdo. Confira o formato ou cole o texto da dissertação.':e.message;
   if(el.id!=='art-file'){if(el.isConnected)err(message)}else progressArticle(message);
 }finally{s.pending=false;el.value=''}
});
window.addEventListener('beforeunload',e=>{if(paperState.changed){e.preventDefault();e.returnValue=''}});
if(typeof location!=='undefined'&&location.hash==='#artigo')view='article';
window.addEventListener('hashchange',()=>{if(location.hash==='#artigo'&&view!=='article'){view='article';draw(true)}});
