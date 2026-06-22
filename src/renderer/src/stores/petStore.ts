import { create } from 'zustand'

export interface PetRepo {
  path: string
  name: string
}

export interface PetAuthor {
  name: string
  email: string
}

interface PetStore {
  expanded: boolean
  repos: PetRepo[]
  selectedRepos: string[]
  authors: PetAuthor[]
  selectedAuthor: string
  branches: Record<string, string[]>
  selectedBranches: Record<string, string[]>
  since: string
  until: string
  reportType: 'weekly' | 'monthly'
  generating: boolean
  reportContent: string
  showReport: boolean
  dragging: boolean

  setExpanded: (v: boolean) => void
  setRepos: (repos: PetRepo[]) => void
  addRepos: (repos: PetRepo[]) => void
  removeRepo: (path: string) => void
  toggleRepo: (path: string) => void
  setAuthors: (authors: PetAuthor[]) => void
  setSelectedAuthor: (email: string) => void
  setBranches: (branches: Record<string, string[]>) => void
  setSelectedBranch: (repoPath: string, branch: string) => void
  setDateRange: (since: string, until: string) => void
  setReportType: (type: 'weekly' | 'monthly') => void
  setGenerating: (v: boolean) => void
  setReportContent: (content: string) => void
  setShowReport: (v: boolean) => void
  setDragging: (v: boolean) => void
  reset: () => void
}

export const usePetStore = create<PetStore>((set) => ({
  expanded: false,
  repos: [],
  selectedRepos: [],
  authors: [],
  selectedAuthor: '',
  branches: {},
  selectedBranches: {},
  since: '',
  until: '',
  reportType: 'weekly',
  generating: false,
  reportContent: '',
  showReport: false,
  dragging: false,

  setExpanded: (expanded) => {
    set({ expanded })
    window.electronAPI.pet.toggleSize(expanded).catch(console.error)
  },
  setRepos: (repos) => set({ repos, selectedRepos: repos.map((r) => r.path) }),
  addRepos: (newRepos) =>
    set((state) => {
      const existingPaths = new Set(state.repos.map((r) => r.path))
      const merged = [...state.repos, ...newRepos.filter((r) => !existingPaths.has(r.path))]
      return {
        repos: merged,
        selectedRepos: [...new Set([...state.selectedRepos, ...newRepos.map((r) => r.path)])]
      }
    }),
  removeRepo: (path) =>
    set((state) => ({
      repos: state.repos.filter((r) => r.path !== path),
      selectedRepos: state.selectedRepos.filter((p) => p !== path)
    })),
  toggleRepo: (path) =>
    set((state) => ({
      selectedRepos: state.selectedRepos.includes(path)
        ? state.selectedRepos.filter((p) => p !== path)
        : [...state.selectedRepos, path]
    })),
  setAuthors: (authors) => set({ authors }),
  setSelectedAuthor: (selectedAuthor) => set({ selectedAuthor }),
  setBranches: (branches) => set({ branches }),
  setSelectedBranch: (repoPath, branch) =>
    set((state) => {
      const current = state.selectedBranches[repoPath] || []
      const isSelected = current.includes(branch)
      const next = isSelected
        ? current.filter((b) => b !== branch)
        : [...current, branch]
      return {
        selectedBranches: { ...state.selectedBranches, [repoPath]: next }
      }
    }),
  setDateRange: (since, until) => set({ since, until }),
  setReportType: (reportType) => set({ reportType }),
  setGenerating: (generating) => set({ generating }),
  setReportContent: (reportContent) => set({ reportContent }),
  setShowReport: (showReport) => set({ showReport }),
  setDragging: (dragging) => set({ dragging }),
  reset: () =>
    set({
      expanded: false,
      repos: [],
      selectedRepos: [],
      authors: [],
      selectedAuthor: '',
      branches: {},
      selectedBranches: {},
      since: '',
      until: '',
      reportType: 'weekly',
      generating: false,
      reportContent: '',
      showReport: false,
      dragging: false
    })
}))
