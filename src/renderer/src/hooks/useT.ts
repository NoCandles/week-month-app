import { useMemo } from 'react'
import { useLangStore } from '../stores/langStore'
import { createT } from '../i18n'

export function useT() {
  const lang = useLangStore((s) => s.lang)
  return useMemo(() => createT(lang), [lang])
}
