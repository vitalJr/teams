import React, { useCallback, useLayoutEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AccessNote } from '../../components/social/AccessNote';
import { InlineComposer } from '../../components/social/InlineComposer';
import { ScrapList } from '../../components/social/ScrapList';
import { SocialProfileSkeleton } from '../../components/social/SocialProfileSkeleton';
import type { ColorTokens } from '../../components/theme';
import {
  ActionSheet,
  ConnectionBanner,
  ErrorState,
  type ActionSheetItem,
} from '../../components/ui';
import { useCurrentUser } from '../../hooks/useAuth';
import { useIsOffline } from '../../hooks/useConnection';
import { useContacts } from '../../hooks/useContacts';
import { useDeleteScrap } from '../../hooks/useDeleteScrap';
import { useBecameTrueWhileOpen } from '../../hooks/useBecameTrueWhileOpen';
import { useNow } from '../../hooks/useNow';
import { useOwnerAccess } from '../../hooks/useOwnerAccess';
import { usePublicProfiles } from '../../hooks/usePublicProfiles';
import { useReportItem } from '../../hooks/useReportItem';
import { useScraps } from '../../hooks/useScraps';
import { useSendScrap } from '../../hooks/useSendScrap';
import { useThemedStyles } from '../../hooks/useTheme';
import { NOT_CONTACTS_MESSAGE } from '../../lib/contact-profile';
import { formatSocialDate } from '../../lib/dates';
import { ACCOUNT_DELETED_MESSAGE } from '../../lib/deleted-users';
import { canReport, scrapReportTarget } from '../../lib/reports';
import {
  canDeleteScrap,
  canSendScrap,
  DELETE_SCRAP_LABEL,
  MY_SCRAPS_TITLE,
  SCRAP_MAX_LENGTH,
  scrapAccessibilityLabel,
  scrapAuthorDisplay,
  scrapCounterText,
  scrapPlaceholder,
  scrapsTitle,
  type Scrap,
  type ScrapAuthorDisplay,
} from '../../lib/scraps';
import type { RootScreenProps } from '../../navigation/types';

type ScreenProps = RootScreenProps<'Scraps'>;

const NO_ARRIVALS: ReadonlySet<string> = new Set();

/**
 * "Recados de {nome}" / "Meus recados" (FR-SOC-003, FR-SOC-004, design social
 * §5 SOC-02). Perda de acesso com a tela aberta mostra o mesmo estado do
 * perfil (FR-SOC-002).
 */
export function ScrapsScreen({ navigation, route }: ScreenProps) {
  const styles = useThemedStyles(createStyles);
  const { uid } = useCurrentUser();
  const { ownerUid, name: openedWith } = route.params;
  const isOwn = ownerUid === uid;
  const isOffline = useIsOffline();
  const {
    isOwnerDeleted,
    wasOwnerDeletedWhileOpen,
    isFormerContact,
    wasRemovedWhileOpen,
  } = useOwnerAccess(ownerUid, isOwn);
  const ownerName = usePublicProfiles([ownerUid]).get(ownerUid)?.name ?? openedWith;

  useLayoutEffect(() => {
    navigation.setOptions({
      title: isOwn ? MY_SCRAPS_TITLE : scrapsTitle(ownerName),
    });
  }, [navigation, isOwn, ownerName]);

  let body: React.ReactNode;
  if (isOwnerDeleted) {
    body = (
      <AccessNote
        icon="person-outline"
        message={ACCOUNT_DELETED_MESSAGE}
        isAnnounced={wasOwnerDeletedWhileOpen}
      />
    );
  } else if (isFormerContact) {
    body = (
      <AccessNote
        icon="person-remove-outline"
        message={NOT_CONTACTS_MESSAGE}
        isAnnounced={wasRemovedWhileOpen}
      />
    );
  } else {
    body = (
      <ScrapsBody
        ownerUid={ownerUid}
        ownerName={ownerName}
        isOwn={isOwn}
        focusComposer={route.params.focusComposer === true}
        onOpenProfile={(contactId, name) =>
          navigation.push('ContactProfile', { contactId, name })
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

function ScrapsBody({
  ownerUid,
  ownerName,
  isOwn,
  focusComposer,
  onOpenProfile,
}: {
  ownerUid: string;
  ownerName: string;
  isOwn: boolean;
  focusComposer: boolean;
  onOpenProfile: (contactId: string, name: string) => void;
}) {
  const { uid } = useCurrentUser();
  const { view, loadMore, removeLocally } = useScraps(ownerUid);
  const wasDeniedWhileOpen = useBecameTrueWhileOpen(
    view.status === 'loading' ? undefined : view.status === 'denied',
  );
  const requestDelete = useDeleteScrap(ownerUid, removeLocally);
  const reportItem = useReportItem();
  const [menuScrap, setMenuScrap] = useState<Scrap | null>(null);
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
  const scraps = view.status === 'ready' ? view.scraps : [];
  const people = usePublicProfiles(
    [...new Set(scraps.map(scrap => scrap.authorUid))].filter(
      authorUid => authorUid === uid || contactIds.has(authorUid),
    ),
  );
  const authorOf = useCallback(
    (scrap: Scrap) => scrapAuthorDisplay(scrap, { myUid: uid, contactIds, people }),
    [uid, contactIds, people],
  );
  const dateOf = (scrap: Scrap) => formatSocialDate(scrap.createdAt, now);

  if (view.status === 'loading') {
    return <SocialProfileSkeleton />;
  }
  if (view.status === 'error') {
    return <ErrorState message={view.message} onRetry={view.retry} />;
  }
  if (view.status === 'denied') {
    return (
      <AccessNote
        icon="person-remove-outline"
        message={NOT_CONTACTS_MESSAGE}
        isAnnounced={wasDeniedWhileOpen}
      />
    );
  }

  // Só o permitido (design social §4): "Apagar recado" e/ou "Denunciar" (SOC-09).
  const menuItems: ActionSheetItem[] = [];
  if (menuScrap !== null && canDeleteScrap(menuScrap, ownerUid, uid)) {
    menuItems.push({
      label: DELETE_SCRAP_LABEL,
      icon: 'trash-outline',
      isDestructive: true,
      onPress: () => requestDelete(menuScrap),
    });
  }
  if (menuScrap !== null && canReport(menuScrap.authorUid, uid)) {
    menuItems.push(
      reportItem(scrapReportTarget(menuScrap, ownerUid, authorOf(menuScrap).name)),
    );
  }

  return (
    <>
      <ScrapList
        scraps={view.scraps}
        arrivedIds={isOwn ? view.arrivedIds : NO_ARRIVALS}
        header={
          isOwn ? undefined : (
            <ScrapComposer
              ownerUid={ownerUid}
              ownerName={ownerName}
              autoFocus={focusComposer}
            />
          )
        }
        authorOf={authorOf}
        dateOf={dateOf}
        accessibilityLabelOf={scrap =>
          scrapAccessibilityLabel(authorOf(scrap).name, dateOf(scrap), scrap.text)
        }
        reportFor={scrap =>
          canReport(scrap.authorUid, uid)
            ? reportItem(scrapReportTarget(scrap, ownerUid, authorOf(scrap).name)).onPress
            : undefined
        }
        menuFor={scrap =>
          canDeleteScrap(scrap, ownerUid, uid) || canReport(scrap.authorUid, uid)
            ? () => setMenuScrap(scrap)
            : undefined
        }
        onPressAuthor={(scrap: Scrap, author: ScrapAuthorDisplay) =>
          onOpenProfile(scrap.authorUid, author.name)
        }
        hasMore={view.hasMore}
        isLoadingMore={view.isLoadingMore}
        loadMoreError={view.loadMoreError}
        onLoadMore={() => {
          loadMore().catch(error => console.error(error));
        }}
      />
      <ActionSheet
        isVisible={menuScrap !== null}
        items={menuItems}
        onClose={() => setMenuScrap(null)}
      />
    </>
  );
}

/** Campo do topo (não existe no meu perfil, S-SOC-1). O texto fica quando o envio falha. */
function ScrapComposer({
  ownerUid,
  ownerName,
  autoFocus,
}: {
  ownerUid: string;
  ownerName: string;
  autoFocus: boolean;
}) {
  const [text, setText] = useState('');
  const { send, isSending } = useSendScrap(ownerUid);

  return (
    <InlineComposer
      value={text}
      onChangeText={setText}
      placeholder={scrapPlaceholder(ownerName)}
      maxLength={SCRAP_MAX_LENGTH}
      counterText={scrapCounterText(text)}
      isAtLimit={text.length >= SCRAP_MAX_LENGTH}
      canSend={canSendScrap(text)}
      isSending={isSending}
      autoFocus={autoFocus}
      onSend={() => {
        send(text)
          .then(isSent => {
            if (isSent) {
              setText('');
            }
          })
          .catch(error => console.error(error));
      }}
    />
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
  });
