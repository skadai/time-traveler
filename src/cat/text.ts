import { t } from '../core/language'
import type { Run } from './run'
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
export const encounters: { title: Pair; line: Pair; keys: Pair[]; after: Pair }[] = [
  {
    title: ['Luc · the drummer', '小鼓手 · 吕西安'],
    line: [
      'You found it! My hands shake when I think of the Rhine. Play the first three beats with me?',
      '你捡回来了！一想到明天要去莱茵河，我的手就发抖。陪我打头三拍好吗？',
    ],
    keys: [
      ['Boom', '咚'],
      ['Tap', '嗒'],
    ],
    after: ['The Rhine! Tell the printer where we march.', '记住，是莱茵河！替我告诉印刷铺的学徒。'],
  },
  {
    title: ['Émile · the apprentice', '印刷学徒 · 埃米尔'],
    line: [
      'Wet ink, tiny paw prints… You smudged the river! Where did Luc say he was marching?',
      '油墨还没干，你这一脚把河名踩糊了！鼓手说他们明天去哪儿？',
    ],
    keys: [
      ['The Seine', '塞纳河'],
      ['The Rhine', '莱茵河'],
    ],
    after: ['The Army of the Rhine! There’s a pianist above the high eaves.', '莱茵军！快，高檐上的琴师还等着谱纸呢。'],
  },
  {
    title: ['Adèle · the pianist', '琴师 · 阿黛尔'],
    line: [
      'My dog will only give up his paper to a cat. Walk your paws up the keys. I’ll write it down.',
      '我的狗，偏肯把纸让给一只猫。来，用爪子踩琴键，我把你弹的写下来。',
    ],
    keys: [
      ['D · Re', 'Re'],
      ['G · Sol', 'Sol'],
      ['A · La', 'La'],
    ],
    after: [
      'Hear the tune rise? There’s a ribbon caught in the rigging.',
      '听，旋律往上走了！码头的桅杆上还挂着一朵花结。',
    ],
  },
  {
    title: ['Jeanne · at the quay', '码头的母亲 · 让娜'],
    line: [
      'His father wore those colours. Should I pin them over his heart, or tie them to the mast so he can see us from the river?',
      '他父亲也戴过这朵花。别在他胸前，还是系到桅杆上，让他在船上也能看见我们？',
    ],
    keys: [
      ['On his coat · +30s', '别在胸口 · 加 30 秒'],
      ['On the mast · speed', '系到桅杆 · 加速'],
    ],
    after: ['We’ll sing until his boat is out of sight.', '只要还能看见船，我们就一直唱。'],
  },
  {
    title: ['Baptiste · the bell keeper', '守钟人 · 巴蒂斯特'],
    line: [
      'One candle left. The singers across the water are waiting for the four bells of dawn. Will you call them?',
      '只剩最后一点蜡了。两岸的歌手都在等四声晨钟。小家伙，你来叫醒他们吧。',
    ],
    keys: [
      ['Low', '低钟'],
      ['Mid', '中钟'],
      ['High', '高钟'],
    ],
    after: [
      'Four choirs, one song. Cross to the right for the first voice!',
      '四处歌声，合成一首歌。过桥去右岸，找到第一组歌手！',
    ],
  },
]
export const lines = {
  intro: [
    'Strasbourg, April 1792. Rouget needs a song. Over the first bridge, a drumstick waits.',
    '1792 年，斯特拉斯堡。鲁热正等着一首歌。先跳过两道屋檐，右转过桥找鼓槌。',
  ],
  opening: [
    'Five errands, one song. Follow the gold trail to the first drumstick.',
    '跑遍两岸，带回五件信物，为鲁热谱出《马赛曲》。先过桥找鼓槌。',
  ],
  stick: ['The boy on the left bank is missing a drumstick.', '左岸的小鼓手正缺这根鼓槌。'],
  poster: ['A paw print on the wet ink. Better find the printer!', '哎呀，告示上多了个爪印。快去找印刷学徒！'],
  paper: ['Paper for the pianist. Take the bridge back to the left.', '叼好谱纸，过桥回左岸找琴师。'],
  ribbon: ['A keepsake for a son leaving at dawn.', '这朵花结，是母亲给明早启程的儿子准备的。'],
  wax: ['Twenty more seconds of light. Find the keeper.', '烛头续了二十秒的光。去找守钟人。'],
  singing: ['The first line of the song for the Army of the Rhine.', '听，写给莱茵军的战歌，有了第一句。'],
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
