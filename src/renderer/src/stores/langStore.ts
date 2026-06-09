import { create } from 'zustand'
import type { Lang } from '../i18n'

interface LangState {
  lang: Lang
  setLang: (lang: Lang) => void
}

export const useLangStore = create<LangState>((set) => ({
  lang: 'zh',
  setLang: (lang) => {
    set({ lang })
    window.electronAPI.store.set('lang', lang).catch(() => {})
  },
}))
