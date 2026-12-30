import React, { useCallback, useLayoutEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { ProfileNote } from '../../components/contacts/ProfileNote';
import { SocialProfileSkeleton } from '../../components/social/SocialProfileSkeleton';
import { TestimonialItem } from '../../components/social/TestimonialItem';
import { social } from '../../components/socialTokens';
import { sizes, spacing, typography, type ColorTokens } from '../../components/theme';
import {
  ActionSheet,
  Button,
  ConnectionBanner,
  ErrorState,
  InlineMessage,
  SegmentedControl,
  type ActionSheetItem,
} from '../../components/ui';
import { useCurrentUser } from '../../hooks/useAuth';
import { useAuthorDisplay } from '../../hooks/useAuthorDisplay';
import { useIsOffline } from '../../hooks/useConnection';
import { useContacts } from '../../hooks/useContacts';
import { useDeletedUser } from '../../hooks/useDeletedUsers';
import { useNow } from '../../hooks/useNow';
import { usePublicProfiles } from '../../hooks/usePublicProfiles';
import { useReportItem } from '../../hooks/useReportItem';
import {
  useApproveTestimonial,
  useDeleteTestimonial,
} from '../../hooks/useTestimonialActions';
import {
  useApprovedTestimonials,
  useMyPendingTestimonials,
  useMyTestimonialFor,
  useTestimonialArrivalAnnouncement,
} from '../../hooks/useTestimonials';
import { useThemedStyles } from '../../hooks/useTheme';
import { NOT_CONTACTS_MESSAGE } from '../../lib/contact-profile';
import { formatSocialDate } from '../../lib/dates';
import { ACCOUNT_DELETED_MESSAGE } from '../../lib/deleted-users';
import { testimonialReportTarget } from '../../lib/reports';
import {
  APPROVE_LABEL,
  APPROVED_SEGMENT_LABEL,
  awaitingApprovalText,
  DELETE_LABEL,
  DELETE_TESTIMONIAL_LABEL,
  EDIT_MY_TESTIMONIAL_LABEL,
  EDIT_TESTIMONIAL_TITLE,
  MY_TESTIMONIALS_TITLE,
  NO_PENDING_TEXT,
  NO_TESTIMONIALS_TEXT,
  OWN_AUTHOR_LABEL,
  pendingSegmentLabel,
  testimonialsTitle,
  WRITE_TESTIMONIAL_LABEL,
  type ApprovedTestimonial,
  type PendingTestimonial,
  type TestimonialsSegment,
} from '../../lib/testimonials';
import type { RootScreenProps } from '../../navigation/types';

type ScreenProps = RootScreenProps<'Testimonials'>;
/** Depoimento de outra pessoa com o "…" aberto; `isPending`: só "Denunciar". */
type TestimonialMenu = {
  authorUid: string;
  authorName: string;
  text: string;
  isPending: boolean;
};

const NO_ARRIVALS: ReadonlySet<string> = new Set();

/**
 * "Meus depoimentos" (Aprovados | Pendentes) e "Depoimentos de {nome}"
 * (FR-SOC-005, FR-SOC-006, design social §5 SOC-03). Perda de acesso com a
 * tela aberta mostra o mesmo estado do perfil (FR-SOC-002).
 */
export function TestimonialsScreen({ navigation, route }: ScreenProps) {
  const styles = useThemedStyles(createStyles);
  const { uid } = useCurrentUser();
  const { ownerUid, name: openedWith } = route.params;
  const isOwn = ownerUid === uid;
  const isOffline = useIsOffline();
  const isOwnerDeleted = useDeletedUser(ownerUid, { isLive: !isOwn });
  const contacts = useContacts();
  const isFormerContact =
    !isOwn &&
    contacts.status === 'ready' &&
    !contacts.data.some(contact => contact.id === ownerUid);
  const ownerName =
    usePublicProfiles([ownerUid]).get(ownerUid)?.name ?? openedWith;
  const openProfile = (authorUid: string, name: string) =>
    navigation.push('ContactProfile', { contactId: authorUid, name });

  useLayoutEffect(() => {
    navigation.setOptions({
      title: isOwn ? MY_TESTIMONIALS_TITLE : testimonialsTitle(ownerName),
    });
  }, [navigation, isOwn, ownerName]);

  let body: React.ReactNode;
  if (isOwn) {
    body = (
      <MyTestimonials
        initialSegment={route.params.segment ?? 'approved'}
        onOpenProfile={openProfile}
      />
    );
  } else if (isOwnerDeleted) {
    body = <AccessNote icon="person-outline" message={ACCOUNT_DELETED_MESSAGE} />;
  } else if (isFormerContact) {
    body = (
      <AccessNote icon="person-remove-outline" message={NOT_CONTACTS_MESSAGE} />
    );
  } else {
    body = (
      <ContactTestimonials
        ownerUid={ownerUid}
        ownerName={ownerName}
        onOpenProfile={openProfile}
        onOpenForm={() =>
          navigation.navigate('TestimonialForm', { ownerUid, name: ownerName })
        }
      />
    );
  }

  return (
    <View style={styles.screen}>
      <ConnectionBanner isVisible={isOffline} />
      {body}
    </View>
  );
}

function AccessNote({
  icon,
  message,
}: {
  icon: 'person-outline' | 'person-remove-outline';
  message: string;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.note} accessibilityLiveRegion="polite">
      <ProfileNote icon={icon} message={message} />
    </View>
  );
}

/** Meus depoimentos: Aprovados com "…" → "Apagar depoimento"; Pendentes com "Aprovar" e "Apagar". */
function MyTestimonials({
  initialSegment,
  onOpenProfile,
}: {
  initialSegment: TestimonialsSegment;
  onOpenProfile: (authorUid: string, name: string) => void;
}) {
  const styles = useThemedStyles(createStyles);
  const { uid } = useCurrentUser();
  const [segment, setSegment] = useState<TestimonialsSegment>(initialSegment);
  const pendingView = useMyPendingTestimonials();
  const approvedView = useApprovedTestimonials(uid);
  const { approve, approvingId } = useApproveTestimonial();
  const requestDelete = useDeleteTestimonial(uid);
  const reportItem = useReportItem();
  const [menuTestimonial, setMenuTestimonial] = useState<TestimonialMenu | null>(null);
  const pending = pendingView.status === 'ready' ? pendingView.pending : [];
  const approved = approvedView.status === 'ready' ? approvedView.approved : [];
  const authorOf = useAuthorDisplay([...pending, ...approved]);
  const now = useNow();
  useTestimonialArrivalAnnouncement(
    pending,
    pendingView.status === 'ready' ? pendingView.arrivedIds : NO_ARRIVALS,
    useCallback(
      (testimonial: PendingTestimonial) => authorOf(testimonial).name,
      [authorOf],
    ),
  );

  const segments = [
    { key: 'approved' as const, label: APPROVED_SEGMENT_LABEL },
    { key: 'pending' as const, label: pendingSegmentLabel(pending.length) },
  ];
  const view = segment === 'pending' ? pendingView : approvedView;

  let list: React.ReactNode;
  if (view.status === 'loading' || view.status === 'denied') {
    list = <SocialProfileSkeleton />;
  } else if (view.status === 'error') {
    list = <ErrorState message={view.message} onRetry={view.retry} />;
  } else if (segment === 'pending') {
    list = (
      <TestimonialList
        items={pending}
        emptyText={NO_PENDING_TEXT}
        renderItem={(testimonial: PendingTestimonial) => {
          const author = authorOf(testimonial);
          return (
            <TestimonialItem
              authorUid={testimonial.authorUid}
              authorName={author.name}
              authorPhoto={author.photo}
              dateText={formatSocialDate(testimonial.updatedAt, now)}
              text={testimonial.text}
              isEdited={testimonial.wasApproved}
              isNew={
                pendingView.status === 'ready' &&
                pendingView.arrivedIds.has(testimonial.authorUid)
              }
              onPressAuthor={
                author.isContact
                  ? () => onOpenProfile(testimonial.authorUid, author.name)
                  : undefined
              }
              onOpenMenu={() =>
                setMenuTestimonial({
                  authorUid: testimonial.authorUid,
                  authorName: author.name,
                  text: testimonial.text,
                  isPending: true,
                })
              }
              onReport={
                reportItem(testimonialReportTarget(testimonial, uid, author.name)).onPress
              }
              actions={
                <>
                  <Button
                    title={APPROVE_LABEL}
                    icon="checkmark"
                    variant="tonal"
                    size="sm"
                    isLoading={approvingId === testimonial.authorUid}
                    accessibilityLabel={`${APPROVE_LABEL} depoimento de ${author.name}`}
                    onPress={() => {
                      approve(testimonial).catch(error => console.error(error));
                    }}
                  />
                  <Button
                    title={DELETE_LABEL}
                    variant="text"
                    size="sm"
                    isDestructive
                    accessibilityLabel={`${DELETE_LABEL} depoimento de ${author.name}`}
                    onPress={() =>
                      requestDelete({
                        authorUid: testimonial.authorUid,
                        authorName: author.name,
                      })
                    }
                  />
                </>
              }
            />
          );
        }}
      />
    );
  } else {
    list = (
      <TestimonialList
        items={approved}
        emptyText={NO_TESTIMONIALS_TEXT}
        renderItem={(testimonial: ApprovedTestimonial) => {
          const author = authorOf(testimonial);
          return (
            <TestimonialItem
              authorUid={testimonial.authorUid}
              authorName={author.name}
              authorPhoto={author.photo}
              dateText={formatSocialDate(testimonial.updatedAt, now)}
              text={testimonial.text}
              onPressAuthor={
                author.isContact
                  ? () => onOpenProfile(testimonial.authorUid, author.name)
                  : undefined
              }
              onOpenMenu={() =>
                setMenuTestimonial({
                  authorUid: testimonial.authorUid,
                  authorName: author.name,
                  text: testimonial.text,
                  isPending: false,
                })
              }
              onReport={
                reportItem(testimonialReportTarget(testimonial, uid, author.name)).onPress
              }
            />
          );
        }}
      />
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.segments}>
        <SegmentedControl
          segments={segments}
          selectedKey={segment}
          onChange={setSegment}
        />
      </View>
      {list}
      <ActionSheet
        isVisible={menuTestimonial !== null}
        items={
          menuTestimonial === null
            ? []
            : [
                // O pendente já tem "Aprovar" e "Apagar" na linha.
                ...(menuTestimonial.isPending
                  ? []
                  : [
                      {
                        label: DELETE_TESTIMONIAL_LABEL,
                        icon: 'trash-outline' as const,
                        isDestructive: true,
                        onPress: () => requestDelete(menuTestimonial),
                      },
                    ]),
                reportItem(
                  testimonialReportTarget(menuTestimonial, uid, menuTestimonial.authorName),
                ),
              ]
        }
        onClose={() => setMenuTestimonial(null)}
      />
    </View>
  );
}

/**
 * Depoimentos de {nome}: o meu no topo (pendente com "Aguardando aprovação"),
 * depois os aprovados, e "Escrever" ou "Editar meu depoimento" no fim.
 */
function ContactTestimonials({
  ownerUid,
  ownerName,
  onOpenProfile,
  onOpenForm,
}: {
  ownerUid: string;
  ownerName: string;
  onOpenProfile: (authorUid: string, name: string) => void;
  onOpenForm: () => void;
}) {
  const styles = useThemedStyles(createStyles);
  const { uid } = useCurrentUser();
  const approvedView = useApprovedTestimonials(ownerUid);
  const mine = useMyTestimonialFor(ownerUid);
  const requestDelete = useDeleteTestimonial(ownerUid);
  const reportItem = useReportItem();
  // "…" aberto: no meu depoimento (`'mine'`) ou no de outra pessoa.
  const [menu, setMenu] = useState<'mine' | TestimonialMenu | null>(null);
  const approved = approvedView.status === 'ready' ? approvedView.approved : [];
  const authorOf = useAuthorDisplay(approved);
  const now = useNow();

  if (approvedView.status === 'loading' || mine.status === 'loading') {
    return <SocialProfileSkeleton />;
  }
  if (approvedView.status === 'error') {
    return <ErrorState message={approvedView.message} onRetry={approvedView.retry} />;
  }
  if (mine.status === 'error') {
    return <ErrorState message={mine.message} onRetry={mine.retry} />;
  }
  if (approvedView.status === 'denied') {
    return (
      <AccessNote icon="person-remove-outline" message={NOT_CONTACTS_MESSAGE} />
    );
  }

  const myTestimonial = mine.data;
  const myPending =
    myTestimonial.state === 'pending' ? myTestimonial.testimonial : null;
  const hasMine = myTestimonial.state !== 'none';
  const myMenuItems: ActionSheetItem[] = [
    {
      label: EDIT_TESTIMONIAL_TITLE,
      icon: 'create-outline',
      onPress: onOpenForm,
    },
    {
      label: DELETE_TESTIMONIAL_LABEL,
      icon: 'trash-outline',
      isDestructive: true,
      onPress: () => requestDelete({ authorUid: uid, authorName: OWN_AUTHOR_LABEL }),
    },
  ];
  const items: (PendingTestimonial | ApprovedTestimonial)[] = [
    ...(myPending === null ? [] : [myPending]),
    ...approved,
  ];

  return (
    <>
      <TestimonialList
        items={items}
        emptyText={NO_TESTIMONIALS_TEXT}
        header={
          myPending === null ? undefined : (
            <View style={styles.headerCard}>
              <InlineMessage
                tone="warning"
                icon="time-outline"
                message={awaitingApprovalText(ownerName)}
              />
            </View>
          )
        }
        footer={
          <View style={styles.footerButton}>
            <Button
              title={hasMine ? EDIT_MY_TESTIMONIAL_LABEL : WRITE_TESTIMONIAL_LABEL}
              icon="create-outline"
              variant="tonal"
              onPress={onOpenForm}
            />
          </View>
        }
        renderItem={testimonial => {
          const isMine = testimonial.authorUid === uid;
          const author = isMine
            ? { name: OWN_AUTHOR_LABEL, photo: undefined, isContact: false }
            : authorOf(testimonial);
          return (
            <TestimonialItem
              authorUid={testimonial.authorUid}
              authorName={author.name}
              authorPhoto={author.photo}
              dateText={formatSocialDate(testimonial.updatedAt, now)}
              text={testimonial.text}
              isAwaitingApproval={isMine && myPending !== null}
              onPressAuthor={
                author.isContact
                  ? () => onOpenProfile(testimonial.authorUid, author.name)
                  : undefined
              }
              onOpenMenu={
                isMine
                  ? () => setMenu('mine')
                  : () =>
                      setMenu({
                        authorUid: testimonial.authorUid,
                        authorName: author.name,
                        text: testimonial.text,
                        isPending: false,
                      })
              }
              onReport={
                isMine
                  ? undefined
                  : reportItem(testimonialReportTarget(testimonial, ownerUid, author.name))
                      .onPress
              }
            />
          );
        }}
      />
      <ActionSheet
        isVisible={menu !== null}
        items={
          menu === null
            ? []
            : menu === 'mine'
              ? myMenuItems
              : [reportItem(testimonialReportTarget(menu, ownerUid, menu.authorName))]
        }
        onClose={() => setMenu(null)}
      />
    </>
  );
}

/** Lista num cartão, com cabeçalho e rodapé opcionais. */
function TestimonialList<T extends { authorUid: string }>({
  items,
  emptyText,
  renderItem,
  header,
  footer,
}: {
  items: readonly T[];
  emptyText: string;
  renderItem: (item: T) => React.ReactElement;
  header?: React.ReactElement;
  footer?: React.ReactElement;
}) {
  const styles = useThemedStyles(createStyles);
  const lastIndex = items.length - 1;
  return (
    <FlatList
      data={items}
      keyExtractor={item => item.authorUid}
      contentContainerStyle={styles.content}
      ListHeaderComponent={header}
      ListFooterComponent={footer}
      ListEmptyComponent={
        <View style={[styles.cardSegment, styles.cardTop, styles.cardBottom]}>
          <Text style={styles.empty}>{emptyText}</Text>
        </View>
      }
      renderItem={({ item, index }) => (
        <View
          style={[
            styles.cardSegment,
            index === 0 && styles.cardTop,
            index === lastIndex && styles.cardBottom,
          ]}
        >
          {index > 0 && <View style={styles.divider} />}
          {renderItem(item)}
        </View>
      )}
    />
  );
}

// O divisor começa depois do avatar, como no ListItem.
const TEXT_INSET = sizes.avatar.md + spacing.ms;

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    note: { padding: spacing.md },
    segments: {
      padding: spacing.md,
      backgroundColor: c.surface,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.outlineVariant,
    },
    content: {
      width: '100%',
      maxWidth: sizes.formMaxWidth,
      alignSelf: 'center',
      paddingTop: spacing.md,
      paddingBottom: spacing.lg,
    },
    headerCard: {
      marginHorizontal: social.card.marginHorizontal,
      marginBottom: social.card.gap,
    },
    footerButton: {
      marginHorizontal: social.card.marginHorizontal,
      marginTop: social.card.gap,
    },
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
    empty: {
      ...typography.bodySmall,
      color: c.onSurfaceVariant,
      paddingVertical: spacing.md,
    },
  });
