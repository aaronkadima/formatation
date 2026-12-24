// Reúnem-se apenas fragmentos tipográficos contíguos. Nunca se escreve uma ponte.
const sentenceEnd=t=>/[.!?][\]”"’')]*$/u.test(t)&&!/(?:\bfig|\bet al|\be\.g|\bi\.e|\beq|\bdr)\.$/i.test(t);
const needsContext=t=>/^(?:(?:e|ou|mas|porque|pois|que|embora isso|isto|isso|aquilo|ele[s]?|ela[s]?|estes|estas|esse[s]?|essa[s]?|tais|des[ts][ae]s?|dis[ts]o|nesse[s]?|nessa[s]?|neles?|nelas?|ambos|ambas|aquelas?|aqueles?|cujo[s]?|cuja[s]?|porem|portanto|assim|ademais|entretanto|contudo|logo|alem disso|ou seja|por isso|nesse sentido|em seguida|dessa forma|deste modo|por outro lado|por sua vez|a seguir|a partir disso|respectivamente|tambem|nes[ts][ae]s?\s+(?:caso|casos|condic|configurac|situac|contexto)\w*|por conseguinte|com isso|isto e|de acordo com isso|ao contrario|no entanto|ja a|ja o|a mesma|o mesmo|a referida|o referido|tal|they|it|its|their|these|those|such|them|which|whose|whereas|hence|therefore|thus|likewise|similarly|nevertheless|however|furthermore|moreover|subsequently|then|consequently|accordingly|also|in addition|as a result|in contrast|on the other hand|for this reason|in this case|in turn|in this context|based on these|as such|the latter|the former|and|but|or|respectively)\b|(?:est[ae]|this)\s+(?!(?:estudo|artigo|trabalho|pesquisa|dissertacao|tese|investigacao|study|work|thesis|paper|research|dissertation)\b))/u.test(fold(t).replace(/^[“"(\s]+/,''));
function sentenceStart(s){
 const t=s.replace(/^[“"(\s\[]+/,'');
 return /^(?:\p{Lu}|[−+-]?\d+(?:[.,]\d+)?\s*(?:%|[a-zA-Z])|[a-zA-Zα-ω]\s*[<=>≤≥])/u.test(t)&&!/^(\p{L}|\d+)[.)]\s/u.test(t);
}
function wrappedLine(lines,index,first){
 let text=first,end=index,pageEnd=0,pendingPage=0;
 for(let j=index+1;j<lines.length&&j<=index+35&&text.length<4000&&!sentenceEnd(text);j++){
  const next=lines[j].trim().replace(/\s+/g,' ');
  const mark=next.match(/^\[\[página (\d+)\]\]$/i);
  if(mark){pendingPage=+mark[1];continue}
  if(!next||articleHeading(next)||mediaCaption(next)||plainMathLine(next)||/^(?:\$\$|\\\[|\\begin\{equation)/.test(next)||/^(?:#|\||\*|[•▪]|(?:fonte|nota|source|objetivos?|results|resultados?|methods|resumo|abstract|palavras.chave|key\s*words)\s*[:–-]|\d+[.)]\s+)|^(?:[^\p{Ll}]+)$/iu.test(next)&&!/^\p{Ll}/u.test(next))break;
  if(/[:;]$/.test(text)||/^\p{Lu}/u.test(next)&&!/[,-]$/.test(text)&&!/\b(?:de|na|o|a|da|do|the|in|of|for|and|with|e|para|em|ou|ao|no|por|com|das|dos|um|uma|nos|nas|fig\.|al\.)$/i.test(text))break;
  text+=(text.endsWith('-')?'':' ')+next;end=j;pageEnd=pendingPage;
 }
 return {text,end,pageEnd:end===index?0:pageEnd};
}
// Uma unidade começa com uma frase autônoma e inclui suas continuações adjacentes.
// O agrupamento antecede a pontuação. Uma continuação não concorre sozinha.
function makeUnits(rows){
 const units=[];let last;
 for(const x of rows){
  if(!x.eligible){last=null;continue}
  const tied=last&&last.len+x.len<700&&x.group===last.group&&x.id===last.items.at(-1).id+1&&(x.line<=last.items.at(-1).endLine+(x.equation||last.items.at(-1).equation?3:1)||x.page>0&&x.page===last.items.at(-1).page+1&&x.line<=last.items.at(-1).endLine+2);
  if(x.dependent||x.equation&&tied){
   if(!tied){x.orphan=true;last=null;continue}
   last.items.push(x);last.len+=x.len;last.score=Math.max(last.score,x.score);
   x.anchor=last.items[0].id;
  }else{
   last={items:[x],group:x.group,role:x.role,section:x.section,bin:x.bin,score:x.score,len:x.len};
   units.push(last);
  }
 }
 return units;
}
function selectPassages(units,key,limit,seen){
 const pool=units.filter(u=>u.bin===key&&u.section!=='abstract');
 if(!pool.length)return [];
 const groups=[];
 let last;
 for(const u of pool){
  const x=u.items[0];
  if(!last||last.key!==x.group||last.end+1!==x.id||last.line+1<x.line){
   last={key:x.group,items:[]};groups.push(last);
  }
  last.items.push(u);last.end=u.items.at(-1).id;last.line=u.items.at(-1).endLine;
 }
 // Janela contígua por subseção, sem truncar a última frase.
 const choices=[];
 for(const g of groups){
  const win=g.items;let best,score=0,len=0,j=0;
  for(let i=0;i<win.length;i++){
   while(j<win.length&&(len+win[j].len<=limit||j===i)&&j-i<85){
    score+=Math.max(.2,win[j].score);len+=win[j].len;j++;
   }
   const weight=score+(i===0?3:0);
   if(!best||weight>best.weight)best={i,j,weight};
   score-=Math.max(.2,win[i].score);len-=win[i].len;
  }
  if(best)choices.push({units:win.slice(best.i,best.j),weight:best.weight,first:win[best.i].items[0].id});
 }
 let used=0;const chosen=[];
 for(const group of choices.sort((a,b)=>b.weight-a.weight||a.first-b.first)){
  for(const u of group.units){
   if(chosen.length&&used+u.len>limit*1.15)break;
   const signature=u.items.map(r=>r.text).join(' ');
   if(seen.has(signature))continue;
   seen.add(signature);used+=u.len;chosen.push(...u.items);
  }
  if(used>=limit||chosen.length>=85)break;
 }
 return chosen.sort((a,b)=>a.id-b.id);
}
function passageText(rows){
 let text='',prev;
 for(const x of rows){
  const adjacent=prev&&!x.equation&&!prev.equation&&(prev.line===x.line||x.dependent)&&prev.group===x.group&&prev.id+1===x.id;
  text+=(prev?(adjacent?' ':'\n\n'):'')+x.original;
  prev=x;
 }
 return text;
}
function abstractPassage(units,picks){
 const explicit=units.filter(u=>u.section==='abstract'),out=[];
 if(explicit.length){
  let total=0;
  for(const u of explicit){
   if(u.group!==explicit[0].group||total+u.len>250||out.length&&out.at(-1).id+1!==u.items[0].id)break;
   out.push(...u.items);total+=u.len;
  }
  return out;
 }
 const used=new Set();
 for(const [k,role] of [['intro','aim'],['methods','methods'],['results','results'],['conclusion','conclusion']]){
  const x=picks[k].find(x=>!x.dependent&&!x.equation&&!x.text.endsWith(':')&&x.role===role&&x.len<=72&&!mediaCalls(x.text).length&&!/\[[\d,– -]+\]/.test(x.text));
  if(x&&!used.has(x.original)&&out.reduce((n,y)=>n+y.len,0)+x.len<=245){out.push(x);used.add(x.original)}
 }
 return out;
}
function passageWarnings(r){
 const issues=[];
 if(r.src.rows.some(x=>x.orphan||!x.eligible))issues.push('Trechos incompletos ou sem antecedente foram deixados de fora. Confira os inícios de seção em Origem.');
 if(!r.title.trim())issues.push('Título não identificado na fonte.');
 if(!r.keywords.trim())issues.push('Palavras-chave não identificadas na fonte.');
 for(const k of articleKeys){
  if(k==='references'||!r.output[k])continue;
  const first=r.output[k].trim();
  if(!plainMathLine(first.split('\n')[0])&&(needsContext(first)||!sentenceStart(first)))issues.push('Verifique a frase que abre a seção “'+r.names[k]+'”. Pode faltar o antecedente.');
  if(!sentenceEnd(first)&&!plainMathLine(first.split('\n').at(-1)))issues.push('Confira o fim da seção “'+r.names[k]+'”. O texto parece interrompido.');
  if(r.output[k]!==r.initial[k])issues.push('“'+r.names[k]+'” foi editada. Compare com a seleção da fonte antes de exportar.');
 }
 if(r.title&&r.title!==r.src.autoTitle||r.keywords!==r.src.keywords.join('; '))issues.push('O título ou as palavras-chave diferem da extração da fonte. Confira a edição.');
 return issues;
}

function transitionView(s){
 const {output,names}=s.result,k=s.section;
 if(k==='abstract'||k==='references')return '';
 const i=mediaBodyKeys.indexOf(k),prev=mediaBodyKeys.slice(0,i).reverse().find(x=>output[x].trim()),next=mediaBodyKeys.slice(i+1).find(x=>output[x].trim());
 const block=(key,last)=>{
  const p=mediaParagraphs(output[key]);
  const part=p.length?splitSentences(last?p.at(-1):p[0]):[];
  const text=(last?part.at(-1):part[0])||'Nenhum trecho selecionado.';
  return '<div><small>'+esc(names[key])+' · '+(last?'fim':'início')+'</small><p>'+renderedText(text)+'</p></div>';
 };
 return '<details class="transitionView"><summary>Conferir transição entre seções</summary>'+(prev?block(prev,true)+block(k,false):'')+(prev&&next?'<hr>':'')+(next?block(k,true)+block(next,false):'')+'</details>';
}

