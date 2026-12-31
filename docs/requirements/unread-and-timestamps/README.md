# Não lidas, horários e badges

> Proposta aprovada: **#5**. Prefixo de IDs: `UNR`. Fase: **1**.
> Status: **pronto para design e desenvolvimento**.

## 1. Visão geral

**Problema.** O usuário não sabe quais conversas têm mensagens novas, quantos pedidos tem, nem quando cada mensagem foi enviada (lacuna G13).
**Objetivo.** Mostrar contadores de não lidas, badges nas abas, horários e o prefixo "Você:".
**Sucesso.**
- O contador de uma conversa zera em até 1 segundo depois que o chat é aberto.
- Todo item de conversa e toda mensagem mostram a data ou hora.

## 2. Glossário

| Termo | Significado |
|---|---|
| Mensagem não lida | Mensagem do outro participante com `createdAt` maior que o meu `lastReadAt` daquela conversa. |
| `lastReadAt` | Horário do servidor da última vez que vi a conversa aberta. |
| Badge | Número sobre uma aba ou um item. |

## 3. Usuários e permissões

Cada usuário lê e grava apenas o próprio `lastReadAt`.

## 4. Escopo

**Inclui:**
- contador por conversa;
- badge nas abas Conversas (conversas com não lidas) e Pedidos (pedidos recebidos);
- horário em cada mensagem e em cada conversa;
- separadores de data no chat;
- prefixo "Você:";
- ordenação dos pedidos.

**Fora do escopo:** marcar como não lida; número no ícone do app (fora do escopo, pois exige push no iOS); confirmação de leitura para o outro (fica em [`presence-and-read-receipts`](../presence-and-read-receipts/README.md)).

## 5. Fluxos

1. Chega uma mensagem de B. Em Conversas, o item de B sobe para o topo, em negrito, com o contador "1", e a aba Conversas mostra o badge "1".
2. O usuário abre o chat com B. O `lastReadAt` é atualizado, o contador some e o badge diminui.

## 6. Requisitos funcionais

**FR-UNR-001 — Contador por conversa** (BR-UNR-001, BR-UNR-002)
- Dado que B me enviou 3 mensagens depois do meu `lastReadAt`, então o item de B mostra "3" e o nome e a prévia ficam em negrito.
- Dado que são 120 não lidas, então mostra "99+".
- Dado que abro o chat de B, então o contador zera em até 1 segundo.
- Dado que estou com o chat de B aberto e chega uma mensagem, então ela já é considerada lida (o contador não aparece).
- Dado que envio uma mensagem, então ela nunca conta como não lida para mim.

**FR-UNR-002 — Badges nas abas** (BR-UNR-003)
- Dado que 2 conversas têm não lidas, então a aba Conversas mostra "2".
- Dado que tenho 4 pedidos recebidos, então a aba Pedidos mostra "4".
- Dado que o valor é 0, então o badge não aparece.

**FR-UNR-003 — Horários** (BR-UNR-004)
- Cada mensagem mostra a hora (HH:mm).
- Cada item de Conversas mostra a data da última mensagem no formato da BR-UNR-004.
- No chat, um separador mostra "Hoje", "Ontem" ou a data quando o dia muda entre duas mensagens.

**FR-UNR-004 — Prefixo "Você:"**
- Dado que a última mensagem da conversa é minha, então a prévia aparece como "Você: {texto}".

**FR-UNR-005 — Ordenação dos pedidos**
- Os pedidos recebidos e enviados aparecem do mais recente para o mais antigo.

## 7. Regras de negócio

- **BR-UNR-001.** Não lidas = quantidade de mensagens do outro participante com `createdAt` > `lastReadAt`. Sem `lastReadAt` (conversa antiga), todas as mensagens do outro contam como não lidas, mas a contagem só considera as mensagens carregadas (BR-UNR-002).
- **BR-UNR-002.** A contagem exibida tem limite de 99; acima disso mostra "99+".
- **BR-UNR-003.** O badge de Conversas conta **conversas** com pelo menos 1 não lida, não mensagens, exceto as arquivadas, que contam só na linha "Arquivadas" (BR-MSG-008, Q-MSG-7 = A, 2026-12-21). **A partir do STEP-MUT-01:** as silenciadas também não contam no número do ícone de conversas; o contador da linha delas continua ([mute-conversations](../mute-conversations/README.md) BR-MUT-004, 2026-12-31). O badge de Pedidos conta os pedidos recebidos pendentes, o mesmo número de "Recebidos (n)" (BR-REQ-010). Enquanto a expiração de 30 dias estiver adiada (decisão de 2026-12-14), todos os pendentes contam; o filtro de vencidos entregue no STEP-UNR-03 sai no STEP-REQ-01 e volta com o STEP-REQ-02 (backlog).
- **BR-UNR-004.** Formato da data nas listas, no fuso e no idioma do aparelho (pt-BR):
  - hoje: "14:05";
  - ontem: "Ontem";
  - de 2 a 6 dias atrás: dia da semana ("terça");
  - mais antigo: "05/11/2026".

  Nas mensagens, sempre "HH:mm" em 24 horas.
- **BR-UNR-005.** O `lastReadAt` é atualizado com o horário do servidor ao abrir o chat e a cada mensagem recebida enquanto o chat está aberto e o app em primeiro plano.

## 8. Dados

| Caminho | Mudança |
|---|---|
| `conversations/{uid}/{chatId}` | Novos campos: `lastSenderUid` (para "Você:") e `unreadCount` (número). |
| `chatReads/{chatId}/{uid}` (novo) | `lastReadAt` (horário do servidor, gravado só pelo dono). Fonte única de "lido até", usada também pela confirmação de leitura ([`presence-and-read-receipts`](../presence-and-read-receipts/README.md)). |

`unreadCount` é incrementado pelo remetente na mesma operação da mensagem e zerado pelo dono ao abrir o chat. As regras garantem que o remetente só soma +1 e que só o dono zera. O incremento usa a operação atômica de incremento do Realtime Database, para não perder valores. Em grupos, quem envia incrementa o contador de cada membro (até 19), na mesma operação. As chaves seguem o modelo de `chats` (Q11 = A; [`group-chats`](../group-chats/README.md) §8).

## 9. Erros e casos-limite

| Caso | Comportamento |
|---|---|
| Duas mensagens enviadas ao mesmo tempo | O contador chega a 2 (o incremento não pode perder valores). |
| Abrir o chat sem internet | O contador zera localmente e é sincronizado quando a conexão volta. |
| Mudar o fuso do aparelho | Os horários são reexibidos no novo fuso. |

## 10. Integrações

Apenas o Realtime Database.

## 11. Requisitos não funcionais

- O contador deve ser lido pelo leitor de tela, por exemplo: "Ana, 3 mensagens não lidas, última às 14:05".
- Testes de regra: um contato não consegue zerar ou alterar meu `lastReadAt`, nem somar mais de 1 por mensagem.

## 12. Suposições

- S-UNR-1 (confirmada): os formatos de data da BR-UNR-004.
- S-UNR-2 (confirmada): o badge de Conversas conta conversas, não mensagens.

## 13. Ordem de implementação

> Agentes: **BA** = `business-analyst-senior` · **DADOS** = `data-architect-nosql-senior` · **UI** = `ui-designer-senior` · **MOB** = `dev-mobile-senior`.
> **RG** = fluxos essenciais que todo passo precisa manter funcionando, no Android e no iOS: entrar → abas (Conversas, Contatos, Pedidos, Conta) → abrir um chat → enviar mensagem → sair (aba Conta). **DM-n** = passo n da ordem do modelo de dados ([`data-model` §11](../../data-model/README.md)). Ordem entre funcionalidades: [índice §4.1](../README.md#41-ordem-de-implementação-da-fase-1).
> Regras do banco e app do mesmo passo são publicados juntos (data-model §9). Rollback padrão: reverter o commit do passo e, se o passo mudou `database.rules.json`, publicar a versão anterior das regras.

A hora em cada mensagem e os separadores "Hoje"/"Ontem"/data no chat (parte de FR-UNR-003) já foram entregues no STEP-DSG-06 (commit 16a8c3a), assim como `src/lib/dates.ts`.

| ID | Título | Escopo | Depende de | Agentes | Status |
|---|---|---|---|---|---|
| STEP-UNR-01 | Datas e "Você:" na aba Conversas | FR-UNR-003 (listas), FR-UNR-004, BR-UNR-004 | STEP-GRP-02 | UI, MOB | Pronto (PR #30) |
| STEP-UNR-02 | Contador por conversa e badge de Conversas | FR-UNR-001, FR-UNR-002 (Conversas), BR-UNR-001, BR-UNR-002, BR-UNR-003 (1ª parte), BR-UNR-005 | STEP-GRP-02 | UI, MOB | Pronto (PR #31) |
| STEP-UNR-03 | Badge de Pedidos e ordem dos pedidos | FR-UNR-002 (Pedidos), FR-UNR-005, BR-UNR-003 (2ª parte) | — (STEP-DSG-05 já concluído) | UI, MOB | Pronto |

**Observação sobre `lastReadAt` na fase 1.** Pelo data-model (DM-4), na fase 1 "marcar como lida" zera `unreadCount` no resumo do dono (W17 sem `chatReads`); o registro de `lastReadAt` em `chatReads` entra na fase 3, junto com a confirmação de leitura (DM-10). O comportamento visível de FR-UNR-001 e da BR-UNR-005 (o contador zera ao abrir o chat e não aparece para mensagens recebidas com o chat aberto) é o mesmo; a regra de negócio não muda.

### STEP-UNR-01 — Datas e "Você:" na aba Conversas

- **Escopo:** cada item de Conversas mostra a data da última mensagem no formato da BR-UNR-004 ("14:05", "Ontem", "terça", "05/11/2026"), no fuso do aparelho; prévia "Você: {texto}" quando `lastSenderUid` é o usuário; lista ordenada por `updatedAt`.
- **Depende de:** STEP-GRP-02 (`lastSenderUid` e `updatedAt` do servidor no resumo).
- **Agentes:** UI (confere com `docs/design/design-refresh/screens.md`), MOB (formatação em `src/lib/dates.ts` com testes unitários das 4 faixas e da virada de dia).
- **O que deve continuar funcionando:** RG; estados da aba Conversas (STEP-DSG-05); avatar e corte do nome com "…".
- **Pronto quando:** testes unitários cobrem hoje, ontem, 2 e 6 dias atrás e 7 dias atrás; teste manual mostra "Você:" só nas conversas em que a última mensagem é minha.
- **Riscos e rollback:** só app. Rollback: reverter o commit.

### STEP-UNR-02 — Contador por conversa e badge de Conversas

- **Escopo:** contador no item (até "99+"), nome e prévia em negrito com não lidas; badge na aba Conversas com o número de **conversas** com não lidas (S-UNR-2); zerar ao abrir o chat e a cada mensagem recebida com o chat aberto e o app em primeiro plano; mensagens próprias nunca contam; zerar sem internet localmente e sincronizar depois; leitura acessível "Ana, 3 mensagens não lidas, última às 14:05".
- **Depende de:** STEP-GRP-02 (incremento e zeragem de `unreadCount`). Recomendado depois do STEP-UNR-01 (mesma tela).
- **Agentes:** UI, MOB.
- **O que deve continuar funcionando:** RG; datas e "Você:" do STEP-UNR-01; abrir o chat pela aba Conversas e pela aba Contatos.
- **Pronto quando:** com duas contas, 3 mensagens enviadas geram "3" e badge "1"; abrir o chat zera em até 1 s; duas mensagens simultâneas resultam em "2"; 120 mensagens mostram "99+".
- **Riscos e rollback:** só app (as regras já vieram no STEP-GRP-02). Rollback: reverter o commit.

### STEP-UNR-03 — Badge de Pedidos e ordem dos pedidos

- **Escopo:** badge na aba Pedidos com a quantidade de pedidos recebidos pendentes e não vencidos (o mesmo número de "Recebidos (n)", BR-REQ-010); badge oculto quando é 0; pedidos do mais recente para o mais antigo.
- **Depende de:** nada novo (usa `contactRequests` como está e o `Badge` do STEP-DSG-05). Pode começar já, em paralelo com os passos de dados.
- **Agentes:** UI, MOB.
- **O que deve continuar funcionando:** RG; aceitar e recusar pedidos; estados da aba Pedidos.
- **Pronto quando:** com 4 pedidos recebidos o badge mostra "4"; ao aceitar um, mostra "3"; com 0 some; a ordem segue `createdAt` decrescente.
- **Riscos e rollback:** só app. Rollback: reverter o commit.

## 14. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-10 | Proposta #5 aprovada. |
| 2026-12-10 | Respostas finais ("confirmo tudo"): Q11 = A e Q16 = A: S-UNR-1 e S-UNR-2 confirmadas. Documento pronto. |
| 2026-12-10 | Questões do design (rodada 1): badge de Pedidos alinhado à BR-REQ-010. |
| 2026-12-10 | Revisão do modelo de dados: BA-11 confirmado: `lastReadAt` fica só em `chatReads`. |
| 2026-12-10 | Adicionada a §13 "Ordem de implementação" (fase 1), alinhada ao data-model §11 e ao design. As seções seguintes foram renumeradas (14 e 15). Nenhuma regra de negócio foi alterada. |
| 2026-12-14 | Expiração de pedidos adiada (contact-requests, decisão do usuário): BR-UNR-003 passa a contar todos os pedidos recebidos pendentes; o filtro de 30 dias do STEP-UNR-03 (concluído) é retirado no STEP-REQ-01. |

## 15. Perguntas em aberto

Nenhuma. Todas as perguntas foram respondidas em 2026-12-10.
