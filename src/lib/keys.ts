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
