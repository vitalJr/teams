# Remover e bloquear contatos

> Proposta aprovada: **#3**. Prefixo de IDs: `CON`. Fase: **2**.
> Status: **pronto para design e desenvolvimento** (Q7 = A).
> Ordem de implementação (fase 2) na §13. Q-CON-1 respondida em 2026-12-12.

## 1. Visão geral

**Problema.** Não há como desfazer um contato nem se proteger de uma pessoa insistente ou abusiva (lacunas G3 e G9).
**Objetivo.** Permitir remover um contato e bloquear qualquer usuário, impedindo novos pedidos e mensagens dele.
**Sucesso.** Um usuário bloqueado não consegue enviar pedido nem mensagem ao bloqueador, e isso é garantido pelas Security Rules e verificado por teste.

## 2. Glossário

| Termo | Significado |
|---|---|
| Remover contato | Desfazer a relação de contato dos dois lados; o histórico fica mantido em modo somente leitura (Q7 = A). |
| Bloquear | Impedir que outro usuário me envie pedidos ou mensagens. Inclui remover o contato. |
| Bloqueador / bloqueado | Quem bloqueou / quem foi bloqueado. |
| Conversa somente leitura | Histórico visível, sem campo para enviar mensagem. |

## 3. Usuários e permissões

- Qualquer usuário pode remover os próprios contatos.
- Qualquer usuário pode bloquear um contato, o autor de um pedido recebido ou a outra pessoa de qualquer conversa 1:1, inclusive somente leitura (ex-contato) (Q-CON-4 = A).
- Só o bloqueador vê e desfaz o próprio bloqueio.
- O bloqueado **não** é avisado do bloqueio, mas pode percebê-lo ao tentar enviar um novo pedido (Q-CON-2 = B, S-CON-1).

## 4. Escopo

**Inclui:** remover contato; bloquear (a partir do contato, do chat ou de um pedido recebido); lista "Usuários bloqueados" em Minha conta; desbloquear.
**Fora do escopo:** denunciar usuário ou mensagem (não há equipe de moderação); bloquear por e-mail de quem nunca interagiu comigo.

## 5. Fluxos

**Remover:** pressionar e segurar o contato, ou abrir o menu do chat → "Remover contato" → confirmação "Remover {nome} dos contatos?" → "Remover".
**Bloquear:**
1. Abrir o menu de qualquer conversa 1:1 (inclusive somente leitura), segurar o contato, ou tocar em "Bloquear" num pedido recebido.
2. Confirmar em "Bloquear {nome}? Esta pessoa não poderá te enviar pedidos nem mensagens. Ela não será avisada."
3. Tocar em "Bloquear".

**Desbloquear:** Minha conta → Usuários bloqueados → "Desbloquear" → confirmação.

## 6. Requisitos funcionais

**FR-CON-001 — Remover contato** (BR-CON-001)
Como usuário, quero remover um contato, para que ele não esteja mais na minha lista.
- Dado um contato, quando confirmo a remoção, então ele some de Contatos dos dois lados. A conversa continua na aba Conversas dos dois, em modo somente leitura, com o aviso "Vocês não são mais contatos." e sem campo de envio (Q7 = A).
- Dado que a conversa está somente leitura, quando a abro, então o texto devolvido de mensagens pendentes (STEP-DLV-03) não aparece em lugar nenhum (BR-DLV-006). Até este modo existir, o campo continua visível nessa conversa (L-DLV-3 em message-delivery-status); ao implementá-lo, usar o mesmo critério de somente leitura na BR-DLV-006 (S-DLV-9).
- Dado que removi um contato, quando ele ou eu enviamos um novo pedido e o pedido é aceito, então voltamos a ser contatos e a mesma conversa volta a aceitar mensagens, com o histórico antigo.

**FR-CON-002 — Bloquear usuário** (BR-CON-002, BR-CON-003)
Como usuário, quero bloquear alguém, para não receber mais pedidos nem mensagens dessa pessoa.
- Dado um contato, quando confirmo o bloqueio, então ele é removido conforme FR-CON-001 e entra em "Usuários bloqueados".
- Dado um pedido recebido, quando toco em "Bloquear" e confirmo, então o pedido é apagado e o autor é bloqueado.
- Dado uma conversa 1:1 somente leitura (ex-contato, sem pedido pendente), quando escolho "Bloquear" no menu do chat e confirmo, então a pessoa entra em "Usuários bloqueados" (Q-CON-4 = A).
- Dado que abri a confirmação "Bloquear" num pedido recebido e o autor cancelou o pedido antes de eu confirmar, quando confirmo, então o bloqueio é feito assim mesmo e vejo o mesmo Snackbar de um bloqueio normal (Q-CON-5 = A).
- Dado que **eu** bloqueei a pessoa, quando tento enviar um pedido para ela (por exemplo, em Adicionar contato), então vejo "Você bloqueou esta pessoa. Desbloqueie para enviar um pedido." e nada é gravado (BR-CON-008, Q-CON-3 = A).
- Dado que fui bloqueado, quando tento enviar um pedido para quem me bloqueou, então vejo "Não é possível enviar um pedido para esta pessoa agora." e nada é gravado. O bloqueio não é anunciado, mas pode ser percebido aqui (S-CON-1).
- Dado que fui bloqueado e a conversa estava aberta, quando tento enviar uma mensagem, então ela é rejeitada e vejo "Não foi possível enviar. Vocês não são mais contatos."

**FR-CON-004 — Atalho "Enviar pedido" na conversa somente leitura** (BR-CON-006)
Como usuário, quero reenviar o pedido de contato direto da conversa antiga, para retomar a conversa sem digitar o e-mail.
- Dado uma conversa 1:1 somente leitura porque o contato foi removido, quando a abro, então vejo a faixa "Vocês não são mais contatos." com o botão "Enviar pedido".
- Quando toco em "Enviar pedido", então abre a tela Adicionar contato com o e-mail da pessoa já preenchido. O envio só acontece quando eu tocar em "Enviar pedido" nessa tela.
- Dado que a pessoa me bloqueou (ou, quando o intervalo adiado voltar, recusou meu pedido há menos de 7 dias), quando envio, então vejo "Não é possível enviar um pedido para esta pessoa agora." (FR-REQ-001). O bloqueio não é anunciado (S-CON-1).
- Dado que **eu** bloqueei a pessoa, então a faixa mostra "Você bloqueou {nome}." com o botão "Desbloquear" (FR-CON-003), em vez de "Enviar pedido".
- Dado que já existe um pedido pendente entre nós, então a faixa mostra "Pedido enviado" (se fui eu que enviei) ou "Ver pedido" (que abre Pedidos → Recebidos), em vez de "Enviar pedido".
- Dado que a conta da pessoa foi excluída, então a faixa mostra "Esta conta foi excluída." e não há botão (FR-DEL-002).

**FR-CON-003 — Ver e desfazer bloqueios** (BR-CON-004)
- Dado que bloqueei pessoas, quando abro Minha conta → Usuários bloqueados, então vejo nome, e-mail e data do bloqueio, do mais recente para o mais antigo.
- Dado um bloqueado, quando confirmo "Desbloquear", então ele sai da lista. Ele **não** volta a ser contato: é preciso um novo pedido.
- Dado que não bloqueei ninguém, então vejo "Você não bloqueou ninguém."

## 7. Regras de negócio

- **BR-CON-001.** A remoção apaga os dois lados de `contacts` numa única operação. Um usuário só pode apagar o lado do outro quando é um dos dois participantes.
- **BR-CON-002.** O bloqueio é unilateral: A bloquear B não impede A nem B de ver o histórico já existente.
- **BR-CON-003.** Enquanto B estiver bloqueado por A, as Security Rules rejeitam: pedido B→A, mensagem de B no chat A–B, e gravação de B no resumo da conversa de A.
- **BR-CON-004.** Desbloquear não recria o contato nem o pedido.
- **BR-CON-006.** O atalho da FR-CON-004 só preenche o e-mail. Todas as validações e mensagens de envio de pedido (FR-REQ-001, BR-REQ-001 a BR-REQ-004, BR-REQ-006 e BR-REQ-008) continuam valendo. O e-mail usado é o guardado no resumo da conversa (`conversations/{uid}/{chatId}/email`). Exemplo: contato ana@x.com removido → o atalho abre Adicionar contato com "ana@x.com".
- **BR-CON-007.** Bloquear trata o pedido pendente do bloqueado para mim como uma recusa (Q-CON-2 = B, 2026-12-14): na mesma operação do bloqueio, ele some dos meus Recebidos e dos Enviados do bloqueado, em silêncio, igual à FR-REQ-004 (Q-REQ-3 = A). Assim, bloqueio e recusa parecem iguais na lista dele; o bloqueio só pode ser percebido quando ele tenta reenviar e vê "Não é possível enviar um pedido para esta pessoa agora." (S-CON-1). Exemplo: Bruno enviou pedido a Ana; Ana bloqueia Bruno → o pedido some dos Enviados de Bruno, sem mensagem; Bruno reenvia → vê "Não é possível enviar um pedido para esta pessoa agora." e nada é gravado.
- **BR-CON-005.** Bloquear alguém que já está bloqueado não tem efeito e não gera erro.
- **BR-CON-008.** Enquanto eu tiver bloqueado B, não posso enviar pedido para B; as Security Rules também recusam o pedido A→B quando A bloqueou B. O app mostra "Você bloqueou esta pessoa. Desbloqueie para enviar um pedido." (Q-CON-3 = A). Esse texto aparece só para o bloqueador; o bloqueado continua vendo a mensagem neutra (BR-CON-007). Exemplo: Ana bloqueou Bruno; Ana digita o e-mail de Bruno em Adicionar contato e envia → vê "Você bloqueou esta pessoa. Desbloqueie para enviar um pedido."; Ana desbloqueia Bruno → o envio passa a seguir a FR-REQ-001.
- **BR-CON-009.** O bloqueio vale para a pessoa, não para o pedido: se o pedido que motivou o bloqueio sumiu antes da confirmação (o autor cancelou), o bloqueio é feito do mesmo jeito (Q-CON-5 = A). Exemplo: Bruno cancela o pedido enquanto Ana vê a confirmação; Ana toca em "Bloquear" → Bruno entra em "Usuários bloqueados" e Ana vê o Snackbar normal.

## 8. Dados

| Caminho | Campos | Observação |
|---|---|---|
| `blocks/{blockerUid}/{blockedUid}` (novo) | `name`, `email`, `createdAt` | Só o bloqueador lê e escreve. As regras de pedidos, mensagens e conversas checam esse caminho. |
| `contacts/{uid}/{contactUid}` | — | Remoção passa a ser feita nos dois lados (regra alterada). |
| `messages/...` | — | Em conversa 1:1, a leitura depende de o usuário ser um dos dois uids do `chatId`, e não de `contacts`; remover o contato não tira o acesso ao histórico. Enviar exige que os dois sejam contatos e que nenhum tenha bloqueado o outro. |

## 9. Erros e casos-limite

| Caso | Comportamento |
|---|---|
| Os dois se bloqueiam | Cada um vê o outro na própria lista de bloqueados; nenhum consegue contatar o outro. |
| Pedido pendente entre os dois no momento do bloqueio | Pedido do bloqueado para mim: some da minha lista de recebidos, e some também dos "Enviados" do bloqueado, em silêncio, como numa recusa (BR-CON-007). Pedido meu para o bloqueado: é cancelado (some dos dois lados). |
| Remover enquanto o outro digita | A mensagem dele é rejeitada: "Não foi possível enviar. Vocês não são mais contatos." |
| Eu bloqueei e tento enviar pedido | "Você bloqueou esta pessoa. Desbloqueie para enviar um pedido." e nada é gravado (BR-CON-008). |
| Pedido some com a confirmação "Bloquear" aberta | Bloqueia assim mesmo, com o Snackbar normal (BR-CON-009). |
| Sem internet | "Sem conexão com a internet." e nada muda. |

## 10. Integrações

Apenas o Realtime Database.

## 11. Requisitos não funcionais

- Testes de regras para: bloqueado tentando pedido, mensagem e resumo; terceiro tentando ler a lista de bloqueios; terceiro tentando remover contato alheio.
- O bloqueado nunca lê a lista de bloqueios nem recebe aviso de bloqueio; a única forma de perceber é a rejeição ao reenviar um pedido (S-CON-1).

## 12. Suposições

- S-CON-1 (confirmada; reescrita em 2026-12-14, Q-CON-2 = B): o bloqueado não é avisado do bloqueio de forma alguma, mas pode percebê-lo ao tentar enviar um novo pedido.
- S-CON-2 (confirmada): denúncia fica fora do escopo.

## 13. Ordem de implementação

> Agentes: **BA** = `business-analyst-senior` · **DADOS** = `data-architect-nosql-senior` · **UI** = `ui-designer-senior` · **MOB** = `dev-mobile-senior`.
> **RG** = fluxos essenciais que todo passo precisa manter funcionando, no Android e no iOS: entrar → abas (Conversas, Contatos, Pedidos, Conta) → abrir um chat → enviar mensagem → sair (aba Conta). **DM-n** = passo n da ordem do modelo de dados ([`data-model` §11](../../data-model/README.md)). Ordem entre funcionalidades: [índice §4.2](../README.md#42-ordem-de-implementação-da-fase-2).
> Regras do banco e app do mesmo passo são publicados juntos (data-model §9). Rollback padrão: reverter o commit do passo e, se o passo mudou `database.rules.json`, publicar a versão anterior das regras.

| ID | Título | Escopo | Depende de | Agentes | Status |
|---|---|---|---|---|---|
| STEP-CON-01 | Remover contato e conversa somente leitura | FR-CON-001, BR-CON-001; §9 ("Remover enquanto o outro digita", "Sem internet"); fecha G9 (remover) e a L-DLV-3; sem DM novo (W8 já permitido desde o STEP-SEC-01) | fase 1 concluída | UI, DADOS, MOB | **Pronto** (2026-12-14) |
| STEP-CON-02 | Bloquear e desbloquear | FR-CON-002, FR-CON-003, BR-CON-002 a 005, BR-CON-007 a 009; §9 ("Os dois se bloqueiam", "Pedido pendente no momento do bloqueio", "Eu bloqueei e tento enviar pedido", "Pedido some com a confirmação aberta"); FR-REQ-001 (critério do bloqueio); fecha G3 e G9; DM-8 | STEP-CON-01, STEP-REQ-01 | UI, DADOS, MOB | **Pronto** (2026-12-17) |
| STEP-CON-03 | Atalho "Enviar pedido" na conversa somente leitura | FR-CON-004 (exceto conta excluída), BR-CON-006 | STEP-CON-02 (e STEP-REQ-01) | UI, MOB | **Pronto** (2026-12-17) |
| STEP-DEL-01 | Faixa "Esta conta foi excluída." | FR-CON-004 (critério da conta excluída) | fase 4 | DADOS, UI, MOB | Fase 4, planejado em 2026-12-27 ([account-deletion §13](../account-deletion/README.md#13-ordem-de-implementação), FR-DEL-002) |

### STEP-CON-01 — Remover contato e conversa somente leitura

- **Escopo:**
  - **Dados:** nenhum caminho novo. A remoção dos dois lados numa única operação (W8) já é permitida pelas regras desde o STEP-SEC-01; a leitura do histórico 1:1 já não exige contato (STEP-SEC-03). DADOS só confirma que os testes de regra cobrem "terceiro tentando remover contato alheio" e "apagar um lado só" (§11) e completa o que faltar.
  - **App:** "Remover contato" no toque longo em Contatos (`ActionSheet`, screens.md §5, com `accessibilityActions`) e no menu "Mais opções" do cabeçalho do chat (screens.md §8), com a confirmação "Remover {nome} dos contatos?". Os itens "Ver perfil" e "Bloquear" desses menus só aparecem nos passos que os entregam (STEP-PRF-03, STEP-CON-02).
  - **Conversa somente leitura:** a conversa 1:1 fica somente leitura quando não existe o contato nos dois lados (inclui contato antigo de um lado só); o composer é trocado pelo `ReadOnlyNotice` "Vocês não são mais contatos." (components.md §17), ainda **sem** o botão "Enviar pedido" (STEP-CON-03). O texto devolvido de pendentes não aparece nessa conversa (BR-DLV-006, S-DLV-9), o que encerra a L-DLV-3. Mensagem rejeitada porque o outro removeu durante a conversa: balão com falha, motivo "Não foi possível enviar. Vocês não são mais contatos." e sem "Tentar de novo" (screens.md §8); em seguida, o composer vira o aviso.
  - **Volta a ser contato:** um novo pedido aceito reabre a mesma conversa para envio, com o histórico antigo (FR-CON-001).
- **Depende de:** fase 1 concluída (STEP-SEC-01, STEP-SEC-03, STEP-DLV-03).
- **Agentes:** UI (revisão do menu, do `ReadOnlyNotice` e do balão com falha; parte do STEP-DSG-09), DADOS (conferir testes), MOB.
- **O que deve continuar funcionando:** RG; busca em Contatos e Conversas (SRC); status de envio, nova tentativa e texto devolvido nas conversas normais (DLV); "carregar mais antigas" e "Novas mensagens" (HIS); contadores de não lidas (UNR).
- **Pronto quando:**
  - A remove B: B some de Contatos dos dois lados; a conversa continua em Conversas dos dois, somente leitura, com o aviso e sem campo;
  - B, com o chat aberto, envia depois da remoção: a mensagem falha com o motivo acima, sem "Tentar de novo", e o campo vira o aviso;
  - um pedido novo aceito entre A e B reabre o campo na mesma conversa, com o histórico;
  - sem internet ao remover: "Sem conexão com a internet." e nada muda;
  - testes de regra cobrem terceiro removendo contato alheio e remoção de um lado só (negados).
- **Riscos e rollback:** o critério de "somente leitura" precisa ler `contacts` dos dois lados; uma leitura lenta não pode mostrar o aviso por engano numa conversa normal (mostrar o composer só depois de saber). Sem mudança de regra: rollback = reverter o commit.

### STEP-CON-02 — Bloquear e desbloquear

- **Escopo:**
  - **Dados (DM-8):** caminho `blocks/{blockerUid}/{blockedUid}` (`name`, `email`, `createdAt` do servidor), lido e gravado só pelo bloqueador. Condições de bloqueio nas regras de criação de pedido, de envio de mensagem e de gravação no resumo da conversa do outro (BR-CON-003). Bloquear numa única operação (W9): grava o bloqueio, remove o contato dos dois lados, apaga o pedido recebido dele (recebido e o `sentRequests` dele, BR-CON-007) e o meu pedido para ele (recebido e enviado). Desbloquear (W10) só apaga o bloqueio (BR-CON-004).
  - **App:** "Bloquear" no toque longo em Contatos, no menu de qualquer conversa 1:1 (inclusive somente leitura, Q-CON-4 = A) e em "Mais opções" de um pedido recebido (screens.md §5, §6, §8), com a confirmação da §5; tela "Usuários bloqueados" (screens.md §15) aberta pela linha da aba Conta com o número de bloqueados; desbloquear com confirmação; bloquear quem já está bloqueado não gera erro (BR-CON-005). Quem foi bloqueado: pedido mostra "Não é possível enviar um pedido para esta pessoa agora." (mapeamento criado neste passo) e mensagem mostra "Não foi possível enviar. Vocês não são mais contatos." (STEP-CON-01).
  - **Conversa com quem eu bloqueei:** neste passo, a faixa continua a do STEP-CON-01, "Vocês não são mais contatos.", sem botão (o bloqueio já remove o contato). A variação "Você bloqueou {nome}." com "Desbloquear" é do STEP-CON-03 (FR-CON-004); neste passo, desbloquear é feito só em Minha conta → Usuários bloqueados (§5).
- **Depende de:** STEP-CON-01 (remoção, menu e somente leitura); STEP-REQ-01 (o `sentRequests` da W9 e a regra de criação de pedido já com `sentRequests`). Com o STEP-REQ-02 adiado (2026-12-14), a mensagem neutra "Não é possível enviar um pedido para esta pessoa agora." é criada neste passo: a rejeição da regra ao enviar pedido mostra esse texto.
- **Agentes:** UI (revisão da tela de bloqueados e dos menus; parte do STEP-DSG-09), DADOS (regras e testes de abuso), MOB.
- **O que deve continuar funcionando:** RG; tudo do STEP-CON-01; enviar, cancelar, aceitar e recusar pedido (STEP-REQ-01); envio entre contatos sem bloqueio.
- **Pronto quando:**
  - A bloqueia B (contato): B sai de Contatos dos dois lados e entra em "Usuários bloqueados" de A; B não consegue enviar pedido nem mensagem para A e não vê nenhuma indicação de bloqueio;
  - A bloqueia pelo pedido recebido de B: o pedido some dos Recebidos de A e dos Enviados de B, sem mensagem (BR-CON-007); B tenta reenviar → "Não é possível enviar um pedido para esta pessoa agora."; pedido de A para B é cancelado dos dois lados (§9);
  - os dois se bloqueiam: cada um vê o outro na própria lista;
  - A bloqueou B e tenta enviar pedido para B → "Você bloqueou esta pessoa. Desbloqueie para enviar um pedido." e nada é gravado (BR-CON-008);
  - A bloqueia B pelo menu de uma conversa somente leitura (ex-contato) → B entra em "Usuários bloqueados" de A;
  - B cancela o pedido com a confirmação "Bloquear" aberta em A; A confirma → bloqueio feito, Snackbar normal (BR-CON-009);
  - desbloquear tira da lista, não recria contato nem pedido e não apaga a recusa anterior (BR-CON-004);
  - testes de regra (§11): bloqueado tentando pedido, mensagem e gravação no resumo do bloqueador; terceiro lendo ou gravando a lista de bloqueios de outro; `createdAt` falso; anônimo.
- **Riscos e rollback:** as condições novas entram em três regras já publicadas (pedidos, mensagens, resumos); um erro bloquearia envios legítimos. Testar os casos permitidos de cada uma. Rollback padrão; os registros em `blocks` ficam inertes com as regras antigas.

### STEP-CON-03 — Atalho "Enviar pedido" na conversa somente leitura

- **Escopo:** variações do `ReadOnlyNotice` da FR-CON-004: contato removido → "Enviar pedido", que abre Adicionar contato com o e-mail do resumo da conversa já preenchido (BR-CON-006; a rota `AddContact` ganha um parâmetro opcional de e-mail); eu bloqueei → "Você bloqueou {nome}." com "Desbloquear" (FR-CON-003); pedido pendente meu → "Pedido enviado"; pedido pendente dele → "Ver pedido", que abre Pedidos → Recebidos. Todas as validações e mensagens de envio continuam as da FR-REQ-001. A variação "Esta conta foi excluída." fica para a fase 4.
- **Depende de:** STEP-CON-02 (variação "eu bloqueei" e desbloquear); STEP-REQ-01 (saber se há pedido enviado).
- **Agentes:** UI (as variações "Pedido enviado" e "Ver pedido" não estão na tabela do `ReadOnlyNotice` em components.md §17: desenhar; parte do STEP-DSG-09), MOB.
- **O que deve continuar funcionando:** RG; Adicionar contato pelo botão "+" (campo vazio); tudo dos STEP-CON-01 e 02.
- **Pronto quando:** cada uma das quatro variações aparece no caso certo; "Enviar pedido" abre Adicionar contato com o e-mail (exemplo da BR-CON-006: "ana@x.com") e só envia ao tocar em "Enviar pedido"; quem me bloqueou → "Não é possível enviar um pedido para esta pessoa agora."; a faixa muda sozinha quando um pedido é enviado, aceito ou cancelado.
- **Riscos e rollback:** a faixa depende de três leituras (contato, bloqueio, pedidos); enquanto não chegam, mostrar só o aviso sem botão. Sem mudança de regra: rollback = reverter o commit.

## 14. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-10 | Proposta #3 aprovada. |
| 2026-12-10 | Respostas finais ("confirmo tudo"): Q7 = A (remove dos dois lados, histórico somente leitura); S-CON-1 e S-CON-2 confirmadas. Mensagem ao bloqueado alinhada à BR-REQ-005. Documento pronto. |
| 2026-12-10 | Questões do design (rodada 1): criado o atalho "Enviar pedido" na conversa somente leitura (FR-CON-004, BR-CON-006), decidido pela analista com base nas Q4 = B e Q7 = A. |
| 2026-12-11 | Pendência vinda do status de envio (DLV), resposta do usuário "1A": até o modo somente leitura existir, a conversa com contato removido mostra o campo de texto (L-DLV-3); ao implementá-lo, o campo some e a BR-DLV-006 usa o mesmo critério (S-DLV-9). |
| 2026-12-10 | Revisão do modelo de dados: BA-7 = A (o `sentRequests` do bloqueado é mantido até vencer, BR-CON-007); BA-12 confirmado (1:1 sem `chatMembers`). |
| 2026-12-12 | Adicionada a §13 "Ordem de implementação" (fase 2): STEP-CON-01 a 03. As seções seguintes foram renumeradas (14 e 15). Aberta a Q-CON-1 (texto da faixa "eu bloqueei"). Nenhuma regra de negócio foi alterada. |
| 2026-12-12 | **Q-CON-1 = A** (resposta do usuário): a faixa da conversa quando eu bloqueei a pessoa diz "Você bloqueou {nome}." (texto do design). FR-CON-004 e STEP-CON-03 ajustados. |
| 2026-12-14 | Simplificação em contact-requests (decisão do usuário: expiração de 30 dias e intervalo de 7 dias adiados). Ajustados FR-CON-002, FR-CON-004, BR-CON-004, BR-CON-007 e §9 (pedido do bloqueado fica pendente até ele cancelar). STEP-CON-02 passa a depender do STEP-REQ-01 (não mais do STEP-REQ-02) e cria a mensagem neutra. STEP-CON-03 sem o caso dos 7 dias. Nenhuma outra regra alterada. |
| 2026-12-14 | Q-REQ-2 = B em contact-requests (recusa apaga o pedido dos dois lados). Efeito no bloqueio em análise: aberta a Q-CON-2; BR-CON-007 e §9 marcados como em revisão; STEP-CON-02 bloqueado até a resposta. |
| 2026-12-14 | **Q-CON-2 = B** (resposta do usuário): bloquear também tira o pedido do bloqueado dos "Enviados" dele, como numa recusa (em silêncio, Q-REQ-3 = A); ao reenviar, ele vê "Não é possível enviar um pedido para esta pessoa agora." na hora. Reescritas a BR-CON-007 e a S-CON-1 (o bloqueio não é anunciado, mas pode ser percebido ao reenviar), §3, FR-CON-002, FR-CON-004, §9, §11 e STEP-CON-02. Substitui a BA-7 = A. STEP-CON-02 desbloqueado. |
| 2026-12-14 | **STEP-CON-01 concluído.** App implementado sem mudança de regra (W8); verificações automáticas passando (typecheck, lint, testes unitários, export Android/iOS); 9 apontamentos da revisão de código corrigidos; teste manual feito pelo usuário ("está a funcionar"). Pontos menores conhecidos: (1) contato antigo gravado só de um lado: depois de reiniciar o app, o campo volta até o próximo envio recusado (a recusa fica só na memória); (2) no iOS, reabrir a folha de opções em menos de 500 ms depois de escolher um item cancela a escolha. |
| 2026-12-17 | Perguntas do modelo de dados (Q-DM-2, Q-DM-3) e do design (Q7, Q8) para o STEP-CON-02. **Q8 respondida pelo próprio documento** (FR-CON-004 e §13 já põem a faixa "Você bloqueou {nome}." + "Desbloquear" no STEP-CON-03): acrescentado ao STEP-CON-02 só o esclarecimento de que, nesse passo, a conversa mostra "Vocês não são mais contatos." sem botão. Abertas Q-CON-3 (Q-DM-2), Q-CON-4 (Q-DM-3; conflito entre §3 e §4/§5) e Q-CON-5 (Q7). Nenhuma regra de negócio alterada. |
| 2026-12-17 | **Q-CON-3 = A, Q-CON-4 = A, Q-CON-5 = A** (resposta do usuário: "3A 4A 5A"). Q-CON-3: quem bloqueou e tenta enviar pedido vê "Você bloqueou esta pessoa. Desbloqueie para enviar um pedido." (nova BR-CON-008). Q-CON-4: bloquear em qualquer conversa 1:1, inclusive somente leitura (§3 e §5 corrigidas). Q-CON-5: se o pedido sumir com a confirmação aberta, bloqueia assim mesmo, com o Snackbar normal (nova BR-CON-009). Q8 do design fica como está no documento (faixa "Você bloqueou {nome}." + "Desbloquear" no STEP-CON-03). Ajustados §3, §5, FR-CON-002, §7, §9 e STEP-CON-02 (de volta a "A fazer", sem pendências). |
| 2026-12-17 | **STEP-CON-02 concluído.** Verificações automáticas passando (typecheck, lint, 1205 testes unitários, 173 testes de regras); apontamentos da revisão de código corrigidos; teste manual feito pelo usuário ("Funcionou, pode abrir o PR com esta feature."). Novo `database.rules.json` publicado no projeto Firebase real em 2026-12-17, a pedido do usuário. Confirmados no teste como esperado: desbloquear não recria o contato (BR-CON-004) e "Bloquear" continua no menu "…" da conversa somente leitura com ex-contato não bloqueado (Q-CON-4 = A). Nenhuma regra alterada. |
| 2026-12-17 | **STEP-CON-03 concluído.** Verificações automáticas passando (typecheck, lint, 1233 testes unitários, 173 testes de regras); sem mudança de regra. Decisões do usuário sobre perguntas do design: depois de enviar pelo atalho da conversa, o app volta para a conversa com o Snackbar de sucesso, sem "Ver enviados" (1A); "Pedido enviado" é só um status, sem toque (2A). Teste manual do usuário: "esta a funcionar pode abrir o PR". Nenhuma regra de negócio alterada. |
| 2026-12-28 | Citações ajustadas após o cancelamento do STEP-REQ-02 (decisão do usuário, [contact-requests](../contact-requests/README.md) §14): FR-CON-002 sem a referência à BR-REQ-005 (a mensagem do bloqueio não muda); BR-CON-004 sem a frase sobre o histórico de recusa; BR-CON-006 passa a citar BR-REQ-001 a 004, 006 e 008 (sem as canceladas 005, 007 e 009). Nenhum comportamento em vigor alterado. |

## 15. Perguntas em aberto

Nenhuma. Q-CON-1 respondida em 2026-12-12 (A), Q-CON-2 em 2026-12-14 (B) e Q-CON-3, Q-CON-4 e Q-CON-5 em 2026-12-17 (A, A, A).
