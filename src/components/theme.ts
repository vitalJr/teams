/**
 * Prosa — design tokens.
 *
 * Fonte da verdade visual: docs/design/design-refresh/ (README.md e tokens/theme.ts).
 * Contrastes conferidos (WCAG 2.2 AA) na seção "Paleta" do README do design.
 *
 * Regras:
 * - Componentes usam SOMENTE os papéis semânticos de `ColorTokens`, obtidos com
 *   `useTheme()` / `useThemedStyles()` (src/hooks/useTheme.ts). Nunca `palette.*` direto:
 *   `palette` existe para gerar os temas.
 * - Os temas claro e escuro têm exatamente as mesmas chaves.
 */

/* ------------------------------------------------------------------ */
/* Escalas tonais (referência; não usar direto nos componentes)        */
/* ------------------------------------------------------------------ */

export const palette = {
  iris: {
    50: '#F1F1FB',
    100: '#E3E3F6',
    200: '#C8C9EE',
    300: '#A6A8E2',
    400: '#8083D0',
    500: '#6468C0',
    600: '#5458AF', // cor da marca
    700: '#454892',
    800: '#383A75',
    900: '#2B2C58',
    950: '#1B1C38',
  },
  neutral: {
    0: '#FFFFFF',
    50: '#F6F6F9',
    100: '#EDEDF2',
    200: '#DCDCE4',
    300: '#C3C3CF',
    400: '#9A9AA8',
    450: '#8C8C9A',
    500: '#767684',
    600: '#5E5E6B',
    700: '#464651',
    800: '#2E2E37',
    850: '#24242C',
    900: '#1B1B22',
    950: '#121217',
  },
  red: {
    50: '#FCE8E6',
    200: '#F2B8B5',
    100: '#F9DEDC',
    600: '#C5221F',
    800: '#8C1D18',
    900: '#601410',
    950: '#5C1A16',
  },
  green: {
    50: '#E6F4EA',
    100: '#C4EED0',
    300: '#81C995',
    700: '#137333',
    900: '#0D5223',
    950: '#0F3D1E',
  },
  /** Só para o ✓✓ lida (`readReceipt`). */
  cyan: {
    200: '#9BE7FF',
  },
  amber: {
    50: '#FEF3D6',
    300: '#FDD663',
    700: '#8A5300',
    900: '#5C3A00',
    950: '#4A3300',
  },
} as const;

/* ------------------------------------------------------------------ */
/* Cores semânticas                                                     */
/* ------------------------------------------------------------------ */

export type ColorTokens = {
  /** Fundo das telas. */
  background: string;
  /** Cartões, listas, campos, barras (header, tab bar, composer). */
  surface: string;
  /** Cartão flutuante sobre as barras (aviso dentro do app, D35). No escuro, mais claro que `surface`. */
  surfaceRaised: string;
  /** Superfícies secundárias: balão recebido, chips, skeleton, campo de busca. */
  surfaceVariant: string;
  /** Texto e ícones principais. */
  onSurface: string;
  /** Texto secundário (subtítulos, prévias, horários, placeholder, ícones inativos). */
  onSurfaceVariant: string;
  /** Borda de componentes interativos (campos, botão outline). >= 3:1. */
  outline: string;
  /** Divisores e bordas decorativas. NÃO usar como único limite de componente. */
  outlineVariant: string;

  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;

  error: string;
  onError: string;
  errorContainer: string;
  onErrorContainer: string;
  success: string;
  successContainer: string;
  onSuccessContainer: string;
  warning: string;
  warningContainer: string;
  onWarningContainer: string;

  /** Snackbar. */
  inverseSurface: string;
  inverseOnSurface: string;
  inversePrimary: string;

  /** Chat. */
  bubbleMine: string;
  onBubbleMine: string;
  onBubbleMineMuted: string;
  bubbleTheirs: string;
  onBubbleTheirs: string;
  onBubbleTheirsMuted: string;
  /** Só o ✓✓ lida (D57). */
  readReceipt: string;

  /** Contador (abas e conversas não lidas). */
  badge: string;
  onBadge: string;
  /** Contador da conversa silenciada (BR-MUT-004, design fase 6 D6-1): cinza, não chama atenção. */
  badgeMuted: string;
  onBadgeMuted: string;

  /** Véu de modal/sheet. */
  scrim: string;
  /** Estado pressionado (sobreposição). */
  pressedOverlay: string;
};

const { iris, neutral, red, green, amber, cyan } = palette;

export const lightColors: ColorTokens = {
  background: neutral[50],
  surface: neutral[0],
  surfaceRaised: neutral[0],
  surfaceVariant: neutral[100],
  onSurface: neutral[900],
  onSurfaceVariant: neutral[600],
  outline: neutral[500],
  outlineVariant: neutral[200],

  primary: iris[600],
  onPrimary: neutral[0],
  primaryContainer: iris[100],
  onPrimaryContainer: iris[900],

  error: red[600],
  onError: neutral[0],
  errorContainer: red[50],
  onErrorContainer: red[800],
  success: green[700],
  successContainer: green[50],
  onSuccessContainer: green[900],
  warning: amber[700],
  warningContainer: amber[50],
  onWarningContainer: amber[900],

  inverseSurface: neutral[800],
  inverseOnSurface: neutral[50],
  inversePrimary: iris[300],

  bubbleMine: iris[600],
  onBubbleMine: neutral[0],
  onBubbleMineMuted: iris[100],
  bubbleTheirs: neutral[100],
  onBubbleTheirs: neutral[900],
  onBubbleTheirsMuted: neutral[600],
  readReceipt: cyan[200],

  badge: red[600],
  onBadge: neutral[0],
  badgeMuted: neutral[600],
  onBadgeMuted: neutral[0],

  scrim: 'rgba(18, 18, 23, 0.5)',
  pressedOverlay: 'rgba(27, 27, 34, 0.08)',
};

export const darkColors: ColorTokens = {
  background: neutral[950],
  surface: neutral[900],
  surfaceRaised: neutral[800],
  surfaceVariant: neutral[800],
  onSurface: neutral[100],
  onSurfaceVariant: neutral[300],
  outline: neutral[450],
  outlineVariant: neutral[700],

  primary: iris[300],
  onPrimary: iris[950],
  primaryContainer: iris[800],
  onPrimaryContainer: iris[100],

  error: red[200],
  onError: red[900],
  errorContainer: red[950],
  onErrorContainer: red[100],
  success: green[300],
  successContainer: green[950],
  onSuccessContainer: green[100],
  warning: amber[300],
  warningContainer: amber[950],
  onWarningContainer: amber[50],

  inverseSurface: neutral[100],
  inverseOnSurface: neutral[900],
  inversePrimary: iris[600],

  bubbleMine: iris[700],
  onBubbleMine: neutral[0],
  onBubbleMineMuted: iris[100],
  bubbleTheirs: neutral[800],
  onBubbleTheirs: neutral[100],
  onBubbleTheirsMuted: neutral[300],
  readReceipt: cyan[200],

  badge: red[200],
  onBadge: red[900],
  badgeMuted: neutral[300],
  onBadgeMuted: neutral[900],

  scrim: 'rgba(0, 0, 0, 0.6)',
  pressedOverlay: 'rgba(237, 237, 242, 0.12)',
};

/**
 * Cores do avatar de iniciais (BR-DSG-002). Iniciais sempre em branco
 * (`avatarText`), contraste >= 5,1:1 em todas. Mesmas cores nos dois temas.
 * Índice = hash estável do uid % avatarColors.length.
 */
export const avatarColors = [
  '#5458AF', // iris
  '#1F5FBF', // azul
  '#00695C', // verde-azulado
  '#2E7D32', // verde
  '#AD1457', // rosa
  '#A8430F', // laranja queimado
  '#7B1FA2', // roxo
  '#455A64', // ardósia
] as const;
export const avatarText = '#FFFFFF';
/** Avatar de "Usuário excluído" (ícone de pessoa em branco, 6,38:1). Mesmo valor nos dois temas. */
export const avatarDeleted = '#5E5E6B';

/** Fundo do visualizador de imagem em tela cheia e da prévia de envio (os dois temas). */
export const media = {
  background: '#000000',
  onBackground: '#FFFFFF',
  /** Sobreposição atrás de controles sobre a foto (legenda, botões). */
  controlScrim: 'rgba(0, 0, 0, 0.55)',
  /** Fundo de um botão sobre a foto ("Ver postagem", design social SOC-07). */
  controlSurface: 'rgba(255, 255, 255, 0.16)',
} as const;

/* ------------------------------------------------------------------ */
/* Tipografia — fonte do sistema (SF Pro / Roboto)                      */
/* ------------------------------------------------------------------ */

export const typography = {
  /** Título de boas-vindas (auth). */
  display: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  /** Título grande de tela (abas). */
  headline: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
  /** Títulos de header, nomes em listas, títulos de estado vazio. */
  title: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  /** Texto de mensagens, campos, parágrafos. */
  body: { fontSize: 16, lineHeight: 22, fontWeight: '400' },
  /** Subtítulos, prévias, textos de apoio, helper/erro de campo. */
  bodySmall: { fontSize: 14, lineHeight: 20, fontWeight: '400' },
  /** Botões. */
  label: { fontSize: 16, lineHeight: 20, fontWeight: '600' },
  /** Botões pequenos, rótulos de campo, abas, segmented. */
  labelSmall: { fontSize: 14, lineHeight: 18, fontWeight: '600' },
  /** Horários, separador de data, badges, rótulos da tab bar. */
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
} as const;

/** Limite de ampliação para textos em espaços fixos (tab bar, badge). */
export const maxFontScale = { fixed: 1.5, default: 2, header: 1.15 } as const;

/* ------------------------------------------------------------------ */
/* Espaçamento (grade de 4)                                             */
/* ------------------------------------------------------------------ */

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  ms: 12,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

/* ------------------------------------------------------------------ */
/* Raio                                                                 */
/* ------------------------------------------------------------------ */

export const radius = {
  /** Canto "colado" de balões agrupados. */
  xs: 4,
  sm: 8,
  /** Campos de texto, banners. */
  md: 12,
  /** Cartões, sheets, snackbar. */
  lg: 16,
  /** Balões de mensagem. */
  xl: 20,
  /** Botões, chips, badge, avatar, campo do composer. */
  pill: 999,
} as const;

/* ------------------------------------------------------------------ */
/* Elevação — no tema escuro a sombra some e a superfície clareia        */
/* ------------------------------------------------------------------ */

export const elevation = {
  level0: { shadowOpacity: 0, elevation: 0 },
  /** Cartão de auth, barra do composer quando a lista rola por baixo. */
  level1: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 1,
  },
  /** Botão "ir para o fim", snackbar. */
  level2: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 6,
    elevation: 3,
  },
} as const;

/* ------------------------------------------------------------------ */
/* Tamanhos                                                             */
/* ------------------------------------------------------------------ */

export const iconSize = { sm: 16, md: 20, lg: 24, xl: 32, hero: 56 } as const;

export const sizes = {
  /** Área mínima de toque (48 dp cobre os 44 pt do iOS). */
  touchTarget: 48,
  buttonHeight: 48,
  buttonHeightSmall: 36,
  inputHeight: 48,
  listItemMinHeight: 72,
  avatar: { xs: 28, sm: 32, md: 48, lg: 72, xl: 96 },
  /** Lado maior da imagem no balão do chat. */
  chatImageMax: 240,
  badgeMinSize: 20,
  /** Largura máxima de conteúdo de formulário (telas grandes/landscape). */
  formMaxWidth: 480,
  /** Largura máxima do balão, em % da largura da lista. */
  bubbleMaxWidth: '80%',
} as const;

/* ------------------------------------------------------------------ */
/* Movimento — respeitar "Reduzir movimento" (AccessibilityInfo)         */
/* ------------------------------------------------------------------ */

export const motion = {
  duration: { fast: 120, normal: 200, slow: 300 },
  /** cubic-bezier(0.2, 0, 0, 1) — Material 3 "standard". */
  easing: { standard: [0.2, 0, 0, 1] },
  /** Snackbar visível por padrão. */
  snackbarMs: 4000,
  /** Aviso dentro do app visível (S-PSH-2); dobra com leitor de tela ativo (D35). */
  inAppNoticeMs: 4000,
  /** Atraso antes de mostrar skeleton (evita "piscar" em respostas rápidas). */
  skeletonDelayMs: 150,
} as const;

/* ------------------------------------------------------------------ */
/* Opacidades de estado                                                 */
/* ------------------------------------------------------------------ */

export const stateOpacity = {
  /** Conteúdo desabilitado (isento de contraste pela WCAG, mas legível). */
  disabled: 0.38,
  /** Área tocável sem fundo próprio, pressionada (ex.: título do chat). */
  pressed: 0.6,
} as const;
