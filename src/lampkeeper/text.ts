// Strings for the lamp-keeper demo. Spoken lines carry the Greek original (shown above the translation, per series rule).
export type Lang = 'en' | 'zh'
const KEY = 'time-traveler.language'
export let lang: Lang = (localStorage.getItem(KEY) === 'zh' ? 'zh' : 'en')
export function setLang(l: Lang) { lang = l; localStorage.setItem(KEY, l) }

const UI = {
  title: { en: 'The Lamp-Keeper', zh: '守灯人' },
  where: { en: 'Theodosian Walls · the last night', zh: '狄奥多西城墙 · 最后一夜' },
  intro: {
    en: 'You are Irene, fourteen, keeper of the watch-lamps. Tonight the great bombard fires across the moat, and the City waits for dawn. Keep the lamps burning.',
    zh: '你是十四岁的伊琳娜，城墙上的守灯人。今夜，巨炮隔着护城河轰击城墙，整座城在等天亮。别让灯灭了。',
  },
  start: { en: 'Take up the lamp', zh: '提起油灯' },
  keys: {
    en: 'WASD / arrows to walk · Shift to run · E to pour oil · C to take cover · M map · drag to look',
    zh: 'WASD / 方向键行走 · Shift 奔跑 · E 添油 · C 躲避 · M 地图 · 拖动视角',
  },
  keysTouch: {
    en: 'Left stick to walk (push far to run) · Pour by a lamp · hold Cover when the cannon warning shows · drag to look',
    zh: '左摇杆行走（推到底奔跑）· 靠近灯按「添油」· 炮击警告出现时按住「躲避」· 拖动屏幕转视角',
  },
  resume: { en: 'Back to the walls', zh: '回到城墙' },
  goal: { en: (n: number, t: number) => `Light the watch-lamps  ${n} / ${t}`, zh: (n: number, t: number) => `点亮哨灯  ${n} / ${t}` },
  goalCover: { en: 'Take cover behind a merlon!', zh: '躲到垛口后面！' },
  pour: { en: 'Hold E — pour oil', zh: '按住 E — 添油' },
  pourTouch: { en: 'Hold ✋ — pour oil', zh: '按住 ✋ — 添油' },
  refill: { en: 'Hold E — fill the jug', zh: '按住 E — 灌满油壶' },
  refillTouch: { en: 'Hold ✋ — fill the jug', zh: '按住 ✋ — 灌满油壶' },
  noOil: { en: 'Not enough oil — find an oil jar', zh: '油不够了 — 去找油缸' },
  incoming: { en: 'THE BASILICA FIRES', zh: '巨炮点火了' },
  act: { en: 'Pour', zh: '添油' },
  duck: { en: 'Cover', zh: '躲避' },
  map: { en: 'Map', zh: '地图' },
  endTitle: { en: 'The lamps burn', zh: '灯都亮了' },
  again: { en: 'Walk the walls again', zh: '再走一遍' },
  oilPct: { en: (p: number) => `oil ${p}%`, zh: (p: number) => `灯油 ${p}%` },
  jug: { en: 'Oil jug', zh: '油壶' },
  letter: { en: 'Letter', zh: '信' },
  legendYou: { en: 'Irene', zh: '伊琳娜' },
  legendLit: { en: 'Lit lamp', zh: '已点亮的灯' },
  legendDark: { en: 'Lamp to light — on the parapet', zh: '待点的灯（在外侧垛墙上）' },
  legendJar: { en: 'Oil jar — refill the jug here', zh: '油缸（在这里灌油）' },
  legendTower: { en: 'Tower — walk through', zh: '塔楼（可穿过）' },
  legendBreach: { en: 'Breach in the outer wall', zh: '外墙缺口' },
  legendGun: { en: 'The bombard fires from here', zh: '巨炮从这个方向开火' },
  end: {
    en: (lit: number, hits: number, secs: number) => `All ${lit} lamps lit in ${secs} s. ${hits ? `The bombard caught you ${hits} time${hits > 1 ? 's' : ''}.` : 'The bombard never caught you.'}<br><br>This is a look-and-feel demo of chapter IV. Next in the full chapter: repairing the breach with earth barrels, the harbour, the last vigil in Hagia Sophia, the assault, and the little gate.`,
    zh: (lit: number, hits: number, secs: number) => `${lit} 盏灯全部点亮，用时 ${secs} 秒。${hits ? `被巨炮震倒 ${hits} 次。` : '巨炮一次也没打中你。'}<br><br>这是第四章的画风和手感样片。完整章节接下来是：用土桶补墙、金角湾、圣索菲亚最后的弥撒、总攻，以及那道没关的小门。`,
  },
} as const
export function t(key: keyof typeof UI): string {
  const v = (UI as any)[key][lang]; return typeof v === 'string' ? v : ''
}
export function tf<K extends 'goal' | 'oilPct' | 'end'>(key: K, ...a: any[]): string { return (UI[key][lang] as any)(...a) }

// spoken lines: Greek original + translation
export const LINES = {
  omen: { gr: 'Λένε πως όταν φθίνει το φεγγάρι, η Πόλη θα πέσει.', en: 'They say that when the moon wanes, the City will fall.', zh: '人们说，月亮缺了，这座城就要倒了。' },
  task: { gr: 'Έξι λυχνάρια ως τον πύργο. Να μη σβήσει κανένα.', en: 'Six lamps to the tower. Not one may go out.', zh: '一路到塔楼，六盏灯，一盏都不能灭。' },
  lit1: { gr: 'Το πρώτο άναψε.', en: 'The first one is lit.', zh: '第一盏亮了。' },
  warn: { gr: 'Η Βασιλική! Πέστε κάτω!', en: 'The Basilica! Get down!', zh: '巨炮！快趴下！' },
  safe: { gr: 'Η πέτρα κράτησε.', en: 'The stone held.', zh: '城墙挡住了。' },
  hit: { gr: 'Σήκω, κορίτσι! Το λυχνάρι σου!', en: 'Up, girl! Mind your lamp!', zh: '快起来，孩子！护好你的灯！' },
  breach: { gr: 'Γρήγορα, χώμα και βαρέλια στο ρήγμα!', en: 'Quick — earth and barrels to the breach!', zh: '快，往缺口里填土桶！' },
  low: { gr: 'Το λάδι τελειώνει…', en: 'The oil is running low…', zh: '灯油快用完了……' },
  jar: { gr: 'Το κανάτι γέμισε.', en: 'The jug is full again.', zh: '油壶灌满了。' },
  sold1: { gr: 'Κράτα το φως ψηλά, μικρή. Από κάτω μετράνε τα σκοτάδια μας.', en: 'Hold the light high, little one. Down there they count our dark spots.', zh: '把灯举高点，小丫头。城下的人在数我们哪里黑着。' },
  sold2: { gr: 'Ο Ιουστινιάνης λέει πως το ρήγμα θα κρατήσει ως το πρωί.', en: 'Giustiniani says the breach will hold till morning.', zh: '朱斯蒂尼亚尼说，缺口能撑到天亮。' },
  sold3: { gr: 'Άκου τα τύμπανα. Δεν σταμάτησαν όλη νύχτα.', en: 'Listen to the drums. They have not stopped all night.', zh: '听那鼓声，整夜都没停过。' },
  end: { gr: 'Όσο καίνε τα λυχνάρια, η φρουρά δεν κοιμάται.', en: 'As long as the lamps burn, the watch does not sleep.', zh: '只要灯还亮着，守夜的人就不会睡。' },
} as const
export type LineId = keyof typeof LINES
