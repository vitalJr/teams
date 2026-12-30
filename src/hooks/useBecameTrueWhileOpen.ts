import { useState } from 'react';

/**
 * `true` quando `value` passou a valer `true` com a tela aberta: o primeiro
 * valor conhecido era `false`. Abrir a tela já nesse estado não conta.
 * `undefined` enquanto não se sabe (ex.: a lista de contatos carregando).
 */
export function useBecameTrueWhileOpen(value: boolean | undefined): boolean {
  const [firstKnownValue, setFirstKnownValue] = useState<boolean | undefined>();
  if (value !== undefined && firstKnownValue === undefined) {
    setFirstKnownValue(value);
  }
  return firstKnownValue === false && value === true;
}
