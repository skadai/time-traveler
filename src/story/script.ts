// Dialogue, pickups and endings. All dialogue is fictional dramatisation unless marked `historical`.
// See docs/gdd.md §2 for the boundary between history and fiction.

export interface Line {
  voice: string
  speaker: string
  en: string
  zh: string
  /** true only for words recorded in historical sources (e.g. Scott's journal) */
  historical?: boolean
}

export const DIALOGUE: Record<string, Line[]> = {
  'depot.briefing': [
    {
      voice: 'brief-1', speaker: 'Rescuer',
      en: "Five miles south. Three men. They're running out of time.",
      zh: '往南五英里，有三个人。他们的时间不多了。',
    },
    {
      voice: 'brief-2', speaker: 'Rescuer',
      en: "If you find them, tell them we haven't forgotten them.",
      zh: '如果你找到了他们，告诉他们，我们没有忘记他们。',
    },
  ],
  'echo.oates.appear': [
    {
      voice: 'oates', speaker: 'Oates',
      en: 'I am just going outside and may be some time.',
      zh: '我出去一下，可能要过一会儿才回来。',
      historical: true,
    },
  ],
  // fictional memory triggered by the expedition photograph (GDD §3 act 3)
  'memory.photo': [
    {
      voice: 'photo-1', speaker: 'Memory',
      en: 'Cape Evans, winter. Someone is laughing by the pianola; Wilson sketches by the stove.',
      zh: '埃文斯角，冬天。有人在自动钢琴边大笑，威尔逊在炉子旁画速写。',
    },
    {
      voice: 'photo-2', speaker: 'Memory',
      en: 'Bowers checks the stores again. Oates is with the ponies, as always.',
      zh: '鲍尔斯又一次清点物资。奥茨照例待在马厩里。',
    },
  ],
  // the pocket watch (GDD §7): the wind stops, hoofbeats in the distance
  'memory.watch': [
    {
      voice: 'watch', speaker: '…',
      en: 'The hands are turning backwards. For a moment, the wind is gone.',
      zh: '指针在倒着走。有那么一瞬间，风停了。',
    },
  ],
  'arrive.tentFlap': [{ voice: 'tent', speaker: '?', en: 'Good God… is someone there?', zh: '天哪……外面有人吗？' }],
}

export const PICKUPS = {
  'pickup.photo': { name: { zh: '探险队合影', en: 'Expedition photograph' }, effect: { flag: 'photo' } },
  'pickup.fuel': { name: { zh: '一罐炉用燃料', en: 'A tin of stove fuel' }, effect: { supplies: +10 } },
  'pickup.watch': {
    name: { zh: '神秘怀表', en: 'The pocket watch' },
    effect: { flag: 'watch' },
    inscription: 'WATERLOO · 1815',
  },
} as const

export type EndingId = 'tooLate' | 'notEnough' | 'secondChance' | 'rewritten'

export interface EndingInput {
  arrived: boolean
  timeLeft: number
  warmth: number
  supplies: number
}

export function survivorCountFor(supplies: number): 1 | 2 | 3 {
  if (supplies >= 70) return 3
  if (supplies >= 35) return 2
  return 1
}

export function pickEnding(s: EndingInput): EndingId {
  if (!s.arrived || s.timeLeft <= 0 || s.warmth <= 0 || s.supplies <= 0) return 'tooLate'
  if (s.supplies < 35) return 'notEnough'
  if (s.supplies < 70) return 'secondChance'
  return 'rewritten'
}

export interface ExplorerOutcome {
  id: 'scott' | 'wilson' | 'bowers'
  name: { zh: string; en: string }
  survived: boolean
  note: { zh: string; en: string }
}

export const ENDING_FATES: Record<EndingId, { rescued: number; lost: number; roster: readonly ExplorerOutcome[] }> = {
  rewritten: {
    rescued: 3,
    lost: 0,
    roster: [
      { id: 'scott', name: { zh: '罗伯特·斯科特', en: 'Robert Scott' }, survived: true, note: { zh: '靠充足燃油与热粮稳住冻伤，亲手把日记带回基地', en: 'Stabilised by hot food and stove fuel; carried his journals home' } },
      { id: 'wilson', name: { zh: '爱德华·威尔逊', en: 'Edward Wilson' }, survived: true, note: { zh: '照料同伴熬过风暴，亲手护住了三十五磅地质标本', en: 'Tended the others through the gale and kept the 35 lb of fossils safe' } },
      { id: 'bowers', name: { zh: '亨利·鲍尔斯', en: 'Henry Bowers' }, survived: true, note: { zh: '暴风雪平息后领队走出最后十一英里，全员生还', en: 'Navigated the final eleven miles once the storm cleared; all three lived' } },
    ],
  },
  secondChance: {
    rescued: 2,
    lost: 1,
    roster: [
      { id: 'scott', name: { zh: '罗伯特·斯科特', en: 'Robert Scott' }, survived: false, note: { zh: '足部严重冻伤，把最后一份热茶让给同伴后在帐篷内安静辞世', en: 'Too severely frostbitten; gave his last warm rations to his companions' } },
      { id: 'wilson', name: { zh: '爱德华·威尔逊', en: 'Edward Wilson' }, survived: true, note: { zh: '凭借你带来的煤油与热汤撑过风雪，带着斯科特的手稿生还', en: 'Pulled through on your stove fuel and brought Scott’s journals back' } },
      { id: 'bowers', name: { zh: '亨利·鲍尔斯', en: 'Henry Bowers' }, survived: true, note: { zh: '与威尔逊互相搀扶抵达一吨补给站，活了下来', en: 'Reached One Ton Depot alongside Wilson and survived the Barrier' } },
    ],
  },
  notEnough: {
    rescued: 1,
    lost: 2,
    roster: [
      { id: 'scott', name: { zh: '罗伯特·斯科特', en: 'Robert Scott' }, survived: false, note: { zh: '补给所剩无几，将最后一口温热留给了最年轻的鲍尔斯', en: 'With too little left in the pack, he gave the last warmth to Bowers' } },
      { id: 'wilson', name: { zh: '爱德华·威尔逊', en: 'Edward Wilson' }, survived: false, note: { zh: '在零下四十度的最后一夜平静合眼，长眠于罗斯冰障', en: 'Closed his eyes quietly on the final night on the Ross Ice Shelf' } },
      { id: 'bowers', name: { zh: '亨利·鲍尔斯', en: 'Henry Bowers' }, survived: true, note: { zh: '靠仅存的干粮与半罐燃料独自撑到风停，替两位同伴带回了遗书', en: 'Survived on the last scraps of fuel and rations to carry their letters home' } },
    ],
  },
  tooLate: {
    rescued: 0,
    lost: 3,
    roster: [
      { id: 'scott', name: { zh: '罗伯特·斯科特', en: 'Robert Scott' }, survived: false, note: { zh: '未能等到救援，于 1912 年 3 月底长眠帐篷之中', en: 'No relief reached the tent; died in late March 1912' } },
      { id: 'wilson', name: { zh: '爱德华·威尔逊', en: 'Edward Wilson' }, survived: false, note: { zh: '安静躺在睡袋中，身旁留着写给妻子的告别信', en: 'Found peacefully in his sleeping bag beside his letters' } },
      { id: 'bowers', name: { zh: '亨利·鲍尔斯', en: 'Henry Bowers' }, survived: false, note: { zh: '直到暴风雪吞没帐篷，仍守在两位同伴身旁', en: 'Remained beside Scott and Wilson until the end' } },
    ],
  },
}

export const ENDINGS: Record<EndingId, { title: { zh: string; en: string }; body: { zh: string; en: string } }> = {
  tooLate: {
    title: { zh: '风雪未停 · 无人生还', en: 'Too Late · None Saved' },
    body: {
      zh: '暴风雪吞没了最后的路标。十一英里外的帐篷里，斯科特、威尔逊与鲍尔斯没能等到救援的脚步声；直到 1912 年 11 月，搜索队才在雪堆下找到他们的帐篷与日记。',
      en: 'The blizzard swallowed the last cairn. Eleven miles away, Scott, Wilson and Bowers waited in silence until a search party found their tent and journals in November 1912.',
    },
  },
  notEnough: {
    title: { zh: '残火微存 · 仅一人幸存', en: 'One Returned · Two Lost' },
    body: {
      zh: '你冲进了帐篷，但沿途散落的补给让背包里只剩最后半罐煤油与零星干粮。斯科特与威尔逊把最后的温暖让给了最年轻的鲍尔斯——风停之后，只有鲍尔斯独自背着两位同伴的日记走出了冰原。',
      en: 'You reached the tent, but too much had been lost on the trail. Scott and Wilson gave the last fuel and rations to Bowers, who alone walked out after the storm carrying their letters home.',
    },
  },
  secondChance: {
    title: { zh: '重燃炉火 · 两人获救', en: 'Two Saved · One Lost' },
    body: {
      zh: '你带去的煤油重新点亮了普里穆斯炉，却已来不及逆转斯科特严重的足部冻伤。他坚持把最后一杯热茶让给同伴，在风暴停歇前安静合上日记。两天后，威尔逊与鲍尔斯带着他的手稿与地质标本活着回到了营地。',
      en: 'Your stove fuel relit the Primus, yet Scott’s frostbite was too far gone. He gave his last warm rations to his companions; two days later, Wilson and Bowers walked home alive with his journals and specimens.',
    },
  },
  rewritten: {
    title: { zh: '穿越风暴 · 全员生还', en: 'All Three Came Home' },
    body: {
      zh: '充足的煤油与热粮驱散了零下四十度的绝望，普里穆斯炉重新发出温暖的嘶鸣。两天后暴风雪终于平息，斯科特、威尔逊与鲍尔斯相互搀扶着走出帐篷，穿过最后十一英里抵达一吨补给站——三个人全部活了下来。',
      en: 'Full tins of kerosene and hot rations broke the grip of −40°C. When the gale finally dropped two days later, Scott, Wilson and Bowers walked out together across the last eleven miles—all three survived.',
    },
  },
}

export const CREVASSE_ENDING = {
  title: { zh: '坠入冰缝 · 救援中断', en: 'Lost in a Crevasse' },
  body: {
    zh: '雪桥在滑雪板下骤然塌陷，你坠入了漆黑深不见底的冰川裂隙。南极的暴风雪很快抹平了雪面上的滑痕——十一英里外的帐篷里，斯科特、威尔逊与鲍尔斯再也没有等到救援。',
    en: 'The snow bridge collapsed beneath your skis, dropping you into a bottomless glacial fissure. Drifting snow quickly erased your tracks; eleven miles away, Scott, Wilson and Bowers never heard the relief arrive.',
  },
}

/** Authentic 1912 historical summary displayed in the archive panel. */
export const HISTORICAL_NOTE = {
  zh: '1912 年 3 月下旬，斯科特、威尔逊与鲍尔斯在南极归途中被持续九天的暴风雪困在距一吨补给站仅十一英里处。斯科特最后一篇有日期的日记写于 3 月 29 日。',
  en: "In late March 1912, Scott, Wilson and Bowers were trapped by a nine-day blizzard just eleven miles from One Ton Depot. Scott's last dated journal entry was written on 29 March.",
}
