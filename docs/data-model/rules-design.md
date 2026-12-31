# Desenho das Security Rules (Realtime Database)

> Rascunho para o desenvolvimento. **Não é o `database.rules.json` final** e não foi executado no emulador. Cada trecho precisa dos testes de [`rules-tests.md`](rules-tests.md) antes do deploy.
> As macros `«NOME»` devem ser expandidas no texto (o RTDB não tem funções). Mantenha esta tabela de macros como comentário de referência ao expandir.

## 1. Macros

Constantes: 60 min = `3600000`, 15 min = `900000`. (As constantes de 30 e 7 dias do STEP-REQ-02 saíram: passo cancelado em 2026-12-28, §4.1.)

| Macro | Expressão | Uso |
|---|---|---|
| `«ALIVE»` | `!root.child('deletedUsers').child(auth.uid).exists()` | Toda criação/alteração (BR-DEL-003). Exclusões do próprio dono não exigem. |
| `«DIRECT»` | `$chatId.contains('_')` | 1:1 × grupo (D2). |
| `«IN_DIRECT(u)»` | `($chatId.beginsWith(u + '_') \|\| $chatId.endsWith('_' + u))` | `u` participa do chat 1:1. |
| `«PEER»` | `$chatId.replace(auth.uid + '_', '').replace('_' + auth.uid, '')` | O outro participante, visto por `auth`. |
| `«PEER_OF($uid)»` | `$chatId.replace($uid + '_', '').replace('_' + $uid, '')` | O outro participante, visto pelo dono do resumo. |
| `«CANONICAL»` | `(«PEER».length > 0 && !«PEER».contains('_') && (auth.uid < «PEER» ? $chatId === auth.uid + '_' + «PEER» : $chatId === «PEER» + '_' + auth.uid))` | Ordem canônica do `chatId` 1:1. [V2, confirmada] O guarda rejeita ids com mais de um `_` (`alice_bob_carol`), como `peerUid()`. Sempre junto de `«IN_DIRECT(auth.uid)»`. |
| `«ME»` | `root.child('chatMembers').child($chatId).child(auth.uid)` | Minha entrada no grupo (estado antigo). |
| `«PARTICIPANT»` | `(«DIRECT» ? «IN_DIRECT(auth.uid)» : «ME».exists())` | Participa ou participou (leitura de histórico). |
| `«ACTIVE»` | `(«DIRECT» ? «IN_DIRECT(auth.uid)» : («ME».exists() && !«ME».child('leftAt').exists()))` | Participante atual. |
| `«IS_ADMIN»` | `(«ME».child('role').val() === 'admin' && !«ME».child('leftAt').exists())` | Admin ativo. |
| `«CAN_SEND»` | `(«ALIVE» && («DIRECT» ? («IN_DIRECT(auth.uid)» && «PEER» !== auth.uid && «CANONICAL» && root.child('contacts').child(auth.uid).child(«PEER»).exists() && root.child('contacts').child(«PEER»).child(auth.uid).exists() && !root.child('blocks').child(«PEER»).child(auth.uid).exists() && !root.child('blocks').child(auth.uid).child(«PEER»).exists() && !root.child('deletedUsers').child(«PEER»).exists()) : («ME».exists() && !«ME».child('leftAt').exists())))` | Envio (BR-CON-003, BR-DEL-003, GRP). |
| `«NR(n)»` | `newData` seguido de `.parent()` n vezes | Raiz do estado **novo** da operação, a partir de um nó com profundidade n. |
| `«CREATING_GROUP(n)»` | `(!root.child('chats').child($chatId).exists() && «NR(n)».child('chats').child($chatId).child('createdBy').val() === auth.uid)` | O grupo está sendo criado nesta operação por `auth`. |
| `«JPEG(max)»` | `newData.isString() && newData.val().length <= max && newData.val().beginsWith('data:image/jpeg;base64,')` | Fotos e imagens. Sempre acrescentar `&& newData.val().matches(/^data:image\/jpeg;base64,[A-Za-z0-9+\/]+={0,2}$/)` (testado no emulador até 200.000 caracteres, STEP-ATT-01). |
| `«INT(a,b)»` | `newData.isNumber() && newData.val() % 1 === 0 && newData.val() >= a && newData.val() <= b` | Inteiros (BR-ATT-006). |
| `«CREATED_NOW»` | `(data.exists() ? newData.val() === data.val() : newData.val() === now)` | `createdAt` imutável e igual a `now` na criação. |

## 2. Raiz

```json
{ "rules": { ".read": false, ".write": false, … } }
```

Toda regra de nó termina com `"$other": { ".validate": false }`.

## 3. Perfis e índice de e-mail

```jsonc
"users": { "$uid": {
  ".read":  "auth != null && auth.uid === $uid",
  ".write": "auth != null && auth.uid === $uid && (!newData.exists() || «ALIVE»)",
  ".validate": "newData.hasChildren(['name','email','createdAt']) && «NR(2)».child('userEmails').child(auth.token.email.toLowerCase().replace('.', ',')).val() === auth.uid",   // STEP-SEC-02: perfil exige o índice
  "name": { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 60 && !newData.val().beginsWith(' ') && !newData.val().endsWith(' ') && (!«NR(3)».child('publicProfiles').child($uid).exists() || newData.val() === «NR(3)».child('publicProfiles').child($uid).child('name').val())" },
  "email": { ".validate": "newData.isString() && newData.val() === auth.token.email" },
  "createdAt": { ".validate": "newData.isNumber() && (newData.val() === now || newData.val() === data.val())" },   // não «CREATED_NOW»: BR-SEC-004 sobrescreve perfil inválido (README §11, passo 2)
  "$other": { ".validate": false }
}},

"userEmails": { "$emailKey": {           // sem mudança, + «ALIVE» na criação
  ".read":  "auth != null",
  ".write": "auth != null && $emailKey === auth.token.email.toLowerCase().replace('.', ',') && (!data.exists() || data.val() === auth.uid) && (!newData.exists() || «ALIVE»)",
  ".validate": "newData.val() === auth.uid && «NR(2)».child('users').child(auth.uid).exists()"   // STEP-SEC-02: índice exige o perfil
}},

"publicProfiles": { "$uid": {             // implementado no STEP-PRF-01 (§13)
  ".read": "auth != null && (auth.uid === $uid || (root.child('contacts').child(auth.uid).child($uid).exists() && root.child('contacts').child($uid).child(auth.uid).exists()) || root.child('contactRequests').child(auth.uid).child($uid).exists() || root.child('sentRequests').child(auth.uid).child($uid).exists())",   // contato nos dois lados; sem limite de idade (expiração cancelada em 2026-12-28)
  ".write": "auth != null && auth.uid === $uid && (!newData.exists() || «ALIVE»)",
  ".validate": "newData.hasChildren(['name','updatedAt']) && newData.child('updatedAt').val() === now",   // toda alteração do nó renova updatedAt
  "name": { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 60 && !newData.val().beginsWith(' ') && !newData.val().endsWith(' ') && newData.val() === «NR(3)».child('users').child($uid).child('name').val()" },
  "photo": { ".validate": false },        // STEP-PRF-01; o STEP-PRF-02 troca por "«JPEG(20000)»" (§13)
  "updatedAt": { ".validate": "newData.val() === now" },
  "$other": { ".validate": false }
}}
```

Notas: o remetente lê o perfil do destinatário enquanto o próprio `sentRequests` existir. Com a Q-REQ-2 = B e a Q-CON-2 = B, a recusa e o bloqueio apagam esse `sentRequests`, e o acesso termina junto (o pedido também some dos "Enviados"). Em grupos, os não contatos veem o nome copiado em `chatMembers/{g}/{uid}/name` e as iniciais (BR-PRF-006).

## 4. Pedidos

```jsonc
"contactRequests": { "$toUid": {
  ".read":  "auth != null && auth.uid === $toUid",
  ".write": "auth != null && auth.uid === $toUid && !newData.exists()",          // limpar tudo (exclusão de conta)
  "$fromUid": {
    ".write": "auth != null && (newData.exists() ? «REQ_CREATE_OK» : ((auth.uid === $fromUid || auth.uid === $toUid) && !«NR(3)».child('sentRequests').child($fromUid).child($toUid).exists()))",   // apagar exige o par (sentRequests) apagado na mesma operação
    ".validate": "newData.hasChildren(['name','email','createdAt']) && «NR(3)».child('sentRequests').child($fromUid).child($toUid).child('createdAt').val() === now",
    "name":  { ".validate": "newData.val() === root.child('users').child(auth.uid).child('name').val()" },
    "email": { ".validate": "newData.val() === auth.token.email" },
    "createdAt": { ".validate": "newData.val() === now" },
    "$other": { ".validate": false }
  }
}},
```

> **Fase 1 (STEP-SEC-01, implementado em `database.rules.json`):** só as linhas de remetente, `«ALIVE»`, destinatário existe, `deletedUsers` do destinatário e contatos (nos dois sentidos), mais `!root.child('contactRequests').child($fromUid).child($toUid).exists()` **sem prazo**. Sem `sentRequests` no `.validate` e **sem** `!data.exists()`: hoje o remetente consegue sobrescrever o próprio pedido pendente (que ganha `createdAt = now`). Isso passa a ser negado no STEP-REQ-01.
>
> **Fase 2 (revisado em 2026-12-14):** STEP-REQ-01 acrescenta `!data.exists()`, o par com `sentRequests` (criação e exclusão) e a regra de `sentRequests`; STEP-CON-02 acrescenta as duas linhas de `blocks` (texto exato em §12). Prazos e `declinedRequests` não existem: STEP-REQ-02 cancelado em 2026-12-28 (§4.1).
>
> **STEP-REQ-01 implementado em `database.rules.json` (2026-12-14):** `«REQ_CREATE_OK»` sem as linhas de `blocks`, o par nos dois `.validate` e nas duas exclusões, e `«SENT_DELETE_OK»` como abaixo. **Não** entraram os `.write` dos nós pai (`contactRequests/$toUid` e `sentRequests/$fromUid`, "limpar tudo"): são da exclusão de conta (fase 4). Limite conhecido: apagar um caminho que não existe é sempre aceito (`!data.exists()`, necessário para o W9), então cancelar depois de um aceite passa sem efeito; quem mostra "Este pedido não está mais pendente." é o app (write-sets W4/W5).

`«REQ_CREATE_OK»` na fase 2 (BR-SEC-002, BR-REQ-001/003, BR-CON-003, BR-DEL-003):

```
auth.uid === $fromUid && $fromUid !== $toUid && «ALIVE»
&& root.child('users').child($toUid).exists()
&& !root.child('deletedUsers').child($toUid).exists()
&& !root.child('contacts').child($toUid).child($fromUid).exists()
&& !root.child('contacts').child($fromUid).child($toUid).exists()
&& !data.exists()                                                            // pedido pendente meu, com qualquer idade, não é sobrescrito (STEP-REQ-01)
&& !root.child('contactRequests').child($fromUid).child($toUid).exists()    // cruzado negado com qualquer idade (já assim desde o STEP-SEC-01)
&& !root.child('blocks').child($toUid).child($fromUid).exists()             // STEP-CON-02
&& !root.child('blocks').child($fromUid).child($toUid).exists()             // STEP-CON-02
```

```jsonc
"sentRequests": { "$fromUid": {
  ".read":  "auth != null && auth.uid === $fromUid",
  ".write": "auth != null && auth.uid === $fromUid && !newData.exists()",
  "$toUid": {
    ".write": "auth != null && (newData.exists() ? (auth.uid === $fromUid && «ALIVE») : «SENT_DELETE_OK»)",
    ".validate": "newData.hasChildren(['email','createdAt']) && «NR(3)».child('contactRequests').child($toUid).child($fromUid).child('createdAt').val() === now",
    "name":  { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 60" },
    "email": { ".validate": "newData.isString() && newData.val().length >= 3 && newData.val().length <= 254" },
    "createdAt": { ".validate": "newData.val() === now" },
    "$other": { ".validate": false }
  }
}},
```

`«SENT_DELETE_OK»` (W4, W5, W6, W9; Q-REQ-2 = B, Q-CON-2 = B):

```
!data.exists()                                                               // apagar o que não existe: sem efeito (corrida com cancelar)
|| (auth.uid === $fromUid
    && !«NR(3)».child('contactRequests').child($toUid).child($fromUid).exists())            // cancelar: o par sai junto
|| (auth.uid === $toUid
    && root.child('contactRequests').child($toUid).child($fromUid).exists()
    && !«NR(3)».child('contactRequests').child($toUid).child($fromUid).exists())            // aceitar, recusar, bloquear: só junto com o próprio recebido
```

Par `contactRequests` ⇄ `sentRequests`:
- **Criação:** os dois lados exigem o outro no estado novo com o mesmo `createdAt === now`; nenhum existe sozinho.
- **Exclusão:** apagar um lado exige o outro ausente no estado novo. Por isso o destinatário só apaga o `sentRequests` do remetente junto com o próprio recebido (W5 recusar, W6 aceitar, W9 bloquear), e um W9 que apaga o recebido mas deixa o `sentRequests` do bloqueado é negado (BR-CON-007). A regra de `sentRequests` não exige `blocks`: a recusa (W5) usa o mesmo caminho sem bloquear. Terceiros não passam em nenhum ramo.
- **Exclusão de conta (W30, fase 4):** `contactRequests/me = null` e `sentRequests/me = null` usam a regra do nó pai (dono apaga a lista inteira), que não passa pelos ramos acima; as entradas nas listas dos outros (`sentRequests/{r}/me`, `contactRequests/{t}/me`) saem junto, então o par continua fechado. Esses ramos do nó pai **não** entram no STEP-REQ-01 (não existem hoje em `database.rules.json`); na fase 4, exigir também o marcador no estado novo (`«NR(2)».child('deletedUsers').child(auth.uid).exists()`), para o atalho não servir para apagar recebidos sem apagar o par fora da exclusão de conta.

### 4.1 STEP-REQ-02: **Cancelado em 2026-12-28** (decisão do usuário; contact-requests: FR-REQ-006, BR-REQ-005, 007 e 009 canceladas)

Expiração de pedidos em 30 dias, intervalo de 7 dias após a recusa e o nó `declinedRequests` não serão feitos. O desenho que estava aqui (regra de `declinedRequests`, cláusulas de prazo em `«REQ_CREATE_OK»`, `«CONTACT_CREATE_OK»` e na leitura de `publicProfiles`, gravação na recusa e limpeza tardia W7) foi retirado. Pedidos continuam sem prazo, a recusa apaga o par sem registro (Q-REQ-2 = B) e o remetente pode reenviar na hora. `database.rules.json` não tem `declinedRequests` (conferido em 2026-12-28).

## 5. Contatos e bloqueios

```jsonc
"contacts": { "$uid": {
  ".read":  "auth != null && auth.uid === $uid",
  ".write": "auth != null && auth.uid === $uid && !newData.exists()",
  "$contactUid": {
    ".write": "auth != null && (newData.exists() ? («ALIVE» && !data.exists() && «CONTACT_CREATE_OK») : (auth.uid === $uid || auth.uid === $contactUid))",
    ".validate": "newData.hasChildren(['name','email','createdAt'])",
    "name":  { ".validate": "(auth.uid === $uid && newData.val() === root.child('contactRequests').child($uid).child($contactUid).child('name').val()) || (auth.uid === $contactUid && newData.val() === root.child('users').child(auth.uid).child('name').val())" },
    "email": { ".validate": "(auth.uid === $uid && newData.val() === root.child('contactRequests').child($uid).child($contactUid).child('email').val()) || (auth.uid === $contactUid && newData.val() === auth.token.email)" },
    "createdAt": { ".validate": "newData.val() === now" },
    "$other": { ".validate": false }
  }
}},
```

> **Fase 1 (STEP-SEC-01, implementado):** sem a condição de prazo (`> now - 2592000000`, adiada para o STEP-REQ-02 em 2026-12-14 e cancelada em 2026-12-28) e sem `!data.exists()`; em troca, a criação exige o lado oposto no estado novo: `«NR(3)».child('contacts').child($contactUid).child($uid).exists()`. A exclusão também é simétrica: `(auth.uid === $uid || auth.uid === $contactUid) && !«NR(3)».child('contacts').child($contactUid).child($uid).exists()` (W8 apaga os dois lados; um lado só é negado).

`«CONTACT_CREATE_OK»` (aceite, sem verificação de idade; o pedido precisa ser consumido na mesma operação, e com o par de §4 o `sentRequests` do remetente também):

```
(auth.uid === $uid
   && root.child('contactRequests').child($uid).child($contactUid).exists()
   && !«NR(3)».child('contactRequests').child($uid).child($contactUid).exists()
   && !root.child('deletedUsers').child($contactUid).exists())
|| (auth.uid === $contactUid
   && root.child('contactRequests').child($contactUid).child($uid).exists()
   && !«NR(3)».child('contactRequests').child($contactUid).child($uid).exists()
   && !root.child('deletedUsers').child($uid).exists())
```

```jsonc
"blocks": { "$uid": {
  ".read":  "auth != null && auth.uid === $uid",
  // ".write" do nó pai ("limpar tudo", W30) só na fase 4, como em contactRequests/sentRequests
  "$blockedUid": {
    ".write": "auth != null && auth.uid === $uid && (!newData.exists() || (!data.exists() && $blockedUid !== $uid && «ALIVE» && root.child('users').child($blockedUid).exists() && «BLOCK_CLEAN»))",
    ".validate": "newData.hasChildren(['name','email','createdAt'])",
    "name":  { ".validate": "newData.isString() && newData.val().length <= 60" },
    "email": { ".validate": "newData.isString() && newData.val().length <= 254" },
    "createdAt": { ".validate": "newData.val() === now" },
    "$other": { ".validate": false }
  }
}}
```

`«BLOCK_CLEAN»` (FR-CON-002, BR-CON-007, §9 "Pedido pendente no momento do bloqueio"; `N = «NR(3)»`): no estado novo não sobra contato nem pedido em nenhum sentido.

```
!N.child('contacts').child($uid).child($blockedUid).exists()
&& !N.child('contacts').child($blockedUid).child($uid).exists()
&& !N.child('contactRequests').child($uid).child($blockedUid).exists()       // pedido dele para mim
&& !N.child('sentRequests').child($blockedUid).child($uid).exists()          // o "Enviados" dele (Q-CON-2 = B)
&& !N.child('contactRequests').child($blockedUid).child($uid).exists()       // pedido meu para ele
&& !N.child('sentRequests').child($uid).child($blockedUid).exists()
```

Decisões (revisão de 2026-12-17, STEP-CON-02):
- **Entrada imutável**: só criação (`!data.exists()`) e exclusão. Sem `«CREATED_NOW»`: regravar um bloqueio existente é negado, para a data da lista (FR-CON-003) não mudar. BR-CON-005 ("bloquear quem já está bloqueado não tem efeito e não gera erro") é feito pelo app: se `blocks/me/x` existe, não grava; se a gravação for negada e a releitura mostrar o bloqueio (outro aparelho), trata como sucesso (write-sets W9).
- **`«BLOCK_CLEAN»` na criação**: sem ele, um `blocks/me/x` sozinho passaria e deixaria o contato e o pedido do bloqueado pendentes (BR-CON-007 violada, e o bloqueado veria o bloqueador em Contatos com envio recusado, o que denunciaria o bloqueio). As linhas de `sentRequests` repetem o que o par de §4 já garante; ficam explícitas para a BR-CON-007 não depender de mudanças futuras no par.
- **Alvo precisa existir** (`users/$blockedUid`): evita chaves lixo; conta excluída (fase 4) não é bloqueável, e a UI não oferece o bloqueio nesse caso (FR-DEL-002).
- `name`/`email` são cópias **livres** (só tipo e tamanho; `name` pode ser `''` quando a fonte não tem nome): só o próprio bloqueador lê a lista, então um valor falso só o prejudica. Fonte: `contacts/me/x`, `contactRequests/me/x` ou `conversations/me/{c}` (qualquer conversa 1:1, inclusive somente leitura, Q-CON-4 = A; write-sets W9).
- Exclusão (W10) só pelo dono, sem `«ALIVE»` (a fase 4 e a limpeza tardia precisam apagar).

Bloqueio e "Enviados" do bloqueado (BR-CON-007, Q-CON-2 = B, 2026-12-14; substitui a BA-7 = A): o bloqueio (W9) grava `blocks/me/x` e apaga `contactRequests/me/x` e `sentRequests/x/me` na mesma operação, como uma recusa. A garantia vem de `«BLOCK_CLEAN»` e do par de §4: o bloqueador só apaga `sentRequests/x/me` junto com o próprio recebido (`«SENT_DELETE_OK»`), e apagar o recebido deixando o `sentRequests` do bloqueado é negado. A regra **não** depende de `declinedRequests` (cancelado em 2026-12-28). Depois do W9, o reenvio do bloqueado é negado pelas linhas de `blocks` de `«REQ_CREATE_OK»`.

**Privacidade do bloqueio (S-CON-1, FR-REQ-001, §11 dos requisitos).** O que o bloqueado observa depois do W9 é idêntico ao de uma recusa (W5) seguida de uma remoção (W8): o pedido some dos "Enviados", o contato some, a conversa fica somente leitura e o envio falha com "Vocês não são mais contatos.". Para isso:
- `messages/.read` e `$messageId/.read` **não** checam `blocks` (BR-CON-002): o bloqueado continua lendo o histórico, como um ex-contato. Acrescentar `blocks` na leitura denunciaria o bloqueio.
- `blocks` só é lido pelo dono; nenhuma outra regra expõe o conteúdo.
- Única diferença perceptível pelo app: a rejeição do reenvio de pedido, mostrada com a mensagem neutra "Não é possível enviar um pedido para esta pessoa agora.", a mesma usada para qualquer rejeição que o app não pode explicar (contato antigo de um lado só; conta excluída até a fase 4 ter mensagem própria).
- Risco residual aceito: um cliente modificado distingue bloqueio de remoção ao tentar gravar `name`/`email` no resumo do bloqueador sem mensagem (permitido a ex-contatos, negado ao bloqueado, §8). Revela o mesmo que o reenvio de pedido já revela.

## 6. Grupos

> **Rascunho original.** O desenho fechado do STEP-GRP-03 está em §16 (2026-12-25) e substitui este onde diverge: nome sem espaço nas pontas, formato do id, sem rebaixar (BR-GRP-012), contato nos dois lados em `«ADD_OK»`.

```jsonc
"chats": { "$chatId": {
  ".read":  "auth != null && !«DIRECT» && «ME».exists()",
  ".write": "auth != null && «ALIVE» && !«DIRECT» && newData.exists() && (data.exists() ? «IS_ADMIN» : newData.child('createdBy').val() === auth.uid)",
  ".validate": "newData.hasChildren(['name','createdAt','createdBy']) && (data.exists() || «NR(2)».child('chatMembers').child($chatId).child(auth.uid).child('role').val() === 'admin')",
  "name":      { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 60" },
  "createdAt": { ".validate": "«CREATED_NOW»" },
  "createdBy": { ".validate": "data.exists() ? newData.val() === data.val() : newData.val() === auth.uid" },
  "$other":    { ".validate": false }        // sem photo (BR-GRP-009)
}},

"chatMembers": { "$chatId": {
  ".read": "auth != null && !«DIRECT» && «ME».exists()",
  "$uid": {
    ".write": "auth != null && «ALIVE» && !«DIRECT» && newData.exists() && («CREATING_GROUP(3)» || «IS_ADMIN» || (auth.uid === $uid && data.exists()))",
    ".validate": "newData.hasChildren(['role','joinedAt']) && («ADDING» ? «ADD_OK» : newData.child('joinedAt').val() === data.child('joinedAt').val())",
    "role":     { ".validate": "(newData.val() === 'admin' || newData.val() === 'member') && (newData.val() === data.val() || «CREATING_GROUP(4)» || «IS_ADMIN»)" },
    "joinedAt": { ".validate": "newData.isNumber()" },
    "leftAt":   { ".validate": "newData.val() === now && !data.exists() && (auth.uid === $uid || «IS_ADMIN»)" },
    "name":     { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 60 && newData.val() === «NR(4)».child('users').child($uid).child('name').val()" },   // BR-PRF-006; users/name = publicProfiles/name pela regra de §3
    "$other":   { ".validate": false }
  }
}}
```

- `«ADDING»` = `(!data.exists() || (data.child('leftAt').exists() && !newData.child('leftAt').exists()))` (entrada nova ou readmissão).
- `«ADD_OK»` (BR-GRP-002, BR-GRP-006, Q20 = A):

```
newData.child('joinedAt').val() === now && !newData.child('leftAt').exists()
&& ($uid === auth.uid
     ? («CREATING_GROUP(3)» && newData.child('role').val() === 'admin')
     : ((«CREATING_GROUP(3)» || «IS_ADMIN»)
        && newData.child('role').val() === 'member'
        && root.child('contacts').child(auth.uid).child($uid).exists()
        && !root.child('blocks').child(auth.uid).child($uid).exists()
        && !root.child('blocks').child($uid).child(auth.uid).exists()
        && !root.child('deletedUsers').child($uid).exists()))
```

O que isso impede: membro comum se promover ou readmitir; mexer no `joinedAt` (ver mensagens antigas); admin adicionar quem não é contato dele ou com bloqueio; quem saiu agir como admin. Limites de 3–20 membros e "sempre um admin": só no app (BR-GRP-010). Remoção simultânea entre admins: a segunda falha porque `«IS_ADMIN»` é avaliado contra o estado atual, que já tem o `leftAt` do autor (BA-3 = A).

## 7. Mensagens e anexos

> **Ramo de grupo:** o desenho fechado do STEP-GRP-03 está em §16.4–§16.5 (2026-12-25): `name` na mensagem `groupRenamed`, `targetUid` obrigatório/proibido por evento, eventos presos ao estado antigo. `«MSG_EDIT»` fechado em §18; `«MSG_DELETE_ALL»` e o anexo fechados em §22 (2026-12-26; exige `«CAN_SEND»`, não `«PARTICIPANT»`).

```jsonc
"messages": { "$chatId": {
  ".indexOn": ["createdAt"],
  ".read": "auth != null && query.orderByChild === 'createdAt' && query.limitToLast !== null && query.limitToLast <= 100 && («DIRECT» ? «IN_DIRECT(auth.uid)» : («ME».exists() && query.startAt === «START» && (!«ME».child('leftAt').exists() || query.endAt === «ME».child('leftAt').val())))",   // [V6] só igualdade em query.startAt/endAt (README §10.1)
  "$messageId": {
    ".read": "auth != null && («DIRECT» ? «IN_DIRECT(auth.uid)» : («ME».exists() && (!data.exists() || (data.child('createdAt').val() >= «ME».child('joinedAt').val() && (!«ME».child('leftAt').exists() || data.child('createdAt').val() <= «ME».child('leftAt').val())))))",
    ".write": "auth != null && newData.exists() && («MSG_CREATE» || «MSG_EDIT» || «MSG_DELETE_ALL»)",
    ".validate": "newData.hasChildren(['senderUid','type','createdAt']) && «MSG_SHAPE» && (!data.exists() || newData.child('deletedAt').exists() || newData.child('editedAt').val() === now)",
    "senderUid": { ".validate": "data.exists() ? newData.val() === data.val() : newData.val() === auth.uid" },
    "type":      { ".validate": "newData.val().matches(/^(text|image|system)$/) && (!data.exists() || newData.val() === data.val())" },
    "text":      { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 1000" },
    "createdAt": { ".validate": "«CREATED_NOW»" },
    "editedAt":  { ".validate": "newData.val() === now || newData.val() === data.val()" },
    "deletedAt": { ".validate": "newData.val() === now" },
    "image": {
      ".validate": "newData.hasChildren(['thumbnail','width','height'])",
      "thumbnail": { ".validate": "«JPEG(6000)»" },
      "width":     { ".validate": "«INT(1,1024)»" },     // BR-ATT-006
      "height":    { ".validate": "«INT(1,1024)»" },
      "$other":    { ".validate": false }
    },
    "event":     { ".validate": "newData.val().matches(/^(groupCreated|memberAdded|memberRemoved|memberLeft|groupRenamed|adminPromoted)$/)" },
    "targetUid": { ".validate": "newData.isString() && newData.val().length <= 128" },
    "$other":    { ".validate": false }
  }
}},
```

> **Fase 1 (STEP-SEC-03, implementado em `database.rules.json`):** só o ramo `«DIRECT»`; ids sem `_` negados. `«CANONICAL»` também exige `«PEER».length > 0` (sem isso `_alice` passaria). Criação = `!data.exists() && «CAN_SEND»` sem `blocks`; `«MSG_SHAPE»` reduzido a `type === 'text'` com `text`; sem `«MSG_EDIT»`/`«MSG_DELETE_ALL»`, `image`, `event`, `targetUid`, `editedAt`, `deletedAt`.

- `«START»` (início obrigatório da consulta de grupo, W19) = `(«CLEARED».exists() && «CLEARED».val() + 1 > «ME».child('joinedAt').val() ? «CLEARED».val() + 1 : «ME».child('joinedAt').val())`, com `«CLEARED»` = `root.child('conversations').child(auth.uid).child($chatId).child('clearedAt')`. É o `max(joinedAt, clearedAt + 1)` do app, comparado com `===` porque `query.startAt` não aceita `>=` [V6]. No 1:1 a regra não restringe `startAt`; o app usa `startAt(clearedAt + 1)` só para esconder o que foi apagado.
- `«MSG_CREATE»` = `!data.exists() && («CAN_SEND» || (!«DIRECT» && «ALIVE» && «CREATING_GROUP(3)»))`
- `«MSG_EDIT»` (BR-MSG-001/002/006/007; só `type === 'text'`, imagem/legenda e sistema não são editáveis) = `data.exists() && data.child('senderUid').val() === auth.uid && data.child('type').val() === 'text' && !data.child('deletedAt').exists() && !newData.child('deletedAt').exists() && now - data.child('createdAt').val() <= 900000 && «CAN_SEND»`
- `«MSG_DELETE_ALL»` (BR-MSG-003) = `data.exists() && data.child('senderUid').val() === auth.uid && data.child('type').val() !== 'system' && !data.child('deletedAt').exists() && newData.child('deletedAt').exists() && now - data.child('createdAt').val() <= 3600000 && «PARTICIPANT» && «ALIVE»`
- Não há ramo para apagar a mensagem fisicamente (Q8).
- `«MSG_SHAPE»`:

```
newData.child('deletedAt').exists()
  ? (!newData.hasChild('text') && !newData.hasChild('image') && !newData.hasChild('editedAt') && !newData.hasChild('event') && !newData.hasChild('targetUid'))
  : (
      (newData.child('type').val() === 'text' && newData.hasChild('text') && !newData.hasChild('image') && !newData.hasChild('event') && !newData.hasChild('targetUid'))
   || (newData.child('type').val() === 'image' && newData.hasChild('image') && !newData.hasChild('event') && !newData.hasChild('targetUid')
       && (data.exists() || «NR(3)».child('attachments').child($chatId).child($messageId).exists()))          // BR-ATT-003
   || (newData.child('type').val() === 'system' && !«DIRECT» && !data.exists() && newData.hasChild('event') && !newData.hasChild('text') && !newData.hasChild('image') && «SYSTEM_EVENT_OK»)
    )
```

- `«SYSTEM_EVENT_OK»` (BR-GRP-004: o evento precisa corresponder a uma mudança real na mesma operação). Com `N = «NR(3)»`, `T = newData.child('targetUid').val()`, `MN(u) = N.child('chatMembers').child($chatId).child(u)`, `MO(u) = root.child('chatMembers').child($chatId).child(u)`:

| `event` | Condição |
|---|---|
| `groupCreated` | `«CREATING_GROUP(3)»` |
| `memberAdded` | `MN(T).child('joinedAt').val() === now && !MN(T).child('leftAt').exists()` |
| `memberRemoved` | `T !== auth.uid && MN(T).child('leftAt').val() === now && !MO(T).child('leftAt').exists()` |
| `memberLeft` | `T === auth.uid && MN(auth.uid).child('leftAt').val() === now` |
| `groupRenamed` | `N.child('chats').child($chatId).child('name').val() !== root.child('chats').child($chatId).child('name').val()` |
| `adminPromoted` | `MN(T).child('role').val() === 'admin' && MO(T).child('role').val() === 'member'` |

```jsonc
"attachments": { "$chatId": { "$messageId": {
  ".read": "auth != null && («DIRECT» ? «IN_DIRECT(auth.uid)» : («ME».exists() && root.child('messages').child($chatId).child($messageId).child('createdAt').val() >= «ME».child('joinedAt').val() && (!«ME».child('leftAt').exists() || root.child('messages').child($chatId).child($messageId).child('createdAt').val() <= «ME».child('leftAt').val())))",
  ".write": "auth != null && (newData.exists() ? (!data.exists() && !root.child('messages').child($chatId).child($messageId).exists() && «NR(3)».child('messages').child($chatId).child($messageId).child('senderUid').val() === auth.uid && «NR(3)».child('messages').child($chatId).child($messageId).child('type').val() === 'image') : (data.exists() && root.child('messages').child($chatId).child($messageId).child('senderUid').val() === auth.uid && «NR(3)».child('messages').child($chatId).child($messageId).child('deletedAt').val() === now))",
  ".validate": "«JPEG(200000)»"      // BR-ATT-002: 1024 px / 150 KB
}}}
```

Sem `.read` em `attachments/$chatId`: a imagem completa só é lida por id (nunca a lista). A criação não repete `«CAN_SEND»` porque a mensagem criada na mesma operação já o exige. [V7] para a exclusão.

## 8. Resumos de conversa

> **Ramo de grupo:** desenho fechado em §16.6 (2026-12-25): `«WRITER_OK»` de grupo passa a exigir membro ativo no estado antigo (ou criação), e o dono precisa ter entrada em `chatMembers`.

```jsonc
"conversations": { "$uid": {
  ".read":  "auth != null && auth.uid === $uid",
  ".write": "auth != null && auth.uid === $uid && !newData.exists()",
  "$chatId": {
    ".write": "auth != null && «ALIVE» && (auth.uid === $uid || (newData.exists() && «WRITER_OK» && «TARGET_OK» && «NO_BLOCK_OWNER»))",
    ".validate": "newData.hasChildren(['lastMessageId','lastMessage','lastMessageType','lastSenderUid','updatedAt','unreadCount']) && «PREVIEW_OK» && «UNREAD_OK» && «OWNER_ONLY_OK» && «NAME_KEEP_OK»",
    "lastMessageId":   { ".validate": "newData.isString() && newData.val().length <= 40" },
    "lastMessage":     { ".validate": "newData.isString() && newData.val().length <= 1000" },
    "lastMessageType": { ".validate": "newData.val().matches(/^(text|image|system|deleted)$/)" },
    "lastSenderUid":   { ".validate": "newData.isString() && newData.val().length <= 128" },
    "updatedAt":       { ".validate": "newData.isNumber()" },
    "unreadCount":     { ".validate": "newData.isNumber() && newData.val() % 1 === 0 && newData.val() >= 0" },
    "archivedAt":      { ".validate": "newData.isNumber() && (newData.val() === now || newData.val() === data.val())" },
    "clearedAt":       { ".validate": "newData.isNumber() && (newData.val() === now || newData.val() === data.val())" },
    "name": { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 60 && («DIRECT» ? newData.val() === root.child('users').child(«PEER_OF($uid)»).child('name').val() : (newData.val() === «NR(4)».child('chats').child($chatId).child('name').val() && (auth.uid === $uid || newData.val() === data.val() || «IS_ADMIN» || «CREATING_GROUP(4)»)))" },
    "email": { ".validate": "«DIRECT» && newData.val() === root.child('users').child(«PEER_OF($uid)»).child('email').val()" },
    "$other": { ".validate": false }
  }
}}
```

> **Fase 1 (STEP-GRP-02, implementado em `database.rules.json`):** só o ramo `«DIRECT»` com as guardas de `messages` (`«IN_DIRECT»` + `«CANONICAL»`); `«WRITER_OK»`/`«TARGET_OK»` viram `«PEER» === $uid` para quem não é o dono; o dono apaga sem `«ALIVE»`. `«PREVIEW_OK»` exige também `MSG.child('createdAt').val() === now` (mensagem nova; dispensa a linha "não volta para mensagem antiga") e compara `lastMessage` direto com `MSG.text`, sem o ramo `deletedAt`. `«UNREAD_OK»`: o outro soma 1 quando a prévia muda, senão mantém. `lastMessageId` com `matches(/^[-_A-Za-z0-9]{1,40}$/)`. Sem `«NAME_KEEP_OK»` (só grupo).

Macros do resumo (`MSG = «NR(3)».child('messages').child($chatId).child(newData.child('lastMessageId').val())`):

- `«WRITER_OK»` (quem não é o dono): `(«DIRECT» ? «IN_DIRECT(auth.uid)» : «NR(3)».child('chatMembers').child($chatId).child(auth.uid).exists())`
- `«TARGET_OK»` (o dono do resumo participa): `(«DIRECT» ? ($chatId === auth.uid + '_' + $uid || $chatId === $uid + '_' + auth.uid) : («NR(3)».child('chatMembers').child($chatId).child($uid).exists() && (!«NR(3)».child('chatMembers').child($chatId).child($uid).child('leftAt').exists() || «NR(3)».child('chatMembers').child($chatId).child($uid).child('leftAt').val() === now)))` — o removido recebe só a mensagem da própria remoção; depois disso ninguém escreve no resumo dele (não vaza prévia de mensagens que ele não pode ler).
- `«NO_BLOCK_OWNER»` (BR-CON-003, STEP-CON-02): `(!root.child('blocks').child($uid).child(auth.uid).exists() && !root.child('blocks').child(auth.uid).child($uid).exists())` — quem não é o dono não grava no resumo de quem o bloqueou, nem no de quem ele bloqueou. Sem isso, o bloqueado ainda poderia regravar `name`/`email` no resumo do bloqueador sem mensagem (permitido a ex-contatos). Não afeta o dono. Vale também para grupos (fase 3): bloqueio não impede estar no mesmo grupo, mas o membro bloqueado gravaria a prévia no resumo do bloqueador ao enviar no grupo; **Decidido (FR-GRP-005, §16.1 G1):** a macro fica só no ramo `«DIRECT»`. **Fase 4:** a anonimização do W30 (o excluído apaga `name`/`email` do resumo 1:1 do outro) passa por este ramo; acrescentar a exceção `|| «NR(3)».child('deletedUsers').child(auth.uid).exists()` à macro, senão quem foi bloqueado não consegue excluir a conta.
- `«PREVIEW_CHANGED»`: `!data.exists() || newData.child('lastMessageId').val() !== data.child('lastMessageId').val() || newData.child('lastMessage').val() !== data.child('lastMessage').val() || newData.child('lastMessageType').val() !== data.child('lastMessageType').val() || newData.child('lastSenderUid').val() !== data.child('lastSenderUid').val() || newData.child('updatedAt').val() !== data.child('updatedAt').val()`
- `«PREVIEW_OK»` (BR-SEC-001/001a, espelho exato):

```
!«PREVIEW_CHANGED» || (
  MSG.exists()
  && MSG.child('senderUid').val() === newData.child('lastSenderUid').val()
  && (auth.uid === $uid || MSG.child('senderUid').val() === auth.uid)
  && newData.child('updatedAt').val() === MSG.child('createdAt').val()
  && (!data.exists() || MSG.child('createdAt').val() >= data.child('updatedAt').val())          // não volta para mensagem antiga
  && (MSG.child('deletedAt').exists()
       ? (newData.child('lastMessageType').val() === 'deleted' && newData.child('lastMessage').val() === '')
       : (newData.child('lastMessageType').val() === MSG.child('type').val()
          && newData.child('lastMessage').val() === (MSG.child('text').exists() ? MSG.child('text').val() : '')))
)
```

- `«UNREAD_OK»` (BR-UNR, D7):

```
auth.uid === $uid
  ? (newData.child('unreadCount').val() === 0 || newData.child('unreadCount').val() === data.child('unreadCount').val())
  : ((«PREVIEW_CHANGED» && MSG.child('createdAt').val() === now)
       ? newData.child('unreadCount').val() === (data.child('unreadCount').exists() ? data.child('unreadCount').val() : 0) + 1     // [V1]
       : newData.child('unreadCount').val() === (data.exists() ? data.child('unreadCount').val() : 0))
```

- `«OWNER_ONLY_OK»`: `auth.uid === $uid || (newData.child('archivedAt').val() === data.child('archivedAt').val() && newData.child('clearedAt').val() === data.child('clearedAt').val() && newData.child('hiddenLastMessageId').val() === data.child('hiddenLastMessageId').val())` [V3] (`hiddenLastMessageId` desde o STEP-MSG-01)
- **Fase 6 (DM-16, §41, §42, §44):** `«OWNER_ONLY_OK»` ganha `mutedAt` e `pinnedAt` iguais e "não apagar `lastMentionAt`" para quem não é o dono; filhas novas `mutedAt`, `pinnedAt`, `lastMentionAt`, `lastMentionBy` antes do `$other`.
- `«NAME_KEEP_OK»` (outro membro não apaga o nome do grupo; no 1:1 o outro pode apagar `name`/`email`, usado na exclusão de conta): `auth.uid === $uid || «DIRECT» || !data.child('name').exists() || newData.child('name').exists()`

O que isso impede: texto/data falsos no resumo do outro; inflar `unreadCount` sem mensagem nova; zerar o contador do outro; arquivar/limpar a conversa do outro; apagar o resumo do outro (`newData.exists()` obrigatório); escrever no resumo de quem saiu do grupo; renomear o grupo no resumo de alguém sem ser admin (BR-GRP-008); gravar nome/e-mail do outro diferente da fonte.

## 9. Leitura, digitação, presença, privacidade

```jsonc
// Rascunho: substituído pelo §23 (STEP-PRS-03).
"chatReads": { "$chatId": { "$uid": {
  ".read":  "auth != null && (auth.uid === $uid || («PARTICIPANT» && root.child('privacySettings').child($uid).child('showReadReceipts').val() !== false && root.child('privacySettings').child(auth.uid).child('showReadReceipts').val() !== false))",
  ".write": "auth != null && auth.uid === $uid && (!newData.exists() || («ALIVE» && «PARTICIPANT»))",
  ".validate": "newData.hasChildren(['lastReadAt'])",
  "lastReadAt": { ".validate": "newData.val() === now" },
  "$other": { ".validate": false }
}}},

// Rascunho: substituído pelo §19 (STEP-PRS-02, com startedAt).
"typing": { "$chatId": {
  ".read": "auth != null && «ACTIVE»",
  "$uid": {
    ".write": "auth != null && auth.uid === $uid && (!newData.exists() || «CAN_SEND»)",
    ".validate": "newData.hasChildren(['updatedAt'])",
    "updatedAt": { ".validate": "newData.val() === now" },
    "$other": { ".validate": false }
  }
}},

// «MUTUAL($uid)» = root.child('contacts').child(auth.uid).child($uid).exists() && root.child('contacts').child($uid).child(auth.uid).exists()
// IMPLEMENTADO no STEP-PRS-01 (2026-12-21), texto expandido em database.rules.json.
"presence": { "$uid": {
  ".read":  "auth != null && (auth.uid === $uid || («MUTUAL($uid)» && root.child('privacySettings').child($uid).child('showPresence').val() !== false && root.child('privacySettings').child(auth.uid).child('showPresence').val() !== false))",
  ".write": "auth != null && auth.uid === $uid && (!newData.exists() || «ALIVE»)",
  "connections": { "$connId": { ".validate": "$connId.matches(/^[-_A-Za-z0-9]{1,40}$/) && newData.val() === true" } },
  "lastSeenAt":  { ".validate": "newData.isNumber() && newData.val() === now" },   // V5 confirmada: vale também no onDisconnect
  "$other": { ".validate": false }
}},

"privacySettings": { "$uid": {
  ".read":  "auth != null && (auth.uid === $uid || «MUTUAL($uid)»)",   // PRS-03: sem mudança (§23.1 R1)
  ".write": "auth != null && auth.uid === $uid && (!newData.exists() || «ALIVE»)",
  ".validate": "newData.hasChildren(['showPresence','showReadReceipts','updatedAt']) && newData.child('updatedAt').val() === now",
  "showPresence":     { ".validate": "newData.isBoolean()" },
  "showReadReceipts": { ".validate": "newData.isBoolean()" },
  "updatedAt":        { ".validate": "newData.val() === now" },
  "$other": { ".validate": false }
}}
```

Notas:
- Quando a regra recusa um listener (privacidade desligada, contato removido, bloqueio), o servidor cancela o listener **na hora** (testado no emulador em 2026-12-21: `permission_denied` logo após a mudança do dado de que a regra depende). O app escuta `privacySettings/{uid}` do contato (legível pelo dono e por contatos nos dois lados) e o próprio, e só abre o listener de `presence` quando os dois `showPresence` são diferentes de `false`; ao mudar, reabre. `chatReads` segue a mesma ideia no PRS-03.
- `presence`: contato **nos dois lados** (igual a `publicProfiles`). O bloqueio não precisa de teste próprio na regra: W9 apaga os dois lados de `contacts`, e não há contato sem passar por pedido, que o bloqueio impede. Conta excluída: W30 apaga `presence/me` e os contatos.
- `lastSeenAt === now`: o rascunho usava `<= now` por medo de o `onDisconnect` ser validado só no registro. No emulador (V5) o `onDisconnect` com `serverTimestamp()` passa com `=== now` e grava o horário da queda; `<= now` aceitaria qualquer data passada do cliente.
- `privacySettings`: o rascunho abria a leitura a qualquer logado (qualquer um que soubesse o uid, obtido por `userEmails`, saberia se a pessoa esconde a presença). Para o PRS-01 bastam o dono e os contatos. No PRS-03, membros de grupo que não são contatos precisam saber se alguém desligou as confirmações (BR-PRS-006): decidir então entre abrir a leitura a qualquer logado ou copiar a preferência para `chatMembers`.
- "Digitando": o app trata cada evento como "digitando agora" e esconde após 5 s pelo relógio local (evita diferença de relógio com `updatedAt`).

## 10. Mensagens ocultas e exclusão de conta

```jsonc
// IMPLEMENTADO no STEP-MSG-01 (2026-12-21), só 1:1; texto expandido em database.rules.json.
"hiddenMessages": { "$uid": {
  ".read":  "auth != null && auth.uid === $uid",
  ".write": "auth != null && auth.uid === $uid && !newData.exists() && «NR(2)».child('deletedUsers').child(auth.uid).exists()",   // só o W30: nó inteiro com o marcador no estado novo (mesma operação ou "Concluir exclusão"). Sem o marcador, nem a única entrada pode ser apagada (FR-MSG-004, permanente)
  "$chatId": { "$messageId": {
    ".write": "auth != null && auth.uid === $uid && !data.exists() && «ALIVE» && «DIRECT» && «IN_DIRECT(auth.uid)» && root.child('messages').child($chatId).child($messageId).exists()",
    ".validate": "newData.val() === true"
  }}
}},
// GRP-03: ramo de grupo com a janela joinedAt–leftAt, §16.7.

// conversations/$uid/$chatId (STEP-MSG-01, BR-MSG-009):
//   «OWNER_ONLY_OK» ganha && newData.child('hiddenLastMessageId').val() === data.child('hiddenLastMessageId').val()
"hiddenLastMessageId": { ".validate": "newData.isString() && newData.val().matches(/^[-_A-Za-z0-9]{1,40}$/) && «NR(4)».child('hiddenMessages').child($uid).child($chatId).child(newData.val()).val() === true" },

"deletedUsers": { "$uid": {
  ".read":  "auth != null",
  ".write": "auth != null && auth.uid === $uid && !data.exists() && newData.exists()",
  ".validate": "newData.hasChildren(['deletedAt']) && !«NR(2)».child('users').child($uid).exists() && !«NR(2)».child('publicProfiles').child($uid).exists() && !«NR(2)».child('userEmails').child(auth.token.email.toLowerCase().replace('.', ',')).exists()",
  "deletedAt": { ".validate": "newData.val() === now" },
  "$other": { ".validate": false }
}}
```

O marcador só pode ser gravado na mesma operação que apaga perfil, perfil público e índice de e-mail; depois dele, `«ALIVE»` bloqueia qualquer criação ou alteração com esse uid (BR-DEL-003). Nunca é apagado.

> **Fase 4 (2026-12-27):** o texto de `deletedUsers` acima foi substituído por §26 (leitura, STEP-DEL-01) e §27 (gravação e `.validate` com todas as listas próprias, STEP-DEL-02).

## 11. Profundidade para `«NR(n)»`

| Nó onde a regra está | n |
|---|---|
| `users/$uid/name`, `publicProfiles/$uid/name` | 3 |
| `contactRequests/$to/$from`, `sentRequests/$from/$to`, `contacts/$uid/$c` | 3 |
| `chats/$chatId` | 2 |
| `chatMembers/$chatId/$uid` | 3 (filhos: 4) |
| `messages/$chatId/$messageId`, `attachments/$chatId/$messageId` | 3 |
| `conversations/$uid/$chatId` | 3 (filhos: 4) |
| `deletedUsers/$uid` | 2 |
| `contacts/$uid`, `contactRequests/$toUid`, `sentRequests/$fromUid`, `blocks/$uid`, `conversations/$uid`, `hiddenMessages/$uid` (nó pai, W30) | 2 |

## 12. STEP-CON-02 (DM-8): mudanças exatas em `database.rules.json`

Revisão de 2026-12-17, conferida contra o `database.rules.json` atual (STEP-REQ-01 e STEP-CON-01 publicados). Expressões já expandidas, sem macros. Validado num **rascunho fora do repositório** (cópia das regras + 10 testes de sonda, emulador): os 116 testes atuais e os novos passam. `dev-mobile-senior` aplica as quatro mudanças e escreve os testes de [rules-tests](rules-tests.md) §4.1.

Notação: `PEER` = `$chatId.replace(auth.uid + '_', '').replace('_' + auth.uid, '')` (o texto que já aparece no arquivo); `N` = `newData.parent().parent().parent()`.

**1. `contactRequests/$toUid/$fromUid/.write`** (`«REQ_CREATE_OK»`, FR-REQ-001, BR-CON-003): no ramo `newData.exists() ? (…)`, logo depois de `!root.child('contactRequests').child($fromUid).child($toUid).exists()` e antes do `) :`, acrescentar:

```
 && !root.child('blocks').child($toUid).child($fromUid).exists() && !root.child('blocks').child($fromUid).child($toUid).exists()
```

O ramo de exclusão não muda (cancelar, recusar e o W9 continuam passando). `sentRequests` não muda: a criação já exige o `contactRequests` no estado novo.

**2. `messages/$chatId/$messageId/.write`** (`«CAN_SEND»`, BR-CON-003): no fim da expressão, acrescentar:

```
 && !root.child('blocks').child(auth.uid).child(PEER).exists() && !root.child('blocks').child(PEER).child(auth.uid).exists()
```

Os dois `.read` de `messages` **não** mudam (BR-CON-002; privacidade, §5).

**3. `conversations/$uid/$chatId/.write`** (`«NO_BLOCK_OWNER»`, BR-CON-003): no ramo de quem não é o dono, trocar o final `… === $uid))` por:

```
… === $uid && !root.child('blocks').child($uid).child(auth.uid).exists() && !root.child('blocks').child(auth.uid).child($uid).exists()))
```

O ramo do dono não muda (o bloqueador e o bloqueado continuam zerando contador, arquivando e apagando o próprio resumo).

**4. Nó novo `blocks`** (depois de `contacts`):

```json
"blocks": {
  "$uid": {
    ".read": "auth != null && auth.uid === $uid",
    "$blockedUid": {
      ".write": "auth != null && auth.uid === $uid && (!newData.exists() || (!data.exists() && $blockedUid !== $uid && !root.child('deletedUsers').child(auth.uid).exists() && root.child('users').child($blockedUid).exists() && !N.child('contacts').child($uid).child($blockedUid).exists() && !N.child('contacts').child($blockedUid).child($uid).exists() && !N.child('contactRequests').child($uid).child($blockedUid).exists() && !N.child('contactRequests').child($blockedUid).child($uid).exists() && !N.child('sentRequests').child($uid).child($blockedUid).exists() && !N.child('sentRequests').child($blockedUid).child($uid).exists()))",
      ".validate": "newData.hasChildren(['name', 'email', 'createdAt'])",
      "name": { ".validate": "newData.isString() && newData.val().length <= 60" },
      "email": { ".validate": "newData.isString() && newData.val().length <= 254" },
      "createdAt": { ".validate": "newData.val() === now" },
      "$other": { ".validate": false }
    }
  }
}
```

(`N` escrito por extenso: `newData.parent().parent().parent()`.) Sem `.write` em `blocks/$uid` (fase 4) e sem `.indexOn` (a lista é lida inteira e ordenada no app).

**Não mudam neste passo:** `contacts` (W8 já apaga os dois lados; o W9 usa o mesmo ramo), `sentRequests` (`«SENT_DELETE_OK»` já cobre o W9), `users`, `userEmails`, `deletedUsers`. Ainda não existem e já nascem com `blocks` quando chegarem: `publicProfiles` (não precisa: o W9 apaga contato e pedidos, que são as únicas cláusulas de leitura), `chatMembers` (`«ADD_OK»`), `typing` (`«CAN_SEND»`).

**Publicação:** regras e app juntos (README §9). Rollback: publicar a versão anterior das regras; os registros em `blocks` ficam inertes.

## 13. STEP-PRF-01 (DM-6): o que foi aplicado em `database.rules.json`

Implementado em 2026-12-17 pelo `data-architect-nosql-senior` (regras + testes no emulador: 173 testes anteriores e 25 novos passam). Texto exato em `database.rules.json`; desenho com macros no §3.

1. **`users/$uid/name`**: acrescentada a sincronização com o perfil público, `&& (!NR(3).publicProfiles/$uid.exists() || newData.val() === NR(3).publicProfiles/$uid/name)`. Junto com a cláusula simétrica em `publicProfiles/$uid/name`, garante `users/{uid}/name === publicProfiles/{uid}/name` sempre que o perfil público existe. Contas sem perfil público continuam podendo mudar `users/name` sozinho (nada muda para quem ainda não fez o W1b).
2. **Nó novo `publicProfiles/$uid`** (depois de `users`), como no §3, com três ajustes ao rascunho:
   - **Leitura por contato exige os dois lados** (`contacts/me/x` **e** `contacts/x/me`), como o `«CAN_SEND»`. Em estado válido os dois lados sempre andam juntos (W6, W8, W9); o ajuste só fecha a leitura por uma entrada de um lado só (dado anômalo), sem mudar nenhum caso real.
   - **`name` com as mesmas regras de `users/name`** (1–60, sem espaço nas pontas), não só a igualdade: o perfil público é lido por terceiros e não deve depender de dados antigos de `users` gravados antes do STEP-SEC-02. Consequência: o W1b precisa tirar os espaços das pontas também de `users/name` (write-sets W1b).
   - **`updatedAt === now` exigido no nó** (`$uid/.validate`), não só no campo: gravar só `publicProfiles/me/name` sem `updatedAt` é negado. Sem isso o `updatedAt` poderia ficar velho e o cache da foto por `updatedAt` (README §8) mostraria a foto antiga.
3. **Gancho da foto (BR-PRF-002 é do STEP-PRF-02):** `"photo": { ".validate": false }`, explícito, com teste que nega `photo`. No STEP-PRF-02:
   - trocar por `"photo": { ".validate": "newData.isString() && newData.val().length <= 20000 && newData.val().beginsWith('data:image/jpeg;base64,') && newData.val().matches(/^data:image\/jpeg;base64,[A-Za-z0-9+\/]+={0,2}$/)" }` (`«JPEG(20000)»` expandido; dentro do JSON cada `\` é escrito `\\`);
   - inverter o teste "should reject photo until STEP-PRF-02 and any extra field" (a parte da foto) e acrescentar os casos de [rules-tests](rules-tests.md) §2 (sem prefixo, 20.001 caracteres, fora do base64, gravada por outro usuário);
   - remover a foto (`publicProfiles/me/photo = null`) também precisa de `publicProfiles/me/updatedAt = TS` na mesma operação (regra do nó).
4. **Não mudaram:** `userEmails`, `contactRequests`, `sentRequests`, `contacts`, `blocks`, `conversations`, `messages`, `deletedUsers`. As cópias de `name` (pedidos, contatos, resumos) continuam presas a `users/{uid}/name`, que agora é igual ao perfil público.

**Publicação:** regras e app juntos (README §9). Versões antigas do app que fizerem "Complete seu cadastro" para uma conta que **já** tem perfil público seriam negadas (W1 antigo sem o perfil público); caso raro e aceitável em portfólio. Rollback: publicar a versão anterior das regras; `publicProfiles` fica inerte (o app antigo não lê).

## 14. STEP-PRF-02 (BR-PRF-002): foto compacta aplicada em `database.rules.json`

Implementado em 2026-12-18 (emulador: 213 testes passam). Única mudança: o gancho `"photo": { ".validate": false }` do §13 virou `«JPEG(20503)»` expandido (limite ajustado pela Q-DM-4 = B, no mesmo dia; o regex de base64 vale também com esse limite):

```
"photo": { ".validate": "newData.isString() && newData.val().length <= 20503 && newData.val().beginsWith('data:image/jpeg;base64,') && newData.val().matches(/^data:image\/jpeg;base64,[A-Za-z0-9+\/]+={0,2}$/)" }
```
(no JSON cada `\` é escrito `\\`.)

- **Dono, `updatedAt` e remoção:** nada novo. `.write` do nó já é só do dono; `$uid/.validate` já exige `updatedAt === now` em qualquer alteração, inclusive `photo = null` (remover sem `updatedAt` é negado, testado). `.validate` não roda em `null`, então remover passa pela regra do nó.
- **Leitura:** sem mudança; quem lê o nó lê a foto (dono, contatos nos dois lados, pedido pendente nos dois sentidos).
- **O regex** exige pelo menos um caractere base64 e no máximo dois `=` no fim; não garante que o conteúdo seja um JPEG de verdade (risco aceito nos requisitos §8). Executado no emulador com 20.503 caracteres sem problema.
- **Limite (Q-DM-4 = B):** 20.503 caracteres na data URL inteira = prefixo de 23 + base64 de um JPEG de 15 KiB (15.360 bytes); 20.504 é negado (testado).
- **Nome e foto em gravações independentes** (decisão do usuário, 2026-12-18; design D34): o W2 só com o nome e o W2f só com a foto passam cada um sozinho, em qualquer combinação de sucesso e falha; nenhuma regra mudou para isso (testado). Exceção: sem `publicProfiles/me`, o W2f sozinho é negado (o nó exige `name`); num "Salvar" só com a foto o app usa o W2f-c (cria o perfil com o nome de `users` e a foto no mesmo `update`, sem tocar em `users`); ver write-sets W2f.
- Rollback: publicar as regras do STEP-PRF-01; as fotos gravadas ficam no banco e continuam legíveis, mas não podem mais ser alteradas, só removidas junto com o nó (W30). Para voltar ao estado do PRF-01 de fato, o dono precisaria remover a foto antes.

## 15. STEP-ATT-01 (DM-12): imagens 1:1 aplicadas em `database.rules.json`

Implementado em 2026-12-18 (emulador: 232 testes passam, 17 novos no bloco "imagens (messages.image + attachments, STEP-ATT-01)"). Só o ramo `«DIRECT»`; o ramo de grupo do §7 entra com o passo 9. Notação: `N` = `newData.parent().parent().parent()`; `MSG` como no §8.

1. **`messages/$chatId/$messageId`** (`«MSG_SHAPE»` reduzido a texto e imagem; `.write` com `«CAN_SEND»` **sem mudança**):

```
".validate": "newData.hasChildren(['senderUid', 'type', 'createdAt']) && (newData.child('type').val() === 'text' ? (newData.hasChild('text') && !newData.hasChild('image')) : (newData.child('type').val() === 'image' && newData.hasChild('image') && N.child('attachments').child($chatId).child($messageId).exists()))"
"type": { ".validate": "newData.val() === 'text' || newData.val() === 'image'" }
"text": sem mudança (1–1000; vale para a legenda)
"image": {
  ".validate": "newData.hasChildren(['thumbnail', 'width', 'height'])",
  "thumbnail": «JPEG(6000)» com o regex,
  "width" / "height": «INT(1,1024)»,
  "$other": false
}
```

   - `text` deixou de ser obrigatório no nó; continua obrigatório para `type === 'text'`. Imagem sem legenda = sem `text` (nunca `''`, a regra nega texto vazio).
   - A existência do anexo é verificada só no estado novo: como a mensagem só é criada (`!data.exists()`) e o anexo só nasce junto com ela (item 2), "existe no estado novo" equivale a "gravado nesta operação".
   - Sem `editedAt`, `deletedAt`, `event`, `targetUid` (fase 3, MSG e grupos).

2. **Nó novo `attachments/$chatId/$messageId`** (sem regra em `attachments` nem em `attachments/$chatId`: a raiz e a lista são negadas):

```
".read":  mesma expressão de messages/$chatId/$messageId/.read (participante + «CANONICAL»; não exige contato nem ausência de bloqueio)
".write": "auth != null && newData.exists() && !data.exists() && !root.child('messages').child($chatId).child($messageId).exists() && N.child('messages').child($chatId).child($messageId).child('senderUid').val() === auth.uid && N.child('messages').child($chatId).child($messageId).child('type').val() === 'image'"
".validate": "«JPEG(200000)» com o regex"
```

   - Diferenças do rascunho do §7: o ramo de exclusão (W15, premissa V7) **não** entrou: hoje o anexo não pode ser apagado nem sobrescrito por ninguém (BR-ATT-004, "até lá, uma imagem enviada não pode ser apagada"). O regex de base64 também vale para a imagem completa (rodou no emulador com 200.000 caracteres sem erro).
   - Quem pode enviar (contato nos dois lados, sem bloqueio, sem conta excluída, `«ALIVE»`, chave canônica) é garantido pela regra da mensagem criada na mesma operação; a do anexo não repete `«CAN_SEND»`.
   - Leitura em conversa somente leitura ou bloqueada continua permitida (FR-ATT-006, BR-CON-002), como o histórico.

3. **`conversations/$uid/$chatId/.validate`** (`«PREVIEW_OK»`): a comparação da fase 1 `lastMessage === MSG.text` virou

```
newData.child('lastMessage').val() === (MSG.child('text').exists() ? MSG.child('text').val() : '')
```

   Para texto nada muda; para imagem, a prévia guarda a legenda ou `''`, e `lastMessageType === 'image'` (o rótulo "Foto" é do app, BA-5). Gravar "Foto" no resumo é negado.

**Não mudaram:** `users`, `publicProfiles`, `userEmails`, pedidos, `contacts`, `blocks`, `deletedUsers`, o `.read` e o `.write` de `messages`, o `.write` e os demais campos de `conversations`.

**Publicação:** Regras publicadas no projeto Firebase real (`teams-fc3ac`) em 2026-12-18, com a confirmação do usuário, antes do merge do app do STEP-ATT-01 (compatíveis com a versão atual do app). As regras podem ir antes do app ou junto (só acrescentam ramos). O STEP-ATT-02 (enviar) não muda as regras. Rollback: publicar a versão anterior; se já houver imagens, a imagem completa deixa de abrir (o anexo volta a ser negado pela raiz) e as mensagens continuam legíveis.

**Fase 3 (grupos):** aplicar o §7 completo (ramo de grupo na leitura do anexo com `joinedAt`/`leftAt`, W13 para até 20 membros). **MSG (apagar para todos):** acrescentar o ramo de exclusão do §7 e testar V7.

## 16. STEP-GRP-03 (DM-9): desenho fechado para `database.rules.json`

Revisão de 2026-12-25, conferida contra o `database.rules.json` atual (STEP-MSG-05, 298 testes) e os requisitos de group-chats §13 e message-and-conversation-management. **Substitui** os rascunhos de §6, §7 (ramo de grupo) e §8 onde diverge. **Não foi executado no emulador**: `dev-mobile-senior` expande as macros, aplica e escreve os testes de [rules-tests](rules-tests.md) §9.1; qualquer caso que não se comporte como abaixo volta para o `data-architect-nosql-senior` antes do merge.

**Entra neste passo:** `chats`, `chatMembers`, ramo de grupo de `messages` (criação de `text`, `image` e `system`; leitura por consulta e por id), `attachments` (leitura de grupo), `conversations` (ramo de grupo) e `hiddenMessages` (ramo de grupo). Aceita W12, W13 (grupo) e W20–W25 (as telas de W20–W25 são dos STEP-GRP-04/05, que não mudam regras).
**Não entra:** `«MSG_EDIT»` (STEP-MSG-02), `«MSG_DELETE_ALL»` e exclusão do anexo/V7 (STEP-MSG-03), `typing` (STEP-PRS-02), `chatReads` (STEP-PRS-03). `«PREVIEW_OK»` continua exigindo `MSG.createdAt === now` (o MSG-02 relaxa). Os campos `editedAt`/`deletedAt` continuam negados (`$other`).

Notação: `ME` = `root.child('chatMembers').child($chatId).child(auth.uid)`; `N` = `«NR(3)»` (raiz do estado novo a partir de `x/$a/$b`); `MN(u)` = `N.child('chatMembers').child($chatId).child(u)`; `MO(u)` = `root.child('chatMembers').child($chatId).child(u)`; `ACTIVE_ME` = `(ME.exists() && !ME.child('leftAt').exists())`; `GUARD_1_1` = a guarda 1:1 de hoje (`«DIRECT»` + `«IN_DIRECT(auth.uid)»` + `«CANONICAL»`), sem mudança.

### 16.1 Decisões deste passo

| # | Decisão | Por quê |
|---|---|---|
| G1 | `«NO_BLOCK_OWNER»` só no ramo 1:1 (§8). | FR-GRP-005: o envio em grupo não falha por bloqueio entre dois membros. As regras de leitura de grupo também não olham `blocks`. |
| G2 | Id de grupo validado na criação de `chats`: `$chatId.matches(/^[-A-Za-z0-9]{20}$/)` (`push().key` com `_` → `-`, `newGroupId()`). | Evita chaves lixo; tudo o mais do grupo depende de `chatMembers`, que só nasce com `chats`. |
| G3 | `chats/name` e o `name` da mensagem `groupRenamed`: 1–60 **sem espaço nas pontas** (BR-GRP-008). | O rascunho só tinha o tamanho. |
| G4 | **Sem rebaixar** (BR-GRP-012): `role` só muda de `member` para `admin`, exceto na criação e na (re)admissão, que gravam `member`. Promover quem tem `leftAt` é negado. | O rascunho deixava um admin gravar `member` num admin. |
| G5 | `«ADD_OK»` exige contato **nos dois lados** (como `«CAN_SEND»`), além dos dois sentidos de `blocks` e de `deletedUsers`. | Contato de um lado só é estado anômalo; mesmo critério do envio 1:1. |
| G6 | Mensagem `groupRenamed` guarda `name` (o novo nome, igual a `chats/name` no estado novo). Os outros eventos não têm `name`. | O histórico mostra "{ator} renomeou o grupo para "{nome}"" para **cada** renomeação; `chats/name` só tem o nome atual. É também a trilha de auditoria do nome (novo valor por evento, com autor e horário do servidor). Responde a P-GRP-D1 do design pelo lado dos dados (opção A, que mantém a BR-GRP-004 como está). |
| G7 | `targetUid` obrigatório em `memberAdded`, `memberRemoved`, `memberLeft`, `adminPromoted`; proibido em `groupCreated` e `groupRenamed`. Testado com `hasChild` **antes** de `child(T)`. | Evita `child(null)` na regra e mensagens de sistema ambíguas. |
| G8 | Quem escreve no resumo de **outro** membro precisa ser membro ativo no estado antigo (`ACTIVE_ME`) ou estar criando o grupo; o dono só escreve no próprio resumo de grupo se tem entrada em `chatMembers` no estado novo. | O rascunho aceitava qualquer entrada (inclusive de quem saiu) no `«WRITER_OK»`, e o dono de um resumo de grupo não era checado. W23 continua passando: no estado antigo quem sai ainda está ativo. |
| G9 | Leitura de grupo só pela forma `orderByChild('createdAt').startAt(«START»)[.endAt(leftAt)].limitToLast(≤ 100)`; paginação de membro ativo com `endAt(cursor, key)` livre. Quem saiu: só a janela que termina no `leftAt` (V6), com `limitToLast(100)` (Q-DM-5 = a, 2026-12-25). | Igualdade é a única comparação aceita em `query.startAt/endAt` (V6). |
| G10 | Mensagem de sistema: só criação, nunca alteração (não há `«MSG_EDIT»`/`«MSG_DELETE_ALL»` neste passo, e no MSG-02/03 os dois excluem `system`). "Apagar para mim" vale para ela (`hiddenMessages`, BR-MSG-007). | Q-MSG-1 = A. |
| G11 | `hiddenMessages` de grupo só para mensagem dentro da minha janela (`joinedAt` ≤ `createdAt` ≤ `leftAt`). | Sem a janela, a gravação revelaria se existe uma mensagem de id conhecido fora do período do membro. Custo nulo. |
| G13 | **Q-DM-8 = B (2026-12-25):** quem saiu não lê mais a lista `chatMembers/{g}`; lê **uma entrada por vez** (`chatMembers/{g}/{uid}`), só a própria e as de quem dividiu o grupo com ele (`joinedAt` do outro ≤ meu `leftAt` e, se o outro saiu, `leftAt` do outro ≥ meu `joinedAt`). Membro ativo continua lendo a lista inteira. `chats/{g}` não muda (quem saiu vê o nome atual, BR-GRP-011). | Minimização (LGPD): quem saiu não vê nome nem uid de quem entrou depois. As regras não filtram listas, por isso a leitura por id. |
| G12 | Limitações aceitas (regras não conseguem): a mensagem de sistema exige a mudança real, mas a mudança **não** exige a mensagem (o id é livre); 3–20 membros e "sempre um admin" (BR-GRP-010); promoção automática do W23 sem registro próprio (BR-GRP-004, exceção). O app sempre grava mudança e mensagem no mesmo `update`. | Sem `numChildren()` nem busca por valor nas regras. |

### 16.2 `chats/$chatId`

```jsonc
"chats": { "$chatId": {
  ".read":  "auth != null && !«DIRECT» && ME.exists()",                       // ativos e quem saiu (BR-GRP-011)
  ".write": "auth != null && «ALIVE» && !«DIRECT» && newData.exists() && (data.exists() ? «IS_ADMIN» : ($chatId.matches(/^[-A-Za-z0-9]{20}$/) && newData.child('createdBy').val() === auth.uid))",
  ".validate": "newData.hasChildren(['name','createdAt','createdBy']) && (data.exists() || «NR(2)».child('chatMembers').child($chatId).child(auth.uid).child('role').val() === 'admin')",
  "name":      { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 60 && !newData.val().beginsWith(' ') && !newData.val().endsWith(' ')" },
  "createdAt": { ".validate": "«CREATED_NOW»" },
  "createdBy": { ".validate": "data.exists() ? newData.val() === data.val() : newData.val() === auth.uid" },
  "$other":    { ".validate": false }                                          // sem photo (BR-GRP-009), sem updatedAt (§16.1 G6: o histórico do nome está nas mensagens)
}}
```

Sem `.read` em `chats` (raiz) e sem índice: o app lê `chats/{g}` por id.

### 16.3 `chatMembers/$chatId/$uid`

```jsonc
"chatMembers": { "$chatId": {
  ".read": "auth != null && !«DIRECT» && ACTIVE_ME",                      // lista inteira: só membro ativo (Q-DM-8 = B)
  "$uid": {
    ".read": "auth != null && !«DIRECT» && ME.exists() && (auth.uid === $uid || (data.exists() && data.child('joinedAt').val() <= ME.child('leftAt').val() && (!data.child('leftAt').exists() || data.child('leftAt').val() >= ME.child('joinedAt').val())))",   // quem saiu: a própria entrada e as de quem dividiu o grupo com ele (o ativo já lê pelo nó pai)
    ".write": "auth != null && «ALIVE» && !«DIRECT» && newData.exists() && («CREATING_GROUP(3)» || «IS_ADMIN» || (auth.uid === $uid && data.exists()))",
    ".validate": "newData.hasChildren(['role','joinedAt']) && («ADDING» ? «ADD_OK» : newData.child('joinedAt').val() === data.child('joinedAt').val())",
    "role":     { ".validate": "(newData.val() === 'admin' || newData.val() === 'member') && (newData.val() === data.val() || «CREATING_GROUP(4)» || («IS_ADMIN» && («ADDING_4» || (newData.val() === 'admin' && data.val() === 'member' && !newData.parent().child('leftAt').exists()))))" },
    "joinedAt": { ".validate": "newData.isNumber()" },
    "leftAt":   { ".validate": "newData.val() === now && !data.exists() && (auth.uid === $uid || «IS_ADMIN»)" },
    "name":     { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 60 && newData.val() === «NR(4)».child('users').child($uid).child('name').val()" },
    "$other":   { ".validate": false }
  }
}}
```

- `«ADDING»` = `(!data.exists() || (data.child('leftAt').exists() && !newData.child('leftAt').exists()))`; `«ADDING_4»` = a mesma expressão com `data.parent()`/`newData.parent()` (usada dentro de `role`).
- `«ADD_OK»` (BR-GRP-002, BR-GRP-006, Q20 = A; G5):

```
newData.child('joinedAt').val() === now && !newData.child('leftAt').exists()
&& ($uid === auth.uid
     ? («CREATING_GROUP(3)» && newData.child('role').val() === 'admin')
     : ((«CREATING_GROUP(3)» || «IS_ADMIN»)
        && newData.child('role').val() === 'member'
        && root.child('contacts').child(auth.uid).child($uid).exists()
        && root.child('contacts').child($uid).child(auth.uid).exists()
        && !root.child('blocks').child(auth.uid).child($uid).exists()
        && !root.child('blocks').child($uid).child(auth.uid).exists()
        && !root.child('deletedUsers').child($uid).exists()))
```

- O que o ramo "próprio" (`auth.uid === $uid && data.exists()`) permite: gravar o próprio `leftAt` (sair, W23) e o próprio `name` (W2, STEP-GRP-04; W30 apaga). Não permite readmitir-se (`«ADD_OK»` nega), mudar `joinedAt`, mudar o papel nem apagar a entrada.
- Remoção simultânea entre admins (BA-3 = A): `«IS_ADMIN»` lê o estado antigo, que já tem o `leftAt` de quem foi removido primeiro.
- `name` continua opcional: o app grava quando consegue ler `publicProfiles/{x}/name` (igual a `users/{x}/name` pela regra de §3). Sem a cópia, os contatos veem o perfil público e os não contatos veem "Membro do grupo" (BR-PRF-006, Q-GRP-3 = A).

- **Revisão de 2026-12-25 (implementação):** a leitura por id exige também `data.exists()` (reforço do MOB, aceito: uid sem entrada é negado de forma explícita, sem depender de `null <= número`).

### 16.4 `messages/$chatId` (ramo de grupo)

```jsonc
"messages": { "$chatId": {
  ".indexOn": ["createdAt"],                                                   // já existe
  ".read": "auth != null && query.orderByChild === 'createdAt' && query.limitToLast !== null && query.limitToLast <= 100 && («DIRECT» ? GUARD_1_1 : (ME.exists() && query.startAt === «START» && (!ME.child('leftAt').exists() || query.endAt === ME.child('leftAt').val())))",
  "$messageId": {
    ".read":  "auth != null && («DIRECT» ? GUARD_1_1 : (ME.exists() && (!data.exists() || (data.child('createdAt').val() >= ME.child('joinedAt').val() && (!ME.child('leftAt').exists() || data.child('createdAt').val() <= ME.child('leftAt').val())))))",
    ".write": "auth != null && !data.exists() && newData.exists() && («DIRECT» ? <«CAN_SEND» 1:1 de hoje, sem mudança> : («ALIVE» && (ACTIVE_ME || «CREATING_GROUP(3)»)))",
    ".validate": "newData.hasChildren(['senderUid','type','createdAt']) && «SHAPE_GRP03»",
    "senderUid": { ".validate": "newData.val() === auth.uid" },
    "type":      { ".validate": "newData.isString() && newData.val().matches(/^(text|image|system)$/)" },
    "text":      { ".validate": "<sem mudança: 1–1000>" },
    "createdAt": { ".validate": "newData.val() === now" },
    "image":     { <sem mudança> },
    "event":     { ".validate": "newData.isString() && newData.val().matches(/^(groupCreated|memberAdded|memberRemoved|memberLeft|groupRenamed|adminPromoted)$/)" },
    "targetUid": { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 128" },
    "name":      { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 60" },
    "$other":    { ".validate": false }
  }
}}
```

`«START»` = `(«CLEARED».exists() && «CLEARED».val() + 1 > ME.child('joinedAt').val() ? «CLEARED».val() + 1 : ME.child('joinedAt').val())`, com `«CLEARED»` = `root.child('conversations').child(auth.uid).child($chatId).child('clearedAt')` (como em §7). O 1:1 não muda: a regra não restringe `startAt`.

`«SHAPE_GRP03»` (sem `deletedAt`/`editedAt` até MSG-02/03):

```
newData.child('type').val() === 'text'
  ? (newData.hasChild('text') && !newData.hasChild('image') && !newData.hasChild('event') && !newData.hasChild('targetUid') && !newData.hasChild('name'))
  : newData.child('type').val() === 'image'
    ? (newData.hasChild('image') && !newData.hasChild('event') && !newData.hasChild('targetUid') && !newData.hasChild('name')
       && N.child('attachments').child($chatId).child($messageId).exists())                 // BR-ATT-003, sem mudança
    : (newData.child('type').val() === 'system' && !«DIRECT» && newData.hasChild('event')
       && !newData.hasChild('text') && !newData.hasChild('image') && «SYSTEM_EVENT_OK»)
```

`«SYSTEM_EVENT_OK»` (BR-GRP-004; G6, G7). `E` = `newData.child('event').val()`, `T` = `newData.child('targetUid').val()`, `HT` = `newData.hasChild('targetUid')`, `HN` = `newData.hasChild('name')`:

| `E` | Condição (todas com `&&`) |
|---|---|
| `groupCreated` | `!HT && !HN && «CREATING_GROUP(3)»` |
| `memberAdded` | `HT && !HN && T !== auth.uid && MN(T).child('joinedAt').val() === now && !MN(T).child('leftAt').exists()` |
| `memberRemoved` | `HT && !HN && T !== auth.uid && MO(T).exists() && !MO(T).child('leftAt').exists() && MN(T).child('leftAt').val() === now` |
| `memberLeft` | `HT && !HN && T === auth.uid && MN(T).child('leftAt').val() === now` |
| `groupRenamed` | `!HT && HN && newData.child('name').val() === N.child('chats').child($chatId).child('name').val() && N.child('chats').child($chatId).child('name').val() !== root.child('chats').child($chatId).child('name').val()` |
| `adminPromoted` | `HT && !HN && T !== auth.uid && MO(T).child('role').val() === 'member' && !MO(T).child('leftAt').exists() && MN(T).child('role').val() === 'admin'` |

Escrita como `(E === 'groupCreated' && …) || (E === 'memberAdded' && …) || …`. Quem pode fazer a mudança (admin para adicionar, remover, renomear e promover) já é exigido pelas regras de `chatMembers` e `chats` na mesma operação; aqui só se prende o evento à mudança real.

### 16.5 `attachments/$chatId/$messageId`

```
".read":  "auth != null && («DIRECT» ? GUARD_1_1 : (ME.exists() && root.child('messages').child($chatId).child($messageId).child('createdAt').val() >= ME.child('joinedAt').val() && (!ME.child('leftAt').exists() || root.child('messages').child($chatId).child($messageId).child('createdAt').val() <= ME.child('leftAt').val())))"
".write" e ".validate": sem mudança (a mensagem de imagem criada na mesma operação já exige membro ativo).
```

### 16.6 `conversations/$uid/$chatId` (ramo de grupo)

```
".write": "auth != null && («DIRECT»
   ? <expressão 1:1 de hoje, sem mudança, com «NO_BLOCK_OWNER»>
   : (auth.uid === $uid
       ? (!newData.exists() || («ALIVE» && N.child('chatMembers').child($chatId).child(auth.uid).exists()))
       : (newData.exists() && «ALIVE» && (ACTIVE_ME || «CREATING_GROUP(3)»)
          && N.child('chatMembers').child($chatId).child($uid).exists()
          && (!N.child('chatMembers').child($chatId).child($uid).child('leftAt').exists()
              || N.child('chatMembers').child($chatId).child($uid).child('leftAt').val() === now))))"
".validate": "<de hoje> && «NAME_KEEP_OK»"
"name": { ".validate": "newData.isString() && («DIRECT» ? <de hoje> : (newData.val() === «NR(4)».child('chats').child($chatId).child('name').val() && (auth.uid === $uid || newData.val() === data.val() || «IS_ADMIN» || «CREATING_GROUP(4)»)))" }
"email": { ".validate": "«DIRECT» && <de hoje>" }
```

- `«PREVIEW_OK»`, `«UNREAD_OK»` e `«OWNER_ONLY_OK»` (com `archivedAt`, `clearedAt`, `hiddenLastMessageId`) **sem mudança**: valem igual para grupo. Prévia de sistema = `lastMessageType: 'system'`, `lastMessage: ''`.
- `«NAME_KEEP_OK»` = `auth.uid === $uid || «DIRECT» || !data.child('name').exists() || newData.child('name').exists()`.
- Sem `«NO_BLOCK_OWNER»` no grupo (G1).

### 16.7 `hiddenMessages/$uid/$chatId/$messageId` (ramo de grupo)

Na regra de hoje, trocar `$chatId.contains('_') && ($chatId.beginsWith(auth.uid + '_') || $chatId.endsWith('_' + auth.uid))` por:

```
(«DIRECT» ? «IN_DIRECT(auth.uid)»
          : (ME.exists()
             && root.child('messages').child($chatId).child($messageId).child('createdAt').val() >= ME.child('joinedAt').val()
             && (!ME.child('leftAt').exists() || root.child('messages').child($chatId).child($messageId).child('createdAt').val() <= ME.child('leftAt').val())))
```

O resto (só criação, permanente, `«ALIVE»`, mensagem existente, nó inteiro só no W30) não muda. Vale para mensagens de sistema (BR-MSG-007). `hiddenLastMessageId` do resumo de grupo: sem mudança.

### 16.8 Índices

Nenhum novo. `messages/$chatId` já tem `.indexOn: ["createdAt"]`, que serve à consulta de grupo. `chats/{g}` e `chatMembers/{g}` são lidos por id/inteiros (≤ 20 ativos + quem saiu).

### 16.9 Publicação e rollback

- **Publicação:** Regras publicadas no projeto Firebase real (`teams-fc3ac`) em 2026-12-25, a pedido explícito do usuário, antes do merge do app do STEP-GRP-03 (compatíveis com a versão atual do app: só acrescentam os ramos de grupo). Rollback: publicar o `database.rules.json` do `master` anterior ao merge (git HEAD da publicação); como não há grupos no projeto real antes do STEP-GRP-04, nada a limpar.
- **Revisão de segurança da implementação (2026-12-25):** `database.rules.json` conferido contra §16.2–§16.7 e G1–G13; 377 testes passam (298 + 79). Desvios aceitos: leitura por id de `chatMembers` com `data.exists()` (§16.3); consulta aberta não é cancelada no emulador quando a janela muda, só para de receber (write-sets, "Mudança de janela com o chat aberto"); quem saiu sincroniza o nome do grupo no próprio resumo com o chat aberto. O script `scripts/dev/seed-group.mjs` grava como dono no emulador (sem passar pelas regras); as regras do W20–W25 são cobertas pelos testes.


- As regras só acrescentam ramos (ids sem `_` hoje são negados em tudo); o app atual continua funcionando. Podem ir antes do app ou junto, com a confirmação do usuário.
- Nenhum grupo existe no projeto real até o STEP-GRP-04 (o teste manual usa um grupo semeado **só no emulador**). Rollback: publicar as regras anteriores; nada a limpar.
- Tamanho estimado do JSON depois do passo: ~40–45 KB (hoje 22 KB), abaixo do limite de 256 KB.

## 17. Onda 15: como manter os três passos separáveis em `database.rules.json`

Revisão de 2026-12-26. STEP-MSG-02, STEP-PRS-02 e STEP-GRP-04 são feitos em paralelo por desenvolvedores diferentes e podem ser mergeados em qualquer ordem.

| Passo | Nós de `database.rules.json` que muda | Arquivo de testes |
|---|---|---|
| STEP-MSG-02 | `messages/$chatId/$messageId` (`.write`, `.validate`, `type`, `createdAt`, `editedAt` novo) e `conversations/$uid/$chatId/.validate` (só o trecho de `«PREVIEW_OK»`) | `rules-tests/edit.rules.test.mts` (novo) |
| STEP-PRS-02 | só o nó novo `typing` (raiz), inserido **logo depois de `presence`** | `rules-tests/typing.rules.test.mts` (novo) |
| STEP-GRP-04 | **nenhum** | `rules-tests/groups-create.rules.test.mts` (novo) |

- Os três passos não tocam as mesmas chaves do JSON. O único ponto de contato possível é a linha da vírgula entre nós vizinhos: o PRS-02 insere `typing` entre `presence` e `hiddenMessages` e não mexe em nenhum outro nó.
- **Testes em arquivos separados**, para os três não acrescentarem `describe` no fim de `database.rules.test.mts` (conflito certo). Cada arquivo novo usa um **namespace próprio do emulador** (`demo-teams-edit`, `demo-teams-typing`, `demo-teams-groups-create`), carregando o mesmo `database.rules.json`, como `premises.test.mts` já faz (o `node --test` roda os arquivos em paralelo). Helpers pequenos (seed, contas falsas) são copiados no arquivo; não extrair helpers comuns nesta onda (seria uma mudança no mesmo arquivo pelos três).
- Ordem de publicação: as regras de cada passo só acrescentam permissões e podem ir para o projeto real antes do app. **Exceção do PRS-02:** o app que grava `typing/c/me = null` no W11/W12/W13 **só pode ser publicado depois** das regras de `typing` (antes delas, essa linha nega o envio inteiro).
- Quem mergear depois roda `npm run test:rules` de novo sobre o `database.rules.json` já combinado.

## 18. STEP-MSG-02 (DM-11, W14): editar texto

**Publicação (onda 15):** Regras combinadas da onda 15 (STEP-MSG-02 + STEP-PRS-02; o STEP-GRP-04 não muda regras) publicadas no projeto Firebase real (`teams-fc3ac`) em 2026-12-26, a pedido do usuário, antes do merge do PR (só acrescentam permissões; o app atual continua funcionando). Rollback: publicar as regras do STEP-GRP-03 (`database.rules.json` do `master` em 06afb47).

Desenho de 2026-12-26; não executado no emulador.

**`messages/$chatId/$messageId`**

```
".write": "auth != null && newData.exists() && ((!data.exists() && <criação de hoje, sem mudança>) || «MSG_EDIT»)"
".validate": "newData.hasChildren(['senderUid','type','createdAt']) && «SHAPE_GRP03» && (data.exists() ? newData.child('editedAt').val() === now : !newData.hasChild('editedAt'))"
"type":      { ".validate": "<de hoje> && (!data.exists() || newData.val() === data.val())" }
"createdAt": { ".validate": "«CREATED_NOW»" }                     // hoje: newData.val() === now; na edição fica o original
"editedAt":  { ".validate": "newData.isNumber() && newData.val() === now" }
"senderUid": sem mudança (=== auth.uid; na edição o autor é auth, então fica igual)
```

`«MSG_EDIT»` (BR-MSG-001, 002, 006, 007):

```
data.exists()
&& data.child('senderUid').val() === auth.uid
&& data.child('type').val() === 'text'
&& !data.child('deletedAt').exists()                              // MSG-03: apagada não volta
&& now - data.child('createdAt').val() <= 900000                  // 15 min, relógio do servidor
&& «CAN_SEND»                                                     // 1:1: contato nos dois lados, sem bloqueio, outro sem deletedUsers, «ALIVE»; grupo: membro ativo, «ALIVE»
```

- O que o `.validate` garante na edição: só `text` (1–1000) muda; `editedAt === now` obrigatório (toda alteração é uma edição); `type`, `senderUid` e `createdAt` iguais aos originais; `image`, `event`, `targetUid`, `name` continuam proibidos em texto (`«SHAPE_GRP03»`); `deletedAt` continua negado (`$other`) até o MSG-03. Imagem, legenda e sistema não passam (`type === 'text'`).
- Quem saiu do grupo, ex-contato, bloqueado nos dois sentidos e conta excluída (BR-MSG-006, `«ALIVE»`) não editam: mesmo critério do envio.
- "Texto igual ao original" não é barrado pela regra (só renova `editedAt`); o app não grava (FR-MSG-002).

**`conversations/$uid/$chatId/.validate`, `«PREVIEW_OK»`:** na condição de mensagem nova, trocar `MSG.child('createdAt').val() === now` por

```
(MSG.child('createdAt').val() === now || «PREVIEW_REWRITE»)
«PREVIEW_REWRITE» = data.exists() && newData.child('lastMessageId').val() === data.child('lastMessageId').val() && MSG.child('editedAt').val() === now
```

- Reescrever a prévia só vale para a **mesma** mensagem que já é a última do resumo e só se ela foi editada **nesta operação**. As demais exigências continuam: espelho exato (texto, tipo, autor), `updatedAt` = `createdAt` original (ordem não muda), quem não é o dono só aponta para mensagem própria.
- `«UNREAD_OK»` **muda** (corrigido na revisão da implementação, 2026-12-26; o desenho original dizia que não mudava, o que forçaria +1 numa edição da última mensagem): no ramo de quem não é o dono, +1 só quando a prévia muda **e** `MSG.createdAt === now`; nos demais casos o contador fica igual. Para toda gravação aceita antes do passo o resultado é o mesmo (antes, prévia mudada já exigia mensagem nova em `«PREVIEW_OK»`); a única novidade é a reescrita da edição, que mantém o contador. MSG-03 herda a mesma expressão.
- `hiddenLastMessageId` não muda (a prévia continua escondida para quem a escondeu, BR-MSG-009).
- MSG-03 acrescenta `|| MSG.child('deletedAt').val() === now` dentro de `«PREVIEW_REWRITE»`: por isso a macro fica isolada.

Sem índice novo. Zod: `MessageSchema.editedAt = z.number().optional()`.

**Revisão de segurança da implementação (2026-12-26):** `database.rules.json` conferido contra este §18. Aceitos: a mudança de `«UNREAD_OK»` acima; `«CAN_SEND»` do `«MSG_EDIT»` = no 1:1 a mesma expressão do envio, no grupo membro ativo e `«ALIVE»` (sem o ramo de criação do grupo), o que cobre a Q-MSG-11 = A (sem edição em conversa somente leitura); `editedAt` validado como `=== now` no campo e exigido no nó em toda alteração.

## 19. STEP-PRS-02 (DM-10, W27): `typing`

**Publicação (onda 15):** Regras combinadas da onda 15 (STEP-MSG-02 + STEP-PRS-02; o STEP-GRP-04 não muda regras) publicadas no projeto Firebase real (`teams-fc3ac`) em 2026-12-26, a pedido do usuário, antes do merge do PR (só acrescentam permissões; o app atual continua funcionando). Rollback: publicar as regras do STEP-GRP-03 (`database.rules.json` do `master` em 06afb47).

Desenho de 2026-12-26; não executado no emulador. Substitui o rascunho de §9 para `typing`.

```jsonc
"typing": { "$chatId": {
  ".read": "auth != null && («DIRECT» ? GUARD_1_1 : ACTIVE_ME)",          // 1:1: os dois participantes; grupo: membros ativos, também quem eu bloqueei (S-PRS-4)
  "$uid": {
    ".write": "auth != null && auth.uid === $uid && (!newData.exists() || «CAN_SEND»)",   // apagar o próprio: sempre (envio, parar, onDisconnect, saída)
    ".validate": "newData.hasChildren(['startedAt','updatedAt'])",
    "startedAt": { ".validate": "newData.isNumber() && (newData.val() === now || newData.val() === data.val())" },   // ordem de início (S-PRS-3)
    "updatedAt": { ".validate": "newData.isNumber() && newData.val() === now" },
    "$other":    { ".validate": false }
  }
}}
```

- **`startedAt`** é novo em relação ao rascunho: S-PRS-3 pede os dois nomes "na ordem em que começaram a digitar", e quem abre o chat depois não tem como saber essa ordem só com `updatedAt` (que é renovado a cada 3 s). Custo: 1 número.
- Só quem pode enviar grava (`«CAN_SEND»`): bloqueado, ex-contato, quem saiu, conta excluída não aparecem digitando. Não depende de `privacySettings` (BR-PRS-005: "digitando" não pode ser desligado).
- Sem `.read` na raiz `typing`; sem índice (o nó do chat é lido inteiro, ≤ 20 entradas).
- Retenção: efêmero; some com `onDisconnect().remove()`, no envio e ao parar. Sem TTL no RTDB: entradas órfãs (raras) são ignoradas pelo app (write-sets W27). W30 (fase 4): `typing/{c}/me = null` para cada conversa.

**Revisão de segurança da implementação (2026-12-26):** conferido o `database.rules.json` do passo contra este desenho. Aceitos:
- `GUARD_1_1` = `«IN_DIRECT(auth.uid)»` + `«CANONICAL»` (a mesma guarda da leitura de `messages` 1:1); `ACTIVE_ME` = minha entrada em `chatMembers` existe e sem `leftAt`. A leitura não repete `«PEER» !== auth.uid`: `typing/alice_alice` fica legível por Alice, mas ninguém consegue gravar lá (a escrita exige `«CAN_SEND»`); sem efeito.
- O teste antigo do STEP-GRP-03 "W12 com `typing/G/bob = null`" passou de negado para aceito: é o comportamento novo esperado (§17).
- Os envios W11/W12/W13 só ganham a linha `typing/{c}/{me} = null`. **Publicação: regras antes do app** (o app novo com regras antigas tem todo envio negado).
- Teste a acrescentar antes do merge: gravar ou apagar o `typing` de **outro** uid (`typing/c/bob` por Alice, inclusive como linha `= null` dentro de um W11), negado.

## 20. STEP-GRP-04: sem mudança de regras nem de índices

**Publicação (onda 15):** Regras combinadas da onda 15 (STEP-MSG-02 + STEP-PRS-02; o STEP-GRP-04 não muda regras) publicadas no projeto Firebase real (`teams-fc3ac`) em 2026-12-26, a pedido do usuário, antes do merge do PR (só acrescentam permissões; o app atual continua funcionando). Rollback: publicar as regras do STEP-GRP-03 (`database.rules.json` do `master` em 06afb47).

Conferido em 2026-12-26 contra `database.rules.json` (STEP-GRP-03, publicado): W20 (criar), W23 (sair, inclusive último admin promovendo o mais antigo e último membro encerrando o grupo) e o W2 com `chatMembers/{g}/me/name` já são aceitos pelas regras de §16. "Dados do grupo" só lê `chats/{g}` e `chatMembers/{g}` (já liberados). O passo só acrescenta testes com os **mapas exatos do app** ([rules-tests](rules-tests.md) §9.2). Se algum desses testes falhar, o passo passa a ter mudança de regra e volta ao DADOS.

**Revisão da implementação (2026-12-26):** confirmado sem mudança em `database.rules.json`; 16 testes com os mapas exatos de `src/modules/groups/group.writes.ts` (W20, W23 com promoção do ativo de menor `joinedAt`, desempate pelo uid, último membro, parte de grupos do W2). Aceitos: cópia do nome do membro só quando o perfil público do contato foi lido (sem ela, a entrada fica sem `name` e a interface mostra "Membro do grupo"); W2 sem as cópias quando a leitura dos grupos ativos falha (write-sets W2); saída relendo os membros na confirmação e repetindo uma vez se negada.

## 21. Onda 16: ordem, arquivos e publicação

Revisão de 2026-12-26. **Validado num rascunho fora do repositório** (cópia do `database.rules.json` atual + as mudanças de §22 e §23 + 25 testes de sonda, emulador do Database com JDK 21): os 452 testes atuais e os 25 novos passam (477). A variante A da Q-DM-11 (§23) também foi rodada: só os casos que dependem da escolha mudam.

| Passo | Nós de `database.rules.json` que muda | Arquivo de testes (namespace próprio) |
|---|---|---|
| STEP-GRP-05 | **nenhum** (§24) | `rules-tests/groups-admin.rules.test.mts` (`demo-teams-groups-admin`) |
| STEP-MSG-03 | `messages/$chatId/$messageId` (`.write`, `.validate`, `deletedAt` novo), `attachments/$chatId/$messageId/.write`, `conversations/$uid/$chatId/.validate` (só `«PREVIEW_OK»`) | `rules-tests/delete.rules.test.mts` (`demo-teams-delete`) |
| STEP-PRS-03 | só o nó novo `chatReads` (raiz), inserido **logo depois de `typing`** | `rules-tests/reads.rules.test.mts` (`demo-teams-reads`) |

- **Ordem MSG-03 × PRS-03:** as chaves do JSON não se cruzam, então podem ser desenvolvidos em paralelo. **Merge: STEP-MSG-03 primeiro, STEP-PRS-03 depois** (ordem sequencial do índice §4.3; o MSG-03 mexe em regras existentes e é o de maior risco). Quem mergear depois roda `npm run test:rules` sobre o arquivo combinado. GRP-05 não muda regras e pode entrar em qualquer ordem, mas seus testes precisam passar **depois** do MSG-03 (que reestrutura o `.validate` de `messages`, onde ficam as mensagens de sistema).
- **MSG-02 → MSG-03:** sequenciais (mesma regra de `messages`); o §22 parte do texto do §18 já aplicado.
- **Publicação:** as mudanças da onda 16 só **acrescentam** permissões (nada aceito hoje passa a ser negado; conferido pelos 452 testes). O arquivo é cumulativo: publicar a onda 16 publica também a onda 15.
  - **PRS-03:** o app que grava `chatReads/c/me` no W17 **só pode ser publicado depois** das regras de `chatReads` (antes, a linha nega o W17 inteiro e o contador de não lidas deixa de zerar).
  - **MSG-03:** o app antes das regras só falharia ao apagar (sem regressão); publicar regras antes ou junto.
  - **Onda 15:** publicada. Conferido em 2026-12-26: as regras em vigor em `teams-fc3ac` são idênticas ao `database.rules.json` do `master` (onda 15). A onda 16 parte desse estado; nada da onda 15 a publicar antes.

## 22. STEP-MSG-03 (DM-11, W15, V7): apagar para todos

Desenho de 2026-12-26, validado no rascunho (§21). Substitui o rascunho `«MSG_DELETE_ALL»` de §7.

### 22.1 Decisões

| # | Decisão | Por quê |
|---|---|---|
| D1 | `«MSG_DELETE_ALL»` exige `«CAN_SEND»` (o mesmo do envio e da edição), não `«PARTICIPANT»` como no rascunho. | BR-MSG-013 (Q-MSG-11 = A): sem "Apagar para todos" em chat somente leitura (ex-contato, bloqueio, saí do grupo). `«ALIVE»` cobre a BR-MSG-006. |
| D2 | Tipos apagáveis em lista positiva: `text` ou `image`. | BR-MSG-007 (sistema nunca); um tipo futuro nasce negado. |
| D3 | Forma da apagada: só `senderUid`, `type`, `createdAt` (originais) e `deletedAt === now`; nada de `text`, `image`, `editedAt`, `event`, `targetUid`, `name`. Não se cria mensagem já apagada (`data.exists()`). Apagada não volta, não é editada, não é apagada de novo. | BR-MSG-003, S-MSG-2. |
| D4 | Imagem apagada **exige** o anexo ausente no estado final; o anexo só pode ser apagado se a mensagem de mesmo id recebe `deletedAt === now` na mesma operação e é `image` (premissa **V7 confirmada no rascunho**: a regra navega `newData.parent()` a partir do nó apagado). | BR-ATT-004: os dois juntos, nunca um sem o outro. |
| D5 | `«NO_STALE_PREVIEW»`: se o **meu** resumo (1:1 e grupo) ou o do **outro** (1:1) aponta para a mensagem apagada, ele precisa ficar com `lastMessageType: 'deleted'` na mesma operação. | BR-MSG-003 ("o conteúdo sai do banco"): sem isso, um app com a página defasada deixaria o texto apagado na prévia. Em grupo a regra não consegue listar os membros; ali vale o mapa do app (os envios atômicos garantem que todos os ativos apontam para a mesma última mensagem). |
| D6 | O contador de não lidas **não muda** ao apagar (`«UNREAD_OK»` do §18 já mantém). | A mensagem continua como um balão "Mensagem apagada"; quem não é o dono não consegue saber se o outro já a leu. Limitação técnica registrada (não há como decrementar com segurança). |
| D7 | `hiddenLastMessageId` e `hiddenMessages` não mudam. | BR-MSG-009: continua sem prévia para quem a escondeu. |

### 22.2 `messages/$chatId/$messageId`

**`.write`** — no ramo de alteração do §18, trocar

```
data.child('type').val() === 'text' && !data.child('deletedAt').exists() && now - data.child('createdAt').val() <= 900000
```
por
```
!data.child('deletedAt').exists() && (newData.child('deletedAt').exists()
   ? ((data.child('type').val() === 'text' || data.child('type').val() === 'image') && now - data.child('createdAt').val() <= 3600000)   // «MSG_DELETE_ALL», 60 min
   : (data.child('type').val() === 'text' && now - data.child('createdAt').val() <= 900000))                                         // «MSG_EDIT», 15 min
```
O resto do ramo (`data.exists() && senderUid === auth.uid && … && «CAN_SEND»`) não muda.

**`.validate`** — envolver a expressão atual depois de `hasChildren([...]) &&`:

```
newData.hasChildren(['senderUid','type','createdAt'])
&& (newData.hasChild('deletedAt')
     ? «DELETED_SHAPE»
     : (<«SHAPE_GRP03» de hoje> && (data.exists() ? newData.child('editedAt').val() === now : !newData.hasChild('editedAt'))))
```

`«DELETED_SHAPE»` (`N` = `newData.parent().parent().parent()`, `«PEER»` como em §1):
```
data.exists()
&& !newData.hasChild('text') && !newData.hasChild('image') && !newData.hasChild('editedAt')
&& !newData.hasChild('event') && !newData.hasChild('targetUid') && !newData.hasChild('name')
&& (newData.child('type').val() === 'image'
      ? !N.child('attachments').child($chatId).child($messageId).exists()
      : newData.child('type').val() === 'text')
&& «NO_STALE_PREVIEW»
```
`«NO_STALE_PREVIEW»`:
```
(N.child('conversations').child(auth.uid).child($chatId).child('lastMessageId').val() !== $messageId
   || N.child('conversations').child(auth.uid).child($chatId).child('lastMessageType').val() === 'deleted')
&& (!«DIRECT»
   || N.child('conversations').child(«PEER»).child($chatId).child('lastMessageId').val() !== $messageId
   || N.child('conversations').child(«PEER»).child($chatId).child('lastMessageType').val() === 'deleted')
```

**Filho novo** (antes de `$other`): `"deletedAt": { ".validate": "newData.isNumber() && newData.val() === now" }`.

`senderUid`, `type`, `createdAt`: sem mudança (já exigem autor, tipo igual e `createdAt` original). Leituras: sem mudança.

### 22.3 `attachments/$chatId/$messageId/.write`

```
auth != null && (newData.exists()
   ? (<criação de hoje, sem mudança>)
   : (N.child('messages').child($chatId).child($messageId).child('deletedAt').val() === now
      && root.child('messages').child($chatId).child($messageId).child('type').val() === 'image'))
```
O autor, o prazo e `«CAN_SEND»` vêm da regra da mensagem, que é avaliada porque ela muda na mesma operação. `.validate` não roda em exclusão. `.read`: sem mudança (anexo ausente = `null`).

### 22.4 `conversations/$uid/$chatId/.validate` (`«PREVIEW_OK»`)

1. `«PREVIEW_REWRITE»` (§18) ganha a exclusão: trocar `MSG.child('editedAt').val() === now` por `(MSG.child('editedAt').val() === now || MSG.child('deletedAt').val() === now)`.
2. A comparação de tipo e texto passa a ser:
```
(MSG.child('deletedAt').exists()
   ? (newData.child('lastMessageType').val() === 'deleted' && newData.child('lastMessage').val() === '')
   : (<comparação de hoje: tipo === MSG.type && lastMessage === (MSG.text existe ? MSG.text : '')>))
```
`«UNREAD_OK»`, `«OWNER_ONLY_OK»`, `«NAME_KEEP_OK»`: sem mudança. Sem índice novo.

### 22.5 Zod e app (resumo; detalhes em write-sets W15)

`MessageSchema.deletedAt = z.number().optional()`; mensagem com `deletedAt` = "Mensagem apagada" (ignorar `text`/`image` se vierem). `ConversationSchema.lastMessageType` já aceita `'deleted'`. **A14 obrigatória neste passo** (write-sets W14/W15).

## 23. STEP-PRS-03 (DM-10, W17 completo): `chatReads`

Desenho de 2026-12-26, validado no rascunho (§21). Substitui o rascunho de §9 para `chatReads`. **Q-DM-11 = B** (decisão do usuário, 2026-12-26; README §12): vale o texto abaixo. A variante A fica só como registro.

### 23.1 Decisões

| # | Decisão | Por quê |
|---|---|---|
| R1 | `privacySettings` **não muda** (dono e contatos nos dois lados). Para a BR-PRS-006 em grupo, o app usa a própria regra de `chatReads`: a leitura de `chatReads/g/u` é **negada** quando `u` (ou eu) desligou as confirmações; negado = "alguém desligou" → nenhuma ✓✓ no grupo. | As regras leem `privacySettings` de qualquer um, mesmo que o leitor não possa. Evita abrir `privacySettings` a qualquer logado (revelaria também `showPresence`) e evita copiar a preferência em `chatMembers` (cópia a sincronizar em até N grupos no W28). O que se revela aos membros é só o bit exigido pela BR-PRS-006. |
| R2 | Um valor por pessoa e conversa (`lastReadAt === now`), sobrescrito; sem histórico. | D5 (fonte única de "lido até"); minimização. |
| R3 | O W17 grava `chatReads` mesmo com as minhas confirmações desligadas; a reciprocidade é só na leitura. | Mais simples; ao religar, o efeito é o mesmo de gravar só na próxima leitura (qualquer leitura nova cobre as mensagens anteriores). |
| R4 | Leitura de outro uid só por id (`chatReads/c/u`); sem `.read` em `chatReads/c` nem na raiz. No 1:1, só o `$uid` do outro participante. | Regras não filtram; o app abre um listener por membro (A24). |
| R5 | (Q-DM-11 = B, decidida em 2026-12-26) Ler e gravar o `lastReadAt` de outros só em chat em que posso enviar (`«CAN_SEND»`; grupo: membro ativo). O dono sempre lê e apaga o próprio. | Bloqueio, contato removido e saída do grupo param de expor quando a pessoa lê, como a presença (§9 dos requisitos de PRS). |

### 23.2 Regra

```jsonc
"chatReads": { "$chatId": { "$uid": {
  ".read":  "auth != null && (auth.uid === $uid || («RR_GATE» && («DIRECT» ? $uid === «PEER» : true) && root.child('privacySettings').child($uid).child('showReadReceipts').val() !== false && root.child('privacySettings').child(auth.uid).child('showReadReceipts').val() !== false))",
  ".write": "auth != null && auth.uid === $uid && (!newData.exists() || «RR_WRITE»)",   // apagar o próprio: sempre (W30)
  ".validate": "newData.hasChildren(['lastReadAt'])",
  "lastReadAt": { ".validate": "newData.isNumber() && newData.val() === now" },
  "$other": { ".validate": false }
}}}
```
- **Variante B (recomendada):** `«RR_GATE»` = o `«CAN_SEND»` sem `«ALIVE»` (1:1: guarda canônica, contato nos dois lados, sem bloqueio nos dois sentidos, outro sem `deletedUsers`; grupo: `ACTIVE_ME`); `«RR_WRITE»` = `«CAN_SEND»` (o mesmo texto do `.write` de `typing`, §19).
- **Variante A:** `«RR_GATE»` = `(«DIRECT» ? GUARD_1_1 : ME.exists())` (participou: histórico); `«RR_WRITE»` = `«ALIVE» && «RR_GATE»`.
- No emulador: um listener aberto em `chatReads/c/alice` é **cancelado na hora** quando Alice desliga as confirmações (testado no rascunho), como em `presence`.
- Sem índice. Retenção: enquanto a conversa existir; W30 já apaga `chatReads/{c}/me` (anonimização do comportamento).

## 24. STEP-GRP-05: sem mudança de regras nem de índices

Conferido em 2026-12-26 contra o `database.rules.json` atual (onda 15) e repetido no rascunho com as mudanças de §22 e §23: W21, W22, W24 e W25 são aceitos pelas regras de §16 sem mudança.

| Operação | O que a regra já garante | Só no app |
|---|---|---|
| W21 adicionar / readmitir | admin ativo (estado antigo); contato nos dois lados; sem bloqueio em nenhum sentido; conta não excluída; `role: 'member'`; `joinedAt === now`; readmissão tira `leftAt` (nó inteiro); `memberAdded` preso à entrada nova; resumo e nome do grupo no resumo do novo membro; quem já é ativo: negado (muda `joinedAt`) | até 20 membros ativos (BR-GRP-001/010, sem `numChildren()`); não oferecer quem já é membro, bloqueados e não contatos |
| W22 remover | admin ativo; `leftAt === now` só uma vez; `memberRemoved` com alvo ≠ eu e ativo no estado antigo; resumo do removido só com a mensagem da própria remoção; segunda remoção simultânea negada (BA-3) | "Você não é mais administrador."; mínimo de membros (Q-DM-13) |
| W24 renomear | admin ativo; nome 1–60 sem espaço nas pontas; `groupRenamed` exige nome diferente e `name` igual ao novo; `name` dos resumos só por admin e igual a `chats/g/name` | "Salvar" desabilitado com o mesmo nome |
| W25 promover | admin ativo; só `member` → `admin` de membro sem `leftAt`; `adminPromoted` preso à mudança; sem rebaixar (BR-GRP-012) | sem opção para quem já é admin ou saiu |

- Corridas (todas negadas pela regra; o app relê e decide a mensagem): ver write-sets W21–W25.
- Limitações aceitas (G12): os limites 3–20 e "sempre um admin" ficam no app; a regra não exige que a mudança venha com a mensagem de sistema (o app grava as duas no mesmo `update`).
- Se algum teste de §9.3 do rules-tests falhar, o passo passa a ter mudança de regra e volta ao DADOS.

## 25. Fase 4 (DM-14): visão geral e validação

Desenho de 2026-12-27 para STEP-DEL-01 a 03 (account-deletion §13; Q-DEL-1 a 7 = A, A, A, A, B, A, A). **Validado num rascunho fora do repositório** (cópia do `database.rules.json` do `master` 7ca5caa + as mudanças de §26 e §27, gerada por script; emulador do Database com JDK 21):
- só com §26 (DEL-01): os testes atuais passam, exceto o único que deve mudar (`should deny reading or writing the deletedUsers marker from the app until phase 4`, que exige `.read` negado);
- com §26 + §27 (DEL-02): os testes atuais (mesma exceção) + 22 testes de sonda do W30 passam (583 no total, 582 + o que muda); o W30 com 500 contatos (2.531 caminhos) passou em ~0,6 s no emulador;
- premissas novas V8–V10 confirmadas numa sonda própria (README §10.1);
- Q-DM-14 = A (sobras apagadas pelo dono da lista): 1 teste de sonda a mais, passa sem mudar regra (23 na sonda).

| Passo | Nós de `database.rules.json` que mudam | Arquivo de testes (namespace) |
|---|---|---|
| STEP-DEL-01 | os 19 `.read` existentes (+ `«ALIVE»`) e `deletedUsers/$uid/.read` | `rules-tests/deleted.rules.test.mts` (`demo-teams-deleted`) + ajuste de 1 teste em `database.rules.test.mts` |
| STEP-DEL-02 | `deletedUsers/$uid` (`.write`, `.validate`); `.write` novo no nó pai de `contacts/$uid`, `contactRequests/$toUid`, `sentRequests/$fromUid`, `blocks/$uid`, `conversations/$uid`; `conversations/$uid/$chatId/.write` (ramo 1:1 de quem não é o dono) | `rules-tests/account-deletion.rules.test.mts` (`demo-teams-account-deletion`) |
| STEP-DEL-03 | **nenhum** (§28) | nenhum novo (as consultas já são cobertas) |

Os dois primeiros são sequenciais (mesmo arquivo). O DEL-01 só **restringe** leituras de um uid com marcador, que ninguém consegue gravar até o DEL-02: publicar não muda nada para os usuários atuais. O DEL-02 só **acrescenta** permissões que exigem o marcador no estado novo.

## 26. STEP-DEL-01: leitura do marcador e BR-DEL-011

**1. `deletedUsers/$uid/.read`** (N-DEL-2; hoje `false`):
```jsonc
"deletedUsers": { "$uid": {
  ".read":  "auth != null && (auth.uid === $uid || «ALIVE»)",   // qualquer logado vivo; o marcado só o próprio (BR-DEL-011, BR-DEL-012/013)
  ".write": false,                                               // abre no DEL-02 (§27)
  ".validate": "newData.hasChildren(['deletedAt'])",             // sem mudança neste passo
  "deletedAt": { ".validate": "newData.val() === now" },
  "$other": { ".validate": false }
}}
```
Sem `.read` em `deletedUsers` (a lista não é legível: ninguém enumera contas excluídas). A cláusula `auth.uid === $uid` já entra aqui porque é a exceção da BR-DEL-011; só tem efeito a partir do DEL-02.

**2. BR-DEL-011 (Q-DEL-2 = A):** em **todos** os 19 `.read` atuais, `«ALIVE»` logo depois de `auth != null`:
```
"<regra atual>"  →  "auth != null && «ALIVE» && <resto da regra atual>"
userEmails/$emailKey: "auth != null"  →  "auth != null && «ALIVE»"
```
Lista fechada (conferida por script contra o `master`): `users/$uid`, `publicProfiles/$uid`, `userEmails/$emailKey`, `contactRequests/$toUid`, `sentRequests/$fromUid`, `contacts/$uid`, `blocks/$uid`, `conversations/$uid`, `chats/$chatId`, `chatMembers/$chatId`, `chatMembers/$chatId/$uid`, `messages/$chatId` (consulta), `messages/$chatId/$messageId`, `attachments/$chatId/$messageId`, `presence/$uid`, `typing/$chatId`, `chatReads/$chatId/$uid`, `hiddenMessages/$uid`, `privacySettings/$uid`. Raiz continua `false`. Nó novo em passo futuro: nasce com `«ALIVE»` no `.read`.

- Para quem não tem marcador a cláusula é sempre verdadeira: nenhuma leitura atual muda (provado pela suíte atual no rascunho, §25). Nas consultas de `messages`, a cláusula não interfere em `query.*`.
- **Efeito nos listeners (V10):** quando o marcador aparece, todo listener aberto pelo uid marcado é cancelado na hora com `permission_denied` (inclusive os de outro aparelho). O app trata isso (write-sets "Conta excluída no app").
- **Gravações:** nada muda. `«ALIVE»` já está em toda criação/alteração; o marcado ainda pode **apagar** entradas próprias (exclusões do dono não exigem `«ALIVE»`), o que só serve à limpeza.
- Rollback: publicar o `database.rules.json` anterior (sem perda de dados).

## 27. STEP-DEL-02: W30 nas regras

**1. Marcador** (só junto com a limpeza das listas próprias, na mesma operação):
```jsonc
"deletedUsers": { "$uid": {
  ".read":  "(igual ao §26)",
  ".write": "auth != null && auth.uid === $uid && !data.exists() && newData.exists()",   // só o próprio, uma vez; nunca apagado nem regravado
  ".validate": "newData.hasChildren(['deletedAt'])
    && !«NR(2)».child('users').child($uid).exists()
    && !«NR(2)».child('publicProfiles').child($uid).exists()
    && !«NR(2)».child('userEmails').child(auth.token.email.toLowerCase().replace('.', ',')).exists()
    && !«NR(2)».child('contacts').child($uid).exists()
    && !«NR(2)».child('contactRequests').child($uid).exists()
    && !«NR(2)».child('sentRequests').child($uid).exists()
    && !«NR(2)».child('blocks').child($uid).exists()
    && !«NR(2)».child('conversations').child($uid).exists()
    && !«NR(2)».child('hiddenMessages').child($uid).exists()
    && !«NR(2)».child('presence').child($uid).exists()
    && !«NR(2)».child('privacySettings').child($uid).exists()",
  "deletedAt": { ".validate": "newData.val() === now" },
  "$other": { ".validate": false }
}}
```
Garante que nenhuma lista própria sobra (as regras não enumeram, mas conseguem exigir o nó inteiro ausente). Consequência útil: depois do marcador, o "outro lado" de qualquer par que o W30 não alcançou (corrida) pode sempre ser apagado pelo dono da outra lista com as regras atuais (write-sets "Limpeza tardia"). É o que a Q-DM-14 = A (2026-12-27) usa: **nenhuma regra nova** para o dono apagar a sobra (confirmado no rascunho; terceiro continua negado). Terceiro (`auth.uid !== $uid`) nunca grava.

**2. Listas próprias inteiras** (nó pai; hoje não existe `.write` nesses nós). Mesmo padrão de `hiddenMessages/$uid` (já em produção):
```jsonc
"contacts":        { "$uid":     { ".write": "auth != null && auth.uid === $uid && !newData.exists() && «NR(2)».child('deletedUsers').child(auth.uid).exists()", … } },
"contactRequests": { "$toUid":   { ".write": "auth != null && auth.uid === $toUid && !newData.exists() && «NR(2)».child('deletedUsers').child(auth.uid).exists()", … } },
"sentRequests":    { "$fromUid": { ".write": "auth != null && auth.uid === $fromUid && !newData.exists() && «NR(2)».child('deletedUsers').child(auth.uid).exists()", … } },
"blocks":          { "$uid":     { ".write": "auth != null && auth.uid === $uid && !newData.exists() && «NR(2)».child('deletedUsers').child(auth.uid).exists()", … } },
"conversations":   { "$uid":     { ".write": "auth != null && auth.uid === $uid && !newData.exists() && «NR(2)».child('deletedUsers').child(auth.uid).exists()", … } }
```
Só apagar a lista inteira e só com o marcador no estado novo (mesma operação; depois, "Concluir exclusão" não precisa). Fora da exclusão de conta, nada muda: as entradas continuam só pelos ramos de par de §4 e §5 (resolve as notas de §4 e §5 sobre "nó pai na fase 4"). Por que nó pai e não entrada por entrada: apaga também o que chegou entre a leitura das listas e o W30 (pedido novo, aceite cruzado), o que o validate do marcador exige.

**3. Anonimização do resumo 1:1 do outro** (`conversations/$uid/$chatId/.write`, ramo `«DIRECT»` de quem não é o dono). Substitui a exceção prevista em §8 para `«NO_BLOCK_OWNER»`:
```
antes: (newData.exists() && «ALIVE» && «PEER» === $uid && «NO_BLOCK_OWNER»)
depois: («PEER» === $uid && (
          (newData.exists() && «ALIVE» && «NO_BLOCK_OWNER»)                                   // envio, como hoje
          || («NR(3)».child('deletedUsers').child(auth.uid).exists()                          // W30
              && (newData.exists() ? (!newData.child('name').exists() && !newData.child('email').exists())
                                   : !data.exists()))))
```
- Com o marcador no estado novo, o excluído só pode **tirar** `name` e `email` do resumo do outro, inclusive com bloqueio em qualquer sentido. O `.validate` do nó continua valendo: prévia, contador, `archivedAt`, `clearedAt` e `hiddenLastMessageId` do dono não mudam (testado). Não pode apagar o resumo nem gravar um nome.
- `!data.exists()`: gravar `null` num resumo que não existe (o outro já excluiu a conta, ou nunca teve resumo). Sem esse ramo o W30 inteiro seria negado (V8). É uma operação sem efeito.
- O ramo de grupo não muda (o W30 não toca nos resumos de grupo dos outros).

**4. Sem mudança (conferido no rascunho):**

| Caminho do W30 | Regra que já aceita |
|---|---|
| `users/me`, `publicProfiles/me`, `userEmails/key`, `presence/me`, `privacySettings/me` `= null` | `.write` do dono, exclusão sem `«ALIVE»` |
| `hiddenMessages/me = null` | nó pai com marcador no estado novo (STEP-MSG-01) |
| `contacts/{c}/me`, `contactRequests/{t}/me`, `sentRequests/{r}/me` `= null` | ramos de par: o lado do excluído some na mesma operação (§4, §5) |
| `chatReads/{c}/me`, `typing/{c}/me` `= null` | o dono apaga sempre |
| `chatMembers/g/me/leftAt = now`, `chatMembers/g/me/name = null` | ramo "próprio" (`«ALIVE»` vale no estado antigo); `leftAt` **não exige** mensagem de sistema (BR-GRP-007) |
| `chatMembers/g/y/role = 'admin'` | admin ativo no estado antigo promove membro sem `leftAt`; não exige `adminPromoted` (S-DEL-5) |

`chats/g/createdBy`, `messages/*/senderUid`, `targetUid` e `lastSenderUid` ficam (só o uid, pseudônimo; necessários para o histórico, Q8).

**Fora das regras (limitação aceita):** as regras não conseguem exigir que o W30 inclua as entradas nas listas dos outros, a saída de todos os grupos, a promoção nem a anonimização (não enumeram filhos). O app monta o mapa a partir das próprias listas; o que faltar é tratado pela limpeza tardia e pela exibição do marcador (write-sets).

## 28. STEP-DEL-03: sem mudança de regras

A exportação usa só leituras que o usuário vivo já tem (write-sets W31): listas próprias, `hiddenMessages/me` inteiro, `chats/g`, `chatMembers/g` (ativo: lista; quem saiu: por id), `publicProfiles` de contatos, `deletedUsers/{autor}` e as consultas paginadas de `messages` (1:1 a partir de `clearedAt + 1`; grupo ativo com `startAt === max(joinedAt, clearedAt + 1)`; grupo de que saiu só `endAt(leftAt).limitToLast(100)`, que coincide com a Q-DEL-6 = A). Nenhuma leitura de `attachments` (Q-DEL-5 = B). Rollback do passo: só o código.

---

## 29. Fase 5 (DM-15): área social — visão geral

Desenho de 2026-12-28 para STEP-SOC-01 a 09 ([social](../requirements/social/README.md) §13). **Só documento: não aplicado em `database.rules.json` e não executado no emulador** (premissas novas V11–V15 em §39.3, a provar no primeiro passo que as usa). Cada passo acrescenta só nós novos (ou campos novos num nó novo da fase 5) e uma linha no `.validate` do marcador `deletedUsers` (§39.1); nenhuma regra das fases 1–4 muda além dessa linha.

| Passo | Nós novos em `database.rules.json` | Linha nova no `.validate` do marcador | Testes (arquivo, namespace) |
|---|---|---|---|
| SOC-01 | `socialProfiles` | `socialProfiles` | `rules-tests/social-profile.rules.test.mts` (`demo-teams-social-profile`) |
| SOC-02 | `scraps`, `socialOut/$uid/scraps`, `socialRate/$uid/scrap` | `scraps`, `socialOut`, `socialRate` | `social-scraps.rules.test.mts` (`demo-teams-social-scraps`) |
| SOC-03 | `testimonialsPending`, `testimonialsApproved`, `socialOut/$uid/testimonials` | `testimonialsPending`, `testimonialsApproved` | `social-testimonials.rules.test.mts` |
| SOC-04 | `posts`, `postPhotos`, `postPreviews`, `photoCounts`, `feed`, `socialRate/$uid/post` | `posts`, `postPhotos`, `postPreviews`, `photoCounts`, `feed` | `social-posts.rules.test.mts` |
| SOC-05 | `likes`, `posts/$uid/$postId/likeCount/.write`, `socialOut/$uid/likes` | `likes` | `social-likes.rules.test.mts` |
| SOC-06 | `comments`, campos `lastCommentId`, `lastCommentAt`, `lastRemovedCommentId` e `commentCount/.write` em `posts`, `socialOut/$uid/comments`, `socialRate/$uid/comment` | `comments` | `social-comments.rules.test.mts` |
| SOC-07 | **nenhum** (a leitura do álbum já entra no SOC-04) | — | nenhum (testes unitários do app) |
| SOC-08 | `visitSettings`, `visits`, `socialOut/$uid/visits` | `visitSettings`, `visits` | `social-visits.rules.test.mts` |
| SOC-09 | `reports`, `reportCopies`, `socialOut/$uid/reports` | `reportCopies` (Q-SOC-1 = C, §38.3) | `social-reports.rules.test.mts` |

`socialOut` e `socialRate` nascem no primeiro passo que os usa (SOC-02, ou SOC-08 se for publicado antes); os passos seguintes só acrescentam um ramo. Os dois nós têm `"$other": { ".validate": false }`, então um ramo ainda não publicado é negado.

### 29.1 Decisões

| # | Decisão | Por quê |
|---|---|---|
| D-SOC-1 | **Novidades por fan-out na escrita**: a postagem grava `feed/{leitor}/{postId}` para o autor e para cada contato atual na mesma operação. **A S-SOC-4 vale.** | Ler sob demanda exigiria uma consulta por contato a cada abertura (500 contatos = 500 consultas) e uma junção no aparelho; com fan-out, a primeira página é 1 consulta de 20 entradas (~2 KB). A escrita cresce (~80 B por contato; 500 contatos ≈ 40 KB), mas acontece no máximo a cada 30 s por pessoa. A regra só aceita a entrada junto com a postagem nova e só para contatos atuais: quem vira contato depois não recebe as antigas (vê no perfil). |
| D-SOC-2 | Depoimentos em **dois nós**: `testimonialsPending` (só dono e autor) e `testimonialsApproved` (contatos do dono). Aprovar = mover; editar aprovado = mover de volta. | As regras não são filtros: com um nó só e `status`, quem lê a lista leria os pendentes. A aprovação compara texto e `updatedAt` com o pendente do estado antigo, o que resolve o "editado enquanto o dono aprova" (§9 dos requisitos). |
| D-SOC-3 | **Índice "o que eu escrevi" `socialOut/{uid}`** (recados, depoimentos, curtidas, comentários, visitas, denúncias), sem `.write` no nó nem nos ramos: cada entrada só é apagada se o conteúdo que ela aponta não existe no estado novo. O conteúdo só é criado junto com a entrada. | Garante **pelas regras** a BR-SOC-014 para o que o usuário escreveu nos perfis e postagens dos outros: o marcador exige `socialOut/me` ausente, e cada entrada só sai se o conteúdo saiu. Entradas "soltas" (o dono do perfil apagou o recado) são inofensivas e saem sozinhas. |
| D-SOC-4 | Postagem sem imagem dentro: `posts` (texto, tamanho da foto, contadores), `postPreviews` (prévia ≤ 40 KiB + `createdAt`), `postPhotos` (foto completa ≤ 150 KB). | Listas (perfil, Novidades) baixam só texto; a prévia é lida por id e guardada no aparelho (imutável, S-SOC-3); o álbum (SOC-07) é a consulta de `postPreviews`, sem gravação própria (BR-SOC-009). |
| D-SOC-5 | **Contadores exatos com "uma mudança por operação"**: `photoCounts.lastPostId`, `posts.lastCommentId` / `lastRemovedCommentId`, `socialRate.*.id`. | A regra não conta filhos; o id gravado no mesmo update diz **qual** item mudou, e o item só muda se o id bate. Assim `+1`/`−1` não podem ser forjados nem duplicados. Curtida: a chave é o uid de quem curte, então basta comparar com `auth.uid`. |
| D-SOC-6 | Nome copiado (`authorName`) em recados, depoimentos, comentários e curtidas, **não** em postagens. Cópia do momento da escrita, sem sincronizar (Q-DM-16 = A, 2026-12-29). | Quem lê uma postagem é sempre contato do autor e já lê `publicProfiles` (BR-SOC-001); os outros itens são lidos por não contatos do autor (8A). |
| D-SOC-7 | Bloqueio entre terceiros (Carol bloqueou Bruno; o recado de Bruno no perfil de Ana) é escondido **pelo app**. As regras garantem: bloqueado não lê o perfil, as postagens nem as listas de quem o bloqueou (ou de quem ele bloqueou), e não grava nada entre os dois. | Regras não filtram listas (§10). Risco aceito: um app modificado de Carol ainda baixaria o recado de Bruno no perfil de Ana (Q-DM-18 = A, 2026-12-29). **Limite (revisão do SOC-02, 2026-12-29):** o app só sabe quem **eu** bloqueei (`blocks/me`); `blocks/{outro}` não é legível por mim (o bloqueado não é avisado, Q-DM-2). Então, se Bruno bloqueou Carol, o app de Carol continua mostrando os itens de Bruno nos perfis de terceiros. Aceito (Q-DM-19 = A, 2026-12-29; BR-SOC-012 ajustada): o app esconde só os itens de quem eu bloqueei. |
| D-SOC-8 | Exclusões físicas (sem `deletedAt`) para todo conteúdo social. | Os requisitos pedem "some para todos" e a 10A apaga tudo na exclusão de conta. Sem servidor não há trilha de auditoria confiável (README §5). |
| D-SOC-9 | Intervalos mínimos (10 s, 30 s, 5 s) em `socialRate/{uid}`, que só pode ser apagado com o marcador. | Se o dono pudesse apagar, zeraria o intervalo em duas operações. |
| D-SOC-10 | Gravar `null` num item social que não existe é sempre aceito. | V8: sem isso, W30 e limpezas que encontram um item já apagado (corrida) seriam negados inteiros. Não tem efeito. |
| D-SOC-11 | `visitSettings` separado de `privacySettings`. | `privacySettings` é legível pelos contatos; a escolha de compartilhar visitas não precisa ser (a regra lê por eles). E o SOC-08 fica independente do PRS. |
| D-SOC-12 | Denúncias por autor denunciado, em duas metades com a mesma chave: `reports/{autor}/{id}` (só tipo, motivo e data: o que fica) e `reportCopies/{autor}/{id}` (denunciante, dono, ids do conteúdo e cópia: o que a exclusão apaga). Leitura negada a todos. | Q-SOC-1 = C (2026-12-29): o denunciado excluído apaga `reportCopies/me` inteiro **sem ler** (não descobre quem o denunciou); o denunciante acha as próprias pelo `socialOut` e apaga cada cópia. Nenhum lado apaga campo a campo (§38.3). |
| D-SOC-13 | Sem `schemaVersion` e sem `updatedAt` nos itens imutáveis (recado, comentário, curtida, entrada do feed, visita). | Mesmo padrão do projeto: campos novos opcionais + Zod tolerante (README §9); item imutável tem `createdAt` como único carimbo. |

## 30. Macros novas (fase 5)

Constantes: 10 s = `10000`, 5 s = `5000`, 30 s = `30000`, 1 h = `3600000`. Prévia 40 KiB = `54639` caracteres (23 do prefixo + base64 de 40.960 bytes, como na Q-DM-4); foto completa = `200000` (BR-ATT-002).

| Macro | Expressão | Uso |
|---|---|---|
| `«CONTACTS(a,b)»` | `(root.child('contacts').child(a).child(b).exists() && root.child('contacts').child(b).child(a).exists())` | Contato mútuo (estado antigo). |
| `«NO_BLOCK(a,b)»` | `(!root.child('blocks').child(a).child(b).exists() && !root.child('blocks').child(b).child(a).exists())` | Redundante com `«BLOCK_CLEAN»` (bloqueio ⇒ sem contato), mas explícito por ser a BR-SOC-012. |
| `«SOC_VIEW(o)»` | `(auth.uid === o \|\| («CONTACTS(auth.uid,o)» && «NO_BLOCK(auth.uid,o)»))` | BR-SOC-001. Sempre depois de `auth != null && «ALIVE»` (BR-DEL-011). Conta excluída: o W30 apaga os dois lados de `contacts`, então cai sozinha. |
| `«SOC_PEER(o)»` | `(auth.uid !== o && «ALIVE» && «CONTACTS(auth.uid,o)» && «NO_BLOCK(auth.uid,o)»)` | Escrever no perfil de outro (recado, depoimento, visita; S-SOC-1). |
| `«MARKED(n)»` | `«NR(n)».child('deletedUsers').child(auth.uid).exists()` | Operação W30 (o marcador é gravado nela). |
| `«TEXT(max)»` | `newData.isString() && newData.val().length >= 1 && newData.val().length <= max && !newData.val().beginsWith(' ') && !newData.val().endsWith(' ')` | Textos (UTF-16, L-DLV-4; quebra de linha e tab nas pontas só no Zod). |
| `«MY_NAME»` | `root.child('users').child(auth.uid).child('name').val()` | Cópia do nome (= `publicProfiles/name`, README §7). |
| `«B64»` | `newData.val().matches(/^data:image\/jpeg;base64,[A-Za-z0-9+\/]+={0,2}$/)` | Junto de `«JPEG(max)»`. |

Profundidades (`«NR(n)»`, §11): `socialProfiles/$uid`, `photoCounts/$uid`, `visitSettings/$uid` = 2; `scraps/$o/$id`, `testimonials*/$o/$a`, `posts/$uid/$postId`, `postPhotos/…`, `postPreviews/…`, `feed/$r/$postId`, `visits/$o/$v`, `socialRate/$uid/{tipo}`, `reports/$a/$id`, `reportCopies/$a/$id` = 3; campos de postagem, `likes/$uid/$postId/$liker`, `comments/$uid/$postId/$id`, `socialOut/$uid/{tipo}/$id` = 4.

## 31. STEP-SOC-01: `socialProfiles` (perfil rico)

```jsonc
"socialProfiles": { "$uid": {
  ".read":  "auth != null && «ALIVE» && «SOC_VIEW($uid)»",           // pedido pendente não lê (só publicProfiles, BR-PRF-005)
  ".write": "auth != null && auth.uid === $uid && (!newData.exists() || «ALIVE»)",
  ".validate": "newData.hasChildren(['updatedAt'])",
  "aboutMe":   { ".validate": "«TEXT(500)»" },
  "mood":      { ".validate": "«TEXT(60)»" },
  "interests": { ".validate": "«TEXT(200)»" },
  "updatedAt": { ".validate": "newData.val() === now" },
  "$other": { ".validate": false }
}}
```
- O app grava o nó inteiro (`set`): campo vazio = campo ausente (BR-SOC-002). Três campos vazios → `{ updatedAt }`.
- Marcador: `&& !«NR(2)».child('socialProfiles').child($uid).exists()`.

## 32. STEP-SOC-02: recados, `socialOut` (recados) e `socialRate` (recado)

```jsonc
"scraps": { "$ownerUid": {
  ".read":  "auth != null && «ALIVE» && «SOC_VIEW($ownerUid)» && query.orderByChild === 'createdAt' && query.limitToLast <= 50",
  ".write": "auth != null && auth.uid === $ownerUid && !newData.exists() && «MARKED(2)»",          // só W30
  ".indexOn": ["createdAt"],
  "$scrapId": {
    ".read":  "auth != null && «ALIVE» && data.child('authorUid').val() === auth.uid",              // o autor, por id (exportação, W30)
    ".write": "auth != null && (newData.exists()
        ? (!data.exists() && «SOC_PEER($ownerUid)»
           && «NR(3)».child('socialOut').child(auth.uid).child('scraps').child($scrapId).child('ownerUid').val() === $ownerUid
           && «NR(3)».child('socialRate').child(auth.uid).child('scrap').child('id').val() === $scrapId
           && «NR(3)».child('socialRate').child(auth.uid).child('scrap').child('at').val() === now)   // intervalo gravado NESTA operação (R-SOC-1)
        : (!data.exists() || auth.uid === $ownerUid || auth.uid === data.child('authorUid').val()))",
    ".validate": "newData.hasChildren(['authorUid','authorName','text','createdAt'])",
    "authorUid":  { ".validate": "newData.val() === auth.uid" },
    "authorName": { ".validate": "newData.val() === «MY_NAME»" },
    "text":       { ".validate": "«TEXT(500)»" },
    "createdAt":  { ".validate": "newData.val() === now" },
    "$other": { ".validate": false }
  }
}},

"socialOut": { "$uid": {
  ".read": "auth != null && auth.uid === $uid && «ALIVE»",
  // sem .write no nó e nos ramos (D-SOC-3)
  "scraps": { "$scrapId": {
    ".write": "auth != null && auth.uid === $uid && (newData.exists()
        ? («ALIVE» && !data.exists() && «NR(4)».child('scraps').child(newData.child('ownerUid').val()).child($scrapId).child('authorUid').val() === auth.uid)   // só cria, nunca sobrescreve (R-SOC-1)
        : (!data.exists() || !«NR(4)».child('scraps').child(data.child('ownerUid').val()).child($scrapId).exists()))",
    ".validate": "newData.hasChildren(['ownerUid'])",
    "ownerUid": { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 128 && newData.val() !== auth.uid" },
    "$other": { ".validate": false }
  }},
  "$other": { ".validate": false }        // testimonials (SOC-03), likes (SOC-05), comments (SOC-06), visits (SOC-08), reports (SOC-09)
}},

"socialRate": { "$uid": {
  ".read":  "auth != null && auth.uid === $uid && «ALIVE»",
  ".write": "auth != null && auth.uid === $uid && !newData.exists() && «MARKED(2)»",     // apagar só no W30 (D-SOC-9)
  "scrap": {
    ".write": "auth != null && auth.uid === $uid && newData.exists() && «ALIVE»",
    ".validate": "newData.hasChildren(['at','id']) && (!data.exists() || data.child('at').val() <= now - 10000)",
    "at": { ".validate": "newData.val() === now" },
    "id": { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 40" },
    "$other": { ".validate": false }
  },
  "$other": { ".validate": false }        // post (SOC-04, 30000), comment (SOC-06, 5000): mesma forma
}}
```
- Um recado por operação (o id em `socialRate.scrap` é um só) e intervalo de 10 s entre recados do mesmo autor em qualquer perfil (BR-SOC-003).
- **R-SOC-1 (correção de 2026-12-29, revisão do STEP-SOC-02):** o recado exige `socialRate.scrap.at === now` no estado novo (o intervalo foi gravado e conferido nesta operação), e a entrada de `socialOut` só é criada (`!data.exists()`). Sem isso, reaproveitar o id do último recado (`socialRate.scrap.id` já igual) num segundo perfil, sobrescrevendo `socialOut/me/scraps/{id}`, passava sem intervalo e deixava o primeiro recado sem entrada em `socialOut`: ele sobreviveria ao W30 (furo na BR-SOC-014). A mesma correção vale para `socialRate.post` (§34), `socialRate.comment` (§36) e para criar entradas de `socialOut` com valor (`likes`, `comments`, §35–§36).
- Apagar: o dono do perfil (qualquer) e o autor (o próprio), sempre, inclusive sem ser mais contato. O autor apaga junto a própria entrada de `socialOut` (W34); o dono não toca em `socialOut` do autor (a entrada fica solta e o app do autor a apaga quando encontrar).
- Marcador: `scraps`, `socialOut`, `socialRate` ausentes.

## 33. STEP-SOC-03: depoimentos

```jsonc
"testimonialsPending": { "$ownerUid": {
  ".read":  "auth != null && auth.uid === $ownerUid && «ALIVE»",                                   // número da aba e lista de pendentes
  ".write": "auth != null && auth.uid === $ownerUid && !newData.exists() && «MARKED(2)»",
  "$authorUid": {
    ".read":  "auth != null && auth.uid === $authorUid && «ALIVE»",
    ".write": "auth != null && (newData.exists()
        ? (auth.uid === $authorUid && «SOC_PEER($ownerUid)»
           && !«NR(3)».child('testimonialsApproved').child($ownerUid).child($authorUid).exists()
           && «NR(3)».child('socialOut').child(auth.uid).child('testimonials').child($ownerUid).exists())
        : (!data.exists() || auth.uid === $ownerUid || auth.uid === $authorUid))",
    ".validate": "newData.hasChildren(['authorName','text','createdAt','updatedAt'])
       && ((!root.child('testimonialsApproved').child($ownerUid).child($authorUid).exists() && data.child('wasApproved').val() !== true) || newData.child('wasApproved').val() === true)",   // marca "Editado" (design)
    "authorName": { ".validate": "newData.val() === «MY_NAME»" },
    "text":       { ".validate": "«TEXT(1000)»" },
    "wasApproved": { ".validate": "newData.val() === true && (root.child('testimonialsApproved').child($ownerUid).child($authorUid).exists() || data.val() === true)" },
    "createdAt":  { ".validate": "data.exists() ? newData.val() === data.val() : (root.child('testimonialsApproved').child($ownerUid).child($authorUid).exists() ? newData.val() === root.child('testimonialsApproved').child($ownerUid).child($authorUid).child('createdAt').val() : newData.val() === now)" },
    "updatedAt":  { ".validate": "newData.val() === now" },
    "$other": { ".validate": false }
  }
}},

"testimonialsApproved": { "$ownerUid": {
  ".read":  "auth != null && «ALIVE» && «SOC_VIEW($ownerUid)»",                                 // lista inteira (≤ 1 por pessoa), ordenada no app por approvedAt
  ".write": "auth != null && auth.uid === $ownerUid && !newData.exists() && «MARKED(2)»",
  ".indexOn": ["approvedAt"],
  "$authorUid": {
    ".read":  "auth != null && auth.uid === $authorUid && «ALIVE»",
    ".write": "auth != null && (newData.exists()
        ? (auth.uid === $ownerUid && «ALIVE» && !data.exists() && «NO_BLOCK($ownerUid,$authorUid)»
           && root.child('testimonialsPending').child($ownerUid).child($authorUid).exists()
           && !«NR(3)».child('testimonialsPending').child($ownerUid).child($authorUid).exists())
        : (!data.exists() || auth.uid === $ownerUid || auth.uid === $authorUid))",
    ".validate": "newData.hasChildren(['authorName','text','createdAt','updatedAt','approvedAt'])
       && newData.child('authorName').val() === root.child('testimonialsPending').child($ownerUid).child($authorUid).child('authorName').val()
       && newData.child('text').val()       === root.child('testimonialsPending').child($ownerUid).child($authorUid).child('text').val()
       && newData.child('createdAt').val()  === root.child('testimonialsPending').child($ownerUid).child($authorUid).child('createdAt').val()
       && newData.child('updatedAt').val()  === root.child('testimonialsPending').child($ownerUid).child($authorUid).child('updatedAt').val()",
    "approvedAt": { ".validate": "newData.val() === now" },
    "authorName": { ".validate": "newData.isString()" }, "text": { ".validate": "newData.isString()" },
    "createdAt":  { ".validate": "newData.isNumber()" }, "updatedAt": { ".validate": "newData.isNumber()" },
    "$other": { ".validate": false }
  }
}}
```
`socialOut/$uid/testimonials/$ownerUid = true`:
```
".write": "auth != null && auth.uid === $uid && (newData.exists()
    ? («ALIVE» && «NR(4)».child('testimonialsPending').child($ownerUid).child($uid).exists())
    : (!data.exists() || (!«NR(4)».child('testimonialsPending').child($ownerUid).child($uid).exists() && !«NR(4)».child('testimonialsApproved').child($ownerUid).child($uid).exists())))",
".validate": "newData.val() === true"
```
- Um por autor por perfil: a chave é o uid do autor e os dois nós nunca coexistem para o par (pendente exige aprovado ausente no estado novo e vice-versa).
- Aprovar só se o pendente do estado antigo tem o mesmo texto e `updatedAt` que o dono leu: editado no meio → negado ("Este depoimento foi alterado. Confira de novo."); apagado → negado ("Este depoimento não existe mais."). O app distingue relendo `testimonialsPending/me/a`.
- Editar aprovado: o autor apaga o aprovado e grava o pendente na mesma operação; `createdAt` fica o do primeiro envio. O pendente ganha `wasApproved: true` (obrigatório nesse caso e mantido nas edições seguintes do mesmo pendente; proibido num pendente que nunca foi aprovado): o app mostra a marca "Editado" do design. Ao aprovar, o campo não passa para `testimonialsApproved`. Aprovar um pendente de ex-contato é aceito (S-SOC-11); de bloqueado (qualquer sentido), não.
- Marcador: `testimonialsPending`, `testimonialsApproved` ausentes (as entradas em `socialOut` já estão cobertas).

## 34. STEP-SOC-04: postagens, fotos, contador de fotos e Novidades

```jsonc
"posts": { "$uid": {
  ".read":  "auth != null && «ALIVE» && «SOC_VIEW($uid)» && ((query.orderByChild === 'createdAt' && query.limitToLast <= 50) || (auth.uid === $uid && query.orderByChild === 'lastCommentAt' && query.limitToLast <= 1))",   // a 2ª forma é do SOC-06
  ".write": "auth != null && auth.uid === $uid && !newData.exists() && «MARKED(2)»",
  ".indexOn": ["createdAt", "lastCommentAt"],
  "$postId": {
    ".read":  "auth != null && «ALIVE» && «SOC_VIEW($uid)»",                                     // por id (Novidades, aviso)
    ".write": "auth != null && auth.uid === $uid && (newData.exists()
        ? («ALIVE» && !data.exists() && «NR(3)».child('socialRate').child(auth.uid).child('post').child('id').val() === $postId
           && «NR(3)».child('socialRate').child(auth.uid).child('post').child('at').val() === now)   // R-SOC-1 (§32)
        : (!data.exists() || (!«NR(3)».child('comments').child($uid).child($postId).exists()
                              && !«NR(3)».child('likes').child($uid).child($postId).exists()
                              && !«NR(3)».child('postPhotos').child($uid).child($postId).exists()
                              && !«NR(3)».child('postPreviews').child($uid).child($postId).exists())))",
    ".validate": "newData.hasChildren(['createdAt','likeCount','commentCount']) && (newData.child('text').exists() || newData.child('photo').exists())",
    "text":  { ".validate": "«TEXT(1000)»" },                                                   // sem .write próprio: imutável (S-SOC-3)
    "photo": {
      ".validate": "newData.hasChildren(['width','height']) && «NR(4)».child('postPhotos').child($uid).child($postId).exists() && «NR(4)».child('postPreviews').child($uid).child($postId).exists()",
      "width":  { ".validate": "«INT(1,1024)»" },
      "height": { ".validate": "«INT(1,1024)»" },
      "$other": { ".validate": false }
    },
    "createdAt":    { ".validate": "«CREATED_NOW»" },
    "likeCount":    { ".validate": "«INT(0,1000000)» && (data.exists() || newData.val() === 0)" },   // .write no SOC-05 (§35)
    "commentCount": { ".validate": "«INT(0,1000000)» && (data.exists() || newData.val() === 0)" },   // .write no SOC-06 (§36)
    "$other": { ".validate": false }                                                            // lastComment* entram no SOC-06
  }
}},

"postPhotos": { "$uid": {
  ".write": "auth != null && auth.uid === $uid && !newData.exists() && «MARKED(2)»",
  "$postId": {
    ".read":  "auth != null && «ALIVE» && «SOC_VIEW($uid)»",                                     // só por id, ao tocar (sem .read na lista)
    ".write": "auth != null && auth.uid === $uid && (newData.exists()
        ? («ALIVE» && !data.exists() && !root.child('posts').child($uid).child($postId).exists()
           && «NR(3)».child('posts').child($uid).child($postId).child('photo').exists()
           && «NR(3)».child('photoCounts').child($uid).child('lastPostId').val() === $postId
           && «NR(3)».child('photoCounts').child($uid).child('updatedAt').val() === now)            // contador gravado nesta operação (2026-12-29)
        : (!data.exists() || (!«NR(3)».child('posts').child($uid).child($postId).exists()
           && «NR(3)».child('photoCounts').child($uid).child('lastPostId').val() === $postId
           && «NR(3)».child('photoCounts').child($uid).child('updatedAt').val() === now)))",
    ".validate": "«JPEG(200000)» && «B64»"
  }
}},

"postPreviews": { "$uid": {
  ".read":  "auth != null && «ALIVE» && «SOC_VIEW($uid)» && query.orderByChild === 'createdAt' && query.limitToLast <= 24",   // álbum (SOC-07)
  ".write": "auth != null && auth.uid === $uid && !newData.exists() && «MARKED(2)»",
  ".indexOn": ["createdAt"],
  "$postId": {
    ".read":  "auth != null && «ALIVE» && «SOC_VIEW($uid)»",
    ".write": "auth != null && auth.uid === $uid && (newData.exists()
        ? («ALIVE» && !data.exists() && «NR(3)».child('postPhotos').child($uid).child($postId).exists() && !root.child('postPhotos').child($uid).child($postId).exists())
        : (!data.exists() || !«NR(3)».child('postPhotos').child($uid).child($postId).exists()))",
    ".validate": "newData.hasChildren(['image','createdAt'])",
    "image":     { ".validate": "«JPEG(54639)» && «B64»" },
    "createdAt": { ".validate": "newData.val() === now" },
    "$other": { ".validate": false }
  }
}},

"photoCounts": { "$uid": {
  ".read":  "auth != null && auth.uid === $uid && «ALIVE»",
  ".write": "auth != null && auth.uid === $uid && (newData.exists() ? «ALIVE» : «MARKED(2)»)",
  ".validate": "newData.hasChildren(['count','lastPostId','updatedAt'])
     && ((newData.child('count').val() === (data.exists() ? data.child('count').val() : 0) + 1
          && «NR(2)».child('postPhotos').child($uid).child(newData.child('lastPostId').val()).exists()
          && !root.child('postPhotos').child($uid).child(newData.child('lastPostId').val()).exists())
      || (data.exists() && newData.child('count').val() === data.child('count').val() - 1
          && root.child('postPhotos').child($uid).child(newData.child('lastPostId').val()).exists()
          && !«NR(2)».child('postPhotos').child($uid).child(newData.child('lastPostId').val()).exists()))",
  "count":      { ".validate": "«INT(0,50)»" },                                                  // 50 fotos existentes (BR-SOC-005)
  "lastPostId": { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 40" },
  "updatedAt":  { ".validate": "newData.val() === now" },
  "$other": { ".validate": false }
}},

"feed": { "$uid": {
  ".read":  "auth != null && auth.uid === $uid && «ALIVE»",                                     // qualquer consulta do dono (página, "Novas postagens")
  ".write": "auth != null && auth.uid === $uid && !newData.exists()",                          // o dono limpa a própria lista
  ".indexOn": ["createdAt"],
  "$postId": {
    ".write": "auth != null && (newData.exists()
        ? («ALIVE» && !data.exists() && newData.child('authorUid').val() === auth.uid
           && «NR(3)».child('posts').child(auth.uid).child($postId).exists() && !root.child('posts').child(auth.uid).child($postId).exists()
           && ($uid === auth.uid || («CONTACTS(auth.uid,$uid)» && «NO_BLOCK(auth.uid,$uid)»)))
        : (!data.exists() || auth.uid === $uid
           || (auth.uid === data.child('authorUid').val() && !«NR(3)».child('posts').child(auth.uid).child($postId).exists())))",
    ".validate": "newData.hasChildren(['authorUid','createdAt'])",
    "authorUid": { ".validate": "newData.isString()" },
    "createdAt": { ".validate": "newData.val() === now" },
    "$other": { ".validate": false }
  }
}}
```
`socialRate/$uid/post`: mesma forma de `scrap` (§32) com `now - 30000`.
- Uma postagem por operação (id em `socialRate.post`), no máximo uma foto por postagem (BR-SOC-005, 6) e no máximo **50 fotos existentes**: `photoCounts` só muda com a criação ou exclusão da foto cujo id ele grava, então é sempre igual ao número de `postPhotos/{uid}`. **`updatedAt === now` em `postPhotos/$postId` (revisão de 2026-12-29, STEP-SOC-04):** só `lastPostId === $postId` não basta, porque o valor antigo fica no nó depois do W39; recriar a mesma chave (ou apagar a foto) sem gravar `photoCounts` passaria sem +1/−1. Exigir `updatedAt === now` obriga a gravar `photoCounts` na mesma operação, e aí o `.validate` dele exige o ±1 exato.
- Cadeia de existência: `photo` na postagem ⇔ `postPhotos` ⇔ `postPreviews`, criados e apagados juntos. Postagem só sai com curtidas, comentários, foto e prévia (FR-SOC-009). Nada pela metade (FR-SOC-007).
- Entrada de Novidades só na operação que cria a postagem e só para o autor e contatos atuais sem bloqueio; o leitor apaga as suas sempre; o autor apaga as da postagem que está apagando.
- Marcador: `posts`, `postPhotos`, `postPreviews`, `photoCounts`, `feed` ausentes. **Não** exige as entradas nas Novidades dos contatos (BR-SOC-014: limpas aos poucos; a postagem inexistente já as esconde).

## 35. STEP-SOC-05: curtidas

```jsonc
"likes": { "$uid": {                                                                            // $uid = autor da postagem
  ".write": "auth != null && auth.uid === $uid && !newData.exists() && «MARKED(2)»",
  "$postId": {
    ".read":  "auth != null && «ALIVE» && «SOC_VIEW($uid)»",                                    // lista de quem curtiu (inteira)
    ".write": "auth != null && auth.uid === $uid && !newData.exists() && !«NR(3)».child('posts').child($uid).child($postId).exists()",   // apagar a postagem
    "$likerUid": {
      ".read":  "auth != null && auth.uid === $likerUid && «ALIVE»",                            // "eu curti?" por id
      ".write": "auth != null && auth.uid === $likerUid && (newData.exists()
          ? («ALIVE» && !data.exists() && «SOC_VIEW($uid)» && root.child('posts').child($uid).child($postId).exists()
             && «NR(4)».child('posts').child($uid).child($postId).child('likeCount').val() === root.child('posts').child($uid).child($postId).child('likeCount').val() + 1
             && «NR(4)».child('socialOut').child(auth.uid).child('likes').child($postId).child('postAuthorUid').val() === $uid)
          : (!data.exists() || !«NR(4)».child('posts').child($uid).child($postId).exists()
             || «NR(4)».child('posts').child($uid).child($postId).child('likeCount').val() === root.child('posts').child($uid).child($postId).child('likeCount').val() - 1))",
      ".validate": "newData.hasChildren(['authorName','createdAt'])",
      "authorName": { ".validate": "newData.val() === «MY_NAME»" },
      "createdAt":  { ".validate": "newData.val() === now" },
      "$other": { ".validate": false }
    }
  }
}}
```
`posts/$uid/$postId/likeCount/.write` (novo; o `.validate` do §34 continua):
```
"auth != null && root.child('posts').child($uid).child($postId).exists() && (
   (!root.child('likes').child($uid).child($postId).child(auth.uid).exists() && «NR(4)».child('likes').child($uid).child($postId).child(auth.uid).exists() && newData.val() === data.val() + 1)
|| (root.child('likes').child($uid).child($postId).child(auth.uid).exists() && !«NR(4)».child('likes').child($uid).child($postId).child(auth.uid).exists() && newData.val() === data.val() - 1))"
```
`socialOut/$uid/likes/$postId = { postAuthorUid }`: cria só se não existe (`!data.exists()`, R-SOC-1 §32) e só com `likes/{postAuthorUid}/$postId/$uid` no estado novo; apaga só se ela não existe no estado novo.
- Uma curtida por pessoa (a chave é o uid); contador exato nos dois sentidos, nunca < 0; duas pessoas ao mesmo tempo: aplicadas em série com `increment` (V1, V13). Dois aparelhos da mesma pessoa: o segundo é negado (`!data.exists()`). Pode curtir a própria postagem.
- Descurtir sempre (também ex-contato e bloqueado, para o W30). Bloqueado não curte (`«SOC_VIEW»`).
- **W39 muda no app neste passo:** apagar a postagem passa a gravar `likes/me/p = null`. A regra de `posts/$uid/$postId` (§34) já exige `likes/{uid}/{p}` ausente no estado novo; no SOC-04 o app não grava esse caminho (sem regra, a gravação de `null` seria negada, V8), então sem esta mudança o W39 de uma postagem curtida é negado.

## 36. STEP-SOC-06: comentários

```jsonc
"comments": { "$uid": {                                                                         // $uid = autor da postagem
  ".write": "auth != null && auth.uid === $uid && !newData.exists() && «MARKED(2)»",
  "$postId": {
    ".read":  "auth != null && «ALIVE» && «SOC_VIEW($uid)» && query.orderByChild === 'createdAt' && query.limitToFirst <= 50",   // mais antigo primeiro (V11)
    ".write": "auth != null && auth.uid === $uid && !newData.exists() && !«NR(3)».child('posts').child($uid).child($postId).exists()",
    ".indexOn": ["createdAt"],
    "$commentId": {
      ".read":  "auth != null && «ALIVE» && (data.child('authorUid').val() === auth.uid || «SOC_VIEW($uid)»)",   // por id: autor (exportação, W30) e aviso ao dono
      ".write": "auth != null && (newData.exists()
          ? («ALIVE» && !data.exists() && «SOC_VIEW($uid)» && root.child('posts').child($uid).child($postId).exists()
             && «NR(4)».child('posts').child($uid).child($postId).child('lastCommentId').val() === $commentId
             && «NR(4)».child('posts').child($uid).child($postId).child('commentCount').val() === root.child('posts').child($uid).child($postId).child('commentCount').val() + 1   // revisão 2026-12-29
             && «NR(4)».child('posts').child($uid).child($postId).child('lastCommentAt').val() === now                                                                         // revisão 2026-12-29
             && «NR(4)».child('socialRate').child(auth.uid).child('comment').child('id').val() === $commentId
             && «NR(4)».child('socialRate').child(auth.uid).child('comment').child('at').val() === now   // R-SOC-1 (§32)
             && «NR(4)».child('socialOut').child(auth.uid).child('comments').child($commentId).child('postId').val() === $postId
             && «NR(4)».child('socialOut').child(auth.uid).child('comments').child($commentId).child('postAuthorUid').val() === $uid)
          : (!data.exists() || ((auth.uid === $uid || auth.uid === data.child('authorUid').val())
             && (!«NR(4)».child('posts').child($uid).child($postId).exists()
                 || («NR(4)».child('posts').child($uid).child($postId).child('lastRemovedCommentId').val() === $commentId
                     && «NR(4)».child('posts').child($uid).child($postId).child('commentCount').val() === root.child('posts').child($uid).child($postId).child('commentCount').val() - 1)
                 || (!root.child('deletedUsers').child(auth.uid).exists() && «MARKED(4)»
                     && «NR(4)».child('posts').child($uid).child($postId).child('commentCount').val() < root.child('posts').child($uid).child($postId).child('commentCount').val())))))",
      ".validate": "newData.hasChildren(['authorUid','authorName','text','createdAt'])",
      "authorUid":  { ".validate": "newData.val() === auth.uid" },
      "authorName": { ".validate": "newData.val() === «MY_NAME»" },
      "text":       { ".validate": "«TEXT(500)»" },
      "createdAt":  { ".validate": "newData.val() === now" },
      "$other": { ".validate": false }
    }
  }
}}
```
Campos novos em `posts/$uid/$postId` (com `C = «NR(4)».child('comments').child($uid).child($postId)` e `R = root.child('comments').child($uid).child($postId)`):
```
"lastCommentId": { ".write": "auth != null && C.child(newData.val()).child('authorUid').val() === auth.uid && !R.child(newData.val()).exists()",
                   ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 40" },
"lastCommentAt": { ".write": "auth != null && «NR(4)».child('posts').child($uid).child($postId).child('lastCommentId').val() !== data.parent().child('lastCommentId').val()",
                   ".validate": "newData.val() === now" },
"lastRemovedCommentId": { ".write": "auth != null && R.child(newData.val()).exists() && !C.child(newData.val()).exists() && (auth.uid === $uid || R.child(newData.val()).child('authorUid').val() === auth.uid)",
                          ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 40" },
"commentCount": { ".write": "auth != null && root.child('posts').child($uid).child($postId).exists() && (
     (newData.val() === data.val() + 1 && C.child(«NR(4)».child('posts').child($uid).child($postId).child('lastCommentId').val()).child('authorUid').val() === auth.uid
        && !R.child(«NR(4)».child('posts').child($uid).child($postId).child('lastCommentId').val()).exists())
  || (newData.val() === data.val() - 1 && R.child(«NR(4)».child('posts').child($uid).child($postId).child('lastRemovedCommentId').val()).exists()
        && !C.child(«NR(4)».child('posts').child($uid).child($postId).child('lastRemovedCommentId').val()).exists())
  || (!root.child('deletedUsers').child(auth.uid).exists() && «MARKED(4)» && newData.val() < data.val()))" }   // só na operação que grava o marcador (W30)
```
`socialOut/$uid/comments/$commentId = { postAuthorUid, postId }`: cria só se não existe (`!data.exists()`, R-SOC-1 §32) e só com o comentário de mesmo id (autor = `$uid`) no estado novo; apaga só se ele não existe no estado novo.
`socialRate/$uid/comment`: forma de `scrap` com `now - 5000`.
- **Revisão de 2026-12-29 (implementação do SOC-06):** (1) o `.write` de `commentCount` só é avaliado quando o caminho é gravado; sem amarrar o contador no próprio comentário, um W42 sem +1 (ou sem `lastCommentAt`) e uma exclusão sem −1 passavam. Por isso criar exige `commentCount` +1 e `lastCommentAt === now` no estado novo, e apagar exige `lastRemovedCommentId === $commentId` **e** −1 (como §35). (2) O ramo do marcador vale só na operação que **cria** o marcador (`!root…deletedUsers/auth.uid` e presente no estado novo): com o marcador já gravado e o login ainda ativo (antes de "Concluir exclusão"), `«MARKED(4)»` sozinho deixaria baixar `commentCount` de qualquer postagem existente, sem apagar comentário.
- Um comentário criado e um apagado por operação (cada um amarrado ao id gravado na postagem): contador exato. Exceção: o W30 do comentarista apaga vários na mesma postagem e baixa o contador com `increment(-k)`; a regra só exige que desça e fique ≥ 0 (o marcador só é gravado uma vez).
- **W39 muda no app neste passo:** apagar a postagem passa a gravar `comments/me/p = null` (a regra do §34 já exige o nó ausente; no SOC-04 e SOC-05 o app não grava esse caminho, V8).
- `lastCommentAt` (horário do servidor do último comentário) serve ao aviso do dono (A40); a 2ª forma de consulta de `posts/$uid` (§34) é só do dono, `limitToLast(1)`.
- Comentário existente ⇒ postagem existe (a postagem só sai com `comments/a/p`); o W30 do comentarista usa isso para saber, sem ler a postagem (pode não ser mais contato), se precisa ajustar o contador.

## 37. STEP-SOC-07: sem mudança de regras

A seção Fotos é a consulta `postPreviews/{uid}` `orderByChild('createdAt')` `limitToLast(12)` (páginas `endAt(cursorCreatedAt, cursorKey)` `limitToLast(13)`), já aceita pelo §34 (≤ 24). Tela cheia: `get(postPhotos/{uid}/{postId})` (já aceito). Atalho para a postagem: `get(posts/{uid}/{postId})`.

## 38. STEP-SOC-08 e STEP-SOC-09

### 38.1 Visitas

```jsonc
"visitSettings": { "$uid": {
  ".read":  "auth != null && auth.uid === $uid && «ALIVE»",                                      // só o dono (D-SOC-11)
  ".write": "auth != null && auth.uid === $uid && (newData.exists() ? «ALIVE» : («ALIVE» && «MARKED(2)»))",   // apagar só na operação que cria o marcador (W30), revisão 2026-12-30
  ".validate": "newData.hasChildren(['shareVisits','updatedAt'])
     && (newData.child('shareVisits').val() === true
         || (!«NR(2)».child('visits').child($uid).exists() && !«NR(2)».child('socialOut').child($uid).child('visits').exists()))",   // desligar apaga tudo (BR-SOC-010)
  "shareVisits": { ".validate": "newData.isBoolean()" },
  "updatedAt":   { ".validate": "newData.val() === now" },
  "$other": { ".validate": false }
}},

"visits": { "$ownerUid": {
  ".read":  "auth != null && auth.uid === $ownerUid && «ALIVE» && root.child('visitSettings').child($ownerUid).child('shareVisits').val() === true",
  ".write": "auth != null && auth.uid === $ownerUid && !newData.exists()",                      // desligar, W30
  ".indexOn": ["visitedAt"],
  "$visitorUid": {
    ".read":  "auth != null && auth.uid === $visitorUid && «ALIVE»",                             // "já gravei nesta hora?"
    ".write": "auth != null && (newData.exists()
        ? (auth.uid === $visitorUid && «SOC_PEER($ownerUid)»
           && root.child('visitSettings').child(auth.uid).child('shareVisits').val() === true
           && root.child('visitSettings').child($ownerUid).child('shareVisits').val() === true
           && (!data.exists() || data.child('visitedAt').val() <= now - 3600000)
           && «NR(3)».child('socialOut').child(auth.uid).child('visits').child($ownerUid).exists())
        : (!data.exists() || auth.uid === $ownerUid || auth.uid === $visitorUid))",
    ".validate": "newData.hasChildren(['visitedAt'])",
    "visitedAt": { ".validate": "newData.val() === now" },
    "$other": { ".validate": false }
  }
}}
```
`socialOut/$uid/visits/$ownerUid = true`: cria só com `visits/$ownerUid/$uid` no estado novo; apaga só se ela não existe no estado novo.
- Recíproco (as duas preferências, lidas pela regra), só contato sem bloqueio, só a própria visita, 1 por hora (a hora não muda dentro dela), uma entrada por visitante. Quem não compartilha não lê a lista.
- Desligar: a regra exige, na mesma operação, a minha lista vazia e todas as visitas que fiz apagadas (pelas entradas de `socialOut`).
- 30 dias: sem TTL no RTDB; limpeza pelo app (write-sets W47). Risco aceito (Q-DM-17 = A, 2026-12-29): se nenhum dos dois apps abrir, a visita fica além de 30 dias. A regra não consegue esconder as antigas (V6: consulta só com igualdade).
- Marcador: `visitSettings`, `visits` ausentes. `visitSettings` só sai na operação que **cria** o marcador (`«ALIVE»` no estado atual + `«MARKED(2)»` no novo), como o ramo do marcador no §36: com o marcador já gravado e o login ainda ativo, nada muda. `visits` não tem ramo de marcador (o dono apaga a própria lista e o visitante a própria visita a qualquer hora).
- Reciprocidade revela uma coisa, aceita: um contato que compartilha consegue saber, pela gravação negada, se eu compartilho (o app ignora a negação em silêncio e não mostra nada).

### 38.2 Denúncias (Q-SOC-1 = C)

**Q-SOC-1 = C** (resposta do usuário, 2026-12-29: "todas recomendadas"): a denúncia fica depois da exclusão de qualquer uma das duas contas, mas a exclusão apaga a cópia do conteúdo e mantém só tipo, motivo e data. Para isso a denúncia é **dividida em dois nós** com a mesma chave: `reports/{autor}/{id}` guarda só o que fica (`contentType`, `reason`, `createdAt`); `reportCopies/{autor}/{id}` guarda tudo o que identifica alguém ou o conteúdo (`reporterUid`, `ownerUid`, `contentId`, `postId`, `text`, `preview`) e é o único que a exclusão apaga. Assim cada lado apaga **o registro inteiro de `reportCopies`, sem ler** e sem apagar campo a campo (o denunciado não sabe os ids das denúncias contra ele e não pode descobri-los).

```jsonc
"reports": { "$authorUid": {                                                                    // sem .read em nenhum nível (raiz false): só o console
  "$reportId": {                                                                                // sem apagar nem alterar pelo app (só o console)
    ".write": "auth != null && newData.exists() && !data.exists() && «ALIVE» && $authorUid !== auth.uid
       && «NR(3)».child('blocks').child(auth.uid).child($authorUid).exists()                     // bloqueio na mesma operação (W9) ou já existente
       && «NR(3)».child('reportCopies').child($authorUid).child($reportId).child('reporterUid').val() === auth.uid
       && !root.child('reportCopies').child($authorUid).child($reportId).exists()",             // as duas metades nascem juntas
    ".validate": "newData.hasChildren(['contentType','reason','createdAt'])",
    "contentType": { ".validate": "newData.val() === 'scrap' || newData.val() === 'testimonial' || newData.val() === 'post' || newData.val() === 'comment'" },
    "reason":      { ".validate": "newData.val() === 'harassment' || newData.val() === 'inappropriate' || newData.val() === 'spam' || newData.val() === 'other'" },
    "createdAt":   { ".validate": "newData.val() === now" },
    "$other": { ".validate": false }
  }
}},
"reportCopies": { "$authorUid": {
  ".write": "auth != null && auth.uid === $authorUid && !newData.exists() && «MARKED(2)»",       // W30 do denunciado: o nó inteiro, sem ler
  "$reportId": {
    ".write": "auth != null && (newData.exists()
       ? (!data.exists() && «ALIVE»
          && «NR(3)».child('reports').child($authorUid).child($reportId).exists() && !root.child('reports').child($authorUid).child($reportId).exists()
          && «NR(3)».child('socialOut').child(auth.uid).child('reports').child(«RK»).child('reportId').val() === $reportId
          && !root.child('socialOut').child(auth.uid).child('reports').child(«RK»).exists()      // 1 por pessoa por conteúdo
          && «REPORT_TARGET_OK»)
       : (!data.exists() || (data.child('reporterUid').val() === auth.uid && «MARKED(3)»)))",   // W30 do denunciante; inexistente = sem efeito (D-SOC-10)
    ".validate": "newData.hasChildren(['reporterUid','contentId','ownerUid']) && «COPY_OK»",     // text === texto atual do conteúdo; preview === postPreviews/{O}/{I}/image (só post)
    "reporterUid": { ".validate": "newData.val() === auth.uid" },
    "contentId":   { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 128" },
    "ownerUid":    { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 128" },   // dono do perfil ou da postagem
    "postId":      { ".validate": "«NR(4)».child('reports').child($authorUid).child($reportId).child('contentType').val() === 'comment' && newData.isString() && newData.val().length >= 1 && newData.val().length <= 40" },
    "text": { ".validate": "newData.isString()" }, "preview": { ".validate": "newData.isString()" },
    "$other": { ".validate": false }
  }
}}
```
`«RK»` (chave do conteúdo; **revisão 2026-12-30**: inclui o dono) = `«NR(3)».child('reports').child($authorUid).child($reportId).child('contentType').val() + '_' + newData.child('ownerUid').val() + '_' + newData.child('contentId').val()`. Antes era `tipo_id`: no depoimento o id é o uid do autor, então dois depoimentos do mesmo autor em perfis diferentes caíam na mesma chave e o segundo era negado (o app mostrava "já denunciado"). Com o dono, a chave é única nos quatro tipos (≤ 11 + 128 + 1 + 128 caracteres, abaixo do limite de 768 bytes). A regra da cópia também exige `«NR(3)».child('socialOut').child(auth.uid).child('reports').child(«RK»).child('authorUid').val() === $authorUid` (a entrada aponta para esta cópia, não só para o mesmo `reportId`).

`«REPORT_TARGET_OK»` (T = `contentType` de `reports` no estado novo; O = `ownerUid`, I = `contentId`, P = `postId` de `newData`; `VIS(O)` = `(auth.uid === O || «CONTACTS(auth.uid,O)» || root.child('blocks').child(auth.uid).child($authorUid).exists())`; conteúdo e contatos sempre no estado **antigo**, porque o W9 da mesma operação apaga os contatos):
```
(T === 'scrap'       && root.child('scraps').child(O).child(I).child('authorUid').val() === $authorUid && VIS(O))
|| (T === 'testimonial' && I === $authorUid && ((root.child('testimonialsApproved').child(O).child($authorUid).exists() && VIS(O)) || (auth.uid === O && root.child('testimonialsPending').child(O).child($authorUid).exists())))
|| (T === 'post'     && O === $authorUid && root.child('posts').child(O).child(I).exists() && VIS(O))
|| (T === 'comment'  && root.child('comments').child(O).child(P).child(I).child('authorUid').val() === $authorUid && VIS(O))
```
**Definições aceitas na revisão do STEP-SOC-09 (2026-12-30):**
- `«COPY_OK»`: recado, depoimento e comentário exigem `text` presente e igual ao atual e `preview` ausente. Postagem: `text` e `preview` iguais aos atuais (`posts/{O}/{I}/text`, `postPreviews/{O}/{I}/image`), ou ausentes quando o conteúdo não os tem (ausente === ausente). Depoimento: o texto aprovado (`testimonialsApproved`), ou o pendente (`testimonialsPending`) só quando quem denuncia é o dono do perfil.
- `postId`: só no comentário, string de 1 a 40 caracteres. Sem `postId` no comentário a leitura `comments/{O}/null/...` falha e a regra nega.
- **Risco aceito** (`VIS` conta o bloqueio já existente): quem já bloqueou o autor consegue denunciar um conteúdo que não vê mais, se souber o id e o texto exato; a negação também diz, de forma limitada, se o texto mudou ou o conteúdo saiu. Aceito: o conteúdo foi visto antes do bloqueio, a cópia não pode ser inventada e cada sucesso gasta a única denúncia daquele conteúdo.

O último termo de `VIS` cobre a FR-SOC-015 "o autor já está bloqueado": a denúncia é gravada e o W9 não é repetido. A cópia é presa ao conteúdo real (não dá para inventar texto).

`socialOut/$uid/reports/$k = { authorUid, reportId }` (o denunciante vê só as próprias; serve ao "1 por conteúdo" e ao W30):
```jsonc
"reports": { "$k": {
  ".write": "auth != null && auth.uid === $uid && (newData.exists()
      ? («ALIVE» && !data.exists()
         && «NR(4)».child('reportCopies').child(newData.child('authorUid').val()).child(newData.child('reportId').val()).child('reporterUid').val() === auth.uid
         && !root.child('reportCopies').child(newData.child('authorUid').val()).child(newData.child('reportId').val()).exists())
      : (!data.exists() || («MARKED(4)» && !«NR(4)».child('reportCopies').child(data.child('authorUid').val()).child(data.child('reportId').val()).exists())))",
  ".validate": "newData.hasChildren(['authorUid','reportId'])",
  "authorUid": { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 128 && newData.val() !== auth.uid" },
  "reportId":  { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 40" },
  "$other": { ".validate": false }
}}
```
A entrada só sai no W30 do denunciante e só sem a cópia no estado novo (ou já sem ela, se o denunciado excluiu a conta antes). Enquanto a conta existir, ela fica: o "1 por conteúdo" vale mesmo depois de o dono do projeto apagar a denúncia no console.

### 38.3 Exclusão de conta com a Q-SOC-1 = C

| Quem exclui a conta | No W30 | O que fica em `reports/{a}/{id}` |
|---|---|---|
| Denunciado (`a = me`) | `reportCopies/me = null` (nó inteiro, sem ler; regra do nó pai com o marcador) | `contentType`, `reason`, `createdAt`, sob o uid de uma conta excluída (pseudônimo que não leva a mais nada, como `deletedUsers`) |
| Denunciante | para cada `k` de `socialOut/me/reports`: `reportCopies/{a}/{id} = null`, `socialOut/me/reports/{k} = null` (2 caminhos por denúncia) | `contentType`, `reason`, `createdAt`, sob o uid do denunciado (o registro do abuso continua ligado a quem o cometeu; não diz quem denunciou nem qual conteúdo) |
| Os dois (em qualquer ordem) | o segundo grava `null` em cópia inexistente (aceito, D-SOC-10) | idem |

- **Marcador** (§39.1): `reportCopies/$uid` ausente (garante o lado do denunciado); `socialOut/$uid` ausente (já exigido desde o SOC-02) mais a regra da entrada garantem o lado do denunciante. `reports/$uid` **não** é exigido ausente: é o que a C manda manter.
- **Console** (dono do projeto, fora das regras): para apagar uma denúncia, apagar `reports/{a}/{id}` **e** `reportCopies/{a}/{id}`. Se só `reports` for apagado, a cópia fica até a exclusão de uma das contas (a regra de criação não é afetada).
- **Retenção:** `reports` até o dono do projeto apagar no console; `reportCopies` até a exclusão de uma das duas contas ou o console. Base legal: legítimo interesse (segurança), README §4.
- **Rollback** (README §11, passo 15): voltar as regras anteriores sem a linha `reportCopies` do marcador deixaria cópias de quem excluir a conta nesse intervalo; voltar o app junto.

## 39. Fase 5: marcador, índices e premissas

### 39.1 `.validate` do marcador (cumulativo; cada passo acrescenta as suas linhas)

```
&& !«NR(2)».child('socialProfiles').child($uid).exists()                              // SOC-01
&& !«NR(2)».child('scraps').child($uid).exists() && !«NR(2)».child('socialOut').child($uid).exists() && !«NR(2)».child('socialRate').child($uid).exists()   // SOC-02
&& !«NR(2)».child('testimonialsPending').child($uid).exists() && !«NR(2)».child('testimonialsApproved').child($uid).exists()                               // SOC-03
&& !«NR(2)».child('posts').child($uid).exists() && !«NR(2)».child('postPhotos').child($uid).exists() && !«NR(2)».child('postPreviews').child($uid).exists()
   && !«NR(2)».child('photoCounts').child($uid).exists() && !«NR(2)».child('feed').child($uid).exists()                                                    // SOC-04
&& !«NR(2)».child('likes').child($uid).exists()                                        // SOC-05
&& !«NR(2)».child('comments').child($uid).exists()                                     // SOC-06
&& !«NR(2)».child('visitSettings').child($uid).exists() && !«NR(2)».child('visits').child($uid).exists()                                                  // SOC-08
&& !«NR(2)».child('reportCopies').child($uid).exists()                                  // SOC-09 (Q-SOC-1 = C; reports/$uid fica)
```
Com `socialOut/me` ausente e a regra por entrada (D-SOC-3), o marcador também garante que recados, depoimentos, curtidas, comentários e visitas que **eu** fiz nos outros saíram (BR-SOC-014), com os contadores ajustados (§35, §36).

### 39.2 Índices novos

| Caminho | `.indexOn` | Consulta |
|---|---|---|
| `scraps/$ownerUid` | `createdAt` | Recados, 20 por página, mais novo primeiro; aviso ao dono (`limitToLast(1)`) |
| `testimonialsApproved/$ownerUid` | `approvedAt` | Ordem dos aprovados (a lista é lida inteira; o índice permite paginar no futuro) |
| `posts/$uid` | `createdAt`, `lastCommentAt` | Postagens do perfil; aviso de comentário ao dono |
| `postPreviews/$uid` | `createdAt` | Álbum (SOC-07) |
| `feed/$uid` | `createdAt` | Novidades (horário do servidor, BR-SOC-006) e "Novas postagens" |
| `comments/$uid/$postId` | `createdAt` | Comentários, 30 por página, mais antigo primeiro |
| `visits/$ownerUid` | `visitedAt` | 20 mais recentes; limpeza das de mais de 30 dias |

Sem índice: `likes/$uid/$postId` (lista inteira, ≤ contatos do autor), `testimonialsPending` (lista inteira, ≤ contatos), `socialOut`, `socialRate`, `photoCounts`, `visitSettings`, `reports`, `reportCopies` (lidos só no console).

### 39.3 Premissas a provar (sonda em `premises.test.mts`, no primeiro passo que usa)

| # | Premissa | Passo | Alternativa se falhar |
|---|---|---|---|
| V11 | `query.limitToFirst` chega às regras (como `limitToLast`, V6) | SOC-06 | Comentários com `limitToLast` e `endAt` (lista invertida no app) |
| V12 | Chave calculada a partir de `newData`/`data` (`.child(newData.child('x').val())`, `.child(a + '_' + b)`) funciona; valor não string nega sem erro | Sonda no SOC-01 (antecipada, 5 testes em `premises.test.mts`, 2026-12-29); primeiro uso no SOC-02 | Gravar a chave explícita no item e comparar com `$var` |
| V13 | `increment(-1)` e `increment(-k)` chegam resolvidos à regra (como V1) | SOC-05 | O app lê o contador e grava o valor (corrida: nega e repete) |
| V14 | Fan-out de 500 entradas (cada uma lê 4 nós de `contacts`/`blocks`) e W30 pesado (~25 mil caminhos) passam em tempo aceitável | SOC-04 | Limitar o fan-out aos 500 contatos (já é o máximo do app) e o W30 em dois updates (social primeiro, sem marcador; depois o W30 atual) |
| V16 | Listener de consulta (`posts/{x}` na lista do perfil) é cancelado quando o contato é removido, como o listener por id (V5) | SOC-04 (relatado pelo MOB em 2026-12-29: no emulador a lista não é cancelada; por id é, teste em `social-posts.rules.test.mts`) | **Em uso:** o app fecha os listeners de `posts/{x}` e da postagem aberta pelo listener do estado do contato (A8/bloqueio). A regra continua negando novas leituras; o risco é só o listener já aberto receber postagens novas até o app fechá-lo. `feed/me` é do próprio leitor e não depende de contato (a W49 esconde as entradas) |
| V15 | Comparação de strings de ~55 mil caracteres (cópia da prévia na denúncia) | SOC-09 | Copiar só o texto; prévia fica de fora da cópia |

---

## 40. Fase 6 (DM-16): silenciar, fixar e menções — visão geral

> **Para o desenvolvedor:** as expressões dos §41–§44 são exatamente as validadas no rascunho (texto das filhas e trechos a acrescentar ao `.validate` do resumo e da mensagem); os casos do [rules-tests](rules-tests.md) §14 são os das sondas. O rascunho em si não fica no repositório.

Desenho de 2026-12-31 a partir de [mute-conversations](../requirements/mute-conversations/README.md), [pinned-conversations](../requirements/pinned-conversations/README.md) e [mentions](../requirements/mentions/README.md) (Q-MUT-1..6, Q-PIN-1..5 e Q-MEN-1..10 = recomendadas). **Validado num rascunho fora do repositório** (cópia do `database.rules.json` do `master` com as mudanças abaixo): a suíte atual inteira passa (1.103 testes) e 15 testes de sonda da fase 6 passam (1.118 no total), no emulador `demo-teams`. **Não aplicado em `database.rules.json`.** Só campos novos em nós que já existem; sem nó novo, sem índice, sem migração.

| Passo | `database.rules.json` | Arquivo de testes (namespace) |
|---|---|---|
| STEP-MUT-01 | `conversations/$uid/$chatId/mutedAt` + `«OWNER_ONLY_OK»` | `rules-tests/mute.rules.test.mts` (`demo-teams-mute`) |
| STEP-PIN-01 | `conversations/$uid/$chatId/pinnedAt` + `«OWNER_ONLY_OK»` | `rules-tests/pin.rules.test.mts` (`demo-teams-pin`) |
| STEP-MEN-01 | `messages/$chatId/$messageId/mentions` + ramo `deletedAt` | `rules-tests/mentions.rules.test.mts` (`demo-teams-mentions`) |
| STEP-MEN-02 | `conversations/$uid/$chatId/lastMentionAt`, `lastMentionBy` + `«OWNER_ONLY_OK»` e `«MENTION_PAIR»` | `rules-tests/mention-marks.rules.test.mts` (`demo-teams-mention-marks`) |

Cada passo só acrescenta (as filhas novas entram **antes** do `$other: false`). Publicação: regras do passo **antes** do app do passo (o app novo com as regras antigas é negado pelo `$other`). Rollback: reverter o app; as regras podem ficar (campos ignorados pelo app antigo).

### 40.1 Decisões

| # | Decisão | Por quê |
|---|---|---|
| D-P6-1 | `mutedAt` e `pinnedAt` com o mesmo padrão de `archivedAt`: número `=== now` ou igual ao antigo; desfazer = remover; só o dono (`«OWNER_ONLY_OK»` exige igualdade para quem não é o dono, o que também impede apagar). | Padrão já testado (W18). O outro participante não sabe nem muda (BR-MUT-002, BR-PIN-002). |
| D-P6-2 | `pinnedAt` **novo** só sem `archivedAt` no estado novo (Q-PIN-2 = A). A regra **não** obriga o W18 a remover `pinnedAt`. | Uma versão antiga do app arquiva sem conhecer `pinnedAt`; obrigar a remoção negaria o arquivar dela. A BR-PIN-002 já define "fixada ⇔ `pinnedAt` existe **e** não arquivada", então o resto é derivado no app. |
| D-P6-3 | **Limite de 3 fixadas só no app** (BR-PIN-003). | As regras não contam filhos. As alternativas (contador `pinCount` ou 3 vagas fixas `pins/{uid}/{0,1,2}`) acrescentam um nó por usuário a manter em sincronia em W18, W19, W30 e nos dois aparelhos, mais regra e testes, para proteger só a lista do próprio dono (um app modificado só prejudica a si mesmo). A BR-PIN-003 já trata mais de 3 (mostra as 3 mais recentes). Custo alto, ganho quase nulo. |
| D-P6-4 | `mentions` = mapa **uid → nome escrito** (texto 1–60), não `uid → true`. A regra exige que o texto contenha `'@' + nome`. | A BR-MEN-005 / Q-MEN-4 = A pede o destaque do trecho **como foi escrito**, também depois de o mencionado trocar de nome; com `true` o app só teria o nome atual e perderia o destaque. O nome já está no texto (sem dado novo de fato), e a regra prende cada menção ao texto. |
| D-P6-5 | Limite de 19 menções **não contado** pela regra: cada chave tem de ser membro ativo e ≠ autor, então o limite segue o tamanho do grupo. | As regras não contam filhos. O máximo de 20 membros é só do app (BA-2); um app modificado num grupo inflado poderia passar de 19, sem dano (≈ 90 B por menção). |
| D-P6-6 | Bloqueio na menção: a regra nega só quando **o autor** bloqueou o mencionado (`blocks/{autor}/{alvo}`). "O alvo bloqueou o autor" **não** é conferido. | O autor não tem como saber quem o bloqueou (`blocks/{x}` só x lê); negar o envio revelaria o bloqueio e quebraria a mensagem. Mesma assimetria da Q-DM-19. O app do mencionado ignora menções de quem ele bloqueou (sem faixa, sem marca "@"). **Q-DM-20 = A** (usuário, 2026-12-31; README §12). |
| D-P6-7 | Marca de menção = par `lastMentionAt` (horário do servidor) + `lastMentionBy` (uid do autor) no resumo do mencionado, gravado pelo autor no W12. Some quando o dono abre o grupo (W17) ou apaga a conversa (W19), como o `unreadCount`; o app mostra "@" enquanto o campo existe. | Comparar com `lastReadAt` (BR-MEN-007) exigiria ler o `chatReads` de cada grupo na lista (N leituras a mais) e não funcionaria em grupo somente leitura (o W17 não grava `chatReads` lá, Q-DM-11 = B). Limpar no W17 dá o mesmo efeito com dado que a lista já assina. `lastMentionBy` permite ao mencionado esconder a marca de quem ele bloqueou (FR-MEN-003). |
| D-P6-8 | A faixa de menção sai do resumo, sem leitura nova: a última mensagem me menciona ⇔ `lastMentionAt === updatedAt` (a regra exige `lastMentionAt === now` e a mensagem com `createdAt === now` na mesma operação). | Nada além do listener de `conversations/me` (A11, A30). |

## 41. STEP-MUT-01: `mutedAt`

```jsonc
"conversations": { "$uid": { "$chatId": {
  // .validate: acrescentar ao «OWNER_ONLY_OK» (ramo de quem não é o dono):
  //   && newData.child('mutedAt').val() === data.child('mutedAt').val()
  "mutedAt": { ".validate": "newData.isNumber() && (newData.val() === now || newData.val() === data.val())" },
  "$other": { ".validate": false }
}}}
```

- `.write` sem mudança: o dono (vivo) grava em 1:1 e em grupo, também de que saiu (precisa de `chatMembers/{g}/{eu}` no estado novo, que continua existindo com `leftAt`), e somente leitura/bloqueio (FR-MUT-001). Precisa do resumo existir (o `.validate` exige os 6 campos obrigatórios).
- **Escritas existentes (W11–W25, W18, W19) não apagam nem recusam `mutedAt`:** todas gravam campos isolados do resumo (write-sets, nota do topo); a única que grava o nó inteiro é o W20, e só para um grupo novo (resumo inexistente). Para quem não é o dono, `«OWNER_ONLY_OK»` exige `mutedAt` igual, então o envio passa sem tocar no campo e um mapa que o apagasse seria negado. Conferido no rascunho (W11, W12, W18, W19).
- **W30:** `conversations/{eu} = null` apaga o nó inteiro (o `.validate` não roda em remoção) e leva `mutedAt` junto (BR-MUT-008). A anonimização dos resumos 1:1 dos outros só apaga `name`/`email`; o `mutedAt` deles fica (é deles).
- Custo da expressão: 2 comparações a mais por gravação de resumo de outra pessoa (até 20 num W12); nenhuma leitura de outro nó.

## 42. STEP-PIN-01: `pinnedAt`

```jsonc
// .validate: acrescentar ao «OWNER_ONLY_OK»:  && newData.child('pinnedAt').val() === data.child('pinnedAt').val()
"pinnedAt": { ".validate": "newData.isNumber() && (newData.val() === data.val() || (newData.val() === now && !newData.parent().child('archivedAt').exists()))" }
```

- Fixar arquivada (ou fixar e arquivar no mesmo `update`) é negado; arquivar uma fixada **com** `pinnedAt = null` (W18 novo) passa; arquivar **sem** remover (app antigo) também passa e o app novo trata como não fixada (D-P6-2).
- Limite de 3: só no app (D-P6-3).
- W19 ("Apagar conversa") não toca `pinnedAt` (Q-PIN-4 = A). W30 apaga com o nó.
- Custo: 1 leitura de irmão no estado novo, só quando `pinnedAt` muda.

## 43. STEP-MEN-01: `mentions` em mensagens de texto de grupo

```jsonc
"messages": { "$chatId": { "$messageId": {
  // .validate, ramo deletedAt: acrescentar  && !newData.hasChild('mentions')
  "mentions": {
    ".validate": "newData.hasChildren() && !$chatId.contains('_') && newData.parent().child('type').val() === 'text'",
    "$mUid": {
      ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 60
        && newData.parent().parent().child('text').isString()
        && newData.parent().parent().child('text').val().contains('@' + newData.val())
        && $mUid !== auth.uid
        && root.child('chatMembers').child($chatId).child($mUid).exists()
        && !root.child('chatMembers').child($chatId).child($mUid).child('leftAt').exists()
        && !root.child('blocks').child(auth.uid).child($mUid).exists()"
    }
  },
  "$other": { ".validate": false }
}}}
```

- **Só grupo e só texto** (BR-MEN-001): `!$chatId.contains('_')` e `type === 'text'` (imagem com legenda, sistema e 1:1 negados).
- **Nunca o autor:** quem grava é sempre o autor (`senderUid === auth.uid` na criação; edição só pelo autor no `.write`).
- **Membro ativo** no estado antigo (`root`), como o `«WRITER_OK»` do grupo. Conta excluída: a entrada de `chatMembers` já não tem `name` e ganha `leftAt` no W30, então não passa. `mentions: true`, valor `true` e nome fora do texto: negados.
- **Edição (W14):** o `.write` atual já limita a edição ao autor, ao tipo texto, a 15 min e a quem ainda pode enviar, e o `.validate` da mensagem exige `editedAt === now` em toda mudança de mensagem existente: mudar `mentions` fora disso é negado, e mudar só `mentions` também exige `editedAt`. O W14 de grupo regrava o mapa inteiro (ou `null`), então cada menção é conferida contra o texto novo.
- **V17 (confirmada no rascunho):** uma gravação que toca só `messages/g/m/text` **não** reavalia as filhas de `mentions` (irmãs não gravadas). Consequência: um app antigo que edita o texto deixa o mapa antigo (D-P6-4: o app só destaca onde `'@' + nome` aparece no texto, então nada falso aparece). O app novo sempre regrava o mapa.
- **Apagar para todos (W15):** o W15 já grava o **nó inteiro** (remove `mentions` sozinho, também no app antigo); o ramo `deletedAt` passa a negar `mentions` presente.
- Custo: por menção, 3 leituras de `root` (2 em `chatMembers`, 1 em `blocks`) + `contains` em até 1.000 caracteres; até 19 por mensagem. Nenhuma mudança para mensagens sem `mentions`.

## 44. STEP-MEN-02: marca de menção no resumo do mencionado

```jsonc
"conversations": { "$uid": { "$chatId": {
  // .validate: acrescentar
  //   ao «OWNER_ONLY_OK»: && (!data.child('lastMentionAt').exists() || newData.child('lastMentionAt').exists())
  //   no fim («MENTION_PAIR»): && newData.child('lastMentionAt').exists() === newData.child('lastMentionBy').exists()
  "lastMentionAt": { ".validate": "newData.isNumber() && (newData.val() === data.val() || (auth.uid !== $uid && newData.val() === now
      && newData.parent().child('lastMentionBy').val() === auth.uid
      && «NR(4)».child('messages').child($chatId).child(newData.parent().child('lastMessageId').val()).child('createdAt').val() === now
      && «NR(4)».child('messages').child($chatId).child(newData.parent().child('lastMessageId').val()).child('mentions').child($uid).exists()))" },
  "lastMentionBy": { ".validate": "newData.isString() && (newData.val() === data.val() || (newData.val() === auth.uid && newData.parent().child('lastMentionAt').val() === now))" }
}}}
```

- **Quem grava:** só quem não é o dono, só na operação que cria a mensagem para a qual a prévia do resumo aponta (`createdAt === now`; o `«PREVIEW_OK»` já prende o autor dessa mensagem a `auth.uid`) e só se essa mensagem menciona o dono do resumo. Como `mentions` só aceita membros ativos e não bloqueados pelo autor, a marca herda as duas condições. O `.write` atual já só deixa gravar no resumo de membro ativo (`«TARGET_OK»`).
- **Edição não marca** (Q-MEN-5 = A): no W14 a mensagem não tem `createdAt === now`.
- **O dono** só mantém ou apaga (o valor novo exige `auth.uid !== $uid`); apaga os dois juntos no W17 e no W19 (`«MENTION_PAIR»`). **Outro membro** não apaga nem troca (só regrava com uma menção real e nova). Menção sem marca (app modificado): só menos aviso; aceito.
- Bloqueio no sentido "o mencionado bloqueou o autor": a regra não nega (D-P6-6); o app do mencionado esconde a marca e a faixa pelo `lastMentionBy`.
- **W30:** apaga com `conversations/{eu}` (BR-MEN-011). O `lastMentionBy` de um excluído nos resumos dos outros fica até eles abrirem o grupo (uid pseudônimo, como `lastSenderUid`, §5.1).
- Custo: só quando os campos estão no mapa, 2 leituras de `newData` (a mensagem da mesma operação); 1 comparação a mais em toda gravação de resumo.

## 45. Fase 6: premissa, tamanho e o que não muda

| # | Premissa | Resultado |
|---|---|---|
| V17 | Gravar um campo isolado (`messages/g/m/text`) não reavalia irmãs (`mentions/*`); gravar `mentions` reavalia cada filha | **Confirmada** no rascunho (2026-12-31). Repetir no `mentions.rules.test.mts`. |

- Tamanho do arquivo de regras: +~5,6 KB (≈ 100 KB no rascunho com indentação de 2), longe do limite.
- Sem índice novo: tudo é lido do listener de `conversations/me` (A11) e da página de mensagens (A12).
- `«PREVIEW_OK»`, `«UNREAD_OK»`, `«NAME_KEEP_OK»`, `.write` de `conversations` e de `messages`: sem mudança.

---

## 46. Fase 7 (DM-17): encontrar pessoas — visão geral

Desenho de 2026-12-31 a partir de [user-discovery](../requirements/user-discovery/README.md) (Q-DSC-1 a 15 = A). **Validado num rascunho fora do repositório**, montado sobre o rascunho da fase 6 (§40): a suíte atual inteira passa (1.103 testes) e 11 testes de sonda da fase 7 passam (1.114 no total), no emulador `demo-teams`. **Não aplicado em `database.rules.json`.** As expressões abaixo são exatamente as do rascunho; `«SLOT(base, uid, i)»` = `base.child('discoverySettings').child(uid).child('tokens').child('i')`, `«NR(n)»` = `newData` subindo n níveis.

| Passo | Mudança em `database.rules.json` | Arquivo de testes (namespace) |
|---|---|---|
| STEP-DSC-01 | nós `directory`, `discoverySettings`; `users/$uid/name` (entradas acompanham o nome); marcador `deletedUsers` | `rules-tests/discovery.rules.test.mts` (`demo-teams-discovery`) |
| STEP-DSC-02 | `.read` de consulta em `directory` (já vem do DSC-01, ver §48); `sentRequests` com `email` opcional | `rules-tests/discovery-search.rules.test.mts` (`demo-teams-discovery-search`) |
| STEP-DSC-03 | nó `dismissedSuggestions`; marcador | `rules-tests/discovery-suggestions.rules.test.mts` (`demo-teams-discovery-suggestions`) |

Publicação: regras do passo **antes** do app do passo. Rollback: reverter o app; as entradas ficam e podem ser apagadas pelo dono (desligar) ou ficam até a exclusão de conta.

### 46.1 Decisões

| # | Decisão | Por quê |
|---|---|---|
| D-DSC-1 | Diretório plano `directory/{palavra}~{uid} = { uid, name }`, uma entrada por palavra normalizada (até 5). Consulta `orderByKey().startAt(p).endAt(p + '\uf8ff').limitToFirst(20)`. **Sem `.indexOn`** (a ordem por chave não precisa de índice). | Uma consulta só por tecla, sem índice, e as entradas de uma pessoa são achadas por qualquer palavra (Q-DSC-4 = A). `~` separa a palavra do uid (é tirado da palavra na normalização) e mantém a ordem alfabética pela palavra. |
| D-DSC-2 | As palavras ficam também em `discoverySettings/{uid}/tokens/{0..4}` (privado), e **cada entrada precisa de uma vaga** que aponte para ela. Trocar ou apagar uma vaga exige apagar a entrada antiga na mesma operação; o nó da opção só é apagado com o marcador. | Sem isso, um app modificado criaria quantas entradas quisesse (aparecer em todas as buscas, encher o banco). Com as vagas, no máximo 5 entradas por pessoa, nunca órfãs, e o W30 consegue (e é obrigado a) apagar todas. Guardar as palavras também deixa uma versão futura com outra normalização apagar as entradas antigas. |
| D-DSC-3 | A regra **não** prova que a palavra vem do nome (não há normalização de acentos nas regras). Prova só: minúsculas, sem `~`, 1–60, ≤ 5, e `name` = `users/{uid}/name`. | Limitação das regras. Um app modificado pode se indexar sob até 5 palavras quaisquer, mas o resultado mostra o nome real (risco baixo, §51). |
| D-DSC-4 | `users/$uid/name` passa a exigir que cada entrada existente nas vagas tenha o nome novo no estado final. O W2 regrava as entradas. | Um nome trocado não pode continuar público com o valor antigo (FR-DSC-001). Custo: um app antigo de quem está encontrável não consegue trocar o nome até atualizar; aceito (**Q-DM-21 = A**, usuário, 2026-12-31). |
| D-DSC-5 | Opção num nó novo `discoverySettings`, não em `privacySettings`. | `privacySettings` é lido por contatos e gravado inteiro pelo W28 das versões atuais (apagaria o campo novo); a opção e o convite só interessam ao dono. |
| D-DSC-6 | `sentRequests.email` opcional, com `email` **ou** `name` obrigatório. | BR-DSC-007. O aceite (`contacts`) não usa o `sentRequests` (copia de `contactRequests`, que continua com o e-mail do remetente): sem efeito no aceite (testado). |
| D-DSC-7 | Limite de 50 pedidos pendentes enviados **só no app** (BR-DSC-010). | As regras não contam filhos. Um contador exigiria que o destinatário (W5, W6, W9) e o W30 de terceiros o decrementassem no nó do remetente, com corridas e mais uma cópia a manter; um app modificado já envia pedidos sem limite hoje (por e-mail). |

## 47. STEP-DSC-01: `discoverySettings` e `directory` (gravação)

```jsonc
"discoverySettings": { "$uid": {
  ".read":  "auth != null && auth.uid === $uid && «ALIVE»",
  ".write": "auth != null && auth.uid === $uid && «ALIVE» && (newData.exists() || «NR(2)».child('deletedUsers').child(auth.uid).exists())",
  ".validate": "newData.hasChildren(['discoverable', 'updatedAt'])
     && (newData.child('discoverable').val() === true || !newData.child('tokens').exists())
     && «OLD_SLOT(0)» && … && «OLD_SLOT(4)»",
  "discoverable": { ".validate": "newData.isBoolean()" },
  "updatedAt":    { ".validate": "newData.val() === now" },
  "inviteSeenAt": { ".validate": "newData.isNumber() && (newData.val() === now || newData.val() === data.val())" },
  "tokens": { ".validate": "newData.hasChildren()",
    "$i": { ".validate": "$i.matches(/^[0-4]$/) && newData.isString() && newData.val().length >= 1 && newData.val().length <= 60
       && newData.val() === newData.val().toLowerCase() && !newData.val().contains('~')
       && «NR(4)».child('directory').child(newData.val() + '~' + $uid).exists()" } },
  "$other": { ".validate": false }
}},
// «OLD_SLOT(i)»: (!data.child('tokens').child('i').exists()
//                 || newData.child('tokens').child('i').val() === data.child('tokens').child('i').val()
//                 || !«NR(2)».child('directory').child(data.child('tokens').child('i').val() + '~' + $uid).exists())

"directory": {
  ".read": "(§48)",
  "$key": {
    ".read":  "auth != null && «ALIVE»",
    ".write": "auth != null && $key.endsWith('~' + auth.uid) && (!newData.exists() || «ALIVE»)",
    ".validate": "newData.hasChildren(['uid', 'name'])
       && newData.child('name').val() === «NR(2)».child('users').child(auth.uid).child('name').val()
       && «NR(2)».child('discoverySettings').child(auth.uid).child('discoverable').val() === true
       && ((«SLOT(«NR(2)», auth.uid, 0)».exists() && $key === «SLOT(«NR(2)», auth.uid, 0)».val() + '~' + auth.uid) || … até 4)",
    "uid":  { ".validate": "newData.val() === auth.uid" },
    "name": { ".validate": "newData.isString()" },
    "$other": { ".validate": false }          // nunca e-mail nem foto (BR-DSC-002)
  }
}
```

- **Só o dono** grava e apaga a própria entrada (sufixo `~{uid}`); ninguém mais apaga. A entrada exige a opção ligada, a vaga e o nome igual ao de `users` no estado final.
- **Desligar** = `discoverable: false` sem `tokens`; `«OLD_SLOT»` obriga a apagar as entradas na mesma operação (testado: desligar mantendo entradas é negado).
- Vaga apontando para entrada já apagada (o dono apagou só a entrada): aceito, inofensivo (V17: a vaga não é reavaliada); o app sempre grava as duas.
- O `.validate` do pai roda quando um filho é apagado (`tokens/1 = null`): **confirmado** no rascunho (V18c).
- **`users/$uid/name`** (D-DSC-4), acrescentar ao `.validate`, para i de 0 a 4:
  `&& (!«SLOT(«NR(3)», $uid, i)».exists() || !«NR(3)».child('directory').child(«SLOT(«NR(3)», $uid, i)».val() + '~' + $uid).exists() || «NR(3)».child('directory').child(«SLOT(«NR(3)», $uid, i)».val() + '~' + $uid).child('name').val() === newData.val())`
- **Marcador `deletedUsers/$uid/.validate`**, acrescentar: `&& !«NR(2)».child('discoverySettings').child($uid).exists() && !«NR(2)».child('dismissedSuggestions').child($uid).exists()` e, para i de 0 a 4, `&& (!«SLOT(root, $uid, i)».exists() || !«NR(2)».child('directory').child(«SLOT(root, $uid, i)».val() + '~' + $uid).exists())` (a linha de `dismissedSuggestions` pode entrar já no DSC-01: o nó ausente passa).
- Guardas `exists()` antes de concatenar: um `null + '~'` daria erro de avaliação (negaria tudo). Com a guarda, contas sem a opção passam (suíte atual inteira passou).
- Custo: entrada ≈ 12 leituras de `newData`; opção ≈ 5 leituras de `directory` + as das vagas gravadas; `users/name` + 5 verificações em toda gravação do nome (W1, W1b, W2); marcador + 12. Nenhuma leitura de lista.

## 48. STEP-DSC-02: consulta e pedido sem e-mail

```jsonc
"directory": {
  ".read": "auth != null && «ALIVE» && query.orderByKey === true
     && query.limitToFirst != null && query.limitToFirst <= 20
     && query.startAt != null && query.startAt.length >= 3
     && query.endAt === query.startAt + '\uf8ff'"     // no JSON: o caractere U+F8FF (ou o escape \uf8ff dentro da string)
}
```

- Aceita **só** a consulta do app; nega: ler o nó inteiro, `limitToFirst` > 20 ou ausente, `limitToLast`, `orderByChild`, prefixo com menos de 3 caracteres, `endAt` diferente de `startAt + '\uf8ff'` (impede pedir um intervalo largo **e** paginar: com `startAt` = última chave recebida, só as chaves que começam com ela voltam). Leitura por id (`directory/{palavra}~{uid}`) para qualquer logado vivo (sugestões, S-DSC-4).
- **V18 confirmadas no rascunho:** (a) `query.startAt` chega como texto e `.length` funciona; (b) `query.startAt + '\uf8ff'` compara com o `endAt` do SDK; (c) ver §47.
- O `.read` do pai pode ser publicado já no DSC-01 (a consulta só passa a ser usada no DSC-02); publicar junto evita um terceiro deploy. Recomendado: no DSC-01.
- **`sentRequests/$fromUid/$toUid/.validate`:** `newData.hasChildren(['email', 'createdAt'])` → `newData.hasChildren(['createdAt']) && (newData.hasChild('email') || newData.hasChild('name'))`. O resto (par com `contactRequests`, `createdAt === now`) sem mudança. `contactRequests` sem mudança (continua com o e-mail de quem pede).

## 49. STEP-DSC-03: `dismissedSuggestions`

```jsonc
"dismissedSuggestions": { "$uid": {
  ".read":  "auth != null && auth.uid === $uid && «ALIVE»",
  ".write": "auth != null && auth.uid === $uid && !newData.exists() && «NR(2)».child('deletedUsers').child(auth.uid).exists()",
  "$otherUid": {
    ".write": "auth != null && auth.uid === $uid && !data.exists() && newData.exists() && «ALIVE» && $otherUid !== auth.uid && root.child('users').child($otherUid).exists()",
    ".validate": "newData.hasChildren(['dismissedAt'])",
    "dismissedAt": { ".validate": "newData.val() === now" },
    "$other": { ".validate": false }
  }
}}
```

- Criada uma vez, permanente (sem desfazer, BR-DSC-009), como `hiddenMessages`; o nó inteiro só sai no W30. Tamanho limitado pelas pessoas com quem dividi grupos.

## 50. Fase 7: premissas, índices e o que não muda

| # | Premissa | Resultado |
|---|---|---|
| V18 | (a) `query.startAt.length` e (b) `query.startAt + '\uf8ff' === query.endAt` nas regras; (c) `.validate` do pai roda quando só um filho é apagado | **Confirmadas** no rascunho (2026-12-31). Repetir nos arquivos do §46. |

- Índices: nenhum. Tamanho das regras: +~10 KB sobre o rascunho da fase 6.
- `contactRequests`, `contacts`, `publicProfiles`, `privacySettings`, `blocks`: sem mudança.

## 51. Revisão de segurança (primeira leitura pública por consulta)

**O que fica público:** para **qualquer logado vivo**, e só de quem ligou a opção (desligada por padrão, Q-DSC-1 = A): o nome exibido e o uid. Sem e-mail, sem foto, sem contatos, sem grupos. Qualquer pessoa pode criar uma conta (cadastro aberto), então "logado" não é barreira de identidade.

| Risco | O que as regras limitam | O que não limitam / mitigação |
|---|---|---|
| **Cópia do diretório (scraping)** | 20 por consulta; prefixo ≥ 3; nenhuma paginação dentro do prefixo (D-DSC-1, §48); nada sem consulta | O número de consultas por pessoa e por tempo (as regras não contam leituras; sem servidor; App Check não funciona no Expo Go). Copiar tudo = percorrer prefixos de 3 letras e estender os que voltam cheios: com N encontráveis, da ordem de N/20 consultas mais as de 3 letras (~17 mil para a-z + 0-9). Aceito (Q-DSC-7 = A). Mitigação: opção desligada por padrão; desligar apaga na hora (uma cópia feita antes não pode ser desfeita; o texto da opção avisa). |
| **Enumeração por id** | Precisa da palavra + uid | Quem já conhece o nome e o uid (ex.: grupo em comum) descobre se a pessoa está encontrável. É o uso das sugestões (S-DSC-4). |
| **Uso do uid copiado** | Pedido segue as regras de hoje (bloqueio, duplicado, conta excluída); `publicProfiles`, `presence`, `privacySettings` continuam só para contatos/pedido | Spam de pedidos por app modificado: o limite de 50 é só do app (D-DSC-7); o mesmo já vale hoje por e-mail. Mitigação: bloquear (BR-CON-007). Com um pedido enviado, o remetente lê o perfil público (nome e foto) do destinatário, como hoje. |
| **Poluir a busca / encher o banco** | ≤ 5 entradas por pessoa, nome real obrigatório, só o dono grava, nunca órfãs (D-DSC-2) | Palavras não provadas contra o nome (D-DSC-3): até 5 palavras quaisquer, mostrando o nome real. |
| **Nome antigo público** | W2 obrigado a atualizar as entradas (D-DSC-4) | — |
| **Conta excluída no diretório** | O marcador exige as entradas apagadas | — |
| **Injeção / consulta montada pelo usuário** | A regra só aceita a forma exata | O app monta a consulta com o prefixo normalizado (texto), nunca um objeto vindo da entrada do usuário. |
| **Leitura por conta excluída ou anônimo** | `«ALIVE»` e `auth != null` | — |

**LGPD:** base legal = consentimento (opt-in explícito, art. 7º, I; padrão desligado, art. 46 e privacidade por padrão); finalidade = ser encontrado para pedidos de contato; mínimo (nome + uid); revogação imediata (desligar apaga); apagado no W30; a opção e as dispensadas entram na exportação (BR-DSC-011).
