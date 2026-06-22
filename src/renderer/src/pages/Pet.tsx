import { useState, useEffect, useRef, useCallback } from 'react'
import Lottie from 'lottie-react'
import {
  FolderOpen,
  ChevronDown,
  ChevronUp,
  GitBranch,
  Users,
  Calendar,
  FileText,
  Sparkles,
  Loader2,
  Copy,
  Check,
  Trash2,
  MousePointer2,
  Settings,
  X
} from 'lucide-react'
import { usePetStore } from '../stores/petStore'
import { useAuthStore } from '../stores/authStore'
import { useSettingsStore } from '../stores/settingsStore'
import { useReportStore } from '../stores/reportStore'
import { format, startOfWeek, endOfWeek, subWeeks, startOfMonth, endOfMonth, subMonths } from 'date-fns'
import catAnimation from '../../../../resources/cat-movement.json'

// 时间范围快捷选项
const TIME_PRESETS = [
  { label: '本周', key: 'thisWeek' },
  { label: '上周', key: 'lastWeek' },
  { label: '本月', key: 'thisMonth' },
  { label: '上月', key: 'lastMonth' }
]

export default function Pet() {
  const {
    expanded,
    repos,
    selectedRepos,
    authors,
    selectedAuthor,
    branches,
    selectedBranches,
    since,
    until,
    reportType,
    generating,
    reportContent,
    showReport,
    setExpanded,
    addRepos,
    removeRepo,
    toggleRepo,
    setAuthors,
    setSelectedAuthor,
    setBranches,
    setSelectedBranch,
    setDateRange,
    setReportType,
    setGenerating,
    setReportContent,
    setShowReport,
  } = usePetStore()

  const { gitEmail } = useAuthStore()
  const { aiConfig } = useSettingsStore()
  const { addHistory } = useReportStore()

  const [isDragging, setIsDragging] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [loadingAuthors, setLoadingAuthors] = useState(false)
  const [loadingBranches, setLoadingBranches] = useState(false)
  const [loadingCommits, setLoadingCommits] = useState(false)
  const [commits, setCommits] = useState<any[]>([])
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [commitCopied, setCommitCopied] = useState<string | null>(null)
  const [showRepoPanel, setShowRepoPanel] = useState(false)
  const [showTimePanel, setShowTimePanel] = useState(false)
  const [showAuthorPanel, setShowAuthorPanel] = useState(false)
  const [showBranchPanel, setShowBranchPanel] = useState(false)
  const [showCommitPanel, setShowCommitPanel] = useState(false)

  const [showSettingsPanel, setShowSettingsPanel] = useState(false)
  const settingsBtnRef = useRef<HTMLButtonElement>(null)
  const [settingsStyle, setSettingsStyle] = useState<{ top: number; right: number }>({ top: 0, right: 0 })
  const [allCommitsCopied, setAllCommitsCopied] = useState(false)

  // 拖拽计数器，解决闪烁问题
  const dragCounter = useRef(0)

  // 拖拽状态（用 ref 避免闭包问题）
  const dragState = useRef({
    isDragging: false,
    startX: 0,
    startY: 0,
    hasMoved: false,
    target: null as HTMLElement | null,
    startTime: 0
  })

  useEffect(() => {
    document.body.classList.add('pet-mode')
    return () => {
      document.body.classList.remove('pet-mode')
    }
  }, [])

  // 初始化默认时间范围
  useEffect(() => {
    if (!since || !until) {
      const now = new Date()
      const start = startOfWeek(now, { weekStartsOn: 1 })
      const end = endOfWeek(now, { weekStartsOn: 1 })
      setDateRange(format(start, 'yyyy-MM-dd'), format(end, 'yyyy-MM-dd'))
    }
  }, [])

  // 从已有的 gitLocalPaths 加载仓库
  useEffect(() => {
    async function initRepos() {
      const { gitLocalPaths } = useAuthStore.getState()
      if (gitLocalPaths && gitLocalPaths.length > 0) {
        await feedRepos(gitLocalPaths)
      }
    }
    initRepos()
  }, [])

  // 窗口高度自适应：根据实际内容高度动态调整（展开/收起都适用）
  useEffect(() => {
    const timer = setTimeout(() => {
      const height = document.documentElement.scrollHeight
      // 收起态最小 120px，展开态最小 320px，最大 640px
      const minHeight = expanded ? 320 : 120
      const maxHeight = expanded ? 640 : 160
      const targetHeight = Math.max(minHeight, Math.min(maxHeight, height))
      window.electronAPI.pet.resizeHeight(targetHeight).catch(console.error)
    }, 50) // 稍微延迟确保渲染完成
    return () => clearTimeout(timer)
  }, [expanded, showSettingsPanel, commits.length, showReport, reportContent, repos.length, authors.length, showRepoPanel, showTimePanel, showAuthorPanel, showBranchPanel, showCommitPanel, error, dragOver])

  // 判断元素是否为交互元素（按钮、输入框等）
  const isInteractive = (el: HTMLElement): boolean => {
    return el.closest('button, input, select, textarea, a, label, [role="button"]') !== null
  }

  // 手动拖拽窗口
  const onMouseMove = useCallback((e: MouseEvent) => {
    const ds = dragState.current
    if (!ds.isDragging) return
    const dx = e.screenX - ds.startX
    const dy = e.screenY - ds.startY
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      ds.hasMoved = true
    }
    window.electronAPI.pet.moveDelta(dx, dy).catch(console.error)
    ds.startX = e.screenX
    ds.startY = e.screenY
  }, [])

  const onMouseUp = useCallback(() => {
    const ds = dragState.current
    // 如果没移动，视为点击
    if (!ds.hasMoved && ds.target) {
      const catEl = ds.target.closest('.pet-cat')
      if (catEl && !expandedRef.current) {
        setExpanded(true)
      }
    }
    ds.isDragging = false
    setIsDragging(false)
    window.removeEventListener('mousemove', onMouseMove)
    window.removeEventListener('mouseup', onMouseUp)
  }, [])

  const handleMouseDown = (e: React.MouseEvent) => {
    if (isInteractive(e.target as HTMLElement)) return
    dragState.current = {
      isDragging: true,
      startX: e.screenX,
      startY: e.screenY,
      hasMoved: false,
      target: e.target as HTMLElement,
      startTime: Date.now()
    }
    setIsDragging(true)
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
  }

  // 拖拽投喂文件夹（修复闪烁：用计数器判断真正离开）
  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    dragCounter.current += 1
    if (dragCounter.current === 1) {
      setDragOver(true)
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    dragCounter.current -= 1
    if (dragCounter.current <= 0) {
      dragCounter.current = 0
      setDragOver(false)
    }
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    dragCounter.current = 0
    setDragOver(false)
    const paths: string[] = []
    for (let i = 0; i < e.dataTransfer.files.length; i++) {
      const f = e.dataTransfer.files[i] as any
      if (f?.path) {
        paths.push(f.path)
      }
    }
    if (paths.length > 0) {
      await feedRepos(paths)
    }
  }

  const feedRepos = async (paths: string[]) => {
    try {
      const result = await window.electronAPI.pet.checkRepos(paths)
      if (result.success && result.repos.length > 0) {
        const newRepos = result.repos.map((r: any) => ({ path: r.path, name: r.name }))
        addRepos(newRepos)
        await loadAuthorsAndBranches([...selectedRepos, ...newRepos.map((r: any) => r.path)])
      } else {
        setError('未找到有效的 Git 仓库')
        setTimeout(() => setError(null), 3000)
      }
    } catch (err) {
      console.error('feedRepos error:', err)
    }
  }

  const loadAuthorsAndBranches = async (paths: string[]) => {
    if (paths.length === 0) return
    setLoadingAuthors(true)
    setLoadingBranches(true)
    try {
      const [authorsResult, branchesResult] = await Promise.all([
        window.electronAPI.pet.getAuthorsMulti(paths),
        window.electronAPI.pet.getBranchesMulti(paths)
      ])
      if (authorsResult.success) {
        setAuthors(authorsResult.authors)
        if (gitEmail && authorsResult.authors.some((a: any) => a.email === gitEmail)) {
          setSelectedAuthor(gitEmail)
        } else if (authorsResult.authors.length > 0) {
          setSelectedAuthor(authorsResult.authors[0].email)
        }
      }
      if (branchesResult.success) {
        setBranches(branchesResult.branches)
        // 默认全选所有分支
        const defaults: Record<string, string[]> = {}
        Object.entries(branchesResult.branches).forEach(([path, list]) => {
          if (list.length > 0) {
            defaults[path] = [list[0]]
          }
        })
        Object.entries(defaults).forEach(([path, list]) => {
          list.forEach((b) => setSelectedBranch(path, b))
        })
      }
    } catch (err) {
      console.error('loadAuthorsAndBranches error:', err)
    } finally {
      setLoadingAuthors(false)
      setLoadingBranches(false)
    }
  }

  const fetchCommits = async () => {
    if (selectedRepos.length === 0) {
      setError('请先投喂仓库')
      setTimeout(() => setError(null), 3000)
      return
    }
    if (!since || !until) {
      setError('请选择时间范围')
      setTimeout(() => setError(null), 3000)
      return
    }
    setLoadingCommits(true)
    setError(null)
    try {
      const result = await window.electronAPI.pet.getCommitsMulti({
        paths: selectedRepos,
        since,
        until,
        authorEmail: selectedAuthor,
        refs: selectedBranches
      })
      if (result.success) {
        setCommits(result.commits)
        if (result.commits.length === 0) {
          setError('该时间段没有提交记录')
        }
      } else {
        setError(result.error || '获取提交记录失败')
      }
    } catch (err: any) {
      setError(err.message || '获取提交记录失败')
    } finally {
      setLoadingCommits(false)
    }
  }

  const generateReport = async () => {
    if (commits.length === 0) {
      setError('请先获取提交记录')
      setTimeout(() => setError(null), 3000)
      return
    }
    if (!aiConfig?.apiKey) {
      setError('请先配置 AI API')
      setTimeout(() => setError(null), 3000)
      return
    }
    setGenerating(true)
    setError(null)
    try {
      const result = await window.electronAPI.ai.generateReport(
        aiConfig,
        commits.map((c) => ({ ...c, selected: true })),
        reportType,
        aiConfig.style || 'detailed',
        aiConfig.customPrompt
          ? aiConfig.customPrompt
          : reportType === 'weekly'
            ? '请根据以下 Git 提交记录生成一份周报，格式：一.新增 1.xxxx 2.xxxx 二.修改 1.xxxx 2.xxxx'
            : '请根据以下 Git 提交记录生成一份月报，包含本月工作内容、主要成果、遇到的挑战和下月计划：'
      )
      if (result.success) {
        setReportContent(result.content)
        setShowReport(true)
        addHistory({
          id: Date.now().toString(),
          type: reportType,
          title: `${reportType === 'weekly' ? '周报' : '月报'} - ${format(new Date(), 'yyyy-MM-dd')}`,
          createdAt: new Date().toISOString(),
          startDate: since,
          endDate: until,
          summary: result.content.slice(0, 200) + '...'
        })
      } else {
        setError(result.error || '生成报告失败')
      }
    } catch (err: any) {
      setError(err.message || '生成报告失败')
    } finally {
      setGenerating(false)
    }
  }

  const copyReport = async () => {
    await window.electronAPI.clipboard.writeText(reportContent)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const copyCommit = async (commit: any) => {
    const text = `[${format(new Date(commit.date), 'yyyy-MM-dd')}] ${commit.authorName}: ${commit.message}`
    await window.electronAPI.clipboard.writeText(text)
    setCommitCopied(commit.id)
    setTimeout(() => setCommitCopied(null), 2000)
  }

  const copyAllCommits = async () => {
    const text = commits
      .map((c) => `[${format(new Date(c.date), 'yyyy-MM-dd')}] ${c.authorName}: ${c.message.split('\n')[0]}`)
      .join('\n')
    await window.electronAPI.clipboard.writeText(text)
    setAllCommitsCopied(true)
    setTimeout(() => setAllCommitsCopied(false), 2000)
  }

  const applyTimePreset = (key: string) => {
    const now = new Date()
    let start: Date, end: Date
    switch (key) {
      case 'thisWeek':
        start = startOfWeek(now, { weekStartsOn: 1 })
        end = endOfWeek(now, { weekStartsOn: 1 })
        break
      case 'lastWeek':
        start = startOfWeek(subWeeks(now, 1), { weekStartsOn: 1 })
        end = endOfWeek(subWeeks(now, 1), { weekStartsOn: 1 })
        break
      case 'thisMonth':
        start = startOfMonth(now)
        end = endOfMonth(now)
        break
      case 'lastMonth':
        start = startOfMonth(subMonths(now, 1))
        end = endOfMonth(subMonths(now, 1))
        break
      default:
        return
    }
    setDateRange(format(start, 'yyyy-MM-dd'), format(end, 'yyyy-MM-dd'))
  }

  // 收起态：只显示小猫（可点击展开，可拖拽移动窗口）
  if (!expanded) {
    return (
      <div
        className="flex flex-col items-center justify-center w-full p-3 select-none"
        style={{ background: 'transparent' }}
        onMouseDown={handleMouseDown}
      >
        <div className="relative transition-all duration-300 cursor-pointer pet-cat">
          <Lottie
            animationData={catAnimation}
            loop={true}
            style={{ width: 100, height: 100, pointerEvents: 'none' }}
          />
          {repos.length > 0 && (
            <div className="absolute z-10 flex items-center justify-center w-5 h-5 text-xs font-bold text-white rounded-full shadow-md -top-1 -right-1 bg-rose-500">
              {repos.length}
            </div>
          )}
        </div>
      </div>
    )
  }

  // 展开态：显示操作面板（高度由内容自然撑开）
  return (
    <div
      className="relative flex flex-col w-full border shadow-2xl bg-white/95 backdrop-blur-xl rounded-2xl border-slate-200/50"
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* 头部 - 拖拽手柄 */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 shrink-0" onMouseDown={handleMouseDown}>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6" onMouseDown={(e) => e.stopPropagation()}>
            <Lottie animationData={catAnimation} loop={true} style={{ width: 24, height: 24 }} />
          </div>
          <span className="text-xs font-semibold text-slate-700">Git 小猫</span>
          {dragOver && <span className="text-xs font-medium text-rose-500">松开投喂</span>}
        </div>
        <div className="flex items-center gap-1">
          <button
            ref={settingsBtnRef}
            className="p-1 transition-colors rounded-full hover:bg-slate-100"
            onClick={() => {
              if (settingsBtnRef.current) {
                const rect = settingsBtnRef.current.getBoundingClientRect()
                const parentRect = settingsBtnRef.current.closest('.relative')?.getBoundingClientRect()
                if (parentRect) {
                  setSettingsStyle({
                    top: rect.bottom - parentRect.top + 4,
                    right: parentRect.right - rect.right
                  })
                }
              }
              setShowSettingsPanel(true)
            }}
            title="AI 设置"
          >
            <Settings className="w-3.5 h-3.5 text-slate-500" />
          </button>
          <button
            className="p-1 transition-colors rounded-full hover:bg-slate-100"
            onClick={() => setExpanded(false)}
            title="收起"
          >
            <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
          </button>
        </div>
      </div>

      {/* 错误提示 */}
      {error && (
        <div className="mx-3 mt-2 px-3 py-1.5 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-600 shrink-0">
          {error}
        </div>
      )}

      {/* 内容区域（最大高度限制，超出内部滚动） */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-2 min-h-0 max-h-[520px]">
        {/* 仓库投喂区 */}
        <div className="bg-slate-50 rounded-xl p-2.5">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5">
              <FolderOpen className="w-3.5 h-3.5 text-slate-500" />
              <span className="text-xs font-semibold text-slate-700">投喂的仓库</span>
              <span className="text-xs text-slate-400">({repos.length})</span>
            </div>
            <button
              className="p-1 transition-colors rounded-full hover:bg-slate-200"
              onClick={() => setShowRepoPanel(!showRepoPanel)}
            >
              {showRepoPanel ? <ChevronUp className="w-3 h-3 text-slate-500" /> : <ChevronDown className="w-3 h-3 text-slate-500" />}
            </button>
          </div>

          {repos.length === 0 && (
            <div className="py-3 text-center border-2 border-dashed rounded-lg border-slate-200">
              <MousePointer2 className="w-4 h-4 mx-auto mb-1 text-slate-300" />
              <p className="text-xs text-slate-400">拖拽文件夹到这里</p>
            </div>
          )}

          {showRepoPanel && repos.length > 0 && (
            <div className="mt-1 space-y-1">
              {repos.map((repo) => (
                <div
                  key={repo.path}
                  className={`flex items-center justify-between px-2 py-1.5 rounded-lg text-xs transition-colors ${
                    selectedRepos.includes(repo.path) ? 'bg-teal-50 border border-teal-200' : 'bg-white border border-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={selectedRepos.includes(repo.path)}
                      onChange={() => toggleRepo(repo.path)}
                      className="w-3 h-3 rounded accent-teal-500 shrink-0"
                    />
                    <span className="font-medium truncate text-slate-700">{repo.name}</span>
                  </div>
                  <button
                    className="p-0.5 rounded hover:bg-rose-100 transition-colors shrink-0"
                    onClick={() => removeRepo(repo.path)}
                  >
                    <Trash2 className="w-3 h-3 text-rose-400" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 时间范围 */}
        <div className="bg-slate-50 rounded-xl p-2.5">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              <span className="text-xs font-semibold text-slate-700">时间范围</span>
            </div>
            <button
              className="p-1 transition-colors rounded-full hover:bg-slate-200"
              onClick={() => setShowTimePanel(!showTimePanel)}
            >
              {showTimePanel ? <ChevronUp className="w-3 h-3 text-slate-500" /> : <ChevronDown className="w-3 h-3 text-slate-500" />}
            </button>
          </div>

          {showTimePanel && (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1">
                {TIME_PRESETS.map((preset) => (
                  <button
                    key={preset.key}
                    className="px-2 py-1 text-xs transition-colors bg-white border rounded-lg border-slate-200 text-slate-600 hover:bg-teal-50 hover:border-teal-300"
                    onClick={() => applyTimePreset(preset.key)}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="date"
                  value={since}
                  onChange={(e) => setDateRange(e.target.value, until)}
                  className="flex-1 px-2 py-1 text-xs bg-white border rounded-lg border-slate-200 text-slate-700 focus:outline-none focus:border-teal-400"
                />
                <input
                  type="date"
                  value={until}
                  onChange={(e) => setDateRange(since, e.target.value)}
                  className="flex-1 px-2 py-1 text-xs bg-white border rounded-lg border-slate-200 text-slate-700 focus:outline-none focus:border-teal-400"
                />
              </div>
              <div className="flex gap-2">
                <button
                  className={`flex-1 px-2 py-1 rounded-lg text-xs font-medium transition-colors ${
                    reportType === 'weekly' ? 'bg-teal-500 text-white' : 'bg-white border border-slate-200 text-slate-600'
                  }`}
                  onClick={() => setReportType('weekly')}
                >
                  周报
                </button>
                <button
                  className={`flex-1 px-2 py-1 rounded-lg text-xs font-medium transition-colors ${
                    reportType === 'monthly' ? 'bg-teal-500 text-white' : 'bg-white border border-slate-200 text-slate-600'
                  }`}
                  onClick={() => setReportType('monthly')}
                >
                  月报
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 作者选择 */}
        {authors.length > 0 && (
          <div className="bg-slate-50 rounded-xl p-2.5">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-slate-500" />
                <span className="text-xs font-semibold text-slate-700">提交人</span>
                {loadingAuthors && <Loader2 className="w-3 h-3 animate-spin text-slate-400" />}
              </div>
              <button
                className="p-1 transition-colors rounded-full hover:bg-slate-200"
                onClick={() => setShowAuthorPanel(!showAuthorPanel)}
              >
                {showAuthorPanel ? <ChevronUp className="w-3 h-3 text-slate-500" /> : <ChevronDown className="w-3 h-3 text-slate-500" />}
              </button>
            </div>
            {showAuthorPanel && (
              <div className="max-h-[160px] overflow-y-auto space-y-1">
                {authors.map((author) => (
                  <label
                    key={author.email}
                    className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs cursor-pointer transition-colors ${
                      selectedAuthor === author.email ? 'bg-teal-50 border border-teal-200' : 'bg-white border border-slate-100 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="author"
                      checked={selectedAuthor === author.email}
                      onChange={() => setSelectedAuthor(author.email)}
                      className="w-3 h-3 accent-teal-500"
                    />
                    <div className="min-w-0">
                      <div className="font-medium truncate text-slate-700">{author.name}</div>
                      <div className="truncate text-slate-400">{author.email}</div>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 分支多选 */}
        {Object.keys(branches).length > 0 && (
          <div className="bg-slate-50 rounded-xl p-2.5">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <GitBranch className="w-3.5 h-3.5 text-slate-500" />
                <span className="text-xs font-semibold text-slate-700">分支</span>
                {loadingBranches && <Loader2 className="w-3 h-3 animate-spin text-slate-400" />}
              </div>
              <button
                className="p-1 transition-colors rounded-full hover:bg-slate-200"
                onClick={() => setShowBranchPanel(!showBranchPanel)}
              >
                {showBranchPanel ? <ChevronUp className="w-3 h-3 text-slate-500" /> : <ChevronDown className="w-3 h-3 text-slate-500" />}
              </button>
            </div>
            {showBranchPanel && (
              <div className="max-h-[160px] overflow-y-auto space-y-2">
                {Object.entries(branches).map(([repoPath, branchList]) => {
                  const repo = repos.find((r) => r.path === repoPath)
                  if (!repo || !selectedRepos.includes(repoPath)) return null
                  const selected = selectedBranches[repoPath] || []
                  return (
                    <div key={repoPath} className="p-2 bg-white border rounded-lg border-slate-100">
                      <div className="text-xs font-medium text-slate-600 mb-1.5 truncate">{repo.name}</div>
                      <div className="flex flex-wrap gap-1">
                        {branchList.map((b) => (
                          <label
                            key={b}
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs cursor-pointer transition-colors border ${
                              selected.includes(b)
                                ? 'bg-teal-50 border-teal-300 text-teal-700'
                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={selected.includes(b)}
                              onChange={() => setSelectedBranch(repoPath, b)}
                              className="w-3 h-3 accent-teal-500"
                            />
                            <span>{b}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* Commit 记录（带独立滚动） */}
        {commits.length > 0 && (
          <div className="bg-slate-50 rounded-xl p-2.5">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-slate-500" />
                <span className="text-xs font-semibold text-slate-700">提交记录</span>
                <span className="text-xs text-slate-400">({commits.length})</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  className="p-1 transition-colors rounded-full hover:bg-slate-200"
                  onClick={copyAllCommits}
                  title="复制全部"
                >
                  {allCommitsCopied ? <Check className="w-3 h-3 text-teal-500" /> : <Copy className="w-3 h-3 text-slate-400" />}
                </button>
                <button
                  className="p-1 transition-colors rounded-full hover:bg-slate-200"
                  onClick={() => setShowCommitPanel(!showCommitPanel)}
                >
                  {showCommitPanel ? <ChevronUp className="w-3 h-3 text-slate-500" /> : <ChevronDown className="w-3 h-3 text-slate-500" />}
                </button>
              </div>
            </div>
            {showCommitPanel && (
              <div className="max-h-[240px] overflow-y-auto space-y-1">
                {commits.map((commit) => (
                  <div key={commit.id} className="flex items-center gap-1 px-2 py-1.5 bg-white border border-slate-100 rounded-lg text-xs group">
                    <div className="flex-1 min-w-0">
                      <div className="font-medium truncate text-slate-700">{commit.message.split('\n')[0]}</div>
                      <div className="text-slate-400 mt-0.5 flex items-center gap-1">
                        <span>{format(new Date(commit.date), 'MM-dd')}</span>
                        <span>{commit.authorName}</span>
                      </div>
                    </div>
                    <button
                      className="p-1 transition-colors rounded-full opacity-0 hover:bg-slate-100 group-hover:opacity-100"
                      onClick={() => copyCommit(commit)}
                      title="复制这条"
                    >
                      {commitCopied === commit.id ? <Check className="w-3 h-3 text-teal-500" /> : <Copy className="w-3 h-3 text-slate-400" />}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 生成结果（带独立滚动） */}
        {showReport && reportContent && (
          <div className="bg-slate-50 rounded-xl p-2.5">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span className="text-xs font-semibold text-slate-700">生成结果</span>
              </div>
              <button
                className="p-1 transition-colors rounded-full hover:bg-slate-200"
                onClick={copyReport}
                title="复制"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-teal-500" /> : <Copy className="w-3.5 h-3.5 text-slate-500" />}
              </button>
            </div>
            <div className="bg-white border border-slate-100 rounded-lg p-2 max-h-[260px] overflow-y-auto">
              <pre className="font-sans text-xs leading-relaxed whitespace-pre-wrap text-slate-700">{reportContent}</pre>
            </div>
          </div>
        )}
      </div>

      {/* AI 设置弹窗（下拉定位，在按钮下方） */}
      {showSettingsPanel && (
        <div
          className="absolute z-50 w-[240px] max-h-[280px] bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col"
          style={{ top: settingsStyle.top, right: Math.max(settingsStyle.right, 8) }}
        >
          <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100">
            <div className="flex items-center gap-1.5">
              <Settings className="w-3.5 h-3.5 text-slate-500" />
              <span className="text-xs font-semibold text-slate-700">AI 设置</span>
            </div>
            <button
              className="p-1 transition-colors rounded-full hover:bg-slate-100"
              onClick={() => setShowSettingsPanel(false)}
            >
              <X className="w-3.5 h-3.5 text-slate-500" />
            </button>
          </div>
          <div className="px-3 py-2 space-y-1.5 flex-1 overflow-y-auto">
            <div>
              <label className="block mb-1 text-xs text-slate-500">接口</label>
              <select
                value={aiConfig.provider}
                onChange={(e) => setAIConfig({ provider: e.target.value as any })}
                className="w-full px-2 py-1 text-xs bg-white border rounded-lg border-slate-200 text-slate-700 focus:outline-none focus:border-teal-400"
              >
                <option value="openai">OpenAI</option>
                <option value="anthropic">Anthropic</option>
                <option value="custom">自定义</option>
              </select>
            </div>
            <div>
              <label className="block mb-1 text-xs text-slate-500">API URL</label>
              <input
                type="text"
                value={aiConfig.apiUrl}
                onChange={(e) => setAIConfig({ apiUrl: e.target.value })}
                placeholder="https://api.openai.com/v1"
                className="w-full px-2 py-1 text-xs bg-white border rounded-lg border-slate-200 text-slate-700 focus:outline-none focus:border-teal-400"
              />
            </div>
            <div>
              <label className="block mb-1 text-xs text-slate-500">API Key</label>
              <input
                type="password"
                value={aiConfig.apiKey}
                onChange={(e) => setAIConfig({ apiKey: e.target.value })}
                placeholder="sk-..."
                className="w-full px-2 py-1 text-xs bg-white border rounded-lg border-slate-200 text-slate-700 focus:outline-none focus:border-teal-400"
              />
            </div>
            <div>
              <label className="block mb-1 text-xs text-slate-500">模型</label>
              <input
                type="text"
                value={aiConfig.model}
                onChange={(e) => setAIConfig({ model: e.target.value })}
                placeholder="gpt-3.5-turbo"
                className="w-full px-2 py-1 text-xs bg-white border rounded-lg border-slate-200 text-slate-700 focus:outline-none focus:border-teal-400"
              />
            </div>
            <div>
              <label className="block mb-1 text-xs text-slate-500">自定义提示词</label>
              <textarea
                value={aiConfig.customPrompt || ''}
                onChange={(e) => setAIConfig({ customPrompt: e.target.value })}
                placeholder="请输入自定义提示词，留空则使用默认提示词"
                rows={2}
                className="w-full px-2 py-1 text-xs bg-white border rounded-lg resize-none border-slate-200 text-slate-700 focus:outline-none focus:border-teal-400"
              />
            </div>
          </div>
        </div>
      )}

      {/* 底部操作按钮（始终固定在最底部） */}
      <div className="z-10 px-3 pt-2 pb-3 border-t shrink-0 border-slate-100 bg-white/95 backdrop-blur">
        <div className="flex gap-2">
          <button
            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-50"
            onClick={fetchCommits}
            disabled={loadingCommits}
          >
            {loadingCommits ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <GitBranch className="w-3.5 h-3.5" />}
            获取记录
          </button>
          <button
            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-gradient-to-r from-teal-500 to-cyan-500 rounded-xl text-xs font-medium text-white shadow-md hover:shadow-lg transition-all disabled:opacity-50"
            onClick={generateReport}
            disabled={generating || commits.length === 0}
          >
            {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            生成报告
          </button>
        </div>
      </div>
    </div>
  )
}
