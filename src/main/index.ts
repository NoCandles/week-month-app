import { app, BrowserWindow, ipcMain, dialog, shell, Tray, Menu, Notification, nativeImage, clipboard } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import Store from 'electron-store'
import { readFile, writeFile } from 'fs/promises'
import { generateDocx } from './services/docx'
import git from 'isomorphic-git'
import fs from 'fs'
import axios from 'axios'
import { format, startOfWeek, endOfWeek } from 'date-fns'
import { t } from './i18n'

const store = new Store()

let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null
let forceQuit = false

// 获取图标路径（兼容开发和生产环境）
function getIconPath(): string {
  // 生产环境：icon 在 extraResources 中
  if (app.isPackaged) {
    return join(process.resourcesPath!, 'icon.png')
  }
  // 开发环境：项目根目录的 resources 文件夹
  return join(__dirname, '../../resources/icon.png')
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 1024,
    minHeight: 700,
    show: false,
    icon: getIconPath(),
    backgroundColor: '#1a1f2e',
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow?.show()
  })

  // 关闭窗口时隐藏到托盘，而非退出应用
  mainWindow.on('close', (event) => {
    if (!forceQuit) {
      event.preventDefault()
      mainWindow?.hide()
    }
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.week-month-app')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // IPC Handlers
  ipcMain.handle('store:get', (_, key) => store.get(key))
  ipcMain.handle('store:set', (_, key, value) => store.set(key, value))
  ipcMain.handle('store:getAll', () => {
    return {
      aiConfig: store.get('aiConfig'),
      gitEmail: store.get('gitEmail'),
      gitLocalPaths: store.get('gitLocalPaths'),
      themeMode: store.get('themeMode'),
      lang: store.get('lang'),
      reportHistory: store.get('reportHistory'),
      username: store.get('username'),
      gitUsername: store.get('gitUsername'),
      platform: store.get('platform'),
    }
  })

  // AI 生成报告（在主进程中调用，避免渲染进程 CORS 问题）
  ipcMain.handle('ai:generateReport', async (_, { config, commits, type, style, customPrompt }) => {
    try {
      const styleDescriptions: Record<string, string> = {
        concise: '简洁明了，突出重点',
        detailed: '详细全面，包含更多细节',
        formal: '正式规范，适合企业汇报'
      }

      const commitSummary = commits
        .filter((c: any) => c.selected)
        .map((c: any) => `- [${c.repository?.split?.(/[/\\]/)?.pop?.() || 'unknown'}] ${c.message}`)
        .join('\n')

      const prompt = customPrompt
        ? `${customPrompt}\n\n报告风格：${styleDescriptions[style] || styleDescriptions.detailed}\n\n代码提交记录：\n${commitSummary || '暂无提交记录'}`
        : `你是一个专业的程序员工作周报助手。请根据以下代码提交记录，生成一份${type === 'weekly' ? '周报' : '月报'}。\n\n报告风格：${styleDescriptions[style] || styleDescriptions.detailed}\n\n代码提交记录：\n${commitSummary || '暂无提交记录'}\n\n请生成一份结构化的${type === 'weekly' ? '周报' : '月报'}，包含：\n1. 工作概述\n2. 主要工作内容\n\n\n要求：\n- 使用中文输出\n- 突出技术贡献和业务价值\n- 格式规范，条理清晰`

      let response
      const timeout = 120000 // 120 秒超时

      if (config.provider === 'anthropic') {
        response = await axios.post(
          `${config.apiUrl}/v1/messages`,
          {
            model: config.model,
            max_tokens: 4096,
            messages: [{ role: 'user', content: prompt }]
          },
          {
            timeout,
            headers: {
              'Content-Type': 'application/json',
              'x-api-key': config.apiKey,
              'anthropic-version': '2023-06-01'
            }
          }
        )

        // 尝试多种响应格式
        if (Array.isArray(response.data?.content)) {
          const textItem = response.data.content.find((item: any) => item.text)
          if (textItem?.text) return { success: true, content: textItem.text }
        }
        if (response.data?.content?.[0]?.text) {
          return { success: true, content: response.data.content[0].text }
        }
        if (response.data?.choices?.[0]?.message?.content) {
          return { success: true, content: response.data.choices[0].message.content }
        }
        if (typeof response.data === 'string') {
          return { success: true, content: response.data }
        }

        console.error('Unexpected response format:', JSON.stringify(response.data, null, 2))
        return { success: false, error: 'API 返回格式无效，请检查 API 配置' }
      } else {
        // OpenAI 兼容格式（包括自定义 provider）
        response = await axios.post(
          `${config.apiUrl}/chat/completions`,
          {
            model: config.model,
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.7
          },
          {
            timeout,
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${config.apiKey}`
            }
          }
        )

        // 尝试多种响应格式
        if (response.data?.choices?.[0]?.message?.content) {
          return { success: true, content: response.data.choices[0].message.content }
        }
        if (Array.isArray(response.data?.content)) {
          const textItem = response.data.content.find((item: any) => item.text)
          if (textItem?.text) return { success: true, content: textItem.text }
        }
        if (response.data?.content?.[0]?.text) {
          return { success: true, content: response.data.content[0].text }
        }
        if (typeof response.data === 'string') {
          return { success: true, content: response.data }
        }

        console.error('Unexpected response format:', JSON.stringify(response.data, null, 2))
        return { success: false, error: 'API 返回格式无效，请检查 API 配置' }
      }
    } catch (error: any) {
      console.error('AI generateReport error:', error)

      if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
        return { success: false, error: '请求超时，请检查网络连接或 API 地址是否正确' }
      }
      if (error.code === 'ECONNREFUSED') {
        return { success: false, error: '连接被拒绝，请检查 API 地址是否正确' }
      }
      if (error.code === 'ENOTFOUND') {
        return { success: false, error: '无法解析 API 地址，请检查 API URL 是否正确' }
      }
      if (error.response) {
        const status = error.response.status
        const data = error.response.data
        let message = ''

        if (status === 401 || status === 403) {
          message = 'API Key 无效或已过期，请检查设置'
        } else if (status === 429) {
          message = 'API 调用频率超限，请稍后再试'
        } else if (status === 500 || status === 502 || status === 503) {
          message = 'API 服务器错误，请稍后再试'
        } else {
          message = data?.error?.message || data?.message || error.message || `HTTP ${status} 错误`
        }

        return { success: false, error: `API 错误：${message}` }
      }

      return { success: false, error: `请求失败：${error.message || '未知错误'}` }
    }
  })

  ipcMain.handle('clipboard:writeText', (_, text) => {
    try {
      clipboard.writeText(text)
      return { success: true }
    } catch (error) {
      console.error('Failed to write to clipboard:', error)
      return { success: false, error: 'Failed to write to clipboard' }
    }
  })

  ipcMain.handle('dialog:openFile', async (_, options) => {
    const result = await dialog.showOpenDialog(mainWindow!, {
      properties: ['openFile'],
      filters: options?.filters || [{ name: 'Word Documents', extensions: ['docx'] }]
    })
    return result
  })

  ipcMain.handle('dialog:selectDirectory', async () => {
    const result = await dialog.showOpenDialog(mainWindow!, {
      properties: ['openDirectory']
    })
    return result
  })

  ipcMain.handle('dialog:saveFile', async (_, options) => {
    const result = await dialog.showSaveDialog(mainWindow!, {
      defaultPath: options?.defaultPath,
      filters: [{ name: 'Word Documents', extensions: ['docx'] }]
    })
    return result
  })

  ipcMain.handle('file:generateDocx', async (_, options) => {
    try {
      const result = await dialog.showSaveDialog(mainWindow!, {
        defaultPath: options?.defaultPath || 'report.docx',
        filters: [{ name: 'Word Documents', extensions: ['docx'] }]
      })
      if (result.canceled || !result.filePath) {
        return { success: false, canceled: true }
      }
      await generateDocx(result.filePath, options?.data)
      return { success: true, filePath: result.filePath }
    } catch (error) {
      return { success: false, error: String(error) }
    }
  })

  ipcMain.handle('file:readFile', async (_, filePath) => {
    try {
      const buffer = await readFile(filePath)
      return { success: true, data: buffer.toString('base64') }
    } catch (error) {
      return { success: false, error: String(error) }
    }
  })

  ipcMain.handle('file:saveFile', async (_, options) => {
    try {
      const result = await dialog.showSaveDialog(mainWindow!, {
        defaultPath: options?.defaultPath,
        filters: [{ name: 'Word Documents', extensions: ['docx'] }]
      })
      if (result.canceled || !result.filePath || !options?.data) {
        return { success: false, canceled: true }
      }
      const buffer = Buffer.from(options.data)
      await fs.promises.writeFile(result.filePath, buffer)
      return { success: true, filePath: result.filePath }
    } catch (error) {
      return { success: false, error: String(error) }
    }
  })

  // Git IPC Handlers - 使用 isomorphic-git（纯 JS，不需要系统安装 Git）
  // 扫描仓库内所有分支
  ipcMain.handle('git:getBranches', async (_, { localPath }) => {
    try {
      const gitDir = join(localPath, '.git')
      if (!fs.existsSync(gitDir)) {
        return { success: false, error: t('gitNotValidRepo') }
      }
      const branches = await git.listBranches({ fs, dir: localPath })
      return { success: true, branches }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  })

  // 扫描仓库内所有 commit 作者（name + email 去重列表）
  ipcMain.handle('git:getAuthors', async (_, { localPath }) => {
    try {
      const gitDir = join(localPath, '.git')
      if (!fs.existsSync(gitDir)) {
        return { success: false, error: t('gitNotValidRepo') }
      }
      const commits = await git.log({ fs, dir: localPath, depth: 2000 })
      const map = new Map<string, { name: string; email: string }>()
      for (const c of commits) {
        const email = c.commit.author.email || ''
        const name = c.commit.author.name || ''
        if (email && !map.has(email)) {
          map.set(email, { name, email })
        }
      }
      return { success: true, authors: Array.from(map.values()) }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  })

  ipcMain.handle('git:checkRepo', async (_, { localPath }) => {
    try {
      // 检查是否存在 .git 目录
      const gitDir = join(localPath, '.git')
      const exists = fs.existsSync(gitDir)
      return { exists }
    } catch (error: any) {
      console.error('checkRepo error:', error)
      return { exists: false }
    }
  })

  ipcMain.handle('git:getCommits', async (_, { localPath, since, until, authorEmail, ref }) => {
    try {
      const gitDir = join(localPath, '.git')
      if (!fs.existsSync(gitDir)) {
        throw new Error(`${t('gitNotValidRepo')}: ${localPath}`)
      }

      // 使用 isomorphic-git 读取提交历史（支持指定分支）
      const logOpts: any = { fs, dir: localPath, depth: 1000 }
      if (ref) logOpts.ref = ref
      const commits = await git.log(logOpts)

      if (!commits || commits.length === 0) {
        return { success: true, commits: [] }
      }

      const sinceDate = new Date(since).getTime()
      const untilDate = new Date(until).getTime()


      const filteredCommits = commits
        .filter(commit => {
          try {
            const commitTime = commit.commit.author.timestamp * 1000
            // 时间范围过滤
            if (commitTime < sinceDate || commitTime > untilDate) return false
            // 作者过滤
            if (authorEmail && authorEmail.trim()) {
              const author = authorEmail.trim().toLowerCase()
              const commitAuthor = commit.commit.author.email?.toLowerCase() || ''
              const commitName = commit.commit.author.name?.toLowerCase() || ''
              if (!commitAuthor.includes(author) && !commitName.includes(author)) return false
            }
            return true
          } catch (err) {
            return false
          }
        })
        .map(commit => {
          try {
            return {
              id: commit.oid,
              message: commit.commit.message,
              date: new Date(commit.commit.author.timestamp * 1000).toISOString(),
              authorEmail: commit.commit.author.email,
              authorName: commit.commit.author.name
            }
          } catch (err) {
            return null
          }
        })
        .filter(Boolean)

      return { success: true, commits: filteredCommits }
    } catch (error: any) {
      console.error('getCommits error:', error)
      console.error('Error stack:', error.stack)
      return { success: false, error: error.message || t('errorUnknown') }
    }
  })

  ipcMain.handle('git:getFileCommits', async (_, { localPath, filePath, since, until, authorEmail }) => {
    try {
      const gitDir = join(localPath, '.git')
      if (!fs.existsSync(gitDir)) {
        throw new Error(`${t('gitNotValidRepo')}: ${localPath}`)
      }

      // 读取所有提交
      const commits = await git.log({
        fs,
        dir: localPath,
        depth: 1000
      })

      if (!commits || commits.length === 0) {
        return { success: true, commits: [] }
      }

      const sinceDate = new Date(since).getTime()
      const untilDate = new Date(until).getTime()

      // 计算文件的相对路径
      const relativeFilePath = filePath.replace(localPath, '').replace(/^[\\/]+/, '')

      // 对于文件级别的 commit，需要检查每个 commit 是否修改了该文件
      const fileCommits = []
      
      for (const commit of commits) {
        try {
          const commitTime = commit.commit.author.timestamp * 1000
          
          // 时间范围过滤
          if (commitTime < sinceDate || commitTime > untilDate) continue
          
          // 作者过滤
          if (authorEmail && authorEmail.trim()) {
            const author = authorEmail.trim().toLowerCase()
            const commitAuthor = commit.commit.author.email?.toLowerCase() || ''
            const commitName = commit.commit.author.name?.toLowerCase() || ''
            if (!commitAuthor.includes(author) && !commitName.includes(author)) continue
          }

          // 检查这个 commit 是否修改了目标文件
          try {
            const changedFiles = await git.listFiles({
              fs,
              dir: localPath,
              ref: commit.oid
            })
            
            // 简单的文件路径匹配
            if (changedFiles.includes(relativeFilePath) || changedFiles.some(f => f.endsWith(relativeFilePath))) {
              fileCommits.push({
                id: commit.oid,
                message: commit.commit.message,
                date: new Date(commit.commit.author.timestamp * 1000).toISOString(),
                authorEmail: commit.commit.author.email,
                authorName: commit.commit.author.name
              })
            }
          } catch (err) {
            continue
          }
        } catch (err) {
          continue
        }
      }

      return { success: true, commits: fileCommits }
    } catch (error: any) {
      console.error('getFileCommits error:', error)
      console.error('Error stack:', error.stack)
      return { success: false, error: error.message || t('errorUnknown') }
    }
  })

  // 创建系统托盘
  createTray()

  createWindow()

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

function createTray() {
  // 使用真实图标（16x16 或根据系统缩放）
  const iconPath = getIconPath()
  const trayIcon = nativeImage.createFromPath(iconPath)
  // 托盘通常需要小尺寸，缩放适配
  const resizedIcon = trayIcon.resize({ width: 16, height: 16 })

  // 创建托盘菜单
  const contextMenu = Menu.buildFromTemplate([
    {
      label: t('trayGenerate'),
      click: async () => {
        await generateWeeklyReportFromTray()
      }
    },
    { type: 'separator' },
    {
      label: t('trayOpen'),
      click: () => {
        if (mainWindow) {
          mainWindow.show()
          mainWindow.focus()
        }
      }
    },
    {
      label: t('trayExit'),
      click: () => {
        forceQuit = true
        app.quit()
      }
    }
  ])

  tray = new Tray(resizedIcon)
  tray.setToolTip(t('trayTooltip'))
  tray.setContextMenu(contextMenu)

  tray.on('click', () => {
    if (mainWindow) {
      mainWindow.show()
      mainWindow.focus()
    }
  })
}

async function generateWeeklyReportFromTray() {
  try {
    // 显示通知
    new Notification({
      title: t('notifGeneratingTitle'),
      body: t('notifGeneratingBody')
    }).show()

    // 获取配置
    const aiConfig = store.get('aiConfig') as any
    const gitEmail = (store.get('gitEmail') as string) || ''
    const gitLocalPaths = (store.get('gitLocalPaths') as string[]) || []

    if (!gitLocalPaths || gitLocalPaths.length === 0) {
      new Notification({
        title: t('notifFailTitle'),
        body: t('notifFailNoRepo')
      }).show()
      return
    }

    // 计算本周时间范围
    const now = new Date()
    const start = startOfWeek(now, { weekStartsOn: 1 })
    const end = endOfWeek(now, { weekStartsOn: 1 })

    // 获取提交记录
    const allCommits: any[] = []
    for (const localPath of gitLocalPaths) {
      try {
        const gitDir = join(localPath, '.git')
        if (!fs.existsSync(gitDir)) continue

        const commits = await git.log({
          fs,
          dir: localPath,
          depth: 1000
        })

        const filteredCommits = commits
          .filter((commit: any) => {
            const commitTime = commit.commit.author.timestamp * 1000
            if (commitTime < start.getTime() || commitTime > end.getTime()) return false
            if (gitEmail && gitEmail.trim()) {
              const author = gitEmail.trim().toLowerCase()
              const commitAuthor = commit.commit.author.email?.toLowerCase() || ''
              const commitName = commit.commit.author.name?.toLowerCase() || ''
              if (!commitAuthor.includes(author) && !commitName.includes(author)) return false
            }
            return true
          })
          .map((commit: any) => ({
            id: commit.oid,
            message: commit.commit.message,
            date: new Date(commit.commit.author.timestamp * 1000).toISOString(),
            authorEmail: commit.commit.author.email,
            authorName: commit.commit.author.name
          }))

        allCommits.push(...filteredCommits)
      } catch (error) {
        console.error('Error fetching commits from:', localPath, error)
      }
    }

    if (allCommits.length === 0) {
      new Notification({
        title: t('notifFailTitle'),
        body: t('notifFailNoCommit')
      }).show()
      return
    }

    // 生成报告内容
    const prompt = t('weeklyPrompt')
    const reportContent = await generateReportContent(aiConfig, allCommits, prompt)

    // 保存到桌面
    const desktopPath = join(app.getPath('home'), 'Desktop')
    const fileName = `${t('weeklyReport')}-${format(now, 'yyyy-MM-dd')}.md`
    const filePath = join(desktopPath, fileName)
    
    await writeFile(filePath, reportContent)

    // 显示完成通知
    new Notification({
      title: t('notifSuccessTitle'),
      body: `${t('notifSuccessBody')}${fileName}`
    }).show()
  } catch (error: any) {
    console.error('Error generating weekly report:', error)
    new Notification({
      title: t('notifFailTitle'),
      body: error.message || t('notifUnknownError')
    }).show()
  }
}


async function generateReportContent(aiConfig: any, commits: any[], prompt: string) {
  // 构建提交记录文本
  const commitsText = commits.map((c) => {
    const date = format(new Date(c.date), 'yyyy-MM-dd')
    return `[${date}] ${c.message}`
  }).join('\n')

  // 调用 AI API
  const fullPrompt = `${prompt}\n\nGit Commits:\n${commitsText}`

  let response
  if (aiConfig.provider === 'anthropic') {
    response = await axios.post(
      `${aiConfig.apiUrl}/v1/messages`,
      {
        model: aiConfig.model,
        max_tokens: 4096,
        messages: [{ role: 'user', content: fullPrompt }]
      },
      {
        headers: {
          'x-api-key': aiConfig.apiKey,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json'
        }
      }
    )
    return response.data.content[0].text
  } else {
    response = await axios.post(
      `${aiConfig.apiUrl}/chat/completions`,
      {
        model: aiConfig.model,
        messages: [{ role: 'user', content: fullPrompt }],
        temperature: 0.7
      },
      {
        headers: {
          Authorization: `Bearer ${aiConfig.apiKey}`,
          'content-type': 'application/json'
        }
      }
    )
    return response.data.choices[0].message.content
  }
}

app.on('window-all-closed', () => {
  // 窗口关闭时会隐藏到托盘，此处仅在强制退出时触发
  app.quit()
})
