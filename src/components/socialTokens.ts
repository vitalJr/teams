// Tokens da área social (docs/design/social/tokens/social.ts, STEP-SOC-01).
// Só tamanhos; as cores são as de `ColorTokens` (nenhuma cor nova).
import { radius, sizes, spacing } from './theme';

export const social = {
  /** Retrato do perfil social: quadrado com cantos arredondados (D-SOC-2). */
  portrait: { size: sizes.avatar.xl, radius: radius.lg },
  /** Cartão de seção do perfil. */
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
  /** Grade de Fotos: 2 colunas 4:3 na tela; 3 colunas e 6 fotos no cartão do perfil. */
  album: {
    columns: 2,
    previewColumns: 3,
    previewCount: 6,
    aspectRatio: 4 / 3,
    gap: spacing.sm,
    radius: radius.md,
  },
  /** Ponto do avatar "Meu perfil" (depoimentos pendentes): diâmetro e borda `surface`. */
  avatarDot: { size: 10, borderWidth: 2 },
  /** Linha da citação do depoimento (borda esquerda `primary`). */
  quoteBorderWidth: 3,
  /** Contador de caracteres aparece a partir desta fração do limite (perfil rico: sempre). */
  counterFrom: 0.9,
  /** Item novo com a tela aberta: pílula "{n} novos …" a esta distância do composer. */
  live: { pillOffset: spacing.ms },
} as const;
