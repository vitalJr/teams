# Envio de imagens

> Proposta aprovada: **#15**, **reduzida** pela Q2 = B (sem Storage). Prefixo de IDs: `ATT`. Fase: **3**.
> Status: **pronto para design e desenvolvimento** (Q21 = A: imagens comprimidas no banco).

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

## 3. Usuários e permissões

Só os participantes do chat gravam e leem as imagens (as mesmas regras das mensagens).

## 4. Escopo

**Inclui:** foto da galeria ou da câmera; legenda opcional; miniatura no chat; tela cheia com zoom; salvar no aparelho.
**Fora do escopo:** documentos, áudio, vídeo, GIF animado; mais de 1 imagem por mensagem; cancelar no meio (o envio é rápido; se falhar, vira "falhou").

## 5. Fluxos

1. No chat, tocar no clipe → "Câmera" ou "Galeria".
2. Prévia com legenda.
3. Tocar em enviar. O app comprime a imagem e grava, numa única operação, a mensagem (com a miniatura) e a imagem completa.
4. O outro participante vê a miniatura; ao tocar, a imagem completa é baixada.

## 6. Requisitos funcionais

**FR-ATT-001 — Enviar imagem** (BR-ATT-001 a BR-ATT-003)
- Dado uma foto, quando envio, então ela aparece para os dois como miniatura, com a legenda, se houver.
- Dado que, mesmo comprimida, a imagem passa de 150 KB, então vejo "Não foi possível enviar esta imagem. Escolha outra." e nada é enviado.
- Dado que o envio falha, então a mensagem fica "falhou" com "Tentar de novo" ([`message-delivery-status`](../message-delivery-status/README.md)).

**FR-ATT-002 — Ver imagem**
- Dado uma miniatura, quando toco, então a imagem completa é baixada (com indicador de carregamento) e abre em tela cheia com zoom e "Salvar no aparelho".
- Dado que o download falha, então vejo "Não foi possível carregar a imagem. Tocar para tentar de novo."

**FR-ATT-003 — Prévia em Conversas**
- Dado que a última mensagem é uma imagem, então a prévia mostra "Foto" com um ícone, ou a legenda.

## 7. Regras de negócio

- **BR-ATT-001.** Só imagens. O app converte tudo para JPEG antes de gravar.
- **BR-ATT-002.** Imagem completa: no máximo 1024 px no lado maior e 150 KB (texto de até 200.000 caracteres). Miniatura: 64 px e até 4 KB (até 6.000 caracteres). As regras rejeitam valores maiores ou fora do formato `data:image/jpeg;base64,`.
- **BR-ATT-003.** A mensagem e a imagem completa são gravadas numa única operação. Não existe mensagem sem imagem, nem imagem sem mensagem.
- **BR-ATT-004.** As imagens seguem as regras das mensagens: são mantidas após a exclusão da conta do autor (Q8) e removidas em "apagar para todos".
- **BR-ATT-005.** A legenda é opcional, com até 1000 caracteres.
- **BR-ATT-006.** A mensagem guarda a largura e a altura da imagem completa (`image.width`, `image.height`, inteiros de 1 a 1024), depois da compressão. A bolha é desenhada desde o início na proporção certa, sem "pular" quando a imagem carrega. Exemplo: foto de 1024×768 → bolha na proporção 4:3, com largura máxima definida pelo design.

## 8. Dados

| Caminho | Mudança |
|---|---|
| `messages/{chatId}/{id}` | Novo campo opcional `image`: `{ thumbnail, width, height }`. `text` passa a ser opcional quando há imagem. |
| `attachments/{chatId}/{messageId}` (novo) | Texto base64 da imagem completa. Mesmas permissões de leitura de `messages`. Gravação só junto com a mensagem e só pelo autor. |

**Riscos (aceitos para um portfólio):**
- Espaço: o plano Spark tem 1 GB, o que dá cerca de 4.900 imagens completas.
- Download: são 10 GB/mês, e cada imagem completa só é baixada quando alguém toca nela.
- As regras não conseguem validar se o conteúdo é de fato uma imagem; o abuso fica restrito às próprias conversas.
- A qualidade das imagens é limitada (1024 px).

## 9. Erros e casos-limite

| Caso | Comportamento |
|---|---|
| Sem permissão de câmera ou galeria | Explicação + "Abrir ajustes". |
| Cota do Firebase atingida | O envio falha com "Não foi possível enviar." O dono do projeto vê o aviso no console do Firebase. |
| Imagem de mensagem "apagada para todos" | Removida das duas partes; aparece "Mensagem apagada". |

## 10. Integrações

`expo-image-picker`, `expo-image-manipulator` e `expo-media-library` (compatíveis com o Expo Go). Realtime Database. Custo zero.

## 11. Requisitos não funcionais

- Imagens acessíveis por leitor de tela: a legenda ou "Foto enviada por {nome}".
- O histórico paginado ([`message-history`](../message-history/README.md)) não baixa as imagens completas, só as miniaturas.

## 12. Suposições

- S-ATT-1 (alterada em 2026-12-10, BA-9): imagem completa de até 150 KB / 1024 px, e miniatura de até 4 KB.

## 13. Registro de decisões

| Data | Decisão |
|---|---|
| 2026-12-10 | Proposta #15 aprovada. |
| 2026-12-10 | Q2 = B: sem Storage. O escopo foi reduzido a imagens comprimidas no Realtime Database; documentos, áudio e vídeo saíram. A Q21 foi reformulada. |
| 2026-12-10 | Respostas finais ("confirmo tudo"): Q21 = A (imagens comprimidas no Realtime Database) e S-ATT-1 confirmada. Documento pronto. |
| 2026-12-10 | Questões do design (rodada 1): largura e altura da imagem guardadas na mensagem (BR-ATT-006). |
| 2026-12-10 | Revisão do modelo de dados: BA-9 = B: imagem completa reduzida para 1024 px / 150 KB, dobrando a capacidade do plano gratuito (cerca de 4.900 imagens em 1 GB), em linha com a Q2 (custo zero). Altera a S-ATT-1. |

## 14. Perguntas em aberto

Nenhuma. Todas as perguntas foram respondidas em 2026-12-10.
