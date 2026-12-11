# Editar e apagar mensagens; arquivar e apagar conversas

> Proposta aprovada: **#14**. Prefixo de IDs: `MSG`. Fase: **3**.
> Status: **pronto para design e desenvolvimento**.

## 1. Visão geral

**Problema.** Não dá para corrigir uma mensagem enviada errada nem organizar a lista de conversas (lacuna G10).
**Objetivo.** Editar e apagar as próprias mensagens dentro de prazos definidos, e arquivar ou apagar conversas da própria lista.
**Sucesso.** A edição e a exclusão aparecem para o outro participante em até 2 s.

## 2. Glossário

| Termo | Significado |
|---|---|
| Apagar para mim | Some só do meu aparelho e da minha conta; o outro continua vendo. |
| Apagar para todos | O texto é removido para todos e fica o aviso "Mensagem apagada". |
| Arquivar conversa | A conversa sai da lista principal e vai para "Arquivadas". |
| Apagar conversa | Esconde para mim todo o histórico até o momento; o outro não é afetado. |

## 3. Usuários e permissões

- Editar e "apagar para todos": só o autor, dentro do prazo.
- "Apagar para mim", arquivar e apagar conversa: qualquer participante, sobre a própria visão.

## 4. Escopo

**Inclui:** menu ao pressionar e segurar uma mensagem (Copiar, Editar, Apagar); arquivar e desarquivar; apagar conversa.
**Fora do escopo:** responder a uma mensagem específica (citação); reações; encaminhar; fixar.

## 5. Fluxos

**Editar:** segurar a minha mensagem → "Editar" → o campo é preenchido → alterar → enviar. A mensagem mostra "(editada)".
**Apagar:** segurar → "Apagar" → escolher "Apagar para mim" ou "Apagar para todos" (este só dentro do prazo).
**Arquivar:** na aba Conversas, deslizar ou segurar o item → "Arquivar". O item "Arquivadas (n)" aparece no topo da lista.

## 6. Requisitos funcionais

**FR-MSG-001 — Copiar texto**
- Dado qualquer mensagem, quando escolho "Copiar", então o texto vai para a área de transferência e vejo "Copiado".

**FR-MSG-002 — Editar** (BR-MSG-001, BR-MSG-002, BR-MSG-007)
- Dado uma mensagem minha enviada há menos de 15 minutos, quando edito e envio, então o texto muda para os dois e aparece "(editada)".
- Dado que passaram mais de 15 minutos, então a opção "Editar" não aparece.
- Dado um texto editado vazio ou igual ao original, então nada é gravado.
- Dado que a mensagem editada é a última da conversa, então a prévia em Conversas também muda.

**FR-MSG-003 — Apagar para todos** (BR-MSG-003)
- Dado uma mensagem minha enviada há menos de 60 minutos, quando escolho "Apagar para todos", então o texto é removido e os dois veem "Mensagem apagada".
- Depois do prazo, só aparece "Apagar para mim".

**FR-MSG-004 — Apagar para mim**
- Dado qualquer mensagem, quando escolho "Apagar para mim", então ela some só para mim, de forma permanente.

**FR-MSG-005 — Arquivar conversa** (BR-MSG-004)
- Dado uma conversa, quando arquivo, então ela sai da lista principal e aparece em "Arquivadas".
- Dado que chega uma nova mensagem numa conversa arquivada, então ela volta para a lista principal.
- Dado uma conversa arquivada, quando escolho "Desarquivar", então ela volta para a lista principal.
- Dado uma conversa arquivada com uma mensagem antiga "orçamento" já carregada, quando busco "orçamento" na aba Conversas, então ela não aparece; ao desarquivar, volta a aparecer (BR-SRC-006). Condição técnica: a busca só percorre a lista principal que recebe, então as arquivadas devem sair dessa lista **antes** da busca. *Pendência do STEP-SRC-03 (search §16.3), verificar ao implementar.*

**FR-MSG-006 — Apagar conversa** (BR-MSG-005)
- Dado uma conversa, quando confirmo "Apagar conversa? As mensagens serão apagadas só para você.", então ela some da lista e o histórico até aquele momento fica oculto para mim.
- Dado que chega uma nova mensagem depois, então a conversa reaparece só com as mensagens novas.
- Dado uma conversa com a mensagem "orçamento" já carregada, quando apago a conversa e busco "orçamento", então ela não aparece (BR-SRC-007). Condição técnica: apagar conversa deve chamar `forget(uid, chatId)` de `src/lib/loaded-messages.ts`, que limpa as mensagens guardadas para a busca. *Pendência do STEP-SRC-03 (search §16.3), verificar ao implementar.*

## 7. Regras de negócio

- **BR-MSG-001.** Prazo de edição: 15 minutos a partir do `createdAt`, conferido pelo servidor.
- **BR-MSG-002.** A edição mantém o limite de 1 a 1000 caracteres e grava `editedAt`. Não há histórico de versões visível.
- **BR-MSG-003.** Prazo de "apagar para todos": 60 minutos. O conteúdo original é removido do banco, ficando `deletedAt` e `senderUid`. Esta é a única exceção à regra da Q8 (mensagens mantidas), porque é uma ação do próprio autor.
- **BR-MSG-004.** Arquivar é individual (o outro não sabe). Uma nova mensagem desarquiva a conversa automaticamente.
- **BR-MSG-005.** Apagar conversa grava `clearedAt` = horário do servidor. Mensagens com `createdAt` ≤ `clearedAt` não aparecem mais para mim.
- **BR-MSG-007.** Só mensagens de texto podem ser editadas. Mensagens de imagem (inclusive a legenda) e de sistema não têm a opção "Editar"; podem ser apagadas conforme BR-MSG-003. Exemplo: foto com legenda "praia" → menu mostra Copiar e Apagar, sem Editar.
- **BR-MSG-006.** Mensagens de contas excluídas não podem ser editadas nem apagadas para todos por ninguém.

## 8. Dados

| Caminho | Mudança |
|---|---|
| `messages/{chatId}/{id}` | Novos campos opcionais: `editedAt`, `deletedAt`. A regra atual "mensagem não pode ser alterada" passa a permitir só essas mudanças, pelo autor e dentro do prazo. |
| `hiddenMessages/{uid}/{chatId}/{id}` (novo) | `true`. Para "apagar para mim". |
| `conversations/{uid}/{chatId}` | Novos campos: `archivedAt` e `clearedAt` (horário do servidor, gravados só pelo dono). A conversa está arquivada quando `archivedAt` ≥ `updatedAt`; uma mensagem nova (com `updatedAt` maior) a desarquiva sozinha (BR-MSG-004). |

## 9. Erros e casos-limite

| Caso | Comportamento |
|---|---|
| O prazo expira com o menu aberto | O servidor rejeita e o app mostra "O prazo para esta ação expirou." |
| Editar uma mensagem que está em "falhou" | Não permitido. Só "Tentar de novo" ou "Apagar". |
| Apagar para todos a última mensagem | A prévia em Conversas passa a "Mensagem apagada". |

## 10. Integrações

Apenas o Realtime Database.

## 11. Requisitos não funcionais

- O menu da mensagem também é acessível por leitor de tela (ações acessíveis na bolha).

## 12. Suposições

- S-MSG-1 (confirmada): prazo de 15 minutos para editar e de 60 minutos para apagar para todos.
- S-MSG-2 (confirmada): "Apagar para todos" remove o texto do banco (exceção à Q8 por ação do autor).

## 13. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-10 | Proposta #14 aprovada. |
| 2026-12-10 | Respostas finais ("confirmo tudo"): Q16 = A: S-MSG-1 e S-MSG-2 confirmadas. Documento pronto. |
| 2026-12-10 | Revisão do modelo de dados: BA-6 confirmado (`archivedAt` em vez de `isArchived`, mesma regra); BA-10 = A (só texto é editável, BR-MSG-007). |
| 2026-12-11 | Pendências vindas da busca (STEP-SRC-03), fechado a pedido do usuário para fazer o commit: critérios novos em FR-MSG-005 (arquivada não é encontrada pela mensagem) e FR-MSG-006 (apagar conversa chama `forget(uid, chatId)`). |

## 14. Perguntas em aberto

Nenhuma. Todas as perguntas foram respondidas em 2026-12-10.
