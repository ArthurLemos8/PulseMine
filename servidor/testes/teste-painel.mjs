 
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
function elemento() {
  return { textContent: '', hidden: false, attrs: {},
    style: { removeProperty() {} }, classList: { remove() {}, add() {} },
    setAttribute(k,v) { this.attrs[k] = v; }, addEventListener(ev, fn) { this[ev] = fn; },
    querySelectorAll() { return Array.from({length:6}, () => elemento()); },
    replaceChildren() {}, appendChild() {}, append() {}, contains() { return false; }
  };
}
const elementos = new Map();
const documento = {
  getElementById(id) { if (!elementos.has(id)) elementos.set(id, elemento()); return elementos.get(id); },
  querySelector: () => elemento(), querySelectorAll: () => [], createElement: elemento,
  addEventListener(ev, fn) { if (ev === 'DOMContentLoaded') iniciar = fn; }
};
let iniciar, atualiza, online = true, falha = false, consultas = 0;
const agora = Date.now();
let dados = [ { id: 1, id_sensor_fk: 1, valor_vibracao: .05, data_criacao: new Date(agora - 1500).toISOString() }, { id: 2, id_sensor_fk: 1, valor_vibracao: .08, data_criacao: new Date(agora - 500).toISOString() } ];
const api = { obterSensores: async () => [{id_sensor:1,tipo_sensor:"ADXL345",id_planta_fk:1},{id_sensor:2,tipo_sensor:"ADXL345",id_planta_fk:2}], obterStatusArduino: async () => { if(falha) throw Error('Sem API'); return {online, valor: online ? .08 : null, id_sensor_fk:1}; }, obterLeituras: async (sensor) => { consultas++; return dados.filter(d => String(d.id_sensor_fk) === sensor); } };
const contexto = { document: documento, window: { PulseMineDashboardService: api }, console: {error(){}}, setInterval(fn) { atualiza = fn; }, clearTimeout() {}, setTimeout() {} };
vm.runInNewContext(readFileSync(new URL('../../front/src/pages/dashboard/painel.js', import.meta.url),'utf8'), contexto);
iniciar();
await new Promise(resolve => setImmediate(resolve));
const status = documento.getElementById('statusVibracao');
const valor = documento.getElementById('valorVibracao');
const grafico = documento.getElementById('linhaGrafico');
assert.match(status.textContent, /online/); assert.equal(valor.textContent,'0,08'); assert.ok(grafico.attrs.d);
online = false; await atualiza();
assert.match(status.textContent, /offline/); assert.equal(valor.textContent,'—');
const congelado = grafico.attrs.d, total = consultas;
await atualiza(); await atualiza();
assert.equal(grafico.attrs.d,congelado); assert.equal(consultas,total);
online = true; dados = [...dados,{id:3,id_sensor_fk:1,valor_vibracao:.07,data_criacao:new Date().toISOString()}]; await atualiza();
assert.match(status.textContent,/online/); assert.ok(consultas > total); assert.notEqual(grafico.attrs.d,congelado);
const seletor = documento.getElementById('seletorSensor');
dados.push({id:4,id_sensor_fk:2,valor_vibracao:2,data_criacao:new Date().toISOString()});
seletor.value = '2'; seletor.change(); await new Promise(resolve => setImmediate(resolve));
assert.match(status.textContent,/sem Arduino/); assert.equal(valor.textContent,'—'); assert.ok(grafico.attrs.d);
assert.match(grafico.attrs.d,/83\.33/);  
seletor.value = '1'; seletor.change(); await new Promise(resolve => setImmediate(resolve));
assert.match(status.textContent,/online/); assert.equal(valor.textContent,'0,08');
const inicioHistorico = new Date(agora - 86400000).toISOString();
const fimHistorico = new Date(agora - 86340000).toISOString();
api.obterHistorico = async filtros => {
  assert.equal(filtros.sensor,'1'); assert.equal(filtros.inicio,inicioHistorico); assert.equal(filtros.fim,fimHistorico);
  return {data:[{id:10,id_sensor_fk:1,valor_vibracao:3.8,data_criacao:new Date(agora - 86370000).toISOString()}],proximo:null};
};
await contexto.window.PulseMineGrafico.filtrar(inicioHistorico,fimHistorico);
assert.equal(documento.getElementById('btnPeriodo').textContent,'Voltar ao vivo');
assert.match(grafico.attrs.d,/M 300\.00 0\.00/);
const graficoHistorico = grafico.attrs.d;
await atualiza(); assert.equal(grafico.attrs.d,graficoHistorico);
documento.getElementById('btnPeriodo').click();
assert.notEqual(grafico.attrs.d,graficoHistorico);
assert.match(documento.getElementById('btnPeriodo').textContent,/Últimos/);
falha = true; await atualiza(); assert.equal(valor.textContent,'—'); assert.match(status.textContent,/indisponível/);
console.log('Dashboard simulado: online, offline, gráfico congelado, reconexão e falha de API passaram.');
