// Fotos, o álbum automático (STEP-SOC-07, FR-SOC-013, BR-SOC-009, A41):
// as prévias das postagens com foto do dono do perfil, mais nova primeiro.
// Sem gravação própria: a foto entra e sai com a postagem.

/** Uma foto do álbum (`postPreviews/{dono}/{id}`): o id é o da postagem. */
export type AlbumPhoto = {
  id: string;
  authorUid: string;
  createdAt: number;
  /** A prévia (data URL JPEG, até 480 px). */
  image: string;
};

/** Página do álbum: a regra aceita no máximo 24 (rules-design §34 e §37). */
export const PHOTO_PAGE_SIZE = 12;

export const PHOTOS_CARD_TITLE = 'Fotos';
export const NO_PHOTOS_TEXT = 'Nenhuma foto ainda.';
export const NO_PHOTOS_TITLE = 'Nenhuma foto ainda';
export const SEE_ALL_PHOTOS_LABEL = 'Ver todas';
export const MY_PHOTOS_TITLE = 'Minhas fotos';
export const SEE_POST_LABEL = 'Ver postagem';

export const photosTitle = (ownerName: string) => `Fotos de ${ownerName}`;

/** Título da tela: "Minhas fotos" no meu perfil, como "Meus recados". */
export const albumTitle = (ownerName: string, isOwn: boolean) =>
  isOwn ? MY_PHOTOS_TITLE : photosTitle(ownerName);

/** Rótulo de uma foto na grade: "Foto de Ana, Hoje, 09:30". */
export const albumPhotoAccessibilityLabel = (ownerName: string, dateText: string) =>
  `Foto de ${ownerName}, ${dateText}`;

/** Largura de cada foto numa grade de `columns` colunas com `gap` entre elas. */
export function albumTileWidth(
  availableWidth: number,
  columns: number,
  gap: number,
): number {
  if (availableWidth <= 0) {
    return 0;
  }
  return Math.floor((availableWidth - gap * (columns - 1)) / columns);
}
