# Conversas em grupo

> Proposta aprovada: **#16**. Prefixo de IDs: `GRP`. Fase: **3**. A estrutura de dados (§8) é implantada no início da fase 1 (Q11 = A).
> Status: **pronto para design e desenvolvimento** (Q11 = A, Q17 = A, Q18 = A, Q19 = A, Q20 = A).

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
**Fora do escopo:** foto do grupo (o avatar do grupo usa as iniciais do nome, BR-DSG-001); link de convite; grupos públicos; menções (@nome); enquetes; chamadas de voz e vídeo.

## 5. Fluxos

**Criar:**
1. Conversas → "Novo grupo".
2. Selecionar contatos (pelo menos 2).
3. Informar o nome do grupo (1 a 60 caracteres).
4. Tocar em "Criar". O grupo aparece em Conversas para todos os membros, com a mensagem de sistema "{criador} criou o grupo".

**Sair:** menu do grupo → "Sair do grupo" → confirmação.

## 6. Requisitos funcionais

**FR-GRP-001 — Criar grupo** (BR-GRP-001, BR-GRP-002)
- Dado que selecionei 2 ou mais contatos e um nome válido, quando crio, então o grupo aparece para todos os membros.
- Dado menos de 2 contatos selecionados, então o botão "Criar" fica desabilitado.
- Dado um nome vazio ou com mais de 60 caracteres, então vejo a mensagem de validação.
- Dado que a seleção ultrapassa 20 membros (contando comigo), então vejo "Um grupo pode ter no máximo 20 membros."

**FR-GRP-002 — Adicionar e remover membros** (BR-GRP-003, BR-GRP-004)
- Dado que tenho permissão, quando adiciono um contato, então ele passa a ver o grupo e só as mensagens a partir da entrada dele (Q20 = A), e todos veem "{ator} adicionou {nome}".
- Dado que removo um membro, então ele deixa de receber e enviar mensagens, mantém o histórico até a remoção (somente leitura), e todos veem "{ator} removeu {nome}".

**FR-GRP-003 — Sair do grupo** (BR-GRP-005)
- Dado que saio, então todos veem "{nome} saiu" e eu fico com o histórico somente leitura até apagar a conversa.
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

**FR-GRP-005 — Bloqueio em grupo** (BR-GRP-006)
- Dado que bloqueei um usuário, quando ele está no mesmo grupo que eu, então ainda vejo as mensagens dele no grupo e ele não pode me adicionar a novos grupos.

## 7. Regras de negócio

- **BR-GRP-001.** Um grupo tem de 3 a 20 membros, contando o criador (Q17 = A). Exemplo: criador + 19 contatos = 20, permitido; + 20 contatos = 21, rejeitado.
- **BR-GRP-002.** Só podem ser adicionados contatos de quem adiciona (Q19 = A).
- **BR-GRP-003.** Um novo membro vê só as mensagens com `createdAt` ≥ seu `joinedAt` (Q20 = A). Exemplo: entrou às 10:00 → não vê a mensagem das 09:59. Garantido pela consulta e pelas regras.
- **BR-GRP-004.** Toda alteração de membros ou de nome gera uma mensagem de sistema com o horário do servidor. Exemplo: Ana renomeia "Projeto" para "Projeto 2027" → mensagem "Ana renomeou o grupo para "Projeto 2027"".
- **BR-GRP-005.** O grupo sempre tem pelo menos 1 administrador enquanto houver membros.
- **BR-GRP-006.** Quem me bloqueou ou quem eu bloqueei não pode me adicionar a um grupo, nem ser adicionado por mim.
- **BR-GRP-008.** Só administradores renomeiam o grupo. O nome tem de 1 a 60 caracteres, sem espaços nas pontas. Numa única operação, a renomeação grava o novo nome em `chats/{chatId}/name`, atualiza `name` no resumo de cada membro (`conversations/{uid}/{chatId}`, até 20) e grava a mensagem de sistema.
- **BR-GRP-009.** O grupo não tem foto. O avatar do grupo mostra as iniciais do nome do grupo (BR-DSG-001), com a cor derivada do `chatId` (BR-DSG-002).
- **BR-GRP-007.** Exclusão de conta: o usuário sai de todos os grupos, sem gerar mensagem de sistema, e as mensagens dele permanecem (Q8). Na lista de membros e nas mensagens antigas ele aparece como "Usuário excluído".
- **BR-GRP-010.** Os limites de 3 a 20 membros (BR-GRP-001) e a regra de sempre haver um administrador (BR-GRP-005) são aplicados pelo app, não pelas regras do banco (limitação técnica). Risco aceito: um app adulterado poderia ultrapassá-los, mas só adicionando os próprios contatos.
- **BR-GRP-011.** Quem saiu ou foi removido continua vendo o histórico até a saída, o nome do grupo e a lista de membros, inclusive renomeações e mudanças de membros posteriores (necessário para exibir os nomes no histórico). Não vê mensagens enviadas depois da saída.

## 8. Dados (impacto alto)

| Caminho | Proposta |
|---|---|
| `chats/{chatId}` (novo, só grupos) | `createdAt`, `createdBy`, `name` (1–60). Sem foto (BR-GRP-009). O tipo da conversa é derivado do `chatId` (com `_` = 1:1; sem `_` = grupo). |
| `chatMembers/{chatId}/{uid}` (novo) | `role` (`admin`/`member`), `joinedAt`, `leftAt` (opcional), `name` (cópia do nome do membro, BR-PRF-006). |
| `messages/{chatId}/{id}` | Novo campo `type` (`text`/`image`/`system`). Em grupos, a permissão depende de `chatMembers`; em conversas 1:1, de o usuário ser um dos dois uids do `chatId`. |
| `conversations/{uid}/{chatId}` | A chave passa a ser o `chatId`, em vez do uid do outro participante. |

Essa estrutura é adotada no início da fase 1 (Q11 = A), **só para grupos**. As conversas 1:1 não ganham nós em `chats`/`chatMembers`: a participação está implícita no `chatId` (os dois uids em ordem, separados por `_`, igual a hoje), e as mensagens existentes não mudam de lugar. `conversations` passa a usar o `chatId` como chave. Os ids de grupo nunca contêm `_`. **Não há migração** (BA-13 = A): os resumos de conversa no formato antigo são ignorados e apagados pelo app do dono; cada conversa antiga volta à aba Conversas na próxima mensagem, com todo o histórico, e pode ser aberta pela aba Contatos. Detalhes técnicos: [`../../data-model/README.md`](../../data-model/README.md).

## 9. Erros e casos-limite

| Caso | Comportamento |
|---|---|
| Dois administradores removem um ao outro ao mesmo tempo | Vale só a primeira remoção. A segunda é rejeitada e quem tentou vê "Você não é mais administrador." |
| Membro removido com o chat aberto | O campo de envio some e aparece "Você não faz mais parte deste grupo." |
| Adicionar quem já é membro | Sem efeito, sem erro. |

## 10. Integrações

Apenas o Realtime Database (Q2 = B, custo zero):
- **Foto do grupo:** não existe; o avatar usa as iniciais do nome (BR-GRP-009).
- **Resumo da conversa e contador de não lidas:** são gravados pelo app de quem envia para cada membro, numa única operação. Por isso o limite é de 20 membros (Q17 = A).
- **Mensagens de sistema:** gravadas pelo app de quem fez a ação, de forma estruturada (`event`, `actorUid`, `targetUid`), e validadas pelas regras.
- **Avisos:** conforme [`push-notifications`](../push-notifications/README.md).

## 11. Requisitos não funcionais

- Testes de regras: quem não é membro não lê nem escreve; quem não é administrador não altera os membros; quem foi removido não envia.

## 12. Suposições

Nenhuma; os pontos pendentes estão nas perguntas.

## 13. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-10 | Proposta #16 aprovada. |
| 2026-12-10 | Q2 = B: grupos continuam viáveis só com app + regras. Sem servidor, quem envia grava o resumo de cada membro, o que pede um limite menor de membros. A funcionalidade foi para a fase 3. |
| 2026-12-10 | Respostas finais ("confirmo tudo"): Q11 = A (estrutura no início da fase 1), Q17 = A (20 membros), Q18 = A (criador administrador), Q19 = A (só contatos), Q20 = A (só mensagens a partir da entrada). Documento pronto. |
| 2026-12-10 | Questões do design (rodada 1): renomear só por administradores, com mensagem de sistema (FR-GRP-006, BR-GRP-008); grupos sem foto, avatar com iniciais (BR-GRP-009). A foto de grupo tinha sido incluída pela analista, não pelo usuário, e foi retirada para alinhar ao design entregue. |
| 2026-12-10 | Revisão do modelo de dados: BA-1 = A (`chatMembers.name`), BA-2 = A (limites só no app, BR-GRP-010), BA-3 = A (§9 corrigido; promoção do mais antigo pelo app), BA-12 confirmado (`chats`/`chatMembers` só para grupos), BA-13 = A (sem migração), BA-15 confirmado (BR-GRP-011), BA-16 confirmado (BR-GRP-007). |

## 14. Perguntas em aberto

Nenhuma. Todas as perguntas foram respondidas em 2026-12-10.
