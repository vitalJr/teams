import { z } from 'zod';

/** Valor de `.info/connected` (nó local do SDK, sem Security Rules). */
export const ConnectedSchema = z.boolean();

/** Valor de `.info/serverTimeOffset`: ms a somar ao relógio do aparelho. */
export const ServerTimeOffsetSchema = z.number();
