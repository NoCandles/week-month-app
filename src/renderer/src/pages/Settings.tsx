import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  User,
  Key,
  FileText,
  History,
  Trash2,
  Check,
  Loader2,
  ChevronDown,
  ChevronRight,
  Calendar,
  Copy,
  CheckCheck
} from 'lucide-react'
import { useAuthStore } from '../stores/authStore'
import { useSettingsStore, PRESET_CONFIGS } from '../stores/settingsStore'
import { useReportStore } from '../stores/reportStore'
import { format } from 'date-fns'
import { useT } from '../hooks/useT'

const TABS = [
  { key: 'account', label: 'settings.account', icon: User },
  { key: 'ai', label: 'settings.ai', icon: Key },
  { key: 'history', label: 'settings.history', icon: History }
]

export default function Settings() {
  const navigate = useNavigate()
  const t = useT()
  const { username, avatar, gitEmail } = useAuthStore()
  const { aiConfig, setAIConfig } = useSettingsStore()
  const { history, removeHistory } = useReportStore()

  const [activeTab, setActiveTab] = useState('account')
  const [saving, setSaving] = useState(false)
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({})
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const handleSaveAI = async () => {
    setSaving(true)
    try {
      await window.electronAPI.store.set('aiConfig', aiConfig)
    } catch (error) {
      console.error('Failed to save AI config:', error)
    }
    setSaving(false)
  }

  const toggleExpanded = (id: string) => {
    setExpandedItems(prev => ({
      ...prev,
      [id]: !prev[id]
    }))
  }

  const handleCopySummary = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(id)
      setTimeout(() => setCopiedId(null), 2000)
    } catch {
      // fallback
      const textarea = document.createElement('textarea')
      textarea.value = text
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
      setCopiedId(id)
      setTimeout(() => setCopiedId(null), 2000)
    }
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden dark:bg-slate-950" style={{ background: 'linear-gradient(160deg, #faf5ff 0%, #fff1f2 40%, #f0fdf4 100%)' }}>
      {/* Decorative blobs */}
      <div className="fixed top-0 right-0 w-[500px] h-[500px] decoration-blob bg-primary-300 opacity-15" />
      <div className="fixed bottom-0 left-0 w-[400px] h-[400px] decoration-blob bg-coral-300 opacity-12" />

      {/* Header bar */}
      <header className="relative z-10 glass-strong border-b border-primary-100 dark:border-primary-800">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center gap-4">
          <button
            onClick={() => navigate('/home')}
            className="flex items-center gap-2 text-slate-500 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors font-medium"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>{t('common.back')}</span>
          </button>
          <div className="w-px h-6 bg-primary-100 dark:bg-primary-800" />
          <h1 className="text-slate-800 dark:text-slate-200 font-bold">{t('settings.title')}</h1>
        </div>
      </header>

      <main className="relative z-10 p-6 flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto">
          <div className="flex gap-6">
            {/* Side panel tabs */}
            <aside className="w-48 flex-shrink-0">
              <div className="glass-strong rounded-2xl p-3 shadow-medium space-y-1">
                {TABS.map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-semibold text-sm ${
                      activeTab === tab.key
                        ? 'bg-primary-500 text-white shadow-medium'
                        : 'text-slate-500 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/30'
                    }`}
                  >
                    <tab.icon className="w-5 h-5" />
                    <span>{t(tab.label)}</span>
                  </button>
                ))}
              </div>
            </aside>

            {/* Content area */}
            <div className="flex-1 glass-strong rounded-2xl p-8 shadow-medium min-h-[500px]">
              {/* ───── Account Tab ───── */}
              {activeTab === 'account' && (
                <div>
                  <div className="flex items-center gap-2 mb-8">
                    <div className="w-8 h-8 rounded-xl bg-primary-100 dark:bg-primary-800 flex items-center justify-center">
                      <User className="w-4 h-4 text-primary-600 dark:text-primary-300" />
                    </div>
                    <h2 className="font-display text-xl font-bold text-slate-800 dark:text-slate-200">{t('settings.accountInfo')}</h2>
                  </div>

                  <div className="p-6 rounded-2xl bg-gradient-to-br from-primary-50/70 via-white to-coral-50/50 border border-primary-100 mb-8 flex items-center gap-5 dark:from-primary-900/20 dark:via-slate-800/50 dark:to-coral-900/20 dark:border-primary-800">
                    {avatar ? (
                      <img src={avatar} alt={username}
                        className="w-20 h-20 rounded-full border-3 border-primary-300 shadow-medium" />
                    ) : (
                      <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary-200 to-primary-300 dark:from-primary-700 dark:to-primary-600 shadow-inner flex items-center justify-center">
                        <User className="w-10 h-10 text-primary-600 dark:text-primary-300" />
                      </div>
                    )}
                    <div>
                      <p className="font-bold text-xl text-slate-800 dark:text-slate-200">{username}</p>
                      <p className="text-primary-500 font-medium text-sm mt-1">{gitEmail || t('settings.noEmail')}</p>
                      <p className="text-slate-400 dark:text-slate-500 text-xs mt-1 capitalize">{t('settings.gitLocal')}</p>
                    </div>
                  </div>

                </div>
              )}

              {/* ───── AI Tab ───── */}
              {activeTab === 'ai' && (
                <div>
                  <div className="flex items-center gap-2 mb-8">
                    <div className="w-8 h-8 rounded-xl bg-mint-100 dark:bg-mint-800 flex items-center justify-center">
                      <Key className="w-4 h-4 text-mint-600 dark:text-mint-300" />
                    </div>
                    <h2 className="font-display text-xl font-bold text-slate-800 dark:text-slate-200">{t('settings.ai')}</h2>
                  </div>

                  <div className="space-y-5 max-w-md">
                    {/* Provider */}
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">{t('settings.provider')}</label>
                      <select
                        value={aiConfig.provider}
                        onChange={(e) => {
                          const provider = e.target.value as 'openai' | 'anthropic' | 'custom'
                          setAIConfig({ provider })
                          if (provider === 'anthropic') {
                            setAIConfig({ apiUrl: PRESET_CONFIGS.anthropic.apiUrl, model: PRESET_CONFIGS.anthropic.model })
                          } else if (provider === 'openai') {
                            setAIConfig({ apiUrl: PRESET_CONFIGS.openai.apiUrl, model: PRESET_CONFIGS.openai.model })
                          }
                        }}
                        className="input-glass"
                      >
                        <option value="openai">OpenAI</option>
                        <option value="anthropic">Anthropic (Claude)</option>
                        <option value="custom">{t('settings.apiUrl')}</option>
                      </select>
                    </div>

                    {/* API URL */}
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">{t('settings.apiUrl')}</label>
                      <input
                        type="text"
                        value={aiConfig.apiUrl}
                        onChange={(e) => setAIConfig({ apiUrl: e.target.value })}
                        className="input-glass"
                        placeholder="https://api.openai.com/v1"
                      />
                    </div>

                    {/* API Key */}
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">{t('settings.apiKey')}</label>
                      <input
                        type="password"
                        value={aiConfig.apiKey}
                        onChange={(e) => setAIConfig({ apiKey: e.target.value })}
                        className="input-glass"
                        placeholder="sk-..."
                      />
                    </div>

                    {/* Model */}
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">{t('settings.model')}</label>
                      <input
                        type="text"
                        value={aiConfig.model}
                        onChange={(e) => setAIConfig({ model: e.target.value })}
                        className="input-glass"
                        placeholder="gpt-4o"
                      />
                    </div>

                    {/* Style */}
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">{t('settings.style')}</label>
                      <select
                        value={aiConfig.style}
                        onChange={(e) => setAIConfig({ style: e.target.value as 'concise' | 'detailed' | 'formal' })}
                        className="input-glass"
                      >
                        <option value="concise">{t('settings.concise')}</option>
                        <option value="detailed">{t('settings.detailed')}</option>
                        <option value="formal">{t('settings.formal')}</option>
                      </select>
                    </div>

                    <button
                      onClick={handleSaveAI}
                      disabled={saving}
                      className="btn-primary flex items-center gap-2 disabled:opacity-50"
                    >
                      {saving ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" />
                          {t('common.loading')}
                        </>
                      ) : (
                        <>
                          <Check className="w-5 h-5" />
                          {t('common.save')}
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* ───── History Tab ───── */}
              {activeTab === 'history' && (
                <div>
                  <div className="flex items-center gap-2 mb-8">
                    <div className="w-8 h-8 rounded-xl bg-mint-100 dark:bg-mint-800 flex items-center justify-center">
                      <History className="w-4 h-4 text-mint-600 dark:text-mint-300" />
                    </div>
                    <h2 className="font-display text-xl font-bold text-slate-800 dark:text-slate-200">{t('settings.history')}</h2>
                  </div>

                  {history.length === 0 ? (
                    <div className="text-center py-16">
                      <div className="relative inline-flex mb-5">
                        <div className="absolute inset-0 w-16 h-16 rounded-2xl bg-mint-200 dark:bg-mint-800 blur-xl opacity-25" />
                        <div className="relative w-16 h-16 rounded-2xl bg-mint-50 dark:bg-mint-900/30 flex items-center justify-center">
                          <History className="w-8 h-8 text-mint-300 dark:text-mint-600" />
                        </div>
                      </div>
                      <p className="font-semibold text-slate-500 dark:text-slate-400">{t('settings.noHistory')}</p>
                      <p className="text-sm text-slate-400 dark:text-slate-500 mt-1">{t('settings.noHistoryDesc')}</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {history.map((item) => (
                        <div key={item.id}
                          className="rounded-2xl border border-primary-100 dark:border-primary-800 overflow-hidden bg-white/70 dark:bg-slate-800/50 backdrop-blur hover:shadow-soft transition-shadow">
                          <button
                            onClick={() => toggleExpanded(item.id)}
                            className="w-full flex items-center gap-4 p-5 hover:bg-primary-50/30 dark:hover:bg-primary-900/20 transition-colors"
                          >
                            <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-coral-400 shadow-medium flex items-center justify-center">
                              <FileText className="w-5 h-5 text-white" />
                            </div>

                            <div className="flex-1 text-left flex items-center gap-4">
                              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-primary-100 dark:bg-primary-800 text-primary-700 dark:text-primary-300">
                                {t('generate.title')}
                              </span>
                              <span className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5" />
                                {format(new Date(item.createdAt), 'yyyy-MM-dd HH:mm')}
                              </span>
                              <span className="text-xs text-slate-400 dark:text-slate-500">
                                {format(new Date(item.startDate), 'MM-dd')} - {format(new Date(item.endDate), 'MM-dd')}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                onClick={(e) => { e.stopPropagation(); removeHistory(item.id) }}
                                className="p-2 text-slate-400 hover:text-coral-500 hover:bg-coral-50 dark:hover:bg-coral-900/30 rounded-xl transition-all"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                              {expandedItems[item.id]
                                ? <ChevronDown className="w-5 h-5 text-slate-400" />
                                : <ChevronRight className="w-5 h-5 text-slate-400" />
                              }
                            </div>
                          </button>

                          {expandedItems[item.id] && (
                            <div className="px-5 pb-5 border-t border-primary-100 dark:border-primary-800 bg-primary-50/30 dark:bg-primary-900/20">
                              <div className="flex items-center justify-end gap-2 pt-3 pb-1">
                                <button
                                  onClick={(e) => { e.stopPropagation(); handleCopySummary(item.id, item.summary) }}
                                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl bg-primary-100 dark:bg-primary-800 text-primary-700 dark:text-primary-300 hover:bg-primary-200 dark:hover:bg-primary-700 transition-colors"
                                >
                                  {copiedId === item.id ? <CheckCheck className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                                  {copiedId === item.id ? t('common.copySuccess') : t('common.copy')}
                                </button>
                              </div>
                              <div className="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-wrap max-h-96 overflow-y-auto leading-relaxed">
                                {item.summary}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
