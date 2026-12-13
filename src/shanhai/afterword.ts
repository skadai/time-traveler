import {t} from '../core/language'
import bridge from './album/bridge.webp'
import windowView from './album/window.webp'
import dusk from './album/dusk.webp'

// Keep the family's landscape photographs separate from in-game snapshots.
export const storyButton=()=>'<button type="button" class="afterword-link" aria-haspopup="dialog">'+t('Behind the story','幕后故事')+'</button>'

export function showAfterword(done:()=>void){
 const pages=[
  {
   photo:bridge,
   alt:t('A small boat passing under the bridge across the bay','海面上的长桥和一艘小船'),
   caption:t('The bridge over the bay','海上的桥'),
   title:t('One bike, two views','一辆车，两双眼睛'),
   text:t('By the Bay grew out of the author’s bike rides with their daughter in Shenzhen. Dad has to watch the road. His little passenger can look up. In the game, she asks, “Why is the bridge up in the sky?”','《山海连城》取材于作者在深圳带女儿骑车的经历。爸爸得看着前面的路，小乘客却有空抬头看。于是游戏里的敦敦问了一句：“为什么桥在天上？”')
  },{
   photo:windowView,
   alt:t('A giraffe in sunglasses waves from the cabin window, with sailboats beyond','轿厢窗上戴墨镜的长颈鹿，窗外是海和帆船'),
   caption:t('Inside the Ferris wheel','摩天轮的窗边'),
   title:t('Look a little lower','再往下看一点'),
   text:t('Look out of the cabin and you can count the sails. Look a little lower and a giraffe in sunglasses waves back. That’s what the Point button is for. When you spot something, you can make sure she sees it too.','隔着轿厢的窗户，可以数海面上的白帆。视线再低一点，一只戴墨镜的长颈鹿正朝你招手。游戏里留了一颗「指给她看」的按钮。一路上看见了什么，别忘了叫她也看一眼。')
  },{
   photo:dusk,
   alt:t('Windows lighting up across Shenzhen at dusk','天色将暗，深圳楼群里亮起了灯'),
   caption:t('Shenzhen at dusk','深圳，入夜时分'),
   title:t('Which light is home?','哪一盏灯是家'),
   text:t('For six kilometres you race the clock, hoping to catch the Ferris wheel lighting up. High above the bay, the city comes into view. Now Dundun has a different question for Dad. “Daddy, which light is our home?”','游戏里，爸爸一路赶了六公里，想让女儿看到摩天轮亮灯。等轿厢慢慢升高，眼前是整座城市的灯。敦敦想找的却只有一盏。\n\n“爸爸，我们家在哪个灯里面？”')
  }
 ]
 let index=0
 const book=document.createElement('dialog')
 book.className='afterword'
 book.setAttribute('aria-labelledby','album-name')
 book.innerHTML='<header><b id="album-name">'+t('Behind the story','幕后故事')+'</b><span>SHENZHEN　/　2026</span><button autofocus aria-label="'+t('Close','关闭')+'">×</button></header>'+
  '<div class="spread" aria-live="polite"><div class="print"><img><small></small></div><div class="letter"><h2></h2><p></p></div></div>'+
  '<footer><button class="prev">'+t('← Back','← 上一页')+'</button><span></span><button class="next primary"></button></footer>'
 const get=<E extends HTMLElement=HTMLElement>(selector:string)=>book.querySelector<E>(selector)!
 const frame=get<HTMLImageElement>('img'),prev=get<HTMLButtonElement>('.prev'),next=get<HTMLButtonElement>('.next')
 function turn(to:number){
   if(to<0)return
   if(to>=pages.length){book.close();return}
   index=to
   const page=pages[index]
   frame.alt=page.alt;frame.src=page.photo
   get('.print small').textContent=page.caption
   get('h2').textContent=page.title
   get('p').textContent=page.text
   get('footer span').textContent='0'+(index+1)+' / 0'+pages.length
   prev.disabled=index===0
   next.textContent=index===pages.length-1?t('Done','合上相册'):t('Next →','下一页 →')
   get('.spread').scrollTop=0
 }
 get('header button').onclick=()=>book.close()
 prev.onclick=()=>turn(index-1)
 next.onclick=()=>turn(index+1)
 book.onkeydown=e=>{
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
     e.preventDefault()
     if(!e.repeat)turn(index+(e.key==='ArrowRight'?1:-1))
   }
 }
 book.onclose=()=>{book.remove();done()}
 turn(0)
 document.body.appendChild(book)
 book.showModal()
}
