// Same circular travel and centre dead zone as the earlier chapters.
// Keep both components analogue so a diagonal still pedals while turning.
export function stickAxes(dx:number,dy:number,radius:number){
 const n=Math.max(radius,Math.hypot(dx,dy),1)
 const dead=(v:number)=>Math.sign(v)*Math.max(0,(Math.abs(v)-.13)/.87)
 return {x:dead(dx/n),y:dead(-dy/n)}
}
export const directionCodes=['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown']
export function rideInput(keys:Set<string>,stick:{x:number,y:number}){
 const left=keys.has('KeyA')||keys.has('ArrowLeft')
 const right=keys.has('KeyD')||keys.has('ArrowRight')
 const forward=keys.has('KeyW')||keys.has('ArrowUp')
 const back=keys.has('KeyS')||keys.has('ArrowDown')
 const side=left||right?Number(right)-Number(left):stick.x
 const brakeForce=back?1:Math.max(0,-stick.y)
 const drive=brakeForce?0:forward?1:Math.max(0,stick.y)
 return {side,drive,brake:brakeForce>0,brakeForce}
}
