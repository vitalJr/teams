import { StackActions, useNavigation } from '@react-navigation/native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAuthorDisplay } from '../../hooks/useAuthorDisplay';
import { useNow } from '../../hooks/useNow';
import {
  useApprovedTestimonials,
  useMyPendingTestimonials,
  useMyTestimonialFor,
} from '../../hooks/useTestimonials';
import { useThemedStyles } from '../../hooks/useTheme';
import { formatSocialDate } from '../../lib/dates';
import {
  EDIT_MY_TESTIMONIAL_LABEL,
  NO_TESTIMONIALS_TEXT,
  pendingTagText,
  SEE_ALL_TESTIMONIALS_LABEL,
  TESTIMONIALS_CARD_TITLE,
  WRITE_TESTIMONIAL_LABEL,
} from '../../lib/testimonials';
import { spacing, typography, type ColorTokens } from '../theme';
import { Button, InlineMessage } from '../ui';
import { RETRY_LABEL, SectionCard } from './SectionCard';
import { StatusTag } from './StatusTag';
import { TestimonialItem } from './TestimonialItem';

type TestimonialsCardProps = {
  ownerUid: string;
  ownerName: string;
  isOwn: boolean;
};

/**
 * Cartão "Depoimentos" do perfil (design social §5 SOC-03): o aprovado mais
 * recente em citação, "Escrever" ou "Editar meu depoimento" (contato) e "Ver
 * todos". No meu perfil, "{n} pendentes" ao lado do título.
 */
export function TestimonialsCard({
  ownerUid,
  ownerName,
  isOwn,
}: TestimonialsCardProps) {
  const styles = useThemedStyles(createStyles);
  const navigation = useNavigation();
  const approvedView = useApprovedTestimonials(ownerUid);
  const pendingView = useMyPendingTestimonials();
  const mine = useMyTestimonialFor(ownerUid, !isOwn);
  const latest =
    approvedView.status === 'ready' ? approvedView.approved.slice(0, 1) : [];
  const authorOf = useAuthorDisplay(latest);
  const now = useNow();

  // Negado: o perfil inteiro troca de estado pelas outras escutas.
  if (approvedView.status === 'loading' || approvedView.status === 'denied') {
    return null;
  }
  const pendingCount =
    isOwn && pendingView.status === 'ready' ? pendingView.pending.length : 0;
  const hasMine = mine.status === 'ready' && mine.data.state !== 'none';
  const openList = () =>
    navigation.navigate('Testimonials', {
      ownerUid,
      name: ownerName,
      segment: pendingCount > 0 ? 'pending' : 'approved',
    });

  return (
    <SectionCard
      icon="chatbox-ellipses-outline"
      title={TESTIMONIALS_CARD_TITLE}
      extra={
        pendingCount > 0 ? (
          <StatusTag label={pendingTagText(pendingCount)} tone="warning" />
        ) : undefined
      }
    >
      {approvedView.status === 'error' ? (
        <InlineMessage
          tone="error"
          message={approvedView.message}
          action={{ label: RETRY_LABEL, onPress: approvedView.retry }}
        />
      ) : latest.length === 0 ? (
        <Text style={styles.empty}>{NO_TESTIMONIALS_TEXT}</Text>
      ) : (
        latest.map(testimonial => {
          const author = authorOf(testimonial);
          return (
            <TestimonialItem
              key={testimonial.authorUid}
              authorUid={testimonial.authorUid}
              authorName={author.name}
              authorPhoto={author.photo}
              dateText={formatSocialDate(testimonial.updatedAt, now)}
              text={testimonial.text}
              onPressAuthor={
                author.isContact
                  ? () =>
                      navigation.dispatch(
                        StackActions.push('ContactProfile', {
                          contactId: testimonial.authorUid,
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
            title={hasMine ? EDIT_MY_TESTIMONIAL_LABEL : WRITE_TESTIMONIAL_LABEL}
            icon="create-outline"
            variant="tonal"
            size="sm"
            onPress={() =>
              navigation.navigate('TestimonialForm', {
                ownerUid,
                name: ownerName,
              })
            }
          />
        )}
        <Button
          title={SEE_ALL_TESTIMONIALS_LABEL}
          variant="text"
          size="sm"
          onPress={openList}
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
