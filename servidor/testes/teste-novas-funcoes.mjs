import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const ler = p => readFileSync(new URL(p,import.meta.url),'utf8').replace(/^import .*;\r?$/gm,'').replace(/export (async function|function)/g,'$1').replace('export default router;','');
let vinculado=2, historico=true, sensor={id_sensor:2,nome_sensor:null,tipo_sensor:'ADXL345',situacao:1,excluido:0};
let pref=true, destino=null, configurado=true, agora=1000000;
const envios=[];const comandos=[];
const db={execute:async(sql,args)=>{
  comandos.push(sql);
  if(sql.startsWith('UPDATE sensor SET nome_sensor')) { if(sensor.excluido) return [{affectedRows:0}];sensor.nome_sensor=args[0]??sensor.nome_sensor; sensor.situacao=args[2]??sensor.situacao;return [{affectedRows:1}]; }
  if(sql.startsWith('DELETE FROM sensor')) {if(historico||sensor.excluido) return [{affectedRows:0}];sensor.excluido=1;return [{affectedRows:1}];}
  if(sql.startsWith('UPDATE sensor SET excluido')) {if(sensor.excluido) return [{affectedRows:0}];sensor.excluido=1;sensor.situacao=0;return [{affectedRows:1}];}
  if(sql.startsWith('SELECT n.email_destino AS email')) return [[{email:destino,ativo:pref?1:0}]];
  if(sql.startsWith('INSERT INTO notificacao_email')) {pref=args[1];destino=args[2];return [{affectedRows:1}];}
  if(sql.startsWith('SELECT nome_sensor')) return [[sensor]];
  if(sql.startsWith('SELECT DISTINCT email_destino AS email')) return [pref&&destino?[{email:destino}]:[]];
  if(sql.startsWith('SELECT id_sensor FROM sensor')) return [sensor.situacao && !sensor.excluido?[{id_sensor:2}]:[]];
  if(sql.startsWith('INSERT INTO leituras')) return [{insertId:1}];
  if(sql.startsWith('SELECT * FROM leituras')) return [[{id:1,valor_vibracao:valorBanco}]];
  if(sql.startsWith('INSERT INTO alerta')) return [{insertId:1}];
  throw Error(sql);
}};
let valorBanco=0.5;
db.getConnection=async()=>({execute:db.execute,beginTransaction:async()=>{},commit:async()=>{},rollback:async()=>{},release(){}});
const handlers=new Map();const ctx=vm.createContext({db,console,Date:{now:()=>agora},emailConfigurado:()=>configurado,enviarEmail:async(...args)=>envios.push(args),express:{Router:()=>Object.fromEntries(['get','post','put','patch','delete'].map(m=>[m,(p,...f)=>handlers.set(m+' '+p,f.at(-1))]))},exigirAutenticacao(){},registrarRecuperacao(){},obterConfiguracao:()=>({id_sensor_fk:vinculado,atencao:.8,critico:1.5}),desvincularSensor:async()=>{vinculado=null},limparLeituraAtual(){}});
vm.runInContext(ler('../servicos/notificacoes.js'),ctx);
vm.runInContext(ler('../servicos/leituras.js'),ctx);
vm.runInContext(ler('../rotas/rotas.js'),ctx);
async function chamar(rota,body={},id='2') {let status=200,data;const res={status(n){status=n;return this},json(v){data=v;return this}};await handlers.get(rota)({params:{id},body,usuario:{id_usuario:1}},res);return {status,data};}
assert.equal((await chamar('put /sensores/:id',{nome_sensor:' '})).status,400);
assert.equal((await chamar('put /sensores/:id',{nome_sensor:'Motor 2',situacao:false})).status,200);
assert.equal(sensor.nome_sensor,'Motor 2');assert.equal(sensor.situacao,false);assert.equal(vinculado,null);
assert.equal((await chamar('put /sensores/:id',{situacao:true})).status,200);assert.equal(sensor.situacao,true);
assert.equal((await chamar('get /configuracao/notificacoes')).data.data.ativo,false);
assert.equal((await chamar('get /configuracao/notificacoes')).data.data.email,'');
await ctx.avisarFalhaCritica(2,1.8,1.5);assert.equal(envios.length,0);agora+=300000;
assert.equal((await chamar('put /configuracao/notificacoes',{ativo:true})).status,400);
assert.equal((await chamar('put /configuracao/notificacoes',{ativo:true,email:'a@b.com, c@d.com'})).status,400);
assert.equal((await chamar('put /configuracao/notificacoes',{ativo:true,email:42})).status,400);
configurado=false;assert.equal((await chamar('put /configuracao/notificacoes',{ativo:true,email:'avisos@example.com'})).status,400);
assert.equal((await chamar('put /configuracao/notificacoes',{ativo:false,email:'avisos@example.com'})).status,200);
configurado=true;assert.equal((await chamar('put /configuracao/notificacoes',{ativo:true,email:'  avisos@example.com  '})).status,200);
assert.equal((await chamar('get /configuracao/notificacoes')).data.data.email,'avisos@example.com');
await ctx.salvarLeitura({id_sensor_fk:2,valor_vibracao:.5});assert.equal(envios.length,0);
valorBanco=.9;await ctx.salvarLeitura({id_sensor_fk:2,valor_vibracao:.9});assert.equal(envios.length,0);
valorBanco=1.5;await ctx.salvarLeitura({id_sensor_fk:2,valor_vibracao:1.5});await new Promise(r=>setImmediate(r));assert.equal(envios.length,1);assert.equal(envios[0][0],'avisos@example.com');assert.match(envios[0][2],/Motor 2/);
await ctx.avisarFalhaCritica(2,1.8,1.5);assert.equal(envios.length,1);
agora+=300000;await ctx.avisarFalhaCritica(2,1.8,1.5);assert.equal(envios.length,2);
await chamar('put /configuracao/notificacoes',{ativo:false,email:''});assert.equal((await chamar('get /configuracao/notificacoes')).data.data.email,'');agora+=300000;await ctx.avisarFalhaCritica(2,1.8,1.5);assert.equal(envios.length,2);
assert.equal((await chamar('delete /sensores/:id')).data.historicoPreservado,true);assert.equal(sensor.excluido,1);assert.equal(sensor.situacao,0);
assert.equal((await chamar('delete /sensores/:id')).status,404);
sensor.excluido=0;historico=false;assert.equal((await chamar('delete /sensores/:id')).data.historicoPreservado,false);
console.log('Edição, situação, exclusão com e sem histórico, preferências, alerta crítico e intervalo de e-mail: aprovados (simulação).');
function elemento(){return {value:'',children:[],events:{},disabled:false,hidden:false,textContent:'',addEventListener(n,f){this.events[n]=f},append(...x){this.children.push(...x)},appendChild(x){this.append(x)},replaceChildren(...x){this.children=x;this.value=x[0]?.value||''},add(x){this.append(x)},focus(){},setAttribute(){}}}
const ids=new Map();const $=id=>{if(!ids.has(id))ids.set(id,elemento());return ids.get(id)};
let iniciar;let lista=[{id_sensor:2,nome_sensor:null,tipo_sensor:'ADXL345',situacao:1,id_planta_fk:1}];let atualizacao;let notificacao;let atualizar;
const servico={listar:async()=>({data:lista}),atualizar:async(id,dados)=>{atualizacao={id,dados};lista[0]={...lista[0],...dados}},excluir:async()=>{lista=[]}};
const api={get:async rota=>({data:rota==='/plantas'?[{id_planta:1,areaOpera:'Planta 1'}]:rota==='/configuracao'?{atencao:.8,critico:1.5}:{email:'',ativo:false,configurado:true}}),put:async(rota,dados)=>{notificacao={rota,dados}}};
const document={getElementById:$,querySelectorAll:()=>[],createElement:elemento,addEventListener(n,f){iniciar=f}};
const window={PulseMineAPI:api,PulseMineSensoresService:servico,confirm:()=>true,setInterval(f){atualizar=f}};
function Option(text,value){this.text=text;this.value=value}
vm.runInNewContext(ler('../../front/src/pages/configuracoes/configuracoes.js'),{document,window,Option,console});
iniciar();await new Promise(r=>setImmediate(r));
let item=$('listaSensores').children[0];item.children[1].children[0].onclick();let form=item.children[0];
await atualizar();assert.equal(item.children[0],form);
form.children[0].children[0].children[0].value='Motor principal';form.children[0].children[1].children[0].value='false';
await form.events.submit({preventDefault(){}});assert.equal(atualizacao.dados.nome_sensor,'Motor principal');assert.equal(atualizacao.dados.situacao,false);
item=$('listaSensores').children[0];assert.equal(item.children[0].children[0].textContent,'Motor principal');item.children[1].children[0].onclick();form=item.children[0];await form.children[2].children[1].onclick();assert.equal($('listaSensores').children.length,0);
assert.equal($('emailNotificacoes').value,'');assert.equal($('avisosCriticos').value,'false');$('avisosCriticos').value='true';await $('formNotificacoes').events.submit({preventDefault(){}});assert.equal(notificacao,undefined);$('emailNotificacoes').value='avisos@example.com';await $('formNotificacoes').events.submit({preventDefault(){}});assert.equal(notificacao.rota,'/configuracao/notificacoes');assert.equal(notificacao.dados.ativo,true);assert.equal(notificacao.dados.email,'avisos@example.com');
console.log('Interface simulada: editar, salvar, atualizar lista, excluir e ativar e-mails passaram.');
