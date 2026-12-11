/** Maior número exibido num contador; acima dele, "99+" (BR-UNR-002). */
export const BADGE_MAX = 99;

/** Texto do contador, ou `null` quando não há o que mostrar (0 ou negativo). */
export function badgeLabel(count: number): string | null {
  if (count <= 0) {
    return null;
  }
  return count > BADGE_MAX ? `${BADGE_MAX}+` : String(count);
}

/** Texto mostrado no lugar de mensagens de um tipo que esta versão não exibe. */
export const UNSUPPORTED_MESSAGE_TEXT = 'Mensagem não suportada nesta versão.';

/** Texto do balão: o da mensagem, se for de texto; senão, um aviso neutro. */
export function messageBodyText(message: {
  type: string;
  text: string;
}): string {
  return message.type === 'text' ? message.text : UNSUPPORTED_MESSAGE_TEXT;
}

/** Nome mostrado quando não se sabe o nome do outro participante. */
export const UNKNOWN_CONTACT_NAME = 'Contato';
