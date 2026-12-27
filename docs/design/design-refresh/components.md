# Componentes: especificação

> Parte do [design-refresh](README.md). Todos os valores citados são tokens de [`tokens/theme.ts`](tokens/theme.ts).
> Componentes compartilhados ficam em `src/components/ui/` (um por arquivo, exportados por `ui/index.ts`). Os do chat ficam em `src/components/chat/`.
> Legenda: **[novo]** componente novo · **[muda]** componente que já existe e muda · **[mantém]** sem mudança visual relevante.

## 0. Como aplicar o tema (base de tudo)

- `theme.ts` exporta `lightColors` e `darkColors` (do mesmo tipo `ColorTokens`), além de `typography`, `spacing`, `radius`, `elevation`, `iconSize`, `sizes`, `motion` e `avatarColors`.
- Novo hook `useTheme()` (em `src/hooks/`) usa `useColorScheme()` e devolve `{ colors, isDark }`.
- Padrão de estilos, compatível com o AGENTS.md (o `StyleSheet.create` continua no fim do arquivo):
  ```tsx
  const styles = useThemedStyles(createStyles);
  // ...
  const createStyles = (c: ColorTokens) => StyleSheet.create({ ... });
  ```
  `useThemedStyles` memoriza o resultado por tema.
- `NavigationContainer` recebe um `theme` montado a partir dos tokens (`background`, `surface` como card, `onSurface` como texto, `outlineVariant` como borda, `primary`).
- Barra de status: `<StatusBar style="auto" />` (`expo-status-bar`, incluído no Expo Go).
- O AGENTS.md (seção 5, "Styles") deve ser atualizado para citar `useTheme` e `useThemedStyles` no lugar de importar `colors` direto.

## 1. Button [muda]

| Propriedade | Valores |
|---|---|
| `variant` | `filled` (principal, padrão) · `tonal` (secundária, ex.: "Tentar de novo") · `outline` (secundária com borda) · `text` (links, ações de diálogo) |
| `size` | `md` (altura `sizes.buttonHeight` = 48) · `sm` (altura visual `sizes.buttonHeightSmall` = 36, área de toque de 48 com `hitSlop`) |
| `isDestructive` | troca a cor do texto ou do fundo por `error` / `onError` |
| `icon` | nome de Ionicon opcional, à esquerda, com `iconSize.md` |
| `isLoading` | spinner no lugar do ícone e rótulo de progresso ("Entrando…"); o botão não aceita novo toque |
| `fullWidth` | padrão `true` em `md` |

- **Visual:** `radius.pill`; texto `typography.label` (`labelSmall` no `sm`); padding horizontal `spacing.lg` (`md` no `sm`).
- **Cores por variante:**

  | Variante | Fundo | Texto | Borda |
  |---|---|---|---|
  | `filled` | `primary` | `onPrimary` | — |
  | `tonal` | `primaryContainer` | `onPrimaryContainer` | — |
  | `outline` | transparente | `primary` | 1 px `outline` |
  | `text` | transparente | `primary` | — |

- **Estados:**
  - pressionado: sobreposição `pressedOverlay`, sem opacidade 0,7;
  - foco (teclado físico ou leitor de tela): anel de 2 px `primary` com 2 px de afastamento;
  - desabilitado: opacidade `stateOpacity.disabled`;
  - carregando: conforme `isLoading` acima.
- **Acessibilidade:** `accessibilityRole="button"` e `accessibilityState={{ disabled, busy: isLoading }}`. Com `isLoading`, o `accessibilityLabel` vira o rótulo de progresso.
- **Regra D12:** botões de formulário não ficam desabilitados por validação.

## 2. IconButton [muda]

- **Propriedades:**
  - `icon`: nome de Ionicon (substitui o `source` PNG);
  - `label` (obrigatório, pt-BR);
  - `variant`: `standard` (sem fundo, ícone `onSurface`) · `tonal` (círculo de 40 com `primaryContainer` e ícone `onPrimaryContainer`) · `filled` (círculo de 48 com `primary` e ícone `onPrimary`, usado no botão de enviar);
  - `badge?: number`;
  - `disabled`.
- **Tamanhos:** área de toque sempre `sizes.touchTarget` (48 × 48). Ícone `iconSize.lg` (24), ou `iconSize.md` (20) no `tonal` e no `filled`.
- **Estados:**
  - pressionado: `pressedOverlay` circular;
  - desabilitado: o `filled` usa fundo `surfaceVariant` e ícone `onSurfaceVariant`, com opacidade `disabled`;
  - foco: anel `primary`.
- **Acessibilidade:** `accessibilityLabel={label}` e `accessibilityState`. Com `badge`, o rótulo vira "{label}, {n} novas".

## 3. TextField / EmailField / PasswordField [muda] / [novo]

- **Anatomia:** rótulo visível acima, campo, texto de ajuda ou de erro abaixo.
- **Propriedades:**
  - `label` (obrigatório);
  - `helperText?`;
  - `errorText?` (quando presente, o campo fica em estado de erro);
  - `leadingIcon?`, `trailing?` (slot);
  - mais as props de `TextInput`.
- **Visual:**
  - campo com altura mínima `sizes.inputHeight`, `radius.md`, fundo `surface`, borda 1 px `outline` (4,47:1, cumpre os 3:1);
  - texto `typography.body` em `onSurface`; placeholder em `onSurfaceVariant`;
  - rótulo `typography.labelSmall` em `onSurface`, com `spacing.xs + 2` até o campo;
  - ajuda `typography.bodySmall` em `onSurfaceVariant`.
- **Estados:**
  - foco: borda 2 px `primary`;
  - erro: borda 2 px `error`, texto de erro em `error` com ícone `alert-circle-outline` (`iconSize.sm`), para a cor não ser o único sinal;
  - desabilitado: opacidade `disabled`.
- **Acessibilidade:** `accessibilityLabel={label}`. O `accessibilityHint` recebe o texto de ajuda. Erro: o texto ganha `accessibilityLiveRegion="polite"` e é lido junto com o campo.
- **Validação (D12):** no `onBlur` (depois do primeiro foco) e ao enviar. O erro some assim que o valor fica válido.
- **EmailField:** como hoje (teclado, autocomplete, sem maiúsculas). O rótulo padrão é "E-mail".
- **PasswordField [novo]:** `secureTextEntry` mais um `IconButton` `standard` no `trailing` (`eye-outline` / `eye-off-outline`). Rótulos: "Mostrar senha" / "Ocultar senha".
  - **`visibilityLabel?` [muda, STEP-ACS-03]:** o que o botão mostra ou oculta, em minúsculas; padrão `'senha'`. Rótulo do botão = "Mostrar {visibilityLabel}" / "Ocultar {visibilityLabel}". Login e cadastro não mudam ("Mostrar senha"); em Trocar senha: `'senha atual'`, `'nova senha'`, `'confirmação da senha'`, para os três botões não terem o mesmo nome no leitor de tela (screens.md §14.3).
  - O botão não tira o foco do campo nem fecha o teclado; o estado visível é por campo e começa oculto.

## 4. InlineMessage (banner) [novo, substitui `ErrorText` nos formulários]

- **Propriedades:** `tone`: `error` | `success` | `warning` | `info`; `message`.
- **Visual:** `radius.md`, padding `spacing.ms`, ícone `iconSize.md` mais o texto `typography.bodySmall`. As cores vêm de `*Container` / `on*Container` (`info` usa `primaryContainer`).

  | Tom | Ícone |
  |---|---|
  | `error` | `alert-circle-outline` |
  | `success` | `checkmark-circle-outline` |
  | `warning` | `cloud-offline-outline` |
  | `info` | `information-circle-outline` |

- **Uso:** erros que não são de um campo (credenciais, rede) e mensagens neutras (Esqueceu a senha).
- **Acessibilidade:** `error` usa `accessibilityRole="alert"`; os outros tons usam `accessibilityLiveRegion="polite"`.
- O `ErrorText` atual pode virar um atalho: `<InlineMessage tone="error" />`.
- **`icon?` e `action?` [muda, STEP-PRF-02]:** `icon` troca o ícone padrão do tom (permissão: `lock-closed-outline`). `action: { label, onPress }` mostra um `Button text sm` abaixo do texto, alinhado à esquerda, na cor `on{Tom}Container` com peso 700 (não `primary`, para manter o contraste do par do contêiner), área de toque de 48. Com fonte grande, quebra junto com o texto. Uso: "Abrir ajustes" (screens.md §13.11.3).

## 5. Avatar [novo]

- **Propriedades:** `name`, `uid`, `photo?` (data URI base64, Q22 = B), `isDeleted?`, `size`: `xs` 28 · `sm` 32 · `md` 48 · `lg` 72 · `xl` 96.
- **Prioridade:** `isDeleted` → ícone `person` branco sobre `avatarDeleted` (D22); `photo` válida → `Image` circular (`resizeMode="cover"`; se não carregar, volta às iniciais); senão, iniciais.
- **STEP-PRF-02:** `photo` válida = texto que começa com `data:image/jpeg;base64,`; qualquer outra coisa é ignorada. As iniciais ficam por baixo e a `Image` as cobre quando decodifica (sem spinner nem fade). `onError` → só iniciais. Quem decide se passa `photo` é a tela (conversa somente leitura, bloqueados e excluídos nunca passam; screens.md §13.11.5).
- **Grupos:** as iniciais vêm do nome do grupo, e a cor vem do id do grupo (mesma função).
- **Iniciais (BR-DSG-001):** primeira letra da primeira palavra + primeira letra da última, em maiúsculas. Com uma só palavra, 1 letra. Sem letra (só emoji ou símbolo): ícone `person` branco.
- **Cor (BR-DSG-002):** `avatarColors[hash(uid) % 8]`. O hash é estável, por exemplo a soma dos códigos dos caracteres; a função pura vai para `src/lib/`.
- **Texto:** `avatarText` (branco), `fontWeight: '600'`. Tamanho da fonte: 11 (`xs`), 13 (`sm`), 17 (`md`), 26 (`lg`) ou 34 (`xl`), com `maxFontSizeMultiplier={1}`, porque o círculo é fixo.
- **Acessibilidade:** decorativo (`accessible={false}`). O nome é lido pelo item da lista.

## 6. Badge [novo]

- Contador em pílula: altura mínima `sizes.badgeMinSize`, padding horizontal 6, fundo `badge`, texto `onBadge` em `typography.caption` com peso 700. Mostra "99+" acima de 99 (BR-UNR-002). Não aparece quando o valor é 0.
- Na tab bar, ganha uma borda de 2 px em `surface` para se separar do ícone.
- **Acessibilidade:** não é lido sozinho. O número entra no rótulo do elemento pai ("Conversas, 2 não lidas").

## 7. ListItem [muda]

- **Slots:**
  - `leading`: `Avatar md`;
  - `title`;
  - `subtitle`;
  - `meta`: canto superior direito, `typography.caption` (hora, "há 2 dias");
  - `trailing`: canto inferior direito (`Badge`) ou um botão `text`;
  - `actions`: linha abaixo do texto, para os botões `sm` (Aceitar/Recusar).
- **Visual:**
  - altura mínima `sizes.listItemMinHeight`, padding `spacing.ms` × `spacing.md`, fundo `surface`;
  - divisor de 1 px `outlineVariant` começando depois do avatar (recuo de 76);
  - título `typography.title` em `onSurface`; subtítulo `typography.bodySmall` em `onSurfaceVariant`; ambos em 1 linha com "…".
- **Variante `isUnread`:** título com peso 700, subtítulo em `onSurface` com peso 600, `meta` em `primary` com peso 600, mais o `Badge`. O badge garante que a cor não é o único sinal.
- **Estados:** pressionado com `pressedOverlay`; foco com anel `primary` interno.
- **Acessibilidade:** um único elemento acessível, com rótulo composto, por exemplo "Ana Souza, 2 mensagens não lidas, Combinado!, às 14:05" (regra completa em screens.md §4). As ações de `actions` ficam fora desse elemento, como botões próprios.
- **Fonte ampliada:** a altura cresce; `meta` e `trailing` passam para baixo do título quando não couberem.
- **[muda, STEP-PRF-04]** prop `accessibilityHint?` repassada ao `Pressable`. Itens de Pedidos (`ReceivedRequestItem`, `SentRequestItem`) ganham `onOpenProfile`: vira o `onPress` do item (só a parte de cima; `actions` continua fora), com `accessibilityHint="Abre o perfil."` e `accessibilityActions=[{ label: VIEW_PROFILE_LABEL }]`. Rótulo do item sem mudança. Detalhes: screens.md §12.11.1.
- **[muda, STEP-ATT-01]** prop `subtitleIcon?: IoniconName`: ícone `iconSize.sm` (16) antes do subtítulo, na mesma linha, gap `spacing.xs`, centralizado na linha; cor igual à do subtítulo (`onSurfaceVariant`; `onSurface` com `isUnread`); `accessible={false}`. O "…" corta só o texto; o ícone nunca corta. Usado na prévia de imagem de Conversas (screens.md §17.5).

## 8. SearchField [novo]

- Altura 40 (área de toque de 48 pela margem), `radius.pill`, fundo `surfaceVariant`, ícone `search-outline` em `onSurfaceVariant`. Placeholder "Buscar".
- Com texto, aparece o botão "Limpar busca" (`close-circle`, área de 48).
- `returnKeyType="search"`, `accessibilityRole="search"`.
- Fica no cabeçalho de Conversas e Contatos (SRC).

## 9. SegmentedControl [novo]

- Para Recebidos/Enviados em Pedidos (provisório, REQ).
- Trilho com fundo `surfaceVariant`, `radius.pill` e padding `spacing.xs`.
- Segmento com altura 40 e `typography.labelSmall`:
  - ativo no tema claro: fundo `surface`, texto `onSurface`, `elevation.level1`;
  - ativo no tema escuro: fundo `primaryContainer`, texto `onPrimaryContainer`;
  - inativo: texto `onSurfaceVariant`.
- **Acessibilidade:** `accessibilityRole="tablist"` no trilho; cada segmento usa `role="tab"` com `selected`.

## 10. StateView: EmptyState [muda] e ErrorState [novo]

- **Base comum:**
  - centralizado, padding `spacing.xl`;
  - círculo de 96 em `primaryContainer` com ícone `iconSize.hero` em `onPrimaryContainer` (no erro: `errorContainer` / `onErrorContainer`);
  - título `typography.title`;
  - descrição `typography.bodySmall` em `onSurfaceVariant`;
  - ação opcional: `Button` com largura do conteúdo, `spacing.md` acima.
- **EmptyState:** propriedades `icon`, `title`, `description?`, `action?`. A imagem `teamsBV.png` sai.
- **ErrorState:**
  - título fixo "Não foi possível carregar";
  - descrição = `toUserMessage(error)`;
  - ação `tonal` "Tentar de novo" com ícone `refresh`. Precisa de `retry()` no `useSubscription` (ver as notas no README).

## 11. SkeletonList [novo] e LoadingView [mantém]

- **SkeletonList:** 7 linhas com o mesmo desenho do `ListItem`: círculo de 48 e duas barras (14 e 12 de altura) em `surfaceVariant`, `radius.sm`.
  - Animação de opacidade de 1 → 0,5 em `motion.duration.slow × 3`, em loop. Fica estática com "Reduzir movimento".
  - Aparece só depois de `motion.skeletonDelayMs`.
  - Acessibilidade: `accessibilityLabel="Carregando"`, `accessibilityState={{ busy: true }}`.
- **LoadingView:** fica para a carga inicial da sessão. O spinner usa `primary`.

## 12. ConnectionBanner [novo]

- Faixa abaixo do cabeçalho da tela, com fundo `warningContainer`, texto `onWarningContainer` (`bodySmall`), ícone `cloud-offline-outline` e padding `spacing.sm` × `spacing.md`.
- Texto: "Sem conexão. Tentando reconectar…".
- Entra e sai com altura animada (`motion.duration.normal`).
- `accessibilityLiveRegion="polite"`.
- Fonte do estado: `.info/connected`. Aparece depois de 2 s desconectado, para evitar que pisque.

## 13. Snackbar [novo]

- Fica acima da tab bar ou do composer, com margem `spacing.md`.
- `radius.md`, fundo `inverseSurface`, texto `inverseOnSurface` (`bodySmall`), ícone opcional, ação opcional em `inversePrimary` (`labelSmall`), `elevation.level2`.
- Dura `motion.snackbarMs`. Some com o toque ou quando aparece um novo. Mostra um por vez.
- **Acessibilidade:** `AccessibilityInfo.announceForAccessibility(texto)`. Com a ação presente, o tempo dobra.
- **Implementação:** `SnackbarProvider` + `useSnackbar()` (contexto simples, sem dependência).

## 14. FormScreen [muda]

- Fundo `background` (não mais `primary`).
- Conteúdo com padding `spacing.lg`, `gap: spacing.md`, `maxWidth: sizes.formMaxWidth`, centralizado na horizontal.
- `KeyboardAvoidingView`: `padding` no iOS, `height` no Android, com `keyboardVerticalOffset` = `useHeaderHeight()` quando houver header.
- O `ScrollView` continua com `keyboardShouldPersistTaps="handled"`.
- `isCentered` continua existindo (usado no Login).

## 15. SubscriptionList [muda]

- `loading` → `SkeletonList`.
- `error` → `ErrorState` com `onRetry`.
- `ready` vazio → `EmptyState` com `icon`, `title`, `description` e `action`.
- Novas props: `empty: { icon; title; description?; action? }` e `ListHeaderComponent?` (para a busca, se ela rolar junto).

## 16. Componentes do chat (`src/components/chat/`)

### MessageBubble [muda]

- **Propriedades:**
  - `text`, `time` (HH:mm), `isMine`;
  - `position`: `single` | `first` | `middle` | `last` (D13);
  - `status?` (só nas minhas): `sending` | `sent` | `failed`;
  - `onPressFailed?`.
- **Visual:**
  - largura máxima `sizes.bubbleMaxWidth`; padding `spacing.sm` (topo) / `spacing.ms` (lados) / 6 (base); `radius.xl`;
  - cantos do lado do autor: `first` → inferior `xs`; `middle` → superior e inferior `xs`; `last` → superior `xs`;
  - espaço vertical: `spacing.xxs` dentro do grupo e `spacing.sm` entre grupos;
  - minhas: fundo `bubbleMine`, texto `onBubbleMine`;
  - do outro: fundo `bubbleTheirs`, texto `onBubbleTheirs`;
  - texto `typography.body`, com `selectable`.
- **Meta** (dentro do balão, alinhada à direita): hora em `typography.caption` com a cor `on*Muted`, mais o ícone de status `iconSize.sm − 2`:

  | Status | Ícone | Rótulo acessível |
  |---|---|---|
  | `sending` | `time-outline` | "enviando" |
  | `sent` | `checkmark` | "enviada" |
  | `failed` | `alert-circle` | "não enviada" |

- **Falha:** abaixo do balão, uma linha em `error` (`caption`) com ícone: "Não enviada. Toque para tentar de novo." Tocar abre um `ActionSheet` (título "Mensagem não enviada") com "Tentar de novo", "Apagar" (destrutivo) e "Cancelar" (D10). Se o servidor recusou por permissão (FR-DLV-003), a linha mostra o motivo e o alerta não oferece "Tentar de novo".
- **Acessibilidade:** rótulo "Você, 14:06: Vou levar o notebook. Enviando." ou "Ana Souza, 14:05: Combinado!…". Na falha: `accessibilityRole="button"` e `accessibilityHint="Toque duas vezes para ver as opções"`.
- **Ajuste:** o `MessageBubble` atual aplica `backgroundColor` e `borderRadius` no `Text`. Passa a ser uma `View` (o balão) com o `Text` dentro.

### DateSeparator [novo]

- Pílula centralizada: fundo `surfaceVariant`, texto `onSurfaceVariant` em `caption` com peso 600, padding `spacing.xs` × `spacing.ms`, margem vertical `spacing.ms`.
- Texto: "Hoje", "Ontem" ou a data "dd/MM/aaaa" (FR-UNR-003).
- `accessibilityRole="header"`.

### HistoryEdge [novo]

- Topo da lista:
  - carregando mais: spinner `primary` pequeno;
  - fim: "Início da conversa" (`caption`, `onSurfaceVariant`);
  - falha: `Button text` "Não foi possível carregar mensagens antigas. Tocar para tentar de novo." (FR-HIS-001).

### NewMessagesButton [novo]

- Pílula flutuante centralizada, 16 acima do composer: altura 40 (área de 48), fundo `primary`, texto `onPrimary` em `labelSmall`, ícone `arrow-down`, `elevation.level2`. Texto: "Novas mensagens" (FR-HIS-002).
- Aparece quando chega uma mensagem e o usuário está a mais de 1 tela do fim. Tocar rola até o fim (sem animação com "Reduzir movimento").
- Sem mensagens novas, mas longe do fim: só o botão circular de ícone `arrow-down` (`IconButton` com `surface` e `elevation.level2`), com o rótulo "Ir para a mensagem mais recente".

### MessageComposer [muda]

- Barra com fundo `surface`, borda superior de 1 px `outlineVariant`, padding `spacing.sm` (topo) e `spacing.ms` / `spacing.sm` (lados), mais `insets.bottom` quando o teclado está fechado.
- **Campo:** `TextInput` multilinha, altura mínima 44, máxima de 5 linhas (≈ 120), `radius.xl + 2` (22), borda 1 px `outline`, fundo `surface`, `typography.body`. Placeholder "Mensagem". `accessibilityLabel="Mensagem"`.
- **Anexar** (fase 3, ATT): `IconButton standard` à esquerda do campo, com o ícone `image-outline` e o rótulo "Anexar imagem". Abre um `ActionSheet` com "Câmera" e "Galeria". **Só a partir do STEP-ATT-02**: no STEP-ATT-01 o composer não muda.
- **Enviar:** `IconButton` `filled` com o ícone `send` e o rótulo "Enviar mensagem". Fica desabilitado com texto vazio (D12).
- **Contador:** aparece a partir de 900 caracteres, alinhado à direita acima do campo: "962/1000" (`caption`, `onSurfaceVariant`); em `error` ao chegar a 1000. É anunciado ao cruzar 900 e ao chegar a 1000.
- O erro de envio deixa de ficar entre a lista e o composer: passa para o balão (status `failed`).

## 17. Componentes da rodada 2 (perfil, conta, bloqueio, imagens, grupos, avisos)

### ActionSheet [novo]

- Folha inferior sobre um `Modal` do RN (sem dependência):
  - véu `scrim`; folha `surface` (no escuro, `neutral-850`) com `radius.lg` nos cantos de cima;
  - alça de 32 × 4 em `outline`;
  - título opcional em `caption`, `onSurfaceVariant`;
  - itens de 56 de altura com ícone `iconSize.lg` e texto `body`; o item destrutivo fica em `error`;
  - por último, o item "Cancelar".
- Respeita `insets.bottom`. Abre com um deslize de `motion.duration.normal` (com "Reduzir movimento", só a opacidade muda).
- Fecha ao tocar no véu, com o gesto de voltar do Android ou ao escolher um item.
- **Acessibilidade:** o foco vai para o primeiro item; cada item tem `accessibilityRole="button"`; o escape do iOS (`onAccessibilityEscape`) fecha a folha.
- **Usos:**
  - menu "…" do chat e toque longo em Contatos (`ContactActionsSheet`; o STEP-CON-02 acrescenta "Bloquear", screens.md §21.1). **[muda, STEP-PRF-03]** prop `onViewProfile?`: item "Ver perfil" (`person-outline`, não destrutivo), sempre o **primeiro**; os rótulos exportados ganham `VIEW_PROFILE_LABEL = 'Ver perfil'` (também nas `accessibilityActions` de Contatos). Com `onViewProfile`, o menu 1:1 nunca fica vazio (screens.md §12.1);
  - "Mais opções" de um pedido recebido;
  - foto do perfil;
  - anexar imagem;
  - mensagem com falha;
  - membro do grupo;
  - "Nova conversa".

### NoticeBanner [novo]

- **Props:** `tone` (`info`, único usado hoje), `icon`, `title`, `message`, `actions` (até 2: `{ label, onPress, isLoading?, isDisabled?, accessibilityLabel? }`) e `isVisible` (anima a altura ao entrar e sair).
- **Visual:** encostado no cabeçalho, largura toda, sem raio. Fundo `primaryContainer` (tom `info`); ícone `iconSize.md` e textos em `onPrimaryContainer`; título `labelSmall`, mensagem `bodySmall`. Ações = `Button text sm` (cor `primary`, sem variação nova), em linha com `flexWrap`, recuadas para alinhar o texto do botão com o texto do banner. Padding `spacing.ms` × `spacing.md`, `spacing.xs` embaixo.
- **Acessibilidade:** ícone decorativo; título + mensagem num grupo lido junto; a mensagem tem `accessibilityLiveRegion="polite"` (anuncia quando muda); botões fora do grupo. Não rouba o foco. Saída sem animação com "Reduzir movimento".
- **Lugar:** no `header` da aba, abaixo do `ConnectionBanner` (screens.md §11.1).
- **Uso:** a verificação de e-mail (D18, STEP-ACS-02). Todos os estados ("Já confirmei" carregando, "Ainda não identificamos…", "Reenviar em {s} s", erros, sem internet, fonte ampliada): [screens.md §11](screens.md#11-aviso-confirme-seu-e-mail-acs-q9--b-pronto-para-o-step-acs-02).

### ReadOnlyNotice [novo]

- Ocupa o lugar do `MessageComposer` (D19): fundo `surface`, borda superior `outlineVariant`, padding `spacing.ms` × `spacing.md` + `insets.bottom`.
- Conteúdo: ícone `iconSize.md` em `onSurfaceVariant`, texto `bodySmall` em `onSurfaceVariant` e, à direita, **ou** um `Button text sm` opcional (`action`) **ou** um status opcional (`status`, STEP-CON-03): ícone `iconSize.sm` + texto `labelSmall`, ambos `onSurfaceVariant`, sem toque, sem quebra de linha. Com fonte grande, a ação ou o status desce para baixo do texto (`flexWrap`).
- **Variantes:**

  | Situação | Ícone | Texto | Ação |
  |---|---|---|---|
  | Contato removido (por qualquer lado) ou eu fui bloqueado | `person-remove-outline` | "Vocês não são mais contatos." | "Enviar pedido" (abre Adicionar contato com o e-mail preenchido; FR-CON-004, BR-CON-006. Se a pessoa me bloqueou, o envio mostra "Não é possível enviar um pedido para esta pessoa agora."). Sem e-mail no resumo, ou enquanto as leituras chegam: sem ação. |
  | Pedido pendente dele para mim (STEP-CON-03) | `person-remove-outline` | "Vocês não são mais contatos." | "Ver pedido" (abre Pedidos → Recebidos) |
  | Pedido pendente meu (STEP-CON-03) | `person-remove-outline` | "Vocês não são mais contatos." | `status`: `time-outline` + "Pedido enviado" (sem toque) |
  | Eu bloqueei | `ban-outline` | "Você bloqueou {nome}." | "Desbloquear" (`Alert` de confirmação) |
  | Conta excluída | `person-outline` | "Esta conta foi excluída." | — |
  | Saí ou fui removido do grupo | `exit-outline` | "Você não faz mais parte deste grupo." | — |

- `accessibilityLiveRegion="polite"` quando o estado muda com o chat aberto.
- **Ordem de prioridade, carregamento e mudanças ao vivo:** [screens.md §22](screens.md#22-conversa-somente-leitura-variações-do-aviso-con-step-con-03).
- **STEP-CON-03** (decisão de 2026-12-17; desenhado junto com o STEP-CON-02): a ação aceita `isLoading` (repassado ao `Button`: spinner, desabilitado, rótulo acessível "Desbloqueando {nome}"). A escolha da variante e os estados do "Desbloquear" estão em [screens.md §21.5](screens.md#215-conversa-de-quem-bloqueou).

### SettingsGroup / SettingsRow [novo]

- **Grupo:** rótulo `caption` em maiúsculas (`onSurfaceVariant`, padding `spacing.lg` × `spacing.xl` / `spacing.sm`) + um cartão `surface` com `radius.lg` e margem lateral `spacing.md`.
- **Linha:**
  - altura mínima de 56, padding horizontal `spacing.md`;
  - ícone `iconSize.lg` em `onSurfaceVariant` e texto `body`;
  - `value?` em `bodySmall`, `onSurfaceVariant`, à direita;
  - `chevron-forward` em `outline` quando a linha navega;
  - divisor de 1 px `outlineVariant` recuado em 56;
  - variante `isDestructive`: texto e ícone em `error`, sem chevron.
- **Acessibilidade:** `accessibilityRole="button"`; o rótulo inclui o `value`.

### ProfileHeader [novo]

- Bloco centralizado: `Avatar xl` (96), nome em `headline`, e-mail em `bodySmall` (`onSurfaceVariant`), padding `spacing.lg`.
- **`action?: ReactNode` [muda, STEP-PRF-01]:** slot abaixo do e-mail para um botão (na aba Conta: `Button tonal sm` "Editar perfil", sem `fullWidth`, centralizado, `spacing.md` acima, valor do componente). O bloco nome + e-mail continua um único elemento acessível; o `action` fica **fora** dele (irmão, não filho do `View accessible`), senão o leitor de tela não chega ao botão. Sem `action`, nada muda (Dados do grupo). No Perfil do contato o `action` é "Enviar mensagem" (`Button tonal` `md`, sem `fullWidth`) ou, quando não é mais contato, a linha "Vocês não são mais contatos." (screens.md §12.2 e §12.5).
- **`photo?` [muda, STEP-PRF-02]:** repassado ao `Avatar`.
- **Slot `action` no perfil por pedido [STEP-PRF-04]:** recebido = linha `Button filled md` "Aceitar" + `Button outline md` "Recusar" (centralizada, `gap` `spacing.ms`, `flexWrap`; com fonte grande, um embaixo do outro na largura da coluna); enviado = vazio; não pendente = linha "Este pedido não está mais pendente." (`mail-outline`), no mesmo estilo de "Vocês não são mais contatos." (pode ser o mesmo componente de nota com `icon` e `text`). screens.md §12.11.2.
- **`subtitle` opcional [muda, STEP-PRF-03]:** sem e-mail (ex-contato sem e-mail no resumo da conversa), a linha não aparece e o rótulo acessível fica só "{nome}". Nome e e-mail sem limite de linhas (quebram).

### Perfil por pedido: hooks e rota [muda, STEP-PRF-04]

- Sem componente visual novo. Rota `ContactProfile` ganha `from: 'requests'` e `email?` (screens.md §12.11.3).
- Escolha do estado (BR-PRF-015) numa função pura em `src/lib/` (ao lado de `contactProfileState`), com os 4 casos + "já foi contato" (pergunta 26) e testes unitários.
- `useRequestActions`: as ações aceitam opções `{ offerChat?: boolean; onDone?: () => void }`. Na lista, nada muda (`offerChat` padrão `true`); no perfil, `offerChat: false` (Snackbar de aceite sem "Conversar") e `onDone` = `goBack()` para recusar e cancelar. `useBlockUser().confirmBlock` ganha o mesmo `onDone` (voltar) quando chamado do perfil por pedido. Textos, confirmações e gravações sem mudança (BR-PRF-016).
- Enquanto uma ação do perfil está em andamento (ou até o contato chegar depois de "Aceitar"), a tela congela o estado exibido (screens.md §12.11.4, "Sem estado intermediário").

### ChatHeaderTitle [muda, STEP-PRF-03]

- Prop `onPress?`: com ela, o título (avatar + nome) vira um `Pressable` só, `accessibilityRole="button"`, rótulo "{nome}", dica "Abre o perfil.", opacidade `stateOpacity.pressed` ao pressionar, altura mínima `sizes.touchTarget`. Sem `onPress` (conta excluída), continua `accessibilityRole="header"` e não é tocável. Detalhes: screens.md §12.1 e §12.8.
- Variante `editable` (Editar perfil, **STEP-PRF-02**; no STEP-PRF-01 a tela usa só o `Avatar xl` decorativo, screens.md §13.2). Um `IconButton filled` de 36 visual (área de toque de 48), rótulo "Alterar foto", sobreposto ao canto inferior direito do avatar; tocar no avatar faz o mesmo. Em Editar perfil mostra só o avatar (sem nome e e-mail). Props: `onEditPhoto`, `isPhotoBusy` (spinner sobre `scrim` circular depois de 150 ms; botão de câmera desabilitado). Ícone `camera-outline`, anel de 3 px em `background`. Detalhes: screens.md §13.11.1–2.

### ImageBubble [novo] (STEP-ATT-01; envio no STEP-ATT-02)

Arquivo `src/components/chat/ImageBubble.tsx`. O `MessageList` escolhe `ImageBubble` quando a mensagem é `type: 'image'` válida; imagem inválida continua no `MessageBubble` com "Mensagem não suportada nesta versão." (§9 dos requisitos).

- **Props:** `thumbnail` (data URL), `width`, `height` (da mensagem, 1 a 1024), `caption?`, `time`, `isMine`, `authorName`, `position` (D13, como o `MessageBubble`), `status?` (só nas minhas; no STEP-ATT-01 sempre `sent`), `state` (`thumbnail` | `loading` | `error` | `loaded`), `fullImage?` (data URL da sessão), `onPress`.
- **Contêiner:** a mesma linha, alinhamento, margens de grupo (`spacing.sm` / `spacing.xxs`), fundos (`bubbleMine` / `bubbleTheirs`), `radius.xl` e cantos agrupados do `MessageBubble`. Padding `spacing.xs` (4) nos quatro lados. Sem o `maxWidth: 80%`: a largura é a da imagem + 8.
- **Moldura da imagem (BR-ATT-006):**
  - proporção `r = width / height`, limitada a **0,5–2** (`clamp`); a imagem preenche a moldura em `cover`, então só fotos fora dessa faixa (panorama, print muito alto) aparecem cortadas no balão; o `ImageViewer` mostra a imagem inteira;
  - `r ≥ 1`: largura `L`, altura `L / r`; `r < 1`: altura `L`, largura `L × r`; com `L = min(sizes.chatImageMax, 80% da largura da lista − 8)` (240 em todo celular comum);
  - o tamanho sai só das dimensões gravadas: a moldura existe desde o primeiro quadro, e trocar a miniatura pela imagem completa não muda o tamanho de nada (sem "pulo" na lista invertida);
  - cantos: `radius.xl − 4` (16) nos cantos livres; nos cantos agrupados do lado do autor, 2 (acompanha o `radius.xs` do balão);
  - função pura `imageFrameSize(width, height, maxSide)` em `src/lib/`, com testes (1024×768 → 240×180; 768×1024 → 180×240; 1024×100 → 240×120; 50×1024 → 120×240; 1×1 → 240×240).
- **Estados** (o selo é um círculo de 48 visual, centralizado, fundo `media.controlScrim`, conteúdo `media.onBackground`; não é um botão separado, o balão inteiro é o alvo):

  | Estado | Moldura | Selo | Abaixo do balão |
  |---|---|---|---|
  | `thumbnail` (padrão de quem recebe) | Miniatura de 64 px ampliada com `blurRadius` (~12; ajustar para ficar parecido no Android e no iOS) | `image-outline` `iconSize.md` | — |
  | `thumbnail` com miniatura ilegível (`onError` da `Image`) | Fundo `outlineVariant` | `image-outline` | — (continua tocável e baixa a imagem completa) |
  | `loading` | Miniatura desfocada | `ActivityIndicator` `small` em `media.onBackground` (sem pulso com "Reduzir movimento": o indicador nativo já é aceito) | — |
  | `error` | Miniatura desfocada | `refresh` `iconSize.md` | Linha igual à `FailureLine` do `MessageBubble`: ícone `alert-circle-outline` + "Não foi possível carregar a imagem. Tocar para tentar de novo." em `caption`, `error`, alinhada ao lado do balão (esquerda nas recebidas, direita nas minhas) e com no máximo 80% da largura |
  | `loaded` | Imagem completa da sessão (`fullImage`), `cover` | — | — |

- **Hora e status:**
  - sem legenda: pílula sobre a imagem, canto inferior direito a `spacing.sm` das bordas, fundo `media.controlScrim`, padding `spacing.xxs` × `spacing.sm`, `radius.pill`, texto `caption` em `media.onBackground`; nas minhas, o ícone de status (`iconSize.sm − 2`) em `media.onBackground` depois da hora;
  - com legenda: a meta normal do `MessageBubble` (cores `on*Muted`) abaixo da legenda.
- **Legenda:** `typography.body`, cor `onBubbleMine` / `onBubbleTheirs`, `selectable`, padding `spacing.xs` (topo) / `spacing.sm` (lados) / 2 (base), largura máxima = largura da imagem (quebra linha; nunca alarga o balão). O texto fica a 12 da borda do balão, alinhado com os balões de texto. A meta abaixo usa padding `0` / `spacing.sm` / 2.
- **Toque:** o balão inteiro (e a linha de erro, quando há) é um `Pressable` com `stateOpacity.pressed` ao pressionar; o alvo tem no mínimo 48 de altura (a moldura mínima já tem 120). `thumbnail` / `error` → baixar; `loading` → nada; `loaded` → abrir o `ImageViewer`. Toque longo: nenhum (copiar legenda fica para a MSG).
- **Acessibilidade:** um único elemento, `accessibilityRole="button"`.
  - Rótulo: "Foto enviada por {autor}, {hora}" + (": {legenda}", se houver) + (". {status falado}", nas minhas). Autor "você" nas minhas. Ex.: "Foto enviada por Ana Souza, 13:41: Vista do escritório novo"; "Foto enviada por você, 10:02. Enviada.".
  - Dica: `thumbnail` e `loaded` "Abre a imagem."; `error` "Tenta carregar de novo."; `loading` sem dica, com `accessibilityState={{ busy: true }}` e rótulo terminando em ". Carregando.".
  - Ao entrar em `error`, anunciar "Não foi possível carregar a imagem." (`announceForAccessibility`). O selo e a pílula são `accessible={false}`.
- **Fonte ampliada:** a moldura e o selo não crescem; a pílula da hora usa `maxFontScale.fixed` (1,5); a legenda e a linha de erro crescem até 200% e quebram linha dentro da largura da imagem / da linha.
- **Tema:** fundos do balão por tema; selo, pílula e miniatura iguais nos dois (sobre a foto).
- **Enviada por mim no STEP-ATT-02:** a imagem local aparece na hora (`loaded`) e o status segue o `MessageBubble` (`sending` / `failed`, com a mesma `FailureLine` e o `ActionSheet` de falha). Detalhes no passo.

### ImageViewer [novo] (STEP-ATT-01; "Salvar no aparelho" no STEP-ATT-03)

Arquivo `src/screens/chat/ImageViewerScreen.tsx` (rota de pilha `ImageViewer`, params `{ chatId, messageId }`; a imagem vem do cache da sessão, nunca pela rota).

- **Apresentação:** `presentation: 'fullScreenModal'`, `animation: 'fade'` (`'none'` com "Reduzir movimento"), sem cabeçalho nativo. Fundo `media.background`, `StatusBar` clara, só retrato (D6).
- **Imagem:** `contain`, centralizada, ocupa a tela inteira (inclusive atrás das barras).
- **Zoom:** pinça de 1× a 4×; toque duplo alterna 1× ↔ 2,5× no ponto tocado; com zoom > 1, arrastar move a imagem dentro dos limites; soltar abaixo de 1× volta a 1×. iOS: `ScrollView` com `maximumZoomScale={4}`. Android: `react-native-gesture-handler` + `react-native-reanimated` (no Expo Go; a confirmar pelo dev). Com "Reduzir movimento", o toque duplo e a volta a 1× não são animados.
- **Barra de cima** (abaixo de `insets.top`, altura 48, padding horizontal `spacing.xs`):
  - à esquerda, `IconButton` "Fechar" (`close`, `media.onBackground`, área de 48);
  - à direita, **nada no STEP-ATT-01** (nem botão desabilitado). No STEP-ATT-03 entra ali o `IconButton` "Salvar no aparelho" (`download-outline`), sem mudar o resto.
- **Barra de baixo** (fundo `media.controlScrim`, padding `spacing.ms` × `spacing.md` + `insets.bottom`):
  - legenda, se houver: `body`, `media.onBackground`, até 4 linhas com "…" (o texto completo está no balão e no rótulo acessível);
  - autor e data: `bodySmall`, `media.onBackground`: "{autor} · {dia}, {hora}", com autor "Você" nas minhas e "Usuário excluído" na conta excluída; dia = "Hoje", "Ontem" ou "dd/MM/aaaa" (o mesmo texto do `DateSeparator`). Ex.: "Ana Souza · Hoje, 13:41".
- **Controles:** um toque simples na imagem esconde ou mostra as duas barras e a barra de status (fade `motion.duration.fast`, sem animação com "Reduzir movimento"). Abrem visíveis. Com leitor de tela ativo, os controles ficam sempre visíveis e o toque não os esconde.
- **Fechar:** "Fechar", botão Voltar do Android, gesto de escape do VoiceOver (`onAccessibilityEscape`), e deslizar para baixo com zoom em 1× (só fora do leitor de tela). Volta ao chat na mesma posição de rolagem.
- **Erro:** se a imagem da sessão não puder ser exibida (`onError`), o centro mostra o ícone `alert-circle-outline` (32) e "Não foi possível carregar a imagem." (`body`, `media.onBackground`), sem barra de baixo; "Fechar" continua. O balão volta ao estado `error` e a imagem sai do cache.
- **Acessibilidade:** `accessibilityViewIsModal`; o foco começa em "Fechar"; a imagem é um elemento `accessibilityRole="image"` com o mesmo rótulo do balão (sem a dica); zoom não é necessário para o leitor de tela. Os textos da barra de baixo são um elemento só ("{legenda}. {autor}, {dia}, {hora}").
- **Fonte ampliada:** a legenda e o autor crescem até 200% e quebram linha (a legenda continua limitada a 4 linhas); os ícones não crescem.
- **Tema:** igual nos dois temas (mídia). Contraste: branco sobre `media.background` 21:1; sobre `media.controlScrim` ≥ 4,74:1 no pior caso (README §4).

### ImageSendPreview [novo] (STEP-ATT-02)

- Tela cheia com fundo `media.background` e a imagem em `contain`.
- Topo: "Cancelar" (`close`).
- Base: o campo "Adicionar legenda" (igual ao campo do composer, sobre `media.controlScrim`, máximo de 1000 caracteres, com o contador a partir de 900) + o botão de enviar `filled`.
- Erro de tamanho (FR-ATT-001): `Alert` "Não foi possível enviar esta imagem. Escolha outra." e a prévia fecha.

### SystemMessage [novo] (grupos)

- Linha centralizada, sem balão: `caption` em `onSurfaceVariant` (peso 600 nos nomes), com margem vertical `spacing.sm`. Exemplo: "Ana Souza criou o grupo", "Bruno adicionou Carla".
- `accessibilityRole="text"`.

### SenderLabel [novo] (grupos)

- Nome do autor acima do primeiro balão do grupo de mensagens de outra pessoa: `caption` com peso 600, em `onSurfaceVariant`, recuado 40 (28 do avatar + 12).
- O `Avatar xs` (28) do autor fica à esquerda do **último** balão do grupo de mensagens. Nos outros balões do grupo, um espaço vazio de 28 mantém o alinhamento.

### SelectableListItem [novo] (grupos)

- `ListItem` com um `trailing` de caixa de seleção: um círculo de 24 com borda de 2 px `outline` quando vazio; preenchido em `primary` com o ícone `checkmark` em `onPrimary` quando marcado.
- `accessibilityRole="checkbox"` + `accessibilityState={{ checked }}`.
- Contatos que não podem entrar (bloqueio, BR-GRP-006) não aparecem na lista.

### SelectedChips [novo] (grupos)

- Faixa rolável na horizontal acima da lista: cada chip tem `Avatar xs`, o primeiro nome e um "x" para remover. Altura de 36, `radius.pill`, `surfaceVariant`. O "x" tem 48 de área de toque e o rótulo "Remover {nome}".

### InAppNotice [novo] (fase 3, STEP-PSH-01)

> Revisado em 2026-12-21 (D35, D36). Tela, textos, estados e regras de convivência: [screens.md §19](screens.md#19-avisos-dentro-do-app-psh-step-psh-01).

- **Peças:** `InAppNoticeProvider` (camada única, montada no topo do app, acima da navegação e dentro do `SafeAreaProvider`) + `InAppNotice` (o cartão). Um por vez; um novo substitui o atual e reinicia o tempo (sem empilhar). A decisão "avisar ou não" fica num ponto único, fora do componente, para o STEP-GRP-03 e o STEP-MSG-04 estenderem.
- **Props do cartão:** `leading` (`{ kind: 'avatar', name, uid, photo? }` ou `{ kind: 'icon', icon: 'person-add-outline' | 'people-outline' }`), `title`, `text`, `textIcon?` (`image-outline`), `announcement`, `hint`, `onPress`, `onDismiss`.
- **Cartão:** `position: absolute`, topo `insets.top + spacing.sm`, laterais `spacing.sm` (+ `insets.left/right`), `maxWidth: sizes.formMaxWidth`, centralizado; `radius.lg`; fundo `surfaceRaised` (token novo); borda 1 `outlineVariant`; `elevation.level2`; padding `spacing.ms`; linha com gap `spacing.ms`, itens centralizados; altura mínima 62.
- **Esquerda:** `Avatar sm` (32) ou círculo de 32 em `primaryContainer` com o ícone `iconSize.md` em `onPrimaryContainer`. Decorativo.
- **Título:** `labelSmall`, `onSurface`, `numberOfLines={1}`. **Texto:** `bodySmall`, `onSurfaceVariant`, `numberOfLines` 1 (ou 2 com `fontScale ≥ 1,3`), `ellipsizeMode="tail"`; `textIcon` em `iconSize.sm` antes do texto, gap `spacing.xs`. `maxFontSizeMultiplier = maxFontScale.default` em ambos.
- **Tempo:** `motion.inAppNoticeMs` (4000, token novo, separado do Snackbar); × 2 com leitor de tela ativo. Pausa enquanto o dedo está no cartão.
- **Animação:** entrada deslizando de cima + opacidade (`motion.duration.normal`, `easing.standard`); saída para cima + opacidade (`fast`); troca de conteúdo com fade `fast`; volta do arraste com `normal`. Com "Reduzir movimento" (`useReduceMotion`): só opacidade, `fast`.
- **Gestos:** `PanResponder`: toque (< 8 de movimento) → `onPress`; arraste vertical para cima segue o dedo; solta com dy ≤ −24 ou vy ≤ −0,5 → dispensa; senão volta. Para baixo, resistência de no máximo 8.
- **Estados:** oculto, entrando, visível, pressionado (`pressedOverlay`), arrastando, substituído, saindo; reduzir movimento; fonte grande.
- **Acessibilidade:** `announceForAccessibility(announcement)` ao mostrar e ao substituir (sem `accessibilityLiveRegion`); cartão `accessible`, `accessibilityRole="button"`, `accessibilityLabel={announcement}`, `accessibilityHint={hint}`; `accessibilityActions` `activate` e `dismiss` ("Dispensar aviso") + `onAccessibilityEscape` no iOS. Não move o foco.
- **Convivência:** a camada usa `pointerEvents="box-none"`; não reage ao teclado; sai quando o `ConnectionBanner` aparece e não mostra avisos enquanto ele estiver visível; Snackbar fica embaixo e não interage (D36).

## 18. Componentes de PRS e MSG (fase 3, rodada de 2026-12-21)

> Telas e estados: [screens.md §23 e §24](screens.md#23-presença-digitando-e-confirmação-de-leitura-prs). Decisões D37 a D42. Tokens novos: `readReceipt`, `maxFontScale.header`.

### ChatHeaderTitle [muda, PRS-01; digitando PRS-02]

- Prop `subtitle?`. **Implementado no STEP-PRS-01 como `string`** (sempre `onSurfaceVariant`). O PRS-02 a amplia para `{ text: string; tone: 'default' | 'typing' }` (ou acrescenta `subtitleTone`). Com ela: coluna nome (`title`) + subtítulo (`caption`; `onSurfaceVariant` em `default`, `primary` em `typing`), ambos 1 linha com "…" e `maxFontSizeMultiplier={maxFontScale.header}`. Sem ela: igual a hoje.
- Troca de texto com fade `motion.duration.fast` (sem animação com `useReduceMotion`).
- Rótulo acessível: "{nome}, {subtítulo}" (sem as reticências; "digitando" em vez de "digitando…"). Não anuncia mudanças.
- Quem decide o texto (presença, digitando, "{n} membros", nada) é uma função pura em `src/lib/` (prioridade: digitando > presença ou "{n} membros" > nada), com testes.

### SettingsGroup [muda, PRS-01]

- Prop `footer?: ReactNode` (normalmente um texto `bodySmall`, `onSurfaceVariant`), abaixo do cartão, padding `spacing.sm` (topo) × `spacing.xl` (lados). Pode conter um `Button text sm` (estado de erro).

### SettingsSwitchRow [novo, PRS-01]

- Mesma linha do `SettingsRow` (altura mínima 56, ícone `iconSize.lg` `onSurfaceVariant`, título `body` até 2 linhas, divisor), com `Switch` nativo à direita no lugar do chevron.
- Props: `icon`, `title`, `accessibilityLabel`, `value`, `onValueChange`, `disabled?`, `hasDivider?`.
- `Switch`: `trackColor={{ false: outline, true: primary }}`, `thumbColor` padrão no iOS e `surface` no Android, `ios_backgroundColor={outline}`.
- Estado **salvando** (prop `disabled` enquanto a gravação não termina, PRS-01): mantém o `value` anterior (não otimista, D38); o pai só troca `value` quando o servidor confirma; sem spinner.
- A linha inteira é o controle: tocar no título também alterna. `accessibilityRole="switch"`, `accessibilityState={{ checked: value, disabled }}`.

### BubbleMeta [muda, PRS-03 e MSG-02]

- `status` ganha `read`: ícone `checkmark-done` em `readReceipt`; rótulo "Lida". `sent` continua `checkmark` ("Enviada").
- Prop `isEdited?`: mostra "(editada)" antes da hora, mesmo estilo da hora.
- Na pílula de hora da imagem (`ImageFrame` `timePill`), `read` usa o mesmo `readReceipt`.

### MessageBubble e ImageBubble [muda, MSG-01 a 03]

- `onLongPress?` (abre o menu da mensagem) e `accessibilityActions` com os itens permitidos; balão pressionado com `pressedOverlay` sobre o balão (não na linha inteira).
- `Text` sem `selectable`.
- Variante `isDeleted`: ícone `ban-outline` `iconSize.sm` + "Mensagem apagada" (`body`, `fontStyle: 'italic'`, cor `on*Muted`), meta só com a hora. `ImageBubble` apagada renderiza essa variante.
- Rótulo acessível: "…, editada" quando `isEdited`; "Lida." / "Enviada." no fim.

### MessageActionsSheet [novo, MSG-01]

- Envolve o `ActionSheet` (sem título). Recebe as opções já calculadas por uma função pura (tipo, autor, idade, estado, conta excluída → `copy` | `edit` | `delete` | `deleteForMeOnly`), com testes. Os `Alert` de apagar ficam num helper (`confirmDeleteMessage`), com as duas variantes de screens.md §24.1.

### MessageComposer [muda, MSG-02] e EditingBar [novo]

- Prop `editing?: { originalText: string; onCancel: () => void }`. Com ela: mostra a `EditingBar` acima do campo, esconde o clipe, troca o botão para `checkmark` com rótulo "Salvar edição" e desabilita com texto vazio ou igual a `originalText`.
- `EditingBar`: linha com padding `spacing.sm` × `spacing.ms`, ícone `create-outline` (`primary`, `iconSize.md`), coluna "Editando mensagem" (`labelSmall`, `primary`) + original (`bodySmall`, `onSurfaceVariant`, 1 linha), `IconButton standard` `close` "Cancelar edição" (área 48). Borda esquerda de 3 px `primary` na coluna (indica "citação"). Fundo `surface`.

### ConversationListItem [muda, PRS-02, MSG-01, MSG-03 a 05]

- `preview` aceita: texto normal; `typing` (texto em `primary`, sem "Você:" nem ícone); `deleted` (ícone `ban-outline` + "Mensagem apagada"); `empty` (linha vazia com a altura reservada, BR-MSG-009).
- `onLongPress` + `accessibilityActions` (Arquivar / Desarquivar, Apagar conversa), repassados ao `ListItem` (já aceita os dois).

### ArchivedRow [novo, MSG-04]

- Revisado pela D-MSG-1 (D43). Prop `unreadCount` = conversas arquivadas com não lidas (não mensagens).
- `ListItem` compacto: `leading` círculo de 40 `surfaceVariant` com `archive-outline` `iconSize.md` (`onSurfaceVariant`); título "Arquivadas"; `trailing` = `Badge` (o mesmo das conversas, `badgeLabel`, "99+"; não aparece com 0) + `chevron-forward` `outline`, gap `spacing.sm`; altura mínima 56; `isUnread` quando `unreadCount > 0`. A linha só é montada com ao menos 1 arquivada.
- Rótulo falado (o `Badge` em si é escondido): "Arquivadas, {n} conversas com mensagens não lidas"; singular "Arquivadas, 1 conversa com mensagens não lidas"; acima de 99 "Arquivadas, mais de 99 conversas com mensagens não lidas"; com 0 só "Arquivadas". Dica "Abre as conversas arquivadas.".

### ConversationActionsSheet [novo, MSG-04 e 05]

- `ActionSheet` com título = nome da conversa. Lista principal: "Arquivar", "Apagar conversa". Arquivadas: "Desarquivar", "Apagar conversa". O `Alert` de apagar conversa é o de screens.md §24.6.

## 19. Componentes do STEP-GRP-03 (grupos: ver e conversar, 2026-12-25)

Telas: [screens.md §25](screens.md#25-chat-do-grupo-e-grupos-em-conversas-grp-step-grp-03). Nenhum token novo.

### SystemMessage [novo, fechado]

- **Props:** `text` (já montado por `systemMessageText(event, actor, target, myUid)`, função pura em `src/lib/`), `nameRanges` (trechos em peso 600), `time` (só para o rótulo), `onLongPress`.
- Visual: `caption`, `onSurfaceVariant`, nomes em peso 600, centralizado, `maxWidth: '85%'`, quebra livre, margem vertical `spacing.sm`, padding `spacing.xxs` × `spacing.sm` (área para o `pressedOverlay`, raio `radius.sm`). Sem hora visível.
- `accessibilityRole="text"`, rótulo "{texto}, {hora}", `accessibilityActions` = "Apagar para mim".
- Quebra a sequência de balões (D13): o balão seguinte é `first`/`single` e mostra o `SenderLabel`.

### SenderLabel [novo, fechado]

- `caption` peso 600, `onSurfaceVariant`, 1 linha com "…", recuo esquerdo 40 (28 do avatar + 12), margem `spacing.sm` acima e 2 abaixo.
- O avatar (`Avatar xs`) fica no último balão da sequência; nos outros, espaço de 28. `photo` só para contatos (BR-PRF-006).
- Nome e avatar escondidos do leitor de tela (o nome está no rótulo do balão). Não tocáveis no STEP-GRP-03.

### MessageBubble / ImageBubble [muda]

- `authorName` passa a vir de `memberDisplayName` em grupos (reserva: dados do contato, senão "Membro do grupo", Q-GRP-3 = A) (rótulo "{autor}, {hora}: {texto}" em todos os balões).
- Nova prop opcional no slot esquerdo: `leading` (avatar ou espaço de 28), só em grupos e só para mensagens dos outros.
- Falha sem nova tentativa: motivo "Não foi possível enviar. Você não faz mais parte deste grupo." (mesmo mecanismo do FR-DLV-003).

### ChatHeaderTitle [muda]

- Variante grupo: avatar de iniciais do grupo, nome, subtítulo "{n} membros" (ou "digitando", PRS-02). `onPress` opcional: sem ele, não é tocável e usa `accessibilityRole="header"`; rótulo "{nome}, grupo, {n} membros".

### ConversationListItem [muda]

- Grupo: avatar do grupo, prefixo "{primeiro nome}: " (ou "Você: ") na prévia, prévia de sistema sem prefixo; rótulo começa com "Grupo ". O resto (data, badge, negrito, toque longo) não muda.

### ReadOnlyNotice [muda]

- A variante "Saí ou fui removido do grupo" (`exit-outline`, "Você não faz mais parte deste grupo.", sem ação) passa a ser usada. Mudança com o chat aberto: anunciada (`announcesChanges`).

### HistoryEdge [muda]

- Textos alternativos a "Início da conversa": "Você entrou no grupo" e, para quem saiu com mais de 100 mensagens na janela, "Mensagens anteriores não estão disponíveis." (regra em screens.md §25.2). Mesmo estilo do `HistoryEdge` (`caption`, `onSurfaceVariant` sobre `background`, 5,92 / 10,69), sem indicador de carregamento nem ação.

## 20. Componentes da onda 15 (STEP-GRP-04, STEP-MSG-02, STEP-PRS-02; 2026-12-26)

Nenhum token novo. Cada passo mexe em arquivos diferentes, exceto onde indicado.

### STEP-GRP-04

- **`SelectableListItem` [novo, fechado]:** `ListItem` com `Avatar md` (foto se houver), título = nome, subtítulo = e-mail, `trailing` = caixa (círculo 24, borda 2 `outline`; marcada: `primary` + `checkmark` `onPrimary`). Linha inteira tocável; `accessibilityRole="checkbox"`, `accessibilityState={{ checked }}`, rótulo "{nome}, {e-mail}".
- **`SelectedChips` [novo, fechado]:** faixa horizontal em `surface`, padding `spacing.sm` × `spacing.md`, gap `spacing.sm`; chip 36 de altura, `radius.pill`, `surfaceVariant`, `Avatar xs` + primeiro nome (`bodySmall`, `onSurface`) + `IconButton` `close` com 48 de toque e rótulo "Remover {nome}". Rola até o último chip ao entrar um novo.
- **`MemberRow` [novo]:** `ListItem` mín. 60 com `Avatar sm`, nome, meta "Administrador" (`caption` 600 `primary`) e `chevron-forward` só quando `onPress` existe (contatos). Preparado para o STEP-GRP-05 (o `onPress` passa a abrir a folha de ações).
- **`ChatHeaderTitle` [muda]:** variante grupo recebe `onPress` (abre Dados do grupo).
- **Reuso:** `ActionSheet` (Nova conversa, Mais opções), `SearchField`, `SkeletonList`, `EmptyState`, `ErrorState`, `TextField` com contador, `Avatar xl`, `Button` com `isLoading`, `InlineMessage`, `Snackbar`, `ProfileHeader`, `SettingsGroup`/`SettingsRow`, `Alert`, `ReadOnlyNotice`.

### STEP-MSG-02

- **`EditingBar` [novo, fechado]** e **`MessageComposer` [muda]:** como no §18 deste arquivo e screens.md §24.2/§27. O composer recebe `editing?: { originalText, onCancel, onSave }`; nesse modo esconde o clipe e troca o botão para "Salvar edição".
- **`BubbleMeta` [muda]:** "(editada) " antes da hora quando `editedAt` existe.
- **`MessageActionsSheet` [muda]:** item "Editar" segundo screens.md §27.

### STEP-PRS-02

- **`ChatHeaderTitle` [muda]:** `typingText?` substitui o subtítulo (cor `primary`). Conflito possível com o STEP-GRP-04 no mesmo arquivo: só props novas, sem mudança das existentes.
- **`ConversationListItem` [muda]:** `typingText?` substitui a prévia (cor `primary`, peso normal).
- **Função pura `typingLabel(names, isGroup)`** em `src/lib/` com os textos de screens.md §28.

## 21. Componentes da onda 16 (STEP-GRP-05, STEP-MSG-03, STEP-PRS-03; 2026-12-26)

Nenhum token novo no design. O `readReceipt` já está em `tokens/theme.ts` (2026-12-21) e precisa ser levado para o tema do app no STEP-PRS-03. Specs: screens.md §29 a §31.

### STEP-GRP-05

- **`MemberRow` [muda]:** para administradores, toda linha de outro membro recebe `onPress` (abre a folha do membro) e `accessibilityActions` com os itens da folha; chevron sempre que há `onPress` (regra já existente).
- **`ProfileHeader` [muda]:** prop `onRename?`. Quando existe, nome + `IconButton` `create-outline` (`primary`, 48 de toque) formam um só botão "Renomear grupo, {nome}". Sem a prop, igual a hoje.
- **Folha do membro:** `ActionSheet` existente com título = nome e os itens de screens.md §29.2 (função pura `memberActions(viewerIsAdmin, member)` em `src/lib/`, com teste).
- **Rota "Renomear grupo" [nova]:** `FormScreen` + `Avatar xl` + `TextField` com contador + `InlineMessage` + `Button` (`isLoading`); regra de "Salvar" desabilitado igual ao Editar perfil; `usePreventRemove` para "Descartar alterações?".
- **Rota "Adicionar membros" [nova]:** reusa a tela do passo 1 do Novo grupo (`SelectableListItem`, `SelectedChips`, `SearchField`) com um modo `add` (título, botão "Adicionar", limite k = 20 − ativos, aviso fixo, lista sem membros ativos). Não duplicar a tela.
- **Reuso:** `Alert` (`confirm`/`confirmDestructive`), `Snackbar`, `SettingsRow`, `EmptyState`, `ErrorState`, `SkeletonList`, `ConnectionBanner`, `SystemMessage` e `systemMessageText` (textos de promover, remover, adicionar e renomear já existem).

### STEP-MSG-03

- **`MessageActionsSheet` / confirmação [muda]:** o `Alert` de "Apagar" escolhe a variante (para todos + para mim, ou só para mim) por uma função pura `deleteOptions(message, now, isReadOnly)` em `src/lib/` (60 min, autor, tipo, somente leitura, BR-MSG-007, BR-MSG-013), com teste.
- **`DeletedBubble` [novo, pequeno]** (ou variante `deleted` de `MessageBubble`): `ban-outline` + "Mensagem apagada" itálico `on*Muted`, meta só com a hora. `ImageBubble` com `deletedAt` renderiza esse balão. Em grupo, `SenderLabel` e avatar seguem a mesma regra dos outros balões.
- **`ConversationListItem` [muda]:** prévia `deleted` (`lastMessageType: 'deleted'`): ícone + texto itálico, sem prefixo de autor; a regra da BR-MSG-009 (prévia vazia) tem prioridade.
- **`ImageViewer` [muda]:** fecha e anuncia "A imagem foi apagada." quando a mensagem aberta recebe `deletedAt` (S-MSG-4).

### STEP-PRS-03

- **`DeliveryStatus` / `BubbleMeta` [muda]:** novo estado `read` → `checkmark-done` na cor `readReceipt`; `STATUS_ICON` ganha `read`. O rótulo acessível do balão termina com "Lida.".
- **Função pura `isReadByAll(message, members, reads, privacy)`** em `src/lib/` (1:1 e grupo; BR-PRS-006, BR-PRS-008, S-PRS-5; somente leitura → `false`), com teste.
- **`SettingsSwitchRow` [reuso]:** segunda linha "Confirmações de leitura" no grupo PRIVACIDADE (já desenhada no §23.2).

## 22. Componentes da fase 4 (STEP-DEL-01 a 03; STEP-DSG-11, 2026-12-27)

Nenhum token novo (`avatarDeleted` já existe). Nenhum componente visual novo: só variantes e uma função de decisão. Specs: [screens.md §16](screens.md#16-exclusão-de-conta-del-fase-4-step-dsg-11-em-step-del-01-a-03).

### STEP-DEL-01

- **Ponto único "conta excluída?" [novo, lógica]:** hook `useDeletedUser(uid)` / `useDeletedUsers(uids)` com cache da sessão (pedido do requisito). Toda tela que mostra uma pessoa passa por ele; nenhuma tela lê `deletedUsers` por conta própria.
- **`memberDisplayName` [muda]:** nova primeira regra: uid com marcador → `{ name: 'Usuário excluído', isDeleted: true }` (vence perfil público, cópia, `chatMembers.name` e "Membro do grupo"). Usada por `SenderLabel`, `systemMessageText`, prévia de Conversas, `InAppNotice`, autor do `ImageViewer` e rótulos acessíveis. Teste com cada fonte de nome.
- **`Avatar` [reuso]:** `isDeleted` já existe (components.md §5); passar em todos os tamanhos (`xs` no grupo, `sm` no cabeçalho, `md` na lista, `xl` no perfil).
- **`ChatHeaderTitle` [muda]:** com `isDeleted`: sem `onPress`, sem `subtitle`, `Avatar isDeleted`, rótulo "Usuário excluído". A tela do chat não passa `headerRight` (sem "…"), mas reserva os 48 da direita para o título não pular.
- **`ReadOnlyNotice` [muda]:** a variante "Conta excluída" entra no topo da função que escolhe a variação (§22.1 das telas, linha 0): entrada nova `isDeleted`, que ignora bloqueio, pedidos e e-mail. Sem ação, sem status. Mudança com o chat aberto: `announcesChanges`.
- **Falha de envio [muda]:** novo motivo `accountDeleted` → "Não foi possível enviar. Esta conta foi excluída.", sem "Tentar de novo" (mesmo caminho do motivo "Vocês não são mais contatos.").
- **`MessageActionsSheet` [reuso]:** a função de opções já recebe "conta excluída" (§18): sem `edit`, `deleteForMeOnly`.
- **`ConversationListItem` [muda]:** 1:1 com marcador → nome e avatar do excluído; grupo → prefixo "Usuário excluído: " inteiro (não o primeiro nome).
- **Perfil do contato [muda]:** estado `deleted` (P-DEL-D1): `ProfileHeader` com `Avatar xl isDeleted`, nome "Usuário excluído", sem e-mail; no lugar das ações, uma linha informativa `person-outline` + "Esta conta foi excluída."; nenhum `SettingsRow`.
- **Usuários bloqueados [muda]:** filtra os uids com marcador antes de mostrar e dispara a limpeza; skeleton até a lista e os marcadores chegarem.

### STEP-DEL-02

- **`SettingsRow` [reuso]:** "Excluir conta" destrutiva, grupo próprio sem rótulo, depois de "Sessão".
- **Rotas novas:** `DeleteAccount` (informação), `DeleteAccountConfirm` (senha) na pilha de Home; `DeletionIncomplete` e `DeletionUncertain` como **telas raiz** decididas pelo portão da sessão (o mesmo lugar que hoje escolhe Login / Complete seu cadastro / Home). O Login ganha o aviso `accountDeleted` (param ou estado da sessão).
- **`Button` [reuso]:** `filled` + `isDestructive` + `isLoading` (spinner `onError`, rótulos "Excluindo conta…" e "Concluindo exclusão…").
- **`PasswordField`, `InlineMessage`, `FormScreen`, `AccountEmail` [reuso].**
- **`StateView` [muda]:** prop `tone`: `neutral` (padrão, `primaryContainer`), `error` (`errorContainer`, já usado pelo `ErrorState`) e **`warning`** (`warningContainer` / `onWarningContainer`, novo); slot opcional `status` (spinner `iconSize.md` + `labelSmall` `onSurfaceVariant`, `liveRegion`) no lugar da ação. Uso: Resultado incerto.
- **Função pura `deletionScreen(state)` [nova, lógica]:** decide a tela pelo estado (marcador, login, pendência "incerto" guardada no aparelho, resposta da operação, tempo) → `confirm` | `confirmFailed` | `uncertain` | `incomplete` | `login`. Com testes para cada linha do diagrama do §16.2.

### STEP-DEL-03

- **`Button outline` [reuso]** "Baixar meus dados" com `isLoading` ("Gerando arquivo…"); "Continuar" recebe `disabled` enquanto gera.
- **`Snackbar` [reuso]** para a falha. Menu de compartilhamento do sistema (`expo-sharing`).
