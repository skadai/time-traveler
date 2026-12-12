import { t } from '../core/language'
import type { SkiState } from './motion'

export type Shape = 'star'|'cross'|'barrel'|'double'|'rocket'|'cork'
export const airTime = .72
export const shapes = {
  star: ['Spread eagle','飞鹰展翅'], cross:['Crossed skis','剪刀交叉'],
  barrel:['Barrel roll','侧空翻'], double:['Double flip','双周空翻'],
  rocket:['Pike','屈体抱膝'], cork:['Corkscrew','偏轴螺旋']
} as const
export const label = (id:Shape)=>t(shapes[id][0],shapes[id][1])
const inputs: Record<string,Shape> = {
  '←←':'barrel','→→':'barrel','←→':'cross','→←':'cross','↑↓':'double','↓↑':'double',
  '↑↑':'star','↓↓':'rocket','←↑':'cork','→↑':'cork','↑←':'cork','↑→':'cork','↓←':'cork','↓→':'cork','←↓':'cork','→↓':'cork'
}
export const direction:Record<string,string>={KeyA:'←',ArrowLeft:'←',KeyD:'→',ArrowRight:'→',KeyW:'↑',ArrowUp:'↑',KeyS:'↓',ArrowDown:'↓'}
export function recordDirection(s:SkiState,key:string){
  if(!key||!s.rampFlight||s.altitude<=0||s.twistTime||s.shape)return
  // Reserve a clear recovery window before accepting a second rotation.
  if(s.altitude+s.lift*airTime-6*airTime**2 < .32)return
  s.sequence=(s.sequence+key).slice(-2)
  const move=inputs[s.sequence]
  if(!move)return
  s.shape=move
  s.sign=s.sequence.includes('←')?-1:1
  s.shapeTime=.001
}
export function stickDirection(x:number,up:boolean,down:boolean){
  if(Math.abs(x)>.48)return x<0?'←':'→'
  return up?'↑':down?'↓':''
}
