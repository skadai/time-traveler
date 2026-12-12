import { light } from '../winter/light'
import { loadModels } from '../winter/assets'
import { district } from '../winter/district'
import { courier } from '../winter/courier'
import { contact, paper } from './finish'
import { Group, Vector3 } from 'three'
import { createScene } from '../core/scene'
import { language, selectLanguage, restoreLanguage, t } from '../core/language'
import { mountedView } from './bridle'
import { makeCity } from './city'
import { drawSatchel, ridingCue, passage } from './satchel'
import { TOTAL_MOMENTS, arrivalState, opportunity, reachPose, Ride,clamp,deadline,events,gate,heading,items,length,road,stages,type Coat,type Cue } from './ride'
import { choice,lines,letter,titles,beat,beats,asTime,type Line } from './text'
import { Sound } from './sound'
import { ClimaxController, deriveArrival, previewArrivalFor, renderCinemaOverlay, renderEpilogue, type ClimaxBranch, type SquareArrival } from './climax'
import './style.css'
import { booksButton, openBooks } from './books'
import { thumbControls } from '../core/thumb'
import '../winter/interface.css'

const $=(id:string)=>document.getElementById(id)!
const canvas=$('city') as HTMLCanvasElement
const {renderer,scene,camera}=createScene(canvas)
const asset=await loadModels().catch(err=>{
  document.querySelector('#arrival')?.remove()
  $('interface').inert=false
  $('panel').textContent='Unable to open the winter models. Please use a recent browser. / 无法打开冬晨模型，请用新版浏览器。'
  throw err
})
const pipeline=light(scene,renderer)
const city=makeCity(scene,district(asset))
paper()
const audio=new Sound()
const climax=new ClimaxController()
let lastBeatKey='',lastCinemaKey=''
let actualArrival:SquareArrival|null=null
let actualGate: typeof run.s | null=null, isPreviewBranch=false
const album=new Set<number>()
try{
  const old=JSON.parse(localStorage.getItem('pardon-album')||'[]')
  for(const n of old)if(Number.isInteger(n)&&n>=0&&n<TOTAL_MOMENTS)album.add(n)
}catch{}
const riders={black:courier(asset('Mantle'),'black'),grey:courier(asset('Mantle'),'grey')}
const shadow=contact()
shadow.scale.set(1.88,4.12,1)
const reins={black:mountedView(camera,false),grey:mountedView(camera,true)}
const mount=new Group()
mount.add(riders.black.root,riders.grey.root)
scene.add(mount,shadow)
let menu:'home'|'intro'|'guide'|'pause'|''='home'
let coat:Coat='black'
let run=new Ride(coat,notify)
let lastScreen='',before=0,clock=0,toastTime=0,acc=0
let introAt=0
let intro:Line='N01'
let reach=false, practice=false
const pointer=new Vector3()
let introStep=0,first=false,comfortable=false,view=58
let gaze=-1,held=0,drift=0,hop=false,sealCall=false
const keys=new Set<string>()
const fingers=new Map<number,string>()
const touch=()=>document.documentElement.classList.contains('touch')
if(navigator.maxTouchPoints>0||matchMedia('(any-pointer:coarse)').matches)document.documentElement.classList.add('touch')
restoreLanguage()
const thumbs=thumbControls({
  ski:false,jump:()=>{hop=true},reach:()=>{reach=true},
  pause:paused=>{if(paused?menu==='':menu==='pause')togglePause()},
  pages:bag=>{
    const s=run.s
    if(!bag)return [
      {title:t('The courier','信使手记'),body:t('Steer with the left stick. Push up to gallop, pull down to slow or stop. Aim for the final eight seconds.','左手拨动摇杆转向，上推疾驰，下拉减速直到停马。在最后八秒内抵达校场。')},
      {title:t('Along the road','沿途伸手'),body:t('Ride close and tap Reach when it lights up. Helping someone can earn a witness at the gate.','贴近学徒或洗衣筐，右手点亮起的动作键。你帮过的人可以在岗哨替你作证。'),icon:'hand'},
      {title:t('The checkpoint','火漆与岗哨'),body:t('If the order falls, ride over it. Without it, keep left to pay, right for a witness or straight to rush through.','密令落地后，骑过信封即可捡回。丢令时靠左付银币、靠右找人证、直行强闯。'),icon:'seal'},
      ...s.cards.filter(n=>n<TOTAL_MOMENTS).map(n=>({title:titles()[n],body:letter()[n]}))
    ]
    return [
      {icon:'seal',title:t('Order','赦免令'),body:({intact:t('Secure','完好'),loose:t('Strap loose','封袋松动'),dropped:t('On the road','落在路上'),lost:t('Lost','已遗失')})[s.seal]},
      {icon:'bag',title:t('Silver','银币')+' × '+s.coins,body:(s.boy||s.basket)?t('A witness will help you.','有人愿意替你作证。'):t('No witness yet.','尚无人证。')},
      {icon:'watch',title:t('Waterloo watch','滑铁卢怀表'),body:run.usedWatch?t('Already used','已经使用'):t('Rewind up to 10 seconds once per ride.','每局可用一次，最多倒转 10 秒。'),action:t('Rewind','倒转'),use:run.usedWatch||!run.history.length?undefined:()=>act('watch')}
    ]
  }
})
function thumbState(){
  const s=run.s,near=opportunity(s)
  thumbs.update(!menu&&s.mode==='ride',!near||s.seal==='dropped'?'':s.grasp?t('Ready','已伸手'):near.id==='boy'?t('Help','拉住'):near.id==='basket'?t('Catch','接筐'):t('Take','接过'))
}
function notify(text:string,cue?:Cue){
  if(cue)audio.cue(cue)
  if(text){$('toast').textContent=text;toastTime=2.45}
}
function button(action:string,text:string,cls='',disabled=false){
  return '<button type="button" data-do="'+action+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+text+'</button>'
}
function resetInput(){
  thumbs.reset();keys.clear();fingers.clear();hop=false;reach=false;drift=0;gaze=-1;held=0
}
function home(){
  practice=false
  audio.stop()
  climax.stop();city.squareRig.resetClimaxVisual();lastBeatKey='';lastCinemaKey=''
  actualArrival=null;actualGate=null;isPreviewBranch=false
  run=new Ride(coat,notify);menu='home';sealCall=false
  renderUI()
}
function start(){
  practice=false
  audio.start()
  climax.stop();city.squareRig.resetClimaxVisual();lastBeatKey='';lastCinemaKey=''
  actualArrival=null;actualGate=null;isPreviewBranch=false
  run=new Ride(coat,notify)
  introStep=0;intro='N01';menu='intro'
  audio.speak(intro);introAt=audio.ctx!.currentTime;renderUI()
}
// Play short sections of the real route. These rides never write to the album.
function section(index:number){
  const spots=[80,386,456,882]
  if(!Number.isInteger(index)||!spots[index])return
  audio.stop();audio.start();climax.stop();city.squareRig.resetClimaxVisual();lastBeatKey='';lastCinemaKey='';actualArrival=null;actualGate=null;isPreviewBranch=false;practice=true;sealCall=false;menu=''
  run=new Ride(coat,notify)
  const s=run.s,d=spots[index]
  Object.assign(s,{d,v:10,clock:d/11,stage:[0,2,2,4][index],next:[0,2,3,4][index],
    ice:index>0,boy:index===3,basket:index===2,coins:index===3?1:0,
    x:index===2?2.7:0,seal:['intact','intact','loose','lost'][index]})
  run.checkpoint={...s,used:[],cards:[]}
  renderUI()
}
function advanceIntro(){
  introStep++
  if(introStep>=3){audio.stop();menu='';sealCall=false}
  else {intro=introStep===1?'C01':'C02';audio.speak(intro);introAt=audio.ctx!.currentTime}
  renderUI()
}
function togglePause(){
  if(menu==='pause'){menu='';audio.start()}
  else if(!menu&&['ride','witness'].includes(run.s.mode)){menu='pause';audio.pause()}
  else return
  renderUI()
}
function captureHeroFrame(){
  try{
    pipeline.render(length,camera,clock,false)
    const srcW=canvas.width,srcH=canvas.height
    if(!srcW||!srcH)return ''
    const outW=960,outH=600
    const targetRatio=outW/outH
    const srcRatio=srcW/srcH
    let sx=0,sy=0,sw=srcW,sh=srcH
    if(srcRatio>targetRatio){sw=Math.round(srcH*targetRatio);sx=Math.round((srcW-sw)/2)}
    else{sh=Math.round(srcW/targetRatio);sy=Math.round((srcH-sh)/2)}
    const off=document.createElement('canvas')
    off.width=outW;off.height=outH
    const ctx=off.getContext('2d')
    if(!ctx)return ''
    ctx.drawImage(canvas,sx,sy,sw,sh,0,0,outW,outH)
    return off.toDataURL('image/jpeg',.91)
  }catch{return ''}
}
function enterClimax(branch?:ClimaxBranch){
  menu=''
  audio.start()
  audio.stop()
  const explicit=arrivalState(run.s)
  if(!branch&&!actualArrival){
    actualArrival=deriveArrival(run.s,explicit)
    actualGate={...run.s}
  }
  isPreviewBranch=Boolean(branch)
  run.s.d=length
  run.s.v=0
  run.s.mode='witness'
  const arrival=branch?previewArrivalFor(branch,run.s):deriveArrival(run.s,explicit)
  climax.start(arrival,branch)
  lastBeatKey='';lastCinemaKey=''
  renderUI()
}
function triggerBeatCue(){
  const b=climax.current()
  if(!b)return
  const key=`${climax.branch}:${climax.index}`
  if(key===lastBeatKey)return
  lastBeatKey=key
  if(b.cue==='stopDrums'){audio.stop();audio.cue('bell')}
  else if(b.cue==='exhale')audio.exhale()
  else if(b.cue==='gunshot')audio.gunshot()
  else if(b.cue==='volley'){audio.gunshot();setTimeout(()=>audio.tone(540,180,.9,.16,0,true),240)}
  else if(b.cue==='voiceN03')audio.speak('N03')
  else if(b.cue==='voiceN02')audio.speak('N02')
}
function completeClimax(){
  climax.ensureHero(captureHeroFrame,true)
  climax.stop()
  if(!practice){
    run.s.cards.forEach(id=>album.add(id))
    try{localStorage.setItem('pardon-album',JSON.stringify([...album]))}catch{}
  }
  run.s.mode='result'
  lastCinemaKey=''
  renderUI()
}
function result(){
  return renderEpilogue(climax,run.s,album,audio.canReplay,passage(actualGate ?? run.s),practice,actualArrival,isPreviewBranch)
}
function renderUI(){
  const s=run.s
  const screen=menu||(climax.active?'climax':s.mode==='result'?'epilogue':s.mode)
  lastScreen=screen
  resetInput()
  document.body.className=screen
  thumbState()
  document.title=t('The Pardon','赦免令')
  document.documentElement.lang=t('en','zh-CN')
  $('recover').hidden=true
  $('hud').hidden=screen!=='ride'
  const lang=(['home','pause','epilogue','late','guide','early'].includes(screen)?'<a class="back-archive" href="/#pardon">‹ '+t('Chapters','章节')+'</a>':'')+button('lang',t('中文','English'))
  $('tools').innerHTML=(screen==='home'?button('listen',audio.volume?t('Test sound','试听'):t('Unmute','开启声音')):'')+lang+(screen==='ride'?button('pause',t('Pause','暂停')):'')
  $('markers').replaceChildren();$('pad').replaceChildren()
  $('toast').textContent='';$('prompt').textContent=''
  let html=''
  if(screen==='home'){
    html='<div class="title"><div class="kicker">'+t('Chapter II','第二章')+'</div><h1>'+document.title+'</h1><div class="place">'+t('Saint Petersburg · Winter 1849','彼得堡 · 1849 年冬')+'</div><p>'+t('Carry a sealed reprieve through the waking city. Enter the square on the final drum roll.','穿过初醒的彼得堡，把密封的赦免令送到校场。听准最后一阵鼓声，再纵马入场。')+'</p><div class="options">'+
      button('black',t('Black horse','黑马')+'<small>'+t('Faster gallop','疾驰更快')+'</small>',coat==='black'?'selected':'')+
      button('grey',t('Grey horse','灰马')+'<small>'+t('Steadier on ice','耐力好，冰面更稳')+'</small>',coat==='grey'?'selected':'')+'</div><div class="row">'+button('start',t('Take the order →','领取密令 →'),'main')+button('guide',t('How to ride','骑行指南'))+'</div>'+
      '<div class="samples"><small>'+t('Try a scene','片段试骑')+'</small>'+[t('Rescue','救人'),t('Basket','拦筐'),t('Lost order','捡令'),t('Gate','岗哨')].map((title,i)=>button('demo'+i,title)).join('')+'</div>'+booksButton()+'</div>'
  }else if(screen==='pause'||screen==='guide'){
    html='<div class="sheet"><div class="kicker">'+t('The Pardon','赦免令')+'</div><h2>'+t('How to ride','骑行指南')+'</h2><p>'+
      (touch()?t('Move the stick to steer, push up to gallop, pull down to brake. Tap Jump for obstacles. Use the hand when it lights up.','摇杆左右转向，上推疾驰，下拉勒马。点跳跃越过木料和裂纹。靠近孩子或筐时，点亮起的手掌。'):t('A / D to steer, W to gallop, S to stop. Space jumps logs and cracks. Press E to reach as you approach. R rewinds once. Esc pauses.','A / D 转向，W 疾驰，S 勒马。空格跳过木料和裂纹。靠近孩子或筐时按 E 伸手，R 倒转一次，Esc 暂停。'))+
      '</p><p>'+t('Trot to recover stamina. Find horseshoes and hot drinks. Brake in the last 68 m to sync with the drums, then release on cue.','小跑、马蹄铁和热饮可以恢复体力。最后 68 米按住勒马对准鼓点，看到提示后松开。')+'</p>'+
      '<p>'+t('Two impacts can shake the order loose. Ride over it to recover it. Without it, steer left to pay a rouble, right for a witness, or straight to force through.','两次撞击会让封袋掉落，骑过去捡回。若丢失，岗哨靠左交银币，靠右请曾帮过的人作证，直行强闯。')+'</p>'+
      '<label>'+t('Volume','音量')+'<input id="volume" type="range" min="0" max="100" value="'+audio.volume*100+'"></label>'+'<label>'+t(touch()?'Camera':'Camera (V)','视角')+button('view',first?t('First person','第一人称'):t('Third person','第三人称'))+'</label>'+
      '<label>'+t('Camera motion','镜头晃动')+'<input type="checkbox" id="motion" '+(!comfortable?'checked':'')+'></label><label>'+t('Field of view','视野')+'<input type="range" id="fov" min="50" max="80" value="'+view+'"></label>'+
      '<label>'+t('Graphics','画质')+'<select id="quality">'+['low','medium','high'].map((q,i)=>'<option value="'+q+'" '+(pipeline.getQuality()===q?'selected':'')+'>'+[t('Low','低'),t('Medium','中'),t('High','高')][i]+'</option>').join('')+'</select></label><div class="row">'+button('back',screen==='pause'?t('Resume','继续'):t('Back','返回'),'main')+(screen==='pause'?button('home',t('Restart','重选坐骑')):'')+'</div></div>'
  }else if(screen==='intro'){
    $('tools').innerHTML+=button('skip',t('Skip','跳过'))
    html='<div class="film"><div id="translation">'+lines()[intro]+'</div>'+button('next',introStep===2?t('Ride out  ›','出发  ›'):t('Next  ›','下一幕  ›'))+'</div>'
  }else if(screen==='choice'){
    const [title,body,...options]=choice(events[s.next][1],s)
    html='<div class="sheet"><div class="kicker">'+stages()[s.stage]+' · '+asTime(deadline-s.clock)+'</div><h2>'+title+'</h2><p>'+body+'</p><div class="stack">'+options.map((opt,i)=>button('opt'+i,opt,i?'':'main',i===2&&!s.boy)).join('')+'</div></div>'
  }else if(screen==='late'){
    html='<div class="sheet"><div class="kicker">'+t('The parade ground','谢苗诺夫校场')+'</div><h2>'+t('The drums have stopped','鼓声已停')+'</h2><p>'+t('You missed the final drum roll. Rewind to the last checkpoint, or witness what followed in the square.','你错过了最后一声鼓点。你可以从最近的存档点重试，也可以走进校场见证随后的结局。')+'</p><div class="row">'+button('retry',t('From checkpoint','从存档点重试'),'main')+button('witness-late',t('Witness the silence','见证结局'))+button('home',t('New ride','重新出发'))+'</div></div>'
  }else if(screen==='climax'){
    html=renderCinemaOverlay(climax)
  }else if(screen==='epilogue'){
    html=result()
  }else if(screen==='ride') {
    $('pad').innerHTML=button('watch','↶ 10')+button('push',t('Gallop','疾驰'))+button('brake',t('Brake','勒马'))+button('jump',t('Jump','跳跃'))
  }
  $('panel').innerHTML=html
  $('panel').scrollTop=0
}
function pick(i:number){
  run.choice(i)
  if(run.s.mode==='choice')return
  const message=$('toast').textContent
  renderUI()
  if(message)notify(message)
}
function act(id:string){
  if(menu==='home'&&id.startsWith('demo'))return section(Number(id.slice(4)))
  if(id==='lang'){
    selectLanguage(language==='en'?'zh':'en')
    climax.refreshLanguage()
    lastCinemaKey=''
    renderUI()
  }
  if(id==='grey'||id==='black'){coat=id;home()}
  if(id==='books'){openBooks();return}
  if(id==='guide'){menu='guide';renderUI()}
  if(id==='back'){if(menu==='pause')togglePause();else home()}
  if(id==='listen'){
    if(audio.volume===0){audio.setVolume(.82);renderUI()}
    audio.start(true)
    for(const [i,hz] of [523,659,784].entries())audio.tone(hz,hz,.42,.14,i*.12)
  }
  if(id==='start')start()
  if(id==='next')advanceIntro()
  if(id==='skip'){introStep=2;advanceIntro()}
  if(id==='pause')togglePause()
  if(id==='home'){audio.start();home()}
  if(id==='view'){first=!first;renderUI()}
  if(id==='retry'){run.retry();climax.stop();city.squareRig.resetClimaxVisual();actualArrival=null;actualGate=null;isPreviewBranch=false;audio.stop();sealCall=false;renderUI()}
  if(id==='admit'){enterClimax('early')}
  if(id==='witness-late'){enterClimax()}
  if(id==='finish')completeClimax()
  if(id==='climax-next'&&climax.active){
    climax.ensureHero(captureHeroFrame)
    if(climax.advance()==='done')completeClimax()
    else{lastCinemaKey='';renderUI()}
  }
  if(id.startsWith('climax-opt:')&&climax.active){
    climax.ensureHero(captureHeroFrame)
    if(climax.choose(id.slice(11))==='done')completeClimax()
    else{lastCinemaKey='';renderUI()}
  }
  if(id.startsWith('preview:')){
    enterClimax(id.slice(8) as ClimaxBranch)
  }
  if(id==='save-hero'&&climax.heroImage){
    const a=document.createElement('a')
    a.href=climax.heroImage
    a.download=`1849-semyonovsky-square-${climax.branch}.jpg`
    a.click()
  }
  if(id==='replay')audio.speak('N03')
  if(id==='watch'&&!run.usedWatch&&run.history.length){run.rewind();audio.stop();sealCall=run.s.d>gate-50}
  if(id.startsWith('opt'))pick(Number(id.slice(3)))
}
const action=(e:Event)=>(e.target as Element)?.closest<HTMLButtonElement>('button')?.dataset.do
document.addEventListener('click',e=>{
  const a=action(e)
  if(a){act(a);return}
  if(climax.active&&climax.canAdvance()&&(e.target as Element)?.closest('#panel'))act('climax-next')
})
document.addEventListener('input',e=>{
  const el=e.target as HTMLInputElement
  if(el.id==='volume')audio.setVolume(+el.value/100)
  if(el.id==='motion')comfortable=!el.checked
  if(el.id==='fov')view=+el.value
  if(el.id==='quality')pipeline.setQuality(el.value as 'low'|'medium'|'high')
})
const down=(...codes:string[])=>codes.some(c=>keys.has(c)||(c==='push'&&thumbs.axis.push)||(c==='brake'&&thumbs.axis.brake)||[...fingers.values()].includes(c))
window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return
  const k=e.code
  if(k==='Escape'&&!e.repeat){togglePause();return}
  if(menu)return
  if(climax.active){
    const b=climax.current()
    if(b?.options&&/^Digit[12]$/.test(k)&&!e.repeat){
      const idx=+k.slice(-1)-1
      if(b.options[idx])act('climax-opt:'+b.options[idx].id)
      return
    }
    if((k==='Space'||k==='Enter')&&!e.repeat&&climax.canAdvance()){
      e.preventDefault();act('climax-next')
    }
    return
  }
  if(run.s.mode==='choice'&&/^Digit[123]$/.test(k)&&!e.repeat){
    const i=+k.slice(-1)-1
    if(i<2||events[run.s.next][1]==='march')pick(i)
    return
  }
  if(run.s.mode!=='ride')return
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k))e.preventDefault()
  keys.add(k)
  if(e.repeat)return
  if(k==='KeyE'||(k==='Space'&&opportunity(run.s)&&run.s.seal!=='dropped'))reach=true
  else if(k==='Space')hop=true
  if(k==='KeyV')first=!first
  if(k==='KeyR')act('watch')
})
window.addEventListener('keyup',e=>keys.delete(e.code))
let drag=-1,origin=0
document.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch')document.documentElement.classList.add('touch')
  if(menu)return
  if(e.target===$('prompt')&&opportunity(run.s)){reach=true;return}
  const a=action(e)
  if(a){
    if(a.startsWith('gaze')){gaze=+a.slice(4);held=0}
    if(a==='jump')hop=true
    fingers.set(e.pointerId,a)
  }else if(e.target===canvas){drag=e.pointerId;origin=e.clientX;canvas.setPointerCapture(drag)}
})
window.addEventListener('pointermove',e=>{if(e.pointerId===drag)drift=clamp((e.clientX-origin)/63,-1,1)})
function release(e:PointerEvent){
  if(fingers.get(e.pointerId)?.startsWith('gaze')){gaze=-1;held=0}
  if(e.pointerId===drag){drag=-1;drift=0}
  fingers.delete(e.pointerId)
}
window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release)
window.addEventListener('blur',()=>{if(!menu)togglePause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!menu)togglePause()})
function shotTime(){return (audio.ctx?.currentTime??0)-introAt}
function updateCamera(dt:number){
  const s=run.s,d=s.d
  const home=menu==='home'||menu==='guide'||menu==='intro',end=d>=length
  const x=road(d)+s.x,turn=s.vx/6.5
  const deciding=s.mode==='choice'
  const portrait=camera.aspect<.89
  const h=heading(d)
  const yaw=home?-2.02:h+turn*.23
  mount.rotation.y=-yaw;mount.position.set(x,s.y+.025,-d)
  shadow.position.set(x,.068,-d);shadow.rotation.z=-yaw;shadow.scale.set(1.94+s.y*.19,4.21+s.y*.25,1)
  for(const key of ['black','grey'] as const)riders[key].root.visible=key===coat
  riders[coat].update(dt,s.v,turn,s.y/1.31,1-s.stamina/100,reachPose(s),arrivalState(s).seal==='intact')
  mount.visible=(!first||home)&&!end&&!deciding
  shadow.visible=mount.visible
  camera.fov=home?(portrait?59:49):end?(portrait?76:54):view+(comfortable?0:Math.max(0,s.v-10)*1.1)
  camera.updateProjectionMatrix()
  const speaking=menu==='intro'&&introStep>0
  if(menu==='intro'&&!speaking){
    const elapsed=shotTime()
    mount.visible=shadow.visible=false
    camera.fov=portrait?61:44
    if(elapsed<3.45){
      camera.position.set(-18+elapsed*1.88,18.9-elapsed*.76,-147-elapsed*2.4)
      camera.lookAt(road(201)-47,17.6,-202)
    }else if(elapsed<7.14){
      const t=elapsed-3.45
      camera.position.set(road(167)-18+t*.82,2.69+t*.45,-171-t*4.1)
      camera.lookAt(road(222)-22+t*1.5,6.6,-222)
    }else{
      const t=elapsed-7.14
      camera.position.set(-9+t*1.15,7.9-t*.93,10-t*2.8)
      camera.lookAt(7,11-t*.75,-32)
    }
    camera.updateProjectionMatrix()
    $('translation').textContent=elapsed<5.56?t('Saint Petersburg. December 1849.','1849 年 12 月，彼得堡。'):t('A sealed order, and a city waking under snow.','一封密令，一座刚从雪中醒来的城。')
  }else if(speaking){
    const speaker=road(6)+(introStep===1?-1.02:1.02)
    camera.position.set(speaker+(introStep===1?.42:-.42),1.52,portrait?-2.68:-3.25)
    camera.lookAt(speaker-(portrait?.06:.13),portrait?1.15:1.22,-6)
    mount.visible=shadow.visible=false
  }else if(home){
    camera.position.set(portrait?.6:-2.05,portrait?2:1.37,portrait?6.6:5.15)
    camera.lookAt(portrait?0:-1.99,portrait?-.1:1.5,0)
  }else if(deciding){
    const [at,key]=events[s.next]
    const dist=key==='march'?11:key==='boy'?6:5
    const side=key==='woman'?-2.3:key==='basket'?2.69:key==='boy'?1.11:key==='march'?-2.1:0
    const z=at+dist
    const focus=road(z)+side
    const back=portrait?(key==='march'?9.5:key==='basket'?6.2:4.6):key==='march'?7.2:key==='river'?5:key==='basket'?4.72:key==='boy'?3:2.55
    camera.position.set(focus+(key==='boy'?-1.1:key==='basket'?.2:.82),key==='march'?2.36:key==='boy'?1.05:1.52,-z+back)
    camera.lookAt(focus-(portrait?0:back*.43),portrait?(key==='march'?-1.61:-.59):key==='boy'?.53:key==='woman'?1.02:.91,-z)
  }else if(end){
    camera.position.set(road(length),3.16,-d+(portrait?8:-1.6))
    camera.lookAt(road(length+14),2.6,-d-15)
  }else{
    const bob=comfortable?0:Math.sin(clock*11)*Math.min(1,s.v/10)*.047
    const back=first?-.54:portrait?7.5:6.36
    camera.position.set(x-Math.sin(h)*back+(first||portrait?0:1.32), (first?2.46:3.06)+s.y*.78+bob,-d+Math.cos(h)*back)
    camera.lookAt(road(d+12)+s.x*.8+turn*.52,first?1.91:1.35,-d-12)
  }
  for(const k of ['black','grey'] as const)reins[k].root.visible=!speaking&&first&&!home&&!end&&!deciding&&coat===k
  if(reins[coat].root.visible)reins[coat].update(s,dt,down('KeyS','ArrowDown','brake'),!comfortable)
  camera.updateMatrixWorld()
}
function hint(){
  const s=run.s
  const brake=touch()?t('Pull down','下拉勒马'):'S',jump=touch()?t('Jump','跳跃'):t('Space','空格')
  if(s.mode==='witness')return t('Hold each numbered point to capture a moment','按住数字，收集瞬间')
  const interaction=ridingCue(s,touch(),run.usedWatch)
  if(interaction)return interaction
  if(s.d>length-68&&s.v<.2&&s.clock<deadline-9.5)return t('Matching the drums…','听鼓点…')
  if(s.d>length-68)return s.clock<deadline-9.5?brake+t(' · Hold to sync with the drums',' · 按住对准鼓点'):t('Release and ride!','松开勒马，冲进校场！')
  if(s.d<17)return touch()?t('Steer to the horseshoe →','拨动摇杆，接住马蹄铁 →'):t('A / D · Steer towards the horseshoe →','A / D 转向，接住马蹄铁 →')
  if(s.d>282&&s.d<330)return t('Canal ahead · Ice or embankment?','前方运河 · 上冰还是走岸？')
  if(s.d>677&&s.d<710)return t('Make way for the procession','前面是送葬队伍')


  if(s.stun>0)return t('Regaining balance','重新稳住坐骑')
  const i=items.find(i=>i.d>=s.d-1&&i.d<s.d+42&&!s.used.includes(i.d)&&(!['fish','crack'].includes(i.k)||s.ice))
  if(i){
    const side=i.x-s.x>1?' →':i.x-s.x< -1?' ←':''
    if(i.k==='log')return jump+(i.d-s.d<s.v*.79?t(' · Jump now!',' · 现在跳！'):t(' · Logs ahead',' · 准备跳木料'))
    if(i.k==='crack')return (i.d-s.d<s.v*.79?jump+t(' · Jump now!',' · 现在跳！'):t('Thin ice · Jump or turn','薄冰 · 跳跃或绕开'))
    if(i.k==='shoe'||i.k==='tea')return t('Restore stamina','恢复体力')+side
    if(i.k==='fish')return t('A shadow under the ice','冰下有鱼影')+side
    if(i.k==='student')return t('A student waves','学生向你招手')+side
    if(i.k==='coin')return t('Silver rouble','银卢布')+side
    return (i.k==='sledge'?t('Avoid the sledge','绕开雪橇'):t('Pedestrian crossing','行人穿行'))
  }
  if(s.d<34)return touch()?t('Push the stick up to gallop','上推摇杆疾驰'):t('W to gallop · S to brake','W 疾驰 · S 勒马')
  if(s.d<80)return touch()?t('Push the stick up to gallop','上推摇杆疾驰'):t('W to gallop · S to brake','W 疾驰 · S 勒马')
  if(s.d>154&&s.d<225)return touch()?t('Notes · Pack · Rewind','资料 · 行囊 · 怀表倒转'):t('R · Rewind once per ride','R · 每局可倒转一次')
  if(s.d>225&&s.d<266)return t('Follow the river','沿河前进')
  return s.tired?t('Trot to recover','小跑恢复体力'):''
}
function hud(dt:number){
  const s=run.s,w=s.mode==='witness'
  $('sub').textContent=audio.line?lines()[audio.line]:''
  if(menu||(!w&&s.mode!=='ride'))return
  $('phase').textContent=w?t('The fifth minute','第五分钟'):beats()[beat(s.clock)]
  $('time').textContent=asTime(w?s.seconds:deadline-s.clock)
  $('timeline').classList.toggle('now',!w&&deadline-s.clock<=8)
  $('timeline').querySelector('span')!.style.transform='scaleX('+(w?s.seconds/60:s.clock/deadline)+')'
  $('status').innerHTML='<strong>'+(w?t('The square','校场'):stages()[s.stage])+'</strong>'+(w?s.cards.length+'/'+TOTAL_MOMENTS:Math.ceil(length-s.d)+t(' m to go',' 米')+' · '+Math.round(s.v*3.6)+t(' km/h',' 公里/时'))
  const totals=t('Kindness ','善意 ')+s.good+'　'+t('Cards ','瞬间 ')+s.cards.length+'/'+TOTAL_MOMENTS
  const stamina=t('Stamina ','体力 ')+Math.round(s.stamina)+'%'
  if($('ride-totals').textContent!==totals)$('ride-totals').textContent=totals
  if($('ride-stamina').textContent!==stamina)$('ride-stamina').textContent=stamina
  $('stats').classList.toggle('on-foot',w)
  $('ride-fill').style.transform='scaleX('+clamp(s.stamina/100,0,1)+')'
  $('timeline').style.setProperty('--remaining',100*clamp(w?s.seconds/60:1-s.clock/deadline,0,1)+'%')
  $('stats').classList.toggle('low',s.stamina<22)
  if(!w)drawSatchel($('satchel'),s,run.usedWatch)
  const dropped=!w&&s.seal==='dropped'&&s.dropAt>s.d+3
  const flag=$('recover')
  flag.hidden=!dropped
  if(dropped){
    pointer.set(road(s.dropAt)+s.dropX,1.6,-s.dropAt).project(camera)
    flag.style.left=clamp((1+pointer.x)*50,8,92)+'%'
    flag.style.top=clamp((1-pointer.y)*50,25,76)+'%'
  }
  const cue=hint()
  $('prompt').classList.toggle('reach',!w&&!!opportunity(s)&&s.seal!=='dropped')
  $('prompt').classList.toggle('armed',s.grasp)
  $('prompt').classList.toggle('route',s.d>gate-54&&!s.cleared)
  $('prompt').textContent=cue
  $('prompt').classList.toggle('emphasis',cue.includes('Jump now')||cue.includes('现在跳')||s.d>=gate-18&&!s.cleared)
  if((toastTime-=dt)<=0)$('toast').textContent=''
  if(w){
    Array.from($('markers').children).forEach((b,i)=>{
      const el=b as HTMLButtonElement
      const v=city.markers[i].clone().project(camera)
      const saved=s.cards.includes(9+i)
      const stacked=camera.aspect<.89
      el.style.left=clamp((v.x+1)*50,7,93)+'%'
      el.style.top=clamp((1-v.y)*50+(stacked?[6,-4,0,-4,8,-4][i]:0),24,76)+'%'
      el.classList.toggle('found',saved)
      el.textContent=saved?'✓':String(i+1)
      el.style.backgroundImage=gaze===i&&!saved?'conic-gradient(#bf823b '+(held*100)+'%,transparent 0)':''
    })
  }else{
    const pad=$('pad')
    pad.querySelector<HTMLButtonElement>('[data-do=watch]')!.disabled=run.usedWatch
  }
}
renderUI()
document.querySelector('#arrival')?.remove()
$('interface').inert=false
function readBooksLink(){
  if(location.hash==='#books' && (menu==='home'||run.s.mode==='result'))openBooks()
}
readBooksLink()
window.addEventListener('hashchange',readBooksLink)
renderer.setAnimationLoop(now=>{
  const dt=before?clamp((now-before)/1000,0,.2):0
  before=now
  const moving=!menu&&run.s.mode==='ride'
  if(moving)thumbState()
  if(menu!=='pause')clock+=dt
  if(moving){
    const {boy,basket}=run.s
    const turn=Number(down('ArrowRight','KeyD'))-Number(down('ArrowLeft','KeyA'))||thumbs.axis.x||drift
    acc+=dt*(run.s.d>length-68&&run.s.v<.2&&run.s.clock<deadline-9.5&&down('KeyS','ArrowDown','brake')?Math.max(1,Math.min(24,(deadline-9.5-run.s.clock)/dt)):1)
    while(acc>=1/90&&run.s.mode==='ride'){
      run.step(1/90,{turn,jump:hop,push:down('KeyW','ArrowUp','push'),brake:down('KeyS','ArrowDown','brake'), reach})
      hop=false;reach=false;acc-=1/90
    }
    if(!boy&&run.s.boy)audio.speak('C03')
    if(!basket&&run.s.basket&&run.s.ice)audio.speak('C04')
    if(run.s.d>gate-50&&!sealCall&&!run.s.cleared){audio.speak('C05');sealCall=true}
  }else acc=0
  const s=run.s
  if(!menu&&!climax.active&&(s.mode==='witness'||s.mode==='early')){
    enterClimax()
  }
  if(!menu&&climax.active){
    triggerBeatCue()
    const b=climax.current()
    if(b?.cue==='tenseDrums')audio.tenseDrum(dt)
    const showText=climax.beatTime>=(b?.silence??0)
    const ready=climax.canAdvance()
    const cKey=`${climax.branch}:${climax.index}:${showText?1:0}:${ready?1:0}:${language}`
    if(cKey!==lastCinemaKey){
      lastCinemaKey=cKey
      $('panel').innerHTML=renderCinemaOverlay(climax)
    }
  }
  const currentScreen=menu||(climax.active?'climax':s.mode==='result'?'epilogue':s.mode)
  if(lastScreen!==currentScreen){
    if(s.mode==='choice'&&events[s.next][1]==='woman')audio.speak('C06')
    if(s.mode==='late')audio.stop()
    renderUI()
  }
  audio.update(dt,s,moving&&s.mode==='ride')
  if(menu==='intro'&&!audio.line&&shotTime()>.4)advanceIntro()
  const panorama=menu==='intro'&&introStep===0&&shotTime()<7.14
  city.update(panorama?{...s,d:172}:s,menu==='home',clock,menu==='intro'?introStep:-1)
  const veil=s.shortcut?Math.max(0,1-Math.min(Math.abs(s.d-730),Math.abs(s.d-790))/4):0
  canvas.style.opacity=String(1-veil*.86)
  if(climax.active){
    mount.visible=shadow.visible=false
    for(const k of ['black','grey'] as const)reins[k].root.visible=false
    climax.update(menu==='pause'?0:dt,camera,city.squareRig,captureHeroFrame)
    camera.updateMatrixWorld()
  }else{
    updateCamera(menu==='pause'?0:dt)
  }
  hud(dt)
  if(mount.visible){
    riders[coat].flutter(clock,s.v)
    riders[coat].impact(clock,s.v,s.y,s.ice&&s.d>=348&&s.d<=588)
  }
  pipeline.render(panorama?172:s.d,camera,clock,s.next<=1||s.ice)
})
if(import.meta.env.DEV)Object.assign(window,{pardon:{get run(){return run},climax,enterClimax,audio,city,renderUI,act,renderer,scene,camera,pipeline}})
