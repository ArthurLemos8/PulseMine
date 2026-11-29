// Executa o script da página com DOM e API simulados.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
function el(){return {value:'',children:[],events:{},textContent:'',innerHTML:'',disabled:false,hidden:false,addEventListener(n,f){this.events[n]=f},append(...x){this.children.push(...x)},appendChild(x){this.append(x)},replaceChildren(...x){this.children=x;this.value=x[0]?.value||''},add(x){this.append(x)},focus(){},querySelector(){return this.botao??=el()},reset(){this.events.reset?.()},setAttribute(){}}}
const ids=new Map();const $=id=>{if(!ids.has(id))ids.set(id,el());return ids.get(id)};
let iniciar;let plantas=[{id_planta:1,areaOpera:'Planta 1'}];let enviado;
const api={get:async()=>({data:plantas}),post:async(rota,dados)=>{enviado={rota,dados};if(rota==='/plantas'){plantas.push({id_planta:2,...dados});return {success:true,data:{id_planta:2}}}return {success:true}},put:async()=>({data:{id_planta:2}}),delete:async()=>({success:true})};
const document={getElementById:$,querySelectorAll:()=>[],createElement:el,addEventListener(n,f){iniciar=f}};
const window={PulseMineAPI:api,PulseMineSensoresService:{listar:async()=>({data:[]})},setInterval(){},confirm:()=>true};
function Option(text,value){this.text=text;this.value=String(value)}
vm.runInNewContext(readFileSync(new URL('../frontend/src/pages/configuracoes/configuracoes.js',import.meta.url),'utf8'),{document,window,Option,console});
iniciar();await new Promise(r=>setImmediate(r));
assert.equal($('plantaSensor').children.length,2);
$('nomePlanta').value='Planta 2';$('estadoPlanta').value='MG';
await $('formPlanta').events.submit({preventDefault(){}});
assert.equal(enviado.rota,'/plantas');assert.equal($('plantaSensor').children.length,3);assert.equal($('plantaSensor').value,'2');assert.equal($('plantaEquipamento').value,'2');assert.match($('mensagemPlanta').textContent,/sucesso/);
$('tipoSensor').value='ADXL345';$('situacaoSensor').value='true';
await $('formSensor').events.submit({preventDefault(){}});
assert.equal(enviado.rota,'/sensores');assert.equal(enviado.dados.id_planta_fk,2);assert.match($('mensagemSensor').textContent,/sucesso/);
console.log('Configurações simuladas: listagem, cadastro, seleção automática e vínculo do sensor passaram.');
