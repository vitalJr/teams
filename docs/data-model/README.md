# Teams — modelo de dados (Realtime Database)

> Responsável: `data-architect-nosql-senior`. Atualizado em 2026-12-31.
> **Fase 7 — DM-17 (2026-12-31, desenho; validado num rascunho fora do repositório sobre o rascunho da fase 6: suíte atual inteira + 11 sondas = 1.114 testes passando no emulador; não aplicado em `database.rules.json`):** encontrar pessoas ([user-discovery](../requirements/user-discovery/README.md)). **Primeira leitura pública por consulta.** Nós novos: `directory/{palavra}~{uid} = { uid, name }` (uma entrada por palavra normalizada, até 5; legível por qualquer logado vivo só pela consulta `orderByKey().startAt(p).endAt(p + '\uf8ff').limitToFirst(≤ 20)` com `p` ≥ 3 caracteres, ou por id; nó inteiro negado; só o dono grava, nome = `users`, nunca e-mail nem foto), `discoverySettings/{uid}` (privado: `discoverable`, `inviteSeenAt`, as vagas `tokens/0..4` que limitam e amarram as entradas) e `dismissedSuggestions/{uid}/{x}` (privado, permanente). `users/name` passa a exigir as entradas com o nome novo (W2 ampliado); `sentRequests.email` opcional (`email` ou `name`); marcador exige os três nós apagados (W30). Limite de 50 pedidos só no app. Sem índice, sem migração. Premissa V18 confirmada. Revisão de segurança em [rules-design](rules-design.md) §51. **Q-DM-21 = A** (usuário, 2026-12-31; §12): sem pergunta aberta no DM-17. Regras §46–§51, escritas em [write-sets](write-sets.md) "Fase 7" (W52–W54, W3n), testes em [rules-tests](rules-tests.md) §15. Afetados: §2, §3.1, §3.5, §4, §5.4, §6, §7, §11 (passo 17), §12.
> **Fase 6 — DM-16 (2026-12-31, desenho; validado num rascunho fora do repositório: suíte atual inteira + 15 sondas = 1.118 testes passando no emulador; não aplicado em `database.rules.json`):** silenciar ([mute-conversations](../requirements/mute-conversations/README.md)), fixar ([pinned-conversations](../requirements/pinned-conversations/README.md)) e menções ([mentions](../requirements/mentions/README.md)). Só campos novos em nós existentes: `conversations/{uid}/{chatId}/mutedAt`, `pinnedAt` (só o dono, horário do servidor ou removido; `pinnedAt` novo só sem `archivedAt`), `lastMentionAt` + `lastMentionBy` (gravados pelo autor no W12 só no resumo de quem a mensagem nova menciona; o dono só apaga, no W17/W19) e `messages/{g}/{m}/mentions` (mapa uid → **nome escrito**, só texto de grupo, membro ativo, nunca o autor, nome contido no texto). Limite de 3 fixadas e de 19 menções **não** conferido pelas regras (D-P6-3, D-P6-5). W18 passa a remover `pinnedAt`; W12, W14, W17, W19 ganham campos; W30 e W31 sem mudança (o W30 já apaga `conversations/{eu}` inteiro). Premissa V17 confirmada. Sem índice, sem migração. **Q-DM-20 = A** (usuário, 2026-12-31; §12): sem pergunta aberta no DM-16. Regras em [rules-design](rules-design.md) §40–§45, escritas em [write-sets](write-sets.md) "Fase 6" (W50, W51), testes em [rules-tests](rules-tests.md) §14. Afetados: §2, §3.2, §4, §5.3, §6, §7, §11 (passo 16), §12.
> **Fase 5 — DM-15 (2026-12-28, desenho; só documento: não aplicado em `database.rules.json` nem executado no emulador):** área social ([social](../requirements/social/README.md)). Nós novos `socialProfiles`, `scraps`, `testimonialsPending`, `testimonialsApproved`, `posts`, `postPhotos`, `postPreviews`, `photoCounts`, `feed`, `likes`, `comments`, `visitSettings`, `visits`, `reports`, `reportCopies` e os auxiliares `socialOut` (o que eu escrevi nos outros) e `socialRate` (intervalos). **Novidades por fan-out na escrita (S-SOC-4 vale).** Contadores exatos presos por regra; o marcador `deletedUsers` passa a exigir todo o conteúdo social ausente, inclusive o escrito nos outros (BR-SOC-014). Um bloco por passo (SOC-01..09; SOC-07 sem regra). Regras em [rules-design](rules-design.md) §29–§39, escritas em [write-sets](write-sets.md) "Área social" (W32–W49, W30/W31 ampliados), testes em [rules-tests](rules-tests.md) §13. Premissas novas V11–V15 a provar. **Atualização de 2026-12-29 (resposta do usuário: "todas recomendadas"):** Q-SOC-1 = C, a denúncia fica depois da exclusão de qualquer das duas contas só com tipo, motivo e data: `reports` passa a guardar só esses três campos e `reportCopies` guarda denunciante, dono, ids do conteúdo e a cópia, apagada no W30 dos dois lados ([rules-design](rules-design.md) §38.2–§38.3); Q-DM-16 = A, Q-DM-17 = A, Q-DM-18 = A (§12). Sem perguntas abertas no DM-15. Afetados: §2, §3.4, §4, §5.2, §6, §7, §8, §11 (passo 15), §12.
> **2026-12-28 — STEP-REQ-02 cancelado** (decisão do usuário; contact-requests: FR-REQ-006, BR-REQ-005, 007 e 009): sem expiração de pedidos em 30 dias, sem intervalo de 7 dias após a recusa e sem `declinedRequests`. Desenho e testes retirados ([rules-design](rules-design.md) §4.1, [write-sets](write-sets.md) W5/W7, [rules-tests](rules-tests.md) §12); `database.rules.json` não tem `declinedRequests` (conferido). As menções a "adiado" nas revisões e no §11 abaixo são registro histórico.
> **Fase 4 — DM-14 (2026-12-27, desenho; validado num rascunho fora do repositório, não aplicado em `database.rules.json` nem publicado):** exclusão de conta em três passos ([rules-design](rules-design.md) §25–§28, [write-sets](write-sets.md) "Exclusão de conta", [rules-tests](rules-tests.md) §11). **STEP-DEL-01:** `deletedUsers/{uid}` legível por qualquer logado vivo (N-DEL-2) e `«ALIVE»` nos 19 `.read`: o uid marcado só lê o próprio marcador (BR-DEL-011). **STEP-DEL-02:** o próprio grava o marcador só se, no estado novo, perfil, índice de e-mail e as 9 listas próprias não existem; listas próprias apagadas pelo nó pai só com o marcador; anonimização dos resumos 1:1 dos outros mesmo com bloqueio e mesmo se o resumo não existe (V8); `typing/{c}/me` entra no W30 (N-DEL-1); saída dos grupos e promoção do mais antigo já aceitas sem mensagem de sistema. **STEP-DEL-03:** sem mudança de regras. Sem índice novo, sem migração. No rascunho: a suíte atual passa (exceto o teste "fechado até a fase 4", que muda) e 22 testes de sonda do W30 passam (500 contatos: 2.531 caminhos). Premissas V8–V10 confirmadas (§10.1). Q-DM-14 = A e Q-DM-15 = A (usuário, 2026-12-27; §12), sem mudança de regra. Afetados: §2, §3.1, §4, §5, §8, §10.1, §11 (passo 14), §12.
> **Onda 16 (2026-12-26, desenho; validado num rascunho fora do repositório: 452 testes atuais + 25 de sonda passam; não aplicado em `database.rules.json`):** **STEP-GRP-05** sem mudança de regra (W21, W22, W24, W25 já aceitos; [rules-design](rules-design.md) §24). **STEP-MSG-03** (W15, V7 confirmada no rascunho): apagar para todos só `text`/`image` do autor, até 60 min, se ainda pode enviar (BR-MSG-013); a mensagem fica só com `senderUid`, `type`, `createdAt`, `deletedAt`; imagem exige o anexo apagado na mesma operação e vice-versa; a prévia `deleted` é obrigatória no meu resumo e no do outro (1:1) quando apontam para a mensagem (§22). **STEP-PRS-03** (W17 completo): nó `chatReads/{chatId}/{uid}/lastReadAt` (servidor), lido por id pelos participantes com as duas preferências ligadas; `privacySettings` **não muda** (a negação da leitura de `chatReads` já diz ao grupo que alguém desligou, BR-PRS-006) (§23). Ordem: MSG-03 e PRS-03 em paralelo, merge MSG-03 primeiro (§21). **Q-DM-11 = B, Q-DM-12 = A, Q-DM-13 = A** (usuário, 2026-12-26; §12). Onda 15 publicada (conferido em 2026-12-26, §21).
> **Onda 15 (2026-12-26, desenho; ainda não aplicado nem executado no emulador):** três passos em paralelo, separáveis em `database.rules.json` ([rules-design](rules-design.md) §17). **STEP-MSG-02** (W14): `messages` aceita edição só de `text` + `editedAt` do servidor, pelo autor, tipo texto, até 15 min, se ainda pode enviar; `«PREVIEW_OK»` aceita reescrever a prévia da **mesma** última mensagem editada na operação, sem mexer no contador (§18). **STEP-PRS-02** (W27): nó `typing/{chatId}/{uid} = { startedAt, updatedAt }` (`startedAt` para a ordem da S-PRS-3), grava quem pode enviar, lê quem participa (grupo: ativos); W11/W12/W13 ganham `typing/c/me = null` só depois das regras publicadas (§19). **STEP-GRP-04:** sem mudança de regra nem índice; só testes com os mapas do app (§20). Sem índice novo nos três. Q-DM-9 = A e Q-DM-10 = A (§12).
> **DM-9 (STEP-GRP-03, desenho fechado em 2026-12-25; ainda não aplicado em `database.rules.json` nem executado no emulador):** regras de `chats`, `chatMembers` e ramos de grupo de `messages` (texto, imagem, sistema), `attachments`, `conversations` e `hiddenMessages`, aceitando W12, W13 (grupo) e W20–W25. Ajustes ao rascunho: id de grupo com 20 caracteres sem `_`; nome do grupo sem espaço nas pontas; **sem rebaixar** admin (BR-GRP-012) e sem promover quem saiu; contato nos dois lados para adicionar; mensagem `groupRenamed` guarda o novo `name` (texto do histórico); `targetUid` obrigatório/proibido por evento; quem escreve no resumo de outro membro precisa ser ativo no estado antigo; `«NO_BLOCK_OWNER»` só no 1:1 (FR-GRP-005); `hiddenMessages` de grupo só dentro da janela `joinedAt`–`leftAt`. Sem índice novo, sem migração. Texto em [rules-design](rules-design.md) §16, mapas e leituras do app em [write-sets](write-sets.md) (W12, W13, W20–W25, "Leituras do grupo no app"), testes em [rules-tests](rules-tests.md) §9.1. Q-DM-5 a Q-DM-8 respondidas no mesmo dia (a, A, A, B; §12): quem saiu lê só as últimas 100 mensagens antes da saída e só as entradas de `chatMembers` de quem dividiu o grupo com ele, uma por vez. Afetados: §2, §3.1, §3.2, §7, §10.1, §11 (passo 9), §12.
> **STEP-MSG-05 (apagar conversa, conferência de 2026-12-21): sem mudança em `database.rules.json`.** W19 confirmado (`clearedAt` do servidor, `unreadCount = 0`, `archivedAt = null`); consultas 1:1 com `startAt(clearedAt + 1)` na abertura e em "carregar mais antigas", sem índice novo. 9 testes novos (298 no total). Ver [write-sets](write-sets.md) W19.
>
> **Revisão de 2026-12-21 (D-MSG-1, mudança de regra de negócio): sem mudança em `database.rules.json`.** Arquivada ⇔ `archivedAt` existe; mensagem nova (recebida ou enviada) não desarquiva; W19 (apagar conversa) remove `archivedAt` na mesma operação (Q-MSG-10 = A). Arquivadas com não lidas saem do badge (Q-MSG-7 = A) e a linha "Arquivadas" mostra quantas têm não lidas (Q-MSG-8 = A), tudo do listener de `conversations/me`. Testes do MSG-04 reescritos: 11 (289 no total). Ver [write-sets](write-sets.md) W18/W19.
> **Revisão de 2026-12-21 (STEP-MSG-04, conferência de `archivedAt`; definição substituída pela D-MSG-1 acima): sem mudança de regra nem de dados.** As regras atuais cobrem arquivar (`TS` do servidor), desarquivar/"Desfazer" (`null`), só pelo dono vivo; o remetente não consegue tocar no `archivedAt` do outro, e a mensagem nova desarquiva por derivação (`archivedAt >= updatedAt`). Contagens de arquivadas e negrito saem do listener existente de `conversations/me`. 9 testes novos (287). Detalhes em [write-sets](write-sets.md) W18.
> **Revisão de 2026-12-21 (DM-11, parte do STEP-MSG-01: `hiddenMessages` e a marca `hiddenLastMessageId`):** `hiddenMessages/{uid}/{chatId}/{messageId} = true` implementado: só o dono lê; criação só uma vez por mensagem (permanente), só pelo dono vivo («ALIVE»), só em chat 1:1 de que participa e só para mensagem existente; nenhuma entrada, ramo `{chatId}` ou nó `{uid}` pode ser apagado, nem quando é a única (correção da revisão independente: antes, apagar a única entrada esvaziava o nó e passava); o nó inteiro só é apagado no W30, exigindo `deletedUsers/{uid}` no estado novo (gravado na mesma operação). 18 testes. **BR-MSG-009:** campo novo `conversations/{eu}/{chatId}/hiddenLastMessageId` (só do dono, como `archivedAt`), gravado no W16 só quando a mensagem escondida é a `lastMessageId` do resumo, e aceito só se a entrada em `hiddenMessages` existe (no mesmo update ou antes). A prévia fica sem texto enquanto `hiddenLastMessageId === lastMessageId`; mensagem nova muda `lastMessageId` e a prévia volta sozinha, sem apagar a marca e sem mudar W11/W13/W12 (que não podem tocar nela). Editar ou apagar para todos mantém o `lastMessageId`, então continua sem prévia (Q-MSG-3 = B). Alternativa descartada: ler `hiddenMessages/{eu}` na aba Conversas (cresce sem limite e baixa tudo a cada abertura, ou exige uma leitura por conversa). 18 testes novos (278 no total; [rules-tests](rules-tests.md) §7). Gravações e leituras do app em [write-sets](write-sets.md) W16. Afetados: §3.1, §3.2, §5, §11 (passo 11).
> **Revisão de 2026-12-21 (DM-10, parte do STEP-PRS-01: `presence` e `privacySettings`; premissa V5):** regras implementadas em `database.rules.json` com 23 testes novos e 5 de premissa (260 no total; [rules-tests](rules-tests.md) §0 e §10). Mudanças em relação ao rascunho: (1) `lastSeenAt` agora exige `=== now` (V5 confirmada: o `onDisconnect` com `serverTimestamp()` passa e grava o horário da queda; `<= now` aceitaria data do cliente); (2) `presence` exige contato **nos dois lados** (como `publicProfiles`), o que já cobre bloqueio (W9 apaga os dois lados) e conta excluída (W30); (3) `privacySettings` deixa de ser legível por qualquer logado: só o dono e contatos nos dois lados (mínimo para o PRS-01; o PRS-03 reavalia para membros de grupo, §3.1); (4) `connections/$connId` valida o formato da chave; (5) `privacySettings` exige `updatedAt === now` em toda gravação (no nó, como `publicProfiles`). No emulador: listener aberto em `presence/{uid}` é **cancelado na hora** ao remover o contato ou desligar a privacidade; com o marcador de conta excluída, um `onDisconnect` antigo não grava. `typing` e `chatReads` ficam para PRS-02/03. Gravações, leituras e custo para o app em [write-sets](write-sets.md) (W26, W26b, W28, "Presença no app"). Afetados: §2, §3.1, §3.2, §4, §5, §8, §10, §10.1, §11 (passo 10).
> **Revisão de 2026-12-18 (DM-12, STEP-ATT-01, imagens 1:1):** `messages/{chatId}/{id}` aceita `type: 'image'` com `image: { thumbnail, width, height }` e `text` opcional (legenda); nó novo `attachments/{chatId}/{messageId}` (imagem completa, data URL JPEG até 200.000 caracteres), criado só junto com a mensagem de imagem e só pelo autor, imutável, lido só por id pelos dois participantes (também em conversa somente leitura ou com bloqueio). O resumo compara `lastMessage` com a legenda, ou `''` quando a mensagem não tem `text`. Zod: `MessageImageSchema`, `AttachmentSchema` e `MessageSchema.image` em `src/modules/chat/chat.schema.ts`. Texto aplicado em [rules-design](rules-design.md) §15, W13 exato e o que o app trata em [write-sets](write-sets.md) (W13, A19), testes em [rules-tests](rules-tests.md) §8. O STEP-ATT-02 (enviar) usa o mesmo W13, sem nova mudança de dados. Afetados: §3.1, §3.2, §8, §9, §11 (passo 12).
> **Revisão de 2026-12-18 (STEP-PRF-04, FR-PRF-004, BR-PRF-015/016): sem mudança de dados nem de regras.** A tela de perfil aberta por um pedido usa só leituras e gravações existentes: estado pelas listas próprias (`contacts/{me}`, `contactRequests/{me}`, `sentRequests/{me}`, A6/A8), nome e foto por `publicProfiles/{x}` (A4, legível nos dois sentidos enquanto o pedido existe) e ações W4, W5, W6 e W9 sem mudança. Novo teste no emulador: um listener já ligado em `publicProfiles/{x}` é **cancelado** com `permission_denied` para os dois lados depois de W4, W5 e W9, e continua vivo depois de W6 (atômico). Detalhes em [`write-sets.md`](write-sets.md) ("Tela de perfil aberta por um pedido") e [`rules-tests.md`](rules-tests.md).
> **Revisão de 2026-12-18 (STEP-PRF-02, BR-PRF-002):** `publicProfiles/{uid}/photo` aceito com o formato da BR-PRF-002 (prefixo `data:image/jpeg;base64,`, só base64, até 20.503 caracteres na data URL inteira, Q-DM-4 = B), só pelo dono e sempre com `updatedAt` do servidor, inclusive na remoção. `ProfilePhotoSchema` novo; `PublicProfileSchema` descarta foto inválida sem perder o nome. Gravações em [write-sets](write-sets.md) W2f; nome e foto são duas gravações separadas (decisão do usuário). Afetados: §3.1, §11 (passo 6), §12 (Q-DM-4), [rules-design](rules-design.md) §14, [rules-tests](rules-tests.md) §2.
> **Revisão de 2026-12-17 (DM-6, STEP-PRF-01):** `publicProfiles/{uid}` implementado em `database.rules.json`, com testes no emulador e `PublicProfileSchema`/`EditProfileInputSchema` em `src/modules/profile/profile.schema.ts`. Conferido contra o código depois dos passos REQ, CON e ACS: a leitura pelo `sentRequests` (W3) já é possível. Ajustes ao rascunho: leitura por contato exige os dois lados; `name` com as regras do cadastro além da igualdade com `users`; `updatedAt === now` em toda alteração do nó; `photo` negada até o STEP-PRF-02 (gancho). Mapas exatos de W1, W1b e W2 (com o caso do índice de e-mail) em [write-sets](write-sets.md). Afetados: §3.1, §9, §11 (passo 6), [rules-design](rules-design.md) §3 e §13, [rules-tests](rules-tests.md) §2.
> **Revisão de 2026-12-17 (DM-8, STEP-CON-02):** desenho de `blocks` fechado e conferido contra o código atual: entrada imutável, `«BLOCK_CLEAN»` (o bloqueio exige contato e pedidos apagados na mesma operação), bloqueio também no resumo da conversa do outro (`«NO_BLOCK_OWNER»`), mudanças exatas de `database.rules.json` ([rules-design](rules-design.md) §12) e testes a acrescentar ([rules-tests](rules-tests.md) §4.1), validados num rascunho no emulador. Afetados: §2 (A10), §3.1, §4, §11 (passo 8), §12 (Q-DM-2 e Q-DM-3, resolvidas no mesmo dia: Q-CON-3 = A, Q-CON-4 = A; e Q-CON-5 = A).
> **Revisão de 2026-12-14 (decisões do usuário):** expiração de 30 dias e intervalo de 7 dias após recusa adiados (STEP-REQ-02, backlog; `declinedRequests` adiado); Q-REQ-2 = B (recusar apaga o pedido dos dois lados), Q-REQ-3 = A (some em silêncio), Q-CON-2 = B (bloquear apaga o `sentRequests` do bloqueado; substitui a BA-7 = A), Q-REQ-1 = A mantida. Afetados: A6/A7, §3.1, §4, §5, §7, §9, §11 (DM-7, DM-8), §12 e os três documentos de apoio.
> Base: `docs/requirements/` (16 funcionalidades aprovadas, incluindo a rodada 1 das questões do design: BR-ATT-006, FR-GRP-006/BR-GRP-008, BR-GRP-009, BR-REQ-010, BR-CON-006).
> Status: **desenho revisado; decisões do analista aplicadas (§12, todas resolvidas)**. Fase 1, passos 0 e 1 (DM-0/DM-1, STEP-GRP-01) feitos em 2026-12-10: premissas V1–V4 confirmadas e V6 substituída por igualdade no emulador (§10.1); macro `«ALIVE»` aplicada em `database.rules.json`. V5 e V7 ficam para a fase 3. Fase 5 (DM-15): Q-DM-16 a Q-DM-18 resolvidas em 2026-12-29; premissas V11–V15 a provar.

Documentos desta pasta:

| Arquivo | Conteúdo |
|---|---|
| `README.md` (este) | Visão geral, decisões, padrões de acesso, caminhos e tipos, classificação, retenção, índices, cotas, migração, ordem de implementação e itens para o analista |
| [`rules-design.md`](rules-design.md) | Desenho das Security Rules por caminho (rascunho em JSON com macros) |
| [`write-sets.md`](write-sets.md) | Mapas de `update()` atômicos de cada operação |
| [`rules-tests.md`](rules-tests.md) | Casos de teste de regras obrigatórios (permitidos e de abuso) |

---

## 1. Visão geral

- **Banco:** Firebase Realtime Database (RTDB), plano Spark, acesso só pelo app (SDK modular JS). Sem Cloud Functions, sem Storage, sem servidor.
- **Consequência:** toda integridade entre usuários é garantida por **escritas multi-caminho atômicas** (`update(ref(db), {...})`) validadas pelas **Security Rules**, que conseguem ler o estado antigo (`root`) e o estado novo completo da operação (`newData.parent()…`).
- **Princípios adotados:**
  1. Cada lista que um usuário precisa ler fica sob o uid dele (as regras não são filtros).
  2. Cada cópia desnormalizada tem uma fonte da verdade definida e é **presa à fonte pela regra** sempre que possível (ex.: o resumo da conversa precisa espelhar a mensagem real).
  3. Nada de contadores ou listas que as regras não conseguem validar.
  4. Sem migração de dados: o modelo novo convive com os dados antigos (§9).

### 1.1 Mudanças em relação à proposta do analista (README de requisitos §6)

| # | Proposta | Decisão do arquiteto | Por quê |
|---|---|---|---|
| D1 | `chats` + `chatMembers` também para conversas 1:1 | **Só para grupos.** Numa conversa 1:1 a participação é implícita no `chatId` (`uidA_uidB`), como hoje. | Elimina a migração, metade das gravações e uma classe de inconsistência (membro 1:1 sem nó). O `chatId` continua o mesmo e `conversations` passa a usar o `chatId` já na fase 1, que era o objetivo da Q11 = A. |
| D2 | `conversations.type` | **Derivado do `chatId`**: contém `_` → 1:1; caso contrário → grupo. Os ids de grupo nunca têm `_` (§3.3). | Campo derivável = campo a manter em sincronia. A mesma função existe em `src/lib/keys.ts` e nas regras. |
| D3 | `conversations.isArchived` (booleano) | **`archivedAt` (número).** A conversa está arquivada se `archivedAt` existe (D-MSG-1, 2026-12-21; antes era `archivedAt >= updatedAt`). | Mensagem nova não desarquiva; só Desarquivar/"Desfazer" (W18) ou apagar a conversa (W19) removem o campo, sempre pelo dono. O remetente nunca grava no campo do outro (regra). |
| D4 | Apagar conversa removendo o nó | **`clearedAt`**, e a conversa some da lista se `clearedAt >= updatedAt`. | Se o nó fosse apagado, a próxima mensagem recriaria o resumo sem o `clearedAt` e o histórico oculto voltaria. |
| D5 | `conversations.lastReadAt` + `chatReads` | **Só `chatReads/{chatId}/{uid}/lastReadAt`.** O resumo guarda só `unreadCount`. | Uma fonte da verdade para "lido até". |
| D6 | `lastMessage` = "Foto" / "Mensagem apagada" | `lastMessage` = **texto real da mensagem ou `''`**; o rótulo ("Foto", "Mensagem apagada", aviso de sistema) é escolhido pelo app a partir de `lastMessageType`. | A regra consegue exigir que o resumo seja um espelho exato da mensagem. Textos de interface não ficam no banco. |
| D7 | `unreadCount` +1 quando "o id muda" | +1 **somente quando a mensagem referenciada foi criada na mesma operação** (`createdAt === now`). | Edição e "apagar para todos" reescrevem o resumo sem mexer no contador. |
| D8 | Exclusão de conta reescreve `name` = "Usuário excluído", `email` = "" | O excluído **apaga** `name` e `email` dos resumos 1:1 dos outros. O app mostra "Usuário excluído" quando existe `deletedUsers/{uid}`. | Anonimização real (a cópia some), sem texto de interface no banco. Mesmo comportamento visível (Q13 = A). |
| D9 | `chats.photo` | **Removido** (BR-GRP-009, atualização do analista). | — |
| D10 | Leitura de `publicProfiles` por "membros de grupos em comum" | **Não aplicável nas regras** (as regras não conseguem descobrir grupos em comum). Decidido: nome em `chatMembers/{g}/{uid}/name`; foto só para contatos (BA-1 = A, BR-PRF-006). | Limitação das regras do RTDB. |

---

## 2. Padrões de acesso

Legenda: L = leitura, E = escrita. "Atômica" = um único `update()` multi-caminho (detalhes em [`write-sets.md`](write-sets.md)).

| # | Operação | Como é atendida | Requisito |
|---|---|---|---|
| A1 | Cadastro / completar cadastro (E) | Atômica: `users/{me}` + `userEmails/{key}` + `publicProfiles/{me}` | FR-SEC-004 |
| A2 | Ler meu perfil (L) | `users/{me}` (privado) | atual |
| A3 | Achar uid pelo e-mail (L) | `userEmails/{emailKey}`, leitura chave a chave | FR-REQ-001 (Q4 = B) |
| A4 | Nome/foto de contatos, de quem tem pedido comigo (L) | `publicProfiles/{uid}`, um listener por pessoa; a foto é cacheada pelo `updatedAt` (§8). Tela de perfil (contato ou pedido): o mesmo listener, ligado só enquanto a relação permite ler; estado e e-mail vêm de A6/A8 | BR-PRF-003, FR-PRF-003/004, BR-PRF-015 |
| A5 | Editar nome/foto (E) | Atômica: `users/{me}/name` + `publicProfiles/{me}` + `chatMembers/{g}/{me}/name` dos meus grupos | FR-PRF-001/002 |
| A6 | Listar pedidos recebidos / enviados (L) | `contactRequests/{me}` e `sentRequests/{me}` (lista inteira; todos os pendentes aparecem e contam, sem filtro de idade; contadores pela BR-REQ-010, no app). Sem expiração nem limpeza por idade (STEP-REQ-02 cancelado em 2026-12-28) | FR-REQ-002, BR-REQ-010 |
| A7 | Enviar, cancelar, recusar, aceitar pedido (E) | Atômicas sobre o par `contactRequests` + `sentRequests` (+ `contacts` no aceite). Recusar apaga os dois lados (Q-REQ-2 = B) | FR-REQ-001..005 |
| A8 | Listar contatos (L) | `contacts/{me}` (lista inteira, ordenada no app) | atual, FR-SRC-001 |
| A9 | Remover contato (E) | Atômica: os dois lados de `contacts` | FR-CON-001 |
| A10 | Bloquear / desbloquear / listar bloqueados (E/L) | E: atômica W9 (`blocks/{me}/{x}` + contato dos dois lados + pedidos nos dois sentidos) e W10. L: `blocks/{me}` (lista inteira, ordenada por `createdAt` no app; a contagem vai na aba Conta) e `blocks/{me}/{x}` (faixa do STEP-CON-03). As regras de pedido, mensagem e resumo leem `blocks` nos dois sentidos | FR-CON-002/003, BR-CON-003/005/007, FR-REQ-001 |
| A11 | Lista de conversas com não lidas e prévia (L) | `conversations/{me}` (lista inteira, ordenada por `updatedAt` no app) | FR-UNR-001/002/004, FR-SRC-002 |
| A12 | Abrir chat: últimas mensagens em tempo real (L): 100 até o STEP-HIS-01, depois 50 (BR-HIS-001) | `messages/{chatId}` `orderByChild('createdAt')` `limitToLast(50)`; 1:1 com `startAt(clearedAt + 1)` opcional; grupo **sempre** com `startAt(max(joinedAt, clearedAt + 1))` e, para quem saiu, `endAt(leftAt)` (regra `«START»`, [write-sets](write-sets.md) "Leituras do grupo no app") | FR-HIS-001, BR-GRP-003, BR-GRP-011, FR-MSG-006 |
| A13 | Paginar para trás (L) | mesma consulta + `endAt(cursorCreatedAt, cursorKey)` `limitToLast(51)`, descartando a repetida | FR-HIS-001 |
| A14 | Edição/exclusão de mensagens antigas já carregadas (L) | listener **por mensagem** (`messages/{chatId}/{id}`) só para as carregadas **fora da página em tempo real** com `createdAt > agora − 60 min` (depois disso nada muda). **Ainda não existe no app** (STEP-MSG-02 aceitou sem ela); obrigatória no STEP-MSG-03 ([write-sets](write-sets.md) W15) | BR-HIS-002, FR-MSG-002/003 |
| A15 | Enviar texto / imagem / sistema (E) | Atômica: mensagem + (anexo) + resumo de cada participante ativo (≤ 20) | FR-SEC-001, FR-UNR-001, FR-ATT-001 |
| A16 | Reenvio com o mesmo id (E) | Mesmo `update()`; se rejeitado porque o id já existe, `get` da mensagem: se `senderUid === eu`, sucesso | BR-DLV-003 |
| A17 | Editar / apagar para todos / apagar para mim (E) | Atômicas (§[write-sets](write-sets.md)) | FR-MSG-002..004 |
| A18 | Arquivar / apagar conversa / marcar como lida (E) | Campos do próprio dono em `conversations/{me}/{chatId}` + `chatReads` | FR-MSG-005/006, BR-UNR-005 |
| A19 | Ver imagem completa (L) | `attachments/{chatId}/{messageId}` (leitura só por id, sob demanda) | FR-ATT-002 |
| A20 | Grupo: criar, adicionar, remover, sair, promover, renomear (E) | Atômicas sobre `chats`, `chatMembers`, `messages` (sistema) e `conversations` dos membros | FR-GRP-001..006 |
| A21 | Grupo: membros, nomes e nome do grupo (L) | `chatMembers/{groupId}` (lista inteira, ≤ 20 ativos + quem saiu) e `chats/{groupId}` (por id), um listener de cada no chat aberto; `get(chatMembers/{g})` por grupo e por sessão para "{autor}: …" na aba Conversas | FR-GRP-004, BR-PRF-006, BR-GRP-011 |
| A22 | Online / visto por último (L/E) | `presence/{uid}` (`connections` + `onDisconnect`); um listener por chat 1:1 aberto, só se contato e as duas preferências permitem | FR-PRS-001, BR-PRS-001, BR-ACS-005 |
| A23 | Digitando (L/E) | `typing/{chatId}` (um listener por conversa aberta ou visível) | FR-PRS-002 |
| A24 | Lida (L) | `chatReads/{chatId}/{uid}`, um listener por id por participante (1:1: o outro; grupo: cada ativo ≠ eu, ≤ 19); negado = preferência desligada (ou chat somente leitura, Q-DM-11) → sem ✓✓ ([write-sets](write-sets.md) W17, "Lida no app") | FR-PRS-003, BR-PRS-004/006/008 |
| A25 | Preferências de privacidade (L/E) | `privacySettings/{uid}` (o meu: aba Conta e decisão de abrir A22; o do contato: decisão de abrir A22) | FR-PRS-004, BR-PRS-005, BR-PRS-010 |
| A26 | Excluir conta (E) | Uma única atômica (§[write-sets](write-sets.md) W30); a regra exige o marcador junto com as listas próprias apagadas; resultado incerto decidido pela promessa do `update` (BR-DEL-013) | FR-DEL-001, BR-DEL-002/005/012/013 |
| A27 | Saber se alguém foi excluído (L) | `deletedUsers/{uid}` por id (`get` com cache na sessão; listener no chat 1:1 aberto e no próprio marcador, BR-DEL-012) | FR-DEL-002, BR-DEL-011/012 |
| A28 | Exportar meus dados (L) | Só leituras atuais: listas próprias, `hiddenMessages/me`, páginas de 100 de `messages` (A12/A13), nomes; sem `attachments` ([write-sets](write-sets.md) W31) | FR-DEL-003, BR-DEL-014 |
| A29 | Busca (L) | Local, sobre dados já carregados; nada no banco | BR-SRC-004 |
| A30 | Avisos no app (L) | Eventos dos listeners já ativos (A6, A8, A11) | FR-PSH-001/002 |
| A31 | Perfil rico (L/E) | `socialProfiles/{x}` (listener com o perfil aberto); E: W32 | FR-SOC-001/002, BR-SOC-001/002 |
| A32 | Recados (L/E) | `scraps/{o}` `orderByChild('createdAt')` `limitToLast(20)` + `endAt`; E: W33/W34 | FR-SOC-003/004, BR-SOC-003 |
| A33 | Depoimentos (L/E) | Dono: `testimonialsPending/me` (lista; número da aba). Contatos: `testimonialsApproved/{o}` (lista). Autor: os dois por id. E: W35–W37 | FR-SOC-005/006, BR-SOC-004, S-SOC-9 |
| A34 | Novidades (L) | `feed/me` `orderByChild('createdAt')` `limitToLast(20)` (fan-out, D-SOC-1) + `get(posts/{a}/{p})` + prévia por id sob demanda, com cache por `postId`; "Novas postagens" por `startAt` | FR-SOC-008, BR-SOC-006 |
| A35 | Postagens do perfil (L) | `posts/{x}` `orderByChild('createdAt')` `limitToLast(20)` + `endAt` | FR-SOC-007/008 |
| A36 | Foto completa (L) | `get(postPhotos/{a}/{p})` ao tocar, cache | FR-SOC-008/013 |
| A37 | Publicar / apagar postagem (E/L) | W38 (postagem + foto + prévia + contador + fan-out), W39; número de fotos: listener `photoCounts/me` | FR-SOC-007/009, BR-SOC-005 |
| A38 | Curtir (L/E) | `likes/{a}/{p}` (lista inteira ao tocar no número); E: W40/W41 com `likeCount` | FR-SOC-010, BR-SOC-007 |
| A39 | Comentários (L/E) | `comments/{a}/{p}` `orderByChild('createdAt')` `limitToFirst(30)` + `startAt`; E: W42/W43 | FR-SOC-011/012, BR-SOC-008 |
| A40 | Avisos sociais (L) | `scraps/me` `limitToLast(1)`, `testimonialsPending/me`, `posts/me` `orderByChild('lastCommentAt')` `limitToLast(1)` | FR-SOC-016, BR-SOC-013 |
| A41 | Fotos (álbum) (L) | `postPreviews/{x}` `orderByChild('createdAt')` `limitToLast(12)` | FR-SOC-013, BR-SOC-009 |
| A42 | Visitas (L/E) | `visits/me` `orderByChild('visitedAt')` `limitToLast(20)`; E: W44–W47; preferência `visitSettings/me` | FR-SOC-014, BR-SOC-010 |
| A43 | Denunciar (E) | W48 (W9 + `reports` + `reportCopies` + `socialOut`); sem leitura no app | FR-SOC-015, BR-SOC-011 |
| A44 | Exclusão e exportação sociais | W30 e W31 ampliados (`socialOut/me` + listas próprias) | FR-SOC-017, BR-SOC-014/015 |
| A45 | Silenciar / reativar (E); filtro de faixa e número do ícone (L) | E: W50 em `conversations/me/c/mutedAt`. L: listener de `conversations/me` (A11), sem leitura nova | FR-MUT-001..003, BR-MUT-002..004 |
| A46 | Fixar / desafixar (E); ordem da lista (L) | E: W51 em `conversations/me/c/pinnedAt`; W18 remove `pinnedAt`. L: A11 (ordem e limite de 3 no app) | FR-PIN-001..003, BR-PIN-002..004 |
| A47 | Mencionar (E); destaque (L) | E: `mentions` na mensagem do W12 e do W14 (grupo). L: a própria mensagem na página (A12); candidatos do listener de `chatMembers/g` (A21) | FR-MEN-001/002/004, BR-MEN-002..005 |
| A49 | Buscar pessoas pelo nome (L) | `directory` `orderByKey().startAt(p).endAt(p + '\uf8ff').limitToFirst(20)`, p ≥ 3; a regra só aceita esta forma | FR-DSC-002, BR-DSC-003/004 |
| A50 | Ligar/desligar a opção; convite (E/L) | W52/W53/W53b em `discoverySettings/me` + `directory/{t}~me`; listener em `discoverySettings/me` | FR-DSC-001, BR-DSC-001/002 |
| A51 | Sugestões e dispensar (L/E) | `chatMembers/g` dos meus grupos + `get(directory/{palavra}~{uid})` por candidato; W54 em `dismissedSuggestions/me` | FR-DSC-004, BR-DSC-008/009 |
| A52 | Pedido pelo nome/sugestão (E) | W3n (`sentRequests` sem `email`); limite de 50 contado no app em `sentRequests/me` | FR-DSC-003, BR-DSC-007/010 |
| A48 | Faixa de menção e marca "@" (E/L) | E: `lastMentionAt`/`lastMentionBy` no resumo de cada mencionado (W12); limpos no W17/W19. L: A11 (`lastMentionAt === updatedAt` = a última me menciona) | FR-MEN-003, BR-MEN-006/007 |

---

## 3. Caminhos e documentos

Notação Zod: os tipos são os que os `*.schema.ts` devem declarar (validação na leitura, AGENTS.md §8). `now` = horário do servidor (`serverTimestamp()`), exigido pelas regras como `=== now`. Strings base64 sempre com o prefixo `data:image/jpeg;base64,`.

```ts
const Uid = z.string().min(1).max(128);
const PushId = z.string().length(20);
const ServerTime = z.number().int().nonnegative();
const Name = z.string().min(1).max(60);
const Email = z.string().min(3).max(254);
const JpegDataUrl = (max: number) =>
  z.string().max(max).startsWith('data:image/jpeg;base64,');
```

### 3.1 Tabela final

| Caminho | Campos (Zod) | Obrig. | Quem grava | Quem lê | Fonte / observação |
|---|---|---|---|---|---|
| `users/{uid}` | `name: Name`, `email: Email`, `createdAt: ServerTime` | todos | dono | dono | Privado. `name` precisa ser igual a `publicProfiles/{uid}/name` quando este existir. |
| `userEmails/{emailKey}` | `Uid` (valor) | — | dono | qualquer logado, por chave | Sem mudança. |
| `publicProfiles/{uid}` | `name: Name` (sem espaço nas pontas), `photo?: JpegDataUrl(20503)`, `updatedAt: ServerTime` | name, updatedAt | dono (toda gravação renova `updatedAt`, inclusive definir ou remover a `photo`, W2f) | dono, contatos (nos dois lados), quem me enviou pedido pendente, quem recebeu pedido meu (enquanto o `sentRequests` existir, sem limite de idade) | **Fonte da verdade do nome** (exibição). Em grupos, não contatos usam `chatMembers/{g}/{uid}/name` (BR-PRF-006). Zod: `PublicProfileSchema` e `ProfilePhotoSchema` (`src/modules/profile/profile.schema.ts`). `photo`: até 20.503 caracteres = JPEG de até 15 KiB (Q-DM-4 = B). |
| `contactRequests/{toUid}/{fromUid}` | `name: Name`, `email: Email`, `createdAt: ServerTime` | todos | remetente cria (nunca sobrescreve um pendente); remetente ou destinatário apagam, sempre junto com o `sentRequests` | destinatário | `name`/`email` = do remetente. Sem prazo (expiração cancelada em 2026-12-28). |
| `sentRequests/{fromUid}/{toUid}` | `name?: Name`, `email?: Email`, `createdAt: ServerTime` | createdAt + (`email` ou `name`) (fase 7; antes `email` obrigatório) | remetente cria (só junto com o pedido) e apaga (cancelar); destinatário apaga só junto com o próprio recebido (aceitar, recusar, bloquear) | remetente | Espelho de `contactRequests` (par). Some na recusa e no bloqueio (Q-REQ-2 = B, Q-CON-2 = B). |
| `contacts/{uid}/{contactUid}` | `name: Name`, `email: Email`, `createdAt: ServerTime` | todos | criado no aceite; qualquer um dos dois apaga | dono | `name` é reserva; o app mostra `publicProfiles`. |
| `blocks/{blockerUid}/{blockedUid}` | `name: z.string().max(60)`, `email: z.string().max(254)`, `createdAt: ServerTime` | todos | dono: cria só no W9 (imutável, `createdAt === now`, sem contato nem pedido no estado final) e apaga (W10) | dono | Cópia para a lista de bloqueados (FR-CON-003), tirada de `contacts`, `contactRequests` ou `conversations` do bloqueador; `''` quando a fonte não tem o campo. Alvo precisa ter `users`. |
| `chats/{groupId}` | `name: Name` (sem espaço nas pontas), `createdAt: ServerTime`, `createdBy: Uid` | todos | criador cria (id de 20 caracteres sem `_`); admins ativos renomeiam; ninguém apaga | membros (ativos ou que saíram) | **Só grupos.** Sem foto (BR-GRP-009). Sem `updatedAt`: o histórico do nome fica nas mensagens `groupRenamed` (autor, horário e novo nome). Zod: `GroupSchema`. |
| `chatMembers/{groupId}/{uid}` | `role: z.enum(['admin','member'])`, `joinedAt: ServerTime`, `leftAt?: ServerTime`, `name?: Name` | role, joinedAt | criador, admins ativos (adicionar, remover, promover; nunca rebaixar), o próprio (sair, nome) | membros ativos (lista); quem saiu: a própria entrada e as de quem dividiu o grupo com ele, por id (Q-DM-8 = B) | `name` = cópia do nome do membro (BR-PRF-006); a regra exige igualdade com `users/{uid}/name` no estado novo, que por sua vez é igual a `publicProfiles/{uid}/name`. Atualizada pelo próprio membro na edição de perfil (W2). Apagada na exclusão de conta (em todos os grupos, inclusive os de que saiu). Uma entrada por pessoa: a readmissão substitui `joinedAt` e tira `leftAt` (Q-DM-6). Nunca apagada (soft: `leftAt`). Zod: `ChatMemberSchema`. |
| `conversations/{uid}/{chatId}` | ver 3.2 | — | dono; outros participantes só nos campos de prévia e contador | dono | Resumo. |
| `chatReads/{chatId}/{uid}` | `lastReadAt: ServerTime` | todos | dono (`=== now`; Q-DM-11 = B, decidida: só em chat em que pode enviar; apagar o próprio sempre) | dono; 1:1: o outro participante; grupo: membros ativos; sempre com as duas `showReadReceipts` diferentes de `false` (recíproco) | Fonte única de "lido até" (D5). Um valor por pessoa e conversa, sobrescrito (sem histórico). Sem `createdAt`/`updatedAt`: o próprio valor é o carimbo. STEP-PRS-03 ([rules-design](rules-design.md) §23). |
| `messages/{chatId}/{messageId}` | ver 3.2 | — | participante ativo cria (grupo: membro sem `leftAt`; sistema só junto com a mudança real); autor edita (só texto, 15 min, MSG-02) e apaga para todos (texto e imagem, 60 min, se ainda pode enviar, MSG-03); sistema nunca | participantes (grupo: só da entrada até a saída, e a consulta de grupo precisa começar em `max(joinedAt, clearedAt + 1)`) | Nunca apagadas fisicamente (Q8). |
| `attachments/{chatId}/{messageId}` | `JpegDataUrl(200000)` (valor, ≤ 150 KB, BR-ATT-002; só base64) | — | autor, só junto com a mensagem de imagem de mesmo id, na mesma operação; imutável. Apagado fisicamente só junto com a mensagem em "apagar para todos" (W15, BR-ATT-004, STEP-MSG-03) | participantes 1:1, só por id (nunca a lista), também em conversa somente leitura ou bloqueada; grupo: membro, só para mensagem dentro da janela `joinedAt`–`leftAt` | Imagem completa. Zod: `AttachmentSchema` (`src/modules/chat/chat.schema.ts`). Implementado no STEP-ATT-01 (só 1:1); ramo de grupo no STEP-GRP-03. |
| `hiddenMessages/{uid}/{chatId}/{messageId}` | `z.literal(true)` | — | dono (W16, só criação; apagar só o nó inteiro com o marcador `deletedUsers` no estado novo, W30) | dono (por conversa aberta) | "Apagar para mim". Mensagem existente; 1:1 implementado (STEP-MSG-01); grupo no STEP-GRP-03, só mensagem dentro da minha janela `joinedAt`–`leftAt` (inclui mensagens de sistema, BR-MSG-007). |
| `presence/{uid}` | `connections?: z.record(z.string().regex(/^[-_A-Za-z0-9]{1,40}$/), z.literal(true))`, `lastSeenAt?: ServerTime` | — | dono (W26, W26b e `onDisconnect`) | dono; contatos nos dois lados, se os dois mostram presença | Online = `connections` com ao menos 1 filho (um por sessão/aparelho). Nó ausente = nunca visto: sem subtítulo. Sem `createdAt`/`updatedAt`: estado efêmero, `lastSeenAt` é o próprio carimbo. **Implementado (STEP-PRS-01).** |
| `typing/{chatId}/{uid}` | `startedAt: ServerTime`, `updatedAt: ServerTime` | todos | dono, se pode enviar no chat; o dono apaga sempre | participantes 1:1; membros ativos do grupo | Efêmero (`onDisconnect().remove()`, envio, parar). Sem `createdAt`: `startedAt` é o carimbo de início (S-PRS-3). STEP-PRS-02. |
| `privacySettings/{uid}` | `showPresence: z.boolean()`, `showReadReceipts: z.boolean()`, `updatedAt: ServerTime` | todos | dono (nó inteiro, W28) | dono; contatos nos dois lados | Ausente = tudo ligado (S-PRS-1); a regra trata ausente como ligado (`!== false`). No PRS-01 o app grava `showReadReceipts` com o valor atual (ausente = `true`). Sem `createdAt` (mesmo padrão de `publicProfiles`). **Implementado (STEP-PRS-01).** **PRS-03 (2026-12-26): leitura sem mudança.** Membros de grupo não contatos não leem `privacySettings`: a regra de `chatReads` lê a preferência por eles e nega a leitura quando alguém desligou (BR-PRS-006; [rules-design](rules-design.md) §23.1 R1). Nem leitura aberta a qualquer logado, nem cópia em `chatMembers`. |
| `deletedUsers/{uid}` | `deletedAt: ServerTime` | todos | o próprio, uma vez, só na operação que apaga perfil, índice de e-mail e as listas próprias (STEP-DEL-02) | qualquer logado sem marcador, por id; o marcado só o próprio (STEP-DEL-01) | Marcador permanente; só o uid (pseudônimo). Nunca apagado. Zod: `DeletedUserSchema = z.object({ deletedAt: ServerTime })`. |
| `socialProfiles/{uid}` | `aboutMe?: Text(500)`, `mood?: Text(60)`, `interests?: Text(200)`, `updatedAt` | updatedAt | dono | dono, contatos mútuos sem bloqueio («SOC_VIEW») | SOC-01. Fase 5 (§3.4). |
| `scraps/{ownerUid}/{scrapId}` | `authorUid`, `authorName: Name`, `text: Text(500)`, `createdAt` | todos | contato cria (não no próprio); dono e autor apagam | «SOC_VIEW(dono)» (consulta ≤ 50); autor, por id | SOC-02. Imutável (S-SOC-2). |
| `testimonialsPending/{ownerUid}/{authorUid}` | `authorName`, `text: Text(1000)`, `createdAt`, `updatedAt`, `wasApproved?: true` | menos wasApproved | autor (contato) cria/edita; dono e autor apagam | dono (lista); autor (por id) | SOC-03. `wasApproved` = "Editado" do design. |
| `testimonialsApproved/{ownerUid}/{authorUid}` | `authorName`, `text`, `createdAt`, `updatedAt`, `approvedAt` | todos | dono (mover do pendente); dono e autor apagam | «SOC_VIEW(dono)»; autor por id | SOC-03. Cópia exata do pendente aprovado. |
| `posts/{uid}/{postId}` | `text?: Text(1000)`, `photo?: { width, height }`, `createdAt`, `likeCount`, `commentCount`, `lastCommentId?`, `lastCommentAt?`, `lastRemovedCommentId?` | createdAt, contadores | autor cria e apaga; contadores e `lastComment*` por quem curte/comenta | «SOC_VIEW(autor)» | SOC-04 (contadores: SOC-05/06). Imutável (S-SOC-3). |
| `postPhotos/{uid}/{postId}` | `JpegDataUrl(200000)` | — | autor, com a postagem | «SOC_VIEW», só por id | SOC-04. Foto completa. |
| `postPreviews/{uid}/{postId}` | `image: JpegDataUrl(54639)`, `createdAt` | todos | autor, com a foto | «SOC_VIEW» (consulta ≤ 24 e por id) | SOC-04. Prévia e álbum (SOC-07). |
| `photoCounts/{uid}` | `count: 0–50`, `lastPostId`, `updatedAt` | todos | dono, só junto com a foto | dono | SOC-04. Contador exato. |
| `feed/{readerUid}/{postId}` | `authorUid`, `createdAt` | todos | autor da postagem, na publicação; leitor apaga | leitor | SOC-04. Fan-out (D-SOC-1). |
| `likes/{postAuthorUid}/{postId}/{uid}` | `authorName`, `createdAt` | todos | quem curte (cria/apaga); autor da postagem apaga tudo com a postagem | «SOC_VIEW(autor)»; quem curtiu, por id | SOC-05. |
| `comments/{postAuthorUid}/{postId}/{commentId}` | `authorUid`, `authorName`, `text: Text(500)`, `createdAt` | todos | quem vê a postagem cria; autor e dono da postagem apagam | «SOC_VIEW(autor)» (consulta `limitToFirst` ≤ 50); autor do comentário por id | SOC-06. Imutável. |
| `visitSettings/{uid}` | `shareVisits: boolean`, `updatedAt` | todos | dono | dono | SOC-08. Ausente = desligado. |
| `visits/{ownerUid}/{visitorUid}` | `visitedAt` | todos | visitante (recíproco, 1/h); dono e visitante apagam | dono (se compartilha); visitante, por id | SOC-08. 30 dias (W47). |
| `reports/{authorUid}/{reportId}` | `contentType`, `reason`, `createdAt` | todos | denunciante, uma vez, junto com `reportCopies`; nunca apagado pelo app | ninguém (console) | SOC-09. O que fica depois da exclusão de qualquer das contas (Q-SOC-1 = C). |
| `reportCopies/{authorUid}/{reportId}` | `reporterUid`, `contentId`, `ownerUid`, `postId?`, `text?`, `preview?` | menos `postId`, `text`, `preview` | denunciante, com a denúncia; apagado no W30 do denunciado (nó inteiro) ou do denunciante (por id) | ninguém (console) | SOC-09. Cópia igual ao conteúdo real; tudo o que identifica alguém fica aqui (Q-SOC-1 = C). |
| `socialOut/{uid}/{scraps\|testimonials\|likes\|comments\|visits\|reports}/{id}` | aponta para o conteúdo (`ownerUid`, `postAuthorUid`, `postId`, `true`, `{ authorUid, reportId }`) | — | dono, só junto com o conteúdo; apaga só com o conteúdo fora | dono | Índice "o que eu escrevi" (D-SOC-3): W30 e exportação. |
| `directory/{palavra}~{uid}` | `uid: Uid`, `name: Name` | todos | dono (só com vaga em `discoverySettings`, opção ligada, `name` = `users`); apagado ao desligar, ao trocar de palavra e no W30 | qualquer logado vivo: consulta de prefixo ≤ 20 ou por id | Fase 7 (§3.5). Público, opt-in. |
| `discoverySettings/{uid}` | `discoverable: boolean`, `inviteSeenAt?`, `tokens?: string[≤ 5]`, `updatedAt` | discoverable, updatedAt | dono (apagar só no W30) | dono | Fase 7. Ausente = desligada. |
| `dismissedSuggestions/{uid}/{otherUid}` | `dismissedAt: ServerTime` | todos | dono, uma vez; nó inteiro só no W30 | dono | Fase 7. Permanente (BR-DSC-009). |
| `socialRate/{uid}/{scrap\|post\|comment}` | `at: ServerTime`, `id` | todos | dono, junto com o item; apagar só no W30 | dono | Intervalos 10 s / 30 s / 5 s. |

### 3.2 Documentos principais

**`messages/{chatId}/{messageId}`**

```ts
const MessageBase = z.object({
  senderUid: Uid,                       // = auth.uid na criação; imutável
  createdAt: ServerTime,                // = now na criação; imutável
  editedAt: ServerTime.optional(),      // = now a cada edição
  deletedAt: ServerTime.optional(),     // = now em "apagar para todos"
});
const TextMessage = MessageBase.extend({ type: z.literal('text'), text: z.string().min(1).max(1000),
  // fase 6, STEP-MEN-01: só em grupo; uid → nome como foi escrito (1–60, contido no texto como '@' + nome); membro ativo, nunca o autor; 1–19 (19 só no app)
  mentions: z.record(Uid, z.string().min(1).max(60)).optional() });
// STEP-ATT-01: na leitura, `MessageSchema` (chat.schema.ts) continua tolerante: `image: MessageImageSchema.optional().catch(undefined)`
// e `text` com default ''. Imagem sem `image` válido = "Mensagem não suportada nesta versão." (attachments §9).
const ImageMessage = MessageBase.extend({
  type: z.literal('image'),
  text: z.string().min(1).max(1000).optional(),          // legenda
  image: z.object({
    thumbnail: JpegDataUrl(6000),
    width: z.number().int().min(1).max(1024),             // BR-ATT-006: dimensões da imagem completa
    height: z.number().int().min(1).max(1024),
  }),
});
const SystemMessage = MessageBase.extend({
  type: z.literal('system'),            // só em grupos; senderUid = quem fez a ação; nunca editada nem apagada para todos
  event: z.enum(['groupCreated','memberAdded','memberRemoved','memberLeft','groupRenamed','adminPromoted']),
  targetUid: Uid.optional(),            // obrigatório em memberAdded/memberRemoved/memberLeft/adminPromoted; ausente em groupCreated/groupRenamed
  name: Name.optional(),                // só em groupRenamed: o novo nome (texto do histórico; = chats/name no momento)
});
// Leitura tolerante: evento desconhecido ou sem os campos do evento → "Mensagem não suportada nesta versão." (como a imagem inválida).
// Exemplo: { "senderUid": "Kq3…", "type": "system", "event": "groupRenamed", "name": "Projeto 2027", "createdAt": 1797844073597 }
// "Apagada para todos": só { senderUid, type, createdAt, deletedAt } (sem text, image, event, editedAt).
// Mensagem antiga (antes desta versão): { senderUid, text, createdAt } sem type → ler como 'text'.
```

Exemplo:

```json
{ "senderUid": "Kq3…", "type": "image", "text": "Olha isso",
  "image": { "thumbnail": "data:image/jpeg;base64,/9j/4AAQ…", "width": 1024, "height": 768 },
  "createdAt": 1765400000000 }
```

**`conversations/{uid}/{chatId}`**

```ts
const Conversation = z.object({
  lastMessageId: PushId,
  lastMessage: z.string().max(1000),     // texto exato da mensagem, ou '' (imagem sem legenda, sistema, apagada)
  lastMessageType: z.enum(['text','image','system','deleted']),
  lastSenderUid: Uid,
  updatedAt: ServerTime,                 // = createdAt da mensagem referenciada
  unreadCount: z.number().int().nonnegative(),
  name: z.string().min(1).max(60).optional(),   // 1:1: nome do outro (= users/{outro}/name = publicProfiles); grupo: nome do grupo (= chats/name)
  email: Email.optional(),               // só 1:1: e-mail do outro (= users/{outro}/email), atalho "Enviar pedido" (BR-CON-006)
  archivedAt: ServerTime.optional(),     // só o dono; arquivada se existe (D-MSG-1); sai só por W18 (remove) ou W19
  clearedAt: ServerTime.optional(),      // só o dono; some da lista se clearedAt >= updatedAt; mensagens com createdAt <= clearedAt ocultas
  hiddenLastMessageId: PushId.optional(), // só o dono (W16); prévia sem texto se === lastMessageId (BR-MSG-009); exige hiddenMessages/{dono}/{chatId}/{id}
  mutedAt: ServerTime.optional(),        // fase 6, STEP-MUT-01: só o dono (W50); silenciada ⇔ existe
  pinnedAt: ServerTime.optional(),       // fase 6, STEP-PIN-01: só o dono (W51); novo só sem archivedAt; fixada ⇔ existe e sem archivedAt; W18 remove
  lastMentionAt: ServerTime.optional(),  // fase 6, STEP-MEN-02: autor de mensagem nova que menciona o dono (W12); o dono apaga (W17/W19)
  lastMentionBy: Uid.optional(),         // junto com lastMentionAt (os dois ou nenhum); = autor
});
```

Exemplo (1:1):

```json
{ "lastMessageId": "-OH3k…", "lastMessage": "", "lastMessageType": "image",
  "lastSenderUid": "Kq3…", "updatedAt": 1765400000000, "unreadCount": 2,
  "name": "Ana Souza", "email": "ana@x.com", "archivedAt": 1765300000000 }
```

**Invariante do resumo (garantido pela regra):** quando qualquer campo de prévia muda, `lastMessageId` aponta para uma mensagem que existe no estado final, e `lastMessage`, `lastMessageType`, `lastSenderUid` e `updatedAt` são exatamente os dessa mensagem. Quem não é o dono só pode apontar para mensagem **própria** e nunca para uma mais antiga que a atual. Isso cobre BR-SEC-001, BR-SEC-001a e BR-CON-003.

### 3.3 Chaves

- **1:1:** `chatId = chatIdFor(a, b)` (uids em ordem, `_`), igual a hoje. Uids do Firebase Auth têm 28 caracteres alfanuméricos, sem `_`.
- **Grupo:** `push(ref(db, 'chats')).key` com `_` trocado por `-` (os ids de `push` podem conter `_`). A regra exige `!$chatId.contains('_')` para grupos. Assim `isDirectChatId(id) = id.includes('_')` em `src/lib/keys.ts`, com a mesma lógica nas regras.
- Novos ids de mensagem: `push(ref(db, 'messages/' + chatId)).key`, gerado no aparelho e reaproveitado no reenvio (BR-DLV-001).

```mermaid
erDiagram
  users ||--|| publicProfiles : "mesmo uid"
  users ||--o{ contacts : "contacts/{uid}"
  users ||--o{ conversations : "conversations/{uid}"
  chats ||--|{ chatMembers : "só grupos"
  conversations }o--|| messages : "lastMessageId"
  messages ||--o| attachments : "mesmo messageId"
  chatReads }o--|| messages : "lastReadAt x createdAt"
```

### 3.4 Área social (fase 5, DM-15)

```ts
const Text = (max: number) => z.string().trim().min(1).max(max);   // UTF-16, L-DLV-4
const SocialProfileSchema = z.object({ aboutMe: Text(500).optional(), mood: Text(60).optional(), interests: Text(200).optional(), updatedAt: ServerTime });
const ScrapSchema = z.object({ authorUid: Uid, authorName: Name, text: Text(500), createdAt: ServerTime });
const TestimonialSchema = z.object({ authorName: Name, text: Text(1000), createdAt: ServerTime, updatedAt: ServerTime,
  approvedAt: ServerTime.optional(),            // só em testimonialsApproved
  wasApproved: z.literal(true).optional() });   // só em testimonialsPending
const PostSchema = z.object({ text: Text(1000).optional(),
  photo: z.object({ width: z.number().int().min(1).max(1024), height: z.number().int().min(1).max(1024) }).optional(),
  createdAt: ServerTime, likeCount: z.number().int().nonnegative(), commentCount: z.number().int().nonnegative(),
  lastCommentId: PushId.optional(), lastCommentAt: ServerTime.optional(), lastRemovedCommentId: PushId.optional() });
const PostPreviewSchema = z.object({ image: JpegDataUrl(54639), createdAt: ServerTime });
const PostPhotoSchema = JpegDataUrl(200000);
const PhotoCountSchema = z.object({ count: z.number().int().min(0).max(50), lastPostId: PushId, updatedAt: ServerTime });
const FeedEntrySchema = z.object({ authorUid: Uid, createdAt: ServerTime });
const LikeSchema = z.object({ authorName: Name, createdAt: ServerTime });
const CommentSchema = ScrapSchema;
const VisitSettingsSchema = z.object({ shareVisits: z.boolean(), updatedAt: ServerTime });
const VisitSchema = z.object({ visitedAt: ServerTime });
const ReportSchema = z.object({ reporterUid: Uid, contentType: z.enum(['scrap','testimonial','post','comment']), contentId: z.string().min(1).max(128),
  ownerUid: Uid, postId: PushId.optional(), reason: z.enum(['harassment','inappropriate','spam','other']), createdAt: ServerTime });   // só gravado
```

Exemplo (postagem com foto e um comentário):

```json
{ "posts": { "uidAna": { "-OK1…": { "text": "Praia hoje", "photo": { "width": 1024, "height": 768 },
    "createdAt": 1798400000000, "likeCount": 3, "commentCount": 1, "lastCommentId": "-OK2…", "lastCommentAt": 1798400100000 } } },
  "postPreviews": { "uidAna": { "-OK1…": { "image": "data:image/jpeg;base64,/9j/…", "createdAt": 1798400000000 } } },
  "comments": { "uidAna": { "-OK1…": { "-OK2…": { "authorUid": "uidBruno", "authorName": "Bruno", "text": "Que foto linda!", "createdAt": 1798400100000 } } } },
  "feed": { "uidCarla": { "-OK1…": { "authorUid": "uidAna", "createdAt": 1798400000000 } } },
  "socialOut": { "uidBruno": { "comments": { "-OK2…": { "postAuthorUid": "uidAna", "postId": "-OK1…" } } } } }
```

```mermaid
erDiagram
  posts ||--o| postPhotos : "mesmo postId"
  posts ||--o| postPreviews : "mesmo postId"
  posts ||--o{ likes : "likes/{autor}/{postId}"
  posts ||--o{ comments : "comments/{autor}/{postId}"
  posts ||--o{ feed : "fan-out na publicação"
  photoCounts ||--o{ postPhotos : "count = nº de fotos"
  socialOut ||--o{ scraps : "o que escrevi"
  socialOut ||--o{ comments : "o que escrevi"
  testimonialsPending ||--o| testimonialsApproved : "mover ao aprovar"
```

Decisões D-SOC-1 a D-SOC-13 em [rules-design](rules-design.md) §29.1.

### 3.5 Encontrar pessoas (fase 7, DM-17)

```ts
const DirectoryEntry = z.object({ uid: Uid, name: Name });   // chave: `${palavra}~${uid}`
const DiscoverySettings = z.object({ discoverable: z.boolean(), inviteSeenAt: ServerTime.optional(),
  tokens: z.array(z.string().min(1).max(60)).max(5).optional(), updatedAt: ServerTime });
const DismissedSuggestion = z.object({ dismissedAt: ServerTime });
```

Exemplo (Ana Souza, encontrável):

```json
{ "directory": { "ana~Kq3…": { "uid": "Kq3…", "name": "Ana Souza" }, "souza~Kq3…": { "uid": "Kq3…", "name": "Ana Souza" } },
  "discoverySettings": { "Kq3…": { "discoverable": true, "inviteSeenAt": 1798000000000, "tokens": ["ana", "souza"], "updatedAt": 1798000000000 } } }
```

Por que assim (D-DSC-1 a 7 em [rules-design](rules-design.md) §46.1): chave plana para uma consulta de prefixo sem índice; vagas privadas para limitar a 5 entradas, impedir órfãs e permitir o W30; opção fora de `privacySettings` (lido por contatos e gravado inteiro pelo app atual).

---

## 4. Classificação dos dados

| Dado | Onde | Classe | Proteção |
|---|---|---|---|
| E-mail | `users`, chave de `userEmails`, `contacts`, `contactRequests`, `sentRequests`, `blocks`, `conversations` (1:1) | Pessoal | Leitura só pelo dono da lista; `userEmails` revela que o e-mail existe (risco aceito, Q4 = B). Apagado/anonimizado na exclusão (§5). |
| Nome | `users`, `publicProfiles`, cópias em `contacts`, pedidos, `blocks`, `conversations`, `chatMembers` | Pessoal | Idem. Fonte: `publicProfiles`. |
| Foto de perfil (rosto) | `publicProfiles/photo` | Pessoal (não usada para biometria) | Leitura só por contatos e contrapartes de pedido. |
| Conteúdo de mensagens e imagens | `messages`, `attachments` | Pessoal, pode conter dado sensível | Só participantes; no grupo, só do período de participação. Mantido após exclusão de conta (Q8). |
| Presença, visto por último, lido, digitando | `presence`, `chatReads`, `typing` | Comportamental | Só contatos/participantes, com a privacidade recíproca nas regras. `chatReads` (STEP-PRS-03): só o último horário do servidor por conversa, lido por id; os membros de um grupo conseguem saber **quem** desligou as confirmações (leitura negada), o mínimo exigido pela BR-PRS-006 sem servidor. `presence` (STEP-PRS-01): contato nos dois lados e as duas `showPresence` diferentes de `false`; só horário do servidor; sem localização, aparelho ou IP (o `connId` é uma chave aleatória por sessão). |
| Preferências de privacidade | `privacySettings` | Pessoal (preferência) | Dono e contatos nos dois lados; sem histórico (só o estado atual e `updatedAt`). Base legal: execução do serviço pedido pelo usuário. |
| Bloqueios | `blocks` | Pessoal, sensível socialmente | Só o dono lê. O bloqueio não é anunciado ao bloqueado, mas pode ser percebido quando ele tenta reenviar um pedido (S-CON-1, BR-CON-007). Para o bloqueado, o W9 é igual a uma recusa (W5) + remoção (W8): o histórico continua legível (as regras de leitura de `messages` não olham `blocks`) e a rejeição do reenvio usa a mensagem neutra, a mesma de outras rejeições não explicáveis ([rules-design](rules-design.md) §5). A recusa é visível ao remetente: o pedido some dos "Enviados" dele, em silêncio (Q-REQ-2 = B, Q-REQ-3 = A). Base legal: legítimo interesse (segurança do usuário); retenção até desbloquear ou até a limpeza tardia da fase 4. |
| Marcador de exclusão | `deletedUsers/{uid}` | Pseudônimo (uid + horário) | Lido por id por qualquer logado vivo (sem lista); revela só que aquele uid foi excluído e quando. Necessário para mostrar "Usuário excluído" (Q13 = A). |
| Senha | — | — | Nunca no banco (Firebase Auth). |
| Perfil rico | `socialProfiles` | Pessoal; texto livre pode conter dado sensível que a própria pessoa escolhe contar (LGPD art. 11) | Só contatos mútuos sem bloqueio; mínimo (3 campos opcionais); apagado no W30; exportado. |
| Recados, depoimentos, comentários | `scraps`, `testimonials*`, `comments` | Pessoal (do autor e sobre o dono) | Só contatos do dono; depoimento pendente só dono e autor; cópia do nome do autor (D-SOC-6). |
| Fotos de postagens | `postPhotos`, `postPreviews`, cópia em `reportCopies` | Pessoal (imagem de pessoas) | Só contatos do autor; foto completa só por id; máximo 50 por pessoa. |
| Curtidas, entradas de Novidades | `likes`, `feed` | Comportamental | Curtidas só para contatos do autor da postagem; feed só o leitor. |
| Visitas | `visits`, `visitSettings` | Comportamental, sensível socialmente | Opt-in recíproco (LGPD art. 7º, I), só o dono lê os próprios visitantes, 30 dias, apagadas ao desligar. Base legal: consentimento. |
| Denúncias | `reports`, `reportCopies` | Pessoal e sensível (quem denunciou quem) | Nenhuma leitura pelo app; só o dono do projeto no console. Base legal: legítimo interesse (segurança). Retenção (Q-SOC-1 = C): `reportCopies` até a exclusão de uma das duas contas (ou o console); `reports` (só tipo, motivo, data) até o dono do projeto apagar no console. |
| Índices e intervalos | `socialOut`, `socialRate`, `photoCounts` | Técnico (ids e horários) | Só o dono. |
| Diretório (nome + uid) | `directory` | Pessoal, **público** para logados | Só com consentimento (opt-in, padrão desligado); mínimo (sem e-mail, foto, contatos); consulta limitada pela regra; revogação apaga na hora; revisão em [rules-design](rules-design.md) §51. |
| Opção, vagas, dispensadas | `discoverySettings`, `dismissedSuggestions` | Pessoal (preferência; quem eu dispensei) | Só o dono; apagados no W30; opção e dispensadas exportadas (sem uid). |
| Silenciar, fixar | `conversations/*/mutedAt`, `pinnedAt` | Comportamental (preferência) | Só o dono lê e grava; o outro participante não sabe (BR-MUT-002, BR-PIN-002). Apagados no W30; fora da exportação. |
| Menções | `messages/{g}/{m}/mentions` (uid + nome escrito), `conversations/*/lastMentionAt`, `lastMentionBy` | Pessoal (quem foi chamado por quem) | Mesma leitura das mensagens do grupo (janela `joinedAt`–`leftAt`); o nome já está no texto. Marca só no resumo do mencionado (só ele lê). Mapa fora da exportação (sem uid, Q-MEN-10 = A). |

- Criptografia: TLS do SDK em trânsito; criptografia em repouso do Google. Sem criptografia por campo (não há servidor para guardar chaves; ponta a ponta está fora do escopo).
- Dados de teste: só contas falsas no emulador (`demo-teams`); nunca dados reais em seeds.

---

## 5. Retenção, exclusão e anonimização

| Dado | Exclusão | Retenção |
|---|---|---|
| Mensagens e anexos | Nunca apagados fisicamente. "Apagar para todos" = exclusão lógica (`deletedAt`) que remove o conteúdo (S-MSG-2). "Apagar para mim" = `hiddenMessages` (permanente, só ids; apagado inteiro no W30 junto com `conversations/me`, onde fica a marca `hiddenLastMessageId`). | Enquanto o projeto de portfólio existir; apagadas com o banco quando o projeto for encerrado (BR-DEL-010). |
| `contactRequests` / `sentRequests` | Física, sempre o par na mesma operação: cancelar, aceitar, recusar, bloquear (o pedido do bloqueado para mim), exclusão de conta. Sem limpeza por idade. Na publicação do STEP-REQ-01, os `contactRequests` pendentes do projeto real são apagados (Q-REQ-1 = A, §9). | Enquanto pendente, sem prazo (expiração cancelada em 2026-12-28). |
| `contacts` | Física, dos dois lados. O histórico continua em `messages`. | Até a remoção |
| `blocks` | Física ao desbloquear; entradas de contas excluídas são apagadas pelo dono ao abrir a lista (BR-DEL-007). | Até desbloquear |
| `typing` | `onDisconnect().remove()` e remoção ao enviar. | Segundos |
| `chatReads` | Sobrescrito a cada leitura (sem histórico); o dono apaga o próprio no W30 (`chatReads/{c}/me = null`). | Enquanto houver conta e conversa |
| Conteúdo apagado para todos (W15) | O conteúdo (`text`, `image`, `editedAt`) e o anexo saem fisicamente na mesma operação; a regra exige a prévia `deleted` no meu resumo e no do outro (1:1). Ficam `senderUid`, `type`, `createdAt`, `deletedAt`. Cópias que a regra não alcança: prévias de outros membros do grupo (o app as grava), caches em memória dos aparelhos (A14 e cache de imagens limpos pelo app) e exportações JSON feitas antes pelo usuário. | Definitiva (S-MSG-2); o rollback não recupera |
| `presence` | `connections/{connId}` some ao ir para o segundo plano, ao sair da conta (W26b) ou pela queda (`onDisconnect`, ≤ 60 s). `lastSeenAt` fica (é o "visto por último"). Nó inteiro apagado na exclusão de conta (W30). Sem histórico: só o último valor. | Enquanto houver conta |
| `privacySettings` | Física na exclusão de conta (W30). Sair da conta mantém. | Enquanto houver conta |
| Conta | Exclusão imediata (BR-DEL-008): apaga perfil, índice de e-mail, todas as listas próprias e as próprias entradas nas listas dos outros; **anonimiza** as cópias que o usuário consegue alcançar (`name`/`email` nos resumos 1:1 dos outros, `name` em `chatMembers`); grava `deletedUsers/{uid}`. | Marcador `deletedUsers`: permanente (só o uid, pseudônimo, necessário para exibir "Usuário excluído" nas mensagens mantidas). |

### 5.1 Exclusão de conta: o que é apagado, anonimizado e mantido (LGPD, STEP-DEL-02)

| Dado | Tratamento | Base / motivo |
|---|---|---|
| `users`, `publicProfiles` (nome, foto), `userEmails` (e-mail) | **Apagado** no W30 | Fim da finalidade (art. 16, 18 VI) |
| Listas próprias: `contacts`, `contactRequests`, `sentRequests`, `blocks`, `conversations`, `hiddenMessages`, `presence`, `privacySettings` | **Apagado** (nó inteiro; a regra exige junto com o marcador) | Idem |
| Minhas entradas nas listas dos outros: `contacts/{c}/me`, `contactRequests/{t}/me`, `sentRequests/{r}/me` | **Apagado** no W30; sobras de corrida apagadas pelo dono da lista (Q-DM-14 = A) | Cópias de nome e e-mail |
| `chatReads/{c}/me`, `typing/{c}/me` | **Apagado** no W30 (N-DEL-1) | Dado comportamental |
| `conversations/{outro}/{1:1}/name,email` | **Anonimizado** (campos apagados) | Cópia de nome e e-mail |
| `chatMembers/{g}/me` | **Anonimizado**: `name` apagado (todos os grupos); `leftAt` nos ativos; ficam `role`, `joinedAt`, `leftAt` | Necessário para a janela de leitura dos outros e o histórico (BR-DEL-004) |
| `blocks/{outro}/me` (nome, e-mail) | **Mantido até a limpeza tardia** pelo dono (BR-DEL-007) | Risco aceito: a regra não deixa o excluído listar quem o bloqueou |
| `messages`, `attachments` enviados, `chats/{g}/createdBy`, `senderUid`, `targetUid`, `lastSenderUid`, prévias de mensagens dele nos resumos dos outros | **Mantido** (uid pseudônimo + conteúdo) | Q8, BR-DEL-004, BR-ATT-004; retenção BR-DEL-010 |
| `deletedUsers/{uid}` | **Mantido** para sempre | Exibir "Usuário excluído" nas mensagens mantidas |
| Login (Firebase Auth) | **Apagado** (`deleteUser()`); e-mail livre para novo cadastro, novo uid (BR-DEL-009) | — |
| Push tokens, Firebase Storage | **Não existem** no projeto (avisos só dentro do app, PSH-01; imagens no RTDB, Q2 = B) | — |
| Exportação JSON e caches do aparelho | Fora do banco: o arquivo é do usuário (BR-DEL-006); caches apagados pelo app (S-DEL-6) | — |
| Backups | O Spark não tem backup automático; um export manual do console feito antes conteria os dados (apagar esses arquivos é responsabilidade do dono do projeto) | Risco documentado |

- **Consequência da BR-DEL-009 (confirmada pelo usuário em 2026-12-27):** a conta nova com o mesmo e-mail tem outro uid, então bloqueios feitos contra a conta antiga (`blocks/{outro}/{uid antigo}`) **não** valem para ela; quem bloqueou precisa bloquear de novo. Manter o bloqueio exigiria guardar o e-mail do excluído, o que a BR-DEL-009 proíbe.

**Cópias que a exclusão não alcança (risco aceito em BR-DEL-007):** `blocks/{outro}/{eu}` (nome e e-mail do excluído na lista privada de quem o bloqueou), até o dono abrir a lista; e o texto das mensagens enviadas (Q8).

- **Sem TTL**: o RTDB não tem TTL; toda limpeza é "tardia", feita pelo app do dono.
- **Sem auditoria/histórico de alterações**: sem servidor, não há trilha confiável; a edição guarda só `editedAt` (BR-MSG-002, sem histórico visível).
- **Backup**: o plano Spark **não tem backup automático**. Para o portfólio, o usuário pode exportar o JSON pelo console antes de mudanças grandes. Risco de perda aceito.

### 5.2 Área social (fase 5, DM-15)

| Dado | Exclusão pelo usuário | Na exclusão de conta (W30) | Retenção |
|---|---|---|---|
| Perfil rico | Esvaziar campos (W32) | Apagado (marcador exige) | Enquanto a conta existir |
| Recados, depoimentos, comentários recebidos e escritos | Físico (dono ou autor); sem soft delete (D-SOC-8) | Recebidos: nó inteiro; escritos: um a um pelo `socialOut` (marcador exige `socialOut/me` ausente, então nada escrito sobra) | Idem |
| Postagens, fotos, prévias, contador | Físico, com curtidas e comentários (W39) | Apagados | Idem |
| Curtidas | Descurtir | As minhas nos outros, com o contador −1 | Idem |
| Entradas de Novidades | O leitor apaga (W49) | `feed/me` apagado; as das minhas postagens nos contatos **não** (BR-SOC-014: escondidas e limpas aos poucos; só `authorUid` + horário) | Até a limpeza tardia |
| Visitas | Desligar apaga feitas e recebidas (regra exige) | Apagadas, com a preferência | **30 dias**, por limpeza do app (W47); sem TTL no RTDB. Se nenhum dos dois apps abrir, a visita fica além de 30 dias (risco aceito, Q-DM-17 = A) |
| Denúncias | Não | Q-SOC-1 = C: `reportCopies` apagado (denunciado: `reportCopies/me`; denunciante: cada cópia pelo `socialOut`); fica `reports/{a}/{id}` só com tipo, motivo e data (rules-design §38.3) | `reports` até o dono do projeto apagar no console (apagar também `reportCopies`) |
| `socialRate`, `socialOut` | Não (técnicos) | Apagados | Enquanto a conta existir |
| Nome copiado (`authorName`) | Some com o item | Some com o item (os itens que escrevi saem pelo `socialOut`) | Do item |
| Caches de prévias e fotos no aparelho | Fora do banco; apagados com a limpeza local do W30 (S-DEL-6) e ao sair da conta | — | — |

### 5.3 Fase 6 (DM-16)

| Dado | Exclusão pelo usuário | Na exclusão de conta (W30) | Retenção |
|---|---|---|---|
| `mutedAt`, `pinnedAt` | Reativar / desafixar (remove); arquivar remove `pinnedAt` | Apagados com `conversations/{eu}` | Enquanto a conta e o resumo existirem; sem histórico |
| `lastMentionAt`, `lastMentionBy` | Some ao abrir o grupo (W17) ou apagar a conversa (W19) | Os meus somem com o nó; o meu uid como `lastMentionBy` nos resumos de outros fica até eles abrirem o grupo (pseudônimo, como `lastSenderUid`) | Até a leitura |
| `mentions` na mensagem | Editar (15 min) recalcula; apagar para todos remove (W15, nó inteiro) | Mantido com a mensagem (Q8, BR-MEN-011): uid pseudônimo + o nome já escrito no texto; o mencionado excluído continua como "@Pedro" | Como as mensagens (BR-DEL-010) |

- Conflito avaliado: as menções a um excluído ficam nas mensagens dos outros (uid + nome). É o mesmo tratamento do texto e do `senderUid` (Q8, BR-DEL-004); apagar exigiria regravar mensagens de terceiros sem limite e quebraria a imutabilidade. Sem conflito novo com a LGPD além do já aceito na Q8.

### 5.4 Fase 7 (DM-17)

| Dado | Exclusão pelo usuário | Na exclusão de conta (W30) | Retenção |
|---|---|---|---|
| `directory` | Desligar a opção apaga todas as entradas (regra exige); trocar de nome troca as palavras | Apagadas (marcador exige) | Enquanto a opção estiver ligada. Cópias feitas por terceiros (scraping) fora do nosso alcance (risco aceito, Q-DSC-7 = A). |
| `discoverySettings` | Não (só muda); apagar só no W30 | Apagado | Enquanto a conta existir |
| `dismissedSuggestions` | Não (permanente, BR-DSC-009) | Apagado | Enquanto a conta existir. Guarda o uid de outra pessoa sem que ela saiba (só o dono lê; mínimo: só a data). |

---

## 6. Índices

| Caminho | `.indexOn` | Motivo |
|---|---|---|
| `messages/$chatId` | `["createdAt"]` | A12/A13/A28. **Obrigatório**: sem ele o SDK baixa o chat inteiro e filtra no aparelho, e a regra de leitura do grupo depende de `orderByChild('createdAt')`. |

Nenhum outro: as demais listas são lidas inteiras (pequenas, sob o uid do dono) e ordenadas no app.

**Fase 5 (DM-15):** `scraps/$ownerUid` (`createdAt`), `testimonialsApproved/$ownerUid` (`approvedAt`), `posts/$uid` (`createdAt`, `lastCommentAt`), `postPreviews/$uid` (`createdAt`), `feed/$uid` (`createdAt`), `comments/$uid/$postId` (`createdAt`), `visits/$ownerUid` (`visitedAt`). Motivos em [rules-design](rules-design.md) §39.2.

**Fase 7 (DM-17):** nenhum: a busca usa `orderByKey` em `directory`, que não precisa de `.indexOn`.

**Fase 6 (DM-16):** nenhum índice novo (silenciar, fixar e a marca saem do listener de `conversations/me`; as menções vêm com a mensagem).

---

## 7. Dados desnormalizados

| Cópia | Fonte da verdade | Sincronização |
|---|---|---|
| `users/{uid}/name` | `publicProfiles/{uid}/name` | Mesma operação (A5); a regra exige igualdade. |
| `sentRequests/{from}/{to}` | `contactRequests/{to}/{from}` (o pedido) | Par: criados e apagados na mesma operação; a regra nega criar ou apagar um lado sem o outro ([rules-design](rules-design.md) §4). `email` = o digitado pelo remetente; `name` opcional, não sincronizado. |
| `contacts/*/name,email`, `contactRequests/*`, `sentRequests/*`, `blocks/*` | `publicProfiles` / `users` | Copiados no momento da criação; **não** são sincronizados. O app mostra `publicProfiles` quando pode ler; a cópia é só reserva (BR-PRF-003). |
| `conversations/{u}/{c}` campos de prévia | `messages/{c}/{lastMessageId}` | Mesma operação do envio/edição/exclusão; a regra exige espelho exato. Pode ficar defasado só se o app falhar em incluir um membro (fica com a prévia anterior, nunca com dado falso). |
| `conversations/{u}/{c}/unreadCount` | Mensagens de outros após `chatReads/{c}/{u}` | +1 atômico (`increment(1)`) por mensagem nova; o dono zera. Aproximado por desenho (BR-UNR-002 limita a 99+). |
| `conversations/{u}/{1:1}/name,email` | `users/{outro}/name` (= `publicProfiles/{outro}/name`), `users/{outro}/email` | Gravados pelo remetente a cada mensagem; a regra prende ao valor atual de `users` (funciona antes de existir `publicProfiles`, fase 1). Ficam com o último valor quando deixam de ser contatos (BR-PRF-005). Apagados pelo próprio na exclusão de conta. |
| `conversations/{u}/{grupo}/name` | `chats/{grupo}/name` | Gravado na criação, na entrada do membro e na renomeação, para todos os membros, na mesma operação (BR-GRP-008); a regra prende ao valor da fonte. |
| `chatMembers/{g}/{u}/name` | `users/{u}/name` (= `publicProfiles/{u}/name`) | Gravado ao adicionar (W20/W21) e pelo próprio membro na edição de perfil (W2, BR-PRF-006, só grupos ativos); apagado na exclusão (W30, todos os grupos). Em grupos de que saiu, fica com o nome da época (aceito). |
| `conversations/{u}/{grupo}/name` de quem saiu | `chats/{grupo}/name` | Ninguém escreve no resumo de quem saiu; o próprio dono regrava a cópia ao abrir o chat quando difere (write-sets, "Leituras do grupo no app"). |
| `messages/{g}/{m}/name` (`groupRenamed`) | — (registro do evento) | Imutável: é o valor do nome naquele momento, não uma cópia a sincronizar. |
| `scraps`, `testimonials*`, `comments`, `likes` → `authorName` | `users/{autor}/name` (= `publicProfiles`) | Copiado na escrita (regra exige igualdade); **não** sincronizado no W2 (Q-DM-16 = A). O app mostra `publicProfiles` quando o autor é contato. |
| `testimonialsApproved/{o}/{a}` | `testimonialsPending/{o}/{a}` no momento da aprovação | Cópia exata exigida pela regra; o pendente sai na mesma operação. |
| `posts/{a}/{p}/likeCount`, `commentCount` | Filhos de `likes/{a}/{p}` e `comments/{a}/{p}` | Mesma operação, ±1 preso ao item que mudou (D-SOC-5); W30 do comentarista: `−k` (só descer, ≥ 0). |
| `photoCounts/{u}/count` | Filhos de `postPhotos/{u}` | Mesma operação, ±1 preso ao `lastPostId`; exato. |
| `feed/{r}/{p}` | `posts/{a}/{p}` | Criada só na publicação; apagada pelo autor ao apagar (contatos atuais) ou pelo leitor quando a postagem some ou fica ilegível (W49). |
| `socialOut/{u}/…` | O conteúdo apontado | Criado com o conteúdo; pode ficar solto (inofensivo) quando o dono do perfil/postagem apaga; nunca o contrário. |
| `messages/{g}/{m}/mentions/{uid}` (nome) | `chatMembers/{g}/{uid}/name` no momento da escolha | **Não** sincronizado: é o nome como foi escrito (Q-MEN-4 = A); a regra o prende ao texto da mesma mensagem, não à fonte. |
| `conversations/{u}/{g}/lastMentionAt`, `lastMentionBy` | `messages/{g}/{lastMessageId}` (`createdAt`, `senderUid`, `mentions/{u}`) | Mesma operação do envio (W12), presos pela regra à mensagem nova; limpos pelo dono. Podem apontar para uma mensagem já apagada para todos (S-MEN-1) ou ficar com a menção mais recente quando há várias (aceito). |
| `directory/{t}~{u}/name` | `users/{u}/name` | Mesma operação (W52, W2 ampliado); a regra exige igualdade nos dois sentidos (entrada = `users`; `users/name` só muda com as entradas). |
| `discoverySettings/{u}/tokens` | Palavras de `users/{u}/name` (`directoryTokens`) | Gravadas com as entradas; a regra amarra vaga ↔ entrada, não palavra ↔ nome (D-DSC-3). |
| `sentRequests/{me}/{x}/name` (pedido pelo nome) | `directory` no momento do pedido | Não sincronizado (reserva; o app mostra `publicProfiles/x`). |
| `reportCopies` (`text`, `preview`) | Conteúdo denunciado no momento | Cópia exata exigida pela regra; não sincronizada (é a prova); apagada na exclusão de qualquer das duas contas (Q-SOC-1 = C). |

---

## 8. Cotas do plano Spark

Hipótese de uso de portfólio: 20 usuários, 10 contatos cada, 50 mensagens/dia/usuário, 2 imagens/dia/usuário, 5 aberturas do app/dia.

| Item | Tamanho unitário | Estimativa |
|---|---|---|
| Mensagem de texto | ~250 B | 365 mil/ano ≈ **90 MB/ano** |
| Imagem (anexo + miniatura) | ≤ 200.000 caracteres (~150 KB de JPEG, ~200 KB armazenados) + 6 KB | **1 GB ≈ 4.900 imagens.** Com 40 imagens/dia, o 1 GB acaba em **~4 meses** (BA-9 = B). |
| Foto de perfil | ≤ 20 KB | 20 × 20 KB = desprezível em armazenamento |
| Download: fotos de perfil | 20 KB × 10 contatos por abertura | ~600 MB/mês **sem cache**; com cache por `updatedAt` (ler `name`/`updatedAt` e baixar `photo` só quando muda, guardando no aparelho) cai para poucos MB. **Recomendado.** |
| Download: imagens completas | ~200 KB por toque | 5 toques/dia/usuário ≈ **0,6 GB/mês** |
| Download: mensagens + resumos | ~600 B por destinatário por mensagem | ~50 MB/mês |
| Download: abrir chat | 50 × 250 B + até 50 × 6 KB de miniaturas | ≤ 300 KB por abertura |
| Conexões simultâneas | 1 por app aberto | 100 → folga ampla. A presença usa a mesma conexão do app (não abre outra). |
| Presença (STEP-PRS-01) | ~100 B por nó; ~2 gravações por ida ao primeiro/segundo plano | 20 usuários × 10 trocas/dia ≈ 400 gravações/dia; download ≈ 100 B por mudança × listeners abertos (só no chat 1:1 aberto) → desprezível. |

- **Total estimado: 1,5–2 GB/mês de 10 GB** (com cache de fotos). O SDK JS no React Native **não tem persistência offline**: cada abertura do app baixa de novo todos os listeners. Por isso o cache das fotos importa.
- No Spark, ao atingir a cota o banco recusa operações; **não há cobrança**. Um contato ou membro mal-intencionado pode encher o armazenamento enviando imagens (as regras não limitam volume total). Risco aceito; o dono acompanha o uso no console.
- **Imagens (STEP-ATT-01):** a página do histórico traz só as miniaturas (até 6.000 caracteres cada); a imagem completa é lida por id (`get`, não listener) só ao tocar e fica na memória da sessão (BR-ATT-010), então tocar de novo não baixa outra vez. Sem persistência offline, cada abertura do app baixa de novo as miniaturas da página aberta. Cada W13 envia ~206 KB numa única operação.
- Tamanho máximo de uma escrita (16 MB pelo SDK) e de um valor (10 MB) não são atingidos: a maior operação é a exclusão de conta (~5 caminhos por contato com conversa; 500 contatos = 2.531 caminhos, ~250 KB, aceito em ~0,6 s no emulador).
- **Fase 4 (STEP-DEL-01/02):** marcadores lidos por id (~40 B por uid distinto por sessão) + 1 listener no próprio marcador e 1 no do chat 1:1 aberto: desprezível.
- **Fase 5 (DM-15), armazenamento:** uma foto de postagem ocupa até ~200 KB (completa, base64) + ~55 KB (prévia) ≈ **255 KB**, não os 190 KB do §11 dos requisitos (o base64 aumenta 4/3 e o limite é em caracteres). 50 fotos = **~12,8 MB por pessoa**; 20 usuários no limite ≈ 255 MB; 50 pessoas ≈ 640 MB (não 475 MB), dividindo o 1 GB com as imagens do chat (BA-SOC-1). JPEG típico do app (~80–120 KB) dá ~150 KB por foto. Texto (recados, comentários, depoimentos ~0,6–1,2 KB; curtida + índice ~0,2 KB; entrada de feed ~80 B por contato) é desprezível no cenário de portfólio (< 20 MB/ano).
- **Fase 5, escrita:** postagem com 500 contatos ≈ 505 caminhos, ~40 KB + imagens (≤ ~300 KB por operação). W30 ampliado: até ~27 mil caminhos (~2,7 MB) num usuário muito ativo (write-sets); abaixo dos 16 MB, tempo a medir (V14).
- **Fase 5, download** (20 usuários, 10 contatos, 5 aberturas/dia, 2 postagens com foto por semana por pessoa): primeira página das Novidades = 20 entradas (~2 KB) + 20 postagens (~25 KB) + prévias. **Com cache das prévias por `postId` no aparelho (obrigatório; a prévia nunca muda):** só prévias novas, ~20/semana × 55 KB ≈ 1,1 MB/semana por pessoa → **~100 MB/mês**; fotos completas ao tocar (cache na sessão) ~5/dia × 200 KB → ~600 MB/mês; perfis, recados, comentários ~50 MB/mês. **Total social ≈ 0,75 GB/mês** (somado ao atual: ~2,5–3 GB de 10 GB). **Sem o cache das prévias:** 20 × 5 × 30 × ~1,1 MB ≈ **3,3 GB/mês** só nas Novidades. Exportação social: + até ~2,8 MB por pessoa (50 prévias).
- **Exportação (STEP-DEL-03, BR-DEL-014):** download ≈ 250 B por mensagem de texto + ~6,3 KB por mensagem com imagem (a miniatura vem com a mensagem; a imagem completa não é lida), mais ~10–20% de protocolo. Exemplo da BR-DEL-014 (1.000 mensagens, 100 imagens): ~0,9 MB. Usuário pesado do cenário acima (um ano, ~20 mil textos e ~1.500 imagens visíveis): ~15 MB por exportação. **10 exportações desse tamanho por mês = 150 MB = 1,5% dos 10 GB.** O arquivo gerado fica maior que o download por causa do base64 das miniaturas (~6 KB cada: 1.000 imagens ≈ 6 MB, não 4 MB). Sem custo de armazenamento (o arquivo fica no aparelho). Risco só com uso repetido em contas muito grandes; o botão fica desabilitado durante a geração.

---

## 9. Migração

**Decisão: sem script e sem migração no app.** Atualização de 2026-12-10 (decisão do usuário **D-WIPE**, registrada nos requisitos; substitui a limpeza tardia da BA-13): o app ainda não foi lançado e não há conversas importantes, então **os dados do projeto real são apagados na publicação do STEP-GRP-02** e tudo recomeça do zero. As regras novas tratam **só o formato novo**. A limpeza é feita pelo coordenador, com confirmação do usuário, no momento do deploy (nenhum agente nem script toca o projeto real). As linhas abaixo ficam como registro do plano anterior; as marcadas como obsoletas não se aplicam mais:

| Dado antigo | Tratamento |
|---|---|
| `messages/{chatId}` | Mesmo lugar e mesmo `chatId`. Mensagens sem `type` são lidas como `text` pelo Zod (`type` com default). Como têm mais de 60 min na data da implantação, nunca podem ser editadas ou apagadas para todos, então as regras não precisam tratá-las. |
| `conversations/{uid}/{otherUid}` (formato antigo) | **Obsoleto** (dados apagados no deploy). As regras novas negam qualquer escrita em chave sem `_` ou fora da ordem canônica, inclusive a exclusão pelo dono; por isso a limpeza tardia (W7, última linha) foi retirada. Plano anterior: ignorar no Zod e o app do dono apagar (BA-13 = A). |
| `chats` / `chatMembers` para 1:1 | Não existem (D1). Nada a criar. |
| `publicProfiles/{uid}` | Criado pelo app do dono ao entrar, se faltar (W1b: cópia de `users/{uid}/name` sem espaços nas pontas, gravada com o mapa do W2, que inclui o índice de e-mail). Nome antigo inválido (vazio ou > 60): não cria; a pessoa corrige em Editar perfil. Enquanto não existe, o app usa as cópias do nome (BR-PRF-003). Sem script. |
| Pedidos pendentes sem `sentRequests` | **Apagados na publicação do STEP-REQ-01** (Q-REQ-1 = A, mantida em 2026-12-14), como na D-WIPE: só `contactRequests`, pelo coordenador, com confirmação do usuário, junto com o deploy das regras novas (nenhum agente nem script toca o projeto real). Sem expiração, um pedido antigo sem par travaria o reenvio para sempre (a regra nega sobrescrever). Usuários, índice de e-mails, contatos, conversas e mensagens não são afetados; o app não trata pedidos sem `sentRequests`. Backup recomendado: exportar `contactRequests` pelo console antes. |
| Imagens (DM-12, STEP-ATT-01) | Nada a migrar: nenhum app gravou imagens antes. Mensagens e resumos existentes continuam válidos (as regras novas só acrescentam o ramo de imagem). Rollback das regras depois que imagens existirem: as mensagens continuam legíveis, mas `attachments` volta a ser negado pela raiz (a imagem completa não abre) até as regras do STEP-ATT-01 voltarem. |
| Dados de teste | Opcional: o usuário pode limpar o banco do projeto de desenvolvimento **pelo console**, por decisão própria. Nenhum script roda contra o projeto real. |

Deploy das regras: `npx firebase deploy --only database`, só depois de `npm run test:rules` passar. Implantar regras e app juntos: as regras novas rejeitam o formato antigo de envio (resumo sem `lastMessageId`, chave `{otherUid}`), então versões antigas do app param de enviar. Aceitável em portfólio (não publicado nas lojas).

---

## 10. Limitações das Security Rules do RTDB que moldaram o desenho

| Tema | Conclusão |
|---|---|
| Regras não são filtros | Cada leitura de lista precisa ser permitida no nó lido. Por isso todas as listas ficam sob o uid do leitor, `attachments` e leituras de mensagem avulsa usam regra **por id**, e `chatReads`/`presence`/`publicProfiles` são lidos **um por pessoa**. |
| Regra baseada na consulta (`joinedAt`) | **Funciona só com igualdade** (§10.1, V6): `.read` em `messages/$chatId` pode exigir `query.orderByChild === 'createdAt'`, `query.limitToLast <= n`, `query.startAt === joinedAt` e, para quem saiu, `query.endAt === leftAt`. `>=`/`<=` sobre `query.startAt`/`query.endAt` sempre negam. O app precisa sempre mandar essa forma de consulta. Exigimos também `limitToLast <= 100` para proteger a cota. **[V6]** |
| Paginação | Usar `endAt(createdAt, key)` (e descartar o item repetido), não `endBefore`. Membro ativo: `startAt` fica fixo em `joinedAt` e só `endAt` anda; a regra não restringe `endAt`. Quem saiu: só a janela `endAt(leftAt)` com `limitToLast` (ver §10.1, pendência da fase 3). **[V6]** |
| Edições em mensagens antigas | Um listener na consulta inteira baixaria tudo desde `joinedAt`. Como nada muda após 60 min, basta escutar por id só as mensagens carregadas mais novas que 60 min (A14). |
| Validação entre caminhos de uma mesma escrita | **Funciona**: a regra navega o estado novo com `newData.parent()…child(...)` até a raiz da operação e compara com `root` (estado antigo). Todos os `serverTimestamp()` de uma operação valem o mesmo `now`. **[V4]** |
| `unreadCount` +1 atômico | `increment(1)` é resolvido no servidor; a regra valida `newData.val() === data.val() + 1`. Duas mensagens simultâneas são aplicadas em sequência e chegam a 2. **[V1]** Confirmado: a regra vê o valor resolvido. Com o contador ausente, `data.val() + 1` nega; usar `(data.exists() ? data.val() : 0) + 1` (já assim em `«UNREAD_OK»`). |
| Contar filhos | **Impossível** (não há `numChildren()` nas regras). Os limites "até 20 membros" e "pelo menos 3" ficam só no app (BR-GRP-010). |
| "Último administrador" | As regras não conseguem verificar se resta outro admin. O app promove o membro mais antigo na mesma operação de saída (BR-GRP-010). |
| Concorrência | As escritas são aplicadas em série e cada uma é validada contra o estado atual. Pedidos cruzados simultâneos: só o primeiro passa (FR-SEC-002). Dois admins removendo um ao outro: só o primeiro passa (BA-3 = A). |
| Sem funções nas regras | As expressões se repetem (macros em [`rules-design.md`](rules-design.md)). Tamanho estimado do JSON: 35–50 KB, abaixo do limite de 256 KB. |
| Tempo do `onDisconnect` | **Confirmado no emulador (§10.1, V5):** `onDisconnect().update({ lastSeenAt: serverTimestamp() })` passa com a regra estrita `=== now` e grava o horário em que o servidor executa (a queda); com valor do cliente é negado no registro. As regras também valem na execução (com o marcador de conta excluída gravado depois, nada é gravado). Por isso `lastSeenAt` usa `=== now`. **[V5]** |
| Comparação de strings | A forma canônica do `chatId` 1:1 usa `auth.uid < outro`, com a mesma ordem do `<` do JavaScript (`chatIdFor()`). **[V2]** Confirmado. `«PEER»` precisa do guarda `!«PEER».contains('_')`: sem ele `alice_bob_carol` passaria como canônico (§10.1). |
| `null === null` | Usado para dizer "o campo não mudou" (`archivedAt`, `clearedAt`). **[V3]** Alternativa: comparar `exists()` antes de `val()`. |
| Excluir com `newData.parent()` | A regra de exclusão do anexo navega o estado novo a partir de um nó apagado. **[V7] confirmada em rascunho no emulador (2026-12-26, STEP-MSG-03).** |

As premissas [V1]–[V7] viram os primeiros testes de regras (fase 1, passo 0). Se alguma falhar, as alternativas acima já estão definidas.

### 10.1 Premissas verificadas no emulador (2026-12-10, STEP-GRP-01 / DM-0)

Testes em `rules-tests/premises.test.mts` com regras de sonda em `rules-tests/premises.rules.json` (namespace `demo-teams-premises` do emulador, projeto `demo-teams`; não fazem parte de `database.rules.json`). Ficam como regressão em `npm run test:rules`. Emulador do Database com firebase-tools 15.39 e JDK 21.

| # | Resultado | O que muda no desenho |
|---|---|---|
| V1 | **Confirmada.** `increment(1)` chega à regra já resolvido; `=== data + 1` aceita; duas mensagens seguidas e duas simultâneas chegam a 2; `increment(2)` e valor literal forjado são negados. Com o contador ausente, `data.val() + 1` **nega**. | Nenhuma: `«UNREAD_OK»` já usa `(exists ? val : 0) + 1` (testado). |
| V2 | **Confirmada.** `<` entre strings segue a ordem de code units do JavaScript (dígitos < maiúsculas < minúsculas; prefixo menor). `bob_alice` é negado para os dois participantes. | `«CANONICAL»` ganha `!«PEER».contains('_')` (ids malformados como `alice_bob_carol`; mesmo critério de `peerUid()`). |
| V3 | **Confirmada.** `null === null` vale para campo ausente nos dois estados; o outro participante não consegue criar nem apagar `archivedAt`. | Nenhuma. |
| V4 | **Confirmada.** Todos os `serverTimestamp()` de um `update()` valem o mesmo `now`; a regra navega `newData.parent()…` até outro caminho da mesma operação. | Nenhuma. |
| V5 | **Confirmada (2026-12-21, STEP-PRS-01).** `onDisconnect` com `serverTimestamp()` passa com `=== now` e grava o horário da execução (a queda), não o do registro; valor do cliente é negado no registro (com `<= now` passaria). Com o marcador de conta excluída gravado depois do registro, o `onDisconnect` não grava. `onDisconnect().cancel()` funciona. Um listener aberto é cancelado (`permission_denied`) assim que muda o dado de que a regra de leitura depende. | `lastSeenAt` com `=== now` (mais forte que o rascunho). O app cancela o `onDisconnect` antes de sair da conta e antes do W30, sem depender da revalidação (só testada no emulador). |
| V8 | **Confirmada (2026-12-27, sonda da fase 4).** Gravar `null` num caminho inexistente é avaliado pelas regras; com `.write` que exige `newData.exists()`, nega a operação inteira. | Ramo `!data.exists()` na anonimização do W30 ([rules-design](rules-design.md) §27.3). |
| V9 | **Confirmada (2026-12-27).** `.write` no nó pai que apaga só com o marcador no estado novo funciona mesmo com `.write: false` nos filhos; o `.validate` do marcador consegue exigir o nó ausente no estado novo. | Listas próprias apagadas pelo nó pai (§27.2). |
| V10 | **Confirmada (2026-12-27).** Com `«ALIVE»` no `.read`, o listener aberto pelo uid é cancelado (`permission_denied`) quando o próprio marcador aparece. | Outro aparelho perde o acesso na hora (BR-DEL-011/012); o app não mostra erro desses cancelamentos. |
| V6 | **Falhou em parte; substituída.** `query.orderByChild`, `query.limitToLast` (inclusive `<=`), `query.startAt` e `query.endAt` (também com `endAt(valor, key)`) chegam às regras, mas `query.startAt`/`query.endAt` **só aceitam `===`**: qualquer `>=`, `<=`, `<`, `>` nega, mesmo com teste de `null` antes. | Alternativa: `query.startAt === joinedAt` (o app já consulta `startAt(joinedAt)`, A12) e, para quem saiu, `query.endAt === leftAt`. Sem efeito na fase 1 (o 1:1 não usa `startAt`). Efeito na fase 3: ver abaixo. |

**Pendência da fase 3 (V6, quem saiu do grupo, BR-GRP-011) — resolvida pela Q-DM-5 = (a) em 2026-12-25 (última janela de 100):** com igualdade, quem saiu só lê a janela `startAt(joinedAt).endAt(leftAt).limitToLast(n)` — as últimas `n` mensagens antes da saída (n ≤ 100 pela cota). Paginar mais para trás exigiria `endAt < leftAt`, que a regra não consegue validar. Opções a decidir com a BA no planejamento da fase 3: (a) aceitar o histórico de quem saiu limitado às últimas `n` mensagens; (b) permitir `limitToLast` maior só para quem saiu (ex.: 500), com custo de download; (c) outra estrutura (ex.: cópia do histórico). Membros ativos paginam normalmente. `W19` (apagar conversa): a regra de grupo exige `query.startAt === max(joinedAt, clearedAt + 1)`, escrito com ternário (`«START»` em [`rules-design.md`](rules-design.md) §7); comparar `clearedAt` com `joinedAt` é sobre dados e funciona. Testado em `premises.test.mts` (V6).

---

## 11. Ordem de implementação (alinhada às fases de `docs/requirements/README.md`)

Em cada passo: regra + testes em `rules-tests/` ([`rules-tests.md`](rules-tests.md)) + schema Zod + atualização deste documento. Regras e app do mesmo passo são implantados juntos (§9).

### Fase 1 — parte B (regras e dados)

0. **Premissas no emulador:** V1, V2, V3, V4 e V6 de [`rules-tests.md`](rules-tests.md) §0 (V5 e V7 ficam para a fase 3). Se alguma falhar, aplicar a alternativa do §10 antes de seguir. **Feito (2026-12-10):** ver §10.1.
1. **Chaves** (`src/lib/keys.ts`): `isDirectChatId(id)` (= contém `_`), `peerUid(chatId, uid)`; testes unitários. `newGroupId()` só na fase 3. Macro `«ALIVE»` já em toda regra de escrita (não é preciso `deletedUsers` existir; sem o marcador a condição é sempre verdadeira), para não reabrir as regras na fase 4. **Feito (2026-12-10):** `«ALIVE»` em toda criação/alteração de `users`, `userEmails`, `contactRequests`, `contacts`, `conversations` e `messages`; exclusões continuam sem exigir. `deletedUsers/$uid` tem nó explícito com `.read`/`.write` `false`, `.validate` de `deletedAt` e `$other` falso; a escrita só é liberada na fase 4 (regra de `rules-design.md` §10). Testes em `rules-tests/database.rules.test.mts` ("conta excluída").
2. **SEC — pedidos e contatos** (FR-SEC-002/003/004):
   - `contactRequests`: `«REQ_CREATE_OK»` **sem** as partes de `sentRequests`, `declinedRequests` e `blocks`, que entram na fase 2. Ficam: `createdAt === now`, pedido cruzado válido, já contatos, destinatário existe, só sobrescreve vencido. *(Plano original; "só sobrescreve vencido" não entrou, ver abaixo, e foi substituído em 2026-12-14 por "nunca sobrescreve", passo 7.)*
   - `contacts`: `createdAt === now`, pedido não vencido (prazo adiado, STEP-REQ-02) e consumido na mesma operação (`«CONTACT_CREATE_OK»`); exclusão por qualquer um dos dois (já prepara FR-CON-001).
   - **Feito em 2026-12-10 (STEP-SEC-01), com estes ajustes:**
     - A **expiração de 30 dias** (BR-REQ-007: "só sobrescreve vencido", "cruzado vencido passa", "aceitar vencido nega") **não** entrou: pertence a `contact-requests` (fase 2, passo 7; adiada em 2026-12-14 para o STEP-REQ-02, backlog), e o app ainda mostra e aceita pedidos antigos. Aplicá-la agora deixaria pedidos antigos visíveis e impossíveis de aceitar. Por isso o pedido cruzado é negado **com qualquer idade**, e o remetente pode reenviar (sobrescrever) o próprio pedido pendente, que ganha `createdAt = now` (negado a partir do STEP-REQ-01, passo 7).
     - Pedido também é negado com contato de um lado só e para conta com marcador em `deletedUsers` (sem efeito até a fase 4).
     - Aceite exige os **dois lados** de `contacts` na mesma operação (`newData` do lado oposto), além de apagar o pedido; não há mais `!data.exists()` (consumir o pedido já autoriza; evita travar um pedido antigo que coexista com o contato).
     - Cancelar: o remetente pode apagar o próprio pedido (antes só o destinatário).
     - Excluir contato é simétrico como a criação: qualquer um dos dois pode apagar, mas só se o lado oposto também ficar `null` na mesma operação (W8). Apagar um lado só é negado, para nenhum dos dois ficar sem acesso ao chat e sem poder pedir de novo. Contato antigo de um lado só pode ser apagado pelo dono.
     - Dados antigos: a regra vale só para gravações novas; pedidos e contatos com `createdAt` antigo continuam legíveis, e pedidos antigos continuam aceitáveis e recusáveis (testado).
   - "Complete seu cadastro": W1 **sem** `publicProfiles` (entra no passo 6).
   - **Feito em 2026-12-11 (STEP-SEC-02, parte de dados):**
     - Gravação que o app envia (um único `update(ref(db), …)` na raiz; `user` = `auth.currentUser`):
       - `users/{user.uid}` = `{ name, email: user.email, createdAt: serverTimestamp() }`: `name` já passado por `NameSchema` (trim, 1–60); `email` **exatamente** `user.email` (sem trim nem minúsculas, a regra compara com `auth.token.email`).
       - `userEmails/{emailKey(user.email)}` = `user.uid`.
       - Nenhum outro caminho ou campo. Sem `user.email` (não deve ocorrer com login por e-mail) o app não grava.
     - Perfil e índice **andam juntos** (invariante de estado, não só da criação): `users/$uid` só é válido se, depois da operação, `userEmails/{chave do e-mail do token}` = `auth.uid`; `userEmails/$emailKey` só é válido se, depois da operação, `users/{auth.uid}` existe. Gravar um sem o outro (quando o outro ainda não existe) é negado. Exclusões não são afetadas (`.validate` não roda em `null`).
     - Índice: só a chave do e-mail do próprio token, só com o próprio uid, e só se estiver vazio ou já for do próprio uid. Índice de outro uid → a operação inteira é negada e nada é gravado (§9 dos requisitos: o app mostra "Não foi possível concluir o cadastro. Fale com o suporte.").
     - `name`: texto, 1–60, sem espaço no início nem no fim (`beginsWith(' ')`/`endsWith(' ')`). O regex das regras do RTDB não aceita `\s`/`\S` nem escapes de controle, então tab e quebra de linha nas pontas só são barrados pelo Zod (`.trim()`) no app.
     - `createdAt`: número, `=== now` ou igual ao valor gravado. **Ajuste ao `«CREATED_NOW»`:** a macro (imutável quando o nó existe) impediria a BR-SEC-004 de sobrescrever um perfil antigo **inválido** com `createdAt: serverTimestamp()`. Consequência aceita: o dono pode reiniciar o próprio `createdAt` para o horário do servidor (só ele lê esse campo); nunca pode gravar uma data do cliente.
     - `email` = `auth.token.email`; `$other` falso; `«ALIVE»` mantido.
     - Atualização futura do perfil (ex.: troca de nome, fase 2) continua válida sem reenviar o índice, desde que o índice já exista; conta antiga com perfil e **sem** índice terá de gravar os dois juntos.
     - Testes: `rules-tests/database.rules.test.mts`, bloco "completar cadastro (W1 sem publicProfiles, STEP-SEC-02)" e o teste de `«ALIVE»` ajustado para gravação conjunta.
3. **Mensagens 1:1** (FR-SEC-001, FR-HIS-001, FR-DLV):
   - Substituir o cálculo do outro uid hoje em `database.rules.json` (`$chatId.replace(auth.uid, '').replace('_', '')`, sem ordem canônica: hoje `messages/bob_alice` é gravável por Alice e Bob) por `«IN_DIRECT(auth.uid)»` + `«PEER»` + `«CANONICAL»` (com o guarda de `_` extra) no `.read` e no `.write`. Testes: id invertido, id com dois `_` e chat consigo mesmo negados.
   - `messages/$chatId`: `.indexOn ["createdAt"]`; `.read` por consulta (`orderByChild('createdAt')` + `limitToLast <= 100`), ramo 1:1; `$messageId/.read` (reenvio, A16); criação com `type: 'text'` e `«CAN_SEND»` (sem a parte de `blocks` até a fase 2). Sem edição/exclusão ainda.
   - O app passa a consultar `orderByChild('createdAt').limitToLast(100)` (decisão do usuário: a primeira página continua com 100). A troca para `limitToLast(50)` (BR-HIS-001) e a paginação com `endAt(createdAt, key)` (A12/A13, "carregar anteriores") ficam para o STEP-HIS-01; a regra já aceita qualquer limite até 100. Zod: `type` com default `'text'` para mensagens antigas.
   - **Feito em 2026-12-10 (STEP-SEC-03):** só o ramo 1:1; ids sem `_` (grupos) são negados até a fase 3.
     - `.read` (lista) e `$messageId/.read`: `«DIRECT»` + `«IN_DIRECT(auth.uid)»` + `«CANONICAL»` (com `«PEER»` não vazio, sem `_` e diferente de `auth.uid`). A leitura **não exige mais ser contato** (ex-contato lê o histórico, Q7 = A). A lista exige `orderByChild('createdAt')` e `limitToLast <= 100`; leitura simples, sem limite, por chave ou da raiz é negada.
     - Criação: `«CAN_SEND»` sem `blocks` (contato **nos dois lados**, destinatário sem marcador em `deletedUsers`, `«ALIVE»`), só se a mensagem não existe; formato `{ senderUid: auth.uid, type: 'text', text: 1–1000, createdAt: now }`, `$other` falso. Sem edição nem exclusão.
     - Mensagens antigas sem `type` continuam legíveis (a regra de leitura não valida dados); o Zod do app aplica o padrão `'text'`.
4. **Resumos chaveados por `chatId`** (FR-SEC-001, FR-UNR-001/004):
   - Regra completa de `conversations/$uid/$chatId` (§8 de [`rules-design.md`](rules-design.md)), já com `archivedAt`, `clearedAt`, `name` e `email`, para não reabrir na fase 3. O ramo de grupo fica inerte até existir `chatMembers`.
   - `name`/`email` do 1:1 são validados contra `users/{outro}` (funciona sem `publicProfiles`).
   - Envio W11 (com `increment(1)`), marcar como lida W17 **sem** `chatReads`. ~~Limpeza tardia dos resumos antigos (W7, última linha)~~: retirada, os dados antigos são apagados no deploy (§9). Zod do resumo novo; ordenação por `updatedAt` no app.
   - **Feito em 2026-12-10 (STEP-GRP-02):** só o ramo 1:1 (o ramo de grupo entra na fase 3, junto com `chats`/`chatMembers`; até lá ids sem `_` são negados).
     - Escrita: `$chatId` canônico e com `auth.uid` (mesmas guardas de `messages`). Dono: altera com `«ALIVE»`, apaga sem exigir. O outro participante: só altera (nunca apaga), com `«ALIVE»`, e só se `$uid` for o outro uid do `chatId`.
     - `«PREVIEW_OK»` na fase 1: a prévia que muda precisa apontar para uma mensagem **criada nesta operação** (`createdAt === now`), do mesmo autor (`lastSenderUid`), com o mesmo texto e tipo e `updatedAt` igual ao `createdAt` dela. Quem não é o dono só aponta para mensagem própria. A fase 3 relaxa a exigência de mensagem nova para W14/W15 (editar/apagar a última).
     - `«UNREAD_OK»`: dono grava 0 ou mantém; o outro soma exatamente 1 quando a prévia muda (`(exists ? val : 0) + 1`, V1) e mantém nos demais casos.
     - `archivedAt`/`clearedAt` só do dono (`=== now` ou inalterado); `name`/`email` iguais a `users/{outro}`; `lastMessageId` só com caracteres de chave de `push()` (1–40); `$other` falso. Sem `.indexOn`: a lista é lida inteira e ordenada no app.
5. Busca, horários, badges, status de envio: nada no banco além do acima.

### Fase 2
6. `publicProfiles` (regra de leitura completa, W1 com perfil público, W1b, W2) e sincronização do nome com `users`.
   - **Feito em 2026-12-17 (STEP-PRF-01, parte de dados):** regras em `database.rules.json` (texto e ajustes em [rules-design](rules-design.md) §13), 25 testes novos em `rules-tests/database.rules.test.mts` (bloco "perfil público (publicProfiles, STEP-PRF-01)"; [rules-tests](rules-tests.md) §2), Zod em `src/modules/profile/profile.schema.ts` com testes em `__tests__/profile.schema.test.ts`.
     - A leitura pelo `sentRequests` (W3) entrou aqui: o STEP-REQ-01 já criou `sentRequests` como par de `contactRequests`.
     - Invariante: com o perfil público existente, `users/{uid}/name === publicProfiles/{uid}/name` em qualquer estado (cláusulas nos dois nós). Conta sem perfil público ainda muda `users/name` sozinha.
     - **Caso do índice de e-mail (passo 2 acima):** o W2 e o W1b levam sempre `userEmails/{key} = me`; assim a conta antiga sem índice não tem a edição negada (testado).
     - `photo`: negada neste passo (gancho explícito). **Feito em 2026-12-18 (STEP-PRF-02):** validação da BR-PRF-002 ([rules-design](rules-design.md) §14), 8 testes novos (206 no total), `ProfilePhotoSchema`, gravações W2f.
     - **App** (MOB): W1 em `writeProfile` (cadastro e "Complete seu cadastro"), W1b ao entrar, W2 na tela Editar perfil, leitura com fallback para as cópias; tudo em [write-sets](write-sets.md) ("Conta e perfil"). Sem índice novo.
7. **Pedidos (DM-7, STEP-REQ-01; revisado em 2026-12-14; regras e testes implementados em 2026-12-14):** só `sentRequests`, acoplado a `contactRequests` (W3 enviar, W4 cancelar, W5 recusar, W6 aceitar). Detalhes em [rules-design](rules-design.md) §4 e [write-sets](write-sets.md).
   - Par `contactRequests` ⇄ `sentRequests` na criação (mesmo `createdAt === now`) e na exclusão (apagar um lado exige o outro ausente no estado novo).
   - **W5 (Q-REQ-2 = B):** o destinatário apaga o recebido e `sentRequests/{from}/{me}` na mesma operação; a regra (`«SENT_DELETE_OK»`) só deixa o destinatário apagar o enviado do remetente junto com o próprio recebido. Sem `declinedRequests`. O remetente pode reenviar na hora.
   - **Sem sobrescrever:** `«REQ_CREATE_OK»` ganha `!data.exists()`. Um pedido pendente, com qualquer idade, não é sobrescrito; o reenvio do próprio pedido, permitido desde o STEP-SEC-01, passa a ser negado (teste atual a inverter).
   - **Sem prazo:** aceitar não verifica idade (`«CONTACT_CREATE_OK»` como no STEP-SEC-01); W6 não apaga mais o "pedido meu vencido" (o cruzado é negado com qualquer idade, os dois sentidos nunca coexistem); sem W7 (limpeza de vencidos). `publicProfiles` lido pelo remetente enquanto o `sentRequests` existir, sem limite de idade (cláusula entra com quem vier depois entre STEP-REQ-01 e STEP-PRF-01).
   - **Publicação:** apagar os `contactRequests` pendentes do projeto real junto com o deploy (Q-REQ-1 = A, §9).
   - **STEP-REQ-02 (adiado em 2026-12-14) cancelado em 2026-12-28:** `declinedRequests`, a cláusula de 7 dias, a expiração de 30 dias e o W7 de pedidos não serão feitos; desenho e testes retirados ([rules-design](rules-design.md) §4.1, [rules-tests](rules-tests.md) §12).
8. **Contatos (DM-8, STEP-CON-02; revisado em 2026-12-14):** `blocks` e as condições de bloqueio em `«REQ_CREATE_OK»` e `«CAN_SEND»` (W8–W10). Não depende de `declinedRequests`.
   - **W9 (Q-CON-2 = B, BR-CON-007):** grava `blocks/{me}/{x}`, remove o contato dos dois lados, apaga `contactRequests/{me}/{x}` **e** `sentRequests/{x}/{me}` (o pedido dele some dos "Enviados" dele, em silêncio, como uma recusa) e os dois lados do meu pedido para ele. A regra garante pelo par: o bloqueador só apaga `sentRequests/{x}/{me}` junto com o próprio recebido, e um bloqueio que deixe o `sentRequests` do bloqueado é negado.
   - O bloqueio não é anunciado, mas pode ser percebido quando o bloqueado tenta reenviar (S-CON-1): a regra nega e o app mostra "Não é possível enviar um pedido para esta pessoa agora." (mensagem criada neste passo).
   - **Desenho fechado em 2026-12-17** (conferido contra `database.rules.json`, `rules-tests/` e `contacts.service.ts` depois do STEP-REQ-01 e do STEP-CON-01). Texto exato das quatro mudanças em [rules-design](rules-design.md) §12; testes em [rules-tests](rules-tests.md) §4.1; mapas e tratamento de erro em [write-sets](write-sets.md) W3, W9, W10. Resumo:
     - **`blocks/$uid/$blockedUid`** novo: lê e grava só o dono; criação só se não existe (imutável; BR-CON-005 = o app não regrava), `«ALIVE»`, alvo ≠ eu e com `users`, e `«BLOCK_CLEAN»`: no estado final não existe contato (dois lados) nem pedido (`contactRequests` e `sentRequests`, dois sentidos). Assim o W9 é tudo ou nada; um bloqueio "solto" que deixasse o pedido do bloqueado nos "Enviados" dele é negado. Exclusão (W10) só pelo dono, sem `«ALIVE»`.
     - **`«REQ_CREATE_OK»`**: as duas linhas de `blocks` (FR-REQ-001, BR-CON-003).
     - **`«CAN_SEND»`** (`messages/$chatId/$messageId/.write`): as duas linhas de `blocks`. A leitura do histórico **não** muda (BR-CON-002, privacidade).
     - **`conversations` (ramo de quem não é o dono)**: `«NO_BLOCK_OWNER»`, nega gravar no resumo de quem me bloqueou ou de quem eu bloqueei (BR-CON-003; sem isso o bloqueado ainda regravaria `name`/`email` sem mensagem). Ajustes previstos para a fase 3 (grupos) e a fase 4 (W30) anotados em rules-design §8.
     - **App** (MOB): `BlockSchema` (Zod), `blockUser` (W9, 7 linhas sempre), `unblockUser` (W10), `subscribeBlocks`; `explainDeniedRequest()` passa a devolver a mensagem neutra para qualquer rejeição não explicada. Sem índice novo, sem migração, sem dados antigos a tratar.
     - Q-DM-2/Q-DM-3 resolvidas (§12; BR-CON-008, BR-CON-009): só afetam o app (mensagem do bloqueador no W3, bloqueio a partir de conversa somente leitura, bloqueio mesmo se o pedido sumiu). As regras não mudam.

### Fase 3
9. Grupos: `chats`, `chatMembers` (com `name`, BR-PRF-006), ramo de grupo em `messages`/`conversations`, mensagens de sistema (W20–W25), `newGroupId()`.
   - **Desenho fechado em 2026-12-25 (STEP-GRP-03; a aplicar pelo MOB e testar no emulador):** [rules-design](rules-design.md) §16, [write-sets](write-sets.md) W12/W13/W20–W25 e "Leituras do grupo no app", [rules-tests](rules-tests.md) §9.1.
     - **Regras:** nós `chats` e `chatMembers`; ramos de grupo em `messages` (criação `text`/`image`/`system`; leitura por consulta com `«START»` e por id com a janela), `attachments` (leitura com a janela), `conversations` (escrita de grupo; `«NAME_KEEP_OK»`), `hiddenMessages` (com a janela). Sem `«MSG_EDIT»`/`«MSG_DELETE_ALL»` (MSG-02/03), sem `typing` (PRS-02), sem `chatReads` (PRS-03).
     - **Zod (MOB):** `GroupSchema` (`chats`), `ChatMemberSchema`, `MessageSchema` com `system` (`event`, `targetUid`, `name`); `MessageTypeSchema` ("tipos que o app grava") continua `['text','image']` no STEP-GRP-03 (o app só grava sistema a partir do STEP-GRP-04). `newGroupId()` em `src/lib/keys.ts` (usado pelo script de teste do emulador).
     - **Compatibilidade:** só ramos novos; o 1:1 não muda (298 testes atuais continuam valendo). Sem índice novo, sem migração, sem dado a limpar (não há grupos no projeto real antes do STEP-GRP-04).
     - **Fora do banco, mas registrado:** prévia de mensagem de sistema na aba Conversas (Q-DM-7) e avisos de sistema (BR-PSH-005) leem a mensagem por id.
10. Presença, digitando, `chatReads`, `privacySettings` (W26–W28, W17 completo). Premissa V5.
   - **STEP-PRS-02 (desenho de 2026-12-26):** `typing` em [rules-design](rules-design.md) §19, W27 em [write-sets](write-sets.md), testes em [rules-tests](rules-tests.md) §10.1 (arquivo próprio).
   - **Feito em 2026-12-21 (STEP-PRS-01, parte de dados):** `presence` e `privacySettings` em `database.rules.json` (texto em [rules-design](rules-design.md) §9), V5 confirmada, 28 testes novos (260 no total; [rules-tests](rules-tests.md) §0 e §10). Gravações e leituras do app em [write-sets](write-sets.md) (W26, W26b, W28, "Presença no app"). Zod a criar pelo MOB conforme §3.1 (`PresenceSchema`, `PrivacySettingsSchema`).
     - **Compatibilidade:** só nós novos; nada do app atual muda. Publicar as regras junto com o app do passo, após aprovação do usuário. Rollback: publicar a versão anterior das regras; `presence` e `privacySettings` ficam sem uso (podem ser apagados à mão depois, se desejado).
     - Pendentes: `typing` (STEP-PRS-02, W27) e `chatReads` + `showReadReceipts` em grupo (STEP-PRS-03, W17).
   - **STEP-PRS-03 (desenho de 2026-12-26):** `chatReads` em [rules-design](rules-design.md) §23 (variante B da Q-DM-11), W17 e "Lida no app" em [write-sets](write-sets.md), testes em [rules-tests](rules-tests.md) §10.2 (arquivo próprio). Zod `ChatReadSchema`. `privacySettings` sem mudança.
11. Editar (só texto, BR-MSG-007), apagar para todos, apagar para mim, arquivar, apagar conversa (W14–W19).
   - **STEP-MSG-02 (desenho de 2026-12-26):** `«MSG_EDIT»` e `«PREVIEW_REWRITE»` em [rules-design](rules-design.md) §18, W14 em [write-sets](write-sets.md), testes em [rules-tests](rules-tests.md) §7.1 (arquivo próprio). O MSG-03 acrescenta `deletedAt` às mesmas macros.
   - **STEP-MSG-03 (desenho de 2026-12-26):** `«MSG_DELETE_ALL»`, `«DELETED_SHAPE»`, `«NO_STALE_PREVIEW»`, exclusão do anexo (V7) e prévia `deleted` em [rules-design](rules-design.md) §22, W15 e A14 em [write-sets](write-sets.md), testes em [rules-tests](rules-tests.md) §7.2. Zod `MessageSchema.deletedAt`.
   - **Feito em 2026-12-21 (STEP-MSG-01, parte de dados):** `hiddenMessages` (W16) e `conversations/.../hiddenLastMessageId` em `database.rules.json` (texto em [rules-design](rules-design.md) §10), 18 testes novos (278 no total). Compatível com o app atual (só nó e campo opcional novos; W11/W13 não mudam). **Para o STEP-GRP-03:** ramo de grupo em `hiddenMessages` (membro, `«PARTICIPANT»`, mensagem existente; sistema incluída, BR-MSG-007) e a regra de grupo de `conversations` mantém `hiddenLastMessageId` só do dono, como `archivedAt`. **Para o STEP-MSG-03:** W15 não toca na marca.
12. Imagens: `attachments` + `image` (W13, 1024 px / 150 KB). Premissa V7.
   - **Feito em 2026-12-18 (DM-12, STEP-ATT-01, parte de dados):** só o ramo 1:1 (grupos entram com o passo 9); texto exato em [rules-design](rules-design.md) §15, 17 testes novos no emulador (232 no total; [rules-tests](rules-tests.md) §8), Zod `MessageImageSchema`/`AttachmentSchema`/`MessageSchema.image` com testes em `__tests__/schemas.test.ts`.
     - `messages`: `type` `text` ou `image`; texto exige `text` e proíbe `image`; imagem exige `image` (`thumbnail` JPEG base64 ≤ 6.000, `width`/`height` inteiros 1–1024, sem outros campos) e o anexo de mesmo id no estado final (BR-ATT-003). `text` (legenda) opcional, 1–1000.
     - `attachments/$chatId/$messageId`: leitura com as mesmas guardas de `messages/$chatId/$messageId` (participante, chave canônica; não exige contato nem ausência de bloqueio, FR-ATT-006); sem `.read` em `attachments/$chatId`. Criação só se o anexo e a mensagem não existem antes e a mensagem criada na mesma operação é do `auth.uid` e de tipo `image` (as permissões de envio, `«CAN_SEND»` com bloqueio e conta excluída, vêm da regra da mensagem). Sem sobrescrever nem apagar (o ramo de exclusão e a premissa V7 ficam para o W15).
     - `conversations`: `lastMessage === (MSG.text existe ? MSG.text : '')`; para texto nada muda (o texto sempre existe).
     - **Compatibilidade:** as regras só acrescentam ramos aceitos; o envio de texto (W11) e as leituras não mudam, então podem ser publicadas antes do app ou junto com ele. O app atual (sem STEP-ATT-01) mostra mensagem e prévia de imagem como "Mensagem não suportada nesta versão." (`messageBodyText` em `src/lib/format.ts`), sem travar. Como o STEP-ATT-01 não envia imagens, nenhuma imagem existe até o STEP-ATT-02; publicar o STEP-ATT-02 só depois que o app do STEP-ATT-01 estiver em uso.
     - **App** (MOB): leitura e cache em [write-sets](write-sets.md) ("A19 — Ver imagem completa"). Sem índice novo, sem migração.
     - **Publicação:** Regras publicadas no projeto Firebase real (`teams-fc3ac`) em 2026-12-18, com a confirmação do usuário, antes do merge do app do STEP-ATT-01 (compatíveis com a versão atual do app).
13. Avisos no app: nada no banco.

### Fase 4
14. `deletedUsers` + operação de exclusão (W30) + limpeza tardia de `blocks` (**DM-14, desenho de 2026-12-27**, validado em rascunho; [rules-design](rules-design.md) §25–§28).
   - **STEP-DEL-01:** `deletedUsers/$uid/.read` = vivo ou o próprio; `«ALIVE»` nos 19 `.read`. Gravação do marcador continua fechada. App: `isDeleted(uid)`, exibição e limpeza tardia (write-sets). Testes [rules-tests](rules-tests.md) §11.1. Publicar regras e app juntos; sem efeito para quem usa o app hoje.
   - **STEP-DEL-02:** marcador com `.validate` de todas as listas próprias; `.write` de nó pai em 5 listas; ramo W30 na anonimização de `conversations`. W30 novo (com `typing`), ordem do fluxo, BR-DEL-012/013 e "Concluir exclusão" em write-sets. Testes §11.2. Rollback das regras não devolve contas apagadas.
   - **STEP-DEL-03:** sem regra; W31 só leituras. Pode ser feito em paralelo ao DEL-02 (merge depois).
   - Zod (MOB): `DeletedUserSchema`; `ConversationSchema` já tem `name`/`email` opcionais (resumo anonimizado); `ChatMemberSchema.name` opcional.

### Fase 5 (DM-15, área social; desenho de 2026-12-28)
15. Um bloco de regras por passo, sempre com a sua linha no `.validate` do marcador, a sua parte do W30 e do W31 e o seu arquivo de testes ([rules-design](rules-design.md) §29). Regras e app do mesmo passo publicados juntos; cada passo só **acrescenta** nós, então o rollback é publicar as regras anteriores (os dados ficam sem tela e são apagados no W30 de quem tiver a versão nova; quem voltar à versão antiga com conteúdo social teria o W30 negado pelo marcador: no rollback, voltar também as linhas do marcador).
   - **SOC-01:** `socialProfiles`; macros §30. Sonda V12 antecipada aqui (5 testes em `premises.test.mts`); o primeiro uso nas regras é no SOC-02 (rules-design §39.3).
   - **SOC-02:** `scraps`, `socialOut` (ramo `scraps`), `socialRate` (`scrap`).
   - **SOC-03:** `testimonialsPending`, `testimonialsApproved`, ramo `testimonials` (com `wasApproved`).
   - **SOC-04:** `posts`, `postPhotos`, `postPreviews`, `photoCounts`, `feed`, `socialRate.post`. Sonda V14 (fan-out de 500 e W30 pesado). Cache de prévias obrigatório no app (§8). **Implementado (2026-12-29):** regras como rules-design §34, com uma mudança aceita na revisão: `postPhotos/$postId` exige também `photoCounts.updatedAt === now` (contador gravado na mesma operação). V16 (listener de lista após remover contato) fica com mitigação no app. O W39 só ganha `likes`/`comments` no SOC-05/06.
   - **SOC-05:** `likes`, `likeCount/.write`, ramo `likes`. Sonda V13. **Implementado (2026-12-29):** regras como rules-design §35, sem desvio; W39 grava `likes/me/p = null`; W30 desfaz as minhas curtidas (−1 só se o `get` achou a curtida). Exportação sem mudança (só os números das minhas postagens, BR-SOC-015). A38 com um listener em `socialOut/me/likes` por tela.
   - **SOC-06:** `comments`, campos `lastComment*` e `commentCount/.write`, ramo `comments`, `socialRate.comment`. Sonda V11. **Implementado (2026-12-29):** regras como rules-design §36 revisado (criar exige +1 e `lastCommentAt === now`; apagar exige `lastRemovedCommentId` e −1; ramo do marcador só na operação que cria o marcador). W39 grava `comments/me/p = null`; W30 desfaz os meus comentários com −k por postagem; exportação com os comentários que escrevi (BR-SOC-015).
   - **SOC-07:** nada no banco.
   - **SOC-08:** `visitSettings`, `visits`, ramo `visits` (pode vir antes do SOC-02; então cria `socialOut`). **Implementado (2026-12-30):** regras como rules-design §38.1 (apagar `visitSettings` só na operação que cria o marcador). W44–W47 no app (limpeza do dono ao abrir o app e o Meu perfil; não contatos só depois de carregar os contatos). W30 apaga as visitas que fiz; exportação com a configuração e as visitas que fiz, com nome e sem uid (as recebidas não entram, BR-SOC-015). Publicar as regras **antes** do app (app novo com regras antigas não salva a opção nem exclui a conta).
   - **SOC-09:** `reports` (tipo, motivo, data), `reportCopies` (vínculos e cópia), ramo `reports` de `socialOut`; marcador exige `reportCopies/me` ausente (Q-SOC-1 = C, rules-design §38.2–§38.3). Sonda V15 (e V12, chave calculada).
   - Sem migração (só nós novos), sem dado antigo a tratar.

### Fase 6 (DM-16; desenho de 2026-12-31)
16. Campos novos em `conversations` e `messages`, um bloco por passo, em sequência (MUT → PIN → MEN-01 → MEN-02), regras de cada passo publicadas **antes** do app do passo ([rules-design](rules-design.md) §40). Sem índice, sem migração, sem mudança no W30/W31.
   - **MUT-01:** `mutedAt` + `«OWNER_ONLY_OK»`. W50. Zod `ConversationSchema.mutedAt`. Testes [rules-tests](rules-tests.md) §14.1.
   - **PIN-01:** `pinnedAt` (novo só sem `archivedAt`) + `«OWNER_ONLY_OK»`. W51; W18 com `pinnedAt = null`. Limite de 3 no app. Testes §14.2.
   - **MEN-01:** `messages/.../mentions` + ramo `deletedAt`. W12 e W14 de grupo com o mapa; W15 sem mudança. Zod `MentionsSchema`/`MessageSchema.mentions`. Testes §14.3 (com V17).
   - **MEN-02:** `lastMentionAt`/`lastMentionBy` + `«OWNER_ONLY_OK»` + `«MENTION_PAIR»`. W12 com marca; W17/W19 limpam. Testes §14.4. Q-DM-20 = A: a regra fica como está; o app do mencionado ignora menções de quem ele bloqueou.

### Fase 7 (DM-17; desenho de 2026-12-31)
17. Nós novos `directory`, `discoverySettings`, `dismissedSuggestions` e mudanças em `users/name`, `sentRequests` e no marcador, em sequência (DSC-01 → 02 → 03), regras antes do app ([rules-design](rules-design.md) §46). Depois da fase 6 (Q-DSC-14 = A).
   - **DSC-01:** `discoverySettings`, `directory` (gravação e, recomendado, já o `.read` de consulta), `users/name`, marcador. W52, W53, W53b, W2 ampliado, W30, W31 (opção). Testes [rules-tests](rules-tests.md) §15.1.
   - **DSC-02:** `sentRequests.email` opcional; W3n; busca A49; limite de 50 no app. Testes §15.2.
   - **DSC-03:** `dismissedSuggestions` (+ linha no marcador); W54; sugestões A51; W31 (dispensadas). Testes §15.3.

---

## 12. Decisões do analista sobre a revisão (resolvidas em 2026-12-10)

Resolvidas pelo `business-analyst-senior` (registro em `docs/requirements/README.md` §9). Q-DM-2 e Q-DM-3 abertas e resolvidas em 2026-12-17 (afetam só o app do STEP-CON-02, não as regras). Q-DM-4 aberta e resolvida em 2026-12-18 (limite da foto, STEP-PRF-02). **Q-DM-5 a Q-DM-8 abertas e resolvidas em 2026-12-25 (STEP-GRP-03; "todas recomendadas": a, A, A, B).** **Q-DM-9 e Q-DM-10 abertas e resolvidas em 2026-12-26 (onda 15; A e A).** **Q-DM-11 a Q-DM-13 abertas e resolvidas em 2026-12-26 (onda 16; B, A, A).** **Q-DM-16 a Q-DM-18 abertas em 2026-12-28 e resolvidas em 2026-12-29 (fase 5, DM-15; "todas recomendadas": A, A, A); junto, Q-SOC-1 = C nos requisitos (rules-design §38.2–§38.3).** **Q-DM-20 aberta e resolvida em 2026-12-31 (fase 6, DM-16; A).** **Q-DM-21 aberta e resolvida em 2026-12-31 (fase 7, DM-17; A).**

| ID | Tema | Decisão | Referência |
|---|---|---|---|
| BA-1 | Leitura de `publicProfiles` por membros de grupos em comum | **A**: nome copiado em `chatMembers/{g}/{uid}/name`; foto só para contatos | BR-PRF-006 |
| BA-2 | Limites de 3–20 membros | **A**: só no app | BR-GRP-010 |
| BA-3 | Remoção simultânea entre admins; último admin | **A**: a segunda remoção falha ("Você não é mais administrador."); promoção do mais antigo pelo app | BR-GRP-010, GRP §9 |
| BA-4 | Exclusão apaga `name`/`email` dos resumos 1:1 dos outros | Confirmado | BR-DEL-002 |
| BA-5 | Rótulos ("Foto", "Mensagem apagada", sistema) no app | Confirmado | D6 |
| BA-6 | `archivedAt` / `clearedAt` | Confirmado | D3, D4 |
| BA-7 | Bloqueio não mexe nos "Enviados" do bloqueado | ~~**A**~~ **Substituída em 2026-12-14 pela Q-CON-2 = B:** bloquear apaga o `sentRequests` do bloqueado na mesma operação, como uma recusa | BR-CON-007 |
| BA-8 | Retenção de mensagens e imagens | **A**: enquanto o projeto existir | BR-DEL-010 |
| BA-9 | Tamanho das imagens | **B**: 1024 px / 150 KB (≤ 200.000 caracteres); S-ATT-1 alterada | BR-ATT-002, BR-ATT-006 |
| BA-10 | O que é editável | **A**: só texto | BR-MSG-007 |
| BA-11 | `lastReadAt` só em `chatReads` | Confirmado | D5 |
| BA-12 | `chats`/`chatMembers` só para grupos | Confirmado | D1 |
| BA-13 | Migração | **A**: sem migração. Substituído em 2026-12-10 pela **D-WIPE** (requisitos): dados antigos apagados no deploy do STEP-GRP-02, sem limpeza tardia nem tratamento do formato antigo | §9 |
| BA-14 | Ex-contato não lê o perfil público | Confirmado | BR-PRF-005 |
| BA-15 | Quem saiu continua lendo `chats`/`chatMembers` | Confirmado | BR-GRP-011 |
| BA-16 | Exclusão de conta sem mensagem de sistema nos grupos | Confirmado | BR-DEL-002 |
| BA-17 | ✓✓ em grupo com confirmação desligada | Confirmado | BR-PRS-006 |
| BA-18 | `sentRequests.name` opcional | Confirmado | REQ §8 |
| Q-DM-1 | Recusa (W5) no mesmo instante em que o remetente cancela (caminhos já apagados; a operação passa sem efeito) | **A** (resposta do usuário, 2026-12-14): sem mensagem ao destinatário; o pedido já some da lista em tempo real | FR-REQ-004, [rules-tests](rules-tests.md) §3 |
| Q-DM-2 | Eu bloqueei a pessoa e tento enviar um pedido para ela: a regra nega (linhas de `blocks` nos dois sentidos). Que mensagem o app mostra? | **A** (Q-CON-3 = A, 2026-12-17): "Você bloqueou esta pessoa. Desbloqueie para enviar um pedido."; o app lê `blocks/me/to` para distinguir; o bloqueado continua com a mensagem neutra (write-sets W3) | FR-REQ-001, BR-CON-008 |
| Q-DM-3 | O menu de uma conversa 1:1 somente leitura (ex-contato, sem pedido) oferece "Bloquear"? | **A** (Q-CON-4 = A, 2026-12-17): sim, em qualquer conversa 1:1; nome e e-mail vêm do resumo (write-sets W9). Junto: Q-CON-5 = A (BR-CON-009), o pedido que sumiu com a confirmação aberta não impede o bloqueio; o W9 passa igual | FR-CON-002, BR-CON-009 |
| Q-DM-5 | **(a)** (resposta do usuário, 2026-12-25: "todas recomendadas"). Era: Quem saiu ou foi removido do grupo só consegue ler, pela regra, a janela das últimas `n` mensagens antes da saída (V6: `query.endAt` só aceita igualdade, então não dá para paginar para trás de `leftAt`). Opções: **(a)** histórico de quem saiu limitado às últimas 100 mensagens antes da saída, com um aviso no topo (texto do UI); **(b)** `limitToLast` maior só para quem saiu (ex.: 500; até ~3 MB por abertura com miniaturas); **(c)** outra estrutura (cópia do histórico; caro e fora do plano Spark). Recomendação: **(a)**. O desenho do STEP-GRP-03 segue (a); (b) só muda uma constante | BR-GRP-011, FR-GRP-003, FR-HIS-001 |
| Q-DM-6 | **A** (2026-12-25). Era: Readmissão (STEP-GRP-05): uma entrada por pessoa, então o `joinedAt` novo substitui o antigo. O readmitido deixa de ver o histórico do período anterior (incluindo o que já tinha visto) e passa a ver só a partir da nova entrada. Opções: **(A)** aceitar (Q20 = A aplicada à nova entrada; simples); **(B)** manter os períodos anteriores visíveis (vários intervalos por membro; as regras não conseguem validar uma lista de intervalos numa consulta). Recomendação: **(A)**. Não muda o STEP-GRP-03 | BR-GRP-003, BR-GRP-011, FR-GRP-002 |
| Q-DM-7 | **A** (2026-12-25; junto com a P-GRP-D2 = A do design). Era: Prévia na aba Conversas quando a última mensagem do grupo é de sistema (os requisitos só definem "{autor}: {texto}", "Você: …" e "Foto"). Opções: **(A)** o próprio texto do aviso ("Ana adicionou Pedro", "Você saiu"), sem prefixo de autor; o app lê a mensagem por id (~150 B, só quando muda); **(B)** um rótulo genérico ("Atualização do grupo"). Recomendação: **(A)**. Sem mudança de regra em nenhuma das duas | FR-GRP-004, BR-GRP-004, FR-ATT-003 |
| Q-DM-8 | **B** (2026-12-25): regra aplicada no desenho ([rules-design](rules-design.md) §16.1 G13, §16.3). Era (privacidade, LGPD, minimização): A BR-GRP-011 (BA-15) deixa quem saiu ver a lista de membros **posterior** à saída: nome e uid de pessoas que entraram depois e com quem nunca dividiu o grupo. O motivo dado (nomes no histórico) só precisa dos membros até a saída. Opções: **(A)** manter (como está aprovado); **(B)** quem saiu lê só as entradas com `joinedAt` ≤ seu `leftAt`, uma por uid (as regras não filtram a lista: o app leria `chatMembers/{g}/{uid}` por id, só para os autores do histórico). Recomendação: **(B)** se o negócio aceitar a perda de "mudanças de membros posteriores"; senão (A) com o risco registrado. Se (B), a regra de `chatMembers` muda antes do STEP-GRP-03 ser publicado | BR-GRP-011, BR-PRF-006 |
| Q-DM-9 | **A** (resposta do usuário, 2026-12-26: "todas recomendadas"; junto, Q-MSG-11 = A: sem edição em conversa somente leitura, igual ao `«CAN_SEND»` do `«MSG_EDIT»`). Era (STEP-MSG-02): A S-MSG-3 (exceção L-MSG-1) deixa para o STEP-MSG-02 o caso em que a conexão cai **depois** do toque em enviar a edição: a gravação fica na fila do Firebase (não pode ser cancelada) e o servidor só confere o prazo de 15 min quando ela chega. O passo não define o que a tela mostra. Opções: **(A)** o balão mostra o texto novo na hora; aos 10 s, "Sem conexão com a internet."; quando a conexão volta, se o servidor aceitar fica o texto novo, se recusar (prazo vencido) o texto volta ao original com "O prazo para esta ação expirou."; **(B)** o balão só muda depois da confirmação do servidor (fica "salvando…" até lá) e, se recusar, "O prazo para esta ação expirou.". Recomendação: **(A)** (mesmo comportamento das outras ações da L-MSG-1). Não muda regra | FR-MSG-002, BR-MSG-001, S-MSG-3 |
| Q-DM-10 | **A** (2026-12-26). Era (STEP-GRP-04): "Dados do grupo" para quem **saiu** ou foi removido: pela Q-DM-8 = B, ele não lê mais a lista de membros (só a própria entrada e as de quem dividiu o grupo com ele, uma por vez). Opções: **(A)** quem saiu vê em Dados do grupo só o avatar, o nome atual do grupo e "Você não faz mais parte deste grupo.", sem lista de membros nem "{n} membros"; **(B)** mostra os membros que conseguir ler (os que dividiram o grupo com ele e aparecem nas mensagens carregadas), com um aviso de lista parcial; **(C)** não oferece Dados do grupo depois da saída. Recomendação: **(A)**. Não muda regra | FR-GRP-003, BR-GRP-011 |
| Q-DM-14 | **A** (resposta do usuário, 2026-12-27: "todas recomendadas"; estende a BR-DEL-007). Era: sobras de corrida da exclusão (pedido ou aceite que chega entre a leitura das listas e o W30) em `contacts/{outro}/{excluído}`, `contactRequests/{outro}/{excluído}` e `sentRequests/{outro}/{excluído}`. O app do dono da lista apaga a entrada ao encontrar o marcador (além de esconder, FR-DEL-002). **Sem mudança de regra:** os ramos de par atuais já aceitam, porque o `.validate` do marcador garante que o lado do excluído não existe (confirmado no rascunho; terceiro negado). | BR-DEL-007, FR-DEL-002; [write-sets](write-sets.md) "Limpeza tardia"; [rules-tests](rules-tests.md) §11.2 |
| Q-DM-15 | **A** (2026-12-27). Era: "autor" no arquivo exportado. O arquivo traz só o nome como o app mostra ("Você", nome atual, "Usuário excluído"), sem uid de ninguém (minimização). | BR-DEL-014, BR-DEL-006; [write-sets](write-sets.md) W31 |
| Q-DM-4 | BR-PRF-002 diz "no máximo 15 KB" e "até 20.000 caracteres", mas 20.000 caracteres (com o prefixo de 23) comportam só 14.982 bytes | **B** (resposta do usuário, 2026-12-18): limite de 20.503 caracteres na data URL inteira, para caber um JPEG de 15 KiB (15.360 bytes). Aplicado em regra, Zod e testes (20.503 aceito, 20.504 negado) | BR-PRF-002 |
| Q-DM-11 | **B** (resposta do usuário, 2026-12-26: "aceito recomendadas"). Era (STEP-PRS-03; privacidade): Confirmação de leitura em conversa **somente leitura** (1:1 com contato removido ou bloqueio; grupo de que saí ou fui removido). Os requisitos só dizem que o `lastReadAt` é lido "pelo outro participante". **(A)** a confirmação segue o histórico: quem participou continua vendo ✓✓ e o próprio `lastReadAt` continua sendo gravado (quem foi bloqueado veria quando o bloqueador lê). **(B, recomendada)** só em chat em que se pode enviar, como a presença: no bloqueio, remoção do contato ou saída do grupo, ninguém lê nem grava esse dado daí em diante; as mensagens antigas mostram só ✓ (ou nenhum sinal, a decidir pelo UI). | A: chave `«RR_GATE»` = participou; B: = `«CAN_SEND»` ([rules-design](rules-design.md) §23). Desenho e testes prontos para as duas. |
| Q-DM-12 | **A** (resposta do usuário, 2026-12-26). Era (STEP-GRP-05): Remover um membro que **acabou** de sair ou foi removido por outro admin no mesmo instante (a regra nega a segunda remoção). O §9 de group-chats cobre adicionar quem já é membro e promover (S-GRP-1), não remover. **(A, recomendada)** sem efeito, sem erro; a lista é atualizada (mesmo padrão da S-GRP-1). **(B)** mostrar uma mensagem (texto do UI). | Só app ([write-sets](write-sets.md) "Corridas do STEP-GRP-05"). |
| Q-DM-13 | **A** (resposta do usuário, 2026-12-26). Era (STEP-GRP-05): Mínimo de membros ao **remover**: a BR-GRP-001 diz 3 a 20, mas sair (STEP-GRP-04) já pode deixar o grupo com menos de 3. **(A, recomendada)** remover é permitido mesmo abaixo de 3 (igual a sair; o limite de 3 vale só na criação). **(B)** "Remover" fica indisponível quando o grupo ficaria com menos de 3 ativos. | Só app (BR-GRP-010; a regra não conta membros). |
| Q-DM-16 | **A** (resposta do usuário, 2026-12-29: "todas recomendadas"): cópia do momento da escrita, sem sincronizar; o desenho já era este (D-SOC-6), sem mudança de regra. Era (fase 5): nome do autor copiado em recados, depoimentos, comentários e curtidas: quando o autor muda de nome, quem **não** é contato dele continua vendo o nome antigo (contatos veem o atual por `publicProfiles`). **(A, recomendada)** cópia do momento da escrita, sem sincronizar (como `contacts`/`blocks`); **(B)** o W2 regrava todas as cópias (precisa do `socialOut` inteiro; escrita sem limite a cada troca de nome). | BR-SOC-003, BR-PRF-006; D-SOC-6 |
| Q-DM-17 | **A** (2026-12-29): risco aceito e registrado (§5.2, rules-design §38.1). Sem mudança de regra. Era (fase 5, privacidade): sem TTL nem servidor, a retenção de 30 dias das visitas depende do app (dono a cada abertura; visitante uma vez por dia, W47). Se os dois deixarem de usar o app, a visita fica além de 30 dias (só o horário e os dois uids; o dono não lê se desligar). **(A, recomendada)** aceitar e registrar o risco; **(B)** guardar só a data (sem hora) para reduzir o dado; **(C)** retirar o recurso de visitas. | BR-SOC-010, FR-SOC-014 |
| Q-DM-18 | **A** (2026-12-29): risco aceito (D-SOC-7); sem mudança de regra. Era (fase 5): bloqueio entre terceiros: o recado/comentário de Bruno no perfil ou postagem de Ana continua legível, **por um app modificado**, para Carol se Carol bloqueou Bruno ou Bruno bloqueou Carol (as regras não filtram listas). O app oficial esconde. **(A, recomendada)** aceitar (Bruno escreveu para os contatos de Ana; o bloqueio impede tudo o mais); **(B)** cópia por leitor (inviável no Spark). | BR-SOC-012; D-SOC-7 |
| Q-DM-19 | **A** (resposta do usuário, 2026-12-29: "sim, todas as recomendadas, pode publicar o firebase real para que eu possa testar"): assimetria aceita; a BR-SOC-012 é ajustada pelo analista; sem mudança de regra nem nó novo. Junto, confirmado: a exportação inclui os recados recebidos de autores que eu bloqueei. Era (revisão do STEP-SOC-02; conflito com a BR-SOC-012 "em qualquer sentido... em qualquer perfil"). Se Bruno **bloqueou** Carol, o app de Carol não tem como saber (`blocks/bruno` só Bruno lê; o bloqueado não é avisado, Q-DM-2) e continua mostrando os recados (e depois comentários, curtidas, depoimentos) de Bruno nos perfis e postagens de terceiros, antigos e novos. O sentido "Carol bloqueou Bruno" é escondido normalmente. **(A, recomendada)** aceitar a assimetria e ajustar a BR-SOC-012 (Bruno não grava nada para Carol nem lê o conteúdo dela; ela só vê o que ele escreve para os contatos de terceiros); **(B)** nó novo `blockedBy/{carol}/{bruno}` legível por Carol, gravado no W9 (revela o bloqueio, contra a Q-DM-2/BR-CON). | BR-SOC-012, D-SOC-7 |
| BA-SOC-1 | Para o analista (não é pergunta): a estimativa do §11 dos requisitos sobe para ~255 KB por foto (≈ 12,8 MB por pessoa; 50 pessoas ≈ 640 MB) e o cache de prévias no aparelho passa a ser requisito de desempenho/cota. | §8 |
| BA-SOC-2 | Para o analista: postagem **sem** `authorName` (quem lê já é contato do autor); curtida **com** `authorName` (a FR-SOC-010 mostra nome de não contatos). Ajustar a tabela do §8 dos requisitos. Depoimento pendente ganha `wasApproved` (marca "Editado" do design). | §8 dos requisitos |
| Q-DM-20 | **A** (resposta do usuário, 2026-12-31: "sim, as recomendadas"): regra como no desenho (D-P6-6); o analista ajusta BR-MEN-002, FR-MEN-001 e o §8 de mentions (mapa uid → nome escrito; marca "@" limpa no W17). Era (2026-12-31, STEP-MEN-01/02; conflito com a BR-MEN-002 "menos quem me bloqueou"). O autor não tem como saber quem o bloqueou (`blocks/{x}` só x lê; mesma situação da Q-DM-19), então não consegue tirar essa pessoa da lista de sugestões, e a regra não pode negar a menção sem revelar o bloqueio. **(A, recomendada)** a lista do autor tira só quem **ele** bloqueou (a regra também nega esse caso); quem bloqueou o autor pode aparecer na lista e ser mencionado, mas o app dele ignora a menção (sem faixa, sem marca "@", sem destaque "a você") pelo `senderUid`/`lastMentionBy`; ajustar a BR-MEN-002 e o exemplo da FR-MEN-001 ("Davi me bloqueou"). **(B)** a regra nega também quando o alvo bloqueou o autor: o envio falha com a mensagem neutra (revela o bloqueio na prática e a mensagem não sai). | BR-MEN-002, FR-MEN-001, FR-MEN-003; [rules-design](rules-design.md) §40.1 D-P6-6 |
| Q-DM-21 | **A** (resposta do usuário, 2026-12-31: "sim, todas recomendadas"): a regra obriga o W2 a regravar as entradas do diretório (D-DSC-4). Era (2026-12-31, STEP-DSC-01). Troca de nome com a opção ligada: a regra pode **obrigar** o W2 a regravar as entradas do diretório (D-DSC-4). Efeito colateral: num aparelho com a versão antiga do app, quem está encontrável não consegue trocar o nome (erro de gravação) até atualizar. **(A, recomendada)** obrigar na regra: o nome antigo nunca fica público depois da troca; versões antigas são raras (Expo Go, portfólio). **(B)** não obrigar: a troca sempre funciona, e o app novo corrige as entradas na próxima abertura; até lá o nome antigo continua na busca. | FR-DSC-001, BR-DSC-002; [rules-design](rules-design.md) §46.1 |
| BA-SOC-3 | Para o analista/UI: na exportação, o recado ou comentário que escrevi no perfil/postagem de um ex-contato fica sem o nome do dono quando não há resumo 1:1 com ele; texto genérico a definir (ex.: "Perfil de outra pessoa"). | BR-SOC-015 |

