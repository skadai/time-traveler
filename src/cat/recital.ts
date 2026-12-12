import { t } from '../core/language'
import { encounters } from './text'
import { bells, eighths, march, piano, type Lesson } from './lesson'

const button = (action: string, text: string, cls = '') =>
  '<button type="button" class="' + cls + '" data-do="' + action + '">' + text + '</button>'
const label = (l: Lesson, k: number) => t(...encounters[l.q].keys[k])
const pad = (l: Lesson, k: number, touch: boolean, disabled = false) => {
  const code = l.q === 0 ? ['D', 'K'][k] : String(k + 1)
  return (
    '<button class="pad pad' +
    k +
    '" data-pad="' +
    k +
    '" ' +
    (disabled ? 'disabled' : '') +
    '>' +
    (touch ? '' : '<kbd>' + code + '</kbd>') +
    label(l, k) +
    '</button>'
  )
}
const pads = (l: Lesson, touch: boolean, disabled = false) =>
  '<div class="pads">' + encounters[l.q].keys.map((_, k) => pad(l, k, touch, disabled)).join('') + '</div>'
function drum(l: Lesson, touch: boolean) {
  if (l.phase === 'result') {
    return (
      '<div class="drum-result"><strong>' +
      l.hits +
      ' / ' +
      march.length +
      '</strong> ' +
      (l.passed ? t('The march is yours!', '行军鼓点，合拍！') : t('One more take', '再合奏一次')) +
      '<p>' +
      t('Perfect ', '精准 ') +
      l.perfect +
      '　·　' +
      t('Best streak ', '最高连击 ') +
      l.best +
      (l.extra >= 3 ? t(' · Extra taps −', ' · 抢拍扣分 −') + Math.floor(l.extra / 3) : '') +
      '</p></div>' +
      (l.passed ? button('accept', t('Take the rhythm', '带上节拍出发'), 'main') : starts(l))
    )
  }
  const notes = march
    .map(
      ([_, k], i) =>
        '<g class="pulse tone' +
        k +
        '" transform="translate(' +
        (111 + i * 58) +
        ' 38)">' +
        (k ? '<path d="M0 -18 L18 0 0 18 -18 0Z"/>' : '<circle r="16"/>') +
        '<text y="5">' +
        (touch ? (k ? t('H', '高') : t('L', '低')) : k ? 'K' : 'D') +
        '</text></g>',
    )
    .join('')
  return (
    '<div class="meter"><span id="judge">' +
    t('96 BPM · 8 hits to pass', '96 拍 / 分 · 命中 8 次通过') +
    '</span><span id="combo">0 / 12</span></div>' +
    '<svg class="lane" viewBox="0 0 430 76"><path d="M0 38H430M0 15H430M0 61H430" stroke="#ecc58560"/>' +
    '<circle id="rim" cx="51" cy="38" r="26" stroke-width="2" stroke="#ffda90" fill="#4e3737"/>' +
    '<circle cx="51" cy="38" r="20" stroke="#f4c682" stroke-dasharray="2 3" fill="none"/>' +
    '<path d="M46 4h10l-5 7ZM46 72h10l-5 -7Z" fill="#ffe2a4"/>' +
    notes +
    '</svg>' +
    '<div class="instruction">' +
    t('Strike as each shape meets the ring. Three extra taps cost one hit.', '音符到金圈时敲击。每抢拍 3 次扣 1 分。') +
    '</div>' +
    (l.phase === 'ready' ? starts(l) : pads(l, touch))
  )
}
function starts(l: Lesson) {
  return (
    '<div class="row">' +
    button('begin', l.attempts ? t('Retry', '再来一次') : t('Start · 96 BPM', '开始合奏 · 96 BPM'), 'main') +
    button('slow', t('Slow · 7 hits', '慢速 · 命中 7 次')) +
    '</div>'
  )
}

// Treble staff. Each step is half a line spacing. D4 sits below E4, D5 on line four.
function score(l: Lesson) {
  const y = [78, 60, 54, 48, 36]
  const notes = piano
    .map((key, i) => {
      const x = 77 + eighths[i] * 21.5,
        cy = y[key],
        down = cy <= 48
      const cls = i < l.phrase.length ? 'played' : i === l.phrase.length ? 'current' : ''
      const stem = down ? 'M-7 0v31' : 'M7 0v-31'
      return (
        '<g class="ink ' +
        cls +
        '" transform="translate(' +
        x +
        ' ' +
        cy +
        ')">' +
        '<rect x="-10" y="' +
        (10 - cy) +
        '" width="20" height="81" rx="8"/>' +
        '<ellipse rx="7.5" ry="5.2" transform="rotate(-19)"/>' +
        '<path d="' +
        stem +
        (i === 8 ? 'q-2 -10 10 -20' : '') +
        '" stroke="currentColor" stroke-width="2.2" fill="none"/>' +
        (i === 7 ? '<circle cx="13" cy="5" r="2.4"/>' : '') +
        '<text y="' +
        (106 - cy) +
        '">' +
        (i < 5 || i < l.phrase.length || l.retry || l.phase === 'listen' ? label(l, key) : '·') +
        '</text></g>'
      )
    })
    .join('')
  // A handwritten clef path keeps the score independent of device music fonts.
  return (
    '<svg viewBox="0 0 426 115" class="score" role="img" aria-label="' +
    t('Treble clef, two measures', '高音谱号，两小节') +
    '">' +
    '<path stroke="#583522" d="M10 24H416M10 36H416M10 48H416M10 60H416M10 72H416M10 24V72M235 24V72M411 24V72M415 24V72"/>' +
    '<path d="M32 66 C14 55 47 36 46 59 C45 78 17 77 16 57 C15 42 41 31 36 13 C34 4 23 18 27 34 L39 84 Q38 100 25 93" fill="none" stroke="#332437" stroke-width="3.9" stroke-linecap="round"/>' +
    '<circle cx="26" cy="90" r="4.8" fill="#332437"/><text x="46" y="31" fill="#332437" font-size="22">♯</text>' +
    '<g font-size="15" font-weight="bold" fill="#332437"><text x="59" y="42">4</text><text x="59" y="64">4</text></g><path stroke="#302133" stroke-width="4" d="M84 47H105.5"/>' +
    notes +
    '</svg>'
  )
}

function keyboard(l: Lesson, touch: boolean) {
  return (
    score(l) +
    '<div class="instruction">' +
    (l.phase === 'listen'
      ? t('Watch the notes light up.', '听示范，留意变亮的音符。')
      : l.retry
        ? t('Try that note again. Names are shown.', '重试这一音，已标出唱名。')
        : t(
            'Read left to right. The second bar hides the names. Re′ is the high D.',
            '从左向右弹，第二小节隐去唱名。Re′ 是高音。',
          )) +
    '</div>' +
    pads(l, touch, l.phase === 'listen')
  )
}
function memory(l: Lesson, touch: boolean) {
  const count = l.pattern.length
  return (
    '<div class="meter"><span>' +
    t('Echo ', '回声 ') +
    (l.round + 1) +
    ' / ' +
    bells.length +
    '</span><span>' +
    l.phrase.length +
    ' / ' +
    count +
    '</span></div>' +
    '<div class="echoes">' +
    l.pattern
      .map(
        (k, i) =>
          '<b class="' +
          (i < l.phrase.length ? 'struck' : '') +
          '">' +
          (i < l.phrase.length ? label(l, k) : '·') +
          '</b>',
      )
      .join('') +
    '</div>' +
    '<div class="instruction">' +
    (l.phase === 'listen'
      ? t('Listen. Watch which bells glow.', '听钟声，看哪口钟亮起。')
      : l.retry
        ? t('Try this round again, or listen once more.', '本轮重新敲，也可以再听一次。')
        : l.heard
          ? t('Your turn. Repeat from memory.', '轮到你了，凭记忆敲回去。')
          : t('Listen first. Each round adds a note.', '先听示范，每轮增加一音。')) +
    '</div>' +
    pads(l, touch, !l.heard || l.phase === 'listen')
  )
}
export function challenge(l: Lesson, touch: boolean) {
  const listening = l.phase === 'listen'
  if (l.q === 0) return drum(l, touch)
  if (l.q === 1)
    return (
      '<div class="imprint"><i>ARMÉE DU</i>' +
      l.pattern.map((k, i) => '<b>' + (i < l.phrase.length ? label(l, k) : '·') + '</b>').join('') +
      '</div>' +
      '<div class="instruction">' +
      (l.retry
        ? t('Try RHIN, from left to right.', '依次排出 R H I N，再试一次。')
        : t('Set the French name of the river Luc mentioned.', '排出鼓手说的河名，用四个法文字母。')) +
      '</div>' +
      pads(l, touch)
    )
  if (l.q === 3) return pads(l, touch)
  return (
    (l.q === 2 ? keyboard(l, touch) : memory(l, touch)) +
    (listening
      ? ''
      : button(
          'begin',
          l.q === 4 && !l.heard ? t('▶ Listen first', '▶ 听钟声') : t('▶ Listen', '▶ 示范'),
          'listen',
        ))
  )
}

export function paintChallenge(root: HTMLElement, l: Lesson, now: number) {
  if (l.phase === 'drum') {
    const eta = (l.start - now) / l.spacing
    const feedback = {
      perfect: t('Perfect', '精准'),
      good: t('Good', '合拍'),
      early: t('Early', '抢拍'),
      wrong: t('Wrong drum', '错鼓'),
      miss: t('Miss', '漏拍'),
    }
    const grade = l.feedback && now - l.feedbackAt < 0.5 ? feedback[l.feedback] : null
    const judge = root.querySelector('#judge')!
    const label = grade ?? (eta > 0 ? t('Ready ', '准备 ') + Math.min(3, Math.ceil(eta)) : t('Keep time', '跟上节奏'))
    if (judge.textContent !== label) judge.textContent = label
    const combo = root.querySelector('#combo')!
    const points = l.hits + ' / 12　' + t('Streak ', '连击 ') + l.streak
    if (combo.textContent !== points) combo.textContent = points
    root.querySelector('#rim')?.setAttribute('fill', grade && l.streak ? '#418674' : '#4e3737')
    root.querySelectorAll<SVGGElement>('.pulse').forEach((n, i) => {
      n.style.visibility = i < l.next ? 'hidden' : 'visible'
      n.setAttribute('transform', 'translate(' + (51 + ((l.due(i) - now) * 132) / l.spacing) + ' 38)')
    })
  } else if (l.phase === 'listen') {
    const j = l.sounding(now)
    root.querySelectorAll('.ink,.echoes b').forEach((n, i) => n.classList.toggle('sounding', i === j))
    root.querySelectorAll('.pad').forEach((n, i) => n.classList.toggle('sounding', i === l.pattern[j]))
  }
}
