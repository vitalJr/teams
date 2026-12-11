# Desenho das Security Rules (Realtime Database)

> Rascunho para o desenvolvimento. **Não é o `database.rules.json` final** e não foi executado no emulador. Cada trecho precisa dos testes de [`rules-tests.md`](rules-tests.md) antes do deploy.
> As macros `«NOME»` devem ser expandidas no texto (o RTDB não tem funções). Mantenha esta tabela de macros como comentário de referência ao expandir.

## 1. Macros

Constantes: 30 dias = `2592000000`, 7 dias = `604800000`, 60 min = `3600000`, 15 min = `900000`.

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
| `«JPEG(max)»` | `newData.isString() && newData.val().length <= max && newData.val().beginsWith('data:image/jpeg;base64,')` | Fotos e imagens. Para `max <= 20000` acrescentar `&& newData.val().matches(/^data:image\/jpeg;base64,[A-Za-z0-9+\/]+={0,2}$/)`. |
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

"publicProfiles": { "$uid": {
  ".read": "auth != null && (auth.uid === $uid || root.child('contacts').child(auth.uid).child($uid).exists() || root.child('contactRequests').child(auth.uid).child($uid).exists() || root.child('sentRequests').child(auth.uid).child($uid).child('createdAt').val() > now - 2592000000)",
  ".write": "auth != null && auth.uid === $uid && (!newData.exists() || «ALIVE»)",
  ".validate": "newData.hasChildren(['name','updatedAt'])",
  "name": { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 60 && newData.val() === «NR(3)».child('users').child($uid).child('name').val()" },
  "photo": { ".validate": "«JPEG(20000)»" },
  "updatedAt": { ".validate": "newData.val() === now" },
  "$other": { ".validate": false }
}}
```

Notas: a leitura usa `sentRequests` (e não `contactRequests/{outro}/{eu}`) para que a recusa não mude o que o remetente vê (Q6 = A). Em grupos, os não contatos veem o nome copiado em `chatMembers/{g}/{uid}/name` e as iniciais (BR-PRF-006).

## 4. Pedidos

```jsonc
"contactRequests": { "$toUid": {
  ".read":  "auth != null && auth.uid === $toUid",
  ".write": "auth != null && auth.uid === $toUid && !newData.exists()",          // limpar tudo (exclusão de conta)
  "$fromUid": {
    ".write": "auth != null && (newData.exists() ? «REQ_CREATE_OK» : (auth.uid === $fromUid || auth.uid === $toUid))",
    ".validate": "newData.hasChildren(['name','email','createdAt']) && «NR(3)».child('sentRequests').child($fromUid).child($toUid).child('createdAt').val() === now",
    "name":  { ".validate": "newData.val() === root.child('users').child(auth.uid).child('name').val()" },
    "email": { ".validate": "newData.val() === auth.token.email" },
    "createdAt": { ".validate": "newData.val() === now" },
    "$other": { ".validate": false }
  }
}},
```

> **Fase 1 (STEP-SEC-01, implementado em `database.rules.json`):** só as linhas de remetente, `«ALIVE»`, destinatário existe, `deletedUsers` do destinatário e contatos (nos dois sentidos), mais `!root.child('contactRequests').child($fromUid).child($toUid).exists()` **sem prazo**. Sem `sentRequests` no `.validate`. As condições de prazo, `blocks` e `declinedRequests` entram na fase 2 (README §11, passo 2).

`«REQ_CREATE_OK»` (BR-SEC-002, BR-REQ-001/005/007, BR-CON-003, BR-DEL-003):

```
auth.uid === $fromUid && $fromUid !== $toUid && «ALIVE»
&& root.child('users').child($toUid).exists()
&& !root.child('deletedUsers').child($toUid).exists()
&& !root.child('contacts').child($toUid).child($fromUid).exists()
&& (!data.exists() || data.child('createdAt').val() <= now - 2592000000)                       // só sobrescreve vencido
&& (!root.child('contactRequests').child($fromUid).child($toUid).exists()
    || root.child('contactRequests').child($fromUid).child($toUid).child('createdAt').val() <= now - 2592000000)  // cruzado válido
&& !root.child('blocks').child($toUid).child($fromUid).exists()
&& !root.child('blocks').child($fromUid).child($toUid).exists()
&& (!root.child('declinedRequests').child($toUid).child($fromUid).exists()
    || root.child('declinedRequests').child($toUid).child($fromUid).child('declinedAt').val() <= now - 604800000)
```

```jsonc
"sentRequests": { "$fromUid": {
  ".read":  "auth != null && auth.uid === $fromUid",
  ".write": "auth != null && auth.uid === $fromUid && !newData.exists()",
  "$toUid": {
    ".write": "auth != null && (newData.exists() ? (auth.uid === $fromUid && «ALIVE») : (auth.uid === $fromUid || auth.uid === $toUid))",
    ".validate": "newData.hasChildren(['email','createdAt']) && «NR(3)».child('contactRequests').child($toUid).child($fromUid).child('createdAt').val() === now",
    "name":  { ".validate": "newData.isString() && newData.val().length >= 1 && newData.val().length <= 60" },
    "email": { ".validate": "newData.isString() && newData.val().length >= 3 && newData.val().length <= 254" },
    "createdAt": { ".validate": "newData.val() === now" },
    "$other": { ".validate": false }
  }
}},

"declinedRequests": { "$toUid": {
  ".read":  "auth != null && auth.uid === $toUid",
  ".write": "auth != null && auth.uid === $toUid && (!newData.exists() || «ALIVE»)",
  "$fromUid": {
    ".validate": "newData.hasChildren(['declinedAt']) && $fromUid !== $toUid",
    "declinedAt": { ".validate": "newData.val() === now" },
    "$other": { ".validate": false }
  }
}}
```

Os dois lados (`contactRequests` ⇄ `sentRequests`) exigem o outro no estado novo com o mesmo `createdAt === now`: nenhum dos dois existe sozinho na criação.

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

> **Fase 1 (STEP-SEC-01, implementado):** sem a condição de prazo (`> now - 2592000000`, entra na fase 2) e sem `!data.exists()`; em troca, a criação exige o lado oposto no estado novo: `«NR(3)».child('contacts').child($contactUid).child($uid).exists()`. A exclusão também é simétrica: `(auth.uid === $uid || auth.uid === $contactUid) && !«NR(3)».child('contacts').child($contactUid).child($uid).exists()` (W8 apaga os dois lados; um lado só é negado).

`«CONTACT_CREATE_OK»` (aceite; vencido rejeitado; o pedido precisa ser consumido na mesma operação):

```
(auth.uid === $uid
   && root.child('contactRequests').child($uid).child($contactUid).child('createdAt').val() > now - 2592000000
   && !«NR(3)».child('contactRequests').child($uid).child($contactUid).exists()
   && !root.child('deletedUsers').child($contactUid).exists())
|| (auth.uid === $contactUid
   && root.child('contactRequests').child($contactUid).child($uid).child('createdAt').val() > now - 2592000000
   && !«NR(3)».child('contactRequests').child($contactUid).child($uid).exists()
   && !root.child('deletedUsers').child($uid).exists())
```

```jsonc
"blocks": { "$uid": {
  ".read":  "auth != null && auth.uid === $uid",
  ".write": "auth != null && auth.uid === $uid && !newData.exists()",
  "$blockedUid": {
    ".write": "auth != null && auth.uid === $uid && (!newData.exists() || («ALIVE» && $blockedUid !== $uid))",
    ".validate": "newData.hasChildren(['name','email','createdAt'])",
    "name":  { ".validate": "newData.isString() && newData.val().length <= 60" },
    "email": { ".validate": "newData.isString() && newData.val().length <= 254" },
    "createdAt": { ".validate": "«CREATED_NOW»" },
    "$other": { ".validate": false }
  }
}}
```

Bloqueio e "Enviados" do bloqueado (BR-CON-007): a regra de `sentRequests/$fromUid/$toUid` permite que o destinatário apague a entrada (necessário na exclusão de conta), mas o bloqueio (W9) **não** a apaga; o pedido continua pendente para o bloqueado até vencer. O teste correspondente verifica o estado após W9.

## 6. Grupos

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

```jsonc
"conversations": { "$uid": {
  ".read":  "auth != null && auth.uid === $uid",
  ".write": "auth != null && auth.uid === $uid && !newData.exists()",
  "$chatId": {
    ".write": "auth != null && «ALIVE» && (auth.uid === $uid || (newData.exists() && «WRITER_OK» && «TARGET_OK»))",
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

- `«OWNER_ONLY_OK»`: `auth.uid === $uid || (newData.child('archivedAt').val() === data.child('archivedAt').val() && newData.child('clearedAt').val() === data.child('clearedAt').val())` [V3]
- `«NAME_KEEP_OK»` (outro membro não apaga o nome do grupo; no 1:1 o outro pode apagar `name`/`email`, usado na exclusão de conta): `auth.uid === $uid || «DIRECT» || !data.child('name').exists() || newData.child('name').exists()`

O que isso impede: texto/data falsos no resumo do outro; inflar `unreadCount` sem mensagem nova; zerar o contador do outro; arquivar/limpar a conversa do outro; apagar o resumo do outro (`newData.exists()` obrigatório); escrever no resumo de quem saiu do grupo; renomear o grupo no resumo de alguém sem ser admin (BR-GRP-008); gravar nome/e-mail do outro diferente da fonte.

## 9. Leitura, digitação, presença, privacidade

```jsonc
"chatReads": { "$chatId": { "$uid": {
  ".read":  "auth != null && (auth.uid === $uid || («PARTICIPANT» && root.child('privacySettings').child($uid).child('showReadReceipts').val() !== false && root.child('privacySettings').child(auth.uid).child('showReadReceipts').val() !== false))",
  ".write": "auth != null && auth.uid === $uid && (!newData.exists() || («ALIVE» && «PARTICIPANT»))",
  ".validate": "newData.hasChildren(['lastReadAt'])",
  "lastReadAt": { ".validate": "newData.val() === now" },
  "$other": { ".validate": false }
}}},

"typing": { "$chatId": {
  ".read": "auth != null && «ACTIVE»",
  "$uid": {
    ".write": "auth != null && auth.uid === $uid && (!newData.exists() || «CAN_SEND»)",
    ".validate": "newData.hasChildren(['updatedAt'])",
    "updatedAt": { ".validate": "newData.val() === now" },
    "$other": { ".validate": false }
  }
}},

"presence": { "$uid": {
  ".read":  "auth != null && (auth.uid === $uid || (root.child('contacts').child(auth.uid).child($uid).exists() && root.child('privacySettings').child($uid).child('showPresence').val() !== false && root.child('privacySettings').child(auth.uid).child('showPresence').val() !== false))",
  ".write": "auth != null && auth.uid === $uid && (!newData.exists() || «ALIVE»)",
  "connections": { "$connId": { ".validate": "newData.val() === true" } },
  "lastSeenAt":  { ".validate": "newData.isNumber() && newData.val() <= now" },
  "$other": { ".validate": false }
}},

"privacySettings": { "$uid": {
  ".read":  "auth != null",
  ".write": "auth != null && auth.uid === $uid && (!newData.exists() || «ALIVE»)",
  ".validate": "newData.hasChildren(['showPresence','showReadReceipts','updatedAt'])",
  "showPresence":     { ".validate": "newData.isBoolean()" },
  "showReadReceipts": { ".validate": "newData.isBoolean()" },
  "updatedAt":        { ".validate": "newData.val() === now" },
  "$other": { ".validate": false }
}}
```

Notas:
- Quando a regra recusa um listener (privacidade desligada, contato removido), o SDK cancela o listener. O app escuta `privacySettings/{uid}` do outro (legível por todos os logados) e só abre o listener de `presence`/`chatReads` quando ele é permitido; ao mudar, reabre.
- "Digitando": o app trata cada evento como "digitando agora" e esconde após 5 s pelo relógio local (evita diferença de relógio com `updatedAt`).

## 10. Mensagens ocultas e exclusão de conta

```jsonc
"hiddenMessages": { "$uid": {
  ".read":  "auth != null && auth.uid === $uid",
  ".write": "auth != null && auth.uid === $uid && (!newData.exists() || «ALIVE»)",
  "$chatId": { "$messageId": { ".validate": "newData.val() === true" } }
}},

"deletedUsers": { "$uid": {
  ".read":  "auth != null",
  ".write": "auth != null && auth.uid === $uid && !data.exists() && newData.exists()",
  ".validate": "newData.hasChildren(['deletedAt']) && !«NR(2)».child('users').child($uid).exists() && !«NR(2)».child('publicProfiles').child($uid).exists() && !«NR(2)».child('userEmails').child(auth.token.email.toLowerCase().replace('.', ',')).exists()",
  "deletedAt": { ".validate": "newData.val() === now" },
  "$other": { ".validate": false }
}}
```

O marcador só pode ser gravado na mesma operação que apaga perfil, perfil público e índice de e-mail; depois dele, `«ALIVE»` bloqueia qualquer criação ou alteração com esse uid (BR-DEL-003). Nunca é apagado.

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
