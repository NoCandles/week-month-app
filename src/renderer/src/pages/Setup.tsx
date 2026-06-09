import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { GitBranch, ArrowRight, User, Sparkles, Globe } from 'lucide-react'
import { useAuthStore } from '../stores/authStore'
import { useLangStore } from '../stores/langStore'
import { useT } from '../hooks/useT'


export default function Setup() {
  const navigate = useNavigate()
  const t = useT()
  const { login } = useAuthStore()
  const { lang, setLang } = useLangStore()
  const [username, setUsername] = useState('')
  const [error, setError] = useState('')
  const [showLangPicker, setShowLangPicker] = useState(false)

  const handleEnter = () => {
    const name = username.trim()
    if (!name) {
      setError(lang === 'zh' ? '请输入你的名字' : 'Please enter your name')
      return
    }
    login('git', name)
    navigate('/home')
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleEnter()
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center p-6 overflow-hidden"
         style={{ background: 'linear-gradient(160deg, #faf5ff 0%, #fff1f2 40%, #f0fdf4 100%)' }}>

      {/* Decorative blobs */}
      <div className="decoration-blob w-[500px] h-[500px] bg-primary-400 -top-40 -right-40 animate-float" />
      <div className="decoration-blob w-[400px] h-[400px] bg-coral-300 bottom-20 -left-40 animate-float-delayed" />
      <div className="decoration-blob w-[300px] h-[300px] bg-mint-300 top-1/2 right-1/4 animate-pulse-soft" />

      {/* Language switcher - top right */}
      <div className="absolute top-4 right-4 z-20">
        <div className="relative">
          <button
            onClick={() => setShowLangPicker(!showLangPicker)}
            className="flex items-center gap-2 px-4 py-2 glass-strong rounded-2xl text-sm font-medium text-slate-600 hover:text-primary-600 transition-all"
          >
            <Globe className="w-4 h-4" />
            <span>{lang === 'zh' ? '中文' : 'English'}</span>
          </button>
          {showLangPicker && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowLangPicker(false)} />
              <div className="absolute top-full mt-2 right-0 glass-strong rounded-2xl p-2 shadow-bold z-20 min-w-[140px]">
                <button
                  onClick={() => { setLang('zh'); setShowLangPicker(false) }}
                  className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    lang === 'zh' ? 'bg-primary-100 text-primary-700' : 'text-slate-600 hover:bg-primary-50'
                  }`}
                >
                  <span>中文</span>
                </button>
                <button
                  onClick={() => { setLang('en'); setShowLangPicker(false) }}
                  className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    lang === 'en' ? 'bg-primary-100 text-primary-700' : 'text-slate-600 hover:bg-primary-50'
                  }`}
                >
                  <span>English</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Subtle top accent line */}
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary-400 via-coral-400 via-mint-400 to-transparent opacity-70" />

      <div className="relative w-full max-w-md z-10">
        {/* Login card */}
        <div className="glass-strong rounded-3xl shadow-bold p-10">
          {/* Brand mark */}
          <div className="text-center mb-8">
            <div className="relative inline-flex items-center justify-center mb-6">
              <div className="absolute inset-0 w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-500 via-coral-400 to-mint-400 blur-xl opacity-40 animate-pulse-soft" />
              <div className="relative w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-600 via-primary-500 to-coral-400 shadow-glow flex items-center justify-center">
                <GitBranch className="w-10 h-10 text-white" />
              </div>
            </div>
            <h1 className="text-2xl font-bold mb-2">
              <span className="text-gradient">{t('setup.title')}</span>
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">
              {t('setup.subtitle')}
            </p>
          </div>

          {/* Username input */}
          <div className="space-y-5">
            <div>
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                <User className="w-4 h-4 text-primary-400" />
                {t('setup.username')}
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => { setUsername(e.target.value); setError('') }}
                onKeyDown={handleKeyDown}
                className="input-glass"
                placeholder={lang === 'zh' ? '输入你的名字' : 'Enter your name'}
                autoFocus
              />
            </div>

            {error && (
              <div className="p-3 bg-coral-50 rounded-2xl border border-coral-100 text-sm text-coral-600 dark:bg-coral-900/20 dark:border-coral-800 dark:text-coral-400">
                {error}
              </div>
            )}

            <button
              onClick={handleEnter}
              className="btn-primary w-full flex items-center justify-center gap-2"
            >
              <Sparkles className="w-5 h-5" />
              <span>{t('setup.enterApp')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <p className="text-center text-slate-400 dark:text-slate-500 text-xs mt-6">
          {lang === 'zh' ? '用户名仅保存在本地，不会上传至任何服务器' : 'Username is stored locally only, never uploaded'}
        </p>
      </div>
    </div>
  )
}
