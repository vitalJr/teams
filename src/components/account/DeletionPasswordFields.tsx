import React from 'react';
import { Button, InlineMessage, PasswordField } from '../ui';
import type { useDeletionPasswordForm } from '../../hooks/useDeletionPasswordForm';

type DeletionPasswordFieldsProps = {
  form: ReturnType<typeof useDeletionPasswordForm>;
  submitTitle: string;
  loadingTitle: string;
};

/** Senha + mensagem + botão destrutivo das telas de exclusão (screens.md §16.2). */
export function DeletionPasswordFields({
  form,
  submitTitle,
  loadingTitle,
}: DeletionPasswordFieldsProps) {
  return (
    <>
      <PasswordField
        ref={form.fieldRef}
        value={form.value}
        onChangeText={form.onChangeText}
        onBlur={form.onBlur}
        errorText={form.fieldError}
        editable={!form.isRunning}
        autoFocus
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="done"
        onSubmitEditing={form.submit}
      />
      <InlineMessage tone="error" message={form.message} />
      <Button
        title={submitTitle}
        loadingTitle={loadingTitle}
        isDestructive
        isLoading={form.isRunning}
        onPress={form.submit}
      />
    </>
  );
}
