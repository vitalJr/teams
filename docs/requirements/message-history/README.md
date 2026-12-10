# Histórico completo de mensagens

> Proposta aprovada: **#8**. Prefixo de IDs: `HIS`. Fase: **1**.
> Status: **pronto para design e desenvolvimento**.

## 1. Visão geral

**Problema.** Só as últimas 100 mensagens aparecem; as anteriores ficam inacessíveis (lacuna G12).
**Objetivo.** Carregar mensagens antigas sob demanda.
**Sucesso.** Todas as mensagens de uma conversa podem ser alcançadas rolando para cima.

## 2. Glossário

| Termo | Significado |
|---|---|
| Página | Bloco de mensagens carregado de uma vez. |
| Início da conversa | A primeira mensagem existente. |

## 3. Usuários e permissões

Sem mudanças: só os participantes leem.

## 4. Escopo

**Inclui:** carregar mais ao rolar até o topo; indicador de carregamento; marcador "Início da conversa".
**Fora do escopo:** busca dentro das mensagens; pular para uma data.

## 5. Fluxos

1. O chat abre com as 50 mensagens mais recentes.
2. O usuário rola até o topo e o app carrega as 50 anteriores, mantendo a posição de leitura.
3. Quando não há mais mensagens, aparece "Início da conversa".

## 6. Requisitos funcionais

**FR-HIS-001 — Carregar mensagens antigas** (BR-HIS-001, BR-HIS-002)
- Dado uma conversa com 230 mensagens, quando abro, então vejo as 50 mais recentes.
- Quando rolo até o topo, então aparece um indicador de carregamento e as 50 anteriores são adicionadas acima, sem a tela pular de posição.
- Dado que todas foram carregadas, então aparece "Início da conversa" e nenhum carregamento novo é disparado.
- Dado que o carregamento falha, então aparece "Não foi possível carregar mensagens antigas. Tocar para tentar de novo."

**FR-HIS-002 — Novas mensagens enquanto leio as antigas**
- Dado que estou lendo mensagens antigas e chega uma nova, então a tela não rola sozinha e aparece o botão "Novas mensagens ↓".
- Dado que estou no fim da conversa e chega uma mensagem, então a tela rola até ela.

## 7. Regras de negócio

- **BR-HIS-001.** O tamanho da página é de 50 mensagens, tanto na abertura quanto em cada carregamento adicional.
- **BR-HIS-002.** As mensagens antigas carregadas não ficam em tempo real; apenas as mais recentes são escutadas. Exceção: edição e exclusão de mensagens antigas ([`message-and-conversation-management`](../message-and-conversation-management/README.md)) também atualizam as mensagens já carregadas.
- **BR-HIS-003.** Para contatos removidos (Q7 = A) e contas excluídas, o histórico continua acessível em modo somente leitura.

## 8. Dados

Nenhuma mudança no modelo de dados. As consultas passam a ser paginadas pela chave da mensagem.

## 9. Erros e casos-limite

| Caso | Comportamento |
|---|---|
| Conversa com menos de 50 mensagens | Mostra todas e já exibe "Início da conversa". |
| Sem internet | Mensagem de erro com opção de tentar de novo (FR-HIS-001). |

## 10. Integrações

Apenas o Realtime Database.

## 11. Requisitos não funcionais

- Abrir uma conversa com 10.000 mensagens leva o mesmo tempo que abrir uma com 50: carrega só 1 página.

## 12. Suposições

- S-HIS-1 (confirmada): página de 50 mensagens (hoje são 100 fixas).

## 13. Ordem de implementação

> Agentes: **BA** = `business-analyst-senior` · **DADOS** = `data-architect-nosql-senior` · **UI** = `ui-designer-senior` · **MOB** = `dev-mobile-senior`.
> **RG** = fluxos essenciais que todo passo precisa manter funcionando, no Android e no iOS: entrar → abas (Conversas, Contatos, Pedidos, Conta) → abrir um chat → enviar mensagem → sair (aba Conta). **DM-n** = passo n da ordem do modelo de dados ([`data-model` §11](../../data-model/README.md)). Ordem entre funcionalidades: [índice §4.1](../README.md#41-ordem-de-implementação-da-fase-1).
> Regras do banco e app do mesmo passo são publicados juntos (data-model §9). Rollback padrão: reverter o commit do passo e, se o passo mudou `database.rules.json`, publicar a versão anterior das regras.

O STEP-SEC-03 entrega a consulta nova por `createdAt` (publicada junto com a regra de leitura), mas mantém a primeira página em 100 mensagens. A primeira página de 50 (BR-HIS-001 na abertura) é entregue no STEP-HIS-01, junto com "carregar mais antigas", para nenhuma mensagem ficar inacessível no meio do caminho.

| ID | Título | Escopo | Depende de | Agentes | Status |
|---|---|---|---|---|---|
| STEP-HIS-01 | Carregar mensagens antigas | FR-HIS-001, BR-HIS-001, BR-HIS-002, BR-HIS-003 | STEP-SEC-03 | UI, MOB | A fazer |
| STEP-HIS-02 | "Novas mensagens ↓" enquanto leio as antigas | FR-HIS-002 | STEP-HIS-01 | UI, MOB | A fazer |

### STEP-HIS-01 — Carregar mensagens antigas

- **Escopo:** a primeira página passa de 100 para 50 mensagens (`orderByChild('createdAt').limitToLast(50)`, BR-HIS-001 na abertura); ao chegar ao topo, carregar as 50 anteriores (paginação por `createdAt` e chave, DM-3) sem a tela pular; `HistoryEdge` com carregando, erro "Não foi possível carregar mensagens antigas. Tocar para tentar de novo." e "Início da conversa"; só a página mais recente fica em tempo real; conversa com menos de 50 já mostra "Início da conversa".
- **Depende de:** STEP-SEC-03 (consulta por `createdAt` permitida pelas regras).
- **Agentes:** UI (`HistoryEdge`), MOB.
- **O que deve continuar funcionando:** RG; separadores de data também entre páginas; mensagens novas chegam em tempo real.
- **Pronto quando:** numa conversa de teste com 230 mensagens, o chat abre com as 50 mais recentes e rolar até o topo 4 vezes alcança a primeira, sem duplicar nem pular mensagens com o mesmo `createdAt`; sem internet aparece o erro com nova tentativa.
- **Riscos e rollback:** só app. Rollback: reverter o commit (volta a mostrar só as 100 mais recentes, como no STEP-SEC-03).

### STEP-HIS-02 — "Novas mensagens ↓" enquanto leio as antigas

- **Escopo:** chegando mensagem enquanto o usuário não está no fim, a tela não rola e aparece `NewMessagesButton`; no fim, rola até a nova mensagem.
- **Depende de:** STEP-HIS-01. Se o STEP-DLV-01 já estiver pronto, a mensagem que eu envio sempre leva ao fim.
- **Agentes:** UI (`NewMessagesButton`), MOB.
- **O que deve continuar funcionando:** RG; STEP-HIS-01; zerar o contador com o chat aberto (STEP-UNR-02, se já entregue).
- **Pronto quando:** lendo mensagens antigas, uma mensagem recebida mostra o botão e não mexe na posição; tocar no botão leva ao fim.
- **Riscos e rollback:** só app. Rollback: reverter o commit.

## 14. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-10 | Proposta #8 aprovada. |
| 2026-12-10 | Respostas finais ("confirmo tudo"): Q16 = A: S-HIS-1 confirmada. Documento pronto. |
| 2026-12-10 | Adicionada a §13 "Ordem de implementação" (fase 1), alinhada ao data-model §11 e ao design. As seções seguintes foram renumeradas (14 e 15). Nenhuma regra de negócio foi alterada. |
| 2026-12-10 | Decisão do usuário: a primeira página de 50 (BR-HIS-001) passa do STEP-SEC-03 para o STEP-HIS-01, junto com "carregar mais antigas" (FR-HIS-001). Até lá o chat mantém 100 mensagens, para as mensagens 51–100 não ficarem inacessíveis. Nenhuma regra de negócio alterada. |

## 15. Perguntas em aberto

Nenhuma. Todas as perguntas foram respondidas em 2026-12-10.
