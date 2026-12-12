# Conversas em grupo

> Proposta aprovada: **#16**. Prefixo de IDs: `GRP`. Fase: **3**. A estrutura de dados (§8) é implantada no início da fase 1 (Q11 = A).
> Status: **pronto para design e desenvolvimento** (Q11 = A, Q17 = A, Q18 = A, Q19 = A, Q20 = A).

## 1. Visão geral

**Objetivo.** Permitir conversas com 3 ou mais pessoas, aproximando o app do Teams.
**Sucesso.** Um grupo é criado com com até 20 membros (Q17 = A), e todas as funcionalidades de chat (não lidas, status, histórico, edição, anexos) funcionam em grupo.

## 2. Glossário

| Termo | Significado |
|---|---|
| Grupo | Conversa com nome, de 3 a 20 membros (incluindo o criador). |
| Membro | Participante do grupo. |
| Administrador | Membro que pode alterar o grupo e os membros. O criador é o primeiro administrador e pode promover outros (Q18 = A). |
| Mensagem de sistema | Aviso automático no chat ("Ana adicionou Pedro"). |

## 3. Usuários e permissões

| Ação | Membro | Administrador |
|---|---|---|
| Ler e enviar mensagens | Sim | Sim |
| Sair do grupo | Sim | Sim |
| Adicionar membros | Não | Sim |
| Remover membros | Não | Sim |
| Renomear o grupo | Não | Sim |
| Promover a administrador | Não | Sim |


## 4. Escopo

**Inclui:** criar grupo; nome do grupo e renomear; adicionar e remover membros; sair; administradores; mensagens de sistema; todas as funcionalidades de chat da fase 1 aplicadas a grupos.
**Fora do escopo:** foto do grupo (o avatar do grupo usa as iniciais do nome, BR-DSG-001); link de convite; grupos públicos; menções (@nome); enquetes; chamadas de voz e vídeo.

## 5. Fluxos

**Criar:**
1. Conversas → "Novo grupo".
2. Selecionar contatos (pelo menos 2).
3. Informar o nome do grupo (1 a 60 caracteres).
4. Tocar em "Criar". O grupo aparece em Conversas para todos os membros, com a mensagem de sistema "{criador} criou o grupo".

**Sair:** menu do grupo → "Sair do grupo" → confirmação.

## 6. Requisitos funcionais

**FR-GRP-001 — Criar grupo** (BR-GRP-001, BR-GRP-002)
- Dado que selecionei 2 ou mais contatos e um nome válido, quando crio, então o grupo aparece para todos os membros.
- Dado menos de 2 contatos selecionados, então o botão "Criar" fica desabilitado.
- Dado um nome vazio ou com mais de 60 caracteres, então vejo a mensagem de validação.
- Dado que a seleção ultrapassa 20 membros (contando comigo), então vejo "Um grupo pode ter no máximo 20 membros."

**FR-GRP-002 — Adicionar e remover membros** (BR-GRP-003, BR-GRP-004)
- Dado que tenho permissão, quando adiciono um contato, então ele passa a ver o grupo e só as mensagens a partir da entrada dele (Q20 = A), e todos veem "{ator} adicionou {nome}".
- Dado que removo um membro, então ele deixa de receber e enviar mensagens, mantém o histórico até a remoção (somente leitura), e todos veem "{ator} removeu {nome}".

**FR-GRP-003 — Sair do grupo** (BR-GRP-005)
- Dado que saio, então todos veem "{nome} saiu" e eu fico com o histórico somente leitura até apagar a conversa.
- Dado que sou o último administrador e saio, então o app promove o membro mais antigo (menor `joinedAt`) a administrador, na mesma operação da minha saída (BR-GRP-005).
- Dado que sou o último membro e saio, então o grupo é encerrado.

**FR-GRP-004 — Mensagens em grupo**
- Cada mensagem de outro membro mostra o nome e o avatar do autor.
- Não lidas, histórico, status de envio, edição e anexos seguem os mesmos requisitos da conversa 1:1.

**FR-GRP-006 — Renomear grupo** (BR-GRP-004, BR-GRP-008)
Como administrador, quero renomear o grupo, para refletir o assunto atual.
- Dado que sou administrador, quando abro o menu do grupo → "Informações do grupo" → toco no nome, altero e salvo, então todos os membros veem o novo nome na aba Conversas e no cabeçalho, e a mensagem de sistema "{ator} renomeou o grupo para "{nome}"".
- Dado que não sou administrador, então o nome aparece sem opção de edição.
- Dado um nome vazio ou com mais de 60 caracteres, então vejo a mensagem de validação e nada muda.
- Dado o mesmo nome atual, então o botão "Salvar" fica desabilitado.

**FR-GRP-005 — Bloqueio em grupo** (BR-GRP-006)
- Dado que bloqueei um usuário, quando ele está no mesmo grupo que eu, então ainda vejo as mensagens dele no grupo e ele não pode me adicionar a novos grupos.

## 7. Regras de negócio

- **BR-GRP-001.** Um grupo tem de 3 a 20 membros, contando o criador (Q17 = A). Exemplo: criador + 19 contatos = 20, permitido; + 20 contatos = 21, rejeitado.
- **BR-GRP-002.** Só podem ser adicionados contatos de quem adiciona (Q19 = A).
- **BR-GRP-003.** Um novo membro vê só as mensagens com `createdAt` ≥ seu `joinedAt` (Q20 = A). Exemplo: entrou às 10:00 → não vê a mensagem das 09:59. Garantido pela consulta e pelas regras.
- **BR-GRP-004.** Toda alteração de membros ou de nome gera uma mensagem de sistema com o horário do servidor. Exemplo: Ana renomeia "Projeto" para "Projeto 2027" → mensagem "Ana renomeou o grupo para "Projeto 2027"".
- **BR-GRP-005.** O grupo sempre tem pelo menos 1 administrador enquanto houver membros.
- **BR-GRP-006.** Quem me bloqueou ou quem eu bloqueei não pode me adicionar a um grupo, nem ser adicionado por mim.
- **BR-GRP-008.** Só administradores renomeiam o grupo. O nome tem de 1 a 60 caracteres, sem espaços nas pontas. Numa única operação, a renomeação grava o novo nome em `chats/{chatId}/name`, atualiza `name` no resumo de cada membro (`conversations/{uid}/{chatId}`, até 20) e grava a mensagem de sistema.
- **BR-GRP-009.** O grupo não tem foto. O avatar do grupo mostra as iniciais do nome do grupo (BR-DSG-001), com a cor derivada do `chatId` (BR-DSG-002).
- **BR-GRP-007.** Exclusão de conta: o usuário sai de todos os grupos, sem gerar mensagem de sistema, e as mensagens dele permanecem (Q8). Na lista de membros e nas mensagens antigas ele aparece como "Usuário excluído".
- **BR-GRP-010.** Os limites de 3 a 20 membros (BR-GRP-001) e a regra de sempre haver um administrador (BR-GRP-005) são aplicados pelo app, não pelas regras do banco (limitação técnica). Risco aceito: um app adulterado poderia ultrapassá-los, mas só adicionando os próprios contatos.
- **BR-GRP-011.** Quem saiu ou foi removido continua vendo o histórico até a saída, o nome do grupo e a lista de membros, inclusive renomeações e mudanças de membros posteriores (necessário para exibir os nomes no histórico). Não vê mensagens enviadas depois da saída.

## 8. Dados (impacto alto)

| Caminho | Proposta |
|---|---|
| `chats/{chatId}` (novo, só grupos) | `createdAt`, `createdBy`, `name` (1–60). Sem foto (BR-GRP-009). O tipo da conversa é derivado do `chatId` (com `_` = 1:1; sem `_` = grupo). |
| `chatMembers/{chatId}/{uid}` (novo) | `role` (`admin`/`member`), `joinedAt`, `leftAt` (opcional), `name` (cópia do nome do membro, BR-PRF-006). |
| `messages/{chatId}/{id}` | Novo campo `type` (`text`/`image`/`system`). Em grupos, a permissão depende de `chatMembers`; em conversas 1:1, de o usuário ser um dos dois uids do `chatId`. |
| `conversations/{uid}/{chatId}` | A chave passa a ser o `chatId`, em vez do uid do outro participante. |

Essa estrutura é adotada no início da fase 1 (Q11 = A), **só para grupos**. As conversas 1:1 não ganham nós em `chats`/`chatMembers`: a participação está implícita no `chatId` (os dois uids em ordem, separados por `_`, igual a hoje), e as mensagens existentes não mudam de lugar. `conversations` passa a usar o `chatId` como chave. Os ids de grupo nunca contêm `_`. **Não há migração** (BA-13 = A, ajustada em 2026-12-10 pela decisão D-WIPE): o app ainda não foi lançado e não há conversas importantes, então os dados de chat do projeto Firebase real são apagados na publicação do STEP-GRP-02 e o app recomeça do zero. O app não trata nem apaga resumos no formato antigo (`conversations/{uid}/{outroUid}`). São apagados **`conversations` e `messages`** (alcance confirmado pelo usuário em 2026-12-11). Detalhes técnicos: [`../../data-model/README.md`](../../data-model/README.md).

## 9. Erros e casos-limite

| Caso | Comportamento |
|---|---|
| Dois administradores removem um ao outro ao mesmo tempo | Vale só a primeira remoção. A segunda é rejeitada e quem tentou vê "Você não é mais administrador." |
| Membro removido com o chat aberto | O campo de envio some e aparece "Você não faz mais parte deste grupo." |
| Adicionar quem já é membro | Sem efeito, sem erro. |

## 10. Integrações

Apenas o Realtime Database (Q2 = B, custo zero):
- **Foto do grupo:** não existe; o avatar usa as iniciais do nome (BR-GRP-009).
- **Resumo da conversa e contador de não lidas:** são gravados pelo app de quem envia para cada membro, numa única operação. Por isso o limite é de 20 membros (Q17 = A).
- **Mensagens de sistema:** gravadas pelo app de quem fez a ação, de forma estruturada (`event`, `actorUid`, `targetUid`), e validadas pelas regras.
- **Avisos:** conforme [`push-notifications`](../push-notifications/README.md).

## 11. Requisitos não funcionais

- Testes de regras: quem não é membro não lê nem escreve; quem não é administrador não altera os membros; quem foi removido não envia.

## 12. Suposições

Nenhuma; os pontos pendentes estão nas perguntas.

## 13. Ordem de implementação

> Agentes: **BA** = `business-analyst-senior` · **DADOS** = `data-architect-nosql-senior` · **UI** = `ui-designer-senior` · **MOB** = `dev-mobile-senior`.
> **RG** = fluxos essenciais que todo passo precisa manter funcionando, no Android e no iOS: entrar → abas (Conversas, Contatos, Pedidos, Conta) → abrir um chat → enviar mensagem → sair (aba Conta). **DM-n** = passo n da ordem do modelo de dados ([`data-model` §11](../../data-model/README.md)). Ordem entre funcionalidades: [índice §4.1](../README.md#41-ordem-de-implementação-da-fase-1).
> Regras do banco e app do mesmo passo são publicados juntos (data-model §9). Rollback padrão: reverter o commit do passo e, se o passo mudou `database.rules.json`, publicar a versão anterior das regras.

Esta funcionalidade é entregue em duas fases. **Só os passos da fase 1 estão definidos agora** (a estrutura de dados, Q11 = A). Os passos da fase 3 (o recurso de grupos visível para o usuário) serão definidos quando a fase 3 for planejada.

| ID | Fase | Título | Escopo | Depende de | Agentes | Status |
|---|---|---|---|---|---|---|
| STEP-GRP-01 | **1** | Fundação: premissas das regras no emulador e chaves de conversa | §8 (`chatId` com `_` = 1:1); DM-0, DM-1 | — | DADOS, MOB | **Concluído** (PR #24, 7a0d8d7) |
| STEP-GRP-02 | **1** | Resumos de conversa chaveados por `chatId` | §8 (`conversations/{uid}/{chatId}`), BA-12, BA-13; entrega também FR-SEC-001, BR-SEC-001, BR-SEC-003 (resumos) e os dados de FR-UNR-001/004; DM-4 | STEP-GRP-01, STEP-SEC-03 | DADOS, MOB | **Concluído** (PR #27, 8ddefe5) |
| STEP-GRP-03 em diante | **3** | Grupos: criar, membros, sair, renomear, mensagens de sistema | FR-GRP-001 a 006, BR-GRP-001 a 011; DM-9 | fase 1 e fase 2 concluídas | — | **A definir na fase 3** |

### STEP-GRP-01 — Fundação: premissas das regras e chaves de conversa (fase 1)

- **Escopo:**
  - DM-0: confirmar no emulador as premissas V1, V2, V3, V4 e V6 ([`rules-tests.md`](../../data-model/rules-tests.md) §0). Se alguma falhar, DADOS aplica a alternativa do data-model §10 antes do próximo passo e atualiza o data-model.
  - DM-1: em `src/lib/keys.ts`, `isDirectChatId(id)` (contém `_`) e `peerUid(chatId, uid)`, com testes unitários; macro `«ALIVE»` preparada nas regras de escrita (sem efeito enquanto não existir `deletedUsers`).
  - Nenhuma mudança visível para o usuário.
- **Depende de:** nada. É o primeiro passo de dados da fase 1.
- **Agentes:** DADOS (premissas, macro, testes de regras), MOB (funções de chave e testes unitários).
- **O que deve continuar funcionando:** RG; `chatIdFor()` gera o mesmo id de hoje para conversas 1:1 (as mensagens existentes continuam no mesmo lugar); `npm run test:rules` continua passando.
- **Pronto quando:** as premissas estão registradas como confirmadas (ou substituídas) no data-model; testes unitários de `isDirectChatId`/`peerUid` passam, incluindo ids sem `_`.
- **Riscos e rollback:** uma premissa falhar muda o desenho dos passos seguintes; nesse caso, parar e voltar ao DADOS (e à BA, se houver efeito de negócio). Rollback: reverter o commit.

### STEP-GRP-02 — Resumos de conversa chaveados por `chatId` (fase 1)

- **Escopo:**
  - `conversations/{uid}/{chatId}` passa a usar o `chatId` como chave (§8), com a regra completa do resumo (DM-4; o ramo de grupo fica inativo até existir `chatMembers`).
  - O resumo novo leva `lastMessageId` e `updatedAt` do servidor, gravados na mesma operação da mensagem (FR-SEC-001, BR-SEC-001, BR-SEC-003); `name`/`email` validados contra `users/{outro}`.
  - A mesma operação de envio grava `lastSenderUid` e soma +1 em `unreadCount` do outro (dados de FR-UNR-001/004); abrir o chat zera o próprio `unreadCount` (W17 sem `chatReads`, DM-4). A exibição fica nos passos de UNR.
  - Sem migração e sem limpeza tardia (BA-13 = A, ajustada pela D-WIPE): na publicação, `conversations` e `messages` do projeto Firebase real são apagados e o app recomeça do zero. O app não lê, não exibe e não apaga resumos no formato antigo `conversations/{uid}/{outroUid}`.
  - **Alcance da limpeza (confirmado pelo usuário em 2026-12-11):** apagar `conversations` e `messages`. Usuários, `userEmails`, contatos e pedidos não são tocados.
  - Zod do resumo novo; ordenação por `updatedAt`.
- **Depende de:** STEP-GRP-01; STEP-SEC-03 (o resumo aponta para uma mensagem criada com as regras novas de `messages`).
- **Agentes:** DADOS (regra de `conversations`, write sets W11/W17/W7, testes de abuso de [`rules-tests.md`](../../data-model/rules-tests.md)), MOB (serviço de chat, schema). Usuário/responsável pela publicação: apagar `conversations` e `messages` no projeto real (D-WIPE).
- **O que deve continuar funcionando:** RG; abrir uma conversa pela aba Contatos (vazia logo após a publicação, porque `messages` é apagado); enviar mensagem atualiza a aba Conversas dos dois participantes; estados de lista do STEP-DSG-05.
- **Comportamento aceito (D-WIPE):** logo após a publicação, a aba Conversas começa vazia para todos; cada conversa aparece a partir da primeira mensagem enviada depois da publicação. O histórico anterior deixa de existir (`messages` também é apagado). Usuários, contatos e pedidos não são afetados pela limpeza. Não é regressão.
- **Pronto quando:** testes de regra cobrem gravar só o resumo (rejeitado), texto diferente da mensagem (rejeitado), data falsa (rejeitada), somar mais de 1 em `unreadCount` (rejeitado), outro usuário zerar meu contador (rejeitado); teste manual de envio entre duas contas nos dois sistemas.
- **Riscos e rollback:** é a mudança de maior impacto da fase 1 (chave de todas as conversas). Rollback: reverter o commit e as regras. Atenção: os dados de chat apagados na publicação (D-WIPE) não são recuperados pelo rollback; isso é aceito porque não há conversas importantes. Depois do rollback, o app antigo também começa com a aba Conversas vazia. Por isso, validar todo o passo no emulador antes de publicar e só então apagar `conversations` e `messages`.

### Fase 3 (a definir)

Os passos de criação de grupo, membros, administradores, renomear, sair e mensagens de sistema (FR-GRP-001 a FR-GRP-006, DM-9) serão definidos pela BA quando a fase 3 for planejada, a partir de STEP-GRP-03.

## 14. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-10 | Proposta #16 aprovada. |
| 2026-12-10 | Q2 = B: grupos continuam viáveis só com app + regras. Sem servidor, quem envia grava o resumo de cada membro, o que pede um limite menor de membros. A funcionalidade foi para a fase 3. |
| 2026-12-10 | Respostas finais ("confirmo tudo"): Q11 = A (estrutura no início da fase 1), Q17 = A (20 membros), Q18 = A (criador administrador), Q19 = A (só contatos), Q20 = A (só mensagens a partir da entrada). Documento pronto. |
| 2026-12-10 | Questões do design (rodada 1): renomear só por administradores, com mensagem de sistema (FR-GRP-006, BR-GRP-008); grupos sem foto, avatar com iniciais (BR-GRP-009). A foto de grupo tinha sido incluída pela analista, não pelo usuário, e foi retirada para alinhar ao design entregue. |
| 2026-12-10 | Revisão do modelo de dados: BA-1 = A (`chatMembers.name`), BA-2 = A (limites só no app, BR-GRP-010), BA-3 = A (§9 corrigido; promoção do mais antigo pelo app), BA-12 confirmado (`chats`/`chatMembers` só para grupos), BA-13 = A (sem migração), BA-15 confirmado (BR-GRP-011), BA-16 confirmado (BR-GRP-007). |
| 2026-12-10 | Adicionada a §13 "Ordem de implementação" (fase 1), alinhada ao data-model §11 e ao design. Só os passos da fase 1 (STEP-GRP-01 e 02) foram definidos; os da fase 3 serão definidos no planejamento da fase 3. As seções seguintes foram renumeradas (14 e 15). Nenhuma regra de negócio foi alterada. |
| 2026-12-10 | **D-WIPE** (decisão do usuário): o app não foi lançado e não há conversas importantes, então os dados de chat do projeto Firebase real são apagados na publicação do STEP-GRP-02 e o app recomeça do zero. Substitui a abordagem da BA-13 (resumos antigos ignorados e apagados pelo app do dono; conversas antigas fora da aba Conversas até a próxima mensagem): não há limpeza tardia nem tratamento de resumos no formato antigo. Alcance da limpeza (só `conversations` ou também `messages`) pendente de confirmação com o usuário na publicação. Atualizados §8 e STEP-GRP-02 (escopo, agentes, regressão, comportamento aceito, riscos e rollback). Nenhuma outra regra de negócio alterada. |
| 2026-12-11 | **D-WIPE, alcance confirmado** (decisão do usuário: "o app não foi lançado, o Firebase pode começar do zero"): no projeto real são apagados `conversations` e `messages`. Atualizados §8 e STEP-GRP-02 (escopo, agentes, regressão, comportamento aceito, riscos); pendência de alcance removida da seção de perguntas em aberto. Nenhuma regra de negócio alterada. |
| 2026-12-12 | Status dos passos atualizado a partir do histórico do git: STEP-GRP-01 concluído (PR #24, 7a0d8d7, 2026-12-10) e STEP-GRP-02 concluído (PR #27, 8ddefe5, 2026-12-11). Só documentação. |

## 15. Perguntas em aberto

Nenhuma.
