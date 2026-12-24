# Formatation • Publicação dos serviços acadêmicos

| Ambiente | Endereço | Escopo |
| --- | --- | --- |
| Produção | [Formatation](https://formatation.attentivecaramel8.chatgpt.site/) | Simulação, pedidos, Pix, recebimento e entrega |
| Cliente | [Meus pedidos](https://formatation.attentivecaramel8.chatgpt.site/painel) | Propostas, pagamento e acompanhamento |
| Administração | [Gestão de serviços](https://formatation.attentivecaramel8.chatgpt.site/admin) | Acesso reservado à conta configurada |
| Desenvolvimento | [Revisor DEV](https://formatation-dev.attentivecaramel8.chatgpt.site/) | Protótipo local, exemplos fictícios, download offline |
| Catálogo de teste | [Simulação DEV](https://formatation-dev.attentivecaramel8.chatgpt.site/catalogo/) | Simulação sem cobrança ou envio de arquivos reais |

O catálogo vem de `src/lib/catalog.ts` e `src/config.ts`. A interface publicada em PROD usa um Worker ESM, autenticação nativa do ChatGPT Sites, D1 e R2. A aplicação React anterior e as migrações Supabase permanecem no repositório para consulta. A publicação atual independe desses serviços e do Railway.

## Operação

1. Acesse o painel administrativo com a conta autorizada e escolha **Cadastrar Pix**. Informe a chave e o nome que o banco exibe para conferência. O sistema bloqueia a emissão de propostas sem cadastro. A mudança de chave não altera cobranças já escolhidas.
2. O cliente simula o valor por produção sem anexar o trabalho. A simulação acompanha a aba durante o login. Ele confirma o pedido no painel. A conta administrativa não pode ser a cliente de um pedido.
3. A equipe aceita e oferece preço fixo e prazo ou recusa com justificativa. O servidor calcula o outro valor pela quantidade declarada, em centavos. Cada lauda iniciada tem até 2.100 caracteres com espaços. O mínimo de R$ 150 vale para a formatação A1. Para serviços em faixa, o simulador aplica a tarifa inicial. Confira o escopo antes de aceitar. Mantenha `painel/pricing.js` alinhado com o catálogo ao revisar a tabela.
4. O cliente escolhe uma opção e envia o comprovante em PDF, JPG ou PNG de até 5 MB. A administração vê a fila de pagamentos pendentes. A lista se atualiza a cada 30 segundos enquanto está visível, sem janela de detalhes aberta. Também há atualização manual.
5. O administrador confere o crédito no extrato, o valor e o identificador da transação antes de aprovar. Uma transação já aprovada não pode ser usada em outro pedido. O sistema não consulta o banco. Em caso de recusa, o cliente vê o motivo e pode reenviar o comprovante.
6. Após a aprovação, o painel exibe o código individual e libera um trabalho em DOCX, PDF ou TXT de até 15 MB. O código facilita a localização do pedido na conta de origem. A autenticação continua obrigatória para o acesso. A equipe registra recebimento, elaboração, conferência e entrega. O cliente baixa o arquivo entregue pelo painel.
7. Arquivos têm verificação básica de formato e tamanho e ficam em armazenamento privado. Não há varredura antimalware nem exclusão automática por prazo. Verifique arquivos recebidos antes de abri-los e defina uma rotina de retenção para comprovantes e manuscritos.

## Da dissertação ao artigo

[Abra Artigo em DEV](https://formatation-dev.attentivecaramel8.chatgpt.site/#artigo). Use o exemplo fictício para explorar o fluxo. Para trabalhar sem rede, use **Baixar revisor offline**, guarde o HTML e abra-o em um navegador recente. Entre em **Artigo**. A sessão de revisão e o projeto do artigo são separados.

1. Importe DOCX, PDF com texto selecionável, TXT ou Markdown em UTF-8 ou cole o texto. O limite do arquivo é 50 MB. O motor admite até 650 páginas em PDF, 1,2 milhão de caracteres extraídos e 25 mil frases candidatas. Confira símbolos, colunas e quebras de linha no original. Documentos digitalizados requerem OCR prévio. Confira a disposição dos elementos. Parágrafos com construções matemáticas ou objetos não reconhecidos podem ser omitidos. Confira os avisos de importação.
2. Escolha o idioma da fonte (português ou inglês), a área, o tema e a extensão aproximada. Selecione artigo original ou revisão. O motor agrupa frases contíguas da fonte, mantém a ordem dentro de cada seção e descarta inícios dependentes sem antecedente. O recorte orienta a seleção de passagens. A montagem automática usa a redação da fonte, sem completar análises ou inventar transições. Na ausência de resumo, seleciona frases completas dos trechos escolhidos. As operações editoriais posteriores são explícitas. As seções sem material ficam em branco. O idioma da fonte orienta as regras e os títulos das seções.
3. Em **Origem**, confira as passagens usadas por página ou linha do texto extraído. Use **Conferir transição entre seções** para comparar o fim e o início de seções próximas. Procure outros trechos e inclua-os na seção atual. Em **Revisão**, inspecione cada sugestão. **Conferência** indica lacunas, possíveis alterações de dados e chamadas sem referência correspondente. O painel compara as medidas do resumo e das conclusões com as dos métodos, resultados e discussão. Diferenças de notação também podem gerar alertas. Há avisos sobre referências ambíguas e algumas variantes de inglês. A associação por número ou autor e ano é aproximada. Confira cada citação, eventuais homônimos, referências multilinha e a atribuição de ideias.
4. Em **Reescrita e tradução**, a revisão por regras funciona sem modelos externos. A reescrita por IA e a tradução de uma seção usam somente os recursos locais LanguageModel ou Translator do navegador, quando já disponíveis para o idioma. O aplicativo não solicita download de modelos. A proposta passa por verificações de padrões, incluindo números, unidades, siglas e negações. Leia o original e a proposta antes de aceitar a reescrita ou baixar a tradução em TXT. As verificações não provam equivalência de sentido.
5. Exporte um novo DOCX editável ou TXT e, separadamente, o mapa de fontes. Para retomar, use **Salvar projeto** e **Abrir projeto**. O projeto inclui o texto extraído, os elementos importados, as posições, os recortes e a edição em JSON sem criptografia. Mantenha-o em local protegido. As alterações não são salvas automaticamente.

### Equações e revisão após a montagem

- Em **Usar exemplo fictício**, clique em **Elaborar artigo**. Abra **Programa experimental** para ver a expressão de diferença relativa, com as variáveis definidas no original. O editor exibe a notação e a prévia. **Ler artigo inteiro** mostra a composição.
- Em **Inserir ou editar equação**, escolha uma expressão do arquivo ou digite LaTeX. Selecione a expressão da seção para substituí-la. Para inserir outra, escolha o fim da seção, o parágrafo ou o cursor. Use `\tag{1}` somente se o número constar na fonte. No texto, use `\(…\)` ou `$…$` em linha e `\[…\]` ou `$$…$$` para destacar a fórmula.
- O motor interpreta um subconjunto de LaTeX e de OMML, incluindo frações, raízes, índices, potências, símbolos gregos e matrizes simples. A prévia usa MathML nativo e o DOCX grava equações do Word editáveis. Comandos não reconhecidos no rascunho ficam em texto com aviso. Para fórmulas digitalizadas ou impressas no PDF, use **Organizar elementos**, **Recortar do PDF original** e o tipo **Equação**. Esse recorte é uma imagem. O mapa de fontes indica a localização das fórmulas com correspondência literal. Compare sinais, símbolos, numeração e unidades com o original.
- **Revisão com IA** avalia as sete seções. Abra uma delas para ler o roteiro, inspecionar o trecho identificado ou procurar evidências na fonte. Em artigos de revisão, os critérios do método cobrem busca, seleção e síntese. As regras verificam indícios em português e inglês. O número de itens localizados não avalia o mérito científico. **Baixar revisão (.txt)** gera um parecer separado.
- Um classificador de regressão logística treinado no dispositivo com 40 pares ilustrativos sugere unir parágrafos adjacentes que tratam da mesma ideia. A união mantém as frases e a ordem. O motor trata parágrafos de uma frase com menos de 35 palavras como candidatos à conferência. As decisões dependem do contexto. Nenhum manuscrito é usado para treinar o modelo.
- Os ajustes por regras e a análise de coesão funcionam sem internet. **Revisar redação das seções com IA** é uma etapa opcional para navegadores com modelo de linguagem local pronto no idioma da fonte. Processa cada seção em separado, até 12 mil caracteres. A proposta é descartada se as verificações de expressões, termos, números ou citações detectarem divergências. Revise o sentido antes de aplicar. É possível descartar a sugestão ou desfazer a alteração.

### Figuras e tabelas

Em **Usar exemplo fictício**, abra o Word de demonstração e compare-o com o resultado em **Resultados** e **Ler artigo inteiro**.

- No DOCX, o leitor extrai imagens PNG e JPEG incorporadas e tabelas de texto compatíveis. O Word exportado contém as imagens originais e tabelas editáveis. Mantenha a numeração da fonte. Uma chamada com legenda única coloca o elemento após o parágrafo citado. **Organizar elementos** permite incluir, reposicionar, retirar ou voltar à posição da chamada. Elementos sem associação segura requerem conferência. Tabelas Markdown simples com barras verticais também são reconhecidas.
- No PDF, escolha uma seção do corpo e use **Organizar elementos** e **Recortar do PDF original**. Se disponível, escolha a legenda para localizar a página. Selecione a área com a legenda e as notas de origem. Confira o recorte antes de inserir. O DOCX recebe uma imagem da região escolhida. Para novos recortes em um projeto reaberto, selecione o PDF correspondente. O texto extraído precisa coincidir com o do projeto.
- Confira gráficos nativos, grupos de objetos, imagens externas, imagens com cortes ou rotação, caixas de texto, equações, tabelas aninhadas e disposição em múltiplas colunas. O leitor não reconstrói elementos ausentes. O TXT contém somente a prosa e os metadados. O mapa informa posição, legenda e página ou linha de cada elemento inserido. Projetos antigos conservam a redação salva. Para refazer a montagem, importe o documento original.

O revisor não consulta a internet para elaborar o artigo. O leitor PDF.js e sua licença Apache 2.0 estão incorporados ao HTML. O protótipo é independente da produção. Para avaliar a qualidade antes de promovê-lo, utilize uma amostra autorizada e avalie preservação de resultados, correção técnica, referências, fluidez e tempo de edição por idioma e área. Não foi estabelecida equivalência com serviços comerciais.

## Construção e testes

Use Node.js 24 na raiz do repositório. A etapa de construção de DEV utiliza a versão de PDF.js indicada em `site/package.json`. Os testes rodam sem rede depois da instalação.

```sh
npm install --prefix site --ignore-scripts --omit=optional
node site/build.mjs
node site/tests/run.cjs
node site/tests/flow.mjs
node site/tests/article.cjs
```

Os testes do fluxo usam SQLite em memória e um armazenamento de arquivos fictício. Não inserem dados em produção. O comando de construção recria somente `site/out/`. Essa pasta contém arquivos de teste e saídas distintas. Nunca publique a pasta inteira.

- Para DEV, use somente o conteúdo de `site/out/dev/` em um site estático. O revisor funciona no navegador. Use **Baixar revisor offline** para abrir o HTML sem rede. Em **Sessão**, exporte e reabra a cópia JSON se quiser preservar decisões. O JSON contém texto simples sem criptografia. Use somente dados fictícios.
- Para PROD, use `site/out/worker/index.js` como `dist/server/index.js`, com as migrações de `site/drizzle/` na raiz da fonte de implantação. Preserve o identificador de produção, os vínculos `DB` (D1) e `BUCKET` (R2) e o segredo de ambiente `ADMIN_EMAIL`. As rotas confiam exclusivamente na identidade autenticada injetada pelo serviço de hospedagem. Não exponha este Worker por outro endereço sem um provedor de autenticação equivalente que proteja esses cabeçalhos.
- `site/out/prod/index.html` serve apenas para inspeção visual do catálogo. A aplicação completa de produção precisa do Worker. Os ambientes têm publicações independentes. Um push para o GitHub não publica nem promove o protótipo.

O motor experimental avalia padrões limitados de ortografia, estrutura, terminologia, contexto e coesão em português. A memória propõe preferências após duas fontes distintas e pelo menos 80% de aceitação. A incorporação exige decisão humana. A aba Revisão aceita texto colado ou TXT. A aba Artigo também aceita DOCX, PDF com texto e Markdown. O DOCX exportado é um novo arquivo.
