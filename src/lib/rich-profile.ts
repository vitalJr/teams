// Perfil rico (STEP-SOC-01, FR-SOC-001, BR-SOC-002, write-sets W32): regras
// puras dos campos "Humor", "Sobre mim" e "Interesses".

/** Campos do perfil rico; ausente = vazio (nunca gravado como texto vazio). */
export type RichProfile = {
  mood?: string;
  aboutMe?: string;
  interests?: string;
};

export type RichProfileField = keyof RichProfile;

/** O que está nos campos da tela (sempre texto, vazio quando não preenchido). */
export type RichProfileDraft = Record<RichProfileField, string>;

/** Limites da BR-SOC-002, contados em UTF-16 como na L-DLV-4 (= `maxLength`). */
export const RICH_PROFILE_LIMITS: Record<RichProfileField, number> = {
  mood: 60,
  aboutMe: 500,
  interests: 200,
};

/** Ordem dos campos na tela Editar perfil (design social, SOC-01). */
export const RICH_PROFILE_FIELDS: readonly RichProfileField[] = [
  'mood',
  'aboutMe',
  'interests',
];

export const RICH_PROFILE_LABELS: Record<RichProfileField, string> = {
  mood: 'Humor',
  aboutMe: 'Sobre mim',
  interests: 'Interesses',
};

export const RICH_PROFILE_PLACEHOLDERS: Record<RichProfileField, string> = {
  mood: 'Como você está hoje?',
  aboutMe: 'Conte um pouco sobre você',
  interests: 'Do que você gosta?',
};

/** Prazo da gravação do perfil rico (§9 dos requisitos sociais: 15 s). */
export const RICH_PROFILE_SAVE_TIMEOUT_MS = 15000;

/** Falha do W32 sozinho (design social §4: "Não foi possível salvar."). */
export const RICH_PROFILE_FAILED_MESSAGE =
  'Não foi possível salvar. Tente de novo.';

/** Falha do W32 junto com outra mensagem de nome ou foto. */
export const RICH_PROFILE_ALSO_FAILED_MESSAGE =
  'Não foi possível salvar Humor, Sobre mim e Interesses. Tente de novo.';

/** Campos da tela a partir do perfil salvo (ausente = vazio). */
export function toRichProfileDraft(
  profile: RichProfile | null,
): RichProfileDraft {
  return {
    mood: profile?.mood ?? '',
    aboutMe: profile?.aboutMe ?? '',
    interests: profile?.interests ?? '',
  };
}

/**
 * O que o W32 grava: os campos sem os espaços das pontas; vazio depois disso
 * fica de fora (BR-SOC-002, "campo vazio = campo ausente").
 */
export function richProfileFields(draft: RichProfileDraft): RichProfile {
  const fields: RichProfile = {};
  RICH_PROFILE_FIELDS.forEach(field => {
    const trimmed = draft[field].trim();
    if (trimmed !== '') {
      fields[field] = trimmed;
    }
  });
  return fields;
}

/** Há alteração quando algum campo, sem os espaços das pontas, difere do salvo. */
export function hasRichProfileChange(
  typed: RichProfileDraft,
  saved: RichProfileDraft,
): boolean {
  return RICH_PROFILE_FIELDS.some(
    field => typed[field].trim() !== saved[field].trim(),
  );
}

/** Perfil sem nenhum campo preenchido (o cartão "Sobre" não aparece). */
export function isRichProfileEmpty(profile: RichProfile | null): boolean {
  return (
    profile === null ||
    RICH_PROFILE_FIELDS.every(field => (profile[field] ?? '') === '')
  );
}

/**
 * Mensagem do resultado de "Salvar" com o perfil rico: a de nome e foto
 * (`otherMessage`), mais a do W32 quando ele falhou.
 */
export function withRichProfileOutcome(
  otherMessage: string | null,
  isRichProfileFailed: boolean,
): string | null {
  if (!isRichProfileFailed) {
    return otherMessage;
  }
  return otherMessage === null
    ? RICH_PROFILE_FAILED_MESSAGE
    : `${otherMessage} ${RICH_PROFILE_ALSO_FAILED_MESSAGE}`;
}

/** O cartão "Sobre" mostra "Sobre mim" e "Interesses"; os dois vazios o escondem. */
export function hasAboutCard(profile: RichProfile | null): boolean {
  return (profile?.aboutMe ?? '') !== '' || (profile?.interests ?? '') !== '';
}
