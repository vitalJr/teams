# Editar e apagar mensagens; arquivar e apagar conversas

> Proposta aprovada: **#14**. Prefixo de IDs: `MSG`. Fase: **3**.
> Status: **pronto para design e desenvolvimento**. **2026-12-18:** passos definidos (STEP-MSG-01 a 05, §13). **2026-12-21:** Q-MSG-1 = A, Q-MSG-2 = B, Q-MSG-3 = B e Q-MSG-4 = A (S-MSG-3 e S-MSG-4 confirmadas); nenhum passo bloqueado. Q-MSG-5 = A (S-MSG-5 confirmada). Sem perguntas em aberto. **STEP-MSG-01 concluído em 2026-12-21 (PR #64); STEP-MSG-04 concluído em 2026-12-21 (PR #65, regra D-MSG-1); STEP-MSG-05 concluído em 2026-12-21 (PR #66). Próximos: STEP-MSG-02 e STEP-MSG-03, depois do STEP-GRP-03 (Q-F3-1 = A).** **2026-12-26:** STEP-GRP-03 mergeado (PR #69); STEP-MSG-02 concluído (onda 15, PR #70, merge 7c91ac9; regras publicadas em `teams-fc3ac`). Q-MSG-11 = A (BR-MSG-013). Decisões da onda 16 registradas (P-MSG-D3 = A; BR-MSG-014 nova): STEP-MSG-03 pronto para desenvolvimento; sem perguntas em aberto. Q-MSG-6 = A (exceção L-MSG-1 da S-MSG-3). **D-MSG-1 (2026-12-21):** conversa arquivada continua arquivada ao receber mensagem, sem aviso no app; Q-MSG-7 a Q-MSG-10 = A. **2026-12-27:** STEP-MSG-03 concluído (onda 16, PR #71: 2cbd8ef docs, 49f1b68 feat, merge e662f94; teste manual do dono aprovado; regras publicadas em `teams-fc3ac` em 2026-12-26 e conferidas iguais ao `master`). Limitação aceita: L-MSG-2 (§9). **Todos os passos de MSG (STEP-MSG-01 a 05) concluídos.** Sem perguntas em aberto.

## 1. Visão geral

**Problema.** Não dá para corrigir uma mensagem enviada errada nem organizar a lista de conversas (lacuna G10).
**Objetivo.** Editar e apagar as próprias mensagens dentro de prazos definidos, e arquivar ou apagar conversas da própria lista.
**Sucesso.** A edição e a exclusão aparecem para o outro participante em até 2 s.

## 2. Glossário

| Termo | Significado |
|---|---|
| Apagar para mim | Some só do meu aparelho e da minha conta; o outro continua vendo. |
| Apagar para todos | O texto é removido para todos e fica o aviso "Mensagem apagada". |
| Arquivar conversa | A conversa sai da lista principal e vai para "Arquivadas", onde fica até eu desarquivar; mensagens recebidas não a tiram do arquivo (D-MSG-1). |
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
**Arquivar:** na aba Conversas, segurar o item → "Arquivar" (sem gesto de deslizar). Aparece "Conversa arquivada." com "Desfazer". O item "Arquivadas" aparece no topo da lista, com um número = quantidade de conversas arquivadas com mensagens não lidas (BR-MSG-010).

## 6. Requisitos funcionais

**FR-MSG-001 — Copiar texto**
- Dado uma mensagem de texto ou uma imagem com legenda, quando escolho "Copiar", então o texto inteiro (ou a legenda inteira) vai para a área de transferência e vejo "Copiado" (BR-MSG-011).
- Dado uma imagem sem legenda ou uma mensagem de sistema, então "Copiar" não aparece (BR-MSG-007).

**FR-MSG-002 — Editar** (BR-MSG-001, BR-MSG-002, BR-MSG-007)
- Dado uma mensagem minha enviada há menos de 15 minutos, quando edito e envio, então o texto muda para os dois e aparece "(editada)".
- Dado que passaram mais de 15 minutos, então a opção "Editar" não aparece.
- Dado um texto editado vazio ou igual ao original, então nada é gravado.
- Dado que a mensagem editada é a última da conversa, então a prévia em Conversas também muda.
- Dado um chat somente leitura (contato desfeito ou bloqueio no 1:1, ou grupo de que saí ou fui removido), então "Editar" não aparece e as regras do banco também recusam a edição (BR-MSG-013).
- Dado que editei e a conexão caiu antes da resposta (L-MSG-1), então o texto novo aparece na hora; se o servidor recusar quando a conexão voltar (por exemplo, prazo de 15 min vencido), o texto volta ao original e aparece "O prazo para esta ação expirou." (Q-DM-9 = A, 2026-12-26).
- Dado que estou editando no composer, então não é enviado o sinal de "digitando" (P-PRS-D3 = A, 2026-12-26).

**FR-MSG-003 — Apagar para todos** (BR-MSG-003)
- Dado uma mensagem minha enviada há menos de 60 minutos, quando escolho "Apagar para todos", então o texto é removido e os dois veem "Mensagem apagada".
- Depois do prazo, só aparece "Apagar para mim".
- Dado uma mensagem de sistema de grupo (por exemplo, "Ana removeu Pedro"), então "Apagar para todos" nunca aparece, nem para quem fez a ação (BR-MSG-007).
- Dado um chat somente leitura, então "Apagar para todos" não aparece (BR-MSG-013).
- Dado que apago para todos, então a data, a posição da conversa na lista e o contador de não lidas não mudam (BR-MSG-014).
- Dado que estou sem conexão no toque, então nada muda e vejo "Sem conexão com a internet." (S-MSG-3).
- Dado que a conexão cai depois do toque, então o balão vira "Mensagem apagada" na hora; aos 10 s vejo "Sem conexão com a internet."; se o servidor recusar quando a conexão voltar, o conteúdo volta e vejo "O prazo para esta ação expirou." (se os 60 min já passaram) ou o texto neutro de falha (se não passaram) (P-MSG-D3 = A, 2026-12-26; mesmo padrão da edição, Q-DM-9 = A e S-MSG-12).

**FR-MSG-004 — Apagar para mim**
- Dado qualquer mensagem enviada (inclusive de sistema), quando escolho "Apagar para mim" e confirmo, então ela some só para mim, de forma permanente.
- Dado que a mensagem que apaguei para mim é a última da conversa, então a prévia em Conversas fica sem texto (só nome e data), sem mudar a ordem nem o contador, até chegar outra mensagem (BR-MSG-009). Exemplo: apago "ok" (última) → o item mostra só "Bruno" e "14:05"; Bruno envia "oi" → a prévia mostra "oi".

**FR-MSG-005 — Arquivar conversa** (BR-MSG-004)
- Dado uma conversa, quando seguro o item e escolho "Arquivar", então ela sai da lista principal e aparece em "Arquivadas", e vejo "Conversa arquivada." com a ação "Desfazer" (BR-MSG-012).
- Dado que toquei em "Desfazer", então a conversa volta para a lista principal (mesma regra de conexão, S-MSG-3).
- Dado que chega uma nova mensagem numa conversa arquivada, então ela **continua arquivada**, o contador dela sobe, o número da linha "Arquivadas" passa a contá-la (BR-MSG-010) e não aparece aviso no app (BR-PSH-002) (D-MSG-1).
- Dado uma conversa arquivada, quando escolho "Desarquivar", então ela volta para a lista principal.
- Dado que arquivo uma conversa com 2 mensagens não lidas, então ela deixa de contar no badge da aba Conversas e passa a contar no contador da linha "Arquivadas" (BR-MSG-008, BR-MSG-010).
- Dado que envio uma mensagem numa conversa arquivada, então ela continua arquivada (BR-MSG-004).
- Dado 5 conversas arquivadas, 2 delas com não lidas, então a linha mostra "Arquivadas" com o contador 2 à direita, sem o total de arquivadas (BR-MSG-010).
- Dado que abro e leio uma arquivada com não lidas, então ela deixa de contar no número da linha "Arquivadas" e continua arquivada.
- Dado que nenhuma arquivada tem não lidas, então a linha mostra só "Arquivadas", sem contador (BR-MSG-010).
- Dado uma conversa arquivada com uma mensagem antiga "orçamento" já carregada, quando busco "orçamento" na aba Conversas, então ela não aparece; ao desarquivar, volta a aparecer (BR-SRC-006). Condição técnica: a busca só percorre a lista principal que recebe, então as arquivadas devem sair dessa lista **antes** da busca. *Pendência do STEP-SRC-03 (search §16.3), verificar ao implementar.*

**FR-MSG-006 — Apagar conversa** (BR-MSG-005)
- Dado uma conversa, quando confirmo "Apagar conversa? As mensagens serão apagadas só para você.", então ela some da lista e o histórico até aquele momento fica oculto para mim.
- Dado que chega uma nova mensagem depois, então a conversa reaparece só com as mensagens novas.
- Dado uma conversa arquivada, quando a apago, então ela também é desarquivada: a próxima mensagem a faz reaparecer na lista principal, com aviso no app (BR-MSG-005, Q-MSG-10 = A).
- Dado uma conversa com a mensagem "orçamento" já carregada, quando apago a conversa e busco "orçamento", então ela não aparece (BR-SRC-007). Condição técnica: apagar conversa deve chamar `forget(uid, chatId)` de `src/lib/loaded-messages.ts`, que limpa as mensagens guardadas para a busca. *Pendência do STEP-SRC-03 (search §16.3), verificar ao implementar.*

## 7. Regras de negócio

- **BR-MSG-001.** Prazo de edição: 15 minutos a partir do `createdAt`, conferido pelo servidor.
- **BR-MSG-002.** A edição mantém o limite de 1 a 1000 caracteres e grava `editedAt`. Não há histórico de versões visível.
- **BR-MSG-003.** Prazo de "apagar para todos": 60 minutos. O conteúdo original é removido do banco, ficando `deletedAt` e `senderUid`. Esta é a única exceção à regra da Q8 (mensagens mantidas), porque é uma ação do próprio autor.
- **BR-MSG-004.** Arquivar é individual (o outro não sabe). A conversa fica arquivada até eu tocar em "Desarquivar" (ou "Desfazer" logo após arquivar); mensagens recebidas não a desarquivam (D-MSG-1, 2026-12-21, substitui o texto anterior "uma nova mensagem desarquiva"). Exemplo: arquivo a conversa com B; B envia "oi" → continua em "Arquivadas", com contador 1, sem aviso. Mensagens enviadas por mim também não desarquivam (Q-MSG-9 = A). Apagar a conversa a desarquiva (Q-MSG-10 = A, BR-MSG-005).
- **BR-MSG-005.** Apagar conversa grava `clearedAt` = horário do servidor e, se a conversa estava arquivada, também a desarquiva (Q-MSG-10 = A). Mensagens com `createdAt` ≤ `clearedAt` não aparecem mais para mim.
- **BR-MSG-007.** Só mensagens de texto podem ser editadas. Mensagens de imagem (inclusive a legenda) não têm "Editar" e podem ser apagadas para todos conforme a BR-MSG-003. Mensagens de sistema só têm "Apagar para mim": sem "Copiar", sem "Editar" e sem "Apagar para todos", para ninguém (Q-MSG-1 = A). Exemplos: foto com legenda "praia" → menu mostra Copiar e Apagar, sem Editar; "Ana removeu Pedro" → menu mostra só "Apagar para mim", inclusive para a Ana.
- **BR-MSG-006.** Mensagens de contas excluídas não podem ser editadas nem apagadas para todos por ninguém.
- **BR-MSG-008.** Conversas arquivadas **não** contam no badge da aba Conversas; as não lidas delas aparecem só no contador da linha "Arquivadas" (BR-MSG-010). É uma exceção à BR-UNR-003 (Q-MSG-7 = A, 2026-12-21; substitui a Q-MSG-2 = B). A linha "Arquivadas" aparece só quando há ao menos 1 conversa arquivada (S-MSG-5). Exemplo: 1 conversa normal com não lidas e 2 arquivadas com não lidas → badge da aba = 1; linha "Arquivadas" com contador 2.
- **BR-MSG-010.** A linha "Arquivadas" mostra um número = quantidade de **conversas** arquivadas com pelo menos 1 mensagem não lida (não a quantidade de mensagens), e o leitor de tela o anuncia (D-MSG-1, 2026-12-21; substitui o negrito sem número da P-MSG-D1 = C). Exemplo: 5 arquivadas, uma com 4 não lidas e outra com 1 → número 2; ao abrir e ler uma delas → 1. Formato (Q-MSG-8 = A): a linha mostra só o texto "Arquivadas", sem o total de arquivadas, com esse número num contador à direita (o mesmo das conversas); com 0, sem contador.
- **BR-MSG-011.** O texto do balão não pode ser selecionado por partes; "Copiar" copia sempre o texto (ou a legenda) inteiro. Exemplo: balão "Reunião às 15h na sala 2" → "Copiar" copia a frase toda. Decisão de design aceita pelo usuário em 2026-12-21.
- **BR-MSG-012.** O menu da mensagem e o da conversa abrem ao segurar (não há gesto de deslizar). Depois de arquivar, aparece "Conversa arquivada." com "Desfazer", que desarquiva; sem conexão, "Desfazer" segue a S-MSG-3 (nada muda e "Sem conexão com a internet."). Decisão de design aceita pelo usuário em 2026-12-21.
- **BR-MSG-013.** Em chat somente leitura (contato desfeito ou bloqueio no 1:1, ou grupo de que saí ou fui removido), não há "Editar" nem, no STEP-MSG-03, "Apagar para todos"; o menu fica com Copiar e Apagar para mim, e as regras do banco recusam a gravação (Q-MSG-11 / P-MSG-D2 = A, 2026-12-26). Exemplo: saí do grupo 2 min depois de enviar "oi" → segurar "oi" mostra só Copiar e Apagar para mim.
- **BR-MSG-014.** "Apagar para todos" não muda a data nem a posição da conversa na aba Conversas, nem o contador de não lidas de ninguém (confirmado em 2026-12-26, suposição do design e do DADOS; mesmo padrão da BR-MSG-009). Só a prévia muda, se era a última mensagem (§9). Exemplo: Bruno tem 2 não lidas minhas (14:00 e 14:05); apago para todos a das 14:05 às 14:20 → Bruno continua com contador 2, item com "14:05" e prévia "Mensagem apagada".
- **BR-MSG-009.** Quando a última mensagem do resumo de uma conversa é uma que apaguei para mim, a prévia em Conversas fica sem texto (sem "Você:", sem "Foto"), mantendo nome, avatar, data, ordem e contador, até chegar uma mensagem nova; vale também se essa mensagem for depois editada ou apagada para todos pelo autor (Q-MSG-3 = B). Exemplo: apago "ok" (última, 14:05) → item "Bruno · 14:05" sem prévia; Bruno edita o "ok" → continua sem prévia; Bruno envia "oi" → prévia "oi".

## 8. Dados

| Caminho | Mudança |
|---|---|
| `messages/{chatId}/{id}` | Novos campos opcionais: `editedAt`, `deletedAt`. A regra atual "mensagem não pode ser alterada" passa a permitir só essas mudanças, pelo autor e dentro do prazo. |
| `hiddenMessages/{uid}/{chatId}/{id}` (novo) | `true`. Para "apagar para mim". |
| `conversations/{uid}/{chatId}` | Novos campos: `archivedAt` e `clearedAt` (horário do servidor, gravados só pelo dono). Até 2026-12-21: arquivada quando `archivedAt` ≥ `updatedAt`. **Com a D-MSG-1:** a conversa fica arquivada enquanto `archivedAt` existir; só "Desarquivar"/"Desfazer" o apagam; mensagens novas não mexem nele (forma técnica a confirmar pelo DADOS). |

## 9. Erros e casos-limite

| Caso | Comportamento |
|---|---|
| O prazo expira com o menu aberto | O servidor rejeita e o app mostra "O prazo para esta ação expirou." |
| Editar uma mensagem que está em "falhou" | Não permitido. Só "Tentar de novo" ou "Apagar". |
| Apagar para todos a última mensagem | A prévia em Conversas passa a "Mensagem apagada" (exceto para quem já tinha apagado essa mensagem para si, BR-MSG-009). |
| Conexão cai depois do toque em "Apagar para mim", antes da resposta do servidor (L-MSG-1) | A mensagem fica escondida na tela; aos 10 s aparece "Sem conexão com a internet."; a gravação é aplicada quando a conexão volta (o Firebase não permite cancelar). Aceito como exceção da S-MSG-3 (Q-MSG-6 = A, 2026-12-21). |
| Conexão cai depois do toque em "Arquivar", "Desarquivar", "Desfazer" ou "Apagar conversa", antes da resposta do servidor | Mesma exceção L-MSG-1: a tela já mostra o estado final; aos 10 s aparece "Sem conexão com a internet."; a gravação é aplicada quando a conexão volta. |
| Falha ao ler as mensagens escondidas ao abrir o chat | O chat mostra o estado de erro com "Tentar de novo"; nunca mostra as mensagens escondidas (decisão S2, 2026-12-21). |
| Resumo da conversa ainda não carregou | "Apagar" não aparece no menu da mensagem até o resumo carregar (necessário para a prévia da BR-MSG-009; decisão de 2026-12-21). |
| Falha ao gravar arquivar ou desarquivar (inclusive "Desfazer") | "Não foi possível arquivar a conversa. Tente de novo." / "Não foi possível desarquivar a conversa. Tente de novo."; nada muda (S-MSG-6). |
| "Desfazer" com sucesso | A conversa volta para a lista principal sem novo Snackbar (S-MSG-7). |
| Tocar em "Apagar" na confirmação de "Apagar conversa" | A conversa some da lista na hora, sem esperar o servidor (L-MSG-1: a tela já mostra o estado final; diferente de arquivar). "Conversa apagada." aparece só depois da confirmação do servidor (S-MSG-8, S-MSG-9). |
| Servidor recusa "Apagar conversa" | A conversa volta para a lista e aparece "Não foi possível apagar a conversa. Tente de novo." (S-MSG-8, S-MSG-9). |
| Conexão cai depois do toque em "Apagar" de "Apagar conversa" e passam 10 s sem resposta | Só "Sem conexão com a internet." (sem "Conversa apagada."); a conversa continua fora da lista e a gravação é aplicada quando a conexão volta (L-MSG-1, S-MSG-9). |
| "Mais opções" (…) do chat sem resumo da conversa meu | "Apagar conversa" não aparece; com resumo, aparece também em chat somente leitura ou com bloqueio (S-MSG-10). |
| "Apagar conversa" pelo "Mais opções" (…) do chat com sucesso | O app volta para a tela anterior, onde aparece o Snackbar (S-MSG-11). |
| Edição aplicada na tela e recusada pelo servidor quando a conexão volta (L-MSG-1) | O texto volta ao original e aparece "O prazo para esta ação expirou." (Q-DM-9 = A). |
| Conexão cai depois do toque em "Apagar para todos", antes da resposta do servidor | O balão vira "Mensagem apagada" na hora; aos 10 s, "Sem conexão com a internet."; a gravação é aplicada quando a conexão volta. Se o servidor recusar, o conteúdo volta e aparece "O prazo para esta ação expirou." (60 min vencidos) ou o texto neutro de falha (P-MSG-D3 = A, 2026-12-26). |
| "Apagar para todos" numa conversa com não lidas | Data, ordem e contador não mudam (BR-MSG-014). |
| Chat somente leitura | Sem "Editar" e sem "Apagar para todos" (BR-MSG-013). |
| Sem conexão ao tocar em editar, apagar para todos, apagar para mim, arquivar, desarquivar ou apagar conversa | "Sem conexão com a internet." e nada muda; a ação não fica guardada para depois (S-MSG-3). |
| Imagem aberta em tela cheia é apagada para todos pelo autor | O visualizador fecha e o balão passa a "Mensagem apagada" (S-MSG-4). |
| Outra pessoa apaga para todos uma mensagem que não é a última, com o meu chat fechado (L-MSG-2) | A mensagem continua sendo encontrada pela busca de mensagens carregadas (SRC) até eu abrir aquele chat; ao abrir, ela passa a "Mensagem apagada" e sai da busca. Limitação aceita pelo dono com o STEP-PRS-03 (2026-12-27). |

## 10. Integrações

Apenas o Realtime Database.

## 11. Requisitos não funcionais

- O menu da mensagem também é acessível por leitor de tela (ações acessíveis na bolha).

## 12. Suposições

- S-MSG-1 (confirmada): prazo de 15 minutos para editar e de 60 minutos para apagar para todos.
- S-MSG-2 (confirmada): "Apagar para todos" remove o texto do banco (exceção à Q8 por ação do autor).
- S-MSG-3 (**confirmada em 2026-12-21**, Q-MSG-4 = A): editar, apagar para todos, apagar para mim, arquivar, desarquivar e apagar conversa exigem conexão no momento do toque; sem conexão, "Sem conexão com a internet." e nada muda (§9). **Exceção L-MSG-1 (Q-MSG-6 = A, 2026-12-21):** se a conexão cair entre a conferência e a resposta do servidor, a gravação fica na fila do Firebase (não pode ser cancelada), a tela já mostra o estado final, aos 10 s aparece "Sem conexão com a internet." e a gravação é aplicada quando a conexão volta. Vale para apagar para mim, arquivar, desarquivar (inclusive "Desfazer") e apagar conversa, que não têm prazo. **Não vale** para editar e apagar para todos (prazos de 15 e 60 min conferidos pelo servidor na chegada): editar segue a Q-DM-9 = A (STEP-MSG-02) e apagar para todos a P-MSG-D3 = A (STEP-MSG-03): a tela mostra o estado final na hora, aos 10 s "Sem conexão com a internet." e, se o servidor recusar quando a conexão voltar, o conteúdo volta com o aviso de prazo (§9).
- S-MSG-4 (**confirmada em 2026-12-21**, Q-MSG-4 = A): imagem aberta em tela cheia e apagada para todos pelo autor → o visualizador fecha e o balão passa a "Mensagem apagada" (§9).
- S-MSG-6 (**aceita em 2026-12-21**, STEP-MSG-04): textos de falha "Não foi possível arquivar a conversa. Tente de novo." e "Não foi possível desarquivar a conversa. Tente de novo.".
- S-MSG-7 (**aceita em 2026-12-21**, STEP-MSG-04): "Desfazer" com sucesso não mostra novo Snackbar.
- S-MSG-8 (**aceita em 2026-12-21**, STEP-MSG-05): ao contrário de arquivar, a conversa some da lista logo no toque em "Apagar" (o aparelho aplica a gravação; L-MSG-1, "a tela já mostra o estado final"); se o servidor recusar, ela reaparece com o Snackbar de erro (§9).
- S-MSG-9 (**aceita em 2026-12-21**, STEP-MSG-05): textos de "Apagar conversa": sucesso "Conversa apagada." (só depois da confirmação do servidor; se passarem 10 s sem resposta, só "Sem conexão com a internet."); falha "Não foi possível apagar a conversa. Tente de novo.".
- S-MSG-10 (**aceita em 2026-12-21**, STEP-MSG-05): "Apagar conversa" no "Mais opções" (…) do chat aparece só quando o resumo da minha conversa existe, inclusive em chat somente leitura ou com bloqueio.
- S-MSG-11 (**aceita em 2026-12-21**, STEP-MSG-05): depois de apagar pelo "Mais opções" (…) do chat, o app volta para a tela anterior, onde aparece o Snackbar.
- Nota de dados aceita (STEP-MSG-05, `data-architect-nosql-senior`, [write-sets W19](../../data-model/write-sets.md)): o dono poderia remover o próprio `clearedAt` (a validação não roda em exclusão); isso só revela o próprio histórico, e o app nunca faz isso. Regras do banco sem mudança.
- S-MSG-5 (**confirmada em 2026-12-21**, Q-MSG-5 = A): o item "Arquivadas" aparece só quando há ao menos 1 conversa arquivada (BR-MSG-008; desde a Q-MSG-8 = A, sem o total "(n)").
- S-MSG-12 (**aceita em 2026-12-26**, STEP-MSG-02, com a aprovação do teste do dono): quando o servidor recusa uma edição, o texto do aviso depende do horário do servidor: se já passaram os 15 min (BR-MSG-001), "O prazo para esta ação expirou." (Q-DM-9 = A); senão, o texto neutro de falha de envio já usado no app.
- S-MSG-13 (**aceita em 2026-12-26**, STEP-MSG-02): enquanto o app ainda carrega se o chat é somente leitura (BR-MSG-013), "Editar" não aparece no menu.

## 13. Ordem de implementação

> Agentes: **BA** = `business-analyst-senior` · **DADOS** = `data-architect-nosql-senior` · **UI** = `ui-designer-senior` · **MOB** = `dev-mobile-senior`.
> **RG** = entrar → abas (Conversas, Contatos, Pedidos, Conta) → abrir um chat → enviar mensagem → sair, no Android e no iOS. **DM-11** = passo 11 do [data-model §11](../../data-model/README.md) (W14 a W19 em [write-sets](../../data-model/write-sets.md)). Ordem entre funcionalidades: [índice §4.3](../README.md#43-ordem-de-implementação-da-fase-3).
> Regras do banco e app do mesmo passo são publicados juntos. Rollback padrão: reverter o commit do passo e, se ele mudou `database.rules.json`, publicar a versão anterior das regras.
> **Design:** desenhado na rodada do STEP-DSG-10 de 2026-12-21 (design-refresh, decisões D41 e D42; screens.md). Antes, ainda não existia para MSG. O UI revisa cada parte no passo: menu da mensagem (segurar), modo de edição no composer e "(editada)", balão "Mensagem apagada", deslizar/segurar em Conversas, item "Arquivadas (n)" e a lista de arquivadas, confirmação de apagar conversa (BR-DSG-004).
> **Já pronto no banco:** `archivedAt` e `clearedAt` em `conversations` existem nas regras desde o STEP-GRP-02 (DM-4). Os passos de arquivar e apagar conversa só conferem e completam os testes.

| ID | Título | Escopo | Depende de | Agentes | Status |
|---|---|---|---|---|---|
| STEP-MSG-01 | Menu da mensagem: Copiar e Apagar para mim | FR-MSG-001, FR-MSG-004, BR-MSG-007 (menu por tipo), BR-MSG-009, BR-MSG-011, BR-MSG-012 (segurar), BR-DSG-004, S-MSG-3, §11; DM-11 (`hiddenMessages`, W16) | Fase 2 concluída | DADOS, UI, MOB | **Concluído** em 2026-12-21 (PR #64: 7e49c04 docs, f69bd4a feat, merge 0231e60) |
| STEP-MSG-02 | Editar (1:1 e grupo) | FR-MSG-002, BR-MSG-001, BR-MSG-002, BR-MSG-006, BR-MSG-007, §9; DM-11 (W14) | STEP-MSG-01; STEP-GRP-03 | DADOS, UI, MOB | **Concluído** em 2026-12-26 (PR #70: 3e337b9 docs, b421ac1 feat, merge 7c91ac9; teste manual do dono aprovado; regras publicadas em `teams-fc3ac`) |
| STEP-MSG-03 | Apagar para todos, com a imagem (1:1 e grupo) | FR-MSG-003, BR-MSG-003, BR-MSG-006, BR-MSG-007, BR-MSG-013, BR-MSG-014, BR-ATT-004, §9 (P-MSG-D3); DM-11 (W15, premissa V7) | STEP-MSG-02 (mesmas regras de `messages`) | DADOS, UI, MOB | **Concluído** em 2026-12-27 (onda 16, PR #71: 2cbd8ef docs, 49f1b68 feat, merge e662f94; teste manual do dono aprovado; regras publicadas em `teams-fc3ac` em 2026-12-26) |
| STEP-MSG-04 | Arquivar e desarquivar conversa | FR-MSG-005, BR-MSG-004, BR-MSG-008, BR-MSG-010, BR-MSG-012, BR-SRC-006, BR-PSH-002 (sem aviso de arquivadas, D-MSG-1), S-MSG-5; W18 | Fase 2 concluída | DADOS, UI, MOB | **Concluído** em 2026-12-21 (PR #65: b623d7c docs, b987cfb feat, merge 39c44f0) |
| STEP-MSG-05 | Apagar conversa | FR-MSG-006, BR-MSG-005, BR-SRC-007; W19 | STEP-MSG-04 (mesmo menu da aba Conversas) | DADOS (só conferir), UI, MOB | **Concluído** em 2026-12-21 (PR #66: 461ad0a docs, c228867 feat, merge c4f841d) |

### STEP-MSG-01 — Menu da mensagem: Copiar e Apagar para mim

- **Escopo:** segurar uma mensagem **enviada** (minha ou do outro) abre o menu; a mensagem em "falhou" continua com o menu do DLV e a "enviando" não tem menu. "Copiar" (FR-MSG-001): texto ou legenda para a área de transferência + "Copiado"; não aparece em imagem sem legenda. "Apagar" → "Apagar para mim" com confirmação (BR-DSG-004): grava `hiddenMessages/{eu}/{chatId}/{id}` (W16) e a mensagem some só para mim, de forma permanente (FR-MSG-004), também da busca nas mensagens carregadas. Prévia em Conversas quando a escondida é a última: sem texto até a próxima mensagem (BR-MSG-009). Sem conexão no toque: "Sem conexão com a internet." e nada muda (S-MSG-3). Mensagem de sistema (existe a partir do STEP-GRP-03): só "Apagar para mim" (BR-MSG-007), entregue pelo STEP-GRP-03. Menu acessível por leitor de tela (ações na bolha, §11). "Editar" e "Apagar para todos" entram nos STEP-MSG-02 e 03.
- **Dados (DM-11, parte):** regra de `hiddenMessages` (só o dono lê e grava; valor `true`), testes, Zod. A leitura das mensagens escondidas é uma assinatura por conversa aberta. **Para o DADOS:** a BR-MSG-009 exige que a aba Conversas saiba, para cada conversa, se a última mensagem do resumo foi escondida por mim (sem ler `messages`); escolher como (por exemplo, marca no próprio resumo gravada no W16, ou leitura de `hiddenMessages/{eu}`) e atualizar o data-model.
- **Depende de:** fase 2 concluída. Independente de grupos (vale igual em grupo).
- **Agentes:** DADOS, UI (menu, confirmação), MOB.
- **O que deve continuar funcionando:** RG; menu de mensagem que falhou ("Tentar de novo", "Apagar", "Cancelar", DLV-02); tocar na imagem abre o visualizador (ATT); carregar mais antigas e "Novas mensagens" (HIS); busca nas mensagens carregadas (SRC-03).
- **Como verificar:** testes unitários (opções do menu por tipo e estado; filtro das escondidas); testes de regras (outro usuário não lê nem grava meu `hiddenMessages`); teste manual no Android e no iOS: copiar texto e legenda, apagar para mim (o outro continua vendo), apagar a última (prévia sem texto até a próxima, BR-MSG-009), sem conexão (nada muda), leitor de tela.
- **Riscos e rollback:** o gesto de segurar não pode atrapalhar o toque na imagem nem a rolagem; rollback padrão.

### STEP-MSG-02 — Editar

- **Escopo:** "Editar" no menu só para minha mensagem de **texto** enviada há menos de 15 minutos (BR-MSG-001, BR-MSG-007; imagem, legenda e sistema sem "Editar"); o composer entra em modo de edição preenchido; enviar grava W14 (`text` 1 a 1000 e `editedAt` do servidor, BR-MSG-002); texto vazio ou igual ao original não grava; balão com "(editada)" para todos; se é a última mensagem, a prévia em Conversas muda para todos os participantes ativos, sem mudar o contador nem a ordem; busca usa o texto novo. Prazo vencido com o menu aberto → "O prazo para esta ação expirou." (§9). Mensagem em "falhou" não é editável (§9).
- **Dados (DM-11, parte):** a regra "mensagem não pode ser alterada" passa a permitir só `text` + `editedAt`, pelo autor, tipo texto, até 15 min (`now`); `«PREVIEW_OK»` aceita reescrever a prévia da última mensagem sem ser mensagem nova, nos ramos 1:1 e de grupo. Testes de abuso (outro editar, depois de 15 min, editar imagem ou sistema, mudar `createdAt`).
- **Depende de:** STEP-MSG-01 (menu); STEP-GRP-03 (ramo de grupo).
- **Agentes:** DADOS, UI (modo de edição, "(editada)"), MOB.
- **O que deve continuar funcionando:** tudo do STEP-MSG-01; envio, status e fila (DLV, ATT); contador 900/1000 no composer; texto devolvido ao sair da conta (DLV-03); prévia, contador e ordem em Conversas.
- **Como verificar:** testes unitários (prazo, texto igual ou vazio, modo de edição); testes de regras; teste manual 1:1 e em grupo: editar a última e uma antiga, tentar após 15 min, cancelar a edição, sem conexão (nada muda, S-MSG-3).
- **Riscos e rollback:** relaxar a imutabilidade de `messages` e de `«PREVIEW_OK»` é sensível (G5: texto falso no resumo do outro) → testes de abuso obrigatórios; rollback padrão.

### STEP-MSG-03 — Apagar para todos

- **Escopo:** "Apagar para todos" no menu só para minha mensagem enviada há menos de 60 minutos (BR-MSG-003); depois do prazo, só "Apagar para mim". Grava W15: o conteúdo (`text`, `image`, `editedAt`) sai do banco, ficam `senderUid`, `type`, `createdAt` e `deletedAt`; se for imagem, `attachments/{chatId}/{id}` é apagado na mesma operação (BR-ATT-004). Os dois lados (todos os membros, em grupo) veem "Mensagem apagada"; se era a última, a prévia vira "Mensagem apagada" (§9); a imagem sai do cache da sessão. Mensagens de sistema nunca têm "Apagar para todos" (BR-MSG-007, Q-MSG-1 = A); a regra do banco também recusa W15 em `type: 'system'`. O outro com a imagem aberta em tela cheia: o visualizador fecha (S-MSG-4). Com o fim deste passo, a frase "Até lá, uma imagem enviada não pode ser apagada" da BR-ATT-004 deixa de valer.
  - **Decisões de 2026-12-26 (onda 16):** conexão cai depois do toque: "Mensagem apagada" na hora, "Sem conexão com a internet." aos 10 s, conteúdo volta com o aviso de prazo se o servidor recusar (P-MSG-D3 = A, §9); sem "Apagar para todos" em chat somente leitura, recusado também pelas regras (BR-MSG-013); data, ordem e contador de não lidas não mudam (BR-MSG-014).
- **Dados (DM-11, parte):** ramo de exclusão em `messages` e `attachments` (premissa V7, rules-design §7 e §15), prévia `lastMessageType: 'deleted'`; testes (outro autor, após 60 min, mensagem de sistema, anexo apagado sem a mensagem e vice-versa).
- **Depende de:** STEP-MSG-02 (concluído; mesmas regras de `messages`, fazer em sequência); STEP-GRP-03. **Ordem da onda 16 (DADOS, rules-design §21–§22):** junto com o STEP-GRP-05, primeiro; o STEP-PRS-03 pode ser feito em paralelo, mas o STEP-MSG-03 é mergeado antes dele. Regras do STEP-MSG-03 publicadas antes ou junto com o app (o app sem as regras só falharia ao apagar).
- **Agentes:** DADOS, UI ("Mensagem apagada"), MOB.
- **O que deve continuar funcionando:** tudo do STEP-MSG-02; ver e salvar imagem (ATT-01, ATT-03); busca; leitura de imagens antigas por ex-contato (FR-ATT-006).
- **Como verificar:** testes unitários; testes de regras (V7 confirmada no emulador); teste manual 1:1 e em grupo: apagar texto e imagem, apagar a última, tentar após 60 min, o outro com a imagem aberta em tela cheia (S-MSG-4), mensagem de sistema sem "Apagar para todos".
- **Riscos e rollback:** perda de dado é definitiva (exceção à Q8, S-MSG-2): o rollback do app não traz de volta o que foi apagado; rollback padrão.

### STEP-MSG-04 — Arquivar e desarquivar

- **Escopo:** na aba Conversas, segurar o item → "Arquivar" (W18: `archivedAt` do servidor), sem gesto de deslizar; depois, "Conversa arquivada." com "Desfazer" (BR-MSG-012). Linha "Arquivadas" com contador à direita = nº de conversas arquivadas com não lidas, sem o total e sem contador com 0 (BR-MSG-010). A conversa sai da lista principal e vai para "Arquivadas", no topo da lista, que abre a lista das arquivadas com "Desarquivar". Mensagens recebidas ou enviadas por mim não desarquivam (BR-MSG-004, D-MSG-1, Q-MSG-9 = A). As arquivadas saem da lista **antes** da busca (BR-SRC-006, pendência do STEP-SRC-03). Mensagens de conversas arquivadas não geram aviso no app (BR-PSH-002, D-MSG-1). Arquivadas não contam no badge da aba Conversas (BR-MSG-008); a linha "Arquivadas" só aparece com ao menos 1 arquivada (S-MSG-5). Sem conexão no toque: nada muda (S-MSG-3). Arquivar é individual: o outro não sabe.
- **Dados:** `archivedAt` já aceito pelas regras (DM-4; só o dono grava, `=== now` ou `null`). **Com a D-MSG-1, o DADOS revisa** como o app decide se a conversa está arquivada (não mais `archivedAt` ≥ `updatedAt`) e os testes, e como o badge da aba exclui as arquivadas (BR-MSG-008).
- **Depende de:** fase 2 concluída. Independente de grupos.
- **Agentes:** DADOS (conferir), UI (gesto, item "Arquivadas", lista), MOB.
- **O que deve continuar funcionando:** RG; lista de Conversas com estados, ordem, prévia, datas, contador e badge (UNR); busca na lista e nas mensagens carregadas (SRC); avisos no app (PSH), se já existirem.
- **Como verificar:** testes unitários (filtro arquivada/não arquivada, mensagem nova não desarquiva, número da linha "Arquivadas", sem aviso de arquivada, busca); teste manual: arquivar, receber mensagem (continua arquivada, contador da linha sobe, badge da aba não muda, sem aviso), enviar mensagem numa arquivada (continua arquivada), abrir e ler (número desce), desarquivar, buscar uma mensagem de conversa arquivada (não aparece), arquivar com não lidas (sai do badge da aba e entra no contador da linha).
- **Riscos e rollback:** a regra anterior comparava `archivedAt` e `updatedAt`; com a D-MSG-1 essa comparação sai; rollback = reverter o commit (os `archivedAt` gravados são ignorados pelo app anterior).

### STEP-MSG-05 — Apagar conversa

- **Escopo:** no mesmo menu da aba Conversas (e no "Mais opções" do chat), "Apagar conversa" com a confirmação "Apagar conversa? As mensagens serão apagadas só para você." (FR-MSG-006). Grava W19 (`clearedAt` do servidor e `unreadCount = 0`; se a conversa estava arquivada, também apaga `archivedAt`, desarquivando-a, Q-MSG-10 = A); a conversa some da lista; ao abrir de novo, só mensagens com `createdAt` > `clearedAt` (BR-MSG-005), inclusive em "carregar mais antigas"; em grupo a consulta começa em max(`joinedAt`, `clearedAt` + 1); chama `forget(uid, chatId)` (BR-SRC-007). Uma mensagem nova faz a conversa reaparecer só com as novas. Vale também para conversa somente leitura e grupo de que saí (FR-GRP-003: "até apagar a conversa"): sem mensagens novas, ela não volta.
- **Dados:** `clearedAt` já aceito pelas regras (DM-4); a exigência de `startAt` nos grupos vem do STEP-GRP-03. O DADOS confere os testes e inclui `archivedAt = null` no W19 (Q-MSG-10 = A).
- **Depende de:** STEP-MSG-04 (menu da aba Conversas). Vem antes do STEP-GRP-03 (Q-F3-1 = A): o STEP-GRP-03 aplica o `clearedAt` na consulta de grupo.
- **Agentes:** DADOS (conferir), UI, MOB.
- **O que deve continuar funcionando:** tudo do STEP-MSG-04; histórico paginado (HIS), busca nas mensagens carregadas (SRC-03), contador e badge (UNR).
- **Como verificar:** testes unitários (consulta com `clearedAt`, `forget`); teste manual: apagar, receber nova mensagem (reaparece só com ela), apagar conversa somente leitura (não volta), buscar texto antigo (não aparece), em grupo.
- **Riscos e rollback:** mensagem pendente enviada por mim depois de apagar reaparece como nova (consequência da BR-MSG-005, não é erro); rollback = reverter o commit (o app anterior ignora `clearedAt` e mostra o histórico todo de novo).

## 14. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-10 | Proposta #14 aprovada. |
| 2026-12-10 | Respostas finais ("confirmo tudo"): Q16 = A: S-MSG-1 e S-MSG-2 confirmadas. Documento pronto. |
| 2026-12-10 | Revisão do modelo de dados: BA-6 confirmado (`archivedAt` em vez de `isArchived`, mesma regra); BA-10 = A (só texto é editável, BR-MSG-007). |
| 2026-12-11 | Pendências vindas da busca (STEP-SRC-03), fechado a pedido do usuário para fazer o commit: critérios novos em FR-MSG-005 (arquivada não é encontrada pela mensagem) e FR-MSG-006 (apagar conversa chama `forget(uid, chatId)`). |
| 2026-12-18 | Planejamento da fase 3 (pedido do usuário: analisar a ordem, sem implementar): adicionada a §13 "Ordem de implementação" (STEP-MSG-01 a 05); seções seguintes renumeradas (14 e 15). A exclusão do anexo em "apagar para todos" (BR-ATT-004) fica no STEP-MSG-03. Abertas Q-MSG-1 a Q-MSG-4 (com as suposições S-MSG-3 e S-MSG-4). Nenhuma regra de negócio alterada. |
| 2026-12-21 | Resposta do usuário: "todas as recomendadas". **Q-MSG-1 = A:** BR-MSG-007 ajustada (mensagem de sistema só com "Apagar para mim"); FR-MSG-001 e FR-MSG-003 com critérios novos. **Q-MSG-2 = B:** criada a BR-MSG-008 (arquivada com não lidas conta no badge; "Arquivadas (n)" = nº de conversas arquivadas). **Q-MSG-3 = B:** criada a BR-MSG-009 (prévia sem texto até a próxima mensagem). **Q-MSG-4 = A:** S-MSG-3 e S-MSG-4 confirmadas e levadas ao §9. **Q-F3-1 = A:** STEP-MSG-01, 04 e 05 antes do STEP-GRP-03; MSG-02 e 03 depois. Todos os passos desbloqueados. Nova suposição S-MSG-5 (item "Arquivadas" só com n ≥ 1), aberta a Q-MSG-5. Pendência técnica para o DADOS: como a aba Conversas sabe que a última mensagem foi escondida (STEP-MSG-01). |
| 2026-12-21 | Resposta do usuário: "aceito todas as recomendações". **Q-MSG-5 = A:** S-MSG-5 confirmada ("Arquivadas (n)" só aparece com n ≥ 1). Sem perguntas em aberto. |
| 2026-12-21 | Pergunta do `ui-designer-senior` na rodada de design de MSG (design-refresh §10, P-MSG-D1). Resposta do usuário: "todas as recomendadas". **P-MSG-D1 = C:** criada a BR-MSG-010 ("Arquivadas (n)" em negrito quando alguma arquivada tem não lidas, sem número extra). Escolhas de design informadas e aceitas sem pedido de mudança, registradas como regra: BR-MSG-011 (texto do balão não selecionável por partes; "Copiar" copia a mensagem inteira) e BR-MSG-012 (menus ao segurar, sem deslizar; "Desfazer" depois de arquivar). Fluxo do §5, FR-MSG-001, FR-MSG-005 e STEP-MSG-04 ajustados ("deslizar ou segurar" passa a "segurar"). Corrigidas aspas escapadas na linha anterior. |
| 2026-12-21 | Início do STEP-MSG-01 a pedido do usuário. Status: Em andamento (2026-12-21). Nenhuma regra alterada. |
| 2026-12-21 | **STEP-MSG-01 implementado** (menu Copiar/Apagar para mim; `hiddenMessages` e `hiddenLastMessageId` no resumo para a BR-MSG-009). Resposta do usuário: "pode fazer commit ja testei, ode abrir o PR". Situação: Implementado; teste manual do dono aprovado em 2026-12-21; regras publicadas em `teams-fc3ac` em 2026-12-21; commit em preparação. Decisões do usuário em 2026-12-21: biblioteca `expo-clipboard` para "Copiar"; S2 = falha ao ler as escondidas mostra o erro do chat com "Tentar de novo", nunca as mensagens escondidas; "Apagar" só aparece depois que o resumo da conversa carregou (§9). Limitação L-MSG-1 (conexão cai no meio do "Apagar para mim") registrada no §9, sem decisão: aberta a Q-MSG-6. |
| 2026-12-21 | **STEP-MSG-01 concluído.** PR #64 mergeado no `master` (7e49c04 docs, f69bd4a feat, merge 0231e60). Início do STEP-MSG-04 autorizado pelo usuário: Em andamento (2026-12-21). Q-MSG-6 continua aberta. Nenhuma regra alterada. |
| 2026-12-21 | **D-PSH-1 — aviso de mensagem em conversa arquivada.** Pergunta do `data-architect-nosql-senior` no STEP-MSG-04: como toda mensagem nova desarquiva a conversa (BR-MSG-004), a exclusão das arquivadas da BR-PSH-002 só afetaria a primeira mensagem. Resposta do usuário: "A": essa mensagem gera aviso no app normalmente, porque a conversa volta para a lista principal. BR-PSH-002 reescrita (sem exclusão de arquivadas); referências em PSH §13, MSG STEP-MSG-04 e índice §4.3 ajustadas. |
| 2026-12-21 | **Q-MSG-6 = A.** Resposta do usuário: "sim, vale para as duas". A limitação L-MSG-1 é aceita como exceção da S-MSG-3: se a conexão cair entre a conferência e a resposta, a gravação fica na fila do Firebase, a tela já mostra o estado final, aos 10 s aparece "Sem conexão com a internet." e a gravação é aplicada quando a conexão volta. Aplicada pela analista também a arquivar, desarquivar ("Desfazer") e apagar conversa (mesmo padrão, sem prazo); não aplicada a editar e apagar para todos, cujo prazo é conferido na chegada (a tratar nos STEP-MSG-02 e 03). S-MSG-3 e §9 atualizados. Sem perguntas em aberto. |
| 2026-12-21 | **D-MSG-1 — conversa arquivada continua arquivada.** Pedido do usuário durante o STEP-MSG-04 (já implementado, sem commit nem teste do dono): "Se a conversa estiver arquivada, e eu receber uma mensagem na ocnvertsa arquivada, quero que a conversa continue arquivada, mas apareca um numero indicando na linha de arquivada indicando a quantidade de ocnversas arquivadas que tem mensagens. Mensagens arquivadas tambem não enviam push notifications." BR-MSG-004 reescrita (mensagem recebida não desarquiva); BR-MSG-010 reescrita (linha "Arquivadas" com o nº de conversas arquivadas com não lidas; substitui a P-MSG-D1 = C); BR-MSG-008 em revisão; BR-PSH-002 volta a excluir arquivadas (substitui a D-PSH-1). Glossário, §5, FR-MSG-005, §8 e STEP-MSG-04 ajustados. Abertas Q-MSG-7 (badge da aba), Q-MSG-8 (formato da linha), Q-MSG-9 (mensagem enviada por mim), Q-MSG-10 (apagar conversa arquivada). |
| 2026-12-21 | **Q-MSG-7 a Q-MSG-10 = A.** Resposta do usuário: "7A 8A 9A 10A". BR-MSG-008 reescrita (arquivadas não contam no badge da aba; exceção à BR-UNR-003; substitui a Q-MSG-2 = B). BR-MSG-010 com o formato final (só "Arquivadas" + contador à direita = nº de conversas arquivadas com não lidas; sem contador com 0; "têm mensagens" = "têm mensagens não lidas"). BR-MSG-004: mensagem enviada por mim também não desarquiva. BR-MSG-005 e FR-MSG-006: apagar conversa também desarquiva. STEP-MSG-04: ajuste em andamento; STEP-MSG-05 com `archivedAt = null` no W19. Sem perguntas em aberto. |
| 2026-12-21 | **STEP-MSG-04 ajustado à D-MSG-1 e testado.** Resposta do usuário: "ja testei pode abrir o PR". Situação: Implementado (regra D-MSG-1); teste manual do dono aprovado em 2026-12-21; sem mudança de regras do banco (só testes de regras); commit em preparação. Suposições do desenvolvimento aceitas: S-MSG-6 (textos de falha ao arquivar/desarquivar) e S-MSG-7 ("Desfazer" com sucesso sem novo Snackbar), registradas na §9 e na §12. |
| 2026-12-21 | **STEP-MSG-04 concluído; início do STEP-MSG-05.** PR #65 mergeado no `master` (b623d7c docs, b987cfb feat, merge 39c44f0). O usuário autorizou começar o STEP-MSG-05 ("sim"): Em andamento (2026-12-21). Nenhuma regra alterada. |
| 2026-12-21 | **STEP-MSG-05 implementado e testado.** Resposta do usuário: "funcionou pode fazer o commit". Situação: Implementado; teste manual do dono aprovado em 2026-12-21; sem mudança de regras do banco (só testes de regras); commit em preparação. Testes automáticos: 1226 unitários e 298 de regras passando, typecheck e lint ok. Suposições do desenvolvimento aceitas com a aprovação do teste: S-MSG-8 (a conversa some da lista no toque; reaparece se o servidor recusar), S-MSG-9 (textos "Conversa apagada." e "Não foi possível apagar a conversa. Tente de novo."), S-MSG-10 ("Apagar conversa" no "…" do chat só com resumo existente) e S-MSG-11 (volta para a tela anterior), registradas na §9 e na §12. Nota de dados aceita: o dono poderia remover o próprio `clearedAt` (W19); só revela o próprio histórico, o app nunca faz isso; regras sem mudança. A consulta de grupo com max(`joinedAt`, `clearedAt` + 1) continua no STEP-GRP-03. Nenhuma regra de negócio alterada. |
| 2026-12-25 | **STEP-MSG-05 concluído.** PR #66 mergeado no `master` (461ad0a docs, c228867 feat, merge c4f841d). Próximo passo da fase 3 autorizado pelo usuário: STEP-GRP-03 (antes do STEP-MSG-02 e do STEP-MSG-03, Q-F3-1 = A); ele aplica o `clearedAt` na consulta de grupo. Nenhuma regra alterada. |
| 2026-12-26 | **Início do STEP-MSG-02.** STEP-GRP-03 mergeado (PR #69, merge 06afb47; teste manual do dono pendente). O usuário autorizou a onda 15 em paralelo (STEP-GRP-04, STEP-MSG-02, STEP-PRS-02): Em andamento (2026-12-26). Aberta a Q-MSG-11 (editar em chat somente leitura). Nenhuma regra alterada. |
| 2026-12-26 | **Respostas da onda 15 (MSG).** Resposta do usuário: "todas recomendadas". **Q-MSG-11 / P-MSG-D2 = A:** criada a BR-MSG-013 (sem "Editar" em chat somente leitura, regras também recusam; vale depois para "Apagar para todos" no STEP-MSG-03). **Q-DM-9 = A:** edição aparece na hora; se o servidor recusar quando a conexão voltar, volta ao original com "O prazo para esta ação expirou." (FR-MSG-002, §9). **P-PRS-D3 = A:** editar não envia "digitando" (FR-MSG-002; também no FR-PRS-002). Sem perguntas em aberto. |
| 2026-12-26 | **STEP-MSG-02 implementado e testado.** Resposta do usuário: "testei tudo, pode fazer o commit e abrir o PR das alterações" (teste conjunto da onda 15 no emulador). Situação: Implementado; teste manual do dono aprovado em 2026-12-26; regras ainda não publicadas no projeto real; PR em preparação. Suposições aceitas: S-MSG-12 (texto da recusa pelo horário do servidor) e S-MSG-13 ("Editar" oculto enquanto carrega o acesso). Nenhuma regra de negócio alterada. |
| 2026-12-26 | **STEP-MSG-02 concluído.** PR #70 mergeado no `master` (3e337b9 docs, b421ac1 feat, merge 7c91ac9); teste manual do dono aprovado; regras da onda 15 conferidas no ar em `teams-fc3ac` (iguais ao `master`). Nenhuma regra de negócio alterada. |
| 2026-12-26 | **Respostas da onda 16 (MSG).** Resposta do usuário: "aceito recomendadas". **P-MSG-D3 = A:** "Apagar para todos" com a conexão caindo depois do toque segue o padrão da edição (FR-MSG-003, §9, S-MSG-3 completada). Suposições do design e do DADOS confirmadas: apagar para todos não muda data, ordem nem contador de não lidas (nova BR-MSG-014). STEP-MSG-03 atualizado (decisões e ordem da onda 16). Sem perguntas em aberto. |
| 2026-12-27 | **STEP-MSG-03 concluído.** PR #71 mergeado no `master` (2cbd8ef docs, 49f1b68 feat, merge e662f94), junto com o STEP-GRP-05; teste manual do dono aprovado; regras do STEP-MSG-03 publicadas em `teams-fc3ac` em 2026-12-26 e conferidas iguais ao `master`. Limitação aceita: L-MSG-2 (mensagem não final apagada para todos por outra pessoa com o meu chat fechado continua na busca até eu abrir o chat, §9). Todos os passos de MSG concluídos. Nenhuma regra de negócio alterada. |

## 15. Perguntas em aberto

Nenhuma. Q-MSG-1 a Q-MSG-4 respondidas em 2026-12-21; Q-MSG-5 a Q-MSG-10 respondidas no mesmo dia (§14).

- **Q-MSG-11 (respondida em 2026-12-26: A, BR-MSG-013).** "Editar" em chat somente leitura (contato desfeito ou bloqueio no 1:1, ou grupo de que saí ou fui removido), para minha mensagem de texto com menos de 15 min: **A)** "Editar" não aparece; o menu fica igual ao do STEP-MSG-01 (Copiar, Apagar para mim); **B)** aparece e a edição é aceita. Recomendada: **A**, porque quem não pode enviar também não deve mudar o que os outros leem; no grupo, quem saiu já não atualiza o resumo dos membros ativos (W14). A mesma resposta vale para "Apagar para todos" no STEP-MSG-03.
- **P-MSG-D3 (respondida em 2026-12-26: A, FR-MSG-003, §9).** "Apagar para todos" quando a conexão cai depois do toque: **A)** como a edição (apagada na hora, aviso aos 10 s, conteúdo volta se o servidor recusar); **B)** estado "Apagando…" até a confirmação.
