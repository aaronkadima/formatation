const paperPhrases={
 pt:{
 'o objetivo deste estudo foi':'este estudo teve por objetivo','foi realizada a análise dos':'analisaram-se os','foi realizada uma análise dos':'analisaram-se os','o presente estudo tem como objetivo':'este estudo busca','os resultados encontrados indicam que':'os resultados indicam que','o método utilizado no presente trabalho':'o método empregado','no âmbito da presente pesquisa':'nesta pesquisa','os dados que foram obtidos':'os dados obtidos','a partir da análise dos resultados obtidos':'com base nos resultados','foi verificada a existência de':'constatou-se a presença de','foi observado que':'observou-se que','foi verificado que':'verificou-se que','foi possível observar que':'observou-se que','os resultados obtidos demonstram que':'os resultados demonstram que','os resultados obtidos indicam que':'os resultados indicam que','os resultados obtidos':'os resultados','no que diz respeito a':'quanto a','de acordo com os resultados obtidos':'segundo os resultados','em função do fato de que':'porque','com a finalidade de':'para','com o intuito de':'para','com vistas a':'para','em um primeiro momento':'inicialmente','de uma maneira geral':'de modo geral','no presente estudo':'neste estudo','do presente estudo':'deste estudo','desta forma':'assim','é possível notar que':'observa-se que','de maneira a':'para','a fim de':'para','há uma tendência de':'observa-se tendência de','os ensaios mostrou':'os ensaios mostraram','o conjunto de dados foram':'o conjunto de dados foi','foram analisado':'foram analisados','as amostras apresentaram uma média de':'a média das amostras foi de','foi analisado a':'foi analisada a','foi avaliado a':'foi avaliada a','houveram diferenças':'houve diferenças','a partir dos dados obtidos':'com base nos dados','se faz necessário':'é necessário','vale ressaltar que':'destaca-se que','diversos tipos diferentes de':'diversos tipos de','consiste em um':'é um','em relação à isso':'em relação a isso'
 },
 en:{
 'the aim of the present study was to':'this study aimed to','the results of the present study suggest':'these results suggest','the data that were collected':'the collected data','a comparison was made between':'the study compared','during the course of':'during','in the event that':'if','it was observed that':'the observations indicated that','is indicative of':'indicates','the findings of this study suggest that':'these findings suggest that','in order to':'to','on the basis of':'based on','due to the fact that':'because','at the present time':'currently','it is worth noting that':'notably,','it should be noted that':'notably,','in the present study':'in this study','the results obtained':'the results','a large number of':'many','a small number of':'few','with respect to':'regarding','for the purpose of':'for','in the case of':'for','by means of':'using','in spite of the fact that':'although','was found to be':'was','were found to be':'were','in close proximity to':'near','the results shows':'the results show','the results indicates':'the results indicate','the specimens was':'the specimens were','the samples was':'the samples were','the following conclusions was':'the following conclusions were','informations':'information','evidences suggest':'evidence suggests','the data indicates':'the data indicate','discuss about':'discuss','more higher':'higher','more lower':'lower','allows to evaluate':'allows us to evaluate','a total number of':'a total of','experimetal':'experimental','strenght':'strength','resistence':'resistance','analysys':'analysis','seperately':'separately','occurence':'occurrence','wich':'which','comparision':'comparison','diference':'difference','signficant':'significant','enviroment':'environment','reasearch':'research','statisticaly':'statistically','behaviour of the the':'behaviour of the'
 }
};
const fieldEnglish=[
 {'punching sheer':'punching shear','sheer strength':'shear strength','compressive strenght':'compressive strength','reinforced concret':'reinforced concrete','flat slav':'flat slab','rebar corrosion process':'rebar corrosion'},
 {'prevalance':'prevalence','incidance':'incidence','standart deviation':'standard deviation'},
 {'socioeconomical':'socioeconomic','questionaire':'questionnaire'},
 {'algorythm':'algorithm','machine learing':'machine learning','algoritm':'algorithm'},{}
];
function reviewSection(source,lang,area,rules=[]){
 const out=lang==='pt'?scan(newOrder(1,'Artigo',area,2,source),rules).hits.filter(h=>h.at>=0):[];
 const add=(at,from,to,title,why,cat=4)=>{
  if(out.length>=400||from===to||out.some(o=>o.at<at+from.length&&o.end>at))return;
  out.push({at,end:at+from.length,from,to,title,why,cat});
 };
 const phrases=lang==='pt'?paperPhrases.pt:{...paperPhrases.en,...fieldEnglish[area]};
 const phraseRE=new RegExp('(?<![\\p{L}])('+Object.keys(phrases).sort((a,b)=>b.length-a.length).join('|')+')(?![\\p{L}])','giu');
 let at=0;
 for(const raw of source.split('\n')){
  const protectedText=[...raw.matchAll(/https?:\/\/\S+|10\.\d{4,9}\/\S+|\$[^$]+\$|“[^”]+”|"[^"]+"|\[[^\]]+\]|\([^)]*(?:19|20)\d\d[^)]*\)/gu)];
  function look(regex,make,title,why,cat){
   for(const m of raw.matchAll(regex)){
    if(protectedText.some(p=>m.index<p.index+p[0].length&&m.index+m[0].length>p.index))continue;
    add(at+m.index,m[0],make?.(m)??null,title,why,cat)
   }
  }
  look(phraseRE,m=>upperLike(m[0],phrases[low(m[0])]),'Redação acadêmica','Confira a concordância, a concisão e o sentido técnico antes de substituir.',3);
  if(lang==='en'){
    look(/(?<!\p{L})([\p{L}]+)[ \t]+\1(?!\p{L})/giu,m=>m[1],'Repetição','Confira se as duas ocorrências são necessárias.',4);
    look(/\b(?:always|guarantees?|definitively proves?|never)\b/giu,null,'Generalização','A conclusão é válida para toda a população ou apenas para a amostra?',3);
  }
  look(/\b(?:p\s*[<>≤≥=]\s*0[.,]\d+|significativ[oa]s?|significantly|significant)\b/giu,null,'Evidência estatística','Confira a hipótese, o teste, a incerteza e a significância informada na dissertação.',3);
  look(/\b(?:tabela|figura|table|figure|equation|quadro|eq\.)\s*\d+[a-z]?/giu,null,'Elemento a inserir','Confirme a legenda e a numeração. Insira o elemento citado a partir do original.',2);
  look(/(?<=\p{L})[ \t]{2,}(?=\p{L})/gu,()=> ' ','Espaçamento','Confira se o espaço faz parte de um alinhamento.',0);
  look(/\b(?:Mpa|Kpa|Gpa|KN|Kn)\b/g,m=>({Mpa:'MPa',Kpa:'kPa',Gpa:'GPa',KN:'kN',Kn:'kN'})[m[0]],'Unidade de medida','Confirme a grandeza e a caixa das letras do símbolo.',1);
  look(/\b(?:cap[ií]tulo|chapter|this thesis|esta disserta[cç][aã]o)\b/giu,null,'Remissão ao trabalho de origem','Ajuste a referência interna para que o artigo possa ser lido separadamente.',2);
  if(at===0)look(/^(?:este resultado|esse resultado|isso|esses dados|dessa forma|portanto|essa diferença|these results|this difference|therefore|this finding|it follows)\b/giu,null,'Ligação com a frase anterior','Esta seção começa com uma retomada. Confira se o leitor consegue identificar a informação a que o trecho se refere.',4);
  let pos=0;
  for(const s of splitSentences(raw)){
   const n=raw.indexOf(s,pos);pos=n+s.length;
   if(words(s)>50)add(at+n,s,null,'Período longo','Separe o método da interpretação ou divida as orações sem romper a relação entre elas.');
  }
  at+=raw.length+1;
 }
 const math=formulas(source);
 return out.filter(h=>!math.some(f=>h.at<f.at+f.text.length&&h.end>f.at)).sort((a,b)=>a.at-b.at);
}
function localRevision(source,lang,area,rules=[]){
 const suggestions=reviewSection(source,lang,area,rules).filter(h=>h.to&&h.cat!==1&&h.to.length<=150).reverse();
 let output=source,bound=source.length;
 for(const h of suggestions){
  if(h.end>bound||source.slice(h.at,h.end)!==h.from)continue;
  output=output.slice(0,h.at)+h.to+output.slice(h.end);
  bound=h.at;
 }
 const full=output.split('\n').map(x=>polishExtract(x,lang)).join('\n');
 return safeEquationChange(source,full)&&safeAlternative(source,full)?full:safeEquationChange(source,output)&&safeAlternative(source,output)?output:source;
}
// O valor e a unidade são verificados juntos. O alerta não afirma que um dado está errado.
function articleConsistency(a,lang){
 const o=a.output,alerts=[],body=[o.methods,o.results,o.discussion].join('\n');
 function measures(s){
  const values=new Map();
  for(const m of s.matchAll(/(?<![\p{L}\d.,])(?:[−+-]?\d+(?:[.,]\d+)*(?:[eE][+-]?\d+)?\s*(?:%|MPa|GPa|kPa|Pa|kN|N|kW|MW|mm²|cm²|m²|mm³|cm³|m³|mm|cm|km|kg|mg|mL|m|°C|°|Hz|min|s|h)|(?:p|R²)\s*(?:<=|>=|[<>=≤≥])\s*0[.,]\d+)(?![\p{L}\d])/gu)){
   const label=m[0].replace(/\s+/g,' ');
   const key=label.replace(/\s/g,'').replace(/−/g,'-');
   values.set(key,label);
  }
  return values;
 }
 const core=measures(body);
 for(const k of ['abstract','conclusion']){
  const only=[...measures(o[k])].filter(([x])=>!core.has(x)).map(([,x])=>x);
  if(only.length)alerts.push('Na seção “'+a.names[k]+'”, confira '+only.slice(0,6).join(', ')+(only.length>6?' e outros valores':'')+'. Não encontrei a mesma grafia e unidade nos métodos, resultados ou discussão.');
 }
 const draft=[o.abstract,o.intro,o.literature,body,o.conclusion].join('\n');
 if(lang==='en'){
  const tokens=new Set(low(draft).match(/[a-z]+/g)||[]);
  const variants=[['behaviour','behavior'],['fibre','fiber'],['fibres','fibers'],['modelling','modeling'],['modelled','modeled'],['analysed','analyzed'],['analyse','analyze'],['optimisation','optimization'],['colour','color'],['centre','center'],['standardised','standardized'],['characterisation','characterization']];
  const mixed=variants.filter(pair=>pair.every(w=>tokens.has(w)));
  if(mixed.length)alerts.push('Uniformize a variante de inglês escolhida pela revista. Confira '+mixed.map(p=>p.join(' / ')).join(', ')+'.');
 }
 if(/\b\d+[.,]\d+\s*(?:%|MPa|kN|mm|kg|cm|GPa|m|N)(?!\p{L})/u.test(draft)){
  const decimals=[...draft.matchAll(/\b\d+([.,])\d{1,2}\s*(?:%|MPa|kN|mm|kg|cm|GPa|m|N)(?!\p{L})/gu)];
  if(new Set(decimals.map(x=>x[1])).size>1)alerts.push('Há medidas com ponto e com vírgula decimal. Confirme a convenção da revista e os valores originais.');
 }
 return alerts;
}
function articleSummary(state){
 const a=state.result,o=a.output,body=articleKeys.filter(k=>k!=='references').map(k=>o[k]).join('\n');
 const warnings=[...a.warnings,...articleConsistency(a,state.opts.lang),...passageWarnings(a),...equationWarnings(a),...layoutMedia(state).warnings,...(state.draftSource?.notes||[])];
 for(const k of articleKeys)if(!o[k].trim())warnings.push(a.names[k]+' sem evidência selecionada. Confira a fonte.');
 const linked=citedEntries(body,a.src.refs);
 if(linked.ambiguous.length)warnings.push('Mais de uma referência corresponde a '+linked.ambiguous.join(', ')+'. Verifique autores e sufixos de ano.');
 if(linked.missing.length)warnings.push('Chamadas a conferir na dissertação: '+linked.missing.join(', ')+'.');
 if(linked.used.some(r=>!o.references.includes(r.text)))warnings.push('O texto foi alterado. Confira e atualize a lista de referências.');
 if(linked.used.length&&a.picks.references.some(x=>!linked.used.includes(x)&&o.references.includes(x.text)))warnings.push('A bibliografia inclui uma referência cuja chamada não foi localizada no rascunho atual.');
 if(words(o.abstract)>250)warnings.push('Resumo com mais de 250 palavras. Confira o limite da revista.');
 const altered=articleKeys.filter(k=>k!=='references'&&JSON.stringify(scientificFacts(a.initial[k]))!==JSON.stringify(scientificFacts(o[k])));
 if(altered.length)warnings.push('Confira as alterações de números, siglas ou citações '+(altered.length===1?'na seção ':'nas seções ')+altered.map(k=>'“'+a.names[k]+'”').join(', ')+'.');
 return {warnings:[...new Set(warnings)],count:words(body),linked};
}
function articleText(state){
 const r=state.result;
 return [r.title,...articleKeys.flatMap(k=>[r.output[k].trim()?r.names[k]+'\n'+r.output[k].trim():'',k==='abstract'&&r.keywords?(state.opts.lang==='pt'?'Palavras-chave: ':'Keywords: ')+r.keywords:''])].filter(Boolean).join('\n\n');
}
function articleMap(state){
 const r=state.result;
 return ['FORMATATION · Mapa de fontes do rascunho',r.title,'Fonte local · '+(state.filename||'Texto colado'),'As linhas referem-se à extração original. Alterações posteriores precisam de nova conferência.',...articleKeys.flatMap(k=>['\n'+r.names[k].toLocaleUpperCase('pt-BR')+(r.output[k]!==r.initial[k]?' · editada':''),...r.picks[k].map(x=>[x.page?'p. '+x.page+(x.pageEnd?'–'+x.pageEnd:''):'','linha '+x.line+(x.endLine>x.line?'–'+x.endLine:''),x.chapter,x.original||x.text].filter(Boolean).join(' · '))]),'\nEQUAÇÕES',...equationProvenance(state),'\nFIGURAS E TABELAS',...layoutMedia(state).positions.map(({a,k,i})=>[r.names[k],'parágrafo '+(i+1),a.page?'PDF p. '+a.page:'linha '+a.line,mediaName(a),a.note].filter(Boolean).join(' · ')),'\nPENDÊNCIAS',...articleSummary(state).warnings].join('\n');
}
function articleDocx(state){
 const a=state.result;

 const paragraph=(v,style='Normal')=>`<w:p><w:pPr><w:pStyle w:val="${style}"/>${plainMathLine(v)?'<w:jc w:val="center"/>':''}</w:pPr>${wordMathRuns(v)}</w:p>`;
 const visuals=mediaDocx(),layout=layoutMedia(state);
 let body=a.title?paragraph(a.title,'Title'):'';
 for(const k of articleKeys){
  if(a.output[k].trim()){
   body+=paragraph(a.names[k],'Heading1');
   for(const [i,block] of layout.blocks[k].entries()){
    body+=paragraph(block,k==='references'?'Reference':'Normal');
    for(const p of layout.positions)if(p.k===k&&p.i===i)body+=visuals.element(p.a);
   }
  }
  if(k==='abstract'&&a.keywords)body+=paragraph((state.opts.lang==='pt'?'Palavras-chave: ':'Keywords: ')+a.keywords,'Keywords');
 }
 const decl='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',ns='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
 const rel=(target,role)=>decl+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/'+role+'" Target="'+target+'"/></Relationships>';
 const style=(code,name,pt,format,p)=>`<w:style w:type="paragraph" w:styleId="${code}"><w:name w:val="${name}"/><w:pPr>${p}<w:spacing w:after="140" w:line="320" w:lineRule="auto"/></w:pPr><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/>${format}<w:sz w:val="${pt*2}"/><w:lang w:val="${state.opts.lang==='pt'?'pt-BR':'en-US'}"/></w:rPr></w:style>`;
 return zip({
  ...visuals.files,
  '[Content_Types].xml':decl+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>',
  '_rels/.rels':rel('word/document.xml','officeDocument'),'word/_rels/document.xml.rels':rel('styles.xml','styles').replace('</Relationships>',()=>visuals.links.join('')+'</Relationships>'),
  'word/styles.xml':decl+'<w:styles xmlns:w="'+ns+'">'+style('Normal','Normal',12,'','')+style('Title','Title',17,'<w:b/>','<w:keepNext/>')+style('Heading1','heading 1',14,'<w:b/>','<w:keepNext/><w:outlineLvl w:val="0"/>')+style('Keywords','Keywords',11,'<w:i/>','')+style('Reference','Reference',11,'','<w:ind w:left="400" w:hanging="400"/>')+'</w:styles>',
  'word/document.xml':decl+'<w:document xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:w="'+ns+'"><w:body>'+body+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1320" w:bottom="1320" w:left="1440" w:right="1440" w:header="700" w:footer="700" w:gutter="0"/></w:sectPr></w:body></w:document>'
 });
}

