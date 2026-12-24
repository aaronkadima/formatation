// Indícios textuais, não notas de mérito científico. As orientações ficam fora do manuscrito.
const editorialRubric={
 abstract:[
  ['Contexto e problema','Situe o problema e a relevância da pesquisa em uma frase.',/problema|relevan|desafio|lacuna|escass|dificuldade|limit|desempenho|critical|challenge|problem|importance|little is known|lack of|remains|few studies/],
  ['Objetivo','Declare o que o estudo investigou e delimite o objeto.',cue.aim],
  ['Método e amostra','Indique o desenho, os materiais ou a amostra e como foram avaliados.',cue.methods],
  ['Resultado principal','Relate o achado mais importante. Mantenha os valores e as unidades, se houver.',cue.results],
  ['Conclusão e alcance','Responda ao objetivo dentro das condições estudadas.',/conclu|em sintese|indica|suger|implic|nas condicoes|dentro dos limites|suggest|indicat|under the|within the|impli|these findings/]
 ],
 intro:[
  ['Problema e relevância','Contextualize o problema científico e sua importância para a área.',/problem|desafio|relevan|afeta|essencial|desempenho|risco|influenc|resistenc|challenge|affect|important|performance|risk|critical/],
  ['Conhecimento atual','Apresente o que se sabe, com as fontes que sustentam as afirmações.',/estudos|literatura|pesquisas|studies|literature|previous|prior research|\[\d|(?:19|20)\d\d\)/],
  ['Lacuna','Explique que pergunta permanece em aberto ou qual limitação motiva o estudo.',cue.gap],
  ['Objetivo ou hipótese','Defina a pergunta, a hipótese ou o objetivo que orienta a pesquisa.',/objetiv|hipotese|questao de pesquisa|visa |busca |aim|objective|hypothes|research question|investigat/],
  ['Contribuição','Delimite a contribuição em relação aos estudos existentes.',/contribu|inova|propoe|diferencial|inedit|avanc|novel|advance|develop|propos|new approach/]
 ],
 literature:[
  ['Escopo e conceitos','Delimite os conceitos, termos e eixos de comparação.',/defin|conceit|classifica|compreend|consiste|denomin|abordagens|concept|refers to|classif|framework|approach/],
  ['Atribuição das fontes','Vincule resultados de estudos anteriores às respectivas referências.',/\[\d|(?:19|20)\d\d\)|et al\./],
  ['Síntese crítica','Compare métodos, populações ou condições e discuta convergências e divergências.',/compar|contrast|difere|diverg|converg|enquanto|contrario|semelh|concord|corrobora|unlike|differ|whereas|consistent|similar|in agreement|however/],
  ['Lacuna e conexão com o estudo','Mostre como a literatura delimita a pergunta investigada.',/lacuna|limit|escass|poucos|ainda nao|necessidade|em aberto|gap|scarce|few studies|insufficient|unclear|need for/]
 ],
 methods:[
  ['Desenho e variáveis','Apresente grupos, variáveis, controle e condições de comparação.',/grupos?|series?|variav|controle|experimental|parametr|configurac|tratamentos|classific|design|variables?|control|groups?|series|parameter|configuration/],
  ['Amostra e materiais','Indique quantidade, seleção, materiais e propriedades relevantes.',/amostra|especime|corpos? de prova|lajes?|vigas?|pilares?|material|concreto|argamassa|dados|participantes|data set|dataset|samples?|specimen|participants?|slabs?|beams?|concrete/],
  ['Preparação e procedimento','Descreva preparação, montagem, protocolo e sequência dos ensaios.',/ensaio|protocolo|procedimento|prepar|moldag|cura |aplicad|procedur|protocol|testing|tested|curing|casting|load was/],
  ['Medição e instrumentação','Especifique instrumentos, pontos de medição e frequência, quando aplicável.',/instrument|medid|sensor|medic|monitor|extensomet|aquisic|equipamento|lvdt|gauge|transduc|measure|record|camera/],
  ['Tratamento e análise','Declare como os dados foram processados e como as incertezas foram tratadas.',/analise|calcul|estatis|processad|desvio|incerteza|regress|variancia|medias?|analysis|calculat|statistic|uncertaint|deviation|variance|mean /]
 ],
 results:[
  ['Achados por objetivo','Relate as observações em sequência coerente com as variáveis investigadas.',cue.results],
  ['Evidência e unidades','Identifique medidas ou evidências qualitativas que sustentam cada achado.',/\d\s*(?:%|[a-zµ°]{1,6}\b)|categorias|entrevist|depoiment|relatos|themes|interviews?|accounts/],
  ['Comparação e variabilidade','Quando aplicável, apresente valores de referência, dispersão e incerteza.',/compar|diferenca|desvio|variac|variabi|incerteza|intervalo|entre |series|confidence|uncertaint|deviation|variation|difference|higher|lower|increas|decreas/],
  ['Figuras e tabelas','Confira a chamada de cada elemento, a legenda e sua relação com o texto.',/fig(?:ura|ure)?s?\.?\s*\d|tab(?:ela|le)s?\s*\d|quadro\s*\d|grafico\s*\d/]
 ],
 discussion:[
  ['Interpretação','Explique o significado dos resultados sem transformar associação em causa.',cue.discussion],
  ['Diálogo com a literatura','Compare com estudos citados e explicite as condições de comparação.',/literatura|estudos anteriores|corrobora|diferem|reported|consistent with|previous|prior work|\[\d|(?:19|20)\d\d\)/],
  ['Limitações e incerteza','Delimite as restrições da amostra, do método e da extrapolação.',/limit|incerteza|extrapol|restric|cautela|vies|reduzido|uncertaint|bias|caution|generaliz|restrict/],
  ['Implicações','Indique o alcance prático ou teórico sustentado pelas evidências.',/implic|aplica|projeto|pratic|contribu|sugere|permite|application|design|practic|suggest|useful/]
 ],
 conclusion:[
  ['Resposta ao objetivo','Retome a pergunta de pesquisa e apresente a resposta sustentada pelo estudo.',/conclu|mostr|indic|confirm|permit|verific|observ|efeito|nas condicoes|increas|decreas|show|indicat|suggest|under the/],
  ['Síntese dos achados','Retome somente achados que já tenham sido apresentados nos resultados.',cue.results],
  ['Limites de aplicação','Indique em que condições as conclusões se aplicam.',/condicoes|avaliad|ensaiad|estudad|amostra|limita|restrit|para as |para os |tested|sample|under|within|investigated|evaluated/],
  ['Perspectivas, se pertinentes','Mencione trabalhos futuros somente se previstos no documento original.',/futur|recomend|investigacoes adicionais|further|future|additional research/]
 ]
};
const reviewSearch=[
 ['Fontes e período','Identifique bases consultadas e intervalo de publicação.',/bases de dados|scopus|pubmed|web of science|scielo|database|search period/],
 ['Estratégia de busca','Descreva termos de busca e combinações usadas.',/descritor|termos|palavras.chave|busca|search|keywords|strings/],
 ['Seleção e elegibilidade','Informe critérios de inclusão, exclusão e seleção dos estudos.',/inclusao|exclusao|elegibil|triagem|prisma|screening|inclusion|exclusion/],
 ['Extração e síntese','Indique os dados extraídos e o método de síntese.',/extrac|sintese|agrupar|meta.anal|extract|synthesis|synthesi/]
];
const sectionPurpose={
 abstract:'Em um texto autônomo, apresente o problema, o objetivo, o método, o resultado principal e a conclusão. Respeite o formato da revista.',
 intro:'Parta do problema, delimite a lacuna e termine com o objetivo e a contribuição esperada.',
 literature:'Organize os estudos por tema. Compare as evidências e explique como elas motivam a pergunta de pesquisa.',
 methods:'Descreva o programa em uma ordem que permita reproduzir o estudo, da escolha das amostras à análise dos dados.',
 results:'Apresente um achado por vez, com sua evidência, unidade e comparação pertinente. Relacione o texto às figuras e tabelas.',
 discussion:'Interprete cada achado à luz das evidências, compare com a literatura e delimite explicações e incertezas.',
 conclusion:'Responda ao objetivo com os achados do artigo e delimite seu alcance. Evite introduzir novos resultados.'
};
function sourceClue(state,k,re){
 const r=state.result;
 // Para o resumo também é possível apontar evidências do corpo. Jamais auto completar.
 const candidates=r.src.rows;
 let hit;
 for(const row of candidates){
  if(!row.eligible||row.equation||row.orphan||row.dependent||row.original.length>750||!sentenceEnd(row.original))continue;
  if(k==='abstract'?!['abstract','intro','aim','methods','results','conclusion'].includes(row.section):row.bin!==k||row.section==='abstract')continue;
  if(!re.test(fold(row.original))||r.output[k].includes(row.original)||!re.test(fold(withoutFormulas(row.original))))continue;
  if(!hit||row.score>hit.score)hit=row;
 }
 return hit;
}
const auditKeys=articleKeys.filter(k=>k!=='references');
const auditSentences=t=>mediaParagraphs(t).filter(x=>!plainMathLine(x)).flatMap(splitSentences);
function auditSection(state,k){
 const r=state.result,t=r.output[k],sentences=auditSentences(t);
 const paragraphs=mediaParagraphs(t);
 const rubric=k==='methods'&&state.opts.type==='review'?reviewSearch:editorialRubric[k];
 const checks=rubric.map(([title,guide,re])=>{
  const evidence=sentences.find(x=>re.test(fold(withoutFormulas(x))));
  const clue=evidence?null:sourceClue(state,k,re);
  return {title,guide,evidence,clue};
 });
 const short=paragraphs.map((text,i)=>({text,i})).filter(p=>!plainMathLine(p.text)&&!plainMathLine(paragraphs[p.i+1]||'')&&!(plainMathLine(paragraphs[p.i-1]||'')&&/^(?:onde|em que|sendo|where|in which)\b/iu.test(p.text))&&!mediaCalls(p.text).length&&!/^(?:[-•▪]|\d+[.)]\s)/.test(p.text)&&words(p.text)<35&&splitSentences(p.text).length<=1);
 const suggestions=paragraphProposals(state,k,paragraphs);
 const remarks=[];
 if(!sentences.length)remarks.push('Não há texto suficiente. Procure material correspondente na fonte.');
 if(short.length){
  const list=short.slice(0,12).map(p=>p.i+1).join(', ');
  remarks.push('Confira '+(short.length===1?'o parágrafo '+list:'os parágrafos '+list)+'. Se a ideia ficar incompleta, associe-a à evidência ou explicação correspondente na fonte.');
 }
 if(sentences.length){
  if(needsContext(t.trim()))remarks.push('A abertura depende de informação anterior. Confira se o referente aparece no início da seção.');
  if(!sentenceEnd(t.trim())&&!plainMathLine(paragraphs.at(-1)))remarks.push('A última frase parece interrompida. Compare o fim da seção com a fonte.');
  if(paragraphs.some(x=>!plainMathLine(x)&&words(x)>155))remarks.push('Há um parágrafo com mais de 155 palavras. Confira se desenvolve uma ideia central ou se há uma mudança de tema.');
 }
 if(k==='abstract'&&sentences.length){
  if(words(t)>250)remarks.push('O resumo supera 250 palavras. Confira as instruções da revista.');
  if(citedEntries(t,r.src.refs).used.length||mediaCalls(t).length)remarks.push('Confira se o resumo pode ser lido sem consultar as referências, figuras e tabelas.');
 }
 if(k==='conclusion'&&sentences.length){
  if(/\[\d|(?:19|20)\d\d\)/.test(t))remarks.push('Confira se as citações são necessárias na conclusão.');
  remarks.push('Compare a conclusão com o objetivo e os resultados. Exclua interpretações sem sustentação no corpo.');
 }
 if(k==='results')remarks.push(...layoutMedia(state).warnings);
 if(k==='abstract'||k==='conclusion')remarks.push(...articleConsistency(r,state.opts.lang).filter(t=>t.includes(r.names[k])));
 if(k==='methods'&&formulas(t).length)remarks.push('Confira as definições, as dimensões e as unidades de cada símbolo nas equações.');
 const purpose=k==='methods'&&state.opts.type==='review'?'Descreva a busca, a seleção de estudos, a extração dos dados e a síntese das evidências.':sectionPurpose[k];
 return {k,purpose,checks,short,suggestions,remarks,words:words(t),paragraphs,found:checks.filter(x=>x.evidence).length};
}
function paragraphFeatures(a,b){
 const ta=new Set(aTokens(a)),tb=new Set(aTokens(b)),same=[...ta].filter(x=>tb.has(x)).length;
 const terms=t=>fold(t).match(/\b(?:ensai\w*|test\w*|amostra\w*|specimen\w*|laje\w*|slab\w*|concreto\w*|concrete|resistenc\w*|strength|carga\w*|load\w*|material\w*|dados|data|result\w*|sample\w*|study|estudo\w*)\b/g)||[];
 const topic=new Set(terms(b)),themes=terms(a).some(x=>topic.has(x))||ta.size>0&&ta.values().next().value===tb.values().next().value;
 return [1,Math.min(1,same/2),same/Math.sqrt(Math.max(1,ta.size*tb.size)),+needsContext(b),+themes,+(words(a)+words(b)<90),+cue.aim.test(fold(b)),+cue.gap.test(fold(b))];
}
// Pequeno classificador supervisionado de pares adjacentes. Apenas os exemplos
// editoriais abaixo participam do ajuste local. Não há gravação de texto de clientes.
const pairExamples=[
 ['As lajes foram ensaiadas em duas séries.','As lajes foram avaliadas sob carga crescente.'],
 ['A carga de ruptura atingiu o máximo no último ciclo.','Essa carga foi medida por dois sensores.'],
 ['A pesquisa avaliou a absorção de água.','A absorção foi medida após a secagem.'],
 ['O desvio padrão foi elevado na série A.','Essa série apresentou maior dispersão.'],
 ['O programa experimental incluiu dez vigas.','As vigas foram moldadas em duas etapas.'],
 ['Foram testados três modelos de previsão.','Os modelos foram comparados pelo erro médio.'],
 ['O grupo de controle não recebeu a intervenção.','Esse grupo foi acompanhado durante o estudo.'],
 ['Os ensaios foram repetidos em laboratório.','A duração dos ensaios variou entre os grupos.'],
 ['A amostra foi obtida por sorteio.','Cada amostra foi armazenada em local seco.'],
 ['A análise identificou poucos trabalhos.','Esses trabalhos apresentavam métodos semelhantes.'],
 ['A carga máxima aumentou no segundo lote.','A diferença de carga foi pequena.'],
 ['The specimens were cast in the laboratory.','The specimens were cured under controlled conditions.'],
 ['Six slabs were loaded to failure.','The slabs failed in punching shear.'],
 ['Data were obtained from sensors.','These sensors were calibrated before testing.'],
 ['The test was repeated twice.','The same test was conducted at room temperature.'],
 ['Low strain was recorded.','This observation warrants further investigation.'],
 ['The signal showed a sharp decrease.','This pattern was consistent across groups.'],
 ['A resistência diminuía com a temperatura.','Essa tendência foi observada em todos os lotes.'],
 ['A curva atingiu um patamar.','Esse comportamento foi observado em duas amostras.'],
 ['The data were collected in winter.','The data were checked independently.']
];
const pairBreaks=[
 ['O concreto apresentou boa resistência.','A amostra foi obtida por sorteio.'],
 ['As lajes foram ensaiadas em duas séries.','O objetivo da pesquisa foi avaliar o uso de concreto.'],
 ['O programa experimental incluiu dez vigas.','Poucos estudos abordaram as vigas.'],
 ['A amostra foi coletada em julho.','O objetivo foi investigar a taxa de incidência.'],
 ['Os ensaios indicaram pouca dispersão.','A revisão da literatura incluiu bases internacionais.'],
 ['A capacidade de carga aumentou.','O custo dos sensores limitou o monitoramento.'],
 ['O estudo analisou o deslocamento.','O estudo teve como objetivo identificar os riscos.'],
 ['A absorção de água foi medida em laboratório.','A análise de dados seguiu o protocolo.'],
 ['A rigidez inicial foi mantida.','O preço do material variou.'],
 ['O grupo de controle foi acompanhado.','O objetivo do estudo foi comparar o grupo experimental.'],
 ['The data were collected in winter.','This study aimed to evaluate the data quality.'],
 ['Six slabs were tested.','Few studies have compared reinforced slabs.'],
 ['The sensors were calibrated.','The environmental impact remains unknown.'],
 ['The model predicted failure.','The aim was to assess the reliability of the model.'],
 ['Data were collected in two cities.','Limited evidence is available for these cities.'],
 ['The samples were prepared.','Participants completed interviews.'],
 ['The strength increased in all groups.','The test chamber was designed for different materials.'],
 ['A questão foi discutida na literatura.','As despesas foram avaliadas em separado.'],
 ['A amostra tinha pouca variabilidade.','A amostra foi escolhida para avaliar a hipótese.'],
 ['The cohort included 20 adults.','The aim of this study was to characterize the cohort.']
];
function trainCohesion(){
 const rows=[...pairExamples.map(x=>[paragraphFeatures(...x),1]),...pairBreaks.map(x=>[paragraphFeatures(...x),0])];
 const w=Array(rows[0][0].length).fill(0);
 for(let epoch=0;epoch<180;epoch++){
  const g=w.map(()=>0);
  for(const [x,label] of rows){
   const delta=label-probJoin(w,x);for(let i=0;i<x.length;i++)g[i]+=delta*x[i];
  }
  for(let i=0;i<w.length;i++)w[i]+=.85*(g[i]/rows.length-.004*w[i]);
 }
 return w;
}
const probJoin=(w,x)=>1/(1+Math.exp(-w.reduce((s,v,i)=>s+v*x[i],0)));
let cohesionModel;
function paragraphProposals(s,k,blocks){
 if(!blocks.length)return [];
 cohesionModel??=trainCohesion();
 const result=[],pinned=new Set(layoutMedia(s).positions.filter(p=>p.k===k).map(p=>p.i));
 for(let i=0;i+1<blocks.length;i++){
  const a=blocks[i],b=blocks[i+1];
  if(pinned.has(i)||pinned.has(i+1)||formulas(a).length||formulas(b).length||mediaCalls(a).length||mediaCalls(b).length||!sentenceEnd(a)||!sentenceEnd(b))continue;
  if(Math.min(words(a),words(b))>=35||words(a)+words(b)>125||/^(?:\d+[.)]|[•▪*-])\s/.test(a)||/^(?:\d+[.)]|[•▪*-])\s/.test(b))continue;
  const features=paragraphFeatures(a,b);
  if(!features[1]&&!features[3]||features[6]||features[7]||/\b(?:hipotese|hypothes\w*|objetiv\w*|aimed|purpose of)\b/.test(fold(b)))continue;
  const score=probJoin(cohesionModel,features);
  if(score>=.68){result.push({i,score,a,b});i++}
 }
 return result;
}
function mergeSuggestion(text,item){
 const blocks=mediaParagraphs(text);
 if(blocks[item.i]!==item.a||blocks[item.i+1]!==item.b)throw Error('O texto mudou. Refaça a avaliação.');
 blocks.splice(item.i,2,item.a+' '+item.b);
 return blocks.join('\n\n');
}

