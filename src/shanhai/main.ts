import {Soundtrack,samples} from './music'
import {Adventure} from './story'
import {bag,map,prompt,subtitles,diary} from './notebook'
import {Ride,clamp,glide,hills,uphill,wind,LIMIT} from './ride'
import {world} from './view'
import {t,restoreLanguage,selectLanguage,language} from '../core/language'
import './style.css'
restoreLanguage()
const $=(id:string)=>document.getElementById(id)!
const ui=$('ui'), overlay=$('overlay'),canvas=$('bay') as HTMLCanvasElement
const q=new URLSearchParams(location.search),debug=q.has('play')||q.has('ending')
let r=new Adventure()
const view=await world(canvas)
let mode=debug?'ride':'intro',angle=Number(q.get('view'))||0
let start=performance.now(),previous=start,painted='',paused=false,mute=false
const score=new Soundtrack()
const unlock=()=>score.unlock()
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
setup()
const btn=(id:string,text:string,cls='')=>'<button type="button" data-act="'+id+'" class="'+cls+'">'+text+'</button>'
const parts=[['桥下时光','Viaduct'],['西乡河','Xixiang River'],['运动公园','Sports park'],['十字路口','Crossing'],['前海暮色','Qianhai'],['欢乐港湾','Bay Glory']]
const top=()=>'<div class="tools">'+btn('lang',language==='zh'?'EN':'中文')+btn('audio',mute?'♪ ×':'♪')+btn('pause','Ⅱ')+'</div>'
function drawUI(){
 storyKey='';painted=mode+language+paused+mute
 document.documentElement.lang=language==='zh'?'zh-CN':'en'
 ui.className=mode;overlay.innerHTML=''
 if(paused){
   ui.innerHTML='<div class="veil"><section class="page"><small>SHENZHEN &nbsp; / &nbsp; 2026</small><h2>'+t('A quiet moment','歇一会儿')+'</h2><p>'+t('Alternate ← → to pedal. Steer A D, change gears Q E. Brake S, lift W, bell Space, point F. Switch view V. Tap the gear number to toggle auto shift.','左右方向键交替踩踏，A D 转向，Q E 变速。S 刹车，W 提车，空格按铃，F 指给她看，V 切换视角。按挡位数字可切换自动变速。')+'</p>'+btn('pause',t('Continue','继续骑行'),'primary')+btn('restart',t('Restart','重新出发'))+'<a href="/#shanhai">'+t('Chapters','返回选章')+'</a></section></div>';return
 }
 if(mode==='check'){
   ui.innerHTML=top()+'<section class="intro gearCheck"><div class="eyebrow">'+t('01 · CHOOSE A HELMET','01　给敦敦挑顶头盔')+'</div>'+
    '<div class="question">'+subtitles(r.checked?'B01':'X01')+'</div><div class="swatches">'+[t('Pink','桃粉'),t('Blue','海蓝'),t('Gold','蛋黄'),t('Dino','恐龙')].map((item,i)=>btn('cap:'+i,item,i===r.helmet?'chosen':'')).join('')+'</div>'+
    '<div>'+btn('buckle',r.buckled?t('Buckled ✓','已扣紧 ✓'):t('Buckle helmet','扣紧头盔'))+btn('tyre',r.checked?t('Tyres checked ✓','胎压正常 ✓'):t('Hold 1 s · tyres','按住 1 秒捏车胎'))+'</div>'+
    '<p>'+t('Alternate the pedals. Brake before bumps, lift at the stripe.','交替点按左右踏板，进坡前先减挡，过黄线时提车。')+'</p>'+
    btn('ride',r.checked&&r.buckled?t('Ride out →','出发 →'):t('Skip checks','跳过未完成检查'),'primary')+'</section>';return
 }
 if(mode==='intro'){
   const test=q.has('audition')?'<section class="audition"><div id="sample">'+(score.status.takes?t('Voice samples','童声试音'):t('Subtitles only · no clips installed','仅有字幕，尚未载入试音'))+'</div>'+samples.map(id=>btn('take:'+id,id)).join('')+'</section>':''
   ui.innerHTML=top()+test+'<section class="intro"><div class="eyebrow">'+t('FINALE · SHENZHEN','终章 · 深圳')+'　2026</div><h1>'+t('By the Bay','山海连城')+'</h1><p>'+t('Six kilometres. One little passenger. Reach the wheel before the lights come on at 18:45.','带敦敦骑过六公里，赶在 18:45 摩天轮亮灯之前。')+'</p>'+btn('go',t('Ride together →','一起出发 →'),'primary')+btn('auto',gearText())+'</section>';return
 }
 if(mode==='end'){ui.innerHTML='<div class="tools">'+btn('lang',language==='zh'?'EN':'中文')+btn('audio',mute?'♪ ×':'♪')+'</div><section id="final" class="intro"></section>';finishView();return}
 if(mode==='diary'){ui.innerHTML=diary(r,album);return}
 ui.innerHTML=top()+
 '<section id="route"><b id="clock"></b>　<span id="place"></span><div class="track"><i id="trail"></i></div><small id="distance"></small></section>'+
 '<section id="stats"><strong id="mood"></strong><div class="track"><i id="energy"></i></div><small id="fuel"></small></section>'+
 '<div id="notice"></div><div id="speech"></div><div id="story"></div>'+
 '<div id="meters"><div id="dial"><b id="speed"></b><small>km/h</small></div><span id="zone"></span><em id="streak"></em></div>'+
 '<div id="shifts">'+btn('lower','−')+btn('auto','5','gear')+btn('higher','＋')+'</div>'+
 '<div id="pad"><div id="stick"><i id="knob">↔</i></div>'+btn('brake',t('Brake','刹车'),'brake')+'</div>'+
 '<div id="feet">'+btn('left',t('L','左'),'pedal')+btn('right',t('R','右'),'pedal')+'</div>'+
 '<div id="actions">'+btn('bell',t('Bell','铃'))+btn('point',t('Point','指'))+btn('hop','↑ '+t('Lift','提车'))+'</div>'+
 '<button id="mini" data-act="map" aria-label="'+t('Map','地图')+'"></button>'+
 '<div id="pack">'+btn('bag',t('Bag','背包'))+btn('view','◉')+'</div>'
}
function gearText(){return r.automatic?t('Auto shift','自动变速'):t('Manual','手动变速')}
function text(id:string,v:string){
 const el=$(id);if(el.textContent!==v)el.textContent=v
}
function hud(){
 narrative()
 const zh=language==='zh'
 text('clock','☀ '+r.clock);$('clock').style.setProperty('--drop',Math.floor(r.elapsed/540*9)+'px');text('place',parts[r.section][zh?0:1])
 $('trail').style.width=r.m/60+'%';text('distance',r.km.toFixed(2)+' / 6 km')
 text('mood',(r.happy>80?'◕‿◕':r.happy>=60?'◠‿◠':r.happy>=40?'•_•':r.happy>0?'˘︵˘':'T﹏T')+'  '+Math.round(r.happy))
 $('energy').style.width=r.stamina+'%';text('fuel',t('Legs ','体力 ')+Math.ceil(r.stamina))
 const sh=$('shifts').querySelector('.gear')!
 const gear=(r.automatic?'A':'')+r.gear+(zh?' 挡':'')
 if(sh.textContent!==gear)sh.textContent=gear
 text('speed',r.speed.toFixed(1));$('meters').className=r.zone
 text('zone',r.walking?t('Walking','推行'):r.drafting?t('Drafting','跟车'):glide(r.m)?t('Coast','滑行'):r.zone==='red'?t('Shift down','太重 · 减挡'):r.zone==='blue'?t('Shift up','太轻 · 加挡'):r.cruise?t('Cruise +15%','巡航 +15%'):r.cadence+' rpm')
 text('streak',r.combo?'×'+r.combo+(r.combo>=3?' +10%':''):'')
 $('dial').style.setProperty('--needle',({red:61,blue:-63,green:0}[r.zone]+clamp((r.cadence-65)/2,-14,14))+'deg')
 let prompt=''
 if(r.sliding)prompt=r.task==='catch'?'':t('Got you! · +15','接住啦！开心 +15')
 else if(r.hold>0)prompt=r.message[zh?0:1]+' · '+Math.ceil(r.hold)+'s'
 else if(r.oneHand>r.time&&r.bump-r.m<40)prompt=t('One hand · slow for the bump','前方有坎 · 单手请减速')
 else if(r.time<r.messageUntil)prompt=r.message[zh?0:1]
 else if(r.bump-r.m<34)prompt=t('Lift before the stripe · W','接近黄线时提车 · W')
 else if(hills.some(x=>x-r.m>0&&x-r.m<44))prompt=t('Climb · shift down now','坡前减挡 · 换到 1–3 挡')
 else if(glide(r.m))prompt=t('Coast · tap brake','下坡停踩 · 点刹')
 else if(wind(r.m))prompt=t('Tailwind · 7–8','顺风 · 7–8 挡')
 else if(uphill(r.m))prompt=t('Ease off to shift','上坡 · 松脚再换挡')
 else if(r.speed<3&&!debug||r.m<65)prompt=t('Alternate left & right to pedal','左右交替踩踏 · 键盘 ← →')
 else if(r.m<130)prompt=t('Stay in blue · A / D','蓝道骑行 · A / D 转向')
 text('notice',prompt)
 ui.classList.toggle('gold',r.shining>r.time||r.combo>=3)
 if(!heldStick)$('knob').style.transform='translateX('+27*r.side+'px)'
 for(const [i,b] of Array.from($('feet').children).entries())b.classList.toggle('next',r.foot===(i?-1:1))
}
function act(id:string){
 unlock()
 if(id==='restart'){
   resetKeys();r=new Adventure();connect();void score.speak('')
   mode='intro';angle=drum=squeeze=finalTime=0;paused=reply=false
   start=previous=performance.now();album.clear();panelView('');painted=lastLine='';return
 }
 if(id?.startsWith('take:')){
   const take=id.slice(5)
   $('sample').innerHTML=subtitles(take)
   void score.speak(take);return
 }
 if(id==='diary'){mode='diary';return}
 if(id==='reply'){reply=true;finalTime=43;return}
 if(id==='close'||panel&&id==='pause'){panelView('');return}
 if(id==='wipe'){r.oily=false;panelView('bag');return}
 if(id?.startsWith('use:')){
  if(r.give(id.slice(4) as keyof Ride['bag']))panelView('')
  return
 }
 if(panel)return
 if(id==='bag'||id==='map'){if(!paused&&mode==='ride')panelView(id);return}
 if(id?.startsWith('a:')){r.resolve(id.slice(2));return}
 if(id==='lang'){selectLanguage(language==='en'?'zh':'en');return}
 if(id==='audio'){mute=!mute;damp();if(!mute){unlock();sound('bell')}return}
 if(id==='pause'){paused=!paused;resetKeys();damp();return}
 if(id==='go'){mode='check';r.buckled=false;angle=1;sound('bell');void score.speak('X01');return}
 if(id?.startsWith('cap:')){r.helmet=Number(id.slice(4));painted='';return}
 if(id==='buckle'){r.buckled=true;painted='';sound('shift');return}
 if(id==='tyre'){squeeze=performance.now();return}
 if(id==='ride'){mode='ride';angle=0;r.say('X02');sound('bell');resetKeys();return}
 if(id==='auto'){r.automatic=!r.automatic;painted='';r.tip(gearText(),gearText());return}
 if(id==='view'){angle=(angle+1)%3;return}
 if(mode!=='ride'||paused)return
 switch(id){
 case 'left':r.pedal(-1);break
 case 'right':r.pedal(1);break
 case 'lower':r.shift(-1);break
 case 'higher':r.shift(1);break
 case 'hop':r.hop();break
 case 'bell':r.ring();break
 case 'brake':r.brake=true;break
 case 'point':r.resolve('point');break

 }
}
let squeeze=0,heldStick=0,braking=0
const keys=new Set<string>(),bindings:Record<string,string>={ArrowLeft:'left',ArrowRight:'right',KeyW:'hop',KeyQ:'lower',KeyE:'higher',KeyF:'point',KeyS:'brake',Space:'bell',KeyV:'view',Escape:'pause',KeyB:'bag',KeyM:'map'}
function resetKeys(){heldStick=braking=r.side=0;r.brake=false;keys.clear()}
function steer(){r.side=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))}
addEventListener('keydown',e=>{
 if(e.repeat)return
 if(e.code in bindings||['KeyA','KeyD'].includes(e.code)){e.preventDefault();keys.add(e.code);steer();act(bindings[e.code])}
})
addEventListener('keyup',e=>{keys.delete(e.code);steer();if(e.code==='KeyS')r.brake=false})
addEventListener('blur',resetKeys)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='ride'&&!debug){paused=true;resetKeys()}damp()})
function drag(e:PointerEvent){
 if(heldStick!==e.pointerId||!$('stick'))return
 const b=$('stick').getBoundingClientRect()
 const x=clamp((e.clientX-b.left-b.width/2)/(b.width*.35),-1,1)
 r.side=Math.abs(x)<.13?0:x;$('knob').style.transform='translateX('+x*b.width*.26+'px)'
}
function enlarge(el:Element|null){
 const f=el?.closest('figure')
 if(f)f.classList.toggle('enlarged')
}
document.addEventListener('click',e=>enlarge(e.target as Element))
document.addEventListener('keydown',e=>{if(e.key==='Enter')enlarge(document.activeElement)})
const swipes=new Map<number,number>()
document.addEventListener('pointerdown',e=>{
 const el=e.target as Element
 const a=el.closest<HTMLElement>('[data-act]')?.dataset.act
 if(el.closest('#stick')){heldStick=e.pointerId;drag(e)}
 if(a==='brake')braking=e.pointerId
 if(a)act(a)
 else if(!mute&&!paused)unlock()
 if(mode==='ride')swipes.set(e.pointerId,e.clientY)
})
addEventListener('pointermove',drag)
function release(e:PointerEvent){
 squeeze=0
 if(e.pointerId===braking){braking=0;r.brake=false}
 if(e.pointerId===heldStick){heldStick=0;r.side=0}
 if(e.type==='pointerup'&&(swipes.get(e.pointerId)??0)-e.clientY>48&&mode==='ride'&&!paused)r.hop()
 swipes.delete(e.pointerId)
}
addEventListener('pointerup',release);addEventListener('pointercancel',release)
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
 const speech=$('speech'),line=r.call?subtitles(r.line):''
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
 const said=at<5?(e===3?'B14':'P08'):at<15&&mem.length?mem[Math.floor((at-5)/3)%mem.length]:e===3?'':e===2?'':at<15?'X32':at<28?'X36':at<43?'X37':reply&&at<47?'B13':'X38'
 if(said!==lastLine){lastLine=said;void score.speak(said)}
 const detail=said?subtitles(said):e===3?t('It’s all right, we saw it.','没关系，我们看到了呀。'):t('She slept through the lights.','她一上轿厢就睡着了。')
 const html='<div class="eyebrow">'+(at>=15?'18:45':r.clock)+' · '+(e===3?t('By the bridge','桥下'):t('Bay Glory','湾区之光'))+'</div><h2>'+title+'</h2><p>'+detail+'</p>'+
 (e===1&&at>=28&&at<43?btn('reply',t('Show her home','指给她看家里的灯')):'')+btn('diary',t('Open diary','翻开骑行日记'),'primary')
 if($('final').innerHTML!==html)$('final').innerHTML=html
}

let samplesTaken=0,frameTime=0
function loop(now:number){
 const dt=clamp((now-previous)/1000,0,.25);previous=now
 if(!paused&&!document.hidden&&mode==='ride'&&dt>0){
   frameTime+=dt
   if(++samplesTaken===90){
     if(frameTime>3.15)view.reduce()
     samplesTaken=frameTime=0
   }
 }
 if(squeeze&&mode==='check'&&now-squeeze>965){r.checked=true;squeeze=0;painted='';sound('bonus');void score.speak('B01')}
 if(mode==='end'&&!paused&&!document.hidden){
   finalTime+=dt;finishView()
   if(finalTime>82)mode='diary'
 }
 if(!paused&&!panel&&mode==='ride'&&!document.hidden){
   r.advance(dt)
   if(r.combo>=3&&r.time>drum){drum=r.time+.42;sound('drum')}
   if(r.ending){mode='end';resetKeys()}
 }
 if(painted!==mode+language+paused+mute)drawUI()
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
loop(performance.now());$('launch').remove()
