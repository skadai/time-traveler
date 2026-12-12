import { Mesh, PlaneGeometry, ShaderMaterial } from "three"

const disc=new PlaneGeometry(1,1)
const contactMat=new ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;void main(){
    float a=1.-smoothstep(.07,.5,length(v));
    gl_FragColor=vec4(.095,.065,.152,a*.65);
  }`
})
export function contact(scale=1){
  const m=new Mesh(disc,contactMat)
  m.userData.noOutline=m.userData.keepMaterial=true
  m.rotation.x=-Math.PI/2;m.position.y=.054;m.scale.set(scale*1.53,scale*.86,1)
  return m
}
export function paper(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=192
  const ctx=canvas.getContext('2d')!
  const img=ctx.createImageData(192,192)
  for(let i=0;i<img.data.length;i+=4){
    const v=Math.round(Math.random()*128+64)
    img.data.set([v,v,v,255],i)
  }
  ctx.putImageData(img,0,0)
  const layer=document.createElement('div')
  layer.style.cssText='position:fixed;inset:0;pointer-events:none;opacity:.16;mix-blend-mode:soft-light;background-image:url('+canvas.toDataURL()+')'
  document.getElementById('city')!.after(layer)
}
