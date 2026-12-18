import {
  DELIVERY_STATUS_LABEL,
  type DeliveryStatus,
  type PendingDelivery,
} from './delivery-status';

export type FrameSize = { width: number; height: number };

/**
 * A imagem a desenhar no balão: só em `type: 'image'` com miniatura e
 * dimensões válidas. Sem ela (faltando ou fora do formato), o chat mostra
 * "Mensagem não suportada nesta versão." (§9 de attachments).
 */
export function displayableImage<Image>(message: {
  type: string;
  image?: Image;
}): Image | undefined {
  return message.type === 'image' ? message.image : undefined;
}

/** Proporção mínima e máxima da moldura no balão (BR-ATT-006, components.md). */
const MIN_FRAME_RATIO = 0.5;
const MAX_FRAME_RATIO = 2;

/** Folga do balão em volta da imagem (padding de 4 dos dois lados). */
const BUBBLE_IMAGE_INSET = 8;

/** Fração da largura da lista que um balão pode ocupar. */
const BUBBLE_MAX_WIDTH_RATIO = 0.8;

/**
 * Moldura da imagem no balão, só a partir das dimensões gravadas: o lado maior
 * mede `maxSide` e a proporção fica entre 0,5 e 2 (o excesso é cortado só no
 * balão). Ex.: 1024×768 → 240×180; 1024×100 → 240×120.
 */
export function imageFrameSize(
  width: number,
  height: number,
  maxSide: number,
): FrameSize {
  const ratio = Math.min(
    MAX_FRAME_RATIO,
    Math.max(MIN_FRAME_RATIO, width / height),
  );
  return ratio >= 1
    ? { width: maxSide, height: Math.round(maxSide / ratio) }
    : { width: Math.round(maxSide * ratio), height: maxSide };
}

/** Lado maior da moldura: o do design ou o que cabe em 80% da lista − 8. */
export function imageMaxSide(designMaxSide: number, listWidth: number): number {
  return Math.min(
    designMaxSide,
    Math.floor(listWidth * BUBBLE_MAX_WIDTH_RATIO) - BUBBLE_IMAGE_INSET,
  );
}

/** Texto do balão e do visualizador quando a imagem completa não vem (FR-ATT-002). */
export const IMAGE_LOAD_FAILED_TEXT =
  'Não foi possível carregar a imagem. Tocar para tentar de novo.';

/** Anúncio ao leitor de tela e texto do visualizador sem imagem. */
export const IMAGE_LOAD_FAILED_SHORT_TEXT =
  'Não foi possível carregar a imagem.';

/** Autor no rótulo falado da imagem: "você" nas minhas. */
export const spokenAuthor = (isMine: boolean, partnerName: string) =>
  isMine ? 'você' : partnerName;

/** Autor na barra do visualizador: "Você" nas minhas. */
export const shownAuthor = (isMine: boolean, partnerName: string) =>
  isMine ? 'Você' : partnerName;

/** Status falado: o da entrega ou, na recusa definitiva, o motivo. */
function spokenStatus(
  status: DeliveryStatus | undefined,
  failureReason: string | null,
): string | null {
  if (status === 'failed' && failureReason !== null) {
    return `Falha no envio: ${failureReason}`;
  }
  return status === undefined ? null : DELIVERY_STATUS_LABEL[status];
}

/**
 * Rótulo do balão de imagem (screens.md §17.9): "Foto enviada por {autor},
 * {hora}[: {legenda}][. {status}][. Carregando]." Ex.: "Foto enviada por você,
 * 10:02. Enviada.".
 */
export function imageAccessibilityLabel(parts: {
  author: string;
  time: string;
  caption: string;
  status?: DeliveryStatus;
  /** Envio recusado sem nova tentativa: "Falha no envio: {motivo}". */
  failureReason?: string | null;
  isLoading?: boolean;
}): string {
  const base = `Foto enviada por ${parts.author}, ${parts.time}${
    parts.caption === '' ? '' : `: ${parts.caption}`
  }`;
  const suffixes = [
    spokenStatus(parts.status, parts.failureReason ?? null),
    parts.isLoading === true ? 'Carregando' : null,
  ].filter(suffix => suffix !== null);
  return suffixes.length === 0
    ? base
    : `${base}${suffixes.map(suffix => `. ${suffix}`).join('')}.`;
}

/**
 * Rótulo da imagem no visualizador: o mesmo do balão, com o status real das
 * minhas ("enviando", "falhou" com o motivo, ou "enviada" depois da
 * confirmação). `delivery` só existe enquanto a minha mensagem está na fila.
 */
export function imageViewerAccessibilityLabel(parts: {
  author: string;
  time: string;
  caption: string;
  isMine: boolean;
  delivery?: Pick<PendingDelivery, 'status' | 'failureReason'>;
}): string {
  return imageAccessibilityLabel({
    author: parts.author,
    time: parts.time,
    caption: parts.caption,
    status: parts.isMine ? parts.delivery?.status ?? 'sent' : undefined,
    failureReason: parts.delivery?.failureReason ?? null,
  });
}

/** Linha de baixo do visualizador: "Ana Souza · Hoje, 13:41". */
export function imageViewerMetaLine(parts: {
  author: string;
  dayLabel: string;
  time: string;
}): string {
  return `${parts.author} · ${parts.dayLabel}, ${parts.time}`;
}

/** Texto falado da barra de baixo: "{legenda}. {autor}, {dia}, {hora}". */
export function imageViewerSpokenDetails(parts: {
  caption: string;
  author: string;
  dayLabel: string;
  time: string;
}): string {
  const details = `${parts.author}, ${parts.dayLabel}, ${parts.time}`;
  return parts.caption === '' ? details : `${parts.caption}. ${details}`;
}

/** O que fazer com um toque numa imagem do chat (screens.md §17.3). */
export type ImagePressAction = 'wait' | 'open' | 'download';

/**
 * Lembra a última imagem tocada: só ela abre o visualizador quando o download
 * termina. Um toque numa imagem ainda baixando também conta como o último.
 */
export function createImagePressTracker() {
  let lastPressedId: string | null = null;
  return {
    press: (
      imageId: string,
      status: 'loading' | 'error' | 'loaded' | undefined,
    ): ImagePressAction => {
      lastPressedId = imageId;
      if (status === 'loading') {
        return 'wait';
      }
      return status === 'loaded' ? 'open' : 'download';
    },
    shouldOpenAfterDownload: (
      imageId: string,
      isLoaded: boolean,
      isScreenFocused: boolean,
    ) => isLoaded && isScreenFocused && lastPressedId === imageId,
  };
}
