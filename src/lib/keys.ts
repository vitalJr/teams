// Chaves do Realtime Database. A mesma lógica está em database.rules.json:
// se mudar uma, mude a outra.

/**
 * Chave do índice `/userEmails`. O RTDB não aceita "." em chaves; trocamos por ",".
 * Nas regras: auth.token.email.toLowerCase().replace('.', ',')
 */
export const emailKey = (email: string): string =>
  email.trim().toLowerCase().replace(/\./g, ',');

/** Id de conversa entre dois usuários: os dois uids em ordem, separados por "_". */
export const chatIdFor = (uidA: string, uidB: string): string =>
  uidA < uidB ? `${uidA}_${uidB}` : `${uidB}_${uidA}`;

/**
 * Conversa 1:1 tem `_` no id (`chatIdFor`); ids de grupo nunca têm `_`.
 * Nas regras: macro «DIRECT» (docs/data-model/rules-design.md).
 */
export const isDirectChatId = (id: string): boolean => id.includes('_');

/** Conversa de grupo: id sem `_` (o tipo vem do `chatId`, group-chats §8). */
export const isGroupChatId = (id: string): boolean =>
  id !== '' && !isDirectChatId(id);

/**
 * O outro uid de uma conversa 1:1. Retorna `undefined` quando o id não é 1:1
 * (sem `_`), está malformado (partes vazias ou mais de um `_`), não está na
 * ordem de `chatIdFor` (incluindo os dois uids iguais) ou não contém `uid`.
 * Nas regras: macros «IN_DIRECT», «PEER» e «CANONICAL», com o guarda
 * `!«PEER».contains('_')` (docs/data-model/rules-design.md).
 */
export const peerUid = (chatId: string, uid: string): string | undefined => {
  const parts = chatId.split('_');
  if (parts.length !== 2) {
    return undefined;
  }
  const [first, second] = parts;
  // Mesma ordem estrita de chatIdFor: também rejeita "alice_alice".
  if (!first || !second || first >= second) {
    return undefined;
  }
  if (first === uid) {
    return second;
  }
  if (second === uid) {
    return first;
  }
  return undefined;
};

/**
 * Id de grupo a partir de um `push().key` (20 caracteres de `[-0-9A-Za-z_]`):
 * `_` vira `-`, porque ids com `_` são de conversas 1:1. Nas regras: G2,
 * `$chatId.matches(/^[-A-Za-z0-9]{20}$/)` (rules-design §16.1).
 */
export const toGroupId = (pushKey: string): string =>
  pushKey.replace(/_/g, '-');
