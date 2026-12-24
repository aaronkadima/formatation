// Leitura totalmente local. Limites independentes para arquivos e conteúdo descompactado.
const articleMaxChars=1200000;
function checkSource(s){
 if(!s?.trim())throw Error('Não encontrei texto legível. Verifique o arquivo ou cole o conteúdo.');
 if(s.includes('\u0000'))throw Error('TXT e Markdown precisam estar em UTF-8.');
 if(s.length>articleMaxChars)throw Error('A fonte ultrapassa 1,2 milhão de caracteres. Selecione um capítulo ou recorte.');
 return s.normalize('NFC').replace(/\r\n?/g,'\n').replace(/\u00ad/g,'').trim();
}
async function expandArticleData(bytes,method,max){
 if(typeof DecompressionStream!=='function')throw Error('Seu navegador não oferece descompactação local. Use um navegador atualizado ou cole o texto.');
 const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream(method)).getReader();
 const parts=[];let size=0;
 for(;;){
  const {value,done}=await reader.read();if(done)break;
  size+=value.length;if(size>max){await reader.cancel();throw Error('Conteúdo descompactado acima do limite.')}
  parts.push(value);
 }
 return new Uint8Array(await new Blob(parts).arrayBuffer());
}
async function docxParts(bytes){
 const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const u16=i=>dv.getUint16(i,true),u32=i=>dv.getUint32(i,true);
 let e=bytes.length-22;
 for(;e>=Math.max(0,bytes.length-65557);e--)if(u32(e)===0x06054b50&&e+22+u16(e+20)===bytes.length)break;
 if(e<0||u32(e)!==0x06054b50||u16(e+10)>8000)throw Error('Forneça um DOCX válido, desprotegido e sem macros.');
 const count=u16(e+10),decoder=new TextDecoder('utf-8',{fatal:true}),entries=new Map();
 let cursor=u32(e+16),total=0;
 for(let i=0;i<count;i++){
  if(cursor+46>e||u32(cursor)!==0x02014b50)throw Error('Índice do DOCX inválido.');
  const name=decoder.decode(bytes.subarray(cursor+46,cursor+46+u16(cursor+28)));
  if(/vbaProject\.bin$/i.test(name))throw Error('Remova as macros e salve como DOCX.');
  if(entries.has(name))throw Error('O DOCX contém partes duplicadas.');
  entries.set(name,cursor);
  cursor+=46+u16(cursor+28)+u16(cursor+30)+u16(cursor+32);
 }
 async function part(name){
  const pos=entries.get(name);if(pos===undefined)return null;
  const start=u32(pos+42),size=u32(pos+24),packed=u32(pos+20),method=u16(pos+10);
  total+=size;
  if(size>24000000||total>80000000||start+30>=e||u32(start)!==0x04034b50||(u16(pos+8)&1)||![0,8].includes(method))throw Error('Parte inválida ou muito extensa.');
  const p=start+30+u16(start+26)+u16(start+28);
  if(p+packed>e)throw Error('O DOCX está incompleto.');
  const chunk=bytes.subarray(p,p+packed);
  const data=method===8?await expandArticleData(chunk,'deflate-raw',size):chunk;
  let crc=-1;
  for(const b of data){crc^=b;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
  if(data.length!==size||((~crc)>>>0)!==u32(pos+16))throw Error('Parte do DOCX danificada.');
  return data;
 }
 async function readXML(name){
  const data=await part(name);if(!data)return null;
  const xml=decoder.decode(data);
  if(/<!DOCTYPE|<!ENTITY/i.test(xml))throw Error('Formato XML incompatível.');
  const doc=new DOMParser().parseFromString(xml,'application/xml');
  if(doc.querySelector('parsererror'))throw Error('O DOCX contém XML malformado.');
  return doc;
 }
 return {part,readXML};
}
const descendants=(el,local)=>Array.from(el.getElementsByTagNameNS('*',local));
const attrLocal=(el,key)=>el&&Array.from(el.attributes).find(v=>v.localName===key)?.value;
const oneTag=(el,key)=>el.getElementsByTagNameNS('*',key)[0];
function wordScript(n){
 const t=n.textContent;
 const run=n.parentNode?.localName==='r'?n.parentNode:null;
 const align=run&&attrLocal(oneTag(run,'vertAlign'),'val');
 const abc=align==='superscript'?'⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾':align==='subscript'?'₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎':'';
 return abc?t.replace(/[\d+=()-]/g,v=>abc['0123456789+-=()'.indexOf(v)]):t;
}
function wordTable(node){
 if(['tbl','drawing','object','pict','oMath','sym','txbxContent','altChunk','del','moveFrom','fldSimple'].some(x=>oneTag(node,x)))return;
 const rows=[];
 for(const tr of descendants(node,'tr')){
  if(oneTag(tr,'gridBefore')||oneTag(tr,'gridAfter'))return;
  const row=[];
  for(const cell of descendants(tr,'tc')){
   const span=Number(attrLocal(oneTag(cell,'gridSpan'),'val')||1),mergeTag=oneTag(cell,'vMerge');
   const merge=mergeTag?(attrLocal(mergeTag,'val')||'continue'):'';
   if(!Number.isInteger(span)||span<1||span>48||!['','restart','continue'].includes(merge))return;
   const text=descendants(cell,'p').map(p=>{
    let line='';
    for(const v of p.getElementsByTagName('*')){
     if(v.localName==='t')line+=wordScript(v);
     if(v.localName==='br')line+='\n';
     if(v.localName==='tab')line+='\t';
    }
    return line;
   }).join('\n');
   if(text.length>32000)return;
   row.push({text,span,merge});
  }
  if(!row.length||row.length>48||rows.length===600)return;
  rows.push(row);
 }
 if(!rows.length||new Set(rows.map(row=>row.reduce((n,c)=>n+c.span,0))).size!==1)return;
 return {kind:'table',rows};
}
async function wordImage(node,rels,parts){
 const refs=descendants(node,'blip'),item=refs[0]||oneTag(node,'imagedata');
 const ref=attrLocal(item,'embed')||attrLocal(item,'id'),target=rels.get(ref);
 if(!target||refs.length>1||oneTag(node,'grpSp')||oneTag(node,'txbxContent')||oneTag(node,'chart'))return;
 const crop=oneTag(node,'srcRect');
 if(crop&&Array.from(crop.attributes).some(a=>Number(a.value)))return;
 if(descendants(node,'xfrm').some(x=>Number(attrLocal(x,'rot'))||attrLocal(x,'flipH')||attrLocal(x,'flipV')))return;
 const bytes=await parts.part(target);if(!bytes)return;
 const ext=bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71?'png':bytes[0]===255&&bytes[1]===216&&bytes[2]===255?'jpeg':'';
 if(!ext)return;
 const dim=oneTag(node,'extent')||oneTag(node,'ext');
 const w=Number(attrLocal(dim,'cx')),h=Number(attrLocal(dim,'cy'));
 let width,height;
 if(w>0&&h>0){width=1000*w/Math.max(w,h);height=1000*h/Math.max(w,h)}
 else{
  const b=await createImageBitmap(new Blob([bytes],{type:'image/'+ext}));
  width=b.width;height=b.height;b.close();
 }
 if(!width||!height)return;
 return {kind:'figure',data:encodeAsset(bytes),ext,width,height};
}
async function docxText(bytes){
 const parts=await docxParts(bytes),doc=await parts.readXML('word/document.xml');
 if(!doc)throw Error('Não foi possível ler o corpo principal do DOCX.');
 const result=[],events=[],notes=[],rels=new Map();
 const rel=await parts.readXML('word/_rels/document.xml.rels');
 if(rel)for(const r of descendants(rel,'Relationship')){
  if(!r.getAttribute('Type')?.endsWith('/image')||r.getAttribute('TargetMode')==='External')continue;
  const target=(r.getAttribute('Target')||'').replace(/^\/word\//,'');
  if(/^media\/[^/\\:]+$/i.test(target))rels.set(r.getAttribute('Id'),'word/'+target);
 }
 let missing=0,skipped=0,mediaSize=0,mathSkipped=0,mathCount=0;
 const skip=new Set(['del','moveFrom','txbxContent','object','oMath','oMathPara','Fallback','instrText']);
 const walk=(n,row,depth=0)=>{
  if(depth>80)throw Error('Documento excessivamente complexo. Cole o texto.');
  const tag=n.localName;
  if(tag==='oMath'||tag==='oMathPara'){
   try{
    const tex=officeEquation(n),display=tag==='oMathPara'||!row;
    const code=display?'\\['+tex+'\\]':'\\('+tex+'\\)';
    if(row)row.push(code);else{result.push(code);events.push({line:result.length,text:code})}
    mathCount++;
   }catch{mathSkipped++;if(row)row.incomplete=true}
   return;
  }
  if(skip.has(tag)){
   if(!['del','instrText','moveFrom','Fallback'].includes(tag)){skipped++;if(row)row.incomplete=true}
   return;
  }
  if(tag==='tbl'||tag==='drawing'||tag==='pict'){
   events.push({line:result.length+1,node:n,table:tag==='tbl'});return;
  }
  if(tag==='p'){
   const line=[];
   for(const child of n.children)walk(child,line,depth+1);
   if(line.incomplete){events.push({line:result.length+1});return}
   const text=normalizeOfficeLine(line.join('').trim());if(text){result.push(text);events.push({line:result.length,text,label:mediaCaption(text)})}
   return;
  }
  if(tag==='t'&&row){row.push(wordScript(n));return}
  if(row&&['tab','br','cr'].includes(tag)){row.push(' ');return}
  for(const c of n.children)walk(c,row,depth+1);
 };
 walk(doc.documentElement,null);
 let count=0;
 for(const event of events)if(event.node){
  let asset;
  if(count<450)try{asset=event.table?wordTable(event.node):await wordImage(event.node,rels,parts)}catch{}
  if(asset&&asset.data&&mediaSize+asset.data.length>64000000)asset=null;
  if(asset){mediaSize+=asset.data?.length||0;event.asset=asset;count++}else missing++;
 }
 if(missing)notes.push('Elementos não importados do Word devido a formato, recorte, tamanho ou estrutura complexa · '+missing+'. Confira o original ou use o recorte do PDF.');
 if(mathSkipped)notes.push('Equações de Word não suportadas · '+mathSkipped+'. Confira os parágrafos omitidos no original.');
 if(skipped)notes.push('Os parágrafos com objetos incompatíveis foram omitidos. Confira o original. Ocorrências · '+skipped+'.');
 const {media}=matchSourceMedia(events,notes);
 return {text:checkSource(result.join('\n')),media,notes,note:'DOCX · '+count+' elementos e '+mathCount+' equações disponíveis. Confira as legendas, as unidades e os símbolos no original. '+notes.join(' ')};
}
let articlePdfLib;
async function pdfLib(){
 if(articlePdfLib)return articlePdfLib;
 const modules={{pdfBundles}};
 for(const [i,encoded] of modules.entries()){
  const bytes=Uint8Array.from(atob(encoded),x=>x.charCodeAt(0));
  const unpacked=await expandArticleData(bytes,'gzip',6000000);
  const url=URL.createObjectURL(new Blob([unpacked],{type:'text/javascript'}));
  try{const lib=await import(url);if(i===1)articlePdfLib=lib}finally{URL.revokeObjectURL(url)}
 }
 return articlePdfLib;
}
async function pdfSource(bytes,progress){
 const library=await pdfLib();
 const task=library.getDocument({data:bytes,isEvalSupported:false,disableFontFace:true,useSystemFonts:false,enableXfa:false,disableRange:true,disableStream:true,disableAutoFetch:true,useWasm:false});
 let pdf;
 try{
  pdf=await task.promise;
  if(pdf.numPages>650)throw Error('O PDF supera 650 páginas. Separe os capítulos do artigo.');
  const pages=[];let empty=0,chars=0;
  for(let p=1;p<=pdf.numPages;p++){
   progress('Lendo página '+p+' de '+pdf.numPages+'…');
   const page=await pdf.getPage(p);
   const content=await page.getTextContent();
   let lines=[],line='',lastX=null,lastY=null;
   const flush=()=>{if(line.trim())lines.push(line.trim());line='';lastX=null;lastY=null};
   for(const part of content.items){
    if(typeof part.str!=='string')continue;
    const x=part.transform[4],y=part.transform[5];
    if(lastY!==null&&Math.abs(y-lastY)>Math.max(4,part.height*.7))flush();
    if(lastX!==null&&x-lastX>Math.max(1,part.height*.12)&&line&&!/\s$/.test(line))line+=' ';
    line+=part.str;lastX=x+part.width;lastY=y;if(part.hasEOL)flush();
   }
   flush();page.cleanup();
   if(!lines.length)empty++;
   chars+=lines.join('\n').length;
   if(chars>articleMaxChars)throw Error('O PDF contém mais de 1,2 milhão de caracteres.');
   pages.push(lines);
  }
  if(empty===pages.length||chars<100)throw Error('PDF sem texto selecionável suficiente. Faça OCR localmente ou forneça o DOCX.');
  const repeats=new Map();
  for(const pg of pages)for(const l of new Set([...pg.slice(0,2),...pg.slice(-2)])){
   const key=l.replace(/\d+/g,'#');repeats.set(key,1+(repeats.get(key)||0));
  }
  const text=pages.map((pg,i)=>{
    let lines=[],buf='';
    const flush=()=>{if(buf.trim())lines.push(buf.trim());buf=''};
    for(const [j,t] of pg.entries()){
     if(/^\d{1,4}$/.test(t)||((j<=1||j>=pg.length-2)&&t.length<110&&(repeats.get(t.replace(/\d+/g,'#'))||0)>=Math.max(4,pages.length*.4)))continue;
     if(articleHeading(t)||mediaCaption(t)||/^(?:palavras.chave|key\s*words)\s*[:–-]/iu.test(t)){flush();lines.push(t);continue}
     if(buf&&(/[.!?:]$/.test(buf)&&/^[“"[\d\p{Lu}]/u.test(t)||/^\[\d+\]\s/.test(t)))flush();
     if(buf.endsWith('-')&&/^\p{Ll}/u.test(t))buf+=t;
     else buf+=(buf?' ':'')+t;
     if(buf.length>1800)flush();
    }
    flush();return '[[página '+(i+1)+']]\n'+lines.join('\n');
  }).join('\n');
  return {text:checkSource(text),pages:pdf.numPages,note:'PDF · '+pages.length+' páginas. '+(empty?empty+' sem texto. ':'')+'Confira colunas, símbolos, hifenização e tabelas no original. Sem OCR.'};
 }catch(e){if(e.name==='PasswordException')throw Error('O PDF está protegido. Use uma cópia autorizada sem senha.');throw e}
 finally{await task.destroy().catch(()=>{})}
}
async function readArticleFile(file,progress){
 const ext=file.name.split('.').pop().toLowerCase();
 if(!file.size||file.size>50*1024*1024)throw Error('Selecione um arquivo de até 50 MB.');
 const bytes=new Uint8Array(await file.arrayBuffer());
 if(ext==='docx')return docxText(bytes);
 if(ext==='pdf'){const info=await pdfSource(bytes,progress);return {...info,file}}
 if(['txt','md'].includes(ext)){
  return {text:checkSource(new TextDecoder('utf-8',{fatal:true}).decode(bytes)),note:'Texto local · As origens indicam linhas no texto importado.'};
 }
 throw Error('Use DOCX, PDF com texto, TXT ou Markdown.');
}
