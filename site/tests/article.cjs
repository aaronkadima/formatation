const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const stub=()=>({addEventListener(){},querySelector:q=>q.startsWith('.')?null:{}});
function test(){
 let count=0;
 const ok=(v,msg)=>{assert.ok(v,msg);count++};
 const throws=cb=>{assert.throws(cb);count++};
 const newPaper=(raw,opts={})=>{
   const s=freshArticle();
   Object.assign(s.opts,opts);s.raw=raw;s.filename='exemplo';s.result=composeArticle(raw,s.opts);
   s.base={raw:s.raw,opts:s.opts,note:s.note,filename:s.filename};
   return s;
 };
 const s=newPaper(exampleDissertation),r=s.result,out=r.output;
 ok(view==='article','acesso por hash');
 ok(articleKeys.every(k=>out[k].length),'estrutura completa');
 ok(r.title.startsWith('Resistência à punção'),'título do documento');
 ok(r.keywords.includes('lajes lisas'),'descritores do trabalho');
 ok(out.abstract.startsWith('O objetivo desta dissertação foi'),'objetivo fiel à fonte');
 ok(out.intro.includes('escassos'),'lacuna');
 ok(out.methods.includes('120 mm')&&out.methods.includes('35 MPa'),'medidas');
 ok(out.results.includes('180 kN')&&out.results.includes('207 kN')&&out.results.includes('15%'),'resultados');
 ok(out.discussion.includes('pode estar associada')&&out.discussion.includes('limita'),'cautela');
 ok(out.conclusion.includes('sem alterar'),'negação');
 ok(out.references.startsWith('[1]'),'vínculo Vancouver');
 ok(articleKeys.every(k=>r.picks[k].every(x=>s.raw.split('\n')[x.line-1].includes(x.original||x.text))),'linhas originais');
 ok(articleMap(s).includes('O objetivo desta dissertação'),'mapa inicial');
 ok(!articleText(s).includes('Mapa de fontes'),'artigo sem anotações');
 ok(articleDocx(s).size>2000,'pacote Word');
 ok(newPaper(exampleDissertation,{polish:false}).result.output.intro.includes('dissertação'),'edição desativada');
 ok(newPaper(exampleDissertation,{title:'Novo título'}).result.title==='Novo título','título manual');
 ok(newPaper(exampleDissertation,{focus:'hematologia'}).result.warnings.some(x=>x.includes('recorte')),'recorte ausente');
 const pdf=newPaper('[[página 13]]\n'+exampleDissertation);
 ok(articleMap(pdf).includes('p. 13')&&pdf.result.picks.results[0].page===13,'página do PDF');
 ok(localRevision(out.results,'pt',0).includes('Observou-se que'),'concisão local');
 ok(localRevision('Os ensaios mostrou aumento de 10% nas lajes ensaiadas.','pt',0).startsWith('Os ensaios mostraram'),'concordância');
 ok(reviewSection('A resistencia ao cizalhamento.','pt',0).some(h=>h.to==='cisalhamento'),'termo em engenharia');
 ok(!reviewSection('A resistencia ao cizalhamento.','pt',2).some(h=>h.to==='cisalhamento'),'separação por área');
 ok(reviewSection('The results shows improved punching sheer strenght.','en',0).map(h=>h.to).join('|')==='The results show|punching shear|strength','inglês');
 ok(reviewSection('"The results shows" (Smith, 2021) 10.1167/strenght','en',0).length===0,'citação protegida');
 ok(reviewSection('The confidence interval was significant (p = 0.04).','en',2).some(x=>x.title==='Evidência estatística'),'significância');
 ok(reviewSection('Esse resultado precisa de contexto.','pt',0).some(x=>x.title==='Ligação com a frase anterior'),'coesão');
 ok(!safeAlternative('A carga foi de 180 kN.','A carga foi de 190 kN.'),'valor');
 ok(!safeAlternative('A carga foi de 180 kN.','A carga foi de 180 MPa.'),'unidade');
 ok(!safeAlternative('O efeito não foi significativo.','O efeito foi significativo.'),'negação');
 ok(!safeAlternative('The load increased by 5%.','The load decreased by 5%.'),'sentido');
 ok(!safeAlternative('The sample reached 10 mm and 20 mm.','The sample reached 20 mm and 10 mm.'),'troca de medidas');
 ok(!safeAlternative('A tensão média foi de 2 MPa [3].','A tensão média foi de 2 MPa [4].'),'chamada');
 ok(!safeAlternative('A análise apresentou p < 0,05.','A análise apresentou p > 0,05.'),'sinal');
 ok(!safeAlternative('A relação foi de R² = 0,95.','A relação foi de R = 0,95.'),'símbolos');
 ok(!safeAlternative('A análise sugere associação.','A análise provou associação.'),'causalidade');
 ok(safeAlternative('A carga foi de 100 kN.','The load was 100 kN.',true),'tradução com medida');
 ok(!safeAlternative('A carga foi de 100 kN.','The load was 101 kN.',true),'tradução com dado trocado');
 const refs=['Silva, A. (2021). Exemplo.','OLIVEIRA, B. Nome. 2019.','Costa, C. (2022). Título.','[2] Outra.','[3] Entrada.','[4] Registro.','[5] Não citada.'].map(text=>({text}));
 const found=citedEntries('Oliveira et al. (2019) relacionam [2–4]. Convergiram (Silva, 2021; Costa et al., 2022).',refs);
 ok(found.used.length===6&&!found.missing.length,'autores e intervalos combinados');
 ok(citedEntries('O ano de 2021 teve 10 leituras. Resultados de 2022.',refs).missing.length===0,'ano isolado');
 ok(citedEntries('O método utiliza a notação [1] (Pereira, 2003).',refs).missing.length===2,'sem referência inventada');
 const en=newPaper(`Mechanical response of reinforced concrete flat slabs with shear connectors
Abstract
This thesis aimed to assess connector spacing in six flat slabs.
1 Introduction
The previous models overestimated the capacity of thin slabs (Santos, 2021).
The objective of this dissertation was to assess the influence of connector spacing on punching shear in flat slabs.
2 Materials and methods
Six reinforced concrete slabs were tested under increasing load. The average compressive strength was 35.8 MPa.
3 Results
The ultimate load increased from 180 kN to 207 kN. The coefficient of variation was 2.3%.
4 Discussion
The observed response may be consistent with closer spacing [2]. The sample size limits generalization to different types of connections.
5 Conclusions
For these specimens, the closer spacing increased the average capacity without changing the failure mode.
References
Santos, A. (2021). Example reference.
[2] Technical note. Example only.`,{lang:'en'});
 ok(articleKeys.every(k=>k==='literature'||en.result.output[k].length),'estrutura inglesa');
 ok(en.result.output.intro.includes('The objective of this dissertation was to assess the influence'),'objetivo inglês');
 ok(articleSummary(en).linked.used.length===2,'bibliografia inglesa');
 ok(en.result.names.results==='Results'&&en.result.output.methods.includes('35.8 MPa'),'idioma e decimal');
 ok(articleText(en).includes('Materials and methods'),'exportação inglesa');
 const missing=newPaper('1 Introdução\nAinda são poucos os estudos sobre ensaios instrumentados em lajes especiais.\nReferências\n[1] Aumentou a pressão em 50%.');
 ok(!missing.result.output.results&&!missing.result.output.conclusion&&!missing.result.output.references,'sem extrapolação');
 ok(articleSummary(missing).warnings.some(w=>w.includes('Resultados')),'marcar seção vazia');
 const review=newPaper('# Introdução\nA amostra indica que novos estudos são necessários.\n## Revisão de literatura\nOs autores identificaram vínculos entre as variáveis nas coortes [1].\nReferências\n[1] Exemplo.',{type:'review'});
 ok(review.result.names.methods==='Estratégia de revisão'&&review.result.output.results.includes('coortes'),'síntese de literatura');
 const repeated=newPaper('Resultados\n'+('O desvio padrão de todas as cargas observadas foi de 3 kN.\n').repeat(45));
 ok(repeated.result.picks.results.length===1,'trechos repetidos');
 paperState=s;
 ok(articleHeading('Capítulo 3 — Métodos')==='methods','métodos numerados');
 ok(checkCount(1)==='1 ponto de conferência'&&checkCount(3)==='3 pontos de conferência','concordância dos avisos');
 ok(!safeAlternative('This effect may result from a change in loading.','This effect results from a change in loading.'),'preservação da incerteza');
 ok(citedEntries('Silva (2021) estudou o tema.',[{text:'Silva, P. 2021.'},{text:'Silva, S. 2021.'}]).ambiguous.includes('silva 2021'),'homônimos e ano');
 ok(articleConsistency(r,'pt').length===0,'medidas verificadas no corpo');
 const conflict=newPaper(exampleDissertation);
 conflict.result.output.conclusion+=' Para a série B, a resistência foi de 209 kN.';
 ok(articleSummary(conflict).warnings.some(w=>w.includes('209 kN')&&w.includes('Conclusões')),'conferência de conclusão');
 const style=newPaper(exampleDissertation,{lang:'en'});
 style.result.output.discussion+=' Material behaviour and behavior differed.';
 ok(articleSummary(style).warnings.some(w=>w.includes('behaviour / behavior')),'variante de inglês');
 const earlier=out.results;
 setArticleSection(out.abstract.replace('207','208'));
 ok(articleSummary(s).warnings.some(w=>w.includes('208 kN')&&w.includes('Resumo')),'medida sem correspondência');
 ok(articleSummary(s).warnings.some(w=>w.includes('alterações de números')),'edição manual de resultados');
 let json;save=(file)=>json=file;
 articleBackup();
 const restored=reopenArticle(JSON.parse(json));
 ok(restored.result.output.abstract.includes('208 kN')&&restored.result.output.results===earlier,'projeto restaurado');
 ok(restored.result.initial.abstract.includes('207 kN')&&articleMap(restored).includes('editada'),'histórico de origem');
 throws(()=>reopenArticle({...JSON.parse(json),opts:{lang:'xx'}}));
 throws(()=>newPaper(''));
 throws(()=>checkSource('x'.repeat(1200001)));
 throws(()=>checkSource('\0texto'));
 const longText='Resultados\n'+Array.from({length:4000},(_,i)=>'A carga normalizada na série experimental foi medida na posição '+(i+1)+' mm.').join('\n');
 const long=newPaper(longText);
 ok(long.result.src.rows.length===4000&&long.result.picks.results.length<85,'capítulo extenso');
 const lines=`[[página 7]]
1 Introdução
Entretanto, isso pode ter efeitos ainda não avaliados.
A distribuição dos conectores interfere no mecanismo de ruptura. Essa distribuição foi avaliada em seis lajes.
2 Métodos
realizados em laboratório.
A instrumentação foi instalada antes do primeiro ensaio.
3 Resultados
que não foram avaliadas nesta série.
A carga máxima de ruptura foi de
[[página 8]]
207 kN na série ensaiada. Essa medida foi confirmada pelo registro independente.
4 Discussão
Portanto, os resultados indicam um efeito.
O número de ensaios limita a interpretação dos resultados.
5 Conclusões
Essa relação deve ser extrapolada.`;
 const flow=newPaper(lines,{focus:'sem-correspondência',polish:true});
 const a=flow.result;
 ok(a.output.intro.startsWith('A distribuição')&&a.output.intro.includes('Essa distribuição'),'antecedente preservado');
 ok(!a.output.intro.includes('Entretanto'),'conector inicial omitido');
 ok(a.output.methods==='A instrumentação foi instalada antes do primeiro ensaio.','fragmento no início');
 ok(a.output.results==='A carga máxima de ruptura foi de 207 kN na série ensaiada. Essa medida foi confirmada pelo registro independente.','continuidade através da página');
 ok(a.picks.results[0].page===7&&a.picks.results[0].pageEnd===8,'páginas de origem');
 ok(a.output.discussion.startsWith('O número de ensaios'),'sem conclusão inventada');
 ok(!a.output.conclusion,'sem completar a lacuna');
 ok(a.title===''&&a.keywords==='','sem metadados criados pelo recorte');
 ok(!a.output.abstract.includes('Portanto')&&!a.output.abstract.includes('Esse'),'resumo autônomo');
 ok(transitionView({...flow,section:'results'}).includes('instrumentação'),'conferência de transição');
 ok(passageWarnings(a).some(t=>t.includes('antecedente')),'aviso no painel');
 const english=newPaper('Introduction\nThese changes were confirmed by another experiment.\nThe specimens were tested with flat plates.\nResults\nThe ultimate load increased by 20%. This increase was limited to the experimental group.\nDiscussion\nHowever, more studies are needed.\nThe sample size limits the comparison.',{lang:'en'});
 ok(!english.result.output.intro.includes('These changes')&&!english.result.output.discussion.includes('However'),'retomadas em inglês');
 ok(english.result.output.results.includes('20%. This increase'),'continuação em inglês');
 const broken=newPaper('Métodos\nForam registradas todas as medidas de\nResultados\nA condição de carga foi alterada em todos os ensaios.');
 ok(!broken.result.output.methods&&broken.result.output.results.startsWith('A condição'),'sem fusão entre capítulos');
 const dataOnly=newPaper('Resultados\nA carga permaneceu em 35 kN.\nO ensaio terminou sem');
 ok(!dataOnly.result.output.results.includes('terminou'),'fim incompleto');
 ok(Object.values(a.picks).flat().every(x=>lines.replace('[[página 8]]','').replace(/\s+/g,' ').includes(x.original||x.text)),'todas as passagens estão no original');
 const abstractOnly=newPaper('Resumo\nO trabalho investiga o comportamento de lajes lisas. Os resultados mostraram ganho de 12%.\nIntrodução\nA punção é uma falha localizada em lajes.');
 ok(abstractOnly.result.output.abstract.startsWith('O trabalho')&&!abstractOnly.result.output.results,'não transportar resumo para corpo');
 const mentioned=newPaper('Resultados\nAs cargas máximas da série foram registradas na Tabela 1.\nTabela 1 – Cargas por série\n| Série | Carga |\n| --- | --- |\n| S1 | 207 kN |\nFonte: dados do ensaio.');
 const table=pipeTableMedia(mentioned.raw);
 mentioned.media=table;
 ok(table.length===1&&table[0].rows[1][1].text==='207 kN','tabela Markdown preservada');
 ok(table[0].note==='Fonte: dados do ensaio.','nota sem acréscimos');
 ok(layoutMedia(mentioned).positions[0].k==='results','tabela na seção citada');
 ok(articleMap(mentioned).includes('Tabela 1 – Cargas por série'),'mapa inclui tabela');
 ok(!mentioned.result.output.results.includes('Cargas por série'),'legenda fora da prosa');
 ok(layoutMedia({...mentioned,media:[...table,...table]}).positions.length===0,'legendas ambíguas');
 ok(layoutMedia({...mentioned,media:[]}).warnings.some(t=>t.includes('Tabela 1')),'aviso para elemento ausente');
 ok(layoutMedia({...mentioned,media:[{...table[0],hidden:true}]}).positions.length===0,'remoção persistente');
 ok(layoutMedia({...mentioned,media:[{...table[0],pin:{k:'results',i:0,anchor:'Parágrafo trocado.'}}]}).positions.length===0,'não deslocar após edição');
 ok(mediaCalls('As Figuras 1, 2 e 3 e a Tabela 4 mostram o esquema.').map(x=>x.key).join(',')==='f-1,f-2,f-3,t-4','chamadas múltiplas');
 ok(mediaCalls('Figs. 2.1 and 2.2. Table 3.').map(x=>x.key).join(',')==='f-2.1,f-2.2,t-3','chamadas por capítulo');
 ok(readSavedMedia(table)[0].rows[1][1].text==='207 kN','tabela no projeto');
 throws(()=>readSavedMedia([{...table[0],data:'<html>',ext:'jpeg',height:1,width:1}]));
 ok(articleDocx(mentioned).size>2000&&readingView(mentioned).includes('<table>'),'tabela na leitura e na exportação');

 // Mesma entrada em DOCX/LaTeX, mesma representação editável e prévia sem rede.
 ok(!plainMathLine('\\(F\\) é diferente de \\(A\\).'),'não classificar prosa entre duas expressões como linha matemática');
 ok(normalizeOfficeLine('\\(a=b\\)  (3.1)')==='\\[a=b\\tag{3.1}\\]','preservar número externo do Word');
 const science=newPaper(exampleDissertation),result6=science.result,rawFormula=String.raw`\[\sigma_m=\frac{F}{A}\sqrt{\sum_{i=1}^{n} x_i^2}\tag{2}\]`;
 ok(result6.names.methods==='Programa experimental'&&result6.output.literature.includes('armadura transversal'),'programa e literatura independentes');
 ok(formulas(result6.output.methods).length===3&&formulas(result6.output.abstract).length===0,'fórmula e definições ficam no método');
 ok(equationProvenance(science).length===3&&equationProvenance(science).every(x=>x.includes('linha ')),'origens das equações');
 ok(articleMap(science).includes('EQUAÇÕES')&&readingView(science).includes('<mfrac>'),'mapa e leitura integral');
 const mathPreview=renderedText(rawFormula),mathExport=wordMathRuns(rawFormula);
 ok(['<math ','<mfrac>','<msqrt>','<msubsup>','<mi>σ</mi>','(2)'].every(v=>mathPreview.includes(v)),'MathML de expressão composta');
 ok(['<m:oMathPara>','<m:oMath>','<m:f>','<m:rad>','<m:sSubSup>','(2)'].every(v=>mathExport.includes(v)),'Word editável de expressão composta');
 ok(!wordMathRuns('Cálculo de $P_u$ na seção.').includes('<m:oMathPara>')&&wordMathRuns('Cálculo de $P_u$ na seção.').includes('<m:sSub>'),'fórmula em linha');
 ok(formulas('O valor é R$ 40,00 ou R$ 50,00.').length===0,'moeda não é fórmula');
 ok(renderedText(String.raw`\(\sqrt[3]{x}\)`).includes('mroot')&&!citedEntries(String.raw`\(\sqrt[3]{x}\)`,[]).missing.length,'raiz cúbica não é referência');
 ok(renderedText(String.raw`$$\begin{bmatrix}1&2\\3&4\end{bmatrix}$$`).includes('<mtable>'),'matriz');
 ok(!renderedText(String.raw`$\text{<script>alert(1)</script>}$`).includes('<script>'),'expressão escapada');
 const unsupported=String.raw`\[\desconhecido{A}\]`;
 ok(wordMathRuns(unsupported).includes(unsupported)&&renderedText(unsupported).includes('badMath'),'código conservado');
 throws(()=>mathTree('\\frac{1}{}'));throws(()=>mathTree('x_'));throws(()=>mathTree('x^{}'));throws(()=>mathTree('\\sqrt{a'));throws(()=>mathTree('{'.repeat(55)+'a'+'}'.repeat(55)));throws(()=>mathTree('x'.repeat(4097)));
 const multiline=newPaper('Métodos\nA tensão é definida pela expressão:\n\n\\begin{equation}\n\\sigma = \\frac{F}{A}\n\\end{equation}\n\nonde F representa a força e A a área.\nResultados\nA carga atingiu 10 kN.');
 ok(multiline.result.output.methods.includes('A tensão é definida')&&multiline.result.output.methods.includes('onde F')&&formulas(multiline.result.output.methods).length===1,'continuidade com linhas em branco');
 ok(eqSourceLines(multiline.raw)[0].line===4&&equationProvenance(multiline)[0].includes('linha 4'),'origem multilinha');
 const native={...science,result:{...result6,output:{...result6.output,methods:rawFormula}}};
 ok(equationProvenance(native)[0].includes('sem correspondência literal'),'inserção manual indicada');
 native.result.output.methods=unsupported;
 ok(equationWarnings(native.result).some(v=>v.includes('não reconhecida')),'alerta Word incompatível');
 native.result.output.methods='A tensão é \\(x.';
 ok(equationWarnings(native.result).some(v=>v.includes('incompleto')),'delimitador incompleto');
 const expression=String.raw`\(\text{foi observado que}\)`;
 ok(!reviewSection(expression,'pt',0).length&&localRevision(expression,'pt',0)===expression,'notação protegida de revisões');
 ok(!safeEquationChange('O pico foi $P_A$.','O pico foi $P_B$.'),'proteção de letras em equações');
 const initial6=articleText(science),assessment=reviewSnapshot(science);
 ok(assessment.sections.length===7&&assessment.sections.every(x=>x.checks.length>=4&&x.purpose),'roteiro de todas as seções');
 ok(assessment.sections[0].checks.map(x=>x.title).join('|')==='Contexto e problema|Objetivo|Método e amostra|Resultado principal|Conclusão e alcance','ordem do resumo');
 ok(assessment.sections.every(x=>x.checks.every(c=>(!c.evidence||x.original.includes(c.evidence))&&(!c.clue||science.raw.includes(c.clue.original)))),'trechos de apoio existentes');
 ok(assessment.sections[0].checks[0].clue?.chapter.includes('INTRODUÇÃO')&&!assessment.sections[0].checks[0].evidence,'indicação na fonte distinta de evidência do rascunho');
 ok(assessment.sections[3].short.length===1&&assessment.sections[3].suggestions.length===1,'união preserva símbolos e não inclui explicação de fórmula');
 ok(!assessment.sections[3].checks[3].evidence&&reviewReport(assessment).includes('[Conferir] Medição e instrumentação'),'não inventar instrumentos');
 ok(reviewReport(assessment).includes('REVISÃO DA LITERATURA')&&articleText(science)===initial6,'parecer separado do manuscrito');
 ok(auditSection(review,'methods').checks[0].title==='Fontes e período','critérios para revisão bibliográfica');
 ok(auditSection(missing,'results').found===0,'sem resultado inventado');
 ok(auditSection(en,'methods').found>0,'avaliação de fonte em inglês');
 const pair=['As vigas foram ensaiadas em laboratório.','As vigas foram avaliadas em duas etapas.'];
 const options=paragraphProposals(science,'methods',pair);
 ok(options.length===1&&mergeSuggestion(pair.join('\n\n'),options[0])===pair.join(' '),'união só altera fronteira de parágrafo');
 throws(()=>mergeSuggestion('Trecho divergente.',options[0]));
 ok(!paragraphProposals(science,'methods',[pair[0],'O objetivo do estudo foi avaliar as vigas.']).length,'não unir temas com objetivo');
 ok(!paragraphProposals(science,'methods',[pair[0],rawFormula,pair[1]]).length,'equação impede união');
 ok(!paragraphProposals(science,'methods',[pair[0],'As vigas foram avaliadas na Figura 1.']).length,'elementos citados preservados');
 ok(!paragraphProposals(science,'methods',['The tests were performed in two stages.','The coating was made of glass.']).length,'assuntos independentes');
 ok(!nativeChangeAllowed(science,'results',out.results,out.results.replace('207','220')),'não aceitar número inventado');
 ok(!nativeChangeAllowed(science,'results',out.results,out.results+' O comportamento foi excelente.'),'não aceitar nova avaliação');
 ok(!nativeChangeAllowed(science,'methods',out.methods,out.methods.replace('P_B','P_Z')),'não aceitar troca de símbolo');
 ok(!nativeChangeAllowed(science,'results',out.results,out.results.replace('Figura 1','Tabela 1')),'chamada protegida');
 ok(nativeChangeAllowed(science,'methods',out.methods,mergeSuggestion(out.methods,assessment.sections[3].suggestions[0])),'aceitar reagrupamento fiel');
 const legacy=JSON.parse(json);delete legacy.output.literature;delete legacy.origins.literature;
 ok(reopenArticle(legacy).result.output.literature===''&&reopenArticle(legacy).result.output.methods===out.methods,'migração conserva edição salva');

 console.log(count,'verificações de artigo passaram.');
}
async function testModel(){
 // Modelo simulado apenas no teste. Nunca carregar um recurso de rede ou baixar pesos.
 const s=freshArticle();
 s.raw=exampleDissertation;s.result=composeArticle(s.raw,s.opts);paperState=s;
 const original=articleText(s),dlg={open:true,setAttribute(){}},button={},status={};
 document.querySelector=selector=>({'#dlg':dlg,'#audit-status':status,'#audit-run':button})[selector];
 openScholar('methods');
 assert.ok(dlg.innerHTML.includes('Unir parágrafos 1 e 2'));
 let created=0,destroyed=0;
 globalThis.LanguageModel={availability:async()=>'downloadable',create:async()=>{
  created++;return {prompt:async input=>{
   const raw=JSON.parse(input.split('\n\n').at(-1));
   if(raw===s.result.output.methods)return raw.replace('\n\n',' ');
   if(raw===s.result.output.results)return raw.replace('207','240');
   return raw;
  },destroy(){destroyed++}};
 }};
 await reviewProse();
 assert.equal(created,0);assert.match(status.textContent,/Não há modelo/);
 globalThis.LanguageModel.availability=async()=>'available';
 await reviewProse();
 assert.equal(created,7);assert.equal(destroyed,7);
 assert.equal(scholarly.sections.filter(sec=>sec.model).length,1);
 assert.ok(scholarly.sections.find(sec=>sec.k==='methods').model);
 assert.match(scholarly.sections.find(sec=>sec.k==='results').status,/descartada/);
 assert.equal(articleText(s),original);
 assert.ok(dlg.innerHTML.includes('Proposta de redação da IA'));
 openScholar('abstract');
 globalThis.LanguageModel.availability=async()=>{dlg.open=false;return 'available'};
 await reviewProse();assert.equal(created,7);
 delete globalThis.LanguageModel;
 console.log('Revisão simulada em sete seções, bloqueio de alterações, ausência de modelo e cancelamento OK.');
}
async function run(){
for(const file of ['index.html','revisor-offline.html']){
 const html=fs.readFileSync(path.join(__dirname,'../out/dev',file),'utf8');
 assert(html.includes("connect-src 'none'"));
 const src=html.split('<script>')[1].split('</script>')[0];
 const context=vm.createContext({document:stub(),window:{...stub(),scrollTo(){}},location:{hash:'#artigo'},TextEncoder,TextDecoder,URLSearchParams,Blob,console,assert});
 console.log(file);
 await vm.runInContext(src+'\n('+test.toString()+')();('+testModel.toString()+')()',context,{timeout:15000});
}
}
run().catch(e=>{console.error(e);process.exitCode=1});
