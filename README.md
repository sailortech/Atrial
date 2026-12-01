# Atrial

[![Testes](https://github.com/laygoncalvs/Atrial/actions/workflows/testes.yml/badge.svg)](https://github.com/laygoncalvs/Atrial/actions/workflows/testes.yml)

Sistema de fila de atendimento para a recepção de uma clínica, feito com **Flask** e **React** como projeto de estudo.

A recepção cadastra quem chega, o sistema organiza a fila por prioridade, quem atende chama o próximo para um consultório, e uma TV na sala de espera mostra quem foi chamado e para onde.

O projeto tem duas partes:

| Pasta | O que é |
|---|---|
| [`backend/`](backend/) | **Flask**: banco de dados, regras, login e uma **API JSON**. Também entrega as telas do React prontas, em `/app/` |
| [`frontend/`](frontend/) | **React**: todas as telas do sistema, que conversam com o Flask pela API |

> **Histórico:** o sistema começou com páginas montadas pelo próprio Flask (templates HTML). Elas foram levadas para o React uma a uma e depois aposentadas. Os endereços antigos (`/pacientes`, `/painel`...) continuam funcionando e levam para a tela equivalente do React.

## O que ele faz

**Fila e atendimento**
- Cadastro e edição de pacientes, com validação de CPF (dígitos verificadores) e de data de nascimento.
- Fila ordenada por prioridade (**Urgente → Preferencial → Normal**) e, no empate, por ordem de chegada.
- **Senha de atendimento:** no cadastro, cada paciente recebe uma senha com a letra da prioridade e o número do dia (`N012`, `P003`, `U001`). A numeração recomeça a cada dia, e a mensagem do cadastro mostra a senha para a recepção anotar. A TV chama pela senha, com o nome abreviado menor, de apoio. A busca também acha pela senha (`n12` acha `N012`). Trocar a prioridade na edição não muda a senha, porque o paciente já tem o papel na mão.
- **Aviso de espera longa:** quem passa do limite da sua prioridade ganha uma etiqueta vermelha ("acima de 30 min") e uma marca na linha, e o título da fila diz quantos estão nessa situação. Limites de fábrica: Urgente 10 min, Preferencial 20 min, Normal 30 min. A administração muda na tela **Configurações**, e vale na hora.
- **Chamar próximo** para um local (triagem, consultório...). O último local escolhido fica lembrado.
- **Chamar de novo**, para quem não apareceu, e **Não compareceu**, para encerrar sem atendimento.
- Tempo de espera e duração de cada atendimento.
- Busca por nome ou CPF que ignora acentos e maiúsculas ("joao" acha "João").
- A lista de pacientes se atualiza sozinha a cada 20 segundos.
- **Tema claro, escuro ou automático** (segue o Windows ou o celular), escolhido no cabeçalho. A escolha fica guardada em cada computador.

**Painel da TV** (`/app/painel`)
- Mostra quem está sendo chamado e para onde, com as últimas chamadas e quantas pessoas estão na fila.
- Atualiza a cada 3 segundos, pisca e toca um aviso sonoro a cada chamada. O som precisa de um clique em "Ativar som" quando a TV é ligada, porque os navegadores bloqueiam áudio automático.
- **Voz:** depois do aviso sonoro, a TV fala a chamada em voz alta ("Senha N 14. Consultório 2."), usando a voz em português do próprio sistema, sem internet. O botão "Voz: ligada/desligada" no topo desliga só a voz, e a escolha fica guardada naquela TV.
- Mostra só o primeiro nome e a inicial do sobrenome ("Maria S."), porque a tela é pública.
- Abre sem login.

**Relatório do dia** (`/app/relatorio`)
- Chegadas, atendimentos, ausências, espera média e maior espera, e duração média.
- Cada número é comparado com o mesmo dia da semana passada (quinta com quinta). Se o dia é hoje, a semana passada é contada só até o mesmo horário de agora, porque o dia ainda não acabou.
- Gráfico de chegadas por hora, com uma tabela que mostra os mesmos números.
- Números por prioridade e por local.
- **Baixar planilha (CSV):** o movimento do dia, um paciente por linha (chegada, chamada, saída, local, espera e duração em minutos), pronto para abrir no Excel.

**Imprimir / salvar em PDF** (botão "Imprimir" nos dois relatórios, ou Ctrl+P)
- No papel somem o menu, as abas, os botões e os campos de data. O título ganha a data por extenso, e o pé da folha diz quando e por quem foi emitido.
- Sai sempre no tema claro, mesmo com o tema escuro escolhido na tela.
- Cartões, gráfico e linhas de tabela não são cortados na virada da folha, e o cabeçalho das tabelas se repete em cada folha.

**Relatório do período** (`/app/relatorio/periodo`, aba "Período")
- Os mesmos números somados de vários dias, com a média de chegadas por dia.
- Cada número é comparado com o período anterior do mesmo tamanho (para 23/11 a 29/11, os dias 16/11 a 22/11): "↑ 12 vs. anterior". A seta não tem cor de "bom" ou "ruim": quem lê interpreta.
- Atalhos: últimos 7 dias (o padrão), últimos 30 dias, este mês, mês passado; ou qualquer data de início e fim (até 1 ano).
- Gráfico de chegadas por dia e a tabela "Dia a dia". Clicar num dia abre o relatório daquele dia.
- **Baixar planilha (CSV):** o movimento de todos os dias do período num arquivo só, com uma coluna "Dia" (o dia da chegada) na frente.

**Usuários e segurança**
- Login obrigatório em todas as telas, menos no painel da TV.
- Dois papéis: **Recepção** (fila e relatório) e **Administração** (também cadastra locais e usuários e muda as configurações).
- A administração cadastra pessoas, desativa quem saiu da clínica e redefine senhas esquecidas. Uma senha dada pela administração é provisória e precisa ser trocada no primeiro acesso.
- Locais podem ser adicionados, renomeados e desativados.
- Backup automático do banco a cada vez que o sistema liga (ficam os 30 mais recentes).
- Proteção contra CSRF em todo pedido que muda algo, senhas guardadas só como *hash*, sessões derrubadas quando a senha muda e bloqueio de 15 minutos depois de 5 senhas erradas.

## Como instalar

Requisitos:
- **Python 3.14** (a versão usada e testada no desenvolvimento; versões um pouco mais antigas provavelmente funcionam, mas não foram testadas);
- **Node.js** (testado com o 24), que já traz o `npm`;
- **Git**.

Os comandos abaixo são para o **PowerShell (Windows)**. No Linux e no macOS, troque `venv\Scripts\python` por `venv/bin/python`.

```powershell
# 1. Baixe o projeto
git clone <endereço-do-repositório> Atrial
cd Atrial

# 2. Backend: ambiente virtual, dependências e banco de dados
cd backend
python -m venv venv
venv\Scripts\python -m pip install -r requirements-dev.txt
venv\Scripts\python -m flask --app app db upgrade

# 3. Crie o primeiro usuário da administração
#    (o comando pergunta o nome e a senha)
venv\Scripts\python -m flask --app app criar-usuario seu.login --admin

# 4. Frontend: baixa as bibliotecas e gera as telas prontas
cd ..\frontend
npm install
npm run build
```

O banco já nasce com quatro locais: Triagem e Consultório 1, 2 e 3. Eles podem ser mudados depois, na tela **Locais**.

> **Por que `python -m flask` em vez de só `flask`?** Assim o comando usa com certeza o Flask instalado no `venv`. Em algumas máquinas, o `flask.exe` do `venv` falha sem mostrar erro.

## Como rodar

### Para usar no dia a dia

Dê **dois cliques em `iniciar.cmd`**, na pasta do projeto. (Ou, no terminal: `cd backend` e `venv\Scripts\python servidor.py`.)

Abre uma janela que mostra os endereços:

```
  Atrial ligado. Para desligar: Ctrl+C (ou feche esta janela).

  Neste computador:   http://127.0.0.1:5000
  Na TV (painel):     http://192.168.0.12:5000/app/painel
  Outros computadores: http://192.168.0.12:5000
```

Abra o primeiro endereço e entre com o usuário criado no passo 3. Os outros usuários podem ser cadastrados na tela **Usuários**. **Deixe a janela aberta** enquanto o sistema estiver em uso: fechar a janela desliga o Atrial.

O `servidor.py` usa o **Waitress**, um servidor feito para uso de verdade, e aceita conexões da rede, para a TV e outros computadores. Na primeira vez, o **Firewall do Windows** pergunta se o Python pode usar a rede: permita em **redes privadas**. Ao ligar, ele faz uma checagem, nesta ordem:

1. **React:** sem `npm run build`, não liga e explica o que fazer; com o build desatualizado em relação ao código, liga e avisa.
2. **Backup** do banco (veja [Backup do banco](#backup-do-banco)).
3. **Estrutura do banco:** se o código trouxe migrations novas (por exemplo, depois de um `git pull`), aplica sozinho. Como acontece depois do backup, a cópia de antes fica guardada; se o backup falhar, não arrisca e explica o que fazer.
4. **Usuários:** se não houver nenhum administrador ativo, avisa e mostra o comando para criar um.

### Para programar no backend

```powershell
cd backend
venv\Scripts\python -m flask --app app run --debug
```

O `--debug` reinicia o servidor sozinho quando um arquivo do backend muda, e mostra os erros detalhados. **Use só no seu computador, nunca no dia a dia da clínica:** a página de erro do modo debug mostra o código do sistema. Se o servidor ficar mostrando um erro estranho depois de você editar vários arquivos de uma vez, pare (Ctrl+C) e rode de novo.

O Flask entrega as telas que o `npm run build` gerou. **Mudou o código do React? Rode `npm run build` de novo** (ou use o modo abaixo).

### Para programar no React

```powershell
# Terminal 1
cd backend
venv\Scripts\python -m flask --app app run --debug

# Terminal 2
cd frontend
npm run dev
```

Abra **http://localhost:5173/app/**. O Vite mostra cada mudança na hora, sem precisar de build, e o navegador se atualiza sozinho a cada arquivo salvo.

### Painel na TV

Ligue o Atrial pelo `iniciar.cmd` e, no navegador da TV, abra o endereço que aparece na janela em **"Na TV (painel)"**. Ponha em tela cheia (F11) e clique uma vez em **Ativar som**. A TV e o computador precisam estar na mesma rede. (O endereço antigo, `/painel`, também funciona.)

## Testes

São duas suítes, uma para cada parte:

```powershell
cd backend
venv\Scripts\python -m pytest      # Flask: regras e API

cd ..\frontend
npm test                           # React: componentes e telas (Vitest)
```

**Backend:** quase 300 testes, que rodam em cerca de 15 segundos. Eles usam um banco **em memória**, então nunca tocam no `backend/instance/atrial.db`. Rode os testes depois de qualquer mudança.

Alguns testes do backend funcionam como **redes de segurança**: eles falham se alguém criar uma rota que abre sem login, uma rota de administração sem teste de permissão, ou um pedido que muda algo sem exigir o código CSRF.

**Frontend:** os testes ficam ao lado do arquivo testado (`Mensagem.jsx` → `Mensagem.test.jsx`) e rodam num navegador simulado (jsdom), sem servidor nenhum: [`src/testes/simularApi.js`](frontend/src/testes/simularApi.js) troca o `fetch` por um falso, que responde como o Flask responderia. Os testes de tela usam a Testing Library, que procura os elementos como a pessoa (ou o leitor de tela) os encontraria: pelo texto, pelo rótulo do campo, pelo nome do botão. Para os testes rodarem de novo a cada arquivo salvo, use `npm run test:watch`.

### Testes no GitHub

A cada `git push`, o GitHub roda sozinho, num computador limpo, tudo o que está em [`.github/workflows/testes.yml`](.github/workflows/testes.yml):

- **backend:** instala o `requirements-dev.txt`, roda o **pyflakes** (nomes sem uso ou não definidos) e o **pytest**;
- **frontend:** `npm ci`, **ESLint**, **Vitest** e `npm run build`.

O resultado aparece na aba **Actions** do repositório, como ✓ ou ✗ ao lado de cada commit, e no selo no topo deste README. Por ser uma instalação do zero, ele pega o que só funciona na sua máquina: uma biblioteca esquecida no `requirements.txt`, um arquivo que ficou fora do commit, ou um `import` com maiúscula diferente do nome do arquivo (o Windows aceita, o Linux do GitHub não).

## Backup do banco

**A cada vez que o Atrial é ligado pelo `iniciar.cmd`**, ele guarda uma cópia do banco em `backend/instance/backups/`, com data e hora no nome (`atrial-2026-11-28_080000.db`). Ficam as **30 mais recentes**; as mais antigas são apagadas sozinhas. Para fazer uma cópia na hora (por exemplo, antes de mexer no banco):

```powershell
cd backend
venv\Scripts\python -m flask --app app backup
```

A cópia é feita pela função de backup do próprio SQLite, que copia certo mesmo com o sistema em uso.

**Para restaurar um backup:**
1. Desligue o Atrial (feche a janela do `iniciar.cmd`).
2. Por segurança, renomeie o banco atual: `backend/instance/atrial.db` → `atrial-com-problema.db`.
3. Copie o backup escolhido para `backend/instance/` com o nome `atrial.db`.
4. Ligue o Atrial de novo.

Tudo o que foi feito depois daquele backup se perde, por isso escolha o mais recente que estiver bom.

> As cópias ficam no mesmo computador: protegem contra erros e arquivo corrompido, mas não contra perder o computador. Como o projeto está numa pasta do **OneDrive**, elas também vão para a nuvem. **Os backups têm dados de pacientes:** ficam fora do Git (dentro de `instance/`) e nunca devem ir para o GitHub.

## Mudanças no banco (migrations)

A estrutura do banco é controlada pelo **Flask-Migrate** (Alembic). Para **aplicar** as migrations que vieram com o código, não precisa fazer nada: o `iniciar.cmd` aplica sozinho ao ligar (depois do backup). Para **criar** uma migration, ao mudar um modelo em `app.py` (por exemplo, uma coluna nova):

```powershell
venv\Scripts\python -m flask --app app db migrate -m "o que mudou"
venv\Scripts\python -m flask --app app db upgrade
```

Sempre **leia o arquivo gerado** em `backend/migrations/versions/` antes do `upgrade`. Duas situações pedem ajuste à mão:

- **Coluna obrigatória (`nullable=False`) numa tabela que já tem dados:** precisa de um `server_default`. Sem ele, o banco não sabe o que colocar nas linhas que já existem.
- **Dados antigos que precisam ser preenchidos:** a coluna nova nasce vazia nas linhas que já existem. Exemplos no projeto: `0ee83d5ff5b7` (nome para a busca sem acentos) e `a77785478cf8` (última chamada).

Antes de mexer no banco de verdade, faça uma cópia do `backend/instance/atrial.db`. Para desfazer a última migration, use `db downgrade`.

## Configuração

| Variável de ambiente | Para que serve | Se não for definida |
|---|---|---|
| `SECRET_KEY` | Assina o cookie de login e os códigos CSRF. Quem souber essa chave consegue se passar por qualquer usuário. | É gerada uma chave aleatória e guardada em `backend/instance/secret_key` |
| `DATABASE_URL` | Endereço do banco de dados | `sqlite:///atrial.db` (o arquivo fica em `backend/instance/`) |
| `ATRIAL_FRONTEND_DIST` | Pasta com o React pronto, que o Flask entrega em `/app/` | `frontend/dist/` |
| `ATRIAL_BACKUPS` | Pasta dos backups do banco | `backend/instance/backups/` |
| `ATRIAL_PORTA` | Porta do `servidor.py` | `5000` |
| `ATRIAL_HOST` | Quem pode abrir o `servidor.py`: `0.0.0.0` (a rede toda) ou `127.0.0.1` (só este computador) | `0.0.0.0` |
| `ATRIAL_BACKEND` | Só no `npm run dev`: endereço do Flask para onde o Vite repassa a API | `http://127.0.0.1:5000` |

A pasta `backend/instance/` guarda o banco e a chave secreta, e **não vai para o Git** (está no `.gitignore`). A `frontend/dist/` também não: ela é gerada pelo `npm run build`.

## Organização do código

```
iniciar.cmd               dois cliques: liga o Atrial para usar (chama o servidor.py)

backend/
  app.py                  todo o backend: modelos, regras, API e comandos
  servidor.py             liga o Atrial com o Waitress, na rede (uso do dia a dia)
  tests/
    conftest.py           preparação dos testes (fixtures)
    test_*.py             um arquivo por assunto
  migrations/versions/    histórico de mudanças do banco
  instance/               banco e chave secreta (fora do Git)
  venv/                   ambiente virtual do Python (fora do Git)

frontend/
  index.html              página onde o React é carregado
  vite.config.js          configuração do Vite (endereço /app/, proxy para o Flask, testes)
  package.json            dependências do JavaScript e comandos (npm run ...)
  src/
    main.jsx              ponto de partida do React
    App.jsx               rotas (qual tela aparece em cada endereço)
    api.js                conversa com a API do Flask (CSRF, erros)
    sessao.jsx            quem está logado (Context), para qualquer componente
    formularios.js        ajudantes dos formulários (máscara do CPF, campo com erro)
    paginas/              telas inteiras (Pacientes, Relatorio, Locais, Usuarios...)
    componentes/          pedaços da tela (Login, Cabecalho, Painel, Mensagem...)
      AreaLogada.jsx, SoAdmin.jsx   "portarias": exigem login / administração
      pacientes/, relatorio/, locais/, usuarios/   pedaços de cada tela
    hooks/                lógica reaproveitável (usePacientes, useRelatorio, usePainel, useSom)
    testes/               preparação dos testes e o simulador da API
    app.css               visual das telas da recepção
    painel.css            visual do painel da TV
```

Dentro do `app.py`, as partes estão separadas por comentários (`# ---------- Login ----------`, `# ---------- Relatório do dia ----------`, ...). Os comentários explicam o **porquê** de cada decisão, especialmente nas partes de segurança.

### Algumas decisões de projeto

- **Regras separadas das rotas:** cada ação (`acao_chamar_proximo`, `acao_renomear_local`...) é uma função comum, e a rota da API só a chama e transforma o resultado em JSON. A regra fica fácil de ler e de testar.
- **Tudo protegido por padrão:** o login é exigido num `before_request`, e não rota por rota. Uma rota nova já nasce protegida.
- **Quem protege é o Flask:** o React esconde o que a pessoa não pode usar (por exemplo, Locais para a recepção), mas isso é só conforto. Quem recusa de verdade é a API.
- **O paciente guarda o *nome* do local, não o id:** é o registro do que aconteceu. Se um consultório for desativado ou renomeado depois, o histórico não muda.
- **Desativar em vez de apagar** (locais e usuários): o histórico continua fazendo sentido.
- **`chamado_em` × `ultima_chamada`:** a espera é medida até a **primeira** chamada. Chamar de novo quem não apareceu não aumenta a espera no relatório.
- **Cores só em variáveis CSS:** todas as cores das telas ficam no topo do `app.css`, com um conjunto para o tema claro e outro para o escuro, e o contraste de cada texto foi conferido nos dois. Trocar de tema é só trocar o valor das variáveis.
- **Relatório:** as contas são feitas em Python, e não em SQL, porque fica mais fácil de ler. Com o movimento de uma clínica, são poucas linhas. O desenho do gráfico é feito pelo React.
- **Dia e período usam as mesmas contas:** o relatório do dia é um período de um dia só (`numeros_do_periodo`), então as duas telas nunca discordam. As médias do período usam todos os pacientes, e não a média das médias de cada dia (um dia com 2 pacientes não pode pesar o mesmo que um dia com 40).
- **Planilha sem CPF nem contatos:** um arquivo baixado é copiado, mandado por e-mail e esquecido na pasta Downloads. Por isso a planilha leva só o necessário para o controle do atendimento. Ela usa `;` e começa com o BOM do UTF-8 para o Excel em português separar as colunas e mostrar os acentos, e um texto que começa com `=`, `+`, `-` ou `@` ganha um `'` na frente para não virar fórmula (*CSV injection*).

## Telas e API

O React mora em **`/app/`**:

| Endereço | Tela |
|---|---|
| `/app/pacientes` | Login + lista de pacientes: chamar, concluir, chamar de novo, não compareceu, busca |
| `/app/pacientes/novo` | Cadastro de paciente |
| `/app/pacientes/:id/editar` | Edição de paciente (e, numa área separada, excluir) |
| `/app/relatorio?dia=AAAA-MM-DD` | Relatório do dia, com o gráfico de chegadas por hora |
| `/app/relatorio/periodo?inicio=AAAA-MM-DD&fim=AAAA-MM-DD` | Relatório de vários dias, com o gráfico de chegadas por dia |
| `/app/minha-senha` | Trocar a própria senha (com senha provisória, é a única tela liberada) |
| `/app/locais` | Locais de atendimento (só administração) |
| `/app/usuarios` | Usuários: criar, mudar papel, desativar, redefinir senha (só administração) |
| `/app/configuracoes` | Limites de espera de cada prioridade (só administração) |
| `/app/painel` | Painel da TV (sem login) |

Para o Flask, todo o React é **uma** página: qualquer endereço em `/app/` que não seja um arquivo (JS, CSS) recebe o mesmo `index.html`, e o React decide qual tela desenhar. Por isso o F5 e os links diretos funcionam.

**Como o React fala com o Flask no desenvolvimento:** o React roda no Vite, na porta 5173, e o Flask na 5000. Quando o React pede `/api/...` ou `/painel/dados`, o Vite repassa o pedido para o Flask (o *proxy*, configurado em `vite.config.js`). Para o navegador, tudo parece um site só, e por isso o **cookie de login do Flask** funciona também.

A API fica no fim do `backend/app.py` (seção "API JSON") e segue estas convenções:

- **Arquivos:** `GET /api/relatorio/planilha?dia=AAAA-MM-DD` e `GET /api/relatorio/periodo/planilha?inicio=...&fim=...` não devolvem JSON, e sim um CSV para baixar (`Content-Disposition: attachment`). O React usa um link comum, e não `fetch`.
- **Login:** `GET /api/sessao` diz quem está logado e entrega o código CSRF; `POST /api/login` e `POST /api/logout` entram e saem.
- **Métodos:** `GET` lê, `POST` cria ou executa uma ação, `PUT` salva a edição e `DELETE` apaga (ex.: `GET`, `PUT` e `DELETE` em `/api/pacientes/7`).
- **CSRF:** todo pedido que muda algo (`POST`, `PUT`, `DELETE`) manda o código no cabeçalho `X-CSRFToken`. O [`src/api.js`](frontend/src/api.js) faz isso sozinho.
- **Erros:** um código HTTP e `{"erro": "mensagem"}`. `401` = não está logado, `403` = sem permissão (ou senha provisória), `404` = não encontrado, `409` = não deu por causa da situação atual (fila vazia, último local ativo, o próprio acesso), `422` = dados inválidos, com `{"erros": {"campo": "mensagem"}}` para o React mostrar cada erro embaixo do seu campo.

Comandos do frontend, sempre rodados de dentro de `frontend/`:

| Comando | O que faz |
|---|---|
| `npm run dev` | Modo de desenvolvimento (Vite), em http://localhost:5173/app/ |
| `npm run build` | Gera a versão final, otimizada, em `frontend/dist/` (a que o Flask entrega) |
| `npm test` | Roda os testes automáticos (Vitest) |
| `npm run test:watch` | Os testes, de novo a cada arquivo salvo |
| `npm run lint` | Procura erros comuns no código (ESLint) |

## Dependências

**Backend:** `backend/requirements.txt` tem o que o sistema precisa para rodar: Flask, Flask-SQLAlchemy, Flask-Migrate, Flask-Login, Flask-WTF e o Waitress (o servidor do `servidor.py`). `backend/requirements-dev.txt` acrescenta o **pytest** e o **pyflakes**, que só são usados no desenvolvimento.

**Frontend:** `frontend/package.json` lista o React e o React Router, e as ferramentas de desenvolvimento (Vite, ESLint, e para os testes Vitest, jsdom e Testing Library). O `package-lock.json` guarda as versões exatas instaladas, para todo mundo instalar igual.
