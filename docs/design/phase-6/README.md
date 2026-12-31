# Prosa: fase 6 (silenciar, fixar e menções) — design

> Responsável: `ui-designer-senior`. Criado em 2026-12-31.
> Requisitos: [mute-conversations](../../requirements/mute-conversations/README.md) (STEP-MUT-01), [pinned-conversations](../../requirements/pinned-conversations/README.md) (STEP-PIN-01), [mentions](../../requirements/mentions/README.md) (STEP-MEN-01 e 02). Q-MUT-1 a 6, Q-PIN-1 a 5 e Q-MEN-1 a 10 = A (recomendadas, aprovadas pelo usuário).
> Base: design system do [design-refresh](../design-refresh/README.md) e lista de conversas empilhada do [social §5, STEP-SOC-11](../social/README.md). Tokens novos: [`tokens/phase6.ts`](tokens/phase6.ts) (**2 cores novas**: `badgeMuted` / `onBadgeMuted`). Protótipo: [`prototype/index.html`](prototype/index.html) (`?s=<tela>&t=light|dark`). PDF para clientes: [phase-6-design.pdf](phase-6-design.pdf).
> Fora deste documento: busca de usuários do app para adicionar contatos, com sugestões (em análise pelo `business-analyst-senior`).

## 1. Visão geral

- **Objetivo:** deixar o usuário controlar a lista de conversas (calar uma conversa, manter até 3 no topo) e chamar alguém num grupo com "@", com aviso mesmo com o grupo silenciado.
- **Usuários:** quem já conversa no Prosa, em 1:1 e grupos de até 20.
- **Plataformas:** iOS e Android (Expo Go), retrato, claro e escuro, pt-BR, fonte do sistema e Ionicons.
- **Princípio:** nenhuma tela nova. Tudo entra em telas que já existem: lista de Conversas, Arquivadas, chat, "Mais opções", `ActionSheet`, `Snackbar` e `InAppNotice`.

## 2. Fluxo

```
Novidades ─ ícone de conversas (número sem silenciadas e arquivadas) ─► Conversas
  Conversas: Buscar · Arquivadas · [fixadas, a mais recente no topo] · demais por última mensagem
    segurar a linha ─► ActionSheet: Fixar|Desafixar · Silenciar|Reativar avisos · Arquivar · Apagar conversa
    conversa ─► Chat ─► "…" Mais opções: … · Fixar|Desafixar · Silenciar|Reativar avisos · …
  Arquivadas: segurar ─► Silenciar|Reativar avisos · Desarquivar · Apagar conversa   (sem Fixar)
Chat de grupo: digitar "@" ─► lista de sugestões ─► toque no nome ─► "@Nome " no campo ─► Enviar
Menção a mim chega ─► faixa "{grupo} · {autor} mencionou você" (fura o silêncio, não o arquivar)
                   └► linha do grupo com a marca "@" até eu abrir o grupo
```

## 3. Padrões comuns

| Situação | Comportamento |
|---|---|
| Ordem dos itens do menu da conversa | Lista principal: **Fixar/Desafixar → Silenciar/Reativar avisos → Arquivar → Apagar conversa** (destrutivo, sempre o último). Arquivadas: Silenciar/Reativar avisos → Desarquivar → Apagar conversa. No STEP-MUT-01 (antes do PIN) a lista principal é Silenciar → Arquivar → Apagar conversa. |
| Ordem no "Mais opções" do chat | 1:1: Ver perfil → Fixar → Silenciar → Remover contato → Bloquear → Apagar conversa. Grupo: Dados do grupo → Fixar → Silenciar → Sair do grupo → Apagar conversa. Itens que não se aplicam somem (regras de hoje). |
| Quando "Fixar" / "Silenciar" não aparecem | Resumo da conversa ainda não carregou (como "Apagar conversa", S-MSG-10). "Fixar" também some enquanto a lista não carregou (precisa contar as fixadas) e em conversa arquivada. |
| Sem conexão no toque | Nada muda; `Snackbar` "Sem conexão com a internet." com `cloud-offline-outline` (padrão de arquivar). |
| Gravação falhou ou passou do tempo | `Snackbar` sem ícone com o texto de falha do passo (§9). |
| Leitor de tela | Os mesmos itens do menu em `accessibilityActions` da linha, na mesma ordem. |
| Cor nunca sozinha | Silenciada: ícone de sino cortado + contador cinza. Fixada: alfinete. Menção: "@" escrito + peso + rótulo. |

## 4. Telas por passo

### STEP-MUT-01 — Silenciar conversa

<img src="images/mut-list-light.png" alt="Conversas com uma silenciada" width="200"> <img src="images/mut-list-dark.png" alt="Conversas com uma silenciada, escuro" width="200"> <img src="images/mut-menu-list-light.png" alt="Menu com Silenciar" width="200"> <img src="images/mut-menu-list-muted-light.png" alt="Menu com Reativar avisos" width="200">

<img src="images/mut-snack-light.png" alt="Conversa silenciada." width="200"> <img src="images/mut-snack-reactivated-light.png" alt="Avisos reativados." width="200"> <img src="images/mut-offline-light.png" alt="Sem conexão" width="200"> <img src="images/mut-error-light.png" alt="Falha ao silenciar" width="200">

<img src="images/mut-chat-light.png" alt="Chat de grupo silenciado" width="200"> <img src="images/mut-chat-dark.png" alt="Chat silenciado, escuro" width="200"> <img src="images/mut-chat-menu-light.png" alt="Mais opções do grupo" width="200"> <img src="images/mut-chat-menu-1to1-light.png" alt="Mais opções do 1:1" width="200"> <img src="images/mut-feed-count-light.png" alt="Ícone de conversas sem as silenciadas" width="200">

- **Itens do menu:** "Silenciar" (`notifications-off-outline`) / "Reativar avisos" (`notifications-outline`). Não destrutivos (cor `onSurface`). Um toque grava; o `ActionSheet` fecha na hora.
- **Confirmação:** `Snackbar` "Conversa silenciada." / "Avisos reativados." (o mesmo de "Conversa arquivada.", sem ícone, **sem "Desfazer"**: o mesmo menu desfaz). Aparece depois que o servidor confirma.
- **Marca na linha (`ConversationListItem`):** ícone `notifications-off` (preenchido) 16 em `onSurfaceVariant`, na 2ª linha, à direita, antes do contador (§6, ordem das marcas). Aparece também sem não lidas, na busca e em Arquivadas.
- **Contador neutro:** `Badge tone="muted"` = fundo `badgeMuted`, número `onBadgeMuted` (mesma forma, "99+" igual). O nome e a prévia continuam em negrito (há não lidas), mas **a data não fica em `primary`**: fica `onSurfaceVariant`, peso normal. A linha "Arquivadas" continua com o contador vermelho (conta silenciadas arquivadas, BR-MSG-010).
- **Marca no chat (`ChatHeaderTitle`):** o mesmo ícone 16 em `onSurfaceVariant`, logo depois do nome, na mesma linha (gap `spacing.xs`); o nome corta com "…" antes do ícone sair. Decorativo; o rótulo do título ganha ", silenciada".
- **Ícone de conversas (Novidades):** o número ignora silenciadas (e arquivadas). Só silenciadas com não lidas → sem número, rótulo "Conversas" (FR-MUT-003). Sem mudança visual no componente.
- **Estados:** normal, silenciada sem não lidas (só o sino), silenciada com não lidas (sino + contador cinza), gravando (o menu já fechou; a linha muda quando o servidor confirma, em até 1 s), sem conexão, falha.

### STEP-PIN-01 — Fixar conversas

<img src="images/pin-list-light.png" alt="Fixadas abaixo de Arquivadas" width="200"> <img src="images/pin-list-dark.png" alt="Fixadas, escuro" width="200"> <img src="images/pin-menu-light.png" alt="Menu com Desafixar" width="200"> <img src="images/pin-limit-light.png" alt="Limite de 3" width="200">

<img src="images/pin-limit-dark.png" alt="Limite de 3, escuro" width="200"> <img src="images/pin-muted-both-light.png" alt="Fixada e silenciada" width="200"> <img src="images/pin-search-light.png" alt="Busca sem bloco de fixadas" width="200">

- **Itens do menu:** "Fixar" / "Desafixar", os dois com `pin-outline` (o Ionicons não tem "desafixar"; o texto diferencia). Primeiro item do menu na lista principal e logo depois de "Ver perfil" / "Dados do grupo" no chat.
- **Bloco de fixadas:** logo abaixo da linha "Arquivadas" (ou no topo, se ela não existe), a fixada mais recente primeiro. **Sem título de seção e sem divisor extra:** as linhas são iguais às outras, com o alfinete. Motivo: 3 linhas no máximo; um título ocuparia espaço e repetiria o que o alfinete já diz (padrão do WhatsApp e do Telegram).
- **Marca na linha:** ícone `pin` (preenchido) 16 em `onSurfaceVariant`, na 2ª linha à direita (§6). Na busca a marca aparece, sem bloco (ordem de hoje).
- **Sem confirmação ao fixar/desafixar** (BR-PIN-007): a linha muda de lugar em até 1 s, **sem animação de troca** (lista re-ordena; com ou sem "Reduzir movimento" igual). Leitor de tela: anúncio único "Conversa fixada." / "Conversa desafixada." (só falado; Q-UI6-3 = A).
- **Limite:** 4ª → `Snackbar` "Você pode fixar até 3 conversas." com `information-circle-outline`; nada muda.
- **Arquivar uma fixada:** some do bloco e vai para Arquivadas (snackbar de hoje, "Desfazer" não refixa). Em Arquivadas não há "Fixar".
- **Estados:** sem fixadas (lista de hoje), 1 a 3 fixadas, fixada + silenciada (as duas marcas), fixada sem prévia ("Apagar conversa"), carregando (sem "Fixar" no menu do chat), sem conexão, falha.

### STEP-MEN-01 — Mencionar e ver menções

<img src="images/men-suggest-light.png" alt="Lista de sugestões ao digitar @" width="200"> <img src="images/men-suggest-dark.png" alt="Lista de sugestões, escuro" width="200"> <img src="images/men-suggest-filter-light.png" alt="Filtro @br" width="200"> <img src="images/men-suggest-empty-light.png" alt="Ninguém para mencionar" width="200">

<img src="images/men-suggest-empty-dark.png" alt="Ninguém para mencionar, escuro" width="200"> <img src="images/men-input-light.png" alt="@Nome no campo" width="200"> <img src="images/men-input-dark.png" alt="@Nome no campo, escuro" width="200"> <img src="images/men-bubbles-light.png" alt="Menções nos balões" width="200"> <img src="images/men-bubbles-dark.png" alt="Menções nos balões, escuro" width="200">

**Lista de sugestões (`MentionSuggestions`, novo):**
- **Quando abre:** só em grupo, membro ativo, ao digitar "@" no começo do texto ou depois de espaço/quebra de linha (BR-MEN-003). Abre em até 300 ms, sem leitura nova.
- **Onde:** entre a lista de mensagens e o composer (acima do `EditingBar` quando editando), largura total. Fundo `surfaceRaised`, borda superior 1 `outlineVariant`, sombra para cima no claro (`elevation.level1` invertida) e nenhuma no escuro. Altura até 4,5 linhas (252) e rola; com pouco espaço (teclado + fonte grande) no máximo 40% da área acima do composer. O teclado continua aberto e o foco fica no campo.
- **Linha:** `Avatar sm` (32, foto ou iniciais) + nome em `body` `onSurface`, 1 linha com "…"; altura mínima 56; padding `spacing.md`, gap `spacing.ms`; divisor `outlineVariant` a partir do texto; pressionado `pressedOverlay`.
- **Quem aparece:** membros ativos, menos eu e menos quem eu bloqueei (BR-MEN-002; Q-DM-20 = A), em ordem alfabética do nome mostrado (pt-BR). Nomes iguais: a foto diferencia. Quem saiu, foi removido ou excluiu a conta não aparece. Quem me bloqueou aparece (o bloqueio continua secreto); o app dessa pessoa ignora a menção: sem destaque "a você", sem faixa e sem marca "@".
- **Filtro:** texto entre "@" e o cursor; casa quando o nome ou qualquer palavra dele começa com o texto, sem maiúsculas nem acentos (BR-SRC-001). "@br" → Bruno Lima.
- **Vazio:** linha única, não tocável, ícone `at-outline` 20 + "Ninguém para mencionar" (`bodySmall`, `onSurfaceVariant`). Vale para "ninguém possível" e para "filtro sem resultado" (Q-UI6-1 = A).
- **Fecha:** ao escolher; apagar o "@"; digitar espaço depois de um filtro sem resultado; cursor fora do trecho; tocar nas mensagens; esconder o teclado; enviar; sair do chat. **Voltar do Android fecha a lista primeiro** (não sai do chat).
- **Escolher:** troca "@texto" por "@{nome} " (com espaço) e põe o cursor depois do espaço.

**"@Nome" no campo (`MessageComposer`):** o trecho ligado fica em `primary` e peso 600 (texto aninhado no `TextInput`; sem fundo, que falha no Android). Editar qualquer letra do trecho desfaz a menção: volta a `onSurface` normal (BR-MEN-003). O contador de 1000 inclui os nomes.

**Destaque no balão (`MessageBubble`):**

| Caso | Estilo | Contraste claro / escuro |
|---|---|---|
| Menção a outra pessoa, balão recebido | texto `primary`, peso 600 | 5,31 / 5,97 |
| Menção em balão meu | texto `onBubbleMine`, peso 600 (só o peso muda) | 6,19 / 8,09 |
| **Menção a você** (só em balão recebido; ninguém se menciona) | fundo `primaryContainer` + texto `onPrimaryContainer`, peso 600 (marca-texto) | 10,34 / 8,17 |

- Não é só cor: o "@" faz parte do texto, o peso muda e "a você" ganha forma de fundo. **Rótulo acessível do balão:** o de hoje + ", menção a você" quando me menciona. Menções a outros são lidas como o texto ("arroba Bruno Lima").
- Menção não é tocável nesta fase. "@" digitado à mão, em 1:1 ou em legenda: texto comum, sem estilo. Prévia na lista e faixa: texto puro.
- Nome trocado depois: o balão mostra o texto como foi escrito (Q-MEN-4 = A).
- **Autor que eu bloqueei (Q-DM-20 = A, do DADOS):** se a mensagem me menciona e eu bloqueei quem escreveu, o meu app **não** mostra o destaque "a você": o trecho fica no estilo de menção a outra pessoa (`primary`, 600) e o rótulo do balão não ganha ", menção a você". Nenhum componente novo; só a condição de `mentionSelf`.

### STEP-MEN-02 — Aviso de menção e marca "@"

<img src="images/men-notice-light.png" alt="Faixa mencionou você" width="200"> <img src="images/men-notice-dark.png" alt="Faixa mencionou você, escuro" width="200"> <img src="images/men-notice-long-light.png" alt="Nome de grupo longo" width="200"> <img src="images/men-row-mark-light.png" alt="Marca @ na linha" width="200"> <img src="images/men-row-mark-dark.png" alt="Marca @ na linha, escuro" width="200"> <img src="images/men-row-mark-archived-light.png" alt="Marca @ em Arquivadas" width="200">

**Faixa (`InAppNotice`, variante menção):**
- **Título:** "{grupo} · {autor} mencionou você" em 2 partes na mesma linha: o nome do grupo encolhe e corta com "…" primeiro; " · {autor} mencionou você" fica inteiro. **Texto:** a prévia (até 100 caracteres, BR-PSH-001), sem destaque.
- **Esquerda:** avatar do grupo 32 com um **selo "@"** de 16 no canto inferior direito (fundo `primary`, "@" `onPrimary`, borda 2 `surfaceRaised`). Decorativo; reforça o motivo do aviso.
- **Anúncio e rótulo:** "{autor} mencionou você no grupo {grupo}: {texto}". Dica: a de hoje ("Abre a conversa.").
- Tempo, gestos, animação e convivência: os do `InAppNotice` de hoje. Fura o silêncio, não o arquivar nem o bloqueio (BR-MEN-006).

**Marca "@" na linha (`MentionMark`, novo):** círculo de 20 (`sizes.badgeMinSize`) em `primary` com "@" `caption` 700 em `onPrimary`, logo à esquerda do contador. Aparece também com o grupo silenciado (sino + "@" + contador cinza) e dentro de Arquivadas. Some em até 1 s ao abrir o grupo. Não muda o número do ícone de conversas. A linha "Arquivadas" não ganha "@".

**Autor bloqueado por mim (Q-DM-20 = A; FR-MEN-003):** sem faixa, sem marca "@" na linha e sem ", menção a você" no rótulo, mesmo que a mensagem me mencione. O design cobre o caso só com essas condições; nada muda no visual.

## 5. Rótulos acessíveis da linha

`{rótulo de hoje}` + na ordem: ", menção a você" (MEN-02) + ", fixada" (PIN) + ", silenciada" (MUT). Exemplo: "Grupo Projeto Feira, 5 não lidas, Ana: arroba Paula Reis pode revisar a lista, 08:40, menção a você, fixada, silenciada". Título do chat: "{rótulo de hoje}, silenciada".

## 6. Componentes

**Ordem das marcas na 2ª linha (da esquerda para a direita), gap `spacing.xs`:** silenciada (sino) → fixada (alfinete) → "@" → contador. O contador fica sempre na borda direita, onde o olho procura números.

| Componente | Mudança | Variantes / props | Passo |
|---|---|---|---|
| `Badge` | muda | `tone`: `default` (vermelho) · `muted` (`badgeMuted`/`onBadgeMuted`) | MUT |
| `ListItem` | muda | `isMetaHighlighted?` (padrão = `isUnread`): falso deixa a data `onSurfaceVariant` normal | MUT |
| `ConversationListItem` | muda | `isMuted`, `isPinned`, `hasMention`; monta as marcas e o rótulo do §5 | MUT, PIN, MEN-02 |
| `ConversationRowMarks` | novo | ícones 16 + `MentionMark` + `Badge`, na ordem acima; decorativo | MUT |
| `ChatHeaderTitle` | muda | `isMuted`: sino depois do nome | MUT |
| `useConversationMenu`, `groupChatMenuItems`, `ContactActionsSheet` | muda | itens Fixar/Desafixar e Silenciar/Reativar avisos na ordem do §3 | MUT, PIN |
| `MentionSuggestions` | novo | com itens · vazio; linha normal · pressionada · foco | MEN-01 |
| `MessageComposer` | muda | texto com trechos de menção estilizados | MEN-01 |
| `MessageBubble` | muda | trechos `mention` e `mentionSelf`; rótulo | MEN-01 |
| `MentionMark` | novo | único (20, "@") | MEN-02 |
| `InAppNotice` / `InAppNoticeLeading` | muda | título em 2 partes (`titleShrink` + `titleFixed`); `leading.seal: 'mention'` | MEN-02 |

Reutilizados sem mudança: `ActionSheet`, `Snackbar`, `ArchivedRow`, `ConversationsButton`, `Avatar`, `SearchField`, `ConnectionBanner`.

## 7. Cores e contraste

Tokens novos (claro | escuro): **`badgeMuted`** `neutral[600]` #5E5E6B | `neutral[300]` #C3C3CF; **`onBadgeMuted`** `neutral[0]` #FFFFFF | `neutral[900]` #1B1B22.

| Par | Uso | Claro | Escuro |
|---|---|---|---|
| `onBadgeMuted` / `badgeMuted` | número do contador neutro | 6,38 | 9,81 |
| `badgeMuted` / `surface` | contador neutro (componente ≥ 3:1) | 6,38 | 9,81 |
| `onSurfaceVariant` / `surface` | sino e alfinete na linha e no chat | 6,38 | 9,81 |
| `onPrimary` / `primary` | "@" da marca e do selo | 6,19 | 7,34 |
| `primary` / `surface` | marca "@" (componente), "@Nome" no campo | 6,19 | 7,60 |
| `primary` / `bubbleTheirs` | menção no balão recebido | 5,31 | 5,97 |
| `onBubbleMine` / `bubbleMine` | menção no meu balão | 6,19 | 8,09 |
| `onPrimaryContainer` / `primaryContainer` | menção a você | 10,34 | 8,17 |
| `onSurface` / `surfaceRaised` | nomes na lista de sugestões, título da faixa | 17,12 | 11,52 |
| `onSurfaceVariant` / `surfaceRaised` | "Ninguém para mencionar", prévia da faixa | 6,38 | 7,70 |
| `primary` / `surfaceRaised` | selo "@" sobre a faixa | 6,19 | 5,97 |
| `inverseOnSurface` / `inverseSurface` | snackbars | 12,46 | 14,67 |
| `onBadge` / `badge` | contador normal (sem mudança) | 5,80 | 7,66 |

Todos AA. O contador vermelho e o cinza se distinguem pelo matiz e, para quem não vê cor, pelo sino ao lado.

## 8. Tipografia, espaçamento, raio, elevação

Só a escala existente: nomes da lista de sugestões `body`; vazio `bodySmall`; "@" da marca `caption` 700; menção no texto = estilo do texto em volta + peso 600. Grade de 4: marcas com gap `spacing.xs`; sugestões padding `spacing.md`, gap `spacing.ms`. Raio: marca e selo `radius.pill`. Elevação: sugestões `level1` (claro), faixa `level2` (de hoje). Tamanhos em [`tokens/phase6.ts`](tokens/phase6.ts).

## 9. Textos exatos

| Onde | Texto |
|---|---|
| Menu | "Silenciar" · "Reativar avisos" · "Fixar" · "Desafixar" |
| Snackbar | "Conversa silenciada." · "Avisos reativados." · "Você pode fixar até 3 conversas." · "Sem conexão com a internet." |
| Falhas | "Não foi possível silenciar a conversa. Tente de novo." · "Não foi possível reativar os avisos. Tente de novo." · "Não foi possível fixar a conversa. Tente de novo." · "Não foi possível desafixar a conversa. Tente de novo." |
| Leitor de tela (só falado) | "Conversa fixada." · "Conversa desafixada." (Q-UI6-3 = A) · sufixos ", silenciada" · ", fixada" · ", menção a você" |
| Sugestões | vazio: "Ninguém para mencionar" · lista: rótulo "Pessoas para mencionar" · linha: "Mencionar {nome}" · ao abrir, anúncio: "{n} pessoas para mencionar" / "1 pessoa para mencionar" / "Ninguém para mencionar" |
| Faixa | título "{grupo} · {autor} mencionou você" · texto "{prévia}" · anúncio "{autor} mencionou você no grupo {grupo}: {prévia}" |

## 10. Acessibilidade

- **Toque:** itens do `ActionSheet` 56; linhas de sugestão 56; "…" e voltar 48. As marcas não são tocáveis (fazem parte da linha).
- **`maxFontScale`:** `Badge`, `MentionMark` e o "@" do selo com `maxFontScale.fixed` (1,5); ícones de 16 não escalam; título do chat com o sino segue `maxFontScale.header` quando há subtítulo; sugestões e faixa com `maxFontScale.default` (2). Em 200%: a prévia encolhe antes das marcas; as marcas nunca saem da linha.
- **Leitor de tela:** marcas decorativas (`accessible={false}`), estado no rótulo da linha (§5). Lista de sugestões: ao abrir, anúncio da quantidade; o foco continua no campo; cada linha é botão "Mencionar {nome}"; com VoiceOver/TalkBack a lista é alcançável deslizando a partir do campo. Faixa: anúncio único (padrão de hoje).
- **Movimento:** fixar re-ordena sem animação; lista de sugestões aparece sem animação (ou fade `fast`; com "Reduzir movimento", sem).
- **Foco visível:** linhas de sugestão com o anel de foco padrão (2 `primary`) quando navegadas por teclado externo.

## 11. Decisões

| ID | Decisão | Por quê |
|---|---|---|
| D6-1 | Contador cinza (`badgeMuted`) + sino na conversa silenciada; data sem `primary` | "Tem coisa nova, mas você pediu silêncio". Padrão conhecido (WhatsApp). Precisou de 2 tokens porque nenhum par existente dava contraste de texto e ≥ 3:1 com a superfície nos dois temas. |
| D6-2 | Marcas na 2ª linha, à direita, ordem fixa sino → alfinete → "@" → contador | Um lugar só para estado; contador sempre na borda. |
| D6-3 | Fixadas sem título nem divisor | Máximo 3 linhas; o alfinete basta. |
| D6-4 | "Fixar" antes de "Silenciar" e ambos antes de "Arquivar" | Ações de organização primeiro, a que tira da lista depois, destrutiva por último. |
| D6-5 | Sem "Desfazer" no snackbar de silenciar | O mesmo menu desfaz; requisito não pede (Q-UI6-2 = A). |
| D6-6 | Sugestões acima do composer, não em popover | Funciona igual em iOS e Android, com teclado aberto e leitor de tela. |
| D6-7 | Menção a você = marca-texto `primaryContainer`; aos outros = `primary` | Mais forte sem nova cor; forma + peso, não só cor. |
| D6-8 | Selo "@" na faixa de menção e marca "@" na linha | O mesmo símbolo explica o aviso e a linha. |

## 12. Notas para desenvolvedores

- **Tokens:** acrescentar `badgeMuted`/`onBadgeMuted` a `ColorTokens`, `lightColors` e `darkColors` em `src/components/theme.ts` (atualizar `__tests__/theme.test.ts`, mesmas chaves nos dois temas). Tamanhos de [`tokens/phase6.ts`](tokens/phase6.ts) num `src/components/phase6Tokens.ts` ou direto onde usados.
- **MUT:** `Badge tone`, `ListItem isMetaHighlighted`, `ConversationRowMarks`, `ChatHeaderTitle isMuted`, itens nos três menus; textos do §9.
- **PIN:** item no menu; ordem da lista fora dos componentes (função pura com testes); anúncio só falado com `AccessibilityInfo.announceForAccessibility`.
- **MEN-01:** `MentionSuggestions` em `src/components/chat/`; detecção do "@" e do trecho como função pura; estilos de trecho no `MessageComposer` (filhos `Text` dentro do `TextInput`) e no `MessageBubble` (`Text` aninhado). `BackHandler` fecha a lista antes de sair.
- **MEN-02:** `MentionMark`; `InAppNotice` com título em 2 partes e selo; novo `kind` no `noticeContentFor`.
- Protótipo: `prototype/index.html?s=<id>&t=light|dark` (ids `mut-*`, `pin-*`, `men-*`).

## 13. Perguntas para o dono

> **Respondidas em 2026-12-31** pelo dono ("sim, as recomendadas"): **Q-UI6-1 = A, Q-UI6-2 = A, Q-UI6-3 = A**. Os textos falados "Conversa fixada." / "Conversa desafixada." passam a valer; levar ao `business-analyst-senior` para registrar no requisito de fixar. Q-DM-20 = A (DADOS) registrado no §4 (STEP-MEN-01 e 02).

1. **Q-UI6-1 — Filtro sem resultado na lista de "@".** A) Mostrar "Ninguém para mencionar" (**recomendada**: o usuário entende por que nada aparece; mesmo texto, sem string nova). B) Fechar a lista.
2. **Q-UI6-2 — "Desfazer" em "Conversa silenciada.".** A) Sem "Desfazer" (**recomendada**: o menu já desfaz; segue BR-MUT-007). B) Com "Desfazer", como arquivar.
3. **Q-UI6-3 — Anúncio falado ao fixar.** A) Leitor de tela anuncia "Conversa fixada." / "Conversa desafixada." (**recomendada**: sem isso quem não vê não sabe que funcionou; não aparece na tela, então mantém BR-PIN-007). B) Nada.
