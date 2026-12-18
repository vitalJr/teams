import { toUserMessage } from '../../lib/errors';
import type {
  PhotoSource,
  PickedImage,
  PickOutcome,
} from '../profile/photo-picker';
import type { PreparedImage } from './chat.schema';

/** Prévia aberta (`ImageSendPreview`): a foto escolhida e a legenda atual. */
export type ImageSendPreviewState = { image: PickedImage; caption: string };

export type ImageSendView = {
  preview: ImageSendPreviewState | null;
  /** Comprimindo e pondo na fila: a prévia espera, sem novo envio. */
  isSending: boolean;
};

/** Aviso fora da prévia: permissão negada ou câmera/galeria que não abriu (§9). */
export type ImageSendNotice =
  | { kind: 'permission'; source: PhotoSource }
  | { kind: 'unavailable' };

type ImageSendFlowOptions = {
  pick: (source: PhotoSource) => Promise<PickOutcome>;
  prepare: (image: PickedImage) => Promise<PreparedImage>;
  /** Põe a imagem na fila de envio (lança erro se a legenda for inválida). */
  send: (image: PreparedImage, caption: string) => void;
  /** Tira o texto do campo do chat, deixando-o vazio, e o devolve. */
  takeFieldText: () => string;
  /** Devolve um texto ao campo do chat. */
  giveBackToField: (text: string) => void;
  notify: (notice: ImageSendNotice) => void;
  /** Mostra a recusa na prévia; resolve quando o usuário a fecha. */
  alertRefused: (message: string) => Promise<void>;
  onChange: (view: ImageSendView) => void;
};

export type ImageSendFlow = {
  choose: (source: PhotoSource) => Promise<void>;
  setCaption: (caption: string) => void;
  cancel: () => void;
  send: () => Promise<void>;
  getView: () => ImageSendView;
};

/**
 * Enviar imagem (FR-ATT-001, BR-ATT-012): escolher a foto, abrir a prévia com
 * o texto do campo como legenda inicial, cancelar (a legenda volta ao campo)
 * ou enviar (comprime e põe na fila; o campo continua vazio). Imagem recusada
 * por tamanho: aviso, e a prévia fecha com a legenda de volta ao campo.
 */
export function createImageSendFlow(
  options: ImageSendFlowOptions,
): ImageSendFlow {
  let view: ImageSendView = { preview: null, isSending: false };

  const publish = (next: ImageSendView) => {
    view = next;
    options.onChange(view);
  };

  const close = () => {
    if (view.preview === null) {
      return;
    }
    const { caption } = view.preview;
    publish({ preview: null, isSending: false });
    options.giveBackToField(caption);
  };

  return {
    choose: async source => {
      if (view.preview !== null) {
        return;
      }
      const outcome = await options.pick(source);
      if (outcome.status === 'permission-denied') {
        options.notify({ kind: 'permission', source });
      } else if (outcome.status === 'unavailable') {
        options.notify({ kind: 'unavailable' });
      } else if (outcome.status === 'picked') {
        // Cancelar a câmera ou a galeria não tira o texto do campo.
        publish({
          preview: { image: outcome.image, caption: options.takeFieldText() },
          isSending: false,
        });
      }
    },
    setCaption: caption => {
      if (view.preview !== null && !view.isSending) {
        publish({ ...view, preview: { ...view.preview, caption } });
      }
    },
    cancel: () => {
      if (!view.isSending) {
        close();
      }
    },
    send: async () => {
      const { preview } = view;
      if (preview === null || view.isSending) {
        return;
      }
      publish({ preview, isSending: true });
      try {
        const prepared = await options.prepare(preview.image);
        options.send(prepared, preview.caption);
        publish({ preview: null, isSending: false });
      } catch (error) {
        await options.alertRefused(toUserMessage(error));
        publish({ preview, isSending: false });
        close();
      }
    },
    getView: () => view,
  };
}
