# Conversas em grupo

> Proposta aprovada: **#16**. Prefixo de IDs: `GRP`. Fase: **3**. A estrutura de dados (§8) é implantada no início da fase 1 (Q11 = A).
> Status: **pronto para design e desenvolvimento** (Q11 = A, Q17 = A, Q18 = A, Q19 = A, Q20 = A). STEP-GRP-01 e 02 (fase 1) concluídos. **2026-12-18:** passos da fase 3 definidos (STEP-GRP-03 a 05, §13). **2026-12-21:** Q-GRP-1 = A (FR-GRP-007 criada) e Q-PSH-1 = A (avisos de sistema só sobre mim); nenhum passo bloqueado. Q-GRP-2 = A (S-GRP-1 confirmada). Sem perguntas em aberto. **2026-12-25:** STEP-GRP-03 em andamento (antes do STEP-MSG-02 e 03, Q-F3-1 = A). Respostas do STEP-GRP-03 registradas (BR-GRP-011 reescrita; BR-GRP-013 e 014 novas). Q-GRP-3 = A (BR-GRP-015) e Q-GRP-4 = A (§9). STEP-GRP-03 mergeado (PR #69) em 2026-12-25; teste manual do dono pendente. **2026-12-26:** STEP-GRP-04 concluído (onda 15, PR #70, merge 7c91ac9; regras publicadas em `teams-fc3ac`). Decisões da onda 16 registradas (P-GRP-D8 = A, P-GRP-D9 / Q-DM-13 = A, Q-DM-12 = A; BR-GRP-001 esclarecida; BR-GRP-016 a 018 novas; S-GRP-8 aceita): STEP-GRP-05 pronto para desenvolvimento. Sem perguntas em aberto. **2026-12-27:** STEP-GRP-05 concluído (onda 16, PR #71: 2cbd8ef docs, 49f1b68 feat, merge e662f94; teste manual do dono aprovado; sem mudança de regras), com a correção do STEP-GRP-04 no mesmo PR (9f3fa8c: o chat não abria depois de criar o grupo e voltar travava). STEP-GRP-03 concluído: teste manual do dono aprovado em 2026-12-27 ("sim"); S-GRP-2 a S-GRP-4 aceitas. **Todos os passos de grupos (STEP-GRP-01 a 05) concluídos.** Fica para a fase 4: exclusão de conta em grupos (BR-GRP-007). Sem perguntas em aberto.

## 1. Visão geral

**Objetivo.** Permitir conversas com 3 ou mais pessoas, aproximando o app do Teams.
**Sucesso.** Um grupo é criado com com até 20 membros (Q17 = A), e todas as funcionalidades de chat (não lidas, status, histórico, edição, anexos) funcionam em grupo.

## 2. Glossário

| Termo | Significado |
|---|---|
| Grupo | Conversa com nome, de 3 a 20 membros (incluindo o criador). |
| Membro | Participante do grupo. |
| Administrador | Membro que pode alterar o grupo e os membros. O criador é o primeiro administrador e pode promover outros (Q18 = A). |
| Mensagem de sistema | Aviso automático no chat ("Ana adicionou Pedro"). |

## 3. Usuários e permissões

| Ação | Membro | Administrador |
|---|---|---|
| Ler e enviar mensagens | Sim | Sim |
| Sair do grupo | Sim | Sim |
| Adicionar membros | Não | Sim |
| Remover membros | Não | Sim |
| Renomear o grupo | Não | Sim |
| Promover a administrador | Não | Sim |


## 4. Escopo

**Inclui:** criar grupo; nome do grupo e renomear; adicionar e remover membros; sair; administradores; mensagens de sistema; todas as funcionalidades de chat da fase 1 aplicadas a grupos.
**Fora do escopo:** foto do grupo (o avatar do grupo usa as iniciais do nome, BR-DSG-001); link de convite; grupos públicos; menções (@nome) — aprovadas na fase 6, ver [mentions](../mentions/README.md); enquetes; chamadas de voz e vídeo.

## 5. Fluxos

**Criar:**
1. Conversas → "Novo grupo".
2. Selecionar contatos (pelo menos 2).
3. Informar o nome do grupo (1 a 60 caracteres).
4. Tocar em "Criar". O grupo aparece em Conversas para todos os membros, com a mensagem de sistema "{criador} criou o grupo".

**Sair:** menu do grupo → "Sair do grupo" → confirmação.

**Promover (FR-GRP-007):** Dados do grupo → tocar num membro que não é administrador → "Tornar administrador" → confirmação "Tornar {nome} administrador?" (P-GRP-D8 = A) → "Tornar administrador". Todos veem "{ator} tornou {nome} administrador".

**Adicionar (FR-GRP-002):** Dados do grupo → "Adicionar membros" → selecionar contatos (sem quem já é membro ativo) → "Adicionar". Todos veem "{ator} adicionou {nome}".

**Remover (FR-GRP-002):** Dados do grupo → tocar num membro → "Remover do grupo" → confirmação → "Remover". Todos veem "{ator} removeu {nome}".

## 6. Requisitos funcionais

**FR-GRP-001 — Criar grupo** (BR-GRP-001, BR-GRP-002)
- Dado que selecionei 2 ou mais contatos e um nome válido, quando crio, então o grupo aparece para todos os membros.
- Dado menos de 2 contatos selecionados, então o botão "Criar" fica desabilitado.
- Dado um nome vazio ou com mais de 60 caracteres, então vejo a mensagem de validação.
- Dado que a seleção ultrapassa 20 membros (contando comigo), então vejo "Um grupo pode ter no máximo 20 membros."
- Dado que estou sem conexão, quando toco em "Criar", então nada é criado, vejo "Sem conexão com a internet." e a seleção e o nome continuam na tela (Q-GRP-5 = A, 2026-12-26).
- Dado que tenho menos de 2 contatos, quando abro "Novo grupo", então vejo o estado "Contatos insuficientes" com o botão "Adicionar contato" (P-GRP-D7 = A, 2026-12-26).

**FR-GRP-002 — Adicionar e remover membros** (BR-GRP-003, BR-GRP-004)
- Dado que tenho permissão, quando adiciono um contato, então ele passa a ver o grupo e só as mensagens a partir da entrada dele (Q20 = A), e todos veem "{ator} adicionou {nome}".
- Dado que removo um membro, então ele deixa de receber e enviar mensagens, mantém o histórico até a remoção (somente leitura, limite da BR-GRP-011), e todos veem "{ator} removeu {nome}".
- Dado que adiciono de novo quem saiu ou foi removido, então a nova entrada substitui a anterior: ele passa a ver só as mensagens a partir da nova entrada e perde o histórico do período anterior, mesmo o que já tinha visto (BR-GRP-013, Q-DM-6 = A).
- Dado que sou administrador e abro "Adicionar membros", então vejo só meus contatos que não são membros ativos e sem bloqueio em nenhum sentido (BR-GRP-002, BR-GRP-006); se não houver nenhum, vejo "Nenhum contato para adicionar"; com nenhum selecionado, "Adicionar" fica desabilitado; se a seleção passar de 20 membros ativos, vejo "Um grupo pode ter no máximo 20 membros." (BR-GRP-001).
- Dado que adiciono com sucesso, então vejo "Membro adicionado." (1) ou "{n} membros adicionados." (2 ou mais) (BR-GRP-018).
- Dado que toco em "Remover do grupo", então vejo uma confirmação antes; ao confirmar com sucesso, vejo "Membro removido." (BR-GRP-018).
- Dado um grupo com 3 membros ativos, quando removo um, então a remoção é aceita e o grupo continua com 2 (BR-GRP-016, P-GRP-D9 = Q-DM-13 = A).
- Dado que o membro que removo acabou de sair ou foi removido por outro administrador no mesmo instante, então nada muda, não vejo erro e a lista de membros é atualizada (S-GRP-8, Q-DM-12 = A).
- Dado que deixei de ser administrador antes de confirmar, então nada muda e vejo "Você não é mais administrador." (BR-GRP-017).
- Dado que estou sem conexão ou o servidor recusa por outro motivo, então nada muda e vejo "Não foi possível adicionar os membros. Tente de novo." / "Não foi possível remover o membro. Tente de novo." (BR-GRP-018).

**FR-GRP-003 — Sair do grupo** (BR-GRP-005)
- Dado que toco em "Sair do grupo", então a confirmação explica a consequência: se sou o último administrador, quem vira administrador (o membro ativo mais antigo); se sou o último membro, que o grupo será encerrado (P-GRP-D6 = A, 2026-12-26; textos finais do UI).
- Dado que saio, então todos veem "{nome} saiu" e eu fico com o histórico somente leitura até apagar a conversa, limitado às últimas 100 mensagens antes da saída (BR-GRP-011).
- Dado que sou o último administrador e saio, então o app promove o membro mais antigo (menor `joinedAt`) a administrador, na mesma operação da minha saída (BR-GRP-005).
- Dado que sou o último membro e saio, então o grupo é encerrado.

**FR-GRP-004 — Mensagens em grupo**
- Cada mensagem de outro membro mostra o nome e o avatar do autor.
- Não lidas, histórico, status de envio, edição e anexos seguem os mesmos requisitos da conversa 1:1.

**FR-GRP-006 — Renomear grupo** (BR-GRP-004, BR-GRP-008)
Como administrador, quero renomear o grupo, para refletir o assunto atual.
- Dado que sou administrador, quando abro o menu do grupo → "Informações do grupo" → toco no nome, altero e salvo, então todos os membros veem o novo nome na aba Conversas e no cabeçalho, e a mensagem de sistema "{ator} renomeou o grupo para "{nome}"".
- Dado que não sou administrador, então o nome aparece sem opção de edição.
- Dado um nome vazio ou com mais de 60 caracteres, então vejo a mensagem de validação e nada muda.
- Dado o mesmo nome atual, então o botão "Salvar" fica desabilitado.
- Dado que salvo com sucesso, então vejo "Nome do grupo atualizado."; se falhar, nada muda e vejo "Não foi possível renomear o grupo. Tente de novo." (BR-GRP-018).
- Dado que deixei de ser administrador antes de salvar, então nada muda e vejo "Você não é mais administrador." (BR-GRP-017).

**FR-GRP-007 — Promover a administrador** (BR-GRP-004, BR-GRP-012; Q18 = A, Q-GRP-1 = A)
Como administrador, quero tornar outro membro administrador, para dividir a administração do grupo.
- Dado que escolho "Tornar administrador", então vejo a confirmação "Tornar {nome} administrador?" / "{nome} poderá adicionar e remover membros, renomear o grupo e tornar outros administradores. Isso não pode ser desfeito." com "Cancelar" e "Tornar administrador"; "Cancelar" não muda nada (P-GRP-D8 = A, 2026-12-26).
- Dado que sou administrador, quando abro Dados do grupo, toco num membro ativo que não é administrador, escolho "Tornar administrador" e confirmo, então ele passa a ter as permissões de administrador (§3) e todos os membros ativos veem a mensagem de sistema "{ator} tornou {nome} administrador". Exemplo: "Ana tornou Bruno administrador".
- Dado um membro que já é administrador, então a opção "Tornar administrador" não aparece para ele.
- Dado que não sou administrador, então a opção não aparece para nenhum membro.
- Dado que deixei de ser administrador antes de confirmar (por exemplo, fui removido por outro administrador), então nada muda e vejo "Você não é mais administrador." (§9, BR-GRP-017).
- Dado que a promoção dá certo, então vejo "{nome} agora é administrador."; se falhar, nada muda e vejo "Não foi possível tornar {nome} administrador. Tente de novo." (BR-GRP-018).
- Não existe "Remover como administrador" nem "Deixar de ser administrador" (fora do escopo, BR-GRP-012).
- Dado que o último administrador sai e o app promove o membro mais antigo (BR-GRP-005), então não há mensagem de sistema de promoção; só a de saída ("{nome} saiu").

**FR-GRP-005 — Bloqueio em grupo** (BR-GRP-006)
- Dado que bloqueei um usuário, quando ele está no mesmo grupo que eu, então ainda vejo as mensagens dele no grupo, sem nenhuma marca ou aviso de bloqueio nelas (P-GRP-D4 = A), e ele não pode me adicionar a novos grupos.

## 7. Regras de negócio

- **BR-GRP-001.** Um grupo tem de 3 a 20 membros, contando o criador (Q17 = A). Exemplo: criador + 19 contatos = 20, permitido; + 20 contatos = 21, rejeitado. O mínimo de 3 vale só na criação; o máximo de 20 membros ativos vale sempre (criar e adicionar). Sair e remover podem deixar o grupo com menos de 3 (BR-GRP-016).
- **BR-GRP-002.** Só podem ser adicionados contatos de quem adiciona (Q19 = A).
- **BR-GRP-003.** Um novo membro vê só as mensagens com `createdAt` ≥ seu `joinedAt` (Q20 = A). Exemplo: entrou às 10:00 → não vê a mensagem das 09:59. Garantido pela consulta e pelas regras. Quem entrou depois da criação vê "Você entrou no grupo" no topo. Depois de "Apagar conversa" (BR-MSG-005), o chat começa em max(`joinedAt`, `clearedAt` + 1) e o topo mostra "Início da conversa", como no 1:1, sem "Você entrou no grupo" (Q1 = A, 2026-12-25). Exemplo: entrei às 10:00, apaguei às 15:00 → vejo só mensagens depois das 15:00, com "Início da conversa" no topo.
- **BR-GRP-004.** Toda alteração de membros, de nome ou de administrador feita por uma pessoa gera uma mensagem de sistema com o horário do servidor. Exemplos: Ana renomeia "Projeto" para "Projeto 2027" → "Ana renomeou o grupo para "Projeto 2027""; Ana promove Bruno → "Ana tornou Bruno administrador". Exceção: a promoção automática da BR-GRP-005 não gera mensagem própria (W23). Mensagens de sistema só podem ser apagadas "para mim" (BR-MSG-007). Quando o ator ou o alvo sou eu, o texto usa "Você"/"você" (P-GRP-D3 = A, 2026-12-25). Exemplos: para Ana, que criou: "Você criou o grupo"; para Carla, adicionada por Bruno: "Bruno Lima adicionou você"; para quem saiu: "Você saiu"; para os demais: "{nome} saiu".
- **BR-GRP-005.** O grupo sempre tem pelo menos 1 administrador enquanto houver membros.
- **BR-GRP-006.** Quem me bloqueou ou quem eu bloqueei não pode me adicionar a um grupo, nem ser adicionado por mim.
- **BR-GRP-008.** Só administradores renomeiam o grupo. O nome tem de 1 a 60 caracteres, sem espaços nas pontas. Numa única operação, a renomeação grava o novo nome em `chats/{chatId}/name`, atualiza `name` no resumo de cada membro (`conversations/{uid}/{chatId}`, até 20) e grava a mensagem de sistema.
- **BR-GRP-009.** O grupo não tem foto. O avatar do grupo mostra as iniciais do nome do grupo (BR-DSG-001), com a cor derivada do `chatId` (BR-DSG-002).
- **BR-GRP-007.** Exclusão de conta: o usuário sai de todos os grupos, sem gerar mensagem de sistema, e as mensagens dele permanecem (Q8). Ele sai da lista de membros de "Dados do grupo", como quem saiu (só membros ativos aparecem, BR-GRP-011), e nas mensagens antigas e nas de sistema aparece como "Usuário excluído" (Q-DEL-1 = A, 2026-12-27). Se era o único administrador, o membro ativo mais antigo vira administrador, sem mensagem de sistema (BR-GRP-005, S-DEL-5 de account-deletion).
- **BR-GRP-010.** Os limites de 3 a 20 membros (BR-GRP-001) e a regra de sempre haver um administrador (BR-GRP-005) são aplicados pelo app, não pelas regras do banco (limitação técnica). Risco aceito: um app adulterado poderia ultrapassá-los, mas só adicionando os próprios contatos.
- **BR-GRP-012.** Só administradores promovem, e só membros ativos que ainda não são administradores (Q-GRP-1 = A). O papel de administrador não pode ser retirado nem abandonado; um administrador deixa de sê-lo só ao sair ou ser removido do grupo. Exemplo: Ana (administradora) promove Bruno → Bruno não pode ser rebaixado por Ana nem por si mesmo.
- **BR-GRP-011.** Quem saiu ou foi removido continua vendo, somente leitura: (1) as **últimas 100 mensagens** enviadas até a saída (Q-DM-5 = a, 2026-12-25; limite técnico, sem "carregar mais antigas" além delas), com um aviso no topo (texto definido pelo UI); (2) o nome do grupo, inclusive renomeações posteriores; (3) só os membros com `joinedAt` ≤ seu `leftAt` (Q-DM-8 = B, 2026-12-25, privacidade/LGPD: minimização), usados só para os nomes e fotos no histórico. Em "Dados do grupo", quem saiu vê só o avatar, o nome atual do grupo e "Você não faz mais parte deste grupo.", **sem lista de membros** (Q-DM-10 / P-GRP-D5 = A, 2026-12-26). Não vê mensagens enviadas depois da saída nem quem entrou depois dela. Exemplos: saí com 250 mensagens no grupo → vejo as 100 últimas; Pedro entrou depois que saí → não aparece para mim; abro Dados do grupo depois de sair → não vejo nenhum membro. Substitui o texto anterior ("lista de membros, inclusive mudanças de membros posteriores").
- **BR-GRP-013.** Readmissão: cada pessoa tem uma só entrada no grupo; ao ser adicionada de novo, o novo `joinedAt` substitui o anterior e o `leftAt` é retirado (Q-DM-6 = A, 2026-12-25). Ela vê só mensagens a partir da nova entrada (BR-GRP-003) e perde o histórico do período anterior. Exemplo: estava de 01/12 a 05/12, readmitida em 10/12 → vê só a partir de 10/12.
- **BR-GRP-014.** Prévia na aba Conversas quando a última mensagem do grupo é de sistema: o mesmo texto que aparece no chat (BR-GRP-004, com "Você"), sem prefixo de autor (Q-DM-7 / P-GRP-D2 = A, 2026-12-25). O app lê a mensagem pelo `lastMessageId`; enquanto carrega, a linha da prévia fica vazia com a altura reservada (a lista não pula). Exemplo: última mensagem "Ana adicionou Pedro" → prévia "Ana adicionou Pedro"; se eu saí → "Você saiu".
- **BR-GRP-016.** Um administrador pode remover um membro mesmo que o grupo fique com menos de 3 membros ativos, como ao sair (P-GRP-D9 = Q-DM-13 = A, 2026-12-26). Exemplo: grupo com Ana (administradora), Bruno e Carla → Ana remove Carla → o grupo continua com Ana e Bruno; Ana remove Bruno → o grupo continua só com Ana. O administrador não se remove: para isso, usa "Sair do grupo" (FR-GRP-003).
- **BR-GRP-017.** Toda ação de administrador (adicionar, remover, renomear, promover) exige que eu seja administrador ativo no momento em que o servidor recebe a gravação. Se deixei de ser (fui removido ou saí em outro aparelho), nada muda e vejo "Você não é mais administrador."; a tela de Dados do grupo é atualizada (confirmado em 2026-12-26, suposição do design). Exemplo: Ana abre "Renomear", Bruno a remove, Ana toca em "Salvar" → nome inalterado e "Você não é mais administrador.".
- **BR-GRP-018.** Textos de retorno das ações de administrador (confirmados em 2026-12-26, suposição do design): sucesso: "Membro adicionado." / "{n} membros adicionados." (n ≥ 2), "Membro removido.", "Nome do grupo atualizado.", "{nome} agora é administrador."; falha (sem conexão ou recusa sem perda de papel): "Não foi possível adicionar os membros. Tente de novo.", "Não foi possível remover o membro. Tente de novo.", "Não foi possível renomear o grupo. Tente de novo.", "Não foi possível tornar {nome} administrador. Tente de novo."; aviso em "Adicionar membros": "Os novos membros verão só as mensagens a partir da entrada." (BR-GRP-003); lista vazia: "Nenhum contato para adicionar". Exemplo: Ana adiciona Pedro e Rita → "2 membros adicionados.".
- **BR-GRP-015.** Autor sem entrada legível: quando não consigo ler a entrada de membro do autor de uma mensagem do meu histórico (por exemplo, ele foi readmitido depois da minha saída, BR-GRP-011 e BR-GRP-013), o autor aparece com os meus dados de contato se ele é meu contato (BR-PRF-006); senão, como "Membro do grupo" (Q-GRP-3 = A, 2026-12-25). O texto de reserva é sempre "Membro do grupo". Exemplo: saí; Bruno saiu e foi readmitido depois → se Bruno é meu contato, vejo "Bruno Lima" e a foto dele; senão, "Membro do grupo" com avatar de iniciais.

## 8. Dados (impacto alto)

| Caminho | Proposta |
|---|---|
| `chats/{chatId}` (novo, só grupos) | `createdAt`, `createdBy`, `name` (1–60). Sem foto (BR-GRP-009). O tipo da conversa é derivado do `chatId` (com `_` = 1:1; sem `_` = grupo). |
| `chatMembers/{chatId}/{uid}` (novo) | `role` (`admin`/`member`), `joinedAt`, `leftAt` (opcional), `name` (cópia do nome do membro, BR-PRF-006). |
| `messages/{chatId}/{id}` | Novo campo `type` (`text`/`image`/`system`). Em grupos, a permissão depende de `chatMembers`; em conversas 1:1, de o usuário ser um dos dois uids do `chatId`. |
| `conversations/{uid}/{chatId}` | A chave passa a ser o `chatId`, em vez do uid do outro participante. |

Essa estrutura é adotada no início da fase 1 (Q11 = A), **só para grupos**. As conversas 1:1 não ganham nós em `chats`/`chatMembers`: a participação está implícita no `chatId` (os dois uids em ordem, separados por `_`, igual a hoje), e as mensagens existentes não mudam de lugar. `conversations` passa a usar o `chatId` como chave. Os ids de grupo nunca contêm `_`. **Não há migração** (BA-13 = A, ajustada em 2026-12-10 pela decisão D-WIPE): o app ainda não foi lançado e não há conversas importantes, então os dados de chat do projeto Firebase real são apagados na publicação do STEP-GRP-02 e o app recomeça do zero. O app não trata nem apaga resumos no formato antigo (`conversations/{uid}/{outroUid}`). São apagados **`conversations` e `messages`** (alcance confirmado pelo usuário em 2026-12-11). Detalhes técnicos: [`../../data-model/README.md`](../../data-model/README.md).

## 9. Erros e casos-limite

| Caso | Comportamento |
|---|---|
| Dois administradores removem um ao outro ao mesmo tempo | Vale só a primeira remoção. A segunda é rejeitada e quem tentou vê "Você não é mais administrador." |
| Qualquer ação de administrador (adicionar, remover, renomear, promover) depois de perder o papel | Nada muda; "Você não é mais administrador." (BR-GRP-017). |
| Remover quem acabou de sair ou foi removido por outro administrador no mesmo instante | Sem efeito, sem erro; a lista de membros é atualizada (S-GRP-8, Q-DM-12 = A). |
| Remover com 3 membros ativos (ou menos) | Permitido; o grupo continua com os que ficam (BR-GRP-016). |
| Ação de administrador sem conexão ou recusada por outro motivo | Nada muda; texto de falha da BR-GRP-018. |
| "Tornar administrador" → "Cancelar" na confirmação | Nada muda (P-GRP-D8 = A). |
| Membro removido com o chat aberto | O campo de envio some e aparece "Você não faz mais parte deste grupo.". O texto que estava digitado é descartado, sem aviso (Q-GRP-4 = A, 2026-12-25). |
| Adicionar quem já é membro | Sem efeito, sem erro. |
| Quem saiu abre o chat do grupo com mais de 100 mensagens antes da saída | Vê só as 100 últimas, com o aviso no topo (BR-GRP-011); não há "carregar mais antigas". |
| Quem saiu abre Dados do grupo | Vê só o avatar, o nome atual do grupo e "Você não faz mais parte deste grupo.", sem lista de membros (BR-GRP-011, Q-DM-10 = A). |
| "Criar" sem conexão | Nada é criado; "Sem conexão com a internet."; seleção e nome continuam na tela (Q-GRP-5 = A). |
| "Novo grupo" com menos de 2 contatos | Estado "Contatos insuficientes" com "Adicionar contato" (P-GRP-D7 = A). |
| Prévia de mensagem de sistema ainda carregando na aba Conversas | Linha da prévia vazia, com a altura reservada, até o texto chegar (BR-GRP-014). |
| Membro readmitido | Vê só a partir da nova entrada; o histórico anterior some (BR-GRP-013). |
| Promover quem saiu, foi removido ou já foi promovido por outro administrador no mesmo instante | Sem efeito, sem erro; a lista de membros é atualizada (S-GRP-1, confirmada em 2026-12-21). |

## 10. Integrações

Apenas o Realtime Database (Q2 = B, custo zero):
- **Foto do grupo:** não existe; o avatar usa as iniciais do nome (BR-GRP-009).
- **Resumo da conversa e contador de não lidas:** são gravados pelo app de quem envia para cada membro, numa única operação. Por isso o limite é de 20 membros (Q17 = A).
- **Mensagens de sistema:** gravadas pelo app de quem fez a ação, de forma estruturada (`event`, `actorUid`, `targetUid`), e validadas pelas regras.
- **Avisos:** conforme [`push-notifications`](../push-notifications/README.md).

## 11. Requisitos não funcionais

- Testes de regras: quem não é membro não lê nem escreve; quem não é administrador não altera os membros; quem foi removido não envia.

## 12. Suposições

- S-GRP-1 (**confirmada em 2026-12-21**, Q-GRP-2 = A): promover um membro que saiu, foi removido ou já foi promovido por outro administrador no mesmo instante não tem efeito nem mostra erro; a lista de membros é atualizada. Mesmo padrão de "adicionar quem já é membro" (§9).
- Decisões de 2026-12-25 (STEP-GRP-03, "todas recomendadas"): Q1 = A, Q-DM-5 = a, Q-DM-6 = A, Q-DM-7 / P-GRP-D2 = A, Q-DM-8 = B, P-GRP-D3 = A, P-GRP-D4 = A; registradas como regras (BR-GRP-003, 004, 011, 013, 014; FR-GRP-002, 003, 005) e na §14. Perguntas de origem: [data-model §12](../../data-model/README.md) e [design-refresh §10](../../design/design-refresh/README.md).
- S-GRP-2 a S-GRP-4 (**aceitas em 2026-12-27**, STEP-GRP-03, com a aprovação do teste do dono): S-GRP-2: grupo cujo resumo não tem nome aparece como "Grupo"; S-GRP-3: membro sem entrada em `chatMembers` é tratado como quem saiu; S-GRP-4: ordem de escolha do nome do autor no aviso dentro do app, com "Membro do grupo" no fim (descrição do desenvolvimento registrada em 2026-12-25, §14).
- S-GRP-5 (**aceita em 2026-12-26**, STEP-GRP-04, com a aprovação do teste do dono): se a criação do grupo não recebe resposta do servidor a tempo depois do toque em "Criar" (conexão caiu após a conferência), a gravação continua na fila do aparelho com um único id de grupo (não cria um segundo grupo ao tentar de novo). Exceção à Q-GRP-5 = A, que vale para quem já está sem conexão no toque.
- S-GRP-6 (**aceita em 2026-12-26**, STEP-GRP-04): ao editar o nome no perfil, se a leitura dos meus grupos falhar, o nome é salvo (W2) sem as cópias em `chatMembers` (BR-PRF-006); as cópias ficam com o nome anterior até a próxima edição.
- S-GRP-7 (**aceita em 2026-12-26**, STEP-GRP-04): enquanto carrega, Dados do grupo mostra um esqueleto com 7 linhas.
- S-GRP-8 (**confirmada em 2026-12-26**, Q-DM-12 = A; também suposição do design): remover um membro que acabou de sair ou foi removido por outro administrador no mesmo instante não tem efeito nem mostra erro; a lista de membros é atualizada (mesmo padrão da S-GRP-1).
- Decisões de 2026-12-26 (onda 16, "aceito recomendadas"): P-GRP-D8 = A, P-GRP-D9 = Q-DM-13 = A, Q-DM-12 = A; suposições do design confirmadas como BR-GRP-017 e BR-GRP-018. Perguntas de origem: [design-refresh §10](../../design/design-refresh/README.md) (itens 44 e 45) e [data-model §12](../../data-model/README.md).

## 13. Ordem de implementação

> Agentes: **BA** = `business-analyst-senior` · **DADOS** = `data-architect-nosql-senior` · **UI** = `ui-designer-senior` · **MOB** = `dev-mobile-senior`.
> **RG** = fluxos essenciais que todo passo precisa manter funcionando, no Android e no iOS: entrar → abas (Conversas, Contatos, Pedidos, Conta) → abrir um chat → enviar mensagem → sair (aba Conta). **DM-n** = passo n da ordem do modelo de dados ([`data-model` §11](../../data-model/README.md)). Ordem entre funcionalidades: [índice §4.1](../README.md#41-ordem-de-implementação-da-fase-1).
> Regras do banco e app do mesmo passo são publicados juntos (data-model §9). Rollback padrão: reverter o commit do passo e, se o passo mudou `database.rules.json`, publicar a versão anterior das regras.

Esta funcionalidade é entregue em duas fases: a estrutura de dados na fase 1 (STEP-GRP-01 e 02, Q11 = A) e o recurso visível na fase 3 (STEP-GRP-03 a 05, definidos em 2026-12-18). Ordem da fase 3 entre funcionalidades: [índice §4.3](../README.md#43-ordem-de-implementação-da-fase-3).

| ID | Fase | Título | Escopo | Depende de | Agentes | Status |
|---|---|---|---|---|---|---|
| STEP-GRP-01 | **1** | Fundação: premissas das regras no emulador e chaves de conversa | §8 (`chatId` com `_` = 1:1); DM-0, DM-1 | — | DADOS, MOB | **Concluído** (PR #24, 7a0d8d7) |
| STEP-GRP-02 | **1** | Resumos de conversa chaveados por `chatId` | §8 (`conversations/{uid}/{chatId}`), BA-12, BA-13; entrega também FR-SEC-001, BR-SEC-001, BR-SEC-003 (resumos) e os dados de FR-UNR-001/004; DM-4 | STEP-GRP-01, STEP-SEC-03 | DADOS, MOB | **Concluído** (PR #27, 8ddefe5) |
| STEP-GRP-03 | **3** | Regras de grupo, ver e conversar em grupo (criação ainda oculta) | FR-GRP-004, FR-GRP-005 (ver mensagens de bloqueado), BR-GRP-003, BR-GRP-004 (textos), BR-GRP-009, BR-GRP-011, BR-GRP-014; BR-PRF-006 (exibição); W13 em grupo (attachments); FR-PSH-001 em grupo; DM-9 | fase 2; STEP-ATT-02 | DADOS, UI, MOB | **Concluído** em 2026-12-27 (PR #69: 48d66c1 docs, fbba23c feat, merge 06afb47, mergeado em 2026-12-25; teste manual do dono aprovado em 2026-12-27) |
| STEP-GRP-04 | **3** | Criar grupo, Dados do grupo (ver) e sair | FR-GRP-001, FR-GRP-003, BR-GRP-001, BR-GRP-002, BR-GRP-005, BR-GRP-006 (criar), BR-GRP-010; BR-PRF-006 (cópia do nome) | STEP-GRP-03 | UI, MOB | **Concluído** em 2026-12-26 (PR #70: 3e337b9 docs, b421ac1 feat, merge 7c91ac9; teste manual do dono aprovado; regras publicadas em `teams-fc3ac`); correção "abrir o chat depois de criar o grupo / voltar travava" no PR #71 (9f3fa8c) |
| STEP-GRP-05 | **3** | Administrar: adicionar, remover, renomear, promover | FR-GRP-002, FR-GRP-006, FR-GRP-007, BR-GRP-001 (máximo ao adicionar), BR-GRP-003, BR-GRP-004, BR-GRP-006 (adicionar), BR-GRP-008, BR-GRP-012, BR-GRP-013, BR-GRP-016 a 018, S-GRP-1, S-GRP-8 | STEP-GRP-04 | DADOS (só testes), UI, MOB | **Concluído** em 2026-12-27 (onda 16, PR #71: 2cbd8ef docs, 49f1b68 feat, merge e662f94; teste manual do dono aprovado; sem mudança de regras) |

### STEP-GRP-01 — Fundação: premissas das regras e chaves de conversa (fase 1)

- **Escopo:**
  - DM-0: confirmar no emulador as premissas V1, V2, V3, V4 e V6 ([`rules-tests.md`](../../data-model/rules-tests.md) §0). Se alguma falhar, DADOS aplica a alternativa do data-model §10 antes do próximo passo e atualiza o data-model.
  - DM-1: em `src/lib/keys.ts`, `isDirectChatId(id)` (contém `_`) e `peerUid(chatId, uid)`, com testes unitários; macro `«ALIVE»` preparada nas regras de escrita (sem efeito enquanto não existir `deletedUsers`).
  - Nenhuma mudança visível para o usuário.
- **Depende de:** nada. É o primeiro passo de dados da fase 1.
- **Agentes:** DADOS (premissas, macro, testes de regras), MOB (funções de chave e testes unitários).
- **O que deve continuar funcionando:** RG; `chatIdFor()` gera o mesmo id de hoje para conversas 1:1 (as mensagens existentes continuam no mesmo lugar); `npm run test:rules` continua passando.
- **Pronto quando:** as premissas estão registradas como confirmadas (ou substituídas) no data-model; testes unitários de `isDirectChatId`/`peerUid` passam, incluindo ids sem `_`.
- **Riscos e rollback:** uma premissa falhar muda o desenho dos passos seguintes; nesse caso, parar e voltar ao DADOS (e à BA, se houver efeito de negócio). Rollback: reverter o commit.

### STEP-GRP-02 — Resumos de conversa chaveados por `chatId` (fase 1)

- **Escopo:**
  - `conversations/{uid}/{chatId}` passa a usar o `chatId` como chave (§8), com a regra completa do resumo (DM-4; o ramo de grupo fica inativo até existir `chatMembers`).
  - O resumo novo leva `lastMessageId` e `updatedAt` do servidor, gravados na mesma operação da mensagem (FR-SEC-001, BR-SEC-001, BR-SEC-003); `name`/`email` validados contra `users/{outro}`.
  - A mesma operação de envio grava `lastSenderUid` e soma +1 em `unreadCount` do outro (dados de FR-UNR-001/004); abrir o chat zera o próprio `unreadCount` (W17 sem `chatReads`, DM-4). A exibição fica nos passos de UNR.
  - Sem migração e sem limpeza tardia (BA-13 = A, ajustada pela D-WIPE): na publicação, `conversations` e `messages` do projeto Firebase real são apagados e o app recomeça do zero. O app não lê, não exibe e não apaga resumos no formato antigo `conversations/{uid}/{outroUid}`.
  - **Alcance da limpeza (confirmado pelo usuário em 2026-12-11):** apagar `conversations` e `messages`. Usuários, `userEmails`, contatos e pedidos não são tocados.
  - Zod do resumo novo; ordenação por `updatedAt`.
- **Depende de:** STEP-GRP-01; STEP-SEC-03 (o resumo aponta para uma mensagem criada com as regras novas de `messages`).
- **Agentes:** DADOS (regra de `conversations`, write sets W11/W17/W7, testes de abuso de [`rules-tests.md`](../../data-model/rules-tests.md)), MOB (serviço de chat, schema). Usuário/responsável pela publicação: apagar `conversations` e `messages` no projeto real (D-WIPE).
- **O que deve continuar funcionando:** RG; abrir uma conversa pela aba Contatos (vazia logo após a publicação, porque `messages` é apagado); enviar mensagem atualiza a aba Conversas dos dois participantes; estados de lista do STEP-DSG-05.
- **Comportamento aceito (D-WIPE):** logo após a publicação, a aba Conversas começa vazia para todos; cada conversa aparece a partir da primeira mensagem enviada depois da publicação. O histórico anterior deixa de existir (`messages` também é apagado). Usuários, contatos e pedidos não são afetados pela limpeza. Não é regressão.
- **Pronto quando:** testes de regra cobrem gravar só o resumo (rejeitado), texto diferente da mensagem (rejeitado), data falsa (rejeitada), somar mais de 1 em `unreadCount` (rejeitado), outro usuário zerar meu contador (rejeitado); teste manual de envio entre duas contas nos dois sistemas.
- **Riscos e rollback:** é a mudança de maior impacto da fase 1 (chave de todas as conversas). Rollback: reverter o commit e as regras. Atenção: os dados de chat apagados na publicação (D-WIPE) não são recuperados pelo rollback; isso é aceito porque não há conversas importantes. Depois do rollback, o app antigo também começa com a aba Conversas vazia. Por isso, validar todo o passo no emulador antes de publicar e só então apagar `conversations` e `messages`.

### Fase 3 — visão geral (definida em 2026-12-18)

- **Mudança de dados (DADOS):** todo o DM-9 entra no STEP-GRP-03: `chats`, `chatMembers` (com `name`, BR-PRF-006), `newGroupId()` e os ramos de grupo em `messages` (inclusive `type: 'system'`), `conversations` e `attachments`, aceitando W12, W13 (grupo) e W20 a W25 ([write-sets](../../data-model/write-sets.md), [rules-design](../../data-model/rules-design.md) §6–§8). As regras só acrescentam ramos (ids sem `_` hoje são negados), então são compatíveis com a versão atual do app. Os STEP-GRP-04 e 05 são só app.
- **Design (UI):** existe em [screens.md §18](../../design/design-refresh/screens.md) (Novo grupo, chat do grupo, Dados do grupo). Faltam e são desenhados pelo UI no passo: aviso "Você não faz mais parte deste grupo." (§9), "Renomear" em Dados do grupo (FR-GRP-006), o item "Tornar administrador" com a mensagem de sistema de promoção (FR-GRP-007) e o ponto de entrada "Novo grupo" na aba Conversas (hoje não há botão de nova conversa).
- **Fora destes passos:** exclusão de conta em grupos (BR-GRP-007, fase 4: exibição no STEP-DEL-01, saída no STEP-DEL-02 de [account-deletion](../account-deletion/README.md#13-ordem-de-implementação)). Editar e apagar para todos em grupo, "digitando" e "lida" em grupo ficam nos passos de MSG e PRS, que vêm depois do STEP-GRP-03 e já cobrem 1:1 e grupo (índice §4.3).

### STEP-GRP-03 — Regras de grupo, ver e conversar em grupo (fase 3)

- **Escopo:**
  - **Dados (DM-9):** conforme a visão geral acima. Decisão técnica já dada pelo negócio (FR-GRP-005): o envio em grupo **não** falha por bloqueio entre dois membros, então `«NO_BLOCK_OWNER»` fica só no ramo 1:1 (rules-design §8). Leitura de mensagens e anexos de grupo só a partir do `joinedAt` (BR-GRP-003) e até o `leftAt` (BR-GRP-011), com `«START»` = max(`joinedAt`, `clearedAt` + 1). Zod de grupo, membro e mensagem de sistema. Testes de regras de GRP §11 e do anexo "membro lê anexo de antes da entrada" (negado), pendente do STEP-ATT-01.
  - **App, ver:** a aba Conversas reconhece conversas de grupo (id sem `_`): avatar com as iniciais do grupo e cor do `chatId` (BR-GRP-009), nome do grupo, prévia "{autor}: {texto}", "Você: …" ou "Foto"/legenda (FR-ATT-003), contador de não lidas, busca pelo nome do grupo. Chat do grupo: cabeçalho com "{n} membros", nome e avatar do autor em cada mensagem de outro membro (FR-GRP-004; foto só de quem é contato, nome copiado em `chatMembers` para os demais, BR-PRF-006), mensagens de sistema com os textos da BR-GRP-004 montados no app (BA-5), "Você entrou no grupo" no topo para quem entrou depois (BR-GRP-003), carregar mais antigas até o `joinedAt`, mensagens de bloqueado visíveis (FR-GRP-005).
  - **App, conversar:** envio de texto (W12) e de imagem (W13 em grupo, até 20 membros), com status, "falhou", "Tentar de novo", fila sem conexão e texto devolvido ao sair da conta, iguais ao 1:1 (FR-GRP-004). Quem saiu ou foi removido vê o histórico somente leitura com "Você não faz mais parte deste grupo." no lugar do composer (§9, BR-GRP-011).
  - **Avisos no app (o STEP-PSH-01 vem antes, Q-F3-1 = A):** mensagem de grupo mostra "{grupo} · {autor}: {texto}" ou "Foto"/legenda (FR-PSH-001); mensagens de sistema só quando são sobre mim: "{grupo}: {ator} adicionou você." e "{grupo}: {ator} criou o grupo."; as demais não geram aviso (BR-PSH-005, Q-PSH-1 = A).
  - **Menu da mensagem de sistema (o STEP-MSG-01 vem antes):** segurar uma mensagem de sistema mostra só "Apagar para mim" (BR-MSG-007, Q-MSG-1 = A).
  - **Já entregue em MSG, vale também em grupo (STEP-MSG-01, 04 e 05 vieram antes, Q-F3-1 = A; "vale igual em grupo" nos passos de MSG):** "Apagar para mim" (W16, BR-MSG-009), arquivar/desarquivar (W18, BR-MSG-004, D-MSG-1) e apagar conversa (W19, BR-MSG-005, BR-SRC-007) nas conversas de grupo. A consulta de mensagens do grupo, inclusive "carregar mais antigas", começa em max(`joinedAt`, `clearedAt` + 1) (BR-GRP-003, BR-MSG-005; write-sets W19, "Grupos"). Quem saiu do grupo e apaga a conversa não a vê voltar sem mensagens novas (FR-GRP-003, STEP-MSG-05).
  - **Ainda oculto:** criar grupo (STEP-GRP-04). Sem botão "Novo grupo".
- **Depende de:** fase 2 concluída; STEP-ATT-02 (W13 é estendido a grupos).
- **Agentes:** DADOS (regras DM-9, testes, Zod), UI (revisa chat do grupo, `SenderLabel`, `SystemMessage`, aviso de quem saiu), MOB.
- **O que deve continuar funcionando:** RG; conversas 1:1 inteiras: envio de texto e imagem, status e fila (DLV, ATT), carregar mais antigas (HIS), busca na lista e nas mensagens carregadas (SRC), não lidas e badges (UNR), somente leitura e bloqueio (CON), nomes e fotos (PRF), ver e salvar imagem (ATT); avisos no app, se já existirem (PSH); menu da mensagem com Copiar/Apagar para mim (MSG-01), arquivar (MSG-04) e apagar conversa (MSG-05) no 1:1.
- **Como verificar:** typecheck, lint, testes unitários (textos das mensagens de sistema, prévia de grupo, rótulos acessíveis); testes de regras no emulador: não membro não lê nem grava, membro novo não lê mensagem nem anexo de antes da entrada, quem saiu não envia e não lê mensagens posteriores, resumo de outro membro só com prévia verdadeira, envio entre membros que se bloquearam continua aceito; envio 1:1 de texto e imagem sem mudança. Teste manual no Android e no iOS com um grupo criado no **emulador** por script de teste (W20; nunca no projeto real): lista, chat, envio de texto e imagem, sem conexão, autor e avatar, mensagens de sistema, membro que saiu.
- **Riscos e rollback:** maior mudança de regras da fase 3; um erro no ramo de grupo de `conversations` pode negar o envio 1:1 → coberto pelos testes 1:1 existentes. Gravação de até ~120 caminhos por mensagem (W12). Rollback padrão (regras e app juntos); como nenhum grupo existe no projeto real antes do STEP-GRP-04, não há dado a limpar.

### STEP-GRP-04 — Criar grupo, Dados do grupo (ver) e sair (fase 3)

- **Escopo:**
  - "Novo grupo" na aba Conversas: com menos de 2 contatos, estado "Contatos insuficientes" com "Adicionar contato" (P-GRP-D7 = A); passo 1 escolhe de 2 a 19 contatos (sem bloqueados nos dois sentidos, BR-GRP-006; só contatos, BR-GRP-002), passo 2 dá o nome (1 a 60 caracteres, sem espaços nas pontas); "Criar" grava W20 e abre o chat com "{criador} criou o grupo" (para o criador, "Você criou o grupo", BR-GRP-004) (FR-GRP-001, BR-GRP-001, screens.md §18). O id do grupo vem de `newGroupId()` (W20; 20 caracteres, `push().key` com `_` → `-`, regra G2), que o STEP-GRP-03 não manteve no app e volta neste passo, com teste unitário.
  - Dados do grupo (tocar no cabeçalho ou "Mais opções" → "Dados do grupo"): avatar, nome, "{n} membros", lista de membros com "Administrador", "Ver perfil" só para contatos. Sem ações de administração (STEP-GRP-05). Para quem saiu: só avatar, nome atual do grupo e "Você não faz mais parte deste grupo.", sem lista de membros (BR-GRP-011, Q-DM-10 / P-GRP-D5 = A).
  - Sair do grupo (FR-GRP-003, BR-GRP-005, BR-GRP-010): confirmação "Sair do grupo {nome}?" que explica a consequência (quem vira administrador, ou que o grupo será encerrado) (P-GRP-D6 = A); W23 promove o membro ativo mais antigo quando sai o último administrador; o último membro a sair encerra o grupo; depois, histórico somente leitura.
  - Cópia do nome (BR-PRF-006): ao editar o nome em Editar perfil, o W2 também atualiza `chatMembers/{g}/{eu}/name` de cada grupo em que estou ativo, na mesma operação.
- **Depende de:** STEP-GRP-03.
- **Agentes:** UI (Novo grupo, Dados do grupo, entrada na aba Conversas), MOB. Sem mudança de regras (aceitas no STEP-GRP-03); se o DADOS precisar ajustar algo, o passo passa a publicar regras e app juntos.
- **O que deve continuar funcionando:** tudo do STEP-GRP-03; Editar perfil (nome e foto), Perfil do contato, menu "Mais opções" do chat 1:1.
- **Como verificar:** testes unitários (seleção de 2 a 19, limite com o Snackbar "Um grupo pode ter no máximo 20 membros.", validação do nome, escolha do novo administrador por menor `joinedAt`, mapa do W2 com grupos); teste manual com 3 contas no Android e no iOS: criar, conversar, sair como membro, sair como último administrador (o mais antigo vira administrador), último membro sai, editar o nome e conferir a cópia no grupo.
- **Riscos e rollback:** W2 maior para quem está em muitos grupos (até um caminho por grupo); rollback = reverter o commit (os grupos criados continuam legíveis pelo app do STEP-GRP-03).

### STEP-GRP-05 — Administrar: adicionar, remover, renomear, promover (fase 3)

- **Escopo:** em Dados do grupo, só para administradores: "Adicionar membros" (reusa o passo 1 do Novo grupo, sem quem já é membro; W21; o novo membro só vê mensagens a partir da entrada, BR-GRP-003; readmissão de quem saiu), "Remover do grupo" com confirmação (W22), renomear (W24, FR-GRP-006, BR-GRP-008: "Salvar" desabilitado com o mesmo nome), "Tornar administrador" só para membros ativos que não são administradores (W25, FR-GRP-007, BR-GRP-012; mensagem "{ator} tornou {nome} administrador"; sem rebaixar). Cada ação gera a mensagem de sistema (BR-GRP-004). Casos do §9: remoção simultânea entre administradores ("Você não é mais administrador."), adicionar quem já é membro (sem efeito), membro removido com o chat aberto. BR-GRP-006: quem bloqueou ou foi bloqueado não aparece para ser adicionado.
  - **Decisões de 2026-12-26 (onda 16):** confirmação antes de "Tornar administrador" (P-GRP-D8 = A, FR-GRP-007); remover permitido abaixo de 3 membros (BR-GRP-016); remover quem acabou de sair: sem efeito (S-GRP-8); "Você não é mais administrador." em todas as ações de administrador (BR-GRP-017); textos de retorno (BR-GRP-018); máximo de 20 membros ativos ao adicionar (BR-GRP-001, só no app, BR-GRP-010).
- **Dados:** sem mudança de regras nem de índices ([rules-design §24](../../data-model/rules-design.md)); só o arquivo de testes `rules-tests/groups-admin.rules.test.mts`. Se algum teste falhar, o passo volta ao DADOS e passa a ter mudança de regra.
- **Depende de:** STEP-GRP-04 (concluído). **Ordem da onda 16 (DADOS, rules-design §21):** STEP-GRP-05 e STEP-MSG-03 primeiro; como o STEP-MSG-03 reestrutura a validação de `messages` (onde ficam as mensagens de sistema), os testes de regras do STEP-GRP-05 precisam passar também depois do merge do STEP-MSG-03.
- **Agentes:** DADOS (só testes de regras), UI (ações e confirmações em Dados do grupo, renomear; já desenhados em design-refresh), MOB. Sem mudança de regras (aceitas no STEP-GRP-03).
- **O que deve continuar funcionando:** tudo dos STEP-GRP-03 e 04.
- **Como verificar:** testes unitários (permissões por papel, textos de sistema, validação do nome); teste manual com 3 a 4 contas: adicionar (o novo membro não vê o histórico anterior), remover (o removido fica somente leitura na hora), renomear (nome novo na lista e no cabeçalho de todos), promover (mensagem de sistema para todos; sem opção para quem já é administrador nem para não administradores), dois administradores removendo um ao outro, tentar adicionar um bloqueado.
- **Como verificar (complemento de 2026-12-26):** confirmação de promover com "Cancelar" sem efeito; remover num grupo de 3 (fica com 2); remover quem acabou de sair (sem erro); renomear, adicionar e promover depois de ser removido em outro aparelho ("Você não é mais administrador."); textos de sucesso e falha da BR-GRP-018 (inclusive "{n} membros adicionados."); "Nenhum contato para adicionar"; limite de 20 ao adicionar.
- **Riscos e rollback:** corrida entre administradores; rollback = reverter o commit (só app).

## 14. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-10 | Proposta #16 aprovada. |
| 2026-12-10 | Q2 = B: grupos continuam viáveis só com app + regras. Sem servidor, quem envia grava o resumo de cada membro, o que pede um limite menor de membros. A funcionalidade foi para a fase 3. |
| 2026-12-10 | Respostas finais ("confirmo tudo"): Q11 = A (estrutura no início da fase 1), Q17 = A (20 membros), Q18 = A (criador administrador), Q19 = A (só contatos), Q20 = A (só mensagens a partir da entrada). Documento pronto. |
| 2026-12-10 | Questões do design (rodada 1): renomear só por administradores, com mensagem de sistema (FR-GRP-006, BR-GRP-008); grupos sem foto, avatar com iniciais (BR-GRP-009). A foto de grupo tinha sido incluída pela analista, não pelo usuário, e foi retirada para alinhar ao design entregue. |
| 2026-12-10 | Revisão do modelo de dados: BA-1 = A (`chatMembers.name`), BA-2 = A (limites só no app, BR-GRP-010), BA-3 = A (§9 corrigido; promoção do mais antigo pelo app), BA-12 confirmado (`chats`/`chatMembers` só para grupos), BA-13 = A (sem migração), BA-15 confirmado (BR-GRP-011), BA-16 confirmado (BR-GRP-007). |
| 2026-12-10 | Adicionada a §13 "Ordem de implementação" (fase 1), alinhada ao data-model §11 e ao design. Só os passos da fase 1 (STEP-GRP-01 e 02) foram definidos; os da fase 3 serão definidos no planejamento da fase 3. As seções seguintes foram renumeradas (14 e 15). Nenhuma regra de negócio foi alterada. |
| 2026-12-10 | **D-WIPE** (decisão do usuário): o app não foi lançado e não há conversas importantes, então os dados de chat do projeto Firebase real são apagados na publicação do STEP-GRP-02 e o app recomeça do zero. Substitui a abordagem da BA-13 (resumos antigos ignorados e apagados pelo app do dono; conversas antigas fora da aba Conversas até a próxima mensagem): não há limpeza tardia nem tratamento de resumos no formato antigo. Alcance da limpeza (só `conversations` ou também `messages`) pendente de confirmação com o usuário na publicação. Atualizados §8 e STEP-GRP-02 (escopo, agentes, regressão, comportamento aceito, riscos e rollback). Nenhuma outra regra de negócio alterada. |
| 2026-12-11 | **D-WIPE, alcance confirmado** (decisão do usuário: "o app não foi lançado, o Firebase pode começar do zero"): no projeto real são apagados `conversations` e `messages`. Atualizados §8 e STEP-GRP-02 (escopo, agentes, regressão, comportamento aceito, riscos); pendência de alcance removida da seção de perguntas em aberto. Nenhuma regra de negócio alterada. |
| 2026-12-12 | Status dos passos atualizado a partir do histórico do git: STEP-GRP-01 concluído (PR #24, 7a0d8d7, 2026-12-10) e STEP-GRP-02 concluído (PR #27, 8ddefe5, 2026-12-11). Só documentação. |
| 2026-12-18 | Planejamento da fase 3 (pedido do usuário: analisar a ordem, sem implementar): definidos STEP-GRP-03 a 05 (§13), com todo o DM-9 no STEP-GRP-03. Encontrada a lacuna da promoção a administrador (permitida pela Q18 = A e desenhada, mas sem FR): aberta a Q-GRP-1. Nenhuma regra de negócio alterada. |
| 2026-12-21 | Resposta do usuário: "todas as recomendadas". **Q-GRP-1 = A:** criada a FR-GRP-007 e a BR-GRP-012 (promover sem rebaixar; mensagem "{ator} tornou {nome} administrador"); BR-GRP-004 inclui a promoção e a exceção da promoção automática; fluxo no §5. **Q-PSH-1 = A** e **Q-MSG-1 = A** refletidas no STEP-GRP-03 (aviso só quando me adicionam ou me incluem na criação; mensagem de sistema só com "Apagar para mim"). **Q-F3-1 = A:** STEP-PSH-01 e STEP-MSG-01 vêm antes do STEP-GRP-03. STEP-GRP-05 desbloqueado. Nova suposição S-GRP-1 (caso-limite da promoção simultânea), aberta a Q-GRP-2. |
| 2026-12-21 | Resposta do usuário: "aceito todas as recomendações". **Q-GRP-2 = A:** S-GRP-1 confirmada (promoção simultânea sem efeito e sem erro). Sem perguntas em aberto. |
| 2026-12-25 | **Início do STEP-GRP-03.** STEP-MSG-05 concluído (PR #66, merge c4f841d). O usuário autorizou começar o STEP-GRP-03 antes do STEP-MSG-02 e 03 (Q-F3-1 = A): Em andamento (2026-12-25). Dependências conferidas: fase 2, STEP-ATT-02 (PR #60), STEP-PSH-01 (PR #62) e STEP-MSG-01 (PR #64) concluídos. Escopo do passo detalhado, sem regra nova: as funções de MSG já entregues (apagar para mim, arquivar, apagar conversa) valem em grupo e a consulta do grupo usa max(`joinedAt`, `clearedAt` + 1). Nenhuma regra de negócio alterada. |
| 2026-12-25 | **Respostas do STEP-GRP-03** (perguntas da BA, do DADOS em data-model §12 e do UI em design-refresh §10). Resposta do usuário: "todas recomendadas". **Q1 = A:** depois de "Apagar conversa", o topo do grupo mostra "Início da conversa" (BR-GRP-003). **Q-DM-5 = a:** quem saiu vê só as últimas 100 mensagens antes da saída (BR-GRP-011, FR-GRP-002/003). **Q-DM-6 = A:** readmissão substitui o `joinedAt` e perde o histórico anterior (nova BR-GRP-013, FR-GRP-002). **Q-DM-7 / P-GRP-D2 = A:** prévia de mensagem de sistema = o texto do chat, lida pelo `lastMessageId`, linha vazia com altura reservada enquanto carrega (nova BR-GRP-014). **Q-DM-8 = B:** quem saiu vê só os membros com `joinedAt` ≤ seu `leftAt` (BR-GRP-011 reescrita; perde as mudanças de membros posteriores). **P-GRP-D3 = A:** mensagens de sistema com "Você" (BR-GRP-004). **P-GRP-D4 = A:** sem marca nas mensagens de membro bloqueado (FR-GRP-005). §9 e §12 atualizadas. |
| 2026-12-25 | **Q-GRP-3 = A.** Resposta do usuário: "Pode fazer a recomendada". Criada a BR-GRP-015: autor cuja entrada não consigo ler aparece com os meus dados de contato, se for contato (BR-PRF-006); senão "Membro do grupo" (texto de reserva único). Sem perguntas em aberto. |
| 2026-12-25 | **Q-GRP-4 = A; STEP-GRP-03 implementado.** Resposta do usuário: "Ajuste + Q-GRP-4=A, depois PR". Ao ser removido com o chat aberto, o texto digitado no composer é descartado, sem aviso (§9). Situação: Implementado; regras publicadas no projeto real em 2026-12-25; teste manual do dono pendente; PR em preparação. As suposições do desenvolvimento (S-GRP-2 a S-GRP-4: nome "Grupo" quando o resumo não tem nome; sem entrada de membro tratado como "saiu"; ordem do nome no aviso dentro do app, com "Membro do grupo" no fim) só serão registradas como aceitas depois do teste manual do dono. Nenhuma regra de negócio alterada. |
| 2026-12-26 | **STEP-GRP-03 mergeado; início do STEP-GRP-04.** PR #69 mergeado no `master` em 2026-12-25 (48d66c1 docs, fbba23c feat, merge 06afb47). Teste manual do dono ainda não informado: status "Mergeado; teste manual do dono pendente" (não Concluído); S-GRP-2 a S-GRP-4 continuam sem aceite. O usuário autorizou a onda 15 em paralelo: STEP-GRP-04 Em andamento (2026-12-26). Escopo do STEP-GRP-04 detalhado sem regra nova: volta do `newGroupId()` (W20), texto "Você criou o grupo" (BR-GRP-004), Dados do grupo para quem saiu (BR-GRP-011, BR-GRP-015). Aberta a Q-GRP-5. |
| 2026-12-26 | **Respostas da onda 15 (GRP).** Resposta do usuário: "todas recomendadas". **Q-GRP-5 = A:** "Criar" sem conexão não cria, mostra "Sem conexão com a internet." e mantém seleção e nome (FR-GRP-001, §9). **Q-DM-10 / P-GRP-D5 = A:** Dados do grupo para quem saiu mostra só avatar, nome atual e "Você não faz mais parte deste grupo.", sem lista de membros (BR-GRP-011; corrige o escopo do STEP-GRP-04 escrito no mesmo dia). **P-GRP-D6 = A:** confirmação de sair explica a consequência (FR-GRP-003). **P-GRP-D7 = A:** "Contatos insuficientes" com "Adicionar contato" (FR-GRP-001, §9). Sem perguntas em aberto. |
| 2026-12-26 | **STEP-GRP-04 implementado e testado.** Resposta do usuário: "testei tudo, pode fazer o commit e abrir o PR das alterações" (teste conjunto de STEP-GRP-04, STEP-MSG-02 e STEP-PRS-02 no emulador). Situação: Implementado; teste manual do dono aprovado em 2026-12-26; regras ainda não publicadas no projeto real; PR em preparação. Suposições aceitas com a aprovação: S-GRP-5 (criação sem resposta fica na fila com um único id), S-GRP-6 (W2 sem cópias de grupo se a leitura falhar), S-GRP-7 (esqueleto de 7 linhas). STEP-GRP-03 sem mudança: Mergeado; teste manual do dono pendente (S-GRP-2 a S-GRP-4 sem aceite). Nenhuma regra de negócio alterada. |
| 2026-12-26 | **STEP-GRP-04 concluído.** PR #70 mergeado no `master` (3e337b9 docs, b421ac1 feat, merge 7c91ac9); teste manual do dono aprovado; o coordenador conferiu em 2026-12-26 que as regras no ar em `teams-fc3ac` são iguais ao `database.rules.json` do `master` (onda 15 publicada). Nenhuma regra de negócio alterada. |
| 2026-12-26 | **Respostas da onda 16 (GRP).** Resposta do usuário: "aceito recomendadas". **P-GRP-D8 = A:** confirmação antes de "Tornar administrador", dizendo que não pode ser desfeito (FR-GRP-007, §5). **P-GRP-D9 = Q-DM-13 = A:** remover é permitido mesmo abaixo de 3 membros ativos (nova BR-GRP-016; BR-GRP-001 esclarecida: o mínimo vale só na criação). **Q-DM-12 = A:** remover quem acabou de sair ou foi removido no mesmo instante: sem efeito e sem erro (S-GRP-8). Suposições do design confirmadas: "Você não é mais administrador." em todas as ações de administrador (nova BR-GRP-017) e textos de retorno (nova BR-GRP-018). FR-GRP-002, 006 e 007, §9 e STEP-GRP-05 atualizados. Sem perguntas em aberto. |
| 2026-12-27 | **STEP-GRP-05 concluído; correção do STEP-GRP-04.** PR #71 mergeado no `master` (2cbd8ef docs, 9f3fa8c fix, 49f1b68 feat, merge e662f94), junto com o STEP-MSG-03. A correção 9f3fa8c resolve um defeito do STEP-GRP-04 (o chat não abria depois de criar o grupo e voltar travava). Teste manual do dono aprovado. Sem mudança de regras do banco no STEP-GRP-05 (só testes). Nenhuma regra de negócio alterada. |
| 2026-12-27 | **STEP-GRP-03 concluído.** Pergunta: "Você considera o STEP-GRP-03 testado e aprovado?" Resposta do dono: "sim". Teste manual aprovado; S-GRP-2 a S-GRP-4 aceitas (§12). Todos os passos de grupos concluídos. Nenhuma regra de negócio alterada. |
| 2026-12-27 | **BR-GRP-007 reescrita (fase 4).** Pergunta Q-DEL-1 do planejamento da exclusão de conta: o texto dizia que o excluído aparece "na lista de membros", mas ele sai do grupo (`leftAt`) e a lista só mostra ativos. Resposta do usuário: "seguir todas as recomendados" (A): ele some da lista de membros e aparece como "Usuário excluído" só nas mensagens antigas e nas de sistema; promoção automática do último administrador confirmada (S-DEL-5). |

## 15. Perguntas em aberto

Nenhuma. Q-GRP-1 e Q-PSH-1 respondidas em 2026-12-21; Q-GRP-2 respondida no mesmo dia (A, §14). Respostas de 2026-12-25 na §14. Q-GRP-3 respondida em 2026-12-25 (A, BR-GRP-015, §14). Q-GRP-4 respondida em 2026-12-25 (A, §9, §14).

- **Q-GRP-5 (respondida em 2026-12-26: A, FR-GRP-001, §9).** Tocar em "Criar" sem conexão com a internet: **A)** não cria; mostra "Sem conexão com a internet." e mantém a seleção e o nome na tela para tentar de novo; **B)** cria na fila do aparelho e abre o chat, que só aparece para os outros quando a conexão voltar. Recomendada: **A**, porque o grupo depende da validação do servidor (contatos nos dois lados, sem bloqueio) e, com B, uma recusa só apareceria depois, com o chat já aberto. Mesmo padrão das ações de MSG (S-MSG-3).
- **P-GRP-D8 (respondida em 2026-12-26: A, FR-GRP-007).** Confirmar "Tornar administrador": **A)** confirmação que diz que não pode ser desfeito; **B)** sem confirmação.
- **P-GRP-D9 = Q-DM-13 (respondida em 2026-12-26: A, BR-GRP-016).** Remover com 3 membros: **A)** permitido, como sair; **B)** indisponível abaixo de 3.
- **Q-DM-12 (respondida em 2026-12-26: A, S-GRP-8).** Remover quem acabou de sair: **A)** sem efeito, sem erro; **B)** mostrar mensagem.
