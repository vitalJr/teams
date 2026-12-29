import { z } from 'zod';
import type { MyCommentRef } from '../../lib/comments';

/** `comments/{autorDaPostagem}/{postId}/{id}` (data-model §3.4); o id vem da chave. */
export const CommentSchema = z.object({
  authorUid: z.string().min(1),
  authorName: z.string(),
  text: z.string(),
  createdAt: z.number(),
});

/** `socialOut/{uid}/comments/{id}`: onde está um comentário meu. */
export const MyCommentSchema = z.object({
  postAuthorUid: z.string().min(1),
  postId: z.string().min(1),
});

/** `socialOut/{uid}/comments` inteiro; entradas fora do formato saem. */
export function parseMyComments(value: unknown): MyCommentRef[] {
  if (value === null || typeof value !== 'object') {
    return [];
  }
  return Object.entries(value).flatMap(([commentId, entry]) => {
    const parsed = MyCommentSchema.safeParse(entry);
    return parsed.success ? [{ commentId, ...parsed.data }] : [];
  });
}
