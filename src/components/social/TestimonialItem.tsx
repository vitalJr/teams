import React, { type ReactNode } from 'react';
import {
  AWAITING_APPROVAL_TAG,
  EDITED_TAG,
  testimonialAccessibilityLabel,
} from '../../lib/testimonials';
import { SocialItem } from './SocialItem';
import { StatusTag } from './StatusTag';

type TestimonialItemProps = {
  authorUid: string;
  authorName: string;
  authorPhoto?: string;
  dateText: string;
  text: string;
  /** Meu depoimento pendente no perfil de outra pessoa: "Aguardando aprovação". */
  isAwaitingApproval?: boolean;
  /** Pendente que já foi aprovado antes: "Editado" (FR-SOC-006). */
  isEdited?: boolean;
  isNew?: boolean;
  onPressAuthor?: () => void;
  onOpenMenu?: () => void;
  /** Depoimento de outra pessoa: "Denunciar" no leitor de tela (SOC-09). */
  onReport?: () => void;
  /** "Aprovar" e "Apagar" de um pendente em Meus depoimentos. */
  actions?: ReactNode;
};

/** Depoimento em citação (`SocialItem` variante `testimonial`, design social §5 SOC-03). */
export function TestimonialItem({
  authorUid,
  authorName,
  authorPhoto,
  dateText,
  text,
  isAwaitingApproval = false,
  isEdited = false,
  isNew = false,
  onPressAuthor,
  onOpenMenu,
  onReport,
  actions,
}: TestimonialItemProps) {
  const hasTags = isAwaitingApproval || isEdited;
  const isPending = isAwaitingApproval || actions !== undefined;
  const editedLabel = isEdited ? `${EDITED_TAG}. ` : '';

  return (
    <SocialItem
      variant="testimonial"
      authorUid={authorUid}
      authorName={authorName}
      authorPhoto={authorPhoto}
      dateText={dateText}
      text={text}
      accessibilityLabel={`${editedLabel}${testimonialAccessibilityLabel({
        authorName,
        dateText,
        text,
        isPending,
      })}`}
      isNew={isNew}
      onPressAuthor={onPressAuthor}
      onOpenMenu={onOpenMenu}
      onReport={onReport}
      actions={actions}
      tags={
        hasTags ? (
          <>
            {isAwaitingApproval && (
              <StatusTag
                label={AWAITING_APPROVAL_TAG}
                tone="warning"
                icon="time-outline"
              />
            )}
            {isEdited && (
              <StatusTag label={EDITED_TAG} tone="info" icon="pencil-outline" />
            )}
          </>
        ) : undefined
      }
    />
  );
}
