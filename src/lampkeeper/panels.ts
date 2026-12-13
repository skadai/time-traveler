import { Run, titles, lanterns, oil, boats, lengths, hazards, deck, pages, forks, refuge, patrols, names, latin } from './run'
import { asset } from './media'
import { t,language } from '../core/language'
export const zh=()=>language==='zh'
export const pair=(line:string[])=>line[+!zh()]
export const $=(id:string)=>document.getElementById(id)!
export const button=(id:string,text:string,kind='')=>'<button type="button" data-do="'+id+'" class="'+kind+'">'+text+'</button>'
export const stamp=(v:number)=>Math.floor(v/60)+':'+String(Math.floor(v%60)).padStart(2,'0')
const paths=[
'M10 6h12v3q6 3 4 13l-3 6H9l-3-6Q4 12 10 9zm1-4h10m-9 14q4-9 8 0t-8 0M7 22h18',
'M3 7h26v19H3z M3 8l13 11L29 8 M6 23l6-7m14 7-6-7',
'M10 8q6-13 12 0l2 17H8z M6 26h20M9 9h14M16 13l4 5-4 4-4-4z',
'M3 10l4-5h18l4 5v17H3z M3 14h26M9 5v22M23 5v22M14 13v5h4v-5',
'M5 12h22L24 28H8z M6 11q10-18 20 0M8 18h16 M8 22h16',
'M4 7l8 4h8l8-4v13q-12 14-24 0zM10 17h2m8 0h2m-7 4h2m-1 1v2']
const icons=paths.map(d=>'<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="'+d+'"/></svg>')
export function items(r:Run){
 const all=[
  [true,t('Olive oil','灯油')+' '+Math.floor(r.oil),t('The red clay jars refill your lamp. A beacon costs 9 oil, a chandelier 6 and the last signal 8. Cover the flame to conserve oil.','沿路的红陶罐能添满油。哨灯用 9 份，吊灯用 6 份，最后发信号要留 8 份。遮灯能省油。')],
  [r.letter,t('Letter','密信'),t('From Giustiniani at 141 m on the wall. Take it to Diedo at 113 m on the quay for a red lens.','城墙 141 米处，朱斯蒂尼亚尼托付的信。交给金角湾 113 米处的迪耶多，换红玻璃。')],
  [r.glass,t('Red lens','红玻璃'),r.acts[1]===2?t('Taken from the last watch post. Raise it at the pier to call the last ship.','从城墙最后一座哨所带来的红玻璃。到码头时，用它发信号，唤来最后的船。'):t('Fit the glass at the Golden Horn. At 159 m on the last road raise the lens for the ship.','在金角湾调好红玻璃。最后一段 159 米处，举起红灯让船靠岸。')],
  [r.chest,t('Manuscripts','手稿箱'),t('Find two blue folios and the scribe at 71 m. The chest slows you and drains stamina faster when running.','大殿两边有蓝封散页，收集两页交给 71 米处的抄写员。集齐三页并背上书箱能带走索菲娅。带上它会减速，跑动时体力消耗更快。')],
  [r.water,t('Water','水桶'),t('During the assault collect water at 9, 49 and 96 m. Gold flags lead to families. Keep half the water by walking.','总攻时在 9、49、96 米处提水，金旗一侧绕去救人，蓝旗抄近路。跑跳会洒水，救人需留半桶。')],
  [r.kitten||r.family,t('Kitten','小猫'),t('On deck at 54 m. Backtrack to Maria at 12 m before leaving the port. The family comes too.','金角湾 54 米处的甲板上。离港前原路返回 12 米处，把它交还玛丽亚，一家人会同行。')]
 ] as const
 return all.map((it,i)=>[...it,icons[i]] as const).filter((_,j)=>!r.short||
  (r.acts.includes(1)?[0,1,2,5]:[0,2,3]).includes(j))
}
export function bag(r:Run,i=0){
 const data=items(r)
 return '<div class="pack">'+data.map(([held,label,,icon],j)=>button('item'+j,icon+label,held?'':'dim')).join('')+'</div><p>'+data[i][2]+'</p>'
}
export function choice(r:Run){
 const data={
  chest:[t('A chest of pages','一箱未抄完的书'),t('The scribe cannot carry it. Take it and you will move more slowly. Leave it and you will have both hands for the injured.','抄写员已经背不动了。带上箱子会走得慢些。留下它，赶路就能轻装上阵。'),t('Carry it','背起书箱'),t('Leave it','留下书箱')],
  help:[t('Two calls for help','两声呼救'),t('Carry Giustiniani down to the waiting crew (17 s), or light the route for the last family (6 s).','朱斯蒂尼亚尼负伤了。帮忙送他下城墙要 17 秒，留下为最后一户人家引路要 6 秒。'),t('Help carry him','帮忙抬人'),t('Stay and guide','留下引路')],
  door:[t('The forgotten gate','被遗忘的小门'),t('No one remembered to bolt it. You hear footsteps on the other side. ','这道小门竟忘了上闩。门外还听得见脚步。')+t(r.arrivals+' of 3 have crossed. Bolt the door to gain 12 s. Anyone outside will be left behind.', '已经过来了 '+r.arrivals+' 人，还有 '+(3-r.arrivals)+' 人在门外。现在落闩能争取 12 秒，门外的人却赶不上船了。'),t('Bolt it','现在落闩'),r.arrivals<3?t('Wait','再等等'):t('Leave open','留门离开')]
 }
 return data[r.choice!]
}
export function result(r:Run){
 const saved=r.rescued.map(i=>(zh()?names:latin)[i])
 const late=r.outcome==='late'
 const title=late?t('The last watch','最后的守夜人'):r.outcome==='books'?t('The light remains','灯没有灭'):t('Beyond the gate','小门之后')
 const text=late?t('Dawn. The last ship slipped away without Irene. The city fell.','天亮了。最后一艘船没有等到伊琳娜。城陷落了。'):t('The city fell. Irene crossed the water with ','城陷落了。与伊琳娜同船的有')+saved.join(t(', ','、'))+t('.','。')
 const trade=!r.acts.includes(2)?'':late?t('The pages stayed in the city.','手稿留在了城里。'):r.chest?t('The chest sailed for Venice.','手稿箱随船驶向威尼斯。'):t('The books stayed in the city.','书留在了城里。')
 const family=!r.acts.includes(1)?'':r.family&&!late?t('Maria held her cat.','玛丽亚抱着猫。'):r.kitten&&!late?t('The kitten made it alone.','小猫上了船，孩子却没赶上。'):t('The kitten was lost.','没人再见到那只猫。')
 const commander=!r.acts.includes(3)?'':r.commander?t('The crew carried Giustiniani away.','船员接走了朱斯蒂尼亚尼。'):t('You never saw the wounded man again.','你再没见到那位伤员。')
 return [title,'<div class="caption">'+('★'.repeat(r.stars)+'☆'.repeat(3-r.stars))+'　'+t('Aboard ','同行 ')+saved.length+'</div><p>'+text+' '+trade+' '+family+' '+commander+'</p><small>'+t('Lights ','哨灯 ')+r.lit+'/6　'+t('Wall ','补墙 ')+Math.max(0,r.repair)+'/5　'+t('Oil ','油 ')+Math.floor(r.oil)+'　'+stamp(r.clock)+'<br>'+(r.acts.includes(2)?t('Pages ','书页 ')+r.pagesHeld+'/3　':'')+(r.acts.includes(3)?t('Families ','照料人家 ')+r.guided+'　':'')+t('Through the gate ','过门 ')+r.arrivals+'<br>'+t('Spotted ','被发现 ')+r.spotted+'　'+t('Bumps ','受挫 ')+r.hits+'　'+t('Falls ','落水 ')+r.falls+'　'+(r.bolted?t('Door closed','小门合上了'):t('Door open','小门仍开着'))+'</small>']
}
export const sources=['https://mandragore.bnf.fr/ark:/12148/cgfbt45374m','https://commons.wikimedia.org/wiki/File:Map_of_Constantinople_(1422)_by_Florentine_cartographer_Cristoforo_Buondelmonte.jpg','https://bibliotecanazionalemarciana.cultura.gov.it/en/bequests-and-collections/bessarion-bequest/']
export function album(i:number){
 const list=[
  [t('The forgotten gate','原著里，被遗忘的小门'),t('In The Conquest of Byzantium, Stefan Zweig moves from the last service in Hagia Sophia to a gate left open. The city fell on 29 May 1453. Historians dispute the role of that gate. Irene is fictional. Your choice changes the passenger list.','茨威格在《人类群星闪耀时》的《攻占拜占庭》中，先写圣索菲亚最后的礼拜，再写一道被遗忘的小门。城墙守了数周，一扇没上闩的小门却成了转折。君士坦丁堡在 1453 年 5 月 29 日陷落，小门究竟起了多大作用，史学界仍有争议。伊琳娜是虚构的。你决定谁能登船，城的结局不变。'),'BnF · Français 9087, f. 207v'],
  [t('The curve of the Horn','弯曲的金角湾'),t('A fifteenth-century view in the tradition of Buondelmonti. Follow the inlet between the walled city and Galata. The voyage across the hills is a memory of April in our May night.','十五世纪布翁德尔蒙蒂地图传统中的城景。顺着城墙与加拉塔之间的水湾看，那就是金角湾。游戏里的翻山运船是四月的回忆。'),'Cristoforo Buondelmonti · 1422'],
  [t('Books across the water','海那边的书'),t('In 1468 Cardinal Bessarion gave his collection to Venice. Our chest is fictional. No claim connects it to that bequest.','1468 年，贝萨里翁将藏书捐给威尼斯。伊琳娜背的书箱出自故事，无法把它与这批捐赠画上等号。'),'Justus van Gent · Bessarion']
 ]
 const [title,text,credit]=list[i]
 return [title,'<img class="scan" src="'+asset('archive/'+i+'.webp')+'" alt="'+title+'"><small>'+credit+'</small><p>'+text+'</p><a href="'+sources[i]+'" target="_blank" rel="noopener">'+t('See record','图片出处')+' ↗</a>'+(i===0?' <a href="https://zweig.lernzettel.org/sternstunden-der-menschheit-die-eroberung-von-byzanz/" target="_blank" rel="noopener">'+t('Zweig · German','茨威格原文')+' ↗</a>':'')]
}
export function drawMap(canvas:HTMLCanvasElement,r:Run,big:boolean){
 const g=canvas.getContext('2d')!,w=canvas.width,h=canvas.height,wide=r.distanceLimit,z=zh(),p=r.point
 g.clearRect(0,0,w,h);g.save()
 if(big){
   g.fillStyle='#edd5a5';g.fillRect(0,0,w,h)
   for(let j=0;j<2;j++){g.strokeStyle='#8a5a32';g.lineWidth=j?1:2;g.strokeRect(3+j*5,3+j*5,w-6-j*10,h-6-j*10)}
   g.strokeStyle='#a98c6447';g.lineWidth=1
   for(let x=20;x<w-10;x+=28){g.beginPath();g.moveTo(x,10);g.lineTo(x,h-10);g.stroke()}
 }
 const dot=(x:number,d:number,c:string,label='',n=6)=>{
   const px=big?30+d/wide*(w-60):w*.5+x*7
   const py=big?h*.5+x*12:h*.55-(d-r.d)*2.9
   g.fillStyle=big?(c==="#fff"?"#fffaf2":c==="#8adcd6"?"#157272":c==="#ffb33b"?"#b33c21":c):c;g.beginPath();g.arc(px,py,n,0,Math.PI*2);g.fill()
   if(big){
     g.lineWidth=1.7;g.strokeStyle='#633715';g.stroke()
     if(label){g.fillStyle='#462a26';g.textAlign='center';g.font='bold 16px Georgia';g.fillText(label,px,py+(x>0?27:-15))}
   }
 }
 g.strokeStyle='#98866b';g.lineWidth=big?34:61;g.globalAlpha=.54
 if(big){
  const path=(d:number)=>30+d/wide*(w-60)
  for(const [l,b,x] of r.stage===1?boats.map((_,i)=>deck(i,r.clock)):[[0,wide,0]]){
   g.beginPath();g.moveTo(path(Math.max(0,l)),h*.5+x*12);g.lineTo(path(Math.min(wide,b)),h*.5+x*12);g.stroke()
  }
 }else{g.beginPath();g.moveTo(w/2,0);g.lineTo(w/2,h);g.stroke()}
 g.globalAlpha=1
 for(const [x,d] of oil[r.stage])dot(x,d,'#8adcd6',z?'油':'Oil',7)
 if(r.stage===0)lanterns.forEach((d,i)=>dot(-2,d,r.mask&(1<<i)?'#ffbc43':'#faefcf',String(i+1)))
 if(r.stage===2)pages.forEach(([x,d],i)=>{if(!(r.pages&1<<i))dot(x,d,'#95e8fd',z?'页':'Page')})
 if(r.stage===3)forks.forEach((d,i)=>dot(refuge[i]*1.4,d,'#ffc453',z?'救':'Aid'))
 if(r.stage===4)patrols.forEach(d=>dot(0,d,'#ff9554'))
 if(r.stage===1){const b=deck(3,r.clock);if(!r.family&&!r.kitten)dot(b[2]+1.55,b[0]+4,'#ffc687',t('Cat','猫'));dot(2,12,'#ffdc96',t('Child','孩子'));dot(1.7,113,'#ffdc96',t('Diedo','船长'))}
 if(r.stage===4)hazards.forEach(([d,x])=>dot(x,d,'#ff795f'))
 dot(p.x,p.d,'#ffb33b','',big?10:12);dot(r.x,r.d,'#fff','',big?7:10)
 if(!big){g.font='bold 28px Georgia';g.fillStyle='#fff';g.textAlign='center';g.fillText(String(Math.round(r.d))+' m',w/2,h*.84);g.fillStyle='#ffd38a';g.fillText(p.d>=r.d?'▲':'▼',w/2,h*.24)}
 g.restore()
}
export function showActivity(){
 const hint=t('Wait for Reply. Sing 3 of 6 notes.','先听领唱，右圈亮起时接唱，六拍中三拍。')
 $('challenge').innerHTML='<strong>'+t('Answer the choir','应和圣咏')+'</strong><canvas width="560" height="138"></canvas><p>'+hint+'</p><small>'+t('Tap here or press E','点此操作 · 键盘 E')+'</small>'
}
export function drawActivity(r:Run){
 const c=$('challenge').querySelector('canvas')!,g=c.getContext('2d')!
 g.clearRect(0,0,c.width,c.height)
   const a=(r.phase-r.target)*Math.PI*2
   for(let i=0;i<6;i++){
    const x=46+i*91
    g.fillStyle=i<r.good?'#ffc457':'#92785b';g.beginPath();g.arc(x,124,6,0,Math.PI*2);g.fill()
   }
   for(let i=0;i<2;i++){
    const x=144+i*272
    g.lineWidth=3;g.strokeStyle=i?'#ffca73':'#99caca'
    g.beginPath();g.arc(x,55,46,0,Math.PI*2);g.stroke()
    const e=i?r.target:.08
    const k=Math.min(1,Math.abs(r.phase-e)/r.window)
    g.fillStyle=i?'#ffcb60':'#86c0c9';g.globalAlpha=1-k*.8
    g.beginPath();g.arc(x,55,40-22*k,0,Math.PI*2);g.fill();g.globalAlpha=1
   }
   g.fillStyle='#ffe8be';g.font='21px Georgia';g.textAlign='center'
   g.fillText(t('Call','领'),144,63);g.fillText(t('Reply','和'),416,63)
   g.fillText((r.round+1)+' / 6',280,60)
   g.lineWidth=7;g.strokeStyle='#ffe597'
   g.beginPath();g.arc(416,55,48,-Math.PI/2-r.window*6.283,-Math.PI/2+r.window*6.283);g.stroke()
   g.beginPath();g.arc(416+48*Math.sin(a),55-48*Math.cos(a),9,0,6.29);g.fill()
}
