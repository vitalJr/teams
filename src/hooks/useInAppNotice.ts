import { useContext } from 'react';
import {
  InAppNoticeContext,
  type InAppNoticeApi,
} from '../components/ui/InAppNoticeProvider';

/** Mostra e tira avisos dentro do app. Exige o `InAppNoticeProvider` (App.tsx). */
export function useInAppNotice(): InAppNoticeApi {
  const api = useContext(InAppNoticeContext);
  if (api === undefined) {
    throw new Error('useInAppNotice usado fora do InAppNoticeProvider.');
  }
  return api;
}
