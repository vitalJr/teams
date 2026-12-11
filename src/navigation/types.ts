import type { NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

export type RootStackParamList = {
  Login: undefined;
  SignUp: undefined;
  ForgotPassword: undefined;
  CompleteProfile: undefined;
  ProfileError: undefined;
  Home: NavigatorScreenParams<HomeTabParamList> | undefined;
  AddContact: undefined;
  Chat: { contactId: string; name: string };
};

export type HomeTabParamList = {
  Conversations: undefined;
  Contacts: undefined;
  Requests: undefined;
  Account: undefined;
};

export type RootScreenProps<K extends keyof RootStackParamList> =
  NativeStackScreenProps<RootStackParamList, K>;

// Tipagem global para useNavigation() sem genéricos.
declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
