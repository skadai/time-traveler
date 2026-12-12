import { t } from '../core/language'
export type Coat = 'black' | 'grey'
export const length = 1200
export const deadline = 118
export const gate = 940
export const stops = [0, 86, 306, 620, 874]
export const stages = () => [t('Palace Square','冬宫广场'), t('Red Bridge Market','红桥早市'), t('Catherine Canal','叶卡捷琳娜运河'), t('Haymarket','干草广场'), t('The Drums','鼓声')]
export const events = [
  [124,'boy'],[331,'river'],[429,'basket'],[710,'march'],[1020,'woman'],
] as const
export type Choice = (typeof events)[number][1]
export type Kind = 'coin'|'order'|'sledge'|'citizen'|'log'|'crack'|'shoe'|'tea'|'fish'|'student'
export type Item = {d:number,x:number,k:Kind}
export function lane(i: Item, time: number) {
  if(i.k==='citizen') return i.x+Math.sin(time*.86+i.d)*2.45
  return i.x
}
export const road = (d:number) => 9*Math.sin(d/39)+4.5*Math.sin(d/23)+8*Math.sin(d/82)
export const heading = (d:number) => Math.atan((road(d+1)-road(d-1))*.5)
export const items:Item[] = []
function place(d:number,x:number,k:Kind){items.push({d,x,k})}
// Curated sight lines keep props clear of the rescue scenes and the gate.
place(35,2,'shoe')
place(73,0,'log')
place(162,3.1,'tea')
place(222,-3,'coin')
place(662,2.7,'coin')
place(901,-3.1,'coin')
place(198,-2.7,'sledge')
place(237,1,'citizen')
place(275,-3,'shoe')
place(301,2.6,'log')
place(380,-1.8,'crack')
place(476,2.7,'crack')
place(504,-1.8,'crack')
place(537,-4.6,'fish')
place(568,.2,'crack')
place(602,1.75,'shoe')
place(638,-1,'citizen')
place(675,4,'tea')
place(754,-1,'sledge')
place(810,4,'student')
place(853,-2.7,'log')
place(888,2.5,'shoe')
place(980,-2,'sledge')
place(1067,0,'citizen')
place(1108,1.5,'log')
items.sort((a,b)=>a.d-b.d)
export const limit = (d:number,crowd:boolean) => d>=910&&d<962 ? 3.6+Math.min(2.3,Math.max(0,925-d,d-950)*.2) : crowd && d>1040 && d<1140 ? 3.4 : 5.9
export type KeyState = {turn:number; push:boolean; brake:boolean; jump:boolean; reach:boolean}
export const rest:KeyState={turn:0,push:false,brake:false,jump:false,reach:false}
export type Mode = 'ride'|'choice'|'late'|'witness'|'result'|'early'
export type Cue = 'impact'|'pick'|'rewind'|'bell'|'jump'|'stamp'|'slip'|'mallet'
function initial(coat:Coat){
  return {coat,d:0,x:0,v:0,vx:0,y:0,vy:0,clock:0,stamina:100,good:0,errors:0,stun:0,slip:0,tired:false,
    stage:0,next:0,seal:'intact' as 'intact'|'loose'|'dropped'|'lost',dropAt:0,dropX:0,coins:0,hasPistol:false,
    gateMethod:'none' as GateMethod,reach:0,hand:1,grasp:false,handX:0,shoes:0,drinks:0,recovered:false,
    cleared:false,ice:false,boy:false,basket:false,wait:false,shortcut:false,crowd:false,
    cards:[] as number[],used:[] as number[],early:0,perfect:false,seconds:0, mode:'ride' as Mode}
}
export type GateMethod='none'|'seal'|'bribe'|'witness'|'forced'
export type Run=ReturnType<typeof initial>
export function arrivalState(s:Run){
  return {
    seal:s.seal==='intact'||s.seal==='loose'?'intact' as const:'lost' as const,
    hasPistol:s.hasPistol,gateMethod:s.gateMethod,
    timing:s.mode==='late'||s.clock>=deadline?'late' as const:s.perfect?'perfect' as const:'early' as const,
  }
}
export function gateRoute(s:Run):GateMethod {
  if(s.cleared)return s.gateMethod
  if(arrivalState(s).seal==='intact')return 'seal'
  if(s.x< -1.3&&s.coins)return 'bribe'
  if(s.x>1.3&&(s.boy||s.basket))return 'witness'
  return 'forced'
}
// Only the three remaining conversations can stop the clock.
export function opportunity(s:Run){
  if(s.next===0&&s.d>=88&&s.d<130)return {id:'boy',at:129.5,x:1.05} as const
  if(s.next===2&&s.d>=392&&s.d<435)return {id:'basket',at:434,x:1.35} as const
  if(s.d>=773&&s.d<811&&!s.hasPistol)return {id:'student',at:810,x:4} as const
}
export const reachPose=(s:Run)=>{
  const near=opportunity(s)
  if(near&&s.grasp)return (near.x<s.x?-1:1)*.32*clamp((36-near.at+s.d)/17,0,1)
  return s.hand*Math.min(1,Math.sin(Math.PI*clamp(s.reach/.82,0,1))*1.13+.32*clamp((s.reach-.55)/.27,0,1))
}
const copy=(r:Run):Run=>({...r,cards:r.cards.slice(),used:r.used.slice()})
export const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v))
export class Ride {
  s:Run
  checkpoint:Run
  usedWatch=false
  history:Run[]=[]
  private sample=0
  constructor(coat:Coat,public say:(text:string,cue?:Cue)=>void=()=>{}){
    this.s=initial(coat)
    this.checkpoint=copy(this.s)
  }
  card(n:number){
    if(!this.s.cards.includes(n)) this.s.cards.push(n)
  }
  retry(){
    this.s=copy(this.checkpoint)
    this.history=[]
    this.sample=0
  }
  rewind(){
    if(this.usedWatch || this.s.mode!=='ride'||!this.history.length)return
    this.usedWatch=true
    this.s=copy(this.history[0])
    if(this.checkpoint.stage>this.s.stage)this.checkpoint=copy(this.s)
    this.history=[]
    this.say(t('Waterloo · Time reversed','滑铁卢 · 时间倒转'),'rewind')
  }
  choice(option:number){
    const s=this.s
    if(s.mode!=='choice')return
    const id=events[s.next][1]
    if(id==='boy'||id==='basket'||(id==='march'&&option===2&&!s.boy))return
    s.mode='ride'
    s.next++
    s.stamina=Math.min(100,s.stamina+20)
    if(id==='river'){
      s.ice=option===0
      if(!s.ice)s.clock+=4
      this.say(s.ice?t('Leap the cracks or steer around them','绕开裂纹，或跳跃通过'):t('Embankment · 4 s detour','沿岸绕行 · 多用 4 秒'),'bell')
    }
    if(id==='march'){
      if(option===0){s.wait=true;s.good+=2;s.clock+=4;this.say(t('The road clears · Kindness +2','人群让开 · 善意 +2'),'bell')}
      if(option===1){s.good--;this.say(t('Keep to the gap · Kindness −1','从空隙通过 · 善意 −1'))}
      if(option===2){s.shortcut=true;s.x=-3.4;s.vx=0;this.card(3);this.say(t('Through the courtyard · 60 m saved','穿堂院 · 少走 60 米'),'pick')}
    }
    if(id==='woman'&&option===0){
      s.crowd=true;s.good+=2;this.card(4);this.say(t('The crowd is closing in · Kindness +2','人群涌来 · 善意 +2'),'bell')
    }
    this.checkTime()
  }
  private jolt(){
    const s=this.s
    if(s.cleared||s.seal==='lost'||s.seal==='dropped')return
    if(s.seal==='intact'){
      s.seal='loose'
      this.say(t('Strap frayed · Another impact will tear it','封袋系带松了 · 再撞会脱落'))
      return
    }
    s.seal='dropped'
    s.dropAt=s.d+32
    s.dropX=s.x>0?-2.6:2.6
    // Keep the recovery line outside the next obstacle's hit radius.
    const hazard=items.find(i=>Math.abs(i.d-s.dropAt)<9&&['log','sledge','crack','citizen'].includes(i.k))
    if(hazard)s.dropX=hazard.x>=0?-3.2:3.2
    this.say(t('The order slipped free! Ride over it','赦免令掉了！骑过去捡回'))
  }
  private interact(input:KeyState){
    const s=this.s
    const near=opportunity(s)
    if(!near){s.grasp=false;return}
    const delta=near.at-s.d
    const dx=near.x-s.x
    // Buffer a single press on approach, then reach as the horse draws alongside.
    if(input.reach&&s.seal!=='dropped')s.grasp=true
    if(!s.grasp||delta>Math.max(3,s.v*.38)||Math.abs(dx)>2.35||s.y>.45)return
    s.reach=.82;s.hand=dx<0?-1:1;s.handX=s.x+s.hand*1.03;s.grasp=false
    if(near.id==='student'){
      s.hasPistol=true;s.used.push(810);this.card(6)
      this.say(t('The student entrusts you with his father’s old pistol','学生把父亲留下的旧枪托付给了你'),'pick')
      return
    }
    s.next++;s.stamina=100;s.good+=2
    if(near.id==='boy'){
      s.boy=true;this.card(1)
      this.say(t('He is safe · He knows a shortcut','学徒脱险 · 他指向一条近路'),'pick')
    }else{
      s.basket=true;this.card(2)
      this.say(s.ice?t('Basket saved · Watch for gold ice markers','筐接住了 · 留意薄冰金标'):t('The washerwoman will vouch for you','洗衣妇愿为你作证'),'pick')
    }
  }
  checkTime(){
    if(this.s.clock>=deadline){this.s.mode='late';this.s.v=0;return true}
    return false
  }
  arrive(){
    const s=this.s
    if(this.checkTime())return
    s.early=Math.max(0,deadline-8-s.clock)
    s.perfect=s.early===0
    s.seconds=Math.max(20,60-s.early*40/15)
    s.mode=s.early>15?'early':'witness'
    s.v=0
    if(s.perfect)this.card(7)
    if(s.wait)this.card(8)
    this.say('', 'bell')
  }
  hit(d:number,k:Kind){
    const s=this.s
    s.used.push(d)
    if(k==='coin'){
      s.coins++;this.say(t('Silver rouble · Kept in your satchel','捡到一枚银卢布 · 已收入行囊'),'pick')
    }else if(k==='shoe'||k==='tea'){
      if(k==='shoe')s.shoes++;else s.drinks++
      s.stamina=Math.min(100,s.stamina+30)
      if(k==='tea')this.card(0)
      this.say((k==='tea'?t('Hot sbiten','热蜂蜜饮'):t('Horseshoe','马蹄铁'))+t(' · Stamina restored',' · 体力恢复'),'pick')
    }else if(k==='fish'){
      this.card(5);this.say(t('Moment · Beneath the ice','瞬间 · 冰下的鱼影'),'pick')
    }else if(k==='crack'){
      s.slip=s.coat==='grey'?.62:1;s.errors++;s.stamina=Math.max(0,s.stamina-(s.coat==='grey'?8:16))
      s.vx=s.x<0?4:-4
      this.say(t('Thin ice · Lost footing','薄冰 · 马蹄打滑'),'slip')
    }else{
      const person=k==='citizen'
      const cost=person?3:4
      s.clock+=cost;s.errors++;s.stun=.95;s.v=0;s.stamina=Math.max(0,s.stamina-15)
      const obstacle=items.find(i=>i.d===d)
      const side=obstacle?lane(obstacle,s.clock):0
      s.vx=(Math.abs(s.x)>3?-Math.sign(s.x):Math.sign(s.x-side)||1)*7.8
      if(person)s.good--
      this.say(person?t('Pedestrian · 3 s lost · Kindness −1','行人 · 损失 3 秒 · 善意 −1'):t('Collision · 4 s lost','碰撞 · 损失 4 秒'),'impact')
    }
    if(k==='crack'||k==='sledge'||k==='log'||k==='citizen')this.jolt()
  }
  step(dt:number,input:KeyState){
    const s=this.s
    if(s.mode!=='ride')return
    if(this.sample<1e-8) {
      this.history.push(copy(s))
      if(this.history.length>100)this.history.shift()
      this.sample+=.1
    }
    this.sample-=dt
    s.reach=Math.max(0,s.reach-dt)
    s.clock+=dt
    if(this.checkTime())return
    if(s.stun>0){
      s.stun-=dt
      s.x=clamp(s.x+s.vx*dt,-limit(s.d,s.crowd),limit(s.d,s.crowd))
      s.vx*=Math.exp(-dt*3)
      return
    }
    if(s.stamina<=0)s.tired=true
    if(s.stamina>=30)s.tired=false
    const grey=s.coat==='grey'
    const run=input.push&&!input.brake&&!s.tired&&s.slip<=0
    s.stamina=clamp(s.stamina+dt*(run?(grey?-3.3:-4.35):input.brake?22:14),0,100)
    const cautious=!s.cleared&&s.d>gate-19&&gateRoute(s)!=='seal'
    const target=input.brake?0:cautious?7:s.tired?11.5:run?(grey?17:19):grey?12.5:13
    s.v+=clamp(target-s.v,-dt*20,dt*10)
    if(s.slip>0){s.slip-=dt;s.v*=Math.exp(-1.1*dt)}
    else s.vx+=(input.turn*6.5-s.vx)*(1-Math.exp(-dt*(s.y?3.8:9)))
    const edge=limit(s.d,s.crowd)
    s.x=clamp(s.x+s.vx*dt,-edge,edge)
    if(input.jump&&s.y===0&&s.v>2&&s.slip<=0){s.vy=5.6;this.say('','jump')}
    s.vy-=12*dt
    s.y=Math.max(0,s.y+s.vy*dt)
    if(!s.y)s.vy=0
    const previous=s.d
    s.d=Math.min(length,s.d+s.v*dt)
    if(s.basket&&s.ice&&s.d<620&&items.some(i=>i.k==='crack'&&i.d-46>previous&&i.d-46<=s.d))this.say('','mallet')
    if(s.shortcut&&s.d>=730&&s.d<790){if(s.seal==='dropped'&&s.dropAt<790)s.dropAt+=60;s.d+=60;s.x=-3.4}
    if(s.seal==='dropped'){
      if(Math.abs(s.d-s.dropAt)<1.8&&Math.abs(s.x-s.dropX)<1.65&&s.y<.6){
        s.seal='intact';s.recovered=true
        this.say(t('Order recovered · Strap retied','赦免令捡回来了 · 重新系好'),'pick')
      }else if(s.d>s.dropAt+1.8){
        s.seal='lost';this.say(t('Order lost · R to rewind if available','赦免令遗失 · 可用怀表倒转'),'slip')
      }
    }
    if(!s.cleared&&s.d>=gate){
      const route=s.gateMethod=gateRoute(s)
      s.cleared=true
      if(route==='seal')this.say(t('He sees the wax seal and steps aside','卫兵看清火漆，退到路旁'),'stamp')
      if(route==='bribe'){s.coins--;this.say(t('A coin changes hands · The order is still missing','卫兵收下银币，让开了路 · 你手里仍没有赦免令'),'stamp')}
      if(route==='witness')this.say(s.boy?t('“He saved me!” The guard lets you through','“他救过我！”卫兵听了学徒的话，让开了路'):t('The washerwoman speaks for you','洗衣妇替你作证，卫兵放行'),'bell')
      if(route==='forced'){s.v=1;s.good--;s.stamina=Math.max(0,s.stamina-30);this.say(t('You force your way past · Hooves in pursuit','你闯过岗哨，身后响起追赶的马蹄声'),'impact')}
    }
    this.interact(input)
    if(!s.wait&&!s.shortcut&&s.d>=722&&s.d<724&&Math.abs(s.x-2)>1.25&&!s.used.includes(722))this.hit(722,'citizen')
    for (const item of items) {
      const {d,k}=item
      if(d<s.d-5||s.used.includes(d)||((k==='crack'||k==='fish')&&!s.ice))continue
      if(d>s.d+18)break
      const dx=Math.abs(s.x-lane(item,s.clock))
      if(k==='student')continue
      const half=k==='sledge'?1.8:k==='log'?1.95:k==='crack'?2.2:k==='citizen'?.93:1.5
      if(Math.abs(d-s.d)>(k==='sledge'?2.1:1)||dx>half)continue
      if((k==='log'&&s.y>.58)||(k==='crack'&&s.y>.08))continue
      this.hit(d,k)
    }
    if(this.checkTime())return
    if(s.stage<4&&s.d>=stops[s.stage+1]){
      s.stage++
      this.checkpoint=copy(s)
      this.say(stages()[s.stage],'bell')
    }
    if(s.next<events.length){
      const [at,id]=events[s.next]
      if(id==='boy'||id==='basket'){
        if(s.d>=at+6){s.next++;s.grasp=false}
      }else if(s.d>=at){s.mode='choice';s.v=0}
    }
    if(s.d>=length)this.arrive()
  }
}
export const TOTAL_MOMENTS = 9
export function score(s:Run, collected=s.cards.length){
  const timing=s.mode==='late'||s.clock>=deadline?0:s.perfect?40:Math.round(Math.max(10,38-1.9*s.early))
  const kindness=Math.round(25*clamp(s.good/8,0,1))
  const care=Math.max(0,15-3*s.errors)
  const moments=Math.round(20*clamp(collected/TOTAL_MOMENTS,0,1))
  const points=timing+kindness+care+moments
  const title=points>=85&&s.perfect?t('Life is a gift','生命是一份礼物'):points>=60?t('A minute is an age','一分钟就是一个世纪'):t('A speck of dust','一撮尘土')
  const badges=[]
  if(s.perfect&&s.good===0)badges.push(t('Punctual courier','准时的信使'))
  if(s.perfect&&s.good>=8)badges.push(t('A kind heart','好心人'))
  if(s.ice&&s.shortcut)badges.push(t('Courtyard rider','穿堂院'))
  return {timing,kindness,care,moments,points,title,badges}
}
