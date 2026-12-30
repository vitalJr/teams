import {
  endAt,
  get,
  increment,
  limitToLast,
  onValue,
  orderByChild,
  push,
  query,
  ref,
  serverTimestamp,
  startAt,
  update,
  type DataSnapshot,
} from 'firebase/database';
import { db } from '../../config/firebase';
import { isPermissionDenied } from '../../lib/errors';
import {
  buildPostDeletion,
  buildPostWrite,
  POST_PAGE_SIZE,
  POST_WRITE_TIMEOUT_MS,
  type FeedEntry,
  type Post,
  type PreparedPostPhoto,
} from '../../lib/posts';
import { PHOTO_PAGE_SIZE, type AlbumPhoto } from '../../lib/photos';
import { parseList, type Unsubscribe } from '../../lib/realtime';
import { withTimeout } from '../../lib/timeout';
import { isKnownDeleted } from '../users/deleted-users.service';
import {
  FeedEntrySchema,
  PhotoCountSchema,
  PostPhotoSchema,
  PostPreviewSchema,
  PostSchema,
} from './posts.schema';

/** Leituras de página, de postagem e de foto; sem conexão desistem. */
export const POST_READ_TIMEOUT_MS = 10000;

const postsRef = (authorUid: string) => ref(db, `posts/${authorUid}`);
const feedRef = (readerUid: string) => ref(db, `feed/${readerUid}`);

const withAuthor = (authorUid: string) => (
  item: Omit<Post, 'authorUid'>,
): Post => ({ ...item, authorUid });

/** Uma leitura com prazo (o `get` do RTDB espera a conexão para sempre). */
const readWithTimeout = (path: string) =>
  withTimeout(get(ref(db, path)), POST_READ_TIMEOUT_MS);

/** A37: quantas fotos de postagem eu tenho (ausente = 0), ao vivo. */
export function subscribePhotoCount(
  uid: string,
  onData: (count: number) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    ref(db, `photoCounts/${uid}`),
    snapshot => {
      const parsed = PhotoCountSchema.safeParse(snapshot.val());
      onData(parsed.success ? parsed.data.count : 0);
    },
    onError,
  );
}

/** Horário do servidor da minha última postagem (`socialRate/me/post/at`), ou `null`. */
export async function readMyLastPostAt(uid: string): Promise<number | null> {
  const snapshot = await readWithTimeout(`socialRate/${uid}/post/at`);
  const value: unknown = snapshot.val();
  return typeof value === 'number' ? value : null;
}

/**
 * Leitores do fan-out (W38): os meus contatos atuais, sem os que eu já sei
 * que excluíram a conta. Lido na hora de gravar, não do cache da tela.
 */
export async function readFanOutReaders(uid: string): Promise<string[]> {
  const snapshot = await readWithTimeout(`contacts/${uid}`);
  const value: unknown = snapshot.val();
  if (value === null || typeof value !== 'object') {
    return [];
  }
  return Object.keys(value).filter(contactUid => !isKnownDeleted(contactUid));
}

/** W38 numa operação; devolve o id da postagem. Passar de 15 s rejeita. */
export async function publishPost({
  authorUid,
  text,
  photo,
  readerUids,
}: {
  authorUid: string;
  text: string;
  photo?: PreparedPostPhoto;
  readerUids: readonly string[];
}): Promise<string> {
  const postId = push(postsRef(authorUid)).key;
  if (postId === null) {
    throw new Error('Chave da postagem não gerada.');
  }
  await withTimeout(
    update(
      ref(db),
      buildPostWrite({
        authorUid,
        postId,
        text,
        photo,
        readerUids,
        timestamp: serverTimestamp(),
        countIncrement: increment(1),
      }),
    ),
    POST_WRITE_TIMEOUT_MS,
  );
  return postId;
}

/** W39: só o autor; as entradas dos contatos atuais saem junto. */
export function deletePost({
  authorUid,
  post,
  readerUids,
}: {
  authorUid: string;
  post: Pick<Post, 'id' | 'photo'>;
  readerUids: readonly string[];
}): Promise<void> {
  return withTimeout(
    update(
      ref(db),
      buildPostDeletion({
        authorUid,
        post,
        readerUids,
        timestamp: serverTimestamp(),
        countDecrement: increment(-1),
      }),
    ),
    POST_WRITE_TIMEOUT_MS,
  );
}

/**
 * A34: uma página das Novidades, mais nova primeiro na tela. Sem `cursor`, as
 * 20 mais recentes; com ele, as 20 anteriores à mais antiga já mostrada.
 */
export async function readFeedPage(
  uid: string,
  cursor?: FeedEntry,
): Promise<FeedEntry[]> {
  const pageQuery =
    cursor === undefined
      ? query(feedRef(uid), orderByChild('createdAt'), limitToLast(POST_PAGE_SIZE))
      : query(
          feedRef(uid),
          orderByChild('createdAt'),
          endAt(cursor.createdAt, cursor.id),
          limitToLast(POST_PAGE_SIZE + 1),
        );
  const snapshot = await withTimeout(get(pageQuery), POST_READ_TIMEOUT_MS);
  return parseList(snapshot, FeedEntrySchema).filter(
    entry => entry.id !== cursor?.id,
  );
}

/**
 * "Novas postagens": entradas com `createdAt` depois de `afterCreatedAt`
 * (horário do servidor da mais nova já carregada), ao vivo.
 */
export function subscribeFeedArrivals(
  uid: string,
  afterCreatedAt: number,
  onData: (entries: FeedEntry[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    query(feedRef(uid), orderByChild('createdAt'), startAt(afterCreatedAt + 1)),
    snapshot => onData(parseList(snapshot, FeedEntrySchema)),
    onError,
  );
}

/** Uma postagem por id: `missing` quando não existe, `denied` quando a regra nega. */
export async function readPost(
  authorUid: string,
  postId: string,
): Promise<Post | 'missing' | 'denied'> {
  try {
    const snapshot = await readWithTimeout(`posts/${authorUid}/${postId}`);
    const parsed = PostSchema.safeParse(snapshot.val());
    return parsed.success
      ? { ...parsed.data, id: postId, authorUid }
      : 'missing';
  } catch (error) {
    if (isPermissionDenied(error)) {
      return 'denied';
    }
    throw error;
  }
}

/** W49: o leitor tira a própria entrada (postagem apagada ou ilegível). */
export function removeFeedEntry(uid: string, postId: string): Promise<void> {
  return update(ref(db), { [`feed/${uid}/${postId}`]: null });
}

/**
 * A35: as `limit` postagens mais recentes de `authorUid`, ao vivo (a regra
 * exige `orderByChild('createdAt')` e no máximo 50).
 */
export function subscribeLatestPosts(
  authorUid: string,
  limit: number,
  onData: (posts: Post[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    query(postsRef(authorUid), orderByChild('createdAt'), limitToLast(limit)),
    snapshot =>
      onData(parseList(snapshot, PostSchema).map(withAuthor(authorUid))),
    onError,
  );
}

/** As 20 postagens anteriores ao `cursor` (a mais antiga já na tela). */
export async function readOlderPosts(
  authorUid: string,
  cursor: Post,
): Promise<Post[]> {
  const snapshot = await withTimeout(
    get(
      query(
        postsRef(authorUid),
        orderByChild('createdAt'),
        endAt(cursor.createdAt, cursor.id),
        limitToLast(POST_PAGE_SIZE + 1),
      ),
    ),
    POST_READ_TIMEOUT_MS,
  );
  return parseList(snapshot, PostSchema)
    .map(withAuthor(authorUid))
    .filter(post => post.id !== cursor.id);
}

/** A prévia de uma postagem (por id); fora do formato ou ausente = erro. */
export async function readPostPreview(
  authorUid: string,
  postId: string,
): Promise<string> {
  const snapshot = await readWithTimeout(`postPreviews/${authorUid}/${postId}`);
  const parsed = PostPreviewSchema.safeParse(snapshot.val());
  if (!parsed.success) {
    throw new Error('Prévia da postagem indisponível.');
  }
  return parsed.data.image;
}

/** A36: a foto completa (por id, ao tocar); fora do formato ou ausente = erro. */
export async function readPostPhoto(
  authorUid: string,
  postId: string,
): Promise<string> {
  const snapshot = await readWithTimeout(`postPhotos/${authorUid}/${postId}`);
  const parsed = PostPhotoSchema.safeParse(snapshot.val());
  if (!parsed.success) {
    throw new Error('Foto da postagem indisponível.');
  }
  return parsed.data;
}

/**
 * A postagem aberta (`posts/{autor}/{id}`), ao vivo para os contadores
 * (write-sets A34): `null` quando não existe mais. As regras cancelam o
 * listener quando o acesso acaba (BR-SOC-001).
 */
export function subscribePost(
  authorUid: string,
  postId: string,
  onData: (post: Post | null) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    ref(db, `posts/${authorUid}/${postId}`),
    snapshot => {
      const parsed = PostSchema.safeParse(snapshot.val());
      onData(parsed.success ? { ...parsed.data, id: postId, authorUid } : null);
    },
    onError,
  );
}

/**
 * A40: a minha postagem com o comentário mais recente (`lastCommentAt`), ao
 * vivo, para o aviso de comentário novo (a regra só deixa o dono, com
 * `limitToLast(1)`).
 */
export function subscribeLatestCommentedPost(
  uid: string,
  onData: (posts: Post[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    query(postsRef(uid), orderByChild('lastCommentAt'), limitToLast(1)),
    snapshot => onData(parseList(snapshot, PostSchema).map(withAuthor(uid))),
    onError,
  );
}

const previewsRef = (authorUid: string) => ref(db, `postPreviews/${authorUid}`);

const toAlbumPhotos = (authorUid: string, snapshot: DataSnapshot): AlbumPhoto[] =>
  parseList(snapshot, PostPreviewSchema).map(preview => ({
    id: preview.id,
    authorUid,
    createdAt: preview.createdAt,
    image: preview.image,
  }));

/**
 * A41: as 12 fotos mais recentes de `authorUid`, ao vivo (a nova entra e a
 * da postagem apagada sai). A regra exige `orderByChild('createdAt')` e no
 * máximo 24.
 */
export function subscribeLatestPhotos(
  authorUid: string,
  onData: (photos: AlbumPhoto[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onValue(
    query(
      previewsRef(authorUid),
      orderByChild('createdAt'),
      limitToLast(PHOTO_PAGE_SIZE),
    ),
    snapshot => onData(toAlbumPhotos(authorUid, snapshot)),
    onError,
  );
}

/** As 12 fotos anteriores ao `cursor` (a mais antiga já na tela). */
export async function readOlderPhotos(
  authorUid: string,
  cursor: AlbumPhoto,
): Promise<AlbumPhoto[]> {
  const snapshot = await withTimeout(
    get(
      query(
        previewsRef(authorUid),
        orderByChild('createdAt'),
        endAt(cursor.createdAt, cursor.id),
        limitToLast(PHOTO_PAGE_SIZE + 1),
      ),
    ),
    POST_READ_TIMEOUT_MS,
  );
  return toAlbumPhotos(authorUid, snapshot).filter(photo => photo.id !== cursor.id);
}
