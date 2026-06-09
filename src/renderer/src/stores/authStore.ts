import { create } from 'zustand'
import type { AuthState } from '../types'

interface AuthStore extends AuthState {
  gitUsername: string
  gitEmail: string
  gitLocalPaths: string[]

  login: (platform: NonNullable<AuthState['platform']> | 'gitlab' | 'git', username: string, email?: string) => void
  setGitConfig: (username: string, email: string, localPaths?: string[]) => void
  addGitPath: (path: string) => void
  removeGitPath: (path: string) => void
  setGitPaths: (paths: string[]) => void
  logout: () => void
  /** 从 electron-store 加载持久化的状态 */
  hydrate: (data: { gitEmail?: string; gitLocalPaths?: string[]; gitUsername?: string; username?: string; platform?: string }) => void
}

export const useAuthStore = create<AuthStore>((set) => ({
  platform: null,
  token: '',
  username: '',
  avatar: '',
  isAuthenticated: false,
  gitUsername: '',
  gitEmail: '',
  gitLocalPaths: [],

  login: (platform, username, email) => {
    const state = {
      platform,
      username,
      avatar: '',
      isAuthenticated: true,
      gitUsername: username,
      gitEmail: email || ''
    }
    set(state)
    persistAuth(state)
  },

  setGitConfig: (gitUsername, gitEmail, localPaths) => {
    const data = {
      gitUsername,
      gitEmail,
      gitLocalPaths: localPaths || []
    }
    set(data)
    persistAuth(data)
  },

  addGitPath: (path) => {
    set((state) => {
      const paths = state.gitLocalPaths.includes(path)
        ? state.gitLocalPaths
        : [...state.gitLocalPaths, path]
      persistAuth({ gitLocalPaths: paths })
      return { gitLocalPaths: paths }
    })
  },

  removeGitPath: (path) => {
    set((state) => {
      const paths = state.gitLocalPaths.filter((p) => p !== path)
      persistAuth({ gitLocalPaths: paths })
      return { gitLocalPaths: paths }
    })
  },

  setGitPaths: (paths) => {
    set({ gitLocalPaths: paths })
    persistAuth()
  },

  hydrate: (data) => {
    const username = data.username || data.gitUsername || ''
    set({
      isAuthenticated: !!username,
      username,
      gitUsername: username,
      platform: (data.platform as AuthState['platform']) || null,
      gitEmail: data.gitEmail || '',
      gitLocalPaths: data.gitLocalPaths || [],
    })
  },

  logout: () => {
    const state = {
      platform: null,
      token: '',
      username: '',
      avatar: '',
      isAuthenticated: false,
      gitUsername: '',
      gitEmail: '',
      gitLocalPaths: [] as string[]
    }
    set(state)
    persistAuth(state)
  }
}))

/** 持久化 auth 相关配置到 electron-store */
function persistAuth(overrides?: Record<string, unknown>) {
  const state = useAuthStore.getState()
  const data = overrides || {
    gitEmail: state.gitEmail,
    gitLocalPaths: state.gitLocalPaths,
    gitUsername: state.gitUsername,
    username: state.username,
    platform: state.platform,
  }
  // 异步保存，不阻塞 UI
  Promise.all([
    window.electronAPI.store.set('gitEmail', data.gitEmail),
    window.electronAPI.store.set('gitLocalPaths', data.gitLocalPaths),
    window.electronAPI.store.set('username', data.username),
    window.electronAPI.store.set('gitUsername', data.gitUsername),
    window.electronAPI.store.set('platform', data.platform),
  ]).catch(console.error)
}
