import {language,t} from './language'
import './thumb.css'

type Entry = { title:string, body:string, icon?:string, action?:string, use?:()=>void }
type Controls = {
  ski:boolean
  pause:(paused:boolean)=>void
  jump:()=>void
  reach?:()=>void
  // Press-and-hold jump (the cat's charged leap). Taps still arrive as down then up.
  hold?:(down:boolean)=>void
  cat?:boolean
  pages:(bag:boolean)=>Entry[]
}

const paths:Record<string,string>={
  jump:'M3 18q3-13 15-11l3 1m-4-5 4 5-5 4M3 21h5m8 0h5',
  hand:'M6 14V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v8l2-2q4-2 2 2l-4 7q-3 4-9 1l-7-7q-2-4 1-3z',
  bag:'M9 5V3h6v2M4 10q0-5 4-5h8q4 0 4 5v9q0 2-2 2H6q-2 0-2-2zM4 10l8 3 8-3M11 12h2v4h-2z',
  book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14M5 9h4m6 0h4M5 12h3m7 0h4',
  watch:'M10 2h4m-2 0v3M5 8l-2-2m18 0-2 2M12 5a8 8 0 1 1-.01 0M12 9v5l3 1',
  photo:'M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 5M16 8h1',
  fuel:'M5 19h14M7 16h10l-1-9H8zM9 7V4h6v3M6 21h12M12 10l-1 3h2z',
  ration:'M3 7l4-3h10l4 3v12H3zM3 11h18M9 5v14m6-14v14',
  seal:'M2 5h20v14H2zM2 6l10 7L22 6m-10 5a2 2 0 1 0 .01 0',
}
const glyph=(name:string)=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>'

export function thumbControls(o:Controls){
  const parent=document.documentElement
  const bar=document.createElement('div')
  bar.id='trail-controls'
  bar.className=o.ski?'ski-dial':'ride-dial'
  bar.innerHTML='<div class="compass"><div class="ticks"></div><b></b><b></b><b></b><b></b><i></i><output></output></div>'+
    ['book',o.ski?'bag':'hand','jump'].map(id=>'<button type="button" class="dial-'+id+'">'+glyph(id)+'<span></span></button>').join('')
  const book=document.createElement('dialog')
  book.id='trail-book'
  document.body.append(bar,book)
  const dial=bar.querySelector<HTMLElement>('.compass')!
  const cap=dial.querySelector('i')!,caption=dial.querySelector('output')!
  const [notes,extra,leap]=Array.from(bar.querySelectorAll('button'))
  const axis={x:0,y:0,push:false,brake:false}
  let contact=-1,active=false,last='',scale=1,centerX=0,centerY=0
  const mode=matchMedia('(pointer:coarse)')
  function enable(){
    parent.classList.add('thumb-play',o.ski?'touch-input':'touch')
  }
  if(mode.matches)enable()
  window.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')enable()},{capture:true})
  const visible=()=>active&&parent.classList.contains('thumb-play')&&!book.open
  function reset(){
    contact=-1;axis.x=axis.y=0;axis.push=axis.brake=false
    cap.style.transform='';dial.classList.remove('held')
    caption.textContent=''
  }
  function move(e:PointerEvent){
    if(contact!==e.pointerId)return
    const dx=e.clientX-centerX,dy=e.clientY-centerY
    const norm=Math.max(scale,Math.hypot(dx,dy))
    const x=dx/norm,y=dy/norm
    axis.x=Math.sign(x)*Math.max(0,(Math.abs(x)-.13)/.87)
    axis.y=-Math.sign(y)*Math.max(0,(Math.abs(y)-.13)/.87)
    axis.push=y<-(axis.push ? .29 : .44)
    axis.brake=y>(axis.brake ? .29 : .44)
    cap.style.transform='translate('+x*scale+'px,'+y*scale+'px)'
    caption.textContent=axis.push&&(!o.cat||axis.y>.88)?(o.ski?t('Push','加速'):o.cat?t('Sprint','冲刺'):t('Gallop','疾驰')):axis.brake?(o.ski?t('Brake','减速'):o.cat?t('Back','后退'):t('Rein in','勒马')):''
  }
  dial.onpointerdown=e=>{
    if(!visible()||contact!==-1)return
    e.preventDefault()
    const b=dial.getBoundingClientRect()
    centerX=b.x+b.width/2;centerY=b.y+b.height/2;scale=b.width*.32
    contact=e.pointerId;dial.setPointerCapture(contact);dial.classList.add('held');move(e)
  }
  dial.onpointermove=move
  dial.onlostpointercapture=dial.onpointercancel=dial.onpointerup=e=>{if(e.pointerId===contact)reset()}
  bar.oncontextmenu=e=>e.preventDefault()
  const instant=(b:HTMLButtonElement,fn:()=>void)=>{
    let sent=false
    b.onpointerdown=e=>{if(visible()&&!b.disabled){sent=true;e.preventDefault();fn()}}
    b.onpointercancel=()=>{sent=false}
    b.onclick=e=>{if((e.detail===0||!sent)&&visible()&&!b.disabled)fn();sent=false}
  }
  if(o.hold){
    const hold=o.hold
    let down=-1
    const release=(e:PointerEvent)=>{if(e.pointerId===down){down=-1;hold(false)}}
    leap.onpointerdown=e=>{if(visible()&&down===-1){e.preventDefault();down=e.pointerId;leap.setPointerCapture(down);hold(true)}}
    leap.onpointerup=leap.onpointercancel=leap.onlostpointercapture=release
    leap.onclick=e=>{if(e.detail===0&&visible())o.jump()}
  }else instant(leap,o.jump)
  if(o.reach)instant(extra,o.reach)
  function close(){
    if(!book.open)return
    book.close();parent.classList.remove('journal-open');o.pause(false)
  }
  function open(bag:boolean){
    if(!book.open){
      if(!visible())return
      reset();o.pause(true);parent.classList.add('journal-open')
    }
    const items=o.pages(bag)
    const label=bag?t('Satchel','随身行囊'):t('Field notes','随行手记')
    book.setAttribute('aria-label',label)
    book.innerHTML='<header><small>'+t('PAUSED','已停表')+'</small><button data-tab="bag">'+t('Pack','行囊')+'</button><button data-tab="notes">'+t('Notes','资料')+'</button><button class="back">'+t('Resume','继续')+' ↗</button></header><section>'+
      items.map((entry,k)=>'<article>'+glyph(entry.icon||'book')+'<div><h3>'+entry.title+'</h3><p>'+entry.body+'</p></div>'+(entry.use?'<button data-use="'+k+'">'+entry.action+'</button>':'')+'</article>').join('')+'</section>'
    const tabs=book.querySelectorAll<HTMLButtonElement>('[data-tab]')
    tabs[bag?0:1].setAttribute('aria-pressed','true')
    tabs[0].onclick=()=>open(true);tabs[1].onclick=()=>open(false)
    book.querySelector<HTMLButtonElement>('.back')!.onclick=close
    book.querySelectorAll<HTMLButtonElement>('[data-use]').forEach(b=>b.onclick=()=>{
      const fn=items[Number(b.dataset.use)].use
      close();fn?.()
    })
    if(!book.open)book.showModal()
    tabs[bag?0:1].focus({preventScroll:true})
  }
  book.oncancel=e=>{e.preventDefault();close()}
  book.onkeydown=e=>e.stopPropagation()
  notes.onclick=()=>open(false)
  if(o.ski)extra.onclick=()=>open(true)
  window.addEventListener('resize',reset)
  window.addEventListener('blur',reset)
  document.addEventListener('visibilitychange',reset)
  function update(on:boolean,action='',count=0){
    if(active!==on){active=on;reset();bar.classList.toggle('active',on)}
    if(!on)return
    const key=language+action+count
    if(key===last)return
    last=key
    notes.querySelector('span')!.textContent=t('Notes','资料')
    leap.querySelector('span')!.textContent=t('Jump','跳跃')
    extra.querySelector('span')!.textContent=o.ski?t('Pack','行囊')+(count?' '+count:''):action||t('Reach','伸手')
    extra.disabled=!o.ski&&!action
    dial.setAttribute('aria-label',t('Steer, accelerate or brake','转向、加速或减速'))
  }
  return {axis,reset,update}
}
