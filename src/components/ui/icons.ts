import type Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';

/** Nome de um ícone Ionicons (D8: contorno no estado normal, preenchido no ativo). */
export type IconName = ComponentProps<typeof Ionicons>['name'];
