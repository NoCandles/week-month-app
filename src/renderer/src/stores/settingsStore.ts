import { create } from 'zustand'
import type { AIConfig } from '../types'

interface SettingsStore {
  aiConfig: AIConfig

  setAIConfig: (config: Partial<AIConfig>) => void
  /** 从 electron-store 加载持久化的状态 */
  hydrate: (data: { aiConfig?: AIConfig }) => void
}

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  aiConfig: {
    provider: 'openai',
    apiKey: '',
    apiUrl: 'https://api.openai.com/v1',
    model: 'gpt-3.5-turbo',
    style: 'detailed',
    customPrompt: ''
  },

  setAIConfig: (config) => {
    set((state) => {
      const next = { aiConfig: { ...state.aiConfig, ...config } }
      // 自动持久化到 electron-store
      window.electronAPI.store.set('aiConfig', next.aiConfig).catch(console.error)
      return next
    })
  },

  hydrate: (data) => {
    set({
      aiConfig: data.aiConfig ? { ...get().aiConfig, ...data.aiConfig } : get().aiConfig,
    })
  }
}))

// 预设配置
export const PRESET_CONFIGS = {
  anthropic: {
    provider: 'anthropic' as const,
    apiUrl: 'https://api.anthropic.com',
    model: 'claude-3-sonnet-20240229'
  },
  openai: {
    provider: 'openai' as const,
    apiUrl: 'https://api.openai.com/v1',
    model: 'gpt-3.5-turbo'
  }
}
