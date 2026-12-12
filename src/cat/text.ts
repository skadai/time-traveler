import { t } from '../core/language'
import type { Run } from './run'
export type Pair = [en: string, zh: string]
export const stages: Pair[] = [
  ['Petite France', '小法兰西区'],
  ['Poster Street', '告示街'],
  ['The mayor’s house', '市长宅邸'],
  ['The quays', '码头送别'],
  ['The bell gallery', '大教堂钟廊'],
  ['The attic', '鲁热的阁楼'],
]
export const tokens: Pair[] = [
  ['Drumstick', '鼓槌'],
  ['Proclamation', '告示'],
  ['Staff paper', '谱纸'],
  ['Cockade', '三色花结'],
  ['Candle', '烛头'],
]
export const lines = {
  intro: [
    'Strasbourg, April 1792. The mayor has asked for a song. Captain Rouget has only a blank page.',
    '1792 年，斯特拉斯堡。市长想要一首行军曲，鲁热上尉的桌上却只有一张白纸。',
  ],
  opening: ['Before his candle goes out, bring him the sounds of the city.', '趁烛火还亮着，把城里的声音带回阁楼。'],
  stick: ['There it is! The boy on the left bank is missing a drumstick.', '找到了！左岸的小鼓手正缺这根鼓槌。'],
  full: [
    'Both sticks! Listen, little one. Tomorrow we leave for the Rhine.',
    '两根都齐了！小家伙，你听，明天我们就往莱茵河去。',
  ],
  single: ['I can still keep time with one stick.', '只剩一根鼓槌，也能打出行军的拍子。'],
  poster: [
    'The ink is still wet. Under the words, hear the marching feet.',
    '告示上的墨还没干。字里行间，已经响起脚步声。',
  ],
  paper: [
    'Take this sheet to the captain. I left the notes for him to write.',
    '小猫，把这张谱纸送给上尉吧。音符，留给他写。',
  ],
  ribbon: [
    'My son will march at dawn. Pin these colours close to his heart.',
    '天亮我儿子就要出发了。把这朵花，别在他心口。',
  ],
  wax: ['A little wax from the bell keeper. Twenty more seconds of light.', '守钟人留下一截蜡烛，足够再照亮二十秒。'],
  singing: ['There it is. The first line of the song for the Army of the Rhine.', '听，写给莱茵军的战歌，有了第一句。'],
  out: ['The last light has gone out.', '最后一点烛光熄灭了。'],
} satisfies Record<string, Pair>
export const pickup = [lines.stick, lines.poster, lines.paper, lines.ribbon, lines.wax]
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
  if (r.x > -3 && z > 35 && z < 64) {
    if (!r.bag[0] && z < 47) return t('Find the drumstick on the far bank  →', '继续向右找鼓槌  →')
    if (z > 60) return t('Back up to the bridge, then turn left', '后退几步，左转过桥')
    return t('←  Cross back to the left bank', '←  沿木桥回到左岸')
  }
  if (r.x > -3 && z >= 187 && z <= 196)
    return z > 193
      ? t('Back up to the dock and cross left', '后退几步，左转过码头')
      : t('←  Return to the left bank', '←  回到左岸')
  if (z > 278 && Math.abs(r.x + 7) > 1.7)
    return r.x < -7 ? t('Window  →', '窗口在右侧  →') : t('←  Window', '←  窗口在左侧')
  if (r.highWall)
    return z < 104
      ? t('High wall ahead · run to the edge', '前方高墙，先跑到金边')
      : t('Hold jump to climb the eaves', '按住跳跃，攀上高檐')
  if (r.longGap)
    return z < 143
      ? t('Wide gap ahead  ·  boards on the left', '前方宽巷，跑到金边或走左侧木架')
      : t('Hold to leap across', '长按飞跃，跳过宽巷')
  if (r.atLip) return t('Jump at the gold edge', '金色屋檐处起跳')
  if (r.edge) return t('Move back onto the roof', '往屋顶内侧走')
  if (z < 25) return t('Jump the gold eaves  ·  move freely across the tiles', '金边起跳  ·  左右横移可绕开烟囱')
  if (z < 47 && !r.bag[0]) return t('Drumstick on the right bank  →', '右转过桥找鼓槌  →')
  if (z < 61) return t('←  Return to the drummer on the left', '←  回左岸找小鼓手')
  if (z < 88) return t('Dodge the watchman’s light', '绕开巡夜人的灯光')
  if (z < 100 && !r.bag[1]) return t('←  Take a corner of the poster', '←  叼走一角告示')
  if (z < 125 && !r.bag[2]) return t('Sheet music by the window  →', '右侧窗边的谱纸  →')
  if (z < 166) return t('Follow the river towards the mast', '沿河跑向桅杆')
  if (z < 187 && !r.bag[3]) return t('Jump for the cockade on the right  →', '右边桅杆旁跳起，接住花结  →')
  if (z < 196) return t('←  Back to the left bank', '←  回左岸上屋顶')
  if (z < 242 && !r.bag[4]) return t('←  Find the candle under the bell', '←  钟下左侧有一截蜡烛')
  if (z < 253) return t('Land on the pulse to regain breath', '跟着鼓点落地，恢复体力')
  return t('Head for the glowing window', '跑向正中亮着灯的窗户')
}
export const controls = (touch: boolean) =>
  touch
    ? t(
        'Drag to move in any direction. Push up fully to sprint. Tap to hop or hold to leap and climb.',
        '摇杆可前后左右移动，推到底冲刺。轻点小跳，按住大跳或攀爬。',
      )
    : t(
        'WASD / arrows · Shift sprint · Space tap or hold · V view · Esc pause',
        'WASD / 方向键移动　Shift 冲刺　空格轻按小跳、按住大跳或攀爬　V 视角　Esc 暂停',
      )
export function notes(r: Run, bag: boolean) {
  if (bag)
    return tokens.map((pair, i) => ({
      title: t(...pair),
      body: r.bag[i] ? t(...pickup[i]) : t('Look for a gold diamond in ', '寻找金色菱形 · ') + t(...stages[i]),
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
