import { language, selectLanguage, t } from '../core/language'

export function translateMenu(paused: boolean) {
  const touch = document.documentElement.classList.contains('touch-input')
  const id = (name: string) => document.getElementById(name)!
  id('title').textContent = paused ? t('Paused', '已暂停') : document.title
  id('brief').textContent = paused
    ? t((touch ? 'Tap Jump' : 'Press Space') + ' at the lip. In the air, tap or flick ← → to cross skis, ↑ ↓ for a double flip, → → to roll ↑ ↑ to spread, ↓ ↓ to tuck or ← ↑ for a corkscrew. Jump twice on long ramps for a spin.',
      '坡顶前' + (touch ? '点跳跃' : '按空格') + '翻滚。腾空后连按方向或拨摇杆：← → 交叉，↑ ↓ 双翻，→ → 侧翻，↑ ↑ 展翅，↓ ↓ 抱膝，← ↑ 螺旋。长坡再跳一次可接转体。')
    : t('Bring supplies to the tent before time, warmth or supplies run out.', '沿旧辙把补给送到帐篷。时间、保暖或补给归零，救援就会失败。')
  id('action').textContent = paused ? t('Resume →', '继续滑行 →') : t('Start →', '出发 →')
}

export function translatePage() {
  document.documentElement.lang = t('en', 'zh-CN')
  document.title = t('The Last Five Miles', '最后五英里')
  document.querySelectorAll<HTMLElement>('[data-zh]').forEach(el => {
    el.dataset.en ??= el.textContent ?? ''
    el.textContent = el.dataset[language]!
  })
  document.querySelector('#language')!.setAttribute('aria-label', t('Language', '语言'))
  document.querySelectorAll('#language [data-lang]').forEach(el => {
    el.setAttribute('aria-pressed', String(el.getAttribute('data-lang') === language))
  })
  translateMenu(document.body.dataset.mode === 'paused')
}

export function bindLanguage(onChange: () => void) {
  document.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return
    const value = event.target.closest<HTMLButtonElement>('button[data-lang]')?.dataset.lang
    if (value === language || (value !== 'en' && value !== 'zh')) return
    selectLanguage(value)
    translatePage()
    onChange()
  })
}
