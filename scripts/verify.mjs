import {readFileSync,existsSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import chapters from '../chapters.json' with {type:'json'}
const read=f=>readFileSync('dist/'+f,'utf8')
const home=read('index.html')
assert(home.includes('时间旅人')&&home.includes('href="/ski/"'))
assert.equal(new Set(chapters.map(c=>c.id)).size,chapters.length)
for(const c of chapters){
 assert.match(c.id,/^[a-z0-9-]+$/)
 assert(c.frames>1 && home.includes('href="/'+c.id+'/"') && home.includes(c.title[0]))
 for(let i=1;i<c.frames;i++)assert(existsSync('dist/frames/'+c.id+'-'+i+'.webp'))
 for(let i=0;i<c.frames;i++)assert(existsSync('dist/stills/'+c.id+'-'+i+'.webp'))
}
for(const page of ['index.html',...chapters.map(x=>x.id+'/index.html')]){
 const html=read(page)
 assert(html.includes('<title>')&&html.includes('type="module"'))
 for(const [,path] of html.matchAll(/(?:href|src)="(\/assets\/[^"]+)"/g))assert(existsSync('dist'+path),path)
}
const js=readdirSync('dist/assets').filter(x=>x.endsWith('.js')).map(x=>read('assets/'+x)).join('')
const sounds=readdirSync('dist/assets').filter(file=>file.endsWith('.mp3')&&js.includes(file)).map(file=>readFileSync('dist/assets/'+file))
assert(!js.includes('data:audio/mpeg;base64,'))
for(const track of ['src/audio/ch1-last-five-miles-B.mp3','src/pardon/ch2-pardon-B.mp3']){
 const score=readFileSync(track)
 assert(sounds.some(bytes=>bytes.equals(score)), 'Missing score '+track)
}
const guitar=readFileSync('src/shanhai/wind-and-bicycle.mp3')
assert(sounds.some(bytes=>bytes.equals(guitar)), 'Missing chapter V guitar recording')
for(const dir of ['src/audio/lines/en','src/pardon/ru','src/shanhai/field','src/shanhai/mandarin']){
 for(const name of readdirSync(dir).filter(x=>x.endsWith('.mp3')))assert(sounds.some(bytes=>bytes.equals(readFileSync(dir+'/'+name))),name)
}
for(const name of readdirSync('src/audio/lines/zh').filter(x=>x.endsWith('.mp3'))){
 const bytes=readFileSync('src/audio/lines/zh/'+name)
 assert(!sounds.some(clip=>clip.equals(bytes)), 'Unexpected non-English ski line '+name)
}
for(const name of ['corner','camp']) assert(readdirSync('dist/assets').some(s=>s.startsWith(name+'.glb-')&&s.endsWith('.gz')&&js.includes(s)))
assert.equal(readdirSync('dist/scott').filter(s=>s.endsWith('.webp')).length,12)
for(const name of readdirSync('dist/scott').filter(s=>s.endsWith('.webp'))){
 for(const size of ['thumb','preview'])assert(existsSync('dist/scott/'+size+'/'+name))
}
if(chapters.some(c=>c.id==='cat')){
 assert(read('cat/index.html').includes('/stills/cat-0.webp'))
 assert(read('cat/index.html').includes('id="chart"'))
 const march=readFileSync('src/cat/marseillaise.mp3')
 assert(sounds.some(clip=>clip.equals(march)), 'Missing La Marseillaise in chapter III')
 const french=readdirSync('src/cat/fr').filter(file=>file.endsWith('.mp3'))
 assert.equal(french.length,20)
 for(const name of french) {
   const line=readFileSync('src/cat/fr/'+name)
   assert(line.length>5000 && sounds.some(clip=>clip.equals(line)), 'Missing French voice '+name)
 }
 for(let i=0;i<3;i++)assert(readFileSync('dist/rouget/'+i+'.webp').length>1000)
 assert(readdirSync('dist/assets').some(s=>s.startsWith('minette.glb-')))
}
for(const id of ['notes','crime','demons','idiot','brothers']){
 const scan=readFileSync('dist/books/'+id+'.webp')
 assert.equal(scan.toString('ascii',8,12),'WEBP')
 assert(scan.length<120000)
}
assert(read('404.html').includes('noindex'))
assert.equal(chapters.filter(c=>c.finale).length,1)
assert.equal(chapters.at(-1).id,'shanhai')
assert.equal(chapters[3].id,'lampkeeper')
assert(home.includes('class="finale">终章 · </span>2026') && home.includes('href="/shanhai/"'))
assert(read('shanhai/index.html').includes('山海连城</h1>'))
assert(read('shanhai/index.html').includes('敦敦'))
assert(js.includes(readFileSync('src/shanhai/ride.glb.gz').toString('base64')))
console.log('Checked HTML, entry links, scripts, chapter frames, audio and models.')

// Every directory in the published sitemap has an actual, independently
// addressable HTML entry. Language is a player preference on the same URL.
const routes=['/',...chapters.map(c=>'/'+c.id+'/')]
const {default:site}=await import('../cloudflare.config.ts')
const base='https://'+site.worker.domains[0]
const urls=[...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1])
assert.deepEqual(urls,routes.map(path=>base+path))
assert.equal(site.worker.assets.notFoundHandling,'404-page')
for(const path of routes){
 const html=read(path.slice(1)+'index.html')
 assert.match(html,/<h1[ >]/)
 assert.match(html,/<a [^>]*href="\//)
 assert.match(html,/<p[ >][^<]{12,}/)
 assert(!html.includes('noindex'))
 assert.equal((html.match(/rel="canonical"/g)??[]).length,1)
 assert(html.includes('rel="canonical" href="'+base+path+'"'))
 assert.equal((html.match(/name="description"/g)??[]).length,1)
}
const summary=home.match(/name="description" content="([^"]+)"/)[1]
assert(home.includes('id="total">'+String(chapters.length).padStart(2,'0')+'<'))
for(const [i,c] of chapters.entries()){
 assert(summary.includes(c.title[0])&&summary.includes(c.place[0]))
 assert(home.includes('href="/'+c.id+'/" data-index="'+i+'"'))
 assert(home.includes('src="/stills/'+c.id+'-0.webp"'))
}
console.log('Verified static chapter directory, metadata, sitemap and 404 policy.')

// A broken import or missing graphics context must leave a usable exit. The
// recovery copy must work even when the CDN cannot serve any /assets/ path.
for (const { id } of chapters) {
  const normal = read(id + '/index.html')
  const quick = read(id + '/quick/index.html')
  assert(normal.includes('<html data-rescue-route '))
  assert(normal.indexOf('chapter:graphics-error') > 0 && normal.indexOf('chapter:graphics-error') < normal.indexOf('type="module"'))
  for (const html of [normal, quick]) {
    assert(html.includes('id="chapter-retry"') && html.includes('id="arrival"'))
    assert(!/<link [^>]*rel="stylesheet"/.test(html))
  }
  assert(quick.includes('<html data-quick ') && !quick.includes('<html data-rescue-route '))
  assert(quick.includes('<meta name="robots" content="noindex">'))
  assert(quick.includes('rel="canonical" href="' + base + '/' + id + '/"'))
  assert(!/<script [^>]*src=|<link [^>]*rel="modulepreload"/.test(quick))
  assert(quick.includes('<script type="module">(async()=>{'))
  assert(quick.includes('WebGLRenderer') && !quick.includes('import.meta.glob'))
  if(id==='lampkeeper'){
    const offline=readFileSync('standalone/Time-Traveler-IV.html','utf8')
    const lines=JSON.parse(readFileSync('src/lampkeeper/voices.json','utf8'))
    assert(offline.includes('data-standalone')&&!offline.includes('href="/'))
    assert.equal(Object.keys(lines).length,33)
    const recordings=JSON.parse(readFileSync('src/lampkeeper/recordings.json','utf8'))
    for(const key of recordings.seed)assert(Object.hasOwn(lines,key))
    const extra=recordings.seed.map(key=>'seed/'+key+'.mp3')
    assert.deepEqual(recordings.seed,['name','danger','signal'])
    extra.push(recordings.service,recordings.alternate)
    for(const path of ['cast','walls'].map(n=>n+'.glb.gz')
        .concat(extra)
        .concat(['sky.webp','camp.webp','city.webp','stone.jpg','archive/0.webp','archive/1.webp','archive/2.webp'])
        .concat(Object.keys(lines).map(id=>'voices/'+id+'.mp3'))){
      const bytes=readFileSync('dist/lampkeeper/'+path)
      assert(bytes.length>1000 && quick.includes(bytes.toString('base64')) && offline.includes(bytes.toString('base64')),path)
    }
  }else if (id !== 'ski') {
    assert(!quick.match(/\/assets\/[\w.-]+\.gz/))
    const model = {pardon:'src/winter/corner.glb.gz',cat:'src/cat/minette.glb.gz',shanhai:'src/shanhai/ride.glb.gz'}[id]
    assert(quick.includes(readFileSync(model).toString('base64')))
  }
}
console.log('Verified independent chapter rescue entries and inlined startup meshes.')

// Publish only the three stripped WebP stills from the family album.
const album='src/shanhai/album'
assert.deepEqual(readdirSync(album).sort(),['bridge.webp','dusk.webp','window.webp'])
for(const file of readdirSync(album)){
 const bytes=readFileSync(album+'/'+file)
 assert.equal(bytes.toString('ascii',8,16),'WEBPVP8 ')
 assert.equal(bytes.readUInt32LE(16)+20+(bytes.readUInt32LE(16)%2),bytes.length,'unexpected metadata in '+file)
 assert(readdirSync('dist/assets').some(name=>name.endsWith('.webp')&&js.includes(name)&&readFileSync('dist/assets/'+name).equals(bytes)))
}
console.log('Chapter V afterword: three WebP images with no metadata chunks.')
