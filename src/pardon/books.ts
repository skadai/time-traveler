import { picture } from '../core/picture'
import { t } from '../core/language'
import './books.css'

// The dates describe the illustrated editions, not the first serial publication.
// English and Chinese text is translated here from the linked Russian passages.
const shelf = [
  {
    id: 'notes', year: 1862, tone: '#1f504d',
    name: ['Notes from a Dead House','死屋手记'],
    part: ['Part I · Chapter 1','第一部 · 第一章'],
    ru: 'Человек есть существо ко всему привыкающее, и, я думаю, это самое лучшее его определение.',
    line: ['A human being is a creature who gets used to anything. I think that is the best definition of one.','人是一种什么都能习惯的生物。我想，这是给人下的最好的定义。'],
    story: ['In 1849, Dostoevsky’s death sentence was commuted to four years of hard labour. In this book, a fictional prisoner takes us inside the Siberian prison yard.','1849 年，陀思妥耶夫斯基被改判四年苦役。多年后，他借一位虚构囚犯的笔，带读者走进西伯利亚的监狱大院。'],
    scan: 'Notes_from_a_Dead_House.jpg',
    source: 'https://ru.wikisource.org/wiki/Записки_из_Мёртвого_дома_(Достоевский)/Часть_1/Глава_1',
  },
  {
    id: 'crime', year: 1867, tone: '#763d30',
    name: ['Crime and Punishment','罪与罚'],
    part: ['Part IV · Chapter 4','第四部 · 第四章'],
    ru: 'Я не тебе поклонился, я всему страданию человеческому поклонился.',
    line: ['I bowed not to you, but to all human suffering.','我不是向你一个人鞠躬，我向人类的一切苦难鞠躬。'],
    story: ['In Sonia’s small room, Raskolnikov suddenly kneels and kisses her foot. When she draws back in alarm, he gets to his feet and says this.','在索尼娅的小屋里，拉斯柯尔尼科夫突然俯身，吻了她的脚。索尼娅惊得往后退，他站起身，说出了这句话。'],
    scan: 'Cover_of_the_first_edition_of_Crime_and_Punishment.jpg',
    source: 'https://ilibrary.ru/text/69/p.24/index.html',
  },
  {
    id: 'demons', year: 1873, tone: '#433d58',
    name: ['Demons','群魔'],
    part: ['Part II · Chapter 1','第二部 · 第一章'],
    ru: 'Человек несчастлив потому, что не знает, что он счастлив; только потому.',
    line: ['A person is unhappy only because they do not know they are happy.','人之所以不幸，只是因为他不知道自己是幸福的。'],
    story: ['Late at night, Kirillov tells Stavrogin he is happy. He remembers the veins on a green leaf and the sun shining through it. The leaf is good, he says. Everything is good.','深夜，基里洛夫告诉斯塔夫罗金，自己很幸福。他想起小时候闭眼看见的一片绿叶，叶脉分明，阳光明亮。他说，叶子真好，一切都好。'],
    scan: "The_first_edition_of_Dostoevsky's_novel_Demons_Petersburg_1873.JPG",
    source: 'https://ru.wikisource.org/wiki/Бесы_(Достоевский)/Часть_2/Глава_1',
  },
  {
    id: 'idiot', year: 1874, tone: '#344e67',
    name: ['The Idiot','白痴'],
    part: ['Part II · Chapter 5','第二部 · 第五章'],
    ru: 'Сострадание есть главнейший и, может быть, единственный закон бытия всего человечества.',
    line: ['Compassion is the foremost law of human existence, and perhaps the only one.','同情是全人类生存的首要法则，也许是唯一的法则。'],
    story: ['Walking through Petersburg, Prince Myshkin wrestles with his suspicion of Rogozhin. For a moment he imagines what compassion might teach them both.','梅什金公爵走在彼得堡街头，一再怀疑罗戈任，又一再为自己的猜疑感到羞愧。这句话出现在他内心的争辩中。'],
    scan: 'Достоевский_Фёдор._Идиот._Части_1_и_2._Титульный_лист_(1874).jpg',
    source: 'https://ilibrary.ru/text/94/p.21/index.html',
  },
  {
    id: 'brothers', year: 1881, tone: '#644636',
    name: ['The Brothers Karamazov','卡拉马佐夫兄弟'],
    part: ['Book II · Chapter 2','第二卷 · 第二章'],
    ru: 'Главное, самому себе не лгите.',
    line: ['Above all, do not lie to yourself.','最要紧的是，别对自己说谎。'],
    story: ['At the monastery, the father of the Karamazov brothers plays the fool. When he asks what he must do to be saved, the elder Zosima gives him this advice.','在修道院里，老卡拉马佐夫插科打诨，问自己要怎样才能得救。佐西马长老给了他这个忠告。'],
    scan: 'The_Brothers_Karamazov_first_edition_cover_page.JPG',
    source: 'https://ru.wikisource.org/wiki/Братья_Карамазовы_(Достоевский)/Книга_вторая/II',
  }
]

const svg = (path:string) => '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round"><path d="'+path+'"/></svg>'
const book = svg('M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14')
const num = (i:number) => String(i+1).padStart(2,'0')
const local = (pair:string[]) => t(pair[0],pair[1])

export const booksButton = () => '<button type="button" data-do="books" class="open-books">'+book+t('Behind the story','幕后故事')+'</button>'

export function openBooks(){
  if(document.querySelector('#after-pardon'))return
  const dialog=document.createElement('dialog')
  dialog.id='after-pardon'
  dialog.setAttribute('aria-labelledby','shelf-title')
  const close=t('Close','关闭'),prev=t('Previous book','上一本'),next=t('Next book','下一本')
  const tabs=shelf.map((b,i)=>'<button aria-label="'+local(b.name)+'"><span>'+num(i)+'</span>'+local(b.name)+'</button>').join('')
  dialog.innerHTML=`<div class="reading-room">
    <header>${book}<h2 id="shelf-title">${t('After the pardon','赦免之后')}</h2>
      <span>${t('Fyodor Dostoevsky','陀思妥耶夫斯基')}</span>
      <button class="leave" aria-label="${close}">${svg('M5 5l14 14M19 5L5 19')}</button>
    </header>
    <div class="spread">
      <div class="display-case">
        <button class="volume"><img draggable="false" alt=""><span>${svg('M10 3a7 7 0 1 0 0 14 7 7 0 1 0 0-14M15 15l6 6M7 10h6M10 7v6')}</span></button>
        <button class="reload" hidden></button>
        <a target="_blank" rel="noopener noreferrer" class="edition"></a>
      </div>
      <section aria-live="polite" aria-atomic="true"><div class="leaf">
        <small></small><h3></h3>
        <blockquote></blockquote>
        <p lang="ru"></p><a target="_blank" rel="noopener noreferrer" class="passage"></a>
        <p class="context"></p>
      </div></section>
    </div>
    <footer>
      <button class="earlier" aria-label="${prev}">${svg('M20 12H4m7-7-7 7 7 7')}</button>
      <nav aria-label="${t('Works','作品目录')}">${tabs}</nav>
      <button class="later" aria-label="${next}">${svg('M4 12h16m-7-7 7 7-7 7')}</button>
    </footer>
  </div>`
  document.body.append(dialog)
  const get=<E extends HTMLElement=HTMLElement>(s:string)=>dialog.querySelector<E>(s)!
  const img=get<HTMLImageElement>('img'), retry=get('button.reload'), nav=get('nav')
  const choices=Array.from(nav.querySelectorAll('button'))
  let current=0
  const center=()=>{
    const item=choices[current]
    nav.scrollLeft=item.offsetLeft-(nav.clientWidth-item.offsetWidth)/2
  }
  function load(){
    retry.hidden=true
    img.style.visibility='hidden'
    img.src=picture('/books/'+shelf[current].id+'.webp')
  }
  img.onload=()=>{img.style.visibility='visible'}
  img.onerror=()=>{retry.hidden=false}
  retry.textContent=t('Retry image','重新加载图片')
  retry.onclick=load
  const reconnect=()=>{if(!retry.hidden)load()}
  function turn(index:number){
    current=(index+shelf.length)%shelf.length
    const b=shelf[current]
    dialog.style.setProperty('--cloth',b.tone)
    img.alt=local(b.name)+t(' · Russian edition',' · 俄文版')
    load()
    const edition=get<HTMLAnchorElement>('.edition')
    edition.href='https://commons.wikimedia.org/wiki/File:'+b.scan
    edition.textContent=b.year+'  ·  '+(b.id==='idiot'||b.id==='notes'?t('Russian title page','俄文版扉页'):t('Russian cover','俄文版封面'))+' ↗'
    get('small').textContent=t('BEHIND THE STORY','幕后故事')+'　/　'+num(current)+' — '+num(shelf.length-1)
    get('h3').textContent=local(b.name)
    get('blockquote').textContent=t('“','「')+local(b.line)+t('”','」')
    get('p[lang]').textContent=b.ru
    get('.context').textContent=local(b.story)
    const passage=get<HTMLAnchorElement>('.passage')
    passage.href=b.source
    passage.textContent=local(b.part)+t('　Russian text ↗','　俄文原文 ↗')
    get('section').scrollTop=0
    choices.forEach((el,i)=>el.setAttribute('aria-current',String(i===current)))
    center()
  }
  const volume=get('.volume')
  function enlarge(on:boolean){
    dialog.classList.toggle('full-page',on)
    volume.setAttribute('aria-label',on?t('Return to quotation','返回摘句'):t('Enlarge page','放大图版'))
    volume.setAttribute('aria-pressed',String(on))
    get('.leave').setAttribute('aria-label',on?t('Return to quotation','返回摘句'):close)
    if(!on)center()
  }
  volume.onclick=()=>enlarge(!dialog.classList.contains('full-page'))
  dialog.oncancel=e=>{
    if(dialog.classList.contains('full-page')){e.preventDefault();enlarge(false)}
  }
  const spread=get('.spread')
  let start:Touch | undefined
  spread.ontouchstart=e=>{start=e.touches.length===1?e.touches[0]:undefined}
  spread.ontouchend=e=>{
    if(!start)return
    const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY
    start=undefined
    if(Math.abs(dx)>Math.max(48,Math.abs(dy)*1.5)){
      e.preventDefault()
      turn(current+(dx<0?1:-1))
    }
  }
  choices.forEach((el,i)=>el.onclick=()=>turn(i))
  get('.earlier').onclick=()=>turn(current-1)
  get('.later').onclick=()=>turn(current+1)
  get('.leave').onclick=()=>dialog.classList.contains('full-page')?enlarge(false):dialog.close()
  dialog.onkeydown=e=>{
    e.stopPropagation()
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault()
      turn(current+(e.key==='ArrowLeft'?-1:1))
    }
  }
  dialog.onclose=()=>{
    window.removeEventListener('resize',center)
    window.removeEventListener('online',reconnect)
    dialog.remove()
    if(location.hash==='#books') history.replaceState(null,'',location.pathname+location.search)
  }
  window.addEventListener('resize',center)
  window.addEventListener('online',reconnect)
  dialog.showModal()
  enlarge(false)
  turn(0)
}
