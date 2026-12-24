// Gera um DOCX novo a partir de texto simples, com alterações em WordprocessingML.
const utf=s=>new TextEncoder().encode(s);
function zip(files) {
 const h=[],c=[];let offset=0,sz=0;
 const wr=(dv,i,n)=>dv.setUint32(i,n,true),s=(dv,i,n)=>dv.setUint16(i,n,true);
 let count=0;
 for(const [path,data] of Object.entries(files)){
   const name=utf(path),b=data instanceof Uint8Array?data:utf(data);let crc=-1;
   for(const v of b){crc^=v;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
   crc=(~crc)>>>0;
   let a=new Uint8Array(30),d=new DataView(a.buffer);
   wr(d,0,0x04034b50);s(d,4,20);s(d,12,33);wr(d,14,crc);wr(d,18,b.length);wr(d,22,b.length);s(d,26,name.length);
   const cd=new Uint8Array(46);let v=new DataView(cd.buffer);wr(v,0,0x02014b50);s(v,4,20);cd.set(a.subarray(4),6);wr(v,42,offset);
   h.push(a,name,b);c.push(cd,name);offset+=a.length+name.length+b.length;sz+=cd.length+name.length;count++;
 }
 let z=new Uint8Array(22),v=new DataView(z.buffer);wr(v,0,0x06054b50);s(v,8,count);s(v,10,count);wr(v,12,sz);wr(v,16,offset);
 return new Blob([...h,...c,z],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})
}
function word(o,tracked=true){
 const esc=s=>s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const changes=tracked?o.log.filter(v=>v.op==='apply').sort((a,b)=>a.at-b.at):[];
 const run=(s,del=false)=>s.split('\t').map(p=>p?'<w:r><w:'+ (del?'delText':'t')+' xml:space="preserve">'+esc(p)+'</w:'+(del?'delText':'t')+'></w:r>':'').join('<w:r><w:tab/></w:r>');
 let pos=0,seq=0,body='',stamp=new Date().toISOString();
 const change=(kind,text)=>`<w:${kind} w:id="${++seq}" w:author="formatation" w:date="${stamp}">${run(text,kind==='del')}</w:${kind}>`;
 for(let l of (tracked?o.text:corrected(o)).split('\n')){
   const end=pos+l.length;
   let p='<w:p>'+(isHead(l)?'<w:pPr><w:spacing w:before="220" w:after="100"/><w:rPr><w:b/></w:rPr></w:pPr>':'');
   let a=pos;
   for(const h of changes.filter(x=>x.at>=pos&&x.end<=end)){
    p+=run(l.slice(a-pos,h.at-pos))+change('del',h.from)+(h.to?change('ins',h.to):'');a=h.end;
   }
   body+=p+run(l.slice(a-pos))+'</w:p>';pos=end+1;
 }
 const decl='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
 return zip({'[Content_Types].xml':decl+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>','_rels/.rels':decl+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>','word/document.xml':decl+'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+body+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1350" w:bottom="1350" w:left="1500" w:right="1350" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>'})
}
