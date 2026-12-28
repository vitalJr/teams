import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useThemedStyles } from '../../hooks/useTheme';
import { spacing, typography, type ColorTokens } from '../theme';
import { EmptyState, SearchField } from '../ui';
import { SelectableListItem } from './SelectableListItem';
import { SelectedChips } from './SelectedChips';

export type PickableContact = {
  id: string;
  name: string;
  email: string;
  photo?: string;
};

type ContactPickerProps = {
  query: string;
  onChangeQuery: (query: string) => void;
  /** Termo exibido na busca sem resultado. */
  searchTerm: string;
  /** Linha de ajuda, anunciada ao mudar ("{n} de {k} selecionados"). */
  helpText: string;
  /** Aviso fixo abaixo da ajuda (Adicionar membros, §29.5). */
  notice?: string;
  contacts: readonly PickableContact[];
  selectedContacts: readonly PickableContact[];
  selectedUids: readonly string[];
  onToggle: (contactUid: string) => void;
};

/**
 * Busca, ajuda, chips e lista de contatos com seleção (screens.md §26.2),
 * usada no Novo grupo e em Adicionar membros (§29.5, D54).
 */
export function ContactPicker({
  query,
  onChangeQuery,
  searchTerm,
  helpText,
  notice,
  contacts,
  selectedContacts,
  selectedUids,
  onToggle,
}: ContactPickerProps) {
  const styles = useThemedStyles(createStyles);
  return (
    <>
      <View style={styles.top}>
        <SearchField
          label="Buscar contatos"
          value={query}
          onChangeText={onChangeQuery}
        />
        <Text accessibilityLiveRegion="polite" style={styles.help}>
          {helpText}
        </Text>
        {notice !== undefined && <Text style={styles.notice}>{notice}</Text>}
      </View>
      {selectedContacts.length > 0 && (
        <SelectedChips
          people={selectedContacts.map(contact => ({
            uid: contact.id,
            name: contact.name,
            photo: contact.photo,
          }))}
          onRemove={onToggle}
        />
      )}
      <FlatList
        data={contacts}
        keyExtractor={contact => contact.id}
        extraData={selectedUids}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        renderItem={({ item: contact }) => (
          <SelectableListItem
            uid={contact.id}
            name={contact.name}
            email={contact.email}
            photo={contact.photo}
            isSelected={selectedUids.includes(contact.id)}
            onToggle={() => onToggle(contact.id)}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            isScrollable={false}
            icon="search-outline"
            title={`Nenhum contato encontrado para "${searchTerm}".`}
          />
        }
      />
    </>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    top: {
      gap: spacing.sm,
      paddingHorizontal: spacing.md,
      paddingBottom: spacing.sm,
      backgroundColor: c.surface,
    },
    help: { ...typography.bodySmall, color: c.onSurfaceVariant },
    notice: { ...typography.caption, color: c.onSurfaceVariant },
    list: { flexGrow: 1 },
  });
