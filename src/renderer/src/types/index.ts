export interface AuthState {
  platform: 'github' | 'gitee' | 'gitlab' | 'git' | null
  token: string
  username: string
  avatar: string
  isAuthenticated: boolean
}

export interface CommitRecord {
  id: string
  repository: string
  message: string
  date: string
  url: string
  selected: boolean
}

export interface ReportData {
  id: string
  type: 'weekly' | 'monthly'
  title: string
  startDate: string
  endDate: string
  commits: CommitRecord[]
  aiSummary: string
  content: string
  templatePath?: string
  createdAt: string
}

export interface AIConfig {
  provider: 'openai' | 'anthropic' | 'custom'
  apiKey: string
  apiUrl: string
  model: string
  style: 'concise' | 'detailed' | 'formal'
  customPrompt?: string
}

export interface ReportHistory {
  id: string
  type: 'weekly' | 'monthly'
  title: string
  createdAt: string
  startDate: string
  endDate: string
  summary: string
}
