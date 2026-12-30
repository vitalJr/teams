# Prosa (teams)

**A social app for iOS and Android, with an Orkut-inspired social area for your contacts and real-time 1:1 and group chats, built with React Native, Expo, TypeScript and Firebase.**

![React Native](https://img.shields.io/badge/React_Native-0.88-61DAFB?logo=react&logoColor=white)
![Expo](https://img.shields.io/badge/Expo-SDK_58-000020?logo=expo&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Auth_%2B_Realtime_DB-FFCA28?logo=firebase&logoColor=black)

---

## Overview

Prosa started as a messaging app inspired by Microsoft Teams and grew into a small social network inspired by the old Orkut. You create an account, send a contact request to someone by e-mail and, once they accept, you see each other's social profile, scraps, testimonials and posts, and you can chat in real time, one to one or in groups, with text and compressed images. The app opens on **Novidades** (news), the social feed; your conversations are one tap away. The app's interface is in Portuguese.

It is a portfolio project with deliberate constraints:

- **Zero cost:** only the free Firebase **Spark** plan, using Authentication and the **Realtime Database**. No Cloud Functions, no Cloud Storage, no backend server.
- **No native build:** the app runs in **Expo Go** on iOS and Android. Notifications are in-app banners, not push notifications.

Because there is no server, every business rule that protects another user's data is enforced by **Firebase Security Rules** and checked by an automated test suite that runs on the Firebase Emulator.

## Features

### Account and security
- Sign up, log in, password reset and sign out (with confirmation).
- E-mail verification with an in-app reminder. Passwords need at least 8 characters.
- Change your password from the **Conta** (account) tab.
- **Delete your account:** you confirm with your current password, and one atomic write removes your data, including all your social content: your social profile, posts and photos with their likes and comments, the scraps and testimonials you received, the scraps, testimonials, comments, likes and visits you left on other people's profiles and posts (counters are adjusted), and your visitor list. Other users then see "Usuário excluído" (deleted user) in place of your name.
- **"Baixar meus dados" (download my data):** exports your profile, contacts, blocked users, requests, the messages you can see and your social content (social profile, your posts with their like and comment counts, scraps and testimonials you received and wrote, your comments, your visit setting and the visits you made) to a `.json` file that is created on your device and shared through the system share sheet.

### Profile
- Display name and a compact profile photo. Accounts without a profile see a "Complete your profile" screen.
- Profiles are visible only to your contacts and to people in a pending request with you.

### Social area (home screen)
Everything in the social area is visible to your contacts only. Blocked users and deleted accounts see nothing.
- **Novidades (news):** the first tab and the screen the app opens on. It shows your posts and your contacts' posts, newest first, with a "What's new?" prompt to post. A "Novas postagens" (new posts) pill appears when contacts post, so the list never jumps while you read. The header has "New post", your profile (with a dot for pending testimonials) and the **conversations icon** with the number of conversations with unread messages.
- **Rich social profile:** a profile page with "Sobre mim" (about me), "Humor" (mood) and "Interesses" (interests), plus cards for recent visitors, scraps, testimonials, photos and posts.
- **Scraps (recados):** public notes that contacts write on your profile, newest first. You can delete any scrap on your profile; authors can delete their own.
- **Testimonials (depoimentos):** a contact writes about you, and it appears on your profile only after you approve it. Editing an approved testimonial sends it back for approval.
- **Posts:** text and/or one photo (compressed on the device), on your profile and in your contacts' feed. Posts are not edited, only deleted.
- **Likes and comments:** one like per person per post, with a list of who liked it, and short comments in the post screen. New scraps, testimonials and comments show up live while the screen is open.
- **Automatic photo album:** the "Fotos" section collects the photos of your posts (up to 50 posts with a photo per person).
- **Recent visitors (opt-in):** off by default. When you and a contact both turn on "Compartilhar minhas visitas" (share my visits), you see who opened your profile in the last 30 days. Turning it off deletes your visits and your visitor list.
- **Report and block:** report a scrap, testimonial, post or comment from someone else. The report blocks the author and keeps a copy of the content for review by the project owner in the Firebase console.
- **In-app notices** for a new scrap, a testimonial waiting for approval and a new comment on your post.

### Contacts and blocking
- Send contact requests by e-mail. Received and sent requests have their own tab (**Pedidos**).
- Accept, decline or cancel requests. You can open the requester's profile before deciding.
- Contact profile screen, remove a contact, block and unblock users, and a blocked-users list.
- After a contact is removed or blocked, the conversation stays visible but read-only.

### 1:1 and group chats
- Real-time chat with timestamps and day separators.
- Groups of 3 to 20 members created from your contacts. Admins can rename the group, add and remove members and promote other members to admin. Anyone can leave. System messages record these changes.
- Delivery status (sending, sent, failed) with retry. Messages show up right away, even offline.
- Full history, with older messages loaded on demand.
- **Images:** compressed on the device (up to 1024 px), shown as a thumbnail first, with a full-screen viewer (pinch to zoom) and save to gallery.
- **Message menu:** copy, edit (text messages, within 15 minutes), delete for everyone (within 60 minutes) and delete for me.

### Presence, typing and read receipts
- Online and last-seen status.
- Typing indicator in the chat and in the conversation list, including who is typing in a group.
- Read receipts (double check), in 1:1 and group chats.
- Privacy settings to hide your online status and your read receipts. Both settings work both ways: if you hide yours, you don't see other people's.

### Conversations
- The conversation list opens from the conversations icon on Novidades, with "Back" to the feed. The tab bar is Novidades, Contatos (contacts), Pedidos (requests) and Conta (account).
- Unread counters per conversation, the number of conversations with unread messages on the conversations icon, and badges on the tabs.
- Search that filters conversations and contacts as you type.
- Archive and unarchive conversations (with undo) in a separate **Arquivadas** (archived) list.
- Clear a conversation's history for yourself.
- **In-app notifications:** a banner at the top of the screen for new messages and contact requests.

### Privacy and security
- Every rule that protects other users' data is enforced on the server by the Security Rules, not only by checks in the UI.
- Data is private by default. For example, presence is shared only between contacts, and messages are readable only by the conversation's participants.
- Data copied to other users (profile names, conversation previews) is tied to its source by the rules, so it can't be faked.

### Design
- Custom design system with light and dark themes that follow the system setting, accessible color contrast (WCAG 2.2 AA target) and screen-reader labels.

## Tech stack

| Technology | Why |
|---|---|
| **React Native 0.88 + React 19** | One codebase for iOS and Android. |
| **Expo SDK 58** (managed workflow) | Runs in Expo Go with no native build, plus the image picker, image manipulator, media library, file system, sharing and clipboard modules. |
| **TypeScript 6** (`strict`, `noUncheckedIndexedAccess`) | Catches null and index errors at compile time. |
| **Firebase JS SDK 13** (modular) | Authentication and Realtime Database: real-time listeners, offline support and atomic multi-path writes. |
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
    account/  auth/  chat/  connection/  contacts/  export/  groups/  notices/  presence/  profile/  social/  users/
  hooks/         # session (AuthProvider), real-time subscriptions, async actions
  navigation/    # typed routes, root navigator, global watchers (presence, in-app notices)
  screens/       # screens grouped by area (auth, home tabs, social, chat, groups, contacts, account)
  components/    # shared UI, theme tokens (light/dark)
database.rules.json   # Realtime Database Security Rules
rules-tests/          # Security Rules tests (Firebase Emulator)
docs/                 # requirements, data model and design
```

**Key decisions**
- **Modular Firebase SDK, initialized once:** screens never call Firebase directly. They go through services in `src/modules`.
- **Zod at the boundaries:** user input and database reads are validated. Invalid data is dropped or degraded instead of crashing the UI.
- **Atomic multi-path writes:** operations that touch several users (for example, accepting a request, sending a message, creating a group or deleting an account) are a single `update()`, and the Security Rules check the final state.
- **Offline handling:** connection state is watched, and messages go into an outbox with a visible status and retry.
- **Typed navigation:** route params are typed end to end with React Navigation's TypeScript support.

### Data model (Firebase Realtime Database)

Top-level paths:

| Area | Paths |
|---|---|
| Users and profiles | `users`, `userEmails` (lookup by e-mail), `publicProfiles`, `deletedUsers` |
| Contacts | `contactRequests`, `sentRequests`, `contacts`, `blocks` |
| Conversations | `conversations` (per-user list and unread count), `chats` and `chatMembers` (groups), `messages`, `attachments` (full-size images), `hiddenMessages` ("delete for me") |
| Real-time status | `presence`, `typing`, `chatReads` (read receipts), `privacySettings` |
| Social area | `socialProfiles`, `scraps`, `testimonialsPending`, `testimonialsApproved`, `posts`, `postPhotos`, `postPreviews`, `photoCounts`, `feed` (one entry per reader), `likes`, `comments`, `visitSettings`, `visits`, `reports` and `reportCopies`, `socialOut` (index of what you wrote) and `socialRate` (minimum intervals between scraps, posts and comments) |

Timestamps are always set by the server. The full model, with keys, write sets, rules design and retention, is in [`docs/data-model/`](docs/data-model/README.md).

## Security and quality

- **Security Rules** ([`database.rules.json`](database.rules.json)) enforce authorization, data shapes, server timestamps and cross-user invariants. For example, a conversation preview must match a real message, and blocking someone must remove the contact and pending requests in the same write.
- **Rules tests** in [`rules-tests/`](rules-tests/) cover allowed cases and abuse cases. They run on the Firebase Emulator with the `demo-teams` project, so they never touch the real project.
- **Unit tests** (Jest) in [`__tests__/`](__tests__/) cover services, hooks, schemas and utilities.
- **Strict TypeScript** and **ESLint** (`@react-native` config).
- **Continuous integration:** GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs typecheck, lint, unit tests and the Security Rules tests on every pull request to `master`.

## Getting started

**Requirements**
- Node.js 22.18 or later
- Expo Go on a device, or Android Studio (emulator) and/or Xcode (iOS Simulator)
- JDK 21 or later, only to run the Security Rules tests

**Install and run**

```sh
npm install
npm start              # start the dev server, then scan the QR code with Expo Go,
                       # or press "a" (Android emulator) or "i" (iOS Simulator)
npm run android        # start and open in the Android emulator
npm run ios            # start and open in the iOS Simulator
```

The app connects to the Firebase project set in `src/config/firebase.config.ts`. To use your own project, replace that config with your Firebase web app config and deploy the rules (below). To develop against the local emulators, set `USE_FIREBASE_EMULATOR` to `true` in the same file and start them with `npx firebase emulators:start`.

**Quality checks**

```sh
npm run typecheck      # TypeScript (tsc --noEmit)
npm run lint           # ESLint
npm test               # unit tests (Jest)
npm run test:rules     # Security Rules tests on the Firebase Emulator (needs JDK 21+)
```

**Deploying the Security Rules**

```sh
npx firebase login
npx firebase deploy --only database
```

## Documentation and process

The project follows a requirements-driven process. Each feature is specified before it's built, then implemented in small, verified steps (`STEP-…`), one pull request per step.

- [`docs/requirements/`](docs/requirements/README.md): feature requirements, business rules, phase plan and implementation order.
- [`docs/data-model/`](docs/data-model/README.md): database paths, Security Rules design, atomic write sets and the rules test plan.
- [`docs/design/`](docs/design/README.md): design system (color tokens, typography, components), light and dark themes and screen specs.

The documents are written in Portuguese.

## Roadmap

**Done**
- [x] **Phase 1, everyday chat:** real-time messaging, delivery status, history, unread counters and search.
- [x] **Phase 2, contacts, account and profile:** contact requests, contacts and blocking, account security and profile.
- [x] **Phase 3, advanced features:** group chats, images, edit and delete messages, archiving and clearing conversations, presence, typing indicator, read receipts and in-app notifications.
- [x] **Phase 4, account deletion:** delete your account and "Baixar meus dados" (download my data).
- [x] Design refresh: design system with light and dark themes across all screens.
- [x] **Phase 5, portfolio, CI and social area:** this README, GitHub Actions running the four quality checks on every pull request, and the Orkut-inspired social area (rich profile, scraps, testimonials, posts with a photo, likes, comments, photo album, recent visitors, report and block), now the app's home screen, on the same zero-cost stack.

## Author

**Vital Camilo**

- LinkedIn: [vital-camilo-86168371](https://www.linkedin.com/in/vital-camilo-86168371/)
- GitHub: [@vitalJr](https://github.com/vitalJr)
