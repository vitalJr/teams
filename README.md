# Prosa (teams)

**A real-time 1:1 chat app for iOS and Android, built with React Native, Expo, TypeScript and Firebase.**

![React Native](https://img.shields.io/badge/React_Native-0.88-61DAFB?logo=react&logoColor=white)
![Expo](https://img.shields.io/badge/Expo-SDK_58-000020?logo=expo&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Auth_%2B_Realtime_DB-FFCA28?logo=firebase&logoColor=black)

> **Work in progress.** The core chat experience is complete and new features are added step by step (see [Roadmap](#roadmap)).

---

## Overview

Prosa is a messaging app inspired by Microsoft Teams. You create an account, send a contact request to someone by e-mail and, once they accept, you can chat with them in real time, including text and compressed images.

It is a portfolio project with two deliberate constraints:

- **Zero cost:** only the free Firebase Spark plan (Authentication + Realtime Database). No Cloud Functions, no Cloud Storage, no backend server.
- **No native build:** the app runs in **Expo Go** on iOS and Android.

Because there is no server, every business rule that protects another user's data is enforced by **Firebase Security Rules** and validated by an automated emulator test suite.

## Screenshots

These are the UI designs the app implements, with a custom design system and light and dark themes. Some mock data shows planned features, such as a group conversation in the list.

<table>
  <tr>
    <td align="center"><img src="docs/design/design-refresh/images/login-light-mobile.png" width="200" alt="Login screen"><br><sub>Login</sub></td>
    <td align="center"><img src="docs/design/design-refresh/images/conversations-light-mobile.png" width="200" alt="Conversations list with unread badges"><br><sub>Conversations</sub></td>
    <td align="center"><img src="docs/design/design-refresh/images/prs-header-light-online.png" width="200" alt="Chat with online status"><br><sub>Chat with online status</sub></td>
    <td align="center"><img src="docs/design/design-refresh/images/chat-light-images.png" width="200" alt="Chat with images"><br><sub>Images in chat</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/design/design-refresh/images/add-contact-light-mobile.png" width="200" alt="Add contact by e-mail"><br><sub>Add contact by e-mail</sub></td>
    <td align="center"><img src="docs/design/design-refresh/images/requests-received-light-mobile.png" width="200" alt="Received contact requests"><br><sub>Contact requests</sub></td>
    <td align="center"><img src="docs/design/design-refresh/images/account-light-photo.png" width="200" alt="Account screen"><br><sub>My account</sub></td>
    <td align="center"><img src="docs/design/design-refresh/images/msg-archived-list-light.png" width="200" alt="Archived conversations"><br><sub>Archived conversations</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/design/design-refresh/images/conversations-dark-mobile.png" width="200" alt="Conversations in dark theme"><br><sub>Conversations (dark)</sub></td>
    <td align="center"><img src="docs/design/design-refresh/images/chat-dark-images.png" width="200" alt="Chat with images in dark theme"><br><sub>Images in chat (dark)</sub></td>
    <td></td>
    <td></td>
  </tr>
</table>

## Features

### Auth & account
- Sign up, log in, password reset and sign out (with confirmation).
- E-mail verification with an in-app reminder. Minimum password length of 8 characters.
- Change password from the **My account** screen.
- Profile with a display name and a compact profile photo. Accounts without a profile get a "Complete your profile" screen.

### Contacts
- Send contact requests by e-mail. Received and sent requests have their own tabs.
- Accept, decline or cancel requests. You can open the requester's profile before deciding.
- Contact profile screen, remove a contact, block and unblock users, and a blocked-users list.

### Messaging
- Real-time 1:1 chat with timestamps and day separators.
- Delivery status (sending, sent, failed) with retry. Messages appear right away, even offline.
- Full message history, with older messages loaded on demand.
- Images: compressed on the device (up to 1024 px), shown as a thumbnail first, with a full-screen viewer (pinch to zoom) and save to gallery.
- Message menu: copy text and "delete for me".
- Online and last-seen status, with a privacy setting to hide it.
- In-app notifications: a banner at the top for new messages and contact requests.

### Conversations
- Unread counters per conversation and badges on the tabs.
- Search that filters conversations and contacts as you type.
- Archive and unarchive conversations (with undo) in a separate **Archived** list.
- Clear a conversation's history for yourself.
- Read-only conversation after a contact is removed or blocked.

### Privacy & security
- Server-side enforcement of every rule that protects other users' data (Security Rules, not only UI checks).
- Data you read is private by default. For example, profiles are visible only to contacts and to people in a pending request.
- Profile and conversation data copied to other users is tied to its source by the rules, so it can't be faked.

### Design
- Custom design system with light and dark themes that follow the system setting, accessible color contrast (WCAG 2.2 AA target) and screen-reader labels.

## Tech stack

| Technology | Why |
|---|---|
| **React Native 0.88 + React 19** | One codebase for iOS and Android. |
| **Expo SDK 58** (managed workflow) | Runs in Expo Go with no native build, plus image picker, image manipulator, media library and clipboard modules. |
| **TypeScript 6** (`strict`, `noUncheckedIndexedAccess`) | Catches null and index errors at compile time. |
| **Firebase JS SDK 13** (modular) | Authentication and Realtime Database. Real-time listeners, offline support and atomic multi-path writes. |
| **Zod 4** | Validates user input and every piece of data read from or written to the database. |
| **React Navigation 7** | Typed native stack and bottom tabs. |
| **Jest 30 + jest-expo** | Unit tests for logic, hooks and schemas. |
| **@firebase/rules-unit-testing + Firebase Emulator** | Automated tests for the Security Rules. |
| **ESLint + Prettier** | Consistent code style. |

## Architecture

```
src/
  config/        # single Firebase initialization and client config
  lib/           # pure utilities with no business rules (keys, errors, dates, validation, listeners)
  modules/       # services and Zod schemas per domain
    auth/  chat/  contacts/  profile/  presence/  notices/  connection/
  hooks/         # session (AuthProvider), real-time subscriptions, async actions
  navigation/    # typed routes, root navigator, global watchers (presence, in-app notices)
  screens/       # screens grouped by area (auth, home tabs, chat, contacts, account)
  components/    # shared UI, theme tokens (light/dark)
database.rules.json   # Realtime Database Security Rules
rules-tests/          # Security Rules tests (Firebase Emulator)
docs/                 # requirements, data model and design
```

**Key decisions**
- **Modular Firebase SDK, initialized once:** screens never call Firebase directly. They go through services in `src/modules`.
- **Zod at the boundaries:** user input and database reads are validated. Invalid data is dropped or degraded instead of crashing the UI.
- **Atomic multi-path writes:** operations that touch several users (for example, accepting a request or sending a message) are one `update()`, and the Security Rules check the final state.
- **Offline handling:** connection state is watched, and messages go into an outbox with a visible status and retry.
- **Typed navigation:** route params are typed end to end with React Navigation's TypeScript support.

### Data model (Firebase Realtime Database)

| Path | Contents | Who can read |
|---|---|---|
| `users/{uid}` | `name`, `email`, `createdAt` | owner only |
| `userEmails/{emailKey}` | `uid` (lookup index by e-mail) | signed-in users, one key at a time |
| `publicProfiles/{uid}` | `name`, `photo?` (compact JPEG), `updatedAt` | owner, contacts, people in a pending request |
| `contactRequests/{toUid}/{fromUid}` | sender's `name`, `email`, `createdAt` | recipient |
| `sentRequests/{fromUid}/{toUid}` | mirror of the request for the sender | sender |
| `contacts/{uid}/{contactUid}` | `name`, `email`, `createdAt` | owner |
| `blocks/{blockerUid}/{blockedUid}` | `name`, `email`, `createdAt` | owner |
| `conversations/{uid}/{chatId}` | last message preview, `unreadCount`, `archivedAt?`, `clearedAt?` | owner |
| `messages/{chatId}/{messageId}` | `senderUid`, `type` (`text` / `image`), `text`, `image` thumbnail, `createdAt` | the two participants |
| `attachments/{chatId}/{messageId}` | full-size image (JPEG, up to about 150 KB) | the two participants, by id only |
| `hiddenMessages/{uid}/{chatId}/{messageId}` | "delete for me" marker | owner |
| `presence/{uid}` | active connections, `lastSeenAt` | contacts, if both share presence |
| `privacySettings/{uid}` | `showPresence`, `showReadReceipts` | owner and contacts |

`chatId` for a 1:1 chat is `uidA_uidB` (sorted). `emailKey` is the lower-case e-mail with `.` replaced by `,`. Timestamps are always set by the server. The full model, with keys, write sets and retention, is in [`docs/data-model/`](docs/data-model/README.md).

## Security & quality

- **Security Rules** ([`database.rules.json`](database.rules.json)) enforce authorization, data shapes, server timestamps and cross-user invariants. For example, a conversation preview must match a real message, and blocking someone must remove the contact and pending requests in the same write.
- **Rules tests:** 298 tests (allowed cases and abuse cases) run against the Firebase Emulator in [`rules-tests/`](rules-tests/), using the `demo-teams` project, so they never touch the real project.
- **Unit tests:** 1,226 Jest tests in 70 suites, covering services, hooks, schemas and utilities.
- **Strict TypeScript** and **ESLint** (`@react-native` config).

## Getting started

**Requirements**
- Node.js 22.11 or later
- Expo Go on a device, or Android Studio (emulator) and/or Xcode (iOS Simulator)
- JDK 21 or later, only to run the Security Rules tests

**Install and run**

```sh
npm install
npm run android        # open in the Android emulator (installs Expo Go if needed)
npm run ios            # open in the iOS Simulator
npm start              # dev server only; then press "a" (Android) or "i" (iOS)
```

The app connects to the Firebase project set in `src/config/firebase.config.ts`. To use your own project, replace that config with your Firebase web app config. To develop against the local emulator, set `USE_FIREBASE_EMULATOR` to `true` in the same file and start the Firebase emulators.

For a native build (development build or store), `npx expo prebuild` generates the `android/` and `ios/` folders (git-ignored). Then `npx expo run:android` or `npx expo run:ios` compiles the app.

**Quality checks**

```sh
npm run typecheck      # tsc --noEmit
npm run lint           # ESLint
npm test               # unit tests (Jest)
npm run test:rules     # Security Rules tests on the Firebase Emulator (needs JDK 21+)
```

**Deploying the Security Rules**

```sh
npx firebase login
npx firebase deploy --only database
```

## Documentation & process

The project follows a requirements-driven process. Each feature is specified before it's built, then implemented in small, verified steps (`STEP-…`), one pull request per step.

- [`docs/requirements/`](docs/requirements/README.md): feature requirements, business rules, phase plan and implementation order.
- [`docs/data-model/`](docs/data-model/README.md): database paths, Security Rules design, atomic write sets and the rules test plan.
- [`docs/design/`](docs/design/README.md): design system (color tokens, typography, components), light and dark themes, screen specs and mockups.

The documents are written in Portuguese.

## Roadmap

**Done:** phases 1 and 2 (everyday chat, contacts, account and profile). From phase 3: images, in-app notifications, online and last-seen status, the message menu with "delete for me", archiving conversations and clearing a conversation.

**Next (phase 3):**
- [ ] Group chats (create, leave, manage members and admins)
- [ ] Edit messages and delete them for everyone
- [ ] Typing indicator and read receipts

**Later:** phase 4 (account deletion), still to be planned.

## Author

<!-- TODO: add your name -->
<!-- TODO: add your LinkedIn -->
GitHub: [@vitalJr](https://github.com/vitalJr)
