# Requisitos — nassauTickets

## Requisitos funcionais
| ID | Requisito |
|----|-----------|
| RF01 | O cliente (AC) emite senha SP, SG ou SE no totem, anonimamente. |
| RF02 | Numeração `YYMMDD-PPSQ`, sequência por tipo com reinício diário. |
| RF03 | O atendente (AA) chama a próxima senha obedecendo `[SP] → [SE|SG] → [SP] → [SE|SG]`. |
| RF04 | Qualquer guichê atende qualquer tipo de senha. |
| RF05 | O AA pode chamar novamente (áudio precedido por "Última chamada"), iniciar, finalizar e marcar "Não compareceu" (após 2 chamadas). |
| RF06 | O painel mostra as 5 últimas senhas chamadas, sem exibir a próxima; áudio com prioridade, sequencial e guichê. |
| RF07 | Expediente 07h–17h; ao fim, senhas na fila são descartadas. |
| RF08 | Relatórios diário e mensal (emitidas/atendidas total e por tipo, detalhado, tempo médio, auditoria). |
| RF09 | Login do atendente; perfil Gestor realiza cadastros e relatórios. |

## Requisitos não funcionais
| ID | Requisito |
|----|-----------|
| RNF01 Segurança | JWT, senhas com bcrypt, helmet, rate limit, consultas parametrizadas, CORS restrito. |
| RNF02 Disponibilidade | Painel/totem exibem aviso e mantêm último estado se o backend/BD falhar; API responde 503. |
| RNF03 Auditoria | Cada senha registra atendente, guichê e horários de chamadas, início e fim. |
| RNF04 Desempenho | Índices em `tickets(service_date,status,type,seq)`; painel por polling leve (2,5 s). |
| RNF05 Concorrência | Transação + `SELECT … FOR UPDATE` em `queue_state`; duas chamadas simultâneas nunca recebem a mesma senha. |
| RNF06 LGPD | Nenhum dado pessoal do cliente é coletado; só dados de login dos atendentes (minimização). |
| RNF07 Acessibilidade | Fonte legível, contraste, foco visível, `aria-live`, áudio, navegação por teclado, `prefers-reduced-motion`. |

## Regras de negócio
- RN01 SP tem maior prioridade; SG a menor; SE é "prioridade operacional" chamada após SP.
- RN02 Fila vazia → o sistema segue a ordem de prioridade para a próxima disponível.
- RN03 Duas chamadas sem comparecimento → senha `NAO_COMPARECEU`.
- RN04 Atendimentos iniciados devem ser encerrados pelo AA.
- RN05 Um atendente só mantém uma senha ativa por vez.

## Máquina de estados
`EMITIDA → AGUARDANDO → CHAMADA → CHAMADA_NOVAMENTE → EM_ATENDIMENTO → ATENDIDA`
Atalhos: `CHAMADA → EM_ATENDIMENTO`; `CHAMADA_NOVAMENTE → NAO_COMPARECEU`; `EMITIDA/AGUARDANDO → DESCARTADA` (fim do expediente).

## Desempenho dos atendimentos (indicadores)
Tempo médio de atendimento e de espera, taxa de não comparecimento (referência histórica ≈ 5%), vazão por tipo — todos no relatório do gestor.
