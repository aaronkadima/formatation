// Árvore matemática local. A prévia e o Word são produzidos a partir da mesma expressão.
const texSigns=Object.fromEntries(('alpha α beta β gamma γ delta δ epsilon ϵ varepsilon ε zeta ζ eta η theta θ vartheta ϑ iota ι kappa κ lambda λ mu μ nu ν xi ξ omicron ο pi π rho ρ varrho ϱ sigma σ tau τ upsilon υ phi ϕ varphi φ chi χ psi ψ omega ω Gamma Γ Delta Δ Theta Θ Lambda Λ Xi Ξ Pi Π Sigma Σ Upsilon Υ Phi Φ Psi Ψ Omega Ω times × cdot ⋅ div ÷ ast ∗ pm ± mp ∓ leq ≤ le ≤ geq ≥ ge ≥ ne ≠ neq ≠ approx ≈ sim ∼ simeq ≃ equiv ≡ propto ∝ infty ∞ partial ∂ nabla ∇ sum ∑ prod ∏ int ∫ iint ∬ oint ∮ forall ∀ exists ∃ in ∈ notin ∉ subset ⊂ subseteq ⊆ cap ∩ cup ∪ circ ∘ degree ° percent % perp ⊥ parallel ∥ to → rightarrow → leftarrow ← Rightarrow ⇒ Leftrightarrow ⇔ ldots … cdots ⋯ langle ⟨ rangle ⟩ lvert | rvert | vert | Vert ‖ mid ∣ prime ′ sin sin cos cos tan tan sinh sinh cosh cosh tanh tanh cot cot log log ln ln exp exp lim lim inf inf max max min min det det arg arg arcsin arcsin arccos arccos arctan arctan'.match(/[^ ]+ [^ ]+/gu)||[]).map(s=>s.split(' ')));
const mathXML=t=>String(t).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
function formulaParts(text){
 const re=/\\\[([\s\S]*?)\\\]|\\\((.*?)\\\)|\$\$([\s\S]*?)\$\$|(?<![\\$])\$(?![\s$])([^\n$]+?)(?<![\s\\])\$(?!\$)/gu;
 let at=0;const parts=[];
 for(const m of text.matchAll(re)){
  if(m.index>at)parts.push({text:text.slice(at,m.index)});
  parts.push({text:m[0],tex:(m[1]??m[2]??m[3]??m[4]).trim(),display:m[1]!=null||m[3]!=null,at:m.index});
  at=m.index+m[0].length;
 }
 if(at<text.length)parts.push({text:text.slice(at)});
 return parts;
}
const withoutFormulas=t=>formulaParts(t).map(p=>p.tex==null?p.text:' ').join('');
const formulas=text=>formulaParts(text).filter(p=>p.tex!=null);
function plainMathLine(s){
 const t=s.trim();if(!/^(?:\\\[|\$\$|\\\(|\$)/u.test(t))return false;
 const f=formulas(t);
 return f.length===1&&f[0].at===0&&/^\s*(?:\([A-Za-z]?\d+(?:[.-]\d+)*[a-z]?\))?[.,;]?$/u.test(t.slice(f[0].text.length));
}
function normalizeOfficeLine(t){
 if(!plainMathLine(t))return t;
 const f=formulas(t)[0],suffix=t.slice(f.text.length);
 const tag=suffix.match(/^\s*\(([A-Za-z]?\d+(?:[.-]\d+)*[a-z]?)\)([.,;]?)$/u);
 if(tag&&!splitNumber(f.tex).label)return '\\['+f.tex+'\\tag{'+tag[1]+'}\\]'+tag[2];
 return '\\['+f.tex+'\\]'+suffix;
}
function splitNumber(s){
 const m=s.match(/^(.*)\\tag\{([A-Za-z\d.-]{1,18})\}\s*$/s);
 return m?{tex:m[1].trim(),label:'('+m[2]+')'}:{tex:s,label:''};
}
function mathTree(source){
 if(!source||source.length>4096)throw Error('Insira uma equação de até 4.096 caracteres.');
 let i=0,depth=0,budget=2400;
 const token=(value,style='')=>({kind:'token',value,style});
 const skip=()=>{while(i<source.length&&/\s/.test(source[i]))i++};
 const fail=t=>{throw Error(t+' Posição '+(i+1)+'.')};
 function group(end=''){
  if(++depth>40)fail('Expressão muito aninhada.');
  const items=[];skip();
  while(i<source.length&&(!end||source[i]!==end)){
   if(source[i]==='}')fail('Chave de fechamento inesperada.');
   if(source[i]==='_'||source[i]==='^')fail('Falta a base do índice ou expoente.');
   const base=atom();skip();
   let sub,sup;
   while(source[i]==='_'||source[i]==='^'){
    const low=source[i++]==='_';
    if(low?sub:sup)fail('Repita o índice dentro de um grupo entre chaves.');
    const val=atom(true);if(low)sub=val;else sup=val;skip();
   }
   items.push(sub||sup?{kind:'script',base,sub,sup}:base);skip();
  }
  if(end&&source[i++]!==end)fail('Falta fechar o grupo com '+end+'.');
  if(end&&!items.length)fail('Preencha todos os argumentos.');
  depth--;return {kind:'row',items};
 }
 function arg(){
  skip();if(source[i]!=='{')fail('Use chaves para delimitar o argumento.');
  i++;return group('}');
 }
 function atom(single=false){
  skip();if(--budget<0)fail('Expressão muito longa.');
  const ch=source[i++];if(!ch||/[}_^$]/.test(ch))fail('Argumento incompleto.');
  if(ch==='{')return group('}');
  if(ch!=='\\'){
   if(!single&&/\d/.test(ch)){const next=source.slice(i).match(/^\d*(?:[.,]\d+)?/)[0];i+=next.length;return token(ch+next)}
   if(/[\uD800-\uDBFF]/.test(ch)&&/[\uDC00-\uDFFF]/.test(source[i]))return token(ch+source[i++]);
   return token(ch);
  }
  const cmd=source.slice(i).match(/^[a-zA-Z]+|^./u)?.[0];if(!cmd)fail('Comando incompleto.');i+=cmd.length;
  if(['tfrac','dfrac','frac'].includes(cmd))return {kind:'frac',num:arg(),den:arg()};
  if(cmd==='sqrt'){skip();let idx;if(source[i]==='['){i++;idx=group(']')}return {kind:'root',idx,body:arg()}}
  if(['vec','hat','bar','overline','dot','ddot','tilde'].includes(cmd))return {kind:'accent',symbol:({vec:'⃗',hat:'̂',bar:'̅',overline:'̅',dot:'̇',ddot:'̈',tilde:'̃'})[cmd],body:arg()};
  if(['text','mathrm','operatorname','mathbf','mathit','mathsf','mathbb'].includes(cmd)){
   if(cmd==='text'){
    skip();if(source[i++]!=='{')fail('Delimite o texto com chaves.');
    let v='';while(i<source.length&&source[i]!=='}'){
     if(source[i]==='{')fail('Texto com grupos internos não suportado.');
     if(source[i]==='\\'&&/[{}_%#$&\\]/.test(source[i+1]))i++;
     v+=source[i++];
    }
    if(source[i++]!=='}'||!v)fail('Texto incompleto.');return token(v,'text');
   }
   return {kind:'style',style:cmd,body:arg()};
  }
  if(cmd==='left'||cmd==='right'||cmd==='big'||cmd==='Big'){skip();if(source[i]==='.'){i++;return token('')}return atom(true)}
  if(cmd==='begin'){
   const env=source.slice(i).match(/^\{(pmatrix|bmatrix|matrix|cases|aligned)\}/)?.[1];if(!env)fail('Ambiente não suportado.');
   i+=env.length+2;const end='\\end{'+env+'}',j=source.indexOf(end,i);
   if(j===-1||source.slice(i,j).includes('\\begin'))fail('Matriz incompleta ou aninhada.');
   const rows=source.slice(i,j).split(/\\\\/).map(r=>r.split('&').map(c=>c.trim()?mathTree(c.trim()):token('')));
   if(rows.length>40||rows.some(r=>r.length>16||r.length!==rows[0].length))fail('Verifique as colunas da matriz.');
   i=j+end.length;return {kind:'matrix',rows,env};
  }
  if([',',';',':',' ','quad','qquad','!'].includes(cmd))return token(cmd==='!'?'':cmd==='qquad'?'  ':cmd==='quad'?' ':' ','text');
  if(['{','}','%','_','#','&','$','|','\\'].includes(cmd))return token(cmd);
  if(Object.hasOwn(texSigns,cmd))return token(texSigns[cmd],texSigns[cmd].length>1?'mathrm':'');
  fail('Comando não reconhecido · \\'+cmd+'.');
 }
 const tree=group();if(!tree.items.length)fail('Equação vazia.');
 return tree;
}
function mathMarkup(node,word=false,style=''){
 const out=x=>x?mathMarkup(x,word,style):'';
 const w=(name,c)=>'<m:'+name+'>'+c+'</m:'+name+'>';
 const e=(name,c)=>'<'+name+'>'+c+'</'+name+'>';
 const body=node.kind==='style'?'':out(node.body);
 switch(node.kind){
  case 'row':{const children=node.items.map(out).join('');return word?children:e('mrow',children)}
  case 'token':{
   const t=mathXML(node.value),variant=node.style||style;
   if(word){
    const sty=({text:'p',mathrm:'p',operatorname:'p',mathbf:'b',mathit:'i',mathbb:'p',mathsf:'p'})[variant];
    const scr=variant==='mathbb'?'<m:scr m:val="double-struck"/>':variant==='mathsf'?'<m:scr m:val="sans-serif"/>':'';
    return w('r',(variant==='text'?w('rPr','<m:nor/>'):sty?w('rPr',scr+'<m:sty m:val="'+sty+'"/>'):'')+'<m:t xml:space="preserve">'+t+'</m:t>');
   }
   const tag=variant==='text'?'mtext':/^\d/.test(node.value)?'mn':/^[\p{L}]+$/u.test(node.value)?'mi':'mo';
   const fmt=({mathrm:'normal',operatorname:'normal',mathbf:'bold',mathit:'italic',mathbb:'double-struck',mathsf:'sans-serif'})[variant];
   return '<'+tag+(fmt?' mathvariant="'+fmt+'"':'')+'>'+t+'</'+tag+'>';
  }
  case 'style':return mathMarkup(node.body,word,node.style);
  case 'frac':return word?w('f',w('num',out(node.num))+w('den',out(node.den))):e('mfrac',out(node.num)+out(node.den));
  case 'root':return word?w('rad',w('radPr','<m:degHide m:val="'+(node.idx?'0':'1')+'"/>')+w('deg',out(node.idx))+w('e',body)):node.idx?e('mroot',body+out(node.idx)):e('msqrt',body);
  case 'script':{
   const sub=out(node.sub),sup=out(node.sup),base=out(node.base);
   if(word)return w(node.sub&&node.sup?'sSubSup':node.sub?'sSub':'sSup',w('e',base)+(node.sub?w('sub',sub):'')+(node.sup?w('sup',sup):''));
   return e(node.sub&&node.sup?'msubsup':node.sub?'msub':'msup',base+sub+sup);
  }
  case 'accent':return word?w('acc',w('accPr','<m:chr m:val="'+mathXML(node.symbol)+'"/>')+w('e',body)):'<mover accent="true">'+body+e('mo',mathXML(node.symbol))+'</mover>';
  case 'matrix':{
   const [l,r]=({pmatrix:['(',')'],bmatrix:['[',']'],cases:['{','']})[node.env]||['',''];
   const rows=node.rows.map(row=>word?w('mr',row.map(cell=>w('e',out(cell))).join('')):e('mtr',row.map(cell=>e('mtd',out(cell))).join(''))).join('');
   if(word)return l?w('d',w('dPr','<m:begChr m:val="'+l+'"/><m:endChr m:val="'+r+'"/>')+w('e',w('m',rows))):w('m',rows);
   return e('mrow',(l?e('mo',l):'')+e('mtable',rows)+(r?e('mo',r):''));
  }
 }
 throw Error('Elemento matemático incompatível.');
}
function typeset(part){
 const {tex,label}=splitNumber(part.tex);
 const math='<math xmlns="http://www.w3.org/1998/Math/MathML" aria-label="'+mathXML(tex)+'" display="'+(part.display?'block':'inline')+'">'+mathMarkup(mathTree(tex))+'</math>';
 return part.display?'<span class="eqLine">'+math+(label?'<span>'+esc(label)+'</span>':'')+'</span>':math+esc(label);
}
function renderedText(text){
 return formulaParts(text).map(p=>{if(p.tex==null)return esc(p.text);try{return typeset(p)}catch{return '<code class="badMath">'+esc(p.text)+'</code>'}}).join('');
}
function wordMathRuns(t){
 const display=plainMathLine(t);
 const run=x=>'<w:r><w:t xml:space="preserve">'+mathXML(x)+'</w:t></w:r>';
 return formulaParts(t).map(p=>{
  if(p.tex==null)return run(p.text);
  try{
   const {tex,label}=splitNumber(p.tex);
   const math='<m:oMath>'+mathMarkup(mathTree(tex),true)+'</m:oMath>';
   return (display&&p.display?'<m:oMathPara>'+math+'</m:oMathPara>':math)+(label?run('  '+label):'');
  }catch{return run(p.text)}
 }).join('');
}
function equationWarnings(r){
 const warnings=[];
 for(const k of articleKeys){
  const text=r.output[k],parts=formulaParts(text);
  if(parts.some(p=>p.tex==null&&/\\[()[\]]|\$\$/.test(p.text)))warnings.push('Delimitador matemático incompleto em '+r.names[k]+'.');
  for(const p of parts)if(p.tex!=null)try{mathTree(splitNumber(p.tex).tex)}catch{warnings.push('Há uma expressão não reconhecida em '+r.names[k]+'. O Word manterá o código como texto.');break}
 }
 return warnings;
}

// Importa somente a notação do próprio documento. Nenhum XML de origem é inserido no HTML.
function officeEquation(node){
 const specialize=(v,tag)=>Array.from(v.children).find(x=>x.localName===tag);
 function convert(n,d=0){
  if(!n||d>65)throw Error('Construção matemática não reconhecida.');
  const name=n.localName,children=Array.from(n.children),get=x=>convert(specialize(n,x),d+1);
  const items=()=>children.filter(v=>!v.localName.endsWith('Pr')).map(x=>convert(x,d+1)).join('');
  const val=(key,fallback)=>attrLocal(oneTag(n,key),'val')??fallback;
  const lit=v=>v.replace(/[{}$%_#&\\]/g,x=>'\\'+x);
  if(name==='r'){
   const text=children.filter(x=>x.localName==='t').map(x=>x.textContent).join('');
   if(!text&&children.some(x=>!x.localName.endsWith('Pr')))throw Error('Símbolo ausente.');
   const style=val('sty',''),script=val('scr','');
   const tag=oneTag(n,'nor')?'text':script==='double-struck'?'mathbb':script==='sans-serif'?'mathsf':style==='p'?'mathrm':style==='b'?'mathbf':'';
   return tag&&text?'\\'+tag+'{'+lit(text)+'}':lit(text);
  }
  if(name==='f'){
   if(!['bar',''].includes(val('type','bar')))throw Error('Tipo de fração não suportado.');
   return '\\frac{'+get('num')+'}{'+get('den')+'}';
  }
  if(name==='rad'){
   const index=specialize(n,'deg')&&val('degHide','0')!=='1'?get('deg'):'';
   return '\\sqrt'+(index?'['+index+']':'')+'{'+get('e')+'}';
  }
  if(['sSub','sSup','sSubSup'].includes(name)){
   return '{'+get('e')+'}'+(name!=='sSup'?'_{'+get('sub')+'}':'')+(name!=='sSub'?'^{'+get('sup')+'}':'');
  }
  if(name==='nary'){
   const op=val('chr','∫'),sub=specialize(n,'sub')&&val('subHide','0')!=='1'?get('sub'):'',sup=specialize(n,'sup')&&val('supHide','0')!=='1'?get('sup'):'';
   return lit(op)+(sub?'_{'+sub+'}':'')+(sup?'^{'+sup+'}':'')+'{'+get('e')+'}';
  }
  if(name==='d'){
   const l=val('begChr','('),r=val('endChr',')'),es=children.filter(x=>x.localName==='e').map(x=>convert(x,d+1));
   return lit(l)+es.join(lit(val('sepChr','|')))+lit(r);
  }
  if(name==='func')return get('fName')+'{'+get('e')+'}';
  if(name==='bar'&&val('pos','top')==='top')return '\\bar{'+get('e')+'}';
  if(name==='acc'){
   const mark=({'⃗':'vec','̂':'hat','̅':'bar','̇':'dot','̈':'ddot','̃':'tilde'})[val('chr','̂')];
   if(!mark)throw Error('Acento matemático não reconhecido.');
   return '\\'+mark+'{'+get('e')+'}';
  }
  if(name==='m'){
   const rows=children.filter(x=>x.localName==='mr').map(row=>Array.from(row.children).filter(x=>x.localName==='e').map(x=>convert(x,d+1)).join('&'));
   return '\\begin{matrix}'+rows.join('\\\\')+'\\end{matrix}';
  }
  if(name==='eqArr')return '\\begin{aligned}'+children.filter(x=>x.localName==='e').map(x=>convert(x,d+1)).join('\\\\')+'\\end{aligned}';
  if(['e','num','den','sup','sub','deg','fName','oMath','oMathPara','box'].includes(name))return items();
  throw Error('Elemento de equação não suportado.');
 }
 const tex=convert(node).trim();mathTree(tex);return tex;
}
function eqSourceLines(raw){
 let page=0;const found=[];
 const lines=raw.split('\n');
 for(let i=0;i<lines.length;i++){
  const t=lines[i];
  const tag=t.match(/^\[\[página (\d+)\]\]/);if(tag)page=+tag[1];
  const group=collectFormula(lines,i);
  for(const f of formulas(group?.text||t))found.push({...f,line:i+1,page});
  if(group)i=group.end;
 }
 return found;
}
function normalizeMathInput(text){
 const t=text.trim().replace(/\s*\n\s*/g,' '),parts=formulas(t);
 return parts.length===1&&parts[0].text===t?parts[0].tex:t;
}
function mathPreviewPanel(t){
 const parts=formulas(t);if(!parts.length)return '';
 return '<div class="mathBox"><b>Equações da seção</b>'+parts.map(p=>'<div class="eqView">'+renderedText(p.text)+'</div>').join('')+'</div>';
}
let eqDialog=null;
function openEquation(){
 const s=paperState,k=s.section,body=s.result.output[k],box=$('#art-body');
 const from=box.selectionStart??body.length,to=box.selectionEnd??from;
 const source=eqSourceLines(s.raw),here=formulas(body);
 eqDialog={s,k,body,from,to,source,here};
 const item=(p,i)=>'<option value="'+i+'">'+(p.line?'Linha '+p.line+' · ':'')+esc(p.tex.slice(0,96))+'</option>';
 modal('Inserir ou editar equação',`<div class="eqDialog">
 ${source.length?'<label>Equações da fonte<select id="eq-source"><option value="">Escolha uma expressão do original</option>'+source.map(item).join('')+'</select></label>':''}
 ${here.length?'<label>Na seção atual<select id="eq-replace"><option value="">Inserir nova equação</option>'+here.map(item).join('')+'</select></label>':''}
 <label>Expressão em LaTeX<textarea id="eq-code" maxlength="4096" spellcheck="false" placeholder="Transcreva a expressão do original."></textarea></label>
 <div class="row mathTools">${['Fração','Raiz','Índice','Expoente','Somatório','Letras gregas'].map((t,i)=>paperButton(t,'eq-tool:'+i,'small')).join('')}</div>
 <label>Posição<select id="eq-mode"><option value="end">Em linha separada no fim da seção</option><option value="inline">No cursor, dentro do texto</option><option value="block">Após o parágrafo do cursor</option></select></label>
 <div class="eqView" id="eq-preview" role="status"></div>
 <p>Para usar o cursor, posicione-o no texto antes de abrir este editor. Confira os símbolos e as unidades. Para numerar, use <code>\\tag{1}</code> com o número do original. Nenhum valor é calculado pelo editor.</p>
 <div class="row">${paperButton('Inserir equação','eq-save','primary','id="eq-save" disabled')}${paperButton('Cancelar','eq-cancel')}</div></div>`);
 const code=$('#eq-code'),sel=$('#eq-source'),rep=$('#eq-replace'),mode=$('#eq-mode');
 if(sel)sel.onchange=()=>{if(sel.value!==''){const selected=source[+sel.value];code.value=selected.tex;if(!rep?.value)mode.value=selected.display?'end':'inline';updateEquation()}};
 if(rep)rep.onchange=()=>{
  const editing=rep.value!=='',part=here[+rep.value];mode.disabled=editing;$('#eq-save').textContent=editing?'Substituir equação':'Inserir equação';
  if(editing){code.value=part.tex;mode.value=part.display?'block':'inline'}updateEquation();
 };
 code.oninput=mode.onchange=updateEquation;
 if(to>from&&formulas(body.slice(from,to)).length===1){
  const chosen=here.findIndex(h=>h.at===from&&h.at+h.text.length===to);
  if(chosen>=0&&rep){rep.value=String(chosen);rep.onchange()}
 }
 updateEquation();
}
function updateEquation(){
 const preview=$('#eq-preview'),save=$('#eq-save'),code=normalizeMathInput($('#eq-code').value);
 save.disabled=true;err('');
 if(!code){preview.textContent='A prévia aparecerá aqui.';return}
 try{
  if(/\\[()[\]]|\$/.test(code))throw Error('Insira uma expressão por vez, sem delimitadores internos.');
  preview.innerHTML=typeset({tex:code,display:$('#eq-mode').value!=='inline'});save.disabled=false;
 }catch(e){preview.textContent=e.message}
}
function formulaTool(i){
 const code=$('#eq-code'),v=code.value.slice(code.selectionStart,code.selectionEnd);
 const entry=['\\frac{'+v+'}{}','\\sqrt{'+v+'}','_{'+v+'}','^{'+v+'}','\\sum_{'+v+'}^{}','\\alpha '][i];
 const pos=code.selectionStart;code.setRangeText(entry,code.selectionStart,code.selectionEnd,'end');code.focus();
 const empty=entry.indexOf('{}');if(empty>=0)code.setSelectionRange(pos+empty+1,pos+empty+1);
 updateEquation();
}
function insertEquation(){
 const d=eqDialog,s=paperState,k=s.section;
 if(!d||s!==d.s||k!==d.k||d.body!==s.result.output[k])return err('A seção mudou. Reabra o editor de equações.');
 updateEquation();if($('#eq-save').disabled)return;
 const v=normalizeMathInput($('#eq-code').value),mode=$('#eq-mode').value,rep=$('#eq-replace')?.value||'';
 let start=d.to,end=start,format=mode==='inline'?'\\('+v+'\\)':'\\['+v+'\\]';
 if(rep!==''){const h=d.here[+rep];start=h.at;end=h.at+h.text.length}
 else if(mode==='end'){start=end=d.body.length;format=(d.body.trim()?'\n\n':'')+format}
 else if(mode==='block'){
  let next=d.body.indexOf('\n',start);if(next<0)next=d.body.length;
  start=end=next;format=(start?'\n\n':'')+format;
 }else if(d.here.some(h=>start>h.at&&start<h.at+h.text.length))return err('Use o seletor da seção para editar uma equação existente.');
 setArticleSection(d.body.slice(0,start)+format+d.body.slice(end));eqDialog=null;closeDialog();
 const area=$('#art-body');area.focus();area.setSelectionRange(start,start+format.length);notice('Equação registrada. Confira a leitura integral.');
}

function followingEquation(lines,index){
 for(let j=index+1;j<=index+3&&j<lines.length;j++){
  const t=lines[j].trim();if(!t)continue;
  return plainMathLine(collectFormula(lines,j)?.text||t);
 }
 return false;
}
function collectFormula(lines,index){
 const first=lines[index].trim();
 if(!/^(?:\$\$|\\\[|\\begin\{equation\*?\})/.test(first))return;
 const endOf=first.startsWith('$$')?'$$':first.startsWith('\\[')?'\\]':first.startsWith('\\begin{equation*}')?'\\end{equation*}':'\\end{equation}';
 let text=first;
 for(let end=index;end<lines.length&&end<=index+70&&text.length<4100;end++){
  if(end>index){if(articleHeading(lines[end].trim()))break;text+=' '+lines[end].trim()}
  if(text.indexOf(endOf,2)>-1){
   if(first.startsWith('\\begin'))text='\\['+text.replace(/^\\begin\{equation\*?\}/,'').replace(endOf,'\\]');
   return {text,end};
  }
 }
}
function equationProvenance(s){
 const from=new Map();
 for(const f of eqSourceLines(s.raw||'')){
  if(!from.has(f.tex))from.set(f.tex,[]);
  from.get(f.tex).push((f.page?'p. '+f.page+' · ':'')+'linha '+f.line);
 }
 return articleKeys.flatMap(k=>formulas(s.result.output[k]).map(f=>{
  const sources=from.get(f.tex);
  return s.result.names[k]+' · '+(sources?sources.slice(0,5).join(', '):'sem correspondência literal · conferir original')+' · '+f.text;
 }));
}
function safeEquationChange(before,after){
 const extract=t=>formulas(t).map(f=>f.text);
 return JSON.stringify(extract(before))===JSON.stringify(extract(after));
}

