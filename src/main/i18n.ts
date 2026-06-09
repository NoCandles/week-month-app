import Store from 'electron-store'

const store = new Store()

type Lang = 'zh' | 'en'

function getLang(): Lang {
  return (store.get('lang') as Lang) || 'zh'
}

const messages = {
  zh: {
    trayTooltip: '周报生成器',
    trayGenerate: '生成周报',
    trayOpen: '打开主窗口',
    trayExit: '退出',
    notifGeneratingTitle: '正在生成周报',
    notifGeneratingBody: '正在后台抓取 Git 提交记录...',
    notifFailTitle: '生成失败',
    notifFailNoRepo: '未配置 Git 仓库路径，请先打开应用进行配置',
    notifFailNoCommit: '本周没有找到您的提交记录',
    notifSuccessTitle: '周报生成成功',
    notifSuccessBody: '报告已保存到桌面：',
    notifUnknownError: '未知错误',
    notifGeneratingTitleMonthly: '正在生成月报',
    gitNotValidRepo: '不是有效的 Git 仓库',
    weeklyPrompt: '请根据以下 Git 提交记录生成一份周报，包含本周工作内容、进展和下周计划：',
    monthlyReport: '月报',
    weeklyReport: '周报',
    reportTitle: '工作报告',
    labelDate: '日期',
    labelAuthor: '作者',
    errorUnknown: '未知错误',
  },
  en: {
    trayTooltip: 'Weekly Report Generator',
    trayGenerate: 'Generate Weekly Report',
    trayOpen: 'Open Main Window',
    trayExit: 'Exit',
    notifGeneratingTitle: 'Generating Weekly Report',
    notifGeneratingBody: 'Fetching Git commits in background...',
    notifFailTitle: 'Generation Failed',
    notifFailNoRepo: 'No Git repo configured. Please open the app to configure.',
    notifFailNoCommit: 'No commits found for this week',
    notifSuccessTitle: 'Report Generated',
    notifSuccessBody: 'Report saved to desktop: ',
    notifUnknownError: 'Unknown error',
    notifGeneratingTitleMonthly: 'Generating Monthly Report',
    gitNotValidRepo: 'Not a valid Git repository',
    weeklyPrompt: 'Generate a weekly report based on the following Git commits, including this week\'s work items, progress, and next week\'s plan:',
    monthlyReport: 'Monthly Report',
    weeklyReport: 'Weekly Report',
    reportTitle: 'Work Report',
    labelDate: 'Date',
    labelAuthor: 'Author',
    errorUnknown: 'Unknown error',
  },
}

export function t(key: keyof typeof messages.zh): string {
  const lang = getLang()
  return messages[lang][key] || messages.zh[key]
}

export { getLang }
export type { Lang }
