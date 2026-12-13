// Stable casting by route stop, so a camera change never swaps a passer-by.
type Hair='Crop'|'Pony'|'Bob'|'Silver'|'Bun'|'Coils'
type Coat='Tee'|'Jacket'|'Smock'|'Jersey'
export type Look={
 hair:Hair,coat:Coat,dye:number,scale:number,skin:number,
 helmet?:number,kit?:'Panniers'|'Basket'|'Bottle',frame?:number,lean?:number
}
const pedestrian=(hair:Hair,coat:Coat,dye:number,scale=1,skin=0xffffff):Look=>({hair,coat,dye,scale,skin})
export const walkers=[
 pedestrian('Bob','Smock',0xff9c58,.93),
 pedestrian('Silver','Jacket',0x7eabb4,1.03,0xecd5b6),
 pedestrian('Bun','Tee',0xbc6884,.97,0xffe9dc),
 pedestrian('Coils','Jacket',0x74bf93,1.055,0xd7a78f),
]
export const runners=[
 pedestrian('Pony','Jersey',0x35bec8,.94),pedestrian('Crop','Tee',0xff764d,1.06,0xd59e86),
 pedestrian('Bun','Jersey',0xf88baa,.98),pedestrian('Coils','Tee',0x9eca5d,1.02,0xe2bd9f),
 pedestrian('Silver','Tee',0xf2efda,.99),pedestrian('Bob','Jersey',0x8964be,.92),
 pedestrian('Crop','Jersey',0xffab26,1.07,0xe9c4a6),pedestrian('Pony','Tee',0x49a18d,.96)
]
export const cyclists:Look[]=[
 {...pedestrian('Crop','Jersey',0xed503b,1,0xecc0a7),helmet:0xeaf8fb,kit:'Bottle',frame:0xdb4934,lean:-.59},
 {...pedestrian('Pony','Tee',0x46b3ad,.95),helmet:0x975794,kit:'Basket',frame:0xf5cc77,lean:-.23},
 {...pedestrian('Silver','Jacket',0xff8737,1.04),helmet:0x276573,kit:'Panniers',frame:0x404667,lean:-.38}
]
export const bystanders=[
 pedestrian('Coils','Tee',0xff8383,1.02,0xd7ab85),pedestrian('Bun','Smock',0x69beb3,.94),
 pedestrian('Bob','Jacket',0xebb936,.79),pedestrian('Crop','Jacket',0xefd9bd,1.05),
 pedestrian('Pony','Smock',0x966198,.96),pedestrian('Silver','Tee',0xffd27c)
]
