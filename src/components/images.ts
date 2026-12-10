import type { ImageSourcePropType } from 'react-native';

type ImageName = 'sendingRequest';

/** Todas as imagens locais do app, em um só lugar. */
export const images: Record<ImageName, ImageSourcePropType> = {
  sendingRequest: require('../../img/enviando-pedido.gif'),
};
