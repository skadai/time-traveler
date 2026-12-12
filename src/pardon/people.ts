import { contact } from './finish'
import { BufferGeometry, Float32BufferAttribute, Group, Vector3, Color } from 'three'
import { model, type Paint, low, ball, gold, wood } from './paint'

// 'tambour' is the 1792 French drummer: same kit, royal-blue coat.
const drummer=(role:string)=>role==='drum'||role==='tambour'
const frenchCoat=(role:string)=>role==='tambour'||role==='rouget'
const soot=0x302734,boot=0x4e3938, linen=0xffeac6, flesh=0xf6ba8e, blush=0xda826b
const wool=[0x973f33,0x375772,0x92725b,0xc38a48,0x5e4351,0x435e51]
const scarves=[0xf7c47c,0xb14b37,0x325766,0x923227,0xb87941,0xf7d4a0]
const dye=(base:number,amount:number)=>new Color(base).multiplyScalar(amount).getHex()
type Row=[number,number,number,number?,number?]
// Dress a series of oval sections. The hem ripples more than the waist.
function tailor(p:Paint,c:number,rows:Row[],fold=0,segments=18){
  const pos:number[]=[],tri:number[]=[]
  rows.forEach(([y,w,d,x=0,z=0],j)=>{
    for(let i=0;i<segments;i++){
      const a=i*Math.PI*2/segments
      const f=1+fold*(1-j/rows.length)*Math.cos(7*a+j*.17)
      pos.push(x+Math.sin(a)*w*f,y,z+Math.cos(a)*d*f)
      if(!j)continue
      const u=(j-1)*segments+i,v=(j-1)*segments+(i+1)%segments
      tri.push(u,v,u+segments,v,v+segments,u+segments)
    }
  })
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(pos,3))
  geo.setIndex(tri);geo.computeVertexNormals()
  p.part(geo.toNonIndexed(),c,0,0,0,1,1,1)
}
type P=[number,number,number]
function seam(p:Paint,c:number,size:number,...path:P[]){
  for(let j=1;j<path.length;j++){
    const a=new Vector3(...path[j-1]),b=new Vector3(...path[j])
    const m=a.clone().lerp(b,.5),dir=b.sub(a)
    const dx=Math.hypot(dir.x,dir.y)
    p.part(ball,c,m.x,m.y,m.z,size,dir.length()+size*.54,size,0,0,-Math.atan2(dir.x,dir.y))
    if(Math.abs(dir.z)>dx*.6)p.part(ball,c,m.x,m.y,m.z,size,dir.length()+size*.5,size,Math.atan2(dir.z,dir.y),0,0)
  }
}
function portrait(p:Paint,n:number,role:string){
  const kid=role==='child',scarf=role==='woman'||role==='washer'||role==='daughter', officer=role==='guard'||role==='general'||drummer(role)||role==='rouget'
  const cap=officer?0x224337:scarf?(role==='washer'?0xa03b31:0x2e6070):kid?0x655043:[0x665046,0x433640,0x7e543a][n%3]
  const hair=role==='groom'?0xa89a8d:[0x6e3e2b,0x392731,0x915937,0x81412b][n%4]
  // Face, tapered chin and waves of hair beneath the hat. Origin at the scarf.
  tailor(p,flesh,[[.025,.022,.018,0,.068],[.043,.062,.064,0,.054],[.082,.099,.103,0,.023],[.13,.123,.126,0,.011],[.18,.126,.133],[.239,.12,.126],[.285,.075,.09],[.3,.008,.01]])
  p.o(hair,0,.198,-.038,.283,.294,.241)
  if(role==='groom'){
    for(let i=-4;i<=4;i++)p.part(ball,i%2?0xa29789:0xc6b9a6,.022*i,.047+Math.abs(i)*.006,.104-i*i*.002,.063,.126-Math.abs(i)*.012,.064,0,0,-.106*i)
  }
  for(const side of [-1,1]){
    const x=side*.052,iris=kid?0x527278:0x714833
    p.o(flesh,.125*side,.136,.009,.036,.066,.041)
    p.o(blush,.13*side,.136,.024,.019,.038,.017)
    p.part(ball,0xfff1dc,x,.147,.128,.059,kid?.034:.025,.012,0,side*.32)
    p.o(soot,x,.148,.135,.027,kid?.036:.027,.011)
    p.o(iris,x,.145,.139,.019,.019,.007)
    p.o(0xfff4df,x-.004,.154,.143,.008,.008,.006)
    seam(p,soot,.008,[x-side*.026,.156,.137],[x,.163,.139],[x+side*.034,.159,.12])
    seam(p,hair,.013,[side*.022,.19+(kid?.012:0),.132],[side*.061,.197,.121],[side*.087,.19,.102])
    p.part(ball,0xec9782,.079*side,.117,.108,.053,.025,.012,0,side*.6)
    p.part(ball,hair,.106*side,.199,.071,.041,.104,.045,0,0,side*.22)
    for(let i=0;i<3;i++)p.part(ball,hair,.121*side,.131+i*.028,-.04,.061,.076,.112,0,0,side*.26)
  }
  p.o(flesh,0,.131,.137,.029,.043,.031)
  p.o(blush,0,.115,.146,.022,.01,.014)
  seam(p,0x9a4941,.009,[-.029,.085,.126],[.003,.082,.13],[.027,.086,.126])
  if(kid)p.o(0x682f36,0,.078,.128,.034,.018,.01)
  if(role==='guard'||role==='general'||(!scarf&&!kid&&n===2&&role!=='white'))for(const s of [-1,1])
    seam(p,hair,.029,[0,.103,.144],[.034*s,.098,.133],[.071*s,.097,.112])
  for(let i=-3;i<=3;i++){
    const x=.032*i
    p.part(ball,hair,x,.248+.009*Math.sin(i*3),.113-x*x*3,.058,.104,.045,0,0,.42+i*.08)
  }
  if(role==='rouget'){
    for(const side of [-1,1])for(let i=0;i<4;i++)p.o(0x503425,side*.122,.14+i*.037,-.041,.11,.084,.132)
    p.o(0x432e28,0,.138,-.145,.225,.248,.154)
    p.o(0x22202b,0,.068,-.173,.277,.067,.073)
    return
  }
  if(role==='white')return
  if(scarf){
    p.o(cap,0,.206,-.063,.354,.332,.328)
    for(const s of [-1,1]){
      seam(p,cap,.088,[0,.317,.066],[s*.101,.274,.094],[s*.149,.17,.041],[s*.126,.063,.104],[0,-.011,.162])
      seam(p,linen,.009,[0,.303,.105],[s*.107,.264,.122],[s*.14,.175,.089],[s*.106,.071,.147],[0,-.011,.207])
      for(let k=0;k<5;k++)p.o(0xf3bb76,.146*s,.11+k*.028,.092,.012,.014,.014)
    }
    p.o(cap,0,0,.181,.087,.074,.073)
  }else if(officer||role==='student'){
    const h=role==='student'?.46:.412
    tailor(p,soot,[[.213,.001,.001],[.218,.15,.16],[.25,.145,.15],[h,.166,.169],[h+.01,.001,.001]])
    tailor(p,cap,[[.242,.15,.158],[.313,.159,.165]])
    p.o(soot,0,.222,.126,.278,.021,.15)
    if(officer){
      tailor(p,gold,[[.29,.157,.168],[.299,.159,.17]])
      p.o(gold,0,.307,.17,.048,.067,.016)
      p.o(0xad4435,0,.307,.179,.024,.038,.005)
    }
  }else{
    p.o(cap,0,.291,-.008,.327,.173,.326)
    tailor(p,dye(cap,.68),[[.217,.145,.15],[.236,.164,.161],[.299,.155,.161],[.313,.143,.144]],.025)
    if(kid)p.o(boot,0,.238,.125,.289,.027,.158)
    else for(const s of [-1,1])p.o(cap,s*.14,.199,-.012,.052,.144,.177)
    for(let i=0;i<10;i++)p.part(low,dye(cap,1.35),.153*Math.sin(i*2.4),.242+i%4*.014,.163*Math.cos(i*2.4),.016,.02,.011)
  }
}
function costume(p:Paint,n:number,role:string){
  const dress=role==='woman'||role==='washer'||role==='daughter',uniform=role==='guard'||role==='general'||drummer(role)||role==='rouget',child=role==='child'
  const coat=uniform?(frenchCoat(role)?0x2b3f7a:0x23463e):role==='white'?0xfff5e3:role==='student'?0x433948:wool[n%6]
  const scarf=role==='rouget'?linen:uniform?0x953929:role==='white'?0xd0ad90:scarves[n%6],edge=dye(coat,.52)
  const hem=dress?.14:child?.68:uniform?.39:.5
  const radius=dress?.383:child?.277:.322
  tailor(p,coat,[[hem,.01,.01],[hem,radius,.69*radius],[hem+.06,radius,.7*radius],[.925,.223,.153],[1.019,.203,.147],[1.08,.212,.158],[1.26,.242,.166],[1.349,.234,.131],[1.4,.139,.111],[1.433,.07,.062]],dress?.093:.051,24)
  tailor(p,edge,[[hem+.005,radius+.002,.69*radius+.005],[hem+.044,radius,.7*radius+.004]],dress?.093:.051,24)
  for(const s of [-1,1]){
    seam(p,edge,.014,[s*.156,1.346,.081],[s*.107,1.244,.155],[s*.023,1.143,.167])
    seam(p,dye(coat,1.21),.021,[s*.186,.966,.09],[s*radius*.76,hem+.058,radius*.46])
    if(!dress)seam(p,boot,.018,[s*.114,.863,.16],[s*.197,.908,.119])
  }
  if(!dress){
    seam(p,edge,.012,[.022,1.315,.166],[.014,.956,.16],[.036,hem+.04,radius*.73])
    for(let j=0;j<6;j++)p.o(uniform?gold:boot,.052,1.306-j*.096,.165+(j>3?.018:0),.026,.028,.013)
  }
  tailor(p,boot,[[.968,.223,.163],[1.024,.222,.165]])
  p.b(gold,0,1,.17,.074,.056,.008)
  p.b(boot,0,1,.176,.051,.032,.008)
  if(uniform){
    seam(p,linen,.063,[-.198,1.35,.085],[-.086,1.229,.164],[.12,1.015,.161],[.216,.909,.086])
    for(const s of [-1,1])p.o(gold,s*.2,1.365,0,.17,.042,.19)
  }
  if(role!=='white'){
    tailor(p,scarf,[[1.314,.152,.159],[1.349,.187,.172],[1.405,.167,.159],[1.444,.148,.147],[1.452,.083,.092]],.057)
    if(!uniform){
      seam(p,dye(scarf,.68),.022,[-.166,1.374,.056],[0,1.338,.168],[.133,1.39,.108])
      p.part(ball,scarf,.107,1.216,.158,.107,.383,.073,-.15,0,.27)
      for(let j=0;j<6;j++)p.b(scarf,.108+j*.014,1.033,.193,.008,.056,.013,0,0,.27)
    }
  }
  if(drummer(role)){
    p.pole(0xb84d34,0,.88,.388,.542,.43)
    for(const h of [.67,1.097])p.pole(gold,0,h,.388,.555,.049)
    p.pole(linen,0,1.123,.388,.512,.013)
    for(let i=0;i<12;i++)p.group(0,0,.388,i*Math.PI/6,()=>p.b(linen,0,.88,.27,.013,.432,.012,0,0,i%2?.25:-.25))
  }
}
export function npc(n:number,role=''){
  const root=new Group(),body=new Group(),id=role+n,child=role==='child'
  root.name='citizen:'+id
  const coat=role==='guard'||role==='general'||drummer(role)||role==='rouget'?(frenchCoat(role)?0x2b3f7a:0x23463e):role==='white'?0xfff5e3:role==='student'?0x433948:wool[n%6]
  const face=model('portrait'+id,p=>portrait(p,n,role))
  face.position.y=1.4;face.scale.setScalar(child?1.31:1.08)
  root.add(body);body.add(model('coat'+id,p=>costume(p,n,role)),face)
  if(role==='general'){
    const order=model('order',p=>{
      p.b(0xffedc5,-.32,1.378,.671,.307,.156,.021,-.1,0,-.14)
      p.o(0x972921,-.32,1.383,.69,.059,.059,.014)
      for(const s of [-1,1])p.b(0xbf9768,-.32+s*.071,1.413,.685,.154,.005,.006,0,0,s*.36-.14)
    })
    body.add(order)
  }
  const arms:Group['children']=[],legs:Group['children']=[]
  for(const side of [-1,1]){
    const leg=model('boot'+side,p=>{
      tailor(p,soot,[[-.707,.064,.072],[-.67,.072,.078],[-.44,.071,.073],[-.408,.092,.103],[-.278,.083,.094],[0,.099,.096]])
      p.o(boot,0,-.669,.044,.161,.145,.309)
      p.o(soot,0,-.73,.044,.163,.061,.318)
      tailor(p,boot,[[-.644,.079,.086],[-.473,.083,.085],[-.45,.085,.093],[-.424,.093,.091]])
    })
    leg.position.set(side*.111,.758,side*.038);legs.push(leg);root.add(leg)
    const arm=model('sleeve'+id+side,p=>{
      tailor(p,coat,[[-.565,.063,.071,0,.115],[-.526,.081,.081,0,.092],[-.384,.082,.081,0,.043],[-.288,.092,.091],[-.17,.094,.097],[0,.1,.103],[.053,.073,.083],[.084,.007,.015]],.068)
      tailor(p,boot,[[-.564,.071,.076,0,.115],[-.506,.085,.088,0,.087]])
      p.o(boot,0,-.605,.137,.135,.189,.133)
      p.o(boot,-side*.051,-.579,.177,.058,.108,.067)
      if(drummer(role))p.b(wood,-side*.085,-.792,.199,.026,.482,.026,0,0,-side*.41)
    })
    arm.position.set(side*.224,1.29,0);arm.rotation.z=side*.141;arms.push(arm);body.add(arm)
  }
  root.add(contact())
  const phase=n*2.7
  if(role==='rouget')root.userData.hand=arms[0]
  root.userData.pose=(time:number,walk=0,reach=0)=>{
    if(role==='general')body.children[2].visible=reach>.65
    const sway=Math.sin(time*2.7+phase),step=Math.sin(time*7+phase)*walk
    body.position.y=.006*sway+.032*Math.abs(step)
    face.rotation.set(.028*sway-.09*reach,Math.sin(time*1.48+phase)*.17,.039*Math.cos(time*1.6+phase))
    for(let j=0;j<2;j++){
      const s=j*2-1
      legs[j].rotation.x=step*s*.53
      const beat=drummer(role)?-1.22+s*Math.sin(time*14)*.164:0
      arms[j].rotation.x=role==='general'&&!j&&reach>.65?-1.44:beat-.09-.036*sway-step*s*.36-(j===0?reach*1.55:reach*.37)
      arms[j].rotation.z=s*(.135+.06*Math.abs(step)+.09*reach)
    }
  }
  root.userData.pose(0)
  return root
}
