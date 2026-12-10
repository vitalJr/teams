# Reforço de segurança e integridade dos dados

> Proposta aprovada: **#4**. Prefixo de IDs: `SEC`. Fase: **1**.
> Status: **pronto para design e desenvolvimento**.
> A mensagem sobre e-mail não cadastrado foi mantida como hoje (Q4 = B, ver [`contact-requests`](../contact-requests/README.md)).

## 1. Visão geral

**Problema.** Algumas regras de negócio existem só na tela e não são garantidas pelo banco: o pedido cruzado, as datas informadas pelo aparelho e o resumo da conversa. Um usuário mal-intencionado consegue contorná-las. Além disso, uma conta sem perfil fica sem saída (lacunas G4, G5 e G6).
**Objetivo.** Toda regra de negócio que protege dados de outra pessoa deve ser garantida pelo servidor (Security Rules), e nenhuma conta deve ficar sem saída.
**Sucesso.** Todos os casos de abuso listados na seção 9 são rejeitados por testes de regras automatizados (`npm run test:rules`). Nenhum usuário fica preso na mensagem "Cadastre-se novamente".

## 2. Glossário

| Termo | Significado |
|---|---|
| Horário do servidor | Data e hora gravadas pelo Firebase no momento da escrita, e não pelo relógio do aparelho. |
| Resumo da conversa | Registro em `conversations` que alimenta a aba Conversas (nome, última mensagem, data). |
| Conta sem perfil | Conta de login que existe, mas sem registro em `users/{uid}`. |

## 3. Usuários e permissões

Sem mudança de papéis. Este documento restringe o que cada usuário consegue gravar.

## 4. Escopo

**Inclui:** resumo da conversa ligado a uma mensagem real; bloqueio de pedido cruzado no servidor; datas sempre do servidor; tela "Complete seu cadastro".
**Fora do escopo:** limite de quantidade de pedidos por dia (anti-spam por volume); moderação de conteúdo; denúncias.

## 5. Fluxos

**Recuperação de conta sem perfil**
1. O usuário entra com e-mail e senha.
2. O app não encontra o perfil.
3. O app mostra a tela "Complete seu cadastro", com o campo Nome e o e-mail da conta (não editável).
4. O usuário informa o nome e toca em "Continuar".
5. O app grava o perfil e o índice de e-mail juntos, e o usuário vai para a Home.
6. Fluxo alternativo: o usuário toca em "Sair" e volta ao login.

## 6. Requisitos funcionais

**FR-SEC-001 — Resumo da conversa só reflete mensagens reais** (BR-SEC-001)
Como usuário, quero que a "última mensagem" da minha lista seja sempre uma mensagem que de fato foi enviada, para não ser enganado por um contato.
- Dado que A e B são contatos, quando A envia "Oi", então o resumo dos dois mostra "Oi" com o horário do servidor dessa mensagem.
- Dado que A tenta gravar no resumo de B um texto sem gravar a mensagem correspondente na mesma operação, então o banco rejeita a gravação.
- Dado que A tenta gravar no resumo de B uma data diferente do horário do servidor, então o banco rejeita a gravação.

**FR-SEC-002 — Pedido cruzado bloqueado no servidor** (BR-SEC-002)
Como usuário, quero que não existam dois pedidos opostos entre as mesmas pessoas, para não precisar aceitar duas vezes.
- Dado que B tem um pedido pendente para A, quando A tenta enviar um pedido para B (inclusive por fora do app), então o banco rejeita a gravação e o app mostra "Este usuário já te enviou um pedido. Veja na aba Pedidos."
- Dado que A e B enviam pedidos um para o outro ao mesmo tempo, então no máximo um dos dois é gravado.

**FR-SEC-003 — Datas sempre do servidor** (BR-SEC-003)
- Dado qualquer gravação de pedido, contato, resumo de conversa ou mensagem, quando a data enviada for diferente do horário do servidor, então o banco rejeita a gravação.

**FR-SEC-004 — Completar cadastro de conta sem perfil** (BR-SEC-004)
Como usuário cujo cadastro falhou no meio, quero completar meu perfil, para conseguir usar o app sem criar outra conta.
- Dado que entrei e meu perfil não existe, então vejo a tela "Complete seu cadastro" em vez da Home.
- Dado que informo um nome válido, quando toco em "Continuar", então o perfil e o índice de e-mail são criados juntos e vou para a Home.
- Dado que informo um nome vazio ou com mais de 60 caracteres, então vejo a mesma mensagem de validação do cadastro e nada é gravado.
- Dado que a gravação falha (por exemplo, sem internet), então vejo "Sem conexão com a internet." e continuo na tela.

## 7. Regras de negócio

- **BR-SEC-001.** Ao gravar o resumo de uma conversa, a mesma operação precisa gravar uma mensagem nova com o mesmo texto e o mesmo autor. O resumo guarda o id dessa mensagem e o horário do servidor. Exemplo: A envia a mensagem `m1` com "Oi" → `conversations/B/A_B = { lastMessage: "Oi", lastMessageId: "m1", updatedAt: <servidor> }`. Gravar só o resumo é rejeitado.
- **BR-SEC-001a.** Exceções coerentes com outras funcionalidades, todas feitas pelo autor da mensagem e na mesma operação que altera a mensagem:
  - edição da última mensagem: o resumo recebe o novo texto (FR-MSG-002);
  - "apagar para todos" da última mensagem: o resumo recebe `lastMessage` = `''`; o app exibe "Mensagem apagada" (BR-MSG-003);
  - imagem sem legenda: o resumo recebe `lastMessage` = `''` e `lastMessageType` = `image`; o app exibe "Foto" (FR-ATT-003);
  - exclusão de conta: o próprio usuário apaga `name`/`email` do resumo dos outros (BR-DEL-002).

  Os textos de interface ("Foto", "Mensagem apagada", avisos de sistema) nunca são gravados no banco: o app os escolhe a partir de `lastMessageType`.
- **BR-SEC-002.** O pedido A→B é rejeitado pelo banco quando existe o pedido B→A, ou quando A e B já são contatos (esta segunda parte já existe hoje).
- **BR-SEC-003.** Os campos `createdAt` (pedidos, contatos, mensagens) e `updatedAt` (resumos) devem ser iguais ao horário do servidor no momento da gravação.
- **BR-SEC-004.** O app considera "conta sem perfil" quando, após o login, `users/{uid}` não existe ou é inválido. Nesse caso só mostra "Complete seu cadastro". O nome segue as regras do cadastro (1–60 caracteres, sem espaços nas pontas) e o e-mail é sempre o da conta de login.

## 8. Dados

| Caminho | Mudança |
|---|---|
| `conversations/{uid}/{chatId}` | Novo campo obrigatório `lastMessageId` (texto). `updatedAt` passa a ser validado como horário do servidor. |
| `contactRequests/...`, `contacts/...` | `createdAt` passa a ser validado como horário do servidor. |

Resumos antigos sem `lastMessageId` continuam sendo exibidos. O campo é exigido só em gravações novas.

## 9. Erros e casos-limite

| Caso | Comportamento esperado |
|---|---|
| Contato grava texto falso no meu resumo | Rejeitado pelo banco (teste de regra obrigatório). |
| Data falsificada (passado ou futuro) | Rejeitada pelo banco. |
| Pedido cruzado por fora do app | Rejeitado pelo banco. |
| Login de conta sem perfil | Tela "Complete seu cadastro". |
| Índice de e-mail já aponta para outro uid | "Não foi possível concluir o cadastro. Fale com o suporte." e nada é gravado. |

## 10. Integrações

Apenas o Firebase Auth e o Realtime Database (Security Rules).

## 11. Requisitos não funcionais

- Cada regra nova tem testes no emulador, cobrindo o caso permitido e as tentativas de abuso (outro usuário, dado forjado, usuário anônimo).
- Nenhuma mudança visível de desempenho: o envio de mensagem continua sendo uma única gravação.

## 12. Suposições

- S-SEC-1 (confirmada): limite de pedidos por dia está fora do escopo; o abuso é tratado por bloqueio e intervalo após recusa ([`contact-requests`](../contact-requests/README.md), [`contact-management`](../contact-management/README.md)).

## 13. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-10 | Proposta #4 aprovada pelo usuário. |
| 2026-12-10 | Respostas finais ("confirmo tudo"): Q16 = A: S-SEC-1 confirmada. Documento pronto. |
| 2026-12-10 | Revisão do modelo de dados: BA-5 confirmado: rótulos de interface não ficam no banco (BR-SEC-001a ajustada). |

## 14. Perguntas em aberto

Nenhuma. Todas as perguntas foram respondidas em 2026-12-10.
