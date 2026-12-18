import { serverTimestamp } from 'firebase/database';
import { emailKey } from '../../lib/keys';

// Mapas de `update()` da conta e do perfil (write-sets "Conta e perfil").
// `name` já passou por `NameSchema`; `email` é exatamente o do Auth.

/**
 * Campos do perfil público com o nome. Sempre por campo, nunca o nó inteiro:
 * a `photo` (STEP-PRF-02) é preservada. A regra exige `updatedAt` do servidor.
 */
function publicProfileName(uid: string, name: string) {
  return {
    [`publicProfiles/${uid}/name`]: name,
    [`publicProfiles/${uid}/updatedAt`]: serverTimestamp(),
  };
}

/** W1: cadastro e "Complete seu cadastro" (perfil, índice e perfil público). */
export function signUpProfileWrite(uid: string, name: string, email: string) {
  return {
    [`users/${uid}`]: { name, email, createdAt: serverTimestamp() },
    [`userEmails/${emailKey(email)}`]: uid,
    ...publicProfileName(uid, name),
  };
}

/**
 * W2 (editar nome) e W1b (criação tardia do perfil público). O índice de
 * e-mail vai sempre: conta antiga sem índice teria a gravação negada.
 */
export function nameChangeWrite(uid: string, name: string, email: string) {
  return {
    [`users/${uid}/name`]: name,
    ...publicProfileName(uid, name),
    [`userEmails/${emailKey(email)}`]: uid,
  };
}

/**
 * W2f: definir (`photo` = data URL validada) ou remover (`null`) a foto. Só o
 * campo e `updatedAt`, que a regra exige também na remoção. Precisa que o
 * perfil público já exista.
 */
export function photoChangeWrite(uid: string, photo: string | null) {
  return {
    [`publicProfiles/${uid}/photo`]: photo,
    [`publicProfiles/${uid}/updatedAt`]: serverTimestamp(),
  };
}

/**
 * W2f-c: foto junto com a criação do perfil público, quando ele não está
 * confirmado. `storedName` é exatamente `users/{uid}/name`, relido logo antes;
 * `users` e o índice de e-mail não entram, para não desfazer uma troca de nome
 * feita ao mesmo tempo em outro aparelho (a regra nega a operação inteira).
 */
export function photoWithPublicProfileWrite(
  uid: string,
  storedName: string,
  photo: string | null,
) {
  return {
    ...publicProfileName(uid, storedName),
    [`publicProfiles/${uid}/photo`]: photo,
  };
}
