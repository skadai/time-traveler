import { language, t } from '../core/language'

// French lines are always shown; the second line follows the chosen language.
export type Line = 'intro' | 'meow' | 'drumLost' | 'drumThanks' | 'rouget'
const lines: Record<Line, { fr: string, en: string, zh: string }> = {
  intro: {
    fr: 'Strasbourg, nuit du 25 avril 1792. Il y a cinq jours, la France a déclaré la guerre. Ce soir, quelqu’un a besoin d’une chanson.',
    en: 'Strasbourg, the night of 25 April 1792. Five days ago France declared war. Tonight, someone needs a song.',
    zh: '1792 年 4 月 25 日夜，斯特拉斯堡。五天前，法国宣战了。今晚，有人需要一首歌。',
  },
  meow: { fr: 'Miaou.', en: '(The cat slips out of the attic window.)', zh: '（小猫从阁楼窗口溜了出去。）' },
  drumLost: {
    fr: 'J’ai perdu une baguette sur les toits d’en face… Tant pis, je joue avec une seule.',
    en: 'I lost a drumstick on the roofs across the canal… Never mind, I’ll play with one.',
    zh: '我的一根鼓槌掉到运河对面的屋顶上了……算了，就用一根敲吧。',
  },
  drumThanks: {
    fr: 'Ma baguette ! Merci, minou. Écoute — demain, on part pour le Rhin !',
    en: 'My drumstick! Thank you, kitty. Listen — tomorrow we march for the Rhine!',
    zh: '我的鼓槌！谢谢你，小猫。听着——明天，我们就向莱茵河出发！',
  },
  rouget: {
    fr: '… Allons enfants de la Patrie … oui, c’est ça !',
    en: '… Arise, children of the Fatherland … yes, that’s it!',
    zh: '……前进，祖国的孩子们……对，就是这样！',
  },
}
export const french = (k: Line) => lines[k].fr
export const spoken = (k: Line) => lines[k][language]

export type Rhythm = null | 'single' | 'full'
export const words = {
  title: () => t('The Cat on the Roofs', '屋顶上的猫'),
  subtitle: () => t('Strasbourg, night of 25 April 1792 · Part 1: Petite France', '1792 年 4 月 25 日夜 · 斯特拉斯堡 · 第一段：小法兰西区'),
  goal: () => t('Captain Rouget cannot find his song. Before his candle burns out, run across the roofs of Petite France, find the young drummer and bring his beat back to the lit attic window at the end of the canal.',
    '鲁热上尉写不出那首歌。趁蜡烛还没烧完，跑过小法兰西区的屋顶，找到明天出征的小鼓手，把他的鼓点带回运河尽头那扇亮着的阁楼窗。'),
  keys: () => t('W run · A/D turn · Shift sprint · Space: tap for a small jump, hold and release for a big jump, hold against a wall to climb · V cat-eye view · Esc pause',
    'W 跑 · A/D 转向 · Shift 冲刺 · 空格：轻按小跳，按住蓄力松开大跳，贴墙按住攀爬 · V 猫眼视角 · Esc 暂停'),
  touchKeys: () => t('Left dial steers; push up to sprint, pull down to stop. Tap Jump for a small hop, hold and release for a big leap. Hold Jump against a wall to climb.',
    '左手摇杆转向，上推冲刺，下拉停下。轻点跳跃键小跳，按住蓄力松开大跳；贴墙按住跳跃键攀爬。'),
  start: () => t('Start', '开始'),
  resume: () => t('Resume', '继续'),
  restart: () => t('Restart', '重新开始'),
  chapters: () => t('Chapters', '章节'),
  paused: () => t('Paused', '已暂停'),
  candle: () => t('Candle', '蜡烛'),
  stamina: () => t('Breath', '体力'),
  onBeat: () => t('On beat', '踩拍'),
  rhythm: (r: Rhythm) => r === 'full' ? t('Full drumbeat', '完整鼓点') : r === 'single' ? t('One-stick beat', '单槌鼓点') : t('Drum ?', '鼓点 ?'),
  later: () => t('Later parts of the night', '后面几段夜路'),
  gotStick: () => t('Got the drumstick. Take it to the drummer.', '叼到鼓槌了，送去给小鼓手。'),
  fell: () => t('Fell! The candle burns on…', '摔下去了！蜡烛还在烧……'),
  perfect: () => t('On the beat! Speed up', '踩准拍子！加速'),
  offBeat: () => t('Off the beat', '没踩上拍'),
  bigJump: () => t('Big jump', '大跳'),
  tired: () => t('Out of breath: a short leap only', '体力不足，只能跳一小段'),
  winTitle: () => t('The first notes are on the page', '第一串音符落在了纸上'),
  loseTitle: () => t('The candle went out', '蜡烛灭了'),
  winText: () => t('The cat curls up on the windowsill. Rouget has a rhythm now, but the night is not over: four more sounds are still out in the city.',
    '小猫蜷在窗台上。鲁热有了节奏，可这一夜还没完：城里还有四种声音等着它去叼回来。'),
  loseText: () => t('Dawn found the page still blank. Try a faster route over the roofs.', '天亮了，纸上还是空白。试试屋顶上更快的路线。'),
  nextPart: () => t('Coming next: the poster street, the mayor’s house, the quay and the cathedral.', '后续路段：告示街、市长家、码头、大教堂。'),
  falls: () => t('Falls', '摔落'),
  replay: () => t('Hear the opening again', '再听一遍开头'),
  view: () => t('Cat eye', '猫眼'),
  notes: () => [
    { title: t('Minette', '小猫米内特'), body: words.touchKeys() },
    { title: t('The drummer', '小鼓手'), body: t('He marches for the Rhine tomorrow. One of his sticks fell on the roofs across the canal. Bring it back for the full beat.', '他明天就要向莱茵河出征。他的一根鼓槌掉到了运河对面的屋顶上，捡回来就能敲出完整的鼓点。'), icon: 'hand' },
    { title: t('The chimney stacks', '烟囱石阶'), body: t('Small hops land one beat apart. Land as the stacks flash to gain speed and breath.', '小跳正好一拍落一次。在石阶闪光时落脚，可以加速、回体力。'), icon: 'watch' },
  ],
}
