import { contact } from './finish'
import { seam, sweep, tailor } from './tailor'
import { Group, Color, Vector3 } from 'three'
import { model, type Paint, low, ball, gold, wood } from './paint'

// 'tambour' is the 1792 French drummer: same kit, royal-blue coat.
const drummer=(role:string)=>role==='drum'||role==='tambour'
const frenchCoat=(role:string)=>role==='tambour'||role==='rouget'
const soot=0x302734,boot=0x4e3938, linen=0xffeac6, flesh=0xf6ba8e, blush=0xda826b
const wool=[0x973f33,0x375772,0x92725b,0xc38a48,0x5e4351,0x435e51]
const scarves=[0xf7c47c,0xb14b37,0x325766,0x923227,0xb87941,0xf7d4a0]
const dye=(base:number,amount:number)=>new Color(base).multiplyScalar(amount).getHex()
function portrait(p:Paint,n:number,role:string){
  const kid=role==='child',scarf=role==='woman'||role==='washer'||role==='daughter', officer=role==='guard'||role==='general'||drummer(role)||role==='rouget'
  const cap=officer?0x224337:scarf?(role==='washer'?0xa03b31:0x2e6070):kid?0x655043:[0x665046,0x433640,0x7e543a][n%3]
  const hair=role==='groom'?0xa89a8d:[0x6e3e2b,0x392731,0x915937,0x81412b][n%4]
  // Face, tapered chin and waves of hair beneath the hat. Origin at the scarf.
  tailor(p,flesh,[[.025,.022,.018,0,.068],[.043,.062,.064,0,.054],[.082,.099,.103,0,.023],[.13,.123,.126,0,.011],[.18,.126,.133],[.239,.12,.126],[.285,.075,.09],[.3,.008,.01]])
  p.o(hair,0,.198,-.038,.283,.294,.241)
  if(role==='groom'){
    tailor(p,0x9c8a80,[[-.047,.018,.023,0,.117],[.004,.092,.047,0,.094],[.075,.124,.061,0,.077],[.095,.088,.028,0,.08]],.09)
    for(let i=-4;i<=4;i++){
      const x=.023*i,z=.138-i*i*.0021
      sweep(p,i%2?0xa99587:0xd6c5ac,[[x,.086,z-.015],[x,.048+Math.abs(i)*.006,z],[x*.69+.01,-.033+Math.abs(i)*.017,z-.004]],[.012,.024,.002],.83)
    }
  }
  for(const side of [-1,1]){
    const x=side*.052,iris=kid?0x527278:0x714833
    p.o(flesh,.125*side,.136,.009,.036,.066,.041)
    p.o(blush,.13*side,.136,.024,.019,.038,.017)
    p.part(ball,0xfff1dc,x,.147,.128,.059,kid?.034:.025,.012,0,side*.32)
    p.o(soot,x,.148,.135,.025,kid?.033:.025,.011)
    p.o(iris,x,.145,.139,.019,.019,.007)
    p.o(0xfff4df,x-.004,.154,.143,.008,.008,.006)
    seam(p,soot,.008,[x-side*.026,.156,.137],[x,.163,.139],[x+side*.034,.159,.12])
    seam(p,hair,.013,[side*.022,.19+(kid?.012:0),.132],[side*.061,.197,.121],[side*.087,.19,.102])
    p.part(ball,0xec9782,.079*side,.117,.108,.049,.022,.01,0,side*.6)
    if(role==='groom')seam(p,0x975442,.004,[side*.045,.121,.132],[side*.078,.125,.117],[side*.095,.134,.098])
    p.part(ball,hair,.106*side,.199,.071,.041,.104,.045,0,0,side*.22)
    for(let i=0;i<3;i++)p.part(ball,hair,.121*side,.131+i*.028,-.04,.061,.076,.112,0,0,side*.26)
  }
  p.o(flesh,0,.131,.137,.029,.043,.031)
  p.o(blush,0,.115,.146,.022,.01,.014)
  seam(p,0x9a4941,.009,[-.029,.085,.126],[.003,.082,.13],[.027,.086,.126])
  if(kid)p.o(0x682f36,0,.078,.128,.034,.018,.01)
  if(role==='guard'||role==='general'||role==='groom'||(!scarf&&!kid&&n===2&&role!=='white'))for(const s of [-1,1])
    sweep(p,hair,[[0,.104,.145],[.027*s,.101,.145],[.058*s,.092,.131],[.082*s,.099,.112]],[.007,.017,.013,.001],.71)
  for(let i=-3;i<=3;i++){
    const x=.032*i
    const wave=.022*Math.sin(i*1.38+n)
    sweep(p,i%3===1?dye(hair,1.18):hair,[[x*.61,.32,.039],[x,.281+wave,.111-3*x*x],
      [x+.012,.24+wave*.4,.124-3*x*x],[x+.032,.214+wave*.53,.128-3.6*(x+.032)**2]],[.019,.041,.032,.002],.68)
  }
  if(role==='rouget'){
    for(const side of [-1,1])for(let i=0;i<4;i++)p.o(0x503425,side*.122,.14+i*.037,-.041,.11,.084,.132)
    p.o(0x432e28,0,.138,-.145,.225,.248,.154)
    p.o(0x22202b,0,.068,-.173,.277,.067,.073)
    return
  }
  if(role==='white'){
    for(const s of [-1,1]){
      sweep(p,hair,[[s*.094,.29,.01],[s*.123,.234,.054],[s*.112,.125,.061]],[.039,.032,.009])
      if(n===2)sweep(p,hair,[[s*.106,.142,.058],[s*.112,.089,.075],[s*.078,.042,.094]],[.011,.016,.002])
    }
    return
  }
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
      tailor(p,0x73372d,[[h-.016,.166,.17],[h-.004,.168,.17]])
      p.o(gold,0,.307,.17,.057,.072,.016)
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
    sweep(p,linen,[[-.22,1.36,.063],[-.158,1.313,.137],[-.096,1.244,.176],
      [.022,1.127,.181],[.135,1.006,.151],[.211,.91,.088]],[.027,.032,.032,.032,.032,.026],.24)
    for(const s of [-1,1]){
      p.o(gold,s*.204,1.363,0,.169,.044,.185)
      for(let j=-2;j<=2;j++)seam(p,0xc58c41,.014,[s*(.205+j*.022),1.361,.077],[s*(.217+j*.022),1.312,.081])
    }
    if(role==='general'){
      for(let j=0;j<3;j++){
        const x=.089+j*.031,z=.167-j*.011
        p.b(j===1?linen:0x963127,x,1.258,z,.028,.042,.013,0,.33)
        p.o(gold,x,1.233,z+.006,.034,.036,.013)
      }
    }
  }else if(role==='white'){
    tailor(p,0xe2c9ab,[[1.324,.158,.138],[1.378,.173,.147],[1.423,.148,.136],[1.436,.131,.123]],.036)
    for(const s of [-1,1]){
      sweep(p,0xddc9b6,[[s*.16,1.375,.042],[s*.103,1.314,.133],[s*.118,1.248,.154],[s*.012,1.134,.169]],[.027,.049,.035,.002],.28)
      sweep(p,0xe0cdbe,[[s*.061,.955,.15],[s*.095,.778,.17],[s*.131,.52,.209]],[.008,.025,.007],.4)
    }
    tailor(p,0x654433,[[.974,.224,.167],[1.021,.223,.169]])
  }
  if(role!=='white'){
    tailor(p,scarf,[[1.314,.152,.159],[1.349,.187,.172],[1.405,.167,.159],[1.444,.148,.147],[1.452,.083,.092]],.057)
    if(!uniform){
      seam(p,dye(scarf,.68),.022,[-.166,1.374,.056],[0,1.338,.168],[.133,1.39,.108])
      sweep(p,scarf,[[.042,1.368,.161],[.081,1.283,.185],[.12,1.179,.176],[.14,1.053,.156]],[.045,.061,.05,.056],.56)
      seam(p,dye(scarf,1.6),.009,[.096,1.088,.177],[.137,1.082,.191],[.184,1.079,.169])
      for(let j=0;j<6;j++)seam(p,scarf,.01,[.103+j*.015,1.057,.169],[.111+j*.016,1.016,.18])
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
      tailor(p,boot,[[-.569,.072,.077,0,.115],[-.509,.089,.09,0,.087]])
      const trim=role==='general'||role==='guard'||drummer(role)||role==='rouget'?gold:dye(coat,.68)
      tailor(p,trim,[[-.527,.086,.091,0,.097],[-.507,.091,.092,0,.088]])
      p.o(trim,side*.082,-.537,.106,.018,.025,.021)
      p.o(boot,0,-.605,.137,.135,.189,.133)
      p.o(boot,-side*.051,-.579,.177,.058,.108,.067)
    })
    arm.position.set(side*.224,1.29,0);arm.rotation.z=side*.141;arms.push(arm);body.add(arm)
  }
  // The tip moves in a fixed-radius arc about the glove. Its lowest point
  // is one bead radius above the drum skin, regardless of body sway or yaw.
  const sticks = drummer(role) ? arms.map((_,i)=>{
    const stick=model('baton',p=>{
      p.pole(wood,0,.134,0,.024,.446)
      p.o(0xefd09a,0,.36,0,.035,.036,.035)
      p.pole(gold,0,-.069,0,.026,.018)
    })
    stick.name='baton'+i
    body.add(stick)
    return stick
  }) : []
  const direction = new Vector3(), axis = new Vector3(0,1,0)
  // Local to the glove: the seal stays above the thumb throughout a handoff.
  const order=role==='general'?model('order',p=>{
    p.b(0xffedc5,0,0,0,.316,.166,.016)
    for(const s of [-1,1]){
      seam(p,0xa87045,.005,[s*.15,.078,.01],[0,-.014,.011])
      seam(p,0xd8af7f,.004,[s*.151,-.079,.01],[s*.058,.022,.011])
    }
    p.o(0x972921,0,-.009,.016,.064,.064,.021)
    p.o(0xcc4631,0,-.009,.027,.042,.042,.006)
    p.o(gold,0,-.009,.031,.014,.016,.005)
  }):null
  if(order){
    order.position.set(.067,-.687,.164)
    arms[0].add(order)
  }
  root.add(contact())
  const phase=n*2.7
  if(role==='rouget')root.userData.hand=arms[0]
  root.userData.pose=(time:number,walk=0,reach=0)=>{
    if(order)order.visible=reach>.65
    const sway=Math.sin(time*2.7+phase),step=Math.sin(time*7+phase)*walk
    body.position.y=.006*sway+.032*Math.abs(step)
    face.rotation.set(.028*sway-.09*reach,Math.sin(time*1.48+phase)*.17,.039*Math.cos(time*1.6+phase))
    for(let j=0;j<2;j++){
      const s=j*2-1
      legs[j].rotation.x=step*s*.53
      const arm=arms[j],stick=sticks[j]
      if(stick){
        const lift=.5-.5*s*Math.cos(time*14)
        arm.rotation.set(-1.225-.275*lift,0,s*.11)
        const grip=stick.position.set(-s*.029,-.605,.15).applyQuaternion(arm.quaternion).add(arm.position)
        const dy=1.148+.42*lift-grip.y
        direction.set(.072*s-grip.x,0,.39-grip.z).setLength(Math.sqrt(Math.max(0,.36**2-dy*dy)))
        direction.y=dy
        stick.quaternion.setFromUnitVectors(axis,direction.normalize())
      }else{
        arm.rotation.x=role==='general'&&!j&&reach>.65?-1.44:-.09-.036*sway-step*s*.36-(j===0?reach*1.55:reach*.37)
        arm.rotation.z=s*(.135+.06*Math.abs(step)+.09*reach)
      }
      if(order&&j===0)order.rotation.set(-arms[j].rotation.x-.11,0,.08)
    }
  }
  root.userData.pose(0)
  return root
}
