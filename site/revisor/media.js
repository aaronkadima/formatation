// Os identificadores servem para vincular chamadas. Nenhum deles vira legenda criada pelo motor.
function mediaCalls(t){
 const hits=[];
 const re=/(?<![\p{L}\d])(fig(?:ur[ae])?s?|tab(?:ela|le)?s?|quadros?|gráficos?|graficos?|charts?|graphs?)\.?\s*(?:n[º°o.]?\s*)?((?:[sSaA]?\d+(?:[.-]\d+)*[a-z]?|[IVXLCDM]+))(?![\p{L}\d])/giu;
 for(const m of t.matchAll(re)){
  const prefix=fold(m[1]),type=prefix.startsWith('tab')?'t':prefix.startsWith('quad')?'q':prefix.startsWith('fig')?'f':'g';
  const add=num=>hits.push({key:type+'-'+num.toUpperCase(),label:m[1]+' '+num,at:m.index,end:m.index+m[0].length,type});
  add(m[2]);
  if(/s$/i.test(prefix)){
   let tail=t.slice(m.index+m[0].length,m.index+m[0].length+100);
   for(let j=0;j<10;j++){
    const more=tail.match(/^\s*(?:,|e\b|and\b|&)\s*([sSaA]?\d+(?:[.-]\d+)*[a-z]?)(?![\p{L}\d])/iu);
    if(!more)break;add(more[1]);tail=tail.slice(more[0].length);
   }
  }
 }
 return hits;
}
function mediaCaption(line){
 const text=line.trim().replace(/^\*+/,'');
 if(!/^(?:fig|tab|quad|gr[aá]f|chart|graph)/iu.test(text)||/[.…]{3,}\s*\d+\s*$/.test(text))return;
 const h=mediaCalls(text)[0];if(!h||h.at)return;
 const after=text.slice(h.end);
 if(!after.trim()||/^\s*[.:–—)-]/.test(after)||/^\s+\p{Lu}/u.test(after)&&!sentenceEnd(text))return h;
}
const tableKey=h=>['t','q'].includes(h.type);
const mediaBodyKeys=['intro','literature','methods','results','discussion','conclusion'];
const mediaParagraphs=t=>t.split(/\n+/).map(x=>x.trim()).filter(Boolean);
const mediaName=a=>a.caption||((a.kind==='equation'?'Equação':a.kind==='table'?'Tabela':'Figura')+' sem legenda · '+(a.page?'p. '+a.page:'posição '+a.line));
function matchSourceMedia(events,notes=[]){
 const media=[];
 for(const [i,x] of events.entries()){
  if(!x.asset)continue;
  const a=x.asset,before=events[i-1],after=events[i+1];
  a.line=x.line;a.caption='';a.note='';
  const pair=a.kind==='table'?[before,after]:[after,before];
  const options=pair.filter(n=>n?.label&&tableKey(n.label)===(a.kind==='table')&&!n.used);
  const candidate=options.length===1?options[0]:null;
  if(options.length>1)notes.push('Há duas legendas possíveis perto da linha '+x.line+'. Confira a posição no arquivo.');
  if(candidate){
   a.caption=candidate.text;a.line=candidate.line;a.captionFirst=candidate===before;candidate.used=true;
  }
  const end=i+(candidate===after?2:1);
  if(/^(?:fonte|source|nota|note)\s*[:–-]/i.test(events[end]?.text||''))a.note=events[end].text;
  media.push(a);
 }
 return {media,notes};
}
function pipeTableMedia(text){
 const lines=text.split('\n'),events=[];
 const cells=v=>v.trim().replace(/^\||\|$/g,'').split('|').map(s=>s.trim());
 for(let i=0;i<lines.length;i++){
  const t=lines[i].trim();if(!t)continue;
  if(/^\|/.test(t)&&/^\s*\|/.test(lines[i+1]||'')&&cells(lines[i+1]).every(x=>/^:?-{3,}:?$/.test(x))){
   const line=i+1,grid=[cells(t)];i++;
   while(i+1<lines.length&&/^\s*\|/.test(lines[i+1]))grid.push(cells(lines[++i]));
   if(grid.length<=600&&grid[0].length<=48&&grid.every(x=>x.length===grid[0].length))
    events.push({line,asset:{kind:'table',rows:grid.map(row=>row.map(text=>({text,span:1,merge:''})))}});
  }else events.push({line:i+1,text:t,label:mediaCaption(t)});
 }
 return matchSourceMedia(events).media;
}
function layoutMedia(state){
 const {result:r}=state,assets=state.media||[],positions=[],warnings=[],mentions=new Map(),byLabel=new Map();
 const blocks=Object.fromEntries(articleKeys.map(k=>[k,mediaParagraphs(r.output[k])]));
 for(const k of mediaBodyKeys){
  for(const [i,p] of blocks[k].entries())for(const h of mediaCalls(p)){
   if(!mentions.has(h.key))mentions.set(h.key,{...h,k,i});
  }
 }
 for(const [n,a] of assets.entries()){
  const key=mediaCaption(a.caption||'')?.key;
  if(!key)continue;
  if(!byLabel.has(key))byLabel.set(key,[]);
  byLabel.get(key).push(n);
 }
 const placed=new Set();
 for(const [n,a] of assets.entries()){
  const key=a.key||mediaCaption(a.caption||'')?.key,ref=mentions.get(key);
  if(a.hidden)continue;
  if(a.pin){
   const {k,i,anchor}=a.pin;
   const at=blocks[k]?.[i]===anchor?i:blocks[k]?.indexOf(anchor);
   if(!(at>=0)){warnings.push('Reposicione o elemento após a edição do parágrafo. '+mediaName(a).slice(0,88));continue}
   positions.push({k,i:at,a,n});if(key)placed.add(key);
  }else if(ref&&byLabel.get(key)?.length===1){
   positions.push({k:ref.k,i:ref.i,a,n});placed.add(key);
  }
 }
 for(const [key,m] of mentions)if(!placed.has(key)){
  const reason=byLabel.get(key)?.length>1?'mais de uma legenda possível':'elemento ainda não inserido';
  warnings.push(m.label+' · '+reason+'. Confira em Figuras e tabelas.');
 }
 return {blocks,positions,warnings,mentions};
}
function mediaForSource(s){
 if(s.imported&&s.raw===s.imported.text)return s.imported.media;
 return pipeTableMedia(s.raw);
}
function readSavedMedia(list){
 if(!Array.isArray(list)||list.length>600)throw Error('Quantidade inválida de elementos.');
 let size=0;const bad=()=>{throw Error('Os elementos visuais do projeto são inválidos.')};
 const str=(x,n=80000)=>{if(typeof x!=='string'||x.length>n)bad();return x};
 return list.map(a=>{
  if(!a||!['table','figure','equation'].includes(a.kind)||!Number.isInteger(a.line)||a.line<0)bad();
  const x={kind:a.kind,line:a.line,caption:str(a.caption),note:str(a.note),captionFirst:!!a.captionFirst,hidden:!!a.hidden};
  if(a.key){if(!/^[tqfg]-[A-Z0-9.-]{1,30}$/.test(a.key))bad();x.key=a.key}
  if(a.page){if(!Number.isInteger(a.page)||a.page<1||a.page>650)bad();x.page=a.page}
  if(a.pin){
   const {k,i,anchor}=a.pin;if(!mediaBodyKeys.includes(k)||!Number.isInteger(i)||i<0)bad();
   x.pin={k,i,anchor:str(anchor,80000)};
  }
  if(a.data){
   if(!['png','jpeg'].includes(a.ext)||![a.width,a.height].every(v=>Number.isFinite(v)&&v>0&&v<=100000))bad();
   const data=str(a.data,36000000);size+=data.length;
   if(size>72000000||/[^A-Za-z0-9+/=]/.test(data)||data.length%4||!(a.ext==='png'?data.startsWith('iVBORw0KGgo'):data.startsWith('/9j/')))bad();
   Object.assign(x,{data,ext:a.ext,width:a.width,height:a.height});
  }else{
   if(a.kind!=='table'||!Array.isArray(a.rows)||!a.rows.length||a.rows.length>600)bad();
   x.rows=a.rows.map(row=>{
    if(!Array.isArray(row)||!row.length||row.length>48)bad();
    return row.map(c=>{
     if(!Number.isInteger(c.span)||c.span<1||c.span>48||!['','restart','continue'].includes(c.merge))bad();
     return {text:str(c.text,32000),span:c.span,merge:c.merge};
    });
   });
  }
  return x;
 });
}
function encodeAsset(buf){
 const parts=[];
 for(let i=0;i<buf.length;i+=24000)parts.push(String.fromCharCode(...buf.subarray(i,i+24000)));
 return btoa(parts.join(''));
}
function mediaDocx(){
 const files={},links=[];let seq=0;
 const ns='http://schemas.openxmlformats.org/officeDocument/2006/relationships/image';
 const xml=t=>esc(String(t).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,''));
 const cap=(t,keep)=>t?'<w:p><w:pPr>'+(keep?'<w:keepNext/>':'')+'<w:spacing w:before="100" w:after="100"/></w:pPr><w:r><w:rPr><w:i/><w:sz w:val="21"/></w:rPr><w:t xml:space="preserve">'+xml(t)+'</w:t></w:r></w:p>':'';
 function drawing(a){
  const id=++seq,file='media/element'+id+'.'+a.ext;
  files['word/'+file]=Uint8Array.from(atob(a.data),c=>c.charCodeAt(0));
  links.push('<Relationship Id="rMedia'+id+'" Type="'+ns+'" Target="'+file+'"/>');
  const scale=Math.min(5400000/a.width,7500000/a.height),cx=Math.max(1,Math.round(scale*a.width)),cy=Math.max(1,Math.round(scale*a.height)),size='cx="'+cx+'" cy="'+cy+'"';
  return `<w:p><w:pPr>${a.caption&&!a.captionFirst?'<w:keepNext/>':''}<w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><wp:extent ${size}/><wp:docPr id="${id}" name="${xml(file)}" descr="${xml(a.caption)}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${id}" name="${xml(file)}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rMedia${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext ${size}/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
 }
 function table(rows){
  const n=Math.max(...rows.map(row=>row.reduce((sum,c)=>sum+c.span,0)));
  const col=Math.max(1,Math.floor(9000/n));
  const borders=['top','bottom','insideH','insideV','left','right'].map(b=>'<w:'+b+' w:val="single" w:sz="5" w:color="96A2B1"/>').join('');
  let build='<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>'+borders+'</w:tblBorders></w:tblPr><w:tblGrid>'+('<w:gridCol w:w="'+col+'"/>').repeat(n)+'</w:tblGrid>';
  for(const [i,row] of rows.entries()){
   build+='<w:tr>'+(i===0?'<w:trPr><w:tblHeader/></w:trPr>':'');
   for(const cell of row){
    const run=cell.text.split('\n').map(t=>'<w:p><w:pPr><w:spacing w:before="35" w:after="35"/></w:pPr><w:r><w:rPr>'+(i===0?'<w:b/>':'')+'<w:sz w:val="20"/></w:rPr><w:t xml:space="preserve">'+xml(t)+'</w:t></w:r></w:p>').join('');
    build+='<w:tc><w:tcPr><w:tcW w:w="'+(col*cell.span)+'" w:type="dxa"/>'+(cell.span>1?'<w:gridSpan w:val="'+cell.span+'"/>':'')+(cell.merge?'<w:vMerge w:val="'+cell.merge+'"/>':'')+(i===0?'<w:shd w:fill="EDF1F7"/>':'')+'</w:tcPr>'+run+'</w:tc>';
   }
   build+='</w:tr>';
  }
  return build+'</w:tbl>';
 }
 function element(a){return (a.captionFirst?cap(a.caption,true):'')+(a.data?drawing(a):table(a.rows))+(!a.captionFirst?cap(a.caption,false):'')+cap(a.note,false)}
 return {files,links,element};
}
