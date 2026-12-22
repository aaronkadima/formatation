// Teste local isolado, sem R2 ou D1 de produção.
import worker from '../out/worker/index.js';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {Script} from 'node:vm';
const db=new DatabaseSync(':memory:');
db.exec(readFileSync(new URL('../drizzle/0000_servicos.sql',import.meta.url),'utf8'));
const bucket=new Map(),origin='https://formatation.example';
const env={ADMIN_EMAIL:'gestor@example.test',DB:{
 prepare(sql){return {bind(...values){const stmt=db.prepare(sql);return {
   first:async()=>stmt.get(...values)||null,all:async()=>({results:stmt.all(...values)}),
   run:async()=>({meta:stmt.run(...values)})
 }}}}
},BUCKET:{put:async(k,b)=>bucket.set(k,b),get:async k=>bucket.has(k)?{body:bucket.get(k)}:null,delete:async k=>bucket.delete(k)}};
const a='gestor',c='cliente',x='outro';
let count=0;
async function call(user,path,body,expect=200,rev=1,ext='',base=origin){
 const headers={'x-formatation':'1','Origin':base,'x-versao':String(rev)};
 if(user){headers['oai-authenticated-user-id']='test-'+user;headers['oai-authenticated-user-email']=user+'@example.test'}
 const init={headers};
 if(body!==undefined){init.method='POST';headers['content-type']=ext?'application/octet-stream':'application/json';headers['x-formato']=ext;init.body=ext?body:JSON.stringify(body)}
 const res=await worker.fetch(new Request(origin+path,init),env);
 const txt=await res.text();
 assert.equal(res.status,expect,path+' '+txt.slice(0,95));count++;
 return res.headers.get('content-type').includes('application/json')?JSON.parse(txt):txt;
}
const get=(u,path,expected)=>call(u,path,undefined,expected);
const config={recipient:'Conta de demonstração',key:'pix@example.test'};
const base={service:'B2',variant:0,quantity:4201,kind:'Artigo',area:'Engenharia Civil',language:'Português',norm:'ABNT',deadline:'',price:1,code:'nao-usar',amount:1};
const proof='%PDF-1.4\nprova ficticia\n%%EOF',offer={fixed:4200,due:'2099-12-31'};
const confirm={transaction:'E1234567890TESTE',paid:5400,confirm:true};
const home=await get(null,'/');
assert(!home.includes('FMT-0084'));assert(!home.includes('gestor@example.test'));
assert((await get(null,'/painel?proposta=1')).includes('return_to=%2Fpainel%3Fproposta%3D1'));
for(const page of [home,await get(c,'/painel'),await get(a,'/admin')])new Script(page.split('<script>')[1].split('</script>')[0]);
assert((await get(x,'/admin')).includes('Acesso restrito'));
await get(null,'/api/pedidos',401);await get(x,'/api/pedidos?modo=admin',403);
await get(null,'/revisor-offline.html',404);
await call(x,'/api/config',config,403);await call(a,'/api/config',config,403,1,'','https://invalid.example');
await call(c,'/api/novo',{...base,quantity:0},400);
await call(c,'/api/novo',{...base,service:'constructor'},400);
await call(a,'/api/novo',base,403);
const start=async (input=base)=>'/api/'+(await call(c,'/api/novo',input,201)).id+'/';
const p=await start();
const patient=async ()=> (await get(c,'/api/pedidos')).orders.find(o=>p.includes(o.id));
assert.equal((await patient()).request.estimate.production,5400);
assert.equal((await patient()).code,null);
assert.equal((await get(x,'/api/pedidos')).orders.length,0);
await call(a,p+'propor',offer,409);
await call(a,'/api/config',config);
await call(c,p+'propor',offer,403);
await call(c,p+'trabalho','texto',409,1,'txt');
await call(c,p+'pix',proof,409,1,'pdf');
await call(a,p+'propor',offer);
await call(c,p+'escolher',{mode:'producao',amount:1},200,2);
assert.equal((await patient()).amount,5400);assert.equal((await patient()).pix.chave,config.key);
await call(c,p+'trabalho','texto',409,3,'txt');
await call(c,p+'pix','texto',400,3,'pdf');
await call(c,p+'pix',proof,200,3,'pdf');
assert.equal(bucket.size,1);
assert.equal((await get(a,'/api/pedidos?modo=admin')).waiting,1);
await get(x,p+'pix',404);assert.equal(await get(a,p+'pix'),proof);
await call(c,p+'aprovar',confirm,403,4);
await call(a,p+'aprovar',{...confirm,paid:1},400,4);
await call(a,p+'aprovar',{...confirm,confirm:false},400,4);
await call(c,p+'trabalho','texto',409,4,'txt');
assert.equal((await patient()).code,null);
await call(a,p+'rejeitar',{reason:'Valor ilegível'},200,4);
await call(c,p+'trabalho','texto',409,5,'txt');
await call(c,p+'pix',proof,200,5,'pdf');
assert.equal(bucket.size,1);
await call(a,p+'aprovar',confirm,409,4);
await call(a,p+'aprovar',confirm,200,6);
const code=(await patient()).code;
assert.match(code,/^FMT-[0-9A-F]{16}$/);
assert.equal((await get(c,'/api/pedidos?codigo='+code)).orders.length,1);
assert.equal((await get(x,'/api/pedidos?codigo='+code)).orders.length,0);
await call(x,p+'trabalho','texto',404,7,'txt');
await call(c,p+'trabalho','texto',200,7,'txt');
await call(c,p+'trabalho','texto',409,8,'txt');
assert.equal(await get(a,p+'trabalho'),'texto');
await call(a,p+'entrega','final',409,8,'txt');
await call(a,p+'iniciar',{},200,8);
await call(a,p+'conferir',{},200,9);
await call(a,p+'entrega','final',200,10,'txt');
await get(x,p+'entrega',404);assert.equal(await get(c,p+'entrega'),'final');
assert.equal((await patient()).stage,'entregue');
const p2=await start({...base,service:'A1',quantity:1000});
await call(a,p2+'propor',offer);
await call(c,p2+'escolher',{mode:'fixo'},200,2);
let second=(await get(c,'/api/pedidos')).orders.find(o=>p2.includes(o.id));
assert.equal(second.amount,4200);assert.equal(second.request.estimate.production,15000);
await call(c,p2+'pix',proof,200,3,'pdf');
await call(a,p2+'aprovar',{...confirm,paid:4200},409,4);
const p3=await start();
await call(a,p3+'recusar',{reason:'Sem disponibilidade'});
await call(c,p3+'pix',proof,409,2,'pdf');
console.log(count+' requisições locais verificadas. Preços, Pix, isolamento, código, entrega e recusa OK.');
