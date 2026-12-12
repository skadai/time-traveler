import {embed} from './lampkeeper/embed.mjs'
// Run after npm run build. Only the menu runs until a chapter is opened.
// Each game gets its own document, audio context, event handlers and WebGL canvas.
import { build } from 'esbuild'
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { gzipSync } from 'node:zlib'
import chapters from '../chapters.json' with { type: 'json' }

const output = process.argv[2] || 'standalone/Time-Traveler.html'
const read = path => readFileSync(path,'utf8')
const uri = path => 'data:'+(path.endsWith('.svg')?'image/svg+xml':'image/webp')+';base64,'+readFileSync('public'+path).toString('base64')
const entries = { lampkeeper:'src/lampkeeper/main.ts', ski:'src/main.ts', pardon:'src/pardon/main.ts', cat:'src/cat/main.ts', shanhai:'src/shanhai/main.ts', gallery:'src/gallery.ts' }
const photos = { lampkeeper:[], gallery:['frames','stills'], ski:['scott'], pardon:['books'], cat:['rouget'], shanhai:[] }
// Match the two eager voice glob imports used by Vite in I and II.
const narration = {
  name: 'voice-takes',
  setup(builder) {
    builder.onLoad({filter:/\/(audio\/mixer|pardon\/sound|shanhai\/music)\.ts$/}, ({path})=>{
      const contents=read(path).replace(/import\.meta\.glob(?:<string>)?\('([^']+)\*\.mp3',\s*\{[^}]+\}\)/g, (_,dir)=>{
        const base=dirname(path)+'/'+dir
        if(dir==='./mandarin/'&&!existsSync(base))return '{}'
        const takes=readdirSync(base).filter(f=>f.endsWith('.mp3'))
        if (!takes.length&&dir!=='./mandarin/') throw Error('No voice takes in '+base)
        return JSON.stringify(Object.fromEntries(takes.map(f=>[dir+f,'data:audio/mpeg;base64,'+readFileSync(base+f).toString('base64')])))
      })
      return {contents,loader:'ts'}
    })
  },
}
const pack = {}
for (const id of [...chapters.map(c=>c.id),'gallery']) {
  const gallery = id==='gallery'
  const images={'/mark.svg':uri('/mark.svg')}
  for (const folder of photos[id]) {
    for (const f of readdirSync('public/'+folder,{recursive:true}).filter(f=>f.endsWith('.webp'))) {
      const path='/'+folder+'/'+f.replaceAll('\\','/')
      if (folder==='stills' && !path.endsWith('-0.webp') && !path.endsWith('/polar.webp') && images[path.replace('/stills/','/frames/')]) continue
      images[path]=uri(path)
    }
  }
  const { outputFiles }=await build({
    entryPoints:[entries[id]], outdir:'standalone', format:'esm', platform:'browser', target:'es2022',
    plugins:[narration],bundle:true,write:false,minify:true,loader:{'.gz':'dataurl','.mp3':'dataurl','.webp':'dataurl','.glb':'dataurl'},
    define:{
      'import.meta.env.DEV':'false',
      'import.meta.env.VITE_CAT_OFFLINE':'"false"',
      'import.meta.env.VITE_CAT_PLATES':'"[]"',
      'import.meta.env.VITE_PREVIEWS':JSON.stringify(readdirSync('public/frames').join(',')),
      'import.meta.env.VITE_PLAYTEST_IMAGES':JSON.stringify(images),
    },
  })
  const js=outputFiles.find(f=>f.path.endsWith('.js')).text.replaceAll('</script','<\\/script')
  if (js.includes('import.meta.glob')) throw Error('Unresolved offline media in '+id)
  const mesh = {ski:'src/world/camp.glb.gz',pardon:'src/winter/corner.glb.gz',cat:'src/cat/minette.glb.gz',shanhai:'src/shanhai/ride.glb.gz'}[id]
  if(mesh && !js.includes(readFileSync(mesh).toString('base64'))) throw Error('Missing offline model '+mesh)
  let html=read('dist/'+(gallery?'':id+'/')+'index.html')
    .replace('<html data-rescue-route ', '<html ')
    .replace(/<script type="module"[^>]*src="\/assets\/[^>]+><\/script>/g,'')
    .replace(/<link rel="(?:modulepreload|canonical)"[^>]+>/g,'')
    .replace(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+)"[^>]*>/g,(_,file)=>'<style>'+read('dist'+file)+'</style>')
    .replace(/\/(?:stills\/[\w-]+\.webp|mark\.svg)/g,uri)
    .replace('</body>',()=>'<script type="module">'+js+'</script></body>')
  if (id==='lampkeeper') html=embed(html)
  if(id==='shanhai'&&process.argv[3]){
    const solo=html.replace('</head>','<style>a[href^="/"]{display:none!important}</style></head>')
    mkdirSync(dirname(process.argv[3]),{recursive:true})
    writeFileSync(process.argv[3],solo)
    console.log('Playable finale',process.argv[3],Buffer.byteLength(solo),'bytes')
  }
  if (!gallery) {
    pack[id]=gzipSync(Buffer.from(html),{level:9}).toString('base64')
    continue
  }
  const router=String.raw`
let game=null,openId='',version=0
function closeGame(){
  if(!game)return
  game.remove()
  game=null
  document.querySelectorAll('[data-covered]').forEach(e=>{e.inert=false;delete e.dataset.covered})
  window.dispatchEvent(new Event('pageshow'))
  document.getElementById('enter').focus({preventScroll:true})
}
async function route(){
  const stamp=++version
  const id=location.hash.slice(6)
  if(!location.hash.startsWith('#play-')||!Object.hasOwn(pack,id)){
    openId=''
    closeGame()
    return
  }
  if(game && id===openId)return
  closeGame()
  openId=id
  const bytes=Uint8Array.from(atob(pack[id]),ch=>ch.charCodeAt(0))
  const html=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
  if(stamp!==version)return
  if(document.querySelector('#sound[aria-pressed=true]'))document.getElementById('sound').click()
  const frame=document.createElement('iframe')
  frame.style.cssText='position:fixed;inset:0;z-index:5000;border:none;width:100%;height:100%;background:#fff1d5'
  frame.title=document.querySelector('nav a[href="/'+id+'/"] strong').textContent
  frame.allow='fullscreen; autoplay'
  frame.onload=()=>{
    frame.contentDocument.addEventListener('click',event=>{
      const link=event.target.closest('a')?.getAttribute('href')
      if(link==='/'||link==='/#'+id){
        event.preventDefault()
        history.replaceState(null,'','#'+id)
        closeGame()
        window.dispatchEvent(new Event('hashchange'))
      }
    },true)
    frame.contentWindow.focus()
  }
  for(const el of document.querySelectorAll('header,main,footer')){el.inert=true;el.dataset.covered=''}
  frame.srcdoc=html
  game=frame
  document.body.append(frame)
}
document.addEventListener('click',event=>{
  const href=event.target.closest('a')?.getAttribute('href')
  const id=href?.split('/')[1]
  if(!id||!Object.hasOwn(pack,id))return
  event.preventDefault()
  history.replaceState(null,'','#'+id)
  location.hash='play-'+id
},true)
addEventListener('hashchange',route)
route()
`
  html=html.replace('</body>',()=>'<script type="module">const pack='+JSON.stringify(pack)+';\n'+router+'</script></body>')
  mkdirSync(dirname(output),{recursive:true})
  writeFileSync(output,html)
  console.log('Playable anthology',output,Buffer.byteLength(html),'bytes')
}
