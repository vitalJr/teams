import React from 'react';
import { StyleSheet, View } from 'react-native';
import { DeletionHero } from '../../components/account/DeletionHero';
import { DeletionInfoBlock } from '../../components/account/DeletionInfoBlock';
import { ExportDataButton } from '../../components/account/ExportDataButton';
import { spacing } from '../../components/theme';
import { Button, FormScreen } from '../../components/ui';
import { useExportMyData } from '../../hooks/useExportMyData';
import type { RootScreenProps } from '../../navigation/types';

/** Excluir conta, passo 1: o que acontece (FR-DEL-001, screens.md §16.2). */
export function DeleteAccountScreen({
  navigation,
}: RootScreenProps<'DeleteAccount'>) {
  // Sair da tela (voltar ou "Cancelar") cancela a geração em silêncio (§16.3).
  const exportData = useExportMyData();
  return (
    <FormScreen>
      <DeletionHero title="Excluir sua conta" />
      <View style={styles.blocks}>
        <DeletionInfoBlock
          icon="trash-outline"
          lead="Será apagado:"
          text="seu perfil, contatos, pedidos, bloqueios, sua lista de conversas e sua participação nos grupos."
        />
        <DeletionInfoBlock
          icon="chatbubble-outline"
          lead="Continua visível:"
          text="suas mensagens e imagens, para quem conversou com você."
        />
        <DeletionInfoBlock
          icon="alert-circle-outline"
          lead="Não dá para desfazer."
          isWarning
        />
      </View>
      <ExportDataButton
        isGenerating={exportData.isGenerating}
        onPress={exportData.start}
      />
      <Button
        title="Continuar"
        isDestructive
        disabled={exportData.isGenerating}
        onPress={() => navigation.navigate('DeleteAccountConfirm')}
      />
      <Button
        title="Cancelar"
        variant="text"
        onPress={() => navigation.goBack()}
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  blocks: { gap: spacing.md },
});
