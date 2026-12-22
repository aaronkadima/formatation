// Recebe apenas seleções permitidas do catálogo de teste. Nunca importa o texto livre do visitante.
function receiveExample(hash){
  const q=new URLSearchParams(hash.slice(1));
  const services={{serviceMap}}, kinds={{docTypes}};
  const key=q.get('pedido'), index=q.get('tipo'), area=q.get('area');
  const deadline=q.get('prazo')||'';
  if(!Object.hasOwn(services,key) || !/^\d$/.test(index) || !kinds[index] ||
      !/^\d$/.test(area) || !subjects[area] ||
      !/^(\d{4}-\d{2}-\d{2})?$/.test(deadline)) return;
  const example=[
    'A resistencia ao cizalhamento foi analisada em seis lajes.',
    'O estudo transversal estimou a prevalencia de sintomas.',
    'Os resutados da pesquisa descrevem a população estudada.',
    'O algoritimo foi avaliado em três conjuntos de dados.',
    'Os resutados mostram que a a estratégia foi eficaz.'
  ][area];
  const received=newOrder(++data.serial,kinds[index]+' · '+services[key],+area,2,example,0,[],deadline);
  const est=simulate(key,Number(q.get('variante')||0),Number(q.get('quantidade')||example.length));
  if(!est)return;
  received.production=est.production;
  data.orders.unshift(received);
  view='queue';
  active=received.id;
  notice('Pedido de teste '+code(received)+' recebido. Selecione Fazer triagem.');
}
if (typeof location!=='undefined' && location.hash) receiveExample(location.hash);
