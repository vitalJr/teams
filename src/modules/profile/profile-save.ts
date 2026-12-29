// Salvar Editar perfil com nome e foto em gravações separadas (BR-PRF-010 a
// BR-PRF-013, screens.md §13.11.4): o que fica pendente e qual mensagem mostrar.

import type { RichProfileDraft } from '../../lib/rich-profile';

/** Foto pendente: nova (data URL já validada) ou remoção. */
export type PhotoChange = { kind: 'set'; photo: string } | { kind: 'remove' };

/** Resultado de uma parte: `unconfirmed` = 10 s sem resposta (pode ser aplicada depois). */
export type PartOutcome =
  | { status: 'saved' }
  | { status: 'failed'; message: string }
  | { status: 'unconfirmed' };

export type SaveResult = { name?: PartOutcome; photo?: PartOutcome };

const NAME_UNCONFIRMED =
  'Não foi possível confirmar a alteração. Se a conexão voltar, o novo nome será salvo.';

/** Textos da foto que mudam entre foto nova e remoção (§13.11.4). */
const PHOTO_WORDS = {
  set: {
    done: 'Foto salva.',
    save: 'salvar a foto',
    nor: 'nem a foto',
    confirm: 'confirmar a foto',
    later: 'a nova foto será salva',
  },
  remove: {
    done: 'Foto removida.',
    save: 'remover a foto',
    nor: 'nem remover a foto',
    confirm: 'confirmar a remoção da foto',
    later: 'a foto será removida',
  },
} as const;

/**
 * Mensagem do `InlineMessage` depois de salvar, ou `null` quando tudo foi
 * salvo (a tela volta para Conta com "Perfil atualizado.").
 */
export function saveResultMessage(
  result: SaveResult,
  photoKind: PhotoChange['kind'] | null,
): string | null {
  const { name, photo } = result;
  if (photo === undefined || photoKind === null) {
    return name === undefined ? null : nameOnlyMessage(name);
  }
  const words = PHOTO_WORDS[photoKind];
  if (name === undefined) {
    return photoOnlyMessage(photo, words);
  }
  return bothMessage(name.status, photo.status, words);
}

function nameOnlyMessage(name: PartOutcome): string | null {
  if (name.status === 'failed') {
    return name.message;
  }
  return name.status === 'unconfirmed' ? NAME_UNCONFIRMED : null;
}

type PhotoWords = (typeof PHOTO_WORDS)[keyof typeof PHOTO_WORDS];

function photoOnlyMessage(photo: PartOutcome, words: PhotoWords) {
  if (photo.status === 'failed') {
    return `Não foi possível ${words.save}. Tente novamente.`;
  }
  return photo.status === 'unconfirmed'
    ? `Não foi possível confirmar a alteração. Se a conexão voltar, ${words.later}.`
    : null;
}

function bothMessage(
  name: PartOutcome['status'],
  photo: PartOutcome['status'],
  words: PhotoWords,
): string | null {
  const key = `${name}/${photo}` as const;
  const messages: Record<typeof key, string | null> = {
    'saved/saved': null,
    'saved/failed': `Nome salvo. Não foi possível ${words.save}. Tente novamente.`,
    'saved/unconfirmed': `Nome salvo. Não foi possível ${words.confirm}. Se a conexão voltar, ${words.later}.`,
    'failed/saved': `${words.done} Não foi possível salvar o nome. Tente novamente.`,
    'unconfirmed/saved': `${words.done} Não foi possível confirmar o nome. Se a conexão voltar, o novo nome será salvo.`,
    'failed/failed': `Não foi possível salvar o nome ${words.nor}. Tente novamente.`,
    'unconfirmed/unconfirmed':
      'Não foi possível confirmar as alterações. Se a conexão voltar, elas serão salvas.',
    'failed/unconfirmed': `Não foi possível salvar o nome. Se a conexão voltar, ${words.later}. Tente novamente.`,
    'unconfirmed/failed': `Não foi possível ${words.save}. Se a conexão voltar, o novo nome será salvo. Tente novamente.`,
  };
  return messages[key];
}

/**
 * Partes enviadas num "Salvar" (só as pendentes). `richProfile`: os campos
 * do perfil rico como estão na tela (W32, STEP-SOC-01).
 */
export type SentChanges = {
  name?: string;
  photo?: PhotoChange;
  richProfile?: RichProfileDraft;
};

/**
 * O que continua pendente depois de um "Salvar": a parte salva sai; a que
 * falhou ou não foi confirmada fica para ser reenviada sozinha (BR-PRF-011).
 */
export function stillPending(
  sent: SentChanges,
  result: SaveResult & { richProfile?: PartOutcome },
): SentChanges {
  return {
    name: result.name?.status === 'saved' ? undefined : sent.name,
    photo: result.photo?.status === 'saved' ? undefined : sent.photo,
    richProfile:
      result.richProfile?.status === 'saved' ? undefined : sent.richProfile,
  };
}

/**
 * "Remover foto": remoção pendente quando há foto salva; se a foto só tinha
 * sido escolhida agora, remover volta a "sem alteração de foto".
 */
export function photoChangeAfterRemove(
  savedPhoto: string | undefined,
): PhotoChange | null {
  return savedPhoto === undefined ? null : { kind: 'remove' };
}

/** Foto mostrada no avatar da tela: sempre o estado pendente (§13.11.1). */
export function shownPhoto(
  savedPhoto: string | undefined,
  pending: PhotoChange | null,
): string | undefined {
  if (pending === null) {
    return savedPhoto;
  }
  return pending.kind === 'set' ? pending.photo : undefined;
}

/**
 * Mensagem de "Descartar alterações?" pelo que ainda está pendente
 * (§13.11.4). Com o perfil rico alterado, a mensagem geral.
 */
export function discardMessage(
  isNameChanged: boolean,
  photo: PhotoChange | null,
  isRichProfileChanged = false,
): string {
  if (isRichProfileChanged || (isNameChanged && photo !== null)) {
    return 'As alterações não serão salvas.';
  }
  if (photo !== null) {
    return photo.kind === 'set'
      ? 'A nova foto não será salva.'
      : 'A foto não será removida.';
  }
  return 'O novo nome não será salvo.';
}
