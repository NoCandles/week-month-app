import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Calendar,
  FileText,
  ChevronRight,
  Settings,
  User,
  Sparkles,
  Clock,
  Sun,
  Moon,
  Monitor,
  Globe
} from 'lucide-react'
import { useAuthStore } from '../stores/authStore'
import { useReportStore } from '../stores/reportStore'
import { useThemeStore } from '../stores/themeStore'
import { useLangStore } from '../stores/langStore'
import { useT } from '../hooks/useT'
import type { ThemeMode } from '../stores/themeStore'
import type { Lang } from '../i18n'

export default function Home() {
  const navigate = useNavigate()
  const t = useT()
  const { username, avatar, gitEmail } = useAuthStore()
  const { reset: resetReport } = useReportStore()
  const { mode: themeMode, setMode } = useThemeStore()
  const { lang, setLang } = useLangStore()
  const [showThemePicker, setShowThemePicker] = useState(false)
  const [showLangPicker, setShowLangPicker] = useState(false)
  const themeRef = useRef<HTMLDivElement>(null)
  const langRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (themeRef.current && !themeRef.current.contains(e.target as Node)) setShowThemePicker(false)
      if (langRef.current && !langRef.current.contains(e.target as Node)) setShowLangPicker(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const handleGenerate = () => {
    resetReport()
    navigate('/generate/weekly')
  }

  const themeOptions: { mode: ThemeMode; icon: typeof Sun; labelKey: string }[] = [
    { mode: 'light', icon: Sun, labelKey: 'theme.light' },
    { mode: 'dark', icon: Moon, labelKey: 'theme.dark' },
    { mode: 'system', icon: Monitor, labelKey: 'theme.system' },
  ]

  const langOptions: { lang: Lang; label: string }[] = [
    { lang: 'zh', label: '中文' },
    { lang: 'en', label: 'English' },
  ]

  return (
    <div className="h-screen flex overflow-hidden dark:bg-slate-950" style={{ background: 'linear-gradient(160deg, #faf5ff 0%, #fff1f2 40%, #f0fdf4 100%)' }}>
      {/* Decorative corner blobs */}
      <div className="fixed top-0 right-0 w-[600px] h-[600px] decoration-blob bg-primary-300 opacity-20" />
      <div className="fixed bottom-0 left-0 w-[400px] h-[400px] decoration-blob bg-coral-300 opacity-15" />

      {/* Sidebar */}
      <aside className="relative w-64 flex flex-col z-10 h-full">
        <div className="m-4 p-4 glass-strong rounded-3xl shadow-medium flex-1 flex flex-col">
          {/* Logo */}
          <div className="flex items-center gap-3 pb-6 border-b border-primary-100 dark:border-primary-800">
            <div className="relative">
              <div className="absolute inset-0 w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-coral-400 blur-md opacity-40" />
              <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-primary-600 via-primary-500 to-coral-400 shadow-glow flex items-center justify-center">
                <FileText className="w-5 h-5 text-white" />
              </div>
            </div>
            <span className="font-display font-bold text-slate-800 dark:text-slate-200 text-lg">
              <span className="text-gradient">{t('home.title')}</span>
            </span>
          </div>

          {/* User info */}
          <div className="mt-6 flex items-center gap-3">
            {avatar ? (
              <img
                src={avatar}
                alt={username}
                className="w-11 h-11 rounded-full border-2 border-primary-200 shadow-sm"
              />
            ) : (
              <div className="w-11 h-11 rounded-full bg-gradient-to-br from-primary-100 to-primary-200 dark:from-primary-800 dark:to-primary-700 flex items-center justify-center shadow-inner">
                <User className="w-5 h-5 text-primary-500 dark:text-primary-300" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-slate-800 dark:text-slate-200 font-semibold truncate text-sm">{username}</p>
              <p className="text-primary-500 text-xs truncate">
                {gitEmail || t('home.noEmail')}
              </p>
            </div>
          </div>

          {/* Nav */}
          <nav className="mt-8 space-y-1 flex-1">
            <button
              onClick={() => navigate('/home')}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl bg-primary-500 text-white font-semibold shadow-medium"
            >
              <FileText className="w-5 h-5" />
              <span>{t('home.title')}</span>
            </button>
            <button
              onClick={() => navigate('/settings')}
              className="btn-ghost w-full flex items-center gap-3"
            >
              <Settings className="w-5 h-5" />
              <span>{t('home.settings')}</span>
            </button>
          </nav>

          {/* Bottom actions: theme + lang + logout */}
          <div className="pt-4 border-t border-primary-100 dark:border-primary-800 space-y-1">
            {/* Theme picker */}
            <div className="relative" ref={themeRef}>
              <button
                onClick={() => setShowThemePicker(!showThemePicker)}
                className="w-full flex items-center gap-3 px-4 py-2.5 rounded-2xl text-slate-400 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/30 transition-all font-medium"
              >
                {themeMode === 'dark' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
                <span>{t('home.theme')}</span>
              </button>
              {showThemePicker && (
                <div className="absolute bottom-full left-0 mb-2 glass-strong rounded-2xl p-2 shadow-bold z-30 min-w-[160px]">
                  {themeOptions.map((opt) => (
                    <button
                      key={opt.mode}
                      onClick={() => { setMode(opt.mode); setShowThemePicker(false) }}
                      className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                        themeMode === opt.mode ? 'bg-primary-100 text-primary-700 dark:bg-primary-800 dark:text-primary-300' : 'text-slate-600 dark:text-slate-300 hover:bg-primary-50 dark:hover:bg-primary-900/30'
                      }`}
                    >
                      <opt.icon className="w-4 h-4" />
                      <span>{t(opt.labelKey)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Language picker */}
            <div className="relative" ref={langRef}>
              <button
                onClick={() => setShowLangPicker(!showLangPicker)}
                className="w-full flex items-center gap-3 px-4 py-2.5 rounded-2xl text-slate-400 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/30 transition-all font-medium"
              >
                <Globe className="w-5 h-5" />
                <span>{t('home.language')}</span>
              </button>
              {showLangPicker && (
                <div className="absolute bottom-full left-0 mb-2 glass-strong rounded-2xl p-2 shadow-bold z-30 min-w-[140px]">
                  {langOptions.map((opt) => (
                    <button
                      key={opt.lang}
                      onClick={() => { setLang(opt.lang); setShowLangPicker(false) }}
                      className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                        lang === opt.lang ? 'bg-primary-100 text-primary-700 dark:bg-primary-800 dark:text-primary-300' : 'text-slate-600 dark:text-slate-300 hover:bg-primary-50 dark:hover:bg-primary-900/30'
                      }`}
                    >
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 p-8 overflow-y-auto relative z-10 h-full">
        <div className="max-w-2xl mx-auto pt-8">
          {/* Page header */}
          <div className="mb-10">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary-100/70 text-primary-600 dark:bg-primary-900/40 dark:text-primary-400 text-xs font-semibold mb-4">
              <Sparkles className="w-3.5 h-3.5" />
              {t('home.aiPowered')}
            </div>
            <h1 className="font-display text-4xl font-bold text-slate-800 dark:text-slate-100 mb-3">
              {t('home.startGenerate')}<span className="text-gradient">{t('home.generateReport')}</span>
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-lg">
              {t('home.generateDesc')}
            </p>
          </div>

          {/* Generate card */}
          <button
            onClick={handleGenerate}
            className="group w-full glass-card rounded-3xl p-8 text-left shadow-medium hover:shadow-bold"
          >
            <div className="relative w-16 h-16 rounded-2xl mb-6 overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-primary-500 via-coral-400 to-mint-400 blur-md opacity-50" />
              <div className="relative w-full h-full rounded-2xl bg-gradient-to-br from-primary-600 via-primary-500 to-coral-400 shadow-glow flex items-center justify-center">
                <Calendar className="w-8 h-8 text-white" />
              </div>
            </div>
            <h2 className="font-display text-xl font-bold text-slate-800 dark:text-slate-100 mb-2">
              {t('home.generateReport')}
            </h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm mb-5 leading-relaxed">
              {t('home.generateDesc')}
            </p>
            <div className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary-500 text-white rounded-2xl font-semibold shadow-medium group-hover:shadow-bold group-hover:bg-primary-600 transition-all">
              <span>{t('home.startGenerate')}</span>
              <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </button>

          {/* Recent reports */}
          <div className="mt-6 glass rounded-3xl p-6 shadow-soft">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-display font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                <Clock className="w-5 h-5 text-primary-400" />
                {t('home.placeholderTitle')}
              </h3>
            </div>
            <div className="text-center py-14">
              <div className="relative inline-flex mb-4">
                <div className="absolute inset-0 w-16 h-16 rounded-2xl bg-primary-200 blur-xl opacity-30" />
                <div className="relative w-16 h-16 rounded-2xl bg-primary-50 dark:bg-primary-900/30 flex items-center justify-center">
                  <FileText className="w-8 h-8 text-primary-300 dark:text-primary-600" />
                </div>
              </div>
              <p className="font-semibold text-slate-500 dark:text-slate-400">{t('home.placeholderTitle')}</p>
              <p className="text-sm text-slate-400 dark:text-slate-500 mt-1">{t('home.placeholderDesc')}</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
