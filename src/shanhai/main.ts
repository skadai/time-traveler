import {showAfterword,storyButton} from './afterword'
import {directionCodes,rideInput,stickAxes} from './controls'
import {Soundtrack,samples} from './music'
import {titles} from './park'
import {Adventure} from './story'
import {bag,map,prompt,subtitles,diary} from './notebook'
import {costs,penalties,Ride,clamp,glide,hills,uphill,wind,LIMIT,starEnergy} from './ride'
import {world} from './view'
import {t,restoreLanguage,selectLanguage,language} from '../core/language'
import './style.css'
restoreLanguage()
const $=(id:string)=>document.getElementById(id)!
const ui=$('ui'), overlay=$('overlay'),canvas=$('bay') as HTMLCanvasElement
const q=new URLSearchParams(location.search),debug=q.has('play')||q.has('ending')
let r=new Adventure()
let view:Awaited<ReturnType<typeof world>>
let mode=debug?'ride':'intro',angle=Number(q.get('view'))||0
let start=performance.now(),previous=start,painted='',paused=false,mute=false
const score=new Soundtrack()
const unlock=()=>score.unlock(mode!=='intro')
const sound=(id:string)=>score.play(id)
function connect(){
 r.sound=sound;r.onSpeak=id=>{void score.speak(id)}
}
connect()
function damp(){score.damp(mute,paused||!!panel||document.hidden)}
function setup(){
 if(!debug)return
 const param=(key:string,defaultValue:number)=>q.has(key)&&Number.isFinite(Number(q.get(key)))?Number(q.get(key)):defaultValue
 r.m=clamp(param('km',0)*1000,0,6000)
 r.elapsed=r.m*.06;r.auto=q.get('auto')==='1'
 if(q.has('clock')){
   const [h,m]=q.get('clock')!.split(':').map(Number)
   if(Number.isFinite(h+m))r.elapsed=clamp((h*60+m-1040)/85)*LIMIT
 }
 r.happy=clamp(param('happy',70),0,100);r.stamina=clamp(param('stamina',100),0,100)
 if(!r.stamina)r.penalize('stamina')
 if(q.has('pen'))r.penalize(q.get('pen')!)
 if(q.has('req'))r.ask(q.get('req')!)
 if([1,2,3].includes(param('ending',0))){
   const e=param('ending',0)
   if(!q.has('happy'))r.happy=e===1?88:34
   r.m=e===3?5110:6000;r.elapsed=e===3?540:470
   r.finish(e)
 }
 Object.defineProperty(window,'__shanhai',{value:{get state(){return r},view,get ride(){return r},score,get mode(){return mode},get paused(){return paused}}})
}
const btn=(id:string,text:string,cls='')=>'<button type="button" data-act="'+id+'" class="'+cls+'">'+text+'</button>'
const parts=[['桥下时光','Viaduct'],['西乡河','Xixiang River'],['运动公园','Sports park'],['十字路口','Crossing'],['前海暮色','Qianhai'],['欢乐港湾','Bay Glory']]
const top=()=>'<div class="tools">'+btn('lang',language==='zh'?'EN':'中文')+btn('audio',mute?'♪ ×':'♪')+btn('pause','Ⅱ')+'</div>'
function drawUI(){
 storyKey='';painted=mode+language+paused+mute
 document.documentElement.lang=language==='zh'?'zh-CN':'en'
 ui.className=mode;overlay.innerHTML=''
 if(paused){
   ui.innerHTML='<div class="veil"><section class="page"><small>SHENZHEN &nbsp; / &nbsp; 2026</small><h2>'+t('A quiet moment','歇一会儿')+'</h2><p>'+t('Push the stick up to ride, down to brake, left or right to steer. Use WASD or the arrow keys. J lifts, Space rings, F points, V changes view. Q / E shift manually. Tap the gear to switch back to auto. Press K to catch Bean, then K when a nuisance is marked. Approach a ramp at 11 km/h or more and press J before takeoff or just after it.','摇杆上推骑行，左右转向，下拉刹车。电脑用方向键或 WASD，J 提车，空格按铃，F 指给她看，V 切换视角。默认自动换挡，点 − / ＋ 或按 Q / E 手动换挡，点挡位切回自动。看到小鸟按 K 收服，出现目标再按 K 投便便。运动公园靠蓝道中间上跳台，时速至少 11 公里，起跳前或刚腾空时按 J 空翻。')+' '+starHelp()+'</p>'+btn('pause',t('Continue','继续骑行'),'primary')+btn('restart',t('Restart','重新出发'))+'<a href="/#shanhai">'+t('Chapters','返回选章')+'</a></section></div>';return
 }
 if(mode==='check'){
   ui.innerHTML=top()+'<section class="intro gearCheck"><div class="eyebrow">'+t('01 · CHOOSE A HELMET','01　给敦敦挑顶头盔')+'</div>'+
    '<div class="question" id="question">'+subtitles(score.speaking||(r.checked?'B01':'X01'))+'</div><div class="swatches">'+[t('Pink','桃粉'),t('Blue','海蓝'),t('Gold','蛋黄'),t('Dino','恐龙')].map((item,i)=>btn('cap:'+i,item,i===r.helmet?'chosen':'')).join('')+'</div>'+
    '<div>'+btn('buckle',r.buckled?t('Buckled ✓','已扣紧 ✓'):t('Buckle helmet','扣紧头盔'))+btn('tyre',r.checked?t('Tyres checked ✓','胎压正常 ✓'):t('Hold 1 s · tyres','按住 1 秒捏车胎'))+'</div>'+
    '<p>'+t('Push up to ride, steer left or right, pull down to brake. Use the stick, arrows or WASD.','摇杆上推前进，左右转向，下拉刹车。电脑用方向键或 WASD。')+'<br>'+starHelp()+'</p>'+
    btn('ride',r.checked&&r.buckled?t('Ride out →','出发 →'):t('Skip checks','跳过未完成检查'),'primary')+'</section>';return
 }
 if(mode==='intro'){
   const test=q.has('audition')?'<section class="audition"><div id="sample">'+(score.status.takes?t('Father and daughter','爸爸和敦敦 · 试音'):t('Subtitles only · no clips installed','仅有字幕，尚未载入试音'))+'</div>'+samples.map(id=>btn('take:'+id,id)).join('')+'</section>':''
   ui.innerHTML=top()+test+'<section class="intro"><div class="eyebrow">'+t('FINALE · SHENZHEN','终章 · 深圳')+'　2026</div><h1>'+t('By the Bay','山海连城')+'</h1><p>'+t('Six kilometres. One little passenger. Reach the wheel before the lights come on at 18:45.','带敦敦骑过六公里，赶在 18:45 摩天轮亮灯之前。')+'</p>'+btn('go',t('Ride together →','一起出发 →'),'primary')+btn('auto',gearText())+storyButton()+'</section>';return
 }
 if(mode==='end'){ui.innerHTML='<div class="tools">'+btn('lang',language==='zh'?'EN':'中文')+btn('audio',mute?'♪ ×':'♪')+'</div><section id="final" class="intro"></section>';finishView();return}
 if(mode==='diary'){ui.innerHTML=diary(r,album);return}
 ui.innerHTML=top()+
 '<section id="route"><b id="clock"></b>　<span id="place"></span><div class="track"><i id="trail"></i></div><small id="distance"></small><span id="cost" role="status"></span></section>'+
 '<section id="stats"><span id="stars"></span><strong id="mood"></strong><div class="track"><i id="energy"></i></div><small id="fuel"></small><small id="refill" role="status"></small></section>'+
 '<div id="notice"></div><div id="speech"></div><div id="story"></div>'+
 '<div id="meters"><div id="dial"><b id="speed"></b><small>km/h</small></div><span id="zone"></span><em id="streak"></em></div>'+
 '<div id="shifts">'+btn('lower','−')+btn('auto','5','gear')+btn('higher','＋')+'</div>'+
 '<div id="pad"><div id="stick" role="group" aria-label="'+t('Push up to ride, pull down to brake, move sideways to steer','上推骑行，下拉刹车，左右转向')+'"><span></span><b></b><b></b><b></b><b></b><i id="knob"></i></div></div>'+
 '<button id="park" hidden><span></span><small></small></button>'+
 '<div id="actions">'+btn('bell',t('Bell','车铃'))+btn('point',t('Point','指给她'))+btn('hop',t('Lift','提车'))+'</div>'+
 '<button id="mini" data-act="map" aria-label="'+t('Map','地图')+'"></button>'+
 '<div id="pack">'+btn('bag',t('Bag','背包'))+btn('view','◉')+'</div>'
}
function gearText(){return r.automatic?t('Auto shift','自动变速'):t('Manual','手动变速')}
function starHelp(){return t('Ride through golden stars to regain up to '+starEnergy+' stamina each.','骑过能量星，每颗最多补充 '+starEnergy+' 点体力。')}
function text(id:string,v:string){
 const el=$(id);if(el.textContent!==v)el.textContent=v
}
function parkAction(){
 const p=r.park,lip=p.near(r.m),i=p.mark(r),button=$('park') as HTMLButtonElement
 const jump=!!lip||p.flying,wild=p.wild(r),age=r.time-p.sent
 const hit=p.target>=0&&age>=1.02
 const landed=r.time-p.landed<1.35&&p.spin>=0
 const caught=r.time-p.caught<1.35
 button.hidden=r.mini||r.sliding||!(jump||wild||landed||caught||i>=0||p.target>=0)
 if(button.hidden){delete button.dataset.act;return}
 const canFlip=p.flying?!p.trick&&p.duration>1&&p.progress(r.time)<.74:!!lip&&!p.armed
 const active=canFlip||wild||i>=0
 button.disabled=!active
 button.dataset.act=jump?'flip':'bird'
 button.className=jump||landed?'jump':hit||caught?'hit':''
 const who=i<0?'':titles[p.people[i].kind][language==='zh'?0:1]
 let title='',hint=''
 if(jump){
   title=p.missed&&p.trick?t('Too late','起翻太迟'):p.trick?t('Backflip','后空翻 360°'):p.armed?t('Ready!','已蓄力'):active?t('Flip · J','空翻 · J'):t('Airborne','腾空中')
   hint=p.flying?(p.progress(r.time)>.34&&!p.trick?t('Too late','已过时机'):t('In the air','腾空中')):Math.abs(r.x)>1.24?t('Centre lane','回到蓝色车道'):r.speed<11?t('Speed up to 11','加速到 11 km/h'):t('Ramp','跳台')+' · '+Math.ceil(lip-r.m)+' m'
 }else if(landed){title=p.missed?t('Bumpy!','颠了一下'):t('Landed!','漂亮落地！');hint=p.missed?t('Lost 3 s','时间 −3 秒'):t('+100 · Joy +5','+100 分 · 开心 +5')}
 else if(caught){title=t('Got Bean!','抓到豆豆啦');hint=t('Bird on your team','小鸟跟上啦')}
 else if(wild){title=t('Catch bird · K','抓小鸟 · K');hint=t('A flying friend','让它跟着你')}
 else if(i>=0){title=t('Poop · K','投便便 · K');hint=who+' · '+Math.ceil(p.people[i].at-r.m)+' m'}
 else if(p.target>=0){title=hit?t('Splat!','命中！'):t('Incoming','豆豆出击');hint=hit?t('+50 · Joy +3','+50 分 · 开心 +3'):titles[p.people[p.target].kind][language==='zh'?0:1]}
 const top=button.firstElementChild!,bottom=button.lastElementChild!
 if(top.textContent!==title)top.textContent=title
 if(bottom.textContent!==hint)bottom.textContent=hint
}
function hud(){
 parkAction()
 narrative()
 const zh=language==='zh'
 text('clock','☀ '+r.clock);$('clock').style.setProperty('--drop',Math.floor(r.elapsed/540*9)+'px');text('place',parts[r.section][zh?0:1])
 $('trail').style.width=r.m/60+'%';text('distance',r.km.toFixed(2)+' / 6 km')
 $('distance').hidden=r.time<r.costUntil
 text('cost',r.time<r.costUntil?'−'+costs[r.cost]+t(' s',' 秒')+' · '+penalties[r.cost][zh?0:1].split(' · ')[0]:'')
 text('mood',(r.happy>80?'◕‿◕':r.happy>=60?'◠‿◠':r.happy>=40?'•_•':r.happy>0?'˘︵˘':'T﹏T')+'  '+Math.round(r.happy))
 $('energy').style.width=r.stamina+'%';text('fuel',t('Legs ','体力 ')+Math.ceil(r.stamina))
 const refill=r.time-r.starTime<1.55
 text('stars','★ '+r.stars)
 text('refill',refill?(r.starGain?'+'+r.starGain:t('Full','已满')):'')
 $('stats').classList.toggle('refuel',refill)
 $('stats').classList.toggle('tired',r.stamina<24)
 const sh=$('shifts').querySelector('.gear')!
 const gear=(r.automatic?t('Auto ','自动 '):t('Gear ','手动 '))+r.gear
 if(sh.textContent!==gear)sh.textContent=gear
 text('speed',r.speed.toFixed(1));$('meters').className=r.zone
 // The dialogue can cover the notice during the bird request. Keep a
 // second, compact turn cue by the speedometer throughout the approach.
 const guide=r.turnLeft?t('↑ Bridge','↑ 上桥'):r.nearBridge?t('← Bridge','← 上桥'):r.crossing?t('Bridge','桥上慢行'):''
 text('zone',r.brake?t('Brake','刹车'):r.walking?t('Walking','推行'):guide?guide:r.drafting?t('Drafting','跟车'):glide(r.m)?t('Coast','滑行'):r.zone==='red'?t('Shift down','太重 · 减挡'):r.zone==='blue'?t('Shift up','太轻 · 加挡'):r.surge>.48&&r.pedalling?t('Accelerating','加速中'):r.cruise?t('Cruise +15%','巡航 +15%'):r.automatic?t('Ride','骑行'):r.cadence+' rpm')
 text('streak',r.combo?'×'+r.combo+(r.combo>=3?' +10%':''):'')
 $('dial').style.setProperty('--needle',({red:61,blue:-63,green:0}[r.zone]+clamp((r.cadence-65)/2,-14,14))+'deg')
 let prompt=''
 if(r.sliding)prompt=r.task==='catch'?'':t('Got you! · +15','接住啦！开心 +15')
 else if(r.hold>0)prompt=r.message[zh?0:1]+' · '+Math.ceil(r.hold)+'s'
 else if(r.oneHand>r.time&&r.bump-r.m<40)prompt=t('One hand · slow for the bump','前方有坎 · 单手请减速')
 else if(r.bump-r.m<34&&r.speed>3)prompt=t('Lift at the stripe · J','到黄线时提车 · J')
 else if(r.time<r.messageUntil&&!(r.time<r.costUntil&&r.message[0]===penalties[r.cost][0]))prompt=r.message[zh?0:1]
 else if(r.speed<3||r.m<65)prompt=t('Push up to ride · ↑ / W','上推摇杆前进 · ↑ / W')
 else if(!r.stars&&r.star&&r.star.m-r.m<80)prompt=t('Ride through a star to recharge','骑过能量星，补充体力')
 else if(hills.some(x=>x-r.m>0&&x-r.m<44))prompt=r.automatic?t('Climb ahead · keep pushing','前方上坡 · 继续上推'):t('Climb · shift down now','坡前减挡 · 换到 1–3 挡')
 else if(glide(r.m))prompt=t('Downhill · pull back gently','下坡 · 轻拉摇杆减速')
 else if(wind(r.m))prompt=r.automatic?t('Tailwind','顺风加速'):t('Tailwind · 7–8','顺风 · 7–8 挡')
 else if(uphill(r.m)&&!r.automatic)prompt=t('Ease off to shift','上坡 · 松开再换挡')
 else if(r.m<130)prompt=t('Steer left or right · ← / →','左右拨动转向 · ← / →')
 if(r.lane===1&&r.visitors.some(v=>v.type==='runner'&&v.at>r.m&&v.at<r.m+53&&Math.abs(v.x-r.x)<.85))prompt=t('Runner ahead · give way','前方有跑者 · 注意避让')
 if(r.nearBridge)prompt=r.turnLeft?t('Bridge selected · right to cancel','准备上桥 · 右拨取消'):t('Steer left for the island · straight to continue','向左靠上桥 · 直行走主路')
 if(r.crossing)prompt=r.speed<1?t('Push up to follow the bridge','上推继续过桥'):r.crossing.distance<r.crossing.length/2?t('Xixiang Bridge · island loop','西乡河桥 · 绕岛骑行'):t('Returning to the main path','沿桥返回主路')
 text('notice',prompt)
 ui.classList.toggle('gold',r.shining>r.time||r.combo>=3)
 const y=r.brake?r.brakeForce:-r.drive
 const travel=80/Math.max(1,Math.hypot(r.side,y))
 $('knob').style.transform='translate('+r.side*travel+'%,'+y*travel+'%)'
 $('stick').classList.toggle('held',heldStick!==null||!!y||!!r.side)
 $('stick').classList.toggle('braking',r.brake)
 ui.classList.toggle('liftNow',r.moving&&!r.walking&&r.speed>3&&r.bump-r.m<r.speed*.78&&r.time-r.lift>.92)
}
function act(id:string){
 score.unlock(id==='go'||mode!=='intro')
 if(id==='restart'){
   resetKeys();r=new Adventure();connect();void score.speak('')
   mode='intro';angle=drum=finalTime=0;paused=reply=false
   start=previous=performance.now();album.clear();panelView('');score.rewind();painted=lastLine='';return
 }
 if(id?.startsWith('take:')){
   const take=id.slice(5)
   $('sample').innerHTML=subtitles(take)
   void score.speak(take,true);return
 }
 if(id==='diary'){score.stopSpeech();mode='diary';return}
 if(id==='reply'){reply=true;finalTime=43;return}
 if(id==='close'||panel&&id==='pause'){panelView('');return}
 if(id==='wipe'){r.oily=false;panelView('bag');return}
 if(id?.startsWith('use:')){
  const item=id.slice(4) as keyof Ride['bag']
  if(r.bag[item]>0){
    // Restore the ride's sound and captions before the child reacts to oily hands.
    panelView('')
    r.give(item)
  }
  return
 }
 if(panel)return
 if(id==='bag'||id==='map'){if(!paused&&mode==='ride')panelView(id);return}
 if(id?.startsWith('a:')){r.resolve(id.slice(2));return}
 if(id==='lang'){selectLanguage(language==='en'?'zh':'en');return}
 if(id==='audio'){mute=!mute;damp();if(!mute){unlock();sound('bell')}return}
 if(id==='pause'){paused=!paused;resetKeys();damp();return}
 if(id==='go'){mode='check';r.buckled=false;angle=1;sound('bell');void score.speak('X01',true);return}
 if(id?.startsWith('cap:')){r.helmet=Number(id.slice(4));painted='';return}
 if(id==='buckle'){r.buckled=true;painted='';sound('shift');return}
 if(id==='ride'){mode='ride';angle=0;r.say('X02');sound('bell');resetKeys();return}
 if(id==='auto'){
   r.automatic=!r.automatic
   if(mode==='intro')painted=''
   else r.tip(gearText(),gearText())
   return
 }
 if(id==='view'){
   angle=([3,2,0,1])[angle]
   r.tip(['跟车','前视','侧视','第一人称'][angle],['Chase','Front','Side','First person'][angle],1.1)
   return
 }
 if(mode!=='ride'||paused)return
 switch(id){
 case 'lower':case 'higher':
   if(r.moving&&!r.walking){
     r.automatic=false
     r.shift(id==='lower'?-1:1)
   }
   break
 case 'flip':case 'hop':r.hop();break
 case 'bird':r.park.useBird(r);break
 case 'bell':r.ring();break
 case 'point':r.resolve('point');break
 }
}
let squeeze:{pointer:number,start:number}|null=null,heldStick:number|null=null
function checkTyre(at:number){
 if(!squeeze||at-squeeze.start<965||mode!=='check'||paused||r.checked)return
 squeeze=null;r.checked=true;painted='';sound('bonus');void score.speak('B01')
}
let stick={x:0,y:0}
const swipes=new Map<number,number>()
const keys=new Set<string>()
const bindings:Record<string,string>={KeyK:'bird',KeyJ:'hop',KeyQ:'lower',KeyE:'higher',KeyF:'point',Space:'bell',KeyV:'view',Escape:'pause',KeyB:'bag',KeyM:'map'}
function syncInput(){Object.assign(r,rideInput(keys,stick))}
function releaseStick(){
 const id=heldStick
 heldStick=null
 if(id!==null&&ui.hasPointerCapture(id))ui.releasePointerCapture(id)
 stick={x:0,y:0}
}
function resetKeys(){
 releaseStick();keys.clear();swipes.clear();squeeze=null
 syncInput()
}
addEventListener('keydown',e=>{
 if(panel==='afterword')return
 if(e.altKey||e.ctrlKey||e.metaKey)return
 const move=directionCodes.includes(e.code)
 if(!move&&!(e.code in bindings))return
 if(e.code!=='Escape'&&(mode!=='ride'||paused||panel))return
 e.preventDefault()
 if(e.repeat)return
 if(move){unlock();keys.add(e.code);syncInput()}
 else act(bindings[e.code])
})
addEventListener('keyup',e=>{if(keys.delete(e.code))syncInput()})
addEventListener('blur',resetKeys)
addEventListener('resize',resetKeys)
function suspendRide(){
 resetKeys()
 if(mode==='ride'&&!debug)paused=true
 damp()
}
addEventListener('pagehide',suspendRide)
document.addEventListener('freeze',suspendRide)
document.addEventListener('visibilitychange',()=>document.hidden?suspendRide():damp())
function drag(e:PointerEvent){
 if(heldStick!==e.pointerId||!$('stick'))return
 const b=$('stick').getBoundingClientRect()
 stick=stickAxes(e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2,b.width*.32)
 syncInput()
}
function enlarge(el:Element|null){
 const f=el?.closest('figure')
 if(f)f.classList.toggle('enlarged')
}
document.addEventListener('click',e=>{
 const el=e.target as Element
 if(!panel&&el.closest('.afterword-link')){
   resetKeys();panel='afterword';damp()
   showAfterword(()=>{panel='';damp()})
   return
 }
 enlarge(el)
})
document.addEventListener('keydown',e=>{if(e.key==='Enter')enlarge(document.activeElement)})
document.addEventListener('pointerdown',e=>{
 // A cancelled drag can leave the container as the next target after app switching.
 const el=e.target===ui?document.elementFromPoint(e.clientX,e.clientY):e.target as Element
 if(!el||panel==='afterword'||el.closest('.afterword-link'))return
 const a=el.closest<HTMLElement>('[data-act]')?.dataset.act
 if(el.closest('button:disabled'))return
 if(a==='tyre'){
   unlock()
   if(!squeeze&&!r.checked)squeeze={pointer:e.pointerId,start:e.timeStamp}
   return
 }
 if(el.closest('#stick')){
   e.preventDefault()
   if(heldStick!==null||paused||panel||mode!=='ride')return
   unlock()
   heldStick=e.pointerId
   // The stable container keeps tracking even when the HUD is redrawn.
   if(e.isTrusted)ui.setPointerCapture(e.pointerId)
   drag(e)
   return
 }
 if(a)act(a)
 else if(!mute&&!paused)unlock()
 if(el===canvas&&mode==='ride'&&!paused&&!panel)swipes.set(e.pointerId,e.clientY)
})
ui.addEventListener('contextmenu',e=>e.preventDefault())
addEventListener('pointermove',drag)
function release(e:PointerEvent){
 if(e.pointerId===heldStick){
   if(e.type==='pointerup')unlock()
   releaseStick();syncInput()
   return
 }
 if(e.type==='lostpointercapture')return
 if(squeeze?.pointer===e.pointerId){
   // A complete hold can fall between rendered frames on slower devices.
   if(e.type==='pointerup')checkTyre(e.timeStamp)
   squeeze=null
 }
 if(e.type==='pointerup'&&(swipes.get(e.pointerId)??0)-e.clientY>48&&mode==='ride'&&!paused&&!panel)r.hop()
 swipes.delete(e.pointerId)
}
addEventListener('pointerup',release);addEventListener('pointercancel',release)
ui.addEventListener('lostpointercapture',release)
const album=new Map<string,string>()
let drum=0,panel='',storyKey='',finalTime=0,reply=false
function panelView(name:string){
 panel=name
 damp();resetKeys()
 overlay.innerHTML=name?'<div class="veil"><section class="page">'+(name==='bag'?bag(r):
   '<h2>'+t('Ride map','山海连城 · 路线图')+'</h2>'+map(r,true)+'<p>'+t('Blue dots · restrooms   Gold · next marker','蓝点 · 洗手间　金点 · 下个公里牌')+'</p>'+btn('close',t('Back','收起')))+'</section></div>':''
}
function narrative(){
 const a=r.request
 const key=[r.task,a?.step,a?.choice,r.promises>r.time,r.banned>r.time,r.m>=r.rest,Math.min(6,Math.floor(r.session/3)),a?.score&&Math.floor(a.score)].join('-')
 if(key!==storyKey){
   $('story').innerHTML=prompt(r);storyKey=key
 }
 const mini=$('story')
 mini.classList.toggle('reaching',r.canGrip)
 mini.style.setProperty('--reach',r.reach*100+'%')
 mini.style.setProperty('--cue',(r.cue*100)+'%')
 if($('deadline'))text('deadline',Math.ceil(r.delta)+'s')
 const speech=$('speech'),line=score.speaking?subtitles(score.speaking):r.call?subtitles(r.line):''
 if(speech.innerHTML!==line)speech.innerHTML=line
 ui.classList.toggle('onWall',r.task==='climb')
 ui.classList.toggle('onSlide',r.sliding)
 if(r.task==='pee')mini.style.setProperty('--urgency',(100-clamp(r.delta/40)*100)+'%')
 ui.classList.toggle('busy',!!a||!!line)
 const route=$('mini'),tick=String(Math.floor(r.m/20))+r.task+(a?.choice||'')
 if(route.dataset.tick!==tick){
   route.dataset.tick=tick;route.innerHTML=map(r)+'<small>'+(Math.min(6,Math.floor(r.m/500)*.5+.5)).toFixed(1)+'</small>'
 }
}
let lastLine=''
function finishView(){
 const e=r.ending
 const title=[t('Tomorrow, Daddy','爸爸，明天还来'),t('Fast asleep','她睡着了'),t('The lights are on','摩天轮已经亮了')][e-1]
 const at=finalTime,mem=r.memory
 $('final').classList.toggle('entering',r.entering(at))
 const memory=mem[Math.min(mem.length-1,Math.floor((at-5)/3))]
 const said=at<5?(e===3?'B14':'P08'):at<15&&memory?memory:e===3?'':e===2?'':at<15?'X32':at<28?'X36':at<43?'X37':reply&&at<47?'B13':'X38'
 if(said!==lastLine){
   lastLine=said
   if(said)void score.speak(said)
 }
 const detail=(score.speaking||said)?subtitles(score.speaking||said):e===3?t('It’s all right, we saw it.','没关系，我们看到了呀。'):t('She slept through the lights.','她一上轿厢就睡着了。')
 const html='<div class="eyebrow">'+(at>=15?'18:45':r.clock)+' · '+(e===3&&r.time<r.costUntil?penalties[r.cost][language==='zh'?0:1]+' −'+costs[r.cost]+t(' s',' 秒'):e===3?t('By the bridge','桥下'):t('Bay Glory','湾区之光'))+'</div><h2>'+title+'</h2><p>'+detail+'</p>'+
 (e===1&&at>=28&&at<43?btn('reply',t('Show her home','指给她看家里的灯')):'')+btn('diary',t('Open diary','翻开骑行日记'),'primary')+storyButton()
 if($('final').innerHTML!==html)$('final').innerHTML=html
}

let samplesTaken=0,frameTime=0
function loop(now:number){
 const dt=clamp((now-previous)/1000,0,.25);previous=now
 if(panel==='afterword'){requestAnimationFrame(loop);return}
 if(!paused&&!document.hidden&&mode==='ride'&&dt>0){
   frameTime+=dt
   if(++samplesTaken===90){
     if(frameTime>3.15)view.reduce()
     samplesTaken=frameTime=0
   }
 }
 if(squeeze)checkTyre(now)
 if(mode==='end'&&!paused&&!document.hidden){
   finalTime+=dt;finishView()
   if(finalTime>82)mode='diary'
 }
 if(!paused&&!panel&&mode==='ride'&&!document.hidden){
   r.advance(dt*(r.park.target>=0?.68:r.park.trick?.76:1))
   if(r.combo>=3&&r.time>drum){drum=r.time+.42;sound('drum')}
   if(r.ending){mode='end';resetKeys()}
 }
 if(painted!==mode+language+paused+mute)drawUI()
 if(mode==='check'&&!paused){
   const question=$('question'),line=subtitles(score.speaking||(r.checked?'B01':'X01'))
   if(question.innerHTML!==line)question.innerHTML=line
 }
 score.tick(r)
 if(mode==='ride'&&!paused&&!panel)hud()
 const seconds=(now-start)/1000
 if(mode==='intro')ui.classList.toggle('opening',now-start<4650)
 for(const tag of r.photos)if(!album.has(tag)){
   const photo=document.createElement('canvas')
   view.draw(r,seconds,false,1,tag==='wheel'?22:0,false,tag)
   photo.width=576;photo.height=420
   const scale=Math.max(photo.width/canvas.width,photo.height/canvas.height)
   const w=canvas.width*scale,h=canvas.height*scale
   photo.getContext('2d')!.drawImage(canvas,(photo.width-w)/2,(photo.height-h)/2,w,h)
   album.set(tag,photo.toDataURL('image/jpeg',.88))
 }
 view.draw(r,seconds,mode==='intro'||mode==='check',mode==='end'?1:angle,finalTime,mode==='check')
 requestAnimationFrame(loop)
}
async function launch(){
 view=await world(canvas)
 setup()
 start=previous=performance.now()
 loop(previous)
 $('launch').remove()
 $('arrival')?.remove()
}
void launch()
