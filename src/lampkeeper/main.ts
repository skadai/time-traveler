import './style.css'
import { PerspectiveCamera, WebGLRenderer, Vector3, Color, MathUtils } from 'three'
import { OutlineCompositePass } from '../render/outline'
import { World } from './world'
import { City } from './places'
import { Run, DeckTurn, story, rest, titles, lanterns, opening, lengths, boats, crossing, deck, tower, clamp, type Stage, type Cue } from './run'
import lines from './voices.json'
import { Sound,hasTake,isMusic } from './audio'
import recordings from './recordings.json'
import { restoreLanguage, selectLanguage, t } from '../core/language'
import { $, zh, pair, button, stamp, drawMap, bag, items, choice, result, album, showActivity, drawActivity } from './panels'

restoreLanguage()
let turn=new DeckTurn()
const quick=document.documentElement.hasAttribute('data-quick')
const touch=navigator.maxTouchPoints>0||matchMedia('(any-pointer:coarse)').matches
const scene=$('scene') as HTMLCanvasElement
const renderer=(()=>{
 try{return new WebGLRenderer({canvas:scene,antialias:false,powerPreference:'high-performance'})}
 catch(e){window.dispatchEvent(new Event('chapter:graphics-error'));throw e}
})()
const camera=new PerspectiveCamera(60,1,.06,1800)
const ink=new OutlineCompositePass(renderer,2,2,touch?0:2,quick?.66:touch?.8:1)
ink.config.lineWidth=1.1;ink.config.outlineOpacity=.73
function resize(){
 const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio||1,quick?1:touch?1.55:2,Math.sqrt(2350000/(w*h)))
 renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);camera.aspect=w/h
 camera.fov=w<h?70:58;camera.updateProjectionMatrix();ink.resize(Math.round(w*dpr),Math.round(h*dpr))
}
resize();window.addEventListener('resize',resize)
const world=new World(),sound=new Sound()
await world.load()
const city=new City(world)
await city.adopt()
let r=new Run()
let mode:'cover'|'intro'|'run'|'outro'='cover'
let modal='',page=0,first=false,tick=0,elapsed=0,seg=0,last=performance.now(),msgTime=0,voiceTime=0
let queued:Cue|null=null
let cue:Cue|null=null,activity='',letter=''
let heading=0,pitch=.12,until=0,shake=0
let checkpoint=''
document.body.classList.toggle('touch',touch)
const savedKey='lampkeeper.chapter.v3'
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const keys=new Set<string>(),stick={x:0,z:0,id:-1}
const held=new Set<string>(),pressed=new Set<string>()
const camAim=new Vector3(),camPos=new Vector3()
const roman=['I','II','III','IV','V']
const status=()=>r.trial?t('Practice','试段'):t('Watch','守夜')
const data=(id:string)=>document.querySelector<HTMLElement>('[data-do="'+id+'"]')!
const mini=$('chart').querySelector('canvas')!
function stash(){
 if(r.trial)return
 checkpoint=JSON.stringify(r)
 try{localStorage.setItem(savedKey,checkpoint)}catch{}
}
function saved(){
 try{
  const v=JSON.parse(localStorage.getItem(savedKey)||'null')
  if(v&&v.acts?.join()===story.join()&&story.includes(v.stage)&&v.left>0&&Number.isFinite(v.d)&&!v.outcome)return Object.assign(new Run(),v) as Run
 }catch{}
 return null
}
function paintText(){
 document.documentElement.lang=zh()?'zh-CN':'en'
 $('kicker').textContent=t('IV　·　Constantinople','第四章　·　君士坦丁堡')
 $('home').textContent=t('‹ Chapters','‹ 章节')
 $('front').querySelector('h1')!.textContent=t('The Lamp Keeper','守灯人')
 $('lead').innerHTML=t('One forgotten gate. Three acts.<br>Whose footsteps will you wait for?','三幕　·　改编自茨威格《攻占拜占庭》<br>小门外还有脚步声。你会等谁？')
 for(const [id,en,cn] of [['lang','中文','English'],['start','Take the lamp','提灯出发'],['resume','Resume','续玩'],['select','Scenes','分段试玩'],['audio','Sound test','试听'],['album','The book','原著'],['skip','Skip ›','跳过 ›']])data(id).textContent=t(en,cn)
 data('resume').hidden=!saved()
 $('fold').textContent=t('Cover','遮灯');$('jump').textContent=t('Jump','跳跃');$('bag').textContent=t('Bag','行囊')
 $('oilLabel').textContent=t('Oil','灯油');$('stLabel').textContent=t('Stride','体力')
 $('tips').textContent=touch?t('Left thumb to move. Drag to look.','左拇指移动 · 拖动画面转头'):t('WASD  Move   ·   Shift  Run   ·   Space  Jump   ·   C  Crouch / Cover   ·   E  Act   ·   M  Map   ·   V  View','WASD 移动　Shift 跑　空格 跳跃　C 蹲下或遮灯　E 互动　M 地图　V 视角')
 $('view').textContent=first?t('Third','第三人称'):t('First','第一人称')
}
function say(id:Cue){
 cue=id;const [lang,a,b,c]=lines[id];
 const language=lang==='el'?t('Greek','希腊语'):lang==='it'?t('Italian','意大利语'):t('Turkish','土耳其语');$('sub').hidden=false
 $('sub').children[0].textContent=language+' · '+a;$('sub').children[1].textContent=zh()?b:c
 voiceTime=clamp(a.length*.072+1.25,3.45,6.2)
 void sound.say(id).then(duration=>{if(cue===id&&duration)voiceTime=Math.max(voiceTime,duration+.3)})
}
function clearVoice(){queued=null;cue=null;voiceTime=0;$('sub').hidden=true;sound.stop()}
function resetInput(){
 keys.clear();held.clear();pressed.clear();stick.id=-1;stick.x=stick.z=0
 $('stick').querySelector('i')!.style.transform=''
 document.querySelectorAll('.pressed').forEach(n=>n.classList.remove('pressed'))
}
function change(next:typeof mode){
 mode=next;elapsed=0;modal='';msgTime=0;activity='';resetInput()
 $('front').hidden=next!=='cover';$('play').hidden=next!=='run'
 $('overlay').hidden=$('challenge').hidden=$('message').hidden=true
 $('skip').hidden=next!=='intro'&&next!=='outro'
 document.body.classList.remove('ending','busy')
 clearVoice();paintText()
 heading=0;pitch=.12;until=0;turn=new DeckTurn();drag=null
}
function begin(stage:Stage,resume=false,practice=false,restart=false){
 sound.start();r=restart&&checkpoint?Object.assign(new Run(),JSON.parse(checkpoint)):resume?saved()||new Run():new Run(stage)
 r.trial=practice||r.trial;first=false;seg=0
 stash()
 r.events.length=0;r.cue=null;r.notices.length=0
 if(!r.stage&&!resume&&!practice){change('intro');say('moon')}
 else{change('run');say(opening[r.stage])}
}
function skip(){
 if(mode==='intro'){change('run');say('task')}
 if(mode==='outro'){clearVoice();$('skip').hidden=true;popup('end')}
}
function home(){
 r=new Run();first=false;change('cover');sound.stage=0
}
const action=(k:string,txt:string)=>button(k,txt,'gold')
const takes=['name','danger','signal','vespers','alternate'] as const
let original=false
let listening=-1,listenVersion=0
function stopListening(){
 listenVersion++;listening=-1;sound.cancelPreview()
}
function audition(index:number){
 const same=index===listening
 stopListening()
 const version=listenVersion
 const status=$('listen-status')
 const select=(active:number)=>{
  listening=active
  takes.forEach((_,i)=>data('take'+i).setAttribute('aria-pressed',String(i===active)))
 }
 select(same?-1:index)
 if(same){status.textContent=t('Stopped','已停止');return}
 const take=takes[index]
 const speaker=isMusic(take)?'':hasTake(take)&&!original?'Seed · ':t('Original · ','原配音 · ')
 status.textContent=t('Loading…','载入中…')
 void sound.listen(take,()=>{
  if(version!==listenVersion)return
  select(-1)
  status.textContent=t('Finished · tap to replay','已播完，点曲目可重听')
 },original).then(playing=>{
  if(version!==listenVersion)return
  if(!playing)select(-1)
  status.textContent=playing?speaker+t('Playing · tap the same row to stop','播放中，再点一次停止'):t('Could not play. Tap to retry.','未能播放，点曲目重试。')
 })
}
function popup(id:string,n=0){
 if(modal==='audio'){stopListening();if(id!=='audio')original=false}
 modal=id;page=n;resetInput();$('overlay').hidden=!id
 document.body.classList.toggle('ending',id==='end')
 if(!id){if(mode==='run'&&cue&&voiceTime>0)$('sub').hidden=false;return}
 $('sub').hidden=true
 if(id!=='choice'&&id!=='end')clearVoice()
 let title='',body='',actions='',cap='IV　/　1453'
 const back=button('back',t('Back','返回'))
 if(id==='audio'){
  title=t('Voices of the last night','最后一夜的声音')
  cap=t('CONSTANTINOPLE　/　1453','君士坦丁堡　/　1453')
  const actors=[t('Irene','伊琳娜'),t('Watchman','守军'),t('Captain Diedo','迪耶多船长'),t('Last service · A','最后的礼拜 · A'),t('Last service · B','最后的礼拜 · B')]
  body='<div class="reel">'+takes.map((take,i)=>{
   const music=isMusic(take)
   const lang=music?(take==='vespers'?'1:16':'0:42'):(hasTake(take)&&!original?'Seed · ':'')+(take==='signal'?t('Italian','意大利语'):t('Greek','希腊语'))
   const line=music?(take==='vespers'?t('Hagia Sophia · in game','圣索菲亚 · 游戏配乐'):t('Alternate excerpt','另一版节选')):lines[take][zh()?2:3]
   return button('take'+i,'<span class="disc" aria-hidden="true"></span><span class="take"><b>'+actors[i]+'</b> <small>'+lang+'</small><span>'+line+'</span></span>','recording')
  }).join('')+'</div><small id="listen-status" role="status">'+t('Choose a track to listen','点选一段试听')+'</small>'
  const compare=original?t('Hear Seed voices','切到 Seed 配音'):t('Hear original voices','切到原配音')
  actions=(recordings.seed.length?button('compare',compare):'')+back
 }
 if(id==='pause'){
  title=pair(titles[r.stage]);cap=status()+'　'+roman[r.number-1]
  body='<p>'+t('Push the stick to the edge to run. Hold C or Crouch behind the left parapet when stones fall. Aim for the moving decks. Cover and skirt the light. The ship leaves when time expires.','摇杆推到边缘可跑。落石时靠左墙按住 C 或「蹲下」，塔内可避险。甲板边缘起跳。过小门按住遮灯绕开光斑。倒计时归零，船就会离开。')+'</p>'+
  button('lang',zh()?'English':'中文')+button('mute',sound.muted?t('Sound on','开启声音'):t('Mute','静音'))+button('map',t('Map','地图'))+button('satchel',t('Satchel','行囊'))
  actions=action('back',t('Continue','继续'))+button('retry',t('Restart leg','重试本段'))+button('home',t('Title','回到标题'))
 }
 if(id==='map'){
  const p=r.point
  title=pair(titles[r.stage]);cap=roman[r.number-1]+'　/　'+Math.round(r.d)+' m'
  body='<canvas id="atlas" width="640" height="210"></canvas><p>'+t('White · you　 Red · goal　 Teal · oil','白 · 你　红 · 目标　青 · 灯油')+'<br>'+pair([p.name,p.en])+'　'+Math.round(p.d)+' m</p>'+items(r).map(([,label],j)=>button('item'+j,label)).join('')
  actions=action('back',t('Return','返回现场'))
 }
 if(id==='satchel'){title=t('Lamp keeper’s satchel','守灯人的行囊');body=bag(r,n);actions=button('map',t('Full map','展开地图'))+action('back',t('Return','返回现场'))}
 if(id==='select'){
  title=t('Try a scene','分段试玩')
  const goals=[
   t('Light four lamps','点亮四盏灯'),t('Jump between boats','跳船送信'),t('Sing · Find two pages','接唱拾两页'),
   t('Carry water','岔路送水'),t('Wait · Signal · Jump','等人，举灯登船')]
  const row=(j:Stage,tag:string)=>button('leg'+j,'<i>'+tag+'</i>'+pair(titles[j])+'<small>'+goals[j]+'　›</small>','route')
  body='<p>'+t('Three acts. Practice leaves your story save intact.','正篇共三幕，分段试玩不会覆盖进度。')+'</p>'+story.map((j,k)=>row(j,roman[k])).join('')
  if(!story.includes(1))body+='<small class="extra">'+t('Bonus · outside the story','番外　·　独立试玩')+'</small>'+row(1,'◇')
  actions=back
 }
 if(id==='choice'){
  const [a,b,y,no]=choice(r);title=a;body='<p>'+b+'</p>'+(cue?'<small>'+lines[cue][1]+'<br>'+lines[cue][zh()?2:3]+'</small>':'')
  actions=action('yes',y)+button('no',no)
 }
 if(id==='bonus'){
  title=t('The letter arrived','信送到了')
  cap=t('The Golden Horn · Bonus','金角湾　·　番外')
  body='<p>'+(r.family?t('Maria left with her mother and the kitten.','玛丽亚抱着猫，跟母亲一起登了船。'):t('The captain lifts a red lens to the dawn.','迪耶多举起一片红玻璃，对着天边看了看。'))+'</p>'
  actions=action('home',t('Title','回到标题'))+button('retry',t('Try again','再玩一次'))
 }
 if(id==='end'){
  ;[title,body]=result(r);cap=status()+'　·　29 V 1453'
  actions=action('album',t('Afterword','幕后故事'))+button('retry',t('Retry','重试本段'))+button('home',t('Title','回到标题'))
 }
 if(id==='album'){
  ;[title,body]=album(n);cap=t('Archive','幕后故事')+'　'+(n+1)+' / 3'
  actions=button('prev','‹ '+t('Previous','上一页'))+button('next',t('Next','下一页')+' ›')+back
 }
 $('leaf').innerHTML='<div class="caption">'+cap+'</div><h2>'+title+'</h2>'+body+'<div class="actions">'+actions+'</div>'
 $('leaf').scrollTop=0
 if(id==='map')drawMap($('atlas') as HTMLCanvasElement,r,true)
}
function command(id:string){
 if(!id)return
 if(id==='lang'){selectLanguage(zh()?'en':'zh');paintText();if(cue)$('sub').children[1].textContent=lines[cue][zh()?2:3];if(r.activity)showActivity();if(modal)popup(modal,page)}
 if(id==='start')begin(0)
 if(id==='select'||id==='album'||id==='pause'||id==='map'||id==='satchel')popup(id)
 if(id==='mute'){sound.toggle();popup('pause')}
 if(id==='audio')popup('audio')
 if(modal==='audio'&&/^take[0-4]$/.test(id)&&Number(id.slice(-1))<takes.length)audition(Number(id.slice(-1)))
 if(modal==='audio'&&id==='compare'){
  const active=listening
  original=!original
  popup('audio')
  if(active>=0&&!isMusic(takes[active]))audition(active)
  else $('listen-status').textContent=original?t('Original voices','当前为原配音'):t('Seed voices','当前为 Seed 配音')
 }
 if(id==='turn'&&mode==='run'&&!modal&&r.stage===1&&!r.activity&&!r.air&&!r.near&&!r.pose&&turn.begin(heading,r.yaw)){
  heading=0;drag=null;pressed.clear()
 }
 if(id==='view'){first=!first;paintText();heading=0}
 if(id==='skip')skip()
 if(id==='resume')begin(0,true)
 if(id==='retry')begin(r.stage,!r.trial,r.trial,!r.trial)
 if(id==='home')home()
 if(id==='prev'||id==='next')popup('album',(page+(id==='prev'?2:1))%3)
 if(id.startsWith('leg'))begin(+id.slice(3) as Stage,false,true)
 if(id.startsWith('item'))popup('satchel',+id.slice(4))
 if(id==='yes'||id==='no'){clearVoice();r.choose(id==='yes');popup('')}
 if(id==='back'){if(modal==='album'&&mode==='outro')popup('end');else popup('')}
}
document.addEventListener('click',e=>{
 const target=(e.target as HTMLElement).closest<HTMLElement>('[data-do]')
 if(target)command(target.dataset.do!)
})
function pause(){
 if(mode==='intro'){skip();return}
 if(mode==='cover'&&modal){popup('');return}
 if(modal==='bonus'){home();return}
 if(mode!=='run'||r.choice)return
 if(modal)popup('')
 else popup('pause')
}
window.addEventListener('keydown',e=>{
 if(e.code==='Escape'){pause();return}
 if(mode==='intro'||mode==='outro'){if(!modal&&['Space','Enter'].includes(e.code)){e.preventDefault();skip()}return}
 if(e.code==='Enter'&&e.target instanceof HTMLButtonElement)return
 if(mode==='cover'&&!modal&&e.code==='Enter'){e.preventDefault();begin(0);return}
 if(mode!=='run'||r.choice||modal==='bonus'||e.repeat)return
 if((e.code==='KeyM'||e.code==='KeyB')){const id=e.code==='KeyM'?'map':'satchel';popup(modal===id?'':id);return}
 if(modal)return
 if(e.code==='KeyX'){command('turn');return}
 if(e.code==='KeyV'){command('view');return}
 if(['Space','ArrowUp','ArrowDown','ArrowRight','ArrowLeft','KeyE'].includes(e.code))e.preventDefault()
 keys.add(e.code)
 if(e.code==='KeyE')pressed.add('hand')
 if(e.code==='Space')pressed.add('jump')
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',resetInput)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='run'&&!modal&&!r.choice)popup('pause')})
const pad=$('stick')
function moveThumb(e:PointerEvent){
 const rect=pad.getBoundingClientRect(),x=(e.clientX-rect.left-rect.width*.5)/(.36*rect.width),z=(rect.top+rect.height*.5-e.clientY)/(.36*rect.height)
 const ratio=Math.max(1,Math.hypot(x,z));stick.x=x/ratio;stick.z=z/ratio
 pad.querySelector('i')!.style.transform='translate('+stick.x*.31*rect.width+'px,'+(-stick.z*.31*rect.height)+'px)'
}
pad.onpointerdown=e=>{e.preventDefault();stick.id=e.pointerId;pad.setPointerCapture(e.pointerId);moveThumb(e)}
pad.onpointermove=e=>{if(stick.id===e.pointerId)moveThumb(e)}
pad.onlostpointercapture=e=>{if(e.pointerId===stick.id){stick.id=-1;stick.x=stick.z=0;pad.querySelector('i')!.style.transform=''}}
for(const k of ['hand','fold','jump','challenge']){
 const el=$(k),key=k==='challenge'?'hand':k
 el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);held.add(key);pressed.add(key);el.classList.add('pressed')}
 el.onlostpointercapture=()=>{held.delete(key);el.classList.remove('pressed')}
}
let drag:PointerEvent|null=null
$('play').addEventListener('pointerdown',e=>{if(e.target===$('play')&&!r.activity&&!turn.busy){drag=e;$('play').setPointerCapture(e.pointerId)}})
$('play').addEventListener('pointermove',e=>{
 if(!drag||drag.pointerId!==e.pointerId)return
 heading=clamp(heading-(e.clientX-drag.clientX)*.005,-1.24,1.24)
 pitch=clamp(pitch+(e.clientY-drag.clientY)*.003,-1.13,.84);drag=e;until=2.8
})
$('play').addEventListener('lostpointercapture',e=>{if(e.pointerId===drag?.pointerId)drag=null})
function hud(dt:number){
 const p=r.point,a=r.nearby,dist=p.d-r.d
 const title=pair(titles[r.stage])
 $('where').textContent=(r.bonus?t('Extra','番外'):roman[r.number-1])+' · '+title+(r.trial?' ◇':'')
 $('oil').style.transform='scaleX('+r.oil/100+')';$('sta').style.transform='scaleX('+r.energy/100+')'
 const time=stamp(Math.ceil(r.left))
 if(letter!==time||!$('watch').innerHTML){$('watch').innerHTML='<small>'+t('Dawn','离天亮')+'</small>'+time;letter=time}
 $('watch').classList.toggle('late',r.left<60)
 const reverse=turn.reversed
 const onBoat=crossing(r.d,r.clock)
 const dock=r.stage===1&&onBoat>=0&&(reverse?onBoat>0&&onBoat<7:onBoat<6)&&Math.abs(deck(onBoat,r.clock)[reverse?0:1]-r.d)<3.24
 $('turn').hidden=r.stage!==1
 $('turn').classList.toggle('turning',turn.busy)
 $('turn').textContent=turn.busy?t('Turning…','转身中…'):(reverse?t('Face port','转向港口'):t('Turn back','掉头'))+(touch?'':' · X')
 const edge=r.stage===4&&r.d>165&&r.beacon
 const goal=a||p,arrow=Math.abs(goal.d-r.d)<2?(goal.x-r.x>0?'→':'←'):goal.d>r.d?'↑':'↓'
 let mission=(a?(touch?t('Act · ','互动 · '):t('E · ','E · ')):(reverse?({'↑':'↓','↓':'↑','→':'←','←':'→'}[arrow]):arrow)+' ')+pair([goal.name,goal.en])+(a?'':'　'+Math.round(r.distance(p.x,p.d))+' m')
 if(r.stage===0)mission+=r.lit<4?'  '+r.lit+'/4':'  '+r.lit+'/6'
 if(r.stage===0&&r.d>91&&r.lit<4&&!a)mission=t('↓ Light at least four lamps','↓ 返回点灯，至少四盏')+'  '+r.lit+'/6'
 if(r.stage===2&&r.rings&&!r.chosen)mission+='  '+r.pagesHeld+'/3'
 if(r.stage===1&&!r.glass&&r.kitten&&!r.family&&!a&&r.d>14)mission=reverse?t('↑ Return the kitten at 12 m','↑ 回到 12 米处，把猫还给孩子'):t('Turn back for Maria  /  ↑ Letter','掉头还猫　/　↑ 送信')
 if(r.stage===1&&!reverse&&r.d>45&&r.d<59&&!r.kitten&&!r.family&&!a)mission=t('Kitten on starboard at 54 m','54 米 · 右舷有猫叫声')
 if(r.stage===3)mission+=r.water?'  '+Math.round(r.load*100)+'%':'  '+r.cups+'/3'
 if(r.stage===3&&r.water&&r.route)mission+=t(' · Walk',' · 慢走')
 if(r.stage===3&&r.water&&r.speed>3)mission=touch?t('Ease the stick · spilling ','松一点摇杆 · 水在洒 ')+Math.round(r.load*100)+'%':t('Release Shift · spilling ','松开 Shift · 水在洒 ')+Math.round(r.load*100)+'%'
 if(r.closeToGate)mission=t('Through ','过门 ')+r.arrivals+'/3　'+(a?t('Act · Latch','互动 · 落闩'):t('← Wait by the gate','← 去门旁等候'))
 if(r.stage===4&&!r.decided&&r.d<52)mission=t('Cover · wait at the edge for darkness','按住遮灯，贴墙等光斑移开再走')+(touch?'':' · C')
 if(edge)mission=touch?t('Jump aboard','跳上船'):t('Jump aboard · Space','跳上船 · 空格')
 if(dock&&!r.air){
   const dir=reverse?-1:1,to=deck(onBoat+dir,r.clock+.89),delta=dir*(to[2]-r.x)
   const arrow=delta>1.08?'↗':delta< -1.08?'↖':'↑'
   const clear=Math.abs(to[reverse?1:0]-r.d)<5.02&&Math.abs(delta)<to[3]*.5+.48
   mission=arrow+(clear?t(' Jump now',' 现在跳')+(touch?'':' · Space'):t(' Move closer',' 靠近落点'))
 }
 $('mission').textContent=mission
 $('hand').textContent=r.activity?t('Sing','接唱'):a?.type==='lamp'?t('Light','点灯'):a?.type==='oil'?t('Fill','补油'):a?.type==='page'?t('Pick','收好'):t('Act','互动')
 $('hand').classList.toggle('hot',!!a||!!r.activity)
 $('fold').textContent=r.wall?t('Crouch','蹲下'):t('Cover','遮灯')
 $('fold').classList.toggle('hot',r.impact||r.cloak||r.wind)
 $('jump').classList.toggle('hot',dock||edge)
 $('danger').hidden=!r.impact
 if(r.impact){
  const key=touch?t('Crouch','蹲下'):'C'
  const hint=r.underRoof?t('Safe in tower','塔内安全'):r.safe?t('Stay down','保持蹲下'):
   (r.atParapet?'':t('← Left wall · ','← 靠左墙 · '))+t('Hold ','按住 ')+key
  $('danger').classList.toggle('covered',r.safe)
  $('danger').textContent=hint+'  '+r.waveTime.toFixed(1)+' s'
 }
 if(msgTime>0)msgTime-=dt
 $('message').hidden=msgTime<=0||!!r.activity
 if(activity!==(r.activity||'')){
  activity=r.activity||'';document.body.classList.toggle('busy',!!activity);$('challenge').hidden=!r.activity
  if(r.activity){showActivity();resetInput()}
 }
 if(r.activity)drawActivity(r)
 if((tick*20|0)!==((tick-dt)*20|0))drawMap(mini,r,false)
}
function arrival(stage:Stage):[string,string]{
 if(stage===2)return ['带上哨所的红玻璃，赶上最后的礼拜。','The red lens is yours. The last service begins.']
 if(stage===4)return ['天快亮了。小门还开着。','Almost dawn. Someone left the gate open.']
 return [titles[stage][0],titles[stage][1]]
}
function advance(dt:number){
 if(mode==='intro'){
  const part=Math.min(3,Math.floor(elapsed/6.3))
  if(part!==seg){seg=part;if(part===1)say('name');else if(part===2)say('task');else{change('run')}}
  return
 }
 if(mode==='outro'){if(elapsed>6.5)skip();return}
 if(mode!=='run')return
 const down=(a:string,b:string)=>Number(keys.has(a)||keys.has(b))
 const input={...rest,x:stick.x+down('KeyD','ArrowRight')-down('KeyA','ArrowLeft'),z:stick.z+down('KeyW','ArrowUp')-down('KeyS','ArrowDown'),
 fast:Math.hypot(stick.x,stick.z)>.87||keys.has('ShiftLeft')||keys.has('ShiftRight'),act:pressed.has('hand')||held.has('hand')||keys.has('KeyE'),
 jump:pressed.has('jump')||held.has('jump')||keys.has('Space'),cloak:held.has('fold')||keys.has('KeyC')}
 const turning=turn.busy,angle=turn.advance(dt)
 if(turning)Object.assign(input,rest)
 else if(turn.reversed){input.x*=-1;input.z*=-1}
 pressed.clear()
 let left=dt
 while(left>0){const h=Math.min(.016,left);r.step(h,input);left-=h;if(r.passed||r.outcome)break}
 if(turning)r.yaw=angle
 if(r.bonusDone){popup('bonus');return}
 if(r.passed){clearVoice();r.passed=false;turn=new DeckTurn();stash();resetInput();heading=0;pitch=.12;r.note(...arrival(r.stage))}
 if(r.outcome){change('outro');if(!r.trial&&r.outcome!=='late'){try{localStorage.removeItem(savedKey)}catch{}}}
 if(r.cue){
  if(cue&&voiceTime>.15&&!r.choice&&!r.outcome&&r.cue!=='danger'&&r.cue!=='oil'&&r.cue!=='echo'&&r.cue!=='signal')queued=r.cue
  else{queued=null;say(r.cue)}
  r.cue=null
 }
 if(r.notices.length){$('message').textContent=pair(r.notices);msgTime=2.2;r.notices=[]}
 for(const event of r.events){
  if(event==='rubble')world.fall(r.d+clamp(.68*r.vz,-2,2))
  if(event==='dust'){world.impact(new Vector3(r.strikeX,12.12,-r.strikeD));shake=r.safe?.1:.38}
  sound.beat(event)
 }
 r.events=[]
 if(r.choice&&!modal)popup('choice')
 hud(dt)
}
const light=new Color(1,.985,1.04)
function cameraRig(dt:number){
 const wide=camera.aspect>1
 const nave=r.stage===2&&mode==='run'&&!first
 const lens=nave?(wide?72:79):(wide?58:70)
 if(camera.fov!==lens){camera.fov=lens;camera.updateProjectionMatrix()}
 if(mode==='cover'){
  const a=.22*Math.sin(tick*.18)
  camera.position.set(wide?.79:.34,wide?13.33:13.51,-r.d+(wide?1.78:2.16)+a*.32)
  camAim.set(wide?-3.48:-.44,wide?13.03:11.55,-r.d-2.4)
 }else if(mode==='intro'){
  const q=elapsed%6.3/6.3
  if(seg===0){
   camera.position.set(10+q*4,27-q*4,-6-13*q)
   camAim.set(38,15,-84)
  }else if(seg===1){
   camera.position.set(.77-.34*q,13.29,-1.23+.3*q)
   camAim.set(-.16,13.19,-3.05)
  }else{
   camera.position.set(-1.3-1.7*q,23.6-2.9*q,-41-q*10)
   camAim.set(-28,6.92,-68-5*q)
  }
 }else if(mode==='outro'&&r.outcome!=='late'){
   const z=-r.d-city.sail
   camera.position.set(.8-Math.sin(elapsed*.38)*1.37,13.78+elapsed*.084,z-(wide?4.73:Math.max(7.6,4.65/camera.aspect))-Math.min(1,elapsed*.16))
   camAim.set(.39,wide?12.88:12.7,z+.5)
 }else{
   const d=r.d,y=12+r.h-(first&&r.wall?.52*world.irene.bend:0)
   const towerDistance=Math.min(...[28,78,128].map(v=>Math.abs(d-v-1.85)))
   const transit=r.wall?1-MathUtils.smoothstep(towerDistance,7.8,10.5):0
   until-=dt
   if(until<0&&!drag&&r.speed>.25){heading*=Math.exp(-3*dt);pitch=MathUtils.lerp(pitch,.1,1-Math.exp(-2*dt))}
   const f=first&&mode==='run',rot=heading+turn.angle,back=f?0:r.activity==='chant'?5.1:nave?6.14:4.65-1.04*transit
   // Clear the rail lamps when the camera swings across the deck.
   const arc=r.stage===1&&!f?Math.sin(turn.angle)**2:0
   const xBound=nave?8.56:r.wall?first?1.95:1.11+.46*Math.abs(Math.sin(rot)):r.stage===4?3.3:r.stage===1?5.5:5.86
   const px=clamp(r.x+Math.sin(rot)*(back-1.62*arc),-xBound,xBound)
   const overhead=r.wall?Math.abs(Math.sin(rot))*(1-transit):0
   const lookout=MathUtils.smoothstep(overhead,.51,.93)*Math.max(0,Math.sin(rot))
   const high=f?1.51:nave?2.72+pitch*.75:r.stage===1?3.58+.39*arc:MathUtils.lerp(2.74+Math.max(-.37,pitch)*2+overhead*5.38+lookout*8.65,2.56,transit)
   camPos.set(px,Math.min(y+high,transit>.96?15.58:33),-d+Math.cos(rot)*back)
   camera.position.copy(camPos)
   const diff=f?0:nave?2.04:r.stage===1?-.96-1.55*arc:r.wall?-.33-.26*transit-overhead*.83:-.23
   camAim.set(r.x-Math.sin(rot)*6,y+(f?1.44:1.26)+diff-pitch*(f?6:2)+(r.activity==='chant'?3.5:0),-d-Math.cos(rot)*5.2)
   if(!f&&r.wall){
     const view=MathUtils.smoothstep(overhead,.4,.9)
     camAim.lerp(new Vector3(r.x-Math.sin(rot)*(19+10*lookout),8.8,-d-Math.cos(rot)*(21+9*lookout)),view)
   }
   if(shake>0&&!reduced)camera.position.y+=Math.sin(tick*52)*shake*.16
 }
 if(nave&&!r.activity&&!drag&&until<=0){
  // A shallow upward sweep at the crossing keeps the floor and nearby
  // objects in view when the player is steering toward a book.
  camAim.y+=.69*(1-MathUtils.smoothstep(Math.abs(r.d-25),2,11))
  // Walk in beneath the drum, then bring the aisle back into view.
  const tilt=(1-MathUtils.smoothstep(r.d,3,13))*(1-MathUtils.smoothstep(r.temp,1.95,4.45))
  camAim.y+=tilt*4.79
  camera.position.y-=tilt*.62
 }
 camera.lookAt(camAim)
}
const pi=Math.PI
function frame(now:number){
 const dt=modal||document.hidden?0:Math.min(.1,Math.max(.001,(now-last)*.001));last=now
 if(dt>0){
  tick+=dt;elapsed+=dt;shake=Math.max(0,shake-dt)
  if(voiceTime>0&&(voiceTime-=dt)<=0){const next=queued;clearVoice();if(next)say(next)}
  advance(dt)
 }
 const speed=r.outcome?0:r.speed
 if(mode==='cover'){r.d=9.1;r.x=.13;r.yaw=camera.aspect>1?3.23:3.22}
 city.render(r,tick,dt,mode==='intro'&&seg!==1||first&&mode==='run')
 if(mode==='intro'&&seg===1){
   world.irene.rotation.y=3.41
   world.irene.wick.getWorldPosition(world.ireneHalo.position)
   world.ireneLight.pos.copy(world.ireneHalo.position)
   world.ireneLight.pos.z+=.2;world.ireneLight.pos.y+=.28
   world.ireneLight.intensity=.79
 }
 cameraRig(dt)
 city.pointer.quaternion.copy(camera.quaternion)
 if(mode!=='run'||r.activity||r.choice)city.pointer.visible=false
 if(mode==='cover'){
  world.ireneLight.intensity=.82
  world.ireneLight.pos.z+=.23
  world.ireneLight.pos.y+=.22
 }
 world.update(dt,tick,camera.position,camera.quaternion)
 sound.stage=r.stage
 sound.quiet=r.stage===4&&!r.decided&&r.d>47
 sound.answering=!!r.activity
 sound.scene(mode!=='cover',mode==='run'&&r.stage===2,!!modal&&modal!=='choice'||document.hidden)
 if(dt>0&&mode!=='cover')sound.update(dt,Math.min(...world.fires.map(l=>l.pos.distanceTo(camera.position))),speed,speed>3)
 if(quick)renderer.render(world.scene,camera)
 else ink.render(renderer,world.scene,{camera,fogDensity:world.fog.density,whiteout:0,saturation:1.06,twilightTint:light,time:tick})
 requestAnimationFrame(frame)
}
home()
if(import.meta.env.DEV){
 Object.assign(window,{lamp:{world,city,camera,renderer,sound,begin,command,get r(){return r},get mode(){return mode},get modal(){return modal},get elapsed(){return elapsed},end:(late:boolean)=>r.end(late)}})
}
frame(performance.now())
$('arrival')?.remove()
