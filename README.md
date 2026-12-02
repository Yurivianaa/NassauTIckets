# nassauTickets

Sistema de controle de atendimento (senhas) para um Laboratório de Análises Clínicas.

## Descrição e objetivo
Totem para emissão de senhas (SP/SG/SE), painel de chamadas com áudio, terminal do atendente com fila priorizada e área do gestor com relatórios e auditoria. Projeto acadêmico (UNINASSAU) para consolidar Web, React, Git/GitHub e documentação.

## Membros
| Nome | Matrícula | Papel |
|------|-----------|-------|
| **Willams Yuri Viana Amorim** | **01902333** | Scrum Master / Documentador / Desenvolvedor / Testador |

## Tecnologias
- **Frontend:** React 19 + Vite + React Router
- **Backend:** Node.js 22 LTS + Express — escolhido por usar a mesma linguagem do frontend, ser leve e já suportado pela infraestrutura do laboratório
- **Banco:** MySQL 8.0

## Arquitetura
```
Totem / Painel / Atendente / Gestor (React)  ──REST/JSON──▶  API Express  ──▶  MySQL 8
```
Os agentes: **AS** = API; **AA** = página Atendimento; **AC** = Totem e Painel.
Detalhes de requisitos, regras e estados em [`docs/requirements/requisitos.md`](docs/requirements/requisitos.md).

## Instalação e execução
Pré-requisitos: Node.js 22+, Docker (ou MySQL 8 local com o banco `nassau_tickets`).

```bash
# 1) Banco de dados
docker compose up -d

# 2) Backend
cd backend
cp .env.example .env        # ajuste se necessário
npm install
npm run setup               # cria tabelas e o gestor (admin / admin123)
npm run dev                 # http://localhost:3000/api

# 3) Frontend (outro terminal)
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

### Configuração (`backend/.env`)
| Variável | Descrição |
|----------|-----------|
| `DB_*` | Conexão com o MySQL |
| `JWT_SECRET` | Segredo dos tokens (troque em produção) |
| `ENFORCE_HOURS` | `true` restringe emissão/chamada a 07h–17h (padrão `false` para facilitar testes) |
| `ADMIN_USER` / `ADMIN_PASSWORD` | Gestor criado pelo `npm run setup` |

### Como usar
1. `/` Totem: emita senhas. 2. `/painel`: clique em **Ativar áudio** e deixe aberto. 3. `/login` (admin / admin123, informe o guichê) → **Chamar próxima**, **Chamar novamente**, **Iniciar**, **Finalizar** ou **Não compareceu**. 4. `/gestor`: relatórios diário/mensal e cadastro de atendentes.

## Decisões técnicas
- **Concorrência:** a chamada roda em transação com `SELECT … FOR UPDATE` na linha `queue_state`; chamadas simultâneas são serializadas e nunca recebem a mesma senha.
- **Prioridade:** `[SP] → [SE|SG] → [SP] → [SE|SG]`, alternando SE e SG e pulando filas vazias.
- **Falhas:** a API devolve 503; o painel mantém a última chamada em cache com aviso, o totem orienta procurar a recepção e o atendente fica bloqueado até a volta da conexão.
- **LGPD:** o cliente é anônimo; nenhum dado pessoal é armazenado.
- **Estado extra `DESCARTADA`:** senhas que sobram no fim do expediente.
- **5% sem atendimento:** é tratado como métrica (taxa de "não compareceu" no relatório), pois depende do comportamento real do cliente.

## Branches
- `main`: versão estável/entregue.
- `dev`: desenvolvimento; tudo entra aqui primeiro e depois é integrado à `main` por merge.

```bash
git checkout -b dev && git push -u origin dev
# ... commits na dev ...
git checkout main && git merge dev --no-ff -m "merge: integra dev na main" && git push
```

## Licença
MIT — veja [LICENSE](LICENSE).
