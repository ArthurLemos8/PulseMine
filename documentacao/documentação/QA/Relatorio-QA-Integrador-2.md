# Relatório de QA e Testes — PulseMine

## Integrador 2

**Projeto:** PulseMine
**Área:** QA / Tester
**Etapa:** Integrador 2
**Responsabilidade:** Análise, validação e registro de problemas no frontend e nas integrações do sistema.

---

## 1. Objetivo

Este documento tem como objetivo registrar as atividades realizadas na área de Quality Assurance (QA) durante o desenvolvimento do Integrador 2 do projeto PulseMine, apresentando os problemas identificados, as verificações realizadas, as issues registradas no GitHub e os pontos de atenção encontrados durante o desenvolvimento e a integração do sistema.

O trabalho de QA teve como foco contribuir para a qualidade da interface, identificar inconsistências no funcionamento das telas e acompanhar problemas relacionados à comunicação entre o frontend e o backend.

## 2. Atividades realizadas

Durante o Integrador 2, foram realizadas as seguintes atividades:

- Análise das interfaces do sistema e identificação de inconsistências visuais e funcionais.
- Verificação de elementos de navegação, menus, tabelas, filtros e componentes do dashboard.
- Identificação e registro de bugs por meio de Issues no GitHub.
- Acompanhamento das correções solicitadas à equipe de desenvolvimento.
- Verificação de problemas relacionados à apresentação dos dados recebidos pelo frontend.
- Acompanhamento de problemas na integração entre frontend, backend e Arduino.
- Registro de pontos que necessitam de novas validações e melhorias.

## 3. Testes e problemas identificados no frontend

Durante a análise do frontend, foram identificados problemas relacionados à apresentação e ao funcionamento de algumas telas.

Entre os principais pontos registrados estão:

- Problemas nos filtros e no painel de alertas.
- Posicionamento incorreto das opções de menu.
- Problemas de visualização de partes das tabelas em janelas menores.
- Necessidade de ajustes nas colunas da tela de alertas.
- Ajustes de acabamento e organização visual.
- Verificação do carregamento das páginas.
- Análise geral da interface.
- Verificações nas telas de login, cadastro e recuperação de senha.

Os problemas identificados foram registrados no GitHub por meio de Issues, permitindo que a equipe de desenvolvimento acompanhasse as solicitações e realizasse as correções necessárias.

## 4. Problemas identificados na integração frontend e backend

Durante o acompanhamento da integração, foram relatados alguns problemas relacionados à comunicação e à apresentação dos dados.

### 4.1. Diferenciação entre dados fictícios e dados reais

Durante o desenvolvimento e os testes iniciais do frontend, foram utilizados dados fictícios para simular as informações recebidas do sistema.

Nesse período, foi identificado um problema em que o dashboard não diferenciava corretamente os dados simulados dos dados reais provenientes do Arduino.

Posteriormente, foram realizadas alterações pela equipe de desenvolvimento, com a remoção dos dados fictícios utilizados nos testes e ajustes na integração.

Segundo o acompanhamento realizado, o sistema passou a apresentar as leituras reais recebidas do Arduino.

**Situação relatada:** problema corrigido pela equipe de desenvolvimento, com necessidade de validação contínua da integração.

### 4.2. Cadastro de outros tipos de sensores

Foi identificado um problema na funcionalidade de cadastro de outros tipos de sensores disponibilizada na interface.

Apesar de o projeto utilizar um sensor Arduino na implementação atual, a interface apresentava a possibilidade de cadastrar outros tipos de sensores.

Durante as tentativas de utilização dessa funcionalidade, foi relatado que o cadastro não era concluído corretamente.

**Situação:** problema identificado, necessitando de análise e correção pela equipe responsável.

### 4.3. Ausência de indicação de desconexão do Arduino

Foi relatado um problema relacionado ao desligamento do Arduino durante o monitoramento.

Quando o Arduino é desligado, o dashboard continua exibindo a última leitura de vibração recebida, sem apresentar uma indicação clara de que o dispositivo deixou de enviar dados.

Esse comportamento pode gerar uma interpretação incorreta do estado atual do monitoramento, pois o usuário pode entender que o sensor continua funcionando normalmente.

**Comportamento esperado:**

- Identificar quando o Arduino deixa de enviar leituras.
- Apresentar um indicador de desconexão ou ausência de comunicação.
- Evitar que a última leitura seja apresentada como se fosse uma medição atual.
- Informar claramente ao usuário quando não houver comunicação com o dispositivo.

**Situação:** problema relatado durante o acompanhamento da integração, com necessidade de correção e reteste.

## 5. Acompanhamento do backend e banco de dados

O desenvolvimento e as implementações internas do backend e do banco de dados foram realizados principalmente pelos integrantes responsáveis por essas áreas.

Durante o acompanhamento, foi informado pela equipe que o banco de dados estava retornando as informações corretamente e que foram realizadas implementações para permitir a comunicação com o frontend e o recebimento dos dados do Arduino.

Entretanto, não foi realizada uma validação completa e independente de todos os endpoints, operações do banco de dados e funcionalidades internas do backend pela área de QA registrada neste documento.

Por esse motivo, esses pontos são registrados como informações acompanhadas durante o desenvolvimento, e não como testes integralmente executados e aprovados.

## 6. Registro de Issues no GitHub

Os problemas identificados durante a análise do frontend foram registrados no sistema de Issues do repositório PulseMine.

Entre os registros realizados estão:

- Correção do filtro do painel de alertas.
- Correções no painel de alertas.
- Ajuste do posicionamento das opções de menu.
- Correção de visualização de tabelas em janelas menores.
- Ajustes nas colunas da tela de alertas.
- Ajustes menores de acabamento.
- Verificação do carregamento das páginas.
- Análise geral do frontend.
- Testes nas telas de login, cadastro e recuperação de senha.
  e algumas mais simples.

As Issues permitem documentar os problemas encontrados, manter o histórico das solicitações e acompanhar as correções realizadas pela equipe.
Testes de Back-end e Endpoints

Foram realizados testes nos endpoints da aplicação, verificando o funcionamento das rotas e a comunicação entre o front-end e o back-end. Durante essa etapa, houve colaboração nas atividades de verificação, e os resultados indicaram que os endpoints estavam funcionando corretamente.


## 7. Evidências

As evidências das atividades de QA são compostas por:

- Issues registradas no GitHub.
- Capturas de tela das interfaces analisadas.
- Registros dos problemas encontrados durante o desenvolvimento.
- Evidências de correções e verificações realizadas, quando disponíveis.

As capturas de tela devem ser utilizadas como complemento aos registros das Issues e dos testes.

## 8. Conclusão

As atividades de QA realizadas durante o Integrador 2 contribuíram para a identificação e documentação de problemas no frontend e em pontos da integração com o backend e o Arduino.

Por meio da análise das interfaces, da identificação de inconsistências e da abertura de Issues no GitHub, foi possível fornecer à equipe de desenvolvimento informações importantes para a correção de problemas e melhoria da qualidade do sistema.

Também foram identificados pontos que necessitam de novas validações, principalmente relacionados à comunicação com o Arduino, à indicação de desconexão do dispositivo e ao cadastro de outros tipos de sensores.

Dessa forma, o trabalho de QA contribuiu para o acompanhamento da qualidade do PulseMine, mantendo documentados os problemas encontrados, as correções acompanhadas e as limitações das verificações realizadas.

