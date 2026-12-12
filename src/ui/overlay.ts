// DOM overlay: HUD, right-side expedition pack, subtitles, prompts, toasts, and
// multi-branch ending + 1912 historical archive screen.

import { language, t } from '../core/language'
import { LENGTH } from '../world/course'
import type { PackItemId, Snapshot } from '../core/state'
import type { StoryUI } from '../story/director'
import type { Mixer } from '../audio/mixer'
import { openAlbum } from './album'
import { CREVASSE_ENDING, ENDINGS, ENDING_FATES, HISTORICAL_NOTE, type EndingId, type Line } from '../story/script'

const CSS = `
.tlfm-ui{position:fixed;inset:0;pointer-events:none;font:15px/1.45 "Iowan Old Style","Palatino Linotype",Georgia,"Songti SC",serif;color:#3A3550}
.tlfm-hud{position:absolute;top:18px;left:22px;right:22px;display:flex;justify-content:space-between;align-items:flex-start;text-shadow:0 1px 0 #F4F1EC88}
.tlfm-hud .group{display:flex;gap:22px}
.tlfm-hud .stat{display:flex;flex-direction:column;gap:2px;min-width:64px}
.tlfm-hud .label{font-size:11px;letter-spacing:.12em;text-transform:uppercase;opacity:.7}
.tlfm-hud .value{font-size:20px;font-variant-numeric:tabular-nums}
.tlfm-hud .bar{height:3px;background:#3A355022;border-radius:2px;overflow:hidden}
.tlfm-hud .bar i{display:block;height:100%;background:#3A3550;transition:width .25s}
.tlfm-hud .low .value{color:#C0583A}.tlfm-hud .low .bar i{background:#C0583A}
.tlfm-hud .flags{font-size:13px;opacity:.85;text-align:right}

/* Right-side Expedition Pack (Inventory) */
.tlfm-pack{position:absolute;right:max(16px,env(safe-area-inset-right));top:54%;transform:translateY(-50%);display:flex;flex-direction:column;gap:7px;width:202px;background:#faf5e9ed;border:1px solid #49536544;border-right:3px solid #a3472c;border-radius:4px;padding:9px 10px;box-shadow:0 4px 18px #2028381c;pointer-events:auto}
.tlfm-pack .pack-hd{font:600 11px/1.2 system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#7a4330;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #3A35501f;padding-bottom:5px}
.tlfm-pack .pack-list{display:flex;flex-direction:column;gap:6px}
.tlfm-pack button.slot{display:grid;grid-template-columns:24px 1fr auto;align-items:center;gap:7px;width:100%;margin:0;text-align:left;padding:6px 8px;border-radius:3px;border:1px dashed #3A355033;background:#f2ece088;color:#3A355077;cursor:default;font:12px/1.25 system-ui,sans-serif;transition:background .18s,border-color .18s,transform .12s}
.tlfm-pack button.slot span,.tlfm-end button span{margin-left:0}
.tlfm-pack button.slot .ico{width:22px;height:22px;display:grid;place-items:center;opacity:.45}
.tlfm-pack button.slot .ico svg{width:19px;height:19px;stroke:currentColor;fill:none;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.tlfm-pack button.slot .meta{display:flex;flex-direction:column;gap:1px;min-width:0}
.tlfm-pack button.slot .name{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tlfm-pack button.slot .hint{font-size:10.5px;opacity:.82;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tlfm-pack button.slot .key{font:700 10px/1 ui-monospace,monospace;padding:3px 5px;border-radius:2px;background:#3A355014;color:#3A355088}
.tlfm-pack button.slot.ready{border-style:solid;border-color:#a3472c99;background:#fffaf0;color:#2c273c;cursor:pointer;box-shadow:0 2px 8px #a3472c22}
.tlfm-pack button.slot.ready .ico{opacity:1;color:#9d4229}
.tlfm-pack button.slot.ready .key{background:#9d4229;color:#fff7e8}
.tlfm-pack button.slot.ready:hover{background:#fff2dc;border-color:#84422e;transform:translateX(-2px)}
.tlfm-pack button.slot.kept{border-style:solid;border-color:#3a6a5b55;background:#eef4f0cc;color:#2e5548}
.tlfm-pack button.slot.kept .ico{opacity:.9;color:#2e5548}
.tlfm-pack button.slot.kept .key{background:#2e554822;color:#2e5548}

.tlfm-sub{position:absolute;left:50%;bottom:9vh;transform:translateX(-50%);max-width:min(760px,86vw);text-align:center;
  background:#F4F1ECd9;border:1px solid #3A355033;border-radius:4px;padding:10px 18px;opacity:0;transition:opacity .4s}
.tlfm-sub .retry-line{display:none}
.tlfm-sub.on .retry-line:not([hidden]){display:inline-block;pointer-events:auto;padding:5px 10px;font:13px system-ui}
.tlfm-sub.on{opacity:1}.tlfm-sub .who{font-size:11px;letter-spacing:.14em;text-transform:uppercase;opacity:.6}
.tlfm-sub .en,.tlfm-sub .zh{font-size:17px}
.tlfm-sub .hist{font-size:10px;letter-spacing:.1em;color:#8A5A3B;margin-top:4px}
.tlfm-prompt{position:absolute;left:50%;bottom:22vh;transform:translateX(-50%);background:#3A3550;color:#F4F1EC;padding:7px 16px;border-radius:3px;display:none}
.tlfm-toast{position:absolute;left:50%;top:14vh;transform:translateX(-50%);font-size:16px;opacity:0;transition:opacity .35s;background:#F4F1ECe6;border:1px solid #3A355022;padding:6px 14px;border-radius:3px;box-shadow:0 4px 14px #1f243618}
.tlfm-toast.on{opacity:1}

/* Multi-branch Ending + 1912 Historical Archive Screen */
.tlfm-end{position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:#F4F1ECf5;pointer-events:auto;padding:14px 14px}
.tlfm-end .card{max-height:100%;overflow-y:auto;width:min(800px,95vw);background:#fffaf0;border:1px solid #9c7b6655;outline:1px solid #b8987e44;outline-offset:-7px;box-shadow:0 16px 48px #1f243426;padding:18px 26px 20px;text-align:left;border-radius:4px}
.tlfm-end .top-row{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:4px}
.tlfm-end .kicker{font:600 11px/1.3 system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#8A5A3B}
.tlfm-end h1{font-weight:normal;font-size:clamp(24px,3.2vw,32px);margin:2px 0 6px;color:#282338}
.tlfm-end p{margin:4px 0 9px;line-height:1.52;font-size:14.5px}
.tlfm-end .failure{display:inline-block;font:600 12px/1.3 system-ui,sans-serif;color:#90371d;background:#f7e2da;padding:3px 9px;border-radius:3px;margin-bottom:6px}
.tlfm-end .summary-pills{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 10px}
.tlfm-end .pill{font:600 12px/1.2 system-ui,sans-serif;padding:4px 9px;border-radius:3px;background:#efe4d0;color:#5a372a}
.tlfm-end .pill.alive{background:#dcece2;color:#1e5641}
.tlfm-end .pill.lost{background:#e7e1ea;color:#4f445c}

.tlfm-end .roster{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0 12px}
.tlfm-end .person{background:#f7efe1;border:1px solid #9c7b6644;border-top:3px solid #7f738a;border-radius:3px;padding:8px 10px}
.tlfm-end .person.survived{border-top-color:#2b6e55;background:#f1f7f3}
.tlfm-end .person .p-head{display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px}
.tlfm-end .person strong{font-size:13.5px;color:#282338}
.tlfm-end .person .badge{font:600 10px/1 system-ui,sans-serif;padding:3px 6px;border-radius:2px;white-space:nowrap}
.tlfm-end .person.survived .badge{background:#2b6e55;color:#fff}
.tlfm-end .person:not(.survived) .badge{background:#6d647a;color:#f5f1f8}
.tlfm-end .person .p-note{font-size:12px;line-height:1.4;color:#4f4656;margin:0}

.tlfm-end .archive-section{margin-top:10px;padding-top:10px;border-top:1px solid #9c7b6644}
.tlfm-end .archive-hd{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:3px}
.tlfm-end .archive-lead{font-size:12.5px;color:#574b54;margin:2px 0 8px}
.tlfm-end .archive-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
.tlfm-end .dossier{display:grid;grid-template-columns:58px 1fr;gap:8px;background:#f7efe0;border:1px solid #9c7b6650;border-radius:3px;padding:7px 9px}
.tlfm-end .dossier .frame{width:58px;height:74px;border:1px solid #8a6c5688;background:linear-gradient(155deg,#e9dcc5,#d9c7aa);display:grid;place-items:center;text-align:center;color:#6c5240;font:600 10px/1.3 system-ui,sans-serif;overflow:hidden;border-radius:2px}
.tlfm-end .dossier .frame img{width:100%;height:100%;object-fit:cover;filter:sepia(.25) contrast(1.04)}
.tlfm-end .dossier .d-name{font-weight:700;font-size:13px;color:#2b2434}
.tlfm-end .dossier .d-role{font:500 10.5px/1.25 system-ui,sans-serif;color:#785543;margin:1px 0 3px}
.tlfm-end .dossier .d-quote{font-size:11.5px;font-style:italic;color:#3d3242;line-height:1.35;margin:0 0 3px}
.tlfm-end .dossier .d-bio{font-size:11px;color:#5b4f58;line-height:1.34;margin:0}

.tlfm-end .watch-note{margin:10px 0 4px;padding:7px 11px;background:#f1e6d2;border-left:3px solid #9a5534;font-size:13px}
.tlfm-end .actions{display:flex;justify-content:center;gap:12px;margin-top:14px}
.tlfm-end button.retry{font:inherit;background:#84422e;color:#fff8ed;border:0;padding:8px 26px;border-radius:3px;cursor:pointer;font-size:15px}
.tlfm-end button.retry:hover{background:#683021}
.tlfm-end button.replay{margin:0;padding:3px 8px;color:#824628;background:transparent;border:1px solid #82462833;border-radius:3px;font:600 11px/1.35 system-ui;letter-spacing:.06em;cursor:pointer}
.tlfm-end button.change-lang{margin:0;background:transparent;color:#693922;border:1px solid #84422e80;padding:4px 13px;font:600 13px/1.55 system-ui;border-radius:3px;cursor:pointer}
.tlfm-end button.change-lang:hover{background:#84422e14}
.tlfm-end button.replay::before{content:'▶';display:inline-block;width:1.4em}
.tlfm-end button.replay.playing::before{content:'■'}
.tlfm-end button.replay:hover,.tlfm-end button.replay.playing{background:#97451e16}

@media(max-width:760px){
  .tlfm-pack{width:148px;padding:6px 7px;top:max(142px,52%);right:8px}
  .tlfm-pack button.slot{grid-template-columns:20px 1fr;padding:4px 5px}
  .tlfm-pack button.slot .key{display:none}
  .tlfm-end .card{padding:18px 16px 22px}
  .tlfm-end .roster,.tlfm-end .archive-grid{grid-template-columns:1fr}
}
@media(max-height:540px){
  .tlfm-pack{top:auto;bottom:max(8px,env(safe-area-inset-bottom));right:max(8px,env(safe-area-inset-right));transform:none;width:238px;padding:6px 7px;gap:4px}
  .touch-input .tlfm-pack{bottom:calc(max(20px,env(safe-area-inset-bottom)) + 58px)}
  .tlfm-pack .pack-hd{padding-bottom:3px;font-size:10px}
  .tlfm-pack .pack-list{display:grid;grid-template-columns:repeat(2,1fr);gap:4px}
  .tlfm-pack button.slot{grid-template-columns:18px 1fr;gap:4px;padding:4px 5px;font-size:11px}
  .tlfm-pack button.slot .ico{width:18px;height:18px}
  .tlfm-pack button.slot .ico svg{width:15px;height:15px}
  .tlfm-pack button.slot .hint,.tlfm-pack button.slot .key{display:none}
  body[data-mode="running"] .tlfm-ui .tlfm-sub:not(.walker-line){left:max(10px,env(safe-area-inset-left));right:258px;width:auto;transform:none;min-width:0;max-width:none;bottom:max(10px,env(safe-area-inset-bottom));padding:6px 10px;text-align:left}
  .tlfm-ui .tlfm-sub .en,.tlfm-ui .tlfm-sub .zh{font-size:13px}
}
`

const PACK_META: ReadonlyArray<{
  id: PackItemId
  key: string
  name: () => string
  effect: () => string
  emptyLabel: () => string
  svg: string
}> = [
  {
    id: 'photo',
    key: '1',
    name: () => t('Team Photo', '探险队合影'),
    effect: () => t('+18% warmth · +5s', '保暖+18% · +5秒'),
    emptyLabel: () => t('Photo slot', '合影空位'),
    svg: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-4.5-4 3.5-2.5-2L3 18"/>',
  },
  {
    id: 'fuel',
    key: '2',
    name: () => t('Stove Fuel', '煤油暖炉'),
    effect: () => t('+28% warmth (−5% sup)', '保暖+28% · 耗5%油'),
    emptyLabel: () => t('Fuel slot', '燃料空位'),
    svg: '<path d="M7 8h10v11a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V8z"/><path d="M9 8V5h6v3"/><path d="M12 12c1.4 1.6 2 2.7 2 3.8a2 2 0 1 1-4 0c0-1.1.6-2.2 2-3.8z"/>',
  },
  {
    id: 'watch',
    key: '3',
    name: () => t('Pocket Watch', '神秘怀表'),
    effect: () => t('+12s · calm wind', '时间+12秒 · 暂息风雪'),
    emptyLabel: () => t('Watch slot', '怀表空位'),
    svg: '<circle cx="12" cy="13" r="7"/><path d="M12 9v4l2.5 1.5"/><path d="M10 3h4M12 3v3"/>',
  },
  {
    id: 'ration',
    key: '4',
    name: () => t('Hot Rations', '雪橇犬口粮'),
    effect: () => t('Sprint boost · +14% w', '冲刺提速 · 保暖+14%'),
    emptyLabel: () => t('Ration slot', '口粮空位'),
    svg: '<rect x="4" y="7" width="16" height="12" rx="2"/><path d="M4 11h16M9 7V5a3 3 0 0 1 6 0v2"/>',
  },
]

function inputHint(text: string) {
  if (!document.documentElement.classList.contains('touch-input')) return text
  return text.replace('A / D or ← → to steer', 'Move the stick left or right')
    .replace('Hold W to push · S to brake','Stick up to push · Down to brake')
    .replace('按住 W 加速 · S 减速','摇杆上推加速 · 下拉减速')
    .replace('Space on a ramp to flip', 'Tap Jump on a ramp to flip')
    .replace('S or ↓ to brake', 'Pull the stick down')
    .replace('A / D 或 ← → 左右移动', '左右拨动摇杆转向')
    .replace('滑上坡面按空格翻滚', '滑上坡面后点跳跃翻滚').replace('S 或 ↓ 减速', '下拉摇杆减速')
}

const speakers: Record<string, string> = { Rescuer: '救援队员', Oates: '奥茨', Memory: '回忆', '?': '帐内人', '…': '旁白' }
const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export class Overlay implements StoryUI {
  private root: HTMLDivElement
  private els: Record<string, HTMLElement> = {}
  private toastTimer = 0
  private pending: Line[] = []
  private lastSnapshot?: Snapshot
  private lastPackKey = ''
  private result?: {
    id: EndingId
    watch: boolean
    failure?: Snapshot['failure']
    supplies?: number
    timeLeft?: number
  }
  private afterSpeech?: () => void
  onRetry: (() => void) | null = null
  onUseItem: ((id: PackItemId) => void) | null = null

  constructor(parent: HTMLElement, private audio: Mixer) {
    const style = document.createElement('style')
    style.textContent = CSS
    document.head.appendChild(style)
    this.root = document.createElement('div')
    this.root.className = 'tlfm-ui'
    this.root.innerHTML = `
      <div class="tlfm-hud">
        <div class="group">
          <div class="stat" data-k="time"><span class="label"></span><span class="value"></span></div>
          <div class="stat" data-k="warmth"><span class="label"></span><span class="value"></span><span class="bar"><i></i></span></div>
          <div class="stat" data-k="supplies"><span class="label"></span><span class="value"></span><span class="bar"><i></i></span></div>
        </div>
        <div class="group"><div class="stat" data-k="dist"><span class="label"></span><span class="value"></span></div></div>
      </div>
      <aside class="tlfm-pack" aria-label="Expedition Pack">
        <div class="pack-hd"><span class="pack-title"></span><span class="pack-count">0/4</span></div>
        <div class="pack-list"></div>
      </aside>
      <div class="tlfm-sub"><div class="who"></div><div class="en"></div><div class="zh"></div><div class="hist"></div><button class="retry-line" type="button" hidden></button></div>
      <div class="tlfm-prompt"></div>
      <div class="tlfm-toast"></div>
      <div class="tlfm-end"><div class="card"></div></div>`
    parent.appendChild(this.root)
    for (const k of ['time', 'warmth', 'supplies', 'dist'])
      this.els[k] = this.root.querySelector(`[data-k="${k}"]`) as HTMLElement
    this.els.pack = this.root.querySelector('.tlfm-pack')!
    this.els.packList = this.root.querySelector('.tlfm-pack .pack-list')!
    this.els.sub = this.root.querySelector('.tlfm-sub')!
    this.els.prompt = this.root.querySelector('.tlfm-prompt')!
    this.els.toast = this.root.querySelector('.tlfm-toast')!
    this.els.end = this.root.querySelector('.tlfm-end')!
    this.els.packList.addEventListener('click', (e) => {
      const btn = (e.target as Element).closest<HTMLButtonElement>('button[data-item]')
      if (!btn || btn.disabled) return
      this.onUseItem?.(btn.dataset.item as PackItemId)
    })
    this.refreshLanguage()
  }

  private renderPack(s?: Snapshot) {
    const fuelOk = (s?.supplies ?? 0) > 5 ? 1 : 0
    const key =
      language +
      '|' +
      fuelOk +
      '|' +
      PACK_META.map((item) => {
        const slot = s?.inventory[item.id]
        return `${slot?.count ?? 0}:${slot?.used ? 1 : 0}`
      }).join(',')
    if (key === this.lastPackKey) return
    this.lastPackKey = key
    this.els.pack.querySelector('.pack-title')!.textContent = t('Pack', '道具箱')
    let owned = 0
    const html = PACK_META.map((item) => {
      const slot = s?.inventory[item.id]
      const hasItem = !!slot && (slot.count > 0 || slot.used)
      if (hasItem) owned++
      const fuelShort = item.id === 'fuel' && !!slot && slot.count > 0 && !fuelOk
      const usable = !!slot && slot.count > 0 && !fuelShort && !(slot.used && (item.id === 'photo' || item.id === 'watch'))
      const kept = hasItem && !usable && !fuelShort
      const cls = usable ? 'slot ready' : kept ? 'slot kept' : 'slot'
      const title = hasItem ? item.name() : item.emptyLabel()
      const sub = usable
        ? item.effect()
        : fuelShort
          ? t('Needs >5% supplies', '补给需 >5%')
          : kept
            ? item.id === 'photo' || item.id === 'watch'
              ? t('Kept in pack ✓', '已使用 · 珍藏 ✓')
              : t('Used ✓', '已使用 ✓')
            : t('Find on trail', '沿途拾取')
      const badge = usable ? (slot!.count > 1 ? `${item.key}×${slot!.count}` : item.key) : kept ? '✓' : item.key
      return `<button type="button" class="${cls}" data-item="${item.id}" ${usable ? '' : 'disabled'}>
        <span class="ico"><svg viewBox="0 0 24 24">${item.svg}</svg></span>
        <span class="meta"><span class="name">${title}</span><span class="hint">${sub}</span></span>
        <span class="key">${badge}</span>
      </button>`
    }).join('')
    this.els.pack.querySelector('.pack-count')!.textContent = `${owned}/4`
    this.els.packList.innerHTML = html
  }

  refreshLanguage() {
    const labels = { time: t('Time','时间'), warmth: t('Warmth','保暖'), supplies: t('Supplies','补给'), dist: t('Distance','剩余') }
    for (const [key, label] of Object.entries(labels)) this.els[key].querySelector('.label')!.textContent = label
    this.els.toast.classList.remove('on')
    this.els.toast.textContent = ''
    this.showPrompt(null)
    this.renderPack(this.lastSnapshot)
    if (this.pending.length) this.caption(this.pending[0])
    if (this.result) {
      const key = this.els.end.querySelector<HTMLElement>('.playing')?.dataset.clip
      this.showEnding(this.result.id, this.result.watch, key, this.result.failure, this.result.supplies, this.result.timeLeft)
      this.els.end.querySelector<HTMLButtonElement>('.change-lang')?.focus({ preventScroll: true })
    }
  }

  update(s: Snapshot) {
    this.lastSnapshot = s
    const set = (k: string, text: string, pct?: number, low = false) => {
      const el = this.els[k]
      el.querySelector('.value')!.textContent = text
      const bar = el.querySelector('.bar i') as HTMLElement | null
      if (bar && pct !== undefined) bar.style.width = `${pct}%`
      el.classList.toggle('low', low)
    }
    set('time', fmtTime(Math.ceil(s.timeLeft)), undefined, s.timeLeft < 30)
    set('warmth', `${Math.ceil(s.warmth)}%`, s.warmth, s.warmth < 30)
    set('supplies', `${Math.round(s.supplies)}%`, s.supplies, s.supplies < 30)
    set('dist', `${Math.ceil(LENGTH * (1 - s.progress))} ${t('m', '米')}`)
    this.renderPack(s)
  }

  stopLines() {
    this.pending = []
    this.afterSpeech = undefined
    this.audio.stopSpeech()
    this.els.sub.classList.remove('on')
  }

  afterDialogue(done: () => void) {
    if (this.pending.length) this.afterSpeech = done
    else done()
  }

  private caption(l: Line) {
    const sub = this.els.sub
    sub.querySelector('.retry-line')!.textContent = t('Retry narration','重试旁白')
    sub.classList.toggle('walker-line', l.speaker === 'Oates')
    sub.querySelector('.who')!.textContent = t(l.speaker === '?' ? 'Inside the tent' : l.speaker === '…' ? 'Narrator' : l.speaker, speakers[l.speaker] ?? l.speaker)
    sub.querySelector('.en')!.textContent = t(l.en, '')
    sub.querySelector('.zh')!.textContent = t('', l.zh)
    sub.querySelector('.hist')!.textContent = l.historical ? t('Historical record', '史实原话') : ''
  }

  showLines(lines: Line[]) {
    const sub = this.els.sub
    const show = (i: number) => {
      this.pending = lines.slice(i)
      if (i >= lines.length) {
        sub.classList.remove('on')
        const done = this.afterSpeech
        this.afterSpeech = undefined
        done?.()
        return
      }
      const l = lines[i]
      void this.audio.speak(l.voice, 2200 + l.en.length * 45, (_, missing) => {
        this.caption(l)
        const retry = sub.querySelector<HTMLButtonElement>('.retry-line')!
        retry.hidden = !missing
        retry.onclick = () => { retry.hidden=true; show(i) }
        sub.classList.add('on')
      }, () => show(i + 1))
    }
    show(0)
  }

  setHudVisible(on: boolean) {
    ;(this.root.querySelector('.tlfm-hud') as HTMLElement).style.display = on ? '' : 'none'
    this.els.pack.style.display = on ? '' : 'none'
  }

  showPrompt(text: string | null) {
    this.els.prompt.textContent = inputHint(text ?? '')
    this.els.prompt.style.display = text ? 'block' : 'none'
  }

  toast(text: string) {
    clearTimeout(this.toastTimer)
    this.els.toast.textContent = inputHint(text)
    this.els.toast.classList.add('on')
    this.toastTimer = window.setTimeout(() => this.els.toast.classList.remove('on'), 2600)
  }

  showEnding(
    id: EndingId,
    watch: boolean,
    startAt = 'history',
    failure?: Snapshot['failure'],
    supplies?: number,
    timeLeft?: number,
  ) {
    this.els.toast.classList.remove('on')
    this.els.toast.textContent = ''
    this.result = { id, watch, failure, supplies, timeLeft }
    const reason = failure && {
      lost:t('The wrong trail · Time expired','误入旧营地 · 时间耗尽'),
      time: t('Time ran out before you reached the tent.', '时间耗尽，未能赶到帐篷。'),
      cold: t('Warmth reached zero in the blizzard.', '严寒耗尽了体温，未能抵达帐篷。'),
      supplies: t('All supplies were lost along the trail.', '沿途补给耗尽，无法支撑救援。'),
      crevasse: t('Fell into an open Antarctic crevasse.', '坠入深冰缝，救援中断。'),
    }[failure]
    this.stopLines()
    const isCrevasse = failure === 'crevasse'
    const e = failure==='lost'?{title:{zh:'黑帐篷里没有人',en:'The Empty Black Tent'},body:{zh:'你拂去门帘上的积雪，看见了挪威国旗。这是阿蒙森一行留下的空帐篷。你再回头时，来路已经被雪掩埋，救援时间耗尽。',en:'You brush snow from the flap. The Norwegian flag marks Amundsen’s abandoned tent. As you turn back, the trail vanishes and time runs out.'}}:isCrevasse ? CREVASSE_ENDING : ENDINGS[id]
    const fate = ENDING_FATES[id]
    const inscription = t('On the back of the pocket watch are the words “Waterloo, 1815.”','怀表背面刻着一行小字：“WATERLOO · 1815”。')

    const rosterHtml = fate.roster
      .map(
        (p) => `<div class="person ${p.survived ? 'survived' : ''}">
          <div class="p-head">
            <strong>${p.name[language]}</strong>
            <span class="badge">${p.survived ? t('Survived ✓', '生还 ✓') : t('Lost', '牺牲')}</span>
          </div>
          <p class="p-note">${p.note[language]}</p>
        </div>`,
      )
      .join('')

    const supPct = Math.round(supplies ?? this.lastSnapshot?.supplies ?? 0)
    const timeStr = fmtTime(Math.ceil(timeLeft ?? this.lastSnapshot?.timeLeft ?? 0))

    const card = this.els.end.querySelector('.card')!
    card.innerHTML = `
      <div class="top-row">
        <span class="kicker">${t('Chapter I · Rescue Outcome', '第一章 · 救援结局')}</span>
        <div style="display:flex;gap:8px;align-items:center">
          <button ${failure==="lost"?"hidden":""} class="replay" type="button" data-clip="${id}">${t('Narrate ending', '朗读结局')}</button>
          <button type="button" class="change-lang" data-lang="${t('zh','en')}" lang="${t('zh-CN','en')}">${t('中文','English')}</button>
        </div>
      </div>
      ${reason ? '<div class="failure">' + reason + '</div>' : ''}
      <h1>${e.title[language]}</h1>
      <p>${e.body[language]}</p>
      <div class="summary-pills">
        <span class="pill ${fate.rescued > 0 ? 'alive' : 'lost'}">${t(`Saved ${fate.rescued}/3`, `生还 ${fate.rescued}/3 人`)}</span>
        <span class="pill lost">${t(`Lost ${fate.lost}/3`, `牺牲 ${fate.lost} 人`)}</span>
        <span class="pill">${failure ? t(`Pack supplies ${supPct}%`, `剩余补给 ${supPct}%`) : t(`Delivered supplies ${supPct}%`, `送达补给 ${supPct}%`)}</span>
        <span class="pill">${t(`Time left ${timeStr}`, `剩余时间 ${timeStr}`)}</span>
      </div>
      <div class="roster">${rosterHtml}</div>
      ${watch ? `<div class="watch-note"><button class="replay" type="button" data-clip="inscription" style="margin-right:8px">${t('Pocket watch', '神秘怀表')}</button>${inscription}</div>` : ''}
      <div class="actions"><button class="retry" type="button">${t('Try again','重新出发')}</button>
        <button class="album" type="button">${t('Behind the story · 12 slides','幕后故事 · 12 张')}</button>
        <button class="replay" type="button" data-clip="history">${t('Listen to history','收听史实')}</button>
        <a href="/#ski">${t('Chapters','章节')}</a></div>`
    card.querySelector<HTMLButtonElement>('.album')!.onclick=()=>{this.stopLines();highlight();openAlbum()}
    card.querySelector('.retry')!.addEventListener('click', () => this.onRetry?.())
    card.scrollTop = 0
    this.els.end.style.display = 'flex'
    const controls = Array.from(card.querySelectorAll<HTMLButtonElement>('[data-clip]'))
    const highlight = (key?: string) => {
      for (const button of controls) {
        const playing = button.dataset.clip === key
        button.classList.toggle('playing', playing)
        button.setAttribute('aria-label', (playing ? t('Stop ', '停止朗读') : t('Play ', '播放')) + button.textContent)
      }
    }
    const narrate = (sequence: string[]) => {
      const key = sequence.shift()
      highlight(key)
      if (key) void this.audio.speak(key, 0, () => {}, () => narrate(sequence))
    }
    for (const button of controls) button.onclick = () => {
      if (button.classList.contains('playing')) {
        this.stopLines()
        highlight()
      } else narrate([button.dataset.clip!])
    }
    const sequence = [id, ...(watch ? ['inscription'] : [])]
    if(failure!=="lost")narrate(sequence.slice(Math.max(0, sequence.indexOf(startAt))))
  }

  hideEnding() {
    this.result = undefined
    this.els.end.style.display = 'none'
    this.els.end.querySelector('.card')!.replaceChildren()
  }
}
