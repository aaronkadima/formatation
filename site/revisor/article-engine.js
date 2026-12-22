// Composição extrativa. A unidade de proveniência é uma frase ou uma referência da fonte.
const articleKeys=['abstract','intro','methods','results','discussion','conclusion','references'];
const articleLabels={
 pt:['Resumo','Introdução','Materiais e métodos','Resultados','Discussão','Conclusões','Referências'],
 en:['Abstract','Introduction','Materials and methods','Results','Discussion','Conclusions','References']
};
function articleNames(lang,type){
 const a=[...articleLabels[lang]];
 if(type==='review'){a[2]=lang==='pt'?'Estratégia de revisão':'Review methods';a[3]=lang==='pt'?'Síntese das evidências':'Evidence synthesis'}
 return Object.fromEntries(articleKeys.map((k,i)=>[k,a[i]]));
}
const chapterTypes=[
 ['skip',/^(?:agradecimentos?|dedicatoria|epigrafe|prefacio|sumario|lista de .+|anexos?|apendices?|appendix|acknowledgments?|table of contents|list of .+|abbreviations)(?:\s+[a-z0-9])?$/],
 ['abstract',/^(?:resumo|abstract|resumen|summary)(?: geral)?$/],
 ['references',/^(?:referencias(?: bibliograficas)?|bibliografia|referencial bibliografico|obras citadas|literatura citada|works cited|references|bibliography|literature cited)$/],
 ['conclusion',/^(?:conclusoes|conclusao|conclusions?|consideracoes finais|concluding remarks|sintese conclusiva|conclusoes gerais|conclusoes finais|general conclusions)(?: e .+| and .+)?$/],
 ['methods',/^(?:materiais e metodos?|material e metodos?|material e metodologia|material and methods|materials and methods|materials? & methods|methods?(?: and materials)?|metodologia|metodos?|procedimentos de pesquisa|metodos? de pesquisa|analise de dados|delineamento experimental|procedimentos metodologicos|research methods|methodology|experimental (?:program(?:me)?|procedures?|study|methods|investigation|setup)|programa experimental|procedimentos experimentais|procedimento experimental|estrategia de (?:busca|revisao)|review methods|search strategy|desenho do estudo|amostragem|analise estatistica|protocolo de revisao|statistical analysis)(?:\s+(?:da|do|de|e|and)\s+.{1,50})?$/],
 ['combined',/^(?:resultados? e discuss(?:ao|oes)|discussao dos resultados|results? and discussion|results? & discussion|analise e discussao dos resultados)$/],
 ['results',/^(?:resultados?|results?|achados|findings|experimental results|principais resultados|analise dos resultados|apresentacao dos resultados|sintese das evidencias|evidence synthesis)(?:\s+(?:experimentais|obtidos|da .+|do .+|de .+))?$/],
 ['discussion',/^(?:discussao|discussion|general discussion|limitacoes|implicacoes|study limitations|limitations|perspectivas futuras|future work)(?:\s+(?:da|do|de|e|and)\s+.{1,45})?$/],
 ['aim',/^(?:(?:general |specific )?(?:aims?|objectives?)|objetivos?(?: gerais?| geral| especificos?)?|questao de pesquisa|hipoteses?)$/],
 ['background',/^(?:revisao (?:de literatura|da literatura|bibliografica|teorica)|referencial teorico|estado da arte|fundamentacao teorica|literature review|theoretical framework|related work|background|estado do conhecimento)$/],
 ['intro',/^(?:introducao|introduction|contextualizacao|justificativa|problema de pesquisa|motivacao|general introduction|introducao geral|apresentacao)$/]
];
function articleHeading(line){
 if(line.length>125||/[.·…]{2,}\s*\d+\s*$/.test(line))return '';
 const s=fold(line).replace(/^\s*#{1,6}\s*/,'').replace(/^(?:(?:capitulo|chapter|secao|section)\s+)?(?:[ivxlcdm]+|\d+(?:\.\d+)*)(?:[.) –—:-]+\s*|$)/i,'').replace(/[:.\s]+$/,'').trim();
 return chapterTypes.find(([,rx])=>rx.test(s))?.[0]||'';
}
const articleStop=new Set(('a ao aos as na no nas nos dos da das de do e o em como ou que com um uma sao foi ser para por entre sobre sua seu suas seus este esta estes estas estudo estudos analise resultados resultado pesquisa trabalho dissertação dissertacao tese artigo apresentaram foram mais tambem pode podem tem muito utilizando partir cada apos quando pelos pelas pela pelo nos duas dois maior assim neste nesta tanto the of for from this that those these and was were with has have can study studies paper research results used showed their been between into than each they are using not also based after which its our').split(' '));
const aTokens=s=>fold(s).match(/[\p{L}][\p{L}\p{N}-]{2,}/gu)?.filter(x=>!articleStop.has(x))||[];
const cue={
 aim:/\b(?:objetiv\w*|visou|buscou|investigou|avaliou|analisou|examinou|objetivo|aims?|aimed|investigates?|evaluates?|investigated|examined|assessed|objective)\b/,
 methods:/\b(?:ensaia\w+|foram (?:testad|utilizad|avaliad|executad|coletad|medid|selecionad|moldad|analisad)\w+|procedimento|amostra[s]?|utilizou-se|experimental program|were (?:tested|cast|evaluated|analysed|analyzed|measured)|collected|included studies|databases|busca sistematica|bases de dados|criterios de inclusao|prisma)\b/,
 results:/\b(?:observou-se|obteve-se|aumentou|reduziu|diminuiu|atingiu|variou|media de|os resultados|resultados (?:indicam|mostr\w+)|was observed|results?|increased|decreased|reached|findings|higher than|lower than)\b/,
 discussion:/\b(?:sugere\w*|esse comportamento|esta diferenca|pode ser|pode estar|provavelmente|limitac\w+|evidencia\w*|interpret\w+|corrobora\w*|em contraste|ao contrario|em concordancia|difere de|coerente com|suggest\w*|may be|could be|likely|consistent with|limitation\w*|in contrast|in agreement)\b/,
 conclusion:/\b(?:conclui-se|concluiu-se|em sintese|concluimos|em conclusao|in conclusion|we conclude|it was concluded|in summary|overall)\b/,
 gap:/\b(?:lacuna|escass\w*|ainda nao|no entanto|contudo|poucos estudos|limited evidence|however|few studies|remains unclear|little is known)\b/
};
function rhetorical(s,section){
 const r=fold(s);
 if(cue.aim.test(r)&&['','abstract','intro','aim'].includes(section)&&/objetiv|estudo|trabalho|dissertacao|pesquisa|study|aim|thesis|paper|objective/.test(r))return 'aim';
 if(section==='aim')return 'aim';
 if(['methods','results','discussion','conclusion','background','intro'].includes(section))return section;
 if(cue.conclusion.test(r))return 'conclusion';
 if(cue.discussion.test(r))return 'discussion';
 if(section==='combined')return 'results';
 if(cue.methods.test(r))return 'methods';
 if(cue.results.test(r))return 'results';
 return 'intro';
}
function splitSentences(t){
 // Não separar decimais, chamadas bibliográficas, abreviações ou iniciais de autores.
 const cut=/[.!?](?:["”’)]*)\s+(?=[“"(\p{Lu}\d])/gu;let start=0,out=[];
 for(const m of t.matchAll(cut)){
  const at=m.index+1;
  const end=t.slice(Math.max(start,at-16),at);
  if(/\b(?:al|et|figs?|eqs?|tab|ref|prof|dr|dra|vs|e\.g|i\.e|p|no|cf)\.$/iu.test(end)||(/(?:^|\s)[A-Z]\.$/.test(end)&&!/\b(?:série|series|group|grupo|amostra|sample|tipo|type|condição|specimen|lote|class|classe)\s+[A-Z]\.$/iu.test(end))||/^\s*\d+\.$/.test(t.slice(start,at)))continue;
  const next=m.index+m[0].length;out.push(t.slice(start,next).trim());start=next;
 }
 if(t.slice(start).trim())out.push(t.slice(start).trim());
 return out;
}
function polishExtract(s,lang){
 if(/["“”]|10\.\d{4,9}\//u.test(s))return s;
 if(lang==='en')return s.replace(/^This (?:dissertation|thesis) (?:aims|aimed) to /i,'This study aimed to ').replace(/^The (?:main )?objective of (?:this|the present) (?:dissertation|thesis) was to /i,'This study aimed to ').replace(/\bin order to\b/g,'to');
 return s.replace(/^(?:O objetivo (?:geral )?d(?:esta|a presente) (?:dissertação|tese|pesquisa)|O objetivo (?:geral )?d(?:este|o presente) (?:estudo|trabalho)) (?:foi|é) (?:o de )?/i,'Este estudo teve por objetivo ')
 .replace(/^A presente (?:dissertação|tese|pesquisa) (?:teve como objetivo|objetivou|visou) /i,'Este estudo teve por objetivo ')
 .replace(/^(?:Na presente|Nesta) (?:dissertação|tese),? /i,'Neste estudo, ')
 .replace(/^(?:A presente|Esta) (?:dissertação|tese) (investiga|avalia|analisa|discute|investigou|avaliou|analisou|discute|apresenta)\b/i,'Este estudo $1')
 .replace(/^O presente trabalho /i,'Este estudo ').replace(/\bcom o objetivo de (?=[\p{L}]+(?:ar|er|ir)\b)/gu,'para ');
}
function scientificFacts(t){
 const values=t.match(/[−+-]?\d+(?:[.,]\d+)*(?:[eE][+-]?\d+)?(?:\s*(?:%|MPa|GPa|kPa|Pa|kN|N|kW|MW|mm²|cm²|m²|mm³|m³|mm|cm|km|kg|mg|mL|m|°C|°|Hz|s|min|h)(?![\p{L}\p{N}]))?/gu)||[];
 const protectedWords=t.match(/(?<![\p{L}\p{N}])(?:[A-Z]{2,}\d*|[Rr]²|[α-ωΑ-Ω])(?![\p{L}\p{N}])|\b[pPrR]\s*(?:<=|>=|[<>=≤≥])\s*(?=[−+\d-])/gu)||[];
 const cites=t.match(/\[[\d ,;–-]+\]|\([^()\n]{1,140}(?:19|20)\d{2}[a-z]?\)/gi)||[];
 return [...values.map(v=>v.replace(/\s/g,'')),...protectedWords.map(v=>v.replace(/\s/g,'')),...cites];
}
function safeAlternative(original,proposed,translation=false){
 if(!proposed.trim()||proposed.length>Math.max(400,original.length*2.1))return false;
 if(JSON.stringify(scientificFacts(original))!==JSON.stringify(scientificFacts(proposed)))return false;
 const uncertain=s=>/\b(?:may|might|could|suggest\w*|likely|possibly|appears?|potentially|pode|podem|poderia\w*|parece\w*|suger\w*|possivel\w*|provavel\w*)\b/.test(fold(s));
 if(uncertain(original)&&!uncertain(proposed))return false;
 const count=s=>(fold(s).match(/\b(?:nao|not|never|nunca|sem|without|nenhum|nenhuma|neither|nor|cannot|no(?= (?:evidence|significant|difference|effect|change|increase|decrease)))\b/g)||[]).length;
 if(count(original)!==count(proposed))return false;
 const direction=s=>(fold(s).match(/\b(?:aument\w*|cresceu|elevou|higher|high|increas\w*|greater|maior(?:es)?|diminui\w*|redu[cz]\w*|menor(?:es)?|decreas\w*|lower|smaller|less)\b/g)||[]).map(w=>/^(?:aument|cresceu|elevou|high|increas|greater|maior)/.test(w)?'+':'-').join('');
 if(direction(original)!==direction(proposed))return false;
 const hasCausal=s=>/\b(?:causou|provou|comprovou|demonstrou que|garante|caused|proves?|proved|guarantees?)\b/.test(fold(s));
 if(!hasCausal(original)&&hasCausal(proposed))return false;
 if(!translation){
  const terms=new Set(aTokens(proposed)),prev=new Set(aTokens(original));
  if(prev.size&&[...prev].filter(k=>terms.has(k)).length<prev.size*.4)return false;
 }
 return true;
}
function citedEntries(body,refs){
 const numeric=new Set(),years=new Map(),t=fold(body);
 for(const m of body.matchAll(/\[([\d ,;–-]+)\]/g)){
  for(const pair of m[1].split(/[,;]/)){
   const [a,b]=pair.trim().split(/[-–]/).map(Number);if(a>0)numeric.add(a);
   if(b>=a&&b-a<150)for(let k=a;k<=b;k++)numeric.add(k);
  }
 }
 for(const m of t.matchAll(/\b(?:19|20)\d\d[a-z]?\b/g)){
  const left=t.slice(Math.max(0,m.index-210),m.index).trimEnd();
  const opening=left.lastIndexOf('(');
  if(opening<=left.lastIndexOf(')'))continue;
  const name=left.endsWith('(')
    ?left.slice(0,-1).match(/([\p{L}][\p{L}'’-]+)(?:\s+et\s+al\.?|(?:\s+(?:e|and|&)\s+[\p{L}'’-]+))?\s*$/u)?.[1]
    :left.slice(opening+1).split(';').at(-1).trim().match(/^([\p{L}][\p{L}'’-]+)(?:\s+et\s+al\.?|\s+(?:e|and|&)\s+[\p{L}'’-]+)?\s*,?$/u)?.[1];
  if(name&&!articleStop.has(name))years.set(name+' '+m[0],false);
 }
 const used=[],seen=new Set(),ambiguous=new Set();
 for(const r of refs){
  const txt=fold(r.text);
  const number=Number(txt.match(/^\s*\[?(\d{1,4})(?:\]|\.)\s*/)?.[1]);
  let matched=numeric.has(number);
  if(matched)numeric.delete(number);
  const lead=txt.replace(/^\s*[\d[.\]()]+\s*/,'').match(/^[\p{L}][\p{L}'’-]+/u)?.[0];
  if(lead)for(const y of txt.matchAll(/\b(?:19|20)\d{2}[a-z]?\b/g)){
    const key=lead+' '+y[0];if(years.has(key)){if(years.get(key)&&!seen.has(txt))ambiguous.add(key);matched=true;years.set(key,true)}
  }
  if(matched&&!seen.has(txt)){used.push(r);seen.add(txt)}
 }
 return {used,ambiguous:[...ambiguous].slice(0,12),missing:[...[...numeric].map(n=>'['+n+']'),...[...years].filter(([,v])=>!v).map(([k])=>k)].slice(0,24)};
}
function articleSource(raw,opts){
 const lines=checkSource(raw).split('\n'),rows=[],refs=[],keywords=[],headings=[];
 let section='',page=0,order=0,front=false,sectionLabel='',autoTitle='',abstractDisabled=false;
 const firstNumbered=lines.findIndex(l=>articleHeading(l.trim())==='intro');
 const lang=opts.lang;
 for(const [index,line] of lines.entries()){
  let s=line.trim().replace(/^[*•▪]+\s+/,'').replace(/\s+/g,' ');
  if(!s)continue;
  const marker=s.match(/^\[\[página (\d+)\]\]$/i);if(marker){page=Number(marker[1]);continue}
  if(/(?:[.·…]\s*){3,}\d+$/.test(s)||/^\d{1,4}$/.test(s)||/^https?:\/\/\S+$/.test(s))continue;
  const inline=s.match(/^([^:]{3,48}):\s+(.{15,})$/u);
  const heading=articleHeading(inline?.[1]||s)||articleHeading(s);
  if(heading){
   section=heading;sectionLabel=(inline?.[1]||s).slice(0,125);headings.push({index,heading});
   abstractDisabled=section==='abstract'&&((lang==='pt'&&/abstract|resumen/i.test(sectionLabel))||(lang==='en'&&/resumo|resumen/i.test(sectionLabel)));
   front=section==='skip';
   if(!inline)continue;s=inline[2];
  }
  if(front||abstractDisabled)continue;
  if(/^(?:palavras[- ]?chave|key\s*words)\s*[:–-]/i.test(s)){
   keywords.push(...s.replace(/^[^:–]+[:–]\s*/,'').replace(/\.$/,'').split(/[;,]/).map(t=>t.trim()).filter(t=>t.length>=3&&t.length<70));continue;
  }
  if(!section&&!autoTitle&&index<35&&s.length>=18&&s.length<=170&&!/[.!?]$/.test(s)&&!/(?:universidade|universit[yé]|faculdade|instituto|programa de|orientador|submitted to|apresentad[ao] |departamento|pós-graduação|mestre em|mestrado em|doutorado em|dissertação de)/i.test(s)&&words(s)>=5)autoTitle=s.replace(/^#+\s*/,'');
  if(!section&&((firstNumbered>=0&&index<firstNumbered)||s.replace(/^#+\s*/,'')===autoTitle))continue;
  const pos={line:index+1,page,chapter:sectionLabel};
  if(section==='references'){
   if(refs.length>=3000)continue;
   const prev=refs.at(-1);
   if(prev&&!/^\s*(?:\[?\d{1,4}[.\]]|[\p{Lu}][\p{L}'-]+,|[\p{Lu}]{3,} |[\p{Lu}][\p{L}'-]+\s+[A-Z][.,])/u.test(s)&&!/[.]$/.test(prev.text)&&prev.text.length<1000)prev.text+=' '+s;
   else refs.push({...pos,text:s.slice(0,1800)});
   continue;
  }
  if(/^(?:fig(?:ur[ae])?\.?|table|tabela|quadro|gráfico|equação|equation)\s*\d+\s*[.:\-–—]|^(?:fonte|source|nota)\s*[:–]|^\||^\\(?:begin|end)|^doi\s*:/i.test(s))continue;
  if(s.length<22||(!/[.!?]$/.test(s)&&s.length<100&&s===s.toUpperCase()))continue;
  const sentences=splitSentences(s);
  for(const original of sentences){
   if(rows.length>=25000)throw Error('Mais de 25 mil frases. Selecione o recorte temático da dissertação.');
   if(original.length<23||original.length>1300||!/[a-záéíóúçã]/i.test(original)||words(original)<5)continue;
   if(/(?:esta |desta |nesta |a presente |this )?(?:disserta[cç][aã]o|tese|thesis) (?:est[aá] (?:organizada|dividida)|is (?:organized|divided))|^(?:no |o |neste |in |the )?(?:cap[ií]tulo|chapter)\s+(?:\d+|[IVX]+)\b|(?:orientador|assinatura|banca examinadora|agradeço|dedico este|proibida a reprodução)/iu.test(original))continue;
   if(/^(?:universidade|university of|programa de p[oó]s[- ]gradua[cç][aã]o|disserta[cç][aã]o apresentada|thesis submitted|d[eé]partement de|departamento de|[Oo]rientadora?\s*:|[Aa]dvisor\s*:)\b/iu.test(original))continue;
   const role=rhetorical(original,section);
   const polished=opts.polish?polishExtract(original,lang):original;
   const text=polished===original||safeAlternative(original,polished)?polished:original;
   rows.push({...pos,id:++order,role,section,original,text,len:words(text),tokens:[...new Set(aTokens(text))]});
  }
 }
 if(!rows.length)throw Error('Não encontrei parágrafos suficientes. Confira os títulos dos capítulos e a extração do arquivo.');
 return {rows,refs,keywords,autoTitle,headings};
}
function composeArticle(raw,opts){
 const src=articleSource(raw,opts);
 const {rows,refs,autoTitle}=src,focus=new Set(aTokens(opts.focus||'')),freq=new Map(),terms=new Map(),bins={};
 for(const r of rows){
  for(const term of r.tokens)freq.set(term,(freq.get(term)||0)+1);
  for(const token of r.text.match(/[\p{L}][\p{L}-]{2,}/gu)||[]){const k=fold(token);if(!terms.has(k))terms.set(k,token)}
 }
 const rankedTerms=[...freq].filter(([k])=>k.length>3).sort((a,b)=>b[1]-a[1]);
 const keywords=src.keywords.length?src.keywords.slice(0,6):rankedTerms.slice(0,5).map(([k])=>terms.get(k));
 let focuses=0;
 for(const r of rows){
  const phrase=fold(r.text);
  const related=r.tokens.filter(k=>focus.has(k)).length;
  if(related)focuses++;
  r.score=Math.min(6,related*3)+r.tokens.reduce((sum,k)=>sum+Math.log(1+(freq.get(k)||0)),0)/Math.max(5,r.tokens.length)+
    (r.len>=12&&r.len<=41?2:0)+(r.role==='aim'?6:0)+(cue.gap.test(phrase)?2:0)+
    (r.role==='results'&&/\d/.test(r.text)?4:0)+(r.role==='methods'&&cue.methods.test(phrase)?2:0)+
    (r.role==='discussion'&&cue.discussion.test(phrase)?2:0)+(r.section==='abstract'?-2:0)-
    (/^(?:ele|ela|isso|esses|nela|this|these|those|they|it)\s/i.test(r.text)?1:0)-
    (/\b(?:figura|tabela|table|figure|quadro|equacao|equation)\s+\d/i.test(phrase)?4:0)-(r.len>65?4:0);
  const k=r.role==='background'&&opts.type==='review'?'results':['background','aim'].includes(r.role)?'intro':r.role;
  (bins[k]??=[]).push(r);
 }
 const rank=(a,b)=>b.score-a.score||a.id-b.id;
 const output={},picks={},warnings=[];
 const budget=Math.max(450,Math.min(Number(opts.target)||1400,4500));
 let total=0;const seen=new Set();
 for(const [key,fraction] of Object.entries({intro:.19,methods:.21,results:.24,discussion:.17,conclusion:.08})){
  let used=0,chosen=[],byParagraph=new Map();const limit=Math.round(budget*fraction);
  const candidates=bins[key]||[];
  const hasBodyAim=candidates.some(c=>c.role==='aim'&&c.section!=='abstract');
  const pool=(candidates.some(c=>c.section!=='abstract')?candidates.filter(c=>c.section!=='abstract'||(c.role==='aim'&&!hasBodyAim)):candidates).sort(rank);
  for(const r of pool){
   if(used>=limit||chosen.length>=85)break;
   if(used&&used+r.len>limit*1.15)continue;
   if(key==='intro'&&r.role==='aim'&&chosen.some(c=>c.role==='aim'))continue;
   if((byParagraph.get(r.line)||0)>=4&&pool.length>8)continue;
   const tokenSet=new Set(r.tokens);
   const str=fold(r.text).replace(/\s+/g,' ');
   if(seen.has(str)||chosen.some(c=>c.tokens.length>4&&c.tokens.filter(k=>tokenSet.has(k)).length/Math.max(c.tokens.length,r.tokens.length)>.86&&JSON.stringify(scientificFacts(c.text))===JSON.stringify(scientificFacts(r.text))))continue;
   seen.add(str);chosen.push(r);used+=r.len;byParagraph.set(r.line,(byParagraph.get(r.line)||0)+1);
  }
  chosen.sort((a,b)=>key==='intro'&&a.role!==b.role&&[a.role,b.role].includes('aim')?(a.role==='aim'?1:-1):a.id-b.id);
  picks[key]=chosen;total+=used;
  const paragraphs=[];
  let current='';
  for(const r of chosen){
   if(current&&(words(current)+r.len>115||r.role==='aim')){paragraphs.push(current);current=''}
   current+=(current?' ':'')+r.text;
  }
  if(current)paragraphs.push(current);
  output[key]=paragraphs.join('\n\n');
 }
 const chosenAbstract=[],summarySet=new Set();let used=0;
 for(const role of ['aim','methods','results','conclusion']){
  const pool=rows.filter(r=>r.role===role&&r.len<72&&!/\[[\d,– -]+\]|\b(?:figura|tabela|figure|table)\s+\d/i.test(r.text)).sort((a,b)=>Number(b.section==='abstract')-Number(a.section==='abstract')||rank(a,b));
  const candidate=pool.find(r=>!summarySet.has(r.text)&&used+r.len<=245);
  if(candidate){chosenAbstract.push(candidate);summarySet.add(candidate.text);used+=candidate.len}
 }
 if(!chosenAbstract.length)chosenAbstract.push(...rows.filter(r=>r.section==='abstract').slice(0,3));
 picks.abstract=chosenAbstract;output.abstract=chosenAbstract.map(r=>r.text).join(' ');
 const cite=citedEntries(Object.values(output).join('\n'),refs);
 picks.references=cite.used;output.references=cite.used.map(r=>r.text).join('\n');
 if(opts.type==='review'&&picks.results.some(x=>x.role==='background'))warnings.push('A síntese utiliza a revisão de literatura da fonte. Confira os critérios da busca e se os estudos citados foram incluídos.');
 if(picks.abstract.some(x=>x.section==='abstract'&&!picks[x.role==='aim'?'intro':x.role]?.length))warnings.push('O resumo usa informações sem seção correspondente no corpo. Confira o recorte.');
 if(!src.headings.length)warnings.push('Sem títulos reconhecidos. As frases foram classificadas por indícios de linguagem.');
 if(!rows.some(r=>r.role==='aim'))warnings.push('Objetivo não identificado. Confira a introdução e o resumo.');
 if(focus.size&&!focuses)warnings.push('O recorte informado não apareceu no texto. Reveja os termos antes de usar o rascunho.');
 if(total<budget*.48)warnings.push('O texto disponível não sustentou toda a extensão escolhida. O rascunho ficou mais curto.');
 if(src.refs.length&&!cite.used.length)warnings.push('Não foi possível associar automaticamente as citações. Confira a bibliografia.');
 const keywordTitle=keywords.length>=2?keywords.slice(0,3).join(' · '):'';
 const title=opts.title||autoTitle||opts.focus||keywordTitle||'';
 if(!opts.title&&!autoTitle)warnings.push('Título provisório. Ajuste o recorte científico e a população ou o objeto estudado.');
 return {output,picks,initial:{...output},warnings,title,keywords:keywords.join('; '),src,names:articleNames(opts.lang,opts.type)};
}
