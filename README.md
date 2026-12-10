# teams

Chat estilo Teams feito com **React Native + TypeScript + Firebase** (Auth + Realtime Database).
Projeto de estudo: cadastre-se, adicione um contato pelo e-mail e, depois que ele aceitar o pedido, converse em tempo real.

## Stack

- Expo SDK 58 · React Native 0.88 · React 19 · TypeScript (`strict` + `noUncheckedIndexedAccess`)
- Firebase JS SDK 13 (modular): Authentication e Realtime Database
- React Navigation 7 (native stack + material top tabs)
- Zod para validar entrada do usuário e dados lidos do banco

## Estrutura

```
src/
  config/        # inicialização do Firebase (única) e configuração do app cliente
  lib/           # utilitários sem regra de negócio (chaves, erros, validação, listeners)
  modules/
    auth/        # cadastro, login, logout, redefinição de senha
    contacts/    # pedidos de contato e lista de contatos
    chat/        # mensagens e resumo das conversas
  hooks/         # sessão (AuthProvider), assinaturas em tempo real, ações assíncronas
  navigation/    # rotas tipadas
  screens/       # telas
  components/    # UI compartilhada e tema
database.rules.json   # Security Rules do Realtime Database
rules-tests/          # testes das regras (Firebase Emulator)
```

## Modelo de dados (Realtime Database)

| Caminho | Conteúdo | Quem lê / escreve |
|---|---|---|
| `users/{uid}` | `name`, `email`, `createdAt` | só o próprio usuário |
| `userEmails/{emailKey}` | `uid` (índice para achar usuário pelo e-mail) | lookup de uma chave por usuários logados; escrita só pelo dono do e-mail |
| `contactRequests/{toUid}/{fromUid}` | `name`, `email`, `createdAt` | remetente cria (com o próprio nome/e-mail); destinatário lê e apaga |
| `contacts/{uid}/{contactUid}` | `name`, `email`, `createdAt` | só o dono lê; criado ao aceitar um pedido existente |
| `conversations/{uid}/{otherUid}` | `name`, `email`, `lastMessage`, `updatedAt` | só o dono lê; contatos atualizam |
| `messages/{uidA_uidB}/{messageId}` | `senderUid`, `text`, `createdAt` | só os dois participantes, se forem contatos; mensagens não podem ser editadas |

`emailKey` = e-mail em minúsculas com `.` trocado por `,`.

## Rodando

Requisitos: Node ≥ 22.11. Para emuladores: Android Studio (AVD) e/ou Xcode (Simulator).

O app usa o fluxo gerenciado do **Expo (SDK 58)** e roda direto no **Expo Go** — não precisa compilar código nativo.

```sh
npm install
npm run android        # abre no emulador Android (instala o Expo Go se preciso)
npm run ios            # abre no simulador iOS
npm start              # só o servidor; depois tecle "a" (Android) ou "i" (iOS)
```

Para gerar um app nativo (development build ou loja): `npx expo prebuild` cria as pastas
`android/` e `ios/` (ignoradas pelo git) e `npx expo run:android` / `npx expo run:ios` compila.

## Qualidade

```sh
npm run typecheck      # tsc --noEmit
npm run lint
npm test               # testes unitários (Jest)
npm run test:rules     # Security Rules no Firebase Emulator (requer JDK 21+)
```

`test:rules` usa o projeto `demo-teams`: o emulador nunca acessa o projeto real.
Para desenvolver contra o emulador, ative `USE_FIREBASE_EMULATOR` em `src/config/firebase.config.ts`.

## Publicando as regras

```sh
npx firebase login
npx firebase deploy --only database
```
