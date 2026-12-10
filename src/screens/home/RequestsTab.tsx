import React, { useCallback } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '../../components/theme';
import {
  EmptyState,
  ErrorText,
  ListItem,
  listStyles,
  LoadingView,
} from '../../components/ui';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { useCurrentUser } from '../../hooks/useAuth';
import { useSubscription } from '../../hooks/useSubscription';
import type { ContactRequest } from '../../modules/contacts/contacts.schema';
import {
  acceptContactRequest,
  declineContactRequest,
  subscribeContactRequests,
} from '../../modules/contacts/contacts.service';

export function RequestsTab() {
  const user = useCurrentUser();
  const state = useSubscription(
    useCallback(
      (
        onData: (data: ContactRequest[]) => void,
        onError: (error: Error) => void,
      ) => subscribeContactRequests(user.uid, onData, onError),
      [user.uid],
    ),
  );
  const accept = useAsyncAction(acceptContactRequest);
  const decline = useAsyncAction(declineContactRequest);
  const isBusy = accept.isRunning || decline.isRunning;

  if (state.status === 'loading') {
    return <LoadingView />;
  }
  if (state.status === 'error') {
    return <ErrorText message={state.message} />;
  }

  return (
    <View style={styles.screen}>
      <ErrorText message={accept.error ?? decline.error} />
      <FlatList
        data={state.data}
        keyExtractor={item => item.id}
        contentContainerStyle={
          state.data.length === 0 ? listStyles.emptyContent : undefined
        }
        ListEmptyComponent={
          <EmptyState message="Nenhum pedido de contato pendente." />
        }
        renderItem={({ item }) => (
          <ListItem
            title={item.name}
            subtitle={item.email}
            right={
              <View style={styles.actions}>
                <SmallButton
                  label="Aceitar"
                  disabled={isBusy}
                  onPress={() => accept.run(item)}
                />
                <SmallButton
                  label="Recusar"
                  disabled={isBusy}
                  isOutline
                  onPress={() => decline.run(item.id)}
                />
              </View>
            }
          />
        )}
      />
    </View>
  );
}

type SmallButtonProps = {
  label: string;
  onPress: () => void;
  disabled: boolean;
  isOutline?: boolean;
};

function SmallButton({
  label,
  onPress,
  disabled,
  isOutline = false,
}: SmallButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.smallButton,
        isOutline && styles.smallButtonOutline,
        (pressed || disabled) && styles.pressed,
      ]}
    >
      <Text
        style={[
          styles.smallButtonText,
          isOutline && styles.smallButtonTextOutline,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  actions: { flexDirection: 'row', gap: spacing.xs },
  smallButton: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  smallButtonOutline: { backgroundColor: 'transparent' },
  smallButtonText: { color: colors.textOnPrimary, fontWeight: 'bold' },
  smallButtonTextOutline: { color: colors.primary },
  pressed: { opacity: 0.6 },
});
