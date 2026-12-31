# Casos de teste das Security Rules

> Para `rules-tests/database.rules.test.mts` (emulador, projeto `demo-teams`). Personagens: **Alice** e **Bob** (contatos), **Eve** (atacante, logada), **Carol** (contato de Alice, não de Bob), **anônimo** (sem login). `NOW = { '.sv': 'timestamp' }`.
> ✅ = deve passar (`assertSucceeds`), ❌ = deve falhar (`assertFails`). Cada linha é um teste com nome descritivo em inglês (AGENTS.md §12).
> Datas antigas são semeadas com `withSecurityRulesDisabled` (ex.: `createdAt: Date.now() - 31 dias`). Na fase 2 elas servem para provar que **não há expiração** (expiração e intervalo após recusa cancelados em 2026-12-28; §12).

## 0. Premissas da plataforma (fazer primeiro)

Fase 1, passo 0: V1, V2, V3, V4, V6. Fase 3: V5 (presença) e V7 (anexos). Os demais blocos entram no passo correspondente do README §11 (fase 1: §1, §3 sem `sentRequests`/`declinedRequests`/bloqueio, §5 sem bloqueio, §6 sem `archivedAt`/`clearedAt` do app).

Resultado de 2026-12-10 (V1–V4, V6): [README](README.md) §10.1. V6 só vale com igualdade em `query.startAt`/`query.endAt`. **V5 confirmada em 2026-12-21 (STEP-PRS-01)**, bloco "V5" de `premises.test.mts` (5 testes, regras de sonda `v5Presence`, `v5PresenceLe`, `v5Gated`): `=== now` aceita o `onDisconnect` com `serverTimestamp()` e grava o horário da queda; valor do cliente negado; com marcador gravado depois, nada é gravado; `cancel()` funciona; listener aberto é cancelado na hora quando o dado da regra muda.

| # | Caso | Esperado |
|---|---|---|
| V1 | `increment(1)` em `unreadCount` com a regra `=== data + 1`; duas mensagens seguidas chegam a 2 | ✅ |
| V2 | Comparação `auth.uid < outro` entre strings; `chatId` não canônico (`bob_alice`) | ❌ no não canônico |
| V3 | Outro escreve prévia sem tocar em `archivedAt` ausente (`null === null`) | ✅ |
| V4 | `serverTimestamp()` em dois caminhos da mesma operação é igual ao `now` dos dois | ✅ |
| V5 | `onDisconnect().update({ lastSeenAt: TS })` registrado com a regra `=== now` (mais forte que o `<= now` previsto) | ✅ confirmada |
| V6 | Consulta `orderByChild('createdAt').startAt(x).endAt(y, key).limitToLast(50)` expõe `query.startAt/endAt/limitToLast` às regras | ✅ |
| V7 | Regra de exclusão que navega `newData.parent()` a partir de um nó apagado | ✅ **confirmada em rascunho (2026-12-26, STEP-MSG-03)**; o caso entra em `delete.rules.test.mts` (§7.2) com as regras reais |
| V8 | Gravar `null` num caminho que não existe, com `.write` que exige `newData.exists()` | ❌ **confirmada em sonda (2026-12-27, fase 4)**: o W30 inteiro seria negado se o resumo do outro não existisse; por isso o ramo `!data.exists()` (rules-design §27.3) |
| V9 | `.write` no nó pai que só apaga com o marcador no estado novo; `.write: false` nos filhos não impede; `.validate` do marcador exige o nó ausente | ✅ **confirmada em sonda (2026-12-27)** |
| V10 | Listener aberto pelo uid é cancelado (`permission_denied`) quando o próprio marcador aparece, com `«ALIVE»` no `.read` | ✅ **confirmada em sonda (2026-12-27)** |

## 1. Geral

| Caso | Esperado |
|---|---|
| Anônimo lê ou grava qualquer caminho novo | ❌ |
| Gravar campo extra (`$other`) em qualquer nó novo | ❌ |
| Ler a raiz de `users`, `publicProfiles`, `messages`, `attachments`, `presence`, `chatMembers` | ❌ |

## 2. Perfis

> **STEP-PRF-01 (DM-6): implementado em 2026-12-17** em `rules-tests/database.rules.test.mts`, bloco "perfil público (publicProfiles, STEP-PRF-01)" (25 testes; os 173 anteriores continuam passando). Helpers do bloco: `w1`, `w2` (também usado como W1b), `w8`, `w9`, `seedPublicProfiles`. **STEP-PRF-02: implementado em 2026-12-18** no sub-bloco "foto compacta (STEP-PRF-02, BR-PRF-002)" (15 testes; o teste do gancho virou "should reject any extra field in the public profile"); total 213. Limite de 20.503 caracteres (Q-DM-4 = B). Helpers: `setPhoto`, `seedPhoto`, `jpeg(n)`.

| Caso | Esperado | Status |
|---|---|---|
| Cadastro W1 completo (users + userEmails + publicProfiles) | ✅ | PRF-01 |
| W1 com `publicProfiles/name` diferente de `users/name` | ❌ | PRF-01 |
| W1b: conta com `users` e sem perfil público cria o perfil (mapa do W2; também só os dois campos do perfil, se o nome é igual) | ✅ | PRF-01 |
| W2: nome novo em `users` e `publicProfiles` juntos, `updatedAt` renovado | ✅ | PRF-01 |
| Alterar só `users/name` ou só `publicProfiles/name` com o perfil público existente | ❌ | PRF-01 |
| W2 de conta antiga sem índice de e-mail: sem a linha do índice / com a linha | ❌ / ✅ | PRF-01 |
| W2 com o índice de e-mail apontando para outro uid | ❌ | PRF-01 |
| Eve grava ou apaga `publicProfiles/alice` (também pelo W2 de Alice); anônimo grava | ❌ | PRF-01 |
| Nome vazio, só espaço, 61 caracteres, com espaço no início ou no fim, número, booleano / 60 caracteres, 1 caractere | ❌ / ✅ | PRF-01 |
| `updatedAt` do cliente (passado, agora, futuro), texto, `null`, ou ausente na gravação (só o nome) | ❌ | PRF-01 |
| Perfil público sem `name`; campo extra | ❌ | PRF-01 |
| Conta com marcador em `deletedUsers` cria o perfil público / apaga o próprio | ❌ / ✅ | PRF-01 |
| Foto válida, inclusive com exatamente 20.503 caracteres, renova `updatedAt` e mantém o nome | ✅ | PRF-02 |
| Data URL de um JPEG de 15 KiB (15.360 bytes = 20.503 caracteres) | ✅ | PRF-02 |
| Nome (W2) e foto (W2f) como duas gravações separadas, cada uma sozinha | ✅ | PRF-02 |
| Nome gravado e, em seguida, foto negada (20.504): o nome fica e a foto anterior continua | ✅ / ❌ | PRF-02 |
| Nome negado (índice de outro uid; nome inválido) e foto do mesmo "Salvar" gravada sozinha | ❌ / ✅ | PRF-02 |
| Foto sozinha sem perfil público existente / depois do W2 que o cria | ❌ / ✅ | PRF-02 |
| W2f-c: cria o perfil com o nome de `users` e a foto num único `update` (sem perfil / com perfil) | ✅ / ✅ | PRF-02 |
| W2f-c com nome velho depois de troca de nome em outro aparelho (nada é sobrescrito); Eve faz W2f-c para Alice | ❌ | PRF-02 |
| Foto junto com troca de nome (W2) e na criação (W1) | ✅ | PRF-02 |
| Foto com prefixo errado (PNG, maiúsculas, sem prefixo), espaço ou `<` no base64, três `=`, só o prefixo, vazia, 20.504 caracteres, número, booleano, objeto | ❌ | PRF-02 |
| Definir ou remover a foto sem `updatedAt` do servidor (só o campo, ou `updatedAt` do cliente) | ❌ | PRF-02 |
| Dono remove a foto com `updatedAt` (o nome continua) | ✅ | PRF-02 |
| W2 só com o nome mantém a foto | ✅ | PRF-02 |
| Eve, Bob (contato) ou anônimo definem ou removem a foto de Alice | ❌ | PRF-02 |
| Dono e contato leem a foto; quem tem pedido pendente lê (nos dois sentidos); Eve sem relação e anônimo não; ex-contato após W8 não | ✅ / ❌ | PRF-02 |
| Dono lê o próprio perfil | ✅ | PRF-01 |
| Contatos (dois lados) leem um ao outro | ✅ | PRF-01 |
| Contato de um lado só lê (nos dois sentidos) | ❌ | PRF-01 |
| Eve (sem relação) lê; anônimo lê; qualquer um lê a raiz `publicProfiles` | ❌ | PRF-01 |
| Pedido pendente gravado pelo W3: remetente lê o destinatário (`sentRequests`) e destinatário lê o remetente (`contactRequests`); terceiro não lê nenhum | ✅ / ❌ | PRF-01 |
| Pedido pendente de 31 dias: os dois leem (sem limite de idade) | ✅ | PRF-01 |
| Após cancelar (W4) ou recusar (W5), nenhum dos dois lê o outro | ❌ | PRF-01 |
| Após aceitar (W6), os dois leem (agora contatos) | ✅ | PRF-01 |
| Após remover o contato (W8), nenhum dos dois lê o outro (BR-PRF-005) | ❌ | PRF-01 |
| Após bloquear um contato ou um pedido pendente (W9), nenhum dos dois lê o outro | ❌ | PRF-01 |
| Listener já ligado em `publicProfiles` dos dois lados de um pedido pendente: depois de W5, W4 ou W9 é cancelado com `permission_denied` | ❌ (cancelado) | PRF-04 |
| Listener já ligado dos dois lados de um pedido pendente: depois de W6 continua vivo e recebe a troca de nome seguinte | ✅ | PRF-04 |
| Terceiro com pedido ou contato com um contato de Alice lê Alice | ❌ | PRF-01 |

## 3. Pedidos

> Fase 1 (STEP-SEC-01): implementados em `database.rules.test.mts` ("pedidos: pedido cruzado…" e "contatos: aceite atômico…") os casos sem `sentRequests`, `declinedRequests`, `blocks` e prazo, mais: dois pedidos opostos simultâneos (no máximo um gravado), contato de um lado só, aceite gravando só um lado, remetente aceitando o próprio pedido, excluir um lado só do contato (negado para os dois participantes), excluir contato antigo de um lado só (permitido ao dono), pedido antigo com `createdAt` do cliente continua aceitável. Na fase 1 o pedido cruzado é negado com qualquer idade e reenviar o próprio pedido pendente é permitido. **Esse reenvio passa a ser negado no STEP-REQ-01** (teste atual a inverter).
>
> **STEP-REQ-01 (2026-12-14):** todos os casos desta tabela sem `blocks` estão em `database.rules.test.mts` ("pedidos enviados (sentRequests)…"), e os blocos anteriores passaram a usar os conjuntos W3–W6. O teste "should let the sender cancel and resend their own pending request" foi invertido para "should reject resending a pending request, but allow it after cancelling (W4)". Os casos com `blocks` entram no STEP-CON-02.

| Caso | Esperado |
|---|---|
| W3 com `contactRequests` + `sentRequests` | ✅ |
| `contactRequests` sem `sentRequests` na mesma operação (e o inverso) | ❌ |
| `createdAt` passado/futuro | ❌ |
| `name`/`email` diferentes do perfil/token do remetente | ❌ |
| Pedido para si mesmo; para uid sem `users` | ❌ |
| Pedido quando já são contatos | ❌ |
| Pedido cruzado com o inverso pendente (FR-SEC-002), inclusive com 31 dias | ❌ |
| Sobrescrever pedido próprio pendente (recente e com 31 dias); `createdAt` original não muda | ❌ (BR-REQ-001/003; hoje permitido, STEP-SEC-01) |
| Pedido quando o destinatário bloqueou o remetente / o remetente bloqueou o destinatário | ❌ / ❌ (STEP-CON-02, §4.1) |
| Pedido para conta excluída; pedido feito por conta com marcador | ❌ / ❌ |
| Eve lê `contactRequests/alice` ou `sentRequests/alice` | ❌ |
| Remetente cancela (W4) | ✅ |
| Remetente apaga só `contactRequests/{to}/{eu}` ou só `sentRequests/{eu}/{to}` | ❌ |
| Eve apaga pedido entre Alice e Bob (`contactRequests` e/ou `sentRequests`) | ❌ |
| Destinatário recusa (W5): apaga `contactRequests/{eu}/{from}` e `sentRequests/{from}/{eu}` na mesma operação | ✅ (Q-REQ-2 = B) |
| Destinatário apaga só `sentRequests/{from}/{eu}`, sem o próprio recebido | ❌ |
| Destinatário apaga só o recebido, deixando `sentRequests/{from}/{eu}` | ❌ |
| Eve apaga `sentRequests/bob/alice` junto com `contactRequests/alice/bob` | ❌ |
| Após a recusa (W5), o remetente reenvia na hora (W3) | ✅ |
| Recusa (W5) no mesmo instante em que o remetente cancela (caminhos já apagados) | ✅ (sem efeito) |
| Aceitar depois do cancelamento / cancelar depois do aceite | ❌ / ✅ (sem efeito; os contatos ficam) |
| Destinatário aceita (W6) | ✅ |
| Aceitar pedido com 31 dias | ✅ (sem expiração) |
| Destinatário apaga `sentRequests/{from}/{eu}` fora do aceite ou da recusa | ❌ |
| Criar `contacts` sem apagar o pedido na mesma operação | ❌ |
| Criar `contacts` sem pedido (Eve se adiciona aos contatos de Alice) | ❌ |
| Contato com nome/e-mail diferentes do pedido ou `createdAt` ≠ `now` | ❌ |

## 4. Contatos e bloqueio

| Caso | Esperado |
|---|---|
| Alice remove os dois lados (W8) | ✅ |
| Bob remove os dois lados | ✅ |
| Eve apaga `contacts/alice/bob` | ❌ |
| Bloqueio W9 (sem pedido pendente; linhas de pedido apagando caminhos inexistentes) | ✅ |
| W9 com pedido pendente do bloqueado: depois dele, `contactRequests/{eu}/{bloqueado}` e `sentRequests/{bloqueado}/{eu}` não existem | ✅ (BR-CON-007, Q-CON-2 = B) |
| W9 que apaga `contactRequests/{eu}/{bloqueado}` mas deixa `sentRequests/{bloqueado}/{eu}` | ❌ |
| Apagar `sentRequests/{x}/{eu}` sozinho (sem o bloqueio e sem o próprio recebido) | ❌ |
| W9 com pedido meu pendente para o bloqueado: os dois lados do meu pedido saem | ✅ |
| Bloqueado reenvia pedido depois do W9 | ❌ (mensagem neutra no app, S-CON-1) |
| Eve lê ou grava `blocks/alice` | ❌ |
| Bloquear a si mesmo | ❌ |

### 4.1 STEP-CON-02 (DM-8): testes que `dev-mobile-senior` acrescenta

Novo `describe('bloqueios (blocks, STEP-CON-02)', …)` em `rules-tests/database.rules.test.mts`, com um helper `w9(me, x, copy?)` que grava **exatamente as 7 linhas** de [write-sets](write-sets.md) W9 e um `seedBlock(me, x)` (`createdAt: 1`, regras desligadas). Usar `w3`, `seedRequest`, `seedContacts`, `w11` e `chatId` já existentes; Eve faz o papel de terceiro. Os casos da tabela de §4 acima entram aqui. Os casos centrais (W9 nas três situações, W9 incompleto, formato, regravar, leitura por terceiros, conta excluída, desbloquear e reenviar, pedidos, mensagens e resumos com bloqueio, leitura do histórico) foram exercitados num rascunho fora do repositório (2026-12-17) e passam com as regras de [rules-design](rules-design.md) §12; os 116 testes atuais continuam passando. `email` com 255 caracteres e tipos não string não foram exercitados.

**`blocks`: gravar, ler, desbloquear**

| Caso | Esperado |
|---|---|
| W9 de Alice sobre Bob contato: depois, `contacts/alice/bob` e `contacts/bob/alice` não existem e `blocks/alice/bob/createdAt` é número do servidor | ✅ |
| W9 a partir do pedido recebido de Bob: `contactRequests/alice/bob` e `sentRequests/bob/alice` somem | ✅ (BR-CON-007) |
| W9 com pedido de Alice para Bob pendente: `contactRequests/bob/alice` e `sentRequests/alice/bob` somem | ✅ (§9) |
| Só `blocks/alice/bob`, sem apagar o contato (que existe) | ❌ (`«BLOCK_CLEAN»`) |
| W9 sem a linha `contacts/bob/alice` | ❌ |
| W9 sem as linhas do pedido recebido (com pedido de Bob pendente) / sem só `sentRequests/bob/alice` | ❌ / ❌ |
| W9 sem as linhas do meu pedido (com pedido de Alice para Bob pendente) | ❌ |
| `createdAt` do cliente; campo extra; `name` com 61 caracteres; `email` com 255; `name`/`email` não string | ❌ |
| `name` e `email` vazios (`''`, resumo sem nome) | ✅ |
| Bloquear a si mesmo; bloquear uid sem `users` | ❌ / ❌ |
| Regravar um bloqueio existente (W9 de novo) / alterar `blocks/alice/bob/name` | ❌ / ❌ (BR-CON-005 é feito pelo app) |
| Alice lê `blocks/alice` | ✅ |
| Bob (bloqueado) lê `blocks/alice` ou `blocks/alice/bob`; Eve idem | ❌ |
| Eve grava `blocks/alice/eve` ou apaga `blocks/alice/bob` | ❌ |
| Anônimo lê ou grava `blocks/...` | ❌ |
| Conta com marcador em `deletedUsers` cria bloqueio / apaga o próprio bloqueio | ❌ / ✅ |
| Alice desbloqueia (W10); depois, Bob envia pedido para Alice (W3) | ✅ / ✅ (BR-CON-004) |
| Desbloquear não recria contato nem pedido (estado após W10) | ✅ |

**Pedidos com bloqueio** (`«REQ_CREATE_OK»`)

| Caso | Esperado |
|---|---|
| Bob (bloqueado por Alice) envia W3 para Alice | ❌ |
| Alice (bloqueadora) envia W3 para Bob | ❌ |
| Bob envia W3 para Eve (sem bloqueio entre eles) | ✅ (caso permitido) |
| Os dois se bloqueiam: o segundo W9 passa; nenhum dos dois envia W3 | ✅ / ❌ (§9 "Os dois se bloqueiam") |
| W9 a partir do pedido de Bob, depois Bob reenvia: negado e nada é gravado (`contactRequests/alice/bob` e `sentRequests/bob/alice` continuam ausentes) | ❌ (S-CON-1) |

**Mensagens e resumos com bloqueio** (`«CAN_SEND»`, `«NO_BLOCK_OWNER»`). Semear o contato nos dois lados **e** o bloqueio (estado que o W9 não deixa existir) para provar que a condição de `blocks` age sozinha, sem depender da remoção do contato.

| Caso | Esperado |
|---|---|
| Bob (bloqueado) envia W11 para Alice / Alice (bloqueadora) envia W11 para Bob | ❌ / ❌ |
| Bloqueio entre Alice e Eve não afeta o W11 entre Alice e Bob | ✅ (caso permitido) |
| Bob grava `conversations/alice/alice_bob/name` (sem mensagem) sem bloqueio / com bloqueio | ✅ / ❌ (BR-CON-003) |
| Alice (dona) zera o próprio `unreadCount` com o bloqueio ativo | ✅ |
| Bob e Alice leem o histórico (`orderByChild('createdAt').limitToLast(100)`) e uma mensagem por id com o bloqueio ativo | ✅ (BR-CON-002; privacidade) |

## 5. Mensagens 1:1

> Fase 1 (STEP-SEC-03): implementados em `database.rules.test.mts` ("mensagens 1:1: chave canônica, consulta e formato"), exceto W11 com resumos/`INC` (STEP-GRP-02) e bloqueio (fase 2). Também: `type` ausente, `image` (sem `image` e anexo; aceito com eles desde o STEP-ATT-01, §8), `system` ou `TEXT` negados; ids `_alice`, `alice_`, `alice__bob` e sem `_` negados; leitura por id permitida ao participante; mensagem antiga sem `type` legível; contato de um lado só não envia.

| Caso | Esperado |
|---|---|
| Alice envia W11 (mensagem + 2 resumos + `INC`) | ✅ |
| Envio sem ser contato dos dois lados (só um lado existe) | ❌ |
| Envio com bloqueio em qualquer direção | ❌ (STEP-CON-02, §4.1) |
| Leitura do histórico com bloqueio em qualquer direção | ✅ (BR-CON-002, §4.1) |
| Envio para conta excluída / por conta com marcador | ❌ |
| Eve grava em `messages/alice_bob` | ❌ |
| Alice ou Bob gravam em `messages/bob_alice` (id invertido), `messages/alice_bob_carol` ou `messages/alice_alice` | ❌ (DM-3; hoje o id invertido passa) |
| `senderUid` falso; `createdAt` ≠ `now`; texto vazio ou com 1.001 caracteres | ❌ |
| Sobrescrever mensagem existente (reenvio duplicado) | ❌ (o app trata como sucesso se `senderUid` = eu) |
| Apagar mensagem fisicamente (`null`) | ❌ |
| Alice lê com `orderByChild('createdAt').limitToLast(100)` (STEP-SEC-03) e `limitToLast(50)` (STEP-HIS-01) | ✅ |
| Leitura sem `orderByChild('createdAt')`, sem limite ou com `limitToLast(101)` | ❌ |
| Eve lê `messages/alice_bob` | ❌ |
| Ex-contato (após W8) lê o histórico | ✅ (Q7 = A) |
| Ex-contato envia | ❌ |

## 6. Resumos de conversa

> Fase 1 (STEP-GRP-02): implementados em `database.rules.test.mts` ("resumos de conversa chaveados por chatId"), com o envio W11 exato do app (`w11()`), exceto edição (W14, fase 3) e o apagamento de `name`/`email` pelo outro (exclusão de conta, fase 4). Também: apontar para mensagem já existente, `lastMessageId` com `/`, chave no formato antigo, invertida ou de grupo, e o outro participante apagar o resumo: todos negados.

| Caso | Esperado |
|---|---|
| Bob grava no resumo de Alice uma prévia sem mensagem na mesma operação | ❌ |
| Prévia com texto diferente da mensagem / tipo diferente / `updatedAt` diferente do `createdAt` | ❌ |
| Prévia apontando para mensagem de outro autor | ❌ |
| Prévia apontando para mensagem própria mais antiga que a atual | ❌ |
| `unreadCount` +2 numa mensagem; +1 sem mensagem nova; valor negativo | ❌ |
| Bob zera o `unreadCount` de Alice | ❌ |
| Alice zera o próprio `unreadCount` (W17) | ✅ |
| Bob grava `archivedAt` ou `clearedAt` de Alice | ❌ |

**STEP-MSG-04 (conferência, 2026-12-21; revisto pela D-MSG-1 no mesmo dia):** sem mudança de regra; bloco "arquivar e desarquivar (archivedAt, W18/W19, STEP-MSG-04, D-MSG-1)" (11 testes; total 289). Arquivada ⇔ `archivedAt` existe. Já existia "should keep archivedAt and clearedAt owner-only (W18/W19)".

| Caso | Esperado |
|---|---|
| Dono arquiva com `TS` (prévia e `unreadCount` intactos) | ✅ |
| Dono desarquiva / "Desfazer" (`archivedAt = null`) e arquiva de novo | ✅ |
| `archivedAt` do cliente (passado, futuro, antigo), texto, booleano | ❌ |
| Arquivar sem resumo | ❌ |
| Arquivar conversa somente leitura ou com bloqueio | ✅ |
| Outro participante, Eve, anônimo arquivam ou desarquivam | ❌ |
| Mensagem recebida (W11 do outro, contador +1) e mensagem enviada pelo dono: `archivedAt` fica (continua arquivada, D-MSG-1) | ✅ |
| W19 com `archivedAt = null` no mesmo update (apagar desarquiva, Q-MSG-10 = A) / pelo outro participante | ✅ / ❌ |
| Remetente apaga ou muda `archivedAt` do outro junto com a mensagem | ❌ |
| Conta com marcador arquiva ou desarquiva | ❌ |
| Alice arquiva, desarquiva e limpa (W18/W19) | ✅ |
| Bob apaga o resumo inteiro de Alice | ❌ |
| `name` diferente de `users/bob/name`; `email` diferente de `users/bob/email` | ❌ |
| Bob grava `name`/`email` corretos no resumo de Alice sem `publicProfiles/bob` existir (fase 1) | ✅ |
| Bob apaga `name`/`email` do resumo de Alice (exclusão de conta) | ✅ |
| Eve (não participante) grava em `conversations/alice/alice_bob` | ❌ |
| Bob grava no resumo de Alice com bloqueio em qualquer direção | ❌ (BR-CON-003, STEP-CON-02, §4.1) |
| Alice lê `conversations/bob` | ❌ |
| Edição da última mensagem atualiza as prévias sem mudar `unreadCount` (W14) | ✅ |
| Edição com `unreadCount` +1 | ❌ |

**STEP-MSG-05 (conferência, 2026-12-21):** sem mudança de regra; bloco "apagar conversa (clearedAt, W19, STEP-MSG-05)" (9 testes; total 298).

| Caso | Esperado |
|---|---|
| Dono apaga conversa não arquivada (W19 com `archivedAt = null`): `clearedAt` do servidor, `unreadCount = 0`, prévia intacta | ✅ |
| Dono apaga de novo depois (novo `clearedAt` substitui o antigo) | ✅ |
| `clearedAt` do cliente (passado, futuro, antigo), texto, booleano | ❌ |
| Dono remove `clearedAt` (aceito: `.validate` não roda em remoção; só reexibe o próprio histórico; o app não faz) / outro participante remove | ✅ / ❌ |
| W19 com `unreadCount` diferente de 0 | ❌ |
| W19 sem resumo | ❌ |
| W19 em conversa somente leitura e com bloqueio (arquivada: sai do arquivo) | ✅ |
| Outro participante, Eve, anônimo, conta com marcador apagam | ❌ |
| Mensagem nova depois de apagar: `clearedAt` fica, `unreadCount = 1`, `updatedAt >= clearedAt` | ✅ |
| Consulta 1:1 `startAt(clearedAt + 1).limitToLast(50)` e com `endAt(cursor)` (só mensagens depois do `clearedAt`) / sem limite / Eve | ✅ / ❌ / ❌ |

## 7. Editar e apagar

| Caso | Esperado |
|---|---|
| Autor edita texto com 14 min (`editedAt = now`) | ✅ |
| Autor edita com 16 min | ❌ |
| Outro usuário edita | ❌ |
| Edição sem `editedAt` ou alterando `senderUid`/`createdAt`/`type` | ❌ |
| Editar legenda de imagem ou mensagem de sistema | ❌ (BR-MSG-007) |
| Editar após ser bloqueado / após remoção do contato | ❌ |
| Autor apaga para todos com 59 min, removendo texto/imagem e o anexo (W15) | ✅ |
| Apagar para todos com 61 min / por outro usuário | ❌ |
| "Apagada" mantendo `text` ou `image` | ❌ |
| Editar ou "desapagar" mensagem apagada | ❌ |
| Apagar para mim (W16); Eve grava `hiddenMessages/alice` | ✅ / ❌ |

**STEP-MSG-01 (DM-11, parte): implementado em 2026-12-21**, bloco "apagar para mim (hiddenMessages + hiddenLastMessageId, STEP-MSG-01)" (18 testes; total 278). Helpers: `w16(user, id, isLast)`, `seedChat` (m0 antiga, m1 última, de Bob).

| Caso | Esperado |
|---|---|
| W16 da última com a marca no meu resumo (contador e resumo do outro intactos) / de uma antiga sem a marca | ✅ / ✅ |
| Valor diferente de `true`; mensagem inexistente; chat de outros; id de grupo (ainda sem ramo) | ❌ |
| Gravar `hiddenMessages/me/c` inteiro; regravar ou apagar uma entrada já escondida | ❌ |
| Com UMA entrada semeada, sem marcador: apagar a entrada, o ramo `{chatId}`, o nó `{uid}` ou via `update` na raiz | ❌ (permanente) |
| Com o marcador em `deletedUsers` (W30): apagar o nó inteiro com uma entrada | ✅ |
| W16 em conversa somente leitura e com bloqueio | ✅ |
| Eve grava ou apaga `hiddenMessages/alice`; anônimo grava | ❌ |
| Conta com marcador esconde (com ou sem a marca) / apaga `hiddenMessages/me` inteiro (W30) | ❌ / ✅ |
| Dono lê `hiddenMessages/me/c`; Bob, Eve, anônimo, raiz `hiddenMessages` | ✅ / ❌ |
| Marca sem a entrada escondida, ou apontando para outra mensagem não escondida / para uma escondida | ❌ / ✅ |
| Marca não texto, vazia, com espaço, com 41 caracteres | ❌ |
| Bob cria, troca ou apaga a marca do resumo de Alice | ❌ |
| W11 de Bob depois do W16: `lastMessageId` muda e a marca fica (prévia volta) / W11 de Alice com a marca | ✅ / ✅ |
| Marca por conta com marcador | ❌ |

### 7.1 STEP-MSG-02 (W14): `rules-tests/edit.rules.test.mts`

Arquivo novo, namespace `demo-teams-edit` (rules-design §17, §18). Personagens: Alice e Bob (1:1), grupo G com Alice, Bob e Carol, Eve. Mensagens semeadas com `createdAt` = agora − 1 min, − 14 min e − 16 min (regras desligadas).

| Caso | Esperado |
|---|---|
| Alice edita o próprio texto com 1 min e com 14 min (`text` + `editedAt = TS`), 1:1 e grupo | ✅ |
| W14 da última mensagem: prévia de Alice e de Bob (1:1) / de todos os ativos (grupo) com o texto novo; `unreadCount`, `updatedAt`, `lastMessageId` iguais | ✅ |
| Editar com 16 min | ❌ |
| Bob edita mensagem de Alice; Eve edita | ❌ |
| Edição sem `editedAt`; `editedAt` do cliente; `editedAt` na criação | ❌ |
| Edição que muda `senderUid`, `createdAt` ou `type`; que acrescenta `image`, `event`, `targetUid`, `name` ou `deletedAt` | ❌ |
| Texto vazio ou com 1.001 caracteres na edição / 1.000 | ❌ / ✅ |
| Editar imagem (legenda) ou mensagem de sistema | ❌ (BR-MSG-007) |
| Apagar a mensagem (`null`) pela edição | ❌ |
| Editar depois de bloquear ou ser bloqueado; depois da remoção do contato (W8); ex-membro do grupo (com `leftAt`); conta com marcador | ❌ |
| Prévia reescrita com texto diferente do novo; com `unreadCount` +1; com `updatedAt` = agora | ❌ |
| Prévia reescrita sem editar a mensagem na mesma operação (a mensagem não muda) | ❌ |
| Prévia reescrita apontando para outra mensagem (antiga, minha) / resumo cuja última é outra mensagem (corrida) | ❌ / ❌ |
| Só a mensagem editada, sem tocar nas prévias (mensagem antiga) | ✅ |
| Resumo com `hiddenLastMessageId === m`: a edição mantém a marca | ✅ |
| Envio novo (W11/W12/W13) depois da mudança: continua igual (regressão) | ✅ |

### 7.2 STEP-MSG-03 (W15, V7): `rules-tests/delete.rules.test.mts`

Arquivo novo, namespace `demo-teams-delete` (rules-design §21, §22). Personagens e semeadura como em §7.1, com mensagens de Alice de 1 min (`m1`, a última), 59 min e 61 min, uma de Bob, uma imagem com legenda e anexo, uma de sistema no grupo, e Dave com `leftAt` no grupo. Os 25 casos de sonda do rascunho cobrem as linhas marcadas com (s).

| Caso | Esperado |
|---|---|
| (s) W15 da última de texto, 1:1 e grupo, com a prévia `deleted` de todos os ativos: mensagem só com `senderUid`, `type`, `createdAt`, `deletedAt`; `unreadCount`, `updatedAt`, `lastMessageId` iguais | ✅ |
| (s) W15 de imagem com `attachments/c/m = null`, 1:1 e grupo (V7); o anexo some | ✅ |
| (s) W15 por caminhos de campo (`text = null`, `deletedAt = TS`) | ✅ |
| (s) Com 59 min / com 61 min | ✅ / ❌ |
| (s) Imagem apagada mantendo o anexo; só o anexo apagado (`update` e `remove`); anexo de outra mensagem junto com a exclusão de um texto | ❌ |
| (s) Bob apaga mensagem de Alice; Eve apaga; mensagem de sistema (inclusive o próprio autor) | ❌ (BR-MSG-007) |
| (s) `deletedAt` sem tirar `text`; `deletedAt` do cliente; `deletedAt` + `editedAt`; criar mensagem já apagada; apagar mudando `createdAt` | ❌ |
| Apagar mudando `senderUid` ou `type`; acrescentando `image`, `event`, `targetUid`, `name` | ❌ |
| (s) Depois de apagada: editar, apagar de novo, "desapagar" (voltar com `text`), `remove()` da mensagem | ❌ |
| (s) Chat somente leitura: bloqueio (qualquer sentido), contato removido (W8), quem saiu do grupo | ❌ (BR-MSG-013) |
| Conta com marcador `deletedUsers` apaga a própria mensagem | ❌ (BR-MSG-006) |
| (s) Prévia `deleted` sem apagar a mensagem; prévia `deleted` com `lastMessage` diferente de `''`; com `unreadCount` +1 | ❌ |
| (s) «NO_STALE_PREVIEW»: apagar a última sem a minha prévia, ou sem a do outro (1:1), ou no grupo sem a minha / grupo com a minha e só parte dos outros | ❌ / ❌ / ❌ / ✅ |
| (s) Prévia reescrita quando o resumo aponta para outra mensagem (corrida) | ❌ |
| (s) Resumo com `hiddenLastMessageId === m`: a marca fica | ✅ |
| (s) Última mensagem de imagem apagada no grupo com as prévias | ✅ |
| Membro do grupo lê `messages/g/m` apagada e `attachments/g/m` (= `null`) | ✅ |
| Regressão: W14 (editar), W11/W12/W13, W16 e mensagens de sistema W20–W25 continuam iguais; `npm run test:rules` inteiro passa | ✅ |

## 8. Imagens

> **STEP-ATT-01 (DM-12), 2026-12-18:** implementados em `database.rules.test.mts`, bloco "imagens (messages.image + attachments, STEP-ATT-01)" (17 testes; 232 no total, todos passam), só 1:1. Também cobertos: prévia "Foto" ou legenda diferente da mensagem, `lastMessageType: 'text'` numa imagem, legenda vazia ou com 1.001 caracteres (1 e 1.000 aceitos), miniatura e anexo fora do base64 ou só com o prefixo, anexo que não é texto, `image` ou anexo junto de mensagem de texto, anexo com id diferente do da mensagem, campo extra em `image`, apagar o anexo (negado para todos até o W15), W13 sem contato, com bloqueio nos dois sentidos, para conta excluída e por Eve; anexo legível por ex-contato e com bloqueio (FR-ATT-006); página do histórico traz a miniatura; W11 de texto sem mudança. **Fica para depois:** "membro de grupo lê anexo de antes da entrada" (passo 9, grupos) e exclusão do anexo no W15 com a premissa V7 (MSG).

| Caso | Esperado |
|---|---|
| W13 completo (`width`/`height` inteiros 1–1024) | ✅ |
| Mensagem de imagem sem anexo na mesma operação; anexo sem mensagem | ❌ |
| Anexo com 200.000 caracteres / com 200.001 caracteres ou sem prefixo | ✅ / ❌ (BR-ATT-002) |
| Miniatura com 6.001 caracteres | ❌ |
| `width` 0, 1025, 12.5, string; sem `height` | ❌ (BR-ATT-006) |
| Sobrescrever anexo existente | ❌ |
| Anexo gravado por quem não é o autor da mensagem | ❌ |
| Participante lê `attachments/c/m` por id | ✅ |
| Ler `attachments/c` (lista) | ❌ |
| Eve lê o anexo | ❌ |
| Membro de grupo lê anexo de antes da entrada | ❌ (STEP-GRP-03, §9.1) |

## 9. Grupos

| Caso | Esperado |
|---|---|
| Criar grupo W20 com 2 contatos | ✅ |
| Criar grupo com id contendo `_` | ❌ |
| Criar grupo com `createdBy` de outro / sem o criador como admin | ❌ |
| Criar grupo incluindo quem não é contato / com bloqueio em qualquer direção / conta excluída | ❌ |
| Sobrescrever `chats/g` existente sem ser admin | ❌ |
| Membro comum renomeia / adiciona / remove / promove | ❌ |
| Admin renomeia com `name` atualizado em todos os resumos e mensagem de sistema (W24) | ✅ |
| `name` do grupo num resumo diferente de `chats/g/name` | ❌ |
| Membro comum grava `name` no resumo de outro membro | ❌ (BR-GRP-008) |
| `chatMembers/g/x/name` diferente de `users/x/name` | ❌ (BR-PRF-006) |
| Membro atualiza o próprio `chatMembers/g/me/name` junto com W2 | ✅ |
| Membro comum altera o `name` de outro membro em `chatMembers` | ❌ |
| Gravar `photo` em `chats/g` | ❌ (BR-GRP-009) |
| Membro se promove a admin | ❌ |
| Membro altera o próprio `joinedAt` (para ver mensagens antigas) | ❌ |
| Membro que saiu se readmite (apaga `leftAt`) | ❌ |
| Admin adiciona contato dele (W21) | ✅ |
| Admin readmite quem saiu (novo `joinedAt`) | ✅ |
| Membro sai (W23); último admin sai promovendo outro | ✅ |
| Quem saiu age como admin | ❌ |
| Dois admins se removem: a segunda operação (o autor já tem `leftAt`) | ❌ (BA-3 = A, BR-GRP-010) |
| Admin que saiu ou foi removido tenta promover, remover ou renomear | ❌ |
| Membro lê com `startAt(joinedAt)` | ✅ |
| Membro lê sem `startAt` ou com `startAt ≠ joinedAt` (antes ou depois) | ❌ |
| Membro que apagou a conversa (`clearedAt + 1 > joinedAt`) lê com `startAt(clearedAt + 1)` / com `startAt(joinedAt)` | ✅ / ❌ |
| Membro com `clearedAt + 1 <= joinedAt` lê com `startAt(joinedAt)` | ✅ |
| Quem saiu lê com `endAt === leftAt` / sem `endAt` / com `endAt ≠ leftAt` | ✅ / ❌ / ❌ |
| Leitura de mensagem avulsa anterior ao `joinedAt` | ❌ |
| Quem saiu envia mensagem | ❌ |
| Escrever no resumo de quem saiu (exceto a mensagem da própria remoção) | ❌ |
| Mensagem de sistema `memberAdded` sem a entrada nova em `chatMembers` na mesma operação | ❌ |
| `memberRemoved` sem `leftAt = now`; `groupRenamed` sem mudar o nome; `adminPromoted` sem mudar o papel | ❌ |
| Mensagem de sistema em chat 1:1 | ❌ |
| Não membro lê `chats/g`, `chatMembers/g` ou `messages/g` | ❌ |
| Envio W12 com 20 membros (desempenho: tempo da regra aceitável) | ✅ |

### 9.1 STEP-GRP-03 (DM-9): testes que `dev-mobile-senior` acrescenta

Novo `describe('grupos (chats, chatMembers, ramo de grupo, STEP-GRP-03)', …)` em `rules-tests/database.rules.test.mts`. Regras em [rules-design](rules-design.md) §16 (ainda não executadas no emulador; todo caso que divergir volta ao DADOS). Os casos da tabela de §9 acima entram aqui, com os ajustes de §16.

**Personagens e helpers.** Alice (admin, criadora), Bob e Carol (membros; Bob e Carol **não** são contatos entre si), Dan (contato de Alice, fora do grupo, para W21), Eve (logada, sem relação), anônimo. Contatos nos dois lados: Alice–Bob, Alice–Carol, Alice–Dan. `G` = id de 20 caracteres sem `_`. Helpers: `w20(admin, members, g?)`, `w12(sender, g, active)`, `w13g(sender, g, active)`, `w21(admin, x)`, `w22(admin, x)`, `w23(me, promote?)`, `w24(admin, name)`, `w25(admin, x)` (mapas **exatos** de [write-sets](write-sets.md)); `seedGroup(g, members, {joinedAt, leftAt, role})` e `seedGroupMessage(g, id, {senderUid, type, createdAt})` com regras desligadas; `groupQuery(g, {startAt, endAt?, limit})`.

**Criar (W20) e `chats`**

| Caso | Esperado |
|---|---|
| W20 de Alice com Bob e Carol: `chats`, 3 entradas, `groupCreated`, 3 resumos (`unreadCount` 0 para Alice, 1 para os outros) | ✅ |
| Id com `_`, com 19 ou 21 caracteres, com `.`/espaço | ❌ |
| `createdBy` de outro; criador como `member`; sem a entrada do criador | ❌ |
| Membro que não é contato (Eve), contato de um lado só, com bloqueio em qualquer sentido, com `deletedUsers` | ❌ |
| Membro inicial como `admin`; `joinedAt` do cliente; entrada com `leftAt` | ❌ |
| Nome vazio, 61 caracteres, com espaço no início ou no fim / 1 e 60 caracteres | ❌ / ✅ |
| `photo`, `updatedAt` ou outro campo extra em `chats/g` | ❌ |
| Criar com `chats/g` já existente (sobrescrever por não admin; trocar `createdBy`/`createdAt` por admin) | ❌ |
| Apagar `chats/g` (qualquer um) | ❌ |
| W20 por conta com marcador | ❌ |
| `chatMembers/g/x/name` diferente de `users/x/name` / ausente | ❌ / ✅ |

**`chatMembers`: papéis, sair, nome (W21–W23, W25)**

| Caso | Esperado |
|---|---|
| Admin adiciona Dan (W21): entrada nova, `memberAdded`, resumos de todos os ativos e de Dan (com `name`) | ✅ |
| Carol (promovida a admin) adiciona Dan, que não é contato dela / admin adiciona contato com bloqueio em qualquer sentido | ❌ / ❌ |
| Membro comum adiciona, remove, renomeia, promove | ❌ |
| Admin readmite quem saiu (nó inteiro, sem `leftAt`, `joinedAt` novo) | ✅ |
| Quem saiu se readmite (apaga o próprio `leftAt` ou regrava o nó) | ❌ |
| Membro muda o próprio `joinedAt` (para trás ou para a frente) | ❌ |
| Membro se promove; membro muda o papel de outro | ❌ |
| Admin rebaixa outro admin ou a si mesmo (`admin` → `member`) | ❌ (BR-GRP-012) |
| Admin promove membro ativo (W25) / quem tem `leftAt` / W25 sobre quem já é admin (a mensagem `adminPromoted` nega a operação) | ✅ / ❌ / ❌ |
| Membro sai (W23) / último admin sai promovendo o mais antigo, sem mensagem de promoção | ✅ / ✅ |
| Gravar `leftAt` do cliente; regravar `leftAt` de quem já saiu | ❌ |
| Admin remove membro (W22) / remove outro admin | ✅ / ✅ |
| Dois admins se removem: a segunda operação | ❌ (BA-3 = A) |
| Admin que saiu ou foi removido adiciona, remove, renomeia ou promove | ❌ |
| Membro atualiza o próprio `name` igual a `users` (W2 do STEP-GRP-04) / diferente / o `name` de outro | ✅ / ❌ / ❌ |
| Apagar a entrada inteira de `chatMembers` (dono, admin, Eve) | ❌ |
| Campo extra em `chatMembers/g/x` | ❌ |

**Ler `chats`, `chatMembers`**

| Caso | Esperado |
|---|---|
| Membro ativo lê `chats/g` e a lista `chatMembers/g` | ✅ |
| Quem saiu lê `chats/g` (também depois de renomeação posterior à saída, BR-GRP-011) | ✅ |
| Quem saiu lê a lista `chatMembers/g` | ❌ (Q-DM-8 = B) |
| Quem saiu lê por id: a própria entrada / de quem estava no grupo com ele (ativo ou que saiu depois da minha entrada) | ✅ / ✅ |
| Quem saiu lê por id: de quem entrou depois da sua saída (Dan, W21 posterior) / de quem saiu antes da sua entrada / de quem foi readmitido depois da sua saída / uid sem entrada | ❌ / ❌ / ❌ / ❌ |
| Listener de Bob na lista `chatMembers/g` depois de Alice remover Bob (W22): cancelado ou sem dados novos (o app troca para a leitura por id) | ✅ |
| Eve, Dan (antes de entrar), anônimo leem `chats/g`, `chatMembers/g` ou `chatMembers/g/alice`; qualquer um lê a raiz `chats`/`chatMembers` | ❌ |

**Mensagens de grupo: enviar (W12, W13)**

| Caso | Esperado |
|---|---|
| Bob envia W12 para Alice e Carol | ✅ |
| Bob envia W13 (imagem + anexo) para Alice e Carol | ✅ |
| Bob e Carol se bloquearam (`blocks/bob/carol`): W12 e W13 de Bob passam e o resumo de Carol recebe a prévia | ✅ (FR-GRP-005) |
| Eve grava em `messages/G`; quem saiu envia; conta com marcador envia | ❌ |
| W12 que inclui o resumo de Eve (não membro) / de quem saiu antes | ❌ |
| W12 sem o resumo de um membro ativo (adicionado no mesmo instante) | ✅ (fica com a prévia anterior) |
| W12 com `typing/G/bob = null` (sem regra até o PRS-02) | ❌ |
| `type: 'system'` sem `event`; `system` com `text` ou `image`; `text` com `event`, `targetUid` ou `name` | ❌ |
| Mensagem de sistema em chat 1:1 | ❌ |
| Prévia no resumo de outro membro diferente da mensagem (texto, tipo, autor, data) / apontando para mensagem antiga | ❌ |
| `unreadCount` +2 ou sem mensagem nova no resumo de outro membro; zerar o contador de outro | ❌ |
| Outro membro grava `archivedAt`, `clearedAt` ou `hiddenLastMessageId` no meu resumo de grupo | ❌ |
| Membro comum muda ou apaga `name` no resumo de outro membro | ❌ (BR-GRP-008) |
| Dono grava `name` do próprio resumo igual a `chats/g/name` (quem saiu, depois de renomeação) / diferente | ✅ / ❌ |
| Eve (não membro) grava no próprio `conversations/eve/G` (oráculo) | ❌ |

**Mensagens de sistema (`«SYSTEM_EVENT_OK»`)**

| Caso | Esperado |
|---|---|
| `groupCreated` fora da criação; com `targetUid` | ❌ |
| `memberAdded` sem a entrada nova na mesma operação; com `targetUid` = eu; sem `targetUid` | ❌ |
| `memberRemoved` sem `leftAt = now`; de quem já tinha saído; com `targetUid` = eu | ❌ |
| `memberLeft` com `targetUid` de outro; sem gravar o meu `leftAt` | ❌ |
| `groupRenamed` sem mudar `chats/name`; sem `name`; com `name` diferente do novo nome; com `targetUid` | ❌ |
| `adminPromoted` sem mudar o papel; de quem já era admin; com `name` | ❌ |
| Evento fora da lista; `targetUid` vazio ou com 129 caracteres | ❌ |
| Editar ou apagar uma mensagem de sistema (sobrescrever o nó ou um campo) | ❌ (G10) |
| Bob esconde uma mensagem de sistema (W16) | ✅ (BR-MSG-007) |

**Ler mensagens de grupo (BR-GRP-003, BR-GRP-011, STEP-MSG-05)**

| Caso | Esperado |
|---|---|
| Membro lê `startAt(joinedAt).limitToLast(50)` / `+ endAt(cursor, key).limitToLast(51)` | ✅ / ✅ |
| Membro lê sem `startAt`, com `startAt(joinedAt − 1)`, com `startAt(joinedAt + 1)`, sem limite, com `limitToLast(101)`, sem `orderByChild('createdAt')` | ❌ |
| Membro com `clearedAt + 1 > joinedAt` lê com `startAt(clearedAt + 1)` / com `startAt(joinedAt)` | ✅ / ❌ |
| Membro com `clearedAt + 1 <= joinedAt` (readmitido depois de apagar) lê com `startAt(joinedAt)` | ✅ |
| Quem saiu lê `startAt(START).endAt(leftAt).limitToLast(50)` / sem `endAt` / com `endAt(leftAt − 1)` / com `endAt(leftAt + 1)` | ✅ / ❌ / ❌ / ❌ |
| A janela de quem foi removido inclui a mensagem `memberRemoved` (mesmo `createdAt` do `leftAt`) | ✅ |
| Mensagem por id: anterior ao `joinedAt` / igual / posterior ao `leftAt` (quem saiu) / inexistente (A16) | ❌ / ✅ / ❌ / ✅ |
| Eve e anônimo leem `messages/G` (consulta ou por id) | ❌ |
| Listener ativo de Bob em `messages/G`, depois de Alice remover Bob (W22) e depois de W19: não recebe mais mensagens novas (no emulador a consulta não é cancelada, só para de receber; revisão de 2026-12-25) | ✅ (nada novo chega) |
| Membro bloqueado por outro lê as mensagens dele no grupo | ✅ (FR-GRP-005) |

**Anexos de grupo**

| Caso | Esperado |
|---|---|
| Membro lê anexo de mensagem dentro da janela | ✅ |
| Membro novo (Dan, após W21) lê anexo de antes da entrada | ❌ (pendente do STEP-ATT-01) |
| Quem saiu lê anexo de depois da saída / de antes | ❌ / ✅ |
| Eve lê o anexo; qualquer um lê a lista `attachments/G` | ❌ |
| Anexo de grupo sem a mensagem de imagem / sobrescrever / apagar | ❌ |

**`hiddenMessages` de grupo (W16)**

| Caso | Esperado |
|---|---|
| Membro esconde mensagem da janela (com a marca no próprio resumo se é a última) / quem saiu esconde mensagem de antes da saída | ✅ / ✅ |
| Membro esconde mensagem de antes da entrada ou de depois da saída; Eve esconde mensagem do grupo | ❌ |

**Regressão 1:1 (sem mudança):** todos os 298 testes atuais continuam passando; em especial W11, W13 1:1, `«NO_BLOCK_OWNER»` no 1:1, W16 1:1, W18/W19 e a consulta 1:1 sem restrição de `startAt`.

### 9.2 STEP-GRP-04 (sem mudança de regra): `rules-tests/groups-create.rules.test.mts`

Arquivo novo, namespace `demo-teams-groups-create`; usa os mapas **exatos** que o app do STEP-GRP-04 grava (funções de `src/modules/groups/`), para provar que nenhuma regra precisa mudar (rules-design §20).

| Caso | Esperado |
|---|---|
| W20 do app com 2 e com 19 contatos (criador + 19 = 20) | ✅ |
| W20 do app com um contato bloqueado (qualquer sentido) / contato de um lado só | ❌ / ❌ |
| W23 de membro comum; de admin com outro admin ativo (sem promoção) | ✅ / ✅ |
| W23 do último admin promovendo o ativo de menor `joinedAt`, sem `adminPromoted` | ✅ |
| W23 do último membro ativo (só as próprias linhas) | ✅ |
| W23 de quem já saiu | ❌ |
| W2 do app com `chatMembers/g/me/name` em 2 grupos ativos / incluindo um grupo sem a minha entrada | ✅ / ❌ |
| "Dados do grupo": membro ativo lê `chats/g` e `chatMembers/g` | ✅ |

### 9.3 STEP-GRP-05 (sem mudança de regra): `rules-tests/groups-admin.rules.test.mts`

Arquivo novo, namespace `demo-teams-groups-admin`; usa os mapas **exatos** do app do STEP-GRP-05 (funções de `src/modules/groups/`), para provar que nenhuma regra precisa mudar (rules-design §24). Rodar sobre o arquivo de regras **depois** do merge do STEP-MSG-03.

| Caso | Esperado |
|---|---|
| W21 do app: um contato; três de uma vez (pares `chatMembers` + `memberAdded`, prévia da última); readmissão de quem saiu (novo `joinedAt`, sem `leftAt`, papel `member` mesmo se era admin) | ✅ |
| W21: não contato, contato de um lado só, bloqueio em qualquer sentido, conta excluída, quem já é ativo, por membro comum, por admin que já saiu | ❌ |
| W21: o readmitido não lê mensagem de antes da nova entrada (consulta e por id) | ❌ |
| W22 do app (o removido recebe a prévia da própria remoção) / remover quem já tem `leftAt` / por membro comum / segunda remoção entre admins | ✅ / ❌ / ❌ / ❌ |
| Depois do W22: ninguém grava no resumo do removido; o removido não envia | ❌ |
| W24 do app (nome em `chats`, mensagem com `name`, nome em todos os resumos ativos) / mesmo nome / com espaço nas pontas / 61 caracteres / por membro comum | ✅ / ❌ / ❌ / ❌ / ❌ |
| W25 do app / promover quem já é admin / quem saiu / por membro comum / rebaixar admin / promover sem `adminPromoted` (a regra aceita; registro de G12) | ✅ / ❌ / ❌ / ❌ / ❌ / ✅ |
| Mensagem de sistema de W21–W25 não aceita `deletedAt` (W15) nem edição | ❌ |

## 10. Presença, digitando, lida, privacidade

> **STEP-PRS-01 (DM-10, parte): implementado em 2026-12-21** em `rules-tests/database.rules.test.mts`, bloco "presença e privacidade (presence + privacySettings, STEP-PRS-01)" (23 testes) + 5 de premissa V5; total 260 (eram 232). Helpers do bloco: `w26` (registra o `onDisconnect` e grava a conexão), `w26Offline` (W26b), `w28`, `seedPresence`, `seedPrivacy`. Datas do cliente nos testes usam 1 s para trás ou 1 min para a frente (o "agora" local pode coincidir com o `now` do emulador). `typing` e `chatReads` ficam para PRS-02/03.

| Caso | Esperado | Status |
|---|---|---|
| W26: dono registra o `onDisconnect` e grava `connections/{id} = true` | ✅ | PRS-01 |
| W26b: dono tira a conexão e grava `lastSeenAt = TS`; outra conexão (outro aparelho) continua | ✅ | PRS-01 |
| Queda real (`goOffline`): o `onDisconnect` tira a conexão e grava `lastSeenAt` com o horário da queda | ✅ | PRS-01 |
| `lastSeenAt` do cliente (passado, futuro), texto, booleano; `onDisconnect` com data do cliente | ❌ | PRS-01 |
| Conexão com valor diferente de `true` (`false`, número, texto, timestamp, objeto); `connId` com 41 caracteres ou espaço | ❌ | PRS-01 |
| Campo extra em `presence` | ❌ | PRS-01 |
| Eve grava, apaga ou registra `onDisconnect` em `presence/alice`; anônimo grava | ❌ | PRS-01 |
| Conta com marcador fica online / grava W26b; apaga a própria presença (W30) | ❌ / ✅ | PRS-01 |
| Contato nos dois lados lê presença com as preferências ausentes / as duas ligadas | ✅ / ✅ | PRS-01 |
| Contato lê quando o dono desligou (o dono continua lendo a própria) / quando o leitor desligou (recíproco) | ❌ / ❌ | PRS-01 |
| Não contato, contato de um lado só, bloqueado, anônimo lê presença | ❌ | PRS-01 |
| Ler a raiz `presence` | ❌ | PRS-01 |
| Listener aberto de Bob em `presence/alice` é cancelado quando Alice desliga (W28) / quando o contato é removido | ✅ (cancelado) | PRS-01 |
| Participante grava `typing/c/me` com `updatedAt = now` | ✅ | PRS-02 |
| Gravar `typing` de outro uid / em chat em que não pode enviar | ❌ | PRS-02 |
| Não participante lê `typing/c` | ❌ | PRS-02 |
| `chatReads`: ver §10.2 | — | PRS-03 |
| W28: dono grava o nó inteiro com `updatedAt = TS` e muda de novo | ✅ | PRS-01 |
| Primeira gravação sem uma das chaves ou sem `updatedAt` | ❌ | PRS-01 |
| Alteração sem renovar `updatedAt` (ausente, do cliente, valor antigo) / com `TS` | ❌ / ✅ | PRS-01 |
| Chaves não booleanas (`'false'`, `0`, `'yes'`); campo extra | ❌ | PRS-01 |
| Eve grava ou apaga `privacySettings/alice`; anônimo grava | ❌ | PRS-01 |
| Conta com marcador grava / apaga as próprias preferências (W30) | ❌ / ✅ | PRS-01 |
| Dono e contato nos dois lados leem `privacySettings/alice`; Eve, contato de um lado só, anônimo, raiz `privacySettings` | ✅ / ❌ | PRS-01 |

### 10.1 STEP-PRS-02 (W27): `rules-tests/typing.rules.test.mts`

Arquivo novo, namespace `demo-teams-typing` (rules-design §17, §19). Substitui as três linhas PRS-02 da tabela acima.

| Caso | Esperado |
|---|---|
| Alice grava `typing/alice_bob/alice = { startedAt: TS, updatedAt: TS }`; renova só `updatedAt`; apaga | ✅ |
| `onDisconnect().remove()` registrado e executado na queda (`goOffline`) | ✅ |
| `updatedAt` ou `startedAt` do cliente; `startedAt` trocado por outro valor que não `TS`; sem `startedAt`; campo extra | ❌ |
| Alice grava `typing/c/bob` (de outro uid) | ❌ |
| Gravar sem poder enviar: ex-contato (W8), bloqueio em qualquer sentido, conta com marcador, chat não canônico, Eve | ❌ |
| Grupo: membro ativo grava; quem saiu grava / apaga a própria entrada | ✅ / ❌ / ✅ |
| Bob lê `typing/alice_bob`; Eve, anônimo, raiz `typing` | ✅ / ❌ |
| Grupo: membros ativos leem `typing/G` (também quem bloqueou o autor, S-PRS-4); quem saiu e Eve | ✅ / ❌ |
| W11, W12 e W13 com `typing/c/me = null` no mesmo `update` | ✅ |
| W11 com `typing/c/bob = null` (apagar o de outro) | ❌ |

### 10.2 STEP-PRS-03 (W17, `chatReads`): `rules-tests/reads.rules.test.mts`

Arquivo novo, namespace `demo-teams-reads` (rules-design §21, §23). Variante **B** da Q-DM-11 (decidida em 2026-12-26); as linhas [B] são obrigatórias. (s) = coberto pela sonda do rascunho.

| Caso | Esperado |
|---|---|
| (s) W17 completo (`unreadCount = 0` + `chatReads/c/me = { lastReadAt: TS }`) em 1:1 e grupo; dono lê o próprio | ✅ |
| (s) `lastReadAt` do cliente (passado, futuro); campo extra; gravar `chatReads/c/alice` sendo Bob; Eve; chat não canônico | ❌ |
| `lastReadAt` texto; nó sem `lastReadAt`; conta com marcador grava | ❌ |
| (s) Bob lê `chatReads/alice_bob/alice` com as preferências ausentes / ligadas | ✅ |
| (s) … quando Alice desligou / quando Bob desligou (recíproco) | ❌ / ❌ |
| (s) Eve, Carol (fora do 1:1), anônimo; ler `chatReads/c` inteiro; raiz `chatReads` | ❌ |
| (s) Grupo: membro ativo lê `chatReads/g/u` de outro membro / de quem desligou / quem saiu lê / não membro lê | ✅ / ❌ / ❌ / ❌ |
| (s) [B] 1:1 com bloqueio ou contato removido: ler o do outro / gravar o próprio | ❌ / ❌ |
| [B] Grupo: quem saiu grava o próprio `chatReads/g/me` | ❌ |
| (s) Dono apaga o próprio (W30), inclusive em chat somente leitura e com marcador | ✅ |
| (s) Listener de Bob em `chatReads/c/alice` é cancelado quando Alice desliga (W28) | ✅ (cancelado) |
| Listener cancelado quando o contato é removido (W8) / quando o leitor sai do grupo | ✅ (cancelado) |
| Regressão: W17 só com `unreadCount = 0` continua aceito; W28 e `presence` sem mudança | ✅ |

## 11. Exclusão de conta (fase 4, DM-14)

Desenho de 2026-12-27 (rules-design §25–§28). Casos marcados (s) já rodaram na sonda do rascunho; os demais são novos. Personagens extras: **Dave** (pediu contato a Alice), **Erin** (bloqueou Alice), **Frank** (bloqueado por Alice), **Gina** (já excluída), **Hank** (membro de grupo). Fixture "mundo de Alice": contato com Bob e conversa 1:1, pedido enviado a Carol, pedido recebido de Dave, bloqueios com Erin e Frank e conversas 1:1 com os dois, conversa 1:1 com Gina (sem o resumo de Gina), `chatReads`, `typing`, `hiddenMessages`, `presence`, `privacySettings`; grupo G1 (Alice única admin, Bob e Hank membros, Bob mais antigo), G3 (Alice e Bob admins), G4 (Alice única ativa) e G2 (Alice saiu).

### 11.1 STEP-DEL-01: `rules-tests/deleted.rules.test.mts` (`demo-teams-deleted`)

**Ajuste obrigatório:** `database.rules.test.mts`, teste `should deny reading or writing the deletedUsers marker from the app until phase 4`: manter as linhas de gravação (todas ❌ neste passo) e trocar as de leitura pelos casos abaixo.

| Caso | Esperado |
|---|---|
| (s) Logado vivo lê `deletedUsers/x` (existe e não existe) | ✅ |
| Anônimo lê `deletedUsers/x`; qualquer um lê `deletedUsers` (lista) | ❌ |
| (s) Marcado lê o próprio marcador / o marcador de outro | ✅ / ❌ |
| Qualquer um (inclusive o próprio) grava, regrava ou apaga `deletedUsers/*` | ❌ (abre no DEL-02) |
| **BR-DEL-011, caminho por caminho** (mundo de Alice + marcador semeado): Alice lê `users/alice`, `publicProfiles/alice`, `publicProfiles/bob`, `userEmails/bob@x,com`, `contactRequests/alice`, `sentRequests/alice`, `contacts/alice`, `blocks/alice`, `conversations/alice`, `chats/G1`, `chatMembers/G1`, `chatMembers/G2/alice`, `messages/{AB}` (consulta do app), `messages/G1` (consulta com `startAt(joinedAt)`), `messages/G2` (com `endAt(leftAt)`), `messages/{AB}/m1`, `attachments/{AB}/m1`, `presence/alice`, `presence/bob`, `typing/{AB}`, `chatReads/{AB}/alice`, `chatReads/{AB}/bob`, `hiddenMessages/alice`, `privacySettings/alice` | ❌ cada um (19 regras) |
| **Controle:** as mesmas leituras, mesmo mundo, **sem** o marcador | ✅ cada uma (prova que a cláusula não quebra leitura atual) |
| Toda a suíte atual (`npm run test:rules`), sem mudar nenhum teste além do ajuste acima | ✅ |
| (s) Listener de Alice em `conversations/alice` aberto antes do marcador é cancelado quando o marcador aparece (V10) | ✅ |
| Com o marcador de Alice: Bob lê o histórico 1:1 (consulta e por id) e o anexo de uma imagem de Alice | ✅ |
| Com o marcador de Alice (com `leftAt` em G1): Bob e Hank leem `chatMembers/G1` (inclui a entrada de Alice), `messages/G1` e anexo de Alice | ✅ |
| Com o marcador de Alice: Erin apaga `blocks/erin/alice` (limpeza tardia) / Eve apaga | ✅ / ❌ |
| Com o marcador de Alice: Bob envia mensagem 1:1, envia pedido, adiciona Alice a um grupo | ❌ (já existem; manter) |
| Marcado grava qualquer caminho (perfil, pedido, mensagem, contato, bloqueio, presença, typing, chatReads, `chatMembers/name`) | ❌ (já existem em "conta excluída («ALIVE»)") |

### 11.2 STEP-DEL-02: `rules-tests/account-deletion.rules.test.mts` (`demo-teams-account-deletion`)

Contexto de Alice com `{ email: 'alice@x.com' }` no token (o `.validate` do marcador usa `auth.token.email`).

| Caso | Esperado |
|---|---|
| (s) W30 completo do mundo de Alice; depois: marcador existe, `users/alice` e listas próprias ausentes, `contacts/bob/alice` ausente, resumo de Bob sem `name`/`email` e com a prévia intacta, Bob admin de G1, Alice com `leftAt` em G1 e sem `name` em G1 e G2, `blocks/erin/alice` ainda existe | ✅ |
| W30 em G3 (outro admin ativo) sem promoção; em G4 (única ativa) sem promoção | ✅ |
| (s) W30 sem uma das listas próprias (`users`, `publicProfiles`, `userEmails`, `contacts`, `contactRequests`, `sentRequests`, `blocks`, `conversations`, `hiddenMessages`, `presence`, `privacySettings`) | ❌ cada um (11) |
| Só o marcador, sem limpeza (com dados) | ❌ |
| Marcador com campo extra / `deletedAt` ≠ `now` | ❌ |
| (s) Eve grava `deletedUsers/alice`; Bob grava `deletedUsers/eve` | ❌ |
| (s) Depois do W30: Alice apaga ou regrava o próprio marcador | ❌ |
| (s) Apagar `contacts/alice`, `conversations/alice`, `contactRequests/alice`, `sentRequests/alice`, `blocks/alice` sem o marcador na operação | ❌ cada um |
| (s) Anonimizar o resumo de Erin (bloqueio) sem o marcador / com o marcador | ❌ / ✅ |
| Anonimizar o resumo de Frank (Alice bloqueou) com o marcador | ✅ |
| (s) Resumo de Gina ausente: `name`/`email = null` com o marcador / sem (V8) | ✅ / ❌ |
| (s) W30 que apaga o resumo de Bob inteiro / muda `unreadCount` dele | ❌ |
| W30 que grava um `name` no resumo de Bob / muda `archivedAt` ou `clearedAt` dele | ❌ |
| (s) Eve com o próprio marcador tira o `name` do resumo de Bob (Eve não é o outro do `chatId`) | ❌ |
| W30 que promove quem já saiu de G1 / em que Alice não é admin e promove | ❌ |
| W30 com `leftAt` de outro membro (Hank) | ❌ |
| (s) W30 com 500 contatos e conversas (~2.500 caminhos) | ✅ |
| (s) Depois do W30: Alice lê só o próprio marcador (histórico, por id, `chats`, `userEmails` ❌) | ✅ / ❌ |
| (s) Depois do W30: Bob lê o histórico 1:1 e `chatMembers/G1`; Bob zera o próprio `unreadCount` (resumo sem `name`) | ✅ |
| Depois do W30: Bob envia mensagem 1:1, pedido para Alice; Bob adiciona Alice a G3; Bob bloqueia Alice | ❌ cada um (S-DEL-9) |
| Depois do W30: Alice grava `users/alice`, `publicProfiles/alice`, `userEmails`, `presence/alice/connections/x`, `typing`, `chatReads`, `chatMembers/G2/alice/name` | ❌ cada um |
| (s) Q-DM-14 = A, sobras de corrida semeadas **depois** do W30 (o lado de Alice já não existe): Bob2 apaga `contacts/bob2/alice`; Carol2 apaga `sentRequests/carol2/alice`; Dave2 apaga `contactRequests/dave2/alice` | ✅ cada um |
| Q-DM-14: Eve apaga a sobra `contacts/bob2/alice`, `sentRequests/carol2/alice` ou `contactRequests/dave2/alice` | ❌ cada um |
| Q-DM-14: Bob2 apaga a sobra `contacts/bob2/alice` com Alice **sem** marcador e com `contacts/alice/bob2` existindo | ❌ (par atual, sem mudança) |
| Novo cadastro: `alice2` com token `alice@x.com` grava o W1 (índice livre) e não lê `contacts/alice` nem `conversations/alice` | ✅ / ❌ |
| Toda a suíte atual + §11.1 | ✅ |

### 11.3 STEP-DEL-03

Sem mudança de regras: nenhum arquivo novo. As consultas do W31 já são cobertas (§5, §9.1: 1:1 com `startAt`, grupo ativo paginado, quem saiu só `endAt(leftAt)` com `limitToLast <= 100`; `limitToLast` acima de 100 negado). Testar o formato do arquivo com testes unitários do app (MOB).

## 12. STEP-REQ-02: **Cancelado em 2026-12-28** (decisão do usuário; contact-requests: FR-REQ-006, BR-REQ-005, 007 e 009 canceladas)

Os casos de expiração de 30 dias, intervalo de 7 dias após a recusa e `declinedRequests` foram retirados. Nada a implementar. Os casos da §3 continuam valendo como estão (pedido pendente nunca é sobrescrito, com qualquer idade). Os comentários que citam `declinedRequests` em `rules-tests/database.rules.test.mts` (:727, :1234) são só registro e não precisam de mudança.

## 13. Área social (fase 5, DM-15)

Desenho de 2026-12-28 (rules-design §29–§39). Um arquivo e um namespace por passo (tabela do §29). Personagens: **Alice** (dona do perfil/postagem), **Bob** (contato de Alice), **Carol** (contato de Alice, não de Bob), **Eve** (logada, não contato), **Dave** (pedido pendente com Alice), **Frank** (Alice bloqueou), **Erin** (bloqueou Alice), **Gina** (marcador `deletedUsers`), **anônimo**. "Ex-Bob" = Bob depois do W8. Em todo passo: a suíte atual inteira continua passando, e o W30 completo do passo (mundo da §11 + o conteúdo do passo) passa e deixa o marcador.

**Matriz de leitura BR-SOC-001** (vale para cada nó legível por contatos: `socialProfiles/alice`, `scraps/alice` (consulta), `testimonialsApproved/alice`, `posts/alice` (consulta e por id), `postPreviews/alice` (consulta e por id), `postPhotos/alice/p`, `likes/alice/p`, `comments/alice/p` (consulta)):

| Leitor | Esperado |
|---|---|
| Alice; Bob; Carol | ✅ |
| Dave (pedido pendente), Eve, ex-Bob, Frank, Erin, anônimo | ❌ cada um |
| Bob com contato de um lado só (semeado) | ❌ |
| Alice com o próprio marcador; Bob com marcador | ❌ |
| Listener de Bob aberto, depois W8 e W9 | ✅ cancelado (V5/V10) |

### 13.1 STEP-SOC-01: `socialProfiles`

| Caso | Esperado |
|---|---|
| Alice grava `{ aboutMe(500), mood(60), interests(200), updatedAt: now }`; só `{ updatedAt }`; apaga o nó | ✅ |
| `aboutMe` 501 / `mood` 61 / `interests` 201 / `''` / espaço na ponta / não string | ❌ cada um |
| Sem `updatedAt`, `updatedAt` do cliente, campo extra | ❌ |
| Bob ou Eve gravam `socialProfiles/alice`; Alice com marcador grava | ❌ |
| Matriz de leitura | conforme |
| W30 sem `socialProfiles/alice = null` | ❌ (marcador) |

### 13.2 STEP-SOC-02: recados

| Caso | Esperado |
|---|---|
| Bob: W33 completo em `scraps/alice` | ✅ |
| W33 sem a entrada `socialOut`, com `ownerUid` errado, sem `socialRate`, com `socialRate.id` de outro recado | ❌ cada um |
| Dois recados na mesma operação | ❌ |
| **R-SOC-1:** Bob reaproveita o id `x` do último recado (`socialRate/bob/scrap.id` já é `x`) num segundo perfil, sem regravar `socialRate`, sobrescrevendo `socialOut/bob/scraps/x` (antes e depois de 10 s); recria `x` no mesmo perfil depois de apagá-lo, sem regravar `socialRate` | ❌ cada um |
| **R-SOC-1:** sobrescrever uma entrada `socialOut/bob/scraps/x` existente (outro `ownerUid`) | ❌ |
| Segundo recado de Bob 9 s / 10 s depois (em qualquer perfil; relógio semeado) | ❌ / ✅ |
| Bob apaga só `socialRate/bob/scrap` ou `socialRate/bob`; com o marcador na operação | ❌ / ✅ |
| Alice escreve no próprio perfil (S-SOC-1) | ❌ |
| Eve, Dave, ex-Bob, Frank, Erin, Gina escrevem em `scraps/alice`; Bob escreve em `scraps/gina` | ❌ cada um |
| `authorUid` ≠ eu; `authorName` ≠ `users/bob/name`; texto 0 / 501 / espaço na ponta; `createdAt` do cliente; campo extra; sobrescrever recado | ❌ cada um |
| Alice apaga recado de Bob; Bob apaga o próprio (com e sem `socialOut`); ex-Bob e Frank apagam o próprio | ✅ |
| Carol ou Eve apagam recado de Bob em `scraps/alice` | ❌ |
| Apagar recado inexistente (V8, D-SOC-10) | ✅ |
| Alice apaga `scraps/alice` inteiro sem / com marcador | ❌ / ✅ |
| Lista sem `orderByChild('createdAt')`, com `limitToLast(51)`, sem limite | ❌ |
| Bob lê o próprio por id (também ex-Bob); Carol lê o de Bob por id | ✅ / ❌ |
| `socialOut/bob`: Bob lê / Alice e Eve leem / Alice grava | ✅ / ❌ / ❌ |
| Entrada `socialOut/bob/scraps/x` apontando para recado de outro; apagada com o recado existente; apagada solta | ❌ / ❌ / ✅ |
| W30 de Bob sem apagar `scraps/alice/{id}` | ❌ (a entrada não sai e o marcador exige `socialOut/bob` ausente) |

### 13.3 STEP-SOC-03: depoimentos

| Caso | Esperado |
|---|---|
| Bob: W35 novo | ✅ |
| W35 sem `socialOut`; com aprovado existente sem apagá-lo; texto 0 / 1001; `createdAt` ≠ `now` no novo; `authorName` falso | ❌ cada um |
| Bob edita o pendente (`createdAt` igual) / muda `createdAt` | ✅ / ❌ |
| Bob edita o aprovado (apaga aprovado + pendente com o `createdAt` do aprovado e `wasApproved: true`) | ✅ |
| Editar aprovado sem `wasApproved`; `wasApproved` num pendente nunca aprovado; tirar `wasApproved` numa nova edição | ❌ cada um |
| Alice escreve para si; Eve, Dave, ex-Bob, Frank, Erin escrevem para Alice; Bob grava `testimonialsPending/alice/carol` | ❌ cada um |
| Alice aprova (W36) com texto e `updatedAt` iguais | ✅ |
| Aprovar com texto diferente / `updatedAt` diferente / pendente ausente / sem apagar o pendente / `approvedAt` do cliente | ❌ cada um |
| Bob aprova o próprio; Carol aprova | ❌ |
| Alice aprova pendente de ex-Bob / de Frank | ✅ / ❌ |
| Sobrescrever aprovado | ❌ |
| Alice apaga pendente ou aprovado; Bob (também ex-Bob) apaga o próprio; Carol apaga | ✅ / ✅ / ❌ |
| `testimonialsPending/alice` (lista): Alice / Bob / Carol | ✅ / ❌ / ❌ |
| `testimonialsPending/alice/bob` por id: Bob / Carol | ✅ / ❌ |
| `testimonialsApproved/alice`: matriz; ex-Bob lê o próprio por id | conforme / ✅ |
| `socialOut/bob/testimonials/alice` apagada com o depoimento existente / sem | ❌ / ✅ |
| W30 de Bob sem apagar o depoimento em Alice | ❌ |

### 13.4 STEP-SOC-04: postagens, fotos, contador, Novidades

| Caso | Esperado |
|---|---|
| Alice: W38 só texto com fan-out para Bob e Carol; com foto (completa 200.000, prévia 54.639), contador 0 → 1 | ✅ |
| Sem texto e sem foto; texto 1001; contadores ≠ 0 na criação; `createdAt` do cliente; campo extra | ❌ cada um |
| Foto 200.001 / prévia 54.640 / prefixo PNG / caractere fora de base64 / `width` 1025, 0 ou 1,5 | ❌ cada um |
| `photo` sem `postPhotos`; `postPhotos` sem `photo`; sem `postPreviews`; sem `photoCounts`; `count` +2; `lastPostId` de outra | ❌ cada um |
| Contador em 50 e postagem com foto / só texto | ❌ / ✅ |
| Duas postagens numa operação; segunda 29 s / 30 s depois | ❌ / ❌ / ✅ |
| `photoCounts` mudado sozinho (−1 sem apagar foto, +1 sem foto); apagado sem marcador | ❌ cada um |
| `lastPostId` já é `p` (W39 anterior): recriar `posts/alice/p` com foto ou apagar a foto sem gravar `photoCounts` (`updatedAt` antigo) | ❌ cada um |
| Bob ou Eve gravam em `posts/alice`, `postPhotos/alice`, `postPreviews/alice`, `photoCounts/alice` | ❌ cada um |
| Alice edita `text`, `photo` ou `createdAt` de postagem existente (S-SOC-3) | ❌ |
| W39 com foto (−1) e sem foto | ✅ |
| Apagar deixando curtidas, comentários, foto ou prévia; apagar foto sem −1; apagar foto com a postagem existente | ❌ cada um |
| Bob apaga postagem de Alice | ❌ |
| `feed/bob/p` por Alice junto com a postagem / depois | ✅ / ❌ |
| `feed/eve/p`, `feed/dave/p`, `feed/frank/p`, `feed/erin/p` por Alice; `authorUid: bob` por Alice; Bob cria `feed/carol/p` | ❌ cada um |
| Bob apaga `feed/bob/p`; Alice apaga `feed/bob/p` com a postagem apagada na operação / existente | ✅ / ✅ / ❌ |
| `feed/bob`: Bob lê / Alice lê | ✅ / ❌ |
| `postPreviews/alice`: `createdAt` `limitToLast(12)` / `(25)` / sem ordem; matriz | ✅ / ❌ / ❌ / conforme |
| `postPhotos/alice` (lista) por qualquer um | ❌ |
| W30 de Alice com 50 fotos e 500 contatos, sem as entradas nos feeds deles | ✅ (V14: medir) |
| W30 de Alice sem `posts`, `postPhotos`, `postPreviews`, `photoCounts` ou `feed` dela | ❌ cada um |
| Fan-out com 500 contatos | ✅ (V14: medir) |

### 13.5 STEP-SOC-05: curtidas

| Caso | Esperado |
|---|---|
| Bob curte (W40) e descurte (W41); Alice curte a própria | ✅ |
| Curtir sem +1, com +2, sem `socialOut`, duplicada; descurtir sem −1 ou com −2 | ❌ cada um |
| `likeCount` ±1 sem curtida correspondente (Bob ou Eve) | ❌ |
| Eve, Dave, ex-Bob, Frank, Erin curtem; curtir postagem inexistente; contador negativo | ❌ cada um |
| Ex-Bob e Frank descurtem a curtida antiga (−1) | ✅ |
| Bob e Carol curtem ao mesmo tempo; contador final 2 (V1/V13) | ✅ |
| `likes/alice/p`: matriz; ex-Bob lê `likes/alice/p/bob` | conforme / ✅ |
| Alice apaga `likes/alice/p` com / sem a postagem apagada na operação | ✅ / ❌ |
| W39 de postagem curtida com `likes/alice/p = null` / sem | ✅ / ❌ |
| W30 de Bob com curtida em Alice (−1) / sem ajustar / sem apagar a curtida | ✅ / ❌ / ❌ |

Nota de teste (SOC-05): com um filho já em cache, o SDK pode responder a leitura do pai a partir do cache local, sem passar pelas regras. Nos testes de leitura, ler a lista (`likes/alice/p`) **antes** de ler um filho por id (`likes/alice/p/bob`) com o mesmo cliente, ou usar outro cliente, para que a regra da lista seja de fato avaliada.

### 13.6 STEP-SOC-06: comentários

| Caso | Esperado |
|---|---|
| Bob comenta (W42); Alice comenta a própria | ✅ |
| W42 sem +1, sem `lastCommentId` ou com o de outro, `lastCommentAt` ausente ou do cliente, sem `socialRate`, sem `socialOut`, `postId` errado em `socialOut` | ❌ cada um |
| Dois comentários numa operação; segundo 4 s / 5 s depois | ❌ / ❌ / ✅ |
| Texto 0 / 501; `authorName` falso; `createdAt` do cliente | ❌ |
| Eve, Dave, ex-Bob, Frank, Erin comentam; postagem inexistente | ❌ cada um |
| Bob (também ex-Bob) apaga o próprio (W43); Alice apaga o de Bob | ✅ |
| Carol apaga o de Bob; apagar sem −1 ou sem `lastRemovedCommentId`; dois apagados com um −1 | ❌ cada um |
| `commentCount` −1 sem apagar; `lastRemovedCommentId` de comentário existente | ❌ |
| Corrida Alice × Bob: o segundo com −1 / só com `socialOut` | ❌ / ✅ |
| Consulta `createdAt` `limitToFirst(30)` / `(51)` / sem ordem (V11); matriz | ✅ / ❌ / ❌ / conforme |
| Por id: Bob (também ex-Bob) / Carol / Eve | ✅ / ✅ / ❌ |
| `posts/alice` `lastCommentAt` `limitToLast(1)`: Alice / Bob | ✅ / ❌ |
| W39 de postagem comentada com `comments/alice/p = null` / sem | ✅ / ❌ |
| W30 de Bob com 3 comentários na mesma postagem (`increment(-3)`) / contador mantido / abaixo de 0 | ✅ / ❌ / ❌ |
| Bob sem marcador baixa 3 apagando um | ❌ |
| Bob com o marcador **já gravado** (login ainda ativo): `posts/alice/p/commentCount` −1 sozinho, ou apagar o próprio comentário com −2 | ❌ cada um |

### 13.7 STEP-SOC-07

Sem regra nova (álbum coberto em §13.4). Testes unitários do app.

### 13.8 STEP-SOC-08: visitas

| Caso | Esperado |
|---|---|
| Alice e Bob ligados: Bob grava W44 | ✅ |
| Só Bob ligado / só Alice / nenhum | ❌ cada um |
| Sem `socialOut`; `visitedAt` do cliente; campo extra | ❌ |
| Nova visita 59 min / 60 min depois | ❌ / ✅ |
| Bob grava `visits/alice/carol`; visita ao próprio perfil; Eve, Dave, ex-Bob, Frank, Erin visitam | ❌ cada um |
| `visits/alice`: Alice ligada / desligada / Bob | ✅ / ❌ / ❌ |
| Bob lê `visits/alice/bob` | ✅ |
| Alice apaga uma visita ou o nó; Bob apaga a própria; Carol apaga a de Bob | ✅ / ✅ / ❌ |
| W46 completo | ✅ |
| Desligar mantendo `visits/alice`, uma visita minha em outro perfil ou uma entrada `socialOut` | ❌ cada um |
| `visitSettings/alice`: Alice lê / Bob lê / Bob grava / não booleano / `updatedAt` do cliente / apagar sem marcador | ✅ / ❌ / ❌ / ❌ / ❌ / ❌ |
| W30 de Bob sem apagar `visits/alice/bob` | ❌ |
| Bob com o marcador já gravado: apagar ou mudar `visitSettings/bob`; gravar uma visita | ❌ cada um |
| W30 de Bob deixando `socialOut/bob/visits/alice`, `visitSettings/bob` ou `visits/bob` | ❌ cada um |

### 13.9 STEP-SOC-09: denúncias (formato; exclusão com a Q-SOC-1 = C)

| Caso | Esperado |
|---|---|
| Carol denuncia recado de Bob em Alice + W9 (bloquear Bob) | ✅ |
| Bob denuncia postagem de Alice (cópia do texto e da prévia) + W9 | ✅ |
| Alice denuncia depoimento pendente de Bob; Carol denuncia o aprovado de Bob em Alice; Alice denuncia comentário de Bob na postagem dela | ✅ cada um |
| Autor já bloqueado (Alice → Frank), sem W9 | ✅ |
| Sem bloqueio; segunda denúncia do mesmo conteúdo; próprio conteúdo; conteúdo inexistente; chave `$authorUid` ≠ autor real; Eve denuncia recado em Alice; Carol denuncia depoimento pendente | ❌ cada um |
| Cópia com texto ou prévia diferente; cópia sem denúncia; denúncia sem cópia; entrada de `socialOut` sem as duas metades | ❌ cada um |
| `reason`/`contentType` fora da lista; `postId` fora de comment; `createdAt` do cliente; `reporterUid` ≠ eu; `reporterUid`, `contentId`, `ownerUid`, `text` gravados em `reports` (só em `reportCopies`) | ❌ cada um |
| Qualquer um lê `reports`, `reports/bob`, `reports/bob/r`, `reportCopies/bob/r` | ❌ cada um |
| Alterar ou apagar `reports/bob/r` (Bob, Carol, qualquer um, com ou sem marcador) | ❌ cada um |
| Apagar `reportCopies/bob/r` ou `reportCopies/bob` sem marcador (Bob, Carol); Carol apaga `socialOut/carol/reports/k` sem marcador | ❌ cada um |
| W30 de Bob (denunciado) com `reportCopies/bob = null`; depois `reports/bob/r` tem só `contentType`, `reason`, `createdAt` | ✅ |
| W30 de Bob sem `reportCopies/bob = null`; Bob marcado apaga `reports/bob` | ❌ cada um |
| W30 de Carol (denunciante) com `reportCopies/bob/r = null` + `socialOut/carol/reports/k = null`; depois `reports/bob/r` com os 3 campos | ✅ |
| W30 de Carol só com a entrada de `socialOut` (cópia mantida); W30 de Carol mantendo a entrada | ❌ cada um |
| Dave marcado apaga `reportCopies/bob/r` (não é o denunciante) | ❌ |
| W30 de Carol depois do W30 de Bob (`reportCopies/bob/r = null` em cópia inexistente) | ✅ |
| Depois do W30 de Bob, Carol (viva) tenta nova denúncia do mesmo conteúdo | ❌ (conteúdo inexistente e entrada de `socialOut` existente) |
| Revisão 2026-12-30: Carol denuncia o depoimento de Bob em Alice e, depois, o de Bob em Dave (chave `testimonial_{dono}_{autor}`) | ✅ os dois |
| Revisão 2026-12-30: entrada `socialOut/carol/reports/k` com `authorUid` diferente do `$authorUid` da cópia; comentário com `postId` vazio ou ausente; postagem com foto e cópia sem `preview` | ❌ cada um |
| Q-SOC-11 = A: Carol já denunciou o recado de Bob e o desbloqueou; grava só o W9 (bloquear Bob de novo) | ✅ (a entrada e a cópia antigas ficam iguais) |
| Q-SOC-11 = A: no mesmo caso, W9 + nova denúncia do mesmo conteúdo | ❌ |

## 14. Fase 6 (DM-16): silenciar, fixar e menções

Desenho de 2026-12-31 (rules-design §40–§45). Um arquivo e um namespace por passo (tabela do §40). Mundo: **Alice** e **Bob** contatos (1:1 `alice_bob`); grupo **G** com Alice (admin), Bob, Carol e Frank ativos e Dave que saiu; Alice bloqueou Frank; **Eve** fora de tudo. Resumos de todos já existem. 15 sondas destes casos passaram num rascunho (1.118 testes no total, suíte atual inteira incluída); o `dev-mobile-senior` escreve os arquivos definitivos com os mapas do app (`w11()`, `w12()`, W14, W15, W17, W18, W19 reais). Em todo passo: a suíte atual inteira continua passando, inclusive o W30 de `account-deletion.rules.test.mts` com os campos novos semeados.

### 14.1 STEP-MUT-01: `rules-tests/mute.rules.test.mts`

| Caso | Esperado |
|---|---|
| Alice silencia `alice_bob` e G com `TS`; reativa (`remove`) | ✅ |
| Dave silencia G (grupo de que saiu); Alice silencia 1:1 somente leitura e com bloqueio | ✅ |
| `mutedAt` do cliente (passado, futuro), texto, booleano | ❌ cada um |
| Silenciar sem resumo; Eve; anônimo; conta com marcador | ❌ cada um |
| Bob grava ou apaga `mutedAt` de Alice (sozinho ou junto com W11) | ❌ cada um |
| W11 de Bob, W12 de Bob, W13, W14, W15, W21 (readmissão), W22, W24 com `mutedAt` semeado no resumo do outro: `mutedAt` intacto | ✅ |
| W18 (arquivar/desarquivar) e W19 da Alice: `mutedAt` intacto | ✅ |
| W30 da Alice com `mutedAt` semeado | ✅ (o nó some) |

### 14.2 STEP-PIN-01: `rules-tests/pin.rules.test.mts`

| Caso | Esperado |
|---|---|
| Alice fixa com `TS`; desafixa | ✅ |
| `pinnedAt` do cliente, texto; Bob grava ou apaga o de Alice; Eve; marcador | ❌ cada um |
| Fixar conversa arquivada; fixar e arquivar no mesmo `update` | ❌ cada um |
| W18 novo (arquivar + `pinnedAt = null`) | ✅ |
| W18 antigo (só `archivedAt`) numa fixada | ✅ (app trata como não fixada) |
| W19 numa fixada: `pinnedAt` intacto | ✅ |
| Desarquivar/"Desfazer" com `{ archivedAt: null, pinnedAt: null }` numa arquivada que manteve `pinnedAt` (W18 antigo); W19 numa arquivada com `pinnedAt = null` | ✅ |
| Bob desarquiva ou apaga o `pinnedAt` de Alice | ❌ |
| Quarta fixada | ✅ (limite só no app, D-P6-3; teste documenta) |
| Envios do outro (W11, W12) com `pinnedAt` semeado: intacto | ✅ |

### 14.3 STEP-MEN-01: `rules-tests/mentions.rules.test.mts`

| Caso | Esperado |
|---|---|
| W12 de Alice "@Bob e @Carol" com `{ bob: 'Bob', carol: 'Carol' }` | ✅ |
| Mencionar a si mesma; Dave (saiu); Eve (não membro); Frank (bloqueado pela autora) | ❌ cada um |
| Nome fora do texto; valor `true`; `mentions` escalar; nome > 60 | ❌ cada um |
| Mapa vazio `{}` (o RTDB não guarda nó vazio) | ✅ a mensagem é gravada, `mentions` ausente |
| `mentions` em 1:1 (W11); em imagem com legenda de grupo (W13) | ❌ cada um |
| Frank (bloqueado por Alice) menciona Alice | ✅ (D-P6-6; o app de Alice esconde; Q-DM-20 = A) |
| W14 de Alice no prazo: texto + mapa novo (acrescenta Bob) / mapa `null` | ✅ / ✅ |
| Mudar `mentions` sem `editedAt`; Bob muda o mapa de Alice; fora dos 15 min; autora que saiu do grupo | ❌ cada um |
| V17: Carol sai; W14 só com `text`+`editedAt` | ✅ (irmãs não reavaliadas) |
| V17: Carol sai; W14 regravando o mapa com Carol | ❌ |
| W15 (nó inteiro) numa mensagem com menções: `mentions` some | ✅ |
| Apagar para todos mantendo `mentions` (campos isolados) | ❌ |
| Mensagem sem `mentions` (W12 atual) e mensagens antigas | ✅ (sem mudança) |

### 14.4 STEP-MEN-02: `rules-tests/mention-marks.rules.test.mts`

| Caso | Esperado |
|---|---|
| W12 de Alice mencionando Bob com `lastMentionAt = TS`, `lastMentionBy = alice` no resumo de Bob | ✅ |
| Carol menciona Bob depois (substitui a marca) | ✅ |
| Marca no resumo de Carol (não mencionada); `lastMentionBy` ≠ autora; só `lastMentionAt` ou só `lastMentionBy`; `lastMentionAt` do cliente | ❌ cada um |
| Marca numa mensagem sem `mentions`; marca no W14 (edição); marca sem mensagem nova | ❌ cada um |
| Bob grava a própria marca; Alice grava a marca no próprio resumo | ❌ cada um |
| Carol, num W12, apaga ou troca a marca de Bob sem mencioná-lo | ❌ |
| W12 comum de Carol: marca de Bob intacta | ✅ |
| Bob apaga só `lastMentionAt` | ❌ (`«MENTION_PAIR»`) |
| W17 de Bob (`unreadCount = 0` + os dois `null`), também em G depois de sair; W19 com os dois `null` | ✅ |
| W30 de Alice com a marca semeada no resumo dela de G1 (em `account-deletion.rules.test.mts`): a marca some com `conversations/alice` | ✅ |

## 15. Fase 7 (DM-17): encontrar pessoas

Desenho de 2026-12-31 (rules-design §46–§51). Mundo: **Alice** ("Álvaro Souza"), **Bob**, **Carol** com `users`, `publicProfiles` e `userEmails`; **Eve** com marcador; anônimo. 11 sondas destes casos passaram num rascunho (1.114 no total, suíte atual inteira incluída). O `dev-mobile-senior` escreve os arquivos com os mapas do app (W52, W53, W53b, W2 ampliado, W3n, W54, W30). Em todo passo: suíte atual inteira passando.

### 15.1 STEP-DSC-01: `rules-tests/discovery.rules.test.mts`

| Caso | Esperado |
|---|---|
| W52 (opção + vagas `alvaro`, `souza` + 2 entradas); Bob lê `directory/alvaro~alice` por id | ✅ |
| W53 (desligar apagando as entradas); W53b ("Agora não") | ✅ |
| Entrada com nome ≠ `users`; sem vaga; com `email` ou `photo`; com `uid` ≠ dono; opção desligada com entrada; 6 vagas; vaga com maiúscula ou `~`; vaga sem entrada; `updatedAt` do cliente | ❌ cada um |
| Bob grava ou apaga uma entrada de Alice | ❌ cada um |
| Trocar uma vaga sem apagar a entrada antiga; apagar uma vaga sem apagar a entrada; desligar mantendo entradas | ❌ cada um |
| Apagar uma vaga e a entrada juntas | ✅ |
| Apagar `discoverySettings/alice` sem marcador; Bob lê a opção | ❌ cada um |
| W2 de quem está encontrável sem atualizar as entradas (app antigo) | ❌ (D-DSC-4, Q-DM-21 = A) |
| W2 ampliado (apaga `souza`, grava `lima`, regrava `alvaro` com o nome novo, novas vagas) | ✅ |
| W2 de quem nunca ligou a opção | ✅ (sem mudança) |
| W30 sem apagar as entradas / a opção / as dispensadas | ❌ cada um |
| W30 completo | ✅ |

### 15.2 STEP-DSC-02: `rules-tests/discovery-search.rules.test.mts`

Semente: 25 entradas `ana00~u0` … `ana24~u24`.

| Caso | Esperado |
|---|---|
| `orderByKey().startAt('ana').endAt('ana\uf8ff').limitToFirst(20)` (volta 20); com `limitToFirst(5)` | ✅ |
| `limitToFirst(21)`; sem limite; `limitToLast(20)`; `orderByChild('name')`; prefixo de 2 caracteres; `endAt('zzz')` (intervalo largo) | ❌ cada um |
| Ler `directory` inteiro; `directory.limitToFirst(20)` sem `startAt`/`endAt` | ❌ cada um |
| Paginar: `startAt('ana19~u19').endAt('ana\uf8ff')` | ❌ |
| Anônimo; Eve (marcador) por consulta e por id | ❌ cada um |
| W3n (`sentRequests` com `name`, sem `email`) e o aceite (W6) depois | ✅ |
| `sentRequests` sem `name` e sem `email` | ❌ |
| W3 de hoje (com `email`) | ✅ (sem mudança) |

### 15.3 STEP-DSC-03: `rules-tests/discovery-suggestions.rules.test.mts`

| Caso | Esperado |
|---|---|
| Alice dispensa Bob; Alice lê `dismissedSuggestions/alice` | ✅ |
| Dispensar de novo; apagar a dispensa; dispensar a si mesma; uid sem `users`; `dismissedAt` do cliente; Bob grava ou lê as de Alice | ❌ cada um |
| W30 de Alice com `dismissedSuggestions/alice = null` | ✅ |
