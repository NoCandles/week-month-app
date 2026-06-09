import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Calendar,
  GitCommit,
  Sparkles,
  Loader2,
  GitPullRequest,
  FolderOpen,
  Plus,
  Trash2,
  Bot,
  Check,
  Copy,
  Users,
  X
} from 'lucide-react'
import { useReportStore } from '../stores/reportStore'
import { useAuthStore } from '../stores/authStore'
import { useSettingsStore } from '../stores/settingsStore'
import {
  fetchGitCommits,
  checkLocalRepo,
  selectLocalDirectory,
  getRepoBranches,
  getRepoAuthors,
  GitAuthor
} from '../services/git'
import { generateReport } from '../services/ai'
import { format, startOfWeek, endOfWeek, subWeeks, startOfMonth, endOfMonth, subMonths } from 'date-fns'
import { useT } from '../hooks/useT'

const STEP_KEYS = ['generate.steps.0', 'generate.steps.1', 'generate.steps.2', 'generate.steps.3']

export default function GenerateReport() {
  const navigate = useNavigate()
  const t = useT()
  const { gitEmail, gitLocalPaths, addGitPath, removeGitPath } = useAuthStore()
  const { aiConfig } = useSettingsStore()
  const {
    startDate,
    endDate,
    commits,
    content,
    currentStep,
    weeklyPrompt,
    setDateRange,
    setCommits,
    toggleCommitSelection,
    setContent,
    setCurrentStep,
    setWeeklyPrompt,
    addHistory,
    reset: resetReport
  } = useReportStore()

  const [loading, setLoading] = useState(false)
  const [generating, setGenerating] = useState(false)

  const [localPaths, setLocalPaths] = useState<string[]>(gitLocalPaths || [])
  const [repoStatus, setRepoStatus] = useState<Record<string, boolean>>({})

  // 分支
  const [repoBranches, setRepoBranches] = useState<Record<string, string[]>>({})
  const [selectedBranches, setSelectedBranches] = useState<Record<string, Set<string>>>({})
  const [loadingBranches, setLoadingBranches] = useState<Record<string, boolean>>({})

  // 作者
  const [repoAuthors, setRepoAuthors] = useState<Record<string, GitAuthor[]>>({})
  const [selectedAuthors, setSelectedAuthors] = useState<Record<string, Set<string>>>({})
  const [loadingAuthors, setLoadingAuthors] = useState<Record<string, boolean>>({})

  const [copying, setCopying] = useState(false)
  const [copied, setCopied] = useState(false)
  const [copiedCommitId, setCopiedCommitId] = useState<string | null>(null)
  const [copiedAll, setCopiedAll] = useState(false)
  const [generateError, setGenerateError] = useState<string | null>(null)

  // ───── 剪贴板 ─────
  const copyCommits = async () => {
    setCopying(true)
    try {
      const selected = commits.filter((c) => c.selected)
      const text = selected.map((c) => c.message).join('\n')
      await window.electronAPI.clipboard.writeText(text)
      setCopiedAll(true)
      setTimeout(() => setCopiedAll(false), 2000)
    } finally {
      setCopying(false)
    }
  }

  const copySingle = async (commitId: string, message: string) => {
    await window.electronAPI.clipboard.writeText(message)
    setCopiedCommitId(commitId)
    setTimeout(() => setCopiedCommitId(null), 2000)
  }

  const copyContent = async () => {
    setCopying(true)
    try {
      await window.electronAPI.clipboard.writeText(content || '')
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } finally {
      setCopying(false)
    }
  }

  // ───── 扫描分支 ─────
  const scanBranches = async (path: string) => {
    setLoadingBranches(prev => ({ ...prev, [path]: true }))
    try {
      const branches = await getRepoBranches(path)
      setRepoBranches(prev => ({ ...prev, [path]: branches }))
      setSelectedBranches(prev => {
        const existing = prev[path]
        if (existing && existing.size > 0) return prev
        return { ...prev, [path]: new Set(branches) }
      })
    } finally {
      setLoadingBranches(prev => ({ ...prev, [path]: false }))
    }
  }

  // ───── 扫描作者 ─────
  const scanAuthors = async (path: string) => {
    setLoadingAuthors(prev => ({ ...prev, [path]: true }))
    try {
      const authors = await getRepoAuthors(path)
      setRepoAuthors(prev => ({ ...prev, [path]: authors }))
      setSelectedAuthors(prev => {
        const existing = prev[path]
        if (existing && existing.size > 0) return prev
        const defaultSet = new Set<string>()
        if (gitEmail && authors.some(a => a.email === gitEmail)) {
          defaultSet.add(gitEmail)
        }
        return { ...prev, [path]: defaultSet }
      })
    } finally {
      setLoadingAuthors(prev => ({ ...prev, [path]: false }))
    }
  }

  // ───── 添加/删除仓库 ─────
  const handleAddDirectory = async () => {
    const path = await selectLocalDirectory()
    if (!path) return
    addGitPath(path)
    const newPaths = [...localPaths, path]
    setLocalPaths(newPaths)
    const exists = await checkLocalRepo(path)
    setRepoStatus(prev => ({ ...prev, [path]: exists }))
    if (exists) {
      scanBranches(path)
      scanAuthors(path)
    }
  }

  const handleRemoveDirectory = (path: string) => {
    removeGitPath(path)
    setLocalPaths(prev => prev.filter(p => p !== path))
    setRepoBranches(prev => { const n = { ...prev }; delete n[path]; return n })
    setSelectedBranches(prev => { const n = { ...prev }; delete n[path]; return n })
    setRepoAuthors(prev => { const n = { ...prev }; delete n[path]; return n })
    setSelectedAuthors(prev => { const n = { ...prev }; delete n[path]; return n })
  }

  useEffect(() => {
    for (const path of localPaths) {
      if (repoStatus[path]) {
        if (!repoBranches[path] && !loadingBranches[path]) scanBranches(path)
        if (!repoAuthors[path] && !loadingAuthors[path]) scanAuthors(path)
      }
    }
  }, [repoStatus])

  // ───── 分支选中 ─────
  const toggleBranch = (repoPath: string, branch: string) => {
    setSelectedBranches(prev => {
      const set = new Set(prev[repoPath] || [])
      if (set.has(branch)) set.delete(branch)
      else set.add(branch)
      return { ...prev, [repoPath]: set }
    })
  }

  const selectAllBranches = (repoPath: string) => {
    const branches = repoBranches[repoPath] || []
    setSelectedBranches(prev => ({ ...prev, [repoPath]: new Set(branches) }))
  }

  const clearAllBranches = (repoPath: string) => {
    setSelectedBranches(prev => ({ ...prev, [repoPath]: new Set() }))
  }

  // ───── 作者选中 ─────
  const toggleAuthor = (repoPath: string, email: string) => {
    setSelectedAuthors(prev => {
      const set = new Set(prev[repoPath] || [])
      if (set.has(email)) set.delete(email)
      else set.add(email)
      return { ...prev, [repoPath]: set }
    })
  }

  const selectAllAuthors = (repoPath: string) => {
    const authors = repoAuthors[repoPath] || []
    setSelectedAuthors(prev => ({ ...prev, [repoPath]: new Set(authors.map(a => a.email)) }))
  }

  const clearAllAuthors = (repoPath: string) => {
    setSelectedAuthors(prev => ({ ...prev, [repoPath]: new Set() }))
  }

  // ───── 验证仓库 ─────
  const handleCheckRepos = async () => {
    const status: Record<string, boolean> = {}
    for (const path of localPaths) {
      const result = await checkLocalRepo(path)
      status[path] = result
    }
    setRepoStatus(status)
  }

  // ───── Step 1 → 2: 抓取提交 ─────
  const handleFetchCommits = async () => {
    setLoading(true)
    try {
      const allSelectedBranches: string[] = []
      const allSelectedEmails: string[] = []
      for (const path of localPaths) {
        const bSet = selectedBranches[path]
        if (bSet && bSet.size > 0) allSelectedBranches.push(...Array.from(bSet))
        const aSet = selectedAuthors[path]
        if (aSet && aSet.size > 0) allSelectedEmails.push(...Array.from(aSet))
      }
      const uniqueBranches = [...new Set(allSelectedBranches)]
      const uniqueEmails = [...new Set(allSelectedEmails)]

      const gitConfig: import('../services/git').GitConfig = {
        localPaths: localPaths.filter(p => repoStatus[p]),
        branchNames: uniqueBranches.length > 0 ? uniqueBranches : undefined,
        authorEmails: uniqueEmails.length > 0 ? uniqueEmails : undefined,
        authorEmail: uniqueEmails.length > 0 ? undefined : (gitEmail || undefined)
      }

      const results = await fetchGitCommits(gitConfig, new Date(startDate), new Date(endDate))
      setCommits(results)
      setCurrentStep(2)
    } catch (error) {
      console.error('Failed to fetch commits:', error)
    } finally {
      setLoading(false)
    }
  }

  // ───── Step 2 → 3: AI 生成 ─────
  const handleGenerate = async () => {
    setGenerating(true)
    setGenerateError(null)
    try {
      const selectedCommits = commits.filter(c => c.selected)
      const prompt = weeklyPrompt || t('generate.defaultPrompt')
      const result = await generateReport(aiConfig, selectedCommits, 'weekly', aiConfig.style, prompt)
      setContent(result)
      setCurrentStep(3)
    } catch (error: any) {
      console.error('Failed to generate:', error)
      setGenerateError(error.message || 'AI 生成失败，请检查 API 配置')
    } finally {
      setGenerating(false)
    }
  }

  // ───── 保存历史 ─────
  const handleSaveHistory = () => {
    addHistory({
      id: Date.now().toString(),
      type: 'weekly',
      title: `${t('generate.title')} - ${startDate}`,
      summary: content || '',
      startDate: startDate,
      endDate: endDate,
      createdAt: new Date().toISOString()
    })
  }

  // ───── 快捷日期 ─────
  const quickDates = [
    {
      key: 'week' as const,
      get: () => {
        const d = new Date()
        return {
          start: format(startOfWeek(d, { weekStartsOn: 1 }), 'yyyy-MM-dd'),
          end: format(endOfWeek(d, { weekStartsOn: 1 }), 'yyyy-MM-dd')
        }
      }
    },
    {
      key: 'lastWeek' as const,
      get: () => {
        const d = subWeeks(new Date(), 1)
        return {
          start: format(startOfWeek(d, { weekStartsOn: 1 }), 'yyyy-MM-dd'),
          end: format(endOfWeek(d, { weekStartsOn: 1 }), 'yyyy-MM-dd')
        }
      }
    },
    {
      key: 'month' as const,
      get: () => {
        const d = new Date()
        return {
          start: format(startOfMonth(d), 'yyyy-MM-dd'),
          end: format(endOfMonth(d), 'yyyy-MM-dd')
        }
      }
    },
    {
      key: 'lastMonth' as const,
      get: () => {
        const d = subMonths(new Date(), 1)
        return {
          start: format(startOfMonth(d), 'yyyy-MM-dd'),
          end: format(endOfMonth(d), 'yyyy-MM-dd')
        }
      }
    },
  ]

  // ───── 渲染 ─────
  return (
    <div className="h-screen flex flex-col overflow-hidden dark:bg-slate-950" style={{ background: 'linear-gradient(160deg, #faf5ff 0%, #fff1f2 40%, #f0fdf4 100%)' }}>
      {/* Decorative blobs */}
      <div className="fixed top-0 right-0 w-[500px] h-[500px] decoration-blob bg-primary-300 opacity-15" />
      <div className="fixed bottom-0 left-0 w-[400px] h-[400px] decoration-blob bg-coral-300 opacity-10" />

      {/* Header */}
      <header className="relative z-10 glass-strong border-b border-primary-100 dark:border-primary-800">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center gap-4">
          <button onClick={() => navigate('/home')}
            className="flex items-center gap-2 text-slate-500 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors font-medium">
            <ArrowLeft className="w-5 h-5" />
            <span>{t('common.back')}</span>
          </button>
          <div className="w-px h-6 bg-primary-100 dark:bg-primary-800" />
          <h1 className="text-slate-800 dark:text-slate-200 font-bold">{t('generate.title')}</h1>
        </div>
      </header>

      {/* Step progress bar */}
      <div className="relative z-10 max-w-5xl mx-auto w-full px-6 pt-6">
        <div className="glass-strong rounded-2xl p-4 shadow-soft mb-6">
          <div className="flex items-center justify-between">
            {STEP_KEYS.map((stepKey, i) => (
              <div key={stepKey} className="flex items-center flex-1">
                <div className="flex items-center gap-2">
                  <div className={`step-dot ${currentStep > i + 1 ? 'step-dot-done' : currentStep === i + 1 ? 'step-dot-active' : 'step-dot-pending'}`} />
                  <span className={`text-sm font-semibold ${
                    currentStep === i + 1 ? 'text-primary-600 dark:text-primary-400' :
                    currentStep > i + 1 ? 'text-mint-600 dark:text-mint-400' : 'text-slate-400 dark:text-slate-500'
                  }`}>{t(stepKey)}</span>
                </div>
                {i < STEP_KEYS.length - 1 && (
                  <div className={`flex-1 mx-4 h-0.5 rounded-full ${currentStep > i + 1 ? 'bg-mint-300 dark:bg-mint-700' : 'bg-primary-100 dark:bg-primary-800'}`} />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <main className="relative z-10 flex-1 p-6 pt-0 overflow-y-auto">
        <div className="max-w-5xl mx-auto">
          {/* ───── Step 1: 时间 & 仓库 ───── */}
          {currentStep === 1 && (
            <div className="glass-strong rounded-3xl p-8 shadow-medium">
              {/* 日期选择 */}
              <div className="mb-8">
                <h2 className="font-display text-lg font-bold text-slate-800 dark:text-slate-200 mb-4 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-primary-500" />
                  {t('generate.timeRange')}
                </h2>
                <div className="flex flex-wrap gap-2 mb-4">
                  {quickDates.map(q => (
                    <button
                      key={q.key}
                      onClick={() => {
                        const { start, end } = q.get()
                        setDateRange(start, end)
                      }}
                      className="px-4 py-2 rounded-2xl border border-primary-200 dark:border-primary-700 text-primary-600 dark:text-primary-400 font-semibold text-sm hover:bg-primary-50 dark:hover:bg-primary-900/30 hover:border-primary-300 dark:hover:border-primary-600 transition-all"
                    >{t(`generate.${q.key}`)}</button>
                  ))}
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="date"
                    value={startDate ? format(new Date(startDate), 'yyyy-MM-dd') : ''}
                    onChange={(e) => e.target.value && setDateRange(e.target.value, endDate || format(new Date(), 'yyyy-MM-dd'))}
                    className="input-glass flex-1"
                  />
                  <span className="text-slate-400 dark:text-slate-500 font-medium">{t('generate.to')}</span>
                  <input
                    type="date"
                    value={endDate ? format(new Date(endDate), 'yyyy-MM-dd') : ''}
                    onChange={(e) => e.target.value && setDateRange(startDate || format(new Date(), 'yyyy-MM-dd'), e.target.value)}
                    className="input-glass flex-1"
                  />
                </div>
              </div>

              {/* 仓库列表 */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-lg font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                    <FolderOpen className="w-5 h-5 text-primary-500" />
                    {t('generate.gitRepos')}
                  </h2>
                  <button onClick={handleAddDirectory}
                    className="btn-primary flex items-center gap-2 text-sm py-2 px-4">
                    <Plus className="w-4 h-4" />
                    {t('generate.addRepo')}
                  </button>
                </div>

                {localPaths.length === 0 ? (
                  <div className="text-center py-12 rounded-2xl bg-primary-50/50 dark:bg-primary-900/20 border border-dashed border-primary-200 dark:border-primary-800">
                    <FolderOpen className="w-12 h-12 text-primary-300 mx-auto mb-3" />
                    <p className="font-semibold text-slate-500 dark:text-slate-400">{t('generate.noRepo')}</p>
                    <p className="text-sm text-slate-400 dark:text-slate-500">{t('generate.noRepoDesc')}</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {localPaths.map(path => (
                      <div key={path} className="rounded-2xl border border-primary-100 dark:border-primary-800 bg-white/60 dark:bg-slate-800/40 backdrop-blur overflow-hidden">
                        {/* Repo header */}
                        <div className="flex items-center justify-between p-4 bg-primary-50/50 dark:bg-primary-900/20 border-b border-primary-100 dark:border-primary-800">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-coral-400 flex items-center justify-center shadow-sm">
                              <GitPullRequest className="w-4 h-4 text-white" />
                            </div>
                            <div>
                              <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm">{path.split(/[/\\]/).pop()}</p>
                              <p className="text-xs text-slate-400 dark:text-slate-500 truncate max-w-md">{path}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {repoStatus[path] === undefined ? (
                              <button onClick={handleCheckRepos}
                                className="text-xs text-primary-500 dark:text-primary-400 font-medium hover:text-primary-600 dark:hover:text-primary-300 px-3 py-1.5 rounded-xl bg-primary-50 dark:bg-primary-900/30 border border-primary-200 dark:border-primary-700">
                                {t('generate.checkRepo')}
                              </button>
                            ) : repoStatus[path] ? (
                              <span className="text-xs font-semibold text-mint-600 dark:text-mint-400 bg-mint-50 dark:bg-mint-900/30 px-3 py-1.5 rounded-xl border border-mint-200 dark:border-mint-800 flex items-center gap-1">
                                <Check className="w-3 h-3" />{t('generate.validRepo')}
                              </span>
                            ) : (
                              <span className="text-xs font-semibold text-coral-600 dark:text-coral-400 bg-coral-50 dark:bg-coral-900/30 px-3 py-1.5 rounded-xl border border-coral-200 dark:border-coral-800 flex items-center gap-1">
                                <X className="w-3 h-3" />{t('generate.invalidRepo')}
                              </span>
                            )}
                            <button onClick={() => handleRemoveDirectory(path)}
                              className="p-1.5 text-slate-400 hover:text-coral-500 hover:bg-coral-50 dark:hover:bg-coral-900/30 rounded-xl transition-all">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* 分支 & 作者选择 */}
                        {repoStatus[path] && (
                          <div className="p-4 space-y-4">
                            {/* 分支 */}
                            <div>
                              <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                                  <GitPullRequest className="w-3.5 h-3.5" />
                                  <span>{t('generate.selectBranches')}</span>
                                  {loadingBranches[path] && <Loader2 className="w-3 h-3 animate-spin text-primary-400" />}
                                </div>
                                {repoBranches[path] && repoBranches[path].length > 0 && (
                                  <div className="flex items-center gap-2 text-xs">
                                    <button onClick={() => selectAllBranches(path)}
                                      className="text-primary-500 hover:text-primary-600 font-semibold">{t('generate.selectAll')}</button>
                                    <span className="text-slate-300 dark:text-slate-600">|</span>
                                    <button onClick={() => clearAllBranches(path)}
                                      className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300">{t('generate.clearAll')}</button>
                                  </div>
                                )}
                              </div>
                              {loadingBranches[path] ? (
                                <p className="text-xs text-slate-400 dark:text-slate-500 py-2">{t('generate.scanningBranches')}</p>
                              ) : repoBranches[path] && repoBranches[path].length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                  {repoBranches[path].map(branch => (
                                    <button key={branch} onClick={() => toggleBranch(path, branch)}
                                      className={`tag-chip ${selectedBranches[path]?.has(branch) ? 'tag-chip-active bg-primary-500' : 'tag-chip-inactive'}`}>
                                      {selectedBranches[path]?.has(branch) && <Check className="w-3 h-3" />}
                                      {branch}
                                    </button>
                                  ))}
                                </div>
                              ) : (
                                <p className="text-xs text-slate-400 dark:text-slate-500">{t('generate.noBranch')}</p>
                              )}
                              {repoBranches[path] && (
                                <p className="mt-1.5 text-xs text-slate-400 dark:text-slate-500">
                                  {t('generate.selected')} {selectedBranches[path]?.size || 0}/{repoBranches[path].length}
                                  {(!selectedBranches[path] || selectedBranches[path].size === 0) &&
                                    <span className="ml-1 text-amber-500 dark:text-amber-400">{t('generate.branchesHint')}</span>}
                                </p>
                              )}
                            </div>

                            {/* 作者 */}
                            <div>
                              <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                                  <Users className="w-3.5 h-3.5" />
                                  <span>{t('generate.selectAuthors')}</span>
                                  {loadingAuthors[path] && <Loader2 className="w-3 h-3 animate-spin text-coral-400" />}
                                </div>
                                {repoAuthors[path] && repoAuthors[path].length > 0 && (
                                  <div className="flex items-center gap-2 text-xs">
                                    <button onClick={() => selectAllAuthors(path)}
                                      className="text-coral-500 hover:text-coral-600 font-semibold">{t('generate.selectAll')}</button>
                                    <span className="text-slate-300 dark:text-slate-600">|</span>
                                    <button onClick={() => clearAllAuthors(path)}
                                      className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300">{t('generate.clearAll')}</button>
                                  </div>
                                )}
                              </div>
                              {loadingAuthors[path] ? (
                                <p className="text-xs text-slate-400 dark:text-slate-500 py-2">{t('generate.scanningAuthors')}</p>
                              ) : repoAuthors[path] && repoAuthors[path].length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                  {repoAuthors[path].map(author => (
                                    <button key={author.email} onClick={() => toggleAuthor(path, author.email)}
                                      className={`tag-chip ${selectedAuthors[path]?.has(author.email) ? 'tag-chip-active bg-coral-500' : 'tag-chip-inactive'}`}>
                                      {selectedAuthors[path]?.has(author.email) && <Check className="w-3 h-3" />}
                                      <span>{author.name}</span>
                                      <span className="opacity-70">({author.email})</span>
                                    </button>
                                  ))}
                                </div>
                              ) : (
                                <p className="text-xs text-slate-400 dark:text-slate-500">{t('generate.noAuthor')}</p>
                              )}
                              {repoAuthors[path] && (
                                <p className="mt-1.5 text-xs text-slate-400 dark:text-slate-500">
                                  {t('generate.selected')} {selectedAuthors[path]?.size || 0}/{repoAuthors[path].length}
                                  {(!selectedAuthors[path] || selectedAuthors[path].size === 0) &&
                                    <span className="ml-1 text-amber-500 dark:text-amber-400">{t('generate.authorsHint')}</span>}
                                </p>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* 下一步按钮 */}
                <div className="mt-8 flex justify-end">
                  <button
                    onClick={handleFetchCommits}
                    disabled={loading || localPaths.length === 0 || !startDate || !endDate}
                    className="btn-primary flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? <><Loader2 className="w-5 h-5 animate-spin" />{t('generate.fetchCommits')}...</>
                      : <><GitCommit className="w-5 h-5" />{t('generate.fetchCommits')}</>}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ───── Step 2: 数据抓取 ───── */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div className="glass-strong rounded-3xl p-8 shadow-medium">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="font-display text-lg font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                    <GitCommit className="w-5 h-5 text-primary-500" />
                    Commit {t('generate.commits')}
                  </h2>
                  <div className="flex items-center gap-3">
                    <button onClick={copyCommits} disabled={copying || commits.filter(c => c.selected).length === 0}
                      className="btn-outline flex items-center gap-2 text-sm py-2 px-4">
                      {copiedAll ? <><Check className="w-4 h-4" />{t('generate.copied')}</> : <><Copy className="w-4 h-4" />{t('generate.copyContent')}</>}
                    </button>
                  </div>
                </div>

                <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                  {t('generate.total')} {commits.length} {t('generate.commits')}，{t('generate.selected')} {commits.filter(c => c.selected).length} {t('generate.commits')}
                </p>

                <div className="space-y-2 max-h-[500px] overflow-y-auto">
                  {commits.map(commit => (
                    <button key={commit.id}
                      onClick={() => toggleCommitSelection(commit.id)}
                      className={`w-full text-left p-4 rounded-2xl border transition-all ${
                        commit.selected
                          ? 'bg-primary-50 dark:bg-primary-900/20 border-primary-200 dark:border-primary-700 shadow-sm'
                          : 'bg-white/50 dark:bg-slate-800/30 border-slate-100 dark:border-slate-700 hover:border-primary-200 dark:hover:border-primary-700'
                      }`}>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">{commit.message}</p>
                          <div className="flex items-center gap-3 mt-2">
                            <span className="text-xs text-slate-400 dark:text-slate-500">
                              {format(new Date(commit.date), 'MM-dd HH:mm')}
                            </span>
                            <span className="text-xs text-primary-400 font-mono truncate">{commit.id.slice(0, 8)}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <button onClick={(e) => { e.stopPropagation(); copySingle(commit.id, commit.message) }}
                            className="p-1.5 rounded-lg hover:bg-primary-100 dark:hover:bg-primary-800 text-slate-400 hover:text-primary-500 transition-all">
                            {copiedCommitId === commit.id ? <Check className="w-4 h-4 text-mint-500" /> : <Copy className="w-4 h-4" />}
                          </button>
                          <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${
                            commit.selected ? 'bg-primary-500 border-primary-500' : 'border-slate-300 dark:border-slate-600'
                          }`}>
                            {commit.selected && <Check className="w-3 h-3 text-white" />}
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-between">
                <button onClick={() => setCurrentStep(1)} className="btn-ghost">
                  <ArrowLeft className="w-4 h-4 inline mr-1" />{t('common.back')}
                </button>
                <div className="flex flex-col items-end gap-2">
                  {generateError && (
                    <div className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 max-w-md">
                      <X className="w-4 h-4 text-red-500 flex-shrink-0" />
                      <span className="text-sm text-red-600 dark:text-red-400">{generateError}</span>
                      <button onClick={() => setGenerateError(null)} className="ml-1 text-red-400 hover:text-red-600 flex-shrink-0">
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                  <button onClick={handleGenerate}
                    disabled={generating || commits.filter(c => c.selected).length === 0}
                    className="btn-primary flex items-center gap-2 disabled:opacity-50">
                    {generating
                      ? <><Loader2 className="w-5 h-5 animate-spin" />{t('generate.generating')}...</>
                      : <><Sparkles className="w-5 h-5" />{t('generate.generateWithAI')}</>}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ───── Step 3: AI 生成 ───── */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div className="glass-strong rounded-3xl p-8 shadow-medium">
                <div className="flex items-center gap-2 mb-6">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-coral-400 to-primary-400 flex items-center justify-center shadow-sm">
                    <Bot className="w-5 h-5 text-white" />
                  </div>
                  <h2 className="font-display text-lg font-bold text-slate-800 dark:text-slate-200">{t('generate.prompt')}</h2>
                </div>
                <textarea
                  value={weeklyPrompt}
                  onChange={(e) => setWeeklyPrompt(e.target.value)}
                  className="input-glass min-h-[120px] resize-y"
                  placeholder={t('generate.prompt')}
                />
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">{t('generate.emptyPromptHint')}</p>
              </div>

              <div className="glass-strong rounded-3xl p-8 shadow-medium">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="font-display text-lg font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-coral-500" />
                    {t('generate.generatedResult')}
                  </h2>
                  <div className="flex items-center gap-3">
                    <button onClick={copyContent} disabled={copying}
                      className="btn-outline flex items-center gap-2 text-sm py-2 px-4">
                      {copied ? <><Check className="w-4 h-4" />{t('generate.copied')}</> : <><Copy className="w-4 h-4" />{t('generate.copyContent')}</>}
                    </button>
                    <button onClick={() => { setGenerateError(null); handleGenerate() }} disabled={generating}
                      className="btn-outline flex items-center gap-2 text-sm py-2 px-4">
                      <Sparkles className="w-4 h-4" />{t('generate.generateAnother')}
                    </button>
                  </div>
                </div>
                <div className="prose prose-slate max-w-none text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                  {content || (
                    <p className="text-slate-400 dark:text-slate-500 text-center py-12">{t('generate.generating')}...</p>
                  )}
                </div>
              </div>

              <div className="flex justify-between">
                <button onClick={() => { setCurrentStep(2); setContent('') }} className="btn-ghost">
                  <ArrowLeft className="w-4 h-4 inline mr-1" />{t('common.back')}
                </button>
                <button onClick={() => { handleSaveHistory(); setCurrentStep(4) }}
                  disabled={!content}
                  className="btn-primary flex items-center gap-2">
                  <Check className="w-5 h-5" />{t('generate.saveHistory')}
                </button>
              </div>
            </div>
          )}

          {/* ───── Step 4: 完成 ───── */}
          {currentStep === 4 && (
            <div className="glass-strong rounded-3xl p-12 shadow-medium text-center max-w-lg mx-auto">
              <div className="relative inline-flex mb-6">
                <div className="absolute inset-0 w-24 h-24 rounded-3xl bg-gradient-to-br from-mint-300 via-primary-300 to-coral-300 blur-2xl opacity-40 animate-pulse-soft" />
                <div className="relative w-24 h-24 rounded-3xl bg-gradient-to-br from-mint-400 to-primary-500 shadow-glow flex items-center justify-center">
                  <Check className="w-12 h-12 text-white" />
                </div>
              </div>
              <h2 className="font-display text-2xl font-bold text-slate-800 dark:text-slate-100 mb-3">{t('generate.done')}</h2>
              <p className="text-slate-500 dark:text-slate-400 mb-8">{t('settings.noHistoryDesc')}</p>
              <div className="flex items-center justify-center gap-3">
                <button onClick={() => { setCurrentStep(3) }}
                  className="btn-ghost">
                  {t('generate.generatedResult')}
                </button>
                <button onClick={() => { resetReport(); navigate('/home') }}
                  className="btn-primary">
                  {t('generate.backHome')}
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
