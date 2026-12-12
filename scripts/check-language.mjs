// Exercise live language switches on the same landmarks and state as a run.
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { Scene } from 'three'

const server = await createServer({server:{middlewareMode:true,hmr:false},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]}})
try {
  const load = name => server.ssrLoadModule('/src/'+name+'.ts')
  const locale = await load('core/language')
  const { GameState } = await load('core/state')
  const { Director } = await load('story/director')
  const { ACTS } = await load('story/acts')
  const { DIALOGUE, ENDINGS, HISTORICAL_NOTE } = await load('story/script')
  const { actionHint, startRun } = await load('player/motion')
  const { stormWarning, LENGTH } = await load('world/course')
  const { createLandmarks } = await load('world/landmarks')
  const cache = new Map()
  globalThis.localStorage = {getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)}
  locale.restoreLanguage()
  assert.equal(locale.language, 'zh')
  const landmarks = createLandmarks(new Scene())
  const game = new GameState()
  const messages = []
  const ui = { showLines(lines){ for (const line of lines) messages.push(line[locale.language]) },
    showPrompt(){}, toast(text){ messages.push(text) } }
  const director = new Director(game, ui)
  game.emit('start',{})
  const tick = (distance,x) => landmarks.update({distance,x,dt:1/60},id=>director.collect(id))
  for (const lang of ['en','zh','en']) {
    messages.length = 0
    locale.selectLanguage(lang)
    locale.restoreLanguage()
    assert.equal(locale.language,lang)
    messages.push(...ACTS.map(a=>a.title[lang]), HISTORICAL_NOTE[lang])
    for(const ending of Object.values(ENDINGS)) messages.push(ending.title[lang],ending.body[lang])
    Object.values(DIALOGUE).forEach(lines=>ui.showLines(lines))
    for (let d=0;d<LENGTH;d+=4) {
      const s={...startRun(),distance:d,speed:12}
      for (const hint of [actionHint(s,false),actionHint(s,true),stormWarning(d)]) if(hint)messages.push(hint)
    }
    for (const at of [560,576,608,1216]) messages.push(tick(at-30,0).prompt)
    messages.push(tick(575.5,8).prompt)
    assert.equal(game.snapshot.flags.dog, false)
    for(const message of messages) {
      assert(message, 'Missing translation')
      assert.equal(/\p{Script=Han}/u.test(message),lang==='zh',message)
    }
    console.log(lang, messages.length, 'localised prompts and story strings checked')
  }
  assert.equal(tick(575.5,8).holding,true)
  for(let i=0;i<155;i++)tick(575.5,8)
  assert.equal(game.snapshot.flags.dog,true)
  globalThis.localStorage={getItem(){throw Error('Storage disabled')},setItem(){throw Error('Storage disabled')}}
  locale.selectLanguage('zh')
  assert.equal(locale.language,'zh')
  locale.restoreLanguage()
  assert.equal(locale.language,'en')
} finally {
  await server.close()
}
