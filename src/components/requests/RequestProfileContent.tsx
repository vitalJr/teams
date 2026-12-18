import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { useThemedStyles } from '../../hooks/useTheme';
import {
  REQUEST_NOT_PENDING_MESSAGE,
  type RequestProfileDetails,
} from '../../lib/request-profile';
import { ProfileNote } from '../contacts/ProfileNote';
import { sizes, spacing, type ColorTokens } from '../theme';
import { Button, ProfileHeader, SettingsGroup, SettingsRow } from '../ui';

type RequestProfileContentProps = {
  uid: string;
  details: RequestProfileDetails;
  view: 'received' | 'sent' | 'notPending';
  /** Ação em andamento: a dela fica ocupada e as outras desabilitadas. */
  action: 'accept' | 'decline' | 'cancel' | 'block' | undefined;
  /** Liga a região viva (Android) só depois de mostrar um pedido (§12.11.7). */
  announcesChanges: boolean;
  onAccept: () => void;
  onDecline: () => void;
  onBlock: () => void;
  onCancel: () => void;
};

/** Corpo do perfil aberto por um pedido: recebido, enviado ou não pendente (screens.md §12.11.2). */
export function RequestProfileContent({
  uid,
  details,
  view,
  action,
  announcesChanges,
  onAccept,
  onDecline,
  onBlock,
  onCancel,
}: RequestProfileContentProps) {
  const styles = useThemedStyles(createStyles);
  const isActing = action !== undefined;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <ProfileHeader
        name={details.name}
        uid={uid}
        subtitle={details.email}
        photo={details.photo}
        action={
          // O mesmo contêiner em todos os estados: a troca ao vivo é lida no Android.
          <View accessibilityLiveRegion={announcesChanges ? 'polite' : 'none'}>
            {view === 'received' && (
              <DecisionButtons
                name={details.name}
                action={action}
                onAccept={onAccept}
                onDecline={onDecline}
              />
            )}
            {view === 'notPending' && (
              <ProfileNote
                icon="mail-outline"
                message={REQUEST_NOT_PENDING_MESSAGE}
              />
            )}
          </View>
        }
      />
      {view === 'received' && (
        <SettingsGroup>
          <SettingsRow
            icon="ban-outline"
            title={`Bloquear ${details.name}`}
            isDestructive
            disabled={isActing}
            onPress={onBlock}
          />
        </SettingsGroup>
      )}
      {view === 'sent' && (
        <SettingsGroup>
          <SettingsRow
            icon="close-outline"
            title="Cancelar pedido"
            accessibilityLabel={`Cancelar pedido para ${details.name}`}
            isDestructive
            disabled={isActing}
            onPress={onCancel}
          />
        </SettingsGroup>
      )}
    </ScrollView>
  );
}

type DecisionButtonsProps = {
  name: string;
  action: RequestProfileContentProps['action'];
  onAccept: () => void;
  onDecline: () => void;
};

/**
 * "Aceitar" e "Recusar" lado a lado, com a mesma largura mínima (a do maior);
 * com fonte grande, um embaixo do outro (§12.11.2 e §12.11.6).
 */
function DecisionButtons({
  name,
  action,
  onAccept,
  onDecline,
}: DecisionButtonsProps) {
  const styles = useThemedStyles(createStyles);
  const [widestButton, setWidestButton] = useState(0);
  const isActing = action !== undefined;

  const measure = (event: LayoutChangeEvent) => {
    const { width } = event.nativeEvent.layout;
    setWidestButton(current => Math.max(current, width));
  };
  const sameWidth = { minWidth: widestButton };

  return (
    <View style={styles.decision}>
      <View onLayout={measure} style={sameWidth}>
        <Button
          title="Aceitar"
          fullWidth={false}
          accessibilityLabel={`Aceitar pedido de ${name}`}
          isLoading={action === 'accept'}
          disabled={isActing && action !== 'accept'}
          onPress={onAccept}
        />
      </View>
      <View onLayout={measure} style={sameWidth}>
        <Button
          title="Recusar"
          variant="outline"
          fullWidth={false}
          accessibilityLabel={`Recusar pedido de ${name}`}
          isLoading={action === 'decline'}
          disabled={isActing && action !== 'decline'}
          onPress={onDecline}
        />
      </View>
    </View>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.background },
    // Tablet: coluna centralizada (screens.md §10 e §12.7).
    content: {
      width: '100%',
      maxWidth: sizes.formMaxWidth,
      alignSelf: 'center',
      paddingBottom: spacing.lg,
    },
    decision: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: spacing.ms,
    },
  });
