import {storyButton} from './afterword'
import {t,language} from '../core/language'
import {Adventure,lyrics,pointables,spots} from './story'
import {clamp,penalties,hhmm,energyStars} from './ride'
import {lines} from './lines'
export const btn=(id:string,text:string,cls='')=>'<button type="button" data-act="'+id+'" class="'+cls+'">'+text+'</button>'
const choose=(key:string,name:string,cls='')=>btn('a:'+key,name,cls)
const pick=(v:string[])=>v[language==='en'?1:0]
export function subtitles(id:string){
 const v=lines[id]
 if(!v)return ''
 return '<span>'+v[0]+'</span><small>'+v[1]+'</small>'
}
export const labels:Record<string,[string,string]>={
 companion:['小鸟豆豆','Bean the bird'],flip:['空翻 360°','Backflip'],
 play:['攀岩墙','Climbing wall'],slide:['滑梯','Slide'],plane:['飞机','Plane'],bird:['白鹭','Egret'],rare:['琵鹭','Spoonbill'],thirst:['喝水','Water'],hungry:['饼干','Biscuit'],dog:['柯基','Corgi'],boat:['帆船','Sailboat'],bell:['按铃','Bell'],steer:['扶稳车把','Steer'],help:['修车','Repair'],signal:['红灯','Red light'],pee:['洗手间','Restroom'],comfort:['哄敦敦','Comfort'],sing:['儿歌','Song'],sleep:['好梦','Dream'],why:['高架桥','Bridge'],fish:['鱼','Fish'],helmetWhy:['头盔','Helmet'],ping:['接球','Catch'],photo:['合影','Portrait'],climb:['攀岩','Climb'],wheel:['摩天轮','Wheel']
}
export function map(r:Adventure,big=false){
 const p=(m:number)=>m<5450?[28,8+m/68]:[28+(m-5450)*.11,88]
 const path='M28 8V88H89'
 const pin=(m:number,cls='')=>{
   const [x,y]=p(m)
   return '<circle cx="'+x+'" cy="'+y+'" r="'+(cls==='you'?5:3.6)+'" class="'+cls+'"/>'
 }
 const targets=r.task==='play'?[2915]:r.task==='slide'?[5810]:r.task!=='pee'?[]:
   r.request?.choice==='back'?[3070]:r.request?.choice==='ahead'?[4490]:[3070,4490]
 const pips=[3070,4490,5810]
 const next=Math.min(6000,Math.floor(r.m/500+1)*500)
 return '<svg viewBox="0 0 106 100" class="chart"><path d="'+path+'"/>'+pips.map(x=>pin(x,'wc')).join('')+pin(next,'nextStop')+targets.map(x=>pin(x,'flash')).join('')+pin(r.m,'you')+
 (big?[[8,'西乡','Xixiang'],[30,'西乡河','River'],[49,'运动公园','Sports park'],[65,'红绿灯','Crossing'],[77,'前海','Qianhai'],[96,'欢乐港湾','Bay Glory']].map(([y,zh,en])=>'<text x="38" y="'+y+'">'+t(String(en),String(zh))+'</text>').join(''):'')+'</svg>'
}
export function bag(r:Adventure){
 const items:{id:keyof Adventure['bag'],icon:string,zh:string,en:string}[]=[
   {id:'water',icon:'M8 5h8v4l3 3v11H5V12l3-3z M8 2h8M5 16h14',zh:'水壶 · 解渴消暑',en:'Water · cool off'},
   {id:'biscuit',icon:'M4 5L19 3L21 20L6 22Z M9 9h1m5 3h1m-5 5h1',zh:'饼干 · 填肚子',en:'Biscuit · hunger'},
   {id:'candy',icon:'M12 15v8M12 15a6.5 6.5 0 1 0 0-13a6.5 6.5 0 0 0 0 13M10 10q5 1 3-4',zh:'棒棒糖 · 开心 +30',en:'Candy · joy +30'},
   {id:'drink',icon:'M7 3h10v19H7zM14 6l-4 6h4l-3 6',zh:'运动饮料 · 体力 +50',en:'Drink · legs +50'}]
 return '<h2>'+t('Saddlebag','帆布挎包')+'</h2><div class="bag">'+items.map(v=>{
   const n=r.bag[v.id]
   return btn('use:'+v.id,'<svg viewBox="0 0 25 25"><path d="'+v.icon+'"/></svg><span>'+t(v.en,v.zh)+'</span><b>'+(n?'× '+n:t('Empty','空'))+'</b>',n?'item':'item empty')
 }).join('')+'</div>'+(r.oily?btn('wipe',t('Wipe hands','擦掉链条油'),'primary'):'')+btn('close',t('Close','收起'))
}
function reason(id:string){
 switch(id){
 case 'helmetWhy':return [t('A windy hairdo','风在剪头发'),t('We wear ours','我们戴好自己的'),t('What do you think?','你觉得呢？')]
 case 'fish':return [t('Fish need plasters too','小鱼也要创可贴'),t('Let it swim home','放它回家'),t('Shall we ask?','问问小鱼？')]
 default:return [t('It loves the sea','桥也想看海'),t('Cars up above','上面跑汽车'),t('What do you think?','你猜呢？')]
 }
}
export function prompt(r:Adventure){
 const a=r.request;if(!a)return ''
 const id=a.id,skip=choose('skip',t('Ride on','继续骑'))
 let html=''
 if(pointables.includes(id)){
   const h=pick(labels[id])
   html=h+' · '+choose('point',a.step?t('Tap again! · F','再按一次！· F'):t('Double tap · F ×2','连按两次 · F ×2'),'primary')
 }else if(id==='play'||id==='slide'||id==='again'){
   html=(r.promises>r.time?t('At the next pillar','等到下个桥墩'):choose('stop',id==='slide'?t('Slide · 24s','滑梯 24 秒'):id==='again'?t('Again','再玩一次'):t('Climb · 24s','停车攀岩 24 秒'),'primary'))+
   (id==='play'&&!r.promises&&r.banned<=r.time?choose('later',t('Promise +10s','拉钩 +10秒')):'')+skip
 }else if(id==='climb'){
   html='<h2>'+t('Tap in order on the gold beat','金色亮起时，按顺序托她向上爬')+'</h2><div class="grip"><i></i></div><div class="wall">'+(r.played?[1,3,0,2,4]:[0,2,1,3,4]).map(i=>choose(String(i),i<a.step?'✓':String(i+1),i<a.step?'past':a.step===i?'hold':'')).join('')+'</div>'
 }else if(id==='catch'){
   html='<strong>'+t('Catch her in the gold zone','滑到金色区间时接住她')+'</strong><div class="slide"><b></b></div>'+choose('catch',t('Catch','接住'),'primary')
 }else if(id==='steer'||id==='bell'){
   html=a.step?(id==='bell'?t('Listen to that bell!','敦敦按铃中'):t('Counter-steer to stay centred','反向稳住 · 守住蓝道中心')):choose('yes',id==='bell'?t('Lend bell','让她按铃'):t('Help her steer','让她扶车把'),'primary')+skip
 }else if(id==='thirst'||id==='hungry'){
   html=btn('bag',t('Open bag','翻背包'),'primary')+skip
 }else if(id==='dog'){
   html=(a.step?'':choose('ask',t('Ask first','先问阿姨'),'primary'))+choose('pet',a.step?t('Pet','轻轻摸摸'):t('Reach out','直接伸手'))+skip
 }else if(id==='sing'){
   const i=Math.min(5,Math.floor(r.session/3))
   html='<small>'+t('Sing in the gold zone','跟着拍子，在金色区间接唱')+' · '+a.score+'/4</small><h2>'+lyrics[i]+'</h2><div class="beat"><b>♫</b></div>'+choose('sing',t('Sing','接唱'),'primary')
 }else if(id==='comfort'){
   const opts=[t('Hug','抱抱'),t('Joke','讲笑话'),t('Silly face','做鬼脸')]
   html=opts.map((x,i)=>choose(String(i),x,i===a.step%3?'lit':'')).join('')
 }else if(id==='signal'){
   html=t('Pull down to stop · ↓ / S','红灯 · 下拉刹停 ↓ / S')+choose('stop',t('Stop & sing','停车接唱'),'primary')
 }else if(id==='pee'){
   html=!a.choice?choose('back',t('Turn back · 30s','掉头找 ① · 30秒'))+choose('ahead',t('Ahead · refill','前往 ② · 补水'),'primary'):
    r.m<r.rest?t('Restroom in ','距洗手间 ')+Math.ceil(r.rest-r.m)+' m':choose('stop',t('Stop here','停车上洗手间'),'primary')
   html+='<div class="urgency"><i></i></div>'
 }else if(['why','fish','helmetWhy'].includes(id)){
   html=a.step?choose('answer',t('Listen to her','听她的回答'),'primary'):reason(id).map((x,i)=>choose(String(i),x)).join('')
 }else if(id==='fork'){
   html=choose('skip',t('Main road','走正路'))+choose('short',r.checked?t('Rubble · save 10s','碎石近道 · 省10秒'):t('Unchecked tyres · risky','未查车胎 · 近道易扎胎'))
 }else if(id==='help')html=choose('help',t('Help the boy · 10s','帮男孩挂链 · 10秒'),'primary')+skip
 else if(id==='photo')html=choose('wait',t('Join · 6s','等拍合影 · 6秒'))+choose('bypass',t('Uneven detour','绕行 · 颠簸'))
 else if(id==='shoe')html=choose('shoe',t('Get shoe · 10s','回去捡鞋 · 10秒'))+skip
 return '<article class="'+(r.activity?'activity':'choice')+'"><small id="deadline"></small>'+html+'</article>'
}
export function diary(r:Adventure,album:Map<string,string>){
 const graph=r.history.map(([x,y])=>(12+x*276/Math.max(1,r.elapsed))+','+(62-y*.52)).join(' ')
 const marks=r.history.map(([x,y],i)=>{
   const change=i?y-r.history[i-1][1]:0
   if(Math.abs(change)<10)return ''
   const dx=12+x*276/Math.max(1,r.elapsed),dy=62-y*.52
   return '<g transform="translate('+dx+' '+dy+')"><circle r="4.6" fill="'+(change>0?'#2a7b71':'#ad452c')+'"/><path d="M-2 -1h.9M1 -1h.9M-2 1Q0 '+(change>0?4:-1)+' 2 1" stroke="#fff9ee" stroke-width=".9" fill="none"/></g>'
 }).join('')
 const name=(id:string)=>labels[id]?pick(labels[id]):id
 const list=(v:string[])=>v.map(id=>'<i>'+name(id)+'</i>').join(' ')||'—'
 const score=Math.round((r.happy*.56+r.civility*.28+Math.min(16,r.best*2))*(r.ending===3?.8:1))
 return '<div class="veil"><article class="page diary"><small>SHENZHEN · 2026　 /　'+r.clock+'</small><h2>'+t('Our ride','敦敦的骑行日记')+'</h2><p>'+t('Dundun gives Dad ','敦敦给爸爸打了 ')+score+t(' out of 100.',' 分。')+t('  Courtesy ','　文明 ')+r.civility+t('　Combo ','　连击 ')+r.best+'</p>'+
 '<svg viewBox="0 0 300 70"><path d="M12 10V63H288" stroke="#ab8759" fill="none"/><polyline fill="none" stroke="#ae4d2e" stroke-width="2" points="'+graph+'"/>'+marks+'</svg>'+
 '<small>'+t('Dundun’s joy · ','开心曲线 · ')+Math.round(r.happy)+'/100</small>'+
 '<p>'+t('Energy stars collected ','收集能量星 ')+r.stars+' / '+energyStars.length+'</p>'+
 (r.park.ramps||r.park.pet?'<p>'+t('Bonus points ','趣味分 ')+r.park.points+t(' · Jumps ','　腾空 ')+r.park.ramps+t(' · Flips ','　空翻 ')+r.park.flips+(r.park.pet?t(' · Bird hits ','　豆豆命中 ')+r.park.hits:'')+'</p>':'')+
 '<h3>'+t('Stickers','今天的贴纸')+'</h3>'+list(r.stickers)+
 '<h3>'+t('Sightings','路上遇见')+'</h3>'+list(r.finds)+
 '<h3>'+t('Our album','纪念相册')+'</h3>'+Array.from(new Set(r.photos)).map(tag=>album.has(tag)?'<figure tabindex="0" role="button"><img src="'+album.get(tag)+'" alt="'+name(tag)+'"><figcaption>'+name(tag)+'</figcaption></figure>':name(tag)).join('')+
 '<h3>'+t('Our mistakes','今天犯过的错')+'</h3>'+(Array.from(new Set(r.penalties)).map(id=>pick(penalties[id])).join(' · ')||t('All clear','一路顺利'))+
 '<p>'+subtitles(r.memory[0]||(r.ending===1?'X38':r.ending===2?'X33':'B14'))+'</p><strong>'+[t('Same time tomorrow.','明天，还和你一起。'),t('Next time we set off earlier.','下次早点出发。'),t('We saw the lights together.','没关系，我们看到了呀。')][r.ending-1]+'</strong><small>'+t('Guitar','吉他配乐')+' · 伍伍慧《風と自転車》</small><br>'+btn('restart',t('Again','再骑一次'),'primary')+storyButton()+'<a href="/#shanhai">'+t('Chapters','返回选章')+'</a></article></div>'
}
