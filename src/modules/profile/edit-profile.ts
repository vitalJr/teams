/**
 * Há alteração quando o nome digitado, sem os espaços das pontas, é diferente
 * do atual, com maiúsculas e minúsculas (BR-PRF-007). O atual também é
 * comparado sem os espaços (conta antiga com " Ana " ainda não corrigida).
 * Campo vazio conta como alteração: o toque em "Salvar" mostra o erro de vazio.
 */
export function hasNameChange(typedName: string, currentName: string): boolean {
  return typedName.trim() !== currentName.trim();
}
