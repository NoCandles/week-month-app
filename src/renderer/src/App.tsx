import { useEffect, useState } from 'react'
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './stores/authStore'
import { useSettingsStore } from './stores/settingsStore'
import { useReportStore } from './stores/reportStore'
import { useThemeStore } from './stores/themeStore'
import type { ThemeMode } from './stores/themeStore'
import { useLangStore } from './stores/langStore'
import type { Lang } from './i18n'
import Home from './pages/Home'
import GenerateReport from './pages/GenerateReport'
import Settings from './pages/Settings'
import Setup from './pages/Setup'
import Pet from './pages/Pet'

function App() {
  const [initReady, setInitReady] = useState(false)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  useEffect(() => {
    async function initApp() {
      try {
        const persisted: any = await window.electronAPI.store.getAll()
        if (persisted) {
          useAuthStore.getState().hydrate({
            username: persisted.username || persisted.gitUsername || '',
            gitUsername: persisted.gitUsername || persisted.username || '',
            gitEmail: persisted.gitEmail || '',
            gitLocalPaths: persisted.gitLocalPaths || [],
            platform: persisted.platform || null,
          })
          useSettingsStore.getState().hydrate({
            aiConfig: (persisted.aiConfig || {}) as any,
          })
          // 恢复主题
          if (persisted.themeMode) {
            useThemeStore.getState().setMode(persisted.themeMode as ThemeMode)
          }
          // 恢复语言
          if (persisted.lang) {
            useLangStore.getState().setLang(persisted.lang as Lang)
          }
          // 恢复历史记录
          if (persisted.reportHistory) {
            useReportStore.getState().setHistory(persisted.reportHistory)
          }
        }
      } catch (error) {
        console.error('Failed to load persisted state:', error)
      } finally {
        setInitReady(true)
      }
    }
    initApp()
  }, [])

  if (!initReady) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-teal-50/30 flex items-center justify-center dark:bg-gradient-to-br dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-teal-400 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-500 dark:text-slate-400 text-sm">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <HashRouter>
      <Routes>
        <Route path="/setup" element={<Setup />} />
        <Route path="/home" element={isAuthenticated ? <Home /> : <Navigate to="/setup" replace />} />
        <Route path="/generate/:type" element={isAuthenticated ? <GenerateReport /> : <Navigate to="/setup" replace />} />
        <Route path="/settings" element={isAuthenticated ? <Settings /> : <Navigate to="/setup" replace />} />
        <Route path="/pet" element={<Pet />} />
        <Route path="*" element={<Navigate to={isAuthenticated ? '/home' : '/setup'} replace />} />
      </Routes>
    </HashRouter>
  )
}

export default App
