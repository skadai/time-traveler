export type Language = 'en' | 'zh'

const key = 'time-traveler.language'
export let language: Language = 'en'

export function t(en: string, zh: string) {
  return language === 'en' ? en : zh
}

export function selectLanguage(value: Language, storageKey = key) {
  language = value
  try { localStorage.setItem(storageKey, value) } catch { /* Storage can be disabled for file URLs. */ }
}

export function restoreLanguage(storageKey = key) {
  try { language = localStorage.getItem(storageKey) === 'en' ? 'en' : 'zh' } catch { language = 'en' }
}
