import { t } from '../core/language'
import { arrivalState, gate, gateRoute, opportunity, type Run } from './ride'

const paths={
  order:'<path fill="#ffe7c0" d="M2 5h20v14H2z"/><path fill="none" stroke="#996541" d="m2 6 10 7 10-7"/><circle fill="#c7442c" cx="12" cy="13" r="4"/>',
  coin:'<circle fill="#bcc8d0" stroke="#f9f5dd" cx="12" cy="12" r="10"/><circle fill="none" stroke="#66758a" cx="12" cy="12" r="7.5"/><path stroke="#43566a" stroke-width="1.6" fill="none" d="M10 18V7h3a3 3 0 1 1 0 6H8m0 2h6"/>',
  voice:'<path fill="#bddcca" d="M2 3h20v14H10l-6 5v-5H2z"/><path stroke="#35473b" d="M6 8h12M6 12h8"/>',
  token:'<path fill="#965839" stroke="#ecc488" d="M2 6h20v13H2z"/><path stroke="#ecc488" fill="none" d="M2 12h20M8 6V4h8v2m-5 5h2v3h-2z"/>',
  watch:'<circle fill="none" stroke="#ecc488" stroke-width="2" cx="12" cy="14" r="8.5"/><path fill="none" stroke="#ecc488" stroke-width="2" d="M10 2h4m-2 0v3m0 3v6l4 2"/>',
}
function icon(name:keyof typeof paths,label:string,state=''){
  return '<span class="'+state+'"><svg aria-hidden="true" viewBox="0 0 24 24">'+paths[name]+'</svg>'+label+'</span>'
}
let previous=''
export function drawSatchel(el:HTMLElement,s:Run,spent:boolean){
  const key=[t('en','zh'),s.seal,s.coins,spent,s.boy,s.basket,s.hasPistol].join('/')
  if(key===previous)return
  previous=key
  const label={
    intact:t('Order','赦免令'),loose:t('Loose','封袋松动'),dropped:t('Dropped','掉落'),lost:t('Lost','遗失')
  }[s.seal]
  el.innerHTML=icon('order',label,s.seal)+icon('coin','×'+s.coins)+icon('watch',spent?'–':'10s',spent?'spent':'')+
    (s.boy||s.basket?icon('voice',t('Witness','人证')):'')+(s.hasPistol?icon('token',t('Heirloom','旧枪')):'')
}
export function ridingCue(s:Run,mobile:boolean,spent:boolean){
  if(s.seal==='dropped')return (s.dropX<s.x-1.4?'← ':'')+t('Recover the order','捡回赦免令')+' · '+Math.max(0,Math.ceil(s.dropAt-s.d))+' m'+(s.dropX>s.x+1.4?' →':'')
  if(!s.cleared&&s.d>gate-54){
    if(gateRoute(s)==='seal')return t('Wax seal visible · Ride through','亮出火漆 · 直接通过')
    const routes=[]
    const active=gateRoute(s)
    const mark=(label:string,method:string)=>method===active?'‹ '+label+' ›':label
    if(s.coins)routes.push(mark(t('← Pay 1','← 给 1 卢布'),'bribe'))
    routes.push(mark(t('Rush','直行强闯'),'forced'))
    if(s.boy||s.basket)routes.push(mark(t('Witness →','人证 →'),'witness'))
    return routes.join('　')
  }
  const a=opportunity(s)
  if(a){
    const name=a.id==='boy'?t('Take his hand','拉住学徒'):a.id==='basket'?t('Catch the basket','接住筐'):t('Student’s heirloom','学生托付的旧枪')
    const dx=a.x-s.x
    const action=s.grasp?t('Ready','已伸手'):mobile?t('Tap to reach','点此伸手'):t('E · Reach','E 伸手')
    return (dx< -2.35?'← ':'')+name+' · '+action+(dx>2.35?' →':'')
  }
  if(!spent&&s.seal==='lost'&&s.d<s.dropAt+52)return t('Rewind for a second chance','倒转怀表，再试一次')
  return ''
}
export function passage(s:Run){
  if(s.gateMethod==='witness')return s.boy?t('A boy’s voice got you through.','是学徒在人群里喊了一声，卫兵才让开。'):t('The washerwoman vouched for you.','洗衣妇认出了你的马，替你作了证。')
  if(s.gateMethod==='bribe')return t('The sentry pocketed your silver.','卫兵收下了你的银币。')
  if(s.gateMethod==='forced')return t('You hear the sentries riding after you.','身后，追兵踏碎了薄雪。')
  if(arrivalState(s).seal==='intact'&&s.recovered)return t('A water stain crosses the seal you recovered.','捡回来的火漆旁，洇着一圈雪水。')
  return ''
}
