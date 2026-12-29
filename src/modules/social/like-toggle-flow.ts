// Curtir e descurtir com toques rápidos (FR-SOC-010, write-sets W40/W41): o
// botão segue o último toque na hora; uma gravação por vez e, quando ela
// termina, grava de novo só se o desejado for diferente do confirmado.
import { TimeoutError } from '../../lib/timeout';

/** Resultado de uma gravação: `gone` = a postagem foi apagada. */
export type LikeWriteOutcome =
  | { kind: 'saved' }
  | { kind: 'gone' }
  | { kind: 'failed'; isLiked: boolean };

/**
 * Grava `isLiked`. Negado → relê a postagem e a minha curtida: postagem
 * apagada → `gone`; curtida já no estado pedido (outro aparelho) → `saved`;
 * senão `failed` com o estado lido. 15 s sem resposta → `failed` sem reler.
 */
export async function writeLikeChange({
  isLiked,
  write,
  readState,
}: {
  isLiked: boolean;
  write: (isLiked: boolean) => Promise<void>;
  readState: () => Promise<{ postExists: boolean; isLiked: boolean }>;
}): Promise<LikeWriteOutcome> {
  try {
    await write(isLiked);
    return { kind: 'saved' };
  } catch (error) {
    if (error instanceof TimeoutError) {
      return { kind: 'failed', isLiked: !isLiked };
    }
  }
  try {
    const state = await readState();
    if (!state.postExists) {
      return { kind: 'gone' };
    }
    return state.isLiked === isLiked
      ? { kind: 'saved' }
      : { kind: 'failed', isLiked: state.isLiked };
  } catch {
    return { kind: 'failed', isLiked: !isLiked };
  }
}

export type LikeSync = {
  /** Um toque: inverte o desejado e devolve o novo estado. */
  toggle: () => boolean;
};

/**
 * Coordena os toques de uma postagem. `onChange` recebe o estado a mostrar
 * (toque ou volta depois de falha); `onIdle`, quando não há mais o que gravar.
 */
export function createLikeSync({
  confirmedIsLiked,
  writeChange,
  onChange,
  onFailure,
  onGone,
  onIdle,
}: {
  confirmedIsLiked: boolean;
  writeChange: (isLiked: boolean) => Promise<LikeWriteOutcome>;
  onChange: (isLiked: boolean) => void;
  /** `wasLiking`: o que se tentava gravar (escolhe a mensagem). */
  onFailure: (wasLiking: boolean) => void;
  onGone: () => void;
  onIdle: () => void;
}): LikeSync {
  let confirmed = confirmedIsLiked;
  let desired = confirmedIsLiked;
  let isWriting = false;

  async function run() {
    isWriting = true;
    while (desired !== confirmed) {
      const target = desired;
      const outcome = await writeChange(target);
      if (outcome.kind === 'gone') {
        isWriting = false;
        onGone();
        return;
      }
      if (outcome.kind === 'failed') {
        confirmed = outcome.isLiked;
        desired = confirmed;
        onChange(desired);
        onFailure(target);
        break;
      }
      confirmed = target;
    }
    isWriting = false;
    onIdle();
  }

  return {
    toggle: () => {
      desired = !desired;
      onChange(desired);
      if (!isWriting) {
        run().catch(error => console.error(error));
      }
      return desired;
    },
  };
}
