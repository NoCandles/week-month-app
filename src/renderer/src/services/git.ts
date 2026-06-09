import { CommitRecord } from '../types'

export interface GitAuthor {
  name: string
  email: string
}

export interface GitConfig {
  localPaths: string[]
  /** 选中的分支列表，空数组 = 不过滤分支 */
  branchNames?: string[]
  /** 支持多个作者 email，空数组 = 不过滤作者 */
  authorEmails?: string[]
  /** 兼容旧版单邮箱 */
  authorEmail?: string
}

/** 扫描仓库中所有分支 */
export async function getRepoBranches(localPath: string): Promise<string[]> {
  const result = await window.electronAPI.git.getBranches(localPath)
  if (!result.success || !result.branches) return []
  return result.branches
}

/** 扫描仓库中所有 commit 作者 */
export async function getRepoAuthors(localPath: string): Promise<GitAuthor[]> {
  const result = await window.electronAPI.git.getAuthors(localPath)
  if (!result.success || !result.authors) return []
  return result.authors
}

export async function fetchGitCommits(
  config: GitConfig,
  since: Date,
  until: Date
): Promise<CommitRecord[]> {
  const { localPaths } = config

  // 统一成 emails 数组
  const emails = config.authorEmails && config.authorEmails.length > 0
    ? config.authorEmails
    : config.authorEmail
      ? [config.authorEmail]
      : []

  // 统一成 branches 数组
  const branches = config.branchNames && config.branchNames.length > 0
    ? config.branchNames
    : [undefined] // undefined = 不限制分支

  const allCommits: CommitRecord[] = []

  for (const localPath of localPaths) {
    const seen = new Set<string>()

    for (const branch of branches) {
      const authorList = emails.length > 0 ? emails : ['']

      for (const email of authorList) {
        const result = await window.electronAPI.git.getCommits(
          localPath,
          since.toISOString(),
          until.toISOString(),
          email,
          branch
        )
        if (!result.success) continue
        for (const commit of result.commits || []) {
          if (!seen.has(commit.id)) {
            seen.add(commit.id)
            allCommits.push({
              id: commit.id,
              repository: localPath,
              message: commit.message,
              date: commit.date,
              url: commit.id,
              selected: true
            })
          }
        }
      }
    }
  }

  allCommits.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  return allCommits
}

export async function checkLocalRepo(localPath: string): Promise<boolean> {
  const result = await window.electronAPI.git.checkRepo(localPath)
  return result.exists
}

export async function selectLocalDirectory(): Promise<string | null> {
  const result = await window.electronAPI.dialog.selectDirectory()
  if (result.canceled || !result.filePaths.length) {
    return null
  }
  return result.filePaths[0]
}

export async function selectFile(): Promise<string | null> {
  const result = await window.electronAPI.dialog.openFile({
    filters: [
      { name: 'All Files', extensions: ['*'] }
    ]
  })
  if (result.canceled || !result.filePaths.length) {
    return null
  }
  return result.filePaths[0]
}

export async function fetchFileCommits(
  config: GitConfig & { filePath: string },
  since: Date,
  until: Date
): Promise<CommitRecord[]> {
  const { localPaths, filePath } = config
  const emails = config.authorEmails && config.authorEmails.length > 0
    ? config.authorEmails
    : config.authorEmail
      ? [config.authorEmail]
      : ['']

  const allCommits: CommitRecord[] = []
  const seen = new Set<string>()

  for (const localPath of localPaths) {
    for (const email of emails) {
      const result = await window.electronAPI.git.getFileCommits(
        localPath,
        filePath,
        since.toISOString(),
        until.toISOString(),
        email
      )
      if (!result.success) continue
      for (const commit of result.commits || []) {
        if (!seen.has(commit.id)) {
          seen.add(commit.id)
          allCommits.push({
            id: commit.id,
            repository: localPath,
            message: commit.message,
            date: commit.date,
            url: commit.id,
            selected: true
          })
        }
      }
    }
  }

  allCommits.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  return allCommits
}
