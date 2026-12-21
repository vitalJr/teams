// Presença do contato no cabeçalho do chat 1:1 (FR-PRS-001, BR-PRS-005, BR-PRS-009).
import { calendarDaysAgo, formatDate, formatTime, weekday } from './dates';

/** Presença já lida e validada. `lastSeenAt` é o horário do servidor. */
export type PresenceState = {
  isOnline: boolean;
  lastSeenAt: number | null;
};

/** Preferências de privacidade; nó ausente = tudo ligado (S-PRS-1). */
export type PrivacySettings = {
  showPresence: boolean;
  showReadReceipts: boolean;
  /** `null` enquanto o usuário nunca gravou as preferências. */
  updatedAt: number | null;
};

export const DEFAULT_PRIVACY_SETTINGS: PrivacySettings = {
  showPresence: true,
  showReadReceipts: true,
  updatedAt: null,
};

/**
 * "visto por último hoje às 14:05", "ontem às 14:05", "terça às 14:05" ou
 * "em 05/11/2026 às 14:05": faixas da BR-UNR-004, hora sempre em 24 h (BR-PRS-009).
 */
export function formatLastSeen(lastSeenAt: number, now: number): string {
  const time = formatTime(lastSeenAt);
  const days = calendarDaysAgo(lastSeenAt, now);
  if (days === 0) {
    return `visto por último hoje às ${time}`;
  }
  if (days === 1) {
    return `visto por último ontem às ${time}`;
  }
  const day = weekday(lastSeenAt);
  if (days <= 6 && day !== undefined) {
    return `visto por último ${day} às ${time}`;
  }
  return `visto por último em ${formatDate(lastSeenAt)} às ${time}`;
}

/**
 * A presença do contato só é lida quando a conversa está aberta (contato, sem
 * bloqueio) e os dois mostram a presença (regra recíproca, BR-PRS-005).
 * `null` = preferência ainda carregando ou com erro: não lê.
 */
export function canWatchPresence({
  isChatOpen,
  mySettings,
  theirSettings,
}: {
  isChatOpen: boolean;
  mySettings: PrivacySettings | null;
  theirSettings: PrivacySettings | null;
}): boolean {
  return (
    isChatOpen &&
    mySettings !== null &&
    theirSettings !== null &&
    mySettings.showPresence &&
    theirSettings.showPresence
  );
}

/**
 * Subtítulo do cabeçalho: "online", "visto por último …" ou nada (`null`).
 * Sem a minha conexão o "online" do outro não é confiável (D37).
 */
export function presenceSubtitle({
  presence,
  isOffline,
  now,
}: {
  presence: PresenceState | null;
  isOffline: boolean;
  now: number;
}): string | null {
  if (isOffline || presence === null) {
    return null;
  }
  if (presence.isOnline) {
    return 'online';
  }
  return presence.lastSeenAt === null
    ? null
    : formatLastSeen(presence.lastSeenAt, now);
}
