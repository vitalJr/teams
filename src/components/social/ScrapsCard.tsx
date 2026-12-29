import { StackActions, useNavigation } from '@react-navigation/native';
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useCurrentUser } from '../../hooks/useAuth';
import { useContacts } from '../../hooks/useContacts';
import { useNow } from '../../hooks/useNow';
import { usePublicProfiles } from '../../hooks/usePublicProfiles';
import { useScraps } from '../../hooks/useScraps';
import { useThemedStyles } from '../../hooks/useTheme';
import { formatSocialDate } from '../../lib/dates';
import {
  NO_SCRAPS_TEXT,
  SCRAP_PREVIEW_COUNT,
  SCRAPS_CARD_TITLE,
  scrapAccessibilityLabel,
  scrapAuthorDisplay,
  SEE_ALL_SCRAPS_LABEL,
  WRITE_SCRAP_LABEL,
} from '../../lib/scraps';
import { spacing, typography, type ColorTokens } from '../theme';
import { Button, InlineMessage } from '../ui';
import { SectionCard } from './SectionCard';
import { SocialItem } from './SocialItem';

export const RETRY_LABEL = 'Tentar de novo';

type ScrapsCardProps = {
  ownerUid: string;
  ownerName: string;
  isOwn: boolean;
};

/**
 * Cartão "Recados" do perfil (design social §5, SOC-02): os 2 mais recentes,
 * "Escrever recado" (só no perfil de um contato) e "Ver todos". A mesma
 * consulta da tela Recados: o RTDB a escuta uma vez só.
 */
export function ScrapsCard({ ownerUid, ownerName, isOwn }: ScrapsCardProps) {
  const styles = useThemedStyles(createStyles);
  const navigation = useNavigation();
  const { uid } = useCurrentUser();
  const { view } = useScraps(ownerUid);
  const now = useNow();
  const contacts = useContacts();
  const contactIds = useMemo(
    () =>
      new Set(
        contacts.status === 'ready'
          ? contacts.data.map(contact => contact.id)
          : [],
      ),
    [contacts],
  );
  const preview =
    view.status === 'ready' ? view.scraps.slice(0, SCRAP_PREVIEW_COUNT) : [];
  const people = usePublicProfiles(
    [...new Set(preview.map(scrap => scrap.authorUid))].filter(
      authorUid => authorUid === uid || contactIds.has(authorUid),
    ),
  );

  // Negado: o perfil inteiro troca de estado pelas outras escutas.
  if (view.status === 'loading' || view.status === 'denied') {
    return null;
  }
  const openScraps = (focusComposer: boolean) =>
    navigation.navigate('Scraps', {
      ownerUid,
      name: ownerName,
      focusComposer,
    });

  return (
    <SectionCard icon="chatbox-outline" title={SCRAPS_CARD_TITLE}>
      {view.status === 'error' ? (
        <InlineMessage
          tone="error"
          message={view.message}
          action={{ label: RETRY_LABEL, onPress: view.retry }}
        />
      ) : preview.length === 0 ? (
        <Text style={styles.empty}>{NO_SCRAPS_TEXT}</Text>
      ) : (
        preview.map(scrap => {
          const author = scrapAuthorDisplay(scrap, {
            myUid: uid,
            contactIds,
            people,
          });
          const dateText = formatSocialDate(scrap.createdAt, now);
          return (
            <SocialItem
              key={scrap.id}
              authorUid={scrap.authorUid}
              authorName={author.name}
              authorPhoto={author.photo}
              dateText={dateText}
              text={scrap.text}
              accessibilityLabel={scrapAccessibilityLabel(
                author.name,
                dateText,
                scrap.text,
              )}
              onPressAuthor={
                author.isContact
                  ? () =>
                      navigation.dispatch(
                        StackActions.push('ContactProfile', {
                          contactId: scrap.authorUid,
                          name: author.name,
                        }),
                      )
                  : undefined
              }
            />
          );
        })
      )}
      <View style={styles.actions}>
        {!isOwn && (
          <Button
            title={WRITE_SCRAP_LABEL}
            icon="create-outline"
            variant="tonal"
            size="sm"
            onPress={() => openScraps(true)}
          />
        )}
        <Button
          title={SEE_ALL_SCRAPS_LABEL}
          variant="text"
          size="sm"
          onPress={() => openScraps(false)}
        />
      </View>
    </SectionCard>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    empty: { ...typography.bodySmall, color: c.onSurfaceVariant },
    actions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: spacing.sm,
    },
  });
