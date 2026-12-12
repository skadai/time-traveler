import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import { booksButton } from './books'
import { t } from '../core/language'
import { TOTAL_MOMENTS, road, score, type Run } from './ride'
import { letter, source, titles } from './text'

export type SealStatus = 'intact' | 'lost'
export type GateMethod = 'seal' | 'bribe' | 'witness' | 'forced' | 'none'
export type ArrivalTiming = 'perfect' | 'early' | 'late'
export type ClimaxBranch = 'pardon' | 'pistol' | 'empty' | 'early'

/** Exact contract exported by ride.ts `arrivalState(s: Run)`. */
export interface ArrivalStateInput {
  seal: SealStatus
  hasPistol: boolean
  timing: ArrivalTiming
  gateMethod: GateMethod
}

export interface SquareArrival {
  seal: SealStatus
  hasPistol: boolean
  timing: ArrivalTiming
  gateMethod: GateMethod
  good: number
  errors: number
  boy: boolean
  basket: boolean
  crowd: boolean
  shortcut: boolean
  cards: number[]
}

export interface ClimaxOption {
  id: string
  label: string
  sub?: string
  danger?: boolean
}

export interface ClimaxBeat {
  shot: 'approach' | 'silence' | 'dostoevsky' | 'standoff' | 'gunshot' | 'fugitive' | 'tragedy' | 'crane'
  speaker?: string
  text: string
  /** Optional silence delay before text fades in (seconds). */
  silence?: number
  /** Trigger sound / 3D action when entering this beat. */
  cue?: 'stopDrums' | 'exhale' | 'tenseDrums' | 'gunshot' | 'volley' | 'voiceN02' | 'voiceN03'
  /** Capture the single hero portrait frame once the camera settles on this beat. */
  captureHero?: boolean
  options?: ClimaxOption[]
}

export interface SquareRigRef {
  dostoevsky: { position: Vector3 }
  drummer: { position: Vector3 }
  officer: { position: Vector3 }
  domePos: Vector3
  scaffoldPos: Vector3
  setClimaxVisual: (patch: Partial<{
    active: boolean
    breathOn: boolean
    draped: boolean
    shotAge: number
    scattered: boolean
    stepOut: number
    freezeDrums: boolean
    emptyScaffold: boolean
  }>) => void
}

/**
 * Clean handoff adapter from Ride state or `@chris`'s `arrivalState(s: Run)`
 * without modifying `ride.ts`.
 */
export function deriveArrival(s: Run, explicit?: ArrivalStateInput): SquareArrival {
  const ext = s as Run & {
    sealState?: 'intact' | 'loose' | 'lost'
    pistol?: boolean
    hasPistol?: boolean
    gateMethod?: GateMethod
  }
  const seal: SealStatus = explicit?.seal ?? (ext.sealState === 'lost' ? 'lost' : 'intact')
  const hasPistol = explicit?.hasPistol ?? Boolean(ext.pistol ?? ext.hasPistol ?? false)
  const timing: ArrivalTiming = explicit?.timing ?? (s.mode === 'late' ? 'late' : s.early > 15 ? 'early' : 'perfect')
  const gateMethod: GateMethod = explicit?.gateMethod ?? ext.gateMethod ?? (seal === 'intact' ? 'seal' : 'forced')
  return {
    seal,
    hasPistol,
    timing,
    gateMethod,
    good: s.good,
    errors: s.errors,
    boy: s.boy,
    basket: s.basket,
    crowd: s.crowd,
    shortcut: s.shortcut,
    cards: s.cards.slice(),
  }
}

export function resolveBranch(a: SquareArrival): ClimaxBranch {
  if (a.timing === 'late') return 'empty'
  if (a.seal === 'lost') return a.hasPistol ? 'pistol' : 'empty'
  if (a.timing === 'early') return 'early'
  return 'pardon'
}

export function previewArrivalFor(branch: ClimaxBranch, base: Run): SquareArrival {
  const a = deriveArrival(base)
  if (branch === 'pardon') return { ...a, seal: 'intact', hasPistol: false, timing: 'perfect', gateMethod: 'seal' }
  if (branch === 'pistol') return { ...a, seal: 'lost', hasPistol: true, timing: 'perfect', gateMethod: 'bribe' }
  if (branch === 'empty') return { ...a, seal: 'lost', hasPistol: false, timing: 'perfect', gateMethod: 'forced' }
  return { ...a, seal: 'intact', hasPistol: false, timing: 'early', gateMethod: 'seal' }
}

function buildBeats(branch: ClimaxBranch, choiceTag: string, arrival?: SquareArrival): ClimaxBeat[] {
  if (branch === 'pardon') {
    const gestureLine =
      choiceTag === 'coat'
        ? t(
            'Your coat still holds the warmth of the ride… Thank you. Life is a gift—every minute can be a century.',
            '你的大衣还带着策马而来的暖意……谢谢你。生命是一份礼物——每一分钟，都可以是一个世纪。',
          )
        : t(
            'Look—the sun on the golden dome is touching the snow. Life is a gift—every minute can be a century.',
            '你看，教堂金顶上的阳光正落在雪上。生命是一份礼物——每一分钟，都可以是一个世纪。',
          )
    return [
      {
        shot: 'silence',
        text: t('The drums have stopped.', '鼓声停了。'),
        silence: 1.6,
        cue: 'stopDrums',
      },
      {
        shot: 'dostoevsky',
        speaker: t('Fyodor Dostoevsky · Second Row', '费奥多尔·陀思妥耶夫斯基 · 第二队'),
        text: t(
          'A minute ago I believed I had five minutes left to live—two for farewells, two to remember, and one last minute to look upon this winter morning.',
          '一分钟前，我以为自己只剩下五分钟可活——两分钟用来告别，两分钟用来回望，最后一分钟留给眼前这片冬晨。',
        ),
        cue: 'exhale',
        captureHero: true,
      },
      {
        shot: 'dostoevsky',
        speaker: t('Semyonovsky Square · 1849', '谢苗诺夫校场 · 1849'),
        text: t(
          'His white shirt trembles in the frost. White breath rises slowly into the dawn light.',
          '他穿着单薄的白衬衫站在寒风里，一口白雾缓缓升入晨光。他第一次确信自己活下来了。',
        ),
        options: [
          {
            id: 'coat',
            label: t('Drape your courier coat over his shoulders', '解下信使大衣，披在他肩上'),
          },
          {
            id: 'sun',
            label: t('Whisper: “The sun is rising over St. Petersburg.”', '轻声说：“圣彼得堡的太阳刚升起来。”'),
          },
        ],
      },
      {
        shot: 'dostoevsky',
        speaker: t('Fyodor Dostoevsky', '费奥多尔·陀思妥耶夫斯基'),
        text: gestureLine,
        cue: 'voiceN03',
        captureHero: true,
      },
    ]
  }

  if (branch === 'pistol') {
    if (choiceTag === 'lower') {
      return buildBeats('empty', 'lowered', arrival)
    }
    const afterShot: ClimaxBeat[] = [
      {
        shot: 'gunshot',
        text: t(
          'A single shot cracks across the frozen square. Powder smoke sweeps the timber scaffold; the firing squad breaks apart in confusion.',
          '一声枪响撕裂了冰冷的校场。硝烟漫过木台，行刑队在惊呼中向两侧散开。',
        ),
        cue: 'gunshot',
      },
      {
        shot: 'fugitive',
        speaker: t('Fyodor Dostoevsky', '费奥多尔·陀思妥耶夫斯基'),
        text: t(
          'Are you mad…? That was the Tsar’s own guard. You brought no pardon—you bought my life with powder and lead.',
          '你疯了……那是沙皇的亲卫队。你没有带赦免令，却用一颗子弹买回了我的命。',
        ),
        captureHero: true,
        options: [
          {
            id: 'ride-away',
            label: t('Pull him onto your saddle and vanish into the Neva fog', '伸手拉他上马，冲入涅瓦河冬雾'),
          },
          {
            id: 'cover',
            label: t('Press your coat and silver into his hands; draw the pursuit away', '把大衣和银币塞给他，独自引开追兵'),
          },
        ],
      },
      {
        shot: 'fugitive',
        speaker: t('Fyodor Dostoevsky', '费奥多尔·陀思妥耶夫斯基'),
        text:
          choiceTag === 'cover'
            ? t(
                'I will not forget your face. If I live to write another word, it belongs to this morning.',
                '我不会忘记你的脸。如果我还能活着写下一个字，那都是今天早晨买回来的。',
              )
            : t(
                'Then ride. From this morning on, St. Petersburg loses a condemned man—and gains two fugitives who can never come home.',
                '那就走吧。从今天起，圣彼得堡少了一个死囚，多了一对永远不能回家的亡命徒。',
              ),
        captureHero: true,
      },
    ]

    return [
      {
        shot: 'standoff',
        text: t(
          'Your hand hits an empty breast pocket—the wax-sealed pardon is gone. The drums hammer faster. Rifles rise along the line. Only the pistol at your belt remains.',
          '你的手按在空荡的胸口——火漆赦免令不见了。校场上鼓声越来越急，行刑队已抬起枪口。只有腰间那支手枪还沉甸甸的。',
        ),
        cue: 'tenseDrums',
        options: [
          {
            id: 'fire',
            label: t('Draw the pistol and break the firing line', '拔枪冲向行刑队 · 强行救人'),
            danger: true,
          },
          {
            id: 'lower',
            label: t('Keep the pistol holstered · Rush in and shout', '按住手枪不开火 · 空手冲上前大喊'),
          },
        ],
      },
      ...afterShot,
    ]
  }

  if (branch === 'early') {
    return [
      {
        shot: 'approach',
        text: t(
          'You burst into the square before the final drum roll. The general frowns sharply, cuts the ceremony short, and waves the prisoners back in cold haste.',
          '你在最后一阵鼓声前提前冲进校场。将军脸色一沉，草草截断了仪式，冷漠地挥手命人把犯人带下木台。',
        ),
        cue: 'stopDrums',
      },
      {
        shot: 'dostoevsky',
        speaker: t('Fyodor Dostoevsky · Second Row', '费奥多尔·陀思妥耶夫斯基 · 第二队'),
        text: t(
          'They did not even leave me a quiet minute to look at the golden dome… Yet I can still breathe. I can still write to my brother. That is enough.',
          '他们连让我最后安静看一眼金顶阳光的时间都省去了……可我还能呼吸，还能给哥哥写信，这就够了。',
        ),
        cue: 'exhale',
        captureHero: true,
      },
    ]
  }

  // 'empty' (No seal & no pistol, lowered pistol, or arrived too late)
  const isLateWithSeal = arrival?.timing === 'late' && arrival?.seal === 'intact'
  const isLate = arrival?.timing === 'late'
  const intro =
    choiceTag === 'lowered'
      ? t(
          'You leave the pistol in your belt and shout across the snow. Without the Tsar’s wax seal, the guards cross bayonets and force your horse back.',
          '你松开枪柄，赤手空拳在雪地里嘶声呼喊。没有沙皇火漆，卫兵交叉刺刀将战马逼退。',
        )
      : isLateWithSeal
        ? t(
            'You reach the edge of the square still clutching the unbroken wax seal—seconds too late. The final drum roll has already fallen.',
            '你紧攥着完好无损的火漆密令赶到校场边缘，却晚了一步——最后一阵鼓声已经落下。',
          )
        : isLate
          ? t(
              'You reach Semyonovsky Square after the final drum roll has died away. Neither your breath nor the order arrived in time.',
              '当你赶到谢苗诺夫校场时，最后一声鼓点已经消散在寒风里，一切为时已晚。',
            )
          : t(
              'You rein in at the edge of the square—empty-handed, without seal or weapon. The guards close ranks before your shout can reach the scaffold.',
              '你在校场边缘勒住战马——胸口空空如也，既无火漆印信，也无破局筹码。你的呼喊尚未抵达木台，卫兵便已封死前路。',
            )
  return [
    {
      shot: 'tragedy',
      text: intro,
      cue: 'volley',
    },
    {
      shot: 'tragedy',
      text: t(
        'The last drumbeat falls. A volley echoes across the frozen Neva, and the winter snow quietly covers the empty timber.',
        '最后一拍鼓声落下。齐射的回音掠过冰封的涅瓦河，冬雪很快覆盖了空荡的木台。',
      ),
      captureHero: true,
    },
    {
      shot: 'crane',
      text: t(
        'No miracle came that morning. Only silence over Semyonovsky Square, on 22 December 1849.',
        '那天早晨没有奇迹。只有一场无声的雪，落在了 1849 年 12 月 22 日的谢苗诺夫校场。',
      ),
      captureHero: true,
    },
  ]
}

export class ClimaxController {
  active = false
  branch: ClimaxBranch = 'pardon'
  arrival!: SquareArrival
  beats: ClimaxBeat[] = []
  index = 0
  beatTime = 0
  choiceTag = ''
  heroImage = ''
  private capturedBeat = -1
  private camPos = new Vector3()
  private camLook = new Vector3()
  private initializedCam = false
  private shotAge = -1

  start(arrival: SquareArrival, overrideBranch?: ClimaxBranch) {
    this.arrival = arrival
    this.branch = overrideBranch ?? resolveBranch(arrival)
    this.choiceTag = ''
    this.beats = buildBeats(this.branch, '', this.arrival)
    this.index = 0
    this.beatTime = 0
    this.heroImage = ''
    this.capturedBeat = -1
    this.initializedCam = false
    this.shotAge = -1
    this.active = true
  }

  refreshLanguage() {
    if (!this.arrival) return
    this.beats = buildBeats(this.branch, this.choiceTag, this.arrival)
  }

  ensureHero(captureFn: () => string, force = false) {
    const b = this.current()
    if (force) {
      if (!this.heroImage) {
        const img = captureFn()
        if (img) this.heroImage = img
      }
      return
    }
    if (b?.captureHero && this.capturedBeat !== this.index) {
      this.capturedBeat = this.index
      const img = captureFn()
      if (img) this.heroImage = img
    }
  }

  stop() {
    this.active = false
  }

  current(): ClimaxBeat | undefined {
    return this.beats[this.index]
  }

  canAdvance(): boolean {
    const b = this.current()
    if (!b) return false
    if (b.options && b.options.length > 0) return false
    return this.beatTime >= (b.silence ?? 0) + 0.55
  }

  choose(optionId: string): 'continue' | 'done' {
    const b = this.current()
    if (!b?.options) return 'continue'
    this.choiceTag = optionId
    if (this.branch === 'pistol' && optionId === 'lower') {
      this.branch = 'empty'
      this.beats = buildBeats('empty', 'lowered', this.arrival)
      this.index = 0
      this.beatTime = 0
      this.shotAge = -1
      return 'continue'
    }
    const nextIdx = this.index + 1
    this.beats = buildBeats(this.branch, optionId, this.arrival)
    if (nextIdx >= this.beats.length) return 'done'
    this.index = nextIdx
    this.beatTime = 0
    return 'continue'
  }

  advance(): 'continue' | 'done' {
    if (!this.canAdvance()) return 'continue'
    if (this.index + 1 >= this.beats.length) return 'done'
    this.index++
    this.beatTime = 0
    return 'continue'
  }

  update(
    dt: number,
    camera: PerspectiveCamera,
    rig: SquareRigRef,
    captureFn: () => string,
  ) {
    if (!this.active) {
      rig.setClimaxVisual({ active: false, shotAge: -1 })
      return
    }
    this.beatTime += dt
    const b = this.current()
    if (!b) return
    if (b.shot === 'gunshot') {
      this.shotAge = this.shotAge < 0 ? 0 : this.shotAge + dt
    } else if (this.shotAge >= 0) {
      this.shotAge += dt
    }

    const isPardonGlow = this.branch === 'pardon' || this.branch === 'early'
    const scattered = this.branch === 'pistol' && (b.shot === 'gunshot' || b.shot === 'fugitive')
    const stepOut =
      this.branch === 'pistol' && b.shot === 'fugitive'
        ? Math.min(1, this.beatTime * 0.65)
        : this.branch === 'pardon' && this.index >= 2
          ? 0.35
          : 0

    rig.setClimaxVisual({
      active: true,
      breathOn: isPardonGlow || b.shot === 'fugitive',
      draped: this.choiceTag === 'coat' || this.choiceTag === 'cover',
      shotAge: this.shotAge,
      scattered,
      stepOut,
      freezeDrums: b.shot === 'silence' || b.shot === 'dostoevsky' || b.shot === 'approach' || scattered || b.shot === 'tragedy',
      emptyScaffold: this.branch === 'empty' && this.index >= 1,
    })

    // Compute target camera position & look-at for each cinematic shot
    const portrait = camera.aspect < 0.89
    const dp = rig.dostoevsky.position
    const targetPos = new Vector3()
    const targetLook = new Vector3()
    let targetFov = portrait ? 54 : 42

    if (b.shot === 'approach' || b.shot === 'standoff') {
      targetPos.set(road(1198) + 1.4, 2.35, -1198.2)
      targetLook.set(road(1214) - 0.5, 1.9, -1214)
      targetFov = portrait ? 60 : 48
    } else if (b.shot === 'silence') {
      const p = Math.min(1, this.beatTime / 4.2)
      targetPos.set(
        MathUtils.lerp(road(1201) + 2.2, dp.x + 2.4, p),
        MathUtils.lerp(2.45, 1.72, p),
        MathUtils.lerp(-1201, dp.z + 4.3, p),
      )
      targetLook.set(
        MathUtils.lerp(road(1212) - 1.2, dp.x + 0.35, p),
        MathUtils.lerp(1.9, 1.56, p),
        MathUtils.lerp(-1212, dp.z, p),
      )
      targetFov = portrait ? 52 : 40
    } else if (b.shot === 'dostoevsky') {
      // Intimate golden-hour close-up: Dostoevsky in foreground left-center, golden cathedral dome behind right!
      const sway = Math.sin(this.beatTime * 0.42) * 0.14
      targetPos.set(dp.x - 1.55 + sway, 1.56, dp.z + (portrait ? 3.55 : 2.95))
      targetLook.set(dp.x + 0.55, 1.62, dp.z - 2.2)
      targetFov = portrait ? 48 : 37
    } else if (b.shot === 'gunshot') {
      const shake = Math.max(0, 1 - this.beatTime * 1.9) * 0.32
      targetPos.set(
        road(1201) + 0.8 + Math.sin(this.beatTime * 55) * shake,
        1.85 + Math.cos(this.beatTime * 48) * shake * 0.7,
        -1201.5,
      )
      targetLook.set(road(1211), 1.65, -1211)
      targetFov = portrait ? 56 : 45
    } else if (b.shot === 'fugitive') {
      const sway = Math.sin(this.beatTime * 0.6) * 0.12
      targetPos.set(dp.x - 1.35 + sway, 1.54, dp.z + (portrait ? 3.6 : 2.85))
      targetLook.set(dp.x + 0.45, 1.58, dp.z - 1.6)
      targetFov = portrait ? 49 : 39
    } else if (b.shot === 'tragedy') {
      const drift = Math.min(1, this.beatTime / 5)
      targetPos.set(road(1196) - 1.2, 2.2 + drift * 1.4, -1196.5 - drift * 2)
      targetLook.set(road(1216), 1.85 + drift * 0.8, -1216)
      targetFov = portrait ? 58 : 46
    } else {
      // 'crane'
      const drift = Math.min(1, this.beatTime / 6)
      targetPos.set(road(1195) - 3.5, 4.4 + drift * 2.8, -1196)
      targetLook.set(road(1224) + 3.5, 5.2, -1224)
      targetFov = portrait ? 56 : 45
    }

    if (!this.initializedCam) {
      this.camPos.copy(targetPos)
      this.camLook.copy(targetLook)
      this.initializedCam = true
    } else {
      const k = 1 - Math.exp(-dt * (b.shot === 'gunshot' ? 9 : 2.6))
      this.camPos.lerp(targetPos, k)
      this.camLook.lerp(targetLook, k)
    }

    camera.position.copy(this.camPos)
    camera.fov = MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-dt * 3.5))
    camera.updateProjectionMatrix()
    camera.lookAt(this.camLook)

    // Silently capture ONE hero portrait after the camera settles (before Continue unlocks at 0.55s)
    if (b.captureHero && this.capturedBeat !== this.index && this.beatTime > 0.45) {
      this.capturedBeat = this.index
      const img = captureFn()
      if (img) this.heroImage = img
    }
  }
}

export function renderCinemaOverlay(ctrl: ClimaxController): string {
  const b = ctrl.current()
  if (!b) return ''
  const showText = ctrl.beatTime >= (b.silence ?? 0)
  const ready = ctrl.canAdvance()
  const optsHtml =
    showText && b.options && b.options.length
      ? `<div class="cinema-choices">${b.options
          .map(
            (o, idx) =>
              `<button type="button" data-do="climax-opt:${o.id}" class="cinema-opt${o.danger ? ' danger' : ''}">` +
              `<span class="ckey">${idx + 1}</span><span>${o.label}</span></button>`,
          )
          .join('')}</div>`
      : ''

  const hintHtml =
    showText && !b.options && ready
      ? `<button type="button" data-do="climax-next" class="cinema-next">${
          ctrl.index + 1 >= ctrl.beats.length ? t('Turn the page ›', '翻开结局 ›') : t('Continue ›', '继续 ›')
        }</button>`
      : ''

  return `<div class="cinema-bars" aria-hidden="true"></div>
    <div class="cinema-stage ${showText ? 'on' : ''}">
      ${b.speaker ? `<div class="cinema-who">${b.speaker}</div>` : ''}
      <p class="cinema-line">${b.text}</p>
      ${optsHtml}
      ${hintHtml}
    </div>`
}

export function renderEpilogue(
  ctrl: ClimaxController,
  run: Run,
  album: Set<number>,
  canReplayVoice: boolean,
  gateSummary = '',
  practice = false,
  actualArrival?: SquareArrival | null,
  isPreview = false,
): string {
  const runTrailCards = [...new Set(run.cards.filter((id) => id >= 0 && id < TOTAL_MOMENTS))].sort((a, b) => a - b)
  const albumTrailCards = [...album].filter((id) => id >= 0 && id < TOTAL_MOMENTS).sort((a, b) => a - b)
  const recordArrival = actualArrival ?? ctrl.arrival
  const baseScore = score(run, runTrailCards.length)
  const isLate = ctrl.arrival?.timing === 'late'
  const isLateWithSeal = isLate && ctrl.arrival?.seal === 'intact'
  const recordLate = recordArrival?.timing === 'late'
  const timingScore = recordLate ? 0 : baseScore.timing
  const momentsScore = baseScore.moments
  const totalPoints = timingScore + baseScore.kindness + baseScore.care + momentsScore
  const branch = ctrl.branch
  const meta = {
    pardon: {
      stamp: t('1849 · XII · 22 · HISTORICAL LINE', '1849 · XII · 22 · 史实线'),
      title: t('Every Minute Can Be a Century', '每一分钟，都可以是一个世纪'),
      caption: t('Semyonovsky Square, dawn of 22 December 1849', '谢苗诺夫校场 · 1849 年 12 月 22 日冬晨'),
      salutation: t('Brother, my dear friend,', '哥哥，我亲爱的朋友：'),
      paragraphs: [
        t(
          'Today they brought us out to Semyonovsky Square. There the death sentence was read to all of us. They dressed us in white shirts, tied the first three to the posts, and I stood sixth—in the second row—believing I had no more than one minute left to live.',
          '今天，他们把我们押到谢苗诺夫校场，宣读了死刑判决。他们给我们换上白衬衫，把最先的三个人绑上木柱。我排第六，在第二队里，以为自己只剩下最后一分钟可活。',
        ),
        t(
          'Then the recall drum sounded. The three men were untied, and the Tsar’s reprieve was read aloud. Life is a gift, life is happiness—every minute might have been an age of happiness. Now, changing my life, I am being reborn in a new form.',
          '就在那一刻，收队的鼓声响起，改判的敕令当众宣读。生命是一份礼物，生命就是幸福——每一分钟，本可以是一个世纪的幸福。如今我脱胎换骨，获得重生。',
        ),
      ],
      signature: t('— Fyodor Dostoevsky, Peter and Paul Fortress, 22 December 1849', '—— 费奥多尔·陀思妥耶夫斯基，写于彼得保罗要塞，1849 年 12 月 22 日'),
      footnote: t(
        'History: Dostoevsky’s sentence was commuted to four years of hard labour in Siberia. He went on to write Crime and Punishment, The Idiot, and The Brothers Karamazov.',
        '史实：陀思妥耶夫斯基随后被改判四年西伯利亚苦役，归来后写下《罪与罚》《白痴》与《卡拉马佐夫兄弟》。',
      ),
    },
    pistol: {
      stamp: t('1849 · XII · 22 · GUNPOWDER & DAWN', '1849 · XII · 22 · 劫法场线'),
      title: t('Bought Back with Gunpowder', '火药与冬雾'),
      caption: t('Powder smoke over Semyonovsky Square, 22 December 1849', '谢苗诺夫校场硝烟中 · 1849 年 12 月 22 日'),
      salutation: t('Unsigned note slipped under a door on Vasilyevsky Island:', '塞在瓦西里岛一扇木门下的无名便条：'),
      paragraphs: [
        ctrl.choiceTag === 'cover'
          ? t(
              'You gave me your coat, your silver, and your head start, then rode straight back toward the gendarmes’ whistles. By nightfall I crossed the frozen gulf on a timber sledge, alive only because a courier without a seal refused to stand still.',
              '你把大衣、银币和生路都塞给了我，自己却调转马头迎向宪兵的哨声。入夜前，我搭着运木雪橇渡过了冰封的芬兰湾——我能活下来，只因为一名弄丢了火漆令的信使拒绝袖手旁观。',
            )
          : t(
              'The single shot you fired broke the line long enough for two horses to disappear into the Neva mist. There will be no Omsk prison, no House of the Dead—only forged papers, border snow, and a warrant signed in St. Petersburg.',
              '你打响的那一枪撕开了防线，让我们得以在涅瓦河的冬雾里消失。从此不会有鄂木斯克苦役，也不会有《死屋手记》——只有假护照、边境风雪，和一纸来自圣彼得堡的通缉令。',
            ),
        t(
          'Tell Mikhail I am breathing. Whatever pages I write in exile from this day forward begin with the crack of a percussion pistol in the frost.',
          '替我转告米哈伊尔，我还活着。从今往后，我在流亡中写下的每一页，都将从寒风里那一声枪响开始。',
        ),
      ],
      signature: t('— F. M. D., Somewhere west of Kronstadt', '—— 费·米·陀思妥耶夫斯基，写于喀琅施塔得以西某处'),
      footnote: t(
        'Alternate fate: Without the Tsar’s wax seal, your pistol turned an official reprieve into an armed breakout.',
        '命运分岔：遗失火漆密令后，你用手枪把一场宫廷特赦改写成了惊心动魄的冬晨劫法场。',
      ),
    },
    empty: {
      stamp: isLate
        ? t('1849 · XII · 22 · AFTER THE FINAL DRUM', '1849 · XII · 22 · 错失鼓点')
        : t('1849 · XII · 22 · UNDELIVERED', '1849 · XII · 22 · 失落线'),
      title: t('The Minute That Slipped Away', '雪落无声 · 错失的一分钟'),
      caption: t('Empty timber at Semyonovsky Square, 22 December 1849', '雪落空台 · 1849 年 12 月 22 日'),
      salutation: t('Unmailed draft found in an overcoat pocket:', '在一件旧大衣口袋里发现的未寄出草稿：'),
      paragraphs: [
        isLateWithSeal
          ? t(
              'The courier reached Semyonovsky Square with the Tsar’s wax seal still unbroken in his hand—seconds after the final drum roll fell. An unopened reprieve cannot call back a volley.',
              '信使赶到谢苗诺夫校场时，手里仍紧攥着完好无损的沙皇火漆密令——可最后一阵鼓声已经落下。一封迟到的赦免令，唤不回已经响起的枪声。',
            )
          : isLate
            ? t(
                'The final drum roll died away before the horse cleared the last avenue. By the time you reached the square, the silence had already settled over the snow.',
                '战马尚未冲出最后一条长街，校场上的最后鼓点已然停歇。等你赶到时，沉默早已落满雪地。',
              )
            : t(
                'The courier reached the perimeter with empty hands—no wax seal to halt the general, no weapon to break the line. At the final roll of the drum, the bayonets did not move aside.',
                '信使赶到校场外围时两手空空——既没有能让将军停手的沙皇火漆，也没有撕开防线的筹码。最后一阵鼓声落下，刺刀没有退开半步。',
              ),
        t(
          'Snow covered the square before noon. The letter to Mikhail was never finished; Crime and Punishment, The Idiot, and The Brothers Karamazov remained unwritten in the silent winter air.',
          '午时未到，大雪便盖平了校场。写给米哈伊尔的信永远停在了半途；《罪与罚》《白痴》与《卡拉马佐夫兄弟》，也随之消散在彼得堡的寒风里。',
        ),
      ],
      signature: t('— Semyonovsky Square Chronicle, Winter 1849', '—— 1849 年冬，谢苗诺夫校场记事'),
      footnote: isLate
        ? t(
            'Missed the final drum roll (time ran out before reaching the square). Keep your pace steady and arrive within the last 8 seconds.',
            '抵达超时：未能在最后一声鼓点前进入校场。合理分配体力并在倒计时最后 8 秒内冲入即可改写结局。',
          )
        : t(
            'Without the Imperial Seal or a pistol to force the square, history fell silent. Guard the seal—or prepare another way.',
            '没有火漆密令、也没有破局手段，那一分钟便再难挽回。护住封印，或在沿途寻找另一种筹码。',
          ),
    },
    early: {
      stamp: t('1849 · XII · 22 · HASTY REPRIEVE', '1849 · XII · 22 · 提前送达'),
      title: t('A Reprieve Cut Short', '仓促停下的鼓声'),
      caption: t('Semyonovsky Square, early reprieve, 22 December 1849', '仓促散场的谢苗诺夫校场 · 1849 年 12 月 22 日'),
      salutation: t('Brother, my dear friend,', '哥哥，我亲爱的朋友：'),
      paragraphs: [
        t(
          'A breathless rider broke through the gates before the final drum roll. The general stared coldly at the unbroken seal, snapped the ceremony shut in irritation, and ordered us back into the sledges without another word.',
          '一名气喘吁吁的信使在最后鼓点前闯入了校场。将军冷冷扫了一眼完好的火漆，恼怒地挥手截断仪式，命人立刻将我们押回雪橇。',
        ),
        t(
          'They spared us the blindfolds and the last agonizing countdown. Perhaps the Tsar will not forgive the courier’s haste—yet my heart is still beating, and I can still write your name.',
          '我们免去了蒙眼与那漫长的一分钟煎熬。或许沙皇不会原谅信使的急躁——但我的心脏仍在跳动，我还能亲手写下你的名字。',
        ),
      ],
      signature: t('— Fyodor Dostoevsky, 22 December 1849', '—— 费奥多尔·陀思妥耶夫斯基，1849 年 12 月 22 日'),
      footnote: t(
        'Arriving early spared the men sooner, though the general frowned upon the broken ritual.',
        '提前送达虽然保住了性命，却打乱了宫廷刻意的威慑仪式；按鼓点踩准最后 8 秒入场可触发完整史实终幕。',
      ),
    },
  }[branch]

  const heroHtml = ctrl.heroImage
    ? `<figure class="folio-art">
        <div class="folio-frame"><img src="${ctrl.heroImage}" alt="${meta.caption}"></div>
        <figcaption>
          <span>${meta.caption}</span>
          <button type="button" data-do="save-hero" class="ghost-link">${t('Save keepsake (.jpg)', '保存这幅画面')}</button>
        </figcaption>
      </figure>`
    : ''

  const momentsList = runTrailCards
    .map((i) => `<p class="rec-line"><b>${titles()[i]}</b>　${letter()[i]}</p>`)
    .join('')

  const statusTags = [
    isPreview ? t('Previewing another ending · Record below reflects your actual ride', '当前正在预览其他命运分支 · 以下仍为本局实际骑行记录') : '',
    recordArrival?.seal === 'intact' ? t('Seal: Intact', '密令：完好') : t('Seal: Lost', '密令：遗失'),
    recordArrival?.hasPistol ? t('Old pistol: Carried', '旧枪：携带') : '',
    recordLate ? t('Arrival: Overdue', '抵达：超时') : recordArrival?.timing === 'early' ? t('Arrival: Early', '抵达：提前') : t('Arrival: On cue', '抵达：准时'),
    practice ? t('Practice ride (not saved to album)', '片段试骑 · 不写入正式画册') : '',
  ]
    .filter(Boolean)
    .join(' · ')

  const previewBtns = (
    [
      ['pardon', t('True Pardon', '真令史实')],
      ['pistol', t('Pistol Breakout', '拔枪劫法场')],
      ['empty', t('Empty-Handed', '无令悲剧')],
      ['early', t('Early Arrival', '提前送达')],
    ] as const
  )
    .map(
      ([id, label]) =>
        `<button type="button" data-do="preview:${id}" class="branch-chip${id === branch ? ' active' : ''}">${label}</button>`,
    )
    .join('')

  return `<article class="folio">
    <div class="folio-top">
      <span class="folio-stamp">${meta.stamp}</span>
      ${
        branch === 'pardon' && canReplayVoice
          ? `<button type="button" data-do="replay" class="ghost-link">▶ ${t('Hear Russian voice', '聆听俄语原声')}</button>`
          : ''
      }
      ${booksButton()}
    </div>
    <div class="folio-body ${ctrl.heroImage ? '' : 'single'}">
      ${heroHtml}
      <div class="folio-letter">
        <h2>${meta.title}</h2>
        <p class="salutation">${meta.salutation}</p>
        ${meta.paragraphs.map((p) => `<p class="prose">${p}</p>`).join('')}
        <p class="signature">${meta.signature}</p>
        <p class="footnote">${meta.footnote}${
          branch === 'pardon'
            ? ` <a target="_blank" rel="noopener noreferrer" href="${source}">${t('Original 1849 letter ↗', '俄文原信 ↗')}</a>`
            : ''
        }</p>
      </div>
    </div>
    <footer class="folio-foot">
      <div class="folio-actions">
        <button type="button" data-do="home" class="main">${t('Ride again', '再骑一程')}</button>
        <div class="branch-bar">
          <span class="branch-label">${t('Experience other fates:', '体验其他命运分支：')}</span>
          ${previewBtns}
        </div>
      </div>
      <details class="folio-record">
        <summary>${t('Inspect this ride record', '查看本次骑行记录')}</summary>
        <div class="record-inner">
          <p class="rec-empty" style="margin-bottom:6px;color:#52392d">${statusTags}${gateSummary ? ' · ' + gateSummary : ''}</p>
          <div class="record-stats">
            <span>${t('Score', '本局评分')} ${totalPoints}/100</span>
            <span>${t('Timing', '准时')} ${timingScore}/40</span>
            <span>${t('Kindness', '善意')} ${baseScore.kindness}/25</span>
            <span>${t('Care', '稳健')} ${baseScore.care}/15</span>
            <span>${t('This ride', '本局瞬间')} ${runTrailCards.length}/${TOTAL_MOMENTS}</span>
            <span>${t('All rides', '累计画册')} ${albumTrailCards.length}/${TOTAL_MOMENTS}</span>
          </div>
          ${momentsList ? `<div class="record-fragments">${momentsList}</div>` : `<p class="rec-empty">${t('No road moments collected on this ride.', '本局未收集到沿途瞬间。')}</p>`}
        </div>
      </details>
    </footer>
  </article>`
}
