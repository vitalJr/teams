# Pedidos de contato: enviados, cancelamento, privacidade e anti-insistência

> Propostas aprovadas: **#2** e a parte de privacidade da **#4**. Prefixo de IDs: `REQ`. Fase: **2**.
> Status: **pronto para design e desenvolvimento** (Q4 = B, Q5 = A com 7 dias, Q6 = A com 30 dias).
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

## 13. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-10 | Propostas #2 e #4 aprovadas. |
| 2026-12-10 | Q1 = A (portfólio) e Q2 = B (sem custo): expiração tardia e intervalo após recusa feitos pelas regras. A neutralidade da Q4 só é possível na tela. A funcionalidade passa para a fase 2. |
| 2026-12-10 | Respostas finais ("confirmo tudo"): Q4 = B (manter a mensagem atual), Q5 = A (7 dias), Q6 = A (não avisa a recusa; expira em 30 dias); S-REQ-1 confirmada. Cancelamento após recusa não revela a recusa. Documento pronto. |
| 2026-12-10 | Questões do design (rodada 1): contadores só com pedidos pendentes e não vencidos (BR-REQ-010). |
| 2026-12-10 | Revisão do modelo de dados: BA-18 confirmado: `sentRequests.name` opcional; "Enviados" mostra o nome do perfil público ou o e-mail. BA-7 = A (ver BR-CON-007). |

## 14. Perguntas em aberto

Nenhuma. Todas as perguntas foram respondidas em 2026-12-10.
