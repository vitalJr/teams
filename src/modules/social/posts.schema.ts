import { z } from 'zod';
import { IMAGE_DATA_URL_PATTERN, IMAGE_ATTACHMENT_MAX_LENGTH } from '../chat/chat.schema';
import { POST_PHOTO_LIMIT, PREVIEW_MAX_LENGTH } from '../../lib/posts';

const PhotoSideSchema = z.number().int().min(1).max(1024);

/**
 * `posts/{autor}/{id}` (data-model §3.4); o autor e o id vêm das chaves.
 * `lastCommentId`/`lastCommentAt` (SOC-06) servem ao aviso do dono (A40);
 * `lastRemovedCommentId` não é usado pelo app.
 */
export const PostSchema = z.object({
  text: z.string().optional().catch(undefined),
  photo: z
    .object({ width: PhotoSideSchema, height: PhotoSideSchema })
    .optional()
    .catch(undefined),
  createdAt: z.number(),
  likeCount: z.number().int().nonnegative().catch(0),
  commentCount: z.number().int().nonnegative().catch(0),
  lastCommentId: z.string().optional().catch(undefined),
  lastCommentAt: z.number().optional().catch(undefined),
});

/** `feed/{leitor}/{id}`. */
export const FeedEntrySchema = z.object({
  authorUid: z.string().min(1),
  createdAt: z.number(),
});

const JpegDataUrl = (maxLength: number) =>
  z.string().max(maxLength).regex(IMAGE_DATA_URL_PATTERN);

/** `postPhotos/{autor}/{id}`: a foto completa (até 200.000 caracteres). */
export const PostPhotoSchema = JpegDataUrl(IMAGE_ATTACHMENT_MAX_LENGTH);

/** A prévia de `postPreviews/{autor}/{id}/image`. */
export const PostPreviewImageSchema = JpegDataUrl(PREVIEW_MAX_LENGTH);

/** `postPreviews/{autor}/{id}`. */
export const PostPreviewSchema = z.object({
  image: PostPreviewImageSchema,
  createdAt: z.number(),
});

/** `photoCounts/{uid}`: só o número importa para a tela (ausente = 0). */
export const PhotoCountSchema = z.object({
  count: z.number().int().min(0).max(POST_PHOTO_LIMIT),
});
