import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type {
  CompositeScreenProps,
  NavigatorScreenParams,
} from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { ReportTarget } from '../lib/reports';

export type RootStackParamList = {
  Login: undefined;
  SignUp: undefined;
  ForgotPassword: undefined;
  CompleteProfile: undefined;
  ProfileError: undefined;
  Home: NavigatorScreenParams<HomeTabParamList> | undefined;
  /** `email`: preenchido pelo atalho da conversa somente leitura (BR-CON-006). */
  AddContact: { email?: string } | undefined;
  BlockedUsers: undefined;
  /** Lista de conversas, aberta pelo ícone de Novidades (FR-SOC-018). */
  Conversations: undefined;
  /** Conversas arquivadas (screens.md §24.5). */
  ArchivedConversations: undefined;
  ChangePassword: undefined;
  /** Excluir conta, passo 1: informação (screens.md §16.2). */
  DeleteAccount: undefined;
  /**
   * Excluir conta, passo 2: senha. `failed`: a pilha foi refeita depois do
   * resultado incerto sem marcador (BR-DEL-013), com a mensagem de erro.
   */
  DeleteAccountConfirm: { failed?: boolean } | undefined;
  /** Telas raiz da exclusão, decididas pelo portão da sessão (§16.2). */
  DeletionUncertain: undefined;
  DeletionIncomplete: undefined;
  EditProfile: undefined;
  /** Meu perfil social (Novidades → "Meu perfil", STEP-SOC-04). */
  MyProfile: undefined;
  /**
   * Recados de um perfil (STEP-SOC-02): "Meus recados" quando `ownerUid` sou
   * eu. `name`: o exibido na origem, até o perfil público chegar.
   * `focusComposer`: aberto por "Escrever recado", com o campo em foco.
   */
  Scraps: { ownerUid: string; name: string; focusComposer?: boolean };
  /**
   * Depoimentos de um perfil (STEP-SOC-03): "Meus depoimentos" quando
   * `ownerUid` sou eu, abrindo no `segment` pedido (padrão "Aprovados").
   */
  Testimonials: {
    ownerUid: string;
    name: string;
    segment?: 'approved' | 'pending';
  };
  /** Escrever ou editar o meu depoimento no perfil de `ownerUid` (modal). */
  TestimonialForm: { ownerUid: string; name: string };
  /**
   * Nova postagem (modal, STEP-SOC-04). `source`: aberta pelo ícone de imagem
   * do cartão "O que há de novo?", já com a galeria.
   */
  NewPost: { source?: 'library' } | undefined;
  /**
   * Foto completa de uma postagem (A36): baixada ao abrir, só na memória da
   * sessão. O resto é o que a tela exibe.
   */
  PostPhotoViewer:
    | {
        authorUid: string;
        postId: string;
        authorName: string;
        text: string;
        createdAt: number;
        source?: undefined;
      }
    | {
        /**
         * Aberta pelo álbum (STEP-SOC-07): o texto vem da postagem, lida ao
         * abrir, e a tela ganha "Ver postagem".
         */
        authorUid: string;
        postId: string;
        authorName: string;
        createdAt: number;
        source: 'album';
      };
  /**
   * Fotos de um perfil (STEP-SOC-07): "Minhas fotos" quando `ownerUid` sou
   * eu. `name`: o exibido no perfil de origem.
   */
  Photos: { ownerUid: string; name: string };
  /** Meus visitantes recentes (STEP-SOC-08, A42): só com o compartilhamento ligado. */
  Visitors: undefined;
  /**
   * Postagem com os comentários (STEP-SOC-06). `focusComposer`: aberta por
   * "Comentar", com o teclado aberto.
   */
  Post: { authorUid: string; postId: string; focusComposer?: boolean };
  /** Quem curtiu uma postagem (STEP-SOC-05, A38): lido ao abrir. */
  PostLikes: { authorUid: string; postId: string };
  /** Denunciar um conteúdo de outra pessoa (modal, STEP-SOC-09, FR-SOC-015). */
  Report: ReportTarget;
  Chat: { contactId: string; name: string };
  /** Chat do grupo (screens.md §25.2). `name`: o do resumo, até `chats/{g}` chegar. */
  GroupChat: { groupId: string; name: string };
  /**
   * Novo grupo, passo 1 (screens.md §26.2). `draftName` e `groupId` voltam do
   * passo 2 quando a pessoa volta, para manter o nome digitado e a cor.
   */
  NewGroup: { draftName?: string; groupId?: string } | undefined;
  /** Novo grupo, passo 2 (§26.3). `members`: os escolhidos, com o nome exibido. */
  NewGroupName: {
    members: NewGroupContact[];
    draftName?: string;
    groupId?: string;
  };
  /** Dados do grupo (§26.5). `name`: o exibido no chat, até `chats/{g}` chegar. */
  GroupInfo: { groupId: string; name: string };
  /** Renomear grupo (screens.md §29.4). `name`: o atual, até `chats/{g}` chegar. */
  RenameGroup: { groupId: string; name: string };
  /** Adicionar membros (§29.5). */
  AddGroupMembers: { groupId: string };
  /**
   * Perfil do contato (screens.md §12.1). `name`: nome exibido na origem, só
   * como reserva; `from: 'chat'` faz "Enviar mensagem" voltar ao mesmo chat.
   * `from: 'requests'` (§12.11.3): aberto de Pedidos, com os estados de
   * pedido; `name` e `email` são os copiados no pedido.
   */
  ContactProfile: {
    contactId: string;
    name: string;
    from?: 'chat' | 'requests';
    email?: string;
  };
  /**
   * Visualizador de imagem (components.md, ImageViewer). A imagem vem da
   * memória da sessão, nunca pela rota; o resto é o que a tela exibe.
   * `authorName`: o nome do outro participante, usado quando não é minha.
   */
  ImageViewer: {
    chatId: string;
    messageId: string;
    caption: string;
    isMine: boolean;
    authorName: string;
    createdAt: number;
  };
};

/** Contato escolhido no Novo grupo (nome exibido na hora da escolha). */
export type NewGroupContact = { uid: string; name: string };

export type HomeTabParamList = {
  /** Novidades: 1ª aba e tela inicial (STEP-SOC-11, BR-SOC-017). */
  Feed: undefined;
  Contacts: undefined;
  Requests: { segment?: RequestsSegment } | undefined;
  /**
   * Volta com sucesso de Trocar senha (`passwordChanged`, FR-ACS-003) ou de
   * Editar perfil (`profileUpdated`, FR-PRF-001): a aba mostra o Snackbar.
   */
  Account: { passwordChanged?: boolean; profileUpdated?: boolean } | undefined;
};

/** Abas internas de Pedidos (screens.md §6). */
export type RequestsSegment = 'received' | 'sent';

export type RootScreenProps<K extends keyof RootStackParamList> =
  NativeStackScreenProps<RootStackParamList, K>;

/** Props de uma aba da Home, que também navega pelas rotas da pilha raiz. */
export type HomeTabScreenProps<K extends keyof HomeTabParamList> =
  CompositeScreenProps<
    BottomTabScreenProps<HomeTabParamList, K>,
    RootScreenProps<keyof RootStackParamList>
  >;

// Tipagem global para useNavigation() sem genéricos.
declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
