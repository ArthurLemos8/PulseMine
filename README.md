<div align="center">

<img width="100%" src="https://capsule-render.vercel.app/api?type=waving&color=0:071A36,50:075985,100:05AFF2&height=200&section=header&text=PulseMine&fontSize=65&fontColor=FFFFFF&fontAlignY=38&desc=Monitoramento%20inteligente%20de%20vibra%C3%A7%C3%B5es&descAlignY=60&descSize=17&animation=fadeIn" />

<a href="https://github.com/ArthurLemos8/PulseMine">
  <img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=500&size=17&pause=1200&color=05AFF2&center=true&vCenter=true&width=650&lines=Tecnologia+aplicada+%C3%A0+minera%C3%A7%C3%A3o;Hardware+%2B+Software+%2B+Dados;Uma+solu%C3%A7%C3%A3o+para+o+monitoramento+industrial" alt="Apresentação animada do PulseMine" />
</a>

<br/>

<img src="https://img.shields.io/badge/PROJETO-ACADÊMICO-075985?style=for-the-badge" />
<img src="https://img.shields.io/badge/NODE.JS-22%2B-339933?style=for-the-badge&logo=node.js&logoColor=white" />
<img src="https://img.shields.io/badge/MYSQL-DATABASE-4479A1?style=for-the-badge&logo=mysql&logoColor=white" />
<img src="https://img.shields.io/badge/ARDUINO-MEGA%202560-00979D?style=for-the-badge&logo=arduino&logoColor=white" />

<br/><br/>

**[Sobre](#-sobre-o-projeto) • [Arquitetura](#-arquitetura) • [Funcionalidades](#-funcionalidades) • [Tecnologias](#-tecnologias) • [Instalação](#-como-executar)**

</div>

---

## 🔷 Sobre o projeto

O **PulseMine** é uma solução tecnológica desenvolvida com o objetivo de auxiliar o monitoramento de vibrações em equipamentos utilizados em plantas de mineração, contribuindo para práticas de manutenção preditiva.

A partir da integração entre o Arduino Mega 2560 e o sensor acelerômetro ADXL345, o sistema realiza a coleta de dados de vibração nos eixos X, Y e Z. Essas informações são transmitidas para um backend desenvolvido em Node.js, responsável pelo processamento e armazenamento dos registros em um banco de dados MySQL.

Por meio de uma interface web, o usuário pode acompanhar as medições em um dashboard, consultar o histórico de leituras, cadastrar equipamentos e sensores e configurar limites para a emissão de alertas.

O projeto busca transformar dados coletados diretamente dos equipamentos em informações acessíveis, facilitando o acompanhamento de suas condições de funcionamento e oferecendo suporte à identificação de possíveis comportamentos anormais.
## ⚙️ Arquitetura

O PulseMine integra hardware e software em um fluxo de aquisição, transmissão, armazenamento e visualização de dados.

### 🔷 Visão geral da arquitetura

<div align="center">

**📡 SENSOR ADXL345**

Aquisição de dados de vibração nos eixos X, Y e Z.

⬇️ Comunicação I2C

**🔌 ARDUINO MEGA 2560**

Realiza a leitura e organiza os dados em JSON.

⬇️ Comunicação USB / Serial

**⚙️ BACKEND — NODE.JS + EXPRESS**

Recebe e processa as informações enviadas pelo Arduino.

⬇️

**🗄️ BANCO DE DADOS — MYSQL**

Armazena as medições para consulta posterior.

⬇️

**🖥️ INTERFACE WEB**

Apresenta os dados por meio do dashboard, histórico de medições e alertas.

</div>

### 🔄 Fluxo de funcionamento

| Etapa | Processo                                                                               |
| :---: | -------------------------------------------------------------------------------------- |
|   01  | **Aquisição:** o ADXL345 realiza leituras de aceleração nos eixos X, Y e Z.            |
|   02  | **Processamento:** o Arduino obtém os dados e os organiza em JSON.                     |
|   03  | **Transmissão:** as informações são enviadas ao computador via comunicação serial USB. |
|   04  | **Backend:** Node.js recebe e trata as informações.                                    |
|   05  | **Armazenamento:** as medições são registradas no MySQL.                               |
|   06  | **Visualização:** a interface web disponibiliza os dados ao usuário.                   |

## 🚀 Funcionalidades

| Recurso             | Descrição                                                 |
| ------------------- | --------------------------------------------------------- |
| 👤 **Usuários**     | Cadastro, autenticação e gerenciamento de perfil.         |
| 📊 **Dashboard**    | Visualização de gráficos e medições de vibração.          |
| 🔔 **Alertas**      | Configuração de limites para acompanhamento das medições. |
| ⚙️ **Equipamentos** | Cadastro e gerenciamento de equipamentos.                 |
| 📡 **Sensores**     | Registro e gerenciamento dos sensores utilizados.         |
| 📚 **Histórico**    | Consulta de leituras armazenadas no banco de dados.       |

## 🖥️ Interface da plataforma

Os espaços abaixo estão reservados para as capturas de tela da aplicação. Adicione os arquivos na pasta `assets/screenshots/`.

<!--
Descomente as imagens quando os prints estiverem disponíveis.

<div align="center">

### Login
<img src="assets/screenshots/login.png" width="80%" alt="Tela de login" />

### Dashboard
<img src="assets/screenshots/dashboard.png" width="90%" alt="Dashboard PulseMine" />

### Alertas
<img src="assets/screenshots/alertas.png" width="90%" alt="Tela de alertas" />

### Histórico
<img src="assets/screenshots/historico.png" width="90%" alt="Histórico de medições" />

</div>
-->

## 🧰 Tecnologias

<div align="center">

### Hardware

<img src="https://img.shields.io/badge/Arduino_Mega_2560-00979D?style=for-the-badge&logo=arduino&logoColor=white" />
<img src="https://img.shields.io/badge/ADXL345-075985?style=for-the-badge" />
<img src="https://img.shields.io/badge/I2C-0A66C2?style=for-the-badge" />

### Backend

<img src="https://skillicons.dev/icons?i=nodejs,express,js,mysql" />

### Frontend

<img src="https://skillicons.dev/icons?i=html,css,js" />

### Ferramentas

<img src="https://skillicons.dev/icons?i=vscode,arduino,git,github,figma" />

</div>

Outras ferramentas utilizadas: MySQL Workbench, GitHub Projects, Canva e BrModelo.

## 📁 Estrutura do projeto

<details>
<summary><b>Visualizar organização das pastas</b></summary>

```text
PulseMine/
│
├── arduino/
│   └── leitura/
│
├── documentacao/
│   └── documentação/
│       └── QA/
│
├── front/
│   └── src/
│       └── pages/
│
├── identidade-visual/
│
├── servidor/
│   ├── configuracoes/
│   ├── dados/
│   ├── integracao/
│   ├── rotas/
│   ├── servicos/
│   ├── testes/
│   ├── .env.example
│   └── pulseminer.js
│
├── package.json
└── package-lock.json
```

</details>

## 💻 Como executar

### 1. Pré-requisitos

- [Node.js 22 ou superior](https://nodejs.org/)
- [MySQL](https://dev.mysql.com/downloads/)
- [Git](https://git-scm.com/)
- [Arduino IDE](https://www.arduino.cc/en/software/)

Para utilizar a aquisição física, também são necessários o Arduino Mega 2560 e o sensor ADXL345.

### 2. Clonar o repositório

```bash
git clone https://github.com/ArthurLemos8/PulseMine.git

cd PulseMine
```

### 3. Instalar dependências

Na pasta raiz:

```bash
npm run install:all
```

### 4. Configurar o banco de dados

Crie o banco no MySQL:

```sql
CREATE DATABASE pulsemine;
```

### 5. Configurar variáveis de ambiente

Entre na pasta do servidor:

```bash
cd servidor
cp .env.example .env
```

Configure as informações de conexão com o banco e as demais variáveis necessárias.

| Variável            | Descrição                 |
| ------------------- | ------------------------- |
| `PORT`              | Porta do servidor         |
| `DB_HOST`           | Endereço do banco         |
| `DB_PORT`           | Porta do MySQL            |
| `DB_USER`           | Usuário do banco          |
| `DB_PASSWORD`       | Senha do banco            |
| `DB_NAME`           | Nome do banco             |
| `JWT_SECRET`        | Chave de autenticação     |
| `PORTA_SERIAL`      | Porta do Arduino          |
| `VELOCIDADE_SERIAL` | Velocidade de comunicação |
| `ID_SENSOR`         | Identificação do sensor   |

> ⚠️ **Segurança:** nunca compartilhe seu arquivo `.env` ou envie credenciais para o GitHub.

### 6. Configurar o Arduino

1. Abra `arduino/leitura/leitura.ino` na Arduino IDE.
2. Conecte o ADXL345 ao Arduino Mega 2560 utilizando I2C.
3. Selecione a placa e a porta serial.
4. Envie o código para o dispositivo.

A comunicação serial utiliza 9600 baud por padrão.

### 7. Executar a aplicação

Retorne à raiz do projeto:

```bash
cd ..
npm start
```

Acesse a aplicação:

<div align="center">

<a href="http://localhost:3000">
  <strong>http://localhost:3000</strong>
</a>

</div>

O backend disponibiliza a API e serve a interface web.

## 🧪 Testes

Para executar os testes automatizados:

```bash
npm test
```

Para verificar a sintaxe do backend:

```bash
npm run check
```

## 🔭 Próximos passos

- [ ] Ampliar os testes em equipamentos e ambientes reais de mineração.
- [ ] Aprimorar os recursos de análise dos sinais de vibração.
- [ ] Evoluir os mecanismos de identificação de anomalias.
- [ ] Explorar técnicas de inteligência artificial para auxiliar na análise dos dados.

## 👥 Equipe

Projeto desenvolvido como parte das atividades de Projeto Integrador do curso de **Análise e Desenvolvimento de Sistemas** do Instituto Federal do Norte de Minas Gerais (IFNMG) – Campus Araçuaí.

---



<div align="center">

<img width="100%" src="https://capsule-render.vercel.app/api?type=waving&color=0:071A36,50:075985,100:05AFF2&height=110&section=footer" />

**PulseMine**

*Tecnologia aplicada ao monitoramento de equipamentos.*

IFNMG – Campus Araçuaí

</div>
