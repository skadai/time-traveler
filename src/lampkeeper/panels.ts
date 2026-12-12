import { Run, titles, lanterns, oil, boats, lengths, hazards, actName, clamp, names, latin } from './run'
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
 return [
  [true,t('Olive oil','灯油')+' '+Math.floor(r.oil),t('The red clay jars refill your lamp. A beacon costs 9 oil, a chandelier 6 and the last signal 8. Cover the flame to conserve oil.','沿路的红陶罐能添满油。哨灯用 9 份，吊灯用 6 份，最后发信号要留 8 份。遮灯能省油。')],
  [r.letter,t('Letter','密信'),t('From Giustiniani at 141 m on the wall. Take it to Diedo at 113 m on the quay for a red lens.','城墙 141 米处，朱斯蒂尼亚尼托付的信。交给金角湾 113 米处的迪耶多，换红玻璃。')],
  [r.glass,t('Red lens','红玻璃'),t('Fit the glass at the Golden Horn. At 159 m on the last road match three signals for the ship.','在金角湾调好红玻璃。最后一段 159 米处，连续发三次红光让船靠岸。')],
  [r.chest,t('Manuscripts','手稿箱'),t('Offered by the scribe at 71 m in the nave. The chest slows you and drains stamina faster when running.','大殿 71 米处，抄写员托付的书箱。带上它会减速，跑动时体力消耗更快。')],
  [r.water,t('Water','水桶'),t('During the assault collect water at 9, 49 and 96 m. Pass it along at the blue flags, on the answering beat.','总攻时在 9、49、96 米处提水，送到前方蓝旗，在鼓声回应时传出去。')],
  [r.kitten||r.family,t('Kitten','小猫'),t('On deck at 54 m. Backtrack to Maria at 12 m before leaving the port. The family comes too.','金角湾 54 米处的甲板上。离港前原路返回 12 米处，把它交还玛丽亚，一家人会同行。')]
 ] as const
}
export function bag(r:Run,i=0){
 const data=items(r)
 return '<div class="pack">'+data.map(([held,label],j)=>button('item'+j,icons[j]+label,held?'':'dim')).join('')+'</div><p>'+data[i][2]+'</p>'
}
export function choice(r:Run){
 const data={
  chest:[t('A chest of pages','一箱未抄完的书'),t('The scribe cannot carry it. Take it and you will move more slowly. Leave it and you will have both hands for the injured.','抄写员已经背不动了。带上箱子会走得慢些。留下它，赶路就能轻装上阵。'),t('Carry it','背起书箱'),t('Leave it','留下书箱')],
  help:[t('Two calls for help','两声呼救'),t('Carry Giustiniani down to the waiting crew (17 s), or light the route for the last family (6 s).','朱斯蒂尼亚尼负伤了。帮忙送他下城墙要 17 秒，留下为最后一户人家引路要 6 秒。'),t('Help carry him','帮忙抬人'),t('Stay and guide','留下引路')],
  door:[t('A hand’s breadth','一掌宽的缝'),t('People are still coming. Push the heavy latch all the way, or keep going while the quay is clear.','身后还有脚步声。门闩沉重，得一口气推到底。也可以趁码头还空着先走。'),t('Push the latch','留下推门闩'),t('Keep going','赶往码头')]
 }
 return data[r.choice!]
}
export function result(r:Run){
 const saved=r.rescued.map(i=>(zh()?names:latin)[i])
 const late=r.outcome==='late'
 const title=late?t('The last watch','最后的守夜人'):r.outcome==='books'?t('The light remains','灯没有灭'):t('Beyond the gate','小门之后')
 const text=late?t('Dawn. The last ship slipped away without Irene. The city fell.','天亮了。最后一艘船没有等到伊琳娜。城陷落了。'):t('The city fell. Irene crossed the water with ','城陷落了。与伊琳娜同船的有')+saved.join(t(', ','、'))+t('.','。')
 const trade=late?t('The pages stayed in the city.','手稿留在了城里。'):r.chest?t('The chest sailed for Venice.','手稿箱随船驶向威尼斯。'):t('The books stayed in the city.','书留在了城里。')
 const family=r.family&&!late?t('Maria held her cat.','玛丽亚抱着猫。'):r.kitten&&!late?t('The kitten made it alone.','小猫上了船，孩子却没赶上。'):t('The kitten was lost.','没人再见到那只猫。')
 const commander=r.commander?t('The crew carried Giustiniani away.','船员接走了朱斯蒂尼亚尼。'):t('You never saw the wounded man again.','你再没见到那位伤员。')
 return [title,'<div class="caption">'+('★'.repeat(r.stars)+'☆'.repeat(3))+'　'+t('Aboard ','同行 ')+saved.length+'</div><p>'+text+' '+trade+' '+family+' '+commander+'</p><small>'+t('Lights ','哨灯 ')+r.lit+'/6　'+t('Wall ','补墙 ')+Math.max(0,r.repair)+'/5　'+t('Oil ','油 ')+Math.floor(r.oil)+'　'+stamp(r.clock)+'<br>'+t('Gusts & bumps ','受挫 ')+r.hits+'　'+t('Falls ','落水 ')+r.falls+'　'+(r.bolted?t('Door closed','小门合上了'):t('Door open','小门仍开着'))+'</small>']
}
export const sources=['https://mandragore.bnf.fr/ark:/12148/cgfbt45374m','https://commons.wikimedia.org/wiki/File:Map_of_Constantinople_(1422)_by_Florentine_cartographer_Cristoforo_Buondelmonte.jpg','https://bibliotecanazionalemarciana.cultura.gov.it/en/bequests-and-collections/bessarion-bequest/']
export function album(i:number){
 const list=[
  [t('A city in miniature','画里的城'),t('Constantinople fell on 29 May 1453. This miniature was painted later. The story of the little gate is disputed. Irene and her companions are fictional.','1453 年 5 月 29 日，君士坦丁堡陷落。这幅细密画作于事件之后。小门的传说有争议，伊琳娜与同行者为虚构人物。'),'BnF · Français 9087, f. 207v'],
  [t('The curve of the Horn','弯曲的金角湾'),t('A fifteenth-century view in the tradition of Buondelmonti. Follow the inlet between the walled city and Galata. The voyage across the hills is a memory of April in our May night.','十五世纪布翁德尔蒙蒂地图传统中的城景。顺着城墙与加拉塔之间的水湾看，那就是金角湾。游戏里的翻山运船是四月的回忆。'),'Cristoforo Buondelmonti · 1422'],
  [t('Books across the water','海那边的书'),t('In 1468 Cardinal Bessarion gave his collection to Venice. Our chest is fictional. No claim connects it to that bequest.','1468 年，贝萨里翁将藏书捐给威尼斯。伊琳娜背的书箱出自故事，无法把它与这批捐赠画上等号。'),'Justus van Gent · Bessarion']
 ]
 const [title,text,credit]=list[i]
 return [title,'<img class="scan" src="'+asset('archive/'+i+'.webp')+'" alt="'+title+'"><small>'+credit+'</small><p>'+text+'</p><a href="'+sources[i]+'" target="_blank" rel="noopener">'+t('See record','查看出处')+' ↗</a>']
}
export function drawMap(canvas:HTMLCanvasElement,r:Run,big:boolean){
 const g=canvas.getContext('2d')!,w=canvas.width,h=canvas.height,wide=lengths[r.stage],z=zh(),p=r.point
 g.clearRect(0,0,w,h);g.save()
 const dot=(x:number,d:number,c:string,label='',n=6)=>{
   const px=big?30+d/wide*(w-60):w*.5+x*7
   const py=big?h*.5+x*17:h*.55-(d-r.d)*2.9
   g.fillStyle=c;g.beginPath();g.arc(px,py,n,0,Math.PI*2);g.fill()
   if(big&&label){g.textAlign='center';g.font='18px Georgia';g.fillText(label,px,py+(x>0?28:-15))}
 }
 g.strokeStyle='#98866b';g.lineWidth=big?34:61;g.globalAlpha=.54
 if(big){
  const path=(d:number)=>30+d/wide*(w-60)
  for(const [l,b,x] of r.stage===1?boats:[[0,wide,0]]){
   g.beginPath();g.moveTo(path(Math.max(0,l)),h*.5+x*17);g.lineTo(path(Math.min(wide,b)),h*.5+x*17);g.stroke()
  }
 }else{g.beginPath();g.moveTo(w/2,0);g.lineTo(w/2,h);g.stroke()}
 g.globalAlpha=1
 for(const [x,d] of oil[r.stage])dot(x,d,'#8adcd6',z?'油':'Oil',7)
 if(r.stage===0)lanterns.forEach((d,i)=>dot(-2,d,r.mask&(1<<i)?'#ffbc43':'#faefcf',String(i+1)))
 if(r.stage===1){dot(3.55,54,'#ffc687',t('Cat','猫'));dot(2,12,'#ffdc96',t('Child','孩子'));dot(1.7,113,'#ffdc96',t('Diedo','船长'))}
 if(r.stage===4)hazards.forEach(([d,x])=>dot(x,d,'#ff795f'))
 dot(p.x,p.d,'#ffb33b','',big?10:12);dot(r.x,r.d,'#fff','',big?7:10)
 if(!big){g.font='bold 28px Georgia';g.fillStyle='#fff';g.textAlign='center';g.fillText(String(Math.round(r.d))+' m',w/2,h*.84);g.fillStyle='#ffd38a';g.fillText(p.d>=r.d?'▲':'▼',w/2,h*.24)}
 g.restore()
}
export function showActivity(r:Run){
 const a=r.activity!
 const hint=a==='gate'?t('Tap nine times. The latch slips if you stop.','连续点击九次，把门闩推到底。停太久会回滑。'):a==='tune'?t('Tap as the ruby lens covers the gold ring. Align three panes.','红玻璃滑入金圈时按下，依次对齐三片。'):a==='patch'?t('Tap to drop. Keep the three stacks even.','点击落筐，让三列尽量等高。'):a==='chant'?t('Tap as the right circle lights. Catch 3 of 6.','先听领唱。右圈亮起时接唱，六中三。'):a==='relay'?t('Pass on the high beat. Catch 3 of 5.','低鼓之后听高鼓，五拍接住三拍。'):t('Flash three times inside the gold band. A miss slips back.','亮点进金圈时按下，积满三次。失误会滑回一格。')
 $('challenge').innerHTML='<strong>'+pair(actName(a))+'</strong><canvas width="560" height="'+(a==='patch'?210:a==='relay'?96:138)+'"></canvas><p>'+hint+'</p><small>'+t('Tap here or press E','点此操作 · 键盘 E')+'</small>'
}
export function drawActivity(r:Run){
 const c=$('challenge').querySelector('canvas')!,g=c.getContext('2d')!,w=c.width
 g.clearRect(0,0,w,c.height)
 if(r.activity==='patch'){
   for(let i=0;i<3;i++){
    const x=83+145*i
    g.fillStyle='#ffffff16';g.fillRect(x,53,107,154)
    for(let j=0;j<r.basket[i];j++){
     const last=r.stack.at(-1)===i&&j===r.basket[i]-1&&r.delay>0
     const dest=179-j*24,y=last?6+(dest-6)*(1-r.delay/.48)**2:dest
     g.fillStyle='#e7b567';g.fillRect(x+3,y,101,21)
     g.fillStyle='#795344';g.fillRect(x+17,y,6,21);g.fillRect(x+83,y,6,21)
    }
   }
   if(!r.delay){g.fillStyle='#fff1ae';g.fillRect(86+r.column*145,6,101,23)}
 }else if(r.activity==='gate'){
   for(let j=0;j<10;j++){
    g.fillStyle=j%2?'#864837':'#763e32';g.fillRect(18+j*53,10,51,118)
   }
   g.fillStyle='#281c28';g.fillRect(274,10,9,118)
   const x=24+24*r.good
   g.fillStyle='#ebaa63';g.fillRect(x,49,271,38);g.fillStyle='#f5d49a';g.fillRect(x,49,271,4)
   g.fillStyle='#413345';for(const x of [257,365,472]){g.fillRect(x,34,25,70);g.fillStyle='#edbc78';g.fillRect(x+10,39,6,6);g.fillRect(x+10,92,6,6);g.fillStyle='#413345'}
   g.fillStyle='#fff2c4';for(let j=0;j<9;j++)if(j<r.good)g.fillRect(36+j*56,114,38,6)
 }else if(r.activity==='tune'){
   const x=280+(r.phase-.5)*480*(r.good%2?-1:1)
   g.fillStyle='#907546';g.fillRect(22,64,516,4)
   g.lineWidth=5;g.strokeStyle='#ffcf6e';g.beginPath();g.arc(280,64,53,0,Math.PI*2);g.stroke()
   g.fillStyle='#fff6b7';g.beginPath();g.arc(280,64,20,0,Math.PI*2);g.fill()
   g.strokeStyle=Math.abs(r.phase-.5)<=r.window?'#fff4ab':'#fd9e68'
   g.fillStyle='#cc312ac7';g.beginPath();g.arc(x,64,34,0,Math.PI*2);g.fill();g.stroke()
   for(let j=0;j<3;j++){g.fillStyle=j<r.good?'#ffc579':'#6d5960';g.fillRect(225+38*j,127,31,8)}
 }else if(r.activity==='chant'){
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
 }else{
   const y=r.activity==='signal'?59:34,p=24+r.phase*(w-48)
   g.fillStyle='#d8bc854f';g.fillRect(24,y-3,w-48,6)
   g.fillStyle='#ffc47288';g.fillRect(24+(r.target-r.window)*(w-48),y-10,2*r.window*(w-48),20)
   g.lineWidth=3;g.strokeStyle='#ffd08a';g.beginPath();g.arc(24+r.target*(w-48),y,24,0,6.29);g.stroke()
   g.fillStyle=Math.abs(r.phase-r.target)<r.window?'#ffe05b':'#fff2cc';g.beginPath();g.arc(p,y,14,0,6.29);g.fill()
   for(let i=0;i<r.maxRounds;i++){g.fillStyle=i<r.good?'#ffce75':'#736958';g.fillRect(280+(i-r.maxRounds*.5)*37,y+41,30,8)}
   g.fillStyle='#fff';g.font='19px Georgia';g.fillText((r.maxRounds>3?r.round:r.good)+' / '+r.maxRounds,464,y+52)
 }
}
