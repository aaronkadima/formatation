// Valores em centavos, conforme src/lib/catalog.ts e src/config.ts.
// Quando não há preço fechado aprovado, a equipe precisa oferecer as duas opções antes do Pix.
const rates={
 A1:[['Essencial','lauda',900,15000],['Completo','lauda',1400,15000]],
 A2:[['Artigo','artigo',32000]],A3:[['Referências','referência',250]],
 A4:[['Tabelas e figuras','item',6000]],A5:[['Word','modelo',45000],['LaTeX','modelo',90000]],
 B1:[['Tradução para inglês','palavra',38]],B2:[['Português','lauda',1800],['Inglês','palavra',22]],
 B3:[['Carta ao editor','carta',28000],['Resposta aos pareceristas','resposta',65000]],
 B4:[['Submissão','artigo',69000]],C1:[['Slides','slide',4500]],
 C2:[['Pôster','pôster',65000]],C3:[['Figura técnica','figura',12000]],C4:[['Resumo gráfico','resumo',79000]]
};
const money=cents=>Number.isSafeInteger(cents)?(cents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}):'Sob consulta';
function simulate(id,variant,quantity){
  if(!Object.hasOwn(rates,id)||!Number.isInteger(variant)||!rates[id][variant]||
    !Number.isSafeInteger(quantity)||quantity<1||quantity>9999999)return null;
  const [plan,unit,rate,min=0]=rates[id][variant];
  const units=unit==='lauda'?Math.ceil(quantity/2100):quantity;
  const production=Math.max(units*rate,min);
  if(production>99999999)return null;
  return {plan,unit,rate,min,units,production,reference:['C3','C1'].includes(id)||id==='B3'&&variant===1};
}
const stages={triagem:'Em análise',recusado:'Serviço recusado',proposta:'Escolha o orçamento',cancelado:'Pedido cancelado',pagamento:'Aguardando Pix',comprovante:'Comprovante em análise',corrigir:'Reenviar comprovante',liberado:'Envio liberado',recebido:'Trabalho recebido',elaboracao:'Em elaboração',conferencia:'Em conferência',entregue:'Entregue'};
