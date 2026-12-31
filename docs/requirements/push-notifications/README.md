# Notificações dentro do app

> Proposta aprovada: **#6**, **reduzida** a avisos dentro do app (Q2 = B, Q3 = B). Prefixo de IDs: `PSH`. Fase: **3**.
> Status: **pronto para design e desenvolvimento**. **2026-12-18:** passo definido (STEP-PSH-01, §13). **2026-12-21:** Q-PSH-1 = A (BR-PSH-005); Q-F3-1 = A: o STEP-PSH-01 é o primeiro passo da onda 13 — **Concluído** em 2026-12-21 (PR #62: b05819b docs, 1ef3ec3 feat, merge c182ef7). Sem perguntas em aberto.

## 1. Visão geral

**Restrições:**
- Sem servidor (Q2 = B), nada pode disparar push com o app fechado.
- O push no iOS exige conta paga da Apple.
- O usuário escolheu manter o app no Expo Go, sem push (Q3 = B).

**Objetivo.** Com o app aberto, avisar sobre nova mensagem de outra conversa, novo pedido e pedido aceito, com uma faixa no topo da tela. Funciona no iOS e no Android, no Expo Go, sem custo.
**Sucesso.** O aviso aparece em até 2 s após o evento.

## 2. Glossário

| Termo | Significado |
|---|---|
| Aviso no app | Faixa temporária no topo da tela, exibida só com o app aberto e em primeiro plano. |

## 3. Usuários e permissões

Sem dados nem permissões novas. Os avisos usam as mesmas assinaturas em tempo real das listas (conversas e pedidos).

## 4. Escopo

**Inclui:** avisos no app de nova mensagem (de uma conversa diferente da que está aberta), novo pedido recebido e pedido aceito, com as exceções da BR-PSH-006 e da BR-PSH-007.
**Fora do escopo:** push com o app fechado ou em segundo plano (Android e iOS); número no ícone do app; preferências de notificação; som e vibração personalizados.

## 5. Fluxos

O usuário está na aba Contatos e B envia uma mensagem. A faixa "B: Oi, tudo bem?" aparece no topo por 4 s. Tocar nela abre o chat com B; deslizar para cima a dispensa.

## 6. Requisitos funcionais

**FR-PSH-001 — Aviso de nova mensagem** (BR-PSH-001, BR-PSH-002)
- Dado que estou com o app aberto fora do chat de B, quando B envia "Oi", então vejo a faixa "B: Oi" por 4 s.
- Dado que estou no chat de B, então não há faixa.
- Dado que toco na faixa, então o chat com B abre.
- Dado várias mensagens em menos de 4 s, então a faixa mostra a mais recente e reinicia os 4 s, sem empilhar.
- Dado uma mensagem de grupo, então a faixa mostra "{grupo} · {autor}: {texto}".
- Dado uma mensagem com imagem, então a faixa mostra "{autor}: Foto" ou a legenda.
- Dado que Ana me adiciona ao grupo "Projeto", então vejo a faixa "Projeto: Ana adicionou você." e o toque abre o chat do grupo (BR-PSH-005).
- Dado que Ana cria o grupo "Projeto" comigo entre os membros, então vejo "Projeto: Ana criou o grupo." e o toque abre o chat do grupo (BR-PSH-005).
- Dado qualquer outra mensagem de sistema de grupo (outro membro adicionado, removido, saiu, renomeação, promoção), então não há faixa; só o contador de não lidas muda.

**FR-PSH-002 — Aviso de pedidos**
- Dado um novo pedido recebido, então vejo "{nome} quer adicionar você." e o toque abre Pedidos → Recebidos.
- Dado que meu pedido foi aceito, então vejo "{nome} aceitou seu pedido." e o toque abre o chat.
- Dado que estou em Pedidos → Recebidos, quando chega um pedido novo, então vejo a faixa normalmente, além do pedido na lista (BR-PSH-008).

**FR-PSH-003 — App em segundo plano**
- Dado que o app estava em segundo plano quando o evento ocorreu, quando volto ao app, então não vejo faixa.
- Dado que voltei ao app ou a conexão voltou há menos de 3 s, quando chega uma mensagem nova, então não vejo faixa, só o contador muda; depois de 3 s, os avisos voltam ao normal (BR-PSH-009). Os eventos aparecem nos badges e contadores ([`unread-and-timestamps`](../unread-and-timestamps/README.md)).

**FR-PSH-004 — Volta da conexão e elementos abertos** (BR-PSH-006, BR-PSH-007)
- Dado que estou com o app aberto e sem internet, quando a conexão volta e chegam mensagens enviadas durante a queda, então não vejo faixa; só os contadores e a lista mudam.
- Dado que um menu de ações (ActionSheet), a prévia de envio de imagem, o visualizador de imagem ou uma janela de confirmação (Alert) está aberto, quando chega um evento que geraria aviso, então não vejo faixa nem naquele momento nem ao fechar; o evento fica só nos contadores.

## 7. Regras de negócio

- **BR-PSH-001.** A prévia do texto tem no máximo 100 caracteres; acima disso, é cortada com "…". Exemplo: um texto de 150 caracteres mostra os 100 primeiros + "…".
- **BR-PSH-002.** Não há aviso de mensagens enviadas pelo próprio usuário (de outro aparelho) nem de usuários bloqueados. Também não há aviso de mensagens de conversas arquivadas, inclusive mensagens de sistema de grupo sobre mim (BR-PSH-005), porque a conversa continua arquivada (BR-MSG-004, D-MSG-1, 2026-12-21; substitui a D-PSH-1). **A partir do STEP-MUT-01:** também não há aviso de conversas silenciadas, inclusive mensagens de sistema sobre mim ([mute-conversations](../mute-conversations/README.md) BR-MUT-003, 2026-12-31). Exemplo: a conversa com B está arquivada; B envia "oi" → nenhuma faixa; a conversa continua em "Arquivadas" e o número da linha "Arquivadas" passa a contá-la (BR-MSG-010).
- **BR-PSH-003.** A faixa dura 4 s (S-PSH-2) e fica acima de qualquer tela (exceto os casos da BR-PSH-007, em que não aparece), sem cobrir a barra de status ou o entalhe da tela.
- **BR-PSH-005.** Mensagens de sistema de grupo só geram aviso quando são sobre mim e feitas por outra pessoa (Q-PSH-1 = A): ser adicionado ("{grupo}: {ator} adicionou você.") e ser incluído na criação ("{grupo}: {ator} criou o grupo."). As demais (entradas, saídas e remoções de outros, renomear, promover, inclusive a minha remoção) não geram aviso; todas continuam contando como não lidas. Exemplo: Ana remove Pedro → nenhum membro vê faixa; Ana me adiciona → eu vejo "Projeto: Ana adicionou você.".
- **BR-PSH-006.** Eventos recebidos na volta da conexão (depois de um período sem internet com o app aberto) não geram aviso; só os contadores e as listas mudam, como na volta do segundo plano (FR-PSH-003) (P-PSH-D1 = A). Exemplo: sem internet das 14:00 às 14:05, B envia 3 mensagens; às 14:05 a conexão volta → nenhuma faixa, contador da conversa com B = 3. Uma mensagem enviada depois que a conexão voltou gera aviso normalmente.
- **BR-PSH-007.** Enquanto um menu de ações (ActionSheet), a prévia de envio de imagem, o visualizador de imagem ou uma janela de confirmação (Alert) estiver aberto, nenhum evento gera aviso; o evento fica só nos contadores e **não** é mostrado depois que o elemento fecha (P-PSH-D2 = A). Exemplo: com o visualizador aberto, B envia "oi" → nenhuma faixa; fecho o visualizador → nenhuma faixa; o contador da conversa com B sobe 1. Uma faixa que já estava na tela quando o elemento abriu segue a BR-PSH-003.
- **BR-PSH-008.** Pedido recebido gera aviso em qualquer tela, inclusive com Pedidos → Recebidos na tela (P-PSH-D3 = B). A única tela que suprime um aviso é o chat da própria conversa (FR-PSH-001). Exemplo: estou em Recebidos e Ana me envia um pedido → vejo "Ana quer adicionar você." e o pedido aparece na lista.
- **BR-PSH-009.** Silêncio de 3 s na retomada: durante os 3 s seguintes à volta do app ao primeiro plano (FR-PSH-003) ou à volta da conexão (BR-PSH-006), nenhum evento gera faixa, inclusive um evento realmente novo ocorrido nesse intervalo; só os contadores e as listas mudam. A partir de 3 s, os avisos voltam ao normal. Aceito pelo usuário em 2026-12-21 (implementação do STEP-PSH-01, `RESUME_QUIET_MS`). Exemplo: o app volta ao primeiro plano às 14:00:00; B envia "oi" às 14:00:02 → nenhuma faixa, contador +1; B envia "tudo bem?" às 14:00:04 → faixa "B: tudo bem?".
- **BR-PSH-004.** Só eventos ocorridos depois que o app foi aberto geram aviso. Exemplo: ao abrir o app com 3 pedidos já existentes, nenhum aviso aparece.

## 8. Dados

Nenhuma mudança no banco.

## 9. Erros e casos-limite

| Caso | Comportamento |
|---|---|
| Sem internet | Não há eventos novos e, portanto, nenhum aviso. |
| Teclado aberto no momento do aviso | A faixa aparece no topo, sem fechar o teclado. |
| Conexão volta com mensagens acumuladas | Nenhuma faixa; só contadores e lista (BR-PSH-006). |
| Evento novo nos primeiros 3 s após voltar ao primeiro plano ou a conexão voltar | Nenhuma faixa; só contadores (BR-PSH-009). |
| ActionSheet, prévia de imagem, visualizador ou Alert aberto | Nenhuma faixa, nem depois de fechar; só contadores (BR-PSH-007). |
| Pedido recebido com Pedidos → Recebidos na tela | Faixa normal (BR-PSH-008). |

## 10. Integrações

Nenhuma (usa as assinaturas do Realtime Database que já existem).

## 11. Requisitos não funcionais

- A faixa é anunciada pelo leitor de tela (região dinâmica).
- Funciona no Expo Go, no iOS e no Android. Custo zero.

## 12. Suposições

- S-PSH-2 (confirmada): a faixa dura 4 s.
- S-PSH-1 foi retirada (referia-se ao push no Android, fora do escopo).

## 13. Ordem de implementação

> Agentes: **BA** = `business-analyst-senior` · **DADOS** = `data-architect-nosql-senior` · **UI** = `ui-designer-senior` · **MOB** = `dev-mobile-senior`.
> **RG** = entrar → abas (Conversas, Contatos, Pedidos, Conta) → abrir um chat → enviar mensagem → sair, no Android e no iOS. **DM-13** = passo 13 do [data-model §11](../../data-model/README.md): nada no banco. Ordem entre funcionalidades: [índice §4.3](../README.md#43-ordem-de-implementação-da-fase-3).
> Rollback padrão: reverter o commit do passo (só app).
> **Design:** já existe ([screens.md §19](../../design/design-refresh/screens.md), `InAppNotice` em components.md, D25). O UI revisa no passo.

| ID | Título | Escopo | Depende de | Agentes | Status |
|---|---|---|---|---|---|
| STEP-PSH-01 | Avisos dentro do app (mensagens 1:1 e pedidos) | FR-PSH-001 (1:1, texto e imagem), FR-PSH-002, FR-PSH-003, FR-PSH-004, BR-PSH-001 a BR-PSH-004, BR-PSH-006 a BR-PSH-009, S-PSH-2, §11 | Fase 2 concluída (e STEP-ATT-01, já concluído, para "Foto") | UI, MOB | **Concluído** em 2026-12-21 (PR #62: b05819b docs, 1ef3ec3 feat, merge c182ef7) |
| (fase 3) | Avisos de grupo | FR-PSH-001 (grupo), BR-PSH-005 | STEP-GRP-03 | — | Entregue no [STEP-GRP-03](../group-chats/README.md#13-ordem-de-implementação) (este passo vem antes, Q-F3-1 = A) |
| (fase 3) | Sem aviso de conversa arquivada | BR-PSH-002 (arquivadas) | STEP-MSG-04 | — | Entregue no [STEP-MSG-04](../message-and-conversation-management/README.md#13-ordem-de-implementação) (restabelecido em 2026-12-21 pela D-MSG-1, que substitui a D-PSH-1) |

### STEP-PSH-01 — Avisos dentro do app

- **Escopo:** `InAppNotice` montado uma vez acima da navegação (provider), usando as assinaturas em tempo real que já existem (conversas, pedidos recebidos, enviados e contatos), sem dado novo.
  - Nova mensagem de outra conversa: "{nome}: {texto}" com no máximo 100 caracteres + "…" (BR-PSH-001), ou "{nome}: Foto"/legenda (FR-PSH-001); tocar abre o chat; deslizar para cima dispensa; várias em menos de 4 s → mostra a mais recente e reinicia os 4 s, sem empilhar. Sem aviso com o chat daquela conversa aberto.
  - Pedido recebido: "{nome} quer adicionar você." → Pedidos → Recebidos. Pedido aceito: "{nome} aceitou seu pedido." → chat (FR-PSH-002).
  - Não avisa: mensagens minhas vindas de outro aparelho, de usuários bloqueados (BR-PSH-002), eventos de antes de o app abrir (BR-PSH-004) nem os que ocorreram com o app em segundo plano (FR-PSH-003), nem os que chegam na volta da conexão (BR-PSH-006), nem os que chegam com ActionSheet, prévia de imagem, visualizador ou Alert aberto, sem mostrar depois (BR-PSH-007). Pedido recebido avisa mesmo com Recebidos na tela (BR-PSH-008). Edições e mensagens apagadas não são mensagens novas e não geram aviso.
  - Faixa de 4 s (S-PSH-2), acima de qualquer tela, sem cobrir barra de status ou entalhe, sem fechar o teclado (BR-PSH-003, §9); anunciada pelo leitor de tela (§11; com o leitor ativo o tempo dobra, components.md).
  - O formato de grupo (FR-PSH-001 em grupo, BR-PSH-005) fica com o STEP-GRP-03, que vem depois (Q-F3-1 = A). A exclusão das conversas arquivadas é entregue no STEP-MSG-04 (D-MSG-1, que substitui a D-PSH-1). Este passo deixa a decisão de avisar ou não num ponto único, para esses passos estenderem.
- **Depende de:** fase 2 concluída. Independente de GRP, PRS e MSG.
- **Agentes:** UI (revisão do `InAppNotice`), MOB. Sem DADOS (DM-13: nada no banco).
- **O que deve continuar funcionando:** RG; contadores e badges de Conversas e Pedidos (UNR); faixa sem internet e Snackbar (não podem se sobrepor ao aviso); aceitar, recusar, cancelar pedido (REQ); bloquear (CON); teclado no chat (Android edge-to-edge e iOS).
- **Como verificar:** testes unitários (decisão de avisar ou não por evento, corte de 100 caracteres, substituição em menos de 4 s, ignorar eventos anteriores à abertura); teste manual com 2 contas no Android e no iOS: mensagem em outra aba e em outro chat, mesma conversa aberta (sem faixa), imagem sem e com legenda, pedido recebido e aceito, tocar e deslizar, app em segundo plano e de volta (sem faixa), modo avião com mensagens chegando na volta (sem faixa), mensagem com visualizador, prévia de imagem, menu ou confirmação abertos (sem faixa nem depois), pedido recebido com Recebidos na tela (com faixa), contato bloqueado, teclado aberto, leitor de tela.
- **Riscos e rollback:** detectar "pedido aceito" sem confundir com um aceite feito por mim (o contato novo precisa estar entre os meus enviados); avisos falsos ao reconectar (eventos "novos" que são antigos) → comparar com o estado da abertura do app. Rollback padrão.

## 14. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-10 | Proposta #6 aprovada. |
| 2026-12-10 | Q2 = B (sem custo): sem servidor; o push no iOS saiu do escopo (conta Apple paga). |
| 2026-12-10 | Respostas finais ("confirmo tudo"): Q3 = B (só avisos dentro do app, no Expo Go). O push no Android saiu do escopo. Documento pronto. |
| 2026-12-18 | Planejamento da fase 3 (pedido do usuário: analisar a ordem, sem implementar): adicionada a §13 "Ordem de implementação" (STEP-PSH-01; formato de grupo no STEP-GRP-03 e arquivadas no STEP-MSG-04, ou aqui se este passo vier depois); seções seguintes renumeradas (14 e 15). Aberta a Q-PSH-1 (mensagens de sistema de grupo). Nenhuma regra de negócio alterada. |
| 2026-12-21 | Resposta do usuário: "todas as recomendadas". **Q-PSH-1 = A:** criada a BR-PSH-005 e critérios no FR-PSH-001 (aviso só quando me adicionam ou me incluem na criação). **Q-F3-1 = A:** o STEP-PSH-01 vem antes do STEP-GRP-03 e do STEP-MSG-04, que entregam o formato de grupo e a exclusão das arquivadas. Sem perguntas em aberto. |
| 2026-12-21 | Pedido do usuário: começar o STEP-PSH-01. Status: Em andamento (2026-12-21). Nenhuma regra alterada. |
| 2026-12-21 | Perguntas do `ui-designer-senior` para o STEP-PSH-01 (design-refresh §10, P-PSH-D1 a D3). Resposta do usuário: "1A 2A 3B". **P-PSH-D1 = A:** BR-PSH-006 (sem aviso na volta da conexão). **P-PSH-D2 = A:** BR-PSH-007 (sem aviso com ActionSheet, prévia de imagem, visualizador ou Alert aberto; não mostrado depois). **P-PSH-D3 = B:** BR-PSH-008 (pedido recebido avisa mesmo com Recebidos na tela). Criado o FR-PSH-004; critério novo no FR-PSH-002; §9 e STEP-PSH-01 atualizados. A BR-PSH-003 ("acima de qualquer tela") passa a ter as exceções da BR-PSH-007. |
| 2026-12-21 | Implementação do STEP-PSH-01: o `dev-mobile-senior` usou um silêncio de 3 s (`RESUME_QUIET_MS`) após voltar do segundo plano ou a conexão voltar. Resposta do usuário: "testei manualmente. Aceito os 3 segundos. E pode fazer o commit das alterações". Criada a BR-PSH-009 (ligada a FR-PSH-003 e BR-PSH-006), com critério no FR-PSH-003 e caso na §9. STEP-PSH-01: Implementado; teste manual do dono aprovado em 2026-12-21; commit em preparação. |
| 2026-12-21 | **STEP-PSH-01 concluído.** PR #62 mergeado no `master` (b05819b docs, 1ef3ec3 feat, merge c182ef7); teste manual do dono aprovado. Marcado como concluído a pedido do usuário. Nenhuma regra alterada. |
| 2026-12-21 | **D-PSH-1 — aviso de mensagem em conversa arquivada.** Pergunta do `data-architect-nosql-senior` no STEP-MSG-04: como toda mensagem nova desarquiva a conversa (BR-MSG-004), a exclusão das arquivadas da BR-PSH-002 só afetaria a primeira mensagem. Resposta do usuário: "A": essa mensagem gera aviso no app normalmente, porque a conversa volta para a lista principal. BR-PSH-002 reescrita (sem exclusão de arquivadas); referências em PSH §13, MSG STEP-MSG-04 e índice §4.3 ajustadas. |
| 2026-12-21 | **D-MSG-1 substitui a D-PSH-1.** Pedido do usuário: "Se a conversa estiver arquivada, e eu receber uma mensagem na ocnvertsa arquivada, quero que a conversa continue arquivada, mas apareca um numero indicando na linha de arquivada indicando a quantidade de ocnversas arquivadas que tem mensagens. Mensagens arquivadas tambem não enviam push notifications." ("push notifications" = avisos no app; não há push com o app fechado). BR-PSH-002 reescrita: mensagens de conversas arquivadas, inclusive de sistema sobre mim, não geram aviso; a conversa continua arquivada (BR-MSG-004). Linha da §13 restabelecida (entregue no STEP-MSG-04). |

## 15. Perguntas em aberto

Nenhuma. A Q-PSH-1 foi respondida em 2026-12-21 (A, §14).
