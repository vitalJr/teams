# Online, visto por último, digitando e confirmação de leitura

> Proposta aprovada: **#13**. Prefixo de IDs: `PRS`. Fase: **3**.
> Status: **pronto para design e desenvolvimento**. **2026-12-18:** passos definidos (STEP-PRS-01 a 03, §13). **2026-12-21:** Q-PRS-1 = A (BR-PRS-007) e Q-PRS-2 = A (BR-PRS-008, S-PRS-2 reescrita); nenhum passo bloqueado. Q-PRS-3 = A (S-PRS-3 a S-PRS-5 confirmadas). Sem perguntas em aberto. **STEP-PRS-01 concluído em 2026-12-21 (PR #63).** **2026-12-26:** STEP-PRS-02 concluído (onda 15, PR #70, merge 7c91ac9; regras publicadas em `teams-fc3ac`). Decisões da onda 16 registradas (P-PRS-D4 = Q-DM-11 = B; BR-PRS-011 nova; S-PRS-7 a S-PRS-10 confirmadas): STEP-PRS-03 pronto para desenvolvimento. Sem perguntas em aberto. **2026-12-27:** STEP-PRS-03 concluído (onda 16, PR #72: 007b09e feat, merge 2312fa6; teste manual do dono aprovado; regras de `chatReads` publicadas em `teams-fc3ac` em 2026-12-27 e conferidas iguais ao `master`). Limitação aceita: L-PRS-1 (§9). **Todos os passos de PRS (STEP-PRS-01 a 03) concluídos.** Sem perguntas em aberto.

## 1. Visão geral

**Objetivo.** Mostrar se o contato está online, quando foi visto por último, se está digitando e se leu minhas mensagens, respeitando a privacidade de quem não quer compartilhar isso.
**Sucesso.**
- O estado "online" e "digitando" muda em até 2 s.
- O "lida" aparece em até 2 s depois que o outro abre a conversa.

## 2. Glossário

| Termo | Significado |
|---|---|
| Online | O app do contato está em primeiro plano e conectado. |
| Visto por último | O último momento em que o contato esteve online. |
| Digitando | O outro participante (no grupo, outro membro) digitou no campo daquela conversa nos últimos 5 s. |
| Lida (✓✓) | O outro abriu a conversa depois do horário da mensagem (o `lastReadAt` dele é maior ou igual ao `createdAt` da mensagem). |

## 3. Usuários e permissões

- Presença (online e visto por último) é visível apenas para os contatos.
- "Digitando" é visível para os participantes da conversa: no 1:1, o outro participante; no grupo, todos os membros ativos, sejam ou não meus contatos, inclusive quem eu bloqueei (S-PRS-4, confirmada em 2026-12-21, Q-PRS-3 = A; §8 e FR-GRP-005).
- O `lastReadAt` do outro só é lido pelo outro participante da conversa.

## 4. Escopo

**Inclui:**
- "online" e "visto por último" no cabeçalho do chat;
- "digitando…" no cabeçalho do chat e na aba Conversas;
- ✓ enviada e ✓✓ lida nas minhas mensagens;
- configuração de privacidade.

**Fora do escopo:** o estado "entregue" (chegou ao aparelho, mas não foi aberta); presença para quem não é contato.

## 5. Fluxos

O usuário abre o chat com B. O cabeçalho mostra "online", ou "visto por último hoje às 14:05", ou "digitando…".

## 6. Requisitos funcionais

**FR-PRS-001 — Online e visto por último** (BR-PRS-001, BR-PRS-002)
- Dado que B está com o app aberto, então vejo "online".
- Dado que B fechou o app ou perdeu a conexão às 14:05 de hoje, então vejo "visto por último hoje às 14:05". Ontem: "visto por último ontem às 14:05". De 2 a 6 dias: "visto por último terça às 14:05". 7 dias ou mais: "visto por último em 05/11/2026 às 14:05" (BR-PRS-002, BR-UNR-004).

**FR-PRS-002 — Digitando** (BR-PRS-003)
- Dado que B está digitando na nossa conversa, então vejo "digitando…" no cabeçalho do chat e no lugar da prévia em Conversas.
- Dado que B parou de digitar há mais de 5 s ou enviou a mensagem, então o indicador some.
- Dado um grupo em que só Ana digita, então vejo "Ana está digitando…" no subtítulo do chat do grupo e no lugar da prévia em Conversas (BR-PRS-007).
- Dado que Ana e Bruno digitam, então vejo "Ana e Bruno estão digitando…".
- Dado que 3 ou mais membros digitam, então vejo "{n} pessoas estão digitando…" (exemplo: "3 pessoas estão digitando…").
- Dado que eu mesmo digito no grupo, então eu não apareço na minha própria contagem.
- Dado que estou editando uma mensagem (modo de edição, STEP-MSG-02), então o sinal de "digitando" não é enviado (P-PRS-D3 = A, 2026-12-26).

**FR-PRS-003 — Confirmação de leitura** (BR-PRS-004)
- Dado uma mensagem minha enviada, então ela mostra ✓.
- Dado que B abriu a conversa depois da mensagem, então ela mostra ✓✓ na cor de destaque.
- Dado uma mensagem minha num grupo, então ela mostra ✓✓ só quando todos os membros que contam a leram (BR-PRS-008). Exemplo: mensagem às 10:00 num grupo com Ana, Bruno e Pedro; Pedro entrou às 10:05 e Ana saiu às 10:10 → fica ✓✓ quando Bruno a ler.
- Dado um chat somente leitura (1:1 com contato removido ou bloqueio em qualquer sentido; grupo de que saí ou fui removido), então todas as minhas mensagens nele mostram só ✓, inclusive as que já mostravam ✓✓, e o meu horário de leitura deixa de ser gravado e lido ali (BR-PRS-011, P-PRS-D4 = Q-DM-11 = B, 2026-12-26).
- Dado que o outro (ou um membro do grupo) religou as confirmações, então as ✓✓ voltam quando eu reabrir o chat ou o app voltar para o primeiro plano (S-PRS-9).

**FR-PRS-004 — Privacidade** (BR-PRS-005)
- Na aba Conta (Minha conta) → Privacidade, posso desligar "Mostrar online e visto por último" e "Confirmações de leitura" (ambos ligados por padrão).
- Dado que desliguei uma opção, então também deixo de ver essa informação dos outros (regra recíproca).
- Dado que estou sem conexão, quando toco numa das chaves, então a chave não muda e vejo "Sem conexão com a internet." (BR-PRS-010).

## 7. Regras de negócio

- **BR-PRS-001.** O usuário fica online quando o app vai para o primeiro plano e está conectado. Fica offline ao ir para o segundo plano, ao fechar ou ao perder a conexão (detectado pelo servidor em até 60 s).
- **BR-PRS-002.** O "visto por último" usa o horário do servidor e os formatos da BR-UNR-004.
- **BR-PRS-009.** Texto do "visto por último", nas faixas de data da BR-UNR-004, sempre com a hora em 24 h (P-PRS-D1 = B): hoje → "visto por último hoje às 14:05"; ontem → "visto por último ontem às 14:05"; 2 a 6 dias → "visto por último {dia da semana} às 14:05" (ex.: "terça"); 7 dias ou mais → "visto por último em 05/11/2026 às 14:05" (sempre com o ano). Exemplo: hoje é sexta 20/11/2026 e B foi visto pela última vez na terça 17/11 às 09:30 → "visto por último terça às 09:30"; em 05/11/2026 às 14:05 → "visto por último em 05/11/2026 às 14:05". A presença aparece só como texto, sem ponto verde no avatar (decisão de design D37 a D39).
- **BR-PRS-003.** O sinal de "digitando" é enviado no máximo 1 vez a cada 3 s enquanto se digita e expira em 5 s sem atualização.
- **BR-PRS-004.** A confirmação de leitura usa o `lastReadAt` do destinatário (BR-UNR-005).
- **BR-PRS-006.** Em grupo, se algum membro desligou as confirmações de leitura, ninguém vê ✓✓ nas mensagens daquele grupo, porque não é possível saber se todos leram (S-PRS-2). Exemplo: grupo de 5, um desligou → as mensagens ficam sempre com ✓.
- **BR-PRS-005.** As preferências de privacidade são recíprocas. "Digitando" não pode ser desligado.
- **BR-PRS-010.** Mudar uma chave de privacidade ("Mostrar online e visto por último" ou "Confirmações de leitura") exige conexão no momento do toque; sem conexão a chave não muda e aparece "Sem conexão com a internet." (P-PRS-D2 = A; mesmo padrão da S-MSG-3). A chave só muda na tela depois que o servidor confirma a gravação (não há mudança otimista; decisão do usuário em 2026-12-21, no STEP-PRS-01). Exemplo: modo avião, toco em "Mostrar online e visto por último" (ligada) → continua ligada e vejo a mensagem.
- **BR-PRS-007.** "Digitando" em grupo mostra quem digita, sem contar comigo (Q-PRS-1 = A), no subtítulo do chat do grupo e no lugar da prévia em Conversas: 1 pessoa → "{nome} está digitando…"; 2 → "{nome1} e {nome2} estão digitando…"; 3 ou mais → "{n} pessoas estão digitando…". O nome é o mesmo exibido nas mensagens do grupo (BR-PRF-006). Com 2 pessoas, os nomes aparecem na ordem em que começaram a digitar (S-PRS-3, confirmada em 2026-12-21). No 1:1 o texto continua "digitando…". Cada pessoa segue a BR-PRS-003 (1 gravação a cada 3 s, expira em 5 s).
- **BR-PRS-011.** A confirmação de leitura só funciona em chat em que posso enviar (P-PRS-D4 = Q-DM-11 = B, 2026-12-26; como a presença e o "digitando"). A partir do momento do bloqueio (em qualquer sentido), da remoção do contato ou da minha saída/remoção do grupo, ninguém lê nem grava o horário de leitura dos outros naquele chat; o app não grava o meu `lastReadAt` ali (o contador de não lidas continua zerando ao abrir, BR-UNR-005); as minhas mensagens nesse chat mostram só ✓. Exemplo: B leu minha mensagem (✓✓); eu bloqueio B → a mensagem passa a mostrar ✓; B não vê mais quando eu leio. Se o chat voltar a permitir envio (desbloqueio, nova amizade, readmissão), as ✓✓ voltam conforme a BR-PRS-004/008.
- **BR-PRS-008.** Em grupo, uma mensagem minha fica ✓✓ quando todos os membros que contam a leram (`lastReadAt` ≥ `createdAt`), respeitando a BR-PRS-006 (Q-PRS-2 = A). Contam os membros ativos agora (sem saída), exceto o autor, cuja entrada atual (`joinedAt`) é anterior ou igual ao `createdAt` da mensagem (os que podem vê-la, BR-GRP-003). Quem entrou depois, quem saiu ou foi removido e quem foi readmitido depois da mensagem não contam. Exemplo: mensagem às 10:00; Pedro entrou às 10:05 → não conta; Ana saiu às 10:10 → não conta; Bruno (desde 09:00) leu às 10:20 → ✓✓ às 10:20. Se nenhum membro conta, a mensagem fica com ✓ (S-PRS-5, confirmada em 2026-12-21).

## 8. Dados

| Caminho | Campos |
|---|---|
| `presence/{uid}` (novo) | `isOnline`, `lastSeenAt`. Os contatos leem, se o dono permitir. |
| `typing/{chatId}/{uid}` (novo) | `updatedAt`. Só os membros do chat (`chatMembers`). |
| `privacySettings/{uid}` (novo) | `showPresence`, `showReadReceipts`. |
| `chatReads/{chatId}/{uid}` (definido em [`unread-and-timestamps`](../unread-and-timestamps/README.md)) | `lastReadAt`. Legível pelos participantes do chat. Respeita `showReadReceipts`. |

## 9. Erros e casos-limite

| Caso | Comportamento |
|---|---|
| App com dois aparelhos abertos | Online enquanto ao menos um estiver em primeiro plano. |
| Contato removido ou bloqueado | Deixa de ver minha presença na hora. |
| Conta excluída | Sem presença e sem subtítulo no cabeçalho, que mostra só "Usuário excluído"; "Esta conta foi excluída." aparece só no aviso no lugar do campo de envio (P-DEL-D2 = A, 2026-12-27; [account-deletion](../account-deletion/README.md) FR-DEL-002). |
| Grupos | O "visto por último" não aparece em grupos. "Lida" em grupo = lida por todos os membros que contam (BR-PRS-008, S-PRS-2). |
| Membro sai ou é removido enquanto digita | O nome dele some do "digitando" em até 5 s (BR-PRS-003). |
| Chat somente leitura (bloqueio, contato removido, saí ou fui removido do grupo) | Minhas mensagens mostram só ✓; ninguém lê nem grava horário de leitura ali (BR-PRS-011). |
| Desligo "Confirmações de leitura" | Meu horário de leitura continua gravado, mas ninguém o lê e eu não leio o dos outros (S-PRS-7, BR-PRS-005). |
| Outro religa as confirmações com meu chat aberto | As ✓✓ voltam ao reabrir o chat ou ao voltar ao primeiro plano (S-PRS-9). |
| Leio uma mensagem nos poucos segundos antes de o app perceber que ficou sem conexão (L-PRS-1) | A gravação do horário de leitura pode ficar na fila do Firebase e ser aplicada quando a conexão volta, com o horário do servidor dessa volta; o outro vê ✓✓ só a partir daí. Limitação aceita pelo dono com o STEP-PRS-03 (2026-12-27); fechar exige mudança nas regras do banco. |

## 10. Integrações

Realtime Database (detecção de desconexão pelo servidor).

## 11. Requisitos não funcionais

- O indicador "digitando" não deve gerar mais que 1 gravação a cada 3 s por usuário.
- Os ícones ✓ e ✓✓ têm rótulo acessível: "enviada" / "lida".

## 12. Suposições

- S-PRS-1 (confirmada): as preferências de privacidade são recíprocas e vêm ligadas por padrão.
- S-PRS-2 (confirmada; reescrita em 2026-12-21, Q-PRS-2 = A): em grupo, ✓✓ só aparece quando todos os membros que contam leram: os ativos que entraram antes da mensagem (ou no mesmo instante) e não saíram, exceto o autor (BR-PRS-008).
- S-PRS-3 (**confirmada em 2026-12-21**, Q-PRS-3 = A): com 2 pessoas digitando no grupo, os nomes aparecem na ordem em que começaram a digitar.
- S-PRS-4 (**confirmada em 2026-12-21**, Q-PRS-3 = A): em grupo, "digitando" é visto por todos os membros ativos, mesmo os que não são meus contatos e mesmo quem eu bloqueei (como as mensagens, FR-GRP-005). O §3 foi corrigido (antes dizia "apenas para os contatos" também para "digitando").
- S-PRS-5 (**confirmada em 2026-12-21**, Q-PRS-3 = A): se nenhum membro conta para uma mensagem (todos os outros entraram depois dela ou saíram), ela fica com ✓.
- S-PRS-7 (**confirmada em 2026-12-26**, suposição do DADOS, rules-design §23 R3): com as minhas confirmações desligadas, o app continua gravando o meu horário de leitura (W17); a reciprocidade vale só na leitura (ninguém o lê, eu não leio o dos outros). Ao religar, os outros passam a ver ✓✓ até onde li, inclusive o que li com a opção desligada (o mesmo que aconteceria na minha próxima leitura).
- S-PRS-8 (**confirmada em 2026-12-26**, suposição do DADOS): o horário de leitura é gravado no máximo 1 vez por segundo por chat aberto (várias mensagens recebidas no mesmo segundo geram 1 gravação); o ✓ → ✓✓ continua aparecendo em até 2 s (STEP-PRS-03).
- S-PRS-9 (**confirmada em 2026-12-26**, suposição do DADOS): quando alguém religa as confirmações, o app só percebe ao reabrir o chat ou ao voltar ao primeiro plano (não há atualização com o chat aberto).
- S-PRS-10 (**confirmada em 2026-12-26**, suposição do DADOS, rules-design §23 R1; privacidade): o app nunca mostra quem desligou as confirmações num grupo (só aplica a BR-PRS-006), mas um membro com conhecimento técnico consegue descobrir quais membros as desligaram (só essa informação, sem revelar a presença). Aceito para não abrir a todos os usuários as preferências de privacidade nem copiá-las em cada grupo.
- S-PRS-6 (**aceita em 2026-12-26**, STEP-PRS-02, com a aprovação do teste do dono): "digitando" é calculado a partir do texto do rascunho no composer (enviado quando o texto muda, BR-PRS-003); o texto devolvido ao composer (por exemplo, após falha ou ao sair da conta, DLV-03) pode mostrar "digitando…" para o outro por até 5 s.

## 13. Ordem de implementação

> Agentes: **BA** = `business-analyst-senior` · **DADOS** = `data-architect-nosql-senior` · **UI** = `ui-designer-senior` · **MOB** = `dev-mobile-senior`.
> **RG** = entrar → abas (Conversas, Contatos, Pedidos, Conta) → abrir um chat → enviar mensagem → sair, no Android e no iOS. **DM-10** = passo 10 do [data-model §11](../../data-model/README.md) (W17 completo, W26 a W28 em [write-sets](../../data-model/write-sets.md); regras em [rules-design](../../data-model/rules-design.md) §9). Ordem entre funcionalidades: [índice §4.3](../README.md#43-ordem-de-implementação-da-fase-3).
> Regras do banco e app do mesmo passo são publicados juntos. Rollback padrão: reverter o commit do passo e, se ele mudou `database.rules.json`, publicar a versão anterior das regras.
> **Design:** desenhado na rodada do STEP-DSG-10 de 2026-12-21 (design-refresh, decisões D37 a D40). Antes, ainda não existia para PRS. O UI revisa cada parte no passo: subtítulo do cabeçalho, "digitando…" na lista, ✓✓ e a tela/grupo Privacidade na aba Conta (que já tem "Usuários bloqueados").

| ID | Título | Escopo | Depende de | Agentes | Status |
|---|---|---|---|---|---|
| STEP-PRS-01 | Online, visto por último e privacidade da presença | FR-PRS-001, FR-PRS-004 (1ª opção), BR-PRS-001, BR-PRS-002, BR-PRS-005, BR-PRS-009, BR-PRS-010; BR-ACS-005 (presença offline ao sair); DM-10 (`presence`, `privacySettings`, premissa V5) | Fase 2 concluída | DADOS, UI, MOB | **Concluído** em 2026-12-21 (PR #63: 997331d docs, 1404f90 feat, merge a69a0fb; regras de `presence` e `privacySettings` publicadas em `teams-fc3ac`) |
| STEP-PRS-02 | Digitando (1:1 e grupo) | FR-PRS-002, BR-PRS-003, BR-PRS-007, S-PRS-3, S-PRS-4, §11 (1 gravação a cada 3 s); DM-10 (`typing`, W27) | STEP-GRP-03 | DADOS, UI, MOB | **Concluído** em 2026-12-26 (PR #70: 3e337b9 docs, b421ac1 feat, merge 7c91ac9; teste manual do dono aprovado; regras publicadas em `teams-fc3ac`) |
| STEP-PRS-03 | Confirmação de leitura (1:1 e grupo) | FR-PRS-003, FR-PRS-004 (2ª opção), BR-PRS-004, BR-PRS-006, BR-PRS-008, BR-PRS-010, BR-PRS-011, S-PRS-2, S-PRS-5, S-PRS-7 a S-PRS-10; DM-10 (`chatReads`, W17 completo) | STEP-PRS-01; STEP-GRP-03; merge depois do STEP-MSG-03 | DADOS, UI, MOB | **Concluído** em 2026-12-27 (onda 16, PR #72: 007b09e feat, merge 2312fa6, depois do PR #71 do STEP-MSG-03; teste manual do dono aprovado; regras de `chatReads` publicadas em `teams-fc3ac` em 2026-12-27) |

### STEP-PRS-01 — Online, visto por último e privacidade da presença

- **Escopo:**
  - **Dados (DM-10, parte):** `presence/{uid}` (conexões por sessão e `lastSeenAt` do servidor, W26, com `onDisconnect`; premissa V5), legível só por contatos e só se o dono tem `showPresence` ligado; `privacySettings/{uid}` (W28, os dois campos já criados, ligados por padrão quando o nó não existe, S-PRS-1). Testes de regras: não contato não lê, dono com presença desligada não é lido, `lastSeenAt` não aceita data do cliente.
  - **App:** subtítulo no cabeçalho do chat 1:1: "online", "visto por último hoje às 14:05", "ontem às 14:05", "terça às 14:05", "em 05/11/2026 às 14:05" (FR-PRS-001, BR-PRS-002, BR-PRS-009); só texto, sem ponto verde; nada em conversa somente leitura, com bloqueio ou com não contato (§3, §9); dois aparelhos: online enquanto um estiver em primeiro plano (§9). Online ao ir para o primeiro plano com conexão; offline ao ir para o segundo plano, ao fechar e ao perder a conexão (BR-PRS-001). **Ao sair da conta: grava offline antes de encerrar a sessão** (BR-ACS-005, pendência do STEP-ACS-01). Aba Conta → Privacidade: "Mostrar online e visto por último" (ligado por padrão); desligado = ninguém me vê e eu não vejo ninguém (BR-PRS-005); sem conexão a chave não muda (BR-PRS-010).
  - A opção "Confirmações de leitura" aparece só no STEP-PRS-03.
- **Depende de:** fase 2 concluída. Independente de grupos (o "visto por último" não aparece em grupos, §9).
- **Agentes:** DADOS (regras, V5, testes, Zod), UI (subtítulo, Privacidade), MOB.
- **O que deve continuar funcionando:** RG; cabeçalho do chat (avatar, nome, "Mais opções", Perfil do contato); sair da conta com confirmação, limpeza de cache e texto devolvido (DLV-03, BR-ATT-008); faixa sem internet; Usuários bloqueados.
- **Como verificar:** testes unitários do formatador e da regra recíproca; testes de regras no emulador; teste manual com 2 contas e 2 aparelhos: abrir e fechar o app, mandar para o segundo plano, modo avião (offline em até 60 s), sair da conta (offline na hora), desligar a opção dos dois lados, remover e bloquear o contato (some na hora).
- **Riscos e rollback:** no iOS o app é suspenso no segundo plano, por isso o offline é gravado na mudança de estado e não só pelo `onDisconnect`; o servidor pode levar até 60 s para notar a queda (aceito na BR-PRS-001). Rollback padrão (regras e app juntos); `presence` e `privacySettings` ficam sem uso.

### STEP-PRS-02 — Digitando

- **Escopo:** `typing/{chatId}/{uid}` (W27, só membros do chat, `onDisconnect().remove()`), apagado na mesma operação do envio (W11, W12, W13: linha `typing/c/me = null`); no máximo 1 gravação a cada 3 s enquanto digita; expira em 5 s sem atualização (BR-PRS-003). "digitando…" no subtítulo do chat e no lugar da prévia em Conversas (FR-PRS-002). Não pode ser desligado (BR-PRS-005). Em grupo: "Ana está digitando…", "Ana e Bruno estão digitando…", "3 pessoas estão digitando…", sem contar comigo (BR-PRS-007, S-PRS-3), visto por todos os membros ativos (S-PRS-4). Nome de quem digita igual ao das mensagens do grupo (BR-PRS-007, BR-PRF-006), com "Membro do grupo" quando não há nome (BR-GRP-015). Só membros ativos gravam e leem `typing` do grupo; quem saiu não vê "digitando…" (BR-GRP-011).
- **Depende de:** STEP-GRP-03 (regra de membros de grupo). Na ordem escolhida (Q-F3-1 = A), vem depois do STEP-PRS-01 e reusa o subtítulo do cabeçalho.
- **Agentes:** DADOS (regra de `typing`, linha nova em W11/W12/W13), UI, MOB.
- **O que deve continuar funcionando:** tudo do STEP-PRS-01 (se já existir); envio de texto e imagem 1:1 e em grupo, fila sem conexão; prévia, contador e busca em Conversas.
- **Como verificar:** testes unitários do limitador de 3 s e da expiração de 5 s; testes de regras (não membro não grava nem lê `typing`); teste manual com 2 contas: digitar, parar (some em até 5 s), enviar (some na hora), fechar o app digitando (some), e em grupo com 4 contas (1, 2 e 3 pessoas digitando; quem digita não se vê na contagem; membro que sai some em até 5 s).
- **Riscos e rollback:** gravações extras (no máximo 1 a cada 3 s por pessoa digitando; dentro do plano Spark); rollback padrão.

### STEP-PRS-03 — Confirmação de leitura

- **Escopo:** W17 completo: ao abrir o chat e a cada mensagem recebida com o chat aberto e o app em primeiro plano, grava `chatReads/{chatId}/{eu}/lastReadAt` (BR-UNR-005) junto com o zerar do `unreadCount`. Minhas mensagens mostram ✓ (enviada) e ✓✓ na cor de destaque (lida) quando o `lastReadAt` do outro ≥ `createdAt` (FR-PRS-003, BR-PRS-004). Em grupo: ✓✓ só quando todos os membros que contam leram (BR-PRS-008, S-PRS-2: ativos que entraram até o `createdAt` e não saíram, exceto o autor; nenhum conta → ✓, S-PRS-5) e nunca se algum membro desligou as confirmações (BR-PRS-006). Aba Conta → Privacidade ganha "Confirmações de leitura" (ligado por padrão; recíproco, BR-PRS-005). Rótulos acessíveis "enviada" / "lida" (§11).
  - **Decisões de 2026-12-26 (onda 16):** em chat somente leitura, só ✓ e nenhuma leitura ou gravação de `chatReads` (BR-PRS-011; o W17 ali só zera o contador, sem a linha de `chatReads`, senão a gravação inteira é recusada); `lastReadAt` gravado mesmo com as minhas confirmações desligadas (S-PRS-7); no máximo 1 gravação por segundo por chat aberto (S-PRS-8); confirmações religadas percebidas ao reabrir ou voltar ao primeiro plano (S-PRS-9); quem desligou num grupo não é mostrado pelo app (S-PRS-10).
- **Depende de:** STEP-PRS-01 (Privacidade e `privacySettings`); STEP-GRP-03. **Ordem da onda 16 (DADOS, rules-design §21 e §23):** pode ser desenvolvido em paralelo com o STEP-MSG-03, mas é mergeado **depois** dele (quem mergeia por último roda `npm run test:rules` no arquivo combinado). **O app só pode ser publicado depois que as regras de `chatReads` estiverem no ar em `teams-fc3ac`**: antes disso o W17 inteiro é recusado e o contador de não lidas deixa de zerar.
- **Agentes:** DADOS (regra de `chatReads`, leitura por participantes, respeito a `showReadReceipts`), UI (✓✓, segunda opção), MOB.
- **O que deve continuar funcionando:** contador de não lidas e badge de Conversas (UNR-02: zera ao abrir); status de envio enviando / enviada / falhou (DLV); tudo do STEP-PRS-01.
- **Como verificar:** testes unitários (cálculo de lida em 1:1 e em grupo, com e sem opção desligada); testes de regras (só o dono grava o próprio `lastReadAt` com horário do servidor; não participante não lê); teste manual com 2 contas (✓ → ✓✓ em até 2 s) e em grupo com 3 contas (✓✓ só quando os dois leram; um desliga → sempre ✓) e com uma quarta conta adicionada depois da mensagem (não conta) e um membro que sai sem ler (deixa de contar).
- **Como verificar (complemento de 2026-12-26):** bloquear, remover o contato e sair do grupo com mensagens já em ✓✓ (passam a ✓; o contador continua zerando ao abrir); desligar e religar a opção (S-PRS-7, S-PRS-9); várias mensagens recebidas no mesmo segundo (1 gravação, S-PRS-8).
- **Riscos e rollback:** uma gravação a mais por mensagem recebida com o chat aberto (no máximo 1 por segundo); em grupo, até 19 leituras de `chatReads` por chat aberto. Publicar o app antes das regras quebra o zerar das não lidas (ver Depende de). Rollback padrão (reverter o app primeiro; as regras de `chatReads` podem ficar no ar, só acrescentam permissões).

## 14. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-10 | Proposta #13 aprovada. |
| 2026-12-10 | Respostas finais ("confirmo tudo"): Q11 = A e Q16 = A: S-PRS-1 e S-PRS-2 confirmadas. Documento pronto. |
| 2026-12-10 | Revisão do modelo de dados: BA-11 e BA-17 confirmados (BR-PRS-006). |
| 2026-12-18 | Planejamento da fase 3 (pedido do usuário: analisar a ordem, sem implementar): adicionada a §13 "Ordem de implementação" (STEP-PRS-01 a 03); seções seguintes renumeradas (14 e 15). A presença offline ao sair (parte da BR-ACS-005, pendente desde o STEP-ACS-01) entra no STEP-PRS-01. Abertas Q-PRS-1 (digitando em grupo) e Q-PRS-2 (quem conta no "lida por todos"). Nenhuma regra de negócio alterada. |
| 2026-12-21 | Resposta do usuário: "todas as recomendadas". **Q-PRS-1 = A:** criada a BR-PRS-007 e critérios no FR-PRS-002 ("Ana está digitando…", "Ana e Bruno estão digitando…", "3 pessoas estão digitando…"); glossário e §3 ajustados. **Q-PRS-2 = A:** criada a BR-PRS-008 e reescrita a S-PRS-2 (contam só os membros ativos que entraram antes da mensagem e não saíram, exceto o autor). **Q-F3-1 = A:** STEP-PRS-01 na onda 13; STEP-PRS-02 e 03 depois do STEP-GRP-03. STEP-PRS-02 e 03 desbloqueados. Novas suposições S-PRS-3 a S-PRS-5 (detalhes surgidos das respostas), aberta a Q-PRS-3. |
| 2026-12-21 | Resposta do usuário: "aceito todas as recomendações". **Q-PRS-3 = A:** S-PRS-3, S-PRS-4 e S-PRS-5 confirmadas; §3 corrigido ("digitando" visível a todos os membros ativos do grupo). STEP-PRS-02 e 03 sem pendências. |
| 2026-12-21 | Perguntas do `ui-designer-senior` na rodada de design de PRS (design-refresh §10, P-PRS-D1 e D2). Resposta do usuário: "todas as recomendadas". **P-PRS-D1 = B:** criada a BR-PRS-009 (formatos da BR-UNR-004: "terça às 14:05" de 2 a 6 dias, "em 05/11/2026 às 14:05" com 7 dias ou mais); exemplo do FR-PRS-001 corrigido. **P-PRS-D2 = A:** criada a BR-PRS-010 (chaves de privacidade exigem conexão) e critério no FR-PRS-004. Escolhas de design informadas, sem pedido de mudança: presença só em texto, sem ponto verde; chaves na aba Conta. Corrigidas aspas escapadas na linha anterior. |
| 2026-12-21 | **STEP-PRS-01 concluído.** PR #63 mergeado no `master` (997331d docs, 1404f90 feat, merge a69a0fb); teste manual do dono aprovado; regras de `presence` e `privacySettings` publicadas em `teams-fc3ac`. Decisão do usuário (sem objeção à recomendação): a chave "Mostrar online e visto por último" só muda depois da confirmação do servidor, sem mudança otimista (BR-PRS-010, texto completado). |
| 2026-12-26 | **Início do STEP-PRS-02.** STEP-GRP-03 mergeado (PR #69, merge 06afb47; teste manual do dono pendente). O usuário autorizou a onda 15 em paralelo: Em andamento (2026-12-26). Escopo detalhado sem regra nova: nome de quem digita com a BR-GRP-015; quem saiu não vê nem grava "digitando" (BR-GRP-011, "só membros do chat" do W27). Nenhuma regra alterada. |
| 2026-12-26 | **P-PRS-D3 = A.** Resposta do usuário: "todas recomendadas". Editar uma mensagem não envia "digitando" (FR-PRS-002; também no FR-MSG-002). Nenhuma outra regra alterada. |
| 2026-12-26 | **STEP-PRS-02 implementado e testado.** Resposta do usuário: "testei tudo, pode fazer o commit e abrir o PR das alterações" (teste conjunto da onda 15 no emulador). Situação: Implementado; teste manual do dono aprovado em 2026-12-26; regras ainda não publicadas no projeto real; PR em preparação. Suposição aceita: S-PRS-6 ("digitando" a partir do rascunho, inclusive texto devolvido, por até 5 s). Nenhuma regra de negócio alterada. |
| 2026-12-26 | **STEP-PRS-02 concluído.** PR #70 mergeado no `master` (3e337b9 docs, b421ac1 feat, merge 7c91ac9); teste manual do dono aprovado; regras de `typing` conferidas no ar em `teams-fc3ac` (iguais ao `master`). Nenhuma regra de negócio alterada. |
| 2026-12-26 | **Respostas da onda 16 (PRS).** Resposta do usuário: "aceito recomendadas". **P-PRS-D4 = Q-DM-11 = B:** confirmação de leitura só em chat em que se pode enviar; em chat somente leitura, só ✓ (nova BR-PRS-011, FR-PRS-003, §9). Suposições do DADOS confirmadas: S-PRS-7 (grava `lastReadAt` com as minhas confirmações desligadas), S-PRS-8 (no máximo 1 gravação por segundo por chat aberto), S-PRS-9 (religar percebido ao reabrir ou voltar ao primeiro plano), S-PRS-10 (membros do grupo podem descobrir tecnicamente quem desligou; o app não mostra). STEP-PRS-03 atualizado (ordem: merge depois do STEP-MSG-03; app só depois das regras de `chatReads` no ar). Sem perguntas em aberto. |
| 2026-12-27 | **STEP-PRS-03 concluído.** PR #72 mergeado no `master` (007b09e feat, merge 2312fa6), depois do PR #71 (STEP-MSG-03), como pedia a ordem da onda 16; teste manual do dono aprovado; regras de `chatReads` publicadas em `teams-fc3ac` em 2026-12-27 e conferidas iguais ao `master`. Limitação aceita: L-PRS-1 (leitura feita pouco antes de o app perceber que está sem conexão pode ficar na fila e ser carimbada na sincronização; fechar exige mudança de regras, §9). Todos os passos de PRS concluídos. Nenhuma regra de negócio alterada. |
| 2026-12-27 | **§9, linha "Conta excluída", corrigida (fase 4).** Pergunta P-DEL-D2 do `ui-designer-senior`: a linha dizia que o cabeçalho mostra "Esta conta foi excluída.", o que contradizia o STEP-DEL-01 ("cabeçalho sem presença"). Resposta do usuário: "todas recomendadas" (A): sem subtítulo; o texto fica só no aviso no lugar do campo de envio. |

## 15. Perguntas em aberto

Nenhuma. Q-PRS-1 e Q-PRS-2 respondidas em 2026-12-21; Q-PRS-3 respondida no mesmo dia (A, §14).

- **P-PRS-D4 = Q-DM-11 (respondida em 2026-12-26: B, BR-PRS-011).** ✓✓ em chat somente leitura: **A)** segue o histórico (1:1 continua, grupo de que saí só ✓); **B)** só ✓ em qualquer chat somente leitura; **C)** sem ícone.
