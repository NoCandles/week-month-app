import { create } from 'zustand'
import type { CommitRecord, ReportHistory } from '../types'

interface ReportStore {
  type: 'weekly' | 'monthly'
  startDate: string
  endDate: string
  commits: CommitRecord[]
  aiSummary: string
  content: string
  templatePath: string
  currentStep: number
  weeklyPrompt: string
  monthlyPrompt: string
  history: ReportHistory[]
  // GitLab specific
  gitlabProjectPath: string

  setType: (type: 'weekly' | 'monthly') => void
  setDateRange: (start: string, end: string) => void
  setCommits: (commits: CommitRecord[]) => void
  toggleCommitSelection: (id: string) => void
  setAiSummary: (summary: string) => void
  setContent: (content: string) => void
  setTemplatePath: (path: string) => void
  setCurrentStep: (step: number) => void
  setWeeklyPrompt: (prompt: string) => void
  setMonthlyPrompt: (prompt: string) => void
  addHistory: (history: ReportHistory) => void
  removeHistory: (id: string) => void
  setHistory: (history: ReportHistory[]) => void
  setGitlabProjectPath: (path: string) => void
  reset: () => void
}

export const useReportStore = create<ReportStore>((set) => ({
  type: 'weekly',
  startDate: '',
  endDate: '',
  commits: [],
  aiSummary: '',
  content: '',
  templatePath: '',
  currentStep: 1,
  weeklyPrompt: '请根据以下 Git 提交记录生成一份周报，包含本周工作内容、进展和下周计划：',
  monthlyPrompt: '请根据以下 Git 提交记录生成一份月报，包含本月工作内容、主要成果、遇到的挑战和下月计划：',
  history: [],
  gitlabProjectPath: 'wlysrm/wly-srm-bc-web',

  setType: (type) => set({ type }),

  setDateRange: (startDate, endDate) => set({ startDate, endDate }),

  setCommits: (commits) => set({ commits }),

  toggleCommitSelection: (id) =>
    set((state) => ({
      commits: state.commits.map((c) =>
        c.id === id ? { ...c, selected: !c.selected } : c
      )
    })),

  setAiSummary: (aiSummary) => set({ aiSummary }),

  setContent: (content) => set({ content }),

  setTemplatePath: (templatePath) => set({ templatePath }),

  setCurrentStep: (currentStep) => set({ currentStep }),

  setWeeklyPrompt: (weeklyPrompt) => set({ weeklyPrompt }),

  setMonthlyPrompt: (monthlyPrompt) => set({ monthlyPrompt }),

  addHistory: (history) =>
    set((state) => {
      const next = [history, ...state.history].slice(0, 50)
      window.electronAPI.store.set('reportHistory', next).catch(console.error)
      return { history: next }
    }),

  removeHistory: (id) =>
    set((state) => {
      const next = state.history.filter((h) => h.id !== id)
      window.electronAPI.store.set('reportHistory', next).catch(console.error)
      return { history: next }
    }),

  setHistory: (history) => set({ history }),

  setGitlabProjectPath: (gitlabProjectPath) => set({ gitlabProjectPath }),

  reset: () =>
    set((state) => ({
      type: 'weekly',
      startDate: '',
      endDate: '',
      commits: [],
      aiSummary: '',
      content: '',
      templatePath: '',
      currentStep: 1,
      weeklyPrompt: '请根据以下 Git 提交记录生成一份周报，包含本周工作内容格式 ：一.新增  1 .xxxx2.xxxx    二. 修改  1.xxxx 2.xxxx',
      monthlyPrompt: '请根据以下 Git 提交记录生成一份月报，包含本月工作内容、主要成果、遇到的挑战和下月计划：',
      // 保留 history，不清空
      history: state.history,
      gitlabProjectPath: 'wlysrm/wly-srm-bc-web'
    }))
}))
