import {Ride,clamp,glide,hills,uphill,wind,LIMIT} from './ride'
import {world} from './view'
import {t,restoreLanguage,selectLanguage,language} from '../core/language'
import './style.css'
restoreLanguage()
const $=(id:string)=>document.getElementById(id)!
const ui=$('ui'), overlay=$('overlay'),canvas=$('bay') as HTMLCanvasElement
const q=new URLSearchParams(location.search),debug=q.has('play')||q.has('ending')
const r=new Ride()
const view=await world(canvas)
let mode=debug?'ride':'intro',angle=Number(q.get('view'))||0
let start=performance.now(),previous=start,painted='',paused=false,mute=false
let ac:AudioContext|undefined
function unlock(){if(mute)return;ac??=new AudioContext();if(ac.state==='suspended')void ac.resume()}
function sound(id:string){
 if(!ac||mute||id==='pedal')return
 const osc=ac.createOscillator(),gain=ac.createGain(),now=ac.currentTime
 osc.frequency.value=id==='bell'?1380:id==='bonus'?740:id==='drum'?83:200
 gain.gain.setValueAtTime(.083,now);gain.gain.exponentialRampToValueAtTime(.0001,now+(id==='bell'?.75:.16))
 osc.connect(gain).connect(ac.destination);osc.start();osc.stop(now+.8)
}
r.sound=sound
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
 if(q.has('req'))r.request={id:q.get('req')!,left:15,step:0,started:r.time,choice:'',score:0}
 if([1,2,3].includes(param('ending',0)))r.finish(param('ending',0))
 Object.defineProperty(window,'__shanhai',{value:{state:r,view,ride:r,get mode(){return mode},get paused(){return paused}}})
}
setup()
const btn=(id:string,text:string,cls='')=>'<button type="button" data-act="'+id+'" class="'+cls+'">'+text+'</button>'
const parts=[['桥下时光','Viaduct'],['西乡河','Xixiang River'],['运动公园','Sports park'],['十字路口','Crossing'],['前海暮色','Qianhai'],['欢乐港湾','Bay Glory']]
const top=()=>'<div class="tools">'+btn('lang',language==='zh'?'EN':'中文')+btn('audio',mute?'♪ ×':'♪')+btn('pause','Ⅱ')+'</div>'
function drawUI(){
 painted=mode+language+paused+mute
 document.documentElement.lang=language==='zh'?'zh-CN':'en'
 ui.className=mode;overlay.innerHTML=''
 if(paused){
   ui.innerHTML='<div class="veil"><section class="page"><small>SHENZHEN &nbsp; / &nbsp; 2026</small><h2>'+t('A quiet moment','歇一会儿')+'</h2><p>'+t('Alternate ← → to pedal. Steer A D, change gears Q E. Brake S, lift W, bell Space, point F. Switch view V.','左右方向键交替踩踏，A D 转向，Q E 变速。S 刹车，W 提车，空格按铃，F 指给她看，V 切换视角。')+'</p>'+btn('pause',t('Continue','继续骑行'),'primary')+btn('restart',t('Restart','重新出发'))+'<a href="/#shanhai">'+t('Chapters','返回选章')+'</a></section></div>';return
 }
 if(mode==='intro'){
   ui.innerHTML=top()+'<section class="intro"><div class="eyebrow">'+t('FINALE · SHENZHEN','终章 · 深圳')+'　2026</div><h1>'+t('By the Bay','山海连城')+'</h1><p>'+t('Six kilometres. One little passenger. Reach the wheel before the lights come on at 18:45.','带敦敦骑过六公里，赶在 18:45 摩天轮亮灯之前。')+'</p>'+btn('go',t('Ride together →','一起出发 →'),'primary')+btn('auto',gearText())+'</section>';return
 }
 if(mode==='end'){
   ui.innerHTML='<div class="veil"><section class="page"><small>'+r.clock+'</small><h2>'+[t('Tomorrow, Daddy','爸爸，明天还来'),t('Fast asleep','她睡着了'),t('The lights are on','摩天轮已经亮了')][r.ending-1]+'</h2>'+btn('restart',t('Ride again','再骑一次'),'primary')+'</section></div>';return
 }
 ui.innerHTML=top()+
 '<section id="route"><b id="clock"></b>　<span id="place"></span><div class="track"><i id="trail"></i></div><small id="distance"></small></section>'+
 '<section id="stats"><strong id="mood"></strong><div class="track"><i id="energy"></i></div><small id="fuel"></small></section>'+
 '<div id="notice"></div><div id="speech"></div><div id="story"></div>'+
 '<div id="meters"><div id="dial"><b id="speed"></b><small>km/h</small></div><span id="zone"></span><em id="streak"></em></div>'+
 '<div id="shifts">'+btn('lower','−')+btn('auto','5','gear')+btn('higher','＋')+'</div>'+
 '<div id="pad"><div id="stick"><i id="knob">↔</i></div>'+btn('brake',t('Brake','刹车'),'brake')+'</div>'+
 '<div id="feet">'+btn('left',t('L','左'),'pedal')+btn('right',t('R','右'),'pedal')+'</div>'+
 '<div id="actions">'+btn('bell',t('Bell','铃'))+btn('point',t('Point','指'))+btn('hop','↑ '+t('Lift','提车'))+'</div>'+
 '<div id="pack">'+btn('bag',t('Bag','背包'))+btn('view','◉')+'</div>'
}
function gearText(){return r.automatic?t('Auto shift','自动变速'):t('Manual','手动变速')}
function text(id:string,v:string){
 const el=$(id);if(el.textContent!==v)el.textContent=v
}
function hud(){
 const zh=language==='zh'
 text('clock','☀ '+r.clock);text('place',parts[r.section][zh?0:1])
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
 if(r.hold>0)prompt=r.message[zh?0:1]+' · '+Math.ceil(r.hold)+'s'
 else if(r.oneHand>r.time&&r.bump-r.m<40)prompt=t('One hand · slow for the bump','前方有坎 · 单手请减速')
 else if(r.time<r.messageUntil)prompt=r.message[zh?0:1]
 else if(r.bump-r.m<34)prompt=t('Lift before the stripe · W','接近黄线时提车 · W')
 else if(hills.some(x=>x-r.m>0&&x-r.m<44))prompt=t('Climb · shift down now','坡前减挡 · 换到 1–3 挡')
 else if(glide(r.m))prompt=t('Coast · tap brake','下坡停踩 · 点刹')
 else if(wind(r.m))prompt=t('Tailwind · 7–8','顺风 · 7–8 挡')
 else if(uphill(r.m))prompt=t('Ease off to shift','上坡 · 松脚再换挡')
 else if(r.speed<3||r.m<65)prompt=t('Alternate left & right to pedal','左右交替踩踏 · 键盘 ← →')
 else if(r.m<130)prompt=t('Stay in blue · A / D','蓝道骑行 · A / D 转向')
 text('notice',prompt)
 ui.classList.toggle('gold',r.shining>r.time||r.combo>=3)
 if(!heldStick)$('knob').style.transform='translateX('+27*r.side+'px)'
 for(const [i,b] of Array.from($('feet').children).entries())b.classList.toggle('next',r.foot===(i?-1:1))
}
function act(id:string){
 unlock()
 if(id==='restart'){location.href=location.pathname;return}
 if(id==='lang'){selectLanguage(language==='en'?'zh':'en');return}
 if(id==='audio'){mute=!mute;if(!mute){unlock();sound('bell')}return}
 if(id==='pause'){paused=!paused;resetKeys();return}
 if(id==='go'){mode='ride';sound('bell');return}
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
 case 'point':r.oneHand=r.time+1;break
 case 'bag':if(r.use('drink'))r.tip('运动饮料 · 体力 +50','Energy +50');break
 }
}
let heldStick=0,braking=0
const keys=new Set<string>(),bindings:Record<string,string>={ArrowLeft:'left',ArrowRight:'right',KeyW:'hop',KeyQ:'lower',KeyE:'higher',KeyF:'point',KeyS:'brake',Space:'bell',KeyV:'view',Escape:'pause',KeyB:'bag'}
function resetKeys(){heldStick=braking=r.side=0;r.brake=false;keys.clear()}
function steer(){r.side=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))}
addEventListener('keydown',e=>{
 if(e.repeat)return
 if(e.code in bindings||['KeyA','KeyD'].includes(e.code)){e.preventDefault();keys.add(e.code);steer();act(bindings[e.code])}
})
addEventListener('keyup',e=>{keys.delete(e.code);steer();if(e.code==='KeyS')r.brake=false})
addEventListener('blur',resetKeys)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='ride'&&!debug){paused=true;resetKeys()}})
function drag(e:PointerEvent){
 if(heldStick!==e.pointerId||!$('stick'))return
 const b=$('stick').getBoundingClientRect()
 const x=clamp((e.clientX-b.left-b.width/2)/(b.width*.35),-1,1)
 r.side=Math.abs(x)<.13?0:x;$('knob').style.transform='translateX('+x*b.width*.26+'px)'
}
const swipes=new Map<number,number>()
document.addEventListener('pointerdown',e=>{
 const el=e.target as Element
 const a=el.closest<HTMLElement>('[data-act]')?.dataset.act
 if(el.closest('#stick')){heldStick=e.pointerId;drag(e)}
 if(a==='brake')braking=e.pointerId
 if(a)act(a)
 if(mode==='ride')swipes.set(e.pointerId,e.clientY)
})
addEventListener('pointermove',drag)
function release(e:PointerEvent){
 if(e.pointerId===braking){braking=0;r.brake=false}
 if(e.pointerId===heldStick){heldStick=0;r.side=0}
 if(e.type==='pointerup'&&(swipes.get(e.pointerId)??0)-e.clientY>48&&mode==='ride'&&!paused)r.hop()
 swipes.delete(e.pointerId)
}
addEventListener('pointerup',release);addEventListener('pointercancel',release)
let drum=0
function loop(now:number){
 const dt=clamp((now-previous)/1000,0,.25);previous=now
 if(!paused&&mode==='ride'){
   r.advance(dt)
   if(r.combo>=3&&r.time>drum){drum=r.time+.42;sound('drum')}
   if(r.ending)mode='end'
 }
 if(painted!==mode+language+paused+mute)drawUI()
 if(mode==='ride'&&!paused)hud()
 view.draw(r,(now-start)/1000,mode==='intro',angle)
 requestAnimationFrame(loop)
}
loop(performance.now());$('launch').remove()
