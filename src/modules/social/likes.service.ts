import {
  get,
  increment,
  onValue,
  ref,
  serverTimestamp,
  update,
} from 'firebase/database';
import { db } from '../../config/firebase';
import {
  buildLikeWrite,
  buildUnlikeWrite,
  LIKE_WRITE_TIMEOUT_MS,
  type Like,
  type MyLikeRef,
} from '../../lib/likes';
import type { Unsubscribe } from '../../lib/realtime';
import { withTimeout } from '../../lib/timeout';
import { parseLikes, parseMyLikes } from './likes.schema';
import { POST_READ_TIMEOUT_MS, readPost } from './posts.service';

const readWithTimeout = (path: string) =>
  withTimeout(get(ref(db, path)), POST_READ_TIMEOUT_MS);

/** A38: as postagens que curti (`socialOut/me/likes`), ao vivo, uma escuta por tela. */
export function subscribeMyLikes(
  uid: string,
  onData: (likedPostIds: ReadonlySet<string>) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    ref(db, `socialOut/${uid}/likes`),
    snapshot =>
      onData(new Set(parseMyLikes(snapshot.val()).map(like => like.postId))),
    onError,
  );
}

/** W40 numa operação; passar de 15 s rejeita com `TimeoutError`. */
export function likePost({
  likerUid,
  likerName,
  postAuthorUid,
  postId,
}: {
  likerUid: string;
  likerName: string;
  postAuthorUid: string;
  postId: string;
}): Promise<void> {
  return withTimeout(
    update(
      ref(db),
      buildLikeWrite({
        likerUid,
        likerName,
        postAuthorUid,
        postId,
        timestamp: serverTimestamp(),
        countIncrement: increment(1),
      }),
    ),
    LIKE_WRITE_TIMEOUT_MS,
  );
}

/** W41 numa operação; passar de 15 s rejeita com `TimeoutError`. */
export function unlikePost({
  likerUid,
  postAuthorUid,
  postId,
}: {
  likerUid: string;
  postAuthorUid: string;
  postId: string;
}): Promise<void> {
  return withTimeout(
    update(
      ref(db),
      buildUnlikeWrite({
        likerUid,
        postAuthorUid,
        postId,
        countDecrement: increment(-1),
      }),
    ),
    LIKE_WRITE_TIMEOUT_MS,
  );
}

/** A minha curtida existe? (por id; a regra deixa ler a própria sempre). */
export async function readIsLiked(
  likerUid: string,
  postAuthorUid: string,
  postId: string,
): Promise<boolean> {
  const snapshot = await readWithTimeout(
    `likes/${postAuthorUid}/${postId}/${likerUid}`,
  );
  return snapshot.exists();
}

/** Depois de uma negação: a postagem ainda existe e a minha curtida está lá? */
export async function readLikeState(
  likerUid: string,
  postAuthorUid: string,
  postId: string,
): Promise<{ postExists: boolean; isLiked: boolean }> {
  const [post, isLiked] = await Promise.all([
    readPost(postAuthorUid, postId),
    readIsLiked(likerUid, postAuthorUid, postId),
  ]);
  return { postExists: post !== 'missing', isLiked };
}

/** Postagem apagada: só a minha entrada solta em `socialOut` sai (aceita sem a curtida). */
export function removeMyLikeEntry(uid: string, postId: string): Promise<void> {
  return update(ref(db), { [`socialOut/${uid}/likes/${postId}`]: null });
}

/** A38: a lista inteira de quem curtiu (ao tocar no número). */
export async function readPostLikes(
  postAuthorUid: string,
  postId: string,
): Promise<Like[]> {
  const snapshot = await readWithTimeout(`likes/${postAuthorUid}/${postId}`);
  return parseLikes(snapshot.val());
}

/** `socialOut/me/likes` lido no servidor (passo 2 do W30). */
export async function readMyLikes(uid: string): Promise<MyLikeRef[]> {
  const snapshot = await readWithTimeout(`socialOut/${uid}/likes`);
  return parseMyLikes(snapshot.val());
}
