# Pedidos de contato: enviados, cancelamento, privacidade e anti-insistência

> Propostas aprovadas: **#2** e a parte de privacidade da **#4**. Prefixo de IDs: `REQ`. Fase: **2**.
> Status: **pronto para design e desenvolvimento** (Q4 = B, Q5 = A com 7 dias, Q6 = A com 30 dias; a parte "recusa não revelada" da Q6 foi substituída pela Q-REQ-2 = B em 2026-12-14). Q-REQ-3 = A e Q-CON-2 = B respondidas em 2026-12-14.
> **Simplificação de 2026-12-14 (decisão do usuário):** a expiração de 30 dias e o intervalo de 7 dias após recusa foram adiados para depois da fase 2 (STEP-REQ-02). **Cancelados em 2026-12-28 por decisão do usuário** ("não vou fazer essas alterações" e "poe cancelar nos requistos"): FR-REQ-006, BR-REQ-005, BR-REQ-007, BR-REQ-009, `declinedRequests` e os critérios ligados a eles não serão feitos. Os textos ficam só como histórico, marcados com **[Cancelado em 2026-12-28]**. Pedidos pendentes não expiram e não há espera após recusa.
> Ordem de implementação (fase 2) na §13. Q-REQ-1 respondida em 2026-12-12; Q-REQ-2 e Q-REQ-3 em 2026-12-14.
> **Restrição (Q2 = B):** sem Cloud Functions. Tudo é feito pelo app + Security Rules. **[Cancelado em 2026-12-28]** A expiração é "tardia": os pedidos vencidos deixam de valer pelas regras e são limpos pelo app quando aparecem.

## 1. Visão geral

**Problema.**
- Quem envia um pedido não vê mais nada depois.
- Não dá para cancelar um pedido enviado.
- Reenviar substitui o pedido anterior, e uma recusa pode ser seguida de reenvios sem limite.
- A tela revela se um e-mail está cadastrado (lacunas G2, G3 e G8).

**Objetivo.** Dar visibilidade e controle sobre os pedidos enviados, evitar insistência e proteger a privacidade de quem está cadastrado.
**Sucesso.**
- Todo pedido pendente aparece para quem enviou e para quem recebeu.
- **[Cancelado em 2026-12-28]** Após uma recusa, a mesma pessoa não consegue reenviar antes do intervalo definido (BR-REQ-005). Na fase 2, a insistência é tratada pelo bloqueio ([`contact-management`](../contact-management/README.md)).

## 2. Glossário

| Termo | Significado |
|---|---|
| Pedido recebido | Pedido pendente em que eu sou o destinatário. |
| Pedido enviado | Pedido pendente em que eu sou o remetente. |
| Intervalo após recusa | **[Cancelado em 2026-12-28]** Período em que o remetente não pode reenviar para quem recusou: 7 dias (Q5 = A). |
| Expiração | **[Cancelado em 2026-12-28]** Prazo após o qual um pedido pendente deixa de valer: 30 dias (Q6 = A). |

## 3. Usuários e permissões

| Ação | Remetente | Destinatário |
|---|---|---|
| Ver o pedido | Sim (aba Enviados) | Sim (aba Recebidos) |
| Cancelar | Sim | — |
| Aceitar / recusar | — | Sim |

## 4. Escopo

**Inclui:** aba Pedidos dividida em "Recebidos" e "Enviados"; cancelar pedido enviado; impedir pedido duplicado; ordenação por data; contador de recebidos (badge, ver [`unread-and-timestamps`](../unread-and-timestamps/README.md)).
**Cancelado (adiado em 2026-12-14, cancelado em 2026-12-28 por decisão do usuário):** intervalo de 7 dias após recusa (BR-REQ-005, BR-REQ-009) e expiração de 30 dias (FR-REQ-006, BR-REQ-007), que eram o STEP-REQ-02.
**Fora do escopo:** convite por e-mail para quem não tem conta; buscar pessoas por nome; sugestões de contatos (em análise desde 2026-12-31 em [user-discovery](../user-discovery/README.md), fase 7 proposta).

## 5. Fluxos

**Enviar** (FR-REQ-001):
1. Home → "+" → informar o e-mail → "Enviar pedido".
2. O app valida o e-mail e as regras BR-REQ-001 a BR-REQ-005.
3. O pedido aparece em Enviados (remetente) e em Recebidos (destinatário).

**Cancelar** (FR-REQ-003): Pedidos → Enviados → "Cancelar" → confirmação "Cancelar pedido para {nome}?" → o pedido some dos dois lados.

**Recusar** (FR-REQ-004): Pedidos → Recebidos → "Recusar" → o pedido some de Recebidos. O pedido também some de Enviados do remetente, na mesma operação (Q-REQ-2 = B), e ele pode enviar outro na hora. Para o remetente, o pedido some em silêncio: o contador diminui e não há mensagem (Q-REQ-3 = A).

## 6. Requisitos funcionais

**FR-REQ-001 — Enviar pedido**
Como usuário, quero enviar um pedido de contato pelo e-mail, para conversar com essa pessoa.
- Dado um e-mail cadastrado, sem pedido pendente e sem ser contato, quando envio, então vejo a mensagem de sucesso (BR-REQ-006) e o pedido aparece em Enviados.
- Dado o meu próprio e-mail, então vejo "Não é possível enviar um pedido para si mesmo."
- Dado um e-mail não cadastrado, então vejo "Este usuário não está cadastrado na plataforma." (Q4 = B).
- Dado que já existe um pedido meu pendente para essa pessoa, então vejo "Você já enviou um pedido para esta pessoa." e nada muda (a data original é mantida).
- Dado que já somos contatos, então vejo "Este usuário já está nos seus contatos."
- Dado que essa pessoa já me enviou um pedido, então vejo "Este usuário já te enviou um pedido. Veja na aba Pedidos."
- **[Cancelado em 2026-12-28]** Dado que essa pessoa recusou meu pedido há menos de 7 dias (BR-REQ-005), então vejo "Não é possível enviar um pedido para esta pessoa agora." e nada é gravado.
- Dado que essa pessoa me bloqueou ([`contact-management`](../contact-management/README.md)), então vejo "Não é possível enviar um pedido para esta pessoa agora." e nada é gravado (o mesmo texto do intervalo após recusa, quando ele existir).

**FR-REQ-002 — Ver pedidos enviados e recebidos**
- Dado que tenho pedidos, quando abro Pedidos, então vejo as abas internas "Recebidos (n)" e "Enviados (n)", contadas pela BR-REQ-010. Cada item mostra nome, e-mail e a data relativa ("há 2 dias"), do mais recente para o mais antigo. Em "Enviados", o nome vem do perfil público do destinatário; enquanto ele não carrega (ou se o pedido é anterior a esta versão), aparece o e-mail.
- Dado que não tenho pedidos em uma aba, então vejo "Nenhum pedido recebido." ou "Nenhum pedido enviado."
- Tocar no avatar, no nome ou no e-mail de um pedido (recebido ou enviado) abre o perfil da pessoa: ver [FR-PRF-004](../profile/README.md#6-requisitos-funcionais) (2026-12-18).

**FR-REQ-003 — Cancelar pedido enviado**
- Dado um pedido em Enviados, quando confirmo o cancelamento, então ele some de Enviados e de Recebidos do destinatário, sem aviso a ninguém.
- Dado que o destinatário aceitou antes do meu cancelamento, então vejo "Este pedido não está mais pendente." e a lista se atualiza.
- Dado que o destinatário recusou antes do meu cancelamento, então o pedido já saiu de Enviados; se eu tocar em "Cancelar" ao mesmo tempo, vejo "Este pedido não está mais pendente." (Q-REQ-2 = B). **[Cancelado em 2026-12-28]** O intervalo após recusa continua valendo.

**FR-REQ-004 — Recusar pedido**
- Dado um pedido recebido, quando recuso, então ele some de Recebidos. **[Cancelado em 2026-12-28]** Começa o intervalo após recusa (BR-REQ-005).
- Para o remetente, o pedido some de Enviados na mesma operação (Q-REQ-2 = B, substitui a Q6 = A nesse ponto) e ele pode reenviar na hora. O pedido some em silêncio: sem mensagem nem aviso, só o contador diminui (Q-REQ-3 = A).
- Dado que o remetente tenta reenviar enquanto o pedido aparece em Enviados, então vê "Você já enviou um pedido para esta pessoa."

**FR-REQ-005 — Aceitar pedido** (comportamento atual, mantido)
- Dado um pedido recebido, quando aceito, então somos contatos dos dois lados, o pedido some das duas listas, e o remetente vê o novo contato em Contatos.
- Dado que o remetente cancelou o pedido antes, então vejo "Este pedido não está mais pendente."

**FR-REQ-006 — Expiração** (BR-REQ-007) **[Cancelado em 2026-12-28]**
- Dado um pedido pendente há mais de 30 dias, então ele deixa de aparecer nas duas listas e o remetente pode enviar de novo.

## 7. Regras de negócio

- **BR-REQ-001.** Entre duas pessoas existe no máximo 1 pedido pendente, em qualquer direção.
- **BR-REQ-002.** O e-mail é comparado sem diferenciar maiúsculas e minúsculas e sem espaços nas pontas. Exemplo: " Ana@X.com " equivale a "ana@x.com".
- **BR-REQ-003.** Um pedido duplicado não altera a data do pedido original.
- **BR-REQ-004.** Só o remetente cancela e só o destinatário aceita ou recusa, garantido pelas Security Rules.
- **BR-REQ-005.** **[Cancelado em 2026-12-28]** Após uma recusa, o remetente só pode reenviar para a mesma pessoa depois de **7 dias** (Q5 = A). Exemplo com 7 dias: recusado em 01/03 às 10:00 → permitido a partir de 08/03 às 10:00, no horário do servidor.
- **BR-REQ-006.** Mensagem de sucesso: "Pedido enviado com sucesso! Aguarde até o usuário aceitar." (atual; Q4 = B).
- **BR-REQ-007.** **[Cancelado em 2026-12-28]** Pedidos pendentes expiram em **30 dias** (Q6 = A), contados de `createdAt`, no horário do servidor. Como não há processo agendado (Q2 = B):
  - as listas não exibem pedidos vencidos;
  - o app do dono apaga os vencidos da própria lista quando os carrega;
  - as regras permitem um novo pedido por cima de um vencido e rejeitam aceitar um pedido vencido.

  Exemplo com 30 dias: criado em 01/03 às 10:00 → deixa de valer em 31/03 às 10:00.
- **BR-REQ-008.** A tela informa claramente quando o e-mail não está cadastrado (Q4 = B). Risco aceito para um projeto de estudo: qualquer usuário logado consegue saber se um e-mail tem conta, como hoje.
- **BR-REQ-010.** Os contadores "Recebidos (n)" e "Enviados (n)" contam só os pedidos exibidos: os pendentes. Um pedido recusado sai das duas listas e deixa de contar (Q-REQ-2 = B). Exemplo (fase 2): 3 enviados, um deles com 31 dias e outro recusado → "Enviados (2)". **[Cancelado em 2026-12-28]** Com a expiração (BR-REQ-007), contam só os não vencidos: no mesmo exemplo, "Enviados (1)".
- **BR-REQ-009.** **[Cancelado em 2026-12-28]** O intervalo após recusa (BR-REQ-005) é aplicado pelas regras, comparando `now` com `declinedRequests/{toUid}/{fromUid}/declinedAt`. O app do remetente recebe a negativa e mostra a mensagem da FR-REQ-001.

## 8. Dados

| Caminho | Campos | Observação |
|---|---|---|
| `contactRequests/{toUid}/{fromUid}` | (atual) | Recebidos. `createdAt` = horário do servidor (BR-SEC-003). |
| `sentRequests/{fromUid}/{toUid}` (novo) | `name` (opcional), `email`, `createdAt` | Dados do destinatário. O nome é opcional porque o remetente só pode ler o perfil do destinatário depois de enviar o pedido. Gravado junto com o recebido, numa única operação. Apagado junto com o recebido ao aceitar, cancelar ou recusar (Q-REQ-2 = B: na recusa, o destinatário apaga o enviado do remetente na mesma operação). No bloqueio, o `sentRequests` do bloqueado também é apagado, como numa recusa (BR-CON-007, Q-CON-2 = B). |
| `declinedRequests/{toUid}/{fromUid}` (novo, **[Cancelado em 2026-12-28]**) | `declinedAt` | Usado para o intervalo após recusa. O remetente não pode ler. |

Com Q2 = B não há servidor: `userEmails` continua consultável, chave por chave, por usuários logados (comportamento atual), e a criação do pedido é feita pelo app.

## 9. Erros e casos-limite

| Caso | Comportamento |
|---|---|
| Aceitar e cancelar ao mesmo tempo | Vale a primeira operação; a segunda vê "Este pedido não está mais pendente." |
| Remetente excluiu a conta | O pedido some das duas listas ([`account-deletion`](../account-deletion/README.md)). |
| Sem internet ao enviar | "Sem conexão com a internet." e o e-mail permanece no campo. |
| **[Cancelado em 2026-12-28]** Pedido expirado e aceito no mesmo instante | Se o aceite chegar antes da limpeza, vale o aceite. |

## 10. Integrações

Apenas o Realtime Database (plano Spark, custo zero). Sem processos agendados. **[Cancelado em 2026-12-28]** Os registros de recusa vencidos são sobrescritos ou apagados pelo app do destinatário ao recusar de novo.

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
| STEP-REQ-01 | Enviados e cancelar | FR-REQ-001 (exceto recusa < 7 dias e bloqueio), FR-REQ-002, FR-REQ-003, FR-REQ-004 (sem o intervalo), FR-REQ-005; BR-REQ-001 a 004, 006, 008, 010 (sem expiração); fecha G8; DM-7 (só `sentRequests`) | fase 1 concluída | UI, DADOS, MOB | **Pronto** (2026-12-17) |
| STEP-REQ-02 | Expiração de 30 dias e intervalo de 7 dias após recusa | FR-REQ-006, FR-REQ-001 (recusa < 7 dias), BR-REQ-005, BR-REQ-007, BR-REQ-009, BR-REQ-010 (só não vencidos); `declinedRequests`; limpeza tardia | STEP-REQ-01, STEP-CON-02 | DADOS, MOB | **Cancelado** em 2026-12-28 (decisão do usuário: "não vou fazer essas alterações" e "poe cancelar nos requistos"; antes adiado, decisão de 2026-12-14) |
| (STEP-CON-02) | Pedido para quem me bloqueou | FR-REQ-001 (critério do bloqueio) e a mensagem neutra "Não é possível enviar um pedido para esta pessoa agora." | STEP-REQ-01 | — | Entregue no [STEP-CON-02](../contact-management/README.md#13-ordem-de-implementação) |
| STEP-DEL-01 e 02 | Remetente excluiu a conta (§9) | §9, linha "Remetente excluiu a conta" | fase 4 | DADOS, UI, MOB | Fase 4, planejado em 2026-12-27 (exibição no STEP-DEL-01, remoção no STEP-DEL-02; [account-deletion §13](../account-deletion/README.md#13-ordem-de-implementação)) |

Sem a expiração e o intervalo, não sobra nada da antiga parte 2 do DM-7 na fase 2: recusar já é feito no STEP-REQ-01 (apaga o recebido e o enviado) e a mensagem neutra passa para o STEP-CON-02, primeiro passo que a usa. O ID STEP-REQ-02 era do trabalho adiado, cancelado em 2026-12-28; não é reutilizado.

### STEP-REQ-01 — Enviados e cancelar

- **Escopo:**
  - **Dados (DM-7, sem expiração e sem `declinedRequests`):** caminho `sentRequests/{fromUid}/{toUid}` gravado e apagado junto com `contactRequests` (W3 enviar, W4 cancelar, W6 aceitar); ao recusar, o destinatário apaga o recebido e o enviado do remetente na mesma operação (W5 sem `declinedRequests`, Q-REQ-2 = B). Pedido duplicado (já existe pedido meu pendente para a pessoa, com qualquer idade) é negado e não muda a data original (BR-REQ-001, BR-REQ-003): hoje o remetente consegue sobrescrever o próprio pedido (STEP-SEC-01), e isso deixa de valer. Aceitar não verifica idade. Sem limpeza tardia.
  - **App:** aba Pedidos com o `SegmentedControl` "Recebidos (n)" / "Enviados (n)" contando todos os pendentes (BR-REQ-010; design screens.md §6, components.md §9); o filtro de 30 dias dos recebidos e do badge de Pedidos, entregue no STEP-UNR-03, sai (BR-UNR-003; sem expiração, um pedido escondido nunca seria visto pelo destinatário); item enviado com nome do perfil público quando houver (BR-PRF-003; antes do STEP-PRF-01, só o e-mail, como permite a FR-REQ-002), e-mail, data relativa e "Cancelar" com confirmação; estado vazio "Nenhum pedido enviado."; pedido recusado some de Enviados em silêncio, sem mensagem (Q-REQ-3 = A); mensagens da FR-REQ-001 para duplicado, contato, cruzado e "não cadastrado" (BR-REQ-008); Snackbar de sucesso em Adicionar contato com a ação "Ver enviados" (screens.md §9); "Este pedido não está mais pendente." ao aceitar ou cancelar um pedido que já mudou (§9).
  - **Dados antigos (Q-REQ-1 = A):** na publicação deste passo, os pedidos pendentes (`contactRequests`) do projeto Firebase real são apagados, como na D-WIPE; quem quiser envia de novo. Usuários, índice de e-mails, contatos, conversas e mensagens não são afetados. O app não trata pedidos sem `sentRequests`.
- **Depende de:** fase 1 concluída (STEP-SEC-01: regras de `contactRequests`; STEP-UNR-03: ordem e badge de Pedidos). Não depende do perfil público: se o STEP-PRF-01 vier antes, a regra de leitura de `publicProfiles` ganha aqui a cláusula do `sentRequests` (sem limite de idade); se vier depois, é o STEP-PRF-01 que a inclui.
- **Agentes:** UI (revisão contra screens.md §6 e §9; parte do STEP-DSG-09), DADOS (regras, testes de abuso, Zod de `sentRequests`), MOB.
- **O que deve continuar funcionando:** RG; enviar, aceitar e recusar pedido; badge de Pedidos igual a "Recebidos (n)" (BR-UNR-003); ordem do mais recente para o mais antigo (FR-UNR-005); mensagem "não cadastrado" (Q4 = B); pedido cruzado negado (STEP-SEC-01); contatos e conversas existentes.
- **Pronto quando:**
  - um pedido enviado aparece em "Enviados" do remetente e em "Recebidos" do destinatário, em tempo real, com os contadores corretos (exemplo da BR-REQ-010: 3 enviados, um com 31 dias e outro recusado → "Enviados (2)");
  - um pedido recebido com mais de 30 dias continua aparecendo e pode ser aceito;
  - cancelar some dos dois lados, sem aviso; aceitar apaga o recebido e o enviado e cria o contato dos dois lados; recusar apaga o recebido e o enviado (o pedido some de "Enviados" do remetente) e o remetente consegue reenviar na hora; testes de regra: o destinatário só apaga o `sentRequests` do remetente junto com o próprio recebido;
  - aceitar e cancelar ao mesmo tempo: vale o primeiro, o segundo vê "Este pedido não está mais pendente.";
  - testes de regra: terceiro não lê nem grava `sentRequests` alheio; destinatário não apaga o `sentRequests` do remetente fora do aceite ou da recusa; enviado sem o recebido na mesma operação é negado; duplicado (inclusive com 31 dias) é negado; `createdAt` falso é negado; anônimo é negado;
  - testes unitários: contadores com o exemplo da BR-REQ-010.
- **Riscos e rollback:**
  - a limpeza de `contactRequests` no projeto real é manual e irreversível: fazer só no momento da publicação, junto com as regras novas, e apagar só esse caminho (Q-REQ-1 = A);
  - a recusa fica visível para o remetente e ele pode reenviar na hora (Q-REQ-2 = B); a insistência é tratada só pelo bloqueio, no STEP-CON-02;
  - rollback padrão; os `sentRequests` gravados ficam inertes com as regras antigas (negadas por padrão).

### STEP-REQ-02 — Expiração de 30 dias e intervalo de 7 dias após recusa (cancelado)

- **Situação:** adiado em 2026-12-14 por decisão do usuário ("Quero simplificar, quero remover os tempos de expiração por enquanto do STEP-REQ-01 e os 7 dias para esperar no banco após uma recusa do STEP-REQ-02."). **Cancelado em 2026-12-28** por decisão do usuário ("não vou fazer essas alterações" e "poe cancelar nos requistos"). O escopo abaixo fica só como histórico.
- **Escopo (histórico, não será feito):** FR-REQ-006, BR-REQ-007 (pedido vencido não aparece, pode ser sobrescrito e não pode ser aceito; limpeza tardia de `contactRequests` e `sentRequests`), BR-REQ-010 (contadores e badge só com não vencidos), BR-REQ-005 e BR-REQ-009 (`declinedRequests` com `declinedAt`, gravado na recusa; criação de pedido negada antes de 7 dias; limpeza tardia), critério "recusou há menos de 7 dias" da FR-REQ-001 e o critério do intervalo na FR-REQ-003.
- **Depende de:** STEP-REQ-01; STEP-CON-02 (a mensagem neutra e a regra de criação de pedido com bloqueio já existirão).
- **Riscos se um dia for retomado (histórico):** pedidos pendentes com mais de 30 dias passarão a sumir e não poderão mais ser aceitos; avisar o usuário antes de publicar.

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
| 2026-12-14 | **Simplificação** (decisão do usuário): "Quero simplificar, quero remover os tempos de expiração por enquanto do STEP-REQ-01 e os 7 dias para esperar no banco após uma recusa do STEP-REQ-02." FR-REQ-006, BR-REQ-005, BR-REQ-007 e BR-REQ-009 adiados (textos mantidos, marcados); BR-REQ-010 conta todos os pendentes; STEP-REQ-01 sem expiração; STEP-REQ-02 vira o passo adiado (backlog); a mensagem neutra passa para o STEP-CON-02. Q-REQ-1 = A mantida (sem expiração, um pedido antigo sem `sentRequests` travaria o reenvio para sempre). Aberta a Q-REQ-2. |
| 2026-12-14 | **Q-REQ-2 = B** (resposta do usuário): recusar apaga o pedido dos dois lados; o remetente vê que não está mais pendente e pode reenviar na hora. Substitui a Q6 = A na parte "a recusa não é revelada" (FR-REQ-003, FR-REQ-004, BR-REQ-010, §5, §8, STEP-REQ-01 ajustados). Abertas a Q-REQ-3 (o que o remetente vê) e, em contact-management, a Q-CON-2 (efeito no bloqueio). |
| 2026-12-14 | **Q-REQ-3 = A** (resposta do usuário): o pedido recusado some em silêncio dos "Enviados" do remetente (o contador diminui, sem mensagem). §5, FR-REQ-004, §8 e STEP-REQ-01 ajustados. Q-CON-2 = B em contact-management: o bloqueio também apaga o pedido do bloqueado, como uma recusa. STEP-REQ-01 desbloqueado. |
| 2026-12-17 | **STEP-REQ-01 concluído.** PR #47 já mesclado; o usuário confirmou o teste e pediu para marcar como pronto ("pode marcar como pronto e abrir o PR das alterações"). Nenhuma regra alterada. |
| 2026-12-28 | **STEP-REQ-02 cancelado.** Decisão do usuário: "não vou fazer essas alterações" e "poe cancelar nos requistos". Cancelados FR-REQ-006, BR-REQ-005, BR-REQ-007, BR-REQ-009, `declinedRequests` e os critérios ligados (FR-REQ-001 recusa < 7 dias, FR-REQ-004 intervalo, parte da BR-REQ-010 sobre vencidos); marcas [Adiado em 2026-12-14] trocadas por [Cancelado em 2026-12-28]. Regras em vigor sem mudança: pedidos não expiram, recusa sem espera, mensagem neutra do bloqueio (STEP-CON-02) mantida. |

## 15. Perguntas em aberto

Nenhuma. A Q-REQ-2 (B: recusar apaga o pedido dos dois lados) e a Q-REQ-3 (A: some em silêncio) foram respondidas em 2026-12-14.
