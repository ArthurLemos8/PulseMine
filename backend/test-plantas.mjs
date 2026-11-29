// Testa os handlers reais sem instalar bibliotecas ou conectar ao MySQL.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const handlers = new Map();
const router = Object.fromEntries(['get','post','put','patch','delete'].map(m => [m,(p,...f)=>handlers.set(m+' '+p,f.at(-1))]));
let vinculada = true, apagada = false;
const db = {execute: async (sql, args) => {
 if(sql.startsWith('SELECT id_planta,areaOpera')) return [[{id_planta:1,areaOpera:'Planta 1'}]];
 if(sql.startsWith('INSERT INTO plantamineracao')) { assert.equal(args[0],'Planta 2'); assert.equal(args[3],'MG'); return [{insertId:2}]; }
 if(sql.startsWith('UPDATE plantamineracao')) return [{affectedRows:1}];
 if(sql.startsWith('SELECT id_planta FROM')) return [[{id_planta:2}]];
 if(sql.startsWith('SELECT id_sensor FROM')) return [vinculada?[{id_sensor:1}]:[]];
 if(sql.startsWith('SELECT id_equipamento FROM')) return [[]];
 if(sql.startsWith('DELETE FROM plantamineracao')) { apagada=true; return [{affectedRows:1}]; }
 throw Error(sql);
}};
db.getConnection=async()=>({execute:db.execute,beginTransaction:async()=>{},rollback:async()=>{},commit:async()=>{},release(){}});
const codigo=readFileSync(new URL('./rotas.js',import.meta.url),'utf8').replace(/^import .*;\r?$/gm,'').replace('export default router;','');
vm.runInNewContext(codigo,{express:{Router:()=>router},db,registrarRecuperacao(){},exigirAutenticacao(){},console});
async function call(route,body={},id='2') { let status=200,data; const res={status(n){status=n;return this},json(v){data=v;return this}};await handlers.get(route)({body,params:{id}},res);return {status,data}; }
assert.equal((await call('get /plantas')).data.data.length,1);
assert.equal((await call('post /plantas',{areaOpera:' '})).status,400);
assert.equal((await call('post /plantas',{areaOpera:'Planta 2',estado:'mg'})).data.data.id_planta,2);
assert.equal((await call('put /plantas/:id',{areaOpera:'Nova'})).status,200);
assert.equal((await call('delete /plantas/:id')).status,409);assert.equal(apagada,false);
vinculada=false;assert.equal((await call('delete /plantas/:id')).status,200);assert.equal(apagada,true);
console.log('Plantas: listagem, validação, cadastro, edição, bloqueio e exclusão passaram (SQL simulado).');
