import type { ImageSourcePropType } from 'react-native';

type ImageName =
  | 'logo'
  | 'emptyConversations'
  | 'avatar'
  | 'addContact'
  | 'signOut'
  | 'send'
  | 'sendingRequest';

/** Todas as imagens locais do app, em um só lugar. */
export const images: Record<ImageName, ImageSourcePropType> = {
  logo: require('../../img/teams.png'),
  emptyConversations: require('../../img/teamsBV.png'),
  avatar: require('../../img/usuario.png'),
  addContact: require('../../img/add.png'),
  signOut: require('../../img/sair.png'),
  send: require('../../img/send.png'),
  sendingRequest: require('../../img/enviando-pedido.gif'),
};
