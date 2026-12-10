import { useCallback, useState } from 'react';
import type { z } from 'zod';
import { fieldError } from '../lib/validation';

/**
 * Estado de um campo de formulário com validação no próprio campo (D12):
 * o erro aparece depois que o campo perde o foco ou no envio, e some assim
 * que o valor fica válido. `schema` deve ser estável (declarado fora do componente).
 */
export function useField(schema: z.ZodType, initialValue = '') {
  const [value, setValue] = useState(initialValue);
  const [isTouched, setIsTouched] = useState(false);
  const error = isTouched ? fieldError(schema, value) : null;

  const onBlur = useCallback(() => setIsTouched(true), []);

  /** Marca o campo como visto e diz se o valor atual é válido. */
  const validate = useCallback((): boolean => {
    setIsTouched(true);
    return fieldError(schema, value) === null;
  }, [schema, value]);

  const reset = useCallback(() => {
    setValue('');
    setIsTouched(false);
  }, []);

  return { value, setValue, error, onBlur, validate, reset };
}
