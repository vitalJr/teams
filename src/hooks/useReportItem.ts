import { useNavigation } from '@react-navigation/native';
import { useCallback } from 'react';
import type { ActionSheetItem } from '../components/ui';
import { REPORT_LABEL, type ReportTarget } from '../lib/reports';

/**
 * Item "Denunciar" (`flag-outline`, destrutivo) do `ActionSheet` de um
 * conteúdo de outra pessoa (design social SOC-09): abre o modal Denunciar.
 */
export function useReportItem(): (target: ReportTarget) => ActionSheetItem {
  const navigation = useNavigation();
  return useCallback(
    (target: ReportTarget) => ({
      label: REPORT_LABEL,
      icon: 'flag-outline',
      isDestructive: true,
      onPress: () => navigation.navigate('Report', target),
    }),
    [navigation],
  );
}
