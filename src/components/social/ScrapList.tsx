import React, { useCallback, useRef, type ReactNode } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  View,
  type ListViewToken,
} from 'react-native';
import { useArrivedScraps } from '../../hooks/useArrivedScraps';
import { useThemedStyles } from '../../hooks/useTheme';
import {
  newScrapsPillText,
  NO_SCRAPS_TEXT,
  SEE_MORE_SCRAPS_LABEL,
  type Scrap,
  type ScrapAuthorDisplay,
} from '../../lib/scraps';
import { social } from '../socialTokens';
import { sizes, spacing, typography, type ColorTokens } from '../theme';
import { Button, InlineMessage } from '../ui';
import { NewItemsPill } from './NewItemsPill';
import { SocialItem } from './SocialItem';

type ScrapListProps = {
  scraps: readonly Scrap[];
  /** Entraram ao vivo (Meus recados): tag "Novo" e pílula. Vazio nas outras telas. */
  arrivedIds: ReadonlySet<string>;
  /** Acima da lista (campo de recado). */
  header?: ReactNode;
  authorOf: (scrap: Scrap) => ScrapAuthorDisplay;
  dateOf: (scrap: Scrap) => string;
  accessibilityLabelOf: (scrap: Scrap) => string;
  /** `undefined` = sem "…" neste recado. */
  menuFor: (scrap: Scrap) => (() => void) | undefined;
  /** "Denunciar" no leitor de tela; `undefined` = conteúdo meu (SOC-09). */
  reportFor?: (scrap: Scrap) => (() => void) | undefined;
  onPressAuthor: (scrap: Scrap, author: ScrapAuthorDisplay) => void;
  hasMore: boolean;
  isLoadingMore: boolean;
  loadMoreError: string | null;
  onLoadMore: () => void;
};

const VIEWABILITY = { itemVisiblePercentThreshold: 50 };

/**
 * Lista de recados num cartão, do mais novo para o mais antigo (D-SOC-6),
 * com "Ver mais recados" no fim. Recado novo no topo não faz a lista pular
 * quando ela está rolada: aparece a pílula (design social §4).
 */
export function ScrapList({
  scraps,
  arrivedIds,
  header,
  authorOf,
  dateOf,
  accessibilityLabelOf,
  menuFor,
  reportFor,
  onPressAuthor,
  hasMore,
  isLoadingMore,
  loadMoreError,
  onLoadMore,
}: ScrapListProps) {
  const styles = useThemedStyles(createStyles);
  const listRef = useRef<FlatList<Scrap>>(null);
  const authorNameOf = useCallback(
    (scrap: Scrap) => authorOf(scrap).name,
    [authorOf],
  );
  const { unseenCount, markVisible } = useArrivedScraps(
    scraps,
    arrivedIds,
    authorNameOf,
  );
  const handleViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ListViewToken[] }) =>
      markVisible(viewableItems.map(token => token.key)),
  ).current;
  const lastIndex = scraps.length - 1;
  const hasFooter = hasMore || loadMoreError !== null;

  return (
    <View style={styles.screen}>
      <FlatList
        ref={listRef}
        data={scraps}
        keyExtractor={scrap => scrap.id}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        // Item novo no topo: a lista rolada fica onde está (design social §4).
        maintainVisibleContentPosition={{
          minIndexForVisible: 0,
          autoscrollToTopThreshold: spacing.md,
        }}
        onViewableItemsChanged={handleViewableItemsChanged}
        viewabilityConfig={VIEWABILITY}
        ListHeaderComponent={
          header === undefined ? undefined : (
            <View style={styles.header}>{header}</View>
          )
        }
        ListEmptyComponent={
          <View style={[styles.cardSegment, styles.cardTop, styles.cardBottom]}>
            <Text style={styles.empty}>{NO_SCRAPS_TEXT}</Text>
          </View>
        }
        renderItem={({ item: scrap, index }) => {
          const author = authorOf(scrap);
          return (
            <View
              style={[
                styles.cardSegment,
                index === 0 && styles.cardTop,
                index === lastIndex && !hasFooter && styles.cardBottom,
              ]}
            >
              {index > 0 && <View style={styles.divider} />}
              <SocialItem
                authorUid={scrap.authorUid}
                authorName={author.name}
                authorPhoto={author.photo}
                dateText={dateOf(scrap)}
                text={scrap.text}
                accessibilityLabel={accessibilityLabelOf(scrap)}
                isNew={arrivedIds.has(scrap.id)}
                onPressAuthor={
                  author.isContact
                    ? () => onPressAuthor(scrap, author)
                    : undefined
                }
                onOpenMenu={menuFor(scrap)}
                onReport={reportFor?.(scrap)}
              />
            </View>
          );
        }}
        ListFooterComponent={
          scraps.length > 0 && hasFooter ? (
            <View style={[styles.cardSegment, styles.cardBottom, styles.footer]}>
              <InlineMessage tone="error" message={loadMoreError} />
              <Button
                title={SEE_MORE_SCRAPS_LABEL}
                variant="text"
                isLoading={isLoadingMore}
                onPress={onLoadMore}
              />
            </View>
          ) : undefined
        }
      />
      {unseenCount > 0 && (
        <View style={styles.pill} pointerEvents="box-none">
          <NewItemsPill
            label={newScrapsPillText(unseenCount)}
            onPress={() =>
              listRef.current?.scrollToOffset({ offset: 0, animated: true })
            }
          />
        </View>
      )}
    </View>
  );
}

// O divisor começa depois do avatar, como no ListItem.
const TEXT_INSET = sizes.avatar.md + spacing.ms;

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    // Tablet: coluna centralizada, como o perfil (screens.md §12.7).
    content: {
      width: '100%',
      maxWidth: sizes.formMaxWidth,
      alignSelf: 'center',
      paddingTop: spacing.md,
      paddingBottom: spacing.lg,
    },
    header: { marginBottom: social.card.gap },
    cardSegment: {
      marginHorizontal: social.card.marginHorizontal,
      paddingHorizontal: social.card.paddingHorizontal,
      backgroundColor: c.surface,
      borderLeftWidth: StyleSheet.hairlineWidth,
      borderRightWidth: StyleSheet.hairlineWidth,
      borderColor: c.outlineVariant,
    },
    cardTop: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopLeftRadius: social.card.radius,
      borderTopRightRadius: social.card.radius,
      paddingTop: spacing.xs,
    },
    cardBottom: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomLeftRadius: social.card.radius,
      borderBottomRightRadius: social.card.radius,
      paddingBottom: spacing.xs,
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      marginLeft: TEXT_INSET,
      backgroundColor: c.outlineVariant,
    },
    footer: { gap: spacing.sm, paddingBottom: spacing.sm },
    empty: {
      ...typography.bodySmall,
      color: c.onSurfaceVariant,
      paddingVertical: spacing.md,
    },
    pill: {
      position: 'absolute',
      top: social.card.gap,
      left: 0,
      right: 0,
      alignItems: 'center',
    },
  });
