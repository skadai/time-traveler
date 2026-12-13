import {clamp,SCALE} from './ride.ts'
import type {Adventure} from './story.ts'

// Distances follow the route counter. Physics and the mesh share the same lip.
export const lips=[2515,3090,3370]
export const runUp=5.2*SCALE,lipHeight=.84
export const rampY=(gap:number)=>lipHeight*clamp(1-gap/runUp)**2
export const smooth=(u:number)=>clamp(u)**2*(3-2*clamp(u))
export const incidents=[
 {kind:'spit',m:366,x:2.36},{kind:'karaoke',m:1104,x:2.48},{kind:'scooter',m:2120,x:-1.46},
 {kind:'spit',m:3610,x:2.21},{kind:'karaoke',m:4770,x:2.40},{kind:'scooter',m:5310,x:-1.46}
] as const
export const titles={spit:['随地吐痰','Spitting'],karaoke:['外放唱歌','Loud karaoke'],scooter:['电动车逆行','Wrong way']}
export class Park {
 ramps=0; flips=0; landed=-10; launch=-10; duration=0; spin=-1; armed=0
 pet=false; caught=-10; hits=0; target=-1; sent=-10; nextNote=0
 people=incidents.map(c=>({...c,x:Number(c.x),at:Number(c.m),hit:-10,stopped:false,collided:false}))
 get points(){return this.hits*50+this.flips*100}
 get missed(){return this.spin>.34}
 get flying(){return this.duration>0}
 near(m:number){return lips.find(l=>l>=m&&l-m<48)??0}
 progress(t:number){return this.flying?clamp((t-this.launch)/this.duration):0}
 get trick(){return this.flying&&this.spin>=0}
 // A full rotation about the combined centre of mass, with eased takeoff and landing.
 pose(r:Adventure){
   const u=this.progress(r.time),lip=this.near(r.m)
   const g=lip-r.m
   if(!this.flying){
     if(!lip||g>runUp+2||Math.abs(r.x)>1.24)return {y:0,tilt:0,turn:0}
     const front=g-.62*SCALE
     const f=front<0?lipHeight-front*2*lipHeight/runUp:rampY(front),b=rampY(g+.55*SCALE)
     return {y:b+(f-b)*.47,tilt:Math.atan2(f-b,1.17),turn:0}
   }
   const side=clamp((u-this.spin)/(1-this.spin))
   const y=lipHeight*(1-u)+.5*7.8*this.duration**2*u*(1-u)
   const tilt=.31*(1-smooth(u/.44))-.16*Math.sin(Math.PI*u)
   return {y,tilt,turn:this.trick?(this.missed?1.88*Math.sin(Math.PI*side):Math.PI*2*smooth(side)):0}
 }
 jump(r:Adventure){
   if(!r.moving||r.walking)return false
   if(this.flying){
     if(this.duration>1&&this.spin<0&&this.progress(r.time)<.74){this.spin=this.progress(r.time);r.sound('flip')}
     return true
   }
   const lip=this.near(r.m)
   if(!lip)return false
   this.armed=lip
   r.sound('ping')
   return true
 }
 wild(r:Adventure){
   return !this.pet&&r.m>=23&&r.m<5300&&!this.near(r.m)&&!this.flying&&
     (r.m<154||this.people.some(p=>p.at-r.m<154&&p.at-r.m>12)||r.task==='bird'||r.task==='rare')
 }
 mark(r:Adventure){
   if(!this.pet||this.target>=0||r.ending)return -1
   return this.people.findIndex(p=>p.hit<0&&p.at-r.m>=5&&p.at-r.m<75)
 }
 useBird(r:Adventure){
   if(!r.moving||r.mini||r.ending)return
   if(this.wild(r)){
     this.pet=true;this.caught=r.time;r.sound('chirp');r.stickers.push('companion')
     r.tip('豆豆跟上啦！','Bean is following you!');return
   }
   const i=this.mark(r)
   if(i<0)return
   this.target=i;this.sent=r.time;r.sound('swoop')
 }
 step(r:Adventure,old:number,dt:number){
   if(this.flying&&r.time-this.launch>=this.duration){
     this.duration=0;this.landed=r.time
     if(this.missed){
       r.addTime(3);r.speed*=.66;r.hit=r.time;r.breakCombo();r.sound('bump')
       r.tip('起翻太晚 · 颠了一下 −3 秒','Late flip · lost 3 s')
     }else if(this.spin>=0){
       this.flips++;r.trick('空翻 360° · 漂亮落地','360° backflip · landed');r.mood(5)
       if(this.flips===1)r.stickers.push('flip')
     }else r.sound('land')
   }
   const lip=this.near(old)
   if(lip&&old<lip&&r.m>=lip){
     if(Math.abs(r.x)<=1.24&&!r.walking&&r.speed>4){
       this.ramps++;this.launch=r.time-(r.m-lip)/(r.speed*SCALE/3.6)
       this.duration=r.speed>=11?1.26+.24*clamp((r.speed-11)/12):.62
       this.spin=this.armed===lip&&this.duration>1?0:-1
       r.sound(this.trick?'flip':'lift')
     }
     this.armed=0
   }
   for(const p of this.people){
     const d=p.at-r.m
     if(p.kind==='scooter'&&d<104&&d>-35&&!p.stopped){
       p.at-=dt*SCALE*3.7
       if(d<2.6&&d>0&&!p.collided&&Math.abs(p.x-r.x)<.61){
         p.collided=true;r.contact('bike')
       }
     }
     if(p.kind!=='karaoke'&&p.hit<0&&d>0&&d<69&&r.once('warn'+p.m))r.sound(p.kind)
     if(p.kind==='karaoke'&&p.hit<0&&d<69&&d>0&&r.time>=this.nextNote){
       r.sound('karaoke');this.nextNote=r.time+.46
     }
   }
   if(this.target<0)return
   const p=this.people[this.target],age=r.time-this.sent
   if(age>=.56)p.stopped=true
   if(age>=1.02&&p.hit<0){
     p.hit=r.time;this.hits++;r.sound('splat');r.mood(3)
     const [zh,en]=titles[p.kind]
     r.tip(zh+' · 命中！',en+' · Splat!')
   }
   if(age>=2.18)this.target=-1
 }
}
