import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { sizes } from '../theme';
import { Avatar, Button, IconButton, ListItem } from '../ui';

type ReceivedRequestItemProps = {
  id: string;
  name: string;
  email: string;
  /** Foto do perfil público de quem pediu (STEP-PRF-02). */
  photo?: string;
  /** Data relativa do pedido ("há 2 dias"). */
  timeAgo: string;
  /** Ação em andamento neste pedido (os botões dele ficam ocupados). */
  pendingAction?: 'accept' | 'decline' | 'cancel' | 'block';
  onAccept: () => void;
  onDecline: () => void;
  /** "Mais opções": abre a folha com "Bloquear {nome}" (screens.md §6). */
  onMoreOptions: () => void;
};

/** Pedido recebido, com "Aceitar", "Recusar" e "Mais opções" numa linha própria. */
export function ReceivedRequestItem({
  id,
  name,
  email,
  photo,
  timeAgo,
  pendingAction,
  onAccept,
  onDecline,
  onMoreOptions,
}: ReceivedRequestItemProps) {
  const { colors } = useTheme();
  const isBusy = pendingAction !== undefined;

  return (
    <ListItem
      leading={<Avatar name={name} uid={id} photo={photo} />}
      title={name}
      subtitle={email}
      meta={timeAgo}
      accessibilityLabel={`Pedido de ${name}, ${email}, ${timeAgo}`}
      actions={
        <>
          <Button
            title="Aceitar"
            size="sm"
            isLoading={pendingAction === 'accept'}
            disabled={isBusy}
            onPress={onAccept}
          />
          <Button
            title="Recusar"
            variant="outline"
            size="sm"
            isLoading={pendingAction === 'decline'}
            disabled={isBusy}
            onPress={onDecline}
          />
          {pendingAction === 'block' ? (
            <View
              accessible
              accessibilityLabel={`Bloqueando ${name}`}
              accessibilityState={{ busy: true }}
              style={styles.busy}
            >
              <ActivityIndicator size="small" color={colors.onSurface} />
            </View>
          ) : (
            <IconButton
              icon="ellipsis-horizontal"
              label={`Mais opções para ${name}`}
              disabled={isBusy}
              onPress={onMoreOptions}
            />
          )}
        </>
      }
    />
  );
}

const styles = StyleSheet.create({
  busy: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
