// Publicar postagem (FR-SOC-007, BR-SOC-005, W38): conferências antes de
// gravar e a tradução das recusas nos textos do design social (§4, SOC-04).

import { AppError, isPermissionDenied, OFFLINE_MESSAGE } from '../../lib/errors';
import {
  hasReachedPhotoLimit,
  isWithinPostInterval,
  PHOTO_LIMIT_MESSAGE,
  POST_COOLDOWN_MESSAGE,
  POST_PUBLISH_FAILED_MESSAGE,
  type PreparedPostPhoto,
} from '../../lib/posts';
import type { PickedImage } from '../profile/photo-picker';
import {
  publishPost,
  readFanOutReaders,
  readMyLastPostAt,
} from './posts.service';

export type PostPublishResult =
  | { status: 'published'; postId: string }
  | { status: 'failed'; message: string };

// Última postagem desta sessão (horário do servidor estimado), por autor: o
// intervalo é avisado sem ida ao banco (como nos recados).
const lastPublishedAtByAuthor = new Map<string, number>();

/** Só para os testes: esquece as postagens da sessão. */
export function forgetPostPublishesForTests(): void {
  lastPublishedAtByAuthor.clear();
}

const failed = (message: string): PostPublishResult => ({
  status: 'failed',
  message,
});

/** A regra negou: intervalo (marca `socialRate` recente) ou outra causa. */
async function isCooldownDenial(
  authorUid: string,
  serverNow: () => number,
): Promise<boolean> {
  try {
    return isWithinPostInterval(await readMyLastPostAt(authorUid), serverNow());
  } catch {
    return false;
  }
}

/**
 * Sem conexão, dentro dos 30 s desta sessão ou com 50 fotos (e uma foto),
 * não grava nada. A foto é comprimida aqui; não cabe → a mensagem de imagem
 * grande do ATT. Negada pela regra fora do intervalo (um contato removido ou
 * bloqueado no meio derruba o fan-out inteiro), relê os contatos e tenta de
 * novo uma vez (W38). Qualquer outra falha: "Não foi possível publicar.".
 */
export async function publishPostWithChecks({
  isConnected,
  serverNow,
  authorUid,
  text,
  photo,
  photoCount,
  preparePhoto,
}: {
  isConnected: boolean;
  serverNow: () => number;
  authorUid: string;
  text: string;
  photo: PickedImage | null;
  photoCount: number;
  preparePhoto: (picked: PickedImage) => Promise<PreparedPostPhoto>;
}): Promise<PostPublishResult> {
  if (!isConnected) {
    return failed(OFFLINE_MESSAGE);
  }
  if (
    isWithinPostInterval(
      lastPublishedAtByAuthor.get(authorUid) ?? null,
      serverNow(),
    )
  ) {
    return failed(POST_COOLDOWN_MESSAGE);
  }
  if (photo !== null && hasReachedPhotoLimit(photoCount)) {
    return failed(PHOTO_LIMIT_MESSAGE);
  }
  let prepared: PreparedPostPhoto | undefined;
  if (photo !== null) {
    try {
      prepared = await preparePhoto(photo);
    } catch (error) {
      return failed(
        error instanceof AppError ? error.message : POST_PUBLISH_FAILED_MESSAGE,
      );
    }
  }
  const publishTo = async () =>
    publishPost({
      authorUid,
      text,
      photo: prepared,
      readerUids: await readFanOutReaders(authorUid),
    });
  try {
    let postId: string;
    try {
      postId = await publishTo();
    } catch (error) {
      if (!isPermissionDenied(error)) {
        throw error;
      }
      if (await isCooldownDenial(authorUid, serverNow)) {
        return failed(POST_COOLDOWN_MESSAGE);
      }
      postId = await publishTo();
    }
    lastPublishedAtByAuthor.set(authorUid, serverNow());
    return { status: 'published', postId };
  } catch (error) {
    console.error(error);
    return failed(POST_PUBLISH_FAILED_MESSAGE);
  }
}
