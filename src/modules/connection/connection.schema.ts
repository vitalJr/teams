import { z } from 'zod';

/** Valor de `.info/connected` (nó local do SDK, sem Security Rules). */
export const ConnectedSchema = z.boolean();
