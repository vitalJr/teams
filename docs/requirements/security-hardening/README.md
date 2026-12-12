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
2. O app lê o perfil. Se a leitura der certo e o perfil não existir ou for inválido (BR-SEC-004), segue para o passo 3. Se o perfil for válido, vai para a Home.
3. O app mostra a tela "Complete seu cadastro", com o campo Nome e o e-mail da conta (não editável).
4. O usuário informa o nome e toca em "Continuar".
5. O app grava o perfil e o índice de e-mail juntos, e o usuário vai para a Home.
6. Fluxo alternativo: o usuário toca em "Sair" e volta ao login.
7. Fluxo alternativo (BR-SEC-004a): se a leitura do perfil falhar (sem internet, erro do servidor ou de permissão), o app não sabe se o perfil existe e mostra a tela de erro "Não foi possível carregar seu perfil", com "Tentar de novo" (lê o perfil outra vez e volta ao passo 2) e "Sair" (volta ao login). Nunca mostra "Complete seu cadastro" nem a Home nesse caso.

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
- Dado que meu perfil antigo tem `name` e `email` em texto e `createdAt` numérico, mesmo com nome fora das regras atuais (ex.: " Ana " ou mais de 60 caracteres), quando entro, então vou direto para a Home e não vejo "Complete seu cadastro" (BR-SEC-004).
- Dado que meu perfil existe mas não tem `createdAt` (ou `name`/`email` não são texto), quando entro, então vejo "Complete seu cadastro"; ao salvar, o perfil é regravado por inteiro.
- Dado que a leitura do perfil falha após o login (sem internet, erro do servidor ou de permissão), então vejo a tela "Não foi possível carregar seu perfil" com "Tentar de novo" e "Sair", e não vejo "Complete seu cadastro" nem a Home (BR-SEC-004a).
- Dado que estou na tela de erro de leitura, quando toco em "Tentar de novo" e a leitura dá certo, então vou para a Home (perfil válido) ou para "Complete seu cadastro" (perfil ausente ou inválido); se falhar de novo, continuo na tela de erro.
- Dado que estou na tela de erro de leitura, quando toco em "Sair", então volto ao login.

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
- **BR-SEC-004.** O app considera "conta sem perfil" quando, após o login, a leitura de `users/{uid}` **dá certo** e o perfil não existe ou é inválido. Nesse caso só mostra "Complete seu cadastro". O nome digitado segue as regras do cadastro (1–60 caracteres, sem espaços nas pontas) e o e-mail é sempre o da conta de login.
  - **Inválido** = o registro existe, mas falta `name`, `email` ou `createdAt`, ou `name`/`email` não são texto, ou `createdAt` não é número. A leitura usa essa verificação mínima (a mesma de hoje); as regras do nome (1–60, sem espaços nas pontas) valem **só na gravação**, para que perfis antigos reais não caiam nesta tela.
  - Exemplos: `{ name: "Ana", email: "ana@x.com", createdAt: 1700000000000 }` → válido, Home. `{ name: " Ana ", email: "ana@x.com", createdAt: 1700000000000 }` → válido, Home. `{ name: "Ana", email: "ana@x.com" }` → inválido, "Complete seu cadastro". `null` → sem perfil, "Complete seu cadastro". `{ name: 123, email: "ana@x.com", createdAt: 1 }` → inválido, "Complete seu cadastro".
- **BR-SEC-004a.** Se a leitura de `users/{uid}` **falhar** (sem internet, erro do servidor ou de permissão), o perfil não é considerado ausente nem inválido: o app mostra a tela cheia "Não foi possível carregar seu perfil" / "Verifique sua conexão e tente de novo.", com "Tentar de novo" (repete a leitura) e "Sair" (volta ao login). Motivo: o perfil pode existir, e um usuário real não deve ser mandado para "Complete seu cadastro" por engano (§13, riscos do STEP-SEC-02). Não há limite de tentativas.

## 8. Dados

| Caminho | Mudança |
|---|---|
| `conversations/{uid}/{chatId}` | Novo campo obrigatório `lastMessageId` (texto). `updatedAt` passa a ser validado como horário do servidor. |
| `contactRequests/...`, `contacts/...` | `createdAt` passa a ser validado como horário do servidor. |

Não há resumos antigos sem `lastMessageId`: os dados de chat do projeto real são apagados na publicação do STEP-GRP-02 (D-WIPE, ver [group-chats](../group-chats/README.md) §13), e o app não trata o formato antigo.

## 9. Erros e casos-limite

| Caso | Comportamento esperado |
|---|---|
| Contato grava texto falso no meu resumo | Rejeitado pelo banco (teste de regra obrigatório). |
| Data falsificada (passado ou futuro) | Rejeitada pelo banco. |
| Pedido cruzado por fora do app | Rejeitado pelo banco. |
| Login de conta sem perfil ou com perfil inválido (BR-SEC-004) | Tela "Complete seu cadastro". |
| Perfil antigo com nome fora das regras atuais (espaços nas pontas, mais de 60 caracteres) | Válido para leitura: vai para a Home (BR-SEC-004). |
| Falha ao ler o perfil após o login (sem internet, erro do servidor ou de permissão) | Tela cheia "Não foi possível carregar seu perfil" / "Verifique sua conexão e tente de novo.", com "Tentar de novo" e "Sair". Nunca "Complete seu cadastro" nem a Home (BR-SEC-004a). |
| Índice de e-mail já aponta para outro uid | "Não foi possível concluir o cadastro. Fale com o suporte." e nada é gravado. |

## 10. Integrações

Apenas o Firebase Auth e o Realtime Database (Security Rules).

## 11. Requisitos não funcionais

- Cada regra nova tem testes no emulador, cobrindo o caso permitido e as tentativas de abuso (outro usuário, dado forjado, usuário anônimo).
- Nenhuma mudança visível de desempenho: o envio de mensagem continua sendo uma única gravação.

## 12. Suposições

- S-SEC-1 (confirmada): limite de pedidos por dia está fora do escopo; o abuso é tratado por bloqueio e intervalo após recusa ([`contact-requests`](../contact-requests/README.md), [`contact-management`](../contact-management/README.md)).

## 13. Ordem de implementação

> Agentes: **BA** = `business-analyst-senior` · **DADOS** = `data-architect-nosql-senior` · **UI** = `ui-designer-senior` · **MOB** = `dev-mobile-senior`.
> **RG** = fluxos essenciais que todo passo precisa manter funcionando, no Android e no iOS: entrar → abas (Conversas, Contatos, Pedidos, Conta) → abrir um chat → enviar mensagem → sair (aba Conta). **DM-n** = passo n da ordem do modelo de dados ([`data-model` §11](../../data-model/README.md)). Ordem entre funcionalidades: [índice §4.1](../README.md#41-ordem-de-implementação-da-fase-1).
> Regras do banco e app do mesmo passo são publicados juntos (data-model §9). Rollback padrão: reverter o commit do passo e, se o passo mudou `database.rules.json`, publicar a versão anterior das regras.

| ID | Título | Escopo | Depende de | Agentes | Status |
|---|---|---|---|---|---|
| STEP-SEC-01 | Pedido cruzado e datas do servidor em pedidos e contatos | FR-SEC-002, FR-SEC-003 (pedidos, contatos), BR-SEC-002, BR-SEC-003; fecha G4; DM-2 | STEP-GRP-01 | DADOS, MOB | **Concluído** (PR #25, f36a8df) |
| STEP-SEC-02 | Tela "Complete seu cadastro" | FR-SEC-004, BR-SEC-004, BR-SEC-004a; fecha G6; DM-2 (W1 sem `publicProfiles`) | STEP-GRP-01 | UI, DADOS, MOB | **Concluído** (PR #28, 4b0c267) |
| STEP-SEC-03 | Regras novas de mensagens 1:1 | FR-SEC-003 (mensagens), BR-SEC-003; DM-3 | STEP-GRP-01 | DADOS, MOB | **Concluído** (PR #26, 275183e) |
| (STEP-GRP-02) | Resumo ligado à mensagem real | FR-SEC-001, BR-SEC-001, BR-SEC-003 (resumos); fecha G5 | STEP-GRP-01, STEP-SEC-03 | DADOS, MOB | Entregue no [STEP-GRP-02](../group-chats/README.md#13-ordem-de-implementação) |

FR-SEC-001 é entregue no STEP-GRP-02 porque a regra do resumo é escrita uma única vez, já com a chave `chatId` (DM-4); separar os dois obrigaria a reabrir a mesma regra. A parte da BR-SEC-001a sobre edição, "apagar para todos", imagem e exclusão de conta entra com as funcionalidades das fases 3 e 4.

### STEP-SEC-01 — Pedido cruzado e datas do servidor em pedidos e contatos

- **Escopo:** regras de `contactRequests` e `contacts` (DM-2): `createdAt` igual ao horário do servidor; pedido A→B rejeitado quando existe B→A ou quando já são contatos (BR-SEC-002); criação de contato só com o pedido pendente consumido na mesma operação; exclusão de contato por qualquer um dos dois. As partes de `sentRequests`, `declinedRequests` e `blocks` ficam para a fase 2. O app trata a rejeição mostrando "Este usuário já te enviou um pedido. Veja na aba Pedidos." (a verificação na tela do commit 0cf8b66 continua como primeira barreira).
- **Depende de:** STEP-GRP-01 (premissas e macro `«ALIVE»`).
- **Agentes:** DADOS (regras e testes de abuso), MOB (tratamento do erro de permissão, Zod).
- **O que deve continuar funcionando:** RG; enviar pedido válido; aceitar e recusar pedido; a mensagem "não cadastrado" (Q4 = B); contatos existentes continuam visíveis.
- **Pronto quando:** testes de regra rejeitam pedido cruzado (incluindo dois pedidos simultâneos: no máximo um é gravado), pedido entre contatos, `createdAt` falso em pedido e contato, contato criado sem pedido, e usuário anônimo.
- **Riscos e rollback:** pedidos antigos sem `createdAt` válido não são afetados (a regra vale só para gravações novas). Rollback padrão.

### STEP-SEC-02 — Tela "Complete seu cadastro"

- **Escopo:** fluxo da §5; após o login, com a leitura bem-sucedida e sem `users/{uid}` válido (BR-SEC-004: verificação mínima na leitura, `NameSchema` só na gravação), o app mostra só esta tela; falha na leitura mostra a tela de erro com "Tentar de novo" e "Sair" (BR-SEC-004a, design screens.md §20); grava perfil e índice de e-mail na mesma operação (W1 sem `publicProfiles`); casos de erro da §9 (índice de e-mail de outro uid, sem internet, nome inválido). "Sair" volta ao login.
- **Depende de:** STEP-GRP-01. Usa os componentes do STEP-DSG-02 (`FormScreen`, `TextField`).
- **Agentes:** UI (a tela não está no design entregue: desenhar seguindo o padrão das telas de auth), DADOS (regra da gravação conjunta perfil + índice), MOB.
- **O que deve continuar funcionando:** RG; cadastro novo; login de conta com perfil vai direto para a Home; recuperar senha.
- **Pronto quando:**
  - uma conta de teste sem perfil no emulador vê a tela, completa o cadastro e chega à Home; a navegação troca sozinha (sem navegar manualmente, AGENTS.md §6);
  - uma conta com perfil sem `createdAt` vê a tela e, ao salvar, o perfil é regravado e chega à Home;
  - uma conta com perfil antigo válido para leitura mas fora das regras do nome (ex.: `name` = " Ana ") vai direto para a Home;
  - com o app sem conexão (ou a leitura negada) logo após o login, aparece a tela "Não foi possível carregar seu perfil", nunca "Complete seu cadastro"; "Tentar de novo" com a conexão de volta leva à Home; "Sair" volta ao login;
  - testes unitários cobrem a classificação do resultado da leitura (válido / ausente / inválido / falha), com os exemplos da BR-SEC-004.
- **Riscos e rollback:** um perfil inválido por erro de schema, ou uma falha de leitura tratada como perfil ausente, poderia mandar usuários reais para esta tela; mitigado pela BR-SEC-004 (verificação mínima na leitura) e pela BR-SEC-004a (falha de leitura vira tela de erro). Testar com perfis antigos. Rollback padrão.

### STEP-SEC-03 — Regras novas de mensagens 1:1

- **Escopo:** DM-3 em `messages/$chatId`: `.indexOn ["createdAt"]`; leitura por consulta (`orderByChild('createdAt')` + `limitToLast` até 100) no ramo 1:1; leitura de uma mensagem por id (necessária à nova tentativa do STEP-DLV-02); criação com `type: 'text'`, `createdAt` do servidor e autor = quem grava (sem a parte de `blocks`, que entra na fase 2). O app passa a consultar `orderByChild('createdAt').limitToLast(100)` (mantém as 100 mensagens de hoje; a primeira página de 50 da BR-HIS-001 só entra no STEP-HIS-01, junto com "carregar mais antigas") e o Zod aceita mensagens antigas sem `type` (padrão `'text'`).
- **Depende de:** STEP-GRP-01.
- **Agentes:** DADOS (regras e testes), MOB (consulta e schema).
- **O que deve continuar funcionando:** RG; mensagens antigas aparecem na ordem certa; o visual do chat do STEP-DSG-06 (agrupamento, hora, separadores).
- **Pronto quando:** testes de regra rejeitam remetente falso, `createdAt` falso, `type` inválido, leitura por quem não é participante e consulta sem limite; o chat abre com as 100 mensagens mais recentes (como hoje).
- **Riscos e rollback:** a regra de leitura por consulta exige a consulta nova; regras e app têm de ser publicados juntos. Rollback padrão.

## 14. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-10 | Proposta #4 aprovada pelo usuário. |
| 2026-12-10 | Respostas finais ("confirmo tudo"): Q16 = A: S-SEC-1 confirmada. Documento pronto. |
| 2026-12-10 | Revisão do modelo de dados: BA-5 confirmado: rótulos de interface não ficam no banco (BR-SEC-001a ajustada). |
| 2026-12-10 | Adicionada a §13 "Ordem de implementação" (fase 1), alinhada ao data-model §11 e ao design. As seções seguintes foram renumeradas (14 e 15). Nenhuma regra de negócio foi alterada. |
| 2026-12-10 | Decisão do usuário: no STEP-SEC-03 a primeira página do chat continua com 100 mensagens (`orderByChild('createdAt').limitToLast(100)`), não 50. Motivo: "carregar mais antigas" (FR-HIS-001) só chega no STEP-HIS-01; com 50, as mensagens 51–100 ficariam inacessíveis até lá. As regras já permitem até 100. A redução para 50 (BR-HIS-001) passa para o STEP-HIS-01. Nenhuma regra de negócio alterada. |
| 2026-12-11 | Pergunta 6 do design (screens.md §20) e ponto do modelo de dados, decididos pela BA a partir da BR-SEC-004 e do risco do STEP-SEC-02 (sem nova regra de negócio inventada): (1) falha na leitura do perfil mostra a tela de erro "Não foi possível carregar seu perfil" com "Tentar de novo" e "Sair", nunca "Complete seu cadastro" (nova BR-SEC-004a); (2) "perfil inválido" = falta `name`/`email`/`createdAt` ou tipos errados; leitura com a verificação mínima atual, `NameSchema` só na gravação (BR-SEC-004 detalhada com exemplos). FR-SEC-004, §5, §9 e o "Pronto quando" do STEP-SEC-02 atualizados. |
| 2026-12-10 | D-WIPE (decisão do usuário, ver group-chats §14): dados de chat apagados na publicação do STEP-GRP-02. A nota da §8 sobre exibir resumos antigos sem `lastMessageId` foi substituída: esse caso não existe mais. Nenhuma regra de negócio alterada. |
| 2026-12-12 | Status dos passos atualizado a partir do histórico do git: STEP-SEC-01 (PR #25, f36a8df), STEP-SEC-03 (PR #26, 275183e) e STEP-SEC-02 (PR #28, 4b0c267) concluídos. Só documentação. |

## 15. Perguntas em aberto

Nenhuma. Todas as perguntas foram respondidas em 2026-12-10.
