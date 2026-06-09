import type { AIConfig, CommitRecord } from '../types'

export async function generateReport(
  config: AIConfig,
  commits: CommitRecord[],
  type: 'weekly' | 'monthly',
  style: 'concise' | 'detailed' | 'formal',
  customPrompt?: string
): Promise<string> {
  // 通过 IPC 在主进程中调用 AI API，避免渲染进程的 CORS 问题
  const result = await window.electronAPI.ai.generateReport(
    config,
    commits,
    type,
    style,
    customPrompt
  )

  if (!result.success) {
    throw new Error(result.error || 'AI 生成失败，请检查配置')
  }

  return result.content || ''
}
