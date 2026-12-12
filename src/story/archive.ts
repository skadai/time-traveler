// Historical archive dossiers for the 1912 Terra Nova South Pole party.
// Each entry includes an optional `photoSrc` slot ready to display authentic archival photographs
// as soon as the historical photo pack is dropped into `src/assets/archive/`.

export interface ArchiveEntry {
  id: 'scott' | 'wilson' | 'bowers' | 'oates'
  name: { zh: string; en: string }
  role: { zh: string; en: string }
  dates: string
  quote: { zh: string; en: string }
  bio: { zh: string; en: string }
  /** Optional authentic archival photo URL/data URI (ready for user-supplied historical pack). */
  photoSrc?: string
  photoCaption?: { zh: string; en: string }
}

export const ARCHIVE_ENTRIES: readonly ArchiveEntry[] = [
  {
    id: 'scott',
    name: { zh: '罗伯特·法尔肯·斯科特', en: 'Robert Falcon Scott' },
    role: { zh: '探险队队长 · 英国皇家海军上校', en: 'Expedition Leader · Captain, Royal Navy' },
    dates: '1868 – 1912',
    quote: {
      zh: '“我们将坚持到最后一刻，但我们越来越虚弱，终点不会远了。真可惜，我想我写不下去了。”',
      en: '“We shall stick it out to the end, but we are getting weaker, of course, and the end cannot be far. It seems a pity, but I do not think I can write more.”',
    },
    bio: {
      zh: '1912 年 3 月 29 日写下最后一篇有日期的日记。十一英里之外，就是满载燃料与口粮的一吨补给站。',
      en: 'Wrote his last dated journal entry on 29 March 1912, trapped by a blizzard eleven miles short of One Ton Depot.',
    },
  },
  {
    id: 'wilson',
    name: { zh: '爱德华·阿德里安·威尔逊', en: 'Edward Adrian Wilson' },
    role: { zh: '首席科学家 · 医生与自然画家', en: 'Chief of Scientific Staff · Physician & Artist' },
    dates: '1872 – 1912',
    quote: {
      zh: '“直到最后，他们仍拖着那三十五磅的地质岩石标本，从未丢弃。”',
      en: '“To the very last, they hauled 35 pounds of geological specimens on the sledge and never abandoned them.”',
    },
    bio: {
      zh: '队伍的精神支柱。即便在严寒和极度虚弱中，他仍坚持收集的舌羊齿化石后来成为大陆漂移学说的关键证据。',
      en: 'The quiet heart of the party; the Glossopteris plant fossils he refused to abandon later helped prove continental drift.',
    },
  },
  {
    id: 'bowers',
    name: { zh: '亨利·“小鸟”·鲍尔斯', en: 'Henry “Birdie” Bowers' },
    role: { zh: '军需与导航官 · 徒步走完南极全程', en: 'Storekeeper & Navigator · Marched Without Skis' },
    dates: '1883 – 1912',
    quote: {
      zh: '“他是世界上最坚韧的旅行者。”——斯科特日记',
      en: '“The hardiest traveller that ever undertook a polar journey.” — Scott’s journal',
    },
    bio: {
      zh: '三人中最年轻的一位，负责管理全部补给和气象观测，在零下四十度的归途中仍每天记录天气数据。',
      en: 'The youngest of the final three; managed rations and kept meticulous meteorological logs even in −40°C storms.',
    },
  },
  {
    id: 'oates',
    name: { zh: '劳伦斯·奥茨', en: 'Lawrence Oates' },
    role: { zh: '陆军上尉 · 负责照料矮种马', en: 'Captain, Inniskilling Dragoons · In Charge of Ponies' },
    dates: '1880 – 1912',
    quote: {
      zh: '“我出去一下，可能要过一会儿才回来。”',
      en: '“I am just going outside and may be some time.”',
    },
    bio: {
      zh: '1912 年 3 月 16 日（他三十二岁生日前后），为了不拖累伤病同伴，他独自走进暴风雪，再也没有回来。',
      en: 'Around his 32nd birthday on 16 March 1912, he walked out into the blizzard alone so his frostbitten feet would not slow his companions.',
    },
  },
]
