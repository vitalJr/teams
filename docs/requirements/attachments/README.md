# Envio de imagens

> Proposta aprovada: **#15**, **reduzida** pela Q2 = B (sem Storage). Prefixo de IDs: `ATT`. Fase: **3**.
> Status: **Funcionalidade concluída: todos os passos (STEP-ATT-01 a 03) no `master`. STEP-ATT-01: PR #59, commit cc04f9a. STEP-ATT-02 e STEP-ATT-03: juntos no PR #60 (commit 7b64aeb, merge 17c4520); teste manual do dono aprovado em 2026-12-18. Correção do rótulo de status do visualizador: PR #61 (commit b475811).** Q-ATT-1 = A e Q-ATT-2 = B respondidas em 2026-12-18; S-ATT-2 a S-ATT-5 aceitas sem objeção.
> **2026-12-18:** documento conferido contra o código atual (fases 1 e 2 concluídas). Acrescentados: §13 "Ordem de implementação" (STEP-ATT-01 a 03; seções renumeradas para 15), FR-ATT-004 a FR-ATT-006, BR-ATT-007 a BR-ATT-012, S-ATT-2 a S-ATT-5 e as perguntas Q-ATT-1 e Q-ATT-2. BR-ATT-004 ajustada (a parte de "apagar para todos" só vale quando a MSG existir).

## 1. Visão geral

**Restrição.** Sem o Firebase Storage (pago), arquivos só podem ser guardados no próprio Realtime Database, como texto (base64). Por isso, documentos, áudio e vídeo ficam fora do escopo, e as imagens são fortemente comprimidas.
**Objetivo.** Enviar fotos nas conversas sem custo.
**Sucesso.**
- A foto aparece para o outro participante em até 5 s em 4G.
- A miniatura aparece na hora, junto com a mensagem.

## 2. Glossário

| Termo | Significado |
|---|---|
| Miniatura | Versão de 64 px, até 4 KB, gravada junto com a mensagem. |
| Imagem completa | Versão de até 1024 px no lado maior, até 150 KB, gravada num caminho separado e baixada só ao tocar. |
| Legenda | Texto opcional da mensagem de imagem, com as mesmas regras do texto de uma mensagem comum. |
| Mensagem de imagem | Mensagem com `type: 'image'`: miniatura, dimensões e legenda opcional. |

## 3. Usuários e permissões

Só os participantes do chat gravam e leem as imagens (as mesmas regras das mensagens). Quem não pode enviar texto numa conversa (somente leitura, bloqueio, conta excluída) também não pode enviar imagem (BR-ATT-009).

## 4. Escopo

**Inclui:** foto da galeria ou da câmera; legenda opcional; miniatura no chat; tela cheia com zoom; salvar no aparelho; status de envio, nova tentativa e envio sem conexão como no texto; prévia "Foto" em Conversas; legenda incluída na busca.
**Fora do escopo:** documentos, áudio, vídeo, GIF animado; mais de 1 imagem por mensagem; cancelar no meio (o envio é rápido; se falhar, vira "falhou"); cortar, girar ou desenhar na imagem antes de enviar; encaminhar imagem; imagens em grupos (entram com os passos de grupos, §13); editar a legenda (BR-MSG-007).

## 5. Fluxos

1. No chat, tocar no clipe → "Câmera" ou "Galeria".
2. Prévia com legenda.
3. Tocar em enviar. O app comprime a imagem e grava, numa única operação, a mensagem (com a miniatura) e a imagem completa.
4. O outro participante vê a miniatura; ao tocar, a imagem completa é baixada.

**Alternativos:**
- Sem permissão de câmera ou galeria → explicação + "Abrir ajustes" (§9).
- Cancelar na prévia → volta ao chat sem enviar nada.
- Sem conexão → a mensagem fica "enviando", é guardada na memória do app e sai quando a conexão volta, na ordem (BR-ATT-007).
- Falha → "falhou", com "Tentar de novo" e "Apagar" (FR-ATT-004).

## 6. Requisitos funcionais

**FR-ATT-001 — Enviar imagem** (BR-ATT-001 a BR-ATT-003, BR-ATT-005, BR-ATT-006) — *STEP-ATT-02.*
- Dado uma foto, quando envio, então ela aparece para os dois como miniatura, com a legenda, se houver.
- Dado que, mesmo comprimida, a imagem passa de 150 KB, então vejo "Não foi possível enviar esta imagem. Escolha outra." e nada é enviado.
- Dado que o envio falha, então a mensagem fica "falhou" com "Tentar de novo" ([`message-delivery-status`](../message-delivery-status/README.md)).
- Dado que estou na prévia, quando toco em "Cancelar", então nada é gravado e volto ao chat.
- Dado uma legenda só com espaços, quando envio, então a imagem vai sem legenda (BR-ATT-005).
- Dado "olha isso" digitado no campo, quando toco no clipe e escolho uma foto, então a prévia abre com a legenda "olha isso" e o campo do chat fica vazio (BR-ATT-012).
- Dado essa prévia, quando toco em "Cancelar", então "olha isso" volta ao campo do chat e a legenda é descartada; quando envio, então o campo do chat continua vazio (BR-ATT-012).
- Dado "olha isso" no campo, quando toco no clipe e cancelo a câmera ou a galeria, então o texto continua no campo (BR-ATT-012).
- Dado "olha isso" levado para a legenda, quando a imagem é recusada por tamanho, então a prévia fecha e "olha isso" volta ao campo (BR-ATT-012).

**FR-ATT-002 — Ver imagem** — *STEP-ATT-01.*
- Dado uma miniatura, quando toco, então a imagem completa é baixada (com indicador de carregamento) e abre em tela cheia com zoom.
- Dado que o download falha, então vejo "Não foi possível carregar a imagem. Tocar para tentar de novo."
- Dado que já baixei a imagem nesta sessão, quando toco de novo, então ela abre sem novo download (BR-ATT-010).
- Dado uma imagem que eu enviei nesta sessão, então o balão mostra a imagem local, sem download (BR-ATT-010).

**FR-ATT-003 — Prévia em Conversas** — *STEP-ATT-01.*
- Dado que a última mensagem é uma imagem, então a prévia mostra "Foto" com um ícone, ou a legenda; se a imagem é minha, "Você: Foto" ou "Você: {legenda}".

**FR-ATT-004 — Status, falha e envio sem conexão** (BR-ATT-007) — *STEP-ATT-02.*
- Dado que envio uma imagem, então o balão aparece na hora com a imagem local e o status "enviando", e passa a "enviada" quando o servidor confirma.
- Dado que não há confirmação em 15 s, então o balão passa a "falhou" (S-ATT-2) e o toque oferece as mesmas opções do texto (BR-DLV-010, BR-DLV-011).
- Dado que estou sem conexão com uma imagem e um texto guardados, nessa ordem, quando a conexão volta, então o contato recebe a imagem e depois o texto.
- Dado que toco em "Apagar" numa imagem que não saiu do aparelho, então ela some e nunca chega ao contato.
- Dado que saí da conta com uma imagem pendente com legenda "praia" como última pendente da conversa X, quando entro de novo e abro X, então o campo contém "praia", nenhuma imagem é enviada e nenhum aviso aparece (BR-ATT-008).
- Dado que a última pendente de X era uma imagem sem legenda, quando abro X depois de entrar de novo, então o campo fica vazio e nenhuma pendente anterior volta (BR-ATT-008).
- Dado que a imagem pendente chegou ao servidor antes da saída, quando abro X, então nada é devolvido ao campo (BR-ATT-008, BR-DLV-008).

**FR-ATT-005 — Salvar no aparelho** — *STEP-ATT-03.*
- Dado a imagem aberta em tela cheia, quando toco em "Salvar no aparelho", então ela é salva na galeria e vejo "Imagem salva.".
- Dado que a permissão de salvar foi negada, então vejo "Permita o acesso às fotos para salvar a imagem." com a ação "Abrir ajustes"; nada é salvo.
- Dado que salvar falha por outro motivo, então vejo "Não foi possível salvar a imagem. Tente novamente.".
- Avisos (2026-12-18): aparecem num Snackbar dentro do `ImageViewer`. O aviso de permissão negada fica até eu fechá-lo; "Imagem salva." e o erro genérico somem depois de cerca de 4 s.
- Dado que volto dos ajustes com a permissão dada, então o aviso de permissão some e nada é salvo sozinho; para salvar, toco de novo em "Salvar no aparelho".

**FR-ATT-006 — Imagem em conversa somente leitura ou bloqueada** (BR-ATT-009) — *STEP-ATT-01 (ver) e STEP-ATT-02 (enviar).*
- Dado uma conversa somente leitura ou com bloqueio, então o clipe não aparece (o composer inteiro já fica oculto) e as imagens antigas continuam visíveis e baixáveis.
- Dado que a conversa vira somente leitura com a prévia aberta, quando envio, então a mensagem fica "falhou" com o mesmo motivo do texto (FR-CON-001).

## 7. Regras de negócio

- **BR-ATT-001.** Só imagens. O app converte tudo para JPEG antes de gravar.
- **BR-ATT-002.** Imagem completa: no máximo 1024 px no lado maior e 150 KB (texto de até 200.000 caracteres). Miniatura: 64 px e até 4 KB (até 6.000 caracteres). As regras rejeitam valores maiores ou fora do formato `data:image/jpeg;base64,`.
- **BR-ATT-003.** A mensagem e a imagem completa são gravadas numa única operação. Não existe mensagem sem imagem, nem imagem sem mensagem.
- **BR-ATT-004.** As imagens seguem as regras das mensagens: são mantidas após a exclusão da conta do autor (Q8) e, **quando "apagar para todos" existir** ([message-and-conversation-management](../message-and-conversation-management/README.md), fase 3), removidas junto com a mensagem. Até lá, uma imagem enviada não pode ser apagada.
- **BR-ATT-005.** A legenda é opcional, com até 1000 caracteres, contados como no texto das mensagens (unidades UTF-16; um emoji conta 2 ou mais; ver L-DLV-4 em [message-delivery-status](../message-delivery-status/README.md) §11). Espaços nas pontas são removidos; legenda só com espaços = sem legenda. Exemplo: "  " → imagem sem legenda; " oi " → "oi".
- **BR-ATT-006.** A mensagem guarda a largura e a altura da imagem completa (`image.width`, `image.height`, inteiros de 1 a 1024), depois da compressão. A bolha é desenhada desde o início na proporção certa, sem "pular" quando a imagem carrega. Exemplo: foto de 1024×768 → bolha na proporção 4:3, com largura máxima definida pelo design.
- **BR-ATT-007.** Imagens seguem o status de envio do texto (FR-DLV-001 a FR-DLV-004, BR-DLV-001 a BR-DLV-004, BR-DLV-010, BR-DLV-011): id definitivo criado no aparelho, prazo de 15 s para "falhou", fila na memória sem conexão, na ordem, junto com os textos. Exemplo: "a" (texto), foto, "b" (texto) sem conexão → chegam "a", foto, "b".
- **BR-ATT-008.** (Q-ATT-1 = A) Ao sair da conta, imagens pendentes não são enviadas depois (BR-DLV-005) e a imagem nunca é guardada para depois. Vale a BR-DLV-006: só a última pendente de cada conversa conta. Se ela for uma imagem com legenda, a legenda volta ao campo como texto devolvido, com as mesmas regras do texto (BR-DLV-006 a BR-DLV-009: só na memória, só para a mesma conta, conferência no servidor por id, descartada em conversa somente leitura). Se for uma imagem sem legenda, nada volta. Exemplos: pendentes "oi" e depois foto com "praia" → volta "praia"; pendentes foto com "praia" e depois "oi" → volta "oi"; pendentes "oi" e depois foto sem legenda → nada volta.
- **BR-ATT-009.** O clipe só aparece onde o composer aparece. As regras do banco negam a mensagem de imagem nos mesmos casos em que negam o texto (contato desfeito, bloqueio, conta excluída).
- **BR-ATT-010.** A imagem completa baixada, ou enviada por mim, fica na memória do app até ele ser fechado ou até eu sair da conta. Nada é guardado no aparelho, exceto pelo "Salvar no aparelho". Exemplo: abro a mesma foto 3 vezes na sessão → 1 download.
- **BR-ATT-011.** Na lista de Conversas, a busca usa o texto exibido na prévia (BR-SRC-001): "Foto" para imagem sem legenda, ou a legenda. Na busca pelas mensagens carregadas (STEP-SRC-03), a legenda é pesquisada como um texto; imagem sem legenda não é encontrada. Exemplo: legenda "praia de domingo" → buscar "praia" encontra a conversa.
- **BR-ATT-012.** (Q-ATT-2 = B) Ao abrir a prévia, o texto do campo do chat (inclusive um texto devolvido pela BR-DLV-006) passa a ser a legenda inicial, sem mudanças, e o campo fica vazio. Se a prévia fechar sem enviar ("Cancelar" ou imagem recusada por tamanho), a legenda atual volta ao campo. Se a câmera ou a galeria for cancelada antes da prévia, o texto não sai do campo. Ao enviar, o campo continua vazio. Exemplo: campo "olha isso" → legenda "olha isso"; edito para "olha isso!" e cancelo → o campo fica "olha isso!".

## 8. Dados

| Caminho | Mudança |
|---|---|
| `messages/{chatId}/{id}` | Novo `type: 'image'` e campo `image`: `{ thumbnail, width, height }`. `text` passa a ser opcional quando há imagem (legenda). |
| `attachments/{chatId}/{messageId}` (novo) | Texto base64 da imagem completa. Mesmas permissões de leitura de `messages`, só por id. Gravação só junto com a mensagem e só pelo autor. |
| `conversations/{uid}/{chatId}` | `lastMessageType: 'image'`; `lastMessage` = legenda, ou `''` sem legenda. |

Detalhes técnicos: [data-model](../../data-model/README.md) (passo 12, W13 em [write-sets](../../data-model/write-sets.md), [rules-design](../../data-model/rules-design.md)).

**Conferência com o código atual (2026-12-18), a resolver pelo DADOS no STEP-ATT-01:**
- `database.rules.json` aceita só `type === 'text'` e exige `text` com 1 a 1000 caracteres; não há nó `attachments`.
- A regra do resumo exige `lastMessage === texto da mensagem`; para imagem sem legenda a mensagem não tem `text` e o resumo grava `''`, então a comparação precisa tratar esse caso.
- Leitura do app: `MessageSchema` já aceita tipos desconhecidos e o balão mostra "Mensagem não suportada nesta versão."; `ConversationSchema` já tem `lastMessageType`. Não há dados antigos de imagem (nenhum app gravou), então não há migração.

**Riscos (aceitos para um portfólio):**
- Espaço: o plano Spark tem 1 GB, o que dá cerca de 4.900 imagens completas.
- Download: são 10 GB/mês, e cada imagem completa só é baixada quando alguém toca nela.
- As regras não conseguem validar se o conteúdo é de fato uma imagem; o abuso fica restrito às próprias conversas.
- A qualidade das imagens é limitada (1024 px).
- Abrir um chat com muitas imagens baixa até 6.000 caracteres por miniatura (página de 50 mensagens: até ~300 KB a mais).

## 9. Erros e casos-limite

| Caso | Comportamento |
|---|---|
| Sem permissão de câmera ou galeria | Explicação + "Abrir ajustes" (textos do STEP-PRF-02: "Permita o acesso à câmera para tirar uma foto." / "Permita o acesso às fotos para escolher uma imagem."). |
| Câmera ou galeria cancelada | Volta ao chat, sem prévia e sem aviso. |
| Imagem que não pode ser lida ou convertida | "Não foi possível enviar esta imagem. Escolha outra.", nada é enviado. |
| Cota do Firebase atingida | O envio falha com "Não foi possível enviar." O dono do projeto vê o aviso no console do Firebase. |
| Imagem de mensagem "apagada para todos" | Removida das duas partes; aparece "Mensagem apagada" (quando a MSG existir, BR-ATT-004). |
| Download da imagem completa falha ou não existe | "Não foi possível carregar a imagem. Tocar para tentar de novo." |
| Miniatura ou dimensões inválidas lidas do banco | O balão mostra "Mensagem não suportada nesta versão." (como hoje), sem travar a lista. |
| Permissão de salvar negada | "Permita o acesso às fotos para salvar a imagem." + "Abrir ajustes", num Snackbar no `ImageViewer` que fica até ser fechado; ao voltar dos ajustes com a permissão dada, o aviso some e nada é salvo sozinho (FR-ATT-005). |
| Sair da conta com imagem pendente | A imagem não é enviada; se era a última pendente e tinha legenda, a legenda volta ao campo (BR-ATT-008). |
| Cancelar a prévia com texto levado do campo | A legenda atual volta ao campo do chat (BR-ATT-012). |
| Conversa vira somente leitura durante o envio | "falhou" com o motivo do texto (FR-ATT-006). |

## 10. Integrações

`expo-image-picker` e `expo-image-manipulator` (já instalados no STEP-PRF-02, reaproveitados) e `expo-media-library` (novo, STEP-ATT-03; incluído no Expo Go, permissão só de gravação). Zoom (STEP-ATT-01, confirmado no código): feito só com `Animated` e `PanResponder` do próprio React Native (`useZoomGesture`, `src/lib/image-zoom.ts`), sem `react-native-gesture-handler` nem `react-native-reanimated` e sem biblioteca nova. Realtime Database. Custo zero.

## 11. Requisitos não funcionais

- Imagens acessíveis por leitor de tela: a legenda ou "Foto enviada por {nome}".
- O histórico paginado ([`message-history`](../message-history/README.md)) não baixa as imagens completas, só as miniaturas.
- Compressão no aparelho em até 3 s para uma foto de 12 MP num aparelho intermediário.
- Funciona no Expo Go, no Android e no iOS, com tema claro e escuro.

## 12. Suposições

- S-ATT-1 (alterada em 2026-12-10, BA-9): imagem completa de até 150 KB / 1024 px, e miniatura de até 4 KB.
- S-ATT-2 (2026-12-18, aceita sem objeção): o prazo para "falhou" é o mesmo do texto (15 s, S-DLV-2). Uma imagem de 150 KB leva menos de 5 s em 4G, e a imagem continua sendo enviada depois de marcada como "falhou" (BR-DLV-004).
- S-ATT-3 (2026-12-18, aceita sem objeção): sem cortar, girar ou editar na prévia; a imagem vai como foi escolhida, só comprimida.
- S-ATT-4 (2026-12-18, aceita sem objeção): a imagem baixada fica só na memória da sessão (BR-ATT-010), como já previsto no design (screens.md §17).
- S-ATT-5 (2026-12-18, aceita sem objeção): a legenda entra na busca (BR-ATT-011).

## 13. Ordem de implementação

> Agentes: **BA** = `business-analyst-senior` · **DADOS** = `data-architect-nosql-senior` · **UI** = `ui-designer-senior` · **MOB** = `dev-mobile-senior`.
> **RG** = entrar → abas (Conversas, Contatos, Pedidos, Conta) → abrir um chat → enviar mensagem → sair, no Android e no iOS. **DM-12** = passo 12 do [data-model §11](../../data-model/README.md). Ordem entre funcionalidades: [índice §4.3](../README.md#43-ordem-de-implementação-da-fase-3).
> Regras do banco e app do mesmo passo são publicados juntos. Rollback padrão: reverter o commit do passo e, se ele mudou `database.rules.json`, publicar a versão anterior das regras.
> Design já existe: [components.md](../../design/design-refresh/components.md) (`ImageBubble`, `ImageViewer`, `ImageSendPreview`) e [screens.md §17](../../design/design-refresh/screens.md). A UI revisa o visual dentro de cada passo.

| ID | Título | Escopo | Depende de | Agentes | Status |
|---|---|---|---|---|---|
| STEP-ATT-01 | Receber e ver imagens (banco pronto, envio ainda oculto) | FR-ATT-002, FR-ATT-003, FR-ATT-006 (ver), BR-ATT-002 a BR-ATT-004, BR-ATT-006, BR-ATT-010, BR-ATT-011; DM-12 | Fase 2 concluída | DADOS, UI, MOB | **Concluído** (2026-12-18; PR #59, commit cc04f9a, no `master`; teste manual do dono aprovado em 2026-12-18) |
| STEP-ATT-02 | Enviar imagem | FR-ATT-001, FR-ATT-004, FR-ATT-006 (enviar), BR-ATT-001, BR-ATT-005, BR-ATT-007 a BR-ATT-009, BR-ATT-012 | STEP-ATT-01 | UI, MOB (sem mudança de dados: Q-ATT-1 = A não grava nada novo) | **Concluído** (2026-12-18; PR #60, commit 7b64aeb, merge 17c4520, no `master`; teste manual do dono aprovado em 2026-12-18) |
| STEP-ATT-03 | Salvar no aparelho | FR-ATT-005 | STEP-ATT-01 (pode correr em paralelo ao STEP-ATT-02) | UI, MOB | **Concluído** (2026-12-18; PR #60 junto com o STEP-ATT-02, commit 7b64aeb, merge 17c4520, no `master`; teste manual do dono aprovado em 2026-12-18) |
| (fase 3) | Imagens em grupos | W13 para até 20 membros | STEP-ATT-02 e passos de grupos | — | Entra no planejamento dos grupos |
| (fase 3) | Imagem em "apagar para todos" | BR-ATT-004 | STEP-ATT-01 e passo de apagar da MSG | — | Entra no planejamento da MSG |

### STEP-ATT-01 — Receber e ver imagens

- **Escopo:**
  - **Dados (DM-12):** regras para `type: 'image'` (com `image.thumbnail` até 6.000 caracteres, `width`/`height` de 1 a 1024, `text` opcional de 1 a 1000) e para `attachments/{chatId}/{messageId}` (até 200.000 caracteres, prefixo `data:image/jpeg;base64,`, gravado só junto com a mensagem e pelo autor, leitura só por id); resumo com `lastMessageType: 'image'` e `lastMessage` = legenda ou `''`. Zod para mensagem de imagem e anexo. Testes de regras (aceitos e negados, incluindo os limites 6.000/6.001 e 200.000/200.001, mensagem sem anexo e anexo sem mensagem).
  - **App:** `ImageBubble` (miniatura desfocada com selo, baixando, erro com nova tentativa, carregada, legenda, hora), `ImageViewer` com zoom e fechar (sem "Salvar", que é do STEP-ATT-03), prévia "Foto"/"Você: Foto" em Conversas, legenda na busca, cache da sessão (BR-ATT-010) limpo ao sair da conta, rótulos de acessibilidade.
  - O app ainda **não envia** imagens: nenhum clipe no composer.
- **Depende de:** fase 2 concluída.
- **O que deve continuar funcionando:** RG; envio de texto, status, "falhou", "Tentar de novo", "Apagar" e fila sem conexão (DLV-01 a 03); texto devolvido ao sair da conta (DLV-03); carregar mais antigas (HIS); busca na lista e nas mensagens carregadas (SRC-01 a 03); não lidas e badges (UNR); conversa somente leitura e bloqueio (CON); nomes e fotos de perfil (PRF).
- **Como verificar:** typecheck, lint e testes unitários; testes de regras no emulador; teste manual com uma mensagem de imagem gravada no emulador (ou por script de teste) no Android e no iOS: miniatura desfocada, toque baixa e abre em tela cheia com zoom, erro de download (anexo ausente) com nova tentativa, prévia "Foto" e com legenda, busca pela legenda, leitor de tela.
- **Riscos e rollback:** regra de resumo mal ajustada pode negar o envio de texto → coberto pelos testes de regras de texto existentes; rollback padrão (regras e app juntos). Zoom no Android pode exigir bibliotecas novas do Expo Go.
- **Situação (2026-12-18): concluído.** Commit aprovado pelo usuário sem o teste manual no aparelho; o teste manual ficou para depois do STEP-ATT-02. Commit cc04f9a, PR #59, já no `master`. Teste manual do dono feito em 2026-12-18 após o STEP-ATT-02: aprovado.
  - Regras DM-12 publicadas no projeto real `teams-fc3ac` em 2026-12-18, com a confirmação do usuário (§14).
  - Verificações: typecheck, lint, 1620/1620 testes unitários (897 do projeto), 232/232 testes de regras, export Android e iOS. Revisão de código independente: regras OK; 2 achados importantes e 3 menores do app corrigidos. Decisões de design 27A e 28A.
  - Limitações conhecidas: gestos (pinça, deslizar para baixo) e desfoque da miniatura não verificados no aparelho; cache de imagens da sessão sem limite de tamanho (aceito, BR-ATT-010); a prévia em Conversas mostra "Foto" para uma imagem inválida (só com dados que as regras recusam); sem "Salvar no aparelho" até o STEP-ATT-03.
  - O teste manual do STEP-ATT-02 inclui os itens de "Como verificar" acima (receber e ver imagens).

### STEP-ATT-02 — Enviar imagem

- **Escopo:** clipe no composer → `ActionSheet` "Câmera"/"Galeria"; permissões com "Abrir ajustes"; compressão (completa até 1024 px/150 KB, miniatura 64 px/4 KB) com nova tentativa de qualidade menor antes de recusar; `ImageSendPreview` com legenda (contador a partir de 900); gravação W13 numa única operação; envio otimista, status, "falhou", "Tentar de novo", "Apagar" e fila sem conexão (BR-ATT-007); legenda da última pendente devolvida ao sair da conta (BR-ATT-008); texto do campo vira legenda inicial e volta ao cancelar (BR-ATT-012). Emojis na legenda vêm do teclado do aparelho, como no texto.
- **Depende de:** STEP-ATT-01 publicado (quem recebe precisa saber mostrar a imagem antes de alguém enviar).
- **O que deve continuar funcionando:** tudo do STEP-ATT-01; composer de texto, contador de 900/1000, eco do Android (L-DLV-1); foto de perfil (mesmas bibliotecas do STEP-PRF-02).
- **Como verificar:** testes unitários de compressão (limites), do mapa W13, do status e da fila mista texto/imagem; teste manual no Android e no iOS: câmera, galeria, permissões negadas, foto grande (12 MP), legenda vazia e com 1000 caracteres, sem conexão com texto e imagem na fila, "Apagar" antes de sair, contato removido durante a prévia, sair da conta com imagem pendente (com e sem legenda; imagem como última e não última pendente), texto do campo levado à legenda e devolvido ao cancelar.
- **Riscos e rollback:** consumo de memória com várias imagens na fila sem conexão; rollback = reverter o commit (as regras do STEP-ATT-01 continuam válidas sem o envio).
- **Situação (2026-12-18): concluído.** Teste manual do dono (junto com o STEP-ATT-03) aprovado antes do commit. Commit 7b64aeb na branch `feat/attachments-steps-att-02-att-03`, PR #60 (um só PR para os dois passos, a pedido do usuário), merge 17c4520 no `master`. Textos de permissão do iOS (galeria e câmera) atualizados para incluir as imagens do chat.

### STEP-ATT-03 — Salvar no aparelho

- **Escopo:** botão "Salvar no aparelho" no `ImageViewer`; `expo-media-library` com permissão só de gravação; "Imagem salva."; permissão negada com "Permita o acesso às fotos para salvar a imagem." e "Abrir ajustes"; erro genérico. Avisos num Snackbar dentro do `ImageViewer`: o de permissão fica até ser fechado; "Imagem salva." e o erro somem depois de cerca de 4 s; voltar dos ajustes com a permissão dada só tira o aviso, sem salvar sozinho (FR-ATT-005).
- **Depende de:** STEP-ATT-01. Independente do STEP-ATT-02.
- **O que deve continuar funcionando:** tudo do STEP-ATT-01.
- **Como verificar:** testes unitários dos estados; teste manual no Android (Expo Go) e no iOS: salvar, negar permissão, voltar dos ajustes com a permissão dada.
- **Riscos e rollback:** permissão do Expo Go no Android diferente do esperado (a documentação diz que a biblioteca vem no Expo Go e aceita permissão só de gravação); rollback = reverter o commit (só app).
- **Situação (2026-12-18): concluído.** Teste manual do dono (junto com o STEP-ATT-02) aprovado antes do commit. Commit 7b64aeb, PR #60 (junto com o STEP-ATT-02), merge 17c4520 no `master`.

## 14. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-10 | Proposta #15 aprovada. |
| 2026-12-10 | Q2 = B: sem Storage. O escopo foi reduzido a imagens comprimidas no Realtime Database; documentos, áudio e vídeo saíram. A Q21 foi reformulada. |
| 2026-12-10 | Respostas finais ("confirmo tudo"): Q21 = A (imagens comprimidas no Realtime Database) e S-ATT-1 confirmada. Documento pronto. |
| 2026-12-10 | Questões do design (rodada 1): largura e altura da imagem guardadas na mensagem (BR-ATT-006). |
| 2026-12-10 | Revisão do modelo de dados: BA-9 = B: imagem completa reduzida para 1024 px / 150 KB, dobrando a capacidade do plano gratuito (cerca de 4.900 imagens em 1 GB), em linha com a Q2 (custo zero). Altera a S-ATT-1. |
| 2026-12-18 | Pedido do usuário: "Gostaria de envio de emojis nas mensagens e gostaria tambem de envio de imagens". Imagens planejadas agora, antes do restante da fase 3. Documento conferido contra o código: acrescentados §13 (STEP-ATT-01 a 03), FR-ATT-004 a 006, BR-ATT-007 a 012, S-ATT-2 a 5; BR-ATT-004 ajustada (apagar para todos ainda não existe); seções renumeradas para 15. Abertas Q-ATT-1 e Q-ATT-2. Nenhuma regra anterior alterada além da BR-ATT-004. |
| 2026-12-18 | Seletor de emojis cancelado pelo usuário ("ja é possivel enviar pelo teclado do aparelho pode cancelar esta feature"). Retiradas as dependências do STEP-ATT-02 com o STEP-EMJ-01 e as perguntas Q-EMJ-4/Q-EMJ-6. STEP-ATT-02 espera só Q-ATT-1, Q-ATT-2 e S-ATT-2 a 5. |
| 2026-12-18 | Resposta do usuário: "ATT-1A ATT-2B". Q-ATT-1 = A (BR-ATT-008: imagem pendente descartada ao sair da conta; a legenda volta ao campo se for a última pendente). Q-ATT-2 = B (BR-ATT-012: texto do campo vira legenda inicial e volta ao cancelar). S-ATT-2 a S-ATT-5 mostradas ao usuário com "diga se alguma coisa não estiver certa": **aceitas sem objeção** (não confirmadas de forma explícita). STEP-ATT-02 desbloqueado; documento pronto para design e desenvolvimento. |
| 2026-12-18 | STEP-ATT-01 (DM-12), parte de dados: Regras publicadas no projeto Firebase real (`teams-fc3ac`) em 2026-12-18, com a confirmação do usuário, antes do merge do app do STEP-ATT-01 (compatíveis com a versão atual do app). Nenhuma regra de negócio alterada. |
| 2026-12-18 | **STEP-ATT-01 concluído.** Pedido do usuário: "pode comitar então para que eu possa fazer o merge." — commit aprovado pelo usuário sem o teste manual no aparelho; o teste manual fica para depois do STEP-ATT-02. Verificações: typecheck, lint, 1620/1620 testes unitários (897 do projeto), 232/232 de regras, export Android/iOS; revisão de código (regras OK; 2 importantes + 3 menores do app corrigidos); design 27A/28A. Limitações: gestos e desfoque não verificados no aparelho; cache sem limite de tamanho (aceito, BR-ATT-010); "Foto" na prévia para imagem inválida (só com dados recusados pelas regras); sem salvar até o STEP-ATT-03. Commit e PR feitos depois (PR #59, commit cc04f9a). Nenhuma regra de negócio alterada. |
| 2026-12-18 | Atualização de status: STEP-ATT-01 no `master` (PR #59, commit cc04f9a); teste manual do dono do STEP-ATT-01 (adiado para depois do STEP-ATT-02) feito e aprovado. STEP-ATT-02 implementado e testado manualmente pelo dono (funciona); commit a seguir. §10 corrigida: zoom feito com `Animated` e `PanResponder` do React Native, sem bibliotecas novas. Nenhuma regra ou ID alterado. |
| 2026-12-18 | STEP-ATT-03, decisões do usuário: (1) texto de permissão negada ao salvar = "Permita o acesso às fotos para salvar a imagem.", com a ação "Abrir ajustes"; (2) avisos num Snackbar dentro do `ImageViewer`: o de permissão negada fica até ser fechado; "Imagem salva." e "Não foi possível salvar a imagem. Tente novamente." somem depois de cerca de 4 s; voltar dos ajustes com a permissão dada só tira o aviso, nada é salvo sozinho (o usuário toca de novo). Detalham FR-ATT-005 e §9. STEP-ATT-03 implementado, aguardando o teste manual do dono e o commit. |
| 2026-12-18 | **STEP-ATT-02 e STEP-ATT-03 concluídos; funcionalidade de anexos concluída.** A pedido do usuário, os dois passos foram para uma só branch (`feat/attachments-steps-att-02-att-03`) e um só PR: commit 7b64aeb, PR #60, merge 17c4520 no `master`. Teste manual do dono dos dois passos, feito junto, aprovado antes do commit. Textos de permissão do iOS para galeria e câmera atualizados para cobrir também as imagens do chat. Nenhuma regra ou ID alterado. |

## 15. Perguntas em aberto

Nenhuma. Q-ATT-1 e Q-ATT-2 respondidas em 2026-12-18; S-ATT-2 a S-ATT-5 aceitas sem objeção (§14).
