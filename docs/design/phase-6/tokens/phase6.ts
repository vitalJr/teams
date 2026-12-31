/**
 * Prosa — tokens da fase 6 (silenciar, fixar e menções).
 *
 * Extensão de src/components/theme.ts. Fonte da verdade visual:
 * docs/design/phase-6/README.md.
 *
 * Cores: só DOIS papéis novos em `ColorTokens` (contador neutro da conversa
 * silenciada). Tudo o mais usa papéis existentes. Contrastes (WCAG 2.2 AA)
 * no §7 do README.
 */
import { iconSize, sizes, spacing } from '../../design-refresh/tokens/theme';

/* ------------------------------------------------------------------ */
/* Cores novas: acrescentar a ColorTokens, lightColors e darkColors     */
/* ------------------------------------------------------------------ */

/**
 * ColorTokens:
 *   /** Contador da conversa silenciada (BR-MUT-004): cinza, não chama atenção. *\/
 *   badgeMuted: string;
 *   onBadgeMuted: string;
 *
 * lightColors:  badgeMuted: neutral[600] (#5E5E6B), onBadgeMuted: neutral[0]   (#FFFFFF)  → 6,38:1
 * darkColors:   badgeMuted: neutral[300] (#C3C3CF), onBadgeMuted: neutral[900] (#1B1B22)  → 9,81:1
 */
export const phase6Colors = {
  light: { badgeMuted: '#5E5E6B', onBadgeMuted: '#FFFFFF' },
  dark: { badgeMuted: '#C3C3CF', onBadgeMuted: '#1B1B22' },
} as const;

/* ------------------------------------------------------------------ */
/* Tamanhos e mapeamentos (sem cor nova)                                */
/* ------------------------------------------------------------------ */

export const phase6 = {
  /** Marcas de estado na 2ª linha da conversa (silenciada, fixada). Cor: `onSurfaceVariant`. */
  rowStatusIcon: {
    size: iconSize.sm,
    gap: spacing.xs,
    muted: 'notifications-off',
    pinned: 'pin',
  },
  /** Marca "@" ao lado do contador (BR-MEN-007). Fundo `primary`, "@" em `onPrimary`. */
  mentionMark: { size: sizes.badgeMinSize },
  /** Marca de silenciada no título do chat, depois do nome. Cor: `onSurfaceVariant`. */
  chatHeaderMutedIcon: { size: iconSize.sm, gap: spacing.xs },
  /** Lista de sugestões ao digitar "@" (STEP-MEN-01). */
  mentionSuggestions: {
    rowMinHeight: 56,
    avatar: 'sm', // 32
    /** 4 linhas e meia visíveis: mostra que a lista rola. */
    maxHeight: 56 * 4.5,
    paddingHorizontal: spacing.md,
    gap: spacing.ms,
  },
  /** Menção no texto (campo e balão). Peso; cor por papel abaixo. */
  mentionText: { fontWeight: '600' },
  /**
   * Papéis usados (todos existentes):
   * - campo e balão recebido, menção a outra pessoa: `primary`
   * - balão enviado (meu): `onBubbleMine` (só o peso muda)
   * - balão recebido, menção a você: fundo `primaryContainer`, texto `onPrimaryContainer`
   */
  /** Selo "@" no avatar da faixa de menção (InAppNotice). Fundo `primary`, ícone `onPrimary`, borda 2 `surfaceRaised`. */
  noticeMentionSeal: { size: 16, icon: 12, border: 2 },
} as const;
