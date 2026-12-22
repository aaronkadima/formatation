'use strict';
const $ = id => document.getElementById(id);
const nodes = query => [...document.querySelectorAll(query)];
const quote = $('quote'), form = $('pedido'), service = $('servico');
const val = id => $(id).value.trim();
const selected = () => service.selectedOptions[0];
const today = () => {
  const d = new Date();
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
};

for (const button of nodes('[data-final]')) {
  button.onclick = () => {
    document.querySelector('.example').classList.toggle('final', button.dataset.final === 'true');
    for(const b of nodes('[data-final]')) b.setAttribute('aria-pressed',String(b === button));
  };
}
const filters=nodes('[data-category]');
for (const button of filters) {
  button.onclick = () => {
    const key=button.dataset.category;
    for(const b of filters) b.setAttribute('aria-pressed',String(b === button));
    for(const row of nodes('[data-group]')) row.hidden = key !== '*' && key !== row.dataset.group;
  };
}
function showInfo(){
  const id=service.value, variant=$('plano').selectedIndex;
  const [plan,unit,rate,min=0]=rates[id][variant];
  const result=simulate(id,variant,Number(val('quantidade')));
  const inputUnit=unit==='lauda'?'Caracteres com espaços':'Quantidade de '+({resposta:'respostas',modelo:'modelos',referência:'referências',artigo:'artigos',palavra:'palavras',figura:'figuras',slide:'slides',resumo:'resumos',carta:'cartas',pôster:'pôsteres',item:'itens'}[unit]);
  $('unitlabel').textContent=inputUnit;
  $('prodval').textContent=result?money(result.production):'A calcular';
  $('quantidade').setCustomValidity(!result&&val('quantidade')?'Revise a quantidade informada. Para volumes maiores, solicite por partes.':'');
  $('info').textContent=(result?result.units+' × ':'')+money(rate)+' por '+unit+
    (unit==='lauda'?'. A cada 2.100 caracteres ou fração, conta-se uma lauda.':'.')+
    (min?' Mínimo de '+money(min)+'.':'')+
    (result?.reference?' Estimativa pela tarifa inicial do catálogo.':'')+' O administrador informa o preço fixo antes do pagamento.';
  if(id==='B1'||id==='B2')$('idioma').value=id==='B1'?'Português':plan;
  $('idioma').disabled=['B1','B2'].includes(id);
}
function chooseService(){
  $('plano').replaceChildren(...rates[service.value].map(([label],i)=>new Option(label,String(i))));
  $('quantidade').value='';
  showInfo();
}
$('quantidade').oninput=showInfo;
$('plano').onchange=()=>{$('quantidade').value='';showInfo()};

function edit(){
  $('review').hidden=true;
  form.hidden=false;
  $('qt').textContent='Simular valores';
  $('copied').textContent='';
  $('next').removeAttribute('href');$('next').onclick=null;
  $('draft').textContent='';
  $('prazo').min=today();
  showInfo();
  quote.scrollTop=0;
  service.focus({preventScroll:true});
}
for (const button of nodes('[data-quote]')) {
  button.onclick = () => {
    if(button.dataset.quote) service.value=button.dataset.quote;
    chooseService();
    quote.showModal();
    edit();
  };
}
service.onchange=chooseService;
$('edit').onclick=edit;
document.querySelector('.close').onclick=()=>quote.close();
quote.addEventListener('close',()=>{
  $('draft').textContent='';
  $('next').removeAttribute('href');$('next').onclick=null;
});
form.onsubmit = e => {
  e.preventDefault();
  $('prazo').min=today();
  if(!form.reportValidity())return;
  const data={service:service.value,variant:$('plano').selectedIndex,quantity:Number(val('quantidade')),kind:val('tipo'),area:val('area'),language:val('idioma'),norm:val('norma'),deadline:val('prazo')};
  const calc=simulate(data.service,data.variant,data.quantity);
  if(!calc)return;
  const request=[
    selected().textContent+' · '+calc.plan,
    data.kind+' · '+data.area+' · '+data.language,
    'Norma — '+data.norm,
    $('unitlabel').textContent+' — '+data.quantity,
    data.deadline && 'Data desejada — '+data.deadline.split('-').reverse().join('/'),
    'Por produção — '+money(calc.production),
    'Preço fixo — será informado pela equipe antes do pagamento.'
  ].filter(Boolean).join('\n');
  $('draft').textContent=request;
  {{destination}}
  form.hidden=true;
  $('review').hidden=false;
  $('qt').textContent='Confira o pedido';
  quote.scrollTop=0;
  $('edit').focus({preventScroll:true});
};
$('copy').onclick=async()=>{
  try{
    await navigator.clipboard.writeText($('draft').textContent);
    $('copied').textContent='Texto copiado.';
  }catch{
    const range=document.createRange(),sel=window.getSelection();
    range.selectNodeContents($('draft'));sel.removeAllRanges();sel.addRange(range);
    $('copied').textContent='Texto selecionado. Use a opção de copiar do navegador.';
  }
};
