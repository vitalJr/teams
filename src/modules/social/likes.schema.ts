import { z } from 'zod';
import type { Like, MyLikeRef } from '../../lib/likes';

/** `likes/{autor}/{postId}/{uid}` (data-model §3.4); o uid vem da chave. */
export const LikeSchema = z.object({
  authorName: z.string(),
  createdAt: z.number(),
});

/** `socialOut/{uid}/likes/{postId}`: a postagem que curti. */
export const MyLikeSchema = z.object({
  postAuthorUid: z.string().min(1),
});

/** `likes/{autor}/{postId}` inteiro como lista; itens fora do formato saem. */
export function parseLikes(value: unknown): Like[] {
  if (value === null || typeof value !== 'object') {
    return [];
  }
  return Object.entries(value).flatMap(([uid, entry]) => {
    const parsed = LikeSchema.safeParse(entry);
    return parsed.success ? [{ ...parsed.data, uid }] : [];
  });
}

/** `socialOut/{uid}/likes` inteiro: as postagens que curti. */
export function parseMyLikes(value: unknown): MyLikeRef[] {
  if (value === null || typeof value !== 'object') {
    return [];
  }
  return Object.entries(value).flatMap(([postId, entry]) => {
    const parsed = MyLikeSchema.safeParse(entry);
    return parsed.success
      ? [{ postId, postAuthorUid: parsed.data.postAuthorUid }]
      : [];
  });
}
