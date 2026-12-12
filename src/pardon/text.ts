import { t } from '../core/language'
import type { Run,Choice } from './ride'
export const lines=()=>({
  N01:t('Saint Petersburg. December 1849. A sealed order, and a city waking under snow.','1849 年 12 月，彼得堡。一封密令，一座刚从雪中醒来的城。'),
  C01:t('Take this to the parade ground. Wait for the final drum roll.','把这封令送到校场。等最后一阵鼓声。'),
  C02:t('My boy plays the drum there. I hope he took his gloves.','我儿子在那儿打鼓。不知道他戴手套了没有。'),
  C03:t('Thank you! At Haymarket, take the courtyard on your left!','谢谢你！到干草广场，走左边的穿堂院！'),
  C04:t('Listen for my mallet. That ice is thin!','听我的槌声！那里的冰薄！'),
  C05:t('Rein in! Show me the seal.','勒马！让我看封印。'),
  C06:t('Is it a pardon? Will they live?','是赦免吗？他们能活下来吗？'),
  N02:t('The drums fall silent. The sentences are commuted.','鼓声停了。改判的命令当众宣读。'),
  N03:t('Life is a gift. Life is happiness. Every minute might have been an age of happiness.','生命是一份礼物。生命就是幸福。每一分钟本可以是一个世纪的幸福。'),
})
export type Line=keyof ReturnType<typeof lines>
export function choice(id:Choice,s:Run){
  const q={
    river:[t('Two ways across','冰河岔路'),t('The canal is frozen. The road along the bank bends around three crossings.','运河结冰了。走岸上大路还要绕过三个路口。'),t('Take the ice · Risk a slip','抄冰面近路 · 有打滑风险'),t('Take the bank · 4 s','沿岸绕行 · 4 秒')],
    march:[t('A funeral crosses the square','送葬队伍'),t('Candles flicker in the crowd. A narrow gap opens on the right.','烛火在人群间晃动。队伍右边露出一道窄缝。'),t('Wait for them · 4 s','等他们走完 · 4 秒'),t('Risk the gap · Kindness −1','从右侧穿过 · 善意 −1'),s.boy?t('Take the boy’s courtyard · Save 60 m','走学徒指的穿堂院 · 少走 60 米'):t('Courtyard · Help the apprentice first','穿堂院 · 需先帮助学徒')],
    woman:[t('A woman in a shawl','裹头巾的女人'),lines().C06,t('Tell her yes · The crowd will gather','告诉她会的 · 人群会涌来'),t('Keep the order secret','守住秘密')],
  }
  if(id==='boy'||id==='basket')throw Error('Moving encounters do not open a dialog')
  return q[id]
}
export const titles=()=>[t('Hot sbiten','一杯热蜂蜜饮'),t('An outstretched hand','伸来的手'),t('A wooden mallet','木槌声'),t('A courtyard','穿堂院'),t('A whispered promise','低声的承诺'),t('Beneath the ice','冰下的鱼影'),t('A battered hat','旧高帽'),t('The drummer’s hands','鼓手冻红的手'),t('A sign of the cross','胸前的十字'),t('The second group','第二队'),t('Three white shirts','三件白衬衫'),t('A glint of gold','金顶的阳光'),t('A cloud of breath','呼出的白气'),t('A final beat','最后一拍'),t('The order','宣读改判')]
// Short paraphrases in letter order. The final sentence is translated separately.
export const letter=()=>[
 t('Brother, dear friend, it is decided.','哥哥，我亲爱的朋友，一切已有定论。'),
 t('They took us to Semyonovsky Square today.','今天，他们把我们带到谢苗诺夫校场。'),
 t('We heard our sentences.','我们听到了判决。'),
 t('They dressed us in white shirts.','他们给我们换上白衬衫。'),
 t('The first three were called forward.','最先的三个人被叫了出去。'),
 t('I was sixth, in the second group.','我排第六，在第二队。'),
 t('I believed I had one minute left.','我以为生命只剩下一分钟。'),
 t('I thought of you and your family.','我想起了你和你的家人。'),
 t('Only then did I know how much I loved you.','直到那一刻，我才知道自己多么爱你。'),
 t('I embraced my friends goodbye.','我和身边的朋友拥抱告别。'),
 t('Then we heard the recall.','随后，传来收队的鼓声。'),
 t('They brought the three men back.','那三个人被带了回来。'),
 t('We learned that our lives were spared.','我们得知自己可以活下去。'),
 t('I asked to see you.','我请求见你一面。'),
 t('All I can do is write to you.','如今我只能给你写信。'),
]
export const beats=()=>[t('Sentence read','宣判'),t('White shirts','换上白衣'),t('The cross','十字架'),t('The ceremony','仪式进行'),t('First group','第一队出列'),t('Blindfolds','蒙眼'),t('Deliver now','现在送达')]
export function beat(clock:number) {return [16,33,52,73,95,110].filter(n=>clock>=n).length}
export const asTime=(v:number)=>{const n=Math.ceil(Math.max(0,v));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')}
export const source='https://rvb.ru/dostoevski/01text/vol15/01text/381.htm'
