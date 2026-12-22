'use strict';
const subjects=['Engenharia Civil','Ciências da Saúde','Ciências Sociais','Computação','Geral'];
const formats=['Artigo experimental','Dissertação ou tese','Trecho livre'];
const themes=['Ortografia','Terminologia','Estrutura','Contexto','Coesão'];
const labels=['Recebido','Aceito pelo administrador','Aguardando cliente','Orçamento aprovado','Em elaboração','Em conferência','Entrega preparada','Entregue · simulação','Recusado pelo administrador','Orçamento recusado','Aguardando Pix','Comprovante pendente','Envio liberado','Comprovante recusado'];
const actions=['Fazer triagem','Preparar orçamento','Simular resposta','Começar revisão','Revisar texto','Conferir versão','Concluir simulação','Ver entrega','Ver motivo','Ver histórico','Simular Pix','Conferir Pix','Enviar trabalho','Reenviar comprovante'];
const orth={
  'analize':'análise','análize':'análise','pesquiza':'pesquisa','atravéz':'através','concerteza':'com certeza','excessão':'exceção','excessões':'exceções','excessivoa':'excessiva','exessivo':'excessivo','ecessivo':'excessivo','excessao':'exceção','execuçãoo':'execução','metodolojia':'metodologia','metodológicaa':'metodológica','metodo':'método','metodos':'métodos','metódo':'método','teorico':'teórico','teorica':'teórica','diciplina':'disciplina','objetvo':'objetivo','objtivo':'objetivo','objetivoss':'objetivos','introduçao':'introdução','introducao':'introdução','hipotese':'hipótese','amostraa':'amostra','amostrasz':'amostras','amostragemm':'amostragem','resutados':'resultados','resultdos':'resultados','resuldados':'resultados','resultadoss':'resultados','resultadso':'resultados','resultaddos':'resultados','experimentoa':'experimento','experimetal':'experimental','esperimental':'experimental','esperimentais':'experimentais','experimenal':'experimental','experimetais':'experimentais','experimeto':'experimento','estatisitica':'estatística','estatistica':'estatística','estatistico':'estatístico','estatisticamentee':'estatisticamente','analises':'análises','comparaçao':'comparação','comparacao':'comparação','precisao':'precisão','precizão':'precisão','variaçãoo':'variação','variaçao':'variação','variaveis':'variáveis','variavel':'variável','mediaçãoo':'mediação','influenciaa':'influência','significancia':'significância','significanciaa':'significância','conclusao':'conclusão','conclusoes':'conclusões','concluzão':'conclusão','conclussão':'conclusão','capitulo':'capítulo','capitulos':'capítulos','referencias':'referências','referênçias':'referências','bibliográfia':'bibliografia','bibiografia':'bibliografia','ciencia':'ciência','cientifico':'científico','cientifica':'científica','cientíﬁco':'científico','cientificos':'científicos','academico':'acadêmico','academica':'acadêmica','paragrafo':'parágrafo','paragrafos':'parágrafos','coezão':'coesão','coerencia':'coerência','atravez':'através','portandoo':'portanto','porem':'porém','além diso':'além disso','tambem':'também','nescessário':'necessário','nescessária':'necessária','nescessidade':'necessidade','nescessario':'necessário','necessario':'necessário','necessaria':'necessária','possivel':'possível','possiveis':'possíveis','possíbilidade':'possibilidade','numero':'número','parametro':'parâmetro','parametros':'parâmetros','indíce':'índice','indices':'índices','equacao':'equação','equacoes':'equações','expressao':'expressão','fenomeno':'fenômeno','anomaliaa':'anomalia','tecnologiaa':'tecnologia','tecnica':'técnica','tecnico':'técnico','tecnicas':'técnicas','evidenciaa':'evidência','limitaçoes':'limitações','limitaçoẽs':'limitações','frequencia':'frequência','eficiencia':'eficiência','periodo':'período','periodico':'periódico','relatorio':'relatório','avaliacao':'avaliação','avaliaçao':'avaliação','diferenca':'diferença','exemploos':'exemplos','pricipal':'principal','consequencia':'consequência','discução':'discussão','discursão':'discussão','discussao':'discussão','compreensao':'compreensão','desempenhoo':'desempenho','indentificar':'identificar','caracteristicas':'características','caracteristica':'característica','seguranca':'segurança','relacao':'relação','informaçoes':'informações','informacao':'informação','populacao':'população','propriedadess':'propriedades','probalidade':'probabilidade','probalbilidade':'probabilidade','probablidade':'probabilidade','relevancia':'relevância','evidencias':'evidências','area':'área','artgo':'artigo','amostrajem':'amostragem','demontraram':'demonstraram','demonstraçao':'demonstração','hipoteses':'hipóteses','cresimento':'crescimento','tranversal':'transversal','tranmissão':'transmissão','dadoss':'dados'
};
const technical=[
 {'punçao':'punção','puncao':'punção','punssão':'punção','punsão':'punção','puncionameto':'puncionamento','cisalhameto':'cisalhamento','cizalhamento':'cisalhamento','cizalhameto':'cisalhamento','concretoo':'concreto','concereto':'concreto','tensao':'tensão','armaduta':'armadura','lages':'lajes','lage':'laje','resistencia':'resistência','resistênçia':'resistência','resistêcia':'resistência','resistênsia':'resistência','compressao':'compressão','compresão':'compressão','compreção':'compressão','traçao':'tração','tracao':'tração','flexao':'flexão','flechaas':'flechas','geopolimero':'geopolímero','geopolimeros':'geopolímeros','fissuraçao':'fissuração','fissuracao':'fissuração','carbonataçao':'carbonatação','deformaçao':'deformação','deformacao':'deformação','argamaça':'argamassa','argamasa':'argamassa','estribus':'estribos','esbeltezs':'esbeltez'},
 {'prevalencia':'prevalência','incidencia':'incidência','epidemiolojia':'epidemiologia','clinico':'clínico','clinica':'clínica','randomizaçao':'randomização','randomizacao':'randomização','diagnostico':'diagnóstico','hipertensao':'hipertensão','patolojia':'patologia','morbimortalidadee':'morbimortalidade'},
 {'socioeconomico':'socioeconômico','socio-econômico':'socioeconômico','socioeconomica':'socioeconômica','politicas':'políticas','etnografiaa':'etnografia','demografico':'demográfico','migraçao':'migração','etnica':'étnica','discriminaçao':'discriminação'},
 {'algorítmo':'algoritmo','algoritimo':'algoritmo','algorítmos':'algoritmos','aprendisagem':'aprendizagem','inteligencia':'inteligência','processameto':'processamento','acuracia':'acurácia','regressao':'regressão','classificaçao':'classificação','computacao':'computação','classificacao':'classificação'},{}
];
const low=s=>s.toLocaleLowerCase('pt-BR'),fold=s=>low(s).normalize('NFD').replace(/\p{M}/gu,'');
const validPair=(a,b)=>[a,b].every(t=>typeof t==='string'&&t.length>0&&t.length<=45&&/^[\p{L}\p{M} -]+$/u.test(t)&&t===t.trim())&&a!==b;
const upperLike=(a,b)=>a[0]===a[0].toUpperCase()?b[0].toUpperCase()+b.slice(1):b;
const dkey=h=>[h.at,h.end,h.cat,h.from,h.to].join('~');
const markup=/^(?:\d+(?:\.\d+)*\.?\s+)?(?:resumo|introducao|objetivos?|metodo(?:s)?|metodologia|materiais e metodos|procedimentos metodologicos|resultados?(?: e discussao)?|discussao|conclus(?:ao|oes)|consideracoes finais|referencias(?: bibliograficas)?|fundamentacao teorica|revisao (?:da literatura|bibliografica))[:.]?$/i;
const isHead=l=>markup.test(fold(l.trim()));
const titles=[['Introdução',/introducao/],['Métodos',/metod|materiais/],['Resultados',/resultado/],['Conclusão',/conclus|consideracoes finais/],['Referências',/referencias/]];
function scan(o,rules=[]){
 const t=o.text, hits=[], used=[],rows=t.split('\n');let pos=0,refs=false,heads=[],lastLead='',capped=false;
 const terms={...technical[o.area]};const mine=rules.filter(x=>x.area===o.area&&validPair(x.a,x.b)).map(r=>({...r,rx:new RegExp('(?<![\\p{L}\\p{N}])'+r.a+'(?![\\p{L}\\p{N}])','gu')}));
 function push(at,from,to,cat,title,why,learn=false){
  if(hits.length>=400){capped=true;return}
  let end=at+from.length;
  if(at>=0&&used.some(([a,b])=>at<b&&end>a))return;
  let h={at,from,to,end,cat,title,why,learn:learn&&validPair(from,to)};
  h.key=dkey(h);if(at>=0) used.push([at,end]);hits.push(h)
 }
 for(const raw of rows){
  const reg=fold(raw.trim()),start=pos;pos+=raw.length+1;
  if(!reg)continue;
  if(hits.length>=400){capped=true;break}
  if(isHead(raw)) {heads.push(reg);if(/referencias/.test(reg))refs=true;lastLead='';}
  if(refs||/^(?:[>%]|\\(?:begin|end)|\s*\|)/.test(raw)) continue;
  const exclude=[...raw.matchAll(/(?:https?:\/\/|www\.)[^\s]+|\S+@\S+|10\.\d{4,9}\/[^\s]+|\$[^$]+\$|“[^”]+”|"[^"]+"|\[[^\]]+\]|\([^)]*\b(?:19|20)\d{2}[^)]*\)/gu)].map(m=>[m.index,m.index+m[0].length]);
  const allow=(a,b)=>!exclude.some(([x,y])=>a<y&&b>x);
  const find=(re,cat,title,why,make,learn=false)=>{
   for(const m of raw.matchAll(re)){
    if(!allow(m.index,m.index+m[0].length))continue;
    const rep=make?make(m):null;
    if(rep!==m[0])push(start+m.index,m[0],rep,cat,title,why,learn)
   }
  };
  for(const r of mine){
   find(r.rx,1,'Preferência aprovada','Par registrado no glossário desta área. Confirme se o contexto permite a troca.',()=>r.b,true)
  }
  find(/(?<!\p{L})([\p{L}]+)[ \t]+\1(?!\p{L})/giu,4,'Palavra repetida','Verifique se a repetição foi intencional. Preserve expressões que dependam dela.',m=>m[1]);
  find(/(?<!\p{L})(?:devido ao fato de que|pelo fato de que|com o objetivo de|a nível de|em virtude do fato de que|é importante ressaltar que|nos dias de hoje)(?!\p{L})/giu,4,'Expressão longa','Uma expressão mais curta pode manter o sentido. Confira a relação entre as ideias.',m=>upperLike(m[0],({'com o objetivo de':'para','a nível de':'em termos de','é importante ressaltar que':'destaca-se que','nos dias de hoje':'atualmente'})[low(m[0])]||'porque'));
  find(/(?<!\p{L})(?:os resultados mostra|os dados indica|os resultados indica|os autores afirma|as amostras foi|as amostras apresentou|foi realizado os ensaios|foram realizado os ensaios|os ensaios foi)(?!\p{L})/giu,3,'Concordância no trecho','O sujeito está no plural. Confira a flexão do verbo e do particípio.',m=>upperLike(m[0],({'os resultados mostra':'os resultados mostram','os dados indica':'os dados indicam','os resultados indica':'os resultados indicam','os autores afirma':'os autores afirmam','as amostras foi':'as amostras foram','as amostras apresentou':'as amostras apresentaram','foi realizado os ensaios':'foram realizados os ensaios','foram realizado os ensaios':'foram realizados os ensaios','os ensaios foi':'os ensaios foram'})[low(m[0])]));
  find(/(?<!\p{L})(?:comprova definitivamente|sem nenhuma dúvida|em todos os casos|sempre garante|prova que|em qualquer condição|é indiscutível|comprova que)(?!\p{L})/giu,3,'Alcance da afirmação','A amostra e o método permitem essa generalização? Confira as condições do estudo antes de delimitar a conclusão.');
  if(o.area===0){
   find(/(?<=\d[ \t]*)(?:Mpa|mpa|K[nN]|kn|Gpa|gpa|Kpa)(?!\p{L})/gu,1,'Símbolo da unidade','Confirme a grandeza e o prefixo. A sugestão altera apenas as maiúsculas e minúsculas do símbolo.',m=>({mpa:'MPa',kn:'kN',gpa:'GPa',kpa:'kPa'})[low(m[0])]);
   find(/(?<!\p{L})(?:carga|força)(?=\s+(?:de\s+)?\d+(?:[.,]\d+)?\s*MPa)|(?<!\p{L})tensão(?=\s+(?:de\s+)?\d+(?:[.,]\d+)?\s*kN)/giu,3,'Grandeza e unidade','O termo e a unidade parecem referir-se a grandezas diferentes. Consulte o ensaio e preserve o valor até confirmar.');
  }
  if(o.area===1&&/transversal/i.test(t))find(/(?<!\p{L})(?:causou|causa direta|causalidade)(?!\p{L})/giu,3,'Interpretação do estudo','Foi mencionado um delineamento transversal. Verifique se a evidência justifica afirmar causalidade.');
  const lead=reg.match(/^(portanto|alem disso|contudo|assim|entretanto|dessa forma),/);
  if(lead&&lastLead===lead[1])push(start+raw.indexOf(raw.trim()[0]),raw.trim().split(',')[0],null,4,'Conectivo repetido','Dois parágrafos começam com o mesmo conector. Verifique se cada um exprime a relação pretendida.');
  lastLead=lead?.[1]||'';
  for(const m of raw.matchAll(/[\p{L}\p{M}]+/gu)){
   if(!allow(m.index,m.index+m[0].length)||/[\d_-]/.test(raw[m.index-1]||'')||/[\d_-]/.test(raw[m.index+m[0].length]||''))continue;
   let a=m[0],b=low(a);
   if(a===a.toUpperCase()||a.slice(1)!==low(a.slice(1)))continue;
   const isTech=Object.hasOwn(terms,b);
   if(!isTech&&!Object.hasOwn(orth,b))continue;
   let rep=upperLike(a,isTech?terms[b]:orth[b]);if(rep===a)continue;
   push(start+m.index,a,rep,isTech?1:0,isTech?'Termo técnico':'Grafia em português',isTech?'O glossário de '+subjects[o.area]+' sugere esta grafia. Confirme se a palavra tem esse sentido no trecho.':'Forma sugerida pelo vocabulário local de português brasileiro. Confira a acepção no texto.',true)
  }
 }
 if(o.kind!==2){
  const expected=[...titles];if(o.kind===1)expected.splice(1,0,['Referencial teórico',/fundamentacao|revisao/]);
  let last=-1;const missing=[];
  for(const [name,rx]of expected){
   const i=heads.findIndex(h=>rx.test(h));
   if(i===-1){missing.push(name);continue}
   if(i<last)push(-1,name,null,2,'Verifique a ordem das seções','A posição da seção diverge do modelo. O guia da instituição ou da revista prevalece.');
   last=Math.max(i,last)
  }
  if(missing.length)push(-1,missing.join(' · '),null,2,'Títulos a conferir','O modelo de '+low(formats[o.kind])+' espera esses títulos em linhas próprias. Confira equivalentes e valide o roteiro sem criar conteúdo.');
 }
 hits.sort((a,b)=>(a.at<0?1e9:a.at)-(b.at<0?1e9:b.at));
 return {hits,capped}
}
function corrected(o){
 let s=o.text;
 for(const h of o.log.filter(x=>x.op==='apply').sort((a,b)=>b.at-a.at)){s=s.slice(0,h.at)+h.to+s.slice(h.end)}
 return s
}
function pending(o){
 let {hits,capped}=scan(o,o.rules);
 const past=new Set(o.log.map(h=>h.key));
 return {hits:hits.filter(h=>!past.has(h.key)),capped}
}
function candidates(orders){
 const pairs=new Map;
 for(const o of orders)for(const h of o.log){
   if(!h.learn||!validPair(h.from,h.to))continue;
   const k=JSON.stringify([o.area,h.from,h.to]);
   if(!pairs.has(k))pairs.set(k,{area:o.area,a:h.from,b:h.to,yes:0,no:0,docs:new Set});
   const r=pairs.get(k);
   if(h.op==='apply'){r.yes++;r.docs.add(o.source??o.id)}else if(h.op==='skip')r.no++;
 }
 return [...pairs.values()].map(r=>({...r,n:r.docs.size,eligible:r.docs.size>=2&&r.yes/(r.yes+r.no)>=.8}))
}
function newOrder(id,title,area,kind,text,status=0,rules=[],deadline=''){
 return {id,source:id,title,area,kind,text,status,production:simulate('B2',0,Math.max(1,text.length)).production,choice:0,rules:rules.filter(r=>r.area===area).map(r=>({...r})),log:[],events:[labels[0]],deadline,reason:'',quote:null}
}
function transition(o,status){
 if(!([[1,8],[2],[10,9],[4],[5],[4,6],[5,7],[],[],[],[11],[12,13],[3],[11]][o.status]||[]).includes(status))return false;
 if(status===10&&![1,2].includes(o.choice))return false;
 if(status===8&&!o.reason.trim())return false;
 if(status===2&&!(o.quote>0&&o.deadline))return false;
 if(status===5||status===6||status===7){const p=pending(o);if(p.capped||p.hits.length||!corrected(o).trim())return false}
 o.status=status;o.events.push(labels[status]);return true
}
