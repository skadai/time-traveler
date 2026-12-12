import {t} from '../core/language'
import './album.css'

const cam='https://www.cai.cam.ac.uk/discover/library/online-exhibitions/safe-return-doubtful/terra-nova-expedition'
const polar='https://amundsen.mia.no/en/resource/1910-1912-fram-expedition-south-pole-tent/'
const papers='https://www.cam.ac.uk/research/news/last-letter-of-captain-scott-finally-revealed-in-full-101-years-on'
const slides=[
 ['01-South-Pole','1912 · 01 · 18','南极点的五个人','At the South Pole','奥茨、鲍尔斯、斯科特、威尔逊和埃文斯在南极点合影。摄影者鲍尔斯也在画面中，他用绳子触发快门。','Oates, Bowers, Scott, Wilson and Evans at the Pole. Bowers pulled a cord to take this photograph and appear in it himself.',"Scott%27s_party_at_the_South_Pole.jpg"],
 ['06-Bowers','1912 · 01','他们来晚了','A tent in the distance','挪威探险队先一步到达，留下了一顶名叫 Polheim 的帐篷。黑帐篷岔路、奥茨指路和送达补给都是游戏虚构。','Amundsen’s party left a tent called Polheim at the Pole. The fork in the snow, the clue and the rescue in the game are fictional.','H._R._Bowers%2C_Terra_Nova_expedition_at_the_South_Pole%2C_1912.png',polar],
 ['08-Evans','1912 · 02','归途的第一次永别','The first loss','埃德加·埃文斯是五人中最先离世的队员。二月，返程队伍在比尔德莫尔冰川附近失去了他。','Edgar Evans was the first of the five to die on the return journey, near the Beardmore Glacier in February.','Edgar_Evans.jpg'],
 ['05-Oates','1912 · 03','走入风雪的奥茨','Oates in the storm','劳伦斯·奥茨双脚严重冻伤。他走出帐篷，此后再也没有回来。真实的队伍只剩下三人。','With severe frostbite in his feet, Lawrence Oates left the tent and never returned. Three men remained.','Lawrence_Oates_c1911.jpg'],
 ['07-Wilson','1912 · 03','冰原上的自然学家','The naturalist','爱德华·威尔逊是医生、画家，也是探险队的首席科学家。最后陪伴斯科特的是他和鲍尔斯。','Edward Wilson, a doctor, artist and chief scientist, stayed with Scott and Bowers until the end.','Edward_A._Wilson.jpg'],
 ['04-Scott','1912 · 03','离补给站还有十一英里','Eleven miles short','斯科特和两名同伴被暴风雪困住。最后的营地距离一吨补给站约十一英里。游戏中的五英里是对这段路的改编。','A blizzard trapped Scott, Wilson and Bowers about eleven miles from One Ton Depot. The five miles in the game are a fictional distance.','Scott_of_the_Antarctic_%28bw%29_%28cropped%29.jpg'],
 ['09-Diary','1912 · 03 · 29','最后的笔迹','In his own hand','斯科特最后一篇有日期的日记写于三月二十九日。图为《致公众书》末段与签名，取自 1913 年影印本。','Scott’s last dated diary entry was written on 29 March. This facsimile shows the end of his Message to the Public and his signature.','Robert_Falcon_Scott%27s_last_pages_3.jpg'],
 ...[905,906,907,908].map((page,i)=>['Letters-'+page,'1913  /  '+page,'告别信 · '+(i+1)+' / 4','Farewell letters · '+(i+1)+' / 4',
 ['1913 年出版的《斯科特最后的远征》第一卷收录了这些信件。点照片可放大阅读原文。','在这些信里，斯科特一再惦念队员和他们留在家乡的亲人。','这些印刷书页与前面的手迹不同，是远征归来后编辑出版的文字。','早期印本曾有删节。下方的剑桥大学资料记录了一封信的完整版本。'][i],
 ['These pages come from Volume I of Scott’s Last Expedition, published in 1913. Tap the page to read it at a larger size.','Scott repeatedly turned his thoughts to his companions and their families at home.','Unlike the handwritten facsimile, these pages were typeset and published after the expedition.','Early editions omitted parts of a letter. The Cambridge account linked below describes its full text.'][i],String(page),papers]),
 ['02-Observation-Hill','1990 · 12','观察山上','Observation Hill','1913 年一月，队友们在罗斯岛观察山上竖起十字架，纪念五名队员。这张照片由 Michael Van Woert 于 1990 年拍摄。','In January 1913, companions erected this cross on Ross Island in memory of the five men. Michael Van Woert took this photograph in 1990.','Cross_on_Observation_Hill_-_Scott_memorial.jpg']
]
export function openAlbum(){
 const modal=document.createElement('dialog')
 modal.id='scott-album'
 modal.innerHTML='<div class="folio"><div class="plate"><img alt=""></div><section><small></small><h2></h2><p></p><div class="credits"></div></section><nav><button class="prev">←</button><span></span><button class="next">→</button><button class="close">'+t('Return to result','返回结局')+'</button></nav></div>'
 document.body.append(modal)
 const get=(q:string)=>modal.querySelector<HTMLElement>(q)!
 const image=modal.querySelector('img')!
 let index=0
 const zoom=()=>{get('.plate').classList.toggle('zoom')}
 function show(n:number){
   index=(n+slides.length)%slides.length
   const [key,date,cn,en,zh,us,ref,source]=slides[index]
   get('.plate').classList.remove('zoom')
   image.src='/scott/'+key+'.webp';image.alt=t(en,cn)
   get('small').textContent=t('BEHIND THE STORY','幕后故事')+'   /   '+date
   get('h2').textContent=image.alt;get('p').textContent=t(us,zh)
   const url=key.startsWith('Letters')?'https://en.wikisource.org/wiki/Page:Scott%27s_Last_Expedition,_Volume_1.djvu/'+ref:'https://commons.wikimedia.org/wiki/File:'+ref
   get('.credits').innerHTML='<a target="_blank" rel="noreferrer" href="'+url+'">'+t('Image source','图片出处')+' ↗</a>　<a target="_blank" rel="noreferrer" href="'+(source||cam)+'">'+t('Read more','延伸阅读')+' ↗</a>'
   get('nav span').textContent=(index+1)+' / '+slides.length
   get('section').scrollTop=0
 }
 get('.prev').onclick=()=>show(index-1);get('.next').onclick=()=>show(index+1)
 get('.prev').setAttribute('aria-label',t('Previous slide','上一张'));get('.next').setAttribute('aria-label',t('Next slide','下一张'))
 get('.close').onclick=()=>modal.close()
 image.onclick=zoom;image.tabIndex=0;image.title=t('Click to enlarge','点按放大')
 modal.onkeydown=e=>{e.stopPropagation();if(e.key==='ArrowLeft')show(index-1);if(e.key==='ArrowRight')show(index+1);if(e.target===image&&e.key==='Enter')zoom()}
 let start=0
 get('.plate').ontouchstart=e=>{start=e.touches[0].clientX}
 get('.plate').ontouchend=e=>{const dx=e.changedTouches[0].clientX-start;if(Math.abs(dx)>55&&!get('.plate').classList.contains('zoom'))show(index+(dx<0?1:-1))}
 modal.onclose=()=>modal.remove()
 show(0);modal.showModal();get('.next').focus()
}
