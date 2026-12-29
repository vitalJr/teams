/**
 * Prosa — tokens da área social (fase 5, STEP-SOC-00).
 *
 * Extensão de src/components/theme.ts (design-refresh). NÃO cria cores novas:
 * a área social usa só os papéis de `ColorTokens` (claro e escuro), já conferidos
 * na WCAG 2.2 AA. Destino sugerido: acrescentar estas chaves ao theme.ts no
 * STEP-SOC-01 (ou importar este objeto de src/components/socialTokens.ts).
 * Fonte da verdade visual: docs/design/social/README.md.
 */
import { radius, sizes, spacing } from '../../design-refresh/tokens/theme';

export const social = {
  /** Retrato do perfil social: quadrado com cantos arredondados (D-SOC-2). */
  portrait: { size: sizes.avatar.xl, radius: radius.lg },
  /** Cartão de seção do perfil e cartão de postagem. */
  card: {
    radius: radius.lg,
    marginHorizontal: spacing.md,
    gap: spacing.ms,
    paddingHorizontal: spacing.md,
    /** Ícone do cabeçalho do cartão (círculo `primaryContainer`). */
    headerIcon: sizes.avatar.sm,
    headerMinHeight: 56,
  },
  /** Foto da postagem: largura do cartão, proporção original, nunca recortada. */
  postPhoto: { maxHeight: 320, radius: radius.md },
  /** Grade de Fotos: 2 colunas 4:3 na tela; 3 colunas no cartão do perfil. */
  album: { columns: 2, previewColumns: 3, aspectRatio: 4 / 3, gap: spacing.sm, radius: radius.md },
  /** Quantos itens cada cartão do perfil mostra antes de "Ver todos". */
  preview: { scraps: 2, testimonials: 1, photos: 6, visitors: 3 },
  /** Avatar por contexto. */
  avatar: { item: sizes.avatar.md, comment: sizes.avatar.sm, headerButton: sizes.avatar.sm },
  /** Linha da citação do depoimento (borda esquerda `primary`). */
  quoteBorderWidth: 3,
  /** Contador de caracteres aparece a partir desta fração do limite (perfil rico: sempre). */
  counterFrom: 0.9,
  /**
   * Navegação principal (revisão de 2026-12-29, STEP-SOC-11; FR-SOC-018, BR-SOC-017).
   * Ícone de conversas no cabeçalho de Novidades; badge = mesmo `Badge` da tab bar.
   */
  nav: {
    /** Área de toque do ícone de conversas (e dos outros botões do cabeçalho). */
    headerButtonTouch: sizes.touchTarget,
    /** Número máximo mostrado no badge antes de "99+". */
    badgeMax: 99,
    /** Ponto do avatar "Meu perfil" (depoimentos pendentes): diâmetro e borda `surface`. */
    avatarDot: { size: 10, borderWidth: 2 },
    /** Posição da aba Novidades (índice 0 = primeira). */
    feedTabIndex: { interim: 1, final: 0 },
  },
  /** Item novo com a tela de destino aberta (BR-SOC-013, Q-SOC-7 = A). */
  live: {
    /** Prazo máximo para o item aparecer (regra), em ms. */
    maxDelayMs: 5000,
    /** Pílula "{n} novos …": distância do topo / acima do composer. */
    pillOffset: spacing.ms,
  },
} as const;

/** Limites de texto (S-SOC-6) e intervalos (S-SOC-7), só para a UI; quem garante são as regras. */
export const socialLimits = {
  aboutMe: 500,
  mood: 60,
  interests: 200,
  scrap: 500,
  testimonial: 1000,
  post: 1000,
  comment: 500,
  photosPerPerson: 50,
} as const;
