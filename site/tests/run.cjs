const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const stub=()=>({addEventListener:()=>{},querySelector:s=>s.startsWith('.')?null:{}});
const examples=read('tests/engine.js');
const dir=path.join(__dirname,'../out/checks');
fs.mkdirSync(dir,{recursive:true});
process.chdir(dir);
function run(file,cases,hash=''){
  const script=read('out/dev/'+file).split('<script>')[1].split('</script>')[0];
  const context=vm.createContext({prefix:file+"-",document:stub(),window:{...stub(),scrollTo:()=>{}},TextEncoder,Blob,console,fs,assert,URLSearchParams,location:{hash},setTimeout:()=>0,clearTimeout:()=>{}});
  vm.runInContext(script+'\n'+cases,context,{timeout:6000});
}
for(const file of ['index.html','revisor-offline.html']){
  console.log(file);
  run(file,examples);
}
run('index.html',`assert.equal(view,'queue');assert.equal(selected().title,'Artigo · Revisão de texto');assert.equal(selected().status,0);assert.equal(data.orders.length,4);assert.equal(selected().area,0);assert.equal(selected().deadline,'2030-01-15');assert(!JSON.stringify(data).includes('PRIVATE'))`,'#pedido=B2&tipo=3&area=0&prazo=2030-01-15&extra=PRIVATE');
for(const invalid of ['#pedido=constructor&area=0&tipo=0','#pedido=B2&area=NaN&tipo=2','#pedido=A1&area=0&tipo=0&prazo=%3Cimg%3E','#pedido=A2&area=0&tipo=9']) run('index.html','assert.equal(data.orders.length,3)',invalid);
for(const env of ['prod','dev/catalogo']){
  const source=read('out/'+env+'/index.html');
  const script=source.split('<script>')[1].split('</script>')[0];
  const nodes={};
  function element(id){
    if(!nodes[id])nodes[id]={selectedOptions:[{dataset:{price:'R$ 18',deadline:'3 a 5 dias'},textContent:'Revisão de texto'}],selectedIndex:0,value:'',addEventListener:()=>{},focus:()=>{},reportValidity:()=>true,removeAttribute:()=>{}};
    return nodes[id];
  }
  const document={getElementById:element,querySelector:element,querySelectorAll:()=>[]};
  const ctx=vm.createContext({document,URLSearchParams});
  vm.runInContext(script,ctx);
  Object.assign(element('servico'),{value:'B2'});Object.assign(element('tipo'),{value:'Artigo',selectedIndex:3});
  element('area').value='Engenharia Civil';element('idioma').value='Português';element('quantidade').value='4201';element('norma').value='ABNT';
  element('pedido').onsubmit({preventDefault(){}});
  const url=element('next').href;
  assert(element('draft').textContent.includes('54,00'));
  if(env==='prod')assert.equal(url,'/painel?proposta=1');
  else assert.equal(url,'../#pedido=B2&tipo=3&area=0&prazo=&variante=0&quantidade=4201');
  assert.equal(element('review').hidden,false);
  assert.equal((source.match(/<article class="service"/g)||[]).length,13);
}
console.log('Catálogos, rascunho, isolamento e triagem OK.');
