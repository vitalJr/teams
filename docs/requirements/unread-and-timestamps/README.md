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
- **BR-UNR-003.** O badge de Conversas conta **conversas** com pelo menos 1 não lida, não mensagens. O badge de Pedidos conta os pedidos recebidos pendentes e não vencidos, o mesmo número de "Recebidos (n)" (BR-REQ-010).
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

## 13. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-10 | Proposta #5 aprovada. |
| 2026-12-10 | Respostas finais ("confirmo tudo"): Q11 = A e Q16 = A: S-UNR-1 e S-UNR-2 confirmadas. Documento pronto. |
| 2026-12-10 | Questões do design (rodada 1): badge de Pedidos alinhado à BR-REQ-010. |
| 2026-12-10 | Revisão do modelo de dados: BA-11 confirmado: `lastReadAt` fica só em `chatReads`. |

## 14. Perguntas em aberto

Nenhuma. Todas as perguntas foram respondidas em 2026-12-10.
