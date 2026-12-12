import { t } from '../core/language'
import type { Run } from './run'
import { voices, type Voice } from './voices'
export type Pair = [en: string, zh: string]
export const stages: Pair[] = [
  ['Petite France', '小法兰西区'],
  ['Poster Street', '告示街'],
  ['The mayor’s house', '市长宅邸'],
  ['The quays', '码头送别'],
  ['The bell gallery', '大教堂钟廊'],
  ['Dawn chorus', '黎明合唱'],
  ['The attic', '鲁热的阁楼'],
]
export const tokens: Pair[] = [
  ['Drumstick', '鼓槌'],
  ['Proclamation', '告示'],
  ['Staff paper', '谱纸'],
  ['Cockade', '三色花结'],
  ['Candle', '烛头'],
]
export const names: Pair[] = [
  ['Drummer', '小鼓手'],
  ['Printer', '印刷学徒'],
  ['Pianist', '琴师'],
  ['Mother', '送行的母亲'],
  ['Bell keeper', '守钟人'],
]
export const errands: Pair[] = [
  [
    'Cross the first bridge to the right. Bring the stick back to the drummer to start the march.',
    '过第一座木桥去右岸捡鼓槌，交还左岸小鼓手，敲出行军节拍。',
  ],
  [
    'Slip past the lantern. Fetch a broadside on the right for the apprentice on the left.',
    '躲开巡夜灯，去右岸叼告示，帮左岸印刷学徒补上褪色的河名。',
  ],
  [
    'Climb the high eaves. Look by the dog across the river. The pianist needs a clean sheet.',
    '攀上高檐，过桥去看门犬旁找谱纸，带回左岸请琴师写下旋律。',
  ],
  [
    'Leap for the ribbon by the mast. Find the mother and son on the left to see him off.',
    '在码头桅杆旁跳起接住花结，带回左岸，陪母亲送别即将出发的儿子。',
  ],
  [
    'Leap up the terraces. Fetch the candle under the bell and ring in the dawn with the keeper.',
    '跳上石阶，捡起铜钟下的烛头续光，和右边的守钟人一起敲响黎明。',
  ],
  [
    'Visit four choirs on alternating banks. Follow their song to the light in Rouget’s attic.',
    '沿木桥往返两岸，唤醒四组合唱者，再把歌声送进鲁热亮灯的阁楼。',
  ],
]
export const encounters: { title: Pair; line: Voice; after: Voice; keys: Pair[] }[] = [
  {
    title: ['Luc · the drummer', '小鼓手 · 吕西安'],
    line: voices.luc,
    after: voices.lucAfter,
    keys: [
      ['Low', '低鼓'],
      ['High', '高鼓'],
    ],
  },
  {
    title: ['Émile · the apprentice', '印刷学徒 · 埃米尔'],
    line: voices.emile,
    after: voices.emileAfter,
    keys: [
      ['H', 'H'],
      ['N', 'N'],
      ['R', 'R'],
      ['I', 'I'],
    ],
  },
  {
    title: ['Adèle · the pianist', '琴师 · 阿黛尔'],
    line: voices.adele,
    after: voices.adeleAfter,
    keys: ['Re', 'Sol', 'La', 'Si', 'Re′'].map((n) => [n, n]),
  },
  {
    title: ['Jeanne · at the quay', '码头的母亲 · 让娜'],
    line: voices.jeanne,
    after: voices.jeanneAfter,
    keys: [
      ['On his coat · +30s', '别在胸口 · 加 30 秒'],
      ['On the mast · speed', '系到桅杆 · 加速'],
    ],
  },
  {
    title: ['Baptiste · the bell keeper', '守钟人 · 巴蒂斯特'],
    line: voices.baptiste,
    after: voices.baptisteAfter,
    keys: [
      ['Low', '低钟'],
      ['Mid', '中钟'],
      ['High', '高钟'],
    ],
  },
]
export const opening: Pair = [
  'Five errands, one song. Follow the gold trail to the first drumstick.',
  '跑遍两岸，带回五件信物，为鲁热谱出《马赛曲》。先过桥找鼓槌。',
]
export const pickup = [voices.stick, voices.poster, voices.paper, voices.ribbon, voices.wax]
export const lore: Pair[][] = [
  [
    ['A night in Strasbourg', '斯特拉斯堡的一夜'],
    [
      'On the night of 25–26 April 1792, during the French Revolution, Claude Joseph Rouget de Lisle composed the War Song for the Army of the Rhine. Minette and her errands are fictional.',
      '法国大革命期间，1792 年 4 月 25 日至 26 日夜，鲁热·德·利尔在斯特拉斯堡写下《莱茵军战歌》。米奈特和她的夜行是游戏虚构的故事。',
    ],
    ['Autograph manuscript', '作者手稿'],
  ],
  [
    ['How the song travelled', '歌声如何远行'],
    [
      'Copies circulated in Alsace. Volunteers from Marseille sang it on their way to Paris. The name of their city stayed with the song.',
      '手抄本和印刷本在阿尔萨斯流传。来自马赛的志愿者把歌声带到巴黎，人们便用他们的来处称呼这首歌。',
    ],
    ['The Marseills March · London, 1792', '《马赛进行曲》 · 伦敦，1792 年'],
  ],
  [
    ['Many voices', '同一首歌，不同的声音'],
    [
      'France declared it a national song on 14 July 1795. Many settings followed. This Paris edition dates from 1840.',
      '1795 年 7 月 14 日，法国将它定为国歌。不同的配器与唱法陆续流传，图中是 1840 年的巴黎版本。',
    ],
    ['Jules Laisné · Paris, 1840', '朱尔·莱内 · 巴黎，1840 年'],
  ],
]
export function objective(r: Run) {
  const z = -r.z
  const q = r.quest
  const backwards = r.z < r.target.z - 1.8
  if (backwards)
    return t('↓ Backtrack to the gold marker · open the map for help', '↓ 后退找金色标记 · 点地图可回到路口')
  if (q === 9 && z > 416 && Math.abs(r.x + 7) > 1.7)
    return r.x < -7 ? t('Window  →', '窗口在右侧  →') : t('←  Window', '←  窗口在左侧')
  if (q === 1 && z <= 63 && r.x > -3)
    return t('← Cross back to the left bank, then go ahead', '← 先走到左岸屋顶，再向前跑')
  if (r.highWall && q === 2)
    return z < 104
      ? t('High wall ahead · run to the edge', '前方高墙，先跑到金边')
      : t('Hold jump to climb the eaves', '按住跳跃，攀上高檐')
  if (r.longGap)
    return z < 143
      ? t('Wide gap ahead  ·  boards on the left', '前方宽巷，跑到金边或走左侧木架')
      : t('Hold to leap across', '长按飞跃，跳过宽巷')
  if (r.atLip) return t('Jump at the gold edge', '金色屋檐处起跳')
  if (q === 0 && z < 34)
    return t('Jump two gaps, then turn right for the drumstick', '金边起跳，过两道缺口后往右过桥找鼓槌')
  if (q === 1 && z < 85) return t('Dodge the lantern · cross right for the poster', '避开巡夜灯 · 过桥去右岸叼告示')
  if (q === 3 && !r.bag[q])
    return z < 170
      ? t('Head for the mast at the quay', '跑向码头的桅杆，找三色花结')
      : t('Jump by the mast to catch the ribbon', '靠近桅杆旁的花结，原地跳起接住它')
  if (q === 4 && !r.bag[q])
    return t('Leap up the terraces · candle below the bell', '沿石阶跳上钟楼 · 铜钟下方偏左找烛头')
  if (q === 9) return t('Bring the song to the glowing attic window', '把歌声送到正中亮着灯的阁楼窗口')
  if (q >= 5)
    return (
      (r.target.x > 0 ? t('Right bank → ', '右岸 → ') : t('← Left bank ', '← 左岸 ')) +
      t('Join the choir ', '靠近合唱者 ') +
      (q - 4) +
      '/4'
    )
  if (r.bag[q]) {
    if (q < 3 && r.x > 3 && z < [48, 95.3, 117.3][q])
      return t('↑ Next bridge · return left to the ', '↑ 前方木桥左转，去找') + t(...names[q])
    const dx = r.target.x - r.x
    return (
      t('Bring the ', '把') +
      t(...tokens[q]) +
      t(' to the ', '送给') +
      t(...names[q]) +
      (Math.abs(dx) < 1.7 ? ' ↑' : dx > 0 ? ' →' : ' ←')
    )
  }
  if (r.x >= 3) {
    const dx = r.target.x - r.x
    return t('Find the ', '靠近') + t(...tokens[q]) + (Math.abs(dx) < 1.35 ? ' ↑' : dx > 0 ? ' →' : ' ←')
  }
  return [
    t('Cross right for the drumstick →', '右转过木桥，捡起鼓槌 →'),
    t('Poster on the right bank →', '往右过桥，叼走告示 →'),
    t('Find the paper by the dog →', '往右过桥，去看门犬旁找谱纸 →'),
  ][q]
}
export const controls = (touch: boolean) =>
  touch
    ? t(
        'Drag to move in any direction. Push up fully to sprint. Tap to hop or hold to leap and climb.',
        '摇杆可前后左右移动，推到底冲刺。轻点小跳，按住大跳或攀爬。',
      )
    : t(
        'WASD / arrows · Shift sprint · Space tap or hold · M map · V view · Esc pause',
        'WASD / 方向键移动　Shift 冲刺　空格轻按小跳、按住大跳或攀爬　M 地图　V 视角　Esc 暂停',
      )
export function notes(r: Run, bag: boolean) {
  if (bag)
    return tokens.map((pair, i) => ({
      title: t(...pair),
      body: t(...errands[i]),
      icon: r.bag[i] ? 'bag' : 'watch',
    }))
  return [
    { title: t('Minette', '米奈特'), body: controls(true) },
    {
      title: t('Candlelight', '烛光'),
      body: t(
        'Falling costs seven seconds. The watchman costs five. The candle under the bell adds twenty.',
        '摔落扣 7 秒，被巡夜人照到扣 5 秒。拾起钟下的烛头可补回 20 秒。',
      ),
      icon: 'watch',
    },
    {
      title: t('The music', '乐谱'),
      body: t(
        'Each find changes the arrangement. Land with the drum for a burst of speed and breath.',
        '收集物会改变曲子的配器。跟着鼓点落地，可以短暂加速并恢复体力。',
      ),
      icon: 'hand',
    },
  ]
}
