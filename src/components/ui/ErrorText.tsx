import React from 'react';
import { InlineMessage } from './InlineMessage';

/** Atalho para `<InlineMessage tone="error" />`. */
export function ErrorText({ message }: { message: string | null }) {
  return <InlineMessage tone="error" message={message} />;
}
