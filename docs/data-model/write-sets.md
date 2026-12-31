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
> O perfil público é sempre gravado por **campos** (`publicProfiles/me/name`, `publicProfiles/me/updatedAt`), nunca como nó inteiro: assim a `photo` é preservada por quem só muda o nome. Desde o STEP-PRF-02 a regra aceita `photo` no formato da BR-PRF-002 ([rules-design](rules-design.md) §14).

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
- Fase 3 (BR-PRF-006, STEP-GRP-04; regra pronta no STEP-GRP-03): acrescentar `chatMembers/{g}/me/name = n` para cada grupo em que estou **ativo** e cuja entrada eu li (`get(chatMembers/{g}/me)`); um grupo sem a minha entrada no mapa nega o W2 inteiro (por isso só entram grupos cuja minha entrada foi lida e não tem `leftAt`). Se a leitura dos grupos falhar (sem conexão, tempo esgotado), o nome é salvo **sem** as cópias (aceito na revisão de 2026-12-26): quem não é meu contato continua vendo o nome antigo naquele grupo até a próxima troca de nome (grupos = chaves sem `_` de `conversations/me`; ativo = minha entrada sem `leftAt`). A regra também aceitaria nos grupos de que saí; não é necessário.
- STEP-PRF-02: o W2 **nunca** inclui `photo` (decisão do usuário, 2026-12-18: nome e foto são duas gravações separadas, ver W2f). Como o W2 grava por campos, a foto atual é preservada (testado).
- Depois de gravar, atualizar o cache do perfil em memória (`profileCache` de `auth.service.ts`), como o `completeProfile` já faz: `getMyProfile()` alimenta `name` em W3, W6 e W11, e as regras comparam esses campos com `users/me/name`. Um cache com o nome antigo faria esses envios serem negados. Outro aparelho da mesma conta continua com o nome antigo no cache até o listener `subscribeMyProfile` (que já atualiza o cache) disparar; se ele não estiver ativo durante toda a sessão, um envio negado deve reler `users/me` antes de mostrar erro.

**W2f — Definir ou remover a foto** (STEP-PRF-02, FR-PRF-002, BR-PRF-002). `p` = data URL gerada pelo app (128×128, JPEG), já aprovada por `ProfilePhotoSchema` (`src/modules/profile/profile.schema.ts`: prefixo `data:image/jpeg;base64,`, só base64, até 20.503 caracteres na data URL inteira; mesma checagem da regra).
```
// definir
publicProfiles/me/photo     = p
publicProfiles/me/updatedAt = TS
// remover ("Remover foto")
publicProfiles/me/photo     = null
publicProfiles/me/updatedAt = TS
```
- Sempre campo a campo, **nunca** `set(publicProfiles/me, …)`: o nó inteiro sem `name` é negado e, com `name`, exige a sincronização com `users`.
- `updatedAt` é **obrigatório** nas duas formas: a regra do nó exige `updatedAt === now` em toda alteração, também na remoção (testado). É o sinal para os outros aparelhos trocarem a foto em cache.
- Só depois que o perfil público existe (W1/W1b).
- **Nome e foto são duas gravações independentes** (decisão do usuário, 2026-12-18; design screens.md §13.11.4, D34): no mesmo toque em "Salvar" o app inicia o W2 (nome) e o W2f (foto), nessa ordem de envio, cada um no seu próprio `update(ref(db), …)` e com o seu limite de 10 s; nenhum espera o outro. Qualquer combinação de resultado é válida nas regras (testado): só o nome, só a foto, nome negado e foto gravada, nome gravado e foto negada. A parte que falhou fica pendente e é reenviada sozinha. As regras também aceitariam os dois num único `update`, mas esse não é o caminho do app.
- **Única dependência (perfil público ainda inexistente):** o W2f só altera um nó que já existe, porque o nó exige `name` (e `name` igual a `users`). Se `publicProfiles/me` **não existe** quando a pessoa salva (o W1b do login falhou), o W2f sozinho é negado (testado). Nesse caso, e só nele, o app espera o W2 (que cria o perfil público) terminar com sucesso antes de enviar o W2f; se o W2 falhar, a foto fica pendente com ele. Não colocar `name` no W2f para contornar: se o W2 com o nome novo for aplicado antes, o `name` antigo do W2f fica diferente de `users` e o W2f é negado. Como o W1b roda a cada login e a tela Editar perfil já lê o perfil público, o app sabe na hora do "Salvar" se ele existe.
- **"Salvar" só com a foto e sem perfil público confirmado** (W1b falhou no login, ou o listener do próprio perfil ainda não carregou e o app trata como ausente). Gravar a foto **junto com a criação do perfil**, num único `update` (W2f-c):
  1. Guardar o uid do toque; antes de gravar, confirmar que `auth.currentUser.uid` é o mesmo (mesma proteção do W1b); se mudou, não gravar.
  2. Reler `users/me/name` com `get()` logo antes de gravar e passar por `NameSchema`. Usar o valor só se for válido **e igual ao guardado** (`NameSchema.parse(v) === v`).
  3. Gravar:
  ```
  publicProfiles/me/name      = v          // exatamente users/me/name; users NÃO entra no mapa
  publicProfiles/me/updatedAt = TS
  publicProfiles/me/photo     = p           // ou null em "Remover foto"
  ```
  - Serve com ou sem perfil público existente (com o perfil, `v` é igual ao nome atual pela invariante), então o app não precisa saber ao certo se ele existe.
  - Não regrava `users/me/name` nem o índice: não há como sobrescrever uma troca de nome feita ao mesmo tempo em outro aparelho. Se essa troca chegar antes, `v` fica diferente de `users/me/name` e a regra **nega** a operação inteira (nada muda). Tratar como falha da foto e, na nova tentativa, reler `users/me/name` (testado).
  - Se `NameSchema.parse(v) !== v` (nome guardado com espaços nas pontas) ou `v` é inválido (vazio ou com mais de 60 caracteres, BR-PRF-009): **não gravar**. Mostrar a falha da foto; o perfil público só nasce quando a pessoa salvar um nome válido (W2) ou, no caso dos espaços, no W1b do próximo login. A foto pode ser salva depois disso.
  - Num "Salvar" com nome **e** foto, continua valendo a regra acima: o W2 cria o perfil e o W2f espera por ele só quando o perfil não existe.
- `ProfilePhotoSchema` falhou (passou de 20.503 caracteres): comprimir de novo com qualidade menor; se falhar de novo, mostrar a mensagem dela (`PHOTO_UNUSABLE_MESSAGE`, "Não foi possível usar esta imagem. Escolha outra.") sem gravar. Limite (Q-DM-4 = B): 20.503 caracteres = prefixo de 23 + base64 de um JPEG de até 15 KiB (15.360 bytes). O app decide pela `ProfilePhotoSchema` (tamanho da data URL).
- Negado ou sem conexão: "Não foi possível salvar a foto. Tente novamente."; a foto anterior continua no banco (a operação é atômica). O resultado do W2 do mesmo "Salvar" não muda por isso, e vice-versa.
- Remover uma foto que não existe é aceito (sem efeito, só renova `updatedAt`).

**W1b — Criação tardia do perfil público** (README §9; conta que nunca abriu esta versão). Quando: ao entrar, depois de o perfil `users/me` estar válido (fora do "Complete seu cadastro"). Antes: `get(publicProfiles/me)` (o dono pode ler).
- Se existe: nada.
- Se não existe: `r = NameSchema.safeParse(users/me/name)`.
  - `r` válido → gravar **o mesmo mapa do W2** com `n = r.data`. Se o nome antigo tinha espaços nas pontas, o `users/me/name` sai sem eles (a regra do perfil público exige o nome sem espaços nas pontas e igual a `users`).
  - `r` inválido (nome antigo vazio depois do trim ou com mais de 60 caracteres, dado de antes do STEP-SEC-02): não gravar; o app segue com as cópias (BR-PRF-003) até a pessoa salvar um nome válido em Editar perfil (o W2 cria o perfil público).
- Falha (sem conexão, negado): ignorar em silêncio e tentar de novo na próxima entrada; o app usa as cópias enquanto isso.
- Dois aparelhos ao mesmo tempo gravam o mesmo valor: sem conflito.

**Leitura do perfil público (A4, BR-PRF-003, BR-PRF-005)**: um listener `onValue(publicProfiles/{uid})` por pessoa mostrada (contatos, pedidos recebidos, pedidos enviados, cabeçalho do chat), validado com `PublicProfileSchema` (`src/modules/profile/profile.schema.ts`; uma `photo` fora do formato vira `undefined`, ou seja, iniciais, e o nome continua valendo). Nunca ler a raiz `publicProfiles` (negado).
- Foto (STEP-PRF-02): quem pode ler o perfil lê a foto (a regra é a mesma do nó); os demais veem iniciais. Um listener no nó inteiro baixa a foto (~20 KB) a cada abertura do app, por pessoa (risco aceito nos requisitos §8). Opcional, para reduzir download (README §8): escutar `publicProfiles/x/name` e `publicProfiles/x/updatedAt` e fazer `get(publicProfiles/x/photo)` só quando `updatedAt` mudar em relação ao cache do aparelho (a regra de leitura do nó vale para os filhos).
- Leitura negada (`permission_denied`) ou valor ausente/inválido → mostrar a cópia (`contacts/me/x/name`, `contactRequests/me/x/name`, `sentRequests/me/x/name` ou o e-mail, `conversations/me/c/name`) e as iniciais. No RTDB um listener negado é **cancelado** pelo SDK (chama o callback de erro uma vez e para): o app precisa assinar de novo quando a relação mudar (ex.: a pessoa entra em Contatos depois do aceite), em vez de contar com o mesmo listener.
- Quem pode ler, pela regra: o dono; contato **nos dois lados** (`contacts/me/x` e `contacts/x/me`); quem me enviou pedido pendente (`contactRequests/me/x`); a quem eu enviei pedido pendente (`sentRequests/me/x`), sem limite de idade. Depois de W4, W5, W8 ou W9, nenhum dos dois lê o outro (testado).
- Conversa somente leitura (ex-contato): a leitura é negada; mostrar `conversations/me/c/name` e as iniciais (exemplo da BR-PRF-005). Não tentar outra fonte.

**Tela de perfil aberta por um pedido (STEP-PRF-04, FR-PRF-004, BR-PRF-015/016).** Sem gravação nem regra nova.
- **Estado (BR-PRF-015), sempre legível por mim:** 1) `contacts/me/x` existe → contato (como no STEP-PRF-03); 2) `contactRequests/me/x` → recebido; 3) `sentRequests/me/x` → enviado; 4) nenhum → "Este pedido não está mais pendente.". Usar os listeners das listas que a aba Pedidos e Contatos já usam (`contacts/me`, `contactRequests/me`, `sentRequests/me`; o SDK junta listeners no mesmo caminho, sem download extra) e procurar `x` por chave. Sem índice. Os casos 2 e 3 nunca coexistem (pedido cruzado negado).
- **Nome e foto:** `publicProfiles/x` (A4), ligado **só nos estados 1 a 3** (como `useContactProfile` faz com `isContact`): no estado 4 a lista de uids acompanhados fica vazia, a foto some e aparecem o nome copiado e as iniciais. Reserva do nome: estado 2 → `contactRequests/me/x/name`; estado 3 → `sentRequests/me/x/name` ou, sem ele (pedido antigo), o `email`; estado 1 → `contacts/me/x/name`.
- **E-mail (o perfil público não tem e-mail; a regra nega qualquer outro campo):** estado 2 → `contactRequests/me/x/email` (e-mail de login do remetente, gravado por ele no W3); estado 3 → `sentRequests/me/x/email` (o e-mail que eu digitei no W3); estado 1 → `contacts/me/x/email`; estado 4 → o último valor já exibido (o item do pedido sumiu), guardado na tela ou recebido na navegação junto com o nome.
- **Ações:** as mesmas funções da aba Pedidos, com os mesmos mapas: recebido → W6 (`acceptContactRequest`), W5 (`declineContactRequest`), W9 (`blockUser`, com `name`/`email` copiados de `contactRequests/me/x` ou, se legível, o nome atual do perfil público); enviado → W4 (`cancelSentRequest`). As leituras de corrida de cada uma continuam valendo (W4 e W5 leem o pedido antes; W6 relê depois de uma negação; W9 bloqueia mesmo se o pedido sumiu com a confirmação aberta, BR-CON-009).
- **Listener depois da ação (verificado no emulador, `rules-tests/database.rules.test.mts`, "STEP-PRF-04"):**
  - W4, W5 e W9 (feitos por mim ou pela outra pessoa) **cancelam** o listener de `publicProfiles/x` dos dois lados: o callback de erro é chamado uma vez com `permission_denied` e o SDK não religa. Não é erro para o usuário: tratar como "sem perfil público" (cópia e iniciais), sem mensagem, sem `console.error` de falha e sem tentar de novo enquanto o estado for 4. Depois de recusar, cancelar ou bloquear pela tela, ela volta para Pedidos (Q-PRF-8 = A): nada depois da ação pode depender do perfil público (nome do Snackbar vem do valor já exibido).
  - W6 (aceitar, por mim ou pelo remetente) é atômico: a leitura passa de "pedido pendente" para "contato" sem intervalo e o listener **continua vivo**, recebendo as mudanças seguintes do perfil. Não precisa religar.
  - Se a relação voltar com a tela aberta (estado 4 → 2, a pessoa reenviou um pedido), o uid volta a ser acompanhado e um listener novo é ligado (o tracker de `usePublicProfiles` só religa quando a lista de uids muda, por isso a lista deve depender do estado).
  - Ordem dos eventos: o cancelamento do listener do perfil e a remoção do item em `contactRequests/me` ou `sentRequests/me` chegam por listeners diferentes, sem ordem garantida. A tela deve decidir o estado pelos listeners das listas, não pelo erro do perfil público.

## Pedidos

**W3 — Enviar pedido** (FR-REQ-001). Antes: `userEmails/key(e)` → `to`; `contacts/me/to`, `contactRequests/me/to` (cruzado), `sentRequests/me/to` (duplicado) para escolher a mensagem. Bloqueio e conta excluída só aparecem como rejeição da regra → "Não é possível enviar um pedido para esta pessoa agora." (mensagem criada no STEP-CON-02). **STEP-CON-02, no app:** hoje `explainDeniedRequest()` (`src/modules/contacts/contacts.service.ts`) devolve `request-not-allowed` com "Não foi possível enviar o pedido para este usuário."; o texto passa a ser o neutro acima, para **toda** rejeição que a releitura não explica (ele me bloqueou, contato antigo só do lado dele, conta excluída), sem tentar distinguir o bloqueio (o app nem consegue ler `blocks/to`). Quando **eu** bloqueei `to`, a regra também nega: o app lê `blocks/me/to` (antes de gravar, junto das outras leituras de `assertCanRequest`, e de novo na releitura após uma negação) e, se existe, mostra "Você bloqueou esta pessoa. Desbloqueie para enviar um pedido." sem gravar (BR-CON-008, Q-CON-3 = A). Essa leitura só revela o meu próprio bloqueio; a mensagem neutra continua para todo o resto. Não há intervalo após a recusa (STEP-REQ-02 cancelado em 2026-12-28). Pedido meu pendente para `to`, **com qualquer idade**, não pode ser sobrescrito (BR-REQ-001/003): a regra nega e a data original não muda.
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
A recusa não deixa registro: o intervalo de 7 dias e o `declinedRequests` foram cancelados em 2026-12-28 (STEP-REQ-02).

**W6 — Aceitar** (FR-REQ-005). Sem verificação de idade (expiração cancelada em 2026-12-28): um pedido pendente com qualquer idade pode ser aceito. Se o remetente cancelou antes, a regra nega (o contato exige o pedido no estado antigo); o app deve confirmar com uma leitura de `contactRequests/me/from` antes de mostrar "Este pedido não está mais pendente.", para não confundir com outra negação. Na recusa (W5) a corrida não é negada (sem efeito); o app pode fazer a mesma leitura antes.
```
contacts/me/from            = { name: req.name, email: req.email, createdAt: TS }
contacts/from/me            = { name: myName, email: auth.email, createdAt: TS }
contactRequests/me/from     = null
sentRequests/from/me        = null
```
Nada é criado para o chat 1:1 (D1). Não há pedido meu para ele a apagar: o pedido cruzado é negado com qualquer idade, então os dois sentidos nunca coexistem.

**W7 — Limpeza tardia** (dono, ao carregar listas). Não há limpeza de pedidos por idade (expiração e intervalo cancelados em 2026-12-28, STEP-REQ-02); só as limpezas de contas excluídas da fase 4 ("Exclusão de conta").
```
blocks/me/x           = null   // deletedUsers/x existe (BR-DEL-007), fase 4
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

**W12 — Enviar texto (grupo)** (STEP-GRP-03; regras em [rules-design](rules-design.md) §16). Antes: `chatMembers/g` (listener do chat aberto). Só se eu estou ativo (sem `leftAt`). Para **cada membro ativo** `u ≠ me`:
```
messages/g/m                       = { senderUid: me, type: 'text', text, createdAt: TS }
conversations/me/g/<P(m)>
conversations/me/g/unreadCount     = 0
conversations/u/g/<P(m)>
conversations/u/g/unreadCount      = INC
```
- Até 20 membros ≈ 115 caminhos. **Sem `typing`** até o STEP-PRS-02 (o nó ainda não tem regra; `typing/g/me = null` negaria a operação inteira). Sem `name`/`email` (o nome do grupo só muda em W20, W21 e W24).
- Um membro adicionado no mesmo instante fica sem esta prévia (fica com a anterior; nunca com dado falso). Um membro **removido** no mesmo instante faz a operação ser negada (a regra não aceita escrever no resumo de quem tem `leftAt` antigo): em `permission_denied`, reler `chatMembers/g` com `get` e, se eu continuo ativo, reenviar **uma vez** com o mesmo `m` e a lista nova; se eu tenho `leftAt`, mostrar "Você não faz mais parte deste grupo." e a mensagem fica em "falhou" (FR-GRP-004, §9).
- Bloqueio entre mim e outro membro não muda nada: a prévia vai para todos (FR-GRP-005).
- Reenvio (fila, "Tentar de novo"): mesmo mapa e mesmo `m`, com a lista de ativos do momento; mensagem já existente com `senderUid === me` = sucesso (A16, leitura por id permitida a membro).

**W13 — Enviar imagem** (FR-ATT-001). Igual a W11/W12, com (em grupo: o mapa do W12 com `type: 'image'`, `image` e o anexo abaixo; as mesmas regras de corrida e de reenvio do W12):
```
messages/c/m      = { senderUid: me, type: 'image', text?: legenda,
                      image: { thumbnail, width, height }, createdAt: TS }   // width/height = imagem completa, inteiros 1–1024 (BR-ATT-006)
attachments/c/m   = 'data:image/jpeg;base64,…'                               // ≤ 200.000 caracteres (1024 px / 150 KB, BR-ATT-002)
```

> **DM-12 (STEP-ATT-01), fechado em 2026-12-18.** As regras já aceitam o W13 1:1 abaixo (testado em `rules-tests/database.rules.test.mts`, bloco "imagens (messages.image + attachments, STEP-ATT-01)"). O app do STEP-ATT-01 **não** grava este mapa; o STEP-ATT-02 usa exatamente ele, sem mudança de regras.

Mapa 1:1 exato (um único `update(ref(db), …)`; `c = chatIdFor(me, x)`, `m` = id do aparelho, reaproveitado no reenvio):
```
messages/c/m                       = { senderUid: me, type: 'image', image: { thumbnail, width, height }, createdAt: TS }
                                     // + text: legenda, SÓ se a legenda (com trim, BR-ATT-005) não for vazia; nunca text: ''
attachments/c/m                    = imagem completa (data URL)
conversations/me/c/lastMessageId   = m
conversations/me/c/lastMessage     = legenda ?? ''        // P(m): nunca "Foto"; o rótulo é do app
conversations/me/c/lastMessageType = 'image'
conversations/me/c/lastSenderUid   = me
conversations/me/c/updatedAt       = TS
conversations/x/c/<os mesmos 5 campos>
conversations/x/c/unreadCount      = INC
conversations/x/c/name, email      = como no W11
conversations/me/c/name, email     = como no W11 (opcional)
conversations/me/c/unreadCount     = 0                     // como no W11
```
- Antes de gravar, o app valida com `MessageImageSchema` (miniatura e dimensões) e `AttachmentSchema` (imagem completa) de `src/modules/chat/chat.schema.ts`; são os mesmos limites e formato das regras (prefixo `data:image/jpeg;base64,`, só base64, miniatura ≤ 6.000 e completa ≤ 200.000 caracteres na data URL inteira, `width`/`height` inteiros 1–1024). Se a completa não couber, nova compressão com qualidade menor; se ainda não couber, "Não foi possível enviar esta imagem. Escolha outra." sem gravar (FR-ATT-001).
- Mensagem e anexo **sempre** no mesmo `update`: a regra nega cada um sem o outro (BR-ATT-003). Nunca usar `push().set()` só da mensagem.
- Reenvio ("Tentar de novo", fila sem conexão, BR-ATT-007): o mesmo mapa com o mesmo `m`. Se for negado porque `messages/c/m` já existe com `senderUid === me`, é sucesso (como no texto, A16): a mensagem só existe junto com o anexo. O anexo nunca é sobrescrito nem apagado (a regra nega).
- Negado por bloqueio, contato desfeito ou conta excluída: mesmo tratamento do texto (FR-ATT-006, "falhou" com o motivo do texto).

**A19 — Ver imagem completa** (FR-ATT-002, BR-ATT-010; leitura, STEP-ATT-01). O que o app trata:
- **Leitura só por id:** `get(ref(db, 'attachments/' + c + '/' + m))`, uma vez, ao tocar na miniatura. Nunca `onValue` (o anexo é imutável), nunca a lista `attachments/c` nem `attachments` (a regra nega). Validar com `AttachmentSchema`.
- **Falhas → "Não foi possível carregar a imagem. Tocar para tentar de novo."**: valor `null` (anexo ausente), fora do formato (`AttachmentSchema` falha), `permission_denied` ou erro de rede. Nova tentativa = nova leitura por id.
- **Cache (BR-ATT-010):** em memória, chave `c/m`, com a data URL baixada ou a imagem que eu enviei; uma leitura em andamento por chave (dois toques não baixam duas vezes). Limpar ao sair da conta. Nada em disco.
- **Miniatura e proporção:** vêm da própria mensagem (`MessageSchema.image`, já na página do histórico, A12/A13; sem leitura extra). Se `type === 'image'` e `image` é `undefined` (faltando ou fora do formato; o schema descarta sem perder a mensagem), mostrar "Mensagem não suportada nesta versão." (§9 de attachments). Legenda = `text` (`''` sem legenda).
- **Conversa somente leitura ou bloqueada:** a leitura do anexo continua permitida (FR-ATT-006); não depender de ser contato.
- **Prévia em Conversas (FR-ATT-003):** `lastMessageType === 'image'` → `lastMessage` (legenda) ou "Foto" quando `''`, com "Você: " quando `lastSenderUid === me`. Hoje `messageBodyText`/`conversationPreview` (`src/lib/format.ts`) devolvem "Mensagem não suportada nesta versão." para tudo que não é texto; trocar só para `image`.
- **Busca (BR-ATT-011):** na lista de Conversas, sobre o texto exibido na prévia ("Foto" ou a legenda); nas mensagens carregadas (`src/lib/loaded-messages.ts` hoje só considera `type === 'text'`), incluir `type === 'image'` com `text !== ''`.
- **`MessageTypeSchema`** ("tipos que este app grava") continua `['text']` no STEP-ATT-01; o STEP-ATT-02 acrescenta `'image'`.
- **Teste manual sem envio no app:** gravar uma imagem no **emulador** com regras desligadas ou com o W13 acima por script de teste (dados falsos; nunca no projeto real).

**W14 — Editar** (FR-MSG-002; STEP-MSG-02, regras em [rules-design](rules-design.md) §18). Só minha mensagem `type: 'text'`, não apagada, com menos de 15 min (BR-MSG-001, BR-MSG-007), e só se eu ainda posso enviar no chat. `novoTexto` com trim, 1–1000, diferente do atual (senão não gravar).
```
messages/c/m/text                  = novoTexto
messages/c/m/editedAt              = TS
// só se m é a última mensagem do chat (a mais nova da página em tempo real):
conversations/u/c/lastMessage      = novoTexto     // para mim e para cada outro participante ativo u (1:1: o outro; grupo: membros sem leftAt)
```
- Basta o campo `lastMessage`: `lastMessageId`, tipo, autor e `updatedAt` (= `createdAt` original) não mudam, então a ordem e o contador não mudam (a regra exige `unreadCount` igual). Nunca gravar `unreadCount` nem `INC`.
- Prazo: o app esconde "Editar" a partir de 15 min pelo relógio do aparelho corrigido por `.info/serverTimeOffset`; a regra decide no servidor. Negado por prazo → "O prazo para esta ação expirou." e o texto volta ao original (§9).
- **Corrida com mensagem nova:** se outra mensagem chegou ao resumo de alguém antes do W14, a regra nega o `update` inteiro (a prévia dele não aponta mais para `m`). Em `permission_denied`: reler `messages/c/m` por id; se continua editável, regravar **uma vez** só `messages/c/m/text`, `editedAt` e o meu `conversations/me/c/lastMessage` (este só se a minha página em tempo real ainda mostra `m` como a última). Os outros ficam com a prévia que já têm (a mensagem mais nova; nunca texto falso).
- Sem conexão no toque: "Sem conexão com a internet." e nada muda (S-MSG-3). Conexão caindo depois do toque (Q-DM-9 = A): o balão mostra o texto novo na hora (cache local do SDK); aos 10 s, "Sem conexão com a internet."; quando a gravação chega, aceita = fica; recusada (prazo vencido) = o SDK reverte o cache para o texto original e o app mostra "O prazo para esta ação expirou." (a promessa do `update` rejeita com `permission_denied`). Conversa somente leitura (ex-contato, bloqueio, saí do grupo): sem "Editar" (Q-MSG-11 = A; a regra também nega).
- Leitura: a edição chega pela página em tempo real (as 50 mais recentes). **O listener por id da A14 não existe no app** (revisão de 2026-12-26): uma mensagem editada que só está carregada por "carregar mais antigas" (mais de 50 mensagens em 15 min) só mostra o texto novo ao reabrir o chat. Aceito para o STEP-MSG-02 (raro e sem dado falso: é o texto anterior do próprio autor). **Obrigatório no STEP-MSG-03:** criar a A14 (listener por id para as mensagens carregadas fora da página em tempo real com `createdAt > agora do servidor − 60 min`), senão o conteúdo apagado para todos continuaria visível para quem já o carregou.
- Recusa por bloqueio ou contato removido (o app só sabe depois da negação): se o prazo ainda não venceu pelo relógio do servidor (`.info/serverTimeOffset`), mostrar o motivo do envio recusado ("Vocês não são mais contatos.", o mesmo texto neutro do envio, sem revelar o bloqueio), não o texto do prazo. Zod: `editedAt` opcional; o balão mostra "(editada)" quando existe.

**W15 — Apagar para todos** (FR-MSG-003; STEP-MSG-03, regras em [rules-design](rules-design.md) §22). Só minha mensagem `text` ou `image` (nunca `system`, BR-MSG-007), não apagada, com menos de 60 min (BR-MSG-003), e só se eu ainda posso enviar no chat (BR-MSG-013).
```
messages/c/m                       = { senderUid: me, type, createdAt: <original>, deletedAt: TS }   // nó inteiro: remove text, image, editedAt
attachments/c/m                    = null                                                           // só se type === 'image' (obrigatório)
// só se m é a última mensagem do chat (a mais nova da página em tempo real):
conversations/u/c/lastMessage      = ''
conversations/u/c/lastMessageType  = 'deleted'       // para mim e para cada outro participante ativo u (1:1: o outro; grupo: membros sem leftAt)
```
- Basta trocar os 2 campos: `lastMessageId`, autor e `updatedAt` ficam (ordem e contador não mudam; nunca `INC`). A regra **exige** a prévia `deleted` no meu resumo e, no 1:1, no do outro, se eles apontam para `m` («NO_STALE_PREVIEW»); em grupo, o app inclui todos os ativos.
- Imagem: mensagem e anexo **sempre** no mesmo `update` (a regra nega cada um sem o outro, BR-ATT-004). Depois: tirar `c/m` do cache de imagens (BR-ATT-010) e fechar o visualizador se estiver aberto (S-MSG-4, também quando a exclusão chega de outro autor).
- **Corrida com mensagem nova** (como no W14): negado porque a prévia de alguém já não aponta para `m` → reler `messages/c/m` por id; se continua apagável, regravar **uma vez** só a mensagem (+ anexo) e o meu resumo **se** a minha página ainda mostra `m` como a última.
- Prazo: o app esconde "Apagar para todos" a partir de 60 min pelo relógio do aparelho corrigido por `.info/serverTimeOffset`; negado por prazo → "O prazo para esta ação expirou." (§9). Negado por bloqueio/contato removido/saída: mesma regra do W14 (motivo do envio, sem revelar o bloqueio).
- Sem conexão no toque: "Sem conexão com a internet." e nada muda (S-MSG-3). Mensagem em "falhou": não existe no servidor, sem "Apagar para todos".
- **Leitura (A14, obrigatória neste passo):** listener por id `messages/c/{id}` para cada mensagem carregada **fora** da página em tempo real com `createdAt > agora do servidor − 60 min`; fechar quando passa de 60 min, ao sair do chat e da conta. Sem ela, quem carregou a mensagem por "carregar mais antigas" continuaria vendo o conteúdo apagado. Mensagem com `deletedAt` = "Mensagem apagada" para todos; tirar o texto do índice de busca das carregadas (`loaded-messages`).
- Prévia em Conversas: `lastMessageType === 'deleted'` → "Mensagem apagada" (com "Você: " se `lastSenderUid === me`, conforme o UI); se `hiddenLastMessageId === lastMessageId`, continua sem prévia (BR-MSG-009). Avisos no app: exclusão não gera aviso.
- **Custo:** 1 gravação de ~100 B + até 40 caminhos de prévia em grupo; A14 = até algumas dezenas de listeners pequenos e só por 60 min.

**W16 — Apagar para mim** (FR-MSG-004, BR-MSG-009; **implementado nas regras no STEP-MSG-01**, testes em [rules-tests](rules-tests.md) §7)
```
update(ref(db), {
  'hiddenMessages/me/c/m': true,
  'conversations/me/c/hiddenLastMessageId': m,   // SÓ se m === conversations/me/c.lastMessageId (a lista já tem o resumo)
})
```
- Um caminho por mensagem (gravar `hiddenMessages/me/c` inteiro é negado). Entrada permanente: não regravar uma já escondida (negado) e não apagar.
- Sem resumo (`conversations/me/c` ausente) não gravar a marca: o update inteiro seria negado.
- S-MSG-3: conferir `.info/connected` antes; sem conexão, "Sem conexão com a internet." e nada muda; a mensagem só some quando a promessa resolve.
- Vale também em conversa somente leitura e com bloqueio (as regras não olham contato).
- **Prévia na aba Conversas (BR-MSG-009):** `hidden = summary.hiddenLastMessageId === summary.lastMessageId`. Se `hidden`: sem texto, sem "Você:", sem "Foto"; nome, avatar, data, ordem e contador iguais. Busca em Conversas trata `lastMessage` como `''`. Nada a ler além de `conversations/me` (já assinado). Mensagem nova troca `lastMessageId` e a prévia volta sozinha; edição (W14) e apagar para todos (W15) mantêm o id, então continua sem prévia. A marca velha fica no resumo e é sobrescrita no próximo W16; ninguém precisa apagá-la (W11/W12/W13/W15 não tocam nela, e o outro participante não consegue).
- **Chat aberto:** um listener em `hiddenMessages/me/c` por conversa aberta (só ids, ~30 B cada); filtrar as mensagens carregadas, a busca nas carregadas e o separador "Novas mensagens". Fechar ao sair do chat e ao sair da conta.
- **Zod (MOB):** `HiddenMessagesSchema = z.record(PushId, z.literal(true))` para `hiddenMessages/me/c`; `ConversationSchema.hiddenLastMessageId = PushId.optional()` (README §3.2).
- **Custo:** 1 gravação por "Apagar para mim"; leitura de ~30 B por escondida da conversa aberta; nenhuma leitura extra na aba Conversas.

**W17 — Marcar como lida** (BR-UNR-005; ao abrir o chat e a cada mensagem recebida com o chat aberto e o app em primeiro plano; STEP-PRS-03, regras em [rules-design](rules-design.md) §23)
```
conversations/me/c/unreadCount = 0
chatReads/c/me                 = { lastReadAt: TS }   // STEP-PRS-03; Q-DM-11 = B: só em chat em que posso enviar
```
- Q-DM-11 = B: em chat somente leitura (ex-contato, bloqueio, saí do grupo) gravar **só** a primeira linha. Se o `update` for negado (a minha visão estava defasada), repetir **uma vez** só com `unreadCount = 0`. Com a variante A, sempre as duas linhas.
- Gravar mesmo com as minhas confirmações desligadas (a regra esconde; §23.1 R3).
- Para não multiplicar gravações em grupo cheio: no máximo 1 W17 por segundo por chat aberto (juntar as mensagens que chegam no intervalo); continua dentro dos 2 s do requisito.
- **Publicação:** o app com a segunda linha só depois das regras de `chatReads` (antes, o W17 inteiro é negado e o contador não zera).

**Lida no app (A24, STEP-PRS-03; leituras)**
- Só se a **minha** `showReadReceipts !== false` (recíproco, BR-PRS-005); senão, nenhum listener e só ✓.
- **1:1:** `onValue(chatReads/c/{outro})`. Valor: ✓✓ nas minhas mensagens com `createdAt <= lastReadAt` (BR-PRS-004); `null` = nada lido ainda. `permission_denied` (o outro desligou, chat somente leitura) = só ✓; reabrir quando mudar `privacySettings/{outro}` (já escutado para a presença) ou ao reabrir o chat.
- **Grupo:** um `onValue(chatReads/g/{u})` por membro **ativo** `u ≠ me` (do listener de `chatMembers/g`, até 19). Se **qualquer** um for negado → nenhuma ✓✓ no grupo (BR-PRS-006; a regra nega quando `u` desligou). Senão, para cada minha mensagem: contam os ativos `u ≠ me` com `joinedAt <= createdAt` (BR-PRS-008, S-PRS-2); ✓✓ se todos têm `lastReadAt >= createdAt`; nenhum conta → ✓ (S-PRS-5). Membro que sai: fechar o listener dele e tirá-lo da conta (e do conjunto de negados). Negados: tentar de novo ao reabrir o chat e ao voltar ao primeiro plano (quem religou não avisa os não contatos; aceito).
- Fechar tudo ao sair do chat e da conta. Ao mudar a minha preferência, fechar/reabrir.
- **Zod (MOB):** `ChatReadSchema = z.object({ lastReadAt: z.number() })`; leitura tolerante (inválido = ausente).
- **Custo:** até 19 listeners de ~40 B por grupo aberto; cada W17 de um membro gera 1 evento para cada membro com o chat aberto (~20 × 20 eventos de ~40 B por mensagem num grupo de 20 todo aberto ≈ 16 KB).

**W18 — Arquivar / desarquivar** (FR-MSG-005; conferido no STEP-MSG-04, testes em [rules-tests](rules-tests.md) §6)
```
arquivar:              set(ref 'conversations/me/c/archivedAt', TS)
desarquivar/Desfazer:  remove(ref 'conversations/me/c/archivedAt')
// fase 6 (STEP-PIN-01): arquivar = update { archivedAt: TS, pinnedAt: null }; desarquivar/Desfazer = update { archivedAt: null, pinnedAt: null } (W51)
```
- **Arquivada ⇔ `archivedAt` existe** (D-MSG-1, 2026-12-21; não comparar com `updatedAt`). Mensagem nova, recebida ou enviada por mim (W11/W13), edição (W14) e apagar para todos (W15) **não desarquivam**: nenhum desses toca em `archivedAt` (a regra impede o outro participante). Só saem do arquivo por Desarquivar/"Desfazer" (abaixo) ou por apagar a conversa (W19).
- "Desfazer" = o mesmo `remove()`. S-MSG-3: conferir `.info/connected` antes de arquivar, desarquivar e "Desfazer"; sem conexão, "Sem conexão com a internet." e nada muda; a lista muda quando a promessa resolve (o listener de `conversations/me` reflete).
- Funciona em conversa somente leitura e com bloqueio (só o dono, «ALIVE»).
- **Leituras (sem custo extra):** tudo sai do listener já existente de `conversations/me` (cada resumo já tem `archivedAt` e `unreadCount`): lista principal = sem `archivedAt` (filtrar **antes** da busca, BR-SRC-006); badge da aba = conversas **não arquivadas** com `unreadCount > 0` (Q-MSG-7 = A); linha "Arquivadas" = nº de arquivadas com `unreadCount > 0` (Q-MSG-8 = A; quando a linha aparece e o estilo seguem os requisitos); lista de arquivadas = com `archivedAt`.
- **Avisos no app (BR-PSH-002):** sem aviso quando o resumo tem `archivedAt` (vale também depois da mensagem, porque ela não desarquiva). Sem dado novo.
- **Custo:** 1 gravação de ~20 B por ação; nenhuma leitura nova.
- Exclusão de conta: `conversations/me = null` no W30 já remove `archivedAt`.

**W19 — Apagar conversa** (FR-MSG-006)
```
conversations/me/c/clearedAt   = TS
conversations/me/c/unreadCount = 0
conversations/me/c/archivedAt  = null   // D-MSG-1 / Q-MSG-10 = A: apagar a conversa também desarquiva (mesmo update)
conversations/me/c/pinnedAt    = null   // fase 6 (STEP-PIN-01): SÓ se o resumo tinha archivedAt (não refixa, Q-PIN-2 = A); sem archivedAt, pinnedAt fica (Q-PIN-4 = A)
```
O app passa a consultar `startAt(max(joinedAt, clearedAt + 1))` e esconde a conversa enquanto `clearedAt >= updatedAt`.

**Conferido no STEP-MSG-05 (2026-12-21): sem mudança de regra**; testes em [rules-tests](rules-tests.md) §6.
- **Gravação:** um único `update()` na raiz com os três caminhos acima (sempre `archivedAt = null`, mesmo se não estava arquivada; remover o que não existe não custa nada). Só o dono, `clearedAt` só `serverTimestamp()` (a regra exige `=== now`), `unreadCount` só 0. Vale em conversa somente leitura e com bloqueio. Precisa do resumo existir. Conferir `.info/connected` antes (S-MSG-3), como no W18. Depois, `forget(uid, chatId)` (BR-SRC-007).
- **Consultas 1:1** (mensagens com `createdAt > clearedAt`; `createdAt` é inteiro em ms, então `startAt(clearedAt + 1)` é o mesmo que `> clearedAt`). Sem `clearedAt` no resumo, as consultas de hoje ficam iguais.
  - Abrir (tempo real): `query(ref(db, 'messages/' + c), orderByChild('createdAt'), startAt(clearedAt + 1), limitToLast(MESSAGES_PAGE_SIZE))`.
  - "Carregar mais antigas" (A13): `query(ref(db, 'messages/' + c), orderByChild('createdAt'), startAt(clearedAt + 1), endAt(cursor.createdAt, cursor.id), limitToLast(MESSAGES_PAGE_SIZE + 1))`. Quando a página volta com menos itens que o pedido, não há mais antigas (o início é o `clearedAt`).
  - `clearedAt` sai do listener já existente de `conversations/me` (sem leitura nova). Se `clearedAt` mudar com a conversa aberta (apagar pelo "Mais opções" do chat), refazer a consulta com o novo início.
  - **Índice:** nenhum novo; `messages/$chatId` já tem `.indexOn: ["createdAt"]`. A regra 1:1 só exige `orderByChild === 'createdAt'` e `limitToLast <= 100`; não restringe `startAt` (esconder o apagado é do app, as mensagens continuam legíveis pelos dois participantes).
  - Lista: esconder o resumo enquanto `clearedAt >= updatedAt`; a próxima mensagem (W11) mantém `clearedAt` e põe `updatedAt` > `clearedAt`, então a conversa volta só com as novas, já desarquivada.
- **Grupos (STEP-GRP-03, fora deste passo):** a regra `«START»` já lê o mesmo `clearedAt`; nada do W19 1:1 muda isso. Nos grupos a regra exige `query.startAt === max(joinedAt, clearedAt + 1)` (macro `«START»`), com igualdade porque `query.startAt` não aceita `>=` (V6, README §10.1).

## Grupos

> **STEP-GRP-03 (2026-12-25):** as regras aceitam W20–W25 (rules-design §16), mas as telas são dos STEP-GRP-04/05. No STEP-GRP-03 o W20 só é usado por **script de teste no emulador** (grupo para o teste manual; dados falsos; o script recusa rodar sem `FIREBASE_DATABASE_EMULATOR_HOST` e com projeto que não comece com `demo-`). Todas as operações abaixo são um único `update(ref(db), …)`.

**W20 — Criar grupo** (FR-GRP-001). `g = newGroupId()` (`push(ref(db,'chats')).key` com `_` → `-`; 20 caracteres, a regra confere). Membros `u1..uk` = contatos (nos dois lados) selecionados, sem bloqueio em nenhum sentido (o app garante 2 ≤ k ≤ 19). Nome já com trim (1–60).
```
chats/g                       = { name, createdAt: TS, createdBy: me }
chatMembers/g/me              = { role: 'admin', joinedAt: TS, name: myName }
chatMembers/g/ui              = { role: 'member', joinedAt: TS, name: ui.name }   // = users/ui/name (BR-PRF-006); o app usa publicProfiles/ui/name, que é igual
messages/g/m                  = { senderUid: me, type: 'system', event: 'groupCreated', createdAt: TS }
conversations/me/g            = { ...P(m), unreadCount: 0, name }
conversations/ui/g            = { ...P(m), unreadCount: 1, name }     // nó novo: unreadCount literal 1 ou INC
```

**W21 — Adicionar membro** (FR-GRP-002). `x` = contato meu (dois lados), sem bloqueio, sem entrada ativa (quem já é membro: o app não grava, §9 "sem efeito"; a regra negaria por mudar `joinedAt`). Vários de uma vez = um par `chatMembers` + mensagem `memberAdded` (ids diferentes) por pessoa, no mesmo `update`; a prévia de todos aponta para a última mensagem do mapa.
```
chatMembers/g/x                = { role: 'member', joinedAt: TS, name: x.name }   // nó inteiro: substitui a entrada antiga (readmissão: tira leftAt; joinedAt novo, Q-DM-6 = A: o período anterior deixa de ser legível)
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

**W23 — Sair** (FR-GRP-003). Se sou o último admin, promover o membro ativo com menor `joinedAt` na mesma operação (feito pelo app, BR-GRP-010). Último membro ativo saindo: só as linhas de `me` (sem promoção nem resumos de outros); o grupo fica encerrado (todas as entradas com `leftAt`; nada é apagado). Conferido no STEP-GRP-04 (2026-12-26): sem mudança de regra. Dois admins saindo ao mesmo tempo podem deixar o grupo sem admin (cada app vê o outro ainda ativo); risco aceito na BR-GRP-010.
```
chatMembers/g/me/leftAt        = TS
chatMembers/g/y/role           = 'admin'      // só se eu era o último admin
messages/g/m                   = { …, event: 'memberLeft', targetUid: me }
conversations/u/g/<P(m)> + unreadCount = INC  // ativos
conversations/me/g/<P(m)>
```

**W24 — Renomear** (FR-GRP-006, BR-GRP-008). `novoNome` com trim, 1–60, diferente do atual (a regra nega `groupRenamed` sem mudança).
```
chats/g/name                   = novoNome
messages/g/m                   = { senderUid: me, type: 'system', event: 'groupRenamed', name: novoNome, createdAt: TS }   // name obrigatório (texto do histórico)
conversations/u/g/name         = novoNome     // para cada membro ativo, inclusive me
conversations/u/g/<P(m)> + unreadCount = INC  // u ≠ me
conversations/me/g/<P(m)>
```

**W25 — Promover a admin** (FR-GRP-007, BR-GRP-012). Só membro ativo com `role: 'member'`; já admin ou com `leftAt` → não gravar (S-GRP-1; a regra nega).
```
chatMembers/g/x/role           = 'admin'
messages/g/m                   = { senderUid: me, type: 'system', event: 'adminPromoted', targetUid: x, createdAt: TS }
+ prévias como em W24 (sem name)
```
Não existe operação de rebaixar: a regra nega `admin` → `member` fora da readmissão (BR-GRP-012).

**Corridas do STEP-GRP-05 (W21, W22, W24, W25; sem mudança de regra, rules-design §24).** A regra avalia contra o estado atual; em `permission_denied`, o app relê `chatMembers/g/me`, o alvo `chatMembers/g/x` e, no W24, `chats/g/name`, e decide:
- Eu não sou mais admin ativo (outro admin me removeu, BA-3) → "Você não é mais administrador." e nada muda.
- W21: `x` já está ativo (outro admin o adicionou no mesmo instante) → sem efeito, sem erro (§9 "Adicionar quem já é membro"). `x` deixou de ser contato ou houve bloqueio → mensagem de erro do UI.
- W25: `x` já é admin ou saiu → sem efeito, sem erro (S-GRP-1).
- W22: `x` já tem `leftAt` (saiu ou foi removido no mesmo instante) → sem efeito, sem erro (Q-DM-12 = A).
- W24: `chats/g/name` já é o nome pedido → sem efeito; outro nome → mostrar o nome atual.
- Prévias: um membro adicionado ou removido no mesmo instante faz a operação ser negada como no W12; reler `chatMembers/g` e repetir **uma vez** com a lista nova, se a ação ainda faz sentido.
- Limites só no app (BR-GRP-010): adicionar até 20 ativos no total (contando os do mapa); remover é permitido mesmo abaixo de 3 ativos (Q-DM-13 = A).

Formato das mensagens de sistema (regra `«SYSTEM_EVENT_OK»`): `groupCreated` e `groupRenamed` **sem** `targetUid`; os outros quatro **com** `targetUid`; `name` só em `groupRenamed`. Nunca `text` nem `image`. O texto exibido é montado no app (BA-5) com os nomes de `chatMembers/g/{uid}/name` (ator = `senderUid`, alvo = `targetUid`) e, no `groupRenamed`, o `name` da própria mensagem.

### Leituras do grupo no app (STEP-GRP-03)

- **Chat aberto** (um conjunto por grupo aberto; fechar ao sair do chat e da conta):
  1. Membros (A21), validados com `ChatMemberSchema`:
     - **Ativo:** `onValue(chatMembers/g)`: nomes, papéis, "{n} membros" (= entradas sem `leftAt`), meu `joinedAt`/`leftAt`.
     - **Saiu ou foi removido (Q-DM-8 = B):** a lista é negada. `onValue(chatMembers/g/me)` (minha entrada) e `get(chatMembers/g/{uid})` **um por um**, só para os uids que aparecem nas mensagens carregadas (`senderUid`, `targetUid`), com cache em memória por grupo. Leitura negada (quem entrou depois da minha saída, ou foi readmitido depois dela) → dados do contato (perfil público, cópia em `contacts`) se o autor é meu contato; senão, "Membro do grupo" (Q-GRP-3 = A; sem mudança de regra). Sem "{n} membros" (o app não consegue contar; o UI decide o subtítulo).
     - Ao receber `leftAt` com o chat aberto, o listener da lista é **cancelado** pela regra: passar para a forma de quem saiu.
  2. `onValue(chats/g)`: nome atual do grupo no cabeçalho (vale também para quem saiu, BR-GRP-011).
  3. Mensagens, **só depois** de ter a minha entrada de `chatMembers`: `START = clearedAt !== undefined && clearedAt + 1 > joinedAt ? clearedAt + 1 : joinedAt` (mesma conta da regra `«START»`; `clearedAt` do listener de `conversations/me`).
     - Ativo: `query(messages/g, orderByChild('createdAt'), startAt(START), limitToLast(50))`; mais antigas: `+ endAt(cursor.createdAt, cursor.id), limitToLast(51)`. Fim quando a página vem incompleta: "Você entrou no grupo" no topo se `joinedAt > chats.createdAt`, senão "Início da conversa".
     - Saiu ou foi removido: `query(messages/g, orderByChild('createdAt'), startAt(START), endAt(leftAt), limitToLast(n))`, uma janela só, `n = 100` (Q-DM-5 = a): o topo mostra o aviso do UI de que as mensagens anteriores não estão disponíveis. Sem composer: "Você não faz mais parte deste grupo.".
     - Qualquer outra forma é negada (sem `startAt`, `startAt` diferente de `START`, quem saiu sem `endAt(leftAt)`).
  4. `onValue(hiddenMessages/me/g)` como no 1:1 (W16).
- **Mudança de janela com o chat aberto** (eu recebo `leftAt`, meu `joinedAt` muda na readmissão ou meu `clearedAt` muda no W19): **verificado no emulador (STEP-GRP-03, 2026-12-25)**, a consulta de mensagens já aberta **não** é cancelada: só deixa de receber mensagens novas (nada depois da saída chega; testado). Como em produção o servidor pode cancelar com `permission_denied`, o app não depende de nenhum dos dois: decide pela minha entrada em `chatMembers/g` e pelo `clearedAt` de `conversations/me`, fecha a consulta antiga e abre a da nova janela, e ignora `permission_denied` nessa consulta (sem mensagem ao usuário). O listener da **lista** `chatMembers/g` passa para a leitura por id de quem saiu. Mesmo tratamento para os listeners por id (A14).
- **Dados do grupo de quem saiu** (STEP-GRP-04, Q-DM-10 = A): só `chats/g` (avatar de iniciais e nome atual) e o aviso "Você não faz mais parte deste grupo."; sem lista de membros e sem "{n} membros" (nenhuma leitura de `chatMembers/g` além da minha entrada).
- **Autor e avatar** (FR-GRP-004, BR-PRF-006): nome de `chatMembers/g/{senderUid}/name`; foto só se o autor é contato (A4, `publicProfiles`); sem cópia de nome ou leitura negada → dados do contato, se for contato; senão "Membro do grupo" (Q-GRP-3 = A). "Usuário excluído" quando existe `deletedUsers/{uid}` (fase 4).
- **Anexo de grupo** (A19): igual ao 1:1; a regra só libera mensagens dentro da minha janela (`joinedAt`–`leftAt`).
- **Aba Conversas** (A11): o resumo de grupo traz `name`, a prévia e o contador. Para "{autor}: …" com autor que não é contato: `get(chatMembers/g)` (grupo de que saí: `get(chatMembers/g/{lastSenderUid})`) uma vez por grupo e por sessão (cache em memória; nova leitura quando aparece um `lastSenderUid` que não está no cache). Resumo sem `name` (caso anômalo): ler `chats/g/name`. Quem saiu não recebe a renomeação no resumo (ninguém escreve no resumo de quem saiu): **enquanto o chat está aberto** (aceito na revisão de 2026-12-25), sempre que `chats/g/name !== conversations/me/g/name` e o resumo existe, o app grava `conversations/me/g/name = chats/g/name` (o dono pode; a regra exige igualdade). Prévia de mensagem de sistema (Q-DM-7 = A, P-GRP-D2): `get(messages/g/{lastMessageId})` por id quando `lastMessageType === 'system'` (guardado em memória por id; nova leitura só quando o id muda) e o mesmo texto do chat, sem prefixo de autor; enquanto lê, linha vazia.
- **Avisos no app (FR-PSH-001, BR-PSH-005):** mensagem de grupo comum → "{grupo} · {autor}: {texto}" ou "Foto"/legenda, com o nome do autor do cache acima. Resumo com `lastMessageType === 'system'` e `lastSenderUid !== me`: `get(messages/g/{lastMessageId})` (leitura por id, permitida porque a mensagem está na minha janela) e avisar só se `event === 'groupCreated'` ou (`event === 'memberAdded'` e `targetUid === me`). Mesmas exclusões do 1:1 (arquivada, chat aberto, bloqueado como autor de mensagem comum).
- **Custo:** chat aberto = 2 listeners pequenos (~2 KB com 20 membros) + a página; aba Conversas = 1 leitura de `chatMembers/g` por grupo por sessão; aviso de sistema = 1 leitura de ~150 B. Sem índice novo.


## Presença e privacidade

> **STEP-PRS-01 (2026-12-21): W26, W26b e W28 implementados nas regras** (`database.rules.json`; testes em [rules-tests](rules-tests.md) §10). `typing` (W27) é do STEP-PRS-02.

Formato (`TS` = `serverTimestamp()`):
```
presence/alice = {
  connections: { "-Nx1aB…": true, "-Nx9cD…": true },   // 1 por sessão em primeiro plano (aparelho); some ao sair
  lastSeenAt: 1797844073597                           // horário do servidor; nunca do cliente
}
privacySettings/alice = { showPresence: false, showReadReceipts: true, updatedAt: 1797844073597 }
```
Online = `connections` com ao menos 1 filho. Offline = sem `connections` → "visto por último" com `lastSeenAt` (BR-PRS-009). Nó ausente → nada no subtítulo.

**W26 — Ficar online** (app em primeiro plano **e** `.info/connected === true`; repetir a cada `connected` que volta a `true`)
```
connId = push(ref(db, 'presence/me/connections')).key   // novo a cada (re)conexão
1) onDisconnect(ref 'presence/me').update({ ['connections/' + connId]: null, lastSeenAt: TS })   // esperar a promessa
2) presence/me/connections/{connId} = true
```
Registrar o `onDisconnect` **antes** de gravar a conexão (se a conexão cair entre os dois, nada fica "online" para sempre). Um `connId` novo por (re)conexão evita que o `onDisconnect` de uma conexão antiga apague a nova.

**W26b — Ficar offline pelo app** (AppState `background`/`inactive`→`background`, e **sair da conta**, BR-ACS-005)
```
update(ref(db), {
  'presence/me/connections/{connId}': null,
  'presence/me/lastSeenAt': TS,
})
onDisconnect(ref 'presence/me').cancel()
```
- Segundo plano: no iOS o app é suspenso e a queda só seria notada pelo servidor em até 60 s, com um `lastSeenAt` atrasado; por isso o app grava W26b na mudança de estado e cancela o `onDisconnect`. Ao voltar ao primeiro plano, W26 de novo.
- **Sair da conta:** W26b **antes** do `signOut()`: se `.info/connected` é `true`, esperar a gravação (com limite curto, ex.: 3 s, sem travar a saída se falhar) e depois `cancel()`; só então encerrar assinaturas e chamar `signOut()`. Sem conexão: não gravar (a gravação ficaria na fila e seria negada depois sem login); o servidor já rodou ou vai rodar o `onDisconnect` da conexão caída (≤ 60 s, BR-PRS-001).
- Exclusão de conta (fase 4, W30): fazer W26b (ou só o `cancel()`) **antes** do W30. No emulador, um `onDisconnect` registrado antes do marcador não grava depois dele (V5), mas não dependemos disso.

**W28 — Privacidade** (BR-PRS-005, BR-PRS-010): sempre o nó inteiro.
```
set(ref 'privacySettings/me', { showPresence, showReadReceipts, updatedAt: TS })
```
- No PRS-01 só existe a chave "Mostrar online e visto por último": gravar `showReadReceipts` com o valor atual (ausente = `true`). Ausente = tudo ligado (S-PRS-1); não é preciso gravar nada na criação da conta.
- BR-PRS-010: conferir `.info/connected === true` antes; sem conexão, não gravar e mostrar "Sem conexão com a internet.". A chave só muda na tela quando a promessa do `set` resolve (o RTDB não resolve a promessa offline). Se negar ou demorar além de um limite, a chave volta.
- Desligar `showPresence` não apaga `presence/me` e o app continua gravando W26/W26b: as regras escondem o nó de todos; ao religar, os contatos voltam a ver o estado atual.

**Presença no app (leituras, STEP-PRS-01)**
- **Minha preferência:** listener em `privacySettings/me` (aba Conta → Privacidade e decisão abaixo).
- **Cabeçalho do chat 1:1 aberto com X** (só se X é contato, sem bloqueio e conversa não somente leitura): listener em `privacySettings/X`; se `X.showPresence !== false` **e** `me.showPresence !== false`, abrir listener em `presence/X`; senão, não abrir e não mostrar subtítulo. Ao mudar qualquer uma das duas, fechar/reabrir.
- Se o listener de `presence/X` ou de `privacySettings/X` for cancelado (`permission_denied`: contato removido, bloqueio, X desligou), esconder o subtítulo na hora e não tentar de novo até a próxima mudança (`privacySettings`) ou nova abertura do chat. Não mostrar erro.
- Grupos: sem presença (§9 dos requisitos). Lista de Conversas e Contatos: sem presença no PRS-01.
- Fechar todos os listeners ao sair do chat e ao sair da conta.
- **Custo:** nenhuma conexão extra (a mesma do app). Gravações: ~2 por ida e volta do segundo plano por aparelho. Leituras: até 3 listeners pequenos (~100 B cada) por chat aberto.
- **Zod (MOB):** `PresenceSchema = z.object({ connections: z.record(z.string(), z.literal(true)).optional(), lastSeenAt: z.number().optional() })`; `PrivacySettingsSchema = z.object({ showPresence: z.boolean(), showReadReceipts: z.boolean(), updatedAt: z.number() })`; leitura tolerante (valor inválido = tratar como ausente/ligado).

**W27 — Digitando** (STEP-PRS-02; regras em [rules-design](rules-design.md) §19). Só em chat em que posso enviar.
```
começar (1ª tecla depois de parado):
  1) onDisconnect(ref 'typing/c/me').remove()                    // esperar a promessa
  2) set(ref 'typing/c/me', { startedAt: TS, updatedAt: TS })
continuar (no máximo 1 vez a cada 3 s enquanto digita, BR-PRS-003):
  update(ref 'typing/c/me', { updatedAt: TS })                   // startedAt fica
parar (5 s sem tecla, campo vazio, sair do chat, segundo plano, sair da conta):
  remove(ref 'typing/c/me') ; onDisconnect(ref 'typing/c/me').cancel()
```
- **Envio** (W11, W12, W13): acrescentar `typing/c/me = null` ao `update` do envio. **Só depois de as regras de `typing` estarem publicadas** (antes, a linha nega o envio inteiro; rules-design §17).
- Sem conexão: não gravar (sem fila de "digitando"); negado (contato removido, bloqueio, saí do grupo): parar em silêncio, sem mensagem.
- **Leitura:** `onValue(typing/c)` no chat aberto e, na aba Conversas, um por conversa **visível** em que posso ler (1:1 com contato; grupo em que estou ativo; não abrir em grupo de que saí, a regra nega). Ignorar a minha entrada. Cada evento = "digitando agora", escondido após 5 s pelo relógio local sem novo evento (BR-PRS-003). No **primeiro** valor (entradas antigas, ex.: aparelho que caiu antes do `onDisconnect`), mostrar só as com `updatedAt > agora do servidor − 5 s` (`Date.now() + .info/serverTimeOffset`). Em grupo, mostrar só membros ativos (do listener de `chatMembers/g`), em ordem de `startedAt` (S-PRS-3), nomes como nas mensagens (BR-PRS-007).
- **Custo:** ≤ 1 gravação de ~60 B a cada 3 s por pessoa digitando; um listener pequeno por conversa visível.


## Exclusão de conta

> **Fase 4 (DM-14), desenho de 2026-12-27** (regras em [rules-design](rules-design.md) §25–§28; testes em [rules-tests](rules-tests.md) §11). Substitui o W30 anterior: listas próprias apagadas pelo nó pai **com o marcador obrigatório na mesma operação**; `typing` incluído (N-DEL-1); anonimização dos resumos 1:1 sem depender de saber se o resumo do outro existe.

### STEP-DEL-01 — Conta excluída no app (só leituras e a limpeza tardia)

**`isDeleted(uid)` (ponto único, A27).** `get(deletedUsers/uid)`, ~40 B. Positivo fica em cache para sempre (o marcador nunca é apagado); negativo vale para a sessão, renovado por:
- listener `onValue(deletedUsers/{outro})` enquanto o chat 1:1 com ele estiver aberto (campo de envio some na hora, §9 dos requisitos);
- gatilhos para conferir de novo: o resumo 1:1 `conversations/me/c` perde `name`/`email`; um contato ou pedido some da lista; envio, pedido, adicionar ao grupo ou bloquear negados (`permission_denied`, S-DEL-9: conferir o marcador para escolher a mensagem "Não foi possível enviar. Esta conta foi excluída.").
- Grupo: o excluído já aparece com `leftAt` no listener de `chatMembers/g` (some da lista de membros, BR-GRP-007); autor e mensagens de sistema consultam `isDeleted` uma vez por uid e por sessão (S-DEL-4).
- Custo: 1 leitura pequena por uid distinto por sessão + 1 listener por chat 1:1 aberto. Desprezível.

**Limpeza tardia (BR-DEL-007).** Ao abrir "Usuários bloqueados": para cada `blocks/me/x` com `isDeleted(x)`, `blocks/me/x = null` (W10, sem mudança). Sem conexão ou negado: só esconder.

**Sobras de corrida (Q-DM-14 = A, 2026-12-27; estende a BR-DEL-007).** Se uma entrada em `contacts/me`, `contactRequests/me` ou `sentRequests/me` aponta para um uid com marcador (pedido ou aceite que chegou depois que o excluído leu as listas), o app **esconde** sempre (FR-DEL-002) e o dono da lista **apaga** a entrada ao encontrar o marcador (ao abrir Contatos ou Pedidos; sem conexão ou negado: só esconder), com as regras atuais, que já aceitam porque o lado do excluído não existe mais (§27.1 do rules-design):
```
contacts/me/x = null            // ramo de par: contacts/x/me já não existe
contactRequests/me/x = null     // sentRequests/x/me já não existe
sentRequests/me/x = null        // contactRequests/x/me já não existe
```

**Testes deste passo:** o marcador é gravado à mão no emulador (`withSecurityRulesDisabled`); o app não grava marcador até o DEL-02.

### STEP-DEL-02 — W30 e o fluxo em volta

**Ordem no app** (FR-DEL-001):
1. Conferir `.info/connected === true` (senão "Sem conexão com a internet.", nada gravado). Reautenticar (BR-DEL-001, S-DEL-8).
2. **Ler** (com `get`, servidor): `contacts/me`, `contactRequests/me`, `sentRequests/me`, `conversations/me`; para cada grupo `g` (chave sem `_`) em `conversations/me`: `chatMembers/g` (ativo: a lista) ou `chatMembers/g/me` (quem saiu: por id).
3. Parar o "digitando" e a presença: W26b ou só `onDisconnect().cancel()` de `presence/me` e de `typing/c/me` (V5: depois do marcador eles não gravariam, mas não dependemos disso).
4. Gravar o **W30** (um `update(ref(db), …)`), guardando a promessa.
5. **Só quando a promessa resolver:** `deleteUser()` no Auth; depois limpeza local (S-DEL-6, BR-DLV-005) e Login com "Sua conta foi excluída.".

**W30 — Excluir conta** (FR-DEL-001, BR-DEL-002, BR-GRP-007, S-DEL-5)
```
// listas próprias (nó inteiro; a regra exige o marcador nesta operação)
users/me = null ; publicProfiles/me = null ; userEmails/key(auth.email) = null
contacts/me = null ; contactRequests/me = null ; sentRequests/me = null ; blocks/me = null
conversations/me = null ; hiddenMessages/me = null ; presence/me = null ; privacySettings/me = null
// minhas entradas nas listas dos outros
contacts/{c}/me = null                       // cada c em contacts/me
sentRequests/{r}/me = null                   // cada r em contactRequests/me (pedido recebido de r)
contactRequests/{t}/me = null                // cada t em sentRequests/me (pedido enviado a t)
// anonimização (cada conversa 1:1 c = chatIdFor(me, x) em conversations/me; vale também se x já foi excluído)
conversations/{x}/{c}/name  = null
conversations/{x}/{c}/email = null
// comportamento (cada chat c em conversations/me, 1:1 e grupo)
chatReads/{c}/me = null
typing/{c}/me = null                         // N-DEL-1: o onDisconnect não basta (este aparelho continua conectado; outro aparelho pode estar digitando)
// grupos
chatMembers/g/me/leftAt = TS ; chatMembers/g/me/name = null      // cada grupo em que estou ativo; sem mensagem de sistema (BR-GRP-007)
chatMembers/g/me/name = null                                     // cada grupo de que já saí
chatMembers/g/y/role = 'admin'               // só se sou admin ativo e não há outro admin ativo: y = membro ativo ≠ eu com menor joinedAt (empate: menor uid); grupo sem outro ativo: nada (S-DEL-5)
// marcador
deletedUsers/me = { deletedAt: TS }
```
- Nada em `messages`, `attachments`, `chats`, nem nos resumos de grupo dos outros (mensagens e imagens ficam, Q8, BR-ATT-004).
- Tamanho: ~2 + 5 caminhos por contato com conversa + 3–4 por grupo. **500 contatos = 2.531 caminhos (~250 KB), aceito em ~0,6 s no emulador**; o limite do SDK é 16 MB por escrita.
- **Negado** (`permission_denied`): nada foi apagado (atômico). Causas esperadas: corrida no grupo (o `y` escolhido saiu ou foi removido no mesmo instante, ou eu deixei de ser admin). Reler o passo 2 e repetir **uma vez**; se negar de novo, "Não foi possível excluir sua conta. Tente novamente.".

**Resultado incerto (BR-DEL-013).** O SDK JS não tem persistência: a gravação pendente vive só na memória do processo e é reenviada quando a conexão volta.
- 10 s sem a promessa do W30 resolver → tela "Não foi possível confirmar a exclusão da sua conta. …".
- **Mesmo processo:** decidir **só pela promessa** (resolve → passo 5; rejeita → tela de confirmação com "Não foi possível excluir sua conta. Tente novamente."). **Não** usar `get(deletedUsers/me)` enquanto a promessa estiver pendente: o cache local já mostra o marcador (escrita otimista) e o app chamaria `deleteUser()` com os dados ainda no banco, deixando dados sem dono que ninguém consegue limpar.
- **App aberto de novo** (processo novo; a gravação pendente foi perdida ou já chegou): esperar `.info/connected === true` e `get(deletedUsers/me)`: marcador + login ativo → "Concluir exclusão" (BR-DEL-005); sem marcador → confirmação com a mensagem de erro.

**Concluir exclusão (BR-DEL-005):** reautenticar + `deleteUser()`. Nada é gravado no banco (o W30 já está completo; regravar o marcador é negado).

**Ao entrar (todo login e toda abertura com sessão):** `get(deletedUsers/me)` **antes** de qualquer outra leitura ou do W1b. Com marcador: só a tela "A exclusão da sua conta não foi concluída." (as outras leituras seriam negadas pela BR-DEL-011).

**Outro aparelho (BR-DEL-012):** listener `onValue(deletedUsers/me)` aberto logo depois do login e mantido na sessão (~40 B). Quando o valor aparece: fechar listeners, limpeza local (S-DEL-6), `signOut()`, Login com "Sua conta foi excluída.". Reforço: qualquer listener cancelado com `permission_denied` → `get(deletedUsers/me)`; com marcador, o mesmo fluxo. Não mostrar erro desses cancelamentos (V10: todos os listeners do uid marcado caem juntos). O aparelho que está excluindo ignora o evento (já está no fluxo).

**Novo cadastro com o mesmo e-mail (FR-DEL-004, BR-DEL-009):** o W30 libera `userEmails/key`; depois do `deleteUser()` o Auth libera o e-mail. O novo cadastro gera outro uid e grava W1 normalmente; nada aponta para o uid antigo. Enquanto o login antigo existir (passo 5 falhou), o Auth recusa o cadastro com o mesmo e-mail ("E-mail já em uso"), até "Concluir exclusão".

### STEP-DEL-03 — W31: Baixar meus dados (só leituras, FR-DEL-003, BR-DEL-014)

Tudo com `get` (nada de listener), na ordem, com `.info/connected` conferido antes:
```
users/me ; publicProfiles/me (photo)                          // perfil: nome, e-mail, foto compacta
contacts/me ; blocks/me ; contactRequests/me ; sentRequests/me
conversations/me                                              // lista de chats, clearedAt, leftAt via chatMembers
hiddenMessages/me                                             // uma vez, inteiro; filtrar no aparelho
por chat 1:1 c: messages/c orderByChild('createdAt') [startAt(clearedAt + 1)] limitToLast(100), depois endAt(cursorCreatedAt, cursorKey) limitToLast(100), descartando a repetida, até vir menos de 100
por grupo ativo g: chats/g ; chatMembers/g ; messages/g startAt(max(joinedAt, clearedAt + 1)) limitToLast(100) + mesma paginação
por grupo de que saí g: chats/g ; chatMembers/g/me ; messages/g startAt(início) endAt(leftAt) limitToLast(100)   // uma página só (Q-DEL-6 = A)
nomes (Q-DM-15 = A: o arquivo traz só o nome exibido, "Você" ou "Usuário excluído"; nenhum uid): publicProfiles/x (contatos), conversations/me/c/name (1:1 não contato), chatMembers/g/x/name (grupo; quem saiu: por id), isDeleted(x) → "Usuário excluído"
```
- Filtros no aparelho: sem as de `hiddenMessages/me/c`; `deletedAt` → "Mensagem apagada" (sem conteúdo); imagem → `image.thumbnail` (data URL base64, ≤ 6.000 caracteres ≈ 4,4 KB) + legenda; nunca `attachments`.
- Página máxima 100 (a regra nega mais). Não reler o que já foi lido na mesma geração; botão desabilitado durante a geração.
- Erro de qualquer leitura → "Não foi possível gerar o arquivo. Tente novamente." (nada é gravado; o arquivo parcial é descartado).

## Área social (fase 5, DM-15)

> Desenho de 2026-12-28 (regras em [rules-design](rules-design.md) §29–§39; testes em [rules-tests](rules-tests.md) §13). Toda ação social exige conexão no toque (S-SOC-13): conferir `.info/connected === true` antes; senão "Sem conexão com a internet." e nada é gravado. 15 s sem a promessa resolver → "Não foi possível {ação}. Tente de novo." e o texto fica no campo (§9 dos requisitos). `name(me)` = `users/me/name` (= `publicProfiles/me/name`). `INC(n)` = `increment(n)`.

**Visibilidade no app (BR-SOC-012, D-SOC-7).** Em qualquer lista social (recados, depoimentos, curtidas, comentários, Novidades, visitantes), o app **esconde** itens cujo autor está em `blocks/me` (já carregado, A10) e os de quem tem `deletedUsers` (A27). Autor que não é meu contato: nome da cópia (`authorName`) e avatar de iniciais, sem abrir perfil (8A); autor contato: `publicProfiles` (nome atual e foto).

### STEP-SOC-01 — Perfil rico

**W32 — Salvar perfil rico** (FR-SOC-001, BR-SOC-002)
```
socialProfiles/me = { aboutMe?, mood?, interests?, updatedAt: TS }     // nó inteiro (set); campo vazio após trim = ausente
```
**Leitura (A31):** listener `socialProfiles/{x}` com o perfil aberto (o meu: Conta → Perfil). `permission_denied` com a tela aberta = perda de acesso (remoção, bloqueio ou exclusão, FR-SOC-002): o app confere `contacts/me/x`, `blocks/me/x` e `isDeleted(x)` para mostrar o estado certo (como no CON).

### STEP-SOC-02 — Recados

**W33 — Escrever recado** (FR-SOC-003; `id = push(ref(db, 'scraps/' + o)).key`)
```
scraps/o/id            = { authorUid: me, authorName: name(me), text, createdAt: TS }
socialOut/me/scraps/id = { ownerUid: o }
socialRate/me/scrap    = { at: TS, id }
```
Negado: se o último recado meu (memória da sessão ou `get(socialRate/me/scrap)`) tem menos de 10 s pelo relógio do servidor (`.info/serverTimeOffset`) → "Aguarde alguns segundos para enviar outro recado."; senão → "Não foi possível enviar o recado." (bloqueio ou remoção no meio).

**W34 — Apagar recado** (FR-SOC-004)
```
// dono do perfil (qualquer recado)            // autor (o próprio, em qualquer perfil)
scraps/me/id = null                            scraps/o/id = null ; socialOut/me/scraps/id = null
```
Recado já apagado pelo outro (corrida): passa sem efeito (D-SOC-10).

**Leituras (A32):** `scraps/{o}` `orderByChild('createdAt')` `limitToLast(20)`; "Ver mais": `endAt(cursorCreatedAt, cursorKey)` `limitToLast(21)`, descartando a repetida. Aviso ao dono (A40): `scraps/me` `orderByChild('createdAt')` `limitToLast(1)` aberto na sessão; `child_added` depois da carga inicial e com `authorUid` não bloqueado → faixa (BR-PSH-006/007/009).

### STEP-SOC-03 — Depoimentos

**W35 — Escrever ou editar depoimento** (FR-SOC-005; antes: `get` de `testimonialsPending/o/me` e `testimonialsApproved/o/me`)
```
testimonialsPending/o/me      = { authorName: name(me), text, createdAt: <ver abaixo>, updatedAt: TS }
socialOut/me/testimonials/o   = true
testimonialsApproved/o/me     = null                                   // só ao editar um aprovado (volta a pendente, 11A)
// + wasApproved: true no pendente quando havia aprovado, ou quando o pendente lido já tinha wasApproved (marca "Editado")
```
`createdAt`: novo = `TS`; pendente existente = o número lido; aprovado existente = o `createdAt` do aprovado.

**W36 — Aprovar** (FR-SOC-006; com o pendente `t` que está na tela)
```
testimonialsApproved/me/a = { authorName: t.authorName, text: t.text, createdAt: t.createdAt, updatedAt: t.updatedAt, approvedAt: TS }
testimonialsPending/me/a  = null
```
Negado → `get(testimonialsPending/me/a)`: não existe → "Este depoimento não existe mais."; mudou → "Este depoimento foi alterado. Confira de novo." e a tela mostra o novo texto.

**W37 — Apagar depoimento**
```
// dono                                                     // autor
testimonialsPending/me/a = null                              testimonialsPending/o/me = null ; testimonialsApproved/o/me = null
testimonialsApproved/me/a = null                             socialOut/me/testimonials/o = null
```
**Leituras (A33):** dono: listener `testimonialsPending/me` (lista inteira; número da aba = filhos não bloqueados, S-SOC-9; `child_added`/`child_changed` depois da carga → faixa, BR-SOC-013, A40). Contatos: `testimonialsApproved/{o}` inteiro, ordenado por `approvedAt` desc no app. Autor: os dois por id para "Escrever" × "Editar meu depoimento".

### STEP-SOC-04 — Postagens, Novidades e aba nova

**W38 — Publicar** (FR-SOC-007, BR-SOC-005/006; `p = push(ref(db, 'posts/' + me)).key`; antes: `contacts/me` (A8) sem os que têm `deletedUsers`, e `photoCounts/me` (listener próprio, para a mensagem de 50 fotos))
```
posts/me/p            = { text?, photo?: { width, height }, createdAt: TS, likeCount: 0, commentCount: 0 }
socialRate/me/post    = { at: TS, id: p }
// só com foto (compressão como no ATT: completa ≤ 1024 px / 200.000 caracteres; prévia ≤ 480 px / 54.639 caracteres)
postPhotos/me/p       = 'data:image/jpeg;base64,…'
postPreviews/me/p     = { image: 'data:image/jpeg;base64,…', createdAt: TS }
photoCounts/me/count = INC(1) ; photoCounts/me/lastPostId = p ; photoCounts/me/updatedAt = TS
// Novidades (fan-out, D-SOC-1)
feed/me/p             = { authorUid: me, createdAt: TS }
feed/{c}/p            = { authorUid: me, createdAt: TS }               // cada contato c
```
- Tamanho: com 500 contatos ≈ 505 caminhos e ~40 KB de entradas + até ~255 KB de imagens. Limite do SDK 16 MB.
- Negado: menos de 30 s desde a última → "Aguarde alguns segundos para publicar de novo."; senão reler `contacts/me` e repetir **uma vez** (um contato removido ou bloqueio no meio derruba o fan-out inteiro); de novo negado → "Não foi possível publicar. Tente de novo." (texto e foto continuam na tela).

**W39 — Apagar postagem** (FR-SOC-009; só o autor)
```
posts/me/p = null
likes/me/p = null                                                      // a partir do SOC-05 (antes o caminho não tem regra: gravar null nega, V8)
comments/me/p = null                                                   // a partir do SOC-06
postPhotos/me/p = null ; postPreviews/me/p = null                      // só se tinha foto
photoCounts/me/count = INC(-1) ; photoCounts/me/lastPostId = p ; photoCounts/me/updatedAt = TS   // só se tinha foto
feed/me/p = null ; feed/{c}/p = null                                   // contatos atuais; ex-contatos limpam sozinhos (W49)
```
As entradas `socialOut` de quem curtiu ou comentou ficam soltas (inofensivas; cada um apaga a sua quando encontra).

**W49 — Limpeza das Novidades** (BR-SOC-006, BR-SOC-014): ao montar uma página, `get(posts/{a}/{p})` para cada entrada; `null` ou `permission_denied` → esconder e `feed/me/p = null` (sem conexão: só esconder). Também para autor bloqueado ou com marcador.

**Leituras:**
- **A34 Novidades:** `feed/me` `orderByChild('createdAt')` `limitToLast(20)` (+ `endAt(cursor, key)` `limitToLast(21)`); depois `get(posts/{a}/{p})` das 20 (texto, contadores, `photo.width/height` para reservar o espaço) e, para as com foto, `get(postPreviews/{a}/{p})` **sob demanda ao aparecer na tela**, guardada no cache do aparelho por `postId` (a prévia nunca muda, S-SOC-3). "Novas postagens": listener `feed/me` `orderByChild('createdAt')` `startAt(<horário do servidor da carga>)`; as novas só entram ao tocar no aviso.
- **A35 Postagens do perfil:** `posts/{x}` `orderByChild('createdAt')` `limitToLast(20)`, mesma paginação; prévias como em A34.
- **A36 Foto completa:** `get(postPhotos/{a}/{p})` ao tocar, cache por `postId` (como BR-ATT-010).
- **A37 Número de fotos:** listener `photoCounts/me` (só o dono; ausente = 0).
- Listener só na postagem aberta (`posts/{a}/{p}`) para contadores ao vivo; nas listas, valores da página (sem listener por item).

### STEP-SOC-05 — Curtidas

**W40 — Curtir / W41 — Descurtir** (FR-SOC-010)
```
// curtir                                                          // descurtir
likes/a/p/me = { authorName: name(me), createdAt: TS }              likes/a/p/me = null
posts/a/p/likeCount = INC(1)                                        posts/a/p/likeCount = INC(-1)
socialOut/me/likes/p = { postAuthorUid: a }                         socialOut/me/likes/p = null
```
- Toques rápidos: o botão muda na hora; o app mantém **uma** gravação em andamento e, quando ela termina, grava de novo só se o estado desejado (último toque) for diferente do confirmado. Negado → reler `likes/a/p/me` e `posts/a/p`; postagem apagada → "Este conteúdo não existe mais." e só `socialOut/me/likes/p = null` (se houver).
- **W39 (apagar postagem) ganha `likes/me/p = null` neste passo** (no SOC-04 não grava; a regra de `posts` já exige o nó ausente). Curtidas e comentários de uma postagem do SOC-04 apagada antes do SOC-05 não existem, nada a migrar.
- **A38:** "eu curti?" = `get(likes/a/p/me)` por postagem da página (~60 B), ou o `socialOut/me/likes` inteiro uma vez por sessão (mais barato com muitas postagens; escolha do MOB). **Escolha do MOB (2026-12-29):** listener em `socialOut/me/likes` por tela (Novidades, perfil, postagem aberta). Telas abertas ao mesmo tempo dividem uma escuta no SDK; ao fechar a última, a próxima baixa a lista de novo (~60 B por curtida; 5.000 curtidas ≈ 300 KB). Se a cota pesar, manter uma escuta por sessão. Negado e, ao reler, o estado já é o pedido (outro aparelho) = sucesso. Contadores nas listas: valor da página, sem listener. Lista de quem curtiu: `get(likes/a/p)` ao tocar no número (esconde bloqueados, S-SOC-8).

### STEP-SOC-06 — Comentários

**W42 — Comentar** (FR-SOC-011; `id = push(ref(db, 'comments/' + a + '/' + p)).key`)
```
comments/a/p/id          = { authorUid: me, authorName: name(me), text, createdAt: TS }
posts/a/p/commentCount   = INC(1)
posts/a/p/lastCommentId  = id
posts/a/p/lastCommentAt  = TS
socialRate/me/comment    = { at: TS, id }
socialOut/me/comments/id = { postAuthorUid: a, postId: p }
```
**W39 (apagar postagem) ganha `comments/me/p = null` neste passo** (a regra de `posts` já exige o nó ausente).

Negado: < 5 s → "Aguarde alguns segundos para comentar de novo."; `get(posts/a/p)` nulo → "Esta postagem não existe mais."; senão erro genérico.

**W43 — Apagar comentário** (FR-SOC-012; autor do comentário ou dono da postagem)
```
comments/a/p/id = null
posts/a/p/commentCount = INC(-1)
posts/a/p/lastRemovedCommentId = id
socialOut/me/comments/id = null           // só se eu sou o autor
```
Corrida dono × autor (§9): o segundo é negado → `get(comments/a/p/id)` nulo → sucesso silencioso (o autor apaga só a sua entrada de `socialOut`, aceita porque o comentário não existe).

**Leituras (A39; aviso A40):** `comments/a/p` `orderByChild('createdAt')` `limitToFirst(30)`; "Ver mais comentários": `startAt(cursorCreatedAt, cursorKey)` `limitToFirst(31)`, descartando a repetida. Aviso ao dono: listener `posts/me` `orderByChild('lastCommentAt')` `limitToLast(1)`; quando `lastCommentId` muda depois da carga, `get(comments/me/{p}/{lastCommentId})` e faixa se o autor não é bloqueado e não sou eu.
- **Escolha do MOB (2026-12-29):** comentários novos com a postagem aberta por um listener `startAt(<último carregado>)` `limitToFirst(50)` (a regra aceita até 50). Enquanto há páginas antigas não carregadas, mais de 50 novos de uma vez só aparecem ao paginar; aceito (raro, ≤ contatos do autor).
- **Compatibilidade com builds anteriores ao SOC-06:** o W39 antigo de uma postagem **com comentários** é negado (a regra de `posts` exige `comments/a/p` ausente desde o SOC-04), não deixa órfãos; o W30 antigo de quem tem comentários (escritos ou recebidos) é negado pelo marcador. Sem usuários reais fora do teste, aceito; com usuários, exigir versão mínima do app antes de publicar as regras.

### STEP-SOC-07 — Fotos

Sem gravação. **A41:** `postPreviews/{x}` `orderByChild('createdAt')` `limitToLast(12)` (+ `endAt` `limitToLast(13)`), cache por `postId`; tela cheia A36; atalho `get(posts/{x}/{p})`.

### STEP-SOC-08 — Visitantes

**W44 — Registrar visita** (FR-SOC-014; ao abrir o perfil social de um contato, só se `visitSettings/me/shareVisits === true`)
```
// antes: get(visits/o/me); grava só se não existe ou visitedAt <= agoraDoServidor - 3.600.000
visits/o/me               = { visitedAt: TS }
socialOut/me/visits/o     = true
```
Negado (o dono não compartilha, ou corrida na hora) → ignorar em silêncio, sem mensagem.

**W45 — Ligar** (depois da confirmação com o texto da FR-SOC-014): `visitSettings/me = { shareVisits: true, updatedAt: TS }`.

**W46 — Desligar** ("Visitas apagadas."; antes: `get(socialOut/me/visits)`)
```
visitSettings/me = { shareVisits: false, updatedAt: TS }
visits/me = null
visits/{o}/me = null ; socialOut/me/visits/{o} = null                 // cada o
```
Negado (uma visita nova chegou entre a leitura e a gravação) → reler e repetir uma vez.

**W47 — Limpeza (30 dias, BR-SOC-010).** Sem TTL no RTDB:
- Dono, **a cada abertura do app** (se compartilha) e ao abrir a lista: `visits/me` `orderByChild('visitedAt')` `endAt(agora − 30 dias)` → cada uma `= null`; também as de não contatos, bloqueados e marcados.
- Visitante, uma vez por dia: para cada `o` em `socialOut/me/visits`, `get(visits/o/me)`; mais de 30 dias → `visits/o/me = null` + `socialOut/me/visits/o = null`; inexistente → só a entrada.

**A42 Visitantes:** `visits/me` `orderByChild('visitedAt')` `limitToLast(20)`, filtrando no app as de mais de 30 dias (e apagando, W47).

### STEP-SOC-09 — Denúncia

**W48 — Denunciar** (FR-SOC-015; `rid = push(ref(db, 'reports/' + a)).key`; `k = tipo + '_' + ownerUid + '_' + contentId`; revisão 2026-12-30: com o dono, dois depoimentos do mesmo autor em perfis diferentes não colidem)
```
// W9 inteiro (bloquear a, 7 linhas), se blocks/me/a ainda não existe
reports/a/rid       = { contentType, reason, createdAt: TS }                                   // o que fica (Q-SOC-1 = C)
reportCopies/a/rid  = { reporterUid: me, contentId, ownerUid, postId?, text?, preview? }       // o que a exclusão de conta apaga; text/preview = cópia exata do atual
socialOut/me/reports/k = { authorUid: a, reportId: rid }
```
Q-SOC-1 = C (2026-12-29): a denúncia é gravada em duas metades com a mesma chave (rules-design §38.2); nenhuma é lida pelo app nem apagada fora do W30.
`contentId`: recado = id do recado; depoimento = uid do autor; postagem = `postId`; comentário = id do comentário (+ `postId`). `ownerUid`: dono do perfil (recado, depoimento) ou da postagem (postagem, comentário). **Já denunciado** (`socialOut/me/reports/k` existe; Q-SOC-11 = A, 2026-12-30): nenhuma segunda denúncia nem cópia. Autor desbloqueado depois → só o W9 (bloquear de novo), mensagem "Você já denunciou este conteúdo. {nome} foi bloqueado."; autor ainda bloqueado → nada é gravado, mensagem "Você já denunciou este conteúdo.". O app decide pela leitura de `socialOut/me/reports/k` e `blocks/me/a`; uma negação do W48 completo com a entrada existente leva ao mesmo caminho. Sem mudança de regra (o W9 sozinho já é permitido). Demais mensagens na FR-SOC-015.

### Exclusão de conta — parte social do W30 (BR-SOC-014, FR-SOC-017)

Cada passo SOC acrescenta as suas linhas ao W30 e ao `.validate` do marcador (rules-design §39.1), no mesmo PR.

**Antes (passo 2 do fluxo do W30, leituras com `get`):** `socialOut/me` inteiro; para cada curtida `p` em `socialOut/me/likes` com `a ≠ me`: `get(likes/a/p/me)`; para cada comentário `id` com `a ≠ me`: `get(comments/a/p/id)` (o autor lê o próprio por id; comentário existente ⇒ postagem existe).

```
// listas próprias (nó inteiro; a regra exige o marcador)
socialProfiles/me = null                                                                 // SOC-01
scraps/me = null ; socialRate/me = null                                                  // SOC-02
testimonialsPending/me = null ; testimonialsApproved/me = null                           // SOC-03
posts/me = null ; postPhotos/me = null ; postPreviews/me = null ; photoCounts/me = null ; feed/me = null   // SOC-04
likes/me = null                                                                          // SOC-05
comments/me = null                                                                       // SOC-06
visitSettings/me = null ; visits/me = null                                               // SOC-08
// o que eu escrevi nos outros (cada entrada de socialOut/me; o nó some quando a última sai)
scraps/{o}/{id} = null ; socialOut/me/scraps/{id} = null                                 // SOC-02
testimonialsPending/{o}/me = null ; testimonialsApproved/{o}/me = null ; socialOut/me/testimonials/{o} = null   // SOC-03
likes/{a}/{p}/me = null ; posts/{a}/{p}/likeCount = INC(-1) ; socialOut/me/likes/{p} = null                    // SOC-05; contador só se o get achou a curtida
comments/{a}/{p}/{id} = null ; posts/{a}/{p}/commentCount = INC(-k) ; socialOut/me/comments/{id} = null       // SOC-06; k = meus comentários existentes em (a,p)
visits/{o}/me = null ; socialOut/me/visits/{o} = null                                    // SOC-08
reportCopies/me = null                                                                   // SOC-09, como denunciado (nó inteiro, sem ler)
reportCopies/{a}/{id} = null ; socialOut/me/reports/{k} = null                           // SOC-09, como denunciante; reports/{a}/{id} fica (tipo, motivo, data)
```
- **Itens nas minhas próprias postagens** (`a === me`: curtida ou comentário meu na minha postagem): **não** incluir `likes/me/p/me`, `comments/me/p/id` nem `posts/me/p/*` (o `update()` do SDK recusa um caminho dentro de outro da mesma operação, `likes/me = null`); só a entrada `socialOut/me/…` `= null` (aceita: o conteúdo não existe no estado novo).
- **Não incluídos** (BR-SOC-014): `feed/{c}/{p}` das minhas postagens nos contatos (escondidos pela postagem inexistente e limpos pelo W49) e as entradas `socialOut/{x}` de quem curtiu, comentou ou escreveu no meu perfil (soltas, inofensivas).
- **Tamanho:** listas próprias ~15 caminhos + 2 por item escrito nos outros + 1 contador por postagem alheia. Exemplo pesado (2.000 recados, 3.000 comentários em 1.500 postagens, 5.000 curtidas, 100 depoimentos, 200 visitas escritos): ~27 mil caminhos, ~2,7 MB, mais os 2.531 do W30 atual com 500 contatos. Abaixo dos 16 MB do SDK; tempo não medido (V14).
- **Negado:** corrida (curtida ou comentário apagado, postagem apagada entre as leituras e a gravação) → reler e repetir **uma vez**, como no W30 atual.

### Exportação — parte social do W31 (BR-SOC-015, FR-SOC-017)

Tudo com `get`, depois das leituras atuais do W31:
```
socialProfiles/me
posts/me  orderByChild('createdAt') limitToLast(50) + endAt(cursor, key) até vir menos de 50     // texto, data, likeCount, commentCount
postPreviews/me/{p}  por id, só as com foto                                                     // "mesmo tratamento das imagens do chat": a prévia, nunca postPhotos
scraps/me  mesma paginação ; testimonialsPending/me ; testimonialsApproved/me                    // recebidos
socialOut/me  → por id: scraps/{o}/{id}, comments/{a}/{p}/{id}, testimonialsPending/{o}/me, testimonialsApproved/{o}/me, visits/{o}/me   // escritos e visitas feitas (inexistente = pular)
visitSettings/me
```
- Nomes (Q-DM-15 = A, sem uid): autor dos recebidos = `publicProfiles` se contato, senão `authorName`; marcador → "Usuário excluído". Dono do perfil ou da postagem onde escrevi = `publicProfiles` se contato, senão o nome do resumo 1:1 (`conversations/me/c/name`), senão o texto genérico do UI (ver BA-SOC-3 no README §12).
- Curtidas, visitas recebidas e denúncias não entram (não estão na FR-SOC-017).

## Fase 6 (DM-16): silenciar, fixar e menções

> Desenho de 2026-12-31 (regras em [rules-design](rules-design.md) §40–§45; testes em [rules-tests](rules-tests.md) §14). Todas as gravações são campos isolados do resumo; nenhuma regrava o nó `conversations/u/c` inteiro. Nenhuma leitura nova: tudo vem do listener de `conversations/me` (A11) e da página do chat (A12).

### STEP-MUT-01 — Silenciar conversa

**W50 — Silenciar / reativar avisos** (FR-MUT-001, BR-MUT-002)
```
silenciar:  set(ref 'conversations/me/c/mutedAt', TS)
reativar:   remove(ref 'conversations/me/c/mutedAt')
```
- Só com o resumo carregado (sem ele a regra nega; "Silenciar" não aparece no "Mais opções" do chat, como S-MSG-10). Conferir `.info/connected` antes (S-MSG-3); sem conexão: "Sem conexão com a internet." e nada muda; negado/falha: textos do §9 de mute.
- Vale em 1:1 e grupo, arquivada, somente leitura, bloqueio e grupo de que saí.
- **W11–W25, W18, W19 sem mudança:** não tocam `mutedAt` (silêncio sobrevive a arquivar, desarquivar, apagar conversa, sair, ser readmitido; BR-MUT-005). **W30:** `conversations/me = null` já apaga (BR-MUT-008). **W31:** não exporta `mutedAt`.
- **Leituras (sem custo):** silenciada ⇔ `mutedAt` existe. Faixa (BR-MUT-003): nenhuma de resumo com `mutedAt` (nem de sistema, Q-MUT-4 = A), até o STEP-MEN-02. Ícone de conversas (BR-MUT-004): conta resumos **sem** `archivedAt` e **sem** `mutedAt` com `unreadCount > 0`. Linha "Arquivadas": igual a hoje (arquivada e silenciada conta). Contador da linha: o mesmo `unreadCount`, em cor neutra.
- **Zod (MOB):** `ConversationSchema.mutedAt = z.number().optional().catch(undefined)` (valor inválido não descarta o resumo).
- Custo: 1 gravação de ~20 B por ação.

### STEP-PIN-01 — Fixar conversas

**W51 — Fixar / desafixar** (FR-PIN-001, BR-PIN-002)
```
fixar:      set(ref 'conversations/me/c/pinnedAt', TS)     // só se a conversa não tem archivedAt e há < 3 fixadas visíveis
desafixar:  remove(ref 'conversations/me/c/pinnedAt')
```
- Antes de fixar: lista carregada; contar as fixadas visíveis (abaixo). Com 3: "Você pode fixar até 3 conversas." e não gravar (a regra não conta, D-P6-3). Sem "Fixar" em "Arquivadas" (a regra também nega `pinnedAt` novo com `archivedAt`).
- **W18 (arquivar) passa a ser um `update`:** `{ 'conversations/me/c/archivedAt': TS, 'conversations/me/c/pinnedAt': null }` (sempre o `null`, mesmo se não estava fixada). **Desarquivar/"Desfazer" também é um `update`:** `{ archivedAt: null, pinnedAt: null }`, para não refixar uma conversa arquivada por uma versão antiga do app, que mantém o `pinnedAt` (D-P6-2; BR-PIN-006, Q-PIN-2 = A). Revisão de 2026-12-31.
- W19: `pinnedAt` fica numa conversa não arquivada (Q-PIN-4 = A); se o resumo tinha `archivedAt` (o W19 desarquiva), o mesmo update leva `pinnedAt = null` (pelo mesmo motivo do desarquivar). W30 apaga com o nó. W31 não exporta.
- **Leituras (sem custo):** `fixada(c) = pinnedAt existe && !archivedAt` (BR-PIN-002). Fixadas visíveis = as 3 de `pinnedAt` mais alto entre as fixadas (BR-PIN-003; as demais com `pinnedAt` são tratadas como não fixadas na ordem e no menu). Ordem (BR-PIN-004): linha "Arquivadas" → fixadas visíveis por `pinnedAt` desc → demais por `updatedAt` desc. Busca: ordem de hoje, só com a marca (BR-PIN-005).
- **Zod (MOB):** `ConversationSchema.pinnedAt = z.number().optional().catch(undefined)`.

### STEP-MEN-01 — Mencionar

**W12 com menções** (FR-MEN-001, BR-MEN-003/004). O mapa do W12 com, na mensagem:
```
messages/g/m = { senderUid: me, type: 'text', text, mentions: { [uid]: nomeEscrito, … }, createdAt: TS }   // mentions só se ≥ 1
```
- `nomeEscrito` = o nome que o campo mostrou ao escolher (o de `chatMembers/g/{uid}/name`, = `publicProfiles` para contatos; BR-PRF-006), 1–60, e o texto final contém `'@' + nomeEscrito` (senão a menção se desfez: tirar do mapa, BR-MEN-003). Uma chave por pessoa (BR-MEN-004).
- Candidatos (BR-MEN-002): membros **ativos** do listener de `chatMembers/g`, menos eu e menos os uids de `blocks/me` (a regra nega os dois). "Quem me bloqueou" o app não sabe e pode aparecer (D-P6-6, **Q-DM-20 = A**); o app de quem me bloqueou ignora a menção.
- **Validar antes de gravar** com `MentionsSchema` (abaixo). Nunca em 1:1 nem em imagem (W13; a regra nega).
- **Corrida/reenvio:** negado porque um mencionado saiu ou foi removido → reler `chatMembers/g` (como no W12) e reenviar **uma vez** com o mesmo `m`, sem as menções de quem não está mais ativo (texto igual). Fila sem conexão: o mapa vai junto (mesmo `m`).
- STEP-MEN-01 não grava marca: a faixa continua a comum.

**W14 de grupo com menções** (FR-MEN-004, BR-MEN-008). Acrescentar ao mapa do W14:
```
messages/g/m/mentions = { …recalculado pelo texto final… } | null
```
- Sempre regravar o mapa inteiro numa edição de grupo (a regra confere cada menção contra o texto novo; V17: sem regravar, o mapa antigo ficaria). Menção a quem saiu desde o envio: tirar do mapa (a regra nega). Sem marca nem faixa (Q-MEN-5 = A; a regra nega a marca).
- **W15 sem mudança:** grava o nó inteiro e remove `mentions` (também em app antigo).

**Leituras (sem custo):** destaque = cada ocorrência de `'@' + nome` no texto para cada `nome` do mapa; "a você" quando a chave é o meu uid (BR-MEN-005). Prévia, busca e exportação usam só o texto (BR-MEN-011: W31 **sem** `mentions`).

**Zod (MOB):**
```ts
const MentionsSchema = z.record(Uid, z.string().min(1).max(60)).refine(m => Object.keys(m).length >= 1 && Object.keys(m).length <= 19);
MessageSchema.mentions = z.record(z.string(), z.string()).optional().catch(undefined);   // leitura tolerante
```

### STEP-MEN-02 — Aviso de menção e marca "@"

**W12 com marca** (FR-MEN-003, BR-MEN-006/007). Para cada `u` em `mentions` (já ativo e no mapa do W12), acrescentar:
```
conversations/u/g/lastMentionAt = TS
conversations/u/g/lastMentionBy = me
```
- Nunca no meu resumo, nunca para quem não está em `mentions`, nunca no W14 (a regra nega). Um por pessoa mesmo com o nome duas vezes.

**W17 e W19 com limpeza da marca:**
```
conversations/me/c/lastMentionAt = null
conversations/me/c/lastMentionBy = null
```
- No W17, também na variante só com `unreadCount = 0` (chat somente leitura). Remover campo inexistente não custa nada. Abrir o grupo tira a marca em ≤ 1 s (BR-MEN-007).

**Faixa e marca no app (sem leitura nova):**
- Evento do resumo com `updatedAt` novo e `lastSenderUid !== me`: `mencaoAMim = lastMentionAt === updatedAt && lastMentionBy === lastSenderUid`.
- Sem faixa se `archivedAt` (Q-MEN-3 = A), se o autor está em `blocks/me`, ou nas regras de hoje (chat aberto, BR-PSH-006/007/009). Com `mutedAt`: faixa **só** se `mencaoAMim` (BR-MUT-006). Texto: "{grupo} · {autor} mencionou você: {texto}" quando `mencaoAMim`.
- Marca "@" na linha: `lastMentionAt` existe e `lastMentionBy` não está em `blocks/me`; também em "Arquivadas" e com silêncio; não muda o número do ícone.
- Apagar para todos não limpa a marca (S-MEN-1).
- **Zod (MOB):** `ConversationSchema.lastMentionAt = z.number().optional().catch(undefined)`, `lastMentionBy = z.string().optional().catch(undefined)`; marca só se os dois válidos.

### Exclusão e exportação (fase 6)

- **W30 sem mudança:** `conversations/me = null` leva `mutedAt`, `pinnedAt`, `lastMentionAt`, `lastMentionBy` (BR-MUT-008, BR-PIN-008, BR-MEN-011). As menções **a mim** e **minhas** ficam nas mensagens mantidas (Q8), com o texto; o `lastMentionBy` = meu uid nos resumos de outros fica até eles abrirem o grupo.
- **W31 sem mudança:** não exporta silêncio, fixar, marca nem o mapa `mentions` (só o texto).

## Fase 7 (DM-17): encontrar pessoas

> Desenho de 2026-12-31 (regras em [rules-design](rules-design.md) §46–§51; testes em [rules-tests](rules-tests.md) §15). `T(n)` = palavras do nome `n`:

```ts
// mesma base da BR-SRC-001 (src/lib/search.ts normalizeForSearch); uma função só, usada na gravação e na busca
function directoryTokens(name: string): string[] {
  const words = normalizeForSearch(name).trim()
    .replace(/[.#$\[\]\/~\u0000-\u001f\u007f]/g, '')   // proibidos em chave do RTDB e o separador
    .split(/\s+/).filter(Boolean);
  const five = words.length <= 5 ? words : [...words.slice(0, 4), words.slice(4).join(' ')];  // 6ª+ juntas à 5ª (BR-DSC-003)
  return [...new Set(five)];                                                                    // 1–5, sem repetidas
}
const prefixOf = (texto: string) => directoryTokens(texto).join(' ');   // o que foi digitado, normalizado do mesmo jeito
```
Nome só com caracteres removidos (lista vazia): não ligar a opção ("Não foi possível ligar a opção.", texto do UI). `me.name` = `users/me/name`.

### STEP-DSC-01 — Opção e diretório

**W52 — Ligar "Aparecer na busca e nas sugestões"** (FR-DSC-001). `ts = T(me.name)`:
```
discoverySettings/me/discoverable = true
discoverySettings/me/tokens       = ts                         // array → chaves "0".."4"
discoverySettings/me/updatedAt    = TS
discoverySettings/me/inviteSeenAt = TS                          // só se ligou pelo convite (e ainda não existe)
directory/{t}~me                  = { uid: me, name: me.name }  // para cada t em ts
```
**W53 — Desligar:** `discoverable = false`, `tokens = null`, `updatedAt = TS`, `directory/{t}~me = null` para cada `t` das vagas **lidas** de `discoverySettings/me` (não recalcular pelo nome).
**W53b — Convite "Agora não":** `discoverySettings/me = { discoverable: false, inviteSeenAt: TS, updatedAt: TS }` (nó inteiro, só se não existe). O convite aparece se `discoverySettings/me` não existe ou não tem `inviteSeenAt`.
- Conferir `.info/connected` antes; sem conexão, "Sem conexão com a internet." e nada muda. A chave reflete o servidor (sem mudança otimista, como BR-PRS-010).
- **Leitura:** listener em `discoverySettings/me` (só o dono; ausente = desligada) na tela de Privacidade e enquanto o app está aberto (o W2 precisa das vagas atuais).

**W2 ampliado — Editar nome com a opção ligada** (D-DSC-4). Além do W2 de hoje, com `velhas` = vagas lidas e `novas = T(n)`:
```
directory/{t}~me              = null                     // t em velhas que não está em novas
directory/{t}~me              = { uid: me, name: n }     // t em novas (inclusive as que já existiam: nome novo)
discoverySettings/me/tokens   = novas                    // só se mudou
discoverySettings/me/updatedAt = TS                      // só se tokens mudou
```
- Sem as vagas carregadas (listener ainda não respondeu), esperar; com a opção desligada, W2 igual a hoje. A regra nega o W2 que deixa uma entrada com o nome antigo (inclusive de app antigo: Q-DM-21 = A, aceito).

### STEP-DSC-02 — Busca e pedido pelo resultado

**Busca (A49, leitura):** só com `p = prefixOf(texto)` de 3 caracteres ou mais e texto sem "@":
```ts
get(query(ref(db, 'directory'), orderByKey(), startAt(p), endAt(p + '\uf8ff'), limitToFirst(20)))
```
- Uma consulta por tecla (debounce curto; descartar respostas antigas). Qualquer outra forma é negada (rules-design §48); sem "carregar mais" (BR-DSC-004). 20 resultados → "Mostrando os 20 primeiros…".
- Resultado: chave `{t}~{uid}` → uid = depois do último `~`; agrupar por uid (a mesma pessoa pode voltar por duas palavras); validar com `DirectoryEntrySchema = z.object({ uid: Uid, name: Name })` e `entry.uid === uid da chave`. Tirar eu, `blocks/me`, `deletedUsers` (A27). Ordem alfabética pelo `name` normalizado. Situação (BR-DSC-006) por `contacts/me`, `sentRequests/me`, `contactRequests/me` (já assinados).
- Texto com "@": W3 de hoje (e-mail).

**W3n — Enviar pedido pelo nome ou pela sugestão** (FR-DSC-003, BR-DSC-007). `x` = uid do resultado, `nx` = `name` do diretório:
```
contactRequests/x/me = { name: myName, email: auth.email, createdAt: TS }   // igual ao W3
sentRequests/me/x    = { name: nx, createdAt: TS }                          // sem email
```
- Mesmas leituras e mensagens do W3 (duplicado, cruzado, `blocks/me/x`, recusa neutra).
- **Limite de 50 (BR-DSC-010, só no app):** antes de **todo** W3/W3n, contar `sentRequests/me` (listener já aberto); com 50 ou mais, a mensagem do FR-DSC-003 e não gravar.
- **Enviados:** título = `publicProfiles/x/name` (legível pelo pedido) → `sentRequests.name` → `email` → "Usuário". `SentRequestSchema.email` passa a `z.string().optional()`; `name` continua opcional (a regra exige um dos dois).
- **Versões antigas do app:** o `SentRequestSchema` atual exige `email` e o `parseList` **descarta** o item: o pedido enviado pelo nome não aparece em "Enviados" do app antigo (não dá para cancelar por lá) e não conta nos avisos. O pedido continua válido e aparece normal para o destinatário (que vê o e-mail de quem pediu). Reenviar pelo e-mail no app antigo é negado como duplicado ("já enviado"). Aceito (§51; some ao atualizar o app). O aceite não é afetado.

### STEP-DSC-03 — Sugestões

**Leitura (A51):** candidatos = membros ativos dos meus grupos ativos (listeners/`get` de `chatMembers/g`, como na aba Conversas), menos eu, contatos, pedidos pendentes nos dois sentidos, `blocks/me`, `deletedUsers` e `dismissedSuggestions/me`. Para cada candidato (≤ 19 por grupo, cache na sessão): `get(directory/{T(nome)[0]}~{uid})` com `nome = chatMembers/g/{uid}/name`; existe e `name` igual → encontrável (S-DSC-4); negado ou ausente → não sugerir. Ordenar (BR-DSC-008) e mostrar até 10. Sem conexão: sem a seção.
**W54 — Dispensar** (BR-DSC-009): `set(ref 'dismissedSuggestions/me/x', { dismissedAt: TS })` (uma vez; a regra nega repetir). Listener em `dismissedSuggestions/me` com a tela aberta.
- Zod: `DismissedSuggestionSchema = z.object({ dismissedAt: z.number() })`; `DiscoverySettingsSchema = z.object({ discoverable: z.boolean(), inviteSeenAt: z.number().optional(), tokens: z.array(z.string()).optional().catch(undefined), updatedAt: z.number() })` (o RTDB devolve as vagas como array ou objeto: aceitar os dois).

### Exclusão e exportação (fase 7)

- **W30:** ler `discoverySettings/me` junto das outras listas; acrescentar `directory/{t}~me = null` para cada vaga, `discoverySettings/me = null` e `dismissedSuggestions/me = null`. O marcador exige os três (sem eles o W30 inteiro é negado).
- **W31:** acrescentar "Aparecer na busca e nas sugestões: ligado/desligado" (`discoverable`, ausente = desligado) e a lista de sugestões dispensadas pelo nome como o app mostra (`publicProfiles` se contato, senão `chatMembers/g/x/name` de um grupo em comum, senão "Usuário"; "Usuário excluído" com marcador), com a data; **sem uid** (Q-DM-15 = A). As palavras (`tokens`) e o diretório não entram (derivados do nome, que já está no arquivo).
