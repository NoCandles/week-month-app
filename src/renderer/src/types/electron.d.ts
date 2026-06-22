export {}

declare global {
  interface Window {
    electronAPI: {
      store: {
        get: (key: string) => Promise<unknown>
        set: (key: string, value: unknown) => Promise<void>
        getAll: () => Promise<{
          aiConfig?: unknown
          gitEmail?: string
          gitLocalPaths?: string[]
          templates?: unknown[]
        }>
      }
      dialog: {
        openFile: (options?: {
          filters?: Array<{ name: string; extensions: string[] }>
        }) => Promise<{ canceled: boolean; filePaths: string[] }>
        selectDirectory: () => Promise<{ canceled: boolean; filePaths: string[] }>
        saveFile: (options?: { defaultPath?: string }) => Promise<{
          canceled: boolean
          filePath?: string
        }>
      }
      file: {
        generateDocx: (options: {
          defaultPath?: string
          data?: { title?: string; content?: string; author?: string; date?: string }
        }) => Promise<{ success: boolean; filePath?: string; error?: string; canceled?: boolean }>
      }
      git: {
        clone: (url: string, localPath: string) => Promise<{ success: boolean; error?: string }>
        checkRepo: (localPath: string) => Promise<{ exists: boolean }>
        getBranches: (localPath: string) => Promise<{
          success: boolean
          branches?: string[]
          error?: string
        }>
        getAuthors: (localPath: string) => Promise<{
          success: boolean
          authors?: Array<{ name: string; email: string }>
          error?: string
        }>
        getCommits: (
          localPath: string,
          since: string,
          until: string,
          authorEmail: string,
          ref?: string
        ) => Promise<{
          success: boolean
          commits?: Array<{
            id: string
            message: string
            date: string
            authorEmail: string
            authorName: string
          }>
          error?: string
        }>
        getFileCommits: (
          localPath: string,
          filePath: string,
          since: string,
          until: string,
          authorEmail: string
        ) => Promise<{
          success: boolean
          commits?: Array<{
            id: string
            message: string
            date: string
            authorEmail: string
            authorName: string
          }>
          error?: string
        }>
      }
      ai: {
        generateReport: (
          config: unknown,
          commits: unknown[],
          type: string,
          style: string,
          customPrompt?: string
        ) => Promise<{
          success: boolean
          content?: string
          error?: string
        }>
      }
      clipboard: {
        writeText: (text: string) => Promise<{ success: boolean; error?: string }>
      }
      // 桌宠模式 API
      pet: {
        toggleSize: (expanded: boolean) => Promise<{ success: boolean }>
        move: (x: number, y: number) => Promise<{ success: boolean }>
        moveDelta: (dx: number, dy: number) => Promise<{ success: boolean }>
        resizeHeight: (height: number) => Promise<{ success: boolean }>
        toggleMode: () => Promise<{ success: boolean; isPetMode?: boolean }>
        getLottiePath: () => Promise<{ path: string }>
        checkRepos: (paths: string[]) => Promise<{ success: boolean; repos?: Array<{ path: string; name: string; isRepo: boolean }> }>
        getAuthorsMulti: (paths: string[]) => Promise<{ success: boolean; authors?: Array<{ name: string; email: string }>; error?: string }>
        getBranchesMulti: (paths: string[]) => Promise<{ success: boolean; branches?: Record<string, string[]>; error?: string }>
        getCommitsMulti: (args: {
          paths: string[]
          since: string
          until: string
          authorEmail?: string
          refs?: Record<string, string[]>
        }) => Promise<{
          success: boolean
          commits?: Array<{
            id: string
            message: string
            date: string
            authorEmail: string
            authorName: string
            repository: string
          }>
          error?: string
        }>
        getIsPetMode: () => Promise<{ isPetMode: boolean }>
      }
    }
  }
}
