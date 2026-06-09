import zh from './zh'
import en from './en'
import type { TranslationDict } from './zh'

export type Lang = 'zh' | 'en'

const dicts: Record<Lang, TranslationDict> = { zh, en }

/** 获取嵌套翻译值，支持 `a.b.c` 路径 */
function getValue(obj: any, path: string): string {
  return path.split('.').reduce((o, k) => o?.[k], obj) ?? path
}

/** 简易 t 函数，支持插值 `{key}` */
export function createT(lang: Lang) {
  const dict = dicts[lang] || dicts.zh
  return (key: string, params?: Record<string, string | number>): string => {
    let value = getValue(dict, key)
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        value = value.replace(`{${k}}`, String(v))
      }
    }
    return value
  }
}

export { zh, en }
export type { TranslationDict }
