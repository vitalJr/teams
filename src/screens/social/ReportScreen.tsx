import { usePreventRemove } from '@react-navigation/native';
import React, { useEffect, useLayoutEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { cancelButtonFor } from '../../components/social/ModalHeaderButtons';
import { spacing, typography, type ColorTokens } from '../../components/theme';
import {
  Button,
  ConnectionBanner,
  FormScreen,
  InlineMessage,
  RadioRow,
} from '../../components/ui';
import { useIsOffline } from '../../hooks/useConnection';
import { useSendReport } from '../../hooks/useSendReport';
import { useThemedStyles } from '../../hooks/useTheme';
import {
  blockWarning,
  REPORT_AND_BLOCK_LABEL,
  REPORT_LABEL,
  REPORT_REASONS,
  reportQuestion,
  reportTitle,
  type ReportReason,
} from '../../lib/reports';
import type { RootScreenProps } from '../../navigation/types';

type ScreenProps = RootScreenProps<'Report'>;

/**
 * "Denunciar {recado|depoimento|postagem|comentário}" (FR-SOC-015, design
 * social SOC-09): motivo (nenhum pré-selecionado) e "Denunciar e bloquear".
 * Com o autor já bloqueado, sem o aviso e o botão vira "Denunciar".
 */
export function ReportScreen({ navigation, route }: ScreenProps) {
  const styles = useThemedStyles(createStyles);
  const target = route.params;
  const isOffline = useIsOffline();
  const { send, isSending, errorMessage, isAuthorBlocked } = useSendReport(target);
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [isSent, setIsSent] = useState(false);

  // Enviando, nem o voltar do Android nem o gesto fecham (R-SOC-6).
  usePreventRemove(isSending, () => undefined);

  // Fecha depois de renderizar sem o bloqueio acima.
  useEffect(() => {
    if (isSent) navigation.goBack();
  }, [isSent, navigation]);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: reportTitle(target.contentType),
      gestureEnabled: !isSending,
      headerLeft: cancelButtonFor(() => navigation.goBack(), isSending),
    });
  }, [navigation, target.contentType, isSending]);

  const submit = () => {
    if (reason === null) {
      return;
    }
    // Vinda das abas (Novidades), a tela volta para elas junto com o aviso.
    const { routes, index } = navigation.getState();
    send(reason, { isAboveTabBar: routes[index - 1]?.name === 'Home' })
      .then(isDone => {
        if (isDone) setIsSent(true);
      })
      .catch(error => console.error(error));
  };

  return (
    <>
      <ConnectionBanner isVisible={isOffline} />
      <FormScreen>
        <View style={styles.form}>
          <Text style={styles.question}>
            {reportQuestion(target.contentType, target.authorName)}
          </Text>
          <View accessibilityRole="radiogroup">
            {REPORT_REASONS.map(option => (
              <RadioRow
                key={option.key}
                label={option.label}
                isSelected={reason === option.key}
                disabled={isSending}
                onSelect={() => setReason(option.key)}
              />
            ))}
          </View>
          {!isAuthorBlocked && (
            <InlineMessage
              tone="warning"
              icon="information-circle-outline"
              message={blockWarning(target.authorName)}
            />
          )}
          {errorMessage !== null && (
            <InlineMessage tone="error" message={errorMessage} />
          )}
          <Button
            title={isAuthorBlocked ? REPORT_LABEL : REPORT_AND_BLOCK_LABEL}
            icon="flag-outline"
            isDestructive
            disabled={reason === null}
            isLoading={isSending}
            onPress={submit}
          />
        </View>
      </FormScreen>
    </>
  );
}

const createStyles = (c: ColorTokens) =>
  StyleSheet.create({
    form: { gap: spacing.md },
    question: { ...typography.body, color: c.onSurfaceVariant },
  });
