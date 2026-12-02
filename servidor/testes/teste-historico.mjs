import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";
const registros = Array.from({length: 120}, (_, i) => ({id: 120-i, id_sensor_fk: (120-i)%2+1, valor_vibracao: 3.8, data_criacao: new Date(Date.UTC(2026,11,1,12,120-i))}));
let chamadas = 0;
const db = {async execute(sql, valores) {
  chamadas++;
  let dados = registros, i = 0;
  if (sql.includes('l.data_criacao >= ?')) { const inicio = valores[i++]; dados = dados.filter(r => r.data_criacao >= inicio); }
  if (sql.includes('l.data_criacao < ?')) { const fim = valores[i++]; dados = dados.filter(r => r.data_criacao < fim); }
  if (sql.includes('l.id_sensor_fk = ?')) { const sensor = valores[i++]; dados = dados.filter(r => r.id_sensor_fk === sensor); }
  if (sql.includes('l.id < ?')) { const cursor = valores[i++]; dados = dados.filter(r => r.id < cursor); }
  assert.equal(i, valores.length);
  assert.match(sql, /LEFT JOIN sensor/);
  return [dados.slice(0, Number(sql.match(/LIMIT (\d+)$/)[1]))];
}};
const ctx = vm.createContext({db, Date});
const ler = arquivo => readFileSync(new URL(arquivo, import.meta.url), 'utf8').replace(/^import .*;\r?$/gm, '').replace('export async function','async function').replace('export default router;','');
vm.runInContext(ler('../dados/historico.js'), ctx);
const primeira = await ctx.consultarHistorico();
assert.equal(primeira.data.length,50); assert.equal(primeira.proximo,71);
const segunda = await ctx.consultarHistorico({antes:String(primeira.proximo)});
assert.equal(segunda.data[0].id,70); assert.equal(segunda.proximo,21);
const terceira = await ctx.consultarHistorico({antes:String(segunda.proximo)});
assert.equal(terceira.data.length,20); assert.equal(terceira.proximo,null);
const resultado = await ctx.consultarHistorico({inicio:'2026-12-01T12:30:00.000Z',fim:'2026-12-01T12:40:00.000Z',sensor:'1'});
assert.equal(resultado.data.length,5); assert.equal(resultado.data[0].valor_vibracao,3.8);
const antes = chamadas;
for (const filtros of [{sensor:'1 OR 1=1'},{limite:'501'},{antes:'0'},{inicio:['x']},{inicio:'2026-02-30T00:00:00.000Z'},{inicio:'2026-12-02T00:00:00.000Z',fim:'2026-12-01T00:00:00.000Z'}]) await assert.rejects(ctx.consultarHistorico(filtros), e => e.status === 400);
assert.equal(chamadas,antes);
const handlers = new Map();
ctx.express = {Router:()=>Object.fromEntries(['get','post','put','patch','delete'].map(m=>[m,(p,...f)=>handlers.set(m+' '+p,f)]))};
ctx.exigirAutenticacao = ()=>{}; ctx.registrarRecuperacao=()=>{}; ctx.console=console;
vm.runInContext(ler('../rotas/rotas.js'),ctx);
const rota = handlers.get('get /leituras-sensores/historico');
assert.equal(rota[0],ctx.exigirAutenticacao);
let status=200, corpo;
const res={status(n){status=n;return this},json(v){corpo=v;return this}};
await rota[1]({query:{limite:'2'}},res); assert.equal(status,200); assert.equal(corpo.data.length,2); assert.equal(corpo.success,true);
await rota[1]({query:{sensor:'-1'}},res); assert.equal(status,400);
console.log('Histórico geral: filtros, paginação completa, preservação dos valores, autenticação e validação aprovados em simulação.');
