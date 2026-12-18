# Status de envio das mensagens

> Proposta aprovada: **#7**. Prefixo de IDs: `DLV`. Fase: **1**.
> Status: STEP-DLV-01, STEP-DLV-02 e STEP-DLV-03 **prontos** (fase 1 de status de envio concluída). Limitações aceitas: L-DLV-1 a L-DLV-3 (§11). Limitação conhecida L-DLV-4 (emojis no texto, 2026-12-18).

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

| Termo | Significado |
|---|---|
| Mensagem pendente | Mensagem do usuário ainda sem confirmação do servidor ("enviando" ou, a partir do STEP-DLV-02, "falhou"). |
| Sair da conta | Encerrar a sessão (botão "Sair" da aba Conta ou das telas de perfil). **Não** é o mesmo que sair da conversa (voltar da tela do chat). |
| Texto devolvido | Texto da **última** mensagem pendente escrita numa conversa, guardado só na memória do app ao sair da conta e colocado de volta no campo de texto daquela conversa quando o mesmo usuário a abre de novo. |

## 3. Usuários e permissões

Sem mudanças.

## 4. Escopo

**Inclui:** envio otimista; estados; nova tentativa; apagar mensagem que falhou; o campo de texto limpa na hora e permite enviar várias mensagens em sequência; mensagens pendentes ao sair da conta voltam ao campo de texto da conversa (FR-DLV-005, STEP-DLV-03).
**Fora do escopo:** guardar mensagens pendentes depois que o app é fechado (S-DLV-1); "entregue" e "lida" (ficam em [`presence-and-read-receipts`](../presence-and-read-receipts/README.md)).

## 5. Fluxos

1. O usuário toca em enviar. A bolha aparece com "enviando" e o campo é limpo.
2. O servidor confirma e a bolha passa a "enviada".
3. Alternativo: não há confirmação em 15 s. A bolha passa a "falhou". Ao tocar nela, o usuário escolhe "Tentar de novo" ou "Apagar".
4. Alternativo (STEP-DLV-03): o usuário sai da conta com mensagens pendentes. A saída acontece normalmente, sem bloqueio nem aviso. As pendentes não são enviadas; o texto da última pendente de cada conversa é guardado na memória do app. Quando o mesmo usuário entra de novo (sem fechar o app) e abre aquela conversa, o texto já está no campo, sem aviso; ele decide se envia ou apaga.

## 6. Requisitos funcionais

**FR-DLV-001 — Envio otimista** (BR-DLV-001)
- Dado que digitei um texto válido, quando toco em enviar, então a bolha aparece imediatamente no fim do chat com o estado "enviando" e o campo fica vazio e pronto para outra mensagem.
- Limitação conhecida **L-DLV-1** (aceita pelo usuário em 2026-12-11): no Android, se o toque em enviar chega enquanto o teclado ainda está entregando letras, a mensagem pode sair dividida em duas ou sem algumas letras. Só foi reproduzido com digitação automatizada; digitação rápida normal não é afetada. Não há correção prevista, porque a única correção completa seria não limpar o campo na hora, o que contraria este requisito.

**FR-DLV-002 — Confirmação**
- Dado uma mensagem "enviando", quando o servidor confirma, então ela passa a "enviada" e assume o horário do servidor.

**FR-DLV-003 — Falha e nova tentativa** (BR-DLV-002, BR-DLV-003)
- Dado que não há confirmação em 15 s, então a mensagem passa a "falhou".
- Dado uma mensagem "falhou", quando toco em "Tentar de novo", então ela volta a "enviando" com o **mesmo** id. Se o servidor já tinha recebido a primeira tentativa, então ela passa a "enviada" sem duplicar.
- Dado uma mensagem "falhou" que ainda está guardada no aparelho (não saiu para o servidor), quando toco nela, então vejo "Tentar de novo" e "Apagar"; quando toco em "Apagar", então ela some e nunca chega ao contato, nem quando a conexão volta (BR-DLV-010).
- Dado uma mensagem "falhou" que já saiu do aparelho e ainda não teve resposta do servidor (a conexão caiu sem o app perceber), quando toco nela, então vejo só "Tentar de novo" e "Cancelar", sem "Apagar" (BR-DLV-011).
- Dado essa mesma mensagem, quando toco em "Tentar de novo", então ela volta a "enviando", o prazo de 15 s recomeça e nada é gravado de novo; quando o servidor responde, ela passa a "enviada" ou, se recusada, a "falhou" com o motivo (BR-DLV-011).
- Dado que a mensagem foi recusada pelo servidor, quando toco nela, então posso "Apagar" (some do aparelho).
- Dado que estou sem conexão com 3 mensagens guardadas ("a", "b", "c") e apago "b", quando a conexão volta, então o contato recebe "a" e depois "c", nessa ordem (FR-DLV-004, BR-DLV-010).
- Dado que o servidor rejeitou por permissão (bloqueio, contato removido ou conta excluída), então ela passa a "falhou" com o motivo e sem a opção "Tentar de novo".

**FR-DLV-004 — Ordem**
- Dado várias mensagens enviadas em sequência sem internet, quando a conexão volta, então elas aparecem para o destinatário na ordem em que foram escritas.

**FR-DLV-005 — Mensagens pendentes ao sair da conta** (BR-DLV-005 a BR-DLV-009) — *STEP-DLV-03.*
Como usuário, quero sair da conta mesmo com mensagens ainda enviando e encontrar o texto delas no campo quando voltar à conversa, para decidir se envio ou apago, sem perder o que escrevi.
- Dado que tenho mensagens pendentes, quando saio da conta, então a saída acontece sem bloqueio e sem aviso, e essas mensagens não são enviadas depois (BR-DLV-005).
- Dado que saí com mensagens pendentes na conversa X, quando entro de novo com a **mesma** conta e abro a conversa X, então o campo de texto já contém o texto da última delas, nenhuma aparece como bolha e nenhum aviso é mostrado (BR-DLV-006).
- Dado que saí com mensagens pendentes na conversa X e o contato foi removido ou bloqueado, quando abro X (somente leitura), então o texto devolvido é descartado sem aviso e não volta mais (BR-DLV-006).
- Dado que havia 3 mensagens pendentes na conversa X ("oi", "tudo bem?", "me liga"), quando abro X depois de entrar de novo, então o campo contém só "me liga"; "oi" e "tudo bem?" são descartadas sem aviso (BR-DLV-006).
- Dado que havia pendentes nas conversas X e Y, quando abro X, então só o texto de X aparece; o de Y espera até eu abrir Y (BR-DLV-006).
- Dado que o texto foi devolvido ao campo, quando apago o texto ou envio, então ele não volta mais (BR-DLV-006); quando saio da conversa sem enviar, então o texto se perde, como qualquer texto digitado (BR-DLV-006).
- Dado que outra pessoa entra no mesmo aparelho com outra conta, quando ela abre qualquer conversa, então nunca vê o texto devolvido da primeira conta (BR-DLV-007).
- Dado que uma mensagem pendente chegou ao servidor antes da saída (a confirmação só não voltou), quando abro a conversa, então o texto dela não é devolvido e o campo fica vazio (BR-DLV-008).
- Dado que tenho mensagens pendentes, quando apenas volto da tela do chat (sem sair da conta), então elas continuam sendo enviadas como hoje (BR-DLV-004, BR-DLV-009).
- Dado que estou sem conexão ao abrir a conversa X, quando há texto devolvido, então ele vai para o campo sem a conferência no servidor (BR-DLV-008, S-DLV-3).
- Dado que o app é fechado depois de sair da conta, quando ele é aberto de novo, então não há texto devolvido: nada foi guardado no aparelho (BR-DLV-007).
- Dado que a conta é excluída, então o texto devolvido é descartado (BR-DLV-005). *Adiado: verificado quando a exclusão de conta existir ([account-deletion](../account-deletion/README.md) FR-DEL-001).*

## 7. Regras de negócio

- **BR-DLV-001.** O id da mensagem é gerado no aparelho no momento do envio e não muda em novas tentativas.
- **BR-DLV-002.** O tempo-limite para "falhou" é de 15 segundos sem confirmação.
- **BR-DLV-003.** Uma nova tentativa nunca cria uma segunda mensagem. Se o id já existe no servidor com o mesmo autor, a tentativa é tratada como sucesso.
- **BR-DLV-004.** Enquanto o app está aberto, as mensagens em "enviando" continuam sendo enviadas automaticamente quando a conexão volta, mesmo depois de marcadas como "falhou", **exceto as apagadas** (BR-DLV-010).
- **BR-DLV-010.** Enquanto o app está sem conexão, as mensagens ficam guardadas na memória do app e só saem para o servidor quando a conexão volta, na ordem em que foram escritas (FR-DLV-004). "Apagar" remove a mensagem guardada: ela nunca é enviada e nada é gravado no banco. Não muda nada visível do STEP-DLV-01 (Q-DLV-9 = A).
- **BR-DLV-011.** Uma mensagem que já saiu do aparelho e ainda não teve resposta do servidor não pode ser apagada: o menu mostra só "Tentar de novo" e "Cancelar" (fecha o menu). "Tentar de novo" nesse caso só volta a bolha para "enviando" e recomeça os 15 s, sem gravar de novo nem criar outra mensagem (BR-DLV-003). Quando o servidor responde: confirmada → "enviada"; recusada → S-DLV-8, e a partir daí "Apagar" aparece (Q-DLV-10 = A). Exemplo: o Wi-Fi cai sem o app perceber, "oi" fica "falhou" após 15 s → só "Tentar de novo"/"Cancelar"; a conexão volta → "oi" vira "enviada".
- **BR-DLV-005.** Sair da conta nunca é bloqueado nem precedido de aviso por causa de mensagens pendentes. Vale para toda forma de sair da conta (aba Conta, telas de perfil incompleto ou com erro); na exclusão de conta o texto é descartado (**adiado**: a exclusão de conta ainda não existe; será feito junto com [account-deletion](../account-deletion/README.md) FR-DEL-001, decisão "2A" de 2026-12-11). No momento da saída, todas as mensagens pendentes do usuário ("enviando" e "falhou") deixam de ser enviadas e, para cada conversa, só o texto da **última** pendente escrita é guardado como texto devolvido, por conta e conversa (`uid` + `chatId`); as demais são descartadas sem aviso. Exemplo: 2 pendentes em X ("a", "b") e 1 em Y ("c") → X guarda "b", Y guarda "c". (A confirmação de saída da fase 2, BR-ACS-005, continua valendo; ela não menciona pendentes.)
- **BR-DLV-006.** O texto devolvido de uma conversa é colocado no campo de texto quando o **mesmo** usuário abre aquela conversa pela primeira vez depois de entrar de novo; nesse momento o campo está sempre vazio (o campo não guarda texto entre aberturas do chat). É usado uma única vez: depois de colocado no campo, deixa de existir como texto devolvido e é tratado como qualquer texto digitado (se o usuário sair da conversa sem enviar, ele se perde; Q-DLV-4 = A). Se a conversa estiver somente leitura (contato removido, bloqueio, conta excluída), o texto devolvido é descartado sem aviso (Q-DLV-6 = A). Nenhum aviso é mostrado quando o texto volta ao campo (Q-DLV-7 = B).
- **BR-DLV-007.** O texto devolvido pertence só à conta que o escreveu. Nenhuma outra conta que entre no mesmo aparelho o vê. Fica **só na memória do app**, nunca gravado no aparelho nem no banco; fechar o app o apaga (igual à S-DLV-1; Q-DLV-1 = A). É a única exceção à limpeza de dados ao sair da BR-ACS-005 (Q-DLV-2 = A). Nunca é registrado em log.
- **BR-DLV-008.** Antes de devolver, o app confere no servidor, pelo id, a mensagem guardada (Q-DLV-5 = A). Se ela já existe com o mesmo autor, não é devolvida e o campo fica vazio. Como as gravações são aplicadas na ordem (FR-DLV-004), se a última chegou, as anteriores também chegaram. Sem conexão na hora da conferência, o texto vai para o campo sem conferir e o usuário decide (S-DLV-3).
- **BR-DLV-009.** Sair da conversa (voltar da tela do chat) **não** é sair da conta: as pendentes continuam sendo enviadas enquanto o app estiver aberto (BR-DLV-004), sem texto devolvido.

## 8. Dados

Nenhuma mudança no banco. O estado é mantido apenas no aparelho.

## 9. Erros e casos-limite

| Caso | Comportamento |
|---|---|
| App fechado com mensagens pendentes | Elas se perdem se não chegaram ao servidor (S-DLV-1). |
| Sair da conversa com pendentes | Continuam sendo enviadas enquanto o app estiver aberto. |
| Texto acima de 1000 caracteres | O campo não aceita mais caracteres (comportamento atual). |
| Sair da conta com pendentes | Até o STEP-DLV-03: descartadas sem aviso (comportamento provisório do STEP-DLV-01). A partir do STEP-DLV-03: viram texto devolvido (FR-DLV-005). |
| Outra conta entra no mesmo aparelho | Não vê o texto devolvido da conta anterior (BR-DLV-007). |
| Sem conexão, aba Conversas | O resumo e o contador só mudam quando a mensagem é enviada. Limitação aceita L-DLV-2. |
| Toque em enviar enquanto o teclado ainda entrega letras (Android) | Limitação conhecida L-DLV-1: a mensagem pode sair dividida ou sem letras. Aceita. |

## 10. Integrações

Realtime Database: a confirmação da escrita indica "enviada".

## 11. Requisitos não funcionais

- Os estados têm texto acessível: "enviando", "enviada" e "falha no envio, toque para tentar de novo".
- Privacidade (AGENTS.md §14, LGPD): o texto devolvido é conteúdo de mensagem; fica só na memória do app, nunca em disco nem em log (BR-DLV-007).

**Limitações conhecidas**
- **L-DLV-1** (aceita em 2026-12-11, decisão 2 = A): no Android, um toque em enviar que chega enquanto o teclado ainda entrega letras pode dividir a mensagem em duas ou perder letras. Reproduzido só com digitação automatizada. Sem correção prevista (ver FR-DLV-001).
- **L-DLV-2** (aceita em 2026-12-11, resposta "2A"): consequência da fila do app (BR-DLV-010). Sem conexão, a aba Conversas não mostra a mensagem ainda não enviada como última mensagem da conversa; o resumo (última mensagem, hora) e o contador de não lidas do contato só são atualizados quando a mensagem é de fato enviada. A bolha "enviando"/"falhou" continua aparecendo na hora dentro do chat. Exemplo: em modo avião, enviar "oi" → no chat aparece "oi" com relógio; em Conversas o resumo continua com a mensagem anterior; ao voltar a conexão, o resumo passa a "oi".
- **L-DLV-3** (aceita em 2026-12-11, resposta "1A"): enquanto o modo somente leitura da conversa ("Vocês não são mais contatos.", sem campo de envio) não existir ([contact-management](../contact-management/README.md) FR-CON-001 e FR-CON-004, fase 2), a conversa com um contato removido continua mostrando o campo de texto. O texto devolvido já é descartado nesse caso (BR-DLV-006). Quando o modo somente leitura for implementado, o campo some, como pede a FR-CON-001; nenhuma mudança é necessária aqui.
- **L-DLV-4** (registrada em 2026-12-18, sem correção prevista): emojis vêm do teclado do aparelho e são texto comum (não há filtro). O limite de 1000 é contado em unidades UTF-16 no campo (`maxLength`), no contador "962/1000" e na validação (`MessageTextSchema`): 😀 conta 2 e 👨‍👩‍👧 conta 8; a senha, ao contrário, conta um emoji como 1. Riscos não verificados no aparelho: (a) ao chegar a 1000, o campo pode cortar um emoji no meio; (b) a regra do banco pode contar o tamanho de outro jeito que o app (o app nunca é mais permissivo que a contagem UTF-16, mas um teste de regras com emojis perto de 1000 confirmaria). Busca: acentos e o seletor de variação U+FE0F são removidos dos dois lados, então buscar com emoji funciona. Se algum dia for corrigido, volta para a analista.

## 12. Suposições

- S-DLV-1 (confirmada): mensagens pendentes não sobrevivem ao fechamento do app. A versão web do SDK do Firebase usada no Expo Go não guarda as escritas em disco.
- S-DLV-2 (confirmada): o tempo-limite de 15 segundos.
- S-DLV-4 a S-DLV-6 (confirmadas em 2026-12-11, resposta 6 = A): (4) "sair" na decisão 1 = sair da conta; sair da conversa continua enviando (BR-DLV-009); (5) vale para toda forma de sair da conta, exceto exclusão de conta, em que o texto é descartado (BR-DLV-005); (6) mensagens em "falhou" são tratadas como as em "enviando" (BR-DLV-005).
- **S-DLV-7 (técnica, 2026-12-11):** a conferência por id da BR-DLV-003 só é feita quando não há gravação daquele id ainda sem resposta do servidor, porque a leitura pode devolver a própria gravação local não confirmada e dar um falso "enviada".
- **S-DLV-8 (técnica, 2026-12-11):** quando o servidor rejeita por permissão, o app primeiro confere a mensagem por id: se ela existe com o `senderUid` do usuário (o reenvio automático de uma gravação que já tinha chegado é rejeitado pela regra de criação), ela passa a "enviada"; senão, "falhou" com o motivo e sem "Tentar de novo" (FR-DLV-003).
- **S-DLV-9 (técnica, 2026-12-11):** para a BR-DLV-006, enquanto o modo somente leitura não existir, "conversa somente leitura" = o outro participante **não está na minha lista de contatos** (cobre contato removido e bloqueio). Quando a fase 2 criar o modo somente leitura, a BR-DLV-006 passa a usar o mesmo critério dele.
- **S-DLV-3 (confirmada em 2026-12-11):** se não houver conexão quando a conversa é aberta, o texto devolvido é colocado no campo sem a conferência da BR-DLV-008 (o usuário decide; risco de duplicar só se a mensagem tinha chegado ao servidor).

## 13. Ordem de implementação

> Agentes: **BA** = `business-analyst-senior` · **DADOS** = `data-architect-nosql-senior` · **UI** = `ui-designer-senior` · **MOB** = `dev-mobile-senior`.
> **RG** = fluxos essenciais que todo passo precisa manter funcionando, no Android e no iOS: entrar → abas (Conversas, Contatos, Pedidos, Conta) → abrir um chat → enviar mensagem → sair (aba Conta). **DM-n** = passo n da ordem do modelo de dados ([`data-model` §11](../../data-model/README.md)). Ordem entre funcionalidades: [índice §4.1](../README.md#41-ordem-de-implementação-da-fase-1).
> Regras do banco e app do mesmo passo são publicados juntos (data-model §9). Rollback padrão: reverter o commit do passo e, se o passo mudou `database.rules.json`, publicar a versão anterior das regras.

| ID | Título | Escopo | Depende de | Agentes | Status |
|---|---|---|---|---|---|
| STEP-DLV-01 | Envio otimista com estados "enviando" e "enviada" | FR-DLV-001, FR-DLV-002, FR-DLV-004, BR-DLV-001, BR-DLV-004 | STEP-SEC-03, STEP-GRP-02 | UI, MOB | Pronto |
| STEP-DLV-02 | Falha, nova tentativa sem duplicar e apagar | FR-DLV-003, BR-DLV-002, BR-DLV-003, BR-DLV-004, BR-DLV-010, BR-DLV-011 | STEP-DLV-01 | UI, MOB | Pronto |
| STEP-DLV-03 | Mensagens pendentes ao sair da conta voltam ao campo | FR-DLV-005, BR-DLV-005 a BR-DLV-009 | STEP-DLV-02 | MOB | Pronto |

Sem mudança no banco (§8): a leitura de uma mensagem por id, usada para confirmar uma nova tentativa, já vem nas regras do STEP-SEC-03.

### STEP-DLV-01 — Envio otimista com estados "enviando" e "enviada"

- **Escopo:** id da mensagem gerado no aparelho no momento do envio; a bolha aparece na hora com "enviando" (relógio) e o campo é limpo e liberado para a próxima mensagem; ao confirmar, passa a "enviada" (✓) com o horário do servidor; pendentes continuam sendo enviadas ao voltar a conexão, na ordem em que foram escritas, mesmo saindo da conversa (enquanto o app estiver aberto); textos acessíveis dos estados.
- **Depende de:** STEP-SEC-03 (regras de criação de mensagem) e STEP-GRP-02 (operação de envio com o resumo chaveado por `chatId`), para não refazer o envio duas vezes.
- **Agentes:** UI (estados na `MessageBubble`), MOB.
- **O que deve continuar funcionando:** RG; agrupamento, hora e separadores do chat (STEP-DSG-06); resumo e contador atualizados a cada envio (STEP-GRP-02); limite de 1000 caracteres.
- **Pronto quando:** a bolha aparece em até 100 ms; em modo avião, 3 mensagens seguidas chegam ao outro na ordem certa quando a conexão volta.
- **Riscos e rollback:** só app. Rollback: reverter o commit (volta ao envio com botão carregando).
- **Comportamento provisório aceito:** ao sair da conta, as pendentes são descartadas sem aviso (a fila é limpa quando a conta muda). O STEP-DLV-03 substitui isso.
- **Limitação conhecida:** L-DLV-1 (§11).

### STEP-DLV-02 — Falha, nova tentativa sem duplicar e apagar

- **Escopo:** "falhou" após 15 s sem confirmação ou em rejeição; fila própria do app enquanto está sem conexão, enviada na ordem quando a conexão volta (BR-DLV-010); tocar na bolha oferece "Tentar de novo" (mesmo id; se já existe no servidor com o mesmo autor, vira "enviada") e "Apagar" (cancela de verdade o que ainda está no aparelho); mensagem que já saiu sem resposta mostra só "Tentar de novo" e "Cancelar" (BR-DLV-011); rejeição por permissão mostra o motivo, sem "Tentar de novo", e permite "Apagar".
- **Depende de:** STEP-DLV-01.
- **Agentes:** UI (estado de falha e menu de ações, `chat-light-failed*.png`), MOB.
- **O que deve continuar funcionando:** RG; tudo do STEP-DLV-01.
- **Pronto quando:** nova tentativa após uma primeira gravação que chegou ao servidor não cria mensagem duplicada (teste com o emulador desligado e religado); em modo avião, enviar "a", "b", "c", apagar "b" e religar → o contato recebe só "a" e "c", nessa ordem, e "b" não existe no banco; mensagem que já saiu sem resposta não oferece "Apagar" e "Tentar de novo" não cria outra mensagem; 3 mensagens em modo avião continuam chegando na ordem (STEP-DLV-01).
- **Riscos e rollback:** só app. Rollback: reverter o commit (fica o STEP-DLV-01).
- **Comportamento aceito:** L-DLV-2 (§11).
- **Verificado (2026-12-11):** Android no Firebase Emulator (desenvolvimento); iOS testado manualmente pelo usuário.
- **Conflito resolvido (2026-12-11):** BR-DLV-004 × "Apagar" resolvido por Q-DLV-9 = A e Q-DLV-10 = A (BR-DLV-010, BR-DLV-011). Notas técnicas: S-DLV-7, S-DLV-8. Sem mudança no banco nem nas regras.

### STEP-DLV-03 — Mensagens pendentes ao sair da conta voltam ao campo

- **Escopo:** FR-DLV-005, BR-DLV-005 a BR-DLV-009: ao sair da conta, pendentes ("enviando" e "falhou") deixam de ser enviadas e a última de cada conversa vira texto devolvido, só na memória do app, por conta e conversa; conferência no servidor por id antes de devolver (sem conexão: devolve sem conferir); conversa somente leitura descarta; ao abrir a conversa com a mesma conta, o texto volta ao campo; outra conta nunca o vê.
- **Por que um passo separado (e não emenda ao STEP-DLV-01):** o STEP-DLV-01 já está implementado e verificado; emendá-lo atrasaria o commit e misturaria duas entregas. O novo passo depende do STEP-DLV-02 porque precisa (1) tratar também as mensagens em "falhou", (2) da fila própria do app (BR-DLV-010), que permite parar o envio das pendentes ainda no aparelho ao sair da conta, e (3) da consulta por id no servidor (BR-DLV-003) para não devolver o que já chegou (BR-DLV-008).
- **Depende de:** STEP-DLV-02. Todas as perguntas fechadas em 2026-12-11.
- **Agentes:** MOB. UI não é necessário (sem aviso, Q-DLV-7 = B); DADOS não é necessário (só memória, Q-DLV-1 = A).
- **O que deve continuar funcionando:** RG; tudo do STEP-DLV-01 e STEP-DLV-02; pendentes continuam sendo enviadas ao sair só da conversa (BR-DLV-009); confirmação de saída (quando a fase 2 existir).
- **Pronto quando:** em modo avião, enviar 2 mensagens na conversa X e 1 em Y, sair da conta, entrar de novo com a mesma conta → X mostra no campo só o texto da 2ª e Y o da única, sem aviso; nada foi gravado no banco nem no aparelho; fechar e abrir o app depois de sair → nenhum texto devolvido; texto devolvido + sair da conversa sem enviar → o texto some; conversa com contato removido → nada devolvido (o campo continua visível até existir o modo somente leitura: L-DLV-3); entrar com outra conta no mesmo aparelho → nenhum texto devolvido aparece; uma mensagem que chegou ao servidor antes da saída não é devolvida.
- **Fora deste passo (decisão "1A 2A", 2026-12-11):** campo de texto ausente na conversa somente leitura (L-DLV-3, depende de [contact-management](../contact-management/README.md) FR-CON-001); descarte do texto devolvido na exclusão de conta (BR-DLV-005, adiado para [account-deletion](../account-deletion/README.md) FR-DEL-001). Ver S-DLV-9.
- **Verificado (2026-12-11):** Android pelo desenvolvimento; iOS pelo usuário.
- **Riscos e rollback:** só app, sem mudança no banco nem dados no aparelho. Risco: texto de uma conta aparecer para outra — coberto pelo critério acima. Rollback: reverter o commit (volta ao descarte sem aviso do STEP-DLV-01).

## 14. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-10 | Proposta #7 aprovada. |
| 2026-12-10 | Respostas finais ("confirmo tudo"): Q16 = A: S-DLV-1 e S-DLV-2 confirmadas. Documento pronto. |
| 2026-12-10 | Adicionada a §13 "Ordem de implementação" (fase 1), alinhada ao data-model §11 e ao design. As seções seguintes foram renumeradas (14 e 15). Nenhuma regra de negócio foi alterada. |
| 2026-12-11 | **Decisão 2 — digitação rápida no Android.** Pergunta: aceitar o risco de, no Android, um toque em enviar durante a entrega de letras pelo teclado dividir a mensagem ou perder letras (A), ou parar de limpar o campo na hora (B)? Resposta do usuário: "decisão 2: A (aceitar o risco)." Registrada como limitação conhecida L-DLV-1 (FR-DLV-001, §9, §11, STEP-DLV-01). FR-DLV-001 não muda. |
| 2026-12-11 | **Decisão 1 — mensagens "enviando" ao sair da conta.** Pergunta: (A) descartar sem aviso, (B) avisar antes de sair, (C) impedir a saída. Resposta do usuário: "decisão 1: Acho que seria melhor deixar sair da pagina, mas gostaria que quando o usuario voltar a conversa a mensagem ja esteja digitada no campo. Fica a criterio dele apagar ou enviar depois." Interpretação: a saída não é bloqueada nem avisada; o texto das pendentes volta ao campo da conversa. Criados FR-DLV-005 e BR-DLV-005 a BR-DLV-009 e o STEP-DLV-03 (depois do STEP-DLV-02). O descarte sem aviso do STEP-DLV-01 fica como comportamento provisório. Perguntas Q-DLV-1 a Q-DLV-7 abertas (§15). |
| 2026-12-11 | **Respostas Q-DLV-6 e Q-DLV-7.** Resposta do usuário: "so pode existir uma mensagem pendente.Contato removido ou bloqueado a mensagem não existe mais. Sem aviso, a mensagem aparece na mensagem que vai ser enviada e fica a criterio do usuario enviar ou não." Registrado: Q-DLV-6 = A (conversa somente leitura: texto devolvido descartado sem aviso, BR-DLV-006, FR-DLV-005); Q-DLV-7 = B (sem aviso, BR-DLV-006); o resto confirma FR-DLV-005. "Só pode existir uma mensagem pendente" é ambíguo: aberta a Q-DLV-8; STEP-DLV-01 não muda. UI saiu dos agentes do STEP-DLV-03. Q-DLV-1, 2, 4, 5 e suposições sem resposta. |
| 2026-12-11 | **Respostas finais do STEP-DLV-03.** Resposta do usuário: "1A1 2A 3A 4A 5A 6A". Q-DLV-8/Q-DLV-3 = A1 (só a última pendente escrita de cada conversa é devolvida; nenhuma regra nova de envio; STEP-DLV-01 não muda); Q-DLV-1 = A (só memória, fechar o app apaga); Q-DLV-2 = A (única exceção à BR-ACS-005); Q-DLV-4 = A (sair da conversa sem enviar perde o texto); Q-DLV-5 = A (conferir no servidor por id); suposições confirmadas (S-DLV-4 a 6). Atualizados §2, §5, FR-DLV-005, BR-DLV-005 a 008, §11, §12, STEP-DLV-03. Nova suposição S-DLV-3 (sem conexão na conferência) a confirmar. |
| 2026-12-11 | **S-DLV-3 confirmada.** Resposta do usuário: "A". Sem conexão ao abrir a conversa, o texto devolvido vai para o campo sem a conferência no servidor; o usuário decide. STEP-DLV-03 pronto para desenvolvimento (após STEP-DLV-02). |

| 2026-12-11 | **Conflito no STEP-DLV-02** (relatado pelo desenvolvimento). Hoje a mensagem é entregue ao SDK do Firebase na hora e fica na fila dele; essa fila não pode ser cancelada e as regras não permitem apagar mensagem. Logo, "Apagar" (FR-DLV-003: só no aparelho) numa mensagem que falhou sem internet não impede que ela chegue depois (BR-DLV-004). Abertas Q-DLV-9 e Q-DLV-10; registradas as notas técnicas S-DLV-7 e S-DLV-8. STEP-DLV-02 bloqueado até a resposta. |
| 2026-12-11 | **Q-DLV-9 e Q-DLV-10 respondidas.** Resposta do usuário: "1A 2A". Q-DLV-9 = A: o app guarda as mensagens enquanto está sem conexão e só as envia quando ela volta, na ordem; "Apagar" cancela de verdade (BR-DLV-010). Q-DLV-10 = A: mensagem que já saiu sem resposta do servidor não oferece "Apagar", só "Tentar de novo" (volta a "enviando", recomeça os 15 s, sem gravar de novo) e "Cancelar" (BR-DLV-011). Atualizados BR-DLV-004 ("exceto as apagadas"), FR-DLV-003, STEP-DLV-02 e STEP-DLV-03. Sem mudança visível no STEP-DLV-01, no banco ou nas regras. STEP-DLV-02 pronto para desenvolvimento; STEP-DLV-03 depois dele. |
| 2026-12-11 | **STEP-DLV-02 concluído e L-DLV-2 aceita.** Verificado no Android (Firebase Emulator) e no iOS pelo usuário ("ja testei no IOS e esta a funcionar"). Pergunta: com a fila do app, sem conexão a aba Conversas não mostra a mensagem não enviada como última mensagem; resumo e contador só mudam quando ela é enviada. Resposta do usuário: "2A" (A = "Aceitar assim (a mensagem aparece lá assim que for enviada)"). Registrada como limitação conhecida L-DLV-2 (§9, §11). STEP-DLV-02 = Pronto; STEP-DLV-03 pronto para desenvolvimento. |
| 2026-12-11 | **Lacunas do STEP-DLV-03.** Resposta do usuário: "1A 2A". (1) = A: na conversa com contato removido, "nada devolvido" funciona, mas o campo de texto continua visível porque o modo somente leitura (contact-management, fase 2) ainda não existe; aceito por enquanto como L-DLV-3, o campo some quando esse modo existir. (2) = A: o descarte do texto devolvido na exclusão de conta (BR-DLV-005) fica adiado para a exclusão de conta (account-deletion, FR-DEL-001). Registrada a S-DLV-9 (somente leitura = o outro não está na minha lista de contatos). Critério "Pronto quando" do STEP-DLV-03 ajustado. STEP-DLV-03 continua em verificação (iOS a confirmar). |
| 2026-12-11 | **STEP-DLV-03 concluído.** Android verificado pelo desenvolvimento; iOS pelo usuário ("IOS passou em tudo"). STEP-DLV-03 = Pronto. |
| 2026-12-18 | **L-DLV-4 — emojis no texto.** Registrada como limitação conhecida a partir da análise do seletor de emojis, cancelado pelo usuário ("ja é possivel enviar pelo teclado do aparelho pode cancelar esta feature"). Sem trabalho novo; nenhuma regra alterada. |

## 15. Perguntas em aberto

Nenhuma. Q-DLV-1 a Q-DLV-10 e S-DLV-3 respondidas em 2026-12-11 (§14).
