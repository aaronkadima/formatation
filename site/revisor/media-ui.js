function showMediaElement(a){
 const label=a.caption?'<figcaption>'+esc(a.caption)+'</figcaption>':'';
 const element=a.data?'<img loading="lazy" alt="'+esc(mediaName(a))+'" src="data:image/'+a.ext+';base64,'+a.data+'">':tablePreview(a.rows);
 return '<figure class="sourceAsset">'+(a.captionFirst?label:'')+element+(!a.captionFirst?label:'')+(a.note?'<small>'+esc(a.note)+'</small>':'')+'</figure>';
}
function tablePreview(rows){
 const spans=new Map(),grid=[];
 for(const row of rows){
  const tr=[];grid.push(tr);let col=0;
  for(const cell of row){
   if(cell.merge==='continue'&&spans.has(col))spans.get(col).height++;
   else{
    const view={...cell,height:1};tr.push(view);
    if(cell.merge==='restart')spans.set(col,view);else spans.delete(col);
   }
   col+=cell.span;
  }
 }
 return '<div class="tableScroll"><table>'+grid.map((row,i)=>'<tr>'+row.map(c=>{
  const tag=i?'td':'th';return '<'+tag+' colspan="'+c.span+'" rowspan="'+c.height+'">'+esc(c.text)+'</'+tag+'>';
 }).join('')+'</tr>').join('')+'</table></div>';
}
function readingView(s){
 const r=s.result,{blocks,positions}=layoutMedia(s);
 const main=articleKeys.map(k=>{
  let part=blocks[k].length?'<h3>'+esc(r.names[k])+'</h3>':'';
  for(const [i,t] of blocks[k].entries()){
   part+='<p>'+renderedText(t)+'</p>';
   for(const entry of positions)if(entry.k===k&&entry.i===i)part+=showMediaElement(entry.a);
  }
  if(k==='abstract'&&r.keywords)part+='<p><strong>'+(s.opts.lang==='pt'?'Palavras-chave':'Keywords')+'</strong> · '+esc(r.keywords)+'</p>';
  return part;
 }).join('');
 return '<article class="completeArticle"><h2>'+esc(r.title)+'</h2>'+main+'</article>';
}
function mediaSummary(s){
 const layout=layoutMedia(s),k=s.section,here=layout.positions.filter(p=>p.k===k);
 let detail=here.map(p=>'<div class="sheetThumb"><small>Após o parágrafo '+(p.i+1)+'</small>'+showMediaElement(p.a)+'</div>').join('');
 const support=(s.media?.length||s.imported?.file||layout.warnings.length||s.imported?.notes?.length);
 if(!support)return '';
 const desc=layout.positions.length+' de '+(s.media?.length||0)+' no artigo';
 return '<div class="mediaStrip"><div class="formline"><div><b>Figuras, tabelas e recortes</b><p class="smallprint">'+desc+'</p></div>'+paperButton('Organizar elementos','media','soft')+'</div>'+detail+'</div>';
}
function elementPlacement(blocks,n,selected){
 return '<label>Inserir após<select id="place-'+n+'">'+blocks.map((p,i)=>'<option value="'+i+'" '+(i===selected?'selected':'')+'>'+ (i+1)+' · '+esc(p.slice(0,82))+'</option>').join('')+'</select></label>';
}
function mediaShelf(){
 const s=paperState,r=s.result,k=s.section,{blocks,positions,warnings}=layoutMedia(s);
 const can=mediaBodyKeys.includes(k)&&blocks[k].length;
 const pdf=s.imported?.file&&s.imported.text===s.raw;
 const reopen=!pdf&&s.filename.toLowerCase().endsWith('.pdf')?'<label>Reabrir o PDF original para novos recortes<input id="art-samepdf" type="file" accept=".pdf"></label>':'';
 const msg=can?'Escolha o parágrafo em “'+r.names[k]+'” que deve anteceder cada elemento.':'Para inserir um elemento, abra uma seção do corpo do artigo com texto.';
 let rows='';
 const sorted=(s.media||[]).map((a,n)=>({a,n,pos:positions.find(p=>p.n===n)})).sort((a,b)=>Number(b.pos?.k===k)-Number(a.pos?.k===k));
 for(const {a,n,pos} of sorted){
  const info=pos?r.names[pos.k]+' · após o parágrafo '+(pos.i+1)+(a.pin?' · manual':' · pela chamada'):'Fora do artigo';
  rows+='<section class="assetCard"><b>'+esc(info)+'</b><p class="smallprint">'+(a.page?'PDF · página '+a.page:'Fonte · linha '+a.line)+'</p>'+showMediaElement(a)+
   (can?elementPlacement(blocks[k],n,pos?.k===k?pos.i:blocks[k].length-1):'')+
   '<div class="row">'+(can?paperButton(pos?'Reposicionar':'Inserir nesta seção','attach:'+n,'primary'):'')+(pos?paperButton('Retirar do artigo','detach:'+n):'')+((a.pin||a.hidden)&&a.caption?paperButton('Seguir chamada','auto-place:'+n,'link'):'')+'</div></section>';
 }
 modal('Figuras, tabelas e recortes','<div class="mediaShelf"><p>'+esc(msg)+'</p>'+(pdf&&can?paperButton('Recortar do PDF original','crop','primary'):reopen)+
  (warnings.length?'<p class="hint">'+warnings.map(esc).join('<br>')+'</p>':'')+
  (s.imported?.notes||[]).map(t=>'<p>'+esc(t)+'</p>').join('')+
  (rows||'<p>Nenhum elemento disponível nesta seleção. Confira o arquivo de origem.</p>')+'</div>');
}
function assignMedia(cmd,n){
 const s=paperState,a=s.media[n],k=s.section;
 if(!a)return;
 if(cmd==='attach'){
  const i=Number($('#place-'+n).value),anchor=mediaParagraphs(s.result.output[k])[i];if(!anchor||!mediaBodyKeys.includes(k))return;
  a.pin={k,i,anchor};a.hidden=false;
 }else{delete a.pin;a.hidden=cmd==='detach'}
 s.changed=true;closeDialog();draw();notice('Posição atualizada. Confira em Ler artigo inteiro.');
}
let cropSession=null;
function startCrop(){
 const s=paperState,pdf=s.imported;
 if(!pdf?.file||pdf.text!==s.raw)return;
 const blocks=mediaParagraphs(s.result.output[s.section]);
 const refs=[...layoutMedia(s).mentions.values()].filter(x=>x.k===s.section);
 const captions=[];let p=1;
 for(const l of s.raw.split('\n')){
  const marker=l.match(/^\[\[página (\d+)\]\]$/i);if(marker){p=+marker[1];continue}
  const id=mediaCaption(l);
  if(id&&refs.some(x=>x.key===id.key))captions.push({page:p,name:l,key:id.key});
 }
 const page=captions[0]?.page||s.result.picks[s.section].find(x=>x.page)?.page||1;
 modal('Recortar do PDF original',`<div class="cropSource"><div class="row"><label>Página de 1 a ${pdf.pages}<input type="number" min="1" max="${pdf.pages}" value="${page}" id="pdf-page"></label>${paperButton('Mostrar página','show-page','soft')}<label>Tipo<select id="crop-kind"><option value="figure">Figura</option><option value="table">Tabela</option><option value="equation">Equação</option></select></label></div>
 ${captions.length?'<label>Legendas encontradas para esta seção<select id="crop-captions"><option value="">Escolher uma legenda</option>'+captions.map((h,i)=>'<option value="'+i+'">Página '+h.page+' · '+esc(h.name.slice(0,100))+'</option>').join('')+'</select></label>':''}
 <p>Arraste um retângulo sobre a equação, figura ou tabela, incluindo a legenda e a fonte. Confira o recorte antes de inserir.</p><div class="cropViewport"><canvas id="pageCanvas"></canvas><div id="pdf-rect" hidden></div></div>
 <p id="crop-guide" role="status"></p><div class="cropSliders">${['Esquerda','Topo','Direita','Base'].map((t,i)=>'<label>'+t+'<input id="crop-'+i+'" type="range" min="0" max="1000" value="'+(i<2?0:1000)+'" disabled></label>').join('')}</div>
 ${refs.length?'<label>Chamada no texto<select id="crop-ref"><option value="">Sem vínculo</option>'+refs.map(h=>'<option value="'+esc(h.key)+'">'+esc(h.label)+'</option>').join('')+'</select></label>':''}
 ${elementPlacement(blocks,'crop',blocks.length-1)}<div class="row">${paperButton('Conferir recorte','see-crop','primary','disabled id="seeCrop"')}${paperButton('Voltar','media')}</div></div>`);
 if($('#crop-captions'))$('#crop-captions').onchange=async e=>{
  if(e.target.value==='')return;
  const h=captions[Number(e.target.value)],ref=refs.find(r=>r.key===h.key);
  $('#pdf-page').value=h.page;$('#crop-kind').value=tableKey(ref)?'table':'figure';
  $('#crop-ref').value=h.key;$('#place-crop').value=ref.i;
  await pageForCrop();
 };
 return pageForCrop();
}
async function pageForCrop(){
 const s=paperState,pdf=s.imported,n=Number($('#pdf-page').value),canvas=$('#pageCanvas'),label=$('#crop-guide');
 if(!Number.isInteger(n)||n<1||n>pdf.pages)return err('Número de página inválido.');
 const c={s,n,canvas,rect:null};cropSession=c;
 const valid=()=>c===cropSession&&$('#pageCanvas')===canvas&&$('#dlg').open;
 label.textContent='Lendo página '+n+'…';err('');$('#seeCrop').disabled=true;$('#pdf-rect').hidden=true;
 const sliders=Array.from({length:4},(_,i)=>$('#crop-'+i));
 sliders.forEach(x=>x.disabled=true);
 let task;
 try{
  const lib=await pdfLib();
  task=lib.getDocument({data:new Uint8Array(await pdf.file.arrayBuffer()),isEvalSupported:false,enableXfa:false,disableAutoFetch:true,disableRange:true,disableStream:true,useWasm:false});
  const documentPdf=await task.promise,page=await documentPdf.getPage(n);
  const base=page.getViewport({scale:1}),scale=Math.min(3,2700/Math.max(base.width,base.height)),viewport=page.getViewport({scale});
  if(!valid())return;
  const temp=document.createElement('canvas');temp.width=Math.ceil(viewport.width);temp.height=Math.ceil(viewport.height);
  await page.render({canvas:temp,viewport,background:'white'}).promise;
  if(!valid())return;
  canvas.width=temp.width;canvas.height=temp.height;canvas.getContext('2d').drawImage(temp,0,0);
  label.textContent='Página '+n+' · Delimite o recorte na página ou use os controles.';
  const show=([x,y,r,b])=>{
   if(!valid())return;
   const rect=$('#pdf-rect');rect.hidden=false;
   Object.assign(rect.style,{left:x/10+'%',top:y/10+'%',width:Math.max(0,r-x)/10+'%',height:Math.max(0,b-y)/10+'%'});
   c.rect=r-x>8&&b-y>8?[x,y,r,b]:null;$('#seeCrop').disabled=!c.rect;
  };
  sliders.forEach((v,i)=>{v.disabled=false;v.value=i<2?0:1000;v.oninput=()=>show(sliders.map(z=>+z.value))});
  const point=e=>{
   const b=canvas.getBoundingClientRect(),clamp=z=>Math.round(1000*Math.min(1,Math.max(0,z)));
   return [clamp((e.clientX-b.left)/b.width),clamp((e.clientY-b.top)/b.height)];
  };
  let start;
  canvas.onpointerdown=e=>{start=point(e);canvas.setPointerCapture(e.pointerId)};
  canvas.onpointermove=e=>{
   if(!start)return;
   const [x,y]=point(e),r=[Math.min(start[0],x),Math.min(start[1],y),Math.max(start[0],x),Math.max(start[1],y)];
   r.forEach((v,i)=>sliders[i].value=v);show(r);
  };
  canvas.onpointerup=e=>{canvas.onpointermove(e);start=null};canvas.onpointercancel=()=>start=null;
 }catch{if(valid()){label.textContent='';err('Não foi possível mostrar esta página. Confira o PDF.')}}finally{if(task)await task.destroy().catch(()=>{})}
}
function reviewCrop(){
 const c=cropSession,s=paperState;
 if(c?.s!==s||!c.rect||c.n!==Number($('#pdf-page').value))return err('Exiba a página e selecione o recorte.');
 const {canvas:v,rect:[x,y,r,b]}=c,out=document.createElement('canvas');
 out.width=Math.round((r-x)*v.width/1000);out.height=Math.round((b-y)*v.height/1000);
 out.getContext('2d').drawImage(v,-Math.round(x*v.width/1000),-Math.round(y*v.height/1000));
 const k=s.section,i=Number($('#place-crop').value),anchor=mediaParagraphs(s.result.output[k])[i];
 if(!anchor)return err('Selecione uma posição no corpo do artigo.');
 const data=out.toDataURL('image/png').split(',')[1];
 if(!data||data.length>33000000||s.media.length>=450||s.media.reduce((n,x)=>n+(x.data?.length||0),0)+data.length>64000000)return err('Limite de imagens atingido. Reduza a área do recorte.');
 const key=$('#crop-kind').value==='equation'?'':$('#crop-ref')?.value||'';
 if(key&&tableKey({type:key[0]})!==($('#crop-kind').value==='table'))return err('O tipo selecionado difere do tipo da chamada.');
 c.asset={key,data,ext:'png',kind:$('#crop-kind').value,page:c.n,line:0,width:out.width,height:out.height,note:'',caption:'',pin:{k,i,anchor}};
 modal('Conferir recorte','<p>Página '+c.n+' · '+esc(s.result.names[k])+' · depois do parágrafo '+(i+1)+'</p>'+showMediaElement(c.asset)+'<p>Confirme se todos os dados, a legenda e a fonte estão visíveis. A cópia será inserida como imagem.</p><div class="row">'+paperButton('Inserir recorte','add-crop','primary')+paperButton('Refazer','crop')+'</div>');
}
function addCrop(){
 const c=cropSession,s=paperState;if(!c?.asset||c.s!==s||c.asset.pin.k!==s.section)return;
 s.media.push(c.asset);s.changed=true;cropSession=null;closeDialog();draw();notice('Recorte da fonte inserido.');
}
