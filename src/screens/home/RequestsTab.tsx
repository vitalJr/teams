import React from 'react';
import { StyleSheet, View } from 'react-native';
import { spacing } from '../../components/theme';
import {
  ErrorText,
  ListItem,
  SmallButton,
  SubscriptionList,
} from '../../components/ui';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { useContactRequests } from '../../hooks/useContactRequests';
import {
  acceptContactRequest,
  declineContactRequest,
} from '../../modules/contacts/contacts.service';

export function RequestsTab() {
  const requests = useContactRequests();
  const accept = useAsyncAction(acceptContactRequest);
  const decline = useAsyncAction(declineContactRequest);
  const isBusy = accept.isRunning || decline.isRunning;

  return (
    <View style={styles.screen}>
      <ErrorText message={accept.error ?? decline.error} />
      <SubscriptionList
        state={requests}
        emptyMessage="Nenhum pedido de contato pendente."
        renderItem={request => (
          <ListItem
            title={request.name}
            subtitle={request.email}
            right={
              <View style={styles.actions}>
                <SmallButton
                  label="Aceitar"
                  disabled={isBusy}
                  onPress={() => accept.run(request)}
                />
                <SmallButton
                  label="Recusar"
                  disabled={isBusy}
                  isOutline
                  onPress={() => decline.run(request.id)}
                />
              </View>
            }
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  actions: { flexDirection: 'row', gap: spacing.xs },
});
