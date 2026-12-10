import type { ImageSourcePropType } from 'react-native';

type ImageName = 'emptyConversations' | 'avatar' | 'sendingRequest';

/** Todas as imagens locais do app, em um só lugar. */
export const images: Record<ImageName, ImageSourcePropType> = {
  emptyConversations: require('../../img/teamsBV.png'),
  avatar: require('../../img/usuario.png'),
  sendingRequest: require('../../img/enviando-pedido.gif'),
};
