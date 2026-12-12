import { picture } from './core/picture'
import {mediaPlayback} from './audio/playback'
import chapters from '../chapters.json'
import {language,restoreLanguage,selectLanguage} from './core/language'
restoreLanguage()
const el=(id:string)=>document.getElementById(id)!
const previews=new Set(import.meta.env.VITE_PREVIEWS?.split(',') ?? [])
const hub=el('cosmos'), globe=el('globe')
const links=Array.from(document.querySelectorAll<HTMLAnchorElement>('nav a'))
const pi=Math.PI, tau=2*pi, clamp=(n:number,a:number,b:number)=>Math.min(b,Math.max(a,n))
const delta=(r:number)=>Math.atan2(Math.sin(r),Math.cos(r))
const pad=(n:number)=>String(n).padStart(2,'0')
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
let current=Math.max(0,chapters.findIndex(c=>c.id===location.hash.slice(1)))
let audio:AudioContext|undefined
function chime(index:number) {
  if(!audio||audio.state!=='running')return
  const ctx=audio
  for(const [i,n] of (index%2?[293.66,440,587.33]:[220,329.63,493.88]).entries()){
    const tone=ctx.createOscillator(),env=ctx.createGain(),now=ctx.currentTime+i*.13
    tone.frequency.value=n
    env.gain.setValueAtTime(0,now);env.gain.linearRampToValueAtTime(.045,now+.04)
    env.gain.exponentialRampToValueAtTime(.0001,now+2.4)
    tone.connect(env).connect(ctx.destination);tone.start(now);tone.stop(now+2.5)
  }
}
el('sound').onclick=async()=>{
  if(el('sound').getAttribute('aria-pressed')!=='true')mediaPlayback()
  audio??=new AudioContext()
  if(el('sound').getAttribute('aria-pressed')==='true')await audio.suspend()
  else{await audio.resume();chime(current)}
  audio.onstatechange=()=>el('sound').setAttribute('aria-pressed',String(audio?.state==='running'))
  el('sound').setAttribute('aria-pressed',String(audio.state==='running'))
}
if(!document.fullscreenEnabled)el('full').remove()
else el('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()

// Draw the stars only on resize. Two projected orbits sit behind the movable tiles.
function sky(){
 const canvas=el('sky') as HTMLCanvasElement,ctx=canvas.getContext('2d')!
 const w=document.body.clientWidth,h=document.body.clientHeight,dpr=Math.min(2,devicePixelRatio)
 canvas.width=w*dpr;canvas.height=h*dpr;ctx.scale(dpr,dpr)
 let seed=1912
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const box=hub.getBoundingClientRect(),x=box.x+box.width/2,y=box.y+box.height/2,r=box.width/2
 ctx.translate(x,y)
 for(const [radius,alpha] of [[1.14,.09],[1.17,.04],[1.48,.06],[1.82,.08],[2.15,.04]]){
   ctx.strokeStyle='rgba(105,65,29,'+alpha+')';ctx.beginPath();ctx.arc(0,0,r*radius,0,tau);ctx.stroke()
 }
 for(const rot of [-.32,.41]){
   ctx.beginPath();ctx.strokeStyle='#7e4f273d';ctx.ellipse(0,0,r*1.53,r*.54,rot,0,tau);ctx.stroke()
 }
 ctx.translate(-x,-y)
 for(let i=0;i<w*h/850;i++){
   const u=rand()*w,v=rand()*h,size=rand()**4*1.1+.3
   ctx.globalAlpha=rand()*.66+.11;ctx.fillStyle=i%3?'#fff9ed':'#a85e3b'
   ctx.beginPath();ctx.arc(u,v,size,0,tau);ctx.fill()
   if(i%37===0){
     ctx.strokeStyle='#9c6446';ctx.lineWidth=.8
     ctx.beginPath();ctx.moveTo(u-4,v);ctx.lineTo(u+4,v);ctx.moveTo(u,v-4);ctx.lineTo(u,v+4);ctx.stroke()
   }
 }
}
function dial(){
 let marks=''
 for(let i=0;i<180;i++){
   const major=i%15===0,mid=i%3===0
   marks+='<path transform="rotate('+2*i+')" opacity="'+(major?.95:mid?.64:.27)+'" d="M0 -483v'+(major?23:mid?12:5)+'" stroke-width="'+(major?2:1.4)+'"/>'
   if(major)marks+='<path transform="rotate('+2*i+')" d="M0 -502l5 10-5 10-5-10z" fill="currentColor"/>'
 }
 el('clock').innerHTML='<svg viewBox="-500 -500 1000 1000"><circle r="492" opacity=".58"/><circle r="452" opacity=".36"/>'+marks+'</svg>'
}
dial()
type Tile={node:HTMLDivElement;lat:number;lon:number;chapter:number;frame:number}
const tiles:Tile[]=[]
const homes:Tile[]=[]
const perRow=Math.max(16,chapters.length*2)
let active:Tile
for(let row=-5;row<=5;row++){
 const lat=row*.256, n=Math.max(4,Math.round(perRow*Math.cos(lat)))
 for(let col=0;col<n;col++){
   const lon=(col+(row%2?.5:0))*tau/n
   const home=row===0?chapters.findIndex((_,i)=>Math.round(i*n/chapters.length)===col):-1
   const chapter=home>=0?home:(col+Math.abs(row*3)+Number(row<0))%chapters.length
   const c=chapters[chapter]
   const frame=home>=0?0:1+(col*5+(row+5)*7+Math.abs(row*3))%(c.frames-1)
   const node=document.createElement('div')
   node.className='frame'
   node.innerHTML='<img draggable="false" alt="" data-src="/'+(frame&&previews.has(c.id+'-'+frame+'.webp')?'frames':'stills')+'/'+c.id+'-'+frame+'.webp">'
   const tile={node,lat,lon,chapter,frame}
   node.dataset.tile=String(tiles.length)
   globe.append(node);tiles.push(tile)
   if(home>=0)homes[home]=tile
 }
}
let yaw=0,pitch=0,zoom=1,goal=1,radius=0,animation=0,prev=0
let target:Tile|null=null
const pointers=new Map<number,{x:number,y:number}>()
let travel=0,original:Tile|undefined,span=0,vx=0,vy=0
function draw(){
 const cy=Math.cos(pitch),sy=Math.sin(pitch)
 let best=-1,near=active
 for(const tile of tiles){
   const {node,lat,lon}=tile,angle=lon+yaw,base=Math.cos(lat)
   const x=Math.sin(angle)*base,y=-Math.sin(lat),z=Math.cos(angle)*base
   const depth=z*cy+y*sy,top=y*cy-z*sy
   if(depth<.18){node.hidden=true;continue}
   if(depth>best){best=depth;near=tile}
   node.hidden=false
   const image=node.firstElementChild as HTMLImageElement
   if(!image.hasAttribute('src'))image.src=picture(image.dataset.src!)
   const f=clamp((depth-.956)/.044,0,1),grow=f*f
   const k=radius*zoom*(1+grow*.17)
   const theta=Math.atan2(x,depth),phi=Math.asin(-top)
   node.style.transform='translate3d('+x*k+'px,'+top*k+'px,'+depth*k+'px) translate(-50%,-50%) rotateY('+theta+'rad) rotateX('+phi+'rad) scale('+zoom*(1+grow*.64)+')'
   node.style.opacity=String(clamp((depth-.16)*1.18,.05,.93)+grow*.07)
   node.style.pointerEvents=depth>.30?'auto':'none'
   node.classList.toggle('focused',f>.84)
 }
 return near
}
function tick(now:number){
 animation=0
 const dt=clamp((now-prev)/1000,1/120,.05);prev=now
 const ease=reduce.matches?1:1-Math.exp(-9*dt)
 zoom+=(goal-zoom)*ease
 if(target){
   yaw+=delta(-target.lon-yaw)*ease;pitch+=(-target.lat-pitch)*ease
   if(Math.abs(delta(yaw+target.lon))+Math.abs(pitch+target.lat)<.001){yaw=-target.lon;pitch=-target.lat;target=null}
 }
 draw()
 if(target||Math.abs(goal-zoom)>.001)wake()
}
function wake(){if(!animation)animation=requestAnimationFrame(tick)}
function layout(){
 radius=hub.clientWidth*.424
 for(const {node} of tiles){node.style.width=radius*.362+'px';node.style.height=radius*.221+'px'}
 sky();draw()
}
function describe(){
 const c=chapters[current],en=language==='en',lang=Number(en)
 document.body.dataset.chapter=c.id
 document.body.style.setProperty('--scene','url('+picture('/stills/'+(c.id==='ski'?'polar':c.id+'-0')+'.webp')+')')
 document.documentElement.lang=en?'en':'zh-CN'
 el('lang').innerText=en?'中':'EN';el('lang').title=en?'中文':'English'
 el('order').textContent=c.finale?(en?'FINALE':'终章'):en?'CHAPTER '+pad(current+1):'第'+(new Intl.NumberFormat('zh-CN-u-nu-hanidec').format(current+1))+'章'
 el('title').textContent=c.title[lang]
 el('story').textContent=c.story[lang]
 el('place').textContent=c.place[lang];el('year').textContent=c.year
 el('enter').setAttribute('href','/'+c.id+'/')
 el('enter').querySelector('span')!.textContent=en?'Enter chapter':'进入章节'
 el('count').textContent=pad(current+1);el('total').textContent=pad(chapters.length)
 el('tip').textContent=en?'Turn the globe to preview a chapter':'转动时间球，预览章节'
 hub.setAttribute('aria-label',el('tip').textContent!)
 document.querySelector('nav')!.setAttribute('aria-label',en?'Play a chapter':'直接进入章节')
 for(const [id,zh,us] of [['prev','上一章','Previous chapter'],['next','下一章','Next chapter'],['sound','切换选章音效','Chapter sounds'],['full','切换全屏','Toggle fullscreen']]){
   const item=el(id);if(item){item.title=en?us:zh;item.setAttribute('aria-label',item.title)}
 }
 links.forEach((a,i)=>{
   const chapter=chapters[i]
   const end=a.querySelector('.finale')
   if(end)end.textContent=en?'Finale · ':'终章 · '
   a.querySelector('strong')!.textContent=chapter.title[lang]
   a.querySelector('.town')!.textContent=' · '+chapter.place[lang]
   a.setAttribute('aria-label',(en?'Play ':'进入')+chapter.title[lang]+' · '+chapter.year+' '+chapter.place[lang])
   a.setAttribute('aria-current',String(i===current))
 })
}
function choose(t:Tile,first=false){
 const changed=t.chapter!==current
 current=t.chapter;active=t;target=t
 if(first||changed){
   describe()
   const article=document.querySelector('article')!
   article.classList.remove('switch');void article.offsetWidth;article.classList.add('switch')
   if(!first){
     chime(current);history.replaceState(null,'','#'+chapters[current].id)
     if(links.length>3)links[current]?.scrollIntoView({inline:'nearest',block:'nearest'})
   }
 }
 if(first){yaw=-t.lon+(reduce.matches?0:.56);pitch=reduce.matches?0:.14;layout()}
 wake()
}
function change(step:number){choose(homes[(current+step+chapters.length)%chapters.length])}
// The strip always enters a chapter in a single tap. Use the globe or arrows for previews.
window.addEventListener('hashchange',()=>{
 const next=chapters.findIndex(c=>c.id===location.hash.slice(1))
 if(next>=0&&next!==current)choose(homes[next])
})
el('next').onclick=()=>change(1);el('prev').onclick=()=>change(-1)
el('lang').onclick=()=>{selectLanguage(language==='en'?'zh':'en');describe()}
window.onkeydown=e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();change(e.key==='ArrowLeft'?-1:1)}
 if(e.key==='Enter'&&document.activeElement===document.body)el('enter').click()
 if(e.key==='Escape'){goal=1;choose(homes[current])}
}
const distance=()=>{const [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
hub.onpointerdown=e=>{
 if(e.button!==0)return
 hub.setPointerCapture(e.pointerId)
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});target=null
 if(pointers.size===1){
   travel=vx=vy=0
   original=tiles[Number((e.target as Element).closest<HTMLElement>('.frame')?.dataset.tile)]
 }else{span=distance();travel=99}
}
hub.onpointermove=e=>{
 const point=pointers.get(e.pointerId);if(!point)return
 const dx=e.clientX-point.x,dy=e.clientY-point.y
 point.x=e.clientX;point.y=e.clientY
 if(pointers.size>1){
   const next=distance()
   goal=clamp(goal*next/Math.max(1,span),.77,1.25);span=next
 }else{
   travel+=Math.abs(dx)+Math.abs(dy);vx=dx/radius;vy=dy/radius
   yaw+=vx;pitch=clamp(pitch-vy,-1.28,1.28)
 }
 wake()
}
function release(e:PointerEvent){
 if(!pointers.delete(e.pointerId)||pointers.size)return
 if(travel<7&&original&&e.type==='pointerup'){if(original===active&&original.node.classList.contains('focused'))el('enter').click();else choose(original);return}
 yaw+=clamp(vx*2,-.24,.24);pitch=clamp(pitch-vy*2,-1.28,1.28)
 choose(draw()||active)
}
hub.onpointerup=hub.onpointercancel=release
hub.onwheel=e=>{e.preventDefault();goal=clamp(goal-e.deltaY*.001,.77,1.25);wake()}
window.addEventListener('resize',layout)
window.addEventListener('pageshow',()=>{restoreLanguage();describe()})
choose(homes[current],true)
