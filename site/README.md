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

1. Importe DOCX, PDF com texto selecionável, TXT ou Markdown em UTF-8 ou cole o texto. O limite do arquivo é 50 MB. O motor admite até 650 páginas em PDF, 1,2 milhão de caracteres extraídos e 25 mil frases candidatas. Confira símbolos, colunas e quebras de linha no original. Documentos digitalizados requerem OCR prévio. Figuras, tabelas e fórmulas precisam de revisão e inserção manual.
2. Escolha o idioma da fonte (português ou inglês), a área, o tema e a extensão aproximada. Selecione artigo original ou revisão. O motor local classifica os capítulos e as frases, prioriza os trechos relacionados ao recorte, reduz repetições e adapta algumas formulações da dissertação. As seções sem material ficam em branco. O idioma da fonte orienta as regras e os títulos das seções.
3. Em **Origem**, confira as passagens usadas por página ou linha do texto extraído. Procure outros trechos e inclua-os na seção atual. Em **Revisão**, inspecione cada sugestão. **Conferência** indica lacunas, possíveis alterações de dados e chamadas sem referência correspondente. O painel compara as medidas do resumo e das conclusões com as dos métodos, resultados e discussão. Diferenças de notação também podem gerar alertas. Há avisos sobre referências ambíguas e algumas variantes de inglês. A associação por número ou autor e ano é aproximada. Confira cada citação, eventuais homônimos, referências multilinha e a atribuição de ideias.
4. Em **Reescrita e tradução**, a revisão por regras funciona sem modelos externos. A reescrita por IA e a tradução de uma seção usam somente os recursos locais LanguageModel ou Translator do navegador, quando já disponíveis para o idioma. O aplicativo não solicita download de modelos. A proposta passa por verificações de padrões, incluindo números, unidades, siglas e negações. Leia o original e a proposta antes de aceitar a reescrita ou baixar a tradução em TXT. As verificações não provam equivalência de sentido.
5. Exporte um novo DOCX editável ou TXT e, separadamente, o mapa de fontes. Para retomar, use **Salvar projeto** e **Abrir projeto**. O projeto inclui a fonte e o texto editado em JSON sem criptografia. Mantenha-o em local protegido. As alterações não são salvas automaticamente.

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
