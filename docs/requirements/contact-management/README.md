# Remover e bloquear contatos

> Proposta aprovada: **#3**. Prefixo de IDs: `CON`. Fase: **2**.
> Status: **pronto para design e desenvolvimento** (Q7 = A).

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
- Qualquer usuário pode bloquear um contato ou o autor de um pedido recebido.
- Só o bloqueador vê e desfaz o próprio bloqueio.
- O bloqueado **não** é avisado e não consegue descobrir o bloqueio.

## 4. Escopo

**Inclui:** remover contato; bloquear (a partir do contato, do chat ou de um pedido recebido); lista "Usuários bloqueados" em Minha conta; desbloquear.
**Fora do escopo:** denunciar usuário ou mensagem (não há equipe de moderação); bloquear por e-mail de quem nunca interagiu comigo.

## 5. Fluxos

**Remover:** pressionar e segurar o contato, ou abrir o menu do chat → "Remover contato" → confirmação "Remover {nome} dos contatos?" → "Remover".
**Bloquear:**
1. Abrir o menu do chat, segurar o contato, ou tocar em "Bloquear" num pedido recebido.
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
- Dado que fui bloqueado, quando tento enviar um pedido para quem me bloqueou, então vejo "Não é possível enviar um pedido para esta pessoa agora.", a mesma mensagem do intervalo após recusa (BR-REQ-005), e nada é gravado. Assim o bloqueio não é revelado especificamente.
- Dado que fui bloqueado e a conversa estava aberta, quando tento enviar uma mensagem, então ela é rejeitada e vejo "Não foi possível enviar. Vocês não são mais contatos."

**FR-CON-004 — Atalho "Enviar pedido" na conversa somente leitura** (BR-CON-006)
Como usuário, quero reenviar o pedido de contato direto da conversa antiga, para retomar a conversa sem digitar o e-mail.
- Dado uma conversa 1:1 somente leitura porque o contato foi removido, quando a abro, então vejo a faixa "Vocês não são mais contatos." com o botão "Enviar pedido".
- Quando toco em "Enviar pedido", então abre a tela Adicionar contato com o e-mail da pessoa já preenchido. O envio só acontece quando eu tocar em "Enviar pedido" nessa tela.
- Dado que a pessoa me bloqueou ou recusou meu pedido há menos de 7 dias, quando envio, então vejo "Não é possível enviar um pedido para esta pessoa agora." (FR-REQ-001). O bloqueio não é revelado.
- Dado que **eu** bloqueei a pessoa, então a faixa mostra "Você bloqueou este usuário." com o botão "Desbloquear" (FR-CON-003), em vez de "Enviar pedido".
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
- **BR-CON-004.** Desbloquear não recria o contato nem o pedido. Também não apaga o histórico de recusa (BR-REQ-005).
- **BR-CON-006.** O atalho da FR-CON-004 só preenche o e-mail. Todas as validações e mensagens de envio de pedido (FR-REQ-001, BR-REQ-001 a BR-REQ-009) continuam valendo. O e-mail usado é o guardado no resumo da conversa (`conversations/{uid}/{chatId}/email`). Exemplo: contato ana@x.com removido → o atalho abre Adicionar contato com "ana@x.com".
- **BR-CON-007.** Bloquear nunca altera o que o bloqueado vê na própria lista de pedidos enviados, para não revelar o bloqueio (S-CON-1). Exemplo: Bruno enviou pedido a Ana; Ana bloqueia Bruno → Bruno continua vendo o pedido como pendente até vencer.
- **BR-CON-005.** Bloquear alguém que já está bloqueado não tem efeito e não gera erro.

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
| Pedido pendente entre os dois no momento do bloqueio | Pedido do bloqueado para mim: some da minha lista de recebidos, mas continua em "Enviados" do bloqueado até vencer (30 dias), igual a uma recusa (BR-CON-007). Pedido meu para o bloqueado: é cancelado (some dos dois lados). |
| Remover enquanto o outro digita | A mensagem dele é rejeitada: "Não foi possível enviar. Vocês não são mais contatos." |
| Sem internet | "Sem conexão com a internet." e nada muda. |

## 10. Integrações

Apenas o Realtime Database.

## 11. Requisitos não funcionais

- Testes de regras para: bloqueado tentando pedido, mensagem e resumo; terceiro tentando ler a lista de bloqueios; terceiro tentando remover contato alheio.
- A informação de bloqueio nunca é exposta ao bloqueado.

## 12. Suposições

- S-CON-1 (confirmada): o bloqueado não é avisado de forma alguma.
- S-CON-2 (confirmada): denúncia fica fora do escopo.

## 13. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-10 | Proposta #3 aprovada. |
| 2026-12-10 | Respostas finais ("confirmo tudo"): Q7 = A (remove dos dois lados, histórico somente leitura); S-CON-1 e S-CON-2 confirmadas. Mensagem ao bloqueado alinhada à BR-REQ-005. Documento pronto. |
| 2026-12-10 | Questões do design (rodada 1): criado o atalho "Enviar pedido" na conversa somente leitura (FR-CON-004, BR-CON-006), decidido pela analista com base nas Q4 = B e Q7 = A. |
| 2026-12-11 | Pendência vinda do status de envio (DLV), resposta do usuário "1A": até o modo somente leitura existir, a conversa com contato removido mostra o campo de texto (L-DLV-3); ao implementá-lo, o campo some e a BR-DLV-006 usa o mesmo critério (S-DLV-9). |
| 2026-12-10 | Revisão do modelo de dados: BA-7 = A (o `sentRequests` do bloqueado é mantido até vencer, BR-CON-007); BA-12 confirmado (1:1 sem `chatMembers`). |

## 14. Perguntas em aberto

Nenhuma. Todas as perguntas foram respondidas em 2026-12-10.
