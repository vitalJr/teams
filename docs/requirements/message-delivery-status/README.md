# Status de envio das mensagens

> Proposta aprovada: **#7**. Prefixo de IDs: `DLV`. Fase: **1**.
> Status: **pronto para design e desenvolvimento**.

## 1. Visão geral

**Problema.** Sem internet, o botão de enviar fica carregando sem fim e o usuário não sabe se a mensagem foi enviada (lacuna G14).
**Objetivo.** A mensagem aparece na hora no chat, com estado visível (enviando, enviada ou falhou) e opção de tentar de novo, sem duplicar.
**Sucesso.**
- A mensagem aparece no chat em até 100 ms após tocar em enviar.
- Zero mensagens duplicadas por causa de novas tentativas.

## 2. Glossário

| Estado | Significado | Indicação |
|---|---|---|
| Enviando | Gravada localmente, aguardando confirmação do servidor. | Ícone de relógio |
| Enviada | Confirmada pelo servidor. | ✓ |
| Falhou | Sem confirmação em 15 segundos, ou rejeitada. | Ícone de alerta + "Toque para tentar de novo" |

## 3. Usuários e permissões

Sem mudanças.

## 4. Escopo

**Inclui:** envio otimista; estados; nova tentativa; apagar mensagem que falhou; o campo de texto limpa na hora e permite enviar várias mensagens em sequência.
**Fora do escopo:** guardar mensagens pendentes depois que o app é fechado (S-DLV-1); "entregue" e "lida" (ficam em [`presence-and-read-receipts`](../presence-and-read-receipts/README.md)).

## 5. Fluxos

1. O usuário toca em enviar. A bolha aparece com "enviando" e o campo é limpo.
2. O servidor confirma e a bolha passa a "enviada".
3. Alternativo: não há confirmação em 15 s. A bolha passa a "falhou". Ao tocar nela, o usuário escolhe "Tentar de novo" ou "Apagar".

## 6. Requisitos funcionais

**FR-DLV-001 — Envio otimista** (BR-DLV-001)
- Dado que digitei um texto válido, quando toco em enviar, então a bolha aparece imediatamente no fim do chat com o estado "enviando" e o campo fica vazio e pronto para outra mensagem.

**FR-DLV-002 — Confirmação**
- Dado uma mensagem "enviando", quando o servidor confirma, então ela passa a "enviada" e assume o horário do servidor.

**FR-DLV-003 — Falha e nova tentativa** (BR-DLV-002, BR-DLV-003)
- Dado que não há confirmação em 15 s, então a mensagem passa a "falhou".
- Dado uma mensagem "falhou", quando toco em "Tentar de novo", então ela volta a "enviando" com o **mesmo** id. Se o servidor já tinha recebido a primeira tentativa, então ela passa a "enviada" sem duplicar.
- Dado uma mensagem "falhou", quando toco em "Apagar", então ela some (só existia no aparelho).
- Dado que o servidor rejeitou por permissão (bloqueio, contato removido ou conta excluída), então ela passa a "falhou" com o motivo e sem a opção "Tentar de novo".

**FR-DLV-004 — Ordem**
- Dado várias mensagens enviadas em sequência sem internet, quando a conexão volta, então elas aparecem para o destinatário na ordem em que foram escritas.

## 7. Regras de negócio

- **BR-DLV-001.** O id da mensagem é gerado no aparelho no momento do envio e não muda em novas tentativas.
- **BR-DLV-002.** O tempo-limite para "falhou" é de 15 segundos sem confirmação.
- **BR-DLV-003.** Uma nova tentativa nunca cria uma segunda mensagem. Se o id já existe no servidor com o mesmo autor, a tentativa é tratada como sucesso.
- **BR-DLV-004.** Enquanto o app está aberto, as mensagens em "enviando" continuam sendo enviadas automaticamente quando a conexão volta, mesmo depois de marcadas como "falhou".

## 8. Dados

Nenhuma mudança no banco. O estado é mantido apenas no aparelho.

## 9. Erros e casos-limite

| Caso | Comportamento |
|---|---|
| App fechado com mensagens pendentes | Elas se perdem se não chegaram ao servidor (S-DLV-1). |
| Sair da conversa com pendentes | Continuam sendo enviadas enquanto o app estiver aberto. |
| Texto acima de 1000 caracteres | O campo não aceita mais caracteres (comportamento atual). |

## 10. Integrações

Realtime Database: a confirmação da escrita indica "enviada".

## 11. Requisitos não funcionais

- Os estados têm texto acessível: "enviando", "enviada" e "falha no envio, toque para tentar de novo".

## 12. Suposições

- S-DLV-1 (confirmada): mensagens pendentes não sobrevivem ao fechamento do app. A versão web do SDK do Firebase usada no Expo Go não guarda as escritas em disco.
- S-DLV-2 (confirmada): o tempo-limite de 15 segundos.

## 13. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-10 | Proposta #7 aprovada. |
| 2026-12-10 | Respostas finais ("confirmo tudo"): Q16 = A: S-DLV-1 e S-DLV-2 confirmadas. Documento pronto. |

## 14. Perguntas em aberto

Nenhuma. Todas as perguntas foram respondidas em 2026-12-10.
