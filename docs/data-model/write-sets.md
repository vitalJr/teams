# Conjuntos de escrita (mapas de `update()` atômicos)

> Cada operação é **um único** `update(ref(db), {...})` (AGENTS.md §8). `TS` = `serverTimestamp()`, `INC` = `increment(1)`. Caminhos de campos isolados (`a/b/c`) gravam só aquele campo e preservam os demais; caminhos de nó (`a/b`) substituem o nó inteiro.
> Leituras indicadas em "Antes" são feitas pelo app para montar o mapa e mostrar a mensagem certa; a garantia é sempre da regra.

Notação: `me` = `auth.uid`; `c` = `chatId`; `g` = id de grupo; `m` = id de mensagem (`push().key`, reaproveitado em reenvios); `key(e)` = `emailKey(e)`; `P(x)` = prévia da mensagem `x`:

```ts
// prévia que espelha a mensagem (regra «PREVIEW_OK»)
P(msg) = {
  lastMessageId: msg.id,
  lastMessage: msg.deletedAt ? '' : (msg.text ?? ''),
  lastMessageType: msg.deletedAt ? 'deleted' : msg.type,
  lastSenderUid: msg.senderUid,
  updatedAt: <mesmo valor de msg.createdAt>,     // TS numa mensagem nova; o número original em edição/exclusão
}
```

Os campos da prévia são gravados como caminhos separados (`conversations/u/c/lastMessageId`, …) para não apagar `archivedAt`, `clearedAt`, `name`, `email` do dono.

## Conta e perfil

> **STEP-PRF-01 (DM-6), fechado em 2026-12-17.** Os mapas W1, W1b e W2 abaixo são **exatamente** os que as regras de `database.rules.json` aceitam (testados em `rules-tests/database.rules.test.mts`, bloco "perfil público (publicProfiles, STEP-PRF-01)"). `n` = nome já passado por `NameSchema`/`EditProfileInputSchema` (trim, 1–60); `user` = `auth.currentUser`; `key` = `emailKey(user.email)` de `src/lib/keys.ts`; `user.email` exatamente como está no Auth (sem trim nem minúsculas). Sem `user.email`, não gravar.
>
> Invariante que a regra garante nos dois sentidos: **se `publicProfiles/me` existe, `users/me/name === publicProfiles/me/name`** no estado final de qualquer operação. Por isso o nome nunca é gravado só num dos lugares, e todo nó `publicProfiles/me` gravado leva `updatedAt: TS` (a regra exige `updatedAt === now` em **qualquer** alteração do nó, também quando só o nome muda; isso mantém o cache da foto por `updatedAt` correto no STEP-PRF-02).
>
> O perfil público é sempre gravado por **campos** (`publicProfiles/me/name`, `publicProfiles/me/updatedAt`), nunca como nó inteiro: assim a `photo` gravada no STEP-PRF-02 é preservada por versões que não a conhecem. No STEP-PRF-01 a regra **nega** `photo` (gancho do STEP-PRF-02, [rules-design](rules-design.md) §13).

**W1 — Cadastro / completar cadastro** (FR-SEC-004; `signUp` e `completeProfile` em `auth.service.ts`, função `writeProfile`)
```
users/me                    = { name: n, email: user.email, createdAt: TS }
userEmails/key              = me
publicProfiles/me/name      = n
publicProfiles/me/updatedAt = TS
```
Nenhum outro caminho. Negado se o índice for de outro uid (mesmo tratamento de hoje: "Não foi possível concluir o cadastro. Fale com o suporte.").

**W2 — Editar nome** (FR-PRF-001, BR-PRF-001, BR-PRF-003). Fase 2: **sem** `chatMembers` (fase 3).
```
users/me/name               = n
publicProfiles/me/name      = n
publicProfiles/me/updatedAt = TS
userEmails/key              = me      // sempre (ver abaixo)
```
- **Caso do índice de e-mail (README §11, passo 2):** a regra de `users/me` exige, no estado final, `userEmails/key === me`. Conta antiga com perfil e **sem** índice teria o W2 negado; por isso a linha do índice vai **sempre** (regravar o próprio índice com o mesmo uid é aceito e não muda nada). Se o índice for de outro uid, a operação inteira é negada e nada muda: mostrar o erro genérico de gravação (não revelar o motivo).
- Não gravar quando `n` é igual ao nome atual ("Salvar" desabilitado, FR-PRF-001).
- Fase 3 (BR-PRF-006): acrescentar `chatMembers/{g}/me/name = n` para cada grupo ativo (antes: grupos de `conversations/me`, chaves sem `_`).
- Fase 2, STEP-PRF-02: acrescentar `publicProfiles/me/photo = <data URL>` ou `= null` (remover) só quando a foto mudar.
- Depois de gravar, atualizar o cache do perfil em memória (`profileCache` de `auth.service.ts`), como o `completeProfile` já faz: `getMyProfile()` alimenta `name` em W3, W6 e W11, e as regras comparam esses campos com `users/me/name`. Um cache com o nome antigo faria esses envios serem negados. Outro aparelho da mesma conta continua com o nome antigo no cache até o listener `subscribeMyProfile` (que já atualiza o cache) disparar; se ele não estiver ativo durante toda a sessão, um envio negado deve reler `users/me` antes de mostrar erro.

**W1b — Criação tardia do perfil público** (README §9; conta que nunca abriu esta versão). Quando: ao entrar, depois de o perfil `users/me` estar válido (fora do "Complete seu cadastro"). Antes: `get(publicProfiles/me)` (o dono pode ler).
- Se existe: nada.
- Se não existe: `r = NameSchema.safeParse(users/me/name)`.
  - `r` válido → gravar **o mesmo mapa do W2** com `n = r.data`. Se o nome antigo tinha espaços nas pontas, o `users/me/name` sai sem eles (a regra do perfil público exige o nome sem espaços nas pontas e igual a `users`).
  - `r` inválido (nome antigo vazio depois do trim ou com mais de 60 caracteres, dado de antes do STEP-SEC-02): não gravar; o app segue com as cópias (BR-PRF-003) até a pessoa salvar um nome válido em Editar perfil (o W2 cria o perfil público).
- Falha (sem conexão, negado): ignorar em silêncio e tentar de novo na próxima entrada; o app usa as cópias enquanto isso.
- Dois aparelhos ao mesmo tempo gravam o mesmo valor: sem conflito.

**Leitura do perfil público (A4, BR-PRF-003, BR-PRF-005)**: um listener `onValue(publicProfiles/{uid})` por pessoa mostrada (contatos, pedidos recebidos, pedidos enviados, cabeçalho do chat), validado com `PublicProfileSchema` (`src/modules/profile/profile.schema.ts`). Nunca ler a raiz `publicProfiles` (negado).
- Leitura negada (`permission_denied`) ou valor ausente/inválido → mostrar a cópia (`contacts/me/x/name`, `contactRequests/me/x/name`, `sentRequests/me/x/name` ou o e-mail, `conversations/me/c/name`) e as iniciais. No RTDB um listener negado é **cancelado** pelo SDK (chama o callback de erro uma vez e para): o app precisa assinar de novo quando a relação mudar (ex.: a pessoa entra em Contatos depois do aceite), em vez de contar com o mesmo listener.
- Quem pode ler, pela regra: o dono; contato **nos dois lados** (`contacts/me/x` e `contacts/x/me`); quem me enviou pedido pendente (`contactRequests/me/x`); a quem eu enviei pedido pendente (`sentRequests/me/x`), sem limite de idade. Depois de W4, W5, W8 ou W9, nenhum dos dois lê o outro (testado).
- Conversa somente leitura (ex-contato): a leitura é negada; mostrar `conversations/me/c/name` e as iniciais (exemplo da BR-PRF-005). Não tentar outra fonte.

## Pedidos

**W3 — Enviar pedido** (FR-REQ-001). Antes: `userEmails/key(e)` → `to`; `contacts/me/to`, `contactRequests/me/to` (cruzado), `sentRequests/me/to` (duplicado) para escolher a mensagem. Bloqueio e conta excluída só aparecem como rejeição da regra → "Não é possível enviar um pedido para esta pessoa agora." (mensagem criada no STEP-CON-02). **STEP-CON-02, no app:** hoje `explainDeniedRequest()` (`src/modules/contacts/contacts.service.ts`) devolve `request-not-allowed` com "Não foi possível enviar o pedido para este usuário."; o texto passa a ser o neutro acima, para **toda** rejeição que a releitura não explica (ele me bloqueou, contato antigo só do lado dele, conta excluída), sem tentar distinguir o bloqueio (o app nem consegue ler `blocks/to`). Quando **eu** bloqueei `to`, a regra também nega: o app lê `blocks/me/to` (antes de gravar, junto das outras leituras de `assertCanRequest`, e de novo na releitura após uma negação) e, se existe, mostra "Você bloqueou esta pessoa. Desbloqueie para enviar um pedido." sem gravar (BR-CON-008, Q-CON-3 = A). Essa leitura só revela o meu próprio bloqueio; a mensagem neutra continua para todo o resto. A recusa há menos de 7 dias entra com o STEP-REQ-02 (adiado em 2026-12-14). Pedido meu pendente para `to`, **com qualquer idade**, não pode ser sobrescrito (BR-REQ-001/003): a regra nega e a data original não muda.
```
contactRequests/to/me    = { name: myName, email: auth.email, createdAt: TS }
sentRequests/me/to       = { email: e, createdAt: TS }
```
Sem `name`: o remetente não pode ler o perfil de `to` antes do pedido. Depois de gravado, a leitura de `publicProfiles/to` passa a ser permitida (pelo `sentRequests`) e a lista "Enviados" mostra esse nome, ou o e-mail se o perfil não carregar.

**W4 — Cancelar** (FR-REQ-003). Os dois caminhos são obrigatórios: a regra nega apagar um lado do par sem o outro. Antes: ler `sentRequests/me/to`; se não existe mais (aceito ou recusado), mostrar "Este pedido não está mais pendente." e não gravar. A regra aceita apagar caminhos que já não existem (sem efeito), então ela não acusa a corrida.
```
contactRequests/to/me = null
sentRequests/me/to    = null
```

**W5 — Recusar** (FR-REQ-004, Q-REQ-2 = B, Q-REQ-3 = A). Apaga o pedido dos dois lados na mesma operação; o pedido some dos "Enviados" do remetente em silêncio e ele pode reenviar na hora.
```
contactRequests/me/from     = null
sentRequests/from/me        = null     // obrigatório: o destinatário só apaga o enviado do remetente junto com o próprio recebido
```
**[Adiado em 2026-12-14, STEP-REQ-02]** Quando o intervalo de 7 dias voltar, acrescentar `declinedRequests/me/from = { declinedAt: TS }` nesta mesma operação.

**W6 — Aceitar** (FR-REQ-005). Sem verificação de idade (expiração adiada em 2026-12-14): um pedido pendente com qualquer idade pode ser aceito. Se o remetente cancelou antes, a regra nega (o contato exige o pedido no estado antigo); o app deve confirmar com uma leitura de `contactRequests/me/from` antes de mostrar "Este pedido não está mais pendente.", para não confundir com outra negação. Na recusa (W5) a corrida não é negada (sem efeito); o app pode fazer a mesma leitura antes.
```
contacts/me/from            = { name: req.name, email: req.email, createdAt: TS }
contacts/from/me            = { name: myName, email: auth.email, createdAt: TS }
contactRequests/me/from     = null
sentRequests/from/me        = null
```
Nada é criado para o chat 1:1 (D1). Não há pedido meu para ele a apagar: o pedido cruzado é negado com qualquer idade, então os dois sentidos nunca coexistem.

**W7 — Limpeza tardia** (dono, ao carregar listas). Na fase 2 não há limpeza de pedidos (expiração e intervalo adiados em 2026-12-14); sobra só a linha de `blocks`, que entra na fase 4.
```
blocks/me/x           = null   // deletedUsers/x existe (BR-DEL-007), fase 4
// [Adiado em 2026-12-14, STEP-REQ-02] quando a expiração e o intervalo voltarem:
// contactRequests/me/x  = null + sentRequests/x/me = null   // createdAt <= agora − 30 dias (o par sai junto)
// sentRequests/me/x     = null + contactRequests/x/me = null // idem
// declinedRequests/me/x = null   // declinedAt <= agora − 7 dias
// conversations/me/k = null  (formato antigo): OBSOLETO desde 2026-12-10. Os dados antigos são apagados no deploy do STEP-GRP-02 e a regra nova nega escrita em chave sem '_' (README §9).
```

## Contatos e bloqueio

**W8 — Remover contato** (FR-CON-001)
```
contacts/me/x = null
contacts/x/me = null
```

**W9 — Bloquear** (FR-CON-002, BR-CON-005, BR-CON-007, Q-CON-2 = B). O pedido dele para mim é tratado como uma recusa (W5): some dos meus Recebidos e dos Enviados dele, em silêncio. Pedido meu para ele: cancelado dos dois lados (§9 dos requisitos).

Antes: se `blocks/me/x` já existe (lista em memória do listener de `blocks/me`, ou `get`), **não gravar** e tratar como sucesso (BR-CON-005; a regra nega regravar para a data não mudar).
```
blocks/me/x             = { name, email, createdAt: TS }
contacts/me/x           = null
contacts/x/me           = null
contactRequests/me/x    = null     // pedido recebido dele
sentRequests/x/me       = null     // o enviado dele (Q-CON-2 = B); a regra exige junto com a linha de cima
contactRequests/x/me    = null     // pedido meu para ele (cancelado dos dois lados)
sentRequests/me/x       = null
```
- **As 7 linhas vão sempre**, mesmo sem contato ou pedido: apagar um caminho que não existe é aceito, e a regra de `blocks` (`«BLOCK_CLEAN»`) **nega** o bloqueio se sobrar contato ou pedido em qualquer sentido no estado final. Isso cobre as corridas: ele envia um pedido, aceita o meu ou cancela no mesmo instante; como as escritas são aplicadas em série, o W9 sempre encontra e apaga o que existir.
- `name`/`email` (cópia para a lista de bloqueados, FR-CON-003): do ponto de entrada. Contato → `contacts/me/x`; pedido recebido → `contactRequests/me/x`; chat (qualquer conversa 1:1, inclusive somente leitura com ex-contato, Q-CON-4 = A) → `conversations/me/{chatIdFor(me,x)}` (`name`/`email` são opcionais no resumo: usar `''` quando faltar; a regra aceita, e a lista mostra o e-mail quando `name` for `''`). Nome atual de `publicProfiles/x`, quando o STEP-PRF existir e for legível, tem preferência sobre a cópia.
- Erro: se a regra negar, reler `blocks/me/x`; se existe (outro aparelho bloqueou antes), sucesso. Senão, erro genérico. Sem conexão: "Sem conexão com a internet." e nada muda (mesmo tempo limite do W8).
- Pedido que some com a confirmação aberta (o autor cancelou): bloquear assim mesmo (BR-CON-009, Q-CON-5 = A). O W9 passa igual (as linhas de pedido não têm efeito); usar a cópia `name`/`email` já carregada do pedido. Não ler `contactRequests/me/x` antes nem mostrar "Este pedido não está mais pendente.".
- O bloqueio não é anunciado; o bloqueado só pode percebê-lo ao reenviar um pedido (W3, S-CON-1). Para ele, o W9 é indistinguível de W5 + W8 (rules-design §5).

**W10 — Desbloquear** (FR-CON-003, BR-CON-004): `blocks/me/x = null`. Não recria contato nem pedido. Apagar um bloqueio que já não existe é aceito (sem efeito).

**Leitura da lista de bloqueados** (A10, FR-CON-003): listener em `blocks/me` (lista inteira, pequena), ordenada no app por `createdAt` decrescente (desempate pelo uid); o número de itens alimenta a linha da aba Conta. Zod de leitura: `BlockSchema = z.object({ name: z.string(), email: z.string(), createdAt: z.number() })`, id = uid do bloqueado (mesmo padrão de `ContactSchema`). Exibir o e-mail quando `name` for `''`. A faixa "Você bloqueou {nome}." do STEP-CON-03 lê `blocks/me/x` (permitido pela mesma regra).

## Mensagens

**W11 — Enviar texto (1:1)**. `c = chatIdFor(me, x)`.
```
messages/c/m                      = { senderUid: me, type: 'text', text, createdAt: TS }
conversations/me/c/<P(m)>           (5 campos)
conversations/x/c/<P(m)>            (5 campos)
conversations/x/c/unreadCount     = INC
conversations/x/c/name            = myName        // = users/me/name
conversations/x/c/email           = auth.email
conversations/me/c/name           = x.name        // opcional (= users/x/name; na fase 2, ler de publicProfiles/x)
conversations/me/c/email          = x.email       // opcional (= users/x/email)
typing/c/me                       = null
```
Na primeira mensagem, `conversations/me/c/unreadCount = 0` também é gravado (o nó precisa de todos os campos obrigatórios). Recomendado: gravar sempre (quem envia está com o chat aberto; também recria o próprio resumo se o dono o tiver apagado). Fase 1: sem `typing`.
Para o resumo de `x` ainda inexistente, `INC` resulta em 1 (a regra aceita `0 + 1`).

**W12 — Enviar texto (grupo)**. Antes: `chatMembers/g` (lista em memória). Para **cada membro ativo** `u ≠ me`:
```
messages/g/m                       = { senderUid: me, type: 'text', text, createdAt: TS }
conversations/me/g/<P(m)>
conversations/u/g/<P(m)>
conversations/u/g/unreadCount      = INC
typing/g/me                        = null
```
Até 20 membros ≈ 120 caminhos. Um membro adicionado no mesmo instante pode ficar sem esta prévia (fica com a anterior; nunca com dado falso).

**W13 — Enviar imagem** (FR-ATT-001). Igual a W11/W12, com:
```
messages/c/m      = { senderUid: me, type: 'image', text?: legenda,
                      image: { thumbnail, width, height }, createdAt: TS }   // width/height = imagem completa, inteiros 1–1024 (BR-ATT-006)
attachments/c/m   = 'data:image/jpeg;base64,…'                               // ≤ 200.000 caracteres (1024 px / 150 KB, BR-ATT-002)
```

**W14 — Editar** (FR-MSG-002). Só `type: 'text'` (BR-MSG-007: imagem, legenda e sistema não são editáveis), até 15 min.
```
messages/c/m/text       = novoTexto
messages/c/m/editedAt   = TS
// se m é a mensagem mais recente do chat, para cada participante ativo u (inclusive me):
conversations/u/c/<P(m)>     // updatedAt = createdAt original; unreadCount não muda
```

**W15 — Apagar para todos** (FR-MSG-003). Até 60 min.
```
messages/c/m       = { senderUid: me, type, createdAt: <original>, deletedAt: TS }   // remove text, image, editedAt
attachments/c/m    = null                                                           // se type === 'image'
// se m é a mais recente: conversations/u/c/<P(m)> para cada participante ativo (lastMessageType 'deleted', lastMessage '')
```

**W16 — Apagar para mim** (FR-MSG-004): `hiddenMessages/me/c/m = true`.

**W17 — Marcar como lida** (BR-UNR-005; ao abrir o chat e a cada mensagem recebida com o chat aberto)
```
conversations/me/c/unreadCount = 0
chatReads/c/me                 = { lastReadAt: TS }   // fase 3; na fase 1 (STEP-GRP-02) só a linha de cima
```

**W18 — Arquivar / desarquivar** (FR-MSG-005): `conversations/me/c/archivedAt = TS` | `null`.

**W19 — Apagar conversa** (FR-MSG-006)
```
conversations/me/c/clearedAt   = TS
conversations/me/c/unreadCount = 0
```
O app passa a consultar `startAt(max(joinedAt, clearedAt + 1))` e esconde a conversa enquanto `clearedAt >= updatedAt`. Nos grupos a regra exige `query.startAt === max(joinedAt, clearedAt + 1)` (macro `«START»`), com igualdade porque `query.startAt` não aceita `>=` (V6, README §10.1).

## Grupos

**W20 — Criar grupo** (FR-GRP-001). `g = newGroupId()` (sem `_`). Membros `u1..uk` = contatos selecionados (o app garante 2 ≤ k ≤ 19).
```
chats/g                       = { name, createdAt: TS, createdBy: me }
chatMembers/g/me              = { role: 'admin', joinedAt: TS, name: myName }
chatMembers/g/ui              = { role: 'member', joinedAt: TS, name: ui.name }   // = users/ui/name (BR-PRF-006); o app usa publicProfiles/ui/name, que é igual
messages/g/m                  = { senderUid: me, type: 'system', event: 'groupCreated', createdAt: TS }
conversations/me/g            = { ...P(m), unreadCount: 0, name }
conversations/ui/g            = { ...P(m), unreadCount: 1, name }     // nó novo: unreadCount literal 1 ou INC
```

**W21 — Adicionar membro** (FR-GRP-002). `x` = contato meu, sem bloqueio.
```
chatMembers/g/x                = { role: 'member', joinedAt: TS, name: x.name }   // substitui entrada antiga (readmissão)
messages/g/m                   = { senderUid: me, type: 'system', event: 'memberAdded', targetUid: x, createdAt: TS }
conversations/x/g/<P(m)>  +  conversations/x/g/unreadCount = INC  +  conversations/x/g/name = chats/g/name
conversations/u/g/<P(m)>  +  unreadCount = INC                   // demais membros ativos
conversations/me/g/<P(m)>
```

**W22 — Remover membro** (só admin ativo; se outro admin me removeu antes, a operação falha e o app mostra "Você não é mais administrador.", BA-3 = A)
```
chatMembers/g/x/leftAt         = TS
messages/g/m                   = { …, event: 'memberRemoved', targetUid: x }
conversations/x/g/<P(m)> + unreadCount = INC     // última prévia que x recebe
conversations/u/g/<P(m)> + unreadCount = INC     // demais ativos
conversations/me/g/<P(m)>
```

**W23 — Sair** (FR-GRP-003). Se sou o último admin, promover o membro ativo com menor `joinedAt` na mesma operação (feito pelo app, BR-GRP-010).
```
chatMembers/g/me/leftAt        = TS
chatMembers/g/y/role           = 'admin'      // só se eu era o último admin
messages/g/m                   = { …, event: 'memberLeft', targetUid: me }
conversations/u/g/<P(m)> + unreadCount = INC  // ativos
conversations/me/g/<P(m)>
```

**W24 — Renomear** (FR-GRP-006, BR-GRP-008)
```
chats/g/name                   = novoNome
messages/g/m                   = { …, event: 'groupRenamed' }
conversations/u/g/name         = novoNome     // para cada membro ativo, inclusive me
conversations/u/g/<P(m)> + unreadCount = INC  // u ≠ me
conversations/me/g/<P(m)>
```

**W25 — Promover a admin**
```
chatMembers/g/x/role           = 'admin'
messages/g/m                   = { …, event: 'adminPromoted', targetUid: x }
+ prévias como em W24 (sem name)
```

## Presença e privacidade

**W26 — Ficar online** (app em primeiro plano e `.info/connected === true`)
```
presence/me/connections/{connId} = true     // connId = push().key por sessão
onDisconnect: presence/me/connections/{connId} = null ; presence/me/lastSeenAt = TS
```
Ao ir para segundo plano ou sair (BR-ACS-005): `presence/me/connections/{connId} = null`, `presence/me/lastSeenAt = TS`, e cancelar os `onDisconnect`.

**W27 — Digitando** (no máximo a cada 3 s): `typing/c/me = { updatedAt: TS }` com `onDisconnect().remove()`.

**W28 — Privacidade**: `privacySettings/me = { showPresence, showReadReceipts, updatedAt: TS }`.

## Exclusão de conta

**W30 — Excluir conta** (FR-DEL-001, BR-DEL-002). Antes: reautenticar; ler `contacts/me`, `contactRequests/me`, `sentRequests/me`, `conversations/me`, `chatMembers/g` de cada grupo (chaves sem `_`).
```
// listas próprias
users/me = null ; publicProfiles/me = null ; userEmails/key(auth.email) = null
contacts/me = null ; conversations/me = null ; contactRequests/me = null ; sentRequests/me = null
blocks/me = null ; hiddenMessages/me = null
declinedRequests/me = null                   // só se o STEP-REQ-02 (adiado) tiver sido feito
presence/me = null ; privacySettings/me = null
// minhas entradas nas listas dos outros
contacts/{c}/me = null                       // para cada contato c
sentRequests/{r}/me = null                   // para cada pedido recebido de r
contactRequests/{t}/me = null                // para cada pedido enviado a t
// anonimização das cópias
conversations/{x}/{chatIdFor(me,x)}/name  = null    // para cada conversa 1:1
conversations/{x}/{chatIdFor(me,x)}/email = null
chatReads/{c}/me = null                       // para cada conversa
// grupos
chatMembers/g/me/leftAt = TS ; chatMembers/g/me/name = null      // para cada grupo ativo
chatMembers/g/y/role = 'admin'                // se eu era o último admin (BR-GRP-010)
// marcador
deletedUsers/me = { deletedAt: TS }
```
Depois: `deleteUser()` no Auth. Se falhar, o marcador faz o app oferecer só "Concluir exclusão" (BR-DEL-005), que não grava nada no banco.
Tamanho: ~3 caminhos por contato + 2 por conversa; 500 contatos ≈ 2.500 caminhos, bem abaixo do limite de 16 MB por escrita.
