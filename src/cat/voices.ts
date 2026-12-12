import intro from './fr/intro.mp3?url'
import stick from './fr/stick.mp3?url'
import poster from './fr/poster.mp3?url'
import paper from './fr/paper.mp3?url'
import ribbon from './fr/ribbon.mp3?url'
import wax from './fr/wax.mp3?url'
import singing from './fr/singing.mp3?url'
import few from './fr/few.mp3?url'
import all from './fr/all.mp3?url'
import out from './fr/out.mp3?url'
import luc from './fr/luc.mp3?url'
import lucAfter from './fr/lucAfter.mp3?url'
import emile from './fr/emile.mp3?url'
import emileAfter from './fr/emileAfter.mp3?url'
import adele from './fr/adele.mp3?url'
import adeleAfter from './fr/adeleAfter.mp3?url'
import jeanne from './fr/jeanne.mp3?url'
import jeanneAfter from './fr/jeanneAfter.mp3?url'
import baptiste from './fr/baptiste.mp3?url'
import baptisteAfter from './fr/baptisteAfter.mp3?url'

// Each recording and its captions travel together in both the website and file edition.
export type Voice = { url: string; seconds: number; fr: string; translation: [string, string] }
export const voices = {
  intro: {
    url: intro,
    seconds: 9.11,
    fr: 'Strasbourg, avril mille sept cent quatre-vingt-douze. Rouget cherche un air. Sur les toits, Minette tend l’oreille.',
    translation: [
      'Strasbourg, April 1792. Rouget searches for a tune. On the rooftops, Minette pricks up her ears.',
      '1792 年 4 月，斯特拉斯堡。鲁热苦寻旋律，屋顶上的米奈特竖起了耳朵。',
    ],
  },
  stick: {
    url: stick,
    seconds: 3.47,
    fr: 'Le petit tambour attend sa baguette sur la rive gauche.',
    translation: ['The little drummer is waiting for his stick on the left bank.', '左岸的小鼓手正等着他的鼓槌。'],
  },
  poster: {
    url: poster,
    seconds: 4.31,
    fr: 'Une trace de patte sur l’affiche ! Vite, à l’imprimerie !',
    translation: ['A paw print on the poster! Quick, to the print shop!', '告示上有个爪印！快去印刷铺！'],
  },
  paper: {
    url: paper,
    seconds: 3.41,
    fr: 'Rapporte cette feuille à la pianiste, de l’autre côté du pont.',
    translation: ['Take this sheet back across the bridge to the pianist.', '过桥把这张谱纸还给对岸的琴师。'],
  },
  ribbon: {
    url: ribbon,
    seconds: 3.58,
    fr: 'Cette cocarde est pour un fils qui part à l’aube.',
    translation: ['This cockade is for a son who leaves at dawn.', '这朵花结是给天亮就要出发的儿子的。'],
  },
  wax: {
    url: wax,
    seconds: 4.23,
    fr: 'Encore vingt secondes de lumière. Le sonneur t’attend.',
    translation: ['Twenty more seconds of light. The bell keeper is waiting.', '烛光还能多亮二十秒。守钟人在等你。'],
  },
  singing: {
    url: singing,
    seconds: 5.45,
    fr: 'Écoute… Les premières notes du Chant de guerre pour l’armée du Rhin.',
    translation: [
      'Listen… The first notes of the War Song for the Army of the Rhine.',
      '听……《莱茵军战歌》的开头响起来了。',
    ],
  },
  few: {
    url: few,
    seconds: 2.43,
    fr: 'Même les chatons connaissent la mélodie.',
    translation: ['Even the kittens know the tune.', '连小猫们都会哼这段旋律了。'],
  },
  all: {
    url: all,
    seconds: 4.51,
    fr: 'Les trois chatons sont rentrés. Écoute, ils chantent aussi !',
    translation: ['All three kittens are home. Listen, they’re singing too!', '三只幼猫都回家了。听，它们也在唱！'],
  },
  out: {
    url: out,
    seconds: 2.16,
    fr: 'La dernière flamme s’est éteinte.',
    translation: ['The last flame has gone out.', '最后一点烛火熄灭了。'],
  },
  luc: {
    url: luc,
    seconds: 5.67,
    fr: 'Demain, on part pour le Rhin. J’ai les mains qui tremblent… Tu bats la mesure avec moi ?',
    translation: [
      'We leave for the Rhine tomorrow. My hands are shaking… Will you keep time with me?',
      '明天我们就要去莱茵河了。我的手在抖……陪我打拍子好吗？',
    ],
  },
  lucAfter: {
    url: lucAfter,
    seconds: 3.31,
    fr: 'Le Rhin ! N’oublie pas de le dire à l’apprenti !',
    translation: ['The Rhine! Remember to tell the apprentice!', '莱茵河！别忘了告诉印刷学徒！'],
  },
  emile: {
    url: emile,
    seconds: 4.36,
    fr: 'Ta petite patte a effacé le nom du fleuve ! Aide-moi à remettre les lettres en place.',
    translation: [
      'Your little paw smudged the river’s name! Help me put the letters back in order.',
      '你的小爪子蹭掉了河名！帮我把铅字排回去吧。',
    ],
  },
  emileAfter: {
    url: emileAfter,
    seconds: 3.33,
    fr: 'L’armée du Rhin ! La pianiste t’attend là-haut.',
    translation: ['The Army of the Rhine! The pianist is waiting up there.', '莱茵军！琴师在上面等你呢。'],
  },
  adele: {
    url: adele,
    seconds: 5.33,
    fr: 'Mon chien ne rend la feuille qu’à un chat ! À toi les touches, à moi la plume.',
    translation: [
      'My dog only gives the sheet back to a cat! You take the keys, I’ll take the quill.',
      '我的狗只肯把纸还给猫！你来弹，我来记。',
    ],
  },
  adeleAfter: {
    url: adeleAfter,
    seconds: 5.28,
    fr: 'Tu entends la mélodie monter ? Regarde, là-bas, la cocarde sur le mât !',
    translation: ['Hear the tune climb? Look, a cockade on the mast!', '听见旋律往上走了吗？看，那边桅杆上有朵花结！'],
  },
  jeanne: {
    url: jeanne,
    seconds: 6.9,
    fr: 'Son père portait ces couleurs. Dois-je les épingler sur son cœur ou les hisser au mât ?',
    translation: [
      'His father wore these colours. Shall I pin them over his heart or fly them from the mast?',
      '他父亲也戴过这朵花。别在儿子胸前，还是升到桅杆上？',
    ],
  },
  jeanneAfter: {
    url: jeanneAfter,
    seconds: 3.49,
    fr: 'Nous chanterons tant que nous verrons sa barque.',
    translation: ['We’ll sing as long as we can see his boat.', '只要还能看见他的船，我们就一直唱。'],
  },
  baptiste: {
    url: baptiste,
    seconds: 7.93,
    fr: 'De l’autre côté de l’eau, les chanteurs attendent. Écoute les cloches, puis réponds-leur.',
    translation: [
      'The singers across the river are waiting. Listen to the bells, then answer them.',
      '对岸的歌手们在等着。先听钟声，再敲回去。',
    ],
  },
  baptisteAfter: {
    url: baptisteAfter,
    seconds: 5.01,
    fr: 'Quatre chœurs, un seul chant ! Commence par la rive droite.',
    translation: ['Four choirs, one song! Begin on the right bank.', '四组合唱，同一首歌！从右岸开始吧。'],
  },
} satisfies Record<string, Voice>
