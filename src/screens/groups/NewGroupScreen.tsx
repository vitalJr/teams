import React, { useLayoutEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { ContactPicker } from '../../components/groups/ContactPicker';
import { type ColorTokens } from '../../components/theme';
import {
  Button,
  ConnectionBanner,
  EmptyState,
  ErrorState,
  SkeletonList,
} from '../../components/ui';
import { useIsOffline } from '../../hooks/useConnection';
import { useNewGroupSelection } from '../../hooks/useNewGroupSelection';
import { useThemedStyles } from '../../hooks/useTheme';
import {
  canAdvance,
  MIN_SELECTED_CONTACTS,
  NOT_ENOUGH_CONTACTS,
  SELECTION_HINT,
  selectionHelpText,
} from '../../lib/new-group';
import { searchTerm } from '../../lib/search';
import type { RootScreenProps } from '../../navigation/types';

/** Novo grupo, passo 1: escolher de 2 a 19 contatos (screens.md §26.2, FR-GRP-001). */
export function NewGroupScreen({
  navigation,
  route,
}: RootScreenProps<'NewGroup'>) {
  const styles = useThemedStyles(createStyles);
  const isOffline = useIsOffline();
  const selection = useNewGroupSelection();
  const selectedCount = selection.selected.length;
  const isAdvanceEnabled = canAdvance(selectedCount);
  const { selectedContacts } = selection;

  useLayoutEffect(() => {
    const advance = () =>
      navigation.navigate('NewGroupName', {
        members: selectedContacts.map(contact => ({
          uid: contact.id,
          name: contact.name,
        })),
        draftName: route.params?.draftName,
        groupId: route.params?.groupId,
      });
    navigation.setOptions({
      headerRight: advanceButtonFor(isAdvanceEnabled, advance),
    });
  }, [navigation, route.params, selectedContacts, isAdvanceEnabled]);

  const term = searchTerm(selection.query);

  return (
    <View style={styles.screen}>
      <ConnectionBanner isVisible={isOffline} />
      {selection.status === 'loading' && <SkeletonList />}
      {selection.status === 'error' && (
        <ErrorState
          message={selection.errorMessage ?? ''}
          onRetry={selection.retry}
        />
      )}
      {selection.status === 'ready' &&
        selection.contactCount < MIN_SELECTED_CONTACTS && (
          <EmptyState
            icon="people-outline"
            title={NOT_ENOUGH_CONTACTS.title}
            description={NOT_ENOUGH_CONTACTS.description}
            action={{
              title: 'Adicionar contato',
              icon: 'person-add-outline',
              onPress: () => navigation.navigate('AddContact'),
            }}
          />
        )}
      {selection.status === 'ready' &&
        selection.contactCount >= MIN_SELECTED_CONTACTS && (
          <ContactPicker
            query={selection.query}
            onChangeQuery={selection.setQuery}
            searchTerm={term}
            helpText={selectionHelpText(selectedCount)}
            contacts={selection.filtered}
            selectedContacts={selectedContacts}
            selectedUids={selection.selected}
            onToggle={selection.toggle}
          />
        )}
    </View>
  );
}

/** "Avançar" no cabeçalho; desabilitado com menos de 2 (D26). */
function advanceButtonFor(isEnabled: boolean, onPress: () => void) {
  return () => (
    <Button
      title="Avançar"
      variant="text"
      size="sm"
      disabled={!isEnabled}
      accessibilityHint={isEnabled ? undefined : SELECTION_HINT}
      onPress={onPress}
    />
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
  });
