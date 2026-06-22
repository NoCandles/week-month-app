import { contextBridge, ipcRenderer } from 'electron'

export type ElectronAPI = typeof electronAPI

const electronAPI = {
  store: {
    get: (key: string) => ipcRenderer.invoke('store:get', key),
    set: (key: string, value: unknown) => ipcRenderer.invoke('store:set', key, value),
    getAll: () => ipcRenderer.invoke('store:getAll')
  },
  dialog: {
    openFile: (options?: { filters?: Array<{ name: string; extensions: string[] }> }) =>
      ipcRenderer.invoke('dialog:openFile', options),
    selectDirectory: () =>
      ipcRenderer.invoke('dialog:selectDirectory'),
    saveFile: (options?: { defaultPath?: string }) =>
      ipcRenderer.invoke('dialog:saveFile', options)
  },
  file: {
    generateDocx: (options: {
      defaultPath?: string
      data?: { title?: string; content?: string; author?: string; date?: string }
    }) => ipcRenderer.invoke('file:generateDocx', options),
    readFile: (filePath: string) => ipcRenderer.invoke('file:readFile', filePath),
    saveFile: (options: { defaultPath?: string; data?: ArrayBuffer }) =>
      ipcRenderer.invoke('file:saveFile', options)
  },
  git: {
    clone: (url: string, localPath: string) =>
      ipcRenderer.invoke('git:clone', { url, localPath }),
    checkRepo: (localPath: string) =>
      ipcRenderer.invoke('git:checkRepo', { localPath }),
    getBranches: (localPath: string) =>
      ipcRenderer.invoke('git:getBranches', { localPath }),
    getAuthors: (localPath: string) =>
      ipcRenderer.invoke('git:getAuthors', { localPath }),
    getCommits: (localPath: string, since: string, until: string, authorEmail: string, ref?: string) =>
      ipcRenderer.invoke('git:getCommits', { localPath, since, until, authorEmail, ref }),
    getFileCommits: (localPath: string, filePath: string, since: string, until: string, authorEmail: string) =>
      ipcRenderer.invoke('git:getFileCommits', { localPath, filePath, since, until, authorEmail })
  },
  ai: {
    generateReport: (config: unknown, commits: unknown[], type: string, style: string, customPrompt?: string) =>
      ipcRenderer.invoke('ai:generateReport', { config, commits, type, style, customPrompt })
  },
  clipboard: {
    writeText: (text: string) => ipcRenderer.invoke('clipboard:writeText', text)
  },
  // 桌宠模式 API
  pet: {
    toggleSize: (expanded: boolean) => ipcRenderer.invoke('pet:toggleSize', expanded),
    move: (x: number, y: number) => ipcRenderer.invoke('pet:move', { x, y }),
    moveDelta: (dx: number, dy: number) => ipcRenderer.invoke('pet:moveDelta', dx, dy),
    resizeHeight: (height: number) => ipcRenderer.invoke('pet:resizeHeight', height),
    toggleMode: () => ipcRenderer.invoke('pet:toggleMode'),
    getLottiePath: () => ipcRenderer.invoke('pet:getLottiePath'),
    checkRepos: (paths: string[]) => ipcRenderer.invoke('pet:checkRepos', { paths }),
    getAuthorsMulti: (paths: string[]) => ipcRenderer.invoke('pet:getAuthorsMulti', { paths }),
    getBranchesMulti: (paths: string[]) => ipcRenderer.invoke('pet:getBranchesMulti', { paths }),
    getCommitsMulti: (args: {
      paths: string[]
      since: string
      until: string
      authorEmail?: string
      refs?: Record<string, string>
    }) => ipcRenderer.invoke('pet:getCommitsMulti', args),
    getIsPetMode: () => ipcRenderer.invoke('pet:getIsPetMode')
  }
}

contextBridge.exposeInMainWorld('electronAPI', electronAPI)
