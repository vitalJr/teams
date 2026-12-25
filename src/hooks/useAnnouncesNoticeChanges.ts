import { useState } from 'react';

/**
 * O aviso de somente leitura do grupo só é anunciado quando muda com o chat
 * aberto: ao abrir um grupo de que já saí, a primeira resolução fica calada
 * (screens.md §25.4, como §22.2). `status`: `undefined` enquanto não se sabe.
 */
export function useAnnouncesNoticeChanges(status: string | undefined): boolean {
  const [firstStatus, setFirstStatus] = useState<string | undefined>();
  if (status !== undefined && firstStatus === undefined) {
    setFirstStatus(status);
  }
  return firstStatus === 'active';
}
