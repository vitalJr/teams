# Pedidos de contato: enviados, cancelamento, privacidade e anti-insistência

> Propostas aprovadas: **#2** e a parte de privacidade da **#4**. Prefixo de IDs: `REQ`. Fase: **2**.
> Status: **pronto para design e desenvolvimento** (Q4 = B, Q5 = A com 7 dias, Q6 = A com 30 dias).
> Ordem de implementação (fase 2) na §13. Q-REQ-1 respondida em 2026-12-12.
> **Restrição (Q2 = B):** sem Cloud Functions. Tudo é feito pelo app + Security Rules. A expiração é "tardia": os pedidos vencidos deixam de valer pelas regras e são limpos pelo app quando aparecem.

## 1. Visão geral

**Problema.**
- Quem envia um pedido não vê mais nada depois.
- Não dá para cancelar um pedido enviado.
- Reenviar substitui o pedido anterior, e uma recusa pode ser seguida de reenvios sem limite.
- A tela revela se um e-mail está cadastrado (lacunas G2, G3 e G8).

**Objetivo.** Dar visibilidade e controle sobre os pedidos enviados, evitar insistência e proteger a privacidade de quem está cadastrado.
**Sucesso.**
- Todo pedido pendente aparece para quem enviou e para quem recebeu.
- Após uma recusa, a mesma pessoa não consegue reenviar antes do intervalo definido (BR-REQ-005).

## 2. Glossário

| Termo | Significado |
|---|---|
| Pedido recebido | Pedido pendente em que eu sou o destinatário. |
| Pedido enviado | Pedido pendente em que eu sou o remetente. |
| Intervalo após recusa | Período em que o remetente não pode reenviar para quem recusou: 7 dias (Q5 = A). |
| Expiração | Prazo após o qual um pedido pendente deixa de valer: 30 dias (Q6 = A). |

## 3. Usuários e permissões

| Ação | Remetente | Destinatário |
|---|---|---|
| Ver o pedido | Sim (aba Enviados) | Sim (aba Recebidos) |
| Cancelar | Sim | — |
| Aceitar / recusar | — | Sim |

## 4. Escopo

**Inclui:** aba Pedidos dividida em "Recebidos" e "Enviados"; cancelar pedido enviado; impedir pedido duplicado; intervalo após recusa; expiração; ordenação por data; contador de recebidos (badge, ver [`unread-and-timestamps`](../unread-and-timestamps/README.md)).
**Fora do escopo:** convite por e-mail para quem não tem conta; buscar pessoas por nome; sugestões de contatos.

## 5. Fluxos

**Enviar** (FR-REQ-001):
1. Home → "+" → informar o e-mail → "Enviar pedido".
2. O app valida o e-mail e as regras BR-REQ-001 a BR-REQ-005.
3. O pedido aparece em Enviados (remetente) e em Recebidos (destinatário).

**Cancelar** (FR-REQ-003): Pedidos → Enviados → "Cancelar" → confirmação "Cancelar pedido para {nome}?" → o pedido some dos dois lados.

**Recusar** (FR-REQ-004): Pedidos → Recebidos → "Recusar" → o pedido some de Recebidos. Para o remetente, o pedido continua aparecendo como pendente até expirar (Q6 = A).

## 6. Requisitos funcionais

**FR-REQ-001 — Enviar pedido**
Como usuário, quero enviar um pedido de contato pelo e-mail, para conversar com essa pessoa.
- Dado um e-mail cadastrado, sem pedido pendente e sem ser contato, quando envio, então vejo a mensagem de sucesso (BR-REQ-006) e o pedido aparece em Enviados.
- Dado o meu próprio e-mail, então vejo "Não é possível enviar um pedido para si mesmo."
- Dado um e-mail não cadastrado, então vejo "Este usuário não está cadastrado na plataforma." (Q4 = B).
- Dado que já existe um pedido meu pendente para essa pessoa, então vejo "Você já enviou um pedido para esta pessoa." e nada muda (a data original é mantida).
- Dado que já somos contatos, então vejo "Este usuário já está nos seus contatos."
- Dado que essa pessoa já me enviou um pedido, então vejo "Este usuário já te enviou um pedido. Veja na aba Pedidos."
- Dado que essa pessoa recusou meu pedido há menos de 7 dias (BR-REQ-005), então vejo "Não é possível enviar um pedido para esta pessoa agora." e nada é gravado.
- Dado que essa pessoa me bloqueou ([`contact-management`](../contact-management/README.md)), então o comportamento é idêntico ao do intervalo após recusa.

**FR-REQ-002 — Ver pedidos enviados e recebidos**
- Dado que tenho pedidos, quando abro Pedidos, então vejo as abas internas "Recebidos (n)" e "Enviados (n)", contadas pela BR-REQ-010. Cada item mostra nome, e-mail e a data relativa ("há 2 dias"), do mais recente para o mais antigo. Em "Enviados", o nome vem do perfil público do destinatário; enquanto ele não carrega (ou se o pedido é anterior a esta versão), aparece o e-mail.
- Dado que não tenho pedidos em uma aba, então vejo "Nenhum pedido recebido." ou "Nenhum pedido enviado."

**FR-REQ-003 — Cancelar pedido enviado**
- Dado um pedido em Enviados, quando confirmo o cancelamento, então ele some de Enviados e de Recebidos do destinatário, sem aviso a ninguém.
- Dado que o destinatário aceitou antes do meu cancelamento, então vejo "Este pedido não está mais pendente." e a lista se atualiza.
- Dado que o destinatário recusou antes do meu cancelamento, então o cancelamento é concluído normalmente (a recusa não é revelada) e o intervalo após recusa continua valendo.

**FR-REQ-004 — Recusar pedido**
- Dado um pedido recebido, quando recuso, então ele some de Recebidos e começa o intervalo após recusa (BR-REQ-005).
- Para o remetente, o pedido continua em Enviados como pendente até expirar (Q6 = A); ele não é avisado da recusa.
- Dado que o remetente tenta reenviar enquanto o pedido aparece em Enviados, então vê "Você já enviou um pedido para esta pessoa."

**FR-REQ-005 — Aceitar pedido** (comportamento atual, mantido)
- Dado um pedido recebido, quando aceito, então somos contatos dos dois lados, o pedido some das duas listas, e o remetente vê o novo contato em Contatos.
- Dado que o remetente cancelou o pedido antes, então vejo "Este pedido não está mais pendente."

**FR-REQ-006 — Expiração** (BR-REQ-007)
- Dado um pedido pendente há mais de 30 dias, então ele deixa de aparecer nas duas listas e o remetente pode enviar de novo.

## 7. Regras de negócio

- **BR-REQ-001.** Entre duas pessoas existe no máximo 1 pedido pendente, em qualquer direção.
- **BR-REQ-002.** O e-mail é comparado sem diferenciar maiúsculas e minúsculas e sem espaços nas pontas. Exemplo: " Ana@X.com " equivale a "ana@x.com".
- **BR-REQ-003.** Um pedido duplicado não altera a data do pedido original.
- **BR-REQ-004.** Só o remetente cancela e só o destinatário aceita ou recusa, garantido pelas Security Rules.
- **BR-REQ-005.** Após uma recusa, o remetente só pode reenviar para a mesma pessoa depois de **7 dias** (Q5 = A). Exemplo com 7 dias: recusado em 01/03 às 10:00 → permitido a partir de 08/03 às 10:00, no horário do servidor.
- **BR-REQ-006.** Mensagem de sucesso: "Pedido enviado com sucesso! Aguarde até o usuário aceitar." (atual; Q4 = B).
- **BR-REQ-007.** Pedidos pendentes expiram em **30 dias** (Q6 = A), contados de `createdAt`, no horário do servidor. Como não há processo agendado (Q2 = B):
  - as listas não exibem pedidos vencidos;
  - o app do dono apaga os vencidos da própria lista quando os carrega;
  - as regras permitem um novo pedido por cima de um vencido e rejeitam aceitar um pedido vencido.

  Exemplo com 30 dias: criado em 01/03 às 10:00 → deixa de valer em 31/03 às 10:00.
- **BR-REQ-008.** A tela informa claramente quando o e-mail não está cadastrado (Q4 = B). Risco aceito para um projeto de estudo: qualquer usuário logado consegue saber se um e-mail tem conta, como hoje.
- **BR-REQ-010.** Os contadores "Recebidos (n)" e "Enviados (n)" contam só os pedidos exibidos: pendentes e não vencidos (menos de 30 dias). Um pedido enviado e recusado continua contando em "Enviados" até expirar, porque continua aparecendo como pendente (Q6 = A). Exemplo: 3 enviados, um deles com 31 dias → "Enviados (2)".
- **BR-REQ-009.** O intervalo após recusa (BR-REQ-005) é aplicado pelas regras, comparando `now` com `declinedRequests/{toUid}/{fromUid}/declinedAt`. O app do remetente recebe a negativa e mostra a mensagem da FR-REQ-001.

## 8. Dados

| Caminho | Campos | Observação |
|---|---|---|
| `contactRequests/{toUid}/{fromUid}` | (atual) | Recebidos. `createdAt` = horário do servidor (BR-SEC-003). |
| `sentRequests/{fromUid}/{toUid}` (novo) | `name` (opcional), `email`, `createdAt` | Dados do destinatário. O nome é opcional porque o remetente só pode ler o perfil do destinatário depois de enviar o pedido. Gravado junto com o recebido, numa única operação. Apagado junto com o recebido ao aceitar ou cancelar. Ao recusar, permanece até expirar (Q6 = A). |
| `declinedRequests/{toUid}/{fromUid}` (novo) | `declinedAt` | Usado para o intervalo após recusa. O remetente não pode ler. |

Com Q2 = B não há servidor: `userEmails` continua consultável, chave por chave, por usuários logados (comportamento atual), e a criação do pedido é feita pelo app.

## 9. Erros e casos-limite

| Caso | Comportamento |
|---|---|
| Aceitar e cancelar ao mesmo tempo | Vale a primeira operação; a segunda vê "Este pedido não está mais pendente." |
| Remetente excluiu a conta | O pedido some das duas listas ([`account-deletion`](../account-deletion/README.md)). |
| Sem internet ao enviar | "Sem conexão com a internet." e o e-mail permanece no campo. |
| Pedido expirado e aceito no mesmo instante | Se o aceite chegar antes da limpeza, vale o aceite. |

## 10. Integrações

Apenas o Realtime Database (plano Spark, custo zero). Sem processos agendados. Os registros de recusa vencidos são sobrescritos ou apagados pelo app do destinatário ao recusar de novo.

## 11. Requisitos não funcionais

- As duas listas atualizam em tempo real, sem recarregar a tela.
- As regras novas têm testes no emulador (tentativas de cancelar, aceitar ou ler pedidos de terceiros).

## 12. Suposições

- S-REQ-1 (confirmada): cancelar não gera aviso ao destinatário.

## 13. Ordem de implementação

> Agentes: **BA** = `business-analyst-senior` · **DADOS** = `data-architect-nosql-senior` · **UI** = `ui-designer-senior` · **MOB** = `dev-mobile-senior`.
> **RG** = fluxos essenciais que todo passo precisa manter funcionando, no Android e no iOS: entrar → abas (Conversas, Contatos, Pedidos, Conta) → abrir um chat → enviar mensagem → sair (aba Conta). **DM-n** = passo n da ordem do modelo de dados ([`data-model` §11](../../data-model/README.md)). Ordem entre funcionalidades: [índice §4.2](../README.md#42-ordem-de-implementação-da-fase-2).
> Regras do banco e app do mesmo passo são publicados juntos (data-model §9). Rollback padrão: reverter o commit do passo e, se o passo mudou `database.rules.json`, publicar a versão anterior das regras.

| ID | Título | Escopo | Depende de | Agentes | Status |
|---|---|---|---|---|---|
| STEP-REQ-01 | Enviados, cancelar e expiração | FR-REQ-001 (exceto recusa < 7 dias e bloqueio), FR-REQ-002, FR-REQ-003, FR-REQ-005, FR-REQ-006; BR-REQ-001 a 004, 006, 007, 008, 010; fecha G8; DM-7 (parte 1) | fase 1 concluída | UI, DADOS, MOB | A fazer |
| STEP-REQ-02 | Intervalo de 7 dias após recusa | FR-REQ-004, FR-REQ-001 (recusa < 7 dias), FR-REQ-003 (cancelar após recusa); BR-REQ-005, BR-REQ-009; fecha G3 (parte de pedidos); DM-7 (parte 2) | STEP-REQ-01 | DADOS, MOB | A fazer |
| (STEP-CON-02) | Pedido para quem me bloqueou | FR-REQ-001 (critério do bloqueio) | STEP-REQ-02 | — | Entregue no [STEP-CON-02](../contact-management/README.md#13-ordem-de-implementação) |
| (STEP-DEL) | Remetente excluiu a conta (§9) | §9, linha "Remetente excluiu a conta" | fase 4 | — | Entregue na fase 4 ([account-deletion](../account-deletion/README.md)) |

O DM-7 do modelo de dados é dividido em duas partes para cada passo ser pequeno e publicável sozinho: a parte 1 (`sentRequests` + expiração) não depende da parte 2 (`declinedRequests`).

### STEP-REQ-01 — Enviados, cancelar e expiração

- **Escopo:**
  - **Dados (DM-7, parte 1):** caminho `sentRequests/{fromUid}/{toUid}` gravado e apagado junto com `contactRequests` (W3 enviar, W4 cancelar, W6 aceitar); ao recusar, só o recebido é apagado e o enviado fica até vencer (W5 sem `declinedRequests`, Q6 = A). Expiração de 30 dias nas regras, que ficou de fora do STEP-SEC-01 (data-model §11, passo 2): novo pedido só por cima de um vencido; aceitar pedido vencido é negado; pedido duplicado não é gravado e não muda a data original (BR-REQ-001, BR-REQ-003). Limpeza tardia W7 de `contactRequests` e `sentRequests` vencidos pelo dono.
  - **App:** aba Pedidos com o `SegmentedControl` "Recebidos (n)" / "Enviados (n)" (BR-REQ-010; design screens.md §6, components.md §9); item enviado com nome do perfil público quando houver (BR-PRF-003; antes do STEP-PRF-01, só o e-mail, como permite a FR-REQ-002), e-mail, data relativa e "Cancelar" com confirmação; estados vazios "Nenhum pedido enviado."; mensagens da FR-REQ-001 para duplicado, contato, cruzado e "não cadastrado" (BR-REQ-008); Snackbar de sucesso em Adicionar contato com a ação "Ver enviados" (screens.md §9); "Este pedido não está mais pendente." ao aceitar ou cancelar um pedido que já mudou (§9).
  - **Dados antigos (Q-REQ-1 = A):** na publicação deste passo, os pedidos pendentes (`contactRequests`) do projeto Firebase real são apagados, como na D-WIPE; quem quiser envia de novo. Usuários, índice de e-mails, contatos, conversas e mensagens não são afetados. O app não trata pedidos sem `sentRequests`.
- **Depende de:** fase 1 concluída (STEP-SEC-01: regras de `contactRequests`; STEP-UNR-03: ordem e badge de Pedidos). Não depende do perfil público: se o STEP-PRF-01 vier antes, a regra de leitura de `publicProfiles` ganha aqui a cláusula do `sentRequests`; se vier depois, é o STEP-PRF-01 que a inclui.
- **Agentes:** UI (revisão contra screens.md §6 e §9; parte do STEP-DSG-09), DADOS (regras, testes de abuso, Zod de `sentRequests`), MOB.
- **O que deve continuar funcionando:** RG; enviar, aceitar e recusar pedido; badge de Pedidos só com recebidos pendentes e não vencidos (BR-UNR-003); ordem do mais recente para o mais antigo (FR-UNR-005); mensagem "não cadastrado" (Q4 = B); pedido cruzado negado (STEP-SEC-01); contatos e conversas existentes.
- **Pronto quando:**
  - um pedido enviado aparece em "Enviados" do remetente e em "Recebidos" do destinatário, em tempo real, com os contadores corretos (exemplo da BR-REQ-010: 3 enviados, um com 31 dias → "Enviados (2)");
  - cancelar some dos dois lados, sem aviso; aceitar apaga o recebido e o enviado e cria o contato dos dois lados; recusar apaga só o recebido e o pedido continua em "Enviados";
  - aceitar e cancelar ao mesmo tempo: vale o primeiro, o segundo vê "Este pedido não está mais pendente.";
  - testes de regra: terceiro não lê nem grava `sentRequests` alheio; destinatário não apaga o `sentRequests` do remetente fora do aceite; enviado sem o recebido na mesma operação é negado; duplicado não vencido é negado; por cima de vencido é permitido; aceitar vencido é negado; `createdAt` falso é negado; anônimo é negado;
  - testes unitários: filtros de vencidos e contadores com os exemplos da BR-REQ-007 e BR-REQ-010.
- **Riscos e rollback:** a limpeza de `contactRequests` no projeto real é manual e irreversível: fazer só no momento da publicação, junto com as regras novas, e apagar só esse caminho (Q-REQ-1 = A). A regra de expiração passa a negar o aceite de pedidos com mais de 30 dias, que o app já esconde desde o STEP-UNR-03. Rollback padrão; os `sentRequests` gravados ficam inertes com as regras antigas (negadas por padrão).

### STEP-REQ-02 — Intervalo de 7 dias após recusa

- **Escopo:**
  - **Dados (DM-7, parte 2):** caminho `declinedRequests/{toUid}/{fromUid}` com `declinedAt` do servidor, gravado na mesma operação da recusa (W5), legível e gravável só pelo destinatário (o remetente não lê). Na criação do pedido, a regra nega quando `now` < `declinedAt` + 7 dias (BR-REQ-009). Limpeza tardia W7 de registros com mais de 7 dias; recusar de novo sobrescreve o registro (§10).
  - **App:** a rejeição da regra ao enviar mostra "Não é possível enviar um pedido para esta pessoa agora." e nada é gravado (FR-REQ-001); cancelar depois de uma recusa termina normalmente e não revela a recusa (FR-REQ-003); recusar continua com a confirmação já existente.
- **Depende de:** STEP-REQ-01.
- **Agentes:** DADOS (regras e testes), MOB (mapeamento da rejeição para a mensagem neutra).
- **O que deve continuar funcionando:** RG; tudo do STEP-REQ-01; aceitar pedido não é afetado por um registro de recusa antigo.
- **Pronto quando:**
  - com o exemplo da BR-REQ-005 (recusado em 01/03 às 10:00), o reenvio é negado antes de 08/03 às 10:00 e permitido depois, no horário do servidor (teste de regra com `declinedAt` gravado no passado pelo emulador);
  - recusar → remetente cancela → remetente reenvia antes de 7 dias: negado com a mensagem neutra;
  - testes de regra: remetente não lê `declinedRequests`; ninguém além do destinatário grava; `declinedAt` falso é negado; anônimo é negado.
- **Riscos e rollback:** a mensagem neutra também aparece para outras rejeições da regra (por exemplo, bloqueio a partir do STEP-CON-02), o que é desejado (FR-CON-002). Uma rejeição inesperada por erro de regra ficaria escondida atrás da mensagem neutra: cobrir com testes de regra os casos permitidos. Rollback padrão.

## 14. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-10 | Propostas #2 e #4 aprovadas. |
| 2026-12-10 | Q1 = A (portfólio) e Q2 = B (sem custo): expiração tardia e intervalo após recusa feitos pelas regras. A neutralidade da Q4 só é possível na tela. A funcionalidade passa para a fase 2. |
| 2026-12-10 | Respostas finais ("confirmo tudo"): Q4 = B (manter a mensagem atual), Q5 = A (7 dias), Q6 = A (não avisa a recusa; expira em 30 dias); S-REQ-1 confirmada. Cancelamento após recusa não revela a recusa. Documento pronto. |
| 2026-12-10 | Questões do design (rodada 1): contadores só com pedidos pendentes e não vencidos (BR-REQ-010). |
| 2026-12-10 | Revisão do modelo de dados: BA-18 confirmado: `sentRequests.name` opcional; "Enviados" mostra o nome do perfil público ou o e-mail. BA-7 = A (ver BR-CON-007). |
| 2026-12-12 | Adicionada a §13 "Ordem de implementação" (fase 2): STEP-REQ-01 e STEP-REQ-02, com o DM-7 dividido em duas partes. As seções seguintes foram renumeradas (14 e 15). Aberta a Q-REQ-1 (pedidos pendentes antigos). Nenhuma regra de negócio foi alterada. |
| 2026-12-12 | **Q-REQ-1 = A** (resposta do usuário): os pedidos pendentes (`contactRequests`) do projeto Firebase real são apagados na publicação do STEP-REQ-01, como na D-WIPE. STEP-REQ-01 desbloqueado. |

## 15. Perguntas em aberto

Nenhuma. A Q-REQ-1 foi respondida em 2026-12-12 (A: apagar os pedidos pendentes na publicação do STEP-REQ-01).
