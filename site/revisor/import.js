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
async function readDocumentXml(bytes){
 const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const u16=i=>dv.getUint16(i,true),u32=i=>dv.getUint32(i,true);
 let e=bytes.length-22;
 for(;e>=Math.max(0,bytes.length-65557);e--)if(u32(e)===0x06054b50&&e+22+u16(e+20)===bytes.length)break;
 if(e<0||u32(e)!==0x06054b50||u16(e+10)>8000)throw Error('Forneça um DOCX válido, desprotegido e sem macros.');
 const count=u16(e+10),decoder=new TextDecoder('utf-8',{fatal:true});
 let cursor=u32(e+16),xml;
 for(let i=0;i<count;i++){
  if(cursor+46>e||u32(cursor)!==0x02014b50)throw Error('Índice do DOCX inválido.');
  const name=decoder.decode(bytes.subarray(cursor+46,cursor+46+u16(cursor+28)));
  if(/vbaProject\.bin$/i.test(name))throw Error('Remova as macros e salve como DOCX.');
  if(name==='word/document.xml'){
   const start=u32(cursor+42),size=u32(cursor+24),packed=u32(cursor+20),method=u16(cursor+10);
   if(xml||size>24000000||start+30>=e||u32(start)!==0x04034b50||(u16(cursor+8)&1)||![0,8].includes(method))throw Error('Documento inválido, protegido ou muito extenso.');
   const p=start+30+u16(start+26)+u16(start+28);
   if(p+packed>e)throw Error('O DOCX está incompleto.');
   const fragment=bytes.subarray(p,p+packed);
   const data=method===8?await expandArticleData(fragment,'deflate-raw',24000000):fragment;
   let crc=-1;
   for(const b of data){crc^=b;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
   if(data.length!==size||((~crc)>>>0)!==u32(cursor+16))throw Error('O conteúdo do DOCX está danificado.');
   xml=decoder.decode(data);
  }
  cursor+=46+u16(cursor+28)+u16(cursor+30)+u16(cursor+32);
 }
 if(!xml||/<!DOCTYPE|<!ENTITY/i.test(xml))throw Error('Não foi possível ler o corpo principal do DOCX.');
 return xml;
}
async function docxText(bytes){
 const xml=await readDocumentXml(bytes);
 const doc=new DOMParser().parseFromString(xml,'application/xml');
 if(doc.querySelector('parsererror'))throw Error('O arquivo DOCX está malformado.');
 const result=[],skip=new Set(['del','moveFrom','txbxContent','tbl','drawing','object','pict','oMath','oMathPara']);
 let skipped=0;
 function walk(n,row,depth=0){
  if(depth>80)throw Error('Documento excessivamente complexo. Cole o texto.');
  if(skip.has(n.localName)){skipped++;return}
  if(n.localName==='p'){
   const line=[];
   for(const child of n.children)walk(child,line,depth+1);
   const text=line.join('').trim();if(text)result.push(text);
   return;
  }
  if(n.localName==='t'&&row){row.push(n.textContent);return}
  if(row&&['tab','br','cr'].includes(n.localName)){row.push(' ');return}
  for(const c of n.children)walk(c,row,depth+1)
 }
 walk(doc.documentElement,null);
 return {text:checkSource(result.join('\n')),note:'DOCX · Texto principal da versão atual. Confira equações, notas, objetos e tabelas no original.'+(skipped?' Elementos omitidos: '+skipped+'.':'')};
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
     if(articleHeading(t)||/^(?:palavras.chave|key\s*words)\s*[:–-]/iu.test(t)){flush();lines.push(t);continue}
     if(buf&&(/[.!?:]$/.test(buf)&&/^[“"[\d\p{Lu}]/u.test(t)||/^\[\d+\]\s/.test(t)))flush();
     if(buf.endsWith('-')&&/^\p{Ll}/u.test(t))buf=buf.slice(0,-1)+t;
     else buf+=(buf?' ':'')+t;
     if(buf.length>1800)flush();
    }
    flush();return '[[página '+(i+1)+']]\n'+lines.join('\n');
  }).join('\n');
  return {text:checkSource(text),note:'PDF · '+pages.length+' páginas. '+(empty?empty+' sem texto. ':'')+'Confira colunas, símbolos, hifenização e tabelas no original. Sem OCR.'};
 }catch(e){if(e.name==='PasswordException')throw Error('O PDF está protegido. Use uma cópia autorizada sem senha.');throw e}
 finally{await task.destroy().catch(()=>{})}
}
async function readArticleFile(file,progress){
 const ext=file.name.split('.').pop().toLowerCase();
 if(!file.size||file.size>50*1024*1024)throw Error('Selecione um arquivo de até 50 MB.');
 const bytes=new Uint8Array(await file.arrayBuffer());
 if(ext==='docx')return docxText(bytes);
 if(ext==='pdf')return pdfSource(bytes,progress);
 if(['txt','md'].includes(ext)){
  return {text:checkSource(new TextDecoder('utf-8',{fatal:true}).decode(bytes)),note:'Texto local · As origens indicam linhas no texto importado.'};
 }
 throw Error('Use DOCX, PDF com texto, TXT ou Markdown.');
}
