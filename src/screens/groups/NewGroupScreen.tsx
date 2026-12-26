import React, { useLayoutEffect } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SelectableListItem } from '../../components/groups/SelectableListItem';
import { SelectedChips } from '../../components/groups/SelectedChips';
import { spacing, typography, type ColorTokens } from '../../components/theme';
import {
  Button,
  ConnectionBanner,
  EmptyState,
  ErrorState,
  SearchField,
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
          <>
            <View style={styles.top}>
              <SearchField
                label="Buscar contatos"
                value={selection.query}
                onChangeText={selection.setQuery}
              />
              <Text accessibilityLiveRegion="polite" style={styles.help}>
                {selectionHelpText(selectedCount)}
              </Text>
            </View>
            {selectedCount > 0 && (
              <SelectedChips
                people={selectedContacts.map(contact => ({
                  uid: contact.id,
                  name: contact.name,
                  photo: contact.photo,
                }))}
                onRemove={selection.toggle}
              />
            )}
            <FlatList
              data={selection.filtered}
              keyExtractor={contact => contact.id}
              extraData={selection.selected}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.list}
              renderItem={({ item: contact }) => (
                <SelectableListItem
                  uid={contact.id}
                  name={contact.name}
                  email={contact.email}
                  photo={contact.photo}
                  isSelected={selection.selected.includes(contact.id)}
                  onToggle={() => selection.toggle(contact.id)}
                />
              )}
              ListEmptyComponent={
                <EmptyState
                  icon="search-outline"
                  title={`Nenhum contato encontrado para "${term}".`}
                />
              }
            />
          </>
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
    top: {
      gap: spacing.sm,
      paddingHorizontal: spacing.md,
      paddingBottom: spacing.sm,
      backgroundColor: c.surface,
    },
    help: { ...typography.bodySmall, color: c.onSurfaceVariant },
    list: { flexGrow: 1 },
  });
