// Listeners cancelados pelas regras (`permission_denied`). Com a conta excluída
// em outro aparelho, todos caem juntos (V10): quem ouve confere o marcador
// (reforço da BR-DEL-012). Fica em lib/ para os hooks não dependerem do serviço.

type DenialHandler = () => void;

const handlers = new Set<DenialHandler>();

/** Um listener foi cancelado com `permission_denied`. */
export function reportListenerDenied(): void {
  handlers.forEach(handler => handler());
}

/** Ouve os cancelamentos; devolve a função que para de ouvir. */
export function onListenerDenied(handler: DenialHandler): () => void {
  handlers.add(handler);
  return () => {
    handlers.delete(handler);
  };
}
