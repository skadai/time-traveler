import { picture } from '../core/picture'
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

const two = (n:number) => String(n).padStart(2,'0')
const file = (key:string,size='') => picture('/scott/'+size+key+'.webp')
const icon = (path:string) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="'+path+'"/></svg>'
export function openAlbum(){
  const modal=document.createElement('dialog')
  modal.id='scott-album'
  modal.setAttribute('aria-labelledby','archive-name')
  const back=t('Back to result','返回结局')
  const items=slides.map(([key,,zh,en],i)=>
    '<button aria-label="'+two(i+1)+' '+t(en,zh)+'"><img src="'+file(key,'thumb/')+'" alt="" decoding="async" fetchpriority="low"></button>').join('')
  modal.innerHTML=`<div class="folio">
    <div class="mast"><img src="${picture('/mark.svg')}" alt=""><strong id="archive-name">${t('Antarctic archive','南极远征档案')}</strong>
      <small>TERRA NOVA　/　1910–1913</small>
      <button class="close">${back} ${icon('M5 5l14 14M19 5L5 19')}</button>
    </div>
    <div class="plate">
      <button class="mount" aria-label="${t('Enlarge photograph','放大图片')}"><img alt="" draggable="false"></button>
      <button class="zoom" aria-label="${t('Enlarge photograph','放大图片')}">${icon('M10 3a7 7 0 1 0 0 14 7 7 0 1 0 0-14M15 15l6 6M7 10h6M10 7v6')}</button>
      <button hidden class="reload"></button>
    </div>
    <section aria-live="polite"><div class="copy">
      <div class="stamp"><span></span><time></time></div><h2></h2><p></p>
      <div class="credits"><a target="_blank" rel="noreferrer">${t('Image credit','图片出处')} ↗</a><a target="_blank" rel="noreferrer">${t('Read more','延伸阅读')} ↗</a></div>
    </div></section>
    <div class="index">
      <button class="prev" aria-label="${t('Previous slide','上一张')}">${icon('M21 12H3m7-7-7 7 7 7')}</button>
      <div class="strip">${items}</div>
      <div class="counter"><em></em>　/　${two(slides.length)}</div>
      <button class="next" aria-label="${t('Next slide','下一张')}">${icon('M3 12h18m-7-7 7 7-7 7')}</button>
    </div>
  </div>`
  document.body.append(modal)
  const get=(q:string)=>modal.querySelector<HTMLElement>(q)!
  const image=modal.querySelector<HTMLImageElement>('.mount img')!
  const strip=get('.strip'), plate=get('.plate'), reload=get('.reload')
  const tiles=Array.from(strip.querySelectorAll('button'))
  let index=0, enlarged=false, failed=false, startX=0, startY=0
  function center(){
    const item=tiles[index]
    strip.scrollLeft=item.offsetLeft-(strip.clientWidth-item.offsetWidth)/2
  }
  function loadImage(){
    const key=slides[index][0]
    const path=file(key,enlarged?'':'preview/')
    failed=false
    reload.hidden=true
    image.onload=()=>{
      plate.style.setProperty('--ratio',String(image.naturalWidth/image.naturalHeight))
      plate.classList.remove('loading')
      // Only warm up the next page. Full resolution is reserved for zoom.
      if (!enlarged && index+1<slides.length) {
        const next=new Image()
        next.fetchPriority='low'
        next.src=file(slides[index+1][0],'preview/')
      }
    }
    image.onerror=()=>{
      failed=true
      reload.hidden=false
      reload.textContent=t('Retry image','重新加载图片')
    }
    image.src=path
  }
  function retry(){
    for(const thumbnail of Array.from(strip.querySelectorAll('img'))){
      if(thumbnail.complete&&!thumbnail.naturalWidth)thumbnail.src=thumbnail.src
    }
    if(failed)loadImage()
  }
  function show(n:number){
    index=(n+slides.length)%slides.length
    const [key,date,cn,en,zh,us,ref,source]=slides[index]
    enlarged=false
    modal.classList.remove('enlarged')
    get('.close').firstChild!.textContent=back+' '
    plate.classList.add('loading')
    plate.scrollTo(0,0)
    plate.classList.toggle('document-page',key.startsWith('Letters') || key.startsWith('09'))
    image.alt=t(en,cn)
    get('.stamp span').textContent=key.startsWith('Letters')?t('LETTER','书信'):key.startsWith('09')?t('MANUSCRIPT','手迹'):t('PHOTOGRAPH','照片')
    get('time').textContent=date
    get('h2').textContent=image.alt
    get('p').textContent=t(us,zh)
    const url=key.startsWith('Letters')?'https://en.wikisource.org/wiki/Page:Scott%27s_Last_Expedition,_Volume_1.djvu/'+ref:'https://commons.wikimedia.org/wiki/File:'+ref
    get('.credits a').setAttribute('href',url)
    get('.credits a:last-child').setAttribute('href',source||cam)
    get('.counter em').textContent=two(index+1)
    get('section').scrollTop=0
    tiles.forEach((item,i)=>item.setAttribute('aria-current',String(i===index)))
    loadImage()
    center()
  }
  function zoom(){
    if(enlarged){show(index);return}
    enlarged=true
    modal.classList.add('enlarged')
    get('.close').firstChild!.textContent=t('Fit image','收起大图')+' '
    loadImage()
    plate.scrollTo((plate.scrollWidth-plate.clientWidth)/2,0)
    get('.close').focus({preventScroll:true})
  }
  get('.prev').onclick=()=>show(index-1)
  get('.next').onclick=()=>show(index+1)
  get('.close').onclick=()=>enlarged?show(index):modal.close()
  get('.zoom').onclick=zoom
  get('.mount').onclick=zoom
  reload.onclick=retry
  tiles.forEach((item,i)=>item.onclick=()=>show(i))
  modal.oncancel=e=>{if(enlarged){e.preventDefault();show(index)}}
  modal.onkeydown=e=>{
    e.stopPropagation()
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      if(enlarged)return
      e.preventDefault()
      show(index+(e.key==='ArrowLeft'?-1:1))
    }
  }
  plate.ontouchstart=e=>{startX=e.touches[0].clientX;startY=e.touches[0].clientY}
  plate.ontouchend=e=>{
    const dx=e.changedTouches[0].clientX-startX,dy=e.changedTouches[0].clientY-startY
    if(!enlarged && Math.abs(dx)>Math.max(45,Math.abs(dy)*1.3)){
      e.preventDefault()
      show(index+(dx<0?1:-1))
    }
  }
  window.addEventListener('online',retry)
  window.addEventListener('resize',center)
  modal.onclose=()=>{
    window.removeEventListener('online',retry)
    window.removeEventListener('resize',center)
    modal.remove()
  }
  modal.showModal()
  show(0)
}
