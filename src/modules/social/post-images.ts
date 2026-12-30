// Imagens das postagens no aparelho (BR-SOC-018, A34 e A36): a prévia vem da
// memória, do cache do aparelho ou do banco (e fica guardada); a foto completa
// só é baixada ao tocar e fica só na memória da sessão (como a BR-ATT-010).

import { isPermissionDenied } from '../../lib/errors';
import { createSessionImages, type SessionImage } from '../../lib/session-images';
import { subscribeAuthState } from '../auth/auth.service';
import { readPostPhoto, readPostPreview } from './posts.service';
import {
  cachePreview,
  forgetCachedPreview,
  readCachedPreview,
} from './preview-cache';

/** Chave de uma postagem nas imagens: autor e id (o id sozinho já é único). */
export const postImageKey = (authorUid: string, postId: string) =>
  `${authorUid}.${postId}`;

/** Prévias já lidas nesta sessão (evita ler o arquivo de novo a cada rolagem). */
const sessionPreviews = new Map<string, string>();
/** Fotos completas baixadas nesta sessão. */
const sessionPhotos = createSessionImages();

let sessionUid: string | null | undefined;
let isWatchingSession = false;

/** Ao sair ou trocar de conta, nada da sessão anterior fica na memória. */
function clearWhenSessionChanges() {
  if (isWatchingSession) {
    return;
  }
  isWatchingSession = true;
  subscribeAuthState(user => {
    const currentUid = user?.uid ?? null;
    if (sessionUid !== undefined && currentUid !== sessionUid) {
      discardPostImages();
    }
    sessionUid = currentUid;
  });
}

/** Esquece as imagens da memória (exclusão da conta, S-DEL-6). */
export function discardPostImages(): void {
  sessionPreviews.clear();
  sessionPhotos.clear();
}

/**
 * A prévia de uma postagem: memória → aparelho → banco (sem conexão, só o que
 * já está guardado). Rejeita quando não há como mostrar; a postagem que o
 * banco diz não existir (ou ilegível) sai do cache (BR-SOC-018).
 */
export async function loadPostPreview(
  authorUid: string,
  postId: string,
  isConnected: boolean,
): Promise<string> {
  clearWhenSessionChanges();
  const key = postImageKey(authorUid, postId);
  const inMemory = sessionPreviews.get(key);
  if (inMemory !== undefined) {
    return inMemory;
  }
  const cached = await readCachedPreview(key);
  if (cached !== null) {
    sessionPreviews.set(key, cached);
    return cached;
  }
  if (!isConnected) {
    throw new Error('Sem conexão para baixar a prévia.');
  }
  try {
    const dataUrl = await readPostPreview(authorUid, postId);
    sessionPreviews.set(key, dataUrl);
    cachePreview(key, dataUrl);
    return dataUrl;
  } catch (error) {
    if (isPermissionDenied(error)) {
      forgetPostImages(authorUid, postId);
    }
    throw error;
  }
}

type ForgottenPostListener = (authorUid: string, postId: string) => void;

/** Telas que mostram fotos sem escuta por item (páginas antigas do álbum). */
const forgottenPostListeners = new Set<ForgottenPostListener>();

/** A postagem foi apagada (por mim ou encontrada apagada): sai da memória e do cache. */
export function forgetPostImages(authorUid: string, postId: string): void {
  const key = postImageKey(authorUid, postId);
  sessionPreviews.delete(key);
  sessionPhotos.forgetDeleted(key);
  forgetCachedPreview(key);
  forgottenPostListeners.forEach(listener => listener(authorUid, postId));
}

/** Avisa quando uma postagem sai (apagada): o álbum tira a foto na hora. */
export function subscribeForgottenPosts(listener: ForgottenPostListener): () => void {
  forgottenPostListeners.add(listener);
  return () => {
    forgottenPostListeners.delete(listener);
  };
}

/**
 * Prévias que chegaram pela consulta do álbum (A41): ficam na memória e no
 * aparelho, para a lista de postagens não baixar de novo (cache por id).
 */
export function rememberPostPreviews(
  previews: readonly { authorUid: string; id: string; image: string }[],
): void {
  clearWhenSessionChanges();
  previews.forEach(preview => {
    const key = postImageKey(preview.authorUid, preview.id);
    if (!sessionPreviews.has(key)) {
      sessionPreviews.set(key, preview.image);
      cachePreview(key, preview.image);
    }
  });
}

/**
 * Baixa a foto completa para a memória da sessão (A36). Sem conexão falha na
 * hora. Já baixada ou baixando: não lê de novo. Nunca rejeita.
 */
export function downloadPostPhoto(
  authorUid: string,
  postId: string,
  isConnected: boolean,
): Promise<boolean> {
  clearWhenSessionChanges();
  const key = postImageKey(authorUid, postId);
  if (sessionPhotos.get(key)?.status === 'loaded') {
    return Promise.resolve(true);
  }
  if (!isConnected) {
    sessionPhotos.fail(key);
    return Promise.resolve(false);
  }
  return sessionPhotos.load(key, () => readPostPhoto(authorUid, postId));
}

export const subscribePostPhotos = sessionPhotos.subscribe;

export const getPostPhoto = (
  authorUid: string,
  postId: string,
): SessionImage | undefined => sessionPhotos.get(postImageKey(authorUid, postId));

/** Foto que não pôde ser exibida: sai da memória e volta a "erro". */
export function forgetBrokenPostPhoto(authorUid: string, postId: string): void {
  sessionPhotos.fail(postImageKey(authorUid, postId));
}
