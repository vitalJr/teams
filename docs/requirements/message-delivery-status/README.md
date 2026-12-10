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

## 13. Ordem de implementação

> Agentes: **BA** = `business-analyst-senior` · **DADOS** = `data-architect-nosql-senior` · **UI** = `ui-designer-senior` · **MOB** = `dev-mobile-senior`.
> **RG** = fluxos essenciais que todo passo precisa manter funcionando, no Android e no iOS: entrar → abas (Conversas, Contatos, Pedidos, Conta) → abrir um chat → enviar mensagem → sair (aba Conta). **DM-n** = passo n da ordem do modelo de dados ([`data-model` §11](../../data-model/README.md)). Ordem entre funcionalidades: [índice §4.1](../README.md#41-ordem-de-implementação-da-fase-1).
> Regras do banco e app do mesmo passo são publicados juntos (data-model §9). Rollback padrão: reverter o commit do passo e, se o passo mudou `database.rules.json`, publicar a versão anterior das regras.

| ID | Título | Escopo | Depende de | Agentes | Status |
|---|---|---|---|---|---|
| STEP-DLV-01 | Envio otimista com estados "enviando" e "enviada" | FR-DLV-001, FR-DLV-002, FR-DLV-004, BR-DLV-001, BR-DLV-004 | STEP-SEC-03, STEP-GRP-02 | UI, MOB | A fazer |
| STEP-DLV-02 | Falha, nova tentativa sem duplicar e apagar | FR-DLV-003, BR-DLV-002, BR-DLV-003 | STEP-DLV-01 | UI, MOB | A fazer |

Sem mudança no banco (§8): a leitura de uma mensagem por id, usada para confirmar uma nova tentativa, já vem nas regras do STEP-SEC-03.

### STEP-DLV-01 — Envio otimista com estados "enviando" e "enviada"

- **Escopo:** id da mensagem gerado no aparelho no momento do envio; a bolha aparece na hora com "enviando" (relógio) e o campo é limpo e liberado para a próxima mensagem; ao confirmar, passa a "enviada" (✓) com o horário do servidor; pendentes continuam sendo enviadas ao voltar a conexão, na ordem em que foram escritas, mesmo saindo da conversa (enquanto o app estiver aberto); textos acessíveis dos estados.
- **Depende de:** STEP-SEC-03 (regras de criação de mensagem) e STEP-GRP-02 (operação de envio com o resumo chaveado por `chatId`), para não refazer o envio duas vezes.
- **Agentes:** UI (estados na `MessageBubble`), MOB.
- **O que deve continuar funcionando:** RG; agrupamento, hora e separadores do chat (STEP-DSG-06); resumo e contador atualizados a cada envio (STEP-GRP-02); limite de 1000 caracteres.
- **Pronto quando:** a bolha aparece em até 100 ms; em modo avião, 3 mensagens seguidas chegam ao outro na ordem certa quando a conexão volta.
- **Riscos e rollback:** só app. Rollback: reverter o commit (volta ao envio com botão carregando).

### STEP-DLV-02 — Falha, nova tentativa sem duplicar e apagar

- **Escopo:** "falhou" após 15 s sem confirmação ou em rejeição; tocar na bolha oferece "Tentar de novo" (mesmo id; se já existe no servidor com o mesmo autor, vira "enviada") e "Apagar" (some do aparelho); rejeição por permissão mostra o motivo, sem "Tentar de novo".
- **Depende de:** STEP-DLV-01.
- **Agentes:** UI (estado de falha e menu de ações, `chat-light-failed*.png`), MOB.
- **O que deve continuar funcionando:** RG; tudo do STEP-DLV-01.
- **Pronto quando:** nova tentativa após uma primeira gravação que chegou ao servidor não cria mensagem duplicada (teste com o emulador desligado e religado); "Apagar" não grava nada no banco.
- **Riscos e rollback:** só app. Rollback: reverter o commit (fica o STEP-DLV-01).

## 14. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-10 | Proposta #7 aprovada. |
| 2026-12-10 | Respostas finais ("confirmo tudo"): Q16 = A: S-DLV-1 e S-DLV-2 confirmadas. Documento pronto. |
| 2026-12-10 | Adicionada a §13 "Ordem de implementação" (fase 1), alinhada ao data-model §11 e ao design. As seções seguintes foram renumeradas (14 e 15). Nenhuma regra de negócio foi alterada. |

## 15. Perguntas em aberto

Nenhuma. Todas as perguntas foram respondidas em 2026-12-10.
