// Formatação de datas e horas no fuso do aparelho (FR-UNR-003, S-UNR-1).

const pad = (value: number) => String(value).padStart(2, '0');

/** Hora da mensagem: "14:05". */
export function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Data completa: "05/11/2026". */
export function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  return `${pad(date.getDate())}/${pad(
    date.getMonth() + 1,
  )}/${date.getFullYear()}`;
}

/** `true` quando os dois instantes caem no mesmo dia do calendário local. */
export function isSameDay(a: number, b: number): boolean {
  const dateA = new Date(a);
  const dateB = new Date(b);
  return (
    dateA.getFullYear() === dateB.getFullYear() &&
    dateA.getMonth() === dateB.getMonth() &&
    dateA.getDate() === dateB.getDate()
  );
}

/** Rótulo do separador de data do chat: "Hoje", "Ontem" ou "dd/MM/aaaa". */
export function formatDayLabel(timestamp: number, now: number): string {
  if (isSameDay(timestamp, now)) {
    return 'Hoje';
  }
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (isSameDay(timestamp, yesterday.getTime())) {
    return 'Ontem';
  }
  return formatDate(timestamp);
}
