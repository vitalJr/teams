import React from 'react';
import { LIKE_LABEL } from '../../lib/likes';
import { PostActionButton } from './PostActionButton';

type LikeButtonProps = {
  isLiked: boolean;
  onPress: () => void;
};

/**
 * "Curtir" (design social SOC-05, §10): polegar vazado; curtido, preenchido e
 * em `primary` (a forma muda, não só a cor). O leitor de tela ouve "Curtir,
 * selecionado".
 */
export function LikeButton({ isLiked, onPress }: LikeButtonProps) {
  return (
    <PostActionButton
      label={LIKE_LABEL}
      icon={isLiked ? 'thumbs-up' : 'thumbs-up-outline'}
      isSelected={isLiked}
      onPress={onPress}
    />
  );
}
